"""The Python copy gives the same scores as the published ones.  python -m pytest -q test"""
import json, sys
from pathlib import Path

root = Path(__file__).parents[1]
sys.path.insert(0, str(root / "python"))
from sightline_og import SightlineOG

model = SightlineOG(root / "model")


def test_published_score():
    titles = [(topic, t) for topic, rows in json.loads((root / "training/test_titles.json").read_text(encoding="utf8")).items() for t in rows]
    score = sum(model(t)["topic"] == topic for topic, t in titles) / len(titles)
    assert len(titles) == 160 and score == json.loads((root / "model/evaluation.json").read_text())["chosen_after_int8_hand_topic_accuracy"]


def test_reads_a_colour_only_when_there_is_one():
    assert model("burnt orange background")["colour"] and not model("48 hours in Lisbon")["colour"]


def test_empty_title():
    assert model("")["topic"] in model.config["topics"]
