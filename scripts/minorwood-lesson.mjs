const variants = {
  "1430": {
    "version": "1430",
    "club_one": "4♦",
    "club_zero": "4♥",
    "diamond_zero": "4♠",
    "diamond_one": "4♥",
    "club_queen_after_one": "4♥",
    "club_queen_after_zero": "4♠",
    "diamond_queen_after_zero": "5♣",
    "club_king_after_one": "4♠",
    "club_king_name": "πίκα"
  },
  "0314": {
    "version": "0314",
    "club_one": "4♥",
    "club_zero": "4♦",
    "diamond_zero": "4♥",
    "diamond_one": "4♠",
    "club_queen_after_one": "4♠",
    "club_queen_after_zero": "4♥",
    "diamond_queen_after_zero": "4♠",
    "club_king_after_one": "5♦",
    "club_king_name": "καρό"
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

export function renderMinorwoodLesson(html) {
  const resolve = (body, values) => body.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error('Unknown Minorwood field: ' + key);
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
    if (body === '{{MINORWOOD_SELECTOR}}') return selector;
    if (!/\{\{\w+\}\}/.test(body)) return original;
    return Object.entries(variants).map(([version, values]) => {
      const resolved = resolve(body, values);
      return `<div data-rkcb-variant="${version}" hidden><p>${resolved}</p></div>`;
    }).join('');
  });
  if (/\{\{/.test(html)) throw new Error('Unresolved Minorwood lesson field');
  const parts = html.split('<!--rkcb-choice-end-->');
  if (parts.length !== 2) throw new Error('Minorwood needs one variant selector');
  // Keep table headers native while avoiding the legacy shared parser's thead/th prefix match.
  return (parts[0] + '<div id="rkcb-details" hidden>' + parts[1] + '</div>').replace(/<\/?thead>/g, '');
}

// Add only the visual asterisk; the complete spoken bid remains unchanged.
export function annotateMinorwoodAuctions(html) {
  return html.replace(/(<table>\s*)(<tr>[\s\S]*?<\/tr>)/g, '$1<thead>$2</thead>').replace(/<div class="table-wrap"[^>]*><table>[\s\S]*?<\/table><\/div>/g, original => {
    if (!original.includes('Νότος (εμείς)')) return original;
    const control = /ένα καρό<\/span>/.test(original) && /τρία σπαθιά<\/span>/.test(original) ? 'τρία καρά' : /ένα κούπα<\/span>|μία κούπα<\/span>/.test(original) ? 'τρεις κούπες' : null;
    return original.replace(/<td>([\s\S]*?)<\/td>/g, (cell, body) => {
      if (!/table-cell-speech sr-only">δύο (σπαθιά|καρά)<\/span>/.test(body) && !(control && body.includes('table-cell-speech sr-only">' + control + '</span>'))) return cell;
      return '<td>' + body.replace(/(<span aria-hidden="true">)([\s\S]*?)(<\/span>)/,
        '$1$2<sup class="auction-note-marker" aria-hidden="true">*</sup>$3') + '</td>';
    });
  });
}
