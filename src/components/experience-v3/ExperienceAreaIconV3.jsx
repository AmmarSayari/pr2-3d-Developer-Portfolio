/* eslint-disable react/prop-types */
const ExperienceAreaIconV3 = ({ name, ...props }) => {
  const icons = {
    people: <><circle cx="9" cy="7" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6m4 11v-3a6 6 0 0 0-4-5" /></>,
    platform: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 17.5h7m-3.5-3.5v7" /></>,
    expo: <><rect x="3" y="3" width="18" height="12" rx="1" /><path d="M12 15v6m-5 0h10M7 7h10m-10 4h6" /></>,
    school: <><path d="m2 8 10-5 10 5-10 5L2 8m4 3v6c4 3 8 3 12 0v-6m4-3v9" /></>,
    vr: <><path d="m3 7 2-3h14l2 3v9a3 3 0 0 1-5 2l-3-3h-2l-3 3a3 3 0 0 1-5-2V7Z" /><circle cx="8" cy="11" r="2" /><circle cx="16" cy="11" r="2" /></>,
    support: <><rect x="3" y="3" width="18" height="13" rx="1" /><path d="M8 21h8m-4-5v5m-6-11 3 3 6-6" /></>,
    data: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0" /></>,
    web: <><rect x="2" y="3" width="20" height="18" rx="1" /><path d="M2 8h20m-16-3h.01m3 0h.01m0 7-3 3 3 3m6-6 3 3-3 3" /></>,
    files: <><path d="M3 7V4h7l2 3h9v14H3V7Zm0 4h18" /></>,
    video: <><path d="m9 6 10 6-10 6V6Z" /></>,
    gallery: <><rect x="3" y="3" width="18" height="18" rx="1" /><circle cx="8" cy="8" r="2" /><path d="m3 17 6-5 4 4 3-3 5 4" /></>,
    clips: <><rect x="3" y="5" width="18" height="16" rx="1" /><path d="m3 5 18-3m-14 3 2-3m4 3 2-3m-5 9 6 4-6 4v-8Z" /></>,
    external: <><path d="M14 3h7v7m0-7L10 14m1-11H3v18h18v-8" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{icons[name] || icons.files}</svg>;
};

export default ExperienceAreaIconV3;
