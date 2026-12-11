#!/usr/bin/env python3
"""Public street/sidewalk connection review only. Never overwrite active geography."""
import argparse, json, math, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict, deque
from pathlib import Path
from shapely import make_valid, transform
from shapely.geometry import box, shape, LineString, Point
from shapely.ops import unary_union
from hq2_geography import ORIGIN, METERS, ROADS, project, parts, polygon_geometry, ring

# Narrow strip spanning the existing 818m gap, with 40m overlap at each end.
# No building footprints, sensitive-site interiors, access points, or restricted routes.
BOUNDS=(-1570,-1084,-672,-854)
WEST=-1530
EAST=-712
REGION=box(*BOUNDS)
GIS="https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Planimetrics_2021/MapServer"
LAYERS={"sidewalks":(11,"OBJECTID,DESCRIPTION"),"water":(14,"OBJECTID")}
ROAD_KINDS={"primary","secondary","tertiary","residential","unclassified","living_street","pedestrian","footway","cycleway","path"}
DENIED={"private","no","military","permit","restricted","customers","destination","delivery"}
def wgs_bounds():
    l,t,r,b=BOUNDS
    return (ORIGIN[0]+l/METERS[0],ORIGIN[1]+b/METERS[1],ORIGIN[0]+r/METERS[0],ORIGIN[1]+t/METERS[1])
def request_json(url,params,post=False):
    data=urllib.parse.urlencode(params).encode()
    req=urllib.request.Request(url if post else url+"?"+data.decode(),data=data if post else None,headers={"User-Agent":"1AGE public geography review/1.0"})
    with urllib.request.urlopen(req,timeout=60) as response: result=json.load(response)
    if "error" in result:raise ValueError(str(result["error"]))
    return result
def fetch_arcgis(name):
    layer,fields=LAYERS[name];url=f"{GIS}/{layer}/query"
    bbox=dict(zip(("xmin","ymin","xmax","ymax"),wgs_bounds()));bbox["spatialReference"]={"wkid":4326}
    common={"where":"1=1","geometry":json.dumps(bbox),"geometryType":"esriGeometryEnvelope","inSR":4326,"outSR":4326,"spatialRel":"esriSpatialRelIntersects"}
    result=request_json(url,{**common,"returnIdsOnly":"true","returnGeometry":"false","f":"json"})
    ids=result.get("objectIds")
    if not isinstance(ids,list) or len(ids)!=len(set(ids)) or len(ids)>10000:raise ValueError("Invalid object ID response")
    features=[]
    for i in range(0,len(ids),80):
        batch=ids[i:i+80]
        r=request_json(url,{"where":"1=1","outSR":4326,"objectIds":",".join(map(str,batch)),"returnGeometry":"true","outFields":fields,"f":"geojson"},post=True)
        if r.get("type")!="FeatureCollection" or r.get("exceededTransferLimit"):raise ValueError("Incomplete GIS response")
        found=r.get("features",[])
        if sorted(int(f["properties"]["OBJECTID"]) for f in found)!=sorted(batch):raise ValueError("GIS batch ID mismatch")
        features.extend(found)
    return features
def parse_public_osm_xml(raw):
    # Parse only public road ways. Do not retain or publish unrelated map features.
    root=ET.fromstring(raw)
    if root.tag!="osm":raise ValueError("Expected OSM XML")
    nodes={n.get("id"):{"lon":float(n.get("lon")),"lat":float(n.get("lat"))} for n in root.findall("node")}
    result=[]
    for way in root.findall("way"):
        tags={t.get("k"):t.get("v") for t in way.findall("tag")}
        if not allowed(tags):continue
        refs=[n.get("ref") for n in way.findall("nd")]
        if any(n not in nodes for n in refs):raise ValueError("Incomplete OSM way")
        result.append({"type":"way","id":int(way.get("id")),"tags":tags,"nodes":[int(n) for n in refs],"geometry":[nodes[n] for n in refs]})
    return result
