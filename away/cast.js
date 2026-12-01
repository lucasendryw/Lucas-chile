// cast.js — Lincu "Away" (o advogado) e o Rei (cantor romântico), rigs paramétricos
// Coordenadas locais: origem nos pés, y para baixo. Cabeças desenhadas centradas em (0,0).
import { clamp, lerp, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot } from './toon.js';
import { crown } from './props.js';

export const PAL = {
  white: '#ffffff', mouthIn: '#4a1a2a', tongue: '#e8637a', sweat: '#bfe9ff', tear: '#8fd3ff',
  // Lincu
  skinL: '#8a5a3c', skinLs: '#6c432b', blushL: '#a4513c', noseL: '#7a4c31',
  dread: '#2e211a', dreadS: '#1f1611', dreadH: '#4b372a',
  suit: '#2f3550', suitS: '#20253b', shirt: '#f4f1ea', shirtS: '#d6d0c4', tie: '#b3202a', tieS: '#851720', shoe: '#1d1a22',
  // Rei
  skinR: '#e9b48c', skinRs: '#cf9470', blushR: '#e39b84', hair: '#3a2a22', hairS: '#271b15', grey: '#8d847c',
  blazer: '#7194c9', blazerS: '#5373a6', pants: '#f3f1ec', pantsS: '#d3cfc6', shoeR: '#f4f2ee', shoeRs: '#3b4a6b',
  rose: '#c8203a', roseS: '#8e1226', leaf: '#3f8f3a', gold: '#e3b23c',
};

// ——————————————————————— expressões ———————————————————————
// lid/lower: [esq, dir] 0..1 · look: pupilas · brow: {up, ang(+ bravo, − triste), tilt(assimetria)}
// m: boca {o,w,sm,skew} · closed: olhos fechados (arco) · pupil: tamanho · flags: sweat, tears, blush, steam, zz, q
export const EXPR = {
  neutro:      { lid: [.42, .42], look: [0, 0], brow: { up: 0, ang: 0 }, m: { o: 0, w: 1, sm: -.1 } },
  tedio:       { lid: [.62, .62], lower: [.12, .12], look: [-.3, .2], brow: { up: -.2, ang: -.1 }, m: { o: 0, w: .8, sm: -.5, skew: .3 } },
  desconfiado: { lid: [.25, .68], lower: [0, .2], look: [.7, 0], brow: { up: .1, ang: .4, tilt: .9 }, m: { o: 0, w: .7, sm: -.2, skew: -.8 } },
  choque:      { lid: [0, 0], look: [0, 0], pupil: 2.6, brow: { up: 1.2, ang: -.2 }, m: { o: .9, w: .6, sm: -.3 } },
  panico:      { lid: [0, 0], look: [0, 0], pupil: 2.4, jit: 1, brow: { up: 1, ang: -.9 }, m: { o: .7, w: 1.25, sm: -.9 }, sweat: 3 },
  raiva:       { lid: [.3, .3], lower: [.25, .25], look: [0, .1], pupil: 3.6, brow: { up: -.4, ang: 1.3 }, m: { o: .55, w: 1.25, sm: -.7 }, steam: 1 },
  sorrisoFalso:{ lid: [.1, .1], look: [0, 0], brow: { up: .7, ang: -.1 }, m: { o: .32, w: 1.45, sm: 1.1, teethOnly: 1 }, sweat: 1, eyeTwitch: 1 },
  gargalhada:  { closed: 1, brow: { up: .7, ang: -.3 }, m: { o: 1, w: 1.25, sm: 1 }, tears: .5 },
  choro:       { closed: 2, brow: { up: .6, ang: -1.3 }, m: { o: .75, w: 1.1, sm: -1.2, skew: .2 }, tears: 1.5 },
  vergonha:    { lid: [.5, .5], look: [-.8, .7], brow: { up: .3, ang: -.8 }, m: { o: 0, w: .6, sm: -.3, skew: .5 }, blush: 1, sweat: 1 },
  objecao:     { lid: [.15, .15], look: [.2, 0], pupil: 3.6, brow: { up: -.2, ang: 1.1 }, m: { o: 1, w: 1.15, sm: -.2 } },
  sono:        { closed: 3, brow: { up: -.3, ang: -.1 }, m: { o: .2, w: .5, sm: 0, skew: .4 }, zz: 1 },
  confuso:     { lid: [.15, .45], look: [-.6, -.7], brow: { up: .5, ang: 0, tilt: -1.2 }, m: { o: 0, w: .6, sm: -.2, skew: 1 }, q: 1 },
  orgulho:     { lid: [.55, .55], look: [0, -.2], brow: { up: .3, ang: .2 }, m: { o: 0, w: 1.2, sm: .9, skew: -.6 }, chin: 1 },
  nojo:        { lid: [.35, .55], lower: [.3, .4], look: [.5, .3], brow: { up: -.1, ang: .7, tilt: .6 }, m: { o: .3, w: .9, sm: -1, skew: .9 }, tongue: 1 },
  olharCamera: { lid: [.55, .55], look: [0, 0], pupil: 4.8, brow: { up: .05, ang: .15 }, m: { o: 0, w: .75, sm: -.15 } },
};
export const EXPR_PT = {
  neutro: 'NEUTRO', tedio: 'TÉDIO', desconfiado: 'DESCONFIADO', choque: 'CHOQUE', panico: 'PÂNICO', raiva: 'RAIVA',
  sorrisoFalso: 'SORRISO FALSO', gargalhada: 'GARGALHADA', choro: 'CHORO', vergonha: 'VERGONHA', objecao: 'OBJEÇÃO!',
  sono: 'COCHILO', confuso: 'CONFUSO', orgulho: 'ORGULHO', nojo: 'NOJO', olharCamera: 'OLHAR PRA CÂMERA',
};
// mistura duas expressões (interpolação numérica rasa)
export function mixExpr(a, b, k) {
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' || typeof y === 'number') out[key] = lerp(+x || 0, +y || 0, k);
    else if (Array.isArray(x) || Array.isArray(y)) { const X = x || [0, 0], Y = y || [0, 0]; out[key] = X.map((v, i) => lerp(v, Y[i], k)); }
    else if (x && typeof x === 'object' || y && typeof y === 'object') out[key] = mixExpr(x || {}, y || {}, k);
    else out[key] = k < .5 ? x : y;
  }
  return out;
}

