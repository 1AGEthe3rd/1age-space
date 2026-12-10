#!/usr/bin/env python3
"""Retain the validated combined archive and recover Baltimore's independently acquired streets."""
import argparse,json
from pathlib import Path
EXPECTED={"woodbridge":171,"college-park":272,"laurel":281,"baltimore":681}
def assemble(root,out):
    result={}
    for area,count in EXPECTED.items():
        folder=root/"combined"/"hq2"/"property-review"
        d=json.loads((folder/(area+".json")).read_text())
        if d["status"]!="review-only" or len(d["buildings"])!=count or d["acquired"]!=count:raise ValueError("Source count mismatch: "+area)
        if area=="baltimore":
            r=json.loads((root/"recovered"/"hq2"/"property-review"/"baltimore.json").read_text())
            if r["origin"]!=d["origin"] or r["bounds"]!=d["bounds"] or r["coverageStatus"]["streets"]!="acquired" or len(r["localRoads"])!=203:raise ValueError("Recovered street source mismatch")
            d["localRoads"]=r["localRoads"];d["coverageStatus"]["streets"]="acquired"
            d["streetArtifact"]=16463365890;d["streetAcquisitionRun"]="48661124040"
        # Retain original parking, buildings, signals and park layers from successful snapshots.
        for b in d["buildings"]:
            if b["use"]!="commercial":b.pop("name",None)
        (out/(area+".json")).write_text(json.dumps(d,separators=(",",":")))
        result[area]={"buildings":count,"streets":len(d.get("localRoads",[])),"parking":len(d.get("parking",[])),"coverageStatus":d["coverageStatus"],"civilianArtifact":d.get("civilianArtifact"),"streetArtifact":d.get("streetArtifact")}
    (out/"archive-report.json").write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--input",type=Path,required=True);p.add_argument("--output",type=Path,required=True);a=p.parse_args();assemble(a.input,a.output)
