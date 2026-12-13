// 两条转头路径直接来自视频。以正面原画眼睛为原点，脚底位置在导出时统一。
(()=>{
 const $=s=>document.querySelector(s),canvas=$('#turn'),poster=$('#ping'),actor=$('.girl'),ctx=canvas.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),panel=$('#panel');
 const orchard=document.querySelector('#orchard')
 const sheets=[]
 let blinkTimer
 let loaded=false,x=0,y=0,u=0,v=0,frame=0,t0=0,last='',blink=0,lower=false;
 const clip=(n,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,n));
 function pose(){
   if(Math.abs(x)<.065&&Math.abs(y)<.15) return blink?[0,blink]:null;
   if(y>.18)lower=true;
   else if(y<.035)lower=false;
   if(lower)return [1,clip(Math.round(72+x*(x<0?34:47)),38,119)];
   if(y<-.23 || x<0){
     const i=120-Math.round(x*(x<0?29:25));
     return [0,i<104?Math.round(44+(104-i)*1.65):i]
   }
   return [0,Math.round(23+21*x)]
 }
 function draw(){
   const p=loaded&&!reduce.matches?pose():null,key=p?p.join('/'):'center'
   if(last===key)return; last=key
   if(!p){poster.hidden=false;canvas.hidden=true;return}
   const [clip,n]=p,i=window.poses[clip].indexOf(n)
   if(i<0)return
   ctx.clearRect(0,0,312,574);ctx.drawImage(sheets[clip],312*(i%12),574*Math.floor(i/12),312,574,0,0,312,574)
   canvas.hidden=false;poster.hidden=true
 }
 function update(t){
   const dt=clip((t-t0)/1000,0.008,.033);t0=t
   const step=1-Math.exp(-dt/.096)
   x+=(u-x)*step;y+=(v-y)*step
   if(Math.abs(x-u)+Math.abs(y-v)<.006){frame=0;x=u;y=v}else frame=requestAnimationFrame(update)
   draw()
 }
 function follow(a,b){
   u=a;v=b
   if(!frame&&!reduce.matches)frame=requestAnimationFrame(update)
 }
 function reset(){if(!orchard.hidden)follow(0,0)}
 function aim(e){
   if(orchard.hidden||reduce.matches||panel.open)return
   const r=actor.getBoundingClientRect()
   const dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.316
   follow(clip(dx/Math.max(100,innerWidth*(dx<0?.49:.36))),clip(dy/Math.max(100,innerHeight*.38)))
 }
 function nextBlink(){
   blinkTimer=setTimeout(()=>{
     if(loaded&&!orchard.hidden&&!document.hidden&&!panel.open&&!reduce.matches&&Math.abs(x)<.065&&Math.abs(y)<.15){
       ;[17,18,18,17,0].forEach((val,i)=>setTimeout(()=>{if(!orchard.hidden){blink=val;draw()}},[0,42,95,146,190][i]))
     }
     nextBlink()
   },3600+Math.random()*4300)
 }
 // 贴纸封面只用一张静态立绘。第一次进入果园时再加载两套转头图集。
 function syncMotion(){
   clearTimeout(blinkTimer)
   cancelAnimationFrame(frame)
   x=y=u=v=frame=blink=0
   lower=false
   draw()
   if(orchard.hidden||reduce.matches)return
   if(!sheets.length){
     for(const n of [0,1]){
       const im=new Image()
       im.src='assets/look'+n+'.webp'
       sheets.push(im)
     }
     Promise.all(sheets.map(im=>im.decode())).then(()=>{loaded=true;draw()}).catch(()=>{})
   }
   nextBlink()
 }
 syncMotion()
 document.addEventListener('pointermove',aim,{passive:true})
 document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()})
 document.documentElement.addEventListener('pointerleave',reset)
 window.addEventListener('blur',reset);window.addEventListener('resize',reset)
 new MutationObserver(()=>{if(panel.open)reset()}).observe(panel,{attributes:true,attributeFilter:['open']})
 window.addEventListener('hashchange',syncMotion)
 reduce.addEventListener('change',syncMotion)
 const sparkles=$('#sparkles'),wind=$('#wind')
 ;[[75,32],[60,19],[48,68],[87,69],[68,57],[55,30],[32,84],[9,77],[73,84]].forEach(([x,y],i)=>{
   sparkles.insertAdjacentHTML('beforeend','<svg class="dust" style="left:'+x+'%;top:'+y+'%;width:'+(11+6*(i%3))+'px;animation-delay:-'+(i*.63)+'s"><use href="#spark"/></svg>')
 })
 for(let i=0;i<6;i++){
   const el=document.createElement('i'); el.className='mote'
   el.style.cssText='width:'+(4+i%3*2)+'px;left:'+(37+12*i)+'%;animation-delay:-'+(4.13*i)+'s;animation-duration:'+(15+2*i)+'s'
   wind.append(el)
 }
})()
