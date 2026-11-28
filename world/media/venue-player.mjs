import {playbackDecision,presentationTitle} from './media-model.mjs';
// One official iframe. Do not texture-map, capture or obscure it.
// Host supplies pause/resume callbacks and keeps its scene/camera intact.
export function createVenuePlayer({host=document.body,onOpen=()=>{},onClose=()=>{}}={}){
 const dialog=document.createElement('dialog');dialog.className='oneage-media';dialog.setAttribute('aria-label','Venue media player');
 const heading=document.createElement('h2'),status=document.createElement('p'),frameHost=document.createElement('div'),bar=document.createElement('div');
 frameHost.className='oneage-media-frame';bar.className='oneage-media-controls';status.setAttribute('role','status');
 const load=document.createElement('button'),expand=document.createElement('button'),close=document.createElement('button'),external=document.createElement('a');
 for(const b of [load,expand,close])b.type='button';
 load.textContent='Load YouTube player';expand.textContent='Expand';close.textContent='Return to venue';
 external.textContent='Watch on YouTube';external.target='_blank';external.rel='noopener noreferrer';
 bar.append(load,expand,external,close);dialog.append(heading,status,frameHost,bar);host.append(dialog);
 let decision=null,iframe=null,previousFocus=null,expanded=false,opened=false;
 function sizeMode(value){expanded=value;dialog.classList.toggle('oneage-media-expanded',value);expand.textContent=value?'Arena view':'Expand';}
 expand.onclick=()=>sizeMode(!expanded);
 load.onclick=()=>{
  if(!opened||decision?.kind!=='embed'||iframe)return;
  if(frameHost.clientWidth<200||frameHost.clientHeight<200){status.textContent='Player too small. Use the official external viewing link.';return;}
  iframe=document.createElement('iframe');iframe.title='Official YouTube video player';iframe.src=decision.url;
  iframe.allow='encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
  frameHost.replaceChildren(iframe);load.hidden=true;status.textContent='YouTube playback · availability depends on provider restrictions.';
 };
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  if(!opened)return;
  opened=false;frameHost.replaceChildren();iframe=null;decision=null;sizeMode(false);
  try{onClose();}finally{previousFocus?.focus?.({preventScroll:true});previousFocus=null;}
 });
 function open(asset,{spoilerFree=false}={}){
  if(opened)return false;
  decision=playbackDecision(asset);previousFocus=document.activeElement;heading.textContent=presentationTitle(asset||{},spoilerFree);
  external.hidden=!decision.watch&&decision.kind!=='external';if(!external.hidden)external.href=decision.watch||decision.url;else external.removeAttribute('href');
  load.hidden=decision.kind!=='embed';expand.hidden=decision.kind!=='embed';frameHost.hidden=decision.kind!=='embed';
  status.textContent=decision.kind==='embed'?'Official YouTube player · loads only after you choose Load.':decision.kind==='external'?'Available through the official external player.':'Media unavailable.';
  dialog.showModal();opened=true;onOpen();return true;
 }
 return {open,close:()=>{if(opened)dialog.close();},get opened(){return opened;},destroy(){if(opened)dialog.close();dialog.remove();}};
}
