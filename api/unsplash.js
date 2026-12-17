// Vercel serverless function
//   GET /api/unsplash  → photos published by @miketopus on Unsplash
//                        (used by "Through the lens" on about.html)
// The access key lives only in Vercel (Project → Settings → Environment
// Variables → UNSPLASH_ACCESS_KEY), never in the browser.
// Create it at https://unsplash.com/oauth/applications (the "Access Key").

const API = 'https://api.unsplash.com';
const USER = 'miketopus';
const PER_PAGE = 30;   // Unsplash max per request
const MAX_PAGES = 4;   // up to 120 photos, plenty to pick from

function photo(p) {
  const u = p.urls || {};
  return {
    id: p.id,
    // Unsplash asks to hotlink their URLs; `raw` accepts size params
    image: u.raw ? `${u.raw}&w=1200&q=80&fm=jpg&fit=max` : u.regular,
    thumb: u.small,
    color: p.color,                                   // placeholder color while it loads
    alt: p.alt_description || p.description || '',
    url: p.links && p.links.html,                     // page of the photo on Unsplash
    width: p.width,
    height: p.height,
  };
}

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  // Cached 1 h at Vercel's edge (stale while it refreshes): visitors never wait
  // on Unsplash and we stay far below its 50 requests/hour demo limit.
  if (cache) res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.end(JSON.stringify(body));
}

module.exports = async (req, res) => {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return send(res, 500, { error: 'UNSPLASH_ACCESS_KEY is not set' });

  try {
    const all = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const r = await fetch(`${API}/users/${USER}/photos?per_page=${PER_PAGE}&page=${page}&order_by=latest`, {
        headers: { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' },
      });
      if (!r.ok) throw new Error(`Unsplash responded ${r.status}`);
      const data = await r.json();
      all.push(...data.map(photo));
      if (data.length < PER_PAGE) break;              // last page
    }
    send(res, 200, all, true);
  } catch (err) {
    send(res, 502, { error: String(err.message || err) });
  }
};
