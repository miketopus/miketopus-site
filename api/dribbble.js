// Vercel serverless function
//   GET /api/dribbble          → latest 30 shots (cards on home / work)
//   GET /api/dribbble?id=123   → one shot with everything the single page needs
// The token lives only in Vercel (Project → Settings → Environment Variables
// → DRIBBBLE_TOKEN), never in the browser.

const API = 'https://api.dribbble.com/v2';

// Media of a shot: the main image plus any extra attachments / video the API
// returns (multi-image shots may only come back with the main image).
function media(s) {
  const out = [];
  const img = s.images || {};
  const main = img.hidpi || img.normal || img.teaser;
  if (main) out.push({ type: 'image', url: main, width: s.width, height: s.height });

  const video = s.video || null;
  const videoUrl = video && (video.url || video.mp4 || video.video_url || video.large_preview_url);
  if (videoUrl) out.push({ type: 'video', url: videoUrl });

  (s.attachments || []).forEach(a => {
    const url = a.url || a.image_url;
    if (!url || url === main) return;
    const isVideo = /video/.test(a.content_type || '') || /\.(mp4|webm)(\?|$)/i.test(url);
    out.push({ type: isVideo ? 'video' : 'image', url });
  });
  return out;
}

function shot(s, full) {
  const base = {
    id: s.id,
    title: s.title,
    url: s.html_url,
    image: (s.images && (s.images.hidpi || s.images.normal)) || '',
    tags: s.tags || [],
    published: s.published_at,
  };
  if (!full) return base;
  return { ...base, description: s.description || '', media: media(s) };
}

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  // Vercel's edge caches it for 1 h and serves the old copy while it refreshes,
  // so visitors never wait on Dribbble and we stay far below its rate limit.
  if (cache) res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.end(JSON.stringify(body));
}

module.exports = async (req, res) => {
  const token = process.env.DRIBBBLE_TOKEN;
  if (!token) return send(res, 500, { error: 'DRIBBBLE_TOKEN is not set' });

  const id = new URL(req.url, 'http://x').searchParams.get('id');
  if (id && !/^\d+$/.test(id)) return send(res, 400, { error: 'invalid id' });

  try {
    const r = await fetch(id ? `${API}/shots/${id}` : `${API}/user/shots?per_page=30`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (r.status === 404) return send(res, 404, { error: 'shot not found' });
    if (!r.ok) throw new Error(`Dribbble responded ${r.status}`);
    const data = await r.json();
    send(res, 200, id ? shot(data, true) : data.map(s => shot(s, false)), true);
  } catch (err) {
    send(res, 502, { error: String(err.message || err) });
  }
};
