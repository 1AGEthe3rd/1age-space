// Small fixed habitat clusters around three existing public arrivals; local visual simulation.
export const mallWildlife=Object.freeze([[-3000,-2441],[-3550,-2400],[-5030,-2400]].flatMap(([x,z],j)=>
 Array.from({length:6},(_,i)=>Object.freeze({species:i<4?'pigeon':'gray-squirrel',x:x+8+(i%3)*3,z:z+(i<3?7:-7),radius:2.2+i%2,phase:j*1.1+i*1.7}))));

// Sparse, local waterfowl habitats; no claim of observed live animal counts.
export const poolWildlife=Object.freeze([-4860,-4590,-4320].flatMap((x,j)=>
 Array.from({length:4},(_,i)=>Object.freeze({species:i<2?'mallard':'canada-goose',female:i===1,x:x+i*4,z:-2417+i*9,radius:2+i%2,phase:j*1.4+i*1.8}))));
