#!/usr/bin/env python3
"""Assemble a pinned, review-only public corridor plus existing district context.
Never modify active geography or infer a missing street or sidewalk."""
import argparse, hashlib, json, math
from pathlib import Path
from shapely import make_valid
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from hq2_geography import parts, polygon_geometry, ring
SOURCE_SHA="8129a012f648a925e1987fa9f9b2ea483e83f6864563266c36b7c9c1c3fc5f51"
SOURCE_RUN=48709996644
SOURCE_ARTIFACT=16485506373
CONTEXT=(-1690,-1144,-552,-794)
def poly(rings):
    return make_valid(Polygon(rings[0],rings[1:]))
def empty():
    return {"dc":{"buildings":[],"surfaces":[]},"osm":{"roads":[],"props":[],"parks":[]}}
def add_clipped(dst,data,region,context=False):
    for kind,rings in data["dc"]["surfaces"]:
        if kind not in {"sidewalk","crosswalk","water"}:continue
        for p in parts(poly(rings).intersection(region),"Polygon"):
            if p.area>=.05:dst["dc"]["surfaces"].append([kind,polygon_geometry(p)])
    for kind,width,bridge,points in data["osm"]["roads"]:
        for p in parts(LineString(points).intersection(region),"LineString"):
            if p.length>=.1:dst["osm"]["roads"].append([kind,width,bridge,ring(p.coords)])
    if context:
        # Only already-committed city features. No new buildings, addresses or access data.
        for ident,rings in data["dc"]["buildings"]:
            for i,p in enumerate(parts(poly(rings).intersection(region),"Polygon")):
                if p.area>=1:dst["dc"]["buildings"].append([ident if i==0 else ident+"-review-"+str(i),polygon_geometry(p)])
        for rings in data["osm"]["parks"]:
            for p in parts(poly(rings).intersection(region),"Polygon"):
                if p.area>=1:dst["osm"]["parks"].append(polygon_geometry(p))
        for prop in data["osm"]["props"]:
            if region.covers(Point(prop[1:3])):dst["osm"]["props"].append(prop)
def walk_union(data):
    surfaces=unary_union([poly(r) for k,r in data["dc"]["surfaces"] if k in ("sidewalk","crosswalk")])
    blocked=unary_union([poly(r) for k,r in data["dc"]["surfaces"] if k=="water"]+[poly(r) for _,r in data["dc"]["buildings"]])
    return make_valid(surfaces.difference(blocked))
def seam_audit(corridor,west,east,combined):
    components=list(parts(combined,"Polygon"))
    def distance(a,b):return None if a.is_empty or b.is_empty else round(a.distance(b),2)
    return {"components":len(components),"westSeamDistanceMeters":distance(corridor,west),"eastSeamDistanceMeters":distance(corridor,east),
      "touchesBothDistricts":any(p.intersection(west).area>.01 and p.intersection(east).area>.01 for p in components),
      "note":"Exact polygon union after source clipping; no buffers to bridge gaps. Touching geometry alone does not certify pedestrian connectivity or grade."}
def assemble(source,geo_dir,*,expected_bounds=(-1570,-1084,-672,-854),context=CONTEXT,provenance=None):
    report=source["report"]
    geo=json.loads((geo_dir/"index.json").read_text())
    if report["status"]!="review-only" or report["activated"] is not False or report["errors"] or list(report["origin"])!=list(geo["origin"]) or list(report["meters"])!=list(geo["meters"]):raise ValueError("Invalid source manifest or projection")
    if list(report["bounds"])!=list(expected_bounds) or len(geo["districtBounds"])!=2:raise ValueError("Unexpected district bounds")
    context_region=box(*context);east_region,west_region=[box(*b).intersection(context_region) for b in geo["districtBounds"]]
    west=empty();east=empty();corridor=empty()
    # Original district geometry wins all overlaps; corridor data fills only the missing strip.
    for key in geo["tiles"]:
        data=json.loads((geo_dir/(key+".json")).read_text())
        add_clipped(west,data,west_region,True);add_clipped(east,data,east_region,True)
    add_clipped(corridor,source["data"],box(*report["bounds"]).difference(unary_union([west_region,east_region])))
    result=empty()
    for layer in (west,corridor,east):
        for group in result:
            for k in result[group]:result[group][k].extend(layer[group][k])
    w,e,c=map(walk_union,(west,east,corridor));all_walk=walk_union(result)
    audit=seam_audit(c,w,e,all_walk)
    candidates=list(parts(all_walk.intersection(c),"Polygon"))
    candidates=[p for p in candidates if p.area>=5]
    spawn=None
    if candidates:
        # Use interior point of a source-supported pedestrian surface.
        p=max(candidates,key=lambda p:p.area).representative_point();spawn=[round(p.x,2),round(p.y,2)]
    out_report={**report,"bounds":list(context),"spawn":spawn,"roads":len(result["osm"]["roads"]),"sidewalks":sum(k=="sidewalk" for k,_ in result["dc"]["surfaces"]),"crosswalks":sum(k=="crosswalk" for k,_ in result["dc"]["surfaces"]),"integration":audit,"sourceRun":SOURCE_RUN,"sourceArtifact":SOURCE_ARTIFACT,"sourceSha256":SOURCE_SHA,"activated":False}
    if provenance is not None:out_report.update(provenance)
    out_report["limitations"]=report["limitations"]+["Context from existing committed city tiles only","No invented connection; uncovered ground is not walkable","No elevation verification"]
    return {"data":result,"report":out_report}
def main():
    p=argparse.ArgumentParser();p.add_argument("--source",type=Path,required=True);p.add_argument("--geography",type=Path,default=Path("hq2/geography"));p.add_argument("--output",type=Path,required=True);a=p.parse_args()
    raw=a.source.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_SHA:raise ValueError("Pinned source digest mismatch")
    result=assemble(json.loads(raw),a.geography)
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,separators=(",",":"))+"\n")
    print(json.dumps(result["report"],indent=2))
if __name__=="__main__":main()
