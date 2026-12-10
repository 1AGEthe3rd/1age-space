#!/usr/bin/env python3
"""Acquire independently bounded civilian geography into a review package; never deploy."""
import argparse,json,os,time,urllib.parse,urllib.request,urllib.error
from pathlib import Path
from shapely.geometry import Polygon,box
from regional_highways import ORIGIN,METERS,project,ENDPOINT
from civilian_corridor_review import pack as buildings_pack
from civilian_streets_review import pack as streets_pack
from traffic_signal_review import pack as signals_pack

# Use exact bounds of the existing highway samples, in the shared geographic frame.
AREAS=("laurel","baltimore")
LAYERS={
 "buildings":('way["building"]','tags geom'),
 "streets":('way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street|service|primary_link|secondary_link|tertiary_link)$"]','body geom'),
 "parking":('way["amenity"="parking"]','tags geom'),
 "parks":('way["leisure"="park"]','tags geom'),
 "signals":('node["highway"="traffic_signals"]','body'),
}
def geo_bounds(base):
    ox,oz=base["origin"];l,t,r,b=base["bounds"]
    return (ORIGIN[1]+(oz+b)/METERS[1],ORIGIN[0]+(ox+l)/METERS[0],
            ORIGIN[1]+(oz+t)/METERS[1],ORIGIN[0]+(ox+r)/METERS[0])
def fetch_layer(bounds,layer):
    bbox=",".join(str(round(v,7)) for v in bounds);selector,fmt=LAYERS[layer]
    query=f'[out:json][timeout:45];{selector}({bbox});out {fmt};'
    payload=urllib.parse.urlencode({"data":query})
    for attempt in range(2):
        try:
            req=urllib.request.Request(ENDPOINT if attempt==0 else ENDPOINT+"?"+payload,
              data=payload.encode() if attempt==0 else None,
              headers={"User-Agent":"1AGE World civilian neighborhood review"})
            with urllib.request.urlopen(req,timeout=60) as resp:data=json.load(resp)
            if data.get("remark") or not isinstance(data.get("elements"),list):raise ValueError("Incomplete source response")
            return data["elements"]
        except (urllib.error.URLError,TimeoutError,ValueError):
            if attempt:raise
            time.sleep(3)

def local(point,origin):return [round(point[0]-origin[0],2),round(point[1]-origin[1],2)]
def public_parks(elements,bounds,origin):
    s,w,n,e=bounds;l,t=project(w,n);r,b=project(e,s);region=box(l,t,r,b);rows=[]
    for el in elements:
        tags=el.get("tags",{})
        if el.get("type")!="way" or tags.get("leisure")!="park" or tags.get("access") not in (None,"yes","public") or any(k in tags for k in ("military","defence","defense")):continue
        pts=[project(p["lon"],p["lat"]) for p in el.get("geometry",[]) if "lon" in p and "lat" in p]
        if len(pts)<4 or pts[0]!=pts[-1]:continue
        p=Polygon(pts)
        if p.is_valid and region.covers(p):rows.append({"osmId":el["id"],"name":tags.get("name"),"ring":[local(p,origin) for p in p.exterior.coords]})
    return rows
def apply_layer(base,layer,elements,bounds):
    origin=base["origin"]
    if layer=="buildings":
        rows=buildings_pack(elements,bounds)["buildings"]
        for b in rows:
            b["rings"]=[[local(p,origin) for p in ring] for ring in b["rings"]]
            if b["use"]!="commercial":b.pop("name",None)
        base["buildings"]=rows;base["acquired"]=len(rows);return len(rows)
    if layer in ("streets","parking"):
        result=streets_pack(elements,bounds,origin);key="localRoads" if layer=="streets" else "parking"
        base[key]=result[key];return len(base[key])
    if layer=="parks":
        base["parks"]=public_parks(elements,bounds,origin);return len(base["parks"])
    if layer=="signals":
        base["signals"]=[{"osmId":r["osmId"],"point":local(r["point"],origin),"phaseStatus":"unknown"} for r in signals_pack(elements,bounds)]
        return len(base["signals"])
    raise ValueError("unknown layer")
def acquire(base,fetch=fetch_layer):
    bounds=geo_bounds(base);report={}
    base["coverageStatus"]={}
    for layer in LAYERS:
        try:
            count=apply_layer(base,layer,fetch(bounds,layer),bounds)
            base["coverageStatus"][layer]="acquired";report[layer]={"count":count}
        except Exception as exc:
            key={"streets":"localRoads"}.get(layer,layer);base[key]=[]
            if layer=="buildings":base["acquired"]=0
            base["coverageStatus"][layer]="unavailable";report[layer]={"error":str(exc)}
    base["acquisitionRun"]=os.environ.get("GITHUB_RUN_ID","local-review")
    base["coverage"]="Bounded civilian source review; unknown uses and missing layers explicitly retained. No live signal phases, driving or property listings."
    return base,report
def main(area,source,output):
    base=json.loads((source/(area+".json")).read_text())
    data,report=acquire(base)
    output.mkdir(parents=True,exist_ok=True)
    (output/(area+".json")).write_text(json.dumps(data,separators=(",",":")))
    (output/(area+"-coverage.json")).write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
    if any("error" in r for r in report.values()):raise SystemExit(1)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--area",choices=AREAS,required=True);p.add_argument("--source",type=Path,required=True);p.add_argument("--output",type=Path,required=True);a=p.parse_args();main(a.area,a.source,a.output)
