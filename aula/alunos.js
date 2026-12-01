// alunos.js — sala de aula: aluna, aluno de boné, figurantes, carteiras, quadro e objetos da aula
import { clamp, lerp, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, bands } from './toon.js';
import { EXPR, eye, mouth, brow, extras, hand } from './cast.js';

export const PA = {
  wall: '#d9d2bf', wallS: '#c9c1ac', board: '#2f5b48', boardS: '#264b3b', frame: '#8c5a34', floor: '#9b7b58', floorS: '#8a6b4b',
  desk: '#c9a06a', deskS: '#a8804e', metal: '#7d8591',
  skinA: '#f0c6a2', skinAs: '#d9a47e', hairA: '#4a2c1e', hairAs: '#331d13', top: '#1f1c24',
  skinB: '#d9a37a', skinBs: '#bb835a', tee: '#1d1b22', teeS: '#121116', cap: '#17151c', jeans: '#3a4f78', jeansS: '#2c3d5e', shoe: '#f2f0ea',
};

// ——— cabeça genérica de aluno ———
// H: {skin, skinS, hair: 'long'|'short'|'curly'|'bun'|'bald', hairCol, e, talk, t, cap 0..1 (boné na cabeça), shine}
export function head(H) {
  const E = H.e || EXPR.neutro, t = H.t || 0, sk = H.skin, ss = H.skinS || sk, hc = H.hairCol || '#3a2a20';
  if (H.hair === 'long') shape(spline([[-96, -40], [-100, -110], [-60, -150], [0, -158], [60, -150], [100, -110], [96, -40], [110, 60], [100, 170], [60, 190], [70, 60], [-70, 60], [-60, 190], [-100, 170], [-110, 60]]), { fill: hc, lw: 7, shade: () => fillOnly(ell(60, 60, 30, 120, 16), H.hairS || hc, { boil: .3 }) });
  if (H.hair === 'curly') { const c = []; for (let i = 0; i < 26; i++) { const a = -Math.PI * 1.1 + i / 25 * Math.PI * 1.2, r = 112 + (i % 2 ? 14 : 0); c.push([Math.cos(a) * r, -20 + Math.sin(a) * r * .9]); } c.push([96, 40], [-96, 40]); shape(spline(c), { fill: hc, lw: 7 }); }
  for (const sx of [-1, 1]) shape(ell(sx * 84, 6, 14, 22, 14), { fill: sk, lw: 6 });
  shape(spline([[0, -104], [60, -96], [86, -40], [84, 40], [56, 96], [0, 110], [-56, 96], [-84, 40], [-86, -40], [-60, -96]]), {
    fill: sk, lw: 7, shade: () => { fillOnly(ell(62, 10, 36, 110, 20), ss, { boil: .3 }); for (const sx of [-1, 1]) fillOnly(ell(sx * 46, 40, 16, 10, 12), H.blush || '#e8907a', { boil: .3, alpha: .45 + (E.blush || 0) * .5 });
      if (H.shine) { fillOnly(ell(-20, -78, 26, 10, 14), 'rgba(255,255,255,.75)', { boil: .2 }); fillOnly(ell(24, -88, 10, 5, 10), 'rgba(255,255,255,.75)', { boil: .2 }); } }
  });
  if (H.hair === 'short') shape(spline([[-88, -30], [-90, -80], [-56, -120], [0, -128], [56, -120], [90, -80], [88, -30], [70, -70], [20, -86], [-40, -84], [-74, -66]]), { fill: hc, lw: 6 });
  if (H.hair === 'bun') { shape(ell(0, -134, 40, 30, 20), { fill: hc, lw: 6 }); shape(spline([[-88, -20], [-86, -90], [-40, -122], [40, -122], [86, -90], [88, -20], [60, -80], [0, -96], [-60, -80]]), { fill: hc, lw: 6 }); }
  if (H.hair === 'long') shape(spline([[-90, -10], [-86, -96], [-30, -132], [40, -128], [88, -90], [92, -10], [60, -80], [10, -100], [-20, -70], [-60, -60]]), { fill: hc, lw: 6 });
  const eyeY = -8, eyeX = 30;
  const lid = E.lid || [0, 0], lower = E.lower || [0, 0];
  for (const [i, sx] of [[0, -1], [1, 1]]) {
    eye(sx * eyeX, eyeY, 24, 28, { lid: lid[i] * .9 + .08, lower: lower[i], look: E.look || [0, 0], pupil: E.pupil ?? 3.4, skin: sk, closed: E.closed, jit: E.jit, t });
    if (H.lashes) for (let k = 0; k < 3; k++) stroke([[sx * (eyeX + 14 + k * 4), eyeY - 22 + k * 6], [sx * (eyeX + 26 + k * 5), eyeY - 30 + k * 6]], 4);
    brow(sx * eyeX, eyeY - 42, 46, sx, E.brow || {}, 5, H.browCol || hc);
  }
  shape(spline([[-8, 4], [8, 4], [16, 30], [0, 38], [-16, 30]]), { fill: sk, lw: 6, shade: () => fillOnly(ell(10, 28, 8, 10, 10), ss, { boil: .3 }) });
  const m = { ...(E.m || {}) }; if (H.talk) m.o = Math.max(m.o || 0, H.talk);
  mouth(0, 66, 48, m);
  if (H.lips) stroke(quad([-16, 64], [0, 60], [16, 64]), 3, { line: '#c0566a' });
  if ((H.cap ?? 0) > 0) {     // boné preto, aba pra frente
    const k = H.cap, up = (1 - k) * 160;
    push(); translate(0, -up); rotate((1 - k) * -.5);
    shape(spline([[-92, -40], [-90, -100], [-50, -140], [0, -148], [50, -140], [90, -100], [92, -40]]), { fill: PA.cap, lw: 7, shade: () => fillOnly(ell(-30, -110, 30, 14, 12), '#33303c', { boil: .3 }) });
    shape(spline([[-96, -44], [96, -44], [150, -30], [120, -18], [-96, -26]]), { fill: PA.cap, lw: 7 });
    pop();
  }
  extras(E, t, 100, eyeY, eyeX);
}

