import {createPokerDemo} from '../world/gameplay/poker-demo.mjs';
import {createBlackjack,spinWheel,spinReels,gameNames,wheelOrder,wheelColor} from '../world/gameplay/resort-games.mjs';
export function openResortGame({kind,host,title,station,dialog}){
 if(!gameNames[kind])return false;
 title.textContent=gameNames[kind]+' · free play';host.replaceChildren();
 const add=(tag,text,parent=host)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
 add('p','Free virtual entertainment. No money, credits, bets, purchases, prizes or payouts.');
 const panel=add('section','');panel.className='resort-game-panel';
 const btn=(label,fn,parent=panel)=>{const b=add('button',label,parent);b.type='button';b.onclick=fn;return b;};
 const card=(c,parent)=>{const e=add('span',c?c.rank+c.suit:'▧',parent);e.className='resort-card';if(c&&['♥','♦'].includes(c.suit))e.classList.add('red');};
 const live=add('p','',panel);live.setAttribute('role','status');
 if(kind==='blackjack'){
  const game=createBlackjack();const board=add('div','',panel),controls=add('div','',panel);
  function render(){const s=game.snapshot();board.replaceChildren();add('p','Dealer'+(s.dealerTotal===null?'': ' · '+s.dealerTotal),board);const a=add('div','',board);for(const c of s.dealer)card(c,a);add('p','Your hand · '+s.playerTotal,board);const b=add('div','',board);for(const c of s.player)card(c,b);live.textContent=s.result||(s.phase==='playing'?'Choose Hit or Stand':'Deal a free hand');controls.replaceChildren();btn('Deal',()=>{game.deal();render();},controls).disabled=s.phase==='playing';btn('Hit',()=>{game.hit();render();},controls).disabled=s.phase!=='playing';btn('Stand',()=>{game.stand();render();},controls).disabled=s.phase!=='playing';}
  render();
 }else if(kind==='holdem'||kind==='omaha'){
  add('p',kind==='omaha'?'Use exactly two of your four private cards and three community cards.':'Use the best five cards from your two private cards and five community cards.',panel);
  add('p','Showdown practice against a computer-dealt hand. Check through the streets or fold; no betting rounds.',panel);
  const game=createPokerDemo(kind),board=add('div','',panel),controls=add('div','',panel);
  function render(){
   const s=game.snapshot();board.replaceChildren();
   add('p','Opponent'+(s.hands?' · '+s.hands.opponent.label:''),board);
   const a=add('div','',board);a.className='poker-cards';for(const c of s.opponent)card(c,a);
   add('p','Community cards',board);const b=add('div','',board);b.className='poker-cards';for(let i=0;i<5;i++)card(s.board[i]||null,b);
   add('p','Your hand'+(s.hands?' · '+s.hands.player.label:''),board);const c=add('div','',board);c.className='poker-cards';for(const v of s.player)card(v,c);
   const next={preflop:'Check · flop',flop:'Check · turn',turn:'Check · river',river:'Showdown'}[s.phase];
   live.textContent=s.result||(next?'Stage: '+s.phase:'Deal a free hand');controls.replaceChildren();
   btn('Deal poker hand',()=>{game.deal();render();},controls).disabled=Boolean(next);
   if(next){btn(next,()=>{game.advance();render();},controls);btn('Fold',()=>{game.fold();render();},controls);}
   if(s.hands)add('p','Your best five: '+s.hands.player.cards.map(v=>v.rank+v.suit).join(' '),board);
   station?.userData?.showPoker?.(s);
  }
  render();
 }else if(kind==='roulette'){
  let prediction='red';
  const wheel=add('div','',panel);wheel.className='resort-wheel';
  const pointer=add('span','▼',wheel);pointer.className='resort-pointer';
  const disc=add('div','',wheel);disc.className='resort-disc';const step=360/wheelOrder.length;
  disc.style.background='conic-gradient('+wheelOrder.map((n,i)=>{const c=wheelColor(n)==='green'?'#286b4a':wheelColor(n)==='red'?'#aa3b40':'#222b30';return c+' '+i*step+'deg '+(i+1)*step+'deg';}).join(',')+')';
  const number=add('span','—',wheel);number.className='resort-wheel-result';
  const choices=add('div','',panel);const label=add('label','Predict color ',choices),select=document.createElement('select');label.append(select);for(const c of ['red','black','green']){const o=add('option',c,select);o.value=c;}select.onchange=()=>prediction=select.value;
  let turns=0;
  btn('Spin wheel',()=>{const r=spinWheel(prediction);turns+=3;disc.style.transform='rotate('+(turns*360-r.index*step-step/2)+'deg)';number.textContent=String(r.number);live.textContent=r.number+' '+r.color+' · '+(r.correct?'Correct prediction':'Prediction missed');station?.userData?.showResult?.(String(r.number)+' '+r.color);},choices);
 }else{
  const strip=add('div','',panel);strip.className='resort-reels';const cells=Array.from({length:3},()=>add('span','—',strip));
  btn('Spin reels',()=>{const r=spinReels();r.symbols.forEach((s,i)=>{cells[i].textContent=s;});live.textContent=r.result;station?.userData?.showResult?.(r.symbols.join(' | '));});
 }
 dialog.showModal();return true;
}
