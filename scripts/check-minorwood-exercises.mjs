import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {legalCalls,handCards,auctionRows,contractRank} from '../site/assets/convention-exercises.js';
const points=h=>handCards(h).reduce((s,c)=>s+({A:4,K:3,Q:2,J:1}[c.rank]||0),0);
const keys=(h,t)=>Object.values(h).filter(s=>s.includes('A')).length+Number(h[t].includes('K'));
const call=n=>`${Math.floor(n/5)+1}${['C','D','H','S','NT'][n%5]}`;
const reply=(v,t,n,q)=>call(contractRank('4'+t)+(n===2||n===5?q?4:3:(n===1||n===4)===(v==='1430')?1:2));
const queenAsk=r=>{let n=contractRank(r)+1;if(n%5===4)n++;return call(n);};
const kingReply=(h,t,ask)=>{
 const kings='SHDC'.split('').filter(s=>s!==t&&h[s].includes('K'));
 const specific=Array.from({length:35},(_,i)=>call(i)).find(c=>contractRank(c)>contractRank(ask)&&contractRank(c)<contractRank('6'+t)&&kings.includes(c.slice(1)));
 return specific||(!kings.length&&contractRank(ask)<contractRank('4NT')?'4NT':'6'+t);
};
const stopper=s=>'A'===s[0]||(s.includes('K')&&s.length>=2)||(s.includes('Q')&&s.length>=3)||(s.includes('J')&&s.length>=4);
const sorted=h=>Object.values(h).map(s=>s.length).sort().join('');
const witness=JSON.parse(await readFile('content/exercises/validation/minorwood-auctions.json','utf8')).hands;
const handKey=h=>'SHDC'.split('').map(s=>h[s]).join('/');
const existing=new Set();
for(const file of await readdir('content/exercises')){
 if(!file.endsWith('.json')||file.startsWith('minorwood-'))continue;
 for(const q of JSON.parse(await readFile('content/exercises/'+file,'utf8')).questions)existing.add(handKey(q.hand));
}
const lessonSource=await readFile('content/el/minorwood.md','utf8');
for(const m of lessonSource.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g))existing.add(m.slice(1).join('/'));
const sets=[];
for(const v of ['1430','0314']){
 const d=JSON.parse(await readFile(`content/exercises/minorwood-${v}.el.json`,'utf8'));sets.push(d);
 assert.equal(d.questions.length,26);
 assert.equal(new Set(d.questions.map(q=>q.id)).size,26);
 assert.equal(new Set(d.questions.map(q=>handKey(q.hand))).size,26);
 assert.equal(d.questions.filter(q=>q.role==='overcall').length,10);
 assert.equal(d.questions.filter(q=>q.role==='response').length,16);
 for(const q of d.questions){
  const h=q.hand,n=witness[q.id].north,t=q.trump;
  for(const hand of [h,n]){
   assert.equal(handCards(hand).length,13,q.id);
   assert.equal(new Set(handCards(hand).map(c=>c.suit+c.rank)).size,13,q.id);
   for(const suit of Object.values(hand))assert.equal(suit,[...suit].sort((a,b)=>'AKQJT98765432'.indexOf(a)-'AKQJT98765432'.indexOf(b)).join(''));
  }
  assert.ok(!existing.has(handKey(h)),q.id+': original');
  for(const s of 'SHDC')assert.equal(new Set(h[s]+n[s]).size,h[s].length+n[s].length,q.id+': no overlap');
  assert.equal(points(h),q.hcp);assert.equal(keys(h,t),q.keys);assert.equal(h[t].includes('Q'),q.queen);
  assert.ok(h[t].length>=5);assert.ok(h.S.length<4&&h.H.length<4);assert.ok(points(h)>=13);
  assert.ok(n[t].length>=3);
  if(q.stage!=='high-count'){assert.ok(['2335','2344','3334'].includes(sorted(n)));assert.ok(t==='C'?n.C.length>=n.D.length:n.D.length>n.C.length);}
  const bidHistory=[];let next='N';
  for(const a of q.auction){assert.equal(a.seat,next,q.id+': turn');assert.ok(legalCalls(bidHistory,next).includes(a.call),q.id+': legal');bidHistory.push(a);next='NESW'[('NESW'.indexOf(next)+1)%4];}
  assert.equal(next,'S');assert.ok(legalCalls(bidHistory).includes(q.answer));
  assert.ok(q.auction.filter(a=>'EW'.includes(a.seat)).every(a=>a.call==='PASS'));
  assert.deepEqual(auctionRows(q.auction).flat().filter(a=>a&&a.call!=='?'),q.auction);
  const bids=q.auction.filter(a=>a.call!=='PASS');
  const ask=bids.findIndex(a=>a.call==='4'+t);assert.ok(ask>=3,q.id+': fit and game force before ask');
  assert.equal(bids[1].call,'2'+t);
  if(q.stage==='high-count'){
   assert.equal(bids[0].call,t==='C'?'1D':'1H');
   assert.equal(q.auctionNotes.length,2);
   assert.equal(q.auctionNotes[0].title,'2/1 forcing για μανς');
   assert.equal(q.auctionNotes[0].index,2);assert.equal(q.auctionNotes[1].index,6);
  }else{
   assert.equal(bids[0].call,'1'+t);assert.equal(bids[ask-1].call,'3NT');
   assert.equal(q.auctionNotes.length,1);
   assert.equal(q.auctionNotes[0].href,'../inverted-minors/');
  }
  assert.equal(q.auction[q.auctionNotes[0].index].call,'2'+t);
  if(q.stage==='initial'||q.stage==='queen-reply'){
   assert.deepEqual(bids.slice(0,4).map(b=>b.call),['1'+t,'2'+t,'2NT','3NT']);
   assert.equal(points(n),14);assert.ok(stopper(n.S)&&stopper(n.H),q.id+': 2NT major stoppers');
   if(q.stage==='initial')assert.equal(q.answer,reply(v,t,q.keys,q.queen));
   else{
    assert.equal(bids[ask+1].call,reply(v,t,q.keys,q.queen));
    assert.equal(bids[ask+2].call,queenAsk(bids[ask+1].call));
    assert.ok(!n[t].includes('Q'));assert.ok(keys(h,t)+keys(n,t)>=4);
    assert.equal(q.answer,q.queen?kingReply(h,t,bids[ask+2].call):'5'+t);
   }
  }else if(q.stage==='high-count'){
   const opener=t==='C'?'D':'H';
   assert.deepEqual(bids.slice(0,4).map(b=>b.call),['1'+opener,'2'+t,'3'+t,'3'+opener]);
   assert.equal(points(n),14);assert.ok(n[opener].length>=5);assert.ok(n[t].length>=3);
   assert.ok(h[opener].includes('A'),'responder control is the ace');
   assert.ok(!q.auction.some(a=>a.call==='2NT'||a.call==='3NT'),'slam hand must not rebid 3NT');
   if(t==='D')assert.ok(h.H.length===2&&n.H.length===5,'no eight-card major fit bypassed');
   assert.equal(q.auction[4].seat,'N');assert.equal(q.auction[4].call,'3'+t,'fit precedes cue and Minorwood');
   assert.equal(q.auction[6].seat,'S');assert.equal(q.auction[6].call,'3'+opener);
   assert.equal(q.auctionNotes[1].call,'3'+opener);
   assert.equal(bids[ask+1].call,reply(v,t,q.keys,q.queen));
   assert.equal(bids.at(-1).call,'5'+t);assert.equal(bids.at(-1).seat,'N');
   assert.ok([3,4].includes(q.keys)&&q.queen&&h[t].length===6&&points(h)>=19);
   assert.equal(q.keys+keys(n,t),5);assert.equal(q.answer,'6'+t);
   // The lower meaning is possible from North's information; South has not shown 18–19.
   const low=q.keys===4?1:0;const unseenKeys=5-keys(n,t)-low;
   assert.ok(40-points(n)-(unseenKeys*4-1)>=13,'lower meaning not excluded by strength');
  }else{
   assert.deepEqual(bids.slice(0,3).map(b=>b.call),['1'+t,'2'+t,'3NT']);
   assert.ok(points(n)>=18&&points(n)<=19);
   assert.ok('SHDC'.split('').filter(s=>s!==t).every(s=>stopper(n[s])),q.id+': NT stoppers');
   assert.equal(bids[ask+1].call,reply(v,t,keys(n,t),n[t].includes('Q')));
   if(q.stage==='grand'){
    assert.equal(points(h),22);assert.equal(points(n),18);assert.equal(points(h)+points(n),40);
    assert.equal(q.keys+keys(n,t),5);assert.equal(q.queen,true);assert.equal(h[t],'AKQJT');
    const winners='SHDC'.split('').map(s=>{const held=h[s]+n[s];let top=0;for(const r of 'AKQJT98765432'){if(!held.includes(r))break;top++;}return top;});
    assert.ok(winners.reduce((a,b)=>a+b)>=13);assert.equal(q.answer,'7'+t);
   }else if(q.stage==='queen-ask'){
    assert.equal(q.keys,4);assert.equal(keys(n,t),1);assert.equal(q.queen,false);
    assert.equal(q.answer,queenAsk(bids[ask+1].call));
   }else{
    assert.equal(q.stage,'signoff');assert.equal(q.keys+keys(n,t),3);assert.equal(q.answer,'5'+t);
   }
  }
  assert.ok(q.explanation.includes('φιτ'));
  assert.ok(!/κλειδ/.test(q.explanation));assert.ok(!/φιτ|σπαθ|καρ/.test(q.situation));
 }
 assert.deepEqual([...new Set(d.questions.filter(q=>q.stage==='initial').map(q=>q.keys))].sort(),[0,1,2,3,4]);
 for(const t of ['C','D'])assert.equal(d.questions.filter(q=>q.trump===t).length,13);
 const html=await readFile(`site/${d.route}index.html`,'utf8');
 assert.deepEqual(JSON.parse(html.match(/id="exercise-data">([\s\S]*?)<\/script>/)[1]),d);
 assert.ok(html.includes('href="'+d.lessonHref+'"'));assert.ok(html.includes('content="noindex"'));
}
assert.deepEqual(sets[0].questions.map(q=>q.hand),sets[1].questions.map(q=>q.hand));
assert.ok(sets[0].questions.some((q,i)=>q.answer!==sets[1].questions[i].answer));
const lesson=await readFile('site/el/minorwood/index.html','utf8');
for(const v of ['1430','0314'])assert.ok(lesson.includes(`href="../minorwood-${v}-practice/"`));
assert.ok(lesson.includes('Minorwood: ερώτηση άσων στα μινέρ με 4♣ ή 4♦, απαντήσεις 1430 και 0314 και ερώτηση ντάμας ατού. Θεωρία, παραδείγματα και διαδραστικές ασκήσεις.'));
console.log('Verified 52 Minorwood exercises: 26 unique shared South hands and compatible North witnesses, full legal auctions, 4NT/6m queen-only replies, two grands with 13 top tricks, 3/4 high-count continuations, metadata and embedded data.');
