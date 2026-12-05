/**
 * Listings highlighted at build time in "two-colour printing": the Shiki that Astro already
 * bundles, with one theme of our own. Tokens come back as classes, never inline colours, so the
 * ink and the type of each part live in listing.css:
 *   kw   keywords (import from def class return for in…), numbers, True / False / None: rubric
 *   str  strings and docstrings: italic, in the code-only blue-black
 *   com  comments: EB Garamond italic in a muted ink, as Knuth set the commentary in WEB
 *   fn   function and class names, where defined and where called: Plex Mono 500
 *   (none) everything else: ink
 * A 'text' listing (a diagram, a formula) is not highlighted.
 */
import { createHighlighter, type HighlighterGeneric, type ThemeRegistration } from 'shiki';

export type Tok = 'kw' | 'str' | 'com' | 'fn';
export interface Token {
  /** the text, exactly as in the source */
  t: string;
  /** its part of speech; none is plain ink */
  k?: Tok;
}

/** each scope names its part by a CSS variable, which highlight() turns back into a class */
const part = (scope: string[], k: Tok | 'ink') => ({ scope, settings: { foreground: `var(--tk-${k})` } });

const THEME: ThemeRegistration = {
  name: 'two-colour-printing',
  type: 'light',
  fg: 'var(--tk-ink)',
  bg: 'transparent',
  settings: [
    part(['keyword', 'storage.type', 'storage.modifier', 'constant.numeric', 'constant.language'], 'kw'),
    // = -> + and the like stay in ink; and / or / not / is / in are words, so they are keywords
    part(['keyword.operator'], 'ink'),
    part(['keyword.operator.logical'], 'kw'),
    part(['string', 'storage.type.string', 'constant.character.escape', 'constant.character.format.placeholder'], 'str'),
    part(['comment', 'punctuation.definition.comment'], 'com'),
    part(['entity.name.function', 'entity.name.type.class', 'meta.function-call.generic', 'support.function.builtin'], 'fn'),
  ],
};

const LANGS = ['python'] as const;
let shiki: Promise<HighlighterGeneric<(typeof LANGS)[number], string>> | undefined;

/** The listing as lines of tokens. Plain lines for 'text'. */
export async function highlight(code: string, lang: string): Promise<Token[][]> {
  if (!(LANGS as readonly string[]).includes(lang)) return code.split('\n').map((t) => (t ? [{ t }] : []));
  shiki ??= createHighlighter({ themes: [THEME], langs: [...LANGS] });
  const h = await shiki;
  return h.codeToTokensBase(code, { lang: lang as (typeof LANGS)[number], theme: THEME.name! }).map((line) =>
    line.map((tok) => {
      const k = /^var\(--tk-(kw|str|com|fn)\)$/.exec(tok.color ?? '')?.[1] as Tok | undefined;
      return k ? { t: tok.content, k } : { t: tok.content };
    }),
  );
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** escaped, with a break opportunity after each . ( / , = (a <wbr>: it copies as nothing) */
const breakable = (s: string) => esc(s).replace(/([.(/,=])/g, '$1<wbr>');

/**
 * One block per line of code: <span class="l" style="--i:n">…</span>, where n is the line's
 * own indent, so a line that wraps hangs under its code (listing.css). Copying still gives
 * one line per line: the browser ends each block with a newline.
 */
export function linesHtml(lines: Token[][]): string {
  return lines
    .map((line) => {
      // neighbouring tokens of the same part share one span
      const runs: Token[] = [];
      for (const tok of line) {
        const last = runs[runs.length - 1];
        if (last && last.k === tok.k) last.t += tok.t;
        else runs.push({ ...tok });
      }
      const text = runs.map((r) => r.t).join('');
      const indent = text.length - text.trimStart().length;
      const inner = runs.map((r) => (r.k ? `<span class="tk-${r.k}">${breakable(r.t)}</span>` : breakable(r.t))).join('');
      return `<span class="l"${indent ? ` style="--i:${indent}"` : ''}>${inner}</span>`;
    })
    .join('');
}

/** how many lines a listing has */
export const lineCount = (code: string) => code.split('\n').length;
