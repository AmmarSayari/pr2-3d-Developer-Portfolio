import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { ieiExperienceStoriesV2 } from "../src/components/experience-v2/experienceContentV2.js";
import { experienceAreasV3, getExperienceAreasV3, getExperienceActionsV3, getExperienceDossierCopyV3, getExperienceGalleryImagesV4, getExperienceMediaStoriesV3 } from "../src/components/experience-v3/experienceDossierContentV3.js";
import { getExperienceImagesV3 } from "../src/components/experience-v3/experienceImageSetsV3.js";
import { getExperienceImagesV4 } from "../src/components/experience-v3/experienceImageSetsV4.js";
import { getExperienceImagesV5 } from "../src/components/experience-v3/experienceImageSetsV5.js";

const resumeOrder = ["supervision", "platform", "expo", "school", "vr", "support", "data", "website", "documents"];
const expectedOrder = ["expo", "school", "supervision", "platform", "vr", "support", "data", "website", "documents"];

test("Expo and school media actions sit directly under their inline player", async () => {
  const section = await readFile(new URL("../src/components/experience-v3/ExperienceDossierV3.jsx", import.meta.url), "utf8");
  assert.match(section, /className="experience-dossier-v3__featured-media">\s*<ExperienceInlineVideoV4[^>]+\/>\s*\{actionButtons\}/);
  assert.ok(section.includes("{!hasInlineVideo && actionButtons}"));
});

test("Expo and school reuse the shared grid gallery without mutating original photos or clips", async () => {
  const original = structuredClone(ieiExperienceStoriesV2);
  for (const id of ["expo", "stack-junior"]) {
    const story = ieiExperienceStoriesV2.find((item) => item.id === id);
    const images = getExperienceGalleryImagesV4(story);
    assert.equal(images.length, 2);
    assert.deepEqual(images.map((image) => image.src), story.extraMedia.filter((item) => item.type === "image").map((item) => item.src));
    assert.ok(images.every((image) => image.id && image.title && image.alt));
  }
  assert.deepEqual(ieiExperienceStoriesV2, original);
  assert.deepEqual(getExperienceGalleryImagesV4(), []);
  assert.deepEqual(getExperienceGalleryImagesV4({ extraMedia: [{type: "image", src: ""}, {type: "video", src: "clip.mp4"}] }), []);
  const section = await readFile(new URL("../src/components/experience-v3/ExperienceDossierV3.jsx", import.meta.url), "utf8");
  assert.ok(section.includes('<ExperienceImageGalleryV4 images={getExperienceGalleryImagesV4(story)}'));
  assert.ok(section.includes('media !== "gallery" && story && <ExperienceMediaDialogV3'));
});

test("Expo, school, and website use their original main videos inline", async () => {
  const areas = getExperienceAreasV3("en").filter((area) => ieiExperienceStoriesV2.some((story) => story.id === area.mediaStoryId && story.mainVideo?.src));
  assert.deepEqual(areas.map((area) => area.id), ["expo", "school", "website"]);
  const section = await readFile(new URL("../src/components/experience-v3/ExperienceDossierV3.jsx", import.meta.url), "utf8");
  assert.ok(section.includes("Preserved photo-banner presentation:"));
  assert.ok(section.includes("<ExperienceInlineVideoV4 key={area.id} video={story.mainVideo}"));
  assert.ok(section.includes('!hasInlineVideo || action.type !== "video"'));
});

test("Inline videos use native controls without a duplicate fullscreen button", async () => {
  const player = await readFile(new URL("../src/components/experience-v3/ExperienceInlineVideoV4.jsx", import.meta.url), "utf8");
  const activePlayer = player.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(activePlayer.includes('controls playsInline preload="metadata"'));
  assert.ok(!activePlayer.includes("<button") && !activePlayer.includes("onExpand"));
  assert.ok(player.includes("Disabled duplicate fullscreen control:"));
  assert.ok(activePlayer.includes("player?.pause()"));
  assert.ok(activePlayer.includes("if (suspended) videoRef.current?.pause()"));
  assert.ok(!activePlayer.includes("autoPlay"));
});

