// props.js — cenários e objetos do filme Away
import { clamp, lerp, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, bands } from './toon.js';
import { PAL, hand } from './cast.js';

export const GLOW = ['#38e1ff', '#9ff3ff', '#0fa8d6'];   // só o portal usa essa cor
const star = (x, y, r, col = '#fff7c2') => shape([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * TAU - Math.PI / 2, k = i % 2 ? r * .35 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), { fill: col, lw: 4 });

// ——— mundos ———
export function tribunal(t) {
  bands(['#b9d2c0', '#a7c3b1', '#98b8a3'], -400, 760);
  // janelas com espaço sideral (intergaláctico)
  for (const x of [380, 1540]) {
    shape(rr(x - 130, 140, 260, 300, 120), { fill: '#2a1f4a', lw: 7, shade: () => { for (let i = 0; i < 9; i++) dot(x - 100 + (i * 53) % 200, 190 + (i * 71) % 220, 3, '#fff'); shape(ell(x + 50, 240, 34, 34, 24), { fill: '#f0b35a', lw: 5 }); stroke(arc(x + 50, 240, 62, 14, Math.PI * .1, Math.PI * 1.9, 20), 4, { line: '#e0d3ff' }); } });
    stroke([[x, 140], [x, 440]], 6); stroke([[x - 130, 290], [x + 130, 290]], 6);
  }
  // painel de madeira + bancada do juiz
  shape(rect(-600, 560, 3200, 200), { fill: '#a0673f', lw: 7, shade: () => { for (let i = 0; i < 20; i++) stroke([[-600 + i * 170, 560], [-600 + i * 170, 760]], 4, { line: '#7d4c2c' }); } });
  shape(rr(760, 420, 400, 180, 10), { fill: '#8c5532', lw: 7, shade: () => fillOnly(rect(1060, 400, 120, 220), '#6e3f22', { boil: .3 }) });
  shape(ell(960, 360, 46, 46, 24), { fill: '#f0d36c', lw: 6, shade: () => { stroke([[930, 360], [990, 360]], 4); stroke([[960, 330], [960, 390]], 4); } });
  text('JUSTIÇA GALÁCTICA', 960, 515, { font: '800 30px "Baloo 2"', fill: '#f3e0b5' });
  bands(['#7c6a52', '#6f5e48'], 760, 1400);
  for (let i = 0; i < 12; i++) stroke([[-600 + i * 260, 760], [-900 + i * 300, 1400]], 3, { line: '#5c4c39' });
}
export function palco(t) {
  bands(['#2a1248', '#3a1a5e', '#4a2270'], -400, 800);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x0 = 960 + sx * (980 - i * 80);
    shape(spline([[x0, -300], [x0 + sx * -90, 100], [x0 + sx * -40, 500], [x0 + sx * -110, 900], [x0 + sx * 120, 900], [x0 + sx * 120, -300]]), { fill: i % 2 ? '#b3122f' : '#cf1f3d', lw: 7 });
  }
  shape(rect(-600, -340, 3200, 110), { fill: '#cf1f3d', lw: 7, shade: () => { for (let i = 0; i < 30; i++) fillOnly(ell(-600 + i * 110, -230, 55, 30, 14), '#a20f2a', { boil: .3 }); } });
  // luzes de palco
  for (const [x, c] of [[600, '#ffe27a'], [1320, '#ffb3e6']]) shape([[x - 40, -230], [x + 40, -230], [x + 260, 980], [x - 260, 980]], { fill: c, alpha: .18, line: null });
  bands(['#d9a441', '#c48f30'], 800, 1400);
  for (let i = 0; i < 16; i++) stroke([[-600 + i * 200, 800], [-600 + i * 200, 1400]], 3, { line: '#9e7224' });
  text('PRÓXIMO SHOW', 960, -170, { font: '400 60px Bungee', fill: '#ffe27a', outlineW: 10 });
}
export function trono(t) {
  bands(['#5d2a7a', '#6e3590', '#8041a6'], -400, 780);
  for (let i = 0; i < 6; i++) star(200 + i * 300, 120 + (i % 2) * 90, 18 + (i % 3) * 6);
  shape(rect(760, 780, 400, 700), { fill: '#c41e3a', lw: 7 });
  bands(['#d4b04a', '#c09a38'], 780, 1400, -600, 760); bands(['#d4b04a', '#c09a38'], 780, 1400, 1160, 2600);
  shape(rect(760, 780, 400, 700), { fill: '#c41e3a', lw: 7 });
  // trono
  shape(spline([[780, 860], [770, 420], [820, 260], [960, 200], [1100, 260], [1150, 420], [1140, 860]]), { fill: '#e3b23c', lw: 8, shade: () => fillOnly(ell(1080, 520, 70, 360, 20), '#c18f22', { boil: .3 }) });
  shape(rr(820, 300, 280, 520, 40), { fill: '#7a1c3a', lw: 7 });
  for (const x of [800, 1120]) shape(ell(x, 230, 26, 26, 18), { fill: '#e3b23c', lw: 6 });
}
export function sala(t) {         // sala cinza "obrigado a ouvir"
  bands(['#8f9198', '#82848c', '#76787f'], -400, 780);
  shape(rr(1300, 160, 220, 300, 8), { fill: '#e8e3d3', lw: 6, shade: () => { text('DEZ', 1410, 230, { font: '400 50px Bungee', fill: '#c41e3a' }); text('31', 1410, 340, { font: '400 120px Bungee', fill: INK }); } });
  bands(['#5f6168', '#55575e'], 780, 1400);
}
export function pagode(t) {       // mundo bege suspeitamente calmo
  bands(['#f4e6c8', '#f1e3c6', '#ead8b4'], -400, 760);
  shape(ell(1550, 200, 90, 90, 30), { fill: '#f7cf6d', lw: 6 });
  for (let i = 0; i < 6; i++) shape(rect(140 + i * 300, 60 + (i % 2) * 20, 240, 60), { fill: ['#e7b75a', '#d98f5c', '#c9a46b'][i % 3], lw: 5, alpha: .9 });   // bandeirinhas
  bands(['#c9a77a', '#b8946a'], 760, 1400);
  text('PAGODE', 400, 330, { font: '400 90px Bungee', fill: '#b8735a', outlineW: 8, rot: -.04 });
}

