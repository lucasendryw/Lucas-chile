// Funções puras: achar o código no texto e comparar remetente com site.

const KEYWORD = /c[oó]digo|\bcode\b|verifica|verify|\botp\b|\bpin\b|\btoken\b|passcode|\bsenha\b|valida[cç][aã]o|one.time/gi;

// Mais aberto que KEYWORD: o assunto nem sempre fala em código.
export const looksLikeCodeMail = (text) => /c[oó]digo|\bcode\b|verif|confirm|\botp\b|\bpin\b|token|passcode|senha|password|ativ(e|ar|a[cç])|activat|acess|login|log in|sign.?in|cadastro/i.test(text);

// length: quantidade de caracteres que o site espera, quando dá para saber.
export function extractCode(text, length = 0) {
  const words = [...text.matchAll(KEYWORD)].map((m) => [m.index, m.index + m[0].length]);
  if (!words.length) return null;

  const found = [];
  // 123456, 123 456, 123-456 e códigos com letras maiúsculas e números (A1B2C3).
  const re = /(?<![\w.,/:@#&=%$-]|R\$ ?)(?:G-)?(\d{3}[ -]\d{3}|\d{4,8}|(?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{5,8})(?![\w@%/=]|[-.,:]\d)/g;
  for (const m of text.matchAll(re)) {
    const code = m[1].replace(/[ -]/g, '');
    if (length && code.length !== length) continue;
    const start = m.index;
    const end = start + m[0].length;
    let distance = Infinity;
    for (const [a, b] of words) {
      if (b <= start) distance = Math.min(distance, start - b);
      else if (a >= end) distance = Math.min(distance, (a - end) * 1.5); // o normal é o código vir depois
    }
    if (distance > 200) continue;
    let score = 200 - distance;
    if (code.length === 6) score += 40;
    if (/^(19|20)\d\d$/.test(code)) score -= 120; // provavelmente um ano
    if (/[A-Z]/.test(code)) score -= 20;
    found.push({ code, score });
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
