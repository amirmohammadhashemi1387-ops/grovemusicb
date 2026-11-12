// ============================================================================
// Grove Music Bot — miniapp.js (Mini App Backend & Frontend)
// ============================================================================

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const buildChannelLink = id => 'https://t.me/Grove_street_music/' + id;
const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }
});

async function tgApiLocal(m, p, env) {
  const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + m, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p)
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || m + ' failed');
  return d;
}

function sanitizeKeyboard(kb, isChannel) {
  const out = [];
  for (const row of (kb && kb.inline_keyboard) || []) {
    const r = [];
    for (const b of row) {
      if (!b || !b.text) continue;
      const c = { text: b.text };
      if (b.url) c.url = b.url;
      else if (b.callback_data) c.callback_data = b.callback_data;
      else if (b.web_app) c.web_app = b.web_app;
      else continue;
      if (['primary', 'danger', 'success'].includes(b.style)) c.style = b.style;
      r.push(c);
    }
    if (r.length) out.push(r);
  }
  return { inline_keyboard: out };
}
const btn = (text, extra = {}, style = 'primary') => Object.assign({ text, style }, extra);

export async function handleMiniApp(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;

  if (p === '/app' || p === '/app/') {
    return new Response(buildMiniAppHTML(), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  if (p.startsWith('/audio/')) {
    const fileId = decodeURIComponent(p.slice(7));
    try {
      const g = await tgApiLocal('getFile', { file_id: fileId }, env);
      if (!g.result || !g.result.file_path) return new Response('Not found', { status: 404 });
      const fUrl = 'https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + g.result.file_path;
      const h = {};
      const range = req.headers.get('range');
      if (range) h['range'] = range;
      const upstream = await fetch(fUrl, { headers: h });
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
          'Content-Length': upstream.headers.get('content-length') || '',
          'Content-Range': upstream.headers.get('content-range') || '',
          'Accept-Ranges': 'bytes',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    } catch (e) {
      return new Response('Audio stream error', { status: 500 });
    }
  }

  if (p === '/api/app/songs' && req.method === 'GET') {
    const page = Math.max(0, parseInt(url.searchParams.get('page') || '0', 10) || 0);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
    const genre = (url.searchParams.get('genre') || '').trim();
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const offset = page * limit;
    const params = [];
    let where = ' WHERE file_id IS NOT NULL';
    if (genre && genre.toLowerCase() !== 'all') {
      where += ' AND lower(COALESCE(genre, "")) LIKE ?';
      params.push('%' + genre.toLowerCase() + '%');
    }
    if (q) {
      where += ' AND (lower(COALESCE(title, "")) LIKE ? OR lower(COALESCE(artist, "")) LIKE ?)';
      params.push('%' + q.toLowerCase() + '%', '%' + q.toLowerCase() + '%');
    }

    try {
      // artwork_url was added after the original songs table in some deployments.
      // Try the extended schema first, then fall back for older D1 databases.
      let result;
      try {
        const sql = 'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url FROM songs' + where + ' ORDER BY rowid DESC LIMIT ? OFFSET ?';
        result = await env.MY_DB.prepare(sql).bind(...params, limit, offset).all();
      } catch (columnError) {
        const sql = 'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, NULL AS artwork_url FROM songs' + where + ' ORDER BY rowid DESC LIMIT ? OFFSET ?';
        result = await env.MY_DB.prepare(sql).bind(...params, limit, offset).all();
      }
      return json({ ok: true, page, limit, songs: result.results || [] });
    } catch (e) {
      console.error('Mini App songs API error:', e && e.message ? e.message : e);
      return json({ ok: false, page, limit, songs: [], error: 'Database query failed' }, 500);
    }
  }

  if (p === '/api/app/genres') {
    try {
      const { results } = await env.MY_DB.prepare('SELECT genre FROM songs WHERE genre IS NOT NULL AND genre != ""').all();
      const set = new Set();
      for (const r of (results || [])) {
        String(r.genre).split(/[,/]/).map(s => s.trim()).filter(Boolean).forEach(g => set.add(g));
      }
      return json({ genres: Array.from(set).slice(0, 30) });
    } catch (e) {
      return json({ genres: [] });
    }
  }

  if (p === '/api/app/lyrics') {
    const rawArtist = url.searchParams.get('artist') || '';
    const rawTitle = url.searchParams.get('title') || '';
    if (!rawArtist || !rawTitle) return json({ notFound: true, message: 'Lyrics not found' });

    const cleanTitle = rawTitle.replace(/\s*[\(\[][^\)\]]*(feat|ft|remix|slowed|speed|edit|prod|version)[^\)\]]*[\)\]]/gi, '').replace(/\s*-\s*.*$/, '').trim();
    const cleanArtist = rawArtist.replace(/\s*[\(\[][^\)\]]*(feat|ft)[^\)\]]*[\)\]]/gi, '').trim();

    try {
      const u = 'https://lrclib.net/api/get?artist_name=' + encodeURIComponent(cleanArtist) + '&track_name=' + encodeURIComponent(cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'GroveMusicBot/6.0' } });
      if (r.ok) {
        const d = await r.json();
        if (d && (d.syncedLyrics || d.plainLyrics)) {
          return json({ synced: !!d.syncedLyrics, lyrics: d.syncedLyrics || d.plainLyrics });
        }
      }
    } catch(e) {}

    try {
      const u = 'https://lrclib.net/api/search?q=' + encodeURIComponent(cleanArtist + ' ' + cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'GroveMusicBot/6.0' } });
      if (r.ok) {
        const list = await r.json();
        if (Array.isArray(list) && list.length > 0) {
          const item = list[0];
          if (item.syncedLyrics || item.plainLyrics) {
            return json({ synced: !!item.syncedLyrics, lyrics: item.syncedLyrics || item.plainLyrics });
          }
        }
      }
    } catch(e) {}

    try {
      const u = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(cleanArtist) + '/' + encodeURIComponent(cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500) });
      if (r.ok) {
        const d = await r.json();
        if (d && d.lyrics) return json({ synced: false, lyrics: d.lyrics.trim() });
      }
    } catch(e) {}

    return json({ notFound: true, message: 'Lyrics not found' });
  }

  if (p === '/api/app/lang') {
    if (req.method === 'POST') {
      try {
        const b = await req.json();
        const userId = b.userId || b.chatId;
        const lang = b.lang || 'fa';
        if (userId) await env.MY_DB.prepare("INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang").bind(userId, lang).run();
        return json({ ok: true, lang });
      } catch(e) {
        return json({ ok: false });
      }
    }
    const userId = url.searchParams.get('userId');
    let lang = 'fa';
    if (userId) {
      try {
        const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(userId).first();
        if (r && r.lang) lang = r.lang;
      } catch(e) {}
    }
    return json({ lang });
  }

  if (p === '/api/app/send') {
    try {
      const b = await req.json();
      const chatId = b.chatId || b.userId;
      const fileId = b.fileId;
      if (!chatId || !fileId) return json({ ok: false, error: 'Missing params' }, 400);
      const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id=?').bind(fileId).first();
      if (!s) return json({ ok: false, error: 'Song not found' }, 404);
      const kb = [];
      if (s.channel_msg_id) kb.push([btn('🎵 View in Channel', { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
      await tgApiLocal('sendAudio', {
        chat_id: chatId,
        audio: fileId,
        caption: '🎵 <b>' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '</b>\n\n🖤 <a href="https://t.me/Grove_street_music">@Grove_street_music</a>',
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false)
      }, env);
      return json({ ok: true });
    } catch(e) {
      return json({ ok: false, error: e.message }, 500);
    }
  }

  return new Response('Not found', { status: 404 });
}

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
    :root {
      --bg: #08060d; --surface: #140f21; --surface-2: #1e1730; --surface-3: #2b2044;
      --primary: #a855f7; --primary-hover: #9333ea; --accent: #ec4899; --accent-cyan: #06b6d4;
      --text: #ffffff; --text-dim: #9ca3af; --text-muted: #6b7280;
      --border: rgba(255, 255, 255, 0.08); --border-light: rgba(255, 255, 255, 0.15);
      --radius-sm: 8px; --radius-md: 14px; --radius-lg: 20px; --radius-full: 9999px;
      --safe-top: env(safe-area-inset-top, 0px); --safe-bottom: env(safe-area-inset-bottom, 0px);
    }
    [data-theme="midnight"] { --bg: #030712; --surface: #0f172a; --surface-2: #1e293b; --surface-3: #334155; --primary: #3b82f6; --accent: #60a5fa; }
    [data-theme="neon"] { --bg: #05050a; --surface: #0e0e1a; --surface-2: #191932; --surface-3: #26264d; --primary: #10b981; --accent: #06b6d4; }
    [data-theme="rose"] { --bg: #0d060a; --surface: #1f0f19; --surface-2: #2e1726; --surface-3: #432238; --primary: #f43f5e; --accent: #fb7185; }
    [data-theme="sunset"] { --bg: #0f0805; --surface: #1f120a; --surface-2: #331d10; --surface-3: #4a2b18; --primary: #f97316; --accent: #fbbf24; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent !important; outline: none !important; user-select: none; -webkit-user-select: none; }
    body { background-color: var(--bg); color: var(--text); font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; overflow-x: hidden; min-height: 100vh; padding-top: var(--safe-top); padding-bottom: calc(var(--safe-bottom) + 76px); transition: background-color 0.3s ease; }
    button, input, select { font-family: inherit; border: none; outline: none !important; background: none; color: inherit; }
    
    .top-header { position: sticky; top: 0; z-index: 40; background: rgba(14, 10, 24, 0.85); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border-bottom: 1px solid var(--border); padding: 10px 16px; display: flex; flex-direction: column; gap: 10px; }
    .header-row { display: flex; align-items: center; justify-content: space-between; }
    .header-brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo { width: 36px; height: 36px; border-radius: var(--radius-md); background: linear-gradient(135deg, var(--primary), var(--accent)); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; box-shadow: 0 4px 14px rgba(168, 85, 247, 0.3); }
    .brand-title { font-weight: 800; font-size: 17px; letter-spacing: -0.5px; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
    .icon-btn { width: 38px; height: 38px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; color: var(--text); cursor: pointer; transition: transform 0.15s, background 0.15s; }
    .icon-btn:active { transform: scale(0.92); background: var(--surface-2); }
    .search-box { position: relative; width: 100%; }
    .search-input { width: 100%; height: 42px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0 40px 0 14px; color: var(--text); font-size: 13px; transition: border-color 0.2s, background 0.2s; }
    .search-input:focus { border-color: var(--primary); background: var(--surface-2); }
    .search-icon { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: var(--text-dim); pointer-events: none; }
    .search-clear { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 20px; height: 20px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.15); display: none; align-items: center; justify-content: center; font-size: 11px; cursor: pointer; color: #fff; }
    
    .chips-row { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 10px 16px 4px; scrollbar-width: none; }
    .chips-row::-webkit-scrollbar { display: none; }
    .chip { padding: 6px 14px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); color: var(--text-dim); font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: all 0.2s; }
    .chip.active { background: var(--primary); color: #fff; border-color: var(--primary); box-shadow: 0 2px 10px rgba(168, 85, 247, 0.3); }
    .tab-view { display: none; padding: 8px 16px; }
    .tab-view.active { display: block; }
    
    .song-item { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: var(--radius-md); background: transparent; transition: background 0.15s, transform 0.1s; cursor: pointer; position: relative; }
    .song-item:active { background: rgba(255, 255, 255, 0.04); }
    .song-item.playing { background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.25); }
    .song-cover { width: 50px; height: 50px; border-radius: 12px; background: var(--surface-2); flex-shrink: 0; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    .song-cover img { width: 100%; height: 100%; object-fit: cover; }
    .song-cover-wave { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); display: none; align-items: center; justify-content: center; gap: 2px; }
    .song-item.playing .song-cover-wave { display: flex; }
    .wave-bar { width: 3px; height: 14px; background: var(--primary); border-radius: 2px; animation: waveAnim 0.8s ease-in-out infinite alternate; }
    .wave-bar:nth-child(2) { animation-delay: 0.2s; height: 20px; }
    .wave-bar:nth-child(3) { animation-delay: 0.4s; height: 10px; }
    @keyframes waveAnim { 0% { transform: scaleY(0.3); } 100% { transform: scaleY(1); } }
    .song-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .song-title { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .song-artist { font-size: 12px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .song-extra { display: flex; align-items: center; gap: 6px; }
    .song-dots-btn { width: 36px; height: 36px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: var(--text-muted); cursor: pointer; font-size: 18px; flex-shrink: 0; transition: color 0.15s; }
    .song-dots-btn:active { color: var(--text); background: rgba(255, 255, 255, 0.08); }
    .song-checkbox { width: 22px; height: 22px; border-radius: 6px; border: 2px solid var(--border-light); display: none; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s; }
    body.select-mode .song-checkbox { display: flex; }
    body.select-mode .song-dots-btn { display: none; }
    .song-checkbox.checked { background: var(--primary); border-color: var(--primary); }
    
    .multiselect-bar { position: fixed; bottom: calc(var(--safe-bottom) + 82px); left: 16px; right: 16px; z-index: 45; background: rgba(24, 18, 38, 0.95); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 12px 16px; display: none; align-items: center; justify-content: space-between; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6); animation: slideUp 0.25s ease; }
    body.select-mode .multiselect-bar { display: flex; }
    @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .ms-info { font-size: 13px; font-weight: 700; color: #fff; }
    .ms-actions { display: flex; align-items: center; gap: 8px; }
    .ms-btn { padding: 6px 12px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 700; cursor: pointer; background: var(--surface-3); color: #fff; }
    .ms-btn.primary { background: var(--primary); }
    
    .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; z-index: 50; background: rgba(14, 10, 24, 0.94); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid var(--border); height: calc(var(--safe-bottom) + 60px); padding-bottom: var(--safe-bottom); display: flex; align-items: center; justify-content: space-around; }
    .nav-item { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--text-dim); font-size: 11px; font-weight: 600; cursor: pointer; transition: color 0.15s, transform 0.1s; }
    .nav-item:active { transform: scale(0.92); }
    .nav-item.active { color: var(--primary); }
    .nav-icon { font-size: 18px; line-height: 1; }
    
    .mini-player { position: fixed; bottom: calc(var(--safe-bottom) + 62px); left: 12px; right: 12px; z-index: 48; height: 58px; background: rgba(25, 18, 42, 0.95); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 0 10px; display: none; align-items: center; gap: 10px; cursor: pointer; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5); overflow: hidden; }
    .mini-player.active { display: flex; }
    .mini-progress { position: absolute; top: 0; left: 0; right: 0; height: 2px; background: rgba(255, 255, 255, 0.1); }
    .mini-progress-fill { height: 100%; width: 0%; background: linear-gradient(90deg, var(--primary), var(--accent)); transition: width 0.1s linear; }
    .mini-cover { width: 40px; height: 40px; border-radius: 8px; object-fit: cover; flex-shrink: 0; background: var(--surface-3); }
    .mini-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .mini-title { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-artist { font-size: 11px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-controls { display: flex; align-items: center; gap: 4px; }
    .mini-btn { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #fff; cursor: pointer; border-radius: var(--radius-full); }
    .mini-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.1); }
    
    .full-player { position: fixed; inset: 0; z-index: 100; background: linear-gradient(180deg, #130d24 0%, #08060d 100%); display: none; flex-direction: column; padding: calc(var(--safe-top) + 12px) 20px calc(var(--safe-bottom) + 20px); overflow-y: auto; overflow-x: hidden; transform: translateY(100%); transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .full-player.open { display: flex; transform: translateY(0); }
    .player-top-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .player-close-btn { width: 36px; height: 36px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; font-size: 18px; color: #fff; cursor: pointer; }
    .player-header-title { font-size: 12px; font-weight: 700; color: var(--text-dim); letter-spacing: 1px; text-transform: uppercase; }
    
    .visualizer-area { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 280px; max-height: 360px; margin: 10px 0; position: relative; }
    .bass-orb-wrapper { position: relative; width: 240px; height: 240px; display: flex; align-items: center; justify-content: center; }
    .bass-orb { width: 180px; height: 180px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #ec4899, #a855f7 50%, #3b82f6 90%); box-shadow: 0 0 60px rgba(168, 85, 247, 0.5), inset 0 0 30px rgba(255, 255, 255, 0.3); filter: blur(0.5px); transition: transform 0.08s ease-out; position: relative; }
    .orb-glow-ring { position: absolute; inset: -25px; border-radius: 50%; border: 2px dashed rgba(168, 85, 247, 0.4); animation: rotateRing 15s linear infinite; }
    @keyframes rotateRing { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .vinyl-wrapper { width: 260px; height: 260px; position: relative; display: flex; align-items: center; justify-content: center; }
    .vinyl-disc { width: 250px; height: 250px; border-radius: 50%; background: radial-gradient(circle, #0a0a0a 25%, #1c1c1c 45%, #080808 65%, #1a1a1a 85%, #050505 100%); border: 3px solid #333; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), inset 0 0 10px rgba(255, 255, 255, 0.1); position: relative; display: flex; align-items: center; justify-content: center; animation: spinVinyl 8s linear infinite paused; }
    .vinyl-disc.spinning { animation-play-state: running; }
    @keyframes spinVinyl { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .vinyl-center-art { width: 95px; height: 95px; border-radius: 50%; border: 4px solid #111; object-fit: cover; }
    .vinyl-center-hole { position: absolute; width: 16px; height: 16px; background: #000; border-radius: 50%; border: 2px solid #555; }
    .cover-art-view { width: 260px; height: 260px; border-radius: 20px; overflow: hidden; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7), 0 0 30px rgba(168, 85, 247, 0.25); }
    .cover-art-view img { width: 100%; height: 100%; object-fit: cover; }
    
    .player-meta { margin: 16px 0; display: flex; flex-direction: column; gap: 4px; }
    .player-title { font-size: 20px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .player-artist { font-size: 14px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .player-quick-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 20px; }
    .p-action-btn { flex: 1; height: 40px; border-radius: var(--radius-md); background: rgba(255, 255, 255, 0.08); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; transition: background 0.15s, transform 0.1s; }
    .p-action-btn:active { transform: scale(0.95); background: rgba(255, 255, 255, 0.14); }
    .p-action-btn.active { background: rgba(168, 85, 247, 0.2); border-color: var(--primary); color: var(--primary); }
    
    .player-seeker { margin-bottom: 16px; }
    .seek-slider { width: 100%; -webkit-appearance: none; height: 5px; border-radius: 5px; background: rgba(255, 255, 255, 0.18); cursor: pointer; }
    .seek-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4); cursor: pointer; }
    .seek-time-row { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--text-muted); margin-top: 6px; font-variant-numeric: tabular-nums; }
    .player-controls { display: flex; align-items: center; justify-content: space-between; padding: 0 10px; margin-bottom: 20px; }
    .ctrl-sub-btn { width: 42px; height: 42px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: var(--text-dim); font-size: 20px; cursor: pointer; }
    .ctrl-sub-btn.active { color: var(--primary); }
    .ctrl-step-btn { width: 48px; height: 48px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 24px; cursor: pointer; }
    .ctrl-step-btn:active { transform: scale(0.9); }
    .ctrl-play-btn { width: 66px; height: 66px; border-radius: 50% !important; background: linear-gradient(135deg, var(--primary), var(--accent)) !important; display: flex; align-items: center; justify-content: center; color: #fff !important; font-size: 28px; cursor: pointer; box-shadow: 0 6px 20px rgba(168, 85, 247, 0.4) !important; border: none !important; outline: none !important; -webkit-tap-highlight-color: transparent !important; }
    .ctrl-play-btn:active { transform: scale(0.94); }
    
    .lyrics-view { position: fixed; inset: 0; z-index: 200; background: linear-gradient(180deg, #1c2616 0%, #0d120a 100%); display: none; flex-direction: column; overflow-x: hidden; touch-action: pan-y; width: 100vw; height: 100vh; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); }
    .lyrics-view.open { display: flex; }
    .lyrics-top-bar { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px; background: rgba(0, 0, 0, 0.25); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); flex-shrink: 0; }
    .lyrics-track-info { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .lyrics-thumb { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; background: #222; flex-shrink: 0; }
    .lyrics-track-meta { display: flex; flex-direction: column; min-width: 0; }
    .lyrics-track-title { font-size: 15px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-track-artist { font-size: 13px; color: rgba(255, 255, 255, 0.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-header-buttons { display: flex; align-items: center; gap: 8px; }
    .lyrics-round-btn { width: 36px; height: 36px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.16); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 16px; cursor: pointer; border: 1px solid rgba(255, 255, 255, 0.1); }
    .lyrics-round-btn:active { background: rgba(255, 255, 255, 0.25); transform: scale(0.92); }
    .lyrics-content { flex: 1; overflow-y: auto; overflow-x: hidden; touch-action: pan-y; padding: 40px 24px 60px; display: flex; flex-direction: column; gap: 22px; scroll-behavior: smooth; }
    .lyrics-content::-webkit-scrollbar { display: none; }
    .lyrics-line { font-size: 24px; font-weight: 700; line-height: 1.45; color: rgba(255, 255, 255, 0.42); transition: all 0.22s ease-out; cursor: pointer; transform-origin: left center; }
    .lyrics-line.rtl { direction: rtl !important; text-align: right !important; transform-origin: right center; }
    .lyrics-line.ltr { direction: ltr !important; text-align: left !important; }
    .lyrics-line.active { color: #ffffff !important; font-weight: 900; font-size: 28px; transform: scale(1.03); text-shadow: 0 0 16px rgba(255, 255, 255, 0.35); }
    .lyrics-empty-state { margin: auto; text-align: center; color: rgba(255, 255, 255, 0.5); font-size: 16px; line-height: 1.6; }
    .lyrics-bottom-bar { flex-shrink: 0; background: rgba(0, 0, 0, 0.45); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); padding: 12px 20px 16px; display: flex; flex-direction: column; gap: 8px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
    .lyrics-seek-slider { width: 100%; -webkit-appearance: none; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.25); }
    .lyrics-seek-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; border-radius: 50%; background: #fff; }
    .lyrics-time-row { display: flex; justify-content: space-between; font-size: 11px; color: rgba(255, 255, 255, 0.6); font-variant-numeric: tabular-nums; }
    .lyrics-controls-row { display: flex; align-items: center; justify-content: center; gap: 36px; }
    .lyrics-ctrl-btn { font-size: 24px; color: #fff; cursor: pointer; }
    .lyrics-ctrl-play { font-size: 32px; width: 52px; height: 52px; border-radius: 50%; background: #fff; color: #000; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4); }
    
    .game-view { position: fixed; inset: 0; z-index: 210; background: #080512; display: none; flex-direction: column; overflow: hidden; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); }
    .game-view.open { display: flex; }
    .game-header { padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; background: rgba(18, 12, 34, 0.8); border-bottom: 1px solid var(--border); }
    .game-score-box { font-size: 16px; font-weight: 900; color: var(--accent-cyan); }
    .game-combo-box { font-size: 14px; font-weight: 800; color: var(--accent); }
    .game-pause-btn { width: 38px; height: 38px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.12); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 16px; cursor: pointer; }
    .game-lanes-container { flex: 1; position: relative; display: flex; background: linear-gradient(180deg, #090616 0%, #150d2b 100%); overflow: hidden; }
    .game-lane { flex: 1; height: 100%; position: relative; border-right: 1px solid rgba(255, 255, 255, 0.06); }
    .game-lane:last-child { border-right: none; }
    .game-hit-line { position: absolute; bottom: 84px; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, #ec4899, #a855f7, #06b6d4, #10b981); box-shadow: 0 0 12px rgba(168, 85, 247, 0.8); z-index: 10; }
    .game-falling-note { position: absolute; width: calc(100% - 16px); left: 8px; height: 24px; border-radius: 12px; background: linear-gradient(135deg, #06b6d4, #a855f7); box-shadow: 0 0 15px rgba(6, 182, 212, 0.8); z-index: 5; }
    .game-feedback { position: absolute; bottom: 120px; left: 50%; transform: translateX(-50%); font-size: 26px; font-weight: 900; pointer-events: none; z-index: 20; opacity: 0; transition: opacity 0.2s, transform 0.2s; }
    .game-feedback.show { opacity: 1; transform: translateX(-50%) scale(1.15); }
    .game-pads-row { height: 84px; display: flex; background: #0d081f; border-top: 1px solid var(--border); }
    .game-pad { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; border-right: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer; transition: background 0.08s; gap: 4px; }
    .game-pad:last-child { border-right: none; }
    .game-pad:active, .game-pad.pressed { background: rgba(168, 85, 247, 0.35); }
    .pad-key-neon { width: 44px; height: 44px; border-radius: 12px; border: 2px solid var(--primary); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 900; color: #fff; box-shadow: 0 0 10px rgba(168, 85, 247, 0.4); }
    .game-pause-modal { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(12px); display: none; flex-direction: column; align-items: center; justify-content: center; gap: 16px; z-index: 30; }
    .game-pause-modal.open { display: flex; }
    .pause-title { font-size: 24px; font-weight: 900; color: #fff; margin-bottom: 8px; }
    .pause-action-btn { width: 220px; height: 48px; border-radius: var(--radius-md); background: var(--surface-2); border: 1px solid var(--border-light); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #fff; cursor: pointer; }
    .pause-action-btn.primary { background: var(--primary); border-color: var(--primary); }
    
    .pl-create-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 16px; margin-bottom: 20px; }
    .pl-card-title { font-size: 15px; font-weight: 800; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; }
    .pl-input-row { display: flex; align-items: center; gap: 10px; }
    .pl-input { flex: 1; height: 44px; background: var(--surface-2); border: 1.5px solid rgba(255, 255, 255, 0.15); border-radius: var(--radius-md); padding: 0 14px; font-size: 13px; color: #fff; transition: border-color 0.2s; }
    .pl-input:focus { border-color: #f59e0b; }
    .pl-create-btn { height: 44px; padding: 0 20px; border-radius: var(--radius-md); background: linear-gradient(135deg, #ec4899, #a855f7); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; opacity: 0.35; pointer-events: none; transition: opacity 0.2s, transform 0.1s; }
    .pl-create-btn.active { opacity: 1; pointer-events: auto; }
    .pl-item-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 14px; margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; }
    .pl-item-info { display: flex; align-items: center; gap: 12px; }
    .pl-item-icon { width: 44px; height: 44px; border-radius: 12px; background: rgba(168, 85, 247, 0.15); color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 20px; }
    
    .sheet-overlay { position: fixed; inset: 0; z-index: 150; background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); display: none; align-items: flex-end; justify-content: center; }
    .sheet-overlay.open { display: flex; }
    .sheet-body { width: 100%; max-width: 520px; background: #140e24; border-top: 1px solid var(--border-light); border-radius: 24px 24px 0 0; padding: 16px 20px calc(var(--safe-bottom) + 24px); max-height: 80vh; overflow-y: auto; animation: sheetUp 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    .sheet-handle { width: 40px; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.2); margin: 0 auto 16px; }
    .sheet-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .sheet-title { font-size: 16px; font-weight: 800; }
    .sheet-close-btn { width: 32px; height: 32px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; font-size: 15px; cursor: pointer; }
    .sheet-menu-item { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 14px; font-weight: 600; color: var(--text); cursor: pointer; }
    .sheet-menu-item:last-child { border-bottom: none; }
    .sheet-menu-icon { font-size: 18px; width: 28px; color: var(--primary); }
    
    .settings-nav-tabs { display: flex; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 4px; gap: 4px; margin-bottom: 16px; }
    .settings-tab-btn { flex: 1; padding: 8px 4px; border-radius: 8px; font-size: 12px; font-weight: 700; color: var(--text-dim); cursor: pointer; text-align: center; transition: all 0.15s; }
    .settings-tab-btn.active { background: var(--primary); color: #fff; box-shadow: 0 2px 8px rgba(168, 85, 247, 0.3); }
    .settings-pane { display: none; flex-direction: column; gap: 12px; }
    .settings-pane.active { display: flex; }
    .settings-row-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; }
    
    .confirm-dialog { position: fixed; inset: 0; z-index: 300; background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 20px; }
    .confirm-dialog.open { display: flex; }
    .confirm-box { width: 100%; max-width: 340px; background: #191228; border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 20px; text-align: center; }
    .confirm-title { font-size: 16px; font-weight: 800; margin-bottom: 8px; }
    .confirm-desc { font-size: 13px; color: var(--text-dim); margin-bottom: 20px; }
    .confirm-actions { display: flex; gap: 10px; flex-direction: row; }
    .confirm-btn-danger { flex: 1; height: 42px; border-radius: var(--radius-md); background: #ef4444; color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; }
    .confirm-btn-cancel { flex: 1; height: 42px; border-radius: var(--radius-md); background: var(--surface-3); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
    
    .toast-container { position: fixed; top: calc(var(--safe-top) + 64px); left: 16px; right: 16px; z-index: 500; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
    .toast-card { background: rgba(26, 19, 44, 0.95); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 12px 16px; color: #fff; font-size: 13px; font-weight: 600; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6); display: flex; align-items: center; gap: 10px; pointer-events: auto; touch-action: pan-y; transition: transform 0.2s ease-out, opacity 0.2s ease-out; }
  </style>
</head>
<body>
  <header class="top-header">
    <div class="header-row">
      <div class="header-brand">
        <div class="brand-logo">G</div>
        <div class="brand-title">Grove Music</div>
      </div>
      <div class="header-actions">
        <button id="refreshBtn" class="icon-btn" title="Refresh">🔄</button>
        <button id="settingsBtn" class="icon-btn" title="Settings">⚙️</button>
      </div>
    </div>
    <div class="search-box">
      <input type="text" id="searchInput" class="search-input" placeholder="Search song, artist or genre...">
      <span class="search-icon">🔍</span>
      <span id="searchClear" class="search-clear">✕</span>
    </div>
  </header>

  <div id="chipsBar" class="chips-row">
    <div class="chip active" data-genre="all">All</div>
    <div class="chip" data-genre="rap">Rap & Hip-Hop</div>
    <div class="chip" data-genre="trend">Trend 🔥</div>
    <div class="chip" data-genre="pop">Pop</div>
    <div class="chip" data-genre="remix">Remix</div>
    <div class="chip" data-genre="bass">Bass</div>
  </div>

  <main id="tabLibrary" class="tab-view active">
    <div id="songList" class="space-y-1"></div>
    <div id="loadingIndicator" style="text-align: center; padding: 20px; color: var(--text-dim); font-size: 13px;">Loading...</div>
  </main>

  <section id="tabFavorites" class="tab-view">
    <div style="font-size: 16px; font-weight: 800; margin: 8px 0 16px;">Favorite Songs ❤️</div>
    <div id="favSongList"></div>
  </section>

  <section id="tabPlaylists" class="tab-view">
    <div class="pl-create-card">
      <div class="pl-card-title"><span>Playlists</span></div>
      <div class="pl-input-row">
        <input type="text" id="plNewInput" class="pl-input" placeholder="New playlist name...">
        <button id="plCreateBtn" class="pl-create-btn">Create</button>
      </div>
    </div>
    <div id="playlistsContainer"></div>
  </section>

  <section id="tabQueue" class="tab-view">
    <div style="display: flex; justify-content: space-between; align-items: center; margin: 8px 0 16px;">
      <span style="font-size: 16px; font-weight: 800;">Current Queue 📋</span>
      <button id="clearQueueBtn" style="font-size: 12px; color: var(--accent); font-weight: 700; cursor: pointer;">Clear Queue</button>
    </div>
    <div id="queueList"></div>
  </section>

  <div id="multiselectBar" class="multiselect-bar">
    <div id="msCount" class="ms-info">0 Selected</div>
    <div class="ms-actions">
      <button id="msSelectAll" class="ms-btn">Select All</button>
      <button id="msAddToQueue" class="ms-btn primary">+ Queue</button>
      <button id="msCancel" class="ms-btn">Cancel</button>
    </div>
  </div>

  <div id="miniPlayer" class="mini-player">
    <div class="mini-progress"><div id="miniProgressFill" class="mini-progress-fill"></div></div>
    <img id="miniCover" class="mini-cover" src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&q=80" alt="Cover">
    <div class="mini-info">
      <div id="miniTitle" class="mini-title">No track selected</div>
      <div id="miniArtist" class="mini-artist">Grove Music</div>
    </div>
    <div class="mini-controls">
      <button id="miniLyricsBtn" class="mini-btn" title="Lyrics">📜</button>
      <button id="miniPlayBtn" class="mini-btn" title="Play/Pause">▶</button>
    </div>
  </div>

  <nav class="bottom-nav">
    <div class="nav-item active" data-tab="tabLibrary"><span class="nav-icon">🎵</span><span>Library</span></div>
    <div class="nav-item" data-tab="tabFavorites"><span class="nav-icon">❤️</span><span>Favorites</span></div>
    <div class="nav-item" data-tab="tabPlaylists"><span class="nav-icon">📑</span><span>Playlists</span></div>
    <div class="nav-item" data-tab="tabQueue"><span class="nav-icon">📋</span><span>Queue</span></div>
  </nav>

  <div id="fullPlayer" class="full-player">
    <div class="player-top-bar">
      <button id="playerCloseBtn" class="player-close-btn" title="Close">✕</button>
      <div class="player-header-title">Now Playing</div>
      <button id="playerMenuBtn" class="player-close-btn" title="Options">⋮</button>
    </div>
    <div class="visualizer-area">
      <div id="bassOrbWrapper" class="bass-orb-wrapper" style="display: none;"><div class="orb-glow-ring"></div><div id="bassOrb" class="bass-orb"></div></div>
      <div id="vinylWrapper" class="vinyl-wrapper" style="display: none;"><div id="vinylDisc" class="vinyl-disc"><img id="vinylCenterArt" class="vinyl-center-art" src="" alt="Vinyl"><div class="vinyl-center-hole"></div></div></div>
      <div id="coverArtWrapper" class="cover-art-view"><img id="playerCoverImg" src="" alt="Cover Art"></div>
    </div>
    <div class="player-meta">
      <div id="playerTitle" class="player-title">---</div>
      <div id="playerArtist" class="player-artist">---</div>
    </div>
    <div class="player-quick-actions">
      <button id="openLyricsBtn" class="p-action-btn"><span>📜</span><span>Lyrics</span></button>
      <button id="openGameBtn" class="p-action-btn"><span>🎮</span><span>Rhythm Game</span></button>
      <button id="playerFavToggle" class="p-action-btn"><span>❤️</span><span>Favorite</span></button>
      <button id="playerSendTgBtn" class="p-action-btn"><span>📤</span><span>Telegram</span></button>
    </div>
    <div class="player-seeker">
      <input type="range" id="seekSlider" class="seek-slider" min="0" max="100" value="0">
      <div class="seek-time-row"><span id="currentTimeLabel">0:00</span><span id="durationLabel">-0:00</span></div>
    </div>
    <div class="player-controls">
      <button id="ctrlShuffle" class="ctrl-sub-btn">🔀</button>
      <button id="ctrlPrev" class="ctrl-step-btn">⏮</button>
      <button id="ctrlPlay" class="ctrl-play-btn">▶</button>
      <button id="ctrlNext" class="ctrl-step-btn">⏭</button>
      <button id="ctrlRepeat" class="ctrl-sub-btn">🔁</button>
    </div>
  </div>

  <div id="lyricsView" class="lyrics-view">
    <div class="lyrics-top-bar">
      <div class="lyrics-track-info">
        <img id="lyricsThumb" class="lyrics-thumb" src="" alt="Album Art">
        <div class="lyrics-track-meta"><div id="lyricsTrackTitle" class="lyrics-track-title">Title</div><div id="lyricsTrackArtist" class="lyrics-track-artist">Artist</div></div>
      </div>
      <div class="lyrics-header-buttons"><button id="lyricsCloseBtn" class="lyrics-round-btn">✕</button></div>
    </div>
    <div id="lyricsContent" class="lyrics-content"><div class="lyrics-empty-state">Loading lyrics...</div></div>
    <div class="lyrics-bottom-bar">
      <input type="range" id="lyrSeekSlider" class="lyrics-seek-slider" min="0" max="100" value="0">
      <div class="lyrics-time-row"><span id="lyrCurTime">0:00</span><span id="lyrRemTime">-0:00</span></div>
      <div class="lyrics-controls-row"><span id="lyrPrevBtn" class="lyrics-ctrl-btn">⏮</span><span id="lyrPlayBtn" class="lyrics-ctrl-play">▶</span><span id="lyrNextBtn" class="lyrics-ctrl-btn">⏭</span></div>
    </div>
  </div>

  <div id="rhythmGameView" class="game-view">
    <div class="game-header">
      <div id="gameScoreLabel" class="game-score-box">SCORE: 0</div>
      <div id="gameComboLabel" class="game-combo-box">COMBO x0</div>
      <button id="gamePauseBtn" class="game-pause-btn">⏸</button>
    </div>
    <div class="game-lanes-container" id="gameLanesContainer">
      <div class="game-lane" data-lane="0"></div><div class="game-lane" data-lane="1"></div><div class="game-lane" data-lane="2"></div><div class="game-lane" data-lane="3"></div>
      <div class="game-hit-line"></div><div id="gameFeedbackText" class="game-feedback">PERFECT!</div>
    </div>
    <div class="game-pads-row">
      <div class="game-pad" data-lane="0"><div class="pad-key-neon">1</div></div><div class="game-pad" data-lane="1"><div class="pad-key-neon">2</div></div><div class="game-pad" data-lane="2"><div class="pad-key-neon">3</div></div><div class="game-pad" data-lane="3"><div class="pad-key-neon">4</div></div>
    </div>
    <div id="gamePauseModal" class="game-pause-modal">
      <div class="pause-title">Game Paused</div>
      <button id="gameResumeBtn" class="pause-action-btn primary">▶ Resume</button>
      <button id="gameRestartBtn" class="pause-action-btn">🔄 Restart</button>
      <button id="gameExitBtn" class="pause-action-btn">✕ Exit</button>
    </div>
  </div>

  <div id="dwSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle"></div>
      <div class="sheet-header-row"><div id="sheetTrackTitle" class="sheet-title">Song Options</div><button id="sheetCloseBtn" class="sheet-close-btn">✕</button></div>
      <div id="actionPlayNow" class="sheet-menu-item"><span class="sheet-menu-icon">▶</span><span>Play Now</span></div>
      <div id="actionPlayNext" class="sheet-menu-item"><span class="sheet-menu-icon">⏭</span><span>Play Next</span></div>
      <div id="actionAddToQueue" class="sheet-menu-item"><span class="sheet-menu-icon">➕</span><span>Add to Queue</span></div>
      <div id="actionToggleFav" class="sheet-menu-item"><span class="sheet-menu-icon">❤️</span><span id="sheetFavLabel">Add to Favorites</span></div>
      <div id="actionAddToPlaylist" class="sheet-menu-item"><span class="sheet-menu-icon">📑</span><span>Add to Playlist...</span></div>
      <div id="actionViewInChannel" class="sheet-menu-item"><span class="sheet-menu-icon">🔗</span><span>View in Telegram Channel</span></div>
      <div id="actionSendToChat" class="sheet-menu-item"><span class="sheet-menu-icon">📤</span><span>Send in Telegram PV</span></div>
    </div>
  </div>

  <div id="settingsModal" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle"></div>
      <div class="sheet-header-row"><div class="sheet-title">Settings</div><button id="settingsCloseBtn" class="sheet-close-btn">✕</button></div>
      <div class="settings-nav-tabs">
        <div class="settings-tab-btn active" data-pane="paneThemes">Theme 🎨</div>
        <div class="settings-tab-btn" data-pane="panePlayer">Player 🎛</div>
        <div class="settings-tab-btn" data-pane="paneOptions">Options ⚙️</div>
        <div class="settings-tab-btn" data-pane="paneLanguage">Language 🌐</div>
      </div>
      <div id="paneThemes" class="settings-pane active">
        <div class="settings-row-card" data-theme="violet"><span>🟣 Neon Violet (Default)</span></div>
        <div class="settings-row-card" data-theme="midnight"><span>🔵 Midnight Dark</span></div>
        <div class="settings-row-card" data-theme="neon"><span>🟢 Cyberpunk Neon</span></div>
        <div class="settings-row-card" data-theme="rose"><span>🌸 Rose Gold</span></div>
        <div class="settings-row-card" data-theme="sunset"><span>🟠 Sunset Glow</span></div>
      </div>
      <div id="panePlayer" class="settings-pane">
        <div class="settings-row-card" data-player-mode="orb"><span>🔮 Organic Bass Orb</span></div>
        <div class="settings-row-card" data-player-mode="vinyl"><span>💿 Rotating Vinyl</span></div>
        <div class="settings-row-card" data-player-mode="cover"><span>🖼 Standard Cover Art</span></div>
      </div>
      <div id="paneOptions" class="settings-pane">
        <div class="settings-row-card" id="optHaptics"><span>Haptic Feedback</span><span id="hapticsStatus">Enabled ✓</span></div>
        <div class="settings-row-card" id="optHighQuality"><span>HQ Audio</span><span id="hqStatus">Enabled ✓</span></div>
        <div class="settings-row-card" id="optAutoPlay"><span>Auto Play Next</span><span id="autoPlayStatus">Enabled ✓</span></div>
      </div>
      <div id="paneLanguage" class="settings-pane">
        <div class="settings-row-card" data-lang="fa"><span>🇮🇷 فارسی (Persian)</span></div>
        <div class="settings-row-card" data-lang="en"><span>🇬🇧 English</span></div>
        <div class="settings-row-card" data-lang="ru"><span>🇷🇺 Русский (Russian)</span></div>
        <div class="settings-row-card" data-lang="ar"><span>🇸🇦 العربية (Arabic)</span></div>
      </div>
    </div>
  </div>

  <div id="confirmDialog" class="confirm-dialog">
    <div class="confirm-box">
      <div id="confirmTitle" class="confirm-title">Are you sure?</div>
      <div id="confirmDesc" class="confirm-desc">This item will be permanently deleted.</div>
      <div class="confirm-actions"><button id="confirmBtnYes" class="confirm-btn-danger">Delete</button><button id="confirmBtnCancel" class="confirm-btn-cancel">Cancel</button></div>
    </div>
  </div>

  <div id="toastContainer" class="toast-container"></div>
  <audio id="audioEngine" preload="metadata"></audio>

  <script>
    (function() {
      // ✅ توابع امن برای جلوگیری از کرش کردن در صورت مسدود بودن localStorage
      const safeStore = {
        get: (k, def) => { try { return localStorage.getItem(k) || def; } catch (e) { return def; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
      };
      function safeParse(str, fallback) {
        if (!str) return fallback;
        try { return JSON.parse(str) || fallback; } catch (e) { return fallback; }
      }

      const I18N = {
        fa: { navLib: 'کتابخانه', navFav: 'علاقه‌ها', navPl: 'پلی‌لیست', navQueue: 'صف پخش', chipAll: 'همه', chipRap: 'رپ', chipTrend: 'ترند 🔥', chipPop: 'پاپ', chipRemix: 'ریمیکس', chipBass: 'بیس‌دار', favTitle: 'آهنگ‌های مورد علاقه ❤️', plTitle: 'پلی‌لیست‌ها', plPlaceholder: 'نام پلی‌لیست جدید...', plCreate: 'ساخت', queueTitle: 'صف پخش جاری 📋', clearQueue: 'پاکسازی صف', selectAll: 'انتخاب همه', addToQueue: 'افزودن به صف', cancel: 'انصراف', noTrack: 'آهنگی انتخاب نشده', nowPlaying: 'در حال پخش', lyrics: 'متن ترانه', rhythmGame: 'بازی ریتمیک', fav: 'علاقه‌مندی', sendTg: 'تلگرام', loading: 'در حال بارگذاری...', loadingLyrics: 'در حال بارگذاری متن...', gamePaused: 'بازی متوقف شد', resumeGame: '▶ ادامه بازی', restartGame: '🔄 شروع مجدد', exitGame: '✕ خروج', songOptions: 'گزینه‌های آهنگ', playNow: 'پخش اکنون', playNext: 'پخش به عنوان بعدی', addToPlaylist: 'افزودن به پلی‌لیست...', viewInChannel: 'مشاهده در کانال تلگرام', sendToChat: 'ارسال در پی‌وی تلگرام', settings: 'تنظیمات', tabTheme: 'ظاهر 🎨', tabPlayer: 'پلیر 🎛', tabOptions: 'گزینه‌ها ⚙️', tabLang: 'زبان 🌐', areYouSure: 'آیا مطمئن هستید؟', confirmDeleteDesc: 'این مورد برای همیشه حذف خواهد شد.', delete: 'حذف', addToFav: 'افزودن به علاقه‌مندی‌ها', enabled: 'فعال ✓' },
        en: { navLib: 'Library', navFav: 'Favorites', navPl: 'Playlists', navQueue: 'Queue', chipAll: 'All', chipRap: 'Rap & Hip-Hop', chipTrend: 'Trend 🔥', chipPop: 'Pop', chipRemix: 'Remix', chipBass: 'Bass', favTitle: 'Favorite Songs ❤️', plTitle: 'Playlists', plPlaceholder: 'New playlist name...', plCreate: 'Create', queueTitle: 'Current Queue 📋', clearQueue: 'Clear Queue', selectAll: 'Select All', addToQueue: 'Add to Queue', cancel: 'Cancel', noTrack: 'No track selected', nowPlaying: 'Now Playing', lyrics: 'Lyrics', rhythmGame: 'Rhythm Game', fav: 'Favorite', sendTg: 'Telegram', loading: 'Loading...', loadingLyrics: 'Loading lyrics...', gamePaused: 'Game Paused', resumeGame: '▶ Resume Game', restartGame: '🔄 Restart', exitGame: '✕ Exit', songOptions: 'Song Options', playNow: 'Play Now', playNext: 'Play Next', addToPlaylist: 'Add to Playlist...', viewInChannel: 'View in Telegram Channel', sendToChat: 'Send in Telegram PV', settings: 'Settings', tabTheme: 'Theme 🎨', tabPlayer: 'Player 🎛', tabOptions: 'Options ⚙️', tabLang: 'Language 🌐', areYouSure: 'Are you sure?', confirmDeleteDesc: 'This item will be permanently deleted.', delete: 'Delete', addToFav: 'Add to Favorites', enabled: 'Enabled ✓' },
        ru: { navLib: 'Библиотека', navFav: 'Избранное', navPl: 'Плейлисты', navQueue: 'Очередь', chipAll: 'Все', chipRap: 'Рэп', chipTrend: 'Тренды 🔥', chipPop: 'Поп', chipRemix: 'Ремикс', chipBass: 'Бас', favTitle: 'Любимые треки ❤️', plTitle: 'Плейлисты', plPlaceholder: 'Название плейлиста...', plCreate: 'Создать', queueTitle: 'Текущая очередь 📋', clearQueue: 'Очистить', selectAll: 'Выбрать все', addToQueue: 'В очередь', cancel: 'Отмена', noTrack: 'Трек не выбран', nowPlaying: 'Сейчас играет', lyrics: 'Текст', rhythmGame: 'Ритм-игра', fav: 'Избранное', sendTg: 'Telegram', loading: 'Загрузка...', loadingLyrics: 'Загрузка текста...', gamePaused: 'Пауза', resumeGame: '▶ Продолжить', restartGame: '🔄 Заново', exitGame: '✕ Выйти', songOptions: 'Опции трека', playNow: 'Играть', playNext: 'Играть следующим', addToPlaylist: 'В плейлист...', viewInChannel: 'Открыть в канале', sendToChat: 'Отправить в PV', settings: 'Настройки', tabTheme: 'Тема 🎨', tabPlayer: 'Плеер 🎛', tabOptions: 'Опции ⚙️', tabLang: 'Язык 🌐', areYouSure: 'Вы уверены?', confirmDeleteDesc: 'Это действие нельзя отменить.', delete: 'Удалить', addToFav: 'В избранное', enabled: 'Вкл ✓' },
        ar: { navLib: 'المكتبة', navFav: 'المفضلة', navPl: 'قوائم التشغيل', navQueue: 'قائمة الانتظار', chipAll: 'الكل', chipRap: 'راب', chipTrend: 'ترند 🔥', chipPop: 'بوب', chipRemix: 'ريمكس', chipBass: 'باس', favTitle: 'الأغاني المفضلة ❤️', plTitle: 'قوائم التشغيل', plPlaceholder: 'اسم القائمة...', plCreate: 'إنشاء', queueTitle: 'قائمة الانتظار 📋', clearQueue: 'مسح القائمة', selectAll: 'تحديد الكل', addToQueue: 'إضافة للانتظار', cancel: 'إلغاء', noTrack: 'لم يتم اختيار أغنية', nowPlaying: 'قيد التشغيل', lyrics: 'الكلمات', rhythmGame: 'لعبة الإيقاع', fav: 'المفضلة', sendTg: 'تيليغرام', loading: 'جارٍ التحميل...', loadingLyrics: 'جارٍ تحميل الكلمات...', gamePaused: 'اللعبة متوقفة', resumeGame: '▶ متابعة', restartGame: '🔄 إعادة', exitGame: '✕ خروج', songOptions: 'خيارات الأغنية', playNow: 'تشغيل الآن', playNext: 'تشغيل تالياً', addToPlaylist: 'إضافة إلى قائمة...', viewInChannel: 'عرض في القناة', sendToChat: 'إرسال في الخاص', settings: 'الإعدادات', tabTheme: 'السمة 🎨', tabPlayer: 'المشغل 🎛', tabOptions: 'خيارات ⚙️', tabLang: 'اللغة 🌐', areYouSure: 'هل أنت متأكد؟', confirmDeleteDesc: 'سيتم حذف هذا العنصر نهائياً.', delete: 'حذف', addToFav: 'إلى المفضلة', enabled: 'مفعل ✓' }
      };

      let currentLang = safeStore.get('gm_lang', 'fa');
      let langData = I18N[currentLang] || I18N.fa;

      function applyLangToUI() {
        langData = I18N[currentLang] || I18N.fa;
        document.documentElement.lang = currentLang;
        document.documentElement.dir = (currentLang === 'fa' || currentLang === 'ar') ? 'rtl' : 'ltr';
        document.querySelectorAll('[data-i18n]').forEach(el => { if (langData[el.dataset.i18n]) el.textContent = langData[el.dataset.i18n]; });
        document.querySelectorAll('[data-i18n-ph]').forEach(el => { if (langData[el.dataset.i18nPh]) el.placeholder = langData[el.dataset.i18nPh]; });
      }

      const TG = window.Telegram?.WebApp;
      try { TG?.ready?.(); TG?.expand?.(); TG?.enableClosingConfirmation?.(); } catch (e) {}

      const state = {
        songs: [], page: 0, limit: 20, hasMore: true, loading: false, genre: 'all', query: '',
        currentSong: null, isPlaying: false, favorites: safeParse(safeStore.get('gm_favorites'), []),
        playlists: safeParse(safeStore.get('gm_playlists'), []), queue: safeParse(safeStore.get('gm_queue'), []),
        queueIndex: -1, shuffle: false, repeat: false, theme: safeStore.get('gm_theme', 'violet'),
        playerMode: safeStore.get('gm_player_mode', 'orb'), haptics: safeStore.get('gm_haptics', 'true') !== 'false',
        activeTab: 'tabLibrary', lyrics: [], lyricsActiveIndex: -1, lyricsLoadedForSongId: null,
        selectedSongs: new Set(), selectMode: false, sheetTargetSong: null, dialogCallback: null
      };

      const currentUserId = TG?.initDataUnsafe?.user?.id || 'guest';
      document.body.setAttribute('data-theme', state.theme);
      applyLangToUI();

      const audio = document.getElementById('audioEngine');
      let audioCtx = null, analyser = null, dataArray = null;

      function initAudioContext() {
        if (!audioCtx) {
          try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext(); analyser = audioCtx.createAnalyser(); analyser.fftSize = 64;
            const source = audioCtx.createMediaElementSource(audio); source.connect(analyser); analyser.connect(audioCtx.destination);
            dataArray = new Uint8Array(analyser.frequencyBinCount);
          } catch (e) {}
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      }

      function showToast(text, icon) {
        icon = icon || 'ℹ️';
        const c = document.getElementById('toastContainer');
        const card = document.createElement('div'); card.className = 'toast-card';
        card.innerHTML = '<span>' + icon + '</span><span>' + text + '</span>';
        let startX = 0, deltaX = 0, isTouching = false;
        card.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; isTouching = true; }, { passive: true });
        card.addEventListener('touchmove', (e) => { if (!isTouching) return; deltaX = e.touches[0].clientX - startX; card.style.transform = 'translateX(' + deltaX + 'px)'; card.style.opacity = Math.max(0.2, 1 - Math.abs(deltaX) / 160); }, { passive: true });
        card.addEventListener('touchend', () => { isTouching = false; if (deltaX < -50) { card.style.transform = 'translateX(-150%)'; card.style.opacity = '0'; setTimeout(() => card.remove(), 200); } else if (deltaX > 50) { card.style.transform = 'translateX(150%)'; card.style.opacity = '0'; setTimeout(() => card.remove(), 200); } else { card.style.transform = 'translateX(0)'; card.style.opacity = '1'; } });
        c.appendChild(card); setTimeout(() => { if (card.parentNode) { card.style.opacity = '0'; setTimeout(() => card.remove(), 250); } }, 3200);
      }

      async function fetchSongs(reset) {
        if (state.loading) return;
        if (reset) { state.page = 0; state.songs = []; state.hasMore = true; document.getElementById('songList').innerHTML = ''; }
        if (!state.hasMore) return;
        state.loading = true; document.getElementById('loadingIndicator').style.display = 'block';
        try {
          let url = '/api/app/songs?page=' + state.page + '&limit=' + state.limit;
          if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
          if (state.genre !== 'all') url += '&genre=' + encodeURIComponent(state.genre);
          const res = await fetch(url, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(12000) });
          if (!res.ok) throw new Error('Songs API HTTP ' + res.status);
          const data = await res.json();
          if (!data || data.ok === false || !Array.isArray(data.songs)) {
            throw new Error((data && data.error) || 'Invalid songs response');
          }
          const items = data.songs;
          if (items.length < state.limit) state.hasMore = false;
          state.songs = state.songs.concat(items);
          state.page++;
          renderSongList(items, reset);
          const empty = document.getElementById('songList');
          if (reset && items.length === 0) {
            empty.innerHTML = '<div class="empty-state" style="text-align:center;padding:28px 16px;color:var(--text-dim)">No songs found</div>';
          }
        } catch (e) {
          console.error('Grove Mini App load error:', e);
          state.hasMore = false;
          if (reset) {
            document.getElementById('songList').innerHTML = '<div class="empty-state" style="text-align:center;padding:28px 16px;color:var(--text-dim)">Could not load songs. Tap refresh to try again.</div>';
          }
          showToast('Could not load songs. Please refresh.', '⚠️');
        } finally {
          state.loading = false;
          document.getElementById('loadingIndicator').style.display = 'none';
        }
      }

      function createSongElement(song) {
        const div = document.createElement('div');
        div.className = 'song-item' + (state.currentSong && state.currentSong.id === song.id ? ' playing' : '');
        div.dataset.id = song.id;
        const coverUrl = song.artwork_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120&q=80';
        div.innerHTML = '<div class="song-checkbox" data-check="true">✓</div><div class="song-cover"><img src="' + coverUrl + '" alt="Cover" loading="lazy"><div class="song-cover-wave"><div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div></div></div><div class="song-meta"><div class="song-title">' + (song.title || '') + '</div><div class="song-artist">' + (song.artist || 'Unknown') + '</div></div><div class="song-extra"><div class="song-dots-btn" title="Options">⋮</div></div>';
        let pressTimer = null, isLongPress = false;
        const startPress = () => { isLongPress = false; pressTimer = setTimeout(() => { isLongPress = true; enterSelectMode(song); }, 500); };
        const cancelPress = () => clearTimeout(pressTimer);
        div.addEventListener('touchstart', startPress, { passive: true }); div.addEventListener('touchend', cancelPress); div.addEventListener('touchmove', cancelPress);
        div.addEventListener('mousedown', startPress); div.addEventListener('mouseup', cancelPress); div.addEventListener('mouseleave', cancelPress);
        div.addEventListener('click', (e) => {
          if (isLongPress) return;
          if (e.target.closest('.song-dots-btn')) { e.stopPropagation(); openSongActionsSheet(song); return; }
          if (state.selectMode) { toggleSongSelection(song, div); return; }
          playSong(song);
        });
        return div;
      }

      function renderSongList(songs, clear) {
        const c = document.getElementById('songList'); if (clear) c.innerHTML = '';
        const fragment = document.createDocumentFragment(); songs.forEach(s => fragment.appendChild(createSongElement(s))); c.appendChild(fragment);
      }

      function enterSelectMode(initialSong) {
        state.selectMode = true; document.body.classList.add('select-mode'); state.selectedSongs.clear(); if (initialSong) state.selectedSongs.add(initialSong.id);
        updateSelectModeUI(); showToast('Multi-select active', '✅');
      }
      function exitSelectMode() {
        state.selectMode = false; document.body.classList.remove('select-mode'); state.selectedSongs.clear();
        document.querySelectorAll('.song-checkbox').forEach(el => el.classList.remove('checked'));
      }
      function toggleSongSelection(song, rowElement) {
        if (state.selectedSongs.has(song.id)) { state.selectedSongs.delete(song.id); const chk = rowElement.querySelector('.song-checkbox'); if (chk) chk.classList.remove('checked'); }
        else { state.selectedSongs.add(song.id); const chk = rowElement.querySelector('.song-checkbox'); if (chk) chk.classList.add('checked'); }
        if (state.selectedSongs.size === 0) exitSelectMode(); else updateSelectModeUI();
      }
      function updateSelectModeUI() {
        document.getElementById('msCount').innerText = state.selectedSongs.size + ' Selected';
        document.querySelectorAll('.song-item').forEach(item => {
          const id = item.dataset.id, chk = item.querySelector('.song-checkbox');
          if (state.selectedSongs.has(id)) { if (chk) chk.classList.add('checked'); } else { if (chk) chk.classList.remove('checked'); }
        });
      }

      document.getElementById('msCancel').addEventListener('click', exitSelectMode);
      document.getElementById('msSelectAll').addEventListener('click', () => { state.songs.forEach(s => state.selectedSongs.add(s.id)); updateSelectModeUI(); });
      document.getElementById('msAddToQueue').addEventListener('click', () => {
        const toAdd = state.songs.filter(s => state.selectedSongs.has(s.id));
        state.queue.push(...toAdd); safeStore.set('gm_queue', JSON.stringify(state.queue));
        showToast(toAdd.length + ' added to queue', '➕'); exitSelectMode(); renderQueueTab();
      });

      async function playSong(song) {
        if (!song) return; initAudioContext();
        state.currentSong = song; state.isPlaying = true;
        const existingIdx = state.queue.findIndex(s => s.id === song.id);
        if (existingIdx !== -1) { state.queueIndex = existingIdx; }
        else { state.queue.unshift(song); state.queueIndex = 0; safeStore.set('gm_queue', JSON.stringify(state.queue)); }
        const streamUrl = song.stream_url || '/audio/' + song.file_id;
        audio.src = streamUrl; audio.play().catch(e => console.warn('Play interrupted', e));
        updatePlayerUI(song); loadLyricsForSong(song);
        document.querySelectorAll('.song-item').forEach(el => { el.classList.toggle('playing', el.dataset.id === song.id); });
      }

      function updatePlayerUI(song) {
        const coverUrl = song.artwork_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80';
        document.getElementById('miniTitle').innerText = song.title;
        document.getElementById('miniArtist').innerText = song.artist || 'Grove Music';
        document.getElementById('miniCover').src = coverUrl;
        document.getElementById('miniPlayer').classList.add('active');
        document.getElementById('miniPlayBtn').innerText = '❚❚';
        document.getElementById('playerTitle').innerText = song.title;
        document.getElementById('playerArtist').innerText = song.artist || 'Grove Music';
        document.getElementById('playerCoverImg').src = coverUrl;
        document.getElementById('vinylCenterArt').src = coverUrl;
        document.getElementById('ctrlPlay').innerText = '❚❚';
        document.getElementById('lyricsTrackTitle').innerText = song.title;
        document.getElementById('lyricsTrackArtist').innerText = song.artist || 'Grove Music';
        document.getElementById('lyricsThumb').src = coverUrl;
        document.getElementById('lyrPlayBtn').innerText = '❚❚';
        const isFav = state.favorites.some(f => f.id === song.id);
        document.getElementById('playerFavToggle').classList.toggle('active', isFav);
        applyPlayerMode(state.playerMode);
      }

      function togglePlayPause() {
        if (!state.currentSong) { if (state.songs.length > 0) playSong(state.songs[0]); return; }
        if (audio.paused) {
          audio.play(); state.isPlaying = true;
          document.getElementById('ctrlPlay').innerText = '❚❚'; document.getElementById('miniPlayBtn').innerText = '❚❚'; document.getElementById('lyrPlayBtn').innerText = '❚❚'; document.getElementById('vinylDisc').classList.add('spinning');
        } else {
          audio.pause(); state.isPlaying = false;
          document.getElementById('ctrlPlay').innerText = '▶'; document.getElementById('miniPlayBtn').innerText = '▶'; document.getElementById('lyrPlayBtn').innerText = '▶'; document.getElementById('vinylDisc').classList.remove('spinning');
        }
      }

      function playNextSong() {
        if (state.queue.length === 0) return;
        if (state.shuffle) state.queueIndex = Math.floor(Math.random() * state.queue.length);
        else state.queueIndex = (state.queueIndex + 1) % state.queue.length;
        playSong(state.queue[state.queueIndex]);
      }
      function playPrevSong() {
        if (state.queue.length === 0) return;
        if (audio.currentTime > 3) { audio.currentTime = 0; return; }
        state.queueIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
        playSong(state.queue[state.queueIndex]);
      }

      audio.addEventListener('play', () => { state.isPlaying = true; document.getElementById('ctrlPlay').innerText = '❚❚'; document.getElementById('miniPlayBtn').innerText = '❚❚'; document.getElementById('lyrPlayBtn').innerText = '❚❚'; document.getElementById('vinylDisc').classList.add('spinning'); });
      audio.addEventListener('pause', () => { state.isPlaying = false; document.getElementById('ctrlPlay').innerText = '▶'; document.getElementById('miniPlayBtn').innerText = '▶'; document.getElementById('lyrPlayBtn').innerText = '▶'; document.getElementById('vinylDisc').classList.remove('spinning'); });
      audio.addEventListener('ended', () => { if (state.repeat === 'one') { audio.currentTime = 0; audio.play(); } else { playNextSong(); } });
      audio.addEventListener('timeupdate', () => {
        const cur = audio.currentTime || 0, dur = audio.duration || 0;
        const percent = dur > 0 ? (cur / dur) * 100 : 0;
        document.getElementById('miniProgressFill').style.width = percent + '%';
        document.getElementById('seekSlider').value = percent; document.getElementById('lyrSeekSlider').value = percent;
        document.getElementById('currentTimeLabel').innerText = formatTime(cur); document.getElementById('lyrCurTime').innerText = formatTime(cur);
        const rem = Math.max(0, dur - cur);
        document.getElementById('durationLabel').innerText = '-' + formatTime(rem); document.getElementById('lyrRemTime').innerText = '-' + formatTime(rem);
        syncLyricsTime(cur);
      });

      function formatTime(sec) { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

      document.getElementById('seekSlider').addEventListener('input', (e) => { if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration; });
      document.getElementById('lyrSeekSlider').addEventListener('input', (e) => { if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration; });

      document.getElementById('ctrlPlay').addEventListener('click', togglePlayPause);
      document.getElementById('miniPlayBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePlayPause(); });
      document.getElementById('lyrPlayBtn').addEventListener('click', togglePlayPause);
      document.getElementById('ctrlNext').addEventListener('click', playNextSong); document.getElementById('lyrNextBtn').addEventListener('click', playNextSong);
      document.getElementById('ctrlPrev').addEventListener('click', playPrevSong); document.getElementById('lyrPrevBtn').addEventListener('click', playPrevSong);

      document.getElementById('ctrlShuffle').addEventListener('click', function() { state.shuffle = !state.shuffle; this.classList.toggle('active', state.shuffle); });
      document.getElementById('ctrlRepeat').addEventListener('click', function() {
        if (!state.repeat) { state.repeat = true; this.classList.add('active'); }
        else if (state.repeat === true) { state.repeat = 'one'; this.innerText = '🔂'; }
        else { state.repeat = false; this.innerText = '🔁'; this.classList.remove('active'); }
      });

      document.getElementById('miniPlayer').addEventListener('click', () => document.getElementById('fullPlayer').classList.add('open'));
      document.getElementById('playerCloseBtn').addEventListener('click', () => document.getElementById('fullPlayer').classList.remove('open'));

      async function loadLyricsForSong(song) {
        if (!song || state.lyricsLoadedForSongId === song.id) return;
        state.lyricsLoadedForSongId = song.id; state.lyrics = []; state.lyricsActiveIndex = -1;
        const container = document.getElementById('lyricsContent'); container.innerHTML = '<div class="lyrics-empty-state">' + langData.loadingLyrics + '</div>';
        try {
          const res = await fetch('/api/app/lyrics?artist=' + encodeURIComponent(song.artist || '') + '&title=' + encodeURIComponent(song.title || ''));
          const data = await res.json();
          if (data.synced) { state.lyrics = parseLRC(data.lyrics); renderLyrics(state.lyrics); }
          else if (data.plain) { renderPlainLyrics(data.plain); }
          else { container.innerHTML = '<div class="lyrics-empty-state">Lyrics not found 🖤</div>'; }
        } catch (e) { container.innerHTML = '<div class="lyrics-empty-state">Error loading lyrics</div>'; }
      }

      function parseLRC(lrcText) {
        const lines = lrcText.split('\n'); const list = []; const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;
        lines.forEach(l => {
          let match; const text = l.replace(timeRegex, '').trim(); if (!text) return; timeRegex.lastIndex = 0;
          while ((match = timeRegex.exec(l)) !== null) {
            const min = parseInt(match[1], 10), sec = parseInt(match[2], 10), ms = match[3] ? parseInt(match[3].padEnd(3, '0').slice(0, 3), 10) : 0;
            list.push({ time: min * 60 + sec + ms / 1000, text });
          }
        });
        return list.sort((a, b) => a.time - b.time);
      }

      function renderLyrics(lines) {
        const c = document.getElementById('lyricsContent'); c.innerHTML = '';
        if (lines.length === 0) { c.innerHTML = '<div class="lyrics-empty-state">Lyrics not synced</div>'; return; }
        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
        lines.forEach((item, index) => {
          const div = document.createElement('div'); const isRtl = rtlRegex.test(item.text);
          div.className = 'lyrics-line ' + (isRtl ? 'rtl' : 'ltr'); div.innerText = item.text; div.dataset.index = index;
          div.addEventListener('click', () => { audio.currentTime = Math.max(0, item.time - 0.2); audio.play(); });
          c.appendChild(div);
        });
      }

      function renderPlainLyrics(plain) {
        const c = document.getElementById('lyricsContent'); c.innerHTML = '';
        const lines = plain.split('\n'); const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
        lines.forEach(lineText => {
          if (!lineText.trim()) return;
          const div = document.createElement('div'); const isRtl = rtlRegex.test(lineText);
          div.className = 'lyrics-line ' + (isRtl ? 'rtl' : 'ltr') + ' active'; div.innerText = lineText; c.appendChild(div);
        });
      }

      function syncLyricsTime(currentTime) {
        if (!state.lyrics || state.lyrics.length === 0) return;
        let activeIdx = -1;
        for (let i = 0; i < state.lyrics.length; i++) { if (currentTime >= state.lyrics[i].time) activeIdx = i; else break; }
        if (activeIdx !== state.lyricsActiveIndex) {
          state.lyricsActiveIndex = activeIdx;
          const container = document.getElementById('lyricsContent'); const allLines = container.querySelectorAll('.lyrics-line');
          allLines.forEach((el, idx) => {
            if (idx === activeIdx) { el.classList.add('active'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
            else el.classList.remove('active');
          });
        }
      }

      document.getElementById('openLyricsBtn').addEventListener('click', () => document.getElementById('lyricsView').classList.add('open'));
      document.getElementById('miniLyricsBtn').addEventListener('click', (e) => { e.stopPropagation(); document.getElementById('lyricsView').classList.add('open'); });
      document.getElementById('lyricsCloseBtn').addEventListener('click', () => document.getElementById('lyricsView').classList.remove('open'));

      const game = { active: false, paused: false, score: 0, combo: 0, notes: [], animFrame: null, lastSpawn: 0, speed: 340 };
      let lastGameTime = 0;

      function startRhythmGame() {
        if (!state.currentSong) { showToast('Select a song first', '⚠️'); return; }
        document.getElementById('rhythmGameView').classList.add('open');
        game.active = true; game.paused = false; game.score = 0; game.combo = 0; game.notes = [];
        updateGameHeader(); document.querySelectorAll('.game-falling-note').forEach(n => n.remove());
        if (audio.paused) audio.play(); lastGameTime = performance.now(); gameLoop(lastGameTime);
      }
      function pauseRhythmGame() { game.paused = true; audio.pause(); document.getElementById('gamePauseModal').classList.add('open'); }
      function resumeRhythmGame() { game.paused = false; document.getElementById('gamePauseModal').classList.remove('open'); audio.play(); lastGameTime = performance.now(); gameLoop(lastGameTime); }
      function exitRhythmGame() {
        game.active = false; game.paused = false; cancelAnimationFrame(game.animFrame);
        document.getElementById('rhythmGameView').classList.remove('open'); document.getElementById('gamePauseModal').classList.remove('open');
        document.querySelectorAll('.game-falling-note').forEach(n => n.remove());
      }

      function gameLoop(now) {
        if (!game.active || game.paused) return;
        const dt = (now - lastGameTime) / 1000; lastGameTime = now;
        if (now - game.lastSpawn > 480) { spawnGameNote(); game.lastSpawn = now; }
        const lanesContainer = document.getElementById('gameLanesContainer'); const containerHeight = lanesContainer.clientHeight; const hitLineY = containerHeight - 84;
        for (let i = game.notes.length - 1; i >= 0; i--) {
          const n = game.notes[i]; n.y += game.speed * dt; n.el.style.top = n.y + 'px';
          if (n.y > hitLineY + 60) { triggerHitFeedback('MISS', '#ef4444'); game.combo = 0; updateGameHeader(); n.el.remove(); game.notes.splice(i, 1); }
        }
        game.animFrame = requestAnimationFrame(gameLoop);
      }

      function spawnGameNote() {
        const lane = Math.floor(Math.random() * 4); const laneEl = document.querySelector('.game-lane[data-lane="' + lane + '"]');
        if (!laneEl) return;
        const noteEl = document.createElement('div'); noteEl.className = 'game-falling-note'; noteEl.style.top = '0px'; laneEl.appendChild(noteEl);
        game.notes.push({ lane, y: 0, el: noteEl });
      }

      function handleLaneTap(laneIndex) {
        if (!game.active || game.paused) return;
        if (state.haptics && TG?.HapticFeedback) { try { TG.HapticFeedback.impactOccurred('light'); } catch (e) {} }
        const containerHeight = document.getElementById('gameLanesContainer').clientHeight; const hitLineY = containerHeight - 84;
        let hitIdx = -1, minDist = 9999;
        for (let i = 0; i < game.notes.length; i++) {
          const n = game.notes[i];
          if (n.lane === laneIndex) { const dist = Math.abs(n.y - hitLineY); if (dist < minDist) { minDist = dist; hitIdx = i; } }
        }
        if (hitIdx !== -1 && minDist < 65) {
          const note = game.notes[hitIdx];
          if (minDist < 25) { game.score += 100; game.combo++; triggerHitFeedback('PERFECT! +100', '#10b981'); }
          else { game.score += 50; game.combo++; triggerHitFeedback('GOOD +50', '#06b6d4'); }
          note.el.remove(); game.notes.splice(hitIdx, 1); updateGameHeader();
        }
      }
      function triggerHitFeedback(text, color) {
        const fb = document.getElementById('gameFeedbackText'); fb.innerText = text; fb.style.color = color; fb.classList.add('show');
        setTimeout(() => fb.classList.remove('show'), 350);
      }
      function updateGameHeader() {
        document.getElementById('gameScoreLabel').innerText = 'SCORE: ' + game.score;
        document.getElementById('gameComboLabel').innerText = 'COMBO x' + game.combo;
      }

      document.querySelectorAll('.game-pad').forEach(pad => {
        const lane = parseInt(pad.dataset.lane, 10);
        const tap = (e) => { e.preventDefault(); pad.classList.add('pressed'); setTimeout(() => pad.classList.remove('pressed'), 120); handleLaneTap(lane); };
        pad.addEventListener('touchstart', tap, { passive: false }); pad.addEventListener('mousedown', tap);
      });
      document.querySelectorAll('.game-lane').forEach(laneEl => { laneEl.addEventListener('click', () => handleLaneTap(parseInt(laneEl.dataset.lane, 10))); });

      document.getElementById('openGameBtn').addEventListener('click', startRhythmGame);
      document.getElementById('gamePauseBtn').addEventListener('click', pauseRhythmGame);
      document.getElementById('gameResumeBtn').addEventListener('click', resumeRhythmGame);
      document.getElementById('gameRestartBtn').addEventListener('click', () => { document.getElementById('gamePauseModal').classList.remove('open'); startRhythmGame(); });
      document.getElementById('gameExitBtn').addEventListener('click', exitRhythmGame);

      function startBassOrbAnimation() {
        const orb = document.getElementById('bassOrb'); let t = 0;
        function animateOrb() {
          t += 0.05; let scale = 1.0;
          if (analyser && dataArray && state.isPlaying) { analyser.getByteFrequencyData(dataArray); const bassAvg = (dataArray[1] + dataArray[2] + dataArray[3]) / 3; scale = 1.0 + (bassAvg / 255) * 0.22; }
          else if (state.isPlaying) { scale = 1.0 + Math.sin(t * 3) * 0.08; }
          else { scale = 1.0 + Math.sin(t) * 0.02; }
          if (orb) orb.style.transform = 'scale(' + scale + ')';
          requestAnimationFrame(animateOrb);
        }
        animateOrb();
      }
      startBassOrbAnimation();

      function applyPlayerMode(mode) {
        state.playerMode = mode; safeStore.set('gm_player_mode', mode);
        document.getElementById('bassOrbWrapper').style.display = mode === 'orb' ? 'flex' : 'none';
        document.getElementById('vinylWrapper').style.display = mode === 'vinyl' ? 'flex' : 'none';
        document.getElementById('coverArtWrapper').style.display = mode === 'cover' ? 'block' : 'none';
      }

      const plNewInput = document.getElementById('plNewInput'); const plCreateBtn = document.getElementById('plCreateBtn');
      plNewInput.addEventListener('input', () => plCreateBtn.classList.toggle('active', plNewInput.value.trim().length > 0));
      plCreateBtn.addEventListener('click', () => {
        const name = plNewInput.value.trim(); if (!name) return;
        state.playlists.push({ id: 'pl_' + Date.now(), name, songs: [] });
        safeStore.set('gm_playlists', JSON.stringify(state.playlists));
        plNewInput.value = ''; plCreateBtn.classList.remove('active'); showToast('Playlist created', '📑'); renderPlaylistsTab();
      });

      function renderPlaylistsTab() {
        const c = document.getElementById('playlistsContainer'); c.innerHTML = '';
        if (state.playlists.length === 0) { c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">No playlists found</div>'; return; }
        state.playlists.forEach(pl => {
          const card = document.createElement('div'); card.className = 'pl-item-card';
          card.innerHTML = '<div class="pl-item-info"><div class="pl-item-icon">📑</div><div><div style="font-weight: 800; font-size: 14px;">' + pl.name + '</div><div style="font-size: 12px; color: var(--text-dim);">' + pl.songs.length + ' songs</div></div></div><div style="display: flex; gap: 8px;"><button class="pl-play-btn icon-btn">▶</button><button class="pl-del-btn icon-btn" style="color: #ef4444;">🗑</button></div>';
          card.querySelector('.pl-play-btn').addEventListener('click', (e) => { e.stopPropagation(); if (pl.songs.length === 0) { showToast('Playlist is empty', '⚠️'); return; } state.queue = [...pl.songs]; safeStore.set('gm_queue', JSON.stringify(state.queue)); playSong(pl.songs[0]); showToast('Playing ' + pl.name, '▶'); });
          card.querySelector('.pl-del-btn').addEventListener('click', (e) => { e.stopPropagation(); showConfirmDialog('Delete Playlist', 'Are you sure?', () => { state.playlists = state.playlists.filter(p => p.id !== pl.id); safeStore.set('gm_playlists', JSON.stringify(state.playlists)); showToast('Playlist deleted', '🗑'); renderPlaylistsTab(); }); });
          c.appendChild(card);
        });
      }

      function renderQueueTab() {
        const c = document.getElementById('queueList'); c.innerHTML = '';
        if (state.queue.length === 0) { c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">Queue is empty</div>'; return; }
        state.queue.forEach(s => c.appendChild(createSongElement(s)));
      }
      document.getElementById('clearQueueBtn').addEventListener('click', () => { showConfirmDialog('Clear Queue', 'Remove all songs?', () => { state.queue = []; safeStore.set('gm_queue', '[]'); renderQueueTab(); showToast('Queue cleared', '🗑'); }); });

      function renderFavoritesTab() {
        const c = document.getElementById('favSongList'); c.innerHTML = '';
        if (state.favorites.length === 0) { c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">No favorites found</div>'; return; }
        state.favorites.forEach(s => c.appendChild(createSongElement(s)));
      }

      function toggleFavorite(song) {
        const exists = state.favorites.some(f => f.id === song.id);
        if (exists) { state.favorites = state.favorites.filter(f => f.id !== song.id); showToast('Removed from favorites', '🤍'); }
        else { state.favorites.push(song); showToast('Added to favorites', '❤️'); }
        safeStore.set('gm_favorites', JSON.stringify(state.favorites));
        document.getElementById('playerFavToggle').classList.toggle('active', !exists); renderFavoritesTab();
      }
      document.getElementById('playerFavToggle').addEventListener('click', () => { if (state.currentSong) toggleFavorite(state.currentSong); });

      function openSongActionsSheet(song) {
        state.sheetTargetSong = song; document.getElementById('sheetTrackTitle').innerText = song.title;
        const isFav = state.favorites.some(f => f.id === song.id);
        document.getElementById('sheetFavLabel').innerText = isFav ? 'Remove from Favorites' : 'Add to Favorites';
        document.getElementById('dwSheet').classList.add('open');
      }

      document.getElementById('sheetCloseBtn').addEventListener('click', () => document.getElementById('dwSheet').classList.remove('open'));
      document.getElementById('actionPlayNow').addEventListener('click', () => { if (state.sheetTargetSong) playSong(state.sheetTargetSong); document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionPlayNext').addEventListener('click', () => { if (state.sheetTargetSong) { state.queue.splice(state.queueIndex + 1, 0, state.sheetTargetSong); safeStore.set('gm_queue', JSON.stringify(state.queue)); showToast('Will play next', '⏭'); } document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionAddToQueue').addEventListener('click', () => { if (state.sheetTargetSong) { state.queue.push(state.sheetTargetSong); safeStore.set('gm_queue', JSON.stringify(state.queue)); showToast('Added to queue', '➕'); renderQueueTab(); } document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionToggleFav').addEventListener('click', () => { if (state.sheetTargetSong) toggleFavorite(state.sheetTargetSong); document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionAddToPlaylist').addEventListener('click', () => { if (state.playlists.length === 0) showToast('Create a playlist first', '⚠️'); else { state.playlists[0].songs.push(state.sheetTargetSong); safeStore.set('gm_playlists', JSON.stringify(state.playlists)); showToast('Added to ' + state.playlists[0].name, '📑'); } document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionViewInChannel').addEventListener('click', () => { if (state.sheetTargetSong && state.sheetTargetSong.channel_msg_id) TG?.openTelegramLink?.('https://t.me/Grove_street_music/' + state.sheetTargetSong.channel_msg_id); else TG?.openTelegramLink?.('https://t.me/Grove_street_music'); document.getElementById('dwSheet').classList.remove('open'); });
      document.getElementById('actionSendToChat').addEventListener('click', async () => {
        if (!state.sheetTargetSong) return;
        showToast('Sending...', '📤'); document.getElementById('dwSheet').classList.remove('open');
        try { const res = await fetch('/api/app/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: currentUserId, fileId: state.sheetTargetSong.file_id }) }); const d = await res.json(); if (d.ok) showToast('Sent to Telegram', '✅'); else showToast('Error sending', '⚠️'); } catch (e) { showToast('Connection error', '⚠️'); }
      });

      document.getElementById('settingsBtn').addEventListener('click', () => document.getElementById('settingsModal').classList.add('open'));
      document.getElementById('settingsCloseBtn').addEventListener('click', () => document.getElementById('settingsModal').classList.remove('open'));

      document.querySelectorAll('.settings-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
          document.querySelectorAll('.settings-pane').forEach(p => p.classList.remove('active')); document.getElementById(btn.dataset.pane).classList.add('active');
        });
      });

      document.querySelectorAll('#paneThemes .settings-row-card').forEach(row => {
        row.addEventListener('click', () => { const t = row.dataset.theme; state.theme = t; safeStore.set('gm_theme', t); document.body.setAttribute('data-theme', t); showToast('Theme changed', '🎨'); });
      });
      document.querySelectorAll('#panePlayer .settings-row-card').forEach(row => {
        row.addEventListener('click', () => { applyPlayerMode(row.dataset.playerMode); showToast('Player style changed', '🎛'); });
      });
      document.querySelectorAll('#paneLanguage .settings-row-card').forEach(row => {
        row.addEventListener('click', async () => {
          const langCode = row.dataset.lang; currentLang = langCode; safeStore.set('gm_lang', langCode); applyLangToUI(); showToast('Language changed', '🌐');
          if (currentUserId) { try { await fetch('/api/app/lang?userId=' + currentUserId + '&lang=' + langCode); } catch (e) {} }
        });
      });

      document.getElementById('optHaptics').addEventListener('click', () => { state.haptics = !state.haptics; safeStore.set('gm_haptics', state.haptics); document.getElementById('hapticsStatus').innerText = state.haptics ? langData.enabled : 'Off'; });

      function showConfirmDialog(title, desc, onConfirm) {
        document.getElementById('confirmTitle').innerText = title; document.getElementById('confirmDesc').innerText = desc;
        state.dialogCallback = onConfirm; document.getElementById('confirmDialog').classList.add('open');
      }
      document.getElementById('confirmBtnYes').addEventListener('click', () => { if (state.dialogCallback) state.dialogCallback(); document.getElementById('confirmDialog').classList.remove('open'); state.dialogCallback = null; });
      document.getElementById('confirmBtnCancel').addEventListener('click', () => { document.getElementById('confirmDialog').classList.remove('open'); state.dialogCallback = null; });

      document.querySelectorAll('.nav-item').forEach(nav => {
        nav.addEventListener('click', () => {
          document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active')); nav.classList.add('active');
          const tabId = nav.dataset.tab; state.activeTab = tabId;
          document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active')); document.getElementById(tabId).classList.add('active');
          document.getElementById('chipsBar').style.display = tabId === 'tabLibrary' ? 'flex' : 'none';
          if (tabId === 'tabFavorites') renderFavoritesTab();
          if (tabId === 'tabPlaylists') renderPlaylistsTab();
          if (tabId === 'tabQueue') renderQueueTab();
        });
      });

      const searchInput = document.getElementById('searchInput'); const searchClear = document.getElementById('searchClear'); let searchTimeout = null;
      searchInput.addEventListener('input', () => {
        const val = searchInput.value; searchClear.style.display = val.length > 0 ? 'flex' : 'none';
        clearTimeout(searchTimeout); searchTimeout = setTimeout(() => { state.query = val; fetchSongs(true); }, 400);
      });
      searchClear.addEventListener('click', () => { searchInput.value = ''; searchClear.style.display = 'none'; state.query = ''; fetchSongs(true); });

      document.querySelectorAll('.chip').forEach(ch => {
        ch.addEventListener('click', () => { document.querySelectorAll('.chip').forEach(c => c.classList.remove('active')); ch.classList.add('active'); state.genre = ch.dataset.genre; fetchSongs(true); });
      });
      document.getElementById('refreshBtn').addEventListener('click', () => { showToast('Refreshing...', '🔄'); fetchSongs(true); });
      window.addEventListener('scroll', () => { if (state.activeTab !== 'tabLibrary' || state.loading || !state.hasMore) return; if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 700) fetchSongs(false); });

      fetchSongs(true);
    })();
  </script>
</body>
</html>`;
}
