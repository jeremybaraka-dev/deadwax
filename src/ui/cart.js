// Putting a record in the bag: the sleeve flies to the bag button, the count bumps, a note confirms.
import { state } from '../state.js';
import { offerLine } from '../data/catalog.js';
import { $, $$, cover, toast, reduce } from './kit.js';

function target() {
  const cands = [...$$('[data-bag-open]'), ...$$('.tabs [data-tab="bag"]')];
  return cands.find((b) => b.getClientRects().length && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0);
}

export function addToBag(album, offer = album.offers[0], from = null) {
  if (!state.add(album.id, offer.key)) {
    toast(`That is every copy of the ${offerLine(offer)} we have.`, { album });
    return false;
  }
  const to = target();
  if (from && to && !reduce()) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const fly = cover(album, { size: 300, eager: true, cls: 'flyer' });
    Object.assign(fly.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.width}px` });
    document.body.append(fly);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.width / 2);
    const s = 26 / a.width;
    fly
      .animate(
        [
          { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) rotate(-14deg) scale(${(1 + s) / 2})`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) rotate(-30deg) scale(${s})`, opacity: 0.4 },
        ],
        { duration: 820, easing: 'cubic-bezier(.5,0,.2,1)' }
      )
      .finished.then(() => {
        fly.remove();
        to.classList.remove('is-bump');
        void to.offsetWidth;
        to.classList.add('is-bump');
      });
  }
  toast(`In your bag: ${album.title}, ${offerLine(offer)}`, { album, href: '/bag', cta: 'View bag' });
  return true;
}

export function saveToggle(album, btn) {
  const on = state.toggleSave(album.id);
  if (btn) btn.setAttribute('aria-pressed', String(on));
  toast(on ? `Saved ${album.title} for later` : `Removed ${album.title} from saved`, { album, href: on ? '/saved' : null, cta: 'Saved records' });
  return on;
}