def direct_osm():
    bbox=",".join(map(str,wgs_bounds()))
    req=urllib.request.Request("https://api.openstreetmap.org/api/0.6/map?"+urllib.parse.urlencode({"bbox":bbox}),headers={"User-Agent":"1AGE public geography review/1.0"})
    with urllib.request.urlopen(req,timeout=60) as response:
        raw=response.read(12_000_001)
    if len(raw)>12_000_000:raise ValueError("Oversized source response")
    return parse_public_osm_xml(raw)
def fetch_osm():
    w,s,e,n=wgs_bounds();bbox=f"{s},{w},{n},{e}"
    q='[out:json][timeout:40];way["highway"~"^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|footway|cycleway|path)$"]('+bbox+');out geom;'
    errors=[]
    for url in ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]:
        try:
            r=request_json(url,{"data":q},post=True)
            if r.get("remark") or not isinstance(r.get("elements"),list):raise ValueError("Incomplete Overpass response")
            return r["elements"]
        except Exception as exc:errors.append(str(exc));time.sleep(2)
    try:return direct_osm()
    except Exception as exc:errors.append("direct OSM: "+str(exc))
    raise RuntimeError("; ".join(errors))
def allowed(tags):
    return tags.get("highway") in ROAD_KINDS and not any(tags.get(k) in DENIED for k in ("access","foot","vehicle","motor_vehicle")) and tags.get("military") is None and tags.get("landuse")!="military" and tags.get("highway")!="service" and tags.get("tunnel","no")=="no" and tags.get("bridge","no")=="no" and tags.get("layer","0")=="0" and tags.get("construction") is None
def road_records(elements):
    records=[]
    for way in elements:
        tags=way.get("tags",{})
        if way.get("type")!="way" or not allowed(tags):continue
        nodes,geometry=way.get("nodes",[]),way.get("geometry",[])
        if len(nodes)!=len(geometry) or len(nodes)<2 or len(set(nodes))<2:continue
        pts=[project(p["lon"],p["lat"]) for p in geometry]
        line=LineString(pts)
        if not line.intersects(REGION):continue
        records.append((way["id"],tags["highway"],ROADS[tags["highway"]],nodes,pts,line))
    return records
def local(feature):
    g=shape(feature["geometry"])
    if not g.is_empty and not (-180<=g.bounds[0]<=g.bounds[2]<=180 and -90<=g.bounds[1]<=g.bounds[3]<=90):raise ValueError("Expected WGS84 coordinates")
    return make_valid(transform(g,project,interleaved=False))
def graph_review(records,water):
    # Edges are shared source nodes only. Clipped coordinate coincidences never create joins.
    adj=defaultdict(set);points={};west=set();east=set();bad=set()
    for _,_,_,nodes,pts,_ in records:
        for node,p in zip(nodes,pts):
            if node in points and math.dist(points[node],p)>.025:bad.add(node)
            else:points[node]=p
        for i in range(1,len(nodes)):
            a,b=pts[i-1],pts[i];seg=LineString([a,b])
            if seg.length<.01 or not REGION.covers(seg) or (not water.is_empty and seg.intersects(water)):continue
            u,v=nodes[i-1],nodes[i];adj[u].add(v);adj[v].add(u)
    for n in bad:
        for other in adj.pop(n,set()):adj[other].discard(n)
    for n,edges in adj.items():
        if not edges:continue
        if points[n][0]<=WEST:west.add(n)
        if points[n][0]>=EAST:east.add(n)
    q=deque(west);seen=set(west)
    while q:
        n=q.popleft()
        for nxt in adj[n]-seen:seen.add(nxt);q.append(nxt)
    return {"nodes":sum(bool(v) for v in adj.values()),"westCandidates":len(west),"eastCandidates":len(east),"sharedNodeCrossStripCandidate":bool(seen&east),"note":"Ground-level street topology only, not verified pedestrian access, bridge traversal or connection to existing tiles."}
