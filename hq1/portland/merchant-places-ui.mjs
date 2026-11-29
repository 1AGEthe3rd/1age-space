import {transitLinks} from './transit-data.mjs';
import {mlkAutoSales,mlkVehicleReferences} from '../../world/mlk-auto-sales.mjs';
import {mountSportsSection} from '../../world/media/sports-ui.mjs';
import {searchMerchantPlaces,accessLabel} from '../../world/merchant-places.mjs';
export function mountMerchantPlaces(){
  const button=document.querySelector('#merchant-places');
  if(!button)return;
  button.hidden=false;
  const dialog=document.createElement('dialog');
  dialog.className='merchant-places';
  dialog.setAttribute('aria-label','HQ1 places');
  const make=(tag,value,parent)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
  make('h2','Places',dialog);
  const close=make('button','Close',dialog);close.type='button';close.onclick=()=>dialog.close();
  const input=make('input','',dialog);input.type='search';input.placeholder='Search HQ1 businesses';input.setAttribute('aria-label','Search HQ1 businesses');
  const list=make('section','',dialog);
  const link=(title,href,parent)=>{const a=make('a',title,parent);a.href=href;return a;};
  function render(){
    list.replaceChildren();
    for(const p of searchMerchantPlaces(input.value)){
      const item=make('article','',list);
      make('h3',p.name,item);make('p',p.address+' · '+accessLabel[p.access],item);
      make('p','Independent studio demo / proposed destination. No business endorsement.',item);
      if(p.arrival)link('Go to exterior',p.arrival,item);
      if(p.interior)link(p.access==='directory-demo'?'Open concept showroom':'Enter virtual demo',p.interior,item);
      if(p.access==='directory-demo')make('p','Exterior not reconstructed; exit returns to HQ1 start.',item);
      link('Official website',p.website,item);
      if(p.id===mlkAutoSales.id){
        make('p',mlkAutoSales.phone+' · '+mlkAutoSales.hours,item);
        for(const [title,url] of [['View real inventory',mlkAutoSales.inventory],['Request real test drive',mlkAutoSales.testDrive]]){const a=link(title,url,item);a.target='_blank';a.rel='noopener noreferrer';}
        const details=make('details','',item);make('summary','Dated vehicle references',details);
        make('p','Reviewed '+mlkAutoSales.reviewedDate+'; verify price and availability with dealer. Virtual fleet not built.',details);
        for(const row of mlkVehicleReferences)make('p',row.name+' · '+row.priceUSD.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}),details);
      }
    }
    const transit=transitLinks(input.value);if(transit.length){const group=make('section','',list);make('h2','Transportation',group);for(const t of transit){const row=make('article','',group);make('h3',t.name,row);make('p',t.description,row);link('Visit',t.url,row);}}
    mountSportsSection(list,{city:'Portland',query:input.value});
    if(!list.childElementCount)make('p','No matching places.',list);
  }
  input.addEventListener('input',render);
  button.onclick=()=>{render();dialog.showModal();input.focus();};
  document.body.append(dialog);
}
