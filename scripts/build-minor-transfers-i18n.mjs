import fs from 'node:fs';
import assert from 'node:assert/strict';
import {articles} from './articles.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,s)=>fs.writeFileSync(p,s);
const langs=JSON.parse(read('content/i18n/languages.json'));
const greek=JSON.parse(read('content/exercises/minor-suit-transfers.el.json'));
const blocks=read('content/el/minor-suit-transfers.md').trim().split(/\n\s*\n/);
const desc=JSON.parse(read('content/i18n/article-descriptions.json'));
const slug='minor-suit-transfers';
const a=structuredClone(articles.find(a=>a.slug===slug));
a.languages=langs.map(l=>l.code);a.exerciseLanguages=[...a.languages];a.titles={};a.exerciseUi={};
desc[slug] ||= {};
for(const {code} of langs.filter(l=>l.code!=='el')){
 const t=JSON.parse(read(`content/i18n/${slug}/${code}.json`));
 const source=blocks.map((b,i)=>{
  if(/^♠ /.test(b))return b;
  assert.ok(t.blocks[String(i)],`${code}: missing block ${i}`);
  return t.blocks[String(i)];
 }).join('\n\n')+'\n';
 assert.equal((source.match(/^## /gm)||[]).length,6,code);
 assert.ok(!source.includes('ZXQ'),code);
 write(`content/${code}/${slug}.md`,source);
 a.titles[code]=t.title;desc[slug][code]=t.meta;
 const old=JSON.parse(read(`content/exercises/jacoby-transfer.${code}.json`));
 const data=structuredClone(greek);
 data.language=code;data.route=`${code}/${slug}-practice/`;data.lessonHref=`../${slug}/`;data.legacyRoutes=[`${code}/${slug}/practice/`];data.title=t.title;
 data.ui=structuredClone(old.ui);
 Object.assign(data.ui,{response:t.response||old.ui.response,responseQuestion:old.ui.locale.question,description:t.meta,agreements:t.agreements||old.ui.agreements});
 Object.assign(data.ui.locale,{response:data.ui.response});
 assert.equal(t.exerciseExplanations.length,20);
 data.questions.forEach((q,i)=>{
  q.explanation=t.exerciseExplanations[i];
  // Related Transfer exercises already contain the localized neutral opening prompt.
  q.situation=i<10?old.questions.find(x=>x.role==='overcall').situation:old.ui.locale.question;
 });
 write(`content/exercises/${slug}.${code}.json`,JSON.stringify(data,null,2)+'\n');
 a.exerciseUi[code]={title:`${old.ui.locale.exercises} · ${t.title}`,text:t.meta,button:old.ui.locale.exercises,href:`../${slug}-practice/`};
}
let source=read('scripts/articles.mjs');
source=source.replace(/  \{ slug: 'minor-suit-transfers',[\s\S]*?description: '[^']*' \},/, '  '+JSON.stringify(a)+',');
source=source.replace(/^  \{"slug":"minor-suit-transfers".*$/m,'  '+JSON.stringify(a)+',');
assert.ok(source.includes(JSON.stringify(a))); 
write('scripts/articles.mjs',source);
write('content/i18n/article-descriptions.json',JSON.stringify(desc,null,2)+'\n');
console.log('Generated 25 minor-transfer lessons and 500 translated exercises.');
