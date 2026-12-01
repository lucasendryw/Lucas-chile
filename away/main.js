// main.js — "Away": cada frase da narração vira imagem na tela
import { clamp, lerp, TAU } from '/core/lib.js';
import * as T from './toon.js';
import { lincu, rei, zeca, loadZeca, EXPR, EXPR_REI, mixExpr, hand, PAL } from './cast.js';
import * as P from './props.js';
const { push, pop, translate, scale, rotate, stroke, shape, ell, rr, dot } = T;
const text = (s, x, y, o = {}) => T.text(s, x, y, REELS && o.font ? { ...o, font: o.font.replace(/(\d+)px/, (_, n) => Math.round(n * .72) + 'px') } : o);
// Reels: a câmera desliza até quem está entrando (cada chave começa uma transição de .45 s)
function pan(keys, t) { let x = keys[0][1]; for (let i = 1; i < keys.length; i++) { const u = clamp((t - keys[i][0]) / .45, 0, 1); x = lerp(x, keys[i][1], u * u * (3 - 2 * u)); } return x; }

const cv = document.getElementById('c');
const REELS = new URLSearchParams(location.search).has('reels');
if (REELS) { cv.width = 1080; cv.height = 1920; }
const VW = cv.width, VH = cv.height, K = VH / 1080;
T.init(cv);
const NARR = 64.85, DUR = 64.85;
let LIP = { o: [], w: [] };

// ——— utilitários de tempo ———
const c01 = x => clamp(x, 0, 1);
const easeOut = x => 1 - Math.pow(1 - c01(x), 3);
const back = x => { x = c01(x); const s = 1.1; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;          // personagens nos "dois" (12 fps)
const land = (t, t0) => { const u = t - t0; return u < 0 || u > .6 ? 1 : 1 - .22 * Math.cos(u * 18) * Math.exp(-u * 7); };   // squash ao pousar
function exprAt(keys, t, set = EXPR) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const cur = set[keys[i][1]]; if (i === 0) return cur;
  const k = c01((t - keys[i][0]) / .12);
  return k >= 1 ? cur : mixExpr(set[keys[i - 1][1]], cur, k);
}
function talk(t) {
  if (t >= NARR) return 0;
  const i = Math.round(twos(t) * 24), o = LIP.o[i] || 0;
  return o < .12 ? 0 : clamp(o * .85, 0, .95);
}
const ARMS = {
  rest: {},
  point: { armR: { h: [175, -330], pose: 'point', ang: -.15, bend: -30 } },
  pointUp: { armR: { h: [110, -480], pose: 'point', ang: -1.45, bend: -24 } },
  fists: { armL: { h: [-140, -430], pose: 'fist', ang: -1.9, bend: 20 }, armR: { h: [140, -430], pose: 'fist', ang: -1.2, bend: -20 } },
  shrug: { armL: { h: [-180, -300], pose: 'open', ang: Math.PI + .5, bend: 10 }, armR: { h: [180, -300], pose: 'open', ang: -.5, bend: -10 } },
  self: { armR: { h: [40, -240], pose: 'point', ang: Math.PI * .95, bend: 50 } },
  wave: { armR: { h: [150, -460], pose: 'open', ang: -1.4, bend: -20 } },
  hips: { armL: { h: [-110, -200], pose: 'fist', ang: Math.PI * .1, bend: 40 }, armR: { h: [110, -200], pose: 'fist', ang: Math.PI * .9, bend: -40 } },
};
function armsAt(keys, t) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++; return ARMS[keys[i][1]]; }

// ——— legendas ———
const SUBS = [
  [0.0, 2.95, 'Tem duas coisas que aparecem no final do ano.'],
  [3.0, 5.4, 'Uma é a porra do Papai Noel.'],
  [5.45, 6.95, 'Adivinha qual é a outra?'],
  [7.0, 10.3, 'É a porra do Roberto Carlos!'],
  [10.35, 14.0, 'Esse cara é o meu pinto gordo e marrom,'],
  [14.05, 15.9, 'ô filho da puta!'],
  [15.95, 19.4, 'Porra, Roberto! Tu é considerado rei, cara,'],
  [19.45, 22.75, 'mas, porra, maluco, tu tá vacilando pra caralho, maluco!'],
  [22.8, 25.25, 'Roberto Carlos é um saci branco, rapá!'],
  [25.3, 27.6, 'Ó, no teu próximo show eu vou levar a Emília,'],
  [27.65, 30.75, 'vou levar a Cuca e o Visconde de Sabugosa, cara!'],
  [30.8, 34.3, 'Vou levar a Tia Anastácia também pra fazer umas comidas pra tu, tá, cara?'],
  [34.35, 37.55, 'Eu gosto de algumas músicas dele, o cara tem história,'],
  [37.6, 39.95, 'mas a gente é obrigado a ficar ouvindo só isso!'],
  [40.0, 42.6, 'Essas musiquinhas de mela-cueca do caralho, ó!'],
  [42.65, 45.85, 'Quem tem que banir essa porra desse cara sou eu, hein!'],
  [45.9, 48.95, 'Acaba essa porra dessa chatice, morô, cara?'],
  [49.0, 52.15, 'Ó, o cara, meu irmão, é o Zeca Pagodinho, cara!'],
  [52.2, 54.45, 'Você já era há muito tempo. Falou, meu irmão?'],
  [54.5, 58.95, 'Onde eu passar, onde eu ver essa porra, essa música, eu vou apedrejar, hein!'],
  [59.0, 61.65, 'Aê, valeu, vozinha de veludo.'],
  [61.7, 64.85, 'Desculpa falar contigo, Betão. E foda-se, falou?'],
];

