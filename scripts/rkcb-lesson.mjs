const variants = {
  '0314': {
    version: '0314', zero: '5♣', one: '5♦', queenAsk: '5♥', sideKing: '6♥',
    heartFirst: '5♣', heartAsk: '5♦', heartReply: '5♠',
    heartExplanation: 'Η αγορά δείχνει τη ντάμα ατού και τον ρήγα πίκα. Παρότι οι πίκες είναι ακριβότερο χρώμα από τις κούπες, εδώ τα 5♠ είναι διαθέσιμα και βρίσκονται κάτω από τα 6♥. Μπορούμε επομένως να δείξουμε τον ρήγα οικονομικά.'
  },
  '1430': {
    version: '1430', zero: '5♦', one: '5♣', queenAsk: '5♦', sideKing: '5♥',
    heartFirst: '5♦', heartAsk: '5♠', heartReply: '5ΝΤ',
    heartExplanation: 'Ακολουθούμε την ειδική συμφωνία για την ερώτηση 5♠ με ατού κούπες. Δεν αγοράζουμε 6♠ για να δείξουμε τον ρήγα, αφού θα προσπερνούσαμε το μικρό σλεμ στο ατού. Το 6♥ θα αρνούνταν τη ντάμα κούπα. Ο συμπαίκτης μπορεί τώρα να κλείσει στα 6♥ ή να συνεχίσει για μεγάλο σλεμ.'
  }
};

const selector = `<fieldset class="rkcb-choice" aria-describedby="rkcb-choice-help">
<legend>Διάλεξε εκδοχή</legend>
<p id="rkcb-choice-help">Τα παραδείγματα, οι συνέχειες και οι ασκήσεις θα ακολουθούν την επιλογή σου.</p>
<div class="rkcb-options">
<label class="rkcb-option"><input type="radio" name="rkcb-variant" value="1430" aria-labelledby="rkcb-1430-label" aria-controls="rkcb-details" aria-describedby="rkcb-1430-hint"><strong id="rkcb-1430-label">1430</strong><span id="rkcb-1430-hint">Πρώτο βήμα: 1 ή 4 άσοι. Δεύτερο βήμα: 0 ή 3.</span></label>
<label class="rkcb-option"><input type="radio" name="rkcb-variant" value="0314" aria-labelledby="rkcb-0314-label" aria-controls="rkcb-details" aria-describedby="rkcb-0314-hint"><strong id="rkcb-0314-label">0314</strong><span id="rkcb-0314-hint">Πρώτο βήμα: 0 ή 3 άσοι. Δεύτερο βήμα: 1 ή 4.</span></label>
</div></fieldset>
<p id="rkcb-selection-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p><!--rkcb-choice-end-->`;

// Duplicate only variant-dependent prose runs, so each accessible run is read
// consistently. Shared explanations and the eight hands remain single nodes.
export function renderRkcbLesson(html) {
  const resolve = (body, values) => body.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error('Unknown RKCB field: ' + key);
    return values[key];
  });
  // Full example auctions change with the selected reply system. Keep each
  // table's native structure intact; only the active version is accessible.
  html = html.replace(/<div class="table-wrap"[^>]*><table>[\s\S]*?<\/table><\/div>/g, original => {
    if (!/\{\{\w+\}\}/.test(original)) return original;
    return Object.entries(variants).map(([version, values]) =>
      `<div data-rkcb-variant="${version}" hidden>${resolve(original, values)}</div>`
    ).join('');
  });
  html = html.replace(/<p>([\s\S]*?)<\/p>/g, (original, body) => {
    if (body === '{{RKCB_SELECTOR}}') return selector;
    if (!/\{\{\w+\}\}/.test(body)) return original;
    return Object.entries(variants).map(([version, values]) => {
      const resolved = resolve(body, values);
      return `<div data-rkcb-variant="${version}" hidden><p>${resolved}</p></div>`;
    }).join('');
  });
  if (/\{\{/.test(html)) throw new Error('Unresolved RKCB lesson field');
  const parts = html.split('<!--rkcb-choice-end-->');
  if (parts.length !== 2) throw new Error('RKCB needs one variant selector');
  return parts[0] + '<div id="rkcb-details" hidden>' + parts[1] + '</div>';
}
