import { useCallback, useMemo, useRef, useState } from "react";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import { getLocalizedExperienceV1 } from "../../i18n/localizedContentV1";
import SharpGlassPanelV2 from "../ui/SharpGlassPanelV2";
import ExperienceAreaIconV3 from "../experience-v3/ExperienceAreaIconV3";
import ExperienceMediaDialogV3 from "../experience-v3/ExperienceMediaDialogV3";
import ExperienceEditorialNotesV3 from "../experience-v3/ExperienceEditorialNotesV3";
import ExperienceImageSliderV4 from "../experience-v3/ExperienceImageSliderV4";
import ExperienceImageGalleryV4 from "../experience-v3/ExperienceImageGalleryV4";
import ExperienceInlineVideoV4 from "../experience-v3/ExperienceInlineVideoV4";
import { getExperienceActionsV3, getExperienceAreasV3, getExperienceDossierCopyV3, getExperienceGalleryImagesV4, getExperienceMediaStoriesV3 } from "../experience-v3/experienceDossierContentV3";
import "../experience-v2/ExperienceOrbitalV2.css";
import "../experience-v3/ExperienceDossierV3.css";
import "./CampusGlass.css";

export default function Experience() {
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
    <section className="portal-experience experience-dossier-v3" aria-labelledby="experience-heading">
      <header className="portal-experience__intro">
        <div className="campus-glass">
          <div className="campus-glass__face portal-experience__copy">
            <div>
              <h2 id="experience-heading">{t("experience.title").replace(/\.$/, "")}</h2>
              <h3>{company.role}</h3>
              <p><bdi dir="ltr">{company.name} ({company.shortName})</bdi> · {company.location}</p>
            </div>
            <p>{copy.summary}</p>
          </div>
        </div>
      </header>

      <div aria-hidden="true" className="portal-experience__stop"/>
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

          {hasInlineVideo && <div className="experience-dossier-v3__featured-media">
            <ExperienceInlineVideoV4 key={area.id} video={story.mainVideo} title={area.label} suspended={Boolean(media)} />
            {actionButtons}
          </div>}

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

          {!hasInlineVideo && actionButtons}
        </article>
      </SharpGlassPanelV2>

      {media === "gallery" && story && <ExperienceImageGalleryV4 images={getExperienceGalleryImagesV4(story)} title={area.label} copy={copy} onClose={closeMedia} />}
      {media && media !== "gallery" && story && <ExperienceMediaDialogV3 area={area} copy={copy} mode={media} story={story} onClose={closeMedia} />}
    </section>
  );
}
