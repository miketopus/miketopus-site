// Vercel serverless function
//   GET /api/unsplash-stats  → total views and downloads of @miketopus on Unsplash
//                              (shown in "Through the lens" on about.html)
// Uses the same UNSPLASH_ACCESS_KEY as api/unsplash.js. It lives only in Vercel,
// never in the browser.

const USER = 'miketopus';

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  // Cached 1 h at Vercel's edge: one Unsplash request per hour at most.
  if (cache) res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.end(JSON.stringify(body));
}

module.exports = async (req, res) => {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return send(res, 500, { error: 'UNSPLASH_ACCESS_KEY is not set' });

  try {
    const r = await fetch(`https://api.unsplash.com/users/${USER}/statistics`, {
      headers: { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' },
    });
    if (!r.ok) throw new Error(`Unsplash responded ${r.status}`);
    const s = await r.json();
    send(res, 200, {
      views: (s.views && s.views.total) || 0,
      downloads: (s.downloads && s.downloads.total) || 0,
    }, true);
  } catch (err) {
    send(res, 502, { error: String(err.message || err) });
  }
};
