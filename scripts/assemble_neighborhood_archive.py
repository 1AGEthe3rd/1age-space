#!/usr/bin/env python3
"""Preserve successfully acquired layers from exact prior review artifacts."""
import argparse,json
from pathlib import Path
EXPECTED={"woodbridge":171,"college-park":272,"laurel":281,"baltimore":681}
SOURCES={"woodbridge":16461961761,"college-park":16461961761,"laurel":16460462797,"baltimore":16460958625}
def assemble(root,out):
    result={}
    for area,count in EXPECTED.items():
        folder=root/("south" if area in ("woodbridge","college-park") else area)/"hq2"/"property-review"
        d=json.loads((folder/(area+".json")).read_text())
        if d["status"]!="review-only" or len(d["buildings"])!=count or d["acquired"]!=count:raise ValueError("Source count mismatch: "+area)
        d["civilianArtifact"]=SOURCES[area]
        d.setdefault("coverageStatus",{"buildings":"acquired","streets":"acquired","parking":"acquired","parks":"not-requested","signals":"acquired" if area=="college-park" else "not-requested"})
        # Never overwrite source failure states or reinterpret unknown building uses.
        for b in d["buildings"]:
            if b["use"]!="commercial":b.pop("name",None)
        (out/(area+".json")).write_text(json.dumps(d,separators=(",",":")))
        result[area]={"buildings":count,"streets":len(d.get("localRoads",[])),"parking":len(d.get("parking",[])),"coverageStatus":d["coverageStatus"],"civilianArtifact":SOURCES[area]}
    (out/"archive-report.json").write_text(json.dumps(result,indent=2))
    print(json.dumps(result,indent=2))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--input",type=Path,required=True);p.add_argument("--output",type=Path,required=True);a=p.parse_args();assemble(a.input,a.output)
