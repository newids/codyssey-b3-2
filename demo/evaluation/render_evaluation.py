"""stage.html 을 evaluation.mp4 로 녹화한다. 녹화와 소리 합성은 demo/video 의 코드를 쓴다.

    python3 demo/evaluation/render_evaluation.py           # 화면과 소리를 모두 만든다 (Playwright, numpy, ffmpeg 필요)
    python3 demo/evaluation/render_evaluation.py --audio   # 이미 있는 evaluation.mp4 의 소리만 바꾼다
    python3 demo/evaluation/render_evaluation.py --voice   # 대본을 고친 뒤 음성을 다시 만든다 (supertonic, ffmpeg 필요)
"""

from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "video")]


def make_voice() -> None:
    import answers
    import narration

    narration.generate(answers.spoken(), str(answers.VOICE_DIR))
    print("build_evaluation.py 를 이어서 실행하세요.")


def main() -> int:
    if "--voice" in sys.argv[1:]:
        make_voice()
        return 0
    import record_guide
    import soundtrack

    record_guide.produce(HERE / "evaluation.mp4", soundtrack.write, (HERE / "stage.html").as_uri() + "#still", "--audio" in sys.argv[1:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