// ——— aluno sentado atrás da carteira (só tronco); y = altura do tampo ———
export function seated(P) {
  push(); translate(P.x, P.y); scale(P.s ?? 1);
  const sh = P.shirt || '#5a7bc0', sk = P.skin;
  shape(spline([[-96, 10], [-100, -120], [-70, -170], [70, -170], [100, -120], [96, 10]]), { fill: sh, lw: 7, shade: () => fillOnly(rect(40, -180, 80, 200), P.shirtS || 'rgba(0,0,0,.15)', { boil: .3 }) });
  if (P.tank) { shape([[-30, -170], [30, -170], [22, -120], [-22, -120]], { fill: sk, lw: 5 }); for (const sx of [-1, 1]) shape(rr(sx * 78 - 14, -174, 28, 40, 10), { fill: sk, lw: 5 }); }
  push(); translate(0, -250 + (P.bob || 0)); rotate(P.tilt || 0); head({ ...P }); pop();
  if (P.handUp) {
    const hy = -330 - Math.sin((P.t || 0) * 10) * 10 * (P.wave || 0);
    shape(noodle([86, -150], [120, hy], -12, 34, 28), { fill: P.tank ? sk : sh, lw: 7 });
    hand(120, hy - 10, -Math.PI / 2, { col: sk });
  }
  pop();
}
export function desk(x, y, s = 1, w = 260) {
  push(); translate(x, y); scale(s);
  shape(rr(-w / 2, -16, w, 30, 6), { fill: PA.desk, lw: 7, shade: () => fillOnly(rect(w / 2 - 60, -20, 60, 40), PA.deskS, { boil: .3 }) });
  shape(rect(-w / 2 + 16, 14, w - 32, 90), { fill: PA.deskS, lw: 6 });
  for (const sx of [-1, 1]) stroke([[sx * (w / 2 - 24), 104], [sx * (w / 2 - 20), 170]], 8, { line: PA.metal });
  pop();
}
// braços cruzados por cima da carteira
export function crossedArms(x, y, s, sk, sleeve) {
  push(); translate(x, y); scale(s);
  shape(noodle([-80, -110], [60, -30], 20, 32, 28), { fill: sleeve || sk, lw: 6 });
  shape(noodle([80, -110], [-60, -40], -20, 32, 28), { fill: sleeve || sk, lw: 6 });
  hand(66, -34, -.4, { col: sk, pose: 'fist', r: 18 }); hand(-66, -44, Math.PI + .4, { col: sk, pose: 'fist', r: 18 });
  pop();
}

