/* Server-side time lock for Cloudflare Pages.
   Uses Cloudflare's clock, so changing a phone's date or reading the page
   source cannot open the surprise early. Ignored when opened from a file. */

// 16 January 2027, 12:00 AM Asia/Karachi (UTC+5) = 15 January 19:00 UTC.
// To change the year, edit it here AND in script.js (FIRST_YEAR).
const UNLOCK_AT = Date.UTC(2027, 0, 15, 19, 0, 0);

// Only these may be downloaded while locked. Music and everything else is NOT listed.
const PUBLIC = /^\/(style\.css|script\.js|fonts\/[\w-]+\.woff2)$/;
const PAGE = /^\/(index(\.html)?)?$/;
const TEMPLATE = /(<template id="siteTemplate">)[\s\S]*(<\/template>)/;

export default {
  async fetch(request, env) {
    if (Date.now() >= UNLOCK_AT) return env.ASSETS.fetch(request);

    const url = new URL(request.url);
    if (PUBLIC.test(url.pathname)) return env.ASSETS.fetch(request);
    if (!PAGE.test(url.pathname)) {
      return new Response('Locked until 16 January.', { status: 403, headers: { 'cache-control': 'no-store' } });
    }

    // Send the lock screen with the whole birthday website cut out.
    const asset = await env.ASSETS.fetch(new URL('/', url));
    const html = await asset.text();
    if (!TEMPLATE.test(html)) return new Response('Locked.', { status: 503 }); // never leak on error
    return new Response(request.method === 'HEAD' ? null : html.replace(TEMPLATE, '$1$2'), {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        date: new Date().toUTCString() // the countdown on screen follows this
      }
    });
  }
};
