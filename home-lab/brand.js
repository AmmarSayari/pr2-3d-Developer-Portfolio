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
    @media(max-width:640px){
      :host{width:40px;height:40px}
      .logo,.socials{display:none}button{display:flex}
      .socials{position:absolute;inset-inline-start:0;top:46px;background:#030709f7;border:1px solid #f4f1de44;padding:4px;border-radius:12px}
      button[aria-expanded=true]+.socials{display:flex}
    }
    </style>
    <div class="rail"><img class="logo" alt="" src="/src/assets/logoA1.png">
    <button type="button" aria-expanded="false">+</button>
    <div class="socials">
    <a href="https://www.linkedin.com/in/amar9dev/" target="_blank" rel="noopener noreferrer"><img alt="LinkedIn" src="/src/assets/linkedin.png"></a>
    <a href="https://wa.me/966504704030" target="_blank" rel="noopener noreferrer"><img alt="WhatsApp" src="/src/assets/whatsapplogo.svg"></a>
    </div></div>`
    const button=root.querySelector('button')
    for(const [selector,part] of Object.entries({'.rail':'rail','.socials':'socials','.logo':'logo','button':'trigger','a':'link'})){
      root.querySelectorAll(selector).forEach(element=>element.setAttribute('part',part))
    }
    const label=()=>button.setAttribute('aria-label',document.documentElement.lang==='ar'?'حسابات التواصل':'Social links')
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
