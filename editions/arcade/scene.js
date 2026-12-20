import { avatar, object } from './sprites.js'
import { sky } from './orbit.js'
import { initSound } from '../sound.js'
import { createScore } from './coin-quest.js'

initSound(createScore)

const find = selector => document.querySelector(selector)
const root=document.documentElement
const key='amar9dev.portfolio.language.v1'
const toggle=find('button')
const portrait=find('.portrait img')
const hero=find('#hero')
const nav=find('nav')
const world=find('#world')
const copy=[...document.querySelectorAll('[data-ar]')].map(node=>[node,node.textContent])

function localize(lang){
  const arabic=lang==='ar'
  root.lang=arabic?'ar':'en'
  root.dir=arabic?'rtl':'ltr'
  toggle.setAttribute('aria-label',arabic?'Switch to English':'التبديل إلى العربية')
  find('nav').setAttribute('aria-label',arabic?'معرض الأعمال':'Portfolio')
  portrait.alt=arabic?'عمار الصيعري':'Ammar Al-sayari'
  for(const [node,en] of copy)node.textContent=arabic?node.dataset.ar:en
}
const pose=avatar(hero)
nav.querySelectorAll('a').forEach((link,index)=>{
  object(link,index)
  const look=()=>hero.style.setProperty('--face',(index<2)===(root.dir==='ltr')?-1:1)
  link.addEventListener('pointerenter',look)
  link.addEventListener('focus',look)
})
let language='en'
try{language=localStorage.getItem(key)}catch{ /* Storage blocked; stay in English. */ }
localize(language)
// The production language control runs in a separate same-origin document.
window.addEventListener('storage',event=>{
  if(event.key===key&&['en','ar'].includes(event.newValue))localize(event.newValue)
})
toggle.addEventListener('click',()=>{
  localize(root.lang==='en'?'ar':'en')
  try{localStorage.setItem(key,root.lang)}catch{ /* Keep the in-page language switch usable. */ }
})

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let frame,render,previous,elapsed=1,dirty=true
const away=()=>document.hidden||(root.dataset.chapter&&root.dataset.chapter!=='hero')
function tick(now){
  if(away()||reduced.matches)return
  if(now-previous>=1000/30-1){
    elapsed+=(now-previous)/1000
    previous=now
    render(elapsed)
    pose(elapsed,hero.matches(':hover')||!!nav.querySelector('a:hover,a:focus-visible'))
  }
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  root.classList.toggle('paused',!!away())
  if(away())return
  if(dirty){
    render=sky(world)
    dirty=false
  }
  render(elapsed)
  pose(elapsed,false)
  previous=performance.now()
  if(!reduced.matches)frame=requestAnimationFrame(tick)
}
new ResizeObserver(()=>{dirty=true;sync()}).observe(world)
document.addEventListener('visibilitychange',sync)
reduced.addEventListener('change',sync)
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-chapter']})
