import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { articles } from './articles.mjs';

const slug = 'roman-key-card-blackwood';
const source = await readFile(`content/el/${slug}.md`, 'utf8');
const html = await readFile(`site/el/${slug}/index.html`, 'utf8');
const runtime = await readFile('site/assets/rkcb.js', 'utf8');
const hands = [...source.matchAll(/♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g)];
assert.equal(hands.length, 10);
const expectedKeys = [1, 0, 2, 2, 1, 1, 1, 3];
const expectedQueens = [false, true, false, true, false, true, true, true];
for (const [index, match] of hands.slice(0,8).entries()) {
  const suits = match.slice(1);
  assert.equal(suits.join('').length, 13);
  for (const suit of suits) assert.equal(new Set(suit).size, suit.length);
  const trump = index === 7 ? 1 : 0;
  assert.equal(suits.filter(suit => suit.includes('A')).length + Number(suits[trump].includes('K')), expectedKeys[index]);
  assert.equal(suits[trump].includes('Q'), expectedQueens[index]);
}
assert.equal((html.match(/class="hand"/g) || []).length, 10);
assert.equal((html.match(/class="example-row"/g) || []).length, 10);
assert.equal((source.match(/^## /gm) || []).length, 6);
assert.equal((html.match(/<h1 /g) || []).length, 1);
assert.ok(!html.includes('{{'));
assert.ok(!html.includes('href="practice/"'));
assert.ok(!html.includes('roman-key-card-blackwood-0314/'));
assert.ok(!html.includes('roman-key-card-blackwood-1430/'));
assert.equal((html.match(/<h3>Πώς ξεχωρίζουμε τους δύο πιθανούς αριθμούς;<\/h3>/g) || []).length, 1);
assert.ok(html.includes('π = 3,14'));
assert.ok(html.includes('σκορ ενός σλεμ σε μαζέρ στη δεύτερη μανς'));
assert.ok(html.includes('id="rkcb-details" hidden'));
assert.ok(!/type="radio"[^>]*\bchecked\b/.test(html));
assert.equal(articles.filter(a => a.slug.startsWith('roman-key-card-blackwood')).length, 1);
assert.equal(articles.find(a => a.slug === slug).exerciseSets.length, 2);

// A first-time reader sees the step explanation and both response systems
// before being asked to choose. Their names appear only after the first table.
const choicePosition = html.indexOf('<fieldset class="rkcb-choice"');
const preselection = html.slice(0,choicePosition);
assert.ok(choicePosition>0);
assert.ok(!/0314|1430/.test(source.slice(0,source.indexOf('| Βήμα και απάντηση'))));
assert.ok(source.indexOf('Αυτός ο τρόπος απαντήσεων λέγεται **1430**')>source.indexOf('| **4ο βήμα: 5♠**'));
assert.ok(!/κλειδ/.test(source+html));
assert.ok(source.includes('ρήγας ατού λογαριάζεται σαν πέμπτος «άσος»'));
const tables = [...preselection.matchAll(/<table>([\s\S]*?)<\/table>/g)];
assert.equal(tables.length,2);
for (const [index,[,table]] of tables.entries()) {
  const rows = [...table.matchAll(/<tr class="spoken-table-row" tabindex="0" aria-label="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(rows.length,index===0?4:2);
  const first=index===0?['1 ή 4','0 ή 3']:['0 ή 3','1 ή 4'];
  assert.ok(rows[0].includes('πέντε σπαθιά')&&rows[0].includes(first[0])&&rows[0].includes('άσους'));
  assert.ok(rows[1].includes('πέντε καρά')&&rows[1].includes(first[1])&&rows[1].includes('άσους'));
  if(index===0){assert.ok(rows[2].includes('χωρίς τη ντάμα ατού'));assert.ok(rows[3].includes('με τη ντάμα ατού'));}
}
assert.ok(preselection.includes('Υπάρχει και άλλος τρόπος απαντήσεων'));
assert.ok(preselection.includes('π = 3,14'));
assert.ok(preselection.includes('σκορ ενός σλεμ σε μαζέρ στη δεύτερη μανς'));

// Execute the real browser module using nodes represented by the generated HTML.
const element = () => ({ hidden:true, dataset:{}, attrs:{}, events:{}, setAttribute(k,v){this.attrs[k]=v;}, removeAttribute(k){delete this.attrs[k];}, addEventListener(k,v){this.events[k]=v;} });
const controls = ['1430','0314'].map(value => ({...element(),value,checked:false}));
const variantNodes = [...html.matchAll(/data-rkcb-variant="(0314|1430)"/g)].map(m => ({...element(),dataset:{rkcbVariant:m[1]}}));
const details = element();
const announcement = {textContent:''};
const links = ['#examples','#responses','#attention'].map(href => ({...element(),getAttribute(){return href;}}));
const windows = {};
const document = {
  querySelectorAll(selector){return selector === 'input[name="rkcb-variant"]' ? controls : selector === '[data-rkcb-variant]' ? variantNodes : links;},
  getElementById(id){return id === 'rkcb-details' ? details : announcement;}
};
runInNewContext(runtime,{document,URLSearchParams,window:{location:{search:''},addEventListener(k,v){windows[k]=v;}}});
assert.ok(details.hidden && variantNodes.every(node=>node.hidden));
assert.ok(links.every(link=>link.attrs['aria-disabled']==='true'));
for (const version of ['0314','1430','0314']) {
  for(const control of controls) control.checked=control.value===version;
  controls.find(control=>control.checked).events.change();
  assert.equal(details.hidden,false);
  assert.equal(details.dataset.rkcbSelected,version);
  assert.ok(variantNodes.every(node=>node.hidden===(node.dataset.rkcbVariant!==version)));
  assert.ok(announcement.textContent.includes(version));
  assert.ok(links.every(link=>!('aria-disabled' in link.attrs)));
}
windows.pageshow();
assert.equal(details.dataset.rkcbSelected,'0314');
console.log('Verified later-selection RKCB: visible steps and 1430 before naming, alternative 0314 before selection, Greek aces terminology; 10 hands across 9 examples, two accurate response systems, common content once, no initial selection, switching and history restoration, accessible active variants.');
