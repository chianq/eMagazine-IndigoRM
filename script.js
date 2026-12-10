const magazine = document.querySelector('.magazine');
const hero = document.querySelector('.hero');
const intro = document.querySelector('.intro');
const readingNav = document.querySelector('.reading-nav');
const readingMenu = readingNav.querySelector('details');
const readingToggle = readingMenu.querySelector('summary');
const readingLabel = readingMenu.querySelector('.reading-label');
const readingMeter = readingNav.querySelector('.reading-meter');
const readingLinks = [...readingMenu.querySelectorAll('a')];
const chapters = readingLinks.map(link => document.getElementById(link.hash.slice(1)));
let frame = 0;
let activeChapter = -2;
let heroScrollOffset = -1;
const heroMotion = matchMedia('(prefers-reduced-motion: no-preference)');
const compactHero = matchMedia('(max-width: 960px)');

function sizeMagazine() {
  const width = document.documentElement.clientWidth;
  const mobileLayout = window.matchMedia('(max-width: 960px)').matches;
  const scale = mobileLayout ? 1 : Math.min(1, width / 1440);
  const styles = document.documentElement.style;
  const heroWidth = Math.min(width, 760, Math.max(220, (window.innerHeight - 150) * 1.52));
  styles.setProperty('--desktop-scale', scale);
  styles.setProperty('--hero-art-scale', heroWidth / 1440);
  styles.setProperty('--bleed-gutter', `${Math.max(0, (width - 1440) / 2)}px`);
  styles.setProperty('--viewport-in-design', `${window.innerHeight / scale}px`);
}

function updateReading() {
  frame = 0;
  const {clientHeight, scrollHeight} = document.documentElement;
  const readingLine = clientHeight * .26;
  const introTop = intro.getBoundingClientRect().top;
  const heroScrollLimit = compactHero.matches ? 12 : 18;
  const nextHeroOffset = heroMotion.matches
    ? Math.max(0, Math.min(window.scrollY * .085, heroScrollLimit))
    : 0;
  if (nextHeroOffset !== heroScrollOffset) {
    heroScrollOffset = nextHeroOffset;
    hero.style.setProperty('--hero-scroll-offset', `${heroScrollOffset}px`);
  }
  const readingDistance = readingLine - introTop;
  const remainingScroll = scrollHeight - clientHeight - window.scrollY;
  const progress = Math.max(0, Math.min(1, readingDistance / Math.max(1, readingDistance + remainingScroll)));
  readingNav.hidden = introTop > clientHeight * .45;
  if (readingNav.hidden) readingMenu.open = false;
  readingMeter.style.setProperty('--progress', progress);
  readingMeter.setAttribute('aria-valuenow', Math.round(progress * 100));

  const current = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= readingLine);
  if (current !== activeChapter) {
    activeChapter = current;
    readingLabel.textContent = current < 0
      ? 'Mục lục'
      : `Chương ${current + 1} · ${readingLinks[current].querySelector('strong').textContent}`;
    readingLinks.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
}

function scheduleReadingUpdate() {
  if (!frame) frame = requestAnimationFrame(updateReading);
}

document.addEventListener('pointerdown', event => {
  if (readingMenu.open && !readingMenu.contains(event.target)) readingMenu.open = false;
});
readingMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && readingMenu.open) {
    readingMenu.open = false;
    readingToggle.focus();
  }
});
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = document.getElementById(link.hash.slice(1));
  if (!destination) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  readingMenu.open = false;
  destination.focus({preventScroll: true});
  destination.scrollIntoView({block: 'start'});
});

sizeMagazine();
updateReading();
window.addEventListener('scroll', scheduleReadingUpdate, {passive: true});
window.addEventListener('resize', () => {
  sizeMagazine();
  scheduleReadingUpdate();
});
window.addEventListener('pageshow', scheduleReadingUpdate);
heroMotion.addEventListener('change', scheduleReadingUpdate);
new ResizeObserver(scheduleReadingUpdate).observe(magazine);
new IntersectionObserver(([entry]) => {
  hero.classList.toggle('hero-visible', entry.isIntersecting && entry.intersectionRatio >= .35);
}, {threshold: .35}).observe(hero);

