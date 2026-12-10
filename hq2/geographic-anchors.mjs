// Same local equirectangular frame as geography/index.json. North = negative z.
export const geographicFrame=Object.freeze({longitude:-76.98865,latitude:38.86735,metersX:86810,metersZ:-111000,tileSize:320});
export function projectCoordinates(latitude,longitude){const g=geographicFrame;return [(longitude-g.longitude)*g.metersX,(latitude-g.latitude)*g.metersZ];}
export function unprojectCoordinates(x,z){const g=geographicFrame;return [g.latitude+z/g.metersZ,g.longitude+x/g.metersX];}
export function anchorPoint(id){const a=geographicAnchors[id];return projectCoordinates(a.latitude,a.longitude).map(Math.round);}
export const geographicAnchors=Object.freeze({
 'washington-monument':{latitude:38.889463,longitude:-77.035237,source:'https://www.nps.gov/wamo/planyourvisit/basicinfo.htm',quality:'published GPS'},
 'lincoln-memorial':{latitude:38.889321,longitude:-77.050166,source:'https://www.recreation.gov/camping/gateways/13957',quality:'published GPS'},
 'reflecting-pool':{latitude:38.88936,longitude:-77.04466,source:'https://mapcarta.com/W990979896',quality:'mapped water center'},
 'national-mall':{latitude:38.89,longitude:-77.02361,source:'https://en.wikipedia.org/wiki/National_Mall',quality:'approximate park reference'},
 'friendship-archway':{latitude:38.89982,longitude:-77.021692,source:'https://en.wikipedia.org/wiki/Friendship_Archway',quality:'mapped landmark; pending geometry correction'},
 'capital-one-arena':{latitude:38.89806,longitude:-77.02083,source:'https://en.wikipedia.org/wiki/Capital_One_Arena',quality:'mapped venue; pending geometry correction'}
});
