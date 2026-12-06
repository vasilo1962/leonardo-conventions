import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rkcbAuctionNotes} from '../site/assets/rkcb-auction-notes.js';

const counts = {'bergen-constructive':1,'bergen-limit':1,jacoby:1,'responder-splinter':1,'opener-splinter':2,'jacoby-strong-opener':3,'jacoby-shortness':3};
for (const version of ['0314','1430']) {
  const data = JSON.parse(await readFile(`content/exercises/roman-key-card-blackwood-${version}.el.json`, 'utf8'));
  assert.equal(data.ui.auctionNotes, 'rkcb');
  let total = 0;
  for (const q of data.questions) {
    const notes = rkcbAuctionNotes(q.auction);
    assert.equal(notes.length, counts[q.fitSource], q.id + '/' + q.fitSource);
    for (const note of notes) {
      assert.equal(note.call, q.auction[note.index].call);
      assert.ok(note.index < q.auction.findIndex(entry => entry.call === '4NT'));
      assert.ok(!note.text.includes('άσους'), 'Earlier agreement must not reveal the RKCB answer');
      assert.ok((await readFile('site/el/' + note.href.slice(3) + 'index.html', 'utf8')).includes('<h1 '));
    }
    total += notes.length;
  }
  assert.equal(total, 36);
  const byId = id => rkcbAuctionNotes(data.questions.find(q => q.id === id).auction);
  assert.ok(byId('rkcb-initial-1')[0].text.includes('7–9'));
  assert.ok(byId('rkcb-initial-3')[0].text.includes('10–12'));
  assert.ok(byId('rkcb-initial-4')[0].href.includes('jacoby-2nt'));
  assert.ok(byId('rkcb-initial-6')[0].href.includes('splinter-responder'));
  assert.deepEqual(byId('rkcb-continuation-5').map(n => n.call), ['3S','4C']);
  assert.deepEqual(byId('rkcb-stop-1').map(n => n.call), ['2NT','3D','4C']);
  assert.ok(byId('rkcb-stop-1')[1].text.includes('Σόλο ή σικάν στα καρά'));
}
const html = await readFile('site/el/roman-key-card-blackwood/index.html', 'utf8');
assert.equal((html.match(/class="convention-notes auction-notes"/g) || []).length, 16);
assert.equal((html.match(/class="auction-note-marker"/g) || []).length, 22);
assert.ok(!/aria-label="[^"]*\*/.test(html), 'Stars must not pollute spoken auction labels');
assert.equal((html.match(/<\/table><\/div><aside class="convention-notes auction-notes"/g) || []).length, 16);
assert.ok(html.includes('href="../bergen-raises/"'));
assert.ok(html.includes('href="../jacoby-2nt/"'));
assert.ok(html.includes('href="../splinter-opener/"'));
console.log('Verified RKCB auction notes: every external convention and continuation marked, exact meanings, linked lessons, notes below complete tables, no answer leakage, unchanged spoken bid labels.');