test("Gallery V4 opens as a clean grid and retains the captioned V3 for rollback", async () => {
  const readSource = (name) => readFile(new URL(`../src/components/experience-v3/${name}`, import.meta.url), "utf8");
  const gallery = await readSource("ExperienceImageGalleryV4.jsx");
  const original = await readSource("ExperienceImageGalleryV3.jsx");
  const slider = await readSource("ExperienceImageSliderV4.jsx");
  assert.equal(getExperienceDossierCopyV3("en").gallery, "Gallery");
  assert.ok(gallery.includes("useState(null)"));
  assert.ok(gallery.includes('className="experience-gallery-v4__grid"'));
  assert.ok(gallery.includes('className="experience-gallery-v4__viewer"'));
  assert.ok(!gallery.includes("<figcaption") && !gallery.includes("image.caption") && !gallery.includes("image.sourceUrl"));
  assert.ok(gallery.includes("selectedRef.current === null) onClose(); else showGrid()"));
  assert.ok(original.includes("<figcaption"));
  assert.ok(slider.includes('import ExperienceImageGalleryV4 from "./ExperienceImageGalleryV4"'));
});

test("V4 slider moves Gallery into controls without a pause button or visible footer copy", async () => {
  const readSource = (name) => readFile(new URL(`../src/components/experience-v3/${name}`, import.meta.url), "utf8");
  const oldSlider = await readSource("ExperienceImageSliderV3.jsx");
  const slider = await readSource("ExperienceImageSliderV4.jsx");
  const section = await readSource("ExperienceDossierV3.jsx");
  assert.ok(oldSlider.includes("setPaused"));
  assert.ok(oldSlider.includes("<figcaption>"));
  assert.ok(!slider.includes("setPaused") && !slider.includes("copy.pauseSlides"));
  assert.ok(!slider.includes("<figcaption>"));
  assert.ok(!slider.includes('className="experience-slider-v3__gallery"'));
  assert.ok(slider.indexOf('className="experience-slider-v4__gallery"') > slider.indexOf('className="experience-slider-v3__controls"'));
  assert.ok(slider.includes("hovered || focused || galleryOpen || reducedMotion"));
  assert.ok(section.includes('import ExperienceImageSliderV4 from "./ExperienceImageSliderV4"'));
});

test("StackJunior contribution includes content, syllabus planning, and direct technical-team meetings", () => {
  const english = getExperienceAreasV3("en").find((area) => area.id === "platform").contribution;
  for (const phrase of ["program content", "learning plans", "syllabuses", "direct meetings", "technical changes"]) assert.ok(english.includes(phrase));
  assert.ok(!english.includes("Maalem"));
  const arabic = getExperienceAreasV3("ar").find((area) => area.id === "platform").contribution;
  for (const phrase of ["محتوى البرنامج", "الخطط التعليمية", "المناهج", "اجتماعات مباشرة", "التغييرات التقنية"]) assert.ok(arabic.includes(phrase));
  assert.ok(!arabic.includes("مدرسة"));
});

test("Expo and school lead both language layouts while original resume-order records stay intact", async () => {
  assert.deepEqual(experienceAreasV3.map((area) => area.id), resumeOrder);
  for (const locale of ["en", "ar"]) {
    const areas = getExperienceAreasV3(locale);
    assert.deepEqual(areas.map((item) => item.id), expectedOrder);
    for (const area of areas) for (const field of ["label", "title", "context", "contribution"]) assert.ok(area[field]?.trim(), `${locale}:${area.id}:${field}`);
  }
  const section = await readFile(new URL("../src/components/experience-v3/ExperienceDossierV3.jsx", import.meta.url), "utf8");
  assert.ok(section.includes("useState(() => areas[0].id)"));
});

