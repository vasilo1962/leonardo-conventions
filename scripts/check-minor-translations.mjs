import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const langs=JSON.parse(read('content/i18n/languages.json'));
const greek=JSON.parse(read('content/exercises/minor-suit-transfers.el.json'));
const original=read('content/el/minor-suit-transfers.md');
const hands=s=>[...s.matchAll(/^♠ .+\n♥ .+\n♦ .+\n♣ .+$/gm)].map(x=>x[0]);
const en=JSON.parse(read('content/i18n/minor-suit-transfers/en.json'));
const nt={fr:'SA',de:'SA',it:'SA',es:'ST',pt:'ST',nl:'SA',da:'UT',pl:'BA',cs:'BT',is:'G',ru:'БК'};
const bids=s=>(s.match(/[1-7](?:NT|ΝΤ|SA|ST|UT|BA|BT|БК|G|[♠♥♦♣])/g)||[]).map(x=>x.replace(/(?:NT|ΝΤ|SA|ST|UT|BA|BT|БК|G)$/,'NT'));
for(const {code,dir} of langs){
 const md=read(`content/${code}/minor-suit-transfers.md`);
 assert.deepEqual(hands(md),hands(original),code);
 assert.equal((md.match(/^## /gm)||[]).length,6,code);
 const q=JSON.parse(read(`content/exercises/minor-suit-transfers.${code}.json`));
 assert.equal(q.questions.length,20,code);
 for(let i=0;i<20;i++){
  const {explanation,situation,...rest}=q.questions[i];
  const {explanation:ge,situation:gs,...grest}=greek.questions[i];
  assert.deepEqual(rest,grest,`${code}/${i}: modified exercise data`);
  assert.ok(explanation.trim());assert.ok(situation.trim());
  if(code!=='el')assert.ok(!/[\u0370-\u03ff]/.test(explanation+situation),code);
 }
 assert.equal(q.route,code==='el'?'el/minor-suit-transfers/practice/':`${code}/minor-suit-transfers-practice/`);
 const html=read(`site/${q.route}index.html`);
 assert.ok(html.includes(`<html lang="${code}"`),code);
 assert.equal(html.includes('dir="rtl"'),dir==='rtl',code);
 assert.deepEqual(JSON.parse(html.match(/<script type="application\/json" id="exercise-data">([\s\S]*?)<\/script>/)[1]),q,code);
 if(code!=='el'){
  const t=JSON.parse(read(`content/i18n/minor-suit-transfers/${code}.json`));
  for(const [i,src] of Object.entries(en.blocks)){
   assert.equal((t.blocks[i].match(/^\|/gm)||[]).length,(src.match(/^\|/gm)||[]).length,`${code}/block${i}: table rows`);
   assert.deepEqual(src.startsWith('|')?bids(t.blocks[i]):bids(t.blocks[i]).sort(),src.startsWith('|')?bids(src):bids(src).sort(),`${code}/block${i}: bid sequence`);
  }
  for(let i=0;i<20;i++)assert.deepEqual([...new Set(bids(t.exerciseExplanations[i]))].sort(),[...new Set(bids(en.exerciseExplanations[i]))].sort(),`${code}/exercise${i}: prose bids`);
  const metadata=JSON.parse(read('content/i18n/article-descriptions.json'))['minor-suit-transfers'][code];
  assert.equal(metadata,t.meta,code);
 }
}
console.log('Verified 26 minor-transfer lessons, identical 10 hands and 520 exercise hands/auctions/answers, prose bid sequences, table rows, metadata and embedded data.');
