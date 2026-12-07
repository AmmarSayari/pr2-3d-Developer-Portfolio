import { experienceImageSetsV3 } from "./experienceImageSetsV3.js";

// V3's small reference set remains untouched for rollback. These new scenes
// communicate recalled learning content without claiming to be app captures.
const scene = (id, group, en, ar) => ({
  id, kind: "illustration",
  src: `/assets/experience/iei/dossier/${group}/scenes-v1/${id}.webp`,
  en: { ...en, caption: `${en.caption} AI generated illustration, not an original screenshot.` },
  ar: { ...ar, caption: `${ar.caption} تصور مولّد بالذكاء الاصطناعي، وليس لقطة أصلية.` },
});

export const experienceImageSetsV4 = {
  platform: [
    {
      id: "brand", kind: "reference", surface: "stackjunior",
      src: "/assets/experience/iei/dossier/platform/stackjunior-logo-v1.svg",
      sourceUrl: "https://stackjunior.com/ae/school", sourceName: "StackJunior",
      en: { title: "StackJunior", alt: "Official StackJunior logo and wordmark", caption: "The platform identity. The following learning scenes are illustrative." },
      ar: { title: "StackJunior", alt: "شعار منصة StackJunior الرسمي", caption: "هوية المنصة. مشاهد التعلّم التالية تصورات توضيحية." },
    },
    scene("stack-ml-animals-v1", "platform",
      { title: "Learning with animal pictures", alt: "Colourful cat, dog and bird picture cards teaching a model to recognise a new animal", caption: "Familiar images make machine learning approachable for children." },
      { title: "التعلّم بصور الحيوانات", alt: "بطاقات ملونة لقطط وكلاب وطيور لتعليم النموذج التعرّف على حيوان جديد", caption: "صور مألوفة لتقريب فكرة تعلّم الآلة للأطفال." }),
    scene("stack-block-coding-v1", "platform",
      { title: "Visual coding and conditions", alt: "Playful coding blocks show a rabbit moving or waiting according to an if condition", caption: "Simple blocks and conditional logic through a playful example." },
      { title: "البرمجة المرئية والشروط", alt: "كتل برمجية مرحة توضح حركة أرنب أو انتظاره وفق شرط بسيط", caption: "كتل بسيطة ومنطق الشروط من خلال مثال ممتع." }),
    scene("stack-oop-objects-v1", "platform",
      { title: "From a class to its objects", alt: "A robot blueprint creates three robot objects with shared design and different attributes", caption: "A visual analogy for object oriented programming." },
      { title: "من القالب إلى الكائنات", alt: "مخطط روبوت ينتج ثلاثة كائنات تشترك في التصميم وتختلف في خصائصها", caption: "تشبيه مرئي مبسّط للبرمجة كائنية التوجه." }),
    scene("stack-object-detection-v1", "platform",
      { title: "Recognising and locating objects", alt: "A child friendly playground with labelled detection boxes around a cat, dog and ball", caption: "Object detection shown with animals and familiar objects." },
      { title: "التعرّف على الأشياء وتحديد مواقعها", alt: "ملعب ملوّن مع مربعات كشف تحيط بقطة وكلب وكرة", caption: "توضيح كشف الأجسام باستخدام الحيوانات والأشياء المألوفة." }),
    scene("stack-data-ai-v1", "platform",
      { title: "Data patterns and layered learning", alt: "Groups of picture cards pass through connected model layers to recognise a new bird", caption: "A simple visual introduction to data patterns and deep learning." },
      { title: "أنماط البيانات والتعلّم العميق", alt: "مجموعات بطاقات مصورة تمر عبر طبقات نموذج مترابطة للتعرّف على طائر جديد", caption: "مدخل مرئي مبسّط إلى أنماط البيانات والتعلّم العميق." }),
    experienceImageSetsV3.platform.find((image) => image.id === "children"),
  ],
  vr: [
    experienceImageSetsV3.vr.find((image) => image.id === "headset"),
    scene("vr-chemistry-lab-v1", "vr",
      { title: "Inside a virtual chemistry lab", alt: "First person view inside a surrounding virtual chemistry laboratory with interactive glassware", caption: "An immersive laboratory environment inspired by the experience I described." },
      { title: "داخل مختبر كيميائي افتراضي", alt: "منظور الشخص الأول داخل مختبر كيميائي افتراضي محيط مع أدوات زجاجية تفاعلية", caption: "بيئة مختبر غامرة مستوحاة من التجربة التي وصفتها." }),
    scene("vr-chemistry-experiment-v1", "vr",
      { title: "Experiment and observe", alt: "Virtual hands use a dropper and beaker to explore a colourful reaction in a chemistry lab", caption: "Simple experiments and visible reactions within the virtual lab." },
      { title: "التجربة وملاحظة التفاعل", alt: "يدان افتراضيتان تستخدمان قطارة وكأسًا لاستكشاف تفاعل ملوّن في المختبر", caption: "تجارب بسيطة وتفاعلات يمكن ملاحظتها داخل المختبر الافتراضي." }),
    scene("vr-cell-world-v1", "vr",
      { title: "A journey inside a cell", alt: "An immersive microscopic cell world with a nucleus, mitochondria and surrounding membranes", caption: "Moving through an enlarged cellular world to explore biology." },
      { title: "رحلة داخل الخلية", alt: "عالم خلوي مجهري غامر يضم نواة وميتوكوندريا وأغشية محيطة", caption: "التنقّل داخل عالم خلوي مكبّر لاستكشاف الأحياء." }),
    scene("vr-bacteria-world-v1", "vr",
      { title: "Exploring the microscopic world", alt: "Surrounding rod shaped bacteria, round bacterial clusters and cell membranes in a microscopic environment", caption: "Cells and bacteria become a surrounding world to explore." },
      { title: "استكشاف العالم المجهري", alt: "بكتيريا عصوية وتجمعات بكتيرية كروية وأغشية خلوية في بيئة مجهرية محيطة", caption: "الخلايا والبكتيريا تتحول إلى عالم يحيط بالمتعلّم ويستكشفه." }),
    experienceImageSetsV3.vr.find((image) => image.id === "in-use"),
  ],
};

export const getExperienceImagesV4 = (id, locale) => (experienceImageSetsV4[id] || []).map(({ en, ar, ...image }) => ({
  ...image, ...(locale === "ar" ? ar : en),
}));
