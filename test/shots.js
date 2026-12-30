const {chromium}=require('playwright'),path=require('path');(async()=>{
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const pg=await b.newPage({viewport:{width:1440,height:1000}});const er=[];pg.on('pageerror',e=>er.push(e.message));pg.on('console',m=>m.type()==='error'&&er.push(m.text()));
await pg.goto('file://'+path.resolve(__dirname,'../dist/pedal-workshop.html'));
for(const i of [7,9,10,11]){await pg.click('#addp');await pg.click(`[data-c="${i}"]`);await pg.waitForTimeout(250);await pg.locator('#cv').screenshot({path:`/tmp/c${i}.png`})}
// elle devre: Boş devre + direnç + tel
const ok=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
await pg.click('#addp');await pg.click('[data-c="12"]');await pg.waitForTimeout(200);
const G=async(x,y)=>pg.evaluate(([x,y])=>{const s=document.getElementById('svg'),p=s.createSVGPoint();p.x=x*16;p.y=y*16;const q=p.matrixTransform(s.getScreenCTM());return[q.x,q.y]},[x,y]);
const clk=async(x,y)=>{const[a,b]=await G(x,y);await pg.mouse.move(a,b);await pg.mouse.click(a,b)},drg=async(x,y,u,v)=>{let[a,b]=await G(x,y);await pg.mouse.move(a,b);await pg.mouse.down();[a,b]=await G(u,v);await pg.mouse.move(a,b,{steps:6});await pg.mouse.up()};
await pg.click('[data-a="R"]');await clk(10,10);await pg.keyboard.press('Escape');await drg(4,10,8,10);await drg(12,10,26,10);
ok('bağlantı',(await pg.textContent('#msg')).includes('tamam'),await pg.textContent('#msg'));
await pg.click('[data-a="D"]');await pg.keyboard.press('r');await clk(16,12);await pg.keyboard.press('Escape');await pg.click('[data-a="G"]');await clk(16,14);await pg.keyboard.press('Escape');
ok('diyot T bağlantı',(await pg.textContent('#msg')).includes('tamam'),await pg.textContent('#msg'));
await clk(10,10);await pg.fill('#pv','4k7');ok('değer',await pg.evaluate(()=>JSON.parse(JSON.stringify(document.querySelector('#g').textContent)).includes('4k7')));
await pg.fill('#pv','zzz');await pg.locator('#pv').blur();ok('hatalı değer geri döner',(await pg.inputValue('#pv'))==='4k7',await pg.inputValue('#pv'));
await pg.selectOption('#src','riff');await pg.click('#go');await pg.waitForTimeout(800);
await pg.click('#tp');await clk(16,10);await pg.waitForTimeout(500);ok('prob',(await pg.textContent('#scl')).startsWith('Prob'),await pg.textContent('#scl'));await pg.click('#tp');
await drg(10,10,10,6);ok('taşıma bağlantıyı korur',(await pg.textContent('#msg')).includes('tamam'));await pg.click('#tv');await pg.waitForTimeout(300);
await pg.locator('#cv').screenshot({path:'/tmp/elle.png'});
const n0=await pg.locator('#g [data-part]').count();await clk(10,6);await pg.keyboard.press('Delete');const n1=await pg.locator('#g [data-part]').count();await pg.keyboard.press('Control+z');const n2=await pg.locator('#g [data-part]').count();ok('sil/geri al',n1===n0-1&&n2===n0,[n0,n1,n2]);
// knob
const k=pg.locator('.ped.sel .knob').first();
// dijital
await pg.click('#addp');await pg.click('[data-d="6"]');await pg.waitForTimeout(200);await pg.locator('#pal [data-b="code"]').click();await pg.fill('#dig textarea','tanh(x*');ok('formül hata',(await pg.textContent('[data-err]')).includes('Son geçerli'),await pg.textContent('[data-err]'));await pg.fill('#dig textarea','tanh(x*5)');
await pg.locator('#pal [data-b="shape"]').click();await pg.locator('#dig [data-o]').last().selectOption('7');await pg.waitForTimeout(400);await pg.screenshot({path:'/tmp/dig.png'});
await pg.locator('.knob').first().scrollIntoViewIfNeeded();const bb=await pg.locator('.knob').first().boundingBox(),t0=await pg.locator('.knob').first().getAttribute('title');await pg.mouse.move(bb.x+20,bb.y+20);await pg.mouse.down();await pg.mouse.move(bb.x+20,bb.y-30,{steps:5});await pg.mouse.up();ok('düğme sürükleme',t0!==await pg.locator('.knob').first().getAttribute('title'),t0+' → '+await pg.locator('.knob').first().getAttribute('title'));
// kayıt: önce ağır zinciri kısalt
for(let i=0;i<8;i++){const f=pg.locator('.ped.on .foot').nth(1);await f.click()}await pg.waitForTimeout(1500);console.log(await pg.textContent('#stat'));
await pg.click('#rec');await pg.waitForTimeout(700);const [d]=await Promise.all([pg.waitForEvent('download'),pg.click('#rec')]);const sz=require('fs').statSync(await d.path()).size;ok('kayıt wav',sz>80000,sz);
await pg.click('#tuner');await pg.waitForTimeout(1500);ok('akort',/Mi|La|Re|Si|Sol/.test(await pg.textContent('#tun')),await pg.textContent('#tun'));await pg.click('#tuner');
console.log(await pg.textContent('#stat'));
await pg.waitForTimeout(400);const c=await pg.locator('.ped').count();await pg.reload();await pg.waitForTimeout(400);ok('yeniden yükleme',await pg.locator('.ped').count()===c,c);
await pg.emulateMedia({colorScheme:'dark'});await pg.locator('.ped').first().click();await pg.waitForTimeout(400);await pg.screenshot({path:'/tmp/dark.png'});
await pg.emulateMedia({colorScheme:'light'});await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(400);ok('yatay taşma yok',await pg.evaluate(()=>document.documentElement.scrollWidth<=391),await pg.evaluate(()=>document.documentElement.scrollWidth));await pg.screenshot({path:'/tmp/mob.png',fullPage:true});
console.log('hata',er);await b.close()})().catch(e=>{console.log(e);process.exit(1)});
