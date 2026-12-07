// Current site and six real viewport captures verified with Master — Paused.
// Source repository is private; no public source-code link is exposed.
const imageRoot = "/assets/projects/umbrella-solutions/";

const umbrellaSolutionsProjectV1 = {
  name: "Umbrella Solutions",
  description: "A bilingual website for a cleaning-services brand serving Jeddah and Makkah.",
  apps: [
    {
      name: "Company website",
      status_label: "Live preview",
      live_preview_link: "https://umbrella-solutions.vercel.app/",
      images: [
        { image: `${imageRoot}01-desktop-ar-hero.jpg`, alt: "Umbrella Solutions Arabic desktop opening with its photo-filled brand mark", caption: "Opening · desktop · Arabic" },
        { image: `${imageRoot}02-desktop-ar-care.jpg`, alt: "Umbrella Solutions animated care checklist and illustrative cleaning image stack", caption: "Care checklist · desktop" },
        { image: `${imageRoot}03-desktop-ar-services.jpg`, alt: "Umbrella Solutions horizontal services rail with service detail links", caption: "Services · desktop" },
        { image: `${imageRoot}04-desktop-ar-contact.jpg`, alt: "Umbrella Solutions WhatsApp enquiry composer with selectable services", caption: "Enquiry flow · desktop" },
        { image: `${imageRoot}05-phone-en-hero.jpg`, alt: "Umbrella Solutions English opening with a responsive phone layout", caption: "Opening · phone · English" },
        { image: `${imageRoot}06-phone-en-service-detail.jpg`, alt: "Umbrella Solutions Deep Cleaning detail page on a phone", caption: "Service details · phone" },
      ],
      technologies: ["Astro", "JavaScript", "GSAP", "CSS", "Leaflet", "Vercel"].map((techName) => ({ techName })),
    },
  ],
  achievement_label: "Project highlights",
  achievements: "Scroll-driven visuals, service detail pages, light and dark themes, a coverage map, and a WhatsApp service-selection flow.",
};

export const umbrellaSolutionsArabicV1 = {
  name: "Umbrella Solutions / مظلّة",
  description: "موقع ثنائي اللغة لعلامة تجارية لخدمات التنظيف في جدة ومكة المكرمة.",
  achievement_label: "أبرز المزايا",
  achievements: "عناصر مرئية تتفاعل مع التمرير، وصفحات تفصيلية للخدمات، ووضعان فاتح وداكن، وخريطة تغطية، واختيار الخدمات لإضافتها إلى رسالة واتساب.",
  apps: [
    {
      name: "الموقع التعريفي",
      status_label: "معاينة مباشرة",
      images: [
        { alt: "واجهة Umbrella Solutions العربية على الحاسوب مع صور داخل شعار العلامة", caption: "الواجهة الرئيسية · حاسوب · العربية" },
        { alt: "قائمة العناية التفاعلية ومجموعة الصور التوضيحية للتنظيف في موقع Umbrella Solutions", caption: "قائمة العناية · حاسوب" },
        { alt: "شريط خدمات Umbrella Solutions مع روابط الصفحات التفصيلية", caption: "الخدمات · حاسوب" },
        { alt: "تجهيز رسالة استفسار عبر واتساب مع اختيار الخدمات في موقع Umbrella Solutions", caption: "خطوات الاستفسار · حاسوب" },
        { alt: "واجهة Umbrella Solutions بالإنجليزية مع تخطيط متجاوب للهاتف", caption: "الواجهة الرئيسية · هاتف · الإنجليزية" },
        { alt: "صفحة تفاصيل التنظيف العميق في موقع Umbrella Solutions على الهاتف", caption: "تفاصيل الخدمة · هاتف" },
      ],
    },
  ],
};

export default umbrellaSolutionsProjectV1;
