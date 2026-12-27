// ---------- DOM ----------
const tabs = [...document.querySelectorAll('.tab')];
const title = document.querySelector('h1');
const credits = document.querySelector('.credits');
const grid = document.querySelector('.grid');
const repos = [...document.querySelectorAll('.repo')];
const toggles = [...document.querySelectorAll('.section-toggle')];

// ---------- Thumbnails ----------
// img/<링크의 마지막 이름>.png (또는 .jpg, .webp)
const EXTENSIONS = ['png', 'jpg', 'webp'];

function addThumbnail(repo) {
  const name = repo.getAttribute('href').split('/').pop();
  const label = document.createElement('span');
  label.className = 'name';
  label.textContent = repo.textContent;

  const thumb = document.createElement('span');
  thumb.className = 'thumb';
  const fallback = document.createElement('span');
  fallback.textContent = 'NO THUMBNAIL';
  const img = new Image();
  img.alt = '';
  let i = 0;
  img.onload = () => {
    fallback.hidden = true;
  };
  img.onerror = () => {
    if (++i < EXTENSIONS.length) img.src = `img/${name}.${EXTENSIONS[i]}`;
    else img.remove();
  };
  img.src = `img/${name}.${EXTENSIONS[i]}`;
  thumb.append(fallback, img);
  repo.replaceChildren(thumb, label);
}

// ---------- Colors ----------
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// h: 0-360, s/l: 0-1 -> [r, g, b] in 0-1
function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

function randomizeColors() {
  const base = Math.random() * 360;
  const order = shuffle(repos.map((_, i) => i));
  repos.forEach((mover, i) => {
    const hue = (base + order[i] * (360 / repos.length) + (Math.random() * 30 - 15) + 360) % 360;
    const sat = 60 + Math.random() * 30;
    const light = 45 + Math.random() * 35;
    const [r, g, b] = hslToRgb(hue, sat / 100, light / 100);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b; // approximate perceived brightness
    const { style } = mover;
    style.setProperty('--btn-bg', `hsl(${hue.toFixed(0)} ${sat.toFixed(0)}% ${light.toFixed(0)}%)`);
    style.setProperty('--btn-fg', luma > 0.6 ? '#171717' : '#ffffff');
  });
}

// ---------- Empty slot ----------
// 목록 끝에 점선 빈 버튼을 하나만 둡니다.
const emptySlot = document.createElement('div');
emptySlot.className = 'empty';
emptySlot.setAttribute('aria-hidden', 'true');
emptySlot.textContent = '+';
grid.append(emptySlot);

// ---------- Tabs & sections ----------
let currentTab = 'games';

// Show what belongs to the current tab, minus closed sections
function render() {
  const closed = new Set(toggles.filter((button) => button.getAttribute('aria-expanded') === 'false').map((button) => button.dataset.section));
  toggles.forEach((button) => { button.hidden = button.dataset.group !== currentTab; });
  repos.forEach((repo) => {
    repo.hidden = repo.dataset.group !== currentTab || closed.has(repo.dataset.section);
  });
}

function setTab(name) {
  currentTab = name;
  const showingCredits = name === 'credits';
  tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
  title.hidden = showingCredits;
  credits.hidden = !showingCredits;
  grid.hidden = showingCredits;
  render();
}

toggles.forEach((button) => {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    render();
  });
});

// ---------- Init ----------
tabs.forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.tab)));
repos.forEach(addThumbnail);
randomizeColors();
setTab(currentTab);