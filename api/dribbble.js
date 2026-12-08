// Vercel serverless function: GET /api/dribbble
// Returns the account's Dribbble shots as a small JSON list for the site.
// The token lives only in Vercel (Project → Settings → Environment Variables
// → DRIBBBLE_TOKEN), never in the browser.

const API = 'https://api.dribbble.com/v2/user/shots?per_page=30';

module.exports = async (req, res) => {
  const token = process.env.DRIBBBLE_TOKEN;
  if (!token) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'DRIBBBLE_TOKEN is not set' }));
  }

  try {
    const r = await fetch(API, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`Dribbble responded ${r.status}`);
    const shots = await r.json();

    const list = shots.map(s => ({
      id: s.id,
      title: s.title,
      url: s.html_url,
      image: (s.images && (s.images.hidpi || s.images.normal)) || '',
      tags: s.tags || [],
      published: s.published_at,
    }));

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    // Vercel's edge caches it for 1 h and serves the old copy while it refreshes,
    // so visitors never wait on Dribbble and we stay far below its rate limit.
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.end(JSON.stringify(list));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: String(err.message || err) }));
  }
};
