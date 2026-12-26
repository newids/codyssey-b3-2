"""평가 답변 영상의 화면 생성기.

    python3 demo/evaluation/build_evaluation.py   # stage.html, index.html, chapters.json 을 다시 만든다 (API 키 필요 없음)

- stage.html: 녹화용 화면. 장면에 나오는 로그, 초안, 수치는 도구를 실행한 기록(demo/tracer.py)과 문서의 실험 원문에서 가져온다.
- index.html: 영상 플레이어. 문항별 이동과 답변 글이 있다.
- chapters.json: 문항별 번호, 짧은 이름, 시작 시각(초)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEMO = HERE.parent
sys.path[:0] = [str(HERE), str(DEMO), str(DEMO / "player"), str(DEMO / "video")]

import answers  # noqa: E402
import replies  # noqa: E402
import tracer  # noqa: E402
from ai_gitgen import config, providers  # noqa: E402
from build_guide import prompt_blocks  # noqa: E402
from build_player import to_json  # noqa: E402
from scenarios import CHAPTERS  # noqa: E402

SHARED = ("core.js", "kit.js")  # demo/video 의 그리기 도구
CODE = ("frame.js", "part1.js", "part2.js", "part3.js", "part4.js", "stage.js")
TRACED = ("commit", "pr", "key-missing", "no-changes", "tokens-commit", "rule-title", "rule-section", "safe-off", "safe-on", "wrong-key")
PR_CUT_COMMAND = "pr --safe-mode --base main --max-tokens 150"


def _step(result: dict, op: str) -> dict:
    return next(step for step in result["steps"] if step["op"] == op)


def _logs(result: dict) -> list[str]:
    return [line for step in result["steps"] for line in step["log"]]


def _sections(body: str) -> dict[str, list[str]]:
    """PR 본문을 {섹션: 불릿 목록} 으로 나눈다."""
    parts = re.split(r"^## (.+)$", body, flags=re.MULTILINE)
    return {name: [row[2:] for row in text.strip().split("\n") if row.startswith("- ")] for name, text in zip(parts[1::2], parts[2::2])}


def _experiment() -> dict[str, list[dict]]:
    """docs/11 의 실험 원문 9회"""
    def read(temperature: str, run: int) -> dict:
        title, *rest = replies.experiment(temperature, run).text.split("\n")
        return {"title": title, "bullets": [row for row in rest if row.startswith("- ")]}

    return {temperature: [read(temperature, run) for run in (1, 2, 3)] for temperature in ("0.0", "0.5", "1.0")}


def _exposure() -> list[int]:
    """README 5장의 비교표에서 사번이 노출된 횟수: 끔, 기본 safe-mode, 설정 파일"""
    row = re.search(r"^\| 사번 `EMP-` 노출 \| (.+) \|$", replies.README.read_text(encoding="utf-8"), re.MULTILINE).group(1)
    return [int(re.search(r"\d+", cell).group()) for cell in row.split("|")]


def _cut_pr() -> dict:
    log = replies.readme_log(PR_CUT_COMMAND)
    body = log.partition("--- PR Body ---\n")[2].partition("\n-----")[0]
    return {"sections": _sections(body), "log": [line for line in log.split("\n") if line.startswith("[")]}


def _data() -> dict:
    commands = {command.id: command for chapter in CHAPTERS for command in chapter.commands}
    runs = {name: tracer.run(commands[name]) for name in TRACED}
    commit, pr = runs["commit"], runs["pr"]
    polished, prompt = _step(runs["rule-title"], "polish"), _step(commit, "prompt")
    pr_title, _, pr_body = _step(pr, "response")["text"].partition("\n\n")
    claude = providers.PROVIDERS["claude"]
    busy = claude.translate_error(429, {"error": {"message": "rate limit"}}, config.DEFAULT_MODELS["claude"])
    return {
        "line": {name: run["line"] for name, run in runs.items()}, "exit": {name: run["exit"] for name, run in runs.items()},
        "calls": {name: run["calls"] for name, run in runs.items()}, "log": {name: _logs(run) for name, run in runs.items()},
        "commit": _step(commit, "response")["text"].split("\n"), "files": len(_step(commit, "collect")["files"]),
        "lines": _step(commit, "collect")["lines"], "used": {"commit": _step(commit, "response")["tokens"][1], "pr": _step(pr, "response")["tokens"][1]},
        "context": replies.PR_CONTEXT, "pr": {"title": pr_title, "sections": _sections(pr_body)}, "branch": _step(pr, "collect")["branch"],
        "cut": _step(runs["tokens-commit"], "response")["text"].split("\n")[-1], "cutPr": _cut_pr(), "exp": _experiment(),
        "over": {"before": polished["before"][0], "after": polished["after"][0], "moved": polished["after"][1].split("\n")[0]},
        "busy": str(busy).split("\n"), "rules": [[name, len(lines), lines] for name, lines in prompt_blocks(prompt["system"])],
        "secrets": _step(runs["safe-off"], "safe")["hits"], "omitted": _step(runs["safe-on"], "safe")["omitted"],
        "masked": _step(runs["safe-on"], "safe")["masked"], "exposure": _exposure(),
        "limit": {"soft": config.COMMIT_TITLE_SOFT_LIMIT, "hard": config.COMMIT_TITLE_HARD_LIMIT, "tokens": config.DEFAULT_MAX_TOKENS,
                  "calls": config.MAX_API_CALLS_PER_RUN, "temperature": config.DEFAULT_TEMPERATURE, "files": config.SAFE_MODE_MAX_FILES,
                  "perFile": config.SAFE_MODE_MAX_LINES_PER_FILE, "total": config.GLOBAL_MAX_DIFF_LINES,
                  "excluded": len(config.SAFE_MODE_EXCLUDED_PATTERNS), "masks": len(config.BUILTIN_MASK_RULE_NAMES)},
        "placeholder": config.PLACEHOLDER_BULLET,
    }


def render_stage() -> str:
    scenes = [{key: scene[key] for key in ("id", "name", "group", "start", "dur", "q", "question", "lines")} for scene in answers.scenes()]
    script = "\n".join([*((DEMO / "video" / name).read_text(encoding="utf-8") for name in SHARED),
                        *((HERE / name).read_text(encoding="utf-8") for name in CODE)])
    page = (HERE / "stage_template.html").read_text(encoding="utf-8")
    return page.replace("/*SCRIPT*/", script).replace("/*DATA*/{}", to_json({"scenes": scenes, **_data()}))


def render_player() -> str:
    scenes = [{key: scene[key] for key in ("id", "name", "group", "start", "question", "lines", "basis")} for scene in answers.scenes()]
    return (HERE / "template.html").read_text(encoding="utf-8").replace("/*DATA*/[]", to_json(scenes))


def render_chapters() -> str:
    rows = [{"id": scene["id"], "name": scene["name"], "start": scene["start"]} for scene in answers.scenes() if scene["question"]]
    return "[\n" + ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in rows) + "\n]\n"


PAGES = {"stage.html": render_stage, "index.html": render_player, "chapters.json": render_chapters}


def main() -> int:
    for name, render in PAGES.items():
        path = HERE / name
        path.write_text(render(), encoding="utf-8")
        print(f"{path} ({path.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