test("Text-only areas have no filler media actions", () => {
  for (const id of ["supervision", "support", "data", "documents"]) {
    assert.deepEqual(getExperienceActionsV3(experienceAreasV3.find((item) => item.id === id)), []);
  }
});

test("The four text-focused areas keep the bilingual Editorial Notes layout", () => {
  for (const locale of ["en", "ar"]) {
    const areas = getExperienceAreasV3(locale).filter((area) => area.presentation === "editorial");
    assert.deepEqual(areas.map((area) => area.id), ["supervision", "support", "data", "documents"]);
    for (const area of areas) {
      assert.equal(area.scope.length, 3);
      assert.ok(area.scope.every((item) => typeof item === "string" && item.trim()));
      assert.deepEqual(getExperienceActionsV3(area), []);
    }
  }
});

test("Actions match actual assets and do not create empty galleries or clips", () => {
  const find = (id) => {
    const area = experienceAreasV3.find((item) => item.id === id);
    return getExperienceActionsV3(area, ieiExperienceStoriesV2.find((story) => story.id === area.mediaStoryId));
  };
  assert.deepEqual(find("school").map((item) => item.type), ["video", "gallery", "clips"]);
  assert.deepEqual(find("expo").map((item) => item.type), ["video", "gallery", "clips"]);
  assert.deepEqual(find("website"), [{ type: "video", label: "walkthrough" }]);
  assert.deepEqual(find("platform"), [{ type: "website", label: "visit", href: "https://stackjunior.com/ae" }]);
  assert.deepEqual(getExperienceActionsV3({}, { mainVideo: {src: ""}, extraMedia: [{type: "image", src: ""}] }), []);
});

test("New orbit story text reuses all original media without mutation", () => {
  const snapshot = structuredClone(ieiExperienceStoriesV2);
  const result = getExperienceMediaStoriesV3(ieiExperienceStoriesV2, getExperienceAreasV3("en"));
  assert.deepEqual(ieiExperienceStoriesV2, snapshot);
  result.forEach((story, index) => {
    assert.strictEqual(story.mainVideo, ieiExperienceStoriesV2[index].mainVideo);
    assert.strictEqual(story.extraMedia, ieiExperienceStoriesV2[index].extraMedia);
    assert.equal(story.id, ieiExperienceStoriesV2[index].id);
  });
  assert.ok(!result.find((item) => item.id === "website").introduction.includes("unavailable"));
});

test("All new image and linked media files exist locally", async () => {
  for (const area of experienceAreasV3) if (area.image) await access(new URL(`../public${area.image}`, import.meta.url));
  for (const id of ["platform", "vr"]) for (const image of getExperienceImagesV4(id, "en")) await access(new URL(`../public${image.src}`, import.meta.url));
  for (const id of ["platform", "vr"]) for (const image of getExperienceImagesV5(id, "en")) await access(new URL(`../public${image.src}`, import.meta.url));
  for (const story of ieiExperienceStoriesV2) {
    await access(new URL(`../public${story.mainVideo.src}`, import.meta.url));
    for (const item of story.extraMedia) await access(new URL(`../public${item.src}`, import.meta.url));
  }
});

test("Only StackJunior and VR receive sourced, bilingual image sets", () => {
  for (const locale of ["en", "ar"]) {
    const areas = getExperienceAreasV3(locale);
    assert.deepEqual(areas.filter((area) => area.images.length).map((area) => area.id), ["platform", "vr"]);
    for (const area of areas.filter((item) => item.images.length)) {
      assert.equal(area.images.length, 9);
      assert.equal(new Set(area.images.map((image) => image.id)).size, area.images.length);
      for (const image of area.images) {
        assert.ok(image.title && image.alt && image.caption);
        assert.ok(image.src.startsWith("/assets/experience/iei/dossier/"));
        if (image.sourceUrl) assert.ok(image.sourceUrl.startsWith("https://"));
      }
    }
  }
  assert.deepEqual(getExperienceImagesV4("unknown", "en"), []);
  assert.match(getExperienceImagesV4("vr", "en")[1].caption, /not an original screenshot/);
  assert.match(getExperienceImagesV4("platform", "en").at(-1).caption, /not our school sessions/);
});

