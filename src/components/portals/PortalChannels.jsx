import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";

export default function PortalChannels() {
  const { t } = usePortfolioLocaleV1();
  return <>
    <a href="https://www.linkedin.com/in/amar9dev/" target="_blank" rel="noreferrer" aria-label={t("nav.linkedinOpen")}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="4" cy="4" r="2.4" />
        <path d="M2 8h4v14H2zm7 0h4v2c1-2 3-2.5 4.5-2.5 4 0 5 2.6 5 6.5v8H18v-7.4c0-2-.5-3.3-2.3-3.3S13 13 13 15v7H9Z" />
      </svg><bdi>LinkedIn</bdi>
    </a>
    <a href="https://wa.me/966504704030" target="_blank" rel="noreferrer" aria-label={t("nav.whatsappOpen")}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M7 20.5 2 22l1.5-5A9.8 9.8 0 1 1 7 20.5Z" />
        <path d="M8 6.8c-.7.4-1.6 1.6-1.2 3.5.6 2.8 4.8 7.2 8.4 7 1.3-.1 2.5-1.2 2.4-2.6L14.5 13l-1.6 1.6c-1.6-.6-2.8-2-3.6-3.5l1.3-1.6-1.4-2.8Z" />
      </svg><bdi>{t("nav.whatsapp")}</bdi>
    </a>
  </>;
}
