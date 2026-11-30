const gallery = document.querySelector('.gallery');
const sheets = [...gallery.querySelectorAll('.sheet')];
const indexLinks = [...document.querySelectorAll('.index a')];
const desktop = matchMedia('(min-width: 761px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentSheet = 0;
let scheduled = false;

function updateIndex() {
  scheduled = false;
  const bounds = sheets.map(sheet => sheet.getBoundingClientRect());
  if (desktop.matches) {
    const center = gallery.clientWidth / 2;
    currentSheet = bounds.reduce((best, rect, i) => {
      const distance = Math.abs(rect.left + rect.width / 2 - center);
      const previous = Math.abs(bounds[best].left + bounds[best].width / 2 - center);
      return distance < previous ? i : best;
    }, 0);
  } else {
    currentSheet = Math.max(0, bounds.findLastIndex(rect => rect.top <= innerHeight / 3));
  }
  indexLinks.forEach((link, i) => {
    if (i === currentSheet) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleIndex() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateIndex);
}
gallery.addEventListener('scroll', scheduleIndex, { passive: true });
window.addEventListener('scroll', scheduleIndex, { passive: true });
window.addEventListener('resize', scheduleIndex);
window.addEventListener('pageshow', scheduleIndex);
gallery.addEventListener('keydown', event => {
  if (event.target !== gallery || !desktop.matches) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const step = event.key === 'ArrowRight' ? 1 : -1;
  const next = Math.min(sheets.length - 1, Math.max(0, currentSheet + step));
  sheets[next].scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});

const question = document.querySelector('#sample-query');
const passage = document.querySelector('#passage');
const samples = {
  college: ['Built a college management backend in Spring Boot with ', '25+ REST endpoints', ' and 11+ PostgreSQL entities.'],
  jobs: ['Collected listings from LinkedIn and TimesJobs, removed duplicates and ranked jobs against resume text using ', 'TF-IDF and cosine similarity', '.'],
  tasks: ['Built a TCP server that assigned arithmetic tasks to connected workers in ', 'round-robin order', ' and used threads to run tasks concurrently.']
};
question.hidden = false;
document.querySelector('label[for="sample-query"]').hidden = false;
question.addEventListener('change', () => {
  const [before, match, after] = samples[question.value];
  const mark = document.createElement('mark');
  mark.textContent = match;
  passage.replaceChildren(before, mark, after);
});

const assignButton = document.querySelector('#send');
const assignments = document.querySelector('#assignments');
const dispatchStatus = document.querySelector('#dispatch-status');
let task = assignments.rows.length;
assignButton.hidden = false;
assignButton.addEventListener('click', () => {
  const worker = task % 3;
  task += 1;
  const row = assignments.insertRow();
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = String(task).padStart(2, '0');
  row.append(label);
  for (let column = 0; column < 3; column += 1) {
    const cell = row.insertCell();
    if (column === worker) {
      const dot = document.createElement('span');
      dot.textContent = '●';
      dot.setAttribute('role', 'img');
      dot.setAttribute('aria-label', 'assigned');
      cell.append(dot);
    }
  }
  assignments.deleteRow(0);
  dispatchStatus.textContent = 'Task ' + task + ' assigned to worker ' + (worker + 1);
});

const copy = document.querySelector('#copy');
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  let resetCopy;
  copy.addEventListener('click', async () => {
    clearTimeout(resetCopy);
    try {
      await navigator.clipboard.writeText(document.querySelector('footer a').textContent);
      copy.textContent = 'Copied';
      document.querySelector('#copied').textContent = 'Email address copied';
    } catch {
      document.querySelector('#copied').textContent = 'Select the email address to copy it';
      copy.textContent = 'Select address';
    }
    resetCopy = setTimeout(() => {
      copy.textContent = 'Copy';
      document.querySelector('#copied').textContent = '';
    }, 2400);
  });
}

