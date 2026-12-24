'use strict'
;(() => {
  const $=id=>document.getElementById(id)
  const frame=$('frame')
  const profiles={desktop:[1366,820],phone:[390,844]}
  const names={desktop:'Desktop',phone:'Phone'}
  const labels=[
    'Loss warning and funding','Financial rounding','Save failure and retry','Stale tab protection',
    'Damaged saves','Retry the same scenario','Whole quarters of runway','Launch versus mature demand',
    'Licence terms','Forecast after review','Research focus reward','Repeated pointer events',
    'Expansion forecasts','Inherited expertise','Last completed quarter','Opening high score',
    'Daily date at midnight','Keyboard focus','First award headline','Off-patent price','Story decision and reload','All nine endings',
    'Opening and next vote','Cash comparisons','Hospital continuity fund','Illustration archive','Trial follow-up and disclosure','Eleven soundtrack files'
  ]
  const runLabel='Run '+labels.length+' checks'
  $('run').textContent=runLabel
  $('progress').max=labels.length
  let raw=null,fail=false,reads=0,started=false,running=false
  // Only this frame uses this object. No storage API in the host browser is touched.
  window.pfCheckStore={
    getItem(){reads++;return raw},
    setItem(k,v){if(fail)throw new DOMException('Test write failure','QuotaExceededError');raw=String(v)}
  }
  const tick=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const saved=()=>JSON.parse(raw)
  const fault=flag=>{fail=flag}
  const overwrite=value=>{raw=value}
  const profile=()=>$('controls').elements.profile.value
  function fit(){
    const [w,h]=profiles[profile()]
    $('target').textContent=w+' × '+h
    if(!started)return
    const box=$('screen'), scale=Math.min(box.clientWidth/w,480/h,1)
    frame.width=w;frame.height=h
    frame.style.transform='scale('+scale+')'
    frame.style.left=Math.max(0,(box.clientWidth-w*scale)/2)+'px'
    box.style.height=Math.ceil(scale*h)+'px'
  }
  const load=(state,lang='en')=>new Promise((resolve,reject)=>{
    raw=JSON.stringify({game:state,prefs:{best:0,legacy:0,motion:false,sound:false,lang}})
    const previous=reads
    const timeout=setTimeout(()=>{frame.onload=null;reject(Error('Preview did not load in 20 seconds'))},20000)
    frame.onload=()=>{
      clearTimeout(timeout);frame.onload=null
      if(reads===previous || !frame.contentDocument?.querySelector('#app header'))return reject(Error('The isolated game did not start. Reload the page.'))
      const [w,h]=profiles[profile()]
      if(frame.contentWindow.innerWidth!==w||frame.contentWindow.innerHeight!==h)return reject(Error('Unexpected game viewport'))
      resolve()
    }
    frame.src='../index.html?qa=1&v=1.4'
  })
  const summaries={}
  const tag=(name,body)=>{
    const node=document.createElement(name)
    node.textContent=body
    return node
  }
  function showStep(i){
    $('step').textContent=i<labels.length?'Running '+(i+1)+' of '+labels.length+' · '+labels[i]:'Loading a fresh company…'
  }
  async function start(event){
    event.preventDefault()
    if(running)return
    running=started=true
    $('empty').hidden=true
    fit()
    const key=profile()
    let count=0,passed=0
    const controls=document.querySelectorAll('#controls input, #run')
    controls.forEach(el=>el.disabled=true)
    $('run').textContent='Running checks…'
    $('records').replaceChildren()
    $('progress').value=0
    $('tally').className=''
    $('tally').textContent='Starting…'
    $('both').textContent=names[key]+' · '+$('target').textContent
    $('step').textContent='Loading the game…'
    const result=(id,ok,observation)=>{
      const row=document.createElement('li')
      row.className=ok?'pass':'fail'
      row.append(tag('span',id),tag('b',labels[count]),tag('strong',ok?'PASS':'FAIL'),tag('p',observation))
      $('records').append(row)
      count++
      if(ok)passed++
      $('tally').textContent=passed+' / '+count+' passed'
      $('tally').className=passed===count?'':'bad'
      $('progress').value=count
      showStep(count)
    }
    try{
      await load(F.newGame('founder',1))
      showStep(0)
      await checkRelease({F,PFStorage,page:frame.contentDocument,load,saved,fault,overwrite,tick,result})
      if(count!==labels.length)throw Error('Incomplete check list')
      await load(F.newGame('founder',1))
      const fresh=saved().game
      if(fresh.quarter!==1||fresh.cash!==120||fresh.projects.length)throw Error('Fresh campaign could not be restored')
      summaries[key]=names[key]+' '+passed+'/'+count
      $('both').textContent=Object.values(summaries).join('  ·  ')
      $('step').textContent='Run complete. The preview is back at Founder Q1. Your own save was not used.'
    }catch(e){
      $('tally').className='bad'
      $('tally').textContent='Run incomplete'
      $('step').textContent=e.message
    }finally{
      controls.forEach(el=>el.disabled=false)
      $('run').textContent=runLabel
      running=false;fail=false
    }
  }
  $('controls').addEventListener('submit',start)
  $('controls').addEventListener('change',fit)
  window.addEventListener('resize',fit)
  fit()
})()