// ——— câmera ———
function camera(c, t) {
  const sh = c.shake ? c.shake(t) : 0;
  const z = REELS ? 1 + ((c.z ?? 1) - 1) * .5 : (c.z ?? 1), x = (REELS && c.rx != null ? c.rx : c.x) + Math.sin(t * 91) * sh, y = c.y + Math.cos(t * 77) * sh;
  translate(VW / 2, VH / 2); scale(z * K); translate(-x, -y);
}
const shakeAt = (list, amp = 14, d = .35) => t => { let a = 0; for (const s of list) { const u = t - s; if (u >= 0 && u < d) a = Math.max(a, amp * (1 - u / d)); } return Math.floor(t * 24) % 2 ? a : -a; };

// ——— Lincu padrão no púlpito ———
function lincuAt(t, x, y, s, eKeys, aKeys, extra = {}) {
  lincu({ x, y, s, t: twos(t), e: exprAt(eKeys, t), talk: talk(t), ...(aKeys ? armsAt(aKeys, t) : {}), ...extra });
}
const CENTER = 960;

// ——— cenas ———
// cada cena: [t0, t1, tag, cor da tag, cam(t), draw(t, u = tempo local)]
const SHOTS = [
  // 1 · duas coisas no final do ano
  [0, 3.0, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 880, y: 560, z: 1 + t * .02, rx: 800 }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'tedio'], [1.3, 'neutro']], [[0, 'rest'], [.45, 'pointUp']]);
    P.podium(760, 1000, 1.05);
    for (const [i, t0] of [[0, .55], [1, .85]]) { const k = back((t - t0) / .3); if (k > 0) { push(); translate(1240 + i * 300, 380); scale(k); shape(rr(-110, -140, 220, 280, 20), { fill: '#f7f3ea', lw: 7 }); text(i ? '2' : '1', 0, 10, { font: '400 160px Bungee', fill: '#c41e3a' }); pop(); } }
    if (t > 2.15) { const k = back((t - 2.15) / .3); push(); translate(1390, 720); scale(k); rotate(-.06); shape(rr(-150, -60, 300, 120, 14), { fill: '#fff3c4', lw: 6 }); text('FINAL DO ANO', 0, 4, { font: '400 36px Bungee', fill: INK_() }); pop(); }
  }],
  // 2 · Papai Noel sai do portal
  [3.0, 5.45, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1000, y: 560, z: 1, rx: 1300 }), (t, u) => {
    P.tribunal(t);
    P.portal(1440, 560, back((u - .1) / .35) * (u < 2.1 ? 1 : 1 - c01((u - 2.1) / .2)), t);
    const f = c01((u - 1.5) / .45), ny = lerp(560, 980, f * f);
    if (u > 1.5) P.santa(lerp(1440, 1380, f), ny, .95, t, { sq: land(t, 4.95), rot: (1 - f) * -.6 });
    lincuAt(t, 600, 1000, 1.05, [[0, 'tedio'], [1.7, 'desconfiado']], [[0, 'rest'], [1.7, 'point']], { turn: .4 });
    P.podium(600, 1000, 1.05);
    if (u > 2.0) text('HO HO HO', 1380, 520, { font: '400 54px Bungee', fill: '#d42a2a', outlineW: 8, outlineCol: '#fff' });
  }],
  // 3 · adivinhe qual é a outra (close desconfiado)
  [5.45, 7.0, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 760, y: 560, z: 1.9 + (t - 5.45) * .15, rx: 760 }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'desconfiado'], [6.4, 'olharCamera']], [[0, 'rest']], { lean: -.04, headTilt: .08 });
    P.podium(760, 1000, 1.05);
  }],
  // 4 · É a porra do Roberto Carlos!
  [7.0, 8.65, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 760, y: 560, z: 2.3, rx: 760, shake: shakeAt([7.8], 18, .5) }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'raiva']], [[0, 'fists']], { headTilt: Math.sin(t * 30) * .03 });
    P.podium(760, 1000, 1.05);
  }],
  [8.65, 10.35, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1000, y: 560, z: 1, rx: 1350 }), (t, u) => {
    P.tribunal(t);
    P.portal(1440, 520, back(u / .3) * (u < 1.4 ? 1 : 1 - c01((u - 1.4) / .25)), t);
    const f = c01((u - .15) / .4);
    rei({ x: lerp(1440, 1360, f), y: lerp(560, 1010, f * f), s: .95, t: twos(t), e: EXPR_REI.cantando, sq: land(t, 9.2), armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 }, talk: .3 + .3 * Math.abs(Math.sin(t * 9)) });
    if (u > .7) P.notes(1250, 450, t, 4);
    lincuAt(t, 600, 1000, 1.05, [[0, 'choque'], [9.6, 'raiva']], [[0, 'shrug'], [9.6, 'point']], { turn: .4 });
    P.podium(600, 1000, 1.05);
  }],
  // 5 · meu pinto gordo e marrom
  [10.35, 12.65, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1000, y: 560, z: 1, rx: 1350 }), (t) => {
    P.tribunal(t);
    if (t < 12.3) rei({ x: 1360, y: 1010, s: .95, t: twos(t), e: exprAt([[0, 'neutro'], [11.4, 'confuso']], t, EXPR_REI), armR: { h: [80, -230], rose: true, pose: 'fist', ang: 1.2, bend: 30 } });
    else P.chick(1360, 1010, .95 * back((t - 12.3) / .3), t, { peep: .5 });
    P.puff(1360, 760, (t - 12.2) / .5);
    lincuAt(t, 600, 1000, 1.05, [[0, 'desconfiado'], [12.1, 'orgulho']], [[0, 'point']], { turn: .4 });
    P.podium(600, 1000, 1.05);
  }],
  [12.65, 14.05, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1360, y: 820, z: 2.1 + (t - 12.65) * .2, rx: 1360 }), (t) => {
    P.tribunal(t);
    const hop = Math.abs(Math.sin((t - 12.65) * 7)) * 40;
    P.chick(1360, 1010 - hop, .95, t, { peep: Math.abs(Math.sin(t * 14)), sq: hop < 6 ? .85 : 1.05, blink: Math.floor(t * 12) % 17 === 0 });
    if (t > 12.75) { push(); translate(1170, 640); rotate(-.15); text('GORDO', 0, 0, { font: '400 58px Bungee', fill: '#f29b1e', outlineW: 9 }); pop(); }
    if (t > 13.3) { push(); translate(1560, 620); rotate(.12); text('E MARROM', 0, 0, { font: '400 50px Bungee', fill: '#8a5a36', outlineW: 9, outlineCol: '#fff' }); pop(); }
  }],
  // 6 · ô filho da puta
  [14.05, 15.95, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 760, y: 560, z: 2.2, rx: 760, shake: shakeAt([14.4, 14.9], 16, .4) }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'raiva'], [14.9, 'objecao'], [15.5, 'raiva']], [[0, 'fists']]);
    P.podium(760, 1000, 1.05);
  }],
  // 7 · tu é considerado rei
  [15.95, 19.45, 'PALÁCIO DO REI', '#ffe27a', t => ({ x: 960, y: 560, z: 1 + (t - 15.95) * .04, rx: 960 }), (t) => {
    P.trono(t);
    const cy = t < 18.3 ? 400 : lerp(400, 0, easeOut((t - 18.3) / .4));
    rei({ x: 960, y: 1000, s: 1, t: twos(t), e: exprAt([[0, 'neutro'], [18.4, 'sorrisao']], t, EXPR_REI), cape: 1, crown: 1, crownY: cy, armR: { h: [80, -230], rose: true, pose: 'fist', ang: 1.2, bend: 30 } });
    if (t > 18.4) for (let i = 0; i < 6; i++) P.star(960 + Math.cos(i + t * 3) * 220, 380 + Math.sin(i + t * 3) * 90, 16);
    if (t > 18.45) text('REI', 960, 180, { font: '400 110px Bungee', fill: '#f0c43c', outlineW: 12 });
  }],
  // 8 · tá vacilando pra caralho (escorrega na casca de banana)
  [19.45, 21.95, 'PALÁCIO DO REI', '#ffe27a', t => ({ x: 960, y: 560, z: 1, rx: 1000 }), (t) => {
    P.trono(t);
    const u = t - 19.45, slip = c01((t - 20.95) / .45), walk = Math.min(u, 1.5);
    const x = 700 + walk * 200;
    if (t < 20.95) { rei({ x, y: 1000, s: 1, t: twos(t), e: EXPR_REI.cantando, crown: 1, cape: 1, bob: -Math.abs(Math.sin(t * 8)) * 14, armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 }, talk: .3 + .3 * Math.abs(Math.sin(t * 9)) }); P.banana(1020, 990, 1.1); }
    else {
      const fx = x + slip * 120, fy = 1000 - Math.sin(slip * Math.PI) * 220 + (slip >= 1 ? 0 : 0);
      rei({ x: fx, y: slip < 1 ? fy : 1010, s: 1, t: twos(t), e: EXPR_REI.ofendido, cape: 1, lean: slip < 1 ? -slip * 2.4 : -Math.PI / 2, sq: slip >= 1 ? land(t, 21.4) : 1, armL: { h: [-170, -420], pose: 'open', ang: -2 }, armR: { h: [170, -420], pose: 'open', ang: -1 } });
      P.crown(fx + 200 * slip, 600 - Math.sin(slip * Math.PI) * 300 + slip * 380, 1.1, slip * 8);
      P.banana(1020 + slip * 300, 990 - Math.sin(slip * Math.PI) * 120, 1.1, slip * 9);
    }
    if (t > 21.0) text('VACILÔ!', 1400, 300, { font: '400 90px Bungee', fill: '#f0c43c', outlineW: 12, rot: .1 });
  }],
  [21.95, 22.8, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 760, y: 570, z: 2.0, rx: 760, shake: shakeAt([22.3], 12) }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'objecao']], [[0, 'point']]);
    P.podium(760, 1000, 1.05);
  }],
  // 9 · saci branco
  [22.8, 25.3, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1000, y: 560, z: 1, rx: 1300 }), (t) => {
    P.tribunal(t);
    const u = t - 22.8, hop = Math.abs(Math.sin(u * 9)) * 60, k = c01((t - 23.7) / .25);
    P.portal(1440, 560, back(u / .3) * (u < 1 ? 1 : 1 - c01((u - 1) / .25)), t);
    if (t < 23.75) rei({ x: 1300, y: 1000, s: .95, t: twos(t), e: EXPR_REI.ofendido });
    else { P.whirl(1300 + Math.sin(u * 3) * 60, 1000, 1.4, t); rei({ x: 1300 + Math.sin(u * 3) * 60, y: 1000 - hop, s: .95, t: twos(t), e: exprAt([[0, 'confuso'], [24.4, 'sorrisao']], t, EXPR_REI), saci: 1, sq: hop < 8 ? .9 : 1.04, armL: { h: [-120, -200], pose: 'fist', ang: Math.PI * .1, bend: 40 }, armR: { h: [120, -200], pose: 'fist', ang: Math.PI * .9, bend: -40 } }); }
    P.puff(1300, 760, (t - 23.6) / .5);
    lincuAt(t, 600, 1000, 1.05, [[0, 'neutro'], [23.9, 'gargalhada']], [[0, 'point'], [24.2, 'hips']], { turn: .4 });
    P.podium(600, 1000, 1.05);
    if (t > 24.0) text('SACI BRANCO', 1300, 260, { font: '400 72px Bungee', fill: '#fff', outlineW: 12, rot: -.05 });
  }],
  // 10 · próximo show: Emília
  [25.3, 27.65, 'PRÓXIMO SHOW', '#ffe27a', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 960], [26.9, 1440]], t) }), (t) => {
    P.palco(t);
    rei({ x: 960, y: 1000 - Math.abs(Math.sin(t * 9)) * 30, s: .95, t: twos(t), e: EXPR_REI.cantando, saci: 1, armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 }, talk: .3 + .3 * Math.abs(Math.sin(t * 9)) });
    P.notes(900, 430, t, 4, '#ffe27a');
    P.portal(1500, 600, back((t - 26.7) / .3) * (t < 27.6 ? 1 : 0), t, 160);
    if (t > 27.15) P.emilia(lerp(1500, 1460, c01((t - 27.15) / .3)), 1000, .95 * back((t - 27.15) / .3), t, { wave: Math.abs(Math.sin(t * 8)) });
    if (t > 27.2) text('EMÍLIA', 1460, 640, { font: '400 46px Bungee', fill: '#f2a23a', outlineW: 9 });
  }],
  // 11 · Cuca e Visconde
  [27.65, 30.8, 'PRÓXIMO SHOW', '#ffe27a', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 1440], [27.66, 960], [28.35, 420], [29.15, 660], [30.2, 960]], t) }), (t) => {
    P.palco(t);
    rei({ x: 960, y: 1000, s: .95, t: twos(t), e: exprAt([[0, 'cantando'], [28.6, 'ofendido']], t, EXPR_REI), saci: 1, armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 }, talk: t < 28.6 ? .3 + .3 * Math.abs(Math.sin(t * 9)) : 0 });
    P.emilia(1460, 1000, .95, t, { wave: Math.abs(Math.sin(t * 8)) });
    P.portal(420, 600, back((t - 28.2) / .3) * (t < 30.4 ? 1 : 1 - c01((t - 30.4) / .2)), t, 160);
    if (t > 28.55) { P.cuca(lerp(420, 380, c01((t - 28.55) / .3)), 1000, .95 * back((t - 28.55) / .3), t); text('CUCA', 380, 540, { font: '400 46px Bungee', fill: '#5fae4a', outlineW: 9 }); }
    if (t > 29.3) { P.visconde(lerp(420, 640, c01((t - 29.3) / .4)), 1000 - Math.sin(c01((t - 29.3) / .4) * Math.PI) * 160, .95, t); text('VISCONDE', 640, 560, { font: '400 40px Bungee', fill: '#f2cf55', outlineW: 9 }); }
  }],
  // 12 · Tia Anastácia e as comidas
  [30.8, 34.35, 'PRÓXIMO SHOW', '#ffe27a', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 960], [31.5, 1260], [32.7, 1110]], t) }), (t) => {
    P.palco(t);
    const eat = t > 33.0, cheeks = eat ? c01((t - 33.1) / .3) : 0;
    rei({ x: 960, y: 1000, s: .95, t: twos(t), e: eat ? { ...EXPR_REI.sorrisao, m: { o: .1 + Math.abs(Math.sin(t * 14)) * .25, w: .8, sm: .6 }, blush: cheeks } : EXPR_REI.ofendido, saci: 1, armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 } });
    P.cuca(380, 1000, .95, t); P.visconde(640, 1000, .95, t); P.emilia(1460, 1000, .95, t);
    P.portal(1650, 600, back((t - 31.4) / .3) * (t < 32.4 ? 1 : 1 - c01((t - 32.4) / .2)), t, 160);
    if (t > 31.75) {
      P.anastacia(lerp(1650, 1240, easeOut((t - 31.75) / .5)), 1000, .95, t, { throwK: c01((t - 32.8) / .2) });
      text('TIA ANASTÁCIA', 1240, 560, { font: '400 40px Bungee', fill: '#f08a3c', outlineW: 9 });
    }
    for (let i = 0; i < 4; i++) { const k = c01((t - 32.9 - i * .25) / .45); if (k > 0 && k < 1) P.bolinho(lerp(1300, 990, k), 820 - Math.sin(k * Math.PI) * 200 + k * -230, 1.3); }
    if (t > 33.5) text('NHAM', 1050, 360, { font: '400 50px Bungee', fill: '#f2c26b', outlineW: 9, rot: -.1 });
  }],
  // 13 · gosto de algumas músicas... tem história
  [34.35, 37.6, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 960, y: 560, z: 1 + (t - 34.35) * .03, rx: 900 }), (t) => {
    P.tribunal(t);
    if (t > 36.7) P.book(1350, 520, back((t - 36.7) / .35) * 1.1, -.08);
    P.puff(1350, 600, (t - 36.75) / .6);
    lincuAt(t, 760, 1000, 1.05, [[0, 'neutro'], [34.9, 'orgulho'], [36.6, 'olharCamera']], [[0, 'rest'], [34.6, 'self'], [36.4, 'point']], { headTilt: Math.sin(t * 3) * .04 });
    P.podium(760, 1000, 1.05);
    if (t > 35.2 && t < 36.6) P.vinyl(1250, 470, .9 * back((t - 35.2) / .3), t);
  }],
  // 14 · obrigado a ficar ouvindo só isso
  [37.6, 40.0, 'SALA DE ESPERA ETERNA', '#e8e3d3', t => ({ x: 960, y: 560, z: 1 + (t - 37.6) * .06, rx: pan([[0, 1400], [38.55, 830]], t) }), (t) => {
    P.sala(t);
    P.chair(820, 1010, 1.1);
    lincu({ x: 820, y: 900, s: 1.05, t: twos(t), e: exprAt([[0, 'tedio'], [38.8, 'choro']], t), talk: talk(t), armL: { h: [-90, -200], pose: 'fist', ang: Math.PI * .2, bend: 20 }, armR: { h: [90, -200], pose: 'fist', ang: Math.PI * .8, bend: -20 } });
    P.ropes(820, 900, 1.05);
    P.headphones(820, 900 - 420 * 1.05 - 20, 1.05 * .82, t);
    P.radio(1420, 900, 1.2, t, { blast: 1 });
    P.notes(1400, 640, t, 6, '#ff7ab8', 300);
    for (const sx of [-1, 1]) { const ph = (t * 3) % 1; stroke(T.arc(1420 + sx * 200, 790, 40 + ph * 60, 60 + ph * 70, sx > 0 ? -.6 : Math.PI - .6, sx > 0 ? .6 : Math.PI + .6, 10), 6, { alpha: 1 - ph }); }
  }],
  // 15 · musiquinha de mela-cueca
  [40.0, 42.65, 'VARAL DO MELA-CUECA', '#ffd36b', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 1260], [40.9, 640]], t) }), (t) => {
    T.bands(['#f7c9dc', '#f3b6cf', '#eea3c2'], -400, 800); T.bands(['#c98aa7', '#b97a97'], 800, 1400);
    stroke([[-300, 330], [2300, 380]], 6);
    for (let i = 0; i < 3; i++) P.cueca(1000 + i * 260, 350 + i * 10, 1.1, t, i);
    P.notes(1250, 300, t, 7, '#c41e3a', 500);
    lincu({ x: 520, y: 1000, s: 1.05, t: twos(t), turn: .4, e: exprAt([[0, 'nojo'], [41.6, 'raiva']], t), talk: talk(t), ...ARMS.point });
  }],
  // 16 · quem tem que banir sou eu (martelo + carimbo)
  [42.65, 45.9, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 800], [44.05, 1300], [45.05, 760]], t), shake: shakeAt([43.95, 44.45], 16) }), (t) => {
    P.tribunal(t);
    P.radio(1350, 980, 1.1, t, { blast: t < 44.4 ? 1 : 0 });
    if (t < 44.4) P.notes(1350, 760, t, 4);
    if (t > 44.4) P.stamp(1350, 820, 1.0 * (1 + .6 * (1 - easeOut((t - 44.4) / .15))), -.12);
    const sw = t < 43.6 ? 0 : t < 43.9 ? -c01((t - 43.6) / .3) * 1.2 : t < 44.0 ? lerp(-1.2, .5, (t - 43.9) / .1) : .5;
    lincuAt(t, 700, 1000, 1.05, [[0, 'raiva'], [43.9, 'objecao'], [45.15, 'orgulho']], null, { turn: .3, ...(t > 45.1 ? ARMS.self : { armR: { h: [190, -400 - sw * 120], pose: 'fist', ang: -.6 + sw, bend: -30 } }) });
    if (t <= 45.1) P.gavel(700 + 1.05 * 200, 1000 - 1.05 * (400 + sw * 120) + 10, 1.05, -.6 + sw - .9);
    P.podium(700, 1000, 1.05);
  }],
  // 17 · acaba essa chatice, morô?
  [45.9, 49.0, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 960, y: 560, z: 1 + (t - 45.9) * .05, rx: pan([[0, 1360], [47.0, 800]], t) }), (t) => {
    P.tribunal(t);
    P.meter(1400, 430, 1.3, c01((t - 45.95) / 1.9) * 1.08, t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'tedio'], [46.9, 'sono'], [48.05, 'desconfiado'], [48.4, 'olharCamera']], [[0, 'rest'], [48.05, 'shrug']], { headTilt: t > 46.9 && t < 48 ? .18 : 0 });
    P.podium(760, 1000, 1.05);
  }],
  // 18 · o cara é o Zeca Pagodinho (mundo bege calmo)
  [49.0, 52.2, 'MUNDO PAGODE · CALMARIA TOTAL', '#8a5a36', t => ({ x: 1100, y: 560, z: 1, rx: t < 50.9 ? 800 : 1450 }), (t) => {
    P.pagode(t);
    P.pagodeSet(1180, 1000, 1.0, t);
    const zk = back((t - 49.55) / .35);
    if (t > 49.55) { P.puff(1500, 760, (t - 49.5) / .5); push(); translate(1500, 1000); scale(1, zk); translate(-1500, -1000);
      zeca({ x: 1500, y: 1000, s: 1.05, t: twos(t), turn: 0, jaw: (t > 50.9 && t < 51.8) ? Math.abs(Math.sin(t * 11)) * .9 : 0, wink: t > 52.0 && t < 52.2 ? 1 : 0, bob: Math.sin(t * 6 + 1) * 8, headTilt: Math.sin(t * 3 + 1) * .05, armR: { h: [130, -360 + Math.sin(t * 6) * 10], copo: 1, pose: 'fist', ang: -1.2, bend: -30, bracelet: 1 }, armL: { h: [-120, -200], pose: 'open', ang: Math.PI * .8 } }); pop(); }
    if (t > 51.05) text('ZECA PAGODINHO', REELS ? 1450 : 1500, 250, { font: REELS ? '400 48px Bungee' : '400 64px Bungee', fill: '#3f7fd1', outlineW: 10, outlineCol: '#fff' });
    lincu({ x: 760, y: 1000, s: 1.05, t: twos(t), e: exprAt([[0, 'orgulho'], [50.9, 'gargalhada'], [51.7, 'orgulho']], t), talk: talk(t), bob: Math.sin(t * 6) * 8, headTilt: Math.sin(t * 3) * .06, armL: { h: [-60, -260], pose: 'fist', ang: .4, bend: 30 }, armR: { h: [90, -220], pose: 'open', ang: Math.PI * .7 + Math.sin(t * 12) * .3, bend: -30 } });
    P.cavaco(760 - 20, 1000 - 270, 1.0, -.9);
    P.notes(1100, 500, t, 5, '#b8735a');
    if (t > 51.8) text('SAMBA, MEU IRMÃO', 640, 200, { font: '400 54px Bungee', fill: '#fff8e6', outlineW: 10, outlineCol: '#8a5a36' });
  }],
  // 19 · você já era há muito tempo (foto antiga com teia)
  [52.2, 54.5, 'MUNDO PAGODE · CALMARIA TOTAL', '#8a5a36', t => ({ x: 960, y: 540, z: 1.25, rx: 960 }), (t) => {
    P.pagode(t);
    const fall = c01((t - 53.6) / .5);
    P.photoFrame(960, 520 + fall * fall * 120, .95, fall * .4, () => {
      T.fillOnly(T.rect(-200, -260, 400, 520), '#c9b48a');
      push(); translate(0, 250); scale(.62); rei({ x: 0, y: 0, s: 1, t: 0, e: EXPR_REI.magoado }); pop();
      T.fillOnly(T.rect(-200, -260, 400, 520), 'rgba(140,100,50,.35)');
    });
    if (t > 52.9) P.stamp(960, 760, .8, .14, 'JÁ ERA');
  }],
  // 20 · vou apedrejar essa música
  [54.5, 59.0, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 960, y: 560, z: 1, rx: 1080, shake: shakeAt([55.75, 57.0, 58.1], 10) }), (t) => {
    P.tribunal(t);
    for (let i = 0; i < 6; i++) P.stone(470 + (i % 3) * 40, 990 - Math.floor(i / 3) * 34, 22, i);
    const hits = [55.75, 57.0, 58.1];
    hits.forEach((h, i) => {
      const y0 = 300 + i * 120, fly = c01((t - (h - 1.1)) / 1.1);
      if (t < h) { P.vinyl(lerp(2000, 1350, fly), y0 + Math.sin(fly * 3) * 30, .8, t, 2); P.notes(lerp(2000, 1350, fly), y0, t, 2); }
      else P.shards(1350, y0, c01((t - h) / .8), i);
      const sk = c01((t - (h - .35)) / .35);
      if (sk > 0 && sk < 1) P.stone(lerp(820, 1350, sk), lerp(560, y0, sk) - Math.sin(sk * Math.PI) * 120, 22, t * 10);
    });
    const throwing = hits.some(h => t > h - .5 && t < h - .2);
    lincuAt(t, 700, 1000, 1.05, [[0, 'raiva'], [56.4, 'objecao'], [57.6, 'raiva']], null, { turn: .3, ...(throwing ? { armR: { h: [190, -420], pose: 'open', ang: -.4, bend: -20 } } : { armR: { h: [-60, -420], pose: 'fist', ang: -2.2, bend: 40 } }) });
    P.podium(700, 1000, 1.05);
    if (t > 57.8) text('APEDREJAR!', 1300, 140, { font: '400 76px Bungee', fill: '#d1263a', outlineW: 12 });
  }],
  // 21 · valeu, vozinha de veludo
  [59.0, 61.7, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 1000, y: 560, z: 1, rx: pan([[0, 640], [59.9, 1380]], t) }), (t) => {
    P.tribunal(t);
    rei({ x: 1380, y: 1000, s: .95, t: twos(t), e: EXPR_REI.cantando, armR: { h: [130, -330], mic: true, pose: 'fist', ang: 1.5, bend: -20 }, armL: { h: [-80, -240], rose: true, pose: 'fist', ang: 1.8, bend: -30 }, talk: .3 + .3 * Math.abs(Math.sin(t * 7)) });
    if (t > 60.2) P.velvet(1400, 300, back((t - 60.2) / .35), t);
    lincuAt(t, 600, 1000, 1.05, [[0, 'sorrisoFalso']], [[0, 'wave']], { turn: .4 });
    P.podium(600, 1000, 1.05);
  }],
  // 22 · desculpa, Betão. E foda-se, falou?
  [61.7, NARR, 'TRIBUNAL INTERGALÁCTICO · 31/DEZ', '#1f5c3a', t => ({ x: 760, y: 580, z: 1.5 + (t - 61.7) * .18, rx: 760 }), (t) => {
    P.tribunal(t);
    lincuAt(t, 760, 1000, 1.05, [[0, 'vergonha'], [63.3, 'olharCamera'], [64.0, 'tedio']], [[0, 'rest'], [63.9, 'wave']]);
    P.podium(760, 1000, 1.05);
  }],
];
function INK_() { return T.INK; }

