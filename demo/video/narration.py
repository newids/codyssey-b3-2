"""가이드 영상의 한국어 나레이션 대본과 음성 생성기.

    python3 demo/video/narration.py      # demo/video/voice/ 를 다시 만든다 (pip install supertonic, ffmpeg 필요)

음성은 공개 모델 Supertonic 3(OpenRAIL-M)으로 만든 AI 음성이다. 처음 실행할 때 모델(약 400MB)을 받는다.
만든 음성은 저장소에 두므로, 대본을 고칠 때만 다시 실행하면 된다. 고친 문장만 새로 만든다.
"""

import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")
MANIFEST = "clips.json"
VOICE = "F1"
SPEED = 1.08
STEPS = 10
MIN_GAP = 0.15  # 문장 사이에 두는 최소 간격(초)

# (장면, 장면 안에서 시작하는 시각, 읽을 문장). 영어와 숫자는 소리 나는 대로 적는다.
SCRIPT = (
    ("소개", 0.6, "코드 파일을 여섯 개 고쳤습니다."),
    ("소개", 4.0, "그런데 남긴 말은 수정, 한마디뿐입니다."),
    ("소개", 7.2, "이 설명을 에이아이가 대신 쓰게 해 봅니다."),
    ("1단계", 0.6, "명령 한 줄이면 시작합니다."),
    ("1단계", 3.6, "무엇을 쓸지, 비밀값을 가릴지 여기서 고릅니다."),
    ("1단계", 7.0, "끝나면 종료 코드로 결과를 알려 줍니다."),
    ("2단계", 0.5, "먼저 저장소에서 바뀐 파일을 찾고,"),
    ("2단계", 3.2, "바뀐 줄을 읽어 옵니다."),
    ("2단계", 5.6, "읽기만 할 뿐, 저장소는 건드리지 않습니다."),
    ("3단계", 0.5, "보내기 전에 비밀값부터 찾습니다."),
    ("3단계", 3.2, "이메일과 전화번호, 토큰을 가립니다."),
    ("3단계", 6.4, "비밀 파일은 이름만 보냅니다."),
    ("3단계", 9.4, "가리고 남은 내용만 에이아이에게 갑니다."),
    ("4단계", 0.4, "프롬프트에는 형식과 길이를 먼저 적습니다."),
    ("4단계", 4.0, "없는 내용은 지어내지 말라고 하고,"),
    ("4단계", 7.0, "바뀐 내용은 태그로 감쌉니다."),
    ("4단계", 10.0, "규칙과 자료를 이렇게 나눴습니다."),
    ("5단계", 0.5, "에이아이도 규칙을 어깁니다."),
    ("5단계", 3.2, "제목이 너무 길면,"),
    ("5단계", 5.1, "코드가 잘라서 고칩니다."),
    ("5단계", 7.4, "항목이 통째로 빠졌으면,"),
    ("5단계", 9.8, "딱 한 번만 다시 물어봅니다."),
    ("6단계", 0.4, "모듈마다 맡은 일이 다릅니다."),
    ("6단계", 3.0, "이어 붙이면 도구 하나가 됩니다."),
    ("6단계", 5.8, "에이아이 서비스는 옵션으로 바꿉니다."),
    ("7단계", 0.6, "실제로 실행한 기록입니다."),
    ("7단계", 4.4, "에이아이는 한 번만 불렀습니다."),
    ("7단계", 7.4, "커밋 메시지가 나왔고,"),
    ("7단계", 10.0, "피알 설명에는 이유와 확인 방법까지 담깁니다."),
    ("8단계", 0.5, "기능마다 테스트를 붙였습니다."),
    ("8단계", 3.2, "가짜 응답을 쓰니 비용은 들지 않습니다."),
    ("8단계", 6.6, "이백열아홉 개, 모두 통과했습니다."),
    ("요약", 0.6, "바뀐 내용을 모으고,"),
    ("요약", 2.9, "비밀값을 가리고,"),
    ("요약", 5.4, "초안을 쓰고,"),
    ("요약", 7.9, "마지막으로 다듬습니다."),
    ("9단계", 1.0, "커밋도 피알도, 초안은 맡기고,"),
    ("9단계", 4.5, "검토는 사람이 합니다."),
)


def load_clips(folder=VOICE_DIR):
    with open(os.path.join(folder, MANIFEST), encoding="utf-8") as fh:
        return json.load(fh)["clips"]


def save_clips(clips, folder=VOICE_DIR):
    with open(os.path.join(folder, MANIFEST), "w", encoding="utf-8") as fh:
        json.dump({"model": "supertonic-3", "clips": clips}, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def timeline(starts):
    """장면별 시작 시각을 받아 [(절대 시각, 음성 정보), ...]를 돌려준다. 말이 겹치면 오류를 낸다."""
    clips = load_clips()
    if [clip["text"] for clip in clips] != [text for _, _, text in SCRIPT]:
        raise ValueError("대본과 음성이 다릅니다. python3 demo/video/narration.py 를 다시 실행하세요.")
    placed = [(starts[scene] + at, clip) for (scene, at, _), clip in zip(SCRIPT, clips)]
    for (start, clip), (following, _) in zip(placed, placed[1:]):
        if start + clip["seconds"] + MIN_GAP > following:
            raise ValueError("나레이션이 겹칩니다({:.2f}초 부족): {}".format(
                start + clip["seconds"] + MIN_GAP - following, clip["text"]))
    return placed


def trim(wav, rate):
    """앞뒤의 조용한 부분을 잘라 시작 시각이 정확히 맞게 한다."""
    import numpy as np
    loud = np.flatnonzero(np.abs(wav) > 0.01 * np.abs(wav).max())
    return wav[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]


def synthesize(tts, style, text, path):
    import numpy as np
    import soundfile
    wav, _ = tts.synthesize(text, voice_style=style, lang="ko", total_steps=STEPS, speed=SPEED)
    wav = trim(np.squeeze(wav), tts.sample_rate)
    with tempfile.TemporaryDirectory() as folder:
        source = os.path.join(folder, "clip.wav")
        soundfile.write(source, wav, tts.sample_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", source, "-ac", "1", "-c:a", "libopus",
                        "-b:a", "48k", path], check=True)
    return round(len(wav) / tts.sample_rate, 3)


def generate(texts, folder):
    """texts 의 음성을 folder 에 만든다. 이미 만든 것과 순번, 문장, 설정이 같으면 그대로 쓴다."""
    from supertonic import TTS
    tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
    style = tts.get_voice_style(VOICE)
    os.makedirs(folder, exist_ok=True)
    made = load_clips(folder) if os.path.exists(os.path.join(folder, MANIFEST)) else []
    clips = []
    for number, text in enumerate(texts, 1):
        clip = {"file": "{:02d}.ogg".format(number), "text": text, "voice": VOICE, "speed": SPEED}
        same = next((old for old in made if {**old, "seconds": 0} == {**clip, "seconds": 0}), None)
        clips.append(same or {**clip, "seconds": synthesize(tts, style, text, os.path.join(folder, clip["file"]))})
        save_clips(clips + made[len(clips):], folder)  # 중간에 멈춰도 이어서 만들 수 있다
    save_clips(clips, folder)
    print("{}: {}개, {:.1f}초".format(folder, len(clips), sum(clip["seconds"] for clip in clips)))


def main():
    generate([text for _, _, text in SCRIPT], VOICE_DIR)


if __name__ == "__main__":
    sys.exit(main())
