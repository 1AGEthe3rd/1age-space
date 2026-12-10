#!/usr/bin/env python3
"""Fetch bounded public GIS layers and generate review-only HQ2-compatible tiles."""
import argparse, hashlib, json, math, urllib.parse, urllib.request, sys
from pathlib import Path
from shapely import make_valid, transform
from shapely.geometry import box, shape
from shapely.ops import unary_union
ORIGIN=(-76.98865,38.86735)
METERS=(86810,-111000)
TILE=320
# West: Old Town/King Street; east: Tanger/MGM; south: Gaylord; north: Alexandria.
REGION=(-77.063,38.776,-76.998,38.812)
LAYERS=[
 ("pg-buildings","https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12","FEATURE_CODE=2201","OBJECTID,HEIGHT,ROOF_TYPE",(-77.024,38.776,-76.998,38.801)),
 ("alx-buildings","https://geoportal.alexandriava.gov/server/rest/services/Building/MapServer/1","1=1","OBJECTID,BTYPE,BUSE,STORIES",(-77.063,38.789,-77.032,38.812)),
 ("potomac-water","https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/9","FTYPE IN (312,445,460)","OBJECTID,FTYPE,GNIS_NAME",REGION),
 ("potomac-waterbody","https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/12","FTYPE IN (390,436,493)","OBJECTID,FTYPE,GNIS_NAME",REGION)
]
def project(lon,lat):return ((lon-ORIGIN[0])*METERS[0],(lat-ORIGIN[1])*METERS[1])
def read(url,params):
    query=urllib.parse.urlencode(params)
    request=urllib.request.Request(url+"/query",data=query.encode(),headers={"User-Agent":"1AGE HQ2 geography review/1.0"})
    with urllib.request.urlopen(request,timeout=90) as res: data=json.load(res)
    if "error" in data:raise RuntimeError(str(data["error"]))
    return data
def fetch(layer):
    name,url,where,fields,bounds=layer
    common={"where":where,"geometry":json.dumps(dict(zip(("xmin","ymin","xmax","ymax"),bounds))|{"spatialReference":{"wkid":4326}}),"geometryType":"esriGeometryEnvelope","inSR":4326,"outSR":4326,"spatialRel":"esriSpatialRelIntersects"}
    ids=read(url,{**common,"returnIdsOnly":"true","returnGeometry":"false","f":"json"}).get("objectIds")
    if not isinstance(ids,list) or len(ids)!=len(set(ids)) or len(ids)>20000:raise ValueError(name+" invalid or oversized ID response")
    result=[]
    for i in range(0,len(ids),100):
        batch=ids[i:i+100]
        data=read(url,{"where":"1=1","outSR":4326,"objectIds":",".join(map(str,batch)),"returnGeometry":"true","outFields":fields,"f":"geojson"})
        if data.get("type")!="FeatureCollection" or data.get("exceededTransferLimit"):raise ValueError(name+" incomplete geometry")
        features=data.get("features",[])
        found=[int(f["properties"]["OBJECTID"]) for f in features]
        if sorted(found)!=sorted(batch):raise ValueError(name+" incomplete batch")
        result.extend(features)
    return result
def polygons(geom):
    if geom.is_empty:return
    if geom.geom_type=="Polygon":yield geom
    elif hasattr(geom,"geoms"):
        for part in geom.geoms:yield from polygons(part)
def rings(poly):
    def ring(coords):return [[round(x,3),round(z,3)] for x,z,*_ in coords]
    return [ring(poly.exterior.coords),*[ring(h.coords) for h in poly.interiors]]
def local(geometry):
    geom=shape(geometry)
    if not geom.is_empty and not (-180<=geom.bounds[0]<=geom.bounds[2]<=180 and -90<=geom.bounds[1]<=geom.bounds[3]<=90):raise ValueError("Expected WGS84 lon/lat")
    return make_valid(transform(geom,project,interleaved=False))