test("V5 has nine images per area, fourteen disclosed scenes, and preserved V4 collections", async () => {
  assert.equal(getExperienceImagesV4("platform", "en").length, 7);
  assert.equal(getExperienceImagesV4("vr", "en").length, 6);
  for (const locale of ["en", "ar"]) {
    for (const id of ["platform", "vr"]) {
      const images = getExperienceImagesV5(id, locale);
      assert.equal(images.length, 9);
      assert.equal(new Set(images.map((image) => image.id)).size, 9);
      const scenes = images.filter((image) => image.kind === "illustration");
      assert.equal(scenes.length, 7);
      for (const image of scenes) {
        assert.ok(image.src.includes("/scenes-v2/"));
        assert.match(image.caption, locale === "ar" ? /وليس لقطة أصلية/ : /not an original screenshot/);
      }
    }
  }
  const prompts = JSON.parse(await readFile(new URL("../docs/agent-log/experience-learning-images-v2-prompts.json", import.meta.url), "utf8"));
  assert.equal(prompts.length, 14);
  assert.equal(prompts.filter((item) => item.style === "2D lesson").length, 7);
  assert.equal(prompts.filter((item) => item.style === "VR simulation").length, 7);
  for (const item of prompts) await access(new URL(`../${item.output}`, import.meta.url));
});

test("Nine generated scenes are identified in both languages and preserve the original image set", async () => {
  assert.equal(getExperienceImagesV3("platform", "en").length, 3);
  assert.equal(getExperienceImagesV3("vr", "en").length, 3);
  for (const locale of ["en", "ar"]) {
    const scenes = ["platform", "vr"].flatMap((id) => getExperienceImagesV4(id, locale)).filter((image) => image.kind === "illustration");
    assert.equal(scenes.length, 9);
    for (const image of scenes) {
      assert.match(image.caption, locale === "ar" ? /وليس لقطة أصلية/ : /not an original screenshot/);
      assert.ok(!image.sourceUrl);
    }
  }
  const prompts = JSON.parse(await readFile(new URL("../docs/agent-log/experience-learning-images-v1-prompts.json", import.meta.url), "utf8"));
  assert.equal(prompts.length, 9);
  for (const item of prompts) {
    assert.ok(item.prompt && item.generator === "Built-in image_gen");
    await access(new URL(`../${item.output}`, import.meta.url));
  }
});

test("Copy has matching language keys and leaves the hypothetical dates out", () => {
  assert.deepEqual(Object.keys(getExperienceDossierCopyV3("en")), Object.keys(getExperienceDossierCopyV3("ar")));
  for (const area of experienceAreasV3) {
    for (const text of [...Object.values(area.en), ...Object.values(area.ar)].flat()) {
      assert.ok(!/2023|2026|36 months|3 years/i.test(text));
      assert.ok(!/[-–—]/.test(text.replaceAll("Maalem Al-Safwa", "")), text);
    }
  }
});

test("The V3 orbit preserves original motion constants and original section source", async () => {
  const original = await readFile(new URL("../src/components/experience-v2/ExperienceOrbitalLocalizedV1.jsx", import.meta.url), "utf8");
  const current = await readFile(new URL("../src/components/experience-v3/ExperienceOrbitShowcaseV3.jsx", import.meta.url), "utf8");
  const motionConfig = (source) => source.match(/const experienceOrbitPathsV2 = ([\s\S]*?);/)[1];
  assert.equal(motionConfig(original), motionConfig(current));
  assert.ok(original.includes("<motion.header"));
  assert.ok(!current.includes("<motion.header"));
  assert.ok(current.includes('node.matches(":hover")'));
});
