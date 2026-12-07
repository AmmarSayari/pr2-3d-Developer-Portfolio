/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import LanguageSwitchV1 from "../../i18n/LanguageSwitchV1";
import SharpGlassPanelV2 from "../ui/SharpGlassPanelV2";
import ExperienceAreaIconV3 from "./ExperienceAreaIconV3";
import "./ExperienceImageGalleryV4.css";

// The original captioned gallery remains in V3. V4 opens as an image grid;
// a large image is shown only after selecting a thumbnail.
const ExperienceImageGalleryV4 = ({ images, title, copy, onClose }) => {
  const { isArabic } = usePortfolioLocaleV1();
  const [selected, setSelected] = useState(null);
  const selectedRef = useRef(null);
  const closeRef = useRef(null);
  const backRef = useRef(null);
  const dialogRef = useRef(null);
  const thumbnailRefs = useRef([]);
  const gridScrollRef = useRef(0);
  const focusFrameRef = useRef(null);
  const image = selected === null ? null : images[selected];

  const focusNextFrame = useCallback((callback) => {
    window.cancelAnimationFrame(focusFrameRef.current);
    focusFrameRef.current = window.requestAnimationFrame(callback);
  }, []);

  const showGrid = useCallback(() => {
    const previous = selectedRef.current;
    selectedRef.current = null;
    setSelected(null);
    focusNextFrame(() => {
      dialogRef.current?.scrollTo({ top: gridScrollRef.current, behavior: "instant" });
      thumbnailRefs.current[previous]?.focus({ preventScroll: true });
    });
  }, [focusNextFrame]);

  const showImage = (index) => {
    gridScrollRef.current = dialogRef.current?.scrollTop || 0;
    selectedRef.current = index;
    setSelected(index);
    focusNextFrame(() => {
      dialogRef.current?.scrollTo({ top: 0, behavior: "instant" });
      backRef.current?.focus({ preventScroll: true });
    });
  };

  const changeImage = useCallback((step) => {
    if (selectedRef.current === null) return;
    const next = (selectedRef.current + step + images.length) % images.length;
    selectedRef.current = next;
    setSelected(next);
  }, [images.length]);

  useEffect(() => {
    const trigger = document.activeElement;
    const root = document.getElementById("root");
    const wasInert = root?.inert;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (root) root.inert = true;
    closeRef.current?.focus();

    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (selectedRef.current === null) onClose(); else showGrid();
        return;
      }
      if (selectedRef.current !== null && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        changeImage((event.key === "ArrowRight" ? 1 : -1) * (isArabic ? -1 : 1));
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
      window.cancelAnimationFrame(focusFrameRef.current);
      document.body.style.overflow = overflow;
      if (root) root.inert = wasInert;
      window.removeEventListener("keydown", handleKey);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [onClose, isArabic, changeImage, showGrid]);

  return createPortal(
    <div className="experience-orbital-v2 experience-orbital-v2__modal experience-gallery-v4 portfolio-localized-modal-v1"
      dir={isArabic ? "rtl" : "ltr"} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <SharpGlassPanelV2 as="article" ref={dialogRef} className="experience-orbital-v2__dialog experience-gallery-v4__dialog"
        role="dialog" aria-modal="true" aria-label={`${copy.gallery}: ${title}`}>
        <header className="experience-gallery-v4__header">
          <h3>{copy.gallery}</h3>
          <div className="portfolio-modal-actions-v1">
            <LanguageSwitchV1 />
            <button ref={closeRef} type="button" className="experience-orbital-v2__close" onClick={onClose} aria-label={copy.close}>
              <span>{copy.close}</span><b aria-hidden="true">×</b>
            </button>
          </div>
        </header>

        {image ? (
          <div className="experience-gallery-v4__viewer">
            <div className={`experience-gallery-v4__image${image.surface === "stackjunior" ? " is-stackjunior" : ""}`}>
              <img key={image.src} src={image.src} alt={image.alt} />
            </div>
            <div className="experience-gallery-v4__controls">
              <button ref={backRef} type="button" onClick={showGrid} aria-label={copy.backToGallery}>
                <ExperienceAreaIconV3 name="gallery" /><span>{copy.gallery}</span>
              </button>
              <div>
                <button type="button" onClick={() => changeImage(-1)} aria-label={copy.previousImage}>{isArabic ? "→" : "←"}</button>
                <span dir="ltr" aria-live="polite">{selected + 1} / {images.length}</span>
                <button type="button" onClick={() => changeImage(1)} aria-label={copy.nextImage}>{isArabic ? "←" : "→"}</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="experience-gallery-v4__grid" role="group" aria-label={copy.gallery}>
            {images.map((item, index) => <button key={item.id} type="button" ref={(element) => { thumbnailRefs.current[index] = element; }}
              onClick={() => showImage(index)} aria-label={`${copy.viewImage}: ${item.title}`}>
              <span className={item.surface === "stackjunior" ? "is-stackjunior" : ""}>
                <img src={item.src} alt="" loading="lazy" decoding="async" />
              </span>
            </button>)}
          </div>
        )}
      </SharpGlassPanelV2>
    </div>, document.body,
  );
};

export default ExperienceImageGalleryV4;
