/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import LanguageSwitchV1 from "../../i18n/LanguageSwitchV1";
import SharpGlassPanelV2 from "../ui/SharpGlassPanelV2";

const ExperienceImageGalleryV3 = ({ images, initialIndex, title, copy, onClose }) => {
  const { isArabic } = usePortfolioLocaleV1();
  const [selected, setSelected] = useState(initialIndex);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const image = images[selected];
  const selectThumbnail = (index) => {
    setSelected(index);
    dialogRef.current?.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    const trigger = document.activeElement;
    const root = document.getElementById("root");
    const wasInert = root?.inert;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (root) root.inert = true;
    closeRef.current?.focus();

    const handleKey = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const step = (event.key === "ArrowRight" ? 1 : -1) * (isArabic ? -1 : 1);
        setSelected((index) => (index + step + images.length) % images.length);
      }
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll('button:not(:disabled), a[href]');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = overflow;
      if (root) root.inert = wasInert;
      window.removeEventListener("keydown", handleKey);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [onClose, images.length, isArabic]);

  return createPortal(
    <div className="experience-orbital-v2 experience-orbital-v2__modal experience-gallery-v3 portfolio-localized-modal-v1"
      dir={isArabic ? "rtl" : "ltr"} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <SharpGlassPanelV2 as="article" ref={dialogRef} className="experience-orbital-v2__dialog experience-gallery-v3__dialog"
        role="dialog" aria-modal="true" aria-labelledby="experience-gallery-v3-title">
        <header className="experience-orbital-v2__dialog-header">
          <div><p>{copy.gallery}</p><h3 id="experience-gallery-v3-title">{title}</h3></div>
          <div className="portfolio-modal-actions-v1">
            <LanguageSwitchV1 />
            <button ref={closeRef} type="button" className="experience-orbital-v2__close" onClick={onClose} aria-label={copy.close}>
              <span>{copy.close}</span><b aria-hidden="true">×</b>
            </button>
          </div>
        </header>
        <figure className="experience-gallery-v3__selected">
          <div className={image.surface === "stackjunior" ? "is-stackjunior" : ""}><img key={image.src} src={image.src} alt={image.alt} /></div>
          <figcaption aria-live="polite">
            <strong>{image.title}</strong><span>{image.caption}</span>
            <div className="experience-gallery-v3__links">
              <a href={image.src} target="_blank" rel="noopener noreferrer">{copy.original} ↗</a>
              {image.sourceUrl && <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{copy.source}: <bdi>{image.sourceName}</bdi> ↗</a>}
            </div>
          </figcaption>
        </figure>
        <div className="experience-gallery-v3__toolbar">
          <p>{copy.selectImage}</p>
          <div>
            <button type="button" onClick={() => setSelected((selected + images.length - 1) % images.length)} aria-label={copy.previousImage}>{isArabic ? "→" : "←"}</button>
            <span dir="ltr">{selected + 1} / {images.length}</span>
            <button type="button" onClick={() => setSelected((selected + 1) % images.length)} aria-label={copy.nextImage}>{isArabic ? "←" : "→"}</button>
          </div>
        </div>
        <div className="experience-gallery-v3__grid" role="group" aria-label={copy.gallery}>
          {images.map((item, index) => <button key={item.id} type="button" className={index === selected ? "is-selected" : ""}
            onClick={() => selectThumbnail(index)} aria-pressed={index === selected} aria-label={`${copy.viewImage}: ${item.title}`}>
            <span className={item.surface === "stackjunior" ? "is-stackjunior" : ""}><img src={item.src} alt="" loading="lazy" /></span><strong>{item.title}</strong>
          </button>)}
        </div>
      </SharpGlassPanelV2>
    </div>, document.body,
  );
};

export default ExperienceImageGalleryV3;