// ——— legenda, tag ———
function wrap(str, max) {
  const g = T.g, words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > max && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur); return lines;
}
function subtitle(t) {
  const c = SUBS.find(s => t >= s[0] && t < s[1]); if (!c) return;
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const fs = REELS ? 64 : 50; g.font = `800 ${fs}px "Baloo 2"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = wrap(c[2], REELS ? 900 : 1300), lh = fs * 1.12, y0 = VH - (REELS ? 360 : 70) - (lines.length - 1) * lh;
  lines.forEach((l, i) => { g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#000'; g.strokeText(l, VW / 2, y0 + i * lh); g.fillStyle = '#fff'; g.fillText(l, VW / 2, y0 + i * lh); });
}
function tag(t, s) {
  if (!s[2]) return;
  const n = Math.floor((t - s[0]) * 30), str = s[2].slice(0, n);
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0); g.font = `400 ${REELS ? 40 : 42}px VT323`; g.textAlign = 'left'; g.textBaseline = 'top';
  const x = REELS ? 40 : 46, y = REELS ? 140 : 34, w = g.measureText(s[2]).width + 24;
  g.fillStyle = 'rgba(20,14,30,.75)'; g.fillRect(x - 12, y - 6, Math.min(w, VW - 60), 50);
  g.fillStyle = s[3]; g.fillText(str + (Math.floor(t * 3) % 2 ? '_' : ''), x, y);
}

function render(t) {
  T.frame(t);
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
  const s = SHOTS.find(x => t >= x[0] && t < x[1]) || SHOTS[SHOTS.length - 1];
  T.S.lwScale = 1;
  T.reset(); camera(s[4](t), t);
  s[5](t, t - s[0]);
  tag(t, s); subtitle(t);
}

// ——— eventos de som ———
const EV = [];
const add = (t, type, gain = 1) => EV.push({ t, type, gain });
add(.55, 'pop'); add(.85, 'pop'); add(2.15, 'pop', .7);
add(3.1, 'portal'); add(4.95, 'thud'); add(5.0, 'hohoho', .8); add(5.2, 'portalClose', .6);
add(7.8, 'sting'); add(8.65, 'portal'); add(9.2, 'thud'); add(10.05, 'portalClose', .6);
add(12.25, 'poof'); add(12.4, 'peep'); add(12.9, 'peep'); add(13.3, 'boing', .6); add(13.6, 'peep');
add(14.4, 'sting', .7);
add(18.35, 'sparkle'); add(20.95, 'slip'); add(21.4, 'thud'); add(21.45, 'crash', .6);
add(22.8, 'portal'); add(23.6, 'poof'); add(23.8, 'whirl'); add(24.6, 'boing', .5);
add(25.3, 'whoosh'); add(26.7, 'portal', .7); add(27.15, 'pop'); add(28.2, 'portal', .7); add(28.55, 'pop'); add(29.3, 'boing'); add(30.4, 'portalClose', .5);
add(31.4, 'portal', .7); add(31.75, 'pop'); for (let i = 0; i < 4; i++) add(33.2 + i * .25, 'gulp', .7);
add(36.7, 'thud', .8); add(35.2, 'pop', .6);
add(37.6, 'whoosh'); add(40.0, 'whoosh'); add(42.65, 'whoosh');
add(43.95, 'gavel'); add(44.4, 'stamp');
add(47.9, 'alarm', .6); add(49.0, 'whoosh'); add(53.6, 'creak'); add(54.05, 'thud', .6);
for (const h of [55.75, 57.0, 58.1]) { add(h - .35, 'swish', .7); add(h, 'shatter'); }
add(59.0, 'whoosh'); add(60.2, 'pop', .6);

window.render = render; window.DUR = DUR; window.EV = EV; window.SUBS = SUBS;
window.SHOTS = SHOTS.map(s => ({ t0: s[0], t1: s[1] }));
Promise.all([loadZeca(), fetch('lip.json').then(r => r.json()).then(j => { LIP = j; }), document.fonts.load('800 20px "Baloo 2"'), document.fonts.load('20px Bungee'), document.fonts.load('20px VT323')]).then(() => { window.READY = true; });
