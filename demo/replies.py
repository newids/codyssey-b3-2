"""시연에서 재생하는 AI 응답.

- 실제 응답: 2026-10-13~14 에 이 도구로 실행하고 문서에 원문을 남긴 것. 문서에서 직접 읽으므로 따로 옮겨 적지 않는다.
- 준비한 응답: 규칙을 어긴 상황을 재현하려고 직접 쓴 것. source 가 비어 있고 화면에 '준비한 응답'으로 표시한다.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
README, EXPERIMENT = ROOT / "README.md", ROOT / "docs" / "11-temperature-experiment.md"
INPUT_TOKENS = 3552  # 실험 문서의 조건 표에 적힌 입력 토큰(9회 모두 같음)


@dataclass(frozen=True)
class Reply:
    text: str = ""
    source: str = ""
    finish: str = "stop"
    tokens: tuple[int, int] = (0, 0)
    status: int = 200
    error: str = ""

    def payload(self) -> dict:
        """OpenAI 호환 형식의 응답 본문"""
        if self.error:
            return {"error": {"message": self.error}}
        usage = {"prompt_tokens": self.tokens[0], "completion_tokens": self.tokens[1]}
        return {"choices": [{"message": {"content": self.text}, "finish_reason": self.finish}], "usage": usage}


def readme_log(command: str) -> str:
    """README 4장에서 `$ python -m ai_gitgen <command>` 로 시작하는 실행 기록을 찾는다."""
    for block in re.findall(r"```text\n(.*?)\n```", README.read_text(encoding="utf-8"), re.DOTALL):
        first, _, rest = block.partition("\n")
        if re.fullmatch(r"\$ (?:\S+=\S+ )?python -m ai_gitgen " + re.escape(command), first):
            return rest
    raise LookupError(f"README 에서 실행 기록을 찾지 못했습니다: {command}")


def _tokens(log: str) -> tuple[int, int]:
    used, made = re.search(r"입력 ([\d,]+) · 출력 ([\d,]+)", log).groups()
    return int(used.replace(",", "")), int(made.replace(",", ""))


def _commit_text(log: str) -> str:
    return re.search(r"--- Commit Message ---\n(.*?)\n-{5,}", log, re.DOTALL).group(1)


def _pr_text(log: str) -> str:
    title, body = re.search(r"--- PR Title ---\n(.*?)\n\n--- PR Body ---\n(.*?)\n-{5,}", log, re.DOTALL).groups()
    return f"{title}\n\n{body}"


PR_CONTEXT = "search 가 날짜·카테고리·키워드·태그로만 걸러져서 '5만원 이상 지출만 보기' 같은 금액 기준 조회가 불가능했음"
PR_COMMAND = f'pr --safe-mode --context "{PR_CONTEXT}"'


def commit_reply() -> Reply:
    log = readme_log("commit --safe-mode")
    return Reply(_commit_text(log), "README 4장", tokens=_tokens(log))


def pr_reply() -> Reply:
    log = readme_log(PR_COMMAND)
    return Reply(_pr_text(log), "README 4장", tokens=_tokens(log))


def truncated_commit() -> Reply:
    log = readme_log("commit --safe-mode --max-tokens 60")
    return Reply(_commit_text(log), "README 4장", "length", _tokens(log))


def wrong_key() -> Reply:
    message = re.search(r"인증 실패 \(HTTP 401\): (.+)", README.read_text(encoding="utf-8")).group(1)
    return Reply(source="README 4장", status=401, error=message)


def experiment(temperature: str, run: int) -> Reply:
    """temperature 실험 원문에서 한 회차를 읽는다."""
    pattern = rf"# T={re.escape(temperature)} #{run}  \(출력 (\d+)\)\n(.*?)(?=\n\n# T=|\n```)"
    made, text = re.search(pattern, EXPERIMENT.read_text(encoding="utf-8"), re.DOTALL).groups()
    return Reply(text, "docs/11 실험 원문", tokens=(INPUT_TOKENS, int(made)))


# ---------- 준비한 응답 ----------
LONG_TITLE = Reply(
    "feat(search): 거래 검색 명령에 최소 금액과 최대 금액으로 범위를 정하는 옵션을 추가하고 잘못된 범위를 입력하면 오류로 알리도록 수정.\n\n"
    "* models.py 의 SearchCriteria 에 min_amount, max_amount 추가\n"
    "* test_services.py 에 범위 검사 테스트 추가"
)
_PR_HEAD = (
    "feat(search): 금액 범위 옵션 추가\n\n"
    "## Why\n- 금액을 기준으로 거래를 찾을 방법이 없었음\n\n"
    "## What\n- `budget_app/models.py`: `SearchCriteria` 에 `min_amount`, `max_amount` 추가\n"
)
PR_WITHOUT_TEST = Reply(_PR_HEAD + "- `budget_app/cli.py`: `--min-amount`, `--max-amount` 옵션 추가")
PR_FIXED = Reply(PR_WITHOUT_TEST.text + "\n\n## How to Test\n- `python -m unittest tests.test_services` 실행 후 통과 확인")
PR_CUT = Reply(_PR_HEAD + "- `budget_app/cli.py`: `--min-am", finish="length")
