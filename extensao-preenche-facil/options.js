import { getProfile } from './fill.js';

const form = document.getElementById('form');
const status = document.getElementById('status');
const digits = (s) => s.replace(/\D/g, '');

for (const uf of 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')) {
  form.estado.add(new Option(uf, uf));
}

// Aplica um molde como "000.000.000-00" aos dígitos digitados.
function mask(value, template) {
  const d = [...digits(value)];
  let out = '';
  for (const ch of template) {
    if (!d.length) break;
    out += ch === '0' ? d.shift() : ch;
  }
  return out;
}
// Tira o 55 do Brasil quando o número é colado com o código do país.
const phoneDigits = (v) => { const d = digits(v); return d.length > 11 && d.startsWith('55') ? d.slice(2) : d; };
const MASKS = {
  cpf: (v) => mask(v, '000.000.000-00'),
  cnpj: (v) => mask(v, '00.000.000/0000-00'),
  cep: (v) => mask(v, '00000-000'),
  telefone: (v) => mask(phoneDigits(v), phoneDigits(v).length > 10 ? '(00) 00000-0000' : '(00) 0000-0000'),
};
for (const [name, apply] of Object.entries(MASKS)) {
  form[name].addEventListener('input', (e) => {
    const el = e.target;
    if (el.selectionStart === el.value.length) el.value = apply(el.value); // não atrapalha edição no meio
  });
  form[name].addEventListener('change', (e) => { e.target.value = apply(e.target.value); });
}

function validCpf(v) {
  const d = digits(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  return [9, 10].every((n) => {
    const sum = [...d.slice(0, n)].reduce((s, c, i) => s + c * (n + 1 - i), 0);
    return ((sum * 10) % 11) % 10 === +d[n];
  });
}
const CHECKS = {
  cpf: (v) => validCpf(v) || 'CPF inválido. Confira os números.',
  cnpj: (v) => digits(v).length === 14 || 'O CNPJ precisa ter 14 números.',
  cep: (v) => digits(v).length === 8 || 'O CEP precisa ter 8 números.',
  telefone: (v) => [10, 11].includes(digits(v).length) || 'Digite o DDD e o número.',
  email: () => form.email.validity.valid || 'E-mail inválido.',
};

form.addEventListener('input', () => { status.textContent = ''; });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  let firstBad = null;
  for (const [name, check] of Object.entries(CHECKS)) {
    const el = form[name];
    if (MASKS[name]) el.value = MASKS[name](el.value);
    const result = el.value ? check(el.value) : true;
    el.parentElement.querySelector('.error').textContent = result === true ? '' : result;
    if (result !== true) firstBad ??= el;
  }
  if (firstBad) {
    firstBad.focus();
    status.textContent = 'Não salvei: corrija o campo indicado.';
    return;
  }
  const profile = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  await chrome.storage.local.set({ profile });
  status.textContent = 'Dados salvos.';
});

document.getElementById('clear').onclick = async () => {
  if (!confirm('Apagar todos os seus dados desta extensão?')) return;
  await chrome.storage.local.remove('profile');
  form.reset();
  status.textContent = 'Dados apagados.';
};

for (const [k, v] of Object.entries(await getProfile())) if (form.elements[k]) form.elements[k].value = v;
