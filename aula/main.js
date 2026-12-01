// main.js — "Aula de Direito": cada frase da narração vira imagem na tela
import { clamp, lerp, TAU } from '/core/lib.js';
import * as T from './toon.js';
import { lincu, EXPR, mixExpr, hand, PAL } from './cast.js';
import * as P from './props.js';
import * as A from './alunos.js';
const { push, pop, translate, scale, rotate, stroke, shape, ell, rr, dot, spline, rect } = T;

const cv = document.getElementById('c');
const REELS = new URLSearchParams(location.search).has('reels');
if (REELS) { cv.width = 1080; cv.height = 1920; }
const VW = cv.width, VH = cv.height, K = VH / 1080;
T.init(cv);
const DUR = 88.05;
let LIP = { o: [] };
const text = (s, x, y, o = {}) => T.text(s, x, y, REELS && o.font ? { ...o, font: o.font.replace(/(\d+)px/, (_, n) => Math.round(n * .72) + 'px') } : o);
function pan(keys, t) { let x = keys[0][1]; for (let i = 1; i < keys.length; i++) { const u = clamp((t - keys[i][0]) / .45, 0, 1); x = lerp(x, keys[i][1], u * u * (3 - 2 * u)); } return x; }

// ——— utilitários ———
const c01 = x => clamp(x, 0, 1);
const easeOut = x => 1 - Math.pow(1 - c01(x), 3);
const back = x => { x = c01(x); const s = 1.1; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;
function exprAt(keys, t) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const cur = EXPR[keys[i][1]]; if (i === 0) return cur;
  const k = c01((t - keys[i][0]) / .12);
  return k >= 1 ? cur : mixExpr(EXPR[keys[i - 1][1]], cur, k);
}
// quem fala: a aluna nesses intervalos; o professor no resto
const ALUNA = [[48.0, 50.95], [52.1, 53.05]];
const alunaFala = t => ALUNA.some(([a, b]) => t >= a && t < b);
function env(t) { const i = Math.round(twos(t) * 24), o = LIP.o[i] || 0; return o < .12 ? 0 : clamp(o * .85, 0, .95); }
const talkProf = t => alunaFala(t) ? 0 : env(t);
const talkAluna = t => alunaFala(t) ? env(t) : 0;

const ARMS = {
  rest: {},
  livro: { armL: { h: [-120, -250], pose: 'palm', ang: -.2, bend: 20 } },
  point: { armL: { h: [-120, -250], pose: 'palm', ang: -.2, bend: 20 }, armR: { h: [175, -330], pose: 'point', ang: -.15, bend: -30 } },
  chama: { armL: { h: [-120, -250], pose: 'palm', ang: -.2, bend: 20 }, armR: { h: [160, -380], pose: 'open', ang: -1.2, bend: -30 } },
  pointUp: { armL: { h: [-120, -250], pose: 'palm', ang: -.2, bend: 20 }, armR: { h: [110, -480], pose: 'point', ang: -1.45, bend: -24 } },
  hips: { armL: { h: [-110, -200], pose: 'fist', ang: Math.PI * .1, bend: 40 }, armR: { h: [110, -200], pose: 'fist', ang: Math.PI * .9, bend: -40 } },
  shrug: { armL: { h: [-180, -300], pose: 'open', ang: Math.PI + .5, bend: 10 }, armR: { h: [180, -300], pose: 'open', ang: -.5, bend: -10 } },
  giz: { armL: { h: [-120, -250], pose: 'palm', ang: -.2, bend: 20 }, armR: { h: [-60, -470], pose: 'fist', ang: -2.4, bend: 40 } },
};
function armsAt(keys, t) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++; return ARMS[keys[i][1]]; }
// professor; o livro vai na mão esquerda quando o braço está no pose "palm"
function prof(t, x, y, s, eKeys, aKeys, extra = {}) {
  const arms = { ...(aKeys ? armsAt(aKeys, t) : {}), ...extra };
  lincu({ x, y, s, t: twos(t), e: exprAt(eKeys, t), talk: talkProf(t), ...arms });
  const L = arms.armL;
  if (L && L.pose === 'palm' && !extra.semLivro) A.livro(x + (extra.face ?? 1) * s * (L.h[0] + 10), y + s * (L.h[1] + 4), s * .62, -.15);
}

