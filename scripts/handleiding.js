"use strict";
// Markdown wordt alleen als tekst en opmaak gelezen. Geen HTML of externe afbeeldingen laden.
function handleidingPdf(markdown) {
  const tokens = marked.lexer(markdown, {gfm:true});
  const title = tokens.find(t=>t.type==="heading")?.text || "Docentenhandleiding";
  const navy="#202053", teal="#006e67";
  function inline(items) {
    return items.map(t=>{
      if(t.type==="br") return "\n";
      const text=t.tokens ? inline(t.tokens) : (t.text ?? t.raw);
      if(t.type==="strong") return {text,bold:true};
      if(t.type==="em") return {text,italics:true};
      if(t.type==="del") return {text,decoration:"lineThrough"};
      if(t.type==="link" && /^https?:\/\//i.test(t.href))
        return {text,link:t.href,color:teal,decoration:"underline"};
      return text;
    });
  }
  function table(t) {
    const body=[t.header,...t.rows].map((row,r)=>row.map(cell=>({
      text:inline(cell.tokens),bold:r===0,color:r?navy:"white",
      fillColor:r===0?navy:r%2?"#edf4f8":"#f8fafc",margin:[3,4,3,4]
    })));
    const n=t.header.length;
    return {table:{headerRows:1,dontBreakRows:body.every(row=>row.every(cell=>JSON.stringify(cell.text).length<700)),
      widths:n===3?[100,148,"*"]:n===2?[153,"*"]:Array(n).fill("*"),body},
      layout:{hLineColor:()=>"white",vLineColor:()=>"white"},
      fontSize:10,margin:[0,5,0,9]};
  }
  function blocks(items) {
    return items.filter(t=>t.type!=="space").map(t=>{
      if(t.type==="table") return table(t);
      if(t.type==="list") return {[t.ordered?"ol":"ul"]:t.items.map(i=>({stack:blocks(i.tokens)})),
        ...(t.ordered?{start:t.start}:{}),markerColor:teal,margin:[5,0,0,4]};
      if(t.type==="blockquote") return {stack:blocks(t.tokens),margin:[14,4,0,4],italics:true};
      if(t.type==="hr") return {canvas:[{type:"line",x1:0,y1:0,x2:490,y2:0,lineColor:teal}],margin:[0,6,0,6]};
      const text=t.tokens?inline(t.tokens):(t.text||t.raw);
      if(t.type==="heading") return {text,headlineLevel:t.depth,fontSize:t.depth===1?24:t.depth===2?15:12,
        bold:true,color:t.depth===2?teal:navy,margin:[0,t.depth===1?0:8,0,5]};
      if(/^Update datum:/i.test(t.text)) return {text,color:"#53637b",fontSize:10,margin:[0,0,0,8]};
      return {text,margin:[0,0,0,4]};
    });
  }
  const content=blocks(tokens);
  if(!content.length) throw Error("Leeg Markdown-bestand");
  return {info:{title,author:"Rik Santegoets en Waldo van Hemert"},pageSize:"A4",
    pageMargins:[44,55,44,50],defaultStyle:{fontSize:11,lineHeight:1.12,color:"#202944"},
    header:{columns:[{text:"DIGILES",bold:true,color:teal,characterSpacing:2},
      {text:"Docentenhandleiding",alignment:"right",color:navy}],margin:[44,23,44,0],fontSize:10},
    footer:(page,total)=>({columns:[{text:"Rik Santegoets en Waldo van Hemert   ·   CC BY-NC-SA   ·   Digiles.eu"},
      {text:page+" / "+total,width:55,alignment:"right"}],fontSize:9,color:"#53637b",margin:[44,19,44,0]}),
    pageBreakBefore:(node,following)=>!!node.headlineLevel && following.length===0,content};
}

// Bouw de leesweergave met DOM-nodes, zonder HTML uit de les uit te voeren.
function leesweergave(root, tokens){
  function add(parent,tag){
    const node=document.createElement(tag);
    parent.append(node);
    return node;
  }
  function render(parent,items){
    for(const t of items){
      if(t.type==="space") continue;
      if(t.type==="table"){
        for(const row of t.rows){
          const group=add(parent,"dl");
          row.forEach((cell,i)=>{
            render(add(group,"dt"),t.header[i].tokens);
            render(add(group,"dd"),cell.tokens);
          });
        }
        continue;
      }
      if(t.type==="list"){
        const list=add(parent,t.ordered?"ol":"ul");
        if(t.ordered) list.start=t.start;
        for(const item of t.items) render(add(list,"li"),item.tokens);
        continue;
      }
      const tags={paragraph:"p",strong:"strong",em:"em",del:"del",codespan:"code",
        code:"code",blockquote:"blockquote",hr:"hr",br:"br"};
      const tag=t.type==="heading"?"h"+t.depth:tags[t.type];
      let target=tag?add(parent,tag):parent;
      if(t.type==="link" && /^https?:\/\//i.test(t.href)){
        target=add(parent,"a");
        target.href=t.href;
        target.rel="noopener noreferrer";
        target.target="_blank";
      }
      if(t.tokens) render(target,t.tokens);
      else if(!["hr","br"].includes(tag)) target.append(t.text??t.raw);
    }
  }
  render(root,tokens);
  add(root,"footer").textContent="Rik Santegoets en Waldo van Hemert · CC BY-NC-SA · Digiles.eu";
  root.hidden=false;
}

function laadScript(src){
  return new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=src;
    script.onload=resolve;
    script.onerror=reject;
    document.head.append(script);
  });
}

