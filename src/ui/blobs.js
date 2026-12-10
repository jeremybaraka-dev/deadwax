// Soft organic shapes that breathe slowly: drawn as a smooth closed curve through points whose
// distance from the centre drifts over time.
const NS = 'http://www.w3.org/2000/svg';

function path(pts) {
  // closed Catmull-Rom spline through the points, as cubic Béziers
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}

export function blob({ seed = 1, points = 8, wobble = 0.1, stretch = [1, 1], color = 'currentColor', speed = 0.35 } = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-1.25 -1.25 2.5 2.5');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'blob');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill', color);
  svg.append(p);
  const ph = Array.from({ length: points }, (_, i) => [Math.sin(seed * 12.9 + i * 78.2) * 10, 0.6 + ((seed * 7 + i * 3) % 5) * 0.12, 1 + Math.sin(seed + i * 2.1) * 0.14]);
  const draw = (t) => {
    const pts = ph.map(([phase, sp, base], i) => {
      const a = (i / points) * Math.PI * 2;
      const r = base * (1 + wobble * Math.sin(t * speed * sp + phase));
      return [Math.cos(a) * r * stretch[0], Math.sin(a) * r * stretch[1]];
    });
    p.setAttribute('d', path(pts));
  };
  draw(0);
  svg.draw = draw;
  return svg;
}
