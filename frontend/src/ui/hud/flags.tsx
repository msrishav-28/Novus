/**
 * The flags beside the languages in the language menu (LanguageSwitcher.tsx): one small mark per language, so a
 * reader finds theirs by sight before reading twenty names (owner, 2026-11-29: "the English language would have the UK
 * flag").
 *
 * Why they are drawn here: flag emoji do not exist on Windows (Chrome prints the two letters, GB, HU), and DESIGN §1
 * rules out emoji and icon libraries, so each flag is a few shapes drawn for this menu on an 18 × 12 grid. At that size
 * a coat of arms is two pixels: Spain's arms and Saudi Arabia's script are a mark in the right place and
 * colour, not a drawing of them, and the Union Jack's red saltire is not counterchanged. These are the one place in the
 * product with colours that are not its tokens (DESIGN §2): a flag's colours are the flag, so they are written here as
 * data and nowhere else.
 *
 * Which flag stands for a language is a convention, not a claim about who speaks it: the country the language is
 * named after or the one its copy is written for (Brazil for the pt-BR copy, the UK for English as the owner asked),
 * Saudi Arabia for Arabic as language menus usually do, China for Simplified and Taiwan for
 * Traditional Chinese. They are decoration: the language's own name is the label, and the mark is hidden from screen
 * readers.
 */
import type { ReactNode } from 'react'
import type { Locale } from '@shared/i18n/locales'

/** Three equal bands across (top to bottom) or down (left to right). */
const bands = (a: string, b: string, c: string, down = false): ReactNode =>
  down ? (
    <>
      <rect width="6" height="12" fill={a} />
      <rect x="6" width="6" height="12" fill={b} />
      <rect x="12" width="6" height="12" fill={c} />
    </>
  ) : (
    <>
      <rect width="18" height="4" fill={a} />
      <rect y="4" width="18" height="4" fill={b} />
      <rect y="8" width="18" height="4" fill={c} />
    </>
  )

/** Two equal bands across. */
const halves = (a: string, b: string): ReactNode => (
  <>
    <rect width="18" height="6" fill={a} />
    <rect y="6" width="18" height="6" fill={b} />
  </>
)

/** One of Korea's four trigrams: three bars, turned to face the centre. */
const trigram = (x: number, y: number, turn: number): ReactNode => (
  <g transform={`rotate(${turn} ${x} ${y})`} stroke="#000" strokeWidth="0.55">
    <path d={`M${x - 1.5} ${y - 0.9}h3M${x - 1.5} ${y}h3M${x - 1.5} ${y + 0.9}h3`} />
  </g>
)

const WHITE = '#fff'

