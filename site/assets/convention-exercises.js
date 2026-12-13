// Faithful web adaptation of the existing table card and bidding-box presentation.
// The exercise data and feedback are local to this static conventions preview.
import { exerciseProgress, createAnswerSounds } from './convention-feedback.js';
import { rkcbAuctionNotes } from './rkcb-auction-notes.js';
const DENOMINATIONS = ['C', 'D', 'H', 'S', 'NT'];
const SYMBOLS = { S: '♠', H: '♥', D: '♦', C: '♣', NT: 'NT' };
const COLORS = { S: '#111111', H: '#c62828', D: '#ff8139', C: '#4f5b62', NT: '#0a3c6a' };
const SUIT_NAMES = { S: 'πίκες', H: 'κούπες', D: 'καρά', C: 'σπαθιά', NT: 'χωρίς ατού' };
const RANK_NAMES = { A: 'άσος', K: 'ρήγας', Q: 'ντάμα', J: 'βαλές', T: 'δέκα' };
const SEATS = ['W', 'N', 'E', 'S'];
const POSITIONS = { W: 'Δύση', N: 'Βορράς', E: 'Ανατολή', S: 'Νότος' };

export function contractRank(call) {
  return /^[1-7](C|D|H|S|NT)$/.test(call)
    ? (Number(call[0]) - 1) * 5 + DENOMINATIONS.indexOf(call.slice(1)) : -1;
}
export function legalCalls(auction, seat = 'S') {
  const contract = [...auction].reverse().find(entry => contractRank(entry.call) >= 0);
  const previous = [...auction].reverse().find(entry => entry.call !== 'PASS');
  const side = value => value === 'N' || value === 'S' ? 'NS' : 'EW';
  const calls = Array.from({ length: 35 }, (_, rank) => `${Math.floor(rank / 5) + 1}${DENOMINATIONS[rank % 5]}`)
    .filter(call => contractRank(call) > (contract ? contractRank(contract.call) : -1));
  calls.push('PASS');
  if (previous && side(previous.seat) !== side(seat)) {
    if (contractRank(previous.call) >= 0) calls.push('X');
    if (previous.call === 'X') calls.push('XX');
  }
  return calls;
}
export function handCards(hand) {
  // Same no-trump order as the game's sortHand: spades, hearts, clubs, diamonds.
  return ['S', 'H', 'C', 'D'].flatMap(suit => [...hand[suit]].map(rank => ({ suit, rank })));
}
export function shuffled(list, random = Math.random) {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
export function biddingGridTarget(currentRank, key, lastContractRank, wholeGrid = false) {
  if (currentRank < 0 || currentRank >= 35 || currentRank <= lastContractRank) return null;
  const rowStart = Math.floor(currentRank / 5) * 5;
  const target = key === 'ArrowUp' ? currentRank - 5 : key === 'ArrowDown' ? currentRank + 5
    : key === 'ArrowLeft' ? currentRank - 1 : key === 'ArrowRight' ? currentRank + 1
    : key === 'Home' ? wholeGrid ? lastContractRank + 1 : Math.max(rowStart, lastContractRank + 1)
    : key === 'End' ? wholeGrid ? 34 : rowStart + 4 : null;
  return target !== null && target >= 0 && target < 35 && target > lastContractRank ? target : null;
}
export function callLabel(call) {
  return call === 'PASS' ? 'Πάσο' : call === 'X' ? 'Κοντρ' : call === 'XX' ? 'Σιρκόντρ' : call[0] + SYMBOLS[call.slice(1)];
}
// Keep all earlier calls, including South's opening, when an auction spans rounds.
export function auctionRows(auction, nextSeat = 'S') {
  const rows = [];
  let row = Array(4).fill(null);
  let previousColumn = -1;
  for (const entry of [...auction, { seat: nextSeat, call: '?' }]) {
    const column = SEATS.indexOf(entry.seat);
    if (column <= previousColumn) { rows.push(row); row = Array(4).fill(null); }
    row[column] = entry;
    previousColumn = column;
  }
  rows.push(row);
  return rows;
}
function callSpeech(call) {
  return call === 'PASS' ? 'Πάσο' : call === 'X' ? 'Κοντρ' : call === 'XX' ? 'Σιρκόντρ' : call[0] + ' ' + SUIT_NAMES[call.slice(1)];
}
function node(tag, attrs = {}, text = '') {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  if (text) element.textContent = text;
  return element;
}
function initializeExercises() {
  const source = document.querySelector('#exercise-data');
  if (!source) return;
  const { questions, ui = {} } = JSON.parse(source.textContent);
  const t = (key, fallback) => ui.locale?.[key] ? ui.locale[key] + (fallback.endsWith(' ') ? ': ' : '') : fallback;
  const suitNames = ui.suitNames || SUIT_NAMES;
  const rankNames = ui.rankNames || RANK_NAMES;
  const positions = ui.positions || POSITIONS;
  const callLabel = call => call === 'PASS' ? t('pass', 'Πάσο') : call === 'X' ? t('double', 'Κοντρ') : call === 'XX' ? t('redouble', 'Σιρκόντρ') : call[0] + SYMBOLS[call.slice(1)];
  const callSpeech = call => contractRank(call) < 0 ? callLabel(call) : call[0] + ' ' + suitNames[call.slice(1)];
  const $ = selector => document.querySelector(selector);
  const sessions = {};
  let mode = 'overcall';
  const start = role => ({ questions: shuffled(questions.filter(q => q.role === role)), index: 0, furthestIndex: 0, answers: new Map(), finished: false });
  sessions.overcall = start('overcall');
  sessions.response = start('response');
  const current = () => sessions[mode].questions[sessions[mode].index];
  const table = $('.exercise-table');
  const bidding = $('#exercise-bidding');
  const feedback = $('#exercise-feedback');
  const summary = $('#exercise-summary');
  const whyLabels = {el:'Γιατί;',en:'Why?',fr:'Pourquoi ?',nl:'Waarom?',zh:'为什么？',it:'Perché?',de:'Warum?',sv:'Varför?',da:'Hvorfor?',no:'Hvorfor?',pl:'Dlaczego?',ja:'なぜ？',he:'למה?',es:'¿Por qué?',pt:'Por quê?',hi:'क्यों?',tr:'Neden?',ru:'Почему?',fi:'Miksi?',cs:'Proč?',is:'Hvers vegna?',hu:'Miért?',id:'Mengapa?',ar:'لماذا؟',th:'ทำไม?',ko:'왜일까요?'};
  const explanationToggle = node('button', {type:'button', class:'feedback-why', 'aria-expanded':'false', 'aria-controls':'feedback-explanation'}, whyLabels[document.documentElement.lang] || whyLabels.en);
  const feedbackRow = node('div', {class:'feedback-row'});
  feedbackRow.append($('#feedback-title'), explanationToggle, $('#next-exercise'));
  feedback.prepend(feedbackRow);
  explanationToggle.addEventListener('click', () => {
    const expanded = explanationToggle.getAttribute('aria-expanded') === 'true';
    explanationToggle.setAttribute('aria-expanded', String(!expanded));
    $('#feedback-explanation').hidden = expanded;
  });
  let announceTimer;
  const voiceEnabled = () => document.documentElement.dataset.voiceMode === 'true';
  const answerSounds = createAnswerSounds();
  const announce = text => {
    clearTimeout(announceTimer);
    if (!voiceEnabled()) return;
    $('#exercise-announcement').textContent = '';
    announceTimer = setTimeout(() => { $('#exercise-announcement').textContent = text; }, 40);
  };
  const cardMeasure = document.createElement('canvas').getContext('2d');
  function geometry() {
    const frameStyle = getComputedStyle(table);
    const width = table.clientWidth - parseFloat(frameStyle.paddingLeft) - parseFloat(frameStyle.paddingRight);
    const mobile = window.innerWidth < 768;
    // Same ratios as card-constants.ts, game-area-layout.ts and use-bridge-auction.tsx.
    const cardWidth = mobile ? width * .99 / 13 : width * .70 / 13;
    const typeUnit = mobile ? window.innerWidth * 2 : window.innerHeight;
    const cardHeight = Math.max(cardWidth * 1.5, typeUnit * .050 / .52);
    const boxWidth = mobile ? width * .80 : Math.min(320 * 1.10, width * .60);
    const boxHeight = mobile ? boxWidth * .70 : boxWidth / 1.10;
    const optionHeight = boxHeight / 8;
    const optionWidth = boxWidth / 5;
    const set = (key, value) => table.style.setProperty(key, value + 'px');
    set('--card-w', cardWidth); set('--card-h', cardHeight);
    set('--bid-h', optionHeight);
    set('--bid-font', mobile ? Math.min(optionHeight * .80, optionWidth * .60) : optionHeight * .80);
    set('--nt-font', mobile ? Math.min(optionHeight * .60, optionWidth * .45) : optionHeight * .60);
    set('--bid-radius', Math.min(optionHeight * .24, window.innerHeight * .01));
    set('--grid-border', window.innerHeight * .002); set('--separator', window.innerHeight * .001);
    bidding.style.width = boxWidth + 'px';
    $('.exercise-bidding-area').style.minHeight = boxHeight + 'px';
    // Keep all 13 cards visible when large viewport-based glyphs meet narrow cards.
    // Only the glyph width is condensed; the agreed font size stays unchanged.
    if (cardMeasure) for (const glyph of table.querySelectorAll('.exercise-card .rank,.exercise-card .suit')) {
      const style = getComputedStyle(glyph);
      cardMeasure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const textWidth = cardMeasure.measureText(glyph.textContent).width;
      glyph.style.transform = `scaleX(${Math.min(1, cardWidth * .94 / Math.max(1, textWidth))})`;
    }
  }
  function drawHand(question) {
    const list = $('#exercise-hand');
    list.replaceChildren();
    for (const card of handCards(question.hand)) {
      const name = `${suitNames[card.suit]}, ${rankNames[card.rank] || card.rank}`;
      const item = node('div', { class: 'exercise-card', role: 'listitem', tabindex: '0', 'aria-label': name });
      item.style.color = COLORS[card.suit];
      item.append(node('span', { class: 'rank' + (card.rank === 'T' ? ' ten' : ''), 'aria-hidden': 'true' }, card.rank === 'T' ? '10' : card.rank));
      item.append(node('span', { class: 'suit', 'aria-hidden': 'true' }, SYMBOLS[card.suit]));
      list.append(item);
    }
  }
  function drawAuction(question) {
    const notes = ui.auctionNotes === 'rkcb' ? rkcbAuctionNotes(question.auction) : question.auctionNotes || [];
    const marked = new Set(notes.map(note => question.auction[note.index]));
    const auction = node('table', { 'aria-label': t('auction', 'Η αγορά μέχρι τώρα') });
    const head = node('thead'); const headings = node('tr');
    for (const seat of SEATS) {
      const heading = node('th', { scope: 'col' }, positions[seat]);
      headings.append(heading);
    }
    head.append(headings); auction.append(head); const body = node('tbody');
    for (const entries of auctionRows(question.auction)) {
      const row = node('tr');
      for (const [column, entry] of entries.entries()) {
        const call = entry?.call;
        const seat = SEATS[column];
        const td = node('td', { 'aria-label': `${positions[seat]}: ${call === '?' ? t('turn', 'η σειρά σου') : call ? callSpeech(call) : t('noBid', 'χωρίς αγορά σε αυτόν τον γύρο')}` }, call === '?' ? '?' : call ? callLabel(call) : '—');
        if (call === 'PASS') td.className = 'auction-pass';
        else if (call && contractRank(call) >= 0) td.style.color = COLORS[call.slice(1)];
        else if (call === 'X') td.style.color = '#c62828';
        else if (call === '?') td.className = 'auction-current';
        if (marked.has(entry)) td.append(node('sup', {class:'auction-note-marker', 'aria-hidden':'true'}, '*'));
        row.append(td);
      }
      body.append(row);
    }
    auction.append(body);
    const elements = [auction];
    if (notes.length) {
      const explanation = node('aside', {class:'convention-notes auction-notes', 'aria-label':'Επεξηγήσεις συμβατικών αγορών'});
      const list = node('ul', {});
      for (const note of notes) {
        const item = node('li', {});
        item.append(node('span', {'aria-hidden':'true'}, '* ' + callLabel(note.call) + ': '));
        item.append(node('span', {class:'auction-note-speech sr-only'}, callSpeech(note.call) + ': '));
        item.append(node('a', {href:note.href}, note.title));
        item.append(document.createTextNode(' — ' + note.text));
        list.append(item);
      }
      explanation.append(list);
      elements.push(explanation);
    }
    $('#exercise-auction').replaceChildren(...elements);
  }
  function select(call) {
    const session = sessions[mode]; const question = current();
    if (session.answers.has(question.id) || !legalCalls(question.auction).includes(call)) return;
    clearTimeout(announceTimer);
    $('#exercise-announcement').textContent = '';
    session.answers.set(question.id, call);
    updateCounters();
    answerSounds.play(call === question.answer);
    showFeedback(question, call);
    drawBidding(question, call);
    if (call === question.answer) bidding.querySelector('.correct-call')?.classList.add('success-pulse');
    else bidding.querySelector('.selected-call')?.classList.add('mistake-nudge');
    $('.turn-label').textContent = t('answered', 'Απάντησες');
    if (voiceEnabled()) {
      feedback.tabIndex = -1;
      feedback.setAttribute('aria-label', `${callSpeech(call)}. ${call === question.answer ? t('correct', 'Σωστά.') : t('rightBid', 'Η σωστή αγορά είναι ') + callSpeech(question.answer) + '.'} ${call === question.answer ? '' : question.explanation}`);
      feedback.focus({ preventScroll: true });
    } else $('#next-exercise').focus({ preventScroll: true });
    feedback.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function updateCounters() {
    const session = sessions[mode];
    const progress = exerciseProgress(session);
    $('#exercise-progress').textContent = `${t('exercise', 'Άσκηση')}: ${progress.current}/${progress.total}`;
    $('#exercise-score').textContent = `${t('correctCount', 'Σωστές')}: ${progress.correct}/${progress.answered}`;
  }
  function showFeedback(question, call) {
    feedback.hidden = false;
    const correct = call === question.answer;
    feedback.classList.toggle('correct', correct);
    feedback.classList.toggle('incorrect', !correct);
    $('#feedback-title').textContent = correct ? t('correct', 'Σωστά!') : t('rightBid', 'Η σωστή αγορά είναι ') + callLabel(question.answer);
    $('#feedback-title').prepend(node('span', {class:'feedback-check', 'aria-hidden':'true'}, correct ? '✓' : '✕'));
    $('#feedback-answer').hidden = correct;
    $('#feedback-explanation').hidden = correct;
    explanationToggle.setAttribute('aria-expanded', 'false');
    feedback.removeAttribute('aria-label');
    explanationToggle.hidden = !correct;
    $('#feedback-answer').textContent = t('choice', 'Η επιλογή σου: ') + callLabel(call) + '.';
    $('#feedback-explanation').textContent = question.explanation;
    if (question.lessonLink) {
      const link = document.createElement('a');
      link.href = question.lessonLink.href;
      link.textContent = question.lessonLink.label;
      $('#feedback-explanation').append(document.createTextNode(' '), link);
    }
    $('#next-exercise').textContent = sessions[mode].index === sessions[mode].questions.length - 1 ? t('seeResult', 'Δες το αποτέλεσμα') : t('next', 'Επόμενη άσκηση');
  }
  function drawBidding(question, selected = null) {
    const allowed = legalCalls(question.auction);
    const grid = node('div', { class: 'exercise-bid-grid', role: 'group', 'aria-label': t('bidLevels', 'Αγορές από 1 έως 7') });
    const createButton = call => {
      const button = node('button', { type: 'button', 'data-call': call, 'aria-label': callSpeech(call) });
      button.disabled = selected !== null || !allowed.includes(call);
      if (selected === call) button.classList.add('selected-call');
      if (selected !== null && question.answer === call) button.classList.add('correct-call');
      if (contractRank(call) >= 0) {
        button.style.color = COLORS[call.slice(1)];
        button.append(document.createTextNode(call[0]));
        button.append(node('span', { class: call.endsWith('NT') ? 'bid-nt' : '', 'aria-hidden': 'true' }, SYMBOLS[call.slice(1)]));
      } else button.textContent = call === 'PASS' ? 'PASS' : call;
      button.addEventListener('click', () => select(call));
      button.addEventListener('keydown', event => {
        if (contractRank(call) < 0) return;
        const last = [...question.auction].reverse().find(entry => contractRank(entry.call) >= 0);
        const target = biddingGridTarget(contractRank(call), event.key, last ? contractRank(last.call) : -1, event.ctrlKey || event.metaKey);
        if (target !== null) {
          event.preventDefault();
          const nextCall = `${Math.floor(target / 5) + 1}${DENOMINATIONS[target % 5]}`;
          bidding.querySelector(`[data-call="${nextCall}"]`)?.focus();
        }
      });
      return button;
    };
    for (let level = 1; level <= 7; level++) for (const suit of DENOMINATIONS) grid.append(createButton(level + suit));
    const actions = node('div', { class: 'exercise-actions', role: 'group', 'aria-label': t('actions', 'Πάσο, κοντρ και σιρκόντρ') });
    for (const call of ['XX', 'PASS', 'X']) actions.append(createButton(call));
    bidding.replaceChildren(grid, actions);
  }
  function render(focus = false) {
    answerSounds.stop();
    clearTimeout(announceTimer);
    $('#exercise-announcement').textContent = '';
    const session = sessions[mode];
    session.furthestIndex = Math.max(session.furthestIndex, session.index);
    $('#previous-exercise').disabled = session.index === 0 || session.finished;
    $('#forward-exercise').disabled = session.index >= session.furthestIndex || session.finished;
    document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    summary.hidden = !session.finished; table.hidden = session.finished; feedback.hidden = true;
    for (const selector of ['.exercise-intro', '.exercise-modes', '.exercise-progress']) {
      $(selector).hidden = session.finished;
    }
    const continueResponses = session.finished && mode === 'overcall' && !sessions.response.finished;
    $('#continue-responses').hidden = !continueResponses;
    summary.classList.toggle('has-next-group', continueResponses);
    document.querySelectorAll('[data-mode]').forEach(button => {
      button.classList.toggle('suggested-mode', continueResponses && button.dataset.mode === 'response');
      button.classList.toggle('completed-mode', continueResponses && button.dataset.mode === 'overcall');
    });
    if (session.finished) {
      const correct = session.questions.filter(q => session.answers.get(q.id) === q.answer).length;
      $('#summary-score').textContent = `${t('correctCount', 'Σωστές')}: ${correct}/${session.questions.length}`;
      $('#exercise-progress').textContent = t('groupDone', 'Η ομάδα ολοκληρώθηκε');
      $('#exercise-context').textContent = '';
      (continueResponses ? $('#continue-responses') : summary).focus({ preventScroll: true });
      const target = continueResponses ? $('#continue-responses') : summary;
      target.setAttribute('aria-describedby', 'summary-score');
      return;
    }
    const question = current();
    $('#exercise-question').dataset.questionId = question.id;
    $('#exercise-question').textContent = ui[mode + 'Question'] || (mode === 'overcall' ? 'Τι αγοράζεις;' : 'Τι απαντάς στον συμπαίκτη;');
    updateCounters();
    $('#exercise-context').textContent = question.ntRange ? `1NT: ${question.ntRange} ${t('points', 'πόντοι')} · ${t('vulnerability', 'Χωρίς μανς')}` : t('vulnerability', 'Χωρίς μανς');
    const opening = callLabel(question.auction[0].call);
    const situation = question.situation || (mode === 'overcall' ? `Η Ανατολή ανοίγει ${opening}. Είναι η σειρά σου.` : `Η Δύση ανοίγει ${opening}. Ο συμπαίκτης παρεμβάλλεται και η Ανατολή πασάρει.`);
    $('#exercise-situation').textContent = situation;
    drawHand(question); drawAuction(question);
    const selected = session.answers.get(question.id);
    drawBidding(question, selected ?? null);
    if (selected !== undefined) showFeedback(question, selected);
    $('.turn-label').textContent = selected === undefined ? t('turn', 'Η σειρά σου') : t('answered', 'Απάντησες');
    geometry();
    const speech = `${$('#exercise-progress').textContent}. ${$('#exercise-context').textContent}. ${situation} ${question.auction.map(entry => positions[entry.seat] + ': ' + callSpeech(entry.call)).join('. ')}. ${selected === undefined ? t('turn', 'Η σειρά σου.') : t('alreadyAnswered', 'Έχεις ήδη απαντήσει.')}`;
    const heading = $('#exercise-question');
    heading.removeAttribute('aria-label');
    if (focus) {
      if (voiceEnabled()) heading.setAttribute('aria-label', speech);
      heading.focus({ preventScroll: true });
    } else announce(speech);
  }
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => { mode = button.dataset.mode; render(true); }));
  $('#previous-exercise').addEventListener('click', () => {
    const session = sessions[mode];
    if (session.index === 0 || session.finished) return;
    session.index--;
    render(true);
    $('#exercise-question').scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  $('#forward-exercise').addEventListener('click', () => {
    const session = sessions[mode];
    if (session.index >= session.furthestIndex || session.finished) return;
    session.index++;
    render(true);
    $('#exercise-question').scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  $('#next-exercise').addEventListener('click', () => {
    const session = sessions[mode];
    if (session.index + 1 < session.questions.length) session.index++; else session.finished = true;
    render(true);
    (session.finished ? summary : $('#exercise-question')).scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  $('#continue-responses').addEventListener('click', () => { mode = 'response'; render(true); $('#exercise-question').scrollIntoView({ block: 'start', behavior: 'instant' }); });
  $('#restart-exercises').addEventListener('click', () => { sessions[mode] = start(mode); render(true); });
  // As on the mobile table: inspect under the finger, submit on release.
  let touchCall = null;
  let touchPointer = null;
  const preview = node('div', { class: 'exercise-bid-preview', 'aria-hidden': 'true', hidden: '' });
  $('.exercise-bidding-area').append(preview);
  const inspectTouch = event => {
    const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('button[data-call]');
    touchCall = hit && bidding.contains(hit) && !hit.disabled ? hit.dataset.call : null;
    preview.hidden = !touchCall;
    if (!touchCall) return;
    const rect = hit.getBoundingClientRect();
    const bounds = $('.exercise-bidding-area').getBoundingClientRect();
    preview.textContent = callLabel(touchCall);
    preview.style.color = touchCall === 'PASS' ? '#2e7d32' : touchCall === 'X' ? '#c62828' : COLORS[touchCall.slice(1)] || '#0a3c6a';
    preview.style.width = rect.width * 1.60 + 'px';
    preview.style.height = rect.height * 1.60 + 'px';
    preview.style.left = Math.max(0, Math.min(bounds.width - rect.width * 1.60, rect.left - bounds.left - rect.width * .30)) + 'px';
    preview.style.top = rect.top - bounds.top - rect.height * .80 + 'px';
  };
  bidding.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || window.innerWidth >= 768 || sessions[mode].answers.has(current().id)) return;
    event.preventDefault(); touchPointer = event.pointerId;
    bidding.setPointerCapture(event.pointerId); inspectTouch(event);
  });
  bidding.addEventListener('pointermove', event => { if (event.pointerId === touchPointer) { event.preventDefault(); inspectTouch(event); } });
  bidding.addEventListener('pointerup', event => {
    if (event.pointerId !== touchPointer) return;
    event.preventDefault(); inspectTouch(event);
    const call = touchCall; touchPointer = null; touchCall = null; preview.hidden = true;
    if (bidding.hasPointerCapture(event.pointerId)) bidding.releasePointerCapture(event.pointerId);
    if (call) select(call);
  });
  bidding.addEventListener('pointercancel', () => { touchPointer = null; touchCall = null; preview.hidden = true; });
  new ResizeObserver(geometry).observe(table);
  window.addEventListener('resize', geometry);
  document.fonts?.ready.then(geometry);
  render();
}
if (typeof document !== 'undefined') initializeExercises();
