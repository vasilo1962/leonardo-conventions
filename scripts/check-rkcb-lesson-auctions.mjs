import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {legalCalls,handCards} from '../site/assets/convention-exercises.js';
const source=await readFile('content/el/roman-key-card-blackwood.md','utf8');
const sections=source.split(/^### /m).filter(s=>/♠ [AKQJT2-9]+  \n/.test(s));
assert.equal(sections.length,8);
const norths=[
 ['AQT965','A','A','AT865'],['AKT965','A','AK','K865'],
 ['AQT965','K','AK','A865'],['KJT965','KQ2','AK','A8'],
 ['KT965','AK2','A6','AK8'],['AKT965','K2','A6','AK8'],
 ['AKT9','AQ4','7','AKJ63'],['A','KT965','KQ4','KQJ8']
].map(h=>Object.fromEntries('SHDC'.split('').map((s,i)=>[s,h[i]])));
const configs={
 '0314':{one:'5D',zero:'5C',queenAsk:'5H',sideKing:'6H',heartFirst:'5C',heartAsk:'5D',heartReply:'5S'},
 '1430':{one:'5C',zero:'5D',queenAsk:'5D',sideKing:'5H',heartFirst:'5D',heartAsk:'5S',heartReply:'5NT'}
};
const toCall=s=>s.replaceAll('*','').trim().replace(/\{\{(\w+)\}\}/g,(_,key)=>{throw Error('Unresolved '+key);}).replaceAll('ΝΤ','NT').replaceAll('♣','C').replaceAll('♦','D').replaceAll('♥','H').replaceAll('♠','S').replaceAll('Πάσο','PASS');
const keys=(h,t)=>Object.values(h).filter(v=>v.includes('A')).length+Number(h[t].includes('K'));
const hcp=h=>handCards(h).reduce((sum,c)=>sum+({A:4,K:3,Q:2,J:1}[c.rank]||0),0);
const rows=[];
for(const [i,s] of sections.entries()){
 const m=s.match(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/);
 const south=Object.fromEntries('SHDC'.split('').map((s,i)=>[s,m[i+1]]));const north=norths[i],trump=i===7?'H':'S';
 assert.equal(handCards(north).length,13);
 for(const suit of 'SHDC')assert.equal(new Set(north[suit]+south[suit]).size,north[suit].length+south[suit].length);
 assert.ok(hcp(north)>=12&&hcp(north)<=21);
 if(i===6){assert.ok(north.C.length>=3&&north.S.length>=4&&north.D.length<=1&&hcp(north)>=18);assert.ok(south.S.length>=4&&hcp(south)>=6&&south.H.includes('K'));}
 else {assert.ok(north[trump].length>=5);assert.ok(south[trump].length>=4);}
 if([3,7].includes(i))assert.ok(hcp(south)>=13);
 else if([0,1].includes(i))assert.ok(hcp(south)>=6&&hcp(south)<=9);
 else if(i!==6)assert.ok(hcp(south)>=10&&hcp(south)<=12);
 for(const [v,config] of Object.entries(configs)){
  const resolved=s.replace(/\{\{(\w+)\}\}/g,(token,key)=>config[key]||token);
  const table=resolved.match(/\| Δύση \| Βορράς \| Ανατολή \| Νότος \(εμείς\) \|\n\| --- \| --- \| --- \| --- \|\n((?:\|[^\n]+\n)+)/);
  assert.ok(table,'Full auction '+i);
  const auction=[];
  for(const row of table[1].trim().split('\n')){
   const cells=row.split('|').slice(1,-1);
   for(let j=0;j<4;j++){const c=cells[j].replaceAll('*','').trim();if(c==='—')continue;auction.push({seat:'WNES'[j],call:toCall(c)});}
  }
  assert.equal(auction[0].call,i===6?'1C':'1'+trump);
  let next='N';const history=[];
  for(const a of auction){assert.equal(a.seat,next);assert.ok(legalCalls(history,next).includes(a.call),`${v}/${i}: ${a.call}`);history.push(a);next='NESW'[('NESW'.indexOf(next)+1)%4];}
  const bids=auction.filter(a=>a.call!=='PASS').map(a=>a.call),ace=bids.indexOf('4NT');assert.ok(ace>=2);
  assert.ok(keys(north,trump)+keys(south,trump)<=5);
  if(i>=4){assert.ok(!north[trump].includes('Q'));assert.ok(keys(north,trump)+keys(south,trump)>=4);}
  const expected=[config.one,config.zero,'5H','5S','5S','6S',config.sideKing,config.heartReply][i];
  assert.equal(bids.at(-1),expected);
  if([3,7].includes(i)){assert.equal(bids[1],'2NT');assert.ok(!bids.slice(0,ace).some(b=>b==='2'+trump||b==='3'+trump||b==='4'+trump));assert.ok(s.includes('Jacoby')&&s.includes('φιτ'));}
  if(i===6){assert.deepEqual(bids.slice(0,ace),['1C','1S','4D','4H']);assert.ok(s.includes('Splinter')&&s.includes('φιτ'));}
  rows.push({version:v,example:i+1,calls:auction.length});
 }
}
console.log('Verified 8 full lesson auctions in both variants: legal opening-to-reply sequences, plausible prior bids and 26 disjoint cards per example, implied fits after Jacoby/Splinter, exact variant replies.');
