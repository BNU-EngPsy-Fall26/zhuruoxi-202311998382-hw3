(()=>{
'use strict'
const $=s=>document.querySelector(s), panel=$('#panel'), body=$('#content'), notes=window.notes
const icon=(id,cl='')=>'<svg aria-hidden="true" class="'+cl+'"><use href="#'+id+'"/></svg>'
const apple='<img class="tiny" src="assets/apple.svg" alt="">'
const portrait='<div class="avatar"><img src="assets/ping.png" alt=""></div>'
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const week=i=>'W'+String(i+1).padStart(2,'0')
let saved=[],history=[],turns=[],stack=[],view='',timeout=0,draft='',session='',busy=false
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let entranceAnimation=null
function setScene(event){
  const orchard=location.hash==='#orchard'
  if(panel.open)panel.close()
  if(entranceAnimation){entranceAnimation.cancel();entranceAnimation=null}
  $('#garden').dataset.scene=orchard?'orchard':'home'
  $('#home').hidden=orchard
  $('#orchard').hidden=!orchard
  document.title=orchard?'苹果树下 · 知识树':'工程心理学小助手 · 小苹'
  $('meta[name="theme-color"]').content=orchard?'#fff2d3':'#fff8e9'
  if(event)$(orchard?'.return-home':'#to-orchard').focus({preventScroll:true})
}
window.addEventListener('hashchange',setScene)
setScene()
try{saved=JSON.parse(localStorage.getItem("ping.favourites")||'[]').filter(i=>Number.isInteger(i)&&notes[i])}catch{}
let reads=[],results={}
try{
  reads=JSON.parse(localStorage.getItem('ping.reads')||'[]').filter(r=>Number.isInteger(r?.id)&&notes[r.id]&&Number.isFinite(r.time))
  const stored=JSON.parse(localStorage.getItem('ping.results')||'{}')
  for(const key of ['quiz','game'])if(Number.isInteger(stored[key]))results[key]=stored[key]
}catch{}
function recordResult(name,score){
  results[name]=score
  try{localStorage.setItem('ping.results',JSON.stringify(results))}catch{}
}
function recordRead(id){
  reads=[{id,time:Date.now()},...reads.filter(r=>r.id!==id)]
  try{localStorage.setItem('ping.reads',JSON.stringify(reads))}catch{}
}
const dot=()=>{$('#dot').hidden=!saved.length};dot()
function notice(t){
  clearTimeout(timeout);const status=$('#toast');if(panel.open)panel.append(status);else document.body.append(status)
  status.textContent=t;status.classList.add('show')
  timeout=setTimeout(()=>status.classList.remove('show'),2150)
}
function save(i){
  if(saved.includes(i))saved=saved.filter(n=>n!==i);else saved.push(i)
  dot()
  let suffix=''
  try{localStorage.setItem('ping.favourites',JSON.stringify(saved))}catch{suffix='（仅本次有效）'}
  notice((saved.includes(i)?'已放进我的收藏':'已取消收藏')+suffix)
  const b=body.querySelector('[data-save]')
  if(b)b.outerHTML=heart(i)
}
function heart(i){
  const flag=saved.includes(i)
  return '<button class="pill favorite" aria-pressed="'+flag+'" data-save="'+i+'">'+icon('heart')+(flag?'已收藏':'收藏')+'</button>'
}
function head(title,sub,mark){
  $('#panelTitle').textContent=title;$('#subtitle').textContent=sub;$('#emblem').innerHTML=mark
  $('#back').hidden=stack.length<2
}
function open(name,id){
  if(entranceAnimation){
    entranceAnimation.cancel()
    entranceAnimation=null
  }
  const scroll=body.querySelector('.scroll')
  if(stack.length)stack.at(-1).offset=scroll?.scrollTop||0
  if(!panel.open){stack=[];panel.showModal()}else if(stack.length>12)stack.splice(1,1)
  if(name==='note')recordRead(id)
  stack.push({name,id});show()
}
let leaveRoom
function replace(name,id){
  stack[stack.length-1]={name,id}
  show()
}
function returnTo(name){
  const index=stack.findLastIndex(screen=>screen.name===name)
  if(index<0){replace(name);return}
  stack.length=index+1
  show()
}
// 游戏结算页“请小苹分析本局”：打开聊天并自动把本局成绩发给课程模型。
function analyzeRound(question){
  open('chat')
  if(busy){notice('小苹还在回复上一条，稍等一下再点');return}
  send(question)
}
function show(){
  leaveRoom?.()
  leaveRoom=null
  const {name,id,offset}=stack.at(-1)
  view=name;panel.dataset.screen=name;body.innerHTML=''
  if(name==='library'||name==='saved')library(name==='saved',id)
  if(name==='quiz'||name==='game'){
    const quiz=name==='quiz'
    head(quiz?'测试集':'苹果翻翻乐',quiz?'每轮随机抽取 3 道题':'记住图案的位置，找出 4 对相同的图案。',quiz?icon('crown','art'):apple)
    window.practice[name](body,score=>recordResult(name,score))
  }
  if(name==='note')card(id)
  if(['park','sort','lab','warning','experiment','report'].includes(name)){
    leaveRoom=window.playroom.room(body,stack.at(-1),{head,open,replace,returnTo,ask:analyzeRound})
  }
  if(name==='sdt'){
    head('信号检测论','W03 · 专题学习',icon('book','art'))
    window.openSignalLesson(body,()=>$('#back').click(),stack.at(-1))
  }
  if(name==='chat')chat()
  if(name==='about')about()
  if(offset&&body.querySelector('.scroll'))body.querySelector('.scroll').scrollTop=offset
  if(name==='chat'&&matchMedia('(pointer:fine)').matches)$('#message').focus({preventScroll:true})
  else $('#close').focus({preventScroll:true})
}
$('#back').onclick=()=>{
  if(stack.length<2)return
  const previous=stack.pop()
  show()
  if(previous.name==='sdt')$(previous.id==='top'?'.quick-lesson':'.deep-link')?.focus({preventScroll:true})
}
$('#close').onclick=()=>panel.close()
panel.addEventListener('click',e=>{if(e.target===panel){let box=panel.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close()}})
panel.addEventListener('close',()=>{
  if(panel.open)return
  leaveRoom?.()
  leaveRoom=null
  stack=[];view='';$('#toast').classList.remove('show')
})
function library(journal,tab='favorites'){
  const recent=journal&&tab==='recent'
  head(journal?'收藏和学习记录':'十周知识树',journal?'保存在当前浏览器中':'选一周，从生活里的一个小问题读起。',icon('book','art'))
  const tabs=journal?'<div class="journal-tabs"><button data-tab="favorites" aria-pressed="'+!recent+'">我的收藏 · '+saved.length+'</button><button data-tab="recent" aria-pressed="'+recent+'">学习记录</button></div>':''
  const list=recent?reads.map(r=>r.id):journal?saved.slice().reverse():notes.map((n,i)=>i)
  const row=(i,index)=>{
    const desc=recent?'上次阅读　'+new Date(reads[index].time).toLocaleString('zh-CN',{dateStyle:'medium',timeStyle:'short'}):notes[i].question
    return '<button class="note-row" data-read="'+i+'"><span class="week">'+week(i)+'</span><span class="summary"><b>'+notes[i].title+'</b><small>'+esc(desc)+'</small></span>'+(saved.includes(i)?icon('heart','marked'):icon('arrow'))+'</button>'
  }
  const stats=recent?'<div class="last-results"><b>已读 '+reads.length+' / '+notes.length+' 张知识卡</b>'+
    (results.quiz!=null?'<span>上次测试答对 '+results.quiz+' / 3 题</span>':'')+
    (results.game!=null?'<span>上次翻牌用了 '+results.game+' 次配对</span>':'')+window.playroom.journal()+'</div>':''
  const empty=recent?icon('book','art')+'<h3>还没读过知识卡</h3><p>去知识树上摘一颗苹果，读过的卡片会出现在这里。</p>':
    icon('heart')+'<h3>第一片收藏，等你来摘</h3><p>在知识卡上点一下爱心，就能收在这里。</p>'
  const visit=$('#orchard').hidden?'<a class="mini redbtn" href="#orchard">逛逛知识树 '+icon('arrow')+'</a>':'<button class="mini redbtn" data-open="library">查看知识目录 '+icon('arrow')+'</button>'
  body.innerHTML=tabs+'<div class="scroll">'+stats+'<div class="list">'+list.map(row).join('')+'</div>'+
    (list.length?'':'<div class="empty">'+empty+visit+'</div>')+'</div>'
}
const storyArt=[
 '手指握住长把手向外拉，另一只手掌贴着平板向内推。',
 '两版点餐菜单旁有秒表，冰量选项上出现了错误标记。',
 '两颗红苹果并排放着，右边那颗的果皮上有几处紫斑。',
 '手机又弹出几条紧急提醒，同学已经把目光移开。',
 '同学专心数桌上的红苹果，蓝蝴蝶从她身旁飞过。',
 '左边只有一把红伞，右边的红色弯柄伞混在红色直柄伞和深色弯柄伞中。',
 '同一份餐费画成柱状图和饼图，分别呈现高低和占比。',
 '校园地图上，虚线路线通往图书馆，旁边有指示方向的指南针。',
 '室友问时间时，刚记住的六位验证码末两位逐渐模糊。',
 '老师正在讲解，学生低头看手机上的新消息。'
]
function card(i){
 const n=notes[i]
 head(n.title,week(i)+' · '+n.concepts.length+' 个核心概念',apple)
 if(i===2)$('#subtitle').insertAdjacentHTML('beforeend','<button class="quick-lesson" data-open="sdt">专题学习'+icon('arrow')+'</button>')
 const concepts=n.concepts.map(([term,definition,page])=>{
   const src='assets/slides/'+week(i)+'-'+page+'.png'
   return '<div class="concept"><dt>'+esc(term)+'</dt><dd>'+esc(definition)+'</dd>'+
     '<dd class="reference"><a href="'+src+'" target="_blank" rel="noopener" aria-label="查看'+esc(term)+'的出处，'+week(i)+' 课件第 '+page+' 页，新标签页打开">第 '+page+' 页 '+icon('external')+'</a></dd></div>'
 }).join('')
 const lesson=i===2?'<button class="deep-link" data-open="sdt">'+icon('book','art')+
   '<span><b>深入学习信号检测论</b><small>和小苹一起换个标准，看看哪一局挑得更准。</small></span>'+icon('arrow')+'</button>':''
 body.innerHTML='<div class="scroll"><article class="knowledge">'+
   '<section class="story" aria-label="生活案例"><h3>'+esc(n.question)+'</h3>'+
   '<img width="768" height="512" src="assets/stories/'+week(i)+'.webp" alt="'+esc(storyArt[i])+'">'+
   '<p>'+esc(n.sample)+'</p></section>'+
   '<div class="term-heading"><h4>核心概念</h4><small>点页码查看课件原页 · 按 PDF 页序</small></div>'+
   '<dl>'+concepts+'</dl>'+
   '<aside><b>'+icon('leaf')+' 想一想</b><p>'+esc(n.think)+'</p></aside>'+lesson+'</article></div>'+
   '<footer class="cardbar">'+heart(i)+
   '<nav class="pager" aria-label="切换知识卡"><button class="circle back" data-step="-1" aria-label="上一周" '+(i===0?'disabled':'')+'>'+icon('arrow')+'</button>'+
   '<span>'+ (i+1) +' / '+notes.length+'</span>'+
   '<button class="circle" data-step="1" aria-label="下一周" '+(i===notes.length-1?'disabled':'')+'>'+icon('arrow')+'</button></nav>'+
   '<button class="mini redbtn" data-ask="'+i+'">'+icon('crown','art')+'问问小苹</button></footer>'
}
function turnCard(step){
 const current=stack.at(-1), id=current.id+step
 if(current.name!=='note'||!notes[id])return
 recordRead(id)
 // 翻页不增加弹窗层级，点返回仍能回到原来的目录位置。
 stack[stack.length-1]={name:'note',id}
 show()
 const target=body.querySelector('[data-step="'+step+'"]:enabled')||body.querySelector('[data-step]:enabled')
 target.focus({preventScroll:true})
}
function about(){
 head('关于花园','苹果树下 · 工程心理学',apple)
 body.innerHTML='<div class="scroll"><article class="about"><h3>你好呀，我是小苹！</h3><p>欢迎来我的苹果树下坐坐。哪怕第一次接触心理学，也可以从身边的小事开始。</p>'+
 '<h4>'+icon('talk')+' 和我聊聊</h4><p>点小苹，输入感兴趣的话题。回答由课程提供的大模型生成，会记录在课程服务器上，请勿输入隐私信息；回答可能出错，请对照课件核实。小苹推荐课件后，可以点「查看课件」或「玩个游戏」继续。</p>'+
 '<h4>'+icon('leaf')+' 去树上摘知识</h4><p>点首页的知识树进入果园。点树干看目录，点苹果选一周，或点木牌随机读一张卡。卡片里可以翻到前后周，点页码查看课件原页，点爱心收藏。</p>'+
 '<h4>'+icon('crown','art')+' 试试身手</h4><p>皇冠里有三道随机小测。点红苹果玩苹果分拣和翻翻乐。游戏手柄里有概念实验室和两款自选恐怖主题游戏。分拣或情境游戏结束后，可以请小苹用本局数据复盘。</p>'+
 '<h4>'+icon('book','art')+' 收藏和学习记录</h4><p>点首页的书本查看收藏、最近读过的卡片和上次成绩。记录保存在当前浏览器，对话刷新后清空。右上角的音符可以开关音乐。</p></article></div>'
}
function chat(){
 head('小苹','你的学习伙伴 · 课程问答',portrait)
 if(!session)session=window.newSession()
 body.innerHTML='<div id="thread" class="scroll" role="log" aria-live="polite" aria-label="与小苹的对话"></div><div class="composer"><div class="chips" id="chips"></div><form><textarea id="message" aria-label="问问小苹" placeholder="写下你的小疑问…" rows="1" maxlength="350"></textarea><button type="submit" class="circle send" aria-label="发送">'+icon('go')+'</button></form><div class="line"><small>对话会记录在课程服务器，请勿输入隐私 · AI 回答可能出错，请对照课件核实</small><span>'+(panel.classList.contains('fullscreen')?'<button data-full aria-pressed="true">还原</button>':'<button data-full aria-pressed="false">全屏</button>')+'<button data-reset>清空对话</button></span></div></div>'
 const input=$('#message')
 input.value=draft
 input.addEventListener('input',()=>{draft=input.value;resizeText(input)})
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();body.querySelector('form').requestSubmit()}}
 body.querySelector('form').onsubmit=e=>{e.preventDefault();if(busy)return;const t=input.value.trim();if(t){input.value='';draft='';resizeText(input);send(t)}input.focus()}
 drawChat()
}
function resizeText(el){el.style.height='auto';el.style.height=Math.min(85,el.scrollHeight)+'px'}
// 每次提问发给课程模型，网页与测试台共用 buildSystem() 里的小苹人设、知识卡和深挖技能。
async function send(text){
 if(busy)return
 busy=true
 const sb=body.querySelector('.send');if(sb)sb.disabled=true
 const mine=session
 history.push({me:true,text},{wait:true})
 turns.push({role:'user',content:text})
 drawChat()
 try{
   const r=await window.askAgent(turns,{session})
   if(mine===session){          // 清空对话后迟到的旧回复不写入新会话
     history.pop()
     history.push({text:r.reply})
     turns.push({role:'assistant',content:r.reply})
   }
 }catch(e){
   if(mine===session){
     history.pop()                  // 撤下“思考中”
     turns.pop()                    // 失败的提问不留在记忆里，方便重试
     history.push({err:e.message,text})
   }
 }
 busy=false
 if(sb)sb.disabled=false
 drawChat()
}
function retry(){
 const i=history.findLastIndex(m=>m.err)
 if(i<1)return
 const text=history[i].text
 history.splice(i-1,2)
 drawChat()
 send(text)
}
// 小苹推荐课件后（回答里出现周次），给出计划约定的四个快捷按钮；平时给通用追问。
function chips(){
 const box=$('#chips'),last=history.findLast(m=>!m.me&&!m.wait&&!m.err)
 if(busy||!last){box.innerHTML='';return}
 const wk=last.text.match(/W\s?(\d\d)/)
 const items=wk?['看过了，还是不懂','直接给我讲讲','再举个例子']:['举个生活中的例子','再解释一下','换个话题']
 box.innerHTML=(wk?'<button data-read="'+(Number(wk[1])-1)+'">查看课件</button><button data-open="sort">玩个游戏</button>':'')+
   items.map(t=>'<button data-say="'+t+'">'+t+'</button>').join('')
}
function drawChat(){
 const thread=$('#thread')
 if(!history.length){
   $('#chips').innerHTML=''
   thread.innerHTML='<section class="hello">'+portrait+'<h3>嗨，我是小苹！</h3><p>今天想一起弄懂哪件小事？</p><div class="ideas">'+['为什么总是记不住验证码？','怎么用苹果理解信号检测论？','明明写着推，怎么还是会拉门？'].map((s,i)=>'<button data-say="'+s+'"><span>0'+(i+1)+'</span>'+s+icon('arrow')+'</button>').join('')+'</div></section>'
   return
 }
 thread.innerHTML=history.map(m=>{
   if(m.me)return '<div class="turn mine"><div>'+esc(m.text)+'</div></div>'
   if(m.err)return '<div class="turn reply"><div class="oops">小苹这会儿没连上：'+esc(m.err)+'<button class="pill" data-retry>重试</button></div></div>'
   if(m.wait)return '<div class="turn reply"><div class="thinking" role="status" aria-label="小苹正在思考"><i></i><i></i><i></i><span>小苹在想…</span></div></div>'
   return '<div class="turn reply"><div>'+window.renderReply(m.text)+'</div></div>'
 }).join('')
 chips()
 thread.scrollTop=thread.scrollHeight
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.classList.contains('prop-entrance')){
   if(entranceAnimation)return
   if(reduceMotion.matches || !btn.animate){enter(btn);return}
   entranceAnimation=btn.animate(
     [{scale:getComputedStyle(btn).scale},{scale:1.09}],
     {duration:180,easing:'cubic-bezier(.2,.72,.32,1)'}
   )
   entranceAnimation.onfinish=()=>{
     entranceAnimation=null
     enter(btn)
   }
   return
 }
 const d=btn.dataset
 if(d.tab){
   stack.at(-1).id=d.tab
   library(true,d.tab)
   body.querySelector('[data-tab="'+d.tab+'"]').focus({preventScroll:true})
 }
 if(d.open==='sdt')open('sdt',btn.classList.contains('quick-lesson')?'top':'bottom')
 else if(d.open)open(d.open)
 if('read' in d)open('note',Number(d.read))
 if('step' in d)turnCard(Number(d.step))
 if('save' in d)save(Number(d.save))
 if('ask' in d){const i=Number(d.ask);open('chat');if(busy)notice('小苹还在回复上一条，稍等一下再点');else send('小苹，想弄明白这个：'+notes[i].question)}
 if(d.say&&!busy)send(d.say)
 if('retry' in d)retry()
 if(d.full===''){const on=panel.classList.toggle('fullscreen');btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'还原':'全屏'}
 if('reset' in d){history=[];turns=[];session=window.newSession();draft='';$('#message').value='';resizeText($('#message'));drawChat()}
})
const narrow=matchMedia('(max-aspect-ratio:1/1)')
function fruit(){
 // 横屏右侧的三颗相互遮挡，触点落在各自露出的果皮上。竖屏原画只有九颗挂果。
 const coords=narrow.matches
   ?[[18.2,57.6],[24.9,57.7],[34.4,55.8],[40.4,55.3],[49.2,61.3],[56.9,51.3],[65.3,67.5],[72.4,59.2],[87.7,52.8],[86.6,91.8]]
   :[[45.8,13.7],[49.3,13.0],[56.0,26],[60.8,5.7],[67.3,39.5],[71.5,21.9],[81.0,7.1],[91.15,20.6],[94.1,20.5],[96.95,22.6]]
 $('#apples').innerHTML=coords.slice(0,notes.length).map(([x,y],i)=>'<button class="fruit" data-read="'+i+'" aria-haspopup="dialog" aria-label="摘苹果 · '+week(i)+' '+notes[i].title+'" style="left:'+x+'%;top:'+y+'%"><span>'+week(i)+' '+notes[i].title+'</span></button>').join('')
}
narrow.addEventListener('change',fruit);fruit()
// 从图文目录直接打开指定的一周，关闭知识卡后留在知识树。
function openFromIndex(){
 const key=location.hash.slice(1)
 const i=key==='sdt'?2:notes.findIndex((_,j)=>week(j)===key)
 if(i<0)return
 window.history.replaceState(null,'','#orchard')
 setScene()
 open('note',i)
 if(key==='sdt')open('sdt')
}
window.addEventListener('hashchange',openFromIndex)
openFromIndex()
// 摘过的卡片本轮不再抽到。只在本页保存顺序。
let basket=[]
function enter(button){
 if(button.id!=='pick'){open(button.dataset.open);return}
 if(!basket.length)basket=notes.map((_,i)=>i)
 const index=Math.floor(Math.random()*basket.length)
 open('note',basket.splice(index,1)[0])
}
// 手写的八小节钢片琴小曲。只在用户点击之后启用。
let ac,timer,beat=0
const audio=$('#audio'),tune=[76,79,81,0,79,76,72,0,74,76,79,74,72,0,0,0,69,72,76,0,79,76,74,0,71,74,76,74,72,0,0,0]
function tone(n,vol,length){
 const f=440*Math.pow(2,(n-69)/12),t=ac.currentTime
 const osc=ac.createOscillator(),amp=ac.createGain()
 osc.frequency.value=f;amp.gain.value=.00001;amp.gain.exponentialRampToValueAtTime(vol,t+.035);amp.gain.exponentialRampToValueAtTime(.00001,t+length)
 osc.connect(amp).connect(ac.destination);osc.start(t);osc.stop(t+length+.02)
}
function music(){if(document.hidden)return;let n=tune[beat];if(n)tone(n,.06,1.8);if(beat%4===0)tone([48,52,53,55,45,48,55,48][beat/4],.043,2.9);beat=(beat+1)%tune.length}
audio.onclick=async()=>{
 try{
  if(!ac)ac=new AudioContext()
  if(timer){clearInterval(timer);timer=null;await ac.suspend()}
  else{await ac.resume();music();timer=setInterval(music,425)}
  audio.setAttribute('aria-pressed',String(!!timer));audio.dataset.tip=timer?'暂停音乐':'播放音乐';audio.setAttribute('aria-label',audio.dataset.tip)
 }catch{notice('当前浏览器未能播放音乐')}
}
})()
