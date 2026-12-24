"use strict";
const root = new URL("lessen/", location.href);
const view = document.querySelector("#view"), nav = document.querySelector("#nav"), status = document.querySelector("#status");
const dialog = document.querySelector("#modal");
const collator = new Intl.Collator("nl", {numeric:true});
const validName = /^[\p{L}\p{N}][\p{L}\p{N}_. -]*$/u;
const palette = {
  geel:["#ffce3c","#f3a51c"], rood:["#e73e29","#f87959"], oranje:["#ee7110","#ffab43"], groen:["#3f9f4a","#257a43"],
  petrol:["#27938e","#166b76"], blauw:["#1e84d0","#345bc1"], paars:["#9a61c7","#7242ad"], magenta:["#cc53b4","#a53891"],
  grijs:["#b0b7ba","#8795a3"], lichtoranje:["#ffbf84","#f49758"], lichtgroen:["#8ed290","#59b681"], lichtturquoise:["#7ad1cd","#40aaa9"],
  lichtblauw:["#86c8f7","#5c9beb"], lila:["#d4aff6","#af82e0"], lichtroze:["#f7aae7","#e17ac8"], "licht koraalroze":["#ffbcb2","#f58e9a"]
};
let config, sequence=0;
const cache=new Map();
function make(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el}
function safeExternal(value){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u:null}catch{return null}}
function excluded(name){return name.toLowerCase()==="archief" || config.lessen.uitgeslotenMappen.some(n=>n.toLowerCase()===name.toLowerCase())}
function address(path,dir=true){return new URL(path.map(encodeURIComponent).join("/")+(dir&&path.length?"/":""),root)}
function href(path){const q=new URLSearchParams();if(path.length)q.set("categorie",path[0]);if(path.length>=2)q.set("subcategorie",path[1]);if(path.length>2)q.set("pad",path.join("/"));return "index.html"+(q.size?"#"+q:"")}
function selected(){const q=new URLSearchParams(location.hash.slice(1));return (q.get("pad")||[q.get("categorie"),q.get("subcategorie")].filter(Boolean).join("/")).split("/").filter(Boolean)}
async function get(url){const res=await fetch(url,{cache:"no-cache"});if(!res.ok)throw Error(url.pathname+" geeft HTTP "+res.status);return res.text()}
function parse(text){
 const parts=text.split(/^<!-- lesinhoud -->[ \t]*$/m,2),hasLesson=parts.length===2;
 const lines=parts[0].replace(/^\uFEFF/,"").trimStart().split(/\r?\n/);const title=lines.shift()?.match(/^#\s+(.+)$/)?.[1]?.trim();if(!title)throw Error("Titel ontbreekt");
 const data={titel:title,hasLesson}, fields=new Set(["module","cursus","volgorde","kleur","icoon","afbeelding","alt","omschrijving","link","handleiding","beschikbaar","zichtbaar","aftekenlijst"]);
 let i=0;for(;i<lines.length;i++){if(!lines[i].trim())continue;const m=lines[i].match(/^([a-z]+):\s*(.*)$/i);if(!m||!fields.has(m[1].toLowerCase()))break;data[m[1].toLowerCase()]=m[2].trim()}
 // Extract the entire section, not just its first paragraph.
 const section=lines.slice(i).join("\n").split(/^##\s+/m).find(x=>x.startsWith("Wat ga je leren?"));
 if(section)data.doelen=section.split("\n").slice(1).join("\n").replace(/^icoon:.*\n/m,"").trim();
 return data;
}
async function listing(path){
 const url=address(path),html=new DOMParser().parseFromString(await get(url),"text/html"), entries=new Map();
 if(!/^(?:index of|directory listing for)\s/i.test(html.title.trim())) throw Error("Geen openbare maplijst voor "+url.pathname+". Controleer Nginx autoindex.");
 for(const link of html.querySelectorAll("a[href]")){
  try{const u=new URL(link.getAttribute("href"),url);if(u.origin!==url.origin||!u.pathname.startsWith(url.pathname))continue;
   const dir=u.pathname.endsWith("/"),name=decodeURIComponent(u.pathname.slice(url.pathname.length).replace(/\/$/,""));
   if(!validName.test(name)||excluded(name)||(!dir&&(!name.endsWith(".md")||name==="map.md")))continue;
   entries.set(name,{name,dir,path:[...path,name]});
  }catch{}
 }
 return [...entries.values()];
}
async function readEntry(entry){
 const file=entry.dir?[...entry.path,"map.md"]:entry.path;
 try{return {...entry,...parse(await get(address(file,false)))}}
 catch(e){if(entry.dir)return {...entry,titel:entry.name};throw e}
}
function sort(a,b){const rank=x=>x.volgorde&&Number.isFinite(Number(x.volgorde))?Number(x.volgorde):Infinity;return rank(a)-rank(b)||collator.compare(a.titel,b.titel)}
async function folder(path){
 const key=path.join("/");
 if(!cache.has(key))cache.set(key,(async()=>{
  const results=await Promise.allSettled((await listing(path)).map(readEntry));
  const failures=results.filter(r=>r.status==="rejected");
  return {items:results.filter(r=>r.status==="fulfilled").map(r=>r.value).filter(x=>!["nee","false"].includes(x.zichtbaar?.toLowerCase())).sort(sort), failures};
 })().catch(e=>{cache.delete(key);throw e}));
 return cache.get(key);
}
function icon(item){
 const box=make("div","icon"),img=make("img");img.alt="";
 if(/^assets\/menu\/[a-z0-9-]+\.png$/i.test(item.afbeelding||""))img.src=item.afbeelding;
 else if(/^[a-z0-9-]+$/.test(item.icoon||"")){img.src="assets/menu/"+item.icoon+".svg";img.className="lucide"}
 else return null;
 img.addEventListener("error",()=>{img.src="assets/menu/book-open.svg";img.className="lucide"},{once:true});box.append(img);return box
}
function color(item){
 const pair=item.kleur?.split(",").map(x=>x.trim());if(pair?.length===2&&pair.every(x=>/^#[0-9a-f]{6}$/i.test(x)))return pair;
 return palette[item.kleur?.toLowerCase()]||palette.blauw;
}
function button(link,label,external=false){const a=make("a","btn",label);a.href=link;if(external){a.target="_blank";a.rel="noopener noreferrer"}return a}
function showModal(title,content){document.querySelector("#modal-titel").textContent=title;document.querySelector("#modal-inhoud").replaceChildren(content);dialog.showModal()}
function goals(item){const b=make("button","btn","Wat ga je leren?");b.type="button";b.onclick=()=>showModal("Wat ga je leren?",make("div","",item.doelen));return b}
function teacher(item){const b=make("button","btn","Docentenhandleiding");b.type="button";b.onclick=()=>{const content=make("div");content.append(make("p","","Voor de docentenhandleiding kan een wachtwoord nodig zijn."),button(safeExternal(item.handleiding).href,"Ga naar de docentenhandleiding",true));showModal("Docentenhandleiding",content)};return b}

function contactCard(){
 const info=config.contact;
 if(!info?.zichtbaar)return null;
 const el=make("article","card topic contact-card");
 el.style.background="linear-gradient(to bottom right,"+color(info).join(",")+")";
 const pict=icon(info);if(pict)el.append(pict);
 el.append(make("h2","",info.titel||"Contact"));
 const buttons=make("div","buttons"),b=make("button","btn","Zoek contact");b.type="button";
 b.onclick=()=>openContact(info);buttons.append(b);el.append(buttons);
 el.addEventListener("click",e=>{if(!b.contains(e.target))b.click()});
 return el;
}
// Contact text is editable in contact.md. Render its Markdown as safe DOM nodes.
function contactInline(target,text){
 const pattern=/(\[([^\]\n]+)\]\(([^)\n]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g;
 let offset=0;
 for(const m of text.matchAll(pattern)){
  target.append(document.createTextNode(text.slice(offset,m.index)));
  if(m[2]!==undefined){
   let url;try{url=new URL(m[3],location.href)}catch{}
   if(url&&["http:","https:","mailto:"].includes(url.protocol)&&!url.username&&!url.password){
    const a=make("a","",m[2]);a.href=url.href;
    if(url.protocol!=="mailto:"&&url.origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}
    target.append(a);
   }else target.append(document.createTextNode(m[2]));
  }else if(m[4]!==undefined)target.append(make("strong","",m[4]));
  else target.append(make("em","",m[5]));
  offset=m.index+m[0].length;
 }
 target.append(document.createTextNode(text.slice(offset)));
}
function contactMarkdown(markdown){
 const fragment=document.createDocumentFragment();
 let paragraph=[],list=null,listTag="";
 const flush=()=>{if(paragraph.length){const p=make("p");contactInline(p,paragraph.join(" "));fragment.append(p);paragraph=[]}};
 for(const raw of markdown.replace(/^\uFEFF/,"").split(/\r?\n/)){
  const line=raw.trim(),heading=line.match(/^#{1,6}\s+(.+)$/),bullet=line.match(/^[-*+]\s+(.+)$/),numbered=line.match(/^\d+[.)]\s+(.+)$/);
  if(!line){flush();list=null;continue}
  if(heading){flush();list=null;const el=make("h3");contactInline(el,heading[1]);fragment.append(el);continue}
  if(bullet||numbered){
   flush();const tag=bullet?"ul":"ol";
   if(!list||listTag!==tag){list=make(tag);listTag=tag;fragment.append(list)}
   const li=make("li");contactInline(li,(bullet||numbered)[1]);list.append(li);continue
  }
  list=null;paragraph.push(line);
 }
 flush();return fragment;
}
async function openContact(info){
 const content=make("div","contact-info");content.append(make("p","","Contactgegevens laden…"));
 showModal(info.titel||"Contact",content);
 try{
  const markdown=await get(new URL("contact.md",location.href));
  if(content.isConnected)content.replaceChildren(contactMarkdown(markdown));
 }catch(e){if(content.isConnected)content.replaceChildren(make("p","","De contactgegevens konden niet worden geladen. Probeer het opnieuw."))}
}
function card(item,depth){
 const top=depth===0&&item.dir,el=make(top?"a":"article","card"+(top?" topic":""));
 if(top)el.href=href(item.path);
 el.style.background="linear-gradient(to bottom right,"+color(item).join(",")+")";
 const pict=icon(item);if(pict)el.append(pict);
 el.append(make("h2","",item.titel));if(item.omschrijving)el.append(make("p","",item.omschrijving));
 if(top){
  const buttons=make("div","buttons"),label=make("span","btn");
  label.append(make("span","","Ga naar de lessen"));
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","2");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");
  const arrow=document.createElementNS(svg.namespaceURI,"path");arrow.setAttribute("d","M4 12h15m-7-7 7 7-7 7");svg.append(arrow);label.append(svg);buttons.append(label);el.append(buttons);return el
 }
 const buttons=make("div","buttons");
 // Leerdoelen horen bij de les, niet bij losse lesonderdelen in een submap.
 if(config.functionaliteiten.leerdoelen&&item.doelen&&(item.dir||depth===1))buttons.append(goals(item));
 if(item.dir)buttons.append(button(href(item.path),"Start de les →"));
 else {
  const external=safeExternal(item.link);const url=item.hasLesson?"test-lesontwerp/lesontwerp.html?"+new URLSearchParams({les:"lessen/"+item.path.join("/")})+"#page1":external?.href||"lesontwerp.html?"+new URLSearchParams({les:item.path.join("/").slice(0,-3)});
  buttons.append(button(url,"Start het onderdeel →",item.hasLesson||!!external));
 }
 if(config.functionaliteiten.docentenhandleidingen && item.handleiding){
  const local = /^assets\/handleidingen\/([a-z0-9-]+)\.(md|pdf)$/i.exec(item.handleiding);
  if(local){
   // Ook oudere, gecachte leskaarten gebruiken de actuele Markdown.
   const url = "handleiding.html?les=" + encodeURIComponent(local[1]);
   buttons.append(button(url,"Docentenhandleiding (PDF)",true));
  }else if(safeExternal(item.handleiding)){
   buttons.append(teacher(item));
  }
 }
 el.append(buttons);return el
}
async function render(){
 const id=++sequence, path=selected();status.hidden=false;status.textContent="Lessen laden…";
 const footer=document.querySelector(".site-footer");if(footer)footer.hidden=path.length>0;
 try {
  if(path.some(n=>!validName.test(n)||excluded(n)))throw Error("Deze map staat niet in het lesmenu.");
  // Resolve each segment against the visible directory entries; no hidden paths through a hash.
  let current=[],crumbs=[];
  for(const name of path){const data=await folder(current);const match=data.items.find(x=>x.dir&&x.name===name);if(!match)throw Error("Deze map bestaat niet of is verborgen.");current.push(name);crumbs.push(match)}
  const data=await folder(path);if(id!==sequence)return;
  nav.replaceChildren();if(path.length){const back=make("a","back","← Terug");back.href=href(path.slice(0,-1));nav.append(back);
   crumbs.forEach((c,i)=>{const a=make("a","",c.titel);a.href=href(path.slice(0,i+1));if(i===crumbs.length-1)a.setAttribute("aria-current","page");nav.append(a)})}
  const grid=make("div","grid"+(path.length===1?" detail":path.length>1?" parts":""));data.items.forEach(x=>grid.append(card(x,path.length)));if(!path.length){const contact=contactCard();if(contact)grid.append(contact)}view.replaceChildren(grid);
  status.textContent=data.failures.length?"Niet alle lessen konden worden geladen.":data.items.length?"":"Geen lessen gevonden.";status.hidden=!status.textContent;
 }catch(e){if(id!==sequence)return;status.textContent=e.message;view.replaceChildren(button(href([]),"Terug naar alle lessen"));nav.replaceChildren()}
}
async function init(){
 config=JSON.parse(await get(new URL("config.json",location.href)));
 if(config.ontwerp.menu!=="klassiek")throw Error("Dit menuontwerp is nog niet beschikbaar. Kies klassiek in config.json.");
 document.querySelector("#site-titel").textContent=config.website.naam;
 const update=document.querySelector("#laatste-update");
 if(update&&config.website.laatsteUpdate){update.textContent="Laatste update: "+config.website.laatsteUpdate;update.hidden=false}
 window.addEventListener("hashchange",render);await render();
}
init().catch(e=>{status.hidden=false;status.textContent=e.message});