// ——————————————————————— peças do rosto ———————————————————————
function eye(cx, cy, rx, ry, { lid = 0, lower = 0, look = [0, 0], pupil = 4.5, skin, closed = 0, jit = 0, t = 0, lw = 6 }) {
  if (closed === 1) { stroke(arc(cx, cy + ry * .3, rx * .75, ry * .5, Math.PI * 1.1, Math.PI * 1.9, 14), lw); return; }      // ^^ rindo
  if (closed === 2) { stroke(arc(cx, cy - ry * .1, rx * .75, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }       // espremido chorando
  if (closed === 3) { stroke(quad([cx - rx * .8, cy + ry * .2], [cx, cy + ry * .45], [cx + rx * .8, cy + ry * .2], 10), lw); return; } // dormindo
  const j = jit ? Math.sin(t * 77 + cx) * 2.2 : 0;
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      dot(cx + look[0] * rx * .5 + j, cy + look[1] * ry * .45, pupil * 1.7);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.5], [cx + rx * 1.3, cy - ry * 1.5], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .06]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .06], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) {
        const yb = cy + ry - lower * 2 * ry;
        fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.5], [cx - rx * 1.3, cy + ry * 1.5]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8);
      }
    }
  });
}
function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, teethOnly = 0, tongueOut = 0, lw = 6 }) {
  const hw = mw * w / 2, k = mw * .24, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) {
    stroke(quad(lc, [cx, cy + sm * k * 1.1], rc, 14), lw);
    stroke([[lc[0] - 3, lc[1] - 5 * Math.sign(sm || 1)], [lc[0] + 3, lc[1] + 3]], lw * .6);
    stroke([[rc[0] + 3, rc[1] - 5 * Math.sign(sm || 1)], [rc[0] - 3, rc[1] + 3]], lw * .6);
    return;
  }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .2 + sm * k * .35], rc, 14), dn = quad(rc, [cx, cy + h + sm * k * .7], lc, 16);
  shape([...up, ...dn], {
    fill: teethOnly ? PAL.white : PAL.mouthIn, lw, shade: () => {
      if (teethOnly) { for (let i = -3; i <= 3; i++) stroke([[cx + i * hw / 3.6, cy - h], [cx + i * hw / 3.6, cy + h * 1.6]], 3); stroke([[cx - hw, cy + h * .25], [cx + hw, cy + h * .25]], 3); return; }
      if (o > .2) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .34 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx + hw * .1, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
  if (tongueOut) shape(spline([[cx - 12, cy + h * .7], [cx + 14, cy + h * .7], [cx + 16, cy + h + 26], [cx, cy + h + 34], [cx - 14, cy + h + 26]]), { fill: PAL.tongue, lw: 5 });
}
function brow(cx, cy, len, side, { up = 0, ang = 0, tilt = 0 }, lw, col = INK) {
  const u = up + (tilt * (side > 0 ? 1 : -1)) * .5;
  const y = cy - u * 14, inner = [cx - side * len * .5, y + ang * 10], outer = [cx + side * len * .5, y - ang * 6 - 4];
  shape(noodle(inner, outer, -6 - u * 3, lw * 2.4, lw * 1.6), { fill: col, lw: 4 });
}
const sweatDrop = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: PAL.sweat, lw: 5 });

// extras compartilhados (suor, lágrimas, vapor, zz, ?)
function extras(E, t, W, eyeY, eyeX) {
  const n = E.sweat || 0;
  for (let i = 0; i < Math.ceil(n); i++) sweatDrop(W * .95 + i * 12, -60 + i * 34 + ((t * 2 + i * .4) % 1) * 14, .9);
  if (E.tears) for (const sx of [-1, 1]) {
    const L = 30 + E.tears * 40 + Math.sin(t * 8 + sx) * 6;
    shape(spline([[sx * eyeX - 8, eyeY + 18], [sx * eyeX + 8, eyeY + 18], [sx * eyeX + sx * 16, eyeY + 18 + L], [sx * eyeX + sx * 4, eyeY + 26 + L]]), { fill: PAL.tear, lw: 5 });
  }
  if (E.steam) for (const sx of [-1, 1]) { const ph = (t * 1.6 + (sx > 0 ? .5 : 0)) % 1; shape(ell(sx * (W * .8 + ph * 26), -100 - ph * 60, 14 + ph * 12, 11 + ph * 8, 18), { fill: '#e7e3ee', lw: 5, alpha: 1 - ph * .6 }); }
  if (E.zz) for (let i = 0; i < 3; i++) { const ph = (t * .7 + i / 3) % 1; stroke([[W + 10 + ph * 50, -120 - ph * 90], [W + 30 + ph * 50, -120 - ph * 90], [W + 10 + ph * 50, -100 - ph * 90], [W + 30 + ph * 50, -100 - ph * 90]], 5, { alpha: 1 - ph }); }
  if (E.q) { stroke(spline([[W + 6, -150], [W + 24, -172], [W + 44, -156], [W + 26, -128], [W + 26, -112]], false), 7); dot(W + 26, -92, 5); }
}

