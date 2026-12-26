"""평가 답변 영상이 평가 문항 원본, 실제 코드, 대본과 어긋나지 않는지 확인한다.

    python3 -m unittest discover -s demo/evaluation

tests/ 에 두면 가이드 영상과 문서에 적힌 테스트 수가 바뀌므로 영상 옆에 둔다.
"""

from __future__ import annotations

import json
import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import answers  # noqa: E402
import build_evaluation  # noqa: E402

QUESTION_COUNT = 18
STAGE_CODE = "\n".join((HERE / name).read_text(encoding="utf-8") for name in build_evaluation.CODE)


def _stage_data() -> dict:
    return json.JSONDecoder().raw_decode((HERE / "stage.html").read_text(encoding="utf-8").partition("const DATA=")[2])[0]


class SourceTests(unittest.TestCase):
    def test_every_source_question_is_answered_word_for_word(self) -> None:
        lines = answers.SOURCE.read_text(encoding="utf-8").splitlines()
        rows = [[cell.strip() for cell in line.split("|")[1:3]] for line in lines if line.startswith("|")]
        titles = [line.removeprefix("### ").split(". ", 1) for line in lines if line.startswith("### ")]
        source = [pair for pair in (*rows, *titles) if re.fullmatch(r"\d-\d", pair[0])]
        self.assertEqual(len(source), QUESTION_COUNT)
        asked = [(scene["id"], scene["question"]) for scene in answers.scenes() if scene["question"]]
        self.assertEqual(asked, [(number, question.replace("`", "")) for number, question in source])

    def test_basis_files_exist(self) -> None:
        for number, item in answers.ITEMS.items():
            for path in item["basis"]:
                with self.subTest(item=number, path=path):
                    self.assertTrue((answers.ROOT / path).is_file())


class TimingTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scenes = answers.scenes()

    def test_voice_was_generated_after_the_last_script_change(self) -> None:
        clips = json.loads((answers.VOICE_DIR / "clips.json").read_text(encoding="utf-8"))["clips"]
        self.assertEqual([clip["text"] for clip in clips], answers.spoken(), "render_evaluation.py --voice 를 다시 실행하세요")
        for clip in clips:
            self.assertTrue((answers.VOICE_DIR / clip["file"]).is_file(), clip["file"])

    def test_voices_do_not_overlap(self) -> None:
        placed = [(scene["start"] + at, clip) for scene in self.scenes for at, clip in scene["voice"]]
        self.assertEqual(len(placed), len(answers.spoken()))
        for (at, clip), (following, _) in zip(placed, placed[1:]):
            self.assertGreaterEqual(following, at + clip["seconds"], clip["text"])

    def test_questions_and_captions_stay_long_enough_to_read(self) -> None:
        for scene in self.scenes:
            if scene["question"]:
                self.assertGreaterEqual(scene["q"], len(scene["question"]) / answers.READ_SPEED, scene["id"])
            ends = [at for at, _ in scene["lines"][1:]] + [scene["dur"]]
            for (at, caption), end in zip(scene["lines"], ends):
                self.assertGreaterEqual(round(end - at, 2), round(len(caption) / answers.READ_SPEED, 2) - 0.01, caption)


class StageTests(unittest.TestCase):
    def test_every_question_has_a_drawing_and_sounds(self) -> None:
        for name in ("BODY", "HITS"):
            self.assertEqual(re.findall(rf"^{name}\['(\d-\d)'\]=", STAGE_CODE, re.MULTILINE), list(answers.ITEMS), name)

    def test_numbers_in_captions_match_the_recorded_runs(self) -> None:
        data = _stage_data()
        captions = {scene["id"]: " ".join(caption for _, caption in scene["lines"]) for scene in data["scenes"]}
        self.assertEqual([data["exit"][name] for name in ("commit", "pr", "key-missing", "no-changes", "wrong-key")], [0, 0, 2, 3, 1])
        self.assertEqual([data["calls"][name] for name in ("key-missing", "no-changes", "rule-section")], [0, 0, 2])
        bullets = [len(items) for items in data["pr"]["sections"].values()]
        limit, over = data["limit"], data["over"]
        expected = {
            "1-3": "종료 코드는 2입니다", "1-4": "종료 코드 3으로", "1-5": "{}개, {}개, {}개".format(*bullets),
            "3-2": f"{limit['tokens']['commit']}와 {limit['tokens']['pr']}", "3-1": f"기본값은 {limit['temperature']}",
            "3-4": f"최대 {limit['calls']}회", "4-2": "{1}건에서 {2}건".format(*data["exposure"]),
        }
        for number, phrase in expected.items():
            with self.subTest(item=number):
                self.assertIn(phrase, captions[number])
        for phrase in (f"{len(data['commit'][0])}자", f"{limit['soft']}자", f"최대는 {limit['hard']}자", f"{len(over['before'])}자 제목", f"{len(over['after'])}자에서"):
            self.assertIn(phrase, captions["1-7"])

    def test_experiment_claims_match_the_record(self) -> None:
        runs = _stage_data()["exp"]
        self.assertEqual(len({run["title"] for run in runs["0.0"]}), 1)
        self.assertEqual([len({run["bullets"][i] for run in runs["0.0"]}) for i in range(3)], [1, 2, 2])
        self.assertEqual(len({run["title"] for run in runs["1.0"]}), 3)
        self.assertEqual({key: [len(run["bullets"]) for run in rows] for key, rows in runs.items()}, {"0.0": [3, 3, 3], "0.5": [2, 3, 3], "1.0": [3, 3, 3]})


class PageTests(unittest.TestCase):
    def test_generated_files_are_up_to_date(self) -> None:
        for name, render in build_evaluation.PAGES.items():
            with self.subTest(name=name):
                self.assertTrue((HERE / name).read_text(encoding="utf-8") == render(), "python3 demo/evaluation/build_evaluation.py 를 다시 실행하세요")

    def test_no_one_sided_accent_bars(self) -> None:
        for name in ("template.html", "stage_template.html"):
            self.assertNotRegex((HERE / name).read_text(encoding="utf-8"), r"border-left|inset \d|border-top:\s*[2-9]")


if __name__ == "__main__":
    unittest.main()
