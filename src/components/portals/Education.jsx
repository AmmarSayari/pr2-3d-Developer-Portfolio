import { kaubul } from "../../assets";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import "./CampusGlass.css";

export default function Education() {
  const { t, isArabic } = usePortfolioLocaleV1();
  return (
    <section className="portal-education" aria-labelledby="education-heading">
      <div className="portal-education__column">
        <h2 id="education-heading">{t("education.title").replace(/\.$/, "")}</h2>
        <article className="campus-glass">
          <div className="campus-glass__face portal-education__card">
            <figure className="campus-glass portal-education__photo">
              <img className="campus-glass__face" src={kaubul} alt={t("home.university")} />
            </figure>
            <h3>{t("home.university")}</h3>
            <p>{t("education.degree")}</p>
            <p className="portal-education__gpa">
              <bdi dir="ltr">2019–2023</bdi> · {isArabic ? "المعدل" : "GPA"} <bdi dir="ltr">4.04 / 5</bdi>
            </p>
            <div className="portal-education__training">
              <h4>{t("education.internship")}</h4>
              <bdi dir="ltr">{t("education.company")} (UCIC)</bdi>
            </div>
            <details className="portal-education__more">
              <summary>{isArabic ? "تفاصيل الدراسة والتدريب" : "Study and internship details"}</summary>
              <h4>{t("education.areas")}</h4>
              <p>{t("education.overview")}</p>
              <ul>
                <li>{t("education.software")}</li>
                <li>{t("education.database")}</li>
                <li>{t("education.network")}</li>
              </ul>
              <h4>{t("education.internship")}</h4>
              <p>{t("education.training")}</p>
              <a href="mailto:info@unitedcement.com.sa" dir="ltr">info@unitedcement.com.sa</a>
            </details>
          </div>
        </article>
      </div>
    </section>
  );
}
