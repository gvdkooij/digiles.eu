const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {}),headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>route.request().url().startsWith("http://127.0.0.1:8765/")?route.continue():route.abort());
 const load=async(path="")=>{await page.goto("http://127.0.0.1:8765/index.html"+path);await page.reload();await page.locator("#view .card").first().waitFor();await page.waitForFunction(()=>document.querySelector("#status").hidden)};
 await load();
 assert.equal(await page.locator("#view .card").count(),7);
 assert.deepEqual(await page.locator("#view h2").allTextContents(),["Basisvaardigheden","Programma's","Digitale Veiligheid","Denken als een computer","Artificiële Intelligentie","Projecten","Aftekenlijsten"]);
 await page.screenshot({path:"/tmp/digiles-classic.png",fullPage:true});
 const allFolders=await page.locator(".topic").evaluateAll(els=>els.map(e=>new URL(e.href).hash));
 let count=0, handles=0, maps=0;
 async function crawl(hash){
  await load(hash);
  const external=await page.locator(".btn[target=_blank]").count();
  count+=external;handles+=await page.getByRole("button",{name:"Docentenhandleiding",exact:true}).count();
  const sub=await page.locator(".btn").evaluateAll(els=>els.filter(e=>e.tagName==="A"&&e.getAttribute("href").startsWith("index.html#")).map(e=>new URL(e.href).hash));
  for(const path of sub){maps++;await crawl(path)}
 }
 for(const hash of allFolders)await crawl(hash);
 assert.equal(count,71);assert.equal(handles,68);assert.equal(maps,10);
 await load("#categorie=basisvaardigheden");
 await page.getByRole("button",{name:"Wat ga je leren?",exact:true}).first().click();
 await page.locator("dialog[open]").waitFor();assert.ok((await page.locator("#modal-inhoud").textContent()).length>25);await page.keyboard.press("Escape");
 await load("#categorie=basisvaardigheden&subcategorie=muis-gebruiken");
 assert.equal(await page.locator("#view .card").count(),4);
 assert.equal(await page.locator('a[target="_blank"]').first().getAttribute("href"),"https://xerte.summacollege.nl/play.php?template_id=17397");
 await page.getByRole("button",{name:"Docentenhandleiding",exact:true}).first().click();
 assert.ok(await page.locator("dialog a[target=_blank]").count());await page.keyboard.press("Escape");
 await page.goto("http://127.0.0.1:8765/index.html#categorie=archief");await page.getByText("Deze map staat niet in het lesmenu.").waitFor();
 // Test a moved lesson and arbitrary depth, not just the external links.
 const dir="lessen/test-map/deel/dieper";fs.mkdirSync(dir,{recursive:true});
 for(const d of ["lessen/test-map","lessen/test-map/deel",dir])fs.writeFileSync(d+"/map.md","# "+d.split("/").at(-1)+"\n");
 fs.writeFileSync(dir+"/test-les.md","# Testles\n\nmodule: Test\n\n## Wat ga je leren?\nicoon: boek\n\nEen map maken.\n\n## De opdracht\nicoon: potlood\n\nMaak een map.\n");
 try{
  await load("#categorie=test-map&subcategorie=deel&pad=test-map%2Fdeel%2Fdieper");
  await page.getByRole("link",{name:"Start het onderdeel →"}).click();
  await page.waitForURL(/lesontwerp\.html/);await page.getByText("Testles",{exact:true}).first().waitFor();
  assert.ok((await page.locator("#terug").getAttribute("href")).includes("pad="));
 }finally{fs.rmSync("lessen/test-map",{recursive:true,force:true})}
 await page.setViewportSize({width:390,height:844});await load();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 assert.deepEqual(errors,[]);
 await browser.close();
 console.log("PASS: 7 categorieën, 10 submappen, 71 startlinks, 68 handleidingen, dialogen, archief, diepe lokale les, mobiel, geen JS-fouten.");
})().catch(e=>{console.error(e);process.exit(1)});
