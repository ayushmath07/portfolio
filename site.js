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
    if (!reducedMotion.matches) {
      bounds.forEach((rect, i) => {
        const offset = (rect.left + rect.width / 2 - center) / rect.width;
        const distance = Math.min(1, Math.abs(offset));
        sheets[i].style.setProperty('--sheet-scale', (1 - 0.014 * distance).toFixed(5));
      });
    }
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

// Keep native scrolling as the position source so links, focus and swipes
// all navigate the same gallery. Ease only vertical wheel input on desktop.
let wheelFrame = 0;
let wheelTarget = 0;
let wheelPosition = 0;
let frameTime = 0;

function stopWheel() {
  cancelAnimationFrame(wheelFrame);
  wheelFrame = 0;
}

function advanceWheel(time) {
  const elapsed = Math.min(time - frameTime, 50);
  frameTime = time;
  const remaining = wheelTarget - wheelPosition;
  if (Math.abs(remaining) < 0.6) {
    gallery.scrollLeft = wheelTarget;
    wheelFrame = 0;
    return;
  }
  wheelPosition += remaining * (1 - Math.exp(-elapsed / 65));
  gallery.scrollLeft = wheelPosition;
  wheelFrame = requestAnimationFrame(advanceWheel);
}

window.addEventListener('wheel', event => {
  if (!desktop.matches || event.ctrlKey || event.shiftKey || !event.deltaY ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      event.target.closest('select, textarea, input')) {
    stopWheel();
    return;
  }
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
  const distance = event.deltaY * unit;
  const position = gallery.scrollLeft;
  const maximum = gallery.scrollWidth - gallery.clientWidth;
  if ((distance < 0 && position <= 0) || (distance > 0 && position >= maximum - 1)) {
    stopWheel();
    return;
  }

  event.preventDefault();
  if (!wheelFrame || distance * (wheelTarget - position) < 0) {
    wheelTarget = position;
    wheelPosition = position;
  }
  wheelTarget = Math.max(0, Math.min(maximum, wheelTarget + distance));
  if (reducedMotion.matches) {
    gallery.scrollLeft = wheelTarget;
  } else if (!wheelFrame) {
    frameTime = performance.now();
    wheelFrame = requestAnimationFrame(advanceWheel);
  }
}, { passive: false });

for (const type of ['pointerdown', 'keydown', 'resize', 'hashchange', 'focusin']) {
  window.addEventListener(type, stopWheel, { capture: true, passive: true });
}
reducedMotion.addEventListener('change', stopWheel);

const themeButton = document.querySelector('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#161715' : '#eaeae6';
}
applyTheme(document.documentElement.dataset.theme);
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  savedTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(savedTheme);
  try { localStorage.setItem('portfolio-theme', savedTheme); } catch {}
});
systemTheme.addEventListener('change', event => {
  if (!savedTheme) applyTheme(event.matches ? 'dark' : 'light');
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

