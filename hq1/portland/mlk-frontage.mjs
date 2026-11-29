// NE Martin Luther King Jr Blvd frontage helpers.
// Portland's official addressing rule: for north/south streets, even addresses are
// on the east side and odd addresses are on the west side. Address parity only
// identifies the side when the official address is assigned to MLK; it does not
// locate a corner entrance or prove a parcel/building match.
export function deriveMlkFrontage(address){
 const value=String(address??'');
 if(!/\bNE\s+(?:Martin\s+Luther\s+King\s+Jr\.?|MLK)\s+(?:Blvd|Boulevard)\b/i.test(value))return Object.freeze({frontageSide:'unknown',frontageFacing:'unknown',frontageBasis:'not-an-mlk-address',frontageConfidence:'unresolved',cornerPlacement:'unverified'});
 const first=value.match(/^\s*(\d{1,6})\b/);
 if(!first)return Object.freeze({frontageSide:'unknown',frontageFacing:'unknown',frontageBasis:'missing-street-number',frontageConfidence:'unresolved',cornerPlacement:'unverified'});
 const range=value.match(/^\s*\d{1,6}\s*[–—-]\s*\d{1,6}\b/);
 if(range)return Object.freeze({frontageSide:'unknown',frontageFacing:'unknown',frontageBasis:'address-range-needs-suite-match',frontageConfidence:'unresolved',cornerPlacement:'requires-parcel-and-entrance-match'});
 const even=Number(first[1])%2===0;
 return Object.freeze({frontageSide:even?'east':'west',frontageFacing:even?'west':'east',frontageBasis:'portland-address-parity-rule',frontageConfidence:'address-inferred-not-gis-verified',cornerPlacement:'requires-parcel-and-entrance-match'});
}

export function formatMlkFrontage(frontage){
 if(!frontage||frontage.frontageSide==='unknown')return 'MLK side not established — verify address point and parcel';
 return frontage.frontageSide.toUpperCase()+' side of MLK · inferred from Portland address numbering; verify exact parcel and entrance';
}
