"""index.html 을 영상(walkthrough.mp4)으로 녹화하고 소리를 입힌다. Playwright(Chromium), numpy, ffmpeg 가 필요하다.

    python3 demo/video/record_guide.py           # 화면과 소리를 모두 만든다
    python3 demo/video/record_guide.py --audio   # 이미 있는 walkthrough.mp4 의 소리만 바꾼다

실시간으로 찍지 않고 프레임마다 시각을 지정해 그리므로 끊김이 없다. 구간을 나눠 동시에 녹화한 뒤 이어 붙인다.
"""

from __future__ import annotations

import base64
import shutil
import subprocess
import sys
import tempfile
from collections.abc import Callable
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import Page, Playwright, sync_playwright

import sound

HERE = Path(__file__).resolve().parent
PAGE = (HERE / "index.html").as_uri() + "#still"
FPS, WORKERS, BATCH = 30, 4, 15  # BATCH: 한 번에 받아 오는 프레임 수
GRAB = """([first, count, fps]) => Array.from({length: count}, (_, i) => {
  film.render((first + i) / fps);
  return document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1];
})"""
BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


def open_page(playwright: Playwright, url: str = PAGE) -> Page:
    page = playwright.chromium.launch().new_page()
    page.goto(url)
    page.evaluate("film.ready")
    if not page.evaluate("[...document.fonts].some(f => f.status === 'loaded')"):
        raise RuntimeError("글꼴을 불러오지 못했습니다. 인터넷 연결을 확인하세요.")
    return page


def record(job: tuple[int, int, str, str]) -> str:
    first, last, path, url = job
    encoder = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(FPS), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", *BT709,
         "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-threads", "2", path], stdin=subprocess.PIPE)
    with sync_playwright() as playwright:
        page = open_page(playwright, url)
        for start in range(first, last, BATCH):
            for frame in page.evaluate(GRAB, [start, min(BATCH, last - start), FPS]):
                encoder.stdin.write(base64.b64decode(frame))
        page.context.browser.close()
    encoder.stdin.close()
    if encoder.wait() != 0:
        raise RuntimeError(f"ffmpeg 인코딩에 실패했습니다: {path}")
    return path


def read_film(url: str = PAGE) -> dict:
    """소리를 만들 때 필요한 장면 시각, 효과음 목록, 길이를 읽는다."""
    with sync_playwright() as playwright:
        page = open_page(playwright, url)
        film = page.evaluate("({duration: film.duration, cues: film.cues, scenes: film.scenes.map(({name, at}) => ({name, at}))})")
        page.context.browser.close()
    return film


def record_picture(total: int, folder: str, url: str = PAGE) -> Path:
    """구간을 나눠 녹화하고 소리 없는 영상 하나로 이어 붙인다."""
    edges = [total * i // WORKERS for i in range(WORKERS + 1)]
    jobs = [(edges[i], edges[i + 1], str(Path(folder, f"{i}.mp4")), url) for i in range(WORKERS)]
    with ProcessPoolExecutor(WORKERS) as pool:
        parts = list(pool.map(record, jobs))
    listing, picture = Path(folder, "list.txt"), Path(folder, "picture.mp4")
    listing.write_text("".join(f"file '{part}'\n" for part in parts), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(picture)], check=True)
    return picture


def produce(target: Path, write_sound: Callable[[dict, str], None], url: str = PAGE, is_audio_only: bool = False) -> None:
    """url 의 화면을 녹화하고 write_sound(film, 파일)가 만든 소리를 입혀 target 에 저장한다."""
    film = read_film(url)
    total = round(film["duration"] * FPS)
    with tempfile.TemporaryDirectory() as folder:
        # 대본이 어긋나면 오래 걸리는 녹화보다 먼저 알 수 있게 소리부터 만든다
        audio, result = Path(folder, "sound.m4a"), Path(folder, "result.mp4")
        write_sound(film, str(audio))
        picture = target if is_audio_only else record_picture(total, folder, url)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(picture), "-i", str(audio), "-map", "0:v", "-map", "1:a",
                        "-c", "copy", "-movflags", "+faststart", str(result)], check=True)
        shutil.move(result, target)
    print(f"{target} ({target.stat().st_size:,} bytes, {total}프레임)")


def main() -> int:
    produce(HERE / "walkthrough.mp4", sound.write, is_audio_only="--audio" in sys.argv[1:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