// ——————————————————————— LINCU · cabeça ———————————————————————
// H: {e: expressão, turn: −1..1 (3/4), sway: balanço dos dreads, t, talk: abertura extra da boca 0..1}
export function lincuHead(H) {
  const E = H.e || EXPR.neutro, t = H.t || 0, tr = H.turn || 0, sway = (H.sway || 0) + Math.sin(t * 2.1) * .06;
  const ox = tr * 26, ez = E.chin ? -8 : 0;
  push(); translate(0, ez);
  // —— dreads de trás ——
  const ropes = 21;
  for (let i = 0; i < ropes; i++) {
    const u = i / (ropes - 1), a = lerp(-Math.PI * .98, -Math.PI * .02, u);
    const sx = Math.cos(a), base = [Math.cos(a) * 92 + ox * .3, Math.sin(a) * 96 - 10];
    const len = 175 + ((i * 37) % 5) * 16 + Math.abs(sx) * 30, out = 70 + Math.abs(sx) * 80;
    const end = [Math.sign(sx || 1) * (out + (i % 3) * 14) + sway * 60 * (1 + u) + ox * .2, base[1] + len];
    shape(noodle(base, end, Math.sign(sx || 1) * 18 + sway * 20, 30, 22), {
      fill: i % 2 ? PAL.dread : PAL.dreadH, lw: 5, shade: () => { for (let k = 0; k < 8; k++) fillOnly(rect(-300, base[1] + 10 + k * 24, 600, 5), PAL.dreadS, { boil: .3 }); }
    });
  }
  // —— orelhas ——
  for (const sx of [-1, 1]) shape(ell(sx * 90 + ox * .5, 8, 16, 24, 18), { fill: PAL.skinL, lw: 6 });
  // —— crânio/rosto ——
  const head = spline([[0, -112], [62, -100], [94, -40], [92, 40], [64, 98], [0, 118], [-64, 98], [-92, 40], [-94, -40], [-62, -100]]);
  shape(head, {
    fill: PAL.skinL, lw: 7, shade: () => {
      fillOnly(ell(70 + ox, 20, 44, 120, 24), PAL.skinLs, { boil: .3 });
      fillOnly(ell(ox - 46, 42, 20, 13, 16), PAL.blushL, { boil: .3, alpha: .55 + (E.blush || 0) * .45 });
      fillOnly(ell(ox + 46, 42, 20, 13, 16), PAL.blushL, { boil: .3, alpha: .55 + (E.blush || 0) * .45 });
      if (E.blush) fillOnly(rect(-90, 26, 180, 30), PAL.blushL, { boil: .4, alpha: .35 * E.blush });
      for (let i = 0; i < 26; i++) { const a = Math.PI * (.15 + .7 * ((i * .618) % 1)), r = 70 + (i * 13 % 26); dot(ox * .8 + Math.cos(a) * r * .85, 40 + Math.sin(a) * r * .55, 1.6, PAL.skinLs); }   // barba rala
      for (const dy of [-70, -60]) stroke(quad([ox - 30, dy], [ox, dy - 4], [ox + 30, dy]), 3, { line: PAL.skinLs });               // rugas da testa
    }
  });
  // —— olhos, olheiras, sobrancelhas ——
  const eyeY = -10, eyeX = 30, near = 1 + Math.max(0, tr) * .12, far = 1 - Math.abs(tr) * .25;
  const lid = E.lid || [0, 0], lower = E.lower || [0, 0], tw = E.eyeTwitch ? (Math.floor(t * 12) % 5 === 0 ? .18 : 0) : 0;
  for (const [i, sx] of [[0, -1], [1, 1]]) {
    const sc = (sx > 0) === (tr >= 0) ? near : far, ex = ox + sx * eyeX * (1 - Math.abs(tr) * .15);
    if (!E.closed) stroke(arc(ex, eyeY + 30, 22 * sc, 10, Math.PI * .15, Math.PI * .85, 10), 3.5, { line: PAL.skinLs });  // olheira
    const lk = E.look || [0, 0], look = i ? [clamp(lk[0] * .25 + .85, -1, 1.05), lk[1] * .6 - .1] : lk;   // olho esquerdo dele: torto pra fora
    eye(ex, eyeY, 26 * sc, 31, { lid: lid[i] + (i ? tw : 0), lower: lower[i], look, pupil: E.pupil ?? 3.2, skin: PAL.skinL, closed: E.closed, jit: E.jit, t });
    brow(ex, eyeY - 44, 52 * sc, sx, E.brow || {}, 6);
  }
  // —— nariz ——
  shape(spline([[ox * 1.35 - 10, 4], [ox * 1.35 + 10, 4], [ox * 1.35 + 26, 30], [ox * 1.35 + 14, 44], [ox * 1.35, 40], [ox * 1.35 - 14, 44], [ox * 1.35 - 26, 30]]), {
    fill: PAL.noseL, lw: 6, shade: () => fillOnly(ell(ox * 1.35 + 14, 30, 12, 14, 12), PAL.skinLs, { boil: .3 })
  });
  // —— boca ——
  const m = { ...(E.m || {}) }; if (H.talk) m.o = Math.max(m.o || 0, H.talk);
  mouth(ox * 1.2, 70, 52, { ...m, tongueOut: E.tongue });
  stroke(quad([ox * 1.2 - 14, 100], [ox * 1.2, 104], [ox * 1.2 + 14, 100]), 3, { line: PAL.skinLs });       // queixo
  // —— dreads da frente (franja) ——
  for (const [x0, x1, L] of [[-84, -108, 210], [-62, -86, 150], [-34, -56, 64], [36, 58, 74], [64, 92, 160], [86, 112, 220]]) {
    shape(noodle([x0 + ox * .4, -104], [x1 + ox * .3 + sway * 30, -104 + L], x0 < 0 ? -10 : 10, 26, 20), { fill: PAL.dread, lw: 5, shade: () => fillOnly(rect(-200, -80, 400, 5), PAL.dreadH, { boil: .3 }) });
  }
  shape(spline([[-100, -30], [-104, -92], [-76, -128], [-44, -150], [-10, -146], [22, -156], [56, -140], [90, -118], [104, -60], [100, -30], [70, -96], [30, -104], [0, -96], [-34, -106], [-72, -92]]), { fill: PAL.dread, lw: 6, shade: () => { for (let k = 0; k < 6; k++) stroke([[-80 + k * 30, -130], [-70 + k * 30, -100]], 3, { line: PAL.dreadH }); } });
  extras(E, t, 100, eyeY, eyeX);
  pop();
}

