import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source = await readFile('content/el/minorwood.md','utf8');
const html = await readFile('site/el/minorwood/index.html','utf8');
const {examples} = JSON.parse(await readFile('content/minorwood-validation.json','utf8'));
const hcp = hand => [...hand.join('')].reduce((sum,r)=>sum+({A:4,K:3,Q:2,J:1}[r]||0),0);
const keys = (hand,trump) => hand.filter(s=>s.includes('A')).length+Number(hand['SHDC'.indexOf(trump)].includes('K'));
const hands = [...source.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)].map(m=>m.slice(1));
assert.equal(hands.length,13);
assert.equal(new Set(hands.map(h=>h.join('/'))).size,13);
const sections = source.split(/^### \d+\. /m).slice(1);
assert.equal(sections.length,13);
const bidLabel = c => c[0]+({C:'♣',D:'♦',H:'♥',S:'♠',NT:'ΝΤ'}[c.slice(1)]||'');
const number = bid => (+bid[0]-1)*5+['C','D','H','S','NT'].indexOf(bid.slice(1));
const codes = text => text.replace(/<[^>]*>/g,'').replaceAll('**','').trim().replaceAll('ΝΤ','NT').replaceAll('♣','C').replaceAll('♦','D').replaceAll('♥','H').replaceAll('♠','S');
const step = (trump,count,queen,version) => {
 let offset;
 if(count===1||count===4) offset=version==='1430'?1:2;
 else if(count===0||count===3) offset=version==='1430'?2:1;
 else offset=queen?4:3;
 const n=number('4'+trump)+offset;
 return (Math.floor(n/5)+1)+['C','D','H','S','NT'][n%5];
};
const queenAsk = reply => {
 let n=number(reply)+1;
 if(n%5===4)n++;
 return (Math.floor(n/5)+1)+['C','D','H','S','NT'][n%5];
};
for(const [i,e] of examples.slice(0,8).entries()){
 assert.deepEqual(hands[i],e.south);
 const t='SHDC'.indexOf(e.trump);
 for(const hand of [e.south,e.north]){
  assert.equal(hand.join('').length,13,`example ${e.id}: length`);
  for(const suit of hand)assert.equal(new Set(suit).size,suit.length);
 }
 for(let s=0;s<4;s++)for(const r of e.south[s])assert.ok(!e.north[s].includes(r),`example ${e.id}: overlapping ${r}`);
 assert.equal(hcp(e.south),e.hcp);
 assert.equal(keys(e.south,e.trump),e.keys);
 assert.equal(e.south[t].includes('Q'),e.queen);
 const southOpens=![5,8].includes(e.id);
 const opener=southOpens?e.south:e.north;
 const responder=southOpens?e.north:e.south;
 assert.ok(hcp(opener)>=18&&hcp(opener)<=19,`example ${e.id}: 3NT range`);
 assert.ok([opener[0].length,opener[1].length].every(n=>n<4),`example ${e.id}: no bypassed major`);
 assert.ok([responder[0].length,responder[1].length].every(n=>n<4),`example ${e.id}: no bypassed major`);
 assert.ok(responder[t].length>=5&&hcp(responder)>=10,`example ${e.id}: inverted raise`);
 assert.ok([opener.map(s=>s.length).sort().join('')].some(s=>['2335','2344','3334'].includes(s)),`example ${e.id}: balanced`);
 assert.ok(e.trump==='C'?opener[3].length>=opener[2].length:opener[2].length>opener[3].length);
 for(const suit of opener)assert.ok(suit.includes('A')||(suit.includes('K')&&suit.length>=2)||(suit.includes('Q')&&suit.length>=3)||(suit.includes('J')&&suit.length>=4),`example ${e.id}: NT stopper`);
 for(const version of ['1430','0314']){
  const one=step('C',1,false,version),zeroD=step('D',3,false,version),queenC=queenAsk(one);
  const kingOptions=[0,1,2].filter(s=>e.south[s].includes('K')).map(s=>{
   let n=number('4'+'SHD'[s]);while(n<=number(queenC))n+=5;
   return (Math.floor(n/5)+1)+'SHD'[s];
  }).filter(c=>number(c)<number('6C')).sort((a,b)=>number(a)-number(b));
  const map={club_one:bidLabel(one),diamond_zero:bidLabel(zeroD),club_queen_after_one:bidLabel(queenC),diamond_queen_after_zero:bidLabel(queenAsk(zeroD)),club_king_after_one:bidLabel(kingOptions[0]||'6C')};
  const table=sections[i].match(/\| Δύση[^\n]*\n\|[^\n]*\n((?:\|[^\n]*\n)+)/)[1];
  const calls=table.replace(/\{\{(\w+)\}\}/g,(_,k)=>{assert.ok(k in map,k);return map[k];}).trim().split('\n').flatMap(row=>row.split('|').slice(1,-1).map(codes)).filter(c=>c!=='—');
  let highest=-1,passes=0;
  for(const call of calls){if(call==='Πάσο'){passes++;assert.ok(passes<3||call===calls.at(-1));continue;}assert.ok(number(call)>highest,`example ${e.id} ${version}: illegal ${call}`);highest=number(call);passes=0;}
  const askIndex=calls.findIndex(c=>c==='4'+e.trump);
  const answeringHand=southOpens?e.south:e.north;
  assert.equal(calls[askIndex+2],step(e.trump,keys(answeringHand,e.trump),answeringHand[t].includes('Q'),version),`example ${e.id} ${version}: keycard response`);
  if(e.id===5){assert.equal(keys(e.south,'C')+keys(e.north,'C'),5);assert.ok(!e.south[3].includes('Q'));assert.equal(calls.at(-1),queenAsk(calls[askIndex+2]));}
  if(e.id===6){assert.ok(!e.north[2].includes('Q'));assert.equal(calls.at(-1),'5D');}
  if(e.id===7){assert.equal(calls.at(-1),kingOptions[0]);assert.ok(e.south[3].includes('Q'));}
  if(e.id===8){assert.equal(keys(e.south,'D')+keys(e.north,'D'),3);assert.ok(e.south[2].includes('Q'));}
 }
}

// Verify the five additions against independent North witnesses and the actual written auctions.
for(const [i,e] of examples.entries()){
 if(i<8)continue;
 const h=e.south,n=e.north,t='SHDC'.indexOf(e.trump);
 assert.deepEqual(hands[i],h);assert.equal(h.join('').length,13);assert.equal(n.join('').length,13);
 for(let j=0;j<4;j++){assert.equal(new Set(h[j]).size,h[j].length);assert.equal(new Set(n[j]).size,n[j].length);for(const r of h[j])assert.ok(!n[j].includes(r),`example ${e.id}: overlap`);}
 assert.equal(hcp(h),e.hcp);assert.equal(keys(h,e.trump),e.keys);assert.equal(h[t].includes('Q'),e.queen);
 assert.ok(h[0].length<4&&h[1].length<4&&h[t].length>=5);
 assert.ok(n[t].length>=3);
 if(e.stage!=='high-count'){assert.ok(e.trump==='C'?n[3].length>=n[2].length:n[2].length>n[3].length);assert.ok(['2335','2344','3334'].includes(n.map(s=>s.length).sort().join('')));}
 assert.equal(hcp(n),e.stage==='grand'?18:14);
 for(const version of ['1430','0314']){
  const map={club_one:bidLabel(step('C',1,false,version)),club_zero:bidLabel(step('C',3,false,version)),diamond_one:bidLabel(step('D',1,false,version)),diamond_zero:bidLabel(step('D',3,false,version)),club_queen_after_zero:bidLabel(queenAsk(step('C',3,false,version)))};
  const table=sections[i].match(/\| Δύση[^\n]*\n\|[^\n]*\n((?:\|[^\n]*\n)+)/)[1];
  const calls=table.replace(/\{\{(\w+)\}\}/g,(_,k)=>{assert.ok(k in map,k);return map[k];}).trim().split('\n').flatMap(row=>row.split('|').slice(1,-1).map(codes)).filter(c=>c!=='—');
  let highest=-1,passes=0;for(const c of calls){if(c==='Πάσο'){passes++;assert.ok(passes<=3);}else{assert.ok(passes<3);assert.ok(number(c)>highest,`${e.id}: illegal ${c}`);highest=number(c);passes=0;}}
  const bids=calls.filter(c=>c!=='Πάσο'),ask=bids.indexOf('4'+e.trump);
  if(e.stage==='high-count'){
   const opening=e.trump==='C'?'D':'H',o='SHDC'.indexOf(opening);
   assert.deepEqual(bids.slice(0,4),['1'+opening,'2'+e.trump,'3'+e.trump,'3'+opening]);
   assert.ok(n[o].length>=5&&h[o].includes('A'));
   assert.ok(!bids.includes('2NT')&&!bids.includes('3NT'));
   if(e.trump==='D')assert.equal(h[1].length+n[1].length,7);
  }else{assert.deepEqual(bids.slice(0,2),['1'+e.trump,'2'+e.trump]);assert.equal(bids[ask-1],'3NT');}
  const answering=e.stage==='grand'?n:h;
  assert.equal(bids[ask+1],step(e.trump,keys(answering,e.trump),answering[t].includes('Q'),version));
  if(e.stage==='grand'){
   assert.equal(hcp(h)+hcp(n),40);assert.equal(keys(h,e.trump)+keys(n,e.trump),5);assert.equal(h[t],'AKQJT');
   const winners=h.map((s,j)=>{let top=0;for(const r of 'AKQJT98765432'){if(!(s+n[j]).includes(r))break;top++;}return top;});
   assert.ok(winners.reduce((a,b)=>a+b)>=13);assert.equal(bids.at(-1),'7'+e.trump);
  }else if(e.stage==='queen-no-king'){
   assert.equal(bids[ask+2],queenAsk(bids[ask+1]));assert.ok(number(bids[ask+2])<number('4NT'));assert.equal(bids.at(-1),'4NT');
   assert.ok(h.every((s,j)=>j===t||!s.includes('K'))&&e.queen);
  }else{
   assert.ok([3,4].includes(e.keys)&&e.queen);assert.equal(h[t].length,6);assert.ok(e.hcp>=19);
   assert.equal(bids.at(-2),'5'+e.trump);assert.equal(bids.at(-1),'6'+e.trump);assert.equal(keys(h,e.trump)+keys(n,e.trump),5);
  }
 }
}

assert.ok(!html.includes('{{'));
assert.equal((source.match(/^## /gm)||[]).length,6);
assert.equal((html.match(/class="hand"/g)||[]).length,13);
assert.equal((html.match(/class="example-row"/g)||[]).length,13);
assert.ok(!html.includes('Δεν κρατάμε κανέναν πραγματικό άσο'));
assert.ok(!html.includes('Οι υπόλοιποι ρηγάδες δεν μετρούν στην απάντηση'));
assert.ok(!html.includes('href="practice/"'));
assert.ok(!/type="radio"[^>]*checked/.test(html));
assert.ok(!/<thead[^>]+>|<thead>\s*<span/.test(html),'native header must not receive th-only markup');
assert.equal((html.match(/class="auction-note-marker"/g)||[]).length,27);
assert.equal((html.match(/<aside class="convention-notes auction-notes"/g)||[]).length,13);
assert.ok((html.match(/href="\.\.\/inverted-minors\/"/g)||[]).length>=11);
// Exercise the real unchanged selector runtime with the new generated variants.
const node=()=>({hidden:true,dataset:{},attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(k,v){this.events[k]=v}});
const controls=['1430','0314'].map(value=>({...node(),value,checked:false}));
const variants=[...html.matchAll(/data-rkcb-variant="(1430|0314)"/g)].map(m=>({...node(),dataset:{rkcbVariant:m[1]}}));
const details=node(),status={textContent:''},links=['#examples','#responses','#attention'].map(href=>({...node(),getAttribute(){return href}}));
runInNewContext(await readFile('site/assets/rkcb.js','utf8'),{URLSearchParams,window:{location:{search:''},addEventListener(){}},document:{getElementById(id){return id==='rkcb-details'?details:status},querySelectorAll(q){return q==='input[name="rkcb-variant"]'?controls:q==='[data-rkcb-variant]'?variants:links}}});
assert.ok(details.hidden&&variants.every(v=>v.hidden));
for(const value of ['1430','0314','1430']){for(const c of controls)c.checked=c.value===value;controls.find(c=>c.checked).events.change();assert.equal(details.hidden,false);assert.ok(variants.every(v=>v.hidden===(v.dataset.rkcbVariant!==value)));}
console.log('Verified Minorwood: 13 unique examples, 13 compatible North hands, legal auctions in both variants, queen-only 4NT, two grands with 13 top tricks, high-count 3/4 continuations, native headers and unchanged selector.');
