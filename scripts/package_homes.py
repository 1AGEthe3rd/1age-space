"""Build a standalone Homes preview in a NEW local directory; never deploy or edit DNS."""
from pathlib import Path
import argparse
import shutil

ROOT = Path(__file__).resolve().parents[1]
APP = ("index.html", "homes.css", "homes.mjs", "layout.mjs", "catalog.mjs", "my-home.mjs", "data/catalog.json")
SHARED = ("three.module.js", "three.core.js", "THREE-LICENSE.txt", "gamepad.mjs", "gamepad-model.mjs", "gamepad.css")

def package(output, root=ROOT):
    root = Path(root).resolve()
    dest = Path(output).resolve()
    if dest.exists():
        raise FileExistsError("Output must be a new directory.")
    if dest == root or root in dest.parents:
        raise ValueError("Choose an output directory outside the source checkout.")
    assets = [(root / "homes" / name, name) for name in APP]
    assets += [(root / "space" / "shared" / name, "space/shared/" + name) for name in SHARED]
    assets.append((root / "favicon-brand.svg", "favicon-brand.svg"))
    assets.append((root / "world/geography/city-registry.mjs", "world/geography/city-registry.mjs"))
    for src, _ in assets:
        if not src.is_file():
            raise FileNotFoundError(src)
    dest.mkdir(parents=True, exist_ok=False)
    for src, name in assets:
        target = dest / name
        target.parent.mkdir(parents=True, exist_ok=True)
        if name == "index.html":
            target.write_text(src.read_text(encoding="utf-8").replace("../favicon-brand.svg", "./favicon-brand.svg"), encoding="utf-8")
        elif name in ("homes.mjs", "catalog.mjs"):
            target.write_text(src.read_text(encoding="utf-8").replace("../space/shared/", "./space/shared/").replace("../world/geography/", "./world/geography/"), encoding="utf-8")
        else:
            shutil.copyfile(src, target)
    (dest / ".nojekyll").touch()
    # Custom domain is deliberately NOT configured by this exporter.
    return dest

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    print(package(args.output))
