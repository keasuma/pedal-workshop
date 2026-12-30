const {chromium}=require('playwright'),path=require('path');(async()=>{
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const pg=await b.newPage({viewport:{width:1440,height:900}});const er=[];pg.on('pageerror',e=>er.push(e.message));pg.on('console',m=>(m.type()==='error'||m.type()==='warning')&&er.push(m.text()));
await pg.goto('file://'+path.resolve(__dirname,'../dist/pedal-workshop.html'));await pg.waitForTimeout(500);
await pg.selectOption('#src','riff');await pg.click('#go');await pg.waitForTimeout(3500);
console.log('durum',await pg.textContent('#stat'),'| çıkış',await pg.evaluate(()=>document.getElementById('om').style.width));
await pg.screenshot({path:'/tmp/s1.png'});
const names=await pg.$$eval('.ped h3',x=>x.map(y=>y.textContent));console.log(names.join());
await pg.selectOption('#src','mic');let mm=0;for(let i=0;i<40;i++){await pg.waitForTimeout(60);mm=Math.max(mm,await pg.evaluate(()=>parseFloat(document.getElementById('im').style.width)))}console.log('mic giriş',mm,await pg.textContent('#stat'));
console.log('hata',er);await b.close()})();