// ——— figurantes da sala ———
const FIG = {
  curly: { skin: '#8a5a3c', skinS: '#6c432b', hair: 'curly', hairCol: '#1f1611', shirt: '#e0603f' },
  bun: { skin: '#f2c9a0', skinS: '#d9a57c', hair: 'bun', hairCol: '#c98a3a', shirt: '#7cc463', lashes: 1 },
  short1: { skin: '#e8b48c', skinS: '#cf9470', hair: 'short', hairCol: '#2a1d16', shirt: '#2f7ad1' },
  short2: { skin: '#b67a52', skinS: '#97603d', hair: 'short', hairCol: '#1a1410', shirt: '#f3c94a' },
  long2: { skin: '#f0c6a2', skinS: '#d9a47e', hair: 'long', hairCol: '#e0b35a', shirt: '#b98ad8', lashes: 1 },
};
const ALUNA_P = { skin: A.PA.skinA, skinS: A.PA.skinAs, hair: 'long', hairCol: A.PA.hairA, hairS: A.PA.hairAs, shirt: A.PA.top, tank: 1, lashes: 1, lips: 1 };
// sala vista da frente do professor (fileira de trás e da frente)
function sala(t, o = {}) {
  A.salaFundo(t);
  const look = o.look || [0, 0];
  const back = [[300, FIG.short2], [700, FIG.bun], [1110, null], [1600, FIG.long2]];
  for (const [x, F] of back) {
    if (F) A.seated({ x, y: 640, s: .72, t: twos(t), e: { ...EXPR.neutro, look }, ...F });
    else if (o.bone !== false) A.seated({ x, y: 640, s: .72, t: twos(t), skin: A.PA.skinB, skinS: A.PA.skinBs, hair: 'bald', shirt: A.PA.tee, cap: o.cap ?? 1, shine: o.cap === 0, e: o.boneE || EXPR.neutro, talk: 0, bob: o.boneBob || 0, tilt: o.boneTilt || 0, browCol: '#3a2a20' });
    A.desk(x, 640, .72);
  }
  if (o.boneExtra) o.boneExtra();
  const front = [[260, FIG.curly], [760, 'aluna'], [1300, FIG.short1], [1760, null]];
  for (const [x, F] of front) {
    if (F === 'aluna') A.seated({ x, y: 900, s: 1, t: twos(t), ...ALUNA_P, e: o.alunaE || { ...EXPR.neutro, look }, talk: talkAluna(t), handUp: o.handUp, wave: 1 });
    else if (F) A.seated({ x, y: 900, s: 1, t: twos(t), e: { ...EXPR.neutro, look }, ...F });
    A.desk(x, 900, 1);
    if (F === 'aluna' && !o.handUp) A.crossedArms(x, 900, 1, A.PA.skinA);
  }
}
function bubble(x, y, k, draw) {
  if (k <= 0) return;
  push(); translate(x, y); scale(back(k));
  for (const [dx, dy, r] of [[-120, 190, 14], [-90, 150, 22]]) shape(ell(dx, dy, r, r, 14), { fill: '#fff', lw: 5 });
  shape(spline([[-160, 0], [-140, -90], [-40, -130], [60, -120], [150, -70], [160, 20], [90, 100], [-40, 110], [-140, 80]]), { fill: '#fff', lw: 6 });
  draw();
  pop();
}

// ——— legendas ———
const SUBS = [
  [0.5, 3.4, 'Eu tô vendo aqui que tem um babaca ali,'],
  [3.45, 8.0, 'um cara de chapeuzinho preto ali, que tá bagunçando a minha aula aqui,'],
  [8.2, 10.9, 'sabendo que é uma vez por ano que eu venho ao Brasil.'],
  [10.95, 13.0, 'Aê, meu irmão, por favor, chega aqui.'],
  [13.7, 18.7, 'Aluno indisciplinado, por favor, chega aqui que eu quero te falar uma coisa.'],
  [18.9, 22.9, 'E aí, meu irmão? Não tem vergonha, não, de tu vir na aula e ficar rindo aí?'],
  [23.0, 28.6, 'Todo mundo vem na aula, assiste a aula, eles querem aprender pra amanhã ser um bom advogado,'],
  [28.7, 35.25, 'uma boa empresária, morô, porra? Que na minha aula, porra, tem que ser direito, cara.'],
  [35.3, 38.35, 'Tem que sentar... Tira essa porra desse chapéu, meu irmão!'],
  [38.4, 41.15, 'Baixa essa porra dessa cabeça, morô, quando eu falar, morô, cara?'],
  [41.2, 45.2, 'Tu tá falando com o advogado, com segurança máxima, porra, morô?'],
  [46.2, 47.6, 'Vai pro caralho.'],
  [48.0, 51.0, 'Professor, por que você não explica um pouquinho pra gente o artigo da vaidade?'],
  [51.2, 52.05, 'Ah, vadiagem?'],
  [52.1, 53.4, 'Vadiagem, isso.'],
  [53.6, 60.2, 'A vadiagem, morô, é o artigo... é o artigo jacaré, é o artigo 240, né?'],
  [60.3, 68.0, 'A vadiagem, morô, porra, se você, às vezes, na madrugada, morô, você tá junto com o seu namoradinho,'],
  [68.6, 70.1, 'porra, bêbada, morô?'],
  [70.15, 75.0, 'Porra, isso dá cadeia, de 12 a 15 anos, entende?'],
  [75.05, 78.6, 'Então, é a vadiagem, é você ficar andando na rua também sem fazer nada.'],
  [78.7, 80.8, 'Não trabalha, não estuda, não vai pra uma escola,'],
  [80.85, 84.3, 'não carrega um pão pra casa, não carrega uma pedra, não carrega uma areia,'],
  [84.35, 88.05, 'não faz nada, então você é enquadrado na vadiagem.'],
];

