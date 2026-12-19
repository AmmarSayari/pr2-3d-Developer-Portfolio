/* eslint-disable react/prop-types */
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import portrait from "../../assets/memeem-865.png";
import Controls from "./Controls";
import PortalChannels from "./PortalChannels";
import SoundKey from "./SoundKey";
import {enterScene,hoverCue} from "./sound";
import { placements, scenery, stops } from "./portalLayout";
import "../../i18n/PortfolioLocaleV1.css";
import "../../i18n/ArabicTypographyIBMV1.css";
import "./Journey.css";

const Worlds=lazy(()=>import("./Worlds"));
const pages={
  projects:lazy(()=>import("./Projects")),
  experience:lazy(()=>import("./Experience")),
  education:lazy(()=>import("./Education")),
  contact:lazy(()=>import("./Contact")),
};
const icons=[
  "m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  "M2 7h20v14H2ZM8 7V4h8v3M2 12l10 2 10-2M12 12v4",
  "M1 9 12 3l11 6-11 6ZM5 12v5q7 5 14 0v-5M22 10v7",
  "m8 22 4-12 4 12M9 19h6M7 5q-4 4 0 8M4 2q-7 7 0 14M17 5q4 4 0 8M20 2q7 7 0 14M11 9h2"
];
class SceneBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?null:this.props.children}
}
function IdentityGlass(){
  const bevel="M6 22 14 14 86 0 100 12 97 87 85 97 12 100 0 87Z";
  return <svg className="pg-bevel" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
    <defs>
      <linearGradient id="identity-cut" x1="0%" x2="100%" y1="70%" y2="30%">
        <stop stopColor="#00cde8"/><stop offset=".16" stopColor="#eaffff"/>
        <stop offset=".39" stopColor="#518694"/><stop offset=".6" stopColor="#fff"/>
        <stop offset=".92" stopColor="#ffc578"/><stop offset="1" stopColor="#fffde8"/>
      </linearGradient>
    </defs>
    <path d={bevel} stroke="url(#identity-cut)" strokeWidth="1.4"/>
    <path d={bevel} transform="translate(2 2) scale(.96)" stroke="#061622" strokeOpacity=".7" strokeWidth=".9"/>
    <path d={bevel} transform="translate(4.35 4.35) scale(.913)" stroke="url(#identity-cut)" strokeWidth=".58"/>
    <path d="M6 22 10 24.4M14 14 17.1 17.1M86 0 82.9 4.4M100 12 95.6 15.3M97 87 93 83.8M85 97 82 93M12 100 15.3 95.6M0 87 4.4 83.8" stroke="#fff" strokeWidth=".56"/>
  </svg>;
}
function Home({go,hover,ready}){
  const {t,isArabic,toggleLocale}=usePortfolioLocaleV1();
  const [ratio,setRatio]=useState(innerWidth/innerHeight);
  const root=useRef(null);
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([{contentRect:r}])=>setRatio(r.width/r.height));
    observer.observe(root.current);
    return ()=>observer.disconnect();
  },[]);
  return <section ref={root} className="pg-home" aria-label={t("nav.home")}>
    <div className="pg-id">
      <div className="pg-photo"><img src={portrait} alt={t("name.full")}/><IdentityGlass/></div>
      <div><h1>{t("name.first")} <br/>{isArabic?t("name.last"):"Al-Sayari"}</h1>
      <p>{isArabic?"مطوّر برمجيات":"Software developer"}</p>
      <div className="pg-links"><PortalChannels/><button onClick={toggleLocale} aria-label={t("language.switch")}>{isArabic?"EN":"عربي"}</button><SoundKey/></div></div>
    </div>
    <nav aria-label={t("nav.destinations")}>
      {stops.map((id,i)=>{
        const [x,y,w,h]=placements(ratio)[i];
        return <button key={id} className={"pg-gate pg-"+id} style={{left:x+"%",top:y+"%",width:w+"%",height:h+"%"}}
          onPointerEnter={()=>hover(id)} onPointerLeave={()=>hover(null)} onFocus={()=>hover(id)} onBlur={()=>hover(null)}
          onClick={()=>go(id)}>
          {!ready&&<span className="pg-poster" style={{"--preview":"url("+(id==="projects"?"/portals/projects-portal.webp":scenery(id))+")"}}/>}
          <span className="pg-contact-light" aria-hidden="true"/>
          <span className="pg-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={icons[i]}/></svg>{t("nav."+id)}</span>
        </button>;
      })}
    </nav>
  </section>
}
function destination(){
  const key=location.hash.slice(1).toLowerCase();
  return stops.includes(key)?key:"home";
}
export default function Journey(){
  const [active,setActive]=useState(destination);
  const [hover,setHover]=useState(null);
  const [ready,setReady]=useState(false);
  const [target,setTarget]=useState(null);
  const panel=useRef(null);
  const reduce=useReducedMotion();
  const {t}=usePortfolioLocaleV1();
  useEffect(()=>{
    const change=()=>setTarget(destination());
    window.addEventListener("hashchange",change);
    return ()=>window.removeEventListener("hashchange",change);
  },[]);
  useEffect(()=>{
    if(!target)return;
    const timer=setTimeout(()=>{
      setHover(null);
      setActive(target);
      setTarget(null);

    },reduce?0:460);
    return ()=>clearTimeout(timer);
  },[target,reduce]);
  useLayoutEffect(()=>{
    // Focus only after React commits the new localized landmark.
    enterScene(active);
    panel.current.focus({preventScroll:true});
  },[active]);
  function go(id){
    if(active!==id&&!target)location.hash=id;
  }
  const Page=pages[active];
  return <div className="pg-stage portfolio-localized-v1" onPointerOver={hoverCue}>
    <div className="pg-view" aria-hidden="true" style={{backgroundImage:"url("+scenery(active)+")"}}>
      <SceneBoundary key={active}><Suspense fallback={null}>
        <Worlds active={active} hover={hover} ready={setReady} reduce={reduce}/>
      </Suspense></SceneBoundary>
    </div>
    <main key={active} ref={panel} tabIndex={-1} aria-label={t("nav."+active)} className="pg-scroll">
      {Page?<Suspense fallback={<div className="pg-loading">{t("nav."+active)}</div>}><Page/></Suspense>:<Home go={go} hover={setHover} ready={ready}/>}
    </main>
    <Controls active={active} onNavigate={go}/>
    {!reduce&&target&&<div className="pg-warp" style={{backgroundImage:"url("+scenery(target)+")"}} aria-hidden="true"/>}
  </div>
}
