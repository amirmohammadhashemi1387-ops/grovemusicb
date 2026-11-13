// ============================================================================
// Grove Music Bot — miniapp.js (Mini App Backend & Frontend v8.0)
// ============================================================================

export const ADMIN_IDS = [1113439693, 8480671643];
export const isAdminUser = (id) => ADMIN_IDS.includes(Number(id));
const BOT_USERNAME = 'grovemusicbot';
const DAILY_USER_LIMIT = 10;

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const buildChannelLink = (id) => 'https://t.me/Grove_street_music/' + id;

function getIranDayKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch (e) {
    return new Date(Date.now() + 3.5 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

async function getUserDailyUsed(userId, env) {
  if (!userId || isAdminUser(userId)) return 0;
  try {
    const dayKey = getIranDayKey();
    const row = await env.MY_DB.prepare('SELECT count FROM user_upload_quota WHERE user_id=? AND day_key=?')
      .bind(Number(userId), dayKey)
      .first();
    return row && Number.isFinite(Number(row.count)) ? Number(row.count) : 0;
  } catch (e) {
    return 0;
  }
}

const json = (d, s = 200) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });

const VALID_SORTS = new Set(['newest', 'title', 'artist']);
const VALID_LANGS = new Set(['fa', 'en', 'ru', 'ar']);

const GENRE_ALIAS_MAP = {
  phonk: ['phonk', 'funk', 'drift', 'baile', 'brazilian', 'cowbell', 'memphis', 'montagem'],
  rap: ['rap', 'hip-hop', 'hip hop', 'hiphop', 'trap', 'drill', 'grime', 'boom bap'],
  pop: ['pop', 'synthpop', 'synth-pop', 'indie pop', 'dance pop', 'dream pop', 'electropop', 'electro-pop', 'psychedelic pop'],
  electronic: ['electronic', 'electro', 'edm', 'house', 'techno', 'trance', 'dubstep', 'dnb', 'drum and bass', 'synthwave', 'synth-pop', 'synthpop', 'electropop', 'electro-pop', 'club', 'future bass'],
  rock: ['rock', 'metal', 'punk', 'alternative', 'indie rock', 'psychedelic rock', 'neo-psychedelia', 'psychedelic', 'grunge'],
};

const GENRE_ORDER = ['phonk', 'rap', 'pop', 'electronic', 'rock'];
const IGNORED_GENRE_TOKENS = new Set(['trend', 'remix', 'bass', 'other', 'all', 'dance', 'music', 'audio']);
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function sanitizeSortMode(raw) {
  const s = String(raw || '').toLowerCase().trim();
  return VALID_SORTS.has(s) ? s : 'newest';
}

function buildOrderByClause(sort) {
  if (sort === 'title') return ' ORDER BY lower(COALESCE(title, "")) ASC, rowid DESC';
  if (sort === 'artist') return ' ORDER BY lower(COALESCE(artist, "")) ASC, lower(COALESCE(title, "")) ASC, rowid DESC';
  return ' ORDER BY COALESCE(created_at, rowid) DESC, rowid DESC';
}

function buildScopeAndGenreWhereClause(rawGenre, params) {
  const slug = String(rawGenre || '').trim().toLowerCase();
  if (!slug || slug === 'all' || slug === 'channel') {
    return " AND channel_msg_id IS NOT NULL AND COALESCE(source, 'channel') != 'user'";
  }
  if (slug === 'explore') {
    return " AND source = 'user'";
  }
  let sql = " AND (channel_msg_id IS NOT NULL OR source = 'user')";
  const aliases = GENRE_ALIAS_MAP[slug];
  const uncatSql = '(genre IS NULL OR trim(genre) = "" OR lower(trim(genre)) IN ("other", "trend", "remix", "bass", "dance"))';
  if (aliases && aliases.length > 0) {
    const conds = aliases.map(
      () => '(lower(COALESCE(genre, "")) LIKE ? OR (' + uncatSql + ' AND (lower(COALESCE(title, "")) LIKE ? OR lower(COALESCE(artist, "")) LIKE ?)))'
    );
    for (const term of aliases) {
      const likeTerm = '%' + term + '%';
      params.push(likeTerm, likeTerm, likeTerm);
    }
    sql += ' AND (' + conds.join(' OR ') + ')';
    return sql;
  }
  params.push('%' + slug + '%');
  return sql + ' AND lower(COALESCE(genre, "")) LIKE ?';
}

function formatIndexAnchorLabel(row, sort) {
  if (sort === 'title' || sort === 'artist') {
    const txt = String(sort === 'artist' ? row.artist || '' : row.title || '').trim();
    const first = txt ? txt.charAt(0).toUpperCase() : '#';
    return /[A-Z0-9\u0600-\u06FF\u0400-\u04FF]/.test(first) ? first : '#';
  }
  const ts = Number(row.created_at || 0);
  if (ts > 1000000000) {
    const d = new Date(ts * 1000);
    return d.getUTCFullYear() + ' ' + EN_MONTHS[d.getUTCMonth()];
  }
  const msg = Number(row.channel_msg_id || row.id || 0);
  return msg > 0 ? '#' + msg : '#';
}

function sanitizeLang(raw, fallback = 'fa') {
  const s = String(raw || '').toLowerCase().trim().slice(0, 2);
  return VALID_LANGS.has(s) ? s : fallback;
}

function extractUserIdFromInitData(initData) {
  if (!initData || typeof initData !== 'string') return '';
  try {
    const params = new URLSearchParams(initData);
    const userRaw = params.get('user');
    if (!userRaw) return '';
    const user = JSON.parse(userRaw);
    return user && user.id ? String(user.id) : '';
  } catch (e) {
    return '';
  }
}

async function verifyTelegramInitData(initData, botToken) {
  if (!initData || typeof initData !== 'string' || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    const pairs = [];
    for (const [k, v] of params.entries()) {
      if (k !== 'hash') pairs.push(k + '=' + v);
    }
    pairs.sort();
    const dataCheckString = pairs.join('\n');
    const enc = new TextEncoder();
    const secretKey = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const botKeyBytes = await crypto.subtle.sign('HMAC', secretKey, enc.encode(botToken));
    const finalKey = await crypto.subtle.importKey('raw', botKeyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sigBuf = await crypto.subtle.sign('HMAC', finalKey, enc.encode(dataCheckString));
    const computedHex = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (computedHex.toLowerCase() !== hash.toLowerCase()) return null;
    const uid = extractUserIdFromInitData(initData);
    return uid || null;
  } catch (e) {
    return null;
  }
}

async function resolveAuthenticatedUserId(req, bodyObj, urlObj, env) {
  const initData =
    (bodyObj && bodyObj.initData) ||
    req.headers.get('x-telegram-init-data') ||
    (urlObj && urlObj.searchParams.get('initData')) ||
    '';
  const botToken = env && env.BOT_TOKEN ? String(env.BOT_TOKEN) : '';
  if (initData && botToken && botToken !== 'mock-token') {
    const verifiedId = await verifyTelegramInitData(initData, botToken);
    if (verifiedId) return verifiedId;
  }
  const claimedId = String(
    (bodyObj && bodyObj.userId) ||
      (urlObj && urlObj.searchParams.get('userId')) ||
      extractUserIdFromInitData(initData) ||
      ''
  ).trim();
  if (env && env.ALLOW_PREVIEW_ADMIN && claimedId && claimedId !== 'guest') {
    return claimedId;
  }
  return '';
}

function isBlockedArtHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true;
  if (h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^0\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}

async function tgApiLocal(m, p, env) {
  const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + m, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || m + ' failed');
  return d;
}

