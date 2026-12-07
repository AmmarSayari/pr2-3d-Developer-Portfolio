import { getExperienceImagesV5 } from "./experienceImageSetsV5.js";

// V3 contains reviewed responsibility text only. The hypothetical Plan D
// timeline and unconfirmed review-bank prompts are not published here.
export const experienceAreasV3 = [
  {
    id: "supervision", icon: "people", presentation: "editorial",
    en: {
      label: "Technical Supervision", title: "Local technical work, connected internationally",
      context: "I served as the local technical contact in IEI’s Riyadh office, working with overseas technical colleagues and third party providers.",
      contribution: "I joined technical meetings, reviewed details, coordinated with the people involved, and helped supervise local technical activities across educational products and delivery.",
      scope: ["Local coordination", "Technical reviews", "Educational delivery"],
    },
    ar: {
      label: "الإشراف التقني", title: "تنسيق العمل التقني محليًا ودوليًا",
      context: "كنت جهة التواصل التقنية المحلية في مكتب IEI بالرياض، وعملت مع زملاء تقنيين وجهات خارجية في دول مختلفة.",
      contribution: "شاركت في الاجتماعات التقنية، وراجعت التفاصيل، ونسّقت مع الأطراف المعنية، وساهمت في الإشراف على الأنشطة التقنية المحلية المتعلقة بالمنتجات التعليمية وتنفيذها.",
      scope: ["التنسيق المحلي", "المراجعات التقنية", "تنفيذ الأنشطة التعليمية"],
    },
  },
  {
    id: "platform", icon: "platform", visual: "platform", imageSet: "platform", website: "https://stackjunior.com/ae",
    en: {
      label: "StackJunior Platform", title: "Technical work behind the learning platform",
      context: "StackJunior helps children learn programming, AI, and data skills through visual, interactive lessons.",
      contribution: "I played a major role in shaping program content, learning plans, and syllabuses. Through direct meetings with StackJunior’s technical team, I reviewed requirements, discussed technical changes, and followed up on updates.",
    },
    ar: {
      label: "منصة StackJunior", title: "العمل التقني خلف المنصة التعليمية",
      context: "تساعد منصة StackJunior الأطفال على تعلّم البرمجة والذكاء الاصطناعي وأساسيات البيانات عبر دروس مرئية وتفاعلية.",
      contribution: "ساهمت بشكل كبير في تخطيط محتوى البرنامج والخطط التعليمية والمناهج. ومن خلال اجتماعات مباشرة مع الفريق التقني في StackJunior، راجعت المتطلبات وناقشت التغييرات التقنية وتابعت التحديثات.",
    },
  },
  {
    id: "expo", icon: "expo", mediaStoryId: "expo",
    image: "/assets/experience/iei/expo/images/iei-expo-01.jpg", imagePosition: "50% 45%",
    en: {
      label: "International Schools Expo", title: "From preparation to the exhibition floor",
      imageAlt: "IEI’s educational solutions display at the International Schools Expo",
      context: "IEI showcased educational products, programs, and collaboration opportunities, including StackJunior, GBAC, Space Doom, Curious Box, and VR experiences.",
      contribution: "Before the event, I coordinated with partners and overseas colleagues, attended preparation meetings, and prepared files, posters, and supporting materials. During the expo, my main focus was preparing and managing VR devices and supporting demonstrations, while also presenting IEI’s other offerings.",
    },
    ar: {
      label: "المعرض الدولي للمدارس", title: "من التحضير إلى المشاركة في المعرض",
      imageAlt: "جناح IEI للحلول التعليمية في المعرض الدولي للمدارس",
      context: "عرضت IEI منتجات وبرامج تعليمية وفرصًا للتعاون، منها StackJunior وGBAC وSpace Doom وCurious Box وتجارب الواقع الافتراضي.",
      contribution: "قبل المعرض، نسّقت مع الشركاء والزملاء خارج المملكة، وشاركت في اجتماعات التحضير، وجهّزت الملفات والملصقات والمواد المساندة. وخلال المعرض، ركزت على تجهيز أجهزة الواقع الافتراضي وإدارتها ودعم العروض، مع المساهمة في تقديم بقية حلول الشركة.",
    },
  },
  {
    id: "school", icon: "school", mediaStoryId: "stack-junior",
    image: "/assets/experience/iei/stack-junior/images/iei-stack-junior-01.jpg", imagePosition: "50% 28%",
    en: {
      label: "School Collaboration", title: "Maalem Al-Safwa School",
      imageAlt: "A practical StackJunior technology session at Maalem Al-Safwa School",
      context: "IEI collaborated with Maalem Al-Safwa School to deliver StackJunior through guided, practical technology activities for children.",
      contribution: "I supervised program delivery, taught app development activities and machine learning basics, and provided technical support throughout the sessions.",
    },
    ar: {
      label: "التعاون المدرسي", title: "مدرسة معالم الصفوة",
      imageAlt: "جلسة تقنية عملية لبرنامج StackJunior في مدرسة معالم الصفوة",
      context: "تعاونت IEI مع مدرسة معالم الصفوة لتقديم برنامج StackJunior للأطفال من خلال أنشطة تقنية عملية وموجّهة.",
      contribution: "أشرفت على تنفيذ البرنامج، وقدّمت أنشطة في تطوير التطبيقات وأساسيات تعلّم الآلة، ووفّرت الدعم التقني خلال الجلسات.",
    },
  },
  {
    id: "vr", icon: "vr", visual: "vr", imageSet: "vr",
    en: {
      label: "VR Application Support", title: "Custom educational VR application",
      context: "Our overseas team developed an educational VR application with surrounding virtual environments. Learners could enter a chemistry lab to try simple experiments and observe reactions, or move through microscopic worlds of cells and bacteria. Other subjects included mathematics and space.",
      contribution: "I coordinated with the overseas team and participated in discussions about development. I also used my laptop to set up the custom application across VR headsets, including Meta Quest 3S, and prepare it for local use.",
    },
    ar: {
      label: "الواقع الافتراضي التعليمي", title: "تطبيق تعليمي مخصص للواقع الافتراضي",
      context: "طوّر فريقنا خارج المملكة تطبيقًا تعليميًا للواقع الافتراضي يحيط بالمتعلّم ببيئات افتراضية. يمكنه دخول مختبر كيميائي لإجراء تجارب بسيطة وملاحظة التفاعلات، أو التنقّل في عوالم مجهرية للخلايا والبكتيريا. وشملت المجالات الأخرى الرياضيات والفضاء.",
      contribution: "نسّقت مع الفريق خارج المملكة وشاركت في النقاشات المتعلقة بالتطوير. واستخدمت حاسوبي المحمول لإعداد التطبيق على أجهزة الواقع الافتراضي، ومنها Meta Quest 3S، وتجهيزه للاستخدام محليًا.",
    },
  },
  {
    id: "support", icon: "support", presentation: "editorial",
    en: {
      label: "IT Support", title: "Technical support for practical delivery",
      context: "Educational programs and local activities depended on people, devices, and technical readiness.",
      contribution: "I provided IT support and technical consultation across the educational programs, helping the people and devices involved in delivering the activities.",
      scope: ["User support", "Technical consultation", "Educational programs"],
    },
    ar: {
      label: "الدعم التقني", title: "دعم تقني لتنفيذ الأنشطة",
      context: "اعتمدت البرامج التعليمية والأنشطة المحلية على دعم المستخدمين والأجهزة والجاهزية التقنية.",
      contribution: "قدّمت الدعم والاستشارات التقنية للبرامج التعليمية، وساعدت المستخدمين في التعامل مع الأجهزة والاحتياجات التقنية المرتبطة بتنفيذ الأنشطة.",
      scope: ["دعم المستخدمين", "الاستشارات التقنية", "البرامج التعليمية"],
    },
  },
  {
    id: "data", icon: "data", visual: "data", presentation: "editorial",
    en: {
      label: "Data Collection and Analysis", title: "Researching schools in Riyadh",
      context: "IEI needed school information to identify suitable audiences for its educational offerings and prioritize outreach.",
      contribution: "I collected school information, including through web scraping, and organized it into datasets and supporting files. I analyzed the information to compare potential targets and identify schools better suited to approach.",
      scope: ["Web scraping", "Dataset organization", "School analysis"],
    },
    ar: {
      label: "جمع البيانات وتحليلها", title: "البحث عن المدارس في الرياض",
      context: "احتاجت IEI إلى معلومات عن المدارس لتحديد الجهات المناسبة لحلولها التعليمية وترتيب أولويات التواصل معها.",
      contribution: "جمعت معلومات عن المدارس، بما في ذلك استخدام استخراج البيانات من الويب، ونظّمتها في مجموعات بيانات وملفات مساندة. وحلّلت المعلومات لمقارنة الجهات المحتملة وتحديد المدارس الأنسب للتواصل.",
      scope: ["استخراج البيانات من الويب", "تنظيم مجموعات البيانات", "تحليل معلومات المدارس"],
    },
  },
  {
    id: "website", icon: "web", mediaStoryId: "website", walkthrough: true,
    image: "/assets/experience/iei/dossier/website-preview.jpg", imagePosition: "50% 0%",
    en: {
      label: "Web Development", title: "Company website development and management",
      imageAlt: "A frame from the recorded walkthrough of the IEI company website I developed",
      imageCaption: "From my recorded walkthrough of the original website.",
      context: "The company website presented IEI’s identity, educational products, programs, and activities.",
      contribution: "I developed and managed the website and handled content updates. A substantial part of the work involved gathering company, product, and event information, communicating with overseas colleagues and third parties, and following up on the details needed for the site.",
      note: "The recording documents my original work. The current public domain may not represent the version I developed.",
    },
    ar: {
      label: "تطوير الويب", title: "تطوير موقع الشركة وإدارته",
      imageAlt: "لقطة من الجولة المسجلة في موقع IEI الذي طوّرته",
      imageCaption: "لقطة من جولتي المسجلة في الموقع الأصلي.",
      context: "عرض موقع الشركة هوية IEI ومنتجاتها وبرامجها التعليمية وأنشطتها.",
      contribution: "طوّرت الموقع وأدرته وتابعت تحديث محتواه. وشمل جزء مهم من العمل جمع معلومات الشركة والمنتجات والفعاليات، والتواصل مع الزملاء خارج المملكة والجهات الخارجية، ومتابعة التفاصيل اللازمة للموقع.",
      note: "توثّق الجولة المسجلة عملي الأصلي، وقد لا يمثّل النطاق الحالي للشركة النسخة التي طوّرتها.",
    },
  },
  {
    id: "documents", icon: "files", presentation: "editorial",
    en: {
      label: "Document Organization", title: "Shared files, documents, and working data",
      context: "Company documents and working information supported the office’s technical work and coordination.",
      contribution: "I managed shared Drive files, company documents, and working data as part of the local technical and coordination responsibilities.",
      scope: ["Shared Drive", "Company documents", "Working data"],
    },
    ar: {
      label: "تنظيم الملفات", title: "الملفات المشتركة والمستندات وبيانات العمل",
      context: "دعمت مستندات الشركة ومعلومات العمل الأنشطة التقنية والتنسيق داخل المكتب.",
      contribution: "أدرت ملفات Drive المشتركة ومستندات الشركة وبيانات العمل ضمن مسؤولياتي التقنية والتنسيقية في المكتب المحلي.",
      scope: ["ملفات Drive المشتركة", "مستندات الشركة", "بيانات العمل"],
    },
  },
];

