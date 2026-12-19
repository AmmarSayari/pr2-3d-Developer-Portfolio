// Locked to the viewer at astronomical distance. Neither pointer travel nor
// hovering the interface changes the phase, even at the end of the texture.
export function earthPose(globe, camera, elapsed, reduced) {
  const t = reduced ? 0 : elapsed;
  globe.position.copy(camera.position);
  globe.position.x += 1;
  globe.position.y += -48.15 + .22 * Math.sin(t * .052);
  globe.position.z -= 46;
  globe.rotation.set(1.11, 1.6 + t * .006, .19, "ZXY");
  return (t / 156) % 1;
}
