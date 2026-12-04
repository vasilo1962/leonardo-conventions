const controls = [...document.querySelectorAll('input[name="rkcb-variant"]')];
const details = document.getElementById('rkcb-details');
const variants = [...document.querySelectorAll('[data-rkcb-variant]')];
const announcement = document.getElementById('rkcb-selection-status');
const laterLinks = [...document.querySelectorAll('nav a')].filter(link => ['#examples', '#responses', '#attention'].includes(link.getAttribute('href')));

function applySelection(value) {
  const selected = value === '0314' || value === '1430';
  for (const element of variants) element.hidden = element.dataset.rkcbVariant !== value;
  details.hidden = !selected;
  for (const link of laterLinks) {
    if (selected) {
      link.removeAttribute('aria-disabled');
      link.removeAttribute('tabindex');
    } else {
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('tabindex', '-1');
    }
  }
  if (selected) {
    details.dataset.rkcbSelected = value;
    announcement.textContent = `Επιλέχθηκε η εκδοχή ${value}. Τα παραδείγματα και οι συνέχειες ακολουθούν την επιλογή σου.`;
  }
}

for (const control of controls) control.addEventListener('change', () => {
  if (control.checked) applySelection(control.value);
});
for (const link of laterLinks) link.addEventListener('click', event => {
  if (details.hidden) {
    event.preventDefault();
    controls[0]?.focus();
  }
});
// Respect native radio state when the browser restores the page from history.
const requestedVariant = new URLSearchParams(window.location.search).get('variant');
if (requestedVariant === '0314' || requestedVariant === '1430') {
  for (const control of controls) control.checked = control.value === requestedVariant;
}
applySelection(controls.find(control => control.checked)?.value);
window.addEventListener('pageshow', () => applySelection(controls.find(control => control.checked)?.value));
