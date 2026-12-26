"""시연 재생기와 가이드 모션 그래픽: 기록이 실제 동작과 같고, 만들어 둔 HTML 이 최신인지 확인한다."""

from __future__ import annotations

import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
DEMO = ROOT / "demo"
sys.path[:0] = [str(DEMO), str(DEMO / "player"), str(DEMO / "video")]

import build_guide  # noqa: E402
import build_player  # noqa: E402
import narration  # noqa: E402
import replies  # noqa: E402
import tracer  # noqa: E402
from scenarios import CHAPTERS  # noqa: E402

COMMANDS = {command.id: command for chapter in CHAPTERS for command in chapter.commands}
RECIPES = ("element-body-moves", "glass-pill-dictation-typing", "graze-face-tour", "integration-hub-map",
           "list-stack-press", "typewriter-moves", "vertical-word-roll-blur-cycle", "word-relay-filmstrip")


def transcript(result: dict) -> str:
    """터미널에 보이는 전체 글: 로그 다음에 결과"""
    return "\n".join([*(line for step in result["steps"] for line in step["log"]), result["out"].rstrip("\n")])


class ReplayTests(unittest.TestCase):
    def test_commit_replay_equals_readme_record(self) -> None:
        self.assertEqual(transcript(tracer.run(COMMANDS["commit"])), replies.readme_log("commit --safe-mode"))

    def test_pr_replay_equals_readme_record(self) -> None:
        self.assertEqual(transcript(tracer.run(COMMANDS["pr"])), replies.readme_log(replies.PR_COMMAND))

    def test_exit_codes_cover_every_documented_case(self) -> None:
        codes = {name: tracer.run(COMMANDS[name])["exit"] for name in ("commit", "wrong-key", "key-missing", "no-changes")}

        self.assertEqual(codes, {"commit": 0, "wrong-key": 1, "key-missing": 2, "no-changes": 3})

    def test_broken_structure_is_requested_again_only_once(self) -> None:
        self.assertEqual(tracer.run(COMMANDS["rule-section"])["calls"], 2)

    def test_truncated_output_is_not_requested_again(self) -> None:
        self.assertEqual(tracer.run(COMMANDS["tokens-pr"])["calls"], 1)

    def test_user_ignore_file_does_not_change_the_demo(self) -> None:
        with tempfile.TemporaryDirectory() as home:
            Path(home, "git").mkdir()
            Path(home, "git", "ignore").write_text(".env\n", encoding="utf-8")
            with mock.patch.dict(os.environ, {"XDG_CONFIG_HOME": home}):
                result = tracer.run(COMMANDS["safe-off"])

        self.assertIn("DB_PASSWORD", result["out"])

    def test_missing_record_is_reported(self) -> None:
        with self.assertRaises(LookupError):
            replies.readme_log("commit --no-such-option")


class PlayerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.chapters = build_player.build()

    def test_every_checkpoint_matches_the_run(self) -> None:
        checks = [row for ch in self.chapters for cmd in ch["cmds"] for s in cmd["steps"] if s["op"] == "out" for row in s["data"]["checks"]]

        self.assertGreater(len(checks), 40)
        self.assertEqual([row for row in checks if not row[2]], [])

    def test_only_written_replies_lack_a_source(self) -> None:
        prepared = {cmd["id"] for ch in self.chapters for cmd in ch["cmds"] for s in cmd["steps"] if s["op"] == "response" and not s["data"]["source"]}

        self.assertEqual(prepared, {"tokens-pr", "rule-title", "rule-section"})

    def test_page_is_up_to_date(self) -> None:
        self.assertEqual((DEMO / "player" / "index.html").read_text(encoding="utf-8"), build_player.render(),
                         "python3 demo/player/build_player.py 로 다시 만드세요")


class GuideTests(unittest.TestCase):
    def test_page_is_up_to_date(self) -> None:
        self.assertEqual((DEMO / "video" / "index.html").read_text(encoding="utf-8"), build_guide.render(),
                         "python3 demo/video/build_guide.py 로 다시 만드세요")

    def test_every_guide_step_and_recipe_is_present(self) -> None:
        script = "".join((DEMO / "video" / name).read_text(encoding="utf-8") for name in build_guide.SCRIPTS)

        self.assertEqual(sorted(set(re.findall(r"name:'(\d)단계'", script))), [str(n) for n in range(1, 10)])
        self.assertEqual([name for name in RECIPES if f"({name})" not in script], [])


class NarrationTests(unittest.TestCase):
    def test_voice_matches_script_and_never_overlaps(self) -> None:
        scenes = (DEMO / "video" / "scenes.js").read_text(encoding="utf-8")
        starts, at = {}, 0.0
        for name, seconds in re.findall(r"\{name:'([^']+)'.*?dur:([\d.]+)", scenes):
            starts, at = {**starts, name: at}, at + float(seconds)

        placed = narration.timeline(starts)  # 대본과 음성이 다르거나 말이 겹치면 오류를 낸다

        for (scene, _, text), (start, clip) in zip(narration.SCRIPT, placed):
            with self.subTest(text=text):
                self.assertTrue((Path(narration.VOICE_DIR) / clip["file"]).is_file())
                following = min([value for value in starts.values() if value > starts[scene]], default=at)
                self.assertLess(start + clip["seconds"], following)

    def test_spoken_test_count_matches_the_video(self) -> None:
        total = sum(count for _, count in build_guide.count_tests())

        self.assertEqual(total, 219, "나레이션의 '이백열아홉 개'도 함께 고치세요")


class LinkTests(unittest.TestCase):
    def test_players_link_to_each_other_and_the_repository(self) -> None:
        site, repository = "https://newids.github.io/codyssey-b3-2/", "https://github.com/newids/codyssey-b3-2"
        names = {"player": ("", "시연 재생기"), "video": ("video/", "가이드 영상"), "evaluation": ("evaluation/", "평가 답변 영상")}
        for folder in names:
            with self.subTest(folder=folder):
                page = (DEMO / folder / "index.html").read_text(encoding="utf-8")
                for path, label in (value for name, value in names.items() if name != folder):
                    self.assertIn(f'href="{site}{path}">{label}</a>', page)
                self.assertIn(f'href="{repository}" aria-label="GitHub 저장소"', page)


class StyleTests(unittest.TestCase):
    def test_no_one_sided_accent_bars(self) -> None:
        for path in (DEMO / "player" / "player.css", DEMO / "video" / "template.html", DEMO / "evaluation" / "template.html"):
            with self.subTest(path=path.name):
                self.assertNotRegex(path.read_text(encoding="utf-8"), r"border-left|inset \d|border-top:\s*[2-9]")


if __name__ == "__main__":
    unittest.main()
