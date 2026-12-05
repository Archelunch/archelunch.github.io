/**
 * Works that run live. A framed one plays inside the viewer, but only after a click on its
 * "Run it live" facade: nothing from the third party loads before that. The rest run at home,
 * and the facade is a link there.
 *
 * Framing was checked from the response headers on 2026-12-05 (X-Frame-Options, CSP
 * frame-ancestors):
 *   youtube-nocookie.com/embed   200, neither header: framed
 *   shadertoy.com/embed          neither header (served behind a Cloudflare check): framed
 *   openprocessing.org/…/embed   X-Frame-Options: SAMEORIGIN: refuses framing, so link only
 * twigl.app and timeboat.io are link only by choice.
 */
export interface Live {
  /** the embed, when the work plays in the viewer; without it the facade links to `href` */
  embed?: string;
  /** where it loads from, or where it opens, said under the facade */
  host: string;
  /** the work's own page, for link only */
  href?: string;
}

const shadertoy = (id: string): Live => ({
  embed: `https://www.shadertoy.com/embed/${id}?gui=true&paused=false&muted=true`,
  host: 'shadertoy.com',
});
const youtube = (id: string): Live => ({
  embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
  host: 'youtube-nocookie.com',
});
const away = (href: string, host: string): Live => ({ href, host });

export const LIVE: Record<string, Live> = {
  'void-within-me': shadertoy('WfjXDV'),
  'field-of-flowers': shadertoy('4XcfW8'),
  'flower-3d': shadertoy('X3cBDH'),
  'd3cadanc3-1n-th3-ni1ght': youtube('-6QRtZz4bWw'),
  'image-weaving': away('https://openprocessing.org/sketch/2312010', 'openprocessing.org'),
  'smooth-weaving': away('https://openprocessing.org/sketch/2312018', 'openprocessing.org'),
  serenity: away('https://openprocessing.org/sketch/2678205', 'openprocessing.org'),
  'glitchy-forest': away('https://twigl.app/?ol=true&ss=-NwMnQuPF83uyq-oDM-q', 'twigl.app'),
  timeboat: away('https://timeboat.io', 'timeboat.io'),
};
