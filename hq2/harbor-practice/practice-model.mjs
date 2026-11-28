// Local-only, free practice chips. No purchase, cash-out, transfer, network or prizes.
export const policy=Object.freeze({minimumAge:21,mode:'practice-only',initialChips:100,stake:5,purchases:false,redemption:false,transfer:false,prizes:false,realMoney:false});
export function makeDeck(){return ['♠','♥','♦','♣'].flatMap(suit=>Array.from({length:13},(_,i)=>({rank:i+1,suit})));}
export function handValue(cards){let total=0,aces=0;for(const card of cards){total+=Math.min(10,card.rank);if(card.rank===1)aces++;}while(aces>0&&total+10<=21){total+=10;aces--;}return total;}
export function shuffle(deck,randomIndex){const copy=deck.slice();for(let i=copy.length-1;i>0;i--){const j=randomIndex(i+1);if(!Number.isInteger(j)||j<0||j>i)throw Error('Invalid random index');[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
export function createPractice({randomIndex}){
 if(typeof randomIndex!=='function')throw Error('Random source required');
 let chips=policy.initialChips,deck=[],player=[],dealer=[],phase='idle',result='';
 const draw=()=>{if(!deck.length)throw Error('Deck exhausted');return deck.pop();};
 function finish(outcome){result=outcome;phase='finished';if(outcome==='Win')chips+=2*policy.stake;if(outcome==='Push')chips+=policy.stake;}
 function stand(){if(phase!=='playing')return false;while(handValue(dealer)<17)dealer.push(draw());const p=handValue(player),d=handValue(dealer);finish(d>21||p>d?'Win':p===d?'Push':'Loss');return true;}
 return {
  snapshot(){return {chips,phase,result,player:player.map(c=>({...c})),dealer:(phase==='playing'?dealer.slice(0,1):dealer).map(c=>({...c})),stake:policy.stake};},
  deal(){if(phase==='playing'||chips<policy.stake)return false;deck=shuffle(makeDeck(),randomIndex);chips-=policy.stake;player=[draw()];dealer=[draw()];player.push(draw());dealer.push(draw());phase='playing';result='';if(handValue(player)===21||handValue(dealer)===21){const p=handValue(player),d=handValue(dealer);finish(p===d?'Push':p===21?'Win':'Loss');}return true;},
  hit(){if(phase!=='playing')return false;player.push(draw());if(handValue(player)>21)finish('Loss');else if(handValue(player)===21)stand();return true;},
  stand
 };
}
