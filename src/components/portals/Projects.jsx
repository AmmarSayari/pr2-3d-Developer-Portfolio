/* eslint-disable react/prop-types */
import { useMemo, useRef, useState } from "react";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import { getLocalizedProjectsV1 } from "../../i18n/localizedContentV1";
import ProjectPartCardLocalizedV1 from "../projects-v2/ProjectPartCardLocalizedV1";
import SawlahShowcaseLocalizedV1 from "../projects-v2/SawlahShowcaseLocalizedV1";
import "../projects-v2/WorksIvoryCommandV2.css";
import Crystal from "./projects/Crystal";
import "./projects/workshop.css";

const blocks = {
  malafa: ["#0eebd6", "MalafaTech", "ملفاتك"],
  sawlah: ["#ff6558", "Sawlah", "صَوْلة"],
  ballot: ["#ffbc71", "Ballot", "البلوت"],
  umbrella: ["#bb75ff", "Umbrella Solutions", "مظلّة"],
  legacy: ["#54a8ff", "Original Portfolio", "موقعي السابق"],
  ecommerce: ["#9ad568", "E-Commerce", "التجارة الإلكترونية"],
  spare: ["#fc87ba", "Spare Parts", "قطع الغيار"],
};

function Details({ project, close }) {
  const { t, isArabic } = usePortfolioLocaleV1();
  return (
    <div className="gem-screen" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="gem-frame">
        <button type="button" className="gem-close" autoFocus onClick={close} aria-label={isArabic ? "إغلاق المشروع" : "Close project"}>×</button>
        <article className="gem-reading projects-ivory-v2" aria-labelledby="gem-title" tabIndex={0}>
          <header className="projects-ivory-v2__project-heading">
            <div>
              <h3 id="gem-title"><bdi>{project.name}</bdi></h3>
              <p className="projects-ivory-v2__project-description">{project.description}</p>
            </div>
          </header>
          {project.layout === "sawlah-showcase-v1" ? (
            <SawlahShowcaseLocalizedV1 project={project} />
          ) : (
            <div className="projects-ivory-v2__parts">
              {project.apps.map(app => (
                <ProjectPartCardLocalizedV1 app={app} key={app.name} projectName={project.name} />
              ))}
            </div>
          )}
          <footer className="projects-ivory-v2__project-footer">
            <div className="projects-ivory-v2__achievement">
              <span>{project.achievement_label || t("projects.achievement")}</span>
              <p>{project.achievements}</p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}

export default function Projects() {
  const { locale, isArabic, t } = usePortfolioLocaleV1();
  const projects = useMemo(() => getLocalizedProjectsV1(locale), [locale]);
  const [selection, select] = useState(null);
  const origin = useRef();
  const current = projects.find(project => project.localizationKey === selection?.id);
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function bounds(target) {
    const { width, height, left, top } = target.getBoundingClientRect();
    return { width, height, left, top, "--x": left+"px", "--y": top+"px" };
  }
  function show(id, target) {
    origin.current = target;
    select({ id, phase: reduced() ? "read" : "lift", rect: bounds(target) });
  }
  function leave() {
    select(null);
    requestAnimationFrame(() => origin.current?.focus({ preventScroll: true }));
  }
  function close() {
    if (selection.phase !== "read" || reduced()) leave();
    else select({ ...selection, phase: "return", rect: bounds(origin.current) });
  }

  return (
    <section className="gem-workshop" onKeyDown={e => {
      if (selection && e.key === "Escape") { e.stopPropagation(); close(); }
    }}>
      <div className="gem-list" inert={selection ? "" : undefined}>
        <span className="gem-track" aria-hidden="true" />
        <h2>{t("projects.title").replace(/\.$/, "")}</h2>
        <div className="gem-grid">
          {projects.map(({localizationKey: id, name}) => (
            <button key={id} type="button" className="gem-tile" style={{"--gem": blocks[id]?.[0] || "#1ebbd7"}}
              aria-label={name} data-picked={id === selection?.id} onClick={e => show(id,e.currentTarget)}>
              <Crystal id={id} label={blocks[id]?.[isArabic ? 2 : 1] || name} />
            </button>
          ))}
        </div>
      </div>
      {current && <div className="gem-layer" style={{"--gem": blocks[selection.id]?.[0] || "#1ebbd7"}}>
        {selection.phase === "read" ? <Details project={current} close={close} /> : (
          <div className="gem-veil" data-phase={selection.phase}>
            <div className="gem-lift" style={selection.rect} onAnimationEnd={e => {
              if (e.target !== e.currentTarget) return;
              if (selection.phase === "return") leave();
              else select({ ...selection, phase: "read" });
            }}>
              <Crystal id={selection.id} label={blocks[selection.id]?.[isArabic ? 2 : 1] || current.name} />
            </div>
          </div>
        )}
      </div>}
    </section>
  );
}
