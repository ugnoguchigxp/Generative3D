"""Profiles shared between the Blender props and the stage's vessels with moveable liquid."""
import json
from pathlib import Path

PROFILES = json.loads((Path(__file__).resolve().parents[2] / "src/things/kit/table-vessels.json").read_text())
