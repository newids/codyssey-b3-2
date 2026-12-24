"""시연 순서. 평가 문항(docs/14-evaluation-item-answers.md)에 적은 권장 순서를 따른다."""

from __future__ import annotations

import sys
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import replies  # noqa: E402
from demo_repo import CLEAN, COMMITTED, SECRETS, STAGED  # noqa: E402
from ai_gitgen import config  # noqa: E402
from replies import Reply  # noqa: E402

KEY_VALID, KEY_MISSING, KEY_WRONG = "valid", "missing", "wrong"


@dataclass(frozen=True)
class Command:
    id: str
    args: tuple[str, ...]
    state: str = STAGED
    key: str = KEY_VALID
    replies: tuple[Reply, ...] = ()
    label: str = ""  # 비교표에서 쓰는 이름
    is_direct: bool = False  # 프록시 없이 Claude API 에 바로 요청한 기록
    brief: bool = False  # 앞 장에서 본 단계(수집~프롬프트)를 건너뛰고 요청부터 보여 준다

    @property
    def line(self) -> str:
        shown = " ".join(f'"{a}"' if " " in a else a for a in self.args)
        prefix = {KEY_VALID: "", KEY_MISSING: "env -u AI_API_KEY ", KEY_WRONG: "AI_API_KEY=wrong "}[self.key]
        if self.is_direct:  # 프록시 설정이 남아 있으면 다른 곳으로 요청하므로 함께 지운다
            prefix = f"env -u {config.URL_ENV} -u {config.MODEL_ENV} {prefix}"
        return f"{prefix}python3 -m ai_gitgen {shown}"


@dataclass(frozen=True)
class Chapter:
    id: str
    item: str  # 평가 문항 번호
    title: str
    desc: str
    commands: tuple[Command, ...]
    compare: str = ""  # 장 끝에 붙는 비교표의 제목


def _temperature_run(temperature: str, run: int) -> Command:
    return Command(f"temp-{temperature}", ("commit", "--safe-mode", "--temperature", temperature),
                   replies=(replies.experiment(temperature, run),), brief=True)


CHAPTERS = (
    Chapter("key", "1-3", "API 키가 없을 때", "키 없이 실행합니다. git을 읽기 전에 이유를 알리고 끝나야 합니다.",
            (Command("key-missing", ("commit",), key=KEY_MISSING),)),
    Chapter("clean", "1-4", "변경 사항이 없을 때", "고친 파일이 없는 저장소에서 실행합니다. API를 부르지 않고 안내만 해야 합니다.",
            (Command("no-changes", ("commit",), state=CLEAN),)),
    Chapter("commit", "1-1", "커밋 메시지 생성", "보너스 1에서 실제로 올린 변경(6개 파일)으로 커밋 메시지 초안을 만듭니다.",
            (Command("commit", ("commit", "--safe-mode"), replies=(replies.commit_reply(),)),)),
    Chapter("pr", "1-2, 1-5", "PR 초안 생성", "커밋을 마친 브랜치에서 제목과 Why, What, How to Test를 만듭니다.",
            (Command("pr", ("pr", "--safe-mode", "--context", replies.PR_CONTEXT), state=COMMITTED,
                     replies=(replies.pr_reply(),)),)),
    Chapter("temperature", "1-6, 3-1", "temperature 비교", "같은 변경을 0.0과 1.0으로 실행하고 실험 기록 6회와 비교합니다.",
            (_temperature_run("0.0", 1), _temperature_run("1.0", 2)), compare="temperature에 따른 결과 차이"),
    Chapter("tokens", "1-6, 3-2", "max_tokens가 모자랄 때", "출력 상한을 일부러 작게 줍니다. 잘렸다고 알리고 다시 요청하지는 않아야 합니다.",
            (Command("tokens-commit", ("commit", "--safe-mode", "--max-tokens", "60"), replies=(replies.truncated_commit(),), brief=True),
             Command("tokens-pr", ("pr", "--safe-mode", "--max-tokens", "150"), state=COMMITTED, replies=(replies.PR_CUT,), brief=True))),
    Chapter("rules", "1-7, 3-4", "규칙을 어긴 응답 처리", "규칙을 어긴 응답을 준비해 넣습니다. 고쳐 쓰는 경우와 다시 요청하는 경우가 어떻게 갈리는지 봅니다.",
            (Command("rule-title", ("commit", "--safe-mode"), replies=(replies.LONG_TITLE,), brief=True),
             Command("rule-section", ("pr", "--safe-mode"), state=COMMITTED,
                     replies=(replies.PR_WITHOUT_TEST, replies.PR_FIXED), brief=True))),
    Chapter("safe", "4-2", "safe-mode 끄고 켜기", "비밀값이 섞인 변경을 --dry-run으로 비교합니다. API는 부르지 않습니다.",
            (Command("safe-off", ("commit", "--dry-run"), state=SECRETS, label="safe-mode 끔"),
             Command("safe-on", ("commit", "--safe-mode", "--dry-run"), state=SECRETS, label="safe-mode 켬")),
            compare="API로 나갈 내용의 차이"),
    Chapter("error", "2-4", "API가 오류를 돌려줄 때", "틀린 키로 요청합니다. 원인과 할 일을 알리고 종료 코드 1로 끝나야 합니다.",
            (Command("wrong-key", ("commit", "--safe-mode"), key=KEY_WRONG, replies=(replies.wrong_key(),), is_direct=True, brief=True),)),
)