// ——————————————————————— mãos ———————————————————————
// pose: 'open' | 'fist' | 'point' | 'palm' (palma pra cima)
export function hand(x, y, ang, { pose = 'open', r = 22, col = PAL.skinL, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  if (pose === 'point') {
    shape(noodle([r * .4, -r * .2], [r * 2.2, -r * .35], -2, r * .62, r * .5), { fill: col, lw });
  }
  const fist = pose === 'fist' || pose === 'point';
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  if (fist) for (let k = 0; k < 3; k++) stroke([[r * .3, -r * .5 + k * r * .45], [r * .95, -r * .45 + k * r * .45]], lw * .5);
  else stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}

// ——————————————————————— LINCU · corpo ———————————————————————
// P: {x,y,s,face(±1),e,turn,t,talk,sway,lean,bob,sq, armL/armR:{h:[x,y], bend, pose, ang}, tieSwing, headTilt}
export function lincu(P) {
  const f = P.face ?? 1, t = P.t || 0, br = 1 + Math.sin(t * 2.4) * .01;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1) * br);
  rotate(P.lean || 0);
  // pernas
  for (const sx of [-1, 1]) {
    shape(noodle([sx * 30, -150], [sx * 34, -26], sx * -4, 50, 44), { fill: PAL.suit, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 34 : 0, -160, 30, 150), PAL.suitS, { boil: .3 }) });
    stroke([[sx * 26, -120], [sx * 30, -90], [sx * 24, -60]], 3, { line: PAL.suitS });     // amassados
    shape(spline([[sx * 34 - 40, 0], [sx * 34 - 30, -24], [sx * 34 + 30, -24], [sx * 34 + 42, 0]]), { fill: PAL.shoe, lw: 7 });
  }
  const sh = [[-84, -296], [84, -296]], tr = P.turn || 0;
  const arm = (sx, A) => {
    const a = A || {}, h = a.h || [sx * 98, -150];
    shape(noodle([sx * 74, -288], h, a.bend ?? sx * 16, 40, 34), { fill: PAL.suit, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 40 : -200, -320, 160, 260), PAL.suitS, { boil: .3 }) });
    shape(ell(h[0], h[1], 18, 14, 14), { fill: PAL.shirt, lw: 6 });   // punho da camisa
    hand(h[0] + sx * 6, h[1] + 14, a.ang ?? (sx > 0 ? Math.PI / 2.2 : Math.PI - Math.PI / 2.2), { pose: a.pose || 'open', col: PAL.skinL });
  };
  if (f * (tr || 0) < 0 || P.armLBehind) arm(-1, P.armL);
  // tronco (paletó)
  const torso = spline([[-88, -300], [88, -300], [100, -200], [96, -116], [0, -104], [-96, -116], [-100, -200]]);
  shape(torso, {
    fill: PAL.suit, lw: 7, shade: () => {
      fillOnly(rect(40 + tr * 20, -320, 80, 240), PAL.suitS, { boil: .3 });
      // camisa + gravata
      fillOnly([[-34 + tr * 14, -304], [34 + tr * 14, -304], [6 + tr * 14, -150], [-6 + tr * 14, -150]], PAL.shirt, { boil: .4 });
    }
  });
  const cx = tr * 14, sw = (P.tieSwing || 0) + Math.sin(t * 3) * .04;
  shape([[-34 + cx, -304], [-2 + cx, -228], [-48 + cx, -150], [-90, -150]], { fill: PAL.suit, lw: 6 });            // lapela esq
  shape([[34 + cx, -304], [2 + cx, -228], [48 + cx, -150], [90, -150]], { fill: PAL.suit, lw: 6 });                 // lapela dir
  // gravata torta (a "ideia absurda" do figurino: tem vida própria)
  push(); translate(cx + 4, -292); rotate(.18 + sw);
  shape(spline([[-12, 0], [14, -2], [10, 16], [-8, 18]]), { fill: PAL.tie, lw: 6 });
  shape(spline([[-8, 16], [10, 16], [22, 90], [8, 128], [-10, 112], [-4, 60]]), { fill: PAL.tie, lw: 6, shade: () => fillOnly(rect(8, 10, 30, 140), PAL.tieS, { boil: .3 }) });
  pop();
  // gola da camisa (aberta, amassada)
  shape([[-36 + cx, -306], [-6 + cx, -290], [-26 + cx, -270]], { fill: PAL.shirt, lw: 5 });
  shape([[36 + cx, -306], [6 + cx, -290], [26 + cx, -270]], { fill: PAL.shirt, lw: 5 });
  stroke([[-70, -170], [-40, -176]], 3, { line: PAL.suitS }); dot(-6 + cx, -170, 4); dot(-8 + cx, -134, 4);     // botões
  arm(1, P.armR);
  if (!(f * (tr || 0) < 0 || P.armLBehind)) arm(-1, P.armL);
  // pescoço + cabeça
  shape(rr(-26, -340, 52, 50, 12), { fill: PAL.skinL, lw: 6 });
  push(); translate(cx * .6, -400); rotate(P.headTilt || 0); scale(1.05);
  lincuHead({ e: P.e, turn: tr, t, talk: P.talk, sway: P.sway });
  pop();
  pop();
}

