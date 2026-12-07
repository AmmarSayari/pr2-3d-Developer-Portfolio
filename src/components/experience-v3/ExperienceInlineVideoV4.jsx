/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import "./ExperienceInlineVideoV4.css";

// Inline replacement for the dossier's photo banners, using native controls.
const ExperienceInlineVideoV4 = ({ video, title, suspended = false }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (suspended) videoRef.current?.pause();
  }, [suspended]);

  useEffect(() => {
    const player = videoRef.current;
    const pauseWhenHidden = () => { if (document.hidden) player?.pause(); };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player?.pause();
    });
    if (player) observer.observe(player);
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      player?.pause();
      observer.disconnect();
      document.removeEventListener("visibilitychange", pauseWhenHidden);
    };
  }, []);

  /* Preserved custom fullscreen handler; the native player control is enough.
  const expand = async (event) => {
    const trigger = event.currentTarget;
    const player = videoRef.current;
    try {
      if (player?.requestFullscreen) await player.requestFullscreen();
      else if (player?.webkitEnterFullscreen) player.webkitEnterFullscreen();
      else { player?.pause(); onExpand(trigger); }
    } catch {
      // Some mobile browsers block the standard API; keep a large view usable.
      player?.pause();
      onExpand(trigger);
    }
  };
  */

  return (
    <div className="experience-inline-video-v4">
      <div className="experience-inline-video-v4__frame">
        <video ref={videoRef} controls playsInline preload="metadata" aria-label={title}>
          <source src={video.src} type="video/mp4" />
        </video>
      </div>
      {/* Disabled duplicate fullscreen control:
      <div className="experience-inline-video-v4__controls">
        <button type="button" onClick={expand}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
          </svg>
          {copy.fullscreen}
        </button>
      </div>
      */}
    </div>
  );
};

export default ExperienceInlineVideoV4;
