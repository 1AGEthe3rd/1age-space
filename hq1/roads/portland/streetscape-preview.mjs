import { lonLatToUtm10N } from './coordinate-transform.mjs';
import { validateFeatureCollection } from './arcgis-extractor.mjs';

const sourceKeys = { streetSurface:140, curbsShoulders:136, lineMarkings:127, sidewalks:145, curbRamps:130 };
const idOf = f => String(f.properties.OBJECTID ?? f.id);
const finite = Number.isFinite;
const EPS = 0.001;

function project(position, origin) {
  if (!Array.isArray(position) || !finite(position[0]) || !finite(position[1])
      || position[0] < -126 || position[0] > -120 || position[1] < 44 || position[1] > 47) {
    throw new RangeError('Expected Portland-region WGS84 coordinate.');
  }
  const p = lonLatToUtm10N(position[0], position[1]);
  return [p.x-origin.x, -(p.y-origin.y)];
}
function lineParts(g) {
  if (g.type === 'LineString') return [g.coordinates];
  if (g.type === 'MultiLineString') return g.coordinates;
  throw new Error('Expected line geometry');
}
function polygonParts(g) {
  if (g.type === 'Polygon') return [g.coordinates];
  if (g.type === 'MultiPolygon') return g.coordinates;
  throw new Error('Expected polygon geometry');
}
function checkedCollection(c, key, layer) {
  validateFeatureCollection(c);
  if (c.metadata?.complete !== true || c.metadata.outputCrs !== 'EPSG:4326'
      || c.metadata.layerId !== layer) throw new Error('Unverified source collection: '+key);
  return c.features;
}

// One isolated quad per source line segment. No fictitious junction surfaces,
// joins, legal lane geometry, or elevations. Upward-facing triangles in X/Y/Z.
export function segmentStrip(a,b,width) {
  if (![...a,...b,width].every(finite) || width <= 0) throw new TypeError('Invalid strip');
  const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
  if (len < EPS) return null;
  const ox=-dz/len*width/2, oz=dx/len*width/2;
  return { positions:[a[0]+ox,0,a[1]+oz,a[0]-ox,0,a[1]-oz,b[0]+ox,0,b[1]+oz,b[0]-ox,0,b[1]-oz],
    indices:[0,2,1,1,2,3] };
}

export function buildStreetscapePreview({assets,roadProfiles,originLonLat}) {
  if (roadProfiles?.type !== 'HQ1RoadProfiles' || !Array.isArray(roadProfiles.profiles)) {
    throw new TypeError('Road Network 001 profiles required');
  }
  if (!Array.isArray(originLonLat) || originLonLat.length !== 2) throw new TypeError('Explicit origin required');
  const origin=lonLatToUtm10N(...originLonLat);
  project(originLonLat, origin);
  const groups = Object.fromEntries(Object.entries(sourceKeys).map(([key,layer])=>[key,checkedCollection(assets?.[key],key,layer)]));
  const profiles = new Map();
  for (const p of roadProfiles.profiles) {
    if (p.streetSurfaceAssetId == null) continue;
    const id=String(p.streetSurfaceAssetId);
    if (!profiles.has(id)) profiles.set(id,[]);
    profiles.get(id).push(p);
  }
  const roads=[], unresolved=[], referenceLines=[], sidewalkRings=[], ramps=[];
  for (const f of groups.streetSurface) {
    const id=idOf(f), candidates=profiles.get(id)??[];
    const paths=lineParts(f.geometry).map(path=>path.map(p=>project(p,origin)));
    referenceLines.push({layer:'streetSurface',sourceId:id,paths});
    const p=candidates[0];
    const width=p?.measuredCurbToCurbMeters, inferred=p?.roadWidthMetersInferred;
    // Conservative preview gate: individually measured source record, inferred
    // units corroborated, plausible width, and <=1m absolute mismatch.
    if (candidates.length!==1 || p.crossSectionStatus!=='feet-inferred-and-individually-calibrated'
        || !finite(width) || width<2 || width>60 || !finite(inferred)
        || Math.abs(width-inferred)>1 || roadProfiles.calibrationSupportedFeet!==true) {
      unresolved.push({sourceId:id,reason:candidates.length!==1?'missing-or-ambiguous-profile':'width-review-required'});
      continue;
    }
    const strips=[];
    for (const path of paths) for(let i=1;i<path.length;i++) {
      const strip=segmentStrip(path[i-1],path[i],width);
      if(strip) strips.push(strip);
    }
    if (!strips.length) { unresolved.push({sourceId:id,reason:'degenerate-line'}); continue; }
    roads.push({sourceId:id,centerlineObjectId:p.centerlineObjectId,widthMeters:width,
      widthEvidence:'midpoint-curb-measurement-extrapolated-for-preview',strips});
  }
  for(const key of ['curbsShoulders','lineMarkings']) for(const f of groups[key]) {
    referenceLines.push({layer:key,sourceId:idOf(f),paths:lineParts(f.geometry).map(path=>path.map(p=>project(p,origin)))});
  }
  for(const f of groups.sidewalks) {
    sidewalkRings.push({sourceId:idOf(f),polygons:polygonParts(f.geometry).map(poly=>poly.map(ring=>ring.map(p=>project(p,origin))))});
  }
  for(const f of groups.curbRamps) {
    if(f.geometry.type!=='Point') throw new Error('Expected curb ramp point');
    ramps.push({sourceId:idOf(f),point:project(f.geometry.coordinates,origin)});
  }
  return {type:'HQ1StreetscapePreview',version:1,reviewOnly:true,drivable:false,
    sourceCrs:'EPSG:4326',metricCrs:'EPSG:32610',originLonLat,originUtm:[origin.x,origin.y],
    axisConvention:'x east, z south, y up; flat datum only',roads,unresolved,referenceLines,sidewalkRings,ramps,
    summary:{streetSurfaceCount:groups.streetSurface.length,roadMeshCount:roads.length,unresolvedCount:unresolved.length,
      stripCount:roads.reduce((n,r)=>n+r.strips.length,0),sidewalkCount:sidewalkRings.length,ramps:ramps.length},
    limitations:['Flat review-only geometry; no terrain heights or grade separation','Independent strips do not solve curves or junctions','Measured midpoint width is extrapolated, not surveyed full segment pavement','Sidewalk outlines and markings are references, not constructed surfaces','No existing HQ1 placement transform or collision']};
}
