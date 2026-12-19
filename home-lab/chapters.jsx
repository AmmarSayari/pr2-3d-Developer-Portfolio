import React, {useLayoutEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {BrowserRouter} from 'react-router-dom'
import '/src/index.css'
import {PortfolioLocaleProviderV1, usePortfolioLocaleV1} from '/src/i18n/PortfolioLocaleProviderV1'
import Contact from '/src/components/contact-v2/ContactSignalConsoleLocalizedV1'
import Education from '/src/components/EducationLocalizedV1'
import Experience from '/src/components/experience-v3/ExperienceDossierV3'
import Projects from '/src/components/projects-v2/WorksLocalizedV1'
import Navbar from '/src/components/journey/JourneyNavbarLocalizedV1'
import '/src/components/journey/PortfolioJourneyV2.css'
import '/src/components/journey/PortfolioJourneyNeutralV2.css'
import '/src/components/journey/PortfolioJourneyTuningV2.css'
import '/src/components/journey/PortfolioJourneyFlightV2.css'
import '/src/components/journey/PortfolioJourneyPolarPrismV2.css'
import '/src/components/journey/PortfolioJourneyNavigationCorrectionV2.css'
import '/src/components/journey/PortfolioJourneyOriginalStarsV2.css'
import '/src/components/journey/PortfolioJourneyBlackNavbarV2.css'
import '/src/i18n/PortfolioLocaleV1.css'
import '/src/i18n/ArabicTypographyIBMV1.css'
import './transparent.css'

const sections = {education: Education, experience: Experience, projects: Projects, contact: Contact}
const ids = ['hero', ...Object.keys(sections)]
const root = window.previewRoot ??= createRoot(document.getElementById('root'))
function Chapter({id, navigate, language, onLanguage}) {
  const {locale, t, setLocale} = usePortfolioLocaleV1()
  const destinations = ids.map(key=>({id:key,label:t('nav.'+(key==='hero'?'home':key))}))
  const active = destinations.find(d=>d.id===id)
  const Section = sections[id]
  useLayoutEffect(()=>{ setLocale(language) }, [language,setLocale])
  useLayoutEffect(()=>{onLanguage(locale)},[locale,onLanguage])
  return <div className="portfolio-journey-v2 portfolio-localized-v1" data-locale={locale} data-destination={id}>
    <Navbar activeDestination={active} destinations={destinations} isTraveling={false} onTravel={navigate} />
    <main tabIndex={-1} className="portfolio-journey-v2__content" aria-label={t('nav.destination',{destination:active.label})}
      onClick={e=>{
        const key=e.target.closest('a[href^="#"]')?.hash.slice(1).toLowerCase()
        if(ids.includes(key)){e.preventDefault();navigate(key)}
      }}>
      <div className="portfolio-journey-v2__chapter"><Section/></div>
    </main>
  </div>
}
const slot = new URLSearchParams(location.search).get('slot')
if(/^0[12348]$/.test(slot)){
  const style=document.createElement('link')
  style.rel='stylesheet'
  style.href='./jobs/'+slot+'/chapter.css'
  window.chapterReady=new Promise((resolve,reject)=>{
    style.onload=resolve
    style.onerror=()=>reject(new Error('Missing chapter styles for '+slot))
  })
  window.showChapter=(props,y)=>{
    flushSync(()=>root.render(props ? <BrowserRouter><PortfolioLocaleProviderV1><Chapter {...props}/></PortfolioLocaleProviderV1></BrowserRouter> : null))
    if(props){
      window.scrollTo({top:y,behavior:'instant'})
      document.querySelector('main')?.focus({preventScroll:true})
    }
  }
  document.head.appendChild(style)
  window.frameElement?.dispatchEvent(new Event('ready'))
}
