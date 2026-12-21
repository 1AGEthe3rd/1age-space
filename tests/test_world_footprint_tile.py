import json
from pathlib import Path
import unittest
from scripts.export_world_footprint_tile import public_tile
ROOT=Path(__file__).resolve().parents[1]

class TileExportTest(unittest.TestCase):
    def test_geometry_only_preserves_ids_and_source(self):
        sample=json.loads((ROOT/"space/data/buildings/portland-area.json").read_text())
        tile=public_tile(sample,sample["sourceAttribution"],sample["bbox"],"Oregon")
        self.assertEqual(len(tile["features"]),23)
        self.assertEqual([r["id"] for r in tile["features"]],[r["id"] for r in sample["features"]])
        self.assertFalse(tile["completeCoverage"])
        self.assertEqual(len(tile["sourceAttribution"]),1)
        self.assertTrue(all(set(r["properties"])=={"sourceRegion","representation"} for r in tile["features"]))
    def test_unreviewed_source_and_oversized_bounds_fail_closed(self):
        sample=json.loads((ROOT/"space/data/buildings/portland-area.json").read_text())
        with self.assertRaises(ValueError):
            public_tile(sample,[],sample["bbox"],"Oregon")
        with self.assertRaises(ValueError):
            public_tile(sample,sample["sourceAttribution"],[-123,44,-122,45],"Oregon")
