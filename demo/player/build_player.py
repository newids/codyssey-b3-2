"""시연 재생기 생성기.

    python3 demo/player/build_player.py      # demo/player/index.html 을 다시 만든다 (API 키 필요 없음)

demo/scenarios.py 의 명령을 실제 ai_gitgen 으로 실행해 단계별 상태를 기록하고, 설명을 붙여 HTML 파일 하나로 만든다.
AI 응답은 문서에 남긴 실제 응답을 쓴다. 규칙 위반을 재현하려고 직접 쓴 응답은 화면에 '준비한 응답'으로 표시한다.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

import replies  # noqa: E402
import tracer  # noqa: E402
from ai_gitgen import config, sanitizer, validators  # noqa: E402
from scenarios import CHAPTERS, Chapter, Command  # noqa: E402

SKIPPED_WHEN_BRIEF = ("key", "collect", "safe", "prompt")
SOURCES = {
    "key": "config.resolve_api_key", "collect": "git_collector.collect_changes", "safe": "sanitizer.sanitize",
    "prompt": "prompts.build_commit_prompt", "request": "providers.send_request", "response": "Provider.parse",
    "validate": "validators.validate_commit", "polish": "validators.polish_commit",
    "again": "prompts.build_regeneration_prompt", "out": "formatter", "compare": "",
}


def to_ro(number: int) -> str:
    """숫자 뒤에 '로' 또는 '으로'를 붙인다."""
    return f"{number}{'으로' if str(number)[-1] in '036' else '로'}"


# ---------- 단계별 화면 데이터와 설명 ----------

def file_stats(diff_text: str) -> list[dict]:
    """파일별 줄 수와 더한 줄, 지운 줄"""
    stats = []
    for chunk in sanitizer.split_diff(diff_text):
        body = [line for line in chunk.text.splitlines() if not line.startswith(("+++", "---"))]
        stats.append({"path": chunk.path, "lines": chunk.line_count, "add": sum(line.startswith("+") for line in body),
                      "del": sum(line.startswith("-") for line in body)})
    return stats


def show_key(step: dict, _: dict) -> tuple[str, str, dict]:
    if step["ok"]:
        return "API 키가 있는지 먼저 확인합니다.", "로그에는 환경변수 이름만 남기고 값은 남기지 않습니다.", {"ok": True}
    return ("API 키가 없어 여기서 멈춥니다.", "git을 읽기 전에 확인하므로 헛수고가 없습니다. 고칠 방법도 함께 알려 줍니다.", {"ok": False})


def show_collect(step: dict, result: dict) -> tuple[str, str, dict]:
    if not step["files"]:
        return "바뀐 파일이 없습니다.", "git status 결과가 비어 있으면 API를 부르지 않고 끝냅니다.", {"files": [], "branch": step["branch"], "lines": 0}
    diff_text = next(s for s in result["steps"] if s["op"] == "safe")["before"]
    status = {path: code.strip() or "M" for code, path in step["files"]}
    files = [{**stat, "status": status.get(stat["path"], "M")} for stat in file_stats(diff_text)]
    why = "git status로 파일 목록을, git diff로 바뀐 줄을 읽습니다."
    if step["base"]:
        why = f"PR은 기준 브랜치 {step['base']} 이후의 커밋까지 모읍니다. 커밋을 마친 뒤에도 쓸 수 있습니다."
    return (f"바뀐 파일 {len(files)}개, diff {step['lines']}줄을 모았습니다.", why,
            {"files": files, "branch": step["branch"], "base": step["base"], "lines": step["lines"]})


def show_safe(step: dict, _: dict) -> tuple[str, str, dict]:
    stats, policy = file_stats(step["before"]), sanitizer.DEFAULT_POLICY
    excluded = [s["path"] for s in stats if sanitizer.is_excluded(s["path"])]
    data = {
        "on": step["on"], "hits": step["hits"], "omitted": step["omitted"], "excluded": excluded,
        "limits": [["파일 수", len(stats) - len(step["omitted"]), policy.max_files],
                   ["가장 긴 파일의 줄 수", max(s["lines"] for s in stats), policy.max_lines_per_file],
                   ["전체 줄 수", step["before"].count("\n"), policy.global_max_lines]],
    }
    if not step["on"]:
        data = {**data, "limits": data["limits"][-1:]}  # 끄면 전체 줄 수 한도만 적용된다
        return (f"safe-mode가 꺼져 있어 비밀값 {len(step['hits'])}개가 그대로 나갑니다.",
                "같은 규칙으로 검사는 하므로 보내기 전에 무엇이 몇 개 걸리는지 경고합니다.", data)
    if step["hits"] or step["omitted"]:
        return (f"비밀값 {step['masked']}개를 가리고 파일 {len(step['omitted'])}개는 이름만 보냅니다.",
                "값은 [MASKED:이름]으로 바꾸고, .env 같은 파일은 내용을 아예 보내지 않습니다.", data)
    return ("가릴 비밀값이 없고 전송량도 한도 안입니다.", "비밀값 규칙 9개를 적용한 뒤 파일 수와 줄 수를 제한합니다.", data)


def show_prompt(step: dict, _: dict) -> tuple[str, str, dict]:
    return ("규칙과 자료를 나눠 프롬프트를 만듭니다.",
            "형식과 금지 사항은 시스템 프롬프트에, 바뀐 내용은 태그로 감싸 사용자 메시지에 넣습니다.",
            {"system": step["system"], "user": step["user"]})


def show_again(step: dict, _: dict) -> tuple[str, str, dict]:
    return ("무엇을 어겼는지 적어 한 번만 다시 요청합니다.",
            "이전 출력과 어긴 규칙을 함께 보냅니다. 한 번 실행에 API 호출은 최대 2회입니다.",
            {"problems": step["problems"], "tail": step["user"][step["user"].index("<previous_output>"):]})


def show_request(step: dict, _: dict) -> tuple[str, str, dict]:
    body = step["body"]
    temperature = body.get("temperature")
    return (f"temperature {temperature}, max_tokens {to_ro(body['max_tokens'])} 요청합니다.",
            "두 값은 실행할 때 옵션으로 바꿀 수 있고 로그에 남아 같은 조건으로 다시 실행할 수 있습니다.",
            {"url": step["url"], "body": body, "chars": step["chars"]})


def show_response(step: dict, _: dict) -> tuple[str, str, dict]:
    data = {k: step[k] for k in ("status", "text", "stop", "tokens", "error")} | {"source": step["source"]}
    if step["status"] >= 300:
        return f"서버가 HTTP {step['status']}을 돌려줬습니다.", "상태 코드를 사람이 읽을 수 있는 원인과 할 일로 바꿉니다.", data
    if step["stop"] == "max_tokens":
        return "상한에 닿아 글이 중간에 끊겼습니다.", "max_tokens는 목표 길이가 아니라 상한입니다. 모자라면 문장 중간에서 멈춥니다.", data
    return "모델이 초안을 돌려줬습니다.", "아직 결과가 아닙니다. 규칙을 지켰는지 코드가 확인합니다.", data


def commit_rules(title: str, body: str) -> list[list]:
    pattern = validators.commit_title_pattern(config.COMMIT_TYPES)
    bullets = len(validators.BULLET_PATTERN.findall(body))
    return [["제목 72자 이하", f"{len(title)}자", len(title) <= config.COMMIT_TITLE_HARD_LIMIT],
            ["type: 설명 형식", title.split(":")[0], bool(pattern.match(title))],
            ["제목 끝에 마침표 없음", "없음" if not title.endswith(".") else "있음", not title.endswith(".")],
            ["본문에 불릿", f"{bullets}개", not body or bullets > 0]]


def pr_rules(title: str, body: str) -> list[list]:
    sections = validators.split_sections(body)
    rows = [["제목 80자 이하", f"{len(title)}자", len(title) <= config.PR_TITLE_HARD_LIMIT]]
    for name in config.PR_REQUIRED_SECTIONS:
        count = len(validators.BULLET_PATTERN.findall(sections.get(name, "")))
        rows.append([f"## {name}", f"불릿 {count}개" if name in sections else "섹션 없음", count > 0])
    return rows


def show_validate(step: dict, result: dict) -> tuple[str, str, dict]:
    rows = (commit_rules if step["kind"] == "commit" else pr_rules)(step["title"], step["body"])
    is_cut = any(s["op"] == "response" and s["stop"] == "max_tokens" for s in result["steps"])
    if step["regenerate"] and is_cut:
        verdict = ["stop", "재생성 안 함", "다시 요청해도 같은 자리에서 잘립니다."]
    elif step["regenerate"]:
        verdict = ["again", "1회 재생성", "빠진 내용은 코드가 지어낼 수 없습니다."]
    elif not step["ok"]:
        verdict = ["fix", "후처리", "의미를 바꾸지 않고 코드가 고칠 수 있습니다."]
    else:
        verdict = ["pass", "통과", "길이와 형식 규칙을 모두 지켰습니다."]
    failed = sum(not ok for *_, ok in rows)
    caption = "규칙을 모두 지켰습니다." if not failed else f"규칙 {failed}개를 어겼습니다."
    why = {"pass": "모델은 지시를 늘 지키지 않으므로 길이와 형식은 코드가 마지막에 확인합니다.",
           "fix": "길이, 마침표, 불릿 기호는 코드가 고칩니다. 비용이 들지 않고 결과도 늘 같습니다.",
           "again": "섹션이 통째로 빠지면 고쳐 쓸 내용이 없으므로 모델에게 다시 묻습니다.",
           "stop": "잘린 출력은 다시 요청하지 않습니다. 호출을 아끼고 --max-tokens를 늘리라고 알립니다."}[verdict[0]]
    return caption, why, {"rows": rows, "verdict": verdict}


def show_polish(step: dict, _: dict) -> tuple[str, str, dict]:
    if config.PLACEHOLDER_BULLET in step["after"][1]:
        return "빠진 섹션에 빈칸을 남깁니다.", "내용을 지어내지 않고 (작성 필요)로 표시해 사람이 채우게 합니다.", {"before": step["before"], "after": step["after"]}
    return ("넘친 제목을 자르고 나머지는 본문으로 옮깁니다.", "단어 경계에서 자르고, 잘린 말은 버리지 않고 첫 불릿으로 옮깁니다.",
            {"before": step["before"], "after": step["after"]})


SHOW = {"key": show_key, "collect": show_collect, "safe": show_safe, "prompt": show_prompt, "again": show_again,
        "request": show_request, "response": show_response, "validate": show_validate, "polish": show_polish}


# ---------- 평가에서 확인할 점 ----------

def _log_text(result: dict) -> str:
    return "\n".join(line for step in result["steps"] for line in step["log"])


def _final(result: dict) -> tuple[str, str]:
    """stdout 에 나온 제목과 본문"""
    found = re.search(r"--- (?:Commit Message|PR Title) ---\n(.+)\n(.*)\n-{5,}", result["out"], re.DOTALL)
    title, _, rest = found.group(0).split("\n", 1)[1].partition("\n")
    return title, rest


def checks(result: dict) -> list[list]:
    """[확인할 점, 실제 값, 맞는지, (강조색)]. 값은 모두 실행 결과에서 계산한다."""
    log, out, calls, code = _log_text(result), result["out"], result["calls"], result["exit"]
    ops = [step["op"] for step in result["steps"]]
    ends = lambda want: ["종료 코드", str(code), code == want]  # noqa: E731
    made = lambda want: ["API 호출", f"{calls}회", calls == want]  # noqa: E731
    name = result["id"]
    if name == "key-missing":
        return [["원인을 알림", "AI_API_KEY 없음", "AI_API_KEY 환경변수가 설정되지 않았습니다" in log],
                ["git을 읽기 전에 멈춤", "수집 안 함", "collect" not in ops], made(0), ends(2)]
    if name == "no-changes":
        return [["안내 메시지", "변경 사항 없음", "변경 사항이 없습니다" in log], ["생성 결과", "없음", not out], made(0), ends(3)]
    if name == "wrong-key":
        return [["원인을 알림", "인증 실패 (HTTP 401)", "인증 실패 (HTTP 401)" in log],
                ["할 일을 알림", "키 값과 이름 확인", "AI_API_KEY 값과 환경변수 이름을 확인하세요" in log], made(1), ends(1)]
    if name.startswith("safe-"):
        shown = sum(value in out for _, value in next(s for s in result["steps"] if s["op"] == "safe")["hits"])
        is_on = name == "safe-on"
        tone = "" if is_on else "warn"  # 끈 쪽은 예상한 결과지만 좋은 결과는 아니다
        return [["프롬프트에 남은 비밀값", f"{shown}개", shown == (0 if is_on else 5), tone],
                [".env 내용", "이름만 보냄" if is_on else "그대로 나감", ("DB_PASSWORD" in out) != is_on, tone],
                ["전송 전 안내", "가린 개수" if is_on else "경고", ("3개 항목 마스킹" if is_on else "safe-mode 꺼짐") in log], made(0), ends(0)]
    title, body = _final(result)
    if "pr" in result["line"].split("ai_gitgen ")[1].split()[0]:
        rows = pr_rules(title, body.split("--- PR Body ---\n")[1])
    else:
        rows = [row for row in commit_rules(title, body) if row[0] != "제목 끝에 마침표 없음"]
    if name.startswith("tokens-"):
        rows = [["잘렸다고 알림", "[WARN] 출력", "max_tokens 에서 잘렸습니다" in log], ["다시 요청하지 않음", f"호출 {calls}회", calls == 1]] + rows[-1:]
        return [*rows, ends(0)]
    return [*rows, made(2 if name == "rule-section" else 1), ends(0)]


def compare_rows(chapter: Chapter, results: list[dict]) -> dict:
    if chapter.id == "safe":
        off, on = (checks(result) for result in results)
        rows = [[a[0], a[1], b[1]] for a, b in zip(off, on)][:2]
        lines = [str(next(s for s in r["steps"] if s["op"] == "safe")["after"].count("\n")) + "줄" for r in results]
        return {"head": ["", *(c.label for c in chapter.commands)], "rows": [*rows, ["보내는 diff", *lines]]}
    rows = []
    for temperature in ("0.0", "1.0"):
        for run in (1, 2, 3):
            title, _, body = replies.experiment(temperature, run).text.partition("\n")
            rows.append([f"{temperature} · {run}회", title, f"{body.count('`') // 2}곳"])
    return {"head": ["실험", "만들어진 제목", "본문 백틱"], "rows": rows}


COMPARE_TEXT = {
    "temperature": ("0.0은 제목이 세 번 모두 같고, 1.0은 표기가 매번 달랐습니다.",
                    "diff에 없는 내용은 한 번도 나오지 않았습니다. 온도를 올리면 사실보다 표기가 먼저 흔들렸습니다. 기본값은 0.3입니다."),
    "safe": ("safe-mode를 켜자 이 변경의 비밀값이 모두 가려졌습니다.",
             "정규식은 형태가 알려진 값만 잡습니다. 비밀값은 처음부터 커밋에 넣지 않는 것이 원칙입니다."),
}


# ---------- 조립 ----------

def with_sources(result: dict) -> dict:
    """응답 단계마다 그 응답의 출처를 붙인다."""
    sources, steps = iter(result["sources"]), []
    for step in result["steps"]:
        steps.append({**step, "source": next(sources)} if step["op"] == "response" else step)
    return {**result, "steps": steps}


def out_text(result: dict) -> tuple[str, str]:
    code = result["exit"]
    if code == 0 and "--dry-run" in result["line"]:
        return "보낼 프롬프트만 출력하고 끝냅니다.", "--dry-run은 키도 비용도 필요 없습니다. 무엇이 나가는지 미리 볼 수 있습니다."
    if code == 0:
        if "" in result["sources"]:
            return "초안을 출력했습니다. 검토한 뒤 직접 씁니다.", "준비한 응답은 실제로 호출하지 않았으므로 로그의 토큰 사용량이 0으로 나옵니다."
        return "초안을 출력했습니다. 검토한 뒤 직접 씁니다.", "이 도구는 git에 쓰지 않습니다. 로그는 stderr, 결과는 stdout으로 나가 결과만 저장할 수 있습니다."
    return f"이유를 알리고 종료 코드 {to_ro(code)} 끝났습니다.", "종료 코드는 0 성공, 1 실행 오류, 2 설정 오류, 3 변경 없음입니다. 스크립트에서 나눠 처리할 수 있습니다."


def build_command(command: Command) -> dict:
    result = with_sources(tracer.run(command))
    steps, held = [], []
    for step in result["steps"]:
        if command.brief and step["op"] in SKIPPED_WHEN_BRIEF:
            held += step["log"]  # 건너뛴 단계의 로그는 다음 단계에 함께 나온다
            continue
        log, held = held + step["log"], []
        if step["op"] == "out":
            cap, why = out_text(result)
            data = {"checks": checks(result), "exit": result["exit"]}
        else:
            cap, why, data = SHOW[step["op"]](step, result)
        source = SOURCES[step["op"]].replace("_commit", "_pr") if command.args[0] == "pr" else SOURCES[step["op"]]
        steps.append({"op": step["op"], "cap": cap, "why": why, "src": source, "log": log, "data": data})
    failed = [row for row in steps[-1]["data"]["checks"] if not row[2]]
    if failed:
        raise RuntimeError(f"{command.id}: 확인할 점이 실행 결과와 다릅니다: {failed}")
    return {"id": command.id, "line": command.line, "out": result["out"].strip("\n"), "calls": result["calls"], "steps": steps, "raw": result}


def build() -> list[dict]:
    chapters = []
    for chapter in CHAPTERS:
        built = [build_command(command) for command in chapter.commands]
        if chapter.compare:
            cap, why = COMPARE_TEXT[chapter.id]
            data = {"title": chapter.compare, **compare_rows(chapter, [item["raw"] for item in built])}
            built[-1]["steps"].append({"op": "compare", "cap": cap, "why": why, "src": "", "log": [], "data": data})
        commands = [{k: v for k, v in item.items() if k != "raw"} for item in built]
        chapters.append({"id": chapter.id, "item": chapter.item, "title": chapter.title, "desc": chapter.desc, "cmds": commands})
    return chapters


def to_json(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def render() -> str:
    page = (HERE / "template.html").read_text(encoding="utf-8")
    for mark, name in (("/*CSS*/", "player.css"), ("/*JS*/", "player.js")):
        page = page.replace(mark, (HERE / name).read_text(encoding="utf-8"))
    return page.replace("/*DATA*/[]", to_json(build()))


def main() -> int:
    path = HERE / "index.html"
    path.write_text(render(), encoding="utf-8")
    print(f"{path} ({path.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