// ——— aluno em pé (corpo inteiro), andando; origem nos pés ———
// P: {x,y,s,face, walk (fase), e, talk, t, cap, shine, headDown 0..1, armL/armR {h, pose, ang}, holdCap}
export function standing(P) {
  const f = P.face ?? 1, t = P.t || 0, wk = P.walk;
  push(); translate(P.x, P.y + (wk != null ? -Math.abs(Math.sin(wk)) * 10 : 0)); rotate(P.lean || 0); scale((P.s ?? 1) * f, P.s ?? 1);
  for (const sx of [-1, 1]) {
    const sw = wk != null ? Math.sin(wk + (sx > 0 ? 0 : Math.PI)) * 34 : 0;
    shape(noodle([sx * 28, -180], [sx * 30 + sw, -26], sx * -4, 48, 42), { fill: PA.jeans, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 34 : 4, -190, 24, 170), PA.jeansS, { boil: .3 }) });
    shape(spline([[sx * 30 + sw - 36, 0], [sx * 30 + sw - 30, -24], [sx * 30 + sw + 30, -24], [sx * 30 + sw + 44, 0]]), { fill: PA.shoe, lw: 6 });
  }
  const arm = (sx, A) => {
    const a = A || {}, sw = wk != null ? -Math.sin(wk + (sx > 0 ? 0 : Math.PI)) * 30 : 0, h = a.h || [sx * 96 + sw, -200];
    shape(noodle([sx * 82, -350], [lerp(sx * 82, h[0], .35), lerp(-350, h[1], .35)], 0, 50, 44), { fill: PA.tee, lw: 7 });
    shape(noodle([sx * 82, -340], h, a.bend ?? sx * 12, 36, 30), { fill: P.skin || PA.skinB, lw: 7 });
    hand(h[0] + sx * 4, h[1] + 12, a.ang ?? (sx > 0 ? Math.PI / 2.2 : Math.PI - Math.PI / 2.2), { col: P.skin || PA.skinB, pose: a.pose || 'open' });
    if (a.cap) { push(); translate(h[0] + sx * 10, h[1] - 4); rotate(a.capRot || 0); scale(.7); shape(spline([[-92, -40], [-90, -100], [-50, -140], [0, -148], [50, -140], [90, -100], [92, -40]]), { fill: PA.cap, lw: 7 }); shape(spline([[-96, -44], [96, -44], [150, -30], [120, -18], [-96, -26]]), { fill: PA.cap, lw: 7 }); pop(); }
  };
  arm(-1, P.armL);
  // camiseta preta justa (braço forte)
  shape(spline([[-92, -370], [92, -370], [100, -280], [86, -170], [0, -160], [-86, -170], [-100, -280]]), { fill: PA.tee, lw: 7, shade: () => { fillOnly(rect(46, -380, 70, 230), PA.teeS, { boil: .3 }); stroke(quad([-34, -372], [0, -340], [34, -372]), 4, { line: '#3a3742' }); } });
  arm(1, P.armR);
  shape(rr(-24, -400, 48, 40, 12), { fill: P.skin || PA.skinB, lw: 6 });
  const hd = P.headDown || 0;
  push(); translate(0, -470 + hd * 50); rotate(hd * .5); scale(.92);
  head({ skin: P.skin || PA.skinB, skinS: PA.skinBs, hair: 'bald', e: P.e, talk: P.talk, t, cap: P.cap ?? 1, shine: P.shine, browCol: '#3a2a20' });
  pop();
  pop();
}

