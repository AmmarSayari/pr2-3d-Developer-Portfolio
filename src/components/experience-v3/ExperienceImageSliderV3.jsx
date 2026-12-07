/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import ExperienceAreaIconV3 from "./ExperienceAreaIconV3";
import ExperienceImageGalleryV3 from "./ExperienceImageGalleryV3";
import "./ExperienceImageSliderV3.css";

const AUTO_ADVANCE_MS = 3000;

// Scoped copy of the Projects carousel behavior. The preserved Projects card
// and its dimensions are not changed by this Experience-only presentation.
const ExperienceImageSliderV3 = ({ images, title, copy }) => {
  const { isArabic } = usePortfolioLocaleV1();
  const frameRef = useRef(null);
  const progressRef = useRef(null);
  const elapsedRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState("forward");
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === "visible");
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const image = images[index];
  const closeGallery = useCallback(() => setGalleryOpen(false), []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .25 });
    observer.observe(frameRef.current);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motion.matches);
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (images.length < 2 || !visible || !pageVisible || hovered || focused || paused || galleryOpen || reducedMotion || loadedSrc !== image.src) return;
    let frame;
    let previousTime;
    const tick = (time) => {
      // Measure real visible time even if the browser renders fewer frames.
      // Visibility/hover/focus cleanup starts a fresh clock when resumed.
      if (previousTime !== undefined) elapsedRef.current += time - previousTime;
      previousTime = time;
      const ratio = Math.min(elapsedRef.current / AUTO_ADVANCE_MS, 1);
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio})`;
      if (ratio >= 1) {
        elapsedRef.current = 0;
        if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
        setDirection("forward");
        setIndex((current) => (current + 1) % images.length);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [index, images.length, image.src, visible, pageVisible, hovered, focused, paused, galleryOpen, reducedMotion, loadedSrc]);

  const changeImage = (step) => {
    elapsedRef.current = 0;
    if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
    setDirection(step > 0 ? "forward" : "backward");
    setIndex((current) => (current + step + images.length) % images.length);
  };

  return (
    <figure className="experience-slider-v3" aria-label={`${title}: ${copy.gallery}`} aria-roledescription={copy.carousel}>
      <div className="experience-slider-v3__interaction" ref={frameRef}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <div className={`experience-slider-v3__frame${image.compact ? " is-compact" : ""}${image.surface === "stackjunior" ? " is-stackjunior" : ""}`}>
          {failedSrc === image.src ? <p>{copy.imageUnavailable}</p> : <img key={image.src} src={image.src} alt={image.alt}
            className={`experience-slider-v3__image is-${direction}`} decoding="async"
            onLoad={() => setLoadedSrc(image.src)} onError={() => { setFailedSrc(image.src); setLoadedSrc(image.src); }} />}
          <button className="experience-slider-v3__gallery" type="button" onClick={() => setGalleryOpen(true)} aria-haspopup="dialog">
            <ExperienceAreaIconV3 name="gallery" /><span>{copy.gallery}</span><span dir="ltr">{images.length}</span>
          </button>
          {images.length > 1 && <span className="experience-slider-v3__progress" aria-hidden="true"><span ref={progressRef} /></span>}
        </div>
        <div className="experience-slider-v3__controls">
          <div>
            <button type="button" onClick={() => changeImage(-1)} aria-label={copy.previousImage}>{isArabic ? "→" : "←"}</button>
            <button type="button" onClick={() => changeImage(1)} aria-label={copy.nextImage}>{isArabic ? "←" : "→"}</button>
            {!reducedMotion && <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? copy.playSlides : copy.pauseSlides} aria-pressed={paused}>
              <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
            </button>}
          </div>
          <span dir="ltr">{String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</span>
        </div>
      </div>
      <figcaption>
        <strong>{image.title}</strong><p>{image.caption}</p>
        {image.sourceUrl && <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">{copy.source}: <bdi>{image.sourceName}</bdi> ↗</a>}
      </figcaption>
      {galleryOpen && <ExperienceImageGalleryV3 images={images} initialIndex={index} title={title} copy={copy} onClose={closeGallery} />}
    </figure>
  );
};

export default ExperienceImageSliderV3;
