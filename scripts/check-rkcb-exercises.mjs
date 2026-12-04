import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {legalCalls,handCards} from '../site/assets/convention-exercises.js';
const ranks='AKQJT98765432',calls=['5C','5D','5H','5S','5NT','6C','6D','6H','6S'];
const keyCount=(h,t)=>Object.values(h).filter(v=>v.includes('A')).length+Number(h[t].includes('K'));
const initial=(v,n,q)=>n===2||n===5?(q?'5S':'5H'):((n===1||n===4)===(v==='1430')?'5C':'5D');
const enquiry=(reply,t)=>calls.find(c=>calls.indexOf(c)>calls.indexOf(reply)&&c.slice(1)!==t&&c.slice(1)!=='NT');
const lessonSource=await readFile('content/el/roman-key-card-blackwood.md','utf8');
const lessonHands=[...lessonSource.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)].map(m=>m.slice(1).join('/'));
const otherHands=new Set(lessonHands);
for(const file of await readdir('content/exercises')){
 if(!file.endsWith('.json')||file.startsWith('roman-key-card-blackwood-'))continue;
 const data=JSON.parse(await readFile('content/exercises/'+file,'utf8'));
 for(const q of data.questions)otherHands.add('SHDC'.split('').map(s=>q.hand[s]).join('/'));
}
const sets=[];
for(const v of ['1430','0314']){
 const data=JSON.parse(await readFile(`content/exercises/roman-key-card-blackwood-${v}.el.json`,'utf8'));sets.push(data);
 assert.equal(data.questions.length,20);assert.equal(new Set(data.questions.map(q=>q.id)).size,20);
 assert.equal(new Set(data.questions.map(q=>JSON.stringify(q.hand))).size,20);
 for(const role of ['overcall','response'])assert.equal(data.questions.filter(q=>q.role===role).length,10);
 for(const q of data.questions){
  const cards=handCards(q.hand);assert.equal(cards.length,13,q.id);assert.equal(new Set(cards.map(c=>c.suit+c.rank)).size,13,q.id);
  assert.ok(!otherHands.has('SHDC'.split('').map(s=>q.hand[s]).join('/')),q.id+': original hand');
  for(const s of Object.values(q.hand))assert.equal(s,[...s].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b)).join(''),q.id);
  assert.equal(keyCount(q.hand,q.trump),q.keys,q.id);assert.equal(q.hand[q.trump].includes('Q'),q.queen,q.id);
  const history=[];let next=q.auction[0].seat;
  for(const a of q.auction){assert.equal(a.seat,next,q.id);assert.ok(legalCalls(history,next).includes(a.call),q.id);history.push(a);next='NESW'[('NESW'.indexOf(next)+1)%4];}
  assert.equal(next,'S');assert.ok(legalCalls(history,'S').includes(q.answer),q.id);
  assert.ok(q.auction.filter(a=>'EW'.includes(a.seat)).every(a=>a.call==='PASS'));
  const bids=q.auction.filter(a=>a.call!=='PASS').map(a=>a.call);assert.equal(bids[0],'4NT');
  if(q.stage==='initial')assert.equal(q.answer,initial(v,q.keys,q.queen),q.id);
  else if(q.stage==='queen-ask'){assert.equal(bids[1],initial(v,1,false));assert.equal(q.keys,4);assert.equal(q.answer,enquiry(bids[1],q.trump),q.id);}
  else if(q.stage==='signoff'){assert.equal(q.keys,2);assert.equal(bids[1],initial(v,1,false));assert.equal(q.answer,'5'+q.trump);}
  else{
   assert.equal(bids[1],initial(v,q.keys,q.queen));assert.equal(bids[2],enquiry(bids[1],q.trump));
   let expected;
   if(!q.queen)expected=calls.find(c=>calls.indexOf(c)>calls.indexOf(bids[2])&&c.slice(1)===q.trump);
   else expected=calls.find(c=>calls.indexOf(c)>calls.indexOf(bids[2])&&calls.indexOf(c)<calls.indexOf('6'+q.trump)&&c.slice(1)!==q.trump&&q.hand[c.slice(1)]?.includes('K')) || (q.trump==='H'&&bids[2]==='5S'?'5NT':'6'+q.trump);
   assert.equal(q.answer,expected,q.id);
  }
  assert.ok(!/κλειδ/.test(q.situation+q.explanation));assert.equal(q.vulnerability,'None');assert.ok(!q.ntRange);
 }
 const html=await readFile(`site/${data.route}index.html`,'utf8');assert.deepEqual(JSON.parse(html.match(/id="exercise-data">([\s\S]*?)<\/script>/)[1]),data);
 assert.ok(html.includes('href="'+data.lessonHref+'"'));
}
assert.deepEqual(sets[0].questions.map(q=>q.hand),sets[1].questions.map(q=>q.hand));
assert.ok(sets[0].questions.some((q,i)=>q.answer!==sets[1].questions[i].answer));
const runtime=await readFile('site/assets/rkcb.js','utf8');
for(const requested of ['','1430','0314','invalid']){
 const controls=['1430','0314'].map(value=>({value,checked:false,addEventListener(){}}));
 const details={dataset:{}};const announcement={};const variants=['1430','0314'].map(rkcbVariant=>({dataset:{rkcbVariant}}));
 const document={querySelectorAll:s=>s.startsWith('input')?controls:s==='[data-rkcb-variant]'?variants:[],getElementById:id=>id==='rkcb-details'?details:announcement};
 runInNewContext(runtime,{document,URLSearchParams,window:{location:{search:'?variant='+requested},addEventListener(){}}});
 const valid=['1430','0314'].includes(requested);assert.equal(details.hidden,!valid);assert.equal(controls.filter(c=>c.checked).length,Number(valid));
 if(valid){assert.equal(details.dataset.rkcbSelected,requested);assert.equal(variants.find(e=>!e.hidden).dataset.rkcbVariant,requested);}
}
console.log('Verified RKCB exercises: 20 original hands per version, exact key/queen counts, independent reply/queen-ask/side-king/signoff rules, legal auctions, identical hands across variants, rendered data, same-version lesson return and valid/invalid initial selection.');
