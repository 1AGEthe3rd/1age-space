import {createPractice,handValue,policy} from './practice-model.mjs';
const $=id=>document.getElementById(id);
function randomIndex(n){const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;}
let session=null;
const card=c=>({1:'A',11:'J',12:'Q',13:'K'}[c.rank]||c.rank)+c.suit;
function render(){const s=session.snapshot();$('balance').textContent=s.chips+' free practice chips';$('dealer').textContent=s.dealer.map(card).join(' ') +(s.phase==='playing'?' ▧':'');$('player').textContent=s.player.map(card).join(' ') +(s.player.length?' · '+handValue(s.player):'');$('result').textContent=s.result||(s.phase==='playing'?'Choose hit or stand.':s.chips<policy.stake?'Practice session complete.':'Ready.');$('deal').disabled=s.phase==='playing'||s.chips<policy.stake;$('hit').disabled=$('stand').disabled=s.phase!=='playing';}
$('confirm').onclick=()=>{if(session)return;session=createPractice({randomIndex});$('gate').hidden=true;$('game').hidden=false;render();};
for(const id of ['deal','hit','stand'])$(id).onclick=()=>{if(session){session[id]();render();}};
$('leave').onclick=()=>{session=null;location.assign('../?destination=mgm-national-harbor');};
