import { getProfile, hasData, fillTab } from './fill.js';

const $ = (id) => document.getElementById(id);

function show(title, detail = '', missing = []) {
  $('title').textContent = title;
  $('detail').textContent = detail;
  $('missing').replaceChildren(...missing.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
}

async function fill() {
  $('again').hidden = true;
  const profile = await getProfile();
  if (!hasData(profile)) {
    $('edit').textContent = 'Cadastrar meus dados';
    $('edit').className = 'go';
    return show('Cadastre seus dados primeiro', 'É só uma vez. Depois, um clique no ícone preenche a página.');
  }
  show('Analisando a página…');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const { filled, missing } = await fillTab(tab.id, profile);
    const n = filled.length;
    const title = n ? `${n} ${n === 1 ? 'campo preenchido' : 'campos preenchidos'}` : 'Nenhum campo para preencher';
    const detail = missing.length
      ? 'A página também pede dados que você ainda não cadastrou:'
      : n ? 'Confira antes de enviar o formulário.' : 'Não achei campos vazios que eu reconheça nesta página.';
    show(title, detail, missing);
    $('again').hidden = false;
  } catch {
    show('Não consigo preencher aqui', 'O Chrome bloqueia extensões em algumas páginas, como as configurações do navegador e a Chrome Web Store.');
  }
}

$('again').onclick = fill;
$('edit').onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };
fill();