const copy = {
  en: {
    areas: "My work at IEI", choose: "Explore an area", context: "Context", contribution: "My contribution",
    summary: "At IEI, I served as the IT Specialist for the Riyadh office, coordinating with overseas teams and contributing across educational platforms, VR, school delivery, data research, the company website, and daily technical work.",
    video: "Watch video", walkthrough: "Watch walkthrough", gallery: "Gallery", clips: "Extra clips", visit: "Visit platform",
    orbit: "Selected work, in orbit", orbitDescription: "Explore the original videos and supporting media.",
    close: "Close", original: "Open full image", platform: "Programming, app development, and AI learning",
    vr: "Custom educational labs", headset: "Meta Quest 3S", subjects: "Chemistry, mathematics, biology, and space",
    collect: "Collect", organize: "Organize", compare: "Compare", research: "School information and outreach research",
    source: "Source", selectImage: "Select an image to enlarge", viewImage: "View image", previousImage: "Previous image", nextImage: "Next image",
    pauseSlides: "Pause slideshow", playSlides: "Play slideshow", carousel: "Image slideshow", imageUnavailable: "Image unavailable",
    backToGallery: "Back to gallery", fullscreen: "Fullscreen",
  },
  ar: {
    areas: "عملي في IEI", choose: "استكشف مجالًا", context: "نبذة", contribution: "مساهمتي",
    summary: "عملت أخصائي تقنية المعلومات في مكتب IEI بالرياض، ونسّقت مع فرق خارج المملكة، وساهمت في المنصات التعليمية والواقع الافتراضي والأنشطة المدرسية والبحث عن بيانات المدارس وموقع الشركة والعمل التقني اليومي.",
    video: "مشاهدة الفيديو", walkthrough: "مشاهدة الجولة", gallery: "المعرض", clips: "مقاطع إضافية", visit: "زيارة المنصة",
    orbit: "أعمال مختارة في المدار", orbitDescription: "استكشف مقاطع الفيديو الأصلية والوسائط المساندة.",
    close: "إغلاق", original: "فتح الصورة كاملة", platform: "البرمجة وتطوير التطبيقات وتعلّم الذكاء الاصطناعي",
    vr: "مختبرات تعليمية مخصصة", headset: "Meta Quest 3S", subjects: "الكيمياء والرياضيات والأحياء والفضاء",
    collect: "جمع", organize: "تنظيم", compare: "مقارنة", research: "معلومات المدارس والبحث لتحديد الجهات المناسبة",
    source: "المصدر", selectImage: "اختر صورة لعرضها بحجم أكبر", viewImage: "عرض الصورة", previousImage: "الصورة السابقة", nextImage: "الصورة التالية",
    pauseSlides: "إيقاف العرض التلقائي", playSlides: "تشغيل العرض التلقائي", carousel: "عرض شرائح الصور", imageUnavailable: "الصورة غير متاحة",
    backToGallery: "العودة إلى المعرض", fullscreen: "ملء الشاشة",
  },
};

