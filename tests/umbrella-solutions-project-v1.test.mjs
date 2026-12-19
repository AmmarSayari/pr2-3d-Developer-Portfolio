import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import umbrellaProject, { umbrellaSolutionsArabicV1 } from "../src/components/projects-v2/umbrellaSolutionsProjectV1.js";
import { localizeProjectRecord } from "../src/i18n/localeUtilsV1.js";

test("Portfolio editions sit between Ballot and Umbrella without reordering existing projects", async () => {
  const source = await readFile(new URL("../src/i18n/localizedContentV1.js", import.meta.url), "utf8");
  const entries = source.match(/const projectEntries = ([\s\S]*?);/)[1];
  assert.deepEqual([...entries.matchAll(/\["([^"]+)",/g)].map((match) => match[1]), ["malafa", "sawlah", "ballot", "interfaces", "umbrella", "legacy", "ecommerce", "spare"]);
  assert.ok(source.includes("umbrella: umbrellaSolutionsArabicV1"));
});

test("Umbrella reuses the normal card and only publishes the verified live link and active stack", () => {
  assert.equal(umbrellaProject.layout, undefined);
  assert.equal(umbrellaProject.apps.length, 1);
  const app = umbrellaProject.apps[0];
  assert.equal(app.media_layout, undefined);
  assert.equal(app.live_preview_link, "https://umbrella-solutions.vercel.app/");
  assert.ok(!app.source_code_link);
  assert.deepEqual(app.technologies.map((item) => item.techName), ["Astro", "JavaScript", "GSAP", "CSS", "Leaflet", "Vercel"]);
  assert.equal(app.images.length, 6);
});

test("Arabic copy preserves the same screenshots, technologies and URL without mutating the source", () => {
  const original = structuredClone(umbrellaProject);
  const localized = localizeProjectRecord(umbrellaProject, umbrellaSolutionsArabicV1, "umbrella");
  assert.deepEqual(umbrellaProject, original);
  assert.equal(localized.localizationKey, "umbrella");
  assert.match(localized.description, /جدة/);
  assert.deepEqual(localized.apps[0].technologies, umbrellaProject.apps[0].technologies);
  assert.equal(localized.apps[0].live_preview_link, umbrellaProject.apps[0].live_preview_link);
  assert.equal(umbrellaSolutionsArabicV1.apps[0].images.length, 6);
  for (const [index, image] of localized.apps[0].images.entries()) {
    assert.equal(image.image, umbrellaProject.apps[0].images[index].image);
    assert.ok(image.alt && image.caption);
    assert.notEqual(image.alt, umbrellaProject.apps[0].images[index].alt);
  }
});

test("All six screenshot files are the unedited captures supplied in the handoff", async () => {
  const hashes = [
    "6ae31a004aafe0a7d4d0259d6e904478d38654d0e8bbebc235fc3cd489c2a8ae",
    "bba4a6130bc96f1c5505af4a2a96647e48bc68f09bc25b1779d17d67d4ed215d",
    "8aa8980d6efc0c384755a53142f2a7c80f676f1eedf08cdf6098bb3849ce5e75",
    "8c7ed0f6e478a24b0bc73ab1ae0439d729247a0e3a012955886a4e8ed6db0d50",
    "6bb458b931b5c176dc11acf9103773fe3845b0a495ab6d26b0ba2617292df230",
    "95ec61b648ac56a4b142e57097904c6baf30fd12cf690b492da3bb2f6b2ffac3",
  ];
  for (const [index, image] of umbrellaProject.apps[0].images.entries()) {
    const bytes = await readFile(new URL(`../public${image.image}`, import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hashes[index]);
  }
});
