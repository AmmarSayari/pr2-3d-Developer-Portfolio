import { useEffect, useRef, useState } from "react";
import { usePortfolioLocaleV1 } from "../../i18n/PortfolioLocaleProviderV1";
import emailjs from "@emailjs/browser";

import PortalChannels from "./PortalChannels";
import "./Contact.css";

const INITIAL_FORM = {
  name: "",
  email: "",
  message: "",
};

const EMAILJS_CONFIG = {
  serviceId: import.meta.env.VITE_APP_KEY_SERVICE,
  templateId: import.meta.env.VITE_APP_KEY_TEMPLATE,
  publicKey: import.meta.env.VITE_APP_KEY_PUBLIC,
};

export default function Contact() {
  const { locale, isArabic, t } = usePortfolioLocaleV1();
  const formRef = useRef(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [isSending, setIsSending] = useState(false);
  const [submission, setSubmission] = useState({
    type: "idle",
    messageKey: "",
  });

  const handleChange = ({ target }) => {
    const { name, value } = target;
    target.setCustomValidity?.("");

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    if (submission.type !== "idle") {
      setSubmission({ type: "idle", messageKey: "" });
    }
  };

  useEffect(() => {
    formRef.current?.querySelectorAll("input, textarea").forEach((field) => field.setCustomValidity(""));
  }, [locale]);

  const handleInvalid = (event) => {
    const field = event.target;
    field.setCustomValidity(t(field.validity.typeMismatch ? "contact.invalidEmail" : "contact.required"));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSending) {
      return;
    }

    const isEmailJsConfigured = Object.values(EMAILJS_CONFIG).every(Boolean);

    if (!isEmailJsConfigured) {
      console.error(
        "Contact form is missing one or more EmailJS environment variables.",
      );
      setSubmission({
        type: "error",
        messageKey: "contact.unavailable",
      });
      return;
    }

    setIsSending(true);
    setSubmission({
      type: "pending",
      messageKey: "contact.pending",
    });

    try {
      await emailjs.send(
        EMAILJS_CONFIG.serviceId,
        EMAILJS_CONFIG.templateId,
        {
          from_name: form.name.trim(),
          from_email: form.email.trim(),
          reply_to: form.email.trim(),
          to_name: "Ammar Al-sayari",
          to_email: "amar9dev@gmail.com",
          message: form.message.trim(),
        },
        EMAILJS_CONFIG.publicKey,
      );

      setForm(INITIAL_FORM);
      setSubmission({
        type: "success",
        messageKey: "contact.success",
      });
    } catch (error) {
      console.error("EmailJS contact submission failed.", error);
      setSubmission({
        type: "error",
        messageKey: "contact.failed",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="polar-contact" id="contact">
      <h2>{t("nav.contact")}</h2>
      <div className="polar-crystal">
        <div className="polar-surface">
          <h3>{t("contact.title")}</h3>
          <form ref={formRef} onSubmit={handleSubmit} onInvalid={handleInvalid} aria-busy={isSending}>
            {["name", "email", "message"].map(name => {
              const Field = name === "message" ? "textarea" : "input";
              const label = t("contact." + name);
              return <Field key={name} name={name} aria-label={label} placeholder={label}
                type={name === "message" ? undefined : name === "email" ? "email" : "text"}
                autoComplete={name === "message" ? undefined : name}
                maxLength={{ name: 100, email: 160, message: 3000 }[name]}
                dir={name === "email" ? "ltr" : "auto"}
                value={form[name]} onChange={handleChange} disabled={isSending} required />;
            })}
            <button type="submit" disabled={isSending}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" aria-hidden="true">
                <path d="m2 10 20-8-6 20-5-7-3 4v-6L2 10Zm6 3L22 2 11 15" />
              </svg>
              {t(isSending ? "contact.sendingButton" : "contact.send")}
            </button>
            <p className="polar-status" role={submission.type === "error" ? "alert" : "status"}>
              {submission.messageKey && submission.type !== "pending" ? t(submission.messageKey) : ""}
            </p>
          </form>
          <div className="polar-channels">
            <a href="mailto:amar9dev@gmail.com">
              <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true">
                <path d="M2 4h20v16H2ZM2 5l10 8L22 5" />
              </svg>
              {isArabic ? "البريد" : "Email"}
            </a>
            <PortalChannels />
          </div>
        </div>
      </div>
    </section>
  );
}
