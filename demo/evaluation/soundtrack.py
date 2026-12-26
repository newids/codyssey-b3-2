"""평가 답변 영상의 소리. 음악, 효과음, 섞는 방법은 demo/video/sound.py 를 그대로 쓰고 장면별 악기 크기만 정한다."""

from __future__ import annotations

import numpy as np

import answers
import sound

MUSIC_GAIN = 0.24  # 말이 많은 영상이라 가이드 영상(0.30)보다 작게 깐다
ENDING = 6.0  # 마지막 화음이 울리는 시간(초)
# 항목별 악기 크기 (sound.LAYERS 순서: 화음, 분산화음, 베이스, 킥, 하이햇, 종)
GROUP_MIX = {
    "i": (0.8, 0.4, 0.0, 0.0, 0.0, 0.6),
    "1": (0.8, 0.7, 0.7, 0.3, 0.0, 0.0),
    "2": (0.9, 0.6, 0.8, 0.0, 0.0, 0.5),
    "3": (0.8, 0.8, 0.9, 0.5, 0.4, 0.0),
    "4": (1.0, 0.6, 0.8, 0.3, 0.2, 0.6),
    "o": (1.0, 0.5, 0.6, 0.0, 0.0, 1.0),
}


def write(film: dict, path: str) -> None:
    """film: 화면에서 읽은 {scenes: [{name, at}], cues, duration}"""
    script = answers.scenes()
    if [scene["name"] for scene in film["scenes"]] != [scene["id"] for scene in script]:
        raise ValueError("화면과 대본의 장면이 다릅니다. build_evaluation.py 를 다시 실행하세요.")
    duration, rng = film["duration"], np.random.default_rng(sound.SEED)
    length, t = int(duration * sound.RATE), np.arange(int(duration * sound.RATE)) / sound.RATE
    placed = [(scene["start"] + at, clip) for scene in script for at, clip in scene["voice"]]
    edges = np.minimum(1, t / sound.FADE_IN) * np.minimum(1, (duration - t) / sound.FADE_OUT)
    mix = {scene["id"]: GROUP_MIX[scene["id"][0]] for scene in script}
    track = sound.music(film["scenes"], duration, rng, mix, int((duration - ENDING) / sound.BAR))
    track *= MUSIC_GAIN * sound.duck(placed, length, sound.MUSIC_DUCK) * edges
    track += sound.effects(film["cues"], duration, rng) * sound.EFFECT_GAIN * sound.duck(placed, length, sound.EFFECT_DUCK)
    folder = str(answers.VOICE_DIR)
    track += sound.mixdown(length, [(at, sound.read_clip(clip["file"], folder), sound.VOICE_GAIN * np.sqrt(2), 0) for at, clip in placed])
    sound.master(track, path)
