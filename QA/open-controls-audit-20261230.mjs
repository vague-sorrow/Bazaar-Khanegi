import {chromium} from "playwright";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {createServer} from "node:http";
import path from "node:path";
const dir="test-results/visual-audit-open-controls/release-final";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const root=path.resolve("out")+path.sep;
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".woff2":"font/woff2",".txt":"text/plain"};
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,"http://localhost").pathname),file=path.resolve(root,"."+name+(name.endsWith("/")?"index.html":""));if(!file.startsWith(root))throw Error("outside");res.setHeader("content-type",mime[path.extname(file)]||"application/octet-stream");res.end(await readFile(file));}catch{res.writeHead(404).end();}});
let port;
for(let i=0;i<20;i++){try{port=35000+Math.floor(Math.random()*20000);await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});break;}catch{port=undefined;}}
if(!port)throw Error("no test port");
const base="http://127.0.0.1:"+port;
const result=[];
for(const width of [320,390,768,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
 const p=await context.newPage();
 p.on("pageerror",e=>result.push({width,error:e.message}));
 const go=async route=>{await p.goto(base+route);await p.waitForTimeout(200);};
 const snap=async name=>{
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:dir+"/"+width+"-"+name+".png"});
  const m=await p.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));
  result.push({width,name,...m});
 };
 const login=async id=>{await go("/login/");const b=p.getByRole("button",{name:/امتحان امکانات/});if(await b.getAttribute("aria-expanded")!=="true")await b.click();await p.getByTestId("demo-account-"+id).click();await p.waitForURL(/account\/$/);};
 const open=async(selector,name)=>{
  const trigger=p.locator(selector);await trigger.scrollIntoViewIfNeeded();await trigger.click();
  const menu=p.locator(".search-select-panel:visible");await menu.waitFor();await snap(name);
  await menu.getByRole("combobox").press("Escape");
 };
 await go("/browse/");
 if(width<1024)await p.getByRole("button",{name:"فیلترها",exact:true}).click();
 await p.locator(".filters:visible .search-select-trigger").first().click();
 await p.locator(".filters:visible .search-select-options [role=option]").nth(3).hover();
 await snap("browse-wrapped-category");
 await go("/browse/?panel=city");await p.locator(".city-dialog").waitFor();
 await snap("city-mobile-or-desktop");
 for(const id of ["L05","L21","L36"]){await go("/listing/?id="+id);await p.locator(".detail .save").click();await p.locator(".detail .save[aria-pressed=true]").waitFor();}
 await go("/saved/");await open("#saved-category","saved-category-open");
 await login("A01");await go("/publish/");await open("#leaf","publish-two-line");
 await go("/request/?listing=L05");await open("#delivery","request-delivery");
 await go("/support/");await open("#support-topic","support-topic");
 await login("A02");await go("/listing/?id=L05");await p.locator(".detail").waitFor();await snap("listing-owner");
 await go("/mine/");await p.locator(".mine-page").waitFor();await snap("manage-listings");
 await go("/edit/?id=L05");await p.locator(".editor-step-link").nth(1).click();await p.locator("#kind").waitFor();
 for(const id of await p.locator(".listing-editor .search-select-trigger").evaluateAll(els=>els.map(e=>e.id).filter(Boolean))){
  await open("#"+id,"edit-"+id);
 }
 await context.close();
}
await browser.close();server.close();
await writeFile(dir+"/audit.json",JSON.stringify(result,null,2));
console.log(JSON.stringify({screenshots:result.filter(x=>x.name).length,failures:result.filter(x=>x.error||x.scroll>x.w)},null,2));
