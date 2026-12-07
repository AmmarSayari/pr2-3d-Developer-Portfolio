const stackSource = "https://stackjunior.com/ae/school";
const metaSource = "https://about.fb.com/news/2024/09/meta-quest-3s-our-most-affordable-mixed-reality-headset/";

// References illustrate the products and subjects only, not unrecorded IEI work.
export const experienceImageSetsV3 = {
  platform: [
    {
      id: "code", src: "/assets/experience/iei/dossier/platform/code-playground.webp", compact: true,
      sourceUrl: stackSource, sourceName: "StackJunior",
      en: { title: "Coding playground", alt: "StackJunior’s official illustration of a coding playground with a visual game grid", caption: "Official platform illustration of learning through code and play." },
      ar: { title: "مساحة تعلّم البرمجة", alt: "رسم توضيحي رسمي من StackJunior لمساحة برمجة مع شبكة لعبة مرئية", caption: "رسم رسمي من المنصة للتعلّم من خلال البرمجة واللعب." },
    },
    {
      id: "children", src: "/assets/experience/iei/dossier/platform/children-learning.webp",
      sourceUrl: stackSource, sourceName: "StackJunior",
      en: { title: "Learning together", alt: "Children learning at computers in StackJunior’s promotional school video", caption: "From StackJunior’s school video. Representative imagery, not our school sessions." },
      ar: { title: "التعلّم معًا", alt: "أطفال يتعلّمون باستخدام الحاسب في الفيديو التعريفي المدرسي من StackJunior", caption: "من فيديو StackJunior التعريفي للمدارس، وليست من جلساتنا المدرسية." },
    },
    {
      id: "facilitator", src: "/assets/experience/iei/dossier/platform/learning-support.webp", compact: true,
      sourceUrl: stackSource, sourceName: "StackJunior",
      en: { title: "Learning support", alt: "StackJunior’s official illustration of a learner chat with a facilitator", caption: "Official illustration of support within the learning experience." },
      ar: { title: "دعم التعلّم", alt: "رسم رسمي من StackJunior لمحادثة المتعلّم مع ميسّر التعلّم", caption: "رسم رسمي يوضّح الدعم ضمن تجربة التعلّم." },
    },
  ],
  vr: [
    {
      id: "headset", src: "/assets/experience/iei/dossier/vr/quest-3s.webp", compact: true,
      sourceUrl: metaSource, sourceName: "Meta",
      en: { title: "Meta Quest 3S", alt: "Official Meta Quest 3S headset product image", caption: "Product reference for the headset used in my work." },
      ar: { title: "Meta Quest 3S", alt: "صورة المنتج الرسمية لجهاز Meta Quest 3S", caption: "صورة مرجعية للجهاز الذي استخدمته في عملي." },
    },
    {
      id: "subjects", src: "/assets/experience/iei/dossier/vr/educational-subjects.svg",
      en: { title: "Educational subjects", alt: "Illustrated chemistry flask, mathematics symbols, DNA helix, and a planet", caption: "Chemistry, mathematics, biology, and space. An illustration, not a screenshot of our app." },
      ar: { title: "المجالات التعليمية", alt: "رسم لدورق كيميائي ورموز رياضية وحمض نووي وكوكب", caption: "الكيمياء والرياضيات والأحياء والفضاء. رسم توضيحي وليس لقطة من تطبيقنا." },
    },
    {
      id: "in-use", src: "/assets/experience/iei/dossier/vr/quest-3s-in-use.webp",
      sourceUrl: metaSource, sourceName: "Meta",
      en: { title: "Immersive interaction", alt: "Meta’s launch photograph of a person putting on a Quest 3S headset", caption: "Official Meta product photograph, not an IEI activity photo." },
      ar: { title: "التفاعل الغامر", alt: "صورة رسمية من Meta لشخص يرتدي جهاز Quest 3S", caption: "صورة رسمية من Meta للمنتج، وليست من أنشطة IEI." },
    },
  ],
};

export const getExperienceImagesV3 = (id, locale) => (experienceImageSetsV3[id] || []).map(({ en, ar, ...image }) => ({
  ...image, ...(locale === "ar" ? ar : en),
}));
