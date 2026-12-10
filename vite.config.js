import { defineConfig } from 'vite';
import fs from 'node:fs';
import { HERO, roomPic } from './src/data/pics.js';

// A head start for the page. The browser reads index.html long before any script runs, so the page itself
// says what it is about to need: the fonts, the code of the page being opened, and (on the home page) the
// front room's pictures and the cover hanging in front. The bare wall, with the sign and the lamps, is in
// the HTML too, so there is something real to look at from the first moment.
function headStart() {
  let build = false;
  return {
    name: 'head-start',
    configResolved(c) {
      build = c.command === 'build';
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const files = Object.values(bundle || {});
        const font = (re) => files.find((f) => re.test(f.fileName))?.fileName;
        const fonts = build ? [/anton-latin-400-normal.*woff2$/, /archivo-latin-wght-normal.*woff2$/, /instrument-serif-latin-400-italic.*woff2$/].map(font).filter(Boolean) : [];
        const entry = files.find((f) => f.isEntry);
        const chunk = (name) => {
          const seen = new Set();
          const walk = (f) => {
            if (!f || f === entry?.fileName || seen.has(f)) return;
            seen.add(f);
            bundle[f]?.imports?.forEach(walk);
          };
          walk(files.find((f) => f.type === 'chunk' && (f.moduleIds || []).some((m) => m.replaceAll('\\', '/').endsWith(`/pages/${name}.js`)))?.fileName);
          return [...seen].map((f) => '/' + f);
        };
        const pages = build ? { '': chunk('home'), shop: chunk('shop'), record: chunk('record'), booth: chunk('booth'), bag: chunk('bag'), saved: chunk('bag'), '*': chunk('more') } : {};
        const front = JSON.parse(fs.readFileSync('src/data/albums.json', 'utf8')).find((a) => a.id === 'kind-of-blue').art;
        const pics = HERO.map(roomPic).map((p) => [p.srcset, p.sizes, p.media || '']);
        pics.push([[300, 600].map((s) => front.replace(/\{s\}/g, s) + ` ${s}w`).join(', '), '(max-width: 760px) 50vw, (max-aspect-ratio: 21/20) 34vw, 14.5vw', '', 1]);
        const script = `<script>(function(){var h=document.head,s=location.pathname.split('/')[1],M=${JSON.stringify(pages)};
function l(a){var e=document.createElement('link');for(var k in a)if(a[k])e.setAttribute(k,a[k]);h.appendChild(e)}
(M[s]||M['*']||[]).forEach(function(f){l({rel:'modulepreload',href:f})});
if(!s)${JSON.stringify(pics)}.forEach(function(p){l({rel:'preload',as:'image',imagesrcset:p[0],imagesizes:p[1],media:p[2],fetchpriority:'high',crossorigin:p[3]?'anonymous':''})});
})()</script>`;
        const img = (n, a = '') => `<img class="room__img is-in" srcset="${roomPic(n).srcset}" sizes="${roomPic(n).sizes}" src="${roomPic(n).src}" alt=""${a}>`;
        const lamp = (s) => `<div class="room__obj room__lamp room__lamp--${s}"><i class="room__cone"></i>${img('lamp')}</div>`;
        const wall = `<script>if(location.pathname==='/')document.getElementById('view').innerHTML=${JSON.stringify(`<section class="room" aria-hidden="true"><div class="room__wall"></div><div class="room__floor"></div><div class="room__obj room__sign">${img('logo')}</div>${lamp('l')}${lamp('r')}</section>`)}</script>`;
        // the built page's styles block the first paint, so it can show itself at once; in dev they arrive by script
        if (build) html = html.replace('<html lang="en">', '<html lang="en" class="is-ready">');
        return html
          .replace('<!--head-start-->', fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" href="/${f}" crossorigin />`).join('\n    ') + '\n    ' + script)
          .replace('<!--wall-->', wall);
      },
    },
  };
}

// a single-page shop: every path serves index.html, the router takes it from there
export default defineConfig({
  appType: 'spa',
  plugins: [headStart()],
  build: { chunkSizeWarningLimit: 900 },
});
