#!/usr/bin/env python3
"""Review public street traffic-signal nodes only, not actual phase/controller data."""
import argparse,json,urllib.parse,urllib.request
from pathlib import Path
from regional_highways import project,ENDPOINT
# Bounded civilian development districts; no installation interior queries.
AREAS={"gallery_place":(38.896,-77.027,38.903,-77.016),"national_mall":(38.887,-77.052,38.893,-77.013),"national_harbor":(38.779,-77.025,38.8,-77.0),"old_town":(38.798,-77.065,38.811,-77.036),"woodbridge":(38.637,-77.302,38.653,-77.284),"college_park":(38.982,-76.943,38.994,-76.929),"dumfries":(38.555,-77.34,38.577,-77.31)}
def pack(elements,bounds):
 s,w,n,e=bounds;seen=set();records=[]
 for el in elements:
  if el.get("type")!="node" or el.get("tags",{}).get("highway")!="traffic_signals":continue
  lat,lon=el.get("lat"),el.get("lon")
  if not isinstance(lat,(int,float)) or not isinstance(lon,(int,float)) or not(s<=lat<=n and w<=lon<=e) or el["id"] in seen:continue
  seen.add(el["id"]);records.append({"osmId":el["id"],"point":list(project(lon,lat)),"kind":"traffic_signals","phaseStatus":"unknown","representation":"mapped-node-review-only"})
 return records
def main(out):
 out.mkdir(parents=True,exist_ok=True);report={}
 for name,bounds in AREAS.items():
  try:
   bbox=",".join(map(str,bounds));query=f'[out:json][timeout:45];node["highway"="traffic_signals"]({bbox});out body;'
   req=urllib.request.Request(ENDPOINT,data=urllib.parse.urlencode({"data":query}).encode(),headers={"User-Agent":"1AGE World public signal review"})
   with urllib.request.urlopen(req,timeout=60) as resp:d=json.load(resp)
   if d.get("remark") or not isinstance(d.get("elements"),list):raise ValueError("Incomplete response")
   rows=pack(d["elements"],bounds);(out/(name+".json")).write_text(json.dumps({"source":"© OpenStreetMap contributors","license":"ODbL 1.0","status":"review-only","signals":rows}));report[name]={"nodes":len(rows)}
  except Exception as exc:report[name]={"error":str(exc)}
 (out/"report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
 if any("error" in r for r in report.values()):raise SystemExit(1)
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);main(p.parse_args().output)
