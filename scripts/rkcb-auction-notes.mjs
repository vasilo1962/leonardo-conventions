import {rkcbAuctionNotes} from '../site/assets/rkcb-auction-notes.js';
import {tableTextSpeech} from './table-speech.mjs';

const escape = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const callCode = html => html.replace(/<span class="table-cell-speech sr-only">[\s\S]*?<\/span>/g, '')
  .replace(/<[^>]*>/g, '').trim().replaceAll('ΝΤ', 'NT')
  .replaceAll('♠','S').replaceAll('♥','H').replaceAll('♦','D').replaceAll('♣','C').replace('Πάσο','PASS');
const label = call => call[0] + ({S:'♠',H:'♥',D:'♦',C:'♣',NT:'ΝΤ'}[call.slice(1)] || '');

export function annotateRkcbAuctions(html) {
  return html.replace(/<div class="table-wrap"[^>]*><table>[\s\S]*?<\/table><\/div>/g, original => {
    if (!original.includes('Νότος (εμείς)')) return original;
    const cells = [...original.matchAll(/<td>([\s\S]*?)<\/td>/g)];
    const auction = [];
    const cellIndex = [];
    for (const [index, cell] of cells.entries()) {
      const call = callCode(cell[1]);
      if (call === '—') continue;
      cellIndex.push(index);
      auction.push({seat:'WNES'[index % 4], call});
    }
    const notes = rkcbAuctionNotes(auction);
    if (!notes.length) return original;
    const marked = new Set(notes.map(note => cellIndex[note.index]));
    let index = 0;
    const table = original.replace(/<td>([\s\S]*?)<\/td>/g, (cell, body) => {
      if (!marked.has(index++)) return cell;
      return '<td>' + body.replace(/(<span aria-hidden="true">)([\s\S]*?)(<\/span>)/,
        '$1$2<sup class="auction-note-marker" aria-hidden="true">*</sup>$3') + '</td>';
    });
    return table + '<aside class="convention-notes auction-notes" aria-label="Επεξηγήσεις συμβατικών αγορών"><ul>' + notes.map(note => {
      const bid = label(note.call);
      return '<li><span aria-hidden="true">* ' + bid + ': </span><span class="auction-note-speech sr-only">' + escape(tableTextSpeech(bid, 'el')) + ': </span><a href="' + note.href + '">' + escape(note.title) + '</a> — ' + escape(note.text) + '</li>';
    }).join('') + '</ul></aside>';
  });
}
