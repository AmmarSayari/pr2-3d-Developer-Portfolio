import whatsapp from '/src/assets/whatsapplogo.svg'
import linkedin from '/src/assets/linkedin.png'
import logo from '/src/assets/logoA1.png'
import './brand-fonts.css';
import './journey-host.js';
class AmarDock extends HTMLElement {
  constructor(){
    super()
    const root=this.attachShadow({mode:'open'})
    root.innerHTML=`<style>
    :host{display:inline-block;width:126px;height:42px;position:relative;z-index:30;vertical-align:middle;pointer-events:auto}
    *{box-sizing:border-box}
    .rail,.socials,button,a{display:flex;align-items:center;justify-content:center}
    .rail{width:100%;height:100%;gap:5px;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);border:1px solid rgba(244,241,222,.19);border-radius:14px;box-shadow:inset 0 -1px 0 #1ebbd747}
    .logo{width:34px;height:34px;object-fit:contain;border-radius:50%}
    .socials{gap:2px}
    button,a{width:36px;height:36px;cursor:pointer;border:none;background:none;color:#f4f1de;border-radius:10px;transition:background .2s}
    button:hover,a:hover,button:focus-visible,a:focus-visible{background:#1ebbd742;outline:1px solid #1ebbd7}
    a img{width:24px;height:24px;object-fit:contain}
    button{display:none;font:normal 28px/1 Arial}
    :host([named]){width:278px}
    :host([named]) .rail{padding-inline:6px;gap:4px}
    .name{display:none}
    :host([named]) .name{display:block;flex:1;white-space:nowrap;text-align:start;font:600 14px/1.3 Poppins,Arial,sans-serif;color:#f4f1de;letter-spacing:normal}
    :host([named]) .name:lang(ar){font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;font-size:16px}
    @media(min-width:641px){
      :host([named]) .name{flex:0 1 auto}
      :host([named]) .socials{margin-inline-start:auto}
    }
    @media(max-width:640px){
      :host{width:40px;height:40px}
      .logo,.socials{display:none}button{display:flex}
      .socials{position:absolute;inset-inline-start:0;top:46px;background:#030709f7;border:1px solid #f4f1de44;padding:4px;border-radius:12px}
      button[aria-expanded=true]+.socials{display:flex}
      :host([named]){width:168px}
      :host([named]) .rail{padding-inline:3px;gap:2px}
      :host([named]) .logo{display:block;width:25px;height:25px}
      :host([named]) .name{font-size:11px;text-align:center}
      :host([named]) .name:lang(ar){font-size:13px}
      :host([named]) button{width:34px;flex:none;font-size:23px}
      /* The entire nameplate opens the two links, not just the tiny plus. */
      :host([named]) button[aria-expanded=false]::after{content:"";position:absolute;inset:-2px 0}
      :host([named]) .rail:has(button[aria-expanded=true]) :is(.name,.logo){display:none}
      :host([named]) button[aria-expanded=true]{width:44px;height:44px}
      :host([named]) .socials{position:static;order:-1;flex:1;gap:8px;padding:0;border:0;background:none}
      :host([named]) a{width:44px;height:44px}
      :host([named]) :is(button,a){touch-action:manipulation}
    }
    </style>
    <div class="rail"><img class="logo" alt="" src="${logo}">
    <span class="name" part="name" dir="auto"></span>
    <button type="button" aria-expanded="false">+</button>
    <div class="socials">
    <a href="https://www.linkedin.com/in/amar9dev/" target="_blank" rel="noopener noreferrer"><img alt="LinkedIn" src="${linkedin}"></a>
    <a href="https://wa.me/966504704030" target="_blank" rel="noopener noreferrer"><img alt="WhatsApp" src="${whatsapp}"></a>
    </div></div>`
    const button=root.querySelector('button')
    for(const [selector,part] of Object.entries({'.rail':'rail','.socials':'socials','.logo':'logo','button':'trigger','a':'link'})){
      root.querySelectorAll(selector).forEach(element=>element.setAttribute('part',part))
    }
    const name=root.querySelector('.name')
    const label=()=>{
      const ar=document.documentElement.lang==='ar'
      button.setAttribute('aria-label',ar?'حسابات التواصل':'Social links')
      name.lang=ar?'ar':'en'
      document.title=ar?'عمار الصيعري | مطوّر برمجيات · amar9dev':'Ammar Al-sayari | Software Developer · amar9dev'
      name.textContent=ar?'عمار الصيعري':'Ammar Al-sayari'
    }
    label()
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
    const show=v=>{button.setAttribute('aria-expanded',String(v));button.textContent=v?'×':'+'}
    button.onclick=()=>show(button.getAttribute('aria-expanded')!=='true')
    document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(this))show(false)})
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){show(false);button.focus()}})
    this.addEventListener('focusout',e=>{if(!this.contains(e.relatedTarget))show(false)})
  }
}
if(!customElements.get('amar-dock'))customElements.define('amar-dock',AmarDock)
