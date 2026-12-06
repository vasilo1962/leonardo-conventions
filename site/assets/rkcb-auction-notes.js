// Explanations of earlier agreements, separate from the RKCB decision itself.
export function rkcbAuctionNotes(auction) {
  const firstAsk = auction.findIndex(entry => entry.call === '4NT');
  const bids = auction.map((entry, index) => ({...entry, index}))
    .filter(entry => entry.index < firstAsk && entry.call !== 'PASS');
  const notes = [];
  const add = (entry, title, slug, text) => {
    if (entry) notes.push({index: entry.index, call: entry.call, title, href: `../${slug}/`, text});
  };
  const opening = bids[0]?.call;
  const reply = bids[1];
  if (/^1[HS]$/.test(opening || '')) {
    if (reply?.call === '2NT') {
      add(reply, 'Jacoby 2ΝΤ', 'jacoby-2nt', 'Τουλάχιστον τέσσερα ατού στο μαζέρ του συντρόφου και δύναμη για μανς.');
      if (bids[2]?.call === '3' + opening.slice(1)) {
        add(bids[2], 'Jacoby 2ΝΤ', 'jacoby-2nt', 'Ισχυρό χέρι, με τουλάχιστον 18 πόντους από ονέρ, χωρίς σόλο ή σικάν.');
      } else if (bids[2]?.call === '3D') {
        add(bids[2], 'Jacoby 2ΝΤ', 'jacoby-2nt', 'Σόλο ή σικάν στα καρά.');
      }
      if (bids[3]?.call === '4C') add(bids[3], 'Συνέχεια μετά το Jacoby 2ΝΤ', 'jacoby-2nt', 'Κοντρόλ στα σπαθιά.');
    } else if (['3C', '3D', '3' + opening.slice(1)].includes(reply?.call)) {
      const meaning = reply.call === '3C' ? '7–9 πόντοι από ονέρ.' : reply.call === '3D' ? '10–12 πόντοι από ονέρ, πρόταση για μανς.' : 'Έως 6 πόντοι από ονέρ, αδύναμη βοήθεια με πήδημα.';
      add(reply, 'Bergen Raises', 'bergen-raises', 'Τουλάχιστον τέσσερα ατού στο μαζέρ του συντρόφου. ' + meaning);
    } else if (reply?.call === '4C') {
      add(reply, 'Splinter του απαντώντος', 'splinter-responder', 'Τουλάχιστον τέσσερα ατού στο μαζέρ του συντρόφου, σόλο ή σικάν στα σπαθιά και δύναμη για μανς.');
    }
  } else if (opening === '1C' && /^1[HS]$/.test(reply?.call || '')) {
    if (['3S', '4D'].includes(bids[2]?.call)) {
      add(bids[2], 'Splinter του ανοίξαντος', 'splinter-opener', 'Τουλάχιστον τέσσερα ατού στο μαζέρ του συντρόφου, σόλο ή σικάν ' + (bids[2].call === '3S' ? 'στις πίκες' : 'στα καρά') + ' και ισχυρό χέρι.');
      if (['4C', '4H'].includes(bids[3]?.call)) add(bids[3], 'Συνέχεια μετά το Splinter', 'splinter-opener', 'Κοντρόλ ' + (bids[3].call === '4C' ? 'στα σπαθιά.' : 'στις κούπες.'));
    }
  }
  return notes;
}
