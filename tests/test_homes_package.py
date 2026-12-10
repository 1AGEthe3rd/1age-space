from pathlib import Path
import tempfile
import unittest
from scripts.package_homes import package

class HomesPackageTest(unittest.TestCase):
    def test_standalone_allowlisted_package(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "homes-preview"
            package(dest)
            actual = {p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file()}
            self.assertEqual(actual, {
                "index.html", "homes.css", "homes.mjs", "layout.mjs", "catalog.mjs",
                "data/catalog.json", "favicon-brand.svg", ".nojekyll", "my-home.mjs",
                "world/geography/city-registry.mjs",
                "space/shared/three.module.js", "space/shared/three.core.js",
                "space/shared/THREE-LICENSE.txt", "space/shared/gamepad.mjs",
                "space/shared/gamepad-model.mjs", "space/shared/gamepad.css",
            })
            self.assertNotIn("../space/shared/", (dest / "homes.mjs").read_text())
            self.assertIn("./space/shared/three.module.js", (dest / "homes.mjs").read_text())
            self.assertNotIn("../favicon-brand.svg", (dest / "index.html").read_text())
            self.assertIn("./favicon-brand.svg", (dest / "index.html").read_text())
            self.assertIn("./world/geography/city-registry.mjs", (dest / "homes.mjs").read_text())
            self.assertIn("./world/geography/city-registry.mjs", (dest / "catalog.mjs").read_text())
            self.assertFalse((dest / "CNAME").exists())
            with self.assertRaises(FileExistsError):
                package(dest)

if __name__ == "__main__":
    unittest.main()
