import {useState} from "react";
import {usePortfolioLocaleV1} from "../../i18n/PortfolioLocaleProviderV1";
import {toggleSound,isAudible} from "./sound";
export default function SoundKey(){
  const {isArabic}=usePortfolioLocaleV1();
  const [audible,setAudible]=useState(isAudible);
  const label=isArabic?"أصوات الموقع":"Site sound";
  if(typeof AudioContext==="undefined")return null;
  return <button type="button" title={label} aria-label={label} aria-pressed={audible} onClick={async()=>setAudible(await toggleSound())}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z"/>
      <path d={audible?"M16 8q3 4 0 8M19 5q5 7 0 14":"M16 10l5 5m0-5-5 5"}/>
    </svg>
  </button>;
}
