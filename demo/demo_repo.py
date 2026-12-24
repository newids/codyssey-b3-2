"""시연에 쓰는 git 저장소를 임시 폴더에 만든다.

내용은 보너스 1에서 실제로 PR 을 올린 B2-1 의 변경이다(https://github.com/newids/codyssey-b2-1/pull/1).
fixtures/before.patch 는 변경 전 파일 6개, change.patch 는 그 PR 의 diff(6개 파일 143줄)다.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

FIXTURES = Path(__file__).resolve().parent / "fixtures"
BRANCH = "feature/search-amount-range"
SUBJECT = "feat: search 명령에 금액 범위 옵션(--min-amount, --max-amount) 추가"
CLEAN, STAGED, COMMITTED, SECRETS = "clean", "staged", "committed", "secrets"
GIT_ENV = {
    "GIT_CONFIG_GLOBAL": os.devnull,  # 사용자 설정(전역 gitignore, 서명 등)이 결과를 바꾸지 않게 한다
    "GIT_CONFIG_SYSTEM": os.devnull,
    # 설정 파일을 비워도 ~/.config/git/ignore, attributes 는 읽으므로 따로 막는다
    "GIT_CONFIG_COUNT": "2",
    "GIT_CONFIG_KEY_0": "core.excludesFile", "GIT_CONFIG_VALUE_0": os.devnull,
    "GIT_CONFIG_KEY_1": "core.attributesFile", "GIT_CONFIG_VALUE_1": os.devnull,
    "GIT_AUTHOR_NAME": "demo",
    "GIT_AUTHOR_EMAIL": "demo@example.com",
    "GIT_COMMITTER_NAME": "demo",
    "GIT_COMMITTER_EMAIL": "demo@example.com",
    "GIT_AUTHOR_DATE": "2026-10-13T09:00:00+09:00",
    "GIT_COMMITTER_DATE": "2026-10-13T09:00:00+09:00",
}
# safe-mode 장면에만 더하는 파일. 값은 모두 시연용으로 지어냈다
SECRET_FILES = {
    ".env": "SYNC_API_KEY=demo-key-93b1f0\nDB_PASSWORD=demo-pass-7721\n",
    "budget_app/sync.py": '"""가계부 동기화 설정."""\n\nOWNER_EMAIL = "kim.dev@example.com"\n'
                          'OWNER_PHONE = "010-1234-5678"\nSYNC_TOKEN = "demo-4f9a2c7e1b"\n',
}


def _git(root: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=root, check=True, capture_output=True, env={**os.environ, **GIT_ENV})


def create(root: Path, state: str) -> Path:
    """state 상태의 저장소를 root 에 만든다."""
    if state not in (CLEAN, STAGED, COMMITTED, SECRETS):
        raise ValueError(f"모르는 저장소 상태입니다: {state}")
    _git(root, "init", "-q", "-b", "main")
    _git(root, "apply", "--index", str(FIXTURES / "before.patch"))
    _git(root, "commit", "-q", "-m", "feat: 파일 기반 콘솔 용돈 기입장(budget_app) 구현")
    if state == CLEAN:
        return root
    _git(root, "checkout", "-q", "-b", BRANCH)
    _git(root, "apply", "--index", str(FIXTURES / "change.patch"))
    if state == COMMITTED:
        _git(root, "commit", "-q", "-m", SUBJECT)
    if state == SECRETS:
        for name, content in SECRET_FILES.items():
            (root / name).write_text(content, encoding="utf-8")
    return root
