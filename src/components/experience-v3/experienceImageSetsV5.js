import { experienceImageSetsV4 } from "./experienceImageSetsV4.js";

// V4's dimensional artwork stays archived in its own module and asset folder.
// V5 uses flat learning activities and restrained VR simulation concepts.
const revised = (group, previousId, id, en = {}, ar = {}) => {
  const previous = experienceImageSetsV4[group].find((image) => image.id === previousId);
  return {
    ...previous, id, src: `/assets/experience/iei/dossier/${group}/scenes-v2/${id}.webp`,
    en: { ...previous.en, ...en }, ar: { ...previous.ar, ...ar },
  };
};

const added = (id, group, en, ar) => ({
  id, kind: "illustration", src: `/assets/experience/iei/dossier/${group}/scenes-v2/${id}.webp`,
  en: { ...en, caption: `${en.caption} AI generated illustration, not an original screenshot.` },
  ar: { ...ar, caption: `${ar.caption} تصور مولّد بالذكاء الاصطناعي، وليس لقطة أصلية.` },
});

export const experienceImageSetsV5 = {
  platform: [
    experienceImageSetsV4.platform[0],
    revised("platform", "stack-ml-animals-v1", "lesson-ml-animals-v2"),
    revised("platform", "stack-block-coding-v1", "lesson-conditions-v2"),
    revised("platform", "stack-oop-objects-v1", "lesson-oop-v2"),
    revised("platform", "stack-object-detection-v1", "lesson-object-detection-v2"),
    revised("platform", "stack-data-ai-v1", "lesson-deep-learning-v2",
      { title: "Learning visual features", alt: "A flat illustrated lesson follows a bird picture through patterns and model layers to recognition" },
      { title: "تعلّم الخصائص المرئية", alt: "درس مرئي ثنائي الأبعاد يتتبع صورة طائر عبر الأنماط وطبقات النموذج وصولًا إلى التعرّف عليه" }),
    added("lesson-loops-v2", "platform",
      { title: "Repeating simple instructions", alt: "A repeat block and turtle path illustrate repeating a move instruction", caption: "An example of learning repetition through visual coding." },
      { title: "تكرار التعليمات البسيطة", alt: "كتلة تكرار ومسار سلحفاة يوضّحان تكرار أمر الحركة", caption: "مثال لتعلّم التكرار باستخدام البرمجة المرئية." }),
    added("lesson-data-patterns-v2", "platform",
      { title: "Finding patterns in picture data", alt: "An illustrated activity collects and groups animal, fruit and shape picture cards", caption: "A simple visual exercise in collecting data and noticing patterns." },
      { title: "اكتشاف الأنماط في البيانات المصوّرة", alt: "نشاط مرئي لجمع بطاقات الحيوانات والفواكه والأشكال وتجميعها", caption: "تمرين مرئي مبسّط لجمع البيانات وملاحظة الأنماط." }),
    experienceImageSetsV4.platform.at(-1),
  ],
  vr: [
    experienceImageSetsV4.vr[0],
    revised("vr", "vr-chemistry-lab-v1", "vr-lab-real-v2"),
    revised("vr", "vr-chemistry-experiment-v1", "vr-reaction-real-v2"),
    revised("vr", "vr-cell-world-v1", "vr-cell-real-v2"),
    revised("vr", "vr-bacteria-world-v1", "vr-bacteria-real-v2"),
    added("vr-membrane-real-v2", "vr",
      { title: "Exploring cell structures", alt: "An interactive VR style view of a simplified cell membrane and a transport channel", caption: "A closer conceptual view of structures within the microscopic world." },
      { title: "استكشاف تراكيب الخلية", alt: "منظور تفاعلي بأسلوب الواقع الافتراضي لغشاء خلوي مبسّط وقناة نقل", caption: "تصوّر مقرّب لاستكشاف التراكيب في العالم المجهري." }),
    added("vr-math-real-v2", "vr",
      { title: "Mathematics in three dimensions", alt: "A virtual classroom with interactive geometric solids and a selected cube", caption: "A representative VR mathematics activity using spatial models." },
      { title: "الرياضيات في ثلاثة أبعاد", alt: "غرفة تعليمية افتراضية تضم مجسمات هندسية تفاعلية ومكعبًا محددًا للتفاعل", caption: "تصوّر لنشاط رياضي في الواقع الافتراضي باستخدام نماذج مكانية." }),
    added("vr-space-real-v2", "vr",
      { title: "Exploring space", alt: "A simple interactive virtual astronomy model with planets and an Earth and Moon pair", caption: "A representative space learning environment. The model is not to scale." },
      { title: "استكشاف الفضاء", alt: "نموذج فلكي افتراضي تفاعلي مبسّط يضم كواكب والأرض والقمر", caption: "تصوّر لبيئة تعلّم عن الفضاء، والنموذج غير مرسوم بمقياس حقيقي." }),
    experienceImageSetsV4.vr.at(-1),
  ],
};

export const getExperienceImagesV5 = (id, locale) => (experienceImageSetsV5[id] || []).map(({ en, ar, ...image }) => ({
  ...image, ...(locale === "ar" ? ar : en),
}));
