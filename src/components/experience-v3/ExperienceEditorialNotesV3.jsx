/* eslint-disable react/prop-types */
import ExperienceAreaIconV3 from "./ExperienceAreaIconV3";
import "./ExperienceEditorialNotesV3.css";

// A reusable text-led presentation, without filler media or action buttons.
const ExperienceEditorialNotesV3 = ({ area, copy }) => (
  <div className="experience-editorial-v3">
    <div className="experience-editorial-v3__icon" aria-hidden="true">
      <ExperienceAreaIconV3 name={area.icon} />
    </div>
    <div className="experience-editorial-v3__copy">
      <p className="experience-editorial-v3__lead">{area.context}</p>
      <section>
        <h4>{copy.contribution}</h4>
        <p className="experience-editorial-v3__body">{area.contribution}</p>
      </section>
      {area.scope?.length > 0 && <ul className="experience-editorial-v3__scope">
        {area.scope.map((item) => <li key={item}>{item}</li>)}
      </ul>}
    </div>
  </div>
);

export default ExperienceEditorialNotesV3;
