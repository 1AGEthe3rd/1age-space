"""Export a bounded geometry-only tile from an existing read-only building index.

No downloads, address enrichment, database writes, production integration or overwrites.
"""
import argparse
import json
from pathlib import Path
from building_engine.index import search, metrics, valid_bbox

def public_tile(result, sources, bbox, region):
    w,s,e,n = valid_bbox(bbox)
    if e-w>.025 or n-s>.025 or s<=-85 or n>=85:
        raise ValueError("Use a small local bounding box.")
    attribution = [r for r in sources if r.get("region")==region and r.get("permitted") is True and r.get("license")=="ODbL-1.0"]
    if not attribution:
        raise ValueError("No reviewed ODbL source for this region.")
    rows = result["features"]
    if len(rows)>200 or not rows:
        raise ValueError("Expected 1–200 source footprints.")
    features=[]
    for row in rows:
        if row["properties"].get("sourceRegion")!=region:
            raise ValueError("Unexpected source region.")
        features.append({"type":"Feature","id":row["id"],"geometry":row["geometry"],"properties":{"sourceRegion":region,"representation":"illustrative-exterior"}})
    return {"type":"FeatureCollection","bbox":[w,s,e,n],"features":features,"total":result["total"],"completeCoverage":False,"sourceAttribution":attribution,"representation":"Geometry only; illustrative heights; no property or occupancy claims."}

def export(db,output,bbox,region):
    db=Path(db).resolve()
    if not db.is_file():
        raise FileNotFoundError(db)
    w,s,e,n=valid_bbox(bbox)
    if e-w>.025 or n-s>.025 or s<=-85 or n>=85:
        raise ValueError("Use a small local bounding box.")
    result=search(db,bbox=bbox,region=region,limit=200)
    report=metrics(db)
    tile=public_tile(result,report["sources"],bbox,region)
    tile["snapshotAt"]=report["asOf"]
    with Path(output).open("x",encoding="utf-8") as handle:
        json.dump(tile,handle,separators=(",",":"),allow_nan=False)
        handle.write("\n")
    return {"exported":len(tile["features"]),"intersecting":tile["total"],"completeCoverage":False}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--db",required=True)
    p.add_argument("--output",required=True)
    p.add_argument("--region",required=True)
    p.add_argument("--bbox",nargs=4,type=float,required=True,metavar=("WEST","SOUTH","EAST","NORTH"))
    args=p.parse_args()
    print(json.dumps(export(args.db,args.output,args.bbox,args.region)))