async function actuelePdf(base,source){
  let cache,key,version;
  try{
    if(window.caches && window.crypto?.subtle){
      const input=new TextEncoder().encode("pdf-v1\n"+source);
      const digest=await crypto.subtle.digest("SHA-256",input);
      version=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
      cache=await caches.open("digiles-handleidingen");
      key=new URL(base+".pdf?gegenereerd=1",location.href).href;
      const saved=await cache.match(key);
      if(saved?.headers.get("X-Digiles-Version")===version) return await saved.blob();
    }
  }catch{cache=null;}
  await laadScript("assets/pdf/pdfmake.min.js");
  await laadScript("assets/pdf/vfs_fonts.js");
  const blob=await new Promise(resolve=>pdfMake.createPdf(handleidingPdf(source)).getBlob(resolve));
  if(cache){
    const response=new Response(blob,{headers:{"Content-Type":"application/pdf","X-Digiles-Version":version}});
    cache.put(key,response).catch(()=>{});
  }
  return blob;
}

async function toonHandleiding(){
  const status=document.querySelector("#status");
  const slug=new URLSearchParams(location.search).get("les");
  if(!slug || !/^[a-z0-9-]+$/i.test(slug)){
    status.textContent="Onbekende handleiding. Open de handleiding vanuit het lesmenu.";
    return;
  }
  const base="assets/handleidingen/"+slug;
  const original=document.querySelector("#origineel");
  original.href=base+".pdf";
  original.hidden=false;
  const article=document.querySelector("article");
  let tokens;
  function showText(){
    if(article.hidden) leesweergave(article,tokens);
    status.hidden=true;
  }
  let timer;
  try{
    const response=await fetch(base+".md",{cache:"no-store"});
    if(!response.ok) throw Error("HTTP "+response.status);
    const source=await response.text();
    tokens=marked.lexer(source,{gfm:true});
    const title=tokens.find(t=>t.type==="heading");
    if(!title) throw Error("Titel ontbreekt");
    document.title=document.querySelector("#titel").textContent=title.text;
    const mobile=matchMedia("(max-width: 900px), (pointer: coarse)").matches ||
      navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if(mobile || !navigator.pdfViewerEnabled) showText();
    else timer=setTimeout(showText,5000);
    const blob=await actuelePdf(base,source);
    clearTimeout(timer);
    const link=document.querySelector("#download");
    link.href=URL.createObjectURL(blob);
    link.download=slug+".pdf";
    link.hidden=false;
    if(article.hidden){
      const frame=document.querySelector("iframe");
      frame.src=link.href;
      frame.hidden=false;
      status.hidden=true;
    }
  }catch(error){
    clearTimeout(timer);
    if(tokens?.some(t=>t.type==="heading")) showText();
    else status.textContent="De handleiding kon niet worden geladen. Probeer opnieuw of open de originele PDF.";
    console.error(error);
  }
}
if(typeof document!=="undefined") toonHandleiding();
if(typeof module!=="undefined") module.exports=handleidingPdf;
