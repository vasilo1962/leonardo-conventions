import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {legalCalls,handCards,auctionRows} from '../site/assets/convention-exercises.js';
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
const witnesses=JSON.parse(await readFile('content/exercises/validation/rkcb-auctions.json','utf8')).hands;
const points=h=>handCards(h).reduce((sum,c)=>sum+({A:4,K:3,Q:2,J:1}[c.rank]||0),0);
for(const v of ['1430','0314']){
 const data=JSON.parse(await readFile(`content/exercises/roman-key-card-blackwood-${v}.el.json`,'utf8'));sets.push(data);
 assert.equal(data.questions.length,22);assert.equal(new Set(data.questions.map(q=>q.id)).size,22);
 assert.equal(new Set(data.questions.map(q=>JSON.stringify(q.hand))).size,22);
 for(const role of ['overcall','response'])assert.equal(data.questions.filter(q=>q.role===role).length,role==='overcall'?10:12);
 for(const q of data.questions){
  const cards=handCards(q.hand);assert.equal(cards.length,13,q.id);assert.equal(new Set(cards.map(c=>c.suit+c.rank)).size,13,q.id);
  assert.ok(!otherHands.has('SHDC'.split('').map(s=>q.hand[s]).join('/')),q.id+': original hand');
  for(const s of Object.values(q.hand))assert.equal(s,[...s].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b)).join(''),q.id);
  assert.equal(keyCount(q.hand,q.trump),q.keys,q.id);assert.equal(q.hand[q.trump].includes('Q'),q.queen,q.id);
  const history=[];let next=q.auction[0].seat;
  for(const a of q.auction){assert.equal(a.seat,next,q.id);assert.ok(legalCalls(history,next).includes(a.call),q.id);history.push(a);next='NESW'[('NESW'.indexOf(next)+1)%4];}
  assert.equal(next,'S');assert.ok(legalCalls(history,'S').includes(q.answer),q.id);
  assert.ok(q.auction.filter(a=>'EW'.includes(a.seat)).every(a=>a.call==='PASS'));
  // The target suit must follow from a full, plausible auction, without the
  // question text supplying a fit which the bidding never showed.
  const allBids=q.auction.filter(a=>a.call!=='PASS');
  const aceIndex=allBids.findIndex(a=>a.call==='4NT');
  assert.ok(aceIndex>=2,q.id+': prior auction');
  const before=allBids.slice(0,aceIndex),names=before.map(a=>a.call);
  const north=witnesses[q.id].north,hands={N:north,S:q.hand};
  assert.equal(handCards(north).length,13);
  for(const s of 'SHDC'){
    assert.equal(new Set(north[s]+q.hand[s]).size,north[s].length+q.hand[s].length,q.id+': disjoint hands');
    assert.equal(north[s],[...north[s]].sort((a,b)=>ranks.indexOf(a)-ranks.indexOf(b)).join(''));
  }
  const opener=hands[before[0].seat],responder=hands[before[1].seat];
  assert.ok(points(opener)>=12&&points(opener)<=21,q.id+': credible one-level opening');
  let inferredTrump;
  if(names[0]==='1C'){
    assert.deepEqual(names,['1C','1H','3S','4C']);inferredTrump='H';
    assert.ok(opener.C.length>=3&&opener.H.length>=4&&opener.S.length<=1&&points(opener)>=18);
    assert.ok(responder.H.length>=4&&points(responder)>=6&&responder.C.includes('A'));
  }else{
    inferredTrump=names[0].slice(1);assert.ok(opener[inferredTrump].length>=5);
    assert.ok(responder[inferredTrump].length>=4);
    if(names[1]==='2NT'){
      assert.ok(points(responder)>=13,q.id+': game-forcing Jacoby values');
      if(names.length>2){
        if(q.stage==='after-stop'){
          assert.deepEqual(names.slice(2),['3D','4C']);assert.ok(opener.D.length<=1);
        }else{
          assert.deepEqual(names.slice(2),['3'+inferredTrump,'4C']);
          assert.ok(points(opener)>=18&&Object.values(opener).every(s=>s.length>=2));
        }
        assert.ok(/[AK]/.test(responder.C));
      }
    }else if(names[1]==='4C'){
      assert.ok(responder.C.length<=1&&points(responder)>=13,q.id+': responder Splinter');
    }else if(names[1]==='3C'){assert.ok(points(responder)>=7&&points(responder)<=9);}
    else {assert.equal(names[1],'3D');assert.ok(points(responder)>=10&&points(responder)<=12);}
    assert.notEqual(names[1],'3'+inferredTrump,'No natural jump raise conflicting with Bergen');
  }
  assert.equal(q.trump,inferredTrump,q.id+': trump inferred from bidding');
  assert.ok(!/φιτ|πίκες|κούπες/.test(q.situation),q.id+': neutral prompt');
  assert.ok(q.explanation.includes('φιτ')&&q.explanation.includes('ρήγα'),q.id+': explain fit and fifth ace');
  assert.deepEqual(auctionRows(q.auction).flat().filter(a=>a&&a.call!=='?'),q.auction,q.id+': render every preceding call');
  const bids=allBids.slice(aceIndex).map(a=>a.call);assert.equal(bids[0],'4NT');
  assert.ok(keyCount(north,q.trump)+q.keys<=5);
  if(q.stage==='initial')assert.equal(q.answer,initial(v,q.keys,q.queen),q.id);
  else if(q.stage==='queen-ask'){assert.equal(bids[1],initial(v,1,false));assert.equal(q.keys,4);assert.equal(q.answer,enquiry(bids[1],q.trump),q.id);}
  else if(q.stage==='signoff'){assert.equal(q.keys,2);assert.equal(bids[1],initial(v,1,false));assert.equal(q.answer,'5'+q.trump);}
  else if(q.stage==='after-stop'){
   assert.deepEqual(bids,['4NT',initial(v,q.keys,q.queen),'5S']);
   assert.equal(q.answer,q.keys===4&&q.queen?'6S':'PASS');
   assert.ok(q.explanation.includes('όχι ερώτηση ντάμας'));
  }else{
   assert.ok(!north[q.trump].includes('Q'),q.id+': questioner does not own queen');
   assert.ok(keyCount(north,q.trump)+q.keys>=4,q.id+': sensible queen enquiry');
   assert.equal(bids[1],initial(v,q.keys,q.queen));assert.equal(bids[2],enquiry(bids[1],q.trump));
   let expected;
   if(!q.queen)expected=calls.find(c=>calls.indexOf(c)>calls.indexOf(bids[2])&&c.slice(1)===q.trump);
   else expected=calls.find(c=>calls.indexOf(c)>calls.indexOf(bids[2])&&calls.indexOf(c)<calls.indexOf('6'+q.trump)&&c.slice(1)!==q.trump&&q.hand[c.slice(1)]?.includes('K')) || (q.trump==='H'&&bids[2]==='5S'?'5NT':'6'+q.trump);
   assert.equal(q.answer,expected,q.id);
  }
  assert.ok(!/κλειδ/.test(q.situation+q.explanation));assert.equal(q.vulnerability,'None');assert.ok(!q.ntRange);
 }
 const firstGroup=data.questions.filter(q=>q.stage==='initial');
 assert.ok(firstGroup.filter(q=>q.fitSource==='jacoby').length>=2);
 assert.ok(firstGroup.filter(q=>q.fitSource==='responder-splinter').length>=2);
 assert.equal(data.questions.filter(q=>q.fitSource==='opener-splinter').length,2);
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
console.log('Verified RKCB exercises: 22 original hands per version, Bergen-compatible prior bids, four-keycard continuation versus one-keycard pass, exact key/queen counts, independent reply/queen-ask/side-king/signoff rules, legal auctions, identical hands across variants, rendered data, same-version lesson return and valid/invalid initial selection.');
