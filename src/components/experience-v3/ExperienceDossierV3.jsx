/* eslint-disable react-refresh/only-export-components */
import { useCallback, useMemo, useRef, useState } from "react";
import { SectionWrapper } from "../../hoc";
import { styles } from "../../styles";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import { getLocalizedExperienceV1 } from "../../i18n/localizedContentV1";
import SharpGlassPanelV2 from "../ui/SharpGlassPanelV2";
import ExperienceAreaIconV3 from "./ExperienceAreaIconV3";
import ExperienceMediaDialogV3 from "./ExperienceMediaDialogV3";
import ExperienceOrbitShowcaseV3 from "./ExperienceOrbitShowcaseV3";
import ExperienceEditorialNotesV3 from "./ExperienceEditorialNotesV3";
// Preserved slider with overlay Gallery, pause control, and visible captions:
// import ExperienceImageSliderV3 from "./ExperienceImageSliderV3";
import ExperienceImageSliderV4 from "./ExperienceImageSliderV4";
import ExperienceImageGalleryV4 from "./ExperienceImageGalleryV4";
import ExperienceInlineVideoV4 from "./ExperienceInlineVideoV4";
import { getExperienceActionsV3, getExperienceAreasV3, getExperienceDossierCopyV3, getExperienceGalleryImagesV4, getExperienceMediaStoriesV3 } from "./experienceDossierContentV3";
import "./ExperienceDossierV3.css";

