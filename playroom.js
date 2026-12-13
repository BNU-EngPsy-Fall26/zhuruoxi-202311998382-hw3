// 两个游戏入口共用的导航、计数和本地成绩复盘。
window.playroom=(function(){
  'use strict'
  const modes={easy:['简单',5],normal:['普通',3],hard:['困难',1.5]}
  const names={sort:'苹果分拣',A:'隔离区哨岗',B:'老宅巡夜',concept:'概念实验室'}
  const feedback={
    H:['击中','成功挑出毒苹果！'],M:['漏报','毒苹果溜过去啦！'],
    FA:['虚报','误伤了一颗普通苹果！'],CR:['正确拒斥','普通苹果顺利通过！'],
    timeout:['超时','这颗单独记录，不算放行。']
  }
  const keys=['H','M','FA','CR']
  const cover=(id,cl='')=>`<img class="${cl}" src="assets/cover/${id}.webp" alt="" draggable="false">`
  const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>'
  const pad=cover('controller','pad-icon')
  const apple=cover('apple','tiny')
  const total=c=>keys.reduce((n,k)=>n+c[k],0)
  const rate=(n,base)=>base?Math.round(n/base*1000)/10+'%':'暂无数据'
  const outcome=(poison,pick)=>pick===null?'timeout':poison?(pick?'H':'M'):(pick?'FA':'CR')
  function deck(){
    const order=Array.from({length:20},(_,i)=>i<5)
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[order[i],order[j]]=[order[j],order[i]]
    }
    return order
  }
  function valid(r){
    if(!r||!['sort','A','B'].includes(r.kind)||!r.c)return false
    const {kind,c}=r
    if(![...keys,'timeout'].every(k=>Number.isInteger(c[k])&&c[k]>=0))return false
    if(kind==='sort')return Object.hasOwn(modes,r.mode)&&total(c)+c.timeout===20&&c.H+c.M<=5&&c.FA+c.CR<=15
    return c.timeout===0&&[20,100].includes(total(c))&&c.H+c.M===c.FA+c.CR&&Number.isFinite(r.d)&&Number.isFinite(r.criterion)&&Number.isFinite(r.level)
  }
  let last
  try{
    const r=JSON.parse(localStorage.getItem('ping.lastRound'))
    if(valid(r))last=r
  }catch{}
  function journal(){
    if(!last)return ''
    const c=last.c
    return `<button class="round-link" data-open="report">上次${names[last.kind]} · 答对 ${c.H+c.CR} / ${total(c)}${c.timeout?' · 超时 '+c.timeout:''} ${arrow}</button>`
  }
  function describe(r){
    const {c,kind}=r, apples=kind==='sort', n=total(c), signals=c.H+c.M, ordinary=c.FA+c.CR
    const title=names[kind]+(apples?'（'+modes[r.mode][0]+'）':'（线索清晰度 '+r.level+'）')
    const question=`小苹，帮我看看这局${title}吧！\n已作答 ${n} 次，击中 ${c.H}，漏报 ${c.M}，虚报 ${c.FA}，正确拒斥 ${c.CR}。\n正确率 ${rate(c.H+c.CR,n)}，击中率 ${rate(c.H,signals)}，虚报率 ${rate(c.FA,ordinary)}。`+
      (apples?`\n主动放行 ${c.M+c.CR} 颗，超时 ${c.timeout} 颗（单列）。`:'')
    const target=apples?'毒苹果':'有信号的画面', other=apples?'普通苹果':'无信号的画面'
    const unit=apples?'颗':'次', yes=apples?'挑出':'报有', no=apples?'放行':'报无'
    let fact,prompt
    if(!n){
      fact='这局 20 颗都超时了，没有可以计算比率的判断。'
      prompt='要不要先用简单档看看紫斑和阴影，再试一次？'
    }else if(!signals||!ordinary){
      fact=`你判断了 ${n} 颗${signals?target:other}，${signals?other:target}都超时了，所以还算不出${signals?'虚报率':'击中率'}。`
      prompt='刚才是没来得及按，还是有些斑点让你犹豫了？'
    }else if(apples&&c.timeout>=5){
      fact=`有 ${c.timeout} 颗超时了，这局的比率只能反映你作答过的 ${n} 颗。`
      prompt='刚才让你来不及按的，是传送带的速度，还是难辨认的斑点？'
    }else if(c.H+c.FA===n){
      fact=`你每次都选了“${yes}”。${signals} ${unit}${target}全找到了，${ordinary} ${unit}${other}也都被当成了信号。`
      prompt='如果只看击中率，你觉得会漏掉哪条信息？'
    }else if(c.M+c.CR===n){
      fact=`你每次都选了“${no}”。虽然没有虚报，但也漏掉了 ${signals} ${unit}${target}。`
      prompt='下局把标准稍微放宽一点，你猜哪两个比率会一起变化？'
    }else if(!c.M&&!c.FA){
      fact=`你判断过的 ${signals} ${unit}${target}全找到了，${ordinary} ${unit}${other}也都分对了。`
      prompt=apples?'你是怎样区分紫斑和普通阴影的？':'哪条线索最能帮你识别目标？'
    }else if(!c.M){
      fact=`你判断过的 ${signals} ${unit}${target}全找到了，也把 ${c.FA} ${unit}${other}当作了信号。`
      prompt=apples?'遇到看不清的斑点时，你是怎么决定要不要挑出来的呀？':'不太确定时，你一般凭什么决定要报有呢？'
    }else if(c.M/signals>c.FA/ordinary){
      fact=`在你判断过的 ${signals} ${unit}${target}里，有 ${c.M} ${unit}漏掉了。漏报率比虚报率高。`
      prompt=`如果放宽一点标准，更愿意${yes}，你猜虚报会怎么变？`
    }else{
      fact=`这局你把 ${c.FA} ${unit}${other}当成了信号，也漏掉了 ${c.M} ${unit}${target}。`
      prompt=`如果等到更确定时才${yes}，漏报可能会怎么变？`
    }
    return [question,`${fact} ${prompt}\n【出处】W03 第 14、22 页 · 本局已作答数据`]
  }
  function explain(r){
    const {c,kind}=r, n=total(c), yes=c.H+c.M, no=c.FA+c.CR
    if(!yes||!no)return '本局作答 '+n+' 颗，超时 '+c.timeout+' 颗。某类苹果没来得及判断，就不能把这一类的比率算成 0。可以先用不限时练习找一找紫斑，再试简单档。'
    const advice=c.timeout>=5?'超时较多，下局先用简单档练习读图，别急着改判断标准。':
      !c.M&&!c.FA?'下局可以稍微提高难度，看看换了线索还能不能分清。':
      c.FA/no>=c.M/yes?'下局试试等线索再明确一点才报有，看看虚报减少时会不会多漏几个。':
        '下局试着放宽一点标准，看看少漏几个的同时，会多出几次虚报。'
    return '只看已作答的 '+n+' 次。击中率是 '+c.H+'/'+yes+'（'+rate(c.H,yes)+'），分母是实际有信号的次数。虚报率是 '+c.FA+'/'+no+'（'+rate(c.FA,no)+'），分母换成了实际没有信号的次数。\n\n'+advice+'\n【出处】W03 第 14、22 页'
  }
  function room(body,entry,{head,open,replace,ask,returnTo}){
    const {name,id}=entry, $=s=>body.querySelector(s)
    const controller=new AbortController(), signal=controller.signal
    const on=(target,type,handler)=>target.addEventListener(type,handler,{signal})
    const finish=r=>{
      if(signal.aborted||!valid(r))return
      last=r
      try{localStorage.setItem('ping.lastRound',JSON.stringify(r))}catch{}
      replace('report',r)
    }
    if(name==='park'){
      head('苹果乐园','选一款小游戏，和小苹一起练习。',apple)
      body.innerHTML=`<div class="scroll play-menu">
        <button class="choice orchard-choice" data-open="sort">
          <span class="mini-scene">${cover('apple')}${fruit(true,'easy',true)}</span>
          <span><b>苹果分拣</b><small>找出带紫斑的苹果，看看自己漏掉了几颗。</small><strong>信号检测论 ${arrow}</strong></span>
        </button>
        <button class="choice match-choice" data-open="game">
          <span class="mini-scene">${cover('tree')}${cover('crown')}</span>
          <span><b>苹果翻翻乐</b><small>记住图案藏在哪里，找出相同的四对。</small><strong>记忆练习 ${arrow}</strong></span>
        </button>
        <button class="play-link" data-read="2">${cover('book')} 读读 W03 知识卡 ${arrow}</button>
      </div>`
    }
    if(name==='lab'){
      head('游戏实验室','在不同情境里，试试你的判断标准。',pad)
      body.innerHTML=`<div class="scroll play-menu lab-menu">
        ${tile('concept','拖动滑块，看懂两条分布曲线和 ROC。','图解互动')}
        <p class="opt-in">以下两款含恐怖画面，可自行选择。进入前会再次提示。</p>
        ${tile('A','观察夜色中的人影，判断有没有僵尸。','恐怖主题')}
        ${tile('B','观察镜中的面孔，判断有没有鬼影。','恐怖主题')}
      </div>`
      $('[data-activity="concept"]').onclick=()=>open('experiment',{activity:'concept'})
      for(const key of ['A','B'])$(`[data-activity="${key}"]`).onclick=()=>open('warning',key)
    }
    if(name==='warning'){
      head(names[id],'开始前请留意',pad)
      body.innerHTML=`<div class="scroll lab-options">
        <div class="caution"><b>恐怖画面提示</b><p>${id==='A'?'夜视场景中有人影和僵尸。':'昏暗的镜中会出现鬼脸。'}含短暂闪动。害怕或感到不适时，可以随时退出。</p></div>
        <label class="effects"><input type="checkbox" id="effects"> 漏报时播放突然扑近的惊吓短片</label>
        <label class="strength">线索清晰度 <output>1.8</output><input aria-label="线索清晰度" id="strength" type="range" min="0.5" max="3.5" step="0.1" value="1.8"><small>难辨 <span>明显</span></small></label>
        <fieldset><legend>每局判断次数</legend><label><input type="radio" name="length" value="20" checked> 20 次</label><label><input type="radio" name="length" value="100"> 100 次</label></fieldset>
        <div class="round-buttons"><button class="mini" id="skip-horror">返回选择</button><button class="mini redbtn" id="opt-in">我愿意体验</button></div>
      </div>`
      $('#strength').oninput=e=>$('output').value=e.target.value
      $('#skip-horror').onclick=()=>document.getElementById('back').click()
      $('#opt-in').onclick=()=>replace('experiment',{activity:id,length:$('[name=length]:checked').value,level:$('#strength').value,effects:$('#effects').checked?'1':'0'})
    }
    if(name==='experiment'){
      const kind=id.activity
      head(names[kind],kind==='concept'?'拖动滑块，观察各项指标的变化。':'点左上角返回，可随时退出。',pad)
      const frame=document.createElement('iframe')
      frame.title=names[kind]
      frame.src='experiments/index.html?'+new URLSearchParams(id)
      body.append(frame)
      on(window,'message',e=>{
        if(kind==='concept'||e.source!==frame.contentWindow||e.data?.type!=='orchard-result')return
        const {counts,d,criterion}=e.data
        finish({kind,c:{...counts,timeout:0},d,criterion,level:Number(id.level)})
      })
      signal.addEventListener('abort',()=>frame.remove())
    }
    if(name==='sort'){
      head('苹果分拣','信号检测论 · 传送带挑战',apple)
      sorting(body,id||'easy',finish,on,signal)
    }
    if(name==='report'){
      const r=id||last
      head(names[r.kind],'本局记录 · '+(r.kind==='sort'?modes[r.mode][0]:'信号检测论'),r.kind==='sort'?apple:pad)
      body.innerHTML=report(r)
      $('#back-games').onclick=()=>returnTo(r.kind==='sort'?'park':'lab')
      $('#debrief').onclick=()=>ask(...describe(r),r)
      $('#restart').onclick=()=>replace(r.kind==='sort'?'sort':'warning',r.kind==='sort'?r.mode:r.kind)
    }
    return ()=>controller.abort()
  }
  function tile(id,text,label){
    const drawing={
      concept:'<path d="M12 82H109M19 91V15" stroke="#324d72" stroke-width="5"/><path d="M19 81C52 76 28 23 55 23S65 80 103 81" stroke="#3280cd"/><path d="M19 81C71 81 52 32 79 32S85 77 109 81" stroke="#e25e3a"/><path d="M69 15V83" stroke="#6c5082" stroke-width="4" stroke-dasharray="5 7"/>',
      A:'<circle cx="85" cy="30" r="19" fill="#ffe391"/><path d="M18 88H106M27 87L42 54H67L82 87M34 87L71 57M74 87L36 57" stroke="#3e534b"/><path fill="#678468" d="M28 30H81V56H28zM21 29L32 17H75L86 29Z"/><path d="M39 40H69" stroke="#fff1a9"/>',
      B:'<circle cx="35" cy="31" r="20" fill="#fff4b5"/><path d="M21 88H103M30 88V54L61 28L92 54V88Z" fill="#8576ad"/><path d="M18 62L60 22L104 62M54 87V67H68V87" fill="#503955"/><path d="M43 61V66M79 61V66M60 46V50" stroke="#ffe391"/>'
    }
    return `<button class="lab-choice lab-${id}" data-activity="${id}"><svg aria-hidden="true" viewBox="0 0 120 105" stroke-width="6">${drawing[id]}</svg><span><b>${names[id]}</b><small>${text}</small><strong>${label}</strong></span>${arrow}</button>`
  }

  function fruit(poison,mode,sample=false){
    const d=['easy','normal','hard'].indexOf(mode)
    const jitter=()=>sample?0:Math.random()-.5
    const shade=!poison&&(sample||Math.random()<[.28,.48,.75][d])
    const opacity=(poison?[.98,.78,.61]:[.28,.36,.49])[d]+jitter()*.13
    const size=(poison?[1,.9,.8]:[.85,.94,.86])[d]+jitter()*.15
    const points=[[53,53,17],[68,64,12],[49,74,9],[66,46,7]]
    const dx=jitter()*22,dy=jitter()*15
    const dots=poison||shade?points.slice(0,poison?4:3).map(([x,y,w],i)=>
      `<i style="left:${x+dx+jitter()*6}%;top:${y+dy+jitter()*6}%;width:${size*w}%;rotate:${jitter()*140}deg;opacity:${opacity*(1-i*.06)}"></i>`).join(''):''
    return `<span aria-hidden="true" class="specimen" style="--angle:${jitter()*17}deg;--pigment:${poison?'#521481':'#661f25'}">${cover('apple')}${dots}</span>`
  }
  function stage(content){
    return `<div class="sorting-scene">${cover('wave','guide')}<div class="line-shadow"></div><div class="belt"><span></span></div>
      <div class="lane">${content}</div><div class="verdict" role="status"></div></div>`
  }
  function sorting(body,mode,finish,on,signal){
    const $=s=>body.querySelector(s)
    const examples=()=>`<div class="examples">
      <div>${fruit(false,mode,true)}<b>放行</b><small>普通苹果 · 阴影</small></div>
      <div>${fruit(true,mode,true)}<b>挑出</b><small>毒苹果 · 紫斑</small></div></div>`
    body.innerHTML=`<div class="scroll sort-intro">
      <h3>看仔细，<span>有紫斑的挑出来，</span><span>只有阴影的就放行。</span></h3>
      ${stage(examples())}
      <div class="level" role="group" aria-label="选择难度">${Object.entries(modes).map(([key,[label,seconds]])=>
        `<button data-mode="${key}" aria-pressed="${mode===key}">${label}<small>${seconds} 秒 / 颗</small></button>`).join('')}</div>
      <p class="sort-help">按 ← 放行，按 → 挑出，也可以点屏幕按钮。<br>每局 20 颗，超时单列。练习不限时，不计分。</p>
      <div class="round-buttons"><button id="warm-up" class="mini">练习一下</button><button id="sort-start" class="mini redbtn">直接开始 ${arrow}</button></div>
    </div>`
    for(const b of body.querySelectorAll('[data-mode]'))b.onclick=()=>{
      mode=b.dataset.mode
      for(const option of b.parentElement.children)option.setAttribute('aria-pressed',String(b===option))
      $('.lane').innerHTML=examples()
    }
    $('#sort-start').onclick=start
    $('#warm-up').onclick=()=>{
      const steps=Math.random()<.5?[true,false]:[false,true]
      let i=0
      body.innerHTML=`<div class="scroll sort-play warmup">
        <div class="sort-status"><strong></strong><span>不限时</span><button id="skip-practice" class="pill">跳过练习</button></div>
        ${stage('')}
        <div class="decisions">
          <button class="pass"><b>← 放行</b><small>普通苹果</small></button>
          <button class="pick"><b>挑出 →</b><small>毒苹果</small></button>
        </div>
        <p class="reason" role="status"></p>
        <button class="mini redbtn" id="next-practice" hidden></button>
      </div>`
      const pass=$('.pass'),pick=$('.pick'),next=$('#next-practice'),skip=$('#skip-practice')
      function display(){
        $('.sort-status strong').textContent=`练习 ${i+1} / 2`
        $('.lane').innerHTML=fruit(steps[i],mode,true)
        $('.reason').textContent='看一看果皮，再做判断。'
        next.hidden=true
        pass.disabled=pick.disabled=false
      }
      function answer(choice){
        if(pass.disabled||!pass.isConnected)return
        pass.disabled=pick.disabled=true
        $('.reason').textContent=(choice===steps[i]?'答对啦，':'再看看，')+(steps[i]?'果皮上有紫斑，要挑出来。':'这里只是暗影，放行就好。')
        next.hidden=false
        next.textContent=i===1?'开始正式局':'下一颗'
        if(i===1)skip.hidden=true
        next.focus({preventScroll:true})
      }
      const keys=e=>{
        if(!e.repeat&&!e.altKey&&!e.ctrlKey&&['ArrowRight','ArrowLeft'].includes(e.key)){
          e.preventDefault()
          answer(e.key==='ArrowRight')
        }
      }
      on(document,'keydown',keys)
      const begin=()=>{document.removeEventListener('keydown',keys);start()}
      skip.onclick=begin
      next.onclick=()=>++i<2?display():begin()
      pass.onclick=()=>answer(false)
      pick.onclick=()=>answer(true)
      display()
    }
    function start(){
      const order=deck(),ms=modes[mode][1]*1000,c={H:0,M:0,FA:0,CR:0,timeout:0}
      let index=0,phase='ready',started=0,elapsed=0,paused=false,frame
      body.innerHTML=`<div class="scroll sort-play">
        <div class="sort-status"><strong id="sort-index">准备</strong><span>${modes[mode][0]} · <b id="seconds">${ms/1000}</b> 秒</span><button id="pause-sort">暂停</button></div>
        <div class="time-track"><span></span></div>
        ${stage('')}
        <div class="decisions">
          <button class="pass" data-pick="no"><b>← 放行</b><small>普通苹果</small></button>
          <button class="pick" data-pick="yes"><b>挑出 →</b><small>毒苹果</small></button>
        </div>
        <div class="sort-live"><span id="answered">已作答 0</span><span id="missed-time">超时 0</span></div>
      </div>`
      const scene=$('.sorting-scene'),lane=$('.lane'),verdict=$('.verdict')
      const pass=$('.pass'),pick=$('.pick'),pause=$('#pause-sort'),clock=$('#seconds'),bar=$('.time-track span')
      function enable(active){pass.disabled=pick.disabled=!active}
      function next(){
        if(phase==='feedback')index++
        if(index===order.length){finish({kind:'sort',mode,c});return}
        phase='running'
        elapsed=0
        $('#sort-index').textContent=`第 ${index+1} / 20 颗`
        scene.dataset.status=phase
        lane.innerHTML=fruit(order[index],mode)
        verdict.textContent=''
        enable(true)
        draw(0)
      }
      function draw(t){
        const left=Math.max(0,1-t/ms)
        clock.textContent=(Math.ceil(left*ms/100)/10).toFixed(1)
        bar.style.transform=`scaleX(${left})`
        bar.style.backgroundColor=left<.25?'#d04428':'#5c933b'
        lane.style.setProperty('--progress',1-left)
      }
      function choose(choice){
        if(phase!=='running'||paused||signal.aborted)return
        if(performance.now()-started+elapsed>=ms)choice=null
        const key=outcome(order[index],choice)
        c[key]++
        phase='feedback'
        elapsed=0
        started=performance.now()
        enable(false)
        scene.dataset.status=key
        if(key==='timeout')draw(ms)
        verdict.innerHTML=`<b>${feedback[key][0]}</b><small>${feedback[key][1]}</small>`
        $('#answered').textContent='已作答 '+total(c)
        $('#missed-time').textContent='超时 '+c.timeout
      }
      function tick(){
        if(paused||signal.aborted)return
        const now=performance.now(),t=elapsed+now-started
        if(phase==='running'){
          draw(t)
          if(t>=ms)choose(null)
        }else if(t>=(phase==='ready'?900:1100)){
          started=now
          next()
        }
        if(!signal.aborted)frame=requestAnimationFrame(tick)
      }
      function toggle(){
        if(paused){
          if(document.hidden)return
          paused=false
          pause.textContent='暂停'
          scene.classList.remove('paused')
          enable(phase==='running')
          started=performance.now()
          frame=requestAnimationFrame(tick)
        }else{
          paused=true
          cancelAnimationFrame(frame)
          elapsed+=performance.now()-started
          pause.textContent='继续'
          scene.classList.add('paused')
          enable(false)
        }
      }
      on(document,'visibilitychange',()=>{if(document.hidden&&!paused)toggle()})
      on(document,'keydown',e=>{
        if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
        if(['ArrowLeft','ArrowRight'].includes(e.key)){
          e.preventDefault()
          choose(e.key==='ArrowRight')
        }
      })
      signal.addEventListener('abort',()=>cancelAnimationFrame(frame))
      pause.onclick=toggle
      pass.onclick=()=>choose(false)
      pick.onclick=()=>choose(true)
      enable(false)
      verdict.innerHTML='<b>准备好啦！</b>'
      scene.dataset.status='ready'
      started=performance.now()
      frame=requestAnimationFrame(tick)
    }
  }

  function report(r){
    const {c,kind}=r, apples=kind==='sort'
    const n=total(c)
    const cell=k=>`<td class="res-${k}">${feedback[k][0]}<b>${c[k]}</b></td>`
    const metric=(label,v)=>`<div><dt>${label}</dt><dd>${v}</dd></div>`
    return `<div class="scroll round-report">
      <h3>${n?'本局答对 '+(c.H+c.CR)+' / '+n+(apples?' 颗':' 次'):'这局还没来得及作答'}</h3>
      <table aria-label="本局四种结果"><thead><tr><th>实际类别</th><th>${apples?'挑出':'报告有'}</th><th>${apples?'放行':'报告无'}</th></tr></thead>
        <tbody><tr><th>${apples?'毒苹果':'有信号'}</th>${cell('H')}${cell('M')}</tr>
        <tr><th>${apples?'普通苹果':'无信号'}</th>${cell('FA')}${cell('CR')}</tr></tbody>
      </table>
      <dl>${metric('正确率',rate(c.H+c.CR,n))}${metric('击中率',rate(c.H,c.H+c.M))}${metric('虚报率',rate(c.FA,c.FA+c.CR))}
      ${apples?metric('超时',c.timeout+' 次'):metric('d′ / c',r.d+' / '+r.criterion)}</dl>
      <p>${apples?'共 20 颗，已作答 '+n+' 颗。超时不计入四格和比率。':'表中比率按原始次数算，d′ 和 c 用四格各加 0.5 校正。'}<br>击中率看${apples?'毒苹果':'有信号'}一行，虚报率看${apples?'普通苹果':'无信号'}一行。</p>
      <div class="round-buttons"><button class="mini" id="restart">再玩一次</button>
      <button class="mini redbtn" id="debrief">请小苹分析本局</button></div>
      <button class="play-link" id="back-games">返回${apples?'苹果乐园':'游戏实验室'} ${arrow}</button>
    </div>`
  }

  return {room,journal,deck,outcome,valid,describe,explain}
})()

