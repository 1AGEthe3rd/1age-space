"""Read only the four public MAX stop coordinates from TriMet's official GTFS."""
import csv
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

SOURCE = "https://developer.trimet.org/schedule/gtfs.zip"
IDS = {"11503", "11512", "11504", "11511"}

def main(output):
    with urllib.request.urlopen(SOURCE, timeout=60) as response:
        raw = response.read(80_000_001)
    if len(raw) > 80_000_000:
        raise ValueError("GTFS archive exceeds review limit")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        if archive.getinfo("stops.txt").file_size > 20_000_000:
            raise ValueError("stops.txt exceeds review limit")
        with archive.open("stops.txt") as file:
            rows = [
                {"id": r["stop_id"], "name": r["stop_name"],
                 "lon": float(r["stop_lon"]), "lat": float(r["stop_lat"])}
                for r in csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig"))
                if r["stop_id"] in IDS
            ]
    if len(rows) != len(IDS) or {r["id"] for r in rows} != IDS:
        raise ValueError("Missing or duplicate station stop")
    with Path(output).open("x", encoding="utf-8") as file:
        json.dump({"source": SOURCE, "stops": rows}, file, indent=2)

if __name__ == "__main__":
    main(sys.argv[1])
