import {portlandResults} from '../world/discovery/portland-places.mjs';
import {accessLabels} from '../world/discovery/search.mjs';
import {withJavanProperty} from '../world/discovery/javan-property.mjs';
export function mountPortlandPlaces(){
 const $=id=>document.getElementById(id),dialog=$('world-places'),list=$('world-place-list');
 if(!dialog||!list)return;
 let properties=[],loaded=false;
 function text(tag,value,parent){const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;}
 function link(value,href,parent){const e=text('a',value,parent);e.href=href;}
 function render(){list.replaceChildren();const rows=portlandResults(properties,{q:$('world-place-search').value,access:$('world-place-access').value});
  for(const row of rows){const card=text('article','',list);text('h3',row.name,card);text('p',[accessLabels[row.access],row.address,row.category].filter(Boolean).join(' · '),card);if(row.description)text('p',row.description,card);if(row.href)link(row.access==='catalog'?'View property':row.access==='interior'?'Enter virtual space':row.access==='external'?'Open destination':'Go there',row.href,card);if(row.secondaryHref)link(row.secondaryLabel,row.secondaryHref,card);if(row.access==='planned')text('p','Not yet accessible',card);}
  if(!rows.length)text('p','No matching places.',list);
 }
 $('places-button').onclick=async()=>{render();if(!dialog.open)dialog.showModal();if(loaded)return;try{const r=await fetch('../space/data/catalog.json');if(!r.ok)throw Error('catalog unavailable');properties=withJavanProperty(await r.json()).properties;loaded=true;render();}catch{$('world-place-note').textContent='Property index unavailable; local destinations remain accessible.';}};
 $('places-close').onclick=()=>dialog.close();$('world-place-search').oninput=render;$('world-place-access').onchange=render;
}
