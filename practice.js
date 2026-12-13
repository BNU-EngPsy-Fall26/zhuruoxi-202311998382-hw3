// 题号与 cards.js 中的周次一一对应。每题的第一项为正确答案，展示时打乱。
window.practice=(()=>{
  'use strict'
  const questions=[
    ['哪种门把设计更能提示人向前推门？','平整的推板','突出的拉手','上下对称的圆把手'],
    ['新界面让人操作得更快。还应该比较什么？','错误率和主观负荷','界面的文件名','设计师用了多少时间'],
    ['把坏苹果当作信号，误把好苹果拦下来叫什么？','虚报','漏报','击中'],
    ['警报多次误响，后来人们不再理会它。这叫什么？','“狼来了”效应','组块','变化盲'],
    ['专心数苹果时，没看到突然飞来的蝴蝶。这叫什么？','非注意盲','变化盲','速度与准确性的权衡'],
    ['只看颜色，哪颗苹果在一篮青苹果里最显眼？','红苹果','另一颗青苹果','一颗同色的小青苹果'],
    ['要精确比较两棵树的收成，哪种方式更直观？','从同一基线出发的两根柱子','两块角度接近的扇形','两个颜色相近的色块'],
    ['走到岔路口，怎样让地图上的左右和眼前一致？','让前进方向朝上','让正北方始终朝上','让目的地始终朝上'],
    ['哪种设计能减轻填写验证码时的记忆负担？','让验证码在输入时保持可见','读完就隐藏验证码','先完成其他操作才能输入']
  ]
  function shuffle(items){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[items[i],items[j]]=[items[j],items[i]]
    }
    return items
  }
  function quiz(body,record){
    const round=shuffle(questions.map((_,i)=>i)).slice(0,3)
    let current=0,score=0
    function render(){
      const id=round[current], [question,...options]=questions[id]
      body.innerHTML='<div class="scroll practice"><div class="progress-line"><span>第 '+(current+1)+' / 3 题</span><span>已答对 '+score+' 题</span></div>'+
        '<h3 tabindex="-1">'+question+'</h3><div class="answers">'+
        shuffle([0,1,2]).map((key,i)=>'<button data-option="'+key+'"><b>'+'ABC'[i]+'</b>'+options[key]+'</button>').join('')+
        '</div><div class="explanation" role="status"></div><button class="mini redbtn" hidden>'+(current===2?'查看成绩':'下一题')+'</button></div>'
      const answers=body.querySelector('.answers'), next=body.querySelector('.mini')
      if(current)body.querySelector('h3').focus()
      answers.onclick=e=>{
        const chosen=e.target.closest('button')
        if(!chosen||chosen.disabled)return
        const right=answers.querySelector('[data-option="0"]')
        if(chosen===right)score++
        else chosen.classList.add('wrong')
        right.classList.add('correct')
        for(const button of answers.children)button.disabled=true
        body.querySelector('.progress-line span:last-child').textContent='已答对 '+score+' 题'
        body.querySelector('.explanation').innerHTML='<b>'+(chosen===right?'答对啦！':'正确答案是「'+options[0]+'」')+'</b>'+window.notes[id].detail
        if(current===2)record(score)
        next.hidden=false
        next.focus({preventScroll:true})
        next.scrollIntoView({block:'nearest'})
      }
      next.onclick=()=>{
        if(++current<round.length){render();return}
        body.innerHTML='<div class="scroll practice"><div class="finish"><svg class="art" aria-hidden="true"><use href="#crown"/></svg><h3>答对了 '+score+' / 3 题</h3><p>'+(score===3?'全部答对了！':'可以去知识树里复习这几周的内容。')+'</p><p>'+
          round.map(id=>window.notes[id].title).join(' · ')+'</p></div><button class="mini redbtn">再测一次</button></div>'
        const again=body.querySelector('button')
        again.onclick=()=>{quiz(body,record);body.querySelector('h3').focus()}
        again.focus()
      }
    }
    render()
  }
  function game(body,record){
    const pictures={apple:'苹果',tree:'知识树',book:'书本',crown:'皇冠'}
    const keys=Object.keys(pictures),deck=shuffle(keys.concat(keys))
    let first=null,moves=0,pairs=0
    body.innerHTML='<div class="scroll practice"><div class="progress-line"><span>配对成功 0 / 4</span><span>尝试 0 次</span></div>'+
      '<div class="pairs">'+deck.map((key,i)=>'<button aria-label="第 '+(i+1)+' 张牌"><img src="assets/entry-'+key+'.webp" alt=""></button>').join('')+'</div>'+
      '<p class="game-feedback" role="status">点两张牌，看看它们是不是一对。</p><button class="mini redbtn" hidden>再玩一次</button></div>'
    const grid=body.querySelector('.pairs'), feedback=body.querySelector('.game-feedback')
    const cards=Array.from(grid.children)
    const keyOf=card=>deck[cards.indexOf(card)]
    function turn(card,state){
      card.className=state
      card.disabled=!!state
      card.setAttribute('aria-label','第 '+(cards.indexOf(card)+1)+' 张牌'+(state?'，'+pictures[keyOf(card)]:''))
    }
    grid.onclick=e=>{
      const card=e.target.closest('button')
      if(!card||card.disabled)return
      turn(card,'flipped')
      if(!first){first=card;feedback.textContent='再翻一张，找到另一张'+pictures[keyOf(card)]+'。';return}
      moves++
      const previous=first
      first=null
      if(keyOf(previous)===keyOf(card)){
        pairs++
        turn(previous,'matched')
        turn(card,'matched')
        feedback.textContent='配对成功！'
      }else{
        feedback.textContent='记住它们的位置，再试一次。'
        grid.inert=true
        setTimeout(()=>{
          turn(previous,'')
          turn(card,'')
          grid.inert=false
          if(grid.isConnected&&e.detail===0)card.focus()
        },950)
      }
      body.querySelector('.progress-line').innerHTML='<span>配对成功 '+pairs+' / 4</span><span>尝试 '+moves+' 次</span>'
      if(pairs===4){
        record(moves)
        feedback.textContent='全部找到了！这次用了 '+moves+' 次配对。'
        const again=body.querySelector('.mini')
        again.hidden=false
        again.onclick=()=>{game(body,record);body.querySelector('.pairs button').focus()}
        again.focus()
      }else if(e.detail===0&&!grid.inert)cards.find(c=>!c.disabled)?.focus()
    }
  }
  return {quiz,game}
})()