export const getExperienceDossierCopyV3 = (locale) => copy[locale === "ar" ? "ar" : "en"];

// Display order is separate from the preserved resume-order content above.
const experienceAreaOrderV4 = ["expo", "school", "supervision", "platform", "vr", "support", "data", "website", "documents"];

export const getExperienceAreasV3 = (locale) => experienceAreaOrderV4
  .map((id) => experienceAreasV3.find((area) => area.id === id))
  .map(({ en, ar, ...area }) => ({
  ...area, ...(locale === "ar" ? ar : en), images: getExperienceImagesV5(area.imageSet, locale),
}));

export const getExperienceActionsV3 = (area, story) => {
  const actions = [];
  if (story?.mainVideo?.src) actions.push({ type: "video", label: area.walkthrough ? "walkthrough" : "video" });
  if (story?.extraMedia?.some((item) => item.type === "image" && item.src)) actions.push({ type: "gallery", label: "gallery" });
  if (story?.extraMedia?.some((item) => item.type === "video" && item.src)) actions.push({ type: "clips", label: "clips" });
  if (area.website) actions.push({ type: "website", label: "visit", href: area.website });
  return actions;
};

// Adapt the original expo/school photos for the shared grid-first gallery.
// Keep all original media records and labels intact for the orbit and clips.
export const getExperienceGalleryImagesV4 = (story) => (story?.extraMedia || [])
  .filter((item) => item.type === "image" && item.src)
  .map((item) => ({ id: item.src, src: item.src, title: item.label, alt: item.alt || item.label }));

// Reuse the exact legacy media records while keeping the new written overview
// and the orbit's story text consistent. Never mutate the preserved records.
export const getExperienceMediaStoriesV3 = (stories, areas) => stories.map((story) => {
  const area = areas.find((item) => item.mediaStoryId === story.id);
  return area ? { ...story, title: area.title, introduction: area.context, contribution: area.contribution } : story;
});
