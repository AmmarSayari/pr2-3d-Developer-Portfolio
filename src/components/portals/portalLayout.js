export const stops = ["projects","experience","education","contact"];
// Position and size as a fraction of the stage. Both the mesh and its
// accessible HTML hit area use the same measurements.
const wide = [
  [20.2,36.9,21.5,35.3], [40,19.3,21.65,54.8],
  [58.2,28.8,17.35,45.16], [76.6,30.8,16.8,42.8]
];
const handheld = [
  [5,32,44,27], [52,26,43,33], [5,61,43,31], [52,61,43,31]
];
export const placements = aspect => aspect <= 1.14 ? handheld : wide;
export const scenery = id => "/portals/"+id+".webp";
// Keep the public Blender export and its material contract in sync.
export const modelUrl = id => "/portals/"+id+".glb?rev=optics-3";
