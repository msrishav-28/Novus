import { defineConfig, loadEnv, minifySync, type IndexHtmlTransformContext, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { LOCALE_INFO } from '../shared/i18n/locales.ts'
import { bootLocale, type BootData } from './src/i18n/boot.ts'
import { BOOT_TEXT } from './src/i18n/bootText.ts'
import { PLACE_PREFIX } from '../shared/seo/placePage.ts'
import { blockerNames } from '../scripts/blockerNames.ts'

function siteOrigin(env: Record<string, string>): string {
  const vercelProd = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : ''
  return (env.VITE_SITE_ORIGIN || vercelProd || 'https://www.novus.earth').replace(/\/+$/, '')
}

const PURE_UI_MODULES = /src[\\/]ui[\\/]system[\\/](Sheet|sheetMath)\.tsx?$/
const PURE_IMAGERY_MODULES = /src[\\/]imagery[\\/](image|pixels|pixelsClient|gibs|eumetsat|geoFrames|infrared|stac|cloud|pcCrop|radar|radarTone)\.ts$|shared[\\/]imagery[\\/](toneRender|utm|radar|infrared)\.ts$/
const PURE_LIB_MODULES = /src[\\/]lib[\\/]geo3\.ts$/

const I18N_CORE =
  /src[\\/]i18n[\\/](ns|accentFont|runtime|Rich|optionalChunks)\.tsx?$|shared[\\/]i18n[\\/](locales|parts|format|units)\.ts$|src[\\/]ui[\\/]system[\\/]format\.ts$|src[\\/]imagery[\\/]placeKey\.ts$|src[\\/]i18n[\\/]en[\\/]time\.ts$|src[\\/]ui[\\/]results[\\/]lib[\\/]time\.ts$|node_modules[\\/]zustand[\\/]esm[\\/](index|vanilla|react)\.mjs$/

const RESULTS_META = /src[\\/]ui[\\/]results[\\/]lib[\\/]meta\.ts$|src[\\/]i18n[\\/]en[\\/]verdicts\.ts$/
const CRITICAL_FONTS = /^(?:.*\/)?(instrument-sans-latin-standard-normal|martian-mono-latin-standard-normal|instrument-serif-latin-400-italic)-[\w-]+\.woff2$/

function overflightHtml(): Plugin {
  let origin = ''
  let base = '/'
  return {
    name: 'novus-html',
    generateBundle(_options, bundle) {
      const imports = new Map<string, string[]>()
      for (const o of Object.values(bundle)) if (o.type === 'chunk') imports.set(o.fileName, o.imports)
      const state = new Map<string, 'open' | 'done'>()
      const visit = (file: string, path: string[]) => {
        if (state.get(file) === 'done') return
        if (state.get(file) === 'open') this.error(`chunk import cycle: ${[...path.slice(path.indexOf(file)), file].join(' → ')}`)
        state.set(file, 'open')
        for (const next of imports.get(file) ?? []) visit(next, [...path, file])
        state.set(file, 'done')
      }
      for (const file of imports.keys()) visit(file, [])
      const app = Object.values(bundle).some((o) => o.type === 'chunk' && o.isEntry && /index/.test(o.name))
      if (app && ![...imports.keys()].some((f) => /(^|\/)cardMeasure-[\w-]+\.js$/.test(f)))
        this.error('no cardMeasure-*.js chunk: src/ui/share/measure.ts and src/lib/staleBuild.ts match that name')
    },
    configResolved(config) {
      origin = siteOrigin({ ...process.env, ...loadEnv(config.mode, config.root, '') } as Record<string, string>)
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        html = html.replaceAll('__SITE_ORIGIN__', origin).replaceAll('__APP_VERSION__', appVersion())
        if (!/(^|[\\/])index\.html$/.test(ctx.filename)) return html
        html = withLocaleBoot(html, ctx.bundle ? localePreloads(ctx.bundle, base) : undefined, ctx.bundle ? scriptFonts(ctx.bundle, base) : undefined)
        const bundle = ctx.bundle
        if (!bundle) return html
        const tags: { tag: string; attrs: Record<string, string | boolean>; injectTo: 'head' }[] = []
        for (const out of Object.values(bundle)) {
          if (out.type === 'asset' && CRITICAL_FONTS.test(out.fileName))
            tags.push({ tag: 'link', attrs: { rel: 'preload', href: base + out.fileName, as: 'font', type: 'font/woff2', crossorigin: true }, injectTo: 'head' })
        }
        const entry = Object.values(bundle).find((o) => o.type === 'chunk' && o.isEntry)
        const globe = Object.values(bundle).find(
          (o) => o.type === 'chunk' && o.isDynamicEntry && !!o.facadeModuleId && /[\\/]src[\\/]globe[\\/]index\.ts$/.test(o.facadeModuleId),
        )
        if (globe && globe.type === 'chunk') {
          const have = new Set(entry && entry.type === 'chunk' ? [entry.fileName, ...entry.imports] : [])
          for (const file of [...globe.imports, globe.fileName]) {
            if (have.has(file)) continue
            tags.push({ tag: 'link', attrs: { rel: 'modulepreload', href: base + file, crossorigin: true }, injectTo: 'head' })
          }
        }
        return { html, tags }
      },
    },
  }
}

type OutputBundle = NonNullable<IndexHtmlTransformContext['bundle']>

