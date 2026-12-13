// W03 学生版专题。分拣次数和计算约定与《信号检测论专题》中的两局示例一致。
;(()=>{
'use strict'
const rounds=[
  {title:'甲局 · 只挑明显的',hit:8,falseAlarm:4},
  {title:'乙局 · 可疑就挑',hit:9,falseAlarm:8}
]
const page=(n,week='W03')=>`<a href="assets/slides/${week}-${n}.png" target="_blank" rel="noopener">${week} 第 ${n} 页</a>`
const z80=.84162123357, z90=1.28155156554
const sensitivity=z80+z90, cutoff=(z90-z80)/2
// 标准正态分布函数的数值近似。等方差模型下，H = Φ(d′/2 − c)，F = Φ(−d′/2 − c)。
function cdf(x){
  const t=1/(1+.2316419*Math.abs(x))
  const tail=Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+1.330274429*t))))
  return x<0?tail:1-tail
}
function rates(c){return [cdf(-sensitivity/2-c),cdf(sensitivity/2-c)]}
const xy=([f,h])=>[48+240*f,206-180*h]
const path=['M48,206',...Array.from({length:201},(_,i)=>'L'+xy(rates(5-i/20)).map(n=>n.toFixed(2)).join(',')),'L288,26'].join(' ')
const exercises=[
  {ask:'一颗普通苹果在阴影里显得发紫，你把它挑出来了。这一次属于哪种结果？',
   options:['击中','虚报','漏报','正确拒斥'],key:1,
   why:'先看实际类别。普通苹果没有信号，你却报了“有”，所以是虚报。如果把它放行，才是正确拒斥。'},
  {ask:'有人把一整篮苹果都挑走了。篮子里两类苹果都有，能说明他辨别力很强吗？',
   options:['能，毒苹果一个都没漏','还不能，普通苹果也全被挑走了'],key:1,
   why:'击中率和虚报率都是 100%。即便闭着眼睛，按“全部挑出”这条规则也能得到同样的成绩。'},
  {ask:'班群发了 10 条紧急提醒，其中 8 条是误报。现在能算虚报率吗？',
   options:['还缺所有非紧急消息的数量','能，8 除以 10 就是 80%'],key:0,
   why:'8/10 表示发出的提醒里有多少是误报。虚报率的分母是所有非紧急消息，还要算上没有触发提醒的那些。'}
]
window.openSignalLesson=function(body,goBack,state){
  const $=s=>body.querySelector(s)
  body.innerHTML=`<nav class="lesson-nav" aria-label="专题章节">
    <button>两局分拣</button><button>读懂 ROC</button><button>小试身手</button>
  </nav>
  <div class="scroll"><article class="lesson">
    <section>
      <h3>多挑出一颗毒苹果，眼力就更好了吗？</h3>
      <p>假设一篮里有 10 颗毒苹果、40 颗普通苹果。紫斑是线索，可阴影也有点像紫斑。试试两种挑法，留意普通苹果去了哪里。</p>
      <div class="round-switch" role="group" aria-label="选择分拣标准">${rounds.map(r=>'<button>'+r.title+'</button>').join('')}</div>
      <div aria-live="polite" class="round-results"></div>
      <details><summary>两局的辨别力和判断标准怎么算？</summary>
        <p>在等方差正态模型下，用 z 把概率换成标准正态分位数。记击中率为 H，虚报率为 F。</p>
        <p>辨别力 d′ = z(H) − z(F)<br>判断标准 c = −[z(H) + z(F)] / 2</p>
        <p>甲局的两个分位数约为 0.842 和 −1.282，乙局约为 1.282 和 −0.842。两局的 d′ 都约为 2.12，c 从 0.22 降到 −0.22。乙局更愿意挑，分辨两类苹果的能力估计值相同。</p>
        <p>如果比例为 0 或 1，直接代入会出现无穷值。先报告原始次数，再说明采用哪种校正。<a href="https://doi.org/10.3758/BF03207704" target="_blank" rel="noopener">Stanislaw 与 Todorov（1999）</a></p>
      </details>
      <div class="lesson-refs">课件原页　${page(14)} ${page(21)} ${page(22)}</div>
    </section>
    <section hidden>
      <h3>标准放宽，两种比率怎么变？</h3>
      <p>这条 ROC 曲线用等方差正态模型画出，辨别力 d′ 固定为 2.12 左右。拖动滑块，观察同一条曲线上的红点。</p>
      <div class="roc-lab">
        <svg class="roc" viewBox="0 0 316 250" role="img" aria-label="ROC 曲线，横轴是虚报率，纵轴是击中率。虚线表示两率相等。">
          <g stroke="#e2d2b0" stroke-width="1"><path d="M48 26H288V206M48 116H288M168 26V206"/></g>
          <path stroke="#856646" stroke-width="1.5" d="M48 26V206H288"/>
          <path stroke="#af9577" stroke-width="1.4" stroke-dasharray="5 6" d="M48 206L288 26"/>
          <path stroke="#47723f" stroke-width="3.5" d="${path}"/>
          <g fill="#765435" stroke="none" font-size="12">
            <text x="13" y="14">击中率</text><text x="4" y="31">100%</text><text x="11" y="120">50%</text>
            <text x="25" y="211">0</text><text x="154" y="224">50%</text><text x="268" y="224">100%</text><text x="150" y="244">虚报率</text>
          </g>
          <path class="guide" stroke="#bc482c" stroke-width="1.5" stroke-dasharray="4 4"/>
          <circle class="current-rate" r="7" stroke="#fffaf0" stroke-width="2" fill="#c74028"/>
        </svg>
        <div class="roc-controls">
          <output for="criterion"></output>
          <label for="criterion">判断标准 c <b></b></label>
          <input type="range" min="-200" max="200" id="criterion">
          <div class="range-ends"><span>更严格</span><span>更宽松</span></div>
          <div class="presets"><button>看甲局</button><button>看乙局</button></div>
        </div>
      </div>
      <p>标准越宽松，点就越靠右上方。想比较两个人谁分得更清，可以在相同的虚报率下看谁的击中率更高。单局成绩只提供一个点。</p>
      <details><summary>课外拓展 · 目标更常见时，人会怎么选？</summary>
        <p>Wolfe 和 Van Wert 的视觉搜索实验中，目标出现率从 50% 提高到 98% 时，漏报率从 15% 降到 2%，虚报率从 18% 升到 58%。判断标准变宽了，按等方差模型估计的辨别力也略有下降。上图固定了辨别力，方便单独观察标准的作用。</p>
        <p><a href="https://doi.org/10.1016/j.cub.2009.11.066" target="_blank" rel="noopener">Wolfe 与 Van Wert（2010），实验一</a></p>
      </details>
      <div class="lesson-refs">课件原页　${page(25)} ${page(35)} ${page(36)}</div>
    </section>
    <section hidden>
      <h3>换个情境，你会怎么判断？</h3>
      <div class="sdt-exercise"></div>
      <details><summary>再想一步 · 如果误判会扣分呢？</summary>
        <p>假设漏一颗扣 5 分，误挑一颗扣 1 分。甲局漏 2 颗、误挑 4 颗，扣 14 分。乙局漏 1 颗、误挑 8 颗，扣 13 分。乙局答对的总次数更少，损失却更小。把漏报的代价降到 3 分，你还会选乙局吗？</p>
      </details>
      <div class="lesson-refs">课件原页　${page(14)} ${page(28)} ${page(19,'W04')}</div>
      <div class="lesson-play">
        <h4>把这两种挑法用在游戏里</h4>
        <p>上面用 50 颗苹果举例。游戏每局有 20 颗，试着玩两局，一局只挑明显的，另一局遇到可疑的就挑。比较击中率时，记得也看看虚报率。</p>
        <div><button data-open="sort">去分拣苹果 →</button><button data-open="lab">去游戏实验室 →</button></div>
      </div>
    </section>
  </article></div>
  <footer class="cardbar"><button class="pill return-note">返回 W03 知识卡</button>
    <button class="mini redbtn next-part"></button></footer>`
  let question=state.question??0, part=0
  const buttons=sel=>Array.from(body.querySelectorAll(sel+' button'))
  function press(sel,index){
    buttons(sel).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  }
  function changeRound(i){
    state.round=i
    press('.round-switch',i)
    const {hit:h,falseAlarm:f}=rounds[i]
    $('.round-results').innerHTML=`<table aria-label="分拣结果，教学示例">
      <thead><tr><th scope="col">实际类别</th><th scope="col">挑出来</th><th scope="col">放行</th></tr></thead>
      <tbody><tr><th scope="row">毒苹果</th><td class="good">击中 <b>${h}</b></td><td>漏报 <b>${10-h}</b></td></tr>
      <tr><th scope="row">普通苹果</th><td>虚报 <b>${f}</b></td><td class="good">正确拒斥 <b>${40-f}</b></td></tr></tbody></table>
      <div class="fractions"><span>击中率　${h}/10 = <b>${10*h}%</b></span><span>虚报率　${f}/40 = <b>${2.5*f}%</b></span></div>
      <p class="lesson-hint">${i?'和甲局相比，乙局少漏了 1 颗毒苹果，也多误挑了 4 颗普通苹果。两种比率都上升了。':'挑出来的 12 颗里有 4 颗普通苹果。算虚报率时，要看全部 40 颗普通苹果里有几颗被误挑。'}</p>`
    preset(i)
  }
  function plot(){
    const c=-Number($('#criterion').value)/100
    const [f,h]=rates(c), [x,y]=xy([f,h])
    $('.guide').setAttribute('d',`M48 ${y}H${x}V206`)
    $('.current-rate').setAttribute('cx',x)
    $('.current-rate').setAttribute('cy',y)
    $('.roc-controls label b').textContent=c.toFixed(2)
    const label=`击中率 ${(h*100).toFixed(1)}%　虚报率 ${(f*100).toFixed(1)}%`
    $('output').textContent=label
    $('#criterion').setAttribute('aria-valuetext','判断标准 '+c.toFixed(2)+'，'+label)
    press('.presets',[cutoff,-cutoff].findIndex(v=>v.toFixed(2)===c.toFixed(2)))
  }
  function preset(i){
    $('#criterion').value=Math.round((i?1:-1)*cutoff*100)
    plot()
  }
  function exercise(){
    const q=exercises[question]
    state.question=question
    $('.sdt-exercise').innerHTML=`<small>情境练习　${question+1} / ${exercises.length}</small><p>${q.ask}</p>
      <div class="choices">${q.options.map(t=>'<button>'+t+'</button>').join('')}</div>
      <div aria-live="polite" class="check-answer"></div>`
    buttons('.choices').forEach((b,i)=>b.onclick=()=>{
      state.answer=i
      press('.choices',i)
      const right=i===q.key
      $('.check-answer').innerHTML=`<p class="lesson-hint"><b>${right?'答对了！':'再看看实际情况。'}</b> ${q.why}</p>`
      $('.next-part').disabled=false
    })
    $('.next-part').disabled=true
    $('.next-part').textContent=question===exercises.length-1?'再练一次':'下一题 →'
    if(state.answer!=null)buttons('.choices')[state.answer].click()
  }
  function select(i){
    state.part=part=i
    press('.lesson-nav',i)
    body.querySelectorAll('.lesson > section').forEach((s,j)=>s.hidden=i!==j)
    if(i===2)exercise()
    else{
      $('.next-part').disabled=false
      $('.next-part').textContent=i===0?'读懂 ROC →':'小试身手 →'
    }
    $('.scroll').scrollTop=0
  }
  buttons('.lesson-nav').forEach((b,i)=>b.onclick=()=>select(i))
  buttons('.round-switch').forEach((b,i)=>b.onclick=()=>changeRound(i))
  buttons('.presets').forEach((b,i)=>b.onclick=()=>preset(i))
  $('#criterion').oninput=plot
  $('.return-note').onclick=goBack
  $('.next-part').onclick=()=>{
    if(part===2){
      question=(question+1)%exercises.length
      state.answer=null
    }
    select(Math.min(2,part+1))
    $('.lesson > section:not([hidden]) h3').setAttribute('tabindex','-1')
    $('.lesson > section:not([hidden]) h3').focus({preventScroll:true})
  }
  changeRound(state.round??0)
  select(state.part??0)
}
})()
