#!/usr/bin/env python3
"""Retrieve OSM highway paths for review; no production edits or inferred connections."""
import argparse,json,urllib.parse,urllib.request,math
from pathlib import Path
from shapely.geometry import LineString,box
from shapely import make_valid
ORIGIN=(-76.98865,38.86735)
METERS=(86810,-111000)
TILE=320
# Bounds in south, west, north, east order; separate bounded requests.
REGIONS={"md_south_lower":(38.77,-77.055,38.91,-76.83),"md_south_upper":(38.91,-77.055,39.045,-76.83),"md_central":(39.045,-77.0,39.19,-76.68),"md_north":(39.19,-76.91,39.32,-76.59),"va":(38.54,-77.36,38.84,-77.015)}
ENDPOINT="https://overpass-api.de/api/interpreter"
def fetch(bounds):
    bbox=",".join(map(str,bounds))
    query=f'[out:json][timeout:120];(way["highway"="motorway"]["ref"~"(^|;)(I[- ]?95|I[- ]?495|I[- ]?395|I[- ]?195|I[- ]?695|I[- ]?895)(;|$)",i]({bbox});way["highway"="motorway_link"]({bbox});node["highway"="motorway_junction"]({bbox}););out tags geom;'
    req=urllib.request.Request(ENDPOINT,data=urllib.parse.urlencode({"data":query}).encode(),headers={"User-Agent":"1AGE World regional GIS review"})
    with urllib.request.urlopen(req,timeout=150) as response:data=json.load(response)
    if data.get("remark") or not isinstance(data.get("elements"),list):raise RuntimeError(str(data.get("remark","invalid response")))
    return data["elements"]
def project(lon,lat):return ((lon-ORIGIN[0])*METERS[0],(lat-ORIGIN[1])*METERS[1])
def lines(g):
    if g.geom_type=="LineString":yield g
    elif hasattr(g,"geoms"):
        for child in g.geoms:yield from lines(child)
def pack(elements,bounds):
    s,w,n,e=bounds;left,top=project(w,n);right,bottom=project(e,s)
    region=box(left,top,right,bottom);tiles={};junctions=[];ways={}
    for el in elements:
        tags=el.get("tags",{})
        if el["type"]=="node":
            if tags.get("highway")=="motorway_junction" and "ref" in tags:
                x,z=project(el["lon"],el["lat"])
                junctions.append({"osmId":el["id"],"ref":tags["ref"],"name":tags.get("name"),"point":[x,z]})
            continue
        if el["type"]!="way" or tags.get("highway") not in ("motorway","motorway_link"):continue
        coords=[project(p["lon"],p["lat"]) for p in el.get("geometry",[]) if "lon" in p and "lat" in p]
        if len(coords)<2:continue
        key=str(el["id"]);ways[key]={k:tags[k] for k in ("ref","name","highway","lanes","lanes:forward","lanes:backward","oneway","bridge","tunnel","layer","maxspeed","destination","destination:ref") if k in tags}
        # Retain source tags and do not turn tunnels/bridges into flat roads.
        for line in lines(LineString(coords).intersection(region)):
            l,t,r,b=line.bounds
            for ix in range(math.floor(l/TILE),math.floor(r/TILE)+1):
                for iz in range(math.floor(t/TILE),math.floor(b/TILE)+1):
                    for piece in lines(line.intersection(box(ix*TILE,iz*TILE,(ix+1)*TILE,(iz+1)*TILE))):
                        if piece.length<.1:continue
                        tiles.setdefault(f"{ix}_{iz}",[]).append({"osmId":el["id"],"points":[[round(x,3),round(z,3)] for x,z in piece.coords]})
    return {"tiles":tiles,"ways":ways,"junctions":junctions,"source":"© OpenStreetMap contributors","license":"ODbL 1.0","status":"review-only"}
def main(out):
    out.mkdir(parents=True,exist_ok=True);report={}
    for key,bounds in REGIONS.items():
        try:
            result=pack(fetch(bounds),bounds)
            if not result["ways"] or not result["tiles"]:raise ValueError("No road geometry returned")
            (out/(key+".json")).write_text(json.dumps(result,separators=(",",":")))
            report[key]={"ways":len(result["ways"]),"tiles":len(result["tiles"]),"junctions":len(result["junctions"])}
        except Exception as exc:report[key]={"error":str(exc)}
    (out/"report.json").write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
    if any("error" in x for x in report.values()):raise SystemExit(1)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);main(p.parse_args().output)