function localePreloads(bundle: OutputBundle, base: string): Record<string, string[]> {
  const entry = Object.values(bundle).find((o) => o.type === 'chunk' && o.isEntry)
  const have = new Set(entry && entry.type === 'chunk' ? [entry.fileName, ...entry.imports] : [])
  const out: Record<string, string[]> = {}
  for (const o of Object.values(bundle)) {
    if (o.type !== 'chunk' || !o.isDynamicEntry || !o.facadeModuleId) continue
    const m = /[\\/]src[\\/]i18n[\\/]([A-Za-z-]+)[\\/]index\.ts$/.exec(o.facadeModuleId)
    if (!m || !(m[1] in LOCALE_INFO)) continue
    out[m[1]] = [o.fileName, ...o.imports.filter((f) => !have.has(f))].map((f) => base + f)
  }
  return out
}

const LATIN_EXT = /^(?:.*\/)?(instrument-sans-latin-ext-standard-normal|martian-mono-latin-ext-standard-normal|instrument-serif-latin-ext-400-italic)-[\w-]+\.woff2$/
const SCRIPT_FONTS: Record<string, RegExp> = {
  cyrillic: /^(?:.*\/)?(noto-sans-cyrillic-wdth-normal|noto-serif-display-cyrillic-italic-320-62)-[\w-]+\.woff2$/,
  arabic: /^(?:.*\/)?noto-sans-arabic-wght400-700-wdth75-100-[\w-]+\.woff2$/,
  thai: /^(?:.*\/)?(noto-sans-thai-wght400-700-wdth75-100|noto-serif-thai-380-75)-[\w-]+\.woff2$/,
  pl: LATIN_EXT,
  tr: LATIN_EXT,
  hu: /^(?:.*\/)?(instrument-sans-latin-ext-standard-normal|martian-mono-latin-ext-standard-normal)-[\w-]+\.woff2$/,
  vi: /^(?:.*\/)?(noto-sans-latin-wdth-normal|noto-sans-vietnamese-wdth-normal|jetbrains-mono-(latin|vietnamese)-wght300-700|noto-serif-display-vietnamese-italic-320-62)-[\w-]+\.woff2$/,
}
function scriptFonts(bundle: OutputBundle, base: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const o of Object.values(bundle))
    for (const [script, re] of Object.entries(SCRIPT_FONTS)) if (o.type === 'asset' && re.test(o.fileName)) (out[script] ??= []).push(base + o.fileName)
  return out
}

function withLocaleBoot(html: string, preload: Record<string, string[]> | undefined, fonts: Record<string, string[]> | undefined): string {
  const data: BootData = {
    locales: Object.fromEntries(Object.values(LOCALE_INFO).map((l) => [l.code, [l.script, l.dir, l.listed ? 1 : 0]])),
    ...(preload ? { preload } : {}),
    ...(fonts ? { fonts } : {}),
  }
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')
  const min = (code: string) => minifySync('boot.js', code, {}).code.trim().replace(/;$/, '')
  const boot = `<script>${min(`(${bootLocale.toString()})(${json(data)})`)}</script>`
  const text = Object.fromEntries(Object.entries(BOOT_TEXT).filter(([k]) => k !== 'en'))
  const words =
    `<script>(function(t){var e=t[document.documentElement.lang];if(!e)return;var b=document.getElementById('boot-static');` +
    `if(b){b.setAttribute('aria-label',e.loading);var n=b.querySelector('.bs-note');if(n)n.textContent=e.slow}` +
    `if(location.pathname.indexOf(${json(`${PLACE_PREFIX}/`)})!==0)document.title=e.title})(${json(text)})</script>`
  const charset = /<meta charset="UTF-8" \/>\r?\n/
  if (!charset.test(html) || !html.includes('<!-- boot-text -->')) throw new Error('index.html: missing <meta charset> or <!-- boot-text -->')
  return html.replace(charset, (m) => `${m}    ${boot}\n`).replace('<!-- boot-text -->', words)
}

function appVersion(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || process.env.WORKERS_CI_COMMIT_SHA || ''
  const v = process.env.VITE_APP_VERSION || sha.slice(0, 7) || process.env.npm_package_version || 'dev'
  return /^[A-Za-z0-9._-]{1,24}$/.test(v) ? v : 'dev'
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), overflightHtml(), blockerNames()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
      '@backend': fileURLToPath(new URL('../backend', import.meta.url)),
    },
  },
  worker: { format: 'es', plugins: () => [blockerNames()] },
  build: {
    outDir: 'dist',
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: {
      treeshake: { moduleSideEffects: (id: string) => ([PURE_UI_MODULES, PURE_IMAGERY_MODULES, PURE_LIB_MODULES].some((re) => re.test(id)) ? false : undefined) },
      output: {
        codeSplitting: {
          groups: [
            { name: 'image', test: /src[\\/]imagery[\\/](image|pixels|pixelsClient|radarTone)\.ts$|shared[\\/]imagery[\\/]tone\.ts$/, includeDependenciesRecursively: false },
            { name: 'grid', test: /src[\\/]imagery[\\/](pcCrop|radar)\.ts$|shared[\\/]imagery[\\/](toneRender|utm|radar|infrared)\.ts$/, includeDependenciesRecursively: false },
            { name: 'i18n', test: I18N_CORE, includeDependenciesRecursively: false },
            { name: 'react', test: /node_modules[\\/]react[\\/]/, includeDependenciesRecursively: false },
            { name: 'meta', test: RESULTS_META, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
  server: { port: 5173 },
} as any)
