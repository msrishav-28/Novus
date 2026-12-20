/**
 * Shared material factories for every overlay the choreography reveals mid-motion: the place reticle, the swath
 * ribbon, screen-space hairlines, the satellite glyph, the acquisition sequence's spacecraft and light curtain, and
 * the reduced-motion fade. The real components AND the
 * boot-time shader warm-up (Scene.tsx <ShaderWarmup/>) build their materials here, so the programs compiled
 * under the boot curtain are exactly the ones used later (three caches programs by shader source + parameters),
 * and nothing links synchronously on frame 1 of the place or pass flight (PERF-02).
 */
import { Color, ShaderMaterial, Vector2 } from 'three'
import { palette } from '@/ui/system/palette'
import { hairlineFragment, hairlineVertex, reticleFragment, reticleVertex } from './shaders/overlay'

/** Linear-space colour from a palette hex (three converts sRGB hex → linear working space). */
export const lin = (hex: string) => new Color(hex)

type U<T> = { value: T }

/** Place reticle: a flat quad in the tangent plane, drawn after clouds with a polygon offset. */
export function createReticleMaterial(uPx: U<number>, ringPx: number, sizePx: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: reticleVertex,
    fragmentShader: reticleFragment,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uSizePx: { value: sizePx },
      uPx,
      uRing: { value: ringPx * 2 },
      uRingBase: { value: ringPx },
      uLock: { value: 0 },
      uFlash: { value: 0 },
      uPulse: { value: 0 },
      uColor: { value: lin(palette.signal).multiplyScalar(1.15) },
      uInk: { value: lin(palette.ink0) },
      uOpacity: { value: 0 },
    },
  })
}

/** Screen-space hairline (instanced quads, hairline.ts). */
export function createHairlineMaterial(opts: { color: Color; width?: number; opacity?: number; uPx: U<number>; depthTest?: boolean }): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: hairlineVertex,
    fragmentShader: hairlineFragment,
    transparent: true,
    depthWrite: false,
    depthTest: opts.depthTest ?? true,
    uniforms: {
      uResolution: { value: new Vector2(1, 1) },
      uWidth: { value: opts.width ?? 1 },
      uPx: opts.uPx,
      uColor: { value: opts.color },
      uOpacity: { value: opts.opacity ?? 1 },
    },
  })
}

const fadeVertex = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`
const fadeFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uAlpha;
  void main() { gl_FragColor = vec4(uColor, uAlpha);
  #include <colorspace_fragment>
  }`

/** Full-screen ink fade for reduced-motion camera cuts (CameraDirector). */
export function createFadeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: fadeVertex,
    fragmentShader: fadeFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uColor: { value: lin(palette.ink0) }, uAlpha: { value: 0 } },
  })
}
