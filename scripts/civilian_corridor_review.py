#!/usr/bin/env python3
"""Bounded public civilian building footprints and business category review. No private addresses or military layouts."""
import argparse,json,urllib.parse,urllib.request
from pathlib import Path
from shapely.geometry import Polygon,box
from regional_highways import project,ENDPOINT
# Ordinary civilian commercial / residential corridors; no installation interior acquisition.
REGIONS={"woodbridge":(38.637,-77.302,38.653,-77.284),"college_park":(38.982,-76.943,38.994,-76.929)}
ALLOWED={"house","detached","semidetached_house","terrace","apartments","residential","commercial","retail","office","industrial","warehouse","yes"}
def pack(elements,bounds):
 s,w,n,e=bounds;l,t=project(w,n);r,b=project(e,s);region=box(l,t,r,b);rows=[]
 for el in elements:
  tags=el.get("tags",{});kind=tags.get("building")
  if el.get("type")!="way" or kind not in ALLOWED or any(k in tags for k in ("military","defence","defense")) or tags.get("access") in ("private","no"):continue
  pts=[project(p["lon"],p["lat"]) for p in el.get("geometry",[]) if "lon" in p and "lat" in p]
  if len(pts)<4 or pts[0]!=pts[-1]:continue
  poly=Polygon(pts)
  if not poly.is_valid or not region.covers(poly):continue
  use="residential" if kind in {"house","detached","semidetached_house","terrace","apartments","residential"} else "commercial" if kind in {"commercial","retail","office","industrial","warehouse"} else "unknown"
  row={"osmId":el["id"],"building":kind,"use":use,"rings":[[[round(x,2),round(y,2)] for x,y in poly.exterior.coords]],"levels":tags.get("building:levels"),"height":tags.get("height")}
  if use=="commercial":row["name"]=tags.get("name")
  rows.append(row)
 return {"source":"© OpenStreetMap contributors","license":"ODbL 1.0","status":"review-only","buildings":rows}
def fetch(bounds):
 bbox=",".join(map(str,bounds));query=f'[out:json][timeout:90];way["building"]({bbox});out tags geom;'
 req=urllib.request.Request(ENDPOINT,data=urllib.parse.urlencode({"data":query}).encode(),headers={"User-Agent":"1AGE World civilian geography review"})
 with urllib.request.urlopen(req,timeout=120) as response:data=json.load(response)
 if data.get("remark") or not isinstance(data.get("elements"),list):raise RuntimeError("Incomplete source response")
 return pack(data["elements"],bounds)
def main(out):
 out.mkdir(parents=True,exist_ok=True);report={}
 for name,bounds in REGIONS.items():
  try:
   d=fetch(bounds);(out/(name+".json")).write_text(json.dumps(d,separators=(",",":")));report[name]={"buildings":len(d["buildings"])}
  except Exception as exc:report[name]={"error":str(exc)}
 (out/"report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
 if any("error" in x for x in report.values()):raise SystemExit(1)
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);main(p.parse_args().output)
