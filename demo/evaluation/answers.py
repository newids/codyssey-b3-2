"""평가 답변 영상의 대본과 시간표. 평가 문항 하나가 장면 하나다.

문항은 docs/14-evaluation-item-answers.md 에서 그대로 읽는다. 답변은 그 문서를 따르되, 코드나 실행 기록과 다르면 코드와 기록을 따른다.
장면 길이는 음성 길이(voice/clips.json)로 정한다. 읽을 말을 고치면 음성을 다시 만들어야 한다.

    python3 demo/evaluation/render_evaluation.py --voice
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE.parent / "video"))

import narration  # noqa: E402

SOURCE, VOICE_DIR = ROOT / "docs" / "14-evaluation-item-answers.md", HERE / "voice"
GROUPS = {"1": "실행 확인", "2": "설계 설명", "3": "파라미터·프롬프트·검증", "4": "운영 관점"}
LEAD, GAP, TAIL = 0.9, 0.45, 1.5  # 답변 화면이 열리고 첫 말까지, 말과 말 사이, 마지막 말 뒤(초)
ASK_AT = 0.5  # 질문 카드가 뜬 뒤 질문을 읽기 시작하는 시각
MIN_QUESTION, READ_SPEED = 4.6, 14  # 질문만 보여 주는 최소 시간(초), 1초에 읽는 글자 수

INTRO = {"id": "intro", "name": "소개", "lines": (
    ("커밋·PR 도우미 ai-gitgen의 평가 문항 18개에 답합니다.", "커밋과 피알 도우미의 평가 문항 열여덟 개에, 차례로 답합니다."),
    ("로그와 결과는 도구를 실행한 기록입니다. 지어낸 예시는 따로 표시합니다.", "화면의 로그와 결과는 도구를 실행한 기록입니다. 지어낸 예시는, 따로 표시합니다."))}
OUTRO = {"id": "outro", "name": "마무리", "lines": (
    ("18개 문항에 코드와 실행 기록으로 답했습니다.", "열여덟 개 문항에, 코드와 실행 기록으로 답했습니다."),
    ("API 키가 없어도 --dry-run과 테스트로 직접 확인할 수 있습니다.", "에이피아이 키가 없어도, 미리 보기와 테스트로 직접 확인할 수 있습니다."))}

# ask: 질문을 짧게 읽는 말, lines: (자막, 읽을 말), basis: 답의 근거 파일. 영어와 숫자는 소리 나는 대로 적는다.
ITEMS = {
    "1-1": {"name": "커밋 메시지", "basis": ("README.md", "ai_gitgen/commands.py", "ai_gitgen/formatter.py"),
            "ask": "일 다시 일. 커밋 메시지 생성 명령을 실행하면, 무엇이 출력되는가?", "lines": (
        ("저장소 루트에서 commit 명령을 실행합니다.", "저장소 루트에서, 커밋 명령을 실행합니다."),
        ("진행 로그는 stderr로, 초안은 stdout으로 나옵니다.", "진행 로그는 표준 오류로, 초안은 표준 출력으로 나옵니다."),
        ("초안은 제목 한 줄, 빈 줄, 불릿 본문으로 되어 있습니다.", "초안은 제목 한 줄과, 항목으로 나눈 본문으로 되어 있습니다."))},
    "1-2": {"name": "PR 초안", "basis": ("README.md", "ai_gitgen/git_collector.py", "docs/08-bonus-1-report.md"),
            "ask": "일 다시 이. 피알 명령을 실행하면, 제목과 본문 초안이 나오는가?", "lines": (
        ("--context에 바꾼 이유를 적어 pr 명령을 실행합니다.", "바꾼 이유를 함께 적어, 피알 명령을 실행합니다."),
        ("main 이후의 커밋과 아직 커밋하지 않은 변경을 함께 읽습니다.", "메인 이후의 커밋과, 아직 커밋하지 않은 변경을 함께 읽습니다."),
        ("PR 제목 한 줄과 본문 초안이 나옵니다.", "피알 제목 한 줄과, 본문 초안이 나옵니다."))},
    "1-3": {"name": "API 키 없음", "basis": ("ai_gitgen/config.py", "ai_gitgen/commands.py", "tests/test_cli.py"),
            "ask": "일 다시 삼. 에이피아이 키 없이 실행하면, 오류를 알리고 끝나는가?", "lines": (
        ("키가 없으면 이유와 설정 방법을 알려 줍니다.", "키가 없으면, 이유와 설정 방법을 알려 줍니다."),
        ("git을 읽기 전에 멈추고 API도 부르지 않습니다.", "저장소를 읽기 전에 멈추고, 에이피아이도 부르지 않습니다."),
        ("종료 코드는 2입니다. 설정을 고치라는 뜻입니다.", "종료 코드는 이번. 설정을 고치라는 뜻입니다."))},
    "1-4": {"name": "변경 없음", "basis": ("ai_gitgen/commands.py", "ai_gitgen/config.py", "tests/test_cli.py"),
            "ask": "일 다시 사. 변경 사항이 없을 때, 안내 메시지가 나오는가?", "lines": (
        ("고친 파일이 없는 저장소에서 실행합니다.", "고친 파일이 없는 저장소에서 실행합니다."),
        ("변경 사항이 없다고 안내하고, API는 부르지 않습니다.", "변경 사항이 없다고 안내하고, 에이피아이는 부르지 않습니다."),
        ("오류와 구분되도록 종료 코드 3으로 끝납니다.", "오류와 구분되도록, 종료 코드 삼번으로 끝납니다."))},
    "1-5": {"name": "PR 세 섹션", "basis": ("ai_gitgen/validators.py", "tests/test_validators.py", "tests/test_cli.py"),
            "ask": "일 다시 오. 피알 본문의 세 섹션에, 불릿이 하나 이상 있는가?", "lines": (
        ("본문에는 Why, What, How to Test가 차례로 있습니다.", "본문에는 이유, 변경 내용, 확인 방법이 차례로 있습니다."),
        ("실제 초안의 불릿은 1개, 4개, 3개입니다.", "실제 초안의 불릿은, 한 개, 네 개, 세 개입니다."),
        ("섹션이 빠진 응답이 오면 한 번 다시 요청합니다.", "섹션이 빠진 응답이 오면, 한 번 다시 요청합니다."),
        ("그래도 없으면 (작성 필요)로 채워 사람에게 넘깁니다.", "그래도 없으면, 작성 필요라고 채워 사람에게 넘깁니다."))},
    "1-6": {"name": "옵션 바꿔 보기", "basis": ("docs/11-temperature-experiment.md", "README.md"),
            "ask": "일 다시 육. 옵션을 바꾸면 달라지는 출력을, 재현할 수 있는가?", "lines": (
        ("temperature 0.0에서는 제목이 3번 모두 같았습니다.", "온도를 영으로 두면, 제목이 세 번 모두 같았습니다."),
        ("1.0에서는 옵션 이름을 적는 방식이 매번 달랐습니다.", "일로 올리면, 옵션 이름을 적는 방식이 매번 달랐습니다."),
        ("max_tokens를 60으로 낮추면 첫 불릿 중간에서 잘립니다.", "출력 상한을 육십으로 낮추면, 첫 불릿 중간에서 잘립니다."))},
    "1-7": {"name": "길이와 형식", "basis": ("ai_gitgen/validators.py", "ai_gitgen/config.py", "tests/test_validators.py"),
            "ask": "일 다시 칠. 출력이 길이와 형식 규칙을 지키는가?", "lines": (
        ("실제 제목은 57자입니다. 권장은 50자, 최대는 72자입니다.", "실제 제목은 쉰일곱 자입니다. 권장은 쉰 자, 최대는 일흔두 자입니다."),
        ("형식, 마침표, 불릿, PR 섹션도 코드가 확인합니다.", "형식과 마침표, 불릿과 피알 섹션도 코드가 확인합니다."),
        ("81자 제목을 넣으면 72자에서 끊고, 나머지는 본문으로 옮깁니다.", "여든한 자 제목을 넣으면, 일흔두 자에서 끊고 나머지는 본문으로 옮깁니다."))},
    "2-1": {"name": "수집과 호출 분리", "basis": ("ai_gitgen/git_collector.py", "ai_gitgen/providers.py", "ai_gitgen/records.py"),
            "ask": "이 다시 일. 변경 수집과 에이피아이 호출을, 왜 나눴는가?", "lines": (
        ("둘은 바뀌는 이유가 달라서 나눴습니다.", "둘은 바뀌는 이유가 달라서 나눴습니다."),
        ("수집은 git 출력을, 호출은 서비스마다 다른 형식을 다룹니다.", "수집은 저장소의 출력을, 호출은 서비스마다 다른 형식을 다룹니다."),
        ("그래서 API 키와 네트워크 없이 각각 테스트할 수 있습니다.", "그래서 에이피아이 키와 네트워크 없이, 각각 테스트할 수 있습니다."),
        ("둘 사이에 safe-mode와 --dry-run도 끼워 넣었습니다.", "둘 사이에, 비밀값 가리기와 미리 보기도 끼워 넣었습니다."))},
    "2-2": {"name": "프롬프트와 출력 분리", "basis": ("ai_gitgen/prompts.py", "ai_gitgen/validators.py", "ai_gitgen/formatter.py", "tests/test_prompts.py"),
            "ask": "이 다시 이. 프롬프트와 출력 규칙을, 어떻게, 왜 나눴는가?", "lines": (
        ("prompts.py는 모델에게 요구할 내용을 적습니다.", "프롬프트 모듈은, 모델에게 요구할 내용을 적습니다."),
        ("validators.py는 모델이 실제로 어긴 것을 찾아 고칩니다.", "검증 모듈은, 모델이 실제로 어긴 것을 찾아 고칩니다."),
        ("모델은 지시를 어길 수 있어, 길이는 코드가 보장합니다.", "모델은 지시를 어길 수 있어서, 길이는 코드가 보장합니다."),
        ("한쪽을 고쳐도 다른 쪽 코드는 그대로 둘 수 있습니다.", "한쪽을 고쳐도, 다른 쪽 코드는 그대로 둘 수 있습니다."))},
    "2-3": {"name": "CLI 옵션", "basis": ("ai_gitgen/cli.py", "ai_gitgen/config.py", "docs/11-temperature-experiment.md"),
            "ask": "이 다시 삼. 에이피아이 설정을, 왜 명령 옵션으로 만들었는가?", "lines": (
        ("같은 변경에 설정 하나만 바꿔 비교하기 위해서입니다.", "같은 변경에, 설정 하나만 바꿔 비교하기 위해서입니다."),
        ("모델, 표현의 변동 폭, 출력 상한을 따로 정합니다.", "모델과 표현의 변동 폭, 출력 상한을 따로 정합니다."),
        ("쓴 설정은 실행할 때마다 로그에 남습니다.", "쓴 설정은, 실행할 때마다 로그에 남습니다."),
        ("temperature 실험 9번도 이 옵션으로 했습니다.", "온도 실험 아홉 번도, 이 옵션으로 했습니다."))},
    "2-4": {"name": "오류 처리", "basis": ("ai_gitgen/errors.py", "ai_gitgen/cli.py", "ai_gitgen/providers.py", "tests/test_providers.py"),
            "ask": "이 다시 사. 오류 처리는, 어떻게, 왜 그렇게 구현했는가?", "lines": (
        ("모든 오류를 main 한곳에서 받아 원인을 알립니다.", "모든 오류를 한곳에서 받아, 원인을 알립니다."),
        ("실행 전에 고칠 설정은 2, 실행 중 오류는 1로 끝납니다.", "실행 전에 고칠 설정은 이번, 실행 중 오류는 일번으로 끝납니다."),
        ("키가 틀렸을 때와 요청이 몰렸을 때, 할 일을 다르게 알립니다.", "키가 틀렸을 때와 요청이 몰렸을 때, 할 일을 다르게 알립니다."),
        ("종료 코드가 다르니 스크립트에서도 나눠 처리할 수 있습니다.", "종료 코드가 다르니, 스크립트에서도 나눠 처리할 수 있습니다."))},
    "3-1": {"name": "temperature", "basis": ("docs/11-temperature-experiment.md", "ai_gitgen/config.py", "ai_gitgen/model_registry.py"),
            "ask": "삼 다시 일. 온도 값을 바꾸면, 결과가 어떻게 달라지는가?", "lines": (
        ("다음 토큰을 고를 때 확률을 얼마나 고르게 볼지 정합니다.", "다음 말을 고를 때, 확률을 얼마나 고르게 볼지 정하는 값입니다."),
        ("0.0에서는 제목이 같고, 본문 낱말만 조금 달랐습니다.", "영에서는 제목이 같고, 본문 낱말만 조금 달랐습니다."),
        ("0.5에서는 한 번, 테스트를 설명한 불릿이 빠졌습니다.", "영 점 오에서는 한 번, 테스트를 설명한 불릿이 빠졌습니다."),
        ("1.0에서는 쉼표, 백틱, 빗금으로 표기가 흔들렸습니다.", "일에서는 쉼표와 백틱, 빗금으로 표기가 흔들렸습니다."),
        ("표기가 일정해야 하므로 기본값은 0.3으로 낮게 두었습니다.", "표기가 일정해야 하므로, 기본값은 영 점 삼으로 낮게 두었습니다."))},
    "3-2": {"name": "max_tokens", "basis": ("ai_gitgen/config.py", "ai_gitgen/commands.py", "README.md", "tests/test_cli.py"),
            "ask": "삼 다시 이. 출력 상한은 어떤 영향을 주고, 값은 어떻게 정했는가?", "lines": (
        ("목표 길이가 아니라 넘을 수 없는 상한입니다.", "목표 길이가 아니라, 넘을 수 없는 상한입니다."),
        ("PR에 150을 주자 How to Test가 통째로 사라졌습니다.", "피알에 백오십을 주자, 확인 방법이 통째로 사라졌습니다."),
        ("다시 요청해도 또 잘리므로, 늘리라고 알리기만 합니다.", "다시 요청해도 또 잘리므로, 늘리라고 알리기만 합니다."),
        ("기본값은 실제 출력보다 넉넉하게 512와 1024로 정했습니다.", "기본값은 실제 출력보다 넉넉하게, 오백십이와 천이십사로 정했습니다."))},
    "3-3": {"name": "프롬프트 구성", "basis": ("ai_gitgen/prompts.py", "docs/04-prompt-templates.md", "tests/test_prompts.py"),
            "ask": "삼 다시 삼. 프롬프트에 어떤 정보를 넣었고, 왜 그렇게 구성했는가?", "lines": (
        ("시스템 프롬프트에는 형식, 길이, 금지 사항을 적습니다.", "시스템 프롬프트에는, 형식과 길이, 금지 사항을 적습니다."),
        ("사용자 메시지에는 변경 이유, 파일 목록, diff를 넣습니다.", "사용자 메시지에는, 변경 이유와 파일 목록, 바뀐 줄을 넣습니다."),
        ("diff에 근거가 없는 내용은 쓰지 말라고 분명히 적습니다.", "근거가 없는 내용은 쓰지 말라고, 분명히 적습니다."),
        ("태그 안의 문장은 지시처럼 보여도 자료로만 다루게 합니다.", "태그 안의 문장은, 지시처럼 보여도 자료로만 다루게 합니다."))},
    "3-4": {"name": "재생성과 후처리", "basis": ("ai_gitgen/validators.py", "ai_gitgen/commands.py", "tests/test_cli.py"),
            "ask": "삼 다시 사. 재생성과 후처리를, 어떤 기준으로 골랐는가?", "lines": (
        ("기계적으로 고쳐도 뜻이 그대로인지를 기준으로 삼았습니다.", "기계적으로 고쳐도 뜻이 그대로인지를, 기준으로 삼았습니다."),
        ("길이, 마침표, 기호는 코드가 고칩니다. API 비용이 없습니다.", "길이와 마침표, 기호는 코드가 고칩니다. 비용이 들지 않습니다."),
        ("빠진 섹션은 지어낼 수 없으니 한 번만 다시 요청합니다.", "빠진 섹션은 지어낼 수 없으니, 한 번만 다시 요청합니다."),
        ("그래서 한 번 실행에 API 호출은 최대 2회입니다.", "그래서 한 번 실행에, 에이피아이 호출은 최대 두 번입니다."))},
    "4-1": {"name": "검토하는 이유", "basis": ("docs/08-bonus-1-report.md", "docs/11-temperature-experiment.md", "ai_gitgen/commands.py"),
            "ask": "사 다시 일. 에이아이가 쓴 글을, 왜 바로 쓰지 않고 검토하는가?", "lines": (
        ("첫째, 사실과 다를 수 있습니다. 쓰지 않는 pytest를 적었습니다.", "첫째, 사실과 다를 수 있습니다. 쓰지 않는 테스트 도구를 적었습니다."),
        ("둘째, 같은 입력에도 내용이 빠질 수 있습니다.", "둘째, 같은 입력에도 내용이 빠질 수 있습니다."),
        ("셋째, 커밋과 PR은 작성자가 책임지는 팀의 기록입니다.", "셋째, 커밋과 피알은, 작성자가 책임지는 팀의 기록입니다."),
        ("그래서 git에 쓰지 않고, 매번 검토하라고 알립니다.", "그래서 저장소에 쓰지 않고, 매번 검토하라고 알립니다."))},
    "4-2": {"name": "민감정보", "basis": ("ai_gitgen/sanitizer.py", "ai_gitgen/config.py", "docs/10-bonus-3-report.md", "tests/test_sanitizer.py"),
            "ask": "사 다시 이. 민감정보는 언제 섞이고, 어떻게 막는가?", "lines": (
        ("비밀 파일이나 토큰, 고객 연락처가 diff에 섞일 수 있습니다.", "비밀 파일이나 토큰, 고객 연락처가 섞여 들어갈 수 있습니다."),
        ("비밀 파일은 빼고, 값은 가리고, 보내는 양을 제한합니다.", "비밀 파일은 빼고, 값은 가리고, 보내는 양을 제한합니다."),
        ("옵션을 꺼도 같은 규칙으로 검사해 보내기 전에 경고합니다.", "옵션을 꺼도 같은 규칙으로 검사해, 보내기 전에 경고합니다."),
        ("사번 규칙을 더하자 노출이 12건에서 0건으로 줄었습니다.", "사번 규칙을 더하자, 노출이 열두 건에서 영 건으로 줄었습니다."),
        ("모르는 형태는 놓칠 수 있어, 비밀값은 커밋하지 않는 것이 원칙입니다.", "모르는 형태는 놓칠 수 있어서, 비밀값은 커밋하지 않는 것이 원칙입니다."))},
    "4-3": {"name": "다음 개선", "basis": ("docs/03-evaluation-answers.md", "docs/09-bonus-2-report.md", "README.md"),
            "ask": "사 다시 삼. 팀에 적용한다면, 무엇부터 더하고 싶은가?", "lines": (
        ("1순위는 커밋 편집기에 초안을 미리 채우는 git 훅입니다.", "가장 먼저, 커밋 편집기에 초안을 미리 채우는 훅을 만들겠습니다."),
        ("써 보니 초안을 만들 때보다 적용할 때가 더 번거로웠습니다.", "써 보니, 초안을 만들 때보다 적용할 때가 더 번거로웠습니다."),
        ("2순위는 팀 컨벤션 파일에 꼭 지킬 규칙만 고르는 일입니다.", "다음은, 팀 설정 파일에 꼭 지킬 규칙만 고르는 일입니다."),
        ("3순위는 사용량 기록과 자동 재시도입니다.", "그다음은, 사용량 기록과 자동 재시도입니다."),
        ("PR 자동 생성은 사람이 보증한다는 원칙에 맞지 않아 미뤘습니다.", "피알 자동 생성은, 사람이 보증한다는 원칙에 맞지 않아 미뤘습니다."))},
}


def questions() -> dict[str, str]:
    """문서에서 {문항 번호: 질문} 을 읽는다. 마크다운 백틱만 뺀다. 항목 1은 표, 나머지는 제목에 있다."""
    found = re.findall(r"^(?:\| (\d-\d) \| (.+?) \||### (\d-\d)\. (.+))", SOURCE.read_text(encoding="utf-8"), re.MULTILINE)
    return {row or head: (cell or title).strip().replace("`", "") for row, cell, head, title in found}


def spoken() -> list[str]:
    """영상 순서대로 읽을 말"""
    items = [text for item in ITEMS.values() for text in (item["ask"], *(say for _, say in item["lines"]))]
    return [*(say for _, say in INTRO["lines"]), *items, *(say for _, say in OUTRO["lines"])]


def _place(lines: tuple, clips: list[dict], at: float) -> tuple[list, list, float]:
    """자막과 음성을 at 부터 차례로 놓는다. 음성이 짧아도 자막을 읽을 시간은 둔다."""
    captions, voices = [], []
    for (caption, _), clip in zip(lines, clips):
        captions.append([round(at, 2), caption])
        voices.append([round(at, 2), clip])
        at += max(clip["seconds"] + GAP, len(caption) / READ_SPEED)
    return captions, voices, at


def scenes() -> list[dict]:
    """장면마다 {id, name, start, dur, q, question, lines, voice, basis}. q: 질문 카드가 넘어가기 시작하는 시각."""
    clips, result, start, asked = iter(narration.load_clips(VOICE_DIR)), [], 0.0, questions()
    for item in (INTRO, *({"id": key, **value} for key, value in ITEMS.items()), OUTRO):
        question, ask, begin = asked.get(item["id"], ""), [], 0.0
        if question:
            clip = next(clips)
            ask = [[ASK_AT, clip]]
            begin = max(MIN_QUESTION, ASK_AT + clip["seconds"] + 0.4, len(question) / READ_SPEED + 0.6)
        lines, voices, end = _place(item["lines"], [next(clips) for _ in item["lines"]], begin + LEAD)
        dur = round(end - GAP + TAIL, 2)
        result.append({"id": item["id"], "name": item["name"], "group": GROUPS.get(item["id"][0], ""), "start": round(start, 2), "dur": dur,
                       "q": round(begin, 2), "question": question, "lines": lines, "voice": [*ask, *voices], "basis": list(item.get("basis", ()))})
        start += dur
    return result
