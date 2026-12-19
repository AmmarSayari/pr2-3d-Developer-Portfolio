/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import PortalChannels from "./PortalChannels";
import SoundKey from "./SoundKey";
import "./Controls.css";

const paths = {
  home: "M3 10 12 2l9 8v11h-6v-7H9v7H3Z",
  projects: "M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  experience: "M2 7h20v14H2ZM8 7V4h8v3M2 12h20M12 11v3",
  education: "M1 9 12 3l11 6-11 6ZM5 12v5q7 5 14 0v-5M22 10v7",
  contact: "M2 4h20v16H2ZM2 5l10 8L22 5",
  ship: "M12 1c-2 2-2 6-2.6 10L3 17v3l7-2v3h4v-3l7 2v-3l-6.4-6C14 7 14 3 12 1Z",
  close: "M5 5l14 14M5 19 19 5",
  plus: "M12 2v20M2 12h20",
};

function Icon({ name }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill={name === "ship" ? "currentColor" : "none"}
    stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

export default function Controls({ active, onNavigate }) {
  const { t, isArabic, toggleLocale } = usePortfolioLocaleV1();
  const [open, setOpen] = useState(null);
  const root = useRef(null);
  const station = useRef(null);
  const profile = useRef(null);
  const showProfile = open === "profile";
  const showStation = open === "station";

  useEffect(() => setOpen(null), [active]);
  useEffect(() => {
    if (!open) return;
    const dismiss = event => {
      if (!root.current?.contains(event.target)) setOpen(null);
    };
    const escape = event => {
      if (event.key !== "Escape") return;
      // The Experience gallery also listens on window; dismiss one layer at a time.
      event.stopPropagation();
      setOpen(null);
      (open === "station" ? station : profile).current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (active === "home") return null;
  return createPortal(
    <div className="portal-controls" ref={root}>
      <div className="portal-keys">
        <button type="button" ref={profile} onClick={() => setOpen(showProfile ? null : "profile")}
          aria-label={t(showProfile ? "nav.profileClose" : "nav.profileOpen")} aria-expanded={showProfile}>
          <Icon name={showProfile ? "close" : "plus"} />
        </button>
        {showProfile && <>
          <SoundKey/>
          <button type="button" aria-label={t("language.switch")} onClick={() => {
            toggleLocale();
            setOpen(null);
            profile.current?.focus();
          }}><span lang={isArabic ? "en" : "ar"}>{isArabic ? "EN" : "عربي"}</span></button>
          <PortalChannels />
        </>}
      </div>
      <nav className="portal-flight" aria-label={t("nav.destinations")}>
        <button type="button" ref={station} aria-expanded={showStation}
          aria-label={t(showStation ? "nav.stationClose" : "nav.station")}
          onClick={() => setOpen(showStation ? null : "station")}>
          <Icon name={showStation ? "close" : "ship"} />
          {!showStation && (isArabic ? "القائمة" : "Menu")}
        </button>
        {showStation && <div className="portal-flight-links">
          {["home", "projects", "experience", "education", "contact"].map(id =>
            <button key={id} type="button" aria-current={id === active ? "page" : undefined}
              onClick={() => {
                setOpen(null);
                if (id !== active) onNavigate(id);
                else station.current?.focus();
              }}>
              <Icon name={id} /><span>{t("nav." + id)}</span>
            </button>)}
        </div>}
      </nav>
    </div>, document.body
  );
}
