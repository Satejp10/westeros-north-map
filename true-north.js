// The True North: a second painting of the Westeros map. Its own copy of the engine, so the Westeros Map and Styles pages are untouched.
// Terrain is painted per pixel from fields and baked to a canvas, then repainted sharper for the visible area. Ink, lettering and icons are vector.
const FS = 1.6, SDR = 1, HDR = .6, OX = -240, OY = -760, GW = 1680, GH = 2840, MAXZ = 3.6, WALL_LEAGUES = 100, LEAGUE = 276 / WALL_LEAGUES;
const BND = { x0: -560, y0: -950, x1: 1560, y1: 2210 };
// the frozen polar sea above the fan map's White Waste; a made-up band, not from any source map
const POLE_Y0 = -650, POLE_Y1 = -905;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// where Beyond the Wall ends in the south: at the Wall, then along the Gorge, then at the Bay of Ice. The Gorge's line comes with the map data
let GORGE = null;
const wildTo = x => { if (x >= 403) return 360; if (x < 327 || !GORGE) return x < 250 ? 432 : 404; let y = 360; for (let i = 0; i < GORGE.length - 2; i += 2) { const a = GORGE[i], b = GORGE[i + 2]; if ((x - a) * (x - b) <= 0 && a !== b) y = Math.max(y, mix(GORGE[i + 1], GORGE[i + 3], (x - a) / (b - a))); } return y; };
const tick = () => new Promise(r => setTimeout(r, 0));
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const KINGDOMS = ['', 'Beyond the Wall', 'The North', 'The Iron Islands', 'The Riverlands', 'The Vale of Arryn', 'The Westerlands', 'The Crownlands', 'The Reach', 'The Stormlands', 'Dorne'];
export const KINGDOM_COLORS = ['#808080', '#ebe9e3', '#d9ceb2', '#8f6d9f', '#a6c2cf', '#a9a9a3', '#d26c55', '#e2c860', '#9dc27a', '#d48f8f', '#e4aa6b'];

export const PLACES = [
  { id:'castle-black', name:'Castle Black', x:552, y:373, kind:'watch', k:2, major:1, house:"The Night's Watch", col:'#222222', cr:10, blurb:"Headquarters of the Night's Watch, set against the Wall at its midpoint." },
  { id:'eastwatch', name:'Eastwatch-by-the-Sea', x:669, y:373, kind:'watch', k:2, house:"The Night's Watch", blurb:"The Watch's easternmost castle, where the Wall meets the sea." },
  { id:'shadow-tower', name:'The Shadow Tower', x:418, y:371, kind:'watch', k:2, house:"The Night's Watch", blurb:"The westernmost castle still manned, above the Gorge at the western end of the Wall." },
  { id:'hardhome', name:'Hardhome', x:708, y:229, kind:'ruin', k:1, blurb:"A ruined settlement at the tip of Storrold's Point, abandoned after a catastrophe six centuries ago." },
  { id:'fist', name:'Fist of the First Men', x:357, y:212, kind:'ruin', k:1, blurb:"A lone, steep hill beside the Milkwater, crowned by an old ring-fort of the First Men.", cr:13 },
  { id:'winterfell', name:'Winterfell', x:448, y:568, kind:'castle', k:2, major:1, house:'Stark', words:'Winter Is Coming', col:'#d8dde0', cr:14, blurb:"Seat of House Stark, built over hot springs that run through its walls." },
  { id:'dreadfort', name:'The Dreadfort', x:678, y:523, kind:'castle', k:2, house:'Bolton', words:'Our Blades Are Sharp', cr:10, blurb:"Seat of House Bolton, on the Weeping Water." },
  { id:'last-hearth', name:'Last Hearth', x:640, y:454, kind:'castle', k:2, house:'Umber', blurb:"Seat of House Umber, the northernmost great keep south of the Wall." },
  { id:'karhold', name:'Karhold', x:811, y:496, kind:'castle', k:2, house:'Karstark', words:'The Sun of Winter', blurb:"Seat of House Karstark on the North's eastern coast." },
  { id:'deepwood', name:'Deepwood Motte', x:240, y:528, kind:'castle', k:2, house:'Glover', blurb:"Seat of House Glover, deep in the Wolfswood." },
  { id:'bear-island', name:'Bear Island', x:213, y:453, kind:'castle', k:2, house:'Mormont', words:'Here We Stand', blurb:"Island seat of House Mormont in the Bay of Ice." },
  { id:'white-harbor', name:'White Harbor', x:565, y:771, kind:'city', k:2, major:1, house:'Manderly', col:'#7fb3c8', cr:22, blurb:"The North's only city, seat of House Manderly at the mouth of the White Knife." },
  { id:'barrowton', name:'Barrowton', x:285, y:733, kind:'town', k:2, house:'Dustin', blurb:"Town of House Dustin, built around the Great Barrow." },
  { id:'moat-cailin', name:'Moat Cailin', x:435, y:821, kind:'ruin', k:2, cr:10, blurb:"Ruined stronghold of the First Men guarding the causeway through the Neck." },
  { id:'greywater', name:'Greywater Watch', x:410, y:909, kind:'castle', k:2, house:'Reed', blurb:"The floating castle of House Reed, hidden in the marshes of the Neck." },
  { id:'torrhens-square', name:"Torrhen's Square", x:291, y:643, kind:'castle', k:2, house:'Tallhart', words:'Proud and Free', blurb:"Seat of House Tallhart, south-west of Winterfell." },
  { id:'pyke', name:'Pyke', x:128, y:1203, kind:'castle', k:3, major:1, house:'Greyjoy', words:'We Do Not Sow', col:'#d4a72c', cr:10, blurb:"Seat of House Greyjoy, its towers built on sea stacks joined by bridges." },
  { id:'twins', name:'The Twins', x:352, y:1061, kind:'castle', k:4, house:'Frey', cr:12, blurb:"Twin castles of House Frey on either bank of the Green Fork, joined by a bridge." },
  { id:'riverrun', name:'Riverrun', x:328, y:1275, kind:'castle', k:4, major:1, house:'Tully', words:'Family, Duty, Honor', col:'#3e74b8', cr:12, blurb:"Seat of House Tully, where the Tumblestone meets the Red Fork." },
  { id:'harrenhal', name:'Harrenhal', x:488, y:1296, kind:'castle', k:4, cr:14, blurb:"The largest castle in Westeros, its towers melted by dragonfire during Aegon's Conquest." },
  { id:'seagard', name:'Seagard', x:256, y:1088, kind:'castle', k:4, house:'Mallister', words:'Above the Rest', blurb:"Seat of House Mallister, built to watch for ironborn raiders." },
  { id:'crossroads', name:'Inn at the Crossroads', x:525, y:1264, kind:'inn', k:4, blurb:"Roadside inn where the Kingsroad, the River Road and the High Road meet." },
  { id:'eyrie', name:'The Eyrie', x:659, y:1110, kind:'castle', k:5, major:1, house:'Arryn', words:'As High as Honor', col:'#7fb2dd', cr:10, blurb:"Seat of House Arryn, perched atop the Giant's Lance." },
  { id:'gulltown', name:'Gulltown', x:837, y:1165, kind:'city', k:5, house:'Grafton', cr:14, blurb:"The Vale's chief port, on the Bay of Crabs." },
  { id:'bloody-gate', name:'The Bloody Gate', x:634, y:1198, kind:'castle', k:5, blurb:"Fortified gate guarding the only road into the Vale." },
  { id:'runestone', name:'Runestone', x:861, y:1126, kind:'castle', k:5, house:'Royce', words:'We Remember', blurb:"Seat of House Royce on the Vale's eastern coast." },
  { id:'casterly-rock', name:'Casterly Rock', x:61, y:1435, kind:'castle', k:6, major:1, house:'Lannister', words:'Hear Me Roar!', col:'#c8302a', cr:12, blurb:"Seat of House Lannister, carved into a great rock above the Sunset Sea." },
  { id:'lannisport', name:'Lannisport', x:141, y:1437, kind:'city', k:6, cr:18, blurb:"The largest city of the Westerlands, beneath Casterly Rock." },
  { id:'golden-tooth', name:'The Golden Tooth', x:256, y:1357, kind:'castle', k:6, house:'Lefford', blurb:"Mountain fortress guarding the pass between the Westerlands and the Riverlands." },
  { id:'the-crag', name:'The Crag', x:128, y:1258, kind:'castle', k:6, house:'Westerling', words:'Honor, not Honors', blurb:"Seat of House Westerling on the western coast." },
  { id:'kings-landing', name:"King's Landing", x:557, y:1485, kind:'city', k:7, major:1, house:'The Iron Throne', col:'#e3b23c', cr:26, blurb:"Capital of the Seven Kingdoms, at the mouth of the Blackwater Rush." },
  { id:'dragonstone', name:'Dragonstone', x:845, y:1376, kind:'castle', k:7, major:1, house:'Targaryen', words:'Fire and Blood', col:'#b3261e', cr:0, blurb:"Island citadel at the mouth of Blackwater Bay, the Targaryens' first seat in Westeros." },
  { id:'duskendale', name:'Duskendale', x:643, y:1450, kind:'town', k:7, house:'Rykker', blurb:"Port town on the shore of Blackwater Bay." },
  { id:'highgarden', name:'Highgarden', x:240, y:1754, kind:'castle', k:8, major:1, house:'Tyrell', words:'Growing Strong', col:'#4e9a4a', cr:16, blurb:"Seat of House Tyrell, on the Mander." },
  { id:'oldtown', name:'Oldtown', x:125, y:1888, kind:'city', k:8, major:1, house:'Hightower', words:'We Light the Way', col:'#c3c8cc', cr:18, blurb:"The oldest city in Westeros, home of the Citadel and the Hightower." },
  { id:'horn-hill', name:'Horn Hill', x:221, y:1904, kind:'castle', k:8, house:'Tarly', words:'First in Battle', blurb:"Seat of House Tarly." },
  { id:'bitterbridge', name:'Bitterbridge', x:358, y:1603, kind:'castle', k:8, house:'Caswell', blurb:"Where the Roseroad crosses the Mander." },
  { id:'arbor', name:'The Arbor', x:80, y:2035, kind:'castle', k:8, house:'Redwyne', blurb:"Island seat of House Redwyne, famed for its wine." },
  { id:'storms-end', name:"Storm's End", x:755, y:1675, kind:'castle', k:9, major:1, house:'Baratheon', words:'Ours Is the Fury', col:'#e9b52f', cr:12, blurb:"Seat of House Baratheon, its curtain wall built to withstand the storms of Shipbreaker Bay." },
  { id:'evenfall', name:'Evenfall Hall', x:835, y:1664, kind:'castle', k:9, house:'Tarth', blurb:"Seat of House Tarth on the island of Tarth." },
  { id:'summerhall', name:'Summerhall', x:552, y:1728, kind:'ruin', k:9, house:'Targaryen', blurb:"Ruined summer palace of House Targaryen." },
  { id:'sunspear', name:'Sunspear', x:771, y:1981, kind:'castle', k:10, major:1, house:'Martell', words:'Unbowed, Unbent, Unbroken', col:'#e77b2c', cr:14, blurb:"Seat of House Martell at the eastern tip of Dorne." },
  { id:'starfall', name:'Starfall', x:200, y:1992, kind:'castle', k:10, house:'Dayne', blurb:"Seat of House Dayne, where the Torrentine meets the sea." },
  { id:'yronwood', name:'Yronwood', x:496, y:1944, kind:'castle', k:10, house:'Yronwood', words:'We Guard the Way', blurb:"Seat of House Yronwood, guarding the Boneway." },
  { id:'water-gardens', name:'The Water Gardens', x:704, y:1984, kind:'castle', k:10, house:'Martell', blurb:"Martell palace of pools and fountains by the sea." },
];

// places that stood somewhere else on the first map: the little symbols painted under them there are still cleaned away
const OLD_SPOTS = [[512, 312], [550, 322], [710, 248], [560, 399], [505, 338]];

// Journeys for the full map page. Land legs follow the road network between the places in `via`; sea legs follow `pts`.
export const JOURNEYS = [
  { id:'jon', name:'Jon rides to the Wall', legs:[{ mode:'land', via:['winterfell', 'castle-black'] }], stops:['winterfell', 'castle-black'] },
  { id:'ned', name:'Ned Stark rides south', legs:[{ mode:'land', via:['winterfell', 'moat-cailin', 'crossroads', 'kings-landing'] }], stops:['winterfell', 'moat-cailin', 'crossroads', 'kings-landing'] },
  { id:'cat', name:"Catelyn's errand", legs:[
    { mode:'land', via:['winterfell', 'white-harbor'] },
    { mode:'sea', pts:['white-harbor', [628, 812], [700, 862], [775, 895], [850, 955], [895, 1060], [905, 1200], [890, 1340], [850, 1425], [760, 1465], [660, 1498], [620, 1497], 'kings-landing'] },
    { mode:'land', via:['kings-landing', 'crossroads', 'bloody-gate', 'eyrie'] } ],
    stops:['winterfell', 'white-harbor', 'kings-landing', 'crossroads', 'bloody-gate', 'eyrie'] },
  // a legend, not a book journey: the road is imagined (Map page only, where the far North exists)
  { id:'last-hero', name:"The last hero's road", legend:1, n:1, note:"A legend of the Long Night; the road is imagined.", legs:[
    { mode:'trail', pts:['winterfell', [480, 470], [530, 390], [555, 280], [530, 150], [450, 10], [320, -150], [190, -265], 'ice-spiders',
      [110, -210], [190, -70], [300, 50], 'hollow-hills', [440, 210], [498, 296], 'nightfort'] } ],
    stops:['winterfell', 'ice-spiders', 'hollow-hills', 'nightfort'],
    stopNames:['Sets out with a dozen companions', 'Hunted by the ice spiders', 'Finds the children', 'The Watch is founded; dawn returns'] },
];
const AW = 'https://awoiaf.westeros.org/index.php/', RD = 'https://www.reddit.com/r/asoiaf/comments/';
const S = {
  loaw: { t: 'A Wiki of Ice and Fire: Land of Always Winter', u: AW + 'Land_of_Always_Winter' },
  btw: { t: 'A Wiki of Ice and Fire: Beyond the Wall', u: AW + 'Beyond_the_Wall' },
  gate: { t: 'A Wiki of Ice and Fire: Black Gate', u: AW + 'Black_Gate' },
  ice: { t: 'A Wiki of Ice and Fire: Ice dragon', u: AW + 'Ice_dragon' },
  skagos: { t: 'A Wiki of Ice and Fire: Skagos', u: AW + 'Skagos' },
  shore: { t: 'A Wiki of Ice and Fire: Frozen Shore', u: AW + 'Frozen_Shore' },
  thenn: { t: 'A Wiki of Ice and Fire: Thenn', u: AW + 'Thenn_(valley)' },
  fangs: { t: 'A Wiki of Ice and Fire: Frostfangs', u: AW + 'Frostfangs' },
  rWhat: { t: "r/asoiaf: The Land of Always Winter, what's up there?", u: RD + '4cg6ke/' },
  rHeart: { t: 'r/asoiaf: Heart of Winter theory and the blue star', u: RD + 'bc1o3t/' },
  rHeart2: { t: 'r/asoiaf: What is the Heart of Winter?', u: RD + '1cs2o8c/' },
  fan: { t: 'A fan map (Game of Thrones full map)', u: '' },
  books: { t: 'The books (from memory; not re-checked this session)', u: '' },
  wall: { t: 'A Wiki of Ice and Fire: Wall', u: AW + 'Wall' },
  north: { t: 'A Wiki of Ice and Fire: North', u: AW + 'North' },
  gift: { t: 'A Wiki of Ice and Fire: Gift', u: AW + 'Gift' },
  rams: { t: 'A Wiki of Ice and Fire: Ramsgate', u: AW + 'Ramsgate' },
  gold: { t: 'A Wiki of Ice and Fire: Goldgrass', u: AW + 'Goldgrass' },
  tumble: { t: 'A Wiki of Ice and Fire: Tumbledown Tower', u: AW + 'Tumbledown_Tower' },
  brk: { t: 'A Wiki of Ice and Fire: Breakstone Hill', u: AW + 'Breakstone_Hill' },
  game: { t: 'Game of Thrones (Telltale game, 2014); not in the books', u: '' },
  night: { t: 'A Wiki of Ice and Fire: Long Night', u: AW + 'Long_Night' },
  others: { t: 'A Wiki of Ice and Fire: Others', u: AW + 'Others' },
  nk: { t: "A Wiki of Ice and Fire: Night's King", u: AW + 'Night%27s_King' },
  hero: { t: 'A Wiki of Ice and Fire: Last hero', u: AW + 'Last_hero' },
  spider: { t: 'A Wiki of Ice and Fire: Giant ice spider', u: AW + 'Giant_ice_spider' },
  sea: { t: 'A Wiki of Ice and Fire: Shivering Sea', u: AW + 'Shivering_Sea' },
  waste: { t: 'A Wiki of Ice and Fire: White Waste', u: AW + 'White_Waste' },
  cotf: { t: 'A Wiki of Ice and Fire: Children of the forest', u: AW + 'Children_of_the_forest' },
  giants: { t: 'A Wiki of Ice and Fire: Giants', u: AW + 'Giants' },
  horn: { t: 'A Wiki of Ice and Fire: Horn of Winter', u: AW + 'Horn_of_Winter' },
  gendel: { t: 'A Wiki of Ice and Fire: Gendel', u: AW + 'Gendel' },
  forest: { t: 'A Wiki of Ice and Fire: Haunted forest', u: AW + 'Haunted_forest' },
  milk: { t: 'A Wiki of Ice and Fire: Milkwater', u: AW + 'Milkwater' },
  antler: { t: 'A Wiki of Ice and Fire: Antler River', u: AW + 'Antler_River' },
  storrold: { t: "A Wiki of Ice and Fire: Storrold's Point", u: AW + 'Storrold%27s_Point' },
  skane: { t: 'A Wiki of Ice and Fire: Skane', u: AW + 'Skane' },
  bayIce: { t: 'A Wiki of Ice and Fire: Bay of Ice', u: AW + 'Bay_of_Ice' },
  baySeals: { t: 'A Wiki of Ice and Fire: Bay of Seals', u: AW + 'Bay_of_Seals' },
  gorge: { t: 'A Wiki of Ice and Fire: Gorge', u: AW + 'Gorge' },
  skulls: { t: 'A Wiki of Ice and Fire: Bridge of Skulls', u: AW + 'Bridge_of_Skulls' },
  skullsFight: { t: 'A Wiki of Ice and Fire: Fight at the Bridge of Skulls', u: AW + 'Fight_at_the_Bridge_of_Skulls' },
  westwatch: { t: 'A Wiki of Ice and Fire: Westwatch-by-the-Bridge', u: AW + 'Westwatch-by-the-Bridge' },
  hardhome: { t: 'A Wiki of Ice and Fire: Hardhome', u: AW + 'Hardhome' },
  fist: { t: 'A Wiki of Ice and Fire: Fist of the First Men', u: AW + 'Fist_of_the_First_Men' },
  craster: { t: "A Wiki of Ice and Fire: Craster's Keep", u: AW + 'Craster%27s_Keep' },
  stair: { t: "A Wiki of Ice and Fire: Giant's Stair", u: AW + 'Giant%27s_Stair' },
  moles: { t: "A Wiki of Ice and Fire: Mole's Town", u: AW + 'Mole%27s_Town' },
  ruddy: { t: 'A Wiki of Ice and Fire: Ruddy Hall', u: AW + 'Ruddy_Hall' },
  crowCave: { t: 'A Wiki of Ice and Fire: Cave of the three-eyed crow', u: AW + 'Cave_of_the_three-eyed_crow' },
  crowShow: { t: 'Wiki of Westeros (TV show): Cave of the Three-Eyed Raven', u: 'https://gameofthrones.fandom.com/wiki/Cave_of_the_Three-Eyed_Raven' },
  gorne: { t: "A Wiki of Ice and Fire: Gorne's Way", u: AW + 'Gorne%27s_Way' },
  greyCave: { t: 'A Wiki of Ice and Fire: Cave near Greyguard', u: AW + 'Cave_near_Greyguard' },
  jarl: { t: 'A Wiki of Ice and Fire: Jarl', u: AW + 'Jarl' },
  climbShow: { t: 'Wiki of Westeros (TV show): "The Climb"', u: 'https://gameofthrones.fandom.com/wiki/The_Climb' },
  iceaxe: { t: 'A Wiki of Ice and Fire: Arson Iceaxe', u: AW + 'Arson_Iceaxe' },
  gateShow: { t: 'Wiki of Westeros (TV show): Nightfort', u: 'https://gameofthrones.fandom.com/wiki/Nightfort' },
  castleBlack: { t: 'A Wiki of Ice and Fire: Castle Black', u: AW + 'Castle_Black' },
  noye: { t: 'A Wiki of Ice and Fire: Donal Noye', u: AW + 'Donal_Noye' },
  mag: { t: 'A Wiki of Ice and Fire: Mag Mar Tun Doh Weg', u: AW + 'Mag_Mar_Tun_Doh_Weg' },
  marsh: { t: 'A Wiki of Ice and Fire: Bowen Marsh', u: AW + 'Bowen_Marsh' },
  grennShow: { t: 'Wiki of Westeros (TV show): Grenn', u: 'https://gameofthrones.fandom.com/wiki/Grenn' },
  wights: { t: 'A Wiki of Ice and Fire: Wights', u: AW + 'Wights' },
  coldhands: { t: 'A Wiki of Ice and Fire: Coldhands', u: AW + 'Coldhands' },
  silverwing: { t: 'A Wiki of Ice and Fire: Silverwing', u: AW + 'Silverwing' },
  dragonShow: { t: 'Wikipedia: "Beyond the Wall" (season 7, episode 6)', u: 'https://en.wikipedia.org/wiki/Beyond_the_Wall_(Game_of_Thrones)' },
  breachShow: { t: 'Wikipedia: "The Dragon and the Wolf" (season 7, episode 7)', u: 'https://en.wikipedia.org/wiki/The_Dragon_and_the_Wolf' },
  eastwatch: { t: 'A Wiki of Ice and Fire: Eastwatch-by-the-Sea', u: AW + 'Eastwatch-by-the-Sea' },
  bearIsle: { t: 'A Wiki of Ice and Fire: Bear Island', u: AW + 'Bear_Island' },
  shadowTower: { t: 'A Wiki of Ice and Fire: Shadow Tower', u: AW + 'Shadow_Tower' },
  ssmGorge: { t: 'Westeros.org: George R.R. Martin on the Gorge (1998)', u: 'https://www.westeros.org/Citadel/SSM/Entry/959' },
  ssmWall: { t: 'Westeros.org: George R.R. Martin on how the Wall was made', u: 'https://www.westeros.org/Citadel/SSM/Entry/1130' },
  bookMap: { t: 'The official map of Beyond the Wall in A Dance with Dragons (on the wiki)', u: AW + 'A_Dance_with_Dragons-Map_of_Beyond_The_Wall' },
  showLoaw: { t: 'Wiki of Westeros (TV show): Land of Always Winter', u: 'https://gameofthrones.fandom.com/wiki/Land_of_Always_Winter' },
  showNK: { t: 'Game of Thrones, season 6, episode 5: "The Door"', u: '' },
  showLake: { t: 'Game of Thrones, season 7, episode 6: "Beyond the Wall"', u: '' },
  rOthers: { t: 'r/asoiaf: The origin and identity of the Others', u: RD + '1lo3x7/' },
  rGiants: { t: 'r/asoiaf: Where do giants go?', u: RD + '3n31av/' },
  rUnder: { t: 'r/asoiaf: The Westerosi underworld', u: RD + '1agb4i4/' },
  rQueen: { t: "r/asoiaf: What do you think the Night's Queen was?", u: RD + '1cmhuf5/' },
  lat: { t: 'A fan map: the known world with latitude lines', u: '' },
  globe: { t: 'Atlas of Ice and Fire: "So… how big is the world anyway?"', u: '' },
};
// world positions: far north from the fan map, everything else read off the existing map
const NORTH_PLACES = [
  // the far north
  { id:'heart-of-winter', name:'The Heart of Winter', x:222, y:-452, kind:'lore', ice:1, k:1, region:'The Lands of Always Winter', tag:'theory', mz:1.25, cr:0,
    blurb:"In his coma dream Bran looks past the Wall, past the frozen shore and the rivers of ice, past the curtain of light at the end of the world, and deep into the heart of winter. He cries out in fear.",
    note:"Readers read it as the Others' homeland, the place they are made, or even the Ice Dragon's blue-eye star in the sky. The fan map puts it here, as a green garden in the ice.", src:[S.loaw, S.rHeart, S.rHeart2, S.fan] },
  { id:'castle-of-the-dead', name:'Castle of the Dead', x:243, y:-437, kind:'ruin', k:1, region:'The Lands of Always Winter', tag:'fan', cr:0,
    blurb:"A fortress beside the Heart of Winter on the fan map. Nothing in the books names it.",
    note:"Echoes a common Reddit guess: a hidden winter city or court of the Others somewhere past the Thenns.", src:[S.fan, S.rWhat] },
  { id:'temple-great-other', name:'Temple of the Great Other', x:228, y:-423, kind:'lore', k:1, region:'The Lands of Always Winter', tag:'fan', cr:0,
    blurb:"The Great Other is R'hllor's enemy in the red priests' faith, the god of night and ice. The fan map gives him a temple here.",
    note:"Fan invention. The red priests' god of darkness is canon; a temple in the far north is not.", src:[S.fan] },
  { id:'ice-dragons', name:'Where the ice dragons fly', x:612, y:-462, kind:'lore', ice:1, k:1, region:'The White Waste', tag:'legend', mz:1.25,
    blurb:"Ice dragons are said to roam the Shivering Sea and the White Waste, larger than Valyria's dragons, made of living ice with pale blue eyes and freezing breath. Old Nan told the Stark children about them.",
    note:"The Ice Dragon (1980) puts them in the far north, but GRRM says that book is not set in this world. Theories: a dragon frozen inside the Wall, or one the Horn of Winter would wake.", src:[S.ice, S.rWhat] },
  { id:'giants-pond', name:"Giant's Pond", x:697, y:-512, kind:'lore', ice:1, k:1, region:'The White Waste', tag:'fan', cr:0,
    blurb:"A lake in the middle of the White Waste on the fan map.", note:"Fan invention. Giants do live beyond the Wall in the books, but none this far north.", src:[S.fan] },
  { id:'freezing-flames', name:'The Freezing Flames', x:826, y:-521, kind:'lore', ice:1, k:1, region:'The White Waste', tag:'fan', cr:0,
    blurb:"A cluster of fire-coloured hills on the fan map, deep in the ice.",
    note:"Fan invention. Reads like a nod to the series title: fire that burns cold, at the far end of the world.", src:[S.fan] },
  { id:'cannibal-bay', name:'Cannibal Bay', x:544, y:-292, kind:'lore', ice:1, k:1, region:'The Shivering Sea', tag:'legend', cr:0,
    blurb:"A bay of grim sailors' tales. Maester Margate suggests the stories may be garbled reports of ice dragons.",
    note:"The name and Margate's idea are from The World of Ice & Fire. Its place on this coast comes from the fan map.", src:[S.ice, S.fan] },
  { id:'curtain-of-light', name:'The curtain of light', x:250, y:-742, kind:'lore', ice:1, k:1, region:'The end of the world', tag:'canon', cr:0,
    blurb:"Bran sees a curtain of light at the end of the world, and looks beyond it into the heart of winter.",
    note:"Most readers take it for the northern lights. Some think the Others' realm lies on the far side of it.", src:[S.loaw, S.rHeart] },
  { id:'horn-glacier', name:'Glacier of the Horn', x:150, y:28, kind:'lore', ice:1, k:1, region:'The Frostfangs', tag:'legend', cr:0,
    blurb:"Mance Rayder claimed he found the Horn of Joramun, the horn that wakes giants from the earth and brings down the Wall, in a glacier in the Frostfangs.",
    note:"Tormund says Mance never found the true horn. A popular theory puts the real Horn of Winter in the crypts under Winterfell.", src:[S.fangs] },
  // beyond the Wall
  { id:'thenn', name:'Thenn', x:238, y:20, kind:'town', k:1, tag:'canon',
    blurb:"A hidden mountain valley in the northern Frostfangs. The Thenns call themselves the last of the First Men and fled south from the Others.",
    note:"Cave-dwellers, Hornfoots, giants and the ice-river clans live in the country around it.", src:[S.thenn] },
  { id:'giants-stair', name:"The Giant's Stair", x:207, y:141, kind:'lore', k:1, tag:'canon', cr:0,
    blurb:"A way up into the Frostfangs. Jarman Buckwell's rangers scouted it during the great ranging.", note:"The book maps don't mark it. Its place here, on the western branch of the Milkwater, comes from a fan map.", src:[S.stair, S.fangs, S.fan], approx:1 },
  { id:'skirling-pass', name:'The Skirling Pass', x:232, y:252, kind:'lore', k:1, tag:'canon', cr:0,
    blurb:"A high pass through the Frostfangs. Jon is captured here and kills Qhorin Halfhand, as Qhorin ordered.", src:[S.fangs] },
  { id:'three-eyed-crow', name:'Cave of the three-eyed crow', x:430, y:239, lab:'l', shy:1, kind:'lore', k:1, tag:'canon',
    blurb:"A cave under a hill of weirwoods in the haunted forest, where Bran finds the last greenseer and the children of the forest. The TV show calls it the cave of the Three-Eyed Raven.",
    note:"The three-eyed crow of Bran's dreams is Brynden Rivers, called Bloodraven, a Lord Commander of the Night's Watch who was lost beyond the Wall. In the show one giant weirwood stands on the hill. The books speak of several.",
    spot:"A Dance with Dragons never says where it is. The journeys map in The Lands of Ice and Fire puts it east of the Fist of the First Men and south-west of the Antler River, and this mark follows that. Within that stretch the spot is a guess.", src:[S.crowCave, S.crowShow, S.btw] },
  // ways past the Wall that had no mark of their own (the others are the bridge, the Gorge and Gorne's Way)
  { id:'bear-boats', name:'Boats to Bear Island', x:224, y:405, kind:'lore', k:1, region:'The Bay of Ice', tag:'canon', cr:0,
    blurb:"In days past, free folk from the Frozen Shore crossed the Bay of Ice and raided Bear Island. By sea they went round the western end of the Wall.", spot:"The line across the bay is a guess.", src:[S.bearIsle] },
  { id:'wall-climb', name:'The climb over the Wall', x:469, y:352, kind:'lore', k:1, region:'The Wall', tag:'canon', cr:0,
    blurb:"Raiders climb the ice with hemp ropes, stone hammers, ice axes and spiked boots, far from the castles that are still manned. In A Storm of Swords Jon goes over with Jarl's climbers and Styr's Thenns.",
    note:"Twelve men climb first, in three teams. In the sixth hour a sheet of ice breaks off, and Jarl falls with his whole team. The others let down rope ladders for the rest, and they come down the old steps at Greyguard.\nThe Wall is about seven hundred feet high, and more where it stands on hills. In the show (season 3, episode 6) Tormund makes the climb too. In the books he is not there.",
    spot:"The books put the climb between Stonedoor and Greyguard, where a hill lies against the Wall. The exact spot is a guess.", src:[S.jarl, S.wall, S.climbShow] },
  { id:'iceaxe', name:"Arson Iceaxe's tunnel", x:504, y:350, kind:'lore', k:1, region:'The Wall', tag:'legend', im:1, cr:0,
    blurb:"Arson Iceaxe tried to dig straight through the ice. A patrol from the Nightfort found him halfway, and walled him in alive.",
    note:"Men say you can still hear his axe if you put an ear to the Wall. The Watch now sends a patrol along the northern foot of the Wall from time to time, to look for digging.", spot:"The tale names the Nightfort but no exact place, so the mark is a guess.", src:[S.iceaxe] },
  { id:'black-gate', name:'The Black Gate', x:517.5, y:350, kind:'lore', k:1, region:'The Wall', tag:'canon', cr:0,
    blurb:"A secret door in the well under the Nightfort's kitchens, as old as the Wall itself. It is a pale weirwood face with blind eyes, and it opens for a brother of the Night's Watch who says part of his vow.",
    note:"In A Storm of Swords Sam brings Gilly and her baby south through it, then leads Bran, Hodor, Meera and Jojen north to Coldhands, who cannot pass.\nThe talking door is only in the books. In the show (season 3, episode 10) there is a hidden passage from the well instead.", src:[S.gate, S.gateShow, S.coldhands] },
  { id:'castle-tunnel', name:'The tunnel at Castle Black', x:552, y:350, kind:'lore', k:1, region:'The Wall', tag:'canon', cr:0,
    blurb:"A long, twisting passage through the ice, shut by a thick oak door and three locked iron gates with murder holes above. Every castle once had one. All are sealed with ice and stone but three: Castle Black, Eastwatch and the Shadow Tower.",
    note:"Who held it: in the books Donal Noye and four others stop the giant Mag the Mighty here, and all of them die with him. In the show it is Grenn and five brothers. In the books Grenn is not there and lives on.\nWho wanted it sealed: in the show (season 4, episode 7) Jon asks for it, and Alliser Thorne and Othell Yarwyck refuse. In A Dance with Dragons Bowen Marsh keeps asking, and Jon refuses.\nHow the dead got in: rangers carried two bodies through this tunnel, Othor and Jafer Flowers. They rose in the night.", src:[S.castleBlack, S.noye, S.mag, S.grennShow, S.marsh, S.wights] },
  { id:'silverwing', name:'Where Silverwing turned back', x:592, y:341, kind:'lore', k:1, region:'The Wall', tag:'canon', cr:0,
    blurb:"In 58 AC Queen Alysanne flew her dragon north from Castle Black. Three times she tried to pass the Wall, and three times Silverwing turned back south. The dragon had never refused her before.",
    note:"So in the books a dragon does not simply fly over. In the show Daenerys flies past the Wall with her three dragons (season 7, episode 6).", spot:"The histories name the castle, not the place in the sky.", src:[S.silverwing, S.dragonShow] },
  { id:'eastwatch-breach', name:'The broken Wall', x:674, y:349, kind:'lore', k:1, region:'The Wall', tag:'show', cr:0,
    blurb:"At the end of season 7 the Night King rides the dead dragon Viserion to Eastwatch, brings the Wall down there and leads the army of the dead through the gap.",
    note:"In the books the Wall still stands. Legend says that the Horn of Winter could bring it down.", src:[S.breachShow, S.horn] },
  { id:'seal-boats', name:'Boats round Eastwatch', x:717, y:353, kind:'lore', k:1, region:'The Bay of Seals', tag:'canon', cr:0,
    blurb:"Free folk cross the Bay of Seals in small boats and land behind the Wall. The galleys of Eastwatch patrol the bay, and sometimes they catch smugglers with weapons for the free folk.",
    note:"In A Dance with Dragons Jon lets the free folk through at Castle Black, but the mammoths are too big for the tunnel. The giants take them east, to go round the end of the Wall at Eastwatch.", src:[S.baySeals, S.eastwatch] },
  { id:'ruddy-hall', name:'Ruddy Hall', x:550, y:212, kind:'town', k:1, tag:'canon',
    blurb:"Tormund Giantsbane's hall, somewhere beyond the Wall, perhaps in the haunted forest.", src:[S.ruddy], approx:1 },
  { id:'whitetree', name:'Whitetree', x:514, y:338, kind:'town', k:1, tag:'canon',
    blurb:"A wildling village around a huge weirwood, found empty by the Night's Watch on the great ranging.", src:[S.btw, S.bookMap] },
  { id:'crasters-keep', name:"Craster's Keep", x:485, y:310, kind:'town', k:1, tag:'canon',
    blurb:"Craster's hall behind an earth bank in the haunted forest, north-west of Whitetree. He married his daughters and left his sons to the Others. The Watch mutinied here.", src:[S.craster, S.bookMap] },
  { id:'weirwood-grove', name:'The weirwood grove', x:578, y:350, kind:'lore', k:1, tag:'canon', cr:0,
    blurb:"A ring of nine weirwoods north of Castle Black, where Jon and Sam say their vows.", src:[S.btw], approx:1 },
  { id:'bridge-of-skulls', name:'The Bridge of Skulls', x:394.8, y:371, kind:'lore', k:1, tag:'canon',
    blurb:"The bridge over the Gorge, just past the western end of the Wall. It is named for the bones that lie below it.", note:"In A Storm of Swords the Weeper tries to cross it with three hundred wildlings. Bowen Marsh and the Watch stop him here, but lose more than a hundred brothers. In A Dance with Dragons the Watch expects him to try again.\nThe Wall ends here, at Westwatch-by-the-Bridge. The Shadow Tower, a little further east, is the last castle that still has men in it.", src:[S.skulls, S.skullsFight, S.gorge], cr:0, approx:1 },
  // the Wall and the Gift
  { id:'moles-town', name:"Mole's Town", x:550.6, y:384, kind:'town', k:2, tag:'canon', blurb:"A village half a league south of Castle Black on the kingsroad. It lives mostly underground, and its brothel is a buried vault.", note:"It is drawn a little further from the castle than half a league, so that both can be read.", src:[S.moles] },
  { id:'queenscrown', name:'Queenscrown', x:522, y:414, kind:'ruin', k:2, tag:'canon', blurb:"An empty village in the Gift with a tower on an island in a lake. Bran wargs into Hodor here.", src:[S.books], approx:1 },
  { id:'wall-dragon', name:'A dragon in the Wall?', x:634, y:345, kind:'lore', ice:1, k:2, tag:'theory', cr:0,
    blurb:"Jon feels the tunnel through the Wall is like the gullet of an ice dragon, and the wind like its breath.",
    note:"Reddit theory: an ice dragon is frozen inside the Wall, or the Wall itself rests on one. Jon's thoughts are canon; the dragon is not.", src:[S.ice, S.rWhat] },
  // the North
  { id:'westwatch', name:"Westwatch-by-the-Bridge", x:408, y:367.4, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:1.6, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"The westernmost castle of all, beside the Gorge and the Bridge of Skulls. In A Dance with Dragons Jon sends a small company of the Watch to hold it.", src:[S.westwatch, S.wall, S.bookMap], spot:"The two official maps disagree: one draws it across the Gorge, the other at the end of the Wall. It stands at the end of the Wall here." },
  { id:'sentinel-stand', nlab:'t', name:"Sentinel Stand", x:439, y:367.6, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon sends a small company of the Watch to hold it.", src:[S.wall] },
  { id:'greyguard', nlab:'b', name:"Greyguard", x:457, y:367.5, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Here the Wall stands on hills, near 900 feet high, with a big southern bend. Jon and the wildlings climb down here in A Storm of Swords; later a steward from the Shadow Tower holds it.", src:[S.wall] },
  { id:'stonedoor', nlab:'t', name:"Stonedoor", x:475, y:367.2, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon gives it to the free folk under Soren Shieldbreaker to settle and hold.", src:[S.wall] },
  { id:'hoarfrost-hill', nlab:'b', name:"Hoarfrost Hill", x:489, y:366.8, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned, and still empty at the end of A Dance with Dragons: Jon has named no commander yet.", src:[S.wall] },
  { id:'icemark', nlab:'t', name:"Icemark", x:503, y:366.3, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon sends thirty men under Bedwyck, twenty of the Watch and ten of Stannis's.", src:[S.wall] },
  { id:'nightfort', nlab:'b', name:"The Nightfort", x:517.5, y:365.9, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:1.6, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch, abandoned for two centuries.", note:"The oldest and largest castle on the Wall, and the first abandoned, under King Jaehaerys I. Under its kitchens a well leads down to the Black Gate. Jon gives it to Stannis as his seat. Legend: the Night's King, its 13th Lord Commander, ruled here with a corpse-pale bride. Theory: he was a Stark.", src:[S.wall, S.gate] },
  { id:'deep-lake', nlab:'t', name:"Deep Lake", x:530, y:365.5, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon garrisons it with free folk.", src:[S.wall] },
  { id:'queensgate', nlab:'b', name:"Queensgate", x:540.5, y:365.2, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon gives it to Morna White Mask and her free folk.", src:[S.wall] },
  { id:'oakenshield', nlab:'t', name:"Oakenshield", x:568.5, y:365.3, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon gives it to Tormund Giantsbane to settle and hold.", src:[S.wall] },
  { id:'woodswatch', nlab:'b', name:"Woodswatch-by-the-Pool", x:585, y:365.3, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon sends a small company of the Watch.", src:[S.wall] },
  { id:'sable-hall', nlab:'t', name:"Sable Hall", x:603, y:365.4, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon garrisons it with free folk. In 50 AC rebel brothers fled north from here.", src:[S.wall] },
  { id:'rimegate', nlab:'b', name:"Rimegate", x:621, y:365.4, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned, and still empty at the end of A Dance with Dragons: Jon has named no commander yet.", src:[S.wall] },
  { id:'long-barrow', nlab:'t', name:"The Long Barrow", x:637, y:365.4, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon sends spearwives under Iron Emmett, with Dolorous Edd.", src:[S.wall] },
  { id:'torches', nlab:'b', name:"The Torches", x:649, y:365.5, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon sends a small company of the Watch.", src:[S.wall] },
  { id:'greenguard', nlab:'t', name:"Greenguard", x:660, y:365.5, kind:'ruin', k:2, house:"The Night's Watch", tag:'canon', mz:2.4, cr:4, region:'The Wall',
    blurb:"One of the nineteen castles of the Night's Watch. Abandoned at the start of the books; only Castle Black, the Shadow Tower and Eastwatch are manned.", note:"Abandoned. Jon gives it to Devyn Sealskinner and his free folk.", src:[S.wall] },

  // the North, second pass (Dec 23)
  { id:'ramsgate', name:'Ramsgate', x:700, y:794, kind:'castle', k:2, tag:'canon', blurb:"A castle at the mouth of the Broken Branch, east of White Harbor and west of Widow's Watch. Wyman Manderly says he can deliver it to Stannis.", src:[S.rams], approx:1 },
  { id:'goldgrass', name:'Goldgrass', x:297, y:737, kind:'castle', k:2, house:'Stout', tag:'canon', mz:2.6, cr:4, blurb:"House Stout's modest keep by the eastern gate of Barrowton. Ramsay makes Lord Stout throw him a feast here.", src:[S.gold] },
  { id:'great-barrow', name:'The Great Barrow', x:272, y:724, kind:'ruin', k:2, tag:'canon', mz:2.2, cr:4, blurb:"The huge mound Barrowton is built around, in the barrowlands dotted with First Men graves.", note:"Legend: the tomb of the First King of the First Men.", src:[S.north, S.books], approx:1 },
  { id:'tumbledown-tower', name:'Tumbledown Tower', x:372, y:598, kind:'ruin', k:2, tag:'canon', mz:2.2, blurb:"Bran's name for a mossy, ancient watchtower in the wolfswood, far from any village. Bran, Hodor and the Reeds shelter in its vault.", src:[S.tumble], approx:1 },
  { id:'breakstone-hill', name:'Breakstone Hill', x:398, y:472, kind:'castle', k:2, house:'Flint', tag:'canon', blurb:"Seat of the Flints of Breakstone Hill, once First Men kings defeated by the Starks.", note:"Its spot is unpublished; the wiki thinks it lies in the northern mountains. The fan map puts it there too.", src:[S.brk, S.fan], approx:1 },
  { id:'mountain-clans', name:'The mountain clans', x:372, y:432, kind:'town', k:2, tag:'canon', blurb:"Houses Norrey, Wull, Harclay, Knott, Liddle, Burley and the Flints of the mountains hold the northern mountains between the wolfswood and the Wall. They march with Stannis to Winterfell.", note:"The Norreys live closest to the New Gift.", src:[S.north, S.gift], approx:1 },
  { id:'flints-finger', name:"Flint's Finger", x:60, y:866, kind:'castle', k:2, house:'Flint', tag:'canon', blurb:"Seat of the Flints of Flint's Finger, on the north shore of the peninsula west of the Neck, by Cape Kraken.", src:[S.north], approx:1 },
  { id:'winter-town', name:'The winter town', x:456, y:588, kind:'town', k:2, tag:'canon', mz:2.8, cr:4, blurb:"The town outside Winterfell's walls, nearly empty in summer and full when winter drives the smallfolk in.", src:[S.north], approx:1 },
  { id:'ironrath', name:'Ironrath', x:300, y:610, kind:'castle', k:2, house:'Forrester', tag:'game', mz:2.2, blurb:"Seat of House Forrester in the wolfswood, famous for its ironwood.", note:"From the Telltale game. The wiki lists House Forrester among the wolfswood clans, but the castle is not in the books.", src:[S.game, S.north], approx:1 },
  { id:'highpoint', name:'Highpoint', x:258, y:640, kind:'castle', k:2, house:'Whitehill', tag:'game', mz:2.2, blurb:"Seat of House Whitehill, the Forresters' rivals.", note:"From the Telltale game. House Whitehill is listed by the wiki; the castle is not in the books.", src:[S.game, S.north], approx:1 },
  { id:'gornes-way', name:"Gorne's Way", x:462, y:343, kind:'lore', k:1, tag:'legend', cr:0, mz:2.2, blurb:"Ygritte says there are hundreds of caves in the hills near Greyguard, and that deep down they all connect. One of them, Gorne's Way, is said to run right under the Wall.",
    note:"Three thousand years ago, the tale goes, the brother kings Gorne and Gendel led their people through it. Gorne killed the Stark king, and the king's son killed Gorne.\nThe caves are real in the story, since Jon stands in one. Nobody has found the way through. It lies under the wooded hills by the Wall, not under the Frostfangs.", src:[S.gorne, S.gendel, S.greyCave], approx:1 },
  { id:'forktop', name:'Forktop', x:256, y:230, kind:'lore', k:1, tag:'canon', cr:0, mz:2.2, blurb:"One of the largest peaks of the Frostfangs, as the Night's Watch calls it, by the Skirling Pass.", src:[S.fangs], approx:1 },
  { id:'castle-cerwyn', name:'Castle Cerwyn', x:470, y:600, kind:'castle', k:2, house:'Cerwyn', tag:'canon', blurb:"Seat of House Cerwyn, near a tributary of the White Knife south of Winterfell.", src:[S.north], approx:1 },
  { id:'hornwood', name:'Hornwood', x:640, y:652, kind:'castle', k:2, house:'Hornwood', tag:'canon', blurb:"Seat of House Hornwood, in the Hornwood forest north of White Harbor and south of the Dreadfort.", note:"By the end of A Dance with Dragons the Boltons hold it; the house is counted as deposed.", src:[S.north], approx:1 },
  { id:'widows-watch', name:"Widow's Watch", x:856, y:730, kind:'castle', k:2, house:'Flint', tag:'canon', blurb:"Seat of House Flint of Widow's Watch, on an isolated peninsula in the Shivering Sea east of Ramsgate.", src:[S.north], approx:1 },
  { id:'oldcastle', name:'Oldcastle', x:602, y:822, kind:'castle', k:2, house:'Locke', tag:'canon', blurb:"Seat of House Locke, south-east of White Harbor.", src:[S.north], approx:1 },
  { id:'kingshouse', name:'Kingshouse', x:810, y:346, kind:'castle', k:2, house:'Magnar', tag:'canon', region:'Skagos', blurb:"Seat of House Magnar on Skagos.", src:[S.skagos], approx:1 },
  { id:'deepdown', name:'Deepdown', x:815, y:404, kind:'castle', k:2, house:'Crowl', tag:'canon', region:'Skagos', blurb:"Seat of House Crowl on Skagos.", src:[S.skagos], approx:1 },
  { id:'driftwood-hall', name:'Driftwood Hall', x:791, y:369, kind:'castle', k:2, house:'Stane', tag:'canon', region:'Skagos', blurb:"Seat of House Stane on Skagos.", src:[S.skagos], approx:1 },
  { id:'skagos-unicorns', name:'Unicorns of Skagos', x:828, y:378, kind:'lore', k:2, tag:'legend', region:'Skagos', cr:0,
    blurb:"Skagos is a mountain island whose people are said to live in caves, eat their enemies and lure ships onto the rocks. Traders say their lords ride shaggy unicorns, and they sell unicorn horns.",
    note:"Rickon Stark is hidden here with Osha. Some blame Skagosi cannibals for the fall of Hardhome.", src:[S.skagos] },
];

// myths and fairy tales of the far North (Dec 23 research). im:1 = no source names a spot, so the place is imagined.
const MYTH_PLACES = [
  { id:'ice-spiders', name:'Ice-spider country', x:100, y:-300, kind:'lore', ice:1, k:1, region:'The Lands of Always Winter', tag:'legend', im:1, cr:0,
    blurb:"Old Nan says the Others hunted the last hero with packs of pale white spiders big as hounds. Sam remembers tales of the Others riding giant ice spiders.",
    note:"No one knows if they are real spiders of the frozen wastes or things of living ice, like the ice dragons. Sam also read of Others riding dead bears, direwolves and mammoths.", src:[S.spider, S.hero] },
  { id:'corpse-queen', name:'Where the corpse queen was seen', x:497, y:330, kind:'lore', ice:1, k:1, region:'Beyond the Wall', tag:'legend', im:1, cr:0, mz:1.6,
    blurb:"From the top of the Wall the thirteenth Lord Commander saw a woman with skin white as the moon and eyes like blue stars. He chased her, caught her, and gave her his soul. They ruled the Nightfort for thirteen years as the Night's King and his queen.",
    note:"Who was she? An Other, by her looks. Some maesters say a daughter of the Barrow King. One reader idea: their marriage sealed a pact between men and the Others.", src:[S.nk, S.rQueen] },
  { id:'milkwater-graves', name:'Opened graves of the Milkwater', x:323, y:172, kind:'lore', k:1, region:'Beyond the Wall', tag:'legend', im:1, cr:0, mz:1.6,
    blurb:"Mance Rayder's people searched along the Milkwater for the Horn of Winter. Ygritte says they opened half a hundred graves of heroes and kings and let their shades loose, and never found it.",
    note:"Joramun is said to have blown the horn and woken giants from the earth. Free folk believe it can bring down the Wall.", src:[S.horn] },
  { id:'gendel-caves', name:"Gendel's lost caves", x:452, y:325, kind:'lore', k:1, region:'Beyond the Wall', tag:'legend', im:1, cr:0, mz:1.9,
    blurb:"Gendel led his people back into the caves under the Wall and took a wrong turn. Ygritte says that on a still night you can hear their children's children's children sobbing under the hills. Gendel's children are always hungry.",
    note:"The North tells it otherwise: there Gendel died in the battle, like his brother Gorne. A song says the two first tricked a clan of the children and a family of giants out of these caves. Readers wonder if the caves of the North all join up far below.", src:[S.gendel, S.rUnder] },
  { id:'hollow-hills', name:'Hollow hills of the children', x:385, y:112, kind:'lore', k:1, region:'The haunted forest', tag:'legend', im:1, cr:0,
    blurb:"Old Nan: in the fastness of the woods the children still lived in their wooden cities and hollow hills, and the faces in the trees kept watch. The last hero searched for them for years.",
    note:"Leaf tells Bran her people have gone down into the earth, into the stones and into the trees.", src:[S.cotf, S.hero] },
  { id:'evil-giants', name:'Castle of the evil giants', x:40, y:-200, kind:'lore', k:1, region:'The Frostfangs', tag:'legend', im:1, cr:0,
    blurb:"One of Old Nan's stories: a man was shut in a dark castle by evil giants. He tricked them and escaped, but as soon as he was outside, the Others took him and drank his blood.",
    note:"The giants we meet beyond the Wall build nothing. A wildling song mourns the great mountain giants who ruled all the world; a reader theory says they raised the old black-stone buildings.", src:[S.giants, S.rGiants] },
  { id:'demon-mother', name:"The demon mother's dance", x:850, y:-195, lab:'l', kind:'lore', ice:1, k:1, region:'The Shivering Sea', tag:'legend', im:1, cr:0,
    blurb:"Sailors say the shimmering lights over the far Shivering Sea are the demon mother of the ice giants, dancing forever through the night to lure men north to their doom.",
    note:"Readers take the lights for the aurora. Bran sees a curtain of light at the end of the world.", src:[S.sea, S.giants] },
  { id:'blue-mists', name:'The freezing blue mists', x:830, y:30, lab:'l', kind:'lore', ice:1, k:1, region:'The Shivering Sea', tag:'legend', im:1, cr:0,
    blurb:"Pale blue mists drift across the Shivering Sea, sailors say, so cold that they freeze any ship they pass over.",
    note:"The Others also come with a white mist and the 'white cold'.", src:[S.sea, S.others] },
  { id:'mermaids', name:'Black-tailed mermaids', x:885, y:225, lab:'l', kind:'lore', ice:1, k:1, region:'The Shivering Sea', tag:'legend', im:1, cr:0,
    blurb:"The mermaids of the Shivering Sea have pale flesh and black-scaled tails, and are far more cruel than their sisters in the south. Drowned spirits rise at night to drag the living down.", src:[S.sea] },
  { id:'false-lights', name:'The false lights of Skagos', x:880, y:352, kind:'lore', k:2, region:'Skagos', tag:'legend', im:1, cr:0, mz:1.6,
    blurb:"The Skagosi are said to lure passing ships onto their rocks with false lights. Sailing past, Sam sees a wrecked galley with rooks and crabs at its dead crew.",
    note:"Other tales of Skagos: they once feasted on the people of Skane for a fortnight, and some blame Skagosi cannibals for the fall of Hardhome.", src:[S.skagos] },
  { id:'heriston-sea', name:"Heriston's hidden summer sea?", x:688, y:-842, kind:'lore', ice:1, k:1, region:'Beyond the White Waste', tag:'legend', im:1, cr:0,
    blurb:"No sailor has ever got through the ice of the White Waste. Its shores grow in winter and shrink in summer. Maester Heriston of White Harbor guessed that a warm summer sea lies hidden beyond it.",
    note:"An old real-world idea too: the Greeks' Hyperborea, and Mercator's open sea at the North Pole. On this map it is the open lead in the polar ice; the round pole plate shows it ringing the pole itself.", src:[S.waste] },
  { id:'north-pole', name:'The North Pole?', x:440, y:-906, kind:'lore', ice:1, k:1, region:'The frozen polar sea', tag:'theory', im:1, cr:0,
    blurb:"No book, map or maester places a North Pole. This frozen sea and the pole are made up for this map, past the White Waste where every source stops.",
    note:"A fan map with latitude lines draws the Arctic Circle just north of the Wall and puts the White Waste near 87° north, so the pole sits only a little past it. On a flat map like this one the pole is really the whole top edge; the round plate in the corner shows it as a point. The Atlas of Ice and Fire globe sets the known world on an Earth-sized planet, which is why there is a pole at all.", src:[S.lat, S.globe, S.waste] },
  // only in the TV show; hidden until the Show filter is on
  { id:'nk-made', name:'Where the children made the Night King', x:330, y:-60, kind:'lore', show:1, k:1, region:'The Lands of Always Winter', tag:'show', im:1, cr:0,
    blurb:"In the show, Bran sees the children of the forest bind a First Man to a weirwood inside a ring of standing stones and drive dragonglass into his heart. He becomes the first White Walker. The land is green then.",
    note:"Not in the books, where the Others' origin is unknown. George R. R. Martin has said a closer link between the Others and the children is possible.", src:[S.showNK, S.showLoaw, S.others] },
  { id:'ice-altar', name:'The ice altar', x:192, y:-488, kind:'lore', show:1, k:1, region:'The Lands of Always Winter', tag:'show', im:1, cr:0,
    blurb:"In the show, a White Walker carries Craster's last son to a circle of ice spires in the Lands of Always Winter, where the Night King turns the baby into a Walker.",
    note:"In the books Craster gives his sons to the Others, but what happens to them is never shown. His wives believe the boys become Others.", src:[S.showLoaw, S.others] },
  { id:'frozen-lake', name:'The frozen lake', x:598, y:262, kind:'lore', show:1, k:1, region:'Beyond the Wall', tag:'show', im:1, cr:0,
    blurb:"In the show, Jon's party hunting a wight is trapped on a frozen lake. Daenerys flies north to save them; the Night King kills Viserion and raises him.",
    note:"Not in the books.", src:[S.showLake] },
];
// notes for the lettered names: the regions, seas, rivers and islands. Each says what is book fact and what is a tale or a guess
export const NAME_LORE = {
  'The Frostfangs': { blurb:"A cruel mountain range of stone and ice beyond the Wall, north-west of the Shadow Tower. Hidden valleys lie between its peaks, and the Milkwater rises here at the foot of a glacier.",
    note:"In A Clash of Kings Mance Rayder gathers the free folk in these mountains. The easiest way in is to follow the Milkwater up to its source; the Giant's Stair and the Skirling Pass are the others. Tale: some free folk are said to worship dark gods beneath the mountains.", src:[S.fangs, S.milk] },
  'The Haunted Forest': { blurb:"The vast wood between the Frostfangs and the Shivering Sea. The Night's Watch gave it its name, and used to cut every tree within half a mile of the Wall.",
    note:"The story begins here, when three rangers meet the Others. Few rangers have gone deeper than fifty leagues. It is said that ash from the ruin of Hardhome fell on these trees for nearly six months.", src:[S.forest] },
  'The Wall': { blurb:"The great barrier of ice, stone and earth across the north of the Seven Kingdoms: a hundred leagues long and more than seven hundred feet high. It runs from the Gorge in the west to the Bay of Seals in the east.",
    note:"The Night's Watch built nineteen castles along it, and only three are manned when the books begin. From Castle Black to the east it runs straight as a sword; to the west it winds over the hills. Legend: Bran the Builder raised it.\nWhat it stops: the tales say spells woven into the ice keep the Others out. Coldhands, who is dead, cannot pass it, and a dragon once refused to fly over. But dead men who were carried through the tunnel rose again inside Castle Black. George R.R. Martin has said that more than ice went into it.", src:[S.wall, S.coldhands, S.silverwing, S.wights, S.ssmWall, S.bookMap] },
  'The Gorge': { blurb:"A deep gorge between the western end of the Wall and the Bay of Ice. The Bridge of Skulls crosses it, and wildling raiders climb down into it and up the other side to get round the Wall.",
    note:"How the Watch guards it: the Shadow Tower stands above it with two hundred men under Ser Denys Mallister. An earlier Lord Commander sent a patrol from Castle Black to the Shadow Tower every second day. George R.R. Martin has said that nothing bigger than a small band of raiders can get past this way.\nThe official map seems to run the Milkwater through it to the sea, and this map follows that.", src:[S.gorge, S.shadowTower, S.ssmGorge, S.bookMap], spot:"The books give no exact course, so its line on this map is an estimate." },
  "Brandon's Gift": { blurb:"The land for twenty-five leagues south of the Wall, given to the Night's Watch for its upkeep. Mole's Town stands on it, just below Castle Black.",
    note:"The Watch farmed it for thousands of years, but its brothers are now few and much of the land has gone back to the wild. Legend: the giver is usually said to be Bran the Builder, though some say it was another Brandon Stark.", src:[S.gift] },
  'The New Gift': { blurb:"Twenty-five more leagues south of Brandon's Gift, added for the Watch in the days of King Jaehaerys I, after Queen Alysanne had visited the Wall. Queenscrown stands here.",
    note:"Its villages paid the Watch in goods and labour, but wildling raids have emptied most of them. The two histories disagree about the Starks: one says the queen won Lord Alaric Stark over, the other that his house resented losing the land.", src:[S.gift] },
  'The Shivering Sea': { blurb:"The freezing sea east of Westeros and north of Essos, with the ice of the White Waste at its far end. Its waters are rich in fish, seals and whales.",
    note:"No sailor of the Seven Kingdoms is known to have gone past the Thousand Islands, so sailors' tales fill in the rest: ice dragons, black-tailed mermaids, and blue mists that freeze a ship. Those are legends, and this map marks them as such.", src:[S.sea, S.waste] },
  'The Bay of Ice': { blurb:"The bay between the Frozen Shore and the wolfswood, with Bear Island in it. The Gorge opens into its eastern end.",
    note:"The Wulls of the northern mountains fish here, and ironborn have raided its shores. In A Dance with Dragons Alysane Mormont's fighters hide in fishing boats and take Asha Greyjoy's ships.", src:[S.bayIce] },
  'The Bay of Seals': { blurb:"The bay at the eastern end of the Wall, reaching from the wild shore in the north down to the lands of House Umber. Eastwatch-by-the-Sea stands on it, and Skagos and Skane lie in it.",
    note:"The water is grey-green and rough, with rocks and whirlpools. Free folk still cross it in small boats to raid the North. Its name comes from the seals that live here.", src:[S.baySeals] },
  Milkwater: { blurb:"The river that starts in a lake under a glacier in the Frostfangs and runs south past the Fist of the First Men. Its water is milky and its banks are stony.",
    note:"Free folk bury their kings and heroes beside it, and Mance Rayder opened graves here in his hunt for the Horn of Winter. The official map seems to carry it on through the Gorge to the Bay of Ice, and this map follows that.", src:[S.milk, S.bookMap] },
  'Antler River': { blurb:"A river that rises in the north-east of the haunted forest in two branches and runs south-east into the Shivering Sea.",
    note:"It is known only from the official maps; the story never goes there.", src:[S.antler, S.bookMap] },
  "Storrold's Point": { blurb:"The headland beyond the Wall that reaches out into the Shivering Sea, with the ruins of Hardhome at its tip.",
    note:"Tale: The World of Ice & Fire reports that some tribes along it worship crab gods.", src:[S.storrold, S.hardhome] },
  Skane: { blurb:"An island of windswept hills and stony shores north of Skagos, believed to be empty. In A Dance with Dragons two ships of Lys run aground here.",
    note:"Tale: people lived here once, until men from Skagos landed, killed the men, carried off the women and feasted for two weeks. Fallen stones and overgrown foundations are left.", src:[S.skane, S.skagos] },
  Skagos: { blurb:"A large mountain island at the mouth of the Bay of Seals. Its name means stone in the Old Tongue, and its people call themselves the stoneborn. Houses Magnar, Crowl and Stane rule here.",
    note:"In name it answers to Winterfell; in practice it rules itself. When it rebelled in the time of King Daeron II, the war took years and killed Lord Barthogan Stark. Legend: the North tells tales of cannibals, unicorns and false lights here.", src:[S.skagos] },
};
const NORTH_NOTES = {
  fist: { tag:'canon', note:"Ghost digs up a buried cache of dragonglass here. Later the wights overwhelm the Watch in the fight at the Fist.", src:[S.fist, S.bookMap] },
  'white-harbor': { note:"Inside the city: the Wolf's Den, an old Stark fortress used as a prison, and the Manderlys' New Castle.", src:[S.north] },
  barrowton: { note:"House Dustin rules from Barrow Hall in the town; the Stouts' keep, Goldgrass, stands by the east gate.", src:[S.north, S.gold] },
  'bear-island': { note:"The Mormonts' seat on the island is Mormont Keep.", src:[S.north] },
  'castle-black': { nlab:'b', note:"One of only three castles of the Watch still manned when the books begin, with nearly six hundred brothers.", src:[S.wall] },
  'shadow-tower': { note:"Manned at the start of the books, with about two hundred brothers under Ser Denys Mallister.", src:[S.wall] },
  eastwatch: { note:"Manned at the start of the books: the Watch's port, with the smallest garrison, under Cotter Pyke. In the TV show only, the Night King's dead dragon brings the Wall down here.", src:[S.wall] },
  hardhome: { tag:'canon', note:"Destroyed in a single night six hundred years ago; for years after, screams came from the caves in the cliffs above, and men spoke of ghouls, demons and burning ghosts there. Some blame Skagosi cannibals.", src:[S.hardhome, S.skagos] },
  'heart-of-winter': { note:"The phrase is Bran's, in A Game of Thrones. What it is, no one knows. Readers: the Others' homeland or the place they are made; a hive mind that ends the Long Night if destroyed (others doubt it); the Ice Dragon's blue-eye star in the sky. The fan map puts it here, as a green garden in the ice.", src:[S.loaw, S.rHeart, S.rHeart2, S.fan, S.rOthers] },
  'crasters-keep': { note:"Old Nan says wildlings gave stolen women to the Others and bred half-human children in the Long Night. Craster's wives say he gives his sons to 'the cold gods' when the white cold comes.", src:[S.craster, S.bookMap, S.others] },
  nightfort: { note:"The oldest and largest castle on the Wall, and the first abandoned. Under its kitchens a well leads down to the Black Gate. Jon gives it to Stannis as his seat. Legend: here the Night's King ruled with his corpse queen for thirteen years, until Brandon the Breaker and the wildling king Joramun brought him down. He had been sacrificing to the Others, so his name was struck from every record. Tellers make him a Bolton, Umber, Flint, Magnar, Norrey or Woodfoot; Old Nan says he was a Stark, perhaps called Brandon. (George R. R. Martin says he is not the show's Night King.)", src:[S.wall, S.gate, S.nk] },
  winterfell: { note:"Theory: the true Horn of Winter is hidden in the crypts, not lost in a Frostfangs glacier.", src:[S.fangs] },
};
for (const p of NORTH_PLACES) PLACES.push({ ...p });
for (const p of MYTH_PLACES) PLACES.push({ ...p, myth: 1 });
for (const id in NORTH_NOTES) { const p = PLACES.find(q => q.id === id); if (p) Object.assign(p, NORTH_NOTES[id]); }

// ---------- which names show at which zoom ----------
// t is the zoom (screen px per map unit) where a place first appears. Lower rank wins the space when two names collide.
// The opening view on a desktop is about 0.68, the whole map about 0.28, right up close 3.6.
const T_OPEN = ['heart-of-winter', 'hardhome', 'fist', 'thenn', 'crasters-keep', 'three-eyed-crow', 'ice-dragons', 'ice-spiders', 'eastwatch', 'shadow-tower', 'nightfort', 'north-pole', 'freezing-flames', 'demon-mother', 'blue-mists'];
const T_NEAR = ['dreadfort', 'last-hearth', 'karhold', 'bear-island', 'deepwood', 'barrowton', 'moat-cailin', 'heriston-sea', 'evil-giants', 'cannibal-bay', 'mermaids', 'skirling-pass', 'horn-glacier', 'hollow-hills', 'false-lights', 'kingshouse', 'curtain-of-light',
  'nk-creation', 'ice-altar', 'frozen-lake', 'castle-of-the-dead', 'giants-pond', 'twins', 'harrenhal', 'gulltown', 'lannisport'];
const T_LATE = { goldgrass: 2, 'great-barrow': 1.7, 'winter-town': 2.2, 'moles-town': 1.7, queenscrown: 1.7, whitetree: 1.6, 'weirwood-grove': 1.6, 'bridge-of-skulls': 1.9, 'gornes-way': 1.9, 'gendel-caves': 1.7, 'corpse-queen': 1.5, 'milkwater-graves': 1.4, 'wall-dragon': 1.5, 'giants-stair': 1.3, forktop: 1.7, 'bear-boats': 1.5, 'seal-boats': 1.7, 'castle-tunnel': 2.3, 'black-gate': 2.3, 'wall-climb': 2.3, silverwing: 3.1, iceaxe: 2.9, 'eastwatch-breach': 1.9, 'tumbledown-tower': 1.6, ironrath: 1.5, highpoint: 1.5, 'temple-great-other': 1.1, westwatch: 1.6 };
for (const p of PLACES) {
  const wallKeep = p.region === 'The Wall' && !['westwatch', 'nightfort'].includes(p.id);
  p.t = p.major ? 0 : T_OPEN.includes(p.id) ? .5 : T_NEAR.includes(p.id) ? .82 : T_LATE[p.id] || (wallKeep ? 1.75 : p.y > 1000 ? .62 : 1.05);
  p.rank = p.major ? 0 : T_OPEN.includes(p.id) ? 1 : T_NEAR.includes(p.id) ? 2 : wallKeep ? 4 : 3;
}
// A small ink drawing for each tale, in place of one star for all of them
const ICON = { 'heart-of-winter': 'eye', 'castle-of-the-dead': 'ruin', 'temple-great-other': 'temple', 'ice-dragons': 'dragon', 'giants-pond': 'foot', 'freezing-flames': 'flame', 'cannibal-bay': 'bones', 'curtain-of-light': 'light', 'horn-glacier': 'horn',
  'giants-stair': 'stair', 'skirling-pass': 'pass', 'three-eyed-crow': 'weirwood', 'weirwood-grove': 'weirwood', 'wall-dragon': 'dragon', 'skagos-unicorns': 'unicorn', 'gornes-way': 'cave', forktop: 'pass', 'bridge-of-skulls': 'bridge', 'ice-spiders': 'spider', 'corpse-queen': 'crown', 'milkwater-graves': 'grave',
  'gendel-caves': 'cave', 'hollow-hills': 'weirwood', 'evil-giants': 'ruin', 'demon-mother': 'light', 'blue-mists': 'mist', mermaids: 'tail', 'false-lights': 'lantern', 'heriston-sea': 'sun', 'north-pole': 'pole', 'nk-creation': 'stones', 'ice-altar': 'stones', 'frozen-lake': 'lake',
  'bear-boats': 'boat', 'seal-boats': 'boat', 'wall-climb': 'climb', iceaxe: 'axe', 'black-gate': 'gate', 'castle-tunnel': 'tunnel', silverwing: 'dragon', 'eastwatch-breach': 'breach' };
// ink colours by kind of source; the map key uses the same dabs
export const LORE_INK = { canon: '#26313a', legend: '#1f6480', theory: '#a23327', fan: '#8a5a17', show: '#6a4690', game: '#8a5a17' };

// ---------- lettering ----------
// Every name follows a curve in map units, the way a hand-lettered map sets them. c: realm | region | sea | bay | wood | range | river | shore | tale | folk
// z: [appears, gone] in screen px per map unit. m: t = terrain only, p = political only.
const LET = {
  realm:  { f: 'sc', px: [13, 48], w: 44, sp: [.1, .55] },
  region: { f: 'sc', px: [10.5, 34], w: 27, sp: [.08, .5] },
  sea:    { f: 'it', px: [15, 46], w: 44, sp: [.06, .34] },
  bay:    { f: 'it', px: [12, 26], w: 21, sp: [.03, .2] },
  wood:   { f: 'it', px: [13, 26], w: 21, sp: [.02, .22] },
  range:  { f: 'it', px: [13, 26], w: 21, sp: [.02, .16] },
  shore:  { f: 'it', px: [11.5, 20], w: 15, sp: [.02, .18] },
  river:  { f: 'it', px: [11.5, 18], w: 8, sp: [.02, .16] },
  tale:   { f: 'it', px: [12, 21], w: 16, sp: [.02, .18] },
  folk:   { f: 'it', px: [11.5, 17], w: 9, sp: [.01, .12] },
  wall:   { f: 'sc', px: [11, 26], w: 20, sp: [.12, .8] },
};
export const LABELS = [
  // the far north
  { t: 'The Lands of Always Winter', c: 'realm', p: [[22, -122], [262, -160], [496, -124]], z: [0, 2.2] },
  { t: 'The Frozen Polar Sea', c: 'sea', p: [[60, -850], [330, -876], [600, -850]], ink: 'ice', z: [.24, 2.4] },
  { t: 'The White Waste', c: 'region', p: [[470, -582], [640, -604], [820, -574]], z: [.4, 2.4] },
  { t: 'Here be snarks and grumkins', c: 'tale', p: [[395, -268], [510, -326], [600, -340]], z: [.95, 9], myth: 1, tag: 'legend' },
  { t: "the ice dragons' range", c: 'tale', p: [[880, -700], [1010, -716], [1140, -694]], z: [.6, 3], myth: 1, tag: 'legend', ink: 'sea' },
  { t: 'Garden of the Great Other', c: 'folk', p: [[150, -487], [205, -494], [262, -487]], z: [2, 9] },
  // beyond the Wall
  { t: 'The Shivering Sea', c: 'sea', p: [[790, 118], [990, 156], [1210, 104]], z: [0, 2.6] },
  { t: 'The Haunted Forest', c: 'wood', p: [[462, 243], [548, 266], [640, 274]], z: [.5, 5] },
  { t: 'The Frostfangs', c: 'range', p: [[42, 66], [54, 168], [136, 282]], z: [.6, 3.2] },
  { t: 'The Frozen Shore', c: 'shore', p: [[-14, 236], [40, 300], [136, 336]], z: [.62, 3.4] },
  { t: 'The last of the giants', c: 'folk', p: [[176, 118], [224, 112], [272, 122]], z: [1.7, 9], myth: 1, tag: 'legend' },
  { t: 'Lorn Point', c: 'folk', p: [[112, 408], [136, 421], [160, 434]], z: [1.4, 9], ink: 'sea' },
  { t: "Storrold's Point", c: 'folk', p: [[737, 244], [741, 270], [738, 300]], z: [1.6, 9], ink: 'sea' },
  { t: 'Milkwater', c: 'river', p: [[368, 240], [377, 264], [384, 294]], z: [1.5, 9] },
  { t: 'Antler River', c: 'river', p: [[546, 236], [588, 240], [628, 247]], z: [1.9, 9] },
  { t: 'Ice-river clans', c: 'folk', p: [[78, 128], [118, 138], [160, 134]], z: [1.6, 9] },
  { t: 'Cave-dwellers', c: 'folk', p: [[322, 40], [360, 36], [398, 42]], z: [1.6, 9] },
  { t: 'Hornfoots', c: 'folk', p: [[486, 150], [516, 152], [546, 160]], z: [1.6, 9] },
  { t: 'Nightrunners', c: 'folk', p: [[430, 20], [466, 28], [500, 24]], z: [1.6, 9] },
  { t: 'The Gorge', c: 'folk', p: [[340, 411], [358, 403], [376, 390]], z: [1.9, 9] },
  // over the Wall from far off, under it while its castles are hidden, over it again once they show; the last one is the main one
  { t: 'The Wall', c: 'wall', p: [[566, 334], [618, 331], [670, 334]], z: [.34, .62], cut: 1, pr: 0 },
  { t: 'The Wall', c: 'wall', p: [[577, 374], [616, 376], [656, 374]], z: [.62, 1.62], cut: 1, pr: 0 },
  { t: 'The Wall', c: 'wall', p: [[594, 332], [638, 329], [682, 331]], z: [1.62, 9], pr: 0, w: -1 },
  { t: 'The Wall', c: 'wall', p: [[594, 316], [638, 313], [682, 315]], z: [1.62, 9], pr: 0, w: 1 }, // higher up while the ways are numbered along the Wall
  // the North
  { t: "Brandon's Gift", c: 'shore', p: [[606, 401], [650, 398], [694, 401]], z: [1.05, 5] },
  { t: 'The New Gift', c: 'shore', p: [[610, 427], [654, 423], [698, 429]], z: [1.05, 5] },
  { t: 'The North', c: 'realm', p: [[372, 706], [500, 676], [640, 704]], z: [0, 2.4] },
  { t: 'The Wolfswood', c: 'wood', p: [[244, 566], [330, 540], [418, 548]], z: [.62, 3.4] },
  { t: 'The Northern Mountains', c: 'range', p: [[262, 480], [352, 494], [448, 440]], z: [.95, 3.4] },
  { t: 'The Lonely Hills', c: 'range', p: [[652, 474], [706, 462], [760, 482]], z: [1, 3.4] },
  { t: 'The Sheepshead Hills', c: 'range', p: [[592, 604], [650, 582], [708, 594]], z: [1, 3.4] },
  { t: 'The Hornwood', c: 'shore', p: [[640, 690], [690, 680], [736, 694]], z: [1.4, 3.4] },
  { t: 'The Grey Cliffs', c: 'shore', p: [[866, 440], [892, 492], [882, 560]], z: [1, 5], ink: 'sea' },
  { t: 'The Barrowlands', c: 'range', p: [[318, 762], [390, 742], [468, 758]], z: [.8, 3.4] },
  { t: 'The Rills', c: 'shore', p: [[108, 752], [152, 776], [204, 780]], z: [.95, 5] },
  { t: 'The Stony Shore', c: 'shore', p: [[34, 730], [44, 680], [94, 628]], z: [1, 5], ink: 'sea', off: -20 },
  { t: 'Sea Dragon Point', c: 'shore', p: [[40, 470], [92, 474], [132, 492]], z: [1, 5], ink: 'sea' },
  { t: 'Long Lake', c: 'river', p: [[575, 420], [578, 452], [573, 486]], z: [1.6, 9] },
  { t: 'White Knife', c: 'river', p: [[540, 600], [548, 650], [558, 712]], z: [1.3, 9] },
  { t: 'Last River', c: 'river', p: [[706, 486], [742, 508], [770, 546]], z: [1.4, 9] },
  { t: 'Weeping Water', c: 'river', p: [[676, 550], [716, 566], [758, 572]], z: [1.4, 9] },
  { t: 'Broken Branch', c: 'river', p: [[660, 760], [700, 756], [738, 742]], z: [1.4, 9] },
  { t: 'Skagos', c: 'shore', p: [[788, 309], [814, 305], [841, 311]], z: [.82, 5], ink: 'sea' },
  { t: 'Skane', c: 'folk', p: [[752, 292], [768, 288], [786, 292]], z: [1.4, 9], ink: 'sea' },
  { t: 'Bay of Ice', c: 'bay', p: [[52, 424], [108, 440], [166, 444]], z: [.5, 4] },
  { t: 'Bay of Seals', c: 'bay', p: [[704, 398], [748, 428], [800, 436]], z: [.62, 4] },
  { t: 'The Bite', c: 'bay', p: [[640, 880], [706, 888], [770, 874]], z: [.4, 4] },
  { t: 'Blazewater Bay', c: 'bay', p: [[22, 806], [96, 828], [170, 824]], z: [.55, 4] },
  { t: 'Cape Kraken', c: 'shore', p: [[14, 886], [50, 902], [96, 902]], z: [1, 5] },
  { t: 'The Neck', c: 'range', p: [[346, 966], [408, 980], [468, 960]], z: [.4, 3.4] },
  { t: 'Crannogmen', c: 'folk', p: [[350, 934], [386, 928], [424, 934]], z: [1.6, 9] },
  // the south (on hold: placed once, not worked over)
  { t: 'The Sunset Sea', c: 'sea', p: [[-250, 1480], [-262, 1240], [-244, 1000]], z: [0, 2.6] },
  { t: 'The Narrow Sea', c: 'sea', p: [[1100, 1010], [1128, 1240], [1096, 1480]], z: [0, 2.6] },
  { t: 'The Summer Sea', c: 'sea', p: [[330, 2132], [520, 2152], [720, 2126]], z: [.24, 2.6] },
  { t: 'The Iron Islands', c: 'region', p: [[-70, 1106], [30, 1076], [150, 1100]], z: [.2, 2.6], ink: 'sea' },
  { t: 'The Riverlands', c: 'region', p: [[322, 1212], [420, 1180], [520, 1206]], z: [.2, 2.6] },
  { t: 'The Vale', pt: 'The Vale of Arryn', c: 'region', p: [[650, 1040], [752, 1012], [852, 1034]], z: [.2, 2.6] },
  { t: 'Mountains of the Moon', c: 'range', p: [[600, 1086], [690, 1076], [790, 1090]], z: [.9, 3.4] },
  { t: 'The Westerlands', c: 'region', p: [[86, 1366], [168, 1340], [252, 1362]], z: [.2, 2.6] },
  { t: 'The Crownlands', c: 'region', p: [[560, 1392], [640, 1360], [742, 1384]], z: [.2, 2.6] },
  { t: 'The Reach', c: 'realm', p: [[180, 1650], [300, 1602], [420, 1640]], z: [0, 2.4] },
  { t: 'The Stormlands', c: 'region', p: [[600, 1776], [694, 1742], [800, 1766]], z: [.2, 2.6] },
  { t: 'Dorne', c: 'realm', p: [[380, 2024], [490, 2000], [600, 2020]], z: [0, 2.4] },
  { t: 'The Red Mountains', c: 'range', p: [[290, 1850], [376, 1836], [470, 1858]], z: [.7, 3.4] },
  { t: 'The Kingswood', c: 'wood', p: [[560, 1580], [628, 1568], [700, 1584]], z: [.8, 3.4] },
  { t: "Ironman's Bay", c: 'bay', p: [[176, 1184], [222, 1194], [270, 1184]], z: [.62, 4] },
  { t: 'Blackwater Bay', c: 'bay', p: [[640, 1502], [694, 1512], [752, 1500]], z: [.62, 4] },
  { t: 'Shipbreaker Bay', c: 'bay', p: [[800, 1604], [856, 1614], [916, 1602]], z: [.62, 4] },
  { t: 'Sea of Dorne', c: 'bay', p: [[610, 1850], [674, 1862], [744, 1850]], z: [.45, 4] },
];

for (const l of LABELS) l.lore = NAME_LORE[l.t] || NAME_LORE['The ' + l.t] || null;

export const STYLES = {
  // the watercolour, repainted: quieter rock, colder snow, no fog
  watercolor: {
    id: 3, gl: { cDeep:'#0d4356', cSea:'#17677a', cShallow:'#3f979c', cCoast:'#9dd0c4', cSnow:'#f8f6f1', cIce:'#d3e6ec', cCold:'#bdc88f', cGrass:'#a0c053', cGrass2:'#64993f', cHigh:'#c6a873', cRed:'#c9653c', cSand:'#e9aa52', cForest:'#1f4a33', cTreeL:'#437a47', cTreeD:'#17392a', cInk:'#232a2a', cPaper:'#f4efe3', cShadow:'#66679c', kA:[.55, 1, 1, 2.6], kB:[.3, 0, 1, 0] },
    coast: { c:'rgba(34,42,46,0.9)', w:1.05 }, river: { c:'#1d6580', k:1 }, frozen:'#8fb9cb', road: { c:'rgba(126,58,34,0.8)', w:.95, dash:[3.2, 2.8] },
    ink:'#26313a', paper:'rgba(247,243,234,', seaInk:'#eef5ee', seaHalo:'rgba(13,58,76,', sel:'#a23327',
    let: { realm:'rgba(38,49,58,0.78)', region:'rgba(38,49,58,0.8)', wood:'#1c3a2b', range:'#4b3f55', shore:'#3b3f46', river:'#155a76', tale:'#1f6480', folk:'#5a4d3c', wall:'#26313a', ice:'#3d6a80' },
  },
  // Night's Watch: the dark painted relief
  relief: {
    id: 1, gl: { cDeep:'#07182a', cSea:'#0e2a40', cShallow:'#1c4c5d', cCoast:'#2c6a74', cSnow:'#ccd3da', cIce:'#a9c0cc', cCold:'#58723b', cGrass:'#67883c', cGrass2:'#4b6b2b', cHigh:'#7b7451', cRed:'#a4713f', cSand:'#cda96d', cForest:'#2b4622', cTreeL:'#3c5a2c', cTreeD:'#22351a', cInk:'#101810', cPaper:'#e9e2cf', kA:[1, .5, 0, 4], kB:[0, .4, 1, 0] },
    coast: null, river: { c:'rgba(22,48,74,0.92)', k:.85 }, frozen:'rgba(120,150,170,0.85)', road: { c:'rgba(240,226,190,0.5)', w:.9, dash:[2.4, 3] },
    ink:'#0a141b', paper:'rgba(236,240,243,', seaInk:'#dbe8ee', seaHalo:'rgba(4,14,24,', sel:'#d9a23a',
    // names on moonlit snow: deeper inks, a heavier stroke, and a clear patch of snow behind each letter where it crosses rock
    lore: { canon: '#0a141b', legend: '#083f5a', theory: '#86150c', fan: '#623a04', show: '#43237a', game: '#623a04' }, bold: .55, halo: [[9, .3], [6, .5], [3.4, .92]], seaHal: [[6, .4], [3, .85]], up: { range: 1.14, shore: 1.2, wall: 1.1, folk: 1.1, region: 1.06, river: 1.1, tale: 1.1 },
    let: { realm:'#0a141b', region:'#0a141b', wood:'#0f2417', range:'#17171f', shore:'#0f1c24', river:'#083248', tale:'#083f5a', folk:'#17171a', wall:'#0a141b', ice:'#0c2c3e' },
  },
};
// ---------- winter: how cold it is, and so where the snow lies ----------
// One field of temperatures drives everything: the snow on the ground, the trees, the ice and the figures that are written out. So the picture and the numbers cannot disagree.
// Every figure is an estimate (see research/Winter-research). Rows: map latitude; columns: the five stops of the dial, long summer to cruel winter. Degrees Celsius, a typical day.
const TEMP_Y = [-900, -500, 100, 373, 568, 860, 1270, 1485, 1754, 1985];
const TEMP_T = [
  [-15, -21, -30, -40, -50],
  [-12, -18, -26, -35, -45],
  [ -3,  -8, -17, -26, -38],
  [  4,  -4, -11, -17, -28],
  [ 11,   1,  -5,  -9, -18],
  [ 16,   8,   0,  -5, -13],
  [ 21,  14,   6,  -2,  -9],
  [ 24,  17,  10,   0,  -7],
  [ 25,  19,  14,   7,  -2],
  [ 29,  26,  22,  17,   8],
];
export const SEASON_NOW = 1; // the stop the map was painted at before it had a dial: the first snows of autumn
export function tempAt(x, y, w) { // smooth between rows, straight between stops. The east runs a little colder than the west, as in the Bristol climate model
  let i = 0; while (i < TEMP_Y.length - 2 && y > TEMP_Y[i + 1]) i++; const u = clamp((y - TEMP_Y[i]) / (TEMP_Y[i + 1] - TEMP_Y[i]), 0, 1), c = Math.min(3, Math.max(0, Math.floor(w))), f = clamp(w - c, 0, 1), at = r => mix(TEMP_T[r][c], TEMP_T[r][c + 1], f);
  return mix(at(i), at(i + 1), u) - clamp((x - 520) / 400, -1, 1) * 1.2;
}
// how much snow lies: none above about 2 degrees, patches near freezing, all white by about 5 below
const lies = t => sstep(2.2, -4.6, t);
const snowAt = (x, y, w) => lies(tempAt(x, y, w));
// for the ground itself: near freezing the snow lies in white patches with bare earth between, not as a grey veil
const patchy = t => sstep(1.3, -2.1, t);
// the close-ups wear the season too. f: how much snow against the first painting (1); g: 0 as painted, 1 high summer or deep winter
const siteSeason = w => ({ w, f: w <= 1 ? sstep(.15, 1, w) : 1 + .34 * sstep(1, 3, w), sum: 1 - sstep(.1, 1, w), win: sstep(1, 3, w), ice: sstep(1.6, 3.2, w) });
const SUMMER = { day: { snow: ['#8f8a90', '#b7aea3', '#d6cdbd'], ground: '#cbcf9b', cool: '#b3bf84', grass: '#93ab58', field: '#d9c987', mud: '#b2946c' }, night: { snow: ['#434b57', '#69727d', '#8f98a2'], ground: '#55655a', cool: '#44564e', grass: '#3f5644', field: '#6b6b52', mud: '#5b5148' } };
const WINTER = { day: { ground: '#f8f8f8', cool: '#cfdaec', grass: '#e2e8ea', field: '#eceff0', mud: '#d5cfca', leafL: '#8f9a86', leafD: '#55655c', moat: '#b9d6dc', deep: '#7fb0c0', bank: '#cfd6d2', ice: '#e8f3f5', firL: '#5c8574', firD: '#1d3c3a' }, night: { ground: '#8c9db0', cool: '#61758f', grass: '#6b7a80', field: '#75848c', mud: '#6a686c', moat: '#4d7183', deep: '#2f4f62', bank: '#5d6c76', ice: '#7a97a8' } };
const hx = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], t) * 255).toString(16).padStart(2, '0')).join('');
function seasonColours(Q, night, e) {
  if (e.w === 1) return Q; const n = night ? 'night' : 'day', out = { ...Q, spring: Q.moat }, lay = (P, t) => { if (t > 0) for (const k in P) out[k] = Array.isArray(P[k]) ? P[k].map((c, i) => hx(out[k][i], c, t)) : hx(out[k], P[k], ['moat', 'deep', 'ice'].includes(k) ? e.ice : t); };
  lay(SUMMER[n], e.sum); lay(WINTER[n], e.win); return out;
}
const KCOL = KINGDOM_COLORS, KRGB = KCOL.map(hex);
const NS = 256, NM = 255;
function noiseTile(seed) {
  const r = rng(seed), T = new Float32Array(NS * NS); let amp = .5;
  for (const cells of [4, 8, 16, 32, 64]) {
    const L = new Float32Array(cells * cells); for (let i = 0; i < L.length; i++) L[i] = r();
    const cs = NS / cells;
    for (let y = 0; y < NS; y++) {
      const gy = y / cs, iy = Math.floor(gy), fy = gy - iy, sy = fy * fy * (3 - 2 * fy), y0 = (iy % cells) * cells, y1 = ((iy + 1) % cells) * cells;
      for (let x = 0; x < NS; x++) {
        const gx = x / cs, ix = Math.floor(gx), fx = gx - ix, sx = fx * fx * (3 - 2 * fx), x0 = ix % cells, x1 = (ix + 1) % cells;
        const a = L[y0 + x0], b = L[y0 + x1], c = L[y1 + x0], d = L[y1 + x1];
        T[y * NS + x] += amp * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy);
      }
    }
    amp *= .5;
  }
  let mn = 1e9, mx = -1e9; for (let i = 0; i < T.length; i++) { if (T[i] < mn) mn = T[i]; if (T[i] > mx) mx = T[i]; }
  for (let i = 0; i < T.length; i++) T[i] = (T[i] - mn) / (mx - mn);
  return T;
}
function nsm(T, x, y) {
  const fx = Math.floor(x), fy = Math.floor(y), ax = x - fx, ay = y - fy, ix = fx & NM, ix1 = (ix + 1) & NM, r0 = (fy & NM) * NS, r1 = ((fy + 1) & NM) * NS;
  const a = T[r0 + ix], b = T[r0 + ix1], c = T[r1 + ix], d = T[r1 + ix1], top = a + (b - a) * ax;
  return top + (c + (d - c) * ax - top) * ay;
}
function fsamp(arr, FW, FH, x, y, o) {
  let fx = (x - OX) / FS - .5, fy = (y - OY) / FS - .5;
  if (fx < 0) fx = 0; else if (fx > FW - 1.001) fx = FW - 1.001;
  if (fy < 0) fy = 0; else if (fy > FH - 1.001) fy = FH - 1.001;
  const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = (iy * FW + ix) * 4, j = i + FW * 4;
  const w00 = (1 - ax) * (1 - ay) / 255, w10 = ax * (1 - ay) / 255, w01 = (1 - ax) * ay / 255, w11 = ax * ay / 255;
  o[0] = arr[i] * w00 + arr[i + 4] * w10 + arr[j] * w01 + arr[j + 4] * w11;
  o[1] = arr[i + 1] * w00 + arr[i + 5] * w10 + arr[j + 1] * w01 + arr[j + 5] * w11;
  o[2] = arr[i + 2] * w00 + arr[i + 6] * w10 + arr[j + 2] * w01 + arr[j + 6] * w11;
  o[3] = arr[i + 3] * w00 + arr[i + 7] * w10 + arr[j + 3] * w01 + arr[j + 7] * w11;
}
// pack ice thickening northward into a solid cap: a signed distance (negative = ice), 1e9 where there is none
function polarD(N1, N2, x, y) {
  if (y > POLE_Y0) return 1e9;
  const t = sstep(POLE_Y0, POLE_Y1, y), n = .55 * nsm(N1, x * .08 + 5, y * .08 + 3) + .45 * nsm(N2, x * .21 + 13, y * .21 + 7);
  const lead = 1 - sstep(0, .05, Math.abs(nsm(N2, x * .07 + 71, y * .07 + 29) - .5)); // open leads of black water between floes
  return -((n - .5) * 4.2 + .5 + t * 1.7 - 1.15 - lead * 1.1 * (1 - .45 * t)) * 16;
}
function sdfAt(S, x, y) {
  const SD = S.data, W = S.w, H = S.h;
  let fx = (x - OX) * SDR - .5, fy = (y - OY) * SDR - .5;
  if (fx < 0) fx = 0; else if (fx > W - 1.001) fx = W - 1.001;
  if (fy < 0) fy = 0; else if (fy > H - 1.001) fy = H - 1.001;
  const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = (iy * W + ix) * 2, j = i + W * 2;
  const w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
  const dC = SD[i + 1] * w00 + SD[i + 3] * w10 + SD[j + 1] * w01 + SD[j + 3] * w11 - 128;
  if (dC >= 7 || dC <= -7) return dC;
  return (SD[i] * w00 + SD[i + 2] * w10 + SD[j] * w01 + SD[j + 2] * w11 - 128) / 16;
}
function hAt(Hf, W, H, x, y) {
  let fx = (x - OX) * HDR - .5, fy = (y - OY) * HDR - .5;
  if (fx < 0) fx = 0; else if (fx > W - 1.001) fx = W - 1.001;
  if (fy < 0) fy = 0; else if (fy > H - 1.001) fy = H - 1.001;
  const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = iy * W + ix;
  const t = Hf[i] + (Hf[i + 1] - Hf[i]) * ax, u = Hf[i + W] + (Hf[i + W + 1] - Hf[i + W]) * ax;
  return t + (u - t) * ay;
}
async function buildHeight(F, S, N1, N2) {
  const W = Math.ceil(GW * HDR), H = Math.ceil(GH * HDR), out = new Float32Array(W * H), a = new Float32Array(4), b = new Float32Array(4), e = new Float32Array(4);
  let t0 = performance.now();
  for (let j = 0; j < H; j++) {
    const y = OY + (j + .5) / HDR;
    for (let i = 0; i < W; i++) {
      const x = OX + (i + .5) / HDR; if (sdfAt(S, x, y) > 4) continue;
      fsamp(F.tex.A, F.w, F.h, x, y, a); fsamp(F.tex.B, F.w, F.h, x, y, b); fsamp(F.tex.E, F.w, F.h, x, y, e);
      const mp = e[2], sm = a[0] + a[1] + a[2] + a[3] + b[0] + b[1] + b[2] + 1e-3;
      const m = clamp((b[0] + b[1] + a[0] * sstep(.3, .65, mp)) / sm, 0, 1), hb = sstep(.04, .95, m);
      let hv = .06 * nsm(N1, x * 1.15 + 5, y * 1.15 + 9) + .22 * mp;
      if (hb > 0) {
        const wx = x + (nsm(N1, x * .45, y * .45) - .5) * 70, wy = y + (nsm(N2, x * .45 + 40, y * .45 + 17) - .5) * 70;
        const r1 = 1 - Math.abs(2 * nsm(N2, wx * 1.92, wy * 1.92) - 1), r2 = 1 - Math.abs(2 * nsm(N1, wx * 4.1 + 13, wy * 4.1 + 29) - 1);
        hv += hb * (.2 + .8 * (.62 * r1 * r1 + .38 * r2 * r2 * r1)) * (.55 + .45 * hb);
      }
      out[j * W + i] = hv;
    }
    if (performance.now() - t0 > 12) { await tick(); t0 = performance.now(); }
  }
  return { d: out, w: W, h: H };
}
// Rock and moor change colour with latitude: bare grey under the snow, heather and turf in the North, ochre in the south.
const STRAW = hex('#c3b482'), BARE = hex('#a99a78'), ROCKN = hex('#d3d4da'), ROCKM = hex('#bcbd93'), MOORN = hex('#dfe2d2'), DRIFT = hex('#b3c8e0'), DUSK = hex('#d3d6e8'), ICEEDGE = hex('#9cc4d2'), COLDSEA = hex('#173c55'), MARSH = hex('#8fae5a');
async function paintRegion(S, st, polOn, x0, y0, wW, hW, k, cancelled, W4 = SEASON_NOW) {
  const turned = W4 !== SEASON_NOW, melt = W4 < SEASON_NOW, seaS = turned ? (W4 - SEASON_NOW) * (melt ? 160 : 330) : 0; // at its own stop the painting is the same as it always was
  const W = Math.max(1, Math.round(wW * k)), H = Math.max(1, Math.round(hW * k));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), img = c.createImageData(W, H), out = img.data;
  const F = S.F, TA = F.tex.A, TB = F.tex.B, TC = F.tex.C, TD = F.tex.D, TE = F.tex.E, FW = F.w, FH = F.h, SS = S.S, N1 = S.N1, N2 = S.N2, HF = S.H.d, HW = S.H.w, HH = S.H.h;
  const P = {}; for (const key in st.gl) if (typeof st.gl[key] === 'string') P[key] = hex(st.gl[key]);
  const DE = P.cDeep, SE = P.cSea, SH = P.cShallow, CO = P.cCoast, SN = P.cSnow, IC = P.cIce, CD = P.cCold, GR = P.cGrass, GR2 = P.cGrass2, HI = P.cHigh, RD = P.cRed, SA = P.cSand, FO = P.cForest, PA = P.cPaper;
  const WC = st.id === 3, shK = st.gl.kA[0], texK = st.gl.kA[1], poolK = st.gl.kB[0], cloudK = st.gl.kB[1];
  const ex = WC ? 24 : 34, Ln = Math.hypot(.62, .72, .62), lx = -.62 / Ln, ly = -.72 / Ln, lz = .62 / Ln, he = 1.2;
  const lineHalf = clamp(1.25 / k, .35, 1.8), hx0 = Math.round(x0 * k), hy0 = Math.round(y0 * k), SHP = WC ? P.cShadow : null, gk = 1 / Math.max(k, .6), fine = sstep(1, 2, k);
  const a = new Float32Array(4), b = new Float32Array(4), q0 = new Float32Array(4), q1 = new Float32Array(4), q2 = new Float32Array(4);
  let t0 = performance.now();
  for (let j = 0; j < H; j++) {
    const y = y0 + (j + .5) / k, coldS = 1 - sstep(-150 + seaS, 620 + seaS, y), iceB = y < POLE_Y0 + 60;
    for (let i = 0; i < W; i++) {
      const x = x0 + (i + .5) / k;
      let d = sdfAt(SS, x, y); const outside = Math.max(x - OX - GW, y - OY - GH, OX - x, OY - y);
      if (outside > 0) d = Math.max(d, 40) + outside;
      let pice = 0, pd = 1e9; const dReal = d; // the sea keeps its real depth; the polar ice only sets where the ice is
      if (y < POLE_Y0) { pd = polarD(N1, N2, x, y); if (pd < d) { d = pd * 2.6; pice = d < 1 ? 1 : 0; } }
      const land = clamp(.5 - d * k, 0, 1), wild = y > 355 && y < 435 && x < 403 ? wildTo(x) : 360;
      let sr = 0, sg = 0, sb = 0, lr = 0, lg = 0, lb = 0;
      if (land < 1) {
        const dd = dReal > 0 ? dReal : 0;
        const n1 = .62 * nsm(N1, x * .32, y * .32) + .38 * nsm(N2, x * .14 + 37, y * .14 + 91), n2 = nsm(N2, x * 1.8 + 11, y * 1.8 + 5);
        const depth = sstep(0, WC ? 135 : 150, dd + (n1 - .5) * 55);
        let t = sstep(0, .28, depth); sr = SH[0] + (SE[0] - SH[0]) * t; sg = SH[1] + (SE[1] - SH[1]) * t; sb = SH[2] + (SE[2] - SH[2]) * t;
        t = sstep(.28, 1, depth); sr += (DE[0] - sr) * t; sg += (DE[1] - sg) * t; sb += (DE[2] - sb) * t;
        if (WC) {
          // the northern sea turns from teal to a cold slate, and every sea is laid in long, uneven strokes
          t = coldS * .62 * sstep(.1, .9, depth); sr += (COLDSEA[0] - sr) * t; sg += (COLDSEA[1] - sg) * t; sb += (COLDSEA[2] - sb) * t;
          const bw = nsm(N1, x * .035 + 17, y * .085 + 5), sw = nsm(N2, x * .09 + y * .05 + 7, y * .5 - x * .12 + 31), t1 = dd - (6 + 5 * n1), t2 = dd - (17 + 6 * n2 + 6 * n1), t3 = dd - (34 + 16 * n1);
          let m = (.84 + .3 * bw) * (.93 + .14 * sw) * (.96 + .08 * n2) * (1 - .15 * Math.exp(-t1 * t1 / 1.3) - .09 * Math.exp(-t2 * t2 / 3.2) - .05 * Math.exp(-t3 * t3 / 6)); if (polOn) m *= .9;
          sr *= m; sg *= m; sb *= m;
          t = Math.exp(-dd / 3.2) * .62; sr += (CO[0] - sr) * t; sg += (CO[1] - sg) * t; sb += (CO[2] - sb) * t;
        } else { let m = .9 + .2 * n2; if (polOn) m *= .88; sr *= m; sg *= m; sb *= m; t = Math.exp(-dd / 5) * .35; sr += (CO[0] - sr) * t; sg += (CO[1] - sg) * t; sb += (CO[2] - sb) * t; }
        if (turned && dReal < 60) { const ti = tempAt(x, y, W4), R = sstep(-7, -30, ti) * 34; if (R > 0) { const q = 1 - sstep(R * .55, R, dd + (n1 - .5) * 16 + (n2 - .5) * 5), lead = 1 - sstep(.02, .07, Math.abs(nsm(N2, x * .11 + 71, y * .11 + 29) - .5)); const pt = q * (.86 - .5 * lead) * (polOn ? .7 : 1); sr += (IC[0] * .97 - sr) * pt; sg += (IC[1] - sg) * pt; sb += (IC[2] - sb) * pt; } }
        if (pd < 30) { const ht = Math.exp(-Math.max(pd, 0) / 5) * .55 * sstep(POLE_Y0, POLE_Y0 - 60, y); sr += (CO[0] - sr) * ht; sg += (CO[1] - sg) * ht; sb += (CO[2] - sb) * ht; }
        if (iceB) { const pt = sstep(POLE_Y0 + 60, POLE_Y1, y) * .34; sr += (IC[0] * .8 - sr) * pt; sg += (IC[1] * .85 - sg) * pt; sb += (IC[2] * .9 - sb) * pt; }
      }
      if (land > 0) {
        const wx = x + (nsm(N1, x * 1.34 + 3, y * 1.34 + 7) - .5) * 11, wy = y + (nsm(N2, x * 1.34 + 19, y * 1.34 + 2) - .5) * 11;
        fsamp(TA, FW, FH, wx, wy, a); fsamp(TB, FW, FH, wx, wy, b);
        let s0 = a[0], s1 = a[1], s2 = a[2], s3 = a[3], s4 = b[0], s5 = b[1], s6 = b[2], sum = s0 + s1 + s2 + s3 + s4 + s5 + s6;
        if (sum < .05) { s0 = s1 = s3 = s4 = s5 = s6 = 0; s2 = 1; sum = 1; }
        if (pice) { const pv = nsm(N1, x * .2 + 3, y * .2 + 9); s0 = .35 + .45 * pv; s1 = 1 - s0; s2 = s3 = s4 = s5 = s6 = 0; sum = 1; b[3] = 0; }
        const inv = 1 / sum; s0 *= inv; s1 *= inv; s2 *= inv; s3 *= inv; s4 *= inv; s5 *= inv; s6 *= inv;
        const nv0 = nsm(N1, x * .29 + 51, y * .29 + 13), ku = turned && melt ? x + (nsm(N2, x * .05 + y * .03, y * .06 - x * .02 + 5) - .5) * 60 : 0, kv = turned && melt ? y + (nsm(N2, y * .05 - x * .03 + 37, x * .06 + y * .02 + 71) - .5) * 60 : 0, nv = turned && melt && y < 900 ? mix(nsm(N1, ku * .07 + kv * .045 + 11, kv * .075 - ku * .04 + 43) * .5 + nsm(N2, ku * .21 - kv * .13 + 3, kv * .2 + ku * .14 + 17) * .32 + nsm(N1, x * .8 + y * .5, y * .8 - x * .5 + 29) * .18, nv0, sstep(700, 900, y)) : nv0, nb = nsm(N2, x * .11 + 7, y * .11 + 43);
        let blobK = 0, north = 0;
        if (WC) {
          fsamp(TE, FW, FH, wx, wy, q2); blobK = q2[3]; if (blobK > 0) { const mv = (s4 + s6) * blobK; s4 *= 1 - blobK; s6 *= 1 - blobK; s3 += mv; }
          // climate: stray meadows from the flat source map turn to snow beyond the Wall and to moor in the North; the fan map's one green garden stays
          north = 1 - sstep(470, 860, y + (nb - .5) * 190); if (s4 > 0 && y > 600 && y < 860 && x > 262 && x < 566) { const mv = s4 * .78 * sstep(600, 640, y) * (1 - sstep(815, 860, y)) * sstep(262, 310, x) * (1 - sstep(520, 566, x)); s4 -= mv; s2 += mv; } // the Barrowlands are downs, not rock
          if (s3 > 0 && Math.abs(x - 556) < 62 && Math.abs(y - 764) < 52) { const mv = s3 * (1 - sstep(40, 58, Math.hypot((x - 556) * .8, y - 764))); s3 -= mv; s2 += mv; }
          const garden = y < -380 && Math.hypot(x - 222, y + 452) < 48;
          if (!garden) { const far = 1 - sstep(330, 420, y + (nv - .5) * 60); let mv = s3 * far; s3 -= mv; s0 += mv; mv = s2 * far; s2 -= mv; s0 += mv; mv = s3 * north * .85; s3 -= mv; s2 += mv; }
          // the Gift and the northern moor carry snow in the hollows
          if (y > 330 && y < 760) { const patch = sstep(.5, .62, nb * .6 + nv * .4 + (1 - sstep(380, 640, y)) * .34 - .12) * (1 - sstep(560, 700, y)) * .92, mv = s2 * patch; s2 -= mv; s0 += mv; }
          else if (y >= 760 && s0 > 0) { const mv = s0 * sstep(680, 760, y) * .7; s0 -= mv; s2 += mv; }
        }
        let cover = 0, dry = 0;
        if (turned) { // the dial: snow comes and goes with the temperature, first on high ground, and never along a straight line
          const q1w = nsm(N1, x * .13 + y * .05 + 21, y * .16 - x * .04 + 9), q2w = nsm(N2, x * .52 + y * .2 + 5, y * .6 - x * .16 + 61), q3w = nsm(N1, x * 1.5 + 43, y * 1.7 + 17), wob = (nb - .5) * 4 + (q1w - .5) * 6 + (q2w - .5) * 6.5 + (q3w - .5) * 3, high = 4.5 * (s4 + s5), t0 = tempAt(x, y, W4), t = t0 + wob - high; cover = patchy(t); dry = sstep(13, 1, t0 + wob * .4) * (melt ? 0 : 1);
          if (melt) { const was = y > 330 ? 1 : patchy(t), go = s0 * (1 - Math.min(was, cover)) * sstep(-700, -300, y) * mix(1, sstep(.63, .7, q1w * .42 + q2w * .2 + nsm(N1, ku * .05 - kv * .02 + 61, kv * .055 + ku * .025 + 9) * .38 + sstep(60, 340, y) * .1 - .05 + (q3w - .5) * .1), 1 - sstep(345, 395, y)); s0 -= go; s2 += go * .8; s3 += go * .2 * sstep(300, 460, y); s4 += go * .2 * (1 - sstep(300, 460, y)); const gr = s2 * .62 * sstep(360, 620, y) * (1 - sstep(980, 1100, y)); s2 -= gr; s3 += gr; }
          else { const m2 = s2 * cover, m3 = s3 * cover, m4 = s4 * cover * .82, m5 = s5 * cover * .7, m6 = s6 * cover; s2 -= m2; s3 -= m3; s4 -= m4; s5 -= m5; s6 -= m6; s0 += m2 + m3 + m4 + m5 + m6; }
        }
        const gt = sstep(.32, .68, nv);
        let g0 = GR[0] + (GR2[0] - GR[0]) * gt, g1 = GR[1] + (GR2[1] - GR[1]) * gt, g2 = GR[2] + (GR2[2] - GR[2]) * gt;
        let h0 = HI[0], h1 = HI[1], h2 = HI[2], c0 = CD[0], c1 = CD[1], c2 = CD[2];
        if (WC) { const u = sstep(360, 540, y), v = sstep(760, 1020, y); h0 = mix(mix(ROCKN[0], ROCKM[0], u), HI[0], v); h1 = mix(mix(ROCKN[1], ROCKM[1], u), HI[1], v); h2 = mix(mix(ROCKN[2], ROCKM[2], u), HI[2], v);
          const cn = (1 - sstep(400, 620, y)) * .7; c0 = mix(CD[0], MOORN[0], cn) ; c1 = mix(CD[1], MOORN[1], cn); c2 = mix(CD[2], MOORN[2], cn);
          const gm = (gt - .5) * .16; c0 *= 1 - gm; c1 *= 1 - gm * .4; c2 *= 1 - gm * 1.5; }
        if (dry > 0) { const d1 = dry * .8, d2 = dry * .55; g0 += (STRAW[0] * (.92 + .16 * gt) - g0) * d1; g1 += (STRAW[1] * (.92 + .1 * gt) - g1) * d1; g2 += (STRAW[2] - g2) * d1; c0 += (BARE[0] - c0) * d2; c1 += (BARE[1] - c1) * d2; c2 += (BARE[2] - c2) * d2; }
        lr = SN[0] * s0 + IC[0] * s1 + c0 * s2 + g0 * s3 + h0 * s4 + RD[0] * s5 + SA[0] * s6;
        lg = SN[1] * s0 + IC[1] * s1 + c1 * s2 + g1 * s3 + h1 * s4 + RD[1] * s5 + SA[1] * s6;
        lb = SN[2] * s0 + IC[2] * s1 + c2 * s2 + g2 * s3 + h2 * s4 + RD[2] * s5 + SA[2] * s6;
        let polA = 0, bLine = 0, bRim = 0, kr = 0, kg = 0, kb = 0; const snowy = s0 + s1;
        if (polOn) {
          const wa = sstep(390, 470, y), kx = x + (nsm(N2, x * .7 + 41, y * .7 + 3) - .5) * 18 * wa, ky = y + (nsm(N1, x * .7 + 77, y * .7 + 15) - .5) * 18 * wa;
          fsamp(TC, FW, FH, kx, ky, q0); fsamp(TD, FW, FH, kx, ky, q1); fsamp(TE, FW, FH, kx, ky, q2);
          let b1 = 0, b2 = 0, i1 = 0;
          for (let n = 0; n < 10; n++) { const v = n < 4 ? q0[n] : n < 8 ? q1[n - 4] : q2[n - 8]; if (v > b1) { b2 = b1; b1 = v; i1 = n; } else if (v > b2) b2 = v; }
          const kc = KRGB[i1 + 1]; kr = kc[0]; kg = kc[1]; kb = kc[2];
          const df = b1 - b2; bLine = 1 - sstep(.09 * lineHalf, .15 * lineHalf, df); bRim = 1 - sstep(0, .45, df); polA = sstep(.04, .15, b1);
          const pm = polA * (WC ? .9 : .62) * (1 - .42 * (melt ? 0 : cover)); lr += (kr - lr) * pm; lg += (kg - lg) * pm; lb += (kb - lb) * pm;
        }
        const tm = 1 + texK * (1 - .85 * snowy) * ((nsm(N2, x * 3.5 + 23, y * 3.5 + 41) - .5) * .32 + (nv - .5) * .2); lr *= tm; lg *= tm; lb *= tm;
        if (WC) {
          const eg = c => sstep(.4, .5, c) * (1 - sstep(.5, .66, c));
          const rim = Math.min(1, eg(s2) + eg(s3) + eg(s5) + eg(s6)) * (1 - sstep(.05, .5, blobK)) * (1 - .75 * north);
          const pa = .26 * (1 - .8 * snowy), wm = (1 - pa / 2 + pa * nsm(N2, x * .085 + 61, y * .085 + 23)) * (1 - .28 * rim * (.5 + nsm(N1, x * .9 + 5, y * .9 + 8)));
          lr *= wm; lg *= wm; lb *= wm;
          if (snowy > .02) { // snow is the bare paper; the wind shows as cool shadows, crisp on one side and soft on the other
            const wp = (nsm(N2, x * .05 + 3, y * .05 + 31) - .5) * 90, u = x * .84 + y * .54, v = -x * .54 + y * .84 + wp, br = nsm(N1, x * .05 + 9, y * .05 + 77);
            const n = nsm(N1, u * .15 + 3, v * .62 + 11), m = nsm(N2, u * .5 + 23, v * 1.7 + 5);
            const dr = sstep(.53, .57, n) * (1 - sstep(.57, .8, n)), dm = sstep(.55, .59, m) * (1 - sstep(.59, .78, m));
            const kS = snowy * (polOn ? .4 : 1), t = (.42 * dr * (.2 + 1.1 * br) + dm * (.12 + .18 * fine)) * kS, q = sstep(.55, .82, br) * .34 * kS;
            lr += (DUSK[0] - lr) * q; lg += (DUSK[1] - lg) * q; lb += (DUSK[2] - lb) * q;
            lr += (DRIFT[0] - lr) * t; lg += (DRIFT[1] - lg) * t; lb += (DRIFT[2] - lb) * t;
          }
        }
        let shade = 1, hc = 0;
        if (shK > 0) {
          const hl = hAt(HF, HW, HH, x - he, y), hr = hAt(HF, HW, HH, x + he, y), hu = hAt(HF, HW, HH, x, y - he), hd = hAt(HF, HW, HH, x, y + he);
          hc = (hl + hr + hu + hd) * .25;
          const gx = (hr - hl) / (2 * he) * ex, gy = (hd - hu) / (2 * he) * ex;
          shade = (-gx * lx - gy * ly + lz) / Math.sqrt(gx * gx + gy * gy + 1) / lz; shade = shade < 0 ? 0 : shade > 2.2 ? 2.2 : shade;
          if (WC) {
            const bk = (1 - blobK) * (y < wild ? .68 : 1 - .86 * (1 - sstep(850, 990, y))), sd = clamp((1 - shade) * shK * bk, 0, .6), lt = clamp((shade - 1) * shK * bk, 0, 1) * .3;
            lr += (lr * SHP[0] * 1.2 - lr) * sd; lg += (lg * SHP[1] * 1.2 - lg) * sd; lb += (lb * SHP[2] * 1.2 - lb) * sd;
            lr += (PA[0] - lr) * lt; lg += (PA[1] - lg) * lt; lb += (PA[2] - lb) * lt;
          } else { const sm = 1 + (shade - 1) * shK; lr *= sm; lg *= sm; lb *= sm; }
        }
        if (!WC) {
          const sl = .5 - .2 * (1 - y / 2080), sn = sstep(sl, sl + .14, hc + .1 * (nsm(N1, x * 3.8 + 7, y * 3.8 + 1) - .5)) * .92;
          if (sn > 0) { const cs = clamp(shade, .55, 1.25); lr += (SN[0] * cs - lr) * sn; lg += (SN[1] * cs - lg) * sn; lb += (SN[2] * cs - lb) * sn; }
        }
        const fd = sstep(.08, .5, b[3]);
        if (fd > 0) {
          let fr = FO[0], fg = FO[1], fb = FO[2];
          if (WC && (y < 420 || cover > 0)) { const cz = Math.max(.4 * (1 - sstep(330, 420, y)) * (melt ? cover : 1), melt ? 0 : .44 * cover); fr += (.27 - fr) * cz; fg += (.42 - fg) * cz; fb += (.43 - fb) * cz; }
          if (polOn) { const p2 = polA * .72; fr += (kr * .55 - fr) * p2; fg += (kg * .55 - fg) * p2; fb += (kb * .55 - fb) * p2; }
          if (!WC) { const f = (1 + (shade - 1) * shK) * (1 + (nsm(N1, x * 29, y * 29) - .5) * .35), t = fd * .8; lr += (fr * f - lr) * t; lg += (fg * f - lg) * t; lb += (fb * f - lb) * t; }
          else { const dab = nsm(N1, x * 1.7 + 31, y * 1.7 + 17), f = .82 + .4 * dab, ch = melt || y < 380 ? 0 : cover, t = (fd * (y < 380 ? .46 : .62) + fd * .3 * sstep(.3, .7, dab) * (y < 380 ? .6 : 1)) * (1 - .3 * ch); lr += (fr * f - lr) * t; lg += (fg * f - lg) * t; lb += (fb * f - lb) * t; }
        }
        if (poolK > 0) { const e = Math.exp(-(d < 0 ? -d : 0) / 2.4) * poolK, iw = snowy > 1 ? 1 : snowy, pf = 1 - e * (1 - iw); lr *= pf; lg *= pf; lb *= pf; const it = e * 1.7 * iw * (polOn ? .4 : 1); lr += (ICEEDGE[0] - lr) * it; lg += (ICEEDGE[1] - lg) * it; lb += (ICEEDGE[2] - lb) * it; }
        if (polOn) { const rm = 1 - .22 * bRim * polA, bl = bLine * polA * (y > 338 && y < 394 && x > 405 && x < 690 ? 0 : 1); lr *= rm; lg *= rm; lb *= rm; lr += (.11 - lr) * bl; lg += (.1 - lg) * bl; lb += (.09 - lb) * bl; }
      }
      let R = sr + (lr - sr) * land, G = sg + (lg - sg) * land, B = sb + (lb - sb) * land;
      if (WC && pd < 1e8 && dReal > 2) { const e = Math.exp(-((pd * 2.6 / 1.1) ** 2)) * .62; R += (.16 - R) * e; G += (.27 - G) * e; B += (.34 - B) * e; } // a pen line round the floes
      if (WC) {
        // backruns: cauliflower-edged blooms where a wash dried unevenly
        const bv = nsm(N2, x * .042 + 3, y * .042 + 71) + (nsm(N1, x * .55 + 9, y * .55 + 2) - .5) * .09;
        const be = 1 - sstep(0, .016, Math.abs(bv - .6)), bi = sstep(.6, .66, bv) * .13, bm = 1 - .15 * be;
        R = R * bm + (PA[0] - R) * bi; G = G * bm + (PA[1] - G) * bi; B = B * bm + (PA[2] - B) * bi;
        // granulation: pigment settles in the paper's tooth, more where the wash is dark
        const px = (i + hx0) * gk, py = (j + hy0) * gk, lum = .3 * R + .55 * G + .15 * B;
        const gr = nsm(N2, px * .47 + 13, py * .47 + 7) * .6 + nsm(N1, px * 1.3 + 3, py * 1.3 + 41) * .4;
        const gm2 = 1 - (gr - .45) * .42 * (1.2 - lum), tooth = 1 + (nsm(N1, px * .21 + 77, py * .21 + 5) - .5) * .06;
        R *= gm2 * tooth; G *= gm2 * tooth; B *= gm2 * tooth;
      }
      if (cloudK > 0) {
        const wv = nsm(N2, x * .43, y * .43) * 25, c1 = nsm(N1, x * .205 + wv, y * .205 + wv * .7), cm = nsm(N2, x * .07 + 3, y * .07 + 9);
        const cl = sstep(.56, .8, c1 * (.55 + .7 * cm));
        if (cl > 0) { const f = 1 - .16 * cl, t = cl * cloudK; R *= f; G *= f; B *= f; R += (.95 - R) * t; G += (.96 - G) * t; B += (.97 - B) * t; }
      }
      let h = Math.imul(i + hx0, 374761393) ^ Math.imul(j + hy0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177);
      const gm = (1 + (((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5) * .05 * texK) * 255;
      const o = (j * W + i) * 4; out[o] = R * gm; out[o + 1] = G * gm; out[o + 2] = B * gm; out[o + 3] = 255;
    }
    if (performance.now() - t0 > 12) { await tick(); if (cancelled && cancelled()) return null; t0 = performance.now(); }
  }
  c.putImageData(img, 0, 0);
  if (st.gl.kA[2] > 0) drawTrees(c, S, st, polOn, x0, y0, k, wW, hW, W4);
  return cv;
}
function treeList(S, cell, mode) {
  const key = cell + ':' + mode; if (S.trees[key]) return S.trees[key];
  const rnd = rng(101 + Math.round(cell * 10)), tmp = [], o = new Float32Array(4);
  for (let gy = OY; gy < OY + GH; gy += cell) for (let gx = OX; gx < OX + GW; gx += cell) {
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd();
    const x = gx + cell * (.15 + .7 * r1), y = gy + cell * (.25 + .7 * r2);
    fsamp(S.F.tex.B, S.F.w, S.F.h, x, y, o);
    const thr = mode > 1.5 ? sstep(.1, .6, o[3]) * .8 : sstep(.06, .42, o[3]) * 1.1;
    if (r3 > thr || sdfAt(S.S, x, y) > -.6) continue;
    tmp.push([x, y, cell * (1 + .25 * r4), y + (r5 - .5) * 520 < 1250 ? 0 : 1]);
  }
  tmp.sort((p, q) => p[1] - q[1]);
  const arr = new Float32Array(tmp.length * 4); tmp.forEach((t, i) => arr.set(t, i * 4));
  return S.trees[key] = arr;
}
const SPR = {};
function sprite(type, Hs, tl, td, ink, soft) {
  const Ws = Math.ceil(Hs * .72) + 2, cv = document.createElement('canvas'); cv.width = Ws; cv.height = Hs + 2;
  const c = cv.getContext('2d'), u = Hs / 1.58, cx = Ws / 2, by = Hs + 1;
  c.lineJoin = 'round'; c.lineWidth = Math.max(.7, u * .1); c.strokeStyle = ink;
  c.fillStyle = ink; c.fillRect(cx - u * .06, by - u * .3, u * .12, u * .3);
  if (soft) { c.globalAlpha = .9; c.lineWidth = Math.max(.5, u * .07); }
  if (type === 0) {
    const ay = by - 1.55 * u, bY = by - .17 * u, hw = .45 * u;
    c.beginPath(); c.moveTo(cx, ay); c.lineTo(cx + hw, bY); c.lineTo(cx - hw, bY); c.closePath(); c.fillStyle = tl; c.fill();
    c.beginPath(); c.moveTo(cx, ay); c.lineTo(cx + hw, bY); c.lineTo(cx + u * .02, bY); c.closePath(); c.fillStyle = td; c.fill();
    if (soft) c.globalAlpha = .45;
    c.beginPath(); c.moveTo(cx, ay); c.lineTo(cx + hw, bY); c.lineTo(cx - hw, bY); c.closePath(); c.stroke();
  } else {
    const cy = by - .8 * u, r = .5 * u;
    c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.fillStyle = td; c.fill();
    c.beginPath(); c.arc(cx - r * .22, cy - r * .2, r * .7, 0, 6.2832); c.fillStyle = tl; c.fill();
    if (soft) c.globalAlpha = .35;
    c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.stroke();
  }
  return cv;
}
function treeSprites(st, polOn) {
  const key = st.id + (polOn ? 'p' : 't'); if (SPR[key]) return SPR[key];
  const g = st.gl, tl = polOn ? '#d8d4ca' : g.cTreeL, td = polOn ? '#928d82' : g.cTreeD, ink = polOn ? '#3a352c' : g.cInk, lv = [8, 16, 32, 64], soft = !polOn;
  const FALL = [['#c8843a', '#7c4a26'], ['#b9592f', '#6e3022'], ['#cfa347', '#85682c']]; return SPR[key] = { fall: FALL.map(([a, b]) => lv.map(h => sprite(1, h, a, b, ink, soft))), bare: lv.map(h => bareTree(h, ink, 0)), bareS: lv.map(h => bareTree(h, ink, 1)), lv, con: lv.map(h => sprite(0, h, tl, td, ink, soft)), dec: lv.map(h => sprite(1, h, tl, td, ink, soft)), cold: lv.map(h => polOn ? sprite(0, h, tl, td, ink, soft) : snowTree(h, ink)) };
}
// beyond the Wall the firs are blue-black with snow on the windward side
function snowTree(h, ink) {
  const cv = sprite(0, h, '#5d8481', '#22403f', ink, true), c = cv.getContext('2d'), u = h / 1.58, cx = cv.width / 2, by = h + 1;
  c.globalAlpha = .85; c.fillStyle = '#f2f6f8'; c.beginPath(); c.moveTo(cx, by - 1.55 * u); c.lineTo(cx - .2 * u, by - .95 * u); c.lineTo(cx - .06 * u, by - 1.02 * u); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx - .24 * u, by - .8 * u); c.lineTo(cx - .4 * u, by - .3 * u); c.lineTo(cx - .16 * u, by - .5 * u); c.closePath(); c.fill(); return cv;
}
// what a tree wears: leaf, russet, bare twigs, or snow
function seasonTree(spr, li, x, y, dec, t, melt) {
  if (y <= -380) return null; const s = lies(t); if (!dec) return s > .42 ? spr.cold[li] : spr.con[li];
  if (melt) return spr.dec[li]; return s > .42 ? spr.bareS[li] : t < 4.5 ? spr.bare[li] : t < 15 ? spr.fall[(Math.abs(x * 13 + y * 7) | 0) % 3][li] : spr.dec[li];
}
// a leafless tree, with or without snow on its boughs
function bareTree(h, ink, snow) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil(h * .72) + 2; cv.height = h + 2; const c = cv.getContext('2d'), u = h / 1.58, cx = cv.width / 2, by = h + 1; c.lineCap = 'round';
  if (snow) { c.globalAlpha = .55; c.fillStyle = '#dfe6ee'; c.beginPath(); c.arc(cx, by - .84 * u, .46 * u, 0, 6.2832); c.fill(); c.globalAlpha = 1; } else { c.globalAlpha = .34; c.fillStyle = '#8d7a63'; c.beginPath(); c.arc(cx, by - .84 * u, .46 * u, 0, 6.2832); c.fill(); c.globalAlpha = 1; }
  const L = [[0, 0, 0, -.62], [0, -.42, -.34, -1.0], [0, -.42, .36, -1.02], [0, -.6, -.1, -1.3], [0, -.6, .16, -1.26], [-.2, -.78, -.44, -.86], [.2, -.78, .46, -.84]];
  const go = (dx, dy, w, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = Math.max(.6, u * w); c.beginPath(); for (const [a0, b0, a1, b1] of L) { c.moveTo(cx + a0 * u + dx, by + b0 * u + dy); c.lineTo(cx + a1 * u + dx, by + b1 * u + dy); } c.stroke(); };
  go(0, 0, .085, ink, .72); if (snow) go(-.04 * u, -.07 * u, .06, '#fbfcfc', .95); c.globalAlpha = 1; return cv;
}
function drawTrees(c, S, st, polOn, x0, y0, k, wW, hW, W4 = SEASON_NOW) {
  const turned = W4 !== SEASON_NOW && !polOn, melt = W4 < SEASON_NOW;
  const cell = st.gl.kA[3], list = treeList(S, cell, st.gl.kA[2]), spr = treeSprites(st, polOn), m = cell * 2;
  c.save(); if (polOn) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = .85; }
  for (let i = 0; i < list.length; i += 4) {
    const x = list[i], y = list[i + 1];
    if (x < x0 - m || x > x0 + wW + m || y < y0 - m || y > y0 + hW + m * 1.6) continue;
    const sz = list[i + 2], target = 1.58 * sz * k;
    let li = 0; while (li < spr.lv.length - 1 && spr.lv[li] < target) li++;
    let cv = y < 372 && y > -380 ? spr.cold[li] : list[i + 3] ? spr.dec[li] : spr.con[li]; if (turned) cv = seasonTree(spr, li, x, y, list[i + 3], tempAt(x, y, W4) + (((x * 7.3 + y * 3.1) % 5 + 5) % 5 - 2.5) * 1.5, melt) || cv; const Hs = spr.lv[li], sc = sz * k / (Hs / 1.58);
    c.drawImage(cv, (x - x0) * k - cv.width / 2 * sc, (y - y0) * k - (Hs + 1) * sc, cv.width * sc, cv.height * sc);
  }
  c.restore();
}
// how much earlier or later than the plain temperature each spot turns white: the same wobble as in paintRegion, for the mask that carries one season into the next
function snowWobble(S, q, w, h) {
  const F = S.F, N1 = S.N1, N2 = S.N2, b = new Float32Array(4), out = new Float32Array(w * h);
  for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n++) { const x = BND.x0 + (i + .5) * q, y = BND.y0 + (j + .5) * q; fsamp(F.tex.B, F.w, F.h, x, y, b);
    out[n] = (nsm(N2, x * .11 + 7, y * .11 + 43) - .5) * 4 + (nsm(N1, x * .13 + y * .05 + 21, y * .16 - x * .04 + 9) - .5) * 6 + (nsm(N2, x * .52 + y * .2 + 5, y * .6 - x * .16 + 61) - .5) * 6.5 - 4.5 * Math.min(1, b[0] + b[1]) - clamp((x - 520) / 400, -1, 1) * 1.2; }
  return out;
}
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
const toPts = f => { const a = []; for (let i = 0; i < f.length; i += 2) a.push([f[i], f[i + 1]]); return a; };
function chaikin(pts, it) {
  for (let k = 0; k < it; k++) { const o = [], n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    pts = o; }
  return pts;
}
function blur(a, w, h, r, passes) {
  const t = new Float32Array(a.length), k = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { const o = y * w; let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[o + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { t[o + x] = acc * k; acc += a[o + Math.min(x + r + 1, w - 1)] - a[o + Math.max(x - r, 0)]; } }
    for (let x = 0; x < w; x++) { let acc = 0;
      for (let y = -r; y <= r; y++) acc += t[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = acc * k; acc += t[Math.min(y + r + 1, h - 1) * w + x] - t[Math.max(y - r, 0) * w + x]; } }
  }
  return a;
}
function bfsFill(arr, w, h, isT, isS, maxD) {
  const N = w * h, q = new Int32Array(N), dep = new Uint16Array(N); let qh = 0, qt = 0;
  for (let i = 0; i < N; i++) { if (!isS(arr[i])) continue; const x = i % w;
    if ((x > 0 && isT(arr[i - 1])) || (x < w - 1 && isT(arr[i + 1])) || (i >= w && isT(arr[i - w])) || (i < N - w && isT(arr[i + w]))) q[qt++] = i; }
  while (qh < qt) { const i = q[qh++], d = dep[i]; if (d >= maxD) continue; const x = i % w, v = arr[i];
    if (x > 0 && isT(arr[i - 1])) { arr[i - 1] = v; dep[i - 1] = d + 1; q[qt++] = i - 1; }
    if (x < w - 1 && isT(arr[i + 1])) { arr[i + 1] = v; dep[i + 1] = d + 1; q[qt++] = i + 1; }
    if (i >= w && isT(arr[i - w])) { arr[i - w] = v; dep[i - w] = d + 1; q[qt++] = i - w; }
    if (i < N - w && isT(arr[i + w])) { arr[i + w] = v; dep[i + w] = d + 1; q[qt++] = i + w; } }
}
function buildFields(img, geo) {
  const w = img.width, h = img.height, N = w * h;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, w, h).data;
  const cls = new Int8Array(N), king = new Int8Array(N), fr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const kr = Math.round(px[i * 4 + 2] / 20); let c = Math.round(px[i * 4] / 25);
    if (c === 1 || c === 6 || c > 9) c = kr ? -1 : 0;
    cls[i] = c; fr[i] = px[i * 4 + 1] / 255; king[i] = c === 0 ? 0 : (kr >= 1 && kr <= 10 ? kr : -1);
  }
  const ART = c => c === 2 || c === 3 || c === 7 || c === 8 || c === 9;
  // roads, place icons and small blobs in the source art are symbols, not terrain
  cx.clearRect(0, 0, w, h); cx.save(); cx.scale(1 / FS, 1 / FS); cx.translate(-OX, -OY); cx.strokeStyle = '#fff'; cx.lineWidth = 4.2 * FS; cx.lineCap = cx.lineJoin = 'round';
  for (const f of geo.roads) { cx.beginPath(); for (let i = 0; i < f.length; i += 2) i ? cx.lineTo(f[i], f[i + 1]) : cx.moveTo(f[i], f[i + 1]); cx.stroke(); }
  cx.restore();
  const rm = cx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < N; i++) if (rm[i * 4 + 3] > 40 && ART(cls[i])) cls[i] = -1;
  for (const p of [...PLACES, ...OLD_SPOTS.map(([x, y]) => ({ x, y }))]) { const r = p.cr == null ? 8 : p.cr; if (!r) continue; const X = (p.x - OX) / FS, Y = (p.y - OY) / FS;
    for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Math.ceil(Y + r)); y++)
      for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, Math.ceil(X + r)); x++)
        if ((x - X) ** 2 + (y - Y) ** 2 <= r * r) { const i = y * w + x; if (ART(cls[i])) cls[i] = -1; } }
  const TH = { 2: 40, 3: 24, 7: 120, 8: 50, 9: 90 }, blobM = new Float32Array(N);
  const seen = new Uint8Array(N), stack = new Int32Array(N), comp = new Int32Array(N);
  const topN = Math.round(-OY / FS) * w; // far-north art is terrain, never symbols
  for (let i = 0; i < N; i++) { const c = cls[i]; if (seen[i] || !TH[c]) continue;
    let sp = 0, n = 0; stack[sp++] = i; seen[i] = 1;
    while (sp) { const j = stack[--sp]; comp[n++] = j; const x = j % w;
      if (x > 0 && !seen[j - 1] && cls[j - 1] === c) { seen[j - 1] = 1; stack[sp++] = j - 1; }
      if (x < w - 1 && !seen[j + 1] && cls[j + 1] === c) { seen[j + 1] = 1; stack[sp++] = j + 1; }
      if (j >= w && !seen[j - w] && cls[j - w] === c) { seen[j - w] = 1; stack[sp++] = j - w; }
      if (j < N - w && !seen[j + w] && cls[j + w] === c) { seen[j + w] = 1; stack[sp++] = j + w; } }
    if (i < topN) continue;
    if (n < TH[c]) for (let k = 0; k < n; k++) cls[comp[k]] = -1;
    else if ((c === 7 || c === 9) && n < 1400) { let x0 = w, x1 = 0, y0 = h, y1 = 0;
      for (let k = 0; k < n; k++) { const j = comp[k], x = j % w, y = (j / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (Math.max(bw, bh) < 56 && n / (bw * bh) > .42 && Math.max(bw, bh) / Math.min(bw, bh) < 2.6) for (let k = 0; k < n; k++) blobM[comp[k]] = 1; } }
  bfsFill(cls, w, h, v => v === -1, v => v > 0, 1e9);
  const landF = new Uint8Array(N); for (let i = 0; i < N; i++) landF[i] = cls[i] > 0 ? 1 : 0;
  bfsFill(cls, w, h, v => v === 0, v => v > 0, 10);
  bfsFill(king, w, h, v => v === -1, v => v > 0, 1e9);
  bfsFill(king, w, h, v => v === 0, v => v > 0, 10);
  const chan = c => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = cls[i] === c ? 1 : 0; return blur(a, w, h, 2, 2); };
  const CL = [2, 3, 4, 5, 7, 8, 9].map(chan);
  const frB = blur(fr, w, h, 1, 2);
  const mprox = new Float32Array(N); for (let i = 0; i < N; i++) mprox[i] = CL[4][i] + CL[5][i]; blur(mprox, w, h, 5, 3);
  const KW = []; for (let k = 1; k <= 10; k++) { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = king[i] === k ? 1 : 0; KW.push(blur(a, w, h, 2, 2)); }
  const pack = (a, b, c, d) => { const o = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { o[i * 4] = a[i] * 255 + .5; o[i * 4 + 1] = b[i] * 255 + .5; o[i * 4 + 2] = c ? c[i] * 255 + .5 : 0; o[i * 4 + 3] = d ? d[i] * 255 + .5 : 0; } return o; };
  blur(blobM, w, h, 3, 2); for (let i = 0; i < N; i++) blobM[i] = Math.min(1, blobM[i] * 1.6);
  return { w, h, CL, frB, mprox, landF, king, blob: blobM,
    tex: { A: pack(CL[0], CL[1], CL[2], CL[3]), B: pack(CL[4], CL[5], CL[6], frB), C: pack(KW[0], KW[1], KW[2], KW[3]), D: pack(KW[4], KW[5], KW[6], KW[7]), E: pack(KW[8], KW[9], mprox, blobM) } };
}
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = q - v[k]; d[q] = r * r + f[v[k]]; }
}
async function edt2d(f, w, h) {
  const n = Math.max(w, h), tmp = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) tmp[y] = f[y * w + x]; edt1d(tmp, h, d, v, z); for (let y = 0; y < h; y++) f[y * w + x] = d[y]; if ((x & 255) === 255) await tick(); }
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) tmp[x] = f[o + x]; edt1d(tmp, w, d, v, z); for (let x = 0; x < w; x++) f[o + x] = d[x]; if ((y & 511) === 511) await tick(); }
}
async function buildSDF(path) {
  const w = Math.ceil(GW * SDR), h = Math.ceil(GH * SDR), N = w * h;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.setTransform(SDR, 0, 0, SDR, -OX * SDR, -OY * SDR); cx.fillStyle = '#fff'; cx.fill(path, 'evenodd');
  const m = cx.getImageData(0, 0, w, h).data;
  const fo = new Float32Array(N), fi = new Float32Array(N);
  for (let i = 0; i < N; i++) { const ins = m[i * 4 + 3] > 127; fo[i] = ins ? 0 : 1e10; fi[i] = ins ? 1e10 : 0; }
  await tick(); await edt2d(fo, w, h); await tick(); await edt2d(fi, w, h);
  const data = new Uint8Array(N * 2);
  for (let i = 0; i < N; i++) { const dd = (fo[i] > 0 ? Math.sqrt(fo[i]) - .5 : -(Math.sqrt(fi[i]) - .5)) / SDR;
    data[i * 2] = clamp(Math.round(128 + dd * 16), 0, 255); data[i * 2 + 1] = clamp(Math.round(128 + dd), 0, 255); }
  return { w, h, data };
}
let SHARED = null;
function getShared() { return SHARED || (SHARED = buildShared()); }
function buildShared() {
  return (async () => {
    const base = import.meta.url;
    const [geo, img] = await Promise.all([fetch(new URL('./westeros-geo-true-north.json', base)).then(r => r.json()), loadImg(new URL('./westeros-fields-true-north.png', base).href)]);
    GORGE = geo.gorge;
    const coast = geo.coast.map(f => chaikin(toPts(f), 2));
    const fillPath = new Path2D(), shore = []; // the coast is inked in short runs, so only the visible ones are drawn
    const edge = p => p[1] < OY + 1.5 || p[0] < OX + 1.5 || p[0] > OX + GW - 1.5 || p[1] > OY + GH - 1.5;
    for (const l of coast) {
      fillPath.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) fillPath.lineTo(l[i][0], l[i][1]); fillPath.closePath();
      let run = null; const cut = () => { if (run && run.n > 1) { run.bb = [run.bb[0] - 3, run.bb[1] - 3, run.bb[2] + 3, run.bb[3] + 3]; shore.push(run); } run = null; }, add = p => { run.n++ ? run.path.lineTo(p[0], p[1]) : run.path.moveTo(p[0], p[1]); const o = run.bb; o[0] = Math.min(o[0], p[0]); o[1] = Math.min(o[1], p[1]); o[2] = Math.max(o[2], p[0]); o[3] = Math.max(o[3], p[1]); };
      for (let i = 0; i <= l.length; i++) { const a = l[i % l.length], b = l[(i + 1) % l.length]; if (edge(a) && edge(b)) { cut(); continue; }
        if (!run || run.n > 260) { cut(); run = { path: new Path2D(), n: 0, bb: [1e9, 1e9, -1e9, -1e9] }; add(a); } add(b); }
      cut();
    }
    await tick();
    const F = buildFields(img, geo);
    await tick();
    const S = await buildSDF(fillPath);
    const N1 = noiseTile(11), N2 = noiseTile(29);
    await tick();
    const H = await buildHeight(F, S, N1, N2);
    const out = { geo, F, S, shore, lines: buildLines(geo), N1, N2, H, trees: {} };
    out.relief = placeRelief(out);
    return out;
  })();
}
function bbox(f) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); x1 = Math.max(x1, f[i]); y0 = Math.min(y0, f[i + 1]); y1 = Math.max(y1, f[i + 1]); } return [x0 - 4, y0 - 4, x1 + 4, y1 + 4]; }
function buildLines(geo) {
  const NB = 10, rivers = [];
  for (const r of geo.rivers) {
    const n = r.p.length / 2; let run = null;
    for (let i = 0; i < n - 1; i++) {
      const wv = (r.w[i] + r.w[i + 1]) / 2, b = clamp(Math.round((wv - .5) / 2.5 * (NB - 1)) + 1, 1, NB);
      if (!run || run.b !== b) { if (run) rivers.push(run); run = { b, p: [r.p[i * 2], r.p[i * 2 + 1]] }; }
      run.p.push(r.p[i * 2 + 2], r.p[i * 2 + 3]);
    }
    if (run) rivers.push(run);
  }
  rivers.forEach(r => r.bb = bbox(r.p));
  const mk = f => ({ p: f, bb: bbox(f) });
  return { NB, rivers, frozen: geo.frozen.map(mk), roads: geo.roads.map(mk), wall: geo.wall, gorge: mk(geo.gorge) };
}
function bil(a, w, h, x, y) {
  x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001); const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * w + ix;
  return (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + w] * (1 - fx) + a[i + w + 1] * fx) * fy;
}
// ---------- journeys: routes along the road network ----------
function roadGraph(S) {
  if (S.rg) return S.rg;
  const nodes = [], adj = [], key = new Map(), ends = [];
  const nid = (x, y) => { const k = Math.round(x / 3) + ',' + Math.round(y / 3); let i = key.get(k); if (i === undefined) { i = nodes.length; nodes.push([x, y]); adj.push([]); key.set(k, i); } return i; };
  const link = (a, b) => { if (a === b || adj[a].some(e => e[0] === b)) return; const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); };
  for (const r of S.lines.roads) { let prev = -1; for (let i = 0; i < r.p.length; i += 2) { const n = nid(r.p[i], r.p[i + 1]); if (prev >= 0) link(prev, n); prev = n; if (i === 0 || i === r.p.length - 2) ends.push(n); } }
  for (const e of ends) { let best = -1, bd = 14; for (let i = 0; i < nodes.length; i++) { if (i === e || adj[e].some(a => a[0] === i)) continue; const d = Math.hypot(nodes[i][0] - nodes[e][0], nodes[i][1] - nodes[e][1]); if (d < bd) { bd = d; best = i; } } if (best >= 0) link(e, best); }
  return S.rg = { nodes, adj };
}
function routeRoad(S, a, b) {
  const { nodes, adj } = roadGraph(S), N = nodes.length;
  const near = q => { let bi = -1, bd = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(nodes[i][0] - q[0], nodes[i][1] - q[1]); if (d < bd) { bd = d; bi = i; } } return [bi, bd]; };
  const [sa, da] = near(a), [sb, db] = near(b), straight = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (da > 45 || db > 45) return null;
  const dist = new Float64Array(N).fill(1e18), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N); dist[sa] = 0;
  for (;;) { let u = -1, ud = 1e18; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; } if (u < 0 || u === sb) break; done[u] = 1; for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
  if (dist[sb] > 1e17 || dist[sb] > straight * 2.2 + 80) return null;
  const path = []; for (let u = sb; u >= 0; u = prev[u]) path.push(nodes[u]); path.reverse();
  return [a, ...path, b];
}
function catmullPts(pts, steps) {
  if (pts.length < 3) return pts.slice(); const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let s = 0; s < steps; s++) { const t = s / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); } }
  out.push(pts[pts.length - 1]); return out;
}
function buildJourney(S, def) {
  const at = id => { if (typeof id !== 'string') return id; const p = PLACES.find(q => q.id === id); return [p.x, p.y]; };
  const segs = []; let total = 0;
  for (const leg of def.legs) {
    let pts = [];
    if (leg.mode === 'sea' || leg.mode === 'trail') pts = catmullPts(leg.pts.map(at), 10);
    else for (let i = 0; i < leg.via.length - 1; i++) {
      const a = at(leg.via[i]), b = at(leg.via[i + 1]);
      let r = routeRoad(S, a, b);
      if (!r) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]); r = catmullPts([a, [mx - (b[1] - a[1]) / L * L * .07, my + (b[0] - a[0]) / L * L * .07], b], 14); }
      pts.push(...(i ? r.slice(1) : r));
    }
    const cum = [total]; for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(total); }
    segs.push({ pts, cum, mode: leg.mode, d0: cum[0] });
  }
  const stopD = def.stops.map(id => { const q = at(id); let b = 1e9, bd = 0; for (const s of segs) s.pts.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < b - .01) { b = d; bd = s.cum[i]; } }); return bd; });
  stopD[0] = 0;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s of segs) for (const [x, y] of s.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { def, segs, total, stopD, bb: [x0, y0, x1, y1], step: -2 };
}
let PUFF = null;
function puffSprite() {
  if (PUFF) return PUFF; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 4, 48, 48, 48); gr.addColorStop(0, 'rgba(250,250,246,0.9)'); gr.addColorStop(.55, 'rgba(244,244,240,0.45)'); gr.addColorStop(1, 'rgba(240,240,236,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96); return PUFF = c;
}


// ---------- the round pole plate (Map page): a polar view of the known world's north, drawn like an old atlas inset ----------
// Latitudes follow the latitude map (Arctic Circle just north of the Wall, the White Waste near 87° N), stretched so this
// ---------- relief: every mountain is a small painting of its own ----------
// Peaks have an uneven skyline, a crooked ridge that splits light from shade, and a foot that dissolves into the wash.
const PAL = {
  snow:  { lit:'251,252,252', rock:null, shade:'98,120,170', deep:'70,88,140', ink:'38,49,62', cap:0 },
  stone: { lit:'243,238,227', rock:'163,146,122', shade:'104,94,134', deep:'74,64,100', ink:'48,44,46', cap:1 },
  red:   { lit:'246,217,184', rock:'205,122,80', shade:'138,72,78', deep:'108,48,54', ink:'74,42,34', cap:0 },
  moor:  { lit:'222,218,184', rock:'170,168,118', shade:'112,112,110', deep:'86,88,84', ink:'62,60,48', cap:0 },
  pol:   { lit:'255,255,255', rock:null, shade:'60,54,66', deep:'50,44,56', ink:'46,40,40', cap:0, a:.55 },
};
const RSPR = new Map(), RLV = [20, 40, 80, 160, 260];
function reliefSprite(kind, v, pal, H) {
  const key = kind + v + pal + H; let s = RSPR.get(key); if (s) return s;
  const P = PAL[pal], r = rng(v * 97 + (kind === 'peak' ? 11 : kind === 'hill' ? 503 : 907)), A = P.a || 1;
  const cv = document.createElement('canvas'), W = Math.ceil(H * (kind === 'peak' ? 2.3 : 3.2)) + 4; cv.width = W; cv.height = Math.ceil(H * 1.12) + 4;
  const c = cv.getContext('2d'), cx = W / 2, by = cv.height - 3 - H * .04, X = x => cx + x * H, Y = y => by + y * H, lw = Math.max(.75, H * .016);
  c.lineCap = c.lineJoin = 'round';
  const poly = (pts, close) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); if (close) c.closePath(); };
  const fade = (rgb, a0, a1, y0, y1) => { const g = c.createLinearGradient(0, Y(y0), 0, Y(y1)); g.addColorStop(0, `rgba(${rgb},${a0 * A})`); g.addColorStop(1, `rgba(${rgb},${a1})`); return g; };
  const stroke = (pts, w0, w1, a0, a1) => { for (let i = 1; i < pts.length; i++) { const t = i / (pts.length - 1); c.beginPath(); c.moveTo(X(pts[i - 1][0]), Y(pts[i - 1][1])); c.lineTo(X(pts[i][0]), Y(pts[i][1])); c.lineWidth = lw * mix(w0, w1, t); c.strokeStyle = `rgba(${P.ink},${mix(a0, a1, t)})`; c.stroke(); } };
  if (kind === 'peak') {
    const wl = .6 + .3 * r(), wr = .62 + .3 * r(), sx = (r() - .5) * .16, n = 8;
    const side = (fx, pw, amp) => { const o = [[sx, -1]]; const sh = .3 + .4 * r(), st = .05 + .06 * r(); for (let i = 1; i <= n; i++) { const t = i / n, bump = Math.exp(-((t - sh) ** 2) / .012) * st; o.push([sx + (fx - sx) * (t + (r() - .5) * amp * (1 - t * .5)), -1 + Math.pow(t, pw) - bump + (r() - .5) * amp * .5 * (1 - t)]); } o[n][1] = 0; return o; };
    const L = side(-wl, .82, .07), R = side(wr, .8, .07), mx = sx + (r() - .35) * .34, M = [[sx, -1]];
    for (let i = 1; i <= 7; i++) { const t = i / 7; M.push([mix(sx, mx, t) + (i & 1 ? 1 : -1) * (.03 + .06 * r()) * Math.sin(Math.PI * Math.min(1, t * 1.1)), -1 + Math.pow(t, .95) * .97]); }
    const body = [...L.slice().reverse(), ...R.slice(1)];
    poly(body, true); c.fillStyle = fade(P.lit, 1, 0, -.42, .02); c.fill();
    if (P.rock) { poly(body, true); const g = c.createLinearGradient(0, Y(-1), 0, Y(0)); g.addColorStop(0, `rgba(${P.rock},0)`); g.addColorStop(.35, `rgba(${P.rock},.38)`); g.addColorStop(.7, `rgba(${P.rock},.3)`); g.addColorStop(1, `rgba(${P.rock},0)`); c.fillStyle = g; c.fill(); }
    const sh = [...M, ...R.slice().reverse()]; poly(sh, true); c.fillStyle = fade(P.shade, .74, 0, -.75, .02); c.fill();
    // facets: darker gullies on the shaded face, a breath of shade in the light
    for (let q = 0; q < 3; q++) { const i = 1 + q * 2, a = M[i], f = Math.min(n, i + 1 + (r() * 2 | 0)), b = R[f], b2 = R[Math.min(n, f + 1)], m2 = M[Math.min(7, i + 1)];
      poly([a, [mix(a[0], b[0], .8), mix(a[1], b[1], .85)], [mix(m2[0], b2[0], .5), mix(m2[1], b2[1], .62)], m2], true); c.fillStyle = `rgba(${P.deep},${(.32 - q * .08) * A})`; c.fill(); }
    for (let q = 0; q < 2; q++) { const i = 2 + q * 2, a = M[i], b = L[i + 1]; poly([a, [mix(a[0], b[0], .55), mix(a[1], b[1], .8)], M[i + 1]], true); c.fillStyle = `rgba(${P.shade},${.2 * A})`; c.fill(); }
    if (P.cap) { const k = 3; poly([...L.slice(0, k + 1).reverse(), ...R.slice(1, k), [mix(R[k - 1][0], sx, .4), R[k][1] - .02], [mix(M[2][0], R[k][0], .3), M[2][1] - .02], [M[3][0], M[3][1] + .05], [mix(M[2][0], L[k][0], .4), M[2][1]], [mix(M[2][0], L[k][0], .75), L[k][1] - .06]], true); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); }
    // hatching that follows the slope
    if (H >= 40) { const cnt = H >= 80 ? 9 : 5; for (let q = 0; q < cnt; q++) { const t = .22 + .62 * q / cnt, i = Math.min(6, t * 7 | 0), a = M[i], b = R[Math.min(n, Math.round(t * n) + 1)], u = .12 + .3 * r(), x0 = mix(a[0], b[0], u), y0 = mix(a[1], b[1], u), len = .1 + .12 * r();
      stroke([[x0, y0], [x0 + len * .55, y0 + len * .5], [x0 + len, y0 + len * 1.02]], .7, .4, .55 * A, .15); } }
    stroke(M.slice(0, 7), 1, .5, .8 * A, .12); stroke(L.slice(0, n), 1.05, .6, .9 * A, .3); stroke(R.slice(0, n), 1.7, .8, .95 * A, .35);
  } else if (kind === 'drift') {
    const w = 1.1 + .5 * r(), k = .2 + .2 * r();
    c.beginPath(); c.moveTo(X(-w), Y(-.2)); c.quadraticCurveTo(X(-w * .2), Y(-.62 - k), X(w), Y(-.36)); c.quadraticCurveTo(X(w * .1), Y(-.3), X(-w), Y(-.2)); c.fillStyle = `rgba(130,160,205,${.5 * A})`; c.fill();
    for (let q = 0; q < 3; q++) { const y = -.24 - q * .24, a = -w * (1 - q * .22), b = w * (.95 - q * .3 * r()), pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([mix(a, b, t), y - Math.sin(t * Math.PI) * k * (1 - q * .2) - t * .12]); } stroke(pts, q ? .6 : 1, .3, .5 * A, .05); }
  } else {
    const barrow = kind === 'barrow', wl = barrow ? .92 : 1.15 + .25 * r(), wr = barrow ? .92 : 1.1 + .3 * r(), pk = barrow ? 0 : (r() - .5) * .5, n = 14, top = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t < 0 ? pk + t * (wl + pk) : pk + t * (wr - pk), y = barrow ? -Math.sqrt(1 - t * t * .98) * .82 : -Math.pow(Math.cos(t * Math.PI / 2), 1.25) * (.84 + (r() - .5) * .07); top.push([x, i === 0 || i === n ? 0 : y]); }
    poly(top, true); c.fillStyle = fade(P.lit, .95, 0, -.5, .02); c.fill();
    if (P.rock) { poly(top, true); c.fillStyle = fade(P.rock, .4, 0, -.8, .02); c.fill(); }
    const m = [[pk, top[7][1]], [pk + .12, -.5], [pk + .05, -.25], [pk + .2, 0]]; poly([...m, ...top.slice(8).reverse()], true); c.fillStyle = fade(P.shade, .55, 0, -.8, .02); c.fill();
    stroke(top.slice(1, 8).reverse(), 1, .5, .85 * A, .15); stroke(top.slice(7, n), 1.5, .8, .9 * A, .25);
    if (H >= 20 && !barrow) for (let q = 0; q < 4; q++) { const x0 = pk + .2 + q * .2, y0 = -.62 + q * .13; stroke([[x0, y0], [x0 + .06, y0 + .12], [x0 + .07, y0 + .24]], .7, .4, .5 * A, .1); }
    if (barrow) { c.fillStyle = `rgba(${P.ink},.85)`; c.beginPath(); c.moveTo(X(-.3), Y(0)); c.lineTo(X(-.26), Y(-.3)); c.lineTo(X(-.04), Y(-.3)); c.lineTo(X(0), Y(0)); c.closePath(); c.fill(); stroke([[-.4, -.33], [-.15, -.36], [.1, -.33]], 1.8, 1.8, .9, .9); }
  }
  s = { cv, cx: cx / H, by: by / H, H }; RSPR.set(key, s); return s;
}
const inBarrows = (x, y) => x > 292 && x < 540 && y > 640 && y < 812;
function placeRelief(sh) {
  const F = sh.F, smp = (a, x, y) => bil(a, F.w, F.h, (x - OX) / FS, (y - OY) / FS), out = [];
  const clear = (x, y, hw, h) => { for (const p of PLACES) if (Math.abs(p.x - x) < hw + 3 && p.y > y - h * 1.02 && p.y < y + 6) return false; if (x > 300 && x < 440 && y > 330 && y < 460) for (let i = 0; i < GORGE.length; i += 2) if (Math.abs(GORGE[i] - x) < hw + 2 && GORGE[i + 1] > y - h * .9 && GORGE[i + 1] < y + 4) return false; return true; };
  const dry = (x, y, hw) => sdfAt(sh.S, x - hw, y) < -.5 && sdfAt(sh.S, x + hw, y) < -.5 && sdfAt(sh.S, x, y + 2) < -1.5;
  const near = (x, y, d) => { for (const g of out) if (Math.abs(g.x - x) < d && Math.abs(g.y - y) < d * .62) return true; return false; };
  // three passes: the great peaks, the lesser ones between them, then the foothills
  for (const [ps, sp] of [[0, 23], [1, 13], [2, 15]]) {
    const rnd = rng(41 + ps * 7); let row = 0;
    for (let gy = OY; gy < OY + GH; gy += sp * .74, row++) for (let gx = OX; gx < 1120; gx += sp) {
      const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), x = gx + (row & 1 ? sp / 2 : 0) + (r1 - .5) * sp * .7, y = gy + (r2 - .5) * sp * .5;
      if (sdfAt(sh.S, x, y) > -2) continue;
      const hi = smp(F.CL[4], x, y), rd = smp(F.CL[5], x, y), mp = smp(F.mprox, x, y), m = hi + rd;
      if (m < .6 || smp(F.blob, x, y) > .25 || inBarrows(x, y)) continue;
      const north = y > 352 && y < 880, range = y <= 352 || y >= 880 || (x > 190 && x < 512 && y < 545), pal = rd > hi ? 'red' : y < (x < 403 ? wildTo(x) - 4 : 352) ? 'snow' : north ? (range ? 'stone' : 'moor') : 'stone';
      const core = sstep(.34, .72, mp);
      if (range && (ps === 0 ? core > .35 : ps === 1 ? core > .1 && r5 < .72 : false)) {
        const H = ps === 0 ? (24 + 13 * r3) * (.8 + .25 * core) : 11 + 7 * r3, hw = H * .52;
        if (ps === 1 && near(x, y, 15) || !dry(x, y, hw * .9) || !clear(x, y, hw * .7, H)) continue;
        out.push({ x, y, H, kind: 'peak', v: r4 * 9 | 0, pal, t: ps === 0 ? 0 : .5 + .35 * r5 });
      } else if (ps === 2 || (!range && ps === 1)) {
        if (r5 > (range ? .4 : .62)) continue; const H = 8 + 5.5 * r3, hw = H * 1.05;
        if (near(x, y, range ? 15 : 17) || !dry(x, y, hw) || !clear(x, y, hw, H)) continue;
        out.push({ x, y, H, kind: 'hill', v: r4 * 6 | 0, pal, t: range ? 1.1 + .6 * r5 : .42 + .8 * r5 });
      }
    }
  }
  // wind-cut drifts on the open snow
  const rd = rng(123); for (let gy = OY; gy < 356; gy += 26) for (let gx = OX; gx < 1320; gx += 40) { const x = gx + (rd() - .5) * 34, y = gy + (rd() - .5) * 20, H = 6 + 7 * rd(), v = rd() * 5 | 0, t = .4 + .9 * rd();
    if (rd() > .6 || sdfAt(sh.S, x - H * 2, y) > -5 || sdfAt(sh.S, x + H * 2, y) > -5 || smp(F.CL[0], x, y) + smp(F.CL[1], x, y) < .7 || smp(F.frB, x, y) > .05 || near(x, y, 24) || !clear(x, y, H * 2, H * 2)) continue; out.push({ x, y, H, kind: 'drift', v, pal: 'snow', t }); }
  // the Barrowlands: burial mounds of the First Men, spread thin over open moor
  const rb = rng(77); for (let gy = 646; gy < 812; gy += 21) for (let gx = 296; gx < 540; gx += 27) { const x = gx + (rb() - .5) * 20, y = gy + (rb() - .5) * 14, H = 4.2 + 2.6 * rb(), v = rb() * 3 | 0, t = .5 + .7 * rb();
    if (sdfAt(sh.S, x, y) > -6 || rb() > .62 || !clear(x, y, H * 2.4, H * 2.4)) continue; out.push({ x, y, H, kind: 'barrow', v, pal: 'moor', t }); }
  out.push({ x: 357.5, y: 219.5, H: 14, kind: 'hill', v: 1, pal: 'snow', t: 0 }); // the lone hill under the Fist
  return out.sort((a, b) => a.y - b.y);
}
function drawRelief(c, sh, s, z, pol, cull, W4 = SEASON_NOW) { // c is in map units; s = canvas px per unit; z = screen px per unit
  const shrink = Math.pow(Math.max(z, .3) / .68, -.2);
  for (const g of sh.relief) {
    const a = g.t ? sstep(g.t * .85, g.t * 1.1, z) : 1; if (a <= .02) continue;
    const H = g.H * shrink; if (cull && (g.x + H * 1.6 < cull[0] || g.x - H * 1.6 > cull[2] || g.y < cull[1] || g.y - H > cull[3])) continue;
    const want = H * s; let i = 0; while (i < RLV.length - 1 && RLV[i] < want * .92) i++;
    const put = (pal, al) => { const sp = reliefSprite(g.kind, g.v, pal, RLV[i]); c.globalAlpha = al; c.drawImage(sp.cv, g.x - sp.cx * H, g.y - sp.by * H, sp.cv.width / sp.H * H, sp.cv.height / sp.H * H); };
    if (pol || W4 === SEASON_NOW) { put(pol ? 'pol' : g.pal, a); continue; }
    const sn = lies(tempAt(g.x, g.y - H, W4) - (g.kind === 'peak' ? 7 : 3)); // heights whiten first and thaw last
    if (g.kind === 'drift') { if (sn > .1) put('snow', a * sn); continue; }
    if (g.pal === 'snow') { if (sn < .98) put(g.kind === 'peak' ? 'stone' : 'moor', a); if (sn > .02) put('snow', a * sn); } else { put(g.pal, a); if (W4 > SEASON_NOW && sn > .02) put('snow', a * sn); }
  }
  c.globalAlpha = 1;
}

// ---------- the Wall: an ice cliff seen from the south ----------
function drawWall(c, W, px, z, night) {
  const h = clamp(7.5 * Math.pow(z / .68, .62), 4.5, 26) * px, n = W.length / 2, P = [], r = rng(3);
  for (let i = 0; i < n - 1; i++) { const x0 = W[2 * i], y0 = W[2 * i + 1], x1 = W[2 * i + 2], y1 = W[2 * i + 3], m = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3)); for (let j = 0; j < m; j++) P.push([mix(x0, x1, j / m), mix(y0, y1, j / m)]); }
  P.push([W[2 * n - 2], W[2 * n - 1]]);
  const top = P.map(p => [p[0], p[1] - h * (.94 + .1 * r())]), y0 = Math.min(...P.map(p => p[1])) - h, y1 = Math.max(...P.map(p => p[1]));
  // its long shadow, laid on the snow to the north where the sun never reaches
  c.beginPath(); top.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0] - h * .5, P[i][1] - h * 1.75); c.closePath(); c.fillStyle = night ? 'rgba(6,16,30,.4)' : 'rgba(86,112,164,.34)'; c.fill();
  c.beginPath(); top.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0], P[i][1]); c.closePath();
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#e4f1f6'); g.addColorStop(1, '#93bdd2'); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const step = clamp(3.4 * px, .55, 6); for (let x = P[0][0]; x < P[P.length - 1][0]; x += step * (.6 + r())) { // melt runnels and seams
    const i = Math.min(P.length - 1, Math.round((x - P[0][0]) / (P[P.length - 1][0] - P[0][0]) * (P.length - 1))), yb = P[i][1], a = r(); c.beginPath(); c.moveTo(x, yb - h * (.3 + .7 * a)); c.lineTo(x + (r() - .5) * h * .1, yb - h * .5 * a * r()); c.lineWidth = (.5 + .9 * r()) * px; c.strokeStyle = r() < .3 ? 'rgba(255,255,255,.85)' : `rgba(52,104,138,${.2 + .4 * r()})`; c.stroke(); }
  c.restore();
  c.lineWidth = 1.15 * px; c.strokeStyle = 'rgba(32,50,64,.92)'; c.beginPath(); top.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  c.lineWidth = .8 * px; c.strokeStyle = 'rgba(32,50,64,.7)'; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  for (const i of [0, P.length - 1]) { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(top[i][0], top[i][1]); c.stroke(); }
}

// ---------- the Gorge: a cleft with the river at its foot, from the end of the Wall to the Bay of Ice ----------
function drawGorge(c, G, px, z, night, water) {
  const P = [], r = rng(9), W = clamp(3.1 * Math.pow(z / .68, .66), 2, 10.5) * px; let tot = 0;
  for (let i = 0; i < G.length - 2; i += 2) { const dx = G[i + 2] - G[i], dy = G[i + 3] - G[i + 1], d = Math.hypot(dx, dy), m = Math.max(1, Math.round(d / 1.1)); for (let j = 0; j < m; j++) P.push([G[i] + dx * j / m, G[i + 1] + dy * j / m]); tot += d; }
  P.push(G.slice(-2)); const n = P.length, side = [[], []];
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, u = i / (n - 1), w = W * sstep(0, .2, u) * (1 + .5 * sstep(.86, 1, u)); for (const s of [0, 1]) { const k = (s ? -1 : 1) * w * (.82 + .36 * r()); side[s].push([P[i][0] + nx * k, P[i][1] + ny * k]); } }
  const run = q => { q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  c.beginPath(); run(side[0]); for (let i = n - 1; i >= 0; i--) c.lineTo(side[1][i][0], side[1][i][1]); c.closePath(); c.fillStyle = night ? 'rgba(6,14,26,.62)' : 'rgba(74,86,124,.5)'; c.fill();
  // strokes down both rock faces, longer on the shaded one
  const every = Math.max(1, Math.round(2.6 * px / (tot / n))); c.lineWidth = .75 * px; c.strokeStyle = night ? 'rgba(170,190,205,.34)' : 'rgba(32,40,58,.5)'; c.beginPath();
  for (const s of [0, 1]) for (let i = 1; i < n - 1; i += every) { const a = side[s][i], k = (s ? .62 : .4) * (.6 + .5 * r()); c.moveTo(a[0], a[1]); c.lineTo(mix(a[0], P[i][0], k), mix(a[1], P[i][1], k)); } c.stroke();
  c.strokeStyle = water; c.lineWidth = Math.max(1.3 * px, W * .42); c.beginPath(); run(P); c.stroke();
  for (const s of [0, 1]) { c.lineWidth = (s ? 1.15 : .9) * px; c.strokeStyle = night ? 'rgba(6,14,22,.9)' : 'rgba(32,44,56,.85)'; c.beginPath(); run(side[s]); c.stroke(); }
}

// ---------- the ink drawings that mark the tales (24 x 24, drawn about 12,12) ----------
const PIC = {
  bridge: { s: ['M1.4 15.4C5 9.6 19 9.6 22.6 15.4', 'M1.4 19.6C5 13.8 19 13.8 22.6 19.6', 'M4.6 11.4V17M8.2 9.8V15.4M12 9.2V14.8M15.8 9.8V15.4M19.4 11.4V17'], f: ['M1 9.4H3.2V21.6H1ZM20.8 9.4H23V21.6H20.8Z'] },
  eye: { s: ['M1.5 12.5C5.5 6 18.5 6 22.5 12.5C18.5 18.5 5.5 18.5 1.5 12.5Z', 'M12 1.5V4.2M4.6 3.6L6.2 5.8M19.4 3.6L17.8 5.8'], f: ['M12 8.6A3.9 3.9 0 1 0 12.01 8.6Z'] },
  dragon: { f: ['M11 11.4L3 1.6C2.8 5.6 2.2 8 .4 10.6C3 9.8 4.6 10.2 5.6 12.4C7 11 8.4 11 9.8 13Z', 'M13 11.4L21 1.6C21.2 5.6 21.8 8 23.6 10.6C21 9.8 19.4 10.2 18.4 12.4C17 11 15.6 11 14.2 13Z', 'M12 1.2L14 4L13 6.4C13.8 9 14.2 11.2 13.5 13.8C12.8 16.4 10.6 17.4 10.7 19.3C10.8 20.7 12.7 20.8 13.5 19.7L12.6 18.8L16.2 17.8L15.6 21.6L14.6 20.8C12.6 23.2 8.4 22.4 8.6 19.1C8.8 16.6 10.9 15.7 10.6 13.6C9.9 11.2 10.3 9 11 6.4L10 4Z'] },
  spider: { f: ['M12 10.2A4.2 4.8 0 1 0 12.01 10.2Z', 'M12 6.2A2.3 2.3 0 1 0 12.01 6.2Z'], s: ['M8.6 13L4.4 10.4L2.2 14.4M8.2 15.4L4 15.6L2.4 20.4M9.4 10.2L6.2 6.4L3 7.4M15.4 13L19.6 10.4L21.8 14.4M15.8 15.4L20 15.6L21.6 20.4M14.6 10.2L17.8 6.4L21 7.4M9 18L6.8 21.6M15 18L17.2 21.6'] },
  crown: { f: ['M3 18.6L2 7.4L7.4 12L12 4.4L16.6 12L22 7.4L21 18.6Z'], s: ['M3.4 21.2H20.6'] },
  weirwood: { f: ['M12 2.2C8.8 1.6 7 3.4 7 5C4 4.8 2.4 7.2 3.4 9.2C2 11.4 4 13.8 6.6 13.2C8.4 14.6 10.4 13.8 11 12.6H13C13.8 13.8 15.8 14.6 17.4 13.2C20 13.8 22 11.4 20.6 9.2C21.6 7.2 20 4.8 17 5C17 3.4 15.2 1.6 12 2.2Z'], s: ['M12 12.4V22M12 17L8.2 14.4M12 16L15.8 13.8M8.4 22C10 21 11 20.6 12 20.6C13 20.6 14 21 15.6 22'] },
  cave: { f: ['M6.2 20.6C6.2 13.4 8 9.4 12 9.4C16 9.4 17.8 13.4 17.8 20.6Z'], s: ['M1.6 20.6C2.4 10 6.6 3.6 12 3.6C17.4 3.6 21.6 10 22.4 20.6'] },
  flame: { f: ['M12.4 1.6C13.4 6 18.8 8.6 18.8 14.6C18.8 19 15.8 22.2 12 22.2C8.2 22.2 5.2 19.4 5.2 15.2C5.2 12.2 6.8 10.4 8 8.8C8.4 10.4 9 11.2 10 11.6C9.6 7.8 10.6 4 12.4 1.6Z'] },
  light: { s: ['M3 21C1.8 15 4.6 11 3.4 4.6M7.6 21C6.4 15 9.2 10 8 2.6M12.2 21C11 15 13.8 10 12.6 2.6M16.8 21C15.6 15 18.4 11 17.2 4M21 20C20.2 16 22 12.6 21.4 7.4'] },
  mist: { s: ['M2 8C5 5.4 8 5.4 11 8S17 10.6 22 7.4M2 13C5 10.4 8 10.4 11 13S17 15.6 22 12.4M2 18C5 15.4 8 15.4 11 18S17 20.6 22 17.4'] },
  tail: { f: ['M12 9.2C10 5.4 6.6 3 1.8 3.4C2.6 7.6 5.6 10.4 10.4 11.4C10.8 15 9.8 18.4 6.8 22H16.6C13.8 18.4 13.2 15 13.6 11.4C18.4 10.4 21.4 7.6 22.2 3.4C17.4 3 14 5.4 12 9.2Z'] },
  lantern: { f: ['M7 9.4H17V18.6H7Z'], s: ['M8 6.6H16M9 6.4C9 2.6 15 2.6 15 6.4M6.4 20.8H17.6M1.6 13.8H4M20 13.8H22.4M2.8 8L4.8 9.4M21.2 8L19.2 9.4'] },
  horn: { f: ['M1.8 7.4L8.6 3.6C9 10.6 13 14.8 21.6 14.2C22.8 14.4 22.8 16.4 21.8 16.8C11.6 19.6 3.2 16 1.8 7.4Z'], s: ['M12.8 8.6C15 7.6 16.8 6.2 18 4.4M14.6 11C17.6 10 19.8 8.4 21.4 6'] },
  stair: { s: ['M2 21H7V16.4H11.6V11.8H16.2V7.2H21.6V3'] },
  pass: { s: ['M1.6 20.4L7.2 6.4L11.2 15.4L12.6 12.4L16.4 3.4L22.4 20.4M7.2 6.4L8.4 11.4L6.6 14.4M16.4 3.4L17.8 9.4L15.8 13.4'] },
  grave: { f: ['M2 20.6C3.6 15.4 7.4 13 12 13C16.6 13 20.4 15.4 22 20.6Z'], s: ['M12 12.6V3.4M8.8 6.2H15.2'] },
  bones: { s: ['M4.6 4.6L19.4 19.4M19.4 4.6L4.6 19.4'], f: ['M4 2A2.2 2.2 0 1 0 4.01 2Z', 'M2.2 4.6A2 2 0 1 0 2.21 4.6Z', 'M20 2A2.2 2.2 0 1 0 20.01 2Z', 'M21.8 4.6A2 2 0 1 0 21.81 4.6Z', 'M4 17.8A2.2 2.2 0 1 0 4.01 17.8Z', 'M2.2 15.8A2 2 0 1 0 2.21 15.8Z', 'M20 17.8A2.2 2.2 0 1 0 20.01 17.8Z', 'M21.8 15.8A2 2 0 1 0 21.81 15.8Z'] },
  foot: { f: ['M9.4 9.6C6.6 10.6 6.8 14 7.8 16.6C8.6 18.8 8 21.8 11 22C14.2 22.2 14 19 14.8 16.4C15.8 13.2 15.4 8.6 9.4 9.6Z', 'M7 3.4A2.2 2.4 0 1 0 7.01 3.4Z', 'M11.4 2.4A1.6 1.9 0 1 0 11.41 2.4Z', 'M14.6 3.4A1.4 1.7 0 1 0 14.61 3.4Z', 'M17.2 5.4A1.2 1.5 0 1 0 17.21 5.4Z'] },
  temple: { f: ['M2 9.4L12 2.6L22 9.4Z', 'M4 19.4H20V21.8H4Z'], s: ['M5.6 10.8V18.6M9.8 10.8V18.6M14.2 10.8V18.6M18.4 10.8V18.6'] },
  ruin: { f: ['M5 21.4V8.6L7.6 6.6V9.4L10 8V4L12.6 2.4V7L14.4 9.4L16.4 8.4V12L19 14.6V21.4H14.4V17.4C14.4 14.6 10 14.6 10 17.4V21.4Z'] },
  sun: { s: ['M12 1.6V4M4.6 4.6L6.4 6.4M19.4 4.6L17.6 6.4M1.8 11.6H4.4M22.2 11.6H19.6M2 17C5 15 8 15 11 17S17 19 22 16.6M4.6 21.2C7 19.8 9 19.8 11.4 21.2S16.6 22.4 19.8 20.8'], f: ['M6.2 13.6C6.2 4.8 17.8 4.8 17.8 13.6Z'] },
  pole: { s: ['M12 2V22M2 12H22M12 4.6A7.4 7.4 0 1 0 12.01 4.6Z'], f: ['M12 9A3 3 0 1 0 12.01 9Z'] },
  stones: { f: ['M10.6 2.4H13.4V7H10.6Z', 'M10.6 17H13.4V21.6H10.6Z', 'M2.4 10.4H7V13.6H2.4Z', 'M17 10.4H21.6V13.6H17Z', 'M5 4.6L7.4 3.4L8.6 6.8L6 8Z', 'M16.4 3.4L19 4.6L17.8 8L15.4 6.8Z', 'M5 19.4L6 16L8.6 17.2L7.4 20.6Z', 'M19 19.4L17.8 16L15.4 17.2L16.4 20.6Z'] },
  lake: { s: ['M2 12.4C2 6.6 22 5.4 22 12.4C22 19 2 19 2 12.4Z', 'M7 8L10.4 11.4L9 14.4L12 17M10.4 11.4L15 10.6L17.4 12.6M15 10.6L16 7.8'] },
  unicorn: { f: ['M21.8 1.6L14 7.6C10.4 7.4 7.6 9 6 12.4L3.4 17.4C3 18.8 4 20.4 5.6 20.2L10 17.4C11.6 17.8 12.8 17.4 13.8 16.4C13.8 18.6 13.2 20.4 12.2 22H21C21.4 16 20.4 11.6 17.4 9Z'] },
};
const PICP = {};
export function drawPic(c, name, x, y, R, col, glow) {
  const D = PIC[name] || PIC.ruin, p = PICP[name] || (PICP[name] = { f: (D.f || []).map(s => new Path2D(s)), s: (D.s || []).map(s => new Path2D(s)) }), k = R / 12;
  c.save(); c.translate(x, y); c.scale(k, k); c.translate(-12, -12); c.lineJoin = c.lineCap = 'round';
  for (const [w, st] of glow ? [[7.5, glow + '.34)'], [4.6, glow + '.72)']] : []) { c.lineWidth = w; c.strokeStyle = st; for (const q of p.f) c.stroke(q); for (const q of p.s) c.stroke(q); }
  c.fillStyle = c.strokeStyle = col; if (name === 'weirwood') c.fillStyle = '#b02a20'; c.lineWidth = Math.max(1.7, 1.25 / k); for (const q of p.f) c.fill(q); for (const q of p.s) c.stroke(q);
  c.restore();
}
// castles, towns and ruins, drawn with the same pen
function drawKeep(c, p, x, y, R, ink, glow, flag) {
  const S = R * 2, body = () => {
    if (p.kind === 'city') { c.moveTo(-1, .62); c.lineTo(-1, -.1); c.lineTo(-.72, -.42); c.lineTo(-.44, -.1); c.lineTo(-.44, -.3); c.lineTo(-.2, -.3); c.lineTo(-.2, -.72); c.lineTo(0, -1); c.lineTo(.2, -.72); c.lineTo(.2, -.3); c.lineTo(.44, -.3); c.lineTo(.44, -.1); c.lineTo(.72, -.42); c.lineTo(1, -.1); c.lineTo(1, .62); }
    else if (p.kind === 'town' || p.kind === 'inn') { c.moveTo(-.8, .58); c.lineTo(-.8, .02); c.lineTo(-.42, -.36); c.lineTo(-.06, .02); c.lineTo(-.06, -.14); c.lineTo(.36, -.6); c.lineTo(.8, -.14); c.lineTo(.8, .58); }
    else if (p.kind === 'ruin') { c.moveTo(-.62, .64); c.lineTo(-.62, -.78); c.lineTo(-.42, -.56); c.lineTo(-.24, -.92); c.lineTo(-.06, -.5); c.lineTo(-.06, .06); c.lineTo(.22, -.06); c.lineTo(.34, .2); c.lineTo(.7, .14); c.lineTo(.7, .64); }
    else if (p.major) { const m = (x0, x1, t) => { const w = (x1 - x0) / 5; for (let i = 0; i < 5; i++) { c.lineTo(x0 + i * w, t + (i & 1 ? .13 : 0)); c.lineTo(x0 + (i + 1) * w, t + (i & 1 ? .13 : 0)); } }; c.moveTo(-1, .64); m(-1, -.42, -.52); c.lineTo(-.42, -.14); m(-.3, .3, -.92); c.lineTo(.42, -.14); m(.42, 1, -.52); c.lineTo(1, .64); }
    else { const w = 1.24 / 5; c.moveTo(-.62, .62); for (let i = 0; i < 5; i++) { c.lineTo(-.62 + i * w, i & 1 ? -.48 : -.68); c.lineTo(-.62 + (i + 1) * w, i & 1 ? -.48 : -.68); } c.lineTo(.62, .62); }
  };
  c.save(); c.translate(x, y); c.scale(R, R); c.lineJoin = 'round'; c.beginPath(); body(); c.closePath();
  if (glow) { c.lineWidth = 7 / R; c.strokeStyle = glow + '.3)'; c.stroke(); c.lineWidth = 3.6 / R; c.strokeStyle = glow + '.75)'; c.stroke(); }
  if (p.kind === 'ruin') { c.fillStyle = glow ? glow + '.9)' : '#fff'; c.fill(); c.lineWidth = 1.15 / R; c.strokeStyle = ink; c.stroke(); }
  else { c.fillStyle = ink; c.fill(); if (S > 9) { c.beginPath(); const dw = p.major ? .17 : .16; c.moveTo(-dw, .66); c.lineTo(-dw, .3); c.arc(0, .3, dw, Math.PI, 0); c.lineTo(dw, .66); c.closePath(); c.fillStyle = 'rgba(247,243,234,.95)'; c.fill(); } }
  if (p.major && flag && p.kind !== 'city') { c.lineWidth = .09; c.strokeStyle = ink; c.beginPath(); c.moveTo(0, -.9); c.lineTo(0, -1.72); c.stroke(); c.beginPath(); c.moveTo(.04, -1.72); c.lineTo(.74, -1.52); c.lineTo(.04, -1.28); c.closePath(); c.fillStyle = flag; c.fill(); c.lineWidth = .05; c.stroke(); }
  c.restore();
}
// the compass: a brushed needle whose north is the blue eye of the Ice Dragon (The Sworn Sword)
function compass(c, x, y, r, px, ink, legend, light, cap) {
  c.save(); c.translate(x, y); c.lineCap = 'round'; const L = light || ink;
  c.strokeStyle = L; c.globalAlpha = .75; c.lineWidth = .9 * px; c.beginPath(); c.arc(0, 0, r * .6, 0, 6.2832); c.stroke(); c.lineWidth = .5 * px; c.beginPath(); c.arc(0, 0, r * .54, 0, 6.2832); c.stroke();
  for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, q = i % 8 === 0 ? .4 : i % 4 === 0 ? .46 : .5; c.beginPath(); c.moveTo(Math.cos(a) * r * .54, Math.sin(a) * r * .54); c.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); c.stroke(); } c.globalAlpha = 1;
  const arm = (a, l, w, f1, f2) => { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -l); c.quadraticCurveTo(w * .3, -l * .3, w, 0); c.lineTo(0, 0); c.closePath(); c.fillStyle = f1; c.fill(); c.beginPath(); c.moveTo(0, -l); c.quadraticCurveTo(-w * .3, -l * .3, -w, 0); c.lineTo(0, 0); c.closePath(); c.fillStyle = f2; c.fill(); c.restore(); };
  for (const [a, l] of [[Math.PI / 2, .72], [-Math.PI / 2, .72], [Math.PI, .82]]) arm(a, r * l, r * .085, 'rgba(238,245,238,.95)', 'rgba(158,196,200,.95)');
  arm(0, r * .98, r * .11, '#f8f6f1', '#a23327'); c.beginPath(); c.arc(0, 0, r * .05, 0, 6.2832); c.fillStyle = '#26313a'; c.fill();
  c.textAlign = 'center'; c.fillStyle = L;
  if (legend) { const ey = -r * 1.2, R = r * .1, g = c.createRadialGradient(0, ey, 0, 0, ey, R * 3.4); g.addColorStop(0, 'rgba(178,226,246,.85)'); g.addColorStop(1, 'rgba(178,226,246,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, ey, R * 3.4, 0, 6.2832); c.fill(); c.beginPath(); c.arc(0, ey, R, 0, 6.2832); c.fillStyle = '#dff4fb'; c.fill();
    if (cap) { c.fillStyle = L; c.globalAlpha = .9; c.font = `italic ${clamp(r / px * .27, 12, 17) * px}px "IM Fell English", serif`; c.fillText('north, by the', 0, r * .86 + 6 * px); c.fillText("Ice Dragon's eye", 0, r * .86 + (6 + clamp(r / px * .27, 12, 17) * 1.05) * px); } }
  else { c.font = `${r * .3}px "IM Fell English SC", serif`; c.fillText('N', 0, -r * 1.08); }
  c.restore();
}

// a place's own drawing on a dab of its realm's colour, for the notes in the margin
export function paintEmblem(cv, id, css, dpr, night, season = SEASON_NOW) {
  const p = findPlace(id), W = cv.width = cv.height = Math.round(css * dpr), c = cv.getContext('2d'); cv.part = ''; if (!p) return; if (p.kind === 'part') { paintPart(cv, p, css, dpr, night, season); return; }
  const base = p.kind === 'lore' || p.k === 1 ? (p.tag === 'theory' ? '#d9a59b' : p.tag === 'fan' ? '#d8bd85' : p.tag === 'show' ? '#bda9d3' : '#a9cbd8') : KINGDOM_COLORS[p.k], [r, g, b] = hex(base), T = noiseTile(9), I = c.createImageData(W, W), s = id.length * 7;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x / W * 2 - 1, v = y / W * 2 - 1, d = Math.hypot(u, v * 1.06) + (nsm(T, x / W * 60 + s, y / W * 60) - .5) * .5, a = 1 - sstep(.8, .84, d), rim = sstep(.55, .82, d), gr = nsm(T, x / dpr * 2.2, y / dpr * 2.2), m = (1 - .24 * rim) * (1 + (gr - .5) * .16), o = (y * W + x) * 4; I.data[o] = r * m * 255; I.data[o + 1] = g * m * 255; I.data[o + 2] = b * m * 255; I.data[o + 3] = a * (.55 + .4 * rim) * (night ? 200 : 255); }
  c.putImageData(I, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); const h = css / 2;
  if (p.kind === 'lore') drawPic(c, ICON[id], h, h, css * .27, night ? '#101a20' : '#26313a', null); else drawKeep(c, p, h, h + (p.major ? css * .06 : 0), css * (p.major ? .24 : .2), '#26313a', null, p.major ? p.col || '#a23327' : null);
}
// map's top edge is the pole. Essos's north coast is traced by hand from that map; everything past the White Waste is imagined.
const ESSOS_N = [388,560, 395,520, 420,505, 440,530, 470,540, 510,548, 560,545, 600,552, 650,548, 700,560, 740,570, 760,590, 790,585, 830,540, 880,520, 920,505,
  960,510, 990,530, 1020,550, 1060,570, 1100,560, 1140,540, 1180,520, 1220,505, 1260,530, 1300,560, 1340,570, 1380,560, 1435,550];
for (let rx = 1435; rx >= 388; rx -= 40) ESSOS_N.push(rx, 950); ESSOS_N.push(388, 950); // close along the far south so the fill stays outside the plate
const IB = [880,420, 910,395, 945,395, 960,420, 950,455, 915,470, 885,455];
export function paintPolarInset(cv, css, dpr, coast) {
  const W = Math.round(css * dpr); cv.width = cv.height = W; const c = cv.getContext('2d'), R = W / 2 - 2 * dpr, cx = W / 2, cy = W / 2, LAT0 = 24;
  const wY = 48.04, latW = y => Math.min(90, 66.5 + (209 - y) / wY), lonW = x => (x - 448) / wY;
  const latR = (ry) => 66.5 + (262 - ry) / 12.4, lonR = rx => (rx - 245) / 12.4;
  const rr = lat => Math.sqrt(Math.max(0, 90 - lat) / (90 - LAT0)) * R; // square-root spacing gives the polar ice room
  const P = (lat, lon) => { const r = rr(lat), a = (90 - (lon - 38)) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 6.2832); c.clip();
  const sea = c.createRadialGradient(cx, cy, R * .1, cx, cy, R); sea.addColorStop(0, '#9ecfd0'); sea.addColorStop(.5, '#3a8c94'); sea.addColorStop(1, '#17687a');
  c.fillStyle = sea; c.fillRect(0, 0, W, W);
  // graticule
  c.lineWidth = .6 * dpr; c.strokeStyle = 'rgba(240,236,220,0.35)';
  for (let lon = 0; lon < 360; lon += 30) { const [x, y] = P(LAT0, lon); c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); }
  for (const lat of [30, 45, 60, 75, 85]) { c.beginPath(); c.arc(cx, cy, rr(lat), 0, 6.2832); c.stroke(); }
  // lands: Westeros from this map's coastline, Essos and Ib traced from the latitude map
  c.fillStyle = '#f6f3eb'; c.strokeStyle = 'rgba(40,31,21,0.85)'; c.lineWidth = .7 * dpr;
  for (const L of coast) { c.beginPath(); for (let i = 0; i < L.length; i += 2) { const [x, y] = P(latW(L[i + 1]), lonW(L[i])); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fill(); c.stroke(); }
  for (const L of [ESSOS_N, IB]) { c.beginPath(); for (let i = 0; i < L.length; i += 2) { const [x, y] = P(latR(L[i + 1]), lonR(L[i])); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fill(); c.stroke(); }
  // this map's wedge
  const l0 = lonW(-240), l1 = lonW(1120); c.setLineDash([3 * dpr, 2.5 * dpr]); c.strokeStyle = 'rgba(162,51,39,0.9)'; c.lineWidth = .9 * dpr; c.beginPath();
  let q = P(LAT0, l0); c.moveTo(cx, cy); c.lineTo(q[0], q[1]); for (let l = l0; l <= l1; l += 1) { q = P(LAT0, l); c.lineTo(q[0], q[1]); } c.lineTo(cx, cy); c.stroke();
  // Arctic Circle
  c.strokeStyle = 'rgba(162,51,39,0.75)'; c.beginPath(); c.arc(cx, cy, rr(66.5), 0, 6.2832); c.stroke(); c.setLineDash([]);
  // the polar ice: a ragged cap past 85° N
  const rng2 = (a) => Math.sin(a * 5) * .18 + Math.sin(a * 11 + 1.3) * .1 + Math.sin(a * 23 + .4) * .05;
  c.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832, r = rr(86.2 - rng2(a) * 5); const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.closePath(); c.fillStyle = 'rgba(244,248,250,0.96)'; c.fill(); c.strokeStyle = 'rgba(47,111,134,0.8)'; c.lineWidth = .7 * dpr; c.stroke();
  // the ice dragons' range (legend): a pale hatched band over the White Waste and the far Shivering Sea
  c.save(); c.beginPath(); const a0 = (90 - (10 - 38)) * Math.PI / 180, a1 = (90 - (75 - 38)) * Math.PI / 180, rI = rr(85.5), rO = rr(74);
  c.arc(cx, cy, rO, a0, a1, true); c.arc(cx, cy, rI, a1, a0, false); c.closePath(); c.clip();
  c.strokeStyle = 'rgba(47,111,134,0.7)'; c.lineWidth = .7 * dpr; for (let k = -W; k < W * 2; k += 4 * dpr) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k - W, W); c.stroke(); } c.restore();
  // Heriston's hidden warm sea (theory): an open ring at the pole
  c.setLineDash([2 * dpr, 2 * dpr]); c.strokeStyle = 'rgba(203,95,52,0.95)'; c.lineWidth = .9 * dpr; c.beginPath(); c.arc(cx, cy, rr(88.8), 0, 6.2832); c.stroke(); c.setLineDash([]);
  // the pole: a blue star
  c.beginPath(); const S5 = 4.2 * dpr; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i & 1 ? S5 * .32 : S5; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = '#2f6f86'; c.fill();
  // names
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const name = (t, lat, lon, sz, col, it, halo) => { const [x, y] = P(lat, lon); c.font = `${it ? 'italic ' : ''}${sz * dpr}px "IM Fell English", serif`;
    if (halo) { c.strokeStyle = halo; c.lineWidth = 2.4 * dpr; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };
  if (css > 120) { // too small to letter on a phone
    name('Westeros', 45, -3, 12, '#26313a', false, 'rgba(246,243,235,0.92)');
    name('Essos', 36, 62, 12, '#26313a', false, 'rgba(246,243,235,0.92)');
    name('Arctic Circle', 60, 176, 11, '#eef5ee', true, 'rgba(23,104,122,0.8)');
    name('the pole', 84.6, 218, 12, '#26313a', true, 'rgba(244,248,250,0.95)');
  }
  c.restore();
  // frame: ink ring, parchment band, red-ink hairline, like the atlas plates
  c.lineWidth = 1.2 * dpr; c.strokeStyle = '#26313a'; c.beginPath(); c.arc(cx, cy, R, 0, 6.2832); c.stroke();
  c.lineWidth = .6 * dpr; c.strokeStyle = 'rgba(162,51,39,0.8)'; c.beginPath(); c.arc(cx, cy, R - 2.5 * dpr, 0, 6.2832); c.stroke();
}// ---------- close-ups: a small kit for painting one place from the air ----------
// Seen from the south and above, north at the top, like the map. x runs east, y south, z up, all in the place's own units.
// Light comes from the west-south-west, as it does on the map's mountains, so shadows fall to the east.
const KV = .74, KH = .67, KL = (() => { const a = [-.6, .34, .72], n = Math.hypot(...a); return a.map(v => v / n); })(), KSX = .66, KSY = -.24;
const kp = (x, y, z = 0) => [x, y * KV - z * KH];
const SCOL = {
  day: { stone: ['#77748c', '#a7a19d', '#d6cfc2'], old: ['#6c6a80', '#968f8a', '#c2b8a8'], wood: ['#54403c', '#7b5b47', '#a37f5f'], slate: ['#3c4858', '#566673', '#7c8a92'], thatch: ['#8a6b45', '#b9955a', '#dbbd7d'], snow: ['#aab9d8', '#dde4ee', '#fbfaf6'], glass: ['#5f8a4c', '#93b356', '#c9cf6c'], glass2: ['#a08a3a', '#d2b64a', '#eedd86'],
    ink: '42,46,54', ground: '#f4f1e8', cool: '#c9d4e4', grass: '#aeb67c', mud: '#b99d7e', bank: '#8f9a78', moat: '#2d7f8d', deep: '#17566b', ice: '#d5e9ec', foam: '#bfe0dc', shadow: '#6b70a4', shA: .5, firL: '#4b8350', firD: '#17392a', leafL: '#7f9a56', leafD: '#38593a', bark: '#4a4038', red: '#b52d22', redD: '#7d1a18', white: '#fbf8f0', pool: '#1d3f49', steam: '255,255,255', win: '#3a4250', lamp: null, flag: '#eceae4', hedge: '#6d8354', field: '#c3c58e' },
  night: { stone: ['#39424f', '#5d6774', '#8b95a1'], old: ['#343c49', '#525b67', '#7a828c'], wood: ['#2f2a2c', '#473b38', '#63524a'], slate: ['#1f2833', '#2f3b48', '#46545f'], thatch: ['#4a3f35', '#655541', '#857252'], snow: ['#566a89', '#8296af', '#b8c6d4'], glass: ['#4d6b3f', '#a8a94c', '#d9cd6a'], glass2: ['#7d6a34', '#c9a645', '#f0d781'],
    ink: '9,14,19', ground: '#7f90a4', cool: '#566a85', grass: '#4f5f58', mud: '#5b5550', bank: '#3e4c4c', moat: '#17404f', deep: '#0c2532', ice: '#58788a', foam: '#4d7480', shadow: '#1c2740', shA: .55, firL: '#2f5247', firD: '#0c1f1c', leafL: '#4b5f49', leafD: '#20332b', bark: '#221f20', red: '#a5352a', redD: '#5e1715', white: '#d5dbde', pool: '#0a1a22', steam: '200,215,228', win: '#141b24', lamp: '#f4bd62', flag: '#c9d0d6', hedge: '#33453a', field: '#5a6a5c' },
};
const kmix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], t) * 255)).join()})`; };
const kramp = (m, t) => t < .5 ? kmix(m[0], m[1], t * 2) : kmix(m[1], m[2], t * 2 - 1);
function khull(P) { const s = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = l => { const r = []; for (const p of l) { while (r.length > 1 && x(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; return [...h(s), ...h(s.reverse())]; }

// c is already in projected units; k = canvas px per unit
function siteKit(c, k, night, W4 = SEASON_NOW) {
  const E4 = siteSeason(W4), Q = seasonColours(night ? SCOL.night : SCOL.day, night, E4), px = 1 / k, pen = clamp(.6, .85 * px, 2.1 * px), fine = k > 1.7, INK = a => `rgba(${Q.ink},${a})`;
  const line = P => { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); };
  const area = P => { line(P); c.closePath(); };
  const hand = rng(29);
  const ink = (P, w = 1, a = .85, shut) => { const L = shut ? [...P, P[0]] : P, rough = k > .55; if (!rough || P.length > 9) { shut ? area(P) : line(P); c.lineWidth = pen * w * (.8 + .4 * hand()); c.strokeStyle = INK(a); c.stroke(); return; }
    for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (l < .3) continue; const ux = dx / l, uy = dy / l, ov = Math.min(1.1, l * .06) * (.3 + hand()), b = Math.min(.55, l * .012) * (hand() - .5) * 2, n = l > 26 ? 3 : l > 9 ? 2 : 1; let x = p[0] - ux * ov, y = p[1] - uy * ov;
      for (let j = 1; j <= n; j++) { const t = j / n, e = j === n ? ov : 0, x1 = p[0] + dx * t + ux * e - uy * b * Math.sin(t * Math.PI), y1 = p[1] + dy * t + uy * e + ux * b * Math.sin(t * Math.PI); c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.lineWidth = pen * w * (.62 + .74 * hand()); c.strokeStyle = INK(a * (.78 + .25 * hand())); c.stroke(); x = x1; y = y1; } } };
  // a soft-cornered line through points, for the lower edge of lying snow
  const drift = E => { c.beginPath(); c.moveTo(E[0][0], E[0][1]); for (let i = 1; i < E.length - 1; i++) c.quadraticCurveTo(E[i][0], E[i][1], (E[i][0] + E[i + 1][0]) / 2, (E[i][1] + E[i + 1][1]) / 2); c.lineTo(E[E.length - 1][0], E[E.length - 1][1]); };
  const lit = (nx, ny, nz) => { const n = Math.hypot(nx, ny, nz) || 1; return clamp(.42 + .62 * (nx * KL[0] + ny * KL[1] + nz * KL[2]) / n, 0, 1); };
  const K = { season: E4, c, k, Q, px, pen, fine, INK, line, area, ink, lit, drift, r: rng(7) };
  // flat colour that is a little thinner at the foot, with pigment gathered along its edge
  K.wash = (P, col, t, foot = .16, edge = .28) => { const m = Array.isArray(col) ? col : null, a = m ? kramp(m, t) : col, ys = P.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    area(P); if (m && foot && y1 - y0 > 4) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, kramp(m, clamp(t - .05, 0, 1))); g.addColorStop(1, kramp(m, clamp(t + foot, 0, 1))); c.fillStyle = g; } else c.fillStyle = a; c.fill();
    if (edge) { c.lineWidth = 1.5; c.strokeStyle = m ? kramp(m, clamp(t - .3, 0, 1)) : 'rgba(40,44,70,.5)'; c.globalAlpha = edge; c.stroke(); c.globalAlpha = 1; } };
  // a wall face from ground points a to b (seen from outside), z0 to z1
  K.face = (a, b, z0, z1, mat, o = {}) => { const nx = -(b[1] - a[1]), ny = b[0] - a[0]; if (ny <= .001) return null; const t = lit(nx, ny, 0), P = [kp(a[0], a[1], z1), kp(b[0], b[1], z1), kp(b[0], b[1], z0), kp(a[0], a[1], z0)];
    K.wash(P, mat, t, .2, o.edge); const w = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (u, z) => kp(mix(a[0], b[0], u), mix(a[1], b[1], u), z), F = { t, w, h: z1 - z0, z0, z1, at, P };
    if (o.courses !== 0 && mat !== Q.wood) { const n = Math.round(w * (z1 - z0) / (fine ? 46 : 120)); c.lineWidth = pen * .62; c.strokeStyle = INK(.24); c.beginPath(); for (let i = 0; i < n; i++) { const u = .03 + .9 * K.r(), z = z0 + (z1 - z0) * (.06 + .86 * K.r()), l = (3 + 5 * K.r()) / w, p = at(u, z), q = at(Math.min(.98, u + l), z); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); }
    if (mat !== Q.wood && o.stain !== 0) for (let i = 0; i < w / 15; i++) { const u = .04 + .9 * K.r(), top = K.r() < .6, z = top ? z1 : z0 + (z1 - z0) * (.25 + .3 * K.r()), l = (z1 - z0) * (.25 + .5 * K.r()), a0 = at(u, z), b0 = at(u, top ? z1 - l : z0), hw = 1.2 + 3.4 * K.r(), g = c.createLinearGradient(0, a0[1], 0, b0[1]), col = top ? '70,66,92' : '92,98,70', A = .2 * (.5 + K.r()); g.addColorStop(0, `rgba(${col},${top ? A : 0})`); g.addColorStop(1, `rgba(${col},${top ? 0 : A})`); c.fillStyle = g; const a1 = at(clamp(u - hw / w, 0, 1), z), a2 = at(clamp(u + hw / w, 0, 1), z), b1 = at(clamp(u - hw * .8 / w, 0, 1), top ? z1 - l : z0), b2 = at(clamp(u + hw * .8 / w, 0, 1), top ? z1 - l : z0); area([a1, a2, b2, b1]); c.fill(); }
    if (mat === Q.wood) { c.lineWidth = pen * .6; c.strokeStyle = INK(.35); c.beginPath(); const n = Math.max(2, Math.round(w / 6)); for (let i = 1; i < n; i++) { const p = at(i / n, z0), q = at(i / n, z1); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); }
    return F; };
  K.win = (F, u, z, w = 3.2, h = 7, o = {}) => { if (!F) return; const du = w / F.w / 2, L = Q.lamp && !o.dark && K.r() < .62, a = F.at(u - du, z), b = F.at(u + du, z), d = F.at(u + du, z + h), e = F.at(u - du, z + h), m = F.at(u, z + h + w * (o.arch || 0) * .7);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.quadraticCurveTo(m[0], m[1] - (o.arch ? 1 : 0), e[0], e[1]); c.closePath(); c.fillStyle = L ? Q.lamp : o.col || Q.win; c.fill();
    if (fine && o.bars !== 0 && w > 2.6) { c.lineWidth = pen * .5; c.strokeStyle = L ? INK(.6) : 'rgba(230,236,240,.5)'; const p = F.at(u, z), q = F.at(u, z + h); line([p, q]); c.stroke(); } c.lineWidth = pen * .55; c.strokeStyle = INK(.6); if (w > 2.6) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.quadraticCurveTo(m[0], m[1] - (o.arch ? 1 : 0), d[0], d[1]); c.lineTo(b[0], b[1]); c.stroke(); } };
  K.wins = (F, rows, cols, z0, dz, w, h, o) => { if (F) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) K.win(F, (j + .5) / cols, z0 + i * dz, w, h, o); };
  K.door = (F, u, w, h, o = {}) => { if (!F) return; const du = w / F.w / 2, z = F.z0, a = F.at(u - du, z), b = F.at(u + du, z), d = F.at(u + du, z + h * .62), e = F.at(u - du, z + h * .62), m = F.at(u, z + h * 1.36); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.quadraticCurveTo(m[0], m[1], d[0], d[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fillStyle = o.col || (Q.lamp && o.lamp ? Q.lamp : '#2c2a30'); c.fill(); c.lineWidth = pen * .9; c.strokeStyle = INK(.8); c.stroke();
    if (o.bars && k > .9) { c.save(); c.clip(); c.lineWidth = pen * .6; c.strokeStyle = 'rgba(170,176,184,.7)'; c.beginPath(); for (let i = 1; i < 5; i++) { const p = F.at(u - du + 2 * du * i / 5, z), q = F.at(u - du + 2 * du * i / 5, z + h); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } for (let i = 1; i < 5; i++) { const p = F.at(u - du, z + h * i / 5), q = F.at(u + du, z + h * i / 5); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); c.restore(); } };
  // one slope of a roof: slate underneath, snow lying on it with a ragged lower edge. A,B = eave, C,D = ridge above B and A, each [x,y,z]
  K.slope = (A, B, C, D, o = {}) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] < 0) n = n.map(q => -q); if (n[1] * KH + n[2] * KV <= .02 * Math.hypot(...n)) return false;
    const t = lit(...n), P = [A, B, C, D].map(q => kp(...q)), at = (s, h) => { const p = [mix(mix(A[0], B[0], s), mix(D[0], C[0], s), h), mix(mix(A[1], B[1], s), mix(D[1], C[1], s), h), mix(mix(A[2], B[2], s), mix(D[2], C[2], s), h)]; return kp(...p); }, W = Math.hypot(...u), base = o.mat || Q.slate; K.wash(P, base, t, .1, .3);
    if (o.lines !== 0) { const m = o.mat ? 6 : 9, q = Math.max(2, Math.round(W / m)); c.lineWidth = pen * .55; c.strokeStyle = INK(.3); c.beginPath(); for (let i = 1; i < q; i++) { const s = (i + (K.r() - .5) * .5) / q, a = at(s, 0), b = at(s, .25 + .6 * K.r()); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); }
    const sn = Math.min(.97, (o.snow ?? .75) * E4.f); if (sn > .02) { const q = Math.max(3, Math.round(W / 11)), E = [], lo = 1 - sn; for (let i = 0; i <= q; i++) E.push(at(clamp((i + (i && i < q ? (K.r() - .5) * .7 : 0)) / q, 0, 1), clamp(lo * (.55 + .75 * K.r()) + (K.r() < .16 ? .14 : 0), .03, .8)));
      drift(E); c.lineTo(P[2][0], P[2][1]); c.lineTo(P[3][0], P[3][1]); c.closePath(); const g = c.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]); g.addColorStop(0, kramp(Q.snow, clamp(t * 1.02 - .1, 0, 1))); g.addColorStop(1, kramp(Q.snow, clamp(t * 1.15, 0, 1))); c.fillStyle = g; c.fill(); drift(E); c.lineWidth = pen * .55; c.strokeStyle = INK(.3); c.stroke();
      c.lineCap = 'round'; for (let i = 0; i < W / 13; i++) { const u0 = K.r() * .92, h = lo + .12 + (.8 - lo) * K.r(), l = (3 + 7 * K.r()) / W, a = at(u0, h), b = at(Math.min(.99, u0 + l), h - .015); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = .7 + .7 * K.r(); c.strokeStyle = K.r() < .6 ? kramp(base, t) : kramp(Q.snow, .1); c.globalAlpha = .22 + .3 * K.r(); c.stroke(); } c.globalAlpha = 1;
      const m = Math.round(W / 10); c.lineWidth = pen * .5; c.strokeStyle = INK(.13); c.beginPath(); for (let i = 1; i < m; i++) { const u0 = i / m, a = at(u0, lo + .1), b = at(u0, .94); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); }
    ink(P, .95, .85, true); return { at, t }; };
  // a rectangular building; ridge runs along its length w. roof: gable | hip | pyr | flat
  K.hall = o => { const { x, y, w, d, h, rh = 0, z = 0, roof = 'gable', mat = Q.stone, over = 2.4 } = o, a = (o.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), g = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca], hw = w / 2, hd = d / 2, F = {}, W3 = (u, v, zz) => [...g(u, v), zz], top = z + h;
    const corners = [g(-hw, -hd), g(hw, -hd), g(hw, hd), g(-hw, hd)], ew = hw + over * .5, ed = hd + over, ez = top - over * rh / hd * .9;
    const faces = [['s', g(-hw, hd), g(hw, hd)], ['e', g(hw, hd), g(hw, -hd)], ['n', g(hw, -hd), g(-hw, -hd)], ['w', g(-hw, -hd), g(-hw, hd)]];
    const walls = () => { for (const [id, p, q] of faces) { const f = K.face(p, q, z, top, mat, o); if (!f) continue; F[id] = f; ink([f.P[0], f.P[3], f.P[2], f.P[1]], 1, .85); } };
    if (roof === 'gable') { const R1 = W3(-ew, 0, top + rh), R2 = W3(ew, 0, top + rh); K.slope(W3(ew, -ed, ez), W3(-ew, -ed, ez), R1, R2, o.roofing);
      walls(); for (const [id, u] of [['e', hw], ['w', -hw]]) if (F[id]) { const P = [kp(...W3(u, -hd, top)), kp(...W3(u, 0, top + rh - .6)), kp(...W3(u, hd, top))]; K.wash(P, mat, F[id].t, .1, 0); F[id].gable = kp(...W3(u, 0, top + rh * .4)); ink(P, .9, .8); }
      K.slope(W3(-ew, ed, ez), W3(ew, ed, ez), R2, R1, o.roofing); }
    else if (roof === 'hip' || roof === 'pyr') { const q = roof === 'pyr' ? 0 : Math.max(0, hw - hd * .8), R1 = W3(-q, 0, top + rh), R2 = W3(q, 0, top + rh); walls(); K.slope(W3(ew, -ed, ez), W3(-ew, -ed, ez), R1, R2, o.roofing); K.slope(W3(ew, ed, ez), W3(ew, -ed, ez), R2, R2, o.roofing); K.slope(W3(-ew, -ed, ez), W3(-ew, ed, ez), R1, R1, o.roofing); K.slope(W3(-ew, ed, ez), W3(ew, ed, ez), R2, R1, o.roofing); }
    else { walls(); const T = corners.map(p => kp(p[0], p[1], top)); K.wash(T, Q.snow, .72, 0, .3); ink(T, .9, .8, true); if (o.cren !== 0) K.battle([...corners, corners[0]], top, o.cren || 4, 6, mat); }
    return F; };
  // merlons along a run of ground points
  K.battle = (P, z, h, step, mat, face) => { const M = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let j = 0; j < n; j++) M.push([mix(a[0], b[0], (j + .22) / n), mix(a[1], b[1], (j + .22) / n), mix(a[0], b[0], (j + .78) / n), mix(a[1], b[1], (j + .78) / n)]); }
    M.sort((p, q) => p[1] - q[1]); c.lineWidth = pen * .7; c.strokeStyle = INK(.7); for (const m of M) { let [x0, y0, x1, y1] = m; if (x1 < x0) [x0, y0, x1, y1] = [x1, y1, x0, y0]; const t = lit(-(y1 - y0), Math.abs(x1 - x0) + .01, 0), w = Math.max(1.8, x1 - x0), a = kp(x0, y0, z), b = kp(x0 + w, y1, z), d = kp(x0 + w, y1, z + h), e = kp(x0, y0, z + h); area([a, b, d, e]); c.fillStyle = kramp(mat, clamp(t, 0, 1)); c.fill(); c.stroke(); if (k > .8) { area([e, d, [d[0] + .5, d[1] - 1.5], [e[0] + .5, e[1] - 1.5]]); c.fillStyle = kramp(Q.snow, .9); c.fill(); } } };
  const ell = (x, y, z, r, a0 = 0, a1 = 6.2832, n = 22) => { const P = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); P.push(kp(x + Math.cos(a) * r, y + Math.sin(a) * r, z)); } return P; }; K.ell = ell;
  // a round tower; cap: cone | flat | none | open (broken, hollow)
  K.tower = o => { const { x, y, r, h, z = 0, mat = Q.stone, cap = 'cone' } = o, top = z + h, B = ell(x, y, z, r, 0, Math.PI), T = ell(x, y, top, r, Math.PI, 0), g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, kramp(mat, .78)); g.addColorStop(.28, kramp(mat, .97)); g.addColorStop(.62, kramp(mat, .5)); g.addColorStop(1, kramp(mat, .06));
    area([...B, ...T]); c.fillStyle = g; c.fill(); const n = Math.round(r * h / (fine ? 26 : 60)); c.lineWidth = pen * .6; c.strokeStyle = INK(.26); c.beginPath(); for (let i = 0; i < n; i++) { const a = .25 + 2.5 * K.r(), zz = z + h * (.05 + .88 * K.r()), p = kp(x + Math.cos(a) * r, y + Math.sin(a) * r, zz), q = kp(x + Math.cos(a + 3.4 / r) * r, y + Math.sin(a + 3.4 / r) * r, zz); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke();
    ink([kp(x - r, y, top), kp(x - r, y, z), ...ell(x, y, z, r, Math.PI, 0).slice(1, -1), kp(x + r, y, z), kp(x + r, y, top)], 1, .85);
    if (cap === 'cone') K.cone(x, y, top, r * (o.eave || 1.2), o.ch || r * 1.9, o.snow); else if (cap === 'flat') K.crown(x, y, top, r + (o.lip ?? 1.6), mat, o.ch || 5); return { win: (a, zz, w = 2.6, hh = 7, q) => { const p = kp(x + Math.cos(a) * r, y + Math.sin(a) * r, zz), f = Math.sin(a); if (f < .12) return; const L = Q.lamp && !(q && q.dark) && K.r() < .6; c.fillStyle = L ? Q.lamp : Q.win; c.fillRect(p[0] - w * f / 2, p[1] - hh * KH, w * f, hh * KH); c.lineWidth = pen * .5; c.strokeStyle = INK(.55); c.strokeRect(p[0] - w * f / 2, p[1] - hh * KH, w * f, hh * KH); } }; };
  K.crown = (x, y, z, r, mat, h) => { const n = Math.max(8, Math.round(r * 6.28 / 6.5)), ring = (f0, f1) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, s = Math.sin(a); if (s < f0 || s >= f1) continue; const w = r * 6.28 / n * .58 * Math.max(.3, Math.abs(s)), p = kp(x + Math.cos(a) * r, y + s * r, z), t = lit(s > 0 ? Math.cos(a) : -Math.cos(a), Math.abs(s), 0); c.fillStyle = kramp(mat, clamp(t, 0, 1)); c.fillRect(p[0] - w / 2, p[1] - h * KH, w, h * KH); c.lineWidth = pen * .65; c.strokeStyle = INK(.7); c.strokeRect(p[0] - w / 2, p[1] - h * KH, w, h * KH); } };
    const R = ell(x, y, z, r); area(R); c.fillStyle = kramp(mat, .3); c.fill(); ring(-2, 0); { const f = ell(x, y, z + .6, r * .87); c.save(); area(f); c.clip(); c.fillStyle = kramp(Q.snow, .1); c.fill(); area(f.map(p => [p[0] + h * .95, p[1] - h * .1])); c.fillStyle = kramp(Q.snow, .88); c.fill(); if (r > 30) { c.strokeStyle = INK(.22); c.lineWidth = pen * .7; for (let i = 0; i < 26; i++) { const a = K.r() * 6.28, d = Math.sqrt(K.r()) * r * .78, p = kp(x + Math.cos(a) * d, y + Math.sin(a) * d, z), l = 4 + 9 * K.r(); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + l * .5, p[1] - 1.5, p[0] + l, p[1] + .6); c.stroke(); } const p = kp(x - r * .2, y + r * .1, z); c.fillStyle = kramp(Q.wood, .3); area([[p[0] - 6, p[1] - 3], [p[0] + 5, p[1] - 4], [p[0] + 7, p[1] + 3], [p[0] - 5, p[1] + 4]]); c.fill(); ink([[p[0] - 6, p[1] - 3], [p[0] + 5, p[1] - 4], [p[0] + 7, p[1] + 3], [p[0] - 5, p[1] + 4]], 1, .85, true); } c.restore(); } ink(R, .8, .7, true); ring(0, 2); };
  K.cone = (x, y, z, r, h, snow = .72) => { snow = Math.min(.97, snow * E4.f); if (snow < .02) snow = 0; const ap = kp(x, y, z + h), E = ell(x, y, z - 1, r, 0, Math.PI), g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, kramp(Q.slate, .75)); g.addColorStop(.4, kramp(Q.slate, .8)); g.addColorStop(1, kramp(Q.slate, .05)); area([ap, ...E]); c.fillStyle = g; c.fill();
    c.lineWidth = pen * .5; c.strokeStyle = INK(.35); c.beginPath(); for (let i = 1; i < 6; i++) { const p = E[Math.round(i / 6 * (E.length - 1))]; c.moveTo(p[0], p[1]); c.lineTo(mix(p[0], ap[0], .4), mix(p[1], ap[1], .4)); } c.stroke();
    if (snow > 0) { const S = E.filter((_, i) => i % 3 === 0 || i === E.length - 1).map((p, i, A) => { const f = clamp((1 - snow) * (.55 + .8 * K.r()) + (i < A.length * .3 ? .1 : 0), .04, .8); return [mix(p[0], ap[0], f), mix(p[1], ap[1], f)]; }), q = c.createLinearGradient(x - r, 0, x + r, 0); q.addColorStop(0, kramp(Q.snow, .95)); q.addColorStop(.46, kramp(Q.snow, 1)); q.addColorStop(.64, kramp(Q.snow, .5)); q.addColorStop(1, kramp(Q.snow, .05)); drift(S); c.lineTo(ap[0], ap[1]); c.closePath(); c.fillStyle = q; c.fill(); drift(S); c.lineWidth = pen * .5; c.strokeStyle = INK(.28); c.stroke(); }
    ink([ap, ...E], 1, .88, true); c.lineWidth = pen; c.strokeStyle = INK(.8); line([ap, [ap[0], ap[1] - 3]]); c.stroke(); };
  K.flag = (x, y, z, h = 14, w = 11) => { const a = kp(x, y, z), b = kp(x, y, z + h); c.lineWidth = pen * 1.1; c.strokeStyle = INK(.9); line([a, b]); c.stroke(); c.beginPath(); c.moveTo(b[0], b[1]); c.quadraticCurveTo(b[0] + w * .4, b[1] - 1.6, b[0] + w, b[1] + 1.2); c.lineTo(b[0] + w * .82, b[1] + 3.4); c.lineTo(b[0] + w * .96, b[1] + 6); c.quadraticCurveTo(b[0] + w * .4, b[1] + 4.4, b[0], b[1] + 6.4); c.closePath(); c.fillStyle = Q.flag; c.fill(); c.lineWidth = pen * .7; c.stroke(); c.fillStyle = INK(.75); c.beginPath(); c.ellipse(b[0] + w * .4, b[1] + 2.7, 2.2, 1, .1, 0, 6.3); c.fill(); };
  K.puff = (x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${Q.steam},${a})`); g.addColorStop(.55, `rgba(${Q.steam},${a * .5})`); g.addColorStop(1, `rgba(${Q.steam},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  K.steam = (x, y, z, s = 1, n = 6, a = .3) => { const p = kp(x, y, z); for (let i = 0; i < n; i++) K.puff(p[0] + (4 * Math.sin(i * 1.3 + x) + i * 1.8) * s, p[1] - i * 6.5 * s, (6 + i * 2.6) * s, a * (1 - i / (n + 1))); };
  K.fir = (x, y, h, o = {}) => { const p = kp(x, y), w = h * (o.w || .27), n = h > 26 ? 4 : 3, dk = o.d || Q.firD, lt = o.l || Q.firL; c.fillStyle = Q.bark; c.fillRect(p[0] - h * .022, p[1] - h * .12, h * .044, h * .12);
    for (let i = 0; i < n; i++) { const b = p[1] - h * (.06 + i * .2), t = b - h * (.42 - i * .015), ww = w * (1 - i * .2), j = (K.r() - .5) * h * .03; c.beginPath(); c.moveTo(p[0] + j * .4, Math.max(t, p[1] - h)); c.quadraticCurveTo(p[0] + ww * .3, mix(t, b, .6), p[0] + ww, b + j); c.quadraticCurveTo(p[0] + ww * .4, b - h * .035, p[0], b + h * .025); c.quadraticCurveTo(p[0] - ww * .4, b - h * .03, p[0] - ww, b - j); c.quadraticCurveTo(p[0] - ww * .3, mix(t, b, .6), p[0] + j * .4, Math.max(t, p[1] - h)); c.closePath(); c.fillStyle = dk; c.fill();
      c.beginPath(); c.moveTo(p[0], Math.max(t, p[1] - h)); c.quadraticCurveTo(p[0] - ww * .3, mix(t, b, .6), p[0] - ww, b - j); c.quadraticCurveTo(p[0] - ww * .5, b - h * .03, p[0] - ww * .12, b - h * .03); c.closePath(); c.fillStyle = lt; c.fill(); if (o.snow !== 0 && K.r() < .72 * E4.f) { c.beginPath(); c.moveTo(p[0] - ww * .2, mix(t, b, .42)); c.quadraticCurveTo(p[0] - ww * .5, mix(t, b, .7), p[0] - ww * .96, b - j - .4); c.quadraticCurveTo(p[0] - ww * .5, mix(t, b, .84), p[0] - ww * .16, mix(t, b, .62)); c.closePath(); c.fillStyle = kramp(Q.snow, .92); c.fill(); if (E4.win > .3) { c.beginPath(); c.moveTo(p[0] + ww * .06, mix(t, b, .3)); c.quadraticCurveTo(p[0] + ww * .4, mix(t, b, .72), p[0] + ww * .8, b - h * .02); c.quadraticCurveTo(p[0] + ww * .3, mix(t, b, .84), p[0] + ww * .02, mix(t, b, .62)); c.closePath(); c.globalAlpha = .75 * E4.win; c.fillStyle = kramp(Q.snow, .5); c.fill(); c.globalAlpha = 1; } } }
    if (k > 1.2) { c.lineWidth = pen * .5; c.strokeStyle = INK(.4); c.beginPath(); c.moveTo(p[0], p[1] - h); c.quadraticCurveTo(p[0] + w * .45, p[1] - h * .5, p[0] + w, p[1] - h * .07); c.stroke(); } };
  K.oak = (x, y, h, o = {}) => { const p = kp(x, y), R = h * .34, cy = p[1] - h * .62, dk = o.d || Q.leafD, lt = o.l || Q.leafL; c.strokeStyle = Q.bark; c.lineCap = 'round'; c.lineWidth = h * .06; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] - h * .02, p[1] - h * .2, p[0] + h * .01, cy); c.stroke(); c.lineWidth = h * .03; c.beginPath(); c.moveTo(p[0], p[1] - h * .3); c.lineTo(p[0] - R * .7, cy); c.moveTo(p[0], p[1] - h * .34); c.lineTo(p[0] + R * .65, cy - R * .1); c.stroke();
    const leaf = (n, r0, dx, dy, col, q0, q1, A) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = K.r() * 6.283, d = Math.sqrt(K.r()) * r0, q = mix(q0, q1, K.r()) * h; c.globalAlpha = A; c.beginPath(); c.ellipse(p[0] + dx + Math.cos(a) * d * 1.12, cy + dy + Math.sin(a) * d * .78, q, q * .72, a, 0, 6.3); c.fill(); } c.globalAlpha = 1; };
    if (E4.win > .45) { c.lineCap = 'round'; const bs = [[0, -.36, -.3, -.72], [0, -.36, .3, -.74], [0, -.5, -.12, -.98], [0, -.5, .15, -.95], [-.16, -.56, -.4, -.6], [.16, -.58, .4, -.62], [-.06, -.72, -.26, -.92], [.08, -.72, .3, -.88]]; for (const [dy, w, col] of [[0, .03, Q.bark], [-.018, .02, kramp(Q.snow, .95)]]) { c.lineWidth = h * w; c.strokeStyle = col; c.beginPath(); for (const b of bs) { c.moveTo(p[0] + b[0] * h, p[1] + (b[1] + dy) * h); c.quadraticCurveTo(p[0] + (b[0] + b[2]) * .5 * h, p[1] + (b[1] + b[3] + .06) * .5 * h, p[0] + b[2] * h, p[1] + (b[3] + dy) * h); } c.stroke(); } return; }
    leaf(26, R, h * .02, h * .03, dk, .07, .13, .95); leaf(18, R * .84, -h * .05, -h * .03, kmix(dk, lt, .5), .05, .09, .9); leaf(14, R * .62, -h * .09, -h * .08, lt, .035, .07, .9); if (o.snow !== 0 && E4.f > .3) leaf(7, R * .6, -h * .07, -h * .17, kramp(Q.snow, .95), .02, .045, .75);
    if (k > 1.2) { c.lineWidth = pen * .55; c.strokeStyle = INK(.45); for (let i = 0; i < 7; i++) { const a = 3.4 + i * .75 + K.r() * .4, X = p[0] + Math.cos(a) * R * 1.12, Y = cy + Math.sin(a) * R * .84; c.beginPath(); c.arc(X, Y, h * .06, a - 1.3, a + 1.3); c.stroke(); } } };
  return K;
}

// Paints part of a place. site.list(K) gives solids with their depth; site.ground(K) the land. Returns a canvas, or null when cancelled.
// x0,y0,w,h are projected units; k is canvas px per unit. bare = castle only, cut out, for the small picture on the map.
async function paintSite(site, night, x0, y0, w, h, k, dead, bare, W4 = SEASON_NOW) {
  const W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), mk = (a, b) => { const q = document.createElement('canvas'); q.width = a; q.height = b; return q; }, cv = mk(W, H), c = cv.getContext('2d'), K = siteKit(c, k, night, W4), Q = K.Q; let t0 = performance.now();
  const pause = async () => { if (performance.now() - t0 > 14) { await tick(); t0 = performance.now(); } return dead && dead(); };
  c.lineCap = c.lineJoin = 'round'; c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); const see = b => b[2] > x0 && b[0] < x0 + w && b[3] > y0 && b[1] < y0 + h;
  // land: soft washes go down small and are scaled up, which blurs them the way wet paint spreads
  if (!bare) { const sk = Math.min(k, .16), s = mk(Math.max(4, Math.ceil(w * sk) + 2), Math.max(4, Math.ceil(h * sk) + 2)), g = s.getContext('2d'); g.setTransform(sk, 0, 0, sk, -x0 * sk + 1, -y0 * sk + 1); g.lineCap = g.lineJoin = 'round'; site.soft(siteKit(g, sk, night, W4)); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(s, x0 - 1 / sk, y0 - 1 / sk, s.width / sk, s.height / sk); if (await pause()) return null; }
  site.ground(K, bare); if (await pause()) return null;
  const list = site.list(K, bare).filter(o => !o.bb || see(o.bb)).sort((a, b) => a.y - b.y);
  // cast shadows, laid down together so they never double up
  { const sk = Math.min(k, .6), s = mk(Math.ceil(W * sk / k) + 2, Math.ceil(H * sk / k) + 2), g = s.getContext('2d'); g.setTransform(sk, 0, 0, sk, -x0 * sk, -y0 * sk); g.fillStyle = Q.shadow; for (const o of list) if (o.sh) for (const [P, z] of o.sh) { const A = khull([...P, ...P.map(p => [p[0] + z * KSX, p[1] + z * KSY])]); g.beginPath(); A.forEach((p, i) => { const q = kp(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.fill(); }
    if (bare && site.clip) { g.globalCompositeOperation = 'destination-in'; g.beginPath(); site.clip.forEach((p, i) => { const q = kp(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.fill(); }
    c.globalAlpha = Q.shA; c.globalCompositeOperation = 'multiply'; if (bare) c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.drawImage(s, x0, y0, s.width / sk, s.height / sk); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  if (await pause()) return null;
  for (const o of list) { K.r = rng(o.seed || (Math.round(o.x * 7 + o.y * 13) | 0) + 11); c.save(); o.draw(K); c.restore(); if (await pause()) return null; }
  if (site.over && !bare) site.over(K); if (await pause()) return null;
  // the hand and the paper: lines waver a little, pigment settles in the tooth, and the sheet's edge is left ragged
  const src = c.getImageData(0, 0, W, H), S = src.data, out = c.createImageData(W, H), D = out.data, T1 = noiseTile(41), T2 = noiseTile(77), B = site.fade, wob = .55, eo = Math.max(1, Math.round(1.5 * k));
  for (let j = 0; j < H; j++) { if (!(j & 31) && await pause()) return null; const v = y0 + (j + .5) / k;
    for (let i = 0; i < W; i++) { const u = x0 + (i + .5) / k, n1 = nsm(T1, u * .21, v * .21), n2 = nsm(T1, u * .21 + 90, v * .21 + 40), sx = clamp(i + (n1 - .5) * 2 * wob * k * 1.6, 0, W - 1.001), sy = clamp(j + (n2 - .5) * 2 * wob * k * 1.6, 0, H - 1.001), xi = sx | 0, yi = sy | 0, fx = sx - xi, fy = sy - yi, a = (yi * W + xi) * 4, b = a + 4 * (xi < W - 1), d = a + 4 * W * (yi < H - 1), e = d + 4 * (xi < W - 1), o = (j * W + i) * 4;
      const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wd = (1 - fx) * fy, we = fx * fy; let al = S[a + 3] * wa + S[b + 3] * wb + S[d + 3] * wd + S[e + 3] * we; if (al < 1) continue;
      let R = (S[a] * S[a + 3] * wa + S[b] * S[b + 3] * wb + S[d] * S[d + 3] * wd + S[e] * S[e + 3] * we) / al, G = (S[a + 1] * S[a + 3] * wa + S[b + 1] * S[b + 3] * wb + S[d + 1] * S[d + 3] * wd + S[e + 1] * S[e + 3] * we) / al, Bl = (S[a + 2] * S[a + 3] * wa + S[b + 2] * S[b + 3] * wb + S[d + 2] * S[d + 3] * wd + S[e + 2] * S[e + 3] * we) / al;
      const lum = (R * .3 + G * .59 + Bl * .11) / 255, bl = nsm(T2, u * .05, v * .05) - .5, bm = nsm(T1, u * .17 + 50, v * .17 + 9) - .5, gr = nsm(T2, u * 1.25 + 7, v * 1.25) - .5, hue = nsm(T1, u * .035 + 120, v * .035 + 77) - .5, ei = Math.min(H - 1, yi + eo) * W, el = yi * W, e1 = (el + Math.min(W - 1, xi + eo)) * 4, e2 = (el + Math.max(0, xi - eo)) * 4, e3 = (ei + xi) * 4, e4 = (Math.max(0, yi - eo) * W + xi) * 4, g0 = G, pool = clamp((Math.abs(S[e1 + 1] - g0) + Math.abs(S[e2 + 1] - g0) + Math.abs(S[e3 + 1] - g0) + Math.abs(S[e4 + 1] - g0)) / 420, 0, 1);
      const m = 1 + (bl * .34 + bm * .22) * (1.32 - lum) + gr * .24 * (1.25 - lum) - pool * .16 * (.35 + lum * .75); R *= m * (1 + hue * .1); G *= m * (1 + hue * .015); Bl *= m * (1 - hue * .11);
      if (B && !bare) { const ex = Math.min(u - B[0], B[2] - u), ey = Math.min(v - B[1], B[3] - v), q = Math.min(ex, ey * 1.15) - 34 - (nsm(T1, u * .045 + 3, v * .045) - .5) * 70 - (nsm(T2, u * .4, v * .4) - .5) * 14; al *= sstep(-9, 5, q); if (q > 0 && q < 9) { const z = 1 - .13 * (1 - q / 9); R *= z; G *= z; Bl *= z; } }
      D[o] = R; D[o + 1] = G; D[o + 2] = Bl; D[o + 3] = al; } }
  c.setTransform(1, 0, 0, 1, 0, 0); c.putImageData(out, 0, 0); return cv;
}
// ---------- Winterfell: plan and painting ----------
// Units are roughly feet on the ground; heights are drawn at about half their true scale so the yards can be seen over the walls.
// What the books fix is listed in research/Winterfell-research; everything else here is a guess and says so on its note.
const WF = (() => {
  const smooth = (P, shut, n = 6) => { const o = [], L = P.length, g = i => shut ? P[(i + L) % L] : P[clamp(i, 0, L - 1)]; for (let i = 0; i < (shut ? L : L - 1); i++) for (let j = 0; j < n; j++) { const t = j / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } if (!shut) o.push(P[L - 1]); return o; };
  // the inner wall bulges round the oldest ward in the north-east, as if a later castle had been joined to a ring fort
  const IN = smooth([[462, 40], [448, -28], [408, -74], [428, -140], [418, -222], [368, -288], [292, -312], [212, -300], [160, -268], [96, -306], [-16, -330], [-140, -322], [-262, -302], [-366, -250], [-430, -160], [-448, -48], [-452, 62], [-436, 160], [-384, 242], [-284, 292], [-158, 312], [-40, 338], [86, 342], [214, 312], [322, 262], [408, 196], [450, 122]], 1, 5);
  const OUT = smooth([[572, 40], [560, -92], [530, -220], [452, -338], [326, -410], [180, -426], [20, -440], [-150, -434], [-316, -404], [-452, -340], [-536, -236], [-566, -100], [-570, 44], [-552, 176], [-486, 300], [-372, 384], [-226, 424], [-60, 448], [110, 452], [272, 424], [416, 362], [520, 260], [564, 150]], 1, 5), HI = 56, HO = 45; // inner wall 100 ft and outer 80 ft in the books, kept in that ratio
  const ang = p => (Math.atan2(p[1], p[0]) * 57.29578 + 360) % 360;
  const at = (P, deg) => { const d = ((deg % 360) + 360) % 360; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = ang(a), v = ang(b), w = ((v - u) % 360 + 540) % 360 - 180, q = ((d - u) % 360 + 540) % 360 - 180; if (w && q / w >= 0 && q / w <= 1 && Math.abs(q) < 40) return [mix(a[0], b[0], q / w), mix(a[1], b[1], q / w)]; } return P[0]; };
  // gates by compass bearing on the loop: 0 east, 90 south, 180 west, 270 north
  const G = { south: 86, west: 171, north: 268, east: 8 };
  const FK = [288, -220, 50], BT = [308, -300, 23], GK = [66, -14], BELL = [172, -92], LUW = [246, -62], LIB = [-128, 196], ARM = [-62, -92], KIT = [-236, 128], HEART = [-262, -152], POOLS = [[-166, -10], [-140, 14], [-176, 24]];
  const GW = [[-392, -128], [-352, -214], [-262, -262], [-150, -276], [-96, -252], [-92, -150], [-100, -60], [-112, 34], [-170, 66], [-280, 60], [-374, 30], [-402, -40]]; // the godswood's own wall
  const inside = (P, x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
  const gp = P => P.map(p => kp(p[0], p[1])), sm = (P, s, n) => gp(smooth(P, s, n));
  const ROAD = [[790, -1100], [768, -760], [742, -520], [752, -260], [728, -40], [742, 170], [716, 380], [742, 620], [724, 860], [740, 1100]];
  const PATHS = [ // [points, width, worn]
    [[at(OUT, G.east), [640, 74], [733, 92]], 17, 1], [[at(OUT, G.west), [-650, 74], [-760, 40], [-900, 28]], 14, .8], [[at(OUT, G.north), [-14, -560], [40, -720]], 12, .6],
    [[at(OUT, G.south), [36, 520], [52, 560], [170, 590], [330, 604], [520, 596], [724, 560]], 19, 1], [[[330, 604], [352, 690], [330, 800]], 11, .7], [[[170, 590], [150, 690], [186, 800]], 11, .7],
    [[at(IN, G.south), [28, 262], [6, 196], [-34, 120], [-56, 40], [-30, -30]], 20, 1], [[[-34, 128], [-150, 118], [-300, 96], at(IN, G.west)], 16, 1], [[[8, 196], [88, 214], [230, 176], [330, 120], at(IN, G.east)], 16, .9], [[[128, -34], [150, -120], [66, -146], [-6, -210], at(IN, G.north)], 13, .8], [[[150, -120], [214, -150], [320, -130], [318, -66], [300, 0], [306, 120]], 11, .8], [[[-120, 122], [-196, 200], [-330, 214]], 12, .8], [[[-250, 84], [-262, 62]], 9, .8],
  ];
  const YPOOLS = [[-24, 268, 15], [308, 214, 14], [-292, 232, 13], [128, -8, 0], [388, -20, 11], [-8, -262, 12], [104, -118, 10], [-196, 268, 11]]; // some of the dozen small courts with open pools
  const TOWN = (() => { const r = rng(23), H = [], ok = (x, y, d) => H.every(h => Math.hypot(h[0] - x, (h[1] - y) * 1.15) > d), lane = (P, off, gap) => { const S = smooth(P, 0, 12); let run = 0; for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); run += l; if (run < gap * (.8 + .5 * r())) continue; run = 0; for (const s of [-1, 1]) { if (r() < .16) continue; const o = off + r() * 7, x = b[0] - (b[1] - a[1]) / l * o * s, y = b[1] + (b[0] - a[0]) / l * o * s; let t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3; if (Math.abs(t) > 52) t = (r() - .5) * 40; if (Math.hypot(x - 26, y - 596) > 70 && ok(x, y, 25)) H.push([x, y, t + (r() - .5) * 16, 19 + r() * 10, 14 + r() * 5, r() < .2]); } } };
    lane([[96, 574], [170, 590], [330, 604], [520, 596], [716, 562]], 25, 25); lane([[330, 604], [344, 660], [372, 720], [360, 800]], 23, 27); lane([[170, 590], [156, 660], [184, 724], [186, 800]], 23, 27); lane([[344, 664], [430, 676], [560, 660], [690, 636]], 22, 27); lane([[-66, 570], [-70, 640], [-20, 690], [90, 696], [156, 672]], 21, 27); lane([[372, 724], [470, 736], [620, 716]], 22, 29); lane([[210, 676], [290, 684]], 17, 26); return H; })();
  const spread = (seed, n, x0, x1, y0, y1, d, ok) => { const r = rng(seed), o = []; for (let i = 0; i < n; i++) { const x = mix(x0, x1, r()), y = mix(y0, y1, r()); if (!ok(x, y)) continue; let c = true; for (const p of o) if (Math.abs(p[0] - x) < d && Math.hypot(p[0] - x, p[1] - y) < d) { c = false; break; } if (c) o.push([x, y, r(), r()]); } return o; };
  const near = (x, y, p, d) => Math.hypot(x - p[0], y - p[1]) < d;
  const WOOD = spread(31, 1500, -400, -90, -276, 66, 16.5, (x, y) => inside(GW.map(p => [mix(p[0], -245, .05), mix(p[1], -100, .06)]), x, y) && !near(x, y, [HEART[0] - 2, HEART[1] + 24], 45) && !POOLS.some(p => near(x, y, p, 21)) && !(x > -190 && y > -30 && y < 44 && x < -96));
  const FOREST = spread(47, 2600, -980, -600, -820, 900, 21, (x, y) => x < -712 + 46 * Math.sin(y * .011) + 26 * Math.sin(y * .031) - (Math.abs(y - 50) < 22 ? 60 : 0) + Math.max(0, -y - 420) * .55 && !(Math.abs(y - (58 - (x + 600) * -.09)) < 15)), FAR = spread(53, 700, -700, 640, -900, -640, 24, (x, y) => y < -700 - 40 * Math.sin(x * .013) - Math.max(0, x + 100) * .16 && Math.abs(x - 40) > 30);
  const HEDGES = [[[-560, -330], [-640, -470], [-600, -640]], [[-410, -440], [-430, -640]], [[-200, -505], [-212, -690]], [[210, -500], [262, -690]], [[400, -420], [505, -560], [720, -590]], [[540, -290], [738, -330]], [[590, -90], [726, -110]], [[-596, 200], [-690, 250]], [[-560, 330], [-660, 460], [-640, 640]], [[-430, 470], [-470, 640], [-450, 800]], [[-230, 520], [-250, 660], [-226, 810]], [[-660, 460], [-470, 640]], [[-250, 660], [-90, 690]], [[600, 230], [716, 236]], [[570, 350], [700, 420]], [[790, -420], [900, -440]], [[780, 120], [900, 100]], [[770, 420], [900, 452]]];

  // the soft underpainting: snow lying thin on moorland grass, worn paths, the hollows the builders never levelled
  function soft(K) { const { c, Q } = K, r = rng(3), dab = (x, y, rx, ry, col, a) => { const p = kp(x, y); c.save(); c.translate(p[0], p[1]); c.scale(1, ry / rx * KV); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(.6, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.3); c.fill(); c.restore(); };
    c.fillStyle = Q.ground; c.fillRect(-3000, -3000, 6000, 6000);
    for (let i = 0; i < 190; i++) { const x = (r() - .5) * 2000, y = (r() - .5) * 1900, R = 60 + r() * 130; dab(x, y, R, R * (.4 + .4 * r()), [Q.grass, Q.field, Q.cool, Q.grass][i & 3], .16 + .2 * r()); }
    c.globalAlpha = 1; area(K, OUT.map(p => [p[0], p[1]])); c.fillStyle = Q.ground; c.globalAlpha = .55; c.fill();
    for (let i = 0; i < 46; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * .9, R = 34 + r() * 60; dab(Math.cos(a) * 440 * q, Math.sin(a) * 330 * q, R, R * .55, [Q.cool, Q.grass, Q.mud][i % 3], .2 + .16 * r()); }
    c.globalAlpha = .7; for (const [P, w, a] of [...PATHS, [ROAD, 22, 1]]) { K.line(sm(P)); c.lineWidth = w * 1.5; c.strokeStyle = Q.mud; c.globalAlpha = .42 * a; c.stroke(); }
    dab(-60, 176, 150, 92, Q.mud, .5); dab(26, 596, 74, 50, Q.mud, .62); dab(196, -136, 74, 46, Q.mud, .34); for (const [x, y, R] of YPOOLS) if (R) dab(x, y, R * 3, R * 2.2, Q.grass, .85); for (const p of POOLS) dab(p[0], p[1], 40, 28, Q.grass, .8);
    c.globalAlpha = .9; area(K, GW); c.fillStyle = K.Q.leafD; c.globalAlpha = .5; c.fill(); dab(-245, -100, 190, 170, Q.firD, .5); dab(HEART[0], HEART[1] + 18, 58, 44, Q.leafL, .8); for (let i = 0; i < 26; i++) dab(-840 + r() * 110, -700 + i * 62, 110, 80, Q.firD, .42); c.globalAlpha = 1; }
  const area = (K, P) => K.area(gp(P));
  function ring(K, P0, P1) { const { c } = K; c.beginPath(); for (const P of [P1, P0]) { P.forEach((p, i) => { const q = kp(p[0], p[1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); } }
  const grow = (P, d) => P.map(p => { const L = Math.hypot(...p); return [p[0] * (1 + d / L), p[1] * (1 + d / L)]; });

  function pool(K, x, y, rx, ry, col, steam) { const { c, Q, ink } = K, p = kp(x, y), P = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, w = 1 + .1 * Math.sin(a * 3 + x) + .06 * Math.sin(a * 5 + y); P.push([p[0] + Math.cos(a) * rx * w, p[1] + Math.sin(a) * ry * KV * w]); } K.area(P); c.fillStyle = col; c.fill(); c.save(); c.clip(); c.lineWidth = 3; c.strokeStyle = Q.deep; c.globalAlpha = .5; c.stroke(); c.globalAlpha = .5; c.fillStyle = Q.foam; c.beginPath(); c.ellipse(p[0] - rx * .2, p[1] - ry * .22, rx * .5, ry * .16, -.1, 0, 6.3); c.fill(); c.restore(); c.globalAlpha = 1; ink(P, .8, .65, true);
    if (steam) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, q = kp(x + Math.cos(a) * (rx + 2.5), y + Math.sin(a) * (ry + 2.5)); c.beginPath(); c.ellipse(q[0], q[1], 2 + (i & 1), 1.5, 0, 0, 6.3); c.fillStyle = kramp(Q.old, .7); c.fill(); ink([[q[0] - 2, q[1] + .8], [q[0] + 2, q[1] + 1]], .6, .6); } }

  function ground(K, bare) { const { c, Q, ink, k } = K, r = rng(9);
    if (bare) { c.save(); area(K, grow(OUT, 9)); c.fillStyle = Q.ground; c.fill(); c.restore(); area(K, GW); c.fillStyle = Q.leafD; c.globalAlpha = .55; c.fill(); c.globalAlpha = 1; for (const [P, w] of PATHS.slice(6)) { K.line(sm(P)); c.lineWidth = w; c.strokeStyle = Q.mud; c.globalAlpha = .4; c.stroke(); } c.globalAlpha = 1; }
    else {
      // field walls and hedges, and furrows showing through the snow
      for (const H of HEDGES) { const P = smooth(H, 0, 14).map((p, i) => kp(p[0] + 5 * Math.sin(i * .7 + H[0][0]), p[1] + 5 * Math.cos(i * .6))); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.4)); if (r() < .1) continue; for (let j = 0; j < n; j++) { const t = (j + r() * .5) / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), q = .9 + r() * 1; c.beginPath(); c.ellipse(x, y, q * 1.3, q * .75, 0, 0, 6.3); c.fillStyle = kramp(Q.old, .5 + .5 * r()); c.fill(); c.lineWidth = K.pen * .45; c.strokeStyle = K.INK(.42); c.stroke(); if (r() < .5) { c.beginPath(); c.ellipse(x - .3, y - q * .55, q, q * .4, 0, 0, 6.3); c.fillStyle = kramp(Q.snow, .95); c.fill(); } } } }
      for (const [x, y, w, h, a, n] of [[-520, -500, 120, 80, .3, 8], [-310, -580, 130, 90, .1, 8], [20, -600, 120, 70, -.1, 7], [360, -560, 120, 90, -.4, 8], [640, -430, 110, 80, -.1, 7], [660, -190, 90, 90, .1, 8], [-560, 560, 100, 120, .5, 8], [-350, 620, 130, 110, .1, 9], [650, 330, 80, 70, .2, 6], [840, 260, 90, 120, 0, 8], [840, -200, 90, 140, 0, 9], [-640, 340, 70, 90, .4, 6]]) { c.strokeStyle = K.INK(.17); c.lineWidth = K.pen * .8; c.beginPath(); for (let i = 0; i < n; i++) { const v = (i / (n - 1) - .5) * h, j = r() * 14, p = kp(x - w / 2 * Math.cos(a) - v * Math.sin(a) + j, y - w / 2 * Math.sin(a) + v * Math.cos(a)), q = kp(x + w / 2 * Math.cos(a) - v * Math.sin(a) - r() * 14, y + w / 2 * Math.sin(a) + v * Math.cos(a)); c.moveTo(p[0], p[1]); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 2 + r() * 4, q[0], q[1]); } c.stroke(); }
      // wheel ruts on the roads
      for (const [P, w] of [...PATHS.slice(0, 6), [ROAD, 22]]) { const S = smooth(P, 0, 8); for (const s of [-1, 1]) { const L = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return kp(p[0] - (b[1] - a[1]) / l * s * w * .3, p[1] + (b[0] - a[0]) / l * s * w * .3); }); c.setLineDash([26, 5, 9, 7]); ink(L, .8, .34); c.setLineDash([]); } }
    }
    // the moat: banks, water, thin ice along the edges
    const M0 = grow(IN, 27), M1 = grow(OUT, -22); ring(K, grow(IN, 14), grow(OUT, -10)); c.fillStyle = Q.bank; c.globalAlpha = .55; c.fill('evenodd'); c.globalAlpha = 1;
    ring(K, M0, M1); c.fillStyle = Q.moat; c.fill('evenodd'); c.save(); ring(K, M0, M1); c.clip('evenodd'); for (const [P, s] of [[M0, 1], [M1, 1]]) { area(K, P); c.lineWidth = 26; c.strokeStyle = Q.deep; c.globalAlpha = .28; c.stroke(); c.lineWidth = 11; c.strokeStyle = Q.deep; c.stroke(); c.globalAlpha = 1; }
    for (let i = 0; i < 64; i++) { const a = r() * 360, f = r() < .5 ? .1 + .16 * r() : .74 + .2 * r(), p = at(M0, a), q = at(M1, a), x = mix(p[0], q[0], f), y = mix(p[1], q[1], f), t = Math.atan2(at(M0, a + 3)[1] - p[1], at(M0, a + 3)[0] - p[0]), z = kp(x, y), w = 9 + 17 * r(); c.save(); c.translate(z[0], z[1]); c.transform(1, 0, 0, KV, 0, 0); c.rotate(t); c.beginPath(); for (let j = 0; j < 7; j++) { const b = j / 7 * 6.283; c.lineTo(Math.cos(b) * w * (.75 + .4 * r()), Math.sin(b) * 5.5 * (.7 + .5 * r())); } c.closePath(); c.fillStyle = Q.ice; c.globalAlpha = .8 * Math.min(1, K.season.f); c.fill(); c.lineWidth = K.pen * .6; c.strokeStyle = K.INK(.35); c.stroke(); c.restore(); }
    c.strokeStyle = Q.foam; c.lineWidth = K.pen * 1.1; for (let i = 0; i < 90; i++) { const a = r() * 360, f = .32 + .4 * r(), p = at(M0, a), q = at(M1, a), p2 = at(M0, a + 2.4), q2 = at(M1, a + 2.4), u = kp(mix(p[0], q[0], f), mix(p[1], q[1], f)), v = kp(mix(p2[0], q2[0], f), mix(p2[1], q2[1], f)); c.globalAlpha = .3 + .4 * r(); K.line([u, v]); c.stroke(); } c.globalAlpha = 1; c.restore(); ink(gp([...M0, M0[0]]), .8, .55); ink(gp([...M1, M1[0]]), .8, .55);
    // yards: worn cobble and footprints
    c.lineWidth = K.pen * .6; c.strokeStyle = K.INK(.2); for (const [x, y, rx, ry, n] of [[-40, 170, 150, 86, 90], [190, -132, 80, 40, 30], [240, 196, 90, 50, 30], [-280, 150, 110, 60, 36]]) for (let i = 0; i < n * (k > 1.6 ? 2 : 1); i++) { const a = r() * 6.3, q = Math.sqrt(r()), p = kp(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q); c.beginPath(); c.ellipse(p[0], p[1], 1.6 + r() * 1.8, 1 + r(), 0, 0, 4.2); c.stroke(); }
    for (const [x, y, R] of YPOOLS) if (R) pool(K, x, y, R, R * .8, Q.spring || Q.moat, 1);
    pool(K, HEART[0] + 2, HEART[1] + 33, 27, 15, Q.pool, 0); for (const [i, p] of POOLS.entries()) pool(K, p[0], p[1], 14 - i * 1.5, 10 - i, Q.spring || Q.moat, 1);
    { // the footpath of cracked stones
      const P = smooth([[-128, 58], [-150, 44], [-196, 40], [-226, -10], [-216, -66], [-252, -96], [-262, -108]], 0, 7); c.fillStyle = kramp(Q.old, .85); for (const p of P) { const q = kp(p[0], p[1]); c.beginPath(); c.ellipse(q[0], q[1], 3, 1.9, 0, 0, 6.3); c.fill(); c.lineWidth = K.pen * .5; c.strokeStyle = K.INK(.5); c.stroke(); } }
    // headstones of the lichyard lie just south-east of the First Keep, the crypt door at its foot
  }

  // everything that stands up, each with its depth, footprint and shadow
  function list(K, bare) { const L = [], { Q, c, ink, INK } = K, circ = (x, y, r) => { const P = []; for (let i = 0; i < 12; i++) P.push([x + Math.cos(i / 12 * 6.283) * r, y + Math.sin(i / 12 * 6.283) * r]); return P; };
    const add = (x, y, r, h, draw, sh, extra) => L.push({ x, y: y + (extra && extra.dy || 0), bb: [x - r - 8, (y - r) * KV - h * KH - 12, x + r + 8 + h * .5, (y + r) * KV + 8], draw, sh, seed: extra && extra.seed });
    const hall = (o, more, dy) => { const a = (o.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o.x + u * o.w / 2 * ca - v * o.d / 2 * sa, o.y + u * o.w / 2 * sa + v * o.d / 2 * ca]), rr = Math.hypot(o.w, o.d) / 2; add(o.x, o.y, rr, (o.z || 0) + o.h + (o.rh || 0) + 20, q => { const F = q.hall(o); more && more(q, F); }, [[P, (o.z || 0) + o.h + (o.rh || 0) * .5]], { dy }); };
    const tower = (o, more, dy) => add(o.x, o.y, o.r * 1.3, (o.z || 0) + o.h + (o.cap === 'flat' ? 10 : (o.ch || o.r * 1.9)) + 16, q => { const T = q.tower(o); more && more(q, T); }, o.noSh ? null : [[circ(o.x, o.y, o.r), (o.z || 0) + o.h + (o.cap === 'cone' || !o.cap ? o.r * .8 : 3)]], { dy: dy === undefined ? o.r * .6 : dy });

    // --- the two walls
    const curtain = (P, h, th, gates, tn, mk) => { const N = P.length; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N], na = Math.hypot(...a), nb = Math.hypot(...b), ao = [a[0] * (1 + th / na), a[1] * (1 + th / na)], bo = [b[0] * (1 + th / nb), b[1] * (1 + th / nb)], my = (a[1] + b[1]) / 2;
        L.push({ x: a[0], y: my + (my > 0 ? th : 0), bb: [Math.min(a[0], b[0], ao[0], bo[0]) - 6, Math.min(a[1], b[1], ao[1], bo[1]) * KV - h * KH - 10, Math.max(a[0], b[0], ao[0], bo[0]) + 6, Math.max(a[1], b[1], ao[1], bo[1]) * KV + 4], sh: [[[a, b, bo, ao], h]], seed: i + tn, draw: q => {
          const ex = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [v[0] + (v[0] - u[0]) / l * .7, v[1] + (v[1] - u[1]) / l * .7]; }, f1 = q.face(ex(ao, bo), ex(bo, ao), 0, h, Q.stone, { edge: 0 }), f2 = q.face(ex(b, a), ex(a, b), 0, h, Q.stone, { edge: 0 }), f = f1 || f2; if (f) { ink([f.P[0], f.P[1]], .9, .8); ink([f.P[3], f.P[2]], .9, .7); }
          const T = [ao, bo, b, a].map(p => kp(p[0], p[1], h)); q.wash(T, Q.snow, .72, 0, .2); ink([T[3], T[2]], .7, .6); ink([T[0], T[1]], .7, .6); q.battle([ao, bo], h, 5, 7.5, Q.stone); } }); }
      };
    const gapAt = (deg, list, d) => list.some(g => { let q = Math.abs(((deg - g) % 360 + 540) % 360 - 180); return q < d; }), gs = Object.values(G);
    curtain(IN, HI, 15, gs, 100); curtain(OUT, HO, 13, gs, 300);
    const rt = rng(12); for (let i = 0; i < 34; i++) { const d = i * 360 / 34 + 3; if (gapAt(d, gs, 5.5) || gapAt(d, [318], 7)) continue; const p = at(IN, d), s = 1 + 7 / Math.hypot(...p); tower({ x: p[0] * s, y: p[1] * s, r: 13.5 + rt() * 2, h: HI + 20 + rt() * 7, ch: 27 + rt() * 6, noSh: 0 }, (q, T) => { T.win(1.2, HI - 14); T.win(1.9, HI + 6); }); }
    for (let i = 0; i < 24; i++) { const d = i * 15 + 7; if (gapAt(d, gs, 6)) continue; const p = at(OUT, d), s = 1 + 6 / Math.hypot(...p); i % 3 ? tower({ x: p[0] * s, y: p[1] * s, r: 13, h: HO + 14, cap: 'flat', mat: Q.stone }, (q, T) => T.win(1.4, HO - 12)) : tower({ x: p[0] * s, y: p[1] * s, r: 14.5, h: HO + 18, ch: 25 }, (q, T) => T.win(1.4, HO - 10)); }
    // gatehouses: two bulwarks either side of an arched gate, on both walls, with a drawbridge across the moat
    for (const [nm, d] of Object.entries(G)) { const pi = at(IN, d), po = at(OUT, d), ns = nm === 'south' || nm === 'north', main = nm === 'south', R = main ? 21 : 16;
      { const a = [pi[0] * 1.03, pi[1] * 1.03], b = [po[0] * .985, po[1] * .985], w = main ? 13 : 10, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; L.push({ x: a[0], y: Math.min(a[1], b[1]) - 30, bb: [Math.min(a[0], b[0]) - 20, Math.min(a[1], b[1]) * KV - 20, Math.max(a[0], b[0]) + 20, Math.max(a[1], b[1]) * KV + 20], sh: [[[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], 5]], draw: q => { const z = 4, P = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(p => kp(p[0], p[1], z)); q.wash(P, Q.wood, .8, 0, .4); const n = Math.round(l / 5); c.lineWidth = q.pen * .6; c.strokeStyle = INK(.45); c.beginPath(); for (let i = 1; i < n; i++) { const t = i / n; c.moveTo(mix(P[0][0], P[1][0], t), mix(P[0][1], P[1][1], t)); c.lineTo(mix(P[3][0], P[2][0], t), mix(P[3][1], P[2][1], t)); } c.stroke(); ink(P, 1, .85, true); const lo = P[0][1] > P[3][1] ? [P[0], P[1]] : [P[3], P[2]]; K.area([lo[0], lo[1], [lo[1][0], lo[1][1] + 4], [lo[0][0], lo[0][1] + 4]]); c.fillStyle = kramp(Q.wood, .15); c.fill(); } }); }
      for (const [p, H, th] of [[pi, HI, 15], [po, HO, 13]]) { const s = 1 + th / 2 / Math.hypot(...p), x = p[0] * s, y = p[1] * s, off = R + (main ? 13 : 10), h = H + (main ? 26 : 16);
        for (const e of [-1, 1]) tower({ x: ns ? x + e * off : x, y: ns ? y : y + e * off, r: R, h, cap: 'flat', lip: 2.4, ch: 6 }, (q, T) => { T.win(1.2, h * .42); T.win(1.95, h * .62); T.win(1.5, h * .8); }, ns ? 6 : 10);
        const w = ns ? off * 2 : 30, dd = ns ? 32 : off * 2; hall({ x, y, w, d: dd, h: H + 14, roof: 'flat', mat: Q.stone, cren: 5 }, (q, F) => { if (F.s && ns) { q.door(F.s, .5, main ? 21 : 15, main ? 27 : 21, { bars: 1 }); q.win(F.s, .34, H - 8, 2.8, 8); q.win(F.s, .66, H - 8, 2.8, 8); } if (main && H === HO) { for (let i = 0; i < 7; i++) { const a = kp(x - 20 + i * 6.6, y + 16, H + 19); ink([a, [a[0], a[1] - 6]], .9, .9); } } if (main) { q.flag(x - off, y, h + 6); q.flag(x + off, y, h + 6); } else if (H === HO) q.flag(x, y, H + 16, 12, 9); }, ns ? 0 : 0); } }
    // the postern: half a gate, through the inner wall only. Its side is a guess
    { const d = 131, p = at(IN, d), n = Math.hypot(...p), ux = p[0] / n, uy = p[1] / n, a = [p[0] + ux * 15, p[1] + uy * 15], b = at(OUT, d); L.push({ x: a[0], y: a[1] + 22, bb: [b[0] - 20, a[1] * KV - 60, a[0] + 30, b[1] * KV + 10], draw: q => { const f = q.face([a[0] - uy * -9, a[1] - ux * 9], [a[0] - uy * 9, a[1] + ux * 9], 0, HI, Q.stone, { edge: 0 }); const F = q.face([a[0] + uy * -9, a[1] + ux * 9], [a[0] + uy * 9, a[1] - ux * 9], 0, HI, Q.stone, { edge: 0 }) || f; if (F) q.door(F, .5, 9, 15); const w = 5, e = [b[0] - ux * 2, b[1] - uy * 2], P = [[a[0] - uy * w, a[1] + ux * w], [e[0] - uy * w, e[1] + ux * w], [e[0] + uy * w, e[1] - ux * w], [a[0] + uy * w, a[1] - ux * w]].map(v => kp(v[0], v[1], 4)); q.wash(P, Q.wood, .75, 0, .4); ink(P, .9, .85, true); } }); }

    // --- the old gods' side
    { const P = GW, n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], S = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 34)); for (let j = 0; j < S; j++) { const u = [mix(a[0], b[0], j / S), mix(a[1], b[1], j / S)], v = [mix(a[0], b[0], (j + 1) / S), mix(a[1], b[1], (j + 1) / S)], my = Math.max(u[1], v[1]), gate = i === 8 && j === (S >> 1); L.push({ x: u[0], y: my, bb: [Math.min(u[0], v[0]) - 4, Math.min(u[1], v[1]) * KV - 26, Math.max(u[0], v[0]) + 14, my * KV + 4], sh: [[[u, v, [v[0], v[1] + 4], [u[0], u[1] + 4]], 17]], seed: i * 9 + j, draw: q => { const f = q.face(v, u, 0, 17, Q.old, { edge: 0 }) || q.face(u, v, 0, 17, Q.old, { edge: 0 }); const T = [u, v, [v[0] + 4, v[1] + 3], [u[0] + 4, u[1] + 3]].map(p => kp(p[0], p[1], 17)); q.wash(T, Q.snow, .85, 0, .25); if (f) { ink([f.P[0], f.P[1]], .8, .75); ink([f.P[3], f.P[2]], .8, .7); if (gate) { q.door(f, .5, 13, 15, { bars: 1, col: Q.leafD }); } } else ink([T[0], T[1]], .9, .8); ink([T[2], T[3]], .7, .5); } }); } } }
    for (const [x, y, a, b] of WOOD) { const kind = a < .56 ? 0 : a < .84 ? 1 : 2, h = kind === 1 ? 25 + b * 12 : 27 + b * 17; L.push({ x, y, bb: [x - 18, y * KV - h - 4, x + 18, y * KV + 4], sh: null, draw: q => kind === 1 ? q.oak(x, y, h) : q.fir(x, y, h, kind === 2 ? { l: Q.leafL, d: Q.leafD, w: .31 } : {}) }); }
    { const [x, y] = [-112, -122]; add(x, y, 16, 66, q => q.fir(x, y, 62, { w: .22 }), null); } // the tall sentinel by the armoury wall
    { const [x, y] = HEART; add(x, y, 34, 66, q => { const p = kp(x, y), r = rng(5); c.lineCap = 'round'; const limb = (P, w) => { c.beginPath(); c.moveTo(p[0] + P[0][0], p[1] + P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(p[0] + P[i][0], p[1] + P[i][1]); c.lineWidth = w + q.pen * 1.6; c.strokeStyle = INK(.85); c.stroke(); c.lineWidth = w; c.strokeStyle = Q.white; c.stroke(); };
        for (const P of [[[0, -8], [-9, 1], [-17, 2]], [[0, -8], [9, 2], [16, 3]], [[0, -6], [-2, 5]], [[1, -6], [6, 5]]]) limb(P, 2.6);
        c.beginPath(); c.moveTo(p[0] - 6.4, p[1] + 1); c.quadraticCurveTo(p[0] - 3.8, p[1] - 8, p[0] - 5, p[1] - 17); c.quadraticCurveTo(p[0] - 5.4, p[1] - 25, p[0] - 9, p[1] - 31); c.lineTo(p[0] + 8, p[1] - 31); c.quadraticCurveTo(p[0] + 4.6, p[1] - 24, p[0] + 5, p[1] - 16); c.quadraticCurveTo(p[0] + 4.6, p[1] - 7, p[0] + 7, p[1] + 1); c.closePath(); const tg = c.createLinearGradient(p[0] - 6, 0, p[0] + 6, 0); tg.addColorStop(0, Q.white); tg.addColorStop(.55, Q.white); tg.addColorStop(1, kramp(Q.snow, .12)); c.fillStyle = tg; c.fill(); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.stroke();
        for (const P of [[[-4, -24], [-15, -31], [-24, -35]], [[3, -24], [14, -33], [24, -35]], [[-1, -26], [-4, -42]], [[2, -26], [9, -43]]]) limb(P, 2.6);
        const night = K.Q === SCOL.night, lobes = [[0, -50, 17], [-17, -43, 15], [17, -43, 15], [-29, -36, 10], [29, -36, 10], [0, -39, 16]], leaf = (per, R0, R1, col, a, dx, dy, f) => { c.fillStyle = col; c.globalAlpha = a; for (const [lx, ly, lr] of lobes) for (let i = 0; i < per * lr / 14; i++) { const t = r() * 6.283, d = Math.sqrt(r()) * lr * f, cx = p[0] + lx + dx + Math.cos(t) * d * 1.1, cy = p[1] + ly + dy + Math.sin(t) * d * .78, R = mix(R0, R1, r()); c.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * 6.283 + t, rr = j & 1 ? R * .48 : R; c.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr * .84); } c.closePath(); c.fill(); } c.globalAlpha = 1; };
        leaf(16, 3.6, 6, night ? '#3f100f' : '#5f1114', .95, 2, 3, 1); leaf(20, 2.6, 4.6, Q.redD, .95, .8, 1, .96); leaf(22, 2, 3.8, Q.red, .95, -1.4, -1.6, .86); leaf(9, 1.6, 2.8, night ? '#b9483a' : '#d5503c', .85, -4, -4.6, .62);
        c.strokeStyle = '#7d1712'; c.lineCap = 'round'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(p[0] - 3.7, p[1] - 16.4); c.lineTo(p[0] - 1.3, p[1] - 18.1); c.moveTo(p[0] + 3.7, p[1] - 16.4); c.lineTo(p[0] + 1.4, p[1] - 18.1); c.moveTo(p[0] - 2, p[1] - 9.4); c.quadraticCurveTo(p[0], p[1] - 11, p[0] + 2.1, p[1] - 9.4); c.stroke(); c.lineWidth = .6; c.beginPath(); c.moveTo(p[0] - 2.7, p[1] - 16.8); c.lineTo(p[0] - 2.9, p[1] - 12.4); c.moveTo(p[0] + 2.7, p[1] - 16.8); c.lineTo(p[0] + 2.8, p[1] - 13.2); c.moveTo(p[0], p[1] - 16.4); c.lineTo(p[0] - .5, p[1] - 13); c.stroke(); }, null, { dy: 2 }); }

    // --- the innermost castle
    const gk = { x: GK[0], y: GK[1], rot: -9, w: 116, d: 86, h: 96 }, ga = gk.rot * Math.PI / 180, gc = (u, v) => [gk.x + u * Math.cos(ga) - v * Math.sin(ga), gk.y + u * Math.sin(ga) + v * Math.cos(ga)];
    for (const [u, v] of [[-58, -43], [58, -43]]) { const p = gc(u, v); tower({ x: p[0], y: p[1], r: 13, h: 118, ch: 30 }, (q, T) => T.win(1.5, 104), -2); }
    hall({ ...gk, rh: 40, roof: 'hip', roofing: { snow: .7 } }, (q, F) => { q.wins(F.s, 4, 7, 22, 18, 3, 9, { arch: 1 }); q.wins(F.e || F.w, 4, 5, 22, 18, 3, 9, { arch: 1 }); q.door(F.s, .5, 14, 18); q.wins(F.s, 1, 9, 5, 0, 3.4, 2.4, { bars: 0, dark: 1 }); q.flag(gk.x, gk.y, 136, 18, 14); for (const u of [-24, 26]) { const p = gc(u, 12), b = kp(p[0], p[1], 118); c.fillStyle = kramp(Q.old, .55); c.fillRect(b[0] - 4, b[1] - 13, 8, 15); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.strokeRect(b[0] - 4, b[1] - 13, 8, 15); for (let i = 0; i < 5; i++) q.puff(b[0] + i * 5, b[1] - 18 - i * 7, 5 + i * 2.4, .26 - i * .04); } }, 0);
    for (const [u, v] of [[-58, 43], [58, 43]]) { const p = gc(u, v); tower({ x: p[0], y: p[1], r: 13.5, h: 116, ch: 30 }, (q, T) => { for (const z of [30, 54, 78, 102]) T.win(1.3 + (z % 5) * .1, z); }, 50); }
    // the gallery from the lord's door of the Great Hall up to the keep
    hall({ x: 142, y: 44, rot: 30, w: 62, d: 17, h: 22, rh: 11 }, (q, F) => q.wins(F.s, 1, 5, 9, 0, 2.4, 7), 4);
    hall({ x: 174, y: 116, rot: 124, w: 138, d: 58, h: 44, rh: 46, roofing: { snow: .72 } }, (q, F) => { q.wins(F.n || F.s, 1, 7, 13, 0, 3.6, 22, { arch: 1 }); const f = F.e; if (f) { q.door(f, .5, 17, 20, { lamp: 1, col: kramp(Q.wood, .2) }); const g = f.gable; if (g) { c.beginPath(); c.arc(g[0], g[1] - 1, 5.4, 0, 6.3); c.fillStyle = Q.lamp || Q.win; c.fill(); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * .785; c.moveTo(g[0] - Math.cos(a) * 5.4, g[1] - 1 - Math.sin(a) * 5.4); c.lineTo(g[0] + Math.cos(a) * 5.4, g[1] - 1 + Math.sin(a) * 5.4); } c.lineWidth = q.pen * .6; c.stroke(); } } }, 16);
    // armoury and forge, square; the covered bridge from it to the keep, with its window on the yard
    hall({ x: ARM[0], y: ARM[1], rot: 7, w: 62, d: 60, h: 40, rh: 26, roof: 'pyr' }, (q, F) => { q.wins(F.s, 1, 3, 22, 0, 3.2, 9, { arch: 1 }); q.door(F.s, .28, 14, 16, { lamp: 1, col: '#8d3a1f' }); const p = kp(ARM[0] + 18, ARM[1] + 4, 48); c.fillStyle = kramp(Q.old, .5); c.fillRect(p[0] - 5, p[1] - 17, 10, 20); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.strokeRect(p[0] - 5, p[1] - 17, 10, 20); for (let i = 0; i < 7; i++) { const g = c.createRadialGradient(p[0] + i * 6, p[1] - 22 - i * 8, 0, p[0] + i * 6, p[1] - 22 - i * 8, 6 + i * 3); g.addColorStop(0, `rgba(96,96,112,${.3 - i * .035})`); g.addColorStop(1, 'rgba(96,96,112,0)'); c.fillStyle = g; c.fillRect(p[0] + i * 6 - 30, p[1] - 52 - i * 8, 60, 60); } });
    bridge(L, K, [-32, -76], [14, -44], 34, 13, 10); bridge(L, K, [180, -70], [226, -42], 60, 11, 9);
    hall({ x: 66, y: -168, rot: -8, w: 190, d: 36, h: 28, rh: 22 }, (q, F) => { q.wins(F.s, 1, 11, 13, 0, 2.8, 7); q.door(F.s, .22, 9, 13); q.door(F.s, .74, 9, 13); });
    // --- the oldest part
    tower({ x: BT[0], y: BT[1], r: BT[2], h: 92, cap: 'none', mat: Q.old }, (q, T) => { const [x, y, r] = BT, z = 92, n = 26, R = rng(14), hh = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, tall = Math.pow(.5 + .5 * Math.cos(a - 3.75), 1.5); hh.push(2 + 34 * tall * (.72 + .4 * R()) + 7 * R()); } hh[n] = hh[0]; const pt = (i, rr, dz = 0) => { const a = i / n * 6.2832; return kp(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + hh[i] + dz); }, step = (i0, i1, rr) => { const o = []; for (let i = i0; i <= i1; i++) { const p = pt(i, rr); if (o.length) { const l = o[o.length - 1]; o.push(i & 1 ? [mix(l[0], p[0], .8), l[1]] : [mix(l[0], p[0], .2), p[1]]); } o.push(p); } return o; };
      const front = step(0, n / 2, r), back = step(n / 2, n, r), inF = step(0, n / 2, r - 4.4), inB = step(n / 2, n, r - 4.4);
      const side = c.createLinearGradient(x - r, 0, x + r, 0); side.addColorStop(0, kramp(Q.old, .72)); side.addColorStop(.32, kramp(Q.old, .82)); side.addColorStop(1, kramp(Q.old, 0));
      K.area([...back, ...q.ell(x, y, z - 1, r, 6.2832, Math.PI)]); c.fillStyle = kramp(Q.old, .3); c.fill(); // far side of the shell, seen from within
      const dark = c.createLinearGradient(0, (y - r) * KV - (z + 26) * KH, 0, (y + r) * KV - z * KH); dark.addColorStop(0, kramp(Q.old, .16)); dark.addColorStop(.55, '#2a2730'); dark.addColorStop(1, '#17151b'); K.area([...inB, ...inF]); c.fillStyle = dark; c.fill(); ink(inB, .8, .8); ink(back, 1.1, .92);
      K.area([...front, ...q.ell(x, y, z - 2, r, Math.PI, 0)]); c.fillStyle = side; c.fill(); K.area([...front, ...inF.slice().reverse()]); c.fillStyle = kramp(Q.old, .95); c.fill(); ink(inF, .8, .85); ink(front, 1.1, .95);
      for (const t of [.3, .52]) { const p = kp(x - r * .7, y, z + 6 - t * 20), u = kp(x + r * .75, y - 4, z - 4 - t * 18); c.lineWidth = 2.2; c.strokeStyle = '#3a2c26'; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(u[0], u[1]); c.stroke(); } // charred beams
      for (let i = 0; i < 12; i++) { const a = .35 + R() * 2.5, p = kp(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 2 - R() * 34), w = 2 + R() * 3.4, l = 8 + R() * 16, g = c.createLinearGradient(0, p[1] - l, 0, p[1] + l * .5); g.addColorStop(0, 'rgba(38,34,44,.5)'); g.addColorStop(1, 'rgba(38,34,44,0)'); c.fillStyle = g; c.fillRect(p[0] - w / 2, p[1] - l, w, l * 1.5); } // scorched by the lightning
      T.win(1.7, 32, 3, 9, { dark: 1 }); T.win(1.25, 60, 3, 9, { dark: 1 }); if (!bare) for (let i = 0; i < 9; i++) { const p = kp(x + (R() - .3) * 96, y, z + 34 + R() * 42), w = 2 + R() * 1.4; c.lineWidth = q.pen * 1.2; c.strokeStyle = INK(.9); c.beginPath(); c.moveTo(p[0] - w, p[1] - 1); c.quadraticCurveTo(p[0] - w * .4, p[1] - 1.8, p[0], p[1]); c.quadraticCurveTo(p[0] + w * .4, p[1] - 1.8, p[0] + w, p[1] - 1); c.stroke(); } }, 0);
    tower({ x: FK[0], y: FK[1], r: FK[2], h: 72, cap: 'flat', mat: Q.old, lip: 3, ch: 7 }, (q, T) => { for (const [a, z] of [[.6, 20], [1.05, 40], [1.5, 22], [1.95, 44], [2.4, 26], [1.4, 56], [.75, 54], [2.2, 58]]) T.win(a, z, 3, 8, { dark: 1 }); for (let i = 0; i < 9; i++) { const a = .16 + i * .3525, p = kp(FK[0] + Math.cos(a) * (FK[2] + 1.5), FK[1] + Math.sin(a) * (FK[2] + 1.5), 66), d = Math.cos(a) < 0 ? -1 : 1, z = .82; c.save(); c.translate(p[0], p[1]); c.scale(d * z, z); c.beginPath(); c.moveTo(-1.6, 2.4); c.quadraticCurveTo(-2.4, -2.6, .6, -3.8); c.lineTo(-.4, -7.4); c.quadraticCurveTo(2.8, -6.6, 3.4, -3.8); c.quadraticCurveTo(5.6, -4.8, 7.2, -3); c.lineTo(8.6, -1.4); c.lineTo(6.6, -1); c.quadraticCurveTo(5.4, .6, 3.6, .4); c.lineTo(4.2, 2.8); c.lineTo(2.2, 1.4); c.lineTo(1.4, 3.2); c.closePath(); c.fillStyle = kramp(Q.old, .22 + .2 * (d < 0)); c.fill(); c.lineWidth = q.pen * .75 / z; c.strokeStyle = INK(.9); c.stroke(); c.restore(); }
      const R = rng(4); c.strokeStyle = Q.leafD; for (let i = 0; i < 26; i++) { const a = 1.9 + R() * .8, z = R() * 34, p = kp(FK[0] + Math.cos(a) * FK[2], FK[1] + Math.sin(a) * FK[2], z); c.globalAlpha = .55; c.fillStyle = i & 1 ? Q.leafD : Q.leafL; c.beginPath(); c.ellipse(p[0], p[1], 2.4, 1.8, 0, 0, 6.3); c.fill(); } c.globalAlpha = 1; }, FK[2] * .5);
    // the crypt door, ironwood, lying at a slant
    { const x = 300, y = -148; add(x, y, 16, 14, q => { q.hall({ x, y, w: 24, d: 20, h: 6, roof: 'flat', cren: 0, mat: Q.old }); const P = [kp(x - 9, y + 11, 0), kp(x + 9, y + 11, 0), kp(x + 9, y - 4, 13), kp(x - 9, y - 4, 13)]; q.wash(P, Q.wood, .1, 0, .5); ink(P, 1.1, .95, true); for (const t of [.33, .66]) ink([[mix(P[0][0], P[1][0], t), P[0][1]], [mix(P[3][0], P[2][0], t), P[3][1]]], .8, .8); ink([[P[0][0], mix(P[0][1], P[3][1], .3)], [P[1][0], mix(P[0][1], P[3][1], .3)]], 1.4, .8); }, [[[[x - 12, y - 10], [x + 12, y - 10], [x + 12, y + 10], [x - 12, y + 10]], 9]]); }
    { const r = rng(17); for (let i = 0; i < 44; i++) { const x = 326 + (i % 6) * 12 + r() * 7 + (i / 6 & 1) * 5, y = -186 + ((i / 6) | 0) * 13.5 + r() * 6; if (x > 404 - Math.max(0, y + 130) * .3 || y > -92 || near(x, y, FK, 60)) continue; add(x, y, 4, 9, q => { const p = kp(x, y), t = (r() - .5) * .3; c.save(); c.translate(p[0], p[1]); c.rotate(((x * 7) % 5 - 2) * .06); c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(-2.4, -5); c.quadraticCurveTo(0, -8.6, 2.4, -5); c.lineTo(2.4, 0); c.closePath(); c.fillStyle = kramp(Q.old, .8); c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = INK(.8); c.stroke(); c.restore(); }, [[[[x - 2, y - 1], [x + 2, y - 1], [x + 2, y + 1], [x - 2, y + 1]], 7]]); } }
    // archery butts in the old inner ward
    for (const [x, y] of [[198, -166], [212, -162], [226, -159]]) add(x, y, 6, 10, q => { const p = kp(x, y); ink([[p[0] - 2, p[1]], [p[0], p[1] - 5]], .9, .8); ink([[p[0] + 2, p[1]], [p[0], p[1] - 5]], .9, .8); for (const [R, col] of [[2.9, kramp(Q.thatch, .8)], [1.7, Q.red], [.7, Q.white]]) { c.beginPath(); c.arc(p[0], p[1] - 4.8, R, 0, 6.3); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(p[0], p[1] - 4.8, 2.9, 0, 6.3); c.lineWidth = q.pen * .8; c.strokeStyle = INK(.85); c.stroke(); }, null);

    // --- towers of the yard
    hall({ x: BELL[0], y: BELL[1], rot: 11, w: 31, d: 31, h: 98, roof: 'pyr', rh: 32 }, (q, F) => { for (const f of [F.s, F.e || F.w]) { q.wins(f, 3, 1, 22, 20, 2.6, 8); if (f && f !== F.s) q.win(f, .5, 78, 7, 13, { arch: 1, col: '#2a2830', bars: 0, dark: 1 }); if (f && f === F.s) { q.win(f, .5, 78, 11, 13, { arch: 1, col: '#2a2830', bars: 0, dark: 1 }); const p = f.at(.5, 83); c.fillStyle = '#c29a45'; c.beginPath(); c.moveTo(p[0] - 3.4, p[1] + 2.6); c.quadraticCurveTo(p[0] - 2.4, p[1] - 5, p[0], p[1] - 5); c.quadraticCurveTo(p[0] + 2.4, p[1] - 5, p[0] + 3.4, p[1] + 2.6); c.closePath(); c.fill(); c.lineWidth = q.pen * .7; c.strokeStyle = INK(.9); c.stroke(); } } });
    tower({ x: LUW[0], y: LUW[1], r: 17, h: 82, ch: 34 }, (q, T) => { T.win(1.2, 24); T.win(1.9, 40); const [x, y] = LUW, P = K.ell(x, y, 50, 21, .35, 2.3), P2 = K.ell(x, y, 57, 21, .35, 2.3); K.area([...P, ...P2.slice().reverse()]); c.fillStyle = kramp(Q.wood, .7); c.fill(); ink(P, 1, .9); ink(P2, 1, .9); for (let i = 1; i < P.length; i += 3) ink([P[i], P2[i]], .7, .8); T.win(1.35, 58, 5, 12); for (const a of [.7, 1.2, 1.7, 2.2]) T.win(a, 75, 3.4, 4, { dark: 1 }); if (!bare) for (const [dx, dz] of [[30, 112], [40, 104], [-26, 118], [22, 124]]) { const p = kp(x + dx, y, dz); c.lineWidth = q.pen * 1.3; c.strokeStyle = INK(.95); c.beginPath(); c.moveTo(p[0] - 3, p[1] - 1); c.quadraticCurveTo(p[0] - 1, p[1] - 2, p[0], p[1]); c.quadraticCurveTo(p[0] + 1, p[1] - 2, p[0] + 3, p[1] - 1); c.stroke(); } });
    // the library: no door below, only the stair winding up the outside
    tower({ x: LIB[0], y: LIB[1], r: 21, h: 84, ch: 34 }, (q, T) => { const [x, y] = LIB, N = 58; let A = [], B = []; for (let i = 0; i <= N; i++) { const t = i / N, a = -.4 + t * 8.6, z = 3 + t * 50; if (Math.sin(a) < -.05) { if (A.length > 1) flight(A, B); A = []; B = []; continue; } A.push(kp(x + Math.cos(a) * 25, y + Math.sin(a) * 25, z)); B.push(kp(x + Math.cos(a) * 21, y + Math.sin(a) * 21, z)); } if (A.length > 1) flight(A, B); function flight(P, R) { K.area([...P, ...P.slice().reverse().map(p => [p[0], p[1] + 3.6])]); c.fillStyle = kramp(Q.stone, .35); c.fill(); K.area([...P, ...R.slice().reverse()]); c.fillStyle = kramp(Q.snow, .8); c.fill(); ink(P, .9, .9); ink(P.map(p => [p[0], p[1] + 3.6]), .8, .8); for (let i = 1; i < P.length; i++) ink([P[i], R[i]], .6, .6); }
      for (const a of [.7, 1.25, 1.8, 2.35]) T.win(a, 64, 3.6, 11); });
    hall({ x: -84, y: 38, rot: -14, w: 74, d: 34, h: 38, rh: 25 }, (q, F) => { q.wins(F.s, 2, 6, 8, 15, 3, 8); q.wins(F.w || F.e, 2, 2, 8, 15, 3, 8); }); // guest house
    // sept with seven walls
    { const x = 296, y = 152, r = 19; add(x, y, 26, 66, q => { const P = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .35; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 0; i < 7; i++) { const f = q.face(P[(i + 1) % 7], P[i], 0, 24, Q.stone); if (f) { q.win(f, .5, 8, 3.4, 10, { arch: 1 }); ink([f.P[0], f.P[3], f.P[2], f.P[1]], .9, .8); } } const E = P.map(p => [mix(x, p[0], 1.14), mix(y, p[1], 1.14), 23]), O = E.map((e, i) => [e, E[(i + 1) % 7]]).sort((a, b) => a[0][1] + a[1][1] - b[0][1] - b[1][1]); for (const [a, b] of O) q.slope(b, a, [x, y, 54], [x, y, 54], { lines: 0, snow: .7 }); const p = kp(x, y, 54); c.fillStyle = Q.lamp || '#c9a24a'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - 1.57, R = i & 1 ? 1.6 : 4; c.lineTo(p[0] + Math.cos(a) * R, p[1] - 4 + Math.sin(a) * R); } c.closePath(); c.fill(); c.lineWidth = q.pen * .7; c.strokeStyle = INK(.85); c.stroke(); }, [[circ(x, y, r), 34]], { dy: 12 }); }
    // glass gardens
    for (const [i, y] of [[0, 14], [1, 40], [2, 66]]) hall({ x: 352 - i * 4, y, rot: -4, w: 104, d: 25, h: 9, rh: 13, mat: Q.old, over: .6, roofing: { mat: i & 1 ? Q.glass2 : Q.glass, snow: 0, lines: 0 } }, q => { const g = (u, v, z) => { const a = -4 * Math.PI / 180; return kp(352 - i * 4 + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), z); }, R = rng(i + 3); for (let j = 0; j < 13; j++) { const u0 = -51 + j * 102 / 13, u1 = u0 + 102 / 13; if (R() < .55) { K.area([g(u0, 12.6, 9), g(u1, 12.6, 9), g(u1, 0, 22), g(u0, 0, 22)]); c.fillStyle = kramp([Q.glass, Q.glass2][R() * 2 | 0], .4 + .6 * R()); c.globalAlpha = .75; c.fill(); c.globalAlpha = 1; } ink([g(u0, 12.6, 9), g(u0, 0, 22)], .75, .75); } ink([g(-51, 6.3, 15.4), g(51, 6.3, 15.4)], .7, .65); if (R() < .9) for (let j = 0; j < 3; j++) { const p = g(-40 + R() * 80, 2, 24); q.puff(p[0], p[1] - 3, 9, .2); } });

    // --- the working side, by the Hunter's Gate
    tower({ x: KIT[0], y: KIT[1], r: 30, h: 26, ch: 34, eave: 1.14 }, (q, T) => { for (const a of [.6, 1.1, 2.05, 2.5]) T.win(a, 9, 3.4, 8); const p = kp(KIT[0], KIT[1], 58); c.fillStyle = kramp(Q.old, .5); c.fillRect(p[0] - 6, p[1] - 12, 12, 16); c.lineWidth = q.pen; c.strokeStyle = INK(.9); c.strokeRect(p[0] - 6, p[1] - 12, 12, 16); for (let i = 0; i < 6; i++) q.puff(p[0] + i * 6, p[1] - 18 - i * 8, 7 + i * 3, .34 - i * .045); const d = kp(KIT[0] + 2, KIT[1] + 30, 0); c.fillStyle = '#2c2a30'; c.beginPath(); c.moveTo(d[0] - 5, d[1]); c.lineTo(d[0] - 5, d[1] - 8); c.quadraticCurveTo(d[0], d[1] - 13, d[0] + 5, d[1] - 8); c.lineTo(d[0] + 5, d[1]); c.closePath(); c.fill(); c.lineWidth = q.pen; c.stroke(); });
    hall({ x: -338, y: 98, rot: 6, w: 84, d: 22, h: 15, rh: 12, mat: Q.wood }, (q, F) => { for (let i = 0; i < 6; i++) q.door(F.s, (i + .5) / 6, 6, 8); }); // kennels
    hall({ x: -372, y: 186, rot: 66, w: 126, d: 34, h: 19, rh: 22, mat: Q.wood, over: 4, roofing: { mat: Q.thatch, snow: .3 } }, (q, F) => { const f = F.s || F.n; for (let i = 0; i < 6; i++) q.door(F.n || f, (i + .5) / 6, 8, 11); }); // stables, thatched, inside the west wall
    for (const o of [{ x: -296, y: 236, rot: 34, w: 62, d: 25, h: 18, rh: 15 }, { x: -212, y: 266, rot: 12, w: 58, d: 24, h: 17, rh: 14, mat: Q.wood }, { x: -96, y: 288, rot: 6, w: 70, d: 24, h: 18, rh: 14 }, { x: 130, y: 296, rot: -4, w: 74, d: 25, h: 18, rh: 15 }, { x: 222, y: 270, rot: -20, w: 60, d: 24, h: 17, rh: 14, mat: Q.wood }, { x: 368, y: 176, rot: -52, w: 70, d: 24, h: 18, rh: 14 }, { x: 98, y: -262, rot: -7, w: 74, d: 24, h: 17, rh: 14 }, { x: -58, y: -262, rot: 5, w: 44, d: 22, h: 17, rh: 13 }, { x: 402, y: -178, rot: 78, w: 54, d: 20, h: 16, rh: 12 }, { x: -404, y: -8, rot: 84, w: 60, d: 20, h: 16, rh: 12, mat: Q.wood }, { x: 24, y: -112, rot: 3, w: 46, d: 22, h: 18, rh: 13 }]) hall(o, (q, F) => { q.wins(F.s, 1, Math.round(o.w / 14), 7, 0, 2.6, 5); q.door(F.s, .62, 6, 10); });
    // low walls that cut the castle into wards, each with an arch
    for (const [P, gates] of [[[[186, -78], [246, -70], [322, -66], [398, -78]], [1.42]], [[[-190, 70], [-188, 106]], []], [[[-184, 134], [-178, 200], [-168, 300]], []], [[[208, 176], [236, 214], [262, 290]], [.5]], [[[104, -190], [128, -228], [150, -262]], [.5]]]) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26)); for (let j = 0; j < n; j++) { const u = [mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)], v = [mix(a[0], b[0], (j + 1) / n), mix(a[1], b[1], (j + 1) / n)], my = Math.max(u[1], v[1]), g = gates.some(t => t >= i - 1 + j / n && t < i - 1 + (j + 1) / n), h = g ? 27 : 20; L.push({ x: u[0], y: my + 1, bb: [Math.min(u[0], v[0]) - 6, Math.min(u[1], v[1]) * KV - 34, Math.max(u[0], v[0]) + 20, my * KV + 6], sh: [[[u, v, [v[0], v[1] + 5], [u[0], u[1] + 5]], h]], seed: i * 31 + j * 7 + (u[0] | 0), draw: q => { const f = q.face(v, u, 0, h, Q.stone, { edge: 0 }) || q.face(u, v, 0, h, Q.stone, { edge: 0 }), l = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = (v[1] - u[1]) / l * 6, ny = -(v[0] - u[0]) / l * 6, T = [u, v, [v[0] + nx, v[1] + ny], [u[0] + nx, u[1] + ny]].map(p => kp(p[0], p[1], h)); q.wash(T, Q.snow, .8, 0, .2); if (f) { ink([f.P[0], f.P[1]], .85, .8); ink([f.P[3], f.P[2]], .8, .7); if (g) { q.door(f, .5, 12, 16, { col: '#3a3640' }); ink([f.P[0], f.P[3]], .9, .8); ink([f.P[1], f.P[2]], .9, .8); } } else { ink([T[0], T[1]], .85, .8); } ink([T[2], T[3]], .7, .6); if (g) q.battle([u, v], h, 4, 6, Q.stone); } }); } }

    // --- people and small things
    { const x = 6, y = 158; add(x, y, 8, 18, q => { const p = kp(x, y); c.beginPath(); c.ellipse(p[0], p[1] - 3, 6.4, 4.4, 0, 0, 6.3); c.fillStyle = kramp(Q.stone, .8); c.fill(); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.stroke(); c.beginPath(); c.ellipse(p[0], p[1] - 3.4, 4, 2.6, 0, 0, 6.3); c.fillStyle = '#24303a'; c.fill(); ink([[p[0] - 6, p[1] - 2], [p[0] - 6, p[1] - 14], [p[0] + 6, p[1] - 14], [p[0] + 6, p[1] - 2]], 1.2, .9); ink([[p[0], p[1] - 14], [p[0], p[1] - 6]], .7, .8); }, [[circ(x, y, 6), 8]]); }
    const man = (x, y, col, arm) => add(x, y, 4, 10, q => { const p = kp(x, y); c.beginPath(); c.moveTo(p[0] - 1.9, p[1]); c.lineTo(p[0] - 1.2, p[1] - 5.4); c.lineTo(p[0] + 1.2, p[1] - 5.4); c.lineTo(p[0] + 1.9, p[1]); c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(p[0], p[1] - 6.8, 1.35, 0, 6.3); c.fillStyle = '#d9b99a'; c.fill(); c.lineWidth = q.pen * .6; c.strokeStyle = INK(.8); c.stroke(); if (arm) ink([[p[0] + arm * 1, p[1] - 4.6], [p[0] + arm * 5, p[1] - 7.4]], .9, .9); }, [[[[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]], 6]]);
    if (!bare) { for (const [x, y, a, b] of [[-66, 172, '#4b5a72', 1], [-54, 174, '#7d3a30', -1], [-20, 214, '#5b5346', 0], [-13, 219, '#6d6a5a', 0], [40, 236, '#54483c', 0], [60, 246, '#3e4a54', 0], [-140, 134, '#5b5346', 0], [-180, 126, '#7a6a4a', 0], [170, -140, '#4b5a72', 1], [100, 214, '#54483c', 0], [250, 184, '#7d3a30', 0], [20, 414, '#54483c', 0], [40, 500, '#3e4a54', 0], [46, 512, '#6d6a5a', 0]]) man(x, y, a, b);
      // two horses at the stable door, a wagon coming up to the gate, a direwolf under the trees
      const beast = (x, y, col, s, wolf) => add(x, y, 9, 10, q => { const p = kp(x, y); c.save(); c.translate(p[0], p[1]); c.scale(s, Math.abs(s)); c.beginPath(); c.moveTo(-6, -5.4); c.quadraticCurveTo(0, -7, 4.6, -5.8); if (wolf) { c.lineTo(8, -7.6); c.lineTo(8.6, -8.8); c.lineTo(9.4, -7.4); c.lineTo(11.6, -6.2); c.lineTo(8, -4.8); } else { c.lineTo(7.6, -10.4); c.lineTo(8.6, -11.4); c.lineTo(11.4, -8.6); c.lineTo(10.4, -7.6); c.lineTo(8.4, -8.4); c.lineTo(6.4, -4); } c.lineTo(5.6, -2.8); c.lineTo(5.6, 0); c.lineTo(4.4, 0); c.lineTo(4, -2.8); c.lineTo(-3.6, -2.8); c.lineTo(-4, 0); c.lineTo(-5.2, 0); c.lineTo(-5.6, -3); c.lineTo(wolf ? -9.4 : -7.4, wolf ? -3.6 : -1.4); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = q.pen * .8 / Math.abs(s); c.strokeStyle = INK(.85); c.stroke(); c.restore(); }, null);
      beast(-318, 176, '#7b5b47', 1); beast(-316, 196, '#5d4a40', 1); beast(-222, -86, '#8b8f96', .9, 1); beast(330, 594, '#6b5140', -1); beast(28, 236, '#4d4440', 1); { const x = 352, y = 598; add(x, y, 12, 12, q => { q.hall({ x, y, w: 18, d: 10, h: 5, z: 3, roof: 'flat', cren: 0, mat: Q.wood }); for (const e of [-6, 6]) { const p = kp(x + e, y + 6, 2.6); c.beginPath(); c.arc(p[0], p[1], 2.8, 0, 6.3); c.lineWidth = q.pen * 1.2; c.strokeStyle = INK(.9); c.stroke(); } }, null); } }

    // --- outside: the winter town, the wood
    if (!bare) { const cot = (o, smoke, big) => hall(o, (q, F) => { q.door(F.s || F.n, .5, 5, 8); q.win(F.s, .2, 5, 2.6, 3.4); q.win(F.s, .8, 5, 2.6, 3.4); const p = kp(o.x + 4, o.y - 2, o.h + o.rh - 1); c.fillStyle = kramp(Q.old, .5); c.fillRect(p[0] - 1.8, p[1] - 5, 3.6, 6); c.lineWidth = q.pen * .8; c.strokeStyle = INK(.85); c.strokeRect(p[0] - 1.8, p[1] - 5, 3.6, 6); if (smoke) for (let i = 0; i < 6; i++) { const g = c.createRadialGradient(p[0] + i * 4, p[1] - 8 - i * 6, 0, p[0] + i * 4, p[1] - 8 - i * 6, 3.4 + i * 2); g.addColorStop(0, `rgba(120,122,138,${.34 - i * .045})`); g.addColorStop(1, 'rgba(120,122,138,0)'); c.fillStyle = g; c.fillRect(p[0] + i * 4 - 18, p[1] - 26 - i * 6, 36, 36); } });
      for (const [x, y, rot, w, d, lived] of TOWN) { let a = rot % 180; cot({ x, y, rot: a, w, d, h: 9.5, rh: 9, mat: (x * 7 + y) % 3 < 1.6 ? Q.wood : Q.old, over: 1.8 }, lived); }
      cot({ x: 112, y: 546, rot: 6, w: 44, d: 24, h: 17, rh: 14, mat: Q.old }, 1); // the Smoking Log
      for (const [x, y] of [[-14, 574], [-20, 606], [8, 628], [44, 632], [66, 612]]) hall({ x, y, rot: (x * 3) % 20, w: 14, d: 9, h: 7, rh: 3.5, mat: Q.wood, courses: 0, roofing: { mat: x & 2 ? Q.thatch : Q.wood, snow: .4, lines: 0 } });
      { const x = 26, y = 596; add(x, y, 6, 12, q => { const p = kp(x, y); c.beginPath(); c.ellipse(p[0], p[1] - 2, 5, 3.4, 0, 0, 6.3); c.fillStyle = kramp(Q.stone, .8); c.fill(); c.lineWidth = q.pen; c.strokeStyle = INK(.85); c.stroke(); c.beginPath(); c.ellipse(p[0], p[1] - 2.2, 3, 1.9, 0, 0, 6.3); c.fillStyle = '#24303a'; c.fill(); }, null); }
      for (const [x, y, a, b] of [...FOREST, ...FAR]) { const h = 25 + b * 17; L.push({ x, y, bb: [x - 14, y * KV - h - 4, x + 14, y * KV + 4], sh: null, draw: q => a < .88 ? q.fir(x, y, h) : q.oak(x, y, h * .8) }); } }
    return L; }
  // a roofed bridge on props, between two buildings
  function bridge(L, K, a, b, z, h, w) { const { c, Q, ink } = K, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), rot = Math.atan2(dy, dx) * 57.2958, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, nx = -dy / l * w / 2, ny = dx / l * w / 2; L.push({ x, y: Math.max(a[1], b[1]) + 6, bb: [Math.min(a[0], b[0]) - 14, Math.min(a[1], b[1]) * KV - (z + h + 20) * KH, Math.max(a[0], b[0]) + 14, Math.max(a[1], b[1]) * KV + 8], sh: [[[[a[0] + nx + (z * KSX), a[1] + ny + z * KSY], [b[0] + nx + z * KSX, b[1] + ny + z * KSY], [b[0] - nx + z * KSX, b[1] - ny + z * KSY], [a[0] - nx + z * KSX, a[1] - ny + z * KSY]], h]], draw: q => { for (const t of [.12, .88]) { const p = [mix(a[0], b[0], t) + nx, mix(a[1], b[1], t) + ny], u = kp(p[0], p[1], z), v = kp(p[0], p[1], t === .5 ? 0 : z - 13); ink([u, t === .5 ? v : [v[0] + (t < .5 ? -5 : 5), v[1]]], 1.7, .85); } q.hall({ x, y, rot, w: l + 4, d: w, h, z, rh: 7, mat: Q.wood, over: 1.4, roofing: { lines: 0 } }); const f = [kp(mix(a[0], b[0], .5) + nx, mix(a[1], b[1], .5) + ny, z + 5)]; c.fillStyle = Q.lamp || Q.win; c.fillRect(f[0][0] - 4, f[0][1] - 4.4, 8, 4.8); c.lineWidth = q.pen; c.strokeStyle = K.INK(.9); c.strokeRect(f[0][0] - 4, f[0][1] - 4.4, 8, 4.8); } }); }
  function over(K) { for (const [x, y, R] of YPOOLS) if (R) K.steam(x, y, 2, .9, 5, .3); for (const p of POOLS) K.steam(p[0], p[1], 2, 1.1, 6, .34); K.steam(LIB[0] + 24, LIB[1] + 10, 0, .8, 4, .2); }
  return { soft, ground, list, over, clip: grow(OUT, 22), fade: [-880, -640, 880, 640] };
})();
// ---------- the cave of the three-eyed crow: the hill and what lies under it ----------
// Drawn like a plate in an old atlas: the hill seen from the south and above, with its lower half cut open to show the ways inside.
// A cut-open hill has no plan, so positions here are on the sheet itself: x runs right, y down. onSheet turns one into the kit's own ground point.
// What the books and the show fix is listed in research/Cave-and-Wall-crossings; the layout of the ways is a guess and the notes say so.
const onSheet = (x, y) => [x, y / KV, 0];
const CAVE = (() => {
  const bend = (P, n = 6) => { const o = [], L = P.length, g = i => P[clamp(i, 0, L - 1)]; for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } o.push(P[L - 1]); return o; };
  const along = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return mix(P[i - 1][1], P[i][1], clamp((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1), 0, 1)); return P[P.length - 1][1]; };
  const CREST = bend([[-760, -40], [-600, -62], [-470, -118], [-340, -176], [-200, -212], [-60, -226], [90, -228], [220, -212], [350, -168], [470, -96], [580, -20], [760, 60]]), CUT = bend([[-760, 92], [-600, 74], [-480, 40], [-360, 28], [-240, 36], [-110, 18], [20, 30], [150, 14], [270, 26], [380, 22], [460, 62], [530, 112], [620, 142], [760, 160]]);
  const FOOT = [30, -150], MOUTH = [100, -52], THRONE = [212, 380], SEAT = [136, 382], SINK = [452, -318], LEDGE = [-452, -40], DOOR = [474, 164];
  const turn = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? P.reverse() : P; };
  const round = (P, n = 2) => { for (let j = 0; j < n; j++) { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; o.push([mix(a[0], b[0], .25), mix(a[1], b[1], .25)], [mix(a[0], b[0], .75), mix(a[1], b[1], .75)]); } P = o; } return P; };
  const within = (P, x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
  // a way through the rock, and a hollow in it, both with uneven sides
  const tube = (P, w, seed = 1, w1 = w) => { const S = bend(P, 7), r = rng(seed * 31 + 5), a = [], b = [], n = S.length; for (let i = 0; i < n; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, h = mix(w, w1, i / (n - 1)) / 2, u = h + Math.min(3.4, h * .5) * (r() * 1.7 - .7), v = h + Math.min(3.4, h * .5) * (r() * 1.7 - .7); a.push([S[i][0] + nx * u, S[i][1] + ny * u]); b.push([S[i][0] - nx * v, S[i][1] - ny * v]); } return turn(round([...a, ...b.reverse()])); };
  const hollow = (x, y, rx, ry, seed = 1, floor = .7) => { const r = rng(seed * 53 + 7), P = [], f = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832, s = Math.sin(a), w = 1 + .07 * Math.sin(a * 3 + f[0]) + .05 * Math.sin(a * 5 + f[1]) + .03 * Math.sin(a * 9 + f[2]); P.push([x + Math.cos(a) * rx * w, y + (s > 0 ? Math.pow(s, .45) * floor : s) * ry * (s > 0 ? 1 + .03 * Math.sin(a * 11) : w + .05 * r())]); } return turn(round(P)); };
  const HALL = [-270, 112, 128, 58], BATS = [-470, 268, 78, 48], SING = [312, 116, 96, 50], GREAT = [92, 306, 214, 84], SLEEP = [-22, 192, 38, 21];
  const VOIDS = [
    tube([[MOUTH[0] + 8, -8], [100, 30], [66, 52], [20, 60], [-34, 60], [-90, 80], [-160, 104]], 19, 1), hollow(...HALL, 2, .8),
    tube([[20, 60], [36, 84], [24, 108], [32, 126]], 10, 3, 5), tube([[-34, 60], [-48, 42], [-74, 38]], 9, 4, 5), tube([[66, 52], [120, 56], [176, 72], [232, 100]], 13, 5), tube([[-90, 82], [-82, 122], [-94, 160], [-88, 198]], 9, 6, 6), tube([[120, 56], [150, 40], [186, 42]], 8, 7, 4), tube([[-380, 106], [-430, 98], [-470, 112], [-520, 104]], 11, 8, 6),
    tube([[-330, 148], [-388, 170], [-412, 200], [-360, 226], [-270, 232], [-190, 226], [-126, 240]], 22, 9), hollow(...BATS, 10, .8), tube([[-404, 208], [-430, 232], [-450, 246]], 17, 11),
    tube([[-126, 240], [-106, 262], [-84, 296]], 21, 12), hollow(...SLEEP, 13, .8), tube([[-124, 238], [-88, 216], [-46, 200]], 10, 14), hollow(...GREAT, 15, .92), hollow(...SING, 16, .82), tube([[312, 150], [300, 190], [262, 226], [230, 246]], 15, 17),
    tube([[280, 344], [344, 336], [398, 300], [424, 246], [446, 194], [486, 156], [540, 122]], 18, 18), tube([[398, 300], [440, 300], [470, 322]], 9, 19, 4),
    turn([[-30, 362], [72, 362], [62, 392], [68, 418], [100, 450], [-66, 456], [-34, 420], [-20, 392]]), tube([[-262, 476], [-150, 464], [-60, 452], [20, 446], [140, 452], [280, 450], [400, 460], [520, 478], [740, 506]], 14, 21, 84),
  ];
  const lid = (P, x) => { let y = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][0] > x) !== (P[j][0] > x)) y = Math.min(y, P[i][1] + (P[j][1] - P[i][1]) * (x - P[i][0]) / (P[j][0] - P[i][0])); return y; }, HALLV = VOIDS[1], GREATV = VOIDS[14], CHASM = VOIDS[VOIDS.length - 2]; // the roof of a hollow above x
  // the edge of the dark, without the places where one way opens into another
  const later = f => { let v; return () => v || (v = f()); }; // worked out the first time the hill is painted, not when the page loads
  const RIM = later(() => { const RIM = []; VOIDS.forEach((P, i) => { let run = null; for (let j = 0; j <= P.length; j++) { const p = P[j % P.length], hid = VOIDS.some((q, k) => k !== i && within(q, p[0], p[1])); if (hid) run = null; else { if (!run) RIM.push(run = []); run.push(p); } } }); return RIM; });
  const spread = (seed, n, x0, x1, y0, y1, d, ok) => { const r = rng(seed), o = []; for (let i = 0; i < n; i++) { const x = mix(x0, x1, r()), y = mix(y0, y1, r()); if (!ok(x, y)) continue; let c = true; for (const p of o) if (Math.abs(p[0] - x) < d && Math.hypot(p[0] - x, (p[1] - y) * 1.5) < d) { c = false; break; } if (c) o.push([x, y, r(), r()]); } return o; };
  const off = (x, y, p, d, k = 1.5) => Math.hypot(x - p[0], (y - p[1]) * k) > d;
  const BACK = later(() => spread(61, 5200, -700, 700, -560, 60, 13.5, (x, y) => y < along(CREST, x) - 2 && off(x, y, SINK, 78) && !(x < -330 && y < -330 + (x + 330) * -.12) && !(Math.abs(y + 392 - 26 * Math.sin(x * .011)) < 15 && x > -300) && !(Math.abs(x - 330 + (y + 300) * .5) < 14 && y > -400)));
  const SLOPE = later(() => spread(67, 900, -700, 700, -190, 130, 25, (x, y) => { const c = along(CUT, x); return y > along(CREST, x) + 8 && y < c - 9 && (x < -350 - (y + 60) * .3 || x > 385) && !(x < -366 && y > -66 && y < 34) && off(x, y, [-322, 4], 24) && off(x, y, [540, 112], 44); }));
  const GROVE = [[-300, -146, 92, 3], [-392, -112, 74, 5], [-236, -178, 78, 9], [290, -156, 98, 4], [366, -112, 82, 7], [252, -84, 66, 8], [212, -190, 70, 12]], STONES = [[-176, -104, 54, 21, -.07], [-108, -74, 42, 19, .1], [172, -92, 50, 20, .06], [-226, -66, 36, 18, -.12]];

  // tapering lines: limbs and roots
  const taper = (P, w0, w1, n = 9) => { const S = bend(P, n), a = [], b = [], sh = [], m = S.length - 1; let c = []; for (let i = 0; i <= m; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(m, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = i / m, w = mix(w0, w1, Math.pow(t, .8)) * (1 + .07 * Math.sin(i * .9 + P[0][0])) * (w1 < 3 ? 1 - .75 * sstep(.86, 1, t) : 1), h = w / 2, ux = -(q[1] - p[1]) / l, uy = (q[0] - p[0]) / l, s = ux * .62 + uy * .78 > 0 ? 1 : -1; a.push([S[i][0] + ux * h, S[i][1] + uy * h]); b.push([S[i][0] - ux * h, S[i][1] - uy * h]); sh.push([S[i][0] + ux * h * s, S[i][1] + uy * h * s]); c.push([S[i][0] + ux * h * s * .12, S[i][1] + uy * h * s * .12]); } return { a, b, S, body: [...a, ...b.slice().reverse()], shade: [...sh, ...c.reverse()], w0, w1 }; };
  const dusk = q => q.Q === SCOL.night ? 'rgba(44,54,80,.55)' : 'rgba(116,110,152,.36)';
  function root(q, P, w0, w1, o = {}) { const { c, Q } = q, T = taper(P, w0, w1); q.area(T.body); c.fillStyle = o.col || Q.white; c.fill(); q.area(T.shade); c.fillStyle = o.sh || dusk(q); c.fill(); grain(q, T); q.ink(T.a, o.w || .9, o.a || .85); q.ink(T.b, o.w || .9, o.a || .85); }
  function grain(q, T) { const { c } = q; if (q.k < 1.3 || T.w0 < 6) return; c.strokeStyle = q.INK(.3); c.lineWidth = q.pen * .5; const n = T.S.length; for (let j = 0; j < 4; j++) { const i0 = Math.floor(q.r() * n * .7), f = (q.r() - .5) * .62; c.beginPath(); for (let i = i0; i < Math.min(n, i0 + 7 + 8 * q.r()); i++) c.lineTo(T.S[i][0] + (T.a[i][0] - T.S[i][0]) * f * 2, T.S[i][1] + (T.a[i][1] - T.S[i][1]) * f * 2); c.stroke(); } }
  // several limbs that belong to one tree: outlined together, then filled, so they grow out of one another
  function grown(q, B) { const { c, Q } = q; c.lineJoin = 'round'; for (const T of B) { q.area(T.body); c.lineWidth = q.pen * 2.1; c.strokeStyle = q.INK(.9); c.stroke(); } for (const T of B) { q.area(T.body); c.fillStyle = Q.white; c.fill(); } for (const T of B) { q.area(T.shade); c.fillStyle = dusk(q); c.fill(); } for (const T of B) grain(q, T); }
  // leaves like bloodstained hands, in five points
  function leaves(q, L, per, R0, R1, col, a, dx, dy, f, k = 1) { const { c } = q; c.fillStyle = col; c.globalAlpha = a; for (const [x, y, lr] of L) for (let i = 0; i < per * lr * lr / 200; i++) { const t = q.r() * 6.283, d = Math.pow(q.r(), .55) * lr * f, cx = x + dx + Math.cos(t) * d * 1.12, cy = y + dy + Math.sin(t) * d * .82, R = mix(R0, R1, q.r()) * k; c.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * 6.283 + t, rr = j & 1 ? R * .46 : R; c.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr * .86); } c.closePath(); c.fill(); } c.globalAlpha = 1; }
  const tint = q => q.Q === SCOL.night ? ['#3a0f10', '#5e1715', '#94302a', '#b9483a', '#c86a55'] : ['#5b1013', '#7d1a18', '#b52d22', '#d5503c', '#e98462'];
  function face(q, x, y, s) { const { c } = q; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = q.INK(.3); c.lineWidth = .6; c.beginPath(); for (const d of [-1, 1]) { c.moveTo(1.6 * d, -11); c.quadraticCurveTo(9 * d, -16, 14 * d, -9); c.moveTo(3 * d, -2); c.quadraticCurveTo(9 * d, 1, 13.4 * d, -4); c.moveTo(4 * d, 7); c.quadraticCurveTo(9 * d, 8, 8 * d, 17); } c.stroke();
    c.fillStyle = '#4a1110'; c.beginPath(); c.moveTo(-11.6, -5); c.quadraticCurveTo(-8.4, -9.8, -2.8, -4.6); c.quadraticCurveTo(-6, -2, -11.6, -5); c.moveTo(11.4, -5.6); c.quadraticCurveTo(8, -9.8, 2.9, -4.8); c.quadraticCurveTo(6.4, -2.2, 11.4, -5.6); c.moveTo(-5.6, 13.4); c.quadraticCurveTo(-1, 7.4, 5.2, 12.6); c.quadraticCurveTo(3.4, 18.6, -.6, 18.4); c.quadraticCurveTo(-3.8, 17.6, -5.6, 13.4); c.fill();
    c.strokeStyle = '#7a1c17'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12.4, -7.8); c.quadraticCurveTo(-8, -12.6, -2, -7.4); c.quadraticCurveTo(-1.6, 0, -2.6, 4.6); c.moveTo(12.4, -8.4); c.quadraticCurveTo(7.8, -12.4, 2.4, -7.6); c.moveTo(-2.8, 5.4); c.quadraticCurveTo(.2, 7, 2.8, 5); c.stroke();
    c.strokeStyle = '#a62a20'; c.beginPath(); for (const [u, v, l, w] of [[-8.6, -3.6, 8], [-6, -3, 17], [-4.4, -3.2, 5], [7.8, -3.9, 13], [5.6, -3.2, 7], [-1.4, 18, 9], [1.6, 17.6, 5]]) { c.moveTo(u, v); c.quadraticCurveTo(u - .9, v + l * .5, u + .3, v + l); } c.lineWidth = .8; c.stroke(); c.restore(); }
  // a lesser weirwood of the grove
  function weirwood(q, x, y, h, seed) { const { c, Q } = q, T = tint(q), u = h / 100, S = seed & 1 ? -1 : 1, L = [[0, -84, 17], [-22, -72, 16], [21, -74, 16], [-34, -56, 11], [35, -58, 11], [0, -64, 15]].map(l => [x + l[0] * u * S, y + l[1] * u, l[2] * u]), k = Math.max(.8, u), P = p => p.map(v => [x + v[0] * u * S, y + v[1] * u]);
    leaves(q, L, 9, 4, 6, T[0], .95, 2 * u, 3 * u, .95, k); 
    grown(q, [...[[[0, -8], [-5, 0], [-12, 2], [-21, 1]], [[1, -8], [6, 0], [13, 2], [22, 4]], [[1, -6], [3, 7]]].map(p => taper(P(p), 7 * u, 1.4 * u)), taper(P([[0, 1], [-2.4, -18], [1, -44]]), 13 * u, 9.4 * u), ...[[[-1, -34], [-12, -52], [-32, -62]], [[2, -34], [13, -54], [31, -64]], [[0, -34], [-3, -58], [-6, -80]], [[1, -34], [8, -60], [16, -82]]].map(p => taper(P(p), 7.4 * u, 1.8 * u))]);
    leaves(q, L, 9, 3, 5, T[1], .95, 0, 0, .9, k); leaves(q, L, 8, 2.4, 4.4, T[2], .95, -1.6 * u, -2 * u, .8, k); leaves(q, L, 3, 2, 3.4, T[3], .9, -4 * u, -5 * u, .6, k); if (seed % 3) face(q, x - .6 * u * S, y - 21 * u, .42 * u); }
  // the great tree, in pieces, so a painting of one corner need not paint it all
  const CROWN = [[-150, -128, 36], [-112, -178, 46], [-58, -216, 48], [6, -232, 50], [70, -218, 48], [122, -180, 46], [158, -130, 36], [-78, -140, 38], [-10, -170, 44], [60, -156, 42], [106, -122, 28], [-120, -104, 24]], LIMBS = [[[[-9, -52], [-22, -96], [-62, -130], [-104, -140], [-150, -134]], 25, 3], [[[-5, -56], [-14, -116], [-48, -166], [-82, -190], [-108, -208]], 23, 3], [[[1, -56], [3, -120], [-14, -170], [-22, -204], [-10, -242]], 24, 3], [[[6, -56], [18, -110], [48, -156], [62, -196], [74, -236]], 23, 3], [[[9, -50], [28, -92], [72, -126], [112, -152], [152, -164]], 24, 3], [[[14, -58], [44, -88], [84, -98], [120, -104], [160, -118]], 14, 2.4], [[[-13, -58], [-40, -86], [-76, -94], [-106, -92], [-138, -102]], 13, 2.2]];
  const HOLD = [[[[-10, -34], [-26, -8], [-58, 4], [-102, 8], [-150, 6], [-200, 20]], 27, 2], [[[-9, -30], [-20, 2], [-48, 24], [-88, 40], [-112, 58], [-122, 84]], 24, 2], [[[-3, -26], [-6, 10], [-18, 38], [-36, 62], [-32, 98]], 21, 2], [[[4, -26], [12, 14], [30, 34], [44, 52], [42, 80]], 19, 2], [[[8, -30], [28, 4], [60, 20], [90, 30], [106, 58], [104, 90]], 22, 2], [[[10, -34], [30, -8], [70, 4], [116, 14], [152, 10], [190, 32]], 25, 2], [[[12, -30], [44, -12], [84, -12], [124, -20], [172, -10]], 15, 2]];
  function trunk(q, x, y, s) { const { c, Q } = q, P = (u, v) => [x + u * s, y + v * s], N = Q === SCOL.night, T = taper(move([[1, 2], [-1, -26], [0, -52], [4, -88]], x, y, s), 62 * s, 44 * s), B = [...HOLD.map(([R, a, b]) => taper(move(R, x, y, s), a * s, b * s)), T, ...LIMBS.map(([R, a, b]) => taper(move(R, x, y, s), a * s, b * s))];
    for (const R of B) { q.area(R.body); c.lineWidth = q.pen * 2.4; c.strokeStyle = q.INK(.92); c.stroke(); } for (const R of B) { q.area(R.body); c.fillStyle = Q.white; c.fill(); } B.forEach((R, i) => { if (R === T) return; q.area(R.shade); c.fillStyle = dusk(q); c.globalAlpha = i < 7 ? .9 : 1; c.fill(); }); c.globalAlpha = 1;
    // the trunk turns away from the light on its right side, and long folds run down it into the roots
    c.save(); c.beginPath(); for (const R of B) { turn(R.body.slice()).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); } c.clip(); const sh = N ? '40,50,78' : '112,106,152';
    for (const [R, w, a] of [[[[44, -150], [30, -112], [21, -70], [22, -30], [44, 2], [80, 16]], 26, .2], [[[30, -140], [22, -100], [23, -60], [26, -24], [34, 10]], 17, .22], [[[34, -130], [30, -84], [29, -44], [36, -8]], 13, .24], [[[4, -150], [10, -110], [12, -66], [9, -20], [16, 20]], 8, .16], [[[-34, -128], [-22, -88], [-22, -46], [-36, -6], [-70, 8]], 6, .2], [[[-10, -140], [-12, -84], [-9, -66]], 5, .14], [[[-16, -20], [-18, 0], [-32, 18]], 7, .16]]) { const F = bend(move(R, x, y, s), 8), n = F.length - 1, o = [[], []]; F.forEach((p, i) => { const h = w * s * Math.sin(Math.PI * i / n) / 2; o[0].push([p[0] - h, p[1]]); o[1].push([p[0] + h, p[1]]); }); q.area([...o[0], ...o[1].reverse()]); c.fillStyle = `rgba(${sh},${a})`; c.fill(); } c.restore();
    if (q.k > .7) { c.strokeStyle = q.INK(.36); c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = -30 + 60 * i / 25 + 3 * q.r(), v = -92 + 50 * q.r(), l = 16 + 30 * q.r(), mid = Math.abs(u) < 19; if (mid && v + l > -66) continue; c.lineWidth = q.pen * (.5 + .4 * q.r()); c.beginPath(); c.moveTo(...P(u * .86, v)); c.quadraticCurveTo(...P(u * .8, v + l * .5), ...P(u * 1.04, v + l)); c.stroke(); } for (let i = 0; i < 14; i++) { const u = -30 + 60 * i / 13, l = 10 + 14 * q.r(); c.lineWidth = q.pen * .6; c.beginPath(); c.moveTo(...P(u * .9, -18 + 6 * q.r())); c.quadraticCurveTo(...P(u * 1.05, -8), ...P(u * 1.5, -8 + l)); c.stroke(); } }
    B.forEach(R => R !== T && grain(q, R)); face(q, ...P(-1, -40), 1.36 * s); }
  const move = (P, x, y, s) => P.map(p => [x + p[0] * s, y + p[1] * s]);
  function greatTree(add, x, y, s, y0) { const C = CROWN.map(l => [x + l[0] * s, y + l[1] * s, l[2] * s]), bb = l => [l[0] - l[2] * 1.35 - 8, l[1] - l[2] * 1.2 - 8, l[0] + l[2] * 1.35 + 8, l[1] + l[2] * 1.2 + 8], one = (dy, l, f, i) => add(y0 + dy, bb(l), f, 900 + i);
    C.forEach((l, i) => one(.1, l, q => { const T = tint(q); leaves(q, [l], 12, 5, 8, T[0], .96, 4, 6, 1, s); }, i));
    LIMBS.forEach(([P, a, b], i) => { const L = move(P, x, y, s); add(y0 + .3, box(L, 24), q => { const S = bend(L, 6), n = S.length; for (let j = 0; j < 4; j++) { const p = S[Math.floor(n * (.42 + j * .14))], d = (j & 1 ? 1 : -1) * 13 * s, e = S[Math.min(n - 1, Math.floor(n * (.42 + j * .14)) + 3)]; root(q, [p, [mix(p[0], e[0], .8) + d * .5, p[1] - 9 * s], [e[0] + d, e[1] - 17 * s]], 4.6 * s, 1.2 * s); } }, 940 + i); });
    add(y0 + .2, [x - 215 * s, y - 250 * s, x + 200 * s, y + 104 * s], q => trunk(q, x, y, s), 950);
    C.forEach((l, i) => one(.5, l, q => { const T = tint(q); leaves(q, [l], 9, 4, 6.6, T[1], .95, 1, 1, .98, s); leaves(q, [l], 11, 3, 5.6, T[2], .95, -2, -3, .9, s); }, 20 + i)); C.forEach((l, i) => one(.6, l, q => { const T = tint(q); leaves(q, [l], 5, 2.6, 4.8, T[3], .92, -l[2] * .16, -l[2] * .2, .72, s); leaves(q, [l], 2, 2, 3.6, T[4], .85, -l[2] * .3, -l[2] * .32, .5, s); }, 40 + i)); }
  const box = (P, m = 6) => [Math.min(...P.map(p => p[0])) - m, Math.min(...P.map(p => p[1])) - m, Math.max(...P.map(p => p[0])) + m, Math.max(...P.map(p => p[1])) + m];

  // rocks and rough stones, lit from the left, with snow lying on them
  function rock(q, x, y, w, h, o = {}) { const { c, Q } = q, r = q.r, n = 7, P = [], M = o.mat || Q.old; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), k = .84 + .28 * r(); P.push([x + Math.cos(a) * w * k, y - Math.pow(Math.sin(a), .7) * h * k]); } P[0][1] = y; P[n][1] = y; const top = P.slice(1, n).reduce((a, p) => p[1] < a[1] ? p : a), cx = x + w * (.05 + .2 * r()), mid = [cx, y - h * (.34 + .16 * r())];
    q.area(P); c.fillStyle = kramp(M, .72); c.fill(); q.area([top, ...P.slice(P.indexOf(top) + 1), [cx + w * .1, y], mid]); c.fillStyle = kramp(M, .2); c.fill(); q.area([mid, [cx + w * .1, y], [x - w * .5, y], [x - w * .42, y - h * .3]]); c.fillStyle = kramp(M, .5); c.fill(); if (o.snow !== 0) { const i = P.indexOf(top), S = [P[Math.max(1, i - 2)], ...P.slice(Math.max(1, i - 1), i + 2)]; q.area([...S, [top[0] + w * .16, top[1] + h * .2], [top[0] - w * .14, top[1] + h * .14], [S[0][0] + w * .1, S[0][1] + h * .1]]); c.fillStyle = kramp(Q.snow, .96); c.fill(); }
    q.ink([top, mid, [cx + w * .1, y]], .7, .5); q.ink(P, 1, .85); bank(q, x, y, w * 1.12); }
  const bank = (q, x, y, w) => { const { c, Q } = q, N = Q === SCOL.night; c.beginPath(); c.moveTo(x - w, y + 2.4); c.quadraticCurveTo(x - w * .5, y - 4.6, x, y - 2.2); c.quadraticCurveTo(x + w * .5, y - 4.4, x + w, y + 2.4); c.quadraticCurveTo(x, y + 6, x - w, y + 2.4); c.closePath(); const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, N ? '#a5b1c0' : '#fcfaf4'); g.addColorStop(1, N ? '#7488a4' : '#cdd6ea'); c.fillStyle = g; c.fill(); c.beginPath(); c.moveTo(x - w * .9, y + 1); c.quadraticCurveTo(x - w * .5, y - 4.6, x, y - 2.2); c.quadraticCurveTo(x + w * .5, y - 4.4, x + w * .9, y + 1); c.lineWidth = q.pen * .5; c.strokeStyle = q.INK(.35); c.stroke(); };
  function slab(q, x, y, h, w, lean) { const { c, Q } = q, r = q.r, P = [[-w * .5, 2], [-w * .56, -h * .4], [-w * .4, -h * .86], [-w * .08, -h], [w * .3, -h * .93], [w * .5, -h * .5], [w * .56, 2]].map(([u, v]) => [x + u * (.92 + .16 * r()) - v * lean, y + v * (.97 + .06 * r())]); q.area(P); c.fillStyle = kramp(Q.old, .82); c.fill(); q.area([P[3], P[4], P[5], P[6], [x + w * .1, y + 2], [x + w * .16 + h * .5 * lean, y - h * .5]]); c.fillStyle = kramp(Q.old, .22); c.fill();
    q.area([P[2], P[3], P[4], [P[4][0] - w * .1, P[4][1] + h * .06], [P[3][0], P[3][1] + h * .09], [P[2][0] + w * .1, P[2][1] + h * .05]]); c.fillStyle = kramp(Q.snow, .96); c.fill(); c.strokeStyle = q.INK(.32); c.lineWidth = q.pen * .6; for (let i = 0; i < 5; i++) { const v = -h * (.15 + .65 * r()), u = w * (-.4 + .4 * r()); c.beginPath(); c.moveTo(x + u - v * lean, y + v); c.lineTo(x + u + w * .2 - v * lean, y + v + h * .05); c.stroke(); } q.ink([P[3], [x + w * .16 + h * .5 * lean, y - h * .5], [x + w * .1, y + 2]], .7, .45); q.ink(P, 1.05, .88); bank(q, x, y + 1, w * .86); }

  // the soft underpainting: low sun on snow, blue in the folds, and the colours of the ground under it
  function soft(K) { const { c, Q } = K, N = Q === SCOL.night, r = rng(3), dab = (x, y, rx, ry, col, a) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(.5, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.3); c.fill(); c.restore(); };
    c.fillStyle = N ? '#74869c' : '#f3f0ea'; c.fillRect(-3000, -3000, 6000, 6000); for (let i = 0; i < 130; i++) { const x = (r() - .5) * 1500, y = -560 + r() * 660, R = 50 + r() * 100; dab(x, y, R, R * .42, [Q.cool, N ? '#6c7f97' : '#e9e6ef', Q.cool, N ? '#7f8ea2' : '#fbf6ea'][i & 3], .2 + .22 * r()); }
    dab(-600, -360, 420, 260, N ? '#8a90a6' : '#f8d9a0', N ? .3 : .62); dab(-560, -300, 220, 120, N ? '#a3a4b0' : '#fbc983', N ? .22 : .5);
    c.globalAlpha = 1; for (let i = 0; i < 120; i++) { const x = -660 + r() * 1320, y = -520 + r() * 480; if (y < along(CREST, x) + 6 && !(x < -330 && y < -330 + (x + 330) * -.12)) dab(x, y, 64, 30, i & 1 ? Q.firD : N ? '#1d3340' : '#5d7f86', (N ? .34 : .3) * (x < -420 ? .55 : 1)); } dab(...SINK, 86, 48, N ? '#8c9db3' : '#fbf9f4', .9); dab(-520, -420, 210, 70, N ? '#7b8ba0' : '#f7eedd', .8);
    c.save(); K.line([...CREST, [900, 900], [-900, 900]]); c.closePath(); c.fillStyle = N ? '#8b9cb2' : '#faf7f0'; c.fill(); c.clip(); dab(-330, -120, 300, 120, N ? '#a5b1c0' : '#fff2d8', .8); dab(-60, -160, 190, 70, N ? '#b1bcc8' : '#fff8ea', .8); for (const [x, y, rx, ry, a] of [[330, -110, 240, 90, .75], [200, -150, 120, 60, .4], [170, -30, 170, 50, .5], [470, 20, 160, 90, .75], [-90, -20, 180, 30, .35], [-380, 0, 190, 36, .4], [60, -120, 120, 30, .35]]) dab(x, y, rx, ry, N ? '#4c5f80' : '#b3c0de', a); c.restore();
    c.save(); K.line([...CUT, [900, 1200], [-900, 1200]]); c.closePath(); c.clip(); const g = c.createLinearGradient(0, 10, 0, 520), E = N ? ['#3d332f', '#4f443f', '#454052', '#2c2f45', '#1c2336'] : ['#8a6b55', '#b99a7e', '#a08c8c', '#72708c', '#484c6c']; E.forEach((v, i) => g.addColorStop(i / 4, v)); c.fillStyle = g; c.fillRect(-900, -20, 1800, 1300);
    for (let i = 0; i < 120; i++) { const x = (r() - .5) * 1400, y = 30 + r() * 520, R = 40 + r() * 90; dab(x, y, R * 1.5, R * .4, (N ? ['#584a42', '#2f2b39', '#5b5054', '#242a40'] : ['#c9ab8a', '#7d6470', '#b9a49a', '#5b5c80'])[i & 3], (i & 1 ? .2 : .26) * (y > 400 ? .6 : 1)); } c.restore(); c.globalAlpha = 1; }

  const run = (c, L) => { c.beginPath(); for (const P of L) { P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); } };
  function ground(K, bare) { const { c, Q, ink, k } = K, N = Q === SCOL.night, r = rng(9);
    if (bare) { const P = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, w = 1 + .05 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 7); P.push([34 + Math.cos(a) * 236 * w, -98 + Math.sin(a) * (Math.sin(a) > 0 ? 62 : 84) * w]); } K.area(P); const g = c.createLinearGradient(-200, 0, 270, 0); g.addColorStop(0, N ? '#a5b1c0' : '#fffaf0'); g.addColorStop(.5, N ? '#8d9eb4' : '#f4f3f2'); g.addColorStop(1, N ? '#566a89' : '#a9b7d8'); c.fillStyle = g; c.fill(); ink(P, .9, .5, true); return; }
    // the Frostfangs, far off to the west
    for (const [x, y, H, v] of [[-560, -372, 96, 2], [-470, -396, 78, 5], [-628, -350, 82, 1], [-395, -410, 58, 7], [-520, -352, 54, 3]]) { const s = reliefSprite('peak', v, 'snow', 260); c.globalAlpha = N ? .5 : .82; c.drawImage(s.cv, x - s.cx * H, y - s.by * H, s.cv.width / 260 * H, s.cv.height / 260 * H); } c.globalAlpha = 1;
    // folds of snow on the hill, and the wind's lines across it
    ink(CREST, .9, .5); c.lineCap = 'round'; for (let i = 0; i < (k > 1 ? 190 : 110); i++) { const x = -640 + r() * 1280, a = along(CREST, x), b = along(CUT, x), t = Math.pow(r(), .9), y = mix(a + 6, b - 12, t), l = 16 + 40 * r(), s = (along(CREST, x + 20) - along(CREST, x - 20)) / 40 * (1 - t * .7); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y + s * l * .5 + 2.4 + 2 * r(), x + l, y + s * l); c.lineWidth = K.pen * (.5 + .5 * r()); c.strokeStyle = x + r() * 200 > 160 ? (N ? 'rgba(20,32,54,.5)' : 'rgba(92,108,160,.42)') : K.INK(.17); c.stroke(); }
    { const F = rng(17); for (let i = 0; i < 34; i++) { const x = -600 + F() * 1180, a = along(CREST, x), b = along(CUT, x), y = mix(a + 24, b - 20, F()), w = 50 + 90 * F(), h = 6 + 9 * F(), s = (along(CREST, x + 30) - along(CREST, x - 30)) / 60 * .7, dk = x > 150 || F() < .3; c.beginPath(); c.moveTo(x - w * .5, y - s * w * .5); c.quadraticCurveTo(x, y - h * .7, x + w * .5, y + s * w * .5); c.quadraticCurveTo(x + w * .1, y + h * 1.3, x - w * .5, y - s * w * .5); c.fillStyle = N ? 'rgba(48,64,96,.4)' : dk ? 'rgba(142,160,208,.3)' : 'rgba(170,182,216,.22)'; c.fill(); c.beginPath(); c.moveTo(x - w * .5, y - s * w * .5); c.quadraticCurveTo(x, y - h * .7, x + w * .5, y + s * w * .5); c.lineWidth = K.pen * .55; c.strokeStyle = K.INK(.2); c.stroke(); } }
    // two lines of footprints: up from the trees to the cleft
    { const T = bend([[-318, 6], [-250, -14], [-170, -22], [-90, -16], [-10, -24], [54, -30], [84, -34]], 16); c.fillStyle = N ? 'rgba(24,36,60,.6)' : 'rgba(92,106,150,.6)'; T.forEach((p, i) => { if (i % 2) return; c.beginPath(); c.ellipse(p[0], p[1] + (i % 4 ? 2.4 : -2.4), 2.2, 1.2, .1, 0, 6.3); c.fill(); }); }
    // the sinkhole among the trees
    { const [x, y] = SINK, P = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, w = 1 + .1 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7); P.push([x + Math.cos(a) * 31 * w, y + Math.sin(a) * 17 * w]); } K.area(P.map(p => [x + (p[0] - x) * 1.35, y + (p[1] - y) * 1.4 - 1])); c.fillStyle = N ? '#6f829c' : '#d3dcec'; c.fill(); K.area(P); const g = c.createLinearGradient(0, y - 18, 0, y + 18); g.addColorStop(0, N ? '#121826' : '#2b2c3c'); g.addColorStop(1, N ? '#2b3348' : '#6b6478'); c.fillStyle = g; c.fill(); ink(P, 1, .85, true); c.strokeStyle = N ? '#a9bccb' : '#e9f1f4'; c.lineWidth = 1.2; for (let i = 13; i < 21; i++) { c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[i][0] + .4, P[i][1] + 4 + 5 * r()); c.stroke(); } root(K, [[x + 24, y - 9], [x + 12, y - 3], [x + 4, y + 9]], 4, 1.2); root(K, [[x - 22, y - 9], [x - 14, y], [x - 12, y + 10]], 3, 1); }
    // --- the cut: earth, stones and the ways through it
    c.save(); K.line([...CUT, [900, 1200], [-900, 1200]]); c.closePath(); c.clip();
    for (let i = 0; i < 9; i++) { const y0 = 58 + i * 52, P = [], B2 = []; for (let x = -660; x <= 660; x += 44) { const y = y0 + (along(CUT, x) - 24) * Math.max(0, 1 - i / 5) * .8 + 12 * Math.sin(x * .009 + i * 2.1) + 6 * Math.sin(x * .031 + i); P.push([x, y]); B2.push([x, y + 17 + 9 * Math.sin(x * .013 + i * 1.3) + 5 * Math.sin(x * .05)]); } K.area([...bend(P, 4), ...bend(B2, 4).reverse()]); c.fillStyle = (N ? ['#6a5648', '#26232f', '#55484a'] : ['#e0c39c', '#6d5566', '#c4a08a'])[i % 3]; c.globalAlpha = [.26, .16, .22][i % 3] * (i > 6 ? .6 : 1); c.fill(); } c.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const y0 = 46 + i * 19, P = []; for (let x = -660; x <= 660; x += 33) P.push([x, y0 + (along(CUT, x) - 24) * Math.max(0, 1 - i / 12) * .8 + 7 * Math.sin(x * .012 + i * 1.7) + 4 * Math.sin(x * .037 + i)]); c.setLineDash([60 + 50 * r(), 20 + 40 * r(), 24, 34]); c.lineDashOffset = r() * 200; ink(bend(P, 3), .6, N ? .5 : .2); } c.setLineDash([]);
    for (let i = 0; i < 250; i++) { const x = -640 + r() * 1280, y = along(CUT, x) + 14 + Math.pow(r(), 1.2) * 480, w = 2.4 + 7 * r() * r(), h = w * (.5 + .3 * r()); c.beginPath(); c.ellipse(x, y, w, h, (r() - .5) * .6, 0, 6.3); c.fillStyle = kramp(Q.old, clamp(.3 + .5 * r() - y / 1300, 0, 1)); c.globalAlpha = .75; c.fill(); c.globalAlpha = 1; c.lineWidth = K.pen * .6; c.strokeStyle = K.INK(.4); c.stroke(); }
    c.restore();
    // the lip of snow and dark turf along the cut
    { const L = CUT.map((p, i) => [p[0], p[1] + 9 + 3 * Math.sin(i * 1.3) + 2.4 * Math.sin(i * .53)]); K.area([...CUT, ...L.slice().reverse()]); c.fillStyle = N ? '#2a2323' : '#5a4337'; c.globalAlpha = .85; c.fill(); c.globalAlpha = 1; const S = CUT.map((p, i) => [p[0], p[1] - 7 + 2.6 * Math.sin(i * .9)]); K.area([...S, ...CUT.map((p, i) => [p[0], p[1] + 2 + 2 * Math.sin(i * 1.7)]).reverse()]); c.fillStyle = kramp(Q.snow, .97); c.fill(); ink(CUT.map((p, i) => [p[0], p[1] + 2 + 2 * Math.sin(i * 1.7)]), 1.1, .8); c.lineWidth = K.pen * .7; c.strokeStyle = N ? 'rgba(180,170,160,.4)' : 'rgba(58,40,32,.6)'; for (let i = 0; i < 130; i++) { const x = -640 + r() * 1280, y = along(CUT, x) + 9, l = 5 + 15 * r(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 7, y + l * .5, x + (r() - .5) * 12, y + l); c.stroke(); } }
    // the hollows: a worn rim, then the dark, both only below the lip of snow
    c.save(); K.line([...CUT.map((p, i) => [p[0], p[1] + 3 + 2 * Math.sin(i * 1.7)]), [900, 1200], [-900, 1200]]); c.closePath(); c.clip();
    const rim = () => { c.beginPath(); for (const P of RIM()) P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); }; c.lineJoin = 'round'; rim(); c.strokeStyle = N ? '#544a4c' : '#d3bda4'; for (const [w, a] of [[17, .2], [11, .3], [6, .4]]) { c.lineWidth = w; c.globalAlpha = a; c.stroke(); } c.globalAlpha = 1; c.lineWidth = K.pen * 2.6; c.strokeStyle = K.INK(.9); c.stroke(); run(c, VOIDS); const g = c.createLinearGradient(0, 20, 0, 480); for (const [t, v] of N ? [[0, '#231d22'], [.4, '#191822'], [.75, '#10131d'], [1, '#080c14']] : [[0, '#5b4a4c'], [.36, '#463d49'], [.72, '#2e2c3e'], [.86, '#1c2233'], [1, '#121a2b']]) g.addColorStop(t, v); c.fillStyle = g; c.fill();
    c.save(); run(c, VOIDS); c.clip(); const glow = (x, y, R, a, col = '244,178,96') => { const h = c.createRadialGradient(x, y, 0, x, y, R); h.addColorStop(0, `rgba(${col},${a})`); h.addColorStop(.45, `rgba(${col},${a * .42})`); h.addColorStop(1, `rgba(${col},0)`); c.fillStyle = h; c.fillRect(x - R, y - R, R * 2, R * 2); };
    // light: day at the mouth, torches further in
    glow(MOUTH[0] + 2, 14, 70, .55, N ? '150,170,200' : '232,226,214'); glow(538, 122, 60, .5, N ? '150,170,200' : '226,226,224'); glow(-196, 146, 130, .6); glow(96, 354, 170, .72); glow(SING[0] - 4, 146, 105, .42); glow(SLEEP[0] + 10, 200, 48, .75); glow(BATS[0] + 34, 290, 74, .3); glow(-250, 230, 90, .3); glow(466, 170, 46, .4, '150,180,210');
    // the far walls, in broken strokes
    c.lineCap = 'round'; for (let i = 0; i < 420; i++) { const x = -560 + r() * 1130, y = 40 + r() * 370, l = 5 + 13 * r(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .4, y - 2 + 4 * r(), x + l, y + (r() - .4) * 5); c.lineWidth = K.pen * (.6 + .8 * r()); c.strokeStyle = i & 1 ? 'rgba(10,8,18,.34)' : N ? 'rgba(150,130,120,.14)' : 'rgba(226,194,160,.2)'; c.stroke(); }
    rim(); for (const [w, a] of [[30, .12], [18, .16], [9, .22], [4, .3]]) { c.lineWidth = w; c.strokeStyle = `rgba(12,10,22,${a})`; c.stroke(); } { const h = c.createLinearGradient(0, 374, 0, 452); h.addColorStop(0, 'rgba(8,12,24,0)'); h.addColorStop(.28, 'rgba(8,12,24,.8)'); h.addColorStop(1, 'rgba(8,14,28,.35)'); c.fillStyle = h; c.fillRect(-700, 386, 1500, 66); c.save(); K.area(CHASM); c.clip(); c.fillRect(-700, 372, 1500, 14.2); c.restore(); }
    // the river, black and swift
    { const U = bend([[-300, 470], [-190, 458], [-90, 445], [20, 438], [140, 444], [280, 440], [400, 448], [520, 462], [720, 486]]); K.area([...U, [760, 640], [-340, 640]]); const w = c.createLinearGradient(0, 438, 0, 500); w.addColorStop(0, N ? '#0c1c29' : '#1d3b4c'); w.addColorStop(1, N ? '#050b13' : '#0b1626'); c.fillStyle = w; c.fill(); for (let i = 0; i < 90; i++) { const x = -180 + r() * 860, y = along(U, x) + 4 + r() * 44, l = 10 + 34 * r(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y - 2 + r() * 4, x + l, y + (along(U, x + l) - along(U, x))); c.lineWidth = K.pen * (.6 + r()); c.strokeStyle = N ? 'rgba(120,160,175,.34)' : 'rgba(168,208,214,.42)'; c.stroke(); } ink(U, .8, .6); }
    c.restore(); c.restore(); }

  function list(K, bare) { const L = [], { Q, c, ink, INK } = K, N = Q === SCOL.night, add = (y, bb, draw, seed) => L.push({ x: bb[0], y, bb, draw, seed }), cast = (x, y, w, h) => [[[x - w, y / KV], [x + w, y / KV], [x + w, y / KV + 3], [x - w, y / KV + 3]], h];
    if (bare) { greatTree(add, FOOT[0], FOOT[1] + 8, .98, 0); STONES.slice(0, 3).forEach(([x, y, h, w, l], i) => add(1 + i * .1, [x - 30, y - h - 6, x + 40, y + 8], q => slab(q, x * .82 + 10, y + 4, h * 1.1, w * 1.1, l), 70 + i)); add(2, [60, -130, 140, -60], q => cleft(q, 92, -68, .9), 81); return L; }
    // the wood behind the hill
    for (const [x, y, a, b] of BACK()) { const h = (17 + b * 14) * mix(.7, 1.12, clamp((y + 560) / 420, 0, 1)); add(y, [x - 14, y - h - 3, x + 14, y + 4], q => q.fir(...onSheet(x, y).slice(0, 2), h), 0 | x * 7 + y * 3 + 9000); }
    for (const [x, y, a, b] of SLOPE()) { const h = 30 + b * 18; add(y, [x - 18, y - h - 3, x + 18, y + 4], q => q.fir(...onSheet(x, y).slice(0, 2), h), 0 | x * 5 + y * 11 + 8000); L[L.length - 1].sh = [cast(x, y, 3, h * .8)]; }
    for (const [x, y, h, s] of GROVE) { add(y, [x - h * .55, y - h * 1.05, x + h * .55, y + 8], q => weirwood(q, x, y, h, s), s); L[L.length - 1].sh = [cast(x, y, 5, h * .7)]; }
    greatTree(add, ...FOOT, 1, FOOT[1]); { const E = (x, y, rx, ry) => { const P = []; for (let i = 0; i < 18; i++) P.push([x + Math.cos(i / 18 * 6.283) * rx, (y + Math.sin(i / 18 * 6.283) * ry) / KV]); return P; }; L[L.length - 1].sh = [cast(FOOT[0], FOOT[1], 24, 110), [E(176, -166, 128, 26), 6], [E(120, -178, 78, 22), 6], [E(240, -150, 80, 22), 6], [E(190, -138, 70, 18), 6]]; }
    STONES.forEach(([x, y, h, w, l], i) => { add(y, [x - w, y - h - 6, x + w + 8, y + 8], q => slab(q, x, y, h, w, l), 20 + i); L[L.length - 1].sh = [cast(x, y, w * .4, h)]; });
    // the cleft and the rocks about it
    for (const [x, y, w, h, s] of [[60, -44, 20, 22, 1], [146, -50, 24, 28, 2], [40, -30, 14, 13, 3], [168, -36, 16, 15, 4], [126, -88, 22, 20, 5], [78, -90, 17, 15, 6]]) add(y - 1, [x - w - 4, y - h - 6, x + w + 6, y + 4], q => rock(q, x, y, w, h), 40 + s); add(-34, [60, -110, 146, -20], q => cleft(q, MOUTH[0], -34, 1), 47);
    // the dead under the snow: hands, a sword, a skull with its eyes still lit
    [[-40, 4, 1], [-88, -2, .8], [-146, 8, 1.1], [-206, 0, .9], [-10, -8, .7], [-262, 14, 1], [36, 6, .8]].forEach(([x, y, s], i) => add(y, [x - 12, y - 18, x + 14, y + 5], q => { c.beginPath(); c.ellipse(x + 1, y + 1, 9 * s, 3 * s, 0, 0, 6.3); c.fillStyle = kramp(Q.snow, .3); c.fill(); if (i % 3 === 2) { c.fillStyle = N ? '#c3c0b0' : '#e2d9c0'; c.beginPath(); c.arc(x, y - 3 * s, 4.6 * s, Math.PI * .96, Math.PI * 2.04); c.lineTo(x + 3.6 * s, y); c.lineTo(x - 3.6 * s, y); c.closePath(); c.fill(); c.lineWidth = q.pen * .9; c.strokeStyle = INK(.85); c.stroke(); for (const e of [-1.7, 1.7]) { c.fillStyle = '#23303e'; c.beginPath(); c.arc(x + e * s, y - 2.8 * s, 1.35 * s, 0, 6.3); c.fill(); c.fillStyle = '#7fd2f2'; c.beginPath(); c.arc(x + e * s, y - 2.8 * s, .75 * s, 0, 6.3); c.fill(); } return; }
      const d = i & 1 ? 1 : -1, lim = (P, w) => { c.lineWidth = w + q.pen * 1.3; c.strokeStyle = INK(.85); q.line(P); c.stroke(); c.lineWidth = w; c.strokeStyle = N ? '#6f7480' : '#8b8590'; c.stroke(); }; c.lineCap = 'round'; lim([[x, y], [x + 2 * d * s, y - 8 * s]], 2.6 * s); for (const u of [-3, -1, 1.2, 3.2]) lim([[x + 2 * d * s, y - 8 * s], [x + (2 * d + u) * s, y - 13 * s + Math.abs(u) * .7]], 1 * s); if (i === 0) { q.ink([[x + 13, y + 1], [x + 17, y - 11]], 1.6, .8); q.ink([[x + 13, y - 7], [x + 19, y - 6]], 1.4, .8); } }, 60 + i));
    // the black brother who cannot go in, with his ravens
    add(10, [-346, -36, -300, 16], q => { const x = -322, y = 6; man(q, x, y, 29, { w: .19, col: N ? '#10141c' : '#26272f', fur: N ? '#1a1f29' : '#34353e', skin: N ? '#7f8894' : '#b9bcc2', hair: N ? '#0c1017' : '#1d1e26', back: P => { q.area([P(-.16, .82), P(.16, .82), P(.3, .3), P(.33, .03), P(-.33, .03), P(-.3, .3)]); c.fillStyle = N ? '#0b0f16' : '#1f2028'; c.fill(); c.lineWidth = q.pen; c.strokeStyle = INK(.9); c.stroke(); }, front: P => { c.beginPath(); c.ellipse(...P(.005, .87), .07 * 29, .05 * 29, 0, 0, 6.3); c.fillStyle = N ? '#1a1f29' : '#2c2d36'; c.fill(); } }); for (const [u, v, s] of [[-12, -30, 1], [14, -26, .9], [18, -4, .8]]) raven(q, x + u, y + v, 4 * s, u < 0 ? 1 : -1, v < -10); }, 77);
    add(130, [532, 92, 580, 134], q => { const P = round([[540, 126], [542, 112], [551, 103], [562, 107], [568, 120], [570, 134]]); q.area(P); c.fillStyle = '#211d27'; c.fill(); q.ink(P, 1, .9, true); rock(q, 536, 126, 9, 10); rock(q, 574, 134, 8, 8); }, 91);
    ledge(add); for (const [x, y, s, d] of [[-120, -300, 7, 1], [-196, -330, 6, -1], [214, -372, 7, -1], [250, -334, 6, 1], [-238, -268, 5, 1], [286, -396, 5, -1]]) add(-20 + y * .001, [x - 14, y - 9, x + 14, y + 9], q => raven(q, x, y, s, d, 1), 88);
    inside(add); return L;
    function ledge(add) { const [x, y] = LEDGE; add(y + 62, [-700, y - 46, -360, y + 84], q => { const T = [[-700, y + 14], [-640, y + 4], [-590, y - 6], [-540, y - 9], [-492, y - 4], [-446, y - 8], [-408, y + 2], [-384, y + 14]], B = [[-700, y + 74], [-644, y + 66], [-596, y + 70], [-546, y + 56], [-498, y + 64], [-452, y + 50], [-414, y + 54], [-378, y + 40]];
        for (let i = 0; i < T.length - 1; i++) { const P = [T[i], T[i + 1], B[i + 1], B[i]], t = [.7, .82, .5, .72, .36, .58, .16][i]; q.area(P); const g = c.createLinearGradient(0, y - 8, 0, y + 70); g.addColorStop(0, kramp(Q.old, clamp(t - .12, 0, 1))); g.addColorStop(1, kramp(Q.old, clamp(t + .12, 0, 1))); c.fillStyle = g; c.fill(); q.ink([T[i + 1], [mix(T[i + 1][0], B[i + 1][0], .5) + 4 - 8 * q.r(), mix(T[i + 1][1], B[i + 1][1], .5)], B[i + 1]], .8, .6); for (let j = 0; j < 4; j++) { const u = q.r(), v = .15 + .6 * q.r(), a = [mix(mix(P[0][0], P[1][0], u), mix(P[3][0], P[2][0], u), v), mix(mix(P[0][1], P[1][1], u), mix(P[3][1], P[2][1], u), v)]; q.ink([a, [a[0] + 3 - 6 * q.r(), a[1] + 8 + 9 * q.r()]], .6, .45); if (j === 1) { c.beginPath(); c.moveTo(a[0] - 9, a[1] + 1); c.quadraticCurveTo(a[0], a[1] - 4, a[0] + 10, a[1]); c.quadraticCurveTo(a[0] + 2, a[1] + 2.4, a[0] - 9, a[1] + 1); c.fillStyle = kramp(Q.snow, .95); c.fill(); } } }
        const E = T.map((p, i) => [p[0], p[1] + 7 + 5 * Math.sin(i * 2.1)]); q.drift(E); for (const p of T.slice().reverse()) c.lineTo(p[0], p[1] - 1); c.closePath(); c.fillStyle = kramp(Q.snow, .98); c.fill(); q.drift(E); c.lineWidth = q.pen * .6; c.strokeStyle = INK(.45); c.stroke(); q.ink(T, 1.1, .85); q.ink([T[7], B[7]], 1, .85);
        { const S = [[-700, y + 60], [-640, y + 56], [-590, y + 62], [-540, y + 47], [-490, y + 55], [-440, y + 42], [-404, y + 44], [-370, y + 46], [-330, y + 68]]; q.drift(S); c.lineTo(-700, y + 72); c.closePath(); const g = c.createLinearGradient(0, y + 46, 0, y + 71); g.addColorStop(0, N ? '#8b9cb2' : '#eef0f5'); g.addColorStop(1, N ? 'rgba(116,134,156,0)' : 'rgba(243,241,240,0)'); c.fillStyle = g; c.fill(); } // snow banked against its foot
        // Summer, Hodor with Bran on his back, Meera with her spear, and Jojen beside her
        c.save(); c.translate(-528, y - 2); c.scale(1.25, 1.25); c.beginPath(); c.moveTo(-13, -8); c.quadraticCurveTo(-8, -11.4, 0, -10.4); c.quadraticCurveTo(6, -10.6, 9, -13); c.lineTo(10.4, -16.4); c.lineTo(12.4, -13.6); c.lineTo(17.4, -11.4); c.lineTo(16.6, -9.8); c.lineTo(12, -9.2); c.quadraticCurveTo(10, -5.6, 9.4, -3.6); c.lineTo(10, 0); c.lineTo(7.8, 0); c.lineTo(6.6, -4.6); c.quadraticCurveTo(0, -3.6, -6, -5); c.lineTo(-7.4, 0); c.lineTo(-9.6, 0); c.lineTo(-9.4, -4.4); c.quadraticCurveTo(-13, -4, -19, -1.6); c.quadraticCurveTo(-17, -6, -13, -8); c.closePath(); c.fillStyle = N ? '#8d959c' : '#b4aea8'; c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = INK(.9); c.stroke(); c.fillStyle = '#e0b93c'; c.beginPath(); c.arc(12.6, -12, .55, 0, 6.3); c.fill(); c.restore();
        man(q, -478, y - 1, 32, { w: .2, col: '#6b5747', hair: '#6d6256', back: P => { const p = P(-.2, .56); man(q, p[0] - 1, p[1] + 3, 16, { sit: 1, col: '#84705a', hair: '#7a3f26' }); } }); man(q, -446, y + 1, 24, { col: '#5e6b52', hair: '#4b3425', arm: [[.2, .62], [.26, .66]], front: P => { q.ink([P(.26, .05), P(.26, 1.24)], 1.5, .92); q.area([P(.26, 1.36), P(.29, 1.24), P(.23, 1.24)]); c.fillStyle = '#6d7480'; c.fill(); } }); man(q, -424, y + 3, 20, { col: '#77705a', hair: '#8a6a44', d: -1 }); }, 90); }
  }
  // a person in furs and wool, h tall
  function man(q, x, y, h, o = {}) { const { c } = q, d = o.d || 1, P = (u, v) => [x + u * h * d, y - v * h], L = (A, w, col) => { c.lineCap = 'round'; q.line(A.map(a => P(...a))); c.lineWidth = w * h + q.pen * 1.5; c.strokeStyle = 'rgba(18,16,24,.88)'; c.stroke(); c.lineWidth = w * h; c.strokeStyle = col; c.stroke(); }, sh = (A, col) => { q.area(A.map(a => P(...a))); c.fillStyle = col; c.fill(); c.lineWidth = q.pen * .9; c.strokeStyle = 'rgba(18,16,24,.88)'; c.stroke(); };
    if (!o.sit) { L([[-.07, .34], [-.09, .02]], .1, '#3d3533'); L([[.07, .34], [.1, .02]], .1, '#3d3533'); } const b = o.w || .15; if (o.back) o.back(P);
    sh(o.sit ? [[-b * .8, .74], [b * .8, .74], [b * 1.5, .3], [b * 1.9, .02], [-b * 1.9, .02], [-b * 1.5, .3]] : [[-b * .9, .78], [b * .9, .78], [b * 1.15, .5], [b * 1.3, .24], [-b * 1.3, .24], [-b * 1.1, .5]], o.col || '#6c5a4c'); if (q.k > 1.2) { c.lineWidth = q.pen * .6; c.strokeStyle = 'rgba(18,16,24,.5)'; q.line([P(-b * 1.1, .46), P(b * 1.12, .46)]); c.stroke(); q.line([P(.02, .44), P(.04, .26)]); c.stroke(); }
    if (o.arm) L([[b * .8, .7], ...o.arm], .075, o.col || '#6c5a4c'); else L([[b * .85, .7], [b * 1.35, .46]], .075, o.col || '#6c5a4c'); L([[-b * .85, .7], [-b * 1.35, .48]], .075, o.col || '#6c5a4c');
    c.beginPath(); c.ellipse(...P(0, .775), b * 1.12 * h, .065 * h, 0, 0, 6.3); c.fillStyle = o.fur || '#a39686'; c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = 'rgba(18,16,24,.8)'; c.stroke(); c.beginPath(); c.ellipse(...P(.005, .9), .075 * h, .092 * h, 0, 0, 6.3); c.fillStyle = o.skin || '#dcb99c'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(...P(-.09, .84)); c.quadraticCurveTo(...P(-.12, 1.02), ...P(0, 1.01)); c.quadraticCurveTo(...P(.1, 1.01), ...P(.075, .93)); c.quadraticCurveTo(...P(.01, .97), ...P(-.04, .91)); c.closePath(); c.fillStyle = o.hair || '#4a3527'; c.fill(); if (o.front) o.front(P); }
  function raven(q, x, y, s, d, fly) { const { c } = q; c.save(); c.translate(x, y); c.scale(s * d, s); c.fillStyle = '#17171f'; c.beginPath(); if (fly) { c.moveTo(1.5, -.1); c.quadraticCurveTo(.8, -.5, .4, -.3); c.quadraticCurveTo(.2, -1.2, -.6, -1.5); c.quadraticCurveTo(-.5, -.6, -.4, -.2); c.lineTo(-1.4, .1); c.lineTo(-.5, .3); c.quadraticCurveTo(-.9, .7, -1.5, .7); c.quadraticCurveTo(-.4, 1.1, .3, .3); c.quadraticCurveTo(.9, .3, 1.5, -.1); } else { c.moveTo(1.2, -1); c.quadraticCurveTo(.8, -1.4, .4, -1.2); c.quadraticCurveTo(-.2, -.8, -.6, .1); c.lineTo(-1.3, 1); c.lineTo(-.4, .5); c.quadraticCurveTo(.4, .3, .7, -.6); c.closePath(); } c.fill(); c.restore(); }
  function cleft(q, x, y, s) { const { c } = q, P = [[-22, 2], [-17, -26], [-9, -50], [3, -62], [12, -44], [21, -20], [24, 3]].map(p => [x + p[0] * s, y + p[1] * s]); q.area(P); const g = c.createLinearGradient(0, y - 60 * s, 0, y); g.addColorStop(0, '#16131d'); g.addColorStop(1, '#332c38'); c.fillStyle = g; c.fill(); q.ink(P, 1.2, .92); for (const [R, a, b] of [[[[-16, -58], [-10, -36], [-16, -8], [-26, 4]], 7, 2], [[[8, -66], [15, -44], [16, -18], [28, 2]], 7, 2], [[[0, -64], [-2, -44], [3, -30]], 4, 1.2], [[[-8, -52], [-6, -34]], 2.6, 1]]) root(q, R.map(p => [x + p[0] * s, y + p[1] * s]), a * s, b * s); }

  // everything under the hill
  function inside(add) {
    const bone = (q, x, y, l, a) => { const { c, Q } = q, dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2, col = Q === SCOL.night ? '#a9a592' : '#e4dac0'; c.lineCap = 'round'; c.lineWidth = 1.5 + q.pen; c.strokeStyle = 'rgba(14,12,22,.7)'; q.line([[x - dx, y - dy], [x + dx, y + dy]]); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = col; c.stroke(); c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, 1.25, 0, 6.3); c.fill(); } };
    const skull = (q, x, y, s) => { const { c, Q } = q; c.fillStyle = Q === SCOL.night ? '#b3ae9a' : '#e9dfc6'; c.beginPath(); c.arc(x, y - s * .2, s, Math.PI * .85, Math.PI * 2.15); c.lineTo(x + s * .55, y + s * .9); c.lineTo(x - s * .55, y + s * .9); c.closePath(); c.fill(); c.lineWidth = q.pen * .7; c.strokeStyle = 'rgba(16,12,20,.8)'; c.stroke(); c.fillStyle = '#1a1620'; for (const e of [-.42, .42]) { c.beginPath(); c.arc(x + e * s, y, s * .26, 0, 6.3); c.fill(); } };
    const torch = (q, x, y, s = 1) => { const { c } = q; q.ink([[x, y], [x + 1, y - 8 * s]], 1.6, .95); for (const [R, col] of [[9, 'rgba(250,196,110,.4)'], [3.4, '#f6b45a'], [1.7, '#fff0c0']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + 1, y - 11 * s, R * .7 * s, R * s, 0, 0, 6.3); c.fill(); } };
    // a singer: small, brown, great-eyed, cloaked in leaves
    const singer = (q, x, y, h, eye, cloak) => { const { c } = q; c.beginPath(); c.moveTo(x - h * .26, y); c.quadraticCurveTo(x - h * .26, y - h * .5, x - h * .1, y - h * .7); c.lineTo(x + h * .1, y - h * .7); c.quadraticCurveTo(x + h * .26, y - h * .5, x + h * .26, y); c.closePath(); c.fillStyle = cloak || '#5d6b3f'; c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = 'rgba(14,12,20,.85)'; c.stroke(); c.beginPath(); c.moveTo(x - h * .19, y - h * .84); c.lineTo(x - h * .28, y - h * 1.0); c.lineTo(x - h * .1, y - h * .95); c.quadraticCurveTo(x, y - h * 1.08, x + h * .1, y - h * .95); c.lineTo(x + h * .28, y - h * 1.0); c.lineTo(x + h * .19, y - h * .84); c.quadraticCurveTo(x + h * .1, y - h * .64, x, y - h * .62); c.quadraticCurveTo(x - h * .1, y - h * .64, x - h * .19, y - h * .84); c.fillStyle = '#a9825a'; c.fill(); c.stroke(); c.fillStyle = eye; for (const e of [-.08, .08]) { c.beginPath(); c.ellipse(x + e * h, y - h * .82, h * .055, h * .045, 0, 0, 6.3); c.fill(); } };
    const nest = (q, x, y, h, w, n, sd) => { const r = rng(sd), J = (a, b) => a + (b - a) * r(); for (let i = 0; i < n; i++) { const d = i & 1 ? 1 : -1, t = i / n; root(q, [[x + d * w * J(.75, 1.3), y + 3], [x + d * w * J(.95, 1.2) * (1 - t * .2), y - h * J(.18, .36)], [x + d * w * J(.62, .98), y - h * J(.5, .72)], [x + d * w * J(.1, .5), y - h * J(.82, .98)], [x - d * w * J(.02, .5), y - h * J(.94, 1.2)]], h * J(.05, .1), 1.1, { a: .92 }); } };
    const spike = (q, x, y, h, w) => { const { c, Q } = q, P = [[x - w, y], [x - w * .3, y + h * .55], [x + w * .1, y + h], [x + w * .4, y + h * .5], [x + w, y]]; q.area(P); const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, Q === SCOL.night ? '#8a7d74' : '#cdb79f'); g.addColorStop(1, Q === SCOL.night ? '#2c2833' : '#594c58'); c.fillStyle = g; c.fill(); q.ink(P, .8, .8); };
    // roots that come down from the tree, through the rock and across the hollows
    const DOWN = [[[[-118, 20], [-112, 52], [-150, 70], [-214, 66], [-268, 52], [-320, 62]], 12, 2], [[[-30, 26], [-22, 80], [-52, 130], [-44, 172], [-70, 206]], 13, 2.4], [[[22, 28], [6, 90], [58, 140], [66, 196], [120, 228], [148, 262]], 16, 3], [[[58, 26], [92, 96], [126, 150], [180, 196], [206, 250], [214, 296]], 18, 7], [[[110, 18], [150, 90], [176, 128], [238, 178], [280, 232], [296, 296], [274, 352]], 15, 4], [[[170, 16], [200, 56], [250, 70], [322, 66], [380, 78]], 13, 2.4], [[[6, 90], [-60, 104], [-120, 140], [-136, 190]], 7, 2], [[[92, 96], [40, 150], [16, 212], [-20, 236], [-48, 262]], 9, 2.4], [[[176, 128], [230, 126], [262, 146]], 6, 2], [[[-214, 66], [-232, 84], [-226, 112]], 5, 1.4], [[[322, 66], [338, 84], [330, 104]], 5, 1.4], [[[238, 178], [330, 200], [388, 226], [420, 268]], 7, 1.6]];
    DOWN.forEach(([P, a, b], i) => add(30 + i * .01, box(P, 14), q => root(q, P, a, b, { a: .9 }), 300 + i));
    // the echoing cavern: stone hanging and stone standing
    add(40, [-410, 48, -130, 172], q => { const [x, y, rx, ry] = HALL; for (let i = 0; i < 17; i++) { const u = (i + .5) / 17 * 1.8 - .9, t = lid(HALLV, x + u * rx); spike(q, x + u * rx, t - 1.5, (13 + 25 * q.r()) * (1 - .4 * Math.abs(u)), 2.6 + 3 * q.r()); } for (const u of [-.74, -.58, -.36, -.2, .12, .24, .52]) { const h = 10 + 20 * q.r(); spike(q, x + u * rx, y + ry * .74, -h, 3.4 + 2.6 * q.r()); } { const t = lid(HALLV, x - 34); spike(q, x - 34, t - 2, y + ry * .74 - t, 6); } }, 401);
    add(41, [-244, 118, -170, 166], q => { const Y = 157; singer(q, -190, Y, 17, '#e8c25a'); torch(q, -181, Y - 4); man(q, -207, Y, 26, { w: .2, col: '#6b5747', hair: '#6d6256' }); man(q, -221, Y, 19, { col: '#5e6b52', hair: '#4b3425' }); man(q, -233, Y, 17, { col: '#77705a', hair: '#8a6a44' }); }, 402);
    // bones underfoot and skulls in their niches
    add(50, [-430, 190, -110, 256], q => { for (let i = 0; i < 46; i++) { const u = q.r(), x = mix(-396, -132, u), y = (x < -340 ? mix(214, 232, (x + 396) / 56) : 236 + 3 * Math.sin(x * .03)) + 2 + q.r() * 3; i % 9 === 4 ? skull(q, x, y - 1, 2.6 + q.r()) : bone(q, x, y, 4 + 7 * q.r(), (q.r() - .5) * 1.4); } }, 403);
    add(51, [-366, 194, -140, 220], q => { const { c } = q; for (let i = 0; i < 17; i++) { const x = -352 + i * 12.4, y = 211 - 2 * Math.sin(i * .5); c.beginPath(); c.moveTo(x - 4.6, y + 4); c.lineTo(x - 4.6, y - 3); c.arc(x, y - 3, 4.6, Math.PI, 0); c.lineTo(x + 4.6, y + 4); c.closePath(); c.fillStyle = '#231e29'; c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = 'rgba(16,12,20,.85)'; c.stroke(); if (q.r() < .9) skull(q, x, y, 2.9); } }, 404);
    // giant bats, only bones, hanging in the gloom
    BATS.length && [[-508, 232, 1], [-462, 226, 1.15], [-424, 238, .8]].forEach(([x, y, s], n) => add(52 + n * .1, [x - 34 * s, y - 4, x + 34 * s, y + 50 * s], q => { const { c, Q } = q, col = Q === SCOL.night ? '#a9a592' : '#e4dac0', L = (P, w) => { const M = P.map(p => [x + p[0] * s, y + p[1] * s]); c.lineCap = 'round'; c.lineWidth = w * s + q.pen * 1.2; c.strokeStyle = 'rgba(14,12,22,.75)'; q.line(M); c.stroke(); c.lineWidth = w * s; c.strokeStyle = col; c.stroke(); }; for (const d of [-1, 1]) { L([[2 * d, 0], [2 * d, 9]], 1.1); L([[2 * d, 20], [14 * d, 11], [19 * d, 28]], 1.3); L([[19 * d, 28], [16 * d, 40]], .8); L([[19 * d, 28], [22 * d, 42]], .8); L([[19 * d, 28], [27 * d, 38]], .8); for (let i = 0; i < 4; i++) L([[0, 12 + i * 3], [4.4 * d, 11 + i * 3], [4 * d, 14 + i * 3]], .7); } L([[0, 8], [0, 26]], 1.4); skull(q, x, y + 30 * s, 3.6 * s); for (const d of [-1, 1]) L([[2 * d, 32], [4.6 * d, 36]], .9); }, 410 + n));
    // the singers of the old songs, dreaming in nests of root
    [[-70, 0, 1], [-45, 6, 1.1], [-19, 2, 1.2], [8, 8, 1.15], [35, 1, 1.2], [60, 7, 1], [80, -1, .85]].forEach(([u, v, s], i) => add(60 + v * .01, [SING[0] + u - 20, SING[1] + v, SING[0] + u + 20, SING[1] + v + 46], q => { const x = SING[0] + u, y = SING[1] + 32 + v; nest(q, x, y + 1, 31 * s, 11 * s, 7, 21 + i * 3); singer(q, x, y + 1, 21 * s, i & 1 ? '#8fd07a' : '#ecc964', ['#57633c', '#6a5a3a', '#4d5a46'][i % 3]); root(q, [[x - 12 * s, y + 4], [x - 3 * s, y - 4 * s], [x + 8 * s, y - 3 * s], [x + 13 * s, y + 4]], 3.6 * s, 2, { a: .9 }); }, 420 + i));
    // the small chamber where Bran sleeps
    add(62, [SLEEP[0] - 40, SLEEP[1] - 24, SLEEP[0] + 42, SLEEP[1] + 22], q => { const { c } = q, [x, y] = SLEEP; c.beginPath(); c.ellipse(x - 8, y + 11, 18, 4.6, -.04, Math.PI, 0); c.lineTo(x + 10, y + 14); c.lineTo(x - 26, y + 14); c.closePath(); c.fillStyle = '#7d674f'; c.fill(); q.ink([[x - 26, y + 14], [x - 24, y + 9], [x - 8, y + 6], [x + 8, y + 8], [x + 10, y + 14]], .8, .85); c.beginPath(); c.arc(x - 21, y + 7, 2.8, 0, 6.3); c.fillStyle = '#d0a988'; c.fill(); c.lineWidth = q.pen * .8; c.strokeStyle = 'rgba(14,12,20,.85)'; c.stroke(); for (const [R, col] of [[8, 'rgba(250,186,100,.35)'], [3.2, '#f0a04a'], [1.6, '#fff0c0']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + 22, y + 9, R * .8, R, 0, 0, 6.3); c.fill(); } q.ink([[x + 17, y + 14], [x + 27, y + 11]], 1.4, .9); q.ink([[x + 17, y + 11], [x + 27, y + 14]], 1.4, .9); }, 430);
    // the abyss, and the bridge of living rock across it
    add(70, [-50, 356, 92, 446], q => { const { c, Q } = q, T = bend([[-52, 378], [-20, 370], [22, 366], [62, 370], [94, 378]]), B = bend([[94, 388], [60, 383], [22, 377], [-18, 383], [-52, 388]]); c.fillStyle = 'rgba(160,190,205,.1)'; for (let i = 0; i < 16; i++) { const x = -24 + 88 * q.r(); c.fillRect(x, 386, .8, 20 + 34 * q.r()); } q.area([...T, ...B]); const g = c.createLinearGradient(0, 364, 0, 390); g.addColorStop(0, Q === SCOL.night ? '#a08d7c' : '#dcc3a2'); g.addColorStop(1, Q === SCOL.night ? '#332d38' : '#5d505c'); c.fillStyle = g; c.fill(); q.ink(T, 1, .9); q.ink(B, 1, .9); c.strokeStyle = 'rgba(20,16,26,.4)'; c.lineWidth = q.pen * .6; for (let i = 0; i < 12; i++) { const x = -40 + 120 * q.r(); c.beginPath(); c.moveTo(x, 372 + 6 * q.r()); c.lineTo(x + 6, 374 + 6 * q.r()); c.stroke(); } }, 440);
    for (const [x, y] of [[-6, 462], [18, 470], [208, 462], [330, 470]]) add(71, [x - 8, y - 5, x + 10, y + 5], q => { const { c } = q; c.fillStyle = 'rgba(226,232,232,.85)'; c.beginPath(); c.ellipse(x, y, 4.6, 1.5, .05, 0, 6.3); c.moveTo(x - 4, y); c.lineTo(x - 7, y - 1.8); c.lineTo(x - 7, y + 1.8); c.closePath(); c.fill(); }, 441);
    // the last greenseer in his seat of roots, and the seat beside it
    add(80, [THRONE[0] - 72, THRONE[1] - 116, THRONE[0] + 72, THRONE[1] + 12], q => { const { c, Q } = q, [x, y] = THRONE, N = Q === SCOL.night, pale = N ? '#c3c5c0' : '#efe9dc', line = (w = .8, a = .85) => { c.lineWidth = q.pen * w; c.strokeStyle = `rgba(12,10,18,${a})`; c.stroke(); }; q.area(round([[x - 38, y + 2], [x - 44, y - 44], [x - 20, y - 82], [x + 20, y - 82], [x + 44, y - 44], [x + 40, y + 2]])); c.fillStyle = 'rgba(26,20,32,.9)'; c.fill(); nest(q, x, y, 90, 42, 17, 5);
      // hair down to the floor, then the body in rotted black
      q.area(bend([[x - 6, y - 65], [x - 13, y - 50], [x - 17, y - 30], [x - 23, y - 8], [x - 20, y + 1], [x - 12, y - 6], [x + 12, y - 6], [x + 19, y + 1], [x + 23, y - 9], [x + 17, y - 32], [x + 13, y - 50], [x + 6, y - 65]], 5)); c.fillStyle = pale; c.fill(); line();
      q.area(bend([[x - 9, y - 45], [x - 14, y - 30], [x - 15, y - 14], [x - 19, y + 1], [x + 19, y + 1], [x + 15, y - 14], [x + 14, y - 30], [x + 9, y - 45]], 5)); c.fillStyle = N ? '#0e1018' : '#24222c'; c.fill(); line(); c.strokeStyle = 'rgba(150,150,170,.3)'; c.lineWidth = q.pen * .7; for (const u of [-9, -3, 4, 10]) { c.beginPath(); c.moveTo(x + u * .6, y - 36); c.quadraticCurveTo(x + u, y - 20, x + u * 1.3, y - 3); c.stroke(); }
      for (const d of [-1, 1]) { c.lineCap = 'round'; for (const v of [0, 1.6, 3.2]) { c.beginPath(); c.moveTo(x + d * 13, y - 17 + v * .4); c.lineTo(x + d * (17 + v * .6), y - 13 + v * 1.2); c.lineWidth = 1.1 + q.pen; c.strokeStyle = 'rgba(12,10,18,.8)'; c.stroke(); c.lineWidth = 1.1; c.strokeStyle = pale; c.stroke(); } }
      // a face like a skull, one eye red, a root grown through the other
      q.area(bend([[x - 5.6, y - 60], [x - 5.8, y - 55], [x - 4, y - 50.4], [x - 1.6, y - 47], [x + 1.6, y - 47], [x + 4, y - 50.4], [x + 5.8, y - 55], [x + 5.6, y - 60], [x, y - 65], [x - 5.6, y - 60]], 5)); c.fillStyle = N ? '#b8b5ab' : '#e3d8c8'; c.fill(); line(); c.fillStyle = 'rgba(96,84,110,.35)'; c.beginPath(); c.ellipse(x - 3.2, y - 52, 1.3, 2.4, .3, 0, 6.3); c.ellipse(x + 3.4, y - 52, 1.3, 2.4, -.3, 0, 6.3); c.fill(); c.fillStyle = '#2b1c22'; c.beginPath(); c.ellipse(x - 2.7, y - 57, 1.7, 1.5, 0, 0, 6.3); c.ellipse(x + 2.7, y - 57, 1.6, 1.3, 0, 0, 6.3); c.fill(); c.fillStyle = 'rgba(214,48,34,.35)'; c.beginPath(); c.arc(x + 2.7, y - 57, 2.8, 0, 6.3); c.fill(); c.fillStyle = '#e02a1c'; c.beginPath(); c.arc(x + 2.7, y - 57, .95, 0, 6.3); c.fill(); q.ink([[x - 1.8, y - 50], [x + 1.6, y - 50.1]], .7, .8); q.ink([[x + .1, y - 56], [x - .5, y - 53], [x + .5, y - 52.8]], .6, .6); c.fillStyle = '#8c1f22'; c.globalAlpha = .55; c.beginPath(); c.ellipse(x + 4.4, y - 52.4, 1, 2, -.3, 0, 6.3); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = pale; c.lineWidth = 1.7; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 3, y - 64); c.quadraticCurveTo(x + d * 9.4, y - 58, x + d * 9.4, y - 44); c.quadraticCurveTo(x + d * 9, y - 30, x + d * 13, y - 20); c.stroke(); }
      root(q, [[x - 36, y - 26], [x - 24, y - 42], [x - 12, y - 54], [x - 2.8, y - 57]], 3.6, 1.6); root(q, [[x + 40, y - 8], [x + 24, y - 22], [x + 6, y - 24], [x - 12, y - 14], [x - 36, y - 18]], 5, 1.4); root(q, [[x - 42, y + 3], [x - 18, y - 7], [x + 12, y - 5], [x + 42, y + 3]], 6, 2.4); root(q, [[x + 14, y + 3], [x + 6, y - 10], [x + 13, y - 24], [x + 10, y - 36]], 3.6, 1.2); for (const [u, v, d] of [[-50, -80, 1], [34, -98, -1], [54, -60, -1], [-22, -106, 1]]) raven(q, x + u, y + v, 4.6, d, 0); }, 450);
    add(81, [SEAT[0] - 40, SEAT[1] - 66, SEAT[0] + 40, SEAT[1] + 10], q => { const [x, y] = SEAT; nest(q, x, y, 50, 22, 10, 8); man(q, x, y, 37, { sit: 1, w: .17, col: '#7f6a52', hair: '#7a3f26', fur: '#b0a18c' }); root(q, [[x - 22, y + 3], [x - 5, y - 6], [x + 9, y - 5], [x + 23, y + 3]], 3.6, 1.6); }, 451);
    // roots and stone that hang from the roof of the great cavern, and what lies heaped along its walls
    add(72, [-130, 214, 316, 392], q => { const { c } = q, [x, y, rx, ry] = GREAT; for (let i = 0; i < 22; i++) { const u = (i + .5) / 22 * 1.84 - .92, t = lid(GREATV, x + u * rx) + 1.5; if (i % 3 === 0) spike(q, x + u * rx, t - 3, 12 + 22 * q.r(), 3 + 3 * q.r()); else { const l = 16 + 44 * q.r(), X = x + u * rx; root(q, [[X, t - 4], [X + 5 - 10 * q.r(), t + l * .4], [X + 9 - 18 * q.r(), t + l * .8], [X + 14 - 28 * q.r(), t + l]], 2.4 + 2.2 * q.r(), 1, { a: .8 }); } } for (const [a, b, n] of [[-104, -52, 22], [244, 290, 16]]) for (let i = 0; i < n; i++) { const X = mix(a, b, q.r()), Y = 377 - 7 * q.r() * (1 - Math.abs((X - (a + b) / 2) / ((b - a) / 2))); i % 5 === 0 ? skull(q, X, Y - 1, 2.8) : bone(q, X, Y, 5 + 7 * q.r(), (q.r() - .5) * 1.6); } spike(q, -76, 380, -30, 5); spike(q, -90, 380, -18, 4); spike(q, 272, 378, -24, 5); }, 453);
    add(82, [86, 346, 116, 386], q => { singer(q, 100, 382, 22, '#ecc964'); torch(q, 109, 377, 1.1); }, 452);
    for (const [x, y, s, d, f] of [[150, 252, 5, 1, 0], [172, 262, 4.4, -1, 0], [60, 262, 5, 1, 1], [252, 268, 4.6, -1, 1], [20, 282, 4.4, -1, 1], [276, 300, 4.4, -1, 0]]) add(79, [x - 10, y - 9, x + 10, y + 9], q => raven(q, x, y, s, d, f), 460);
    // the door at the back, held shut: only in the show
    add(90, [DOOR[0] - 22, DOOR[1] - 26, DOOR[0] + 32, DOOR[1] + 18], q => { const { c, Q } = q, [x, y] = DOOR; c.save(); c.translate(x, y); c.rotate(-.62); q.area([[-3, -14], [4, -14], [4, 12], [-3, 12]]); c.fillStyle = kramp(Q.wood, .75); c.fill(); q.ink([[-3, -14], [4, -14], [4, 12], [-3, 12]], 1, .95, true); q.ink([[-3, -7], [4, -7]], .9, .8); q.ink([[-3, 5], [4, 5]], .9, .8); c.save(); c.translate(11, 11); c.rotate(.2); man(q, 0, 0, 25, { w: .2, col: '#6b5747', hair: '#6d6256', d: -1, arm: [[.3, .74], [.36, .9]] }); c.restore(); for (const v of [-10, -3, 3, 9]) { c.lineWidth = 1.5; c.strokeStyle = '#8b8590'; q.line([[-4, v], [-10 - 3 * q.r(), v + 2]]); c.stroke(); c.fillStyle = '#7fd2f2'; c.beginPath(); c.arc(-13 - 2 * q.r(), v - 1, .9, 0, 6.3); c.fill(); } c.restore(); }, 470);
  }
  function over(K) { const { c } = K; K.puff(-420, 20, 90, .3); K.puff(-250, 30, 80, .2); K.puff(420, -190, 90, .22); K.puff(470, -330, 46, .3); K.puff(20, 440, 60, .1); K.puff(220, 440, 80, .1); }
  return { soft, ground, list, over, fade: [-640, -520, 640, 560] };
})();

// ---------- the cave: its named places ----------
// The same shape as WINTERFELL_PLACES. at comes from onSheet, r and v are half the width and height on the sheet.
// The great tree, the stones, the ledge and the door are the show's, and are part of the painting, so they are named even while the TV show is switched off (see tv in SITES).
PIC.bowl = { f: ['M2.4 11.4H21.6C21.2 16.8 17.6 20.4 12 20.4C6.4 20.4 2.8 16.8 2.4 11.4Z'], s: ['M8.6 22H15.4M8 8.4C7 6.8 9 5.8 8 4M12 8.4C11 6.8 13 5.8 12 4M16 8.4C15 6.8 17 5.8 16 4'] };
const CV = {
  cave: { t: 'A Wiki of Ice and Fire: Cave of the three-eyed crow', u: AW + 'Cave_of_the_three-eyed_crow' },
  crow: { t: 'A Wiki of Ice and Fire: Three-eyed crow', u: AW + 'Three-eyed_crow' },
  cold: { t: 'A Wiki of Ice and Fire: Coldhands', u: AW + 'Coldhands' },
  paste: { t: 'A Wiki of Ice and Fire: Weirwood paste', u: AW + 'Weirwood_seed_paste' },
  show: { t: 'Wiki of Westeros (TV show): Cave of the Three-Eyed Raven', u: 'https://gameofthrones.fandom.com/wiki/Cave_of_the_Three-Eyed_Raven' },
  still: { t: 'Two stills from the show, season 4, episode 10: "The Children"', u: '' },
  door: { t: 'Wikipedia: "The Door" (season 6, episode 5)', u: 'https://en.wikipedia.org/wiki/The_Door_(Game_of_Thrones)' },
  jojen: { t: "Watchers on the Wall: Bran's Future and the Fate of Jojen Reed", u: 'https://watchersonthewall.com/theories-ice-fire-brans-future-fate-jojen-reed' },
};
const CAVE_PLACES = [
  // on the hill
  { id: 'cv-great-weirwood', also: ['heart tree', 'giant weirwood', 'raven tree'], glyph: 'wood', name: 'The great weirwood', what: 'One huge tree with a face', at: onSheet(30, -292), r: 186, v: 126, keep: [-34, 74, 34, 142], tier: 1, lab: 'r', tag: 'show', group: 'On the hill',
    blurb: "In the TV show one huge old weirwood with a carved face crowns the hill, and its roots run down into the cave. The one painted here follows the show.",
    note: "The books have no single giant tree. The way in lies among several weirwoods, and Bran believes a whole grove grows above the caves.",
    src: [CV.still, CV.show, CV.cave] },
  { id: 'cv-grove', also: ['weirwoods'], glyph: 'wood', name: 'The weirwood grove', what: 'White trees on the hill', at: onSheet(-306, -188), r: 104, v: 46, tier: 2, lab: 'l', tag: 'canon', group: 'On the hill',
    blurb: "Weirwoods stand on both sides of the way in. Down in the dark, among all the roots, Bran believes a whole grove of them is growing over his head.",
    spot: "How many there are, and where each one stands, is a guess.", guess: 1, src: [CV.cave] },
  { id: 'cv-stones', also: ['standing stones'], glyph: 'peak', name: 'The rough stones', what: 'Standing stones in the snow', at: onSheet(-168, -98), r: 74, v: 38, tier: 2, lab: 'b', tag: 'show', group: 'On the hill',
    blurb: "Four rough stones stand in the snow around the tree in the show's pictures. The summaries of the book's account don't mention them.",
    src: [CV.still, CV.cave] },
  { id: 'cv-cleft', also: ['entrance', 'cave mouth', 'wards'], glyph: 'peak', name: 'The cleft', what: 'The way in', at: onSheet(104, -62), r: 34, v: 34, tier: 1, lab: 'r', tag: 'canon', group: 'On the hill',
    blurb: "A narrow crack halfway up a wooded hill, between weirwoods. There are wards on it, and no dead thing can pass them. In the show the dead who try fall to pieces.",
    note: "In the books and in the show Leaf, one of the children of the forest, comes out to save Bran's company and brings them in.",
    spot: "Halfway up and among weirwoods is from the books. In the show the dark mouth lies in the rocks below the tree. Which way it faces is a guess.", guess: 1, src: [CV.cave, CV.show, CV.still] },
  { id: 'cv-ledge', also: ['cliff', 'hodor', 'meera', 'jojen', 'summer'], glyph: 'peak', name: 'The first sight of the tree', what: 'A ledge across from the hill', at: onSheet(-486, -46), r: 74, v: 28, tier: 2, lab: 't', tag: 'show', group: 'On the hill',
    blurb: "At the end of season 4 Bran, Hodor, Meera, Jojen and the direwolf Summer come out on a ledge and see the tree at last, with the sun low behind it.",
    spot: "The ledge is from the show. How far it is from the hill, and on which side, is a guess.", guess: 1, src: [CV.still] },
  { id: 'cv-wights', also: ['wights', 'the dead'], glyph: 'tale', name: 'The dead under the snow', what: 'Where the wights wait', at: onSheet(-118, 0), r: 130, v: 13, tier: 2, lab: 'b', tag: 'canon', group: 'On the hill',
    blurb: "The dead rise from the snow and fall on Bran's company a few steps from the cleft. Afterwards most of them lie buried again, still waiting outside while Bran learns below.",
    note: "In the show Jojen is stabbed here and dies in the snow. In the books he gets inside alive.", src: [CV.cave, CV.show] },
  { id: 'cv-coldhands', also: ['cold hands'], glyph: 'folk', name: 'Where Coldhands stops', what: 'The dead ranger who cannot go in', at: onSheet(-322, -8), r: 15, v: 18, tier: 3, lab: 'l', tag: 'canon', group: 'On the hill',
    blurb: "A dead man in the black of the Night's Watch led Bran all the way here, with ravens round him. The wards let no dead man through, not even this one, so he stays outside.",
    src: [CV.cold, CV.cave] },
  { id: 'cv-back-door', also: ['sinkhole', 'back way'], glyph: 'peak', name: 'The back door', what: 'A sinkhole three leagues north', at: onSheet(452, -318), r: 38, v: 21, tier: 2, lab: 'b', tag: 'canon', group: 'On the hill',
    blurb: "The caves have a second way in, three leagues to the north, down a sinkhole.",
    spot: "It is drawn far too near, so that both fit on one sheet.", src: [CV.cave] },
  // inside the hill
  { id: 'cv-tunnels', also: ['passages', 'roots'], glyph: 'peak', name: 'The root tunnels', what: 'The first way down', at: onSheet(-24, 62), r: 62, v: 11, tier: 2, lab: 'b', tag: 'canon', group: 'Inside the hill',
    blurb: "Cramped, twisting passages where white weirwood roots push through the walls and the roof. Side ways branch off, and shafts drop away into the dark.", src: [CV.cave] },
  { id: 'cv-echo', also: ['great hall', 'stalactites'], glyph: 'peak', name: 'The echoing cavern', what: 'A hall of hanging stone', at: onSheet(-272, 114), r: 126, v: 54, tier: 1, lab: 'b', tag: 'canon', group: 'Inside the hill',
    blurb: "The passage opens into a cavern as large as the great hall of Winterfell. Stone teeth hang from the roof and rise from the floor, and every sound comes back.", src: [CV.cave] },
  { id: 'cv-bones', also: ['skulls', 'niches'], glyph: 'tale', name: 'The bone passage', what: 'Old bones and skulls in niches', at: onSheet(-252, 224), r: 116, v: 20, tier: 2, lab: 'b', tag: 'canon', group: 'Inside the hill',
    blurb: "The floor is littered with bones: birds and beasts, but also children of the forest and giants. Skulls of many kinds look out from niches in the stone.", src: [CV.cave] },
  { id: 'cv-bats', also: ['bat skeletons'], glyph: 'tale', name: 'The giant bats', what: 'Skeletons on the roof', at: onSheet(-470, 266), r: 80, v: 42, tier: 2, lab: 'b', tag: 'canon', group: 'Inside the hill',
    blurb: "In one place the skeletons of giant bats still hang upside down from the roof.", src: [CV.cave] },
  { id: 'cv-singers', also: ['children of the forest', 'leaf', 'greenseers'], glyph: 'folk', name: 'The singers in their nests', what: 'Children of the forest, dreaming', at: onSheet(312, 120), r: 98, v: 46, tier: 1, lab: 't', tag: 'canon', group: 'Inside the hill',
    blurb: "Singers sit enthroned in nests of weirwood root. They look dead until Bran comes near and their eyes open.",
    note: "More than sixty of their people still live in these caves. Leaf, who speaks the Common Tongue, is one of them.", src: [CV.cave, S.cotf] },
  { id: 'cv-sleep', also: ['food', 'blood stew', 'mushrooms'], glyph: 'town', name: 'Where Bran sleeps', what: 'A small chamber with a fire', at: onSheet(-22, 194), r: 36, v: 20, tier: 3, lab: 't', tag: 'canon', group: 'Inside the hill',
    blurb: "Bran and his friends live in the caves for a long time. They eat mushrooms of a hundred kinds, blind white fish, goat's cheese, and a blood stew nearly every day.", src: [CV.cave] },
  // in the great cavern
  { id: 'cv-great-cavern', also: ['throne room'], glyph: 'peak', name: 'The great cavern', what: 'The deepest hall', at: onSheet(-40, 300), r: 74, v: 36, dot: 1, tier: 1, lab: 't', tag: 'canon', group: 'In the great cavern',
    blurb: "The way drops steeply to a cavern that opens on a black abyss. This is where the three-eyed crow sits, with ravens in the dark above him.", src: [CV.cave] },
  { id: 'cv-throne', also: ['three eyed raven', '3 eyed raven', 'brynden rivers', 'bloodraven', 'last greenseer'], glyph: 'folk', name: 'The three-eyed crow', what: 'Lord Brynden on his weirwood throne', at: onSheet(212, 332), r: 52, v: 54, tier: 1, lab: 'r', tag: 'canon', group: 'In the great cavern',
    blurb: "A pale lord in rotting black sits in a throne of woven weirwood roots that have grown into his body. He has one red eye. He was Brynden Rivers, called Bloodraven, and once Lord Commander of the Night's Watch.",
    note: "The show calls him the Three-Eyed Raven.", src: [CV.crow, CV.cave] },
  { id: 'cv-seat', also: ['brans throne'], glyph: 'folk', name: "Bran's seat", what: 'A smaller throne of roots', at: onSheet(136, 356), r: 26, v: 28, tier: 2, lab: 't', tag: 'canon', group: 'In the great cavern',
    blurb: "The children made Bran a weirwood throne of his own beside Lord Brynden's, with grey moss to sit on and warm furs. Here he learns to look through the eyes of the trees.", src: [CV.cave] },
  { id: 'cv-bridge', also: ['abyss', 'natural bridge'], glyph: 'peak', name: 'The stone bridge', what: 'A natural bridge over the abyss', at: onSheet(22, 374), r: 70, v: 10, tier: 2, lab: 't', tag: 'canon', group: 'In the great cavern',
    blurb: "A bridge of living rock crosses the abyss close to the throne. Below it there is only the dark and the sound of the river.", src: [CV.cave] },
  { id: 'cv-river', also: ['sunless sea', 'blind fish'], glyph: 'river', name: 'The black river', what: 'Six hundred feet down', at: onSheet(300, 466), r: 60, v: 12, dot: 1, tier: 1, lab: 't', tag: 'canon', group: 'In the great cavern',
    blurb: "A swift river runs at the bottom of the abyss, six hundred feet below. Leaf says it flows on down to a sea that never sees the sun. The blind white fish they eat come from it.",
    spot: "Drawn much closer than six hundred feet. Where it goes is not known.", src: [CV.cave] },
  // tales and guesses
  { id: 'cv-paste', also: ['jojen paste', 'weirwood paste'], name: 'What was in the paste?', what: 'Reader theory', at: onSheet(196, 412), r: 11, icon: 'bowl', tier: 2, lab: 'r', tag: 'theory', group: 'Tales and guesses',
    blurb: "The children give Bran a white paste of weirwood seeds with red veins that look like blood by torchlight. Many readers fear that it was blood, and that it was Jojen's.",
    note: "The clues are Jojen's dark mood, the blood stew and the bones in the caves. Nothing in the books confirms it.", src: [CV.jojen, CV.paste] },
  { id: 'cv-door', also: ['hodor', 'season 6', 'night king'], glyph: 'tale', name: 'Hold the door', what: 'How the cave falls in the show', at: onSheet(482, 156), r: 26, v: 22, tier: 2, lab: 'r', tag: 'show', group: 'Tales and guesses',
    blurb: "In season 6 the Night King touches Bran in a vision, and that mark lets the dead into the cave. The raven, the children and Summer die. Hodor holds the back door shut so that Meera can get Bran away.",
    note: "Nothing like it has happened in the books so far.", src: [CV.door, CV.show] },
];
// ---------- Winterfell: its named places ----------
// One plain list, so the map, the search and the notes all read the same thing. Every entry joins PLACES with site:'winterfell'.
// at: [east, south, height] on the castle plan, in the plan's own units (roughly feet from the middle of the castle); r: half its width there.
// what: what it is, in a few words. tag: canon | legend | theory | fan | show. spot: what the sources fix about where it stands, and what is a guess (guess:1).
// tier: 1 is named at once, 2 a little closer, 3 closer still. x and y (map units) are worked out below from `at`.
const WA = AW, WS = {
  castle: { t: 'A Wiki of Ice and Fire: Winterfell', u: WA + 'Winterfell' },
  conc: { t: 'Westeros.org, the Citadel: Winterfell (book page references)', u: 'https://www.westeros.org/Citadel/Concordance/Section/3.2.1./' },
  first: { t: 'A Wiki of Ice and Fire: First Keep', u: WA + 'First_Keep' },
  broken: { t: 'A Wiki of Ice and Fire: Broken tower', u: WA + 'Broken_tower' },
  bell: { t: 'A Wiki of Ice and Fire: Bell Tower', u: WA + 'Bell_Tower' },
  guards: { t: 'A Wiki of Ice and Fire: Guards Hall', u: WA + 'Guards_Hall' },
  lib: { t: 'A Wiki of Ice and Fire: Library Tower', u: WA + 'Library_Tower' },
  keep: { t: 'A Wiki of Ice and Fire: Great Keep of Winterfell', u: WA + 'Great_Keep_(Winterfell)' },
  hall: { t: 'A Wiki of Ice and Fire: Great Hall of Winterfell', u: WA + 'Great_Hall_of_Winterfell' },
  gods: { t: 'A Wiki of Ice and Fire: Godswood of Winterfell', u: WA + 'Godswood_of_Winterfell' },
  glass: { t: 'A Wiki of Ice and Fire: Glass Gardens', u: WA + 'Glass_Gardens' },
  crypt: { t: 'A Wiki of Ice and Fire: Crypts of Winterfell', u: WA + 'Crypts_of_Winterfell' },
  guest: { t: 'A Wiki of Ice and Fire: Guest House', u: WA + 'Guest_House' },
  east: { t: 'A Wiki of Ice and Fire: East Gate', u: WA + 'East_Gate' },
  hunt: { t: "A Wiki of Ice and Fire: Hunter's Gate", u: WA + "Hunter%27s_Gate" },
  battle: { t: 'A Wiki of Ice and Fire: Battlements Gate', u: WA + 'Battlements_Gate' },
  kitch: { t: 'A Wiki of Ice and Fire: Kitchens of Winterfell', u: WA + 'Kitchens_of_Winterfell' },
  main: { t: 'A Wiki of Ice and Fire: Main gates of Winterfell', u: WA + 'Main_gates_of_Winterfell' },
  town: { t: 'A Wiki of Ice and Fire: Winter town', u: WA + 'Winter_town' },
  turret: { t: "A Wiki of Ice and Fire: Maester Luwin's turret", u: WA + "Maester_Luwin%27s_turret" },
  sept: { t: "A Wiki of Ice and Fire: Lady Catelyn's sept", u: WA + "Lady_Catelyn%27s_sept" },
  vermax: { t: 'A Wiki of Ice and Fire: Vermax', u: WA + 'Vermax' },
  rMine: { t: 'r/asoiaf: a dead volcano and obsidian under the crypts', u: RD + '278tdc/' },
  rDen: { t: "r/asoiaf: the First Keep as the cap on a dragon's den", u: RD + '5054uy/' },
  rLib: { t: "r/asoiaf: the Library Tower's missing ground floor", u: RD + '8nu7pj/' },
  show: { t: 'Game of Thrones, season 8, episode 3: "The Long Night"', u: '' },
  city: { t: 'A fan map of Winterfell as a walled city, by eldirectorcharro', u: '' },
};
const WINTERFELL_PLACES = [
  // the heart of the castle
  { id: 'wf-great-keep', also: ["lord's chambers", "catelyn's room"], name: 'The Great Keep', what: "The lord's own castle", at: [66, -14, 46], r: 58, v: 62, tier: 1, tag: 'canon', group: 'In the castle',
    blurb: "The innermost castle, where the Starks live. It stands over hot springs, and the hot water is led through its walls, so the rooms stay warm in the worst winter. Catelyn's bedroom is the warmest of all.",
    spot: "The books join it to the armoury by a covered bridge and to the Great Hall by a gallery. Its shape and size here are a guess.", guess: 1, src: [WS.keep, WS.conc] },
  { id: 'wf-great-hall', also: ["feast hall"], name: 'The Great Hall', what: 'Hall for feasts and judgement', at: [178, 112, 26], r: 50, v: 48, tier: 1, tag: 'canon', group: 'In the castle',
    blurb: "A long grey stone hall with wide doors of oak and iron onto the yard. Eight rows of tables seat five hundred, and the lord comes in by his own door behind the high table.",
    spot: "The doors, the yard and the gallery to the Great Keep are in the books. Which side of the keep it stands on is a guess.", guess: 1, src: [WS.hall, WS.conc] },
  { id: 'wf-first-keep', also: ["gargoyles"], name: 'The First Keep', what: 'The oldest part of the castle', at: [288, -220, 40], r: 54, v: 64, tier: 1, tag: 'canon', group: 'In the castle',
    blurb: "A squat round drum tower ringed with worn gargoyles, empty for centuries. Bran was climbing here when he heard voices, and Jaime Lannister pushed him from one of its windows.",
    note: "The histories say it has been rebuilt many times. One maester worked out that its round shape must date from after the Andals came.",
    spot: "The books put it past the Guards Hall, with the lichyard and the crypts at its foot and the Broken Tower on its north side. That this is the north-east corner is a guess most fan plans share.", guess: 1, src: [WS.first, WS.conc] },
  { id: 'wf-broken-tower', also: ["burned tower"], glyph: 'ruin', name: 'The Broken Tower', what: 'A burned watchtower', at: [308, -300, 70], r: 26, v: 46, tier: 1, lab: 'r', tag: 'canon', group: 'In the castle',
    blurb: "Once the tallest watchtower in Winterfell. Lightning set it on fire a century before Ned Stark was born, the top third fell in, and nobody rebuilt it. Crows nest in the ruin, and Bran used to climb up to feed them.",
    note: "In the TV show Bran is pushed from this tower. In the books it happens at the First Keep next door.",
    spot: "It leans close to the First Keep's north side in the books, so this spot follows from the First Keep's.", src: [WS.broken, WS.conc] },
  { id: 'wf-bell-tower', name: 'The Bell Tower', what: "Tower for the castle's bell", at: [172, -92, 74], r: 20, v: 56, tier: 2, lab: 't', tag: 'canon', group: 'In the castle',
    blurb: "It holds the castle's bell. A covered bridge runs from its fourth floor to the second floor of the rookery.",
    spot: "Bran sees it from his window, in front of the First Keep. The exact spot is a guess.", guess: 1, src: [WS.bell, WS.conc] },
  { id: 'wf-rookery', also: ["rookery", "ravens", "maester"], name: "Maester Luwin's turret", what: 'The rookery and the maester’s rooms', at: [246, -62, 44], r: 19, v: 44, tier: 2, lab: 'r', tag: 'canon', group: 'In the castle',
    blurb: "The maester works here under the ravens, with a balcony over the yard and a far-eye for the stars.",
    spot: "The bridge from the Bell Tower fixes the two together. The rest is a guess.", guess: 1, src: [WS.turret, WS.bell] },
  { id: 'wf-library', also: ["library", "books"], name: 'The Library Tower', what: 'A tower of old books', at: [-128, 196, 40], r: 25, v: 46, tier: 1, tag: 'canon', group: 'In the castle',
    blurb: "More than a hundred books, some of them very rare, reached by steep stone steps that curl around the outside. A hired killer set it on fire to draw the guards away from Bran's bed.",
    note: "Readers noticed that nobody ever mentions a door or a room at ground level, and wonder what is down there. Bran later sees a steaming lake under the cracked tower.",
    spot: "The books place it across the yard from the Great Keep. Which way across is a guess.", guess: 1, src: [WS.lib, WS.rLib] },
  { id: 'wf-guards-hall', also: ["barracks"], name: 'The Guards Hall', what: 'Barracks', at: [66, -168, 24], r: 76, v: 30, tier: 2, lab: 't', tag: 'canon', group: 'In the castle',
    blurb: "Home of the household guard. Its long roof was one leg of Bran's secret way across the castle.",
    spot: "Between the armoury and the First Keep, as Bran's climb describes it.", src: [WS.guards, WS.conc] },
  { id: 'wf-armoury', also: ["armory", "forge", "smithy", "mikken"], name: 'The Armoury and forge', what: "Mikken's smithy", at: [-62, -92, 26], r: 34, v: 36, tier: 2, lab: 't', tag: 'canon', group: 'In the castle',
    blurb: "A square building with Mikken's forge inside. Jon and Arya watched the boys at sword practice from a window in the covered bridge that joins it to the Great Keep.",
    spot: "Next to the godswood, because Bran steps from a tree onto its roof.", src: [WS.conc, WS.castle] },
  { id: 'wf-yard', also: ["training yard", "courtyard", "well"], glyph: 'land', name: 'The Yard', what: 'Practice yard and well', at: [-44, 176, 0], r: 30, dot: 1, tier: 2, lab: 'b', tag: 'canon', group: 'In the castle',
    blurb: "Where Ser Rodrik Cassel teaches the boys to fight, and where guests ride in.",
    spot: "The Great Hall's doors, the armoury bridge and the maester's balcony all look onto a yard. The books may mean more than one.", guess: 1, src: [WS.conc, WS.castle] },
  { id: 'wf-guest-house', name: 'The Guest House', what: 'Lodgings', at: [-84, 38, 24], r: 40, v: 36, tier: 2, lab: 'r', tag: 'canon', group: 'In the castle',
    blurb: "Rooms for visitors. Three hot pools lie under its windows, and moss grows on its warm walls.",
    spot: "Across the godswood from the heart tree, the books say. Which side that is, is a guess.", guess: 1, src: [WS.guest, WS.conc] },
  { id: 'wf-glass-gardens', also: ["greenhouse", "hothouse", "winter roses"], glyph: 'wood', name: 'The Glass Gardens', what: 'Hothouses', at: [350, 40, 10], r: 54, v: 34, tier: 1, lab: 'b', tag: 'canon', group: 'In the castle',
    blurb: "Glasshouses with green and yellow panes, warmed by the hot springs, where food and flowers grow through the longest winter. The winter roses in the song of Bael the Bard came from here.",
    spot: "The books only say you can see them from the lord's rooms and from the top of the First Keep. This side of the castle is a guess.", guess: 1, src: [WS.glass, WS.conc] },
  { id: 'wf-sept', also: ["temple"], name: "Catelyn's sept", what: 'A small temple of the Seven', at: [296, 152, 26], r: 21, v: 30, tier: 2, lab: 'r', tag: 'canon', group: 'In the castle',
    blurb: "A little sept with seven walls that Ned built for his southern wife, in a castle that keeps the old gods.",
    spot: "The books never say where it stands. This spot is a guess.", guess: 1, src: [WS.sept, WS.conc] },
  { id: 'wf-kitchens', also: ["cookhouse"], name: 'The Kitchens', what: 'A round cookhouse', at: [-236, 128, 20], r: 34, v: 34, tier: 2, lab: 'b', tag: 'canon', group: 'In the castle',
    blurb: "The castle's cooking is done in a round building of its own, under Gage the cook.",
    spot: "Its shape is in the books, and so is its place near the Hunter's Gate. The exact spot is a guess.", guess: 1, src: [WS.kitch, WS.conc] },
  { id: 'wf-stables', also: ["horses", "hodor"], name: 'The Stables', what: 'Thatched stables', at: [-366, 180, 14], r: 34, v: 46, tier: 2, lab: 'b', tag: 'canon', group: 'In the castle',
    blurb: "Low thatched stables, where Hodor works.",
    spot: "Inside the west wall, the books say.", src: [WS.conc, WS.castle] },
  { id: 'wf-kennels', also: ["dogs"], name: 'The Kennels', what: 'Home of the hunting dogs', at: [-338, 98, 8], r: 42, v: 17, tier: 3, lab: 't', tag: 'canon', group: 'In the castle',
    blurb: "The hunting hounds live here, under Farlen the kennelmaster.",
    spot: "Near the Hunter's Gate, with the kitchens. The exact spot is a guess.", guess: 1, src: [WS.hunt, WS.conc] },
  // the wood
  { id: 'wf-godswood', also: ["old gods"], glyph: 'wood', name: 'The Godswood', what: 'Three acres of ancient forest', at: [-330, -20, 10], r: 26, dot: 1, tier: 1, lab: 'b', tag: 'canon', group: 'The godswood',
    blurb: "A dark old wood of oak, ironwood and sentinel pine that stood here before the castle did. The walls simply grew up around it.",
    spot: "Walled, with an iron gate, and with a tree that touches the armoury roof. North-west is where most fan plans put it.", guess: 1, src: [WS.gods, WS.conc] },
  { id: 'wf-heart-tree', also: ["weirwood"], glyph: 'wood', name: 'The Heart Tree', what: 'A weirwood older than the castle', at: [-262, -152, 38], r: 30, v: 34, tier: 1, lab: 't', tag: 'canon', group: 'The godswood',
    blurb: "A bone-white weirwood with dark red leaves and a long sad face, standing over a black pool. Ned Stark cleans his greatsword Ice here after he has had to use it.",
    spot: "At the centre of the godswood, the books say.", src: [WS.gods, WS.conc] },
  { id: 'wf-hot-pools', also: ["hot springs"], glyph: 'water', name: 'The Hot Pools', what: 'Three warm springs', at: [-160, 10, 0], r: 24, v: 24, tier: 2, lab: 'l', tag: 'canon', group: 'The godswood',
    blurb: "Three small steaming pools in the godswood, fed from under the castle. There are more in a dozen small courtyards, where the ground never freezes.",
    spot: "Under the Guest House windows, the books say.", src: [WS.gods, WS.guest] },
  // the dead
  { id: 'wf-crypts', also: ["lyanna's tomb", "tombs", "kings of winter"], name: 'The Crypts', what: 'Tombs of the Kings of Winter', at: [300, -148, 6], r: 12, v: 14, tier: 1, lab: 'b', tag: 'canon', group: 'The dead',
    blurb: "A slanting ironwood door leads down a twisting stair to vaults larger than the castle above. Stone kings sit in rows with iron swords across their laps and stone direwolves at their feet, the oldest in the deepest dark.",
    note: "The lowest level is said to have partly fallen in.",
    spot: "The door is near the First Keep and the lichyard. How far the vaults run is not known, so they are not drawn.", src: [WS.crypt, WS.conc] },
  { id: 'wf-lichyard', also: ["graveyard", "cemetery"], name: 'The Lichyard', what: 'A graveyard', at: [366, -136, 0], r: 38, v: 34, tier: 2, lab: 'b', tag: 'canon', group: 'The dead',
    blurb: "Old leaning stones where the Kings of Winter buried their faithful servants.",
    spot: "In the shadow of the First Keep, the books say.", src: [WS.first, WS.conc] },
  // walls and gates
  { id: 'wf-inner-wall', also: ["walls"], glyph: 'wall', name: 'The Inner Wall', what: 'A hundred feet of granite', at: [326, 250, 26], r: 16, dot: 1, tier: 3, lab: 'r', tag: 'canon', group: 'Walls and gates',
    blurb: "The higher of the two walls, a hundred feet tall, with more than thirty watch turrets. A tunnel inside it lets you walk from the south gate to the north gate without being seen.",
    note: "One history says the castle was once a set of linked ring forts, which is why this wall bulges round the oldest part.",
    spot: "Its course is a guess.", guess: 1, src: [WS.castle, WS.conc] },
  { id: 'wf-outer-wall', also: ["walls"], glyph: 'wall', name: 'The Outer Wall', what: 'Eighty feet of granite', at: [452, 318, 26], r: 16, dot: 1, tier: 3, lab: 'b', tag: 'canon', group: 'Walls and gates',
    blurb: "The second wall, eighty feet tall. The taller inner wall stands behind it, so defenders on the second can shoot over the first.",
    spot: "Its course is a guess.", guess: 1, src: [WS.castle, WS.conc] },
  { id: 'wf-moat', also: ["ditch"], glyph: 'water', name: 'The Moat', what: 'A wide moat between the walls', at: [184, 364, 0], r: 16, dot: 1, tier: 3, lab: 'r', tag: 'canon', group: 'Walls and gates',
    blurb: "A wide moat lies between the two walls, so whoever climbs the first wall is still outside the castle.",
    spot: "Between the walls, the books say.", src: [WS.castle, WS.conc] },
  { id: 'wf-main-gate', also: ["south gate", "drawbridge"], glyph: 'wall', name: 'The Main Gate', what: 'South gate and drawbridge', at: [32, 448, 30], r: 60, v: 52, tier: 1, lab: 'l', tag: 'canon', group: 'Walls and gates',
    blurb: "Two huge round towers flank an arched gate with a drawbridge. Outside lies the market square of the winter town.",
    spot: "The books speak of a main gate and of a south gate. Drawing them as one is a guess.", guess: 1, src: [WS.main, WS.conc] },
  { id: 'wf-north-gate', glyph: 'wall', name: 'The North Gate', what: 'Gate towards the Wall', at: [-14, -436, 30], r: 50, v: 34, tier: 2, lab: 't', tag: 'canon', group: 'Walls and gates',
    blurb: "The far end of the tunnel through the inner wall.",
    spot: "On the north side. The exact spot is a guess.", guess: 1, src: [WS.conc, WS.castle] },
  { id: 'wf-east-gate', also: ["kingsroad gate"], glyph: 'wall', name: 'The East Gate', what: 'Gate to the kingsroad', at: [566, 76, 28], r: 30, v: 52, tier: 2, lab: 'l', tag: 'canon', group: 'Walls and gates',
    blurb: "It opens towards the kingsroad and may be the one the books also call the Kingsroad Gate.",
    spot: "On the east side. The exact spot is a guess.", guess: 1, src: [WS.east, WS.conc] },
  { id: 'wf-hunters-gate', also: ["west gate"], glyph: 'wall', name: "The Hunter's Gate", what: 'Gate to the wolfswood', at: [-560, 82, 28], r: 30, v: 52, tier: 1, lab: 'r', tag: 'canon', group: 'Walls and gates',
    blurb: "It opens straight onto the fields, so hunters can reach the wolfswood without riding through the winter town.",
    spot: "Close to the kennels and the kitchens. The west side is a guess that fits both the stables and the wood.", guess: 1, src: [WS.hunt, WS.conc] },
  { id: 'wf-battlements-gate', also: ["postern"], glyph: 'wall', name: 'The Battlements Gate', what: 'A small back door', at: [-200, 312, 20], r: 20, v: 18, tier: 3, lab: 'b', tag: 'canon', group: 'Walls and gates',
    blurb: "A small gate in the inner wall only, with its own little drawbridge over the moat. It leads to the outer battlements and not to the land outside.",
    spot: "The books never say which side it is on. This spot is a guess.", guess: 1, src: [WS.battle, WS.conc] },
  // outside
  { id: 'wf-winter-town', glyph: 'town', name: 'The winter town', what: 'Log and stone houses', at: [452, 634, 0], r: 26, dot: 1, tier: 1, lab: 'b', tag: 'canon', group: 'Outside the walls',
    blurb: "Rows of small neat houses with muddy streets. In summer only one in five is lived in. When the snow comes the farmers move in, and it fills to bursting.",
    spot: "At the main gate, beside the kingsroad. The streets here are made up.", guess: 1, src: [WS.town, WS.conc] },
  { id: 'wf-market', also: ["market"], glyph: 'town', name: 'Market square', what: 'Wooden stalls and a well', at: [26, 612, 0], r: 34, v: 22, tier: 2, lab: 'l', tag: 'canon', group: 'Outside the walls',
    blurb: "Merchants' stalls around a well. Ser Rodrik's army met Theon here and was betrayed by the men of the Dreadfort.",
    spot: "Outside the main gate, the books say.", src: [WS.town, WS.main] },
  { id: 'wf-smoking-log', also: ["tavern", "inn", "alehouse"], glyph: 'town', name: 'The Smoking Log', what: 'Alehouse and inn', at: [112, 546, 12], r: 26, v: 19, tier: 2, lab: 'r', tag: 'canon', group: 'Outside the walls',
    blurb: "The winter town's alehouse. Tyrion slept at an inn in the town, not in the castle, after Robb gave him a cold welcome.",
    spot: "Somewhere in the winter town. The exact spot is a guess.", guess: 1, src: [WS.town] },
  { id: 'wf-kingsroad', glyph: 'trip', name: 'The kingsroad', what: 'The road to the Wall', at: [728, -40, 0], r: 12, dot: 1, tier: 2, lab: 'l', tag: 'canon', group: 'Outside the walls',
    blurb: "South to King's Landing, north to Castle Black.",
    spot: "Past the castle and the town, the books say.", src: [WS.town, WS.castle] },
  { id: 'wf-wolfswood', glyph: 'wood', name: 'The wolfswood', what: 'The great forest', at: [-752, 262, 0], r: 12, dot: 1, tier: 2, lab: 'r', tag: 'canon', group: 'Outside the walls',
    blurb: "The great forest of the North begins here and stretches far to the west.",
    spot: "The books put it two miles off. It is drawn much closer so that both fit.", src: [WS.town, WS.castle] },
  // tales and guesses
  { id: 'wf-dragon-below', name: 'A dragon asleep below?', what: 'A tale of the winter town', at: [96, 236, 0], r: 12, icon: 'dragon', tier: 2, lab: 'r', tag: 'legend', group: 'Tales and guesses',
    blurb: "Some people in the winter town say a dragon sleeps under the castle, and that its breath keeps the springs hot.",
    spot: "Under the castle, wherever that may be.", im: 1, src: [WS.town, WS.castle] },
  { id: 'wf-vermax-eggs', name: "Vermax's eggs?", what: "A fool's story", at: [346, -186, 0], r: 11, icon: 'egg', tier: 3, lab: 'r', tag: 'legend', group: 'Tales and guesses',
    blurb: "The court fool Mushroom claimed that Prince Jacaerys's dragon Vermax left a clutch of eggs deep in the crypts, where the hot springs come close to the walls.",
    note: "The maester who wrote the history down thought it was nonsense.",
    spot: "Deep in the crypts. The mark only shows the way down.", im: 1, src: [WS.vermax, WS.crypt] },
  { id: 'wf-bael', name: 'Bael the Bard hid here', what: 'A song of the free folk', at: [330, -30, 0], r: 11, icon: 'harp', tier: 3, lab: 'r', tag: 'legend', group: 'Tales and guesses',
    blurb: "A wildling king came to Winterfell dressed as a singer and vanished with the lord's daughter. They had never left: they hid with the dead in the crypts, and their son became Lord Stark.",
    note: "Ygritte tells it to Jon as the truth. He had never heard it at home.",
    spot: "Down in the crypts, which the books say are larger than the castle itself.", im: 1, src: [WS.crypt] },
  { id: 'wf-den', name: "Built over a dragon's den?", what: 'Reader theory', at: [234, -268, 0], r: 11, icon: 'cave', tier: 3, lab: 'l', tag: 'theory', group: 'Tales and guesses',
    blurb: "Why is the oldest tower fat, round and full of gargoyles? One reader thinks the First Keep was built as a lid on something large and hot.",
    note: "Fun, but nothing in the books says so.", spot: "Under the First Keep, in the theory.", im: 1, src: [WS.rDen, WS.first] },
  { id: 'wf-volcano', name: 'A dead volcano?', what: 'Reader theory', at: [-300, 270, 0], r: 11, icon: 'flame', tier: 3, lab: 'r', tag: 'theory', group: 'Tales and guesses',
    blurb: "Hot springs need heat. Readers guess that Winterfell sits on an old volcano, with dragonglass in the rock below the crypts, ready for a war against the Others.",
    note: "The hot springs are in the books. The dragonglass is a guess.", spot: "Under the whole castle, in the theory.", im: 1, src: [WS.rMine] },
  { id: 'wf-horn', name: 'The Horn of Winter?', what: 'Reader theory', at: [-34, -210, 0], r: 11, icon: 'horn', tier: 3, lab: 'b', tag: 'theory', group: 'Tales and guesses',
    blurb: "Mance Rayder dug up graves in the Frostfangs and never found the horn that wakes giants. A popular guess is that it lies in the lowest crypt, under the feet of the first Starks.",
    spot: "Somewhere in the crypts, in the theory. They are larger than the castle itself.", im: 1, src: [S.horn, WS.crypt] },
  { id: 'wf-night-king', name: 'Where the Night King falls', what: 'Only in the TV show', at: [-206, -112, 0], r: 11, icon: 'eye', tier: 2, lab: 'r', tag: 'show', group: 'Tales and guesses',
    blurb: "In the show Bran waits under the heart tree as bait, and Arya kills the Night King here with a dagger of Valyrian steel.",
    note: "There is no Night King like this in the books.", spot: "By the heart tree, as in the episode.", src: [WS.show] },
  { id: 'wf-walled-city', name: 'A walled city?', what: 'From a fan map', at: [640, 520, 0], r: 11, icon: 'temple', tier: 2, lab: 'l', tag: 'fan', group: 'Tales and guesses',
    blurb: "One fan map draws Winterfell as a great walled city, with named districts and markets all around the castle.",
    note: "In the books there is only the castle and the small winter town at its gate.", spot: "All around the castle, on that map.", im: 1, src: [WS.city] },
];
PIC.egg = { f: ['M9 3.2C12.6 3.4 15 9.4 14.8 13.6C14.6 17.4 12.2 19.6 9 19.4C5.8 19.4 3.4 17.2 3.4 13.4C3.4 9.2 5.8 3.2 9 3.2Z', 'M17 8.6C19.6 9 21.4 12.8 21.2 15.8C21 18.4 19.2 20 16.8 19.8C15.8 19.8 15 19.4 14.4 18.8C16 17 16.6 13.4 15 10C15.6 9 16.2 8.6 17 8.6Z'], s: ['M2 21.4C8 22.4 16 22.4 22 21.2'] };
PIC.harp = { f: ['M4.2 21.6C3.4 14 4.4 7.6 7.4 2.4C9.6 1.6 11.2 2.6 11.8 4.4C13.6 7.6 16.6 7.2 19.6 5.4L20.8 7.6C16.8 10.4 12.8 10.2 10.2 6.8L9.4 5.2C7.2 9.4 6.4 14.6 6.8 19.4L19 8.8L20.4 10.4L7.4 21.8Z'], s: ['M9.2 8.4L9 17.4M11.6 9.8L11.4 15.4M14 10.2L13.9 13'] };
// ---------- close-ups: a place painted in full, that opens when you zoom in on it ----------
// s: map units per plan unit. box: what the opening view shows, sheet: the whole painting (both in plan units, seen from above at an angle).
// To add another castle: give it a plan like WF, a list like WINTERFELL_PLACES, and one line here.
// on: the point of the painting that lies on the place's own mark (its middle if left out). mark: how far round the mark a press still counts, in map units.
// short and outer are for the notes: how to say where a part is, and which group lies outside. enter and go are the words on the page's buttons. tv: parts from the show belong to this painting, so they are always named.
export const SITES = [
  { id: 'winterfell', name: 'Winterfell', s: .0268, plan: WF, places: WINTERFELL_PLACES, box: [-610, -385, 610, 435], small: [-330, -330, 370, 330], sheet: WF.fade, half: 578, outer: 'Outside the walls', enter: 'Go inside the walls', go: 'Inside Winterfell',
    lead: 'The books describe Winterfell in pieces and never give a plan. Each note says what is known about a place and what is a guess.' },
  { id: 'three-eyed-crow', name: 'Cave of the three-eyed crow', s: .04, on: [30, -262], plan: CAVE, places: CAVE_PLACES, box: [-575, -462, 575, 500], small: [-330, -450, 330, 480], sheet: CAVE.fade, half: 600, mark: 8, tv: 1,
    short: 'the cave', outer: 'On the hill', away: 'on the hill above the cave', enter: 'Go into the hill', go: "Inside the raven's cave",
    lead: "The books tell the way down in order but never give a plan, so how it all fits together is a guess. The great tree, the stones and the ledge come from the TV show." },
];
// the named parts of every close-up, in the same shape as PLACES, for the search and the notes
export const PARTS = [];
export const findPlace = id => PLACES.find(p => p.id === id) || PARTS.find(p => p.id === id);
for (const s of SITES) {
  const host = PLACES.find(p => p.id === s.id); s.x = host.x - (s.on ? s.on[0] * s.s : 0); s.y = host.y - (s.on ? s.on[1] * s.s : 0); host.close = s.id; host.enter = s.enter;
  s.map = b => [s.x + b[0] * s.s, s.y + b[1] * s.s, s.x + b[2] * s.s, s.y + b[3] * s.s]; s.B = s.map(s.sheet);
  for (const p of s.places) { const q = kp(p.at[0], p.at[1], p.at[2]);
    PARTS.push(Object.assign(p, { site: s.id, x: s.x + q[0] * s.s, y: s.y + q[1] * s.s, kind: p.icon ? 'lore' : 'part', k: host.k, region: s.short || s.name, always: !!s.tv && p.tag === 'show', rank: p.tier, t: [0, 0, 22, 40][p.tier] })); if (p.icon) ICON[p.id] = p.icon; }
}
const placed = p => { const s = SITES.find(q => q.id === p.site); return p.group === s.outer ? { where: s.away || 'outside ' + s.name } : s.short ? { where: 'inside ' + s.short } : {}; };
// the same parts in the shape the search reads (see the top of true-north-search.js)
const FOUND = { legend: ['Legend', 'legend myth tale story'], theory: ['Reader theory', 'theory reddit guess'], fan: ['From a fan map', 'fan map'], show: ['Only in the TV show', 'tv show series hbo'] };
export const DETAILS = PARTS.map(p => ({ id: p.id, name: p.name, what: p.tag === 'canon' ? p.what : FOUND[p.tag][0], inside: p.site, ...placed(p), x: p.x, y: p.y, z: 40, also: p.also || [], words: (FOUND[p.tag] || [, ''])[1], text: [p.blurb, p.note].filter(Boolean).join(' '), tag: p.tag, myth: p.tag !== 'canon' && !p.always, rank: 3.2 + p.tier * .1, glyph: p.glyph || (p.icon ? 'tale' : 'keep') }));
// Everything the map needs to show a close-up. env gives it the live view; nothing here runs unless the view changes or a painting has just been finished.
function createCloseups(env) {
  const { view, night, redraw, alive } = env, mini = {}, plate = {}, busy = {}; // mini and plate hold one painting for each stop of the year
  const at = (store, id, i) => { for (let d = 0; d < 5; d++) for (const k of [i - d, i + d]) if (store[id + k]) return store[id + k]; return null; };
  let tile = null, gen = 0, timer = 0, painting = 0;
  const near = (x, y, slack = 1) => SITES.find(s => Math.abs(x - s.x) < s.half * s.s * slack && Math.abs(y - s.y) < s.half * s.s * .8 * slack) || null;
  const fit = s => { const [mw, mh] = env.size(), b = env.small() ? s.small : s.box; return Math.min(mw / ((b[2] - b[0]) * s.s), mh / ((b[3] - b[1]) * s.s)); };
  const home = s => { const b = env.small() ? s.small : s.box; return { x: s.x + (b[0] + b[2]) / 2 * s.s, y: s.y + (b[1] + b[3]) / 2 * s.s, z: fit(s) }; };
  const veil = z => sstep(env.top() * 1.1, env.top() * 2.4, z), miniA = z => sstep(1.5, 1.95, z), plateA = z => sstep(env.top() * 1.15, env.top() * 2.1, z);
  const paint = async (q, i, store, k, bare) => {
    const key = q.id + i, id = key + '/' + bare; if (store[key] || busy[id]) return; busy[id] = 1; const b = q.sheet;
    const cv = await paintSite(q.plan, night, b[0], b[1], b[2] - b[0], b[3] - b[1], k, () => !alive(), bare, i); busy[id] = 0; if (cv && alive()) { store[key] = cv; redraw(); }
  };
  // the stops a close-up needs now; with the glass out, one more of the others each time round
  const wanted = (s, store) => { const [lo, f, hi] = env.stopAt(), L = f ? [lo, hi] : [lo]; if (env.awake() && L.every(i => store[s.id + i])) { const n = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - lo) - Math.abs(b - lo)).find(i => !store[s.id + i]); if (n !== undefined) L.push(n); } return L; };
  return {
    near, fit, home, veil, get painting() { return !!(timer || painting || Object.values(busy).some(Boolean)); },
    max: s => Math.max(fit(s) * 5, 3.2 / s.s), // as close as the pen lines still look drawn
    mini: s => at(mini, s.id, env.stopAt()[0]) ? miniA(view.z) : 0, reach: p => SITES.find(s => s.id === p.id).mark || 15,
    // small: the castle as it stands on the map. big: the whole painting. fine: the part you are looking at, at full sharpness
    wake() { for (const s of SITES) if (Math.hypot(view.x - s.x, view.y - s.y) * view.z < 1400) { if (view.z > 1.1) for (const i of wanted(s, mini)) paint(s, i, mini, .24 * env.dpr() / 1.5 + .06, 1); if (view.z > 2.4) for (const i of wanted(s, plate)) paint(s, i, plate, .62, 0); } },
    draw(c, s1, tx, ty) {
      const z = view.z; c.setTransform(s1, 0, 0, s1, tx, ty); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const [lo, f, hi] = env.stopAt(), both = (store, s, a) => { const A = at(store, s.id, lo), P = f ? at(store, s.id, hi) : null, B = s.B; for (const [im, q] of [[A, a], [P !== A && P, a * f]]) if (im) { c.globalAlpha = q; c.drawImage(im, B[0], B[1], B[2] - B[0], B[3] - B[1]); } }; // the snow settles as one painting comes in over the other
      for (const s of SITES) { const pa = at(plate, s.id, lo) ? plateA(z) : 0;
        if (at(mini, s.id, lo) && pa < 1) { const a = miniA(z); if (a > 0) both(mini, s, a); }
        if (pa > 0) both(plate, s, pa);
        if (tile && tile.id === s.id && tile.season === env.season() && pa >= 1) { const u = f && !env.still() ? clamp((performance.now() - tile.born) / 240, 0, 1) : 1; c.globalAlpha = u; c.drawImage(tile.cv, tile.x0, tile.y0, tile.w, tile.h); if (u < 1) setTimeout(redraw, 0); } }
      c.globalAlpha = 1;
    },
    // once the view has settled, the window is painted again at the size it is really seen
    sharpen(s) {
      if (!s || !plate[s.id + env.stopAt()[0]] || timer || plateA(view.z) < 1) return; const A = env.seen(), dpr = env.dpr(), k = Math.min(view.z * s.s * dpr, 5), hw = (A[2] - A[0]) / 2, hh = (A[3] - A[1]) / 2, B = s.B;
      const x0 = Math.max(B[0], A[0]), y0 = Math.max(B[1], A[1]), x1 = Math.min(B[2], A[2]), y1 = Math.min(B[3], A[3]); if (x1 <= x0 || y1 <= y0) return;
      if (tile && tile.id === s.id && tile.season === env.season() && tile.k >= k * .9 && tile.k < k * 2.2 && tile.x0 <= x0 + .01 && tile.y0 <= y0 + .01 && tile.x0 + tile.w >= x1 - .01 && tile.y0 + tile.h >= y1 - .01) return; if (painting) { gen++; return; }
      timer = setTimeout(async () => { timer = 0; const g = ++gen; painting = 1; const mx = hw * .12, my = hh * .12, a = Math.max(B[0], x0 - mx), b = Math.max(B[1], y0 - my), w = Math.min(B[2], x1 + mx) - a, h = Math.min(B[3], y1 + my) - b, season = env.season();
        const cv = await paintSite(s.plan, night, (a - s.x) / s.s, (b - s.y) / s.s, w / s.s, h / s.s, k, () => g !== gen || !alive() || env.turning(), 0, season); painting = 0;
        if (cv && g === gen && alive()) tile = { id: s.id, season, born: performance.now(), cv, x0: a, y0: b, w, h, k }; redraw(); }, 160);
    },
    drop() { gen++; tile = null; clearTimeout(timer); timer = 0; },
  };
}
// a small painted view of one part, for its note in the margin
async function paintPart(cv, p, css, dpr, night, season = SEASON_NOW) {
  const s = SITES.find(q => q.id === p.site), W = cv.width = cv.height = Math.round(css * dpr), half = clamp(p.r * 1.35, 34, 80), q = kp(p.at[0], p.at[1], p.at[2]); cv.part = p.id;
  const im = await paintSite(s.plan, night, q[0] - half, q[1] - half, half * 2, half * 2, W / (half * 2), () => cv.part !== p.id, 0, season); if (!im || cv.part !== p.id) return;
  const c = cv.getContext('2d'), T = noiseTile(9), m = document.createElement('canvas'); m.width = m.height = W; const g = m.getContext('2d'), I = g.createImageData(W, W), sd = p.id.length * 7;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x / W * 2 - 1, v = y / W * 2 - 1, d = Math.hypot(u, v * 1.06) + (nsm(T, x / W * 60 + sd, y / W * 60) - .5) * .4; I.data[(y * W + x) * 4 + 3] = (1 - sstep(.86, .9, d)) * 255; }
  g.putImageData(I, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W); c.drawImage(im, 0, 0, W, W); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0); c.globalCompositeOperation = 'source-over';
}
// ---------- every way past the Wall, counted from west to east ----------
// id is the place (or the lettered name) whose note tells the story. at is where the way meets the Wall, or its middle; line is the way itself, always drawn from north to south.
// how: walk | sea | under | fly. The order is the numbering on the map and in the margin.
Object.assign(PIC, {
  boat: { f: ['M2.4 15.6H21.6C20.8 18.8 18.8 20.4 15.6 20.4H8.4C5.2 20.4 3.2 18.8 2.4 15.6Z', 'M12.8 3.2C17 5.4 19 9 19 13.4H12.8Z'], s: ['M11.2 2.4V15M4.6 13.4C5.2 9 7.4 6 11.2 4.4', 'M2 22.4C5 21.2 8 21.2 11 22.4S17 23.4 22 22'] },
  climb: { f: ['M5.6 3.2C10.6 1.8 16 3.4 19.4 7.6C15.4 6.2 11.6 6 7.6 7.2Z'], s: ['M12.8 5.2L6.4 21.6M3 12.4L7 13.8M2.2 17L5.6 18.2M16.4 12.6V21.6M13.6 15.4H19.2M13.6 19.4H19.2'] },
  axe: { f: ['M12.6 3.4C16.4 1.8 20.4 3.6 21.8 8.2C18.2 7.4 15.6 8.4 13.8 11.2L10.2 7Z'], s: ['M13.4 7.4L3.4 21.4M2.4 9.6L5.4 11.2M6.4 5L7.6 8'] },
  gate: { f: ['M12 13.2A2.5 3.5 0 1 0 12.01 13.2Z'], s: ['M7.4 9.4H10M14 9.4H16.6', 'M4.2 21.8V10.6C4.2 5 7.4 2.2 12 2.2C16.6 2.2 19.8 5 19.8 10.6V21.8'] },
  tunnel: { s: ['M3.4 21.6V11C3.4 5.4 7 2.4 12 2.4C17 2.4 20.6 5.4 20.6 11V21.6M8 5V21.6M12 4V21.6M16 5V21.6M4.4 10H19.6M4.4 15.4H19.6'] },
  breach: { f: ['M1.6 6.4L6.6 5.2L8.8 9.6L6.8 13L9.4 17.2L7.8 21.4H1.6Z', 'M22.4 6.4L17.6 5L15 9L17.2 12.8L14.6 16.4L16.4 21.4H22.4Z'], s: ['M12 3V7M12 11.4V13.4M11.4 18V21'] },
});
export const WAYS = [
  { id: 'bear-boats', how: 'sea', say: 'Round the west end, by boat', at: [224, 405], line: [[221, 384], [227, 398], [224, 414], [216, 432]] },
  { id: 'name:The Gorge', how: 'walk', say: 'Down one cliff and up the other', at: [367, 381], line: [[361, 372], [367, 381], [373, 390]] },
  { id: 'bridge-of-skulls', how: 'walk', say: 'Round the west end, on a bridge', at: [394.8, 371], line: [[384, 366], [395, 371], [406, 376]] },
  { id: 'gornes-way', how: 'under', say: 'Under the Wall, through caves', at: [462, 350], line: [[462, 343], [457, 354], [460, 366], [455, 380]] },
  { id: 'wall-climb', how: 'walk', say: 'Over the top, with ropes', at: [469, 354], line: [[471, 345], [469, 357], [466, 353], [462, 366]] },
  { id: 'iceaxe', how: 'under', say: 'Straight through the ice; it failed', at: [504, 352], line: [[504, 345], [504, 357.5]], shut: 1 },
  { id: 'black-gate', how: 'walk', say: 'Under the Nightfort, with a vow', at: [517.5, 352], line: [[517.5, 344], [517.5, 366]] },
  { id: 'castle-tunnel', how: 'walk', say: 'Through the ice, by the gates', at: [552, 352], line: [[552, 343], [552, 370]] },
  { id: 'silverwing', how: 'fly', say: 'Over the top, on a dragon; it refused', at: [588, 340], line: [[586, 370], [592, 350], [590, 338], [583, 337], [580, 348], [578, 370]], back: 1 },
  { id: 'eastwatch-breach', how: 'walk', say: 'Through the gap a dragon made', at: [674, 352], line: [[675, 343], [673, 358], [675, 374]] },
  { id: 'seal-boats', how: 'sea', say: 'Round the east end, by boat', at: [717, 353], line: [[703, 324], [715, 338], [718, 358], [712, 382], [700, 396]] },
];
export const WAYS_LEAD = 'Eleven ways, counted from west to east. Two are only tales, one is only in the TV show, and two never worked.';
export const WAYS_MAGIC = 'The tales say spells in the ice keep the Others out. Coldhands, who is dead, cannot pass either. Yet dead men who were carried through the tunnel rose again at Castle Black.';
for (const [i, w] of WAYS.entries()) { const p = PLACES.find(q => q.id === w.id); w.n = i + 1; w.tag = p ? p.tag : 'canon'; w.name = p ? p.name : w.id.replace('name:', ''); w.p = p || { id: w.id, name: w.name, x: w.at[0], y: w.at[1], kind: 'lore', tag: 'canon', rank: 3, region: 'The Wall' }; }
// the ways themselves, as brush lines on the same sheet as the journeys. c is in map units
function drawWays(c, px, ink, paper) {
  c.lineCap = c.lineJoin = 'round';
  for (const w of WAYS) { const P = w.line, run = () => { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], i === P.length - 2 ? P[i + 1][0] : (P[i][0] + P[i + 1][0]) / 2, i === P.length - 2 ? P[i + 1][1] : (P[i][1] + P[i + 1][1]) / 2); if (P.length === 2) c.lineTo(P[1][0], P[1][1]); }, col = w.how === 'sea' ? '#1d4e60' : ink[w.tag] && w.tag !== 'canon' ? ink[w.tag] : '#a23327';
    c.setLineDash([]); run(); c.lineWidth = 6.4 * px; c.strokeStyle = paper + '.82)'; c.stroke(); run(); c.setLineDash(w.how === 'sea' ? [7 * px, 5 * px] : w.how === 'under' ? [1.5 * px, 5.5 * px] : w.how === 'fly' ? [11 * px, 4 * px] : []); c.lineWidth = 2.9 * px; c.strokeStyle = col; c.stroke(); c.setLineDash([]);
    const n = P.length, tip = (a, b) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]); c.beginPath(); for (const d of [2.6, -2.6]) { c.moveTo(b[0], b[1]); c.lineTo(b[0] + Math.cos(t + d) * 8.5 * px, b[1] + Math.sin(t + d) * 8.5 * px); } c.lineWidth = 2.6 * px; c.stroke(); };
    if (w.shut) { const [x, y] = P[n - 1], d = 4.6 * px; c.beginPath(); c.moveTo(x - d, y - d); c.lineTo(x + d, y + d); c.moveTo(x + d, y - d); c.lineTo(x - d, y + d); c.lineWidth = 2.6 * px; c.stroke(); } else tip(P[n - 2], P[n - 1]); }
}
// ---------- the glass: a tall painted thermometer on the map. The hand draws its spirit down, and winter comes ----------
// The five stops of the year. The names are the only words for them: no season numbers from the show.
export const SEASONS = [
  { name: 'The long summer', say: 'Green at Winterfell. Snow lies only beyond the Wall.' },
  { name: 'Autumn', say: 'The first snows settle on the North.' },
  { name: 'Snow on Winterfell', say: 'The North is white. The woods of the south turn.' },
  { name: 'Winter has come', say: "Light snow falls on King's Landing." },
  { name: 'A cruel winter', say: 'The Blackwater freezes hard, as it did in the year 281.' },
];
Object.assign(PIC, {
  dSun: { f: ['M12 7.2A4.8 4.8 0 1 0 12.01 7.2Z'], s: ['M12 1.6V4.2M12 19.8V22.4M1.6 12H4.2M19.8 12H22.4M4.6 4.6L6.4 6.4M17.6 17.6L19.4 19.4M19.4 4.6L17.6 6.4M6.4 17.6L4.6 19.4'] },
  dLeaf: { f: ['M20.6 2.8C15.6 2.4 13.8 4.4 13.4 6.2C11.2 5.2 8.8 6.2 9 8.8C6.4 8.4 4.8 10.4 6 12.8C3.8 13.6 3.6 16.6 5.8 18.2C7.4 20.4 10.4 20.2 11.2 18C13.6 19.2 15.6 17.6 15.2 15C17.8 15.2 18.8 12.8 17.8 10.6C19.6 10.2 21 7.6 20.6 2.8Z'], s: ['M2.2 21.8L7 17'] },
  dKeep: { f: ['M5.4 21.6V11.4H7.6V9.6H10V11.4H14V9.6H16.4V11.4H18.6V21.6H13.8V17.8C13.8 15.4 10.2 15.4 10.2 17.8V21.6Z'], s: ['M12 1.6V7.2M9.5 3L14.5 5.8M14.5 3L9.5 5.8M2.4 6.2V9M1.2 7.6H3.6M21.6 6.2V9M20.4 7.6H22.8'] },
  dRaven: { f: ['M1.4 8.8C5.2 6.4 8.6 6.8 11 9.4C12.4 5.6 15.8 2.8 21.4 2.2C20.8 5 19.8 6.6 18.2 8C19.4 8 20.2 8 21.2 7.8C19.8 10.4 17.8 11.8 15.6 12.4C17.4 13.4 19.4 15.2 22.4 16.2C19.4 18 15.6 17.6 12.8 15.8C10 16.4 7.4 15 6.2 12.4C5.4 10.8 3.8 9.6 1.4 8.8Z'] },
  dIce: { f: ['M1.6 3.4H22.4L21 7.2L19.6 14.6L18 7.8L15.8 7.6L14.2 12.4L13 7.8L11.8 21.8L10 8L8.2 7.6L6.8 16.8L5.2 8L3.4 7.4Z'] },
});
const DIAL_PIC = ['dSun', 'dLeaf', 'dKeep', 'dRaven', 'dIce'];
export const SEASON_PICS = DIAL_PIC.map(k => ({ f: (PIC[k].f || []).join(''), s: (PIC[k].s || []).join('') }));
// this old type's figure one is a small capital I, so eleven reads as a Roman two: in paint, ones are set with its tall l, as printers did
const ones = t => t.replace(/1/g, 'l');
export const degrees = t => { const v = Math.round(t); return (v < 0 ? '\u2013' + -v : v) + '\u00b0'; };
const tempInk = (t, night) => t > .5 ? (night ? '#e0a070' : '#8f4a1c') : (night ? '#9fd0e6' : '#1a5675');
// a temperature as a sign painter would letter it: the number, then a small raised ring. al: -1 left, 0 middle of the number, 1 right
export function paintDegrees(c, t, x, y, size, night, al = 0, col) {
  const v = Math.round(t), sg = v < 0 ? '\u2013' : '', nu = ones(String(Math.abs(v))); c.save(); c.font = `${size}px "IM Fell English", serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const a = sg ? c.measureText(sg).width * .92 : 0, b = c.measureText(nu).width, r = size * .072, gap = size * .1, all = a + b + gap + r * 2, x0 = al < 0 ? x : al > 0 ? x - all : x - a * .62 - b / 2;
  c.fillStyle = c.strokeStyle = col || tempInk(t, night); if (sg) c.fillText(sg, x0, y); c.fillText(nu, x0 + a, y); c.lineWidth = Math.max(1, size * .034); c.beginPath(); c.ellipse(x0 + a + b + gap + r, y - size * .5, r, r * 1.12, .2, 0, 7); c.stroke(); c.restore(); return all;
}
// The glass is marked in Winterfell's degrees, so each stop sits where its cold is.
const GLASS_T = [15, -23], WFX = 448, WFY = 568;
export const homeDegrees = w => tempAt(WFX, WFY, w);
const glassGeo = (W, H) => { const k = clamp(Math.min(W / 132, H / 330), .5, 1.1), bulb = H - 94 * k; return { k, x: W * .5 - 2 * k, y0: 34 * k, y1: bulb - 34 * k, bulb, R: 12.5 * k }; };
export const glassY = (w, W, H) => { const g = glassGeo(W, H); return g.y0 + (GLASS_T[0] - homeDegrees(w)) / (GLASS_T[0] - GLASS_T[1]) * (g.y1 - g.y0); };
export function glassAt(y, W, H) { let a = 0, b = 4; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; glassY(m, W, H) < y ? a = m : b = m; } return (a + b) / 2; } // which season has its spirit at this height
const glassPath = (c, g, top, r = 1) => { const R = g.R * r, B = 24 * g.k * (r === 1 ? 1 : r * .86), a = Math.asin(Math.min(1, R / B)); c.beginPath(); c.moveTo(g.x - R, top + R); c.quadraticCurveTo(g.x - R, top, g.x, top); c.quadraticCurveTo(g.x + R, top, g.x + R, top + R); c.lineTo(g.x + R, g.bulb - Math.cos(a) * B); c.arc(g.x, g.bulb, B, a - Math.PI / 2, Math.PI * 1.5 - a); c.closePath(); };
let glassWash = null; // the glass itself, washed in the colours of the year, painted once for a size
function washedGlass(W, H, dpr, night) {
  const key = [W, H, dpr, night].join(); if (glassWash && glassWash.key === key) return glassWash.cv; const cv = document.createElement('canvas'), w = cv.width = Math.round(W * dpr), h = cv.height = Math.round(H * dpr), c = cv.getContext('2d'), g = glassGeo(W, H), I = c.createImageData(w, h), D = I.data, T = noiseTile(17), T2 = noiseTile(23), st = [0, 1, 2, 3, 4].map(i => glassY(i, W, H)), C = ['#93b14b', '#c8823a', '#c9b7b4', '#a9c9de', '#33628c'].map(hex);
  for (let j = 0; j < h; j++) { const y = j / dpr; let i = 0; while (i < 3 && y > st[i + 1]) i++; for (let x0 = 0; x0 < w; x0++) { const x = x0 / dpr; if (Math.abs(x - g.x) > 30 * g.k) continue; const n = nsm(T, x * .4, y * .22) - .5, t = sstep(0, 1, clamp((y + n * 26 - st[i]) / (st[i + 1] - st[i]), 0, 1)), m = (1 + (nsm(T2, x * 1.9, y * 1.9) - .5) * .22) * (night ? .72 : 1), o = (j * w + x0) * 4; for (let k = 0; k < 3; k++) D[o + k] = clamp(mix(C[i][k], C[i + 1][k], t) * m, 0, 1) * 255; D[o + 3] = (night ? 150 : 116) + n * 60; } }
  c.putImageData(I, 0, 0); c.globalCompositeOperation = 'destination-in'; c.setTransform(dpr, 0, 0, dpr, 0, 0); glassPath(c, g, g.y0 - 24 * g.k); c.fill(); glassWash = { key, cv }; return cv;
}
// w: the season, 0 to 4. H is the whole height, with the bulb, the degrees and the name of the place under it
export function paintGlass(cv, W, H, dpr, w, night) {
  const g = glassGeo(W, H), c = cv.getContext('2d'), ink = night ? '#e9e6dc' : '#26313a', soft = night ? '#b4bcc0' : '#4f5a63', red = night ? '#c9604c' : '#a23327', t = homeDegrees(w), y = glassY(w, W, H), k = g.k, on = Math.round(w), near = Math.abs(w - on) < .2; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(washedGlass(W, H, dpr, night), 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round'; const Y = v => g.y0 + (GLASS_T[0] - v) / (GLASS_T[0] - GLASS_T[1]) * (g.y1 - g.y0);
  // the spirit, with a dry-brush edge and a glint
  const r = g.R * .56, B = 17.5 * k; c.fillStyle = red; c.beginPath(); c.moveTo(g.x - r, y); c.quadraticCurveTo(g.x, y + 3.4 * k, g.x + r, y); for (let q = y; q < g.bulb; q += 9) c.lineTo(g.x + r + Math.sin(q * .31) * .5, q); c.lineTo(g.x + r, g.bulb); c.lineTo(g.x - r, g.bulb); for (let q = g.bulb; q > y; q -= 9) c.lineTo(g.x - r + Math.sin(q * .27 + 2) * .5, q); c.closePath(); c.fill(); c.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.2832, q = B * (1 + .025 * Math.sin(a * 3 + 1)); c.lineTo(g.x + Math.cos(a) * q, g.bulb + Math.sin(a) * q); } c.fill();
  c.globalAlpha = .4; c.fillStyle = '#f8f6f1'; c.beginPath(); c.ellipse(g.x - 6.5 * k, g.bulb - 5.5 * k, 3 * k, 5.4 * k, .6, 0, 7); c.fill(); c.globalAlpha = .3; c.fillRect(g.x - r * .55, y + 8, 1.6 * k, Math.max(0, g.bulb - y - 34 * k)); c.globalAlpha = 1;
  c.strokeStyle = ink; c.lineWidth = 1.7; glassPath(c, g, g.y0 - 24 * k); c.stroke(); c.globalAlpha = .35; c.lineWidth = 1; c.beginPath(); c.moveTo(g.x + g.R - 3.4, g.y0 - 8 * k); c.lineTo(g.x + g.R - 3.4, g.y1); c.stroke(); c.globalAlpha = 1;
  // the degrees on the left
  for (let v = GLASS_T[0]; v >= GLASS_T[1]; v--) { const big = v % 5 === 0; c.globalAlpha = big ? .85 : .45; c.lineWidth = big ? 1.3 : .8; c.beginPath(); c.moveTo(g.x - g.R - 4, Y(v)); c.lineTo(g.x - g.R - (big ? 11 : 7.5) * Math.max(.9, k), Y(v)); c.stroke(); } c.globalAlpha = 1; for (const v of [10, 0, -10, -20]) { paintDegrees(c, v, g.x - g.R - 15 * Math.max(.9, k), Y(v) + 4.5, 15.5, night, 1, soft); }
  // the five stops on the right
  DIAL_PIC.forEach((p, i) => { const yy = glassY(i, W, H), me = near && i === on; c.strokeStyle = me ? red : soft; c.globalAlpha = me ? 1 : .6; c.lineWidth = me ? 2.2 : 1; c.beginPath(); c.moveTo(g.x + g.R + 4, yy); c.lineTo(g.x + g.R + 13 * k, yy); c.stroke(); c.globalAlpha = 1; drawPic(c, p, g.x + g.R + 28 * k, yy, (me ? 12.5 : 11) * Math.max(.9, k), me ? red : ink, null); });
  // where to hold it: a ring drawn round the top of the spirit
  for (const [lw, col] of [[5, night ? 'rgba(27,34,39,.85)' : 'rgba(246,243,235,.92)'], [2.2, night ? '#e39a86' : red]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= 44; i++) { const q = i / 44 * 6.75 - .4, rr = 16.5 * Math.max(.95, k) + Math.sin(q * 2.3) * .8 + i * .03; c.lineTo(g.x + Math.cos(q) * rr, y + Math.sin(q) * rr); } c.stroke(); }
  paintDegrees(c, t, g.x, H - 31 * k, 38 * k, night, 0); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `${17 * Math.max(.92, k)}px "IM Fell English SC", serif`; c.fillText('Winterfell', g.x, H - 6 * k);
}
// the mark it leaves on the map when it is put away: a little glass and the degrees at Winterfell
export function paintGlassMark(cv, W, H, dpr, w, night) {
  const c = cv.getContext('2d'), ink = night ? '#e9e6dc' : '#26313a', red = night ? '#c9604c' : '#a23327', x = W / 2, y0 = 9, yb = H - 29, u = clamp((homeDegrees(w) + 18) / 29, 0, 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 4, yb - 5.6); c.lineTo(x - 4, y0 + 4); c.quadraticCurveTo(x, y0 - 3, x + 4, y0 + 4); c.lineTo(x + 4, yb - 5.6); c.arc(x, yb, 7, -.95, Math.PI + .95); c.closePath(); c.strokeStyle = ink; c.lineWidth = 1.6; c.stroke(); c.fillStyle = red; c.beginPath(); c.arc(x, yb, 4.3, 0, 7); c.fill(); c.strokeStyle = red; c.lineWidth = 3; c.beginPath(); c.moveTo(x, yb); c.lineTo(x, mix(yb - 9, y0 + 5, u)); c.stroke();
  c.strokeStyle = ink; c.lineWidth = 1.1; c.globalAlpha = .7; for (let i = 0; i < 4; i++) { const q = y0 + 6 + i * (yb - y0 - 16) / 3; c.beginPath(); c.moveTo(x + 7.5, q); c.lineTo(x + (i % 2 ? 10.5 : 12.5), q); c.stroke(); } c.globalAlpha = 1; paintDegrees(c, homeDegrees(w), x, H - 8, 17, night, 0);
}
// What the five stops and the degrees rest on, for the page's own note
export const COLD = {
  lead: 'No book and no episode ever gives a temperature. Every figure here is an estimate for a typical day.',
  why: [
    'On TV Winterfell is green when the story opens. In the books a light snow can fall on the North even in summer.',
    'A white raven brings the news, in A Clash of Kings and on TV. Where the first snow lies is a guess.',
    "A snowstorm traps Stannis's army on its way to Winterfell, in A Dance with Dragons and in the TV episode The Gift.",
    "Snow falls on King's Landing at the end of A Dance with Dragons, and on TV at the end of The Dragon and the Wolf.",
    "The World of Ice and Fire tells of the year 281, when it snowed on King's Landing for most of a fortnight and the Blackwater froze.",
  ],
  how: "Climate scientists in Bristol put the Seven Kingdoms into a weather model. It gives the Wall a winter close to Lapland's, and the North follows that here. The model keeps King's Landing at about 15\u00b0C even in winter. The books and the show have snow there, so on this map the south is colder.",
  src: [
    { t: 'A Wiki of Ice and Fire: Seasons', u: 'https://awoiaf.westeros.org/index.php/Seasons' },
    { t: 'A Wiki of Ice and Fire: Blackwater Rush, frozen in 281', u: 'https://awoiaf.westeros.org/index.php/Blackwater_Rush' },
    { t: 'University of Bristol: the climate of Westeros', u: 'https://www.bristol.ac.uk/news/2017/december/climate-game-of-thrones-.html' },
    { t: 'Wikipedia: The Gift, the snowstorm', u: 'https://en.wikipedia.org/wiki/The_Gift_(Game_of_Thrones)' },
    { t: "Wikipedia: The Dragon and the Wolf, snow on King's Landing", u: 'https://en.wikipedia.org/wiki/The_Dragon_and_the_Wolf' },
  ],
};
// ---------- paper: the map is painted straight onto the sheet, so every edge is a brush edge ----------
function edgeStrip(len, depth, seed, dpr, tint) { // erase = bare paper showing through, line = pigment pooled where the wash stopped
  const W = Math.round(len * dpr), H = Math.round(depth * dpr), er = document.createElement('canvas'), ln = document.createElement('canvas'); er.width = ln.width = W; er.height = ln.height = H;
  const T = noiseTile(seed), ec = er.getContext('2d'), lc = ln.getContext('2d'), A = ec.createImageData(W, H), B = lc.createImageData(W, H);
  for (let i = 0; i < W; i++) { const u = i / dpr, e = depth * clamp(.06 + 1.15 * (nsm(T, u * .42, 3) - .24) + .3 * (nsm(T, u * 1.7 + 9, 40) - .5), .16, .8);
    for (let j = 0; j < H; j++) { const v = j / dpr, o = (j * W + i) * 4, dd = v - e, end = 1 - sstep(.7, 1, v / depth), br = nsm(T, u * 5.5 + 31, v * .8 + 11);
      let a = 1 - sstep(-.6, .9, dd); if (dd > 0) a = Math.max(a, sstep(.66, .8, br) * (1 - sstep(0, 8, dd)) * .7); // bristle marks where the brush ran dry
      A.data[o + 3] = a * 255; const q = Math.exp(-(((dd - 1.4) / 1.5) ** 2)) * .34 + Math.exp(-Math.max(0, dd - 1.4) / 7) * .13;
      B.data[o] = tint[0]; B.data[o + 1] = tint[1]; B.data[o + 2] = tint[2]; B.data[o + 3] = q * end * 255; } }
  ec.putImageData(A, 0, 0); lc.putImageData(B, 0, 0); return { er, ln, depth, len };
}
// The page uses the same painted edge for its own sheets of paper: returns an image for CSS mask (opaque below the edge).
export function paperEdge(len = 1400, depth = 22, seed = 5) {
  const s = edgeStrip(len, depth, seed, 1, [0, 0, 0]), c = document.createElement('canvas'); c.width = len; c.height = depth; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, len, depth); g.globalCompositeOperation = 'destination-out'; g.drawImage(s.er, 0, 0, len, depth); return c.toDataURL();
}
// Cold-press paper for the page background.
export const paperTile = (size = 420, night = false) => paperSheet(size, night).toDataURL();
function paperSheet(size, night) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), I = g.createImageData(size, size), T = noiseTile(63), base = night ? [27, 34, 39] : [246, 243, 235], q = 256 / size, r = rng(8), R = new Float32Array(size * size).map(() => r()), at = (x, y) => R[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let a = 0, b = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { a += at(x + i, y + j); b += at(x + i + 1, y + j + 1); } // tooth, lit from one side
    const v = (a - b) * 1.5 + (a / 9 - .5) * 6 + (nsm(T, x * q, y * q) - .5) * 5, o = (y * size + x) * 4; for (let k = 0; k < 3; k++) I.data[o + k] = base[k] + v; I.data[o + 3] = 255; }
  g.putImageData(I, 0, 0); return c;
}
// A word painted with the map's own pigments, for the title.
export function washWord(cv, text, cssW, cssH, dpr, night) {
  const W = cv.width = Math.round(cssW * dpr), H = cv.height = Math.round(cssH * dpr), g = cv.getContext('2d'); let fs = H * .92; const fam = '"IM Fell English SC", serif', track = .06;
  const width = () => { g.font = `${fs}px ${fam}`; let w = 0; for (const ch of text) w += g.measureText(ch).width + fs * track; return w - fs * track; };
  const w0 = width(); if (w0 > W * .97) { fs *= W * .97 / w0; } width(); g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; let x = 0; for (const ch of text) { g.fillText(ch, x, H * .78); x += g.measureText(ch).width + fs * track; }
  const I = g.getImageData(0, 0, W, H), D = I.data, al = new Float32Array(W * H); for (let i = 0; i < al.length; i++) al[i] = D[i * 4 + 3] / 255; const soft = blur(al.slice(), W, H, Math.max(1, Math.round(fs * .03)), 2), T = noiseTile(19), stops = (night ? ['#dfeaf0', '#a9cdd8', '#8fb7c9', '#c9d4e4'] : ['#0e4a5e', '#1f7f8a', '#5a5f96', '#17566b']).map(hex);
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx, a = al[i]; if (!a) continue; const u = xx / dpr, v = y / dpr, t = clamp(xx / W * 2.4 + (nsm(T, u * .3, v * .3) - .5) * 1.5 + (y / H) * .5, 0, 2.999), k = t | 0, f = sstep(0, 1, t - k), p = stops[k], q = stops[k + 1], rim = 1 - sstep(.55, .95, soft[i]), gr = nsm(T, u * 2.3 + 5, v * 2.3 + 9), m = (1.12 - .34 * rim) + (gr - .5) * .3;
    D[i * 4] = clamp(mix(p[0], q[0], f) * m * 255, 0, 255); D[i * 4 + 1] = clamp(mix(p[1], q[1], f) * m * 255, 0, 255); D[i * 4 + 2] = clamp(mix(p[2], q[2], f) * m * 255, 0, 255); D[i * 4 + 3] = a * (.8 + .2 * rim) * 255; }
  g.putImageData(I, 0, 0);
}

// The mist is soft and slow, so it is painted at half the window's size, stretched to fit, and only so many times a second.
const MIST_K = 1 / 2, MIST_FPS = 20;
const small = (cv, len, depth) => { const c = document.createElement('canvas'); c.width = Math.round(len * MIST_K); c.height = Math.ceil(depth * MIST_K); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height); return c; };

// ---------- map instance ----------
export function createAtlas(container, opts = {}) {
  const st = STYLES[opts.style] || STYLES.watercolor, WC = st.id === 3;
  // where the year stands: 0 the long summer, 4 a cruel winter. turnTo is where it is turning to, and awake says the glass is out, so the other seasons are worth painting
  let season = clamp(opts.season ?? SEASON_NOW, 0, 4), turnTo = season, awake = false, held = false, lightTimer = 0, rounds = 0;
  const stopAt = () => { const lo = Math.min(4, Math.floor(season + 1e-6)), f = season - lo; return f < .002 ? [lo, 0, lo] : [lo, f, lo + 1]; };
  let mode = opts.mode === 'political' ? 'political' : 'terrain', pol = 0;
  // five sheets, bottom to top: the painting, the ink, the mist (half size, stretched to fit), a journey's line, the names
  const mk = () => document.createElement('canvas'), bc = mk(), ink = mk(), mist = mk(), fx = mk(), ov = mk(), sheets = [bc, ink, mist, fx, ov];
  // Where the page asks for it (a phone), the map runs under everything, right to the edges of the screen. The paper round it is then a frame of strips laid on top:
  // the page can fade it out and back in without a stroke of the map being painted again. bare: the page has cleared everything away
  const rim = opts.bleed ? document.createElement('div') : null, strips = []; let bleed = false, bare = false, give = [0, 0, 0, 0], frameKey = '', paperC = null;
  if (rim) { rim.className = 'tn-frame'; rim.setAttribute('aria-hidden', 'true'); container.appendChild(rim); for (let i = 0; i < 8; i++) { const c = mk(); c.style.opacity = i < 4 ? '0' : '1'; rim.appendChild(c); strips.push(c); } } // four lines of pigment, then four strips of paper over them
  for (const c of sheets) { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; container.appendChild(c); }
  ov.style.touchAction = 'none'; ov.style.cursor = 'grab'; ov.style.outline = 'none'; ov.tabIndex = 0; ov.setAttribute('role', 'application'); ov.setAttribute('aria-label', 'Map of Westeros. Arrow keys move it, plus and minus zoom, zero shows all of it.');
  const bctx = bc.getContext('2d'), ictx = ink.getContext('2d'), mctx = mist.getContext('2d'), ctx = fx.getContext('2d'), lctx = ov.getContext('2d');
  let S = null, alive = true, raf = 0, ready = false, fontsOk = false, cw = 0, ch = 0, dpr = 1, fitZ = 1, lastT = 0, anchor = null, sel = null, hov = null, marks = [], tags = [], letters = [];
  let needOv = true, labDirty = true, drew = {}, mistAt = 0, mistTimer = 0, bakeK = 0, tileGen = 0, tileTimer = 0, painting = 0, polTimer = 0, edges = null, revealT = 0, vel = null, lastZ = 0;
  // coats: the whole sheet painted once for each of the five stops, land (t) and realms (p). tiles: the part in view, painted sharp, by the season it was painted for. fars: the ink as seen from far off
  const coats = { t: [], p: [] }, coating = new Set(), tiles = { t: new Map(), p: new Map() }, fars = new Map(), state = new Map();
  const coat = (which, i) => { const L = coats[which]; if (L[i]) return L[i]; for (let d = 1; d < 5; d++) { if (L[i - d]) return L[i - d]; if (L[i + d]) return L[i + d]; } return null; };
  const bakes = { get t() { return coat('t', Math.round(season)); }, get p() { return coat('p', Math.round(season)); } };
  let M = [0, 0, 0, 0], mw = 1, mh = 1, mcx = 0, mcy = 0;
  const view = { x: (BND.x0 + BND.x1) / 2, y: (BND.y0 + BND.y1) / 2, z: 1 }, tgt = { ...view };
  const layers = { roads: true, labels: true, temps: !!opts.temps, weather: opts.weatherLayer !== false, myth: true, hide: { show: true } };
  // the lore layer: legends, theories, fan-map and show-only tales; each kind can be hidden on its own
  const mythOff = o => (o.myth || (o.kind === 'lore' && o.tag && o.tag !== 'canon')) && (!layers.myth || !!layers.hide[o.tag]);
  const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let animate = opts.animate !== false, fly = null, journey = null;
  const still = () => !animate || !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', () => request());
  const puffs = []; { const r = rng(5); for (let i = 0; i < 46; i++) puffs.push({ x0: r() * 1700, y: -720 + r() * 1080, rr: 50 + r() * 90, sp: 4 + r() * 8, a: .1 + r() * .17 }); }
  const X = x => (x - view.x) * view.z + mcx, Y = y => (y - view.y) * view.z + mcy;
  // clear: the window inside its margins, where nothing of the page lies. win: the part of the window the map is painted in
  const clear = () => [M[3], M[0], cw - M[1], ch - M[2]], win = () => bleed ? [0, 0, cw, ch] : clear(), edgeD = () => cw <= 760 ? 16 : 34;
  const onSheet = w => [Math.max(w[0], X(BND.x0)), Math.max(w[1], Y(BND.y0)), Math.min(w[2], X(BND.x1)), Math.min(w[3], Y(BND.y1))];
  // the painted area on screen: that window, or the sheet itself when it is smaller. Where the map runs to the screen's edges, its own brush edge lies outside them until the sheet ends
  const rect = () => { const w = win(), o = bleed ? edgeD() + 8 : 0; return onSheet([w[0] - o, w[1] - o, w[2] + o, w[3] + o]); };
  // the same window in map units, and the part of it that names may use
  const seen = () => { const w = win(), z = view.z; return [view.x + (w[0] - mcx) / z, view.y + (w[1] - mcy) / z, view.x + (w[2] - mcx) / z, view.y + (w[3] - mcy) / z]; }, free = () => onSheet(bare ? win() : clear());

  // give: how far from the screen's edges the sheet may end, in pixels. A flight ends inside the page's margins, so nothing it goes to lies under them
  function clampV(v) {
    const ins = site && v.z > top(), B = ins ? site.B : [BND.x0, BND.y0, BND.x1, BND.y1], g = bleed ? give : M, loose = ins ? 1.2 * (1 - sstep(Math.log(top()), Math.log(CU.fit(site) * .8), Math.log(v.z))) : 0;
    const lim = (a, b, c, p, q, at) => { const lo = a + (c - p) / v.z, hi = b - (q - c) / v.z, r = Math.max(0, (hi - lo) / 2) + (q - p) / 2 / v.z * loose; return clamp(at, (lo + hi) / 2 - r, (lo + hi) / 2 + r); };
    v.x = lim(B[0], B[2], mcx, g[3], cw - g[1], v.x); v.y = lim(B[1], B[3], mcy, g[0], ch - g[2], v.y);
  }
  // a hand takes that paper back as the map moves over it, and never by a jump
  function reclaim() { if (!bleed) return; const B = site && view.z > top() ? site.B : [BND.x0, BND.y0, BND.x1, BND.y1], over = [Y(B[1]), cw - X(B[2]), ch - Y(B[3]), X(B[0])]; give = give.map((g, i) => Math.min(g, Math.max(0, over[i]))); }
  // once everything is cleared away the map glides the rest of the way into the space, so no bare paper is left where the page was. The hand on it keeps its hold
  function fill(dt) {
    if (!bleed || !bare || fly || !give.some(g => g > 0)) return false; reclaim(); if (!give.some(g => g > 0)) return false; const k = still() ? 0 : Math.exp(-dt / 120), { x, y } = view; give = give.map(g => g * k < .5 ? 0 : g * k); clampV(view);
    tgt.x = view.x; tgt.y = view.y; if (drag) { drag.x += view.x - x; drag.y += view.y - y; } return true;
  }
  const byHand = () => { reclaim(); opts.onHand && opts.onHand(); };
  // close-ups: past the map's own limit you can only go on where a place has been painted in full
  const top = () => Math.max(MAXZ, fitZ * 6), zMin = () => fitZ, zMax = () => site ? CU.max(site) : top();
  let site = null, openSite = null, settleT = 0, zoomDir = 1;
  const CU = createCloseups({ season: () => season, stopAt, turning: () => season !== turnTo, awake: () => awake, still: () => still(), view, night: !WC, top, dpr: () => dpr, size: () => [mw, mh], seen: () => seen(), small: () => cw <= 760, alive: () => alive, redraw: () => redraw(false) }), veil = () => site ? CU.veil(view.z) : 0;
  const reach = (z, x, y) => { if (!site && z > top()) site = CU.near(x, y, 1.15); zoomDir = z > tgt.z ? 1 : -1; clearTimeout(settleT); settleT = 0; };
  const enter = (s, b) => { site = s; startFly(b || CU.home(s)); }, leave = () => { if (site) startFly({ x: site.x, y: site.y, z: Math.min(top(), 3) }); };
  // a zoom that stops halfway in or out goes the rest of the way by itself
  function settle() { if (!site || settleT || fly || ptrs.size || view.z <= top() * 1.02 || view.z >= CU.fit(site) * .62) return; settleT = setTimeout(() => { settleT = 0; if (alive && site && !fly && !ptrs.size) zoomDir > 0 ? enter(site) : leave(); }, 220); }
  const boxView = b => { const z = clamp(Math.min(mw / (b[2] - b[0]), mh / (b[3] - b[1])), zMin(), top()); return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, z }; };
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); const first = !cw; cw = w; ch = h; M = opts.margin ? opts.margin(w, h) : [0, 0, 0, 0]; bleed = !!rim && opts.bleed(w, h); give = [...M];
    mw = Math.max(60, w - M[1] - M[3]); mh = Math.max(60, h - M[0] - M[2]); mcx = M[3] + mw / 2; mcy = M[0] + mh / 2;
    for (const c of [bc, ink, fx, ov]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } mist.width = Math.ceil(w * MIST_K); mist.height = Math.ceil(h * MIST_K); drew = {}; // sizing a sheet wipes it
    fitZ = Math.min(mw / (BND.x1 - BND.x0), mh / (BND.y1 - BND.y0)); if (w <= 760) fitZ = Math.max(fitZ, mw / 1500, bleed ? h / (BND.y1 - BND.y0) : 0); // on a phone the whole map still fills the screen
    if (!bakeK) bakeK = clamp(fitZ * dpr * 1.3, .5, .85);
    edges = null;
    if (first) { Object.assign(view, opts.home ? boxView(opts.home) : { z: fitZ }); Object.assign(tgt, view); } else { view.z = clamp(view.z, zMin(), zMax()); tgt.z = clamp(tgt.z, zMin(), zMax()); }
    clampV(view); clampV(tgt); if (rim) paintFrame(); redraw(true); if (S && !bakes.t) bake('t', Math.round(season));
  }
  // the opening view slides a little, whatever the screen size, until no place sits half under the pole plate or the buttons
  // and, on a phone, until the names beside them have room too
  function clearHome() {
    const bs = opts.blocked ? opts.blocked() : []; if (!bs.length || !opts.home) return; const at = boxView(opts.home), home = { ...view }; clampV(at); if (Math.abs(at.x - view.x) + Math.abs(at.y - view.y) > .5 || tgt.z !== view.z) return; // already moved by hand
    const small = cw <= 760; let best = null, seen0 = 0;
    const score = d => { state.clear(); layoutLabels(0, 16); const named = new Set(tags.map(t => t[1].id)); let bad = 0, seen = 0, mute = 0;
      const near = (x, y, r) => bs.some(b => x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]), top = PLACES.filter(p => p.rank <= 1 && !mythOff(p) && (!p.t || view.z > p.t * .96));
      for (const m of marks) if (m.a > .3 && near(m.sx, m.sy, m.r + 3)) bad++;
      for (const p of top) { const x = X(p.x), y = Y(p.y); if (x < M[3] || y < M[0] || x > cw - M[1] || y > ch - M[2]) continue; if (near(x, y, -8)) { bad++; continue; } if (marks.some(m => m.p === p) && x > M[3] + 18 && y > M[0] + 22 && x < cw - M[1] - 18 && y < ch - M[2] - 22) seen++; if (small && !named.has(p.id) && near(x, y, 90)) mute++; }
      if (!d) seen0 = seen; return bad * 4 + Math.max(0, seen0 - seen) * 2 + mute + d / 100; };
    for (let d = 0; d <= 90; d += 10) for (let k = 0; k < (d ? 8 : 1); k++) { const a = k * Math.PI / 4; view.x = home.x - Math.cos(a) * d / view.z; view.y = home.y - Math.sin(a) * d / view.z; clampV(view); const v = score(d); if (!best || v < best.v - 1e-6) best = { v, x: view.x, y: view.y }; if (v <= d / 100 + 1e-6) { d = 1e3; break; } }
    view.x = best.x; view.y = best.y; Object.assign(tgt, view); state.clear(); needOv = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(container);
  for (const c of sheets) c.addEventListener('contextrestored', () => { drew = {}; redraw(false); }); // the graphics card was reset and wiped the sheet

  // Each sheet remembers what it was last painted from. It is painted again only when one of those things has changed.
  const same = (k, v) => { const o = drew[k]; if (o && o.length === v.length && v.every((q, i) => q === o[i])) return true; drew[k] = v; return false; };

  // a quick rough coat first, so the map is up at once; then the window is painted properly; then the rest of the sheet
  // light: only the rough coat, painted ahead for the other seasons so the glass can be turned at once
  async function bake(which, i, light) {
    const id = which + i, old = coats[which][i]; if (coating.has(id) || !S || !bakeK || (old && (old.full || light))) return;
    coating.add(id); const first = which === 't' && !coats.t.length, k = i === SEASON_NOW || cw > 760 ? bakeK : Math.min(bakeK, .55);
    const paint = q => paintRegion(S, st, which === 'p', BND.x0, BND.y0, BND.x1 - BND.x0, BND.y1 - BND.y0, q, () => !alive, i), seen = () => { const [lo, , hi] = stopAt(); return which === (pol > .5 || mode === 'political' ? 'p' : 't') && (i === lo || i === hi); };
    if (!old) { const rough = await paint(.26); if (!alive) return; coats[which][i] = { cv: rough, k: .26 }; if (first || seen()) redraw(false); }
    if (!light) { while (alive && (tileTimer || painting)) await new Promise(r => setTimeout(r, 60)); const full = await paint(k); if (!full || !alive) return; coats[which][i] = { cv: full, full: 1, k }; if (first || seen()) redraw(false); }
    coating.delete(id); if (first) { if (!opts.lazyPol) polTimer = setTimeout(() => bake('p', Math.round(season)), 3000); lightTimer = setTimeout(() => bakeAll(true), 5000); }
  }
  // the other seasons, nearest first: rough coats soon after the map has opened, full ones once the glass is out
  async function bakeAll(light) {
    const me = ++rounds, near = () => [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - turnTo) - Math.abs(b - turnTo)), which = () => mode === 'political' ? 'p' : 't';
    for (const l of light ? [true] : [true, false]) for (let n = 0; n < 5; n++) { const i = near().find(i => { const c = coats[which()][i]; return !(c && (l || c.full)) && !coating.has(which() + i); }); if (i === undefined) break; await bake(which(), i, l); if (!alive || me !== rounds) return; }
  }
  // Between two stops the later season comes in through a mask: where it gets colder than freezing first, the snow lies first. So the snow line walks over the land instead of fading in everywhere at once.
  let maskC = null, maskI = null, wobs = null, maskKey = '', turnC = null; const MASK = () => cw <= 760 ? 8 : 6;
  function seasonMask(lo, f) {
    const q = MASK(), w = Math.ceil((BND.x1 - BND.x0) / q), h = Math.ceil((BND.y1 - BND.y0) / q); if (!maskC || maskC.width !== w) { maskC = mk(); maskC.width = w; maskC.height = h; maskI = maskC.getContext('2d').createImageData(w, h); wobs = snowWobble(S, q, w, h); maskKey = ''; }
    const key = lo + ':' + f; if (key === maskKey) return maskC; maskKey = key; const D = new Uint32Array(maskI.data.buffer), e = clamp((f - .5) * 1.02 + .5, 0, 1);
    for (let j = 0, n = 0; j < h; j++) { const y = BND.y0 + (j + .5) * q, a = tempAt(520, y, lo), b = tempAt(520, y, lo + 1), s = mix(a, b, f); for (let i = 0; i < w; i++, n++) { const d = wobs[n], ca = patchy(a + d), dc = patchy(b + d) - ca; D[n] = (dc > .02 ? mix(e, clamp((patchy(s + d) - ca) / dc, 0, 1), Math.min(1, dc * 3)) : e) * 255 << 24; } }
    maskC.getContext('2d').putImageData(maskI, 0, 0); return maskC;
  }
  function brushes() { if (!edges) { const L = Math.max(cw, ch) + 80, D = edgeD(), tint = WC ? [10, 50, 66] : [4, 12, 20]; edges = [21, 57].map(s => { const e = edgeStrip(L, D, s, dpr, tint); e.lo = small(e.er, L, D); return e; }); } return edges; }
  // the frame: on each side a strip of bare paper with the brush edge cut into it, and under it the line of pigment where the wash stopped
  function paintFrame() {
    const key = bleed ? [cw, ch, dpr, ...M].join() : ''; if (key === frameKey) return; frameKey = key; rim.style.display = bleed ? 'block' : 'none'; if (!bleed) { for (const c of strips) c.width = c.height = 1; return; }
    const [a, b] = brushes(), D = edgeD(), [t, r, o, l] = M, P = 1, L = [[0, 0, cw + P, t + D, a, 1, 0, 0, 1, l - 20, t, 0, 0, cw + P, t], [cw - r - D, 0, r + D + P, ch + P, a, 0, -1, -1, 0, cw - r, ch - o + 20, cw - r, 0, r + P, ch + P], [0, ch - o - D, cw + P, o + D + P, b, -1, 0, 0, -1, cw - r + 20, ch - o, 0, ch - o, cw + P, o + P], [0, 0, l + D, ch + P, b, 0, 1, 1, 0, l, t - 20, 0, 0, l, ch + P]]; /* P: a pixel over the far edges, since a screen can be a fraction taller than it says */ paperC = paperC || paperSheet(420, !WC);
    L.forEach(([x, y, w, h, e, m0, m1, m2, m3, tx, ty, ...bareAt], i) => { for (const [cv, im] of [[strips[i], e.ln], [strips[i + 4], e.er]]) {
      Object.assign(cv.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d'), sx = cv.width / w, sy = cv.height / h;
      g.setTransform(m0 * sx, m1 * sy, m2 * sx, m3 * sy, (tx - x) * sx, (ty - y) * sy); g.drawImage(im, 0, 0, e.len, e.depth); if (im === e.ln) continue;
      g.setTransform(sx, 0, 0, sy, -x * sx, -y * sy); g.fillStyle = '#000'; g.fillRect(...bareAt); g.globalCompositeOperation = 'source-in'; g.imageSmoothingQuality = 'high'; g.fillStyle = g.createPattern(paperC, 'repeat'); g.fillRect(x, y, w, h); } });
  }
  // the line of pigment shows only where there is paint under it: not past the end of the sheet, and not before the first coat has soaked in
  function frameLines() {
    if (!bleed || bare) return; const v = veil(), on = ready && revealT <= 0, a = [0, 0, 0, 0], cut = ['', '', '', ''], [x0, y0, x1, y1] = clear();
    for (const [B, k] of [[[BND.x0, BND.y0, BND.x1, BND.y1], 1 - v], [site ? site.B : null, v]]) if (B && k > 0 && on) { const l = X(B[0]), t = Y(B[1]), r = X(B[2]), b = Y(B[3]); [t < y0 - 1, r > x1 + 1, b > y1 + 1, l < x0 - 1].forEach((ok, i) => { if (!ok) return; a[i] += k; const p = i % 2 ? [Math.max(0, t), Math.max(0, ch - b)] : [Math.max(0, l), Math.max(0, cw - r)]; if (p[0] || p[1]) cut[i] = i % 2 ? `inset(${Math.round(p[0])}px 0 ${Math.round(p[1])}px 0)` : `inset(0 ${Math.round(p[1])}px 0 ${Math.round(p[0])}px)`; }); }
    for (let i = 0; i < 4; i++) { const s = strips[i].style, o = String(Math.round(a[i] * 100) / 100); if (s.opacity !== o) s.opacity = o; if ((s.clipPath || '') !== cut[i]) s.clipPath = cut[i]; }
  }
  function edgePass(c, line, kx = dpr, ky = dpr) {
    const [x0, y0, x1, y1] = rect(), D = edgeD(), edges = brushes(), ax = bleed ? Math.max(0, x0) : x0, ay = bleed ? Math.max(0, y0) : y0, bx = bleed ? Math.min(cw, x1) : x1, by = bleed ? Math.min(ch, y1) : y1;
    c.save(); c.globalCompositeOperation = line ? 'source-atop' : 'destination-out';
    const put = (e, a, b, m, n, tx, ty) => { c.setTransform(a * kx, b * ky, m * kx, n * ky, tx * kx, ty * ky); c.drawImage(line ? e.ln : c === mctx ? e.lo : e.er, 0, 0, e.len, e.depth); };
    if (y0 > -D) put(edges[0], 1, 0, 0, 1, ax - 20, y0); if (y1 < ch + D) put(edges[1], -1, 0, 0, -1, bx + 20, y1); if (x0 > -D) put(edges[1], 0, 1, 1, 0, x0, ay - 20); if (x1 < cw + D) put(edges[0], 0, -1, -1, 0, x1, by + 20);
    if (!line) { c.setTransform(kx, 0, 0, ky, 0, 0); c.fillStyle = '#000'; c.beginPath(); c.rect(0, 0, cw, ch); c.rect(x0, y0, x1 - x0, y1 - y0); c.fill('evenodd'); }
    c.restore();
  }
  const tileAt = (which, w) => tiles[which].get(w) || null;
  function drawBase(now, force) {
    const [lo, f, hi] = stopAt(), v = veil(), tl = pol === 0 || pol === 1 ? tileAt(pol ? 'p' : 't', season) : null, ta = !tl ? 0 : still() ? 1 : clamp((now - tl.born) / 260, 0, 1);
    const see = []; for (const [w, a] of [['t', 1], ['p', pol]]) if (a > 0) see.push(coat(w, lo), f ? coat(w, hi) : null, f ? tileAt(w, lo) : null, f ? tileAt(w, hi) : null); while (see.length < 8) see.push(null);
    if (same('base', [view.x, view.y, view.z, season, pol, tl, ta, v, ...see]) && !force) return;
    const c = bctx, s = view.z * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bc.width, bc.height); if (!bakes.t || v >= 1) return;
    const w = BND.x1 - BND.x0, h = BND.y1 - BND.y0, onMap = c => { c.setTransform(s, 0, 0, s, (mcx - view.x * view.z) * dpr, (mcy - view.y * view.z) * dpr); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }, put = (c, t) => t && c.drawImage(t.cv, t.x0, t.y0, t.w, t.h);
    const lay = (which, al) => { const A = coat(which, lo), B = f ? coat(which, hi) : null; if (!A) return; c.globalAlpha = al; c.drawImage(A.cv, BND.x0, BND.y0, w, h); if (f && al === 1) put(c, tileAt(which, lo));
      if (B && B !== A) { if (!turnC) turnC = mk(); if (turnC.width !== bc.width || turnC.height !== bc.height) { turnC.width = bc.width; turnC.height = bc.height; } const q = turnC.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, turnC.width, turnC.height); onMap(q); q.drawImage(B.cv, BND.x0, BND.y0, w, h); put(q, tileAt(which, hi)); q.globalCompositeOperation = 'destination-in'; q.drawImage(seasonMask(lo, f), BND.x0, BND.y0, maskC.width * MASK(), maskC.height * MASK()); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(turnC, 0, 0); c.restore(); }
      c.globalAlpha = 1; };
    onMap(c); lay('t', 1); if (pol > 0) lay('p', pol);
    if (tl) { if (tl.under && ta < 1) put(c, tl.under); c.globalAlpha = ta; put(c, tl); c.globalAlpha = 1; }
    edgePass(c, true); edgePass(c, false); fade(c, v);
  }
  const fade = (c, v) => { if (v <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = v; c.fillStyle = '#000'; c.fillRect(0, 0, bc.width, bc.height); c.restore(); }; // on every sheet but the names
  // paints the part in view at full sharpness: for the season it is now, then, while the glass is out, for the stops around it
  function scheduleTile(soon) {
    if (!S || !bakes.t || tileTimer || veil() >= 1) return;
    const which = pol > .5 ? 'p' : 't', T = tiles[which], sharp = Math.min(view.z * dpr, 3.4), A = seen(), hw = (A[2] - A[0]) / 2, hh = (A[3] - A[1]) / 2;
    const vx0 = Math.max(BND.x0, A[0]), vy0 = Math.max(BND.y0, A[1]), vx1 = Math.min(BND.x1, A[2]), vy1 = Math.min(BND.y1, A[3]);
    const good = (w, want) => { const c = coats[which][Math.round(w)], tile = T.get(w); if (c && c.full && want <= c.k * 1.25) return true; return !!tile && tile.k >= want * .85 && tile.k <= want * 2.4 && tile.x0 <= vx0 && tile.y0 <= vy0 && tile.x0 + tile.w >= vx1 && tile.y0 + tile.h >= vy1; };
    let at = season, want = sharp; if (good(at, want)) { if (!awake || sharp <= bakeK * 1.25) return; want = sharp * .6; at = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - turnTo) - Math.abs(b - turnTo)).find(i => i !== season && !good(i, want)); if (at === undefined) return; }
    if (painting && painting === tileGen) return;
    tileTimer = setTimeout(async () => { tileTimer = 0; const gen = ++tileGen; painting = gen; const mx = hw * .14, my = hh * .14;
      const x0 = Math.max(BND.x0, vx0 - mx), y0 = Math.max(BND.y0, vy0 - my), x1 = Math.min(BND.x1, vx1 + mx), y1 = Math.min(BND.y1, vy1 + my);
      const cv = await paintRegion(S, st, which === 'p', x0, y0, x1 - x0, y1 - y0, want, () => gen !== tileGen || !alive, at);
      if (painting === gen) painting = 0; if (!cv || gen !== tileGen || !alive) return;
      const was = T.get(at); if (was) was.under = null; for (const k of [...T.keys()]) if (!Number.isInteger(k) || !awake) T.delete(k);
      T.set(at, { cv, x0, y0, w: x1 - x0, h: y1 - y0, k: want, which, born: performance.now(), under: was || null }); at === season || season !== turnTo ? redraw(false) : scheduleTile(true);
    }, soon ? 0 : 200);
  }

  // coast, rivers, roads, ranges, the Wall, the compass
  function drawStatic(c, s, tx, ty, z, cull, season) {
    const L = S.lines, px = 1 / z, rz = z / .285, zf = Math.pow(Math.max(rz, .8), .5), polOn = pol > .5;
    const vis = bb => !(bb[2] < cull[0] || bb[0] > cull[2] || bb[3] < cull[1] || bb[1] > cull[3]);
    const lines = (list, w) => { c.beginPath(); let any = false; for (const r of list) { if (!vis(r.bb)) continue; any = true; c.moveTo(r.p[0], r.p[1]); for (let i = 2; i < r.p.length; i += 2) c.lineTo(r.p[i], r.p[i + 1]); } if (any) { c.lineWidth = w; c.stroke(); } };
    c.save(); c.setTransform(s, 0, 0, s, tx, ty); c.lineCap = 'round'; c.lineJoin = 'round';
    if (st.coast) { c.strokeStyle = st.coast.c; c.lineWidth = st.coast.w * Math.pow(rz, .28) * px; const seen = S.shore.filter(q => vis(q.bb)); for (const q of seen) c.stroke(q.path);
      if (rz > 1.6) { c.save(); c.globalAlpha = .26 * sstep(1.6, 2.6, rz); c.lineWidth = .7 * px; c.translate(1.3 * px, 1.1 * px); for (const q of seen) c.stroke(q.path); c.restore(); } }
    for (let pass = WC && rz > 1.6 ? 0 : 1; pass < 2; pass++) { if (!pass) c.globalAlpha = .42 * sstep(1.6, 2.4, rz); c.strokeStyle = pass ? st.river.c : '#9ccfc9';
      for (let b = 1; b <= L.NB; b++) { const wv = .5 + (b - 1) / (L.NB - 1) * 2.5, w = (.3 + .5 * wv) * st.river.k * zf * px; lines(L.rivers.filter(r => r.b === b), pass ? w : w * 3 + 1.2 * px); } c.globalAlpha = 1; }
    if (season > SEASON_NOW) for (const [lo, al] of [[-5, .5], [-8, .8]]) { c.strokeStyle = WC ? '#e3eff2' : st.frozen; c.globalAlpha = al; for (let b = 1; b <= L.NB; b++) { const wv = .5 + (b - 1) / (L.NB - 1) * 2.5, w = (.3 + .5 * wv) * st.river.k * zf * px; lines(L.rivers.filter(r => r.b === b && tempAt((r.bb[0] + r.bb[2]) / 2, (r.bb[1] + r.bb[3]) / 2, season) < lo), w * .72); } c.globalAlpha = 1; }
    c.strokeStyle = st.frozen; lines(L.frozen, .9 * zf * px);
    if (layers.roads) { const dz = Math.pow(rz, .28); c.setLineDash(st.road.dash.map(v => v * dz * px)); c.strokeStyle = polOn ? 'rgba(40,30,20,0.75)' : st.road.c; lines(L.roads, st.road.w * dz * px); c.setLineDash([]); }
    if (WC) drawRelief(c, S, s, z, polOn, cull, season);
    if (vis(L.gorge.bb)) drawGorge(c, L.gorge.p, px, z, !WC, st.frozen);
    drawWall(c, L.wall, px, z, !WC);
    c.restore();
  }
  // ---------- lettering ----------
  const FONT = { sc: '"IM Fell English SC", serif', it: '"IM Fell English", serif', ro: '"IM Fell English", serif' }, fnt = (f, s) => `${f === 'it' ? 'italic ' : ''}${s.toFixed(1)}px ${FONT[f]}`;
  const CWD = {}; const chW = (f, chr) => { const k = f + chr; if (CWD[k] === undefined) { lctx.font = fnt(f, 100); CWD[k] = lctx.measureText(chr).width / 100; } return CWD[k]; };
  const INKS = st.lore || LORE_INK, HAL = [st.halo || [[5, .3], [2.6, .62]], st.seaHal || [[5, .3], [2.6, .62]]];
  const wide = (f, s, t) => { lctx.font = fnt(f, s); return lctx.measureText(t).width; };
  const onSea = (x, y) => sdfAt(S.S, x, y) > 1.5 && (y > POLE_Y0 || polarD(S.N1, S.N2, x, y) > 0);
  const wallH = () => clamp(7.5 * Math.pow(view.z / .68, .62), 4.5, 26);
  const wallY = x => { const W = S.lines.wall; for (let i = 0; i < W.length - 2; i += 2) if (x <= W[i + 2]) return mix(W[i + 1], W[i + 3], clamp((x - W[i]) / (W[i + 2] - W[i] || 1), 0, 1)); return W[W.length - 1]; };
  const grow = (base, e, lo, hi) => clamp(base * Math.pow(view.z / .68, e), lo, hi);
  const nameSize = p => p.major ? grow(17, .3, 13, 26) : p.rank === 1 ? grow(14.6, .3, 12, 21.5) : grow(13.4, .33, 12, 20);
  const markR = p => p.close && CU.mini(p) > .5 ? CU.reach(p) * view.z : p.major ? grow(8.6, .34, 5.4, 14) : p.kind === 'lore' ? grow(7.2, .34, 5.4, 12) : p.rank === 4 ? grow(3.9, .5, 4, 9) : grow(5.2, .4, 3.6, 10);
  let ways = false; const wayOf = new Set(WAYS.map(w => w.p.id));
  // the numbers of the ways: each floats above its crossing, and they move aside for one another
  function setNumbers() { const R = cw <= 760 ? 11 : 12, L = WAYS.map(w => { const x = X(w.at[0]), y = Y(w.at[1]), on = w.how !== 'sea' && w.at[0] > 400; return { w, x0: x, y0: y, sx: on ? x : x - R * 1.9, sy: on ? Y(wallY(w.at[0])) - wallH() - R * 2.6 : y, r: R }; });
    for (let k = 0; k < 60; k++) { let go = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.sx - a.sx, dy = b.sy - a.sy, need = R * 2 + 5; if (Math.hypot(dx, dy) >= need) continue; const want = Math.sqrt(Math.max(0, need * need - dy * dy)), m = (want - dx) / 2 + .1; a.sx -= m; b.sx += m; go = 1; } if (!go) break; } return L; }
  function layoutLabels(now, dt) {
    const c = lctx, z = view.z, polOn = pol > .5, [rx0, ry0, rx1, ry1] = free(), [wx0, wy0, wx1, wy1] = onSheet(win()), pad = cw <= 760 ? 10 : 22, off = (x, y, k, q) => x < rx0 + pad * k || y < ry0 + pad * q || x > rx1 - pad * k || y > ry1 - pad * q, /* off: the mark lies under the page's paper, so it has no name and cannot be pressed */ inR = b => b[0] > rx0 + pad && b[1] > ry0 + pad * .8 && b[2] < rx1 - pad && b[3] < ry1 - pad * .8;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ov.width, ov.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineJoin = 'round';
    const boxes = [], hit = (b, g = 0) => { for (const o of boxes) if (b[0] - g < o[2] && b[2] + g > o[0] && b[1] - g * .4 < o[3] && b[3] + g * .4 > o[1]) return true; return false; };
    const jst = journey ? new Set(journey.def.stops) : null, forced = p => p.id === sel || p.id === hov || (jst && jst.has(p.id)), blocked = opts.blocked ? opts.blocked() : null; if (blocked) for (const b of blocked) boxes.push(b);
    marks = []; tags = []; letters = []; let moving = false; const inside = veil() > .5;
    if (inside) for (const p of site.places) {
      const F = forced(p); if (mythOff(p) && !F) continue; const a = (F ? 1 : p.t ? sstep(p.t * .95, p.t * 1.04, z) : 1) * sstep(.5, 1, veil()); if (a < .03) continue; const sx = X(p.x), sy = Y(p.y), lo = p.kind === 'lore';
      if (sx < wx0 + pad * .5 || sy < wy0 + pad * .5 || sx > wx1 - pad * .5 || sy > wy1 - pad * .5) continue; const k = z * site.s, rx = lo ? 10 : Math.max(5, p.r * k), ry = lo ? 10 : Math.max(5, (p.v || p.r * .7) * k); marks.push({ p, sx, sy, r: Math.min(rx, ry), rx, ry, a, F, off: off(sx, sy, .5, .5) }); if (a > .5 && !p.dot) boxes.push([sx - rx * .6, sy - ry * .6, sx + rx * .6, sy + ry * .6]); if (p.keep) boxes.push([sx + p.keep[0] * k, sy + p.keep[1] * k, sx + p.keep[2] * k, sy + p.keep[3] * k]); // no name over the face in the tree
    }
    const nums = !inside && ways ? setNumbers() : []; for (const q of nums) { if (q.sx < wx0 + pad * .8 || q.sy < wy0 + pad * .7 || q.sx > wx1 - pad * .8 || q.sy > wy1 - pad * .7) continue; marks.push({ p: q.w.p, sx: q.sx, sy: q.sy, r: q.r, a: 1, F: q.w.p.id === sel || q.w.p.id === hov, way: q, off: off(q.sx, q.sy, .8, .7) }); boxes.push([q.sx - q.r, q.sy - q.r, q.sx + q.r, q.sy + q.r]); }
    if (!inside) for (const p of PLACES) {
      if (ways && (wayOf.has(p.id) || (p.rank > 0 && nums.some(q => Math.hypot(X(p.x) - q.sx, Y(p.y) - q.sy) < q.r + 12)))) continue; const F = forced(p); if (mythOff(p) && !(p.id === sel || p.id === hov)) continue; const a = F ? 1 : p.t ? sstep(p.t * .93, p.t * 1.03, z) : 1; if (a < .03) continue;
      const sx = X(p.x), sy = Y(p.y); if (!F && blocked && blocked.some(b => sx > b[0] + 8 && sx < b[2] - 8 && sy > b[1] + 8 && sy < b[3] - 8)) continue; if (sx < wx0 + pad * .8 || sy < wy0 + pad * .7 || sx > wx1 - pad * .8 || sy > wy1 - pad * .7) continue; const r = markR(p); marks.push({ p, sx, sy, r, a, F, off: off(sx, sy, .8, .7) }); if (a > .5) boxes.push([sx - r, sy - r, sx + r, sy + r]);
    }
    if (!inside && opts.scale !== false && ry1 >= (bare ? win() : clear())[3] - 2) { const x = rx0 + (cw <= 760 ? 24 : 46), y = ry1 - (cw <= 760 ? 26 : 44); boxes.push([x - 4, y - 24, x + 155, y + 6]); }
    if (!inside) { const W = S.lines.wall, h = wallH(); for (let i = 0; i < W.length - 2; i += 2) boxes.push([X(W[i]), Y(W[i + 1]) - h, X(W[i + 2]), Y(W[i + 1])]); }
    // with the degrees written out, the great castles choose their side first, away from the regions' letters if they can; a region's name gives way where it would be written over
    const late = layers.temps && !inside, soft = [], firm = [], over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const jobs = []; for (const m of marks) if (!m.way || m.F && !m.p.id.startsWith('name:')) jobs.push({ m, o: m.F ? 0 : [2, 3, 5, 7, 9][m.p.rank] + (m.rx && m.p.kind === 'lore' ? .5 : 0) });
    const shut = l => l.w && l.w > 0 !== !!ways, named = sel && !inside ? LABELS.reduce((a, l, i) => 'name:' + l.t === sel && !shut(l) && !(l.cut && z > l.z[1]) && !(a >= 0 && z < l.z[0] * .9) ? i : a, -1) : -1; // a lettered name picked in the search: always shown, with a ring
    if (!inside) LABELS.forEach((l, i) => { if (i === named) { jobs.push({ l, i, o: .5 }); return; } if (shut(l) || z < l.z[0] * (l.c === 'wall' ? 1 : .9) || z > l.z[1] || mythOff(l)) return; if (l.m === 't' && polOn || l.m === 'p' && !polOn) return; if (late && l.c === 'region') soft.push(...curve(l).bx); jobs.push({ l, i, o: late && l.c === 'region' ? 2.4 : l.c === 'wall' ? 1 : { realm: 1.5, sea: 1.5, region: 1.6, bay: 4, wood: 4.5, range: 4.5, shore: 6, river: 6.5, tale: 6, folk: 8 }[l.c] }); });
    jobs.sort((a, b) => a.o - b.o);
    const step = still() || !ready ? 1 : dt / 170, ease = (key, on) => { let q = state.get(key); if (!q) state.set(key, q = { a: 0 }); const t = on ? 1 : 0; q.a = t > q.a ? Math.min(t, q.a + step) : Math.max(t, q.a - step); if (q.a !== t) moving = true; return q; };
    if (!layers.labels) { for (const m of marks) if (m.F) m.rx ? layPart(m) : layName(m); if (named >= 0) layCurve(LABELS[named], named); } else for (const j of jobs) j.m ? (j.m.rx ? layPart(j.m) : layName(j.m)) : layCurve(j.l, j.i);
    // the parts of a castle: the building itself is the mark, and its name stands beside it
    function layPart(m) {
      const p = m.p, lo = p.kind === 'lore', f = lo ? 'it' : p.rank === 1 ? 'sc' : 'ro', q0 = Math.pow(z / CU.fit(site), .3), size = clamp((lo ? 14.5 : p.rank === 1 ? 17.5 : 15.5) * (cw <= 760 ? .9 : 1) * q0, 12.5, 23), w = wide(f, size, p.name), h = size * .92, key = 's' + p.id, old = state.get(key), room = p.id === sel ? 9 : 0, gx = m.rx * (lo ? 1 : .92) + 5 + room, gy = m.ry * (lo ? 1 : .92) + 3 + room;
      const box = k => { const s = k.includes('l') ? -1 : k.includes('r') ? 1 : 0, v = k.includes('t') ? -1 : k.includes('b') ? 1 : 0, cx = m.sx + (v ? s * (w / 2 + m.rx * .1) : s * (gx + w / 2)), cy = m.sy + v * (gy + h / 2); return [cx - w / 2 - 2, cy - h / 2, cx + w / 2 + 2, cy + h / 2, cx, cy]; };
      const first = p.lab || 'b'; let cands = [first, ...['b', 't', 'r', 'l', 'br', 'bl', 'tr', 'tl'].filter(k => k !== first)]; if (p.dot) cands = ['c', first]; if (old && old.c && old.a > 0 && cands.includes(old.c)) cands = [old.c, ...cands.filter(k => k !== old.c)];
      const own = o => o[0] === m.sx - m.rx * .6 && o[1] === m.sy - m.ry * .6; let got = null; if (m.a > .5 && !m.off) for (const k of cands) { const b = box(k); if (!inR(b) || boxes.some(o => !own(o) && b[0] - 2 < o[2] && b[2] + 2 > o[0] && b[1] - 1 < o[3] && b[3] + 1 > o[1])) continue; got = [k, b]; break; }
      if (!got && m.F && !m.off) for (const k of cands) { const b = box(k); if (inR(b)) { got = [k, b]; break; } }
      const q = ease(key, !!got); if (got) { q.c = got[0]; boxes.push(got[1].slice(0, 4)); tags.push([got[1], p]); } m.named = !!got; if (q.a < .02 || !q.c) return; const b = got ? got[1] : box(q.c), col = lo ? INKS[p.tag] || st.ink : st.ink;
      c.globalAlpha = q.a * Math.min(1, m.a * 1.2); c.font = fnt(f, size); c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [wd, al] of st.bold ? [[5, .3], [2.8, .8]] : [[6.5, .5], [3.4, .86]]) { c.lineWidth = wd; c.strokeStyle = st.paper + al + ')'; c.strokeText(p.name, b[4], b[5]); }
      c.fillStyle = col; if (st.bold) { c.lineWidth = st.bold; c.strokeStyle = col; c.strokeText(p.name, b[4], b[5]); } c.fillText(p.name, b[4], b[5]); c.globalAlpha = 1;
    }
    function layName(m) {
      const p = m.p, size = nameSize(p), f = p.major ? 'sc' : p.kind === 'lore' ? 'it' : 'ro', deg = layers.temps && (p.major || p.id === sel) ? ones(degrees(tempAt(p.x, p.y, season))) : '', ds = Math.max(13, size * .96), nw = wide(f, size, p.name), dw = deg ? wide('ro', ds, deg) + size * .42 : 0, w = nw + dw, h = size * .92, g = m.r + 4, key = 'p' + p.id, old = state.get(key), q0 = old || {}, strict = p.nlab && !p.major;
      let cands = strict ? [p.nlab] : p.lab === 'l' ? ['l', 'r', 't', 'b', 'tl', 'bl'] : ['r', 'l', 'b', 't', 'br', 'tr', 'bl', 'tl']; if (p.nlab && p.major) cands = [p.nlab, 'r', 'br', 'bl', 'l']; else if (p.kind === 'watch' && !strict) cands = ['b', 'br', 'bl', 'r', 'l']; if (p.shy && cw <= 760) cands = ['l', 'bl', 'tl']; if (old && old.c && old.a > 0 && cands.includes(old.c)) cands = [old.c, ...cands.filter(q => q !== old.c)];
      const boxOf = k => { const up = k[0] === 't' && (p.region === 'The Wall' || p.kind === 'watch') ? Math.max(0, m.sy - g - (Y(wallY(p.x)) - wallH() - 3)) : 0; const cx = k === 'r' ? m.sx + g + w / 2 : k === 'l' ? m.sx - g - w / 2 : k === 'tr' || k === 'br' ? m.sx + g * .5 + w / 2 : k === 'tl' || k === 'bl' ? m.sx - g * .5 - w / 2 : m.sx, cy = k[0] === 't' ? m.sy - g - h / 2 - up : k[0] === 'b' ? m.sy + g + h / 2 : m.sy + (p.nlab && p.major ? 5 : 0); return [cx - w / 2 - 1, cy - h / 2, cx + w / 2 + 1, cy + h / 2, cx, cy]; };
      // the degrees change as the glass is turned: room is kept for the widest, so names do not jump about
      const more = deg ? Math.max(0, wide('ro', ds, '\u2013l8\u00b0') + size * .42 - dw) : 0, room = (b, k) => !more ? b : /r/.test(k) ? [b[0], b[1], b[2] + more, b[3]] : /l/.test(k) ? [b[0] - more, b[1], b[2], b[3]] : [b[0] - more / 2, b[1], b[2] + more / 2, b[3]], big = late && p.major;
      let pickd = null; if (m.a > .5 && !m.off) for (const near of big ? [1, 0] : [0]) { for (const k of cands) { const b = boxOf(k); if (!inR(room(b, k)) || hit(room(b, k), 2) || near && soft.some(o => over(b, o) > 0)) continue; pickd = [k, b]; break; } if (pickd) break; }
      if (!pickd && big && !m.off) { let best = 1e9; for (const k of [...new Set([...cands, 'r', 'l', 'b', 't', 'br', 'tr', 'bl', 'tl'])]) { const b = boxOf(k); if (!inR(b)) continue; let v = k === q0.c ? -30 : 0; for (const o of boxes) v += over(b, o); for (const o of soft) v += over(b, o) * .4; if (v < best) { best = v; pickd = [k, b]; } } }
      if (!pickd && (p.major || m.F) && !m.off) for (const k of cands) { const b = boxOf(k); if (inR(b)) { pickd = [k, b]; break; } }
      if (pickd && big) firm.push(pickd[1]);
      const q = ease(key, !!pickd); if (pickd) { q.c = pickd[0]; boxes.push(pickd[1].slice(0, 4)); tags.push([pickd[1], p]); } if (q.a < .02 || !q.c) return; const b = pickd ? pickd[1] : boxOf(q.c), cx = b[4], cy = b[5];
      const sea = [-.35, 0, .35].filter(t => onSea((cx + t * w - mcx) / z + view.x, (cy - mcy) / z + view.y)).length >= 2, col = sea ? (p.kind === 'lore' ? '#d5eef4' : st.seaInk) : p.kind === 'lore' ? INKS[p.tag] || st.ink : st.ink, gl = sea ? st.seaHalo : st.paper;
      c.globalAlpha = q.a * Math.min(1, m.a * 1.2); c.font = fnt(f, size); c.textAlign = 'center'; c.textBaseline = 'middle';
      const nx = cx - dw / 2; for (const [wd, al] of sea ? HAL[1] : HAL[0]) { c.lineWidth = wd; c.strokeStyle = gl + al + ')'; c.strokeText(p.name, nx, cy); } c.fillStyle = col; if (st.bold && !sea) { c.lineWidth = st.bold; c.strokeStyle = col; c.strokeText(p.name, nx, cy); } c.fillText(p.name, nx, cy);
      if (deg) { c.font = fnt('ro', ds); c.textAlign = 'right'; const x = cx + w / 2, cold = tempAt(p.x, p.y, season) <= .5; for (const [wd, al] of sea ? [[5.5, .4], [3, .75]] : [[7, .45], [4.2, .9]]) { c.lineWidth = wd; c.strokeStyle = gl + al + ')'; c.strokeText(deg, x, cy + size * .04); } c.fillStyle = sea ? (cold ? '#cfeaf6' : '#f6dcb0') : cold ? '#14506f' : '#8f4a1c'; c.lineWidth = st.bold && !sea ? st.bold : .55; c.strokeStyle = c.fillStyle; c.strokeText(deg, x, cy + size * .04); c.fillText(deg, x, cy + size * .04); c.textAlign = 'center'; } c.globalAlpha = 1;
    }
    function curve(l) {
      const K = LET[l.c], t = polOn && l.pt ? l.pt : l.t, n = t.length, [A, B, C] = l.p, qx = 2 * B[0] - .5 * (A[0] + C[0]), qy = 2 * B[1] - .5 * (A[1] + C[1]);
      let size = clamp(K.w * z, K.px[0], K.px[1]) * (st.up && st.up[l.c] || 1); const pts = [], cum = [0]; for (let k = 0; k <= 24; k++) { const u = k / 24, v = 1 - u; pts.push([X(v * v * A[0] + 2 * u * v * qx + u * u * C[0]), Y(v * v * A[1] + 2 * u * v * qy + u * u * C[1])]); if (k) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); }
      const PL = cum[24]; let nat = 0; for (const q of t) nat += chW(K.f, q); const need = s => nat * s + K.sp[0] * s * (n - 1); if (need(size) > PL) size = Math.max(K.px[0] * (st.up && st.up[l.c] || 1), PL / (nat + K.sp[0] * (n - 1)));
      const fits = need(size) <= PL * 1.32, sp = clamp((PL - nat * size) / (n - 1), K.sp[0] * size, K.sp[1] * size), tot = nat * size + sp * (n - 1); let d = (PL - tot) / 2; const gs = [], bx = [];
      for (const q of t) { const wq = chW(K.f, q) * size, m = d + wq / 2; let k = 1; while (k < 24 && cum[k] < m) k++; const f = (m - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), a = pts[k - 1], b = pts[k]; gs.push([q, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]); d += wq + sp; }
      for (let k = 0; k < n; k++) { const g = gs[k], h = size * .5, e = gs[k + 1] || g; bx.push([Math.min(g[1], e[1]) - h * .7, Math.min(g[2], e[2]) - h, Math.max(g[1], e[1]) + h * .7, Math.max(g[2], e[2]) + h]); }
      return { n, gs, bx, size, fits, K };
    }
    function layCurve(l, i) {
      const { n, gs, bx, size, fits, K } = curve(l), B = l.p[1];
      const big = l.c === 'realm' || l.c === 'sea' || l.c === 'region' || l.c === 'wall', inside = bx.every(inR), on = i === named || fits && inside && (big || !bx.some(b => hit(b, 1))) && !(late && l.c === 'region' && bx.some(b => firm.some(o => over(b, o) > 0)));
      const q = ease('l' + i, on), a = i === named ? q.a : q.a * sstep(l.z[0] * .9, Math.max(.01, l.z[0]) * 1.04, z || 1) * (1 - sstep(l.z[1] * (l.cut ? .97 : .72), l.z[1], z)); if (on) for (const b of bx) boxes.push(b); if (a < .02) return; if (on && l.lore && a > .3) letters.push([bx, l]); // a name with a note can be pressed
      const sea = l.c === 'sea' && !l.ink || l.c === 'bay' || l.ink === 'sea', wood = l.c === 'wood' && !(st.bold && B[1] < 380), col = l.ink === 'ice' ? st.let.ice : sea ? st.seaInk : wood ? '#f3f6ea' : st.let[l.c], gl = sea ? st.seaHalo : wood ? (polOn ? 'rgba(48,40,32,' : 'rgba(20,46,34,') : st.paper, G = l.c === 'wall' ? .8 : big ? (sea ? .16 : .3) : wood ? .7 : .55;
      c.globalAlpha = a * (l.c === 'sea' ? .92 : 1); c.font = fnt(K.f, size); c.textAlign = 'center'; c.textBaseline = 'middle';
      const rock = st.halo && !sea && !wood, HP = rock ? st.halo : [[5.5, G * .5], [2.6, G]];
      for (let ps = 0; ps <= HP.length; ps++) for (const g of gs) { if (g[0] === ' ') continue; c.save(); c.translate(g[1], g[2]); c.rotate(g[3]); if (ps === HP.length) { c.fillStyle = col; if (rock) { c.lineWidth = st.bold; c.strokeStyle = col; c.strokeText(g[0], 0, 0); } c.fillText(g[0], 0, 0); } else { c.lineWidth = HP[ps][0]; c.strokeStyle = gl + HP[ps][1] + ')'; c.strokeText(g[0], 0, 0); } c.restore(); }
      c.globalAlpha = 1; if (i === named) ringName(c, gs, size, q.a); else if (hov === 'name:' + l.t) ringName(c, gs, size, q.a * .5);
    }
    for (const m of marks) drawMark(c, m); if (!inside) { if (!bleed) drawScale(c, clear(), 1); else for (const [k, w, on] of [['scale', clear(), !bare], ['scale-bare', win(), bare]]) drawScale(c, w, ease(k, on).a); } return moving; // it stands in the corner that is free, and changes corner by fading
  }
  // someone has drawn round this name in red ink
  function ringName(c, gs, size, a) {
    const n = gs.length, off = (g, k, e) => [g[1] + Math.sin(g[3]) * k * size + Math.cos(g[3]) * e * size, g[2] - Math.cos(g[3]) * k * size + Math.sin(g[3]) * e * size], P = [], q = Math.max(1, Math.round(n / 9));
    for (let i = 0; i < n; i += q) P.push(off(gs[i], .86 + .07 * Math.sin(i * 1.9), 0)); const A = gs[0], Z = gs[n - 1]; P.push(off(Z, .8, .5), off(Z, .06, 1.02), off(Z, -.68, .5));
    for (let i = n - 1; i >= 0; i -= q) P.push(off(gs[i], -.8 - .07 * Math.sin(i * 1.3), 0)); P.push(off(A, -.62, -.55), off(A, .04, -1), off(A, .84, -.5), off(gs[Math.min(n - 1, q)], 1.04, 0), off(gs[Math.min(n - 1, 2 * q)], 1.08, .1));
    c.save(); c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
    c.lineWidth = 5.5; c.strokeStyle = (WC ? st.paper : st.seaHalo) + '.6)'; c.stroke(); c.lineWidth = 2; c.strokeStyle = st.sel; c.stroke(); c.restore();
  }
  function drawMark(c, m) {
    if (m.rx) { const p = m.p, on = p.id === sel, hv = p.id === hov; c.globalAlpha = m.a;
      if ((on || hv) && !p.dot) { c.save(); c.translate(m.sx, m.sy); c.rotate(-.12); c.lineWidth = on ? 2.2 : 1.4; const loop = () => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.7 - .3, w = Math.sin(a * 2.3) * 1.2 + i * .04; c.lineTo(Math.cos(a) * (m.rx + 6 + w), Math.sin(a) * (m.ry + 6 + w)); } c.stroke(); }; c.lineWidth += 3; c.strokeStyle = st.paper + '.6)'; loop(); c.lineWidth -= 3; c.strokeStyle = st.sel; loop(); c.restore(); }
      if (p.kind === 'lore') drawPic(c, ICON[p.id], m.sx, m.sy, 11, INKS[p.tag] || st.ink, st.paper); else if (!m.named && !p.dot) { c.beginPath(); c.arc(m.sx, m.sy, 3.4, 0, 6.2832); c.fillStyle = st.ink; c.fill(); c.lineWidth = 1.6; c.strokeStyle = st.paper + '.95)'; c.stroke(); }
      c.globalAlpha = 1; return; }
    if (m.way) { drawNumber(c, m); return; } const p = m.p, sea = onSea(p.x, p.y), on = p.id === sel, hv = p.id === hov; c.globalAlpha = m.a;
    if (on || hv) { c.save(); c.translate(m.sx, m.sy); c.rotate(-.25); c.lineWidth = on ? 2 : 1.3; c.strokeStyle = st.sel; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.7 - .3, r = m.r + 6 + Math.sin(a * 2.3) * .9 + i * .03; c.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * .95); } c.stroke(); c.restore(); }
    if (p.close && CU.mini(p) > .5) { /* its own small painting is the mark */ } else if (p.kind === 'lore') drawPic(c, ICON[p.id], m.sx, m.sy, m.r * 1.25, sea ? '#d9f0f5' : INKS[p.tag] || st.ink, sea ? st.seaHalo : st.paper);
    else drawKeep(c, p, m.sx, m.sy, m.r, p.kind === 'city' || p.kind === 'town' || p.kind === 'inn' ? '#7d2a20' : st.ink, st.paper, p.major ? p.col || '#a23327' : null);
    c.globalAlpha = 1;
  }
  // a number in a dab of ink, with a thread down to the crossing
  function drawNumber(c, m) {
    const q = m.way, w = q.w, on = w.p.id === sel, hv = w.p.id === hov, col = LORE_INK[w.tag] || LORE_INK.canon, d = Math.hypot(q.x0 - q.sx, q.y0 - q.sy);
    if (d > q.r + 3) { const a = [q.sx + (q.x0 - q.sx) * q.r / d, q.sy + (q.y0 - q.sy) * q.r / d]; for (const [lw, s] of [[4.4, st.paper + '.8)'], [1.3, WC ? 'rgba(38,49,58,.75)' : 'rgba(38,49,58,.85)']]) { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); c.moveTo(...a); c.lineTo(q.x0, q.y0); c.stroke(); } }
    const blob = r => { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832, k = r * (1 + .05 * Math.sin(a * 3 + w.n * 1.7) + .03 * Math.sin(a * 5 + w.n)); c.lineTo(q.sx + Math.cos(a) * k, q.sy + Math.sin(a) * k); } c.closePath(); };
    blob(q.r + 2.4); c.fillStyle = st.paper + '.95)'; c.fill(); if (on || hv) { c.lineWidth = on ? 2.4 : 1.4; c.strokeStyle = st.sel; blob(q.r + 5); c.stroke(); } blob(q.r); c.fillStyle = col; c.fill(); c.fillStyle = '#fbf8f0'; c.font = fnt('ro', q.r * 1.42); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w.n, q.sx, q.sy + .5);
  }
  // scale of leagues, set by the Wall, which the books make a hundred leagues long
  function drawScale(c, w0, al) {
    if (opts.scale === false || al < .02) return; const [x0, , , y1] = onSheet(w0), z = view.z, L = [200, 100, 50, 25, 10, 5].find(l => l * LEAGUE * z <= 150) || 5, w = L * LEAGUE * z, x = x0 + (cw <= 760 ? 24 : 46), y = y1 - (cw <= 760 ? 26 : 44); if (y1 < w0[3] - 2) return; c.globalAlpha = al;
    c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = st.seaHalo + '.28)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); c.lineCap = 'butt'; c.strokeStyle = st.seaInk; c.lineWidth = 1.2; c.strokeRect(x, y - 2.5, w, 5); c.fillStyle = st.seaInk; for (let i = 0; i < 4; i += 2) c.fillRect(x + w * i / 4, y - 2.5, w / 4, 5);
    c.font = fnt('it', 14); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const t = L + ' leagues'; c.lineWidth = 3; c.strokeStyle = st.seaHalo + '.45)'; c.strokeText(t, x, y - 8); c.fillText(t, x, y - 8); c.globalAlpha = 1;
  }
  function drawOverlay(full, now, dt, force) {
    const s = view.z * dpr, tx = (mcx - view.x * view.z) * dpr, ty = (mcy - view.y * view.z) * dpr; let moving = false;
    const v = veil(); if (full) { const c = ictx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ink.width, ink.height);
      if (v >= 1) { /* only the close-up is showing */ }
      else if (view.z <= fitZ * 1.4) { const [lo, f, hi] = stopAt(); c.setTransform(s, 0, 0, s, tx, ty); c.imageSmoothingQuality = 'high'; for (const [i, a] of [[lo, 1], [hi, f]]) if (a) { c.globalAlpha = a; c.drawImage(farInk(i), BND.x0, BND.y0, BND.x1 - BND.x0, BND.y1 - BND.y0); } c.globalAlpha = 1; }
      else { const A = seen(); drawStatic(c, s, tx, ty, view.z, [A[0] - 40, A[1] - 40, A[2] + 40, A[3] + 40], season); }
      c.setTransform(s, 0, 0, s, tx, ty); if (v < 1) compass(c, -190, 330, clamp(62 * view.z, 26, 92) / view.z, 1 / view.z, st.ink, layers.myth && !layers.hide.legend, st.seaInk, view.z > .5); fade(c, v); c.save(); CU.draw(c, s, tx, ty); if (v > 0) { c.globalAlpha = v; edgePass(c, true); } c.restore(); edgePass(c, false); }
    if (full || labDirty) { moving = layoutLabels(now, dt); labDirty = moving; }
    if (shown('mist', mist, mctx, layers.weather && v < 1)) drawMist(now, force);
    const waysOn = ways && v < 1; if (shown('trip', fx, ctx, !!journey || waysOn) && (!same('trip', [journey, waysOn, view.x, view.y, view.z]) || (journey && !journey.done) || force)) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fx.width, fx.height); if (waysOn) { ctx.save(); ctx.setTransform(s, 0, 0, s, tx, ty); ctx.globalAlpha = 1 - v; drawWays(ctx, 1 / view.z, LORE_INK, st.paper); ctx.restore(); } if (journey) drawJourney(s, tx, ty, now); }
    return moving;
  }
  // a sheet with nothing on it is wiped once and taken off the page, so the browser has one layer less to lay down
  function shown(k, cv, c, on) {
    if (on) { if (cv.style.display === 'none') { cv.style.display = 'block'; drew[k] = null; } return true; }
    if (cv.style.display !== 'none') { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; } return false;
  }
  // seen from far off, the ink is one small picture that is only redrawn when a layer changes
  function farInk(i) {
    const key = [cw, ch, dpr, pol > .5, layers.roads].join(), had = fars.get(i); if (had && had.key === key) return had.cv; const z = fitZ * 1.2, k = z * dpr, cv = had ? had.cv : mk(); cv.width = Math.ceil((BND.x1 - BND.x0) * k); cv.height = Math.ceil((BND.y1 - BND.y0) * k);
    drawStatic(cv.getContext('2d'), k, -BND.x0 * k, -BND.y0 * k, z, [BND.x0, BND.y0, BND.x1, BND.y1], i); const keep = !awake ? 2 : cw <= 760 ? 4 : 5; while (!had && fars.size >= keep) fars.delete([...fars.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i))[0]); fars.set(i, { key, cv }); return cv;
  }
  // The mist drifts by itself: this is all that is painted while the map lies still, about MIST_FPS times a second.
  // When the map moves it is painted on every frame, so it stays fixed to the land.
  function drawMist(now, force) {
    const calm = still(), due = !calm && now - mistAt >= 800 / MIST_FPS; if (same('mist', [view.x, view.y, view.z, calm]) && !due && !force) return; mistAt = now;
    const c = mctx, t = calm ? 0 : now / 1000, spr = puffSprite(), kx = mist.width / cw, ky = mist.height / ch, z = view.z; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, mist.width, mist.height);
    c.setTransform(z * kx, 0, 0, z * ky, (mcx - view.x * z) * kx, (mcy - view.y * z) * ky);
    for (const f of puffs) { const u = ((f.x0 + t * f.sp) % 1700 + 1700) % 1700, x = u - 260, y = f.y + Math.sin(t * .2 + f.x0) * 5; c.globalAlpha = f.a * Math.sin(u / 1700 * Math.PI); c.drawImage(spr, x - f.rr * 1.5, y - f.rr * .42, f.rr * 3, f.rr * .84); }
    c.globalAlpha = 1; edgePass(c, false, kx, ky); fade(c, veil());
  }
  function drawJourney(s, tx, ty, now) {
    const J = journey, p = still() ? 1 : clamp((now - J.start) / J.dur, 0, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, d = e * J.total, px = 1 / (s / dpr);
    const c = ctx; c.save(); c.setTransform(s, 0, 0, s, tx, ty); c.lineCap = 'round'; c.lineJoin = 'round'; let tip = null;
    for (const sg of J.segs) { if (d <= sg.d0) break; const pts = [];
      for (let i = 0; i < sg.pts.length; i++) { if (sg.cum[i] <= d) pts.push(sg.pts[i]); else { const a = sg.pts[i - 1], b = sg.pts[i], q = (d - sg.cum[i - 1]) / (sg.cum[i] - sg.cum[i - 1]); pts.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]); break; } }
      if (pts.length < 2) continue;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.setLineDash([]); c.strokeStyle = 'rgba(247,243,234,0.8)'; c.lineWidth = 6.5 * px; c.stroke();
      if (sg.mode === 'sea') { c.setLineDash([7 * px, 5 * px]); c.strokeStyle = '#1d4e60'; } else if (sg.mode === 'trail') { c.setLineDash([1.5 * px, 6 * px]); c.strokeStyle = LORE_INK.legend; } else c.strokeStyle = '#a23327';
      c.lineWidth = 3 * px; c.stroke(); tip = pts[pts.length - 1]; }
    c.setLineDash([]);
    if (tip && p < 1) { c.fillStyle = '#a23327'; c.beginPath(); c.arc(tip[0], tip[1], 4.5 * px, 0, 6.2832); c.fill(); c.globalAlpha = .45; c.strokeStyle = '#a23327'; c.lineWidth = 1.5 * px; c.beginPath(); c.arc(tip[0], tip[1], (9 + 3 * Math.sin(now / 180)) * px, 0, 6.2832); c.stroke(); }
    c.restore(); let step = -1; J.stopD.forEach((sd, i) => { if (d >= sd - 1) step = i; }); if (step !== J.step) { J.step = step; opts.onJourney && opts.onJourney(J.def.id, step); } J.done = p >= 1;
  }
  // the first showing: the painting soaks into the sheet from the Wall outwards
  let rvC = null, rvT = null;
  function revealPass(t) {
    const w = Math.max(40, Math.round(cw / 7)), h = Math.max(40, Math.round(ch / 7)); if (!rvC || rvC.width !== w) { rvC = mk(); rvC.width = w; rvC.height = h; rvT = noiseTile(33); }
    const g = rvC.getContext('2d'), I = g.createImageData(w, h), cx = X(520) / 7, cy = Y(300) / 7, R = Math.hypot(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.hypot(x - cx, (y - cy) * 1.15) / R * .72 + nsm(rvT, x * .5, y * .5) * .34 + nsm(rvT, x * 2 + 9, y * 2) * .06; I.data[(y * w + x) * 4 + 3] = (1 - sstep(t * 1.25 - .1, t * 1.25, v)) * 255; }
    g.putImageData(I, 0, 0); for (const [c, q] of [[bctx, bc], [ictx, ink], [mctx, mist], [ctx, fx], [lctx, ov]]) { if (q.style.display === 'none') continue; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.imageSmoothingEnabled = true; c.drawImage(rvC, 0, 0, q.width, q.height); c.restore(); }
  }

  function request() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  function redraw(viewChanged) { needOv = true; if (viewChanged && painting && tiles[pol > .5 ? 'p' : 't'].size) { tileGen++; } request(); }
  function frame(t) {
    raf = 0; if (!alive || !S || !cw) return;
    const dt = lastT ? Math.min(100, t - lastT) : 16, now = performance.now(); lastT = t; if (!ready && fontsOk && bakes.t && !fly) clearHome(); let anim = false, dirty = needOv;
    if (fly) { const u = fly.dur ? clamp((now - fly.t0) / fly.dur, 0, 1) : 1, e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      view.z = Math.exp(mix(Math.log(fly.a.z), Math.log(fly.b.z), e));const w = Math.abs(Math.log(fly.b.z / fly.a.z)) > .7 ? 1 - (1 / view.z - 1 / fly.b.z) / (1 / fly.a.z - 1 / fly.b.z) : e; view.x = mix(fly.a.x, fly.b.x, w); view.y = mix(fly.a.y, fly.b.y, w); Object.assign(tgt, view); anim = dirty = true; if (u >= 1) fly = null; }
    if (vel && !still()) { view.x -= vel[0] * dt / view.z; view.y -= vel[1] * dt / view.z; clampV(view); tgt.x = view.x; tgt.y = view.y; const f = Math.exp(-dt / 190); vel[0] *= f; vel[1] *= f; anim = dirty = true; if (Math.hypot(vel[0], vel[1]) < .02) vel = null; } else vel = null;
    if (Math.abs(tgt.z - view.z) > view.z * 1e-4) { view.z += (tgt.z - view.z) * (still() ? 1 : .26); anim = dirty = true; } else if (view.z !== tgt.z) { view.z = tgt.z; dirty = true; }
    if (anchor) { view.x = anchor.wx - (anchor.sx - mcx) / view.z; view.y = anchor.wy - (anchor.sy - mcy) / view.z; clampV(view); tgt.x = view.x; tgt.y = view.y; if (!anim) anchor = null; }
    if (fill(dt)) anim = dirty = true;
    if (season !== turnTo) { const d = turnTo - season, e = d * (1 - Math.exp(-dt / (held ? 60 : 210))), cap = dt * (held ? .012 : .0032); if (painting) tileGen++; season = still() || !ready || Math.abs(d) < .004 ? turnTo : season + clamp(e, -cap, cap); anim = dirty = true; opts.onSeason && opts.onSeason(season, season === turnTo); }
    const pt = mode === 'political' && bakes.p ? 1 : 0;
    if (pol !== pt) { const prev = pol; pol = still() ? pt : pt > pol ? Math.min(pt, pol + dt / 420) : Math.max(pt, pol - dt / 420); anim = true; if ((prev > .5) !== (pol > .5)) dirty = true; }
    const v0 = veil(), soak = !ready || revealT > 0; if (soak) labDirty = true; // while it soaks in, every sheet is cut by a mask, so all are painted afresh
    drawBase(now, soak); { const tl = tileAt(pol > .5 ? 'p' : 't', season); if (tl) { if (!still() && now - tl.born < 300) anim = true; else tl.under = null; } }
    const moving = drawOverlay(dirty || soak, now, dt, soak); needOv = false;
    if (site && !fly && view.z <= top() && tgt.z <= top()) site = null; { const id = veil() > .5 ? site.id : null; if (id !== openSite) { openSite = id; opts.onSite && opts.onSite(id); } }
    if (view.z !== lastZ) { lastZ = view.z; opts.onView && opts.onView(view.z); }
    if (!ready && fontsOk && bakes.t) { ready = true; revealT = opts.intro && !still() ? now : -1; opts.onReady && opts.onReady(); }
    if (ready && revealT > 0) { const u = (now - revealT) / 2100; if (u < 1) { revealPass(1 - Math.pow(1 - u, 1.7)); anim = true; } else { revealT = -1; opts.onIntroEnd && opts.onIntroEnd(); } } else if (!ready) for (const c of [bctx, ictx, mctx, ctx, lctx]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bc.width, bc.height); }
    if (rim && (dirty || soak)) frameLines();
    if (!anim && awake && !v0 && view.z <= fitZ * 1.4) { const n = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - season) - Math.abs(b - season)).find(i => !fars.has(i)); if (n !== undefined && (fars.size < (cw <= 760 ? 4 : 5))) { farInk(n); setTimeout(request, 30); } else if (S && !maskC) seasonMask(0, .5); } // the ink of the other seasons, one at a time, while the glass is out and nothing moves
    if (!anim) { scheduleTile(!tiles[pol > .5 ? 'p' : 't'].size); CU.wake(); CU.sharpen(site); settle(); } clearTimeout(mistTimer); mistTimer = 0;
    if (anim || moving || (journey && !journey.done)) request();
    else { lastT = 0; if (layers.weather && !still() && veil() < 1) mistTimer = setTimeout(request, 1000 / MIST_FPS - 8); } // at rest only the mist wakes the page; without it nothing runs
  }

  // ---------- hands ----------
  const pos = e => { const r = ov.getBoundingClientRect(); return { sx: (e.clientX - r.left) * (cw / r.width), sy: (e.clientY - r.top) * (ch / r.height) }; };
  const stop = () => { fly = null; vel = null; tgt.x = view.x; tgt.y = view.y; tgt.z = view.z; };
  function zoomAt(sx, sy, z) { reach(z, view.x + (sx - mcx) / view.z, view.y + (sy - mcy) / view.z); z = clamp(z, zMin(), zMax()); anchor = { wx: view.x + (sx - mcx) / view.z, wy: view.y + (sy - mcy) / view.z, sx, sy }; tgt.z = z; redraw(true); }
  // a place first; then a lettered name that has a note
  const pick = (p, touch) => pickPlace(p, touch) || pickName(p, touch ? 7 : 1);
  function pickName(p, e) { for (const [bx, l] of letters) if (bx.some(b => p.sx > b[0] - e && p.sx < b[2] + e && p.sy > b[1] - e && p.sy < b[3] + e)) { const m = Math.floor(bx.length / 2), b = bx[m]; return { id: 'name:' + l.t, x: ((b[0] + b[2]) / 2 - mcx) / view.z + view.x, y: ((b[1] + b[3]) / 2 - mcy) / view.z + view.y }; } return null; }
  function pickPlace(p, touch) { let best = null, bd = 1e9; if (marks.some(m => m.rx)) { for (const [b, q] of tags) if (p.sx > b[0] - 2 && p.sx < b[2] + 2 && p.sy > b[1] - 3 && p.sy < b[3] + 3) return q; const e = touch ? 12 : 4; for (const m of marks) { if (m.a < .5 || m.p.dot || m.off) continue; const d = Math.hypot((m.sx - p.sx) / (m.rx + e), (m.sy - p.sy) / (m.ry + e)) - (m.p.kind === 'lore' ? .5 : 0); if (d < 1 && d < bd) { bd = d; best = m.p; } } return best; } for (const m of marks) { if (m.a < .5 || m.off) continue; const d = Math.hypot(m.sx - p.sx, m.sy - p.sy); if (d < Math.max(touch ? 24 : 12, m.r + 6) && d < bd) { bd = d; best = m.p; } } if (!best) for (const [b, q] of tags) if (p.sx > b[0] - 2 && p.sx < b[2] + 2 && p.sy > b[1] - 3 && p.sy < b[3] + 3) return q; return best; }
  function startFly(b) { anchor = null; vel = null; give = bare ? [0, 0, 0, 0] : [...M]; clampV(b); const a = { ...view }, far = Math.abs(Math.log(b.z / a.z)) + Math.hypot(b.x - a.x, b.y - a.y) * a.z / Math.max(200, mw); fly = { a, b, t0: performance.now(), dur: still() ? 0 : clamp(500 + 650 * far, 500, 2000) }; redraw(true); }
  const ptrs = new Map(); let drag = null, pinch = null, moved = 0, trail = [];
  const inMap = p => { const r = rect(); return p.sx > r[0] && p.sx < r[2] && p.sy > r[1] && p.sy < r[3]; };
  const onWheel = e => { const p = pos(e); if (!inMap(p)) return; e.preventDefault(); e.stopPropagation(); fly = null; vel = null; byHand(); zoomAt(p.sx, p.sy, tgt.z * Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0016))); };
  ov.addEventListener('wheel', onWheel, { passive: false });
  ov.addEventListener('pointerdown', e => { ov.setPointerCapture(e.pointerId); const p = pos(e); ptrs.set(e.pointerId, p); anchor = null; stop();
    if (ptrs.size === 1) { moved = 0; trail = [[performance.now(), p.sx, p.sy]]; drag = { sx: p.sx, sy: p.sy, x: view.x, y: view.y }; ov.style.cursor = 'grabbing'; } else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy), z: view.z }; drag = null; moved = 99; } });
  ov.addEventListener('pointermove', e => { const p = pos(e);
    if (!ptrs.has(e.pointerId)) { const h = pick(p), id = h ? h.id : null; if (id !== hov) { hov = id; ov.style.cursor = id ? 'pointer' : 'grab'; labDirty = true; request(); } return; }
    ptrs.set(e.pointerId, p);
    if (drag) { const dx = p.sx - drag.sx, dy = p.sy - drag.sy; moved = Math.max(moved, Math.hypot(dx, dy)); trail.push([performance.now(), p.sx, p.sy]); if (trail.length > 6) trail.shift(); if (moved >= 6) byHand(); view.x = drag.x - dx / view.z; view.y = drag.y - dy / view.z; clampV(view); tgt.x = view.x; tgt.y = view.y; redraw(true); }
    else if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.sx - b.sx, a.sy - b.sy), mx = (a.sx + b.sx) / 2, my = (a.sy + b.sy) / 2, wx = view.x + (mx - mcx) / view.z, wy = view.y + (my - mcy) / view.z; byHand(); reach(pinch.z * d / pinch.d, wx, wy); const z = clamp(pinch.z * d / pinch.d, zMin(), zMax()); view.z = tgt.z = z; view.x = wx - (mx - mcx) / z; view.y = wy - (my - mcy) / z; clampV(view); tgt.x = view.x; tgt.y = view.y; redraw(true); } });
  const up = e => { if (!ptrs.has(e.pointerId)) return; const p = pos(e); ptrs.delete(e.pointerId);
    if (ptrs.size === 0) { if (pinch) request(); if (drag && moved < 6 && e.type === 'pointerup') { const h = pick(p, e.pointerType === 'touch'); sel = h ? h.id : null; opts.onSelect && opts.onSelect(h || null); labDirty = true; request(); const o = h && opts.pickFly && opts.pickFly(); if (o) startFly({ x: h.x + o[0] / view.z, y: h.y + o[1] / view.z, z: view.z }); }
      else if (drag && trail.length > 2) { const a = trail[0], b = trail[trail.length - 1], T = Math.max(16, b[0] - a[0]); if (performance.now() - b[0] < 60) { vel = [clamp((b[1] - a[1]) / T, -2.4, 2.4), clamp((b[2] - a[2]) / T, -2.4, 2.4)]; request(); } }
      drag = null; pinch = null; ov.style.cursor = hov ? 'pointer' : 'grab'; }
    else { const q = [...ptrs.values()][0]; pinch = null; drag = { sx: q.sx, sy: q.sy, x: view.x, y: view.y }; } };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('pointerleave', () => { if (hov && !ptrs.size) { hov = null; labDirty = true; request(); } });
  ov.addEventListener('dblclick', e => { const p = pos(e); if (inMap(p)) { byHand(); zoomAt(p.sx, p.sy, tgt.z * 2); } });
  ov.addEventListener('keydown', e => { const st = 90 / view.z, k = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (k) { e.preventDefault(); startFly({ x: view.x + k[0], y: view.y + k[1], z: view.z }); } else if (e.key === '+' || e.key === '=') api.zoom(1.5); else if (e.key === '-') api.zoom(1 / 1.5); else if (e.key === '0') api.fit(); else if (e.key === 'Escape' && site) leave(); });

  Promise.race([Promise.all(['16px "IM Fell English SC"', '16px "IM Fell English"', 'italic 16px "IM Fell English"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => { fontsOk = true; for (const k in CWD) delete CWD[k]; redraw(false); });
  getShared().then(sh => { if (!alive) return; S = sh; resize(); bake('t', Math.round(season)); }).catch(err => console.error('[true-north] ' + (err && err.message || err)));

  const api = {
    // opens a close-up, or one named part of it; leaveSite goes back out to the map around it
    enterSite(id) { const s = SITES.find(q => q.id === id); if (s) enter(s); }, leaveSite() { leave(); }, sites: () => SITES.map(s => ({ id: s.id, name: s.name, lead: s.lead })), siteOpen: () => openSite,
    flyTo(id, dx = 0, dy = 0) { const l = LABELS.find(q => 'name:' + q.t === id); if (l) { const z = clamp(Math.min(1.6, l.z[1] * .6), Math.max(zMin(), l.z[0] * 1.2), top()); startFly({ x: l.p[1][0] + dx / z, y: l.p[1][1] + dy / z, z }); return; }
      const p = findPlace(id); if (!p) return; if (p.site) { const s = SITES.find(q => q.id === p.site), z = Math.max(openSite ? view.z : 0, CU.fit(s) * (cw <= 760 ? 1.25 : 1.5), p.t * 1.1); enter(s, { x: p.x + dx / z, y: p.y + dy / z, z: Math.min(z, CU.max(s)) }); return; }
      const z = clamp(Math.max(openSite ? 0 : Math.min(view.z, top()), 1.25, (p.t || 0) * 1.12), zMin(), top()); startFly({ x: p.x + dx / z, y: p.y + dy / z, z }); },
    goTo(box) { startFly(boxView(box)); },
    zoom(f) { fly = null; vel = null; zoomAt(mcx, mcy, tgt.z * f); },
    fit() { startFly({ x: (BND.x0 + BND.x1) / 2, y: (BND.y0 + BND.y1) / 2, z: fitZ }); },
    highlight(id) { sel = id || null; labDirty = true; request(); },
    setLayers(o) { Object.assign(layers, o); redraw(false); },
    setAnimate(v) { animate = v !== false; redraw(false); },
    playJourney(id) { const def = JOURNEYS.find(j => j.id === id); if (!def || !S) { journey = null; redraw(false); return; }
      const J = buildJourney(S, def), [x0, y0, x1, y1] = J.bb; startFly(boxView([x0 - 90, y0 - 90, x1 + 90, y1 + 90])); J.start = performance.now() + (fly ? fly.dur : 0) + 200; J.dur = Math.max(3500, J.total * 5.5); journey = J; redraw(false); },
    clearJourney() { journey = null; redraw(false); },
    // all the ways past the Wall at once, numbered; the box is what to show with them
    showWays(on, box) { ways = !!on; labDirty = true; if (on && box) startFly(boxView(box)); redraw(false); },
    // draws the round pole plate into a page canvas once the map data has loaded
    polarInset(cv, css) { const go = () => { if (alive && S && fontsOk) paintPolarInset(cv, css, Math.min(2, window.devicePixelRatio || 1), S.geo.coast); else if (alive) setTimeout(go, 200); }; go(); },
    setMode(m) { mode = m === 'political' ? 'political' : 'terrain'; if (mode === 'political') { clearTimeout(polTimer); const [lo, f, hi] = stopAt(); bake('p', lo); if (f) bake('p', hi); } else { const [lo, f, hi] = stopAt(); bake('t', lo); if (f) bake('t', hi); } if (awake) bakeAll(false); redraw(true); },
    // the year: 0 the long summer, 1 autumn, 2 snow on Winterfell, 3 winter has come, 4 a cruel winter. held: a hand is on the glass, so the map follows it closely
    setSeason(w, h) { turnTo = clamp(w, 0, 4); held = !!h; const lo = Math.min(4, Math.floor(turnTo + 1e-6)), which = mode === 'political' ? 'p' : 't'; bake(which, lo); if (turnTo > lo + .002) bake(which, lo + 1); request(); }, season: () => season,
    // the glass came out (true) or went away again: only then are the other seasons painted in full
    wakeSeasons(on) { if (awake === !!on) return; awake = !!on; if (awake) { clearTimeout(lightTimer); if (S) bakeAll(false); request(); } else { for (const i of [...fars.keys()]) if (Math.abs(i - turnTo) >= 1) fars.delete(i); for (const T of [tiles.t, tiles.p]) for (const k of [...T.keys()]) if (k !== turnTo) T.delete(k); } }, degreesAt: id => { const p = findPlace(id); return p ? tempAt(p.x, p.y, season) : null; },
    refit() { resize(); },
    // the page has cleared everything that lay over the map (true) or brought it back: only the names are laid out again
    setBare(on) { if (bare === !!on) return; bare = !!on; if (!bare) frameLines(); labDirty = true; request(); },
    where: () => ({ ...view }), look: () => ({ marks: marks.filter(m => m.a > .5 && !m.off).map(m => [m.p.id, m.sx, m.sy, m.r]), names: tags.map(t => t[1].id), letters: letters.map(([b, l]) => [l.t, b]) }), // for the checks
    idle: () => !!S && ready && season === turnTo && !tileTimer && !painting && !CU.painting && !settleT && !fly && !raf && pol === (mode === 'political' ? 1 : 0),
    destroy() { alive = false; clearTimeout(settleT); CU.drop(); cancelAnimationFrame(raf); clearTimeout(tileTimer); clearTimeout(polTimer); clearTimeout(lightTimer); clearTimeout(mistTimer); ro.disconnect(); ov.removeEventListener('wheel', onWheel); for (const c of sheets) c.remove(); if (rim) rim.remove(); },
  };
  return api;
}
