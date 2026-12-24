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
  const failure=()=>{status.textContent="De nieuwe PDF kon niet worden gemaakt. Probeer opnieuw of open de originele PDF.";};
  const timer=setTimeout(failure,30000);
  try{
    const response=await fetch(base+".md",{cache:"no-store"});
    if(!response.ok) throw Error("HTTP "+response.status);
    const source=await response.text();
    if(!/^#\s+\S/m.test(source)) throw Error("Titel ontbreekt");
    const definition=handleidingPdf(source);
    pdfMake.createPdf(definition).getBlob(blob=>{
      clearTimeout(timer);
      const url=URL.createObjectURL(blob);
      const link=document.querySelector("#download");
      link.href=url;
      link.download=slug+".pdf";
      link.hidden=false;
      document.title=document.querySelector("#titel").textContent=definition.info.title;
      const frame=document.querySelector("iframe");
      if(navigator.pdfViewerEnabled===false){
        status.textContent="Je PDF is klaar. Kies Download PDF om de handleiding te openen.";
      }else{
        frame.src=url;
        frame.hidden=false;
        status.hidden=true;
      }
    });
  }catch(error){clearTimeout(timer);failure();console.error(error);}
}
if(typeof document!=="undefined") toonHandleiding();
if(typeof module!=="undefined") module.exports=handleidingPdf;
