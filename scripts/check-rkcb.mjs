import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { articles } from './articles.mjs';

// Check the authored examples against their teaching goals and actual cards.
const pattern = /♠ ([AKQJT2-9]+)  \n♥ ([AKQJT2-9]+)  \n♦ ([AKQJT2-9]+)  \n♣ ([AKQJT2-9]+)/g;
let checked = 0;
for (const version of ['0314', '1430']) {
  const slug = 'roman-key-card-blackwood-' + version;
  const source = await readFile(`content/el/${slug}.md`, 'utf8');
  const html = await readFile(`site/el/${slug}/index.html`, 'utf8');
  const hands = [...source.matchAll(pattern)];
  assert.equal(hands.length, 8);
  const expectedKeys = [1, 0, 2, 2, 1, 1, 1, version === '0314' ? 1 : 3];
  const expectedQueens = [false, true, false, true, false, true, true, true];
  const initialReplies = version === '0314' ? ['5♦', '5♣', '5♥', '5♠'] : ['5♣', '5♦', '5♥', '5♠'];
  const queenReplies = ['5♠', '6♠', version === '0314' ? '6♥' : '5♥', '5ΝΤ'];
  hands.forEach((match, index) => {
    const suits = match.slice(1);
    assert.equal(suits.join('').length, 13, `13 cards: ${version}/${index + 1}`);
    for (const suit of suits) assert.equal(new Set(suit).size, suit.length);
    const trump = index === 7 ? 1 : 0;
    const keycards = suits.filter(suit => suit.includes('A')).length + Number(suits[trump].includes('K'));
    assert.equal(keycards, expectedKeys[index], `keycards: ${version}/${index + 1}`);
    assert.equal(suits[trump].includes('Q'), expectedQueens[index]);
    const end = hands[index + 1]?.index ?? source.length;
    const explanation = source.slice(match.index + match[0].length, end).split('\n### ')[0];
    assert.ok(explanation.includes(`Απαντάμε **${index < 4 ? initialReplies[index] : queenReplies[index - 4]}**`), `reply: ${version}/${index + 1}`);
    checked++;
  });
  assert.ok(source.includes('Τα πέντε φύλλα κλειδιά δεν εγγυώνται'));
  assert.ok(source.includes('το **6♥ πρέπει να παραμένει η αρνητική απάντηση**'));
  assert.ok(source.includes('Το 6♥ θα αρνούνταν τη ντάμα κούπα.'));
  assert.ok(source.includes('Το 5ΝΤ εδώ είναι **απάντηση στην ερώτηση ντάμας**'));
  assert.ok(source.includes('κάτω από το μικρό σλεμ στο ατού'));
  assert.equal((source.match(/^## /gm) || []).length, 6);
  assert.ok(source.includes(version === '0314' ? 'π = 3,14' : 'σκορ ενός σλεμ σε μαζέρ στη δεύτερη μανς'));
  const other = version === '0314' ? '1430' : '0314';
  assert.ok(html.includes(`href="../roman-key-card-blackwood-${other}/"`));
  assert.ok(!html.includes('href="practice/"'));
  assert.equal((html.match(/class="example-row"/g) || []).length, 8);
  assert.equal(articles.find(a => a.slug === slug).exercises, false);
}
console.log(`Verified ${checked} RKCB example hands: card counts, keycards, trump queens, variant replies, queen follow-ups and higher-king exception.`);
