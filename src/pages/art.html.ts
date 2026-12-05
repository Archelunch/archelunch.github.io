/** The old site's Art page (/art.html) now lives at /art/. */
export function GET() {
  const to = '/art/';
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved to /art/</title>` +
      `<link rel="canonical" href="https://pavlukhinlab.com${to}"><meta http-equiv="refresh" content="0; url=${to}">` +
      `</head><body><p>The art page has moved to <a href="${to}">pavlukhinlab.com/art/</a>.</p></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}
