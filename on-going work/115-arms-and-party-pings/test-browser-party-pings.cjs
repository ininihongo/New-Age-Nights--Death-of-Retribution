const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage(mobile?{isMobile:true,hasTouch:true,viewport:{width:800,height:520}}:{viewport:{width:900,height:690}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(mobile=>{
    if(mobile)for(const storage of ['nan-browser-preview:',''])localStorage.setItem(storage+'ember-realms-v1-view-style',JSON.stringify('flat'));
    const paint=CanvasRenderingContext2D.prototype.stroke,ring=CanvasRenderingContext2D.prototype.ellipse;
    window.pingPaint={marks:0,rings:0,positions:[]};
    CanvasRenderingContext2D.prototype.stroke=function(...args){
     if(this.canvas.id==='map'&&this.strokeStyle==='#a3f8ff')window.pingPaint.marks++;
     return paint.apply(this,args);
    };
    CanvasRenderingContext2D.prototype.ellipse=function(x,y,r,...args){
     if(this.canvas.id==='map'&&this.strokeStyle==='#8ff6ff'){
      window.pingPaint.rings++;window.pingPaint.positions.push([x,y,r]);
      if(window.pingPaint.positions.length>300)window.pingPaint.positions.shift();
     }
     return ring.call(this,x,y,r,...args);
    };
   },mobile);
   const tap=loc=>mobile?loc.tap():loc.click();
   await page.goto(process.env.BROWSER_URL);
   await tap(page.locator('#solo'));
   await tap(page.locator('#characterCreator button[type=submit]'));
   await page.waitForSelector('body[data-playing=true]');
   if(await page.locator('#dialog').evaluate(d=>d.open))await tap(page.locator('#close'));
   const map=page.locator('#map'),box=await map.boundingBox();
   const openPing=async()=>{await tap(page.locator('#openMenu'));await tap(page.locator('#partyPing'));};
   await openPing();await page.waitForFunction(()=>document.getElementById('gameMenu').hidden);
   if(!mobile){
    await page.keyboard.press('Escape');assert.match(await page.locator('#notice').textContent(),/cancelled/);
    await openPing();
    await page.mouse.click(box.x+box.width*.5+55,box.y+box.height*.5);
   }else await page.touchscreen.tap(box.x+box.width*.5+45,box.y+box.height*.5);
   await page.waitForFunction(()=>document.getElementById('notice').textContent.includes('Only you can see it'));
   // Wait for different impact radii from real requestAnimationFrame calls.
   await page.waitForFunction(()=>new Set(window.pingPaint.positions.map(row=>Math.round(row[2]))).size>=3);
   assert(await page.evaluate(()=>window.pingPaint.marks)>1,'world marker and expanding floor ring painted');
   assert.deepEqual(errors,[]);
   console.log('PASS: '+(mobile?'touch':'mouse and Escape')+' party ping on '+await map.getAttribute('data-renderer'));
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