// ——————————————————————— REI · cabeça ———————————————————————
export function reiHead(H) {
  const E = H.e || EXPR.neutro, t = H.t || 0, tr = H.turn || 0, ox = tr * 24, sway = Math.sin(t * 1.7) * .04 + (H.sway || 0);
  // cabelo de trás: nuvem de cachos
  const back = [];
  for (let i = 0; i < 34; i++) { const a = -Math.PI * 1.2 + i / 33 * Math.PI * 1.4, r = 126 + (i % 2 ? 18 : 0) + ((i * 7) % 3) * 6; back.push([Math.cos(a) * r * 1.05 + ox * .2 + sway * 40 * Math.sin(a), Math.sin(a) * r * .95 + 10]); }
  back.push([120, 110], [70, 140], [-70, 140], [-120, 110]);
  shape(spline(back), { fill: PAL.hair, lw: 7, shade: () => { fillOnly(ell(-60, 40, 26, 70, 16), PAL.hairS, { boil: .3 }); fillOnly(ell(70, 50, 26, 70, 16), PAL.hairS, { boil: .3 }); } });
  for (const sx of [-1, 1]) shape(ell(sx * 84 + ox * .5, 14, 14, 22, 16), { fill: PAL.skinR, lw: 6 });
  shape(spline([[0, -100], [60, -92], [86, -30], [82, 44], [56, 100], [0, 114], [-56, 100], [-82, 44], [-86, -30], [-60, -92]]), {
    fill: PAL.skinR, lw: 7, shade: () => {
      fillOnly(ell(64 + ox, 20, 40, 116, 24), PAL.skinRs, { boil: .3 });
      for (const sx of [-1, 1]) fillOnly(ell(ox + sx * 44, 40, 18, 11, 16), PAL.blushR, { boil: .3, alpha: .6 + (E.blush || 0) * .4 });
      for (const sx of [-1, 1]) { stroke(arc(ox + sx * 34 + sx * 28, -4, 10, 14, sx > 0 ? -Math.PI * .4 : Math.PI * 1.1, sx > 0 ? Math.PI * .1 : Math.PI * 1.5, 6), 3, { line: PAL.skinRs }); stroke(quad([ox + sx * 30, 52], [ox + sx * 42, 70], [ox + sx * 40, 86]), 3, { line: PAL.skinRs }); }
    }
  });
  const eyeY = -8, eyeX = 30;
  const lid = E.lid || [0, 0], lower = E.lower || [0, 0];
  for (const [i, sx] of [[0, -1], [1, 1]]) {
    const sc = (sx > 0) === (tr >= 0) ? 1.08 : 1 - Math.abs(tr) * .25, ex = ox + sx * eyeX;
    eye(ex, eyeY, 24 * sc, 26, { lid: Math.max(0, lid[i] - .15), lower: lower[i] + .12, look: E.look || [0, 0], pupil: E.pupil ?? 3.4, skin: PAL.skinR, closed: E.closed, jit: E.jit, t });
    brow(ex, eyeY - 40, 50 * sc, sx, E.brow || {}, 5.5, PAL.hairS);
  }
  shape(spline([[ox * 1.3 - 6, 0], [ox * 1.3 + 6, 0], [ox * 1.3 + 14, 28], [ox * 1.3 + 20, 38], [ox * 1.3, 44], [ox * 1.3 - 20, 38], [ox * 1.3 - 14, 28]]), { fill: PAL.skinR, lw: 6, shade: () => fillOnly(ell(ox * 1.3 + 10, 30, 8, 12, 10), PAL.skinRs, { boil: .3 }) });
  const m = { ...(E.m || {}) }; if (H.talk) m.o = Math.max(m.o || 0, H.talk);
  mouth(ox * 1.2, 66, 50, m);
  // franja de cachos por cima da testa
  const fr = [];
  for (let i = 0; i <= 8; i++) { const x = -96 + i * 24; fr.push([x + ox * .3, -84 + (i % 2 ? 14 : 0) + (x < 0 ? -x * .05 : x * .25) + (i === 3 ? 18 : 0)]); }
  shape(spline([[-104, -40], ...fr, [104, -40], [96, -130], [0, -150], [-96, -130]]), { fill: PAL.hair, lw: 7, shade: () => { stroke(spline([[-60, -120], [-30, -104], [0, -122], [30, -100]], false), 3.5, { line: PAL.grey }); stroke(spline([[30, -130], [60, -110], [80, -120]], false), 3.5, { line: PAL.grey }); } });
  extras(E, t, 96, eyeY, eyeX);
}
// rosa vermelha
export function rose(x, y, ang = 0, s = 1) {
  push(); translate(x, y); rotate(ang); scale(s);
  stroke(spline([[0, 0], [4, 50], [-2, 100], [2, 140]], false), 7, { line: PAL.leaf });
  stroke(spline([[0, 0], [4, 50], [-2, 100], [2, 140]], false), 3, { line: INK, alpha: .0 });
  shape(spline([[2, 60], [30, 44], [44, 58], [20, 70]]), { fill: PAL.leaf, lw: 5 });
  shape(spline([[-24, -10], [-20, -34], [0, -44], [22, -34], [26, -8], [10, 10], [-10, 10]]), { fill: PAL.rose, lw: 6, shade: () => fillOnly(ell(12, -6, 14, 22, 12), PAL.roseS, { boil: .3 }) });
  stroke(spline([[-10, -26], [4, -34], [12, -20], [0, -12], [-6, -20]], false), 4);
  pop();
}
export function mic(x, y, ang = 0) {
  push(); translate(x, y); rotate(ang);
  shape(rr(-9, 0, 18, 90, 8), { fill: '#3b3a44', lw: 6 });
  shape(ell(0, -10, 22, 24, 20), { fill: '#b9bcc8', lw: 6, shade: () => { for (let k = -2; k <= 2; k++) stroke([[k * 8, -34], [k * 8, 14]], 2.5); } });
  pop();
}

