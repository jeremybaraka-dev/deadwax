// The shop's writing: staff and their notes, the journal, sessions, hours, and the paintings
// that hang in the back room (public domain, The Metropolitan Museum of Art, Open Access).

export const HOURS = [
  ['Monday', null],
  ['Tuesday', [11, 19]],
  ['Wednesday', [11, 19]],
  ['Thursday', [11, 21]],
  ['Friday', [10, 21]],
  ['Saturday', [10, 20]],
  ['Sunday', [12, 17]],
];
const hfmt = (x) => (x > 12 ? `${x - 12}pm` : x === 12 ? '12pm' : `${x}am`);
export function openNow(d = new Date()) {
  const day = HOURS[(d.getDay() + 6) % 7];
  const h = d.getHours() + d.getMinutes() / 60;
  if (!day[1]) return { open: false, text: 'Closed today, we are out digging', short: 'Closed today' };
  const [a, b] = day[1];
  if (h < a) return { open: false, text: `Opens at ${hfmt(a)} today`, short: `Opens ${hfmt(a)}` };
  if (h >= b) return { open: false, text: 'Closed now, back tomorrow', short: 'Closed now' };
  return { open: true, text: `Open now until ${hfmt(b)}`, short: `Open until ${hfmt(b)}` };
}
export const hoursLine = (d) => (d ? `${hfmt(d[0])} – ${hfmt(d[1])}` : 'Closed');

export const ADDRESS = { line1: 'Basement, 14 Lantern Row', line2: 'Under the red awning, next to the bakery', phone: '+1 (555) 019-1987' };

export const STAFF = {
  ines: { name: 'Ines', role: 'Jazz, soul & Brazil', bins: ['jazz', 'soul', 'latin'], color: '#ff5aa9' },
  theo: { name: 'Theo', role: 'Hip-hop & electronic', bins: ['hiphop', 'electronic'], color: '#2a49ff' },
  rosa: { name: 'Rosa', role: 'Rock, ambient & classical', bins: ['rock', 'ambient', 'classical'], color: '#ff5a1c' },
  mo: { name: 'Mo', role: 'Reggae, Africa & Japan', bins: ['reggae', 'afro', 'citypop'], color: '#1e9e63' },
};

// staff notes, keyed by album id
export const NOTES = {
  'kind-of-blue': ['ines', 'If you only buy one jazz record, it is this one, and you probably own it already. Buy it again. This pressing is quiet enough to hear the room breathe.'],
  'a-love-supreme': ['ines', 'Four parts, one prayer. Play side one loud on a Sunday morning and see what it does to your week.'],
  'whats-going-on': ['ines', 'More than fifty years on it still sounds like today’s news. The segue out of the title track is the best minute in the shop.'],
  'getz-gilberto': ['ines', 'Bossa nova’s front door. Astrud’s vocal on “The Girl from Ipanema” was never meant to be on the record at all.'],
  'mingus-ah-um': ['ines', 'Gospel shouts, funeral marches and a bass that argues with everyone in the room. Mingus at his most generous.'],
  madvillainy: ['theo', 'Twenty-two tracks, no hooks, not one wasted second. Flip it over and start again; everyone does.'],
  donuts: ['theo', 'Made largely in a hospital bed and it sounds like a party. Loops end a beat early on purpose.'],
  'selected-ambient-works-85-92': ['theo', 'Warm, wobbly and recorded in a teenage bedroom. Still the best headphone record we sell.'],
  mezzanine: ['theo', 'Turn it up until the bass moves the dust on the shelf. That is the correct volume.'],
  illmatic: ['theo', 'Ten tracks, under forty minutes, every producer at their best. The template for every rap album after it.'],
  rumours: ['rosa', 'Every copy that comes through the door has been played to death. This one somehow has not.'],
  'remain-in-light': ['rosa', 'Afrobeat polyrhythms, a studio used as an instrument and a singer losing his mind in the best possible way.'],
  'unknown-pleasures': ['rosa', 'You know the cover from a thousand t-shirts. The record is colder, stranger and better than that.'],
  'pink-moon': ['rosa', 'Twenty-eight minutes, one guitar, one piano overdub. The quietest record in the shop and the one people come back for.'],
  'ambient-1-music-for-airports': ['rosa', 'Made to be ignored, impossible to ignore. Put it on while you dig and the whole shop slows down.'],
  'music-for-nine-post-cards': ['rosa', 'Written for the speakers of a Tokyo museum. Our most-played ambient record in the booth, by a mile.'],
  exodus: ['mo', 'Side two is a run so strong it is almost unfair: “Jamming”, “Waiting in Vain”, “Three Little Birds”.'],
  'super-ape': ['mo', 'Tape echo, nerve and a lot of reverb from the Black Ark. Dub at its most mischievous.'],
  zombie: ['mo', 'A horn section marching straight at the people in charge. Still a dangerous record.'],
  'mulatu-of-ethiopia': ['mo', 'Ethio-jazz from the man who invented it. Vibraphone, organ and a groove that bends time.'],
  variety: ['mo', '“Plastic Love” made this a cult record decades after the fact. The rest of the album is just as good.'],
};