// ——— câmera ———
function camera(c, t) {
  const sh = c.shake ? c.shake(t) : 0;
  const z = REELS ? 1 + ((c.z ?? 1) - 1) * .5 : (c.z ?? 1), x = (REELS && c.rx != null ? c.rx : c.x) + Math.sin(t * 91) * sh, y = c.y + Math.cos(t * 77) * sh;
  translate(VW / 2, VH / 2); scale(z * K); translate(-x, -y);
}
const shakeAt = (list, amp = 14, d = .35) => t => { let a = 0; for (const s of list) { const u = t - s; if (u >= 0 && u < d) a = Math.max(a, amp * (1 - u / d)); } return Math.floor(t * 24) % 2 ? a : -a; };
const lerpCam = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });

const BOARD = [{ s: 'DIREITO PENAL', x: 760, y: 230, font: '800 64px "Baloo 2"' }, { s: 'Prof. Away', x: 760, y: 310, font: '800 40px "Baloo 2"', col: 'rgba(255,255,255,.6)' }];
const PX = 640, PY = 1000, PS = 1.05;      // professor na frente do quadro
const BX = 1300;                            // aluno de boné em pé ao lado
const SLAP = 32.555;                        // estalo do tapa na narração

// ——— cenas: [t0, t1, tag, cam(t), draw(t, u)] ———
const SHOTS = [
  // 1 · tô vendo um babaca ali
  [0, 3.45, 'SALA 101 · DIREITO PENAL', t => ({ x: 900, y: 560, z: 1.05 + t * .03, rx: PX }), t => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'neutro'], [1.6, 'desconfiado']], [[0, 'livro'], [2.0, 'point']], { turn: .35 });
  }],
  // 2 · cara de chapeuzinho preto bagunçando
  [3.45, 8.2, 'SALA 101 · DIREITO PENAL', t => { const k = easeOut((t - 3.45) / .9); return { ...lerpCam({ x: 960, y: 560, z: 1 }, { x: 1110, y: 470, z: 1.7 }, k), rx: 1110 }; }, (t) => {
    const laugh = t > 4.6;
    sala(t, { boneE: laugh ? EXPR.gargalhada : EXPR.orgulho, boneBob: laugh ? -Math.abs(Math.sin(t * 14)) * 6 : 0, look: [.6, -.2], boneExtra: () => {
      if (t > 5.8) { const k = c01((t - 5.8) / 1.2); A.aviaozinho(lerp(1150, 500, k), lerp(380, 250, k) + Math.sin(k * 6) * 20, 1.2, -.2 + Math.sin(k * 6) * .2); }
    } });
    if (t > 3.9) { const k = back((t - 3.9) / .3); push(); translate(1110, 230); scale(k); text('CHAPEUZINHO PRETO', 0, 0, { font: '400 44px Bungee', fill: '#fff', outlineW: 10 }); stroke([[0, 30], [0, 110]], 8); shape([[-20, 100], [20, 100], [0, 130]], { fill: INK_(), lw: 4 }); pop(); }
    if (t > 2.0 && t < 4.2) text('BABACA', 1110, 300, { font: '400 52px Bungee', fill: '#ff5a5a', outlineW: 10 });
  }],
  // 3 · uma vez por ano que eu venho ao Brasil
  [8.2, 10.95, 'VOO INTERNACIONAL', t => ({ x: 960, y: 540, z: 1, rx: 960 }), (t, u) => {
    T.bands(['#8fd3f5', '#a6dcf7', '#bde6f9'], -500, 760); T.bands(['#3f8fd1', '#2f7ac0'], 760, 1500);
    for (let i = 0; i < 5; i++) shape(ell(200 + i * 400 - (t * 30) % 400, 180 + (i % 2) * 90, 90, 34, 20), { fill: '#fff', lw: 5 });
    A.brasil(960, 640, 1.4);
    const k = c01(u / 2.4);
    push(); translate(lerp(-200, 2100, k), 360 + Math.sin(k * 8) * 20); rotate(.05); scale(2.4); A.aviaozinho(0, 0, 1, 0); pop();
    if (t > 9.3) { const kk = back((t - 9.3) / .3); push(); translate(1550, 280); scale(kk); rotate(.06); shape(rr(-150, -110, 300, 220, 14), { fill: '#f7f3ea', lw: 7 }); shape(rr(-150, -110, 300, 60, 14), { fill: '#d1263a', lw: 7 }); text('1x POR ANO', 0, 30, { font: '400 46px Bungee', fill: INK_() }); pop(); }
  }],
  // 4 · aê, meu irmão, chega aqui
  [10.95, 13.7, 'SALA 101 · DIREITO PENAL', t => ({ x: 800, y: 560, z: 1.25, rx: PX }), t => {
    A.quadro(t, BOARD);
    const w = Math.sin(t * 9) * 40;
    prof(t, PX, PY, PS, [[0, 'desconfiado'], [12.0, 'sorrisoFalso']], null, { turn: .35, ...ARMS.livro, armR: { h: [170 + w * .3, -380 + w], pose: 'open', ang: -1.2 + w / 200, bend: -30 } });
  }],
  // 5a · aluno indisciplinado levanta
  [13.7, 16.0, 'SALA 101 · DIREITO PENAL', t => ({ x: 1110, y: 520, z: 1.4, rx: 1110 }), t => {
    const up = easeOut((t - 14.6) / .6);
    sala(t, { bone: up <= 0, boneE: EXPR.orgulho, look: [.6, -.2], boneExtra: () => {
      if (up > 0) A.standing({ x: 1110, y: 760 - up * 20, s: .72, t: twos(t), e: exprAt([[0, 'orgulho'], [15.3, 'tedio']], t), cap: 1, armL: {}, armR: {} });
    } });
    if (t > 14.2) text('INDISCIPLINADO', 1110, 170, { font: '400 56px Bungee', fill: '#ff5a5a', outlineW: 10, rot: -.04 });
  }],
  // 5b · ele vem até a frente
  [16.0, 18.9, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, 1300], [17.6, 960]], t) }), (t, u) => {
    A.quadro(t, BOARD);
    const k = easeOut(u / 2.2), bx = lerp(2150, BX, k);
    prof(t, PX, PY, PS, [[0, 'desconfiado'], [17.4, 'raiva']], [[0, 'chama'], [17.2, 'livro']], { turn: .35 });
    A.standing({ x: bx, y: PY, s: 1, face: -1, t: twos(t), walk: k < 1 ? t * 9 : null, e: EXPR.orgulho, cap: 1 });
  }],
  // 6 · não tem vergonha de ficar rindo aí?
  [18.9, 23.0, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 560, z: 1.05, rx: pan([[0, PX], [21.7, BX]], t) }), t => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'raiva']], [[0, 'point']], { turn: .35 });
    A.standing({ x: BX, y: PY, s: 1, face: -1, t: twos(t), e: t > 21.8 ? EXPR.gargalhada : EXPR.orgulho, cap: 1, armL: { h: [-70, -230], pose: 'fist', ang: 1, bend: 30 }, bob: 0 });
    if (t > 21.9) text('HAHAHA', BX, 330, { font: '400 50px Bungee', fill: '#ffe27a', outlineW: 9 });
  }],
  // 7 · todo mundo vem na aula... bom advogado, boa empresária
  [23.0, 31.4, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 540, z: 1 + (t - 23) * .01, rx: pan([[0, 960], [27.0, 1300], [29.4, 760]], t) }), t => {
    sala(t, { bone: false, look: [0, -.4], alunaE: t > 29.9 ? EXPR.orgulho : EXPR.neutro });
    // todo mundo escrevendo: lápis mexendo
    for (const [x, y, s] of [[260, 880, 1], [1300, 880, 1], [300, 625, .72], [700, 625, .72], [1600, 625, .72]]) { push(); translate(x + 40 * s + Math.sin(t * 16 + x) * 8 * s, y - 20 * s); rotate(.6); shape(rr(-6, -50, 12, 60, 4), { fill: '#f5d65b', lw: 4 }); pop(); }
    bubble(1300, 520, c01((t - 27.4) / .3), () => {
      push(); translate(0, 30); scale(.5); A.head({ ...FIG.short1, e: EXPR.orgulho, t }); pop();
      shape([[-26, 90], [26, 90], [8, 140], [-8, 140]], { fill: '#1f2a44', lw: 4 }); shape([[-8, 92], [8, 92], [12, 130], [0, 140], [-12, 130]], { fill: '#c41e3a', lw: 3 });
      text('ADVOGADO', 0, -96, { font: '400 30px Bungee', fill: '#1f2a44' });
    });
    bubble(760, 470, c01((t - 29.7) / .3), () => {
      push(); translate(-20, 30); scale(.5); A.head({ ...ALUNA_P, e: EXPR.orgulho, t }); pop();
      shape(rr(60, 40, 70, 54, 8), { fill: '#7a4c2c', lw: 4 }); text('$', 95, 70, { font: '400 30px Bungee', fill: '#f0c43c' });
      text('EMPRESÁRIA', 0, -96, { font: '400 28px Bungee', fill: '#1f2a44' });
    });
  }],
  // 7b · "na minha aula, porra": tapa no peito do aluno (som do tapa em 32,55 s) e puxa a camiseta
  [31.4, 33.6, 'SALA 101 · DIREITO PENAL', t => ({ x: 1060, y: 520, z: 1.15, rx: 1080, shake: shakeAt([SLAP], 20, .3) }), t => {
    A.quadro(t, BOARD);
    const sx = 1200, px = 880, chest = [sx - 60, PY - 300];
    const wind = c01((t - 32.15) / .35), hit = t >= SLAP, pull = easeOut((t - 32.75) / .35);
    let armR;
    if (!hit) armR = { h: [lerp(120, 40, wind), lerp(-300, -470, wind)], pose: 'open', ang: lerp(-.6, -2.0, wind), bend: -30 };
    else if (t < 32.75) armR = { h: [(chest[0] - px) / PS, (chest[1] - PY) / PS], pose: 'open', ang: 0, bend: -20 };
    else armR = { h: [lerp((chest[0] - px) / PS, 150, pull), (chest[1] - PY) / PS], pose: 'fist', ang: 0, bend: -20 };
    const fist = [px + armR.h[0] * PS, PY + armR.h[1] * PS];
    // aluno: tranco no tapa, depois puxado pela camiseta
    const jolt = hit ? Math.exp(-(t - SLAP) * 10) : 0;
    A.standing({ x: sx + jolt * 30 - pull * 40, y: PY, s: 1, face: -1, t: twos(t), lean: -jolt * .12 + pull * .1, e: hit ? (t < 32.8 ? EXPR.choque : EXPR.vergonha) : EXPR.orgulho, cap: 1 });
    // camiseta esticada da barriga até o punho do professor
    if (t > 32.75) { const base = [sx - 40 * pull - 50, PY - 300]; shape([[base[0] + 10, base[1] - 50], [fist[0] + 8, fist[1] - 14], [fist[0] + 8, fist[1] + 14], [base[0] + 10, base[1] + 60]], { fill: A.PA.tee, lw: 6 }); for (const dy of [-20, 10, 36]) stroke([[base[0] + 4, base[1] + dy], [fist[0] - 10, fist[1] + dy * .2]], 3, { line: '#3a3742' }); }
    prof(t, px, PY, PS, [[0, 'raiva'], [SLAP, 'objecao'], [33.0, 'raiva']], null, { turn: .3, ...ARMS.livro, armR });
    if (hit && t < 33.3) { const k = c01((t - SLAP) / .25); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; stroke([[chest[0] + Math.cos(a) * (40 + k * 30), chest[1] + Math.sin(a) * (40 + k * 30)], [chest[0] + Math.cos(a) * (80 + k * 50), chest[1] + Math.sin(a) * (80 + k * 50)]], 7, { line: '#ffe27a', alpha: 1 - k * .5 }); } push(); translate(chest[0] + (REELS ? 130 : 260), chest[1] + (REELS ? -140 : 20)); scale(back(k * 1.3)); rotate(.12); text('PÁ!', 0, 0, { font: '800 140px "Baloo 2"', fill: '#ffe27a', outlineW: 14 }); pop(); }
  }],
  // 8 · tem que ser direito
  [33.6, 35.35, 'SALA 101 · DIREITO PENAL', t => ({ x: 900, y: 420, z: 1.3, rx: 900 }), t => {
    const k = c01((t - 33.8) / .7);
    A.quadro(t, [...BOARD, { s: 'DIREITO →', x: 1020, y: 470, font: '800 100px "Baloo 2"', col: '#f5d65b', k }]);
    prof(t, PX, PY, PS, [[0, 'orgulho']], [[0, 'giz']], { turn: .35 });
    A.standing({ x: BX + 120, y: PY, s: 1, face: -1, t: twos(t), e: EXPR.orgulho, cap: 1 });
  }],
  // 9 · tira essa porra desse chapéu
  [35.35, 38.4, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 560, z: 1.1, rx: pan([[0, PX], [36.4, BX]], t), shake: shakeAt([36.3], 10) }), t => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'raiva'], [36.3, 'objecao']], [[0, 'livro'], [36.2, 'point']], { turn: .35 });
    const off = c01((t - 36.8) / .5);
    A.standing({ x: BX, y: PY, s: 1, face: -1, t: twos(t), e: off > .5 ? EXPR.vergonha : EXPR.choque, cap: 1 - off, shine: off > .5, armR: off > 0 ? { h: [lerp(60, 150, off), lerp(-520, -300, off)], pose: 'fist', ang: -1.2, cap: off > .3, capRot: -.4 } : undefined });
    if (t > 37.3) { const k = c01((t - 37.3) / .5); for (let i = 0; i < 6; i++) P.star(BX + Math.cos(i * 1.05 + t * 2) * (100 + k * 40), PY - 520 + Math.sin(i * 1.05 + t * 2) * 50, 16 * (1 - k * .3), '#ffffff'); text('PLIM!', BX + 40, PY - 680, { font: '400 54px Bungee', fill: '#fff8c4', outlineW: 10 }); }
  }],
  // 10 · baixa essa porra dessa cabeça
  [38.4, 41.2, 'SALA 101 · DIREITO PENAL', t => ({ x: 1000, y: 560, z: 1.1, rx: pan([[0, BX], [40.0, PX]], t) }), t => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'raiva'], [40.0, 'desconfiado']], [[0, 'pointUp'], [39.6, 'point']], { turn: .35 });
    const d = easeOut((t - 38.6) / .7);
    A.standing({ x: BX, y: PY, s: 1, face: -1, t: twos(t), e: EXPR.vergonha, cap: 0, shine: 1, headDown: d, armR: { h: [120, -240], pose: 'fist', ang: -1.1, cap: 1, capRot: -.3 } });
    if (t > 39.0) for (let i = 0; i < 3; i++) P.star(BX - 30 + i * 30, PY - 470 + d * 40 - i * 10, 10, '#fff');
  }],
  // 11 · advogado com segurança máxima
  [41.2, 45.9, 'SEGURANÇA MÁXIMA', t => ({ x: PX + 120, y: 520, z: 1.45, rx: PX, shake: shakeAt([42.85], 12) }), t => {
    A.quadro(t, BOARD);
    if (t > 42.8) A.grades(240, 1700, 120, 780, easeOut((t - 42.8) / .3));
    if (t > 42.6) A.sirene(PX + 640, 420, 1.2, t);
    prof(t, PX, PY, PS, [[0, 'orgulho'], [43.5, 'objecao'], [44.4, 'orgulho']], [[0, 'hips']], { turn: .2 });
    if (t > 42.9) { const k = back((t - 42.9) / .3); push(); translate(PX + 200, 250); scale(k); rotate(-.06); shape(rr(-330, -64, 660, 128, 14), { fill: '#f7f3ea', lw: 8 }); shape(rr(-310, -46, 620, 92, 10), { fill: 'rgba(0,0,0,0)', lw: 7, line: '#d1263a' }); text('SEGURANÇA MÁXIMA', 0, 4, { font: '400 50px Bungee', fill: '#d1263a' }); pop(); }
  }],
  // 12 · vai pro caralho
  [45.9, 47.9, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 560, z: 1, rx: pan([[0, PX], [46.5, 1500]], t) }), (t, u) => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'raiva']], [[0, 'point']], { turn: .35 });
    const k = c01((t - 46.4) / 1.4);
    A.standing({ x: lerp(BX, 2200, k), y: PY, s: 1, face: 1, t: twos(t), walk: k > 0 && k < 1 ? t * 9 : null, e: EXPR.choro, cap: 0, shine: 1, headDown: .6, armR: { h: [110, -220], pose: 'fist', ang: 1.3, cap: 1 } });
  }],
  // 13 · professor, explica o artigo da vaidade?
  [47.9, 51.2, 'SALA 101 · DIREITO PENAL', t => { const k = easeOut((t - 47.9) / .8); return { ...lerpCam({ x: 960, y: 540, z: 1 }, { x: 800, y: 560, z: 1.45 }, k), rx: 760 }; }, t => {
    sala(t, { bone: false, handUp: t > 48.0, alunaE: EXPR.orgulho, look: [-.3, -.4] });
  }],
  // 14 · ah, vadiagem?
  [51.2, 52.1, 'SALA 101 · DIREITO PENAL', t => ({ x: PX + 80, y: 520, z: 1.7, rx: PX }), t => {
    A.quadro(t, BOARD);
    prof(t, PX, PY, PS, [[0, 'confuso']], [[0, 'livro']], { turn: .2 });
  }],
  // 15 · vadiagem, isso
  [52.1, 53.6, 'SALA 101 · DIREITO PENAL', t => ({ x: 760, y: 600, z: 1.8, rx: 760 }), t => {
    sala(t, { bone: false, alunaE: { ...EXPR.orgulho, look: [0, -.3] }, look: [0, -.4] });
  }],
  // 16 · é o artigo jacaré, artigo 240
  [53.6, 60.25, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 540, z: 1, rx: pan([[0, PX], [56.6, 1300], [58.2, 960]], t), shake: shakeAt([57.5], 10) }), t => {
    A.quadro(t, [...BOARD, { s: 'VADIAGEM', x: 1240, y: 420, font: '800 90px "Baloo 2"', col: '#ffffff', k: c01((t - 54.0) / .6) }, t > 58.2 ? { s: 'ART. 240', x: 1240, y: 540, font: '800 96px "Baloo 2"', col: '#f5d65b', k: c01((t - 58.2) / .5) } : null]);
    prof(t, PX, PY, PS, [[0, 'orgulho'], [56.8, 'olharCamera'], [57.5, 'choque'], [58.2, 'orgulho']], [[0, 'livro'], [54.0, 'point'], [57.5, 'shrug'], [58.2, 'pointUp']], { turn: .35, semLivro: t > 57.5 });
    if (t > 56.6) {
      const k = easeOut((t - 56.6) / .8), ch = t > 57.3 ? Math.abs(Math.sin((t - 57.3) * 9)) : 0;
      A.jacare(lerp(2300, 1300, k), 860, 1.5, t, { chomp: ch });
      if (t > 57.5) A.livro(1300 + 340, 810 - Math.abs(Math.sin(t * 9)) * 10, .8, .2, 0);
      text('ARTIGO JACARÉ', 1380, 660, { font: '400 54px Bungee', fill: '#7cc463', outlineW: 10 });
    }
  }],
  // 17 · se você... (aponta pra aluna)
  [60.25, 63.5, 'SALA 101 · DIREITO PENAL', t => ({ x: 860, y: 560, z: 1.3, rx: 760 }), t => {
    sala(t, { bone: false, alunaE: t > 62.0 ? EXPR.vergonha : EXPR.neutro, look: [-.2, -.4] });
    if (t > 62.0) { push(); translate(760, 330); stroke([[0, -60], [0, 20]], 8); shape([[-20, 10], [20, 10], [0, 40]], { fill: INK_(), lw: 4 }); pop(); text('VOCÊ', 760, 240, { font: '400 50px Bungee', fill: '#fff', outlineW: 10 }); }
  }],
  // 18 · na madrugada com o namoradinho, bêbada → cadeia de 12 a 15 anos
  [63.5, 75.05, 'MADRUGADA · 3:47', t => ({ x: 960, y: 560, z: t > 70.2 ? 1.08 : 1, rx: 960, shake: shakeAt([70.9], 16) }), (t, u) => {
    T.bands(['#1b1640', '#231c52', '#2c2363'], -500, 760); T.bands(['#3b3a44', '#33323b'], 760, 1500);
    A.lua(1600, 180, 80);
    for (let i = 0; i < 12; i++) dot(100 + (i * 157) % 1700, 60 + (i * 89) % 300, 3, '#fff');
    // poste
    stroke([[300, 960], [300, 300]], 12); shape(rr(250, 270, 100, 40, 10), { fill: '#3b3a44', lw: 6 }); shape([[260, 310], [340, 310], [460, 960], [140, 960]], { fill: 'rgba(255,230,140,.18)', line: null });
    const drunk = t > 68.6, sway = drunk ? Math.sin(t * 3) * .12 : 0, walkX = 760 + Math.sin(t * .8) * 30;
    // aluna em pé (corpo simples) e o namoradinho
    push(); translate(walkX, 960); rotate(sway);
    shape(spline([[-70, 0], [-60, -200], [-80, -330], [80, -330], [60, -200], [70, 0]]), { fill: '#1f1c24', lw: 7 });
    push(); translate(0, -420); A.head({ ...ALUNA_P, e: drunk ? { ...EXPR.gargalhada, blush: 1 } : EXPR.orgulho, t: twos(t), talk: 0 }); pop();
    if (drunk) A.garrafa(110, -260, 1.1, -.5);
    pop();
    push(); translate(walkX + 230, 960); rotate(sway * -.8);
    shape(spline([[-80, 0], [-76, -200], [-90, -340], [90, -340], [76, -200], [80, 0]]), { fill: '#e0603f', lw: 7 });
    push(); translate(0, -430); A.head({ ...FIG.short1, e: drunk ? { ...EXPR.gargalhada, blush: 1 } : EXPR.orgulho, t: twos(t) }); pop();
    pop();
    if (t > 66.4 && t < 70.2) for (let i = 0; i < 3; i++) { const ph = (t * .7 + i / 3) % 1; shape(spline([[0, 12], [-20, -6], [-12, -20], [0, -10], [12, -20], [20, -6]]).map(p => [p[0] + walkX + 115 + Math.sin(i * 2 + t) * 30, p[1] + 500 - ph * 200]), { fill: '#ff4f8a', lw: 5, alpha: 1 - ph }); }
    if (t > 66.6) text('NAMORADINHO', walkX + 230, 420, { font: '400 40px Bungee', fill: '#ffb3e6', outlineW: 9 });
    if (drunk) { const ph = (t * 1.5) % 1; text('HIC!', walkX - 100, 480 - ph * 80, { font: '400 50px Bungee', fill: '#f5d65b', outlineW: 9, rot: -.2 }); }
    if (t > 70.85) {
      A.grades(300, 1600, 160, 980, easeOut((t - 70.85) / .25));
      const k = back((t - 71.8) / .3);
      if (k > 0) { push(); translate(960, 260); scale(k); shape(rr(-330, -90, 660, 180, 20), { fill: '#f7f3ea', lw: 8 }); text(t < 73.3 ? '12 ANOS...' : '12 A 15 ANOS', 0, 6, { font: '400 76px Bungee', fill: '#d1263a' }); pop(); }
    }
  }],
  // 19 · andando na rua sem fazer nada
  [75.05, 78.7, 'RUA · SEGUNDA, 14H', t => ({ x: 960, y: 540, z: 1, rx: pan([[0, 600], [75.1, 600]], t) + (t - 75.05) * 160 * (REELS ? 1 : 0) }), (t, u) => {
    T.bands(['#9fd6f2', '#b6e0f5'], -500, 700); T.bands(['#c9c2b4', '#bab3a5'], 700, 860); T.bands(['#55545c', '#4b4a52'], 860, 1500);
    for (let i = 0; i < 4; i++) shape(rect(80 + i * 480, 260 + (i % 2) * 60, 360, 440 - (i % 2) * 60), { fill: ['#e8b07a', '#c9d6e8', '#f2d27a', '#d8a4b8'][i], lw: 7, shade: () => { for (let w = 0; w < 6; w++) shape(rect(110 + i * 480 + (w % 3) * 110, 300 + (i % 2) * 60 + Math.floor(w / 3) * 140, 80, 100), { fill: '#bfe3f5', lw: 5 }); } });
    const x = 500 + u * 160;
    A.standing({ x, y: 900, s: .9, face: 1, t: twos(t), walk: t * 6, e: { ...EXPR.tedio, m: { o: .15, w: .4, sm: .2 } }, cap: 0, shine: 1, armL: { h: [-60, -230], pose: 'fist', ang: 1 }, armR: { h: [60, -230], pose: 'fist', ang: 2 } });
    P.notes(x + 40, 400, t, 3, '#2f7ad1', 120);
    text('fiu fiu ♪', x + 120, 330, { font: '800 40px "Baloo 2"', fill: '#2f7ad1' });
    text('SEM FAZER NADA', 960, 160, { font: '400 64px Bungee', fill: '#fff', outlineW: 10 });
  }],
  // 20 · não trabalha, não estuda... não carrega areia
  [78.7, 84.35, 'SALA 101 · DIREITO PENAL', t => ({ x: 960, y: 380, z: 1.25, rx: pan([[0, 760], [81.6, 1160]], t) }), t => {
    A.quadro(t, [], { mesa: false });
    const IC = [['trabalho', 78.9, 560, 300], ['estudo', 79.6, 960, 300], ['escola', 80.4, 1360, 300], ['pao', 81.9, 560, 500], ['pedra', 83.2, 960, 500], ['areia', 83.9, 1360, 500]];
    for (const [kind, t0, x, y] of IC) A.icone(x, y, .8, kind, back((t - t0) / .25), c01((t - t0 - .25) / .3));
  }],
  // 21 · enquadrado na vadiagem
  [84.35, DUR + .1, 'RUA · SEGUNDA, 14H', t => ({ x: 960, y: 560, z: 1 + (t - 84.35) * .06, rx: 960, shake: shakeAt([86.6], 18) }), t => {
    T.bands(['#9fd6f2', '#b6e0f5'], -500, 700); T.bands(['#c9c2b4', '#bab3a5'], 700, 860); T.bands(['#55545c', '#4b4a52'], 860, 1500);
    A.standing({ x: 960, y: 900, s: 1, t: twos(t), e: t < 86.3 ? { ...EXPR.tedio, look: [.3, .3] } : EXPR.choque, cap: 0, shine: 1, armL: { h: [-80, -230], pose: 'fist', ang: 1 }, armR: { h: [80, -230], pose: 'fist', ang: 2 } });
    if (t > 85.9) A.moldura(960, 960, 440, 760, easeOut((t - 85.9) / .7), 'VADIAGEM');
    if (t > 84.5 && t < 86.0) text('NADA...', 960, 200, { font: '400 64px Bungee', fill: '#fff', outlineW: 10 });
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
  g.fillStyle = '#9ff3c4'; g.fillText(str + (Math.floor(t * 3) % 2 ? '_' : ''), x, y);
}

function render(t) {
  T.frame(t);
  const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
  const s = SHOTS.find(x => t >= x[0] && t < x[1]) || SHOTS[SHOTS.length - 1];
  T.reset(); camera(s[3](t), t);
  s[4](t, t - s[0]);
  tag(t, s); subtitle(t);
}

// ——— eventos de som ———
const EV = [];
const add = (t, type, gain = 1) => EV.push({ t, type, gain });
add(2.1, 'sting', .5); add(3.45, 'whoosh'); add(3.9, 'pop'); add(4.6, 'boing', .5); add(5.8, 'swish', .6);
add(8.2, 'whoosh'); add(8.4, 'plane'); add(9.3, 'pop');
add(10.95, 'whoosh', .6); add(14.2, 'pop'); add(14.6, 'creak', .5); add(16.0, 'whoosh', .6);
for (let i = 0; i < 6; i++) add(16.1 + i * .35, 'step', .6);
add(21.9, 'boing', .5); add(27.4, 'pop'); add(29.7, 'pop'); add(31.4, 'whoosh', .6); add(32.2, 'swish', .5); add(33.8, 'chalk');
add(36.3, 'sting', .6); add(36.9, 'swish', .6); add(37.3, 'ding');
add(38.6, 'slip', .3); add(42.6, 'siren', .7); add(42.85, 'slam'); add(42.9, 'stamp', .8);
for (let i = 0; i < 4; i++) add(46.5 + i * .35, 'step', .5);
add(48.0, 'pop', .4); add(54.0, 'chalk'); add(56.6, 'whoosh'); for (let i = 0; i < 5; i++) add(57.35 + i * .35, 'chomp', .8); add(58.2, 'chalk');
add(62.0, 'pop', .5); add(63.5, 'whoosh'); add(69.4, 'hic'); add(69.9, 'hic', .8); add(70.85, 'slam'); add(71.8, 'stamp', .7); add(73.3, 'pop', .6);
add(75.05, 'whoosh'); add(76.0, 'whistle', .6);
for (const t0 of [78.9, 79.6, 80.4, 81.9, 83.2, 83.9]) { add(t0, 'pop', .6); add(t0 + .25, 'scratch', .6); }
add(84.35, 'whoosh', .6); add(85.9, 'whoosh', .8); add(86.6, 'thud'); add(86.65, 'crash', .5);

window.render = render; window.DUR = DUR; window.EV = EV; window.SUBS = SUBS;
Promise.all([fetch('lip.json').then(r => r.json()).then(j => { LIP = j; }), document.fonts.load('800 20px "Baloo 2"'), document.fonts.load('20px Bungee'), document.fonts.load('20px VT323')]).then(() => { window.READY = true; });
