import { getProfile, hasData } from './fill.js';

const $ = (id) => document.getElementById(id);

function show(title, detail = '', { missing = [], code = '' } = {}) {
  $('title').textContent = title;
  $('detail').textContent = detail;
  $('code').textContent = code;
  $('code').hidden = !code;
  $('missing').replaceChildren(...missing.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
}

async function ask(type, data) {
  const res = await chrome.runtime.sendMessage({ type, ...data });
  if (!res || res.failed) throw new Error(res?.failed);
  return res.value;
}

const CODE_ERRORS = {
  'no-email': ['Falta o seu e-mail', 'Cadastre seu e-mail em "Editar meus dados".'],
  'no-login': ['Não consegui abrir seu e-mail', 'Entre no seu Outlook ou Gmail neste Chrome e tente de novo.'],
  'no-list': ['Não consegui ler seu e-mail', 'Abra outlook.live.com numa aba, espere os e-mails aparecerem, deixe a aba aberta e tente de novo.'],
  unsupported: ['E-mail não suportado', 'Por enquanto só funciona com Outlook, Hotmail e Gmail.'],
  'other-account': ['O e-mail aberto é de outra conta', 'Entre com o e-mail que você cadastrou e tente de novo.'],
  timeout: ['O código não chegou', 'Só uso e-mails dos últimos 2 minutos. Peça um código novo no site e tente outra vez.'],
};

async function searchCode(tabId, host, length) {
  show('Procurando o código no seu e-mail…', 'Olho os 3 primeiros e-mails de cada pasta. Pode levar até 1 minuto e meio. Se fechar esta janela, continuo procurando.');
  const hit = await ask('findCode', { tabId, host, length });
  if (hit.error) return show(...CODE_ERRORS[hit.error]);
  if (hit.filled) return show('Código preenchido', `Enviado por ${hit.from}. Estava em ${hit.folder}.`, { code: hit.code });
  if (hit.match) return show('Achei o código, mas não consegui preencher', 'Digite no site:', { code: hit.code });
  show('Este código é deste site?', `Quem enviou foi ${hit.from} (em ${hit.folder}), e você está em ${host}. Se não reconhecer, não use.`, { code: hit.code });
  $('use').hidden = false;
  $('use').onclick = async () => {
    $('use').hidden = true;
    const ok = await ask('useCode', { tabId, host, code: hit.code }).catch(() => false);
    show(ok ? 'Código preenchido' : 'Não consegui preencher', ok ? '' : 'Digite no site:', { code: hit.code });
  };
}

const NOT_BY_MAIL = {
  phone: ['Este código foi para o seu celular', 'Veja o SMS ou WhatsApp e digite no site. Só consigo ler códigos enviados por e-mail.'],
  app: ['Este código está no seu aplicativo', 'Abra o aplicativo que gera o código e digite no site.'],
};

function offerSearch(tabId, host, length) {
  $('find').hidden = false;
  $('find').onclick = async () => {
    $('find').hidden = $('again').hidden = true;
    await searchCode(tabId, host, length).catch(() => show('Não consegui procurar o código', 'Tente de novo.'));
    $('again').hidden = false;
  };
}

async function fill() {
  $('again').hidden = $('use').hidden = $('find').hidden = true;
  const profile = await getProfile();
  if (!hasData(profile)) {
    $('edit').textContent = 'Cadastrar meus dados';
    $('edit').className = 'go';
    return show('Cadastre seus dados primeiro', 'É só uma vez. Depois, um clique no ícone preenche a página.');
  }
  show('Analisando a página…');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const { filled, missing, code, connected, host } = await ask('fill', { tabId: tab.id });
    const n = filled.length;
    if (code && NOT_BY_MAIL[code.channel]) {
      show(...NOT_BY_MAIL[code.channel]);
      if (connected) offerSearch(tab.id, host, code.length);
    } else if (code && connected) {
      await searchCode(tab.id, host, code.length);
    } else if (code && !n) {
      show('Esta página pede um código', 'Para eu buscar no seu e-mail, conecte-o em "Editar meus dados".');
    } else {
      const title = n ? `${n} ${n === 1 ? 'campo preenchido' : 'campos preenchidos'}` : 'Nenhum campo para preencher';
      const detail = missing.length
        ? 'A página também pede dados que você ainda não cadastrou:'
        : n ? 'Confira antes de enviar o formulário.' : 'Não achei campos vazios que eu reconheça nesta página.';
      show(title, detail, { missing });
      if (!n && connected) offerSearch(tab.id, host, 0); // telas de código que a extensão não reconheceu
    }
    $('again').hidden = false;
  } catch {
    show('Não consigo preencher aqui', 'O Chrome bloqueia extensões em algumas páginas, como as configurações do navegador e a Chrome Web Store.');
  }
}

$('again').onclick = fill;
$('edit').onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };
fill();
