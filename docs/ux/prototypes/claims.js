// Shared by every prototype, so the judge compares designs and not wording.
// Bands, sides and groups come from data/; the short wording is a draft for the owner to validate.
// kind: how strong this type of clue is to begin with. 3 can be re-checked, 2 an account, 0 nobody could open it.
// shaky: read and sorted, but the engine found it could not back the claim up. Same mark on either side.
// group: clues with the same letter share a root, so together they count as one.
const REPO = 'https://github.com/JoshCentner/truthseeker';
const ZIP = REPO + '/archive/refs/heads/main.zip';
const MEANS = {
  Doubtful: 'The clues lean against it.',
  Contested: 'The clues don’t settle it.',
  Unsupported: 'Nothing solid backs it up. That doesn’t prove it false.',
};
const CLAIMS = [
  { id: 'wall', name: 'Great Wall from space', text: 'You can see the Great Wall of China from space with your own eyes.', band: 'Doubtful',
    why: 'An astronaut needed a powerful lens to photograph it. The maths says you’d need eyes nearly 8 times sharper.',
    clues: [
      { side: 'against', icon: 'photo', name: 'Astronaut’s photo', say: 'Taken from the space station. NASA says the wall is hard or impossible to see without a powerful lens.', kind: 3, group: 'a', url: 'https://www.nasa.gov/image-article/great-wall/' },
      { side: 'against', icon: 'maths', name: 'Eyesight maths', say: 'To spot it you’d need eyes about 7.7 times sharper than normal. Anyone can redo the sum.', kind: 3, group: 'b', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3972694' },
      { side: 'neither', icon: 'dish', name: 'Satellite picture', say: 'A camera took it, not a person. So it can’t tell us what eyes can see.', kind: 3, group: 'c', url: 'https://earthobservatory.nasa.gov/images/1455/great-wall-of-china' },
      { side: 'neither', icon: 'shut', name: 'A paper we couldn’t open', say: 'Nobody here could read it, so it counts for nothing.', kind: 0, group: 'd', url: 'https://www.tandfonline.com/doi/pdf/10.1080/10824000609480619' },
    ] },
  { id: 'eighty', name: '80 people, 80% of wealth', text: 'In 2016, 80 people owned 80% of the world’s wealth.', band: 'Doubtful',
    why: 'The reports say those 80 people owned under 1%. That is as much as the poorest half of the world, not 80% of everything.',
    clues: [
      { side: 'against', icon: 'report', name: 'Oxfam report, 2015', say: 'The richest 80 own as much as the poorest half, which is under 1% of all wealth.', kind: 3, group: 'a', url: 'https://www.oxfam.org/' },
      { side: 'against', icon: 'report', name: 'Oxfam report, 2016', say: 'It counts 62 people owning as much as the poorest half.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/62-people-own-same-half-world-reveals-oxfam-davos-report' },
      { side: 'against', icon: 'lens', name: 'PolitiFact check, 2016', say: 'The richest 80 held under 0.76% of all personal wealth.', kind: 3, group: 'a', url: 'https://www.politifact.com/' },
      { side: 'neither', icon: 'report', name: 'Oxfam report, 2017', say: 'It counts 8 men, a different question from this claim.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/just-8-men-own-same-wealth-half-world' },
    ] },
  { id: 'both', name: '80 people, then 8 people', text: 'In 2016, 80% of the world’s wealth was owned by 80 people. In 2026 it is owned by 8.', band: 'Doubtful',
    why: 'Both halves of this claim are doubtful, so the whole claim is too.', clues: [], parts: ['eighty', 'eight'] },
  { id: 'eight', name: '8 people, 80% of wealth', text: 'In 2026, 8 people own 80% of the world’s wealth.', band: 'Doubtful',
    why: 'Even a generous sum puts the richest 8 at 22% at most, and the real share is far lower.',
    clues: [
      { side: 'against', icon: 'report', name: 'Oxfam Hong Kong, 2026', say: 'The richest 8 hold about $4 trillion at most. Billionaires alone hold $18.3 trillion.', kind: 2, group: 'a', url: 'https://www.oxfam.org.hk/' },
      { side: 'neither', icon: 'report', name: 'Bank wealth report, 2026', say: 'It covers all the world’s wealth but doesn’t single out 8 people.', kind: 3, group: 'b', url: 'https://www.ubs.com/' },
      { side: 'neither', icon: 'report', name: 'Oxfam report, 2017', say: 'It is about 2016, not 2026.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/just-8-men-own-same-wealth-half-world' },
    ] },
  { id: 'half16', name: 'Richest vs poorest half, 2016', text: 'In 2016, fewer than 100 people owned as much as the poorest half of the world.', band: 'Contested',
    why: 'Two reports say yes, but they use the same estimates, and one update cut the count from 62 people to 9. That’s too shaky to settle it.',
    clues: [
      { side: 'for', shaky: true, icon: 'report', name: 'Oxfam report, 2016', say: 'It counts 62 people owning as much as the poorest half.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/62-people-own-same-half-world-reveals-oxfam-davos-report' },
      { side: 'for', shaky: true, icon: 'report', name: 'Oxfam report, 2017', say: 'It counts 8 men. It also says last year’s 62 should have been 9.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/just-8-men-own-same-wealth-half-world' },
    ] },
  { id: 'half26', name: 'Richest vs poorest half, 2026', text: 'In 2026, fewer than 100 people own as much as the poorest half of the world.', band: 'Unsupported',
    why: 'The only report that fits is about 2016. That is too old to back up a claim about 2026.',
    clues: [
      { side: 'for', shaky: true, icon: 'report', name: 'Oxfam report, 2017', say: 'It fits the claim, but it measured 2016.', kind: 3, group: 'a', url: 'https://www.oxfam.org/en/press-releases/just-8-men-own-same-wealth-half-world' },
      { side: 'neither', icon: 'report', name: 'Oxfam Hong Kong, 2026', say: 'It is about 2026 but doesn’t give this count.', kind: 2, group: 'a', url: 'https://www.oxfam.org.hk/' },
    ] },
  { id: 'half', name: 'Richest vs poorest half, both years', text: 'Fewer than 100 people owned as much as the poorest half of the world in 2016, and still do in 2026.', band: 'Unsupported',
    why: 'It needs both years to hold. The 2026 half has nothing solid behind it.', clues: [], parts: ['half16', 'half26'] },
];
const HOW = [
  { icon: 'pen', name: 'Write it down', say: 'Say exactly what is being checked.' },
  { icon: 'lens', name: 'Look for clues', say: 'For it and against it.' },
  { icon: 'scale', name: 'Weigh each one', say: 'A photo or a sum beats “someone told me”.' },
  { icon: 'twins', name: 'Spot the copycats', say: 'Ten copies of one story count once.' },
  { icon: 'book', name: 'Follow the rules', say: 'Fixed rules pick the answer. An AI doesn’t.' },
  { icon: 'eye', name: 'Show the working', say: 'Anyone can check it and suggest a fix.' },
];
const SIDES = { against: 'Against', for: 'For', neither: 'Can’t tell' };
const HAND = 'An example, checked by hand.';
const OFF = 'Off on this website. To test your own, run it on your computer.';
const byId = id => CLAIMS.find(c => c.id === id);
const side = (c, s) => c.clues.filter(k => k.side === s);
const roots = list => new Set(list.map(k => k.group)).size;
const P = {
  photo: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
  maths: '<path d="M4 7h7M7.5 3.5v7M14 7h6M4 17h7M14 15h6M14 19h6"/>',
  dish: '<path d="M9 12l3-3 3 3-3 3zM8 5l3 3-3 3-3-3zM16 13l3 3-3 3-3-3zM9.500 14.500L7 17M5 15a4 4 0 0 0 4 4"/>',
  shut: '<path d="M6 3h9l4 4v14H6zM9.500 10.500l5 5M14.500 10.500l-5 5"/>',
  report: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  lens: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  scale: '<path d="M12 4v16M7 20h10M4 7h16M4 7l-2 6h5zM20 7l-3 6h5z"/>',
  twins: '<circle cx="8" cy="9" r="4"/><circle cx="16" cy="9" r="4"/><path d="M3 20c0-4 3-5 5-5M21 20c0-4-3-5-5-5M8 15h8"/>',
  book: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  eye: '<path d="M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7S5 17 2 12z"/><circle cx="12" cy="12" r="3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const icon = (n, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const $ = (s, r = document) => r.querySelector(s);

// The greyed-out box, its reason and the two links: the same words everywhere.
const offBox = () => `<div class="off"><input id="own" disabled placeholder="Test your own claim" aria-label="Test your own claim (switched off here)"><p>${OFF}</p><p class="get"><a target="_blank" rel="noopener" href="${ZIP}">Download</a><a target="_blank" rel="noopener" href="${REPO}">GitHub</a></p></div>`;

// A drop-down you can type in.
function picker(host, label, onPick, full) {
  host.classList.add('pick');
  host.innerHTML = `<input id="find" role="combobox" aria-expanded="false" aria-controls="opts" autocomplete="off" placeholder="${label}" aria-label="${label}"><ul id="opts" role="listbox" hidden></ul>`;
  const box = $('input', host), list = $('ul', host);
  const draw = () => {
    const w = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = CLAIMS.filter(c => w.every(x => (c.text + ' ' + c.name).toLowerCase().includes(x)));
    list.innerHTML = hit.map(c => `<li role="option" tabindex="0" data-id="${c.id}"><span>${full ? c.text : c.name}</span><b>${c.band}</b></li>`).join('') || '<li class="none">No claim matches. Try another word.</li>';
    list.hidden = false; box.setAttribute('aria-expanded', 'true');
  };
  const shut = () => { list.hidden = true; box.setAttribute('aria-expanded', 'false'); };
  const take = e => { const li = e.target.closest('[data-id]'); if (li) { box.value = ''; shut(); onPick(li.dataset.id); } };
  box.onfocus = box.onclick = box.oninput = draw;
  list.onclick = take;
  host.onkeydown = e => {
    if (e.key === 'Escape') return shut();
    if (e.key === 'Enter') { if (e.target === box) { const f = $('[data-id]', list); if (f) f.click(); } else take(e); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const all = [box, ...list.querySelectorAll('[data-id]')]; const i = all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); (all[i] || box).focus(); }
  };
  document.addEventListener('click', e => { if (!host.contains(e.target)) shut(); });
}
// One page; the address only remembers which view is showing, so Back works and links can be shared.
function views(show) { const go = () => { show(location.hash.slice(1)); scrollTo(0, 0); }; addEventListener('hashchange', go); go(); }
const open_ = id => { location.hash = id; };