def building_metadata(name,props):
    if name=="alx-buildings":
        return {"use":"residential" if props.get("BUSE")==1 else "other" if props.get("BUSE") is not None else "unknown","buildingType":props.get("BTYPE"),"stories":props.get("STORIES"),"heightMeters":None,"roofType":None}
    height=props.get("HEIGHT")
    return {"use":"unknown","buildingType":None,"stories":None,"heightMeters":round(height*.3048,2) if isinstance(height,(int,float)) and height>0 else None,"roofType":props.get("ROOF_TYPE")}
def build(collections,out):
    out.mkdir(parents=True,exist_ok=True)
    a,b=project(REGION[0],REGION[3]);c,d=project(REGION[2],REGION[1])
    region=box(a,b,c,d);tiles={};metadata={};waters=[];counts={}
    def tile(ix,iz):return tiles.setdefault(f"{ix}_{iz}",{"dc":{"buildings":[],"surfaces":[]},"osm":{"roads":[],"props":[],"parks":[]}})
    for name,features in collections.items():
        counts[name]=len(features)
        for feature in features:
            if not feature.get("geometry"):continue
            geom=local(feature["geometry"])
            props=feature["properties"]
            if name.startswith("potomac"):
                waters.extend(polygons(geom.intersection(region)));continue
            for i,poly in enumerate(polygons(geom)):
                point=poly.representative_point()
                if not region.covers(point) or poly.area<3:continue
                stable=hashlib.sha256(f"{name}:{props['OBJECTID']}:{i}".encode()).hexdigest()[:16]
                tile(math.floor(point.x/TILE),math.floor(point.y/TILE))["dc"]["buildings"].append([stable,rings(poly)])
                metadata[stable]={"source":name,"sourceObjectId":props["OBJECTID"],**building_metadata(name,props)}
    # Union overlapping sources, clip to exact tile bounds, preserve holes.
    water=unary_union(waters)
    if not water.is_empty:
        l,t,r,b=water.bounds
        for ix in range(math.floor(l/TILE),math.floor(r/TILE)+1):
            for iz in range(math.floor(t/TILE),math.floor(b/TILE)+1):
                for poly in polygons(water.intersection(box(ix*TILE,iz*TILE,(ix+1)*TILE,(iz+1)*TILE))):
                    if poly.area>1:tile(ix,iz)["dc"]["surfaces"].append(["water",rings(poly)])
    for key,data in tiles.items():(out/(key+".json")).write_text(json.dumps(data,separators=(",",":"))+"\n")
    report={"status":"review-only","origin":ORIGIN,"meters":METERS,"tileSize":TILE,"boundsWgs84":REGION,"sourceFeatureCounts":counts,"tileCount":len(tiles),"buildingCount":len(metadata),"residentialCount":sum(v["use"]=="residential" for v in metadata.values()),"waterAreaSquareMeters":round(water.area,2),"sources":[{"id":l[0],"url":l[1]} for l in LAYERS],"limitations":["Not a survey","No roads, bridge decks, terrain elevations or scene activation","Source attribution and redistribution review required"]}
    (out/"building-metadata.json").write_text(json.dumps(metadata,indent=2)+"\n")
    (out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    return report
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);args=p.parse_args()
    collections={};errors={}
    for layer in LAYERS:
        name=layer[0]
        print("Fetching "+name,flush=True)
        try:
            collections[name]=fetch(layer)
            if not collections[name]:errors[name]="No features returned for requested bounds"
            print(name+": "+str(len(collections[name]))+" features",flush=True)
        except Exception as exc:
            errors[name]=str(exc);print(name+": "+str(exc),file=sys.stderr,flush=True)
    report=build(collections,args.output)
    report["sourceErrors"]=errors
    report["coverageComplete"]=not errors and all(collections.get(k) for k in ("pg-buildings","alx-buildings")) and bool(collections.get("potomac-water") or collections.get("potomac-waterbody"))
    (args.output/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
    if not report["coverageComplete"]:sys.exit(1)