const FLAGS: Record<Locale, ReactNode> = {
  // The Union Jack: the white and red saltires, then the white and red cross over them.
  en: (
    <>
      <rect width="18" height="12" fill="#012169" />
      <path d="M0 0l18 12M18 0L0 12" stroke={WHITE} strokeWidth="2.4" />
      <path d="M0 0l18 12M18 0L0 12" stroke="#c8102e" strokeWidth="0.9" />
      <path d="M9 0v12M0 6h18" stroke={WHITE} strokeWidth="4" />
      <path d="M9 0v12M0 6h18" stroke="#c8102e" strokeWidth="2.4" />
    </>
  ),
  hu: bands('#ce2939', WHITE, '#477050'),
  de: bands('#000', '#d00', '#ffce00'),
  fr: bands('#0055a4', WHITE, '#ef4135', true),
  ru: bands(WHITE, '#0039a6', '#d52b1e'),
  nl: bands('#ae1c28', WHITE, '#21468b'),
  // Red, a yellow band twice as deep, red; the arms are a mark where they stand.
  es: (
    <>
      <rect width="18" height="12" fill="#aa151b" />
      <rect y="3" width="18" height="6" fill="#f1bf00" />
      <rect x="4" y="4.6" width="2" height="2.8" rx="0.6" fill="#aa151b" />
    </>
  ),
  pl: halves(WHITE, '#dc143c'),
  // Brazil, for the Brazilian Portuguese the copy is written in.
  'pt-BR': (
    <>
      <rect width="18" height="12" fill="#009c3b" />
      <path d="M9 1.4l7.2 4.6L9 10.6 1.8 6z" fill="#ffdf00" />
      <circle cx="9" cy="6" r="2.6" fill="#002776" />
      <path d="M6.5 5.4q2.6-.7 5 1" stroke={WHITE} strokeWidth="0.5" fill="none" />
    </>
  ),
  tr: (
    <>
      <rect width="18" height="12" fill="#e30a17" />
      <circle cx="6.6" cy="6" r="3" fill={WHITE} />
      <circle cx="7.4" cy="6" r="2.4" fill="#e30a17" />
      <path d="M11.39 5.61l-.74.54.28.86-.73-.53-.73.53.28-.86-.74-.54h.91l.28-.86.28.86z" fill={WHITE} />
    </>
  ),
  it: bands('#009246', WHITE, '#ce2b37', true),
  'zh-Hans': (
    <>
      <rect width="18" height="12" fill="#de2910" />
      <path d="M3.2 1.2l.43 1.31h1.38l-1.12.81.43 1.32-1.12-.81-1.12.81.43-1.32-1.12-.81h1.38z" fill="#ffde00" />
      <g fill="#ffde00">
        <circle cx="6.2" cy="1.3" r="0.55" />
        <circle cx="7.5" cy="2.5" r="0.55" />
        <circle cx="7.5" cy="4.2" r="0.55" />
        <circle cx="6.2" cy="5.4" r="0.55" />
      </g>
    </>
  ),
  // Taiwan's: the white sun of twelve rays in a blue canton on red.
  'zh-Hant': (
    <>
      <rect width="18" height="12" fill="#fe0000" />
      <rect width="9" height="6" fill="#000095" />
      <path
        d="M4.5.65l.39.9.79-.59-.12.98.98-.11-.59.78.9.39-.9.39.59.78-.98-.11.12.98-.79-.59-.39.9-.39-.9-.78.59.11-.98-.98.11.59-.78-.9-.39.9-.39-.59-.79.98.12-.12-.98.79.59z"
        fill={WHITE}
      />
      <circle cx="4.5" cy="3" r="1.25" fill={WHITE} stroke="#000095" strokeWidth="0.3" />
    </>
  ),
  uk: halves('#0057b7', '#ffd700'),
  vi: (
    <>
      <rect width="18" height="12" fill="#da251d" />
      <path d="M9 2.9l.74 2.28h2.4L10.2 6.59l.74 2.28L9 7.46 7.06 8.87l.74-2.28-1.94-1.41h2.4z" fill="#ff0" />
    </>
  ),
  // Thailand's five bands: the blue one in the middle as tall as two of the others.
  th: (
    <>
      <rect width="18" height="12" fill="#a51931" />
      <rect y="2" width="18" height="8" fill={WHITE} />
      <rect y="4" width="18" height="4" fill="#2d2a4a" />
    </>
  ),
  // Saudi Arabia's: the line of script as a mark, the sword under it.
  ar: (
    <>
      <rect width="18" height="12" fill="#006c35" />
      <path d="M5 5.6q1-2.2 2-.6t2-.4 2 .2 2-1.2" stroke={WHITE} strokeWidth="0.8" fill="none" />
      <path d="M5 8.1h7.4M12.4 7.4v1.4" stroke={WHITE} strokeWidth="0.6" />
    </>
  ),
  ja: (
    <>
      <rect width="18" height="12" fill={WHITE} />
      <circle cx="9" cy="6" r="3.6" fill="#bc002d" />
    </>
  ),
  // The taegeuk (red over blue, the two halves hooked into each other) and the four trigrams.
  ko: (
    <>
      <rect width="18" height="12" fill={WHITE} />
      <g transform="rotate(33.7 9 6)">
        <path d="M6.2 6a2.8 2.8 0 015.6 0z" fill="#cd2e3a" />
        <path d="M6.2 6a2.8 2.8 0 005.6 0z" fill="#0047a0" />
        <circle cx="7.6" cy="6" r="1.4" fill="#cd2e3a" />
        <circle cx="10.4" cy="6" r="1.4" fill="#0047a0" />
      </g>
      {trigram(3.6, 2.4, 33.7)}
      {trigram(14.4, 9.6, 33.7)}
      {trigram(14.4, 2.4, -33.7)}
      {trigram(3.6, 9.6, -33.7)}
    </>
  ),
  id: halves('#f00', WHITE),
}

/** A language's flag, 18 × 12, decoration only (the name beside it is the label). */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 18 12" width="18" height="12" aria-hidden="true" focusable="false">
      {FLAGS[locale]}
    </svg>
  )
}
