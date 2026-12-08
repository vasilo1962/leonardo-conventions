import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source = await readFile('content/el/minorwood.md','utf8');
const html = await readFile('site/el/minorwood/index.html','utf8');
const {examples} = JSON.parse(await readFile('content/minorwood-validation.json','utf8'));
const hcp = hand => [...hand.join('')].reduce((sum,r)=>sum+({A:4,K:3,Q:2,J:1}[r]||0),0);
const keys = (hand,trump) => hand.filter(s=>s.includes('A')).length+Number(hand['SHDC'.indexOf(trump)].includes('K'));
const hands = [...source.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)].map(m=>m.slice(1));
assert.equal(hands.length,8);
assert.equal(new Set(hands.map(h=>h.join('/'))).size,8);
const sections = source.split(/^### \d+\. /m).slice(1);
assert.equal(sections.length,8);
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
for(const [i,e] of examples.entries()){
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
assert.ok(!html.includes('{{'));
assert.equal((source.match(/^## /gm)||[]).length,6);
assert.equal((html.match(/class="hand"/g)||[]).length,8);
assert.equal((html.match(/class="example-row"/g)||[]).length,8);
assert.ok(!html.includes('Δεν κρατάμε κανέναν πραγματικό άσο'));
assert.ok(!html.includes('Οι υπόλοιποι ρηγάδες δεν μετρούν στην απάντηση'));
assert.ok(!html.includes('href="practice/"'));
assert.ok(!/type="radio"[^>]*checked/.test(html));
assert.ok(!/<thead[^>]+>|<thead>\s*<span/.test(html),'native header must not receive th-only markup');
assert.equal((html.match(/class="auction-note-marker"/g)||[]).length,13);
assert.equal((html.match(/<aside class="convention-notes auction-notes"/g)||[]).length,8);
assert.ok((html.match(/href="\.\.\/inverted-minors\/"/g)||[]).length>=8);
// Exercise the real unchanged selector runtime with the new generated variants.
const node=()=>({hidden:true,dataset:{},attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(k,v){this.events[k]=v}});
const controls=['1430','0314'].map(value=>({...node(),value,checked:false}));
const variants=[...html.matchAll(/data-rkcb-variant="(1430|0314)"/g)].map(m=>({...node(),dataset:{rkcbVariant:m[1]}}));
const details=node(),status={textContent:''},links=['#examples','#responses','#attention'].map(href=>({...node(),getAttribute(){return href}}));
runInNewContext(await readFile('site/assets/rkcb.js','utf8'),{URLSearchParams,window:{location:{search:''},addEventListener(){}},document:{getElementById(id){return id==='rkcb-details'?details:status},querySelectorAll(q){return q==='input[name="rkcb-variant"]'?controls:q==='[data-rkcb-variant]'?variants:links}}});
assert.ok(details.hidden&&variants.every(v=>v.hidden));
for(const value of ['1430','0314','1430']){for(const c of controls)c.checked=c.value===value;controls.find(c=>c.checked).events.change();assert.equal(details.hidden,false);assert.ok(variants.every(v=>v.hidden===(v.dataset.rkcbVariant!==value)));}
console.log('Verified Minorwood: 8 unique South hands, HCP/keycards/queens, 8 compatible North hands, balanced 18–19 with stoppers, Inverted Minors, 16 legal auctions and correct replies/queen asks/kings/signoff, native table headers, annotations and no initial variant selection.');
