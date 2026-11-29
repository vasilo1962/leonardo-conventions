import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const languages=JSON.parse(read('content/i18n/languages.json'));
const greek=JSON.parse(read('content/exercises/smolen.el.json'));
const greekHands=[...read('content/el/smolen.md').matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)].map(m=>m.slice(1));
const review=Object.assign({},...['review','review-north','review-central','review-east'].map(n=>JSON.parse(read(`content/i18n/smolen/${n}.json`))));
let checked=0;
for(const language of languages){
 const code=language.code;
 const data=JSON.parse(read(`content/exercises/smolen.${code}.json`));
 assert.equal(data.language,code);assert.equal(data.questions.length,20);
 assert.equal(data.title,'Smolen');
 const route=code==='el'?'el/smolen/practice/':`${code}/smolen-practice/`;
 assert.equal(data.route,route);
 const exercise=read(`site/${route}index.html`);
 assert.deepEqual(JSON.parse(exercise.match(/id="exercise-data">([\s\S]*?)<\/script>/)[1]),data);
 assert.ok(exercise.includes(`rel="canonical" href="https://leonardobridge.com/${route}"`));
 assert.ok(exercise.includes('id="previous-exercise"'));assert.ok(exercise.includes('id="forward-exercise"'));
 for(const [i,q] of data.questions.entries()){
  const original=greek.questions[i];
  for(const key of ['id','role','kind','objective','hand','auction','answer','vulnerability','ntRange'])assert.deepEqual(q[key],original[key],`${code}/${i}/${key}`);
  assert.ok(q.explanation.trim().length>40,`${code}/${i}`);
  assert.ok(q.situation.trim().length>2,`${code}/${i}`);
  if(code!=='el')assert.ok(!/[\u0370-\u03ff]/.test(q.explanation),`${code}/${i}: Greek explanation`);
 }
 const source=read(`content/${code}/smolen.md`);
 assert.equal((source.match(/^## /gm)||[]).length,6,code);
 const hands=[...source.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)].map(m=>m.slice(1));
 assert.deepEqual(hands,greekHands,code);
 const article=read(`site/${code}/smolen/index.html`);
 assert.equal((article.match(/class="example-row"/g)||[]).length,8,code);
 assert.equal((article.match(/<h2 id=/g)||[]).length,6,code);
 assert.ok(article.includes(`rel="canonical" href="https://leonardobridge.com/${code}/smolen/"`));
 assert.ok(!/ZXQ\d|QXZ\d|undefined/.test(article+exercise),code);
 if(language.dir==='rtl')assert.ok(article.includes('dir="rtl"')&&exercise.includes('dir="rtl"'),code);
 for(const other of languages)assert.ok(article.includes(`hreflang="${other.code}" href="https://leonardobridge.com/${other.code}/smolen/"`));
 if(code!=='el'&&code!=='en'){
  const r=review[code];
  assert.ok(source.includes(r.forcing),`${code}: reviewed forcing meaning`);
  assert.ok(source.includes(r.threeSpades),`${code}: reviewed 3S continuation`);
  assert.ok(data.questions[8].explanation.includes('2♥')&&data.questions[8].explanation.includes('2♠'),code);
  for(const i of [10,14,18]){
   assert.ok(data.questions[i].explanation.includes('3♥')&&data.questions[i].explanation.includes('3♠')&&data.questions[i].explanation.includes('4♠'),`${code}/${i}`);
  }
 }
 checked+=data.questions.length;
}
assert.equal(checked,520);
console.log('Verified Smolen in 26 languages: 26 lessons, 520 identical exercise hands/auctions/answers, 8 unchanged examples each, reviewed game-forcing continuations, exact embedded data, localized UI, RTL, canonical/alternate URLs and no draft markers.');
