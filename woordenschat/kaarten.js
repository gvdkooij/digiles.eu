'use strict';
const $ = id => document.getElementById(id);
const set = new URLSearchParams(location.search).get('set');
const cache = new Map();
let cards, images, index = 0, version = 0;

function parse(text) {
  const [head,...sections] = text.replace(/\r/g,'').split(/^## /m);
  const items = sections.map(block => {
    const [word,...lines] = block.split('\n');
    const card = {word: word.trim(), translations: {}};
    let lang;
    for (const line of lines) {
      if (line.startsWith('Afbeelding: ')) card.image = line.slice(12).trim();
      const m = line.match(/^([a-z]{2}(?:-[a-zA-Z]+)?):\s*(.*)$/);
      if (m) {
        lang = m[1];
        card.translations[lang] = m[2];
      } else if (lang && line.startsWith('    ')) card.translations[lang] += '\n'+line.slice(4);
    }
    if (!card.word || !card.translations.nl) throw Error();
    return card;
  });
  if (!items.length) throw Error();
  return {title:head.split('\n')[0].replace(/^# /,''), source:head.match(/^Bron: (https:\/\/\S+)/m)?.[1],items};
}

async function translate() {
  const id = ++version, lang = $('taal').value, t = cards[index].translations;
  const out = $('vertaling'), status = $('status');
  out.textContent = status.textContent = '';
  out.lang = lang;
  out.dir = ['ar','fa','ur','he','ps'].includes(lang) ? 'rtl' : 'auto';
  if (lang === 'nl') return;
  if (t[lang]) { out.textContent = t[lang]; return; }
  const key = lang + ':' + t.nl;
  // Only cache public lesson text. A changed explanation gets a new key.
  const storageKey = 'digiles.woord.v1:' + key;
  if (!cache.has(key)) {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) cache.set(key,saved);
    } catch { /* Storage may be disabled on school laptops. */ }
  }
  status.textContent = 'Vertaling laden…';
  try {
    if (!cache.has(key)) {
      const params = new URLSearchParams({q:t.nl,langpair:'nl|'+(lang==='zh'?'zh-CN':lang)});
      const res = await fetch('https://api.mymemory.translated.net/get?'+params,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
      if (!res.ok) throw Error();
      const data = await res.json();
      const result = data.responseData?.translatedText;
      if (Number(data.responseStatus)!==200 || !result || data.quotaFinished) throw Error();
      if (result === t.nl || /MYMEMORY WARNING|INVALID LANGUAGE|PLEASE SELECT/i.test(result)) throw Error();
      cache.set(key,result);
      try { localStorage.setItem(storageKey,result); } catch { /* Use memory only. */ }
    }
    if (version !== id) return;
    out.textContent = cache.get(key);
    status.textContent = 'Automatisch vertaald door MyMemory';
  } catch {
    if (version === id) status.textContent = 'Vertalen lukt nu niet. Probeer het later opnieuw.';
  }
}

function show(n) {
  index = n;
  const c = cards[n], img = $('foto');
  img.alt = $('woord').textContent = c.word;
  img.hidden = false;
  img.onerror = () => { img.hidden = true; };
  if (images[c.image]) img.src = 'data:image/webp;base64,'+images[c.image];
  else if (/^\/assets\/[\w./-]+$/.test(c.image)) img.src = c.image;
  else img.hidden = true;
  $('uitleg').textContent = c.translations.nl;
  $('nummer').textContent = (n+1)+' / '+cards.length;
  $('vorige').disabled = n === 0;
  $('volgende').disabled = n === cards.length-1;
  Array.from($('lijst').children).forEach((b,i)=>b.setAttribute('aria-current',String(n===i)));
  translate();
}

async function start() {
  if (!/^[a-z0-9_-]+$/.test(set||'')) throw Error();
  const [md,pics] = await Promise.all([fetch('sets/'+set+'.md',{cache:'no-cache'}),fetch('beelden/'+set+'.json').then(r=>r.json()).catch(()=>({}))]);
  if (!md.ok) throw Error();
  const data = parse(await md.text());
  cards = data.items;
  images = pics;
  document.title = data.title+' · Digiles';
  document.querySelector('h1').textContent = data.title;
  if (data.source) { $('bron').href = data.source; $('bron').hidden = false; }
  cards.forEach((card,i)=>{
    const b = document.createElement('button');
    b.textContent = card.word;
    b.onclick = ()=>show(i);
    $('lijst').append(b);
    for(const lang of Object.keys(card.translations)) {
      if(!Array.from($('taal').options).some(o=>o.value===lang)) $('taal').add(new Option(lang,lang));
    }
  });
  $('vorige').onclick = ()=>show(index-1);
  $('volgende').onclick = ()=>show(index+1);
  $('taal').onchange = translate;
  document.querySelector('section').hidden = false;
  show(0);
}
start().catch(()=>{ document.querySelector('h1').textContent='De woordenlijst kan niet worden geopend. Ga terug naar je les.'; });
