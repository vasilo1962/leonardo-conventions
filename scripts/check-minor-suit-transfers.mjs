import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {legalCalls, handCards, auctionRows} from '../site/assets/convention-exercises.js';

const data=JSON.parse(await readFile('content/exercises/minor-suit-transfers.el.json','utf8'));
const qs=data.questions, points={A:4,K:3,Q:2,J:1}, ranks='AKQJT98765432';
const expectedHcp=[3,3,3,3,19,19,19,19,3,12,17,17,17,15,3,3,16,16,9,17];
assert.equal(qs.length,20);
assert.equal(new Set(qs.map(q=>q.id)).size,20);
assert.equal(new Set(qs.map(q=>JSON.stringify(q.hand))).size,20);
for(const role of ['overcall','response'])assert.equal(qs.filter(q=>q.role===role).length,10);
assert.equal(qs.filter(q=>q.role==='overcall'&&q.kind==='convention').length,8);
assert.equal(qs.filter(q=>q.kind==='contrast').length,2);
for(const [i,q] of qs.entries()){
 const cards=handCards(q.hand),hcp=cards.reduce((n,c)=>n+(points[c.rank]||0),0),len=s=>q.hand[s].length;
 assert.equal(cards.length,13,q.id);
 assert.equal(new Set(cards.map(c=>c.suit+c.rank)).size,13,q.id);
 assert.equal(hcp,expectedHcp[i],q.id);
 assert.ok(q.explanation.includes(`${hcp} πόντους από ονέρ`),q.id);
 for(const holding of Object.values(q.hand)){
  assert.match(holding,/^[AKQJT98765432]+$/);
  assert.equal(holding,[...holding].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b)).join(''),q.id);
 }
 const history=[];let next=q.auction[0].seat;
 for(const a of q.auction){
  assert.equal(a.seat,next,q.id);
  assert.ok(legalCalls(history,next).includes(a.call),q.id);
  history.push(a);next='NESW'[('NESW'.indexOf(next)+1)%4];
 }
 assert.equal(next,'S',q.id);
 assert.ok(legalCalls(history,'S').includes(q.answer),q.id);
 assert.deepEqual(auctionRows(history).flat().filter(x=>x&&x.call!=='?'),history,q.id);
 assert.ok(history.filter(a=>['E','W'].includes(a.seat)).every(a=>a.call==='PASS'),q.id);
 assert.equal(q.ntRange,'15–17');assert.equal(q.vulnerability,'None');
 if(q.role==='overcall'){
  assert.deepEqual(history.map(a=>a.call),['1NT','PASS']);
  if(q.kind==='convention'){
   const suit=len('C')>len('D')?'C':'D';
   assert.equal(q.answer,suit==='C'?'2S':'2NT');
   assert.ok(len(suit)>=5&&len('S')<4&&len('H')<4);
   if(hcp<8)assert.ok(len(suit)>=6);
   if(len(suit)===5){assert.ok(hcp>=17);assert.equal(Math.min(len('S'),len('H')),1);}
  }else if(q.objective==='weak-five-card'){
   assert.equal(q.answer,'PASS');assert.ok(hcp<6);assert.equal(len('D'),5);
  }else{
   assert.equal(q.answer,'3NT');assert.ok(hcp>=11&&len('S')<4&&len('H')<4);
   assert.deepEqual(Object.values(q.hand).map(h=>h.length).sort(),[2,3,3,5]);
  }
 }else if(q.objective.startsWith('opener-')){
  assert.equal(history[0].seat,'S');assert.equal(history.length,4);
  assert.ok(hcp>=15&&hcp<=17);
  assert.ok(Math.min(...Object.values(q.hand).map(h=>h.length))>=2);
  const suit=history[2].call==='2S'?'C':'D';
  const superaccept=hcp===17&&len(suit)>=3&&/[AKQ]/.test(q.hand[suit]);
  assert.equal(q.answer,superaccept?'3'+suit:suit==='C'?'2NT':'3C');
 }else{
  assert.equal(history[0].seat,'N');assert.equal(history.length,6);
  const suit=history[2].call==='2S'?'C':'D',reply=history[4].call;
  assert.ok(len(suit)>=6);
  if(q.objective==='weak-pass-superaccept'){
   assert.ok(hcp<6);assert.equal(reply,'3'+suit);assert.equal(q.answer,'PASS');
  }else if(q.objective==='weak-complete-transfer'){
   assert.ok(hcp<6);assert.notEqual(reply,'3'+suit);assert.equal(q.answer,'3'+suit);
  }else if(q.objective.startsWith('short-')){
   const short=q.objective==='short-hearts'?'H':'S';
   assert.equal(len(short),1);assert.ok(hcp>=12);assert.equal(q.answer,'3'+short);
  }else if(q.objective==='running-clubs-game'){
   assert.equal(reply,'3C');assert.equal(q.answer,'3NT');
   assert.ok(q.hand.C.startsWith('KQJ'));assert.equal(len('C'),6);
  }else{
   assert.equal(q.objective,'natural-slam-try');assert.equal(q.answer,'4D');
   assert.ok(hcp>=17);assert.ok(Math.min(...Object.values(q.hand).map(h=>h.length))>=2);
  }
 }
}
assert.equal(new Set(qs.filter(q=>q.role==='response').map(q=>q.situation)).size,1);
const html=await readFile('site/el/minor-suit-transfers/practice/index.html','utf8');
assert.deepEqual(JSON.parse(html.match(/id="exercise-data">([\s\S]*?)<\/script>/)[1]),data);
for(const id of ['previous-exercise','forward-exercise','exercise-score','exercise-progress'])assert.ok(html.includes(`id="${id}"`));
assert.ok(html.includes('href="../"'));
assert.ok((await readFile('site/el/minor-suit-transfers/index.html','utf8')).includes('href="practice/"'));
console.log('Verified 20 unique minor-transfer hands, exact HCP/shape, 8 applications/2 contrasts, four opener replies, signoffs, shortage bids, 3NT and natural slam try, full legal auctions, neutral prompts and embedded data.');
