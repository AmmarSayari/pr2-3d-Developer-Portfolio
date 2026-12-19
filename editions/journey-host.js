// Home owns the scene and history. The same-origin frame owns content and scrolling.
import { revealPage, waitingForSection } from './loading/ready.js'
const themes = import.meta.glob('./*/journey.js')
const slot = document.documentElement.dataset.edition
if(slot){
  const start=()=>setup(slot)
  if(document.readyState==='complete')start()
  else document.addEventListener('DOMContentLoaded',start,{once:true})
}
function setup(slot){
  const home=document.querySelector('body > main')
  const root=document.documentElement
  const destinations=['education','experience','projects','contact']
  const getRoute=()=>destinations.includes(location.hash.slice(1))?location.hash.slice(1):'hero'
  if(getRoute()!=='hero')home.style.visibility='hidden'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const offsets=new Map()
  const toggle=home.querySelector('button')
  const box='position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0;border:none;overflow:hidden;isolation:isolate;'
  const create=(name,level)=>{
    const node=document.createElement(name)
    node.style.cssText=box+'z-index:'+level+';'
    if(name==='div'){
      node.style.pointerEvents='none'
      node.setAttribute('aria-hidden','true')
    }
    node.hidden=true
    return node
  }
  const art=create('div',10000), frame=create('iframe',10001), fx=create('div',10002)
  art.style.backgroundColor='#000'
  frame.style.backgroundColor='transparent'
  frame.style.colorScheme='normal'
  frame.allowFullscreen=true
  frame.title='Portfolio'
  root.dataset.chapter='hero'
  history.scrollRestoration='manual'
  let id='hero', lang=root.lang, loading, busy=false, queued, origin, artModule
  function prepare(){
    if(loading)return loading
    const content=new Promise((resolve,reject)=>{
      const available=()=>{
        const child=frame.contentWindow
        if(!child?.showChapter)return reject(new Error('Section failed to load'))
        resolve(child.chapterReady)
      }
      frame.onload=available
      frame.addEventListener('ready',available,{once:true})
      frame.src='/editions/chapters.html?slot='+slot
      document.body.append(art,frame,fx)
    })
    const theme=themes['./'+slot+'/journey.js']()
    loading=Promise.all([content,theme]).then(([,module])=>{artModule=module}).catch(err=>{
      loading=null
      frame.remove()
      throw err
    })
    return loading
  }
  function go(next){
    if(!busy&&id!==next){
      history.pushState({destination:next},'', '#'+next)
      travel(next)
    }
  }
  const language=value=>{
    lang=value
    if(root.lang!==value)toggle.click()
    frame.title=value==='ar'?'الأقسام':'Portfolio'
  }
  const wait=ms=>ms>0?new Promise(resolve=>setTimeout(resolve,ms)):Promise.resolve()
  async function travel(to,instant=false){
    if(busy){queued=to;return}
    if(to===id)return
    busy=true
    const from=id
    if(from==='hero'){
      lang=root.lang
      origin=home.querySelector('a[href="#'+to+'"]')
    }else offsets.set(from,frame.contentWindow.scrollY)
    try{
      const stopWaiting=waitingForSection()
      try {
        await prepare()
      } finally {
        stopWaiting()
      }
      const duration=instant||reduced.matches?0:artModule.duration
      const options={duration,from,to,reduced:reduced.matches}
      home.inert=true
      frame.inert=true
      art.hidden=false
      if(from==='hero')art.style.visibility='hidden'
      if(duration){
        fx.hidden=false
        fx.style.pointerEvents='auto'
        artModule.transit({...options,layer:fx})
      }
      artModule.scene({...options,layer:art})
      if(duration){
        const source=from==='hero'?home:frame
        source.animate([{opacity:1},{opacity:0}],{duration:duration*.52,fill:'none',easing:'ease-in'})
        await wait(duration*.5)
      }
      id=to
      root.dataset.chapter=id
      const atHome=id==='hero'
      const child=frame.contentWindow
      if(atHome&&root.lang!==lang)toggle.click()
      frame.hidden=atHome
      art.style.visibility=atHome?'hidden':'visible'
      home.style.visibility=atHome?'':'hidden'
      home.inert=!atHome
      frame.inert=atHome
      child.showChapter(atHome?null:{id,navigate:go,language:lang,onLanguage:language},offsets.get(id)||0)
      if(atHome)origin?.focus({preventScroll:true})
      if(duration){
        const dest=atHome?home:frame
        dest.animate([{opacity:0},{opacity:1}],{duration:duration*.48,easing:'ease-out'})
        await wait(duration*.5)
      }
    }catch(err){
      console.error('Could not display '+slot+' '+to,err)
      history.replaceState({destination:id},'','#'+id)
    }finally{
      fx.hidden=true
      fx.replaceChildren()
      art.hidden=id==='hero'
      home.style.visibility=id==='hero'?'':'hidden'
      home.inert=id!=='hero'
      frame.inert=id==='hero'
      busy=false
      if(queued){
        const target=queued
        queued=null
        travel(target)
      }
    }
  }
  for(const a of home.querySelectorAll('a[href^="#"]')){
    const key=a.hash.slice(1)
    if(!destinations.includes(key))continue
    a.addEventListener('click',e=>{
      if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button!==0)return
      e.preventDefault()
      go(key)
    })
    a.addEventListener('pointerenter',prepare,{once:true})
    a.addEventListener('focus',prepare,{once:true})
  }
  addEventListener('popstate',()=>travel(getRoute()))
  const warm=()=>{ if(!document.hidden&&!loading)prepare().catch(console.error) }
  document.addEventListener('visibilitychange',warm)
  if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1400})
  else setTimeout(warm,800)
  travel(getRoute(),true).finally(revealPage)
}