def build(collections,errors):
    records=road_records(collections.get("roads",[]))
    water=unary_union([local(f).intersection(REGION) for f in collections.get("water",[]) if f.get("geometry")])
    # Render only public ground-level street candidates and nearby mapped sidewalk
    # fragments. This is not a certified pedestrian access map.
    safe_records=[r for r in records if water.is_empty or not r[-1].intersection(REGION).intersects(water)]
    buffer=unary_union([r[-1].buffer(r[2]/2+8) for r in safe_records]).intersection(REGION)
    tile={"dc":{"buildings":[],"surfaces":[]},"osm":{"roads":[],"props":[],"parks":[]}}
    for poly in parts(water,"Polygon"):
        if poly.area>=1:tile["dc"]["surfaces"].append(["water",polygon_geometry(poly)])
    for _,kind,width,_,_,line in safe_records:
        for piece in parts(line.intersection(REGION),"LineString"):
            if piece.length>=.3:tile["osm"]["roads"].append([kind,width,False,ring(piece.coords)])
    walks=[]
    if not errors.get("roads") and not errors.get("water"):
        for f in collections.get("sidewalks",[]):
            if not f.get("geometry"):continue
            description=str(f["properties"].get("DESCRIPTION","")).lower()
            if description not in {"sidewalk","crosswalk"}:continue # stairs need elevation evidence
            geom=local(f).intersection(buffer).difference(water)
            for p in parts(geom,"Polygon"):
                if p.area<1:continue
                tile["dc"]["surfaces"].append([description,polygon_geometry(p)])
                if description=="sidewalk":walks.append(p)
    spawn=None
    if walks:
        # Prefer a sizable surface at the western overlap; keep the start inside.
        candidates=[p for p in walks if p.area>=5] or walks
        p=min(candidates,key=lambda p:p.representative_point().x).representative_point()
        spawn=[round(p.x,2),round(p.y,2)]
    report={"status":"review-only","bounds":BOUNDS,"origin":ORIGIN,"meters":METERS,"gapMeters":818,"overlapMeters":40,"sourceCounts":{k:len(v) for k,v in collections.items()},"errors":errors,"roads":len(tile["osm"]["roads"]),"sidewalks":sum(k=="sidewalk" for k,_ in tile["dc"]["surfaces"]),"crosswalks":sum(k=="crosswalk" for k,_ in tile["dc"]["surfaces"]),"waterPieces":sum(k=="water" for k,_ in tile["dc"]["surfaces"]),"graph":graph_review(safe_records,water),"spawn":spawn,"activated":False,"sources":{"sidewalks":GIS+"/11","water":GIS+"/14","roads":"OpenStreetMap / Overpass"},"limitations":["No building expansion in this review","No restricted facilities or interior layouts","No road/bridge elevation survey","No continuous city route certified","No newly activated production tiles"]}
    return {"data":tile,"report":report}
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--output",type=Path,required=True);args=parser.parse_args()
    collections={};errors={}
    for k,fetch in [("sidewalks",lambda:fetch_arcgis("sidewalks")),("water",lambda:fetch_arcgis("water")),("roads",fetch_osm)]:
        try:
            collections[k]=fetch()
            if not collections[k]:errors[k]="No source features returned"
        except Exception as exc:errors[k]=str(exc)
    result=build(collections,errors);args.output.parent.mkdir(parents=True,exist_ok=True)
    # Retain the acquired public water geometry and already filtered sidewalk review,
    # not unrestricted raw extracts. Report unavailable road sources independently.
    result["report"]["roadFallback"]="Direct OSM map XML if Overpass requests fail"
    args.output.write_text(json.dumps(result,separators=(",",":"))+"\n")
    print(json.dumps(result["report"],indent=2))
    if errors or not result["report"]["spawn"] or not result["report"]["roads"]:raise SystemExit(1)
if __name__=="__main__":main()