const playerElements = [...document.querySelectorAll('.audio-player')];
const players = playerElements.map(element => element.querySelector('audio'));
const elapsed = seconds => {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
};

for (const element of playerElements) {
  const audio = element.querySelector('audio');
  const toggle = element.querySelector('.audio-toggle');
  const status = element.querySelector('.audio-status');
  const seek = element.querySelector('.audio-seek');
  const timeNow = element.querySelector('.audio-current');
  const timeEnd = element.querySelector('.audio-duration');
  const title = element.dataset.track;

  let request = 0;
  let messageTimer;

  function showMessage(text = '') {
    clearTimeout(messageTimer);
    status.textContent = text;
    status.hidden = !text;
    if (text) messageTimer = setTimeout(showMessage, 3000);
  }

  function reflectPlayback() {
    const playing = !audio.paused && !audio.ended;
    const action = playing ? 'Tạm dừng' : 'Phát';
    toggle.setAttribute('aria-label', `${action} ${title}`);
    toggle.classList.toggle('is-playing', playing);
  }

  function reflectTime() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    seek.disabled = !duration;
    seek.max = duration;
    seek.value = audio.currentTime;
    seek.style.setProperty('--played', `${duration ? audio.currentTime / duration * 100 : 0}%`);
    seek.setAttribute('aria-valuetext', `${elapsed(audio.currentTime)} / ${elapsed(duration)}`);
    timeNow.textContent = elapsed(audio.currentTime);
    timeEnd.textContent = elapsed(duration);
  }

  async function playTrack() {
    const attempt = ++request;
    showMessage();
    try {
      const pending = audio.play();
      players.forEach(other => { if (other !== audio) other.pause(); });
      await pending;
    } catch (error) {
      if (attempt === request && error.name !== 'AbortError') {
        showMessage('Không phát được bài nhạc này.');
      }
    }
    reflectPlayback();
  }

  toggle.addEventListener('click', () => {
    if (audio.paused || audio.ended) playTrack();
    else {
      request++;
      audio.pause();
    }
  });

  seek.addEventListener('input', () => {
    if (!seek.disabled) {
      audio.currentTime = Number(seek.value);
      reflectTime();
    }
  });
  for (const name of ['play', 'playing', 'pause', 'ended', 'emptied']) audio.addEventListener(name, reflectPlayback);
  for (const name of ['timeupdate', 'durationchange', 'loadedmetadata', 'emptied', 'ended']) audio.addEventListener(name, reflectTime);
  audio.src = element.dataset.audio;
}


const coverStage = document.querySelector('.cover-stage');
const coverHotspot = coverStage.querySelector('.cover-hotspot');
const blueDetail = coverStage.querySelector('.cover-blue');
const coverFigure = coverStage.closest('figure');
const albumCredit = coverFigure.querySelector('.cover-credit-cover');
const blueCredit = coverFigure.querySelector('.cover-credit-blue');
const coverHint = coverFigure.querySelector('.cover-hint');
let coverHovered = false;
let coverPinned = false;

function renderCover() {
  const zoomed = coverHovered || coverPinned;
  coverStage.classList.toggle('is-zoomed', zoomed);
  coverStage.classList.toggle('is-pinned', coverPinned);
  coverHotspot.setAttribute('aria-pressed', String(zoomed));
  blueDetail.setAttribute('aria-hidden', String(!zoomed));
  coverFigure.classList.toggle('is-zoomed', zoomed);
  albumCredit.setAttribute('aria-hidden', String(zoomed));
  blueCredit.setAttribute('aria-hidden', String(!zoomed));
  coverHint.setAttribute('aria-hidden', String(zoomed));
  coverHotspot.setAttribute('aria-label', zoomed ? 'Trở về bìa Indigo' : 'Xem cận cảnh bức Blue của Yun Hyungkeun');
}

