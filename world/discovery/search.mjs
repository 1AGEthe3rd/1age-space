// Shared local search contract for World and Space. No remote crawling or inferred availability.
export function normalize(value){return String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
export function matchesQuery(query,...fields){const words=normalize(query).split(' ').filter(Boolean);const hay=normalize(fields.flat(Infinity).join(' '));return words.every(w=>hay.includes(w));}
export const accessLabels=Object.freeze({interior:'Virtual interior',exterior:'Accessible exterior',transit:'Virtual transit',external:'External destination',catalog:'Catalog only',planned:'Planned'});
export function worldAccess(row,{hasInterior=false}={}){
 if(hasInterior)return 'interior';
 if(row.railStop)return 'transit';
 if(row.arrival)return 'exterior';
 return row.property||row.address?'catalog':'planned';
}
export function searchPlaces(rows,{q='',access='all'}={}){
 return rows.filter(row=>(access==='all'||row.access===access)&&matchesQuery(q,row.name,row.address,row.category,row.description,row.tags,row.id,accessLabels[row.access]));
}
