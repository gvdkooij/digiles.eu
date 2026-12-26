'use strict';
// Lesson parser: metadata is deliberately separate from Markdown content.
const META = new Set(['pagina','type','menu','icoon','url','titel','navigatie','afbeelding','alt','hulp','bron','makers','licentie','beschrijving','startbeeld','label','introductie','starttitel','breedte','certificaat']);
const TYPES = new Set(['tekst','tabs','video','link','embed','quiz','slideshow','afbeelding-tekst']);
function splitHeadings(text,level){
  const marker='#'.repeat(level)+' ';let blocks=[],current={title:'',lines:[]},fence=false;
  for(const line of text.split('\n')){
    if(/^\s*```/.test(line))fence=!fence;
    if(!fence&&line.startsWith(marker)){blocks.push(current);current={title:line.slice(marker.length).trim(),lines:[]};}
    else current.lines.push(line);
  }
  blocks.push(current);return blocks.map(x=>({title:x.title,body:x.lines.join('\n').trim()}));
}
function readMeta(text){
  let lines=text.split('\n'),meta={},i=0;
  while(i<lines.length){if(!lines[i].trim()){i++;continue;}const m=lines[i].match(/^([a-z]+):\s*(.*)$/i);if(!m||!META.has(m[1].toLowerCase()))break;meta[m[1].toLowerCase()]=m[2].trim();i++;}
  return {meta,body:lines.slice(i).join('\n').trim()};
}
function parseLesson(text){
  const parts=text.split(/^<!-- lesinhoud -->[ \t]*$/m,2);if(parts.length===2)text=parts[1];
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimStart();const first=text.match(/^#\s+([^\n]+)\n?/);if(!first)throw Error('De les moet beginnen met een titel (# Titel).');
  const sections=splitHeadings(text.slice(first[0].length),2), top=readMeta(sections.shift().body), used=new Set(['page1']);
  const pages=sections.map((s,i)=>{const a=readMeta(s.body),id=a.meta.pagina||'page'+(i+2);if(!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id)||used.has(id))throw Error('Ongeldige of dubbele pagina: '+id);used.add(id);const tabParts=splitHeadings(a.body,3),tabs=tabParts.slice(1).map(x=>({title:x.title,body:x.body}));
    const type=a.meta.type||(tabs.length?'tabs':'tekst');if(!TYPES.has(type))throw Error('Onbekend paginatype: '+type);if(['tabs','quiz','slideshow'].includes(type)&&!tabs.length)throw Error('Geen tabbladen bij '+s.title);if(['video','link','embed'].includes(type)&&!a.meta.url)throw Error('URL ontbreekt bij '+s.title);
    return {id,title:a.meta.titel||s.title,menu:a.meta.menu||s.title,icon:a.meta.icoon||'book-open',type,url:a.meta.url,body:a.body,tabs,intro:tabParts[0].body,meta:a.meta};});
  if(!pages.length)throw Error('Voeg ten minste één onderdeel (## Titel) toe.');return {title:first[1].trim(),meta:top.meta,intro:top.body,pages};
}
const $=id=>document.getElementById(id);
function el(tag,cls='',value=''){let e=document.createElement(tag);if(cls)e.className=cls;if(value)e.textContent=value;return e;}
let lesson,lessonURL,active='page1';
function allowedURL(value,{local=false}={}){try{const u=new URL(value,lessonURL||location.href);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||local&&u.origin!==location.origin)return null;return u;}catch{return null;}}
function openLink(url,label){const a=el('a','',label);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';return a;}
function showImage(url,alt){const d=el('dialog'),bar=el('div','dialog-header'),close=el('button','','×');d.setAttribute('aria-label','Afbeelding');close.type='button';close.setAttribute('aria-label','Sluiten');close.addEventListener('click',()=>d.close());bar.append(el('h2','','Afbeelding'),close);const im=el('img');im.src=url.href;im.alt=alt;im.style.cssText='display:block;max-width:100%;max-height:75vh;object-fit:contain;margin:auto';d.append(bar,im);d.addEventListener('click',e=>{if(e.target===d)d.close();});d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();}
function inline(parent,raw){
  const re=/\*\+\+\*\*[^*]+\*\*\+\+\*|\*\*\*[^*]+\*\*\*|\+\+[^+]+\+\+|\\[\\*]|(!?\[((?:[^\[\]]|\[[^\[\]]*\])+)\]\(([^)]+)\)|\*\*((?:\\.|[^*\\])+)\*\*|`([^`]+)`|\*((?:\\.|[^*\\])+)\*)/g;let cursor=0,m;
  while((m=re.exec(raw))){parent.append(document.createTextNode(raw.slice(cursor,m.index)));if(m[0].startsWith('***')){const b=el('strong'),e=el('em');inline(e,m[0].slice(3,-3));b.append(e);parent.append(b);}else if(m[0].startsWith('*++')){const e=el('em');inline(e,m[0].slice(1,-1));parent.append(e);}else if(m[0].startsWith('++')){const u=el('u');inline(u,m[0].slice(2,-2));parent.append(u);}else if(m[0][0]==='\\'){parent.append(document.createTextNode(m[0].slice(1)));}else if(m[2]!==undefined){const sized=m[0][0]==='!'&&m[3].match(/^(.*?)\s+"(\d{1,4})x(\d{1,4})"$/);const u=allowedURL(sized?sized[1]:m[3]);if(u){if(m[0][0]==='!'){const im=el('img');im.src=u.href;im.alt=m[2];im.loading='lazy';if(sized){im.width=Number(sized[2]);if(Number(sized[3]))im.height=Number(sized[3]);else im.style.height='auto';im.style.margin='0';im.style.cursor='zoom-in';im.tabIndex=0;im.setAttribute('role','button');im.setAttribute('aria-label','Afbeelding vergroten');const zoom=()=>showImage(u,im.alt);im.addEventListener('click',zoom);im.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom();}});}parent.append(im);}else parent.append(openLink(u,m[2]));}else parent.append(document.createTextNode(m[2]));}else if(m[4]!==undefined){const e=el('strong');inline(e,m[4]);parent.append(e);}else if(m[5]!==undefined)parent.append(el('code','',m[5]));else {const e=el('em');inline(e,m[6]);parent.append(e);}cursor=re.lastIndex;}
  parent.append(document.createTextNode(raw.slice(cursor)));return parent;
}
function markdown(text){
  let frag=document.createDocumentFragment(),lines=text.split('\n'),i=0;
  const row=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim());
  const ordered=s=>/^\s*\d+[.)]\s+/.test(s),unordered=s=>/^\s*[-+*]\s+/.test(s);
  const tableStart=(j)=>lines[j]?.trim().includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[j+1]||'');
  const special=(s,j)=>/^\s*(?:```|#{1,6}\s|>|---\s*$)/.test(s)||ordered(s)||unordered(s)||tableStart(j);
  while(i<lines.length){let s=lines[i];if(!s.trim()){i++;continue;}
    if(/^\s*```/.test(s)){i++;let b=[];while(i<lines.length&&!/^\s*```/.test(lines[i]))b.push(lines[i++]);i++;let pre=el('pre');pre.append(el('code','',b.join('\n')));frag.append(pre);continue;}
    if(tableStart(i)){let t=el('table'),h=el('thead'),r=el('tr');for(const c of row(s))r.append(inline(el('th'),c));h.append(r);t.append(h);i+=2;let b=el('tbody');while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){r=el('tr');for(const c of row(lines[i++]))r.append(inline(el('td'),c));b.append(r);}t.append(b);frag.append(t);continue;}
    const heading=s.match(/^\s*(#{1,6})\s+(.+)/);if(heading){frag.append(inline(el('h'+Math.max(2,heading[1].length)),heading[2]));i++;continue;}
    if(/^\s*---\s*$/.test(s)){frag.append(el('hr'));i++;continue;}
    if(ordered(s)||unordered(s)){
      const itemMatch=line=>line?.match(/^(\s*)(\d+[.)]|[-+*])\s+(.*)$/);
      function listAt(indent){const first=itemMatch(lines[i]),ord=/^\d/.test(first[2]),list=el(ord?'ol':'ul');if(ord)list.start=parseInt(first[2],10);
        let last=null;
        while(i<lines.length){const match=itemMatch(lines[i]);if(!match)break;const depth=match[1].length,isOrdered=/^\d/.test(match[2]);if(depth<indent)break;
          if(depth>indent){if(!last)break;last.append(listAt(depth));continue;}
          if(isOrdered!==ord)break;
          last=el('li');if(match[3]==='---')last.append(el('hr'));else inline(last,match[3]);list.append(last);i++;
        }return list;
      }
      frag.append(listAt(itemMatch(s)[1].length));continue;
    }
    if(/^\s*>/.test(s)){let arr=[];while(i<lines.length&&/^\s*>/.test(lines[i]))arr.push(lines[i++].replace(/^\s*>\s?/,''));frag.append(inline(el('blockquote'),arr.join(' ')));continue;}
    let p=[s.trim()];i++;while(i<lines.length&&lines[i].trim()&&!special(lines[i],i))p.push(lines[i++].trim());frag.append(inline(el('p'),p.join(' ')));
  }return frag;
}
const knownIcons=new Set(['book-open','book','message-circle','video','file-text','presentation','keyboard','cpu','list-checks','eye','image','globe','cloud','lock','layers','notebook-text','shield']);
const iconAliases={book:'book-open',comments:'message-circle',video:'file-text',opdracht:'file-text',gamepad:'keyboard'};
const faIcons={
  'book-open':'fa-solid fa-book',book:'fa-solid fa-book',
  'message-circle':'fa-regular fa-comments',comments:'fa-regular fa-comments',
  video:'fa-regular fa-file-video','video-camera':'fa-solid fa-video',opdracht:'fa-regular fa-pen-to-square',
  gamepad:'fa-solid fa-gamepad',question:'fa-solid fa-question'
};
function menuIcon(name){if(Object.hasOwn(faIcons,name)){const icon=el('span','fa-menu-icon '+faIcons[name]);icon.setAttribute('aria-hidden','true');return icon;}const im=el('img','menu-icon'),valid=iconAliases[name]||name;im.src='../assets/menu/'+(knownIcons.has(valid)&&valid!=='video'?valid:'book-open')+'.svg';im.alt='';return im;}
function go(id){if(id===active)return render();location.hash=id;}
function renderStart(main){const start=el('div','start'),nav=el('nav','start-menu');nav.setAttribute('aria-label','Lesonderdelen');for(const page of lesson.pages){let b;if(page.type==='link'){const u=allowedURL(page.url);if(!u)continue;b=openLink(u,'');b.className='menu-button';}else{b=el('button','menu-button');b.type='button';b.addEventListener('click',()=>go(page.id));}if(page.icon!=='geen')b.append(menuIcon(page.icon));b.append(el('span','',page.menu));nav.append(b);}start.append(nav);
  const hero=allowedURL(lesson.meta.afbeelding||'');if(lesson.meta.afbeelding&&hero){const im=el('img','hero'+(lesson.meta.startbeeld==='achtergrond'?' background':''));im.src=hero.href;im.alt=lesson.meta.alt||'';im.referrerPolicy='no-referrer';start.append(im);}if(lesson.intro&&lesson.meta.introductie!=='ja'){const p=el('div','hero-text');p.append(markdown(lesson.intro));start.append(p);}main.append(start);}
function renderTabs(main,page){const outer=el('div','tabs'),list=el('div','tablist'),panel=el('div','tabpanel');list.setAttribute('role','tablist');list.setAttribute('aria-label','Kies een route');panel.setAttribute('role','tabpanel');panel.id='route-panel';panel.tabIndex=0;let selected=0,buttons=[];
  function select(index,focus=false){selected=index;buttons.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});panel.setAttribute('aria-labelledby',buttons[index].id);panel.replaceChildren();if(page.intro)panel.append(markdown(page.intro));panel.append(markdown(page.tabs[index].body));if(focus)buttons[index].focus();}
  page.tabs.forEach((route,i)=>{const b=el('button','tab',route.title);b.type='button';b.id='route-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(selected+1)%buttons.length;else if(e.key==='ArrowLeft')n=(selected-1+buttons.length)%buttons.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=buttons.length-1;else return;e.preventDefault();select(n,true);});buttons.push(b);list.append(b);});outer.append(list,panel);main.append(outer);select(0);}
function videoURL(url){const u=new URL(url.href);if(['www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(u.hostname)){const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/^\/embed\/([^/]+)/)?.[1];if(id&&/^[a-zA-Z0-9_-]{11}$/.test(id))return new URL('https://www.youtube-nocookie.com/embed/'+id);}if(u.hostname==='vimeo.com'||u.hostname==='www.vimeo.com'){let id=u.pathname.match(/^\/(\d+)/)?.[1];if(id)return new URL('https://player.vimeo.com/video/'+id);}return u;}
function iframeFor(u,title){let f=el('iframe');f.src=u.href;f.title=title;f.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';if(u.origin!==location.origin)f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms allow-popups');else f.setAttribute('sandbox','allow-scripts allow-forms allow-presentation');return f;}
function renderMedia(main,page){const u=allowedURL(page.url);if(!u)throw Error('Ongeldige media-URL.');const wrap=el('div','media'+(page.type==='embed'?' embed':''));if(page.type==='video'&&/\.(mp4|webm|ogg)$/i.test(u.pathname)){const v=el('video');v.src=u.href;v.controls=true;v.playsInline=true;v.preload='metadata';wrap.append(typeof videoMetQR === "function" ? videoMetQR(v) : v);}else wrap.append(iframeFor(page.type==='video'?videoURL(u):u,page.title));wrap.append(openLink(u,page.type==='video'?'Open de video in een nieuw tabblad':'Open in een nieuw tabblad'));main.append(wrap);if(page.body){const p=el('div','plain');p.append(markdown(page.body));main.append(p);}}

function shuffle(a){const out=[...a];for(let i=out.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[out[i],out[k]]=[out[k],out[i]];}return out;}
function actionButton(label,fn){const b=el('button','lesson-action',label);b.type='button';b.addEventListener('click',fn);return b;}

function certificatePdf(jpeg,width,height){
  // Embed one high-resolution page in a self-contained A4 PDF.
  const encoder=new TextEncoder(),chunks=[],offsets=[0];let length=0;
  const add=part=>{const bytes=typeof part==='string'?encoder.encode(part):part;chunks.push(bytes);length+=bytes.length;};
  const obj=(n,body)=>{offsets[n]=length;add(n+' 0 obj\n'+body+'\nendobj\n');};
  add('%PDF-1.4\n% Digiles\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  offsets[4]=length;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream\nendobj\n');
  const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  obj(5,'<< /Length '+encoder.encode(stream).length+' >>\nstream\n'+stream+'endstream');
  const xref=length;add('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}
function downloadQuizCertificate(result,name,group){
  const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Het certificaat kon niet worden gemaakt.');
  const purple='#21166b',pink='#dc145c',muted='#50536a',w=canvas.width;
  function text(value,x,y,size=28,color=purple,bold=false,max=1100){ctx.fillStyle=color;let s=size;ctx.font=(bold?'bold ':'')+s+'px Arial, sans-serif';while(ctx.measureText(value).width>max&&s>13){s--;ctx.font=(bold?'bold ':'')+s+'px Arial, sans-serif';}ctx.fillText(value,x,y,max);}
  function box(x,y,ww,hh,color){ctx.fillStyle=color;ctx.fillRect(x,y,ww,hh);}
  box(0,0,w,1754,'#ffffff');box(0,0,w,210,purple);box(0,210,w,12,pink);
  text('DIGILES · DIGITALE VAARDIGHEDEN',80,72,26,'#ffffff',true);
  text('Certificaat van voltooiing',80,151,53,'#ffffff',true);
  text(result.title,80,293,39,purple,true);
  text('Naam student',80,359,23,muted);text(name,80,404,46,purple,true);
  if(group){text('Klas: '+group,80,451,27,muted,false);}
  const percent=Math.round(100*result.score/result.total);
  box(80,489,1080,171,'#f1eff9');
  text('SCORE',110,533,23,purple,true);text(result.score+' van de '+result.total,110,610,58,purple,true,685);
  text(percent+'%',850,606,58,pink,true,260);
  const stamp=result.finished.toLocaleString('nl-NL',{dateStyle:'long',timeStyle:'short'}),duration=Math.max(0,Math.round((result.finished-result.started)/1000));
  text('Datum: '+stamp,80,710,26,muted);text('Duur: '+Math.floor(duration/60)+' min '+duration%60+' sec',80,751,26,muted);
  text('Gedetailleerde resultaten',80,821,34,purple,true);
  box(80,849,1080,48,purple);text('Vraag',100,882,23,'#ffffff',true);text('Gegeven',793,882,21,'#ffffff',true);text('Juist',930,882,21,'#ffffff',true);text('Resultaat',1010,882,21,'#ffffff',true);
  result.answers.forEach((row,i)=>{const y=897+i*63;box(80,y,1080,63,i%2?'#f1eff9':'#faf9fd');text((i+1)+'. '+row.title,100,y+39,24,purple,false,670);text(row.selected,810,y+39,25,purple,true);text(row.expected,942,y+39,25,purple,true);text(row.correct?'Juist':'Onjuist',1010,y+39,23,row.correct?'#087f62':'#a92849',true,130);});
  text('De toets is voltooid. Dit document toont het behaalde resultaat.',80,1583,25,muted,false);
  box(80,1623,1080,2,'#d9d5e8');text('digiles.eu',80,1680,23,purple,true);
  const bytes=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]),c=>c.charCodeAt(0));
  const blob=certificatePdf(bytes,canvas.width,canvas.height),url=URL.createObjectURL(blob),a=el('a');
  a.href=url;a.download='Certificaat-'+name.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')+'-MFA.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function certificateForm(result){
  const form=el('form','certificate-form'),title=el('h3','','Certificaat downloaden'),nameLabel=el('label','','Naam student'),name=el('input'),classLabel=el('label','','Klas (optioneel)'),group=el('input'),button=el('button','lesson-action','Download certificaat (PDF)'),status=el('p','certificate-status');
  name.type='text';name.name='student';name.required=true;name.maxLength=100;name.autocomplete='name';name.placeholder='Voor- en achternaam';nameLabel.append(name);
  group.type='text';group.name='klas';group.maxLength=50;group.placeholder='Jouw klas';classLabel.append(group);
  button.type='submit';status.setAttribute('role','status');
  form.append(title,nameLabel,classLabel,button,status);
  form.addEventListener('submit',e=>{e.preventDefault();if(!name.value.trim()){name.setCustomValidity('Vul je naam in.');name.reportValidity();return;}try{downloadQuizCertificate(result,name.value.trim(),group.value.trim());status.textContent='De download van het certificaat is gestart.';}catch(err){status.textContent='Het downloaden is niet gelukt. Probeer het opnieuw.';}});
  name.addEventListener('input',()=>name.setCustomValidity(''));return form;
}
function renderQuiz(main,page){const questions=page.tabs.map(t=>({title:t.title,answers:t.body.split('\n').map(l=>l.match(/^- \[([x ])\] (.+)$/i)).filter(Boolean).map(m=>({correct:m[1].toLowerCase()==='x',text:m[2]}))}));if(questions.some(q=>q.answers.filter(a=>a.correct).length!==1))throw Error('Ongeldige toetsvraag.');const wrap=el('div','quiz-panel plain');main.append(wrap);let seq=[],i=0,score=0,answered=false,started,results=[];
function reset(){seq=shuffle(questions);i=0;score=0;started=new Date();results=[];draw();}
function draw(){wrap.replaceChildren();answered=false;if(i===seq.length){wrap.append(el('p','','De oefening is afgerond'),el('p','','Dit is het einde van jouw toets.'),el('p','','Kijk goed in de opdracht wat je met jouw resultaat moet doen.'),el('h3','','De score is '+score+' van de '+seq.length));if(page.meta.certificaat==='ja')wrap.append(certificateForm({title:lesson.title,score,total:seq.length,started,finished:new Date(),answers:results.slice()}));wrap.append(actionButton('Herstart',reset));return;}const q=seq[i],status=el('p','','Vraag '+(i+1)+' van '+seq.length),title=el('h3','',q.title),options=el('div','quiz-options'),feedback=el('div','quiz-feedback'),next=actionButton('Volgende',()=>{i++;draw();});feedback.setAttribute('aria-live','polite');next.disabled=true;const buttons=[],shuffled=shuffle(q.answers);for(const a of shuffled){const b=actionButton(a.text,()=>{if(answered)return;answered=true;if(a.correct)score++;results.push({title:q.title,correct:a.correct,selected:String.fromCharCode(65+shuffled.indexOf(a)),expected:String.fromCharCode(65+shuffled.findIndex(x=>x.correct))});buttons.forEach(x=>x.disabled=true);b.classList.add(a.correct?'correct':'incorrect');feedback.append(el('h3','','Feedback'),el('p','',a.correct?'Het antwoord is helemaal goed!':'Dit antwoord is helaas niet juist'));next.disabled=false;next.focus();});buttons.push(b);options.append(b);}wrap.append(status,title,options,feedback,next);}
reset();}
function renderSlideshow(main,page){const outer=el('div','plain slideshow'),bar=el('div','slideshow-controls'),counter=el('span'),panel=el('div','slide-content');let i=0;const prev=actionButton('Vorige',()=>{i--;draw();}),next=actionButton('Volgende',()=>{i++;draw();});counter.setAttribute('aria-live','polite');bar.append(prev,counter,next);outer.append(bar,panel);main.append(outer);function draw(){counter.textContent='Slide '+(i+1)+' van '+page.tabs.length;prev.disabled=i===0;next.disabled=i===page.tabs.length-1;panel.replaceChildren(el('h3','',page.tabs[i].title),markdown(page.tabs[i].body));}draw();}
function renderImageText(main,page){const outer=el('div','plain image-text'),body=el('div');body.append(markdown(page.body));outer.append(body);const u=allowedURL(page.meta.afbeelding||'');if(u){const btn=el('button','image-preview'),im=el('img');btn.type='button';btn.setAttribute('aria-label','Afbeelding vergroten');im.src=u.href;im.alt=page.meta.alt||'';btn.append(im);btn.addEventListener('click',()=>showImage(u,im.alt));outer.append(btn);}main.append(outer);}
function showIntro(){const d=$('help-dialog'),content=$('help-content');$('help-title').textContent='Introductie';content.replaceChildren(markdown(lesson.intro),actionButton('Aan de slag',()=>d.close()));d.showModal();}

function render(){const main=$('hoofdinhoud'),id=location.hash.slice(1)||'page1',page=lesson.pages.find(p=>p.id===id&&p.type!=='link');active=page?.id||'page1';$('pagina-titel').textContent=page?.title||lesson.meta.starttitel||'Startpagina';document.title=$('pagina-titel').textContent+' - '+lesson.title;main.replaceChildren();main.scrollTop=0;try{if(!page)renderStart(main);else if(page.type==='tabs')renderTabs(main,page);else if(page.type==='quiz')renderQuiz(main,page);else if(page.type==='slideshow')renderSlideshow(main,page);else if(page.type==='afbeelding-tekst')renderImageText(main,page);else if(['video','embed'].includes(page.type))renderMedia(main,page);else{const p=el('div','plain');p.append(markdown(page.body));main.append(p);}}catch(e){main.append(el('p','error',e.message));}
 const ids=['page1',...lesson.pages.filter(x=>x.type!=='link').map(x=>x.id)],pos=ids.indexOf(active),sequential=lesson.meta.navigatie==='volgorde';$('prev').disabled=!sequential||pos<=0;$('next').disabled=!sequential||pos>=ids.length-1;$('prev').onclick=()=>go(ids[pos-1]);$('next').onclick=()=>go(ids[pos+1]);main.focus({preventScroll:true});}
function showHelp(){if(lesson.meta.introductie==='ja'){showIntro();return;}const d=$('help-dialog'),content=$('help-content');content.replaceChildren();let u=lesson.meta.hulp&&allowedURL(lesson.meta.hulp);if(u){content.append(iframeFor(u,'Hulpvideo'),openLink(u,'Open hulpvideo in een nieuw tabblad'));}else content.append(el('p','','Vraag de docent om hulp als een stap niet lukt.'));if(lesson.meta.makers){const credit=el('p','','Origineel lesmateriaal: '+lesson.meta.makers+' · '+(lesson.meta.licentie||''));const source=lesson.meta.bron&&allowedURL(lesson.meta.bron);if(source){credit.append(document.createTextNode(' · '),openLink(source,'Bron'));}content.append(credit);}d.showModal();}
function validLessonPath(path){
  if(typeof path!=='string')return false;
  const segments=path.split('/');
  return segments.length>=3&&segments[0]==='lessen'&&segments.slice(1).every(s=>/^[\p{L}\p{N}][\p{L}\p{N}_. -]*$/u.test(s)&&s.toLowerCase()!=='archief')&&segments.at(-1).endsWith('.md')&&segments.at(-1)!=='map.md';
}
async function lessonAddress(){
  let path=new URLSearchParams(location.search).get('les')||'les.md';
  if(!validLessonPath(path)){
    if(!/^[\p{L}\p{N}_ -]+\.md$/u.test(path))throw Error('Kies een lesbestand in de map lessen.');
    const response=await fetch(new URL('leskoppelingen.json',location.href),{cache:'no-store'});
    if(!response.ok)throw Error('Oude leskoppeling niet gevonden.');
    const aliases=await response.json();path=Object.hasOwn(aliases,path)?aliases[path]:null;
    if(!validLessonPath(path))throw Error('Les niet gevonden.');
  }
  return new URL('../'+path.split('/').map(encodeURIComponent).join('/'),location.href);
}
async function init(){try{lessonURL=await lessonAddress();const response=await fetch(lessonURL,{cache:'no-store'});if(!response.ok)throw Error('Les niet gevonden (HTTP '+response.status+').');lesson=parseLesson(await response.text());$('les-titel').textContent=lesson.title;$('home').onclick=()=>go('page1');$('help').onclick=showHelp;$('close-help').onclick=()=>$('help-dialog').close();$('help-dialog').addEventListener('close',()=>$('help-content').replaceChildren());$('help-dialog').addEventListener('click',e=>{if(e.target===$('help-dialog'))$('help-dialog').close();});if(!location.hash)history.replaceState(null,'','#page1');window.addEventListener('hashchange',render);render();if(lesson.meta.introductie==='ja'){ $('help').title='Introductie';$('help').setAttribute('aria-label','Introductie');if(active==='page1')showIntro();}}catch(e){$('les-titel').textContent='Digiles';$('pagina-titel').textContent='Les niet beschikbaar';$('hoofdinhoud').replaceChildren(el('p','error',e.message));$('help').disabled=true;$('home').disabled=true;}}
if(typeof module!=='undefined'&&module.exports){module.exports={parseLesson,readMeta,splitHeadings};}else init();
