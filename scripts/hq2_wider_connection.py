#!/usr/bin/env python3
"""Review a wider civilian sidewalk search without activating city geography."""
import argparse,json,hashlib
from pathlib import Path
from shapely.geometry import box
import hq2_public_connection as acquisition
from hq2_connection_integration import assemble
# Same east/west overlap, broaden the north/south search beyond the first strip.
BOUNDS=(-1570,-1240,-672,-650)
CONTEXT=(-1690,-1300,-552,-590)
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);p.add_argument("--source-output",type=Path,required=True);a=p.parse_args()
    acquisition.BOUNDS=BOUNDS
    acquisition.REGION=box(*BOUNDS)
    collections={};errors={}
    for k,fetch in [("sidewalks",lambda:acquisition.fetch_arcgis("sidewalks")),("water",lambda:acquisition.fetch_arcgis("water")),("roads",acquisition.fetch_osm)]:
        try:
            collections[k]=fetch()
            if not collections[k]:errors[k]="No source features returned"
        except Exception as exc:errors[k]=str(exc)
    source=acquisition.build(collections,errors)
    raw=(json.dumps(source,separators=(",",":"))+"\n").encode()
    a.source_output.parent.mkdir(parents=True,exist_ok=True);a.source_output.write_bytes(raw)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    if errors:
        a.output.write_bytes(raw);print(json.dumps(source["report"],indent=2));raise SystemExit(1)
    result=assemble(source,Path("hq2/geography"),expected_bounds=BOUNDS,context=CONTEXT,provenance={"sourceRun":None,"sourceArtifact":None,"sourceSha256":hashlib.sha256(raw).hexdigest(),"sourceMode":"wider public ground-level acquisition","priorEastSeamMeters":29.08})
    a.output.write_text(json.dumps(result,separators=(",",":"))+"\n")
    print(json.dumps(result["report"],indent=2))
    if not result["report"]["spawn"]:raise SystemExit(1)
if __name__=="__main__":main()
