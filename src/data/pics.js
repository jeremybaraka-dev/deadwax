// The shop's own pictures, each kept at two widths. The browser picks the one that fits the screen,
// from the sizes given here. vite.config.js reads this too, so the page can start fetching the hero's
// pictures before any script has run. No imports: it runs in Node as well.
const set = (dir, name, ws) => ws.map((w) => `/${dir}/${name}-${w}.webp ${w}w`).join(', ');

// what each piece measures on screen: phone, upright tablet, then wide screens
const ROOM = {
  logo: [[800, 1500], '(max-width: 760px) 62vw, (max-aspect-ratio: 21/20) 52vw, 59svh'],
  lamp: [[160, 340], '(max-width: 760px) 11vw, (max-aspect-ratio: 21/20) 10vw, 11svh'],
  console2: [[620, 1182], '(max-width: 760px) 70vw, (max-aspect-ratio: 21/20) 52vw, 50svh'],
  plant: [[420, 760], '(max-width: 760px) 34vw, (max-aspect-ratio: 21/20) 31vw, 41svh'],
  chair2: [[560, 1100], '(max-aspect-ratio: 21/20) 48vw, 59svh'],
  rack: [[900, 1500], '44svh'],
  shelves: [[300, 560], '17svh'],
  crate: [[320, 640], '31svh'],
};
// the pieces each layout shows, so a phone never downloads the armchair it does not have
export const HERO = ['logo', 'console2', 'plant', 'lamp', 'chair2'];
const WIDE = '(min-width: 761px)';
export const roomPic = (n) => ({ srcset: set('room', n, ROOM[n][0]), sizes: ROOM[n][1], src: `/room/${n}-${ROOM[n][0][0]}.webp`, media: n === 'chair2' ? WIDE : null });

export const customPic = (id) => ({ srcset: set('custom', id, [560, 1080]), sizes: '(max-width: 760px) 84vw, 28vw', src: `/custom/${id}-560.webp` });
export const holderPic = (c) => ({ srcset: set('holders', c, [320, 600]), sizes: '(max-width: 760px) 44vw, (max-width: 1180px) 30vw, 22vw', src: `/holders/${c}-320.webp` });
export const shopPic = (n, sizes) => ({ srcset: set('shop', n, [640, 736]), sizes, src: `/shop/${n}-640.webp` });