export const PAINTINGS = {
  musicians: {
    title: 'The Musicians',
    artist: 'Caravaggio',
    date: '1597',
    src: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP-687-001.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/435844',
  },
  lute: {
    title: 'Young Woman with a Lute',
    artist: 'Johannes Vermeer',
    date: 'ca. 1662–63',
    src: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP354965.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/437880',
  },
  singer: {
    title: 'The Spanish Singer',
    artist: 'Édouard Manet',
    date: '1860',
    src: 'https://images.metmuseum.org/CRDImages/ep/web-large/dp130799.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/436944',
  },
  piano: {
    title: 'Two Young Girls at the Piano',
    artist: 'Auguste Renoir',
    date: '1892',
    src: 'https://images.metmuseum.org/CRDImages/rl/web-large/DP-34501-001.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/459112',
  },
  terrace: {
    title: 'Merry Company on a Terrace',
    artist: 'Jan Steen',
    date: 'ca. 1670',
    src: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP146455.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/437749',
  },
  study: {
    title: 'Study of a Young Woman',
    artist: 'Johannes Vermeer',
    date: 'ca. 1665–67',
    src: 'https://images.metmuseum.org/CRDImages/ep/web-large/DP353256.jpg',
    url: 'https://www.metmuseum.org/art/collection/search/437879',
  },
};

