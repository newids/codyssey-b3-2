"""가이드 모션 그래픽 생성기.

    python3 demo/video/build_guide.py      # demo/video/index.html 을 다시 만든다 (API 키 필요 없음)

화면에 나오는 diff, 마스킹 결과, 프롬프트, 로그, 초안은 모두 실제 도구를 실행한 기록(demo/tracer.py)에서 가져온다.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEMO = HERE.parent
sys.path[:0] = [str(DEMO), str(DEMO / "player")]

import tracer  # noqa: E402
from ai_gitgen import config, sanitizer  # noqa: E402
from build_player import file_stats, to_json  # noqa: E402
from scenarios import CHAPTERS  # noqa: E402

SCRIPTS = ("core.js", "kit.js", "shots.js", "scenes.js", "cues.js", "film.js")
TEST_NAMES = {"cli": "명령 전체 흐름", "config": "설정과 키", "convention": "팀 컨벤션", "git_collector": "git 수집",
              "model_registry": "모델 관리", "prompts": "프롬프트", "providers": "API 요청과 응답",
              "sanitizer": "safe-mode", "validators": "출력 검증"}


def _step(result: dict, op: str) -> dict:
    return next(step for step in result["steps"] if step["op"] == op)


def _chunk(diff_text: str, path: str) -> list[str]:
    """diff 에서 한 파일이 더한 줄만 꺼낸다."""
    chunk = next(c for c in sanitizer.split_diff(diff_text) if c.path == path)
    return [line[1:] for line in chunk.text.splitlines() if re.match(r"\+(?!\+\+)", line) and line[1:].strip()]


def prompt_blocks(system: str) -> list[list]:
    """시스템 프롬프트를 [이름, 줄 목록] 으로 나눈다."""
    parts = re.split(r"\n\n\[(.+?)\]\n", system)
    return [[name, body.split("\n")] for name, body in zip(parts[1::2], parts[2::2])]


def count_tests() -> list[list]:
    """시연용 테스트(test_demo*)를 뺀, 도구의 테스트 수를 파일별로 센다."""
    def flatten(suite: unittest.TestSuite) -> list[unittest.TestCase]:
        return [case for item in suite for case in (flatten(item) if isinstance(item, unittest.TestSuite) else [item])]

    root = DEMO.parent
    counts = []
    for path in sorted((root / "tests").glob("test_*.py")):
        name = path.stem.removeprefix("test_")
        if not name.startswith("demo"):
            cases = flatten(unittest.defaultTestLoader.loadTestsFromName(f"tests.{path.stem}"))
            counts.append([TEST_NAMES.get(name, name), len(cases)])
    return sorted(counts, key=lambda row: -row[1])


def run_tests() -> None:
    """영상에 '모두 통과'라고 쓰므로, 만들기 전에 도구의 테스트를 실제로 돌려 본다."""
    names = [f"tests.{path.stem}" for path in sorted((DEMO.parent / "tests").glob("test_*.py")) if not path.stem.startswith("test_demo")]
    done = subprocess.run([sys.executable, "-m", "unittest", *names], cwd=DEMO.parent, capture_output=True, text=True)
    if done.returncode != 0:
        raise RuntimeError(f"도구의 테스트가 실패해 영상을 만들지 않습니다.\n{done.stderr}")


def build() -> dict:
    runs = {c.id: tracer.run(c) for chapter in CHAPTERS for c in chapter.commands
            if c.id in ("commit", "pr", "safe-on", "rule-title", "rule-section")}
    commit, safe, fixed = runs["commit"], _step(runs["safe-on"], "safe"), _step(runs["rule-title"], "polish")
    before, prompt, reply = _step(commit, "safe")["before"], _step(commit, "prompt"), _step(commit, "response")
    pr_title, _, pr_body = _step(runs["pr"], "response")["text"].partition("\n\n")
    return {
        "diff": [line for line in before.splitlines() if re.match(r"[+-](?![+-]{2})", line) and line[1:].strip()],
        "lines": _step(commit, "collect")["lines"], "files": file_stats(before),
        "secret": _chunk(safe["before"], "budget_app/sync.py")[1:], "masked": _chunk(safe["after"], "budget_app/sync.py")[1:],
        "env": _chunk(safe["before"], ".env"), "models": [s for s in _chunk(before, "budget_app/models.py") if len(s.strip()) > 8][:3],
        "omitted": safe["omitted"], "hits": len(safe["hits"]),
        "rules": prompt_blocks(prompt["system"]), "user": prompt["user"].split("\n"),
        "over": {"before": fixed["before"][0], "after": fixed["after"][0], "bullet": fixed["after"][1].strip().split("\n")[0]},
        "missing": _step(runs["rule-section"], "validate")["body"].count("## "),
        "limit": [config.COMMIT_TITLE_SOFT_LIMIT, config.COMMIT_TITLE_HARD_LIMIT],
        "log": [line for step in commit["steps"] for line in step["log"]],
        "commit": reply["text"].split("\n"), "tokens": reply["tokens"],
        "pr": [pr_title, *pr_body.split("\n")], "tests": count_tests(),
    }


def render() -> str:
    page = (HERE / "template.html").read_text(encoding="utf-8")
    script = "\n".join((HERE / name).read_text(encoding="utf-8") for name in SCRIPTS)
    return page.replace("/*SCRIPT*/", script).replace("/*DATA*/{}", to_json(build()))


def main() -> int:
    run_tests()
    path = HERE / "index.html"
    path.write_text(render(), encoding="utf-8")
    print(f"{path} ({path.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