const ExperienceDossierV3 = () => {
  const { locale, t } = usePortfolioLocaleV1();
  const { company, stories: legacyStories } = useMemo(() => getLocalizedExperienceV1(locale), [locale]);
  const areas = useMemo(() => getExperienceAreasV3(locale), [locale]);
  const stories = useMemo(() => getExperienceMediaStoriesV3(legacyStories, areas), [legacyStories, areas]);
  const copy = getExperienceDossierCopyV3(locale);
  const [activeId, setActiveId] = useState(() => areas[0].id);
  const [media, setMedia] = useState(null);
  const triggerRef = useRef(null);
  const area = areas.find((item) => item.id === activeId) || areas[0];
  const story = stories.find((item) => item.id === area.mediaStoryId);
  const hasInlineVideo = Boolean(story?.mainVideo?.src);
  // The inline player replaces the old Watch action, not galleries or clips.
  const actions = getExperienceActionsV3(area, story).filter((action) => !hasInlineVideo || action.type !== "video");

  const closeMedia = useCallback(() => {
    setMedia(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  const openMedia = (type, event) => {
    triggerRef.current = event.currentTarget;
    setMedia(type);
  };

  // Keep the same buttons and handlers; place media actions beside their player.
  const actionButtons = actions.length > 0 && <div className="experience-dossier-v3__actions">
    {actions.map((action) => action.href ? (
      <a key={action.type} href={action.href} target="_blank" rel="noopener noreferrer"><ExperienceAreaIconV3 name="external" />{copy[action.label]}</a>
    ) : (
      <button key={action.type} type="button" onClick={(event) => openMedia(action.type, event)} aria-haspopup="dialog">
        <ExperienceAreaIconV3 name={action.type} />{copy[action.label]}
      </button>
    ))}
  </div>;

  return (
    <div className="experience-dossier-v3">
      <header className="experience-dossier-v3__heading">
        <h2 className={styles.sectionHeadText}>{t("experience.title")}</h2>
        <div className="experience-dossier-v3__role-heading">
          <div><h3>{company.role}</h3><p><bdi dir="ltr">{company.name} ({company.shortName})</bdi><span aria-hidden="true"> · </span><span className="experience-dossier-v3__meta">{company.location}</span></p></div>
          {/* Previous separate location/date display, kept disabled:
          <p className="experience-dossier-v3__meta">{company.location}<span aria-hidden="true"> · </span>{company.period}</p>
          */}
        </div>
        <p className="experience-dossier-v3__summary">{copy.summary}</p>
      </header>

      <SharpGlassPanelV2 className="experience-dossier-v3__layout">
        <nav className="experience-dossier-v3__index" aria-label={copy.areas}>
          <p>{copy.areas}</p>
          {areas.map((item) => (
            <button type="button" key={item.id} className={item.id === area.id ? "is-active" : ""}
              aria-current={item.id === area.id ? "true" : undefined} aria-controls="experience-dossier-v3-content"
              onClick={() => setActiveId(item.id)}>
              <ExperienceAreaIconV3 name={item.icon} /><span>{item.label}</span>
            </button>
          ))}
        </nav>

        <label className="experience-dossier-v3__mobile-select">
          <span>{copy.choose}</span>
          <select value={area.id} onChange={(event) => setActiveId(event.target.value)} aria-controls="experience-dossier-v3-content">
            {areas.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>

        <article id="experience-dossier-v3-content" className="experience-dossier-v3__content" aria-labelledby="experience-dossier-v3-title">
          <header className="experience-dossier-v3__area-heading">
            <p><ExperienceAreaIconV3 name={area.icon} />{area.label}</p>
            <h3 id="experience-dossier-v3-title">{area.title}</h3>
          </header>

          {/* Preserved photo-banner presentation:
          {area.image && <figure className="experience-dossier-v3__preview">
            <div><img key={area.image} src={area.image} alt={area.imageAlt} style={{ objectPosition: area.imagePosition }} loading="lazy" decoding="async" /></div>
            {area.imageCaption && <figcaption>{area.imageCaption}</figcaption>}
          </figure>}
          */}
          {hasInlineVideo && <div className="experience-dossier-v3__featured-media">
            <ExperienceInlineVideoV4 key={area.id} video={story.mainVideo} title={area.label} suspended={Boolean(media)} />
            {actionButtons}
          </div>}

          {/* Previous: <ExperienceImageSliderV3 key={area.id} images={area.images} title={area.label} copy={copy} /> */}
          {area.images.length > 0 && <ExperienceImageSliderV4 key={area.id} images={area.images} title={area.label} copy={copy} />}

          {/* Original illustration remains available as a fallback; only StackJunior and VR use the new image sets. */}
          {area.visual && !area.images.length && area.presentation !== "editorial" && <div className={`experience-dossier-v3__visual is-${area.visual}`}>
            <ExperienceAreaIconV3 name={area.icon} />
            {area.visual === "platform" && <><strong><bdi dir="ltr">StackJunior</bdi></strong><p>{copy.platform}</p></>}
            {area.visual === "vr" && <><strong>{copy.vr}</strong><p><bdi dir="ltr">{copy.headset}</bdi></p><small>{copy.subjects}</small></>}
            {area.visual === "data" && <><div className="experience-dossier-v3__data-flow"><span>{copy.collect}</span><i aria-hidden="true">›</i><span>{copy.organize}</span><i aria-hidden="true">›</i><span>{copy.compare}</span></div><p>{copy.research}</p></>}
          </div>}

          {area.presentation === "editorial" ? <ExperienceEditorialNotesV3 area={area} copy={copy} /> : (
          /* Original Context / My contribution presentation retained for other areas. */
          <div className="experience-dossier-v3__notes">
            <section><h4>{copy.context}</h4><p>{area.context}</p></section>
            <section><h4>{copy.contribution}</h4><p>{area.contribution}</p></section>
          </div>
          )}
          {area.note && <p className="experience-dossier-v3__note">{area.note}</p>}

          {/* Previously all actions followed the notes: {actionButtons} */}
          {!hasInlineVideo && actionButtons}
        </article>
      </SharpGlassPanelV2>

      <section className="experience-dossier-v3__orbit" aria-labelledby="experience-dossier-v3-orbit-title">
        <div className="experience-dossier-v3__divider" aria-hidden="true" />
        <h3 id="experience-dossier-v3-orbit-title">{copy.orbit}</h3>
        <p>{copy.orbitDescription}</p>
        <ExperienceOrbitShowcaseV3 company={company} stories={stories} />
      </section>

      {/* Previous all-in-one media presentation, including captioned image galleries:
      {media && story && <ExperienceMediaDialogV3 area={area} copy={copy} mode={media} story={story} onClose={closeMedia} />}
      */}
      {media === "gallery" && story && <ExperienceImageGalleryV4 images={getExperienceGalleryImagesV4(story)} title={area.label} copy={copy} onClose={closeMedia} />}
      {media && media !== "gallery" && story && <ExperienceMediaDialogV3 area={area} copy={copy} mode={media} story={story} onClose={closeMedia} />}
    </div>
  );
};

export default SectionWrapper(ExperienceDossierV3, "experience");