export const ARTICLES = [
  {
    slug: 'how-to-read-a-grade',
    kicker: 'Field guide',
    title: 'How to read a grade',
    dek: 'Mint, Near Mint, VG+. What the letters on our stickers mean, and why we would rather under-grade a record than disappoint you.',
    by: 'theo',
    date: '2 Dec 2026',
    mins: 4,
    color: '#ffe03d',
    records: ['kind-of-blue', 'rumours'],
    body: [
      ['p', 'Every used record in the shop has two grades on its sticker: one for the record, one for the sleeve. We use the Goldmine scale, the same one every serious shop and collector uses, so a VG+ here is a VG+ anywhere.'],
      ['h', 'Grade the record by ear, not by eye'],
      ['p', 'A record can look scuffed and play silent, or look perfect and hiss. So we play every used record we sell, at least one side, on the shop deck. If a record crackles through the quiet passages, it is a VG, whatever it looks like under the lamp.'],
      ['q', 'We would rather you open the sleeve and be pleasantly surprised.'],
      ['h', 'The letters'],
      ['p', 'M is Mint: never played, usually sealed. NM is Near Mint: looks and sounds new. VG+ shows signs of a loved life but plays beautifully. VG has surface noise you will hear in the quiet parts. G+ plays through without skipping, with crackle; we price those for the music, not the object.'],
      ['p', 'If you are buying to listen, VG+ is the sweet spot. If you are buying to keep, look for NM. If you just want to hear the thing, a G+ copy of a rare record is often the best value in the room.'],
    ],
  },
  {
    slug: 'whats-written-in-the-deadwax',
    kicker: 'Small print',
    title: 'What’s written in the deadwax',
    dek: 'The smooth ring between the last groove and the label is where the people who cut the record leave notes. We named the shop after it.',
    by: 'rosa',
    date: '24 Nov 2026',
    mins: 3,
    color: '#ff5aa9',
    records: ['unknown-pleasures', 'remain-in-light'],
    body: [
      ['p', 'Tilt a record under a light and look past the last song. Between the grooves and the label there is a smooth band of vinyl: the runout, or the deadwax. Scratched into it, by hand or by machine, are the record’s real name and history.'],
      ['h', 'The matrix'],
      ['p', 'The matrix number tells you which master the record was pressed from. A -1 or an A at the end usually means a first cutting, which is often the one collectors want. Two copies of the same album can sound different, and the deadwax is how you tell them apart.'],
      ['q', 'Some engineers sign their work. Some leave jokes. One left a recipe.'],
      ['h', 'The messages'],
      ['p', 'Cutting engineers have always written things in the runout: their initials, a stamp, the studio, sometimes a little message for whoever bothers to look. Pull any record out of its sleeve on this site and look closely at the ring around the label.'],
    ],
  },
  {
    slug: 'how-to-dig-a-crate',
    kicker: 'Shop etiquette',
    title: 'How to dig a crate (without annoying anyone)',
    dek: 'Flip from the front, keep your sleeves upright, and never, ever leave a record in the wrong bin.',
    by: 'mo',
    date: '17 Nov 2026',
    mins: 3,
    color: '#c2efe1',
    records: ['donuts', 'illmatic'],
    body: [
      ['p', 'Crate digging is the oldest search engine there is. You stand at a bin, you flip, and somewhere between the records you came for and the records you did not know existed, something finds you.'],
      ['h', 'Flip, do not pull'],
      ['p', 'Tilt records forward from the top corner, one at a time, and let them rest against your hand. Pulling a record up out of a tight crate scuffs the sleeves on either side of it.'],
      ['q', 'If it catches your eye twice, pull it. That is the rule.'],
      ['h', 'Use the booth'],
      ['p', 'Any record in the shop can go on the booth deck. Here on the site every record plays too: drop the needle and listen before you decide. And if you need to think about it, reserve it; we keep it behind the counter for 48 hours.'],
    ],
  },
  {
    slug: 'in-defence-of-the-jewel-case',
    kicker: 'Other formats',
    title: 'In defence of the jewel case',
    dek: 'CDs are cheap again, MiniDiscs never went away and tapes are back. Why the shop keeps a wall of plastic next to the vinyl.',
    by: 'ines',
    date: '9 Nov 2026',
    mins: 4,
    color: '#cbc6ff',
    records: ['mezzanine', 'ok-computer'],
    body: [
      ['p', 'For twenty years nobody wanted CDs. Which is exactly why you should: the records people paid forty dollars for on vinyl sit in our CD racks for nine, and they sound exactly as the mastering engineer intended.'],
      ['h', 'The case for the case'],
      ['p', 'A jewel case scratches if you look at it, its hinges snap and the tray teeth break. We replace every cracked case before it goes on the wall, and the disc inside is polished and tested on the counter player.'],
      ['q', 'Nine dollars, no surface noise, the full booklet. Nostalgia has never been this cheap.'],
      ['h', 'MiniDisc, the format that refused to die'],
      ['p', 'Sony’s little cartridge was meant to replace the cassette. It lost, but it never quite left: the shutter clicks, the disc spins behind a window, and a blank one still records better than most phones. We stock a small box of pre-recorded ones and a few blanks.'],
    ],
  },
];

// upcoming sessions, dated from today forward
export function sessions(now = new Date()) {
  const d = (days, h) => {
    const x = new Date(now);
    x.setDate(x.getDate() + days);
    x.setHours(h, 0, 0, 0);
    return x;
  };
  return [
    { id: 'side-a-side-b', kind: 'Listening night', title: 'Side A, side B: Kind of Blue', who: 'Ines plays it start to finish on the big system. Lights down, phones away.', at: d(3, 19), cap: 30, taken: 22, record: 'kind-of-blue', color: '#2a49ff' },
    { id: 'back-room-live', kind: 'Live in the back room', title: 'The Late Shift, live to tape', who: 'A four-piece soul band, one microphone, thirty-five chairs.', at: d(6, 20), cap: 35, taken: 31, record: 'whats-going-on', color: '#ff5a1c' },
    { id: 'dig-school', kind: 'Workshop', title: 'Crate digging for beginners', who: 'Mo walks you through the bins, grading and cleaning.', at: d(9, 12), cap: 12, taken: 5, record: 'donuts', color: '#ffe03d' },
    { id: 'ambient-sunday', kind: 'Listening afternoon', title: 'Ambient Sunday', who: 'Rosa plays Music for Nine Post Cards on repeat. Cushions provided.', at: d(13, 15), cap: 25, taken: 9, record: 'music-for-nine-post-cards', color: '#cbc6ff' },
    { id: 'swap-meet', kind: 'Swap meet', title: 'Bring one, take one', who: 'Trade records with other diggers; we referee the grades.', at: d(20, 11), cap: 60, taken: 18, record: 'rumours', color: '#c2efe1' },
  ];
}
