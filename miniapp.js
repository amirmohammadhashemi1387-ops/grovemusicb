// ============================================================================
// Grove Music Bot — miniapp.js  (Mini App backend + frontend, rebuilt)
// Drop-in replacement. Exports: handleMiniApp(req, env), buildMiniAppHTML()
// ============================================================================

const CHANNEL_USERNAME = 'Grove_street_music';
const buildChannelLink = (id) => 'https://t.me/' + CHANNEL_USERNAME + '/' + id;

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Init-Data',
  'Cache-Control': 'no-store'
};

const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s,
  headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS_HEADERS)
});

async function tgApi(method, payload, env) {
  const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || (method + ' failed'));
  return d;
}

function sanitizeKeyboard(rows) {
  const out = [];
  for (const row of rows || []) {
    const r = [];
    for (const b of row || []) {
      if (!b || !b.text) continue;
      const c = { text: String(b.text).slice(0, 64) };
      if (b.url) c.url = b.url;
      else if (b.callback_data) c.callback_data = b.callback_data;
      else if (b.web_app && b.web_app.url) c.web_app = { url: b.web_app.url };
      else continue;
      r.push(c);
    }
    if (r.length) out.push(r);
  }
  return { inline_keyboard: out };
}

// --- Telegram Mini App initData verification (HMAC-SHA256, Web Crypto) ---
async function verifyInitData(initData, botToken) {
  try {
    if (!initData || !botToken) return null;
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const pairs = [...params.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([k, v]) => k + '=' + v);
    const dataCheck = pairs.join('\n');
    const enc = new TextEncoder();
    const km = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const secret = await crypto.subtle.sign('HMAC', km, enc.encode(botToken));
    const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(dataCheck));
    const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (hex !== hash.toLowerCase()) return null;
    const authDate = parseInt(params.get('auth_date') || '0', 10);
    if (authDate && (Date.now() / 1000 - authDate) > 86400) return null;
    const userRaw = params.get('user');
    return userRaw ? JSON.parse(userRaw) : null;
  } catch (e) { return null; }
}

// --- getFile path cache (per-isolate, reduces Telegram API round-trips) ---
const filePathCache = new Map();
async function resolveFilePath(fileId, env) {
  const hit = filePathCache.get(fileId);
  if (hit && hit.exp > Date.now()) return hit.path;
  const g = await tgApi('getFile', { file_id: fileId }, env);
  const path = g.result && g.result.file_path;
  if (!path) throw new Error('No file_path');
  if (filePathCache.size > 500) filePathCache.clear();
  filePathCache.set(fileId, { path, exp: Date.now() + 3600e3 });
  return path;
}

export async function handleMiniApp(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });

  if (p === '/app' || p === '/app/') {
    return new Response(buildMiniAppHTML(), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  // ------------------------------------------------------------- audio proxy
  if (p.startsWith('/audio/')) {
    const fileId = decodeURIComponent(p.slice(7));
    if (!fileId) return new Response('Not found', { status: 404 });
    try {
      const path = await resolveFilePath(fileId, env);
      const range = req.headers.get('range');
      const upstream = await fetch('https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + path, {
        headers: range ? { Range: range } : {}
      });
      if (!upstream.ok && upstream.status !== 206) return new Response('Not found', { status: 404 });
      const h = {
        'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400'
      };
      const cl = upstream.headers.get('content-length'); if (cl) h['Content-Length'] = cl;
      const cr = upstream.headers.get('content-range'); if (cr) h['Content-Range'] = cr;
      return new Response(upstream.body, { status: upstream.status, headers: h });
    } catch (e) {
      return new Response('Audio stream error', { status: 502 });
    }
  }

  // ------------------------------------------------------------- songs list
  if (p === '/api/app/songs' && req.method === 'GET') {
    const page = Math.max(0, parseInt(url.searchParams.get('page') || '0', 10) || 0);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '24', 10) || 24));
    const genre = (url.searchParams.get('genre') || '').trim().slice(0, 40);
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const sortParam = url.searchParams.get('sort') || 'newest';
    const sort = ['newest', 'title', 'artist'].includes(sortParam) ? sortParam : 'newest';
    const order = sort === 'title' ? 'ORDER BY lower(title) ASC, rowid DESC'
      : sort === 'artist' ? 'ORDER BY lower(artist) ASC, rowid DESC'
      : 'ORDER BY rowid DESC';
    const params = [];
    let where = ' WHERE file_id IS NOT NULL';
    if (genre && genre.toLowerCase() !== 'all') {
      where += " AND lower(COALESCE(genre,'')) LIKE ?";
      params.push('%' + genre.toLowerCase() + '%');
    }
    if (q) {
      where += " AND (lower(COALESCE(title,'')) LIKE ? OR lower(COALESCE(artist,'')) LIKE ?)";
      const like = '%' + q.toLowerCase() + '%';
      params.push(like, like);
    }
    const tail = ' FROM songs' + where + ' ' + order + ' LIMIT ? OFFSET ?';
    try {
      let result;
      try {
        result = await env.MY_DB.prepare('SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url' + tail)
          .bind(...params, limit, page * limit).all();
      } catch (colErr) {
        result = await env.MY_DB.prepare('SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, NULL AS artwork_url' + tail)
          .bind(...params, limit, page * limit).all();
      }
      return json({ ok: true, page, limit, sort, songs: result.results || [] });
    } catch (e) {
      console.error('songs API:', (e && e.message) || e);
      return json({ ok: false, page, limit, songs: [], error: 'Database query failed' }, 500);
    }
  }

  // ------------------------------------------------------------- genres
  if (p === '/api/app/genres' && req.method === 'GET') {
    try {
      const { results } = await env.MY_DB.prepare("SELECT genre FROM songs WHERE genre IS NOT NULL AND genre != ''").all();
      const counts = new Map();
      for (const r of results || []) {
        String(r.genre).split(/[,/;|]/).map(s => s.trim()).filter(Boolean).forEach(g => {
          const k = g.toLowerCase();
          const cur = counts.get(k) || { name: g, n: 0 };
          cur.n++; counts.set(k, cur);
        });
      }
      const genres = [...counts.values()]
        .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
        .slice(0, 24).map(x => x.name);
      return json({ ok: true, genres });
    } catch (e) { return json({ ok: true, genres: [] }); }
  }

  // ------------------------------------------------------------- lyrics
  if (p === '/api/app/lyrics' && req.method === 'GET') {
    const rawArtist = url.searchParams.get('artist') || '';
    const rawTitle = url.searchParams.get('title') || '';
    if (!rawArtist || !rawTitle) return json({ ok: true, found: false });
    const cleanTitle = rawTitle
      .replace(/\s*[\(\[][^\)\]]*(feat|ft|remix|slowed|speed|edit|prod|version|mix)[^\)\]]*[\)\]]/gi, '')
      .replace(/\s*-\s*.*$/, '').trim();
    const cleanArtist = rawArtist
      .replace(/\s*[\(\[][^\)\]]*(feat|ft)[^\)\]]*[\)\]]/gi, '')
      .split(/\s*,\s*|\s+&\s+/)[0].trim();
    const UA = { 'User-Agent': 'GroveMusicBot/6.3 (Telegram Mini App)' };
    const grab = (d) => {
      if (d && (d.syncedLyrics || d.plainLyrics)) {
        return json({ ok: true, found: true, synced: !!d.syncedLyrics, lyrics: d.syncedLyrics || d.plainLyrics });
      }
      return null;
    };
    try {
      const r = await fetch('https://lrclib.net/api/get?artist_name=' + encodeURIComponent(cleanArtist) + '&track_name=' + encodeURIComponent(cleanTitle),
        { signal: AbortSignal.timeout(4500), headers: UA });
      if (r.ok) { const g = grab(await r.json()); if (g) return g; }
    } catch (e) {}
    try {
      const r = await fetch('https://lrclib.net/api/search?q=' + encodeURIComponent(cleanArtist + ' ' + cleanTitle),
        { signal: AbortSignal.timeout(4500), headers: UA });
      if (r.ok) {
        const list = await r.json();
        if (Array.isArray(list)) { for (const item of list) { const g = grab(item); if (g) return g; } }
      }
    } catch (e) {}
    try {
      const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(cleanArtist) + '/' + encodeURIComponent(cleanTitle),
        { signal: AbortSignal.timeout(4500) });
      if (r.ok) {
        const d = await r.json();
        if (d && d.lyrics) return json({ ok: true, found: true, synced: false, lyrics: String(d.lyrics).trim() });
      }
    } catch (e) {}
    return json({ ok: true, found: false });
  }

  // ------------------------------------------------------------- language
  if (p === '/api/app/lang') {
    if (req.method === 'POST') {
      try {
        const b = await req.json();
        const lang = ['fa', 'en', 'ru', 'ar'].includes(b.lang) ? b.lang : 'fa';
        const verified = await verifyInitData(req.headers.get('X-Init-Data'), env.BOT_TOKEN);
        const userId = verified && verified.id ? verified.id : b.userId;
        if (!userId || !/^\d+$/.test(String(userId))) return json({ ok: false, error: 'Invalid user' }, 400);
        await env.MY_DB.prepare('INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang')
          .bind(userId, lang).run();
        return json({ ok: true, lang });
      } catch (e) { return json({ ok: false }, 500); }
    }
    const userId = url.searchParams.get('userId');
    let lang = 'fa';
    if (userId && /^\d+$/.test(userId)) {
      try {
        const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(userId).first();
        if (r && r.lang) lang = r.lang;
      } catch (e) {}
    }
    return json({ ok: true, lang });
  }

  // ------------------------------------------------------------- send to PV
  if (p === '/api/app/send' && req.method === 'POST') {
    try {
      const b = await req.json();
      const verified = await verifyInitData(req.headers.get('X-Init-Data'), env.BOT_TOKEN);
      if (!verified || !verified.id) return json({ ok: false, error: 'Open inside Telegram' }, 403);
      const fileId = String(b.fileId || '');
      if (!fileId) return json({ ok: false, error: 'Missing fileId' }, 400);
      const s = await env.MY_DB.prepare('SELECT file_id,title,artist,channel_msg_id FROM songs WHERE file_id=?').bind(fileId).first();
      if (!s) return json({ ok: false, error: 'Song not found' }, 404);
      const origin = url.origin;
      const kb = [[{ text: '🎵 Open Player', web_app: { url: origin + '/app' } }]];
      if (s.channel_msg_id) kb.push([{ text: '📢 View in Channel', url: buildChannelLink(s.channel_msg_id) }]);
      await tgApi('sendAudio', {
        chat_id: verified.id,
        audio: fileId,
        title: s.title || undefined,
        performer: s.artist || undefined,
        caption: '🎵 <b>' + escapeHtml(s.artist || 'Unknown') + ' — ' + escapeHtml(s.title || 'Unknown') +
          '</b>\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>',
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard(kb)
      }, env);
      return json({ ok: true });
    } catch (e) { return json({ ok: false, error: (e && e.message) || 'Send failed' }, 500); }
  }

  return new Response('Not found', { status: 404 });
}

