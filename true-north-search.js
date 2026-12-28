// Search for The True North page. Its own file: it only reads the map's names and never touches the map.
// buildIndex() turns everything the engine knows by name into one list. find() ranks that list for what was typed.
//
// Adding names later (the rooms and towers of a detailed castle, say): export a list called DETAILS from the engine.
//   export const DETAILS = [{ id: 'wf-glass-gardens', name: 'The Glass Gardens', what: 'Glasshouses', inside: 'winterfell', x: 447.1, y: 566.2, z: 12, also: ['greenhouse'], text: 'One or two sentences for the note.' }];
// id, name, x and y are needed; z is the zoom to arrive at (screen px per map unit). Nothing in this file or the page has to change.

const plainChar = c => { const q = c.normalize('NFD')[0].toLowerCase(); return /[a-z0-9]/.test(q) ? q : /['’‘`´]/.test(c) ? '' : ' '; };
// lower case, no accents, no apostrophes, single spaces; at[i] says which letter of the original each letter came from
function plain(raw) { let s = ''; const at = []; for (let i = 0; i < raw.length; i++) { const q = plainChar(raw[i]); if (!q || (q === ' ' && (!s || s.endsWith(' ')))) continue; s += q; at.push(i); } if (s.endsWith(' ')) { s = s.slice(0, -1); at.pop(); } return { s, at }; }
const norm = t => plain(String(t)).s, bare = s => s.replace(/^(the|a) (?=.)/, ''), join = s => s.replace(/ /g, '');
const SMALL = new Set('the a an of in at on and by to is it where wheres find show me go for take map please'.split(' '));

// how a name on the map reads in a result: what it is, its little drawing, and other words people use for it
const KIND = { castle: ['Castle', 'keep', 'castle keep seat'], city: ['City', 'city', 'city port'], town: ['Village', 'town', 'village town'], ruin: ['Ruin', 'ruin', 'ruin ruined abandoned'], watch: ["Castle of the Night's Watch", 'keep', 'castle keep'], inn: ['Inn', 'town', 'inn tavern'], lore: ['Landmark', 'tale', 'landmark'] };
const TOLD = { legend: 'Legend', theory: 'Reader theory', fan: 'From a fan map', show: 'Only in the TV show', game: 'From the Telltale game' };
const TOLD_MORE = { legend: 'legend myth tale story', theory: 'theory reddit guess', fan: 'fan map', show: 'tv show series hbo', game: 'telltale game' };
const CLASS = { realm: ['Region', 'land', 'region kingdom land', 0], region: ['Region', 'land', 'region kingdom land', .8], wall: ['The great wall of ice', 'wall', 'ice', 0], sea: ['Sea', 'water', 'sea ocean water', 1], bay: ['Bay', 'water', 'bay sea water', 2], wood: ['Forest', 'wood', 'forest wood woods trees', 1.5], range: ['Mountains', 'peak', 'mountains mountain hills range', 2],
  shore: ['Coast', 'coast', 'coast shore', 2.5], river: ['River', 'river', 'river stream water', 2.5], tale: ['Legend', 'tale', 'tale', 3], folk: ['Free folk', 'folk', 'people clan clans wildlings free folk', 3.5] };
const HILLS = ['Hills', 'peak', 'hills hill'], HEAD = ['Headland', 'coast', 'cape point headland coast'], ISLE = ['Island', 'coast', 'island isle'], GIFT = ["Land given to the Night's Watch", 'land', 'gift land nights watch'];
// names whose lettering style alone doesn't say what they are
const NAMED = { 'Long Lake': ['Lake', 'water', 'lake water'], 'The Barrowlands': ['Plains', 'land', 'plains barrows land'], 'The Neck': ['Marshes', 'river', 'marsh marshes swamp bog'], "Brandon's Gift": GIFT, 'The New Gift': GIFT, 'The Hornwood': ['Forest', 'wood', 'forest wood woods'], 'The Rills': ['Region', 'land', 'region land'],
  'Sea Dragon Point': HEAD, 'Cape Kraken': HEAD, 'Lorn Point': HEAD, "Storrold's Point": HEAD, Skagos: ISLE, Skane: ISLE, 'The Gorge': ['Ravine', 'river', 'gorge ravine canyon'], Crannogmen: ['People of the marshes', 'folk', 'people clan'], 'The Lonely Hills': HILLS, 'The Sheepshead Hills': HILLS,
  'The White Waste': ['Frozen waste', 'land', 'region ice snow waste'], 'The Lands of Always Winter': ['Region', 'land', 'region ice snow land'], 'The Frozen Polar Sea': ['Imagined sea', 'water', 'sea ocean ice'], 'Garden of the Great Other': ['From a fan map', 'tale', 'garden fan map'] };
const LIES = { 'The Sunset Sea': 'west of Westeros', 'The Narrow Sea': 'east of Westeros', 'The Summer Sea': 'south of Dorne', 'The Shivering Sea': 'beyond the Wall', 'The Frozen Polar Sea': 'past the White Waste', 'The Wall': 'from the Gorge to the Bay of Seals', 'The Gorge': 'at the western end of the Wall', 'Lorn Point': 'the Frozen Shore', 'Bay of Ice': 'between the Frozen Shore and the North', 'Bay of Seals': 'at the eastern end of the Wall', 'Garden of the Great Other': 'the Lands of Always Winter', "the ice dragons' range": 'the Shivering Sea', Skane: 'north of Skagos', Skagos: 'at the mouth of the Bay of Seals', 'Sea of Dorne': 'north of Dorne', 'The White Waste': 'past the Lands of Always Winter', 'The Lands of Always Winter': 'beyond the Wall' };
const ALSO = { 'three-eyed-crow': ['three eyed raven', '3 eyed raven', 'brans cave', 'bloodraven'], 'kings-landing': ['red keep'], crossroads: ['crossroads inn'], 'heart-of-winter': ['white walkers', 'the others'], 'ice-dragons': ['ice dragon'], 'bear-island': ['mormont keep'],
  "Brandon's Gift": ['the gift'], 'The New Gift': ['the gift'], 'The Lands of Always Winter': ['land of always winter', 'always winter'], 'Beyond the Wall': ['north of the wall', 'wildlings', 'free folk'], 'All Westeros': ['westeros', 'whole map', 'seven kingdoms'], jon: ['jon snow'], ways: ['ways to cross the wall', 'how to get past the wall', 'crossing the wall', 'crossings', 'ways across the wall', 'get over the wall'], 'castle-tunnel': ['castle black gate', 'grenn', 'donal noye', 'mag the mighty', 'sealing the tunnel'], 'black-gate': ['weirwood door', 'nightfort door'], 'wall-climb': ['climbing the wall', 'climb the wall'], iceaxe: ['iceaxe'], silverwing: ['alysanne', 'dragons and the wall'], 'eastwatch-breach': ['viserion', 'the wall falls'], 'seal-boats': ['sail around eastwatch'], 'gornes-way': ['gorne'], 'gendel-caves': ['gendel'], ned: ['eddard stark'], cat: ['catelyn stark', 'catelyn tully'] };
export const VIEWS = { 'The Wall': [345, 235, 735, 495], 'The North': [-20, 340, 940, 900], 'Beyond the Wall': [-30, -30, 900, 400], 'The far north': [-240, -920, 1330, 60], 'All Westeros': null };
// small ink drawings, 24 by 24
export const GLYPH = {
  keep: 'M5.2 20.3C5.5 15 5 11 5.3 4.2H8.2L8.1 6.5H10.6L10.7 4.1H13.5L13.4 6.6H16L16.1 4.2H18.9C18.5 10 19 15 18.7 20.2ZM10.3 20C10.2 16.5 10.6 14.6 12 14.5S13.9 16.6 13.8 20',
  city: 'M3.6 20.3V11.4L6 8.2L8.5 11.3V20.2M8.6 14.2L11.9 11.2L15.1 14.1M15.2 20.2C15.4 15 15 12 15.2 8.8L17.8 4.2L20.5 8.7C20.3 13 20.6 16 20.4 20.3M3.2 20.4C9 20 15 20.6 20.9 20.2',
  town: 'M3.2 13L8.5 7.6L13.9 12.8M5 12C5.2 15 4.9 17 5.1 20.2H12.4C12.2 17 12.5 15 12.3 12.2M13.8 14.4L17.2 10.9L21 14.6M19.5 13.8C19.3 16 19.6 18 19.4 20.2H12.6M8 20V16.2H9.8V20',
  ruin: 'M5.4 20.3C5.8 16 5.4 13 5.8 9.4L8.2 11.3L9.7 6.1L12 9.9L13.8 7.8L14 13.4L17.7 15.3L18.5 20.2ZM8.6 15.6H10.8M12.6 17.8H15',
  tale: 'M12 6.9C9.6 5 6.6 4.7 3.3 5.4C3.6 10 3.2 14 3.4 18.5C6.6 17.8 9.6 18.1 12 19.9C14.4 18.1 17.4 17.8 20.7 18.4C20.4 14 20.8 10 20.6 5.4C17.4 4.7 14.4 5 12 6.9ZM12 6.9V19.7M6 9.2C7.4 9 8.6 9.2 9.6 9.8M6 12.4C7.4 12.2 8.6 12.4 9.6 13M18 9.2C16.6 9 15.4 9.2 14.4 9.8',
  wood: 'M8 3.4L4.4 9.9H6.1L3 16.1C6.4 15.7 9.6 16.4 13 15.9L9.9 10H11.7ZM8 16.2V20.5M17 8.2L14.5 13H15.8L13.6 17.3C16 17 18.4 17.5 20.9 17.2L18.3 13H19.7ZM17.1 17.4V20.6',
  water: 'M3 8.4C5.4 5.7 7.3 5.9 9.5 8.2S14 10.8 16.2 8.2C17.8 6.4 19.4 6.4 21 7.5M3.4 13.4C5.6 10.9 7.6 11 9.8 13.2S14.2 15.8 16.4 13.3C17.9 11.7 19.4 11.6 20.8 12.6M3 18.3C5.4 15.8 7.4 16 9.6 18.2S14 20.6 16.2 18.2C17.8 16.6 19.4 16.6 21 17.6',
  river: 'M7.6 3.3C3.6 7.6 14.6 9.3 12 13.2S7.8 17.4 11 20.8M13.2 3.5C10.4 7.3 20.4 9.5 17.7 13.6S14 17.4 16.9 20.6',
  peak: 'M2.8 19.4L8.9 6.8L12.6 14M10.7 10L15.5 4.4L21.3 19.3M8.9 6.8L9.7 11L7.8 13.5L8.6 16.4M15.5 4.4L16 9.4L18 12.4',
  land: 'M6 3.2C6.3 9 5.8 15 6.1 20.9M6.2 4.4C10 2.5 13.4 7 19.4 4.6C17.4 7.5 17.6 9.7 19.2 12.5C13.6 14.4 10 10.1 6.1 12.3',
  coast: 'M3 11.2C6 10.8 6.4 7.4 9.6 7.2S13.4 4.4 16.4 5.6S19.6 9.8 21.2 10.4M3.2 15.4C5.4 13.4 7.4 13.5 9.6 15.3S14 17.4 16.2 15.3C17.8 13.9 19.4 13.9 20.8 14.7M6 19.8C7.8 18.4 9.4 18.5 11.2 19.7S15 20.8 16.8 19.4',
  folk: 'M3.2 20.2L11.8 5L20.8 20.1C15 19.8 9 20.4 3.2 20.2ZM11.8 5L10.6 2.8M11.8 5L13.4 2.9M11.9 11.4L9.3 20M11.9 11.4L14.8 20',
  wall: 'M2.7 19.8C3 16 2.5 12 2.8 8.2L5.7 6.7L8.2 8L11.4 6.3L14.4 7.8L17.6 6.5L21.3 8C21 12 21.5 16 21.2 19.7C15 19.4 9 20.1 2.7 19.8ZM6.4 11.2V16.2M11.6 9.8V14.8M16.8 11V17',
  trip: 'M4.2 19.2A1.7 1.7 0 1 0 7.6 19.2A1.7 1.7 0 1 0 4.2 19.2M8.8 17.8C10 17.2 10.8 16.6 11.2 15.6M11.4 13.4C11.4 12 12 11 13.4 10.6M15.4 9.8C16.4 9.2 17 8.4 17.2 7.4M15 3L20 7M20.1 2.8L15.1 7.2',
};

const low = t => t.replace(/^(The|Beyond) /, m => m.toLowerCase()), up = t => t[0].toUpperCase() + t.slice(1);
const bboxOf = pts => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);

export function buildIndex({ PLACES = [], LABELS = [], JOURNEYS = [], KINGDOMS = [], DETAILS = [], WAYS = [], COLD = null }) {
  const out = [], whereOf = p => p.region || KINGDOMS[p.k] || '';
  const add = (e, others = [], words = '') => {
    e.full = norm(e.name); e.names = [e.name, ...others].map((t, i) => { const s = bare(norm(t)); return { s, j: join(s), w: s.split(' '), off: i ? .5 : 0 }; });
    e.meta = e.what + (e.where && norm(e.where) !== norm(e.name) ? ', ' + e.where : '');
    e.all = [...new Set((e.names.map(n => n.s).join(' ') + ' ' + norm(e.meta) + ' ' + words).split(' '))].filter(Boolean);
    if (e.text) e.body = plain(e.text);
    out.push(e);
  };
  for (const p of PLACES) {
    const [kind, glyph, kw] = KIND[p.kind] || ['Place', 'land', 'place'], told = p.tag && p.tag !== 'canon' ? TOLD[p.tag] : '', watch = p.house === "The Night's Watch", house = p.house && !p.house.startsWith('The ') ? p.house : '';
    const people = p.id === 'mountain-clans';
    let what = people ? 'Clans of the hills' : p.kind === 'lore' ? told || kind : watch ? (p.kind === 'ruin' ? 'Empty Watch castle' : "Night's Watch castle") : house ? `${kind} of House ${house}` : kind; if (told && p.kind !== 'lore') what += p.tag === 'show' ? ', only in the TV show' : ', ' + told[0].toLowerCase() + told.slice(1);
    add({ id: p.id, type: 'place', name: p.name, what, where: watch ? 'the Wall' : low(whereOf(p)), glyph: p.kind === 'lore' ? 'tale' : people ? 'folk' : glyph, tag: p.tag || 'canon', myth: !!p.myth || (p.kind === 'lore' && !!told), rank: (p.rank ?? 3) + (p.y > 1000 ? .4 : 0) + (p.kind === 'ruin' ? .1 : 0), text: [p.blurb, p.note, p.words].filter(Boolean).join(' ') },
      [...(p.house ? [p.house, house && 'House ' + house] : []), ...(ALSO[p.id] || [])].filter(Boolean), kw + ' ' + (watch ? 'castle nights watch' : '') + ' ' + (TOLD_MORE[p.tag] || ''));
  }
  const real = PLACES.filter(p => p.kind !== 'lore'), seen = new Map(); LABELS.forEach(l => seen.set(l.t, l)); // a name lettered twice counts once: the later one is the main one
  for (const [t, l] of seen) {
    const [what, glyph, kw] = l.myth ? [TOLD[l.tag] || 'Legend', 'tale', TOLD_MORE[l.tag] || ''] : NAMED[t] || CLASS[l.c] || ['Name', 'land', ''], b = bboxOf(l.p), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, full = [t, l.pt].filter(Boolean);
    const near = real.reduce((a, p) => { const d = Math.hypot(p.x - cx, p.y - cy); return d < a[0] ? [d, p] : a; }, [1e9, null])[1], kin = PLACES.filter(p => full.includes(whereOf(p)));
    let box = VIEWS[t]; if (!box && l.c !== 'sea' && (kin.length > 2 || (kin.length && (l.c === 'realm' || l.c === 'region')))) { const q = bboxOf([...l.p, ...kin.map(p => [p.x, p.y])]); box = [q[0] - 60, q[1] - 60, q[2] + 60, q[3] + 60]; }
    const own = KINGDOMS.includes(t) || full.some(n => KINGDOMS.includes(n));
    add({ id: 'name:' + t, type: 'name', name: up(t), what, where: LIES[t] ?? (own ? 'one of the great lands of Westeros' : low(cy < -120 ? 'The Lands of Always Winter' : cy < 335 ? KINGDOMS[1] : near ? KINGDOMS[near.k] : '')), glyph, tag: l.tag || 'canon', myth: !!l.myth, rank: (CLASS[l.c] || [0, 0, 0, 3])[3], box, curve: b, z: l.z, text: l.lore ? l.lore.blurb + ' ' + l.lore.note : '' }, [...(l.pt ? [l.pt] : []), ...(ALSO[t] || [])], kw);
  }
  for (const t of ['Beyond the Wall', 'The far north', 'All Westeros']) if (!seen.has(t)) add({ id: 'view:' + t, type: 'view', name: t, what: t === 'All Westeros' ? 'The whole map' : t === 'Beyond the Wall' ? 'Region north of the Wall' : 'The map from the Frostfangs to the pole', where: '', glyph: 'land', tag: 'canon', rank: 1, box: VIEWS[t] }, ALSO[t]);
  if (WAYS.length) add({ id: 'ways', type: 'ways', name: 'Ways past the Wall', what: `All ${WAYS.length} crossings, shown together`, where: '', glyph: 'wall', tag: 'canon', rank: 1, text: '' }, ALSO.ways);
  if (COLD) add({ id: 'cold', type: 'cold', name: 'How cold is it?', what: 'The year from the long summer to a cruel winter, with the degrees', where: '', glyph: 'tale', tag: 'canon', rank: 2.5, text: '' }, ['Seasons', 'Temperatures', 'Degrees', 'Weather', 'Snow', 'Winter has come', 'Winter is coming'], 'summer autumn thermometer glass cold climate white raven');
  for (const j of JOURNEYS) { const nm = id => (PLACES.find(p => p.id === id) || {}).name || '', a = nm(j.stops[0]), z = nm(j.stops[j.stops.length - 1]); add({ id: 'trip:' + j.id, type: 'trip', trip: j.id, name: j.name, what: `Journey from ${low(a)} to ${low(z)}`, where: '', glyph: 'trip', tag: j.legend ? 'legend' : 'canon', rank: 1.5, text: [j.note, ...(j.stopNames || [])].filter(Boolean).join('. ') }, ALSO[j.id], 'journey route travel'); }
  for (const d of DETAILS) { const host = PLACES.find(p => p.id === d.inside); add({ glyph: 'keep', rank: 3.2, tag: 'canon', what: 'Place', ...d, type: 'detail', where: d.where || (host ? 'inside ' + low(host.name) : '') }, d.also || [], d.words || ''); }
  return out;
}

// edits needed to turn q into the start of w (a swapped pair counts as one); gives up past max
function slip(q, w, max) {
  if (!q || !w) return 99; const n = Math.min(w.length, q.length + max), W = n + 1; let p2 = null, p = Array.from({ length: W }, (_, i) => i), best = 99;
  for (let i = 1; i <= q.length; i++) { const r = [i]; let lo = i; for (let k = 1; k <= n; k++) { let v = Math.min(p[k] + 1, r[k - 1] + 1, p[k - 1] + (q[i - 1] === w[k - 1] ? 0 : 1)); if (i > 1 && k > 1 && q[i - 1] === w[k - 2] && q[i - 2] === w[k - 1]) v = Math.min(v, p2[k - 2] + 1); r.push(v); if (v < lo) lo = v; } if (lo > max) return 99; p2 = p; p = r; }
  for (const v of p) if (v < best) best = v; return best;
}
const slack = n => n < 4 ? 0 : n < 8 ? 1 : 2;
const starts = (words, t) => words.some(w => w.startsWith(t) || (t.length > 3 && t.endsWith('s') && w === t.slice(0, -1)));

// lower is better: 0 the name itself, 1 starts with it, 2 a word in it, 3 letters inside it, 4 its kind or region
function direct(e, q) {
  if (e.full === q.full) return -.1; let b = 99; for (const n of e.names) { let t = 99; if (n.s === q.s || n.j === q.j) t = 0; else if (n.s.startsWith(q.s) || (q.j.length > 2 && n.j.startsWith(q.j))) t = 1; else if (q.t.every(k => starts(n.w, k))) t = 2; else if (q.j.length > 3 && n.j.includes(q.j)) t = 3; if (t + n.off < b) b = t + n.off; }
  return b < 99 ? b : q.t.every(k => starts(e.all, k)) ? 4 : 99;
}
function guess(e, q) { let b = 99; for (const n of e.names) { const whole = slip(q.j, n.j, slack(q.j.length)), each = q.t.reduce((a, k) => { const m = slack(k.length), d = Math.min(...n.w.map(w => w.startsWith(k) ? 0 : slip(k, w, m))); return a + (d <= m ? d : 99); }, 0), d = Math.min(whole, each); if (d + n.off * .5 < b) b = d + n.off * .5; } return b < 9 ? b : 99; }
// the words in a place's own note, for people and things that have no mark of their own
function told(e, q) { if (!e.body || q.j.length < 3) return null; const s = ' ' + e.body.s + ' ', i = s.indexOf(' ' + q.s); if (i < 0) return null; const from = e.body.at[i], to = e.body.at[Math.min(e.body.at.length, i + q.s.length) - 1] + 1, T = e.text; let a = Math.max(T.lastIndexOf('. ', from) + 2, 0), z = T.indexOf('. ', to); if (a === 1) a = 0; if (z < 0) z = T.length;
  let head = '', tail = ''; if (from - a > 34) { a = T.indexOf(' ', from - 34) + 1; if (a > from || !a) a = from; head = '…'; } if (z - to > 40) { const k = T.lastIndexOf(' ', to + 40); z = k > to ? k : to; tail = '…'; } return head + T.slice(a, z).trim().replace(/[.,;:]$/, '') + tail; }

// layers: { myth, hide } as the page holds them. Returns { list, loose }: loose means these are the closest names, not matches.
export function find(index, typed, layers = {}) {
  const s0 = norm(typed), s = bare(s0); if (!s) return { list: [], loose: false, empty: true };
  const words = s.split(' '), t = words.filter(w => !SMALL.has(w) && w !== 'house'); const q = { full: s0, s, j: join(s), t: t.length ? t : words };
  if (t.length && t.length < words.length && /^(where|wheres|find|show|go|take)$/.test(words[0])) { q.s = t.join(' '); q.j = join(q.s); } // "where is winterfell"
  const off = e => e.myth && (layers.myth === false || !!(layers.hide && layers.hide[e.tag])), rows = [];
  for (const e of index) { const v = direct(e, q); if (v < 99) rows.push({ e, v }); }
  const by = (a, b) => a.v - b.v || a.off - b.off || a.e.rank - b.e.rank || a.e.name.length - b.e.name.length || (a.e.name < b.e.name ? -1 : 1);
  if (rows.length < 5) { const more = []; for (const e of index) { if (rows.some(r => r.e === e)) continue; const why = told(e, q); if (why) more.push({ e, v: 6, why, off: off(e) }); } rows.push(...more.sort(by).slice(0, 8 - rows.length)); }
  let loose = false; if (!rows.length) { loose = true; for (const e of index) { const d = guess(e, q); if (d < 99) rows.push({ e, v: 7 + d }); }
    if (!rows.length && q.j.length > 4) for (const e of index) { const w = e.body && q.t.length === 1 && e.body.s.split(' ').find(w => Math.abs(w.length - q.j.length) < 2 && slip(q.j, w, 1) < 2); if (w) rows.push({ e, v: 9, why: told(e, { s: w, j: w }) }); } }
  for (const r of rows) r.off = off(r.e); // tales that are switched off come after equals
  rows.sort(by);
  const list = rows.map(r => ({ ...r, cut: r.v < 4 ? cutName(r.e.name, q) : [r.e.name, '', ''] }));
  return { list, loose };
}
// the part of the name that was typed, so the page can ink it
function cutName(name, q) { const p = plain(name); let j = '', at = []; for (let i = 0; i < p.s.length; i++) if (p.s[i] !== ' ') { j += p.s[i]; at.push(p.at[i]); } let k = j.indexOf(q.j), n = q.j.length; if (k < 0) { n = q.t[0].length; const w = (' ' + p.s).indexOf(' ' + q.t[0]); k = w < 0 ? -1 : join(p.s.slice(0, w)).length; } if (k < 0) return [name, '', '']; const a = at[k], b = at[k + n - 1] + 1; return [name.slice(0, a), name.slice(a, b), name.slice(b)]; }

// where to stand to see a name: w and h are the free map area in px, low is what a sheet covers at the bottom of it
// corner is the size of whatever stands in the bottom right (the pole plate): the name is kept out from under it
export function boxFor(e, w, h, low = 0, corner = [0, 0]) {
  const b = aim(e, w, h, low), c = e.curve; if (!b || !c || !corner[0]) return b;
  const z = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])), sx = x => (x - (b[0] + b[2]) / 2) * z + w / 2, sy = y => (y - (b[1] + b[3]) / 2) * z + h / 2, ox = sx(c[2]) + 30 - (w - corner[0]), oy = sy(c[3]) + 40 - (h - corner[1]);
  if (ox <= 0 || oy <= 0) return b; const d = ox < oy ? [ox / z, 0] : [0, oy / z]; return [b[0] + d[0], b[1] + d[1], b[2] + d[0], b[3] + d[1]];
}
function aim(e, w, h, low) {
  if (e.type === 'detail') { const z = e.z || 2.4; return [e.x - w / 2 / z, e.y - (h - low) / 2 / z, e.x + w / 2 / z, e.y + (h + low) / 2 / z]; }
  if (e.box || !e.curve) { const b = e.box; return b && [b[0], b[1], b[2], b[3] + (b[3] - b[1]) * low / Math.max(1, h - low)]; }
  const c = e.curve, lo = Math.max(e.z[0] * 1.15, .3), hi = Math.max(lo, Math.min(e.z[1] * .68, 2.2)), z = Math.min(hi, Math.max(lo, Math.min(.42 * w / Math.max(20, c[2] - c[0]), .7 * (h - low) / Math.max(20, c[3] - c[1])))), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2;
  return [x - w / 2 / z, y - (h - low) / 2 / z, x + w / 2 / z, y + (h + low) / 2 / z];
}