// ——————————————————————— REI · corpo ———————————————————————
export function rei(P) {
  const f = P.face ?? 1, t = P.t || 0, br = 1 + Math.sin(t * 2.2) * .01, tr = P.turn || 0;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1) * br); rotate(P.lean || 0);
  const SACI = P.saci;
  if (P.cape) shape(spline([[-90, -300], [90, -300], [150, -20], [0, 10], [-150, -20]]), { fill: '#b3122f', lw: 7, shade: () => fillOnly(rect(-160, -40, 320, 40), '#f4f1ea', { boil: .4 }) });
  if (SACI) {
    shape(noodle([0, -150], [0, -30], 0, 54, 46), { fill: PAL.skinR, lw: 7, shade: () => fillOnly(rect(14, -160, 30, 140), PAL.skinRs, { boil: .3 }) });
    shape(spline([[-36, 0], [-30, -30], [30, -30], [50, 0]]), { fill: PAL.skinR, lw: 7 });
    shape(spline([[-60, -200], [60, -200], [64, -120], [10, -110], [0, -130], [-10, -110], [-64, -120]]), { fill: '#d42a2a', lw: 7 });
  } else for (const sx of [-1, 1]) {
    shape(noodle([sx * 30, -160], [sx * 34, -26], sx * -3, 50, 46), { fill: PAL.pants, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 36 : 4, -170, 26, 150), PAL.pantsS, { boil: .3 }) });
    shape(spline([[sx * 34 - 42, 0], [sx * 34 - 30, -26], [sx * 34 + 30, -26], [sx * 34 + 44, 0]]), { fill: PAL.shoeR, lw: 7, shade: () => fillOnly(rect(-300, -10, 600, 14), PAL.shoeRs, { boil: .3 }) });
  }
  const arm = (sx, A) => {
    const a = A || {}, h = a.h || [sx * 96, -160];
    if (SACI) shape(noodle([sx * 72, -296], h, a.bend ?? sx * 14, 34, 28), { fill: PAL.skinR, lw: 7 }); else
    shape(noodle([sx * 72, -296], h, a.bend ?? sx * 14, 40, 34), { fill: PAL.blazer, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 40 : -200, -320, 160, 260), PAL.blazerS, { boil: .3 }) });
    if (!SACI) shape(ell(h[0], h[1], 18, 14, 14), { fill: PAL.shirt, lw: 6 });
    const ang = a.ang ?? (sx > 0 ? Math.PI / 2.2 : Math.PI - Math.PI / 2.2);
    hand(h[0] + sx * 6, h[1] + 14, ang, { pose: a.pose || 'open', col: PAL.skinR });
    if (a.rose) rose(h[0] + sx * 10, h[1] + 4, a.roseAng ?? -.3, .9);
    if (a.mic) mic(h[0] + sx * 10, h[1] - 6, a.micAng ?? -.4);
  };
  if (P.armLBehind) arm(-1, P.armL);
  if (SACI) {
    shape(spline([[-80, -308], [80, -308], [86, -200], [64, -190], [0, -186], [-64, -190], [-86, -200]]), { fill: PAL.skinR, lw: 7, shade: () => { fillOnly(rect(40, -320, 80, 140), PAL.skinRs, { boil: .3 }); stroke(quad([-30, -250], [-20, -240], [-10, -250]), 3, { line: PAL.skinRs }); stroke(quad([10, -250], [20, -240], [30, -250]), 3, { line: PAL.skinRs }); dot(0, -214, 3, PAL.skinRs); } });
  } else {
  shape(spline([[-86, -308], [86, -308], [98, -200], [92, -128], [0, -118], [-92, -128], [-98, -200]]), {
    fill: PAL.blazer, lw: 7, shade: () => { fillOnly(rect(40 + tr * 20, -320, 80, 240), PAL.blazerS, { boil: .3 }); fillOnly([[-40, -312], [40, -312], [26, -118], [-26, -118]], PAL.shirt, { boil: .4 }); }
  });
  shape([[-40, -312], [-14, -250], [-40, -150], [-88, -150]], { fill: PAL.blazer, lw: 6 });
  shape([[40, -312], [14, -250], [40, -150], [88, -150]], { fill: PAL.blazer, lw: 6 });
  shape([[-34, -314], [-4, -290], [-14, -256], [-40, -280]], { fill: PAL.shirt, lw: 5 });
  shape([[34, -314], [4, -290], [14, -256], [40, -280]], { fill: PAL.shirt, lw: 5 });
  // correntinha com crucifixo
  stroke(quad([-18, -306], [0, -268], [18, -306], 12), 2.5, { line: PAL.gold });
  shape(rect(-3, -270, 6, 20), { fill: PAL.gold, lw: 3 }); shape(rect(-8, -264, 16, 5), { fill: PAL.gold, lw: 3 });
  }
  arm(1, P.armR);
  if (!P.armLBehind) arm(-1, P.armL);
  shape(rr(-24, -346, 48, 48, 12), { fill: PAL.skinR, lw: 6 });
  push(); translate(tr * 8, -410); rotate(P.headTilt || 0); scale(1.02);
  reiHead({ e: P.e, turn: tr, t, talk: P.talk, sway: P.sway });
  if (SACI) {   // gorro vermelho + cachimbo
    shape(spline([[-110, -110], [-60, -170], [20, -200], [110, -230], [170, -250], [130, -170], [100, -100]]), { fill: '#d42a2a', lw: 7, shade: () => fillOnly(ell(60, -150, 60, 30, 16), '#a31b1b', { boil: .3 }) });
    push(); translate(40, 80); rotate(-.2);
    stroke([[0, 0], [70, 6]], 9, { line: '#6b4a32' }); shape(rr(60, -36, 34, 44, 8), { fill: '#6b4a32', lw: 6 });
    for (let k = 0; k < 2; k++) { const ph = (t * 1.2 + k * .5) % 1; shape(ell(78 + ph * 20, -50 - ph * 80, 10 + ph * 12, 8 + ph * 10, 12), { fill: '#e7e3ee', lw: 4, alpha: 1 - ph }); }
    pop();
  }
  if (P.crown) crown(0, -120 - (P.crownY || 0), 1.2, P.crownRot || 0);
  pop();
  pop();
}

// expressões padrão do Rei (mais doces)
export const EXPR_REI = {
  neutro: { lid: [.25, .25], look: [0, 0], brow: { up: .3, ang: -.3 }, m: { o: 0, w: 1.1, sm: .7 } },
  cantando: { closed: 1, brow: { up: .6, ang: -.6 }, m: { o: .6, w: .8, sm: .3 } },
  ofendido: { lid: [0, 0], look: [0, 0], pupil: 2.6, brow: { up: 1, ang: -.4 }, m: { o: .45, w: .6, sm: -.5 } },
  magoado: { lid: [.35, .35], look: [-.5, .5], brow: { up: .6, ang: -1.2 }, m: { o: 0, w: .7, sm: -.8 }, tears: .6 },
  sorrisao: { closed: 1, brow: { up: .5, ang: -.2 }, m: { o: .5, w: 1.3, sm: 1.1 } },
  confuso: { lid: [.1, .3], look: [.6, -.6], brow: { up: .5, tilt: 1 }, m: { o: 0, w: .6, sm: -.1, skew: .8 }, q: 1 },
};

