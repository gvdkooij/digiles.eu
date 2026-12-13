(() => {
  'use strict';
  const trigger = document.querySelector('#taalknop');
  const dialog = document.querySelector('#taalkeuze');
  const list = dialog.querySelector('.talen');
  const info = dialog.querySelector('[role=status]');
  const extra = dialog.querySelector('.alternatief');
  const key = 'digiles.taal';
  const names = new Map([
    ['nl','Nederlands'], ['en','English'], ['ar','العربية'], ['uk','Українська'],
    ['tr','Türkçe'], ['fa','فارسی'], ['ti','ትግርኛ'], ['es','Español']
  ]);
  let language = 'nl', generation = 0, translator, timer, fallback = false;
  const originals = new Map();
  const skip = 'script,style,noscript,svg,code,pre,kbd,.toetsen,[translate="no"],[aria-hidden="true"],[hidden],.merk,.notranslate';
  const root = document.querySelector('main');
  const scope = document.querySelector('#inhoud') || root;
  function nodes(parent) {
    const walker = document.createTreeWalker(parent, NodeFilter.SHOW_TEXT);
    const result = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement.closest(skip) && /\p{L}/u.test(node.data)) result.push(node);
    }
    return result;
  }
  function status(label, message = '') {
    trigger.querySelector('span').textContent = label;
    info.textContent = message;
  }
  function restore() {
    for (const [node, pair] of originals) {
      if (node.isConnected && node.data === pair.output) node.data = pair.input;
    }
    originals.clear();
    root.removeAttribute('lang');
    root.classList.remove('taal-rtl');
  }
  // Google krijgt alleen tekst na een bewuste klik. Geen pagina-URL of inloggegevens.
  function options() {
    extra.replaceChildren();
    if (!fallback || !dialog.open) return;
    const hint = document.createElement('p');
    hint.textContent = 'Open de tekst van dit onderdeel in Google Translate. Alleen het gekozen deel wordt naar Google gestuurd.';
    extra.append(hint);
    const chunks = [];
    let part = '';
    for (const node of nodes(scope)) {
      let text = node.data.trim();
      if (!text) continue;
      if (part && part.length + text.length > 1100) { chunks.push(part); part = ''; }
      while (text.length > 1100) { chunks.push(text.slice(0,1100)); text = text.slice(1100); }
      part += (part ? (node.parentElement.closest('strong,em,a') ? ' ' : '\n') : '') + text;
    }
    if (part) chunks.push(part);
    chunks.forEach((text, i) => {
      const link = document.createElement('a');
      link.href = 'https://translate.google.com/?' + new URLSearchParams({sl:'nl',tl:language,text,op:'translate'});
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Google Translate ↗  ·  ' + names.get(language) + (chunks.length > 1 ? ' (' + (i+1) + '/' + chunks.length + ')' : '');
      extra.append(link);
    });
  }
  function alternative(id, message) {
    if (id !== generation) return;
    translator?.destroy?.();
    translator = null;
    restore();
    fallback = true;
    status('Vertalen ↗', message);
    options();
  }
  async function translate(id, engine) {
    const cache = new Map();
    const update = async () => {
      if (id !== generation || translator !== engine) return;
      for (const node of originals.keys()) if (!node.isConnected) originals.delete(node);
      for (const node of nodes(root)) {
        if (id !== generation || translator !== engine) return;
        const input = node.data, text = input.trim();
        if (!node.isConnected || originals.get(node)?.output === input) continue;
        // Bestandsnamen en opslagpaden moeten letterlijk overeenkomen met OneDrive.
        if (/^(?:[\w.-]+\.(?:png|stl|svg|gif|pdf|docx|xlsx|pptx)|https?:\/\/\S+)$/i.test(text) || /(?:DIV|OneDrive)\s*→/.test(text)) continue;
        try {
          if (!cache.has(text)) cache.set(text, engine.translate(text));
          const translated = await cache.get(text);
          if (id !== generation || translator !== engine) return;
          if (!node.isConnected || node.data !== input) continue;
          if (!translated.trim()) continue;
          const output = input.replace(text, () => translated.trim());
          originals.set(node, {input,output});
          node.data = output;
        } catch {
          if (translator === engine) alternative(id, 'Het vertalen is onderbroken. Kies de taal opnieuw of gebruik Google Translate.');
          return;
        }
      }
      if (id === generation && translator === engine) status(names.get(language), 'Kies Nederlands voor de oorspronkelijke tekst.');
    };
    observer = new MutationObserver(records => {
      if (!records.some(r => !trigger.contains(r.target) && (r.type === 'childList' || originals.get(r.target)?.output !== r.target.data))) return;
      clearTimeout(timer);
      timer = setTimeout(update, 60);
    });
    observer.observe(root, {childList:true, subtree:true, characterData:true});
    await update();
  }
  let observer;
  async function choose(code, automatic = false) {
    const id = ++generation;
    observer?.disconnect();
    clearTimeout(timer);
    translator?.destroy?.();
    translator = null;
    restore();
    language = code;
    fallback = false;
    extra.replaceChildren();
    try { localStorage.setItem(key,code); } catch {}
    for (const button of list.children) button.setAttribute('aria-pressed', String(button.value === code));
    if (code === 'nl') {
      status('Vertalen', 'Kies je taal. Chrome kan eerst een taalpakket downloaden.');
      dialog.close();
      return;
    }
    const settings = {sourceLanguage:'nl',targetLanguage:code};
    const unavailable = 'Deze taal is hier niet lokaal beschikbaar. Probeer Google Translate of de vertaaloptie van je browser.';
    status('Vertalen…','Taalpakket controleren…');
    try {
      if (!window.Translator) return alternative(id,unavailable);
      const state = await window.Translator.availability(settings);
      if (id !== generation) return;
      if (state === 'unavailable') return alternative(id,unavailable);
      if (automatic && state !== 'available' && !navigator.userActivation?.isActive) {
        status('Vertalen · '+code.toUpperCase(), 'Klik nogmaals op je taal om de vertaling te starten.');
        return;
      }
      const engine = await window.Translator.create({...settings, monitor(m) {
        m.addEventListener('downloadprogress', e => {
          if (id === generation) info.textContent = 'Taalpakket downloaden… '+Math.round(e.loaded*100)+'%';
        });
      }});
      if (id !== generation) { engine.destroy?.(); return; }
      translator = engine;
      root.lang = code;
      root.classList.toggle('taal-rtl', code === 'ar' || code === 'fa');
      dialog.close();
      await translate(id,engine);
    } catch { alternative(id,unavailable); }
  }
  for (const [code,name] of names) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = code;
    button.lang = code;
    button.dir = 'auto';
    button.textContent = name;
    button.onclick = () => choose(code);
    list.append(button);
  }
  trigger.onclick = () => { dialog.showModal(); options(); };
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  choose(names.has(saved) ? saved : 'nl', true);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      const code = localStorage.getItem(key);
      if (names.has(code) && code !== language) choose(code,true);
    } catch {}
  });
})();