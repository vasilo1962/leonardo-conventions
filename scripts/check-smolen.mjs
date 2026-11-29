import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {legalCalls,handCards,auctionRows} from '../site/assets/convention-exercises.js';

const data=JSON.parse(await readFile('content/exercises/smolen.el.json','utf8'));
const qs=data.questions,points={A:4,K:3,Q:2,J:1},ranks='AKQJT98765432';
const expectedPoints=[11,12,13,11,12,13,13,12,5,12,15,17,17,15,16,15,15,17,17,16];
assert.equal(qs.length,20);
assert.equal(new Set(qs.map(q=>q.id)).size,20);
assert.equal(new Set(qs.map(q=>JSON.stringify(q.hand))).size,20);
assert.equal(qs.filter(q=>q.role==='overcall').length,10);
assert.equal(qs.filter(q=>q.role==='response').length,10);
assert.equal(qs.filter(q=>q.kind==='contrast').length,2);
for(const [index,q] of qs.entries()){
 const cards=handCards(q.hand),hcp=cards.reduce((n,c)=>n+(points[c.rank]||0),0),len=s=>q.hand[s].length;
 assert.equal(cards.length,13,q.id);
 assert.equal(new Set(cards.map(c=>c.suit+c.rank)).size,13,q.id);
 assert.equal(hcp,expectedPoints[index],q.id);
 assert.ok(q.explanation.includes(`${hcp} πόντους από ονέρ`),q.id);
 for(const v of Object.values(q.hand)) assert.equal(v,[...v].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b)).join(''),q.id);
 let next=q.auction[0].seat; const history=[];
 for(const a of q.auction){
  assert.equal(a.seat,next,q.id);
  assert.ok(legalCalls(history,next).includes(a.call),q.id);
  history.push(a); next='WNES'[('WNES'.indexOf(next)+1)%4];
 }
 assert.equal(next,'S',q.id); assert.ok(legalCalls(history,'S').includes(q.answer),q.id);
 assert.deepEqual(auctionRows(history).flat().filter(x=>x&&x.call!=='?'),history,q.id);
 assert.ok(history.filter(a=>['W','E'].includes(a.seat)).every(a=>a.call==='PASS'),q.id);
 assert.equal(q.ntRange,'15–17'); assert.equal(q.vulnerability,'None');
 if(q.role==='overcall'&&q.kind==='convention'){
  assert.deepEqual(history.map(a=>a.call),['1NT','PASS','2C','PASS','2D','PASS']);
  assert.equal(history[0].seat,'N'); assert.ok(hcp>=11&&hcp<=13);
  assert.deepEqual([len('S'),len('H')].sort(),[4,5]);
  assert.equal(q.answer,len('S')===5?'3H':'3S');
 }else if(q.role==='overcall'){
  assert.deepEqual(history.map(a=>a.call),['1NT','PASS']);
  if(q.objective==='weak-five-four'){
   assert.equal(hcp,5);assert.equal(len('S'),5);assert.equal(len('H'),4);assert.equal(q.answer,'2H');
  }else{
   assert.equal(hcp,12);assert.equal(len('H'),5);assert.equal(len('S'),2);assert.equal(q.answer,'2D');
  }
 }else{
  assert.deepEqual(history.map(a=>a.call).slice(0,6),['1NT','PASS','2C','PASS','2D','PASS']);
  assert.equal(history[0].seat,'S');assert.equal(history.length,8);
  assert.ok(hcp>=15&&hcp<=17);assert.ok(len('S')<=3&&len('H')<=3);
  assert.ok(['2,3,4,4','3,3,3,4','2,3,3,5'].includes(Object.values(q.hand).map(v=>v.length).sort().join(',')));
  assert.ok(['3H','3S'].includes(history[6].call));
  const long=history[6].call==='3H'?'S':'H';
  assert.equal(q.answer,len(long)===3?(long==='S'?'3S':'4H'):'3NT');
 }
}
const responders=qs.filter(q=>q.role==='overcall'&&q.kind==='convention');
assert.equal(responders.filter(q=>q.answer==='3H').length,4);
assert.equal(responders.filter(q=>q.answer==='3S').length,4);
const openers=qs.filter(q=>q.role==='response');
assert.deepEqual(openers.reduce((counts,q)=>(counts[q.answer]++,counts),{'3S':0,'4H':0,'3NT':0}),{'3S':3,'4H':3,'3NT':4});
assert.ok(openers.some(q=>expectedPoints[qs.indexOf(q)]===15&&q.answer==='3S'));
assert.ok(openers.some(q=>expectedPoints[qs.indexOf(q)]===15&&q.answer==='4H'));
assert.ok(openers.some(q=>expectedPoints[qs.indexOf(q)]===17&&q.answer==='3NT'));
assert.equal(new Set(openers.map(q=>q.situation)).size,1);
const html=await readFile('site/el/smolen/practice/index.html','utf8');
assert.deepEqual(JSON.parse(html.match(/id="exercise-data">([\s\S]*?)<\/script>/)[1]),data);
for(const id of ['previous-exercise','forward-exercise','exercise-score','exercise-progress']) assert.ok(html.includes(`id="${id}"`));
assert.ok(html.includes('href="../"'));
const lesson=await readFile('site/el/smolen/index.html','utf8');
assert.ok(lesson.includes('href="practice/"'));
assert.ok(lesson.includes('υπονοώντας'));
assert.ok(lesson.includes('Είναι η ίδια λογική με την αγορά <a href="../jacoby-transfer/">'));
assert.ok(lesson.includes('Smolen μετά από άνοιγμα 1ΝΤ: 5–4 στα μαζέρ, αναζήτηση φιτ 5–3 και συνέχειες του ανοίξαντος. Θεωρία, παραδείγματα και διαδραστικές ασκήσεις.'));
console.log('Verified Smolen: 20 unique original hands, 8 uses/2 contrasts, 10 opener continuations, exact points and balanced 1NT openings, full legal auctions, 4/4 major directions, minimum fit/maximum no-fit decisions, embedded data, agreed wording/metadata and lesson links.');
