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
    }
    if(!list.childElementCount)make('p','No matching places.',list);
  }
  input.addEventListener('input',render);
  button.onclick=()=>{render();dialog.showModal();input.focus();};
  document.body.append(dialog);
}
