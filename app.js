// ---------- DOM ----------
const tabs = [...document.querySelectorAll('.tab')];
const title = document.querySelector('h1');
const credits = document.querySelector('.credits');
const grid = document.querySelector('.grid');
// XML을 읽은 뒤에 채웁니다.
let repos = [];
let toggles = [];

// ---------- Load list ----------
function createToggle(section) {
  const button = document.createElement('button');
  button.className = 'section-toggle';
  button.type = 'button';
  button.dataset.group = section.getAttribute('group');
  button.dataset.section = section.id;
  button.setAttribute('aria-expanded', String(section.getAttribute('open') === 'true'));
  const line = document.createElement('span');
  line.setAttribute('aria-hidden', 'true');
  button.append(line, section.getAttribute('title'));
  return button;
}

function createRepo(item, section) {
  const link = document.createElement('a');
  link.className = 'repo';
  link.dataset.group = section.getAttribute('group');
  link.dataset.section = section.id;
  const status = item.getAttribute('status');
  if (status) link.dataset.status = status;
  const rating = item.getAttribute('rating');
  if (rating) link.dataset.rating = rating;
  link.setAttribute('href', item.getAttribute('href'));
  // 이름은 <repo> 바로 안의 글자만 사용합니다 (<warning> 내용은 제외).
  link.textContent = [...item.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE).map((node) => node.textContent).join('').trim();
  const warning = item.querySelector('warning');
  if (warning) link.dataset.warning = warning.textContent.trim();
  return link;
}

async function loadXml(file) {
  const response = await fetch(file, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
  if (xml.querySelector('parsererror')) throw new Error(`${file}: XML 문법 오류`);
  return xml;
}

async function loadList() {
  const xml = await loadXml('data/repos.xml');
  xml.querySelectorAll('section').forEach((section) => {
    grid.append(createToggle(section));
    section.querySelectorAll('repo').forEach((item) => grid.append(createRepo(item, section)));
  });
  repos = [...grid.querySelectorAll('.repo')];
  toggles = [...grid.querySelectorAll('.section-toggle')];
}

async function loadCredits() {
  const xml = await loadXml('data/credits.xml');
  const rows = [...xml.querySelectorAll('credit')].map((item) => {
    const row = document.createElement('div');
    row.className = 'credit-row';
    const works = document.createElement('span');
    works.textContent = item.getAttribute('works');
    const link = document.createElement('a');
    link.href = item.getAttribute('href');
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = item.textContent.trim();
    row.append(works, link);
    return row;
  });
  // 맨 아래 제작 문구보다 위에 넣습니다.
  credits.prepend(...rows);
}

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
  const { rating } = repo.dataset;
  if (rating) {
    // span은 .thumb span 스타일이 적용되므로 b를 사용합니다.
    const badge = document.createElement('b');
    badge.className = 'rating';
    badge.dataset.rating = rating;
    badge.textContent = rating === 'all' ? '전체' : rating;
    badge.title = rating === 'all' ? '전체 이용가' : `${rating}세 이용가`;
    thumb.append(badge);
  }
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

// 버튼이 나중에 생기므로 grid에서 클릭을 받습니다.
grid.addEventListener('click', (event) => {
  const button = event.target.closest('.section-toggle');
  if (!button) return;
  const open = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!open));
  render();
});

// ---------- Warning dialog ----------
const dialog = document.querySelector('.warning-dialog');
const proceed = dialog.querySelector('.proceed');

function confirmWarning(event) {
  const link = event.target.closest('.repo[data-warning]');
  // 오른쪽 클릭은 그대로 둡니다.
  if (!link || event.button === 2) return;
  event.preventDefault();
  dialog.querySelector('p').textContent = link.dataset.warning;
  proceed.href = link.getAttribute('href');
  dialog.showModal();
}

grid.addEventListener('click', confirmWarning);
grid.addEventListener('auxclick', confirmWarning); // 휠 클릭
dialog.querySelector('.cancel').addEventListener('click', () => dialog.close());
// 닫아 두어야 뒤로 가기 했을 때 창이 남지 않습니다.
proceed.addEventListener('click', () => dialog.close());

// ---------- Init ----------
tabs.forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.tab)));

try {
  await loadList();
  repos.forEach(addThumbnail);
  randomizeColors();
} catch (error) {
  console.error(error);
  grid.append('목록을 불러오지 못했습니다.');
}
grid.append(emptySlot);
setTab(currentTab);

// 크레딧을 못 읽어도 게임 목록은 그대로 동작합니다.
loadCredits().catch((error) => {
  console.error(error);
  credits.prepend('크레딧을 불러오지 못했습니다.');
});