// ============================================================================
// Frontend — single self-contained HTML document.
// NOTE: the inline script intentionally avoids backticks / ${ so it survives
// inside this outer template literal without escaping bugs.
// ============================================================================
export function buildMiniAppHTML() {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<title>Grove Music</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800;900&family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
:root{
  --bg:#0a0714; --surface:#150f26; --surface2:#1f1737; --surface3:#2c2150;
  --primary:#a855f7; --primary2:#9333ea; --accent:#ec4899; --cyan:#22d3ee;
  --green:#34d399; --amber:#fbbf24; --red:#f87171;
  --text:#ffffff; --dim:#a79fc4; --muted:#6f6790;
  --border:rgba(168,130,255,.12); --border2:rgba(168,130,255,.26);
  --r-sm:10px; --r-md:14px; --r-lg:22px; --r-full:9999px;
  --safe-top:env(safe-area-inset-top,0px); --safe-bottom:env(safe-area-inset-bottom,0px);
  --grad:linear-gradient(135deg,var(--primary),var(--accent));
}
[data-theme="midnight"]{--bg:#04070f;--surface:#0d1526;--surface2:#15203a;--surface3:#1f2f52;--primary:#3b82f6;--primary2:#2563eb;--accent:#60a5fa;--cyan:#38bdf8;--dim:#93a4c4;--muted:#5b6b8c;--border:rgba(96,165,250,.14);--border2:rgba(96,165,250,.3);}
[data-theme="neon"]{--bg:#040a08;--surface:#0b1a14;--surface2:#12261d;--surface3:#1b3529;--primary:#10b981;--primary2:#059669;--accent:#06b6d4;--cyan:#2dd4bf;--dim:#8fb8a8;--muted:#527a6b;--border:rgba(16,185,129,.14);--border2:rgba(16,185,129,.3);}
[data-theme="rose"]{--bg:#0e060b;--surface:#1e0f18;--surface2:#2b1622;--surface3:#3d2030;--primary:#f43f5e;--primary2:#e11d48;--accent:#fb7185;--cyan:#fda4af;--dim:#c49aa8;--muted:#8a5f6e;--border:rgba(244,63,94,.14);--border2:rgba(244,63,94,.3);}
[data-theme="sunset"]{--bg:#0f0804;--surface:#1e1209;--surface2:#2b1b0e;--surface3:#3e2915;--primary:#f97316;--primary2:#ea580c;--accent:#fbbf24;--cyan:#fcd34d;--dim:#c4a88f;--muted:#8a6f52;--border:rgba(249,115,22,.14);--border2:rgba(249,115,22,.3);}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
*{scrollbar-width:thin;scrollbar-color:var(--primary) transparent;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:linear-gradient(180deg,var(--primary),var(--accent));border-radius:99px;}
::-webkit-scrollbar-thumb:hover{background:var(--accent);}
html{height:100%;}
body{
  background:var(--bg);color:var(--text);min-height:100vh;overflow-x:hidden;
  font-family:'Vazirmatn','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
  padding-top:var(--safe-top);padding-bottom:calc(var(--safe-bottom) + 78px);
  transition:background-color .35s ease;user-select:none;-webkit-user-select:none;
}
body.no-scroll{overflow:hidden;}
button,input,select{font-family:inherit;border:none;outline:none;background:none;color:inherit;}
button{cursor:pointer;}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
img{display:block;}
.ic{display:inline-flex;width:22px;height:22px;flex-shrink:0;}
.ic svg{width:100%;height:100%;}
.bg-aurora{position:fixed;inset:-25%;z-index:-2;pointer-events:none;opacity:.55;filter:blur(70px);
  background:
    radial-gradient(38% 32% at 18% 12%, var(--primary) 0%, transparent 70%),
    radial-gradient(30% 28% at 85% 20%, var(--accent) 0%, transparent 70%),
    radial-gradient(34% 30% at 70% 88%, var(--cyan) 0%, transparent 70%);
  animation:aurora 26s ease-in-out infinite alternate;}
@keyframes aurora{from{transform:rotate(-4deg) scale(1);}to{transform:rotate(5deg) scale(1.12);}}
.bg-grain{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.05;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");}
.top-header{position:sticky;top:0;z-index:40;background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid var(--border);padding:10px 16px;display:flex;flex-direction:column;gap:10px;}
.header-row{display:flex;align-items:center;justify-content:space-between;}
.header-brand{display:flex;align-items:center;gap:10px;}
.brand-logo{width:38px;height:38px;border-radius:13px;background:var(--grad);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:19px;color:#fff;box-shadow:0 4px 18px color-mix(in srgb,var(--primary) 45%,transparent);}
.brand-title{font-weight:800;font-size:17px;letter-spacing:-.4px;}
.header-actions{display:flex;align-items:center;gap:8px;}
.icon-btn{width:38px;height:38px;border-radius:var(--r-full);background:var(--surface);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--dim);transition:transform .15s,background .15s,color .15s;}
.icon-btn:active{transform:scale(.9);background:var(--surface2);color:var(--text);}
.icon-btn .ic{width:19px;height:19px;}
.search-box{position:relative;width:100%;}
.search-input{width:100%;height:42px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:0 42px;color:var(--text);font-size:13px;transition:border-color .2s,background .2s;}
.search-input::placeholder{color:var(--muted);}
.search-input:focus{border-color:var(--primary);background:var(--surface2);}
.search-icon{position:absolute;inset-inline-start:13px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none;width:18px;height:18px;}
.search-clear{position:absolute;inset-inline-end:10px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:var(--r-full);background:var(--surface3);display:none;align-items:center;justify-content:center;color:var(--dim);}
.search-clear.show{display:flex;}
.search-clear .ic{width:13px;height:13px;}
.chips-row{display:flex;align-items:center;gap:8px;overflow-x:auto;padding:10px 16px 4px;scrollbar-width:none;}
.chips-row::-webkit-scrollbar{display:none;}
.chip{padding:7px 15px;border-radius:var(--r-full);background:var(--surface);border:1px solid var(--border);color:var(--dim);font-size:12px;font-weight:600;white-space:nowrap;transition:all .2s;}
.chip.active{background:var(--grad);color:#fff;border-color:transparent;box-shadow:0 3px 14px color-mix(in srgb,var(--primary) 40%,transparent);}
.lib-toolbar{display:flex;align-items:center;justify-content:space-between;padding:8px 18px 0;}
.lib-count{font-size:11px;color:var(--muted);font-weight:600;}
.sort-select{background:var(--surface);border:1px solid var(--border);color:var(--dim);font-size:11px;font-weight:600;border-radius:var(--r-full);padding:5px 10px;}
.sort-select option{background:var(--surface2);color:var(--text);}
.tab-view{display:none;padding:8px 14px;}
.tab-view.active{display:block;animation:fadeUp .25s ease;}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.section-head{display:flex;align-items:center;justify-content:space-between;margin:8px 4px 14px;}
.section-head h2{font-size:16px;font-weight:800;}
.link-btn{font-size:12px;color:var(--accent);font-weight:700;}
.song-item{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:var(--r-md);background:transparent;border:1px solid transparent;transition:background .15s;cursor:pointer;position:relative;}
.song-item:active{background:rgba(255,255,255,.04);}
.song-item.playing{background:color-mix(in srgb,var(--primary) 12%,transparent);border-color:color-mix(in srgb,var(--primary) 30%,transparent);}
.song-cover{width:50px;height:50px;border-radius:12px;background:var(--surface2);flex-shrink:0;position:relative;overflow:hidden;}
.song-cover img{width:100%;height:100%;object-fit:cover;}
.song-cover-wave{position:absolute;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;gap:3px;}
.song-item.playing .song-cover-wave{display:flex;}
.song-cover-wave i{width:3px;height:14px;background:var(--primary);border-radius:2px;animation:wave .8s ease-in-out infinite alternate;}
.song-cover-wave i:nth-child(2){animation-delay:.2s;height:20px;}
.song-cover-wave i:nth-child(3){animation-delay:.4s;height:10px;}
@keyframes wave{from{transform:scaleY(.3);}to{transform:scaleY(1);}}
.song-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}
.song-title{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.song-item.playing .song-title{color:var(--primary);}
.song-artist{font-size:12px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.song-dots-btn{width:36px;height:36px;border-radius:var(--r-full);display:flex;align-items:center;justify-content:center;color:var(--muted);flex-shrink:0;}
.song-dots-btn:active{color:var(--text);background:rgba(255,255,255,.08);}
.song-dots-btn .ic{width:18px;height:18px;}
.song-checkbox{width:22px;height:22px;border-radius:7px;border:2px solid var(--border2);display:none;align-items:center;justify-content:center;flex-shrink:0;color:#fff;transition:all .15s;}
.song-checkbox .ic{width:13px;height:13px;opacity:0;}
body.select-mode .song-checkbox{display:flex;}
body.select-mode .song-dots-btn{display:none;}
.song-checkbox.checked{background:var(--primary);border-color:var(--primary);}
.song-checkbox.checked .ic{opacity:1;}
.drag-handle{width:26px;height:36px;display:flex;align-items:center;justify-content:center;color:var(--muted);flex-shrink:0;touch-action:none;cursor:grab;}
.drag-handle .ic{width:16px;height:16px;}
.song-item.drag-src{opacity:.25;}
.song-item.drag-ghost{position:fixed;z-index:600;pointer-events:none;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--r-md);box-shadow:0 14px 34px rgba(0,0,0,.6);opacity:.95;}
.skel{display:flex;align-items:center;gap:12px;padding:9px 10px;}
.skel-cover{width:50px;height:50px;border-radius:12px;}
.skel-lines{flex:1;display:flex;flex-direction:column;gap:8px;}
.skel-line{height:12px;border-radius:6px;}
.skel-line.short{width:55%;}
.skel-cover,.skel-line{background:linear-gradient(90deg,var(--surface) 25%,var(--surface2) 50%,var(--surface) 75%);background-size:200% 100%;animation:shimmer 1.3s infinite;}
@keyframes shimmer{from{background-position:200% 0;}to{background-position:-200% 0;}}
.list-status{padding:18px;text-align:center;color:var(--muted);font-size:13px;}
.spinner{width:26px;height:26px;margin:0 auto;border-radius:50%;border:3px solid var(--surface3);border-top-color:var(--primary);animation:spin .8s linear infinite;}
@keyframes spin{to{transform:rotate(360deg);}}
.empty-state{display:flex;flex-direction:column;align-items:center;gap:12px;padding:44px 20px;color:var(--muted);text-align:center;}
.empty-state .ic{width:44px;height:44px;opacity:.5;}
.empty-state p{font-size:13px;line-height:1.7;}
.retry-btn{padding:9px 22px;border-radius:var(--r-full);background:var(--grad);color:#fff;font-size:12px;font-weight:800;}
.multiselect-bar{position:fixed;bottom:calc(var(--safe-bottom) + 130px);left:14px;right:14px;z-index:46;background:color-mix(in srgb,var(--surface2) 92%,transparent);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid var(--border2);border-radius:var(--r-lg);padding:11px 14px;display:none;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 12px 34px rgba(0,0,0,.6);animation:fadeUp .25s ease;}
body.select-mode .multiselect-bar{display:flex;}
.ms-info{font-size:12px;font-weight:800;white-space:nowrap;}
.ms-actions{display:flex;align-items:center;gap:6px;}
.ms-btn{padding:7px 11px;border-radius:var(--r-sm);font-size:11px;font-weight:700;background:var(--surface3);color:#fff;white-space:nowrap;}
.ms-btn.primary{background:var(--grad);}
.bottom-nav{position:fixed;bottom:0;left:0;right:0;z-index:50;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border-top:1px solid var(--border);height:calc(var(--safe-bottom) + 62px);padding-bottom:var(--safe-bottom);display:flex;align-items:stretch;justify-content:space-around;}
.nav-item{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--muted);font-size:10px;font-weight:700;transition:color .15s,transform .1s;position:relative;}
.nav-item:active{transform:scale(.93);}
.nav-item.active{color:var(--primary);}
.nav-item .ic{width:21px;height:21px;}
.nav-badge{position:absolute;top:6px;inset-inline-end:calc(50% - 22px);min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:var(--accent);color:#fff;font-size:9px;font-weight:800;display:none;align-items:center;justify-content:center;}
.nav-badge.show{display:flex;}
.mini-player{position:fixed;bottom:calc(var(--safe-bottom) + 68px);left:12px;right:12px;z-index:48;height:60px;background:color-mix(in srgb,var(--surface2) 94%,transparent);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:1px solid var(--border2);border-radius:var(--r-md);padding:0 12px;display:none;align-items:center;gap:10px;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.55);overflow:hidden;}
.mini-player.active{display:flex;animation:fadeUp .25s ease;}
.mini-progress{position:absolute;top:0;left:0;right:0;height:2px;background:rgba(255,255,255,.08);}
.mini-progress-fill{height:100%;width:0%;background:var(--grad);}
.mini-cover{width:42px;height:42px;border-radius:9px;object-fit:cover;flex-shrink:0;background:var(--surface3);}
.mini-player.buffering .mini-cover{animation:pulse 1s ease-in-out infinite;}
@keyframes pulse{50%{opacity:.4;}}
.mini-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.mini-title{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mini-artist{font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mini-controls{display:flex;align-items:center;gap:2px;direction:ltr;}
.mini-btn{width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:#fff;border-radius:var(--r-full);}
.mini-btn:active{transform:scale(.88);background:rgba(255,255,255,.1);}
.mini-btn .ic{width:20px;height:20px;}
.full-player{position:fixed;inset:0;z-index:100;background:linear-gradient(180deg,var(--surface) 0%,var(--bg) 70%);display:flex;flex-direction:column;padding:calc(var(--safe-top) + 12px) 22px calc(var(--safe-bottom) + 22px);overflow-y:auto;overflow-x:hidden;transform:translateY(103%);transition:transform .34s cubic-bezier(.16,1,.3,1);visibility:hidden;}
.full-player.open{transform:translateY(0);visibility:visible;}
.player-top-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;}
.player-close-btn{width:38px;height:38px;border-radius:var(--r-full);background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;color:#fff;}
.player-close-btn .ic{width:18px;height:18px;}
.player-header-title{font-size:11px;font-weight:800;color:var(--dim);letter-spacing:2px;text-transform:uppercase;}
.visualizer-area{flex:1;display:flex;align-items:center;justify-content:center;min-height:250px;max-height:340px;margin:6px 0;position:relative;}
.bass-orb-wrapper{position:relative;width:240px;height:240px;display:none;align-items:center;justify-content:center;}
.bass-orb{width:180px;height:180px;border-radius:50%;background:radial-gradient(circle at 35% 32%,var(--accent),var(--primary) 52%,var(--cyan) 95%);box-shadow:0 0 70px color-mix(in srgb,var(--primary) 55%,transparent),inset 0 0 34px rgba(255,255,255,.28);transition:transform .07s linear;}
.orb-glow-ring{position:absolute;inset:-22px;border-radius:50%;border:2px dashed color-mix(in srgb,var(--primary) 45%,transparent);animation:spin 16s linear infinite;}
.vinyl-wrapper{width:260px;height:260px;position:relative;display:none;align-items:center;justify-content:center;}
.vinyl-disc{width:250px;height:250px;border-radius:50%;background:radial-gradient(circle,#0a0a0a 24%,#1d1d1d 45%,#080808 66%,#1a1a1a 86%,#050505 100%);border:3px solid #333;box-shadow:0 12px 34px rgba(0,0,0,.8),inset 0 0 12px rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;animation:spin 8s linear infinite paused;position:relative;}
.vinyl-disc.spinning{animation-play-state:running;}
.vinyl-center-art{width:96px;height:96px;border-radius:50%;border:4px solid #111;object-fit:cover;}
.vinyl-center-hole{position:absolute;width:15px;height:15px;background:#000;border-radius:50%;border:2px solid #555;}
.cover-art-view{width:260px;height:260px;border-radius:22px;overflow:hidden;box-shadow:0 18px 46px rgba(0,0,0,.7),0 0 34px color-mix(in srgb,var(--primary) 28%,transparent);display:none;}
.cover-art-view img{width:100%;height:100%;object-fit:cover;}
.player-meta{margin:14px 0;display:flex;flex-direction:column;gap:4px;text-align:center;}
.player-title{font-size:20px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.player-artist{font-size:14px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.player-quick-actions{display:flex;align-items:center;gap:8px;margin-bottom:18px;}
.p-action-btn{flex:1;height:42px;border-radius:var(--r-md);background:rgba(255,255,255,.06);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;font-weight:700;color:#fff;transition:all .15s;}
.p-action-btn .ic{width:16px;height:16px;}
.p-action-btn:active{transform:scale(.94);background:rgba(255,255,255,.12);}
.p-action-btn.active{background:color-mix(in srgb,var(--primary) 20%,transparent);border-color:var(--primary);color:var(--primary);}
.player-seeker{margin-bottom:14px;direction:ltr;}
input[type=range].seek{-webkit-appearance:none;appearance:none;width:100%;height:5px;border-radius:5px;background:rgba(255,255,255,.14);cursor:pointer;direction:ltr;}
input[type=range].seek::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.5);}
input[type=range].seek::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:#fff;border:none;}
.seek-time-row{display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:7px;font-variant-numeric:tabular-nums;direction:ltr;}
.player-controls{display:flex;align-items:center;justify-content:space-between;padding:0 6px;direction:ltr;}
.ctrl-sub-btn{width:44px;height:44px;border-radius:var(--r-full);display:flex;align-items:center;justify-content:center;color:var(--muted);position:relative;}
.ctrl-sub-btn .ic{width:20px;height:20px;}
.ctrl-sub-btn.active{color:var(--primary);}
.ctrl-step-btn{width:50px;height:50px;border-radius:var(--r-full);display:flex;align-items:center;justify-content:center;color:#fff;}
.ctrl-step-btn .ic{width:26px;height:26px;}
.ctrl-step-btn:active{transform:scale(.88);}
.ctrl-play-btn{width:68px;height:68px;border-radius:50%;background:var(--grad);display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 8px 26px color-mix(in srgb,var(--primary) 50%,transparent);transition:transform .12s;}
.ctrl-play-btn .ic{width:30px;height:30px;}
.ctrl-play-btn:active{transform:scale(.92);}
.lyrics-view{position:fixed;inset:0;z-index:200;background:linear-gradient(180deg,var(--surface2) 0%,var(--bg) 100%);display:flex;flex-direction:column;overflow:hidden;padding-top:var(--safe-top);padding-bottom:var(--safe-bottom);transform:translateY(103%);transition:transform .32s cubic-bezier(.16,1,.3,1);visibility:hidden;}
.lyrics-view.open{transform:translateY(0);visibility:visible;}
.lyrics-top-bar{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;background:rgba(0,0,0,.25);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);flex-shrink:0;gap:10px;}
.lyrics-track-info{display:flex;align-items:center;gap:12px;min-width:0;}
.lyrics-thumb{width:44px;height:44px;border-radius:10px;object-fit:cover;background:var(--surface3);flex-shrink:0;}
.lyrics-track-meta{display:flex;flex-direction:column;min-width:0;gap:2px;}
.lyrics-track-title{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.lyrics-track-artist{font-size:12px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.lyrics-badge{font-size:9px;font-weight:800;color:var(--cyan);border:1px solid var(--cyan);border-radius:99px;padding:2px 8px;opacity:.8;}
.lyrics-round-btn{width:36px;height:36px;border-radius:var(--r-full);background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;}
.lyrics-round-btn .ic{width:16px;height:16px;}
.lyrics-content{flex:1;overflow-y:auto;overflow-x:hidden;padding:44px 26px 70px;display:flex;flex-direction:column;gap:22px;scroll-behavior:smooth;}
.lyrics-line{font-size:23px;font-weight:700;line-height:1.5;color:rgba(255,255,255,.38);transition:all .22s ease-out;cursor:pointer;transform-origin:left center;}
.lyrics-line.rtl{direction:rtl;text-align:right;transform-origin:right center;}
.lyrics-line.ltr{direction:ltr;text-align:left;}
.lyrics-line.plain{color:rgba(255,255,255,.8);cursor:default;font-size:19px;}
.lyrics-line.active{color:#fff;font-weight:900;font-size:27px;transform:scale(1.03);text-shadow:0 0 18px rgba(255,255,255,.35);}
.lyrics-empty-state{margin:auto;text-align:center;color:var(--muted);font-size:15px;line-height:1.8;display:flex;flex-direction:column;align-items:center;gap:14px;}
.lyrics-empty-state .ic{width:40px;height:40px;opacity:.5;}
.lyrics-bottom-bar{flex-shrink:0;background:rgba(0,0,0,.45);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);padding:12px 22px 16px;display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--border);}
.lyrics-time-row{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums;direction:ltr;}
.lyrics-controls-row{display:flex;align-items:center;justify-content:center;gap:38px;direction:ltr;}
.lyrics-ctrl-btn{color:#fff;display:flex;align-items:center;justify-content:center;width:40px;height:40px;}
.lyrics-ctrl-btn .ic{width:24px;height:24px;}
.lyrics-ctrl-play{width:52px;height:52px;border-radius:50%;background:#fff;color:#000;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 18px rgba(0,0,0,.45);}
.lyrics-ctrl-play .ic{width:24px;height:24px;}
.game-view{position:fixed;inset:0;z-index:210;background:#070412;display:flex;flex-direction:column;overflow:hidden;padding-top:var(--safe-top);padding-bottom:var(--safe-bottom);transform:translateY(103%);transition:transform .3s cubic-bezier(.16,1,.3,1);visibility:hidden;}
.game-view.open{transform:translateY(0);visibility:visible;}
.game-header{padding:10px 16px;display:flex;align-items:center;justify-content:space-between;background:rgba(18,12,34,.85);border-bottom:1px solid var(--border);}
.game-score-box{font-size:15px;font-weight:900;color:var(--cyan);font-variant-numeric:tabular-nums;}
.game-combo-box{font-size:13px;font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums;}
.game-pause-btn{width:38px;height:38px;border-radius:var(--r-full);background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;color:#fff;}
.game-pause-btn .ic{width:17px;height:17px;}
.game-lanes{flex:1;position:relative;display:flex;background:linear-gradient(180deg,#08051a 0%,#170d33 100%);overflow:hidden;}
.game-lane{flex:1;height:100%;position:relative;border-right:1px solid rgba(255,255,255,.05);}
.game-lane:last-child{border-right:none;}
.game-hit-line{position:absolute;bottom:30px;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--accent),var(--primary),var(--cyan),var(--green));box-shadow:0 0 14px var(--primary);z-index:10;pointer-events:none;}
.game-note{position:absolute;top:0;width:calc(100% - 16px);left:8px;height:26px;border-radius:13px;background:linear-gradient(135deg,var(--cyan),var(--primary));box-shadow:0 0 16px color-mix(in srgb,var(--cyan) 70%,transparent);z-index:5;will-change:transform;}
.game-note.hit{animation:noteHit .12s ease forwards;}
@keyframes noteHit{to{transform:scale(1.6);opacity:0;}}
.game-feedback{position:absolute;bottom:110px;left:50%;transform:translateX(-50%);font-size:25px;font-weight:900;pointer-events:none;z-index:20;opacity:0;transition:opacity .18s,transform .18s;white-space:nowrap;}
.game-feedback.show{opacity:1;transform:translateX(-50%) scale(1.12);}
.game-pads{height:86px;display:flex;background:#0c0720;border-top:1px solid var(--border);flex-shrink:0;}
.game-pad{flex:1;display:flex;align-items:center;justify-content:center;border-right:1px solid rgba(255,255,255,.07);transition:background .07s;touch-action:none;}
.game-pad:last-child{border-right:none;}
.game-pad.pressed{background:color-mix(in srgb,var(--primary) 35%,transparent);}
.pad-key{width:46px;height:46px;border-radius:13px;border:2px solid var(--primary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#fff;box-shadow:0 0 12px color-mix(in srgb,var(--primary) 40%,transparent);}
.game-modal{position:absolute;inset:0;background:rgba(2,0,10,.88);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:30;}
.game-modal.open{display:flex;}
.game-modal-title{font-size:24px;font-weight:900;margin-bottom:6px;}
.gm-score{font-size:18px;font-weight:800;color:var(--cyan);}
.gm-best{font-size:13px;font-weight:700;color:var(--amber);margin-bottom:8px;}
.gm-btn{width:230px;height:48px;border-radius:var(--r-md);background:var(--surface2);border:1px solid var(--border2);display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:700;color:#fff;}
.gm-btn .ic{width:17px;height:17px;}
.gm-btn.primary{background:var(--grad);border-color:transparent;}
.pl-create-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px;margin-bottom:18px;}
.pl-card-title{font-size:15px;font-weight:800;margin-bottom:12px;}
.pl-input-row{display:flex;align-items:center;gap:10px;}
.pl-input{flex:1;height:44px;background:var(--surface2);border:1.5px solid var(--border2);border-radius:var(--r-md);padding:0 14px;font-size:13px;color:#fff;transition:border-color .2s;min-width:0;}
.pl-input:focus{border-color:var(--primary);}
.pl-create-btn{height:44px;padding:0 20px;border-radius:var(--r-md);background:var(--grad);color:#fff;font-size:13px;font-weight:800;opacity:.35;pointer-events:none;transition:opacity .2s,transform .1s;flex-shrink:0;}
.pl-create-btn.active{opacity:1;pointer-events:auto;}
.pl-create-btn:active{transform:scale(.95);}
.pl-item-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:13px 14px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;transition:border-color .15s;}
.pl-item-card:active{border-color:var(--border2);}
.pl-item-info{display:flex;align-items:center;gap:12px;min-width:0;}
.pl-item-icon{width:44px;height:44px;border-radius:12px;background:color-mix(in srgb,var(--primary) 16%,transparent);color:var(--primary);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.pl-item-icon .ic{width:20px;height:20px;}
.pl-item-name{font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pl-item-count{font-size:11px;color:var(--dim);margin-top:2px;}
.pl-item-actions{display:flex;gap:6px;flex-shrink:0;}
.pl-item-actions .icon-btn{width:34px;height:34px;}
.pl-item-actions .icon-btn .ic{width:15px;height:15px;}
.pl-item-actions .danger{color:var(--red);}
.pl-detail-head{display:flex;align-items:center;gap:8px;margin-bottom:14px;}
.pl-detail-btn{flex:1;height:40px;border-radius:var(--r-md);background:var(--surface2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:700;color:#fff;}
.pl-detail-btn .ic{width:15px;height:15px;}
.pl-detail-btn.primary{background:var(--grad);border-color:transparent;}
.pl-detail-btn.danger{color:var(--red);}
.sheet-overlay{position:fixed;inset:0;z-index:150;background:rgba(2,0,10,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;opacity:0;visibility:hidden;transition:opacity .22s,visibility .22s;}
.sheet-overlay.open{opacity:1;visibility:visible;}
.sheet-body{width:100%;max-width:540px;background:var(--surface);border-top:1px solid var(--border2);border-radius:24px 24px 0 0;padding:14px 20px calc(var(--safe-bottom) + 22px);max-height:82vh;display:flex;flex-direction:column;transform:translateY(40px);transition:transform .26s cubic-bezier(.16,1,.3,1);}
.sheet-overlay.open .sheet-body{transform:translateY(0);}
.sheet-handle{width:40px;height:4px;border-radius:2px;background:rgba(255,255,255,.18);margin:0 auto 14px;flex-shrink:0;}
.sheet-header-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:10px;flex-shrink:0;}
.sheet-title{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sheet-close-btn{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;color:var(--dim);flex-shrink:0;}
.sheet-close-btn .ic{width:14px;height:14px;}
.sheet-content{overflow-y:auto;overflow-x:hidden;min-height:0;}
.sheet-item{display:flex;align-items:center;gap:14px;width:100%;padding:13px 2px;border-bottom:1px solid var(--border);font-size:14px;font-weight:600;color:var(--text);text-align:start;}
.sheet-item:last-child{border-bottom:none;}
.sheet-item .ic{width:19px;height:19px;color:var(--primary);}
.sheet-item.danger{color:var(--red);}
.sheet-item.danger .ic{color:var(--red);}
.sheet-item:active{background:rgba(255,255,255,.04);}
.set-tabs{display:flex;background:var(--surface2);border:1px solid var(--border);border-radius:var(--r-md);padding:4px;gap:4px;margin-bottom:14px;}
.set-tab{flex:1;padding:8px 4px;border-radius:9px;font-size:11px;font-weight:700;color:var(--dim);text-align:center;transition:all .15s;}
.set-tab.active{background:var(--grad);color:#fff;}
.set-row{background:var(--surface2);border:1px solid var(--border);border-radius:var(--r-md);padding:13px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px;cursor:pointer;font-size:13px;font-weight:600;}
.set-row .check{color:var(--primary);width:18px;height:18px;}
.set-label{display:flex;align-items:center;gap:10px;}
.swatch{width:18px;height:18px;border-radius:50%;flex-shrink:0;}
.switch{width:46px;height:26px;border-radius:99px;background:var(--surface3);position:relative;transition:background .2s;flex-shrink:0;}
.switch .knob{position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s;}
.switch.on{background:var(--primary);}
.switch.on .knob{transform:translateX(20px);}
[dir=rtl] .switch.on .knob{transform:translateX(-20px);}
.prompt-input{width:100%;height:46px;background:var(--surface2);border:1.5px solid var(--border2);border-radius:var(--r-md);padding:0 14px;font-size:14px;color:#fff;margin-bottom:14px;}
.prompt-input:focus{border-color:var(--primary);}
.prompt-actions{display:flex;gap:10px;}
.prompt-btn{flex:1;height:44px;border-radius:var(--r-md);font-size:13px;font-weight:800;background:var(--surface3);color:#fff;}
.prompt-btn.primary{background:var(--grad);}
.confirm-dialog{position:fixed;inset:0;z-index:300;background:rgba(2,0,10,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:22px;}
.confirm-dialog.open{display:flex;}
.confirm-box{width:100%;max-width:340px;background:var(--surface);border:1px solid var(--border2);border-radius:var(--r-lg);padding:22px;text-align:center;animation:fadeUp .2s ease;}
.confirm-title{font-size:16px;font-weight:800;margin-bottom:8px;}
.confirm-desc{font-size:13px;color:var(--dim);margin-bottom:20px;line-height:1.7;}
.confirm-actions{display:flex;gap:10px;}
.confirm-btn{flex:1;height:44px;border-radius:var(--r-md);font-size:13px;font-weight:800;color:#fff;}
.confirm-btn.danger{background:var(--red);}
.confirm-btn.cancel{background:var(--surface3);}
.toast-container{position:fixed;top:calc(var(--safe-top) + 14px);left:14px;right:14px;z-index:500;display:flex;flex-direction:column;gap:8px;pointer-events:none;align-items:center;}
.toast-card{background:color-mix(in srgb,var(--surface2) 94%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--border2);border-radius:var(--r-md);padding:11px 15px;color:#fff;font-size:13px;font-weight:600;box-shadow:0 10px 28px rgba(0,0,0,.6);display:flex;align-items:center;gap:10px;pointer-events:auto;touch-action:pan-y;transition:transform .2s,opacity .2s;max-width:460px;width:100%;animation:fadeUp .22s ease;}
.toast-card .ic{width:18px;height:18px;color:var(--primary);flex-shrink:0;}
.toast-msg{flex:1;min-width:0;}
.toast-action{padding:6px 12px;border-radius:99px;background:var(--grad);color:#fff;font-size:11px;font-weight:800;flex-shrink:0;}
@media (min-width:700px){.tab-view,.top-header,.chips-row,.lib-toolbar{max-width:560px;margin-inline:auto;}}
@media (prefers-reduced-motion:reduce){.bg-aurora,.orb-glow-ring,.vinyl-disc{animation:none !important;}}
</style>
</head>
<body data-theme="violet">
<div class="bg-aurora"></div>
<div class="bg-grain"></div>

<header class="top-header">
  <div class="header-row">
    <div class="header-brand">
      <div class="brand-logo">G</div>
      <div class="brand-title">Grove Music</div>
    </div>
    <div class="header-actions">
      <button id="refreshBtn" class="icon-btn" data-i18n-title="refresh"></button>
      <button id="settingsBtn" class="icon-btn" data-i18n-title="settings"></button>
    </div>
  </div>
  <div class="search-box">
    <span class="search-icon" id="searchIcon"></span>
    <input type="text" id="searchInput" class="search-input" data-i18n-ph="searchPh" autocomplete="off">
    <button id="searchClear" class="search-clear"></button>
  </div>
</header>

<div id="chipsBar" class="chips-row"></div>
<div id="libToolbar" class="lib-toolbar">
  <span id="libCount" class="lib-count"></span>
  <select id="sortSelect" class="sort-select">
    <option value="newest" data-i18n="sortNewest"></option>
    <option value="title" data-i18n="sortTitle"></option>
    <option value="artist" data-i18n="sortArtist"></option>
  </select>
</div>

<main id="tabLibrary" class="tab-view active">
  <div id="songList"></div>
  <div id="listStatus" class="list-status"></div>
</main>

<section id="tabFavorites" class="tab-view">
  <div class="section-head"><h2 data-i18n="favTitle"></h2></div>
  <div id="favSongList"></div>
</section>

<section id="tabPlaylists" class="tab-view">
  <div class="pl-create-card">
    <div class="pl-card-title" data-i18n="plTitle"></div>
    <div class="pl-input-row">
      <input type="text" id="plNewInput" class="pl-input" data-i18n-ph="plNewPh" maxlength="60">
      <button id="plCreateBtn" class="pl-create-btn" data-i18n="create"></button>
    </div>
  </div>
  <div id="playlistsContainer"></div>
</section>

<section id="tabQueue" class="tab-view">
  <div class="section-head">
    <h2 data-i18n="queueTitle"></h2>
    <button id="clearQueueBtn" class="link-btn" data-i18n="queueClear"></button>
  </div>
  <div id="queueList"></div>
</section>

<div id="multiselectBar" class="multiselect-bar">
  <div id="msCount" class="ms-info"></div>
  <div class="ms-actions">
    <button id="msSelectAll" class="ms-btn" data-i18n="selectAll"></button>
    <button id="msAddQueue" class="ms-btn primary" data-i18n="addQueue"></button>
    <button id="msCancel" class="ms-btn" data-i18n="cancel"></button>
  </div>
</div>

<div id="miniPlayer" class="mini-player">
  <div class="mini-progress"><div id="miniProgressFill" class="mini-progress-fill"></div></div>
  <img id="miniCover" class="mini-cover" alt="">
  <div class="mini-info">
    <div id="miniTitle" class="mini-title"></div>
    <div id="miniArtist" class="mini-artist"></div>
  </div>
  <div class="mini-controls">
    <button id="miniLyricsBtn" class="mini-btn"></button>
    <button id="miniPlayBtn" class="mini-btn"></button>
  </div>
</div>

<nav class="bottom-nav">
  <div class="nav-item active" data-tab="tabLibrary"><span class="ic" data-ic="music"></span><span data-i18n="library"></span></div>
  <div class="nav-item" data-tab="tabFavorites"><span class="ic" data-ic="heart"></span><span data-i18n="favorites"></span></div>
  <div class="nav-item" data-tab="tabPlaylists"><span class="ic" data-ic="playlist"></span><span data-i18n="playlists"></span></div>
  <div class="nav-item" data-tab="tabQueue"><span class="ic" data-ic="queue"></span><span data-i18n="queue"></span><span id="navQueueBadge" class="nav-badge"></span></div>
</nav>

<div id="fullPlayer" class="full-player">
  <div class="player-top-bar">
    <button id="playerCloseBtn" class="player-close-btn"></button>
    <div class="player-header-title" data-i18n="nowPlaying"></div>
    <button id="playerMenuBtn" class="player-close-btn"></button>
  </div>
  <div class="visualizer-area">
    <div id="bassOrbWrap" class="bass-orb-wrapper"><div class="orb-glow-ring"></div><div id="bassOrb" class="bass-orb"></div></div>
    <div id="vinylWrap" class="vinyl-wrapper"><div id="vinylDisc" class="vinyl-disc"><img id="vinylArt" class="vinyl-center-art" alt=""><div class="vinyl-center-hole"></div></div></div>
    <div id="coverWrap" class="cover-art-view"><img id="playerCover" alt=""></div>
  </div>
  <div class="player-meta">
    <div id="playerTitle" class="player-title">—</div>
    <div id="playerArtist" class="player-artist">—</div>
  </div>
  <div class="player-quick-actions">
    <button id="openLyricsBtn" class="p-action-btn"><span class="ic" data-ic="lyrics"></span><span data-i18n="lyrics"></span></button>
    <button id="openGameBtn" class="p-action-btn"><span class="ic" data-ic="game"></span><span data-i18n="game"></span></button>
    <button id="playerFavBtn" class="p-action-btn"><span class="ic" data-ic="heart"></span><span data-i18n="favorite"></span></button>
    <button id="playerSendBtn" class="p-action-btn"><span class="ic" data-ic="send"></span><span data-i18n="telegram"></span></button>
  </div>
  <div class="player-seeker">
    <input type="range" id="seekSlider" class="seek" min="0" max="1000" value="0">
    <div class="seek-time-row"><span id="curTime">0:00</span><span id="durTime">-0:00</span></div>
  </div>
  <div class="player-controls">
    <button id="ctrlShuffle" class="ctrl-sub-btn"></button>
    <button id="ctrlPrev" class="ctrl-step-btn"></button>
    <button id="ctrlPlay" class="ctrl-play-btn"></button>
    <button id="ctrlNext" class="ctrl-step-btn"></button>
    <button id="ctrlRepeat" class="ctrl-sub-btn"></button>
  </div>
</div>

<div id="lyricsView" class="lyrics-view">
  <div class="lyrics-top-bar">
    <div class="lyrics-track-info">
      <img id="lyricsThumb" class="lyrics-thumb" alt="">
      <div class="lyrics-track-meta">
        <div id="lyricsTitle" class="lyrics-track-title"></div>
        <div id="lyricsArtist" class="lyrics-track-artist"></div>
      </div>
      <span id="lyricsBadge" class="lyrics-badge"></span>
    </div>
    <button id="lyricsCloseBtn" class="lyrics-round-btn"></button>
  </div>
  <div id="lyricsContent" class="lyrics-content"></div>
  <div class="lyrics-bottom-bar">
    <input type="range" id="lyrSeek" class="seek" min="0" max="1000" value="0">
    <div class="lyrics-time-row"><span id="lyrCur">0:00</span><span id="lyrDur">-0:00</span></div>
    <div class="lyrics-controls-row">
      <span id="lyrPrev" class="lyrics-ctrl-btn"></span>
      <span id="lyrPlay" class="lyrics-ctrl-play"></span>
      <span id="lyrNext" class="lyrics-ctrl-btn"></span>
    </div>
  </div>
</div>

<div id="gameView" class="game-view">
  <div class="game-header">
    <div id="gameScore" class="game-score-box"></div>
    <div id="gameCombo" class="game-combo-box"></div>
    <button id="gamePauseBtn" class="game-pause-btn"></button>
  </div>
  <div class="game-lanes" id="gameLanes">
    <div class="game-lane" data-lane="0"></div>
    <div class="game-lane" data-lane="1"></div>
    <div class="game-lane" data-lane="2"></div>
    <div class="game-lane" data-lane="3"></div>
    <div class="game-hit-line"></div>
    <div id="gameFeedback" class="game-feedback"></div>
  </div>
  <div class="game-pads">
    <div class="game-pad" data-lane="0"><div class="pad-key">1</div></div>
    <div class="game-pad" data-lane="1"><div class="pad-key">2</div></div>
    <div class="game-pad" data-lane="2"><div class="pad-key">3</div></div>
    <div class="game-pad" data-lane="3"><div class="pad-key">4</div></div>
  </div>
  <div id="gameModal" class="game-modal">
    <div id="gameModalTitle" class="game-modal-title"></div>
    <div id="gameModalStats"></div>
    <div id="gameModalButtons"></div>
  </div>
</div>

<div id="sheetOverlay" class="sheet-overlay">
  <div class="sheet-body">
    <div class="sheet-handle"></div>
    <div class="sheet-header-row">
      <div id="sheetTitle" class="sheet-title"></div>
      <button id="sheetCloseBtn" class="sheet-close-btn"></button>
    </div>
    <div id="sheetContent" class="sheet-content"></div>
  </div>
</div>

<div id="confirmDialog" class="confirm-dialog">
  <div class="confirm-box">
    <div id="confirmTitle" class="confirm-title"></div>
    <div id="confirmDesc" class="confirm-desc"></div>
    <div class="confirm-actions">
      <button id="confirmYes" class="confirm-btn danger"></button>
      <button id="confirmNo" class="confirm-btn cancel"></button>
    </div>
  </div>
</div>

<div id="toastContainer" class="toast-container"></div>
<audio id="audioEngine" preload="metadata"></audio>

<script>
(function () {
'use strict';

/* ============================== storage ============================== */
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  getJSON: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  setJSON: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
function cleanSongs(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(function (s) { return s && s.id != null && s.file_id; });
}
function cleanPlaylists(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(function (p) { return p && p.id && p.name; }).map(function (p) {
    return { id: p.id, name: String(p.name), songs: cleanSongs(p.songs), created: p.created || Date.now() };
  });
}

var TG = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
try { if (TG) { TG.ready(); TG.expand(); if (TG.enableClosingConfirmation) TG.enableClosingConfirmation(); } } catch (e) {}
var TG_USER = TG && TG.initDataUnsafe && TG.initDataUnsafe.user ? TG.initDataUnsafe.user : null;

/* ============================== i18n ============================== */
var I18N = {
fa: {
library:'کتابخانه',favorites:'علاقه‌مندی‌ها',playlists:'پلی‌لیست‌ها',queue:'صف پخش',
searchPh:'جستجوی آهنگ، خواننده یا ژانر...',refresh:'تازه‌سازی',settings:'تنظیمات',options:'گزینه‌ها',close:'بستن',cancel:'انصراف',delete:'حذف',save:'ذخیره',create:'ساخت',undo:'بازگردانی',undone:'بازگردانده شد',retry:'تلاش دوباره',
sortNewest:'جدیدترین',sortTitle:'نام آهنگ',sortArtist:'نام خواننده',all:'همه',
loading:'در حال بارگذاری...',loadError:'بارگذاری ناموفق بود',noSongs:'هنوز آهنگی ثبت نشده است',noResults:'آهنگی پیدا نشد',endOfList:'پایان فهرست',tracks:'{n} آهنگ',
favTitle:'علاقه‌مندی‌ها',favEmpty:'هنوز آهنگی را ❤️ نکرده‌اید',addFav:'افزودن به علاقه‌مندی‌ها',removeFav:'حذف از علاقه‌مندی‌ها',addedFav:'به علاقه‌مندی‌ها اضافه شد',removedFav:'از علاقه‌مندی‌ها حذف شد',
plTitle:'پلی‌لیست‌ها',plNewPh:'نام پلی‌لیست جدید...',plEmpty:'پلی‌لیستی ندارید؛ یکی بسازید',plSongs:'{n} آهنگ',plPlayAll:'پخش همه',plRename:'تغییر نام',plDelete:'حذف پلی‌لیست',plRenamePh:'نام جدید...',plCreated:'پلی‌لیست ساخته شد',plDeleted:'پلی‌لیست حذف شد',plRenamed:'نام تغییر کرد',plExists:'این نام قبلاً استفاده شده',plAdded:'به «{name}» اضافه شد',plAlready:'این آهنگ در پلی‌لیست هست',plFirst:'اول یک پلی‌لیست بسازید',plEmptyOne:'این پلی‌لیست خالی است',plRemoveSong:'حذف از پلی‌لیست',plNew:'پلی‌لیست جدید',
queueTitle:'صف پخش',queueEmpty:'صف پخش خالی است',queueClear:'پاک کردن صف',queueCleared:'صف پاک شد',queueRemove:'حذف از صف',queueAdded:'{n} آهنگ به صف اضافه شد',willNext:'بعد از آهنگ فعلی پخش می‌شود',addedQueue:'به صف اضافه شد',
selected:'{n} انتخاب شده',selectAll:'انتخاب همه',addQueue:'افزودن به صف',selectMode:'حالت انتخاب فعال شد',select:'انتخاب',
sheetTitle:'گزینه‌های آهنگ',playNow:'پخش الآن',playNext:'پخش بعدی',addToPlaylist:'افزودن به پلی‌لیست',viewChannel:'مشاهده در کانال',sendPV:'ارسال به تلگرام',
nowPlaying:'در حال پخش',noTrack:'آهنگی انتخاب نشده',lyrics:'متن آهنگ',game:'بازی ریتم',favorite:'علاقه‌مندی',telegram:'تلگرام',
lyrLoading:'در حال دریافت متن...',lyrNotFound:'متن این آهنگ پیدا نشد',lyrError:'خطا در دریافت متن',lyrSynced:'هماهنگ',lyrPlain:'متن',
gScore:'امتیاز',gCombo:'کمبو',gPaused:'بازی متوقف شد',gResume:'ادامه',gRestart:'شروع دوباره',gExit:'خروج',gPerfect:'عالی!',gGood:'خوب',gMiss:'خطا',gBest:'رکورد',gFinished:'آهنگ تمام شد!',gNewBest:'رکورد جدید!',gSelectSong:'اول یک آهنگ پخش کنید',
setTitle:'تنظیمات',tabTheme:'پوسته',tabPlayer:'پلیر',tabOptions:'گزینه‌ها',tabLang:'زبان',haptics:'بازخورد لمسی',autoPlay:'پخش خودکار بعدی',hq:'پیش‌بارگذاری کامل صدا',on:'روشن',off:'خاموش',
thViolet:'بنفش نئون',thMidnight:'نیمه‌شب',thNeon:'سایبرپانک',thRose:'رز',thSunset:'غروب',
pmOrb:'گوی بیس',pmVinyl:'صفحه گرامافون',pmCover:'کاور آهنگ',
langChanged:'زبان تغییر کرد',themeChanged:'پوسته تغییر کرد',modeChanged:'حالت پلیر تغییر کرد',
sending:'در حال ارسال...',sent:'به تلگرام ارسال شد',sendError:'ارسال ناموفق بود',connError:'خطای اتصال',openInTg:'این قابلیت را داخل تلگرام باز کنید',playError:'پخش این آهنگ ممکن نشد',refreshed:'تازه‌سازی شد',
confirmTitle:'مطمئن هستید؟',confirmDeletePl:'این پلی‌لیست حذف می‌شود؛ بعداً می‌توانید بازگردانید.',confirmClearQueue:'همه آهنگ‌های صف حذف شوند؟',
unknownArtist:'خواننده ناشناس',unknownTitle:'بدون عنوان'
},
en: {
library:'Library',favorites:'Favorites',playlists:'Playlists',queue:'Queue',
searchPh:'Search song, artist or genre...',refresh:'Refresh',settings:'Settings',options:'Options',close:'Close',cancel:'Cancel',delete:'Delete',save:'Save',create:'Create',undo:'Undo',undone:'Restored',retry:'Retry',
sortNewest:'Newest',sortTitle:'Title A-Z',sortArtist:'Artist A-Z',all:'All',
loading:'Loading...',loadError:'Could not load songs',noSongs:'No songs indexed yet',noResults:'No songs found',endOfList:'End of list',tracks:'{n} tracks',
favTitle:'Favorites',favEmpty:'No favorites yet — tap ❤️ on a track',addFav:'Add to Favorites',removeFav:'Remove from Favorites',addedFav:'Added to favorites',removedFav:'Removed from favorites',
plTitle:'Playlists',plNewPh:'New playlist name...',plEmpty:'No playlists yet — create one',plSongs:'{n} songs',plPlayAll:'Play All',plRename:'Rename',plDelete:'Delete Playlist',plRenamePh:'New name...',plCreated:'Playlist created',plDeleted:'Playlist deleted',plRenamed:'Playlist renamed',plExists:'That name already exists',plAdded:'Added to {name}',plAlready:'Already in this playlist',plFirst:'Create a playlist first',plEmptyOne:'This playlist is empty',plRemoveSong:'Remove from playlist',plNew:'New Playlist',
queueTitle:'Queue',queueEmpty:'Queue is empty',queueClear:'Clear Queue',queueCleared:'Queue cleared',queueRemove:'Remove from queue',queueAdded:'{n} added to queue',willNext:'Will play next',addedQueue:'Added to queue',
selected:'{n} selected',selectAll:'Select All',addQueue:'Add to Queue',selectMode:'Selection mode active',select:'Select',
sheetTitle:'Song Options',playNow:'Play Now',playNext:'Play Next',addToPlaylist:'Add to Playlist',viewChannel:'View in Channel',sendPV:'Send to Telegram',
nowPlaying:'Now Playing',noTrack:'No track selected',lyrics:'Lyrics',game:'Rhythm Game',favorite:'Favorite',telegram:'Telegram',
lyrLoading:'Loading lyrics...',lyrNotFound:'Lyrics not found',lyrError:'Error loading lyrics',lyrSynced:'Synced',lyrPlain:'Text',
gScore:'SCORE',gCombo:'COMBO',gPaused:'Game Paused',gResume:'Resume',gRestart:'Restart',gExit:'Exit',gPerfect:'PERFECT!',gGood:'GOOD',gMiss:'MISS',gBest:'Best',gFinished:'Track finished!',gNewBest:'New record!',gSelectSong:'Play a song first',
setTitle:'Settings',tabTheme:'Theme',tabPlayer:'Player',tabOptions:'Options',tabLang:'Language',haptics:'Haptic Feedback',autoPlay:'Auto Play Next',hq:'Full Audio Preload',on:'On',off:'Off',
thViolet:'Neon Violet',thMidnight:'Midnight',thNeon:'Cyberpunk',thRose:'Rose',thSunset:'Sunset',
pmOrb:'Bass Orb',pmVinyl:'Vinyl Disc',pmCover:'Cover Art',
langChanged:'Language changed',themeChanged:'Theme changed',modeChanged:'Player style changed',
sending:'Sending...',sent:'Sent to Telegram',sendError:'Could not send',connError:'Connection error',openInTg:'Open this inside Telegram',playError:'Could not play this track',refreshed:'Refreshed',
confirmTitle:'Are you sure?',confirmDeletePl:'This playlist will be deleted. You can undo afterwards.',confirmClearQueue:'Remove all songs from the queue?',
unknownArtist:'Unknown Artist',unknownTitle:'Untitled'
},
ru: {
library:'Библиотека',favorites:'Избранное',playlists:'Плейлисты',queue:'Очередь',
searchPh:'Поиск трека, артиста или жанра...',refresh:'Обновить',settings:'Настройки',options:'Опции',close:'Закрыть',cancel:'Отмена',delete:'Удалить',save:'Сохранить',create:'Создать',undo:'Вернуть',undone:'Восстановлено',retry:'Повторить',
sortNewest:'Новые',sortTitle:'По названию',sortArtist:'По артисту',all:'Все',
loading:'Загрузка...',loadError:'Не удалось загрузить',noSongs:'Треков пока нет',noResults:'Ничего не найдено',endOfList:'Конец списка',tracks:'{n} треков',
favTitle:'Избранное',favEmpty:'Пока пусто — нажмите ❤️ на треке',addFav:'В избранное',removeFav:'Убрать из избранного',addedFav:'Добавлено в избранное',removedFav:'Убрано из избранного',
plTitle:'Плейлисты',plNewPh:'Название плейлиста...',plEmpty:'Плейлистов нет — создайте',plSongs:'{n} треков',plPlayAll:'Играть всё',plRename:'Переименовать',plDelete:'Удалить плейлист',plRenamePh:'Новое название...',plCreated:'Плейлист создан',plDeleted:'Плейлист удалён',plRenamed:'Переименовано',plExists:'Такое имя уже есть',plAdded:'Добавлено в {name}',plAlready:'Уже в плейлисте',plFirst:'Сначала создайте плейлист',plEmptyOne:'Плейлист пуст',plRemoveSong:'Убрать из плейлиста',plNew:'Новый плейлист',
queueTitle:'Очередь',queueEmpty:'Очередь пуста',queueClear:'Очистить',queueCleared:'Очередь очищена',queueRemove:'Убрать из очереди',queueAdded:'{n} добавлено в очередь',willNext:'Заиграет следующим',addedQueue:'Добавлено в очередь',
selected:'Выбрано: {n}',selectAll:'Выбрать все',addQueue:'В очередь',selectMode:'Режим выбора',select:'Выбрать',
sheetTitle:'Опции трека',playNow:'Играть',playNext:'Играть следующим',addToPlaylist:'В плейлист',viewChannel:'Открыть в канале',sendPV:'Отправить в Telegram',
nowPlaying:'Сейчас играет',noTrack:'Трек не выбран',lyrics:'Текст',game:'Ритм-игра',favorite:'Избранное',telegram:'Telegram',
lyrLoading:'Загрузка текста...',lyrNotFound:'Текст не найден',lyrError:'Ошибка загрузки',lyrSynced:'Синхро',lyrPlain:'Текст',
gScore:'ОЧКИ',gCombo:'КОМБО',gPaused:'Пауза',gResume:'Продолжить',gRestart:'Заново',gExit:'Выйти',gPerfect:'ИДЕАЛЬНО!',gGood:'ХОРОШО',gMiss:'МИМО',gBest:'Рекорд',gFinished:'Трек закончился!',gNewBest:'Новый рекорд!',gSelectSong:'Сначала включите трек',
setTitle:'Настройки',tabTheme:'Тема',tabPlayer:'Плеер',tabOptions:'Опции',tabLang:'Язык',haptics:'Вибрация',autoPlay:'Автопереход',hq:'Полная предзагрузка',on:'Вкл',off:'Выкл',
thViolet:'Неон',thMidnight:'Полночь',thNeon:'Киберпанк',thRose:'Роза',thSunset:'Закат',
pmOrb:'Бас-сфера',pmVinyl:'Винил',pmCover:'Обложка',
langChanged:'Язык изменён',themeChanged:'Тема изменена',modeChanged:'Стиль плеера изменён',
sending:'Отправка...',sent:'Отправлено в Telegram',sendError:'Не удалось отправить',connError:'Ошибка сети',openInTg:'Откройте внутри Telegram',playError:'Не удалось воспроизвести',refreshed:'Обновлено',
confirmTitle:'Вы уверены?',confirmDeletePl:'Плейлист будет удалён. Можно вернуть.',confirmClearQueue:'Очистить всю очередь?',
unknownArtist:'Неизвестный артист',unknownTitle:'Без названия'
},
ar: {
library:'المكتبة',favorites:'المفضلة',playlists:'قوائم التشغيل',queue:'قائمة الانتظار',
searchPh:'ابحث عن أغنية أو فنان أو نوع...',refresh:'تحديث',settings:'الإعدادات',options:'خيارات',close:'إغلاق',cancel:'إلغاء',delete:'حذف',save:'حفظ',create:'إنشاء',undo:'تراجع',undone:'تمت الاستعادة',retry:'إعادة المحاولة',
sortNewest:'الأحدث',sortTitle:'حسب العنوان',sortArtist:'حسب الفنان',all:'الكل',
loading:'جارٍ التحميل...',loadError:'تعذر التحميل',noSongs:'لا توجد أغانٍ بعد',noResults:'لم يتم العثور على أغانٍ',endOfList:'نهاية القائمة',tracks:'{n} أغنية',
favTitle:'المفضلة',favEmpty:'لا مفضلات بعد — اضغط ❤️',addFav:'إضافة إلى المفضلة',removeFav:'إزالة من المفضلة',addedFav:'أضيفت إلى المفضلة',removedFav:'أزيلت من المفضلة',
plTitle:'قوائم التشغيل',plNewPh:'اسم القائمة...',plEmpty:'لا قوائم بعد — أنشئ واحدة',plSongs:'{n} أغنية',plPlayAll:'تشغيل الكل',plRename:'إعادة تسمية',plDelete:'حذف القائمة',plRenamePh:'الاسم الجديد...',plCreated:'تم إنشاء القائمة',plDeleted:'تم حذف القائمة',plRenamed:'تمت إعادة التسمية',plExists:'الاسم مستخدم بالفعل',plAdded:'أضيفت إلى {name}',plAlready:'موجودة في القائمة',plFirst:'أنشئ قائمة أولاً',plEmptyOne:'هذه القائمة فارغة',plRemoveSong:'إزالة من القائمة',plNew:'قائمة جديدة',
queueTitle:'قائمة الانتظار',queueEmpty:'القائمة فارغة',queueClear:'مسح القائمة',queueCleared:'تم المسح',queueRemove:'إزالة من القائمة',queueAdded:'{n} أضيفت للقائمة',willNext:'ستُشغّل تالياً',addedQueue:'أضيفت للقائمة',
selected:'{n} محددة',selectAll:'تحديد الكل',addQueue:'إضافة للقائمة',selectMode:'وضع التحديد',select:'تحديد',
sheetTitle:'خيارات الأغنية',playNow:'تشغيل الآن',playNext:'تشغيل تالياً',addToPlaylist:'إضافة إلى قائمة',viewChannel:'عرض في القناة',sendPV:'إرسال في تيليغرام',
nowPlaying:'قيد التشغيل',noTrack:'لم يتم اختيار أغنية',lyrics:'الكلمات',game:'لعبة الإيقاع',favorite:'المفضلة',telegram:'تيليغرام',
lyrLoading:'جارٍ تحميل الكلمات...',lyrNotFound:'الكلمات غير متوفرة',lyrError:'خطأ في التحميل',lyrSynced:'متزامن',lyrPlain:'نص',
gScore:'النقاط',gCombo:'كومبو',gPaused:'اللعبة متوقفة',gResume:'متابعة',gRestart:'إعادة',gExit:'خروج',gPerfect:'ممتاز!',gGood:'جيد',gMiss:'خطأ',gBest:'الأفضل',gFinished:'انتهت الأغنية!',gNewBest:'رقم قياسي!',gSelectSong:'شغّل أغنية أولاً',
setTitle:'الإعدادات',tabTheme:'السمة',tabPlayer:'المشغل',tabOptions:'خيارات',tabLang:'اللغة',haptics:'الاهتزاز',autoPlay:'تشغيل تلقائي',hq:'تحميل كامل للصوت',on:'مفعل',off:'متوقف',
thViolet:'بنفسجي',thMidnight:'منتصف الليل',thNeon:'سايبربانك',thRose:'وردي',thSunset:'غروب',
pmOrb:'كرة الباس',pmVinyl:'أسطوانة',pmCover:'الغلاف',
langChanged:'تم تغيير اللغة',themeChanged:'تم تغيير السمة',modeChanged:'تم تغيير النمط',
sending:'جارٍ الإرسال...',sent:'أُرسلت إلى تيليغرام',sendError:'تعذر الإرسال',connError:'خطأ في الاتصال',openInTg:'افتح هذا داخل تيليغرام',playError:'تعذر تشغيل الأغنية',refreshed:'تم التحديث',
confirmTitle:'هل أنت متأكد؟',confirmDeletePl:'سيتم حذف القائمة. يمكنك التراجع.',confirmClearQueue:'مسح كل الأغاني من القائمة؟',
unknownArtist:'فنان غير معروف',unknownTitle:'بدون عنوان'
}
};
var lang = store.get('gm_lang', 'fa');
if (!I18N[lang]) lang = 'fa';
function t(key, vars) {
  var dict = I18N[lang] || I18N.en;
  var s = dict[key] != null ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
  if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}
function applyI18n() {
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'fa' || lang === 'ar') ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
  document.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.title = t(el.getAttribute('data-i18n-title')); });
}

/* ============================== icons ============================== */
var ICONS = {
play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.4v13.2L19 12z"/></svg>',
pause:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>',
next:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5.8v12.4L14.5 12zM16 5h2.4v14H16z"/></svg>',
prev:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 5.8v12.4L9.5 12zM5.6 5H8v14H5.6z"/></svg>',
shuffle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>',
repeat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>',
repeatOne:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/><text x="12" y="14.5" font-size="8" font-weight="900" fill="currentColor" stroke="none" text-anchor="middle">1</text></svg>',
heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z"/></svg>',
heartFill:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z"/></svg>',
search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51h.01a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
refresh:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.5 9a9 9 0 0114.9-3.4L23 10"/><path d="M1 14l4.6 4.4A9 9 0 0020.5 15"/></svg>',
dots:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
queue:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h13M3 12h13M3 18h9"/><path d="M19 10l3 2-3 2z" fill="currentColor" stroke="none"/></svg>',
playlist:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M3 12h12M3 18h8"/><circle cx="18.5" cy="16.5" r="2.5"/><path d="M21 16.5V8l-2 1"/></svg>',
lyrics:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 10h10M4 14h16M4 18h7"/></svg>',
game:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v4M5 13h4"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="14" r="1" fill="currentColor" stroke="none"/></svg>',
send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/></svg>',
plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>',
edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z"/></svg>',
drag:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>',
check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
chevDown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M12 12v4"/></svg>'
};
function icon(name) { return '<span class="ic">' + (ICONS[name] || ICONS.info) + '</span>'; }
function el(tag, cls, text) {
  var d = document.createElement(tag);
  if (cls) d.className = cls;
  if (text != null) d.textContent = text;
  return d;
}
function $(id) { return document.getElementById(id); }

/* ============================== state ============================== */
var state = {
  songs: [], page: 0, limit: 24, hasMore: true, loading: false,
  genre: store.get('gm_genre', 'all'), query: '', sort: store.get('gm_sort', 'newest'), genres: [],
  currentSong: null, isPlaying: false, queueIndex: -1,
  queue: cleanSongs(store.getJSON('gm_queue', [])),
  favorites: cleanSongs(store.getJSON('gm_favorites', [])),
  playlists: cleanPlaylists(store.getJSON('gm_playlists', [])),
  shuffle: store.get('gm_shuffle', '0') === '1',
  repeat: store.get('gm_repeat', 'off'),
  theme: store.get('gm_theme', 'violet'),
  playerMode: store.get('gm_mode', 'orb'),
  haptics: store.get('gm_haptics', '1') === '1',
  autoPlay: store.get('gm_autoplay', '1') === '1',
  hq: store.get('gm_hq', '1') === '1',
  activeTab: 'tabLibrary',
  selectMode: false, selected: new Set(),
  lyrics: [], lyricsActive: -1, lyricsKey: null, lyricsPlain: false,
  sheet: null, sheetOpen: false, settingsTab: 'theme'
};
if (['off', 'all', 'one'].indexOf(state.repeat) < 0) state.repeat = 'off';
if (['newest', 'title', 'artist'].indexOf(state.sort) < 0) state.sort = 'newest';
var suppressClick = false;
var pendingSeek = 0;
var seeking = false;
var lyricsUserScroll = 0;

function haptic(kind) {
  if (!state.haptics || !TG || !TG.HapticFeedback) return;
  try {
    if (kind === 'success' || kind === 'error' || kind === 'warning') TG.HapticFeedback.notificationOccurred(kind);
    else TG.HapticFeedback.impactOccurred(kind || 'light');
  } catch (e) {}
}
function initDataHeader() { return TG && TG.initData ? TG.initData : ''; }
function makeTimeout(ms) {
  var c = new AbortController();
  setTimeout(function () { try { c.abort(); } catch (e) {} }, ms);
  return c.signal;
}

/* ============================== covers ============================== */
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function genCover(song) {
  var seed = 0, s = String(song.id || '') + (song.title || '');
  for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) >>> 0;
  var h1 = seed % 360, h2 = (h1 + 70 + seed % 110) % 360;
  var initial = escapeXml((song.title || 'G').trim().charAt(0).toUpperCase() || 'G');
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h1 + ',68%,46%)"/><stop offset="1" stop-color="hsl(' + h2 + ',72%,28%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="92" cy="26" r="30" fill="rgba(255,255,255,.08)"/><text x="60" y="76" font-family="Arial,sans-serif" font-size="52" font-weight="700" fill="rgba(255,255,255,.88)" text-anchor="middle">' + initial + '</text></svg>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
function coverFor(song) { return song && song.artwork_url ? song.artwork_url : genCover(song || {}); }
function setCover(img, song) {
  img.onerror = function () { this.onerror = null; this.src = genCover(song); };
  img.src = coverFor(song);
}

/* ============================== toasts / confirm / undo ============================== */
function toast(msg, iconName, action) {
  var c = $('toastContainer');
  var card = el('div', 'toast-card');
  card.innerHTML = icon(iconName || 'info');
  card.appendChild(el('span', 'toast-msg', msg));
  var removed = false;
  function dismiss() {
    if (removed) return; removed = true;
    card.style.opacity = '0'; card.style.transform = 'translateY(-8px)';
    setTimeout(function () { card.remove(); }, 220);
  }
  if (action) {
    var b = el('button', 'toast-action', action.label);
    b.addEventListener('click', function () { action.fn(); dismiss(); });
    card.appendChild(b);
  }
  var startX = 0, deltaX = 0, touching = false;
  card.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; deltaX = 0; touching = true; }, { passive: true });
  card.addEventListener('touchmove', function (e) {
    if (!touching) return;
    deltaX = e.touches[0].clientX - startX;
    card.style.transform = 'translateX(' + deltaX + 'px)';
    card.style.opacity = String(Math.max(.2, 1 - Math.abs(deltaX) / 160));
  }, { passive: true });
  card.addEventListener('touchend', function () {
    touching = false;
    if (Math.abs(deltaX) > 60) dismiss();
    else { card.style.transform = ''; card.style.opacity = ''; }
  });
  c.appendChild(card);
  setTimeout(dismiss, action ? 6000 : 3200);
}
function undoable(msgKey, restore) {
  toast(t(msgKey), 'trash', { label: t('undo'), fn: function () { restore(); toast(t('undone'), 'check'); } });
}
var confirmResolve = null;
function confirmDlg(title, desc) {
  return new Promise(function (res) {
    confirmResolve = res;
    $('confirmTitle').textContent = title;
    $('confirmDesc').textContent = desc;
    $('confirmYes').textContent = t('delete');
    $('confirmNo').textContent = t('cancel');
    $('confirmDialog').classList.add('open');
  });
}
function closeConfirm(val) {
  $('confirmDialog').classList.remove('open');
  if (confirmResolve) { confirmResolve(val); confirmResolve = null; }
}
$('confirmYes').addEventListener('click', function () { closeConfirm(true); });
$('confirmNo').addEventListener('click', function () { closeConfirm(false); });

/* ============================== back button stack ============================== */
var backStack = [];
function updateBackButton() { try { if (!TG || !TG.BackButton) return; if (backStack.length) TG.BackButton.show(); else TG.BackButton.hide(); } catch (e) {} }
function pushBack(fn) { backStack.push(fn); updateBackButton(); }
function popBack() { backStack.pop(); updateBackButton(); }
try { if (TG && TG.BackButton) TG.BackButton.onClick(function () { var fn = backStack[backStack.length - 1]; if (fn) fn(); }); } catch (e) {}
function updateScrollLock() {
  var locked = state.sheetOpen || $('fullPlayer').classList.contains('open') || $('lyricsView').classList.contains('open') || $('gameView').classList.contains('open');
  document.body.classList.toggle('no-scroll', locked);
}

/* ============================== audio engine ============================== */
var audio = $('audioEngine');
audio.preload = state.hq ? 'auto' : 'metadata';
var audioCtx = null, analyser = null, freqData = null;
function ensureAudioGraph() {
  if (audioCtx) { if (audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} } return; }
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = .78;
    var src = audioCtx.createMediaElementSource(audio);
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) { audioCtx = null; analyser = null; freqData = null; }
}

/* ============================== library ============================== */
var songsAbort = null, reqSeq = 0;
function fetchSongs(reset) {
  if (reset && songsAbort) { try { songsAbort.abort(); } catch (e) {} }
  if (state.loading && !reset) return;
  if (reset) { state.page = 0; state.songs = []; state.hasMore = true; renderSkeletons(); }
  if (!state.hasMore) return;
  state.loading = true;
  var seq = ++reqSeq;
  if (state.page > 0) setStatus('spinner');
  var u = '/api/app/songs?page=' + state.page + '&limit=' + state.limit + '&sort=' + encodeURIComponent(state.sort);
  if (state.query) u += '&q=' + encodeURIComponent(state.query);
  if (state.genre !== 'all') u += '&genre=' + encodeURIComponent(state.genre);
  songsAbort = new AbortController();
  var timer = setTimeout(function () { try { songsAbort.abort(); } catch (e) {} }, 12000);
  fetch(u, { cache: 'no-store', signal: songsAbort.signal })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      if (seq !== reqSeq) return;
      if (!data || data.ok === false || !Array.isArray(data.songs)) throw new Error((data && data.error) || 'Bad response');
      var items = data.songs;
      if (items.length < state.limit) state.hasMore = false;
      state.songs = state.songs.concat(items);
      state.page++;
      renderLibrary(reset, items);
      setStatus(state.songs.length === 0 ? 'empty' : (state.hasMore ? 'idle' : 'end'));
      updateLibCount();
    })
    .catch(function (e) {
      if (seq !== reqSeq) return;
      console.error('Grove load error:', e);
      state.hasMore = false;
      if (state.songs.length === 0) setStatus('error'); else setStatus('idle');
      updateLibCount();
    })
    .finally(function () {
      clearTimeout(timer);
      if (seq === reqSeq) state.loading = false;
    });
}
function renderSkeletons() {
  var c = $('songList'); c.innerHTML = '';
  for (var i = 0; i < 8; i++) {
    var s = el('div', 'skel');
    s.appendChild(el('div', 'skel-cover'));
    var lines = el('div', 'skel-lines');
    lines.appendChild(el('div', 'skel-line'));
    lines.appendChild(el('div', 'skel-line short'));
    s.appendChild(lines);
    c.appendChild(s);
  }
  setStatus('idle');
}
function setStatus(kind) {
  var s = $('listStatus'); s.innerHTML = '';
  if (kind === 'spinner') { s.appendChild(el('div', 'spinner')); }
  else if (kind === 'error') {
    var box = el('div', 'empty-state');
    box.innerHTML = icon('alert');
    box.appendChild(el('p', '', t('loadError')));
    var b = el('button', 'retry-btn', t('retry'));
    b.addEventListener('click', function () { fetchSongs(true); });
    box.appendChild(b);
    s.appendChild(box);
  } else if (kind === 'empty') {
    var e2 = el('div', 'empty-state');
    e2.innerHTML = icon('music');
    e2.appendChild(el('p', '', (state.query || state.genre !== 'all') ? t('noResults') : t('noSongs')));
    s.appendChild(e2);
  } else if (kind === 'end') { s.textContent = '· · ·'; }
}
function updateLibCount() {
  $('libCount').textContent = state.songs.length ? t('tracks', { n: state.songs.length }) + (state.hasMore ? '+' : '') : '';
}
function renderLibrary(reset, items) {
  var c = $('songList');
  if (reset) c.innerHTML = '';
  var frag = document.createDocumentFragment();
  items.forEach(function (s) { frag.appendChild(songRow(s, 'library')); });
  c.appendChild(frag);
  highlightRows();
}
function fetchGenres() {
  fetch('/api/app/genres', { cache: 'no-store', signal: makeTimeout(8000) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      state.genres = (d && Array.isArray(d.genres)) ? d.genres : [];
      if (state.genre !== 'all' && state.genres.indexOf(state.genre) < 0) { state.genre = 'all'; store.set('gm_genre', 'all'); }
      renderChips();
    })
    .catch(function () { renderChips(); });
}
function renderChips() {
  var bar = $('chipsBar'); bar.innerHTML = '';
  function mk(id, label) {
    var c = el('button', 'chip' + (state.genre === id ? ' active' : ''), label);
    c.addEventListener('click', function () {
      if (state.genre === id) return;
      state.genre = id; store.set('gm_genre', id);
      renderChips(); fetchSongs(true); haptic('light');
    });
    bar.appendChild(c);
  }
  mk('all', t('all'));
  state.genres.forEach(function (g) { mk(g, g); });
}

/* ============================== song rows ============================== */
function songRow(song, ctx, index) {
  var row = el('div', 'song-item');
  row.dataset.id = String(song.id);
  if (ctx === 'queue' || ctx === 'playlist') row.dataset.k = String(index);
  if (state.currentSong && String(state.currentSong.id) === String(song.id)) row.classList.add('playing');

  var chk = el('div', 'song-checkbox'); chk.innerHTML = icon('check'); row.appendChild(chk);
  if (ctx === 'queue' || ctx === 'playlist') {
    var h = el('div', 'drag-handle'); h.innerHTML = icon('drag'); row.appendChild(h);
  }
  var cover = el('div', 'song-cover');
  var img = el('img'); img.loading = 'lazy'; img.alt = '';
  setCover(img, song);
  cover.appendChild(img);
  var wave = el('div', 'song-cover-wave'); wave.innerHTML = '<i></i><i></i><i></i>'; cover.appendChild(wave);
  row.appendChild(cover);

  var meta = el('div', 'song-meta');
  meta.appendChild(el('div', 'song-title', song.title || t('unknownTitle')));
  meta.appendChild(el('div', 'song-artist', song.artist || t('unknownArtist')));
  row.appendChild(meta);

  var dots = el('button', 'song-dots-btn'); dots.innerHTML = icon('dots'); dots.title = t('options');
  row.appendChild(dots);
  dots.addEventListener('click', function (e) { e.stopPropagation(); openSongSheet(song, ctx, index); });

  var pressTimer = null, longFired = false, sx = 0, sy = 0;
  row.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.song-dots-btn') || e.target.closest('.drag-handle')) return;
    longFired = false; sx = e.clientX; sy = e.clientY;
    if (ctx === 'library' || ctx === 'favorites') {
      pressTimer = setTimeout(function () { longFired = true; enterSelectMode(song); haptic('medium'); }, 480);
    }
  });
  row.addEventListener('pointermove', function (e) {
    if (pressTimer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(pressTimer); pressTimer = null; }
  });
  function cancelPress() { clearTimeout(pressTimer); pressTimer = null; }
  row.addEventListener('pointerup', cancelPress);
  row.addEventListener('pointercancel', cancelPress);
  row.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  row.addEventListener('click', function () {
    if (suppressClick || longFired) { longFired = false; return; }
    if (state.selectMode && (ctx === 'library' || ctx === 'favorites')) { toggleSelect(song, row); return; }
    if (ctx === 'queue') playFromQueue(index);
    else if (ctx === 'playlist') {
      var pl = findPlaylist(state.sheet && state.sheet.plId);
      if (pl) setQueueAndPlay(pl.songs, index);
    }
    else playSong(song);
  });
  return row;
}
function highlightRows() {
  var cur = state.currentSong ? String(state.currentSong.id) : null;
  document.querySelectorAll('.song-item').forEach(function (r) {
    r.classList.toggle('playing', !!cur && r.dataset.id === cur);
  });
}

/* ============================== multi-select ============================== */
function enterSelectMode(initial) {
  state.selectMode = true;
  document.body.classList.add('select-mode');
  state.selected.clear();
  if (initial) state.selected.add(String(initial.id));
  updateSelectUI();
  toast(t('selectMode'), 'check');
}
function exitSelectMode() {
  state.selectMode = false;
  document.body.classList.remove('select-mode');
  state.selected.clear();
  document.querySelectorAll('.song-checkbox.checked').forEach(function (c) { c.classList.remove('checked'); });
}
function toggleSelect(song, row) {
  var id = String(song.id);
  if (state.selected.has(id)) state.selected.delete(id); else state.selected.add(id);
  if (state.selected.size === 0) { exitSelectMode(); return; }
  updateSelectUI();
}
function updateSelectUI() {
  $('msCount').textContent = t('selected', { n: state.selected.size });
  document.querySelectorAll('#songList .song-item, #favSongList .song-item').forEach(function (r) {
    var chk = r.querySelector('.song-checkbox');
    if (chk) chk.classList.toggle('checked', state.selected.has(r.dataset.id));
  });
}
$('msCancel').addEventListener('click', exitSelectMode);
$('msSelectAll').addEventListener('click', function () {
  state.songs.forEach(function (s) { state.selected.add(String(s.id)); });
  updateSelectUI(); haptic('light');
});
$('msAddQueue').addEventListener('click', function () {
  var pool = state.songs.concat(state.favorites);
  var seen = new Set(), toAdd = [];
  pool.forEach(function (s) {
    var id = String(s.id);
    if (state.selected.has(id) && !seen.has(id)) { seen.add(id); toAdd.push(s); }
  });
  state.queue.push.apply(state.queue, toAdd);
  store.setJSON('gm_queue', state.queue);
  renderQueue();
  toast(t('queueAdded', { n: toAdd.length }), 'plus');
  haptic('success');
  exitSelectMode();
});

/* ============================== playback ============================== */
function playSong(song) {
  if (!song) return;
  ensureAudioGraph();
  var idx = -1;
  for (var i = 0; i < state.queue.length; i++) { if (String(state.queue[i].id) === String(song.id)) { idx = i; break; } }
  if (idx >= 0) { state.queueIndex = idx; state.currentSong = state.queue[idx]; }
  else {
    var at = state.queueIndex >= 0 ? state.queueIndex + 1 : 0;
    state.queue.splice(at, 0, song);
    state.queueIndex = at;
    state.currentSong = song;
  }
  store.setJSON('gm_queue', state.queue);
  startCurrent();
  renderQueue();
}
function playFromQueue(i) {
  if (i < 0 || i >= state.queue.length) return;
  ensureAudioGraph();
  state.queueIndex = i;
  state.currentSong = state.queue[i];
  startCurrent();
}
function setQueueAndPlay(songs, startIndex) {
  if (!songs || !songs.length) { toast(t('plEmptyOne'), 'alert'); return; }
  ensureAudioGraph();
  state.queue = songs.slice();
  store.setJSON('gm_queue', state.queue);
  playFromQueue(startIndex || 0);
  renderQueue();
}
function startCurrent() {
  var song = state.currentSong;
  if (!song) return;
  pendingSeek = 0;
  audio.src = '/audio/' + encodeURIComponent(song.file_id);
  audio.play().catch(function (e) { console.warn('play interrupted', e); });
  store.setJSON('gm_last', { id: song.id, t: 0 });
  updatePlayerUI(song);
  loadLyrics(song);
  haptic('light');
}
function togglePlay() {
  if (!state.currentSong) {
    if (state.queue.length) playFromQueue(0);
    else if (state.songs.length) playSong(state.songs[0]);
    return;
  }
  ensureAudioGraph();
  if (audio.paused) audio.play().catch(function () {});
  else audio.pause();
}
function playNext(auto) {
  var q = state.queue;
  if (!q.length) return;
  var idx;
  if (state.shuffle && q.length > 1) {
    do { idx = Math.floor(Math.random() * q.length); } while (idx === state.queueIndex);
  } else {
    idx = state.queueIndex + 1;
    if (idx >= q.length) {
      if (state.repeat === 'all' || !auto) idx = 0;
      else { state.isPlaying = false; updatePlayButtons(); return; }
    }
  }
  playFromQueue(idx);
}
function playPrev() {
  if (!state.queue.length) return;
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  var idx = state.queueIndex - 1;
  if (idx < 0) idx = state.queue.length - 1;
  playFromQueue(idx);
}
function updatePlayerUI(song) {
  $('miniTitle').textContent = song.title || t('unknownTitle');
  $('miniArtist').textContent = song.artist || t('unknownArtist');
  setCover($('miniCover'), song);
  $('miniPlayer').classList.add('active');
  $('playerTitle').textContent = song.title || t('unknownTitle');
  $('playerArtist').textContent = song.artist || t('unknownArtist');
  setCover($('playerCover'), song);
  setCover($('vinylArt'), song);
  $('lyricsTitle').textContent = song.title || t('unknownTitle');
  $('lyricsArtist').textContent = song.artist || t('unknownArtist');
  setCover($('lyricsThumb'), song);
  updateFavUI();
  updatePlayButtons();
  applyPlayerMode(state.playerMode);
  highlightRows();
  updateMediaSession(song);
}
function updatePlayButtons() {
  var ic = state.isPlaying ? 'pause' : 'play';
  $('ctrlPlay').innerHTML = icon(ic);
  $('miniPlayBtn').innerHTML = icon(ic);
  $('lyrPlay').innerHTML = icon(ic);
  $('vinylDisc').classList.toggle('spinning', state.isPlaying);
}
function updateFavUI() {
  var isFav = state.currentSong && state.favorites.some(function (f) { return String(f.id) === String(state.currentSong.id); });
  $('playerFavBtn').classList.toggle('active', !!isFav);
}
function updateMediaSession(song) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title || '', artist: song.artist || '', album: song.album || 'Grove Music',
      artwork: [{ src: coverFor(song) }]
    });
    navigator.mediaSession.setActionHandler('play', function () { audio.play().catch(function () {}); });
    navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
    navigator.mediaSession.setActionHandler('previoustrack', playPrev);
    navigator.mediaSession.setActionHandler('nexttrack', function () { playNext(false); });
  } catch (e) {}
}
function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  var mm = (h && m < 10 ? '0' : '') + m, ss = (s < 10 ? '0' : '') + s;
  return (h ? h + ':' : '') + mm + ':' + ss;
}
function paintSlider(slider, pct) {
  slider.style.background = 'linear-gradient(90deg,var(--primary) 0%,var(--accent) ' + pct + '%,rgba(255,255,255,.14) ' + pct + '%)';
}
function updateSeekUI() {
  var cur = audio.currentTime || 0, dur = audio.duration || 0;
  var pct = dur > 0 ? (cur / dur) * 100 : 0;
  $('miniProgressFill').style.width = pct + '%';
  if (!seeking) {
    $('seekSlider').value = String(Math.round(pct * 10));
    $('lyrSeek').value = String(Math.round(pct * 10));
    paintSlider($('seekSlider'), pct);
    paintSlider($('lyrSeek'), pct);
  }
  $('curTime').textContent = formatTime(cur);
  $('lyrCur').textContent = formatTime(cur);
  var rem = Math.max(0, dur - cur);
  $('durTime').textContent = '-' + formatTime(rem);
  $('lyrDur').textContent = '-' + formatTime(rem);
}
audio.addEventListener('play', function () { state.isPlaying = true; updatePlayButtons(); $('miniPlayer').classList.remove('buffering'); });
audio.addEventListener('pause', function () { state.isPlaying = false; updatePlayButtons(); });
audio.addEventListener('waiting', function () { $('miniPlayer').classList.add('buffering'); });
audio.addEventListener('canplay', function () { $('miniPlayer').classList.remove('buffering'); });
audio.addEventListener('ended', function () {
  if (game.active && !game.over) { finishGame(); return; }
  if (state.repeat === 'one') { audio.currentTime = 0; audio.play().catch(function () {}); return; }
  if (state.autoPlay) playNext(true);
  else { state.isPlaying = false; updatePlayButtons(); }
});
audio.addEventListener('error', function () {
  if (!state.currentSong) return;
  toast(t('playError'), 'alert');
  haptic('error');
  state.isPlaying = false;
  updatePlayButtons();
});
audio.addEventListener('timeupdate', function () { updateSeekUI(); syncLyrics(audio.currentTime || 0); });
audio.addEventListener('loadedmetadata', function () {
  if (pendingSeek > 0 && isFinite(audio.duration)) {
    try { audio.currentTime = Math.min(pendingSeek, Math.max(0, audio.duration - 2)); } catch (e) {}
    pendingSeek = 0;
  }
  updateSeekUI();
});
function wireSeek(slider) {
  slider.addEventListener('input', function () {
    seeking = true;
    var pct = Number(slider.value) / 10;
    paintSlider(slider, pct);
    if (audio.duration) {
      var tt = (pct / 100) * audio.duration;
      $('curTime').textContent = formatTime(tt);
      $('lyrCur').textContent = formatTime(tt);
    }
  });
  slider.addEventListener('change', function () {
    if (audio.duration) audio.currentTime = (Number(slider.value) / 1000) * audio.duration;
    seeking = false;
  });
}
wireSeek($('seekSlider'));
wireSeek($('lyrSeek'));

$('ctrlPlay').addEventListener('click', togglePlay);
$('miniPlayBtn').addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
$('lyrPlay').addEventListener('click', togglePlay);
$('ctrlNext').addEventListener('click', function () { playNext(false); });
$('lyrNext').addEventListener('click', function () { playNext(false); });
$('ctrlPrev').addEventListener('click', playPrev);
$('lyrPrev').addEventListener('click', playPrev);
$('ctrlShuffle').addEventListener('click', function () {
  state.shuffle = !state.shuffle;
  store.set('gm_shuffle', state.shuffle ? '1' : '0');
  this.classList.toggle('active', state.shuffle);
  haptic('light');
});
$('ctrlRepeat').addEventListener('click', function () {
  state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
  store.set('gm_repeat', state.repeat);
  this.classList.toggle('active', state.repeat !== 'off');
  this.innerHTML = icon(state.repeat === 'one' ? 'repeatOne' : 'repeat');
  haptic('light');
});
$('miniPlayer').addEventListener('click', openFullPlayer);
$('playerCloseBtn').addEventListener('click', closeFullPlayer);
$('playerMenuBtn').addEventListener('click', function () { if (state.currentSong) openSongSheet(state.currentSong, 'player'); });
function openFullPlayer() {
  if (!state.currentSong) return;
  $('fullPlayer').classList.add('open');
  updateScrollLock();
  pushBack(closeFullPlayer);
}
function closeFullPlayer() {
  $('fullPlayer').classList.remove('open');
  updateScrollLock();
  popBack();
}

/* ============================== visualizer ============================== */
function applyPlayerMode(mode) {
  state.playerMode = mode;
  store.set('gm_mode', mode);
  $('bassOrbWrap').style.display = mode === 'orb' ? 'flex' : 'none';
  $('vinylWrap').style.display = mode === 'vinyl' ? 'flex' : 'none';
  $('coverWrap').style.display = mode === 'cover' ? 'block' : 'none';
}
var orbT = 0;
function visualLoop() {
  requestAnimationFrame(visualLoop);
  if (!$('fullPlayer').classList.contains('open') || state.playerMode !== 'orb') return;
  orbT += .016;
  var scale = 1;
  if (analyser && freqData && state.isPlaying) {
    analyser.getByteFrequencyData(freqData);
    var bass = (freqData[1] + freqData[2] + freqData[3] + freqData[4]) / 4;
    scale = 1 + (bass / 255) * .3;
  } else if (state.isPlaying) scale = 1 + Math.sin(orbT * 3) * .06;
  else scale = 1 + Math.sin(orbT) * .015;
  $('bassOrb').style.transform = 'scale(' + scale.toFixed(3) + ')';
}

/* ============================== lyrics ============================== */
function loadLyrics(song) {
  var key = String(song.id);
  if (state.lyricsKey === key) return;
  state.lyricsKey = key;
  state.lyrics = [];
  state.lyricsActive = -1;
  state.lyricsPlain = false;
  $('lyricsBadge').textContent = '';
  var c = $('lyricsContent');
  c.innerHTML = '';
  var load = el('div', 'lyrics-empty-state');
  load.appendChild(el('div', 'spinner'));
  load.appendChild(el('p', '', t('lyrLoading')));
  c.appendChild(load);
  var u = '/api/app/lyrics?artist=' + encodeURIComponent(song.artist || '') + '&title=' + encodeURIComponent(song.title || '');
  fetch(u, { signal: makeTimeout(16000) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (state.lyricsKey !== key) return;
      if (d && d.lyrics) {
        if (d.synced) {
          state.lyrics = parseLRC(d.lyrics);
          $('lyricsBadge').textContent = t('lyrSynced');
          renderSyncedLyrics();
        } else {
          state.lyricsPlain = true;
          $('lyricsBadge').textContent = t('lyrPlain');
          renderPlainLyrics(d.lyrics);
        }
      } else renderLyricsMsg('lyrNotFound', 'lyrics');
    })
    .catch(function () { if (state.lyricsKey === key) renderLyricsMsg('lyrError', 'alert'); });
}
function renderLyricsMsg(key, ic) {
  var c = $('lyricsContent'); c.innerHTML = '';
  var box = el('div', 'lyrics-empty-state');
  box.innerHTML = icon(ic);
  box.appendChild(el('p', '', t(key)));
  c.appendChild(box);
}
function parseLRC(text) {
  var list = [];
  String(text).split('\n').forEach(function (line) {
    var re = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    var clean = line.replace(re, '').trim();
    if (!clean) return;
    var m;
    re.lastIndex = 0;
    while ((m = re.exec(line)) !== null) {
      var min = parseInt(m[1], 10), sec = parseInt(m[2], 10);
      var ms = m[3] ? parseInt((m[3] + '00').slice(0, 3), 10) : 0;
      list.push({ time: min * 60 + sec + ms / 1000, text: clean });
    }
  });
  return list.sort(function (a, b) { return a.time - b.time; });
}
var RTL_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
function renderSyncedLyrics() {
  var c = $('lyricsContent'); c.innerHTML = '';
  if (!state.lyrics.length) { renderLyricsMsg('lyrNotFound', 'lyrics'); return; }
  state.lyrics.forEach(function (item, i) {
    var div = el('div', 'lyrics-line ' + (RTL_RE.test(item.text) ? 'rtl' : 'ltr'), item.text);
    div.dataset.index = String(i);
    div.addEventListener('click', function () {
      ensureAudioGraph();
      audio.currentTime = Math.max(0, item.time - .15);
      audio.play().catch(function () {});
      lyricsUserScroll = 0;
    });
    c.appendChild(div);
  });
}
function renderPlainLyrics(text) {
  var c = $('lyricsContent'); c.innerHTML = '';
  String(text).split('\n').forEach(function (line) {
    if (!line.trim()) return;
    c.appendChild(el('div', 'lyrics-line plain ' + (RTL_RE.test(line) ? 'rtl' : 'ltr'), line));
  });
}
function syncLyrics(cur) {
  if (!state.lyrics.length || state.lyricsPlain) return;
  var idx = -1;
  for (var i = 0; i < state.lyrics.length; i++) {
    if (cur >= state.lyrics[i].time) idx = i; else break;
  }
  if (idx === state.lyricsActive) return;
  state.lyricsActive = idx;
  var lines = $('lyricsContent').querySelectorAll('.lyrics-line');
  lines.forEach(function (elm, i) {
    var on = i === idx;
    elm.classList.toggle('active', on);
    if (on && Date.now() > lyricsUserScroll) {
      try { elm.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { elm.scrollIntoView(); }
    }
  });
}
$('lyricsContent').addEventListener('touchstart', function () { lyricsUserScroll = Date.now() + 3000; }, { passive: true });
$('lyricsContent').addEventListener('wheel', function () { lyricsUserScroll = Date.now() + 3000; }, { passive: true });
function openLyrics() {
  if (!state.currentSong) { toast(t('gSelectSong'), 'alert'); return; }
  $('lyricsView').classList.add('open');
  updateScrollLock();
  pushBack(closeLyrics);
  if (state.lyricsActive >= 0) {
    var active = $('lyricsContent').querySelector('.lyrics-line.active');
    if (active) setTimeout(function () { try { active.scrollIntoView({ block: 'center' }); } catch (e) {} }, 80);
  }
}
function closeLyrics() {
  $('lyricsView').classList.remove('open');
  updateScrollLock();
  popBack();
}
$('openLyricsBtn').addEventListener('click', openLyrics);
$('miniLyricsBtn').addEventListener('click', function (e) { e.stopPropagation(); openLyrics(); });
$('lyricsCloseBtn').addEventListener('click', closeLyrics);

/* ============================== rhythm game ============================== */
var game = {
  active: false, paused: false, over: false,
  score: 0, combo: 0, best: parseInt(store.get('gm_game_best', '0'), 10) || 0,
  notes: [], raf: null, last: 0, lastSpawn: 0, speed: 300, spawnEvery: 520, newBest: false
};
var fbTimer = null;
function updateGameHud() {
  $('gameScore').textContent = t('gScore') + ': ' + game.score;
  $('gameCombo').textContent = t('gCombo') + ' x' + game.combo;
}
function clearNotes() {
  game.notes.forEach(function (n) { n.el.remove(); });
  game.notes = [];
  document.querySelectorAll('.game-note').forEach(function (n) { n.remove(); });
}
function startRhythmGame() {
  if (!state.currentSong) { toast(t('gSelectSong'), 'alert'); return; }
  ensureAudioGraph();
  $('gameView').classList.add('open');
  updateScrollLock();
  pushBack(exitGame);
  resetGameState();
  if (audio.paused) audio.play().catch(function () {});
  game.last = performance.now();
  game.lastSpawn = 0;
  game.raf = requestAnimationFrame(gameLoop);
}
function resetGameState() {
  if (game.raf) cancelAnimationFrame(game.raf);
  clearNotes();
  game.active = true; game.paused = false; game.over = false;
  game.score = 0; game.combo = 0; game.newBest = false;
  game.speed = 300; game.spawnEvery = 520;
  $('gameModal').classList.remove('open');
  updateGameHud();
}
function gameLoop(now) {
  if (!game.active || game.paused || game.over) return;
  var dt = Math.min(.05, (now - game.last) / 1000);
  game.last = now;
  game.spawnEvery = Math.max(340, 520 - game.score / 30);
  game.speed = 300 + Math.min(240, game.score / 40);
  if (now - game.lastSpawn > game.spawnEvery) { spawnNote(); game.lastSpawn = now; }
  var H = $('gameLanes').clientHeight, hitY = H - 30;
  for (var i = game.notes.length - 1; i >= 0; i--) {
    var n = game.notes[i];
    n.y += game.speed * dt;
    n.el.style.transform = 'translateY(' + n.y + 'px)';
    if (n.y > hitY + 50) {
      n.el.remove();
      game.notes.splice(i, 1);
      game.combo = 0;
      feedback(t('gMiss'), '#f87171');
      updateGameHud();
    }
  }
  game.raf = requestAnimationFrame(gameLoop);
}
function spawnNote() {
  var lane = Math.floor(Math.random() * 4);
  var laneEl = document.querySelector('.game-lane[data-lane="' + lane + '"]');
  if (!laneEl) return;
  var note = el('div', 'game-note');
  laneEl.appendChild(note);
  game.notes.push({ lane: lane, y: -30, el: note });
}
function feedback(text, color) {
  var fb = $('gameFeedback');
  fb.textContent = text;
  fb.style.color = color;
  fb.classList.add('show');
  clearTimeout(fbTimer);
  fbTimer = setTimeout(function () { fb.classList.remove('show'); }, 380);
}
function flashPad(lane) {
  var pad = document.querySelector('.game-pad[data-lane="' + lane + '"]');
  if (!pad) return;
  pad.classList.add('pressed');
  setTimeout(function () { pad.classList.remove('pressed'); }, 120);
}
function hitLane(lane) {
  if (!game.active || game.paused || game.over) return;
  var H = $('gameLanes').clientHeight, hitY = H - 30;
  var best = -1, bestDist = 1e9;
  for (var i = 0; i < game.notes.length; i++) {
    var n = game.notes[i];
    if (n.lane !== lane) continue;
    var d = Math.abs(n.y + 13 - hitY);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  if (best >= 0 && bestDist < 64) {
    var perfect = bestDist < 26;
    game.score += perfect ? 100 : 50;
    game.combo++;
    feedback(perfect ? t('gPerfect') + ' +100' : t('gGood') + ' +50', perfect ? '#34d399' : '#22d3ee');
    var note = game.notes[best];
    note.el.classList.add('hit');
    setTimeout(function () { note.el.remove(); }, 130);
    game.notes.splice(best, 1);
    haptic(perfect ? 'medium' : 'light');
    if (game.combo > 0 && game.combo % 10 === 0) haptic('success');
    updateGameHud();
  }
}
function gameBtn(ic, label, cls, fn) {
  var b = el('button', 'gm-btn' + (cls ? ' ' + cls : ''));
  b.innerHTML = icon(ic);
  b.appendChild(el('span', '', label));
  b.addEventListener('click', fn);
  return b;
}
function openGameModal(mode) {
  $('gameModalTitle').textContent = mode === 'result' ? t('gFinished') : t('gPaused');
  var stats = $('gameModalStats'); stats.innerHTML = '';
  if (mode === 'result') {
    stats.appendChild(el('div', 'gm-score', t('gScore') + ': ' + game.score));
    stats.appendChild(el('div', 'gm-best', (game.newBest ? t('gNewBest') + ' ' : t('gBest') + ': ') + game.best));
  }
  var btns = $('gameModalButtons'); btns.innerHTML = '';
  if (mode === 'pause') {
    btns.appendChild(gameBtn('play', t('gResume'), 'primary', resumeGame));
    btns.appendChild(gameBtn('refresh', t('gRestart'), '', restartGame));
    btns.appendChild(gameBtn('x', t('gExit'), '', exitGame));
  } else {
    btns.appendChild(gameBtn('refresh', t('gRestart'), 'primary', restartGame));
    btns.appendChild(gameBtn('x', t('gExit'), '', exitGame));
  }
  $('gameModal').classList.add('open');
}
function pauseGame() {
  if (!game.active || game.over) return;
  game.paused = true;
  audio.pause();
  openGameModal('pause');
}
function resumeGame() {
  game.paused = false;
  $('gameModal').classList.remove('open');
  audio.play().catch(function () {});
  game.last = performance.now();
  game.raf = requestAnimationFrame(gameLoop);
}
function restartGame() {
  resetGameState();
  try { audio.currentTime = 0; } catch (e) {}
  audio.play().catch(function () {});
  game.last = performance.now();
  game.raf = requestAnimationFrame(gameLoop);
}
function finishGame() {
  game.over = true;
  if (game.raf) cancelAnimationFrame(game.raf);
  game.newBest = game.score > game.best;
  if (game.newBest) { game.best = game.score; store.set('gm_game_best', String(game.best)); }
  haptic(game.newBest ? 'success' : 'warning');
  openGameModal('result');
}
function exitGame() {
  game.active = false; game.paused = false; game.over = false;
  if (game.raf) cancelAnimationFrame(game.raf);
  clearNotes();
  $('gameView').classList.remove('open');
  $('gameModal').classList.remove('open');
  updateScrollLock();
  popBack();
  if (state.currentSong && audio.paused && !audio.ended) audio.play().catch(function () {});
}
document.querySelectorAll('.game-pad').forEach(function (pad) {
  var lane = parseInt(pad.dataset.lane, 10);
  pad.addEventListener('pointerdown', function (e) { e.preventDefault(); flashPad(lane); hitLane(lane); });
});
document.querySelectorAll('.game-lane').forEach(function (laneEl) {
  laneEl.addEventListener('pointerdown', function () { hitLane(parseInt(laneEl.dataset.lane, 10)); });
});
$('openGameBtn').addEventListener('click', startRhythmGame);
$('gamePauseBtn').addEventListener('click', pauseGame);
window.addEventListener('keydown', function (e) {
  if (game.active && !game.paused && !game.over) {
    var map = { '1': 0, '2': 1, '3': 2, '4': 3, d: 0, f: 1, j: 2, k: 3, D: 0, F: 1, J: 2, K: 3 };
    if (e.key in map) { e.preventDefault(); flashPad(map[e.key]); hitLane(map[e.key]); return; }
    if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); pauseGame(); return; }
  }
  if (e.key === 'Escape') { var fn = backStack[backStack.length - 1]; if (fn) fn(); }
});

/* ============================== favorites ============================== */
function isFav(song) { return state.favorites.some(function (f) { return String(f.id) === String(song.id); }); }
function toggleFavorite(song) {
  if (isFav(song)) {
    var idx = state.favorites.findIndex(function (f) { return String(f.id) === String(song.id); });
    var removed = state.favorites.splice(idx, 1)[0];
    store.setJSON('gm_favorites', state.favorites);
    renderFavorites();
    updateFavUI();
    undoable('removedFav', function () {
      state.favorites.splice(Math.min(idx, state.favorites.length), 0, removed);
      store.setJSON('gm_favorites', state.favorites);
      renderFavorites(); updateFavUI();
    });
  } else {
    state.favorites.push(song);
    store.setJSON('gm_favorites', state.favorites);
    renderFavorites();
    updateFavUI();
    toast(t('addedFav'), 'heartFill');
    haptic('success');
  }
}
function renderFavorites() {
  var c = $('favSongList'); c.innerHTML = '';
  if (!state.favorites.length) {
    var box = el('div', 'empty-state');
    box.innerHTML = icon('heart');
    box.appendChild(el('p', '', t('favEmpty')));
    c.appendChild(box);
    return;
  }
  state.favorites.forEach(function (s) { c.appendChild(songRow(s, 'favorites')); });
  highlightRows();
}
$('playerFavBtn').addEventListener('click', function () { if (state.currentSong) toggleFavorite(state.currentSong); });

/* ============================== playlists ============================== */
function findPlaylist(id) {
  if (!id) return null;
  for (var i = 0; i < state.playlists.length; i++) if (state.playlists[i].id === id) return state.playlists[i];
  return null;
}
function persistPlaylists() { store.setJSON('gm_playlists', state.playlists); }
function createPlaylist(name) {
  name = String(name || '').trim().slice(0, 60);
  if (!name) return null;
  if (state.playlists.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); })) {
    toast(t('plExists'), 'alert'); return null;
  }
  var pl = { id: 'pl_' + Date.now(), name: name, songs: [], created: Date.now() };
  state.playlists.push(pl);
  persistPlaylists();
  renderPlaylists();
  toast(t('plCreated'), 'playlist');
  haptic('success');
  return pl;
}
function addSongToPlaylist(pl, song) {
  if (pl.songs.some(function (s) { return String(s.id) === String(song.id); })) {
    toast(t('plAlready'), 'alert'); return;
  }
  pl.songs.push(song);
  persistPlaylists();
  renderPlaylists();
  toast(t('plAdded', { name: pl.name }), 'playlist');
  haptic('success');
}
function renderPlaylists() {
  var c = $('playlistsContainer'); c.innerHTML = '';
  if (!state.playlists.length) {
    var box = el('div', 'empty-state');
    box.innerHTML = icon('playlist');
    box.appendChild(el('p', '', t('plEmpty')));
    c.appendChild(box);
    return;
  }
  state.playlists.forEach(function (pl) {
    var card = el('div', 'pl-item-card');
    var info = el('div', 'pl-item-info');
    var ic = el('div', 'pl-item-icon'); ic.innerHTML = icon('playlist'); info.appendChild(ic);
    var txt = el('div');
    txt.appendChild(el('div', 'pl-item-name', pl.name));
    txt.appendChild(el('div', 'pl-item-count', t('plSongs', { n: pl.songs.length })));
    info.appendChild(txt);
    card.appendChild(info);
    var actions = el('div', 'pl-item-actions');
    var playB = el('button', 'icon-btn'); playB.innerHTML = icon('play'); playB.title = t('plPlayAll');
    var renB = el('button', 'icon-btn'); renB.innerHTML = icon('edit'); renB.title = t('plRename');
    var delB = el('button', 'icon-btn danger'); delB.innerHTML = icon('trash'); delB.title = t('plDelete');
    actions.appendChild(playB); actions.appendChild(renB); actions.appendChild(delB);
    card.appendChild(actions);
    card.addEventListener('click', function () { openPlaylistDetail(pl.id); });
    playB.addEventListener('click', function (e) { e.stopPropagation(); setQueueAndPlay(pl.songs, 0); });
    renB.addEventListener('click', function (e) { e.stopPropagation(); renamePlaylist(pl); });
    delB.addEventListener('click', function (e) { e.stopPropagation(); deletePlaylist(pl); });
    c.appendChild(card);
  });
}
function renamePlaylist(pl) {
  openPrompt('plRename', 'plRenamePh', pl.name).then(function (v) {
    if (!v) return;
    if (state.playlists.some(function (p) { return p.id !== pl.id && p.name.toLowerCase() === v.toLowerCase(); })) {
      toast(t('plExists'), 'alert'); return;
    }
    pl.name = v;
    persistPlaylists();
    renderPlaylists();
    if (state.sheetOpen && state.sheet && state.sheet.type === 'playlist') buildSheet();
    toast(t('plRenamed'), 'edit');
  });
}
function deletePlaylist(pl) {
  confirmDlg(t('confirmTitle'), t('confirmDeletePl')).then(function (ok) {
    if (!ok) return;
    var idx = state.playlists.indexOf(pl);
    state.playlists.splice(idx, 1);
    persistPlaylists();
    renderPlaylists();
    if (state.sheetOpen) closeSheet();
    undoable('plDeleted', function () {
      state.playlists.splice(Math.min(idx, state.playlists.length), 0, pl);
      persistPlaylists(); renderPlaylists();
    });
  });
}
var plNewInput = $('plNewInput'), plCreateBtn = $('plCreateBtn');
plNewInput.addEventListener('input', function () { plCreateBtn.classList.toggle('active', plNewInput.value.trim().length > 0); });
plCreateBtn.addEventListener('click', function () {
  var pl = createPlaylist(plNewInput.value);
  if (pl) { plNewInput.value = ''; plCreateBtn.classList.remove('active'); }
});
plNewInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') plCreateBtn.click(); });

/* ============================== queue ============================== */
function renderQueue() {
  var c = $('queueList'); c.innerHTML = '';
  var badge = $('navQueueBadge');
  badge.textContent = String(state.queue.length);
  badge.classList.toggle('show', state.queue.length > 0);
  if (!state.queue.length) {
    var box = el('div', 'empty-state');
    box.innerHTML = icon('queue');
    box.appendChild(el('p', '', t('queueEmpty')));
    c.appendChild(box);
    return;
  }
  state.queue.forEach(function (s, i) { c.appendChild(songRow(s, 'queue', i)); });
  highlightRows();
}
$('clearQueueBtn').addEventListener('click', function () {
  if (!state.queue.length) return;
  confirmDlg(t('confirmTitle'), t('confirmClearQueue')).then(function (ok) {
    if (!ok) return;
    var snapshot = state.queue.slice();
    state.queue = [];
    state.queueIndex = -1;
    store.setJSON('gm_queue', state.queue);
    renderQueue();
    undoable('queueCleared', function () {
      state.queue = snapshot;
      state.queueIndex = state.currentSong ? snapshot.indexOf(state.currentSong) : -1;
      store.setJSON('gm_queue', state.queue);
      renderQueue();
    });
  });
});
function removeFromQueue(index) {
  var removed = state.queue.splice(index, 1)[0];
  if (index < state.queueIndex) state.queueIndex--;
  else if (index === state.queueIndex) state.queueIndex = Math.min(state.queueIndex, state.queue.length - 1);
  store.setJSON('gm_queue', state.queue);
  renderQueue();
  undoable('queueRemove', function () {
    state.queue.splice(Math.min(index, state.queue.length), 0, removed);
    if (state.currentSong && String(removed.id) === String(state.currentSong.id)) state.queueIndex = index;
    else if (index <= state.queueIndex) state.queueIndex++;
    store.setJSON('gm_queue', state.queue);
    renderQueue();
  });
}

/* ============================== drag reorder ============================== */
function attachReorder(container, getItems, commit) {
  container.addEventListener('pointerdown', function (e) {
    var handle = e.target.closest('.drag-handle');
    if (!handle || !container.contains(handle)) return;
    var row = handle.closest('.song-item');
    if (!row) return;
    e.preventDefault();
    var items = getItems();
    if (items.length < 2) return;
    var rect = row.getBoundingClientRect();
    var offsetY = e.clientY - rect.top;
    var ghost = row.cloneNode(true);
    ghost.className = 'song-item drag-ghost';
    ghost.style.width = rect.width + 'px';
    ghost.style.left = rect.left + 'px';
    ghost.style.top = rect.top + 'px';
    document.body.appendChild(ghost);
    row.classList.add('drag-src');
    haptic('light');
    var moved = false;
    var scroller = container.closest('.sheet-content');
    function move(ev) {
      moved = true;
      ghost.style.top = (ev.clientY - offsetY) + 'px';
      if (ev.clientY < 90) { if (scroller) scroller.scrollBy(0, -10); else window.scrollBy(0, -10); }
      else if (ev.clientY > window.innerHeight - 90) { if (scroller) scroller.scrollBy(0, 10); else window.scrollBy(0, 10); }
      var under = document.elementFromPoint(ev.clientX, ev.clientY);
      var target = under && under.closest ? under.closest('.song-item') : null;
      if (!target || target === row || !container.contains(target) || target.classList.contains('drag-src')) return;
      var tr = target.getBoundingClientRect();
      var before = ev.clientY < tr.top + tr.height / 2;
      container.insertBefore(row, before ? target : target.nextSibling);
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      ghost.remove();
      row.classList.remove('drag-src');
      if (moved) {
        var order = Array.prototype.map.call(container.querySelectorAll('.song-item'), function (r) { return parseInt(r.dataset.k, 10); });
        var next = order.map(function (i) { return items[i]; }).filter(Boolean);
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 80);
        commit(next);
      }
    }
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}
attachReorder($('queueList'), function () { return state.queue; }, function (next) {
  var cur = state.currentSong;
  state.queue = next;
  state.queueIndex = cur ? next.indexOf(cur) : -1;
  store.setJSON('gm_queue', next);
  renderQueue();
});

/* ============================== sheets ============================== */
function openSheet(sheet) {
  state.sheet = sheet;
  buildSheet();
  if (!state.sheetOpen) {
    state.sheetOpen = true;
    $('sheetOverlay').classList.add('open');
    updateScrollLock();
    pushBack(closeSheet);
  }
}
function closeSheet() {
  if (!state.sheetOpen) return;
  state.sheetOpen = false;
  $('sheetOverlay').classList.remove('open');
  if (state.sheet && state.sheet.type === 'prompt' && state.sheet.resolve) {
    state.sheet.resolve(null);
  }
  state.sheet = null;
  updateScrollLock();
  popBack();
}
$('sheetCloseBtn').addEventListener('click', closeSheet);
$('sheetOverlay').addEventListener('click', function (e) { if (e.target === this) closeSheet(); });
function menuItem(ic, label, fn, danger) {
  var b = el('button', 'sheet-item' + (danger ? ' danger' : ''));
  b.innerHTML = icon(ic);
  b.appendChild(el('span', '', label));
  b.addEventListener('click', fn);
  return b;
}
function buildSheet() {
  var s = state.sheet;
  if (!s) return;
  var content = $('sheetContent');
  content.innerHTML = '';
  if (s.type === 'song') { $('sheetTitle').textContent = s.song.title || t('sheetTitle'); buildSongSheet(content, s); }
  else if (s.type === 'picker') { $('sheetTitle').textContent = t('addToPlaylist'); buildPicker(content, s); }
  else if (s.type === 'playlist') { var pl = findPlaylist(s.plId); $('sheetTitle').textContent = pl ? pl.name : t('plTitle'); buildPlaylistDetail(content, pl); }
  else if (s.type === 'settings') { $('sheetTitle').textContent = t('setTitle'); buildSettings(content); }
  else if (s.type === 'prompt') { $('sheetTitle').textContent = t(s.titleKey); buildPrompt(content, s); }
}
function openSongSheet(song, ctx, index) { openSheet({ type: 'song', song: song, ctx: ctx, index: index }); }
function buildSongSheet(content, s) {
  var song = s.song, ctx = s.ctx;
  content.appendChild(menuItem('play', t('playNow'), function () {
    if (ctx === 'queue') playFromQueue(s.index);
    else if (ctx === 'playlist') { var pl = findPlaylist(state.sheet && state.sheet.plId); if (pl) setQueueAndPlay(pl.songs, s.index); }
    else playSong(song);
    closeSheet();
  }));
  content.appendChild(menuItem('next', t('playNext'), function () {
    var at = state.queueIndex >= 0 ? state.queueIndex + 1 : 0;
    state.queue.splice(at, 0, song);
    store.setJSON('gm_queue', state.queue);
    renderQueue();
    toast(t('willNext'), 'next');
    closeSheet();
  }));
  content.appendChild(menuItem('plus', t('addQueue'), function () {
    state.queue.push(song);
    store.setJSON('gm_queue', state.queue);
    renderQueue();
    toast(t('addedQueue'), 'plus');
    closeSheet();
  }));
  content.appendChild(menuItem(isFav(song) ? 'heartFill' : 'heart', isFav(song) ? t('removeFav') : t('addFav'), function () {
    toggleFavorite(song); closeSheet();
  }));
  content.appendChild(menuItem('playlist', t('addToPlaylist'), function () {
    openSheet({ type: 'picker', song: song });
  }));
  if (ctx === 'library' || ctx === 'favorites') {
    content.appendChild(menuItem('check', t('select'), function () { closeSheet(); enterSelectMode(song); }));
  }
  if (ctx === 'queue') {
    content.appendChild(menuItem('trash', t('queueRemove'), function () { removeFromQueue(s.index); closeSheet(); }, true));
  }
  if (ctx === 'playlist') {
    content.appendChild(menuItem('trash', t('plRemoveSong'), function () {
      var pl = findPlaylist(state.sheet && state.sheet.plId);
      if (!pl) { closeSheet(); return; }
      var removed = pl.songs.splice(s.index, 1)[0];
      persistPlaylists(); renderPlaylists(); buildSheet();
      undoable('plRemoveSong', function () {
        pl.songs.splice(Math.min(s.index, pl.songs.length), 0, removed);
        persistPlaylists(); renderPlaylists();
        if (state.sheetOpen && state.sheet && state.sheet.type === 'playlist') buildSheet();
      });
    }, true));
  }
  if (song.channel_msg_id) {
    content.appendChild(menuItem('link', t('viewChannel'), function () {
      var u = 'https://t.me/Grove_street_music/' + song.channel_msg_id;
      if (TG && TG.openTelegramLink) TG.openTelegramLink(u); else window.open(u, '_blank');
      closeSheet();
    }));
  }
  content.appendChild(menuItem('send', t('sendPV'), function () { sendToTelegram(song); closeSheet(); }));
}
function buildPicker(content, s) {
  state.playlists.forEach(function (pl) {
    content.appendChild(menuItem('playlist', pl.name + '  ·  ' + t('plSongs', { n: pl.songs.length }), function () {
      addSongToPlaylist(pl, s.song);
      closeSheet();
    }));
  });
  content.appendChild(menuItem('plus', t('plNew'), function () {
    var song = s.song;
    openPrompt('plNew', 'plNewPh', '').then(function (v) {
      if (!v) return;
      var pl = createPlaylist(v);
      if (pl) { addSongToPlaylist(pl, song); closeSheet(); }
    });
  }));
  if (!state.playlists.length) {
    var hint = el('div', 'empty-state');
    hint.innerHTML = icon('playlist');
    hint.appendChild(el('p', '', t('plFirst')));
    content.insertBefore(hint, content.firstChild);
  }
}
function openPlaylistDetail(plId) { openSheet({ type: 'playlist', plId: plId }); }
function buildPlaylistDetail(content, pl) {
  if (!pl) { closeSheet(); return; }
  var head = el('div', 'pl-detail-head');
  var playAll = el('button', 'pl-detail-btn primary'); playAll.innerHTML = icon('play'); playAll.appendChild(el('span', '', t('plPlayAll')));
  var ren = el('button', 'pl-detail-btn'); ren.innerHTML = icon('edit'); ren.appendChild(el('span', '', t('plRename')));
  var del = el('button', 'pl-detail-btn danger'); del.innerHTML = icon('trash'); del.appendChild(el('span', '', t('delete')));
  head.appendChild(playAll); head.appendChild(ren); head.appendChild(del);
  content.appendChild(head);
  playAll.addEventListener('click', function () { setQueueAndPlay(pl.songs, 0); closeSheet(); });
  ren.addEventListener('click', function () { renamePlaylist(pl); });
  del.addEventListener('click', function () { deletePlaylist(pl); });
  var list = el('div');
  content.appendChild(list);
  if (!pl.songs.length) {
    var box = el('div', 'empty-state');
    box.innerHTML = icon('music');
    box.appendChild(el('p', '', t('plEmptyOne')));
    list.appendChild(box);
    return;
  }
  pl.songs.forEach(function (s, i) { list.appendChild(songRow(s, 'playlist', i)); });
  highlightRows();
  attachReorder(list, function () { return pl.songs; }, function (next) {
    pl.songs = next;
    persistPlaylists();
    renderPlaylists();
    buildSheet();
  });
}
function openPrompt(titleKey, phKey, initial) {
  return new Promise(function (resolve) {
    openSheet({ type: 'prompt', titleKey: titleKey, phKey: phKey, initial: initial || '', resolve: resolve });
  });
}
function buildPrompt(content, s) {
  var input = el('input', 'prompt-input');
  input.type = 'text';
  input.maxLength = 60;
  input.placeholder = t(s.phKey);
  input.value = s.initial;
  content.appendChild(input);
  var actions = el('div', 'prompt-actions');
  var save = el('button', 'prompt-btn primary', t('save'));
  var cancel = el('button', 'prompt-btn', t('cancel'));
  actions.appendChild(save); actions.appendChild(cancel);
  content.appendChild(actions);
  function done(val) {
    var res = s.resolve;
    s.resolve = null;
    closeSheet();
    if (res) res(val);
  }
  save.addEventListener('click', function () {
    var v = input.value.trim();
    if (!v) { input.focus(); return; }
    done(v);
  });
  cancel.addEventListener('click', function () { done(null); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') save.click(); });
  setTimeout(function () { input.focus(); }, 120);
}

/* ============================== settings ============================== */
var THEMES = [
  { id: 'violet', key: 'thViolet', c1: '#a855f7', c2: '#ec4899', bg: '#0a0714' },
  { id: 'midnight', key: 'thMidnight', c1: '#3b82f6', c2: '#60a5fa', bg: '#04070f' },
  { id: 'neon', key: 'thNeon', c1: '#10b981', c2: '#06b6d4', bg: '#040a08' },
  { id: 'rose', key: 'thRose', c1: '#f43f5e', c2: '#fb7185', bg: '#0e060b' },
  { id: 'sunset', key: 'thSunset', c1: '#f97316', c2: '#fbbf24', bg: '#0f0804' }
];
var MODES = [
  { id: 'orb', key: 'pmOrb', ic: 'music' },
  { id: 'vinyl', key: 'pmVinyl', ic: 'refresh' },
  { id: 'cover', key: 'pmCover', ic: 'playlist' }
];
var LANGS = [
  { id: 'fa', label: '🇮🇷 فارسی' },
  { id: 'en', label: '🇬🇧 English' },
  { id: 'ru', label: '🇷 Русский' },
  { id: 'ar', label: '🇸 العربية' }
];
function applyTheme(id) {
  state.theme = id;
  store.set('gm_theme', id);
  document.body.setAttribute('data-theme', id);
  var th = THEMES.filter(function (x) { return x.id === id; })[0];
  try { if (TG && th) { if (TG.setHeaderColor) TG.setHeaderColor(th.bg); if (TG.setBackgroundColor) TG.setBackgroundColor(th.bg); } } catch (e) {}
}
function switchRow(labelKey, value, onChange) {
  var row = el('div', 'set-row');
  row.appendChild(el('span', 'set-label', t(labelKey)));
  var sw = el('button', 'switch' + (value ? ' on' : ''));
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-checked', String(value));
  sw.appendChild(el('span', 'knob'));
  row.appendChild(sw);
  row.addEventListener('click', function () { onChange(!value); haptic('light'); });
  return row;
}
function buildSettings(content) {
  var tabs = el('div', 'set-tabs');
  [['theme', 'tabTheme'], ['player', 'tabPlayer'], ['options', 'tabOptions'], ['lang', 'tabLang']].forEach(function (pair) {
    var b = el('button', 'set-tab' + (state.settingsTab === pair[0] ? ' active' : ''), t(pair[1]));
    b.addEventListener('click', function () { state.settingsTab = pair[0]; buildSheet(); });
    tabs.appendChild(b);
  });
  content.appendChild(tabs);
  var pane = el('div');
  content.appendChild(pane);
  if (state.settingsTab === 'theme') {
    THEMES.forEach(function (th) {
      var row = el('div', 'set-row');
      var label = el('span', 'set-label');
      var sw = el('span', 'swatch');
      sw.style.background = 'linear-gradient(135deg,' + th.c1 + ',' + th.c2 + ')';
      label.appendChild(sw);
      label.appendChild(el('span', '', t(th.key)));
      row.appendChild(label);
      if (state.theme === th.id) { var ck = el('span', 'check'); ck.innerHTML = icon('check'); row.appendChild(ck); }
      row.addEventListener('click', function () {
        applyTheme(th.id);
        toast(t('themeChanged'), 'check');
        buildSheet();
      });
      pane.appendChild(row);
    });
  } else if (state.settingsTab === 'player') {
    MODES.forEach(function (m) {
      var row = el('div', 'set-row');
      var label = el('span', 'set-label');
      label.innerHTML = icon(m.ic);
      label.appendChild(el('span', '', t(m.key)));
      row.appendChild(label);
      if (state.playerMode === m.id) { var ck = el('span', 'check'); ck.innerHTML = icon('check'); row.appendChild(ck); }
      row.addEventListener('click', function () {
        applyPlayerMode(m.id);
        toast(t('modeChanged'), 'check');
        buildSheet();
      });
      pane.appendChild(row);
    });
  } else if (state.settingsTab === 'options') {
    pane.appendChild(switchRow('haptics', state.haptics, function (v) {
      state.haptics = v; store.set('gm_haptics', v ? '1' : '0'); buildSheet();
    }));
    pane.appendChild(switchRow('autoPlay', state.autoPlay, function (v) {
      state.autoPlay = v; store.set('gm_autoplay', v ? '1' : '0'); buildSheet();
    }));
    pane.appendChild(switchRow('hq', state.hq, function (v) {
      state.hq = v; store.set('gm_hq', v ? '1' : '0'); audio.preload = v ? 'auto' : 'metadata'; buildSheet();
    }));
  } else {
    LANGS.forEach(function (l) {
      var row = el('div', 'set-row');
      row.appendChild(el('span', 'set-label', l.label));
      if (lang === l.id) { var ck = el('span', 'check'); ck.innerHTML = icon('check'); row.appendChild(ck); }
      row.addEventListener('click', function () { setLang(l.id); });
      pane.appendChild(row);
    });
  }
}
function setLang(code) {
  if (!I18N[code]) return;
  lang = code;
  store.set('gm_lang', code);
  applyI18n();
  renderChips();
  renderPlaylists();
  renderQueue();
  renderFavorites();
  updateLibCount();
  if (state.songs.length === 0 && !state.loading) setStatus(state.hasMore ? 'idle' : 'empty');
  if (state.sheetOpen) buildSheet();
  updateGameHud();
  toast(t('langChanged'), 'check');
  haptic('success');
  fetch('/api/app/lang', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Init-Data': initDataHeader() },
    body: JSON.stringify({ lang: code, userId: TG_USER ? TG_USER.id : undefined })
  }).catch(function () {});
}
$('settingsBtn').addEventListener('click', function () { openSheet({ type: 'settings' }); });

/* ============================== send to telegram ============================== */
function sendToTelegram(song) {
  if (!TG || !TG.initData) { toast(t('openInTg'), 'alert'); return; }
  toast(t('sending'), 'send');
  fetch('/api/app/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Init-Data': initDataHeader() },
    body: JSON.stringify({ fileId: song.file_id })
  })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok) { toast(t('sent'), 'check'); haptic('success'); }
      else { toast(t('sendError'), 'alert'); haptic('error'); }
    })
    .catch(function () { toast(t('connError'), 'alert'); haptic('error'); });
}
$('playerSendBtn').addEventListener('click', function () { if (state.currentSong) sendToTelegram(state.currentSong); });

/* ============================== tabs / search / scroll ============================== */
document.querySelectorAll('.nav-item').forEach(function (nav) {
  nav.addEventListener('click', function () {
    document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.remove('active'); });
    nav.classList.add('active');
    var tabId = nav.dataset.tab;
    state.activeTab = tabId;
    exitSelectMode();
    document.querySelectorAll('.tab-view').forEach(function (v) { v.classList.remove('active'); });
    $(tabId).classList.add('active');
    var isLib = tabId === 'tabLibrary';
    $('chipsBar').style.display = isLib ? 'flex' : 'none';
    $('libToolbar').style.display = isLib ? 'flex' : 'none';
    if (tabId === 'tabFavorites') renderFavorites();
    if (tabId === 'tabPlaylists') renderPlaylists();
    if (tabId === 'tabQueue') renderQueue();
    haptic('light');
  });
});
var searchInput = $('searchInput'), searchClear = $('searchClear'), searchTimer = null;
searchInput.addEventListener('input', function () {
  var val = searchInput.value;
  searchClear.classList.toggle('show', val.length > 0);
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () { state.query = val.trim(); fetchSongs(true); }, 380);
});
searchInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { clearTimeout(searchTimer); state.query = searchInput.value.trim(); fetchSongs(true); }
});
searchClear.addEventListener('click', function () {
  searchInput.value = '';
  searchClear.classList.remove('show');
  state.query = '';
  fetchSongs(true);
});
$('sortSelect').addEventListener('change', function () {
  state.sort = this.value;
  store.set('gm_sort', state.sort);
  fetchSongs(true);
});
$('refreshBtn').addEventListener('click', function () {
  toast(t('refreshed'), 'refresh');
  fetchSongs(true);
  fetchGenres();
});
window.addEventListener('scroll', function () {
  if (state.activeTab !== 'tabLibrary' || state.loading || !state.hasMore) return;
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 700) fetchSongs(false);
}, { passive: true });

/* ============================== static icons / init ============================== */
function paintStaticIcons() {
  document.querySelectorAll('[data-ic]').forEach(function (elm) { elm.innerHTML = ICONS[elm.getAttribute('data-ic')] || ''; });
  $('refreshBtn').innerHTML = icon('refresh');
  $('settingsBtn').innerHTML = icon('settings');
  $('searchIcon').innerHTML = ICONS.search;
  $('searchClear').innerHTML = icon('x');
  $('miniLyricsBtn').innerHTML = icon('lyrics');
  $('playerCloseBtn').innerHTML = icon('chevDown');
  $('playerMenuBtn').innerHTML = icon('dots');
  $('lyricsCloseBtn').innerHTML = icon('x');
  $('sheetCloseBtn').innerHTML = icon('x');
  $('gamePauseBtn').innerHTML = icon('pause');
  $('ctrlShuffle').innerHTML = icon('shuffle');
  $('ctrlPrev').innerHTML = icon('prev');
  $('ctrlNext').innerHTML = icon('next');
  $('ctrlRepeat').innerHTML = icon(state.repeat === 'one' ? 'repeatOne' : 'repeat');
  $('ctrlShuffle').classList.toggle('active', state.shuffle);
  $('ctrlRepeat').classList.toggle('active', state.repeat !== 'off');
  $('lyrPrev').innerHTML = icon('prev');
  $('lyrNext').innerHTML = icon('next');
}
function loadServerLang() {
  if (!TG_USER) return;
  fetch('/api/app/lang?userId=' + encodeURIComponent(TG_USER.id), { cache: 'no-store', signal: makeTimeout(6000) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.lang && I18N[d.lang] && d.lang !== lang) {
        lang = d.lang;
        store.set('gm_lang', lang);
        applyI18n();
        renderChips(); renderPlaylists(); renderQueue(); renderFavorites(); updateLibCount();
      }
    })
    .catch(function () {});
}
function restoreLast() {
  var last = store.getJSON('gm_last', null);
  if (!last || last.id == null) return;
  for (var i = 0; i < state.queue.length; i++) {
    if (String(state.queue[i].id) === String(last.id)) {
      state.queueIndex = i;
      state.currentSong = state.queue[i];
      pendingSeek = Number(last.t) || 0;
      audio.src = '/audio/' + encodeURIComponent(state.currentSong.file_id);
      updatePlayerUI(state.currentSong);
      loadLyrics(state.currentSong);
      break;
    }
  }
}
setInterval(function () {
  if (state.currentSong && state.isPlaying) {
    store.setJSON('gm_last', { id: state.currentSong.id, t: audio.currentTime || 0 });
  }
}, 5000);

paintStaticIcons();
applyTheme(state.theme);
applyI18n();
$('sortSelect').value = state.sort;
renderChips();
renderPlaylists();
renderQueue();
renderFavorites();
updateGameHud();
updatePlayButtons();
applyPlayerMode(state.playerMode);
restoreLast();
fetchGenres();
fetchSongs(true);
loadServerLang();
visualLoop();
})();
</script>
</body>
</html>`;
}