// ——————————————————————— ZECA (sambista, caricatura) ———————————————————————
export const PALZ = { skin: '#c28d60', skinS: '#a06e44', hair: '#4a3a2b', hairG: '#8a837c', hat: '#efe1b4', hatS: '#d2c08a', band: '#2a2230', shirt: '#3fb08a', shirtS: '#2f8c6d', pants: '#f1eee6', pantsS: '#d3cfc6' };
// medidas tiradas da foto de referência (grade): X = (x − 300) · 0,5, Y = (y − 400) · 0,5
export function zecaHead(H) {
  const E = H.e || EXPR.neutro, t = H.t || 0, ox = (H.turn || 0) * 14;
  const SK = PALZ.skin, SS = PALZ.skinS, LN = '#8a5434';
  // pescoço grosso
  shape(rr(-78, 116, 156, 64, 26), { fill: SK, lw: 6, shade: () => fillOnly(rect(36, 110, 60, 80), SS, { boil: .3 }) });
  // orelhas grandes, de abano, da altura do olho até a base do nariz
  for (const sx of [-1, 1]) shape(spline([[sx * 100, -38], [sx * 114, -46], [sx * 126, -30], [sx * 128, 2], [sx * 122, 30], [sx * 108, 40], [sx * 98, 26]]), { fill: SK, lw: 6, shade: () => { stroke(spline([[sx * 108, -32], [sx * 120, -22], [sx * 118, 14], [sx * 108, 28]], false), 3.5, { line: LN }); fillOnly(ell(sx * 114, -4, 7, 16, 10), SS, { boil: .3 }); } });
  // rosto comprido: largura quase constante até a bochecha, afinando no queixo
  const F = spline([[0, -178], [56, -172], [92, -144], [106, -100], [104, -50], [105, 0], [102, 40], [95, 80], [84, 112], [62, 136], [34, 148], [0, 151], [-34, 148], [-62, 136], [-84, 112], [-92, 80], [-100, 40], [-102, 0], [-101, -50], [-104, -100], [-92, -144], [-56, -172]]);
  shape(F, {
    fill: SK, lw: 7, shade: () => {
      fillOnly(spline([[66 + ox, -140], [112, -60], [108, 60], [80, 130], [60 + ox, 80], [70 + ox, -20]]), SS, { boil: .3 });
      fillOnly(ell(ox - 22, -112, 26, 9, 14), 'rgba(255,244,220,.65)', { boil: .3 });          // brilho da testa
      fillOnly(ell(ox + 34, -104, 16, 6, 10), 'rgba(255,244,220,.5)', { boil: .3 });
      fillOnly(ell(ox, -90, 50, 4, 10), 'rgba(255,244,220,.35)', { boil: .3 });
      // bolsas sob os olhos
      for (const sx of [-1, 1]) { stroke(arc(ox + sx * 46, -22, 22, 8, Math.PI * .12, Math.PI * .88, 10), 3, { line: LN }); stroke(arc(ox + sx * 48, -14, 24, 9, Math.PI * .2, Math.PI * .8, 10), 2.5, { line: LN, alpha: .55 }); }
      // bigode chinês: da asa do nariz, arco largo, descendo além do canto da boca
      for (const sx of [-1, 1]) {
        stroke(spline([[ox + sx * 32, 24], [ox + sx * 52, 42], [ox + sx * 62, 66], [ox + sx * 64, 96], [ox + sx * 58, 122]], false), 5, { line: LN });
        stroke(spline([[ox + sx * 50, 92], [ox + sx * 50, 112], [ox + sx * 42, 132]], false), 3, { line: LN, alpha: .7 });   // linha de marionete
        fillOnly(ell(ox + sx * 82, 100, 16, 30, 14), SS, { boil: .3, alpha: .25 });   // bochecha caída
      }
      // queixo e papada
      stroke(quad([ox - 26, 132], [ox, 140], [ox + 26, 132]), 3, { line: LN, alpha: .75 });
      for (let i = 0; i < 20; i++) { const a = Math.PI * (.2 + .6 * ((i * .618) % 1)), r = 66 + (i * 13 % 22); dot(ox * .8 + Math.cos(a) * r * .9, 66 + Math.sin(a) * r * .65, 1.4, SS); }
    }
  });
  // papada: dobra embaixo do queixo, sobre o pescoço
  shape(spline([[-82, 118], [-56, 150], [0, 164], [56, 150], [82, 118], [74, 160], [0, 176], [-74, 160]]), { fill: SK, lw: 5, shade: () => fillOnly(rect(36, 110, 60, 80), SS, { boil: .3 }) });
  // cabelo bem rente: touca baixa, linha arredondada no meio, entradas nas têmporas, descendo fino até acima da orelha
  shape(spline([[-104, -34], [-108, -100], [-96, -146], [-58, -174], [0, -182], [58, -174], [96, -146], [108, -100], [104, -34], [96, -60], [90, -92], [76, -104], [56, -114], [28, -124], [0, -127], [-28, -124], [-56, -114], [-76, -100], [-92, -90], [-98, -60]]), {
    fill: PALZ.hair, lw: 6, shade: () => { fillOnly(ell(-20, -160, 56, 12, 16), '#5e4b38', { boil: .3 }); for (const sx of [-1, 1]) fillOnly(ell(sx * 100, -56, 7, 22, 10), PALZ.hairG, { boil: .3 }); }
  });
  // sobrancelhas grossas, baixas, quase retas, a ponta de fora caindo
  for (const sx of [-1, 1]) {
    const b = E.brow || {}, by = -56 - (b.up || 0) * 8, an = (b.ang || 0) * 5, ex = ox + sx * 46;
    shape([[ex - sx * 30, by + 2 + an], [ex - sx * 4, by - 4], [ex + sx * 22, by - 2], [ex + sx * 32, by + 6], [ex + sx * 22, by + 6], [ex - sx * 4, by + 5], [ex - sx * 30, by + 11 + an]], { fill: PALZ.hair, lw: 4 });
  }
  // olhos pequenos, amendoados, bem afastados
  const eyeY = -30, eyeX = 46;
  const lid = E.lid || [0, 0], lower = E.lower || [0, 0];
  for (const [i, sx] of [[0, -1], [1, 1]]) eye(ox + sx * eyeX, eyeY, 20, 10, { lid: Math.max(.22, lid[i]), lower: Math.max(.08, lower[i]), look: E.look || [0, 0], pupil: E.pupil ?? 4.4, skin: SK, closed: E.closed, jit: E.jit, t, lw: 4.5 });
  // nariz longo, ponte larga, ponta grande e redonda, asas bem largas
  const nx = ox * 1.2;
  shape(spline([[nx - 12, -30], [nx + 12, -30], [nx + 16, -4], [nx + 20, 12], [nx + 38, 16], [nx + 44, 30], [nx + 32, 40], [nx + 14, 38], [nx, 44], [nx - 14, 38], [nx - 32, 40], [nx - 44, 30], [nx - 38, 16], [nx - 20, 12], [nx - 16, -4]]), {
    fill: SK, lw: 5.5, shade: () => { fillOnly(ell(nx + 22, 24, 12, 14, 12), SS, { boil: .3 }); fillOnly(ell(nx - 4, 14, 9, 6, 8), 'rgba(255,244,220,.55)', { boil: .2 }); for (const sx of [-1, 1]) fillOnly(ell(nx + sx * 15, 34, 7, 4, 8), '#5e3622', { boil: .2 }); }
  });
  // boca larga (mais larga que o nariz), lábios finos, entreaberta num sorriso leve
  const m = { ...(E.m || {}) }; if (H.talk) m.o = Math.max(m.o || 0, H.talk);
  mouth(ox * 1.1, 74, 92, { ...m, lw: 5 });
  stroke(quad([ox * 1.1 - 26, 86], [ox * 1.1, 92], [ox * 1.1 + 26, 86]), 2.5, { line: LN, alpha: .7 });
  extras(E, t, 120, eyeY, eyeX);
}
export function copo(x, y, s = 1, rot = 0) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape([[-26, -80], [26, -80], [20, 0], [-20, 0]], { fill: '#f2b632', lw: 6, shade: () => { fillOnly(rect(-30, -90, 60, 22), '#ffffff', { boil: .4 }); dot(-6, -40, 4, '#ffe08a'); dot(8, -24, 3, '#ffe08a'); } });
  pop();
}
export function zeca(P) {
  const f = P.face ?? 1, t = P.t || 0, br = 1 + Math.sin(t * 2.3) * .012, tr = P.turn || 0;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1) * br); rotate(P.lean || 0);
  for (const sx of [-1, 1]) {
    shape(noodle([sx * 40, -80], [sx * 42, -26], sx * -2, 62, 56), { fill: PALZ.pants, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 36 : 4, -160, 28, 140), PALZ.pantsS, { boil: .3 }) });
    shape(spline([[sx * 36 - 40, 0], [sx * 36 - 30, -18], [sx * 36 + 30, -18], [sx * 36 + 42, 0]]), { fill: '#7a5a3a', lw: 6 });
  }
  const arm = (sx, A) => {
    const a = A || {}, h = a.h || [sx * 110, -170];
    shape(noodle([sx * 96, -282], h, a.bend ?? sx * 14, 42, 36), { fill: PALZ.skin, lw: 7 });
    shape(noodle([sx * 96, -282], [lerp(sx * 96, h[0], .4), lerp(-282, h[1], .4)], 0, 54, 48), { fill: PALZ.shirt, lw: 7 });
    const ang = a.ang ?? (sx > 0 ? Math.PI / 2.2 : Math.PI - Math.PI / 2.2);
    if (a.copo) copo(h[0] + sx * 8, h[1] + 10, 1, a.copoRot || 0);
    hand(h[0] + sx * 6, h[1] + 14, ang, { pose: a.pose || 'open', col: PALZ.skin });
  };
  // barriga de chope: bem redonda e projetada
  shape(spline([[-90, -300], [90, -300], [128, -240], [150, -160], [138, -90], [90, -60], [0, -52], [-90, -60], [-138, -90], [-150, -160], [-128, -240]]), {
    fill: PALZ.shirt, lw: 7, shade: () => {
      fillOnly(ell(96 + tr * 20, -160, 60, 140, 20), PALZ.shirtS, { boil: .3 });
      fillOnly([[-24, -304], [24, -304], [8, -236], [-8, -236]], PALZ.skin, { boil: .4 });
      stroke(spline([[4, -230], [10, -170], [14, -110], [8, -62]], false), 3, { line: PALZ.shirtS });   // carcela
      for (let k = 0; k < 4; k++) dot(8 + k * 2, -214 + k * 46, 4, '#f3eee0');
      for (const sx of [-1, 1]) stroke(quad([sx * 30, -120], [sx * 70, -100], [sx * 110, -120]), 3, { line: PALZ.shirtS });   // dobras esticadas
    }
  });
  shape([[-34, -304], [0, -270], [-20, -250], [-46, -290]], { fill: PALZ.shirt, lw: 5 });
  shape([[34, -304], [0, -270], [20, -250], [46, -290]], { fill: PALZ.shirt, lw: 5 });
  arm(1, P.armR); arm(-1, P.armL);
  push(); translate(tr * 8, -450); rotate(P.headTilt || 0);
  zecaHead({ e: P.e, turn: tr, t, talk: P.talk });
  pop();
  pop();
}
