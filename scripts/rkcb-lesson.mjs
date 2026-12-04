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
<p id="rkcb-choice-help">Ο πίνακας απαντήσεων και τα παραδείγματα θα ακολουθούν την επιλογή σου.</p>
<div class="rkcb-options">
<label class="rkcb-option"><input type="radio" name="rkcb-variant" value="0314" aria-labelledby="rkcb-0314-label" aria-controls="rkcb-details" aria-describedby="rkcb-0314-hint"><strong id="rkcb-0314-label">0314</strong><span id="rkcb-0314-hint">Θυμόμαστε το π = 3,14, με ένα μηδενικό μπροστά: 0–3 / 1–4.</span></label>
<label class="rkcb-option"><input type="radio" name="rkcb-variant" value="1430" aria-labelledby="rkcb-1430-label" aria-controls="rkcb-details" aria-describedby="rkcb-1430-hint"><strong id="rkcb-1430-label">1430</strong><span id="rkcb-1430-hint">Θυμόμαστε το σκορ ενός σλεμ σε μαζέρ στη δεύτερη μανς.</span></label>
</div></fieldset>
<p id="rkcb-selection-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p><!--rkcb-choice-end-->`;

function responseTable(version, parse) {
  const first = version === '0314' ? ['0 ή 3', '1 ή 4'] : ['1 ή 4', '0 ή 3'];
  const markdown = `| Απάντηση στα 4ΝΤ | Σημασία |\n| --- | --- |\n| **5♣** | ${first[0]} φύλλα κλειδιά |\n| **5♦** | ${first[1]} φύλλα κλειδιά |\n| **5♥** | 2 ή 5 φύλλα κλειδιά, χωρίς τη ντάμα ατού |\n| **5♠** | 2 ή 5 φύλλα κλειδιά, με τη ντάμα ατού |\n`;
  return '<div class="table-wrap" role="region" aria-label="Πίνακας αγορών">' + parse(markdown).replace('<table>', `<table><caption>Απαντήσεις RKCB ${version}</caption>`) .replace(/<th>/g, '<th scope="col">') + '</div>';
}

// Duplicate only variant-dependent prose runs, so each accessible run is read
// consistently. Shared explanations and the eight hands remain single nodes.
export function renderRkcbLesson(html, parse) {
  html = html.replace(/<p>([\s\S]*?)<\/p>/g, (original, body) => {
    if (body === '{{RKCB_SELECTOR}}') return selector;
    if (body === '{{RKCB_RESPONSE_TABLE}}') return Object.keys(variants).map(version => `<div data-rkcb-variant="${version}" hidden>${responseTable(version, parse)}</div>`).join('');
    if (!/\{\{\w+\}\}/.test(body)) return original;
    return Object.entries(variants).map(([version, values]) => {
      const resolved = body.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        if (!(key in values)) throw new Error('Unknown RKCB field: ' + key);
        return values[key];
      });
      return `<div data-rkcb-variant="${version}" hidden><p>${resolved}</p></div>`;
    }).join('');
  });
  if (/\{\{/.test(html)) throw new Error('Unresolved RKCB lesson field');
  const parts = html.split('<!--rkcb-choice-end-->');
  if (parts.length !== 2) throw new Error('RKCB needs one variant selector');
  return parts[0] + '<div id="rkcb-details" hidden>' + parts[1] + '</div>';
}