coverHotspot.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') {
    coverHovered = true;
    renderCover();
  }
});
coverHotspot.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse') {
    coverHovered = false;
    renderCover();
  }
});
coverHotspot.addEventListener('click', event => {
  if (event.detail === 0 || event.pointerType !== 'mouse') {
    coverPinned = !coverPinned;
    coverHovered = false;
    renderCover();
  }
});
coverHotspot.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    coverPinned = false;
    coverHovered = false;
    renderCover();
  }
});
coverHotspot.addEventListener('blur', () => {
  if (coverPinned) {
    coverPinned = false;
    renderCover();
  }
});

const coverHintObserver = new IntersectionObserver(([entry]) => {
  coverStage.classList.toggle('draw-attention', entry.isIntersecting && entry.intersectionRatio >= .35);
}, {threshold: .35});
coverHintObserver.observe(coverStage);

const editorialSelectors = {
  rise: [
    '.intro .lead-copy',
    '.intro-caption',
    '.chapter-header p:has(+ h2)',
    '.chapter-opening > p',
    '.painting-copy',
    '.collage-column > p',
    '.track-label',
    '.track-columns p:not(.audio-panel p)',
    '.portrait-quote-copy p + p',
    '.no2-copy > p',
    '.no2-quote p:not(.no2-quote-text)',
    '.epilogue-intro',
    '.epilogue-quote p + p',
    '.epilogue-row > p',
    '.closing-row > div:last-child > p',
    '.footer-credits'
  ],
  photo: [
    '.intro-lead > :not(.lead-copy)',
    '.intro-figure > :has(img)',
    '.chapter-card',
    '.chapter-header > :first-child',
    '.cover-inspect',
    '.portrait-quote-image',
    '.portrait-quote-copy > :first-child',
    '.collage-column > div:has(img)',
    '.track-column [role="heading"]',
    '.flower-strips',
    '.change-collage',
    '.audio-panel',
    '.no2-art > .no2-title, .no2-art > .no2-photo',
    '.no2-player',
    '.no2-quote .quote-rule, .no2-quote-line > div',
    '.epilogue-ear',
    '.epilogue-denim',
    '.epilogue-quote-mark',
    '.epilogue-row > div:has(img)',
    '.resource-card',
    '.footer-wordmark'
  ],
  title: ['.chapter-header h2'],
  lines: [
    '.portrait-quote-copy p:first-child',
    '.no2-quote-text',
    '.epilogue-quote p:first-of-type'
  ]
};

function prepareEditorialLines(target) {
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const words = [];

  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    for (const token of node.data.match(/\s+|\S+/gu) || []) {
      if (!token.trim()) {
        fragment.append(token);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'editorial-line-word';
      word.textContent = token;
      fragment.append(word);
      words.push(word);
    }
    node.replaceWith(fragment);
  }
  return words;
}

function setEditorialLineDelays(words) {
  let lineTop = -Infinity;
  let line = -1;
  for (const word of words) {
    const top = word.getBoundingClientRect().top;
    if (Math.abs(top - lineTop) > 7) {
      lineTop = top;
      line++;
    }
    word.style.setProperty('--line-delay', `${line * 120}ms`);
  }
}

const editorialReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (!editorialReducedMotion.matches && 'IntersectionObserver' in window) {
  const wordsByTarget = new WeakMap();
  const editorialEntered = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target;
      const words = wordsByTarget.get(target);
      if (words) setEditorialLineDelays(words);
      target.classList.remove('editorial-waiting');
      observer.unobserve(target);
    }
  }, {threshold: .08});

  for (const [effect, selectors] of Object.entries(editorialSelectors)) {
    for (const target of document.querySelectorAll(selectors.join(', '))) {
      if (target.getBoundingClientRect().top < innerHeight) continue;
      if (effect === 'lines') wordsByTarget.set(target, prepareEditorialLines(target));
      target.classList.add(`editorial-${effect}`, 'editorial-waiting');
      editorialEntered.observe(target);
    }
  }
}
