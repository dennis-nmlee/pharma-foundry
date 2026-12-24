/* The player can go straight to a decision at any point in the prologue.
   One timeline, no audio or network dependencies outside the game. */
'use strict'
const PFCinema=(()=>{
 const frames=['harbour','pier','tin']
 const copy=[
  [['06:10  /  The bay','06:10  /  海湾'],['The 17th Stop','第十七站'],['You inherit a pharmaceutical company and sixteen delivery routes. Every dispatch slip carries the same handwritten number. Seventeen.','你接手一家药企，名下有十六条配送线。可每一张发货单上，都有人用铅笔写着同一个数字。十七。']],
  [['18:40  /  Island clinic','18:40  /  海岛诊所'],['The last boat','末班船'],['“Your report says the medicine arrived at six. I’m still on the pier. Which boat did you put it on?”','“你们的报告说，药六点就到了。我还在码头。你们把药放在哪条船上了？”']],
  [['08:00  /  Boardroom','08:00  /  董事会'],['The yellow slip','黄色回执'],['The archivist breaks the seal. “Before you sign the next contract, look at who signed the last one.”','档案员揭开封条。“签下一份合同之前，先看看上一份是谁签收的。”']]
 ]
 function mount({root,app,lang,motion,started,finished,resume,campus,story,language,icon}) {
  const l=lang==='zh'?1:0,t=(en,zh)=>l?zh:en
  let current=resume?.current??0,auto=resume?.auto??motion,timer
  const buttons=frames.map((_,i)=>'<button type="button" data-scene="'+i+'" aria-label="'+copy[i][1][l]+'"><i></i></button>').join('')
  root.innerHTML='<div class="reel" aria-hidden="true">'+frames.map((name,i)=>'<img class="take" alt="" '+(i?'fetchpriority="low"':'fetchpriority="high"')+' src="assets/'+name+'.webp">').join('')+'</div>'+
   '<div class="prologue-top"><div class="film-brand"><img src="assets/mark.svg" alt="" width="38" height="38">'+t('PHARMA FOUNDRY','百年药企')+'</div>'+
   '<button type="button" data-film="language">'+t('简体中文','English')+'</button></div>'+
   '<div class="narrative"><div class="scene-time"></div><h2 id="film-title"></h2><p></p>'+
   '<div class="film-track">'+buttons+'<button type="button" data-film="pause"></button></div>'+
   '<div class="film-choices"><button data-film="story" type="button">'+(finished?t('See ending','查看结局'):started?t('Continue story','继续剧情'):t('Play story','进入剧情'))+icon('arrow',21)+'</button>'+
   '<button data-film="campus" type="button">'+t('Go to campus','前往园区')+'</button></div></div>'
  const pause=root.querySelector('[data-film=pause]')
  function step(n) {
   clearTimeout(timer)
   current=n
   const row=copy[n]
   root.dataset.frame=n
   root.querySelector('.scene-time').textContent=row[0][l]
   root.querySelector('h2').textContent=row[1][l]
   root.querySelector('p').textContent=row[2][l]
   root.querySelectorAll('.take').forEach((el,i)=>el.classList.toggle('playing',i===n))
   root.querySelectorAll('[data-scene]').forEach((el,i)=>{
    el.setAttribute('aria-current',i===n?'step':'false')
    el.classList.toggle('watched',i<n)
   })
   if(n===2)auto=false
   root.classList.toggle('auto',auto)
   const label=auto?t('Pause','暂停'):n===2?t('Replay','重播'):t('Play','播放')
   pause.setAttribute('aria-label',label)
   pause.innerHTML=auto?'<span class="two-bars"></span>':n===2?'<span class="loop-back">↻</span>':icon('play',17)
   if(auto)timer=setTimeout(()=>step(n+1),7200)
  }
  function leave(fn){
   clearTimeout(timer)
   root.hidden=true
   app.inert=false
   root.onclick=root.onkeydown=null
   root.innerHTML=''
   document.body.classList.remove('screening')
   fn()
  }
  root.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   e.stopPropagation()
   if(b.dataset.scene!=null) {auto=false;step(+b.dataset.scene);return}
   switch(b.dataset.film){
    case 'story':leave(story);return
    case 'campus':leave(campus);return
    case 'language':leave(()=>language({current,auto}));return
    case 'pause':auto=!auto;step(current===2?0:current)
   }
  }
  root.onkeydown=e=>{
   if(e.key==='Escape')return leave(campus)
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();auto=false;step((current+(e.key==='ArrowLeft'?2:1))%3)
   }
  }
  app.inert=true
  root.hidden=false
  document.body.classList.add('screening')
  step(current)
  root.focus({preventScroll:true})
 }
 return {mount,frames,copy}
})()
