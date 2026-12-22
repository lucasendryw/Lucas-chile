// Funções puras: achar o código no texto e comparar remetente com site.

const KEYWORD = /c[oó]digo|\bcod\b|\bcode\b|verifica|verify|\botp\b|\bpin\b|\btoken\b|passcode|password|\bsenha\b|\bchave\b|\bclave\b|valida[cç][aã]o|autentica[cç][aã]o|d[ií]gitos|one.time/gi;
// Usadas só quando não há nenhuma das anteriores: "Use 482190 para entrar".
const WEAK_KEYWORD = /\b(use|utilize|digite|insira|informe|enter|confirm\w*|acess\w*|entrar|login)\b/gi;
// Números que não são o código: pedido, protocolo, valor, telefone...
const OTHER_NUMBER = /(pedido|protocolo|order|nota|fatura|matr[ií]cula|contrato|cpf|cnpj|cep|telefone|ligue|ramal|cliente|ticket|chamado|n[ºo°]\.?|R\$|final|terminad[oa] em|ending in)\W{0,4}(n[ºo°.]*\W{0,2}|n[uú]mero\W{0,2}|de\W)?$/i;

// Mais aberto que KEYWORD: o assunto nem sempre fala em código.
export const looksLikeCodeMail = (text) => /c[oó]digo|\bcode\b|verif|valid|confirm|autentic|\botp\b|\bpin\b|token|passcode|senha|password|chave|ativ(e|ar|a[cç])|activat|acess|login|log in|sign.?in|cadastro/i.test(text);

// length: quantidade de caracteres que o site espera, quando dá para saber.
export function extractCode(text, length = 0) {
  return pick(text, length, KEYWORD) ?? pick(text, length, WEAK_KEYWORD);
}

function pick(text, length, keyword) {
  const words = [...text.matchAll(keyword)].map((m) => [m.index, m.index + m[0].length]);
  if (!words.length) return null;

  const found = [];
  // 123456 | 123 456 | 123-456 | 1 2 3 4 5 6 | A1B2C3 | ABC-1D2 | logo após "código:", também x7k2p9 e KDJFHE.
  const re = /(?<![\w.,/:@#&=%$-]|R\$ ?)(?:G-)?(\d{3}[ -]\d{3}|\d(?:\s\d){3,7}|\d{4,8}|(?=[A-Z-]*\d)(?=[\d-]*[A-Z])(?:[A-Z0-9]{3}-[A-Z0-9]{3}|[A-Z0-9]{4,8})|(?<=[:\n]\s*)(?:(?=[a-zA-Z]*\d)(?=\d*[a-zA-Z])[a-zA-Z0-9]{5,8}|[A-Z]{5,8}))(?![\w@%/=]|[-.,:]\d)/g;
  for (const m of text.matchAll(re)) {
    const code = m[1].replace(/[\s-]/g, '');
    if (length && code.length !== length) continue;
    const start = m.index;
    const end = start + m[0].length;
    let distance = Infinity;
    for (const [a, b] of words) {
      if (b <= start) distance = Math.min(distance, start - b);
      else if (a >= end) distance = Math.min(distance, (a - end) * 1.5); // o normal é o código vir depois
    }
    if (distance > 250) continue;
    let score = 250 - distance;
    if (code.length === 6) score += 40;
    if (/^\s*$/.test(text.slice(0, start).split('\n').at(-1)) && /^\s*(\n|$)/.test(text.slice(end))) score += 80; // sozinho na linha
    if (/^(19|20)\d\d$/.test(code)) score -= 150; // provavelmente um ano
    if (OTHER_NUMBER.test(text.slice(Math.max(0, start - 30), start))) score -= 400;
    if (/[a-z]/i.test(code)) score -= 20;
    if (!/\d/.test(code)) score = distance <= 6 ? score - 100 : -1; // só letras: pode ser uma palavra
    if (/[a-z]/.test(code) && distance > 12) score = -1;
    if (score > 0) found.push({ code, score });
  }
  return found.sort((a, b) => b.score - a.score)[0]?.code ?? null;
}

const SECOND_LEVEL = new Set(['com', 'net', 'org', 'gov', 'edu', 'co', 'ac', 'ind', 'jus', 'leg', 'blog', 'art', 'eco', 'app', 'emp', 'tv']);
// Hospedagens onde cada subdomínio pertence a uma pessoa diferente.
const SHARED_HOSTS = ['github.io', 'vercel.app', 'netlify.app', 'herokuapp.com', 'web.app', 'firebaseapp.com', 'pages.dev', 'workers.dev', 'onrender.com', 'myshopify.com', 'blogspot.com', 'wixsite.com', 'lovable.app'];

export function mainDomain(host) {
  const parts = host.toLowerCase().replace(/\.$/, '').split('.');
  if (parts.length < 2) return '';
  const last2 = parts.slice(-2).join('.');
  const three = SHARED_HOSTS.includes(last2) || (parts.at(-1).length === 2 && SECOND_LEVEL.has(parts.at(-2)));
  if (three && parts.length < 3) return '';
  return parts.slice(three ? -3 : -2).join('.');
}

// Só o endereço conta: o nome exibido do remetente pode ser qualquer coisa.
export function senderMatchesSite(email, host) {
  const domain = mainDomain(email.split('@').pop() || '');
  return !!domain && domain === mainDomain(host);
}
