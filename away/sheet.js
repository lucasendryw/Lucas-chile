// sheet.js — folhas de modelo: t∈[0,1) Lincu, t∈[1,2) Rei
import * as T from './toon.js';
import { lincu, lincuHead, rei, reiHead, EXPR, EXPR_PT, EXPR_REI } from './cast.js';
const { W, H, INK, push, pop, translate, scale, text, stroke, screenRect } = T;
T.init(document.getElementById('c'));
const BG = '#e8e2d2', RULE = '#c9c0ab';

function frameBase(t, title) {
  T.frame(t); screenRect(BG);
  for (const y of [140, 400, 660, 920]) stroke([[30, y], [W - 30, y]], 2, { line: RULE, boil: .3 });
  text(title, W / 2, 50, { font: '400 46px Bungee', fill: '#2a2233' });
}
function cell(x, y, label, draw, s = .62) {
  push(); translate(x, y); scale(s); draw(); pop();
  text(label, x, y + 118, { font: '800 26px "Baloo 2"', fill: '#3a2f45' });
}
function lincuSheet(t) {
  frameBase(t, 'LINCU “AWAY” · FOLHA DE MODELO');
  lincu({ x: 210, y: 1030, s: .95, t, e: EXPR.neutro });
  lincu({ x: 540, y: 1030, s: .95, t, e: EXPR.desconfiado, turn: .55, armR: { h: [150, -330], pose: 'point', ang: -.3, bend: -30 } });
  text('FRENTE', 210, 96, { font: '800 28px "Baloo 2"', fill: '#3a2f45' });
  text('3/4 · APONTANDO', 540, 96, { font: '800 28px "Baloo 2"', fill: '#3a2f45' });
  const keys = Object.keys(EXPR), cols = 4, x0 = 900, dx = 260, y0 = 210, dy = 240;
  keys.forEach((k, i) => cell(x0 + (i % cols) * dx, y0 + Math.floor(i / cols) * dy, EXPR_PT[k], () => lincuHead({ e: EXPR[k], t: t + i * .37, turn: (i % 3 - 1) * .15 }), .58));
}
function reiSheet(t) {
  frameBase(t, 'O REI · FOLHA DE MODELO');
  rei({ x: 230, y: 1030, s: .95, t, e: EXPR_REI.neutro, armR: { h: [70, -230], rose: true, pose: 'fist', ang: 1.2, bend: 30 } });
  rei({ x: 600, y: 1030, s: .95, t, e: EXPR_REI.cantando, turn: .5, armR: { h: [190, -300], mic: true, pose: 'fist', ang: 1.4, bend: -30 }, armL: { h: [-150, -280], pose: 'palm', ang: Math.PI * .9 } });
  const keys = Object.keys(EXPR_REI);
  keys.forEach((k, i) => cell(1000 + (i % 3) * 300, 270 + Math.floor(i / 3) * 320, k.toUpperCase(), () => reiHead({ e: EXPR_REI[k], t: t + i * .3 }), .72));
}
window.render = t => (t < 1 ? lincuSheet(t) : reiSheet(t));
window.DUR = 2;
document.fonts.load('800 20px "Baloo 2"').then(() => document.fonts.load('20px Bungee')).then(() => { window.READY = true; });
