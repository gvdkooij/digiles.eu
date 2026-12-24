// Uitvoeren vanaf de hoofdmap met node tests/handleidingen.cjs
const fs=require("node:fs"), assert=require("node:assert/strict");
global.marked=require("../assets/pdf/marked.min.js");
global.pdfMake=require("../assets/pdf/pdfmake.min.js");
require("../assets/pdf/vfs_fonts.js");
const build=require("../scripts/handleiding.js");
async function test(){
  const sources=new Set();
  let links=0;
  for(const entry of fs.readdirSync("lessen",{recursive:true})){
    if(!entry.endsWith(".md")) continue;
    const link=fs.readFileSync("lessen/"+entry,"utf8").match(/^handleiding: (assets\/handleidingen\/.+)$/m)?.[1];
    if(!link) continue;
    assert.match(link,/^assets\/handleidingen\/[a-z0-9-]+\.md$/);
    sources.add(link);
    links++;
  }
  assert.ok(links>0);
  for(const path of sources){
    const text=fs.readFileSync(path,"utf8");
    assert.match(text,/^# .+/);
    const doc=build(text);
    assert.ok(doc.content.length>1,path);
    const data=await new Promise(resolve=>pdfMake.createPdf(doc).getBuffer(resolve));
    assert.equal(data.slice(0,5).toString(),"%PDF-",path);
  }
  console.log(links+" leskoppelingen, "+sources.size+" handleidingen gegenereerd");
}
test().catch(error=>{console.error(error);process.exitCode=1});
