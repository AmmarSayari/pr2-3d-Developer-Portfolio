import { editionUrl } from "../../editions";
import "./PortfolioEditions.css";

const descriptions = {
  base: ["The original starfield", "الواجهة الأصلية بين النجوم"],
  atlas: ["Fly between planets", "رحلة بين الكواكب"],
  horizon: ["Orbit a black hole", "في مدار ثقب أسود"],
  arcade: ["Explore a pixel world", "مغامرة في عالم البكسل"],
};

// Small illustrations keep four full animation loops out of the Projects page.
function Artwork({ id }) {
  return (
    <div aria-hidden="true" className={`edition-art edition-art--${id}`}>
      {id === "base" && (
        <svg viewBox="0 0 180 108" fill="#e4fcff">
          <path d="M14 69 51 41 89 54 124 22 163 37M89 54 116 89 146 76"
            fill="none" stroke="#64dbf8" strokeWidth="1.3" />
          <circle cx="14" cy="69" r="3" />
          <circle cx="51" cy="41" r="4" />
          <circle cx="124" cy="22" r="3" />
          <circle cx="163" cy="37" r="2.5" />
          <circle cx="116" cy="89" r="3.5" />
          <circle cx="146" cy="76" r="2.5" />
          <path d="M89 25C92 49 94 51 112 54C94 57 92 59 89 83C86 59 84 57 66 54C84 51 86 49 89 25Z" />
        </svg>
      )}
      {id === "arcade" && (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges">
          <path fill="#080e23" d="M7 1h10v1h3v3h2v9h-2v3h2v5h-3v-2h-2v3h-4v-3h-2v3H7v-3H5v2H2v-5h2v-3H2V5h2V2h3z"/>
          <path fill="#f6eed7" d="M7 2h10v1h2v3H5V3h2zM4 6h1v7h14V6h1v7h-2v2H6v-2H4zM6 16h12v3H6zM3 17h2v3H3zM19 17h2v3h-2z"/>
          <path fill="#19bad5" d="M7 4h10v2H7zM8 13h8v1H8zM8 19h2v3H8zM14 19h2v3h-2z"/>
          <path fill="#ffc367" d="M6 7h12v5H6zM8 17h4v1H8z"/>
          <path fill="#141632" d="M9 8h1v3H9zM14 8h1v3h-1z"/>
        </svg>
      )}
    </div>
  );
}

export default function PortfolioEditions({ editions, isArabic }) {
  const active = document.documentElement.dataset.edition || "base";
  return (
    <div className="edition-grid">
      {editions.map(({id, name}) => (
        <a key={id} className="projects-ivory-v2__part edition-card"
          href={editionUrl(id, window.location.hostname)} target="_blank" rel="noopener noreferrer">
          <Artwork id={id} />
          {id === active && <span className="edition-current">{isArabic ? "الواجهة الحالية" : "Currently viewing"}</span>}
          <h4><bdi>{name}</bdi><span aria-hidden="true">{isArabic ? "↖" : "↗"}</span></h4>
          <p>{descriptions[id][isArabic ? 1 : 0]}</p>
        </a>
      ))}
    </div>
  );
}
