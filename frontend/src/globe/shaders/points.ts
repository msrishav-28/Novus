/**
 * Point-sprite shaders: stars.
 * Sizes are in CSS pixels × uPx (device pixel ratio), so marks keep their weight on every screen.
 */
import { glsl, OUTPUT } from './chunks'

// ───────────────────────────── stars ─────────────────────────────

export const starsVertex = glsl`
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aTint;
  uniform float uPx;
  uniform float uReveal;
  varying float vAlpha;
  varying vec3 vTint;
  varying float vSize;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vSize = aSize * uPx;
    // Never let a star drop under one device pixel: dim it instead.
    float s = max(vSize, 1.0);
    vAlpha = aAlpha * uReveal * min(1.0, vSize * vSize);
    vSize = s;
    vTint = aTint;
    gl_PointSize = s + 1.0;   // +1 px for the anti-aliased edge
  }
`

export const starsFragment = glsl`
  varying float vAlpha;
  varying vec3 vTint;
  varying float vSize;
  void main() {
    float r = length(gl_PointCoord - 0.5) * (vSize + 1.0);
    float a = vAlpha * (1.0 - smoothstep(vSize * 0.5 - 0.5, vSize * 0.5 + 0.5, r));
    if (a < 0.003) discard;
    gl_FragColor = vec4(vTint, a);
    ${OUTPUT}
  }
`
