// The other formats, built like the real objects: a clear jewel case with the printed disc in its
// tray, a cassette in a coloured shell with its reels, a MiniDisc with its sliding shutter.
import { h, cover } from './kit.js';
import { art, money, FORMATS } from '../data/catalog.js';
import { holderPic } from '../data/pics.js';

function disc(album) {
  return h(
    'span',
    { class: 'cd' },
    h('img', { class: 'cd__print', src: art(album, 300), alt: '', loading: 'lazy', decoding: 'async', crossorigin: 'anonymous', draggable: 'false' }),
    h('span', { class: 'cd__rainbow' }),
    h('span', { class: 'cd__hub' }),
    h('span', { class: 'cd__hole' })
  );
}

// some CDs come in one of the shop's custom chrome holders, the colour picked to suit the record
export const HOLDERS = {
  illmatic: 'black',
  'enter-the-wu-tang-36-chambers': 'yellow',
  voodoo: 'orange',
  mezzanine: 'red',
  sos: 'blue',
  dummy: 'teal',
  blonde: 'green',
  currents: 'purple',
  'hounds-of-love': 'pink',
};

export function jewel(album, offer, { tag = 'a' } = {}) {
  const kind = offer.fmt;
  let obj;
  const holder = kind === 'CD' && HOLDERS[album.id];
  if (holder)
    obj = h('span', { class: `cdh cdh--${holder}` }, h('span', { class: 'cdh__disc' }, disc(album)), h('img', { class: 'cdh__frame', ...holderPic(holder), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }));
  else if (kind === 'CD')
    obj = h('span', { class: 'jc' }, h('span', { class: 'jc__tray' }, disc(album), h('span', { class: 'jc__teeth' })), h('span', { class: 'jc__hinge' }), h('span', { class: 'jc__glare' }));
  else if (kind === 'MD')
    obj = h(
      'span',
      { class: 'md', style: { '--md': album.palette.vib } },
      h('span', { class: 'md__label' }, cover(album, { size: 300, alt: '' })),
      h('span', { class: 'md__shutter' }, h('i'), h('b', {}, 'MD')),
      h('span', { class: 'md__window' }, disc(album)),
      h('span', { class: 'jc__glare' })
    );
  else
    obj = h(
      'span',
      { class: 'tape', style: { '--shell': album.palette.vib } },
      h('span', { class: 'tape__label' }, cover(album, { size: 300, alt: '' }), h('span', { class: 'tape__strip' }, h('b', {}, album.title), h('i', {}, 'A'))),
      h('span', { class: 'tape__window' }, h('span', { class: 'tape__reel' }), h('span', { class: 'tape__reel' })),
      h('span', { class: 'tape__screws' }),
      h('span', { class: 'jc__glare' })
    );
  return h(
    tag,
    { class: `jewel jewel--${kind.toLowerCase()}${holder ? ' jewel--holder' : ''}`, href: `/record/${album.id}?f=${offer.key}`, 'data-link': true, 'aria-label': `${album.title} by ${album.artist}, ${FORMATS[kind].name}, ${money(offer.price)}` },
    h('span', { class: 'jewel__obj' }, obj),
    h('span', { class: 'jewel__cap' }, h('b', {}, album.title), h('small', {}, `${album.artist} · ${FORMATS[kind].name} · ${money(offer.price)}`))
  );
}
