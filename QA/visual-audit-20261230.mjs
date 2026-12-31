import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const root = path.resolve("out");
const dir = path.resolve("test-results/visual-audit-20261230", process.argv[2] || "before");
await mkdir(dir,{recursive:true});
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".ico":"image/x-icon",".txt":"text/plain"};
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,"http://localhost").pathname);const f=path.resolve(root,"."+name+(name.endsWith("/")?"index.html":""));if(!f.startsWith(root+path.sep))throw Error("outside root");res.setHeader("content-type",mime[path.extname(f)]||"application/octet-stream");res.end(await readFile(f));}catch{res.writeHead(404).end();}});
let port;for(let n=0;n<10;n++){try{port=35000+Math.floor(Math.random()*20000);await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve)});break;}catch{port=undefined;}}
if(!port)throw Error("No port");
const base="http://127.0.0.1:"+port;
const browser=await chromium.launch({channel:"chrome",headless:true});
const results=[];
const widths=process.argv.slice(3).map(Number).filter(Boolean);
for(const width of widths.length?widths:[320,390,768,1440]){
 const ctx=await browser.newContext({viewport:{width,height:width<768?844:960},reducedMotion:"reduce",deviceScaleFactor:1});
 const page=await ctx.newPage();
 const troubles=[];page.on("pageerror",e=>troubles.push(String(e)));page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(base))troubles.push(r.status()+" "+r.url())});
 const go=async route=>{await page.goto(base+route,{waitUntil:"domcontentloaded"});await page.waitForTimeout(250);await page.evaluate(()=>document.fonts.ready);};
 const cap=async(name,route,selector,full=false)=>{try{await go(route);await page.locator(selector).first().waitFor({state:"visible",timeout:7500});await page.evaluate(()=>document.fonts.ready);
   const metrics=await page.evaluate(()=>{const d=document.documentElement;const b=document.body;return {title:document.title,heading:[...document.querySelectorAll("h1")].map(x=>x.textContent.trim()),scrollWidth:d.scrollWidth,innerWidth:innerWidth,pageHeight:d.scrollHeight,brokenImages:[...document.images].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.getAttribute("src")).slice(0,10),nativeSelects:document.querySelectorAll("select:enabled").length,controlsTooSmall:[...document.querySelectorAll("button,a[href],input,select,textarea")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&(r.height<32||r.width<28)&&getComputedStyle(e).visibility==="visible"}).map(e=>({label:(e.getAttribute("aria-label")||e.textContent.trim()||e.getAttribute("placeholder")||e.tagName).slice(0,65),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)})).slice(0,15)}});
   await page.evaluate(()=>window.scrollTo(0,0)); await page.screenshot({path:path.join(dir,width+"-"+name+".png"),animations:"disabled",fullPage:full});
   results.push({width,name,route,url:page.url().replace(base,""),...metrics,errors:troubles.splice(0)});
 }catch(e){results.push({width,name,route,error:String(e),errors:troubles.splice(0)});await page.screenshot({path:path.join(dir,width+"-"+name+"-error.png"),animations:"disabled"}).catch(()=>{});}};
 const login=async id=>{await go("/login/");const toggle=page.getByRole("button",{name:/امتحان امکانات/});if(await toggle.getAttribute("aria-expanded")!=="true")await toggle.click();await page.getByTestId("demo-account-"+id).click();await page.waitForURL(/account\//,{timeout:8000});};
 await cap("home","/",".hero",true);
 await cap("catalog","/browse/",".products");
 await cap("category-results","/browse/?category=art",".products");
 await cap("categories","/categories/",".category-directory-grid",true);
 await cap("makers","/makers/",".maker-spot",true);
 await cap("maker","/maker/?id=M01",".maker-profile",true);
 await cap("listing","/listing/?id=L05",".detail",true);
 await cap("login","/login/",".auth-form-card",true);
 try{await page.getByRole("button",{name:"ثبت‌نام",exact:true}).click();await page.locator(".auth-fields").waitFor({state:"visible"});await page.screenshot({path:path.join(dir,width+"-signup.png"),animations:"disabled",fullPage:true});}catch(e){results.push({width,name:"signup",error:String(e)});}
 await cap("support-guest","/support/",".support-faq-list",true);
 await cap("saved-guest","/saved/",".empty-state");
 await login("A10").catch(e=>results.push({width,name:"A10-login",error:String(e)}));
 await cap("account","/account/",".account-identity",true);
 await cap("profile","/account/profile/",".images",true);
 await cap("inbox","/inbox/",".threadRow",true);
 await cap("requests-buy","/requests/?view=sent",".threadRow",true);
 await cap("requests-sell","/requests/?view=received",".threadRow",true);
 await cap("mine","/mine/",".work",true);
 await cap("publish","/publish/","#leaf",true);
 await cap("support-auth","/support/",".support-compose",true);
 await cap("saved-auth","/saved/",".empty-state",true);
 await go("/listing/?id=L05"); await page.getByRole("button",{name:"ذخیره آگهی"}).first().click(); await page.getByRole("button",{name:"حذف از ذخیره‌ها"}).first().waitFor({state:"visible"});
 await go("/listing/?id=L21"); await page.getByRole("button",{name:"ذخیره آگهی"}).first().click(); await page.getByRole("button",{name:"حذف از ذخیره‌ها"}).first().waitFor({state:"visible"});
 await cap("saved-filled","/saved/",".saved-controls",true);
 await go("/inbox/"); const thread=await page.locator(".inbox-threads .threadRow").first().getAttribute("href");
 if(thread) await cap("conversation",thread,".compose",true);
 await login("A01").catch(e=>results.push({width,name:"A01-login",error:String(e)}));
 await cap("request","/request/?listing=L05",".orderForm",true);
 try {await page.getByLabel("مقدار").fill("۲");await page.getByRole("button",{name:"مرور درخواست"}).click();await page.locator(".orderForm").waitFor({state:"visible"}); await page.screenshot({path:path.join(dir,width+"-request-review.png"),animations:"disabled",fullPage:true});}catch(e){results.push({width,name:"request-review",error:String(e)});}
 await cap("missing","/listing/?id=not-a-listing",".route-empty",true);
 await cap("404","/404.html",".route-empty",true);
 await login("A02").catch(e=>results.push({width,name:"A02-login",error:String(e)}));
 await cap("edit","/edit/?id=L05","#leaf",true);
 try{await page.getByRole("button",{name:"ادامه",exact:true}).click();await page.locator("#title").waitFor({state:"visible",timeout:5000});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(dir,width+"-editor-fields.png"),animations:"disabled",fullPage:true});
 await page.locator("#kind").click();await page.locator(".search-select-options").waitFor({state:"visible"});await page.screenshot({path:path.join(dir,width+"-editor-dropdown.png"),animations:"disabled"});await page.keyboard.press("Escape");
 await page.getByRole("button",{name:"ادامه",exact:true}).click();await page.waitForTimeout(300);await page.screenshot({path:path.join(dir,width+"-editor-review.png"),animations:"disabled",fullPage:true});}catch(e){results.push({width,name:"editor-fields",error:String(e)});}
 await ctx.close();
 console.log("captured",width,results.filter(r=>r.width===width).length);
 await writeFile(path.join(dir,"audit.json"),JSON.stringify(results,null,2));
}
await browser.close();server.close();
console.log(JSON.stringify({count:results.length,failures:results.filter(x=>x.error||x.scrollWidth>x.innerWidth||x.brokenImages?.length||x.errors?.length)},null,2));
