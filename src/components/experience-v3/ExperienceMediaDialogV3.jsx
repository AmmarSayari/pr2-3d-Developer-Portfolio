/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import LanguageSwitchV1 from "../../i18n/LanguageSwitchV1";
import SharpGlassPanelV2 from "../ui/SharpGlassPanelV2";
import ExperienceAreaIconV3 from "./ExperienceAreaIconV3";

const ExperienceMediaDialogV3 = ({ area, copy, mode, onClose, story }) => {
  const { isArabic } = usePortfolioLocaleV1();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === "Escape") return onClose();
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll('button:not(:disabled), a[href], video[controls]');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const extras = (story.extraMedia || []).filter((item) => item.src);
  const items = mode === "video"
    ? [story.mainVideo].filter((item) => item?.src)
    : extras.filter((item) => item.type === (mode === "gallery" ? "image" : "video"));
  const modeLabel = mode === "video" && area.walkthrough ? copy.walkthrough : copy[mode];

  return createPortal(
    <div
      className="experience-orbital-v2 experience-orbital-v2__modal experience-media-v3 portfolio-localized-modal-v1"
      dir={isArabic ? "rtl" : "ltr"}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <SharpGlassPanelV2
        as="article" ref={dialogRef}
        className="experience-orbital-v2__dialog experience-media-v3__dialog"
        role="dialog" aria-modal="true" aria-labelledby="experience-media-v3-title"
      >
        <header className="experience-orbital-v2__dialog-header">
          <div><p>{modeLabel}</p><h3 id="experience-media-v3-title">{area.label}</h3></div>
          <div className="portfolio-modal-actions-v1">
            <LanguageSwitchV1 />
            <button ref={closeRef} type="button" className="experience-orbital-v2__close" onClick={onClose} aria-label={copy.close}>
              <span>{copy.close}</span><b aria-hidden="true">×</b>
            </button>
          </div>
        </header>
        <div className={`experience-media-v3__items ${mode === "video" ? "is-featured" : ""}`}>
          {items.map((item) => (
            <figure key={item.src}>
              {mode === "gallery" ? (
                <a href={item.src} target="_blank" rel="noopener noreferrer" aria-label={`${copy.original}: ${item.label}`}>
                  <img src={item.src} alt={item.alt || item.label} loading="lazy" />
                </a>
              ) : (
                <video key={item.src} controls playsInline preload="metadata" poster={item.poster || undefined} aria-label={item.label}>
                  <source src={item.src} />
                </video>
              )}
              <figcaption>{item.label}{mode === "gallery" && <a href={item.src} target="_blank" rel="noopener noreferrer">{copy.original}<ExperienceAreaIconV3 name="external" /></a>}</figcaption>
            </figure>
          ))}
        </div>
      </SharpGlassPanelV2>
    </div>, document.body,
  );
};

export default ExperienceMediaDialogV3;