// ——— portal ———
export function portal(x, y, k, t, r = 190) {
  if (k <= 0) return;
  push(); translate(x, y); scale(k * .78, k);
  const rim = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, rr_ = r * (1 + .06 * Math.sin(a * 7 + t * 5)); rim.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); }
  shape(rim, { fill: GLOW[2], lw: 8, shade: () => {
    for (let j = 0; j < 5; j++) { const a0 = t * 4 + j / 5 * TAU, pts = []; for (let i = 0; i < 18; i++) { const u = i / 17, a = a0 + u * 3.2, d = r * (1 - u); pts.push([Math.cos(a) * d, Math.sin(a) * d]); } stroke(pts, 16, { line: j % 2 ? GLOW[0] : GLOW[1] }); }
    fillOnly(ell(0, 0, r * .22, r * .22, 20), '#e9fdff', { boil: .4 });
  } });
  for (let i = 0; i < 6; i++) { const a = t * 2 + i; dot(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.2, 5, GLOW[1]); }
  pop();
}

// ——— personagens secundários ———
export function santa(x, y, s, t, { sq = 1, rot = 0 } = {}) {
  push(); translate(x, y); rotate(rot); scale(s, s * sq);
  for (const sx of [-1, 1]) shape(rr(sx * 40 - 24, -70, 48, 70, 10), { fill: '#1d1a22', lw: 6 });
  shape(ell(0, -160, 120, 110, 30), { fill: '#d42a2a', lw: 7, shade: () => fillOnly(ell(70, -150, 50, 110, 20), '#a31b1b', { boil: .3 }) });
  shape(rect(-118, -150, 236, 34), { fill: '#1d1a22', lw: 6 }); shape(rr(-24, -156, 48, 46, 6), { fill: '#e3b23c', lw: 5 });
  shape(ell(0, -300, 70, 64, 24), { fill: '#f2c9a0', lw: 7 });
  shape(spline([[-74, -300], [-60, -230], [0, -190], [60, -230], [74, -300], [40, -270], [0, -262], [-40, -270]]), { fill: '#ffffff', lw: 6 });
  for (const sx of [-1, 1]) stroke(arc(sx * 24, -312, 12, 10, Math.PI * 1.1, Math.PI * 1.9, 8), 5);
  shape(ell(0, -290, 16, 13, 12), { fill: '#e88a7a', lw: 5 });
  shape(spline([[-70, -340], [70, -340], [40, -400], [110, -380], [-20, -420]]), { fill: '#d42a2a', lw: 6 });
  shape(rr(-78, -356, 156, 30, 14), { fill: '#fff', lw: 6 }); shape(ell(112, -378, 20, 20, 14), { fill: '#fff', lw: 5 });
  pop();
}
// pintinho gordo e marrom (com a peruca do Rei e uma rosa)
export function chick(x, y, s, t, { sq = 1, wig = 1, peep = 0, blink = false } = {}) {
  push(); translate(x, y); scale(s, s * sq);
  for (const sx of [-1, 1]) { stroke([[sx * 30, -10], [sx * 34, 0]], 7, { line: '#f29b1e' }); stroke([[sx * 34, 0], [sx * 50, 4]], 6, { line: '#f29b1e' }); stroke([[sx * 34, 0], [sx * 20, 6]], 6, { line: '#f29b1e' }); }
  shape(spline([[0, -10], [110, -40], [140, -150], [90, -250], [0, -280], [-90, -250], [-140, -150], [-110, -40]]), { fill: '#8a5a36', lw: 8, shade: () => { fillOnly(ell(70, -120, 60, 150, 20), '#6c4326', { boil: .3 }); fillOnly(ell(-20, -80, 70, 50, 20), '#a8764c', { boil: .3 }); } });
  // asinhas
  for (const sx of [-1, 1]) shape(spline([[sx * 120, -140], [sx * 170, -120 + Math.sin(t * 20) * 10 * peep], [sx * 150, -80], [sx * 115, -90]]), { fill: '#7a4c2c', lw: 6 });
  for (const sx of [-1, 1]) blink ? stroke([[sx * 40 - 18, -190], [sx * 40 + 18, -190]], 6) : shape(ell(sx * 40, -190, 20, 24, 18), { fill: '#fff', lw: 6, shade: () => dot(sx * 40, -186, 7) });
  shape([[-22, -160], [22, -160], [0, -160 + 30 + peep * 14]], { fill: '#f29b1e', lw: 6 });
  if (peep > .3) shape([[-18, -158], [18, -158], [0, -176]], { fill: '#f29b1e', lw: 5 });
  for (const sx of [-1, 1]) shape(ell(sx * 70, -150, 18, 11, 14), { fill: '#c46a4e', lw: 0, line: null, alpha: .7 });
  if (wig) {   // peruca de cachos do Rei
    const cur = []; for (let i = 0; i < 24; i++) { const a = -Math.PI * 1.1 + i / 23 * Math.PI * 1.2, r = 110 + (i % 2 ? 16 : 0); cur.push([Math.cos(a) * r * 1.02, -200 + Math.sin(a) * r * .8]); }
    cur.push([100, -170], [70, -230], [-70, -230], [-100, -170]);
    shape(spline(cur), { fill: PAL.hair, lw: 7, shade: () => stroke(spline([[-50, -280], [-10, -262], [30, -284]], false), 3.5, { line: PAL.grey }) });
  }
  pop();
}
export function crown(x, y, s, rot = 0) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape([[-60, 0], [60, 0], [70, -70], [35, -35], [0, -85], [-35, -35], [-70, -70]], { fill: '#f0c43c', lw: 7, shade: () => fillOnly(rect(20, -90, 60, 100), '#cf9e1e', { boil: .3 }) });
  for (const [cx, c] of [[-30, '#c41e3a'], [0, '#2f7ad1'], [30, '#3f9b4a']]) shape(ell(cx, -16, 9, 9, 10), { fill: c, lw: 4 });
  pop();
}
export function banana(x, y, s = 1, rot = 0) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(spline([[-50, 0], [-10, -16], [40, -10], [60, 4], [20, 4], [0, 14], [-30, 10]]), { fill: '#f6d743', lw: 6 });
  for (const sx of [-1, 1]) shape(spline([[0, 0], [sx * 60, 18], [sx * 70, 34], [sx * 30, 22]]), { fill: '#f0c829', lw: 5 });
  pop();
}
export function whirl(x, y, s, t) {   // redemoinho do saci
  push(); translate(x, y); scale(s);
  for (let i = 0; i < 5; i++) { const w = 30 + i * 22, yy = -i * 34, ph = t * 12 + i; stroke(arc(Math.sin(ph) * 8, yy, w, 10, 0, TAU * .9, 20), 5, { line: '#c9b48a', alpha: .8 }); }
  pop();
}
export function emilia(x, y, s, t, { wave = 0 } = {}) {
  push(); translate(x, y); scale(s);
  for (const sx of [-1, 1]) shape(noodle([sx * 18, -90], [sx * 22, -10], 0, 16, 14), { fill: '#f1c7a5', lw: 5 });
  shape([[-60, -80], [60, -80], [30, -200], [-30, -200]], { fill: '#f2a23a', lw: 6, shade: () => { for (let i = 0; i < 4; i++) fillOnly(rect(-22 + i * 12, -160 + i * 22, 24, 18), ['#5bb0e8', '#e85b8f', '#7ccf63', '#f5e04a'][i], { boil: .3 }); } });
  shape(noodle([-30, -190], [-70, -150 - wave * 60], -8, 14, 12), { fill: '#f1c7a5', lw: 5 });
  shape(noodle([30, -190], [70, -140], 8, 14, 12), { fill: '#f1c7a5', lw: 5 });
  shape(ell(0, -250, 58, 56, 24), { fill: '#f1c7a5', lw: 6 });
  for (const sx of [-1, 1]) { stroke(arc(sx * 20, -255, 6, 6, 0, TAU, 8), 6); shape(ell(sx * 36, -232, 10, 7, 10), { fill: '#e8738a', line: null }); stroke([[sx * 46, -266], [sx * 30, -262]], 3); }   // olhos de botão + costura
  stroke(quad([-16, -222], [0, -210], [16, -222]), 5);
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) shape(noodle([sx * 40, -290 + k * 10], [sx * (90 + k * 10), -230 + k * 20 + Math.sin(t * 6 + k) * 6], sx * 10, 16, 10), { fill: '#2a1a14', lw: 5 });
  shape(spline([[-60, -270], [-40, -310], [0, -318], [40, -310], [60, -270], [0, -292]]), { fill: '#2a1a14', lw: 6 });
  shape(ell(40, -306, 16, 12, 12), { fill: '#e8415e', lw: 5 });
  pop();
}
export function cuca(x, y, s, t) {
  push(); translate(x, y); scale(s);
  shape(spline([[-80, 0], [-90, -160], [-50, -240], [50, -240], [90, -160], [80, 0]]), { fill: '#6b3d8f', lw: 7, shade: () => fillOnly(ell(60, -120, 40, 140, 16), '#4f2a6c', { boil: .3 }) });
  // cabeça de jacaré
  shape(spline([[-60, -230], [60, -240], [180, -270], [200, -300], [60, -330], [-50, -320], [-70, -280]]), { fill: '#5fae4a', lw: 7, shade: () => { for (let i = 0; i < 5; i++) dot(30 + i * 30, -300, 6, '#4a8a39'); } });
  for (let i = 0; i < 7; i++) shape([[60 + i * 18, -262], [72 + i * 18, -262], [66 + i * 18, -248]], { fill: '#fff', lw: 3 });
  for (const ex of [-10, 40]) shape(ell(ex, -340, 18, 20, 14), { fill: '#fff', lw: 6, shade: () => dot(ex + 4, -338, 6) });
  // cabelo loiro
  shape(spline([[-80, -320], [-40, -380], [40, -376], [80, -330], [70, -260], [30, -330], [-30, -330], [-70, -250]]), { fill: '#f3d04a', lw: 6 });
  stroke(spline([[-60, -260], [-110, -200 + Math.sin(t * 5) * 8], [-120, -150]], false), 10, { line: '#f3d04a' });
  pop();
}
export function visconde(x, y, s, t) {
  push(); translate(x, y); scale(s);
  shape(spline([[-34, 0], [-46, -120], [-36, -230], [0, -260], [36, -230], [46, -120], [34, 0]]), { fill: '#f2cf55', lw: 7, shade: () => { for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) fillOnly(ell(-30 + c * 20, -30 - r * 24, 9, 10, 8), '#ddb23a', { boil: .3 }); } });
  for (const sx of [-1, 1]) shape(spline([[sx * 30, -40], [sx * 80, -120], [sx * 56, -200], [sx * 40, -120]]), { fill: '#9ac36b', lw: 5 });
  shape(rect(-34, -340, 68, 90), { fill: '#24202e', lw: 6 }); shape(rect(-56, -260, 112, 16), { fill: '#24202e', lw: 6 });
  for (const ex of [-14, 16]) shape(ell(ex, -200, 13, 15, 12), { fill: '#fff', lw: 5, shade: () => dot(ex, -198, 5) });
  stroke(arc(16, -200, 20, 20, 0, TAU, 16), 4, { line: '#c9a23c' });   // monóculo
  stroke(quad([-14, -160], [0, -150], [14, -160]), 5);
  pop();
}
// Tia Anastácia: cozinheira de lenço e avental, com panela fumegante
export function anastacia(x, y, s, t, { throwK = 0 } = {}) {
  push(); translate(x, y); scale(s);
  shape(spline([[-90, 0], [-100, -160], [-70, -260], [70, -260], [100, -160], [90, 0]]), { fill: '#f08a3c', lw: 7, shade: () => { for (let i = 0; i < 8; i++) dot(-70 + (i * 37) % 140, -40 - (i * 53) % 200, 8, '#ffd36b'); } });
  shape(rr(-60, -220, 120, 210, 20), { fill: '#fbf6ea', lw: 6 });
  shape(ell(0, -320, 62, 64, 24), { fill: '#6a4029', lw: 7 });
  for (const sx of [-1, 1]) { stroke(arc(sx * 22, -326, 12, 10, Math.PI * 1.1, Math.PI * 1.9, 8), 5); shape(ell(sx * 38, -300, 12, 8, 10), { fill: '#8a4e34', line: null }); }
  stroke(quad([-22, -292], [0, -272], [22, -292]), 5);
  shape(spline([[-70, -330], [-60, -390], [0, -404], [60, -390], [70, -330], [0, -352]]), { fill: '#e8415e', lw: 6, shade: () => { for (let i = 0; i < 6; i++) dot(-50 + i * 20, -370, 6, '#fff'); } });
  shape(spline([[56, -380], [100, -400], [92, -360]]), { fill: '#e8415e', lw: 5 });
  // panela
  const px = 120, py = -160 - throwK * 40;
  shape(rr(px - 70, py - 50, 140, 80, 18), { fill: '#9aa3ae', lw: 7 }); stroke([[px - 90, py - 40], [px + 90, py - 40]], 8);
  for (let k = 0; k < 3; k++) { const ph = (t * 1.3 + k * .33) % 1; stroke(spline([[px - 40 + k * 40, py - 60 - ph * 60], [px - 30 + k * 40, py - 90 - ph * 60], [px - 44 + k * 40, py - 120 - ph * 60]], false), 5, { line: `rgba(255,255,255,${.8 * (1 - ph)})` }); }
  hand(px - 80, py - 20, Math.PI, { col: '#6a4029', pose: 'fist' }); hand(px + 80, py - 20, 0, { col: '#6a4029', pose: 'fist' });
  pop();
}
export function bolinho(x, y, s = 1) { shape(ell(x, y, 22 * s, 18 * s, 14), { fill: '#d98f3a', lw: 5, shade: () => dot(x - 6 * s, y - 5 * s, 4 * s, '#f2c26b') }); }

