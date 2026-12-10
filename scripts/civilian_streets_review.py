#!/usr/bin/env python3
"""Review-only civilian street and surface parking acquisition. No private/restricted access."""
import argparse,json,time,urllib.parse,urllib.request,urllib.error
from pathlib import Path
from shapely.geometry import LineString,Polygon,box
from regional_highways import project,lines,ENDPOINT
from civilian_corridor_review import REGIONS
ROAD_TYPES={"primary","secondary","tertiary","unclassified","residential","living_street","service","primary_link","secondary_link","tertiary_link"}
RESTRICTED={"private","no","military","permit","restricted","destination","delivery","agricultural","forestry"}
def allowed(tags):
    return not any(k in tags for k in ("military","defence","defense")) and not any(tags.get(k) in RESTRICTED for k in ("access","vehicle","motor_vehicle","motorcar")) and tags.get("service") not in ("driveway","emergency_access")
def pack(elements,bounds,origin):
    s,w,n,e=bounds;l,t=project(w,n);r,b=project(e,s);region=box(l,t,r,b)
    def local(p):return [round(p[0]-origin[0],2),round(p[1]-origin[1],2)]
    roads=[];parking=[]
    for el in elements:
        tags=el.get("tags",{})
        if el.get("type")!="way" or not allowed(tags):continue
        pts=[project(p["lon"],p["lat"]) for p in el.get("geometry",[]) if "lon" in p and "lat" in p]
        if len(pts)<2:continue
        kind=tags.get("highway")
        if kind in ROAD_TYPES and tags.get("area")!="yes":
            source=LineString(pts)
            for part in lines(source.intersection(region)):
                if part.length<.1:continue
                road={k:tags[k] for k in ("name","lanes","oneway","width","surface","bridge","tunnel","layer","service","access") if k in tags}
                # Preserve node IDs only on complete, unclipped ways. No connections inferred from crossings.
                complete=region.covers(source) and len(el.get("nodes",[]))==len(pts)
                road.update(osmId=el["id"],kind=kind,points=[local(p) for p in part.coords],nodeIds=el["nodes"] if complete else [],clipped=not complete)
                roads.append(road)
        if tags.get("amenity")=="parking" and tags.get("parking","surface")=="surface" and tags.get("access") in (None,"yes","public","customers") and len(pts)>=4 and pts[0]==pts[-1]:
            poly=Polygon(pts)
            if poly.is_valid and region.covers(poly):
                parking.append({"osmId":el["id"],"ring":[local(p) for p in poly.exterior.coords],"access":tags.get("access","unknown"),"name":tags.get("name")})
    return {"localRoads":roads,"parking":parking,"localStreetStatus":"acquired-review-only"}
def fetch(bounds):
    bbox=",".join(map(str,bounds))
    # Separate smaller requests; retry transient gateway failures without aggressive polling.
    clauses=[f'way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street|service|primary_link|secondary_link|tertiary_link)$"]({bbox});',f'way["amenity"="parking"]({bbox});']
    elements={}
    for clause in clauses:
        query=f'[out:json][timeout:60];{clause}out body geom;'
        payload=urllib.parse.urlencode({"data":query})
        for attempt in range(2):
            try:
                req=urllib.request.Request(ENDPOINT if attempt==0 else ENDPOINT+"?"+payload,data=payload.encode() if attempt==0 else None,headers={"User-Agent":"1AGE World civilian street review"})
                with urllib.request.urlopen(req,timeout=75) as response:data=json.load(response)
                if data.get("remark") or not isinstance(data.get("elements"),list):raise RuntimeError("Incomplete source response")
                for el in data["elements"]:elements[(el["type"],el["id"])]=el
                break
            except (urllib.error.URLError,TimeoutError,RuntimeError):
                if attempt:raise
                time.sleep(3)
    return list(elements.values())
def main(folder):
    report={}
    for area,region in (("woodbridge","woodbridge"),("college-park","college_park")):
        path=folder/(area+".json")
        data=json.loads(path.read_text())
        try:
            result=pack(fetch(REGIONS[region]),REGIONS[region],data["origin"])
            if not result["localRoads"]:raise ValueError("No eligible local roads")
            data.update(result);report[area]={"localRoads":len(result["localRoads"]),"parking":len(result["parking"])}
        except Exception as exc:
            data.update(localRoads=[],parking=[],localStreetStatus="unavailable")
            report[area]={"error":str(exc)}
        path.write_text(json.dumps(data,separators=(",",":")))
    (folder/"local-streets-report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
    if any("error" in x for x in report.values()):raise SystemExit(1)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--folder",type=Path,required=True);main(p.parse_args().folder)
