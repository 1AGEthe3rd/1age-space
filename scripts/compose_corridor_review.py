#!/usr/bin/env python3
"""Compose previously acquired public civilian geometry, without refetching or changing production."""
import argparse,json,math,shutil
from pathlib import Path
from shapely.geometry import LineString,box
from regional_highways import lines
AREAS={"woodbridge":("woodbridge.json","va.json","Woodbridge · Potomac Mills"),"college-park":("college_park.json","md_south_upper.json","College Park · Civilian properties")}
def compose(buildings,highways,title):
    rows=buildings["buildings"]
    if not rows:raise ValueError("No buildings")
    if buildings.get("status")!="review-only" or highways.get("status")!="review-only":raise ValueError("Expected review data")
    points=[p for r in rows for ring in r["rings"] for p in ring]
    left,top,right,bottom=min(p[0] for p in points),min(p[1] for p in points),max(p[0] for p in points),max(p[1] for p in points)
    # Bounded view centered on existing civilian properties; allow nearby highway geometry.
    margin=800;region=box(left-margin,top-margin,right+margin,bottom+margin)
    ox,oz=math.floor(left/320)*320,math.floor(top/320)*320
    def local(p):return [round(p[0]-ox,2),round(p[1]-oz,2)]
    result=[]
    for b in rows:
        if b["use"] not in ("residential","commercial","unknown"):raise ValueError("Unrecognized use")
        r={k:b.get(k) for k in ("osmId","building","use","height","levels")}
        r["name"]=b.get("name") if b["use"]=="commercial" else None
        r["rings"]=[[local(p) for p in ring] for ring in b["rings"]]
        result.append(r)
    roads=[]
    for tile,entries in highways["tiles"].items():
        for entry in entries:
            tags=highways["ways"][str(entry["osmId"])]
            for part in lines(LineString(entry["points"]).intersection(region)):
                if part.length<.1:continue
                roads.append([entry["osmId"],tags.get("highway"),tags.get("lanes"),tags.get("ref"),tags.get("bridge"),tags.get("tunnel"),tags.get("layer"),tags.get("oneway"),[local(p) for p in part.coords]])
    junctions=[[j["osmId"],j["ref"],local(j["point"])] for j in highways["junctions"] if region.covers(__import__("shapely").geometry.Point(j["point"]))]
    return {"title":title,"origin":[ox,oz],"source":"© OpenStreetMap contributors","license":"ODbL 1.0","status":"review-only","artifact":16444163223,"highwayArtifact":16444387634,"acquired":len(rows),"buildings":result,"roads":roads,"junctions":junctions,"bounds":[left-margin-ox,top-margin-oz,right+margin-ox,bottom+margin-oz],"coverage":"Civilian footprints and available mapped highway segments only; no inferred connections or elevations"}
def main(properties,highways,out):
    out.mkdir(parents=True,exist_ok=True);summary={}
    for area,(p,h,title) in AREAS.items():
        data=compose(json.loads((properties/p).read_text()),json.loads((highways/h).read_text()),title)
        (out/(area+".json")).write_text(json.dumps(data,separators=(",",":")))
        summary[area]={"buildings":len(data["buildings"]),"roads":len(data["roads"]),"junctions":len(data["junctions"])}
    (out/"report.json").write_text(json.dumps(summary,indent=2));print(json.dumps(summary,indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--properties",type=Path,required=True);p.add_argument("--highways",type=Path,required=True);p.add_argument("--output",type=Path,required=True);a=p.parse_args();main(a.properties,a.highways,a.output)
