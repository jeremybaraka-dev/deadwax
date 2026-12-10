// Booth 1, full screen. The whole shelf along the bottom, the deck in the middle, the room in
// the colour of whatever is playing. ← → flip through the shelf, Space plays, 3 / 4 / 7 change speed.
import { booth } from '../ui/booth.js';
import { BY_ID, ALBUMS, NEW_IN } from '../data/catalog.js';
import { h } from '../ui/kit.js';

export function render({ id }) {
  const start = BY_ID[id] || NEW_IN[0] || ALBUMS[0];
  const b = booth(start, {
    full: true,
    onAlbum: (a) => {
      history.replaceState({}, '', `/booth/${a.id}`);
      document.title = `${a.title} in the booth · Deadwax`;
    },
  });
  const el = h('div', { class: 'boothpage' }, h('h1', { class: 'sr' }, 'The listening booth'), b.el);
  return { el, title: 'The listening booth', destroy: () => b.destroy() };
}