// ——— objetos ———
export function vinyl(x, y, s, t, spin = 1) {
  push(); translate(x, y); scale(s); rotate(t * spin * 4);
  shape(ell(0, 0, 100, 100, 40), { fill: '#1d1a22', lw: 6, shade: () => { for (const r of [80, 64, 50]) stroke(arc(0, 0, r, r, .3, 2.4, 14), 2.5, { line: '#4a4458' }); } });
  shape(ell(0, 0, 34, 34, 20), { fill: '#c41e3a', lw: 5 }); dot(0, 0, 5, '#fff');
  pop();
}
export function book(x, y, s, rot = 0) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-150, -110, 300, 220, 10), { fill: '#7a2c2c', lw: 8, shade: () => fillOnly(rect(-160, 70, 330, 60), '#f1e7cf', { boil: .3 }) });
  for (let i = 0; i < 4; i++) stroke([[-140, 82 + i * 9], [150, 82 + i * 9]], 2.5);
  text('HISTÓRIA', 0, -20, { font: '400 46px Bungee', fill: '#f0c43c' });
  text('vol. 1 de 999', 0, 30, { font: '800 22px "Baloo 2"', fill: '#f1e7cf' });
  pop();
}
export function radio(x, y, s, t, { blast = 0, crownOn = 1 } = {}) {
  push(); translate(x, y); const b = 1 + blast * .06 * Math.sin(t * 40); scale(s * b, s / b);
  shape(rr(-150, -170, 300, 170, 22), { fill: '#d4793a', lw: 8, shade: () => fillOnly(rect(60, -180, 100, 190), '#b05e26', { boil: .3 }) });
  shape(ell(-60, -86, 54, 54, 24), { fill: '#3b3340', lw: 6, shade: () => { for (const r of [36, 20]) stroke(arc(-60, -86, r, r, 0, TAU, 18), 3, { line: '#5b5266' }); } });
  shape(rr(20, -130, 100, 40, 6), { fill: '#f3e9c8', lw: 5 }); stroke([[40, -130], [40, -90]], 3, { line: '#c41e3a' });
  for (const k of [0, 1]) shape(ell(40 + k * 50, -50, 14, 14, 12), { fill: '#3b3340', lw: 5 });
  stroke([[100, -170], [150, -260]], 5);
  if (crownOn) crown(-10, -172, .9, -.1);
  pop();
}
export function notes(x, y, t, n = 5, col = '#ff7ab8', spread = 220) {
  for (let i = 0; i < n; i++) {
    const ph = (t * .8 + i / n) % 1, nx = x + Math.sin(i * 2.3 + t) * 30 + ph * spread * (i % 2 ? 1 : -1) * .6, ny = y - ph * 260;
    push(); translate(nx, ny); rotate(Math.sin(t * 3 + i) * .3);
    if (i % 3 === 2) shape(spline([[0, 12], [-20, -6], [-12, -20], [0, -10], [12, -20], [20, -6]]), { fill: '#ff4f8a', lw: 5, alpha: 1 - ph * .5 });
    else { shape(ell(0, 0, 14, 10, 12), { fill: col, lw: 5, alpha: 1 - ph * .5 }); stroke([[12, 0], [12, -46], [30, -36]], 5); }
    pop();
  }
}
export function cueca(x, y, s, t, ph = 0) {
  push(); translate(x, y); rotate(Math.sin(t * 2 + ph) * .06); scale(s);
  shape([[-70, 0], [70, 0], [66, 50], [20, 90], [0, 60], [-20, 90], [-66, 50]], { fill: ['#f7f3ea', '#6fb7e8', '#f28fb6'][Math.round(ph) % 3], lw: 6, shade: () => fillOnly(rect(-80, -4, 160, 18), '#e3dccb', { boil: .3 }) });
  for (let i = 0; i < 3; i++) { const d = ((t * .6 + i * .37 + ph) % 1); shape(spline([[-40 + i * 40 - 9, 70], [-40 + i * 40 + 9, 70], [-40 + i * 40, 90 + d * 60]]), { fill: '#e6a91e', lw: 4 }); }   // mel escorrendo
  shape(rect(-30, -20, 14, 26), { fill: '#d9b98a', lw: 4 }); shape(rect(16, -20, 14, 26), { fill: '#d9b98a', lw: 4 });
  pop();
}
export function gavel(x, y, s, rot) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-12, -10, 24, 220, 10), { fill: '#8c5532', lw: 6 });
  shape(rr(-80, -60, 160, 70, 18), { fill: '#a0673f', lw: 7, shade: () => { fillOnly(rect(-60, -70, 20, 90), '#e3b23c', { boil: .3 }); fillOnly(rect(40, -70, 20, 90), '#e3b23c', { boil: .3 }); } });
  pop();
}
export function stamp(x, y, s, rot, txt = 'BANIDO') {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-230, -70, 460, 140, 16), { fill: 'rgba(255,255,255,0)', lw: 12, line: '#d1263a' });
  text(txt, 0, 6, { font: '400 92px Bungee', fill: '#d1263a' });
  pop();
}
export function meter(x, y, s, k, t) {
  push(); translate(x, y); scale(s);
  shape(rr(-170, -140, 340, 200, 20), { fill: '#f3e9c8', lw: 7 });
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); stroke([[Math.cos(a) * 110, Math.sin(a) * 110 + 20], [Math.cos(a) * 130, Math.sin(a) * 130 + 20]], 4, { line: i > 7 ? '#d1263a' : INK }); }
  const a = Math.PI * (1 + clamp(k, 0, 1.08)) + (k > .95 ? Math.sin(t * 50) * .05 : 0);
  stroke([[0, 20], [Math.cos(a) * 120, Math.sin(a) * 120 + 20]], 8, { line: '#d1263a' }); dot(0, 20, 12);
  text('CHATÔMETRO', 0, -110, { font: '400 32px Bungee', fill: INK });
  text(Math.round(k * 100) + '%', 0, 46, { font: '800 30px "Baloo 2"', fill: '#d1263a' });
  pop();
}
export function chair(x, y, s) {   // cadeira com cordas
  push(); translate(x, y); scale(s);
  shape(rr(-110, -420, 220, 300, 14), { fill: '#6b4a32', lw: 7 });
  shape(rr(-130, -140, 260, 40, 10), { fill: '#7d5839', lw: 7 });
  for (const sx of [-1, 1]) shape(rect(sx * 100 - 12, -100, 24, 100), { fill: '#6b4a32', lw: 6 });
  pop();
}
export function ropes(x, y, s) { push(); translate(x, y); scale(s); for (const yy of [-260, -200]) shape(rr(-120, yy, 240, 22, 10), { fill: '#d9b86a', lw: 5, shade: () => { for (let i = 0; i < 12; i++) stroke([[-120 + i * 22, yy], [-110 + i * 22, yy + 22]], 2.5, { line: '#a88a42' }); } }); pop(); }
export function headphones(x, y, s, t) {
  push(); translate(x, y); scale(s);
  stroke(arc(0, 0, 140, 150, Math.PI * 1.05, Math.PI * 1.95, 24), 18, { line: INK }); stroke(arc(0, 0, 140, 150, Math.PI * 1.05, Math.PI * 1.95, 24), 9, { line: '#e8415e' });
  for (const sx of [-1, 1]) shape(rr(sx * 140 - 36, -40, 72, 110, 26), { fill: '#e8415e', lw: 7 });
  pop();
}
export function pagodeSet(x, y, s, t) {
  push(); translate(x, y); scale(s);
  shape(rect(-170, -170, 340, 26), { fill: '#e8e3d3', lw: 6 }); for (const sx of [-1, 1]) stroke([[sx * 150, -144], [sx * 160, 0]], 8);    // mesa de plástico
  shape(ell(-80, -200, 60, 22, 20), { fill: '#e3b23c', lw: 6, shade: () => { for (let i = 0; i < 8; i++) dot(-80 + Math.cos(i) * 48, -200 + Math.sin(i) * 16, 5, '#c0c4cc'); } });   // pandeiro
  shape(rr(40, -300, 56, 130, 10), { fill: '#f2b632', lw: 6, shade: () => fillOnly(rect(30, -306, 80, 30), '#ffffff', { boil: .4 }) });   // copo
  pop();
}
// cavaquinho (na mão do Lincu)
export function cavaco(x, y, s, rot) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-10, -220, 26, 170, 6), { fill: '#6b4a32', lw: 6 });
  shape(spline([[0, -60], [60, -40], [70, 30], [0, 70], [-70, 30], [-60, -40]]), { fill: '#d08a3c', lw: 7, shade: () => shape(ell(0, 0, 18, 18, 14), { fill: INK, line: null }) });
  pop();
}
export function photoFrame(x, y, s, rot, drawIn) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-200, -250, 400, 500, 12), { fill: '#d4b06a', lw: 8 });
  shape(rr(-160, -210, 320, 420, 6), { fill: '#d8c49c', lw: 6, shade: drawIn });
  // teias e poeira
  stroke([[-200, -250], [-90, -250]], 2, { line: '#fff' });
  for (const [cx, cy, sx, sy] of [[-200, -250, 1, 1], [200, 250, -1, -1]]) { for (let i = 1; i < 4; i++) stroke(arc(cx, cy, i * 34, i * 34, sx > 0 ? 0 : Math.PI, sx > 0 ? Math.PI / 2 : Math.PI * 1.5, 10), 2, { line: '#f7f7f7' }); for (let a = 0; a < 3; a++) { const an = (sx > 0 ? 0 : Math.PI) + a * Math.PI / 4; stroke([[cx, cy], [cx + Math.cos(an) * 110, cy + Math.sin(an) * 110]], 2, { line: '#f7f7f7' }); } }
  pop();
}
export function stone(x, y, r = 22, rot = 0) { push(); translate(x, y); rotate(rot); shape(spline([[-r, 0], [-r * .6, -r * .8], [r * .4, -r], [r, -r * .2], [r * .7, r * .7], [-r * .5, r * .8]]), { fill: '#8f8b92', lw: 5, shade: () => fillOnly(ell(r * .4, r * .3, r * .5, r * .5, 10), '#6f6b74', { boil: .3 }) }); pop(); }
export function shards(x, y, k, seed = 0) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + seed, d = k * 180; push(); translate(x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 160); rotate(k * 6 + i); shape([[-26, 0], [20, -16], [10, 20]], { fill: '#1d1a22', lw: 4 }); pop(); } }
export function velvet(x, y, s, t) {   // balão de veludo roxo
  push(); translate(x, y); scale(s);
  shape(spline([[-200, -60], [-150, -140], [0, -160], [160, -130], [210, -40], [140, 40], [-20, 50], [-60, 110], [-90, 40], [-180, 20]]), { fill: '#6b2a8f', lw: 8, shade: () => { for (let i = 0; i < 7; i++) fillOnly(ell(-160 + i * 55, -60 + Math.sin(i + t * 2) * 10, 24, 70, 14), '#5a1f7a', { boil: .3 }); fillOnly(ell(-60, -110, 90, 18, 16), '#9a54c4', { boil: .3 }); } });
  text('♪ veludo ♪', 0, -40, { font: '800 52px "Baloo 2"', fill: '#f0d6ff' });
  pop();
}
export function puff(x, y, k) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = 40 + k * 110; shape(ell(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, 50 * (1 - k * .6), 40 * (1 - k * .6), 14), { fill: '#f4f1ea', lw: 5, alpha: 1 - k }); } }
export function podium(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  shape([[-170, -210], [170, -210], [140, 0], [-140, 0]], { fill: '#8c5532', lw: 8, shade: () => fillOnly(rect(60, -220, 120, 230), '#6e3f22', { boil: .3 }) });
  shape(rr(-190, -240, 380, 40, 10), { fill: '#a0673f', lw: 7 });
  shape(ell(0, -110, 44, 44, 24), { fill: '#f0d36c', lw: 6 });
  text('AWAY', 0, -106, { font: '400 26px Bungee', fill: '#6e3f22' });
  pop();
}
export { star };
