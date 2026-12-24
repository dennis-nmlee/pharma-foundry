/* The player can go straight to a decision at any point in the prologue.
   One timeline, no audio or network dependencies outside the game. */
'use strict'
const PFCinema=(()=>{
 const frames=['harbour','pier','tin']
 const copy=[
  [['Boardroom  /  Five minutes to the hearing','董事会  /  听证前五分钟'],['The Missing Week','消失的一周'],['You built a company around a promising drug. Today a trial volunteer will tell the world what your report left out.','你靠一款新药撑起了整家公司。今天，一名试验志愿者要当众说出你们报告里漏掉的事。']],
  [['Trial clinic  /  Week six','临床试验中心  /  第六周'],['The call','那通电话'],['“I missed my appointment because I was in the emergency room. My heart was racing. I left you a message.” — Lia, trial volunteer','“那天我没去复诊，是因为进了急诊。我心跳得太快了。我给你们留过言。”——试验志愿者小禾']],
  [['Medical director  /  Dr. Ren','医学总监  /  任医生'],['The blank row','空白的那一行'],['“A missed visit shows up as ‘no concerns’. Who approved that?” Return to your first board vote. Decide who gets heard.','“没来随访，报表上却写着‘无异常’。是谁批准的？”回到第一次董事会，由你决定谁的声音能被听见。']]
 ]
 function mount({root,app,lang,motion,started,finished,resume,campus,story,language,icon,sound,music}) {
  const l=lang==='zh'?1:0,t=(en,zh)=>l?zh:en
  let current=resume?.current??0,auto=resume?.auto??motion,timer
  const buttons=frames.map((_,i)=>'<button type="button" data-scene="'+i+'" aria-label="'+copy[i][1][l]+'"><i></i></button>').join('')
  root.innerHTML='<div class="reel" aria-hidden="true">'+frames.map((name,i)=>'<img class="take" alt="" '+(i?'fetchpriority="low"':'fetchpriority="high"')+' src="assets/'+name+'.webp?v=1.4">').join('')+'</div>'+
   '<div class="prologue-top"><div class="film-brand"><img src="assets/mark.svg" alt="" width="38" height="38">'+t('PHARMA FOUNDRY','百年药企')+'</div>'+
   '<button type="button" data-film="music"></button><button type="button" data-film="language">'+t('简体中文','English')+'</button></div>'+
   '<div class="narrative"><div class="scene-time"></div><h2 id="film-title"></h2><p></p>'+
   '<div class="film-track">'+buttons+'<button type="button" data-film="pause"></button></div>'+
   '<div class="film-choices"><button data-film="story" type="button">'+(finished?t('See ending','查看结局'):started?t('Continue story','继续剧情'):t('Play story','进入剧情'))+icon('arrow',21)+'</button>'+
   '<button data-film="campus" type="button">'+t('Go to campus','前往园区')+'</button></div></div>'
  const pause=root.querySelector('[data-film=pause]')
  const soundKey=root.querySelector('[data-film=music]')
  function updateMusic(){
   soundKey.innerHTML=icon(sound?'sound':'mute',18)+'<span>'+t('Music','配乐')+'</span>'
   soundKey.setAttribute('aria-label',t('Music','配乐'))
   soundKey.setAttribute('aria-pressed',String(sound))
  }
  updateMusic()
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
    case 'music':sound=music();updateMusic();return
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
