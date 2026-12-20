'use strict';
(() => {
  const script=document.currentScript, game=script.dataset.game, token=new URLSearchParams(location.search).get('token');
  const embedded=window.parent!==window&&!!token;
  let started=performance.now(),errors={},samples=[],attempts=1,reported=false;
  const post=(type,payload={})=>{if(embedded)window.parent.postMessage({type,game,token,...payload},location.origin)};
  function integrateButton(id){
    const btn=document.getElementById(id);
    if(!btn||!embedded)return;
    btn.textContent=game==='schapenhoeder'?'Bekijk mijn rapport':'Volgende oefening';
    btn.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();post('advance')},{capture:true});
    for(const id of ['reset','restart']){const el=document.getElementById(id);if(el){el.disabled=true;el.style.opacity='.5';}}
  }
  window.training={
    error(label){if(!reported)errors[label]=(errors[label]||0)+1;},
    sample(ms){if(!reported&&Number.isFinite(ms)&&ms>=0)samples.push(ms);},
    finish(result,buttonId){
      if(reported||!embedded)return;
      reported=true;
      const durationMs=Math.round(performance.now()-started);
      const details=Array.isArray(result.details)?result.details.slice():[];
      if(samples.length)details.push('Gemiddelde tijd tussen klikken: '+Math.round(samples.reduce((a,b)=>a+b,0)/samples.length)+' ms');
      post('result',{result:{...result,details,durationMs,attempts,errors:{...errors}}});
      integrateButton(buttonId);
    }
  };
  document.addEventListener('click',e=>{
    if(!reported&&e.target.closest?.('#reset,#restart')){attempts++;post('attempt',{attempts});}
  },true);
  post('ready');
})();