function sanitizeKeyboard(kb) {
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

const LANG_NAME_MAP = {
  fa: 'Persian (Farsi)',
  en: 'English',
  ar: 'Arabic',
  ru: 'Russian',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  tr: 'Turkish',
  ja: 'Japanese',
  ko: 'Korean',
};

const START_MYSONGS_PROMPTS = {
  fa: {
    text: '🎵 لطفا آهنگ‌های خود را به صورت فایل <b>MP3</b> یا <b>M4A</b> ارسال کنید.\n\nپس از ارسال فایل‌ها روی دکمه <b>ذخیره</b> بزنید:',
    save: '✅ ذخیره',
    cancel: '❌ لغو',
  },
  en: {
    text: '🎵 Please send your songs as <b>MP3</b> or <b>M4A</b> files.\n\nTap <b>Save</b> when you are done:',
    save: '✅ Save',
    cancel: '❌ Cancel',
  },
  ru: {
    text: '🎵 Отправьте свои треки в формате <b>MP3</b> или <b>M4A</b>.\n\nЗатем нажмите <b>Сохранить</b>:',
    save: '✅ Сохранить',
    cancel: '❌ Отмена',
  },
  ar: {
    text: '🎵 يرجى إرسال أغانيك بصيغة <b>MP3</b> أو <b>M4A</b>.\n\nثم اضغط على <b>حفظ</b>:',
    save: '✅ حفظ',
    cancel: '❌ إلغاء',
  },
};

export async function handleMiniApp(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;

  if (p === '/app' || p === '/app/') {
    return new Response(buildMiniAppHTML(), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (p === '/app/app.js') {
    return new Response(buildMiniAppJS(), {
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (p === '/api/app/me') {
    let bodyObj = null;
    if (req.method === 'POST') {
      try { bodyObj = await req.json(); } catch (e) {}
    }
    const authId = await resolveAuthenticatedUserId(req, bodyObj, url, env);
    const used = authId ? await getUserDailyUsed(authId, env) : 0;
    const isAdmin = Boolean(authId && isAdminUser(authId));
    return json({
      ok: true,
      userId: authId || 'guest',
      isAdmin,
      quota: {
        used,
        limit: DAILY_USER_LIMIT,
        remaining: isAdmin ? 999999 : Math.max(0, DAILY_USER_LIMIT - used),
        isAdmin,
        dayKey: getIranDayKey(),
      },
    });
  }

  if (p === '/api/app/song' && req.method === 'GET') {
    const idParam = parseInt(url.searchParams.get('id') || '0', 10);
    if (!Number.isFinite(idParam) || idParam <= 0) {
      return json({ ok: false, error: 'Invalid song id' }, 400);
    }
    try {
      const row = await env.MY_DB.prepare(
        'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url, source, owner_id, created_at FROM songs WHERE rowid=? AND file_id IS NOT NULL'
      )
        .bind(idParam)
        .first();
      if (!row) return json({ ok: false, error: 'Song not found' }, 404);
      return json({ ok: true, song: row });
    } catch (e) {
      return json({ ok: false, error: 'Song lookup failed' }, 500);
    }
  }

  if (p === '/api/app/mysongs' && req.method === 'GET') {
    const authId = await resolveAuthenticatedUserId(req, null, url, env);
    const fromInit = extractUserIdFromInitData(url.searchParams.get('initData') || req.headers.get('x-telegram-init-data') || '');
    const uid = authId || fromInit;
    const dayKey = getIranDayKey();
    if (!uid || uid === 'guest') {
      return json({
        ok: true,
        songs: [],
        quota: { used: 0, limit: DAILY_USER_LIMIT, remaining: DAILY_USER_LIMIT, isAdmin: false, dayKey },
      });
    }
    const numUid = Number(uid);
    const isAdmin = isAdminUser(numUid);
    const used = await getUserDailyUsed(numUid, env);
    try {
      const { results } = await env.MY_DB.prepare(
        "SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url, source, owner_id, created_at FROM songs WHERE file_id IS NOT NULL AND source='user' AND owner_id=? ORDER BY COALESCE(created_at, rowid) DESC, rowid DESC LIMIT 200"
      )
        .bind(numUid)
        .all();
      return json({
        ok: true,
        songs: results || [],
        quota: {
          used,
          limit: DAILY_USER_LIMIT,
          remaining: isAdmin ? 999999 : Math.max(0, DAILY_USER_LIMIT - used),
          isAdmin,
          dayKey,
        },
      });
    } catch (e) {
      return json({ ok: false, songs: [], error: 'Failed to load my songs' }, 500);
    }
  }

  if (p === '/api/app/mysongs/start' && req.method === 'POST') {
    let bodyObj = {};
    try { bodyObj = await req.json(); } catch (e) {}
    const verifiedId = await resolveAuthenticatedUserId(req, bodyObj, url, env);
    const fromInit = extractUserIdFromInitData((bodyObj && bodyObj.initData) || req.headers.get('x-telegram-init-data') || '');
    const uid = verifiedId || fromInit || String((bodyObj && bodyObj.userId) || '').trim();
    if (!uid || uid === 'guest' || !/^\d+$/.test(uid)) {
      return json({ ok: false, error: 'NO_USER_ID' }, 401);
    }
    const numUid = Number(uid);
    const isAdmin = isAdminUser(numUid);
    const used = await getUserDailyUsed(numUid, env);
    if (!isAdmin && used >= DAILY_USER_LIMIT) {
      return json(
        {
          ok: false,
          error: 'QUOTA_EXCEEDED',
          quota: { used, limit: DAILY_USER_LIMIT, remaining: 0, isAdmin: false, dayKey: getIranDayKey() },
        },
        429
      );
    }
    let userLang = sanitizeLang(bodyObj && bodyObj.lang, '');
    if (!userLang) {
      try {
        const stRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(numUid).first();
        userLang = sanitizeLang(stRow && stRow.lang, 'fa');
      } catch (e) {
        userLang = 'fa';
      }
    }
    try {
      await env.MY_DB.prepare(
        'INSERT INTO user_states(chat_id,lang,state_type,payload) VALUES(?,?,?,?) ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload'
      )
        .bind(numUid, userLang, 'mysongs_upload', JSON.stringify({ draft: [] }))
        .run();
    } catch (e) {}

    const pr = START_MYSONGS_PROMPTS[userLang] || START_MYSONGS_PROMPTS.fa;
    let needStart = false;
    try {
      await tgApiLocal(
        'sendMessage',
        {
          chat_id: numUid,
          text: pr.text,
          parse_mode: 'HTML',
          reply_markup: sanitizeKeyboard({
            inline_keyboard: [[btn(pr.save, { callback_data: 'mysongs_save' }, 'success'), btn(pr.cancel, { callback_data: 'mysongs_cancel' }, 'danger')]],
          }),
        },
        env
      );
    } catch (e) {
      needStart = true;
    }
    return json({
      ok: true,
      needStart,
      botUrl: needStart ? 'https://t.me/' + BOT_USERNAME + '?start=mysongs' : 'https://t.me/' + BOT_USERNAME,
      quota: {
        used,
        limit: DAILY_USER_LIMIT,
        remaining: isAdmin ? 999999 : Math.max(0, DAILY_USER_LIMIT - used),
        isAdmin,
        dayKey: getIranDayKey(),
      },
    });
  }

  if (p === '/api/app/songs/delete' || (p === '/api/app/songs' && req.method === 'DELETE')) {
    let bodyObj = null;
    try { bodyObj = await req.json(); } catch (e) { bodyObj = {}; }
    const authId = await resolveAuthenticatedUserId(req, bodyObj, url, env);
    if (!authId) {
      return json({ ok: false, error: 'Authentication required' }, 401);
    }
    const rawIds = Array.isArray(bodyObj && bodyObj.ids) ? bodyObj.ids : [];
    const cleanIds = rawIds.map((x) => parseInt(x, 10)).filter((n) => Number.isFinite(n) && n > 0).slice(0, 100);
    if (cleanIds.length === 0) {
      return json({ ok: false, error: 'No song IDs provided' }, 400);
    }
    try {
      const placeholders = cleanIds.map(() => '?').join(',');
      if (isAdminUser(authId)) {
        await env.MY_DB.prepare('DELETE FROM songs WHERE rowid IN (' + placeholders + ')').bind(...cleanIds).run();
      } else {
        await env.MY_DB.prepare("DELETE FROM songs WHERE source='user' AND owner_id=? AND rowid IN (" + placeholders + ')')
          .bind(Number(authId), ...cleanIds)
          .run();
      }
      try {
        await env.MY_DB.prepare('DELETE FROM autogenre_jobs WHERE song_rowid IN (' + placeholders + ')').bind(...cleanIds).run();
      } catch (e) {}
      return json({ ok: true, deletedIds: cleanIds });
    } catch (e) {
      return json({ ok: false, error: 'Delete failed' }, 500);
    }
  }

  if (p === '/api/app/art' && req.method === 'GET') {
    const rawTarget = (url.searchParams.get('url') || '').trim();
    if (!rawTarget) return new Response('Missing url', { status: 400 });
    let target;
    try {
      target = new URL(rawTarget);
    } catch (e) {
      return new Response('Invalid url', { status: 400 });
    }
    if (!['http:', 'https:'].includes(target.protocol) || isBlockedArtHost(target.hostname)) {
      return new Response('Forbidden url', { status: 403 });
    }
    try {
      const upstream = await fetch(target.toString(), {
        signal: AbortSignal.timeout(7000),
        headers: { 'User-Agent': 'GroveMusicBot/8.0', Accept: 'image/*' },
      });
      if (!upstream.ok) return new Response('Upstream error', { status: upstream.status });
      const ct = upstream.headers.get('content-type') || '';
      if (!/^image\//i.test(ct)) return new Response('Not an image', { status: 415 });
      const buf = await upstream.arrayBuffer();
      if (buf.byteLength > 8 * 1024 * 1024) return new Response('Too large', { status: 413 });
      return new Response(buf, {
        status: 200,
        headers: {
          'Content-Type': ct,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    } catch (e) {
      return new Response('Art proxy failed', { status: 502 });
    }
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
      const resHeaders = {
        'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      };
      if (upstream.headers.get('content-length')) resHeaders['Content-Length'] = upstream.headers.get('content-length');
      if (upstream.headers.get('content-range')) resHeaders['Content-Range'] = upstream.headers.get('content-range');
      return new Response(upstream.body, { status: upstream.status, headers: resHeaders });
    } catch (e) {
      return new Response('Audio stream error', { status: 500 });
    }
  }

  if (p === '/api/app/songs/index' && req.method === 'GET') {
    const genre = (url.searchParams.get('genre') || 'channel').trim();
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const sort = sanitizeSortMode(url.searchParams.get('sort'));
    const params = [];
    let where = ' WHERE file_id IS NOT NULL';
    where += buildScopeAndGenreWhereClause(genre, params);
    if (q) {
      where += ' AND (lower(COALESCE(title, "")) LIKE ? OR lower(COALESCE(artist, "")) LIKE ? OR lower(COALESCE(genre, "")) LIKE ?)';
      const likeQ = '%' + q.toLowerCase() + '%';
      params.push(likeQ, likeQ, likeQ);
    }
    const orderBy = buildOrderByClause(sort);
    try {
      const { results } = await env.MY_DB.prepare(
        'SELECT rowid AS id, title, artist, channel_msg_id, created_at FROM songs' + where + orderBy
      )
        .bind(...params)
        .all();
      const rows = results || [];
      const total = rows.length;
      const anchors = [];
      if (total > 0) {
        const step = Math.max(1, Math.floor(total / 90));
        let lastLabel = null;
        for (let i = 0; i < total; i += step) {
          const lbl = formatIndexAnchorLabel(rows[i], sort);
          if (anchors.length === 0 || lbl !== lastLabel || i + step >= total) {
            anchors.push({ o: i, l: lbl });
            lastLabel = lbl;
          }
        }
        const lastRowLbl = formatIndexAnchorLabel(rows[total - 1], sort);
        if (anchors[anchors.length - 1].o !== total - 1) {
          anchors.push({ o: total - 1, l: lastRowLbl });
        }
      }
      return json({ ok: true, total, sort, anchors });
    } catch (e) {
      return json({ ok: false, total: 0, anchors: [] }, 500);
    }
  }

  if (p === '/api/app/songs' && req.method === 'GET') {
    const limitParam = parseInt(url.searchParams.get('limit') || '20', 10) || 20;
    const limit = Math.min(200, Math.max(1, limitParam));
    const hasExplicitOffset = url.searchParams.has('offset');
    const page = Math.max(0, parseInt(url.searchParams.get('page') || '0', 10) || 0);
    const offset = hasExplicitOffset ? Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0) : page * limit;
    const genre = (url.searchParams.get('genre') || 'channel').trim();
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const sort = sanitizeSortMode(url.searchParams.get('sort'));
    const shuffleFlag = url.searchParams.get('shuffle') === '1';

    const params = [];
    let where = ' WHERE file_id IS NOT NULL';
    where += buildScopeAndGenreWhereClause(genre, params);
    if (q) {
      where += ' AND (lower(COALESCE(title, "")) LIKE ? OR lower(COALESCE(artist, "")) LIKE ? OR lower(COALESCE(genre, "")) LIKE ?)';
      const likeQ = '%' + q.toLowerCase() + '%';
      params.push(likeQ, likeQ, likeQ);
    }
    const orderBy = shuffleFlag ? ' ORDER BY RANDOM()' : buildOrderByClause(sort);

    try {
      const countRow = await env.MY_DB.prepare('SELECT COUNT(*) AS cnt FROM songs' + where).bind(...params).first();
      const total = countRow && countRow.cnt ? Number(countRow.cnt) : 0;
      const sql =
        'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url, source, owner_id, created_at FROM songs' +
        where +
        orderBy +
        ' LIMIT ? OFFSET ?';
      const result = await env.MY_DB.prepare(sql).bind(...params, limit, shuffleFlag ? 0 : offset).all();
      return json({ ok: true, page, offset: shuffleFlag ? 0 : offset, limit, total, sort, songs: result.results || [] });
    } catch (e) {
      console.error('Mini App songs API error:', e && e.message ? e.message : e);
      return json({ ok: false, page, offset, limit, total: 0, sort, songs: [], error: 'Database query failed' }, 500);
    }
  }

  if (p === '/api/app/genres') {
    try {
      const { results } = await env.MY_DB.prepare(
        "SELECT title, artist, genre FROM songs WHERE file_id IS NOT NULL AND (channel_msg_id IS NOT NULL OR source = 'user')"
      ).all();
      const counts = new Map();
      for (const r of results || []) {
        const rawG = String(r.genre || '');
        const tokens = rawG.toLowerCase().split(/[,/|]+/).map((s) => s.trim()).filter(Boolean);
        const meaningful = tokens.filter((tk) => !IGNORED_GENRE_TOKENS.has(tk));
        const fallbackTxt = (String(r.artist || '') + ' ' + String(r.title || '')).toLowerCase();
        for (const slug of GENRE_ORDER) {
          const aliases = GENRE_ALIAS_MAP[slug] || [];
          const hit = meaningful.some((tk) => aliases.some((a) => tk.includes(a))) || (meaningful.length === 0 && aliases.some((a) => fallbackTxt.includes(a)));
          if (hit) counts.set(slug, (counts.get(slug) || 0) + 1);
        }
        rawG
          .split(/[,/|]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((part) => {
            const pl = part.toLowerCase();
            if (IGNORED_GENRE_TOKENS.has(pl)) return;
            const mapped = GENRE_ORDER.some((slug) => (GENRE_ALIAS_MAP[slug] || []).some((a) => pl.includes(a)));
            if (!mapped) {
              counts.set(part, (counts.get(part) || 0) + 1);
            }
          });
      }
      const genres = [];
      for (const slug of GENRE_ORDER) {
        if ((counts.get(slug) || 0) > 0) genres.push({ key: slug, count: counts.get(slug) });
      }
      for (const [k, v] of counts.entries()) {
        if (v > 0 && !GENRE_ORDER.includes(k)) genres.push({ key: k, count: v });
      }
      return json({ ok: true, genres: genres.slice(0, 20) });
    } catch (e) {
      return json({ ok: false, genres: [] });
    }
  }

  if (p === '/api/app/lyrics') {
    const rawArtist = url.searchParams.get('artist') || '';
    const rawTitle = url.searchParams.get('title') || '';
    if (!rawArtist && !rawTitle) return json({ notFound: true, message: 'Lyrics not found' });

    const normText = (s) =>
      String(s || '')
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/[\u200c\u064B-\u065F]/g, ' ')
        .replace(/@[a-zA-Z0-9_]+/g, ' ')
        .replace(/https?:\/\/\S+/gi, ' ')
        .replace(/\s*[\(\[][^\)\]]*(feat|ft|remix|slowed|speed|edit|prod|version|official|audio|video|lyrics|8d|320|128)[^\)\]]*[\)\]]/gi, ' ')
        .replace(/\s*\b(320|128)\s*(kbps)?\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    let cleanArtist = normText(rawArtist).replace(/\s*[,&]\s*.*$/, '').trim();
    let cleanTitle = normText(rawTitle);
    const dashPos = cleanTitle.indexOf(' - ');
    if (dashPos > 0) {
      const left = cleanTitle.slice(0, dashPos).trim();
      const right = cleanTitle.slice(dashPos + 3).trim();
      if (left && right && (!cleanArtist || left.toLowerCase().includes(cleanArtist.toLowerCase()) || cleanArtist.toLowerCase().includes(left.toLowerCase()))) {
        cleanTitle = right;
      } else if (/remix|slowed|speed|version|edit|live/i.test(right)) {
        cleanTitle = left;
      }
    }
    if (!cleanTitle) cleanTitle = normText(rawTitle);
    if (!cleanArtist) cleanArtist = normText(rawArtist);

    const KNOWN_TRANSLIT = {
      'یاس': 'Yas', 'شایع': 'Shayea', 'هیچکس': 'Hichkas', 'پیشرو': 'Reza Pishro',
      'رضا پیشرو': 'Reza Pishro', 'حصین': 'Ho3ein', 'تتلو': 'Amir Tataloo', 'امیر تتلو': 'Amir Tataloo',
      'محسن چاوشی': 'Mohsen Chavoshi', 'محسن یگانه': 'Mohsen Yeganeh', 'شادمهر': 'Shadmehr Aghili',
      'شادمهر عقیلی': 'Shadmehr Aghili', 'سیاوش قمیشی': 'Siavash Ghomayshi', 'هایده': 'Hayedeh',
      'ابی': 'Ebi', 'داریوش': 'Dariush', 'معین': 'Moein', 'گوگوش': 'Googoosh',
      'بهرام': 'Bahram', 'علی سورنا': 'Ali Sorena', 'زدبازی': 'Zedbazi', 'مهراد هیدن': 'Mehrad Hidden',
      'پوبون': 'Poobon', 'سوگند': 'Sogand', 'سپهر خلسه': 'Sepehr Khalse', 'رضا بهرام': 'Reza Bahram',
      'علی یاسینی': 'Ali Yasini', 'بهنام بانی': 'Behnam Bani', 'ماکان بند': 'Macan Band',
      'فرزاد فرزین': 'Farzad Farzin', 'سیروان خسروی': 'Sirvan Khosravi', 'عرفان طهماسبی': 'Erfan Tahmasbi',
    };
    const FA_MAP = { ا: 'a', آ: 'a', ب: 'b', پ: 'p', ت: 't', ث: 's', ج: 'j', چ: 'ch', ح: 'h', خ: 'kh', د: 'd', ذ: 'z', ر: 'r', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's', ض: 'z', ط: 't', ظ: 'z', ع: 'a', غ: 'gh', ف: 'f', ق: 'gh', ک: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', و: 'o', ه: 'h', ی: 'i', ئ: 'y', ة: 'h', ء: '' };
    const RU_MAP = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
    const translit = (txt) => {
      const tr = String(txt || '').trim();
      if (!tr) return '';
      if (KNOWN_TRANSLIT[tr]) return KNOWN_TRANSLIT[tr];
      let out = '';
      for (const ch of tr) {
        const low = ch.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(FA_MAP, ch)) out += FA_MAP[ch];
        else if (Object.prototype.hasOwnProperty.call(RU_MAP, low)) out += RU_MAP[low];
        else out += ch;
      }
      return out.replace(/\s+/g, ' ').trim();
    };

    const pairs = [{ artist: cleanArtist, title: cleanTitle }];
    const hasNonLatin = /[^\u0000-\u024F\s\-'".,!?()0-9]/.test(cleanArtist + ' ' + cleanTitle);
    if (hasNonLatin) {
      const tArtist = translit(cleanArtist);
      const tTitle = translit(cleanTitle);
      if (tArtist || tTitle) pairs.push({ artist: tArtist || cleanArtist, title: tTitle || cleanTitle });
      try {
        const itRes = await fetch(
          'https://itunes.apple.com/search?term=' + encodeURIComponent(cleanArtist + ' ' + cleanTitle) + '&entity=song&limit=1',
          { signal: AbortSignal.timeout(3500) }
        );
        if (itRes.ok) {
          const itJson = await itRes.json();
          const tr = itJson && itJson.results && itJson.results[0];
          if (tr && tr.trackName) {
            pairs.push({ artist: tr.artistName || cleanArtist, title: normText(tr.trackName) });
          }
        }
      } catch (e) {}
    }

    const pickBestLrclib = (list) => {
      if (!Array.isArray(list)) return null;
      const synced = list.find((item) => item && item.syncedLyrics);
      if (synced) return { synced: true, lyrics: synced.syncedLyrics };
      const plain = list.find((item) => item && item.plainLyrics);
      if (plain) return { synced: false, lyrics: plain.plainLyrics };
      return null;
    };

    for (const pair of pairs) {
      if (pair.artist && pair.title) {
        try {
          const u = 'https://lrclib.net/api/get?artist_name=' + encodeURIComponent(pair.artist) + '&track_name=' + encodeURIComponent(pair.title);
          const r = await fetch(u, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'GroveMusicBot/8.0' } });
          if (r.ok) {
            const d = await r.json();
            if (d && (d.syncedLyrics || d.plainLyrics)) {
              return json({ ok: true, synced: !!d.syncedLyrics, lyrics: d.syncedLyrics || d.plainLyrics });
            }
          }
        } catch (e) {}
      }
      const searchQueries = ['https://lrclib.net/api/search?q=' + encodeURIComponent((pair.artist + ' ' + pair.title).trim())];
      if (pair.title && pair.title.length >= 2) {
        searchQueries.push('https://lrclib.net/api/search?track_name=' + encodeURIComponent(pair.title));
      }
      for (const u of searchQueries) {
        try {
          const r = await fetch(u, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'GroveMusicBot/8.0' } });
          if (r.ok) {
            const best = pickBestLrclib(await r.json());
            if (best) return json({ ok: true, synced: best.synced, lyrics: best.lyrics });
          }
        } catch (e) {}
      }
    }

    const decodeEntities = (html) =>
      html
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;|&#39;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

    for (const pair of pairs) {
      const qStr = (pair.artist + ' ' + pair.title).trim();
      if (!qStr) continue;
      try {
        const gs = await fetch('https://genius.com/api/search/multi?q=' + encodeURIComponent(qStr), {
          signal: AbortSignal.timeout(4000),
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GroveMusicBot/8.0)' },
        });
        if (gs.ok) {
          const gd = await gs.json();
          const sections = (gd && gd.response && Array.isArray(gd.response.sections) && gd.response.sections) || [];
          let hitUrl = '';
          for (const sec of sections) {
            const hits = Array.isArray(sec.hits) ? sec.hits : [];
            const songHit = hits.find((h) => h && h.type === 'song' && h.result && h.result.url);
            if (songHit) {
              hitUrl = songHit.result.url;
              break;
            }
          }
          if (hitUrl) {
            const pageRes = await fetch(hitUrl, {
              signal: AbortSignal.timeout(4500),
              headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GroveMusicBot/8.0)' },
            });
            if (pageRes.ok) {
              const html = await pageRes.text();
              const chunks = [];
              const containerRe = /<div[^>]*data-lyrics-container="true"[^>]*>([\s\S]*?)<\/div>(?=\s*(?:<div[^>]*data-lyrics-container|<div[^>]*class="Lyrics__Footer|<script|<\/div>))/gi;
              let m;
              while ((m = containerRe.exec(html)) !== null) chunks.push(m[1]);
              if (chunks.length === 0) {
                const looseRe = /data-lyrics-container="true"[^>]*>([\s\S]*?)<div[^>]*class="Lyrics__Footer/i;
                const lm = html.match(looseRe);
                if (lm) chunks.push(lm[1]);
              }
              if (chunks.length > 0) {
                const text = decodeEntities(
                  chunks.join('\n').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n').replace(/<[^>]+>/g, '')
                )
                  .replace(/\n{3,}/g, '\n\n')
                  .trim();
                if (text.length > 12) return json({ ok: true, synced: false, lyrics: text });
              }
            }
          }
        }
      } catch (e) {}
    }

    for (const pair of pairs) {
      if (!pair.artist || !pair.title) continue;
      try {
        const u = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(pair.artist) + '/' + encodeURIComponent(pair.title);
        const r = await fetch(u, { signal: AbortSignal.timeout(4000) });
        if (r.ok) {
          const d = await r.json();
          if (d && d.lyrics) return json({ ok: true, synced: false, lyrics: d.lyrics.trim() });
        }
      } catch (e) {}
    }

    return json({ notFound: true, message: 'Lyrics not found' });
  }

  if (p === '/api/app/lyrics/translate' && req.method === 'POST') {
    if (!env || !env.AI) {
      return json({ ok: false, error: 'AI binding unavailable' }, 503);
    }
    let body = {};
    try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'Invalid JSON' }, 400); }
    const lines = Array.isArray(body.lines) ? body.lines.map((x) => String(x || '').trim()).slice(0, 140) : [];
    if (lines.length === 0) return json({ ok: true, skipped: true, translations: [] });

    const skipLang = String(body.skipLang || 'none').toLowerCase().trim();
    const targetLang = String(body.targetLang || 'fa').toLowerCase().trim();
    const targetName = LANG_NAME_MAP[targetLang] || 'Persian (Farsi)';

    let detectedLang = 'unknown';
    try {
      const sample = lines.filter(Boolean).slice(0, 8).join('\n');
      const detRes = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          {
            role: 'system',
            content: 'Detect the primary language of the given song lyrics. Reply ONLY with the ISO 639-1 2-letter lowercase code (such as en, fa, ar, ru, fr, es, de, tr, ja, ko). Nothing else.',
          },
          { role: 'user', content: sample },
        ],
        temperature: 0,
        max_tokens: 8,
      });
      const code = String((detRes && detRes.response) || '')
        .toLowerCase()
        .replace(/[^a-z]/g, '')
        .slice(0, 2);
      if (code) detectedLang = code;
    } catch (e) {}

    if (detectedLang === targetLang || (skipLang !== 'none' && detectedLang === skipLang)) {
      return json({
        ok: true,
        skipped: true,
        detectedLang,
        targetLang,
        translations: lines.map(() => ''),
      });
    }

    const out = new Array(lines.length).fill('');
    const batchSize = 20;
    for (let start = 0; start < lines.length; start += batchSize) {
      const slice = lines.slice(start, start + batchSize);
      const indexed = slice.map((txt, idx) => idx + ': ' + txt).join('\n');
      try {
        const trRes = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [
            {
              role: 'system',
              content:
                'You are a poetic song-lyrics subtitle translator. Translate each numbered line naturally and concisely into ' +
                targetName +
                '. Return STRICT JSON ONLY as a JSON array of strings matching the exact length (' +
                slice.length +
                ') and order of the input lines. Do not include numbering prefixes in the strings, do not wrap in markdown, and do not add commentary.',
            },
            { role: 'user', content: indexed },
          ],
          temperature: 0.2,
          max_tokens: 1400,
        });
        const raw = String((trRes && trRes.response) || '').trim();
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        let parsed = null;
        if (jsonMatch) {
          try { parsed = JSON.parse(jsonMatch[0]); } catch (err) {}
        }
        if (Array.isArray(parsed)) {
          for (let j = 0; j < slice.length; j++) {
            out[start + j] = parsed[j] != null ? String(parsed[j]).replace(/^\d+\s*[:.)\-]\s*/, '').trim() : '';
          }
        } else {
          const fallbackLines = raw.split(/\r?\n/).map((l) => l.replace(/^\d+\s*[:.)\-]\s*/, '').trim()).filter(Boolean);
          for (let j = 0; j < slice.length; j++) {
            out[start + j] = fallbackLines[j] || '';
          }
        }
      } catch (e) {}
    }

    return json({ ok: true, skipped: false, detectedLang, targetLang, translations: out });
  }

  if (p === '/api/app/lang') {
    if (req.method === 'POST') {
      try {
        const b = await req.json();
        const rawUid = String(b.userId || b.chatId || extractUserIdFromInitData(b.initData) || '').trim();
        const validUid = rawUid && rawUid !== 'guest' && rawUid !== 'undefined' && rawUid !== 'null' ? rawUid : '';
        const lang = sanitizeLang(b.lang, 'fa');
        if (validUid) {
          const dbUid = /^\d+$/.test(validUid) ? Number(validUid) : validUid;
          await env.MY_DB.prepare(
            'INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang'
          )
            .bind(dbUid, lang)
            .run();
        }
        return json({ ok: true, lang, synced: Boolean(validUid) });
      } catch (e) {
        return json({ ok: false }, 400);
      }
    }
    const qUid = String(url.searchParams.get('userId') || '').trim();
    const initUid = extractUserIdFromInitData(
      url.searchParams.get('initData') || req.headers.get('x-telegram-init-data') || ''
    );
    const rawUid = qUid && qUid !== 'guest' && qUid !== 'undefined' && qUid !== 'null' ? qUid : initUid;
    let lang = null;
    if (rawUid && rawUid !== 'guest') {
      try {
        const dbUid = /^\d+$/.test(rawUid) ? Number(rawUid) : rawUid;
        const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(dbUid).first();
        if (r && r.lang) lang = sanitizeLang(r.lang, 'fa');
      } catch (e) {}
    }
    return json({ ok: true, lang: lang || 'fa', exists: Boolean(lang) });
  }

  if (p === '/api/app/send') {
    try {
      const b = await req.json();
      const verifiedId = await resolveAuthenticatedUserId(req, b, url, env);
      const fromInit = extractUserIdFromInitData(b.initData || req.headers.get('x-telegram-init-data') || '');
      const rawCandidate = [verifiedId, fromInit, b.chatId, b.userId]
        .map((v) => String(v || '').trim())
        .find((v) => v && v !== 'guest' && v !== 'null' && v !== 'undefined');
      const chatId = rawCandidate ? (/^-?\d+$/.test(rawCandidate) ? Number(rawCandidate) : rawCandidate) : '';
      const fileId = b.fileId;
      if (!chatId) return json({ ok: false, error: 'NO_USER_ID' }, 400);
      if (!fileId) return json({ ok: false, error: 'Missing fileId' }, 400);
      const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id=?').bind(fileId).first();
      if (!s) return json({ ok: false, error: 'Song not found' }, 404);
      const kb = [];
      if (s.channel_msg_id) kb.push([btn('🎵 View in Channel', { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
      const basePayload = {
        chat_id: chatId,
        audio: fileId,
        caption: '🎵 <b>' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '</b>\n\n🖤 <a href="https://t.me/Grove_street_music">@Grove_street_music</a>',
        parse_mode: 'HTML',
      };
      if (kb.length > 0) basePayload.reply_markup = sanitizeKeyboard({ inline_keyboard: kb });
      try {
        await tgApiLocal('sendAudio', basePayload, env);
        return json({ ok: true });
      } catch (audioErr) {
        if (basePayload.reply_markup) {
          try {
            const plainPayload = { chat_id: chatId, audio: fileId, caption: basePayload.caption, parse_mode: 'HTML' };
            await tgApiLocal('sendAudio', plainPayload, env);
            return json({ ok: true });
          } catch (plainErr) {}
        }
        if (s.channel_msg_id) {
          try {
            await tgApiLocal('copyMessage', {
              chat_id: chatId,
              from_chat_id: '@Grove_street_music',
              message_id: Number(s.channel_msg_id),
            }, env);
            return json({ ok: true });
          } catch (copyErr) {}
        }
        return json({ ok: false, error: audioErr && audioErr.message ? audioErr.message : 'Telegram send failed' }, 500);
      }
    } catch (e) {
      return json({ ok: false, error: e && e.message ? e.message : 'Send failed' }, 500);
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
  <script>
    window.__groveBootDone = false;
    (function () {
      function showBootBanner(msg, line) {
        if (window.__groveBootDone) return;
        var el = document.getElementById('groveBootError');
        if (!el && document.body) {
          el = document.createElement('div');
          el.id = 'groveBootError';
          el.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;z-index:9999;background:#b91c1c;color:#fff;padding:12px 14px;border-radius:14px;font:600 12px/1.5 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5);';
          document.body.appendChild(el);
        }
        if (el) el.textContent = 'App boot error: ' + msg + (line ? ' (line ' + line + ')' : '');
      }
      window.addEventListener('error', function (ev) {
        if (window.__groveBootDone) return;
        if (ev && ev.target && ev.target !== window) return;
        var msg = (ev && ev.message) || '';
        var file = (ev && ev.filename) || '';
        var line = (ev && ev.lineno) || 0;
        var stack = (ev && ev.error && ev.error.stack) || '';
        if (!msg || /^script error\\.?$/i.test(msg.trim()) || (!file && !stack) || (line <= 0 && stack.indexOf('/app/app.js') === -1)) return;
        if (file.indexOf('/app/app.js') !== -1 || stack.indexOf('/app/app.js') !== -1) showBootBanner(msg, line);
      }, true);
      window.addEventListener('unhandledrejection', function (ev) {
        if (window.__groveBootDone) return;
        var reason = ev && ev.reason;
        var msg = (reason && reason.message) ? reason.message : String(reason || '');
        var stack = (reason && reason.stack) || '';
        if (!msg || /^script error\\.?$/i.test(msg.trim())) return;
        if (stack.indexOf('/app/app.js') !== -1) showBootBanner(msg, 0);
      });
    })();
  </script>
  <style>
    :root {
      --bg: #08060d; --surface: #140f21; --surface-2: #1e1730; --surface-3: #2b2044;
      --primary: #a855f7; --primary-hover: #9333ea; --accent: #ec4899; --accent-cyan: #06b6d4;
      --text: #ffffff; --text-dim: #9ca3af; --text-muted: #6b7280;
      --border: rgba(255, 255, 255, 0.08); --border-light: rgba(255, 255, 255, 0.16);
      --radius-sm: 8px; --radius-md: 14px; --radius-lg: 20px; --radius-full: 9999px;
      --safe-top: max(env(safe-area-inset-top, 0px), var(--tg-safe-area-inset-top, 0px), var(--tg-content-safe-area-inset-top, 0px), var(--tg-safe-top-js, 0px));
      --safe-bottom: max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px), var(--tg-content-safe-area-inset-bottom, 0px), var(--tg-safe-bottom-js, 0px));
      --mini-bg: rgba(20, 14, 34, 0.96); --mini-bar-track: rgba(255, 255, 255, 0.12); --mini-bar-fill: linear-gradient(90deg, #c084fc, #f472b6, #22d3ee);
    }
    [data-theme="midnight"] { --bg: #030712; --surface: #0f172a; --surface-2: #1e293b; --surface-3: #334155; --primary: #3b82f6; --accent: #60a5fa; --mini-bg: rgba(13, 21, 38, 0.96); --mini-bar-track: rgba(148, 163, 184, 0.16); --mini-bar-fill: linear-gradient(90deg, #38bdf8, #818cf8, #22d3ee); }
    [data-theme="neon"] { --bg: #05050a; --surface: #0e0e1a; --surface-2: #191932; --surface-3: #26264d; --primary: #10b981; --accent: #06b6d4; --mini-bg: rgba(10, 14, 24, 0.96); --mini-bar-track: rgba(16, 185, 129, 0.16); --mini-bar-fill: linear-gradient(90deg, #34d399, #22d3ee, #a3e635); }
    [data-theme="rose"] { --bg: #0d060a; --surface: #1f0f19; --surface-2: #2e1726; --surface-3: #432238; --primary: #f43f5e; --accent: #fb7185; --mini-bg: rgba(30, 13, 24, 0.96); --mini-bar-track: rgba(251, 113, 133, 0.16); --mini-bar-fill: linear-gradient(90deg, #fb7185, #f472b6, #fda4af); }
    [data-theme="sunset"] { --bg: #0f0805; --surface: #1f120a; --surface-2: #331d10; --surface-3: #4a2b18; --primary: #f97316; --accent: #fbbf24; --mini-bg: rgba(32, 18, 9, 0.96); --mini-bar-track: rgba(251, 191, 36, 0.16); --mini-bar-fill: linear-gradient(90deg, #fb923c, #facc15, #f43f5e); }

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent !important; outline: none !important; user-select: none; -webkit-user-select: none; }
    html, body { max-width: 100%; overflow-x: clip; scrollbar-width: none; }
    html::-webkit-scrollbar:horizontal, body::-webkit-scrollbar:horizontal { height: 0 !important; display: none !important; }
    body { background-color: var(--bg); color: var(--text); font-family: 'Vazirmatn', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; min-height: 100vh; padding-top: var(--safe-top); padding-bottom: calc(var(--safe-bottom) + 142px); transition: background-color 0.3s ease; }
    body.overlay-scroll-lock { overflow: hidden !important; height: 100dvh; touch-action: none; }
    button, input, select { font-family: inherit; border: none; outline: none !important; background: none; color: inherit; }
    input, textarea { user-select: text; -webkit-user-select: text; }

    .top-header { position: sticky; top: 0; z-index: 40; background: rgba(14, 10, 24, 0.85); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-bottom: 1px solid var(--border); padding: 10px 16px; display: flex; flex-direction: column; gap: 10px; }
    .header-row { display: flex; align-items: center; justify-content: space-between; }
    .header-brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo { width: 36px; height: 36px; border-radius: var(--radius-md); background: linear-gradient(135deg, var(--primary), var(--accent)); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; color: #fff; box-shadow: 0 4px 14px rgba(168, 85, 247, 0.3); }
    .brand-title { font-weight: 800; font-size: 17px; letter-spacing: -0.3px; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
    .icon-btn { width: 40px; height: 40px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; color: var(--text); cursor: pointer; transition: transform 0.15s, background 0.15s, border-color 0.2s; flex-shrink: 0; }
    .icon-btn:active { transform: scale(0.92); background: var(--surface-2); }
    .settings-icon-btn { width: 42px; height: 42px; background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 24%, var(--surface)), var(--surface-2)); border: 1px solid color-mix(in srgb, var(--primary) 42%, var(--border-light)); box-shadow: 0 4px 16px color-mix(in srgb, var(--primary) 26%, transparent), inset 0 1px 0 rgba(255,255,255,0.14); color: #fff; }
    .settings-icon-btn svg { transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
    .settings-icon-btn:active svg { transform: rotate(55deg); }

    .search-box { position: relative; width: 100%; }
    .search-input { width: 100%; height: 42px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0 40px; color: var(--text); font-size: 13px; transition: border-color 0.2s, background 0.2s; }
    .search-input:focus { border-color: var(--primary); background: var(--surface-2); }
    .search-icon { position: absolute; inset-inline-start: 13px; top: 50%; transform: translateY(-50%); color: var(--text-dim); pointer-events: none; display: flex; }
    .search-clear { position: absolute; inset-inline-end: 12px; top: 50%; transform: translateY(-50%); width: 22px; height: 22px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.14); display: none; align-items: center; justify-content: center; font-size: 11px; cursor: pointer; color: #fff; }

    .chips-row { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 10px 16px 6px; scroll-padding-inline: 16px; scrollbar-width: none; -webkit-mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 14px), transparent 100%); mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 14px), transparent 100%); }
    .chips-row::-webkit-scrollbar { display: none; }
    .chip { display: inline-flex; align-items: center; gap: 5px; padding: 6px 14px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); color: var(--text-dim); font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: all 0.2s; }
    .chip.active { background: var(--primary); color: #fff; border-color: var(--primary); box-shadow: 0 2px 10px rgba(168, 85, 247, 0.3); }
    .chip.chip-explore.active { background: linear-gradient(135deg, #06b6d4, #10b981); border-color: transparent; box-shadow: 0 2px 12px rgba(16, 185, 129, 0.35); }

    .library-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 4px 16px 8px; position: relative; z-index: 30; gap: 8px; }
    .toolbar-shuffle-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 12px; background: color-mix(in srgb, var(--primary) 16%, var(--surface)); border: 1px solid color-mix(in srgb, var(--primary) 34%, var(--border-light)); font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; transition: transform 0.14s, background 0.18s; }
    .toolbar-shuffle-btn:active { transform: scale(0.94); }
    .sort-wrap { position: relative; }
    .sort-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border-light); font-size: 12px; font-weight: 700; color: var(--text); cursor: pointer; transition: transform 0.14s, border-color 0.18s; }
    .sort-btn:active { transform: scale(0.95); }
    .sort-popup { position: absolute; top: calc(100% + 6px); inset-inline-start: 0; min-width: 170px; background: rgba(22, 16, 36, 0.94); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border-light); border-radius: 16px; padding: 6px; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65); z-index: 60; opacity: 0; pointer-events: none; transform: scale(0.88); transform-origin: top left; transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s ease; }
    [dir="rtl"] .sort-popup { transform-origin: top right; }
    .sort-popup.open { opacity: 1; pointer-events: auto; transform: scale(1); }
    .sort-option { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--text-dim); cursor: pointer; transition: background 0.15s, color 0.15s; text-align: start; }
    .sort-option:hover, .sort-option:active { background: rgba(255, 255, 255, 0.06); }
    .sort-option.active { color: var(--primary); background: rgba(168, 85, 247, 0.14); font-weight: 700; }

    .tab-view { display: none; padding: 6px 14px 16px 6px; position: relative; }
    .tab-view.active { display: block; }
    .tab-head-row { display: flex; justify-content: space-between; align-items: center; margin: 6px 0 14px; padding: 0 10px; gap: 10px; flex-wrap: wrap; }
    .tab-head-title { font-size: 16px; font-weight: 800; }
    .tab-head-actions { display: flex; align-items: center; gap: 8px; }

    .scrubber-host { position: relative; }
    .fast-scrubber { position: fixed; right: 2px; top: 158px; bottom: calc(var(--safe-bottom) + 140px); width: 22px; z-index: 46; display: none; align-items: center; justify-content: flex-end; touch-action: none; direction: ltr; }
    .fast-scrubber.visible { display: flex; }
    .fast-scrubber.sheet-mode { position: absolute; right: 2px; top: 6px; bottom: 8px; z-index: 25; }
    .fast-scrubber.pl-mode { position: absolute; right: 2px; top: calc(var(--safe-top) + 74px); bottom: calc(var(--safe-bottom) + 86px); z-index: 25; }
    .fast-scrubber-rail { width: 4px; height: 100%; border-radius: 999px; background: rgba(255, 255, 255, 0.09); margin-right: 3px; position: relative; transition: background 0.2s, width 0.2s; }
    .fast-scrubber.active .fast-scrubber-rail { width: 5.5px; background: rgba(255, 255, 255, 0.2); }
    .fast-scrubber-thumb { position: absolute; right: -2px; width: 8px; height: 34px; border-radius: 999px; background: linear-gradient(180deg, var(--primary), var(--accent)); box-shadow: 0 0 10px color-mix(in srgb, var(--primary) 70%, transparent); transform: translateY(-50%); top: 17px; transition: width 0.16s, height 0.16s; }
    .fast-scrubber.active .fast-scrubber-thumb { width: 10px; height: 42px; right: -2.25px; }
    .fast-scrubber-bubble { position: fixed; right: 32px; z-index: 220; background: color-mix(in srgb, var(--surface-2) 94%, #000); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid color-mix(in srgb, var(--primary) 55%, var(--border-light)); color: #fff; font-size: 13px; font-weight: 800; padding: 7px 14px; border-radius: 999px; white-space: nowrap; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.62); pointer-events: none; opacity: 0; transform: translateY(-50%) scale(0.86); transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1); direction: ltr; }
    .fast-scrubber-bubble.visible { opacity: 1; transform: translateY(-50%) scale(1); }

    .song-item { display: flex; align-items: center; gap: 11px; padding: 8px 6px; border-radius: var(--radius-md); background: transparent; transition: background 0.15s, transform 0.12s; cursor: pointer; position: relative; direction: ltr; }
    .song-item:active { background: rgba(255, 255, 255, 0.04); }
    .song-item.playing { background: rgba(168, 85, 247, 0.13); border: 1px solid rgba(168, 85, 247, 0.28); }
    .song-item.dragging-row { opacity: 0.72; background: var(--surface-2); transform: scale(1.01); z-index: 10; }
    .drag-handle { width: 22px; height: 34px; display: flex; align-items: center; justify-content: center; color: var(--text-muted); flex-shrink: 0; cursor: grab; touch-action: none; }
    .drag-handle:active { color: var(--primary); cursor: grabbing; }
    .song-cover { width: 48px; height: 48px; border-radius: 12px; background: var(--surface-2); flex-shrink: 0; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    .song-cover.compact { width: 40px; height: 40px; border-radius: 10px; }
    .song-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .song-cover-wave { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.52); display: none; align-items: center; justify-content: center; gap: 2px; }
    .song-item.playing .song-cover-wave { display: flex; }
    .wave-bar { width: 3px; height: 14px; background: var(--primary); border-radius: 2px; animation: waveAnim 0.8s ease-in-out infinite alternate; }
    .wave-bar:nth-child(2) { animation-delay: 0.2s; height: 20px; }
    .wave-bar:nth-child(3) { animation-delay: 0.4s; height: 10px; }
    @keyframes waveAnim { 0% { transform: scaleY(0.3); } 100% { transform: scaleY(1); } }
    .song-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: left; }
    .song-title { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; unicode-bidi: plaintext; }
    .song-artist { font-size: 12px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; unicode-bidi: plaintext; }
    .song-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
    .song-fav-btn { width: 34px; height: 34px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: var(--text-muted); cursor: pointer; transition: transform 0.16s, color 0.16s; }
    .song-fav-btn:active { transform: scale(0.84); }
    .song-fav-btn.liked { color: #f43f5e; }
    .song-dots-btn { width: 34px; height: 34px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: var(--text-muted); cursor: pointer; font-size: 18px; transition: color 0.15s, background 0.15s; }
    .song-dots-btn:active { color: var(--text); background: rgba(255, 255, 255, 0.08); }
    .song-checkbox { width: 24px; height: 24px; border-radius: 8px; border: 2px solid var(--border-light); display: none; align-items: center; justify-content: center; flex-shrink: 0; color: transparent; font-size: 13px; font-weight: 900; transition: all 0.15s; }
    body.select-mode .song-checkbox { display: flex; }
    body.select-mode .song-fav-btn, body.select-mode .song-dots-btn { display: none; }
    .song-checkbox.checked { background: var(--primary); border-color: var(--primary); color: #fff; }
    .track-index { width: 20px; font-size: 12px; font-weight: 700; color: var(--text-muted); text-align: center; flex-shrink: 0; font-variant-numeric: tabular-nums; }

    /* My Songs Section */
    .mysongs-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 10px 14px; direction: ltr; }
    .mysongs-header-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .mysongs-quota-pill { padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); border: 1px solid var(--border-light); font-size: 11px; font-weight: 800; color: var(--text-dim); font-variant-numeric: tabular-nums; }
    .mysongs-top-add { height: 38px; padding: 0 15px; border-radius: 999px; background: linear-gradient(135deg, #10b981, #06b6d4); color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 6px 18px rgba(16, 185, 129, 0.38); cursor: pointer; transition: transform 0.14s, opacity 0.18s; flex-shrink: 0; }
    .mysongs-top-add:active { transform: scale(0.93); }
    .mysongs-empty { min-height: 54vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 16px; padding: 24px 18px; }
    .mysongs-center-plus { width: 88px; height: 88px; border-radius: 28px; background: linear-gradient(135deg, #10b981, #06b6d4); color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 14px 36px rgba(16, 185, 129, 0.44); border: 2px solid rgba(255, 255, 255, 0.28); cursor: pointer; transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1); }
    .mysongs-center-plus:active { transform: scale(0.92); }
    .mysongs-empty-title { font-size: 16px; font-weight: 800; color: #fff; }
    .mysongs-empty-desc { font-size: 13px; color: var(--text-dim); max-width: 290px; line-height: 1.6; }

    .multiselect-bar { position: fixed; bottom: calc(var(--safe-bottom) + 68px); left: 12px; right: 12px; z-index: 98; background: rgba(22, 16, 36, 0.97); backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px); border: 1px solid var(--border-light); border-radius: 18px; padding: 10px 12px; display: none; align-items: center; justify-content: space-between; gap: 8px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65); flex-wrap: wrap; }
    #plMultiselectBar { flex-direction: column; align-items: stretch; gap: 9px; padding: 11px 12px; }
    .pl-ms-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .pl-ms-actions { display: grid; grid-template-columns: 44px 44px 1fr 1fr; gap: 7px; }
    .pl-ms-actions .ms-btn { padding: 8px 10px; justify-content: center; display: inline-flex; align-items: center; }
    body.select-mode #multiselectBar { display: flex; }
    body.pl-select-mode #plMultiselectBar { display: flex; }
    body.select-mode .mini-player, body.pl-select-mode .mini-player { opacity: 0; pointer-events: none; transform: translateY(14px); }
    .ms-info { font-size: 12px; font-weight: 800; color: #fff; white-space: nowrap; }
    .ms-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .ms-btn { padding: 7px 11px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 700; cursor: pointer; background: var(--surface-3); color: #fff; transition: transform 0.12s, opacity 0.15s; }
    .ms-btn:active { transform: scale(0.95); }
    .ms-btn.primary { background: var(--primary); }
    .ms-btn.danger { background: rgba(220, 38, 38, 0.85); }
    .ms-btn:disabled { opacity: 0.4; pointer-events: none; }

    .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; z-index: 50; background: rgba(14, 10, 24, 0.94); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid var(--border); height: calc(var(--safe-bottom) + 62px); padding-bottom: var(--safe-bottom); display: flex; align-items: center; justify-content: space-around; }
    .nav-item { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: var(--text-dim); font-size: 11px; font-weight: 600; cursor: pointer; transition: color 0.18s, transform 0.12s; }
    .nav-item:active { transform: scale(0.92); }
    .nav-icon-wrap { width: 42px; height: 26px; border-radius: 13px; display: inline-flex; align-items: center; justify-content: center; transition: background-color 0.2s, transform 0.2s, color 0.2s; }
    .nav-item.active { color: var(--primary); font-weight: 700; }
    .nav-item.active .nav-icon-wrap { background: rgba(168, 85, 247, 0.18); color: var(--primary); transform: translateY(-1px); }

    .mini-player { position: fixed; bottom: calc(var(--safe-bottom) + 66px); left: 12px; right: 12px; z-index: 96; height: 62px; background: var(--mini-bg, rgba(20, 14, 34, 0.96)); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border-light); border-radius: 16px; padding: 7px 10px 0; display: none; align-items: center; gap: 10px; cursor: pointer; box-shadow: 0 8px 26px rgba(0, 0, 0, 0.55); overflow: hidden; touch-action: pan-x; transition: bottom 0.26s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease, transform 0.2s ease; }
    .mini-player.active { display: flex; }
    body.pl-detail-open .mini-player { bottom: calc(var(--safe-bottom) + 14px); }
    .mini-wave-bar { position: absolute; top: 0; left: 10px; right: 10px; height: 3.5px; pointer-events: none; overflow: hidden; border-radius: 999px; background: var(--mini-bar-track, rgba(255, 255, 255, 0.12)); }
    .mini-progress-fill { width: 0%; height: 100%; border-radius: 999px; background: var(--mini-bar-fill, linear-gradient(90deg, #c084fc, #f472b6, #22d3ee)); box-shadow: 0 0 10px color-mix(in srgb, var(--primary) 75%, transparent); transition: width 0.16s linear; }
    .mini-avatar { width: 40px; height: 40px; position: relative; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .mini-mode-layer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.25s ease; pointer-events: none; }
    .mini-mode-layer.visible { opacity: 1; }
    .mini-cover-img { width: 40px; height: 40px; border-radius: 9px; object-fit: cover; background: var(--surface-3); }
    .mini-orb { width: 34px; height: 34px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, var(--accent), var(--primary) 58%, #3b82f6 100%); box-shadow: 0 0 14px color-mix(in srgb, var(--primary) 65%, transparent); transition: transform 0.1s ease-out; }
    .mini-vinyl { width: 38px; height: 38px; border-radius: 50%; background: repeating-radial-gradient(circle, #0d0d11 0 2px, #25252d 2px 3px); border: 1.5px solid rgba(255, 255, 255, 0.22); display: flex; align-items: center; justify-content: center; animation: spinVinyl 12s linear infinite paused; }
    .mini-vinyl.spinning { animation-play-state: running; }
    .mini-vinyl img { width: 16px; height: 16px; border-radius: 50%; object-fit: cover; border: 1px solid #000; }
    .mini-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .mini-title { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-artist { font-size: 11px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-controls { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
    .mini-btn { width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; border-radius: var(--radius-full); transition: transform 0.12s, background 0.15s; }
    .mini-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.1); }

    .full-player { position: fixed; inset: 0; z-index: 100; background: var(--bg); display: flex; flex-direction: column; padding: calc(var(--safe-top) + 12px) 20px calc(var(--safe-bottom) + 20px); overflow-y: auto; overflow-x: hidden; transform: translateY(100%); visibility: hidden; pointer-events: none; transition: transform 0.34s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.34s; will-change: transform; }
    .full-player.cover-mode-active { padding-left: 0; padding-right: 0; padding-bottom: 0; }
    .full-player.open { transform: translateY(0); visibility: visible; pointer-events: auto; }
    .full-player.dragging { visibility: visible; pointer-events: auto; transition: none !important; }
    .liquid-bg { position: fixed; top: 0; left: 0; right: 0; height: 100lvh; min-height: 100vh; z-index: 0; overflow: hidden; pointer-events: none; opacity: 0.9; transition: opacity 0.5s ease; background: linear-gradient(180deg, rgba(20, 14, 34, 0.95), #07050c); }
    .liquid-blob { position: absolute; border-radius: 50%; filter: blur(68px); opacity: 0.62; transition: background-color 0.6s ease, transform 8s ease-in-out; will-change: transform; }
    .liquid-blob.b1 { width: 300px; height: 300px; top: -60px; left: -60px; background: var(--primary); animation: blobDrift1 14s ease-in-out infinite alternate; }
    .liquid-blob.b2 { width: 280px; height: 280px; top: 18%; right: -70px; background: var(--accent); animation: blobDrift2 18s ease-in-out infinite alternate; }
    .liquid-blob.b3 { width: 260px; height: 260px; bottom: 8%; left: 15%; background: var(--accent-cyan); animation: blobDrift3 16s ease-in-out infinite alternate; }
    @keyframes blobDrift1 { from { transform: translate(0, 0) scale(1); } to { transform: translate(45px, 35px) scale(1.16); } }
    @keyframes blobDrift2 { from { transform: translate(0, 0) scale(1.05); } to { transform: translate(-40px, 50px) scale(0.92); } }
    @keyframes blobDrift3 { from { transform: translate(0, 0) scale(0.95); } to { transform: translate(30px, -40px) scale(1.12); } }
    .player-fg { position: relative; z-index: 2; display: flex; flex-direction: column; flex: 1; }

    .player-top-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; touch-action: none; }
    .full-player.cover-mode-active .player-top-bar { padding: 0 20px; margin-bottom: 8px; }
    .player-close-btn { width: 38px; height: 38px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.12); display: flex; align-items: center; justify-content: center; font-size: 16px; color: #fff; cursor: pointer; }
    .player-header-title { font-size: 12px; font-weight: 700; color: rgba(255, 255, 255, 0.72); letter-spacing: 0.8px; text-transform: uppercase; }

    .visualizer-area { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 260px; max-height: 340px; margin: 6px 0 12px; position: relative; touch-action: none; }
    .full-player.cover-mode-active .visualizer-area { margin: 0 0 -18px 0; min-height: 270px; max-height: 360px; padding: 10px 20px 26px; overflow: hidden; }
    .cover-ambient-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; opacity: 0; transition: opacity 0.45s ease; }
    .full-player.cover-mode-active .cover-ambient-canvas { opacity: 1; }

    .bass-orb-wrapper { position: relative; width: 240px; height: 240px; display: flex; align-items: center; justify-content: center; z-index: 2; }
    .bass-orb-scale { position: relative; width: 184px; height: 184px; display: flex; align-items: center; justify-content: center; will-change: transform; }
    .orb-glow { position: absolute; inset: -36px; border-radius: 50%; background: radial-gradient(circle, var(--primary) 0%, var(--accent) 44%, transparent 72%); filter: blur(26px); mix-blend-mode: screen; opacity: 0.72; pointer-events: none; will-change: transform, opacity; }
    .bass-orb { width: 184px; height: 184px; border-radius: 50%; background: radial-gradient(circle at 34% 32%, var(--accent), var(--primary) 52%, #3b82f6 95%); box-shadow: inset 0 0 32px rgba(255, 255, 255, 0.34); position: relative; }

    .vinyl-wrapper { width: 268px; height: 268px; position: relative; display: flex; align-items: center; justify-content: center; z-index: 2; }
    .vinyl-disc { width: 246px; height: 246px; border-radius: 50%; background: radial-gradient(circle at center, transparent 43%, rgba(255, 255, 255, 0.06) 44%, transparent 45%), repeating-radial-gradient(circle at center, #08080c 0px, #08080c 2px, #16161f 2.5px, #0c0c12 4px), #09090d; border: 2px solid rgba(255, 255, 255, 0.14); box-shadow: 0 18px 42px rgba(0, 0, 0, 0.85), inset 0 0 14px rgba(255, 255, 255, 0.12); position: relative; display: flex; align-items: center; justify-content: center; will-change: transform; }
    @keyframes spinVinyl { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .vinyl-sheen { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.09) 35deg, transparent 70deg, transparent 180deg, rgba(255,255,255,0.08) 215deg, transparent 255deg); pointer-events: none; }
    .vinyl-dust { position: absolute; inset: 0; border-radius: 50%; background-image: radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0); background-size: 26px 26px; opacity: 0.25; pointer-events: none; }
    .vinyl-label-ring { width: 102px; height: 102px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--accent)); padding: 4px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px rgba(0,0,0,0.7); position: relative; z-index: 2; }
    .vinyl-center-art { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; background: #111; }
    .vinyl-center-hole { position: absolute; width: 16px; height: 16px; background: #0b0912; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.45); z-index: 3; }
    .vinyl-tonearm { position: absolute; top: 4px; right: 2px; width: 84px; height: 140px; transform-origin: 64px 18px; transform: rotate(1deg) scale(1.015); transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), filter 0.6s ease; pointer-events: none; z-index: 6; }
    .vinyl-tonearm.engaged { transform: rotate(25deg) scale(1); filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45)); }

    .cover-stage-frameless { position: relative; z-index: 2; width: min(272px, 72vw); height: min(272px, 72vw); border-radius: 24px; overflow: hidden; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.16); background: var(--surface-2); transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1); }
    .cover-art-view { width: 100%; height: 100%; overflow: hidden; }
    .cover-art-view img { width: 100%; height: 100%; object-fit: cover; display: block; }

    .player-bottom-dock { position: relative; z-index: 3; display: flex; flex-direction: column; }
    .full-player.cover-mode-active .player-bottom-dock { background: color-mix(in srgb, var(--surface) 90%, rgba(8, 6, 13, 0.94)); backdrop-filter: blur(26px) saturate(1.3); -webkit-backdrop-filter: blur(26px) saturate(1.3); border-top: 1px solid rgba(255, 255, 255, 0.14); border-radius: 30px 30px 0 0; padding: 18px 20px calc(var(--safe-bottom) + 22px); box-shadow: 0 -16px 44px rgba(0, 0, 0, 0.62); }

    .player-meta { margin: 6px 0 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; direction: ltr; }
    .player-meta-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; text-align: left; }
    .player-title { font-size: 20px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; }
    .player-artist { font-size: 14px; color: rgba(255, 255, 255, 0.72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; }
    .player-share-btn { width: 42px; height: 42px; border-radius: 14px; background: color-mix(in srgb, var(--primary) 22%, rgba(255, 255, 255, 0.1)); border: 1px solid color-mix(in srgb, var(--primary) 42%, rgba(255, 255, 255, 0.18)); color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32); transition: transform 0.14s, background 0.18s; }
    .player-share-btn:active { transform: scale(0.9); }

    .player-quick-actions { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; }
    .p-action-btn { flex: 1; height: 42px; border-radius: var(--radius-md); background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.14); display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; transition: background 0.15s, transform 0.1s; backdrop-filter: blur(10px); }
    .p-action-btn.icon-only { flex: 0 0 46px; padding: 0; }
    .p-action-btn:active { transform: scale(0.95); background: rgba(255, 255, 255, 0.16); }
    .p-action-btn.active { background: rgba(168, 85, 247, 0.28); border-color: var(--primary); color: #fff; }

    .player-seeker { margin-bottom: 16px; }
    .wavy-seeker { position: relative; width: 100%; height: 22px; display: flex; align-items: center; }
    .wavy-svg { width: 100%; height: 100%; display: block; overflow: visible; }
    .wavy-thumb { position: absolute; width: 13px; height: 13px; border-radius: 50%; background: #ffffff; box-shadow: 0 0 0 2.5px rgba(255, 255, 255, 0.3), 0 0 12px rgba(255, 255, 255, 0.72); left: 0%; top: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 2; }
    .wavy-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; margin: 0; z-index: 3; }
    .seek-time-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: rgba(255, 255, 255, 0.7); margin-top: 4px; font-variant-numeric: tabular-nums; direction: ltr; }
    .duration-toggle-btn { padding: 2px 6px; border-radius: 8px; cursor: pointer; transition: transform 0.12s, background 0.15s; font-variant-numeric: tabular-nums; }
    .duration-toggle-btn:active { transform: scale(0.92); background: rgba(255, 255, 255, 0.12); }

    .player-controls { display: flex; align-items: center; justify-content: space-between; padding: 0 8px; margin-bottom: 8px; direction: ltr; }
    .ctrl-sub-btn { position: relative; width: 42px; height: 42px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: rgba(255, 255, 255, 0.58); cursor: pointer; transition: color 0.18s, background-color 0.18s, transform 0.12s; }
    .ctrl-sub-btn:active { transform: scale(0.9); }
    .ctrl-sub-btn.active { color: #ffffff; background: rgba(168, 85, 247, 0.22); box-shadow: inset 0 0 0 1px rgba(168, 85, 247, 0.48); }
    .ctrl-sub-btn.active::after { content: ''; position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: var(--primary); box-shadow: 0 0 6px var(--primary); }
    .ctrl-step-btn { width: 48px; height: 48px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.12); transition: transform 0.12s, background 0.16s; }
    .ctrl-step-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.16); }
    .ctrl-play-btn { width: 66px; height: 66px; border-radius: 50% !important; background: linear-gradient(135deg, var(--primary), var(--accent)) !important; display: flex; align-items: center; justify-content: center; color: #fff !important; cursor: pointer; border: 1.5px solid rgba(255, 255, 255, 0.3) !important; box-shadow: 0 10px 28px rgba(168, 85, 247, 0.45) !important; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease; }
    .ctrl-play-btn:active { transform: scale(0.91); }
    .ctrl-play-btn.toggled { animation: playPop 0.34s cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes playPop { 0% { transform: scale(0.88); } 55% { transform: scale(1.06); } 100% { transform: scale(1); } }

    /* Locked Lyrics View (Change 7) */
    .lyrics-view { position: fixed; inset: 0; z-index: 200; background: linear-gradient(180deg, #1b1629 0%, #09070f 100%); display: none; flex-direction: column; overflow: hidden; overscroll-behavior: none; width: 100%; height: 100%; max-height: 100dvh; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); }
    .lyrics-view.open { display: flex; }
    .lyrics-top-bar { position: relative; z-index: 12; display: flex; align-items: center; justify-content: space-between; padding: 12px 18px; background: rgba(16, 12, 26, 0.84); backdrop-filter: blur(18px) saturate(1.4); -webkit-backdrop-filter: blur(18px) saturate(1.4); border-bottom: 1px solid rgba(255, 255, 255, 0.12); flex-shrink: 0; touch-action: none; }
    .lyrics-track-info { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .lyrics-thumb { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; background: #222; flex-shrink: 0; }
    .lyrics-track-meta { display: flex; flex-direction: column; min-width: 0; }
    .lyrics-track-title { font-size: 15px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-track-artist { font-size: 13px; color: rgba(255, 255, 255, 0.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-round-btn { width: 36px; height: 36px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.14); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 15px; cursor: pointer; border: 1px solid rgba(255, 255, 255, 0.12); flex-shrink: 0; }
    .lyrics-content { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; padding: 28px 26px 64px; display: flex; flex-direction: column; gap: 20px; -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 5%, #000 95%, transparent 100%); mask-image: linear-gradient(180deg, transparent 0%, #000 5%, #000 95%, transparent 100%); }
    .lyrics-content::-webkit-scrollbar { display: none; }
    .lyrics-line { display: flex; flex-direction: column; gap: 5px; font-size: 21px; font-weight: 700; line-height: 1.44; color: rgba(255, 255, 255, 0.42); transition: color 0.18s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); cursor: pointer; will-change: transform; }
    .lyrics-line.rtl { direction: rtl !important; text-align: right !important; transform-origin: right center; padding-left: 14px; }
    .lyrics-line.ltr { direction: ltr !important; text-align: left !important; transform-origin: left center; padding-right: 14px; }
    .lyrics-line.active { color: #ffffff !important; font-weight: 800; transform: scale(1.05); text-shadow: 0 0 18px rgba(255, 255, 255, 0.36); }
    .lyrics-line-main { color: inherit; font-weight: inherit; }
    .lyrics-line-sub { font-size: 13.5px; font-weight: 500; line-height: 1.45; color: rgba(255, 255, 255, 0.56); opacity: 0; transform: translateY(3px); transition: opacity 0.28s ease, transform 0.28s ease, color 0.2s ease; }
    .lyrics-line-sub.shown { opacity: 1; transform: translateY(0); }
    .lyrics-line.active .lyrics-line-sub { color: rgba(255, 255, 255, 0.85); }
    .lyrics-line-sub.rtl { direction: rtl; text-align: right; }
    .lyrics-line-sub.ltr { direction: ltr; text-align: left; }
    .lyrics-empty-state { margin: auto; text-align: center; color: rgba(255, 255, 255, 0.6); font-size: 15px; line-height: 1.7; padding: 20px; }
    .lyrics-bottom-bar { flex-shrink: 0; position: relative; z-index: 12; touch-action: none; background: rgba(12, 9, 20, 0.9); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); padding: 10px 20px 16px; display: flex; flex-direction: column; gap: 6px; border-top: 1px solid rgba(255, 255, 255, 0.09); }
    .lyrics-controls-row { display: flex; align-items: center; justify-content: center; gap: 32px; direction: ltr; }
    .lyrics-ctrl-btn { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; background: rgba(255, 255, 255, 0.08); transition: transform 0.12s; }
    .lyrics-ctrl-btn:active { transform: scale(0.9); }
    .lyrics-ctrl-play { width: 54px; height: 54px; border-radius: 50%; background: #fff; color: #0b0816; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45); cursor: pointer; transition: transform 0.12s; }
    .lyrics-ctrl-play:active { transform: scale(0.93); }

    .game-view { position: fixed; inset: 0; z-index: 210; background: radial-gradient(circle at 20% 20%, #1c1038 0%, #0a0718 52%, #05030b 100%); display: none; flex-direction: column; overflow: hidden; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); }
    .game-view.open { display: flex; }
    .game-stars { position: absolute; inset: 0; pointer-events: none; z-index: 1; background-image: radial-gradient(1.5px 1.5px at 18% 22%, rgba(255,255,255,0.65), transparent), radial-gradient(1px 1px at 72% 14%, rgba(236,72,153,0.7), transparent), radial-gradient(2px 2px at 42% 58%, rgba(6,182,212,0.55), transparent), radial-gradient(1px 1px at 84% 66%, rgba(255,255,255,0.55), transparent), radial-gradient(1.5px 1.5px at 26% 80%, rgba(168,85,247,0.7), transparent); background-size: 260px 260px; animation: driftStars 28s linear infinite; opacity: 0.7; }
    @keyframes driftStars { from { transform: translateY(0); } to { transform: translateY(260px); } }
    .game-mist { position: absolute; left: 0; right: 0; bottom: 0; height: 22%; background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--primary) 26%, transparent)); pointer-events: none; z-index: 2; }
    .game-header { position: relative; z-index: 10; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; background: rgba(11, 7, 24, 0.9); border-bottom: 1px solid rgba(255, 255, 255, 0.1); }
    .game-score-pill { display: flex; flex-direction: column; gap: 5px; min-width: 118px; padding: 7px 12px; border-radius: 14px; background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(168, 85, 247, 0.14)); border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15), 0 6px 16px rgba(0, 0, 0, 0.35); flex-shrink: 0; }
    .game-score-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .game-score-label { font-size: 10px; font-weight: 800; letter-spacing: 0.7px; text-transform: uppercase; color: rgba(255, 255, 255, 0.62); }
    .game-score-value { font-size: 18px; font-weight: 900; line-height: 1; color: #ffffff; font-variant-numeric: tabular-nums; text-shadow: 0 0 12px rgba(34, 211, 238, 0.45); transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1); }
    .game-score-value.pop { transform: scale(1.16); color: #67e8f9; }
    .game-score-meter { width: 100%; height: 3px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
    .game-score-bar { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #22d3ee, #a855f7, #ec4899); transition: width 0.2s ease-out; }
    .game-track-pill { flex: 1; min-width: 0; max-width: 190px; height: 32px; padding: 0 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; gap: 6px; }
    .game-track-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent-cyan); box-shadow: 0 0 8px var(--accent-cyan); flex-shrink: 0; }
    .game-track-name { font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .game-pause-btn { width: 42px; height: 42px; border-radius: 13px; background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 6px 16px rgba(0, 0, 0, 0.35); display: flex; align-items: center; justify-content: center; color: #ffffff; cursor: pointer; flex-shrink: 0; transition: transform 0.12s, background 0.15s; }
    .game-pause-btn:active { transform: scale(0.92); background: rgba(255, 255, 255, 0.18); }
    .game-lanes-container { flex: 1; position: relative; z-index: 5; overflow: hidden; direction: ltr; touch-action: none; }
    .game-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: pointer; }
    .game-pause-modal { position: absolute; inset: 0; background: rgba(4, 3, 10, 0.88); display: none; flex-direction: column; align-items: center; justify-content: center; gap: 14px; z-index: 30; }
    .game-pause-modal.open { display: flex; }
    .pause-title { font-size: 24px; font-weight: 900; color: #fff; margin-bottom: 8px; }
    .pause-action-btn { width: 220px; height: 48px; border-radius: var(--radius-md); background: var(--surface-2); border: 1px solid var(--border-light); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #fff; cursor: pointer; }
    .pause-action-btn.primary { background: var(--primary); border-color: var(--primary); }

    .pl-create-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 14px; margin-bottom: 16px; }
    .pl-card-title { font-size: 15px; font-weight: 800; margin-bottom: 10px; }
    .pl-input-row { display: flex; align-items: center; gap: 10px; }
    .pl-input { flex: 1; height: 42px; background: var(--surface-2); border: 1.5px solid rgba(255, 255, 255, 0.14); border-radius: var(--radius-md); padding: 0 14px; font-size: 13px; color: #fff; transition: border-color 0.2s; }
    .pl-input:focus { border-color: var(--primary); }
    .pl-create-btn { height: 42px; padding: 0 18px; border-radius: var(--radius-md); background: linear-gradient(135deg, var(--accent), var(--primary)); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; opacity: 0.4; pointer-events: none; transition: opacity 0.2s, transform 0.12s; }
    .pl-create-btn.active { opacity: 1; pointer-events: auto; }
    .pl-create-btn:active { transform: scale(0.96); }
    .pl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (min-width: 640px) { .pl-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .pl-grid-card { position: relative; aspect-ratio: 4 / 5; background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 10px; display: flex; flex-direction: column; justify-content: space-between; cursor: pointer; transition: transform 0.14s ease, border-color 0.2s; overflow: hidden; }
    .pl-grid-card:active { transform: scale(0.96); }
    .pl-grid-card.pl-selected { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.32); }
    .pl-card-check { position: absolute; top: 14px; right: 14px; z-index: 4; width: 24px; height: 24px; border-radius: 8px; background: rgba(12, 8, 22, 0.72); border: 2px solid rgba(255, 255, 255, 0.5); display: none; align-items: center; justify-content: center; color: transparent; font-size: 13px; font-weight: 900; }
    body.pl-select-mode .pl-card-check { display: flex; }
    .pl-card-check.checked { background: var(--primary); border-color: var(--primary); color: #fff; }
    .pl-card-art { width: 100%; flex: 1; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 900; color: rgba(255, 255, 255, 0.92); margin-bottom: 10px; position: relative; overflow: hidden; }
    .pl-card-name { font-size: 14px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pl-card-count { font-size: 11px; color: var(--text-dim); margin-top: 2px; }

    .playlist-detail-view { position: fixed; inset: 0; z-index: 108; background: var(--bg); display: flex; flex-direction: column; overflow: hidden; transform: translateX(100%); transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1); }
    [dir="rtl"] .playlist-detail-view { transform: translateX(-100%); }
    .playlist-detail-view.open { transform: translateX(0); }
    .pl-detail-header { flex-shrink: 0; position: relative; z-index: 10; display: flex; align-items: center; gap: 12px; padding: calc(var(--safe-top) + 12px) 16px 12px; background: rgba(14, 10, 24, 0.84); backdrop-filter: blur(18px); border-bottom: 1px solid var(--border); direction: ltr; }
    .pl-detail-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding-bottom: calc(var(--safe-bottom) + 115px); }
    .pl-detail-hero { padding: 20px 16px 16px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; }
    .pl-detail-cover { width: 152px; height: 152px; border-radius: 22px; display: flex; align-items: center; justify-content: center; font-size: 52px; font-weight: 900; color: #fff; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.5); }
    .pl-detail-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 4px; direction: ltr; }
    .pl-action-btn { height: 40px; padding: 0 18px; border-radius: 13px; background: var(--surface-2); border: 1px solid var(--border-light); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; transition: transform 0.12s, background 0.15s; }
    .pl-action-btn:active { transform: scale(0.95); }
    .pl-action-btn.primary { background: linear-gradient(135deg, var(--primary), var(--accent)); border-color: transparent; color: #fff; box-shadow: 0 6px 18px rgba(168, 85, 247, 0.35); }
    .pl-action-btn.danger { background: rgba(220, 38, 38, 0.16); border-color: rgba(248, 113, 113, 0.35); color: #fca5a5; }
    .pl-detail-tracks { padding: 4px 14px 24px 3px; position: relative; }

    .sheet-overlay { position: fixed; inset: 0; z-index: 150; background: rgba(0, 0, 0, 0); backdrop-filter: blur(0px); -webkit-backdrop-filter: blur(0px); display: flex; align-items: flex-end; justify-content: center; visibility: hidden; pointer-events: none; transition: background-color 0.24s ease, backdrop-filter 0.24s ease, -webkit-backdrop-filter 0.24s ease, visibility 0.24s; }
    .sheet-overlay.open { background: rgba(0, 0, 0, 0.68); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); visibility: visible; pointer-events: auto; }
    .sheet-body { width: 100%; max-width: 540px; background: #140e24; border-top: 1px solid var(--border-light); border-radius: 24px 24px 0 0; padding: 12px 20px calc(var(--safe-bottom) + 24px); max-height: 85vh; overflow-y: auto; transform: translateY(105%); transition: transform 0.26s cubic-bezier(0.16, 1, 0.3, 1); will-change: transform; overscroll-behavior: contain; position: relative; }
    .sheet-overlay.open .sheet-body { transform: translateY(0); }
    .sheet-overlay.dialog-sheet { align-items: flex-start; padding: calc(var(--safe-top) + 12vh) 18px 18px; }
    .sheet-overlay.dialog-sheet .sheet-body { max-width: 410px; border: 1px solid var(--border-light); border-radius: 24px; padding: 18px 20px 20px; transform: translateY(-10px) scale(0.94); opacity: 0; transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease; }
    .sheet-overlay.dialog-sheet.open .sheet-body { transform: translateY(0) scale(1); opacity: 1; }
    .sheet-overlay.dragging, .sheet-body.dragging { transition: none !important; }
    .sheet-handle-zone { padding: 4px 0 14px; cursor: grab; touch-action: none; }
    .sheet-handle { width: 42px; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.24); margin: 0 auto; }
    .sheet-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; touch-action: none; gap: 10px; }
    .sheet-title { font-size: 16px; font-weight: 800; }
    .sheet-close-btn { width: 32px; height: 32px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; font-size: 14px; cursor: pointer; flex-shrink: 0; }
    .sheet-menu-item { display: flex; align-items: center; gap: 13px; padding: 11px 0; border-bottom: 1px solid var(--border); font-size: 14px; font-weight: 600; color: var(--text); cursor: pointer; transition: opacity 0.14s; }
    .sheet-menu-item:active { opacity: 0.72; }
    .sheet-menu-item:last-child { border-bottom: none; }
    .sheet-menu-item.danger { color: #fca5a5; }
    .sheet-menu-item.danger .sheet-menu-icon { color: #f87171; background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.28); }
    .sheet-menu-icon { width: 34px; height: 34px; border-radius: 10px; background: color-mix(in srgb, var(--primary) 16%, rgba(255, 255, 255, 0.05)); border: 1px solid color-mix(in srgb, var(--primary) 28%, transparent); display: inline-flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }

    .share-link-preview { background: var(--surface-2); border: 1px solid var(--border-light); border-radius: 12px; padding: 10px 12px; font-size: 12px; color: var(--text-dim); margin-bottom: 12px; direction: ltr; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .queue-sheet-toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    .queue-scroll-stage { position: relative; }
    .queue-sheet-scroll { max-height: 55vh; overflow-y: auto; padding-right: 14px; position: relative; }

    .picker-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 6px; border-bottom: 1px solid var(--border); cursor: pointer; }
    .picker-row.added .picker-row-main { opacity: 0.65; }
    .picker-row-main { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
    .picker-tile { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 900; color: #fff; flex-shrink: 0; }
    .picker-go-btn { width: 34px; height: 34px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; cursor: pointer; opacity: 1; transition: background 0.15s, transform 0.12s; }
    .picker-go-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.18); }
    [dir="rtl"] .picker-go-btn svg { transform: scaleX(-1); }

    .settings-nav-tabs { display: flex; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 4px; gap: 4px; margin-bottom: 14px; }
    .settings-tab-btn { flex: 1; padding: 8px 4px; border-radius: 8px; font-size: 12px; font-weight: 700; color: var(--text-dim); cursor: pointer; text-align: center; transition: all 0.15s; }
    .settings-tab-btn.active { background: var(--primary); color: #fff; }
    .settings-pane { display: none; flex-direction: column; gap: 10px; }
    .settings-pane.active { display: flex; }
    .settings-row-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; font-size: 14px; font-weight: 600; transition: border-color 0.2s, background-color 0.2s; gap: 10px; }
    .settings-row-card.selected { border-color: var(--primary); background: rgba(168, 85, 247, 0.14); }

    .lyrics-translate-panel { display: none; flex-direction: column; gap: 10px; background: color-mix(in srgb, var(--surface-2) 85%, transparent); border: 1px solid color-mix(in srgb, var(--primary) 30%, var(--border)); border-radius: var(--radius-md); padding: 12px 14px; animation: fadeSlideDown 0.22s ease; }
    .lyrics-translate-panel.open { display: flex; }
    @keyframes fadeSlideDown { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
    .translate-field { display: flex; flex-direction: column; gap: 6px; }
    .translate-field-label { font-size: 12px; font-weight: 700; color: var(--text-dim); }
    .translate-select { width: 100%; height: 40px; background: var(--surface); border: 1px solid var(--border-light); border-radius: 10px; padding: 0 12px; color: #fff; font-size: 13px; font-weight: 600; }
    .translate-select option { background: #140f21; color: #fff; }

    .player-preview-card { padding: 12px 14px; gap: 14px; border-radius: 18px; }
    .preview-stage { width: 64px; height: 64px; border-radius: 16px; background: radial-gradient(circle at top left, rgba(168, 85, 247, 0.24), rgba(14, 10, 26, 0.96)); border: 1px solid rgba(255, 255, 255, 0.12); flex-shrink: 0; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .preview-orb-glow { position: absolute; width: 48px; height: 48px; border-radius: 50%; background: radial-gradient(circle, var(--primary), var(--accent) 60%, transparent 74%); filter: blur(8px); opacity: 0.85; animation: previewPulse 2.8s ease-in-out infinite; }
    .preview-orb-core { position: relative; width: 34px; height: 34px; border-radius: 50%; background: radial-gradient(circle at 34% 32%, var(--accent), var(--primary) 54%, #3b82f6 100%); box-shadow: inset 0 0 10px rgba(255, 255, 255, 0.36); animation: previewPulse 2.8s ease-in-out infinite; }
    @keyframes previewPulse { 0%, 100% { transform: scale(0.95); } 50% { transform: scale(1.07); } }
    .preview-vinyl-disc { width: 48px; height: 48px; border-radius: 50%; background: repeating-radial-gradient(circle, #09090d 0 2px, #1d1d27 2px 3px); border: 1.5px solid rgba(255, 255, 255, 0.22); display: flex; align-items: center; justify-content: center; animation: spinVinyl 10s linear infinite; position: relative; }
    .preview-vinyl-disc img { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; border: 1.5px solid rgba(255, 255, 255, 0.6); }
    .preview-vinyl-arm { position: absolute; top: 6px; right: 7px; width: 14px; height: 26px; border-right: 2.5px solid #d1d5db; border-bottom: 4px solid var(--primary); border-radius: 0 0 3px 0; transform: rotate(22deg); transform-origin: top right; pointer-events: none; }
    .preview-cover-glass { width: 48px; height: 48px; border-radius: 12px; padding: 3px; background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.24); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45); display: flex; align-items: center; justify-content: center; }
    .preview-cover-glass img { width: 100%; height: 100%; border-radius: 9px; object-fit: cover; display: block; }
    .preview-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; text-align: start; }
    .preview-mode-name { font-size: 14px; font-weight: 800; color: #fff; }
    .preview-mode-sub { font-size: 11px; color: var(--text-dim); }
    .preview-sample-pill { display: inline-flex; align-items: center; gap: 6px; margin-top: 2px; direction: ltr; max-width: 100%; }
    .preview-sample-thumb { width: 16px; height: 16px; border-radius: 4px; object-fit: cover; flex-shrink: 0; }
    .preview-sample-text { font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.84); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row-mark { font-size: 15px; font-weight: 900; color: var(--primary); min-width: 20px; text-align: center; }

    .confirm-dialog { position: fixed; inset: 0; z-index: 300; background: rgba(0, 0, 0, 0.76); backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 20px; }
    .confirm-dialog.open { display: flex; }
    .confirm-box { width: 100%; max-width: 340px; background: #191228; border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 20px; text-align: center; }
    .confirm-title { font-size: 16px; font-weight: 800; margin-bottom: 8px; }
    .confirm-desc { font-size: 13px; color: var(--text-dim); margin-bottom: 18px; }
    .confirm-actions { display: flex; gap: 10px; direction: ltr; }
    .confirm-btn-cancel { flex: 1; height: 44px; border-radius: 14px; background: var(--surface-3); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
    .confirm-btn-danger { flex: 1; height: 44px; border-radius: 14px; background: linear-gradient(135deg, #dc2626, #f87171); box-shadow: 0 4px 14px rgba(220, 38, 38, 0.4); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; transition: transform 0.12s, background 0.15s; }
    .confirm-btn-danger:active { background: linear-gradient(135deg, #b91c1c, #ef4444); transform: scale(0.97); }

    .toast-container { position: fixed; top: calc(var(--safe-top) + 64px); left: 16px; right: 16px; z-index: 500; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
    .toast-card { background: rgba(24, 18, 42, 0.96); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 11px 14px; color: #fff; font-size: 13px; font-weight: 600; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: space-between; gap: 10px; pointer-events: auto; touch-action: none; transition: transform 0.2s ease-out, opacity 0.2s ease-out; }
    .toast-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .toast-undo-btn { padding: 5px 10px; border-radius: 10px; background: rgba(168, 85, 247, 0.26); border: 1px solid var(--primary); color: #fff; font-size: 12px; font-weight: 800; cursor: pointer; flex-shrink: 0; }

    .tg-guard-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 28px; background: radial-gradient(circle at top, #1f1438 0%, #08060d 72%); gap: 18px; }
    .tg-guard-logo { width: 72px; height: 72px; border-radius: 22px; background: linear-gradient(135deg, #a855f7, #ec4899); display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 900; color: #fff; box-shadow: 0 12px 34px rgba(168, 85, 247, 0.45); }
    .tg-guard-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 26px; border-radius: 16px; background: linear-gradient(135deg, #a855f7, #ec4899); color: #fff; font-weight: 800; font-size: 14px; text-decoration: none; box-shadow: 0 8px 24px rgba(168, 85, 247, 0.4); }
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
        <button id="refreshBtn" class="icon-btn" type="button" data-i18n-title="refresh" aria-label="Refresh">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
        </button>
        <button id="settingsBtn" class="icon-btn settings-icon-btn" type="button" data-i18n-title="settings" aria-label="Settings">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
      </div>
    </div>
    <div class="search-box">
      <span class="search-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
      <input type="text" id="searchInput" class="search-input" data-i18n-ph="searchPlaceholder" placeholder="Search song, artist or genre...">
      <button id="searchClear" class="search-clear" type="button" aria-label="Clear search">✕</button>
    </div>
  </header>

  <div id="chipsBar" class="chips-row">
    <button class="chip active" type="button" data-genre="channel" data-i18n="chipChannel">آهنگ‌های کانال</button>
    <button class="chip chip-explore" type="button" data-genre="explore" data-i18n="chipExplore">Explore</button>
    <button class="chip" type="button" data-genre="phonk" data-i18n="chipPhonk">Phonk / Funk</button>
    <button class="chip" type="button" data-genre="rap" data-i18n="chipRap">Rap &amp; Hip-Hop</button>
    <button class="chip" type="button" data-genre="pop" data-i18n="chipPop">Pop</button>
    <button class="chip" type="button" data-genre="electronic" data-i18n="chipElectronic">Electronic</button>
    <button class="chip" type="button" data-genre="rock" data-i18n="chipRock">Rock</button>
  </div>

  <div id="libraryToolbar" class="library-toolbar">
    <div class="sort-wrap">
      <button id="sortMenuBtn" class="sort-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
        <span id="sortBtnLabel" data-i18n="sortNewest">Newest</span>
        <span aria-hidden="true">▾</span>
      </button>
      <div id="sortPopup" class="sort-popup" role="listbox">
        <button class="sort-option active" type="button" data-sort="newest"><span data-i18n="sortNewest">Newest</span><span class="sort-check">✓</span></button>
        <button class="sort-option" type="button" data-sort="title"><span data-i18n="sortTitle">Title A-Z</span><span class="sort-check"></span></button>
        <button class="sort-option" type="button" data-sort="artist"><span data-i18n="sortArtist">Artist A-Z</span><span class="sort-check"></span></button>
      </div>
    </div>
    <button id="libShuffleBtn" class="toolbar-shuffle-btn" type="button">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
      <span data-i18n="shuffle">Shuffle</span>
    </button>
  </div>

  <main id="tabLibrary" class="tab-view active">
    <div id="songList"></div>
    <div id="loadingIndicator" data-i18n="loading" style="text-align: center; padding: 20px; color: var(--text-dim); font-size: 13px;">Loading...</div>
    <div id="libScrubHost" class="fast-scrubber"></div>
  </main>

  <section id="tabFavorites" class="tab-view">
    <div class="tab-head-row">
      <span class="tab-head-title" data-i18n="favTitle">Favorite Songs</span>
      <button id="favShuffleBtn" class="toolbar-shuffle-btn" type="button">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
        <span data-i18n="shuffle">Shuffle</span>
      </button>
    </div>
    <div id="favSongList"></div>
    <div id="favScrubHost" class="fast-scrubber"></div>
  </section>

  <section id="tabPlaylists" class="tab-view">
    <div class="pl-create-card">
      <div class="pl-card-title" data-i18n="plTitle">Playlists</div>
      <div class="pl-input-row">
        <input type="text" id="plNewInput" class="pl-input" data-i18n-ph="plPlaceholder" placeholder="New playlist name...">
        <button id="plCreateBtn" class="pl-create-btn" type="button" data-i18n="plCreate">Create</button>
      </div>
    </div>
    <div id="playlistsContainer" class="pl-grid"></div>
  </section>

  <section id="tabMySongs" class="tab-view">
    <div id="mySongsActiveState" style="display:none;">
      <div class="mysongs-header">
        <div class="mysongs-header-left">
          <span class="tab-head-title" data-i18n="navMySongs">My Songs</span>
          <span id="mySongsQuotaBadge" class="mysongs-quota-pill">0/10</span>
        </div>
        <div class="tab-head-actions">
          <button id="mySongsShuffleBtn" class="toolbar-shuffle-btn" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
            <span data-i18n="shuffle">Shuffle</span>
          </button>
          <button id="mySongsTopAddBtn" class="mysongs-top-add" type="button" aria-label="Add songs">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            <span data-i18n="addSongShort">Add</span>
          </button>
        </div>
      </div>
      <div id="mySongsList"></div>
      <div id="mySongsScrubHost" class="fast-scrubber"></div>
    </div>
    <div id="mySongsEmptyState" class="mysongs-empty">
      <button id="mySongsCenterAddBtn" class="mysongs-center-plus" type="button" aria-label="Upload songs">
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      </button>
      <div class="mysongs-empty-title" data-i18n="mySongsEmptyTitle">No uploaded tracks yet</div>
      <div class="mysongs-empty-desc" data-i18n="mySongsEmptyDesc">Tap + to send MP3 or M4A tracks in Telegram bot chat and save them here.</div>
      <div id="mySongsEmptyQuota" class="mysongs-quota-pill">0/10</div>
    </div>
  </section>

  <div id="fastScrubBubble" class="fast-scrubber-bubble"></div>

  <div id="playlistDetailView" class="playlist-detail-view" aria-hidden="true">
    <div class="pl-detail-header">
      <button id="plDetailBackBtn" class="icon-btn" type="button" aria-label="Back">←</button>
      <div id="plDetailHeaderTitle" style="font-size:15px;font-weight:800;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;"></div>
      <button id="plDetailSettingsBtn" class="icon-btn" type="button" data-i18n-title="playlistSettings" aria-label="Playlist Settings">⚙</button>
    </div>
    <div id="plDetailScroll" class="pl-detail-scroll">
      <div class="pl-detail-hero">
        <div id="plDetailCover" class="pl-detail-cover">♪</div>
        <div>
          <div id="plDetailName" style="font-size:20px;font-weight:900;"></div>
          <div id="plDetailCount" style="font-size:13px;color:var(--text-dim);margin-top:4px;"></div>
        </div>
        <div class="pl-detail-actions">
          <button id="plDetailPlayBtn" class="pl-action-btn primary" type="button">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>
            <span data-i18n="playAll">Play All</span>
          </button>
          <button id="plDetailShuffleBtn" class="pl-action-btn" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
            <span data-i18n="shuffle">Shuffle</span>
          </button>
        </div>
      </div>
      <div id="plDetailTracks" class="pl-detail-tracks"></div>
    </div>
    <div id="plDetailScrubHost" class="fast-scrubber pl-mode"></div>
  </div>

  <div id="multiselectBar" class="multiselect-bar">
    <div id="msCount" class="ms-info"></div>
    <div class="ms-actions">
      <button id="msSelectAll" class="ms-btn" type="button" data-i18n="selectAll">Select All</button>
      <button id="msAddToQueue" class="ms-btn primary" type="button" data-i18n="addToQueue">+ Queue</button>
      <button id="msRemoveSelected" class="ms-btn danger" type="button" style="display:none;" data-i18n="remove">Remove</button>
      <button id="msDeleteSelected" class="ms-btn danger" type="button" style="display:none;" data-i18n="delete">Delete</button>
      <button id="msCancel" class="ms-btn" type="button" data-i18n="cancel">Cancel</button>
    </div>
  </div>

  <div id="plMultiselectBar" class="multiselect-bar">
    <div class="pl-ms-top">
      <div id="plMsCount" class="ms-info"></div>
      <button id="plMsCancel" class="ms-btn" type="button" data-i18n="cancel">Cancel</button>
    </div>
    <div class="pl-ms-actions">
      <button id="plMsMovePrev" class="ms-btn" type="button" aria-label="Move Earlier"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
      <button id="plMsMoveNext" class="ms-btn" type="button" aria-label="Move Later"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button>
      <button id="plMsRename" class="ms-btn" type="button" data-i18n="renamePlaylist">Rename</button>
      <button id="plMsDelete" class="ms-btn danger" type="button" data-i18n="delete">Delete</button>
    </div>
  </div>

  <div id="miniPlayer" class="mini-player">
    <div class="mini-wave-bar" id="miniWaveHost"><div id="miniProgressFill" class="mini-progress-fill"></div></div>
    <div class="mini-avatar" id="miniAvatar">
      <div class="mini-mode-layer" data-mini-mode="orb"><div id="miniOrbEl" class="mini-orb"></div></div>
      <div class="mini-mode-layer" data-mini-mode="vinyl"><div id="miniVinylEl" class="mini-vinyl"><img id="miniVinylImg" src="" alt=""></div></div>
      <div class="mini-mode-layer visible" data-mini-mode="cover"><img id="miniCover" class="mini-cover-img" src="" alt="Cover"></div>
    </div>
    <div class="mini-info">
      <div id="miniTitle" class="mini-title" data-i18n="noTrack">No track selected</div>
      <div id="miniArtist" class="mini-artist">Grove Music</div>
    </div>
    <div class="mini-controls">
      <button id="miniQueueBtn" class="mini-btn" type="button" data-i18n-title="navQueue" aria-label="Queue">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="5" rx="1.5"/><path d="M3 13h10M3 18h8"/><path d="M16 14v5l5-2.5L16 14z" fill="currentColor" stroke="none"/></svg>
      </button>
      <button id="miniLyricsBtn" class="mini-btn" type="button" data-i18n-title="lyrics" aria-label="Lyrics">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
      </button>
      <button id="miniPlayBtn" class="mini-btn" type="button" aria-label="Play/Pause"></button>
    </div>
  </div>

  <nav class="bottom-nav">
    <button class="nav-item active" type="button" data-tab="tabLibrary">
      <span class="nav-icon-wrap" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg></span>
      <span data-i18n="navLib">Library</span>
    </button>
    <button class="nav-item" type="button" data-tab="tabFavorites">
      <span class="nav-icon-wrap" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg></span>
      <span data-i18n="navFav">Favorites</span>
    </button>
    <button class="nav-item" type="button" data-tab="tabPlaylists">
      <span class="nav-icon-wrap" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12M3 12h10M3 18h7"/><path d="M16 18V9l5-1v8"/><circle cx="14.5" cy="18" r="1.5"/></svg></span>
      <span data-i18n="navPl">Playlists</span>
    </button>
    <button class="nav-item" type="button" data-tab="tabMySongs">
      <span class="nav-icon-wrap" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg></span>
      <span data-i18n="navMySongs">My Songs</span>
    </button>
  </nav>

  <div id="fullPlayer" class="full-player">
    <div class="liquid-bg" id="liquidBg">
      <div class="liquid-blob b1" id="blob1"></div>
      <div class="liquid-blob b2" id="blob2"></div>
      <div class="liquid-blob b3" id="blob3"></div>
    </div>
    <div class="player-fg">
      <div id="playerTopBar" class="player-top-bar">
        <button id="playerCloseBtn" class="player-close-btn" type="button" aria-label="Close">✕</button>
        <div class="player-header-title" data-i18n="nowPlaying">Now Playing</div>
        <button id="playerMenuBtn" class="player-close-btn" type="button" aria-label="Options">⋮</button>
      </div>
      <div id="visualizerArea" class="visualizer-area">
        <canvas id="coverAmbientCanvas" class="cover-ambient-canvas"></canvas>
        <div id="bassOrbWrapper" class="bass-orb-wrapper" style="display: none;">
          <div id="bassOrbScale" class="bass-orb-scale">
            <div class="orb-glow"></div>
            <div id="bassOrb" class="bass-orb"></div>
          </div>
        </div>
        <div id="vinylWrapper" class="vinyl-wrapper" style="display: none;">
          <div id="vinylDisc" class="vinyl-disc">
            <div class="vinyl-sheen"></div>
            <div class="vinyl-dust"></div>
            <div class="vinyl-label-ring">
              <img id="vinylCenterArt" class="vinyl-center-art" src="" alt="Vinyl">
            </div>
            <div class="vinyl-center-hole"></div>
          </div>
          <svg id="vinylTonearm" class="vinyl-tonearm" viewBox="0 0 84 140" fill="none">
            <circle cx="64" cy="18" r="12" fill="#272738" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
            <circle cx="64" cy="18" r="5" fill="#9ca3af"/>
            <path d="M64 18 L52 96 L36 118" stroke="#d1d5db" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="28" y="114" width="14" height="20" rx="3" transform="rotate(24 35 124)" fill="#a855f7" stroke="#fff" stroke-width="1.2"/>
          </svg>
        </div>
        <div id="coverArtWrapper" class="cover-stage-frameless">
          <div class="cover-art-view"><img id="playerCoverImg" src="" alt="Cover Art"></div>
        </div>
      </div>
      <div class="player-bottom-dock">
        <div class="player-meta">
          <div class="player-meta-text">
            <div id="playerTitle" class="player-title">---</div>
            <div id="playerArtist" class="player-artist">---</div>
          </div>
          <button id="playerShareBtn" class="player-share-btn" type="button" data-i18n-title="shareLink" aria-label="Share song link">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          </button>
        </div>
        <div class="player-quick-actions">
          <button id="openLyricsBtn" class="p-action-btn" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h14"/></svg><span data-i18n="lyrics">Lyrics</span></button>
          <button id="openGameBtn" class="p-action-btn icon-only" type="button" data-i18n-title="rhythmGame" aria-label="Rhythm Game">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="15" cy="11" r="1" fill="currentColor"/><circle cx="18" cy="13" r="1" fill="currentColor"/></svg>
          </button>
          <button id="playerFavToggle" class="p-action-btn" type="button"><span id="playerFavIcon" style="display:inline-flex;align-items:center;"></span><span data-i18n="fav">Favorite</span></button>
          <button id="playerSendTgBtn" class="p-action-btn" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg><span data-i18n="sendTg">Telegram</span></button>
        </div>
        <div class="player-seeker">
          <div class="wavy-seeker" id="playerWavyHost">
            <input type="range" id="seekSlider" class="wavy-input" min="0" max="100" step="0.1" value="0" aria-label="Seek">
          </div>
          <div class="seek-time-row">
            <span id="currentTimeLabel">0:00</span>
            <button id="durationLabel" class="duration-toggle-btn" type="button">0:00</button>
          </div>
        </div>
        <div class="player-controls">
          <button id="ctrlShuffle" class="ctrl-sub-btn" type="button" aria-label="Shuffle"></button>
          <button id="ctrlPrev" class="ctrl-step-btn" type="button" aria-label="Previous"></button>
          <button id="ctrlPlay" class="ctrl-play-btn" type="button" aria-label="Play/Pause"></button>
          <button id="ctrlNext" class="ctrl-step-btn" type="button" aria-label="Next"></button>
          <button id="ctrlRepeat" class="ctrl-sub-btn" type="button" aria-label="Repeat"></button>
        </div>
      </div>
    </div>
  </div>

  <div id="lyricsView" class="lyrics-view">
    <div class="lyrics-top-bar">
      <div class="lyrics-track-info">
        <img id="lyricsThumb" class="lyrics-thumb" src="" alt="Album Art">
        <div class="lyrics-track-meta">
          <div id="lyricsTrackTitle" class="lyrics-track-title">Title</div>
          <div id="lyricsTrackArtist" class="lyrics-track-artist">Artist</div>
        </div>
      </div>
      <button id="lyricsCloseBtn" class="lyrics-round-btn" type="button" aria-label="Close">✕</button>
    </div>
    <div id="lyricsContent" class="lyrics-content"><div class="lyrics-empty-state" data-i18n="loadingLyrics">Loading lyrics...</div></div>
    <div class="lyrics-bottom-bar">
      <div class="wavy-seeker" id="lyricsWavyHost">
        <input type="range" id="lyrSeekSlider" class="wavy-input" min="0" max="100" step="0.1" value="0" aria-label="Seek lyrics">
      </div>
      <div class="seek-time-row">
        <span id="lyrCurTime">0:00</span>
        <button id="lyrRemTime" class="duration-toggle-btn" type="button">0:00</button>
      </div>
      <div class="lyrics-controls-row">
        <button id="lyrPrevBtn" class="lyrics-ctrl-btn" type="button" aria-label="Previous"></button>
        <button id="lyrPlayBtn" class="lyrics-ctrl-play" type="button" aria-label="Play/Pause"></button>
        <button id="lyrNextBtn" class="lyrics-ctrl-btn" type="button" aria-label="Next"></button>
      </div>
    </div>
  </div>

  <div id="rhythmGameView" class="game-view">
    <div class="game-stars"></div>
    <div class="game-mist"></div>
    <div class="game-header">
      <div id="gameScoreLabel" class="game-score-pill">
        <div class="game-score-top">
          <span id="gameScorePrefix" class="game-score-label">SCORE</span>
          <span id="gameScoreValue" class="game-score-value">0</span>
        </div>
        <div class="game-score-meter"><div id="gameScoreBar" class="game-score-bar"></div></div>
      </div>
      <div id="gameTrackMeta" class="game-track-pill">
        <span class="game-track-dot"></span>
        <span id="gameTrackTitle" class="game-track-name">---</span>
      </div>
      <button id="gamePauseBtn" class="game-pause-btn" type="button" aria-label="Pause game">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="4.5" width="4.5" height="15" rx="1.8"></rect>
          <rect x="13.5" y="4.5" width="4.5" height="15" rx="1.8"></rect>
        </svg>
      </button>
    </div>
    <div class="game-lanes-container" id="gameLanesContainer">
      <canvas id="gameCanvas" class="game-canvas"></canvas>
    </div>
    <div id="gamePauseModal" class="game-pause-modal">
      <div class="pause-title" data-i18n="gamePaused">Game Paused</div>
      <button id="gameResumeBtn" class="pause-action-btn primary" type="button" data-i18n="resumeGame">▶ Resume Game</button>
      <button id="gameRestartBtn" class="pause-action-btn" type="button" data-i18n="restartGame">🔄 Restart</button>
      <button id="gameExitBtn" class="pause-action-btn" type="button" data-i18n="exitGame">✕ Exit</button>
    </div>
  </div>

  <div id="queueSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div class="sheet-title" data-i18n="queueTitle">Current Queue</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button id="queueShuffleBtn" class="toolbar-shuffle-btn" type="button" style="padding:5px 10px;font-size:11px;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
            <span data-i18n="shuffle">Shuffle</span>
          </button>
          <button id="clearQueueBtn" type="button" data-i18n="clearQueue" style="font-size:12px;color:var(--accent);font-weight:700;cursor:pointer;">Clear</button>
          <button id="queueCloseBtn" class="sheet-close-btn" type="button">✕</button>
        </div>
      </div>
      <div class="queue-sheet-toolbar">
        <input id="queueSearchInput" class="pl-input" type="text" style="height:36px;" data-i18n-ph="searchPlaceholder" placeholder="Search...">
      </div>
      <div class="queue-scroll-stage">
        <div id="queueScrollWrap" class="queue-sheet-scroll">
          <div id="queueList"></div>
        </div>
        <div id="queueScrubHost" class="fast-scrubber sheet-mode"></div>
      </div>
    </div>
  </div>

  <div id="shareSongSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div class="sheet-title" data-i18n="shareSongTitle">Share Song Link</div>
        <button id="shareCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div id="shareLinkPreview" class="share-link-preview">https://t.me/grovemusicbot?startapp=song_...</div>
      <div id="shareCopyLinkBtn" class="sheet-menu-item">
        <span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span>
        <span data-i18n="copyLink">Copy Link</span>
      </div>
      <div id="shareForwardBtn" class="sheet-menu-item">
        <span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></span>
        <span data-i18n="sendToTg">Send to...</span>
      </div>
    </div>
  </div>

  <div id="dwSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row"><div id="sheetTrackTitle" class="sheet-title" data-i18n="songOptions">Song Options</div><button id="sheetCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <div id="actionPlayNow" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg></span><span data-i18n="playNow">Play Now</span></div>
      <div id="actionPlayNext" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg></span><span data-i18n="playNext">Play Next</span></div>
      <div id="actionAddToQueue" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12M3 12h10M3 18h6"/><path d="M18 14v6M15 17h6"/></svg></span><span data-i18n="addToQueueAction">Add to Queue</span></div>
      <div id="actionToggleFav" class="sheet-menu-item"><span id="sheetFavIcon" class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg></span><span id="sheetFavLabel">Add to Favorites</span></div>
      <div id="actionAddToPlaylist" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></span><span data-i18n="addToPlaylist">Add to Playlist...</span></div>
      <div id="actionRemoveFromPlaylist" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="removeFromPlaylist">Remove from Playlist</span></div>
      <div id="actionRemoveFromQueue" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="removeFromQueue">Remove from Queue</span></div>
      <div id="actionDeleteGlobal" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="deleteSongGlobal">Delete Song</span></div>
    </div>
  </div>

  <div id="plSettingsSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row"><div class="sheet-title" data-i18n="playlistSettings">Playlist Settings</div><button id="plSettingsCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <div id="plMenuRename" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span><span data-i18n="renamePlaylist">Rename</span></div>
      <div id="plMenuDelete" class="sheet-menu-item danger"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="deletePlaylist">Delete Playlist</span></div>
    </div>
  </div>

  <div id="playlistPickerSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row"><div class="sheet-title" data-i18n="addToPlaylistTitle">Add to Playlist</div><button id="pickerCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <div id="pickerList"></div>
      <div style="border-top:1px solid var(--border);margin-top:8px;padding-top:10px;">
        <button id="pickerNewPlBtn" type="button" class="sheet-menu-item" style="width:100%;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span data-i18n="newPlaylist">New Playlist</span></button>
      </div>
    </div>
  </div>

  <div id="settingsModal" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row"><div class="sheet-title" data-i18n="settings">Settings</div><button id="settingsCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <div class="settings-nav-tabs">
        <button class="settings-tab-btn active" type="button" data-pane="paneThemes" data-i18n="tabTheme">Theme</button>
        <button class="settings-tab-btn" type="button" data-pane="panePlayer" data-i18n="tabPlayer">Player</button>
        <button class="settings-tab-btn" type="button" data-pane="paneOptions" data-i18n="tabOptions">Options</button>
        <button class="settings-tab-btn" type="button" data-pane="paneLanguage" data-i18n="tabLang">Language</button>
      </div>
      <div id="paneThemes" class="settings-pane active">
        <div class="settings-row-card" data-theme="violet"><span data-i18n="themeViolet">🟣 Neon Violet</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="midnight"><span data-i18n="themeMidnight">🔵 Midnight Dark</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="neon"><span data-i18n="themeNeon">🟢 Cyberpunk Neon</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="rose"><span data-i18n="themeRose">🌸 Rose Gold</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="sunset"><span data-i18n="themeSunset">🟠 Sunset Glow</span><span class="row-mark"></span></div>
      </div>
      <div id="panePlayer" class="settings-pane">
        <div class="settings-row-card player-preview-card" data-player-mode="orb">
          <div class="preview-stage">
            <div class="preview-orb-glow"></div>
            <div class="preview-orb-core"></div>
          </div>
          <div class="preview-meta">
            <div class="preview-mode-name" data-i18n="modeOrb">Organic Bass Orb</div>
            <div class="preview-mode-sub" data-i18n="modeOrbSub">Bass-reactive ambient sphere</div>
            <div class="preview-sample-pill">
              <img class="preview-sample-thumb sample-cover-img" src="" alt="Let It Happen">
              <span class="preview-sample-text">Let It Happen · Tame Impala</span>
            </div>
          </div>
          <span class="row-mark"></span>
        </div>
        <div class="settings-row-card player-preview-card" data-player-mode="vinyl">
          <div class="preview-stage">
            <div class="preview-vinyl-disc">
              <img class="sample-cover-img" src="" alt="Let It Happen">
            </div>
            <div class="preview-vinyl-arm"></div>
          </div>
          <div class="preview-meta">
            <div class="preview-mode-name" data-i18n="modeVinyl">Rotating Vinyl</div>
            <div class="preview-mode-sub" data-i18n="modeVinylSub">Spinning LP &amp; tonearm</div>
            <div class="preview-sample-pill">
              <img class="preview-sample-thumb sample-cover-img" src="" alt="Let It Happen">
              <span class="preview-sample-text">Let It Happen · Tame Impala</span>
            </div>
          </div>
          <span class="row-mark"></span>
        </div>
        <div class="settings-row-card player-preview-card" data-player-mode="cover">
          <div class="preview-stage">
            <div class="preview-cover-glass">
              <img class="sample-cover-img" src="" alt="Let It Happen">
            </div>
          </div>
          <div class="preview-meta">
            <div class="preview-mode-name" data-i18n="modeCover">Cover Art</div>
            <div class="preview-mode-sub" data-i18n="modeCoverSub">Liquid artwork stage</div>
            <div class="preview-sample-pill">
              <img class="preview-sample-thumb sample-cover-img" src="" alt="Let It Happen">
              <span class="preview-sample-text">Let It Happen · Tame Impala</span>
            </div>
          </div>
          <span class="row-mark"></span>
        </div>
      </div>
      <div id="paneOptions" class="settings-pane">
        <div class="settings-row-card" id="optHaptics"><span data-i18n="optHaptics">Haptic Feedback</span><span id="hapticsStatus"></span></div>
        <div class="settings-row-card" id="optHighQuality"><span data-i18n="optHq">HQ Audio</span><span id="hqStatus"></span></div>
        <div class="settings-row-card" id="optAutoPlay"><span data-i18n="optAutoPlay">Auto Play Next</span><span id="autoPlayStatus"></span></div>
        <div class="settings-row-card" id="optLyricsTranslate"><span data-i18n="optLyricsSub">Lyrics Subtitle Translation</span><span id="lyricsTranslateStatus"></span></div>
        <div id="lyricsTranslatePanel" class="lyrics-translate-panel">
          <div class="translate-field">
            <label class="translate-field-label" for="lyricsSkipLangSelect" data-i18n="dontTranslateLabel">Do not translate if language is:</label>
            <select id="lyricsSkipLangSelect" class="translate-select">
              <option value="none" data-i18n="skipNone">Always translate</option>
              <option value="en">English</option>
              <option value="fa">فارسی (Persian)</option>
              <option value="ar">العربية (Arabic)</option>
              <option value="ru">Русский (Russian)</option>
              <option value="fr">Français (French)</option>
              <option value="es">Español (Spanish)</option>
              <option value="de">Deutsch (German)</option>
              <option value="tr">Türkçe (Turkish)</option>
            </select>
          </div>
          <div class="translate-field">
            <label class="translate-field-label" for="lyricsTargetLangSelect" data-i18n="translateToLabel">Translate subtitle to:</label>
            <select id="lyricsTargetLangSelect" class="translate-select">
              <option value="fa">فارسی (Persian)</option>
              <option value="en">English</option>
              <option value="ar">العربية (Arabic)</option>
              <option value="ru">Русский (Russian)</option>
              <option value="tr">Türkçe (Turkish)</option>
              <option value="fr">Français (French)</option>
              <option value="es">Español (Spanish)</option>
              <option value="de">Deutsch (German)</option>
              <option value="ja">日本語 (Japanese)</option>
              <option value="ko">한국어 (Korean)</option>
            </select>
          </div>
        </div>
      </div>
      <div id="paneLanguage" class="settings-pane">
        <div class="settings-row-card" data-lang="fa"><span>🇮🇷 فارسی (Persian)</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="en"><span>🇬🇧 English</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="ru"><span>🇷🇺 Русский (Russian)</span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="ar"><span>🇸🇦 العربية (Arabic)</span><span class="row-mark"></span></div>
      </div>
    </div>
  </div>

  <div id="promptSheet" class="sheet-overlay dialog-sheet">
    <div class="sheet-body">
      <div class="sheet-header-row"><div id="promptSheetTitle" class="sheet-title"></div><button id="promptCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <input id="promptInput" class="pl-input" type="text" style="width:100%;margin-bottom:14px;">
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button id="promptCancelBtn" class="confirm-btn-cancel" type="button" data-i18n="cancel">Cancel</button>
        <button id="promptSaveBtn" class="ms-btn primary" type="button" style="flex:1;height:44px;border-radius:14px;" data-i18n="save">Save</button>
      </div>
    </div>
  </div>

  <div id="confirmDialog" class="confirm-dialog">
    <div class="confirm-box">
      <div id="confirmTitle" class="confirm-title"></div>
      <div id="confirmDesc" class="confirm-desc"></div>
      <div class="confirm-actions">
        <button id="confirmBtnCancel" class="confirm-btn-cancel" type="button" data-i18n="cancel">Cancel</button>
        <button id="confirmBtnYes" class="confirm-btn-danger" type="button" data-i18n="delete">Delete</button>
      </div>
    </div>
  </div>

  <div id="toastContainer" class="toast-container"></div>
  <audio id="audioEngine" preload="metadata" crossorigin="anonymous"></audio>
  <script defer src="/app/app.js"></script>
</body>
</html>`;
}

export function buildMiniAppJS() {
  return MINIAPP_CLIENT_JS;
}

const MINIAPP_CLIENT_JS = String.raw`(function miniAppClientBundle() {
  'use strict';

  var BOT_USERNAME_JS = 'grovemusicbot';
  var searchStr = String(window.location.search || '');
  var TG = window.Telegram && window.Telegram.WebApp;
  var hasPreviewFlag = searchStr.indexOf('tgPreview=1') !== -1;
  var hasInitData = Boolean(TG && typeof TG.initData === 'string' && TG.initData.trim().length > 0);
  var hasPlatform = Boolean(TG && typeof TG.platform === 'string' && TG.platform.length > 0 && TG.platform !== 'unknown');
  var hasUserObj = Boolean(TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.id);

  if (!hasPreviewFlag && (!TG || (!hasInitData && !hasPlatform && !hasUserObj))) {
    var navLang = String((navigator && navigator.language) || 'en').toLowerCase().slice(0, 2);
    var isFa = navLang === 'fa';
    var isAr = navLang === 'ar';
    var isRu = navLang === 'ru';
    document.documentElement.lang = isFa ? 'fa' : isAr ? 'ar' : isRu ? 'ru' : 'en';
    document.documentElement.dir = (isFa || isAr) ? 'rtl' : 'ltr';
    var msg = isFa
      ? 'این اپلیکیشن فقط از طریق ربات تلگرام Grove Music قابل اجراست.'
      : isAr
        ? 'لا يمكن تشغيل هذا التطبيق إلا من داخل بوت تيليغرام Grove Music.'
        : isRu
          ? 'Это мини-приложение доступно только внутри Telegram.'
          : 'This Mini App can only be opened inside Telegram.';
    var cta = isFa ? 'باز کردن در تلگرام' : isAr ? 'افتح في تيليغرام' : isRu ? 'Открыть в Telegram' : 'Open in Telegram';
    document.body.innerHTML =
      '<div class="tg-guard-screen">' +
        '<div class="tg-guard-logo">G</div>' +
        '<h1 style="font-size:22px;font-weight:900;color:#fff;">Grove Music</h1>' +
        '<p style="max-width:320px;font-size:14px;line-height:1.7;color:#9ca3af;">' + msg + '</p>' +
        '<a class="tg-guard-btn" href="https://t.me/grovemusicbot?start=open_app">' + cta + '</a>' +
      '</div>';
    window.__groveBootDone = true;
    var errBanner = document.getElementById('groveBootError');
    if (errBanner) errBanner.remove();
    return;
  }

  function syncTgSafeAreaVars() {
    if (!TG) return;
    try {
      var sTop = Number((TG.safeAreaInset && TG.safeAreaInset.top) || 0);
      var cTop = Number((TG.contentSafeAreaInset && TG.contentSafeAreaInset.top) || 0);
      var sBot = Number((TG.safeAreaInset && TG.safeAreaInset.bottom) || 0);
      var cBot = Number((TG.contentSafeAreaInset && TG.contentSafeAreaInset.bottom) || 0);
      document.documentElement.style.setProperty('--tg-safe-top-js', Math.max(sTop, cTop) + 'px');
      document.documentElement.style.setProperty('--tg-safe-bottom-js', Math.max(sBot, cBot) + 'px');
    } catch (e) {}
  }

  function ensureExitFullscreen() {
    syncTgSafeAreaVars();
    if (!TG) return;
    try {
      if (TG.isFullscreen && typeof TG.exitFullscreen === 'function') {
        TG.exitFullscreen();
      }
    } catch (e) {}
  }

  try {
    if (TG && TG.ready) TG.ready();
    if (TG && TG.expand) TG.expand();
    ensureExitFullscreen();
    setTimeout(ensureExitFullscreen, 120);
    setTimeout(ensureExitFullscreen, 450);
    if (TG && TG.onEvent) {
      TG.onEvent('fullscreenChanged', ensureExitFullscreen);
      TG.onEvent('viewportChanged', ensureExitFullscreen);
      TG.onEvent('safeAreaChanged', syncTgSafeAreaVars);
      TG.onEvent('contentSafeAreaChanged', syncTgSafeAreaVars);
    }
    if (TG && TG.setHeaderColor) TG.setHeaderColor('#0e0a18');
    if (TG && TG.setBackgroundColor) TG.setBackgroundColor('#08060d');
    if (TG && TG.setBottomBarColor) TG.setBottomBarColor('#0e0a18');
    if (TG && TG.enableClosingConfirmation) TG.enableClosingConfirmation();
  } catch (e) {}

  var DEFAULT_COVER =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a855f7"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="200" height="200" rx="28" fill="#18112b"/><circle cx="100" cy="100" r="64" fill="url(#g)" opacity="0.88"/><circle cx="100" cy="100" r="22" fill="#18112b"/></svg>');

  var LET_IT_HAPPEN_COVER =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f0720"/><stop offset="50%" stop-color="#4c1d95"/><stop offset="100%" stop-color="#be185d"/></linearGradient><linearGradient id="corb" x1="0.2" y1="0.1" x2="0.8" y2="0.9"><stop offset="0%" stop-color="#f8fafc"/><stop offset="45%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#475569"/></linearGradient></defs><rect width="200" height="200" rx="28" fill="url(#cbg)"/><path d="M-10 42 Q 55 20 110 46 T 215 36" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="5"/><path d="M-10 72 Q 60 50 115 76 T 215 66" fill="none" stroke="rgba(236,72,153,0.45)" stroke-width="5"/><path d="M-10 104 Q 65 82 120 108 T 215 98" fill="none" stroke="rgba(56,189,248,0.48)" stroke-width="5.5"/><path d="M-10 136 Q 60 116 115 142 T 215 130" fill="none" stroke="rgba(168,85,247,0.52)" stroke-width="5"/><path d="M-10 168 Q 55 148 110 172 T 215 162" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4.5"/><circle cx="102" cy="98" r="36" fill="url(#corb)"/><ellipse cx="92" cy="86" rx="11" ry="7" fill="rgba(255,255,255,0.55)" transform="rotate(-24 92 86)"/></svg>');

  var safeStore = {
    get: function (k, def) { try { return localStorage.getItem(k) || def; } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  function safeParse(str, fallback) {
    if (!str) return fallback;
    try { return JSON.parse(str) || fallback; } catch (e) { return fallback; }
  }

  var EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var I18N = {
    fa: {
      refresh: 'بروزرسانی', settings: 'تنظیمات', searchPlaceholder: 'جستجوی آهنگ، خواننده یا سبک...',
      chipChannel: 'آهنگ‌های کانال', chipExplore: 'Explore', chipPhonk: 'فانک / فونک', chipRap: 'رپ و هیپ‌هاپ', chipPop: 'پاپ', chipElectronic: 'الکترونیک', chipRock: 'راک',
      sortNewest: 'جدیدترین', sortTitle: 'عنوان A-Z', sortArtist: 'خواننده A-Z', trackCount: '{n} آهنگ',
      navLib: 'کتابخانه', navFav: 'علاقه‌ها', navPl: 'پلی‌لیست', navMySongs: 'آهنگ‌های من', navQueue: 'صف پخش',
      favTitle: 'آهنگ‌های مورد علاقه', plTitle: 'پلی‌لیست‌ها', plPlaceholder: 'نام پلی‌لیست جدید...', plCreate: 'ساخت',
      queueTitle: 'صف پخش جاری', clearQueue: 'پاکسازی صف', selectAll: 'انتخاب همه', addToQueue: '+ صف', cancel: 'انصراف', save: 'ذخیره', delete: 'حذف', remove: 'حذف از صف',
      noTrack: 'آهنگی انتخاب نشده', nowPlaying: 'در حال پخش', lyrics: 'متن ترانه', rhythmGame: 'بازی ریتمیک', fav: 'علاقه‌مندی', sendTg: 'تلگرام',
      loading: 'در حال بارگذاری...', loadingLyrics: 'در حال بارگذاری متن...', lyricsNotFound: 'متن این ترانه پیدا نشد 🖤', lyricsError: 'خطا در دریافت متن ترانه',
      gamePaused: 'بازی متوقف شد', resumeGame: '▶ ادامه بازی', restartGame: '🔄 شروع مجدد', exitGame: '✕ خروج', scorePrefix: 'امتیاز: ',
      songOptions: 'گزینه‌های آهنگ', playNow: 'پخش اکنون', playNext: 'پخش به عنوان بعدی', addToQueueAction: 'افزودن به صف',
      addToFav: 'افزودن به علاقه‌مندی‌ها', removeFromFav: 'حذف از علاقه‌مندی‌ها',
      addToPlaylist: 'افزودن به پلی‌لیست...', addToPlaylistTitle: 'افزودن به پلی‌لیست', removeFromPlaylist: 'حذف از پلی‌لیست', removeFromQueue: 'حذف از صف', deleteSongGlobal: 'حذف آهنگ',
      alreadyAdded: 'قبلاً اضافه شده', newPlaylist: 'پلی‌لیست جدید', renamePlaylist: 'تغییر نام', deletePlaylist: 'حذف پلی‌لیست', playlistSettings: 'تنظیمات پلی‌لیست', playAll: 'پخش همه', shuffle: 'پخش تصادفی',
      tabTheme: 'ظاهر 🎨', tabPlayer: 'پلیر 🎛', tabOptions: 'گزینه‌ها ⚙️', tabLang: 'زبان 🌐',
      themeViolet: '🟣 بنفش نئون (پیش‌فرض)', themeMidnight: '🔵 آبی نیمه‌شب', themeNeon: '🟢 سایبرپانک نئون', themeRose: '🌸 رز گلد', themeSunset: '🟠 غروب طلایی',
      modeOrb: 'گوی بیس‌محور', modeOrbSub: 'حباب نوری واکنش‌گرا به بیس', modeVinyl: 'صفحه گرامافون', modeVinylSub: 'صفحه وینیل چرخان با سوزن', modeCover: 'کاور شیشه‌ای', modeCoverSub: 'طرح مدرن کاور و ذرات پویا',
      optHaptics: 'لرزش لمسی', optHq: 'صدای باکیفیت', optAutoPlay: 'پخش خودکار بعدی', optLyricsSub: 'ترجمه زیرنویس متن آهنگ',
      dontTranslateLabel: 'ترجمه نکن (انتخاب زبان):', translateToLabel: 'ترجمه کن به (انتخاب زبان):', skipNone: 'همه زبان‌ها ترجمه شوند',
      enabled: 'فعال ✓', disabled: 'غیرفعال',
      confirmDeleteTitle: 'آیا مطمئن هستید؟', confirmDeleteDesc: 'این مورد برای همیشه حذف خواهد شد.',
      clearQueueDesc: 'همه آهنگ‌های صف پخش پاک شوند؟', noSongs: 'آهنگی پیدا نشد', loadError: 'خطا در بارگذاری آهنگ‌ها. دکمه بروزرسانی را بزنید.',
      noFavs: 'هنوز آهنگی به علاقه‌مندی‌ها اضافه نشده است', noPlaylists: 'هنوز پلی‌لیستی نساخته‌اید', emptyQueue: 'صف پخش خالی است',
      emptyPlaylist: 'این پلی‌لیست خالی است', addFromLibrary: 'افزودن از کتابخانه',
      addedFav: 'به علاقه‌مندی‌ها اضافه شد', removedFav: 'از علاقه‌مندی‌ها حذف شد', undo: 'بازگردانی',
      addedQueue: 'به صف پخش اضافه شد', willPlayNext: 'به عنوان آهنگ بعدی تنظیم شد', queueCleared: 'صف پخش پاک شد',
      plCreated: 'پلی‌لیست ساخته شد', plDeleted: 'پلی‌لیست حذف شد', plRenamed: 'نام پلی‌لیست تغییر یافت',
      addedToPl: 'به «{name}» اضافه شد', alreadyInPl: 'این آهنگ قبلاً در «{name}» وجود دارد', removedFromPl: 'از پلی‌لیست حذف شد',
      plEmptyWarn: 'این پلی‌لیست خالی است', selectSongFirst: 'ابتدا یک آهنگ انتخاب کنید',
      sendingTg: 'در حال ارسال...', sentTg: 'به پی‌وی تلگرام ارسال شد', sendTgErr: 'خطا در ارسال', openFromBotErr: 'برای این قابلیت مینی‌اپ را از داخل ربات تلگرام باز کنید', connErr: 'خطای اتصال',
      themeChanged: 'پوسته تغییر یافت', playerModeChanged: 'حالت نمایش پلیر تغییر یافت', langChanged: 'زبان به فارسی تغییر یافت',
      selectedCount: '{n} انتخاب شده', songsCount: '{n} آهنگ', songSingle: '۱ آهنگ', plNamePrompt: 'نام پلی‌لیست را وارد کنید', refreshing: 'در حال بروزرسانی...',
      shareLink: 'لینک آهنگ', shareSongTitle: 'اشتراک‌گذاری لینک آهنگ', copyLink: 'کپی لینک', sendToTg: 'ارسال به...', linkCopied: 'لینک آهنگ کپی شد',
      addSongShort: 'افزودن', mySongsEmptyTitle: 'هنوز آهنگی اضافه نکرده‌اید', mySongsEmptyDesc: 'برای ارسال فایل MP3 یا M4A در چت ربات روی دکمه + بزنید.',
      quotaFullErr: 'ظرفیت اضافه کردن آهنگ شما برای امروز پر شده است 10/10', songDeleted: 'آهنگ حذف شد'
    },
    en: {
      refresh: 'Refresh', settings: 'Settings', searchPlaceholder: 'Search song, artist or genre...',
      chipChannel: 'Channel Songs', chipExplore: 'Explore', chipPhonk: 'Phonk / Funk', chipRap: 'Rap & Hip-Hop', chipPop: 'Pop', chipElectronic: 'Electronic', chipRock: 'Rock',
      sortNewest: 'Newest', sortTitle: 'Title A-Z', sortArtist: 'Artist A-Z', trackCount: '{n} tracks',
      navLib: 'Library', navFav: 'Favorites', navPl: 'Playlists', navMySongs: 'My Songs', navQueue: 'Queue',
      favTitle: 'Favorite Songs', plTitle: 'Playlists', plPlaceholder: 'New playlist name...', plCreate: 'Create',
      queueTitle: 'Current Queue', clearQueue: 'Clear Queue', selectAll: 'Select All', addToQueue: '+ Queue', cancel: 'Cancel', save: 'Save', delete: 'Delete', remove: 'Remove Queue',
      noTrack: 'No track selected', nowPlaying: 'Now Playing', lyrics: 'Lyrics', rhythmGame: 'Rhythm Game', fav: 'Favorite', sendTg: 'Telegram',
      loading: 'Loading...', loadingLyrics: 'Loading lyrics...', lyricsNotFound: 'Lyrics not found 🖤', lyricsError: 'Error loading lyrics',
      gamePaused: 'Game Paused', resumeGame: '▶ Resume Game', restartGame: '🔄 Restart', exitGame: '✕ Exit', scorePrefix: 'SCORE: ',
      songOptions: 'Song Options', playNow: 'Play Now', playNext: 'Play Next', addToQueueAction: 'Add to Queue',
      addToFav: 'Add to Favorites', removeFromFav: 'Remove from Favorites',
      addToPlaylist: 'Add to Playlist...', addToPlaylistTitle: 'Add to Playlist', removeFromPlaylist: 'Remove from Playlist', removeFromQueue: 'Remove from Queue', deleteSongGlobal: 'Delete Song',
      alreadyAdded: 'Already added', newPlaylist: 'New Playlist', renamePlaylist: 'Rename', deletePlaylist: 'Delete Playlist', playlistSettings: 'Playlist Settings', playAll: 'Play All', shuffle: 'Shuffle',
      tabTheme: 'Theme 🎨', tabPlayer: 'Player 🎛', tabOptions: 'Options ⚙️', tabLang: 'Language 🌐',
      themeViolet: '🟣 Neon Violet (Default)', themeMidnight: '🔵 Midnight Dark', themeNeon: '🟢 Cyberpunk Neon', themeRose: '🌸 Rose Gold', themeSunset: '🟠 Sunset Glow',
      modeOrb: 'Organic Bass Orb', modeOrbSub: 'Bass-reactive ambient sphere', modeVinyl: 'Rotating Vinyl', modeVinylSub: 'Spinning LP & tonearm', modeCover: 'Cover Art', modeCoverSub: 'Dynamic artwork stage & particles',
      optHaptics: 'Haptic Feedback', optHq: 'HQ Audio', optAutoPlay: 'Auto Play Next', optLyricsSub: 'Lyrics Subtitle Translation',
      dontTranslateLabel: 'Do not translate (skip language):', translateToLabel: 'Translate subtitle to:', skipNone: 'Translate any other language',
      enabled: 'Enabled ✓', disabled: 'Off',
      confirmDeleteTitle: 'Are you sure?', confirmDeleteDesc: 'This item will be permanently deleted.',
      clearQueueDesc: 'Remove all tracks from queue?', noSongs: 'No songs found', loadError: 'Could not load songs. Tap refresh to retry.',
      noFavs: 'No favorite songs yet', noPlaylists: 'No playlists yet', emptyQueue: 'Queue is empty',
      emptyPlaylist: 'This playlist is empty', addFromLibrary: 'Add from Library',
      addedFav: 'Added to favorites', removedFav: 'Removed from favorites', undo: 'Undo',
      addedQueue: 'Added to queue', willPlayNext: 'Will play next', queueCleared: 'Queue cleared',
      plCreated: 'Playlist created', plDeleted: 'Playlist deleted', plRenamed: 'Playlist renamed',
      addedToPl: 'Added to "{name}"', alreadyInPl: 'Already in "{name}"', removedFromPl: 'Removed from playlist',
      plEmptyWarn: 'Playlist is empty', selectSongFirst: 'Select a song first',
      sendingTg: 'Sending...', sentTg: 'Sent to Telegram', sendTgErr: 'Error sending', openFromBotErr: 'Open Mini App from the Telegram bot chat first', connErr: 'Connection error',
      themeChanged: 'Theme changed', playerModeChanged: 'Player mode changed', langChanged: 'Language changed to English',
      selectedCount: '{n} Selected', songsCount: '{n} songs', songSingle: '1 song', plNamePrompt: 'Enter playlist name', refreshing: 'Refreshing...',
      shareLink: 'Share link', shareSongTitle: 'Share Song Link', copyLink: 'Copy Link', sendToTg: 'Send to...', linkCopied: 'Song link copied',
      addSongShort: 'Add', mySongsEmptyTitle: 'No uploaded songs yet', mySongsEmptyDesc: 'Tap + to send MP3 or M4A tracks in the bot chat and save them here.',
      quotaFullErr: 'Your daily upload limit is full (10/10)', songDeleted: 'Song deleted'
    },
    ru: {
      refresh: 'Обновить', settings: 'Настройки', searchPlaceholder: 'Поиск трека, артиста или жанра...',
      chipChannel: 'Треки канала', chipExplore: 'Explore', chipPhonk: 'Фонк / Фанк', chipRap: 'Рэп и хип-хоп', chipPop: 'Поп', chipElectronic: 'Электроника', chipRock: 'Рок',
      sortNewest: 'Сначала новые', sortTitle: 'Название A-Z', sortArtist: 'Исполнитель A-Z', trackCount: '{n} треков',
      navLib: 'Библиотека', navFav: 'Избранное', navPl: 'Плейлисты', navMySongs: 'Мои треки', navQueue: 'Очередь',
      favTitle: 'Любимые треки', plTitle: 'Плейлисты', plPlaceholder: 'Название плейлиста...', plCreate: 'Создать',
      queueTitle: 'Текущая очередь', clearQueue: 'Очистить', selectAll: 'Выбрать все', addToQueue: '+ В очередь', cancel: 'Отмена', save: 'Сохранить', delete: 'Удалить', remove: 'Убрать',
      noTrack: 'Трек не выбран', nowPlaying: 'Сейчас играет', lyrics: 'Текст', rhythmGame: 'Ритм-игра', fav: 'Избранное', sendTg: 'Telegram',
      loading: 'Загрузка...', loadingLyrics: 'Загрузка текста...', lyricsNotFound: 'Текст не найден 🖤', lyricsError: 'Ошибка загрузки текста',
      gamePaused: 'Пауза', resumeGame: '▶ Продолжить', restartGame: '🔄 Заново', exitGame: '✕ Выйти', scorePrefix: 'СЧЁТ: ',
      songOptions: 'Опции трека', playNow: 'Играть', playNext: 'Играть следующим', addToQueueAction: 'В очередь',
      addToFav: 'В избранное', removeFromFav: 'Убрать из избранного',
      addToPlaylist: 'В плейлист...', addToPlaylistTitle: 'Добавить в плейлист', removeFromPlaylist: 'Удалить из плейлиста', removeFromQueue: 'Убрать из очереди', deleteSongGlobal: 'Удалить трек',
      alreadyAdded: 'Уже добавлено', newPlaylist: 'Новый плейлист', renamePlaylist: 'Переименовать', deletePlaylist: 'Удалить плейлист', playlistSettings: 'Настройки плейлиста', playAll: 'Играть все', shuffle: 'Перемешать',
      tabTheme: 'Тема 🎨', tabPlayer: 'Плеер 🎛', tabOptions: 'Опции ⚙️', tabLang: 'Язык 🌐',
      themeViolet: '������ Неон фиолет', themeMidnight: '🔵 Полночь', themeNeon: '🟢 Киберпанк', themeRose: '🌸 Розовое золото', themeSunset: '🟠 Закат',
      modeOrb: 'Бас-сфера', modeOrbSub: 'Сфера с реакцией на бас', modeVinyl: 'Винил', modeVinylSub: 'Вращающийся винил и тонарм', modeCover: 'Обложка', modeCoverSub: 'Стильная обложка и частицы',
      optHaptics: 'Виброотклик', optHq: 'Высокое качество', optAutoPlay: 'Автопереход', optLyricsSub: 'Перевод субтитров текста',
      dontTranslateLabel: 'Не переводить если язык:', translateToLabel: 'Перевести субтитры на:', skipNone: 'Переводить все языки',
      enabled: 'Вкл ✓', disabled: 'Выкл',
      confirmDeleteTitle: 'Вы уверены?', confirmDeleteDesc: 'Это действие нельзя отменить.',
      clearQueueDesc: 'Очистить всю очередь?', noSongs: 'Треки не найдены', loadError: 'Ошибка загрузки. Нажмите обновить.',
      noFavs: 'Избранных треков пока нет', noPlaylists: 'Плейлистов пока нет', emptyQueue: 'Очередь пуста',
      emptyPlaylist: 'Плейлист пуст', addFromLibrary: 'Добавить из библиотеки',
      addedFav: 'Добавлено в избранное', removedFav: 'Удалено из избранного', undo: 'Отменить',
      addedQueue: 'Добавлено в очередь', willPlayNext: 'Будет следующим', queueCleared: 'Очередь очищена',
      plCreated: 'Плейлист создан', plDeleted: 'Плейлист удалён', plRenamed: 'Плейлист переименован',
      addedToPl: 'Добавлено в «{name}»', alreadyInPl: 'Уже есть в «{name}»', removedFromPl: 'Удалено из плейлиста',
      plEmptyWarn: 'Плейлист пуст', selectSongFirst: 'Сначала выберите трек',
      sendingTg: 'Отправка...', sentTg: 'Отправлено в Telegram', sendTgErr: 'Ошибка отправки', openFromBotErr: 'Откройте Mini App через чат бота Telegram', connErr: 'Ошибка сети',
      themeChanged: 'Тема изменена', playerModeChanged: 'Режим плеера изменён', langChanged: 'Язык: Русский',
      selectedCount: 'Выбрано: {n}', songsCount: '{n} треков', songSingle: '1 трек', plNamePrompt: 'Введите название плейлиста', refreshing: 'Обновление...',
      shareLink: 'Ссылка', shareSongTitle: 'Поделиться ссылкой', copyLink: 'Копировать ссылку', sendToTg: 'Отправить...', linkCopied: 'Ссылка скопирована',
      addSongShort: 'Добавить', mySongsEmptyTitle: 'Нет загруженных треков', mySongsEmptyDesc: 'Нажмите +, чтобы отправить MP3 или M4A в чат бота.',
      quotaFullErr: 'Дневной лимит загрузок исчерпан (10/10)', songDeleted: 'Трек удалён'
    },
    ar: {
      refresh: 'تحديث', settings: 'الإعدادات', searchPlaceholder: 'ابحث عن أغنية أو فنان...',
      chipChannel: 'أغاني القناة', chipExplore: 'Explore', chipPhonk: 'فونك / فانك', chipRap: 'راب وهيب هوب', chipPop: 'بوب', chipElectronic: 'إلكترونيك', chipRock: 'روك',
      sortNewest: 'الأحدث', sortTitle: 'العنوان A-Z', sortArtist: 'الفنان A-Z', trackCount: '{n} أغنية',
      navLib: 'المكتبة', navFav: 'المفضلة', navPl: 'قوائم التشغيل', navMySongs: 'أغانيّ', navQueue: 'الانتظار',
      favTitle: 'الأغاني المفضلة', plTitle: 'قوائم التشغيل', plPlaceholder: 'اسم القائمة الجديدة...', plCreate: 'إنشاء',
      queueTitle: 'قائمة الانتظار', clearQueue: 'مسح القائمة', selectAll: 'تحديد الكل', addToQueue: '+ انتظار', cancel: 'إلغاء', save: 'حفظ', delete: 'حذف', remove: 'إزالة',
      noTrack: 'لم يتم اختيار أغنية', nowPlaying: 'قيد التشغيل', lyrics: 'الكلمات', rhythmGame: 'لعبة الإيقاع', fav: 'المفضلة', sendTg: 'تيليغرام',
      loading: 'جارٍ التحميل...', loadingLyrics: 'جارٍ تحميل الكلمات...', lyricsNotFound: 'لم يتم العثور على الكلمات 🖤', lyricsError: 'خطأ في تحميل الكلمات',
      gamePaused: 'اللعبة متوقفة', resumeGame: '▶ متابعة', restartGame: '🔄 إعادة', exitGame: '✕ خروج', scorePrefix: 'النقاط: ',
      songOptions: 'خيارات الأغنية', playNow: 'تشغيل الآن', playNext: 'تشغيل تالياً', addToQueueAction: 'إضافة للانتظار',
      addToFav: 'إضافة للمفضلة', removeFromFav: 'إزالة من المفضلة',
      addToPlaylist: 'إضافة إلى قائمة...', addToPlaylistTitle: 'إضافة إلى قائمة التشغيل', removeFromPlaylist: 'إزالة من القائمة', removeFromQueue: 'إزالة من الانتظار', deleteSongGlobal: 'حذف الأغنية',
      alreadyAdded: 'مضاف بالفعل', newPlaylist: 'قائمة جديدة', renamePlaylist: 'إعادة تسمية', deletePlaylist: 'حذف القائمة', playlistSettings: 'إعدادات القائمة', playAll: 'تشغيل الكل', shuffle: 'تشغيل عشوائي',
      tabTheme: 'السمة 🎨', tabPlayer: 'المشغل 🎛', tabOptions: 'خيارات ⚙️', tabLang: 'اللغة 🌐',
      themeViolet: '🟣 بنفسجي نيون', themeMidnight: '🔵 أزرق داكن', themeNeon: '🟢 سايبر بانك', themeRose: '🌸 ذهبي وردي', themeSunset: '🟠 غروب دافئ',
      modeOrb: 'كرة الإيقاع', modeOrbSub: 'كرة متفاعلة مع الإيقاع', modeVinyl: 'اسطوانة فينيل', modeVinylSub: 'أسطوانة دوارة مع ذراع', modeCover: 'غلاف الألبوم', modeCoverSub: 'غلاف عصري مع جزيئات متحركة',
      optHaptics: 'الاهتزاز', optHq: 'جودة عالية', optAutoPlay: 'تشغيل تلقائي', optLyricsSub: 'ترجمة ترجمة الكلمات الفرعية',
      dontTranslateLabel: 'عدم الترجمة إذا كانت اللغة:', translateToLabel: 'ترجمة إلى:', skipNone: 'ترجمة أي لغة أخرى',
      enabled: 'مفعل ✓', disabled: 'معطل',
      confirmDeleteTitle: 'هل أنت متأكد؟', confirmDeleteDesc: 'سيتم حذف هذا العنصر نهائياً.',
      clearQueueDesc: 'إزالة كل الأغاني من القائمة؟', noSongs: 'لا توجد أغاني', loadError: 'تعذر التحميل. اضغط تحديث.',
      noFavs: 'لا توجد أغاني مفضلة بعد', noPlaylists: 'لا توجد قوائم بعد', emptyQueue: 'قائمة الانتظار فارغة',
      emptyPlaylist: 'هذه القائمة فارغة', addFromLibrary: 'إضافة من المكتبة',
      addedFav: 'تمت الإضافة للمفضلة', removedFav: 'تمت الإزالة من المفضلة', undo: 'تراجع',
      addedQueue: 'تمت الإضافة للانتظار', willPlayNext: 'سيتم تشغيلها تالياً', queueCleared: 'تم مسح القائمة',
      plCreated: 'تم إنشاء القائمة', plDeleted: 'تم حذف القائمة', plRenamed: 'تم تغيير الاسم',
      addedToPl: 'تمت الإضافة إلى "{name}"', alreadyInPl: 'موجودة بالفعل في "{name}"', removedFromPl: 'تمت الإزالة من القائمة',
      plEmptyWarn: 'القائمة فارغة', selectSongFirst: 'اختر أغنية أولاً',
      sendingTg: 'جارٍ الإرسال...', sentTg: 'تم الإرسال إلى تيليغرام', sendTgErr: 'خطأ في الإرسال', openFromBotErr: 'افتح التطبيق المصغر من محادثة البوت أولاً', connErr: 'خطأ في الاتصال',
      themeChanged: 'تم تغيير السمة', playerModeChanged: 'تم تغيير وضع المشغل', langChanged: 'تم تغيير اللغة للعربية',
      selectedCount: '{n} محدد', songsCount: '{n} أغنية', songSingle: 'أغنية واحدة', plNamePrompt: 'أدخل اسم القائمة', refreshing: 'جارٍ التحديث...',
      shareLink: 'رابط الأغنية', shareSongTitle: 'مشاركة رابط الأغنية', copyLink: 'نسخ الرابط', sendToTg: 'إرسال إلى...', linkCopied: 'تم نسخ الرابط',
      addSongShort: 'إضافة', mySongsEmptyTitle: 'لا توجد أغاني مرفوعة بعد', mySongsEmptyDesc: 'اضغط + لإرسال ملفات MP3 أو M4A في محادثة البوت.',
      quotaFullErr: 'امتلأ حد الإضافة اليومي الخاص بك (10/10)', songDeleted: 'تم حذف الأغنية'
    }
  };

  var urlParamsInit = new URLSearchParams(window.location.search || '');
  var urlLangParam = String(urlParamsInit.get('lang') || '').toLowerCase().trim().slice(0, 2);
  if (!I18N[urlLangParam]) urlLangParam = '';
  if (urlLangParam) safeStore.set('gm_lang', urlLangParam);
  var storedLang = safeStore.get('gm_lang', '');
  var tgUserLang = (TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.language_code) || '';
  var initialLang = urlLangParam || storedLang || (I18N[tgUserLang.slice(0, 2)] ? tgUserLang.slice(0, 2) : 'fa');
  if (!I18N[initialLang]) initialLang = 'fa';
  var currentLang = initialLang;

  function resolveClientUserId() {
    var uid = (TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.id) ? String(TG.initDataUnsafe.user.id) : '';
    if (!uid && TG && typeof TG.initData === 'string' && TG.initData) {
      try {
        var ip = new URLSearchParams(TG.initData);
        var ur = ip.get('user');
        if (ur) {
          var parsedU = JSON.parse(ur);
          if (parsedU && parsedU.id) uid = String(parsedU.id);
        }
      } catch (err) {}
    }
    if (!uid) {
      var qUid = String(urlParamsInit.get('uid') || '').trim();
      if (qUid && qUid !== 'guest') uid = qUid;
    }
    return uid || 'guest';
  }
  var currentUserId = resolveClientUserId();

  var startParamRaw = String(
    (TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param) ||
    urlParamsInit.get('tgWebAppStartParam') ||
    ''
  ).trim();
  var deepSongIdParam = urlParamsInit.get('song');
  if (!deepSongIdParam && startParamRaw.indexOf('song_') === 0) {
    deepSongIdParam = startParamRaw.slice(5);
  }
  var deepTabParam = urlParamsInit.get('tab') || (startParamRaw === 'mysongs' ? 'tabMySongs' : '');

  var state = {
    songs: [], page: 0, limit: 25, hasMore: true, loading: false, genre: 'channel', query: '', lastLibraryFetchKey: '',
    totalSongs: 0, baseOffset: 0, loadingOlder: false, libraryAnchors: [],
    mySongs: [], mySongsLoading: false, quota: { used: 0, limit: 10, remaining: 10, isAdmin: false },
    isAdmin: false,
    sort: safeStore.get('gm_sort', 'newest'),
    currentSong: null, isPlaying: false, showRemaining: false,
    favorites: safeParse(safeStore.get('gm_favorites'), []),
    playlists: safeParse(safeStore.get('gm_playlists'), []),
    queue: safeParse(safeStore.get('gm_queue'), []),
    queueIndex: -1, shuffle: false, repeat: false,
    shuffleDeck: [], shuffleCursor: 0, playbackContext: 'library',
    theme: safeStore.get('gm_theme', 'violet'),
    playerMode: safeStore.get('gm_player_mode', 'orb'),
    haptics: safeStore.get('gm_haptics', 'true') !== 'false',
    hqAudio: safeStore.get('gm_hq', 'true') !== 'false',
    autoPlay: safeStore.get('gm_autoplay', 'true') !== 'false',
    lyricsTranslate: safeStore.get('gm_lyr_tr', 'false') === 'true',
    lyricsSkipLang: safeStore.get('gm_lyr_skip', 'en'),
    lyricsTargetLang: safeStore.get('gm_lyr_target', 'fa'),
    lyricsTransCache: {},
    activeTab: 'tabLibrary', openPlaylistId: null, queueSearch: '',
    lyrics: [], lyricsRawPlain: '', lyricsActiveIndex: -1, lyricsLoadedForSongId: null, lyricsUserScrollUntil: 0, lyricsSeekLockUntil: 0,
    selectedSongs: new Set(), selectMode: false, selectedPlaylists: new Set(), plSelectMode: false,
    sheetTargetSong: null, sheetSourcePlaylistId: null,
    dialogCallback: null, promptCallback: null, playerOpen: false, lastLyricsState: 'empty',
    paletteColors: [[168, 85, 247], [236, 72, 153], [6, 182, 212]],
    orbPulse: 0
  };
  if (!['newest', 'title', 'artist'].includes(state.sort)) state.sort = 'newest';

  function t(key, vars) {
    var dict = I18N[currentLang] || I18N.fa;
    var val = dict[key] || I18N.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        val = val.replace('{' + k + '}', String(vars[k]));
      });
    }
    return val;
  }

  function formatSongsCount(n) {
    return (n === 1 && currentLang === 'en') ? t('songSingle') : t('songsCount', { n: n });
  }

  function haptic(type) {
    if (!state.haptics || !TG || !TG.HapticFeedback) return;
    try { TG.HapticFeedback.impactOccurred(type || 'light'); } catch (e) {}
  }

  function syncBodyScrollLock() {
    var lyrOpen = document.getElementById('lyricsView').classList.contains('open');
    var gameOpen = document.getElementById('rhythmGameView').classList.contains('open');
    var fpOpen = document.getElementById('fullPlayer').classList.contains('open');
    document.body.classList.toggle('overlay-scroll-lock', lyrOpen || gameOpen || fpOpen);
  }

  function applyI18n() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = (currentLang === 'fa' || currentLang === 'ar') ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (el.id === 'miniTitle' && state.currentSong) return;
      var k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      if (k) el.placeholder = t(k);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-title');
      if (k) {
        var label = t(k);
        el.title = label;
        el.setAttribute('aria-label', label);
      }
    });
    var sortKey = state.sort === 'title' ? 'sortTitle' : state.sort === 'artist' ? 'sortArtist' : 'sortNewest';
    var sortLbl = document.getElementById('sortBtnLabel');
    if (sortLbl) sortLbl.textContent = t(sortKey);
    document.querySelectorAll('.sort-option').forEach(function (opt) {
      var isAct = opt.getAttribute('data-sort') === state.sort;
      opt.classList.toggle('active', isAct);
      var chk = opt.querySelector('.sort-check');
      if (chk) chk.textContent = isAct ? '✓' : '';
    });
    updateOptionsLabels();
    renderFavoritesTab();
    renderPlaylistsTab();
    renderMySongsTab();
    renderQueueSheet();
    if (state.openPlaylistId) renderPlaylistDetail();
    if (state.selectMode) updateSelectModeUI();
    if (state.plSelectMode) updatePlaylistSelectUI();
    if (typeof updateGameHeader === 'function') updateGameHeader();
    if (state.sheetTargetSong && document.getElementById('dwSheet').classList.contains('open')) {
      var isFav = state.favorites.some(function (f) { return String(f.id) === String(state.sheetTargetSong.id); });
      document.getElementById('sheetFavLabel').textContent = t(isFav ? 'removeFromFav' : 'addToFav');
    }
    if (state.lastLyricsState === 'loading') {
      document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('loadingLyrics') + '</div>';
    } else if (state.lastLyricsState === 'notFound') {
      document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
    } else if (state.lastLyricsState === 'error') {
      document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('lyricsError') + '</div>';
    }
  }

  function updateOptionsLabels() {
    var hEl = document.getElementById('hapticsStatus');
    var hqEl = document.getElementById('hqStatus');
    var apEl = document.getElementById('autoPlayStatus');
    var ltEl = document.getElementById('lyricsTranslateStatus');
    var ltPanel = document.getElementById('lyricsTranslatePanel');
    var skipSel = document.getElementById('lyricsSkipLangSelect');
    var targetSel = document.getElementById('lyricsTargetLangSelect');
    if (hEl) hEl.textContent = state.haptics ? t('enabled') : t('disabled');
    if (hqEl) hqEl.textContent = state.hqAudio ? t('enabled') : t('disabled');
    if (apEl) apEl.textContent = state.autoPlay ? t('enabled') : t('disabled');
    if (ltEl) ltEl.textContent = state.lyricsTranslate ? t('enabled') : t('disabled');
    if (ltPanel) ltPanel.classList.toggle('open', state.lyricsTranslate);
    if (skipSel) skipSel.value = state.lyricsSkipLang;
    if (targetSel) targetSel.value = state.lyricsTargetLang;

    document.querySelectorAll('#paneThemes .settings-row-card').forEach(function (r) {
      var act = r.getAttribute('data-theme') === state.theme;
      r.classList.toggle('selected', act);
      var m = r.querySelector('.row-mark');
      if (m) m.textContent = act ? '✓' : '';
    });
    document.querySelectorAll('#panePlayer .settings-row-card').forEach(function (r) {
      var act = r.getAttribute('data-player-mode') === state.playerMode;
      r.classList.toggle('selected', act);
      var m = r.querySelector('.row-mark');
      if (m) m.textContent = act ? '✓' : '';
    });
    document.querySelectorAll('#paneLanguage .settings-row-card').forEach(function (r) {
      var act = r.getAttribute('data-lang') === currentLang;
      r.classList.toggle('selected', act);
      var m = r.querySelector('.row-mark');
      if (m) m.textContent = act ? '✓' : '';
    });
  }

  async function syncUserInfoFromServer() {
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr && !hasPreviewFlag) return;
    try {
      var res = await fetch(
        '/api/app/me?userId=' + encodeURIComponent(currentUserId) + (initStr ? ('&initData=' + encodeURIComponent(initStr)) : ''),
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.ok) {
        state.isAdmin = Boolean(data.isAdmin);
        if (data.quota) state.quota = data.quota;
        updateQuotaBadges();
      }
    } catch (e) {}
  }

  async function syncLangFromServer() {
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr) return;
    try {
      var res = await fetch(
        '/api/app/lang?userId=' + encodeURIComponent(currentUserId) + (initStr ? ('&initData=' + encodeURIComponent(initStr)) : ''),
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.exists && data.lang && I18N[data.lang] && data.lang !== currentLang) {
        currentLang = data.lang;
        safeStore.set('gm_lang', currentLang);
        applyI18n();
      }
    } catch (e) {}
  }

  async function pushLangToServer(langCode) {
    try {
      await fetch('/api/app/lang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUserId,
          initData: (TG && TG.initData) || '',
          lang: langCode
        })
      });
    } catch (e) {}
  }

  var overlayStack = [];
  function syncTgBackButton() {
    if (!TG || !TG.BackButton) return;
    try {
      if (overlayStack.length > 0) TG.BackButton.show();
      else TG.BackButton.hide();
    } catch (e) {}
  }
  function pushOverlay(id, closer) {
    overlayStack = overlayStack.filter(function (o) { return o.id !== id; });
    overlayStack.push({ id: id, close: closer });
    syncTgBackButton();
  }
  function popOverlay(id) {
    overlayStack = overlayStack.filter(function (o) { return o.id !== id; });
    syncTgBackButton();
  }
  function closeTopOverlay() {
    if (overlayStack.length === 0) return false;
    var top = overlayStack[overlayStack.length - 1];
    top.close();
    return true;
  }
  if (TG && TG.BackButton && TG.BackButton.onClick) {
    try { TG.BackButton.onClick(closeTopOverlay); } catch (e) {}
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var sp = document.getElementById('sortPopup');
      if (sp && sp.classList.contains('open')) {
        sp.classList.remove('open');
        document.getElementById('sortMenuBtn').setAttribute('aria-expanded', 'false');
        return;
      }
      closeTopOverlay();
    }
  });

  function openSheet(sheetId) {
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    overlay.classList.remove('dragging');
    overlay.style.backgroundColor = '';
    if (body) {
      body.classList.remove('dragging');
      body.style.transform = '';
      body.style.transition = '';
    }
    void overlay.offsetHeight;
    overlay.classList.add('open');
    pushOverlay(sheetId, function () { closeSheet(sheetId); });
  }

  function closeSheet(sheetId) {
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    overlay.classList.remove('dragging');
    if (body) body.classList.remove('dragging');
    void overlay.offsetHeight;
    overlay.style.backgroundColor = '';
    if (body) {
      body.style.transform = '';
      body.style.transition = '';
    }
    overlay.classList.remove('open');
    popOverlay(sheetId);
  }

  function bindSheetDragToClose(sheetId) {
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    if (!body) return;
    var lastDragEndAt = 0;
    overlay.addEventListener('click', function (e) {
      if (Date.now() - lastDragEndAt < 250) return;
      if (e.target === overlay) closeSheet(sheetId);
    });
    var startX = 0, startY = 0, lastY = 0, startTime = 0;
    var armed = false, dragging = false, startFromGrip = false;

    function onDown(e) {
      if (e.target.closest('button, input, textarea, select, a, .fast-scrubber')) return;
      startFromGrip = Boolean(e.target.closest('.sheet-handle-zone') || e.target.closest('.sheet-header-row'));
      if (!startFromGrip && body.scrollTop > 0) return;
      startX = e.clientX;
      startY = e.clientY;
      lastY = startY;
      startTime = performance.now();
      armed = true;
      dragging = false;
      if (startFromGrip) {
        dragging = true;
        overlay.classList.add('dragging');
        body.classList.add('dragging');
        if (body.setPointerCapture && e.pointerId != null) {
          try { body.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
    }
    function onMove(e) {
      if (!armed) return;
      var curY = e.clientY;
      var dx = e.clientX - startX;
      var rawDy = curY - startY;
      if (!dragging) {
        if (rawDy < -6 || Math.abs(dx) > Math.abs(rawDy) + 6) {
          armed = false;
          return;
        }
        if (rawDy > 8 && body.scrollTop <= 0) {
          dragging = true;
          startY = curY;
          overlay.classList.add('dragging');
          body.classList.add('dragging');
          if (body.setPointerCapture && e.pointerId != null) {
            try { body.setPointerCapture(e.pointerId); } catch (err) {}
          }
        } else {
          return;
        }
      }
      lastY = curY;
      var dy = Math.max(0, lastY - startY);
      body.style.transform = 'translateY(' + dy + 'px)';
      var ratio = Math.min(1, dy / Math.max(240, body.offsetHeight));
      overlay.style.backgroundColor = 'rgba(0, 0, 0, ' + (0.68 * (1 - ratio * 0.7)).toFixed(3) + ')';
    }
    function onUp() {
      if (!armed) return;
      armed = false;
      if (!dragging) return;
      dragging = false;
      lastDragEndAt = Date.now();
      var dy = Math.max(0, lastY - startY);
      var dt = Math.max(1, performance.now() - startTime);
      var vel = dy / dt;
      var threshold = Math.max(80, body.offsetHeight * 0.30);
      if (dy > threshold || (vel > 0.45 && dy > 24)) {
        closeSheet(sheetId);
      } else {
        overlay.classList.remove('dragging');
        body.classList.remove('dragging');
        void overlay.offsetHeight;
        body.style.transform = '';
        overlay.style.backgroundColor = '';
      }
    }
    body.addEventListener('pointerdown', onDown);
    body.addEventListener('pointermove', onMove);
    body.addEventListener('pointerup', onUp);
    body.addEventListener('pointercancel', onUp);
  }
  ['dwSheet', 'settingsModal', 'playlistPickerSheet', 'promptSheet', 'plSettingsSheet', 'queueSheet', 'shareSongSheet'].forEach(bindSheetDragToClose);

  function showToast(text, icon, undoCallback) {
    icon = icon || 'ℹ️';
    var container = document.getElementById('toastContainer');
    var card = document.createElement('div');
    card.className = 'toast-card';
    var main = document.createElement('div');
    main.className = 'toast-main';
    main.innerHTML = '<span>' + escapeHtmlLocal(icon) + '</span><span>' + escapeHtmlLocal(text) + '</span>';
    card.appendChild(main);

    var dismissed = false;
    function removeCard(dir) {
      if (dismissed) return;
      dismissed = true;
      void card.offsetWidth;
      card.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
      card.style.transform = dir ? ('translateX(' + (dir < 0 ? '-150%' : '150%') + ')') : 'translateY(-8px)';
      card.style.opacity = '0';
      setTimeout(function () { if (card.parentNode) card.remove(); }, 210);
    }

    if (typeof undoCallback === 'function') {
      var uBtn = document.createElement('button');
      uBtn.type = 'button';
      uBtn.className = 'toast-undo-btn';
      uBtn.textContent = t('undo');
      uBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        undoCallback();
        removeCard(0);
      });
      card.appendChild(uBtn);
    }

    var sX = 0, sY = 0, dX = 0, active = false, lockedHorizontal = false, canceled = false;
    card.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.toast-undo-btn')) return;
      sX = e.clientX; sY = e.clientY; dX = 0; active = true; lockedHorizontal = false; canceled = false;
      card.style.transition = 'none';
      if (card.setPointerCapture && e.pointerId != null) {
        try { card.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    card.addEventListener('pointermove', function (e) {
      if (!active || canceled) return;
      var dx = e.clientX - sX, dy = e.clientY - sY;
      if (!lockedHorizontal) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
          canceled = true;
          card.style.transition = 'transform 0.18s ease-out, opacity 0.18s ease-out';
          card.style.transform = 'translateX(0)';
          card.style.opacity = '1';
          return;
        }
        if (Math.abs(dx) > 6) lockedHorizontal = true;
      }
      if (lockedHorizontal) {
        dX = dx;
        card.style.transform = 'translateX(' + dX + 'px)';
        card.style.opacity = String(Math.max(0.2, 1 - Math.abs(dX) / 160));
      }
    });
    function finishToastDrag() {
      if (!active) return;
      active = false;
      if (canceled) return;
      if (dX < -50) removeCard(-1);
      else if (dX > 50) removeCard(1);
      else {
        void card.offsetWidth;
        card.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
        card.style.transform = 'translateX(0)';
        card.style.opacity = '1';
      }
    }
    card.addEventListener('pointerup', finishToastDrag);
    card.addEventListener('pointercancel', finishToastDrag);
    container.appendChild(card);
    setTimeout(function () { if (!dismissed) removeCard(0); }, undoCallback ? 4400 : 3200);
  }

  function escapeHtmlLocal(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function buildWavyWidget(hostEl, opts) {
    var height = opts.height || 18;
    var baseAmp = typeof opts.amp === 'number' ? opts.amp : 2.3;
    var strokeWidth = opts.strokeWidth || 3.2;
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 ' + height);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'wavy-svg');

    var defs = document.createElementNS(SVG_NS, 'defs');
    var glow = document.createElementNS(SVG_NS, 'filter');
    glow.setAttribute('id', opts.gradId + 'Glow');
    glow.setAttribute('x', '-10%'); glow.setAttribute('y', '-80%'); glow.setAttribute('width', '120%'); glow.setAttribute('height', '260%');
    var blur = document.createElementNS(SVG_NS, 'feGaussianBlur');
    blur.setAttribute('stdDeviation', '1.8'); blur.setAttribute('result', 'blurOut');
    var merge = document.createElementNS(SVG_NS, 'feMerge');
    var m1 = document.createElementNS(SVG_NS, 'feMergeNode'); m1.setAttribute('in', 'blurOut');
    var m2 = document.createElementNS(SVG_NS, 'feMergeNode'); m2.setAttribute('in', 'SourceGraphic');
    merge.appendChild(m1); merge.appendChild(m2);
    glow.appendChild(blur); glow.appendChild(merge);
    defs.appendChild(glow);
    svg.appendChild(defs);

    var midY = height / 2;
    var bgLine = document.createElementNS(SVG_NS, 'line');
    bgLine.setAttribute('x1', '0'); bgLine.setAttribute('y1', String(midY));
    bgLine.setAttribute('x2', '300'); bgLine.setAttribute('y2', String(midY));
    bgLine.setAttribute('stroke', 'rgba(255,255,255,0.22)');
    bgLine.setAttribute('stroke-width', String(Math.max(2.4, strokeWidth - 0.6)));
    bgLine.setAttribute('stroke-linecap', 'round');
    svg.appendChild(bgLine);

    var wavePath = document.createElementNS(SVG_NS, 'path');
    wavePath.setAttribute('fill', 'none');
    wavePath.setAttribute('stroke', '#ffffff');
    wavePath.setAttribute('stroke-width', String(strokeWidth));
    wavePath.setAttribute('stroke-linecap', 'round');
    wavePath.setAttribute('stroke-linejoin', 'round');
    wavePath.setAttribute('filter', 'url(#' + opts.gradId + 'Glow)');
    svg.appendChild(wavePath);

    var thumb = null;
    if (opts.showThumb) {
      thumb = document.createElement('div');
      thumb.className = 'wavy-thumb';
    }
    hostEl.insertBefore(svg, hostEl.firstChild);
    if (thumb) hostEl.appendChild(thumb);

    return function renderWave(percent, phase, ampScale) {
      var clamped = Math.max(0, Math.min(100, percent || 0));
      var endX = (clamped / 100) * 300;
      var effAmp = baseAmp * (typeof ampScale === 'number' ? ampScale : 1);
      if (endX >= 299.5) { bgLine.setAttribute('x1', '300'); bgLine.setAttribute('x2', '300'); }
      else { bgLine.setAttribute('x1', endX.toFixed(1)); bgLine.setAttribute('x2', '300'); }
      if (endX < 0.8) {
        wavePath.setAttribute('d', '');
        if (thumb) { thumb.style.left = clamped.toFixed(2) + '%'; thumb.style.top = '50%'; }
        return;
      }
      var step = 3.5, freq = 0.125;
      var startY = midY + Math.sin(-phase) * effAmp;
      var d = 'M 0 ' + startY.toFixed(2);
      var lastY = startY;
      for (var x = step; x <= endX; x += step) {
        lastY = midY + Math.sin(x * freq - phase) * effAmp;
        d += ' L ' + x.toFixed(1) + ' ' + lastY.toFixed(2);
      }
      if (endX % step !== 0) {
        lastY = midY + Math.sin(endX * freq - phase) * effAmp;
        d += ' L ' + endX.toFixed(1) + ' ' + lastY.toFixed(2);
      }
      wavePath.setAttribute('d', d);
      if (thumb) { thumb.style.left = clamped.toFixed(2) + '%'; thumb.style.top = ((lastY / height) * 100).toFixed(2) + '%'; }
    };
  }

  var renderPlayerWave = buildWavyWidget(document.getElementById('playerWavyHost'), { gradId: 'waveGradPlayer', height: 22, amp: 2.3, strokeWidth: 3.3, showThumb: true });
  var renderLyricsWave = buildWavyWidget(document.getElementById('lyricsWavyHost'), { gradId: 'waveGradLyrics', height: 22, amp: 2.0, strokeWidth: 3.1, showThumb: true });
  function renderMiniWave(percent) {
    var fill = document.getElementById('miniProgressFill');
    if (!fill) return;
    fill.style.width = Math.max(0, Math.min(100, percent || 0)).toFixed(2) + '%';
  }

  var currentProgressPercent = 0;
  var wavePhase = 0;
  var waveAmpScale = 0.2;

  function setLiquidColors(c1, c2, c3, rgbTriplet) {
    var b1 = document.getElementById('blob1');
    var b2 = document.getElementById('blob2');
    var b3 = document.getElementById('blob3');
    if (b1) b1.style.background = c1;
    if (b2) b2.style.background = c2;
    if (b3) b3.style.background = c3;
    if (rgbTriplet) state.paletteColors = rgbTriplet;
  }

  function sampleImagePalette(imgEl) {
    var canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 32, 32);
    var data = ctx.getImageData(0, 0, 32, 32).data;
    var buckets = [];
    for (var i = 0; i < data.length; i += 16) {
      var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 120) continue;
      var lum = r * 0.299 + g * 0.587 + b * 0.114;
      if (lum < 24 || lum > 235) continue;
      buckets.push({ r: r, g: g, b: b, sat: Math.max(r, g, b) - Math.min(r, g, b) });
    }
    if (buckets.length < 3) return null;
    buckets.sort(function (x, y) { return y.sat - x.sat; });
    var p1 = buckets[0];
    var p2 = buckets[Math.floor(buckets.length * 0.35)] || buckets[1];
    var p3 = buckets[Math.floor(buckets.length * 0.7)] || buckets[buckets.length - 1];
    return {
      css: ['rgb(' + p1.r + ',' + p1.g + ',' + p1.b + ')', 'rgb(' + p2.r + ',' + p2.g + ',' + p2.b + ')', 'rgb(' + p3.r + ',' + p3.g + ',' + p3.b + ')'],
      rgb: [[p1.r, p1.g, p1.b], [p2.r, p2.g, p2.b], [p3.r, p3.g, p3.b]]
    };
  }

  function extractPaletteFromCover(url) {
    var defRgb = [[168, 85, 247], [236, 72, 153], [6, 182, 212]];
    if (!url || url.indexOf('data:') === 0) {
      setLiquidColors('var(--primary)', 'var(--accent)', 'var(--accent-cyan)', defRgb);
      return;
    }
    function tryLoad(src, allowProxyFallback) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var res = sampleImagePalette(img);
          if (res) { setLiquidColors(res.css[0], res.css[1], res.css[2], res.rgb); return; }
        } catch (err) {
          if (allowProxyFallback && /^https?:\/\//i.test(src)) {
            tryLoad('/api/app/art?url=' + encodeURIComponent(src), false);
            return;
          }
        }
        setLiquidColors('var(--primary)', 'var(--accent)', 'var(--accent-cyan)', defRgb);
      };
      img.onerror = function () {
        if (allowProxyFallback && /^https?:\/\//i.test(src)) tryLoad('/api/app/art?url=' + encodeURIComponent(src), false);
        else setLiquidColors('var(--primary)', 'var(--accent)', 'var(--accent-cyan)', defRgb);
      };
      img.src = src;
    }
    tryLoad(url, true);
  }

  var PL_GRADIENTS = [
    'linear-gradient(135deg, #a855f7, #ec4899)',
    'linear-gradient(135deg, #3b82f6, #06b6d4)',
    'linear-gradient(135deg, #10b981, #3b82f6)',
    'linear-gradient(135deg, #f43f5e, #fb923c)',
    'linear-gradient(135deg, #8b5cf6, #06b6d4)'
  ];
  function getPlaylistGradient(name) {
    var sum = 0, s = String(name || '');
    for (var i = 0; i < s.length; i++) sum += s.charCodeAt(i);
    return PL_GRADIENTS[sum % PL_GRADIENTS.length];
  }

  function showConfirmDialog(title, desc, onConfirm) {
    document.getElementById('confirmTitle').textContent = title || t('confirmDeleteTitle');
    document.getElementById('confirmDesc').textContent = desc || t('confirmDeleteDesc');
    state.dialogCallback = onConfirm;
    document.getElementById('confirmDialog').classList.add('open');
    pushOverlay('confirmDialog', closeConfirmDialog);
  }
  function closeConfirmDialog() {
    document.getElementById('confirmDialog').classList.remove('open');
    state.dialogCallback = null;
    popOverlay('confirmDialog');
  }
  document.getElementById('confirmBtnYes').addEventListener('click', function () {
    var cb = state.dialogCallback;
    closeConfirmDialog();
    if (cb) cb();
  });
  document.getElementById('confirmBtnCancel').addEventListener('click', closeConfirmDialog);

  function showPromptSheet(title, initialVal, onSave) {
    document.getElementById('promptSheetTitle').textContent = title;
    var inp = document.getElementById('promptInput');
    inp.value = initialVal || '';
    inp.placeholder = t('plPlaceholder');
    state.promptCallback = onSave;
    openSheet('promptSheet');
    setTimeout(function () { inp.focus({ preventScroll: true }); inp.select(); }, 80);
  }
  document.getElementById('promptCloseBtn').addEventListener('click', function () { closeSheet('promptSheet'); });
  document.getElementById('promptCancelBtn').addEventListener('click', function () { closeSheet('promptSheet'); });
  document.getElementById('promptSaveBtn').addEventListener('click', function () {
    var val = document.getElementById('promptInput').value.trim();
    if (!val) return;
    var cb = state.promptCallback;
    state.promptCallback = null;
    closeSheet('promptSheet');
    if (cb) cb(val);
  });

  function songMatchesQuery(song, q) {
    var needle = String(q || '').trim().toLowerCase();
    if (!needle) return true;
    var hay = (String(song.title || '') + ' ' + String(song.artist || '') + ' ' + String(song.genre || '')).toLowerCase();
    return hay.indexOf(needle) !== -1;
  }

  /* True Cryptographic Fisher-Yates Shuffle & Context-Locked Playback (Change 4) */
  function cryptoRandomInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      var limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
      do {
        window.crypto.getRandomValues(arr);
      } while (arr[0] >= limit);
      return arr[0] % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function fisherYatesShuffle(list, avoidFirstId) {
    var copy = (list || []).slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = cryptoRandomInt(i + 1);
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    if (avoidFirstId && copy.length > 1 && String(copy[0].id) === String(avoidFirstId)) {
      var swapIdx = 1 + cryptoRandomInt(copy.length - 1);
      var tFirst = copy[0];
      copy[0] = copy[swapIdx];
      copy[swapIdx] = tFirst;
    }
    return copy;
  }

  function rebuildShuffleDeck(sourceList, currentSongId) {
    var rest = (sourceList || []).filter(function (s) {
      return !currentSongId || String(s.id) !== String(currentSongId);
    });
    var shuffled = fisherYatesShuffle(rest, currentSongId);
    if (currentSongId) {
      var cur = (sourceList || []).find(function (s) { return String(s.id) === String(currentSongId); });
      if (cur) shuffled.unshift(cur);
    }
    state.shuffleDeck = shuffled;
    state.shuffleCursor = 0;
  }

  function lockSectionAndPlay(sectionSongs, targetSong, ctxName, enableShuffle) {
    var list = (sectionSongs || []).slice();
    if (list.length === 0) return;
    state.playbackContext = ctxName || 'library';
    state.queue = list;
    safeStore.set('gm_queue', JSON.stringify(state.queue));
    if (typeof enableShuffle === 'boolean') {
      state.shuffle = enableShuffle;
      var sBtn = document.getElementById('ctrlShuffle');
      if (sBtn) sBtn.classList.toggle('active', state.shuffle);
    }
    if (state.shuffle) {
      var chosen = targetSong || list[cryptoRandomInt(list.length)];
      rebuildShuffleDeck(list, chosen.id);
      playSong(chosen, { preserveQueue: true });
    } else {
      playSong(targetSong || list[0], { preserveQueue: true });
    }
    renderQueueSheet();
  }

  /* Fast Scrubber Engine Across All Sections (Change 6) */
  var scrubBubbleEl = document.getElementById('fastScrubBubble');
  function formatLocalSongLabel(song, sortMode) {
    if (!song) return '#';
    if (sortMode === 'title' || sortMode === 'artist') {
      var txt = String(sortMode === 'artist' ? (song.artist || '') : (song.title || '')).trim();
      var ch = txt ? txt.charAt(0).toUpperCase() : '#';
      return /[A-Z0-9\u0600-\u06FF\u0400-\u04FF]/.test(ch) ? ch : '#';
    }
    var ts = Number(song.created_at || 0);
    if (ts > 1000000000) {
      var d = new Date(ts * 1000);
      return d.getUTCFullYear() + ' ' + EN_MONTHS[d.getUTCMonth()];
    }
    var msg = Number(song.channel_msg_id || song.id || 0);
    return msg > 0 ? ('#' + msg) : '#';
  }

  function createScrubber(hostId, cfg) {
    var host = document.getElementById(hostId);
    if (!host) return { update: function () {} };
    host.innerHTML = '<div class="fast-scrubber-rail"><div class="fast-scrubber-thumb"></div></div>';
    var thumb = host.querySelector('.fast-scrubber-thumb');
    var dragging = false;
    var lastRatio = 0;

    function getAnchorAtRatio(ratio) {
      var anchors = cfg.getAnchors();
      if (!anchors || anchors.length === 0) return { o: 0, l: '' };
      var idx = Math.min(anchors.length - 1, Math.max(0, Math.round(ratio * (anchors.length - 1))));
      return anchors[idx];
    }

    function positionThumbAndBubble(ratio, label) {
      var rect = host.getBoundingClientRect();
      var pad = 17;
      var usableH = Math.max(20, rect.height - pad * 2);
      var topPx = pad + ratio * usableH;
      thumb.style.top = topPx.toFixed(1) + 'px';
      if (dragging && label) {
        scrubBubbleEl.textContent = label;
        scrubBubbleEl.style.top = (rect.top + topPx).toFixed(1) + 'px';
        scrubBubbleEl.classList.add('visible');
      }
    }

    function ratioFromClientY(clientY) {
      var rect = host.getBoundingClientRect();
      var pad = 17;
      var usableH = Math.max(20, rect.height - pad * 2);
      return Math.min(1, Math.max(0, (clientY - (rect.top + pad)) / usableH));
    }

    host.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      host.classList.add('active');
      if (host.setPointerCapture && e.pointerId != null) {
        try { host.setPointerCapture(e.pointerId); } catch (err) {}
      }
      lastRatio = ratioFromClientY(e.clientY);
      var anc = getAnchorAtRatio(lastRatio);
      positionThumbAndBubble(lastRatio, anc.l);
      if (cfg.onPreview) cfg.onPreview(lastRatio, anc);
    });
    host.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      lastRatio = ratioFromClientY(e.clientY);
      var anc = getAnchorAtRatio(lastRatio);
      positionThumbAndBubble(lastRatio, anc.l);
      if (cfg.onPreview) cfg.onPreview(lastRatio, anc);
    });
    function endScrub() {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('active');
      scrubBubbleEl.classList.remove('visible');
      var anc = getAnchorAtRatio(lastRatio);
      if (cfg.onCommit) cfg.onCommit(lastRatio, anc);
    }
    host.addEventListener('pointerup', endScrub);
    host.addEventListener('pointercancel', endScrub);

    return {
      update: function (ratio, count) {
        var show = (count || 0) >= (cfg.minItems || 10);
        host.classList.toggle('visible', show);
        if (!show || dragging) return;
        positionThumbAndBubble(Math.min(1, Math.max(0, ratio || 0)), '');
      }
    };
  }

  function buildLocalAnchors(list, sortMode) {
    if (!list || list.length === 0) return [];
    return list.map(function (song, idx) {
      return { o: idx, l: formatLocalSongLabel(song, sortMode) };
    });
  }

  var libScrubber = createScrubber('libScrubHost', {
    minItems: 12,
    getAnchors: function () {
      if (state.libraryAnchors && state.libraryAnchors.length > 0) return state.libraryAnchors;
      return buildLocalAnchors(state.songs, state.sort);
    },
    onCommit: function (ratio, anc) {
      var total = state.totalSongs || state.songs.length;
      if (total <= 0) return;
      var targetOffset = Math.min(Math.max(0, total - 1), Math.max(0, anc.o != null ? anc.o : Math.round(ratio * (total - 1))));
      jumpLibraryToOffset(targetOffset);
    }
  });

  var favScrubber = createScrubber('favScrubHost', {
    minItems: 8,
    getAnchors: function () { return buildLocalAnchors(state.favorites, 'newest'); },
    onPreview: function (ratio, anc) {
      var listEl = document.getElementById('favSongList');
      var target = listEl.children[anc.o];
      if (target) target.scrollIntoView({ block: 'center' });
    }
  });

  var mySongsScrubber = createScrubber('mySongsScrubHost', {
    minItems: 8,
    getAnchors: function () { return buildLocalAnchors(state.mySongs, 'newest'); },
    onPreview: function (ratio, anc) {
      var listEl = document.getElementById('mySongsList');
      var target = listEl.children[anc.o];
      if (target) target.scrollIntoView({ block: 'center' });
    }
  });

  var plDetailScrubber = createScrubber('plDetailScrubHost', {
    minItems: 8,
    getAnchors: function () {
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      return buildLocalAnchors(pl ? pl.songs : [], 'newest');
    },
    onPreview: function (ratio, anc) {
      var listEl = document.getElementById('plDetailTracks');
      var target = listEl.children[anc.o];
      if (target) target.scrollIntoView({ block: 'center' });
    }
  });

  var queueScrubber = createScrubber('queueScrubHost', {
    minItems: 8,
    getAnchors: function () { return buildLocalAnchors(state.queue, 'newest'); },
    onPreview: function (ratio, anc) {
      var listEl = document.getElementById('queueList');
      var target = listEl.children[anc.o];
      if (target) target.scrollIntoView({ block: 'center' });
    }
  });

  /* Genre Chips & Songs Fetching + Jump-Loading */
  async function refreshGenreChips() {
    try {
      var res = await fetch('/api/app/genres', { cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.genres)) return;
      var available = new Set();
      data.genres.forEach(function (g) {
        if (g && g.key && g.count > 0) available.add(String(g.key).toLowerCase());
      });
      var resetToChannel = false;
      document.querySelectorAll('#chipsBar .chip').forEach(function (ch) {
        var slug = String(ch.getAttribute('data-genre') || '').toLowerCase();
        if (slug === 'channel' || slug === 'explore') {
          ch.style.display = 'inline-flex';
          return;
        }
        var show = available.has(slug);
        ch.style.display = show ? 'inline-flex' : 'none';
        if (!show && state.genre === slug) resetToChannel = true;
      });
      if (resetToChannel) {
        state.genre = 'channel';
        document.querySelectorAll('#chipsBar .chip').forEach(function (c) {
          c.classList.toggle('active', c.getAttribute('data-genre') === 'channel');
        });
        fetchSongs(true);
      }
    } catch (e) {}
  }

  async function fetchLibraryIndex() {
    try {
      var url = '/api/app/songs/index?sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
      if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
      var res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.ok) {
        state.totalSongs = Number(data.total || 0);
        state.libraryAnchors = Array.isArray(data.anchors) ? data.anchors : [];
        libScrubber.update(0, state.totalSongs);
      }
    } catch (e) {}
  }

  async function jumpLibraryToOffset(targetOffset) {
    if (state.loading) return;
    if (targetOffset >= state.baseOffset && targetOffset < state.baseOffset + state.songs.length) {
      var localIdx = targetOffset - state.baseOffset;
      var row = document.getElementById('songList').children[localIdx];
      if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    state.loading = true;
    document.getElementById('songList').innerHTML = '';
    document.getElementById('loadingIndicator').style.display = 'block';
    try {
      var url = '/api/app/songs?offset=' + targetOffset + '&limit=30&sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
      if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
      var res = await fetch(url, { cache: 'no-store' });
      var data = await res.json();
      if (data && data.ok && Array.isArray(data.songs)) {
        state.baseOffset = targetOffset;
        state.songs = data.songs;
        state.totalSongs = Number(data.total || state.totalSongs || data.songs.length);
        state.hasMore = (state.baseOffset + state.songs.length) < state.totalSongs;
        renderSongList(data.songs, true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        libScrubber.update(state.totalSongs > 1 ? (targetOffset / (state.totalSongs - 1)) : 0, state.totalSongs);
      }
    } catch (e) {
      showToast(t('loadError'), '⚠️');
    } finally {
      state.loading = false;
      document.getElementById('loadingIndicator').style.display = 'none';
    }
  }

  async function loadOlderLibraryWindow() {
    if (state.loadingOlder || state.baseOffset <= 0 || state.loading) return;
    state.loadingOlder = true;
    var nextBase = Math.max(0, state.baseOffset - state.limit);
    var count = state.baseOffset - nextBase;
    try {
      var url = '/api/app/songs?offset=' + nextBase + '&limit=' + count + '&sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
      if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
      var res = await fetch(url, { cache: 'no-store' });
      var data = await res.json();
      if (data && data.ok && Array.isArray(data.songs) && data.songs.length > 0) {
        var prevHeight = document.body.scrollHeight;
        state.baseOffset = nextBase;
        state.songs = data.songs.concat(state.songs);
        var listEl = document.getElementById('songList');
        var frag = document.createDocumentFragment();
        data.songs.forEach(function (s) { frag.appendChild(createSongElement(s, { sectionName: 'library' })); });
        listEl.insertBefore(frag, listEl.firstChild);
        var addedHeight = document.body.scrollHeight - prevHeight;
        if (addedHeight > 0) window.scrollBy(0, addedHeight);
      }
    } catch (e) {} finally {
      state.loadingOlder = false;
    }
  }

  async function fetchSongs(reset) {
    if (state.loading) return;
    if (reset) {
      state.page = 0;
      state.baseOffset = 0;
      state.songs = [];
      state.hasMore = true;
      document.getElementById('songList').innerHTML = '';
      fetchLibraryIndex();
    }
    if (!state.hasMore) return;
    state.loading = true;
    state.lastLibraryFetchKey = state.query.trim() + '|' + state.genre + '|' + state.sort;
    document.getElementById('loadingIndicator').style.display = 'block';
    try {
      var reqOffset = state.baseOffset + state.songs.length;
      var url = '/api/app/songs?offset=' + reqOffset + '&limit=' + state.limit + '&sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
      if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var fetchTimer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (err) {} }, 12000) : null;
      var res;
      try {
        res = await fetch(url, ctrl ? { method: 'GET', cache: 'no-store', signal: ctrl.signal } : { method: 'GET', cache: 'no-store' });
      } finally {
        if (fetchTimer) clearTimeout(fetchTimer);
      }
      if (!res.ok) throw new Error('Songs API HTTP ' + res.status);
      var data = await res.json();
      if (!data || data.ok === false || !Array.isArray(data.songs)) {
        throw new Error((data && data.error) || 'Invalid songs response');
      }
      var items = data.songs;
      if (typeof data.total === 'number') state.totalSongs = data.total;
      if (items.length < state.limit) state.hasMore = false;
      state.songs = state.songs.concat(items);
      state.page++;
      renderSongList(items, reset);
      libScrubber.update(0, state.totalSongs || state.songs.length);
      if (reset && items.length === 0) {
        document.getElementById('songList').innerHTML =
          '<div class="empty-state" style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      }
    } catch (e) {
      console.error('Grove Mini App load error:', e);
      state.hasMore = false;
      if (reset) {
        document.getElementById('songList').innerHTML =
          '<div class="empty-state" style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('loadError') + '</div>';
      }
      showToast(t('loadError'), '⚠️');
    } finally {
      state.loading = false;
      document.getElementById('loadingIndicator').style.display = 'none';
    }
  }

  async function triggerLibrarySectionShuffle() {
    haptic('light');
    try {
      var url = '/api/app/songs?shuffle=1&limit=200&sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
      if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
      var res = await fetch(url, { cache: 'no-store' });
      var data = await res.json();
      var pool = (data && data.ok && Array.isArray(data.songs) && data.songs.length > 0) ? data.songs : state.songs;
      if (!pool || pool.length === 0) { showToast(t('noSongs'), '⚠️'); return; }
      lockSectionAndPlay(pool, null, 'library', true);
      showToast(t('shuffle'), '🔀');
    } catch (e) {
      if (state.songs.length > 0) {
        lockSectionAndPlay(state.songs, null, 'library', true);
        showToast(t('shuffle'), '🔀');
      }
    }
  }
  document.getElementById('libShuffleBtn').addEventListener('click', triggerLibrarySectionShuffle);

  var ICON_PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3c-.7-.4-1.6.1-1.6.9z"/></svg>';
  var ICON_PAUSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.6"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.6"/></svg>';
  var ICON_PREV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="2.6" height="14" rx="1.2"/><path d="M18.4 5.6L9.4 11.2a1 1 0 0 0 0 1.6l9 5.6c.7.4 1.6-.1 1.6-.9V6.5c0-.8-.9-1.3-1.6-.9z"/></svg>';
  var ICON_NEXT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="16.4" y="5" width="2.6" height="14" rx="1.2"/><path d="M5.6 5.6L14.6 11.2a1 1 0 0 1 0 1.6l-9 5.6c-.7.4-1.6-.1-1.6-.9V6.5c0-.8.9-1.3 1.6-.9z"/></svg>';
  var ICON_SHUFFLE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';
  var ICON_REPEAT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
  var ICON_REPEAT_ONE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M11 10.5l1.5-1v5" stroke-width="2.2"/></svg>';
  var ICON_HEART_EMPTY = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
  var ICON_HEART_FILL = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
  var ICON_GRIP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

  document.getElementById('ctrlShuffle').innerHTML = ICON_SHUFFLE;
  document.getElementById('ctrlPrev').innerHTML = ICON_PREV;
  document.getElementById('ctrlPlay').innerHTML = ICON_PLAY;
  document.getElementById('ctrlNext').innerHTML = ICON_NEXT;
  document.getElementById('ctrlRepeat').innerHTML = ICON_REPEAT;
  document.getElementById('miniPlayBtn').innerHTML = ICON_PLAY;
  document.getElementById('lyrPrevBtn').innerHTML = ICON_PREV;
  document.getElementById('lyrPlayBtn').innerHTML = ICON_PLAY;
  document.getElementById('lyrNextBtn').innerHTML = ICON_NEXT;

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function getSongCoverUrl(song) {
    if (!song) return DEFAULT_COVER;
    var raw = String(song.artwork_url || '').trim();
    if (!raw) return DEFAULT_COVER;
    if (raw.indexOf('/api/app/art') === 0 || raw.indexOf('data:') === 0) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    return DEFAULT_COVER;
  }

  function applyCoverImg(imgEl, song) {
    if (!imgEl) return;
    var src = getSongCoverUrl(song);
    imgEl.dataset.fallbackTried = '0';
    imgEl.onerror = function () {
      if (imgEl.dataset.fallbackTried === '0' && /^https?:\/\//i.test(src)) {
        imgEl.dataset.fallbackTried = '1';
        imgEl.src = '/api/app/art?url=' + encodeURIComponent(src);
      } else {
        imgEl.onerror = null;
        imgEl.src = DEFAULT_COVER;
      }
    };
    imgEl.src = src;
  }

  function canDeleteSong(song) {
    if (!song) return false;
    if (state.isAdmin) return true;
    return String(song.source || '') === 'user' && String(song.owner_id || '') === String(currentUserId || '');
  }

  function isSongFav(songId) {
    return state.favorites.some(function (f) { return String(f.id) === String(songId); });
  }

  function saveFavorites() {
    safeStore.set('gm_favorites', JSON.stringify(state.favorites));
  }

  function savePlaylists() {
    safeStore.set('gm_playlists', JSON.stringify(state.playlists));
  }

  function saveQueue() {
    safeStore.set('gm_queue', JSON.stringify(state.queue));
  }

  function toggleFavorite(song) {
    if (!song) return;
    haptic('light');
    var exists = isSongFav(song.id);
    if (exists) {
      var prev = state.favorites.slice();
      state.favorites = state.favorites.filter(function (f) { return String(f.id) !== String(song.id); });
      saveFavorites();
      showToast(t('removedFav'), '💔', function () {
        state.favorites = prev;
        saveFavorites();
        syncFavoriteUI();
      });
    } else {
      state.favorites.unshift(song);
      saveFavorites();
      showToast(t('addedFav'), '❤️');
    }
    syncFavoriteUI();
  }

  function syncFavoriteUI() {
    document.querySelectorAll('.song-fav-btn[data-song-id]').forEach(function (btn) {
      var sid = btn.getAttribute('data-song-id');
      var liked = isSongFav(sid);
      btn.classList.toggle('liked', liked);
      btn.innerHTML = liked ? ICON_HEART_FILL : ICON_HEART_EMPTY;
    });
    if (state.currentSong) {
      var curLiked = isSongFav(state.currentSong.id);
      var pFavBtn = document.getElementById('playerFavToggle');
      var pFavIcon = document.getElementById('playerFavIcon');
      if (pFavBtn) pFavBtn.classList.toggle('active', curLiked);
      if (pFavIcon) pFavIcon.innerHTML = curLiked ? ICON_HEART_FILL : ICON_HEART_EMPTY;
    }
    if (state.activeTab === 'tabFavorites') renderFavoritesTab();
  }

  function updateQuotaBadges() {
    var text = state.quota && state.quota.isAdmin
      ? '∞'
      : ((state.quota ? state.quota.used : 0) + '/' + (state.quota ? state.quota.limit : 10));
    var b1 = document.getElementById('mySongsQuotaBadge');
    var b2 = document.getElementById('mySongsEmptyQuota');
    if (b1) b1.textContent = text;
    if (b2) b2.textContent = text;
  }

  function updateSelectModeUI() {
    document.body.classList.toggle('select-mode', state.selectMode);
    var count = state.selectedSongs.size;
    document.getElementById('msCount').textContent = t('selectedCount', { n: count });
    document.getElementById('msAddToQueue').disabled = count === 0;
    var rmBtn = document.getElementById('msRemoveSelected');
    var delBtn = document.getElementById('msDeleteSelected');
    rmBtn.style.display = state.openPlaylistId ? 'inline-flex' : 'none';
    rmBtn.disabled = count === 0;

    var canDelAny = false;
    if (count > 0) {
      if (state.isAdmin) canDelAny = true;
      else if (state.activeTab === 'tabMySongs') canDelAny = true;
    }
    delBtn.style.display = canDelAny ? 'inline-flex' : 'none';
    delBtn.disabled = count === 0;

    document.querySelectorAll('.song-item[data-song-id]').forEach(function (row) {
      var sid = row.getAttribute('data-song-id');
      var chk = row.querySelector('.song-checkbox');
      if (chk) {
        var on = state.selectedSongs.has(sid);
        chk.classList.toggle('checked', on);
        chk.textContent = on ? '✓' : '';
      }
    });
  }

  function enterSelectMode(initialSongId) {
    state.selectMode = true;
    state.selectedSongs.clear();
    if (initialSongId) state.selectedSongs.add(String(initialSongId));
    haptic('medium');
    updateSelectModeUI();
  }

  function exitSelectMode() {
    state.selectMode = false;
    state.selectedSongs.clear();
    updateSelectModeUI();
  }

  function bindRowReorder(row, handleEl, listRef, onDone) {
    if (!handleEl) return;
    handleEl.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      e.preventDefault();
      var container = row.parentNode;
      if (!container) return;
      row.classList.add('dragging-row');
      haptic('light');
      var rows = Array.prototype.slice.call(container.children);
      var fromIdx = rows.indexOf(row);
      var curIdx = fromIdx;

      function onMove(mv) {
        var clientY = mv.clientY;
        var children = Array.prototype.slice.call(container.children);
        for (var i = 0; i < children.length; i++) {
          var child = children[i];
          if (child === row) continue;
          var r = child.getBoundingClientRect();
          if (clientY >= r.top && clientY <= r.bottom) {
            var targetIdx = i;
            if (targetIdx !== curIdx) {
              if (targetIdx < curIdx) container.insertBefore(row, child);
              else container.insertBefore(row, child.nextSibling);
              var moved = listRef.splice(curIdx, 1)[0];
              listRef.splice(targetIdx, 0, moved);
              curIdx = targetIdx;
              haptic('light');
            }
            break;
          }
        }
      }
      function onUp() {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        row.classList.remove('dragging-row');
        if (onDone) onDone();
      }
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    });
  }

  function createSongElement(song, opts) {
    opts = opts || {};
    var row = document.createElement('div');
    row.className = 'song-item';
    row.setAttribute('data-song-id', String(song.id));
    if (state.currentSong && String(state.currentSong.id) === String(song.id)) {
      row.classList.add('playing');
    }

    if (opts.reorderable && opts.listRef) {
      var grip = document.createElement('div');
      grip.className = 'drag-handle';
      grip.innerHTML = ICON_GRIP;
      row.appendChild(grip);
      bindRowReorder(row, grip, opts.listRef, opts.onReorderDone);
    } else if (typeof opts.index === 'number') {
      var idxEl = document.createElement('div');
      idxEl.className = 'track-index';
      idxEl.textContent = String(opts.index + 1);
      row.appendChild(idxEl);
    }

    var chk = document.createElement('div');
    chk.className = 'song-checkbox';
    if (state.selectedSongs.has(String(song.id))) {
      chk.classList.add('checked');
      chk.textContent = '✓';
    }
    row.appendChild(chk);

    var cover = document.createElement('div');
    cover.className = opts.compact ? 'song-cover compact' : 'song-cover';
    var img = document.createElement('img');
    img.alt = song.title || 'Cover';
    img.loading = 'lazy';
    applyCoverImg(img, song);
    cover.appendChild(img);
    var wave = document.createElement('div');
    wave.className = 'song-cover-wave';
    wave.innerHTML = '<div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div>';
    cover.appendChild(wave);
    row.appendChild(cover);

    var meta = document.createElement('div');
    meta.className = 'song-meta';
    var titleEl = document.createElement('div');
    titleEl.className = 'song-title';
    titleEl.textContent = song.title || 'Unknown';
    var artistEl = document.createElement('div');
    artistEl.className = 'song-artist';
    artistEl.textContent = song.artist || 'Unknown';
    meta.appendChild(titleEl);
    meta.appendChild(artistEl);
    row.appendChild(meta);

    var actions = document.createElement('div');
    actions.className = 'song-actions';

    var favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'song-fav-btn' + (isSongFav(song.id) ? ' liked' : '');
    favBtn.setAttribute('data-song-id', String(song.id));
    favBtn.setAttribute('aria-label', 'Favorite');
    favBtn.innerHTML = isSongFav(song.id) ? ICON_HEART_FILL : ICON_HEART_EMPTY;
    favBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFavorite(song);
    });
    actions.appendChild(favBtn);

    var dotsBtn = document.createElement('button');
    dotsBtn.type = 'button';
    dotsBtn.className = 'song-dots-btn';
    dotsBtn.setAttribute('aria-label', 'Options');
    dotsBtn.textContent = '⋮';
    dotsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openSongActionsSheet(song, opts);
    });
    actions.appendChild(dotsBtn);
    row.appendChild(actions);

    var lpTimer = null;
    var lpTriggered = false;
    row.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, .drag-handle')) return;
      lpTriggered = false;
      lpTimer = setTimeout(function () {
        lpTriggered = true;
        if (!state.selectMode) enterSelectMode(song.id);
      }, 480);
    });
    function cancelLp() {
      if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
    }
    row.addEventListener('pointerup', cancelLp);
    row.addEventListener('pointercancel', cancelLp);
    row.addEventListener('pointermove', cancelLp);

    row.addEventListener('click', function () {
      if (lpTriggered) return;
      if (state.selectMode) {
        var sid = String(song.id);
        if (state.selectedSongs.has(sid)) state.selectedSongs.delete(sid);
        else state.selectedSongs.add(sid);
        haptic('light');
        updateSelectModeUI();
        return;
      }
      if (opts.onPlay) {
        opts.onPlay(song);
      } else if (opts.sectionName) {
        var srcList = getSectionListByName(opts.sectionName);
        lockSectionAndPlay(srcList, song, opts.sectionName);
      } else {
        lockSectionAndPlay(state.songs, song, 'library');
      }
    });

    return row;
  }

  function getSectionListByName(name) {
    if (name === 'favorites') return state.favorites;
    if (name === 'mysongs') return state.mySongs;
    if (name === 'queue') return state.queue;
    if (name === 'playlist') {
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      return pl ? pl.songs : [];
    }
    return state.songs;
  }

  function renderSongList(songs, clear) {
    var listEl = document.getElementById('songList');
    if (clear) listEl.innerHTML = '';
    var frag = document.createDocumentFragment();
    songs.forEach(function (song) {
      frag.appendChild(createSongElement(song, { sectionName: 'library' }));
    });
    listEl.appendChild(frag);
  }

  document.getElementById('msCancel').addEventListener('click', exitSelectMode);
  document.getElementById('msSelectAll').addEventListener('click', function () {
    var list = getSectionListByName(
      state.openPlaylistId ? 'playlist'
        : state.activeTab === 'tabFavorites' ? 'favorites'
        : state.activeTab === 'tabMySongs' ? 'mysongs'
        : 'library'
    );
    var allSelected = list.length > 0 && list.every(function (s) { return state.selectedSongs.has(String(s.id)); });
    if (allSelected) state.selectedSongs.clear();
    else list.forEach(function (s) { state.selectedSongs.add(String(s.id)); });
    updateSelectModeUI();
  });

  document.getElementById('msAddToQueue').addEventListener('click', function () {
    var pool = state.songs.concat(state.favorites, state.mySongs, state.queue);
    var map = {};
    pool.forEach(function (s) { map[String(s.id)] = s; });
    state.selectedSongs.forEach(function (sid) {
      var s = map[sid];
      if (s && !state.queue.some(function (q) { return String(q.id) === sid; })) {
        state.queue.push(s);
      }
    });
    saveQueue();
    renderQueueSheet();
    showToast(t('addedQueue'), '➕');
    exitSelectMode();
  });

  document.getElementById('msRemoveSelected').addEventListener('click', function () {
    if (!state.openPlaylistId) return;
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl) return;
    var prevSongs = pl.songs.slice();
    pl.songs = pl.songs.filter(function (s) { return !state.selectedSongs.has(String(s.id)); });
    savePlaylists();
    exitSelectMode();
    renderPlaylistDetail();
    renderPlaylistsTab();
    showToast(t('removedFromPl'), '🗑️', function () {
      pl.songs = prevSongs;
      savePlaylists();
      renderPlaylistDetail();
      renderPlaylistsTab();
    });
  });

  document.getElementById('msDeleteSelected').addEventListener('click', function () {
    var ids = Array.from(state.selectedSongs).map(function (x) { return Number(x); }).filter(Boolean);
    if (ids.length === 0) return;
    showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), async function () {
      try {
        var res = await fetch('/api/app/songs/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ids: ids,
            userId: currentUserId,
            initData: (TG && TG.initData) || ''
          })
        });
        var data = await res.json();
        if (data && data.ok) {
          var idSet = new Set(ids.map(String));
          state.songs = state.songs.filter(function (s) { return !idSet.has(String(s.id)); });
          state.mySongs = state.mySongs.filter(function (s) { return !idSet.has(String(s.id)); });
          state.favorites = state.favorites.filter(function (s) { return !idSet.has(String(s.id)); });
          state.queue = state.queue.filter(function (s) { return !idSet.has(String(s.id)); });
          saveFavorites();
          saveQueue();
          renderSongList(state.songs, true);
          renderMySongsTab();
          renderFavoritesTab();
          renderQueueSheet();
          refreshGenreChips();
          showToast(t('songDeleted'), '🗑️');
        } else {
          showToast((data && data.error) || t('sendTgErr'), '⚠️');
        }
      } catch (e) {
        showToast(t('connErr'), '⚠️');
      } finally {
        exitSelectMode();
      }
    });
  });

  /* Audio Engine & Visual Loop */
  var audio = document.getElementById('audioEngine');
  var audioCtx = null;
  var analyser = null;
  var freqData = null;
  var vinylAngle = 0;
  var lastFrameTs = performance.now();

  var ambientCanvas = document.getElementById('coverAmbientCanvas');
  var ambientCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
  var ambientParticles = [];
  for (var pi = 0; pi < 28; pi++) {
    ambientParticles.push({
      x: Math.random(),
      y: Math.random(),
      r: 3 + Math.random() * 11,
      vx: (Math.random() - 0.5) * 0.045,
      vy: -0.015 - Math.random() * 0.04,
      alpha: 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      colorIdx: pi % 3
    });
  }

  function ensureAudioAnalyser() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (e) {}
      }
      return;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      audioCtx = new Ctx();
      var srcNode = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      srcNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch (e) {
      analyser = null;
    }
  }

  function getAudioStreamUrl(fileId) {
    return '/audio/' + encodeURIComponent(fileId) + (state.hqAudio ? '?hq=1' : '');
  }

  function highlightPlayingRows() {
    var curId = state.currentSong ? String(state.currentSong.id) : '';
    document.querySelectorAll('.song-item[data-song-id]').forEach(function (el) {
      el.classList.toggle('playing', curId !== '' && el.getAttribute('data-song-id') === curId);
    });
  }

  function updateMediaSession(song) {
    if (!('mediaSession' in navigator) || !song) return;
    try {
      var art = getSongCoverUrl(song);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title || 'Unknown',
        artist: song.artist || 'Grove Music',
        album: song.album || 'Grove Music',
        artwork: art && art.indexOf('data:') !== 0 ? [{ src: art, sizes: '512x512', type: 'image/jpeg' }] : []
      });
      navigator.mediaSession.setActionHandler('play', function () { if (!state.isPlaying) togglePlayPause(); });
      navigator.mediaSession.setActionHandler('pause', function () { if (state.isPlaying) togglePlayPause(); });
      navigator.mediaSession.setActionHandler('previoustrack', playPrevSong);
      navigator.mediaSession.setActionHandler('nexttrack', playNextSong);
    } catch (e) {}
  }

  function playSong(song, opts) {
    if (!song || !song.file_id) return;
    opts = opts || {};
    state.currentSong = song;
    if (!opts.preserveQueue) {
      var existsIdx = state.queue.findIndex(function (q) { return String(q.id) === String(song.id); });
      if (existsIdx === -1) {
        if (state.songs.length > 0 && state.songs.some(function (s) { return String(s.id) === String(song.id); })) {
          state.queue = state.songs.slice();
        } else {
          state.queue.unshift(song);
        }
        saveQueue();
        existsIdx = state.queue.findIndex(function (q) { return String(q.id) === String(song.id); });
      }
      state.queueIndex = existsIdx;
    } else {
      state.queueIndex = state.queue.findIndex(function (q) { return String(q.id) === String(song.id); });
    }

    ensureAudioAnalyser();
    audio.src = getAudioStreamUrl(song.file_id);
    audio.load();
    var playPromise = audio.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function () {});
    }
    state.isPlaying = true;
    state.lyrics = [];
    state.lyricsRawPlain = '';
    state.lyricsActiveIndex = -1;
    state.lyricsLoadedForSongId = null;

    updatePlayerUI();
    highlightPlayingRows();
    updateMediaSession(song);
    if (document.getElementById('lyricsView').classList.contains('open')) {
      loadLyricsForSong(song);
    }
    if (typeof updateGameHeader === 'function') updateGameHeader();
  }

  function togglePlayPause() {
    if (!state.currentSong) {
      if (state.songs.length > 0) lockSectionAndPlay(state.songs, state.songs[0], 'library');
      else showToast(t('selectSongFirst'), '🎵');
      return;
    }
    haptic('light');
    ensureAudioAnalyser();
    if (audio.paused) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
      state.isPlaying = true;
    } else {
      audio.pause();
      state.isPlaying = false;
    }
    var ctrlPlayBtn = document.getElementById('ctrlPlay');
    ctrlPlayBtn.classList.remove('toggled');
    void ctrlPlayBtn.offsetWidth;
    ctrlPlayBtn.classList.add('toggled');
    updatePlayButtonsUI();
  }

  function playNextSong() {
    if (!state.queue || state.queue.length === 0) return;
    haptic('light');
    var curId = state.currentSong ? String(state.currentSong.id) : '';
    if (state.shuffle) {
      var deckMatchesQueue = state.shuffleDeck.length === state.queue.length &&
        state.shuffleDeck.every(function (d) {
          return state.queue.some(function (q) { return String(q.id) === String(d.id); });
        });
      if (!deckMatchesQueue || state.shuffleDeck.length === 0) {
        rebuildShuffleDeck(state.queue, curId);
      }
      state.shuffleCursor++;
      if (state.shuffleCursor >= state.shuffleDeck.length) {
        state.shuffleDeck = fisherYatesShuffle(state.queue, curId);
        state.shuffleCursor = 0;
      }
      var nextShuffled = state.shuffleDeck[state.shuffleCursor];
      if (nextShuffled) {
        playSong(nextShuffled, { preserveQueue: true });
        return;
      }
    }
    var idx = state.queue.findIndex(function (q) { return String(q.id) === curId; });
    var nextIdx = idx + 1;
    if (nextIdx >= state.queue.length) nextIdx = 0;
    playSong(state.queue[nextIdx], { preserveQueue: true });
  }

  function playPrevSong() {
    if (audio.currentTime > 3.5) {
      audio.currentTime = 0;
      return;
    }
    if (!state.queue || state.queue.length === 0) return;
    haptic('light');
    var curId = state.currentSong ? String(state.currentSong.id) : '';
    if (state.shuffle && state.shuffleDeck.length > 0) {
      state.shuffleCursor--;
      if (state.shuffleCursor < 0) state.shuffleCursor = state.shuffleDeck.length - 1;
      var prevShuffled = state.shuffleDeck[state.shuffleCursor];
      if (prevShuffled) {
        playSong(prevShuffled, { preserveQueue: true });
        return;
      }
    }
    var idx = state.queue.findIndex(function (q) { return String(q.id) === curId; });
    var prevIdx = idx <= 0 ? (state.queue.length - 1) : (idx - 1);
    playSong(state.queue[prevIdx], { preserveQueue: true });
  }

  function updatePlayButtonsUI() {
    var icon = state.isPlaying ? ICON_PAUSE : ICON_PLAY;
    document.getElementById('miniPlayBtn').innerHTML = icon;
    document.getElementById('ctrlPlay').innerHTML = icon;
    document.getElementById('lyrPlayBtn').innerHTML = icon;
    document.getElementById('miniVinylEl').classList.toggle('spinning', state.isPlaying);
    document.getElementById('vinylTonearm').classList.toggle('engaged', state.isPlaying);
  }

  function updatePlayerUI() {
    var song = state.currentSong;
    if (!song) return;
    document.getElementById('miniPlayer').classList.add('active');
    document.getElementById('miniTitle').textContent = song.title || 'Unknown';
    document.getElementById('miniArtist').textContent = song.artist || 'Unknown';
    document.getElementById('playerTitle').textContent = song.title || 'Unknown';
    document.getElementById('playerArtist').textContent = song.artist || 'Unknown';
    document.getElementById('lyricsTrackTitle').textContent = song.title || 'Unknown';
    document.getElementById('lyricsTrackArtist').textContent = song.artist || 'Unknown';

    applyCoverImg(document.getElementById('miniCover'), song);
    applyCoverImg(document.getElementById('miniVinylImg'), song);
    applyCoverImg(document.getElementById('vinylCenterArt'), song);
    applyCoverImg(document.getElementById('playerCoverImg'), song);
    applyCoverImg(document.getElementById('lyricsThumb'), song);

    extractPaletteFromCover(getSongCoverUrl(song));
    updatePlayButtonsUI();
    syncFavoriteUI();
  }

  audio.addEventListener('play', function () {
    state.isPlaying = true;
    updatePlayButtonsUI();
  });
  audio.addEventListener('pause', function () {
    state.isPlaying = false;
    updatePlayButtonsUI();
  });
  audio.addEventListener('ended', function () {
    if (state.repeat === 'one') {
      audio.currentTime = 0;
      audio.play().catch(function () {});
      return;
    }
    if (state.autoPlay || state.repeat === true) {
      playNextSong();
    } else {
      state.isPlaying = false;
      updatePlayButtonsUI();
    }
  });

  function updateTimeLabels() {
    var cur = audio.currentTime || 0;
    var dur = audio.duration || 0;
    var pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    currentProgressPercent = pct;
    document.getElementById('seekSlider').value = pct.toFixed(2);
    document.getElementById('lyrSeekSlider').value = pct.toFixed(2);
    document.getElementById('currentTimeLabel').textContent = formatTime(cur);
    document.getElementById('lyrCurTime').textContent = formatTime(cur);
    var rightText = state.showRemaining && dur > 0 ? ('-' + formatTime(Math.max(0, dur - cur))) : formatTime(dur);
    document.getElementById('durationLabel').textContent = rightText;
    document.getElementById('lyrRemTime').textContent = rightText;
    renderMiniWave(pct);
    if (document.getElementById('lyricsView').classList.contains('open')) {
      syncActiveLyricLine(cur);
    }
  }
  audio.addEventListener('timeupdate', updateTimeLabels);
  audio.addEventListener('loadedmetadata', updateTimeLabels);

  function seekToPercent(pct) {
    var dur = audio.duration || 0;
    if (dur <= 0) return;
    audio.currentTime = Math.max(0, Math.min(dur, (pct / 100) * dur));
    updateTimeLabels();
  }
  document.getElementById('seekSlider').addEventListener('input', function (e) { seekToPercent(Number(e.target.value)); });
  document.getElementById('lyrSeekSlider').addEventListener('input', function (e) { seekToPercent(Number(e.target.value)); });

  function toggleDurationMode() {
    state.showRemaining = !state.showRemaining;
    haptic('light');
    updateTimeLabels();
  }
  document.getElementById('durationLabel').addEventListener('click', toggleDurationMode);
  document.getElementById('lyrRemTime').addEventListener('click', toggleDurationMode);

  document.getElementById('ctrlPlay').addEventListener('click', togglePlayPause);
  document.getElementById('miniPlayBtn').addEventListener('click', function (e) { e.stopPropagation(); togglePlayPause(); });
  document.getElementById('lyrPlayBtn').addEventListener('click', togglePlayPause);
  document.getElementById('ctrlNext').addEventListener('click', playNextSong);
  document.getElementById('lyrNextBtn').addEventListener('click', playNextSong);
  document.getElementById('ctrlPrev').addEventListener('click', playPrevSong);
  document.getElementById('lyrPrevBtn').addEventListener('click', playPrevSong);

  function updateRepeatIcon() {
    var btn = document.getElementById('ctrlRepeat');
    if (!btn) return;
    btn.classList.toggle('active', state.repeat !== false);
    btn.innerHTML = state.repeat === 'one' ? ICON_REPEAT_ONE : ICON_REPEAT;
  }

  document.getElementById('ctrlShuffle').addEventListener('click', function () {
    state.shuffle = !state.shuffle;
    this.classList.toggle('active', state.shuffle);
    haptic('light');
    if (state.shuffle) rebuildShuffleDeck(state.queue, state.currentSong && state.currentSong.id);
  });
  document.getElementById('ctrlRepeat').addEventListener('click', function () {
    if (state.repeat === false) state.repeat = true;
    else if (state.repeat === true) state.repeat = 'one';
    else state.repeat = false;
    updateRepeatIcon();
    haptic('light');
  });

  document.getElementById('playerFavToggle').addEventListener('click', function () {
    if (state.currentSong) toggleFavorite(state.currentSong);
  });
  document.getElementById('playerSendTgBtn').addEventListener('click', function () {
    if (state.currentSong) sendSongToTelegram(state.currentSong);
  });
  document.getElementById('playerMenuBtn').addEventListener('click', function () {
    if (state.currentSong) openSongActionsSheet(state.currentSong, { sectionName: state.playbackContext });
  });

  async function sendSongToTelegram(song) {
    if (!song || !song.file_id) return;
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr) {
      showToast(t('openFromBotErr'), '⚠️');
      return;
    }
    showToast(t('sendingTg'), '📤');
    try {
      var res = await fetch('/api/app/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUserId,
          chatId: currentUserId,
          fileId: song.file_id,
          initData: initStr
        })
      });
      var data = await res.json();
      if (data && data.ok) showToast(t('sentTg'), '✅');
      else showToast((data && data.error) || t('sendTgErr'), '⚠️');
    } catch (e) {
      showToast(t('connErr'), '⚠️');
    }
  }

  /* Visual Loop: Wavy Seekers + Bass Orb + Vinyl + Frameless Cover Ambient Particles */
  function renderCoverAmbientParticles(bassEnergy, nowTs) {
    if (!ambientCanvas || !ambientCtx) return;
    var rect = ambientCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var targetW = Math.round(rect.width * dpr);
    var targetH = Math.round(rect.height * dpr);
    if (ambientCanvas.width !== targetW || ambientCanvas.height !== targetH) {
      ambientCanvas.width = targetW;
      ambientCanvas.height = targetH;
    }
    ambientCtx.save();
    ambientCtx.scale(dpr, dpr);
    ambientCtx.clearRect(0, 0, rect.width, rect.height);

    var pal = state.paletteColors || [[168, 85, 247], [236, 72, 153], [6, 182, 212]];
    var cMain = pal[0] || [168, 85, 247];
    var cx = rect.width * 0.5;
    var cy = rect.height * 0.52;
    var auraR = Math.min(rect.width, rect.height) * (0.42 + bassEnergy * 0.14);
    var auraGrad = ambientCtx.createRadialGradient(cx, cy, auraR * 0.12, cx, cy, auraR);
    auraGrad.addColorStop(0, 'rgba(' + cMain[0] + ',' + cMain[1] + ',' + cMain[2] + ',' + (0.28 + bassEnergy * 0.2).toFixed(3) + ')');
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ambientCtx.fillStyle = auraGrad;
    ambientCtx.beginPath();
    ambientCtx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ambientCtx.fill();

    var speedMult = state.isPlaying ? (1 + bassEnergy * 1.4) : 0.25;
    for (var i = 0; i < ambientParticles.length; i++) {
      var pt = ambientParticles[i];
      pt.x += pt.vx * 0.016 * speedMult;
      pt.y += pt.vy * 0.016 * speedMult;
      if (pt.y < -0.08) { pt.y = 1.08; pt.x = Math.random(); }
      if (pt.x < -0.05) pt.x = 1.05;
      if (pt.x > 1.05) pt.x = -0.05;
      var col = pal[pt.colorIdx % pal.length] || cMain;
      var twinkle = 0.65 + 0.35 * Math.sin(nowTs * 0.002 + pt.phase);
      var px = pt.x * rect.width;
      var py = pt.y * rect.height;
      var rad = pt.r * (0.9 + bassEnergy * 0.45);
      var grad = ambientCtx.createRadialGradient(px, py, 0, px, py, rad);
      grad.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (pt.alpha * twinkle).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
      ambientCtx.fillStyle = grad;
      ambientCtx.beginPath();
      ambientCtx.arc(px, py, rad, 0, Math.PI * 2);
      ambientCtx.fill();
    }
    ambientCtx.restore();
  }

  function startVisualLoop(nowTs) {
    var dt = Math.min(0.05, Math.max(0.001, (nowTs - lastFrameTs) / 1000));
    lastFrameTs = nowTs;

    var bass = 0;
    if (state.isPlaying) {
      if (analyser && freqData) {
        try {
          analyser.getByteFrequencyData(freqData);
          var sum = 0;
          for (var i = 0; i < 8; i++) sum += freqData[i];
          bass = sum / (8 * 255);
        } catch (e) { bass = 0.35; }
      }
      if (bass < 0.05) {
        bass = 0.25 + 0.16 * Math.abs(Math.sin(nowTs * 0.0045));
      }
      wavePhase += dt * 4.4;
      waveAmpScale += (1 - waveAmpScale) * 0.14;
      vinylAngle = (vinylAngle + dt * 46) % 360;
    } else {
      waveAmpScale += (0.12 - waveAmpScale) * 0.12;
    }
    state.orbPulse += (bass - state.orbPulse) * 0.22;

    if (state.playerOpen) {
      renderPlayerWave(currentProgressPercent, wavePhase, waveAmpScale);
      if (state.playerMode === 'orb') {
        var scaleEl = document.getElementById('bassOrbScale');
        if (scaleEl) scaleEl.style.transform = 'scale(' + (1 + state.orbPulse * 0.18).toFixed(3) + ')';
      } else if (state.playerMode === 'vinyl') {
        var discEl = document.getElementById('vinylDisc');
        if (discEl) discEl.style.transform = 'rotate(' + vinylAngle.toFixed(2) + 'deg)';
      } else if (state.playerMode === 'cover') {
        renderCoverAmbientParticles(state.orbPulse, nowTs);
      }
    }
    if (document.getElementById('lyricsView').classList.contains('open')) {
      renderLyricsWave(currentProgressPercent, wavePhase, waveAmpScale);
    }
    var miniOrbEl = document.getElementById('miniOrbEl');
    if (miniOrbEl && state.playerMode === 'orb') {
      miniOrbEl.style.transform = 'scale(' + (1 + state.orbPulse * 0.16).toFixed(3) + ')';
    }
    requestAnimationFrame(startVisualLoop);
  }
  requestAnimationFrame(startVisualLoop);

  /* Player Open / Close & Swipe Down + Player Mode */
  function applyPlayerMode(mode) {
    if (!['orb', 'vinyl', 'cover'].includes(mode)) mode = 'orb';
    state.playerMode = mode;
    safeStore.set('gm_player_mode', mode);
    document.getElementById('bassOrbWrapper').style.display = mode === 'orb' ? 'flex' : 'none';
    document.getElementById('vinylWrapper').style.display = mode === 'vinyl' ? 'flex' : 'none';
    document.getElementById('coverArtWrapper').style.display = mode === 'cover' ? 'block' : 'none';
    document.getElementById('fullPlayer').classList.toggle('cover-mode-active', mode === 'cover');
    document.querySelectorAll('.mini-mode-layer').forEach(function (layer) {
      layer.classList.toggle('visible', layer.getAttribute('data-mini-mode') === mode);
    });
    updateOptionsLabels();
  }

  function openFullPlayer() {
    if (!state.currentSong) return;
    var fp = document.getElementById('fullPlayer');
    fp.classList.remove('dragging');
    fp.style.transform = '';
    fp.classList.add('open');
    state.playerOpen = true;
    syncBodyScrollLock();
    pushOverlay('fullPlayer', closeFullPlayer);
  }

  function closeFullPlayer() {
    var fp = document.getElementById('fullPlayer');
    fp.classList.remove('dragging');
    fp.style.transform = '';
    fp.classList.remove('open');
    state.playerOpen = false;
    syncBodyScrollLock();
    popOverlay('fullPlayer');
  }

  var lastMiniSwipeAt = 0;
  document.getElementById('miniPlayer').addEventListener('click', function () {
    if (Date.now() - lastMiniSwipeAt < 350) return;
    openFullPlayer();
  });
  document.getElementById('playerCloseBtn').addEventListener('click', closeFullPlayer);

  (function bindFullPlayerSwipe() {
    var fp = document.getElementById('fullPlayer');
    var handleZone = document.getElementById('visualizerArea');
    var topZone = document.getElementById('playerTopBar');
    var sY = 0, sX = 0, dy = 0, dragging = false;
    function start(e) {
      if (e.target.closest('button')) return;
      sY = e.clientY; sX = e.clientX; dy = 0; dragging = true;
      fp.classList.add('dragging');
    }
    function move(e) {
      if (!dragging) return;
      var rawY = e.clientY - sY;
      var rawX = e.clientX - sX;
      if (Math.abs(rawX) > Math.abs(rawY) && rawY < 16) return;
      dy = Math.max(0, rawY);
      fp.style.transform = 'translateY(' + dy + 'px)';
    }
    function end() {
      if (!dragging) return;
      dragging = false;
      fp.classList.remove('dragging');
      if (dy > 110) closeFullPlayer();
      else fp.style.transform = '';
    }
    [handleZone, topZone].forEach(function (z) {
      z.addEventListener('pointerdown', start);
      z.addEventListener('pointermove', move);
      z.addEventListener('pointerup', end);
      z.addEventListener('pointercancel', end);
    });
  })();

  /* Mini Player Horizontal Swipe Next/Prev & Swipe-Up Open */
  (function bindMiniPlayerSwipe() {
    var mp = document.getElementById('miniPlayer');
    var sx = 0, sy = 0, dx = 0, dy = 0, tracking = false;
    mp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      sx = e.clientX; sy = e.clientY; dx = 0; dy = 0; tracking = true;
    });
    mp.addEventListener('pointermove', function (e) {
      if (!tracking) return;
      dx = e.clientX - sx;
      dy = e.clientY - sy;
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
        if (dy < -55) {
          tracking = false;
          mp.style.transform = '';
          lastMiniSwipeAt = Date.now();
          openFullPlayer();
        }
        return;
      }
      if (Math.abs(dx) > 10) mp.style.transform = 'translateX(' + (dx * 0.45) + 'px)';
    });
    function finish() {
      if (!tracking) return;
      tracking = false;
      mp.style.transform = '';
      if (dx < -60) {
        lastMiniSwipeAt = Date.now();
        playNextSong();
      } else if (dx > 60) {
        lastMiniSwipeAt = Date.now();
        playPrevSong();
      } else if (dy < -55) {
        lastMiniSwipeAt = Date.now();
        openFullPlayer();
      }
    }
    mp.addEventListener('pointerup', finish);
    mp.addEventListener('pointercancel', finish);
  })();

  /* Share Song Link Sheet (Change 2) */
  function buildSongDeepLink(song) {
    return 'https://t.me/' + BOT_USERNAME_JS + '?startapp=song_' + encodeURIComponent(String(song.id));
  }

  document.getElementById('playerShareBtn').addEventListener('click', function () {
    if (!state.currentSong) return;
    haptic('light');
    var link = buildSongDeepLink(state.currentSong);
    document.getElementById('shareLinkPreview').textContent = link;
    openSheet('shareSongSheet');
  });
  document.getElementById('shareCloseBtn').addEventListener('click', function () { closeSheet('shareSongSheet'); });

  document.getElementById('shareCopyLinkBtn').addEventListener('click', async function () {
    if (!state.currentSong) return;
    var link = buildSongDeepLink(state.currentSong);
    var copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        copied = true;
      }
    } catch (e) {}
    if (!copied) {
      var ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { copied = document.execCommand('copy'); } catch (err) {}
      ta.remove();
    }
    haptic('light');
    closeSheet('shareSongSheet');
    showToast(t('linkCopied'), '🔗');
  });

  document.getElementById('shareForwardBtn').addEventListener('click', function () {
    if (!state.currentSong) return;
    var link = buildSongDeepLink(state.currentSong);
    var shareText = (state.currentSong.artist || '') + ' - ' + (state.currentSong.title || '');
    var tgShareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(shareText);
    closeSheet('shareSongSheet');
    if (TG && TG.openTelegramLink) {
      try { TG.openTelegramLink(tgShareUrl); return; } catch (e) {}
    }
    window.open(tgShareUrl, '_blank');
  });

  /* Lyrics View + Locked Chrome + Bilingual Subtitle Translation (Change 7) */
  function isRtlText(str) {
    return /[\u0600-\u06FF\u0590-\u05FF]/.test(String(str || ''));
  }

  function parseLrc(raw) {
    var out = [];
    String(raw || '').split(/\r?\n/).forEach(function (line) {
      var matches = [];
      var re = /\[(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?\]/g;
      var m;
      while ((m = re.exec(line)) !== null) {
        var mins = parseInt(m[1], 10);
        var secs = parseInt(m[2], 10);
        var msStr = (m[3] || '0').padEnd(3, '0').slice(0, 3);
        var time = mins * 60 + secs + parseInt(msStr, 10) / 1000;
        matches.push(time);
      }
      var clean = line.replace(/\[[^\]]+\]/g, '').trim();
      if (!clean) return;
      if (matches.length > 0) {
        matches.forEach(function (tVal) { out.push({ time: tVal, text: clean, synced: true }); });
      } else {
        out.push({ time: null, text: clean, synced: false });
      }
    });
    if (out.some(function (x) { return x.time !== null; })) {
      out.sort(function (a, b) { return (a.time || 0) - (b.time || 0); });
    }
    return out;
  }

  function renderLyricsLines(lines) {
    var cont = document.getElementById('lyricsContent');
    cont.innerHTML = '';
    if (!lines || lines.length === 0) {
      state.lastLyricsState = 'notFound';
      cont.innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
      return;
    }
    state.lastLyricsState = 'ready';
    var frag = document.createDocumentFragment();
    lines.forEach(function (ln, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lyrics-line ' + (isRtlText(ln.text) ? 'rtl' : 'ltr');
      btn.setAttribute('data-idx', String(idx));

      var mainSpan = document.createElement('div');
      mainSpan.className = 'lyrics-line-main';
      mainSpan.textContent = ln.text;
      btn.appendChild(mainSpan);

      if (ln.subText) {
        var subSpan = document.createElement('div');
        subSpan.className = 'lyrics-line-sub shown ' + (isRtlText(ln.subText) ? 'rtl' : 'ltr');
        subSpan.textContent = ln.subText;
        btn.appendChild(subSpan);
      }

      btn.addEventListener('click', function () {
        if (ln.time != null && Number.isFinite(ln.time)) {
          haptic('light');
          state.lyricsSeekLockUntil = Date.now() + 900;
          audio.currentTime = Math.max(0, ln.time);
          if (audio.paused) audio.play().catch(function () {});
          syncActiveLyricLine(audio.currentTime, true);
        }
      });
      frag.appendChild(btn);
    });
    cont.appendChild(frag);
    syncActiveLyricLine(audio.currentTime || 0, true);
  }

  function syncActiveLyricLine(curTime, forceScroll) {
    if (!state.lyrics || state.lyrics.length === 0) return;
    if (!state.lyrics[0] || state.lyrics[0].time === null) return;
    var activeIdx = -1;
    for (var i = 0; i < state.lyrics.length; i++) {
      if (state.lyrics[i].time != null && curTime + 0.18 >= state.lyrics[i].time) activeIdx = i;
      else break;
    }
    if (activeIdx === state.lyricsActiveIndex && !forceScroll) return;
    state.lyricsActiveIndex = activeIdx;
    var cont = document.getElementById('lyricsContent');
    var rows = cont.querySelectorAll('.lyrics-line');
    rows.forEach(function (el, idx) {
      el.classList.toggle('active', idx === activeIdx);
    });
    if (activeIdx >= 0 && rows[activeIdx] && (forceScroll || Date.now() > state.lyricsUserScrollUntil)) {
      rows[activeIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  document.getElementById('lyricsContent').addEventListener('scroll', function () {
    if (Date.now() > state.lyricsSeekLockUntil) {
      state.lyricsUserScrollUntil = Date.now() + 2800;
    }
  }, { passive: true });

  async function maybeTranslateActiveLyrics() {
    if (!state.currentSong || !state.lyrics || state.lyrics.length === 0) return;
    if (!state.lyricsTranslate) {
      state.lyrics.forEach(function (ln) { ln.subText = ''; });
      document.querySelectorAll('#lyricsContent .lyrics-line-sub').forEach(function (s) { s.remove(); });
      return;
    }
    var songId = String(state.currentSong.id);
    var cacheKey = songId + '|' + state.lyricsSkipLang + '|' + state.lyricsTargetLang;
    var cached = state.lyricsTransCache[cacheKey];
    if (cached) {
      applyTranslatedSubtitles(cached);
      return;
    }
    try {
      var res = await fetch('/api/app/lyrics/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: state.lyrics.map(function (l) { return l.text; }),
          skipLang: state.lyricsSkipLang,
          targetLang: state.lyricsTargetLang
        })
      });
      if (!res.ok) return;
      var data = await res.json();
      if (!data || !data.ok) return;
      if (data.skipped) {
        state.lyricsTransCache[cacheKey] = [];
        applyTranslatedSubtitles([]);
        return;
      }
      if (Array.isArray(data.translations)) {
        state.lyricsTransCache[cacheKey] = data.translations;
        if (state.currentSong && String(state.currentSong.id) === songId && state.lyricsTranslate) {
          applyTranslatedSubtitles(data.translations);
        }
      }
    } catch (e) {}
  }

  function applyTranslatedSubtitles(translations) {
    var rows = document.querySelectorAll('#lyricsContent .lyrics-line');
    rows.forEach(function (row, idx) {
      var existing = row.querySelector('.lyrics-line-sub');
      var txt = translations && translations[idx] ? String(translations[idx]).trim() : '';
      if (!txt) {
        if (state.lyrics[idx]) state.lyrics[idx].subText = '';
        if (existing) existing.remove();
        return;
      }
      if (state.lyrics[idx]) state.lyrics[idx].subText = txt;
      if (!existing) {
        existing = document.createElement('div');
        row.appendChild(existing);
      }
      existing.className = 'lyrics-line-sub ' + (isRtlText(txt) ? 'rtl' : 'ltr');
      existing.textContent = txt;
      requestAnimationFrame(function () { existing.classList.add('shown'); });
    });
  }

  async function loadLyricsForSong(song) {
    if (!song) return;
    if (state.lyricsLoadedForSongId === String(song.id) && state.lyrics.length > 0) {
      renderLyricsLines(state.lyrics);
      if (state.lyricsTranslate) maybeTranslateActiveLyrics();
      return;
    }
    state.lastLyricsState = 'loading';
    document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('loadingLyrics') + '</div>';
    try {
      var url = '/api/app/lyrics?title=' + encodeURIComponent(song.title || '') + '&artist=' + encodeURIComponent(song.artist || '');
      var res = await fetch(url, { cache: 'no-store' });
      var data = await res.json();
      if (!data || data.notFound || !data.lyrics) {
        state.lyrics = [];
        state.lastLyricsState = 'notFound';
        document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
        return;
      }
      state.lyricsLoadedForSongId = String(song.id);
      state.lyricsRawPlain = data.lyrics;
      state.lyrics = parseLrc(data.lyrics);
      renderLyricsLines(state.lyrics);
      if (state.lyricsTranslate) maybeTranslateActiveLyrics();
    } catch (e) {
      state.lastLyricsState = 'error';
      document.getElementById('lyricsContent').innerHTML = '<div class="lyrics-empty-state">' + t('lyricsError') + '</div>';
    }
  }

  function openLyricsView() {
    if (!state.currentSong) { showToast(t('selectSongFirst'), '🎵'); return; }
    document.getElementById('lyricsView').classList.add('open');
    syncBodyScrollLock();
    pushOverlay('lyricsView', closeLyricsView);
    loadLyricsForSong(state.currentSong);
  }

  function closeLyricsView() {
    document.getElementById('lyricsView').classList.remove('open');
    syncBodyScrollLock();
    popOverlay('lyricsView');
  }

  document.getElementById('openLyricsBtn').addEventListener('click', openLyricsView);
  document.getElementById('miniLyricsBtn').addEventListener('click', function (e) { e.stopPropagation(); openLyricsView(); });
  document.getElementById('lyricsCloseBtn').addEventListener('click', closeLyricsView);

  /* Rhythm Game Canvas2D Engine: 60/120fps fluid drops, beat-synced spawns, pooled hit bursts */
  var LANE_COLORS = ['#ec4899', '#a855f7', '#22d3ee', '#10b981'];
  var LANE_GLOWS = ['rgba(236,72,153,', 'rgba(168,85,247,', 'rgba(34,211,238,', 'rgba(16,185,129,'];
  var PARTICLE_POOL_SIZE = 72;
  var particlePool = [];
  for (var pIdx = 0; pIdx < PARTICLE_POOL_SIZE; pIdx++) {
    particlePool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.4, size: 3, color: '#ffffff' });
  }
  var particleCursor = 0;

  var game = {
    active: false, paused: false, score: 0, notes: [], rings: [],
    laneFlashes: [0, 0, 0, 0], receptorPulse: [0, 0, 0, 0],
    animFrame: null, lastSpawn: 0, baseSpeed: 500, startedAt: 0,
    prevBass: 0.25, width: 390, height: 640, dpr: 1, ctx: null
  };
  var lastGameTime = 0;
  var scorePopTimer = null;

  function resizeGameCanvas() {
    var container = document.getElementById('gameLanesContainer');
    var canvas = document.getElementById('gameCanvas');
    if (!container || !canvas) return;
    var w = Math.max(200, container.clientWidth || window.innerWidth);
    var h = Math.max(280, container.clientHeight || (window.innerHeight - 70));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    game.width = w;
    game.height = h;
    game.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    game.ctx = canvas.getContext('2d');
  }
  window.addEventListener('resize', function () { if (game.active) resizeGameCanvas(); });

  function updateGameHeader(animateScore) {
    var prefixEl = document.getElementById('gameScorePrefix');
    var valEl = document.getElementById('gameScoreValue');
    var barEl = document.getElementById('gameScoreBar');
    var titleEl = document.getElementById('gameTrackTitle');
    var cleanPrefix = String(t('scorePrefix') || 'SCORE').replace(/[:\s]+$/g, '');
    if (prefixEl) prefixEl.textContent = cleanPrefix;
    if (valEl) {
      valEl.textContent = String(Math.round(game.score));
      if (animateScore) {
        valEl.classList.remove('pop');
        void valEl.offsetWidth;
        valEl.classList.add('pop');
        clearTimeout(scorePopTimer);
        scorePopTimer = setTimeout(function () { valEl.classList.remove('pop'); }, 150);
      }
    }
    if (barEl) {
      var milestonePct = game.score > 0 ? ((game.score % 1000) || 1000) / 10 : 0;
      barEl.style.width = Math.min(100, Math.max(4, milestonePct)).toFixed(1) + '%';
    }
    if (titleEl) {
      titleEl.textContent = (state.currentSong && state.currentSong.title) ? state.currentSong.title : t('noTrack');
    }
  }

  function spawnParticleBurst(x, y, color) {
    for (var k = 0; k < 10; k++) {
      var pt = particlePool[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_POOL_SIZE;
      var angle = (Math.PI * 2 * k) / 10 + (Math.random() - 0.5) * 0.45;
      var spd = 95 + Math.random() * 190;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * spd;
      pt.vy = Math.sin(angle) * spd - 35;
      pt.life = 0;
      pt.maxLife = 0.28 + Math.random() * 0.16;
      pt.size = 2.4 + Math.random() * 2.4;
      pt.color = color;
    }
  }

  function startRhythmGame(fromRestart) {
    if (!state.currentSong) { showToast(t('selectSongFirst'), '⚠️'); return; }
    ensureAudioAnalyser();
    document.getElementById('rhythmGameView').classList.add('open');
    document.getElementById('gamePauseModal').classList.remove('open');
    syncBodyScrollLock();
    pushOverlay('rhythmGameView', exitRhythmGame);
    resizeGameCanvas();
    game.active = true;
    game.paused = false;
    game.score = 0;
    game.notes = [];
    game.rings = [];
    game.laneFlashes = [0, 0, 0, 0];
    game.receptorPulse = [0, 0, 0, 0];
    for (var i = 0; i < PARTICLE_POOL_SIZE; i++) particlePool[i].active = false;
    game.lastSpawn = performance.now() - 180;
    game.startedAt = performance.now();
    game.prevBass = 0.25;
    updateGameHeader(false);
    if (fromRestart) audio.currentTime = 0;
    if (audio.paused) audio.play().catch(function () {});
    state.isPlaying = true;
    updatePlayButtonsUI();
    lastGameTime = performance.now();
    cancelAnimationFrame(game.animFrame);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function pauseRhythmGame() {
    if (!game.active) return;
    game.paused = true;
    audio.pause();
    state.isPlaying = false;
    updatePlayButtonsUI();
    document.getElementById('gamePauseModal').classList.add('open');
  }

  function resumeRhythmGame() {
    if (!game.active) return;
    game.paused = false;
    document.getElementById('gamePauseModal').classList.remove('open');
    audio.play().catch(function () {});
    state.isPlaying = true;
    updatePlayButtonsUI();
    lastGameTime = performance.now();
    cancelAnimationFrame(game.animFrame);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function exitRhythmGame() {
    game.active = false;
    game.paused = false;
    cancelAnimationFrame(game.animFrame);
    audio.pause();
    state.isPlaying = false;
    updatePlayButtonsUI();
    document.getElementById('rhythmGameView').classList.remove('open');
    document.getElementById('gamePauseModal').classList.remove('open');
    syncBodyScrollLock();
    popOverlay('rhythmGameView');
  }

  function getGameBassFactor(now) {
    if (analyser && freqData && !audio.paused) {
      try {
        analyser.getByteFrequencyData(freqData);
        var sum = freqData[0] + freqData[1] + freqData[2] + freqData[3];
        if (sum > 0) return Math.min(1, sum / (4 * 255));
      } catch (e) {}
    }
    var beatPos = ((now * 0.0022) % 1);
    var kickEnv = Math.pow(Math.max(0, 1 - beatPos * 2.5), 2.1);
    return Math.min(1, 0.2 + kickEnv * 0.65 + 0.1 * Math.sin(now * 0.0045));
  }

  function canSpawnInLane(lane) {
    for (var i = 0; i < game.notes.length; i++) {
      if (game.notes[i].lane === lane && game.notes[i].y < 96) return false;
    }
    return true;
  }

  function spawnGameNote(allowChord) {
    var candidateLanes = [0, 1, 2, 3].filter(canSpawnInLane);
    if (candidateLanes.length === 0) return;
    var lane = candidateLanes[cryptoRandomInt(candidateLanes.length)];
    game.notes.push({ lane: lane, y: -32 });
    if (allowChord && candidateLanes.length > 1 && cryptoRandomInt(100) < 26) {
      var otherLanes = candidateLanes.filter(function (l) { return l !== lane; });
      var secondLane = otherLanes[cryptoRandomInt(otherLanes.length)];
      game.notes.push({ lane: secondLane, y: -32 });
    }
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function renderGameCanvas(bass) {
    var ctx = game.ctx;
    if (!ctx) return;
    var w = game.width;
    var h = game.height;
    var laneW = w / 4;
    var hitLineY = h * 0.88;

    ctx.save();
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    for (var lane = 0; lane < 4; lane++) {
      var lx = lane * laneW;
      var flash = game.laneFlashes[lane];
      var glowPrefix = LANE_GLOWS[lane];
      if (flash > 0.01) {
        var flashGrad = ctx.createLinearGradient(0, hitLineY * 0.25, 0, h);
        flashGrad.addColorStop(0, glowPrefix + '0)');
        flashGrad.addColorStop(0.75, glowPrefix + (flash * 0.28).toFixed(3) + ')');
        flashGrad.addColorStop(1, glowPrefix + (flash * 0.08).toFixed(3) + ')');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(lx, 0, laneW, h);
      }
      if (lane > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }
    }

    var lineGrad = ctx.createLinearGradient(0, hitLineY, w, hitLineY);
    lineGrad.addColorStop(0, '#ec4899');
    lineGrad.addColorStop(0.35, '#a855f7');
    lineGrad.addColorStop(0.68, '#22d3ee');
    lineGrad.addColorStop(1, '#10b981');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.6 + bass * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, hitLineY);
    ctx.lineTo(w, hitLineY);
    ctx.stroke();

    for (var rl = 0; rl < 4; rl++) {
      var cx = rl * laneW + laneW / 2;
      var padW = Math.max(38, laneW - 22);
      var padH = 22;
      var pulse = game.receptorPulse[rl];
      var s = 1 + pulse * 0.14;
      ctx.save();
      ctx.translate(cx, hitLineY);
      ctx.scale(s, s);
      drawRoundedRectPath(ctx, -padW / 2, -padH / 2, padW, padH, 11);
      ctx.fillStyle = pulse > 0.05 ? (LANE_GLOWS[rl] + (0.25 + pulse * 0.4).toFixed(2) + ')') : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = pulse > 0.05 ? LANE_COLORS[rl] : 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    for (var ni = 0; ni < game.notes.length; ni++) {
      var note = game.notes[ni];
      var lColor = LANE_COLORS[note.lane];
      var lGlow = LANE_GLOWS[note.lane];
      var nxCenter = note.lane * laneW + laneW / 2;
      var noteW = Math.max(40, laneW - 22);
      var noteH = 24;
      var nx = nxCenter - noteW / 2;
      var ny = note.y - noteH / 2;

      var trailH = 72;
      var trailW = noteW * 0.68;
      var trailGrad = ctx.createLinearGradient(0, ny - trailH, 0, ny + 4);
      trailGrad.addColorStop(0, lGlow + '0)');
      trailGrad.addColorStop(1, lGlow + '0.38)');
      ctx.fillStyle = trailGrad;
      ctx.fillRect(nxCenter - trailW / 2, ny - trailH, trailW, trailH + 4);

      drawRoundedRectPath(ctx, nx - 3, ny - 3, noteW + 6, noteH + 6, 14);
      ctx.fillStyle = lGlow + '0.26)';
      ctx.fill();

      var noteGrad = ctx.createLinearGradient(nx, ny, nx + noteW, ny + noteH);
      noteGrad.addColorStop(0, '#ffffff');
      noteGrad.addColorStop(0.28, lColor);
      noteGrad.addColorStop(1, '#7c3aed');
      drawRoundedRectPath(ctx, nx, ny, noteW, noteH, 12);
      ctx.fillStyle = noteGrad;
      ctx.fill();

      drawRoundedRectPath(ctx, nx + 6, ny + noteH - 6.5, noteW - 12, 3, 1.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fill();
    }

    for (var ri = 0; ri < game.rings.length; ri++) {
      var ring = game.rings[ri];
      var rp = ring.life / ring.maxLife;
      var radius = 14 + rp * 44;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = LANE_GLOWS[ring.lane] + ((1 - rp) * 0.85).toFixed(2) + ')';
      ctx.lineWidth = Math.max(1, 3.2 * (1 - rp));
      ctx.stroke();
    }

    for (var pi = 0; pi < PARTICLE_POOL_SIZE; pi++) {
      var pt = particlePool[pi];
      if (!pt.active) continue;
      var alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function gameLoop(now) {
    if (!game.active || game.paused) return;
    var dt = Math.min(0.05, Math.max(0.001, (now - lastGameTime) / 1000));
    lastGameTime = now;
    var elapsedSec = (now - game.startedAt) / 1000;
    var bass = getGameBassFactor(now);
    var bassJump = bass - game.prevBass;
    game.prevBass = bass;

    var dynamicInterval = Math.max(175, 370 - Math.min(115, elapsedSec * 1.8) - bass * 135);
    var dynamicSpeed = game.baseSpeed + Math.min(260, elapsedSec * 3.8) + bass * 170;

    if (now - game.lastSpawn > dynamicInterval || (bassJump > 0.14 && now - game.lastSpawn > 155)) {
      spawnGameNote(bass > 0.6);
      game.lastSpawn = now;
    }

    var hitLineY = game.height * 0.88;
    for (var i = game.notes.length - 1; i >= 0; i--) {
      game.notes[i].y += dynamicSpeed * dt;
      if (game.notes[i].y > hitLineY + 75) {
        game.notes.splice(i, 1);
      }
    }

    for (var l = 0; l < 4; l++) {
      game.laneFlashes[l] = Math.max(0, game.laneFlashes[l] - dt * 5.2);
      game.receptorPulse[l] = Math.max(0, game.receptorPulse[l] - dt * 6.5);
    }
    for (var r = game.rings.length - 1; r >= 0; r--) {
      game.rings[r].life += dt;
      if (game.rings[r].life >= game.rings[r].maxLife) game.rings.splice(r, 1);
    }
    for (var p = 0; p < PARTICLE_POOL_SIZE; p++) {
      var pt = particlePool[p];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
      }
    }

    renderGameCanvas(bass);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function handleLaneTap(laneIndex) {
    if (!game.active || game.paused || laneIndex < 0 || laneIndex > 3) return;
    game.laneFlashes[laneIndex] = 1.0;
    game.receptorPulse[laneIndex] = 1.0;
    var hitLineY = game.height * 0.88;
    var hitIdx = -1, minDist = 9999;
    for (var i = 0; i < game.notes.length; i++) {
      var n = game.notes[i];
      if (n.lane === laneIndex) {
        var dist = Math.abs(n.y - hitLineY);
        if (dist < minDist) { minDist = dist; hitIdx = i; }
      }
    }
    if (hitIdx !== -1 && minDist < 84) {
      game.score += minDist < 34 ? 100 : 50;
      haptic('light');
      game.notes.splice(hitIdx, 1);
      var laneW = game.width / 4;
      var cx = laneIndex * laneW + laneW / 2;
      game.rings.push({ x: cx, y: hitLineY, lane: laneIndex, life: 0, maxLife: 0.34 });
      spawnParticleBurst(cx, hitLineY, LANE_COLORS[laneIndex]);
      updateGameHeader(true);
    }
  }

  document.getElementById('gameLanesContainer').addEventListener('pointerdown', function (e) {
    if (!game.active || game.paused) return;
    e.preventDefault();
    var rect = this.getBoundingClientRect();
    var relX = e.clientX - rect.left;
    var lane = Math.min(3, Math.max(0, Math.floor((relX / Math.max(1, rect.width)) * 4)));
    handleLaneTap(lane);
  });
  document.addEventListener('keydown', function (e) {
    if (!game.active || game.paused) return;
    var map = { '1': 0, d: 0, D: 0, '2': 1, f: 1, F: 1, '3': 2, j: 2, J: 2, '4': 3, k: 3, K: 3 };
    if (Object.prototype.hasOwnProperty.call(map, e.key)) handleLaneTap(map[e.key]);
  });

  document.getElementById('openGameBtn').addEventListener('click', function () { startRhythmGame(false); });
  document.getElementById('gamePauseBtn').addEventListener('click', pauseRhythmGame);
  document.getElementById('gameResumeBtn').addEventListener('click', resumeRhythmGame);
  document.getElementById('gameRestartBtn').addEventListener('click', function () { startRhythmGame(true); });
  document.getElementById('gameExitBtn').addEventListener('click', exitRhythmGame);

  /* Favorites Tab */
  function renderFavoritesTab() {
    var listEl = document.getElementById('favSongList');
    listEl.innerHTML = '';
    var filtered = state.favorites.filter(function (s) { return songMatchesQuery(s, state.query); });
    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;padding:42px 16px;color:var(--text-dim);font-size:14px;">' + t('noFavs') + '</div>';
      favScrubber.update(0, 0);
      return;
    }
    var frag = document.createDocumentFragment();
    filtered.forEach(function (song) {
      frag.appendChild(createSongElement(song, {
        sectionName: 'favorites',
        reorderable: true,
        listRef: state.favorites,
        onReorderDone: saveFavorites
      }));
    });
    listEl.appendChild(frag);
    favScrubber.update(0, filtered.length);
  }
  document.getElementById('favShuffleBtn').addEventListener('click', function () {
    if (state.favorites.length === 0) { showToast(t('noFavs'), '⚠️'); return; }
    haptic('light');
    lockSectionAndPlay(state.favorites, null, 'favorites', true);
    showToast(t('shuffle'), '🔀');
  });

  /* Playlists Tab + Detail View */
  function updatePlaylistSelectUI() {
    document.body.classList.toggle('pl-select-mode', state.plSelectMode);
    var count = state.selectedPlaylists.size;
    document.getElementById('plMsCount').textContent = t('selectedCount', { n: count });
    document.getElementById('plMsRename').disabled = count !== 1;
    document.getElementById('plMsDelete').disabled = count === 0;
    var firstIdx = state.playlists.findIndex(function (p) { return state.selectedPlaylists.has(String(p.id)); });
    var lastIdx = -1;
    for (var i = state.playlists.length - 1; i >= 0; i--) {
      if (state.selectedPlaylists.has(String(state.playlists[i].id))) { lastIdx = i; break; }
    }
    document.getElementById('plMsMovePrev').disabled = count === 0 || firstIdx <= 0;
    document.getElementById('plMsMoveNext').disabled = count === 0 || lastIdx === -1 || lastIdx >= state.playlists.length - 1;
    document.querySelectorAll('.pl-grid-card[data-pl-id]').forEach(function (card) {
      var pid = card.getAttribute('data-pl-id');
      var sel = state.selectedPlaylists.has(pid);
      card.classList.toggle('pl-selected', sel);
      var chk = card.querySelector('.pl-card-check');
      if (chk) { chk.classList.toggle('checked', sel); chk.textContent = sel ? '✓' : ''; }
    });
  }

  function exitPlaylistSelectMode() {
    state.plSelectMode = false;
    state.selectedPlaylists.clear();
    updatePlaylistSelectUI();
  }

  function moveSelectedPlaylists(dir) {
    if (state.selectedPlaylists.size === 0) return;
    if (dir < 0) {
      for (var i = 1; i < state.playlists.length; i++) {
        if (state.selectedPlaylists.has(String(state.playlists[i].id)) && !state.selectedPlaylists.has(String(state.playlists[i - 1].id))) {
          var tmp = state.playlists[i - 1];
          state.playlists[i - 1] = state.playlists[i];
          state.playlists[i] = tmp;
        }
      }
    } else {
      for (var j = state.playlists.length - 2; j >= 0; j--) {
        if (state.selectedPlaylists.has(String(state.playlists[j].id)) && !state.selectedPlaylists.has(String(state.playlists[j + 1].id))) {
          var tmp2 = state.playlists[j + 1];
          state.playlists[j + 1] = state.playlists[j];
          state.playlists[j] = tmp2;
        }
      }
    }
    savePlaylists();
    renderPlaylistsTab();
    updatePlaylistSelectUI();
  }

  function renderPlaylistsTab() {
    var grid = document.getElementById('playlistsContainer');
    grid.innerHTML = '';
    if (state.playlists.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noPlaylists') + '</div>';
      return;
    }
    var q = state.query.trim().toLowerCase();
    var filtered = q
      ? state.playlists.filter(function (pl) {
          if (String(pl.name || '').toLowerCase().indexOf(q) !== -1) return true;
          return Array.isArray(pl.songs) && pl.songs.some(function (s) { return songMatchesQuery(s, q); });
        })
      : state.playlists;
    if (filtered.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      return;
    }
    var frag = document.createDocumentFragment();
    filtered.forEach(function (pl) {
      var card = document.createElement('div');
      card.className = 'pl-grid-card';
      card.setAttribute('data-pl-id', pl.id);

      var chk = document.createElement('div');
      chk.className = 'pl-card-check';
      card.appendChild(chk);

      var art = document.createElement('div');
      art.className = 'pl-card-art';
      art.style.background = getPlaylistGradient(pl.name);
      art.textContent = (pl.name || '♪').charAt(0).toUpperCase();
      card.appendChild(art);

      var info = document.createElement('div');
      var nameEl = document.createElement('div');
      nameEl.className = 'pl-card-name';
      nameEl.textContent = pl.name;
      var cntEl = document.createElement('div');
      cntEl.className = 'pl-card-count';
      cntEl.textContent = formatSongsCount((pl.songs || []).length);
      info.appendChild(nameEl);
      info.appendChild(cntEl);
      card.appendChild(info);

      var lpTimer = null, lpHit = false;
      card.addEventListener('pointerdown', function () {
        lpHit = false;
        lpTimer = setTimeout(function () {
          lpHit = true;
          state.plSelectMode = true;
          state.selectedPlaylists.clear();
          state.selectedPlaylists.add(String(pl.id));
          haptic('medium');
          updatePlaylistSelectUI();
        }, 480);
      });
      function clearLp() { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }
      card.addEventListener('pointerup', clearLp);
      card.addEventListener('pointercancel', clearLp);
      card.addEventListener('pointermove', clearLp);

      card.addEventListener('click', function () {
        if (lpHit) return;
        if (state.plSelectMode) {
          var pid = String(pl.id);
          if (state.selectedPlaylists.has(pid)) state.selectedPlaylists.delete(pid);
          else state.selectedPlaylists.add(pid);
          if (state.selectedPlaylists.size === 0) exitPlaylistSelectMode();
          else updatePlaylistSelectUI();
          return;
        }
        openPlaylistDetail(pl.id);
      });
      frag.appendChild(card);
    });
    grid.appendChild(frag);
    updatePlaylistSelectUI();
  }

  var plNewInput = document.getElementById('plNewInput');
  var plCreateBtn = document.getElementById('plCreateBtn');
  plNewInput.addEventListener('input', function () {
    plCreateBtn.classList.toggle('active', plNewInput.value.trim().length > 0);
  });
  plCreateBtn.addEventListener('click', function () {
    var name = plNewInput.value.trim();
    if (!name) return;
    state.playlists.push({ id: 'pl_' + Date.now(), name: name, songs: [] });
    savePlaylists();
    plNewInput.value = '';
    plCreateBtn.classList.remove('active');
    renderPlaylistsTab();
    showToast(t('plCreated'), '✅');
  });

  document.getElementById('plMsCancel').addEventListener('click', exitPlaylistSelectMode);
  document.getElementById('plMsMovePrev').addEventListener('click', function () { moveSelectedPlaylists(-1); });
  document.getElementById('plMsMoveNext').addEventListener('click', function () { moveSelectedPlaylists(1); });
  document.getElementById('plMsRename').addEventListener('click', function () {
    if (state.selectedPlaylists.size !== 1) return;
    var pid = Array.from(state.selectedPlaylists)[0];
    var pl = state.playlists.find(function (p) { return String(p.id) === String(pid); });
    if (!pl) return;
    showPromptSheet(t('plNamePrompt'), pl.name, function (newName) {
      pl.name = newName;
      savePlaylists();
      exitPlaylistSelectMode();
      renderPlaylistsTab();
      if (state.openPlaylistId === pl.id) renderPlaylistDetail();
      showToast(t('plRenamed'), '✏️');
    });
  });
  document.getElementById('plMsDelete').addEventListener('click', function () {
    if (state.selectedPlaylists.size === 0) return;
    var selIds = new Set(Array.from(state.selectedPlaylists));
    var removedPairs = [];
    state.playlists.forEach(function (pl, idx) {
      if (selIds.has(String(pl.id))) removedPairs.push({ idx: idx, pl: pl });
    });
    showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), function () {
      state.playlists = state.playlists.filter(function (p) { return !selIds.has(String(p.id)); });
      savePlaylists();
      exitPlaylistSelectMode();
      renderPlaylistsTab();
      showToast(t('plDeleted'), '🗑️', function () {
        removedPairs.forEach(function (entry) {
          state.playlists.splice(Math.min(entry.idx, state.playlists.length), 0, entry.pl);
        });
        savePlaylists();
        renderPlaylistsTab();
      });
    });
  });

  function openPlaylistDetail(plId) {
    state.openPlaylistId = plId;
    document.body.classList.add('pl-detail-open');
    var view = document.getElementById('playlistDetailView');
    view.classList.add('open');
    view.setAttribute('aria-hidden', 'false');
    renderPlaylistDetail();
    pushOverlay('playlistDetailView', closePlaylistDetail);
  }

  function closePlaylistDetail() {
    state.openPlaylistId = null;
    document.body.classList.remove('pl-detail-open');
    var view = document.getElementById('playlistDetailView');
    view.classList.remove('open');
    view.setAttribute('aria-hidden', 'true');
    exitSelectMode();
    plDetailScrubber.update(0, 0);
    popOverlay('playlistDetailView');
  }

  function renderPlaylistDetail() {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl) { closePlaylistDetail(); return; }
    document.getElementById('plDetailHeaderTitle').textContent = pl.name;
    document.getElementById('plDetailName').textContent = pl.name;
    document.getElementById('plDetailCount').textContent = formatSongsCount((pl.songs || []).length);
    var cov = document.getElementById('plDetailCover');
    cov.style.background = getPlaylistGradient(pl.name);
    cov.textContent = (pl.name || '♪').charAt(0).toUpperCase();

    var cont = document.getElementById('plDetailTracks');
    cont.innerHTML = '';
    if (!pl.songs || pl.songs.length === 0) {
      cont.innerHTML =
        '<div style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;display:flex;flex-direction:column;align-items:center;gap:12px;">' +
          '<div>' + t('emptyPlaylist') + '</div>' +
          '<button type="button" id="plEmptyAddBtn" class="pl-action-btn primary">' + t('addFromLibrary') + '</button>' +
        '</div>';
      var btnAdd = document.getElementById('plEmptyAddBtn');
      if (btnAdd) btnAdd.addEventListener('click', function () {
        closePlaylistDetail();
        switchTab('tabLibrary');
      });
      plDetailScrubber.update(0, 0);
      return;
    }
    var hasQ = Boolean(state.query.trim());
    var visibleSongs = hasQ
      ? pl.songs.filter(function (s) { return songMatchesQuery(s, state.query); })
      : pl.songs;
    if (visibleSongs.length === 0) {
      cont.innerHTML = '<div style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      plDetailScrubber.update(0, 0);
      return;
    }
    var frag = document.createDocumentFragment();
    visibleSongs.forEach(function (song, i) {
      frag.appendChild(createSongElement(song, {
        index: i,
        compact: true,
        sectionName: 'playlist',
        playlistId: pl.id,
        reorderable: !hasQ,
        listRef: pl.songs,
        onReorderDone: savePlaylists
      }));
    });
    cont.appendChild(frag);
    plDetailScrubber.update(0, visibleSongs.length);
  }

  document.getElementById('plDetailBackBtn').addEventListener('click', closePlaylistDetail);
  document.getElementById('plDetailPlayBtn').addEventListener('click', function () {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl || !pl.songs.length) { showToast(t('plEmptyWarn'), '⚠️'); return; }
    lockSectionAndPlay(pl.songs, pl.songs[0], 'playlist', false);
  });
  document.getElementById('plDetailShuffleBtn').addEventListener('click', function () {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl || !pl.songs.length) { showToast(t('plEmptyWarn'), '⚠️'); return; }
    lockSectionAndPlay(pl.songs, null, 'playlist', true);
    showToast(t('shuffle'), '🔀');
  });
  document.getElementById('plDetailSettingsBtn').addEventListener('click', function () { openSheet('plSettingsSheet'); });
  document.getElementById('plSettingsCloseBtn').addEventListener('click', function () { closeSheet('plSettingsSheet'); });
  document.getElementById('plMenuRename').addEventListener('click', function () {
    closeSheet('plSettingsSheet');
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl) return;
    showPromptSheet(t('plNamePrompt'), pl.name, function (newName) {
      pl.name = newName;
      savePlaylists();
      renderPlaylistDetail();
      renderPlaylistsTab();
      showToast(t('plRenamed'), '✏️');
    });
  });
  document.getElementById('plMenuDelete').addEventListener('click', function () {
    closeSheet('plSettingsSheet');
    var targetId = state.openPlaylistId;
    var idx = state.playlists.findIndex(function (p) { return p.id === targetId; });
    if (idx === -1) return;
    var removedPl = state.playlists[idx];
    showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), function () {
      state.playlists.splice(idx, 1);
      savePlaylists();
      closePlaylistDetail();
      renderPlaylistsTab();
      showToast(t('plDeleted'), '🗑️', function () {
        state.playlists.splice(Math.min(idx, state.playlists.length), 0, removedPl);
        savePlaylists();
        renderPlaylistsTab();
      });
    });
  });

  /* Queue Modal Sheet (Change 3) */
  function renderQueueSheet() {
    var listEl = document.getElementById('queueList');
    if (!listEl) return;
    listEl.innerHTML = '';
    var qNeedle = String(state.queueSearch || state.query || '').trim().toLowerCase();
    var items = state.queue.filter(function (s) { return songMatchesQuery(s, qNeedle); });
    if (items.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t(state.queue.length === 0 ? 'emptyQueue' : 'noSongs') + '</div>';
      queueScrubber.update(0, 0);
      return;
    }
    var frag = document.createDocumentFragment();
    items.forEach(function (song, idx) {
      frag.appendChild(createSongElement(song, {
        index: idx,
        compact: true,
        inQueue: true,
        sectionName: 'queue',
        reorderable: !qNeedle,
        listRef: state.queue,
        onReorderDone: saveQueue
      }));
    });
    listEl.appendChild(frag);
    queueScrubber.update(0, items.length);
  }

  document.getElementById('miniQueueBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    haptic('light');
    renderQueueSheet();
    openSheet('queueSheet');
  });
  document.getElementById('queueCloseBtn').addEventListener('click', function () { closeSheet('queueSheet'); });
  document.getElementById('queueSearchInput').addEventListener('input', function (e) {
    state.queueSearch = e.target.value;
    renderQueueSheet();
  });
  document.getElementById('queueShuffleBtn').addEventListener('click', function () {
    if (state.queue.length === 0) { showToast(t('emptyQueue'), '⚠️'); return; }
    lockSectionAndPlay(state.queue, null, 'queue', true);
    showToast(t('shuffle'), '🔀');
  });
  document.getElementById('clearQueueBtn').addEventListener('click', function () {
    if (state.queue.length === 0) return;
    showConfirmDialog(t('clearQueue'), t('clearQueueDesc'), function () {
      state.queue = [];
      state.shuffleDeck = [];
      saveQueue();
      renderQueueSheet();
      showToast(t('queueCleared'), '🧹');
    });
  });

  /* My Songs Tab (Change 3) */
  function renderMySongsTab() {
    var emptyEl = document.getElementById('mySongsEmptyState');
    var activeEl = document.getElementById('mySongsActiveState');
    var listEl = document.getElementById('mySongsList');
    if (!emptyEl || !activeEl || !listEl) return;
    updateQuotaBadges();
    var filtered = state.mySongs.filter(function (s) { return songMatchesQuery(s, state.query); });
    if (state.mySongs.length === 0) {
      emptyEl.style.display = 'flex';
      activeEl.style.display = 'none';
      mySongsScrubber.update(0, 0);
      return;
    }
    emptyEl.style.display = 'none';
    activeEl.style.display = 'block';
    listEl.innerHTML = '';
    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      mySongsScrubber.update(0, 0);
      return;
    }
    var frag = document.createDocumentFragment();
    filtered.forEach(function (song) {
      frag.appendChild(createSongElement(song, { sectionName: 'mysongs' }));
    });
    listEl.appendChild(frag);
    mySongsScrubber.update(0, filtered.length);
  }

  async function fetchMySongs() {
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr) {
      renderMySongsTab();
      return;
    }
    state.mySongsLoading = true;
    try {
      var res = await fetch(
        '/api/app/mysongs?userId=' + encodeURIComponent(currentUserId) + (initStr ? ('&initData=' + encodeURIComponent(initStr)) : ''),
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.ok) {
        state.mySongs = Array.isArray(data.songs) ? data.songs : [];
        if (data.quota) state.quota = data.quota;
        renderMySongsTab();
      }
    } catch (e) {} finally {
      state.mySongsLoading = false;
    }
  }

  async function handleMySongsAddClick() {
    haptic('light');
    if (state.quota && !state.quota.isAdmin && state.quota.used >= state.quota.limit) {
      showToast(t('quotaFullErr'), '⚠️');
      return;
    }
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr) {
      showToast(t('openFromBotErr'), '⚠️');
      return;
    }
    try {
      var res = await fetch('/api/app/mysongs/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUserId,
          initData: initStr,
          lang: currentLang
        })
      });
      var data = await res.json();
      if (res.status === 429 || (data && data.error === 'QUOTA_EXCEEDED')) {
        if (data && data.quota) state.quota = data.quota;
        updateQuotaBadges();
        showToast(t('quotaFullErr'), '⚠️');
        return;
      }
      var targetUrl = (data && data.botUrl) || ('https://t.me/' + BOT_USERNAME_JS + '?start=mysongs');
      if (TG && TG.openTelegramLink) {
        TG.openTelegramLink(targetUrl);
        setTimeout(function () { try { if (TG.close) TG.close(); } catch (err) {} }, 150);
      } else {
        window.open(targetUrl, '_blank');
      }
    } catch (e) {
      showToast(t('connErr'), '⚠️');
    }
  }

  document.getElementById('mySongsCenterAddBtn').addEventListener('click', handleMySongsAddClick);
  document.getElementById('mySongsTopAddBtn').addEventListener('click', handleMySongsAddClick);
  document.getElementById('mySongsShuffleBtn').addEventListener('click', function () {
    if (state.mySongs.length === 0) { showToast(t('mySongsEmptyTitle'), '⚠️'); return; }
    haptic('light');
    lockSectionAndPlay(state.mySongs, null, 'mysongs', true);
    showToast(t('shuffle'), '🔀');
  });

  /* Song Action Sheet & Playlist Picker */
  function openSongActionsSheet(song, opts) {
    opts = opts || {};
    state.sheetTargetSong = song;
    state.sheetSourcePlaylistId = opts.playlistId || null;
    document.getElementById('sheetTrackTitle').textContent = (song.artist ? song.artist + ' - ' : '') + (song.title || '');
    var liked = isSongFav(song.id);
    document.getElementById('sheetFavLabel').textContent = t(liked ? 'removeFromFav' : 'addToFav');
    document.getElementById('sheetFavIcon').innerHTML = liked ? ICON_HEART_FILL : ICON_HEART_EMPTY;
    document.getElementById('actionRemoveFromPlaylist').style.display = opts.playlistId ? 'flex' : 'none';
    document.getElementById('actionRemoveFromQueue').style.display = opts.inQueue ? 'flex' : 'none';
    document.getElementById('actionDeleteGlobal').style.display = canDeleteSong(song) ? 'flex' : 'none';
    openSheet('dwSheet');
  }

  document.getElementById('sheetCloseBtn').addEventListener('click', function () { closeSheet('dwSheet'); });
  document.getElementById('actionPlayNow').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (s) lockSectionAndPlay(getSectionListByName(state.playbackContext || 'library'), s, state.playbackContext || 'library');
  });
  document.getElementById('actionPlayNext').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (!s) return;
    state.queue = state.queue.filter(function (q) { return String(q.id) !== String(s.id); });
    var curIdx = state.currentSong ? state.queue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); }) : -1;
    state.queue.splice(curIdx + 1, 0, s);
    saveQueue();
    renderQueueSheet();
    showToast(t('willPlayNext'), '⏭');
  });
  document.getElementById('actionAddToQueue').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (!s) return;
    if (!state.queue.some(function (q) { return String(q.id) === String(s.id); })) {
      state.queue.push(s);
      saveQueue();
      renderQueueSheet();
    }
    showToast(t('addedQueue'), '➕');
  });
  document.getElementById('actionToggleFav').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (s) toggleFavorite(s);
  });
  document.getElementById('actionAddToPlaylist').addEventListener('click', function () {
    closeSheet('dwSheet');
    openPlaylistPickerSheet();
  });
  document.getElementById('actionRemoveFromPlaylist').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    var pid = state.sheetSourcePlaylistId;
    closeSheet('dwSheet');
    var pl = state.playlists.find(function (p) { return p.id === pid; });
    if (pl && s) {
      var prevIdx = pl.songs.findIndex(function (x) { return String(x.id) === String(s.id); });
      if (prevIdx !== -1) {
        pl.songs.splice(prevIdx, 1);
        savePlaylists();
        renderPlaylistDetail();
        renderPlaylistsTab();
        showToast(t('removedFromPl'), '🗑️', function () {
          if (!pl.songs.some(function (x) { return String(x.id) === String(s.id); })) {
            pl.songs.splice(Math.min(prevIdx, pl.songs.length), 0, s);
            savePlaylists();
            renderPlaylistDetail();
            renderPlaylistsTab();
          }
        });
      }
    }
  });
  document.getElementById('actionRemoveFromQueue').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (s) {
      var prevIdx = state.queue.findIndex(function (q) { return String(q.id) === String(s.id); });
      if (prevIdx !== -1) {
        state.queue.splice(prevIdx, 1);
        saveQueue();
        renderQueueSheet();
        showToast(t('removeFromQueue'), '🗑️', function () {
          if (!state.queue.some(function (q) { return String(q.id) === String(s.id); })) {
            state.queue.splice(Math.min(prevIdx, state.queue.length), 0, s);
            saveQueue();
            renderQueueSheet();
          }
        });
      }
    }
  });
  document.getElementById('actionDeleteGlobal').addEventListener('click', function () {
    var s = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (!s) return;
    showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), async function () {
      try {
        var res = await fetch('/api/app/songs/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ids: [Number(s.id)],
            userId: currentUserId,
            initData: (TG && TG.initData) || ''
          })
        });
        var data = await res.json();
        if (data && data.ok) {
          state.songs = state.songs.filter(function (x) { return String(x.id) !== String(s.id); });
          state.mySongs = state.mySongs.filter(function (x) { return String(x.id) !== String(s.id); });
          state.favorites = state.favorites.filter(function (x) { return String(x.id) !== String(s.id); });
          state.queue = state.queue.filter(function (x) { return String(x.id) !== String(s.id); });
          saveFavorites();
          saveQueue();
          renderSongList(state.songs, true);
          renderMySongsTab();
          renderFavoritesTab();
          renderQueueSheet();
          refreshGenreChips();
          showToast(t('songDeleted'), '🗑️');
        } else {
          showToast((data && data.error) || t('sendTgErr'), '⚠️');
        }
      } catch (e) {
        showToast(t('connErr'), '⚠️');
      }
    });
  });

  function openPlaylistPickerSheet() {
    var listEl = document.getElementById('pickerList');
    listEl.innerHTML = '';
    var song = state.sheetTargetSong;
    if (state.playlists.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-dim);font-size:13px;">' + t('noPlaylists') + '</div>';
    } else {
      state.playlists.forEach(function (pl) {
        var already = song && pl.songs.some(function (x) { return String(x.id) === String(song.id); });
        var row = document.createElement('div');
        row.className = 'picker-row' + (already ? ' added' : '');
        row.innerHTML =
          '<div class="picker-row-main">' +
            '<div class="picker-tile" style="background:' + getPlaylistGradient(pl.name) + '">' + escapeHtmlLocal((pl.name || '♪').charAt(0).toUpperCase()) + '</div>' +
            '<div style="min-width:0;flex:1;"><div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtmlLocal(pl.name) + '</div>' +
            '<div style="font-size:11px;color:var(--text-dim);">' + escapeHtmlLocal(already ? ('✓ ' + t('alreadyAdded')) : formatSongsCount(pl.songs.length)) + '</div></div>' +
          '</div>' +
          '<button type="button" class="picker-go-btn" aria-label="Open playlist"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 5l7 7-7 7"/></svg></button>';
        row.querySelector('.picker-row-main').addEventListener('click', function () {
          if (!song) return;
          if (already) {
            showToast(t('alreadyInPl', { name: pl.name }), 'ℹ️');
            return;
          }
          pl.songs.push(song);
          savePlaylists();
          closeSheet('playlistPickerSheet');
          renderPlaylistsTab();
          if (state.openPlaylistId === pl.id) renderPlaylistDetail();
          showToast(t('addedToPl', { name: pl.name }), '✅');
        });
        row.querySelector('.picker-go-btn').addEventListener('click', function (e) {
          e.stopPropagation();
          closeSheet('playlistPickerSheet');
          closeSheet('dwSheet');
          closeLyricsView();
          closeFullPlayer();
          switchTab('tabPlaylists');
          renderPlaylistsTab();
          openPlaylistDetail(pl.id);
        });
        listEl.appendChild(row);
      });
    }
    openSheet('playlistPickerSheet');
  }
  document.getElementById('pickerCloseBtn').addEventListener('click', function () { closeSheet('playlistPickerSheet'); });
  document.getElementById('pickerNewPlBtn').addEventListener('click', function () {
    var targetSong = state.sheetTargetSong;
    closeSheet('playlistPickerSheet');
    showPromptSheet(t('plNamePrompt'), '', function (name) {
      var newPl = { id: 'pl_' + Date.now(), name: name, songs: targetSong ? [targetSong] : [] };
      state.playlists.push(newPl);
      savePlaylists();
      renderPlaylistsTab();
      showToast(targetSong ? t('addedToPl', { name: name }) : t('plCreated'), '✅');
    });
  });

  /* Settings, Theme, Sort, Chips, Tabs & Search */
  document.querySelectorAll('.sample-cover-img').forEach(function (im) { im.src = LET_IT_HAPPEN_COVER; });

  function applyTheme(theme) {
    state.theme = theme;
    safeStore.set('gm_theme', theme);
    if (theme === 'violet') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    updateOptionsLabels();
  }

  document.getElementById('settingsBtn').addEventListener('click', function () {
    updateOptionsLabels();
    openSheet('settingsModal');
  });
  document.getElementById('settingsCloseBtn').addEventListener('click', function () { closeSheet('settingsModal'); });

  document.querySelectorAll('.settings-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var paneId = btn.getAttribute('data-pane');
      document.querySelectorAll('.settings-tab-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('.settings-pane').forEach(function (p) { p.classList.toggle('active', p.id === paneId); });
    });
  });

  document.querySelectorAll('#paneThemes .settings-row-card').forEach(function (row) {
    row.addEventListener('click', function () {
      applyTheme(row.getAttribute('data-theme'));
      showToast(t('themeChanged'), '🎨');
    });
  });

  document.querySelectorAll('#panePlayer .settings-row-card').forEach(function (row) {
    row.addEventListener('click', function () {
      applyPlayerMode(row.getAttribute('data-player-mode'));
      showToast(t('playerModeChanged'), '🎛');
    });
  });

  document.querySelectorAll('#paneLanguage .settings-row-card').forEach(function (row) {
    row.addEventListener('click', function () {
      var l = row.getAttribute('data-lang');
      if (!I18N[l]) return;
      currentLang = l;
      safeStore.set('gm_lang', l);
      applyI18n();
      pushLangToServer(l);
      showToast(t('langChanged'), '🌐');
    });
  });

  document.getElementById('optHaptics').addEventListener('click', function () {
    state.haptics = !state.haptics;
    safeStore.set('gm_haptics', String(state.haptics));
    updateOptionsLabels();
  });
  document.getElementById('optHighQuality').addEventListener('click', function () {
    state.hqAudio = !state.hqAudio;
    safeStore.set('gm_hq', String(state.hqAudio));
    updateOptionsLabels();
  });
  document.getElementById('optAutoPlay').addEventListener('click', function () {
    state.autoPlay = !state.autoPlay;
    safeStore.set('gm_autoplay', String(state.autoPlay));
    updateOptionsLabels();
  });
  document.getElementById('optLyricsTranslate').addEventListener('click', function () {
    state.lyricsTranslate = !state.lyricsTranslate;
    safeStore.set('gm_lyr_tr', String(state.lyricsTranslate));
    haptic('light');
    updateOptionsLabels();
    if (document.getElementById('lyricsView').classList.contains('open')) {
      maybeTranslateActiveLyrics();
    }
  });
  document.getElementById('lyricsSkipLangSelect').addEventListener('change', function (e) {
    state.lyricsSkipLang = e.target.value;
    safeStore.set('gm_lyr_skip', state.lyricsSkipLang);
    if (document.getElementById('lyricsView').classList.contains('open') && state.lyricsTranslate) {
      maybeTranslateActiveLyrics();
    }
  });
  document.getElementById('lyricsTargetLangSelect').addEventListener('change', function (e) {
    state.lyricsTargetLang = e.target.value;
    safeStore.set('gm_lyr_target', state.lyricsTargetLang);
    if (document.getElementById('lyricsView').classList.contains('open') && state.lyricsTranslate) {
      maybeTranslateActiveLyrics();
    }
  });

  /* Sort Popup */
  var sortBtn = document.getElementById('sortMenuBtn');
  var sortPopup = document.getElementById('sortPopup');
  sortBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = !sortPopup.classList.contains('open');
    sortPopup.classList.toggle('open', open);
    sortBtn.setAttribute('aria-expanded', String(open));
  });
  function dismissSortPopupOnOutside(e) {
    if (sortPopup.classList.contains('open') && !e.target.closest('.sort-wrap')) {
      sortPopup.classList.remove('open');
      sortBtn.setAttribute('aria-expanded', 'false');
    }
  }
  document.addEventListener('pointerdown', dismissSortPopupOnOutside);
  document.addEventListener('click', dismissSortPopupOnOutside);
  document.querySelectorAll('.sort-option').forEach(function (opt) {
    opt.addEventListener('click', function () {
      var s = opt.getAttribute('data-sort');
      sortPopup.classList.remove('open');
      sortBtn.setAttribute('aria-expanded', 'false');
      if (s === state.sort) return;
      state.sort = s;
      safeStore.set('gm_sort', s);
      applyI18n();
      fetchSongs(true);
    });
  });

  /* Genre Chips */
  document.querySelectorAll('#chipsBar .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var g = chip.getAttribute('data-genre');
      if (g === state.genre) return;
      state.genre = g;
      haptic('light');
      document.querySelectorAll('#chipsBar .chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
      fetchSongs(true);
    });
  });

  /* Bottom Navigation Tabs */
  function switchTab(tabId) {
    state.activeTab = tabId;
    exitSelectMode();
    exitPlaylistSelectMode();
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-view').forEach(function (v) {
      v.classList.toggle('active', v.id === tabId);
    });
    var showLibChrome = tabId === 'tabLibrary';
    document.getElementById('chipsBar').style.display = showLibChrome ? 'flex' : 'none';
    document.getElementById('libraryToolbar').style.display = showLibChrome ? 'flex' : 'none';

    if (tabId === 'tabLibrary') libScrubber.update(0, state.totalSongs || state.songs.length);
    else libScrubber.update(0, 0);

    if (tabId === 'tabFavorites') renderFavoritesTab();
    else favScrubber.update(0, 0);

    if (tabId === 'tabPlaylists') renderPlaylistsTab();

    if (tabId === 'tabMySongs') {
      fetchMySongs();
      renderMySongsTab();
    } else {
      mySongsScrubber.update(0, 0);
    }
  }
  document.querySelectorAll('.nav-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      haptic('light');
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  /* Search & Refresh */
  function applyGlobalSearchUpdate(val) {
    state.query = val || '';
    renderFavoritesTab();
    renderPlaylistsTab();
    renderMySongsTab();
    renderQueueSheet();
    if (state.openPlaylistId) renderPlaylistDetail();
    if (state.activeTab === 'tabLibrary') fetchSongs(true);
  }

  var searchTimer = null;
  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');
  searchInput.addEventListener('input', function () {
    var val = searchInput.value;
    searchClear.style.display = val.length > 0 ? 'flex' : 'none';
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      applyGlobalSearchUpdate(val);
    }, 260);
  });
  searchClear.addEventListener('click', function () {
    searchInput.value = '';
    searchClear.style.display = 'none';
    if (searchTimer) clearTimeout(searchTimer);
    applyGlobalSearchUpdate('');
  });

  document.getElementById('refreshBtn').addEventListener('click', function () {
    haptic('light');
    showToast(t('refreshing'), '🔄');
    refreshGenreChips();
    fetchSongs(true);
    fetchMySongs();
    syncUserInfoFromServer();
  });

  /* Scroll Listeners for Pagination, Windowed Prepend & Scrubbers */
  window.addEventListener('scroll', function () {
    if (state.activeTab !== 'tabLibrary') return;
    var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var scrollY = window.scrollY || window.pageYOffset || 0;
    if (state.baseOffset > 0 && scrollY < 160 && !state.loadingOlder) {
      loadOlderLibraryWindow();
    }
    if (state.hasMore && !state.loading && (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 280)) {
      fetchSongs(false);
    }
    var globalPos = state.totalSongs > 0
      ? Math.min(1, Math.max(0, (state.baseOffset + (scrollY / docH) * Math.max(1, state.songs.length - 1)) / Math.max(1, state.totalSongs - 1)))
      : (scrollY / docH);
    libScrubber.update(globalPos, state.totalSongs || state.songs.length);
  }, { passive: true });

  document.getElementById('queueScrollWrap').addEventListener('scroll', function () {
    var el = this;
    var maxS = Math.max(1, el.scrollHeight - el.clientHeight);
    queueScrubber.update(el.scrollTop / maxS, state.queue.length);
  }, { passive: true });

  document.getElementById('plDetailScroll').addEventListener('scroll', function () {
    var el = this;
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    var maxS = Math.max(1, el.scrollHeight - el.clientHeight);
    plDetailScrubber.update(el.scrollTop / maxS, pl ? pl.songs.length : 0);
  }, { passive: true });

  /* Deep Link Startup, Image Fallback & Boot */
  ['miniCover', 'miniVinylImg', 'vinylCenterArt', 'playerCoverImg', 'lyricsThumb'].forEach(function (imgId) {
    var el = document.getElementById(imgId);
    if (el) {
      if (!el.getAttribute('src')) el.src = DEFAULT_COVER;
      el.addEventListener('error', function () {
        if (this.src !== DEFAULT_COVER) this.src = DEFAULT_COVER;
      });
    }
  });

  async function handleDeepLinks() {
    if (deepTabParam === 'tabMySongs') {
      switchTab('tabMySongs');
    }
    if (deepSongIdParam) {
      try {
        var res = await fetch('/api/app/song?id=' + encodeURIComponent(deepSongIdParam), { cache: 'no-store' });
        if (res.ok) {
          var data = await res.json();
          if (data && data.ok && data.song) {
            state.playbackContext = 'library';
            playSong(data.song);
            openFullPlayer();
          }
        }
      } catch (e) {}
    }
  }

  function handleAppForegroundSync() {
    syncTgSafeAreaVars();
    syncLangFromServer();
    syncUserInfoFromServer();
    if (state.activeTab === 'tabMySongs') fetchMySongs();
  }

  window.addEventListener('focus', handleAppForegroundSync);
  window.addEventListener('pageshow', handleAppForegroundSync);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') handleAppForegroundSync();
  });
  setInterval(function () {
    if (document.visibilityState === 'visible') {
      syncLangFromServer();
      syncUserInfoFromServer();
    }
  }, 25000);

  applyTheme(state.theme);
  applyPlayerMode(state.playerMode);
  applyI18n();
  syncUserInfoFromServer();
  syncLangFromServer();
  refreshGenreChips();
  fetchSongs(true);
  fetchMySongs();
  handleDeepLinks();

  window.__groveBootDone = true;
  var bootErrEl = document.getElementById('groveBootError');
  if (bootErrEl) bootErrEl.remove();
})();`;
