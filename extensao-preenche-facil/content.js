// Roda na página somente quando o usuário aciona a extensão.
// Descobre o que cada campo pede e preenche. Nunca envia o formulário.
(() => {
  if (globalThis.__preencheFacil) return;

  // ---------- Texto ----------
  const norm = (s) =>
    String(s ?? '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/([a-z])(\d)/g, '$1 $2')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\b(obrigatorio|opcional|required|optional)\b/g, ' ')
      .replace(/\b(txt|inp|input|fld|field|campo|edt)(?=[a-z ])/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const digits = (s) => String(s ?? '').replace(/\D/g, '');

  // ---------- Regras ----------
  // Se qualquer sinal do campo bater aqui, ele nunca é preenchido.
  const NEVER = /\b(senha|password|passwd|pwd|pin|token|captcha|otp|cvv|cvc|csc|cartao|card|cc|validade|expiry|cupom|coupon|voucher|promo\w*|busca|buscar|search|pesquisa\w*|agencia|conta bancaria|pix|site|website|url|username|user name|nome (de )?usuario|codigo (de )?(verificacao|seguranca|confirmacao|indicacao))\b/;
  // Dados de outra pessoa.
  const OTHER_PERSON = /\b(pai|father|conjuge|esposa|marido|spouse|dependente|responsavel|amigo|amiga|friend|indicacao|indicado|emergencia|emergency|fiador|destinatario|presenteado|filho|filha|filhos|crianca)\b/;
  const MOTHER = /\b(mae|mother|filiacao 1)\b/;

  // A ordem importa: do mais específico para o mais genérico.
  const RULES = [
    ['email', /\b(e ?mail|correio eletronico)s?\b/],
    ['cpf', /\bcpf\b|cadastro de pessoa fisica/],
    ['cnpj', /\bcnpj\b/],
    [null, /\b(orgao|emissor|expedidor|emissao|expedicao)\b/],
    ['rg', /\b(rg|identidade)\b/],
    ['nascimento', /\b(data ?(de ?)?nasc\w*|dt ?(de ?)?nasc\w*|nascimento|nasc|birth ?(date|day)?|date of birth|dob|aniversario)\b/],
    ['estadoCivil', /\b(estado ?civil|marital)\b/],
    ['sexo', /\b(sexo|genero|gender|sex)\b/],
    ['ddi', /\b(ddi|codigo (do )?pais|country code|phone country)\b/],
    ['ddd', /\b(ddd|area code|codigo (de )?area)\b/],
    ['telefone', /\b(telefone|celular|cel|tel|fone|whats ?app|zap|phone|mobile|cellphone)\b/],
    ['empresa', /\b(empresa|razao social|nome fantasia|company|organization|organizacao)\b/],
    ['profissao', /\b(profissao|ocupacao|cargo|occupation|job title)\b/],
    ['cep', /\b(cep|zip|zip ?code|postal ?code|postcode|codigo postal)\b/],
    ['complemento', /\b(complemento|compl|apartamento|apto|apt|suite|address (line )?2|endereco 2)\b/],
    ['numero', /^(numero|num|nro|nr|no|n)$|\b(numero|num|nro|number|n)\b.*\b(endereco|casa|imovel|residencia|residencial|predio|address|house|street)\b(?!.*\b(telefone|phone)\b)|\b(endereco|casa|imovel|residencia|address|house|street|end)\b.*\b(numero|num|nro|number)\b/],
    ['bairro', /\b(bairro|neighbou?rhood|district|distrito)\b/],
    ['cidade', /\b(cidade|municipio|city|town|localidade)\b/],
    ['estado', /\b(estado|uf|state|province|provincia)\b/],
    ['pais', /\b(pais|country)\b/],
    ['nacionalidade', /\b(nacionalidade|nationality)\b/],
    ['endereco', /\b(endereco|logradouro|rua|avenida|address|street|address (line )?1)\b/],
    ['nome', /\b(nome ?completo|full ?name|nome e sobrenome|first and last name)\b/],
    ['primeiroNome', /\b(primeiro ?nome|first ?name|given ?name|fname)\b/],
    ['sobrenome', /\b(sobrenome|ultimo ?nome|last ?name|surname|family ?name|lname)\b/],
    [null, /\b(nome|name) (d[aoe]s?|of) (?!(o |a )?(cliente|titular|aluno|aluna|participante|candidato|candidata|comprador|passageiro|hospede|paciente|solicitante|usuario)\b)/],
    [null, /\b(produto|product|pet|curso|escola|projeto|project|file|arquivo|domain|dominio|event|evento)\b/],
    ['nome', /\b(nome|name)\b/],
  ];

  // ---------- Regras do código de verificação ----------
  // Os sites chamam o código de muitos nomes. Aqui ficam os que bastam por si sós...
  const CODE_PURPOSE = '(verificacao|verificar|verificador|validacao|validar|validador|confirmacao|confirmar|autenticacao|autorizacao|ativacao|liberacao|temporari[ao]|provisori[ao]|uso unico|acesso unico|dinamic[ao]|recebid[ao]|enviad[ao]|verificacion|validacion|confirmacion)';
  const CODE_SURE = new RegExp([
    `\\b(codigo|cod|senha|chave|numero|token|pin|clave|contrasena)( (de|do|da|para|que|foi|voce|unico|numerico)){0,3} ${CODE_PURPOSE}\\b`,
    '\\b(codigo|cod) (de )?(acesso|login|seguranca|sms|e ?mail|whats ?app|autenticador|unico|\\d+ digitos)\\b',
    '\\b(verification|security|confirmation|confirm|login|access|auth\\w*|activation|validation|one time|temporary|sms|e ?mail|2 ?fa|mfa|\\d digit) (code|pin|token|passcode)\\b',
    '\\b(one time|temporary|verification) (password|pass)\\b',
    '\\b(otp|totp|2 ?fa|mfa|passcode|two factor)\\b',
    '\\b(codigo|cod|senha|token|chave)(de)?(verificacao|validacao|confirmacao|acesso|seguranca|ativacao|email|sms|otp)\\b(?<!senhade?(acesso|seguranca))',
    '\\b(verification|verify|confirmation|security|auth|otp|sms|email|login)(code|token|pin)\\b',
    '\\b(\\d|quatro|cinco|seis|oito|four|six) (digitos|digits)\\b',
  ].join('|'));
  // ...e estes são vagos: só valem se a página falar de verificação ou de envio.
  const CODE_VAGUE = /\b(codigo|cod|code|token|clave)\b/;
  const ABOUT_CODES = /verific|valida[cr]|confirm|autentic|enviamos|enviad|reenvi|verif|sent (you|to|a)|resend|codigo de (acesso|seguranca)/;
  const NOT_CODE = /\b(postal|zip|cep|area|pais|country|ddd|ddi|cartao|card|cvv|cvc|csc|cupom|coupon|promo\w*|desconto|discount|voucher|convite|invite|indicacao|referral|produto|product|barras|cliente|rastreio|rastreamento|tracking|banco|agencia|backup|recuperacao|recovery|captcha|imagem|busca|buscar|search|pesquisa\w*|cpf|cnpj|rg|contrato|matricula|pedido|turma|imovel|vaga)\b/;
  const REAL_PASSWORD = /\b(nova|novo|new|crie|criar|cadastre|create|choose|escolha|atual|current|repita|repetir|repeat|confirme|confirm|confirmar) (a |o |sua |seu |uma |um |your |a )?(\w+ )?(senha|password|pin)\b/;
  // Frase da página avisando que algo foi enviado.
  const NOUN = '(codigo|\\bcode\\b|senha|password|passcode|token|\\bpin\\b|chave|clave|digitos|digits|numero de)';
  const SENT_VERB = '(enviamos|enviad[ao]|enviou|envio d|mandamos|mandou|encaminhamos|recebeu|recebid[ao]|recebera|chegou|\\bsent\\b|emailed|texted|receive|hemos enviado)';
  const SENT = new RegExp(`${SENT_VERB}[^.!?]{0,110}${NOUN}|${NOUN}[^.!?]{0,110}${SENT_VERB}`);
  const RESET = /esquec|redefin|forgot|reset|\blink\b|nova senha/;
  const CHANNELS = [
    ['email', /e-?mail|caixa de entrada|\binbox\b|correo|[\w*]@[\w*]/],
    ['phone', /\bsms\b|whats ?app|celular|telefone|torpedo|mensagem de texto|text message|\bphone\b|mobile|ligacao/],
    ['app', /autenticador|authenticator|\bitoken\b|gerado (no|pelo) (app|aplicativo)|(no|pelo) (seu )?(app|aplicativo)\b/],
  ];

  const AUTOCOMPLETE = {
    name: 'nome', 'given-name': 'primeiroNome', 'family-name': 'sobrenome', email: 'email',
    tel: 'telefone', 'tel-national': 'telefone', 'tel-local': 'telefoneLocal',
    'tel-area-code': 'ddd', 'tel-country-code': 'ddi',
    bday: 'nascimento', 'bday-day': 'nascDia', 'bday-month': 'nascMes', 'bday-year': 'nascAno',
    sex: 'sexo', organization: 'empresa', 'organization-title': 'profissao',
    'postal-code': 'cep', 'street-address': 'endereco', 'address-line1': 'endereco',
    'address-line2': 'complemento', 'address-level1': 'estado', 'address-level2': 'cidade',
    'address-level3': 'bairro', country: 'pais', 'country-name': 'pais',
  };

  const NAMES = {
    nome: 'Nome', primeiroNome: 'Nome', sobrenome: 'Sobrenome', nomeMae: 'Nome da mãe', email: 'E-mail',
    cpf: 'CPF', rg: 'RG', cnpj: 'CNPJ', nascimento: 'Data de nascimento', nascDia: 'Data de nascimento',
    nascMes: 'Data de nascimento', nascAno: 'Data de nascimento', sexo: 'Sexo', estadoCivil: 'Estado civil',
    nacionalidade: 'Nacionalidade', profissao: 'Profissão', empresa: 'Empresa', ddi: 'Código do país',
    ddd: 'DDD', telefone: 'Telefone', telefoneLocal: 'Telefone', cep: 'CEP', endereco: 'Endereço',
    numero: 'Número', complemento: 'Complemento', bairro: 'Bairro', cidade: 'Cidade', estado: 'Estado', pais: 'País',
  };

  const UFS = {
    AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
    ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul',
    MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí',
    RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima',
    SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
  };
  const MONTHS = [
    ['Janeiro', 'January'], ['Fevereiro', 'February'], ['Março', 'March'], ['Abril', 'April'], ['Maio', 'May'],
    ['Junho', 'June'], ['Julho', 'July'], ['Agosto', 'August'], ['Setembro', 'September'],
    ['Outubro', 'October'], ['Novembro', 'November'], ['Dezembro', 'December'],
  ];
  const SEX = {
    masculino: ['Masculino', 'Homem', 'Male', 'Man', 'M'],
    feminino: ['Feminino', 'Mulher', 'Female', 'Woman', 'F'],
    outro: ['Outro', 'Outros', 'Não binário', 'Other'],
  };
  const MARITAL = {
    solteiro: ['Solteiro(a)', 'Solteiro', 'Solteira', 'Single'],
    casado: ['Casado(a)', 'Casado', 'Casada', 'Married'],
    divorciado: ['Divorciado(a)', 'Divorciado', 'Divorciada', 'Divorced'],
    viuvo: ['Viúvo(a)', 'Viúvo', 'Viúva', 'Widowed'],
    uniao: ['União estável'],
  };

  // ---------- Leitura da página ----------
  function collect(root = document, out = []) {
    for (const el of root.querySelectorAll('*')) {
      if (el.matches('input, select, textarea')) out.push(el);
      if (el.shadowRoot) collect(el.shadowRoot, out);
    }
    return out;
  }

  const IGNORED_TYPES = new Set(['hidden', 'password', 'submit', 'button', 'reset', 'image', 'file', 'checkbox', 'search', 'range', 'color', 'url']);

  // Campos invisíveis são ignorados: podem ser armadilha para capturar dados.
  function visible(el) {
    if (el.closest('[aria-hidden="true"], [inert]')) return false;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (r.right + scrollX <= 0 || r.bottom + scrollY <= 0) return false;
    const cs = getComputedStyle(el);
    return !/inset\((50|100)%/.test(cs.clipPath) && !/^rect\(0px,? 0px,? 0px,? 0px\)$/.test(cs.clip);
  }

  const usable = (el, allowPassword = false) => {
    if (el.disabled || el.readOnly) return false;
    if (IGNORED_TYPES.has(el.type) && !(allowPassword && el.type === 'password')) return false;
    // Botões de opção costumam ser escondidos e desenhados pelo rótulo.
    if (el.type === 'radio') return visible(el) || [...(el.labels || [])].some(visible);
    return visible(el);
  };

  // Texto de um elemento sem as opções de listas nem scripts.
  function textOf(node) {
    if (!node) return '';
    const copy = node.cloneNode(true);
    if (copy.nodeType === 1) copy.querySelectorAll('select, option, script, style, textarea, button').forEach((n) => n.remove());
    return copy.textContent.trim();
  }

  const byIds = (el, attr) =>
    (el.getAttribute(attr) || '').split(/\s+/).filter(Boolean)
      .map((id) => textOf(el.getRootNode().getElementById?.(id))).join(' ');

  // Texto próximo, para sites que não associam rótulo ao campo.
  function nearby(el) {
    let node = el;
    for (let i = 0; i < 4 && node.parentElement && node !== document.body; i++) {
      for (let prev = node.previousSibling; prev; prev = prev.previousSibling) {
        if (prev.nodeType === 1 && (prev.matches('input, select, textarea') || prev.querySelector('input, select, textarea'))) return '';
        if (prev.nodeType !== 1 && prev.nodeType !== 3) continue;
        const t = textOf(prev);
        if (t) return t.length <= 60 ? t : '';
      }
      node = node.parentElement;
    }
    return '';
  }

  // Rótulo flutuante: texto na mesma caixinha do campo, às vezes escrito depois dele.
  function boxText(el) {
    let node = el.parentElement;
    for (let i = 0; i < 4 && node && node !== document.body; i++, node = node.parentElement) {
      if (node.querySelectorAll('input, select, textarea').length > 1) return '';
      const t = textOf(node);
      if (t) return t.length <= 60 ? t : '';
    }
    return '';
  }

  function groupText(el) {
    const group = el.closest('fieldset, [role=group], [role=radiogroup]');
    if (!group) return '';
    return [textOf(group.querySelector('legend')), group.getAttribute('aria-label'), byIds(group, 'aria-labelledby')].filter(Boolean).join(' ');
  }

  function aroundMentionsBirth(el) {
    let node = el;
    for (let i = 0; i < 4 && node; i++, node = node.parentElement) {
      const t = `${node.id} ${node.getAttribute('name') || ''} ${i ? textOf(node) : ''}`;
      if (t.length > 200) return false;
      if (/nasc|birth|bday|\bdob\b|aniversario/i.test(t)) return true;
    }
    return false;
  }

  function matchRules(text) {
    if (!text) return undefined;
    if (MOTHER.test(text)) return /\b(nome|name|filiacao)\b|^(da )?mae$/.test(text) ? 'nomeMae' : null;
    if (OTHER_PERSON.test(text)) return null;
    return RULES.find(([, re]) => re.test(text))?.[0];
  }

  const labelOf = (el) =>
    [...(el.labels || [])].map(textOf).join(' ') || byIds(el, 'aria-labelledby') || el.getAttribute('aria-label') || '';

  const CODE_TYPES = ['text', 'tel', 'number', 'password'];
  // Minúsculas e sem acento, mas com a pontuação, para separar as frases.
  const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
  const codeInputs = () => collect().filter((el) => el.tagName === 'INPUT' && CODE_TYPES.includes(el.type) && usable(el, true));
  const isBox = (el) => el.maxLength === 1 || (el.type === 'number' && el.max === '9');

  // Sobe a partir do campo até achar a frase "enviamos um código...".
  // alone: não há outro campo nesse mesmo trecho da página.
  function sentNotice(el, inputs) {
    let node = el;
    for (let i = 0; i < 14; i++) {
      node = node.parentElement ?? node.getRootNode().host;
      if (!node || node === document.documentElement) return null;
      const text = fold(node.innerText);
      if (text.length > 900) return null;
      const phrase = text.split(/(?<=[.!?])\s/).find((p) => SENT.test(p) && !RESET.test(p)) ?? (!RESET.test(text) && text.match(SENT)?.[0]);
      if (phrase) return { phrase, text, alone: inputs.filter((x) => node.contains(x) && !isBox(x)).length <= 1 };
    }
    return null;
  }

  const ownTexts = (el) => [labelOf(el), el.placeholder, el.getAttribute('name'), el.id, el.title].map(norm);

  function isCodeField(el, inputs) {
    if (!CODE_TYPES.includes(el.type)) return false;
    const autocomplete = (el.getAttribute('autocomplete') || '').toLowerCase();
    if (autocomplete.includes('one-time-code')) return true;
    if (/cc-/.test(autocomplete)) return false;
    const own = ownTexts(el);
    const all = [...own, norm(nearby(el)), norm(boxText(el))];
    if (all.some((t) => REAL_PASSWORD.test(t)) || own.some((t) => NOT_CODE.test(t))) return false;

    // 1. O próprio nome já diz.
    if (all.some((t) => CODE_SURE.test(t) && !NOT_CODE.test(t))) {
      // "Código de segurança" ao lado de um cartão é o CVV.
      return !/seguranca|security/.test(all.join(' ')) || !document.querySelector('[autocomplete^="cc-"], [name*="card" i], [name*="cartao" i], [id*="card" i]');
    }
    // 2. Nome vago ("Código"), mas a página trata de verificação.
    if (el.type !== 'password' && own.some((t) => CODE_VAGUE.test(t)) && ABOUT_CODES.test(fold(document.body.innerText))) return true;
    // 3. Nome qualquer ("Senha", "Digite aqui" ou nenhum): vale a frase da página, se for o único campo dali.
    if (own.some((t) => t && matchRules(t))) return false;
    const notice = sentNotice(el, inputs);
    if (!notice?.alone) return false;
    // Campo de senha comum só entra se a frase disser que a senha é que foi enviada.
    // e a tela não for um login com "Esqueceu a senha?".
    return el.type !== 'password' || (!RESET.test(notice.text) && /senha|password|codigo|\bcode\b|token|\bpin\b/.test(notice.phrase));
  }

  // Devolve o campo único ou os quadradinhos de um dígito cada.
  function codeFields() {
    const inputs = codeInputs();
    const boxes = inputs.filter(isBox);
    if (boxes.length >= 4 && boxes.length <= 8) {
      const page = fold(document.body.innerText);
      if (sentNotice(boxes[0], inputs) || (/codigo|\bcode\b|\botp\b|token/.test(page) && !REAL_PASSWORD.test(norm(page)))) return boxes;
      return [];
    }
    const marked = inputs.filter((el) => isCodeField(el, inputs));
    return marked.length >= 4 && marked.length <= 8 ? marked : marked.slice(0, 1);
  }
  // Só os quadradinhos dizem o tamanho exato; maxlength é apenas um limite.
  const codeLength = (els) => (els.length > 1 ? els.length : 0);

  // Para onde o código foi: 'email', 'phone', 'app' ou 'unknown'.
  function codeChannel(el) {
    const notice = sentNotice(el, codeInputs());
    const own = [labelOf(el), el.placeholder, el.getAttribute('name'), el.id].map(fold).join(' | ');
    for (const text of [notice?.phrase, own, notice?.text, fold(document.body.innerText).slice(0, 3000)]) {
      const hit = text && CHANNELS.find(([, re]) => re.test(text));
      if (hit) return hit[0];
    }
    return 'unknown';
  }
  function detectCode() {
    const els = codeFields();
    return els.length ? { length: codeLength(els), channel: codeChannel(els[0]) } : null;
  }

  function classify(el) {
    if (codeEls.has(el)) return null;
    const tokens = (el.getAttribute('autocomplete') || '').toLowerCase().split(/\s+/);
    if (tokens.some((t) => /^cc-|password$|^one-time-code$/.test(t))) return null;

    const radio = el.type === 'radio';
    const label = radio
      ? groupText(el)
      : labelOf(el);
    // Nomes internos muito curtos ("n", "dd") não dizem nada confiável.
    const internal = [el.getAttribute('name'), el.id].map((s) => (/^.{0,2}$/.test(s || '') && !/^(uf|rg)$/i.test(s || '') ? '' : s));
    const strong = [label, el.placeholder, ...internal, el.title].map(norm);
    const isEmail = el.type === 'email';
    if (!isEmail && strong.some((s) => NEVER.test(s))) return null;

    // Data de nascimento separada em dia, mês e ano.
    if (!radio) {
      const part = [
        ['nascDia', /\b(dia|day|dd)\b/], ['nascMes', /\b(mes|month|mm)\b/], ['nascAno', /\b(ano|year|yyyy|aaaa)\b/],
      ].filter(([, re]) => strong.some((s) => re.test(s)));
      if (part.length === 1 && el.type !== 'date' && aroundMentionsBirth(el)) return part[0][0];
    }

    const ac = tokens.map((t) => AUTOCOMPLETE[t]).find(Boolean);
    if (ac && !strong.some((s) => OTHER_PERSON.test(s) || MOTHER.test(s))) return ac;

    for (const s of strong) {
      const kind = matchRules(s);
      if (kind !== undefined) return kind;
    }
    if (isEmail) return 'email';
    const near = norm(nearby(el) || boxText(el));
    if (near && !NEVER.test(near)) {
      const kind = matchRules(near);
      if (kind !== undefined) return kind;
    }
    if (el.type === 'tel' && !strong.some(Boolean) && !near) return 'telefone';
    return null;
  }

  let codeEls = new Set();
  function scan() {
    codeEls = new Set(codeFields());
    return collect().filter((el) => usable(el)).map((el) => ({ el, kind: classify(el) })).filter((f) => f.kind);
  }

  // ---------- Valores ----------
  // Devolve os formatos possíveis do dado, do preferido para o alternativo.
  function candidates(kind, p, el, siblings) {
    const has = (k) => siblings.some((f) => f.kind === k);
    const list = (...v) => v.filter(Boolean);
    const words = (p.nome || '').trim().split(/\s+/).filter(Boolean);
    const d = digits(p.telefone);
    const local = d.slice(2).replace(/(\d{4})$/, '-$1');
    const [y, m, day] = (p.nascimento || '').split('-');

    switch (kind) {
      case 'nome': return has('sobrenome') ? list(words[0]) : list(words.join(' '));
      case 'primeiroNome': return list(words[0]);
      case 'sobrenome': return list(words.slice(1).join(' '));
      case 'cpf': case 'cnpj': case 'rg': return list(p[kind], digits(p[kind]));
      case 'cep': return list(p.cep, digits(p.cep));
      case 'nascimento': {
        if (!y) return [];
        if (el.type === 'date') return [p.nascimento];
        const hint = norm(el.placeholder).replace(/ /g, '');
        const br = `${day}/${m}/${y}`;
        if (/^mmdd/.test(hint)) return [`${m}/${day}/${y}`, m + day + y];
        if (/^(yyyy|aaaa)mm/.test(hint)) return [p.nascimento, y + m + day];
        return [br, day + m + y, p.nascimento];
      }
      case 'nascDia': return y ? [day, String(+day)] : [];
      case 'nascAno': return y ? [y] : [];
      case 'nascMes': {
        if (!y) return [];
        const names = MONTHS[m - 1];
        return [m, String(+m), ...names, ...names.map((n) => n.slice(0, 3))];
      }
      case 'ddi': return d && /^bra[sz]il$/i.test(p.pais || '') ? ['+55', '55', 'Brasil', 'Brazil', 'BR'] : [];
      case 'ddd': return list(d.slice(0, 2));
      case 'telefoneLocal': return d ? [local, d.slice(2)] : [];
      case 'telefone': {
        if (!d) return [];
        if (has('ddd')) return [local, d.slice(2)];
        const national = [`(${d.slice(0, 2)}) ${local}`, d, `${d.slice(0, 2)} ${local}`];
        const intl = [`+55 ${d.slice(0, 2)} ${local}`, `+55${d}`, `55${d}`];
        return /\+\s*55/.test(`${el.value} ${el.placeholder}`) ? [...intl, ...national] : [...national, ...intl];
      }
      case 'endereco': {
        if (!p.endereco) return [];
        return has('numero') || !p.numero ? [p.endereco] : [`${p.endereco}, ${p.numero}`, p.endereco];
      }
      case 'cidade': return p.cidade ? list(p.cidade, p.estado && `${p.cidade} - ${p.estado}`) : [];
      case 'estado': {
        const name = UFS[p.estado];
        if (!name) return [];
        const wantsUf = [el.name, el.id, el.placeholder, ...[...(el.labels || [])].map(textOf)].some((s) => /\buf\b/.test(norm(s)));
        return el.tagName === 'SELECT' || wantsUf ? [p.estado, name] : [name, p.estado];
      }
      case 'pais': return /^bra[sz]il$/i.test(p.pais || '') ? ['Brasil', 'Brazil', 'BR', 'BRA'] : list(p.pais);
      case 'sexo': return SEX[p.sexo] || [];
      case 'estadoCivil': return MARITAL[p.estadoCivil] || [];
      default: return list(p[kind]);
    }
  }

  function fits(el, value) {
    if (el.type === 'number' && !/^\d+$/.test(value)) return false;
    if (el.maxLength > 0 && value.length > el.maxLength) return false;
    if (el.pattern) {
      try { return new RegExp(`^(?:${el.pattern})$`, 'v').test(value); } catch { /* padrão inválido no site */ }
    }
    return true;
  }

  function isEmpty(el, kind) {
    if (el.tagName === 'SELECT') return el.selectedIndex <= 0 || !el.value;
    if (/^telefone/.test(kind) && digits(el.value) === '55') return true;
    return /^[\s_\-./()]*$/.test(el.value); // vazio ou só a máscara
  }

  // ---------- Escrita ----------
  const fire = (el, type, Ctor = Event, init = {}) =>
    el.dispatchEvent(new Ctor(type, { bubbles: true, composed: true, ...init }));

  function typeInto(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
    const set = Object.getOwnPropertyDescriptor(proto.prototype, 'value').set;
    fire(el, 'focus', FocusEvent, { bubbles: false });
    fire(el, 'focusin', FocusEvent);
    set.call(el, value);
    fire(el, 'input', InputEvent, { inputType: 'insertText', data: value });
    fire(el, 'keyup', KeyboardEvent);
    fire(el, 'change');
    fire(el, 'blur', FocusEvent, { bubbles: false });
    fire(el, 'focusout', FocusEvent);
  }

  function writeText(el, cands) {
    const squash = (s) => norm(s).replace(/ /g, '');
    for (const c of cands.filter((v) => fits(el, v))) {
      typeInto(el, c);
      // Confere se a máscara do site não estragou o valor; se sim, tenta outro formato.
      if (squash(el.value) === squash(c)) return true;
    }
    return false;
  }

  function writeSelect(el, kind, cands) {
    const opts = [...el.options].filter((o) => !o.disabled);
    const wanted = cands.map(norm);
    const find = (test) => {
      for (const w of wanted) {
        const o = opts.find((x) => test(x, w));
        if (o) return o;
      }
    };
    const loose = ['estado', 'pais', 'ddi', 'sexo', 'estadoCivil'].includes(kind);
    const option =
      find((o, w) => norm(o.text) === w) ||
      find((o, w) => norm(o.value) === w) ||
      (loose && find((o, w) => ` ${norm(o.text)} `.includes(` ${w} `)));
    if (!option) return false;
    option.selected = true;
    fire(el, 'input');
    fire(el, 'change');
    fire(el, 'blur', FocusEvent, { bubbles: false });
    fire(el, 'focusout', FocusEvent);
    return true;
  }

  const radioText = (r) => [...(r.labels || [])].map(textOf).join(' ') || r.getAttribute('aria-label') || textOf(r.nextSibling);

  function writeRadio(el, fields, cands) {
    const group = fields.map((f) => f.el).filter((r) => r.type === 'radio' && r.name === el.name && r.form === el.form);
    if (group.some((r) => r.checked)) return false;
    for (const w of cands.map(norm)) {
      const hit = group.find((r) => norm(radioText(r)) === w) || group.find((r) => norm(r.value) === w);
      if (hit) { hit.click(); return hit.checked && hit; }
    }
    return false;
  }

  // ---------- Aviso visual ----------
  function mark(el) {
    const target = el.type === 'radio' ? el.labels?.[0] || el : el;
    const before = target.style.outline;
    target.style.outline = '2px solid #16a34a';
    setTimeout(() => { target.style.outline = before; }, 2500);
  }

  function toast(text) {
    const host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;right:20px;bottom:20px;z-index:2147483647';
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.textContent = text;
    box.style.cssText = 'font:600 14px system-ui,sans-serif;background:#14532d;color:#fff;padding:12px 16px;border-radius:10px;box-shadow:0 6px 20px #0004';
    host.attachShadow({ mode: 'closed' }).append(box);
    document.documentElement.append(host);
    setTimeout(() => host.remove(), 3500);
  }

  // ---------- Execução ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // CEP e estado primeiro: muitos sites carregam o resto a partir deles.
  const ORDER = { cep: 0, estado: 1, cidade: 3 };
  const rank = (f) => ORDER[f.kind] ?? 2;

  async function run(profile) {
    const filled = new Map();
    const missing = new Set();
    // Repete porque o site pode apagar campos ou liberar a lista de cidades depois do CEP.
    for (const delay of [0, 700, 1300]) {
      if (delay) await wait(delay);
      const fields = scan();
      for (const { el, kind } of [...fields].sort((a, b) => rank(a) - rank(b))) {
        if (delay && el === document.activeElement) continue; // o usuário está digitando aqui
        const radio = el.type === 'radio';
        if (!radio && !isEmpty(el, kind)) continue;
        const cands = candidates(kind, profile, el, fields.filter((f) => f.el.form === el.form));
        if (!cands.length) { missing.add(NAMES[kind]); continue; }
        const ok = radio ? writeRadio(el, fields.filter((f) => f.kind === kind), cands)
          : el.tagName === 'SELECT' ? (filled.has(el) && el.value ? false : writeSelect(el, kind, cands))
          : writeText(el, cands);
        if (ok) {
          const done = radio ? ok : el; // nas opções, a escolhida pode não ser a primeira do grupo
          if (!filled.has(done)) mark(done);
          filled.set(done, NAMES[kind]);
        }
      }
      if (!fields.length && window !== window.top) break;
    }
    const names = [...filled.values()];
    if (names.length) toast(`Preenche Fácil: ${names.length} ${names.length === 1 ? 'campo preenchido' : 'campos preenchidos'}. Confira antes de enviar.`);
    return { filled: names, missing: [...missing], code: detectCode(), host: location.hostname };
  }

  async function fillCode(code, host) {
    if (location.hostname !== host) return false;
    const count = codeFields().length;
    if (!count) return false;
    if (count > 1) {
      if (code.length !== count) return false;
      for (let i = 0; i < count; i++) {
        const el = codeFields()[i]; // o site pode redesenhar os quadradinhos a cada dígito
        if (!el) break; // alguns sites já avançam sozinhos no último
        typeInto(el, code[i]);
        mark(el);
        await wait(40);
      }
    } else {
      const [el] = codeFields();
      // maxLength pode ser maior que o código; só não pode cortar.
      if (el.maxLength > 0 && el.maxLength < code.length) return false;
      typeInto(el, code);
      mark(el);
    }
    toast('Preenche Fácil: código do e-mail preenchido.');
    return true;
  }

  // Espera a página mostrar um campo de código vazio e avisa a extensão, uma vez.
  let watching = 0;
  function watch(ms) {
    clearInterval(watching);
    const until = Date.now() + ms;
    watching = setInterval(() => {
      if (Date.now() > until || !chrome.runtime?.id) return clearInterval(watching);
      const els = codeFields();
      if (!els.length || els.some((el) => el.value.trim())) return;
      clearInterval(watching);
      if (['phone', 'app'].includes(codeChannel(els[0]))) return; // não veio por e-mail
      chrome.runtime.sendMessage({ type: 'codeField', length: codeLength(els) }).catch(() => {});
      toast('Preenche Fácil: procurando o código no seu e-mail…');
    }, 1000);
  }

  let running = null;
  globalThis.__preencheFacil = {
    fillCode, watch, toast, detectCode,
    fill: (profile) => (running ??= run(profile).finally(() => { running = null; })),
  };
})();