// ——— cenários ———
export function quadro(t, lines = [], o = {}) {   // parede + quadro verde + mesa do professor
  bands([PA.wall, PA.wallS], -500, 780);
  shape(rect(220, 120, 1480, 520), { fill: PA.frame, lw: 7 });
  shape(rect(244, 140, 1432, 480), { fill: PA.board, lw: 6, shade: () => { fillOnly(ell(1400, 300, 200, 110, 20), PA.boardS, { boil: .3, alpha: .6 }); fillOnly(ell(500, 520, 160, 50, 20), 'rgba(255,255,255,.06)', { boil: .3 }); } });
  shape(rect(260, 620, 1400, 18), { fill: '#b08a5a', lw: 5 });
  for (const [x, c] of [[1500, '#ffffff'], [1530, '#f5d65b']]) shape(rr(x, 604, 26, 12, 4), { fill: c, lw: 3 });
  for (const L of lines) { if (!L) continue; const n = L.k == null ? L.s.length : Math.floor(L.s.length * clamp(L.k, 0, 1)); text(L.s.slice(0, n), L.x, L.y, { font: L.font || '400 58px "Baloo 2"', fill: L.col || 'rgba(255,255,255,.92)', rot: L.rot || 0 }); }
  bands([PA.floor, PA.floorS], 780, 1500);
  if (o.mesa !== false) { shape(rr(1180, 700, 520, 60, 8), { fill: '#7a4c2c', lw: 7 }); shape(rect(1200, 760, 480, 230), { fill: '#6a4026', lw: 7, shade: () => fillOnly(rect(1560, 750, 130, 250), '#57331d', { boil: .3 }) }); }
}
export function salaFundo(t) {   // vista dos alunos: parede do fundo com janelas
  bands(['#cfd7cf', '#c4cdc4'], -500, 520);
  for (const x of [300, 960, 1620]) { shape(rect(x - 170, 40, 340, 300), { fill: '#bfe3f5', lw: 7, shade: () => { fillOnly(ell(x + 60, 120, 60, 26, 14), '#ffffff', { boil: .3, alpha: .8 }); } }); stroke([[x, 40], [x, 340]], 6); stroke([[x - 170, 190], [x + 170, 190]], 6); }
  bands(['#a88a66', '#9b7b58'], 520, 1500);
}
// ——— objetos ———
export function livro(x, y, s = 1, rot = 0, open = 1) {
  push(); translate(x, y); rotate(rot); scale(s);
  if (open) { shape([[-110, -10], [0, 6], [0, 74], [-110, 58]], { fill: '#f6f0de', lw: 6 }); shape([[110, -10], [0, 6], [0, 74], [110, 58]], { fill: '#efe7cf', lw: 6 }); for (let k = 0; k < 4; k++) { stroke([[-96, 6 + k * 12], [-14, 16 + k * 12]], 2.5, { line: '#a09a8a' }); stroke([[14, 16 + k * 12], [96, 6 + k * 12]], 2.5, { line: '#a09a8a' }); } shape([[-116, 58], [0, 80], [116, 58], [116, 66], [0, 88], [-116, 66]], { fill: '#1f2a44', lw: 5 }); }
  else { shape(rr(-80, -110, 160, 220, 8), { fill: '#1f2a44', lw: 7 }); text('CÓDIGO', 0, -20, { font: '400 28px Bungee', fill: '#e3b23c' }); }
  pop();
}
export function aviaozinho(x, y, s, rot) { push(); translate(x, y); rotate(rot); scale(s); shape([[-50, 0], [50, -6], [-30, 24]], { fill: '#ffffff', lw: 5 }); shape([[-50, 0], [50, -6], [-24, -18]], { fill: '#e8e8f0', lw: 5 }); pop(); }
export function jacare(x, y, s, t, { chomp = 0, wig = 1 } = {}) {
  push(); translate(x, y); scale(s);
  const o = chomp * .45;
  shape(spline([[-260, 0], [-120, -30], [40, -40], [120, -30], [140, 0], [40, 30], [-120, 30]]), { fill: '#5fae4a', lw: 7, shade: () => { for (let i = 0; i < 8; i++) shape([[-200 + i * 40, -30], [-180 + i * 40, -56], [-160 + i * 40, -30]], { fill: '#4a8a39', lw: 4 }); } });
  stroke(spline([[-260, 0], [-330, -20], [-380, 10]], false), 22, { line: '#5fae4a' }); stroke(spline([[-260, 0], [-330, -20], [-380, 10]], false), 6);
  for (const lx of [-160, 60]) shape(rr(lx - 18, 20, 36, 50, 12), { fill: '#5fae4a', lw: 6 });
  push(); translate(120, -10); rotate(-o);
  shape(spline([[0, -30], [200, -26], [230, -6], [0, 6]]), { fill: '#5fae4a', lw: 7 });
  for (let i = 0; i < 6; i++) shape([[40 + i * 30, 4], [54 + i * 30, 4], [47 + i * 30, 20]], { fill: '#fff', lw: 3 });
  shape(ell(30, -40, 22, 20, 16), { fill: '#fff', lw: 6, shade: () => dot(36, -38, 7) });
  if (wig) { shape(spline([[-40, -40], [-30, -80], [20, -96], [70, -80], [80, -40], [60, -60], [10, -70], [-20, -60]]), { fill: '#f4f1ea', lw: 6 }); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) shape(ell(20 + sx * 56, -40 + k * 22, 14, 12, 10), { fill: '#f4f1ea', lw: 4 }); }
  pop();
  push(); translate(120, -10); rotate(o * .7);
  shape(spline([[0, 0], [210, 4], [214, 22], [0, 30]]), { fill: '#7cc463', lw: 7 });
  for (let i = 0; i < 6; i++) shape([[46 + i * 30, 6], [60 + i * 30, 6], [53 + i * 30, -8]], { fill: '#fff', lw: 3 });
  pop();
  pop();
}
export function grades(x0, x1, y0, y1, k = 1) {   // grade de cela descendo
  const yb = lerp(y0 - (y1 - y0), y0, clamp(k, 0, 1));
  for (let x = x0; x <= x1; x += 90) shape(rr(x - 10, yb, 20, y1 - y0, 8), { fill: '#6f7682', lw: 5 });
  shape(rr(x0 - 30, yb + (y1 - y0) * .45, x1 - x0 + 60, 24, 8), { fill: '#6f7682', lw: 5 });
}
export function sirene(x, y, s, t) {
  push(); translate(x, y); scale(s);
  const on = Math.floor(t * 6) % 2;
  if (on) shape([[0, -40], [-200, -140], [-200, 60]], { fill: 'rgba(255,60,60,.25)', line: null });
  else shape([[0, -40], [200, -140], [200, 60]], { fill: 'rgba(255,60,60,.25)', line: null });
  shape(spline([[-40, 0], [-36, -60], [0, -80], [36, -60], [40, 0]]), { fill: on ? '#ff4a4a' : '#c42020', lw: 6 });
  shape(rr(-56, 0, 112, 26, 6), { fill: '#3b3a44', lw: 6 });
  pop();
}
export function brasil(x, y, s) {   // mapinha estilizado
  push(); translate(x, y); scale(s);
  shape(spline([[-60, -150], [40, -170], [140, -110], [170, -20], [120, 60], [40, 120], [0, 200], [-30, 120], [-110, 60], [-160, -20], [-130, -100]]), { fill: '#3fa34d', lw: 7, shade: () => { shape([[-90, 0], [0, -70], [90, 0], [0, 70]], { fill: '#f5d020', lw: 5 }); shape(ell(0, 0, 40, 40, 20), { fill: '#2b4fa8', lw: 5 }); } });
  pop();
}
export function garrafa(x, y, s, rot) { push(); translate(x, y); rotate(rot); scale(s); shape(spline([[-16, 0], [-18, -70], [-8, -96], [-8, -126], [8, -126], [8, -96], [18, -70], [16, 0]]), { fill: '#5a8a3a', lw: 5, shade: () => fillOnly(rect(-20, -60, 40, 30), '#f2e6c0', { boil: .3 }) }); pop(); }
export function lua(x, y, r) { shape(ell(x, y, r, r, 30), { fill: '#f6ecb8', lw: 6, shade: () => fillOnly(ell(x + r * .5, y - r * .2, r * .8, r * .9, 24), '#2a2350', { boil: .3 }) }); }
export function icone(x, y, s, kind, k, xk) {   // ícone + X vermelho
  if (k <= 0) return;
  push(); translate(x, y); scale(s * clamp(k, 0, 1.1));
  shape(rr(-90, -90, 180, 180, 30), { fill: '#f7f3ea', lw: 7 });
  if (kind === 'trabalho') { shape(rr(-60, -30, 120, 80, 10), { fill: '#7a4c2c', lw: 6 }); shape(rr(-24, -50, 48, 24, 8), { fill: 'rgba(0,0,0,0)', lw: 6 }); }
  if (kind === 'estudo') { shape(rr(-56, -50, 112, 100, 6), { fill: '#2f7ad1', lw: 6 }); stroke([[0, -50], [0, 50]], 5); }
  if (kind === 'escola') { shape([[-60, 50], [-60, -10], [0, -60], [60, -10], [60, 50]], { fill: '#e0603f', lw: 6 }); shape(rect(-16, 10, 32, 40), { fill: '#6a4026', lw: 5 }); }
  if (kind === 'pao') { shape(spline([[-64, 20], [-60, -20], [-20, -44], [30, -44], [64, -16], [64, 20]]), { fill: '#e3a44a', lw: 6 }); for (let i = 0; i < 3; i++) stroke([[-30 + i * 26, -30], [-18 + i * 26, -6]], 4, { line: '#b07024' }); }
  if (kind === 'pedra') shape(spline([[-60, 30], [-50, -20], [0, -50], [50, -26], [62, 30]]), { fill: '#8f8b92', lw: 6 });
  if (kind === 'areia') { shape([[-50, -20], [50, -20], [36, 56], [-36, 56]], { fill: '#e8413a', lw: 6 }); shape(ell(0, -22, 52, 16, 20), { fill: '#f0d68a', lw: 5 }); stroke(arc(0, -26, 50, 40, Math.PI, TAU, 14), 4); }
  if (xk > 0) { const q = clamp(xk, 0, 1); stroke([[-80, -80], [lerp(-80, 80, q), lerp(-80, 80, q)]], 16, { line: '#d1263a' }); if (q > .5) { const q2 = (q - .5) * 2; stroke([[80, -80], [lerp(80, -80, q2), lerp(-80, 80, q2)]], 16, { line: '#d1263a' }); } }
  pop();
}
export function moldura(x, y, w, h, drop, label) {   // "enquadrado": moldura cai em volta
  push(); translate(x, y - (1 - drop) * 900);
  const t = 34;
  shape(rect(-w / 2 - t, -h - t, w + 2 * t, t), { fill: '#d4a640', lw: 6 }); shape(rect(-w / 2 - t, 0, w + 2 * t, t), { fill: '#d4a640', lw: 6 });
  shape(rect(-w / 2 - t, -h, t, h), { fill: '#c4962f', lw: 6 }); shape(rect(w / 2, -h, t, h), { fill: '#c4962f', lw: 6 });
  shape(rr(-170, -h + 14, 340, 76, 10), { fill: '#1f1c24', lw: 6 }); text(label, 0, -h + 52, { font: '400 40px Bungee', fill: '#f0c43c' });
  pop();
}
