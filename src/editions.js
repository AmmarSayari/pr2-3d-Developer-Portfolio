export const portfolioDomain = "amar9dev.com";
export const editions = [
  { id: "base", name: "Base" },
  { id: "atlas", name: "Orbital Atlas" },
  { id: "horizon", name: "Event Horizon" },
  { id: "arcade", name: "Arcade Crossing" },
];

// Preview links must stay on the tested deployment, not a different build.
export function editionUrl(id, hostname) {
  if (hostname === portfolioDomain || hostname.endsWith("." + portfolioDomain)) {
    return `https://${id}.${portfolioDomain}/`;
  }
  return `/editions/${id}/index.html`;
}
