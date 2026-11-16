// ============================================================================
// Grove Music Bot — miniapp.js (Mini App Backend & Frontend v7.0)
// ============================================================================

export const ADMIN_IDS = [1113439693, 8480671643];
export const isAdminUser = (id) => ADMIN_IDS.includes(Number(id));
const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_URL = 'https://t.me/Grove_street_music';

export function isChannelMemberStatus(status) {
  return ['creator', 'administrator', 'member'].includes(String(status || '').toLowerCase());
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const buildChannelLink = (id) => 'https://t.me/Grove_street_music/' + id;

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

export const GENRE_ALIAS_MAP = {
  // The visible chips are category groups. A track can match more than one group.
  funkphonk: ['phonk', 'funk', 'drift phonk', 'baile funk', 'brazilian funk', 'montagem', 'memphis funk', 'krushfunk', 'phonk house', 'super slowed', 'automotivo'],
  hippoppop: ['hip-hop', 'hip hop', 'hiphop', 'pop', 'synthpop', 'synth-pop', 'indie pop', 'dance pop', 'dream pop', 'electropop', 'electro-pop', 'psychedelic pop', 'r&b', 'rnb', 'soul', 'afrobeats', 'afrobeat', 'persian pop', 'persian hip-hop'],
  rap: ['rap', 'trap', 'drill', 'uk drill', 'grime', 'boom bap', 'melodic rap', 'cloud rap', 'gangsta rap', 'persian rap'],
  electronic: ['electronic', 'electro', 'edm', 'dance', 'house', 'deep house', 'tech house', 'techno', 'trance', 'dubstep', 'dnb', 'drum and bass', 'synthwave', 'future bass', 'lofi', 'lo-fi', 'ambient', 'chillwave', 'phonk house'],
  rock: ['rock', 'metal', 'punk', 'alternative rock', 'alt rock', 'indie rock', 'psychedelic rock', 'neo-psychedelia', 'grunge', 'hard rock', 'alt metal', 'post-punk'],
};

export const GENRE_ORDER = ['funkphonk', 'hippoppop', 'rap', 'electronic', 'rock'];
export function mapGenresToMiniAppTabs(genreText, title = '', artist = '') {
  const gLow = String(genreText || '').toLowerCase();
  const isUncat = !gLow.trim() || ['other', 'trend', 'remix', 'bass', 'all', 'music', 'audio', 'unknown'].includes(gLow.trim());
  const taLow = (String(title || '') + ' ' + String(artist || '')).toLowerCase();
  const tabs = [];
  for (const key of GENRE_ORDER) {
    const aliases = GENRE_ALIAS_MAP[key] || [];
    if (aliases.some((a) => gLow.includes(a) || (isUncat && taLow.includes(a)))) {
      tabs.push(key);
    }
  }
  return tabs;
}
const IGNORED_GENRE_TOKENS = new Set(['trend', 'remix', 'bass', 'other', 'all', 'channel', 'explore', 'music', 'audio']);
const MONTH_NAMES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TRANSLATE_LANGS = new Set(['fa', 'en', 'ru', 'ar']);

const _schemaReadyDbs = new WeakSet();

async function ensureTableColumns(db, tableName, columnDefs) {
  try {
    const tableInfo = await db.prepare("PRAGMA table_info(" + tableName + ")").all();
    const existing = new Set(((tableInfo && tableInfo.results) || []).map((c) => String(c.name || '').toLowerCase()));
    if (existing.size === 0) return;
    for (const [colName, ddlDef] of columnDefs) {
      if (!existing.has(colName.toLowerCase())) {
        try {
          await db.prepare("ALTER TABLE " + tableName + " ADD COLUMN " + colName + " " + ddlDef).run();
        } catch (e) {
          const message = String((e && e.message) || e);
          if (!new RegExp("duplicate column name:\\s*" + colName, "i").test(message)) {
            console.warn("Auto-migration add column warning:", tableName, colName, message);
          }
        }
      }
    }
  } catch (err) {
    console.warn("Auto-migration inspect warning for " + tableName + ":", err);
  }
}

export async function ensureMiniAppSchema(env) {
  if (!env || !env.MY_DB || _schemaReadyDbs.has(env.MY_DB)) return;

  try {
    const tables = [
      "CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT,artwork_url TEXT,source TEXT DEFAULT 'channel',owner_id INTEGER,created_at INTEGER)",
      "CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY, state_type TEXT, payload TEXT, lang TEXT DEFAULT 'fa')",
      "CREATE TABLE IF NOT EXISTS user_upload_quota(chat_id INTEGER, day_key TEXT, used_count INTEGER DEFAULT 0, PRIMARY KEY(chat_id, day_key))",
      "CREATE TABLE IF NOT EXISTS lyrics_cache(cache_key TEXT PRIMARY KEY, song_id TEXT, artist TEXT, title TEXT, duration_bucket INTEGER, synced INTEGER DEFAULT 0, time_scale REAL DEFAULT 1, lyrics TEXT NOT NULL, source TEXT, created_at INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS lyrics_translations_cache(cache_key TEXT PRIMARY KEY, song_id TEXT, artist TEXT, title TEXT, target_lang TEXT NOT NULL, detected_lang TEXT, lines_hash TEXT NOT NULL, translations_json TEXT NOT NULL, created_at INTEGER NOT NULL, hits INTEGER DEFAULT 1)",
      "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)",
      "CREATE TABLE IF NOT EXISTS playlists(id TEXT PRIMARY KEY, client_ref TEXT, owner_id TEXT NOT NULL, name TEXT NOT NULL, description TEXT DEFAULT '', visibility TEXT NOT NULL DEFAULT 'private', share_token TEXT, play_count INTEGER NOT NULL DEFAULT 0, is_featured INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS playlist_tracks(playlist_id TEXT NOT NULL, song_id INTEGER NOT NULL, position INTEGER NOT NULL DEFAULT 0, added_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(playlist_id, song_id))",
      "CREATE TABLE IF NOT EXISTS user_favorites(user_id TEXT NOT NULL, song_id INTEGER NOT NULL, added_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, song_id))",
      "CREATE TABLE IF NOT EXISTS listening_events(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, song_id INTEGER NOT NULL, event_type TEXT NOT NULL, played_seconds REAL DEFAULT 0, playlist_id TEXT, created_at INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS daily_mixes(user_id TEXT NOT NULL, day_key TEXT NOT NULL, song_ids_json TEXT NOT NULL, breakdown_json TEXT, created_at INTEGER NOT NULL, refreshed_count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, day_key))",
      "CREATE TABLE IF NOT EXISTS user_preferences(user_id TEXT PRIMARY KEY, daily_mix_notify INTEGER NOT NULL DEFAULT 0, last_notified_day TEXT, updated_at INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS guest_preview_usage(user_id TEXT NOT NULL, day_key TEXT NOT NULL, used_count INTEGER NOT NULL DEFAULT 0, played_song_ids_json TEXT NOT NULL DEFAULT '[]', updated_at INTEGER NOT NULL, PRIMARY KEY(user_id, day_key))"
    ];

    // 1. Ensure base tables exist
    for (const statement of tables) {
      await env.MY_DB.prepare(statement).run();
    }

    // 2. Safe additive column migrations before index creation
    await ensureTableColumns(env.MY_DB, 'songs', [
      ['artwork_url', 'TEXT'],
      ['source', "TEXT DEFAULT 'channel'"],
      ['owner_id', 'INTEGER'],
      ['created_at', 'INTEGER']
    ]);
    await ensureTableColumns(env.MY_DB, 'playlist_tracks', [
      ['position', 'INTEGER NOT NULL DEFAULT 0'],
      ['added_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);
    await ensureTableColumns(env.MY_DB, 'user_favorites', [
      ['added_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);
    await ensureTableColumns(env.MY_DB, 'playlists', [
      ['client_ref', "TEXT DEFAULT ''"],
      ['description', "TEXT DEFAULT ''"],
      ['visibility', "TEXT NOT NULL DEFAULT 'private'"],
      ['share_token', 'TEXT'],
      ['play_count', 'INTEGER NOT NULL DEFAULT 0'],
      ['is_featured', 'INTEGER NOT NULL DEFAULT 0'],
      ['created_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['updated_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);
    await ensureTableColumns(env.MY_DB, 'user_preferences', [
      ['daily_mix_notify', 'INTEGER NOT NULL DEFAULT 0'],
      ['last_notified_day', 'TEXT'],
      ['updated_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);
    await ensureTableColumns(env.MY_DB, 'daily_mixes', [
      ['breakdown_json', 'TEXT'],
      ['refreshed_count', 'INTEGER NOT NULL DEFAULT 0'],
      ['created_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);
    await ensureTableColumns(env.MY_DB, 'guest_preview_usage', [
      ['used_count', 'INTEGER NOT NULL DEFAULT 0'],
      ['played_song_ids_json', "TEXT NOT NULL DEFAULT '[]'"],
      ['updated_at', 'INTEGER NOT NULL DEFAULT 0']
    ]);

    // 3. Create indexes inside try/catch so existing or duplicate indexes never abort startup
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_playlists_owner ON playlists(owner_id, updated_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_playlists_visibility_updated ON playlists(visibility, updated_at DESC)',
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_playlists_share_token ON playlists(share_token)',
      'CREATE INDEX IF NOT EXISTS idx_playlists_popular ON playlists(visibility, play_count DESC, updated_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_playlist_tracks_pos ON playlist_tracks(playlist_id, position ASC, added_at ASC)',
      'CREATE INDEX IF NOT EXISTS idx_user_favorites_user_added ON user_favorites(user_id, added_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_le_user_created ON listening_events(user_id, created_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_le_song_type ON listening_events(song_id, event_type, created_at DESC)'
    ];
    for (const idxStmt of indexes) {
      try {
        await env.MY_DB.prepare(idxStmt).run();
      } catch (e) {
        console.warn("Index creation notice:", e && e.message ? e.message : e);
      }
    }

    _schemaReadyDbs.add(env.MY_DB);
  } catch (e) {
    console.warn('Mini App schema init failed; request can be retried:', e && e.message ? e.message : e);
    throw e;
  }
}

function getTehranDayKey(nowMs = Date.now()) {
  const tehranMs = nowMs + 210 * 60 * 1000;
  const d = new Date(tehranMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

async function getUserDailyQuota(chatId, env) {
  const dayKey = getTehranDayKey();
  if (isAdminUser(chatId)) {
    return { used: 0, limit: 10, remaining: 999999, isAdmin: true, dayKey };
  }
  const uidNum = Number(chatId);
  if (!Number.isFinite(uidNum) || uidNum <= 0 || !env || !env.MY_DB) {
    return { used: 0, limit: 10, remaining: 10, isAdmin: false, dayKey };
  }
  try {
    let used = 0;
    try {
      const r = await env.MY_DB.prepare('SELECT used_count FROM user_upload_quota WHERE chat_id=? AND day_key=?').bind(uidNum, dayKey).first();
      used = Math.max(0, Number(r && r.used_count) || 0);
    } catch (e1) {
      const r2 = await env.MY_DB.prepare('SELECT count FROM user_upload_quota WHERE user_id=? AND day_key=?').bind(uidNum, dayKey).first();
      used = Math.max(0, Number(r2 && r2.count) || 0);
    }
    return { used, limit: 10, remaining: Math.max(0, 10 - used), isAdmin: false, dayKey };
  } catch (e) {
    return { used: 0, limit: 10, remaining: 10, isAdmin: false, dayKey };
  }
}

export function detectBulkMigrationBuckets(rows) {
  const counts = new Map();
  for (const r of rows || []) {
    const ts = Number(r && r.created_at) || 0;
    if (ts > 0) {
      const bucket = Math.floor(ts / 10);
      counts.set(bucket, (counts.get(bucket) || 0) + 1);
    }
  }
  const bulk = new Set();
  for (const [bucket, cnt] of counts.entries()) {
    if (cnt >= 20) bulk.add(bucket);
  }
  return bulk;
}

export function resolveNewestAnchorDates(rows, nowSec = Math.floor(Date.now() / 1000)) {
  const list = Array.isArray(rows) ? rows : [];
  const n = list.length;
  if (n === 0) return [];
  const rawTs = list.map((r) => {
    const v = Number(r && r.created_at) || 0;
    if (v <= 0) return 0;
    return v > 1e12 ? Math.round(v / 1000) : Math.round(v);
  });
  const bulkBuckets = detectBulkMigrationBuckets(list);
  const isAuthentic = rawTs.map((ts) => ts > 1500000000 && !bulkBuckets.has(Math.floor(ts / 10)));
  const resolved = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    if (isAuthentic[i]) resolved[i] = rawTs[i];
  }
  let lastValidTs = 0;
  for (let i = 0; i < n; i++) {
    if (resolved[i] > 0) {
      lastValidTs = resolved[i];
      continue;
    }
    let nextIdx = -1;
    for (let j = i + 1; j < n; j++) {
      if (resolved[j] > 0) {
        nextIdx = j;
        break;
      }
    }
    if (lastValidTs > 0 && nextIdx !== -1) {
      const span = nextIdx - (i - 1);
      const stepTs = (lastValidTs - resolved[nextIdx]) / Math.max(1, span);
      resolved[i] = Math.round(lastValidTs - stepTs);
      lastValidTs = resolved[i];
    } else if (rawTs[i] > 1500000000) {
      resolved[i] = rawTs[i];
      lastValidTs = rawTs[i];
    } else if (lastValidTs > 0) {
      resolved[i] = lastValidTs;
    } else if (nextIdx !== -1) {
      resolved[i] = resolved[nextIdx];
    } else {
      const anyRaw = rawTs.find((t) => t > 1500000000);
      resolved[i] = anyRaw || Math.round(nowSec);
    }
  }
  return resolved;
}

export function formatAnchorDateLabel(createdAt, fallbackId, bulkBuckets) {
  const ts = Number(createdAt) || 0;
  if (ts > 0 && !(bulkBuckets && bulkBuckets.has(Math.floor(ts / 10)))) {
    const ms = ts > 1e12 ? ts : ts * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) {
      return d.getUTCFullYear() + ' ' + MONTH_NAMES_EN[d.getUTCMonth()];
    }
  }
  const fallbackTs = Math.floor(Date.now() / 1000);
  const fd = new Date(fallbackTs * 1000);
  return fd.getUTCFullYear() + ' ' + MONTH_NAMES_EN[fd.getUTCMonth()];
}

function formatAlphaAnchor(val) {
  const s = String(val || '').trim();
  if (!s) return '#';
  const ch = s.charAt(0).toUpperCase();
  return /[\p{L}\p{N}]/u.test(ch) ? ch : '#';
}

export function detectLyricsLang(text) {
  const s = String(text || '');
  if (!s.trim()) return 'unknown';
  const cyrCount = (s.match(/[\u0400-\u04FF]/g) || []).length;
  const arabCount = (s.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
  const latCount = (s.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  if (arabCount >= cyrCount && arabCount >= latCount && arabCount > 3) {
    if (/[گچپژی]|(?:^|\s)(?:من|تو|او|ما|شما|این|آن|که|از|به|در|با|برای|عشق|شب|روز|دل|چشم|باران|نیست|هست|شده|می)(?:\s|$)/.test(s)) {
      return 'fa';
    }
    return 'ar';
  }
  if (cyrCount >= arabCount && cyrCount >= latCount && cyrCount > 3) return 'ru';
  if (latCount > 3) {
    // Check non-English Romance/European markers first so French/Spanish/German aren't mislabeled as English
    const frHits = (s.match(/\b(?:je|tu|il|elle|nous|vous|ils|elles|les|des|une|dans|pour|avec|sans|sur|sous|qui|que|quand|mais|où|pas|plus|tout|tous|mon|ton|son|mes|tes|ses|moi|toi|lui|c'est|j'ai|n'est|qu'on|d'un|l'amour)\b/gi) || []).length;
    if (frHits >= 2) return 'fr';
    const esHits = (s.match(/\b(?:el|los|las|una|por|para|con|sin|pero|como|cuando|donde|todo|nada|mi|tu|su|yo|tú|ella|nosotros|que|más|muy|quiero|amor|corazón)\b/gi) || []).length;
    if (esHits >= 3 && frHits < 2) return 'es';
    const deHits = (s.match(/\b(?:ich|du|wir|ihr|sie|der|die|das|ein|eine|und|nicht|mit|für|auf|aus|bei|nach|von|zu|über|aber|wenn|weil|mein|dein|sein)\b/gi) || []).length;
    if (deHits >= 3) return 'de';
    // Strictly English indicators (exclude universal 2-letter tokens like "me", "on", "in", "no", "to")
    const enHits = (s.match(/\b(?:the|and|you|that|for|are|with|this|have|from|but|not|what|all|were|when|your|can|there|she|how|will|about|out|them|these|some|her|would|like|into|time|look|more|see|way|could|people|than|been|now|down|day|did|get|come|love|heart|baby|yeah|know|just|don't|i'm|it's|we're|you're|my|because|through|never|always|feel|night|eyes|wanna|gonna|gotta|call|say|away|only|make|making|things|sense|bother|middle|high|forever|want|need|stay|here)\b/gi) || []).length;
    if (enHits >= 2 || (s.length < 40 && enHits >= 1)) return 'en';
    return 'other';
  }
  return 'unknown';
}

function sanitizeSortMode(raw) {
  const s = String(raw || '').toLowerCase().trim();
  return VALID_SORTS.has(s) ? s : 'newest';
}

function buildOrderByClause(sort) {
  if (sort === 'title') return " ORDER BY lower(COALESCE(title, '')) ASC, rowid DESC";
  if (sort === 'artist') return " ORDER BY lower(COALESCE(artist, '')) ASC, lower(COALESCE(title, '')) ASC, rowid DESC";
  return ' ORDER BY rowid DESC';
}

function buildGenreWhereClause(rawGenre, params) {
  const slug = String(rawGenre || '').trim().toLowerCase();
  if (slug === 'all') return '';
  if (!slug || slug === 'channel') {
    return " AND (source IS NULL OR source != 'user') AND channel_msg_id IS NOT NULL AND channel_msg_id > 0";
  }
  if (slug === 'explore') {
    return " AND lower(COALESCE(source, '')) = 'user'";
  }

  const aliases = GENRE_ALIAS_MAP[slug];
  if (aliases && aliases.length > 0) {
    const uncatSql = "(genre IS NULL OR trim(genre) = '' OR lower(trim(genre)) IN ('other', 'trend', 'remix', 'bass'))";
    const conds = aliases.map(() => "(lower(COALESCE(genre, '')) LIKE ? OR (" + uncatSql + " AND (lower(COALESCE(title, '')) LIKE ? OR lower(COALESCE(artist, '')) LIKE ?)))");
    for (const term of aliases) {
      const likeTerm = '%' + term + '%';
      params.push(likeTerm, likeTerm, likeTerm);
    }
    // Genre tabs are an additional classification layer: include both channel
    // tracks and user uploads without changing either source's main library tab.
    return ' AND (' + conds.join(' OR ') + ')';
  }
  params.push('%' + slug + '%');
  return " AND lower(COALESCE(genre, '')) LIKE ?";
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
    const secretKey = await crypto.subtle.importKey(
      'raw',
      enc.encode('WebAppData'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const botKeyBytes = await crypto.subtle.sign('HMAC', secretKey, enc.encode(botToken));
    const finalKey = await crypto.subtle.importKey(
      'raw',
      botKeyBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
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

async function verifySignedUid(uid, sig, botToken) {
  const cleanUid = String(uid || '').trim();
  const cleanSig = String(sig || '').trim().toLowerCase();
  if (!cleanUid || !cleanSig || !botToken || botToken === 'mock-token') return false;
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(String(botToken)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode('gm_uid:' + cleanUid));
    const expected = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (expected.length !== cleanSig.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ cleanSig.charCodeAt(i);
    return diff === 0;
  } catch (e) {
    return false;
  }
}

function getSessionSecret(botToken) {
  const raw = String(botToken || '').trim();
  if (raw && raw !== 'mock-token') return raw;
  return 'gm_preview_hmac_fallback_v1';
}

async function signHmacHex(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(String(message)));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeHexEqual(a, b) {
  const sa = String(a || '').toLowerCase();
  const sb = String(b || '').toLowerCase();
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

export async function signAudioStreamToken(fileId, uid, expSec, botToken) {
  const cleanFileId = String(fileId || '').trim();
  const cleanUid = String(uid || 'guest').trim();
  const exp = Math.floor(Number(expSec) || 0);
  if (!cleanFileId || exp <= 0) return '';
  return signHmacHex(`gm_stream:${cleanFileId}:${cleanUid}:${exp}`, getSessionSecret(botToken));
}

export async function verifyAudioStreamToken(fileId, uid, expSec, sig, botToken) {
  const cleanFileId = String(fileId || '').trim();
  const cleanUid = String(uid || 'guest').trim();
  const exp = Math.floor(Number(expSec) || 0);
  const cleanSig = String(sig || '').trim().toLowerCase();
  if (!cleanFileId || !cleanSig || exp <= Math.floor(Date.now() / 1000)) return false;
  try {
    const expected = await signAudioStreamToken(cleanFileId, cleanUid, exp, botToken);
    return timingSafeHexEqual(expected, cleanSig);
  } catch (e) {
    return false;
  }
}

export async function issueGuestSessionToken(guestId, botToken) {
  const gid = String(guestId || '').trim() || ('g_' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : Math.random().toString(36).slice(2, 12)));
  const sig = await signHmacHex('gm_guest:' + gid, getSessionSecret(botToken));
  return `${gid}.${sig}`;
}

export async function verifyGuestSessionToken(token, botToken) {
  const raw = String(token || '').trim();
  const dot = raw.indexOf('.');
  if (dot <= 0) return '';
  const gid = raw.slice(0, dot).trim();
  const sig = raw.slice(dot + 1).trim();
  if (!/^[a-zA-Z0-9_-]{4,48}$/.test(gid) || !/^[a-f0-9]{64}$/i.test(sig)) return '';
  try {
    const expected = await signHmacHex('gm_guest:' + gid, getSessionSecret(botToken));
    return timingSafeHexEqual(expected, sig) ? ('guest:' + gid) : '';
  } catch (e) {
    return '';
  }
}

export const GUEST_DAILY_PREVIEW_LIMIT = 3;

async function getGuestPreviewStatus(userKey, env) {
  const dayKey = getTehranDayKey();
  const cleanKey = String(userKey || '').trim();
  if (!cleanKey || !env || !env.MY_DB) {
    return { used: 0, limit: GUEST_DAILY_PREVIEW_LIMIT, remaining: GUEST_DAILY_PREVIEW_LIMIT, playedSongIds: [], dayKey };
  }
  try {
    const row = await env.MY_DB.prepare(
      'SELECT used_count, played_song_ids_json FROM guest_preview_usage WHERE user_id=? AND day_key=?'
    ).bind(cleanKey, dayKey).first();
    let playedSongIds = [];
    if (row && row.played_song_ids_json) {
      try {
        const parsed = JSON.parse(row.played_song_ids_json);
        if (Array.isArray(parsed)) playedSongIds = parsed.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0);
      } catch (e) {}
    }
    const used = Math.max(playedSongIds.length, Number(row && row.used_count) || 0);
    return {
      used,
      limit: GUEST_DAILY_PREVIEW_LIMIT,
      remaining: Math.max(0, GUEST_DAILY_PREVIEW_LIMIT - used),
      playedSongIds,
      dayKey,
    };
  } catch (e) {
    return { used: 0, limit: GUEST_DAILY_PREVIEW_LIMIT, remaining: GUEST_DAILY_PREVIEW_LIMIT, playedSongIds: [], dayKey };
  }
}

async function consumeGuestPreviewTrack(userKey, songId, env) {
  const numSongId = Number(songId) || 0;
  const status = await getGuestPreviewStatus(userKey, env);
  if (numSongId > 0 && status.playedSongIds.includes(numSongId)) {
    return { allowed: true, alreadyUnlocked: true, guestPreview: status };
  }
  if (status.used >= GUEST_DAILY_PREVIEW_LIMIT) {
    return { allowed: false, alreadyUnlocked: false, guestPreview: status };
  }
  const nextPlayed = numSongId > 0 ? Array.from(new Set([...status.playedSongIds, numSongId])) : status.playedSongIds.slice();
  const nextUsed = Math.max(nextPlayed.length, status.used + 1);
  const nowSec = Math.floor(Date.now() / 1000);
  if (env && env.MY_DB) {
    await env.MY_DB.prepare(
      'INSERT INTO guest_preview_usage(user_id, day_key, used_count, played_song_ids_json, updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id, day_key) DO UPDATE SET used_count=excluded.used_count, played_song_ids_json=excluded.played_song_ids_json, updated_at=excluded.updated_at'
    ).bind(String(userKey), status.dayKey, nextUsed, JSON.stringify(nextPlayed), nowSec).run();
  }
  return {
    allowed: true,
    alreadyUnlocked: false,
    guestPreview: {
      used: nextUsed,
      limit: GUEST_DAILY_PREVIEW_LIMIT,
      remaining: Math.max(0, GUEST_DAILY_PREVIEW_LIMIT - nextUsed),
      playedSongIds: nextPlayed,
      dayKey: status.dayKey,
    },
  };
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
    (bodyObj && (bodyObj.uid || bodyObj.userId)) ||
      (urlObj && (urlObj.searchParams.get('uid') || urlObj.searchParams.get('userId'))) ||
      req.headers.get('x-gm-uid') ||
      extractUserIdFromInitData(initData) ||
      ''
  ).trim();
  const sig = String(
    (bodyObj && bodyObj.sig) ||
      (urlObj && urlObj.searchParams.get('sig')) ||
      req.headers.get('x-gm-sig') ||
      ''
  ).trim();
  if (claimedId && claimedId !== 'guest' && sig && (await verifySignedUid(claimedId, sig, botToken))) {
    return claimedId;
  }
  if (env && env.ALLOW_PREVIEW_ADMIN && claimedId && claimedId !== 'guest') {
    return claimedId;
  }
  return '';
}

async function resolveSessionAccess(req, bodyObj, urlObj, env, opts = {}) {
  const botToken = env && env.BOT_TOKEN ? String(env.BOT_TOKEN) : '';
  const authId = await resolveAuthenticatedUserId(req, bodyObj, urlObj, env);
  if (authId) {
    if (isAdminUser(authId)) {
      return {
        authId,
        sessionKey: authId,
        isAuthenticated: true,
        isAdmin: true,
        isMember: true,
        accessState: 'member',
        transient: false,
        guestToken: '',
      };
    }
    const member = await checkChannelMembershipDetailed(authId, env, { bypassCache: Boolean(opts && opts.bypassCache) });
    if (member.member) {
      return {
        authId,
        sessionKey: authId,
        isAuthenticated: true,
        isAdmin: false,
        isMember: true,
        accessState: 'member',
        transient: false,
        guestToken: '',
      };
    }
    if (member.transient) {
      return {
        authId,
        sessionKey: authId,
        isAuthenticated: true,
        isAdmin: false,
        isMember: false,
        accessState: 'tg_unavailable',
        transient: true,
        error: member.error || 'TG_UNAVAILABLE',
        guestToken: '',
      };
    }
    return {
      authId,
      sessionKey: authId,
      isAuthenticated: true,
      isAdmin: false,
      isMember: false,
      accessState: 'guest_preview',
      transient: false,
      guestToken: '',
    };
  }

  const rawGuestToken =
    (bodyObj && bodyObj.guestToken) ||
    req.headers.get('x-gm-guest') ||
    (urlObj && urlObj.searchParams.get('guestToken')) ||
    '';
  const verifiedGuestKey = await verifyGuestSessionToken(rawGuestToken, botToken);
  if (verifiedGuestKey) {
    return {
      authId: '',
      sessionKey: verifiedGuestKey,
      isAuthenticated: false,
      isAdmin: false,
      isMember: false,
      accessState: 'guest_preview',
      transient: false,
      guestToken: rawGuestToken,
    };
  }

  const freshToken = await issueGuestSessionToken('', botToken);
  const freshKey = 'guest:' + freshToken.split('.')[0];
  return {
    authId: '',
    sessionKey: freshKey,
    isAuthenticated: false,
    isAdmin: false,
    isMember: false,
    accessState: 'guest_preview',
    transient: false,
    guestToken: freshToken,
  };
}

const _memberPositiveCache = new Map();
const MEMBER_CACHE_TTL_MS = 60 * 1000;

async function checkChannelMembershipDetailed(userId, env, opts) {
  const cleanUid = String(userId || '').trim();
  if (!cleanUid || cleanUid === 'guest') return { member: false, transient: false };
  if (isAdminUser(cleanUid)) return { member: true, transient: false };
  if (!env || !env.BOT_TOKEN) return { member: false, transient: true };
  const bypassCache = Boolean(opts && opts.bypassCache);
  if (!bypassCache) {
    const cachedExp = _memberPositiveCache.get(cleanUid);
    if (cachedExp && cachedExp > Date.now()) {
      return { member: true, transient: false };
    }
    if (cachedExp) _memberPositiveCache.delete(cleanUid);
  }
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await tgApiLocal(
        'getChatMember',
        { chat_id: CHANNEL_ID, user_id: Number(cleanUid) || cleanUid },
        env,
        { timeoutMs: 4200 }
      );
      const isMem = Boolean(r && r.result && isChannelMemberStatus(r.result.status));
      if (isMem) {
        _memberPositiveCache.set(cleanUid, Date.now() + MEMBER_CACHE_TTL_MS);
      } else {
        _memberPositiveCache.delete(cleanUid);
      }
      return { member: isMem, transient: false };
    } catch (e) {
      lastErr = e;
      const msg = String((e && e.message) || '').toLowerCase();
      // Telegram explicitly tells us user is not in chat / not found -> definite non-member
      if (/user_not_participant|participant_id_invalid|user_id_invalid|user not found|chat not found|member not found/.test(msg)) {
        _memberPositiveCache.delete(cleanUid);
        return { member: false, transient: false };
      }
    }
  }
  return { member: false, transient: true, error: lastErr ? lastErr.message : 'TG_UNAVAILABLE' };
}

async function checkChannelMembership(userId, env, opts) {
  const res = await checkChannelMembershipDetailed(userId, env, opts);
  return Boolean(res.member);
}

async function requireChannelMember(req, bodyObj, urlObj, env) {
  const authId = await resolveAuthenticatedUserId(req, bodyObj, urlObj, env);
  if (!authId) {
    return {
      ok: false,
      authId: '',
      response: json({ ok: false, error: 'NOT_CHANNEL_MEMBER', channelUsername: 'Grove_street_music', channelUrl: CHANNEL_URL }, 403),
    };
  }
  const check = await checkChannelMembershipDetailed(authId, env);
  if (!check.member) {
    if (check.transient) {
      return {
        ok: false,
        authId,
        response: json({ ok: false, transient: true, error: 'TG_UNAVAILABLE' }, 503),
      };
    }
    return {
      ok: false,
      authId,
      response: json({ ok: false, error: 'NOT_CHANNEL_MEMBER', channelUsername: 'Grove_street_music', channelUrl: CHANNEL_URL }, 403),
    };
  }
  return { ok: true, authId };
}

function generateShareToken() {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function generatePlaylistId() {
  return 'pl_' + Date.now().toString(36) + '_' + generateShareToken().slice(0, 8);
}

const DAILY_MIX_RELATED_GENRES = {
  funkphonk: ['electronic', 'rap'],
  rap: ['hippoppop', 'funkphonk'],
  hippoppop: ['rap', 'electronic', 'rock'],
  electronic: ['funkphonk', 'hippoppop', 'rock'],
  rock: ['electronic', 'hippoppop'],
};

function seededUnitHash(str) {
  const s = String(str || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export function computeDailyMixPlan(tracks, events = [], favIds = [], seedKey = 'default', nowSec = Math.floor(Date.now() / 1000)) {
  const catalog = Array.isArray(tracks) ? tracks.filter((t) => t && Number(t.id) > 0 && t.file_id) : [];
  if (catalog.length === 0) {
    return {
      songs: [],
      trackIds: [],
      breakdown: { favoriteGenresCount: 0, favoriteArtistsCount: 0, newlyAddedCount: 0, discoveryCount: 0, topGenres: [], topArtists: [], coldStart: true },
    };
  }

  const favSet = new Set((Array.isArray(favIds) ? favIds : []).map((x) => Number(x)).filter((n) => n > 0));
  const songById = new Map();
  for (const t of catalog) songById.set(Number(t.id), t);

  const genreWeights = new Map();
  const artistWeights = new Map();
  const songPlayBoost = new Map();
  const songSkipPenalty = new Map();
  const recentlyPlayedIds = new Set();

  for (const favId of favSet) {
    const s = songById.get(favId);
    if (!s) continue;
    songPlayBoost.set(favId, (songPlayBoost.get(favId) || 0) + 4.5);
    const aKey = String(s.artist || '').trim().toLowerCase();
    if (aKey && aKey !== 'unknown artist') artistWeights.set(aKey, (artistWeights.get(aKey) || 0) + 4.0);
    for (const tab of mapGenresToMiniAppTabs(s.genre || '', s.title || '', s.artist || '')) {
      genreWeights.set(tab, (genreWeights.get(tab) || 0) + 4.0);
    }
  }

  for (const ev of Array.isArray(events) ? events : []) {
    const sid = Number(ev && ev.song_id);
    if (!sid) continue;
    const s = songById.get(sid);
    const et = String((ev && ev.event_type) || '').toLowerCase();
    const ageDays = Math.max(0, (nowSec - (Number(ev && ev.created_at) || nowSec)) / 86400);
    const recency = Math.exp(-ageDays / 14);
    const secs = Number(ev && ev.played_seconds) || 0;

    let delta = 0;
    if (et === 'complete') delta = 4.2 * recency;
    else if (et === 'meaningful_listen') delta = 2.8 * recency;
    else if (et === 'play_start') delta = 1.0 * recency;
    else if (et === 'favorite') delta = 3.5 * recency;
    else if (et === 'skip' || (secs > 0 && secs < 15 && et !== 'play_start')) {
      songSkipPenalty.set(sid, (songSkipPenalty.get(sid) || 0) + 8.5 * Math.max(0.4, recency));
      if (s) {
        for (const tab of mapGenresToMiniAppTabs(s.genre || '', s.title || '', s.artist || '')) {
          genreWeights.set(tab, (genreWeights.get(tab) || 0) - 0.6 * recency);
        }
      }
      continue;
    }

    if (delta > 0) {
      songPlayBoost.set(sid, (songPlayBoost.get(sid) || 0) + delta);
      if (ageDays <= 7) recentlyPlayedIds.add(sid);
      if (s) {
        const aKey = String(s.artist || '').trim().toLowerCase();
        if (aKey && aKey !== 'unknown artist') artistWeights.set(aKey, (artistWeights.get(aKey) || 0) + delta);
        for (const tab of mapGenresToMiniAppTabs(s.genre || '', s.title || '', s.artist || '')) {
          genreWeights.set(tab, (genreWeights.get(tab) || 0) + delta);
        }
      }
    }
  }

  const topGenres = Array.from(genreWeights.entries())
    .filter(([, w]) => w > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([g]) => g);

  const topArtists = Array.from(artistWeights.entries())
    .filter(([, w]) => w > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([a]) => a);

  const relatedGenreSet = new Set();
  for (const tg of topGenres) {
    for (const rel of DAILY_MIX_RELATED_GENRES[tg] || []) {
      if (!topGenres.includes(rel)) relatedGenreSet.add(rel);
    }
  }
  if (relatedGenreSet.size === 0) {
    for (const g of GENRE_ORDER) {
      if (!topGenres.includes(g)) relatedGenreSet.add(g);
    }
  }

  const coldStart = topGenres.length === 0 && topArtists.length === 0 && favSet.size === 0;
  const maxCreated = catalog.reduce((mx, s) => Math.max(mx, Number(s.created_at) || 0), 1);
  const minCreated = catalog.reduce((mn, s) => (Number(s.created_at) > 0 ? Math.min(mn, Number(s.created_at)) : mn), maxCreated);
  const spanCreated = Math.max(1, maxCreated - minCreated);

  const scored = catalog.map((s) => {
    const sid = Number(s.id);
    const tabs = mapGenresToMiniAppTabs(s.genre || '', s.title || '', s.artist || '');
    const aKey = String(s.artist || '').trim().toLowerCase();
    const gw = tabs.reduce((acc, tab) => Math.max(acc, genreWeights.get(tab) || 0), 0);
    const aw = artistWeights.get(aKey) || 0;
    const playScore = songPlayBoost.get(sid) || 0;
    const skipPen = songSkipPenalty.get(sid) || 0;
    const isFav = favSet.has(sid);
    const isRecent = recentlyPlayedIds.has(sid);
    const freshness = ((Number(s.created_at) || 0) - minCreated) / spanCreated;
    const jitter = seededUnitHash(`${seedKey}:${sid}`) * 1.15;

    const totalScore =
      gw * 1.65 +
      aw * 1.45 +
      playScore * 0.95 +
      (isFav ? 3.5 : 0) +
      (isRecent ? 1.2 : 0) +
      freshness * 2.1 +
      jitter -
      skipPen;

    return {
      song: s,
      sid,
      tabs,
      aKey,
      skipPen,
      freshness,
      totalScore,
      matchesFavGenre: tabs.some((t) => topGenres.includes(t)),
      matchesFavArtist: Boolean(aKey && topArtists.includes(aKey)),
      matchesDiscoveryGenre: tabs.some((t) => relatedGenreSet.has(t)),
    };
  });

  const targetCount = Math.min(20, catalog.length);
  const picked = [];
  const pickedIds = new Set();

  const pickFromPool = (pool, count, sortFn) => {
    let added = 0;
    const sorted = pool.slice().sort(sortFn);
    for (const item of sorted) {
      if (picked.length >= targetCount || added >= count) break;
      if (pickedIds.has(item.sid)) continue;
      pickedIds.add(item.sid);
      picked.push(item.song);
      added++;
    }
    return added;
  };

  if (coldStart) {
    // Cold-start balanced 40/25/20/15 across newest, popular genres, and discovery
    const qNew = Math.round(targetCount * 0.2);
    const remaining = targetCount - qNew;
    const newestFirst = scored.slice().sort((a, b) => (Number(b.song.created_at) || 0) - (Number(a.song.created_at) || 0) || b.sid - a.sid);
    pickFromPool(newestFirst, qNew, () => 0);
    // Pick evenly across genre tabs for remaining
    let round = 0;
    while (picked.length < targetCount && round < targetCount * 2) {
      const targetTab = GENRE_ORDER[round % GENRE_ORDER.length];
      const match = scored
        .filter((x) => !pickedIds.has(x.sid) && x.tabs.includes(targetTab))
        .sort((a, b) => b.totalScore - a.totalScore)[0];
      if (match) {
        pickedIds.add(match.sid);
        picked.push(match.song);
      }
      round++;
    }
    pickFromPool(scored, remaining, (a, b) => b.totalScore - a.totalScore);
    return {
      songs: picked,
      trackIds: picked.map((s) => Number(s.id)),
      breakdown: {
        favoriteGenresCount: 0,
        favoriteArtistsCount: 0,
        newlyAddedCount: Math.min(qNew, picked.length),
        discoveryCount: Math.max(0, picked.length - Math.min(qNew, picked.length)),
        topGenres: [],
        topArtists: [],
        coldStart: true,
      },
    };
  }

  // Filter out heavily skipped songs unless catalog is too small
  const nonSkipped = scored.filter((x) => x.skipPen < 6);
  const primaryPool = nonSkipped.length >= targetCount ? nonSkipped : scored;

  const qGenres = Math.round(targetCount * 0.40);   // 8 of 20
  const qArtists = Math.round(targetCount * 0.25);  // 5 of 20
  const qNew = Math.round(targetCount * 0.20);      // 4 of 20
  const qDiscovery = Math.max(0, targetCount - qGenres - qArtists - qNew); // 3 of 20

  const favoriteGenresCount = pickFromPool(
    primaryPool.filter((x) => x.matchesFavGenre),
    qGenres,
    (a, b) => b.totalScore - a.totalScore
  );

  const favoriteArtistsCount = pickFromPool(
    primaryPool.filter((x) => x.matchesFavArtist),
    qArtists,
    (a, b) => b.totalScore - a.totalScore
  );

  const newlyAddedCount = pickFromPool(
    primaryPool,
    qNew,
    (a, b) => (Number(b.song.created_at) || 0) - (Number(a.song.created_at) || 0) || b.sid - a.sid || b.totalScore - a.totalScore
  );

  const discoveryCount = pickFromPool(
    primaryPool.filter((x) => x.matchesDiscoveryGenre || !x.matchesFavGenre),
    qDiscovery,
    (a, b) => b.totalScore - a.totalScore
  );

  // Backfill any leftover slots if catalog or single bucket was sparse
  if (picked.length < targetCount) {
    pickFromPool(scored, targetCount - picked.length, (a, b) => b.totalScore - a.totalScore);
  }

  return {
    songs: picked,
    trackIds: picked.map((s) => Number(s.id)),
    breakdown: {
      favoriteGenresCount,
      favoriteArtistsCount,
      newlyAddedCount,
      discoveryCount,
      topGenres,
      topArtists,
      coldStart: false,
    },
  };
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

async function tgApiLocal(m, p, env, opts) {
  const timeoutMs = (opts && opts.timeoutMs) || 8000;
  const doCall = async (payload) => {
    const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + m, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
    });
    return await r.json();
  };
  let d = await doCall(p);
  if (!d.ok && p && p.reply_markup && Array.isArray(p.reply_markup.inline_keyboard)) {
    const hasStyled = p.reply_markup.inline_keyboard.some(
      (row) => Array.isArray(row) && row.some((b) => b && typeof b === 'object' && 'style' in b)
    );
    if (hasStyled) {
      const strippedKb = p.reply_markup.inline_keyboard.map((row) =>
        Array.isArray(row)
          ? row.map((b) => {
              if (!b || typeof b !== 'object') return b;
              const copy = Object.assign({}, b);
              delete copy.style;
              return copy;
            })
          : row
      );
      d = await doCall(Object.assign({}, p, {
        reply_markup: Object.assign({}, p.reply_markup, { inline_keyboard: strippedKb }),
      }));
    }
  }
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

const UNKNOWN_ARTIST_RE = /^(unknown(\s+artist)?|various(\s+artists)?|va|n\/a|none|ناشناس|نامشخص|неизвестен|неизвестный\s+исполнитель|فنان\s+غير\s+معروف)$/i;

const KNOWN_TRANSLIT_MAP = {
  'یاس': 'Yas', 'شایع': 'Shayea', 'هیچکس': 'Hichkas', 'پیشرو': 'Reza Pishro',
  'رضا پیشرو': 'Reza Pishro', 'حصین': 'Ho3ein', 'تتلو': 'Amir Tataloo', 'امیر تتلو': 'Amir Tataloo',
  'محسن چاوشی': 'Mohsen Chavoshi', 'محسن یگانه': 'Mohsen Yeganeh', 'شادمهر': 'Shadmehr Aghili',
  'شادمهر عقیلی': 'Shadmehr Aghili', 'سیاوش قمیشی': 'Siavash Ghomayshi', 'هایده': 'Hayedeh',
  'ابی': 'Ebi', 'داریوش': 'Dariush', 'معین': 'Moein', 'گوگوش': 'Googoosh',
  'بهرام': 'Bahram', 'علی سورنا': 'Ali Sorena', 'زدبازی': 'Zedbazi', 'مهراد هیدن': 'Mehrad Hidden',
  'پوبون': 'Poobon', 'سوگند': 'Sogand', 'سپهر خلسه': 'Sepehr Khalse', 'رضا بهرام': 'Reza Bahram',
  'علی یاسینی': 'Ali Yasini', 'بهنام بانی': 'Behnam Bani', 'ماکان بند': 'Macan Band',
  'فرزاد فرزین': 'Farzad Farzin', 'سیروان خسروی': 'Sirvan Khosravi', 'عرفان طهماسبی': 'Erfan Tahmasbi',
  'مهستی': 'Mahasti', 'حمیرا': 'Homeyra', 'سیاوش شمس': 'Siavash Shams', 'شکیلا': 'Shakila',
  'شهرام شبپره': 'Shahram Shabpareh', 'منصور': 'Mansour', 'اندی': 'Andy', 'عارف': 'Aref',
  'فریدون فروغی': 'Fereydoon Foroughi', 'فرهاد مهراد': 'Farhad Mehrad', 'همایون شجریان': 'Homayoun Shajarian',
  'محمدرضا شجریان': 'Mohammadreza Shajarian', 'علیرضا قربانی': 'Alireza Ghorbani', 'سالار عقیلی': 'Salar Aghili',
  'چارتار': 'Chaartaar', 'پالت': 'Pallett', 'تیک تاک': 'Tik Taak', 'اپیکور': 'EpiCure',
  'وانتونز': 'The Wantons', 'خلوت': 'Amir Khalvat', 'بهزاد لیتو': 'Behzad Leito', 'سیجل': 'Sijal',
  'سهراب ام جی': 'Sohrab MJ', 'علیرضا جی جی': 'Alireza JJ', 'کاغذ': 'Kaghaz', 'صادق': 'Sadegh',
  'عمرو دیاب': 'Amr Diab', 'فيروز': 'Fairuz', 'فیروز': 'Fairuz', 'نانسي عجرم': 'Nancy Ajram',
  'نانسی عجرم': 'Nancy Ajram', 'تامر حسني': 'Tamer Hosny', 'تامر حسنی': 'Tamer Hosny',
  'إليسا': 'Elissa', 'الیسا': 'Elissa', 'شيرين': 'Sherine', 'شیرین': 'Sherine',
  'کاظم الساهر': 'Kadim Al Sahir', 'كاظم الساهر': 'Kadim Al Sahir', 'ويجز': 'Wegz', 'ویجز': 'Wegz',
};

const FA_TRANSLIT_CHAR_MAP = {
  ا: 'a', آ: 'a', أ: 'a', إ: 'e', ب: 'b', پ: 'p', ت: 't', ث: 's', ج: 'j', چ: 'ch',
  ح: 'h', خ: 'kh', د: 'd', ذ: 'z', ر: 'r', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's',
  ض: 'z', ط: 't', ظ: 'z', ع: 'a', غ: 'gh', ف: 'f', ق: 'gh', ک: 'k', گ: 'g', ل: 'l',
  م: 'm', ن: 'n', و: 'o', ه: 'h', ی: 'i', ئ: 'y', ة: 'h', ى: 'a', ء: '',
};

const RU_TRANSLIT_CHAR_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
};

const MODIFIED_SPEED_RE = /\b(?:sped\s*up|speed\s*up|super\s*slowed|ultra\s*slowed|slowed(?:\s*[+&]\s*reverb)?|nightcore|8d\s*audio|8d|chopped(?:\s*(?:and|&)\s*screwed)?|pitched(?:\s*(?:up|down))?|bass\s*boosted|tiktok\s*version)\b/i;
const LYRICS_STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'and', 'or', 'by', 'is', 'it', 'my', 'me',
  'lil', 'dj', 'mc', 'mr', 'ms', 'dr', 'el', 'la', 'al', 'vs', 'ft', 'feat',
]);
const JUNK_CANDIDATE_RE = /\b(?:karaoke|instrumental\s*(?:version|mix)?|piano\s*cover|guitar\s*cover|violin\s*cover|lullaby|music\s*box|ringtone|8-?bit|tribute\s*to|originally\s*performed\s*by)\b/i;

export function extractSongVariantInfo(rawArtist, rawTitle) {
  const combined = String(rawArtist || '') + ' ' + String(rawTitle || '');
  const titleText = String(rawTitle || '');
  const hasVariantMarker = /\b(?:remix|radio\s*edit|extended\s*(?:mix|version)|club\s*mix|edit|bootleg|mashup|rework|flip|version|mix|live)\b/i.test(combined) || /\([^)]{2,}\)/.test(titleText);
  return {
    // Remix/edit titles may still use the original track's synced lyric source;
    // their timing is proportionally adjusted only when the duration ratio is plausible.
    isModifiedSpeed: MODIFIED_SPEED_RE.test(combined) || hasVariantMarker,
    wantsInstrumental: /\b(?:instrumental|karaoke|acoustic|piano|cover|lofi)\b/i.test(combined),
  };
}

export function normalizeLyricsText(s) {
  return String(s || '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[\u200b\u200d\ufeff\u064B-\u065F\u0670]/g, '')
    .replace(/[\u200c\u200f\u200e]/g, ' ')
    .replace(/@[a-zA-Z0-9_]+/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\s*[\(\[][^\)\]]*(?:feat|ft\.?|featuring|with|remix|super\s*slowed|ultra\s*slowed|slowed|reverb|sped\s*up|speed\s*up|nightcore|edit|prod\.?|version|ver\.|official|audio|video|lyrics?|explicit|clean|deluxe|remaster(?:ed)?|bonus\s*track|radio|tiktok|live|session|8d|bass\s*boosted|chopped|pitched|320|256|128|mp3|flac)[^\)\]]*[\)\]]/gi, ' ')
    .replace(/\s+\b(?:feat\.?|ft\.?|featuring)\s+.+$/gi, ' ')
    .replace(/\s*[-–—]\s*(?:official\s*(?:music\s*)?(?:video|audio)|lyrics?|hd|4k|sped\s*up|speed\s*up|super\s*slowed|ultra\s*slowed|slowed(?:\s*[+&]\s*reverb)?|nightcore|remix|radio\s*edit|explicit|clean|remaster(?:ed)?|live|acoustic)\b.*$/gi, ' ')
    .replace(/\s*\b(?:320|128|256)\s*(?:kbps)?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeArtistTitle(rawArtist, rawTitle) {
  let cleanArtist = normalizeLyricsText(rawArtist)
    .replace(/\s*(?:[,&×]|(?:\s+(?:x|vs\.?|feat\.?|ft\.?|featuring|with)\s+))\s*.*$/i, '')
    .trim();
  if (UNKNOWN_ARTIST_RE.test(cleanArtist)) cleanArtist = '';
  let cleanTitle = normalizeLyricsText(rawTitle);
  const sepMatch = cleanTitle.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (sepMatch) {
    const left = sepMatch[1].trim();
    const right = sepMatch[2].trim();
    if (left && right) {
      if (!cleanArtist) {
        if (!/remix|slowed|speed|sped|version|edit|live|instrumental|reverb|nightcore/i.test(right)) {
          cleanArtist = left.replace(/\s*(?:[,&×]|(?:\s+(?:x|vs\.?|feat\.?|ft\.?|featuring|with)\s+))\s*.*$/i, '').trim();
          cleanTitle = right;
        } else {
          cleanTitle = left;
        }
      } else if (
        left.toLowerCase().includes(cleanArtist.toLowerCase()) ||
        cleanArtist.toLowerCase().includes(left.toLowerCase())
      ) {
        cleanTitle = right;
      } else if (/remix|slowed|speed|sped|version|edit|live|instrumental|reverb|nightcore/i.test(right)) {
        cleanTitle = left;
      }
    }
  }
  if (UNKNOWN_ARTIST_RE.test(cleanArtist)) cleanArtist = '';
  return { artist: cleanArtist, title: cleanTitle || normalizeLyricsText(rawTitle) };
}

export function translitToLatin(txt) {
  const tr = String(txt || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim();
  if (!tr) return '';
  if (KNOWN_TRANSLIT_MAP[tr]) return KNOWN_TRANSLIT_MAP[tr];
  const words = tr.split(/\s+/).map((w) => {
    if (KNOWN_TRANSLIT_MAP[w]) return KNOWN_TRANSLIT_MAP[w];
    let out = '';
    for (const ch of w) {
      const low = ch.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(FA_TRANSLIT_CHAR_MAP, ch)) out += FA_TRANSLIT_CHAR_MAP[ch];
      else if (Object.prototype.hasOwnProperty.call(RU_TRANSLIT_CHAR_MAP, low)) out += RU_TRANSLIT_CHAR_MAP[low];
      else out += ch;
    }
    return out;
  });
  return words.join(' ').replace(/\s+/g, ' ').trim();
}

function escapeRegExpLyrics(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenizeCompare(str, dropStopWords = false) {
  const tokens = String(str || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((tk) => tk.length >= 2);
  if (!dropStopWords) return tokens;
  const meaningful = tokens.filter((tk) => !LYRICS_STOP_WORDS.has(tk));
  return meaningful.length > 0 ? meaningful : tokens;
}

function skeletonCompare(str) {
  return translitToLatin(str)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/[aeiouy]+/g, '');
}

function computeTextMatchRatio(target, candidate) {
  const nt = String(target || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const nc = String(candidate || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!nt || !nc) return 0;
  if (nt === nc) return 1.0;

  // Meaningful non-stopword token comparison prevents "The Weeknd" matching "The Neighbourhood"
  // or "In the House" matching "In the End".
  const ttMean = tokenizeCompare(nt, true);
  const ctMean = new Set(tokenizeCompare(nc, true));
  if (ttMean.length > 0 && ctMean.size > 0) {
    let hit = 0;
    for (const tok of ttMean) {
      if (ctMean.has(tok)) hit++;
    }
    if (hit === 0) {
      const stOnly = skeletonCompare(target);
      const scOnly = skeletonCompare(candidate);
      if (stOnly.length >= 5 && scOnly.length >= 5 && stOnly === scOnly) return 0.72;
      return 0;
    }
    const tokenRatio = hit / Math.max(ttMean.length, ctMean.size);
    if (tokenRatio >= 0.85) return tokenRatio;
    // Word-boundary whole phrase match when all meaningful tokens of shorter phrase appear inside longer
    if (nt.length >= 4 && new RegExp('(?:^|\\s)' + escapeRegExpLyrics(nt) + '(?:\\s|$)').test(nc)) {
      return Math.max(tokenRatio, 0.86);
    }
    if (nc.length >= 4 && new RegExp('(?:^|\\s)' + escapeRegExpLyrics(nc) + '(?:\\s|$)').test(nt)) {
      return Math.max(tokenRatio, 0.84);
    }
    return tokenRatio;
  }

  const tt = tokenizeCompare(nt, false);
  const ct = new Set(tokenizeCompare(nc, false));
  if (tt.length > 0 && ct.size > 0) {
    let hit = 0;
    for (const tok of tt) {
      if (ct.has(tok)) hit++;
    }
    if (hit > 0) return hit / Math.max(tt.length, ct.size);
  }
  const st = skeletonCompare(target);
  const sc = skeletonCompare(candidate);
  if (st.length >= 4 && sc.length >= 4 && (sc.includes(st) || st.includes(sc))) {
    return 0.65;
  }
  return 0;
}

export function scaleLrcTimestamps(lrcText, targetDuration, sourceDuration) {
  const txt = String(lrcText || '');
  const td = Number(targetDuration) || 0;
  const sd = Number(sourceDuration) || 0;
  if (!txt || td <= 15 || sd <= 15) return txt;
  const ratio = td / sd;
  if (Math.abs(td - sd) < 4 || ratio < 0.55 || ratio > 1.65) return txt;
  return txt.replace(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g, (_, mStr, sStr, msStr) => {
    const m = parseInt(mStr, 10) || 0;
    const s = parseInt(sStr, 10) || 0;
    const ms = msStr ? parseInt((msStr + '000').slice(0, 3), 10) : 0;
    const origSec = m * 60 + s + ms / 1000;
    const scaled = Math.max(0, origSec * ratio);
    const nm = Math.floor(scaled / 60);
    const rem = scaled - nm * 60;
    const ns = Math.floor(rem);
    const nh = Math.min(99, Math.round((rem - ns) * 100));
    return '[' + String(nm).padStart(2, '0') + ':' + String(ns).padStart(2, '0') + '.' + String(nh).padStart(2, '0') + ']';
  });
}

export function getLrcMaxTimestampSec(lrcText) {
  const lineRe = /^((?:\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\])+)\s*(.*)$/;
  const tsRe = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  let maxT = 0;
  let maxAny = 0;
  const lines = String(lrcText || '').split(/\r?\n/);
  for (const rawLine of lines) {
    const lm = rawLine.trim().match(lineRe);
    if (!lm) continue;
    const hasBody = lm[2].trim().length > 0;
    let m;
    tsRe.lastIndex = 0;
    while ((m = tsRe.exec(lm[1])) !== null) {
      const sec = (parseInt(m[1], 10) || 0) * 60 + (parseInt(m[2], 10) || 0) + (m[3] ? parseInt((m[3] + '000').slice(0, 3), 10) / 1000 : 0);
      if (sec > maxAny) maxAny = sec;
      if (hasBody && sec > maxT) maxT = sec;
    }
  }
  return maxT > 0 ? maxT : maxAny;
}

export function computeServerLinesHash(lines) {
  let h1 = 5381 >>> 0;
  let h2 = 2166136261 >>> 0;
  const arr = Array.isArray(lines) ? lines : [];
  for (let i = 0; i < arr.length; i++) {
    const s = String(arr[i] || '').trim();
    for (let j = 0; j < s.length; j++) {
      const ch = s.charCodeAt(j);
      h1 = (((h1 << 5) + h1) ^ ch) >>> 0;
      h2 = Math.imul(h2 ^ ch, 16777619) >>> 0;
    }
    h1 = (h1 ^ 10) >>> 0;
    h2 = Math.imul(h2 ^ 10, 16777619) >>> 0;
  }
  return arr.length + '_' + h1.toString(36) + '_' + h2.toString(36);
}

export function scoreLyricsCandidate(targetArtist, targetTitle, targetDuration, candArtist, candTitle, candDuration, opts = {}) {
  const caLow = String(candArtist || '').toLowerCase();
  const ctLow = String(candTitle || '').toLowerCase();
  if (/genius\s*(english\s*)?(translations?|romanizations?)|traducciones|traduções/i.test(caLow)) return -999;
  if (/\((?:english|spanish|arabic|persian|russian|romanized)\s+translat/i.test(ctLow)) return -999;
  if (/\b(?:tracklist|discography|album\s*art|credits|liner\s*notes)\b/i.test(ctLow)) return -999;
  const allowDurationShift = Boolean(opts && opts.allowDurationShift);
  const wantsInstrumental = Boolean(opts && opts.wantsInstrumental);
  if (!wantsInstrumental && (JUNK_CANDIDATE_RE.test(caLow) || JUNK_CANDIDATE_RE.test(ctLow))) return -999;

  const td = Number(targetDuration) || 0;
  const cd = Number(candDuration) || 0;
  if (!allowDurationShift && td > 0 && cd > 0 && Math.abs(td - cd) > 22) return -999;
  if (allowDurationShift && td > 15 && cd > 15) {
    const spdRatio = td / cd;
    if (spdRatio < 0.55 || spdRatio > 1.65) return -999;
  }

  const cleanCandTitle = normalizeLyricsText(candTitle);
  const cleanCandArtist = normalizeLyricsText(candArtist);
  const cleanCandArtistPrimary = cleanCandArtist
    .replace(/\s*(?:[,&×]|(?:\s+(?:x|vs\.?|feat\.?|ft\.?|featuring|with)\s+))\s*.*$/i, '')
    .trim();
  const titleRatio = Math.max(
    computeTextMatchRatio(targetTitle, cleanCandTitle),
    computeTextMatchRatio(translitToLatin(targetTitle), translitToLatin(cleanCandTitle))
  );
  if (titleRatio < 0.48) return -999;

  let score = titleRatio * 64;
  const cleanTgtArtist = targetArtist && !UNKNOWN_ARTIST_RE.test(targetArtist) ? targetArtist : '';
  if (cleanTgtArtist) {
    const artistRatio = Math.max(
      computeTextMatchRatio(cleanTgtArtist, cleanCandArtist),
      computeTextMatchRatio(cleanTgtArtist, cleanCandArtistPrimary),
      computeTextMatchRatio(translitToLatin(cleanTgtArtist), translitToLatin(cleanCandArtist)),
      computeTextMatchRatio(translitToLatin(cleanTgtArtist), translitToLatin(cleanCandArtistPrimary))
    );
    if (artistRatio >= 0.45) {
      score += artistRatio * 46;
    } else {
      return -999;
    }
  } else if (titleRatio < 0.85) {
    return -999;
  }
  if (!allowDurationShift && td > 0 && cd > 0) {
    const diff = Math.abs(td - cd);
    if (diff <= 1.5) score += 32;
    else if (diff <= 3.5) score += 24;
    else if (diff <= 6.5) score += 12;
    else if (diff <= 10.5) score += 2;
    else score -= 22;
  }
  return Math.round(score);
}

function cleanTranslatedLineArtifact(s) {
  let str = String(s || '');
  // Remove unrelated UI/search-site artifacts even when inserted mid-line.
  str = str.replace(/(?:دانلود\s*(?:فیلم|آهنگ)|زیرنویس\s*فارسی|download\s*(?:the\s*)?(?:movie|film|song)|free\s+download|watch\s+now)/gi, ' ');
  str = str.replace(/^(?:ترجمه\s*:?)\s*/gi, '');
  return str
    .replace(/^(?:\[?\d+\]?\s*\|\|\|\s*|\[\s*#\d+\s*\]\s*|【\s*\d+\s*】\s*)/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function parseTranslatedLinesOutput(rawOut, expectedCount) {
  const out = new Array(Math.max(0, Number(expectedCount) || 0)).fill('');
  const txt = String(rawOut || '').trim();
  if (!txt || out.length === 0) return out;

  // 1) Try JSON object or array first (Workers AI json_schema / markdown code block)
  const strippedFence = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const jsonCandidates = [strippedFence];
  const objMatch = strippedFence.match(/\{[\s\S]*\}/);
  if (objMatch) jsonCandidates.push(objMatch[0]);
  const arrMatch = strippedFence.match(/\[[\s\S]*\]/);
  if (arrMatch) jsonCandidates.push(arrMatch[0]);
  for (const jc of jsonCandidates) {
    try {
      const parsed = JSON.parse(jc);
      const arr = Array.isArray(parsed)
        ? parsed
        : (parsed && Array.isArray(parsed.translations) ? parsed.translations : null);
      if (arr && arr.length > 0) {
        for (let i = 0; i < out.length && i < arr.length; i++) {
          if (arr[i] != null) out[i] = cleanTranslatedLineArtifact(arr[i]);
        }
        if (out.some(Boolean)) return out;
      }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const entries = Object.entries(parsed).filter(([k]) => /^\d+$/.test(k));
        if (entries.length > 0) {
          const keys = entries.map(([k]) => parseInt(k, 10));
          const hasZero = keys.includes(0);
          const minK = Math.min(...keys);
          const maxK = Math.max(...keys);
          const oneBased = !hasZero && minK >= 1 && maxK <= out.length;
          for (const [k, v] of entries) {
            const targetIdx = oneBased ? parseInt(k, 10) - 1 : parseInt(k, 10);
            if (targetIdx >= 0 && targetIdx < out.length && v != null && !out[targetIdx]) {
              out[targetIdx] = cleanTranslatedLineArtifact(v);
            }
          }
          if (out.some(Boolean)) return out;
        }
      }
    } catch (e) {}
  }

  // 1b) Partial JSON array recovery if model truncated mid-JSON
  if (/^\s*\{?\s*"?translations"?\s*:/i.test(strippedFence) || /^\s*\[/.test(strippedFence)) {
    const arrBodyMatch = strippedFence.match(/"translations"\s*:\s*\[([\s\S]*)/i) || strippedFence.match(/^\s*\[([\s\S]*)/);
    if (arrBodyMatch) {
      const strRe = /"((?:\\.|[^"\\])*)"/g;
      let sm;
      let idxPos = 0;
      while ((sm = strRe.exec(arrBodyMatch[1])) !== null && idxPos < out.length) {
        try {
          const decoded = JSON.parse('"' + sm[1] + '"');
          const cleaned = cleanTranslatedLineArtifact(decoded);
          if (cleaned) out[idxPos] = cleaned;
        } catch (e) {
          const cleaned = cleanTranslatedLineArtifact(sm[1].replace(/\\"/g, '"'));
          if (cleaned) out[idxPos] = cleaned;
        }
        idxPos++;
      }
      if (out.some(Boolean)) return out;
    }
  }

  // 2) Indexed lines: supports 0|||text, [0]|||text, 【0】 text, 0: text, and 1-based lists
  const lines = strippedFence.split(/\r?\n/);
  const pairs = [];
  for (const rawLine of lines) {
    const ln = rawLine.trim();
    if (!ln) continue;
    const pipeMatch = ln.match(/^\[?(\d+)\]?\s*\|\|\|\s*(.+)$/);
    if (pipeMatch) {
      pairs.push({ idx: parseInt(pipeMatch[1], 10), text: cleanTranslatedLineArtifact(pipeMatch[2]) });
      continue;
    }
    const markerMatch = ln.match(/^(?:【\s*(\d+)\s*】|\[\s*#?(\d+)\s*\])\s*(.+)$/);
    if (markerMatch) {
      pairs.push({ idx: parseInt(markerMatch[1] || markerMatch[2], 10), text: cleanTranslatedLineArtifact(markerMatch[3]) });
      continue;
    }
    const colonMatch = ln.match(/^(\d+)\s*[:.)\-]\s+(.+)$/);
    if (colonMatch) {
      pairs.push({
        idx: parseInt(colonMatch[1], 10),
        text: cleanTranslatedLineArtifact(colonMatch[2].replace(/^["']|["']$/g, '')),
      });
    }
  }
  if (pairs.length > 0) {
    const hasZero = pairs.some((p) => p.idx === 0);
    const minIdx = Math.min(...pairs.map((p) => p.idx));
    const maxIdx = Math.max(...pairs.map((p) => p.idx));
    const oneBased = !hasZero && minIdx >= 1 && maxIdx <= out.length;
    for (const p of pairs) {
      const targetIdx = oneBased ? p.idx - 1 : p.idx;
      if (targetIdx >= 0 && targetIdx < out.length && !out[targetIdx]) {
        out[targetIdx] = p.text;
      }
    }
    if (out.some(Boolean)) return out;
  }

  // 3) Plain unnumbered lines fallback (skip JSON scaffolding lines)
  const plainLines = lines
    .filter((s) => !/^\s*(?:\{|\}|\[|\]|"translations"\s*:|```)/.test(s))
    .map((s) => cleanTranslatedLineArtifact(s.replace(/^\d+[.)\-:\s]+/, '').replace(/^["']|["'],?$/g, '')))
    .filter(Boolean);
  for (let i = 0; i < out.length && i < plainLines.length; i++) {
    out[i] = plainLines[i];
  }
  return out;
}

export function dedupeLyricsLines(rawLines) {
  const map = new Map();
  const unique = [];
  (Array.isArray(rawLines) ? rawLines : []).forEach((line, idx) => {
    const clean = String(line || '').trim();
    if (!clean) return;
    let entry = map.get(clean);
    if (!entry) {
      entry = { text: clean, indices: [] };
      map.set(clean, entry);
      unique.push(entry);
    }
    entry.indices.push(idx);
  });
  return unique;
}

const TARGET_SCRIPT_RE = {
  fa: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/,
  ar: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/,
  ru: /[\u0400-\u04FF]/,
  en: /[A-Za-z]/,
};

function isLikelyVocalizationText(value) {
  const tokens = String(value || '').toLowerCase().match(/[a-z]+/g) || [];
  if (tokens.length === 0 || tokens.length > 6) return false;
  const vocables = new Set(['oh', 'ooh', 'ah', 'eh', 'uh', 'ha', 'huh', 'hmm', 'mmm', 'la', 'na', 'yeah', 'hey', 'woo', 'whoa', 'gaga', 'gaho', 'doo', 'da', 'dum', 'bam']);
  return tokens.every((token) => vocables.has(token) || /([aeiou])\1{2,}/i.test(token));
}

function normalizeLyricIdentity(value) {
  return normalizeLyricsText(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

function translateKnownVocalization(value, targetLang) {
  const source = String(value || '').trim();
  const cleanedSource = source.replace(/\b(?:x\s*\d+|\d+\s*x)\b/gi, '').trim();
  const tokens = cleanedSource.toLowerCase().match(/[a-z]+/g) || [];
  if (!tokens.length || tokens.length > 12) return '';
  const maps = {
    fa: { yeah: 'آره', yea: 'آره', yep: 'آره', yup: 'آره', ya: 'آره', oh: 'اوه', ooh: 'اووه', ah: 'آه', eh: 'اِ', uh: 'اِ', hey: 'هی', huh: 'ها؟', hmm: 'هوم', mmm: 'هوم', la: 'لا', na: 'نا', woo: 'ووو', whoa: 'وای', ha: 'ها', gaga: 'گاگا', gaho: 'گَهو', doo: 'دو', da: 'دا', dum: 'دام', bam: 'بَم' },
    ar: { yeah: 'إيه', yea: 'إيه', yep: 'نعم', yup: 'نعم', ya: 'يا', oh: 'أوه', ooh: 'أوووه', ah: 'آه', eh: 'إيه', uh: 'آه', hey: 'هيه', huh: 'ها؟', hmm: 'همم', mmm: 'ممم', la: 'لا', na: 'نا', woo: 'ووو', whoa: 'واو', ha: 'ها', gaga: 'غاغا', gaho: 'غاهو', doo: 'دو', da: 'دا', dum: 'دام', bam: 'بام' },
    ru: { yeah: 'да', yea: 'да', yep: 'ага', yup: 'ага', ya: 'да', oh: 'ох', ooh: 'ууу', ah: 'ах', eh: 'э', uh: 'э', hey: 'эй', huh: 'а?', hmm: 'хм', mmm: 'ммм', la: 'ла', na: 'на', woo: 'ууу', whoa: 'ого', ha: 'ха', gaga: 'гага', gaho: 'гахо', doo: 'ду', da: 'да', dum: 'дам', bam: 'бам' },
    en: { yeah: 'yeah', yea: 'yeah', yep: 'yep', yup: 'yup', ya: 'ya', oh: 'oh', ooh: 'ooh', ah: 'ah', eh: 'eh', uh: 'uh', hey: 'hey', huh: 'huh', hmm: 'hmm', mmm: 'mmm', la: 'la', na: 'na', woo: 'woo', whoa: 'whoa', ha: 'ha', gaga: 'gaga', gaho: 'gaho', doo: 'doo', da: 'da', dum: 'dum', bam: 'bam' }
  };
  const map = maps[targetLang] || maps.fa;
  if (!tokens.every((token) => Object.prototype.hasOwnProperty.call(map, token))) return '';
  const translated = tokens.map((token) => map[token]);
  let idx = 0;
  return cleanedSource.replace(/[A-Za-z]+/g, () => translated[idx++] || '');
}

function shouldPreserveLyricText(value, songTitle, songArtist) {
  const lineKey = normalizeLyricIdentity(value);
  if (!lineKey) return false;
  const artistKey = normalizeLyricIdentity(songArtist);
  // Preserve a genuine standalone artist-name reference only. Common sung
  // interjections such as "yeah" are handled by translateKnownVocalization().
  if (artistKey && lineKey === artistKey) return true;
  return false;
}

export function expandClippedAndSlangText(text) {
  let out = String(text || '').replace(/[’‘]/g, "'");
  if (!out.trim()) return out;

  // Collapse sung stutters / cut-off syllable prefixes like "w-wait", "W-wait", "b-baby", "f-fuckin'"
  out = out.replace(/\b([A-Za-z])-\1([A-Za-z]{2,})/gi, '$1$2');
  out = out.replace(/\b([A-Za-z]{1,2})-\1([A-Za-z]{2,})/gi, '$1$2');

  // Preserve casing roughly while expanding common clipped/contracted lyric words
  const phraseRules = [
    [/\bi['’]?ma\b/gi, 'I am going to'],
    [/\bimma\b/gi, 'I am going to'],
    [/\bi['’]?mma\b/gi, 'I am going to'],
    [/\bgonna\b/gi, 'going to'],
    [/\bwanna\b/gi, 'want to'],
    [/\bgotta\b/gi, 'got to'],
    [/\btryna\b/gi, 'trying to'],
    [/\bfinna\b/gi, 'going to'],
    [/\boutta\b/gi, 'out of'],
    [/\bkinda\b/gi, 'kind of'],
    [/\bsorta\b/gi, 'sort of'],
    [/\blotta\b/gi, 'lot of'],
    [/\blemme\b/gi, 'let me'],
    [/\bgimme\b/gi, 'give me'],
    [/\bdunno\b/gi, "don't know"],
    [/\bain['’]?t\b/gi, 'is not'],
    [/\bwatchu\b/gi, 'what are you'],
    [/\bwhatcha\b/gi, 'what are you'],
    [/\bwhat['’]?cha\b/gi, 'what are you'],
    [/\bgotcha\b/gi, 'got you'],
    [/\bbetcha\b/gi, 'bet you'],
    [/\bcoulda\b/gi, 'could have'],
    [/\bwoulda\b/gi, 'would have'],
    [/\bshoulda\b/gi, 'should have'],
    [/\bmusta\b/gi, 'must have'],
    [/\bhafta\b/gi, 'have to'],
    [/\boughta\b/gi, 'ought to'],
    [/\bsupposta\b/gi, 'supposed to'],
    [/\bneedta\b/gi, 'need to'],
    [/\bc['’]?mon\b/gi, 'come on'],
    [/\by['’]all\b/gi, 'you all'],
    [/\byall\b/gi, 'you all'],
    [/(^|\s)['’]cause\b/gi, '$1because'],
    [/\bcuz\b/gi, 'because'],
    [/(^|\s)['’]bout\b/gi, '$1about'],
    [/(^|\s)['’]til\b/gi, '$1until'],
    [/\btil\b/gi, 'until'],
    [/(^|\s)['’]em\b/gi, '$1them'],
    [/(^|\s)['’]round\b/gi, '$1around'],
    [/(^|\s)['’]cross\b/gi, '$1across'],
    [/(^|\s)['’]fore\b/gi, '$1before'],
    [/\bo['’]er\b/gi, 'over'],
    [/\bev['’]ry\b/gi, 'every'],
    [/\bne['’]er\b/gi, 'never'],
    [/\blil['’]?(?=\s|$)/gi, 'little'],
    [/\bbrotha\b/gi, 'brother'],
    [/\bsista\b/gi, 'sister'],
    [/\bmothafucka\b/gi, 'motherfucker'],
    [/\bmotherfuckin['’]?\b/gi, 'motherfucking'],
    [/\bnigga\b/gi, 'nigga'],
    [/\bniggaz\b/gi, 'niggas'],
    [/\bya\b/gi, 'you'],
    [/(^|\s)n['’](?=\s|$)/gi, '$1and'],
    [/(^|\s)['’]n['’](?=\s|$)/gi, '$1and'],
  ];
  for (const [re, rep] of phraseRules) {
    out = out.replace(re, rep);
  }

  // Clipped -in' words where standard spelling drops trailing silent 'e' vs adds 'g'
  const silentEStems = {
    mak: 'making', tak: 'taking', com: 'coming', lov: 'loving', liv: 'living',
    giv: 'giving', hav: 'having', hid: 'hiding', rid: 'riding', slid: 'sliding',
    shin: 'shining', smok: 'smoking', mov: 'moving', los: 'losing', us: 'using',
    chok: 'choking', wak: 'waking', shak: 'shaking', bak: 'baking', fakin: 'faking',
    fak: 'faking', hat: 'hating', dat: 'dating', chas: 'chasing', rac: 'racing',
    danc: 'dancing', driv: 'driving', div: 'diving', surviv: 'surviving',
    bounc: 'bouncing', glidin: 'gliding', glid: 'gliding', smilin: 'smiling', smil: 'smiling',
    starin: 'staring', star: 'staring', car: 'caring', dar: 'daring',
    leav: 'leaving', believ: 'believing', breath: 'breathing', pleas: 'pleasing',
    teas: 'teasing', freez: 'freezing', squeez: 'squeezing',
    dy: 'dying', ly: 'lying', ty: 'tying',
  };
  out = out.replace(/\b([A-Za-z]{2,})in['’](?=\s|$|[,.;:!?…)"\]])/gi, (m, stem) => {
    const low = stem.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(silentEStems, low)) {
      return silentEStems[low];
    }
    return stem + 'ing';
  });

  // Clipped word endings missing apostrophe (nothin, somethin, everythin, anythin, fuckin, runnin)
  out = out.replace(/\b(noth|someth|everyth|anyth|fuck|motherfuck|muthafuck|bullshitt|runn|wait|walk|talk|look|think|feel|fall|call|ball|chill|kill|shoot|roll|hold|play|say|go|do|be|cry|fly|try|sleep|dream|scream|drink|smok|mak|tak|com|lov|liv|mov|giv|hav|rid|hid|slid|shin|los)in\b/gi, (m, stem) => {
    const low = stem.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(silentEStems, low)) return silentEStems[low];
    return stem + 'ing';
  });

  return out.replace(/\s{2,}/g, ' ').trim();
}

export function normalizeConversationalPersian(text) {
  let out = String(text || '').trim();
  if (!out) return '';

  // Phrase & pronoun-preposition natural spoken contractions (multi-word first)
  const phraseMap = [
    ['برای من', 'برام'],
    ['برای تو', 'برات'],
    ['برای او', 'براش'],
    ['برای ما', 'برامون'],
    ['برای شما', 'براتون'],
    ['برایشان', 'براشون'],
    ['برای آنها', 'براشون'],
    ['برای اونا', 'براشون'],
    ['به من', 'بهم'],
    ['به تو', 'بهت'],
    ['به او', 'بهش'],
    ['به ما', 'بهمون'],
    ['به شما', 'بهتون'],
    ['بهشان', 'بهشون'],
    ['به آنها', 'بهشون'],
    ['به اونا', 'بهشون'],
    ['از من', 'ازم'],
    ['از تو', 'ازت'],
    ['از او', 'ازش'],
    ['از ما', 'ازمون'],
    ['از شما', 'ازتون'],
    ['ازشان', 'ازشون'],
    ['از آنها', 'ازشون'],
    ['با من', 'باهام'],
    ['با تو', 'باهات'],
    ['با او', 'باهاش'],
    ['با ما', 'باهامون'],
    ['با شما', 'باهاتون'],
    ['باهاشون', 'باهاشون'],
    ['با آنها', 'باهاشون'],
    ['همه چیز', 'همه‌چی'],
    ['همه‌چیز', 'همه‌چی'],
    ['همه چی', 'همه‌چی'],
    ['هیچ چیز', 'هیچ‌چی'],
    ['هیچ‌چیز', 'هیچ‌چی'],
    ['یک چیز', 'یه چیز'],
    ['یک نفر', 'یه نفر'],
    ['یک بار', 'یه بار'],
    ['یک روز', 'یه روز'],
    ['یک شب', 'یه شب'],
    ['یک کم', 'یه کم'],
    ['یک ذره', 'یه ذره'],
    ['یک دنیا', 'یه دنیا'],
    ['چیز دیگری', 'چیز دیگه‌ای'],
    ['بار دیگر', 'یه بار دیگه'],
    ['این گونه', 'اینجوری'],
    ['اینگونه', 'اینجوری'],
    ['آن گونه', 'اونجوری'],
    ['آنگونه', 'اونجوری'],
    ['من را', 'منو'],
    ['تو را', 'تورو'],
    ['او را', 'اونو'],
    ['ما را', 'مارو'],
    ['شما را', 'شمارو'],
    ['آن را', 'اونو'],
    ['این را', 'اینو'],
    ['خود را', 'خودشو'],
    ['خودم را', 'خودمو'],
    ['خودت را', 'خودتو'],
    ['خودش را', 'خودشو'],
    ['همه را', 'همه رو'],
    ['چرا که', 'آخه'],
    ['زیرا که', 'آخه'],
    ['در حال حاضر', 'الان'],
    ['هم اکنون', 'همین الان'],
    ['تا زمانی که', 'تا وقتی که'],
    ['به خاطر اینکه', 'واسه اینکه'],
    ['به دلیل اینکه', 'واسه اینکه'],
    ['برای اینکه', 'واسه اینکه'],
    ['به هر حال', 'به هرحال'],
    ['آیا می‌دانی', 'می‌دونی'],
    ['آیا می‌توانی', 'می‌تونی'],
    ['آیا می‌خواهی', 'می‌خوای'],
  ];
  for (const [formal, spoken] of phraseMap) {
    if (out.includes(formal)) {
      out = out.replace(new RegExp('(?<![\\u0600-\\u06FF])' + escapeRegExpLyrics(formal) + '(?![\\u0600-\\u06FF])', 'g'), spoken);
    }
  }

  const verbAndWordMap = [
    ['نمی‌دانم', 'نمی‌دونم'], ['نمیدانم', 'نمی‌دونم'],
    ['می‌دانم', 'می‌دونم'], ['میدانم', 'می‌دونم'],
    ['نمی‌دانی', 'نمی‌دونی'], ['نمیدانی', 'نمی‌دونی'],
    ['می‌دانی', 'می‌دونی'], ['میدانی', 'می‌دونی'],
    ['نمی‌داند', 'نمی‌دونه'], ['نمیداند', 'نمی‌دونه'],
    ['می‌داند', 'می‌دونه'], ['میداند', 'می‌دونه'],
    ['می‌دانیم', 'می‌دونیم'], ['نمی‌دانیم', 'نمی‌دونیم'],
    ['می‌دانند', 'می‌دونن'], ['نمی‌دانند', 'نمی‌دونن'],
    ['بدانم', 'بدونم'], ['ندونم', 'ندونم'], ['بدانی', 'بدونی'], ['بداند', 'بدونه'],
    ['نمی‌خواهم', 'نمی‌خوام'], ['نمیخواهم', 'نمی‌خوام'],
    ['می‌خواهم', 'می‌خوام'], ['میخواهم', 'می‌خوام'],
    ['نمی‌خواهی', 'نمی‌خوای'], ['نمیخواهی', 'نمی‌خوای'],
    ['می‌خواهی', 'می‌خوای'], ['میخواهی', 'می‌خوای'],
    ['می‌خواهد', 'می‌خواد'], ['میخواهد', 'می‌خواد'],
    ['نمی‌خواهد', 'نمی‌خواد'], ['نمیخواهد', 'نمی‌خواد'],
    ['می‌خواهیم', 'می‌خوایم'], ['نمی‌خواهیم', 'نمی‌خوایم'],
    ['می‌خواهند', 'می‌خوان'], ['نمی‌خواهند', 'نمی‌خوان'],
    ['بخواهم', 'بخوام'], ['بخواهی', 'بخوای'], ['بخواهد', 'بخواد'],
    ['نمی‌توانم', 'نمی‌تونم'], ['نمیتوانم', 'نمی‌تونم'],
    ['می‌توانم', 'می‌تونم'], ['میتوانم', 'می‌تونم'],
    ['نمی‌توانی', 'نمی‌تونی'], ['نمیتوانی', 'نمی‌تونی'],
    ['می‌توانی', 'می‌تونی'], ['میتوانی', 'می‌تونی'],
    ['می‌تواند', 'می‌تونه'], ['نمی‌تواند', 'نمی‌تونه'],
    ['می‌توانیم', 'می‌تونیم'], ['نمی‌توانیم', 'نمی‌تونیم'],
    ['می‌توانند', 'می‌تونن'], ['نمی‌توانند', 'نمی‌تونن'],
    ['بتوانم', 'بتونم'], ['بتوانی', 'بتونی'], ['بتواند', 'بتونه'],
    ['نمی‌گویم', 'نمی‌گم'], ['نمیگویم', 'نمی‌گم'],
    ['می‌گویم', 'می‌گم'], ['میگویم', 'می‌گم'],
    ['می‌گویی', 'می‌گی'], ['نمی‌گویی', 'نمی‌گی'],
    ['نمی‌گوید', 'نمی‌گه'], ['می‌گوید', 'می‌گه'],
    ['می‌گویند', 'می‌گن'], ['نمی‌گویند', 'نمی‌گن'],
    ['بگویم', 'بگم'], ['نگویم', 'نگم'],
    ['بگویی', 'بگی'], ['نگویی', 'نگی'],
    ['بگوید', 'بگه'], ['نگوید', 'نگه'],
    ['نمی‌روم', 'نمی‌رم'], ['می‌روم', 'می‌رم'],
    ['می‌روی', 'می‌ری'], ['نمی‌روی', 'نمی‌ری'],
    ['می‌رود', 'می‌ره'], ['نمی‌رود', 'نمی‌ره'],
    ['می‌روند', 'می‌رن'], ['نمی‌روند', 'نمی‌رن'],
    ['بروم', 'برم'], ['نروم', 'نرم'],
    ['بروی', 'بری'], ['نروی', 'نری'],
    ['برود', 'بره'], ['نرود', 'نره'],
    ['می‌آیم', 'میام'], ['نمی‌آیم', 'نمیام'],
    ['می‌آید', 'میاد'], ['نمی‌آید', 'نمیاد'],
    ['می‌آیند', 'میان'], ['نمی‌آیند', 'نمیان'],
    ['بیایم', 'بیام'], ['بیاید', 'بیاد'],
    ['می‌گذارم', 'می‌ذارم'], ['میگذارم', 'می‌ذارم'],
    ['نمی‌گذارم', 'نمی‌ذارم'], ['نمیگذارم', 'نمی‌ذارم'],
    ['می‌گذارد', 'می‌ذاره'], ['می‌گذرد', 'می‌گذره'],
    ['بگذار', 'بذار'], ['بگذارم', 'بذارم'], ['نگذار', 'نذار'],
    ['نمی‌شود', 'نمی‌شه'], ['نمیشود', 'نمی‌شه'],
    ['می‌شود', 'می‌شه'], ['میشود', 'می‌شه'],
    ['بشود', 'بشه'], ['نشود', 'نشه'],
    ['می‌کند', 'می‌کنه'], ['میکند', 'می‌کنه'],
    ['نمی‌کند', 'نمی‌کنه'], ['نمیکند', 'نمی‌کنه'],
    ['می‌کنند', 'می‌کنن'], ['نمی‌کنند', 'نمی‌کنن'],
    ['بکند', 'بکنه'], ['نکند', 'نکنه'],
    ['می‌دهد', 'می‌ده'], ['میدهد', 'می‌ده'],
    ['نمی‌دهد', 'نمی‌ده'], ['می‌دهند', 'می‌دن'],
    ['بدهد', 'بده'], ['ندهد', 'نده'],
    ['می‌بینم', 'می‌بینم'], ['می‌بیند', 'می‌بینه'], ['می‌بینند', 'می‌بینن'],
    ['ببیند', 'ببینه'], ['نبیند', 'نبینه'],
    ['می‌مانم', 'می‌مونم'], ['می‌مانی', 'می‌مونی'], ['می‌ماند', 'می‌مونه'],
    ['نمی‌مانم', 'نمی‌مونم'], ['نمی‌ماند', 'نمی‌مونه'],
    ['بمانم', 'بمونم'], ['بمانی', 'بمونی'], ['بماند', 'بمونه'], ['بمان', 'بمون'],
    ['می‌فهمد', 'می‌فهمه'], ['نمی‌فهمد', 'نمی‌فهمه'],
    ['می‌سازد', 'می‌سازه'], ['می‌سوزد', 'می‌سوزه'],
    ['می‌گیرد', 'می‌گیره'], ['نمی‌گیرد', 'نمی‌گیره'],
    ['بگیرد', 'بگیره'], ['نگیرد', 'نگیره'],
    ['می‌برد', 'می‌بره'], ['می‌بارد', 'می‌باره'],
    ['می‌خورد', 'می‌خوره'], ['می‌افتد', 'می‌افته'],
    ['می‌زند', 'می‌زنه'], ['نمی‌زند', 'نمی‌زنه'],
    ['بزند', 'بزنه'], ['نزنم', 'نزنم'],
    ['می‌دارم', 'می‌دارم'], ['دارد', 'داره'], ['ندارد', 'نداره'],
    ['می‌باشد', 'هست'], ['نمی‌باشد', 'نیست'],
    ['باران', 'بارون'], ['خیابان', 'خیابون'], ['آسمان', 'آسمون'],
    ['میدان', 'میدون'], ['تکان', 'تکون'], ['نشون', 'نشون'], ['نشان', 'نشون'],
    ['پشیمان', 'پشیمون'], ['مهربان', 'مهربون'], ['دیوانه', 'دیوونه'],
    ['خانه', 'خونه'], ['شانه', 'شونه'], ['بهانه', 'بهونه'],
    ['دیگر', 'دیگه'], ['آنها', 'اونا'], ['اینها', 'اینا'],
    ['چگونه', 'چطور'], ['اکنون', 'الان'], ['زیرا', 'آخه'],
    ['کدام', 'کدوم'], ['تمام', 'تموم'], ['ارام', 'آروم'], ['آرام', 'آروم'],
  ];
  for (const [formal, spoken] of verbAndWordMap) {
    if (out.includes(formal)) {
      out = out.replace(new RegExp('(?<![\\u0600-\\u06FF])' + escapeRegExpLyrics(formal) + '(?![\\u0600-\\u06FF])', 'g'), spoken);
    }
  }

  // Convert standalone trailing formal " است" -> "ـه" when safe (not after ه/ا/و where ه works differently, keep readable)
  out = out.replace(/(?<=[\u0622-\u06CC])\s+است(?=$|[،.؟!…\s])/g, (m, offset, full) => {
    const prev = full.charAt(offset - 1);
    if (prev === 'ا' || prev === 'و') return 'ست';
    if (prev === 'ه' || prev === 'ی') return '‌ئه';
    return 'ه';
  });
  // Formal "اگر " -> "اگه " and "آیا " drop/cleanup at sentence start
  out = out.replace(/(^|\s)اگر(?=\s)/g, '$1اگه');
  out = out.replace(/(^|\s)آیا(?=\s)/g, '$1');
  // Formal object marker " را " -> " رو " when preceded by noun/pronoun
  out = out.replace(/([\u0600-\u06FF]{2,})\s+را(?=$|[،.؟!…\s])/g, '$1 رو');
  out = out.replace(/(^|\s)چه(?=\s+(?:می‌|نمی‌|ب|ن)?(?:خوا|گو|گ|دون|تون|شه|کن|ر|کار))/g, '$1چی');

  // Cleanse common leaked foreign tokens or broken machine-translation words
  out = out.replace(/\banlam\s*پیدا\s*(?:می‌?کنه|کرد|می‌?کند)/gi, 'معنی پیدا می‌کنه');
  out = out.replace(/\banlam\b/gi, 'معنی');
  out = out.replace(/\bmeaning\b/gi, 'معنی');
  out = out.replace(/\bsense\b/gi, 'معنی');
  out = out.replace(/(?:همه‌?چی|همه چیز)\s+داره\s+معنی\s+پیدا\s+می‌?کنه/g, 'همه‌چی داره جور درمیاد');

  return out.replace(/\s{2,}/g, ' ').trim();
}

export function normalizeKnownLyricTranslation(orig, translated, targetLang) {
  const source = String(orig || '').trim().replace(/[’‘]/g, "'");
  let output = String(translated || '').trim();
  const knownVocal = translateKnownVocalization(source, targetLang);
  if (knownVocal) return knownVocal;
  if (targetLang === 'fa') {
    const compactSource = source.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^i[' ]?m still standing$/.test(compactSource)) return 'من هنوز سرِ پام';
    if (/^yeah(?:\s+yeah){1,3}$/.test(compactSource)) return new Array((compactSource.match(/\byeah\b/g) || []).length).fill('آره').join('، ');
    if (/^oh(?:\s+oh){1,3}$/.test(compactSource)) return new Array((compactSource.match(/\boh\b/g) || []).length).fill('اوه').join('، ');
    if (/^hey(?:\s+hey){1,3}$/.test(compactSource)) return new Array((compactSource.match(/\bhey\b/g) || []).length).fill('هی').join('، ');
    if (/^guess\s+who(?:'s|\s+is)\s+back[?!.,…]*$/i.test(source)) return 'حدس بزن کی برگشته؟';
    if (/^guess\s+who(?:'s|\s+is)\s+back\s+again[?!.,…]*$/i.test(source)) return 'حدس بزن کی دوباره برگشته؟';
    if (/^guess\s+what[?!.,…]*$/i.test(source)) return 'حدس بزن چی؟';
    if (/^who'?s\s+back[?!.,…]*$/i.test(source)) return 'کی برگشته؟';
    if (/^back\s+again[?!.,…]*$/i.test(source)) return 'دوباره برگشته';
    if (/^things\s+(?:are\s+)?making\s+sense$/.test(compactSource)) return 'همه‌چی داره معنی پیدا می‌کنه';
    if (/^everything\s+(?:is\s+)?making\s+sense$/.test(compactSource)) return 'همه‌چی داره جور درمیاد';
    if (/^(?:it\s+)?makes\s+sense$/.test(compactSource)) return 'معنی می‌ده';
    if (/^(?:it\s+)?does\s*n[' ]?t\s+make\s+sense$/.test(compactSource)) return 'معنی نمیده';
    if (/^making\s+sense$/.test(compactSource)) return 'داره معنی پیدا می‌کنه';
    if (/\bguess\b/i.test(source) && /^گویی\b/.test(output)) {
      output = output.replace(/^گویی/, 'حدس بزن');
    }
    // Cleanse untranslated foreign words
    output = output.replace(/\banlam\s*پیدا\s*(?:می‌?کنه|کرد|می‌?کند)/gi, 'معنی پیدا می‌کنه');
    output = output.replace(/\banlam\b/gi, 'معنی');
    return normalizeConversationalPersian(output);
  }
  return output;
}

export function extractWorkersAiText(aiRes) {
  if (!aiRes) return '';
  if (typeof aiRes === 'string') return aiRes.trim();
  if (Array.isArray(aiRes)) return JSON.stringify(aiRes);
  if (aiRes.response !== undefined && aiRes.response !== null) {
    return typeof aiRes.response === 'string' ? aiRes.response.trim() : JSON.stringify(aiRes.response);
  }
  if (aiRes.result !== undefined && aiRes.result !== null) {
    if (typeof aiRes.result === 'string') return aiRes.result.trim();
    if (aiRes.result && typeof aiRes.result === 'object') {
      if (aiRes.result.response !== undefined && aiRes.result.response !== null) {
        return typeof aiRes.result.response === 'string'
          ? aiRes.result.response.trim()
          : JSON.stringify(aiRes.result.response);
      }
      if (Array.isArray(aiRes.result.translations)) return JSON.stringify(aiRes.result);
    }
    return JSON.stringify(aiRes.result);
  }
  if (Array.isArray(aiRes.translations)) return JSON.stringify(aiRes);
  if (Array.isArray(aiRes.choices) && aiRes.choices[0] && aiRes.choices[0].message && aiRes.choices[0].message.content != null) {
    const c = aiRes.choices[0].message.content;
    return typeof c === 'string' ? c.trim() : JSON.stringify(c);
  }
  if (typeof aiRes.translated_text === 'string') return aiRes.translated_text.trim();
  return '';
}

const LEFTOVER_ENGLISH_SLANG_RE = /(?:^|[\s"'(\[])(?:gonna|wanna|gotta|tryna|finna|outta|kinda|sorta|lotta|lemme|gimme|dunno|ain['’]?t|cuz|['’]cause|['’]bout|['’]til|['’]em|y['’]?all|whatcha|watchu|gotcha|coulda|woulda|shoulda|[a-z]{2,}in['’]|fuckin['’]?|nothin['’]?|somethin['’]?|everythin['’]?|runnin['’]?|waitin['’]?|bitch|shit|fuck|motherfucker|asshole|damn|yeah|baby|the|and|you|that|with|this|have|from|what|when|your|just|like|know|never|always|feel|love)(?=$|[\s"'.,!?…)\]])/i;
const STUTTER_WORD_RE = /\b([a-z])-\1[a-z]{2,}/i;

export function isValidTranslationText(orig, translated, targetLang, songTitle, songArtist) {
  const origStr = String(orig || '').trim();
  const trStr = String(translated || '').trim();
  if (!trStr) return false;
  if (trStr.toLowerCase() === origStr.toLowerCase() && (isLikelyVocalizationText(origStr) || shouldPreserveLyricText(origStr, songTitle, songArtist))) return true;
  if (/(?:دانلود\s*(?:فیلم|آهنگ)|زیرنویس\s*فارسی|download\s*(?:the\s*)?(?:movie|film|song)|free\s+download|watch\s+now|I cannot translate|I can't translate|I'm sorry|as an AI|explicit content|offensive language|نمی‌توانم ترجمه|امکان ترجمه|محتوای نامناسب|سانسور)/i.test(trStr)) {
    return false;
  }
  // Reject censored asterisk masking like f***, f*ck, s***, *** unless present in source
  if (!/\*/.test(origStr) && /(?:\*{2,}|[a-zA-Z\u0600-\u06FF]\*+[a-zA-Z\u0600-\u06FF]|[a-zA-Z\u0600-\u06FF]\*{2,}|\[censored\]|\[بوق\])/.test(trStr)) {
    return false;
  }
  if (!/\p{L}/u.test(origStr)) return true;

  const scriptRe = TARGET_SCRIPT_RE[targetLang];
  const allowedLetterScript = targetLang === 'ru'
    ? /[\p{Script=Cyrillic}\p{Script=Latin}]/u
    : (targetLang === 'fa' || targetLang === 'ar')
      ? /[\p{Script=Arabic}\p{Script=Latin}]/u
      : /\p{Script=Latin}/u;
  const translatedLetters = Array.from(trStr).filter((ch) => /\p{L}/u.test(ch));
  if (translatedLetters.some((ch) => !allowedLetterScript.test(ch))) return false;

  if (scriptRe && !scriptRe.test(trStr)) {
    if (shouldPreserveLyricText(origStr, songTitle, songArtist) || isLikelyVocalizationText(origStr)) {
      return true;
    }
    return false;
  }

  if (scriptRe && !scriptRe.test(origStr)) {
    const targetChars = (trStr.match(new RegExp(scriptRe.source, 'gu')) || []).length;
    const allLetters = (trStr.match(/\p{L}/gu) || []).length;
    const latinWords = trStr.match(/[A-Za-z][A-Za-z'’\-]*/g) || [];
    // Reject leftover untranslated English slang, clipped words, or foreign tokens like anlam inside target translation
    if (targetLang === 'fa' && /\banlam\b/i.test(trStr)) return false;
    if (targetLang !== 'en' && (LEFTOVER_ENGLISH_SLANG_RE.test(trStr) || latinWords.some((w) => STUTTER_WORD_RE.test(w)))) {
      return false;
    }
    if (origStr.length > 10 && targetChars < 2) return false;
    if (allLetters > 0 && (targetChars / allLetters) < 0.52) return false;
  }

  if (trStr.toLowerCase() === origStr.toLowerCase() && !(scriptRe && scriptRe.test(origStr))) return false;
  return true;
}

const ART_ALLOWED_HOST_SUFFIXES = ['mzstatic.com', 'dzcdn.net', 'scdn.co', 'images.genius.com'];

function normalizeArtworkUrl(rawUrl, size = 320) {
  let u;
  try { u = new URL(String(rawUrl || '').trim()); } catch (e) { return null; }
  if (u.protocol !== 'https:' || isBlockedArtHost(u.hostname)) return null;
  const host = u.hostname.toLowerCase();
  if (!ART_ALLOWED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith('.' + suffix))) return null;
  const px = Math.max(96, Math.min(800, Number(size) || 320));
  if (host.endsWith('mzstatic.com')) {
    u.pathname = u.pathname.replace(/\d{2,4}x\d{2,4}bb(?=\.)/i, `${px}x${px}bb`);
  } else if (host.endsWith('dzcdn.net')) {
    u.pathname = u.pathname.replace(/\d{2,4}x\d{2,4}(?=-)/i, `${px}x${px}`);
  }
  return u;
}

async function fetchArtworkResponse(rawUrl, size = 320) {
  const imageUrl = normalizeArtworkUrl(rawUrl, size);
  if (!imageUrl) return new Response('Invalid artwork source', { status: 400 });
  try {
    const upstream = await fetch(imageUrl.toString(), {
      headers: { Accept: 'image/avif,image/webp,image/*,*/*;q=0.7', 'User-Agent': 'Mozilla/5.0 GroveMusic/1.0' },
      signal: AbortSignal.timeout(6500),
      cf: { cacheTtl: 86400, cacheEverything: true }
    });
    if (!upstream.ok) return new Response('Artwork not found', { status: upstream.status === 404 ? 404 : 502 });
    const contentType = String(upstream.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) return new Response('Invalid artwork response', { status: 502 });
    const contentLength = Number(upstream.headers.get('content-length')) || 0;
    if (contentLength > 8 * 1024 * 1024) return new Response('Artwork too large', { status: 413 });
    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (e) {
    return new Response('Artwork temporarily unavailable', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}

async function lookupArtworkUrl(artist, title) {
  const query = [artist, title].map((x) => String(x || '').trim()).filter(Boolean).join(' ').slice(0, 240);
  if (!query) return null;
  try {
    const response = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=song&limit=1', {
      signal: AbortSignal.timeout(4500), headers: { Accept: 'application/json' }
    });
    if (response.ok) {
      const data = await response.json();
      const item = data && data.results && data.results[0];
      if (item && item.artworkUrl100) return String(item.artworkUrl100).replace(/\d{2,4}x\d{2,4}bb/i, '600x600bb');
    }
  } catch (e) {}
  try {
    const response = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(query) + '&limit=1', {
      signal: AbortSignal.timeout(4500), headers: { Accept: 'application/json' }
    });
    if (response.ok) {
      const data = await response.json();
      const item = data && data.data && data.data[0];
      const cover = item && item.album && (item.album.cover_xl || item.album.cover_big || item.album.cover_medium);
      if (cover) return String(cover);
    }
  } catch (e) {}
  return null;
}

export function inferAudioMimeFromPath(filePath, upstreamContentType) {
  const rawCt = String(upstreamContentType || '').split(';')[0].trim().toLowerCase();
  if (rawCt && rawCt.startsWith('audio/')) return rawCt;
  const p = String(filePath || '').split('?')[0].toLowerCase();
  if (p.endsWith('.mp3')) return 'audio/mpeg';
  if (p.endsWith('.m4a') || p.endsWith('.mp4') || p.endsWith('.m4b')) return 'audio/mp4';
  if (p.endsWith('.aac')) return 'audio/aac';
  if (p.endsWith('.ogg') || p.endsWith('.oga') || p.endsWith('.opus')) return 'audio/ogg';
  if (p.endsWith('.flac')) return 'audio/flac';
  if (p.endsWith('.wav')) return 'audio/wav';
  if (p.endsWith('.webm')) return 'audio/webm';
  if (rawCt && rawCt !== 'application/octet-stream' && rawCt !== 'binary/octet-stream') return rawCt;
  return 'audio/mpeg';
}

const TELEGRAM_FILE_PATH_CACHE = new Map();

async function getTelegramFilePath(fileId, env) {
  const key = String(fileId || '');
  if (!key) throw new Error('Missing Telegram file id');
  const now = Date.now();
  const cached = TELEGRAM_FILE_PATH_CACHE.get(key);
  if (cached && cached.expiresAt > now) return cached.path;
  if (typeof caches !== 'undefined' && caches && caches.default) {
    try {
      const cacheUrl = 'https://tg-path-cache.internal/' + encodeURIComponent(key);
      const match = await caches.default.match(cacheUrl);
      if (match) {
        const text = await match.text();
        if (text) {
          TELEGRAM_FILE_PATH_CACHE.set(key, { path: text, expiresAt: now + 45 * 60 * 1000 });
          return text;
        }
      }
    } catch (e) {}
  }
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const result = await tgApiLocal('getFile', { file_id: key }, env, { timeoutMs: 6500 });
      const path = result && result.result && result.result.file_path;
      if (!path) throw new Error('Telegram did not return file_path');
      TELEGRAM_FILE_PATH_CACHE.set(key, { path, expiresAt: now + 45 * 60 * 1000 });
      if (typeof caches !== 'undefined' && caches && caches.default) {
        try {
          const cacheUrl = 'https://tg-path-cache.internal/' + encodeURIComponent(key);
          await caches.default.put(cacheUrl, new Response(path, {
            headers: { 'Cache-Control': 'public, max-age=2700', 'Content-Type': 'text/plain' }
          }));
        } catch (e) {}
      }
      if (TELEGRAM_FILE_PATH_CACHE.size > 1200) {
        for (const [cacheKey, value] of TELEGRAM_FILE_PATH_CACHE) {
          if (!value || value.expiresAt <= now) TELEGRAM_FILE_PATH_CACHE.delete(cacheKey);
          if (TELEGRAM_FILE_PATH_CACHE.size <= 900) break;
        }
      }
      return path;
    } catch (error) {
      lastError = error;
      if (attempt >= 3) break;
      await new Promise((resolve) => setTimeout(resolve, [250, 650, 1400][attempt]));
    }
  }
  throw lastError || new Error('Telegram file lookup failed');
}

export async function handleMiniApp(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, x-gm-uid, x-gm-sig, x-gm-guest, x-telegram-init-data',
      },
    });
  }

  // Telegram's BotFather Main Mini App URL is often configured at the
  // workers.dev root. Serve the same shell at / as well as /app so the main
  // Telegram client does not land on the webhook's plain-text response.
  if (p === '/' || p === '/app' || p === '/app/') {
    return new Response(buildMiniAppHTML(), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // The HTML shell loads the actual client bundle from this path.
  if (p === '/app/app.js') {
    return new Response(buildMiniAppJS(), {
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (p !== '/api/app/art' && !p.startsWith('/audio/')) {
    try {
      await ensureMiniAppSchema(env);
    } catch (schemaErr) {
      if (p !== '/api/app/me') throw schemaErr;
    }
  }

  if (p === '/api/app/art' && req.method === 'GET') {
    const rawUrl = url.searchParams.get('url') || '';
    const size = Math.max(96, Math.min(800, Number.parseInt(url.searchParams.get('size') || '320', 10) || 320));
    return fetchArtworkResponse(rawUrl, size);
  }

  if (p === '/api/app/art-lookup' && req.method === 'GET') {
    const songId = Math.max(0, Number.parseInt(url.searchParams.get('id') || '0', 10) || 0);
    let artist = String(url.searchParams.get('artist') || '').trim().slice(0, 180);
    let title = String(url.searchParams.get('title') || '').trim().slice(0, 220);
    let existingArtwork = '';
    if (songId > 0) {
      try {
        const row = await env.MY_DB.prepare('SELECT artist,title,artwork_url FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(songId).first();
        if (row) {
          artist = String(row.artist || artist).trim();
          title = String(row.title || title).trim();
          existingArtwork = String(row.artwork_url || '').trim();
        }
      } catch (e) {}
    }
    if (existingArtwork) return fetchArtworkResponse(existingArtwork, Number.parseInt(url.searchParams.get('size') || '320', 10) || 320);
    const found = await lookupArtworkUrl(artist, title);
    if (!found) return new Response('Artwork not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } });
    if (songId > 0) {
      try {
        await env.MY_DB.prepare("UPDATE songs SET artwork_url=? WHERE rowid=? AND (artwork_url IS NULL OR trim(artwork_url)='')")
          .bind(found, songId).run();
      } catch (e) {}
    }
    return fetchArtworkResponse(found, Number.parseInt(url.searchParams.get('size') || '320', 10) || 320);
  }

  if (p.startsWith('/audio/')) {
    let fileId = '';
    try { fileId = decodeURIComponent(p.slice('/audio/'.length)); } catch (e) {}
    if (!fileId) return new Response('Missing file id', { status: 400 });
    const stSig = url.searchParams.get('st') || '';
    const stExp = Number.parseInt(url.searchParams.get('exp') || '0', 10) || 0;
    const stUid = url.searchParams.get('suid') || '';
    let streamAuthorized = await verifyAudioStreamToken(fileId, stUid, stExp, stSig, env && env.BOT_TOKEN);
    if (!streamAuthorized) {
      const authId = await resolveAuthenticatedUserId(req, null, url, env);
      if (authId) {
        if (isAdminUser(authId)) streamAuthorized = true;
        else {
          const chk = await checkChannelMembershipDetailed(authId, env);
          if (chk.member) streamAuthorized = true;
        }
      }
    }
    if (!streamAuthorized) {
      return json({ ok: false, error: 'STREAM_AUTH_REQUIRED' }, 403);
    }
    const range = req.headers.get('range');
    let skipRange = false;
    let resolvedFilePath = '';
    const fetchTelegramFile = async (forceRefresh) => {
      if (forceRefresh) {
        TELEGRAM_FILE_PATH_CACHE.delete(fileId);
        if (typeof caches !== 'undefined' && caches && caches.default) {
          try { caches.default.delete('https://tg-path-cache.internal/' + encodeURIComponent(fileId)); } catch (e) {}
        }
      }
      const filePath = await getTelegramFilePath(fileId, env);
      resolvedFilePath = filePath;
      const fileUrl = 'https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + filePath;
      const headers = {};
      if (range && !skipRange) headers.Range = range;
      // Only timeout waiting for upstream headers; never abort an active streaming body.
      let connectTimer = null;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (ctrl) {
        connectTimer = setTimeout(() => {
          try { ctrl.abort(); } catch (e) {}
        }, 15000);
      }
      const fetchOpts = {
        headers,
        signal: ctrl ? ctrl.signal : undefined,
        cf: {
          cacheEverything: true,
          cacheTtl: 604800,
        }
      };
      try {
        return await fetch(fileUrl, fetchOpts);
      } finally {
        if (connectTimer) clearTimeout(connectTimer);
      }
    };
    try {
      let upstream = null;
      let lastError = null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          upstream = await fetchTelegramFile(attempt === 2 && !skipRange);
          if ([400, 401, 403, 404].includes(upstream.status) && attempt < 3) {
            TELEGRAM_FILE_PATH_CACHE.delete(fileId);
            if (typeof caches !== 'undefined' && caches && caches.default) {
              try { caches.default.delete('https://tg-path-cache.internal/' + encodeURIComponent(fileId)); } catch (e) {}
            }
            try { if (upstream.body && upstream.body.cancel) await upstream.body.cancel(); } catch (e) {}
            continue;
          }
          if (upstream.status === 416 && range && !skipRange && attempt < 3) {
            skipRange = true;
            try { if (upstream.body && upstream.body.cancel) await upstream.body.cancel(); } catch (e) {}
            continue;
          }
          if ([429, 500, 502, 503, 504].includes(upstream.status) && attempt < 3) {
            try { if (upstream.body && upstream.body.cancel) await upstream.body.cancel(); } catch (e) {}
            await new Promise((resolve) => setTimeout(resolve, [300, 750, 1600][attempt]));
            continue;
          }
          break;
        } catch (error) {
          lastError = error;
          if (attempt >= 3) break;
          await new Promise((resolve) => setTimeout(resolve, [300, 750, 1600][attempt]));
        }
      }
      if (!upstream) throw lastError || new Error('Audio upstream unavailable');
      if (!upstream.ok && upstream.status !== 206) {
        try { if (upstream.body && upstream.body.cancel) await upstream.body.cancel(); } catch (e) {}
        const status = upstream.status === 404 || upstream.status === 416 ? upstream.status : (upstream.status === 429 ? 503 : 502);
        return new Response('Audio source temporarily unavailable', {
          status,
          headers: { 'Cache-Control': 'no-store', 'Retry-After': '2', 'Access-Control-Allow-Origin': '*' }
        });
      }
      const outHeaders = new Headers();
      for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
        const value = upstream.headers.get(name);
        if (value) outHeaders.set(name, value);
      }
      outHeaders.set('Content-Type', inferAudioMimeFromPath(resolvedFilePath, upstream.headers.get('content-type')));
      outHeaders.set('Accept-Ranges', 'bytes');
      outHeaders.set('Vary', 'Range');
      outHeaders.set('Access-Control-Allow-Origin', '*');
      outHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');
      outHeaders.set('Cache-Control', 'public, max-age=604800, s-maxage=604800, stale-while-revalidate=86400, immutable');
      outHeaders.set('X-Content-Type-Options', 'nosniff');
      return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
    } catch (e) {
      console.warn('Audio stream proxy failed:', e && e.message ? e.message : e);
      return new Response('Audio stream temporarily unavailable', {
        status: 503,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '2', 'Access-Control-Allow-Origin': '*' }
      });
    }
  }

  if (p === '/api/app/genres' && req.method === 'GET') {
    try {
      const totalRow = await env.MY_DB.prepare(
        'SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL'
      ).first();
      let genresVersion = '1';
      try {
        const verRow = await env.MY_DB.prepare("SELECT value FROM settings WHERE key='genres_version'").first();
        if (verRow && verRow.value) genresVersion = String(verRow.value);
      } catch (eVer) {}
      const genreResults = await Promise.all(GENRE_ORDER.map(async (key) => {
        const params = [];
        const where = buildGenreWhereClause(key, params);
        const row = await env.MY_DB.prepare(
          'SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL' + where
        ).bind(...params).first();
        return { key, count: Number(row && row.c) || 0 };
      }));
      return json({ ok: true, total: Number(totalRow && totalRow.c) || 0, genres: genreResults, genresVersion });
    } catch (e) {
      console.warn('Genre counts failed:', e && e.message ? e.message : e);
      return json({ ok: false, total: 0, genres: [], error: 'GENRES_QUERY_FAILED' }, 500);
    }
  }

  if (p === '/api/app/songs' && req.method === 'GET') {
    const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
    const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') || '30', 10) || 30));
    const sort = sanitizeSortMode(url.searchParams.get('sort'));
    const params = [];
    const genreWhere = buildGenreWhereClause(url.searchParams.get('genre') || 'all', params);
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
    let searchWhere = '';
    if (q) {
      searchWhere = " AND (lower(COALESCE(title, '')) LIKE ? OR lower(COALESCE(artist, '')) LIKE ?)";
      params.push('%' + q.toLowerCase() + '%', '%' + q.toLowerCase() + '%');
    }
    try {
      const where = ' WHERE file_id IS NOT NULL' + genreWhere + searchWhere;
      const totalRow = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs' + where).bind(...params).first();
      const { results } = await env.MY_DB.prepare(
        'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url, created_at ' +
        'FROM songs' + where + buildOrderByClause(sort) + ' LIMIT ? OFFSET ?'
      ).bind(...params, limit, offset).all();
      return json({
        ok: true,
        songs: results || [],
        total: Number(totalRow && totalRow.c) || 0,
        offset,
        limit,
      });
    } catch (e) {
      return json({ ok: false, songs: [], total: 0, error: 'SONGS_QUERY_FAILED' }, 500);
    }
  }

  if (p === '/api/app/songs/index' && req.method === 'GET') {
    const sort = sanitizeSortMode(url.searchParams.get('sort'));
    const params = [];
    const genreWhere = buildGenreWhereClause(url.searchParams.get('genre') || 'all', params);
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
    let searchWhere = '';
    if (q) {
      searchWhere = " AND (lower(COALESCE(title, '')) LIKE ? OR lower(COALESCE(artist, '')) LIKE ?)";
      params.push('%' + q.toLowerCase() + '%', '%' + q.toLowerCase() + '%');
    }
    try {
      const where = ' WHERE file_id IS NOT NULL' + genreWhere + searchWhere;
      const { results } = await env.MY_DB.prepare(
        'SELECT rowid AS id, created_at FROM songs' + where + buildOrderByClause(sort)
      ).bind(...params).all();
      const rows = results || [];
      const dates = resolveNewestAnchorDates(rows);
      const bulk = detectBulkMigrationBuckets(rows);
      const anchors = [];
      for (let i = 0; i < rows.length; i += 20) {
        anchors.push({
          offset: i,
          label: formatAnchorDateLabel(dates[i], rows[i] && rows[i].id, bulk),
        });
      }
      return json({ ok: true, total: rows.length, anchors, bulkBuckets: Array.from(bulk) });
    } catch (e) {
      return json({ ok: false, total: 0, anchors: [], bulkBuckets: [] }, 500);
    }
  }

  if (p === '/api/app/song' && req.method === 'GET') {
    const id = parseInt(url.searchParams.get('id') || '0', 10);
    if (!id) return json({ ok: false, error: 'INVALID_ID' }, 400);
    const access = await resolveSessionAccess(req, null, url, env);
    try {
      const song = await env.MY_DB.prepare(
        'SELECT rowid AS id, * FROM songs WHERE rowid=? AND file_id IS NOT NULL'
      ).bind(id).first();
      if (!song) return json({ ok: false, error: 'NOT_FOUND' }, 404);
      return json({ ok: true, song, accessState: access.accessState, isMember: access.isMember });
    } catch (e) {
      return json({ ok: false, error: 'SONG_QUERY_FAILED' }, 500);
    }
  }

  if (p === '/api/app/stream-token' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const songId = parseInt(String((body && body.songId) || url.searchParams.get('songId') || '0'), 10) || 0;
    const rawFileId = String((body && body.fileId) || url.searchParams.get('fileId') || '').trim();
    if (!songId && !rawFileId) return json({ ok: false, error: 'MISSING_SONG' }, 400);

    let song = null;
    try {
      if (songId > 0) {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(songId).first();
      } else if (rawFileId) {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id FROM songs WHERE file_id=?').bind(rawFileId).first();
      }
    } catch (e) {}
    if (!song || !song.file_id) return json({ ok: false, error: 'NOT_FOUND' }, 404);

    const access = await resolveSessionAccess(req, body, url, env);
    if (access.transient) {
      return json({
        ok: false,
        transient: true,
        error: 'TG_UNAVAILABLE',
        accessState: 'tg_unavailable',
        guestToken: access.guestToken || '',
      }, 503);
    }

    let guestPreview = null;
    if (!access.isMember) {
      const consumed = await consumeGuestPreviewTrack(access.sessionKey, Number(song.id) || songId, env);
      guestPreview = consumed.guestPreview;
      if (!consumed.allowed) {
        return json({
          ok: false,
          error: 'PREVIEW_LIMIT_REACHED',
          accessState: 'guest_preview',
          isMember: false,
          guestPreview,
          guestToken: access.guestToken || '',
          channelUsername: 'Grove_street_music',
          channelUrl: CHANNEL_URL,
        }, 403);
      }
    }

    const expSec = Math.floor(Date.now() / 1000) + 1800;
    const sig = await signAudioStreamToken(song.file_id, access.sessionKey, expSec, env && env.BOT_TOKEN);
    const streamUrl = '/audio/' + encodeURIComponent(song.file_id) +
      '?st=' + encodeURIComponent(sig) +
      '&exp=' + expSec +
      '&suid=' + encodeURIComponent(access.sessionKey);

    return json({
      ok: true,
      streamUrl,
      expiresAt: expSec,
      accessState: access.accessState,
      isMember: access.isMember,
      guestToken: access.guestToken || '',
      guestPreview,
    });
  }

  if (p === '/api/app/me' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const isManual = Boolean(body && body.manual);
    const access = await resolveSessionAccess(req, body, url, env, { bypassCache: isManual });
    if (access.transient) {
      return json({
        ok: false,
        transient: true,
        error: 'TG_UNAVAILABLE',
        accessState: 'tg_unavailable',
        isMember: false,
        isAdmin: false,
        userId: access.authId || '',
        guestToken: access.guestToken || '',
        channelUsername: 'Grove_street_music',
        channelUrl: CHANNEL_URL,
      }, 503);
    }
    const guestPreview = !access.isMember ? await getGuestPreviewStatus(access.sessionKey, env) : null;
    if (isManual && !access.isMember) {
      return json({
        ok: false,
        error: 'NOT_CHANNEL_MEMBER',
        accessState: 'guest_preview',
        isMember: false,
        isAdmin: false,
        userId: access.authId || '',
        guestToken: access.guestToken || '',
        guestPreview,
        channelUsername: 'Grove_street_music',
        channelUrl: CHANNEL_URL,
      }, 403);
    }
    const quota = access.authId && access.isMember ? await getUserDailyQuota(access.authId, env) : null;
    let notifyEnabled = false;
    if (access.authId && env && env.MY_DB) {
      try {
        const prefRow = await env.MY_DB.prepare('SELECT daily_mix_notify FROM user_preferences WHERE user_id=?').bind(String(access.authId)).first();
        notifyEnabled = Boolean(prefRow && Number(prefRow.daily_mix_notify) === 1);
      } catch (ePref) {}
    }
    return json({
      ok: true,
      userId: access.authId || '',
      isAdmin: access.isAdmin,
      isMember: access.isMember,
      accessState: access.accessState,
      guestToken: access.guestToken || '',
      guestPreview,
      quota,
      preferences: { dailyMixNotify: notifyEnabled },
      channelUsername: 'Grove_street_music',
      channelUrl: CHANNEL_URL,
    });
  }

  // ---- FEATURE 1: Cloud Playlists, Public Sharing, Discovery & Cloud Favorites ----
  const hydratePlaylistsForRows = async (playlistRows) => {
    const out = [];
    for (const pl of playlistRows || []) {
      const trRes = await env.MY_DB.prepare(
        'SELECT pt.position, pt.added_at, s.rowid AS id, s.file_id, s.title, s.artist, s.album, s.genre, s.channel_msg_id, s.artwork_url, s.source, s.owner_id, s.created_at ' +
        'FROM playlist_tracks pt JOIN songs s ON s.rowid = pt.song_id WHERE pt.playlist_id=? AND s.file_id IS NOT NULL ORDER BY pt.position ASC, pt.added_at ASC'
      ).bind(pl.id).all();
      const songs = (trRes && trRes.results) || [];
      out.push({
        id: pl.id,
        clientRef: pl.client_ref || '',
        ownerId: String(pl.owner_id || ''),
        name: pl.name,
        description: pl.description || '',
        visibility: pl.visibility === 'public' ? 'public' : 'private',
        shareToken: pl.share_token || '',
        playCount: Number(pl.play_count) || 0,
        isFeatured: Boolean(Number(pl.is_featured)),
        trackCount: songs.length,
        createdAt: Number(pl.created_at) || 0,
        updatedAt: Number(pl.updated_at) || 0,
        songs,
      });
    }
    return out;
  };

  if (p === '/api/app/playlists' && req.method === 'GET') {
    const gate = await requireChannelMember(req, null, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    try {
      const plRes = await env.MY_DB.prepare(
        'SELECT * FROM playlists WHERE owner_id=? ORDER BY updated_at DESC, created_at DESC'
      ).bind(ownerId).all();
      const playlists = await hydratePlaylistsForRows(plRes && plRes.results);
      return json({ ok: true, playlists });
    } catch (e) {
      return json({ ok: false, error: 'PLAYLISTS_QUERY_FAILED' }, 500);
    }
  }

  if (p === '/api/app/playlists/sync' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const localLists = Array.isArray(body && body.playlists) ? body.playlists.slice(0, 60) : [];
    const nowSec = Math.floor(Date.now() / 1000);
    try {
      for (const localPl of localLists) {
        if (!localPl || !String(localPl.name || '').trim()) continue;
        const cleanName = String(localPl.name).trim().slice(0, 120);
        const cleanDesc = String(localPl.description || '').trim().slice(0, 400);
        const rawId = String(localPl.id || '').trim();
        let existing = null;
        if (rawId) {
          existing = await env.MY_DB.prepare(
            'SELECT * FROM playlists WHERE (id=? OR client_ref=?) AND owner_id=?'
          ).bind(rawId, rawId, ownerId).first();
        }
        let targetId = existing ? existing.id : (rawId && /^pl_[a-zA-Z0-9_-]{4,48}$/.test(rawId) ? rawId : generatePlaylistId());
        if (!existing) {
          // Ensure targetId is not owned by another user
          const collision = await env.MY_DB.prepare('SELECT owner_id FROM playlists WHERE id=?').bind(targetId).first();
          if (collision && String(collision.owner_id) !== ownerId) targetId = generatePlaylistId();
          const vis = 'private';
          const token = generateShareToken();
          await env.MY_DB.prepare(
            'INSERT INTO playlists(id, client_ref, owner_id, name, description, visibility, share_token, play_count, is_featured, created_at, updated_at) VALUES(?,?,?,?,?,?,?,0,0,?,?)'
          ).bind(targetId, rawId || targetId, ownerId, cleanName, cleanDesc, vis, token, nowSec, nowSec).run();
        }
        const rawSongs = Array.isArray(localPl.songs) ? localPl.songs : [];
        let pos = 0;
        if (existing) {
          const maxRow = await env.MY_DB.prepare('SELECT MAX(position) AS m FROM playlist_tracks WHERE playlist_id=?').bind(targetId).first();
          pos = (Number(maxRow && maxRow.m) || 0) + 1;
        }
        for (const sItem of rawSongs.slice(0, 200)) {
          const sid = parseInt(String(typeof sItem === 'object' && sItem ? sItem.id : sItem), 10);
          if (!Number.isSafeInteger(sid) || sid <= 0) continue;
          const validSong = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(sid).first();
          if (!validSong) continue;
          await env.MY_DB.prepare(
            'INSERT OR IGNORE INTO playlist_tracks(playlist_id, song_id, position, added_at) VALUES(?,?,?,?)'
          ).bind(targetId, sid, pos++, nowSec).run();
        }
      }
      const plRes = await env.MY_DB.prepare(
        'SELECT * FROM playlists WHERE owner_id=? ORDER BY updated_at DESC, created_at DESC'
      ).bind(ownerId).all();
      const playlists = await hydratePlaylistsForRows(plRes && plRes.results);
      return json({ ok: true, playlists });
    } catch (e) {
      return json({ ok: false, error: 'PLAYLIST_SYNC_FAILED' }, 500);
    }
  }

  if (p === '/api/app/playlists/create' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const name = String((body && body.name) || '').trim().slice(0, 120);
    if (!name) return json({ ok: false, error: 'INVALID_NAME' }, 400);
    const description = String((body && body.description) || '').trim().slice(0, 400);
    const visibility = 'private';
    const plId = generatePlaylistId();
    const shareToken = generateShareToken();
    const nowSec = Math.floor(Date.now() / 1000);
    const initialSongIds = Array.isArray(body && body.songIds) ? body.songIds : [];
    try {
      await env.MY_DB.prepare(
        'INSERT INTO playlists(id, client_ref, owner_id, name, description, visibility, share_token, play_count, is_featured, created_at, updated_at) VALUES(?,?,?,?,?,?,?,0,0,?,?)'
      ).bind(plId, String((body && body.clientRef) || plId), ownerId, name, description, visibility, shareToken, nowSec, nowSec).run();
      let pos = 0;
      for (const rawSid of initialSongIds.slice(0, 100)) {
        const sid = parseInt(String(rawSid), 10);
        if (!Number.isSafeInteger(sid) || sid <= 0) continue;
        await env.MY_DB.prepare(
          'INSERT OR IGNORE INTO playlist_tracks(playlist_id, song_id, position, added_at) VALUES(?,?,?,?)'
        ).bind(plId, sid, pos++, nowSec).run();
      }
      const createdRow = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
      const [playlist] = await hydratePlaylistsForRows([createdRow]);
      return json({ ok: true, playlist });
    } catch (e) {
      return json({ ok: false, error: 'PLAYLIST_CREATE_FAILED' }, 500);
    }
  }

  if (p === '/api/app/playlists/update' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const plId = String((body && body.id) || '').trim();
    if (!plId) return json({ ok: false, error: 'INVALID_ID' }, 400);
    const existing = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    if (!existing) return json({ ok: false, error: 'NOT_FOUND' }, 404);
    if (String(existing.owner_id) !== ownerId) return json({ ok: false, error: 'FORBIDDEN' }, 403);

    const nextName = body.name != null ? String(body.name).trim().slice(0, 120) : existing.name;
    if (!nextName) return json({ ok: false, error: 'INVALID_NAME' }, 400);
    const nextDesc = body.description != null ? String(body.description).trim().slice(0, 400) : (existing.description || '');
    const nextVis = body.visibility != null ? (String(body.visibility).toLowerCase() === 'public' ? 'public' : 'private') : existing.visibility;
    const nextToken = existing.share_token || generateShareToken();
    const nowSec = Math.floor(Date.now() / 1000);
    await env.MY_DB.prepare(
      'UPDATE playlists SET name=?, description=?, visibility=?, share_token=?, updated_at=? WHERE id=? AND owner_id=?'
    ).bind(nextName, nextDesc, nextVis, nextToken, nowSec, plId, ownerId).run();
    const updatedRow = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    const [playlist] = await hydratePlaylistsForRows([updatedRow]);
    return json({ ok: true, playlist });
  }

  if (p === '/api/app/playlists/regenerate-token' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const plId = String((body && body.id) || '').trim();
    if (!plId) return json({ ok: false, error: 'INVALID_ID' }, 400);
    const existing = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    if (!existing) return json({ ok: false, error: 'NOT_FOUND' }, 404);
    if (String(existing.owner_id) !== ownerId) return json({ ok: false, error: 'FORBIDDEN' }, 403);
    const nextToken = generateShareToken();
    const nowSec = Math.floor(Date.now() / 1000);
    await env.MY_DB.prepare(
      'UPDATE playlists SET share_token=?, updated_at=? WHERE id=? AND owner_id=?'
    ).bind(nextToken, nowSec, plId, ownerId).run();
    return json({ ok: true, id: plId, shareToken: nextToken, shareUrl: 'https://t.me/grovemusicbot?startapp=playlist_' + nextToken });
  }

  if (p === '/api/app/playlists/delete' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const plId = String((body && body.id) || '').trim();
    if (!plId) return json({ ok: false, error: 'INVALID_ID' }, 400);
    const existing = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    if (!existing) return json({ ok: false, error: 'NOT_FOUND' }, 404);
    if (String(existing.owner_id) !== ownerId) return json({ ok: false, error: 'FORBIDDEN' }, 403);
    await env.MY_DB.prepare('DELETE FROM playlist_tracks WHERE playlist_id=?').bind(plId).run();
    await env.MY_DB.prepare('DELETE FROM playlists WHERE id=? AND owner_id=?').bind(plId, ownerId).run();
    return json({ ok: true, id: plId });
  }

  if (p === '/api/app/playlists/tracks' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const plId = String((body && body.playlistId) || '').trim();
    const action = String((body && body.action) || 'add').toLowerCase();
    if (!plId) return json({ ok: false, error: 'INVALID_ID' }, 400);
    const existing = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    if (!existing) return json({ ok: false, error: 'NOT_FOUND' }, 404);
    if (String(existing.owner_id) !== ownerId) return json({ ok: false, error: 'FORBIDDEN' }, 403);
    const nowSec = Math.floor(Date.now() / 1000);
    if (action === 'add') {
      const sid = parseInt(String(body.songId || '0'), 10);
      if (!sid) return json({ ok: false, error: 'INVALID_SONG_ID' }, 400);
      const maxRow = await env.MY_DB.prepare('SELECT MAX(position) AS m FROM playlist_tracks WHERE playlist_id=?').bind(plId).first();
      const pos = (Number(maxRow && maxRow.m) ?? -1) + 1;
      await env.MY_DB.prepare(
        'INSERT OR IGNORE INTO playlist_tracks(playlist_id, song_id, position, added_at) VALUES(?,?,?,?)'
      ).bind(plId, sid, pos, nowSec).run();
    } else if (action === 'remove') {
      const sid = parseInt(String(body.songId || '0'), 10);
      if (!sid) return json({ ok: false, error: 'INVALID_SONG_ID' }, 400);
      await env.MY_DB.prepare('DELETE FROM playlist_tracks WHERE playlist_id=? AND song_id=?').bind(plId, sid).run();
    } else if (action === 'reorder' && Array.isArray(body.songIds)) {
      let idx = 0;
      for (const rawSid of body.songIds.slice(0, 500)) {
        const sid = parseInt(String(rawSid), 10);
        if (!sid) continue;
        await env.MY_DB.prepare('UPDATE playlist_tracks SET position=? WHERE playlist_id=? AND song_id=?').bind(idx++, plId, sid).run();
      }
    }
    await env.MY_DB.prepare('UPDATE playlists SET updated_at=? WHERE id=?').bind(nowSec, plId).run();
    const updatedRow = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(plId).first();
    const [playlist] = await hydratePlaylistsForRows([updatedRow]);
    return json({ ok: true, playlist });
  }

  if (p === '/api/app/playlist/shared' && req.method === 'GET') {
    const token = String(url.searchParams.get('token') || '').trim();
    if (!token) return json({ ok: false, error: 'MISSING_TOKEN' }, 400);
    try {
      const row = await env.MY_DB.prepare('SELECT * FROM playlists WHERE share_token=?').bind(token).first();
      if (!row) return json({ ok: false, error: 'PLAYLIST_NOT_FOUND' }, 404);
      if (row.visibility !== 'public') {
        const authId = await resolveAuthenticatedUserId(req, null, url, env);
        if (!authId || String(row.owner_id) !== String(authId)) {
          return json({ ok: false, error: 'PLAYLIST_PRIVATE' }, 403);
        }
      }
      const [playlist] = await hydratePlaylistsForRows([row]);
      return json({ ok: true, playlist });
    } catch (e) {
      return json({ ok: false, error: 'SHARED_PLAYLIST_FAILED' }, 500);
    }
  }

  if (p === '/api/app/playlists/play' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const plId = String((body && body.id) || '').trim();
    if (!plId) return json({ ok: false, error: 'INVALID_ID' }, 400);
    try {
      const row = await env.MY_DB.prepare("SELECT id FROM playlists WHERE id=? AND visibility='public'").bind(plId).first();
      if (row) {
        await env.MY_DB.prepare('UPDATE playlists SET play_count = COALESCE(play_count, 0) + 1 WHERE id=?').bind(plId).run();
      }
      return json({ ok: true });
    } catch (e) {
      return json({ ok: true });
    }
  }

  if (p === '/api/app/playlists/discover' && req.method === 'GET') {
    try {
      const pubRes = await env.MY_DB.prepare(
        "SELECT * FROM playlists WHERE visibility='public' ORDER BY updated_at DESC LIMIT 60"
      ).all();
      const hydrated = await hydratePlaylistsForRows(pubRes && pubRes.results);
      const byPopular = hydrated.slice().sort((a, b) => (b.playCount - a.playCount) || (b.trackCount - a.trackCount) || (b.updatedAt - a.updatedAt));
      const byRecent = hydrated.slice().sort((a, b) => (b.updatedAt - a.updatedAt) || (b.createdAt - a.createdAt));
      const byMostPlayed = hydrated.slice().sort((a, b) => (b.playCount - a.playCount) || (b.updatedAt - a.updatedAt));
      const byFeatured = hydrated.filter((pl) => pl.isFeatured);
      return json({
        ok: true,
        popular: byPopular.slice(0, 16),
        recent: byRecent.slice(0, 16),
        mostPlayed: byMostPlayed.slice(0, 16),
        featured: (byFeatured.length > 0 ? byFeatured : byPopular.slice(0, 6)).slice(0, 16),
      });
    } catch (e) {
      return json({ ok: false, error: 'DISCOVER_FAILED' }, 500);
    }
  }

  if (p === '/api/app/playlists/copy' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = String(gate.authId);
    const token = String((body && body.token) || '').trim();
    const sourceId = String((body && body.id) || '').trim();
    if (!token && !sourceId) return json({ ok: false, error: 'MISSING_SOURCE' }, 400);
    const src = token
      ? await env.MY_DB.prepare('SELECT * FROM playlists WHERE share_token=?').bind(token).first()
      : await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(sourceId).first();
    if (!src) return json({ ok: false, error: 'NOT_FOUND' }, 404);
    if (src.visibility !== 'public' && String(src.owner_id) !== ownerId) {
      return json({ ok: false, error: 'FORBIDDEN' }, 403);
    }
    const newId = generatePlaylistId();
    const newToken = generateShareToken();
    const nowSec = Math.floor(Date.now() / 1000);
    await env.MY_DB.prepare(
      'INSERT INTO playlists(id, client_ref, owner_id, name, description, visibility, share_token, play_count, is_featured, created_at, updated_at) VALUES(?,?,?,?,?,?,?,0,0,?,?)'
    ).bind(newId, newId, ownerId, src.name, src.description || '', 'private', newToken, nowSec, nowSec).run();
    const tracksRes = await env.MY_DB.prepare(
      'SELECT song_id, position FROM playlist_tracks WHERE playlist_id=? ORDER BY position ASC, added_at ASC'
    ).bind(src.id).all();
    for (const tr of (tracksRes && tracksRes.results) || []) {
      await env.MY_DB.prepare(
        'INSERT OR IGNORE INTO playlist_tracks(playlist_id, song_id, position, added_at) VALUES(?,?,?,?)'
      ).bind(newId, tr.song_id, tr.position, nowSec).run();
    }
    const copiedRow = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(newId).first();
    const [playlist] = await hydratePlaylistsForRows([copiedRow]);
    return json({ ok: true, playlist });
  }

  if (p === '/api/app/favorites' && req.method === 'GET') {
    const gate = await requireChannelMember(req, null, url, env);
    if (!gate.ok) return gate.response;
    const favRes = await env.MY_DB.prepare(
      'SELECT s.rowid AS id, s.file_id, s.title, s.artist, s.album, s.genre, s.channel_msg_id, s.artwork_url, s.source, s.owner_id, s.created_at ' +
      'FROM user_favorites uf JOIN songs s ON s.rowid = uf.song_id WHERE uf.user_id=? AND s.file_id IS NOT NULL ORDER BY uf.added_at DESC'
    ).bind(String(gate.authId)).all();
    return json({ ok: true, favorites: (favRes && favRes.results) || [] });
  }

  if (p === '/api/app/favorites/sync' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const uid = String(gate.authId);
    const rawIds = Array.isArray(body && body.songIds) ? body.songIds : [];
    const nowSec = Math.floor(Date.now() / 1000);
    for (const rawSid of rawIds.slice(0, 300)) {
      const sid = parseInt(String(rawSid), 10);
      if (!Number.isSafeInteger(sid) || sid <= 0) continue;
      await env.MY_DB.prepare(
        'INSERT OR IGNORE INTO user_favorites(user_id, song_id, added_at) VALUES(?,?,?)'
      ).bind(uid, sid, nowSec).run();
    }
    const favRes = await env.MY_DB.prepare(
      'SELECT s.rowid AS id, s.file_id, s.title, s.artist, s.album, s.genre, s.channel_msg_id, s.artwork_url, s.source, s.owner_id, s.created_at ' +
      'FROM user_favorites uf JOIN songs s ON s.rowid = uf.song_id WHERE uf.user_id=? AND s.file_id IS NOT NULL ORDER BY uf.added_at DESC'
    ).bind(uid).all();
    return json({ ok: true, favorites: (favRes && favRes.results) || [] });
  }

  if (p === '/api/app/favorites/toggle' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const uid = String(gate.authId);
    const sid = parseInt(String((body && body.songId) || '0'), 10);
    if (!Number.isSafeInteger(sid) || sid <= 0) return json({ ok: false, error: 'INVALID_SONG_ID' }, 400);
    const liked = Boolean(body && body.liked);
    const nowSec = Math.floor(Date.now() / 1000);
    if (liked) {
      await env.MY_DB.prepare('INSERT OR IGNORE INTO user_favorites(user_id, song_id, added_at) VALUES(?,?,?)').bind(uid, sid, nowSec).run();
    } else {
      await env.MY_DB.prepare('DELETE FROM user_favorites WHERE user_id=? AND song_id=?').bind(uid, sid).run();
    }
    return json({ ok: true, songId: sid, liked });
  }

  // ---- FEATURE 2: Listening Analytics, Daily Mix & Notification Opt-in ----
  if (p === '/api/app/analytics/events' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const access = await resolveSessionAccess(req, body, url, env);
    const songId = parseInt(String((body && body.songId) || '0'), 10);
    const eventType = String((body && body.eventType) || '').trim().toLowerCase();
    const validTypes = new Set(['play_start', 'meaningful_listen', 'complete', 'skip', 'favorite']);
    if (!songId || !validTypes.has(eventType)) return json({ ok: false, error: 'INVALID_EVENT' }, 400);
    const playedSeconds = Math.max(0, Number((body && body.playedSeconds) || 0));
    const playlistId = body && body.playlistId ? String(body.playlistId).slice(0, 64) : null;
    const nowSec = Math.floor(Date.now() / 1000);
    try {
      await env.MY_DB.prepare(
        'INSERT INTO listening_events(user_id, song_id, event_type, played_seconds, playlist_id, created_at) VALUES(?,?,?,?,?,?)'
      ).bind(access.sessionKey, songId, eventType, playedSeconds, playlistId, nowSec).run();
    } catch (e) {}
    return json({ ok: true, guestToken: access.guestToken || '' });
  }

  const buildOrLoadDailyMix = async (sessionKey, forceRefresh, envRef) => {
    const dayKey = getTehranDayKey();
    const existingRow = await envRef.MY_DB.prepare(
      'SELECT * FROM daily_mixes WHERE user_id=? AND day_key=?'
    ).bind(sessionKey, dayKey).first();

    const catalogRes = await envRef.MY_DB.prepare(
      "SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url, source, owner_id, created_at FROM songs WHERE file_id IS NOT NULL AND lower(COALESCE(source, 'channel')) != 'user' ORDER BY rowid DESC LIMIT 600"
    ).all();
    const catalog = (catalogRes && catalogRes.results) || [];
    const byId = new Map(catalog.map((s) => [Number(s.id), s]));

    if (existingRow && !forceRefresh) {
      let cachedIds = [];
      let cachedBreakdown = null;
      try { cachedIds = JSON.parse(existingRow.song_ids_json || '[]'); } catch (e) {}
      try { cachedBreakdown = existingRow.breakdown_json ? JSON.parse(existingRow.breakdown_json) : null; } catch (e) {}
      const cachedSongs = cachedIds.map((id) => byId.get(Number(id))).filter(Boolean);
      if (cachedSongs.length > 0) {
        return {
          dayKey,
          songs: cachedSongs,
          breakdown: cachedBreakdown || {},
          refreshedCount: Number(existingRow.refreshed_count) || 0,
        };
      }
    }

    const nextRefresh = existingRow ? (Number(existingRow.refreshed_count) || 0) + (forceRefresh ? 1 : 0) : 0;
    const evRes = await envRef.MY_DB.prepare(
      'SELECT song_id, event_type, played_seconds, created_at FROM listening_events WHERE user_id=? ORDER BY created_at DESC LIMIT 400'
    ).bind(sessionKey).all();
    const favRes = await envRef.MY_DB.prepare(
      'SELECT song_id FROM user_favorites WHERE user_id=?'
    ).bind(sessionKey).all();
    const favIds = ((favRes && favRes.results) || []).map((r) => Number(r.song_id));
    const seedKey = sessionKey + ':' + dayKey + ':r' + nextRefresh;
    const plan = computeDailyMixPlan(catalog, (evRes && evRes.results) || [], favIds, seedKey);
    const nowSec = Math.floor(Date.now() / 1000);
    await envRef.MY_DB.prepare(
      'INSERT INTO daily_mixes(user_id, day_key, song_ids_json, breakdown_json, created_at, refreshed_count) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id, day_key) DO UPDATE SET song_ids_json=excluded.song_ids_json, breakdown_json=excluded.breakdown_json, refreshed_count=excluded.refreshed_count'
    ).bind(sessionKey, dayKey, JSON.stringify(plan.trackIds), JSON.stringify(plan.breakdown), nowSec, nextRefresh).run();

    return {
      dayKey,
      songs: plan.songs,
      breakdown: plan.breakdown,
      refreshedCount: nextRefresh,
    };
  };

  if (p === '/api/app/daily-mix' && req.method === 'GET') {
    const access = await resolveSessionAccess(req, null, url, env);
    try {
      const mix = await buildOrLoadDailyMix(access.sessionKey, false, env);
      let notifyEnabled = false;
      if (access.authId) {
        const prefRow = await env.MY_DB.prepare('SELECT daily_mix_notify FROM user_preferences WHERE user_id=?').bind(String(access.authId)).first();
        notifyEnabled = Boolean(prefRow && Number(prefRow.daily_mix_notify) === 1);
      }
      return json({
        ok: true,
        dayKey: mix.dayKey,
        songs: mix.songs,
        breakdown: mix.breakdown,
        refreshedCount: mix.refreshedCount,
        notifyEnabled,
        guestToken: access.guestToken || '',
      });
    } catch (e) {
      return json({ ok: false, error: 'DAILY_MIX_FAILED' }, 500);
    }
  }

  if (p === '/api/app/daily-mix/refresh' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const access = await resolveSessionAccess(req, body, url, env);
    try {
      const mix = await buildOrLoadDailyMix(access.sessionKey, true, env);
      return json({
        ok: true,
        dayKey: mix.dayKey,
        songs: mix.songs,
        breakdown: mix.breakdown,
        refreshedCount: mix.refreshedCount,
        guestToken: access.guestToken || '',
      });
    } catch (e) {
      return json({ ok: false, error: 'DAILY_MIX_REFRESH_FAILED' }, 500);
    }
  }

  if (p === '/api/app/daily-mix/notify') {
    let body = {};
    if (req.method === 'POST') {
      try { body = await req.json(); } catch (e) {}
    }
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const uid = String(gate.authId);
    if (req.method === 'GET') {
      const prefRow = await env.MY_DB.prepare('SELECT daily_mix_notify FROM user_preferences WHERE user_id=?').bind(uid).first();
      return json({ ok: true, enabled: Boolean(prefRow && Number(prefRow.daily_mix_notify) === 1) });
    }
    if (req.method === 'POST') {
      const enabled = Boolean(body && body.enabled);
      const nowSec = Math.floor(Date.now() / 1000);
      await env.MY_DB.prepare(
        'INSERT INTO user_preferences(user_id, daily_mix_notify, last_notified_day, updated_at) VALUES(?,?,NULL,?) ON CONFLICT(user_id) DO UPDATE SET daily_mix_notify=excluded.daily_mix_notify, updated_at=excluded.updated_at'
      ).bind(uid, enabled ? 1 : 0, nowSec).run();
      return json({ ok: true, enabled });
    }
  }

  if (p === '/api/app/songs/delete' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok && !(gate.authId && isAdminUser(gate.authId))) {
      return gate.response;
    }
    const authId = String(gate.authId || '').trim();
    if (!authId) return json({ ok: false, error: 'AUTH_REQUIRED' }, 401);
    const isAdmin = isAdminUser(authId);
    const ownerNum = Number(authId);

    const rawIds = Array.isArray(body && body.ids)
      ? body.ids
      : (body && body.id != null ? [body.id] : []);
    const cleanIds = Array.from(new Set(
      rawIds.map((x) => parseInt(String(x), 10)).filter((n) => Number.isSafeInteger(n) && n > 0)
    )).slice(0, 100);
    if (cleanIds.length === 0) {
      return json({ ok: false, error: 'INVALID_IDS' }, 400);
    }
    if (!env || !env.MY_DB) {
      return json({ ok: false, error: 'DB_UNAVAILABLE' }, 503);
    }

    await ensureMiniAppSchema(env);
    const deletedIds = [];
    let forbiddenCount = 0;

    for (const rowId of cleanIds) {
      let row = null;
      try {
        row = await env.MY_DB.prepare(
          'SELECT rowid AS id, file_id, artist, title, source, owner_id FROM songs WHERE rowid=?'
        ).bind(rowId).first();
      } catch (e) {}
      if (!row) continue;

      const isUserOwned = String(row.source || '').toLowerCase() === 'user' &&
        Number.isFinite(ownerNum) && ownerNum > 0 && Number(row.owner_id) === ownerNum;
      if (!isAdmin && !isUserOwned) {
        forbiddenCount++;
        continue;
      }

      try {
        if (row.file_id) {
          await env.MY_DB.prepare('DELETE FROM songs WHERE file_id=? OR rowid=?').bind(row.file_id, rowId).run();
        } else {
          await env.MY_DB.prepare('DELETE FROM songs WHERE rowid=?').bind(rowId).run();
        }
        deletedIds.push(rowId);

        const songKey = (String(row.artist || '').toLowerCase() + ' - ' + String(row.title || '').toLowerCase()).trim();
        try {
          if (songKey) await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(songKey).run();
        } catch (e) {}
        try {
          await env.MY_DB.prepare('DELETE FROM lyrics_cache WHERE song_id=?').bind(String(rowId)).run();
        } catch (e) {}
        try {
          await env.MY_DB.prepare('DELETE FROM lyrics_translations_cache WHERE song_id=?').bind(String(rowId)).run();
        } catch (e) {}
      } catch (delErr) {
        console.warn('Song delete failed for id', rowId, delErr && delErr.message ? delErr.message : delErr);
      }
    }

    if (deletedIds.length === 0 && forbiddenCount > 0) {
      return json({ ok: false, error: 'FORBIDDEN' }, 403);
    }
    return json({ ok: true, deletedIds, count: deletedIds.length });
  }

  // My Songs API: these routes are required by the Mini App's + button and
  // personal-library loader. Keep every query scoped to the authenticated owner.
  if (p === '/api/app/mysongs' && req.method === 'GET') {
    const gate = await requireChannelMember(req, null, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = Number(gate.authId);
    if (!Number.isSafeInteger(ownerId) || ownerId <= 0) {
      return json({ ok: false, error: 'AUTH_REQUIRED' }, 401);
    }
    try {
      const [songRows, quota] = await Promise.all([
        env.MY_DB.prepare(
          "SELECT rowid AS id, file_id, title, artist, album, genre, artwork_url, source, owner_id, created_at " +
          "FROM songs WHERE lower(COALESCE(source, ''))='user' AND owner_id=? AND file_id IS NOT NULL ORDER BY rowid DESC"
        ).bind(ownerId).all(),
        getUserDailyQuota(ownerId, env),
      ]);
      const songs = (songRows && songRows.results) || [];
      return json({ ok: true, songs, total: songs.length, quota });
    } catch (e) {
      console.error('My Songs query failed:', e && e.message ? e.message : e);
      return json({ ok: false, songs: [], total: 0, error: 'MYSONGS_QUERY_FAILED' }, 500);
    }
  }

  if (p === '/api/app/mysongs/start' && req.method === 'POST') {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, body, url, env);
    if (!gate.ok) return gate.response;
    const ownerId = Number(gate.authId);
    if (!Number.isSafeInteger(ownerId) || ownerId <= 0) {
      return json({ ok: false, error: 'AUTH_REQUIRED' }, 401);
    }

    const quota = await getUserDailyQuota(ownerId, env);
    if (!quota.isAdmin && quota.remaining <= 0) {
      return json({ ok: false, error: 'QUOTA_EXCEEDED', quota }, 429);
    }

    // Start the upload state directly and send the prompt through Bot API.
    // This avoids relying on Telegram's deep-link Start button inside WebViews.
    const userRow = await env.MY_DB.prepare(
      'SELECT lang FROM user_states WHERE chat_id=?'
    ).bind(ownerId).first();
    const lang = sanitizeLang(userRow && userRow.lang, 'fa');
    const remainingLabel = quota.isAdmin ? '∞' : (quota.remaining + '/' + quota.limit);
    const messages = {
      fa: '🎵 <b>افزودن به آهنگ‌های من</b>\n\nفایل‌های صوتی <b>MP3</b> یا <b>M4A</b> خود را ارسال کنید.\nسهمیه امروز شما: <b>' + remainingLabel + '</b>\n\nپس از ارسال فایل‌ها، روی دکمه <b>ذخیره</b> بزنید:',
      en: '🎵 <b>Add to My Songs</b>\n\nSend your <b>MP3</b> or <b>M4A</b> audio files here.\nRemaining today: <b>' + remainingLabel + '</b>\n\nWhen finished, tap <b>Save</b>:',
      ru: '🎵 <b>Добавить в Мои треки</b>\n\nОтправьте аудиофайлы <b>MP3</b> или <b>M4A</b>.\nОсталось сегодня: <b>' + remainingLabel + '</b>\n\nКогда закончите, нажмите <b>Сохранить</b>:',
      ar: '🎵 <b>إضافة إلى أغانيّ</b>\n\nأرسل ملفات الصوت <b>MP3</b> أو <b>M4A</b> هنا.\nالمتبقي اليوم: <b>' + remainingLabel + '</b>\n\nبعد الإرسال اضغط على <b>حفظ</b>:'
    };
    const labels = {
      fa: ['💾 ذخیره (0)', '❌ لغو'],
      en: ['💾 Save (0)', '❌ Cancel'],
      ru: ['💾 Сохранить (0)', '❌ Отмена'],
      ar: ['💾 حفظ (0)', '❌ إلغاء']
    };
    try {
      await env.MY_DB.prepare(
        'INSERT INTO user_states(chat_id,state_type,payload) VALUES(?,?,?) ' +
        'ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload'
      ).bind(ownerId, 'mysongs_upload', JSON.stringify({ draft: [] })).run();

      const buttonLabels = labels[lang] || labels.fa;
      await tgApiLocal('sendMessage', {
        chat_id: ownerId,
        text: messages[lang] || messages.fa,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[
            { text: buttonLabels[0], callback_data: 'mysongs_save' },
            { text: buttonLabels[1], callback_data: 'mysongs_cancel' }
          ]]
        }
      }, env);

      return json({
        ok: true,
        sent: true,
        botUrl: 'https://t.me/grovemusicbot',
        quota,
      });
    } catch (e) {
      console.error('My Songs upload prompt failed:', e && e.stack ? e.stack : e);
      try {
        await env.MY_DB.prepare(
          'UPDATE user_states SET state_type=NULL,payload=NULL WHERE chat_id=? AND state_type=?'
        ).bind(ownerId, 'mysongs_upload').run();
      } catch (clearErr) {}
      return json({ ok: false, error: 'BOT_MESSAGE_FAILED' }, 502);
    }
  }

  // Public lyrics lookup used by the player. The previous Mini App bundle called
  // this endpoint, but the handler had been dropped during the backend rebuild;
  // that made every uncached/new song fail with "Error loading lyrics".
  if (p === '/api/app/lyrics' && req.method === 'GET') {
    const rawArtist = String(url.searchParams.get('artist') || '').trim().slice(0, 180);
    const rawTitle = String(url.searchParams.get('title') || '').trim().slice(0, 220);
    const rawAlbum = String(url.searchParams.get('album') || '').trim().slice(0, 180);
    const songId = String(url.searchParams.get('songId') || '').trim().slice(0, 64);
    const targetDuration = Math.max(0, Math.min(7200, Number.parseInt(url.searchParams.get('duration') || '0', 10) || 0));

    if (!rawTitle) return json({ ok: true, notFound: true, synced: false, lyrics: '' });

    const normalized = normalizeArtistTitle(rawArtist, rawTitle);
    const artist = normalized.artist || rawArtist;
    const title = normalized.title || rawTitle;
    const variantInfo = extractSongVariantInfo(rawArtist, rawTitle);
    const durationBucket = targetDuration > 0 ? Math.round(targetDuration / 5) * 5 : 0;
    const album = normalizeLyricsText(rawAlbum);
    const cacheHash = computeServerLinesHash([artist.toLowerCase(), title.toLowerCase(), album.toLowerCase(), String(durationBucket)]);
    const cacheKey = 'lyrics_v5:' + (songId || 'unknown') + ':' + cacheHash;
    const nowSec = Math.floor(Date.now() / 1000);

    // Reuse recent successful results so providers are not queried on every open.
    if (env && env.MY_DB) {
      try {
        const cached = await env.MY_DB.prepare(
          'SELECT synced, time_scale, lyrics, source, created_at FROM lyrics_cache WHERE cache_key=?'
        ).bind(cacheKey).first();
        if (cached && cached.lyrics && nowSec - (Number(cached.created_at) || 0) < 30 * 86400) {
          return json({
            ok: true,
            notFound: false,
            synced: Boolean(Number(cached.synced)),
            lyrics: String(cached.lyrics),
            source: cached.source || 'cache',
            timeScale: Number(cached.time_scale) || 1,
            fromCache: true,
          });
        }
      } catch (cacheReadErr) {
        console.warn('Lyrics cache read failed:', cacheReadErr && cacheReadErr.message ? cacheReadErr.message : cacheReadErr);
      }
    }

    const fetchProviderJson = async (requestUrl, timeoutMs) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs || 6500);
      try {
        const response = await fetch(requestUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'GroveMusic/7.0 (lyrics lookup)',
          },
          signal: controller.signal,
        });
        if (!response.ok) return null;
        return await response.json();
      } catch (providerErr) {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const normalizeProviderLyrics = (value) => String(value || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/\n{4,}/g, '\n\n\n')
      .trim();

    const cleanLyricsMetadataHeader = (value) => {
      const rows = normalizeProviderLyrics(value).split('\n');
      const normalizeHeader = (line) => normalizeLyricsText(String(line || '').replace(/\[(?:\d{1,2}:\d{2}(?:[.:]\d{1,3})?|[a-z]{2,8}:[^\]]*)\]/gi, ' ').replace(/[\-–—|:]+/g, ' ')).toLowerCase();
      const titleArtist = normalizeHeader(title + ' ' + artist);
      const artistTitle = normalizeHeader(artist + ' ' + title);
      // Some plain lyric providers prepend a page heading as if it were a lyric.
      while (rows.length) {
        const first = normalizeHeader(rows[0]);
        if (!first) { rows.shift(); continue; }
        if (first === titleArtist || first === artistTitle) { rows.shift(); continue; }
        break;
      }
      return rows.join('\n').trim();
    };

    const candidateScore = (candidate) => scoreLyricsCandidate(
      artist,
      title,
      targetDuration,
      candidate && (candidate.artistName || candidate.artist || candidate.artist_name),
      candidate && (candidate.trackName || candidate.name || candidate.title || candidate.track_name),
      candidate && (candidate.duration || candidate.duration_sec),
      {
        allowDurationShift: Boolean(variantInfo.isModifiedSpeed),
        wantsInstrumental: Boolean(variantInfo.wantsInstrumental),
      }
    );

    let bestSynced = null;
    let bestPlain = null;
    const hasUsableLineSync = (lrcText) => {
      const rows = String(lrcText || '').split(/\r?\n/);
      let timedRows = 0;
      let longestBody = 0;
      let maxTime = 0;
      const rowRe = /^\s*((?:\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\])+)[ \t]*(.+)\s*$/;
      const tsRe = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
      for (const row of rows) {
        const match = row.match(rowRe);
        if (!match) continue;
        const body = String(match[2] || '').trim();
        if (!body) continue;
        timedRows++;
        longestBody = Math.max(longestBody, body.length);
        let tm;
        tsRe.lastIndex = 0;
        while ((tm = tsRe.exec(match[1])) !== null) {
          const sec = (parseInt(tm[1], 10) || 0) * 60 + (parseInt(tm[2], 10) || 0) +
            (tm[3] ? parseInt((tm[3] + '000').slice(0, 3), 10) / 1000 : 0);
          if (sec > maxTime) maxTime = sec;
        }
      }
      const minRows = targetDuration > 0 && targetDuration < 75 ? 2 : 3;
      if (timedRows < minRows || maxTime <= 0) return false;
      // A single huge timestamped paragraph is usually a plain lyric blob mislabeled as LRC.
      if (timedRows <= 2 && longestBody > 180) return false;
      if (targetDuration > 15 && maxTime > targetDuration + Math.max(18, targetDuration * 0.18)) return false;
      return true;
    };
    const acceptCandidate = (candidate, sourceName) => {
      if (!candidate) return;
      const syncedLyrics = cleanLyricsMetadataHeader(candidate.syncedLyrics || candidate.synced_lyrics || candidate.lrc || '');
      const plainLyrics = cleanLyricsMetadataHeader(candidate.plainLyrics || candidate.plain_lyrics || candidate.lyrics || '');
      if (!syncedLyrics && !plainLyrics) return;
      const score = candidateScore(candidate);
      // Do not accept weak matches: a near-title rap/remix can have completely different lyrics.
      if (score < 48) return;
      const meta = {
        source: sourceName,
        sourceDuration: Number(candidate.duration || candidate.duration_sec) || 0,
        score,
      };
      if (syncedLyrics && hasUsableLineSync(syncedLyrics)) {
        if (!bestSynced || score > bestSynced.score) {
          bestSynced = { ...meta, lyrics: syncedLyrics, synced: true };
        }
      }
      if (plainLyrics && (!bestPlain || score > bestPlain.score)) {
        bestPlain = { ...meta, lyrics: plainLyrics, synced: false };
      }
    };

    // LRCLIB exact lookup first. Passing album and duration improves version matching.
    if (artist && title) {
      const exactParams = new URLSearchParams({ artist_name: artist, track_name: title });
      if (album) exactParams.set('album_name', album);
      if (targetDuration > 0) exactParams.set('duration', String(targetDuration));
      const exact = await fetchProviderJson('https://lrclib.net/api/get?' + exactParams.toString(), 4500);
      acceptCandidate(exact, 'lrclib');
    }

    // Even if the exact endpoint only has plain text, search for a synced record
    // before settling for an unsynchronized lyric block.
    if (!bestSynced) {
      const searchTerms = [];
      const mainQuery = [artist, title, album].filter(Boolean).join(' ').trim();
      if (mainQuery) searchTerms.push(mainQuery);
      const artistTitleQuery = [artist, title].filter(Boolean).join(' ').trim();
      if (artistTitleQuery && artistTitleQuery.toLowerCase() !== mainQuery.toLowerCase()) searchTerms.push(artistTitleQuery);
      if (title) searchTerms.push(title);
      const latinArtist = translitToLatin(artist);
      const latinTitle = translitToLatin(title);
      const latinQuery = [latinArtist, latinTitle].filter(Boolean).join(' ').trim();
      if (latinQuery && latinQuery.toLowerCase() !== artistTitleQuery.toLowerCase()) searchTerms.push(latinQuery);

      const uniqueSearchTerms = Array.from(new Set(searchTerms.map((q) => q.toLowerCase())))
        .map((key) => searchTerms.find((q) => q.toLowerCase() === key))
        .filter(Boolean);
      // Search variants concurrently. Sequential provider timeouts made songs with
      // no indexed lyrics sit on "Loading..." for 25-30 seconds.
      const searchResults = await Promise.all(uniqueSearchTerms.map((queryText) =>
        fetchProviderJson('https://lrclib.net/api/search?q=' + encodeURIComponent(queryText), 4500)
      ));
      for (const results of searchResults) {
        if (!Array.isArray(results)) continue;
        for (const item of results) acceptCandidate(item, 'lrclib-search');
      }
    }

    let chosen = bestSynced || bestPlain;

    // Plain-text fallback for tracks not indexed by LRCLIB.
    if (!chosen && artist && title) {
      const fallback = await fetchProviderJson(
        'https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title),
        4000
      );
      const plain = cleanLyricsMetadataHeader(fallback && fallback.lyrics);
      if (plain.length >= 12) {
        chosen = { lyrics: plain, synced: false, source: 'lyrics.ovh', sourceDuration: 0, score: 0 };
      }
    }

    if (!chosen) {
      return json({ ok: true, notFound: true, synced: false, lyrics: '', message: 'Lyrics not found' });
    }

    let finalLyrics = chosen.lyrics;
    let timeScale = 1;
    if (chosen.synced && targetDuration > 15 && chosen.sourceDuration > 15) {
      const ratio = targetDuration / chosen.sourceDuration;
      // Only time-stretch clear speed variants. For ordinary tracks, a large
      // duration discrepancy is a different version and should not be forced.
      if (variantInfo.isModifiedSpeed && ratio >= 0.55 && ratio <= 1.65 && Math.abs(ratio - 1) > 0.03) {
        finalLyrics = scaleLrcTimestamps(finalLyrics, targetDuration, chosen.sourceDuration);
        timeScale = ratio;
      }
    }

    if (env && env.MY_DB) {
      try {
        await env.MY_DB.prepare(
          'INSERT INTO lyrics_cache(cache_key, song_id, artist, title, duration_bucket, synced, time_scale, lyrics, source, created_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(cache_key) DO UPDATE SET synced=excluded.synced, time_scale=excluded.time_scale, lyrics=excluded.lyrics, source=excluded.source, created_at=excluded.created_at'
        ).bind(
          cacheKey,
          songId,
          artist,
          title,
          durationBucket,
          chosen.synced ? 1 : 0,
          timeScale,
          finalLyrics,
          chosen.source,
          nowSec
        ).run();
      } catch (cacheWriteErr) {
        console.warn('Lyrics cache write failed:', cacheWriteErr && cacheWriteErr.message ? cacheWriteErr.message : cacheWriteErr);
      }
    }

    return json({
      ok: true,
      notFound: false,
      synced: chosen.synced,
      lyrics: finalLyrics,
      source: chosen.source,
      timeScale,
    });
  }

  if (p === '/api/app/lyrics/translate' && req.method === 'POST') {
    let b = {};
    try { b = await req.json(); } catch (e) {}
    const gate = await requireChannelMember(req, b, url, env);
    if (!gate.ok && (!gate.authId || !gate.response || gate.response.status !== 503)) {
      return gate.response;
    }
    const rawLines = Array.isArray(b.lines) ? b.lines.map((x) => String(x || '').trim()).slice(0, 420) : [];
    const targetLang = TRANSLATE_LANGS.has(String(b.targetLang || '').toLowerCase()) ? String(b.targetLang).toLowerCase() : 'fa';
    const rawSkip = String(b.skipLang || 'none').toLowerCase();
    const skipLang = rawSkip === 'none' || TRANSLATE_LANGS.has(rawSkip) ? rawSkip : 'none';
    const isManual = Boolean(b.manual);
    const isChunk = Boolean(b.isChunk);
    const songIdMeta = String(b.songId || '').trim().slice(0, 64);
    const artistMeta = String(b.artist || '').trim().slice(0, 120);
    const titleMeta = String(b.title || '').trim().slice(0, 140);
    if (rawLines.length === 0) return json({ ok: true, skipped: true, translations: [] });

    const nonEmptyRaw = rawLines.filter(Boolean);
    const sampleText = nonEmptyRaw.slice(0, 80).join('\n');
    const detected = detectLyricsLang(sampleText);
    const targetScriptRe = TARGET_SCRIPT_RE[targetLang];
    const alreadyTargetCount = targetScriptRe
      ? nonEmptyRaw.filter((ln) => targetScriptRe.test(ln)).length
      : 0;
    const mostlyAlreadyTarget = nonEmptyRaw.length > 0 && (alreadyTargetCount / nonEmptyRaw.length) >= 0.85;
    if ((detected === targetLang && mostlyAlreadyTarget) || (!isManual && skipLang !== 'none' && detected === skipLang && (skipLang !== targetLang || mostlyAlreadyTarget))) {
      return json({ ok: true, skipped: true, detectedLang: detected, translations: [] });
    }

    const linesHash = computeServerLinesHash(rawLines);
    const trCacheKey = 'v13:' + targetLang + ':' + linesHash;
    let cachedPartial = null;

    if (!isChunk && env && env.MY_DB) {
      try {
        const dbRow = await env.MY_DB.prepare(
          'SELECT detected_lang, translations_json FROM lyrics_translations_cache WHERE cache_key=?'
        ).bind(trCacheKey).first();
        if (dbRow && dbRow.translations_json) {
          const parsedCached = JSON.parse(dbRow.translations_json);
          if (Array.isArray(parsedCached) && parsedCached.length === rawLines.length) {
            const nonEmptyCached = parsedCached.filter((x) => String(x || '').trim().length > 0).length;
            const totalNonBlank = nonEmptyRaw.length;
            if (nonEmptyCached > 0 && nonEmptyCached >= totalNonBlank) {
              try {
                await env.MY_DB.prepare('UPDATE lyrics_translations_cache SET hits = COALESCE(hits, 0) + 1 WHERE cache_key=?').bind(trCacheKey).run();
              } catch (e) {}
              return json({
                ok: true,
                skipped: false,
                fromCache: true,
                detectedLang: dbRow.detected_lang || detected,
                translations: parsedCached,
              });
            }
            if (nonEmptyCached > 0) cachedPartial = parsedCached;
          }
        }
      } catch (e) {}
    }

    const uniqueEntries = dedupeLyricsLines(rawLines);
    if (uniqueEntries.length === 0) return json({ ok: true, skipped: true, translations: [] });

    const LANG_NAMES = { fa: 'Persian (Farsi)', en: 'English', ru: 'Russian', ar: 'Arabic' };
    const M2M_NAMES = {
      fa: 'fa',
      en: 'en',
      ru: 'ru',
      ar: 'ar',
      fr: 'fr',
      es: 'es',
      de: 'de',
      it: 'it',
      pt: 'pt',
    };
    const targetName = LANG_NAMES[targetLang] || 'Persian (Farsi)';
    const uniqueTrs = new Array(uniqueEntries.length).fill('');
    if (cachedPartial) {
      uniqueEntries.forEach((entry, uIdx) => {
        for (const pos of entry.indices) {
          const prev = cachedPartial[pos] ? String(cachedPartial[pos]).trim() : '';
          if (prev && isValidTranslationText(entry.text, prev, targetLang, titleMeta, artistMeta)) {
            uniqueTrs[uIdx] = prev;
            break;
          }
        }
      });
    }
    // Names, repeated song-title hooks, and non-lexical vocalizations should not
    // be mistranslated into unrelated target-language words.
    uniqueEntries.forEach((entry, uIdx) => {
      const knownVocal = translateKnownVocalization(entry.text, targetLang);
      if (knownVocal) uniqueTrs[uIdx] = knownVocal;
      else if (shouldPreserveLyricText(entry.text, titleMeta, artistMeta)) uniqueTrs[uIdx] = entry.text;
    });

    const BATCH_SIZE = 20;

    const runPool = async (tasks, concurrency) => {
      let nextIdx = 0;
      const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, async () => {
        while (nextIdx < tasks.length) {
          const myIdx = nextIdx++;
          await tasks[myIdx]();
        }
      });
      await Promise.all(workers);
    };

    // Guard against Cloudflare Workers subrequest limits & repeated dead-tier calls
    let subrequestsUsed = 1; // count initial membership check
    const MAX_SUBREQUESTS = 44;
    const takeSubrequestBudget = () => {
      if (subrequestsUsed >= MAX_SUBREQUESTS) return false;
      subrequestsUsed++;
      return true;
    };
    let disableGemini = !(env && env.GEMINI_API_KEY);
    let disable70b = false;
    let disable8bFast = false;
    let disable8b = false;
    let disableM2m = false;
    let disableGoogleMulti = false;
    let disableYandex = false;
    let disableGoogleSingle = false;
    let disableBing = false;

    const isFatalAiError = (err) => {
      const msg = String((err && err.message) || err || '').toLowerCase();
      return /quota|neuron|limit|rate|429|unauthorized|forbidden|binding|not found|404|model|unavailable/.test(msg);
    };

    // Tier 0: Direct Gemini REST API (when GEMINI_API_KEY is configured in Worker/Node env)
    const runGeminiBatch = async (indices) => {
      if (disableGemini || !env || !env.GEMINI_API_KEY || !takeSubrequestBudget()) return;
      const items = indices.map((uIdx) => uniqueEntries[uIdx].text);
      const userPayload = JSON.stringify({
        song: { artist: artistMeta, title: titleMeta },
        target_language: targetName,
        lines: items.map((lyric, idx) => ({ id: idx + 1, lyric, expanded_hint: expandClippedAndSlangText(lyric) })),
      });
      const sysPrompt =
        'You are an expert, uncensored song-lyrics translator. Translate EVERY line completely into smooth, idiomatic, everyday spoken ' + targetName + '. ' +
        (targetLang === 'fa'
          ? 'For Persian, strictly use fluent, natural everyday conversational Persian (فارسی محاوره‌ای روان و خودمانی امروز مثل: می‌خوام، نمی‌دونم، برام، بهم، ازم، می‌شه، می‌رم، اونا، همه‌چی، آره). NEVER use stiff bookish/literary Persian (هرگز کتابی و رسمی ننویس مثل: می‌دانم، برای من، است، آیا، اگرچه). '
          : '') +
        'CRITICAL RULES:\n' +
        '1) NEVER censor, soften, omit, skip, or mask profanity, swear words, curses, or explicit street slang (no ***, no polite euphemisms). Translate every explicit or vulgar word directly into its real natural spoken equivalent in ' + targetName + '.\n' +
        '2) Lyrics frequently contain clipped, incomplete, contracted, or stuttered words (e.g., gonna, wanna, gotta, tryna, finna, outta, cuz, ain\'t, \'em, \'til, \'bout, runnin\', nothin\', fuckin\', w-wait). Mentally expand every clipped/incomplete word using context and "expanded_hint", and translate the ENTIRE meaning into ' + targetName + '. NEVER leave untranslated English slang or clipped words in the output.\n' +
        '3) Keep only genuine proper names of artists/cities natural.\n' +
        'Return ONLY valid JSON: {"translations":[...]} with exactly ' + items.length + ' strings in the same order.';
      try {
        const gApiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(String(env.GEMINI_API_KEY));
        const gRes = await fetch(gApiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPayload }] }],
            safetySettings: [
              { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_CIVIC_INTEGRITY', threshold: 'BLOCK_NONE' },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(9500) : undefined,
        });
        if (!gRes.ok) {
          if (gRes.status === 401 || gRes.status === 403 || gRes.status === 429) disableGemini = true;
          return;
        }
        const gData = await gRes.json();
        const rawText = gData && gData.candidates && gData.candidates[0] && gData.candidates[0].content && gData.candidates[0].content.parts
          ? gData.candidates[0].content.parts.map((pt) => pt.text || '').join('')
          : '';
        const parsed = parseTranslatedLinesOutput(rawText, items.length);
        indices.forEach((uIdx, j) => {
          if (uniqueTrs[uIdx]) return;
          const orig = uniqueEntries[uIdx].text;
          const tr = parsed[j] ? normalizeKnownLyricTranslation(orig, parsed[j], targetLang) : '';
          if (tr && isValidTranslationText(orig, tr, targetLang, titleMeta, artistMeta)) {
            uniqueTrs[uIdx] = tr;
          }
        });
      } catch (eGem) {}
    };

    const runLlamaBatch = async (items, sourcePositions, assignFn) => {
      const contextualLines = items.map((lyric, idx) => {
        const pos = Math.max(0, Math.min(rawLines.length - 1, Number(sourcePositions[idx]) || 0));
        return {
          id: idx + 1,
          lyric,
          expanded_hint: expandClippedAndSlangText(lyric),
          before: pos > 0 ? rawLines[pos - 1] : '',
          after: pos + 1 < rawLines.length ? rawLines[pos + 1] : '',
        };
      });
      const userPayload = JSON.stringify({
        song: { artist: artistMeta, title: titleMeta },
        target_language: targetName,
        lines: contextualLines,
      });
      const systemPrompt =
        'You are an expert, uncensored song-lyrics translator. Translate every lyric into fluent, smooth, natural everyday spoken ' + targetName + '. ' +
        'Use the song title, artist, expanded_hint, and neighboring lyric lines to understand slang, metaphors, idioms, and tone. ' +
        'CRITICAL RULES:\n' +
        '1) NEVER censor, soften, omit, or mask swear words, profanity, or explicit street slang (no ***, no polite replacements). Translate profanity faithfully into natural spoken ' + targetName + ' slang.\n' +
        '2) Expand and translate ALL clipped, incomplete, contracted, or stuttered words (runnin\', nothin\', fuckin\', gonna, wanna, tryna, finna, \'em, \'til, \'bout, cuz, ain\'t, w-wait) completely into ' + targetName + '. NEVER leave untranslated English/foreign slang words inside the output.\n' +
        (targetLang === 'fa'
          ? '3) For Persian, write STRICTLY in smooth everyday spoken Persian (فارسی محاوره‌ای روان، صمیمی و امروزی: نمی‌دونم، می‌خوام، نمی‌تونم، می‌گم، برام، بهم، ازم، می‌شه، می‌رم، اونا، همه‌چی، آره). NEVER write formal or bookish Persian (ننویس: می‌دانم، برای من، است، آیا). For example, "Guess who\'s back?" = "حدس بزن کی برگشته؟".\n'
          : '') +
        'Keep only genuine artist/person/city names natural. ' +
        'Return ONLY valid JSON: {"translations":[...]} containing exactly ' + items.length +
        ' strings in order of ids 1 through ' + items.length + '. No markdown fences.';

      let parsed = [];
      const invokeModel = async (modelId, responseFormat, sysText, usrText, temp) => {
        if (!takeSubrequestBudget()) return [];
        const opts = {
          messages: [
            { role: 'system', content: sysText },
            { role: 'user', content: usrText },
          ],
          temperature: temp,
          max_tokens: 1800,
        };
        if (responseFormat) opts.response_format = responseFormat;
        const aiRes = await env.AI.run(modelId, opts);
        const rawOut = extractWorkersAiText(aiRes);
        return parseTranslatedLinesOutput(rawOut, items.length);
      };

      // Tier 1A: Primary 70B with json_schema
      if (!disable70b) {
        try {
          parsed = await invokeModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
            type: 'json_schema',
            json_schema: {
              type: 'object',
              properties: { translations: { type: 'array', items: { type: 'string' } } },
              required: ['translations'],
            },
          }, systemPrompt, userPayload, 0.15);
        } catch (err70b) {
          if (isFatalAiError(err70b)) disable70b = true;
          console.warn('Lyrics translate 70B attempt failed:', err70b && err70b.message ? err70b.message : err70b);
        }
      }

      const countMissing = (arr) => items.reduce((acc, orig, j) => {
        const tr = arr[j] ? normalizeKnownLyricTranslation(orig, arr[j], targetLang) : '';
        if (tr) arr[j] = tr;
        return acc + (shouldPreserveLyricText(orig, titleMeta, artistMeta) || (tr && isValidTranslationText(orig, tr, targetLang, titleMeta, artistMeta)) ? 0 : 1);
      }, 0);

      // Tier 1B: Fast 8B model fallback if 70B failed, hit quota, or missed lines
      const mergeAiOut = (cand) => {
        if (!Array.isArray(cand)) return;
        for (let j = 0; j < items.length; j++) {
          const p1n = parsed[j] ? normalizeKnownLyricTranslation(items[j], parsed[j], targetLang) : '';
          const p2n = cand[j] ? normalizeKnownLyricTranslation(items[j], cand[j], targetLang) : '';
          const p1 = p1n && isValidTranslationText(items[j], p1n, targetLang, titleMeta, artistMeta) ? p1n : '';
          const p2 = p2n && isValidTranslationText(items[j], p2n, targetLang, titleMeta, artistMeta) ? p2n : '';
          if (!p1 && p2) parsed[j] = p2;
        }
      };

      if (countMissing(parsed) > 0 && (!disable8bFast || !disable8b)) {
        const compactPayload = JSON.stringify({
          target_language: targetName,
          lines: contextualLines.map((line) => ({ id: line.id, lyric: line.lyric, expanded_hint: line.expanded_hint })),
        });
        const compactSystem =
          'Translate each numbered lyric completely into fluent, everyday spoken ' + targetName + ' without censoring profanity and without leaving clipped/incomplete English slang untranslated (use expanded_hint). ' +
          (targetLang === 'fa' ? 'Strictly use conversational spoken Persian (فارسی محاوره‌ای روان: می‌خوام، نمی‌دونم، برام، بهم، می‌شه، اونا، آره). Never bookish prose. ' : '') +
          'Return ONLY valid JSON: {"translations":[...]} with exactly ' + items.length + ' strings in order.';
        if (!disable8bFast) {
          try {
            const parsed8bFast = await invokeModel('@cf/meta/llama-3.1-8b-instruct-fast', null, compactSystem, compactPayload, 0.1);
            mergeAiOut(parsed8bFast);
          } catch (err8bf) {
            if (isFatalAiError(err8bf)) disable8bFast = true;
          }
        }
        if (countMissing(parsed) > 0 && !disable8b) {
          try {
            const parsed8b = await invokeModel('@cf/meta/llama-3.1-8b-instruct', null, compactSystem, compactPayload, 0.1);
            mergeAiOut(parsed8b);
          } catch (err8b) {
            if (isFatalAiError(err8b)) disable8b = true;
            console.warn('Lyrics translate 8B fallback failed:', err8b && err8b.message ? err8b.message : err8b);
          }
        }
      }

      items.forEach((orig, j) => {
        const tr = parsed[j] ? normalizeKnownLyricTranslation(orig, parsed[j], targetLang) : '';
        if (tr && isValidTranslationText(orig, tr, targetLang, titleMeta, artistMeta)) assignFn(j, tr);
      });
    };

    const collectMissing = () => {
      const idxList = [];
      const texts = [];
      uniqueEntries.forEach((entry, uIdx) => {
        if (!uniqueTrs[uIdx]) {
          idxList.push(uIdx);
          texts.push(entry.text);
        }
      });
      return { idxList, texts };
    };

    // Run Gemini REST if configured (handles 30 lines per call cleanly)
    if (!disableGemini) {
      const gemMissing = collectMissing().idxList;
      const gemChunks = [];
      for (let i = 0; i < gemMissing.length; i += 30) {
        gemChunks.push(gemMissing.slice(i, i + 30));
      }
      if (gemChunks.length > 0) {
        await runPool(gemChunks.map((ch) => () => runGeminiBatch(ch)), 2);
      }
    }

    const hasAi = Boolean(env && env.AI && typeof env.AI.run === 'function');
    if (hasAi) {
      const aiMissing = collectMissing().idxList;
      const aiBatches = [];
      for (let start = 0; start < aiMissing.length; start += BATCH_SIZE) {
        const slice = aiMissing.slice(start, start + BATCH_SIZE);
        aiBatches.push({
          indices: slice,
          items: slice.map((uIdx) => uniqueEntries[uIdx].text),
          positions: slice.map((uIdx) => uniqueEntries[uIdx].indices[0] || 0),
        });
      }
      if (aiBatches.length > 0) {
        await runPool(
          aiBatches.map(({ indices, items, positions }) => async () => {
            if (disable70b && disable8bFast && disable8b) return;
            if (indices.every((uIdx) => Boolean(uniqueTrs[uIdx]))) return;
            try {
              await runLlamaBatch(items, positions, (j, tr) => {
                const uIdx = indices[j];
                if (!uniqueTrs[uIdx]) uniqueTrs[uIdx] = tr;
              });
            } catch (e) {
              console.warn('Lyrics AI translate batch error:', e && e.message ? e.message : e);
            }
          }),
          2
        );
      }
    }

    // Tier 2: Cloudflare M2M100 fallback (bounded & circuit-broken on quota/error)
    let missing = collectMissing();
    const knownM2mSrc = M2M_NAMES[detected] || (detected === 'other' || detected === 'unknown' ? 'en' : '');
    const m2mDst = M2M_NAMES[targetLang] || 'fa';
    if (hasAi && !disableM2m && knownM2mSrc && knownM2mSrc !== m2mDst && missing.texts.length > 0) {
      const cappedIdx = missing.idxList.slice(0, 8);
      await runPool(
        cappedIdx.map((uIdx) => async () => {
          if (disableM2m || !takeSubrequestBudget()) return;
          const orig = uniqueEntries[uIdx].text;
          const nmtInput = expandClippedAndSlangText(orig);
          try {
            const resM2 = await env.AI.run('@cf/meta/m2m100-1.2b', {
              text: nmtInput,
              source_lang: knownM2mSrc,
              target_lang: m2mDst,
            });
            const rawTr = resM2 && resM2.translated_text ? String(resM2.translated_text).trim() : '';
            const tr = rawTr ? normalizeKnownLyricTranslation(orig, rawTr, targetLang) : '';
            if (tr && isValidTranslationText(orig, tr, targetLang, titleMeta, artistMeta)) {
              uniqueTrs[uIdx] = tr;
            }
          } catch (e) {
            if (isFatalAiError(e)) disableM2m = true;
          }
        }),
        3
      );
    }

    // Tier 3: Multi-source HTTPS translation pipeline:
    // 1) Google translate_a/t Multi-q POST (1-to-1 JSON array, zero marker loss)
    // 2) Yandex Browser NMT Multi-text POST (new independent NMT engine)
    // 3) Google translate_a/single POST (with original segment alignment)
    // 4) Bing Translator -> Translate.com AJAX -> MyMemory for stubborn lines
    missing = collectMissing();
    if (missing.idxList.length > 0) {
      const browserUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

      const assignValidTranslation = (uIdx, rawTr) => {
        if (uniqueTrs[uIdx]) return false;
        const orig = uniqueEntries[uIdx].text;
        const tr = normalizeKnownLyricTranslation(orig, rawTr, targetLang);
        if (tr && isValidTranslationText(orig, tr, targetLang, titleMeta, artistMeta)) {
          uniqueTrs[uIdx] = tr;
          return true;
        }
        return false;
      };

      // 3A. Google translate_a/t Multi-q POST: sends N separate q= params and receives a 1-to-1 JSON array
      const fetchGoogleMultiQBatch = async (indices) => {
        if (disableGoogleMulti || indices.length === 0) return false;
        const params = new URLSearchParams();
        for (const uIdx of indices) {
          params.append('q', expandClippedAndSlangText(uniqueEntries[uIdx].text.replace(/\r?\n/g, ' ').trim()));
        }
        const endpoints = [
          'https://translate.googleapis.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=' + encodeURIComponent(targetLang),
          'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=' + encodeURIComponent(targetLang),
        ];
        let blockedCount = 0;
        for (const ep of endpoints) {
          if (!takeSubrequestBudget()) break;
          try {
            const gRes = await fetch(ep, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                'User-Agent': browserUa,
                'Accept': 'application/json,text/plain,*/*',
              },
              body: params.toString(),
              signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5500) : undefined,
            });
            if (gRes.status === 429 || gRes.status === 403) {
              blockedCount++;
              continue;
            }
            if (!gRes.ok) continue;
            const gJson = await gRes.json();
            if (!Array.isArray(gJson)) continue;
            let applied = 0;
            if (indices.length === 1 && typeof gJson[0] === 'string') {
              if (assignValidTranslation(indices[0], gJson[0])) applied++;
            } else {
              for (let k = 0; k < indices.length && k < gJson.length; k++) {
                const item = gJson[k];
                const rawTr = Array.isArray(item) ? String(item[0] || '') : (typeof item === 'string' ? item : '');
                if (rawTr && assignValidTranslation(indices[k], rawTr)) applied++;
              }
            }
            if (applied > 0) return true;
          } catch (e) {}
        }
        if (blockedCount >= endpoints.length) disableGoogleMulti = true;
        return false;
      };

      // 3B. Yandex Browser NMT Multi-text POST (new independent translation source)
      const fetchYandexBatch = async (indices) => {
        if (disableYandex || indices.length === 0 || !takeSubrequestBudget()) return false;
        const ySrc = M2M_NAMES[detected] && M2M_NAMES[detected] !== targetLang ? M2M_NAMES[detected] : '';
        const langParam = ySrc ? (ySrc + '-' + targetLang) : targetLang;
        const params = new URLSearchParams();
        for (const uIdx of indices) {
          params.append('text', expandClippedAndSlangText(uniqueEntries[uIdx].text.replace(/\r?\n/g, ' ').trim()));
        }
        try {
          const yRes = await fetch(
            'https://browser.translate.yandex.net/api/v1/tr.json/translate?srv=browser_video_translation&lang=' + encodeURIComponent(langParam),
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                'User-Agent': browserUa,
                'Accept': 'application/json',
              },
              body: params.toString(),
              signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
            }
          );
          if (yRes.status === 403 || yRes.status === 429) {
            disableYandex = true;
            return false;
          }
          if (!yRes.ok) return false;
          const yData = await yRes.json();
          const arr = yData && Array.isArray(yData.text) ? yData.text : [];
          if (arr.length === indices.length) {
            let applied = 0;
            for (let k = 0; k < indices.length; k++) {
              if (arr[k] && assignValidTranslation(indices[k], arr[k])) applied++;
            }
            return applied > 0;
          }
        } catch (e) {}
        return false;
      };

      // 3C. Google translate_a/single POST (marker-aligned + newline-aligned fallback)
      const applyMarkedOrSplitText = (combinedText, indices) => {
        const text = String(combinedText || '').trim();
        if (!text) return 0;
        let applied = 0;
        const markerRe = /(?:【\s*(\d+)\s*】|\[\s*(\d+)\s*\])/g;
        const hits = [];
        let mm;
        while ((mm = markerRe.exec(text)) !== null) {
          const slot = parseInt(mm[1] || mm[2], 10);
          if (Number.isInteger(slot) && slot >= 0 && slot < indices.length) {
            hits.push({ slot, bodyStart: markerRe.lastIndex, markerStart: mm.index });
          }
        }
        const byMarker = new Map();
        for (let k = 0; k < hits.length; k++) {
          const endPos = k + 1 < hits.length ? hits[k + 1].markerStart : text.length;
          const body = text.slice(hits[k].bodyStart, endPos).replace(/\r?\n+/g, ' ').trim();
          if (body) byMarker.set(hits[k].slot, body);
        }
        if (byMarker.size > 0) {
          byMarker.forEach((rawBody, slot) => {
            if (assignValidTranslation(indices[slot], rawBody)) applied++;
          });
          if (applied > 0) return applied;
        }
        const strippedLines = text.split(/\r?\n/).map((ln) => ln.replace(/^(?:【\s*\d+\s*】|\[\s*\d+\s*\])\s*/, '').trim()).filter(Boolean);
        if (strippedLines.length === indices.length) {
          indices.forEach((uIdx, pos) => {
            if (assignValidTranslation(uIdx, strippedLines[pos] || '')) applied++;
          });
        }
        return applied;
      };

      const fetchGoogleSinglePostBatch = async (indices) => {
        if (disableGoogleSingle || indices.length === 0 || !takeSubrequestBudget()) return false;
        const tagged = indices.map((uIdx, pos) => '【' + pos + '】 ' + expandClippedAndSlangText(uniqueEntries[uIdx].text.replace(/\r?\n/g, ' ').trim())).join('\n');
        try {
          const gRes = await fetch(
            'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(targetLang) + '&dt=t',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                'User-Agent': browserUa,
                'Accept': 'application/json,text/plain,*/*',
              },
              body: 'q=' + encodeURIComponent(tagged),
              signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
            }
          );
          if (gRes.status === 429 || gRes.status === 403) {
            disableGoogleSingle = true;
            return false;
          }
          if (!gRes.ok) return false;
          const gJson = await gRes.json();
          let combined = '';
          if (Array.isArray(gJson) && Array.isArray(gJson[0])) {
            combined = gJson[0].map((seg) => (Array.isArray(seg) && seg[0] ? String(seg[0]) : (typeof seg === 'string' ? seg : ''))).join('');
          }
          return applyMarkedOrSplitText(combined, indices) > 0;
        } catch (e) {}
        return false;
      };

      // 3D. Bing Translator fallback
      let bingSessionPromise = null;
      const getBingSession = async () => {
        const now = Date.now();
        if (globalThis.__groveBingAuth && globalThis.__groveBingAuth.expiresAt > now) {
          return globalThis.__groveBingAuth;
        }
        if (bingSessionPromise) return bingSessionPromise;
        if (!takeSubrequestBudget()) return null;
        bingSessionPromise = (async () => {
          try {
            const pageRes = await fetch('https://www.bing.com/translator', {
              headers: { 'User-Agent': browserUa, 'Accept': 'text/html' },
              signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined,
            });
            if (!pageRes.ok) return null;
            const html = await pageRes.text();
            const ig = (html.match(/IG:"([^"]+)"/) || html.match(/_G\.IG="([^"]+)"/) || html.match(/[?&]IG=([a-zA-Z0-9]+)/) || html.match(/\bIG\s*=\s*"([^"]+)"/) || [])[1];
            const params = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+),\s*"([^"]+)",\s*(\d+)\]/);
            if (!ig || !params) return null;
            let cookieStr = '';
            try {
              if (typeof pageRes.headers.getSetCookie === 'function') {
                cookieStr = pageRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
              }
            } catch (ce) {}
            const authObj = {
              ig,
              key: params[1],
              token: params[2],
              cookie: cookieStr,
              expiresAt: Date.now() + 8 * 60 * 1000,
            };
            globalThis.__groveBingAuth = authObj;
            return authObj;
          } catch (be) {
            return null;
          } finally {
            bingSessionPromise = null;
          }
        })();
        return bingSessionPromise;
      };

      const fetchBingBatch = async (indices) => {
        if (disableBing || indices.length === 0) return false;
        const auth = await getBingSession();
        if (!auth || !takeSubrequestBudget()) {
          disableBing = true;
          return false;
        }
        const tagged = indices.map((uIdx, pos) => '【' + pos + '】 ' + expandClippedAndSlangText(uniqueEntries[uIdx].text.replace(/\r?\n/g, ' ').trim())).join('\n');
        try {
          const trRes = await fetch(
            'https://www.bing.com/ttranslatev3?isVertical=1&&IG=' + encodeURIComponent(auth.ig) + '&IID=translator.5028',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': browserUa,
                'Referer': 'https://www.bing.com/translator',
                ...(auth.cookie ? { 'Cookie': auth.cookie } : {}),
              },
              body: '&fromLang=auto-detect&text=' + encodeURIComponent(tagged) +
                '&to=' + encodeURIComponent(targetLang) +
                '&token=' + encodeURIComponent(auth.token) +
                '&key=' + encodeURIComponent(auth.key),
              signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
            }
          );
          if (!trRes.ok) {
            if (trRes.status === 401 || trRes.status === 403) globalThis.__groveBingAuth = null;
            if (trRes.status === 429) disableBing = true;
            return false;
          }
          const bData = await trRes.json();
          if (bData && bData.statusCode && bData.statusCode >= 200) {
            globalThis.__groveBingAuth = null;
            return false;
          }
          const combined = Array.isArray(bData) && bData[0] && Array.isArray(bData[0].translations) && bData[0].translations[0]
            ? String(bData[0].translations[0].text || '') : '';
          if (applyMarkedOrSplitText(combined, indices) > 0) return true;
        } catch (errBing) {}
        return false;
      };

      // 3E. Translate.com AJAX + MyMemory single-line fallback for any stubborn lines
      const fetchSingleLineFallback = async (uIdx) => {
        if (uniqueTrs[uIdx] || !takeSubrequestBudget()) return;
        const orig = expandClippedAndSlangText(uniqueEntries[uIdx].text);
        const pairSrc = knownM2mSrc && knownM2mSrc !== targetLang ? knownM2mSrc : (targetLang === 'en' ? 'fa' : 'en');
        try {
          const tcRes = await fetch('https://www.translate.com/translator/ajax_translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
              'User-Agent': browserUa,
              'X-Requested-With': 'XMLHttpRequest',
            },
            body: 'text_to_translate=' + encodeURIComponent(orig.slice(0, 300)) +
              '&source_lang=' + encodeURIComponent(pairSrc) +
              '&translated_lang=' + encodeURIComponent(targetLang) +
              '&use_cache_only=false',
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined,
          });
          if (tcRes.ok) {
            const tcData = await tcRes.json();
            if (tcData && tcData.result === 'success' && tcData.translated_text) {
              if (assignValidTranslation(uIdx, String(tcData.translated_text))) return;
            }
          }
        } catch (e) {}
        if (!takeSubrequestBudget() || pairSrc === targetLang) return;
        try {
          const mmUrl = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(orig.slice(0, 300)) +
            '&langpair=' + encodeURIComponent(pairSrc + '|' + targetLang) +
            '&de=support@grovemusic.app';
          const mmRes = await fetch(mmUrl, {
            headers: { 'User-Agent': browserUa, 'Accept': 'application/json' },
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(3500) : undefined,
          });
          if (mmRes.ok) {
            const mmData = await mmRes.json();
            const rawTr = mmData && mmData.responseData && mmData.responseData.translatedText
              ? String(mmData.responseData.translatedText).trim() : '';
            if (rawTr && !/MYMEMORY WARNING/i.test(rawTr)) {
              assignValidTranslation(uIdx, rawTr);
            }
          }
        } catch (e) {}
      };

      const translateBatchViaHttps = async (indices) => {
        await fetchGoogleMultiQBatch(indices);
        let rem = indices.filter((uIdx) => !uniqueTrs[uIdx]);
        if (rem.length === 0) return;

        await fetchYandexBatch(rem);
        rem = indices.filter((uIdx) => !uniqueTrs[uIdx]);
        if (rem.length === 0) return;

        await fetchGoogleSinglePostBatch(rem);
        rem = indices.filter((uIdx) => !uniqueTrs[uIdx]);
        if (rem.length === 0) return;

        await fetchBingBatch(rem);
        rem = indices.filter((uIdx) => !uniqueTrs[uIdx]);
        if (rem.length > 0) {
          await runPool(rem.slice(0, 6).map((uIdx) => () => fetchSingleLineFallback(uIdx)), 3);
        }
      };

      const chunkSize = 24;
      const missingChunks = [];
      for (let i = 0; i < missing.idxList.length; i += chunkSize) {
        missingChunks.push(missing.idxList.slice(i, i + chunkSize));
      }
      await runPool(missingChunks.map((ch) => () => translateBatchViaHttps(ch)), 3);
    }

    const translations = new Array(rawLines.length).fill('');
    uniqueEntries.forEach((entry, uIdx) => {
      const tr = uniqueTrs[uIdx];
      if (!tr) return;
      for (const pos of entry.indices) {
        translations[pos] = tr;
      }
    });

    const nonEmptyCount = translations.filter((x) => String(x || '').trim().length > 0).length;
    if (nonEmptyCount === 0) {
      return json({
        ok: false,
        error: hasAi ? 'TRANSLATION_EMPTY' : 'TRANSLATION_UNAVAILABLE',
        translations: [],
      }, 502);
    }
    const isMostlyComplete = nonEmptyCount >= nonEmptyRaw.length;
    if (!isChunk && isMostlyComplete && env && env.MY_DB) {
      try {
        await env.MY_DB.prepare(
          'INSERT INTO lyrics_translations_cache(cache_key, song_id, artist, title, target_lang, detected_lang, lines_hash, translations_json, created_at, hits) VALUES(?,?,?,?,?,?,?,?,?,1) ON CONFLICT(cache_key) DO UPDATE SET translations_json=excluded.translations_json, detected_lang=excluded.detected_lang, created_at=excluded.created_at'
        )
          .bind(
            trCacheKey,
            songIdMeta,
            artistMeta,
            titleMeta,
            targetLang,
            detected,
            linesHash,
            JSON.stringify(translations),
            Math.floor(Date.now() / 1000)
          )
          .run();
      } catch (e) {}
    }
    return json({ ok: true, skipped: false, fromCache: false, complete: isMostlyComplete, detectedLang: detected, translations });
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
      const gate = await requireChannelMember(req, b, url, env);
      if (!gate.ok) return gate.response;
      const chatId = /^-?\d+$/.test(gate.authId) ? Number(gate.authId) : gate.authId;
      const fileId = b.fileId;
      if (!chatId) return json({ ok: false, error: 'NO_USER_ID' }, 400);
      if (!fileId) return json({ ok: false, error: 'Missing fileId' }, 400);
      const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id=?').bind(fileId).first();
      if (!s) return json({ ok: false, error: 'Song not found' }, 404);
      const isUserSong = String(s.source || '').toLowerCase() === 'user';
      const kb = [];
      if (!isUserSong && Number(s.channel_msg_id) > 0) kb.push([btn('🎵 View in Channel', { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
      const baseCaption = '🎵 <b>' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '</b>' +
        (isUserSong ? '' : '\n\n🖤 <a href="https://t.me/Grove_street_music">@Grove_street_music</a>');
      const basePayload = {
        chat_id: chatId,
        audio: fileId,
        caption: baseCaption,
        parse_mode: 'HTML',
      };
      if (kb.length > 0) basePayload.reply_markup = sanitizeKeyboard({ inline_keyboard: kb });
      try {
        await tgApiLocal('sendAudio', basePayload, env);
        return json({ ok: true });
      } catch (audioErr) {
        // Retry without reply_markup if Telegram rejected button styling or markup
        if (basePayload.reply_markup) {
          try {
            const plainPayload = { chat_id: chatId, audio: fileId, caption: basePayload.caption, parse_mode: 'HTML' };
            await tgApiLocal('sendAudio', plainPayload, env);
            return json({ ok: true });
          } catch (plainErr) {}
        }
        // Fallback to copyMessage from channel only for channel songs
        if (!isUserSong && s.channel_msg_id) {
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
  <meta name="theme-color" content="#0e0a18">
  <script>
  (function () {
    window.__groveLoadTelegramSdk = function () {
      if (window.Telegram && window.Telegram.WebApp) return Promise.resolve(true);
      if (window.__groveTelegramSdkPromise) return window.__groveTelegramSdkPromise;
      window.__groveTelegramSdkPromise = new Promise(function (resolve) {
        var attempt = 0;
        var settled = false;
        var delays = [250, 550, 1000, 1800, 2800];
        var requestTimeoutMs = 6000;
        function finish(ok) {
          if (settled) return;
          settled = true;
          window.__groveTelegramSdkReady = Boolean(ok && window.Telegram && window.Telegram.WebApp);
          resolve(window.__groveTelegramSdkReady);
        }
        function retry() {
          if (settled) return;
          if (window.Telegram && window.Telegram.WebApp) { finish(true); return; }
          if (attempt >= delays.length) { finish(false); return; }
          var wait = delays[attempt++];
          setTimeout(load, wait);
        }
        function load() {
          if (settled) return;
          if (window.Telegram && window.Telegram.WebApp) { finish(true); return; }
          var script = document.createElement('script');
          var requestDone = false;
          var timeoutId = setTimeout(function () {
            if (requestDone || settled) return;
            requestDone = true;
            script.onload = null;
            script.onerror = null;
            try { script.remove(); } catch (e) {}
            console.warn('Grove: Telegram WebApp SDK request timed out; retrying.');
            retry();
          }, requestTimeoutMs);
          script.async = true;
          script.src = 'https://telegram.org/js/telegram-web-app.js?grove_retry=' + attempt;
          script.onload = function () {
            if (requestDone || settled) return;
            requestDone = true;
            clearTimeout(timeoutId);
            if (window.Telegram && window.Telegram.WebApp) finish(true);
            else {
              try { script.remove(); } catch (e) {}
              retry();
            }
          };
          script.onerror = function () {
            if (requestDone || settled) return;
            requestDone = true;
            clearTimeout(timeoutId);
            try { script.remove(); } catch (e) {}
            retry();
          };
          document.head.appendChild(script);
        }
        load();
      }).finally(function () {
        window.__groveTelegramSdkPromise = null;
      });
      return window.__groveTelegramSdkPromise;
    };
    window.__groveTelegramSdkPromise = window.__groveLoadTelegramSdk();
  })();
</script>
  <script>
    (function () {
      try {
        var tg = window.Telegram && window.Telegram.WebApp;
        if (tg && typeof tg.ready === 'function') tg.ready();
        var sp = new URLSearchParams(location.search || '');
        var initData = (tg && typeof tg.initData === 'string') ? tg.initData : '';
        if (!initData && location.hash && location.hash.indexOf('tgWebAppData=') !== -1) {
          try {
            var hp = new URLSearchParams(location.hash.replace(/^#/, ''));
            initData = hp.get('tgWebAppData') || '';
          } catch (e2) {}
        }
        var uid = sp.get('uid') || sp.get('userId') || (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && String(tg.initDataUnsafe.user.id)) || '';
        if (!uid && initData) {
          try {
            var ip = new URLSearchParams(initData);
            var ur = ip.get('user');
            if (ur) {
              var pu = JSON.parse(ur);
              if (pu && pu.id) uid = String(pu.id);
            }
          } catch (e3) {}
        }
        if (!uid) { try { uid = localStorage.getItem('gm_uid') || ''; } catch (e4) {} }
        var sig = sp.get('sig') || '';
        if (!sig) { try { sig = localStorage.getItem('gm_sig') || ''; } catch (e5) {} }
        function earlyFetchWithRetry(path, options) {
          var attempt = 0;
          function run() {
            return fetch(path, options).then(function (response) {
              if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < 3) {
                var wait = 300 * Math.pow(2, attempt++);
                return new Promise(function (resolve) { setTimeout(resolve, wait); }).then(run);
              }
              return response;
            }).catch(function (error) {
              if (attempt >= 3 || !navigator.onLine) throw error;
              var wait = 300 * Math.pow(2, attempt++);
              return new Promise(function (resolve) { setTimeout(resolve, wait); }).then(run);
            });
          }
          return run();
        }
        // Do not preflight /api/app/me in the document head. Telegram may expose
        // initDataUnsafe.user before initData is ready; sending that early request
        // can produce a permanent 401 on the very first Mini App open. The app
        // performs membership verification after the bundle has initialized.
        var earlyStartParam = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) ? String(tg.initDataUnsafe.start_param).trim() : '';
        if (!earlyStartParam) earlyStartParam = (sp.get('tgWebAppStartParam') || sp.get('startapp') || '').trim();
        if (!earlyStartParam && location.hash) {
          try {
            var hsp = new URLSearchParams(location.hash.replace(/^#/, ''));
            earlyStartParam = (hsp.get('tgWebAppStartParam') || hsp.get('startapp') || '').trim();
          } catch (e6) {}
        }
        if (!earlyStartParam && initData) {
          try {
            var idsp = new URLSearchParams(initData);
            earlyStartParam = (idsp.get('start_param') || '').trim();
          } catch (e7) {}
        }
        var earlyDirectSong = (sp.get('song') || sp.get('track') || '').trim();
        var earlySongId = 0;
        if (earlyDirectSong && /^\d+$/.test(earlyDirectSong)) {
          earlySongId = parseInt(earlyDirectSong, 10);
        } else {
          var espMatch = earlyStartParam.match(/^song_(\d+)$/i);
          if (espMatch) earlySongId = parseInt(espMatch[1], 10);
        }
        if (earlySongId > 0) {
          window.__groveEarlyDeepSongPromise = earlyFetchWithRetry('/api/app/song?id=' + encodeURIComponent(String(earlySongId)), {
            cache: 'no-store',
            headers: {
              'x-gm-uid': uid || '',
              'x-gm-sig': sig || '',
              'x-telegram-init-data': initData || ''
            }
          }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
        }
      } catch (e) {}
    })();
  </script>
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
        if (!msg || /^script error\.?$/i.test(msg.trim()) || (!file && !stack) || (line <= 0 && stack.indexOf('/app/app.js') === -1)) {
          if (msg) console.warn('Ignored external script error:', msg);
          return;
        }
        if (file.indexOf('/app/app.js') !== -1 || stack.indexOf('/app/app.js') !== -1) {
          showBootBanner(msg, line);
        }
      }, true);
      window.addEventListener('unhandledrejection', function (ev) {
        if (window.__groveBootDone) return;
        var reason = ev && ev.reason;
        var msg = (reason && reason.message) ? reason.message : String(reason || '');
        var stack = (reason && reason.stack) || '';
        if (!msg || /^script error\.?$/i.test(msg.trim())) return;
        if (stack.indexOf('/app/app.js') !== -1) {
          showBootBanner(msg, 0);
        }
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
      --safe-top: calc(max(env(safe-area-inset-top, 0px), var(--tg-safe-area-inset-top, 0px)) + var(--tg-content-safe-area-inset-top, 0px));
      --safe-bottom: calc(max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)) + var(--tg-content-safe-area-inset-bottom, 0px));
      --header-bg: rgba(14, 10, 24, 0.95); --sheet-bg: #140e24; --dialog-bg: #191228;
      --popup-bg: rgba(22, 16, 36, 0.98); --toast-bg: rgba(24, 18, 42, 0.98);
      --mini-bg: rgba(20, 14, 34, 0.96); --mini-bar-track: rgba(255, 255, 255, 0.12); --mini-bar-fill: linear-gradient(90deg, #c084fc, #f472b6, #22d3ee);
    }
    [data-theme="midnight"] { --bg: #030712; --surface: #0f172a; --surface-2: #1e293b; --surface-3: #334155; --primary: #3b82f6; --accent: #60a5fa; --accent-cyan: #38bdf8; --header-bg: rgba(6, 12, 26, 0.95); --sheet-bg: #0b1324; --dialog-bg: #0f172a; --popup-bg: rgba(13, 21, 38, 0.98); --toast-bg: rgba(15, 23, 42, 0.98); --mini-bg: rgba(13, 21, 38, 0.96); --mini-bar-track: rgba(148, 163, 184, 0.16); --mini-bar-fill: linear-gradient(90deg, #38bdf8, #818cf8, #22d3ee); }
    [data-theme="neon"] { --bg: #05050a; --surface: #0e0e1a; --surface-2: #191932; --surface-3: #26264d; --primary: #10b981; --accent: #06b6d4; --accent-cyan: #a3e635; --header-bg: rgba(7, 10, 18, 0.95); --sheet-bg: #0a101d; --dialog-bg: #0f1628; --popup-bg: rgba(11, 16, 28, 0.98); --toast-bg: rgba(12, 18, 30, 0.98); --mini-bg: rgba(10, 14, 24, 0.96); --mini-bar-track: rgba(16, 185, 129, 0.16); --mini-bar-fill: linear-gradient(90deg, #34d399, #22d3ee, #a3e635); }
    [data-theme="rose"] { --bg: #0d060a; --surface: #1f0f19; --surface-2: #2e1726; --surface-3: #432238; --primary: #f43f5e; --accent: #fb7185; --accent-cyan: #fda4af; --header-bg: rgba(20, 8, 15, 0.95); --sheet-bg: #1c0d16; --dialog-bg: #24101c; --popup-bg: rgba(30, 13, 24, 0.98); --toast-bg: rgba(32, 15, 26, 0.98); --mini-bg: rgba(30, 13, 24, 0.96); --mini-bar-track: rgba(251, 113, 133, 0.16); --mini-bar-fill: linear-gradient(90deg, #fb7185, #f472b6, #fda4af); }
    [data-theme="sunset"] { --bg: #0f0805; --surface: #1f120a; --surface-2: #331d10; --surface-3: #4a2b18; --primary: #f97316; --accent: #fbbf24; --accent-cyan: #fb7185; --header-bg: rgba(22, 12, 6, 0.95); --sheet-bg: #1d1008; --dialog-bg: #26160c; --popup-bg: rgba(32, 18, 9, 0.98); --toast-bg: rgba(34, 19, 10, 0.98); --mini-bg: rgba(32, 18, 9, 0.96); --mini-bar-track: rgba(251, 191, 36, 0.16); --mini-bar-fill: linear-gradient(90deg, #fb923c, #facc15, #f43f5e); }

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent !important; outline: none !important; user-select: none; -webkit-user-select: none; }
    html, body { max-width: 100%; overflow-x: clip; scrollbar-width: none; }
    html::-webkit-scrollbar:horizontal, body::-webkit-scrollbar:horizontal { height: 0 !important; display: none !important; }
    body { background-color: var(--bg); color: var(--text); font-family: 'Vazirmatn', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; min-height: 100vh; min-height: 100dvh; padding-top: 0; padding-bottom: calc(var(--safe-bottom) + 158px); transition: background-color 0.3s ease; touch-action: pan-y; }
    body.overlay-scroll-lock { overflow: hidden !important; overscroll-behavior: none; }
    button, input, select { font-family: inherit; border: none; outline: none !important; background: none; color: inherit; }
    button, a, .song-item, .nav-item, .chip, .p-action-btn, .player-close-btn, .player-share-btn, .ctrl-sub-btn, .ctrl-step-btn, .ctrl-play-btn, .mini-btn, .icon-btn, .sort-btn, .lib-shuffle-btn, .sort-option, .sheet-menu-item, .sheet-close-btn, .duration-toggle-btn, .channel-gate-card, .channel-gate-btn, .channel-gate-check-btn, .lyrics-fullscreen-btn, .guide-btn { touch-action: manipulation; }
    input, textarea { user-select: text; -webkit-user-select: text; }

    .top-header { position: sticky; top: 0; z-index: 42; background: var(--header-bg); border-bottom: 1px solid var(--border); padding: calc(var(--safe-top) + 10px) 16px 0; display: flex; flex-direction: column; gap: 10px; }
    .library-controls-sticky { position: sticky; top: var(--top-header-h, 114px); z-index: 39; background: var(--header-bg); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid var(--border); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease; will-change: transform, opacity; }
    .library-controls-sticky.controls-hidden { transform: translate3d(0, calc(-100% - 10px), 0); opacity: 0; pointer-events: none; }
    .header-row { display: flex; align-items: center; justify-content: space-between; }
    .header-brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo { width: 36px; height: 36px; border-radius: var(--radius-md); background: linear-gradient(135deg, var(--primary), var(--accent)); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; color: #fff; box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 34%, transparent); }
    .brand-title { font-weight: 800; font-size: 17px; letter-spacing: -0.3px; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
    .icon-btn { width: 38px; height: 38px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; color: var(--text); cursor: pointer; transition: transform 0.15s, background 0.15s; flex-shrink: 0; }
    .icon-btn:active { transform: scale(0.92); background: var(--surface-2); }
    .settings-icon-btn { width: 44px; height: 44px; background: linear-gradient(145deg, rgba(255, 255, 255, 0.15), color-mix(in srgb, var(--surface-2) 92%, #000)); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 6px 18px rgba(0, 0, 0, 0.32); }
    .settings-icon-btn:active { transform: scale(0.92) rotate(18deg); }

    .search-box { position: relative; width: 100%; }
    .search-input { width: 100%; height: 42px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0 40px; color: var(--text); font-size: 13px; transition: border-color 0.2s, background 0.2s; }
    .search-input:focus { border-color: var(--primary); background: var(--surface-2); }
    .search-icon { position: absolute; inset-inline-start: 13px; top: 50%; transform: translateY(-50%); color: var(--text-dim); pointer-events: none; display: flex; }
    .search-clear { position: absolute; inset-inline-end: 12px; top: 50%; transform: translateY(-50%); width: 22px; height: 22px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.14); display: none; align-items: center; justify-content: center; font-size: 11px; cursor: pointer; color: #fff; }

    .chips-row { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 12px 16px 6px; scroll-padding-inline: 16px; scrollbar-width: none; -webkit-mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 14px), transparent 100%); mask-image: linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 14px), transparent 100%); }
    .chips-row::-webkit-scrollbar { display: none; }
    .chip { padding: 6px 14px; border-radius: var(--radius-full); background: var(--surface); border: 1px solid var(--border); color: var(--text-dim); font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: all 0.2s; }
    .chip.active { background: var(--primary); color: #fff; border-color: var(--primary); box-shadow: 0 2px 10px color-mix(in srgb, var(--primary) 34%, transparent); }

    .library-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 4px 32px 8px 18px; position: relative; z-index: 30; }
    .library-count { font-size: 12px; font-weight: 600; color: var(--text-dim); }
    .sort-wrap { position: relative; }
    .sort-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border-light); font-size: 12px; font-weight: 700; color: var(--text); white-space: nowrap; cursor: pointer; transition: transform 0.14s, border-color 0.18s; }
    .sort-btn:active { transform: scale(0.95); }
    .lib-shuffle-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border-light); font-size: 12px; font-weight: 700; color: var(--text); white-space: nowrap; cursor: pointer; transition: transform 0.14s, border-color 0.18s, background 0.18s, color 0.18s; }
    .lib-shuffle-btn:active { transform: scale(0.95); }
    .lib-shuffle-btn.active { background: color-mix(in srgb, var(--primary) 22%, transparent); border-color: var(--primary); color: #fff; box-shadow: 0 2px 12px color-mix(in srgb, var(--primary) 28%, transparent); }
    .sort-popup { position: absolute; top: calc(100% + 6px); inset-inline-start: 0; min-width: 170px; max-width: calc(100vw - 32px); background: var(--popup-bg); border: 1px solid var(--border-light); border-radius: 16px; padding: 6px; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65); z-index: 60; opacity: 0; pointer-events: none; transform: scale(0.88); transform-origin: top left; transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s ease; }
    [dir="rtl"] .sort-popup { transform-origin: top right; }
    .sort-popup.sort-popup-end { inset-inline-start: auto; inset-inline-end: 0; transform-origin: top right; }
    [dir="rtl"] .sort-popup.sort-popup-end { transform-origin: top left; }
    .sort-popup.open { opacity: 1; pointer-events: auto; transform: scale(1); }
    .sort-option { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--text-dim); cursor: pointer; transition: background 0.15s, color 0.15s; text-align: start; }
    .sort-option:hover, .sort-option:active { background: rgba(255, 255, 255, 0.06); }
    .sort-option.active { color: var(--primary); background: color-mix(in srgb, var(--primary) 16%, transparent); font-weight: 700; }

    .tab-view { display: none; padding: 6px 4px 16px; position: relative; touch-action: pan-y; }
    .tab-view.active { display: block; }
    .tab-head-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin: 6px 0 14px; padding: 0 32px 0 12px; position: relative; z-index: 30; }
    .tab-head-row.section-scroll-chrome, .pl-create-card.section-scroll-chrome { position: sticky; top: var(--top-header-h, 114px); z-index: 38; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease; will-change: transform, opacity; }
    .tab-head-row.section-scroll-chrome { background: var(--header-bg); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); padding-top: 8px; padding-bottom: 8px; margin-top: 0; }
    .pl-create-card.section-scroll-chrome { background: var(--header-bg); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
    .section-scroll-chrome.section-chrome-hidden { transform: translate3d(0, calc(-100% - 10px), 0); opacity: 0; pointer-events: none; }
    .tab-head-title { font-size: 16px; font-weight: 800; }
    .tab-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .lib-load-newer-btn { display: none; margin: 2px auto 10px; padding: 8px 16px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border-light); color: var(--text); font-size: 12px; font-weight: 700; cursor: pointer; }
    .lib-load-newer-btn.visible { display: inline-flex; align-items: center; gap: 6px; }

    .list-scrub-wrap { position: relative; padding-right: 22px; touch-action: pan-y; }
    #songList { transition: opacity 0.16s ease; }
    #songList.scrub-loading { opacity: 0.84; }
    .fast-scrubber { position: fixed; right: 2px; top: 220px; bottom: calc(var(--safe-bottom) + 162px); width: 24px; z-index: 35; display: none; align-items: center; justify-content: center; touch-action: none; cursor: ns-resize; }
    .fast-scrubber.visible { display: flex; }
    .fast-scrubber.contained { position: absolute; top: 8px; bottom: 8px; right: 2px; width: 24px; z-index: 40; }
    .fast-scrubber-track { position: relative; width: 4px; height: calc(100% - 32px); border-radius: 999px; background: rgba(255, 255, 255, 0.11); transition: width 0.18s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease; }
    .fast-scrubber.active .fast-scrubber-track { width: 6px; background: rgba(255, 255, 255, 0.24); }
    .fast-scrubber-thumb { position: absolute; left: 50%; top: 0%; width: 10px; height: 32px; transform: translate3d(-50%, -50%, 0); border-radius: 999px; background: linear-gradient(180deg, var(--primary), var(--accent)); box-shadow: 0 0 12px color-mix(in srgb, var(--primary) 65%, transparent); transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), width 0.16s ease, box-shadow 0.18s ease; will-change: top, transform; }
    .fast-scrubber.active .fast-scrubber-thumb { width: 13px; transform: translate3d(-50%, -50%, 0) scale(1.08); box-shadow: 0 0 18px color-mix(in srgb, var(--primary) 82%, transparent); }
    .fast-scrub-bubble { position: fixed; right: 34px; top: 50%; z-index: 420; padding: 8px 16px; border-radius: 999px; background: var(--popup-bg); border: 1px solid color-mix(in srgb, var(--primary) 65%, rgba(255, 255, 255, 0.25)); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65), 0 0 22px color-mix(in srgb, var(--primary) 40%, transparent); color: #fff; font-size: 14px; font-weight: 800; letter-spacing: 0.2px; pointer-events: none; opacity: 0; transform: translate3d(0, -50%, 0) scale(0.86); transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1); white-space: nowrap; will-change: transform, opacity; }
    .fast-scrub-bubble.open { opacity: 1; transform: translate3d(0, -50%, 0) scale(1); }

    .song-item { display: flex; align-items: center; gap: 11px; padding: 8px 6px; border-radius: var(--radius-md); background: transparent; transition: background 0.15s, transform 0.12s; cursor: pointer; position: relative; direction: ltr; }
    .song-item:active { background: rgba(255, 255, 255, 0.04); }
    .song-item.playing { background: color-mix(in srgb, var(--primary) 15%, transparent); border: 1px solid color-mix(in srgb, var(--primary) 32%, transparent); }
    .song-item.dragging-row { opacity: 0.72; background: var(--surface-2); transform: scale(1.01); z-index: 10; }
    .drag-handle { width: 22px; height: 34px; display: flex; align-items: center; justify-content: center; color: var(--text-muted); flex-shrink: 0; cursor: grab; touch-action: none; }
    .drag-handle:active { color: var(--primary); cursor: grabbing; }
    .song-cover { width: 48px; height: 48px; border-radius: 12px; background: var(--surface-2); flex-shrink: 0; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    .song-cover.compact { width: 40px; height: 40px; border-radius: 10px; }
    .song-cover img { width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0; transition: opacity 0.2s ease; }
    .song-cover img.loaded { opacity: 1; }
    .lib-toolbar-right { display: flex; align-items: center; gap: 12px; margin-inline-end: 6px; }
    .song-cover-wave { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.52); display: none; align-items: center; justify-content: center; gap: 2px; }
    .song-item.playing .song-cover-wave { display: flex; }
    .wave-bar { width: 3px; height: 14px; background: var(--primary); border-radius: 2px; animation: waveAnim 0.8s ease-in-out infinite alternate; }
    .wave-bar:nth-child(2) { animation-delay: 0.2s; height: 20px; }
    .wave-bar:nth-child(3) { animation-delay: 0.4s; height: 10px; }
    @keyframes waveAnim { 0% { transform: scaleY(0.3); } 100% { transform: scaleY(1); } }
    .song-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: left; }
    .song-title { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; unicode-bidi: plaintext; }
    .song-artist-row { display: flex; align-items: center; gap: 5px; min-width: 0; }
    .song-cached-badge { display: none; align-items: center; justify-content: center; color: #22d3ee; flex-shrink: 0; opacity: 0.92; }
    .song-item.is-cached .song-cached-badge { display: inline-flex; }
    .song-artist { font-size: 12px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; unicode-bidi: plaintext; min-width: 0; }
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

    .multiselect-bar { position: fixed; bottom: calc(var(--safe-bottom) + 86px); left: 12px; right: 12px; z-index: 98; background: var(--popup-bg); border: 1px solid var(--border-light); border-radius: 18px; padding: 10px 12px; display: none; align-items: center; justify-content: space-between; gap: 8px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65); flex-wrap: wrap; }
    body.queue-sheet-open #multiselectBar { z-index: 210; bottom: calc(var(--safe-bottom) + 12px); }
    body.queue-sheet-open.select-mode #queueSheet .sheet-body { padding-bottom: calc(var(--safe-bottom) + 88px); }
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

    /* Liquid Glass Floating Pill Bottom Navigation */
    .bottom-nav { position: fixed; bottom: calc(var(--safe-bottom) + 10px); left: 50%; right: auto; width: min(312px, calc(100vw - 28px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))); max-width: calc(100vw - 28px); box-sizing: border-box; margin: 0; transform: translateX(-50%); z-index: 50; height: 64px; padding: 5px; border-radius: 999px; background: linear-gradient(180deg, rgba(255, 255, 255, 0.09) 0%, color-mix(in srgb, var(--surface) 78%, rgba(8, 8, 16, 0.85)) 42%, color-mix(in srgb, var(--bg) 88%, #000) 100%); backdrop-filter: blur(22px) saturate(165%); -webkit-backdrop-filter: blur(22px) saturate(165%); border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1px 0 rgba(255, 255, 255, 0.06), 0 14px 36px rgba(0, 0, 0, 0.56); display: flex; align-items: center; justify-content: space-between; gap: 3px; }
    .nav-item { flex: 1; height: 100%; min-width: 0; border-radius: 999px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 0 3px; color: rgba(255, 255, 255, 0.88); font-size: 10.5px; font-weight: 700; cursor: pointer; position: relative; overflow: hidden; text-decoration: none; border: 1px solid transparent; transition: color 0.2s ease, background 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.24s ease, box-shadow 0.24s ease, transform 0.14s ease; }
    .nav-item span { text-decoration: none; border-bottom: none; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }
    .nav-item:active { transform: scale(0.94); }
    .nav-icon-wrap { width: auto; height: 22px; border-radius: 0; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease; }
    .nav-item.active { color: #ffffff; font-weight: 800; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 54%, rgba(255, 255, 255, 0.14)), color-mix(in srgb, var(--primary) 34%, color-mix(in srgb, var(--surface-3) 80%, #000))); border: 1px solid color-mix(in srgb, var(--primary) 70%, rgba(255, 255, 255, 0.28)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 0 20px color-mix(in srgb, var(--primary) 55%, transparent); }
    .nav-item.active .nav-icon-wrap { background: transparent; color: #ffffff; transform: translateY(-1px) scale(1.05); }

    .mini-player { position: fixed; bottom: calc(var(--safe-bottom) + 84px); left: 12px; right: 12px; z-index: 96; height: 62px; background: var(--mini-bg, rgba(20, 14, 34, 0.96)); border: 1px solid var(--border-light); border-radius: 16px; padding: 7px 10px 0; display: none; align-items: center; gap: 10px; cursor: pointer; box-shadow: 0 8px 26px rgba(0, 0, 0, 0.55); overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; transition: bottom 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1); }
    .mini-player.dragging-player { transition: none !important; will-change: transform, opacity; }
    .sheet-handle-zone, .sheet-header-row, .player-top-bar, .visualizer-area, .player-meta, #miniPlayer, #miniPlayer .mini-avatar, #miniPlayer .mini-info, #miniPlayer .mini-title, #miniPlayer .mini-artist, #miniPlayer .mini-controls { touch-action: none; }
    .mini-player.active { display: flex; }
    body.pl-detail-open .mini-player { bottom: calc(var(--safe-bottom) + 14px); }
    .mini-wave-bar { position: absolute; top: 0; left: 10px; right: 10px; height: 3.5px; pointer-events: none; overflow: hidden; border-radius: 999px; background: var(--mini-bar-track, rgba(255, 255, 255, 0.12)); }
    .mini-progress-fill { width: 100%; height: 100%; border-radius: 999px; background: var(--mini-bar-fill, linear-gradient(90deg, #c084fc, #f472b6, #22d3ee)); box-shadow: 0 0 10px color-mix(in srgb, var(--primary) 75%, transparent); transform-origin: left center; transform: scaleX(0); transition: transform 0.14s linear; }
    body.seeking .mini-progress-fill,
    body.seeking .wavy-thumb { transition: none !important; }
    .mini-avatar { width: 40px; height: 40px; position: relative; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .mini-mode-layer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.25s ease; pointer-events: none; }
    .mini-mode-layer.visible { opacity: 1; }
    .mini-cover-img { width: 40px; height: 40px; border-radius: 9px; object-fit: cover; background: var(--surface-3); -webkit-user-drag: none; user-select: none; }
    @property --fp-c1 { syntax: '<color>'; inherits: true; initial-value: #a855f7; }
    @property --fp-c2 { syntax: '<color>'; inherits: true; initial-value: #ec4899; }
    @property --fp-c3 { syntax: '<color>'; inherits: true; initial-value: #06b6d4; }
    .mini-orb { --fp-c1: var(--primary); --fp-c2: var(--accent); --fp-c3: var(--accent-cyan); width: 34px; height: 34px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, var(--fp-c2, var(--accent)), var(--fp-c1, var(--primary)) 58%, var(--fp-c3, var(--accent-cyan)) 100%); box-shadow: 0 0 14px color-mix(in srgb, var(--fp-c1, var(--primary)) 65%, transparent); will-change: transform; }
    .mini-vinyl { width: 38px; height: 38px; border-radius: 50%; background: repeating-radial-gradient(circle, #0d0d11 0 2px, #25252d 2px 3px); border: 1.5px solid rgba(255, 255, 255, 0.22); display: flex; align-items: center; justify-content: center; transform: rotate(0deg); will-change: transform; }
    .mini-vinyl img { width: 16px; height: 16px; border-radius: 50%; object-fit: cover; border: 1px solid #000; -webkit-user-drag: none; user-select: none; }
    .mini-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .mini-title { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-artist { font-size: 11px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-controls { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
    .mini-btn { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; border-radius: var(--radius-full); touch-action: manipulation; transition: transform 0.12s, background 0.15s; }
    .mini-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.1); }

    .full-player { --fp-c1: var(--primary); --fp-c2: var(--accent); --fp-c3: var(--accent-cyan); position: fixed; inset: 0; z-index: 185; background: var(--bg); display: flex; flex-direction: column; padding: calc(var(--safe-top) + 12px) 20px calc(var(--safe-bottom) + 20px); overflow: hidden; transform: translate3d(0, 100%, 0); visibility: hidden; pointer-events: none; contain: layout style; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
    .full-player.open:not(.fp-opening):not(.fp-sliding):not(.dragging):not(.spring-anim) { transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), --fp-c1 0.42s ease, --fp-c2 0.42s ease, --fp-c3 0.42s ease; }
    .full-player.open { transform: translate3d(0, 0, 0); visibility: visible; pointer-events: auto; }
    body.player-open .full-player { z-index: 205 !important; }
    body.player-open #miniPlayer.active { opacity: 0 !important; pointer-events: none !important; transition: opacity 0.2s ease; }
    .full-player.is-closing { visibility: visible; pointer-events: none !important; }
    .full-player.dragging, .full-player.spring-anim { z-index: 205 !important; visibility: visible; will-change: transform; transition: none !important; }
    .full-player.dragging { pointer-events: auto; }
    .full-player.spring-closing { pointer-events: none !important; }
    @media (max-height: 660px) {
      .full-player.open { overflow-y: auto; overscroll-behavior: contain; }
    }
    .liquid-bg { position: absolute; inset: 0; height: 100%; z-index: 0; overflow: hidden; pointer-events: none; opacity: 0.96; background: linear-gradient(180deg, color-mix(in srgb, var(--fp-c1) 30%, #07070c) 0%, color-mix(in srgb, var(--fp-c2) 16%, #06060b) 55%, #050509 100%); }
    .liquid-blob { position: absolute; border-radius: 50%; opacity: 0.68; pointer-events: none; }
    #fullPlayer:not(.open) .liquid-blob, #fullPlayer.fp-sliding .liquid-blob, #fullPlayer.dragging .liquid-blob, #fullPlayer.spring-anim .liquid-blob, #fullPlayer.is-closing .liquid-blob { animation-play-state: paused !important; }
    .liquid-blob.b1 { --blob-c: var(--primary); width: 420px; height: 420px; top: -110px; left: -110px; background: radial-gradient(circle, var(--blob-c) 0%, color-mix(in srgb, var(--blob-c) 46%, transparent) 38%, transparent 72%); animation: blobDrift1 14s ease-in-out infinite alternate; }
    .liquid-blob.b2 { --blob-c: var(--accent); width: 400px; height: 400px; top: 10%; right: -120px; background: radial-gradient(circle, var(--blob-c) 0%, color-mix(in srgb, var(--blob-c) 46%, transparent) 38%, transparent 72%); animation: blobDrift2 18s ease-in-out infinite alternate; }
    .liquid-blob.b3 { --blob-c: var(--accent-cyan); width: 380px; height: 380px; bottom: 2%; left: 6%; background: radial-gradient(circle, var(--blob-c) 0%, color-mix(in srgb, var(--blob-c) 46%, transparent) 38%, transparent 72%); animation: blobDrift3 16s ease-in-out infinite alternate; }
    @keyframes blobDrift1 { from { transform: translate(0, 0) scale(1); } to { transform: translate(40px, 30px) scale(1.14); } }
    @keyframes blobDrift2 { from { transform: translate(0, 0) scale(1.04); } to { transform: translate(-36px, 44px) scale(0.92); } }
    @keyframes blobDrift3 { from { transform: translate(0, 0) scale(0.95); } to { transform: translate(28px, -36px) scale(1.1); } }
    .player-fg { position: relative; z-index: 2; display: flex; flex-direction: column; flex: 1; }

    .player-top-bar { position: relative; z-index: 20; display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; touch-action: none; }
    .player-close-btn { position: relative; z-index: 2; width: 38px; height: 38px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.12); display: flex; align-items: center; justify-content: center; font-size: 16px; color: #fff; cursor: pointer; touch-action: manipulation; }
    .player-header-title { font-size: 12px; font-weight: 700; color: rgba(255, 255, 255, 0.72); letter-spacing: 0.8px; text-transform: uppercase; }

    .visualizer-area { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 260px; max-height: 360px; margin: 4px 0 10px; position: relative; touch-action: none; }
    .cover-ambient-canvas { position: absolute; inset: -16px -22px; width: calc(100% + 44px); height: calc(100% + 32px); pointer-events: none; z-index: 0; opacity: 0; transition: opacity 0.4s ease; }
    #fullPlayer.cover-mode-active .cover-ambient-canvas { opacity: 1; }
    .bass-orb-wrapper { position: relative; width: 240px; height: 240px; display: flex; align-items: center; justify-content: center; z-index: 2; }
    .bass-orb-scale { position: relative; width: 184px; height: 184px; display: flex; align-items: center; justify-content: center; will-change: transform; }
    .orb-glow { position: absolute; inset: -36px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--fp-c1, var(--primary)) 68%, transparent) 0%, color-mix(in srgb, var(--fp-c2, var(--accent)) 36%, transparent) 44%, transparent 72%); opacity: 0.72; pointer-events: none; will-change: transform, opacity; }
    .bass-orb { width: 184px; height: 184px; border-radius: 50%; background: radial-gradient(circle at 34% 32%, var(--fp-c2, var(--accent)), var(--fp-c1, var(--primary)) 52%, var(--fp-c3, #3b82f6) 95%); box-shadow: inset 0 0 32px rgba(255, 255, 255, 0.34); position: relative; }

    .vinyl-wrapper { width: 268px; height: 268px; position: relative; display: flex; align-items: center; justify-content: center; z-index: 2; }
    .vinyl-disc { width: 246px; height: 246px; border-radius: 50%; background: radial-gradient(circle at center, transparent 43%, rgba(255, 255, 255, 0.06) 44%, transparent 45%), repeating-radial-gradient(circle at center, #08080c 0px, #08080c 2px, #16161f 2.5px, #0c0c12 4px), #09090d; border: 2px solid rgba(255, 255, 255, 0.14); box-shadow: 0 18px 42px rgba(0, 0, 0, 0.85), inset 0 0 14px rgba(255, 255, 255, 0.12); position: relative; display: flex; align-items: center; justify-content: center; will-change: transform; }
    @keyframes spinVinyl { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .vinyl-sheen { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.09) 35deg, transparent 70deg, transparent 180deg, rgba(255,255,255,0.08) 215deg, transparent 255deg); pointer-events: none; }
    .vinyl-dust { position: absolute; inset: 0; border-radius: 50%; background-image: radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0); background-size: 26px 26px; opacity: 0.25; pointer-events: none; }
    .vinyl-label-ring { width: 102px; height: 102px; border-radius: 50%; background: linear-gradient(135deg, var(--fp-c1, var(--primary)), var(--fp-c2, var(--accent))); padding: 4px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px rgba(0,0,0,0.7); position: relative; z-index: 2; }
    .vinyl-center-art { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; background: #111; -webkit-user-drag: none; user-select: none; }
    .vinyl-center-hole { position: absolute; width: 16px; height: 16px; background: var(--bg); border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.45); z-index: 3; }
    .vinyl-tonearm { position: absolute; top: 4px; right: 2px; width: 84px; height: 140px; transform-origin: 64px 18px; transform: rotate(1deg) scale(1.015); transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1), filter 0.6s ease; pointer-events: none; z-index: 6; }
    .vinyl-tonearm.engaged { transform: rotate(25deg) scale(1); filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45)); }

    .cover-glass-stage { position: relative; z-index: 2; width: min(76vw, 296px); height: min(76vw, 296px); border-radius: 28px; padding: 4px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.05) 48%, rgba(255, 255, 255, 0.14) 100%); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 18px 40px rgba(0, 0, 0, 0.62); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); user-select: none; -webkit-user-select: none; }
    .cover-art-view { position: relative; width: 100%; height: 100%; border-radius: 24px; overflow: hidden; background: var(--surface); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08); }
    .cover-art-view::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.03) 26%, transparent 52%); pointer-events: none; }
    .cover-art-view img { width: 100%; height: 100%; object-fit: cover; display: block; opacity: 1; -webkit-user-drag: none; user-select: none; pointer-events: none; }

    .player-bottom-dock { display: flex; flex-direction: column; }
    #fullPlayer.cover-mode-active { padding: calc(var(--safe-top) + 8px) 14px 0; }
    #fullPlayer.cover-mode-active .player-fg { justify-content: flex-start; min-height: 100%; }
    #fullPlayer.cover-mode-active .player-top-bar { position: relative; z-index: 16; padding: 0 4px; margin-bottom: 4px; }
    #fullPlayer.cover-mode-active .player-close-btn { background: rgba(255, 255, 255, 0.085); border-color: rgba(255, 255, 255, 0.10); width: 36px; height: 36px; }
    #fullPlayer.cover-mode-active .visualizer-area { position: relative; z-index: 12; isolation: auto; overflow: visible; flex: 0 0 auto; min-height: 0; max-height: none; margin: 0; align-items: flex-start; justify-content: center; padding: 6px 0 0; }
    #fullPlayer.cover-mode-active .liquid-blob { animation: none !important; transition: none !important; }
    #fullPlayer.cover-mode-active .cover-ambient-canvas { z-index: 2; opacity: 1; top: -96px; left: -14px; right: -14px; bottom: -24px; width: calc(100% + 28px); height: calc(100% + 120px); -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, #000 18%, #000 84%, rgba(0, 0, 0, 0) 100%); mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, #000 18%, #000 84%, rgba(0, 0, 0, 0) 100%); }
    #fullPlayer.cover-mode-active .cover-glass-stage { position: relative; z-index: 12; width: min(88vw, 41.5vh, 354px); height: min(88vw, 41.5vh, 354px); border-radius: 22px; padding: 0; background: #141824; border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: 0 18px 38px rgba(0, 0, 0, 0.58); transform: none; }
    #fullPlayer.cover-mode-active.is-playing .cover-glass-stage { transform: scale(1.015); }
    #fullPlayer.cover-mode-active .cover-art-view { border-radius: 21px; background: #141824; box-shadow: none; }
    #fullPlayer.cover-mode-active .cover-art-view::after { background: linear-gradient(145deg, rgba(255, 255, 255, 0.09) 0%, transparent 42%); }
    #fullPlayer.cover-mode-active .player-bottom-dock { position: relative; z-index: 4; flex: 1 1 auto; justify-content: space-evenly; width: calc(100% + 28px); margin: -132px -14px 0; padding: 148px 20px calc(var(--safe-bottom) + 18px); border-radius: 34px 34px 0 0; overflow: hidden; background: linear-gradient(180deg, color-mix(in srgb, var(--fp-c1) 34%, rgba(16, 17, 24, 0.80)) 0%, color-mix(in srgb, var(--fp-c2) 24%, rgba(12, 13, 20, 0.90)) 28%, color-mix(in srgb, var(--fp-c1) 14%, rgba(9, 10, 15, 0.96)) 64%, rgba(7, 8, 12, 0.99) 100%); border-top: 1.5px solid color-mix(in srgb, var(--fp-c1) 28%, rgba(255, 255, 255, 0.24)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 -10px 26px rgba(0, 0, 0, 0.34); transition: background 0.55s ease, border-color 0.55s ease; }
    #fullPlayer.cover-mode-active .player-bottom-dock::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; background: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.04) 22%, rgba(255, 255, 255, 0.01) 50%, transparent 72%); }
    #fullPlayer.cover-mode-active .player-bottom-dock > * { position: relative; z-index: 1; }
    #fullPlayer.cover-mode-active .player-meta { margin: 0 0 10px; padding: 0; }
    #fullPlayer.cover-mode-active .player-title { font-size: 20px; font-weight: 800; letter-spacing: -0.25px; line-height: 1.24; }
    #fullPlayer.cover-mode-active .player-artist { font-size: 13.5px; color: rgba(255, 255, 255, 0.68); }
    #fullPlayer.cover-mode-active .player-quick-actions { gap: 8px; margin-bottom: 12px; }
    #fullPlayer.cover-mode-active .p-action-btn { height: 39px; border-radius: 13px; background: rgba(255, 255, 255, 0.068); border: 1px solid rgba(255, 255, 255, 0.10); }
    #fullPlayer.cover-mode-active .p-action-btn.active { background: color-mix(in srgb, var(--fp-c1) 30%, rgba(255, 255, 255, 0.08)); border-color: color-mix(in srgb, var(--fp-c1) 74%, rgba(255, 255, 255, 0.25)); }
    #fullPlayer.cover-mode-active .player-seeker { margin-bottom: 10px; }
    #fullPlayer.cover-mode-active .player-controls { padding: 0 6px; margin-bottom: 0; }
    #fullPlayer.cover-mode-active .ctrl-step-btn { background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.10); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12); }
    #fullPlayer.cover-mode-active .ctrl-sub-btn.active { color: #ffffff; background: color-mix(in srgb, var(--fp-c1) 24%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fp-c1) 52%, transparent); }
    #fullPlayer.cover-mode-active .ctrl-sub-btn.active::after { background: var(--fp-c1); box-shadow: 0 0 6px var(--fp-c1); }
    #fullPlayer.cover-mode-active .ctrl-play-btn { background: radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--fp-c2) 56%, rgba(255, 255, 255, 0.34)), color-mix(in srgb, var(--fp-c1) 82%, #181a24 18%)) !important; border: 1.5px solid rgba(255, 255, 255, 0.28) !important; box-shadow: 0 0 34px color-mix(in srgb, var(--fp-c1) 46%, transparent), 0 10px 26px rgba(0, 0, 0, 0.48) !important; transition: background 0.5s ease, box-shadow 0.5s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); }

    .player-meta { margin: 4px 0 14px; display: flex; flex-direction: column; gap: 4px; touch-action: none; user-select: none; -webkit-user-select: none; }
    .player-meta-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .player-meta-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .player-share-btn { width: 40px; height: 40px; border-radius: 14px; background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.18); display: inline-flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; flex-shrink: 0; transition: transform 0.14s, background 0.15s; }
    .player-share-btn:active { transform: scale(0.92); background: rgba(255, 255, 255, 0.18); }
    .player-title { font-size: 20px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .player-artist { font-size: 14px; color: rgba(255, 255, 255, 0.72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .player-quick-actions { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; }
    .p-action-btn { flex: 1; height: 42px; border-radius: var(--radius-md); background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.14); display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; transition: background 0.15s, transform 0.1s; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; position: relative; z-index: 3; }
    .p-action-btn > * { pointer-events: none; }
    .p-action-btn.icon-only { flex: 0 0 46px; padding: 0; }
    .p-action-btn:active { transform: scale(0.95); background: rgba(255, 255, 255, 0.16); }
    .p-action-btn.active { background: linear-gradient(135deg, color-mix(in srgb, var(--fp-c1, var(--primary)) 34%, rgba(255, 255, 255, 0.08)), color-mix(in srgb, var(--fp-c2, var(--accent)) 22%, rgba(255, 255, 255, 0.04))); border-color: color-mix(in srgb, var(--fp-c1, var(--primary)) 78%, rgba(255, 255, 255, 0.24)); box-shadow: 0 4px 18px color-mix(in srgb, var(--fp-c1, var(--primary)) 30%, transparent); color: #fff; }
    #playerFavToggle.active #playerFavIcon { color: var(--fp-c2, var(--accent)); filter: drop-shadow(0 0 6px color-mix(in srgb, var(--fp-c2, var(--accent)) 45%, transparent)); }

    .player-seeker { margin-bottom: 16px; }
    .wavy-seeker { position: relative; width: 100%; height: 18px; display: flex; align-items: center; direction: ltr; unicode-bidi: isolate; touch-action: none; }
    .wavy-svg { width: 100%; height: 100%; display: block; overflow: visible; }
    .wavy-thumb { position: absolute; width: 13px; height: 13px; border-radius: 50%; background: #ffffff; box-shadow: 0 0 0 2.5px rgba(255, 255, 255, 0.3), 0 0 12px rgba(255, 255, 255, 0.72); left: 0%; top: 50%; transform: translate3d(-50%, -50%, 0); pointer-events: none; z-index: 2; }
    .wavy-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; margin: 0; z-index: 3; direction: ltr; touch-action: none; }
    .seek-time-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: rgba(255, 255, 255, 0.7); margin-top: 4px; font-variant-numeric: tabular-nums; direction: ltr; }
    .duration-toggle-btn { padding: 2px 6px; border-radius: 8px; cursor: pointer; transition: transform 0.12s, background 0.15s; font-variant-numeric: tabular-nums; }
    .duration-toggle-btn:active { transform: scale(0.92); background: rgba(255, 255, 255, 0.12); }

    .player-controls { display: flex; align-items: center; justify-content: space-between; padding: 0 8px; margin-bottom: 6px; direction: ltr; }
    .ctrl-sub-btn { position: relative; width: 42px; height: 42px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: rgba(255, 255, 255, 0.58); cursor: pointer; transition: color 0.18s, background-color 0.18s, transform 0.12s; }
    .ctrl-sub-btn:active { transform: scale(0.9); }
    .ctrl-sub-btn.active { color: #ffffff; background: color-mix(in srgb, var(--fp-c1, var(--primary)) 24%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fp-c1, var(--primary)) 52%, transparent); }
    .ctrl-sub-btn.active::after { content: ''; position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: var(--fp-c1, var(--primary)); box-shadow: 0 0 6px var(--fp-c1, var(--primary)); }
    .ctrl-step-btn { width: 48px; height: 48px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.12); transition: transform 0.12s, background 0.16s; }
    .ctrl-step-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.16); }
    .ctrl-play-btn { position: relative; width: 66px; height: 66px; padding: 0; line-height: 0; font-size: 0; -webkit-appearance: none; appearance: none; border-radius: 50% !important; background: radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--fp-c2, var(--accent)) 56%, rgba(255, 255, 255, 0.34)), color-mix(in srgb, var(--fp-c1, var(--primary)) 82%, #181a24 18%)) !important; display: flex; align-items: center; justify-content: center; color: #fff !important; cursor: pointer; border: 1.5px solid rgba(255, 255, 255, 0.28) !important; box-shadow: 0 0 34px color-mix(in srgb, var(--fp-c1, var(--primary)) 46%, transparent), 0 10px 26px rgba(0, 0, 0, 0.48) !important; transition: background 0.5s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.36s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease; }
    .ctrl-play-btn:active { transform: scale(0.88); }
    .ctrl-play-btn.is-playing { box-shadow: 0 12px 34px color-mix(in srgb, var(--fp-c1, var(--primary)) 62%, transparent), 0 0 24px color-mix(in srgb, var(--fp-c2, var(--accent)) 42%, transparent) !important; }
    .ctrl-play-btn.toggled { animation: playPop 0.38s cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes playPop { 0% { transform: scale(0.88); } 55% { transform: scale(1.06); } 100% { transform: scale(1); } }
    .pp-icon-stack { position: relative; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; pointer-events: none; flex-shrink: 0; }
    .pp-icon-stack.sm { width: 20px; height: 20px; }
    .pp-icon-stack svg { display: block; position: absolute; left: 50%; top: 50%; margin: 0; transition: opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
    .pp-icon-stack .pp-play-svg { opacity: 1; transform: translate3d(-50%, -50%, 0) scale(1) rotate(0deg); }
    .pp-icon-stack .pp-pause-svg { opacity: 0; transform: translate3d(-50%, -50%, 0) scale(0.55) rotate(-22deg); }
    .is-playing .pp-icon-stack .pp-play-svg { opacity: 0; transform: translate3d(-50%, -50%, 0) scale(0.55) rotate(22deg); }
    .is-playing .pp-icon-stack .pp-pause-svg { opacity: 1; transform: translate3d(-50%, -50%, 0) scale(1) rotate(0deg); }

    .lyrics-view { position: fixed; inset: 0; z-index: 215; isolation: isolate; background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--fp-c1, #181926) 24%, #07080c) 0%, #07080c 70%); display: none; flex-direction: column; overflow: hidden; width: 100%; height: 100vh; height: 100dvh; max-height: 100dvh; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); }
    .lyrics-view.open { display: flex; }
    .lyrics-backdrop { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; contain: strict; will-change: transform; }
    .lyrics-backdrop-img { position: absolute; inset: -12%; width: 124%; height: 124%; object-fit: cover; filter: blur(28px) saturate(135%) brightness(0.54); transform: translate3d(0, 0, 0) scale(1.1); will-change: transform; transition: opacity 0.35s ease; }
    .lyrics-backdrop-scrim { position: absolute; inset: 0; background: radial-gradient(ellipse 85% 52% at 50% 45%, color-mix(in srgb, var(--fp-c1, #ffffff) 14%, rgba(255, 255, 255, 0.05)) 0%, rgba(7, 8, 13, 0.38) 58%, rgba(5, 6, 10, 0.80) 100%), linear-gradient(180deg, rgba(6, 7, 11, 0.70) 0%, rgba(7, 8, 12, 0.14) 26%, rgba(7, 8, 12, 0.14) 70%, rgba(5, 6, 10, 0.86) 100%); }
    .lyrics-top-bar { position: relative; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 18px; background: color-mix(in srgb, var(--fp-c1, #0a0b11) 10%, rgba(10, 11, 17, 0.74)); border-bottom: 1px solid rgba(255, 255, 255, 0.08); flex-shrink: 0; touch-action: none; }
    .lyrics-view.is-fullscreen .lyrics-top-bar { padding: 8px 16px; background: color-mix(in srgb, var(--fp-c1, #0a0b11) 12%, rgba(10, 11, 17, 0.54)); }
    .lyrics-track-info { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
    .lyrics-thumb { width: 44px; height: 44px; border-radius: 11px; object-fit: cover; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32); flex-shrink: 0; }
    .lyrics-track-meta { display: flex; flex-direction: column; min-width: 0; }
    .lyrics-track-title { font-size: 15px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-track-artist { font-size: 13px; color: rgba(255, 255, 255, 0.68); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-top-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .lyrics-round-btn { width: 38px; height: 38px; border-radius: var(--radius-full); background: rgba(255, 255, 255, 0.11); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 15px; cursor: pointer; border: 1px solid rgba(255, 255, 255, 0.14); flex-shrink: 0; touch-action: manipulation; transition: transform 0.14s, background 0.18s, border-color 0.18s, box-shadow 0.18s; }
    .lyrics-round-btn:active { transform: scale(0.91); }
    .lyrics-tr-btn.active { background: rgba(255, 255, 255, 0.22); border-color: rgba(255, 255, 255, 0.45); box-shadow: 0 0 18px rgba(255, 255, 255, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.28); }
    .lyrics-stage { position: relative; z-index: 10; flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; overflow: hidden; }
    .lyrics-stage::before,
    .lyrics-stage::after { content: ''; position: absolute; inset-inline: 0; height: 40px; z-index: 15; pointer-events: none; transition: opacity 0.25s ease; }
    .lyrics-stage::before { top: 0; background: linear-gradient(180deg, rgba(6, 7, 11, 0.86) 0%, rgba(6, 7, 11, 0) 100%); }
    .lyrics-stage::after { bottom: 0; background: linear-gradient(0deg, rgba(5, 6, 10, 0.90) 0%, rgba(5, 6, 10, 0) 100%); }
    .lyrics-stage.is-manual-scrolling::before,
    .lyrics-stage.is-manual-scrolling::after,
    .lyrics-view.lyrics-style-classic .lyrics-stage::before,
    .lyrics-view.lyrics-style-classic .lyrics-stage::after { opacity: 0.18; }
    .lyrics-content { position: relative; z-index: 10; flex: 1; min-height: 0; width: 100%; max-width: 680px; margin-inline: auto; overflow-y: auto; overflow-x: hidden; overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; overflow-anchor: none; scroll-behavior: auto !important; padding: 0 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .lyrics-content.has-lines::before,
    .lyrics-content.has-lines::after { content: ''; display: block; flex-shrink: 0; pointer-events: none; }
    .lyrics-content.has-lines::before { height: var(--lyr-pad-top, 180px); }
    .lyrics-content.has-lines::after { height: var(--lyr-pad-bot, 280px); }
    .lyrics-content::-webkit-scrollbar { display: none; }
    button.lyrics-line { position: relative; flex-shrink: 0; width: fit-content; min-width: min(74%, 250px); max-width: min(100%, 580px); height: auto; min-height: 58px; margin-inline: auto; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; background-color: rgba(255, 255, 255, 0); border: 1px solid rgba(255, 255, 255, 0); border-radius: 24px; box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0), inset 0 -1px 0 rgba(255, 255, 255, 0), inset 0 24px 36px -18px rgba(255, 255, 255, 0), 0 12px 28px rgba(0, 0, 0, 0); font-family: inherit; text-align: center; padding: 16px 30px; font-size: clamp(16px, 4.1vw, 19px); font-weight: 600; line-height: 1.5; letter-spacing: -0.01em; color: #ffffff; overflow-wrap: break-word; word-break: break-word; cursor: pointer; transition: background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .lyrics-line-main { display: block; width: 100%; text-align: center !important; color: rgba(255, 255, 255, 0.28); unicode-bidi: plaintext; transition: color 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .lyrics-line-sub { display: block; width: 100%; text-align: center !important; font-size: 13.5px; font-weight: 500; line-height: 1.55; color: rgba(255, 255, 255, 0.24); unicode-bidi: plaintext; transition: color 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .lyrics-content.lyrics-plain-mode button.lyrics-line .lyrics-line-main { color: rgba(255, 255, 255, 0.94) !important; }
    .lyrics-content.lyrics-plain-mode .lyrics-line-sub { color: rgba(255, 255, 255, 0.82) !important; }
    .lyrics-line-sub.rtl { direction: rtl !important; text-align: center !important; }
    .lyrics-line-sub.ltr { direction: ltr !important; text-align: center !important; }
    .lyrics-line-sub.sub-enter { animation: lyricSubReveal 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes lyricSubReveal { from { opacity: 0; } to { opacity: 1; } }
    button.lyrics-line.near .lyrics-line-main { color: rgba(255, 255, 255, 0.68); }
    button.lyrics-line.near .lyrics-line-sub { color: rgba(255, 255, 255, 0.58); }
    button.lyrics-line.mid .lyrics-line-main { color: rgba(255, 255, 255, 0.42); }
    button.lyrics-line.mid .lyrics-line-sub { color: rgba(255, 255, 255, 0.36); }
    button.lyrics-line.far .lyrics-line-main { color: rgba(255, 255, 255, 0.22); }
    button.lyrics-line.far .lyrics-line-sub { color: rgba(255, 255, 255, 0.19); }
    button.lyrics-line.rtl { direction: rtl; }
    button.lyrics-line.rtl .lyrics-line-main { direction: rtl; text-align: center !important; }
    button.lyrics-line.ltr { direction: ltr; }
    button.lyrics-line.ltr .lyrics-line-main { direction: ltr; text-align: center !important; }
    button.lyrics-line.active { background-color: rgba(255, 255, 255, 0.13); border-color: rgba(255, 255, 255, 0.28); box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.38), inset 0 -1px 0 rgba(255, 255, 255, 0.08), inset 0 24px 36px -18px rgba(255, 255, 255, 0.22), 0 12px 28px rgba(0, 0, 0, 0.26); }
    button.lyrics-line.active .lyrics-line-main { color: rgba(255, 255, 255, 0.99); }
    button.lyrics-line.active .lyrics-line-sub { color: rgba(255, 255, 255, 0.88); }
    .lyrics-content.is-manual-scrolling button.lyrics-line .lyrics-line-main { color: rgba(255, 255, 255, 0.92); }
    .lyrics-content.is-manual-scrolling button.lyrics-line.active .lyrics-line-main { color: #ffffff; }
    .lyrics-content.is-manual-scrolling .lyrics-line-sub { color: rgba(255, 255, 255, 0.84); }
    .lyrics-view.lyrics-style-classic .lyrics-backdrop-img { display: block; opacity: 0.94; }
    .lyrics-view.lyrics-style-classic .lyrics-backdrop-scrim { background: radial-gradient(ellipse 85% 52% at 50% 45%, color-mix(in srgb, var(--fp-c1, var(--primary)) 22%, transparent) 0%, rgba(7, 8, 13, 0.44) 58%, rgba(5, 6, 10, 0.86) 100%), linear-gradient(180deg, rgba(6, 7, 11, 0.72) 0%, rgba(7, 8, 12, 0.12) 26%, rgba(7, 8, 12, 0.12) 70%, rgba(5, 6, 10, 0.88) 100%); }
    .lyrics-view.lyrics-style-classic .lyrics-top-bar { background: color-mix(in srgb, var(--fp-c1, #0a0b11) 12%, rgba(10, 11, 17, 0.78)); }
    .lyrics-view.lyrics-style-classic .lyrics-bottom-bar { background: linear-gradient(180deg, rgba(10, 11, 17, 0.52) 0%, color-mix(in srgb, var(--fp-c1, #08090e) 14%, rgba(8, 9, 14, 0.92)) 100%); }
    .lyrics-view.lyrics-style-classic .lyrics-content { gap: 8px; }
    .lyrics-view.lyrics-style-classic button.lyrics-line { min-width: 0; min-height: 44px; padding: 10px 18px; border-radius: 14px; gap: 5px; }
    .lyrics-view.lyrics-style-classic button.lyrics-line.active { background-color: transparent; border-color: transparent; box-shadow: none; }
    .lyrics-view.lyrics-style-classic button.lyrics-line .lyrics-line-main { color: rgba(255, 255, 255, 0.42); }
    .lyrics-view.lyrics-style-classic button.lyrics-line.near .lyrics-line-main { color: rgba(255, 255, 255, 0.64); }
    .lyrics-view.lyrics-style-classic button.lyrics-line.mid .lyrics-line-main { color: rgba(255, 255, 255, 0.46); }
    .lyrics-view.lyrics-style-classic button.lyrics-line.far .lyrics-line-main { color: rgba(255, 255, 255, 0.28); }
    .lyrics-view.lyrics-style-classic button.lyrics-line.active .lyrics-line-main { color: #ffffff; text-shadow: 0 0 18px color-mix(in srgb, var(--fp-c1, var(--primary)) 62%, rgba(255, 255, 255, 0.22)); }
    .lyrics-view.lyrics-style-classic .lyrics-content.is-manual-scrolling button.lyrics-line .lyrics-line-main { color: rgba(255, 255, 255, 0.92); }
    .lyrics-unsynced-note { flex-shrink: 0; align-self: center; margin: 12px 0 4px; padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12); color: rgba(255,255,255,.62); font-size: 11px; font-weight: 600; text-align: center; }
    .lyrics-translate-badge { flex-shrink: 0; align-self: center; font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.84); background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.18); padding: 5px 14px; border-radius: 999px; animation: lyricSubReveal 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
    @media (prefers-reduced-motion: reduce) {
      button.lyrics-line, .lyrics-line-main, .lyrics-line-sub { transition-duration: 0.01ms !important; }
    }
    .lyrics-empty-state { margin: auto; text-align: center; color: rgba(255, 255, 255, 0.6); font-size: 15px; line-height: 1.7; padding: 20px; }
    .lyrics-bottom-bar { flex-shrink: 0; position: relative; z-index: 20; background: linear-gradient(180deg, rgba(10, 11, 17, 0.52) 0%, rgba(8, 9, 14, 0.88) 100%); padding: 10px 20px 16px; display: flex; flex-direction: column; gap: 6px; border-top: 1px solid rgba(255, 255, 255, 0.08); touch-action: none; }
    .lyrics-view.is-fullscreen .lyrics-bottom-bar { display: none; }
    .lyrics-fullscreen-btn { position: absolute; inset-inline-end: 16px; bottom: calc(var(--safe-bottom) + 148px); z-index: 40; width: 42px; height: 42px; border-radius: 50%; background: rgba(28, 30, 42, 0.78); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 8px 24px rgba(0, 0, 0, 0.35); color: #fff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; transition: bottom 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.14s ease, background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease; }
    .lyrics-fullscreen-btn:active { transform: scale(0.9); }
    .lyrics-fullscreen-btn .lyr-fs-exit { display: none; }
    .lyrics-view.is-fullscreen .lyrics-fullscreen-btn { bottom: calc(var(--safe-bottom) + 18px); background: rgba(255, 255, 255, 0.20); border-color: rgba(255, 255, 255, 0.36); }
    .lyrics-view.is-fullscreen .lyrics-fullscreen-btn .lyr-fs-enter { display: none; }
    .lyrics-view.is-fullscreen .lyrics-fullscreen-btn .lyr-fs-exit { display: block; }
    .lyrics-controls-row { display: flex; align-items: center; justify-content: center; gap: 32px; direction: ltr; }
    .lyrics-ctrl-btn { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; background: rgba(255, 255, 255, 0.08); transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1); }
    .lyrics-ctrl-btn:active { transform: scale(0.9); }
    .lyrics-ctrl-play { width: 54px; height: 54px; border-radius: 50%; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.26); color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.28); cursor: pointer; transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease; }
    .lyrics-ctrl-play:active { transform: scale(0.88); }
    .lyrics-ctrl-play.is-playing { box-shadow: 0 8px 26px rgba(255, 255, 255, 0.18), 0 6px 20px rgba(0, 0, 0, 0.35); }
    .lyrics-ctrl-play:active { transform: scale(0.93); }

    .game-view { position: fixed; inset: 0; z-index: 230; background: radial-gradient(ellipse at 50% 24%, #1f1244 0%, #0b071c 52%, #04030a 100%); display: none; flex-direction: column; overflow: hidden; padding-top: var(--safe-top); padding-bottom: var(--safe-bottom); user-select: none; -webkit-user-select: none; }
    .game-view.open { display: flex; }
    .game-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; z-index: 1; }
    .game-hud-layer { position: relative; z-index: 10; flex: 1; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; padding: 12px 14px 18px; }
    .game-top-hud { direction: ltr; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; pointer-events: none; transition: opacity 0.24s ease; }
    .game-hud-hidden { opacity: 0 !important; pointer-events: none !important; }
    .game-glass-cluster { pointer-events: auto; display: flex; flex-direction: column; gap: 6px; padding: 10px 13px; border-radius: 17px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.13), rgba(14, 10, 32, 0.84)); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 10px 26px rgba(0, 0, 0, 0.48); min-width: 138px; }
    .game-hud-top-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .game-shields-row { display: flex; align-items: center; gap: 5px; }
    .game-shield-pip { width: 17px; height: 17px; transition: transform 0.22s ease, opacity 0.22s ease; filter: drop-shadow(0 0 6px rgba(34, 211, 238, 0.75)); }
    .game-shield-pip.lost { opacity: 0.24; transform: scale(0.84); filter: none; }
    .game-combo-pill { padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 900; font-variant-numeric: tabular-nums; letter-spacing: 0.4px; color: #e0f2fe; background: rgba(34, 211, 238, 0.18); border: 1px solid rgba(34, 211, 238, 0.42); }
    .game-combo-pill.overdrive { color: #fef08a; background: rgba(236, 72, 153, 0.34); border-color: rgba(244, 114, 182, 0.85); box-shadow: 0 0 12px rgba(236, 72, 153, 0.55); }
    .game-score-line { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .game-score-kicker { font-size: 10px; font-weight: 800; letter-spacing: 0.9px; text-transform: uppercase; color: rgba(255, 255, 255, 0.64); }
    .game-score-num { font-size: 23px; font-weight: 900; line-height: 1; color: #ffffff; font-variant-numeric: tabular-nums; text-shadow: 0 0 14px rgba(34, 211, 238, 0.6); transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1); }
    .game-score-num.pop { transform: scale(1.14); color: #67e8f9; }
    .game-od-track { width: 100%; height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
    .game-od-fill { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #22d3ee, #a855f7, #ec4899); transition: width 0.16s ease-out; }
    .game-right-hud { pointer-events: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 7px; }
    .game-hud-btns { display: flex; align-items: center; gap: 7px; }
    .game-icon-sq { width: 40px; height: 40px; border-radius: 13px; background: linear-gradient(155deg, rgba(255, 255, 255, 0.15), rgba(14, 10, 32, 0.82)); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 6px 18px rgba(0, 0, 0, 0.42); display: flex; align-items: center; justify-content: center; color: #ffffff; cursor: pointer; transition: transform 0.12s ease, border-color 0.15s ease; }
    .game-icon-sq:active { transform: scale(0.91); }
    .game-icon-sq.muted { color: rgba(255, 255, 255, 0.45); }
    .game-track-chip { position: relative; overflow: hidden; max-width: 158px; height: 28px; padding: 0 10px 2px; border-radius: 999px; background: rgba(12, 9, 28, 0.82); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.16); display: flex; align-items: center; gap: 6px; }
    .game-track-dot { width: 6px; height: 6px; border-radius: 50%; background: #22d3ee; box-shadow: 0 0 8px #22d3ee; flex-shrink: 0; }
    .game-track-name { font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .game-track-prog { position: absolute; left: 8px; right: 8px; bottom: 2px; height: 2px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
    .game-track-prog-fill { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #22d3ee, #a855f7, #ec4899); transition: width 0.2s linear; }

    .game-bottom-hud { direction: ltr; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; pointer-events: none; padding: 0 2px 6px; transition: opacity 0.24s ease; }
    .game-steer-pad { pointer-events: auto; display: flex; align-items: center; gap: 10px; direction: ltr; }
    .game-steer-btn { width: 62px; height: 56px; border-radius: 18px; background: linear-gradient(160deg, rgba(255, 255, 255, 0.15), rgba(14, 10, 32, 0.84)); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1.5px solid rgba(103, 232, 249, 0.48); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 8px 22px rgba(0, 0, 0, 0.48); color: #ffffff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; transition: transform 0.08s ease, box-shadow 0.12s ease, border-color 0.12s ease, background 0.12s ease; }
    .game-steer-btn:active, .game-steer-btn.pressed { transform: scale(0.91); border-color: rgba(103, 232, 249, 0.95); background: rgba(34, 211, 238, 0.26); box-shadow: 0 0 22px rgba(34, 211, 238, 0.48); }
    .game-jump-pad { pointer-events: auto; width: 66px; height: 66px; border-radius: 22px; background: linear-gradient(155deg, rgba(34, 211, 238, 0.28), rgba(168, 85, 247, 0.26)); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1.5px solid rgba(103, 232, 249, 0.68); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 8px 24px rgba(0, 0, 0, 0.45), 0 0 20px rgba(34, 211, 238, 0.3); color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; cursor: pointer; touch-action: manipulation; transition: transform 0.08s ease, box-shadow 0.12s ease, background 0.12s ease; }
    .game-jump-pad:active, .game-jump-pad.pressed { transform: scale(0.91); background: linear-gradient(155deg, rgba(34, 211, 238, 0.45), rgba(168, 85, 247, 0.4)); box-shadow: 0 0 28px rgba(34, 211, 238, 0.7); }
    .game-jump-lbl { font-size: 9px; font-weight: 900; letter-spacing: 0.6px; text-transform: uppercase; }

    .game-overlay-stage { position: absolute; inset: 0; z-index: 25; display: none; flex-direction: column; align-items: center; justify-content: space-between; padding: calc(var(--safe-top) + 16px) 20px calc(var(--safe-bottom) + 22px); pointer-events: auto; background: radial-gradient(circle at 50% 42%, rgba(20, 12, 42, 0.34), rgba(5, 3, 12, 0.82)); }
    .game-overlay-stage.open { display: flex; }
    .game-title-top { width: 100%; display: flex; align-items: center; justify-content: space-between; }
    .game-best-badge { padding: 6px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.18); font-size: 12px; font-weight: 800; color: #67e8f9; font-variant-numeric: tabular-nums; }
    .game-title-card { width: 100%; max-width: 340px; padding: 22px 20px; border-radius: 26px; background: linear-gradient(160deg, rgba(255, 255, 255, 0.14), rgba(17, 11, 36, 0.88) 58%); border: 1px solid rgba(255, 255, 255, 0.24); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 24px 56px rgba(0, 0, 0, 0.68), 0 0 38px rgba(168, 85, 247, 0.24); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; }
    .game-emblem-wrap { display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .game-title-track { font-size: 12px; font-weight: 700; color: rgba(255, 255, 255, 0.78); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .game-diff-row { width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; padding: 4px; border-radius: 14px; background: rgba(0, 0, 0, 0.34); border: 1px solid rgba(255, 255, 255, 0.12); }
    .game-diff-btn { height: 36px; border-radius: 10px; font-size: 12px; font-weight: 800; color: rgba(255, 255, 255, 0.68); cursor: pointer; transition: background 0.18s, color 0.18s, box-shadow 0.18s; }
    .game-diff-btn.active { background: rgba(34, 211, 238, 0.24); color: #ffffff; border: 1px solid rgba(103, 232, 249, 0.65); box-shadow: 0 0 14px rgba(34, 211, 238, 0.35); }
    .game-primary-cta { width: 100%; height: 50px; border-radius: 16px; background: rgba(34, 211, 238, 0.24); border: 1.5px solid rgba(103, 232, 249, 0.88); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 0 26px rgba(34, 211, 238, 0.42); color: #ffffff; font-size: 15px; font-weight: 900; letter-spacing: 0.5px; cursor: pointer; transition: transform 0.12s ease, box-shadow 0.15s ease; }
    .game-primary-cta:active { transform: scale(0.96); }
    .game-control-footer { font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.62); text-align: center; }

    .game-modal-backdrop { position: absolute; inset: 0; z-index: 35; background: rgba(5, 3, 12, 0.8); display: none; align-items: center; justify-content: center; padding: 20px; }
    .game-modal-backdrop.open { display: flex; }
    .game-modal-card { width: 100%; max-width: 320px; padding: 22px 20px; border-radius: 24px; background: linear-gradient(160deg, rgba(255, 255, 255, 0.14), rgba(16, 10, 34, 0.92) 55%); border: 1px solid rgba(255, 255, 255, 0.24); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 20px 50px rgba(0, 0, 0, 0.72); display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }
    .pause-title { font-size: 22px; font-weight: 900; color: #fff; text-shadow: 0 0 16px rgba(168, 85, 247, 0.55); }
    .game-stats-grid { width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 4px 0; }
    .game-stat-tile { padding: 10px 6px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); display: flex; flex-direction: column; gap: 3px; }
    .game-stat-val { font-size: 16px; font-weight: 900; color: #67e8f9; font-variant-numeric: tabular-nums; }
    .game-stat-lbl { font-size: 10px; font-weight: 700; color: rgba(255, 255, 255, 0.58); text-transform: uppercase; }
    .pause-action-btn { width: 100%; height: 46px; border-radius: 14px; background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.18); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; color: #fff; cursor: pointer; transition: transform 0.12s ease; }
    .pause-action-btn:active { transform: scale(0.96); }
    .pause-action-btn.primary { background: rgba(34, 211, 238, 0.24); border-color: rgba(103, 232, 249, 0.78); box-shadow: 0 0 18px rgba(34, 211, 238, 0.3); }

    .pl-create-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 14px; margin-bottom: 16px; }
    .pl-card-title { font-size: 15px; font-weight: 800; margin-bottom: 0; }
    .pl-card-head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .pl-new-btn { display: inline-flex; align-items: center; gap: 6px; background: rgba(139, 92, 246, 0.2); border: 1px solid rgba(139, 92, 246, 0.45); color: #c4b5fd; padding: 7px 14px; border-radius: 9999px; font-size: 12.5px; font-weight: 700; cursor: pointer; transition: all 0.18s ease; }
    .pl-new-btn:active { transform: scale(0.96); background: rgba(139, 92, 246, 0.35); }
    .pl-cancel-btn { background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14); color: var(--text-dim); width: 42px; height: 42px; border-radius: var(--radius-md); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 14px; flex-shrink: 0; transition: background 0.15s; }
    .pl-cancel-btn:active { background: rgba(255, 255, 255, 0.16); }
    .pl-input-row { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
    .pl-input { flex: 1; height: 42px; background: var(--surface-2); border: 1.5px solid rgba(255, 255, 255, 0.14); border-radius: var(--radius-md); padding: 0 14px; font-size: 13px; color: #fff; transition: border-color 0.2s; }
    .pl-input:focus { border-color: var(--primary); }
    .pl-create-btn { height: 42px; padding: 0 18px; border-radius: var(--radius-md); background: linear-gradient(135deg, var(--accent), var(--primary)); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; opacity: 0.4; pointer-events: none; transition: opacity 0.2s, transform 0.12s; flex-shrink: 0; }
    .pl-create-btn.active { opacity: 1; pointer-events: auto; }
    .pl-create-btn:active { transform: scale(0.96); }
    .pl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (min-width: 640px) { .pl-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .pl-grid-card { position: relative; aspect-ratio: 4 / 5; background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 10px; display: flex; flex-direction: column; justify-content: space-between; cursor: pointer; transition: transform 0.14s ease, border-color 0.2s; overflow: hidden; }
    .pl-grid-card:active { transform: scale(0.96); }
    .pl-grid-card.pl-selected { border-color: var(--primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 34%, transparent); }
    .pl-card-check { position: absolute; top: 14px; right: 14px; z-index: 4; width: 24px; height: 24px; border-radius: 8px; background: rgba(12, 8, 22, 0.72); border: 2px solid rgba(255, 255, 255, 0.5); display: none; align-items: center; justify-content: center; color: transparent; font-size: 13px; font-weight: 900; }
    body.pl-select-mode .pl-card-check { display: flex; }
    .pl-card-check.checked { background: var(--primary); border-color: var(--primary); color: #fff; }
    .pl-card-art { width: 100%; flex: 1; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 900; color: rgba(255, 255, 255, 0.92); margin-bottom: 10px; position: relative; overflow: hidden; }
    .pl-card-name { font-size: 14px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pl-card-count { font-size: 11px; color: var(--text-dim); margin-top: 2px; }

    .playlist-detail-view { position: fixed; inset: 0; z-index: 80; background: var(--bg); display: none; flex-direction: column; overflow: hidden; transform: translateX(100%); visibility: hidden; pointer-events: none; transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s linear 0.28s; }
    [dir="rtl"] .playlist-detail-view { transform: translateX(-100%); }
    .playlist-detail-view.open { display: flex; transform: translateX(0); visibility: visible; pointer-events: auto; transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s linear 0s; }
    .pl-detail-header { position: relative; z-index: 10; flex-shrink: 0; display: flex; align-items: center; gap: 12px; padding: calc(var(--safe-top) + 12px) 16px 12px; background: var(--header-bg); border-bottom: 1px solid var(--border); direction: ltr; }
    .pl-detail-body-wrap { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .pl-detail-scroll { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y; overscroll-behavior-y: contain; padding-bottom: calc(var(--safe-bottom) + 115px); padding-right: 26px; position: relative; scrollbar-width: none; }
    .pl-detail-scroll::-webkit-scrollbar { display: none; }
    .pl-detail-hero { padding: 20px 16px 16px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 12px; }
    .pl-detail-cover { width: 152px; height: 152px; border-radius: 22px; display: flex; align-items: center; justify-content: center; font-size: 52px; font-weight: 900; color: #fff; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.5); }
    .pl-detail-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 4px; direction: ltr; }
    .pl-action-btn { height: 40px; padding: 0 18px; border-radius: 13px; background: var(--surface-2); border: 1px solid var(--border-light); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; transition: transform 0.12s, background 0.15s; }
    .pl-action-btn:active { transform: scale(0.95); }
    .pl-action-btn.primary { background: linear-gradient(135deg, var(--primary), var(--accent)); border-color: transparent; color: #fff; box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 35%, transparent); }
    .pl-action-btn.danger { background: rgba(220, 38, 38, 0.16); border-color: rgba(248, 113, 113, 0.35); color: #fca5a5; }
    .pl-detail-tracks { padding: 4px 3px 24px; }

    .mysongs-empty { min-height: 54vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 16px; padding: 28px 20px; }
    .mysongs-center-plus { width: 92px; height: 92px; border-radius: 30px; background: linear-gradient(135deg, var(--primary), var(--accent), var(--accent-cyan)); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 42px; font-weight: 900; cursor: pointer; box-shadow: 0 16px 40px color-mix(in srgb, var(--primary) 48%, transparent); border: 1.5px solid rgba(255, 255, 255, 0.35); transition: transform 0.16s ease, box-shadow 0.2s ease; }
    .mysongs-center-plus:active { transform: scale(0.92); }
    .mysongs-empty-title { font-size: 18px; font-weight: 800; color: #fff; }
    .mysongs-empty-sub { font-size: 13px; color: var(--text-dim); max-width: 280px; line-height: 1.65; }
    .mysongs-top-plus { width: 38px; height: 38px; border-radius: 13px; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 900; cursor: pointer; box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 42%, transparent); border: 1px solid rgba(255, 255, 255, 0.26); transition: transform 0.14s ease; }
    .mysongs-top-plus:active { transform: scale(0.92); }
    .quota-pill { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: color-mix(in srgb, var(--primary) 16%, transparent); border: 1px solid color-mix(in srgb, var(--primary) 38%, transparent); color: #fff; font-size: 11px; font-weight: 800; font-variant-numeric: tabular-nums; }

    #queueSheet { z-index: 194; }
    #dwSheet { z-index: 220; }
    #playlistPickerSheet { z-index: 224; }
    #shareSongSheet { z-index: 226; }
    #plSettingsSheet { z-index: 230; }
    #promptSheet { z-index: 232; }
    .full-player { z-index: 185; }
    body.queue-sheet-open.has-mini-player .mini-player { z-index: 196; bottom: calc(var(--safe-bottom) + 12px); }
    /* Keep the mini player above the Queue sheet, except while queue items are selected. */
    body.queue-sheet-open #miniPlayer.active { z-index: 260 !important; pointer-events: auto !important; visibility: visible !important; opacity: 1; bottom: calc(var(--safe-bottom) + 12px); transform: translateZ(0); }
    body.queue-sheet-open.select-mode #miniPlayer.active { opacity: 0 !important; pointer-events: none !important; visibility: hidden !important; transform: translate3d(0, 14px, 0) !important; }
    body.queue-sheet-open #queueSheet { z-index: 194; }
    /* The Queue mini-player is visible above the Queue sheet, but must hide
       whenever the full player or fullscreen lyrics view opens. */
    body.lyrics-open #miniPlayer.active,
    body.queue-sheet-open.lyrics-open #miniPlayer.active,
    body.queue-sheet-open.player-open #miniPlayer.active { z-index: 90 !important; pointer-events: none !important; visibility: hidden !important; opacity: 0 !important; transform: translate3d(0, 14px, 0) !important; }
    body.queue-sheet-open.has-mini-player #queueSheet .sheet-body { padding-bottom: calc(var(--safe-bottom) + 86px); }
    #queueSheet .sheet-body { display: flex; flex-direction: column; overflow: hidden; max-height: 86vh; }
    .queue-sheet-toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; flex-shrink: 0; }
    .queue-search-input { flex: 1; height: 38px; border-radius: 12px; background: var(--surface-2); border: 1px solid var(--border-light); padding: 0 12px; font-size: 13px; color: #fff; }
    .queue-scroll-stage { position: relative; flex: 1; min-height: 180px; display: flex; flex-direction: column; overflow: hidden; }
    .queue-scroll-area { flex: 1; min-height: 0; overflow-y: auto; padding-right: 26px; overscroll-behavior-y: contain; position: relative; scrollbar-width: none; }
    .queue-scroll-area::-webkit-scrollbar { display: none; }
    .queue-action-sm { height: 36px; padding: 0 10px; border-radius: 11px; background: var(--surface-2); border: 1px solid var(--border-light); font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; flex-shrink: 0; }
    .queue-action-sm.active { background: color-mix(in srgb, var(--primary) 24%, transparent); border-color: var(--primary); color: #fff; }
    .share-link-box { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 13px; padding: 10px 12px; margin-bottom: 12px; direction: ltr; }
    .share-link-text { flex: 1; min-width: 0; font-size: 12px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .lyrics-trans-card { flex-direction: column; align-items: stretch; gap: 10px; cursor: default; }
    .lyrics-trans-head { display: flex; align-items: center; justify-content: space-between; width: 100%; cursor: pointer; }
    .lyrics-trans-panel { display: none; flex-direction: column; gap: 10px; padding-top: 8px; border-top: 1px solid var(--border); }
    .lyrics-trans-panel.open { display: flex; }
    .lyrics-trans-field { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--text-dim); font-weight: 600; }
    .lyrics-trans-select-btn { min-width: 138px; height: 36px; padding: 0 12px; border-radius: 11px; background: var(--surface-2); border: 1px solid var(--border-light); color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; transition: background 0.15s, border-color 0.15s, transform 0.12s; }
    .lyrics-trans-select-btn:active { transform: scale(0.96); border-color: var(--primary); background: color-mix(in srgb, var(--primary) 16%, transparent); }
    .lyrics-lang-list { display: flex; flex-direction: column; gap: 8px; padding-bottom: 4px; }
    .lyrics-lang-option { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 16px; border-radius: 15px; background: var(--surface); border: 1px solid var(--border); color: var(--text); font-size: 14px; font-weight: 700; cursor: pointer; transition: border-color 0.18s, background-color 0.18s, transform 0.12s; }
    .lyrics-lang-option:active { transform: scale(0.985); }
    .lyrics-lang-option.selected { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 16%, rgba(255, 255, 255, 0.04)); color: #fff; }
    .lyrics-lang-radio { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--border-light); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: border-color 0.18s, background-color 0.18s; }
    .lyrics-lang-option.selected .lyrics-lang-radio { border-color: var(--primary); background: var(--primary); box-shadow: 0 0 10px color-mix(in srgb, var(--primary) 45%, transparent); }
    .lyrics-lang-option.selected .lyrics-lang-radio::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #fff; }
    .lyrics-style-card { flex-direction: column; align-items: stretch; gap: 10px; cursor: default; }
    .lyrics-style-head { display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px; }
    .lyrics-style-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .lyrics-style-option { display: flex; flex-direction: column; gap: 8px; padding: 9px; border-radius: 15px; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); text-align: start; cursor: pointer; transition: border-color 0.18s, background-color 0.18s, transform 0.12s; }
    .lyrics-style-option:active { transform: scale(0.975); }
    .lyrics-style-option.selected { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 16%, rgba(255, 255, 255, 0.04)); box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 20%, transparent); }
    .lyrics-style-preview { position: relative; height: 86px; border-radius: 11px; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 6px; }
    .lyrics-style-preview.is-glass { background: radial-gradient(circle at 28% 22%, rgba(226, 152, 92, 0.36), rgba(20, 17, 28, 0.94) 68%), #0c0d14; border: 1px solid rgba(255, 255, 255, 0.12); }
    .lyrics-style-preview.is-classic { background: radial-gradient(circle at 50% 25%, rgba(226, 152, 92, 0.32), #080710 72%); border: 1px solid rgba(255, 255, 255, 0.08); }
    .lsp-dim { font-size: 8.5px; line-height: 1.2; color: rgba(255, 255, 255, 0.38); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
    .lsp-active-glass { padding: 4px 9px; border-radius: 8px; background: linear-gradient(135deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.09)); border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 4px 10px rgba(0, 0, 0, 0.28); text-align: center; }
    .lsp-active-classic { padding: 3px 6px; text-align: center; text-shadow: 0 0 10px rgba(226, 152, 92, 0.85); }
    .lsp-main { display: block; font-size: 9px; font-weight: 800; color: #fff; line-height: 1.25; }
    .lsp-sub { display: block; font-size: 7.5px; color: rgba(255, 255, 255, 0.78); line-height: 1.3; margin-top: 1px; transition: opacity 0.18s ease; }
    .lsp-sub.is-off { opacity: 0.45; }
    .lyrics-style-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
    .lyrics-style-title { font-size: 12px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lyrics-style-sub { font-size: 10.5px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .sheet-overlay { position: fixed; inset: 0; z-index: 192; background: rgba(5, 3, 12, 0.78); display: flex; align-items: flex-end; justify-content: center; opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.28s; }
    .sheet-overlay.open { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s; }
    .sheet-body { width: 100%; max-width: 540px; background: var(--sheet-bg); border-top: 1px solid var(--border-light); border-radius: 24px 24px 0 0; padding: 12px 20px calc(var(--safe-bottom) + 24px); max-height: 85vh; overflow-y: auto; transform: translate3d(0, 100%, 0); opacity: 0.96; transition: transform 0.36s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.28s ease; overscroll-behavior: contain; }
    .sheet-overlay.open .sheet-body { transform: translate3d(0, 0, 0); opacity: 1; transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease; }
    .sheet-overlay.dialog-sheet { align-items: flex-start; padding: calc(var(--safe-top) + 12vh) 18px 18px; }
    .sheet-overlay.dialog-sheet .sheet-body { max-width: 410px; border: 1px solid var(--border-light); border-radius: 24px; padding: 18px 20px 20px; transform: translate3d(0, -10px, 0) scale(0.94); opacity: 0; transition: transform 0.26s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.22s ease; }
    .sheet-overlay.dialog-sheet.open .sheet-body { transform: translate3d(0, 0, 0) scale(1); opacity: 1; transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease; }
    .sheet-overlay.dragging, .sheet-body.dragging { transition: none !important; will-change: transform, opacity; }
    .sheet-handle-zone { padding: 4px 0 14px; cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none; }
    .sheet-handle { width: 42px; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.24); margin: 0 auto; }
    .sheet-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; touch-action: none; -webkit-user-select: none; user-select: none; }
    .sheet-title { font-size: 16px; font-weight: 800; }
    .sheet-close-btn { width: 32px; height: 32px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; font-size: 14px; cursor: pointer; touch-action: manipulation; }
    .sheet-menu-item { display: flex; align-items: center; gap: 13px; padding: 11px 0; border-bottom: 1px solid var(--border); font-size: 14px; font-weight: 600; color: var(--text); cursor: pointer; transition: opacity 0.14s; }
    .sheet-menu-item:active { opacity: 0.72; }
    .sheet-menu-item:last-child { border-bottom: none; }
    .sheet-menu-item.danger { color: #fca5a5; }
    .sheet-menu-item.danger .sheet-menu-icon { color: #f87171; background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.28); }
    .sheet-menu-icon { width: 34px; height: 34px; border-radius: 10px; background: color-mix(in srgb, var(--primary) 16%, rgba(255, 255, 255, 0.05)); border: 1px solid color-mix(in srgb, var(--primary) 28%, transparent); display: inline-flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }

    .picker-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 6px; border-bottom: 1px solid var(--border); cursor: pointer; }
    .picker-row.added .picker-row-main { opacity: 0.65; }
    .picker-row-main { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
    .picker-tile { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 900; color: #fff; flex-shrink: 0; }
    .picker-go-btn { width: 34px; height: 34px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; cursor: pointer; opacity: 1; transition: background 0.15s, transform 0.12s; }
    .picker-go-btn:active { transform: scale(0.9); background: rgba(255, 255, 255, 0.18); }
    [dir="rtl"] .picker-go-btn svg { transform: scaleX(-1); }

    .settings-nav-tabs { display: flex; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 4px; gap: 4px; margin-bottom: 14px; }
    .settings-tab-btn { flex: 1; min-width: 0; padding: 8px 4px; border-radius: 10px; font-size: 11.5px; font-weight: 700; color: var(--text-dim); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px; transition: all 0.18s; }
    .settings-tab-btn svg { flex-shrink: 0; opacity: 0.85; }
    .settings-tab-btn.active { background: linear-gradient(135deg, var(--primary), color-mix(in srgb, var(--accent) 45%, var(--primary))); color: #fff; box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 38%, transparent); }
    .settings-tab-btn.active svg { opacity: 1; }
    .settings-pane { display: none; flex-direction: column; gap: 10px; }
    .settings-pane.active { display: flex; }
    .settings-row-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; font-size: 14px; font-weight: 600; transition: border-color 0.2s, background-color 0.2s; }
    .settings-row-card.selected { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 14%, transparent); }
    .settings-row-lead { display: inline-flex; align-items: center; gap: 12px; min-width: 0; }
    .theme-swatch { width: 28px; height: 28px; border-radius: 10px; flex-shrink: 0; border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 4px 12px rgba(0, 0, 0, 0.38); }
    .swatch-violet { background: linear-gradient(135deg, #a855f7, #ec4899); }
    .swatch-midnight { background: linear-gradient(135deg, #3b82f6, #1d4ed8); }
    .swatch-neon { background: linear-gradient(135deg, #10b981, #06b6d4); }
    .swatch-rose { background: linear-gradient(135deg, #f43f5e, #fb7185); }
    .swatch-sunset { background: linear-gradient(135deg, #f97316, #fbbf24); }
    .lang-badge { width: 32px; height: 24px; border-radius: 8px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 10.5px; font-weight: 900; letter-spacing: 0.4px; direction: ltr; color: #fff; background: linear-gradient(145deg, color-mix(in srgb, var(--primary) 34%, rgba(255, 255, 255, 0.14)), rgba(20, 14, 38, 0.86)); border: 1px solid color-mix(in srgb, var(--primary) 42%, rgba(255, 255, 255, 0.2)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25); }
    .player-preview-card { padding: 12px 14px; gap: 14px; border-radius: 18px; }
    .preview-stage { width: 64px; height: 64px; border-radius: 16px; background: radial-gradient(circle at top left, color-mix(in srgb, var(--primary) 24%, transparent), color-mix(in srgb, var(--bg) 96%, #000)); border: 1px solid rgba(255, 255, 255, 0.12); flex-shrink: 0; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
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
    .settings-status-val { font-size: 12px; font-weight: 700; color: var(--text-dim); }
    .cache-limit-trigger-btn { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 999px; background: color-mix(in srgb, var(--primary) 18%, rgba(255, 255, 255, 0.06)); border: 1px solid color-mix(in srgb, var(--primary) 42%, transparent); color: #fff; font-size: 12px; font-weight: 800; cursor: pointer; transition: transform 0.12s, background 0.15s, border-color 0.15s; flex-shrink: 0; }
    .cache-limit-trigger-btn:active { transform: scale(0.95); background: color-mix(in srgb, var(--primary) 28%, rgba(255, 255, 255, 0.1)); }

    #cacheLimitSheet { z-index: 228; }
    #lyricsLangPickerSheet { z-index: 222; }
    .cache-limit-card { background: var(--surface); border: 1px solid var(--border-light); border-radius: 18px; padding: 14px 16px 16px; margin-bottom: 16px; }
    .cache-limit-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .cache-limit-desc { font-size: 12px; line-height: 1.55; color: var(--text-dim); flex: 1; padding-top: 2px; }
    .cache-limit-corner-badge { flex-shrink: 0; min-width: 80px; text-align: center; padding: 6px 12px; border-radius: 12px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 28%, rgba(20, 14, 36, 0.9)), color-mix(in srgb, var(--accent) 22%, rgba(20, 14, 36, 0.9))); border: 1px solid color-mix(in srgb, var(--primary) 58%, rgba(255, 255, 255, 0.18)); font-size: 13px; font-weight: 900; color: #fff; font-variant-numeric: tabular-nums; box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 26%, transparent); }
    .cache-limit-slider-wrap { direction: ltr; unicode-bidi: isolate; padding: 6px 0 2px; }
    .cache-limit-range { -webkit-appearance: none; appearance: none; width: 100%; height: 8px; border-radius: 999px; cursor: pointer; direction: ltr; background: linear-gradient(90deg, var(--primary) 0%, var(--accent) var(--slider-pct, 0%), rgba(255, 255, 255, 0.12) var(--slider-pct, 0%), rgba(255, 255, 255, 0.12) 100%); }
    .cache-limit-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 3px solid var(--primary); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.55), 0 0 12px color-mix(in srgb, var(--primary) 55%, transparent); cursor: pointer; transition: transform 0.12s ease; }
    .cache-limit-range::-webkit-slider-thumb:active { transform: scale(1.12); }
    .cache-limit-range::-moz-range-thumb { width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 3px solid var(--primary); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.55), 0 0 12px color-mix(in srgb, var(--primary) 55%, transparent); cursor: pointer; }
    .cache-limit-scale { direction: ltr; display: flex; align-items: center; justify-content: space-between; margin-top: 10px; font-size: 11px; font-weight: 700; color: var(--text-dim); }
    .cache-limit-actions { display: flex; gap: 10px; direction: ltr; }
    .cache-limit-save-btn { flex: 1.25; height: 44px; border-radius: 14px; background: linear-gradient(135deg, var(--primary), var(--accent)); box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 38%, transparent); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; transition: transform 0.12s; }
    .cache-limit-save-btn:active { transform: scale(0.97); }

    .confirm-dialog { position: fixed; inset: 0; z-index: 300; background: rgba(0, 0, 0, 0.8); display: none; align-items: center; justify-content: center; padding: 20px; }
    .confirm-dialog.open { display: flex; }
    .confirm-box { width: 100%; max-width: 340px; background: var(--dialog-bg); border: 1px solid var(--border-light); border-radius: var(--radius-lg); padding: 20px; text-align: center; }
    .confirm-title { font-size: 16px; font-weight: 800; margin-bottom: 8px; }
    .confirm-desc { font-size: 13px; color: var(--text-dim); margin-bottom: 18px; }
    .confirm-actions { display: flex; gap: 10px; direction: ltr; }
    .confirm-btn-cancel { flex: 1; height: 44px; border-radius: 14px; background: var(--surface-3); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
    .confirm-btn-danger { flex: 1; height: 44px; border-radius: 14px; background: linear-gradient(135deg, #dc2626, #f87171); box-shadow: 0 4px 14px rgba(220, 38, 38, 0.4); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; transition: transform 0.12s, background 0.15s; }
    .confirm-btn-danger:active { background: linear-gradient(135deg, #b91c1c, #ef4444); transform: scale(0.97); }

    .toast-container { position: fixed; top: calc(var(--safe-top) + 64px); left: 16px; right: 16px; z-index: 500; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
    @keyframes toastEnter {
      0% { opacity: 0; transform: translateY(-18px) scale(0.92); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes shuffleDotPulse {
      0%, 100% { opacity: 0.65; transform: scale(0.9); }
      50% { opacity: 1; transform: scale(1.25); }
    }
    @keyframes toastShuffleTimer {
      from { transform: scaleX(1); }
      to { transform: scaleX(0); }
    }
    .toast-card { background: var(--toast-bg); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 11px 14px; color: #fff; font-size: 13px; font-weight: 600; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: space-between; gap: 10px; pointer-events: auto; touch-action: none; animation: toastEnter 0.34s cubic-bezier(0.22, 1, 0.36, 1); will-change: transform, opacity; transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease-out; }
    .toast-card.toast-shuffle { position: relative; overflow: hidden; padding: 10px 14px 12px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 22%, var(--toast-bg)), var(--toast-bg) 58%, color-mix(in srgb, var(--accent) 18%, var(--toast-bg))); border: 1px solid color-mix(in srgb, var(--primary) 50%, rgba(255, 255, 255, 0.16)); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.64), 0 0 24px color-mix(in srgb, var(--primary) 26%, transparent); }
    .toast-main { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
    .toast-shuffle-badge { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(135deg, var(--primary), var(--accent)); box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 42%, transparent); }
    .toast-shuffle-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    .toast-shuffle-title-row { display: flex; align-items: center; gap: 7px; }
    .toast-shuffle-title { font-size: 13px; font-weight: 800; color: #fff; letter-spacing: -0.1px; }
    .toast-shuffle-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 8px var(--accent); animation: shuffleDotPulse 1.4s ease-in-out infinite; flex-shrink: 0; }
    .toast-shuffle-sub { font-size: 11px; font-weight: 500; color: rgba(255, 255, 255, 0.74); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .toast-shuffle-progress { position: absolute; left: 0; right: 0; bottom: 0; height: 2.5px; background: linear-gradient(90deg, var(--primary), var(--accent)); transform-origin: left center; animation: toastShuffleTimer 3.2s linear forwards; opacity: 0.92; pointer-events: none; }
    [dir="rtl"] .toast-shuffle-progress { transform-origin: right center; }
    .toast-undo-btn { padding: 5px 10px; border-radius: 10px; background: color-mix(in srgb, var(--primary) 26%, transparent); border: 1px solid var(--primary); color: #fff; font-size: 12px; font-weight: 800; cursor: pointer; flex-shrink: 0; }

    .tg-guard-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 28px; background: radial-gradient(circle at top, color-mix(in srgb, var(--primary) 24%, var(--bg)) 0%, var(--bg) 72%); gap: 18px; }
    .tg-guard-logo { width: 72px; height: 72px; border-radius: 22px; background: linear-gradient(135deg, var(--primary), var(--accent)); display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 900; color: #fff; box-shadow: 0 12px 34px color-mix(in srgb, var(--primary) 45%, transparent); }
    .tg-guard-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 26px; border-radius: 16px; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; font-weight: 800; font-size: 14px; text-decoration: none; box-shadow: 0 8px 24px color-mix(in srgb, var(--primary) 40%, transparent); }

    body.channel-checking, body.channel-locked { overflow: hidden !important; }
    body.channel-checking .top-header,
    body.channel-checking .library-controls-sticky,
    body.channel-checking .chips-row,
    body.channel-checking .library-toolbar,
    body.channel-checking .tab-view,
    body.channel-checking .bottom-nav,
    body.channel-checking .mini-player,
    body.channel-checking .full-player,
    body.channel-checking .playlist-detail-view,
    body.channel-checking .lyrics-view,
    body.channel-checking .game-view,
    body.channel-checking .multiselect-bar,
    body.channel-checking .guide-modal-backdrop,
    body.channel-locked .top-header,
    body.channel-locked .library-controls-sticky,
    body.channel-locked .chips-row,
    body.channel-locked .library-toolbar,
    body.channel-locked .tab-view,
    body.channel-locked .bottom-nav,
    body.channel-locked .mini-player,
    body.channel-locked .full-player,
    body.channel-locked .playlist-detail-view,
    body.channel-locked .lyrics-view,
    body.channel-locked .game-view,
    body.channel-locked .multiselect-bar,
    body.channel-locked .guide-modal-backdrop { display: none !important; }

    /* Liquid Glass Onboarding Guide Modal */
    .guide-modal-backdrop { position: fixed; inset: 0; z-index: 320; background: rgba(6, 4, 14, 0.62); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; padding: 20px; opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.28s; }
    .guide-modal-backdrop.open { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s; }
    .guide-glass-card { position: relative; width: 100%; max-width: 368px; border-radius: 28px; padding: 22px 20px 18px; overflow: hidden; background: linear-gradient(155deg, rgba(255, 255, 255, 0.16) 0%, color-mix(in srgb, var(--primary) 16%, rgba(20, 15, 38, 0.78)) 42%, rgba(12, 10, 24, 0.90) 100%); backdrop-filter: blur(28px) saturate(175%); -webkit-backdrop-filter: blur(28px) saturate(175%); border: 1px solid rgba(255, 255, 255, 0.24); box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08), 0 24px 60px rgba(0, 0, 0, 0.68), 0 0 38px color-mix(in srgb, var(--primary) 22%, transparent); transform: translate3d(0, 14px, 0) scale(0.95); transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
    .guide-modal-backdrop.open .guide-glass-card { transform: translate3d(0, 0, 0) scale(1); }
    .guide-glass-card::before { content: ''; position: absolute; top: -60px; right: -45px; width: 190px; height: 190px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--primary) 42%, transparent), transparent 70%); pointer-events: none; z-index: 0; }
    .guide-glass-card::after { content: ''; position: absolute; bottom: -55px; left: -45px; width: 170px; height: 170px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--accent) 32%, transparent), transparent 70%); pointer-events: none; z-index: 0; }
    .guide-card-inner { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 14px; }
    .guide-top-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .guide-step-pill { font-size: 11px; font-weight: 800; color: rgba(255, 255, 255, 0.85); padding: 4px 11px; border-radius: 999px; background: rgba(255, 255, 255, 0.11); border: 1px solid rgba(255, 255, 255, 0.18); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22); }
    .guide-dots { display: flex; align-items: center; gap: 6px; direction: ltr; }
    .guide-dot { width: 7px; height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.24); transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease; }
    .guide-dot.active { width: 22px; background: linear-gradient(90deg, var(--primary), var(--accent)); box-shadow: 0 0 10px color-mix(in srgb, var(--primary) 55%, transparent); }
    .guide-hero-icon { width: 64px; height: 64px; margin: 2px auto 0; border-radius: 20px; background: linear-gradient(145deg, rgba(255, 255, 255, 0.22), color-mix(in srgb, var(--primary) 34%, rgba(255, 255, 255, 0.06))); border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.38), 0 10px 26px color-mix(in srgb, var(--primary) 34%, transparent); display: flex; align-items: center; justify-content: center; color: #fff; }
    .guide-slide-body { text-align: center; display: flex; flex-direction: column; gap: 9px; min-height: 158px; justify-content: flex-start; animation: guideFadeSlide 0.26s cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes guideFadeSlide { from { opacity: 0; transform: translate3d(0, 8px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
    .guide-slide-title { font-size: 18px; font-weight: 900; color: #fff; line-height: 1.35; letter-spacing: -0.2px; }
    .guide-slide-desc { font-size: 13px; line-height: 1.68; color: rgba(255, 255, 255, 0.80); }
    .guide-feature-chips { display: flex; flex-direction: column; gap: 7px; margin-top: 2px; text-align: start; }
    .guide-feature-item { display: flex; align-items: center; gap: 9px; padding: 8px 11px; border-radius: 13px; background: rgba(255, 255, 255, 0.075); border: 1px solid rgba(255, 255, 255, 0.12); font-size: 12px; font-weight: 600; color: rgba(255, 255, 255, 0.92); line-height: 1.45; }
    .guide-feature-bullet { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; background: linear-gradient(135deg, var(--primary), var(--accent)); box-shadow: 0 0 8px var(--primary); }
    /* Physical Left = Skip ("رد کردن"), Physical Right = Next / Got it ("بعدی" / "فهمیدم") */
    .guide-footer { direction: ltr; display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 4px; }
    .guide-btn { flex: 1; height: 44px; padding: 0 16px; border-radius: 15px; font-size: 13.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.14s ease, background 0.18s ease, box-shadow 0.18s ease; }
    .guide-btn:active { transform: scale(0.96); }
    .guide-btn-skip { background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.17); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16); color: rgba(255, 255, 255, 0.88); }
    .guide-btn-next { background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%); border: 1px solid rgba(255, 255, 255, 0.26); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 8px 22px color-mix(in srgb, var(--primary) 42%, transparent); color: #fff; }
    .channel-gate { position: fixed; inset: 0; z-index: 600; display: none !important; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 28px 20px calc(var(--safe-bottom) + 28px); background: radial-gradient(circle at 50% 18%, color-mix(in srgb, var(--primary) 18%, transparent), color-mix(in srgb, var(--surface) 96%, #000) 44%, var(--bg) 100%); gap: 18px; overflow-y: auto; }
    body.channel-locked .channel-gate { display: flex !important; }
    .channel-gate-brand { display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .channel-gate-brand .tg-guard-logo { width: 64px; height: 64px; border-radius: 20px; font-size: 30px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 12px 28px color-mix(in srgb, var(--primary) 36%, transparent); }
    .channel-gate-brand-title { font-size: 21px; font-weight: 900; color: #fff; letter-spacing: -0.3px; }
    .channel-gate-card { width: 100%; max-width: 344px; display: flex; flex-direction: column; align-items: stretch; gap: 12px; padding: 16px; border-radius: 20px; background: linear-gradient(160deg, rgba(255, 255, 255, 0.085), color-mix(in srgb, var(--surface) 94%, #000) 64%); border: 1px solid rgba(255, 255, 255, 0.14); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 16px 36px rgba(0, 0, 0, 0.5); color: #fff; text-decoration: none; cursor: pointer; transition: transform 0.14s ease, border-color 0.18s ease, background 0.18s ease; }
    .channel-gate-card:active { transform: scale(0.985); border-color: color-mix(in srgb, var(--primary) 50%, transparent); }
    .channel-gate-ch-row { display: flex; align-items: center; gap: 12px; }
    .channel-gate-emblem { width: 44px; height: 44px; border-radius: 14px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 28%, transparent), color-mix(in srgb, var(--accent) 22%, transparent)); border: 1px solid color-mix(in srgb, var(--primary) 36%, rgba(255, 255, 255, 0.2)); display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; }
    .channel-gate-ch-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: start; }
    .channel-gate-ch-name { font-size: 14px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .channel-gate-handle { font-size: 12.5px; font-weight: 600; color: var(--accent); direction: ltr; letter-spacing: 0.1px; }
    .channel-gate-chevron { color: rgba(255, 255, 255, 0.45); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    [dir="rtl"] .channel-gate-chevron svg { transform: scaleX(-1); }
    .channel-gate-divider { height: 1px; background: rgba(255, 255, 255, 0.08); }
    .channel-gate-title { font-size: 13.5px; font-weight: 600; color: rgba(255, 255, 255, 0.84); line-height: 1.6; text-align: start; }
    .channel-gate-actions { width: 100%; max-width: 344px; display: flex; flex-direction: column; gap: 10px; }
    .channel-gate-btn { width: 100%; height: 52px; padding: 0 18px; border-radius: 16px; background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 10px 26px color-mix(in srgb, var(--primary) 36%, transparent); color: #fff; font-size: 14.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none; white-space: nowrap; cursor: pointer; transition: transform 0.14s ease, filter 0.16s ease, box-shadow 0.18s ease; }
    .channel-gate-btn:active { transform: scale(0.98); filter: brightness(0.95); }
    .channel-btn-icon, .channel-btn-arrow { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; pointer-events: none; }
    .channel-btn-arrow { opacity: 0.78; }
    [dir="rtl"] .channel-btn-arrow svg { transform: scaleX(-1); }
    .channel-btn-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
    .channel-gate-check-btn { width: 100%; height: 48px; padding: 0 18px; border-radius: 15px; background: rgba(255, 255, 255, 0.065); border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.94); font-size: 13.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 9px; white-space: nowrap; cursor: pointer; transition: transform 0.14s ease, background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease; }
    .channel-gate-check-btn:active { transform: scale(0.985); background: rgba(255, 255, 255, 0.12); border-color: rgba(255, 255, 255, 0.28); }
    .channel-gate-check-btn .check-icon-spin { display: none; animation: spinGate 0.9s linear infinite; }
    .channel-gate-check-btn.checking { opacity: 0.78; pointer-events: none; }
    .channel-gate-check-btn.checking .check-icon-idle { display: none; }
    .channel-gate-check-btn.checking .check-icon-spin { display: inline-flex; }
    @keyframes spinGate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .channel-gate-alert { width: 100%; max-width: 344px; display: none; align-items: center; gap: 9px; padding: 11px 14px; border-radius: 14px; background: rgba(244, 63, 94, 0.12); border: 1px solid rgba(251, 113, 133, 0.34); color: #fecdd3; font-size: 12.5px; font-weight: 600; line-height: 1.5; text-align: start; }
    .channel-gate-alert.visible { display: flex; }
    .channel-gate-alert svg { flex-shrink: 0; color: #fda4af; }
    .channel-gate-reason-banner { width: 100%; max-width: 344px; display: none; align-items: center; gap: 9px; padding: 10px 14px; border-radius: 14px; background: color-mix(in srgb, var(--primary) 18%, rgba(20, 14, 36, 0.88)); border: 1px solid color-mix(in srgb, var(--primary) 44%, rgba(255, 255, 255, 0.16)); color: #ede9fe; font-size: 12.5px; font-weight: 700; line-height: 1.5; text-align: start; }
    .channel-gate-reason-banner.visible { display: flex; }
    .channel-gate-back-btn { width: 100%; height: 42px; padding: 0 16px; border-radius: 14px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.14); color: rgba(255, 255, 255, 0.78); font-size: 13px; font-weight: 700; cursor: pointer; display: none; align-items: center; justify-content: center; gap: 6px; }
    .channel-gate-back-btn.visible { display: inline-flex; }

    /* Header Access State Pill (Smart Force Join) */
    .access-pill { height: 28px; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; gap: 5px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.9); cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: transform 0.14s, background 0.18s; }
    .access-pill:active { transform: scale(0.95); }
    .access-pill.is-member { background: color-mix(in srgb, #10b981 20%, rgba(16, 24, 32, 0.72)); border-color: color-mix(in srgb, #10b981 44%, transparent); color: #a7f3d0; }
    .access-pill.is-guest { background: color-mix(in srgb, var(--primary) 24%, rgba(20, 14, 36, 0.78)); border-color: color-mix(in srgb, var(--primary) 50%, transparent); color: #ede9fe; }
    .access-pill.is-error { background: rgba(244, 63, 94, 0.18); border-color: rgba(251, 113, 133, 0.42); color: #fecdd3; }
    .access-pill-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; }

    /* Feature 2: Daily Mix Hero Card & Detail View */
    .daily-mix-hero-card { margin: 4px 0 14px; padding: 14px; border-radius: 20px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 28%, rgba(24, 18, 44, 0.92)), color-mix(in srgb, var(--accent) 18%, rgba(16, 12, 30, 0.94))); border: 1px solid color-mix(in srgb, var(--primary) 42%, rgba(255, 255, 255, 0.16)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 12px 28px rgba(0, 0, 0, 0.36); display: flex; align-items: center; gap: 13px; cursor: pointer; transition: transform 0.14s ease, border-color 0.18s ease; }
    .daily-mix-hero-card:active { transform: scale(0.985); }
    .dm-mosaic { width: 64px; height: 64px; border-radius: 15px; overflow: hidden; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 1.5px; background: rgba(255, 255, 255, 0.08); flex-shrink: 0; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4); }
    .dm-mosaic.is-lg { width: 124px; height: 124px; border-radius: 22px; margin: 0 auto; }
    .dm-mosaic img { width: 100%; height: 100%; object-fit: cover; display: block; background: #141b26; }
    .dm-hero-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; text-align: start; }
    .dm-hero-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase; color: var(--accent); }
    .dm-hero-title { font-size: 16px; font-weight: 900; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dm-hero-sub { font-size: 12px; color: rgba(255, 255, 255, 0.78); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .dm-hero-play { width: 38px; height: 38px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 6px 16px color-mix(in srgb, var(--primary) 42%, transparent); }
    .dm-notify-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14); font-size: 12px; font-weight: 700; color: rgba(255, 255, 255, 0.9); cursor: pointer; }
    .dm-notify-pill.active { background: color-mix(in srgb, var(--primary) 30%, rgba(20, 14, 36, 0.85)); border-color: var(--primary); color: #fff; }

    /* Feature 1: Public Playlist Discovery & Visibility UI */
    .pl-vis-pill { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 800; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.07); color: rgba(255, 255, 255, 0.78); width: fit-content; }
    .pl-vis-pill.is-public { background: color-mix(in srgb, #10b981 20%, rgba(16, 24, 32, 0.78)); border-color: color-mix(in srgb, #10b981 45%, transparent); color: #a7f3d0; }
    .pl-discovery-section { margin-top: 22px; padding-top: 14px; border-top: 1px solid var(--border); }
    .pl-disc-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .pl-disc-title { font-size: 15px; font-weight: 900; color: #fff; }
    .pl-disc-tabs { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 10px; scrollbar-width: none; }
    .pl-disc-tabs::-webkit-scrollbar { display: none; }
    .pl-disc-tab { height: 30px; padding: 0 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: var(--surface-2); border: 1px solid var(--border); color: var(--text-dim); cursor: pointer; white-space: nowrap; flex-shrink: 0; }
    .pl-disc-tab.active { background: linear-gradient(135deg, var(--primary), var(--accent)); border-color: transparent; color: #fff; }
    .pl-disc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
    .pl-disc-card { background: var(--surface); border: 1px solid var(--border-light); border-radius: 18px; padding: 11px; display: flex; flex-direction: column; gap: 9px; cursor: pointer; transition: transform 0.14s ease, border-color 0.18s ease; min-width: 0; }
    .pl-disc-card:active { transform: scale(0.98); }
    .pl-disc-art-wrap { position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 13px; overflow: hidden; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 900; color: #fff; }
    .pl-disc-art-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pl-disc-play-fab { position: absolute; right: 8px; bottom: 8px; width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5); border: 1px solid rgba(255, 255, 255, 0.25); }
    .pl-disc-name { font-size: 13.5px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pl-disc-meta { font-size: 11.5px; color: var(--text-dim); display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  </style>
</head>
<body class="channel-checking">
  <header class="top-header">
    <div class="header-row">
      <div class="header-brand">
        <div class="brand-logo">G</div>
        <div class="brand-title">Grove Music</div>
      </div>
      <div class="header-actions">
        <button id="accessStatusPill" class="access-pill is-checking" type="button"><span class="access-pill-dot"></span><span id="accessStatusLabel">...</span></button>
        <button id="guideBtn" class="icon-btn" type="button" data-i18n-title="guideTitle" aria-label="Guide"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></button>
        <button id="refreshBtn" class="icon-btn" type="button" data-i18n-title="refresh" aria-label="Refresh">↻</button>
        <button id="settingsBtn" class="icon-btn settings-icon-btn" type="button" data-i18n-title="settings" aria-label="Settings"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.09a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>
      </div>
    </div>
    <div class="search-box">
      <span class="search-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
      <input type="text" id="searchInput" class="search-input" data-i18n-ph="searchPlaceholder" placeholder="Search song, artist or genre...">
      <button id="searchClear" class="search-clear" type="button" aria-label="Clear search">✕</button>
    </div>
  </header>

  <div id="libraryControlsSticky" class="library-controls-sticky">
    <div id="chipsBar" class="chips-row">
      <button class="chip active" type="button" data-genre="channel" data-i18n="chipChannel">Channel Songs</button>
      <button class="chip" type="button" data-genre="explore" data-i18n="chipExplore">Explore</button>
      <button class="chip" type="button" data-genre="funkphonk" data-i18n="chipFunkPhonk">Funk / Phonk</button>
      <button class="chip" type="button" data-genre="hippoppop" data-i18n="chipHipHopPop">Hip-Hop / Pop</button>
      <button class="chip" type="button" data-genre="rap" data-i18n="chipRap">Rap</button>
      <button class="chip" type="button" data-genre="electronic" data-i18n="chipElectronic">Electronic</button>
      <button class="chip" type="button" data-genre="rock" data-i18n="chipRock">Rock</button>
    </div>

    <div id="libraryToolbar" class="library-toolbar">
      <div class="sort-wrap">
        <button id="sortMenuBtn" class="sort-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
          <span id="sortBtnLabel" class="sort-btn-label" data-i18n="sortNewest">Newest</span>
          <span aria-hidden="true">▾</span>
        </button>
        <div id="sortPopup" class="sort-popup" role="listbox">
          <button class="sort-option active" type="button" data-sort="newest"><span data-i18n="sortNewest">Newest</span><span class="sort-check">✓</span></button>
          <button class="sort-option" type="button" data-sort="title"><span data-i18n="sortTitle">Title A-Z</span><span class="sort-check"></span></button>
          <button class="sort-option" type="button" data-sort="artist"><span data-i18n="sortArtist">Artist A-Z</span><span class="sort-check"></span></button>
        </div>
      </div>
      <div class="lib-toolbar-right">
        <button id="libraryShuffleBtn" class="lib-shuffle-btn" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
          <span data-i18n="shuffle">Shuffle</span>
        </button>
      </div>
    </div>
  </div>

  <main id="tabLibrary" class="tab-view active">
    <div class="list-scrub-wrap">
      <div id="dailyMixHeroMount"></div>
      <button id="libLoadNewerBtn" class="lib-load-newer-btn" type="button" data-i18n="loadNewer">↑ Load newer tracks</button>
      <div id="songList"></div>
      <div id="loadingIndicator" data-i18n="loading" style="text-align: center; padding: 20px; color: var(--text-dim); font-size: 13px;">Loading...</div>
    </div>
    <div id="libScrubHost" class="fast-scrubber" aria-hidden="true"><div class="fast-scrubber-track"><div class="fast-scrubber-thumb"></div></div></div>
  </main>

  <section id="tabFavorites" class="tab-view">
    <div class="tab-head-row section-scroll-chrome">
      <span class="tab-head-title" data-i18n="favTitle">Favorite Songs</span>
      <div class="tab-head-actions">
        <div class="sort-wrap">
          <button id="favSortMenuBtn" class="sort-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
            <span id="favSortBtnLabel" class="sort-btn-label" data-i18n="sortNewest">Newest</span>
            <span aria-hidden="true">▾</span>
          </button>
          <div id="favSortPopup" class="sort-popup sort-popup-end" role="listbox">
            <button class="sort-option active" type="button" data-sort="newest"><span data-i18n="sortNewest">Newest</span><span class="sort-check">✓</span></button>
            <button class="sort-option" type="button" data-sort="title"><span data-i18n="sortTitle">Title A-Z</span><span class="sort-check"></span></button>
            <button class="sort-option" type="button" data-sort="artist"><span data-i18n="sortArtist">Artist A-Z</span><span class="sort-check"></span></button>
          </div>
        </div>
        <button id="favShuffleBtn" class="lib-shuffle-btn" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
          <span data-i18n="shuffle">Shuffle</span>
        </button>
      </div>
    </div>
    <div class="list-scrub-wrap">
      <div id="favSongList"></div>
      <div id="favScrubHost" class="fast-scrubber contained" aria-hidden="true"><div class="fast-scrubber-track"><div class="fast-scrubber-thumb"></div></div></div>
    </div>
  </section>

  <section id="tabPlaylists" class="tab-view">
    <div class="pl-create-card section-scroll-chrome">
      <div class="pl-card-head-row">
        <div class="pl-card-title" data-i18n="plTitle">Playlists</div>
        <button id="plToggleCreateBtn" class="pl-new-btn" type="button" aria-expanded="false">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span data-i18n="plNewPlaylistBtn">New Playlist</span>
        </button>
      </div>
      <div id="plInputRow" class="pl-input-row" style="display:none;">
        <input type="text" id="plNewInput" class="pl-input" data-i18n-ph="plPlaceholder" placeholder="New playlist name...">
        <button id="plCreateBtn" class="pl-create-btn" type="button" data-i18n="plCreate">Create</button>
        <button id="plCancelCreateBtn" class="pl-cancel-btn" type="button" aria-label="Cancel">✕</button>
      </div>
    </div>
    <div id="playlistsContainer" class="pl-grid"></div>
    <div id="plDiscoverySection" class="pl-discovery-section">
      <div class="pl-disc-head">
        <span class="pl-disc-title" data-i18n="plDiscoverTitle">Discover Public Playlists</span>
      </div>
      <div id="plDiscTabs" class="pl-disc-tabs">
        <button type="button" class="pl-disc-tab active" data-disc-cat="popular" data-cat="popular" data-i18n="discPopular">Popular</button>
        <button type="button" class="pl-disc-tab" data-disc-cat="recent" data-cat="recent" data-i18n="discRecent">Recently Shared</button>
        <button type="button" class="pl-disc-tab" data-disc-cat="mostPlayed" data-cat="mostPlayed" data-i18n="discMostPlayed">Most Played</button>
        <button type="button" class="pl-disc-tab" data-disc-cat="featured" data-cat="featured" data-i18n="discFeatured">Featured</button>
      </div>
      <div id="plDiscoveryGrid" class="pl-disc-grid"></div>
    </div>
  </section>

  <section id="tabMySongs" class="tab-view">
    <div id="mySongsEmptyState" class="mysongs-empty" style="display:none;">
      <button id="mySongsCenterAddBtn" class="mysongs-center-plus" type="button" aria-label="Add My Songs">+</button>
      <div class="mysongs-empty-title" data-i18n="mySongsEmptyTitle">No uploaded songs yet</div>
      <div class="mysongs-empty-sub" data-i18n="mySongsEmptySub">Tap + to open the bot and upload MP3 or M4A tracks to your library</div>
      <div id="mySongsEmptyQuota" class="quota-pill">0/10</div>
    </div>
    <div id="mySongsActiveState" style="display:none;">
      <div class="tab-head-row section-scroll-chrome">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="tab-head-title" data-i18n="mySongsTitle">My Songs</span>
          <span id="mySongsQuotaBadge" class="quota-pill">0/10</span>
        </div>
        <div class="tab-head-actions">
          <div class="sort-wrap">
            <button id="mySongsSortMenuBtn" class="sort-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
              <span id="mySongsSortBtnLabel" class="sort-btn-label" data-i18n="sortNewest">Newest</span>
              <span aria-hidden="true">▾</span>
            </button>
            <div id="mySongsSortPopup" class="sort-popup sort-popup-end" role="listbox">
              <button class="sort-option active" type="button" data-sort="newest"><span data-i18n="sortNewest">Newest</span><span class="sort-check">✓</span></button>
              <button class="sort-option" type="button" data-sort="title"><span data-i18n="sortTitle">Title A-Z</span><span class="sort-check"></span></button>
              <button class="sort-option" type="button" data-sort="artist"><span data-i18n="sortArtist">Artist A-Z</span><span class="sort-check"></span></button>
            </div>
          </div>
          <button id="mySongsShuffleBtn" class="lib-shuffle-btn" type="button">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
            <span data-i18n="shuffle">Shuffle</span>
          </button>
          <button id="mySongsTopAddBtn" class="mysongs-top-plus" type="button" aria-label="Add My Songs">+</button>
        </div>
      </div>
      <div class="list-scrub-wrap">
        <div id="mySongsList"></div>
        <div id="mySongsScrubHost" class="fast-scrubber contained" aria-hidden="true"><div class="fast-scrubber-track"><div class="fast-scrubber-thumb"></div></div></div>
      </div>
    </div>
  </section>

  <div id="playlistDetailView" class="playlist-detail-view" aria-hidden="true">
    <div class="pl-detail-header">
      <button id="plDetailBackBtn" class="icon-btn" type="button" aria-label="Back"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button>
      <div id="plDetailHeaderTitle" style="font-size:15px;font-weight:800;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;"></div>
      <button id="plDetailSettingsBtn" class="icon-btn" type="button" data-i18n-title="playlistSettings" aria-label="Playlist Settings">⚙</button>
    </div>
    <div class="pl-detail-body-wrap">
      <div id="plDetailScroll" class="pl-detail-scroll">
        <div class="pl-detail-hero">
          <div id="plDetailCover" class="pl-detail-cover">♪</div>
          <div>
            <div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;">
              <div id="plDetailName" style="font-size:20px;font-weight:900;"></div>
              <span id="plDetailVisBadge" class="pl-vis-pill">Private</span>
            </div>
            <div id="plDetailDesc" style="font-size:12px;color:rgba(255,255,255,0.72);margin-top:4px;display:none;"></div>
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
            <button id="plDetailShareBtn" class="pl-action-btn" type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              <span data-i18n="sharePlaylist">Share</span>
            </button>
            <div class="sort-wrap">
              <button id="plDetailSortMenuBtn" class="sort-btn" type="button" aria-haspopup="listbox" aria-expanded="false">
                <span id="plDetailSortBtnLabel" class="sort-btn-label" data-i18n="sortNewest">Newest</span>
                <span aria-hidden="true">▾</span>
              </button>
              <div id="plDetailSortPopup" class="sort-popup" role="listbox">
                <button class="sort-option active" type="button" data-sort="newest"><span data-i18n="sortNewest">Newest</span><span class="sort-check">✓</span></button>
                <button class="sort-option" type="button" data-sort="title"><span data-i18n="sortTitle">Title A-Z</span><span class="sort-check"></span></button>
                <button class="sort-option" type="button" data-sort="artist"><span data-i18n="sortArtist">Artist A-Z</span><span class="sort-check"></span></button>
              </div>
            </div>
          </div>
        </div>
        <div id="plDetailTracks" class="pl-detail-tracks"></div>
      </div>
      <div id="plDetailScrubHost" class="fast-scrubber contained" aria-hidden="true"><div class="fast-scrubber-track"><div class="fast-scrubber-thumb"></div></div></div>
    </div>
  </div>

  <div id="sharedPlaylistView" class="playlist-detail-view" aria-hidden="true">
    <div class="pl-detail-header">
      <button id="sharedPlBackBtn" class="icon-btn" type="button" aria-label="Back"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button>
      <div id="sharedPlHeaderTitle" style="font-size:15px;font-weight:800;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;"></div>
      <button id="sharedPlShareBtn" class="icon-btn" type="button" aria-label="Share"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></button>
    </div>
    <div class="pl-detail-body-wrap">
      <div class="pl-detail-scroll">
        <div class="pl-detail-hero">
          <div id="sharedPlCover" class="pl-detail-cover">♪</div>
          <div>
            <div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;">
              <div id="sharedPlName" style="font-size:20px;font-weight:900;"></div>
              <span class="pl-vis-pill is-public" data-i18n="plPublic">Public</span>
            </div>
            <div id="sharedPlDesc" style="font-size:12px;color:rgba(255,255,255,0.72);margin-top:4px;"></div>
            <div id="sharedPlCount" style="font-size:13px;color:var(--text-dim);margin-top:4px;"></div>
          </div>
          <div class="pl-detail-actions">
            <button id="sharedPlPlayBtn" class="pl-action-btn primary" type="button"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg><span data-i18n="playAll">Play All</span></button>
            <button id="sharedPlShuffleBtn" class="pl-action-btn" type="button"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg><span data-i18n="shuffle">Shuffle</span></button>
            <button id="sharedPlCopyBtn" class="pl-action-btn" type="button"><span data-i18n="copyToLibrary">Add to My Library</span></button>
          </div>
        </div>
        <div id="sharedPlTracks" class="pl-detail-tracks"></div>
      </div>
    </div>
  </div>

  <div id="dailyMixView" class="playlist-detail-view" aria-hidden="true">
    <div class="pl-detail-header">
      <button id="dmBackBtn" class="icon-btn" type="button" aria-label="Back"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button>
      <div style="font-size:15px;font-weight:900;flex:1;text-align:center;" data-i18n="dailyMixTitle">GROVE DAILY MIX</div>
      <button id="dmRefreshBtn" class="icon-btn" type="button" data-i18n-title="dailyMixRefresh" aria-label="Refresh Daily Mix">↻</button>
    </div>
    <div class="pl-detail-body-wrap">
      <div class="pl-detail-scroll">
        <div class="pl-detail-hero">
          <div id="dmCoverMosaic" class="dm-mosaic is-lg"></div>
          <div>
            <div style="font-size:21px;font-weight:900;" data-i18n="dailyMixTitle">GROVE DAILY MIX</div>
            <div style="font-size:12.5px;color:rgba(255,255,255,0.82);margin-top:4px;" data-i18n="dailyMixSubtitle">Your personal soundtrack, refreshed every day</div>
            <div id="dmTasteSummary" style="font-size:12px;color:var(--accent);margin-top:4px;font-weight:700;" data-i18n="dailyMixTaste">Based on your listening taste</div>
            <div id="dmTrackCount" style="font-size:12px;color:var(--text-dim);margin-top:4px;"></div>
          </div>
          <div class="pl-detail-actions">
            <button id="dmPlayBtn" class="pl-action-btn primary" type="button"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg><span data-i18n="playAll">Play All</span></button>
            <button id="dmShuffleBtn" class="pl-action-btn" type="button"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg><span data-i18n="shuffle">Shuffle</span></button>
            <button id="dmNotifyToggleBtn" class="dm-notify-pill" type="button"><span id="dmNotifyToggleText" data-i18n="dailyMixNotify">Daily Mix Notifications</span></button>
          </div>
        </div>
        <div id="dmTracksList" class="pl-detail-tracks"></div>
      </div>
    </div>
  </div>

  <div id="multiselectBar" class="multiselect-bar">
    <div id="msCount" class="ms-info"></div>
    <div class="ms-actions">
      <button id="msSelectAll" class="ms-btn" type="button" data-i18n="selectAll">Select All</button>
      <button id="msAddToQueue" class="ms-btn primary" type="button" data-i18n="addToQueue">+ Queue</button>
      <button id="msAddToPlaylist" class="ms-btn" type="button" style="display:none;" data-i18n="addToPlaylistTitle">Playlist</button>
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
      <button id="miniQueueBtn" class="mini-btn" type="button" data-i18n-title="queueTitle" aria-label="Queue"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.2l5 2.8-5 2.8V5.2z" fill="currentColor" stroke="none"/><path d="M11.5 6.5h9M11.5 11.5h9M4 16.5h16.5M4 20.5h11"/></svg></button>
      <button id="miniLyricsBtn" class="mini-btn" type="button" data-i18n-title="lyrics" aria-label="Lyrics"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8 8 0 0 1-8 8H5.5L2.5 22v-9.5a8 8 0 0 1 8-8h2.5a8 8 0 0 1 8 7z"/><path d="M8.5 10.5h7M8.5 14.2h4.5"/></svg></button>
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
      <span class="nav-icon-wrap" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18V5l7-2v9"/><circle cx="9" cy="18" r="3"/><path d="M19 15v6M16 18h6"/></svg></span>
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
              <img id="vinylCenterArt" class="vinyl-center-art" src="" alt="Vinyl" draggable="false">
            </div>
            <div class="vinyl-center-hole"></div>
          </div>
          <svg id="vinylTonearm" class="vinyl-tonearm" viewBox="0 0 84 140" fill="none">
            <circle cx="64" cy="18" r="12" fill="#272738" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
            <circle cx="64" cy="18" r="5" fill="#9ca3af"/>
            <path d="M64 18 L52 96 L36 118" stroke="#d1d5db" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="28" y="114" width="14" height="20" rx="3" transform="rotate(24 35 124)" fill="var(--fp-c1, var(--primary))" stroke="#fff" stroke-width="1.2"/>
          </svg>
        </div>
        <div id="coverArtWrapper" class="cover-glass-stage">
          <div class="cover-art-view"><img id="playerCoverImg" src="" alt="Cover Art" draggable="false"></div>
        </div>
      </div>
      <div class="player-bottom-dock">
        <div class="player-meta">
          <div class="player-meta-row">
            <div class="player-meta-text">
              <div id="playerTitle" class="player-title">---</div>
              <div id="playerArtist" class="player-artist">---</div>
            </div>
            <button id="playerShareBtn" class="player-share-btn" type="button" data-i18n-title="shareSongTitle" aria-label="Share link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></button>
          </div>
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
    <div class="lyrics-backdrop" aria-hidden="true">
      <img id="lyricsBackdropImg" class="lyrics-backdrop-img" src="" alt="">
      <div class="lyrics-backdrop-scrim"></div>
    </div>
    <div class="lyrics-top-bar">
      <div class="lyrics-track-info">
        <img id="lyricsThumb" class="lyrics-thumb" src="" alt="Album Art">
        <div class="lyrics-track-meta">
          <div id="lyricsTrackTitle" class="lyrics-track-title">Title</div>
          <div id="lyricsTrackArtist" class="lyrics-track-artist">Artist</div>
        </div>
      </div>
      <div class="lyrics-top-actions">
        <button id="lyricsTranslateToggleBtn" class="lyrics-round-btn lyrics-tr-btn" type="button" data-i18n-title="optLyricsTranslate" aria-label="Lyrics Subtitle Translation" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 15h4M15 15h2M7 11h2M13 11h4"/></svg>
        </button>
        <button id="lyricsCloseBtn" class="lyrics-round-btn" type="button" aria-label="Close">✕</button>
      </div>
    </div>
    <div id="lyricsStage" class="lyrics-stage"><div id="lyricsContent" class="lyrics-content"><div class="lyrics-empty-state" data-i18n="loadingLyrics">Loading lyrics...</div></div></div>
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
    <button id="lyricsFullscreenBtn" class="lyrics-fullscreen-btn" type="button" data-i18n-title="lyricsFullscreen" aria-label="Fullscreen Lyrics" aria-pressed="false">
      <svg class="lyr-fs-enter" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
      <svg class="lyr-fs-exit" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>
    </button>
  </div>

  <div id="rhythmGameView" class="game-view">
    <canvas id="gameCanvas" class="game-canvas"></canvas>

    <div id="gameHudLayer" class="game-hud-layer">
      <div id="gameTopHud" class="game-top-hud game-hud-hidden">
        <div class="game-glass-cluster">
          <div class="game-hud-top-row">
            <div id="gameShieldsRow" class="game-shields-row" aria-label="Shields"></div>
            <span id="gameComboBadge" class="game-combo-pill">x1</span>
          </div>
          <div class="game-score-line">
            <span id="gameScorePrefix" class="game-score-kicker">SCORE</span>
            <span id="gameScoreValue" class="game-score-num">0</span>
          </div>
          <div class="game-od-track"><div id="gameOdBar" class="game-od-fill"></div></div>
        </div>
        <div class="game-right-hud">
          <div class="game-hud-btns">
            <button id="gameMuteBtn" class="game-icon-sq" type="button" tabindex="-1" aria-label="Mute SFX">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>
            </button>
            <button id="gamePauseBtn" class="game-icon-sq" type="button" tabindex="-1" aria-label="Pause game">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1.8"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.8"/></svg>
            </button>
          </div>
          <div class="game-track-chip">
            <span class="game-track-dot"></span>
            <span id="gameTrackTitle" class="game-track-name">---</span>
            <div class="game-track-prog"><div id="gameTrackProgFill" class="game-track-prog-fill"></div></div>
          </div>
        </div>
      </div>

      <div id="gameBottomHud" class="game-bottom-hud game-hud-hidden">
        <div class="game-steer-pad" dir="ltr">
          <button id="gameLeftBtn" class="game-steer-btn" type="button" tabindex="-1" aria-label="Move Left">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button id="gameRightBtn" class="game-steer-btn" type="button" tabindex="-1" aria-label="Move Right">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
        <button id="gameJumpBtn" class="game-jump-pad" type="button" tabindex="-1" aria-label="Jump">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
          <span class="game-jump-lbl" data-i18n="jumpLabel">JUMP</span>
        </button>
      </div>
    </div>

    <div id="gameTitleOverlay" class="game-overlay-stage open">
      <div class="game-title-top">
        <div id="gameBestBadge" class="game-best-badge">BEST 0</div>
        <button id="gameTitleExitBtn" class="game-icon-sq" type="button" aria-label="Exit game">✕</button>
      </div>
      <div class="game-title-card">
        <div class="game-emblem-wrap" dir="ltr">
          <svg width="224" height="58" viewBox="0 0 224 58" fill="none" aria-label="NEON PULSE" dir="ltr" style="direction:ltr;overflow:visible;">
            <defs>
              <linearGradient id="npPrismG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#67e8f9"/>
                <stop offset="55%" stop-color="#a855f7"/>
                <stop offset="100%" stop-color="#ec4899"/>
              </linearGradient>
            </defs>
            <polygon points="28,7 45,29 28,51 11,29" fill="url(#npPrismG)" fill-opacity="0.24" stroke="#67e8f9" stroke-width="2"/>
            <polygon points="28,15 38,29 28,43 18,29" fill="#ffffff" fill-opacity="0.16" stroke="rgba(255,255,255,0.6)" stroke-width="1.2"/>
            <text x="56" y="34" text-anchor="start" direction="ltr" fill="#ffffff" font-family="system-ui, sans-serif" font-size="22" font-weight="900" letter-spacing="1.5">NEON PULSE</text>
            <text x="57" y="49" text-anchor="start" direction="ltr" fill="#67e8f9" font-family="system-ui, sans-serif" font-size="9.5" font-weight="800" letter-spacing="2.4">RHYTHM ARCADE</text>
          </svg>
          <div id="gameTitleTrack" class="game-title-track">---</div>
        </div>
        <div class="game-diff-row" role="group" aria-label="Difficulty">
          <button class="game-diff-btn" type="button" data-diff="chill" data-i18n="diffChill">Chill</button>
          <button class="game-diff-btn active" type="button" data-diff="arcade" data-i18n="diffArcade">Arcade</button>
          <button class="game-diff-btn" type="button" data-diff="hyper" data-i18n="diffHyper">Hyper</button>
        </div>
        <button id="gameStartBtn" class="game-primary-cta" type="button" data-start="true" data-i18n="playNowBtn">START ARCADE</button>
      </div>
      <div class="game-control-footer" data-i18n="controlHint">Left / Right Buttons to Steer · Jump Button / Space</div>
    </div>

    <div id="gamePauseModal" class="game-modal-backdrop">
      <div class="game-modal-card">
        <div class="pause-title" data-i18n="gamePaused">Game Paused</div>
        <div class="game-stats-grid">
          <div class="game-stat-tile"><div id="pauseStatScore" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="scorePrefix">SCORE</div></div>
          <div class="game-stat-tile"><div id="pauseStatCombo" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="comboLabel">COMBO</div></div>
          <div class="game-stat-tile"><div id="pauseStatOrbs" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="orbsLabel">ORBS</div></div>
        </div>
        <button id="gameResumeBtn" class="pause-action-btn primary" type="button" data-i18n="resumeGame">▶ Resume Game</button>
        <button id="gameRestartBtn" class="pause-action-btn" type="button" data-i18n="restartGame">🔄 Restart</button>
        <button id="gameExitBtn" class="pause-action-btn" type="button" data-i18n="exitGame">✕ Exit</button>
      </div>
    </div>

    <div id="gameOverModal" class="game-modal-backdrop">
      <div class="game-modal-card">
        <div class="pause-title" data-i18n="gameOverTitle">SHIELD SHATTERED</div>
        <div class="game-stats-grid">
          <div class="game-stat-tile"><div id="overStatScore" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="scorePrefix">SCORE</div></div>
          <div class="game-stat-tile"><div id="overStatBest" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="bestScore">BEST</div></div>
          <div class="game-stat-tile"><div id="overStatCombo" class="game-stat-val">0</div><div class="game-stat-lbl" data-i18n="comboLabel">MAX COMBO</div></div>
        </div>
        <button id="gameRetryBtn" class="pause-action-btn primary" type="button" data-start="true" data-i18n="tryAgain">↻ Try Again</button>
        <button id="gameModeTitleBtn" class="pause-action-btn" type="button" data-i18n="backToTitle">Difficulty &amp; Title</button>
        <button id="gameOverExitBtn" class="pause-action-btn" type="button" data-i18n="exitGame">✕ Exit</button>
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
      <div id="actionSaveToMusic" class="sheet-menu-item" role="button" tabindex="0"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span><span data-i18n="saveToMusic">Save to Music</span></div>
      <div id="actionRemoveFromPlaylist" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="removeFromPlaylist">Remove from Playlist</span></div>
      <div id="actionRemoveFromQueue" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="removeFromQueue">Remove from Queue</span></div>
      <div id="actionDeleteGlobal" class="sheet-menu-item danger" style="display:none;"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></span><span data-i18n="deleteSongGlobal">Delete Song</span></div>
    </div>
  </div>

  <div id="plSettingsSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row"><div class="sheet-title" data-i18n="playlistSettings">Playlist Settings</div><button id="plSettingsCloseBtn" class="sheet-close-btn" type="button">✕</button></div>
      <div id="plMenuShare" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></span><span data-i18n="sharePlaylist">Share & Visibility</span></div>
      <div id="plMenuToggleVis" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></span><span id="plMenuToggleVisLabel" data-i18n="makePublic">Make Public</span></div>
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
        <button class="settings-tab-btn active" type="button" data-pane="paneThemes"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/><circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="0.5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg><span data-i18n="tabTheme">Theme</span></button>
        <button class="settings-tab-btn" type="button" data-pane="panePlayer"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg><span data-i18n="tabPlayer">Player</span></button>
        <button class="settings-tab-btn" type="button" data-pane="paneOptions"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg><span data-i18n="tabOptions">Options</span></button>
        <button class="settings-tab-btn" type="button" data-pane="paneLanguage"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span data-i18n="tabLang">Language</span></button>
      </div>
      <div id="paneThemes" class="settings-pane active">
        <div class="settings-row-card" data-theme="violet"><span class="settings-row-lead"><span class="theme-swatch swatch-violet" aria-hidden="true"></span><span data-i18n="themeViolet">Neon Violet</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="midnight"><span class="settings-row-lead"><span class="theme-swatch swatch-midnight" aria-hidden="true"></span><span data-i18n="themeMidnight">Midnight Dark</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="neon"><span class="settings-row-lead"><span class="theme-swatch swatch-neon" aria-hidden="true"></span><span data-i18n="themeNeon">Cyberpunk Neon</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="rose"><span class="settings-row-lead"><span class="theme-swatch swatch-rose" aria-hidden="true"></span><span data-i18n="themeRose">Rose Gold</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-theme="sunset"><span class="settings-row-lead"><span class="theme-swatch swatch-sunset" aria-hidden="true"></span><span data-i18n="themeSunset">Sunset Glow</span></span><span class="row-mark"></span></div>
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
            <div class="preview-mode-sub" data-i18n="modeCoverSub">Liquid glass artwork stage</div>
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
        <div class="settings-row-card" id="optOfflineCache" role="button" tabindex="0"><span data-i18n="optOfflineCache">Smart Audio Cache</span><span id="offlineCacheStatus"></span></div>
        <div class="settings-row-card" id="optDailyMixNotify" role="button" tabindex="0"><span data-i18n="dailyMixNotify">Daily Mix Notifications</span><span id="dailyMixNotifyStatus"></span></div>
        <div class="settings-row-card" id="optCacheLimit" role="button" tabindex="0">
          <span data-i18n="optCacheLimit">Max Cache Limit</span>
          <button id="cacheLimitTriggerBtn" class="cache-limit-trigger-btn" type="button">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>
            <span id="cacheLimitStatus">250 MB</span>
          </button>
        </div>
        <div class="settings-row-card" id="optClearAudioCache" role="button" tabindex="0"><span data-i18n="optClearCache">Cached Audio Storage</span><span id="audioCacheStats" class="settings-status-val">0 MB</span></div>
        <div class="settings-row-card lyrics-trans-card" id="optLyricsTranslateCard">
          <div class="lyrics-trans-head" id="optLyricsTranslate" role="button" tabindex="0">
            <span data-i18n="optLyricsTranslate">Lyrics Subtitle Translation</span>
            <span id="lyricsTranslateStatus"></span>
          </div>
          <div id="lyricsTranslatePanel" class="lyrics-trans-panel">
            <div class="lyrics-trans-field">
              <span data-i18n="lyrSkipLabel">Do not translate</span>
              <button id="lyricsSkipLangBtn" class="lyrics-trans-select-btn" type="button">
                <span id="lyricsSkipLangLabel">Persian</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
            <div class="lyrics-trans-field">
              <span data-i18n="lyrTargetLabel">Translate to</span>
              <button id="lyricsTargetLangBtn" class="lyrics-trans-select-btn" type="button">
                <span id="lyricsTargetLangLabel">Persian</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="settings-row-card lyrics-style-card" id="optLyricsStyleCard">
          <div class="lyrics-style-head">
            <span data-i18n="optLyricsStyle">Lyrics View Style</span>
            <span id="lyricsStyleStatus" class="settings-status-val"></span>
          </div>
          <div class="lyrics-style-grid">
            <button type="button" class="lyrics-style-option" data-lyrics-style="glass" aria-pressed="true">
              <div class="lyrics-style-preview is-glass" aria-hidden="true">
                <span class="lsp-dim">De nos corps dans le sombre</span>
                <div class="lsp-active-glass">
                  <span class="lsp-main" dir="ltr">Et la nuit je pleure</span>
                  <span class="lsp-sub" dir="rtl">شب که می‌شه، گریه می‌کنم</span>
                </div>
                <span class="lsp-dim">Je ne pense à toi que</span>
              </div>
              <div class="lyrics-style-meta">
                <div style="min-width:0;">
                  <div class="lyrics-style-title" data-i18n="lyricsStyleGlass">New (Glass)</div>
                  <div class="lyrics-style-sub" data-i18n="lyricsStyleGlassSub">Soft frosted card</div>
                </div>
                <span class="row-mark"></span>
              </div>
            </button>
            <button type="button" class="lyrics-style-option" data-lyrics-style="classic" aria-pressed="false">
              <div class="lyrics-style-preview is-classic" aria-hidden="true">
                <span class="lsp-dim">De nos corps dans le sombre</span>
                <div class="lsp-active-classic">
                  <span class="lsp-main" dir="ltr">Et la nuit je pleure</span>
                  <span class="lsp-sub" dir="rtl">شب که می‌شه، گریه می‌کنم</span>
                </div>
                <span class="lsp-dim">Je ne pense à toi que</span>
              </div>
              <div class="lyrics-style-meta">
                <div style="min-width:0;">
                  <div class="lyrics-style-title" data-i18n="lyricsStyleClassic">Old (Classic)</div>
                  <div class="lyrics-style-sub" data-i18n="lyricsStyleClassicSub">Clean &amp; lightweight</div>
                </div>
                <span class="row-mark"></span>
              </div>
            </button>
          </div>
        </div>
      </div>
      <div id="paneLanguage" class="settings-pane">
        <div class="settings-row-card" data-lang="fa"><span class="settings-row-lead"><span class="lang-badge" aria-hidden="true">FA</span><span>فارسی (Persian)</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="en"><span class="settings-row-lead"><span class="lang-badge" aria-hidden="true">EN</span><span>English</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="ru"><span class="settings-row-lead"><span class="lang-badge" aria-hidden="true">RU</span><span>Русский (Russian)</span></span><span class="row-mark"></span></div>
        <div class="settings-row-card" data-lang="ar"><span class="settings-row-lead"><span class="lang-badge" aria-hidden="true">AR</span><span>العربية (Arabic)</span></span><span class="row-mark"></span></div>
      </div>
    </div>
  </div>

  <div id="cacheLimitSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div class="sheet-title" data-i18n="optCacheLimit">Max Cache Limit</div>
        <button id="cacheLimitCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div class="cache-limit-card">
        <div class="cache-limit-card-top">
          <div class="cache-limit-desc" data-i18n="cacheLimitSheetDesc">Choose how much device storage Smart Cache can use</div>
          <div id="cacheLimitLiveBadge" class="cache-limit-corner-badge"><bdi dir="ltr">250 MB</bdi></div>
        </div>
        <div class="cache-limit-slider-wrap" dir="ltr">
          <input id="cacheLimitSlider" class="cache-limit-range" type="range" min="0" max="20" step="1" value="0" dir="ltr" aria-label="Max Cache Limit" />
          <div class="cache-limit-scale" dir="ltr">
            <span>250 MB</span>
            <span data-i18n="unlimited">Unlimited</span>
          </div>
        </div>
      </div>
      <div class="cache-limit-actions">
        <button id="cacheLimitCancelBtn" class="confirm-btn-cancel" type="button" data-i18n="cancel">Cancel</button>
        <button id="cacheLimitSaveBtn" class="cache-limit-save-btn" type="button" data-i18n="save">Save</button>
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

  <div id="queueSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div class="sheet-title" data-i18n="queueTitle">Current Queue</div>
        <button id="queueCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div class="queue-sheet-toolbar">
        <input type="text" id="queueSearchInput" class="queue-search-input" data-i18n-ph="queueSearchPlaceholder" placeholder="Search in queue...">
        <button id="queueShuffleBtn" class="queue-action-sm" type="button" data-i18n-title="shuffle" aria-label="Shuffle queue">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
        </button>
        <button id="clearQueueBtn" class="queue-action-sm" type="button" data-i18n="clearQueue" style="color: var(--accent);">Clear</button>
      </div>
      <div class="queue-scroll-stage">
        <div id="queueScrollWrap" class="queue-scroll-area">
          <div id="queueList"></div>
        </div>
        <div id="queueScrubHost" class="fast-scrubber contained" aria-hidden="true"><div class="fast-scrubber-track"><div class="fast-scrubber-thumb"></div></div></div>
      </div>
    </div>
  </div>

  <div id="shareSongSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div id="shareSongSheetTitle" class="sheet-title" data-i18n="shareSongTitle">Share Track</div>
        <button id="shareCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div class="share-link-box">
        <span id="shareSongLinkPreview" class="share-link-text"></span>
      </div>
      <div id="shareCopyLinkBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span><span data-i18n="copyLink">Copy Link</span></div>
      <div id="shareForwardBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></span><span data-i18n="forwardTelegram">Send to...</span></div>
    </div>
  </div>

  <div id="lyricsLangPickerSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div id="lyricsLangPickerTitle" class="sheet-title">Language</div>
        <button id="lyricsLangPickerCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div id="lyricsLangPickerList" class="lyrics-lang-list"></div>
    </div>
  </div>

  <div id="sharePlaylistSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle-zone"><div class="sheet-handle"></div></div>
      <div class="sheet-header-row">
        <div id="sharePlaylistSheetTitle" class="sheet-title" data-i18n="sharePlaylist">Share Playlist</div>
        <button id="sharePlCloseBtn" class="sheet-close-btn" type="button">✕</button>
      </div>
      <div id="spToggleVisBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></span><span id="spToggleVisLabel">Make Public</span></div>
      <div id="spShareLinkBox" class="share-link-box" style="display:none;">
        <span id="spShareLinkText" class="share-link-text"></span>
      </div>
      <div id="spCopyLinkBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span><span data-i18n="copyLink">Copy Link</span></div>
      <div id="spShareTgBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></span><span data-i18n="forwardTelegram">Share to Telegram</span></div>
      <div id="spRegenLinkBtn" class="sheet-menu-item"><span class="sheet-menu-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><polyline points="21 3 21 8 16 8"/></svg></span><span data-i18n="regenerateLink">Regenerate Share Link</span></div>
    </div>
  </div>

  <div id="channelGate" class="channel-gate" aria-hidden="true">
    <div class="channel-gate-brand">
      <div class="tg-guard-logo">G</div>
      <h2 class="channel-gate-brand-title">Grove Music</h2>
    </div>
    <div id="channelGateReasonBanner" class="channel-gate-reason-banner" role="status" aria-live="polite">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <span id="channelGateReasonText"></span>
    </div>
    <a id="channelGateCard" class="channel-gate-card" href="https://t.me/Grove_street_music" target="_blank" rel="noopener">
      <div class="channel-gate-ch-row">
        <div class="channel-gate-emblem" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
        </div>
        <div class="channel-gate-ch-meta">
          <div class="channel-gate-ch-name" data-i18n="channelGateName">Grove Music Official</div>
          <div class="channel-gate-handle">@Grove_street_music</div>
        </div>
        <span class="channel-gate-chevron" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </span>
      </div>
      <div class="channel-gate-divider"></div>
      <div id="channelGateTitle" class="channel-gate-title" data-i18n="joinChannelMsg">برای دسترسی به کتابخانه موزیک و پخش آنلاین، ابتدا در کانال رسمی عضو شوید.</div>
    </a>
    <div id="channelGateAlert" class="channel-gate-alert" role="alert" aria-live="polite">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <span id="channelGateAlertText" data-i18n="notMemberYet">عضویت شما در کانال @Grove_street_music هنوز تأیید نشده است.</span>
    </div>
    <div class="channel-gate-actions">
      <a id="channelJoinBtn" class="channel-gate-btn" href="https://t.me/Grove_street_music" target="_blank" rel="noopener">
        <span class="channel-btn-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4 20-7z"/></svg>
        </span>
        <span class="channel-btn-label" data-i18n="joinChannelBtn">عضویت در کانال تلگرام</span>
        <span class="channel-btn-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </span>
      </a>
      <button id="channelCheckBtn" class="channel-gate-check-btn" type="button">
        <span class="channel-btn-icon check-icon-idle" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </span>
        <span class="channel-btn-icon check-icon-spin" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        </span>
        <span class="channel-btn-label" data-i18n="checkJoinBtn">تأیید عضویت و ورود</span>
      </button>
      <button id="channelGateBackBtn" class="channel-gate-back-btn" type="button" data-i18n="continuePreview">ادامه حالت پیش‌نمایش</button>
    </div>
  </div>

  <div id="guideModal" class="guide-modal-backdrop" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="guide-glass-card">
      <div class="guide-card-inner">
        <div class="guide-top-meta">
          <span id="guideStepPill" class="guide-step-pill">1 / 4</span>
          <div id="guideDots" class="guide-dots" aria-hidden="true">
            <span class="guide-dot active"></span>
            <span class="guide-dot"></span>
            <span class="guide-dot"></span>
            <span class="guide-dot"></span>
          </div>
        </div>
        <div id="guideSlideBody" class="guide-slide-body"></div>
        <div class="guide-footer">
          <button id="guideSkipBtn" class="guide-btn guide-btn-skip" type="button" data-i18n="guideSkip">رد کردن</button>
          <button id="guideNextBtn" class="guide-btn guide-btn-next" type="button" data-i18n="guideNext">بعدی</button>
        </div>
      </div>
    </div>
  </div>

  <div id="fastScrubBubble" class="fast-scrub-bubble" dir="ltr" aria-hidden="true"></div>
  <div id="toastContainer" class="toast-container"></div>
  <audio id="audioEngine" preload="metadata" playsinline webkit-playsinline crossorigin="anonymous"></audio>
  <script>
    (function () {
      var attempt = 0;
      var maxAttempts = 6;
      var base = '/app/app.js?v=20261115v26';
      var retryDelays = [450, 900, 1600, 2800, 4500];
      function showRetryButton() {
        var box = document.getElementById('groveBootError');
        if (!box) {
          box = document.createElement('div');
          box.id = 'groveBootError';
          box.style.cssText = 'position:fixed;z-index:99999;left:14px;right:14px;top:14px;padding:14px;border-radius:14px;background:#991b1b;color:#fff;font:600 13px/1.6 system-ui;text-align:center';
          document.body.appendChild(box);
        }
        box.textContent = 'اتصال اولیه برقرار نشد. برای تلاش دوباره لمس کنید.';
        box.onclick = function () {
          attempt = 0;
          box.remove();
          var retrySdk = window.__groveLoadTelegramSdk ? window.__groveLoadTelegramSdk() : Promise.resolve(Boolean(window.Telegram && window.Telegram.WebApp));
          Promise.resolve(retrySdk).then(function (ready) {
            if (ready && window.Telegram && window.Telegram.WebApp) loadBundle();
            else showRetryButton();
          }).catch(showRetryButton);
        };
      }
      function scheduleRetry() {
        if (window.__groveBootDone) return;
        if (attempt >= maxAttempts) { showRetryButton(); return; }
        var wait = retryDelays[Math.min(attempt, retryDelays.length - 1)];
        attempt += 1;
        setTimeout(loadBundle, wait);
      }
      var bundleLoading = false;
      function loadBundle() {
        if (window.__groveBootDone || bundleLoading) return;
        bundleLoading = true;
        var script = document.createElement('script');
        var finished = false;
        var timeoutId = setTimeout(function () {
          if (finished || window.__groveBootDone) return;
          finished = true;
          bundleLoading = false;
          script.remove();
          scheduleRetry();
        }, 12000);
        script.src = base + '&retry=' + attempt;
        script.async = true;
        script.onerror = function () {
          if (finished) return;
          finished = true;
          clearTimeout(timeoutId);
          bundleLoading = false;
          script.remove();
          scheduleRetry();
        };
        script.onload = function () {
          if (finished) return;
          clearTimeout(timeoutId);
          // A load event can fire even when a WebView aborted script execution.
          setTimeout(function () {
            if (window.__groveBootDone) { finished = true; bundleLoading = false; return; }
            if (finished) return;
            finished = true;
            bundleLoading = false;
            script.remove();
            scheduleRetry();
          }, 1800);
        };
        document.body.appendChild(script);
      }
      // Load Telegram's SDK and our app bundle in parallel with a short SDK
      // grace period. Some official Telegram WebViews delay or fail the SDK
      // request; waiting forever left the Mini App on an empty screen. Bot
      // launch URLs carry a signed uid/sig fallback, which the API validates.
      var sdkPromise = window.__groveTelegramSdkPromise;
      var sdkReadyPromise = (sdkPromise && typeof sdkPromise.then === 'function')
        ? sdkPromise
        : (window.__groveLoadTelegramSdk
          ? window.__groveLoadTelegramSdk()
          : Promise.resolve(Boolean(window.Telegram && window.Telegram.WebApp)));
      var sdkFallbackTimer = setTimeout(function () {
        if (!window.__groveBootDone) loadBundle();
      }, 3200);
      Promise.resolve(sdkReadyPromise).then(function (ready) {
        if (sdkFallbackTimer) clearTimeout(sdkFallbackTimer);
        if (ready && window.Telegram && window.Telegram.WebApp) loadBundle();
        else if (!window.__groveBootDone) loadBundle();
      }).catch(function () {
        if (sdkFallbackTimer) clearTimeout(sdkFallbackTimer);
        if (!window.__groveBootDone) loadBundle();
      });
    })();
  </script>
</body>
</html>`;
}

export function createArcadeEngineRules() {
  var DIFFICULTIES = {
    chill: { baseSpeed: 0.46, maxSpeedBonus: 0.42, minBeatMs: 560, endBeatMs: 360, hazardChance: 0.30, sweeperAtProgress: 0.28, doubleSpikeAtProgress: 0.58 },
    arcade: { baseSpeed: 0.56, maxSpeedBonus: 0.54, minBeatMs: 460, endBeatMs: 280, hazardChance: 0.42, sweeperAtProgress: 0.20, doubleSpikeAtProgress: 0.46 },
    hyper: { baseSpeed: 0.66, maxSpeedBonus: 0.64, minBeatMs: 380, endBeatMs: 225, hazardChance: 0.52, sweeperAtProgress: 0.14, doubleSpikeAtProgress: 0.35 }
  };
  function getDiffConfig(diffKey) {
    return DIFFICULTIES[diffKey] || DIFFICULTIES.arcade;
  }
  function computeSongProgress(elapsedSec, songDurationSec) {
    var dur = (typeof songDurationSec === 'number' && isFinite(songDurationSec) && songDurationSec >= 20) ? songDurationSec : 180;
    return Math.max(0, Math.min(1, Math.max(0, elapsedSec || 0) / dur));
  }
  function computeEffectiveBeatMs(diffKey, elapsedSec, songDurationSec) {
    var cfg = getDiffConfig(diffKey);
    var progress = computeSongProgress(elapsedSec, songDurationSec);
    var endMs = typeof cfg.endBeatMs === 'number' ? cfg.endBeatMs : cfg.minBeatMs;
    return Math.round(cfg.minBeatMs + (endMs - cfg.minBeatMs) * Math.pow(progress, 0.85));
  }
  function computeScrollSpeed(diffKey, elapsedSec, bass, overdrive, songDurationSec) {
    var cfg = getDiffConfig(diffKey);
    var progress = computeSongProgress(elapsedSec, songDurationSec);
    var curve = Math.pow(progress, 0.9);
    var ramp = cfg.maxSpeedBonus * curve;
    var bassSurge = Math.max(0, Math.min(1, bass || 0)) * 0.06;
    return cfg.baseSpeed + ramp + bassSurge + (overdrive ? 0.09 : 0);
  }
  function projectHighwayPoint(laneFloat, z, w, h) {
    var horizonY = h * 0.24;
    var playerY = h * 0.77;
    var d = Math.max(0.01, Math.min(1.38, 1 - z));
    var p = Math.pow(d, 1.85);
    var y = horizonY + (playerY - horizonY) * p;
    var topW = Math.min(w * 0.14, 62);
    var botW = Math.min(w * 0.90, 410);
    var widthAtP = topW + (botW - topW) * p;
    var laneW = widthAtP / 3;
    var x = w * 0.5 + (laneFloat - 1) * laneW;
    var scale = 0.14 + p * 0.94;
    return { x: x, y: y, width: widthAtP, laneW: laneW, scale: scale, p: p };
  }
  function computeMultiplier(combo, overdriveTimer) {
    if ((overdriveTimer || 0) > 0) return 4;
    if ((combo || 0) >= 18) return 3;
    if ((combo || 0) >= 8) return 2;
    return 1;
  }
  function stepJumpPhysics(jumpState, dt) {
    var h = jumpState.height || 0;
    var vy = jumpState.vy || 0;
    var sx = jumpState.scaleX || 1;
    var sy = jumpState.scaleY || 1;
    var landed = false;
    if (h > 0 || vy > 0) {
      h += vy * dt;
      vy -= 6.4 * dt;
      if (h <= 0) {
        h = 0;
        vy = 0;
        sx = 1.2;
        sy = 0.82;
        landed = true;
      }
    }
    sx += (1 - sx) * Math.min(1, dt * 14);
    sy += (1 - sy) * Math.min(1, dt * 14);
    return { height: h, vy: vy, scaleX: sx, scaleY: sy, landed: landed };
  }
  function checkEntityInteraction(entity, shipLane, shipJumpHeight, overdrive) {
    if (!entity || entity.z > 0.065 || entity.z < -0.065) return null;
    if (entity.type === 'orb') {
      var reach = overdrive ? 1.05 : 0.62;
      if (Math.abs(entity.lane - shipLane) <= reach && shipJumpHeight < 0.82) return 'collect';
      return null;
    }
    if (entity.type === 'spike') {
      if (Math.abs(entity.lane - shipLane) <= 0.45) {
        return shipJumpHeight >= 0.31 ? 'close_call' : 'hit';
      }
      return null;
    }
    if (entity.type === 'sweeper') {
      return shipJumpHeight >= 0.34 ? 'close_call' : 'hit';
    }
    return null;
  }
  function generateWaveSpawn(diffKey, elapsedSec, heavy, prevLane, canSweeper, rng, songDurationSec) {
    var r = typeof rng === 'function' ? rng : Math.random;
    var cfg = getDiffConfig(diffKey);
    var progress = computeSongProgress(elapsedSec, songDurationSec);
    var lanes = [0, 1, 2];
    var pickLane = Math.floor(r() * 3);
    if (pickLane === prevLane && r() < 0.65) pickLane = (pickLane + 1 + Math.floor(r() * 2)) % 3;
    if ((elapsedSec || 0) < 4.5 || progress < 0.045) {
      return { nextLane: pickLane, items: [{ type: 'orb', lane: pickLane, z: 1.0 }] };
    }
    var sweeperGate = typeof cfg.sweeperAtProgress === 'number' ? cfg.sweeperAtProgress : 0.22;
    if (canSweeper && progress >= sweeperGate && (elapsedSec || 0) >= 8.0 && heavy && r() < (0.38 + progress * 0.25)) {
      return { nextLane: pickLane, sweeperSpawned: true, items: [{ type: 'sweeper', lane: 1, z: 1.0 }] };
    }
    var scaledHazard = cfg.hazardChance * (0.28 + 0.85 * Math.pow(progress, 0.85));
    if (r() < scaledHazard) {
      var openLanes = lanes.filter(function (l) { return l !== pickLane; });
      var items = [{ type: 'spike', lane: pickLane, z: 1.0 }];
      var orbLane = openLanes[Math.floor(r() * openLanes.length)];
      var doubleGate = typeof cfg.doubleSpikeAtProgress === 'number' ? cfg.doubleSpikeAtProgress : 0.46;
      if (progress >= doubleGate && (elapsedSec || 0) >= 14.0 && heavy && r() < (0.32 + progress * 0.3)) {
        var secondSpike = openLanes.find(function (l) { return l !== orbLane; });
        if (secondSpike !== undefined) items.push({ type: 'spike', lane: secondSpike, z: 1.0 });
      }
      items.push({ type: 'orb', lane: orbLane, z: 1.0 });
      return { nextLane: orbLane, items: items };
    }
    var out = [{ type: 'orb', lane: pickLane, z: 1.0 }];
    if (heavy && progress >= 0.08 && r() < 0.5) {
      var stepDir = pickLane === 0 ? 1 : (pickLane === 2 ? -1 : (r() < 0.5 ? -1 : 1));
      out.push({ type: 'orb', lane: pickLane + stepDir, z: 1.12 });
      out.push({ type: 'orb', lane: pickLane, z: 1.24 });
    }
    return { nextLane: pickLane, items: out };
  }
  return {
    DIFFICULTIES: DIFFICULTIES,
    getDiffConfig: getDiffConfig,
    computeSongProgress: computeSongProgress,
    computeEffectiveBeatMs: computeEffectiveBeatMs,
    computeScrollSpeed: computeScrollSpeed,
    projectHighwayPoint: projectHighwayPoint,
    computeMultiplier: computeMultiplier,
    stepJumpPhysics: stepJumpPhysics,
    checkEntityInteraction: checkEntityInteraction,
    generateWaveSpawn: generateWaveSpawn
  };
}

export function createAudioCacheRules() {
  var DEFAULT_MAX_BYTES = 250 * 1024 * 1024;
  var DEFAULT_MAX_TRACKS = 40;
  var MIN_VALID_BYTES = 4096;
  var MAX_SINGLE_TRACK_BYTES = 45 * 1024 * 1024;
  var CACHE_LIMIT_STEPS_MB = [
    250, 300, 350, 400, 450, 500, 600, 700, 800, 900,
    1024, 1280, 1536, 2048, 2560, 3072, 4096, 5120, 7680, 10240,
    Infinity
  ];

  function normalizeCacheLimitMb(raw) {
    if (raw === Infinity || raw === 'Infinity' || raw === 'unlimited') return Infinity;
    if (typeof raw === 'string') {
      var trimmed = raw.trim().toLowerCase();
      if (!trimmed) return 250;
      if (trimmed === 'unlimited' || trimmed === 'infinity') return Infinity;
      var parsed = Number(trimmed);
      if (!isFinite(parsed) || parsed < 250) return 250;
      return Math.round(parsed);
    }
    var n = Number(raw);
    if (!isFinite(n) || n < 250) return 250;
    return Math.round(n);
  }

  function parseCacheLimitStorage(raw) {
    return normalizeCacheLimitMb(raw);
  }

  function serializeCacheLimitStorage(limitMb) {
    var norm = normalizeCacheLimitMb(limitMb);
    return norm === Infinity ? 'unlimited' : String(norm);
  }

  function sliderIndexToLimitMb(idx) {
    var n = Math.round(Number(idx) || 0);
    if (n <= 0) return CACHE_LIMIT_STEPS_MB[0];
    if (n >= CACHE_LIMIT_STEPS_MB.length - 1) return Infinity;
    return CACHE_LIMIT_STEPS_MB[n];
  }

  function limitMbToSliderIndex(limitMb) {
    var norm = normalizeCacheLimitMb(limitMb);
    if (norm === Infinity) return CACHE_LIMIT_STEPS_MB.length - 1;
    var bestIdx = 0;
    var bestDiff = Infinity;
    for (var i = 0; i < CACHE_LIMIT_STEPS_MB.length - 1; i++) {
      var diff = Math.abs(CACHE_LIMIT_STEPS_MB[i] - norm);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function formatCacheLimitLabel(limitMb, unlimitedLabel) {
    var norm = normalizeCacheLimitMb(limitMb);
    if (norm === Infinity) return unlimitedLabel || 'Unlimited';
    if (norm >= 1024) {
      var gb = norm / 1024;
      var cleanGb = Math.round(gb * 100) / 100;
      return cleanGb + ' GB';
    }
    return Math.round(norm) + ' MB';
  }

  function limitMbToBytes(limitMb) {
    var norm = normalizeCacheLimitMb(limitMb);
    return norm === Infinity ? Infinity : norm * 1024 * 1024;
  }

  function getAudioCacheKey(song) {
    if (!song || typeof song !== 'object') return '';
    var fid = String(song.file_id || '').trim();
    if (fid) return 'fid:' + fid;
    var stream = String(song.stream_url || '').trim();
    if (stream) return 'url:' + stream;
    var id = song.id != null ? String(song.id).trim() : '';
    return id ? ('id:' + id) : '';
  }

  function isCacheableContentType(contentType) {
    var ct = String(contentType || '').toLowerCase().trim();
    if (!ct) return true;
    if (ct.indexOf('audio/') === 0) return true;
    if (ct.indexOf('application/octet-stream') !== -1) return true;
    if (ct.indexOf('application/ogg') !== -1) return true;
    return false;
  }

  function planCacheEvictions(entries, incomingBytes, opts) {
    opts = opts || {};
    var maxBytes = typeof opts.maxBytes === 'number' && opts.maxBytes > 0 ? opts.maxBytes : DEFAULT_MAX_BYTES;
    var maxTracks = typeof opts.maxTracks === 'number' && opts.maxTracks > 0 ? opts.maxTracks : DEFAULT_MAX_TRACKS;
    var bytes = Number(incomingBytes) || 0;
    if (bytes < MIN_VALID_BYTES || bytes > MAX_SINGLE_TRACK_BYTES || bytes > maxBytes) {
      return { store: false, evictKeys: [] };
    }
    var list = Array.isArray(entries) ? entries.slice() : [];
    var incomingKey = String(opts.incomingKey || '');
    var kept = list.filter(function (item) { return item && item.key && item.key !== incomingKey; });
    var totalBytes = kept.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);
    kept.sort(function (a, b) {
      return (Number(a.lastAccessedAt) || 0) - (Number(b.lastAccessedAt) || 0);
    });
    var evictKeys = [];
    while (kept.length > 0 && (totalBytes + bytes > maxBytes || kept.length + 1 > maxTracks)) {
      var victim = kept.shift();
      evictKeys.push(victim.key);
      totalBytes -= (Number(victim.size) || 0);
    }
    return { store: totalBytes + bytes <= maxBytes, evictKeys: evictKeys };
  }

  function formatCacheBytes(bytes) {
    var b = Math.max(0, Number(bytes) || 0);
    if (b === 0) return '0 MB';
    var mb = b / (1024 * 1024);
    if (mb < 0.1) return '< 0.1 MB';
    return (mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10) + ' MB';
  }

  return {
    DEFAULT_MAX_BYTES: DEFAULT_MAX_BYTES,
    DEFAULT_MAX_TRACKS: DEFAULT_MAX_TRACKS,
    MIN_VALID_BYTES: MIN_VALID_BYTES,
    MAX_SINGLE_TRACK_BYTES: MAX_SINGLE_TRACK_BYTES,
    CACHE_LIMIT_STEPS_MB: CACHE_LIMIT_STEPS_MB,
    normalizeCacheLimitMb: normalizeCacheLimitMb,
    parseCacheLimitStorage: parseCacheLimitStorage,
    serializeCacheLimitStorage: serializeCacheLimitStorage,
    sliderIndexToLimitMb: sliderIndexToLimitMb,
    limitMbToSliderIndex: limitMbToSliderIndex,
    formatCacheLimitLabel: formatCacheLimitLabel,
    limitMbToBytes: limitMbToBytes,
    getAudioCacheKey: getAudioCacheKey,
    isCacheableContentType: isCacheableContentType,
    planCacheEvictions: planCacheEvictions,
    formatCacheBytes: formatCacheBytes
  };
}

export function createPlayerGestureRules() {
  var MIN_DRAG_THRESHOLD_PX = 8;
  var SHEET_DRAG_THRESHOLD_PX = 7;
  function shouldStartDrag(dx, dy, threshold) {
    var th = typeof threshold === 'number' && threshold > 0 ? threshold : MIN_DRAG_THRESHOLD_PX;
    return Math.abs(dy) >= th && Math.abs(dy) >= Math.abs(dx) * 0.85;
  }
  function shouldStartSheetDrag(dx, dy, threshold) {
    var th = typeof threshold === 'number' && threshold > 0 ? threshold : SHEET_DRAG_THRESHOLD_PX;
    return dy >= th && Math.abs(dy) >= Math.abs(dx) * 1.05;
  }
  function shouldOpenFromDrag(dy, velPxPerMs, viewportHeight) {
    var vh = viewportHeight || 800;
    return (-dy > Math.max(68, vh * 0.20) && velPxPerMs <= 0.15) || velPxPerMs < -0.35;
  }
  function shouldCloseFromDrag(dy, velPxPerMs, viewportHeight) {
    var vh = viewportHeight || 800;
    return (dy > Math.max(76, vh * 0.22) && velPxPerMs >= -0.15) || (velPxPerMs > 0.35 && dy > 20);
  }
  function isInteractiveDragTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest('button, a, input, select, textarea, .wavy-seeker, .player-quick-actions, .mini-btn, .player-close-btn, .player-share-btn, .sheet-close-btn, [data-no-sheet-drag]'));
  }
  function createDragSessionTracker() {
    var state = {
      active: false,
      moved: false,
      pointerId: null,
      suppressClickUntil: 0
    };
    return {
      begin: function (pointerId) {
        state.active = true;
        state.moved = false;
        state.pointerId = pointerId != null ? pointerId : null;
      },
      markMoved: function () {
        state.moved = true;
      },
      finish: function (nowMs, suppressMs) {
        var wasMoved = state.moved;
        state.active = false;
        state.moved = false;
        state.pointerId = null;
        if (wasMoved && suppressMs > 0) {
          state.suppressClickUntil = (nowMs || 0) + suppressMs;
        }
        return wasMoved;
      },
      shouldSuppressClick: function (nowMs) {
        return state.suppressClickUntil > 0 && (nowMs || 0) < state.suppressClickUntil;
      },
      clearSuppress: function () {
        state.suppressClickUntil = 0;
      },
      isActive: function (pointerId) {
        if (!state.active) return false;
        if (state.pointerId != null && pointerId != null && pointerId !== state.pointerId) return false;
        return true;
      },
      getState: function () {
        return { active: state.active, moved: state.moved, pointerId: state.pointerId, suppressClickUntil: state.suppressClickUntil };
      }
    };
  }
  return {
    MIN_DRAG_THRESHOLD_PX: MIN_DRAG_THRESHOLD_PX,
    SHEET_DRAG_THRESHOLD_PX: SHEET_DRAG_THRESHOLD_PX,
    shouldStartDrag: shouldStartDrag,
    shouldStartSheetDrag: shouldStartSheetDrag,
    shouldOpenFromDrag: shouldOpenFromDrag,
    shouldCloseFromDrag: shouldCloseFromDrag,
    isInteractiveDragTarget: isInteractiveDragTarget,
    createDragSessionTracker: createDragSessionTracker
  };
}

export function createOrbBeatRules() {
  function createState() {
    return {
      synthTime: 0,
      prevBins: new Float32Array(16),
      smoothEnergy: 0,
      envFloor: 0.08,
      envPeak: 0.35,
      fluxPulse: 0,
      orbPulse: 0
    };
  }

  function resetState(st) {
    if (!st) return;
    st.smoothEnergy = 0;
    st.envFloor = 0.08;
    st.envPeak = 0.35;
    st.fluxPulse = 0;
    st.orbPulse = 0;
    if (st.prevBins) st.prevBins.fill(0);
  }

  function step(st, opts) {
    if (!st) st = createState();
    var o = opts || {};
    var dt = Math.min(0.05, Math.max(0.001, Number(o.dtSec) || 0.016));
    var isPlaying = Boolean(o.isPlaying);
    var bins = o.bins || null;
    var songTimeSec = typeof o.songTimeSec === 'number' && Number.isFinite(o.songTimeSec) && o.songTimeSec >= 0 ? o.songTimeSec : -1;

    st.synthTime += dt;

    if (!isPlaying) {
      st.smoothEnergy += (0 - st.smoothEnergy) * (1 - Math.exp(-dt * 6.0));
      st.envFloor += (0.08 - st.envFloor) * (1 - Math.exp(-dt * 2.5));
      st.envPeak += (0.35 - st.envPeak) * (1 - Math.exp(-dt * 2.5));
      st.fluxPulse += (0 - st.fluxPulse) * (1 - Math.exp(-dt * 8.0));
      st.orbPulse += (0 - st.orbPulse) * (1 - Math.exp(-dt * 5.8));
      if (st.orbPulse < 0.003) st.orbPulse = 0;
      return {
        pulse: st.orbPulse,
        hasRealAudio: false,
        glowOpacity: 0.56,
        glowScale: 1.0
      };
    }

    var hasRealAudio = false;
    var rawEnergy = 0;
    var rawFlux = 0;

    if (bins && bins.length >= 6) {
      var len = Math.min(16, bins.length);
      var subSum = 0;
      var kickSum = 0;
      var snapSum = 0;
      var totalRaw = 0;

      for (var i = 0; i < len; i++) {
        var norm = (Number(bins[i]) || 0) / 255;
        totalRaw += norm;
        if (i <= 1) subSum += norm;
        else if (i <= 4) kickSum += norm;
        else if (i <= 11) snapSum += norm;

        var prev = st.prevBins[i] || 0;
        var diff = norm - prev;
        if (diff > 0) {
          var bandW = i <= 1 ? 1.45 : (i <= 4 ? 1.35 : (i <= 10 ? 0.75 : 0.35));
          rawFlux += diff * bandW;
        }
        st.prevBins[i] = norm;
      }

      if (totalRaw > 0.015) {
        hasRealAudio = true;
        var subAvg = subSum / 2;
        var kickAvg = kickSum / 3;
        var snapAvg = snapSum / Math.max(1, Math.min(7, len - 5));
        rawEnergy = Math.min(1.25, subAvg * 0.44 + kickAvg * 0.42 + snapAvg * 0.22);
      }
    }

    var targetPulse = 0;
    if (hasRealAudio) {
      var smoothAlpha = 1 - Math.exp(-dt * 24.0);
      st.smoothEnergy += (rawEnergy - st.smoothEnergy) * smoothAlpha;

      var floorRate = st.smoothEnergy < st.envFloor ? 7.5 : 0.55;
      st.envFloor += (st.smoothEnergy - st.envFloor) * (1 - Math.exp(-dt * floorRate));

      var peakRate = st.smoothEnergy > st.envPeak ? 26.0 : 1.45;
      st.envPeak += (st.smoothEnergy - st.envPeak) * (1 - Math.exp(-dt * peakRate));

      var dynamicSpan = Math.max(0.11, st.envPeak - st.envFloor);
      var normalizedSwing = Math.max(0, Math.min(1.25, (st.smoothEnergy - st.envFloor) / dynamicSpan));

      var fluxNorm = Math.min(1.0, rawFlux * 0.85);
      if (fluxNorm > st.fluxPulse) {
        st.fluxPulse += (fluxNorm - st.fluxPulse) * (1 - Math.exp(-dt * 34.0));
      } else {
        st.fluxPulse += (fluxNorm - st.fluxPulse) * (1 - Math.exp(-dt * 8.5));
      }

      var baseFloor = Math.min(0.28, st.smoothEnergy * 0.28);
      targetPulse = Math.min(1.22, baseFloor + Math.pow(normalizedSwing, 0.92) * 0.58 + Math.pow(st.fluxPulse, 0.9) * 0.52);
    } else {
      var grooveClock = songTimeSec >= 0 ? songTimeSec : st.synthTime;
      var beatPhase = (grooveClock * 1.95) % 1;
      var primaryKick = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, beatPhase * 1.55))), 1.45);
      var offbeatKick = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, ((beatPhase + 0.5) % 1) * 1.85))), 2.1) * 0.45;
      targetPulse = 0.10 + Math.max(primaryKick, offbeatKick) * 0.92;
    }

    var att = 1 - Math.exp(-dt * 26.0);
    var rel = 1 - Math.exp(-dt * 7.2);
    st.orbPulse += (targetPulse - st.orbPulse) * (targetPulse > st.orbPulse ? att : rel);

    return {
      pulse: st.orbPulse,
      hasRealAudio: hasRealAudio,
      glowOpacity: Math.min(1, 0.42 + st.orbPulse * 0.56),
      glowScale: 0.98 + st.orbPulse * 0.34
    };
  }

  return {
    createState: createState,
    resetState: resetState,
    step: step
  };
}

export function createSectionSortRules() {
  function normalizeSortMode(mode) {
    return (mode === 'title' || mode === 'artist') ? mode : 'newest';
  }
  function sortSongsList(list, sortMode) {
    if (!Array.isArray(list)) return [];
    var mode = normalizeSortMode(sortMode);
    var copy = list.slice();
    if (mode === 'newest') return copy;
    return copy.sort(function (a, b) {
      var aTitle = String((a && a.title) || '').trim().toLowerCase();
      var bTitle = String((b && b.title) || '').trim().toLowerCase();
      var aArtist = String((a && a.artist) || '').trim().toLowerCase();
      var bArtist = String((b && b.artist) || '').trim().toLowerCase();
      if (mode === 'title') {
        var tc = aTitle.localeCompare(bTitle);
        if (tc !== 0) return tc;
        var ac = aArtist.localeCompare(bArtist);
        if (ac !== 0) return ac;
      } else if (mode === 'artist') {
        var arc = aArtist.localeCompare(bArtist);
        if (arc !== 0) return arc;
        var tc2 = aTitle.localeCompare(bTitle);
        if (tc2 !== 0) return tc2;
      }
      return (Number(b && b.id) || 0) - (Number(a && a.id) || 0);
    });
  }
  return {
    normalizeSortMode: normalizeSortMode,
    sortSongsList: sortSongsList
  };
}

export function createPlaybackQueueRules() {
  function sameSong(a, b) {
    if (!a || !b) return false;
    if (a.id != null && b.id != null && String(a.id) === String(b.id)) return true;
    if (a.file_id && b.file_id && String(a.file_id) === String(b.file_id)) return true;
    return false;
  }

  function syncDisplayQueue(ctx) {
    if (!ctx) return [];
    var sec = Array.isArray(ctx.sectionQueue) ? ctx.sectionQueue : [];
    var pri = Array.isArray(ctx.priorityQueue) ? ctx.priorityQueue : [];
    var cur = ctx.currentSong || null;
    if (sec.length > 0) {
      var anchor = typeof ctx.sectionIndex === 'number' ? ctx.sectionIndex : -1;
      if (anchor >= sec.length) anchor = sec.length - 1;
      var before = anchor >= 0 ? sec.slice(0, anchor + 1) : [];
      var after = sec.slice(anchor + 1);
      if (ctx.playingFromPriority && cur) {
        ctx.queue = before.concat([cur], pri, after);
        ctx.queueIndex = before.length;
      } else {
        ctx.queue = before.concat(pri, after);
        ctx.queueIndex = anchor >= 0 ? anchor : (cur ? 0 : -1);
      }
    } else if (cur) {
      ctx.queue = [cur].concat(pri);
      ctx.queueIndex = 0;
    } else {
      ctx.queue = pri.slice();
      ctx.queueIndex = -1;
    }
    return ctx.queue;
  }

  function setSectionContext(ctx, sectionSongs, activeSong, sourceKey) {
    var sec = Array.isArray(sectionSongs) ? sectionSongs.slice() : [];
    if (activeSong && !sec.some(function (s) { return sameSong(s, activeSong); })) {
      sec.unshift(activeSong);
    }
    ctx.sectionQueue = sec;
    ctx.sectionSource = sourceKey || '';
    ctx.playingFromPriority = false;
    ctx.currentSong = activeSong || null;
    ctx.sectionIndex = activeSong
      ? sec.findIndex(function (s) { return sameSong(s, activeSong); })
      : -1;
    if (activeSong && ctx.sectionIndex < 0) ctx.sectionIndex = 0;
    if (!Array.isArray(ctx.priorityQueue)) ctx.priorityQueue = [];
    syncDisplayQueue(ctx);
  }

  function enqueueFifo(ctx, song) {
    if (!song) return;
    if (!Array.isArray(ctx.priorityQueue)) ctx.priorityQueue = [];
    ctx.priorityQueue.push(song);
    syncDisplayQueue(ctx);
  }

  function enqueueNext(ctx, song) {
    if (!song) return;
    if (!Array.isArray(ctx.priorityQueue)) ctx.priorityQueue = [];
    ctx.priorityQueue.unshift(song);
    syncDisplayQueue(ctx);
  }

  function enqueueBatchFifo(ctx, songs) {
    if (!Array.isArray(songs) || songs.length === 0) return;
    if (!Array.isArray(ctx.priorityQueue)) ctx.priorityQueue = [];
    for (var i = 0; i < songs.length; i++) {
      if (songs[i]) ctx.priorityQueue.push(songs[i]);
    }
    syncDisplayQueue(ctx);
  }

  function advanceNext(ctx, opts) {
    var options = opts || {};
    if (!Array.isArray(ctx.priorityQueue)) ctx.priorityQueue = [];
    if (ctx.priorityQueue.length > 0) {
      var nextPri = ctx.priorityQueue.shift();
      ctx.playingFromPriority = true;
      ctx.currentSong = nextPri;
      syncDisplayQueue(ctx);
      return { song: nextPri, fromPriority: true, preservePool: true };
    }

    // When the last user-queued track finishes, resume after the section track
    // that was interrupted (including when shuffle is enabled).
    if (ctx.playingFromPriority && options.shuffle && Array.isArray(ctx.playbackPool) && ctx.playbackPool.length > 1 && Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0) {
      var resumeSectionSong = ctx.sectionQueue[ctx.sectionIndex];
      if (resumeSectionSong) {
        var resumePoolIndex = ctx.playbackPool.findIndex(function (s) { return sameSong(s, resumeSectionSong); });
        if (resumePoolIndex >= 0) ctx.playbackPoolIndex = resumePoolIndex;
      }
    }
    ctx.playingFromPriority = false;
    if (options.shuffle && Array.isArray(ctx.playbackPool) && ctx.playbackPool.length > 1) {
      var nextPoolIdx = (typeof ctx.playbackPoolIndex === 'number' ? ctx.playbackPoolIndex : -1) + 1;
      if (nextPoolIdx >= ctx.playbackPool.length) {
        var curTrack = ctx.currentSong || ctx.playbackPool[ctx.playbackPool.length - 1];
        var nextPool = typeof options.shuffleFn === 'function'
          ? options.shuffleFn(ctx.playbackPool.slice(), curTrack)
          : ctx.playbackPool.slice();
        ctx.playbackPool = nextPool;
        nextPoolIdx = 0;
      }
      ctx.playbackPoolIndex = nextPoolIdx;
      var poolSong = ctx.playbackPool[nextPoolIdx];
      ctx.currentSong = poolSong;
      if (Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0) {
        var matchedIdx = ctx.sectionQueue.findIndex(function (s) { return sameSong(s, poolSong); });
        if (matchedIdx >= 0) ctx.sectionIndex = matchedIdx;
      }
      syncDisplayQueue(ctx);
      return { song: poolSong, fromPriority: false, preservePool: true };
    }

    if (Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0) {
      if (ctx.sectionQueue.length === 1) {
        ctx.sectionIndex = 0;
        ctx.currentSong = ctx.sectionQueue[0];
        syncDisplayQueue(ctx);
        return { song: ctx.sectionQueue[0], fromPriority: false, restartOnly: true };
      }
      var curAnchor = typeof ctx.sectionIndex === 'number' ? ctx.sectionIndex : -1;
      ctx.sectionIndex = (curAnchor + 1) % ctx.sectionQueue.length;
      var nextSec = ctx.sectionQueue[ctx.sectionIndex];
      ctx.currentSong = nextSec;
      syncDisplayQueue(ctx);
      return { song: nextSec, fromPriority: false };
    }

    return null;
  }

  function stepPrev(ctx, opts) {
    var options = opts || {};
    if (ctx.playingFromPriority && Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0 && ctx.sectionIndex >= 0 && ctx.sectionIndex < ctx.sectionQueue.length) {
      ctx.playingFromPriority = false;
      var resumeSong = ctx.sectionQueue[ctx.sectionIndex];
      ctx.currentSong = resumeSong;
      syncDisplayQueue(ctx);
      return { song: resumeSong, preservePool: Boolean(options.shuffle && Array.isArray(ctx.playbackPool) && ctx.playbackPool.length > 1) };
    }
    if (options.shuffle && Array.isArray(ctx.playbackPool) && ctx.playbackPool.length > 1) {
      ctx.playingFromPriority = false;
      ctx.playbackPoolIndex = (ctx.playbackPoolIndex - 1 + ctx.playbackPool.length) % ctx.playbackPool.length;
      var prevPoolSong = ctx.playbackPool[ctx.playbackPoolIndex];
      ctx.currentSong = prevPoolSong;
      if (Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0) {
        var mIdx = ctx.sectionQueue.findIndex(function (s) { return sameSong(s, prevPoolSong); });
        if (mIdx >= 0) ctx.sectionIndex = mIdx;
      }
      syncDisplayQueue(ctx);
      return { song: prevPoolSong, preservePool: true };
    }
    if (Array.isArray(ctx.sectionQueue) && ctx.sectionQueue.length > 0) {
      ctx.playingFromPriority = false;
      var anchor = typeof ctx.sectionIndex === 'number' && ctx.sectionIndex >= 0 ? ctx.sectionIndex : 0;
      ctx.sectionIndex = (anchor - 1 + ctx.sectionQueue.length) % ctx.sectionQueue.length;
      var prevSec = ctx.sectionQueue[ctx.sectionIndex];
      ctx.currentSong = prevSec;
      syncDisplayQueue(ctx);
      return { song: prevSec };
    }
    return null;
  }

  function removeSongById(ctx, songId) {
    var idStr = String(songId);
    if (Array.isArray(ctx.priorityQueue)) {
      var pIdx = ctx.priorityQueue.findIndex(function (s) { return String(s.id) === idStr; });
      if (pIdx !== -1) {
        ctx.priorityQueue.splice(pIdx, 1);
        syncDisplayQueue(ctx);
        return true;
      }
    }
    if (Array.isArray(ctx.sectionQueue)) {
      var sIdx = ctx.sectionQueue.findIndex(function (s) { return String(s.id) === idStr; });
      if (sIdx !== -1) {
        ctx.sectionQueue.splice(sIdx, 1);
        if (sIdx < ctx.sectionIndex) ctx.sectionIndex--;
        else if (sIdx === ctx.sectionIndex && ctx.sectionIndex >= ctx.sectionQueue.length) {
          ctx.sectionIndex = ctx.sectionQueue.length - 1;
        }
        syncDisplayQueue(ctx);
        return true;
      }
    }
    return false;
  }

  return {
    sameSong: sameSong,
    syncDisplayQueue: syncDisplayQueue,
    setSectionContext: setSectionContext,
    enqueueFifo: enqueueFifo,
    enqueueNext: enqueueNext,
    enqueueBatchFifo: enqueueBatchFifo,
    advanceNext: advanceNext,
    stepPrev: stepPrev,
    removeSongById: removeSongById
  };
}

export function buildMiniAppJS() {
  return (
    'var __name = function (target, value) { return target; };\n' +
    'var __createArcadeRules = ' + createArcadeEngineRules.toString() + ';\n' +
    'var __createAudioCacheRules = ' + createAudioCacheRules.toString() + ';\n' +
    'var __createPlayerGestureRules = ' + createPlayerGestureRules.toString() + ';\n' +
    'var __createOrbBeatRules = ' + createOrbBeatRules.toString() + ';\n' +
    'var __createSectionSortRules = ' + createSectionSortRules.toString() + ';\n' +
    'var __createPlaybackQueueRules = ' + createPlaybackQueueRules.toString() + ';\n' +
    MINIAPP_CLIENT_JS
  );
}

const MINIAPP_CLIENT_JS = String.raw`(function miniAppClientBundle() {
  'use strict';
  var __name = function (target, value) { return target; };

  // Telegram Android WebViews can transiently reset the first same-origin API
  // connection after opening Telegram. Retry only safe reads and idempotent
  // bootstrap/translation POSTs; never replay send, upload, or mutation calls.
  (function installTransientFetchRetry() {
    if (window.__groveFetchRetryInstalled || typeof window.fetch !== 'function') return;
    var nativeFetch = window.fetch.bind(window);
    var safePostPaths = new Set(['/api/app/me', '/api/app/lyrics/translate', '/api/app/lang']);
    var wrappedFetch = function (input, init) {
      var rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var requestUrl;
      try { requestUrl = new URL(rawUrl, window.location.href); } catch (e) { return nativeFetch(input, init); }
      var safeMethod = method === 'GET' || method === 'HEAD' || (method === 'POST' && safePostPaths.has(requestUrl.pathname));
      var retryable = requestUrl.origin === window.location.origin && requestUrl.pathname.indexOf('/api/app/') === 0 && safeMethod;
      if (!retryable) return nativeFetch(input, init);
      var attempt = 0;
      var maxRetries = 4;
      function run() {
        return nativeFetch(input, init).then(function (response) {
          var isTranslateEndpoint = requestUrl.pathname === '/api/app/lyrics/translate';
          var ct = String((response.headers && response.headers.get && response.headers.get('content-type')) || '').toLowerCase();
          var isStructuredTranslateFail = isTranslateEndpoint && response.status === 502 && ct.indexOf('application/json') !== -1;
          var transientStatus = !isStructuredTranslateFail && (response.status === 500 || response.status === 502 || response.status === 503 || response.status === 504 || response.status === 520 || response.status === 522 || response.status === 523 || response.status === 524);
          if (transientStatus && attempt < maxRetries && !(init && init.signal && init.signal.aborted)) {
            var delays = [350, 700, 1300, 2200];
            var delay = delays[attempt++] || 2200;
            return new Promise(function (resolve) { setTimeout(resolve, delay); }).then(run);
          }
          return response;
        }).catch(function (error) {
          if (attempt >= maxRetries || (init && init.signal && init.signal.aborted) || !navigator.onLine) throw error;
          var delays = [350, 700, 1300, 2200];
          var delay = delays[attempt++] || 2200;
          return new Promise(function (resolve) { setTimeout(resolve, delay); }).then(run);
        });
      }
      return run();
    };
    try {
      var desc = Object.getOwnPropertyDescriptor(window, 'fetch');
      if (desc && !desc.writable && !desc.set) {
        if (desc.configurable) {
          Object.defineProperty(window, 'fetch', {
            value: wrappedFetch,
            writable: true,
            configurable: true,
            enumerable: desc.enumerable !== false
          });
          window.__groveFetchRetryInstalled = true;
        }
      } else {
        window.fetch = wrappedFetch;
        window.__groveFetchRetryInstalled = true;
      }
    } catch (e) {
      try {
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          writable: true,
          configurable: true,
          enumerable: true
        });
        window.__groveFetchRetryInstalled = true;
      } catch (e2) {}
    }
  })();

  var searchStr = String(window.location.search || '');
  var launchParams = new URLSearchParams(searchStr);
  var tgHashParams = new URLSearchParams(String(window.location.hash || '').replace(/^#/, ''));
  var TG = window.Telegram && window.Telegram.WebApp;
  var hasPreviewFlag = launchParams.get('tgPreview') === '1';
  var launchInitData = tgHashParams.get('tgWebAppData') || '';
  var launchPlatform = tgHashParams.get('tgWebAppPlatform') || launchParams.get('tgWebAppPlatform') || '';
  var launchVersion = tgHashParams.get('tgWebAppVersion') || launchParams.get('tgWebAppVersion') || '';
  var hasInitData = Boolean((TG && typeof TG.initData === 'string' && TG.initData.trim().length > 0) || launchInitData);
  var hasPlatform = Boolean((TG && typeof TG.platform === 'string' && TG.platform.length > 0 && TG.platform !== 'unknown') || launchPlatform);
  var hasUserObj = Boolean(TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.id);
  if (!hasUserObj && launchInitData) {
    try {
      var launchUserRaw = new URLSearchParams(launchInitData).get('user');
      var launchUserObj = launchUserRaw ? JSON.parse(launchUserRaw) : null;
      hasUserObj = Boolean(launchUserObj && launchUserObj.id);
    } catch (e) {}
  }
  // Telegram's official Main Mini App entry supplies tgWebApp* values in the
  // URL hash. Some Android builds expose them before telegram-web-app.js has
  // finished loading, so don't mistake that valid launch for an external browser.
  var isTelegramWebViewUserAgent = /Telegram(?:Android|Desktop|Web)?/i.test(String(navigator && navigator.userAgent || ''));
  var hasTelegramLaunchContext = Boolean(launchInitData || launchPlatform || launchVersion ||
    tgHashParams.has('tgWebAppThemeParams') || tgHashParams.has('tgWebAppBotInline') || isTelegramWebViewUserAgent);
  var signedLaunchUid = String(launchParams.get('uid') || launchParams.get('userId') || '').trim();
  var signedLaunchSig = String(launchParams.get('sig') || '').trim();
  var hasSignedLaunchContext = /^\d{1,20}$/.test(signedLaunchUid) && /^[a-f0-9]{64}$/i.test(signedLaunchSig);

  if (!hasPreviewFlag && !hasSignedLaunchContext && !hasTelegramLaunchContext && (!TG || (!hasInitData && !hasPlatform && !hasUserObj))) {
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

  // If the Telegram SDK arrives after the application bundle (common on
  // resumed Android WebViews), adopt it without forcing a full page reload.
  if (!TG) {
    var lateTgAdoptCount = 0;
    var lateTgAdoptTimer = setInterval(function () {
      lateTgAdoptCount += 1;
      if (!TG && window.Telegram && window.Telegram.WebApp) {
        TG = window.Telegram.WebApp;
        try { if (typeof TG.ready === 'function') TG.ready(); } catch (e) {}
        try { if (typeof TG.expand === 'function') TG.expand(); } catch (e) {}
        try { if (typeof ensureSwipeLock === 'function') ensureSwipeLock(true); } catch (e) {}
        try { if (typeof reanchorFixedChrome === 'function') reanchorFixedChrome(); } catch (e) {}
        try { if (typeof syncTgSafeAreas === 'function') syncTgSafeAreas(); } catch (e) {}
        if (TG && typeof TG.onEvent === 'function' && !window.__groveTgLifecycleBound) {
          window.__groveTgLifecycleBound = true;
          try { TG.onEvent('deactivated', markGroveWebViewInactive); } catch (e) {}
          try { TG.onEvent('activated', onAppForegrounded); } catch (e) {}
        }
        // Re-run the authenticated bootstrap after the SDK finally provides
        // initData; the initial request may have happened before Telegram was ready.
        if (typeof verifyMembershipAndBoot === 'function') {
          try {
            verifyMembershipAndBoot({ silent: true }).then(function (ok) {
              if (ok && typeof fetchMySongs === 'function') fetchMySongs({ forceNetwork: true, silent: true });
            });
          } catch (e) {}
        }
        clearInterval(lateTgAdoptTimer);
      } else if (lateTgAdoptCount >= 80) {
        clearInterval(lateTgAdoptTimer);
      }
    }, 250);
  }

  function ensureExitFullscreen() {
    try {
      if (TG && TG.isFullscreen && typeof TG.exitFullscreen === 'function') {
        TG.exitFullscreen();
      }
    } catch (e) {}
  }

  var _lastSwipeLockAt = 0;
  function ensureSwipeLock(force) {
    var now = Date.now();
    if (!force && now - _lastSwipeLockAt < 1200) return;
    _lastSwipeLockAt = now;
    try {
      if (TG && typeof TG.disableVerticalSwipes === 'function') TG.disableVerticalSwipes();
    } catch (e) {}
  }

  try {
    if (TG && TG.ready) TG.ready();
    ensureExitFullscreen();
    if (TG && TG.expand) TG.expand();
    ensureSwipeLock(true);
    if (TG && TG.enableClosingConfirmation) TG.enableClosingConfirmation();
    if (TG && TG.requestSafeArea) TG.requestSafeArea();
    if (TG && TG.requestContentSafeArea) TG.requestContentSafeArea();
  } catch (e) {}

  var lastSafeTopCss = '';
  var lastSafeBotCss = '';
  function syncTgSafeAreas() {
    try {
      var root = document.documentElement;
      var tgSafeTop = (TG && TG.safeAreaInset && Number(TG.safeAreaInset.top)) || 0;
      var tgContentTop = (TG && TG.contentSafeAreaInset && Number(TG.contentSafeAreaInset.top)) || 0;
      var tgSafeBot = (TG && TG.safeAreaInset && Number(TG.safeAreaInset.bottom)) || 0;
      var tgContentBot = (TG && TG.contentSafeAreaInset && Number(TG.contentSafeAreaInset.bottom)) || 0;

      var isFs = Boolean(TG && TG.isFullscreen);
      var totalTop = Math.max(0, tgSafeTop) + (isFs ? Math.max(0, tgContentTop) : 0);
      totalTop = Math.min(52, totalTop);

      var nextTopCss = totalTop > 0
        ? (totalTop + 'px')
        : 'calc(max(env(safe-area-inset-top, 0px), var(--tg-safe-area-inset-top, 0px)) + ' + (isFs ? 'var(--tg-content-safe-area-inset-top, 0px)' : '0px') + ')';
      if (nextTopCss !== lastSafeTopCss) {
        lastSafeTopCss = nextTopCss;
        root.style.setProperty('--safe-top', nextTopCss);
      }

      var totalBot = Math.min(48, Math.max(0, tgSafeBot) + Math.max(0, tgContentBot));
      var nextBotCss = totalBot > 0
        ? ('max(env(safe-area-inset-bottom, 0px), ' + totalBot + 'px)')
        : 'calc(max(env(safe-area-inset-bottom, 0px), var(--tg-safe-area-inset-bottom, 0px)) + var(--tg-content-safe-area-inset-bottom, 0px))';
      if (nextBotCss !== lastSafeBotCss) {
        lastSafeBotCss = nextBotCss;
        root.style.setProperty('--safe-bottom', nextBotCss);
      }
    } catch (e) {}
  }

  function syncTopHeaderHeight() {
    try {
      var hdr = document.querySelector('.top-header');
      if (hdr && hdr.offsetHeight > 0) {
        document.documentElement.style.setProperty('--top-header-h', hdr.offsetHeight + 'px');
      }
    } catch (e) {}
  }

  function reanchorFixedChrome() {
    try {
      syncTgSafeAreas();
      syncTopHeaderHeight();
      var bNav = document.querySelector('.bottom-nav');
      if (bNav) {
        bNav.style.transform = 'translate3d(-50%, 0, 0)';
      }
      var mPlayer = document.getElementById('miniPlayer');
      if (mPlayer && !mPlayer.classList.contains('dragging-player')) {
        mPlayer.style.transform = '';
      }
    } catch (e) {}
  }

  function handleTgViewportOrFullscreen(ev) {
    syncTgSafeAreas();
    reanchorFixedChrome();
    if (TG && TG.isFullscreen) {
      ensureExitFullscreen();
      ensureSwipeLock(true);
    } else if (ev && ev.isStateStable) {
      ensureSwipeLock(false);
    }
  }

  syncTgSafeAreas();
  setTimeout(handleTgViewportOrFullscreen, 60);
  setTimeout(handleTgViewportOrFullscreen, 220);
  setTimeout(reanchorFixedChrome, 600);
  window.addEventListener('resize', reanchorFixedChrome, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', reanchorFixedChrome, { passive: true });
  }
  if (TG && TG.onEvent) {
    try {
      TG.onEvent('safeAreaChanged', syncTgSafeAreas);
      TG.onEvent('contentSafeAreaChanged', syncTgSafeAreas);
      TG.onEvent('fullscreenChanged', handleTgViewportOrFullscreen);
      TG.onEvent('viewportChanged', handleTgViewportOrFullscreen);
    } catch (e) {}
  }

  var THEME_PALETTES = {
    violet: {
      bg: '#08060d', surface: '#18112b', header: '#0e0a18', primary: '#a855f7', accent: '#ec4899', cyan: '#06b6d4',
      rgb: [[168, 85, 247], [236, 72, 153], [6, 182, 212]]
    },
    midnight: {
      bg: '#030712', surface: '#0b1324', header: '#060c1a', primary: '#3b82f6', accent: '#60a5fa', cyan: '#38bdf8',
      rgb: [[59, 130, 246], [96, 165, 250], [56, 189, 248]]
    },
    neon: {
      bg: '#05050a', surface: '#0a101d', header: '#070a12', primary: '#10b981', accent: '#06b6d4', cyan: '#a3e635',
      rgb: [[16, 185, 129], [6, 182, 212], [163, 230, 53]]
    },
    rose: {
      bg: '#0d060a', surface: '#1c0d16', header: '#14080f', primary: '#f43f5e', accent: '#fb7185', cyan: '#fda4af',
      rgb: [[244, 63, 94], [251, 113, 133], [253, 164, 175]]
    },
    sunset: {
      bg: '#0f0805', surface: '#1d1008', header: '#160c06', primary: '#f97316', accent: '#fbbf24', cyan: '#fb7185',
      rgb: [[249, 115, 22], [251, 191, 36], [251, 113, 133]]
    }
  };
  function normalizeThemeName(name) {
    var k = String(name || 'violet').trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(THEME_PALETTES, k) ? k : 'violet';
  }
  function getThemeParticleFallback(name) {
    var pal = THEME_PALETTES[normalizeThemeName(name)] || THEME_PALETTES.violet;
    return pal.rgb.map(function (c) { return c.slice(); });
  }
  function buildThemeDefaultCover(name) {
    var pal = THEME_PALETTES[normalizeThemeName(name)] || THEME_PALETTES.violet;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg data-gm-def="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + pal.primary + '"/><stop offset="100%" stop-color="' + pal.accent + '"/></linearGradient></defs><rect width="200" height="200" rx="28" fill="' + pal.surface + '"/><circle cx="100" cy="100" r="64" fill="url(#g)" opacity="0.9"/><circle cx="100" cy="100" r="22" fill="' + pal.surface + '"/></svg>'
    );
  }
  function isDefaultCoverSrc(src) {
    if (!src) return true;
    var s = String(src);
    return s === DEFAULT_COVER || s.indexOf('data-gm-def') !== -1 || s.indexOf('data-gm-def%3D') !== -1;
  }
  var DEFAULT_COVER = buildThemeDefaultCover('violet');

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

  var I18N = {
    fa: {
      refresh: 'بروزرسانی', settings: 'تنظیمات', searchPlaceholder: 'جستجوی آهنگ، خواننده یا سبک...',
      chipAll: 'همه', chipChannel: 'آهنگ‌های کانال', chipExplore: 'اکسپلور', chipFunkPhonk: 'فانک / فونک', chipHipHopPop: 'هیپ‌هاپ / پاپ', chipRap: 'رپ', chipElectronic: 'الکترونیک', chipRock: 'راک',
      sortNewest: 'جدیدترین', sortTitle: 'عنوان A-Z', sortArtist: 'خواننده A-Z', trackCount: '{n} آهنگ',
      loadNewer: '↑ بارگذاری آهنگ‌های جدیدتر',
      navLib: 'کتابخانه', navFav: 'علاقه‌ها', navPl: 'پلی‌لیست', navQueue: 'صف پخش', navMySongs: 'آهنگ‌های من',
      mySongsTitle: 'آهنگ‌های من', mySongsEmptyTitle: 'هنوز آهنگی اضافه نکرده‌اید',
      mySongsEmptySub: 'دکمه + را بزنید و فایل MP3 یا M4A را در ربات بفرستید تا به کتابخانه شما اضافه شود',
      mySongsStartErr: 'برای افزودن آهنگ، مینی‌اپ را از داخل ربات تلگرام باز کنید',
      mySongsQuotaExceeded: 'سهمیه روزانه شما (۱۰ آهنگ در روز) به پایان رسیده است',
      mySongsQuotaUnlimited: 'نامحدود ∞',
      favTitle: 'آهنگ‌های مورد علاقه', plTitle: 'پلی‌لیست‌ها', plPlaceholder: 'نام پلی‌لیست جدید...', plCreate: 'ساخت',
      queueTitle: 'صف پخش جاری', queueSearchPlaceholder: 'جستجو در صف پخش...', clearQueue: 'پاکسازی صف', selectAll: 'انتخاب همه', addToQueue: '+ صف', cancel: 'انصراف', save: 'ذخیره', delete: 'حذف', remove: 'حذف از صف',
      noTrack: 'آهنگی انتخاب نشده', nowPlaying: 'در حال پخش', lyrics: 'متن ترانه', rhythmGame: 'بازی ریتمیک', fav: 'علاقه‌مندی', sendTg: 'تلگرام',
      shareSongTitle: 'اشتراک‌گذاری آهنگ', copyLink: 'کپی لینک', linkCopied: 'لینک آهنگ کپی شد', copyLinkErr: 'کپی لینک ناموفق بود', forwardTelegram: 'ارسال به...', shareCaption: 'گوش دادن در Grove Music',
      loading: 'در حال بارگذاری...', loadingLyrics: 'در حال بارگذاری متن...', lyricsNotFound: 'متن آهنگ پیدا نشد 🖤', lyricsError: 'خطا در دریافت متن ترانه', lyricsTranslateError: 'خطا در ترجمه متن ترانه', lyricsUnsynced: 'زمان‌بندی دقیق این متن در دسترس نیست؛ متن به‌صورت ثابت نمایش داده می‌شود.',
      optLyricsTranslate: 'ترجمه زیرنویس متن ترانه', lyrSkipLabel: 'ترجمه نکن', lyrTargetLabel: 'ترجمه کن به',
      langNone: 'هیچکدام (همیشه)', langFa: 'فارسی', langEn: 'انگلیسی', langRu: 'روسی', langAr: 'عربی',
      lyricsTranslating: 'در حال ترجمه هوشمند متن...', lyricsTranslatedBadge: 'زیرنویس هوشمند · {lang}', lyricsAlreadyInTarget: 'متن این ترانه هم‌اکنون به زبان مقصد است',
      optLyricsStyle: 'طرح نمایش متن آهنگ', lyricsStyleGlass: 'طرح جدید (شیشه‌ای)', lyricsStyleGlassSub: 'کادر شیشه‌ای نرم', lyricsStyleClassic: 'طرح قدیمی (کلاسیک)', lyricsStyleClassicSub: 'ساده، سبک و کلاسیک', lyricsStyleChanged: 'طرح نمایش متن آهنگ تغییر یافت',
      gamePaused: 'توقف بازی', resumeGame: '▶ ادامه بازی', restartGame: '🔄 شروع مجدد', exitGame: '✕ خروج', scorePrefix: 'امتیاز',
      arcadeTitle: 'NEON PULSE', playNowBtn: 'شروع بازی', diffChill: 'آرام', diffArcade: 'آرکید', diffHyper: 'فوق‌سریع',
      bestScore: 'رکورد', comboLabel: 'کمبو', orbsLabel: 'نُت‌ها', gameOverTitle: 'سپر شکسته شد', tryAgain: '↻ تلاش مجدد',
      backToTitle: 'تغییر سختی', controlHint: 'دکمه‌های چپ و راست برای حرکت · پرش با دکمه بالا یا Space', closeCall: 'پرش عالی!', overdriveReady: 'OVERDRIVE x4', jumpLabel: 'پرش',
      songOptions: 'گزینه‌های آهنگ', playNow: 'پخش اکنون', playNext: 'پخش به عنوان بعدی', addToQueueAction: 'افزودن به صف',
      addToFav: 'افزودن به علاقه‌مندی‌ها', removeFromFav: 'حذف از علاقه‌مندی‌ها',
      addToPlaylist: 'افزودن به پلی‌لیست...', saveToMusic: 'ذخیره در حافظه دستگاه', savingMusic: 'در حال ذخیره آهنگ...', savedMusic: 'آهنگ در حافظه ذخیره شد', saveMusicErr: 'خطا در ذخیره آهنگ', addToPlaylistTitle: 'افزودن به پلی‌لیست', removeFromPlaylist: 'حذف از پلی‌لیست', removeFromQueue: 'حذف از صف', deleteSongGlobal: 'حذف کامل از دیتابیس', deleteSongConfirmDesc: 'این آهنگ برای همیشه حذف خواهد شد.', deleteSongsBatchDesc: 'این {n} آهنگ برای همیشه از دیتابیس حذف شوند؟', deletedFromDb: '{n} آهنگ حذف شد', deleteDbErr: 'خطا در حذف آهنگ', selectSongsBtn: 'انتخاب',
      alreadyAdded: 'قبلاً اضافه شده', newPlaylist: 'پلی‌لیست جدید', renamePlaylist: 'تغییر نام', deletePlaylist: 'حذف پلی‌لیست', playlistSettings: 'تنظیمات پلی‌لیست', playAll: 'پخش همه', shuffle: 'پخش تصادفی', shuffleSub: 'صف پخش به صورت تصادفی مرتب شد',
      tabTheme: 'ظاهر', tabPlayer: 'پلیر', tabOptions: 'گزینه‌ها', tabLang: 'زبان',
      themeViolet: 'بنفش نئون (پیش‌فرض)', themeMidnight: 'آبی نیمه‌شب', themeNeon: 'سایبرپانک نئون', themeRose: 'رز گلد', themeSunset: 'غروب طلایی',
      modeOrb: 'گوی بیس‌محور', modeOrbSub: 'حباب نوری واکنش‌گرا به بیس', modeVinyl: 'صفحه گرامافون', modeVinylSub: 'صفحه وینیل چرخان با سوزن', modeCover: 'کاور شیشه‌ای', modeCoverSub: 'پس‌زمینه ذرات و پنل شیشه‌ای',
      optHaptics: 'لرزش لمسی', optHq: 'صدای باکیفیت', optAutoPlay: 'پخش خودکار بعدی', optOfflineCache: 'ذخیره خودکار آهنگ‌ها (کش آفلاین)', optCacheLimit: 'سقف حجم کش آهنگ', cacheLimitSheetDesc: 'حجم مجاز برای ذخیره خودکار آهنگ‌ها را انتخاب کنید', unlimited: 'نامحدود', optClearCache: 'حافظه کش آهنگ‌ها', cacheCleared: 'کش آهنگ‌ها پاک شد', cacheLimitChanged: 'سقف حجم کش به {size} تغییر یافت', cacheEmpty: 'کش آهنگ‌ها خالی است', clearCacheConfirm: 'همه آهنگ‌های کش‌شده از حافظه دستگاه پاک شوند؟', savedOfflineTitle: 'ذخیره در حافظه (بدون مصرف اینترنت)', enabled: 'فعال ✓', disabled: 'غیرفعال',
      confirmDeleteTitle: 'آیا مطمئن هستید؟', confirmDeleteDesc: 'این مورد برای همیشه حذف خواهد شد.',
      clearQueueDesc: 'همه آهنگ‌های صف پخش پاک شوند؟', noSongs: 'آهنگی پیدا نشد', loadError: 'خطا در بارگذاری آهنگ‌ها. دکمه بروزرسانی را بزنید.', audioLoadFailed: 'بارگذاری این آهنگ ناموفق بود. لطفاً دوباره امتحان کنید.',
      noFavs: 'هنوز آهنگی به علاقه‌مندی‌ها اضافه نشده است', noPlaylists: 'هنوز پلی‌لیستی نساخته‌اید', emptyQueue: 'صف پخش خالی است',
      emptyPlaylist: 'این پلی‌لیست خالی است', addFromLibrary: 'افزودن از کتابخانه',
      addedFav: 'به علاقه‌مندی‌ها اضافه شد', removedFav: 'از علاقه‌مندی‌ها حذف شد', undo: 'بازگردانی',
      addedQueue: 'به صف پخش اضافه شد', willPlayNext: 'به عنوان آهنگ بعدی تنظیم شد', queueCleared: 'صف پخش پاک شد',
      plCreated: 'پلی‌لیست ساخته شد', plDeleted: 'پلی‌لیست حذف شد', plRenamed: 'نام پلی‌لیست تغییر یافت',
      addedToPl: 'به «{name}» اضافه شد', alreadyInPl: 'این آهنگ قبلاً در «{name}» وجود دارد', removedFromPl: 'از پلی‌لیست حذف شد',
      plEmptyWarn: 'این پلی‌لیست خالی است', selectSongFirst: 'ابتدا یک آهنگ انتخاب کنید',
      sendingTg: 'در حال ارسال...', sentTg: 'به پی‌وی تلگرام ارسال شد', sendTgErr: 'خطا در ارسال', openFromBotErr: 'برای ارسال آهنگ، مینی‌اپ را از داخل ربات تلگرام باز کنید', connErr: 'خطای اتصال',
      themeChanged: 'پوسته تغییر یافت', playerModeChanged: 'حالت نمایش پلیر تغییر یافت', langChanged: 'زبان به فارسی تغییر یافت',
      selectedCount: '{n} انتخاب شده', songsCount: '{n} آهنگ', songSingle: '۱ آهنگ', plNamePrompt: 'نام پلی‌لیست را وارد کنید', refreshing: 'در حال بروزرسانی...',
      channelGateName: 'کانال رسمی Grove Music', joinChannelMsg: 'برای دسترسی کامل به کتابخانه موزیک و امکانات ابری، در کانال رسمی عضو شوید.', joinChannelBtn: 'عضویت در کانال تلگرام', checkJoinBtn: 'تأیید عضویت و ورود', notMemberYet: 'عضویت شما در کانال @Grove_street_music هنوز تأیید نشده است.',
      accessMember: 'عضو کامل', accessGuest: 'پیش‌نمایش {used}/{limit}', accessChecking: 'در حال بررسی...', accessError: 'خطای موقت تأیید', retry: 'تلاش مجدد', continuePreview: 'ادامه در حالت پیش‌نمایش',
      previewLimitGateReason: 'سهمیه ۳ آهنگ کامل روزانه در حالت مهمان به پایان رسید. برای پخش نامحدود عضو کانال شوید!',
      featureGateReason: 'این قابلیت (ذخیره ابری، پلی‌لیست، کپی یا آپلود) مخصوص اعضای کانال است. بعد از عضویت، کار شما خودکار ادامه پیدا می‌کند.',
      dailyMixTitle: 'GROVE DAILY MIX', dailyMixSubtitle: 'پلی‌لیست اختصاصی شما، هر روز تازه می‌شود', dailyMixTaste: 'ساخته‌شده بر اساس سلیقه شنیداری شما', dailyMixRefresh: 'ساخت میکس تازه', dailyMixRefreshed: 'میکس روزانه تازه‌سازی شد', dailyMixNotify: 'اعلان روزانه میکس جدید', dailyMixNotifyOn: 'اعلان میکس روزانه فعال شد', dailyMixNotifyOff: 'اعلان میکس روزانه خاموش شد',
      plPrivate: 'خصوصی', plPublic: 'عمومی', makePublic: 'عمومی کردن پلی‌لیست', makePrivate: 'خصوصی کردن پلی‌لیست', sharePlaylist: 'اشتراک‌گذاری', regenerateLink: 'ساخت لینک جدید', linkRegenerated: 'لینک اشتراک جدید ساخته شد', copyToLibrary: 'افزودن به کتابخانه من', playlistCopied: 'پلی‌لیست به کتابخانه شما اضافه شد', plNewPlaylistBtn: 'پلی‌لیست جدید',
      plDiscoverTitle: 'کشف پلی‌لیست‌های عمومی', discPopular: 'محبوب‌ترین‌ها', discRecent: 'تازه اشتراک‌گذاری‌شده', discMostPlayed: 'پربازدیدترین', discFeatured: 'برگزیده', plSynced: 'پلی‌لیست‌ها با فضای ابری همگام شدند',
      lyricsFullscreen: 'تمام‌صفحه متن آهنگ', guideTitle: 'راهنمای برنامه', guideSkip: 'رد کردن', guideNext: 'بعدی', guideDone: 'فهمیدم',
      guideSlides: [
        {
          title: 'پخش حرفه‌ای و کش آفلاین',
          desc: 'همه آهنگ‌های کانال با کیفیت بالا و سریع در اختیار شماست؛ همراه با پخش‌کننده سه‌حالته زیبا.',
          points: ['۳ حالت نمایش پلیر: گوی بیس‌محور، گرامافون و کاور شیشه‌ای', 'ذخیره خودکار آهنگ‌ها برای پخش بدون مصرف اینترنت', 'ارسال مستقیم هر آهنگ به پی‌وی تلگرام یا اشتراک‌گذاری لینک']
        },
        {
          title: 'متن همگام + ترجمه هوشمند',
          desc: 'هنگام پخش، خط‌به‌خط متن آهنگ دقیقاً همزمان با صدا پیش می‌رود و با لمس هر خط به همان لحظه می‌روید.',
          points: ['ترجمه خودکار متن آهنگ به فارسی و زبان‌های دیگر', 'اسکرول هوشمند و خودکار متن دقیقاً همگام با پیشرفت آهنگ', 'تنظیم زبان مبدا و مقصد ترجمه در بخش تنظیمات']
        },
        {
          title: 'پلی‌لیست‌ها و «آهنگ‌های من»',
          desc: 'آهنگ‌های مورد علاقه‌تان را دسته‌بندی کنید و حتی موزیک‌های شخصی خودتان را آپلود کنید.',
          points: ['ساخت پلی‌لیست‌های نامحدود، صف پخش هوشمند و پخش تصادفی', 'بخش «آهنگ‌های من» برای افزودن MP3 و M4A اختصاصی خودتان', 'امکان آپلود روزانه تا ۱۰ آهنگ شخصی (MP3/M4A) با مدیریت هوشمند سهمیه']
        },
        {
          title: 'بازی ریتمیک NEON PULSE',
          desc: 'روی ریتم همان آهنگی که گوش می‌دهید بازی کنید و رکورد بزنید!',
          points: ['بازی سه‌بعدی هماهنگ با ضرب‌آهنگ موزیک در ۳ سطح سختی', '۵ پوسته نئون مختلف با تغییر رنگ زنده با کاور هر آهنگ', 'هر زمان خواستید از دکمه ؟ بالای صفحه دوباره این راهنما را ببینید']
        }
      ]
    },
    en: {
      refresh: 'Refresh', settings: 'Settings', searchPlaceholder: 'Search song, artist or genre...',
      chipAll: 'All', chipChannel: 'Channel Songs', chipExplore: 'Explore', chipFunkPhonk: 'Funk / Phonk', chipHipHopPop: 'Hip-Hop / Pop', chipRap: 'Rap', chipElectronic: 'Electronic', chipRock: 'Rock',
      sortNewest: 'Newest', sortTitle: 'Title A-Z', sortArtist: 'Artist A-Z', trackCount: '{n} tracks',
      loadNewer: '↑ Load newer tracks',
      navLib: 'Library', navFav: 'Favorites', navPl: 'Playlists', navQueue: 'Queue', navMySongs: 'My Songs',
      mySongsTitle: 'My Songs', mySongsEmptyTitle: 'No uploaded songs yet',
      mySongsEmptySub: 'Tap + to open the bot and upload MP3 or M4A tracks to your library',
      mySongsStartErr: 'Open Mini App from Telegram bot to upload songs',
      mySongsQuotaExceeded: 'Daily upload quota (10/day) reached',
      mySongsQuotaUnlimited: 'Unlimited ∞',
      favTitle: 'Favorite Songs', plTitle: 'Playlists', plPlaceholder: 'New playlist name...', plCreate: 'Create',
      queueTitle: 'Current Queue', queueSearchPlaceholder: 'Search in queue...', clearQueue: 'Clear Queue', selectAll: 'Select All', addToQueue: '+ Queue', cancel: 'Cancel', save: 'Save', delete: 'Delete', remove: 'Remove Queue',
      noTrack: 'No track selected', nowPlaying: 'Now Playing', lyrics: 'Lyrics', rhythmGame: 'Rhythm Game', fav: 'Favorite', sendTg: 'Telegram',
      shareSongTitle: 'Share Track', copyLink: 'Copy Link', linkCopied: 'Link copied', copyLinkErr: 'Could not copy link', forwardTelegram: 'Send to...', shareCaption: 'Listen on Grove Music',
      loading: 'Loading...', loadingLyrics: 'Loading lyrics...', lyricsNotFound: 'Lyrics not found 🖤', lyricsError: 'Error loading lyrics', lyricsTranslateError: 'Error translating lyrics', lyricsUnsynced: 'Timing data is unavailable for this track; lyrics are shown as plain text.',
      optLyricsTranslate: 'Lyrics Subtitle Translation', lyrSkipLabel: 'Do not translate', lyrTargetLabel: 'Translate to',
      langNone: 'None (Always)', langFa: 'Persian', langEn: 'English', langRu: 'Russian', langAr: 'Arabic',
      lyricsTranslating: 'Translating subtitles...', lyricsTranslatedBadge: 'AI Subtitles · {lang}', lyricsAlreadyInTarget: 'Lyrics are already in the target language',
      optLyricsStyle: 'Lyrics View Style', lyricsStyleGlass: 'New (Glass)', lyricsStyleGlassSub: 'Soft frosted card', lyricsStyleClassic: 'Old (Classic)', lyricsStyleClassicSub: 'Clean & lightweight', lyricsStyleChanged: 'Lyrics style updated',
      gamePaused: 'Game Paused', resumeGame: '▶ Resume Game', restartGame: '🔄 Restart', exitGame: '✕ Exit', scorePrefix: 'SCORE',
      arcadeTitle: 'NEON PULSE', playNowBtn: 'START ARCADE', diffChill: 'Chill', diffArcade: 'Arcade', diffHyper: 'Hyper',
      bestScore: 'BEST', comboLabel: 'COMBO', orbsLabel: 'ORBS', gameOverTitle: 'SHIELD SHATTERED', tryAgain: '↻ Try Again',
      backToTitle: 'Difficulty & Title', controlHint: 'Left / Right Buttons to Steer · Jump Button / Space', closeCall: 'CLOSE CALL!', overdriveReady: 'OVERDRIVE x4', jumpLabel: 'JUMP',
      songOptions: 'Song Options', playNow: 'Play Now', playNext: 'Play Next', addToQueueAction: 'Add to Queue',
      addToFav: 'Add to Favorites', removeFromFav: 'Remove from Favorites',
      addToPlaylist: 'Add to Playlist...', saveToMusic: 'Save to Music', savingMusic: 'Saving to device...', savedMusic: 'Saved to device', saveMusicErr: 'Could not save track', addToPlaylistTitle: 'Add to Playlist', removeFromPlaylist: 'Remove from Playlist', removeFromQueue: 'Remove from Queue', deleteSongGlobal: 'Delete Song', deleteSongConfirmDesc: 'This will permanently delete the song.', deleteSongsBatchDesc: 'Permanently delete {n} selected song(s)?', deletedFromDb: 'Deleted {n} song(s)', deleteDbErr: 'Could not delete song', selectSongsBtn: 'Select',
      alreadyAdded: 'Already added', newPlaylist: 'New Playlist', renamePlaylist: 'Rename', deletePlaylist: 'Delete Playlist', playlistSettings: 'Playlist Settings', playAll: 'Play All', shuffle: 'Shuffle', shuffleSub: 'Randomized playback queue',
      tabTheme: 'Theme', tabPlayer: 'Player', tabOptions: 'Options', tabLang: 'Language',
      themeViolet: 'Neon Violet (Default)', themeMidnight: 'Midnight Dark', themeNeon: 'Cyberpunk Neon', themeRose: 'Rose Gold', themeSunset: 'Sunset Glow',
      modeOrb: 'Organic Bass Orb', modeOrbSub: 'Bass-reactive ambient sphere', modeVinyl: 'Rotating Vinyl', modeVinylSub: 'Spinning LP & tonearm', modeCover: 'Cover Art', modeCoverSub: 'Frameless art & reactive particles',
      optHaptics: 'Haptic Feedback', optHq: 'HQ Audio', optAutoPlay: 'Auto Play Next', optOfflineCache: 'Smart Offline Cache', optCacheLimit: 'Max Cache Limit', cacheLimitSheetDesc: 'Choose how much device storage Smart Cache can use', unlimited: 'Unlimited', optClearCache: 'Cached Audio Storage', cacheCleared: 'Audio cache cleared', cacheLimitChanged: 'Cache limit changed to {size}', cacheEmpty: 'Audio cache is already empty', clearCacheConfirm: 'Remove all cached tracks from device storage?', savedOfflineTitle: 'Cached on device (0 data)', enabled: 'Enabled ✓', disabled: 'Off',
      confirmDeleteTitle: 'Are you sure?', confirmDeleteDesc: 'This item will be permanently deleted.',
      clearQueueDesc: 'Remove all tracks from queue?', noSongs: 'No songs found', loadError: 'Could not load songs. Tap refresh to retry.', audioLoadFailed: 'Could not load this track. Please try again.',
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
      channelGateName: 'Grove Music Official', joinChannelMsg: 'Join our official Telegram channel to unlock full playback, cloud playlists & uploads.', joinChannelBtn: 'Join Telegram Channel', checkJoinBtn: 'Verify Membership', notMemberYet: 'Your membership in @Grove_street_music has not been confirmed yet.',
      accessMember: 'Full Member', accessGuest: 'Guest {used}/{limit}', accessChecking: 'Checking...', accessError: 'Verify Error', retry: 'Retry', continuePreview: 'Continue Preview',
      previewLimitGateReason: 'You have played 3/3 free preview tracks today. Join @Grove_street_music for unlimited listening!',
      featureGateReason: 'Cloud playlists, copying, favorites sync & uploads require channel membership. Your action will resume automatically after joining.',
      dailyMixTitle: 'GROVE DAILY MIX', dailyMixSubtitle: 'Your personal soundtrack, refreshed every day', dailyMixTaste: 'Based on your listening taste', dailyMixRefresh: 'Refresh Mix', dailyMixRefreshed: 'Daily Mix refreshed', dailyMixNotify: 'Daily Mix Notification', dailyMixNotifyOn: 'Daily Mix notifications enabled', dailyMixNotifyOff: 'Daily Mix notifications turned off',
      plPrivate: 'Private', plPublic: 'Public', makePublic: 'Make Public', makePrivate: 'Make Private', sharePlaylist: 'Share', regenerateLink: 'Regenerate Share Link', linkRegenerated: 'New share link generated', copyToLibrary: 'Add to My Library', playlistCopied: 'Playlist added to your library', plNewPlaylistBtn: 'New Playlist',
      plDiscoverTitle: 'Discover Public Playlists', discPopular: 'Popular Playlists', discRecent: 'Recently Shared', discMostPlayed: 'Most Played', discFeatured: 'Featured Playlists', plSynced: 'Playlists synced to cloud',
      lyricsFullscreen: 'Fullscreen Lyrics', guideTitle: 'App Guide', guideSkip: 'Skip', guideNext: 'Next', guideDone: 'Got it',
      guideSlides: [
        {
          title: 'Smart Player & Offline Cache',
          desc: 'Stream every channel track in high quality with three reactive Liquid Glass player styles.',
          points: ['3 visual player modes: Bass Orb, Vinyl Disc, and Cover Art', 'Automatic smart offline cache for data-free playback', 'Send tracks directly to your Telegram chat or share links']
        },
        {
          title: 'Synced Lyrics & AI Subtitles',
          desc: 'Follow time-synced lyrics line by line and tap any lyric to jump straight to that moment.',
          points: ['Line-by-line subtitle translation in Persian, English, Russian & Arabic', 'Corner fullscreen button to hide controls while keeping the top track bar', 'Tap the CC button or Settings to pick target translation language']
        },
        {
          title: 'Playlists, Queue & My Songs',
          desc: 'Organize your library with custom playlists, favorites, and personal music uploads.',
          points: ['Create playlists, manage the live Queue, and shuffle any section', 'Upload up to 10 personal MP3/M4A tracks daily in My Songs', 'Use the right-edge Fast Scrubber to jump instantly through large lists']
        },
        {
          title: 'NEON PULSE Rhythm Arcade',
          desc: 'Play a 3D neon rhythm game synchronized to the track you are listening to!',
          points: ['3 difficulty modes (Chill, Arcade, Hyper) synced to track beat', '5 neon themes with dynamic ambient colors from album art', 'Reopen this guide anytime using the ? button at the top']
        }
      ]
    },
    ru: {
      refresh: 'Обновить', settings: 'Настройки', searchPlaceholder: 'Поиск трека, артиста или жанра...',
      chipAll: 'Все', chipChannel: 'Треки канала', chipExplore: 'Обзор', chipFunkPhonk: 'Фанк / Фонк', chipHipHopPop: 'Хип-хоп / Поп', chipRap: 'Рэп', chipElectronic: 'Электроника', chipRock: 'Рок',
      sortNewest: 'Сначала новые', sortTitle: 'Название A-Z', sortArtist: 'Исполнитель A-Z', trackCount: '{n} треков',
      loadNewer: '↑ Новые треки',
      navLib: 'Библиотека', navFav: 'Избранное', navPl: 'Плейлисты', navQueue: 'Очередь', navMySongs: 'Мои треки',
      mySongsTitle: 'Мои треки', mySongsEmptyTitle: 'Нет загруженных треков',
      mySongsEmptySub: 'Нажмите +, чтобы отправить MP3 или M4A боту и добавить в библиотеку',
      mySongsStartErr: 'Откройте Mini App через чат бота Telegram',
      mySongsQuotaExceeded: 'Дневной лимит (10 треков/день) исчерпан',
      mySongsQuotaUnlimited: 'Безлимит ∞',
      favTitle: 'Любимые треки', plTitle: 'Плейлисты', plPlaceholder: 'Название плейлиста...', plCreate: 'Создать',
      queueTitle: 'Текущая очередь', queueSearchPlaceholder: 'Поиск в очереди...', clearQueue: 'Очистить', selectAll: 'Выбрать все', addToQueue: '+ В очередь', cancel: 'Отмена', save: 'Сохранить', delete: 'Удалить', remove: 'Убрать',
      noTrack: 'Трек не выбран', nowPlaying: 'Сейчас играет', lyrics: 'Текст', rhythmGame: 'Ритм-игра', fav: 'Избранное', sendTg: 'Telegram',
      shareSongTitle: 'Поделиться треком', copyLink: 'Копировать ссылку', linkCopied: 'Ссылка скопирована', copyLinkErr: 'Не удалось скопировать', forwardTelegram: 'Отправить в...', shareCaption: 'Слушать в Grove Music',
      loading: 'Загрузка...', loadingLyrics: 'Загрузка текста...', lyricsNotFound: 'Текст не найден 🖤', lyricsError: 'Ошибка загрузки текста', lyricsTranslateError: 'Ошибка перевода текста', lyricsUnsynced: 'Синхронизация текста недоступна; показан обычный текст.',
      optLyricsTranslate: 'Перевод субтитров текста', lyrSkipLabel: 'Не переводить', lyrTargetLabel: 'Перевести на',
      langNone: 'Нет (всегда)', langFa: 'Персидский', langEn: 'Английский', langRu: 'Русский', langAr: 'Арабский',
      lyricsTranslating: 'Перевод субтитров...', lyricsTranslatedBadge: 'ИИ субтитры · {lang}', lyricsAlreadyInTarget: 'Текст уже на выбранном языке',
      optLyricsStyle: 'Стиль экрана текста', lyricsStyleGlass: 'Новый (Стекло)', lyricsStyleGlassSub: 'Стеклянная карточка', lyricsStyleClassic: 'Старый (Классика)', lyricsStyleClassicSub: 'Простой и лёгкий', lyricsStyleChanged: 'Стиль текста обновлён',
      gamePaused: 'Пауза', resumeGame: '▶ Продолжить', restartGame: '🔄 Заново', exitGame: '✕ Выйти', scorePrefix: 'СЧЁТ',
      arcadeTitle: 'NEON PULSE', playNowBtn: 'ИГРАТЬ', diffChill: 'Лайт', diffArcade: 'Аркада', diffHyper: 'Гипер',
      bestScore: 'РЕКОРД', comboLabel: 'КОМБО', orbsLabel: 'НОТЫ', gameOverTitle: 'ЩИТ РАЗБИТ', tryAgain: '↻ Ещё раз',
      backToTitle: 'Сложность', controlHint: 'Кнопки Влево / Вправо · Прыжок / Space · P Пауза', closeCall: 'СУПЕР ПРЫЖОК!', overdriveReady: 'OVERDRIVE x4', jumpLabel: 'ПРЫЖОК',
      songOptions: 'Опции трека', playNow: 'Играть', playNext: 'Играть следующим', addToQueueAction: 'В очередь',
      addToFav: 'В избранное', removeFromFav: 'Убрать из избранного',
      addToPlaylist: 'В плейлист...', saveToMusic: 'Сохранить в музыку', savingMusic: 'Сохранение трека...', savedMusic: 'Сохранено на устройство', saveMusicErr: 'Ошибка сохранения', addToPlaylistTitle: 'Добавить в плейлист', removeFromPlaylist: 'Удалить из плейлиста', removeFromQueue: 'Убрать из очереди', deleteSongGlobal: 'Удалить трек', deleteSongConfirmDesc: 'Трек будет удалён навсегда.', deleteSongsBatchDesc: 'Навсегда удалить {n} трек(ов)?', deletedFromDb: 'Удалено: {n}', deleteDbErr: 'Ошибка удаления', selectSongsBtn: 'Выбрать',
      alreadyAdded: 'Уже добавлено', newPlaylist: 'Новый плейлист', renamePlaylist: 'Переименовать', deletePlaylist: 'Удалить плейлист', playlistSettings: 'Настройки плейлиста', playAll: 'Играть все', shuffle: 'Перемешать', shuffleSub: 'Случайный порядок воспроизведения',
      tabTheme: 'Тема', tabPlayer: 'Плеер', tabOptions: 'Опции', tabLang: 'Язык',
      themeViolet: 'Неон фиолет', themeMidnight: 'Полночь', themeNeon: 'Киберпанк', themeRose: 'Розовое золото', themeSunset: 'Закат',
      modeOrb: 'Бас-сфера', modeOrbSub: 'Сфера с реакцией на бас', modeVinyl: 'Винил', modeVinylSub: 'Вращающийся винил и тонарм', modeCover: 'Обложка', modeCoverSub: 'Безрамочный арт и частицы',
      optHaptics: 'Виброотклик', optHq: 'Высокое качество', optAutoPlay: 'Автопереход', optOfflineCache: 'Умный офлайн-кэш', optCacheLimit: 'Лимит кэша', cacheLimitSheetDesc: 'Выберите объём памяти устройства для умного кэша', unlimited: 'Безлимитно', optClearCache: 'Кэш аудио', cacheCleared: 'Кэш аудио очищен', cacheLimitChanged: 'Лимит кэша изменен на {size}', cacheEmpty: 'Кэш пуст', clearCacheConfirm: 'Удалить все кэшированные треки с устройства?', savedOfflineTitle: 'Сохранено в кэше (без трафика)', enabled: 'Вкл ✓', disabled: 'Выкл',
      confirmDeleteTitle: 'Вы уверены?', confirmDeleteDesc: 'Это действие нельзя отменить.',
      clearQueueDesc: 'Очистить всю очередь?', noSongs: 'Треки не найдены', loadError: 'Ошибка загрузки. Нажмите обновить.', audioLoadFailed: 'Не удалось загрузить этот трек. Попробуйте ещё раз.',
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
      channelGateName: 'Официальный канал Grove Music', joinChannelMsg: 'Подпишитесь на официальный канал Telegram для безлимитного прослушивания и облачных плейлистов.', joinChannelBtn: 'Подписаться на канал', checkJoinBtn: 'Проверить подписку', notMemberYet: 'Вы ещё не подписались на канал @Grove_street_music.',
      accessMember: 'Участник', accessGuest: 'Гость {used}/{limit}', accessChecking: 'Проверка...', accessError: 'Ошибка проверки', retry: 'Повторить', continuePreview: 'Продолжить предпросмотр',
      previewLimitGateReason: 'Дневной лимит 3/3 бесплатных трека исчерпан. Подпишитесь для безлимита!',
      featureGateReason: 'Облачные плейлисты, копирование и загрузки доступны участникам канала. Действие продолжится после подписки.',
      dailyMixTitle: 'GROVE DAILY MIX', dailyMixSubtitle: 'Ваш персональный саундтрек каждый день', dailyMixTaste: 'На основе ваших вкусов', dailyMixRefresh: 'Обновить микс', dailyMixRefreshed: 'Daily Mix обновлён', dailyMixNotify: 'Уведомления Daily Mix', dailyMixNotifyOn: 'Уведомления Daily Mix включены', dailyMixNotifyOff: 'Уведомления Daily Mix выключены',
      plPrivate: 'Приватный', plPublic: 'Публичный', makePublic: 'Сделать публичным', makePrivate: 'Сделать приватным', sharePlaylist: 'Поделиться', regenerateLink: 'Обновить ссылку', linkRegenerated: 'Создана новая ссылка', copyToLibrary: 'Добавить в медиатеку', playlistCopied: 'Плейлист добавлен в вашу библиотеку', plNewPlaylistBtn: 'Новый плейлист',
      plDiscoverTitle: 'Публичные плейлисты', discPopular: 'Популярные', discRecent: 'Недавние', discMostPlayed: 'Часто слушаемые', discFeatured: 'Рекомендуемые', plSynced: 'Плейлисты синхронизированы',
      lyricsFullscreen: 'Текст на весь экран', guideTitle: 'Гид по приложению', guideSkip: 'Пропустить', guideNext: 'Далее', guideDone: 'Понятно',
      guideSlides: [
        {
          title: 'Умный плеер и офлайн-кэш',
          desc: 'Слушайте треки из канала в высоком качестве с тремя стильными режимами плеера.',
          points: ['3 режима: Бас-сфера, Винил и Обложка', 'Умный офлайн-кэш для воспроизведения без интернета', 'Отправка треков в чат Telegram и быстрые ссылки']
        },
        {
          title: 'Синхронный текст и ИИ-перевод',
          desc: 'Следите за текстом в реальном времени и нажимайте на любую строку для перемотки.',
          points: ['Построчный перевод субтитров на выбранный язык', 'Кнопка полноэкранного режима текста внизу экрана', 'Быстрая настройка языка перевода']
        },
        {
          title: 'Плейлисты и «Мои треки»',
          desc: 'Собирайте любимую музыку в плейлисты и загружайте собственные аудиофайлы.',
          points: ['Плейлисты, живая очередь и случайное перемешивание', 'Загрузка личных MP3 и M4A треков во вкладке «Мои треки»', 'Быстрый скролл по алфавиту и датам справа экрана']
        },
        {
          title: 'Ритм-игра NEON PULSE',
          desc: 'Играйте под ритм любимого трека и ставьте рекорды!',
          points: ['3 уровня сложности, синхронизированные с музыкой', '5 неоновых тем оформления', 'Открыть гид снова можно кнопкой ? наверху']
        }
      ]
    },
    ar: {
      refresh: 'تحديث', settings: 'الإعدادات', searchPlaceholder: 'ابحث عن أغنية أو فنان...',
      chipAll: 'الكل', chipChannel: 'أغاني القناة', chipExplore: 'استكشاف', chipFunkPhonk: 'فانك / فونك', chipHipHopPop: 'هيب هوب / بوب', chipRap: 'راب', chipElectronic: 'إلكترونيك', chipRock: 'روك',
      sortNewest: 'الأحدث', sortTitle: 'العنوان A-Z', sortArtist: 'الفنان A-Z', trackCount: '{n} أغنية',
      loadNewer: '↑ تحميل الأغاني الأحدث',
      navLib: 'المكتبة', navFav: 'المفضلة', navPl: 'قوائم التشغيل', navQueue: 'الانتظار', navMySongs: 'أغانيّ',
      mySongsTitle: 'أغانيّ', mySongsEmptyTitle: 'لا توجد أغاني مرفوعة بعد',
      mySongsEmptySub: 'اضغط + لفتح البوت ورفع ملفات MP3 أو M4A إلى مكتبتك',
      mySongsStartErr: 'افتح التطبيق من محادثة البوت أولاً',
      mySongsQuotaExceeded: 'تم بلوغ الحد اليومي (10 أغاني يومياً)',
      mySongsQuotaUnlimited: 'غير محدود ∞',
      favTitle: 'الأغاني المفضلة', plTitle: 'قوائم التشغيل', plPlaceholder: 'اسم القائمة الجديدة...', plCreate: 'إنشاء',
      queueTitle: 'قائمة الانتظار', queueSearchPlaceholder: 'ابحث في قائمة الانتظار...', clearQueue: 'مسح القائمة', selectAll: 'تحديد الكل', addToQueue: '+ انتظار', cancel: 'إلغاء', save: 'حفظ', delete: 'حذف', remove: 'إزالة',
      noTrack: 'لم يتم اختيار أغنية', nowPlaying: 'قيد التشغيل', lyrics: 'الكلمات', rhythmGame: 'لعبة الإيقاع', fav: 'المفضلة', sendTg: 'تيليغرام',
      shareSongTitle: 'مشاركة الأغنية', copyLink: 'نسخ الرابط', linkCopied: 'تم نسخ الرابط', copyLinkErr: 'تعذر نسخ الرابط', forwardTelegram: 'إرسال إلى...', shareCaption: 'استمع على Grove Music',
      loading: 'جارٍ التحميل...', loadingLyrics: 'جارٍ تحميل الكلمات...', lyricsNotFound: 'لم يتم العثور على الكلمات 🖤', lyricsError: 'خطأ في تحميل الكلمات', lyricsTranslateError: 'خطأ في ترجمة الكلمات', lyricsUnsynced: 'بيانات التوقيت غير متاحة؛ يتم عرض الكلمات كنص عادي.',
      optLyricsTranslate: 'ترجمة كلمات الأغنية', lyrSkipLabel: 'لا تترجم', lyrTargetLabel: 'ترجم إلى',
      langNone: 'لا شيء (دائماً)', langFa: 'الفارسية', langEn: 'الإنجليزية', langRu: 'الروسية', langAr: 'العربية',
      lyricsTranslating: 'جارٍ الترجمة الذكية...', lyricsTranslatedBadge: 'ترجمة ذكية · {lang}', lyricsAlreadyInTarget: 'الكلمات بالفعل باللغة المطلوبة',
      optLyricsStyle: 'نمط عرض الكلمات', lyricsStyleGlass: 'الجديد (زجاجي)', lyricsStyleGlassSub: 'بطاقة زجاجية وتأثير سينمائي', lyricsStyleClassic: 'القديم (كلاسيكي)', lyricsStyleClassicSub: 'بسيط وخفيف', lyricsStyleChanged: 'تم تحديث نمط عرض الكلمات',
      gamePaused: 'إيقاف مؤقت', resumeGame: '▶ متابعة', restartGame: '🔄 إعادة', exitGame: '✕ خروج', scorePrefix: 'النقاط',
      arcadeTitle: 'NEON PULSE', playNowBtn: 'ابدأ اللعب', diffChill: 'هادئ', diffArcade: 'أركيد', diffHyper: 'سريع',
      bestScore: 'الأفضل', comboLabel: 'كومبو', orbsLabel: 'النوتات', gameOverTitle: 'تحطم الدرع', tryAgain: '↻ حاول مجدداً',
      backToTitle: 'تغيير الصعوبة', controlHint: 'أزرار اليسار واليمين للتحرك · زر القفز أو Space', closeCall: 'قفزة رائعة!', overdriveReady: 'OVERDRIVE x4', jumpLabel: 'قفز',
      songOptions: 'خيارات الأغنية', playNow: 'تشغيل الآن', playNext: 'تشغيل تالياً', addToQueueAction: 'إضافة للانتظار',
      addToFav: 'إضافة للمفضلة', removeFromFav: 'إزالة من المفضلة',
      addToPlaylist: 'إضافة إلى قائمة...', saveToMusic: 'حفظ في الجهاز', savingMusic: 'جارٍ حفظ الأغنية...', savedMusic: 'تم الحفظ في الجهاز', saveMusicErr: 'تعذر حفظ الأغنية', addToPlaylistTitle: 'إضافة إلى قائمة التشغيل', removeFromPlaylist: 'إزالة من القائمة', removeFromQueue: 'إزالة من الانتظار', deleteSongGlobal: 'حذف الأغنية نهائياً', deleteSongConfirmDesc: 'سيتم حذف هذه الأغنية نهائياً.', deleteSongsBatchDesc: 'حذف {n} أغنية نهائياً؟', deletedFromDb: 'تم حذف {n} أغنية', deleteDbErr: 'فشل الحذف', selectSongsBtn: 'تحديد',
      alreadyAdded: 'مضاف بالفعل', newPlaylist: 'قائمة جديدة', renamePlaylist: 'إعادة تسمية', deletePlaylist: 'حذف القائمة', playlistSettings: 'إعدادات القائمة', playAll: 'تشغيل الكل', shuffle: 'تشغيل عشوائي', shuffleSub: 'تم تفعيل التشغيل العشوائي',
      tabTheme: 'السمة', tabPlayer: 'المشغل', tabOptions: 'خيارات', tabLang: 'اللغة',
      themeViolet: 'بنفسجي نيون', themeMidnight: 'أزرق داكن', themeNeon: 'سايبر بانك', themeRose: 'ذهبي وردي', themeSunset: 'غروب دافئ',
      modeOrb: 'كرة الإيقاع', modeOrbSub: 'كرة متفاعلة مع الإيقاع', modeVinyl: 'اسطوانة فينيل', modeVinylSub: 'أسطوانة دوارة مع ذراع', modeCover: 'غلاف الألبوم', modeCoverSub: 'تصميم بدون إطار مع جزيئات',
      optHaptics: 'الاهتزاز', optHq: 'جودة عالية', optAutoPlay: 'تشغيل تلقائي', optOfflineCache: 'التخزين المؤقت الذكي', optCacheLimit: 'حد الذاكرة المؤقتة', cacheLimitSheetDesc: 'اختر مساحة التخزين المسموحة لحفظ الأغاني تلقائياً', unlimited: 'غير محدود', optClearCache: 'ذاكرة الأغاني المخزنة', cacheCleared: 'تم مسح الذاكرة المؤقتة', cacheLimitChanged: 'تم تغيير حد الذاكرة إلى {size}', cacheEmpty: 'الذاكرة المؤقتة فارغة', clearCacheConfirm: 'هل تريد حذف جميع الأغاني المخزنة مؤقتاً من الجهاز؟', savedOfflineTitle: 'مخزنة على الجهاز (بدون إنترنت)', enabled: 'مفعل ✓', disabled: 'معطل',
      confirmDeleteTitle: 'هل أنت متأكد؟', confirmDeleteDesc: 'سيتم حذف هذا العنصر نهائياً.',
      clearQueueDesc: 'إزالة كل الأغاني من القائمة؟', noSongs: 'لا توجد أغاني', loadError: 'تعذر التحميل. اضغط تحديث.', audioLoadFailed: 'تعذر تحميل هذه الأغنية. يرجى المحاولة مجدداً.',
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
      channelGateName: 'قناة Grove Music الرسمية', joinChannelMsg: 'انضم إلى قناة تيليغرام الرسمية لفتح الاستماع غير المحدود وقوائم التشغيل السحابية.', joinChannelBtn: 'الانضمام إلى القناة', checkJoinBtn: 'تأكيد العضوية والمتابعة', notMemberYet: 'لم يتم تأكيد انضمامك إلى قناة @Grove_street_music بعد.',
      accessMember: 'عضو كامل', accessGuest: 'معاينة {used}/{limit}', accessChecking: 'جارٍ التحقق...', accessError: 'خطأ مؤقت', retry: 'إعادة المحاولة', continuePreview: 'متابعة المعاينة',
      previewLimitGateReason: 'انتهت الحصة اليومية (3/3 أغاني) لوضع الضيف. انضم للقناة للاستماع بلا حدود!',
      featureGateReason: 'القوائم السحابية والنسخ والرفع تتطلب الاشتراك في القناة. سيتم إكمال طلبك تلقائياً بعد الانضمام.',
      dailyMixTitle: 'GROVE DAILY MIX', dailyMixSubtitle: 'موسيقاك المخصصة، تتجدد كل يوم', dailyMixTaste: 'مبني على ذوقك في الاستماع', dailyMixRefresh: 'تحديث المكس', dailyMixRefreshed: 'تم تحديث Daily Mix', dailyMixNotify: 'إشعارات Daily Mix اليومية', dailyMixNotifyOn: 'تم تفعيل إشعارات Daily Mix', dailyMixNotifyOff: 'تم إيقاف إشعارات Daily Mix',
      plPrivate: 'خاص', plPublic: 'عام', makePublic: 'جعله عاماً', makePrivate: 'جعله خاصاً', sharePlaylist: 'مشاركة', regenerateLink: 'إنشاء رابط جديد', linkRegenerated: 'تم إنشاء رابط جديد', copyToLibrary: 'إضافة إلى مكتبتي', playlistCopied: 'تمت إضافة القائمة إلى مكتبتك', plNewPlaylistBtn: 'قائمة جديدة',
      plDiscoverTitle: 'اكتشف القوائم العامة', discPopular: 'الأكثر شعبية', discRecent: 'المشاركة حديثاً', discMostPlayed: 'الأكثر تشغيلاً', discFeatured: 'المميزة', plSynced: 'تمت مزامنة القوائم سحابياً',
      lyricsFullscreen: 'ملء شاشة الكلمات', guideTitle: 'دليل التطبيق', guideSkip: 'تخطي', guideNext: 'التالي', guideDone: 'فهمت',
      guideSlides: [
        {
          title: 'مشغل ذكي وتخزين أوفلاين',
          desc: 'استمتع بجميع أغاني القناة بجودة عالية مع ثلاثة أوضاع عرض أنيقة.',
          points: ['3 أوضاع للمشغل: كرة الإيقاع، فينيل، وغلاف الألبوم', 'تخزين ذكي تلقائي للتشغيل بدون استهلاك الإنترنت', 'إرسال الأغاني مباشرة إلى محادثة تيليغرام']
        },
        {
          title: 'كلمات متزامنة وترجمة ذكية',
          desc: 'تابع كلمات الأغنية لحظة بلحظة واضغط على أي سطر للانتقال إليه فوراً.',
          points: ['ترجمة سطر بسطر للغات متعددة', 'زر ملء الشاشة في الزاوية السفلية مع بقاء الشريط العلوي', 'تخصيص لغة الترجمة من الإعدادات']
        },
        {
          title: 'قوائم التشغيل و«أغانيّ»',
          desc: 'نظّم أغانيك المفضلة وارفع ملفاتك الصوتية الخاصة بسهولة.',
          points: ['إنشاء قوائم تشغيل غير محدودة وإدارة قائمة الانتظار', 'رفع ملفات MP3 و M4A الخاصة بك يومياً في «أغانيّ»', 'شريط تمرير سريع على الحافة للتنقل الفوري']
        },
        {
          title: 'لعبة الإيقاع NEON PULSE',
          desc: 'العب على إيقاع الأغنية التي تستمع إليها وحقق أعلى النقاط!',
          points: ['3 مستويات صعوبة متزامنة مع الموسيقى', '5 سمات نيون متفاعلة مع ألوان الغلاف', 'يمكنك إعادة فتح الدليل دائماً من أيقونة ؟ في الأعلى']
        }
      ]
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
  var currentUserSig = String(urlParamsInit.get('sig') || safeStore.get('gm_sig', '') || '').trim();
  function getTgInitDataString() {
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if (!initStr && window.location && window.location.hash && window.location.hash.indexOf('tgWebAppData=') !== -1) {
      try {
        var hp = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        initStr = hp.get('tgWebAppData') || '';
      } catch (e) {}
    }
    return initStr;
  }
  function resolveClientUserId() {
    var uid = (TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.id) ? String(TG.initDataUnsafe.user.id) : '';
    var initRaw = getTgInitDataString();
    if (!uid && initRaw) {
      try {
        var ip = new URLSearchParams(initRaw);
        var ur = ip.get('user');
        if (ur) {
          var parsedU = JSON.parse(ur);
          if (parsedU && parsedU.id) uid = String(parsedU.id);
        }
      } catch (err) {}
    }
    var qUid = String(urlParamsInit.get('uid') || urlParamsInit.get('userId') || '').trim();
    var qSig = String(urlParamsInit.get('sig') || '').trim();
    if (qUid && qUid !== 'guest') {
      safeStore.set('gm_uid', qUid);
      if (qSig) {
        currentUserSig = qSig;
        safeStore.set('gm_sig', qSig);
      }
      if (!uid) uid = qUid;
    }
    if (!uid) {
      var storedUid = String(safeStore.get('gm_uid', '') || '').trim();
      if (storedUid && storedUid !== 'guest') uid = storedUid;
    }
    if (uid && uid !== 'guest') safeStore.set('gm_uid', uid);
    return uid || 'guest';
  }
  var currentUserId = resolveClientUserId();
  var currentGuestToken = String(safeStore.get('gm_guest_token', '') || '').trim();
  function saveGuestToken(tok) {
    var clean = String(tok || '').trim();
    if (!clean) return;
    currentGuestToken = clean;
    safeStore.set('gm_guest_token', clean);
  }
  function buildAuthHeaders(extra) {
    currentUserId = resolveClientUserId();
    var h = Object.assign({}, extra || {});
    var initStr = getTgInitDataString();
    if (initStr) h['x-telegram-init-data'] = initStr;
    if (currentUserId && currentUserId !== 'guest') h['x-gm-uid'] = currentUserId;
    if (currentUserSig) h['x-gm-sig'] = currentUserSig;
    if (currentGuestToken) h['x-gm-guest'] = currentGuestToken;
    return h;
  }

  var sectionSortRules = typeof __createSectionSortRules === 'function'
    ? __createSectionSortRules()
    : { normalizeSortMode: function (m) { return (m === 'title' || m === 'artist') ? m : 'newest'; }, sortSongsList: function (l) { return Array.isArray(l) ? l.slice() : []; } };
  var playbackQueueRules = typeof __createPlaybackQueueRules === 'function'
    ? __createPlaybackQueueRules()
    : null;

  var state = {
    songs: [], page: 0, limit: 20, hasMore: true, loading: false, genre: 'channel', query: '', lastLibraryFetchKey: '',
    libraryTotal: 0, libraryOffset: 0, libraryIndex: [], libraryIndexKey: '', bulkMigBuckets: new Set(), scrubbingActive: false,
    mySongs: [], mySongsLoaded: false, mySongsLoading: false, mySongsQuota: { used: 0, limit: 10, remaining: 10, isAdmin: false },
    sort: sectionSortRules.normalizeSortMode(safeStore.get('gm_sort', 'newest')),
    favSort: sectionSortRules.normalizeSortMode(safeStore.get('gm_fav_sort', 'newest')),
    mySongsSort: sectionSortRules.normalizeSortMode(safeStore.get('gm_mysongs_sort', 'newest')),
    plDetailSort: sectionSortRules.normalizeSortMode(safeStore.get('gm_pl_sort', 'newest')),
    currentSong: null, isPlaying: false, showRemaining: false,
    favorites: safeParse(safeStore.get('gm_favorites'), []),
    playlists: safeParse(safeStore.get('gm_playlists'), []),
    queue: safeParse(safeStore.get('gm_queue'), []),
    priorityQueue: [],
    sectionQueue: [],
    sectionIndex: -1,
    sectionSource: '',
    playingFromPriority: false,
    playbackPool: [],
    playbackPoolIndex: -1,
    shuffleOrder: [],
    shufflePos: -1,
    queueIndex: -1, shuffle: false, repeat: false,
    theme: safeStore.get('gm_theme', 'violet'),
    playerMode: safeStore.get('gm_player_mode', 'orb'),
    haptics: safeStore.get('gm_haptics', 'true') !== 'false',
    hqAudio: safeStore.get('gm_hq', 'true') !== 'false',
    autoPlay: safeStore.get('gm_autoplay_v2', 'true') !== 'false',
    offlineCache: safeStore.get('gm_offline_cache', 'true') !== 'false',
    cacheLimitMb: (typeof __createAudioCacheRules === 'function' ? __createAudioCacheRules().parseCacheLimitStorage(safeStore.get('gm_cache_limit_mb', '250')) : 250),
    lyricsTranslateEnabled: safeStore.get('gm_lyr_tr_on', 'false') === 'true',
    lyricsStyle: safeStore.get('gm_lyrics_style', 'glass') === 'classic' ? 'classic' : 'glass',
    lyricsSkipLang: safeStore.get('gm_lyr_tr_skip', 'fa') || 'fa',
    lyricsTargetLang: safeStore.get('gm_lyr_tr_target', 'fa') || 'fa',
    lyricsTranslations: [], lyricsTranslatedKey: '', lyricsTranslating: false,
    activeTab: 'tabLibrary', openPlaylistId: null,
    lyrics: [], lyricsRawPlain: '', lyricsActiveIndex: -1, lyricsLoadedForSongId: null, lyricsLoadedDuration: 0, lyricsUserScrollUntil: 0, lyricsSeekLockUntil: 0,
    selectedSongs: new Set(), selectMode: false, selectedPlaylists: new Set(), plSelectMode: false,
    sheetTargetSong: null, sheetSourcePlaylistId: null, shareTargetSong: null, queueSearch: '',
    dialogCallback: null, promptCallback: null, playerOpen: false, lastLyricsState: 'empty',
    isAdmin: false, channelChecked: false, isMember: false,
    accessState: 'checking',
    guestPreview: { used: 0, limit: 3, remaining: 3 },
    pendingGateAction: null,
    gateReasonKey: '',
    dailyMix: null,
    dailyMixLoading: false,
    dailyMixNotify: false,
    sharedPlaylist: null,
    discoverPlaylists: null,
    discoverCat: 'popular',
    playlistsSyncedUid: '',
    favoritesSyncedUid: '',
    shareTargetPlaylistId: null,
    lastPlayedMeta: null
  };
  if (Array.isArray(state.queue) && state.queue.length > 0) {
    state.sectionQueue = state.queue.slice();
  }
  var _mySongsHydratedUid = '';
  function getMySongsSnapKey(uid) {
    return 'gm_mysongs_snap_v1:' + String(uid || currentUserId || 'guest');
  }
  function saveMySongsSnapshotSync() {
    try {
      var uidStr = String(currentUserId || 'guest');
      if (!uidStr || uidStr === 'guest') return;
      safeStore.set(getMySongsSnapKey(uidStr), JSON.stringify({
        songs: Array.isArray(state.mySongs) ? state.mySongs : [],
        quota: state.mySongsQuota || null,
        savedAt: Date.now()
      }));
    } catch (e) {}
  }
  function hydrateMySongsSnapshotSync() {
    try {
      var uidStr = String(currentUserId || 'guest');
      if (!uidStr || uidStr === 'guest') return false;
      if (_mySongsHydratedUid === uidStr && state.mySongsLoaded) return true;
      var raw = safeStore.get(getMySongsSnapKey(uidStr), '');
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.songs)) return false;
      state.mySongs = parsed.songs;
      if (parsed.quota) state.mySongsQuota = parsed.quota;
      state.mySongsLoaded = true;
      _mySongsHydratedUid = uidStr;
      return true;
    } catch (e) {
      return false;
    }
  }
  hydrateMySongsSnapshotSync();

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
    [
      { labelId: 'sortBtnLabel', popupId: 'sortPopup', mode: state.sort },
      { labelId: 'favSortBtnLabel', popupId: 'favSortPopup', mode: state.favSort },
      { labelId: 'mySongsSortBtnLabel', popupId: 'mySongsSortPopup', mode: state.mySongsSort },
      { labelId: 'plDetailSortBtnLabel', popupId: 'plDetailSortPopup', mode: state.plDetailSort }
    ].forEach(function (cfg) {
      var sKey = cfg.mode === 'title' ? 'sortTitle' : cfg.mode === 'artist' ? 'sortArtist' : 'sortNewest';
      var sLbl = document.getElementById(cfg.labelId);
      if (sLbl) sLbl.textContent = t(sKey);
      var pop = document.getElementById(cfg.popupId);
      if (pop) {
        pop.querySelectorAll('.sort-option').forEach(function (opt) {
          var isAct = opt.getAttribute('data-sort') === cfg.mode;
          opt.classList.toggle('active', isAct);
          var chk = opt.querySelector('.sort-check');
          if (chk) chk.textContent = isAct ? '✓' : '';
        });
      }
    });
    updateLibraryCount();
    updateOptionsLabels();
    renderFavoritesTab();
    renderPlaylistsTab();
    renderQueueTab();
    if (typeof renderMySongsTab === 'function') renderMySongsTab();
    if (state.openPlaylistId) renderPlaylistDetail();
    if (typeof updateAccessStatusPill === 'function') updateAccessStatusPill();
    if (typeof renderDailyMixHeroCard === 'function') renderDailyMixHeroCard();
    if (typeof renderDiscoverySection === 'function') renderDiscoverySection();
    if (state.sharedPlaylist && typeof renderSharedPlaylistView === 'function') renderSharedPlaylistView();
    if (state.dailyMix && document.getElementById('dailyMixView') && document.getElementById('dailyMixView').classList.contains('open') && typeof renderDailyMixView === 'function') renderDailyMixView();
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

  function updateLibraryCount() {}

  function updateOptionsLabels() {
    var hEl = document.getElementById('hapticsStatus');
    var hqEl = document.getElementById('hqStatus');
    var apEl = document.getElementById('autoPlayStatus');
    var ocEl = document.getElementById('offlineCacheStatus');
    var dmnEl = document.getElementById('dailyMixNotifyStatus');
    var dmToggleBtn = document.getElementById('dmNotifyToggleBtn');
    var clEl = document.getElementById('cacheLimitStatus');
    var ltStatusEl = document.getElementById('lyricsTranslateStatus');
    var ltPanelEl = document.getElementById('lyricsTranslatePanel');
    var ltSkipLabelEl = document.getElementById('lyricsSkipLangLabel');
    var ltTargetLabelEl = document.getElementById('lyricsTargetLangLabel');
    var lyrLangNameKeys = { none: 'langNone', fa: 'langFa', en: 'langEn', ru: 'langRu', ar: 'langAr' };
    if (hEl) hEl.textContent = state.haptics ? t('enabled') : t('disabled');
    if (hqEl) hqEl.textContent = state.hqAudio ? t('enabled') : t('disabled');
    if (apEl) apEl.textContent = state.autoPlay ? t('enabled') : t('disabled');
    if (ocEl) ocEl.textContent = state.offlineCache ? t('enabled') : t('disabled');
    if (dmnEl) dmnEl.textContent = state.dailyMixNotify ? t('enabled') : t('disabled');
    if (dmToggleBtn) dmToggleBtn.classList.toggle('active', Boolean(state.dailyMixNotify));
    if (ltStatusEl) ltStatusEl.textContent = state.lyricsTranslateEnabled ? t('enabled') : t('disabled');
    if (ltPanelEl) ltPanelEl.classList.toggle('open', Boolean(state.lyricsTranslateEnabled));
    var ltTopBtn = document.getElementById('lyricsTranslateToggleBtn');
    if (ltTopBtn) {
      ltTopBtn.classList.toggle('active', Boolean(state.lyricsTranslateEnabled));
      ltTopBtn.setAttribute('aria-pressed', state.lyricsTranslateEnabled ? 'true' : 'false');
    }
    if (ltSkipLabelEl) ltSkipLabelEl.textContent = t(lyrLangNameKeys[state.lyricsSkipLang || 'none'] || 'langNone');
    if (ltTargetLabelEl) ltTargetLabelEl.textContent = t(lyrLangNameKeys[state.lyricsTargetLang || 'fa'] || 'langFa');
    if (clEl && audioCacheRules) {
      clEl.textContent = audioCacheRules.formatCacheLimitLabel(state.cacheLimitMb, t('unlimited'));
    }
    var lyrStyleStatusEl = document.getElementById('lyricsStyleStatus');
    if (lyrStyleStatusEl) {
      lyrStyleStatusEl.textContent = t(state.lyricsStyle === 'classic' ? 'lyricsStyleClassic' : 'lyricsStyleGlass');
    }
    var previewTranslations = {
      fa: { text: 'شب که می‌شه، گریه می‌کنم', dir: 'rtl' },
      en: { text: 'And at night I cry', dir: 'ltr' },
      ru: { text: 'И ночью я плачу', dir: 'ltr' },
      ar: { text: 'وفي الليل أبكي', dir: 'rtl' }
    };
    var activeTargetKey = previewTranslations[state.lyricsTargetLang] ? state.lyricsTargetLang : 'fa';
    var activePreviewTr = previewTranslations[activeTargetKey];
    document.querySelectorAll('#optLyricsStyleCard .lsp-sub').forEach(function (subEl) {
      subEl.textContent = activePreviewTr.text;
      subEl.dir = activePreviewTr.dir;
      subEl.style.direction = activePreviewTr.dir;
      subEl.classList.toggle('is-off', !state.lyricsTranslateEnabled);
    });
    document.querySelectorAll('#optLyricsStyleCard .lyrics-style-option').forEach(function (optBtn) {
      var act = optBtn.getAttribute('data-lyrics-style') === state.lyricsStyle;
      optBtn.classList.toggle('selected', act);
      optBtn.setAttribute('aria-pressed', act ? 'true' : 'false');
      var m = optBtn.querySelector('.row-mark');
      if (m) m.textContent = act ? '✓' : '';
    });
    if (typeof updateAudioCacheStatsUI === 'function') updateAudioCacheStatsUI();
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

  function applyLyricsStyle(styleName) {
    var nextStyle = styleName === 'classic' ? 'classic' : 'glass';
    state.lyricsStyle = nextStyle;
    safeStore.set('gm_lyrics_style', nextStyle);
    var lyrViewEl = document.getElementById('lyricsView');
    if (lyrViewEl) {
      lyrViewEl.classList.toggle('lyrics-style-classic', nextStyle === 'classic');
    }
    updateOptionsLabels();
    if (lyrViewEl && lyrViewEl.classList.contains('open') && typeof syncLyricsAnchorPadding === 'function') {
      requestAnimationFrame(function () {
        syncLyricsAnchorPadding();
        var activeBtn = lyricsContentEl ? lyricsContentEl.querySelector('button.lyrics-line.active') : null;
        if (activeBtn && state.lastLyricsState === 'synced' && typeof scrollLyricToCenter === 'function') {
          scrollLyricToCenter(activeBtn, true);
        }
      });
    }
  }

  function applyTheme(themeName) {
    var nextTheme = normalizeThemeName(themeName);
    var pal = THEME_PALETTES[nextTheme] || THEME_PALETTES.violet;
    var prevDefaultCover = DEFAULT_COVER;
    state.theme = nextTheme;
    safeStore.set('gm_theme', nextTheme);
    document.body.setAttribute('data-theme', nextTheme);

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', pal.header);
    if (TG) {
      try { if (typeof TG.setHeaderColor === 'function') TG.setHeaderColor(pal.header); } catch (eH) {}
      try { if (typeof TG.setBackgroundColor === 'function') TG.setBackgroundColor(pal.bg); } catch (eB) {}
    }

    DEFAULT_COVER = buildThemeDefaultCover(nextTheme);
    document.querySelectorAll('img').forEach(function (imgEl) {
      var attrSrc = imgEl.getAttribute('src') || '';
      var curSrc = imgEl.src || '';
      if ((prevDefaultCover && (attrSrc === prevDefaultCover || curSrc === prevDefaultCover)) || isDefaultCoverSrc(attrSrc) || isDefaultCoverSrc(curSrc)) {
        imgEl.src = DEFAULT_COVER;
        imgEl.classList.add('loaded');
      }
      if (imgEl.dataset && imgEl.dataset.rawCoverSrc && isDefaultCoverSrc(imgEl.dataset.rawCoverSrc)) {
        imgEl.dataset.rawCoverSrc = DEFAULT_COVER;
      }
    });

    var fpEl = document.getElementById('fullPlayer');
    var fpC1 = fpEl ? fpEl.style.getPropertyValue('--fp-c1').trim() : '';
    if (!fpC1 || fpC1.indexOf('var(') === 0 || (typeof paletteIsCoverDerived !== 'undefined' && !paletteIsCoverDerived)) {
      if (typeof setLiquidColors === 'function') {
        var themeCols = typeof getThemeLiquidColors === 'function' ? getThemeLiquidColors(nextTheme) : [pal.primary, pal.accent, pal.cyan];
        setLiquidColors(themeCols[0], themeCols[1], themeCols[2], false);
      }
    }
    updateOptionsLabels();
  }

  async function syncLangFromServer() {
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr) return;
    try {
      var q = '/api/app/lang?userId=' + encodeURIComponent(currentUserId) +
        (currentUserSig ? ('&sig=' + encodeURIComponent(currentUserSig)) : '') +
        (initStr ? ('&initData=' + encodeURIComponent(initStr)) : '');
      var res = await fetch(q, { cache: 'no-store', headers: buildAuthHeaders() });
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
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          userId: currentUserId,
          uid: currentUserId,
          sig: currentUserSig,
          initData: (TG && TG.initData) || '',
          lang: langCode
        })
      });
    } catch (e) {}
  }

  /* Unified Modal / Sheet / Overlay Stack & BackButton Close Manager (Req #20 & #22) */
  var overlayStack = [];
  var lastTgBackVisible = null;
  var _tgBackTimer = 0;
  function syncTgBackButton() {
    if (!TG || !TG.BackButton) return;
    var nextVisible = overlayStack.length > 0;
    if (nextVisible === lastTgBackVisible) return;
    lastTgBackVisible = nextVisible;
    if (_tgBackTimer) clearTimeout(_tgBackTimer);
    _tgBackTimer = setTimeout(function () {
      _tgBackTimer = 0;
      try {
        if (lastTgBackVisible) TG.BackButton.show();
        else TG.BackButton.hide();
      } catch (e) {}
    }, 70);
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
      var openPopups = document.querySelectorAll('.sort-popup.open');
      if (openPopups.length > 0) {
        openPopups.forEach(function (sp) { sp.classList.remove('open'); });
        document.querySelectorAll('.sort-btn[aria-expanded="true"]').forEach(function (sb) {
          sb.setAttribute('aria-expanded', 'false');
        });
        return;
      }
      closeTopOverlay();
    }
  });

  var sheetResetMap = new Map();

  function openSheet(sheetId) {
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    overlay.classList.remove('dragging');
    overlay.style.opacity = '';
    overlay.style.backgroundColor = '';
    if (body) {
      body.classList.remove('dragging');
      body.style.transform = '';
      body.style.transition = '';
    }
    overlay.classList.add('open');
    if (sheetId === 'queueSheet') document.body.classList.add('queue-sheet-open');
    pushOverlay(sheetId, function () { closeSheet(sheetId); });
  }

  function closeSheet(sheetId) {
    var resetDrag = sheetResetMap.get(sheetId);
    if (typeof resetDrag === 'function') resetDrag();
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    overlay.classList.remove('dragging');
    if (body) body.classList.remove('dragging');
    overlay.style.opacity = '';
    overlay.style.backgroundColor = '';
    if (body) {
      body.style.transform = '';
      body.style.transition = '';
    }
    overlay.classList.remove('open');
    if (sheetId === 'queueSheet') {
      document.body.classList.remove('queue-sheet-open');
      if (state.selectMode) exitSelectMode();
    }
    popOverlay(sheetId);
    // Restore page scrolling only after every overlay has closed.
    if (overlayStack.length === 0) {
      document.body.classList.remove('overlay-scroll-lock');
    }
  }

  function safeSetPointerCapture(el, pointerId) {
    if (!el || pointerId == null || typeof el.setPointerCapture !== 'function') return;
    try { el.setPointerCapture(pointerId); } catch (e) {}
  }
  function safeReleasePointerCapture(el, pointerId) {
    if (!el || pointerId == null || typeof el.releasePointerCapture !== 'function') return;
    try {
      if (typeof el.hasPointerCapture !== 'function' || el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch (e) {}
  }

  function bindSheetDragToClose(sheetId) {
    var overlay = document.getElementById(sheetId);
    if (!overlay) return;
    var body = overlay.querySelector('.sheet-body');
    if (!body) return;

    var startX = 0, startY = 0, lastY = 0, startTime = 0;
    var activePointerId = null;
    var activeCaptureEl = null;
    var armed = false, dragging = false;
    var suppressClickUntil = 0;

    function detachListeners() {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('touchmove', onTouchMove, true);
      window.removeEventListener('blur', onCancel, true);
      window.removeEventListener('touchend', onTouchEnd, true);
      window.removeEventListener('touchcancel', onCancel, true);
      if (activeCaptureEl) {
        activeCaptureEl.removeEventListener('lostpointercapture', onLostCapture);
        safeReleasePointerCapture(activeCaptureEl, activePointerId);
        activeCaptureEl = null;
      }
    }

    function clearVisualState() {
      overlay.classList.remove('dragging');
      body.classList.remove('dragging');
      body.style.transform = '';
      overlay.style.opacity = '';
      overlay.style.backgroundColor = '';
      body.style.willChange = '';
      overlay.style.willChange = '';
    }

    function resetDragState(wasMoved) {
      detachListeners();
      armed = false;
      dragging = false;
      activePointerId = null;
      clearVisualState();
      if (wasMoved && typeof flushWebViewHitTest === 'function') flushWebViewHitTest();
    }
    sheetResetMap.set(sheetId, function () { resetDragState(false); });

    overlay.addEventListener('click', function (e) {
      if (Date.now() < suppressClickUntil && (e.target === overlay || (e.target && e.target.closest && e.target.closest('.sheet-handle-zone, .sheet-header-row')))) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target === overlay) closeSheet(sheetId);
    }, true);

    function isExcludedTarget(target) {
      return !!(target && target.closest && target.closest(
        'button, input, textarea, select, a, .wavy-seeker, .queue-action-sm, .sheet-close-btn, [data-no-sheet-drag]'
      ));
    }

    function onTouchMove(e) {
      if (dragging && e.cancelable) e.preventDefault();
    }

    function onLostCapture(e) {
      if (armed) finishDrag(e, true);
    }

    function onDown(e) {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (isExcludedTarget(e.target)) return;
      var handle = e.target && e.target.closest && e.target.closest('.sheet-handle-zone, .sheet-header-row');
      if (!handle || !body.contains(handle)) return;

      resetDragState(false);
      armed = true;
      dragging = false;
      activePointerId = e.pointerId != null ? e.pointerId : null;
      activeCaptureEl = handle;
      startX = e.clientX || 0;
      startY = lastY = e.clientY || 0;
      startTime = performance.now();
      handle.addEventListener('lostpointercapture', onLostCapture);
      window.addEventListener('pointermove', onMove, { capture: true, passive: false });
      window.addEventListener('pointerup', onUp, { capture: true });
      window.addEventListener('pointercancel', onCancel, { capture: true });
      window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
      window.addEventListener('touchend', onTouchEnd, { capture: true, passive: false });
      window.addEventListener('touchcancel', onCancel, { capture: true, passive: false });
      window.addEventListener('blur', onCancel, { capture: true });
    }

    function onMove(e) {
      if (!armed || (activePointerId != null && e.pointerId != null && e.pointerId !== activePointerId)) return;
      var curY = e.clientY || 0;
      var dx = (e.clientX || 0) - startX;
      var rawDy = curY - startY;
      if (!dragging) {
        if (Math.abs(dx) > Math.abs(rawDy) + 8 && Math.abs(dx) >= 8) {
          resetDragState(false);
          return;
        }
        if (rawDy < 7) return;
        dragging = true;
        body.style.willChange = 'transform';
        overlay.style.willChange = 'opacity';
        overlay.classList.add('dragging');
        body.classList.add('dragging');
        safeSetPointerCapture(activeCaptureEl, activePointerId);
      }
      if (e.cancelable) e.preventDefault();
      lastY = curY;
      var dy = Math.max(0, lastY - startY);
      body.style.transform = 'translate3d(0, ' + dy + 'px, 0)';
      var ratio = Math.min(1, dy / Math.max(240, body.offsetHeight));
      overlay.style.opacity = String(Math.max(0.25, 1 - ratio * 0.72).toFixed(3));
    }

    function finishDrag(e, cancelled) {
      if (!armed || (e && activePointerId != null && e.pointerId != null && e.pointerId !== activePointerId)) return;
      var wasDragging = dragging;
      var dy = Math.max(0, lastY - startY);
      var dt = Math.max(1, performance.now() - startTime);
      var velocity = dy / dt;
      var threshold = Math.max(80, body.offsetHeight * 0.30);
      resetDragState(wasDragging);
      if (!wasDragging) return;
      suppressClickUntil = Date.now() + 180;
      if (!cancelled && (dy > threshold || (velocity > 0.45 && dy > 24))) {
        closeSheet(sheetId);
      }
    }

    function onUp(e) {
      if (e && activePointerId != null && e.pointerId != null && e.pointerId !== activePointerId) return;
      finishDrag(e, false);
    }
    function onCancel(e) {
      if (e && activePointerId != null && e.pointerId != null && e.pointerId !== activePointerId) return;
      finishDrag(e, true);
    }
    function onTouchEnd(e) {
      if (armed) {
        if (e.changedTouches && e.changedTouches.length > 0) lastY = e.changedTouches[0].clientY;
        finishDrag(e, false);
      }
    }

    body.addEventListener('pointerdown', onDown, { passive: false });
    body.addEventListener('dragstart', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.sheet-handle-zone, .sheet-header-row')) {
        ev.preventDefault();
      }
    });
  }
  ['dwSheet', 'settingsModal', 'cacheLimitSheet', 'playlistPickerSheet', 'promptSheet', 'plSettingsSheet', 'queueSheet', 'shareSongSheet', 'lyricsLangPickerSheet'].forEach(bindSheetDragToClose);

  /* Toast with horizontal-only swipe dismiss + optional Undo button & custom Shuffle banner (Req #4 & #23) */
  function showToast(text, icon, undoCallback, opts) {
    opts = opts || {};
    icon = icon || 'ℹ️';
    var container = document.getElementById('toastContainer');
    while (container.children.length >= 3) {
      container.removeChild(container.firstChild);
    }
    var card = document.createElement('div');
    var isShuffleVariant = opts.variant === 'shuffle';
    card.className = isShuffleVariant ? 'toast-card toast-shuffle' : 'toast-card';
    var main = document.createElement('div');
    main.className = 'toast-main';
    if (isShuffleVariant) {
      var subText = opts.subtitle ? String(opts.subtitle) : t('shuffleSub');
      main.innerHTML =
        '<span class="toast-shuffle-badge" aria-hidden="true">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>' +
        '</span>' +
        '<span class="toast-shuffle-copy">' +
          '<span class="toast-shuffle-title-row"><span class="toast-shuffle-title">' + escapeHtmlLocal(text) + '</span><span class="toast-shuffle-dot" aria-hidden="true"></span></span>' +
          '<span class="toast-shuffle-sub"><bdi dir="auto">' + escapeHtmlLocal(subText) + '</bdi></span>' +
        '</span>';
      card.appendChild(main);
      var bar = document.createElement('div');
      bar.className = 'toast-shuffle-progress';
      card.appendChild(bar);
    } else {
      main.innerHTML = '<span>' + escapeHtmlLocal(icon) + '</span><span>' + escapeHtmlLocal(text) + '</span>';
      card.appendChild(main);
    }

    var dismissed = false;
    function removeCard(dir) {
      if (dismissed) return;
      dismissed = true;
      card.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease-out';
      card.style.transform = dir ? ('translateX(' + (dir < 0 ? '-150%' : '150%') + ')') : 'translateY(-14px) scale(0.94)';
      card.style.opacity = '0';
      setTimeout(function () { if (card.parentNode) card.remove(); }, 290);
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

    var sX = 0, sY = 0, dX = 0, active = false, lockedHorizontal = false, canceled = false, toastPointerId = null;
    function onToastTouchMove(e) {
      if (active && lockedHorizontal && e.cancelable) e.preventDefault();
    }
    function onToastMove(e) {
      if (!active || canceled) return;
      if (toastPointerId != null && e.pointerId != null && e.pointerId !== toastPointerId) return;
      var dx = e.clientX - sX;
      var dy = e.clientY - sY;
      if (!lockedHorizontal) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
          canceled = true;
          detachToastListeners();
          card.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease-out';
          card.style.transform = 'translateX(0)';
          card.style.opacity = '1';
          return;
        }
        if (Math.abs(dx) > 6) {
          lockedHorizontal = true;
          safeSetPointerCapture(card, toastPointerId);
        }
      }
      if (lockedHorizontal) {
        if (e.cancelable) e.preventDefault();
        dX = dx;
        card.style.transform = 'translateX(' + dX + 'px)';
        card.style.opacity = String(Math.max(0.2, 1 - Math.abs(dX) / 160));
      }
    }
    function finishToastDrag() {
      var prevId = toastPointerId;
      detachToastListeners();
      safeReleasePointerCapture(card, prevId);
      if (!active) return;
      active = false;
      if (canceled) return;
      if (dX < -50) removeCard(-1);
      else if (dX > 50) removeCard(1);
      else {
        card.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease-out';
        card.style.transform = 'translateX(0)';
        card.style.opacity = '1';
      }
    }
    function detachToastListeners() {
      window.removeEventListener('pointermove', onToastMove, true);
      window.removeEventListener('pointerup', finishToastDrag, true);
      window.removeEventListener('pointercancel', finishToastDrag, true);
      window.removeEventListener('touchmove', onToastTouchMove, true);
      window.removeEventListener('blur', finishToastDrag, true);
      card.removeEventListener('lostpointercapture', finishToastDrag);
      toastPointerId = null;
    }
    card.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.toast-undo-btn')) return;
      sX = e.clientX;
      sY = e.clientY;
      dX = 0;
      active = true;
      lockedHorizontal = false;
      canceled = false;
      toastPointerId = e.pointerId != null ? e.pointerId : null;
      card.style.transition = 'none';
      window.addEventListener('pointermove', onToastMove, { capture: true, passive: false });
      window.addEventListener('pointerup', finishToastDrag, { capture: true });
      window.addEventListener('pointercancel', finishToastDrag, { capture: true });
      window.addEventListener('touchmove', onToastTouchMove, { capture: true, passive: false });
      window.addEventListener('blur', finishToastDrag, { capture: true });
      card.addEventListener('lostpointercapture', finishToastDrag);
    });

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
    var isStraight = Boolean(opts.straight);
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 ' + height);
    svg.setAttribute('preserveAspectRatio', isStraight ? 'none' : 'none');
    svg.setAttribute('class', 'wavy-svg');
    if (opts.fullHeight) svg.style.height = height + 'px';

    var defs = document.createElementNS(SVG_NS, 'defs');
    var grad = document.createElementNS(SVG_NS, 'linearGradient');
    grad.setAttribute('id', opts.gradId);
    grad.setAttribute('x1', '0%');
    grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%');
    grad.setAttribute('y2', '0%');
    var s1 = document.createElementNS(SVG_NS, 'stop');
    s1.setAttribute('offset', '0%');
    s1.setAttribute('stop-color', isStraight ? 'var(--primary)' : '#ffffff');
    var s2 = document.createElementNS(SVG_NS, 'stop');
    s2.setAttribute('offset', '100%');
    s2.setAttribute('stop-color', isStraight ? 'var(--accent)' : 'rgba(255,255,255,0.95)');
    grad.appendChild(s1);
    grad.appendChild(s2);
    defs.appendChild(grad);

    svg.appendChild(defs);

    var midY = height / 2;
    var bgLine = document.createElementNS(SVG_NS, 'line');
    bgLine.setAttribute('x1', '0');
    bgLine.setAttribute('y1', String(midY));
    bgLine.setAttribute('x2', '300');
    bgLine.setAttribute('y2', String(midY));
    bgLine.setAttribute('stroke', isStraight ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.22)');
    bgLine.setAttribute('stroke-width', String(isStraight ? strokeWidth : Math.max(2.4, strokeWidth - 0.6)));
    bgLine.setAttribute('stroke-linecap', 'round');
    svg.appendChild(bgLine);

    var wavePath = document.createElementNS(SVG_NS, 'path');
    wavePath.setAttribute('fill', 'none');
    wavePath.setAttribute('stroke', isStraight ? ('url(#' + opts.gradId + ')') : '#ffffff');
    wavePath.setAttribute('stroke-width', String(strokeWidth));
    wavePath.setAttribute('stroke-linecap', 'round');
    wavePath.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(wavePath);

    var thumb = null;
    if (opts.showThumb) {
      thumb = document.createElement('div');
      thumb.className = 'wavy-thumb';
    }

    hostEl.insertBefore(svg, hostEl.firstChild);
    if (thumb) hostEl.appendChild(thumb);

    var lastStaticKey = '';
    var lastThumbLeft = '';
    var lastThumbDy = '';
    var cachedHostWidth = 0;
    function refreshHostWidth() {
      cachedHostWidth = hostEl ? (hostEl.clientWidth || 0) : 0;
    }
    refreshHostWidth();
    if (thumb) thumb.style.left = '0';
    if (typeof ResizeObserver !== 'undefined' && hostEl) {
      try {
        new ResizeObserver(refreshHostWidth).observe(hostEl);
      } catch (e) {}
    } else {
      window.addEventListener('resize', refreshHostWidth);
    }
    function syncThumb(clamped, dyPx) {
      if (!thumb) return;
      var pctKey = clamped.toFixed(2);
      var dyStr = dyPx.toFixed(2);
      if (pctKey === lastThumbLeft && dyStr === lastThumbDy) return;
      lastThumbLeft = pctKey;
      lastThumbDy = dyStr;
      thumb.style.left = pctKey + '%';
      thumb.style.transform = 'translate3d(-50%, calc(-50% + ' + dyStr + 'px), 0)';
    }
    return function renderWave(percent, phase, ampScale) {
      var clamped = Math.max(0, Math.min(100, percent || 0));
      var endX = (clamped / 100) * 300;
      var effAmp = isStraight ? 0 : baseAmp * (typeof ampScale === 'number' ? ampScale : 1);
      var isFlat = isStraight || effAmp < 0.03;
      if (isFlat) {
        var staticKey = endX.toFixed(1) + ':' + (endX < 0.8 ? '0' : '1');
        if (staticKey === lastStaticKey) return;
        lastStaticKey = staticKey;
      } else {
        lastStaticKey = '';
      }

      if (endX >= 299.5) {
        bgLine.setAttribute('x1', '300');
        bgLine.setAttribute('x2', '300');
      } else {
        bgLine.setAttribute('x1', endX.toFixed(1));
        bgLine.setAttribute('x2', '300');
      }

      if (endX < 0.8) {
        wavePath.setAttribute('d', '');
        syncThumb(clamped, 0);
        return;
      }

      if (isFlat) {
        wavePath.setAttribute('d', 'M 0 ' + midY + ' L ' + endX.toFixed(1) + ' ' + midY);
        syncThumb(clamped, 0);
        return;
      }

      var step = 6;
      var freq = 0.125;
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
      syncThumb(clamped, lastY - midY);
    };
  }

  var renderPlayerWave = buildWavyWidget(document.getElementById('playerWavyHost'), { gradId: 'waveGradPlayer', height: 18, amp: 1.65, strokeWidth: 3.1, showThumb: true });
  var renderLyricsWave = buildWavyWidget(document.getElementById('lyricsWavyHost'), { gradId: 'waveGradLyrics', height: 18, amp: 1.45, strokeWidth: 2.9, showThumb: true });
  var lastMiniWavePct = -1;
  function renderMiniWave(percent) {
    var fill = document.getElementById('miniProgressFill');
    if (!fill) return;
    var clamped = Math.max(0, Math.min(100, percent || 0));
    if (Math.abs(clamped - lastMiniWavePct) < 0.08) return;
    lastMiniWavePct = clamped;
    fill.style.transform = 'scaleX(' + (clamped / 100).toFixed(4) + ')';
  }

  var currentProgressPercent = 0;
  var wavePhase = 0;
  var waveAmpScale = 0;
  var wakeVisualLoop = function () {};
  var measureCoverCanvas = function () {};

  /* Cover Palette Extraction + /api/app/art CORS proxy fallback (Req #8b) */
  var coverParticleColors = getThemeParticleFallback(state && state.theme);
  var paletteIsCoverDerived = false;
  var paletteRequestSeq = 0;
  var PALETTE_STORAGE_KEY = 'gm_cover_palettes_v1';
  var songCoverPaletteCache = new Map();
  (function hydrateSongCoverPaletteCache() {
    var saved = safeParse(safeStore.get(PALETTE_STORAGE_KEY, ''), null);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return;
    Object.keys(saved).forEach(function (k) {
      var v = saved[k];
      if (Array.isArray(v) && v.length === 3 && typeof v[0] === 'string' && typeof v[1] === 'string' && typeof v[2] === 'string' && v[0].indexOf('var(') !== 0) {
        songCoverPaletteCache.set(k, [v[0], v[1], v[2]]);
      }
    });
  })();
  function persistSongCoverPaletteCache() {
    try {
      var out = {};
      var entries = Array.from(songCoverPaletteCache.entries());
      var start = Math.max(0, entries.length - 120);
      for (var i = start; i < entries.length; i++) {
        out[entries[i][0]] = entries[i][1];
      }
      safeStore.set(PALETTE_STORAGE_KEY, JSON.stringify(out));
    } catch (e) {}
  }
  function getThemeLiquidColors(themeName) {
    var pal = THEME_PALETTES[normalizeThemeName(themeName || (state && state.theme))] || THEME_PALETTES.violet;
    return [pal.primary, pal.accent, pal.cyan || pal.accent];
  }
  function parseColorRgbTriplet(col, fallback) {
    if (!col) return fallback;
    var m = String(col).match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0];
    if (String(col).charAt(0) === '#' && col.length === 7) {
      return [
        parseInt(col.slice(1, 3), 16) || fallback[0],
        parseInt(col.slice(3, 5), 16) || fallback[1],
        parseInt(col.slice(5, 7), 16) || fallback[2]
      ];
    }
    return fallback;
  }
  function setLiquidColors(c1, c2, c3, isCoverDerived) {
    var themeDefaults = getThemeLiquidColors(state && state.theme);
    var col1 = (c1 && String(c1).indexOf('var(') !== 0) ? c1 : themeDefaults[0];
    var col2 = (c2 && String(c2).indexOf('var(') !== 0) ? c2 : themeDefaults[1];
    var col3 = (c3 && String(c3).indexOf('var(') !== 0) ? c3 : themeDefaults[2];
    paletteIsCoverDerived = Boolean(isCoverDerived);
    var fpEl = document.getElementById('fullPlayer');
    if (fpEl) {
      fpEl.style.setProperty('--fp-c1', col1);
      fpEl.style.setProperty('--fp-c2', col2);
      fpEl.style.setProperty('--fp-c3', col3);
    }
    var lyrView = document.getElementById('lyricsView');
    if (lyrView) {
      lyrView.style.setProperty('--fp-c1', col1);
      lyrView.style.setProperty('--fp-c2', col2);
      lyrView.style.setProperty('--fp-c3', col3);
    }
    var miniOrb = document.getElementById('miniOrbEl');
    if (miniOrb) {
      miniOrb.style.setProperty('--fp-c1', col1);
      miniOrb.style.setProperty('--fp-c2', col2);
      miniOrb.style.setProperty('--fp-c3', col3);
    }
    var b1 = document.getElementById('blob1');
    var b2 = document.getElementById('blob2');
    var b3 = document.getElementById('blob3');
    if (b1) b1.style.setProperty('--blob-c', col1);
    if (b2) b2.style.setProperty('--blob-c', col2);
    if (b3) b3.style.setProperty('--blob-c', col3);
    var themeRgb = getThemeParticleFallback(state && state.theme);
    coverParticleColors = [
      parseColorRgbTriplet(col1, themeRgb[0]),
      parseColorRgbTriplet(col2, themeRgb[1]),
      parseColorRgbTriplet(col3, themeRgb[2])
    ];
  }

  function sampleImagePalette(imgEl) {
    var canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 40, 40);
    var data = ctx.getImageData(0, 0, 40, 40).data;
    var buckets = [];
    var allOpaque = [];
    for (var i = 0; i < data.length; i += 16) {
      var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 100) continue;
      var sat = Math.max(r, g, b) - Math.min(r, g, b);
      var lum = r * 0.299 + g * 0.587 + b * 0.114;
      allOpaque.push({ r: r, g: g, b: b, sat: sat, lum: lum });
      if (lum < 20 || lum > 240) continue;
      buckets.push({ r: r, g: g, b: b, sat: sat, lum: lum });
    }
    var pool = buckets.length >= 3 ? buckets : allOpaque;
    if (pool.length < 3) return null;
    pool.sort(function (x, y) { return (y.sat - x.sat) || (y.lum - x.lum); });
    var p1 = pool[0];
    var p2 = pool[Math.floor(pool.length * 0.30)] || pool[1];
    var p3 = pool[Math.floor(pool.length * 0.62)] || pool[pool.length - 1];
    return [
      'rgb(' + p1.r + ',' + p1.g + ',' + p1.b + ')',
      'rgb(' + p2.r + ',' + p2.g + ',' + p2.b + ')',
      'rgb(' + p3.r + ',' + p3.g + ',' + p3.b + ')'
    ];
  }

  var smartCoverBlobUrls = new Map();
  var smartCoverInFlight = new Map();
  var SMART_CACHE_NAME = 'gm_smart_cache_v1';
  var smartAssetBytes = 0;

  function loadSmartAssetBytes() {
    var saved = parseInt(safeStore.get('gm_smart_asset_bytes', '0'), 10);
    smartAssetBytes = Number.isFinite(saved) && saved > 0 ? saved : 0;
  }
  loadSmartAssetBytes();

  function addSmartAssetBytes(delta) {
    if (!Number.isFinite(delta) || delta <= 0) return;
    smartAssetBytes += Math.round(delta);
    safeStore.set('gm_smart_asset_bytes', String(smartAssetBytes));
    if (typeof updateAudioCacheStatsUI === 'function') updateAudioCacheStatsUI();
  }

  async function openSmartCache() {
    if (typeof caches === 'undefined') return null;
    try { return await caches.open(SMART_CACHE_NAME); } catch (e) { return null; }
  }

  async function smartCacheReadJson(cacheKey, maxAgeMs) {
    if (!state.offlineCache || !cacheKey) return null;
    var cache = await openSmartCache();
    if (!cache) return null;
    try {
      var reqUrl = '/__smart_cache__/' + encodeURIComponent(cacheKey);
      var match = await cache.match(reqUrl);
      if (!match) return null;
      var payload = await match.json();
      if (!payload || typeof payload !== 'object') return null;
      if (maxAgeMs > 0 && payload._cachedAt && (Date.now() - Number(payload._cachedAt)) > maxAgeMs) {
        return null;
      }
      return payload.data;
    } catch (e) {
      return null;
    }
  }

  async function smartCacheWriteJson(cacheKey, data) {
    if (!state.offlineCache || !cacheKey || data == null) return;
    var cache = await openSmartCache();
    if (!cache) return;
    try {
      var bodyStr = JSON.stringify({ _cachedAt: Date.now(), data: data });
      var reqUrl = '/__smart_cache__/' + encodeURIComponent(cacheKey);
      var existed = await cache.match(reqUrl);
      await cache.put(reqUrl, new Response(bodyStr, {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }));
      if (!existed) addSmartAssetBytes(bodyStr.length);
    } catch (e) {}
  }

  async function smartCacheDeletePrefix(prefix) {
    var cache = await openSmartCache();
    if (!cache) return;
    try {
      var reqs = await cache.keys();
      var needle = '/__smart_cache__/' + encodeURIComponent(prefix);
      for (var i = 0; i < reqs.length; i++) {
        if (reqs[i].url && reqs[i].url.indexOf(needle) !== -1) {
          await cache.delete(reqs[i]);
        }
      }
    } catch (e) {}
  }

  async function clearAllSmartCacheStorage() {
    smartCoverBlobUrls.forEach(function (blobUrl) {
      try { URL.revokeObjectURL(blobUrl); } catch (e) {}
    });
    smartCoverBlobUrls.clear();
    smartCoverInFlight.clear();
    if (typeof songCoverPaletteCache !== 'undefined') songCoverPaletteCache.clear();
    safeStore.set('gm_cover_palettes_v1', '{}');
    smartAssetBytes = 0;
    safeStore.set('gm_smart_asset_bytes', '0');
    if (typeof resolvedCoverCache !== 'undefined') resolvedCoverCache.clear();
    if (typeof lyricsTranslateCache !== 'undefined') lyricsTranslateCache.clear();
    try {
      if (typeof caches !== 'undefined') await caches.delete(SMART_CACHE_NAME);
    } catch (e) {}
  }

  function isSmartCacheableCoverSrc(src) {
    return Boolean(src && src.indexOf('data:') !== 0 && src.indexOf('blob:') !== 0);
  }

  function getBestCoverDisplaySrc(rawSrc) {
    if (!rawSrc) return DEFAULT_COVER;
    if (smartCoverBlobUrls.has(rawSrc)) return smartCoverBlobUrls.get(rawSrc);
    return rawSrc;
  }

  function smartFetchCoverBlobUrl(rawSrc) {
    if (!isSmartCacheableCoverSrc(rawSrc)) return Promise.resolve(rawSrc || DEFAULT_COVER);
    if (smartCoverBlobUrls.has(rawSrc)) return Promise.resolve(smartCoverBlobUrls.get(rawSrc));
    if (smartCoverInFlight.has(rawSrc)) return smartCoverInFlight.get(rawSrc);

    var job = (async function () {
      var cache = state.offlineCache ? await openSmartCache() : null;
      var cacheKeyUrl = '/__smart_cover__/' + encodeURIComponent(rawSrc);
      if (cache) {
        try {
          var cachedRes = await cache.match(cacheKeyUrl);
          if (cachedRes && cachedRes.ok) {
            var cachedBlob = await cachedRes.blob();
            if (cachedBlob && cachedBlob.size > 0) {
              var cachedObjUrl = URL.createObjectURL(cachedBlob);
              smartCoverBlobUrls.set(rawSrc, cachedObjUrl);
              return cachedObjUrl;
            }
          }
        } catch (e) {}
      }
      var res = await fetch(rawSrc, { cache: 'force-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct && ct.indexOf('image/') !== 0 && ct.indexOf('octet-stream') === -1) {
        throw new Error('Not image');
      }
      var blob = await res.blob();
      if (!blob || blob.size === 0) throw new Error('Empty image');
      if (cache && state.offlineCache) {
        try {
          await cache.put(cacheKeyUrl, new Response(blob, {
            status: 200,
            headers: { 'Content-Type': blob.type || ct || 'image/jpeg' }
          }));
          addSmartAssetBytes(blob.size);
        } catch (e) {}
      }
      var objUrl = URL.createObjectURL(blob);
      smartCoverBlobUrls.set(rawSrc, objUrl);
      return objUrl;
    })().catch(function () {
      return '';
    }).finally(function () {
      smartCoverInFlight.delete(rawSrc);
    });

    smartCoverInFlight.set(rawSrc, job);
    return job;
  }

  function getSongPaletteCacheKeys(song, playerUrl, listUrl) {
    var keys = [];
    if (song) {
      var sKey = songCacheId(song);
      if (sKey) keys.push('song:' + sKey);
    }
    if (playerUrl && playerUrl.indexOf('data:') !== 0) keys.push('url:' + playerUrl);
    if (listUrl && listUrl.indexOf('data:') !== 0 && listUrl !== playerUrl) keys.push('url:' + listUrl);
    return keys;
  }

  function getCachedCoverPalette(song, playerUrl, listUrl) {
    var keys = getSongPaletteCacheKeys(song, playerUrl, listUrl);
    for (var i = 0; i < keys.length; i++) {
      var hit = songCoverPaletteCache.get(keys[i]);
      if (hit && hit.length === 3) {
        songCoverPaletteCache.delete(keys[i]);
        songCoverPaletteCache.set(keys[i], hit);
        return hit;
      }
    }
    return null;
  }

  function cacheCoverPalette(song, playerUrl, listUrl, cols) {
    if (!Array.isArray(cols) || cols.length < 3) return;
    var clean = [cols[0], cols[1], cols[2]];
    var keys = getSongPaletteCacheKeys(song, playerUrl, listUrl);
    keys.forEach(function (k) {
      if (songCoverPaletteCache.has(k)) songCoverPaletteCache.delete(k);
      songCoverPaletteCache.set(k, clean);
    });
    persistSongCoverPaletteCache();
  }

  function trySampleExistingCoverForSong(song) {
    if (!song) return null;
    var sKey = songCacheId(song);
    var candidates = [];
    ['playerCoverImg', 'miniCover', 'vinylCenterArt', 'miniVinylImg'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.dataset && el.dataset.songKey === sKey) {
        candidates.push(el);
      }
    });
    if (song.id != null) {
      var targetIdStr = String(song.id);
      var rows = document.querySelectorAll('.song-item');
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].dataset && rows[i].dataset.id === targetIdStr) {
          var rowImg = rows[i].querySelector('.song-cover img');
          if (rowImg) candidates.push(rowImg);
        }
      }
    }
    for (var j = 0; j < candidates.length; j++) {
      var img = candidates[j];
      var curSrc = (img && (img.currentSrc || img.src)) || '';
      if (!img || !img.complete || img.naturalWidth <= 0 || isDefaultCoverSrc(curSrc)) continue;
      try {
        var cols = sampleImagePalette(img);
        if (cols) return cols;
      } catch (e) {}
    }
    return null;
  }

  function extractPaletteFromCover(url, song, fallbackListUrl) {
    var seq = ++paletteRequestSeq;
    var cached = getCachedCoverPalette(song, url, fallbackListUrl);
    if (cached) {
      setLiquidColors(cached[0], cached[1], cached[2], true);
      return;
    }

    var syncCols = trySampleExistingCoverForSong(song);
    if (syncCols) {
      cacheCoverPalette(song, url, fallbackListUrl, syncCols);
      setLiquidColors(syncCols[0], syncCols[1], syncCols[2], true);
      return;
    }

    if (!url || url.indexOf('data:') === 0) {
      var themeCols = getThemeLiquidColors();
      setLiquidColors(themeCols[0], themeCols[1], themeCols[2], false);
      return;
    }

    function applyPaletteResult(cols) {
      if (seq !== paletteRequestSeq || paletteIsCoverDerived) return false;
      cacheCoverPalette(song, url, fallbackListUrl, cols);
      setLiquidColors(cols[0], cols[1], cols[2], true);
      return true;
    }

    function applyFallbackTheme() {
      if (seq !== paletteRequestSeq) return;
      var themeCols = getThemeLiquidColors();
      setLiquidColors(themeCols[0], themeCols[1], themeCols[2], false);
    }

    function sampleSrc(imgSrc, allowProxyFallback, retryListUrl) {
      if (seq !== paletteRequestSeq) return;
      var img = new Image();
      if (imgSrc.indexOf('blob:') !== 0 && imgSrc.indexOf('/') !== 0) img.crossOrigin = 'anonymous';
      img.onload = function () {
        if (seq !== paletteRequestSeq) return;
        try {
          var cols = sampleImagePalette(img);
          if (cols) {
            applyPaletteResult(cols);
            return;
          }
        } catch (err) {
          if (allowProxyFallback && /^https?:\/\//i.test(imgSrc)) {
            sampleSrc('/api/app/art?url=' + encodeURIComponent(imgSrc), false, retryListUrl);
            return;
          }
        }
        if (retryListUrl && retryListUrl !== imgSrc) {
          sampleCoverUrl(retryListUrl, '');
          return;
        }
        applyFallbackTheme();
      };
      img.onerror = function () {
        if (seq !== paletteRequestSeq) return;
        if (allowProxyFallback && /^https?:\/\//i.test(imgSrc)) {
          sampleSrc('/api/app/art?url=' + encodeURIComponent(imgSrc), false, retryListUrl);
        } else if (retryListUrl && retryListUrl !== imgSrc) {
          sampleCoverUrl(retryListUrl, '');
        } else {
          applyFallbackTheme();
        }
      };
      img.src = imgSrc;
    }

    function sampleCoverUrl(targetUrl, nextFallbackUrl) {
      if (seq !== paletteRequestSeq || !targetUrl) return;
      var cachedBlob = smartCoverBlobUrls.get(targetUrl);
      if (cachedBlob) {
        sampleSrc(cachedBlob, false, nextFallbackUrl);
        return;
      }
      if (targetUrl.indexOf('/api/app/art') === 0) {
        smartFetchCoverBlobUrl(targetUrl).then(function (blobUrl) {
          if (seq !== paletteRequestSeq) return;
          sampleSrc(blobUrl || targetUrl, false, nextFallbackUrl);
        });
        return;
      }
      sampleSrc(targetUrl, true, nextFallbackUrl);
    }

    // Reset stale palette from a previous song only after sync cache/DOM misses,
    // and attach direct onload listeners on miniCover/playerCoverImg for instant reaction.
    applyFallbackTheme();
    var targetSongKey = song ? songCacheId(song) : '';
    ['miniCover', 'playerCoverImg'].forEach(function (imgId) {
      var imgEl = document.getElementById(imgId);
      if (!imgEl) return;
      imgEl.addEventListener('load', function onCoverLoadedForPalette() {
        if (seq !== paletteRequestSeq || paletteIsCoverDerived) return;
        if (targetSongKey && imgEl.dataset && imgEl.dataset.songKey !== targetSongKey) return;
        var curSrc = imgEl.currentSrc || imgEl.src || '';
        if (!curSrc || isDefaultCoverSrc(curSrc)) return;
        try {
          var loadedCols = sampleImagePalette(imgEl);
          if (loadedCols) applyPaletteResult(loadedCols);
        } catch (e) {}
      }, { once: true });
    });

    var playerBlob = smartCoverBlobUrls.get(url);
    var listBlob = fallbackListUrl ? smartCoverBlobUrls.get(fallbackListUrl) : '';
    if (playerBlob) {
      sampleSrc(playerBlob, false, fallbackListUrl);
      return;
    }
    if (listBlob) {
      sampleSrc(listBlob, false, '');
      return;
    }
    sampleCoverUrl(url, fallbackListUrl);
  }

  function ensurePlayerPaletteReady() {
    if (!state || !state.currentSong) return;
    if (paletteIsCoverDerived) return;
    var song = state.currentSong;
    var playerUrl = resolveSongCoverRawSrc(song, 'player');
    var listUrl = resolveSongCoverRawSrc(song, 'list');
    var cached = getCachedCoverPalette(song, playerUrl, listUrl);
    if (cached) {
      setLiquidColors(cached[0], cached[1], cached[2], true);
      return;
    }
    var syncCols = trySampleExistingCoverForSong(song);
    if (syncCols) {
      cacheCoverPalette(song, playerUrl, listUrl, syncCols);
      setLiquidColors(syncCols[0], syncCols[1], syncCols[2], true);
    }
  }

  var PL_GRADIENTS = [
    'linear-gradient(135deg, #a855f7, #ec4899)',
    'linear-gradient(135deg, #3b82f6, #06b6d4)',
    'linear-gradient(135deg, #10b981, #3b82f6)',
    'linear-gradient(135deg, #f43f5e, #fb923c)',
    'linear-gradient(135deg, #8b5cf6, #06b6d4)'
  ];
  function getPlaylistGradient(name) {
    var sum = 0;
    var s = String(name || '');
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

  function updateAccessStatusPill() {
    var pill = document.getElementById('accessStatusPill');
    var lbl = document.getElementById('accessStatusLabel');
    if (!pill || !lbl) return;
    pill.classList.remove('is-member', 'is-guest', 'is-checking', 'is-error');
    if (state.accessState === 'member' || state.isMember) {
      pill.classList.add('is-member');
      lbl.textContent = t('accessMember');
    } else if (state.accessState === 'tg_unavailable') {
      pill.classList.add('is-error');
      lbl.textContent = t('accessError');
    } else if (state.accessState === 'guest_preview') {
      pill.classList.add('is-guest');
      var gp = state.guestPreview || { used: 0, limit: 3 };
      lbl.textContent = t('accessGuest', { used: Math.max(0, Number(gp.used) || 0), limit: Math.max(1, Number(gp.limit) || 3) });
    } else {
      pill.classList.add('is-checking');
      lbl.textContent = t('accessChecking');
    }
  }

  function requireMemberOrGate(reasonKey, fn) {
    if (state.isMember || state.isAdmin) {
      if (typeof fn === 'function') return fn();
      return true;
    }
    openContextualGate(reasonKey || 'featureGateReason', fn || null);
    return false;
  }

  function openContextualGate(reasonKey, pendingAction) {
    state.gateReasonKey = reasonKey || '';
    state.pendingGateAction = typeof pendingAction === 'function' ? pendingAction : null;
    if (typeof showChannelGate === 'function') showChannelGate();
  }

  function handleApiMembershipDenied(res, data, pendingAction, reasonKey) {
    if (data && data.guestToken) saveGuestToken(data.guestToken);
    if (data && data.guestPreview) {
      state.guestPreview = data.guestPreview;
      updateAccessStatusPill();
    }
    if (res && res.status === 503 && data && data.transient) {
      state.accessState = 'tg_unavailable';
      updateAccessStatusPill();
      showToast(t('accessError'), '⚠️');
      return true;
    }
    if (res && res.status === 403 && data && (data.error === 'NOT_CHANNEL_MEMBER' || data.error === 'PREVIEW_LIMIT_REACHED' || data.error === 'STREAM_AUTH_REQUIRED')) {
      var rk = reasonKey || (data.error === 'PREVIEW_LIMIT_REACHED' ? 'previewLimitGateReason' : 'featureGateReason');
      openContextualGate(rk, pendingAction || null);
      return true;
    }
    return false;
  }

  async function refreshGenreChips(opts) {
    try {
      var forceNet = Boolean(opts && opts.forceNetwork);
      var data = !forceNet ? await smartCacheReadJson('genres_v3', 120 * 1000) : null;
      if (!data) {
        var res = await fetch('/api/app/genres', { cache: 'no-store', headers: buildAuthHeaders() });
        if (res.status === 403) {
          var errData = await res.json().catch(function () { return null; });
          if (handleApiMembershipDenied(res, errData)) return;
        }
        if (!res.ok) return;
        data = await res.json();
        if (data && data.ok) smartCacheWriteJson('genres_v3', data);
      }
      if (!data || !data.ok) return;
      if (data.genresVersion) {
        var prevVer = String(safeStore.get('gm_genres_version', '') || '');
        var nextVer = String(data.genresVersion);
        if (prevVer && prevVer !== nextVer) {
          safeStore.set('gm_genres_version', nextVer);
          await smartCacheDeletePrefix('songs_v3:');
          await smartCacheDeletePrefix('songs_index_v3:');
          if (appContentBooted && state.activeTab === 'tabLibrary' && typeof fetchSongs === 'function') {
            fetchSongs(true, 0, { forceNetwork: true });
          }
        } else if (!prevVer) {
          safeStore.set('gm_genres_version', nextVer);
        }
      }
      // The five category chips are navigation destinations, not conditional
      // decorations. Keep them visible even before the first matching song arrives.
      document.querySelectorAll('#chipsBar .chip').forEach(function (ch) {
        ch.style.display = 'inline-flex';
      });
    } catch (e) {}
  }

  var MONTH_NAMES_CLIENT = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function formatTsToMonthYear(ts) {
    var num = Number(ts) || 0;
    if (num <= 1500000000) return '';
    var ms = num > 1e12 ? num : num * 1000;
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return d.getUTCFullYear() + ' ' + MONTH_NAMES_CLIENT[d.getUTCMonth()];
  }
  function formatClientSongAnchor(song, sortMode, offsetIdx) {
    if (sortMode === 'title' || sortMode === 'artist') {
      if (!song) return '#';
      var s = String(sortMode === 'title' ? (song.title || '') : (song.artist || '')).trim();
      if (!s) return '#';
      var ch = s.charAt(0).toUpperCase();
      return /[A-Z0-9\u0400-\u04FF\u0600-\u06FF]/i.test(ch) ? ch : '#';
    }
    if (song) {
      var lbl = formatTsToMonthYear(song.created_at);
      if (lbl) return lbl;
    }
    if (Array.isArray(state.libraryIndex) && state.libraryIndex.length > 0 && typeof offsetIdx === 'number') {
      var chosen = state.libraryIndex[0];
      for (var i = 0; i < state.libraryIndex.length; i++) {
        if ((Number(state.libraryIndex[i].offset) || 0) <= offsetIdx) chosen = state.libraryIndex[i];
        else break;
      }
      if (chosen && chosen.label && String(chosen.label).charAt(0) !== '#') return String(chosen.label);
    }
    var nowD = new Date();
    return nowD.getUTCFullYear() + ' ' + MONTH_NAMES_CLIENT[nowD.getUTCMonth()];
  }

  async function fetchLibraryIndex(opts) {
    var forceNet = Boolean(opts && opts.forceNetwork);
    var key = state.query.trim() + '|' + state.genre + '|' + state.sort;
    if (!forceNet && state.libraryIndexKey === key && state.libraryIndex.length > 0) return;
    state.libraryIndexKey = key;
    try {
      var cacheKey = 'songs_index_v3:' + key;
      var data = !forceNet ? await smartCacheReadJson(cacheKey, 120 * 1000) : null;
      if (!data) {
        var url = '/api/app/songs/index?sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
        if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
        var res = await fetch(url, { cache: 'no-store', headers: buildAuthHeaders() });
        if (res.status === 403) {
          var errIdx = await res.json().catch(function () { return null; });
          if (handleApiMembershipDenied(res, errIdx)) return;
        }
        if (!res.ok) return;
        data = await res.json();
        if (data && data.ok) smartCacheWriteJson(cacheKey, data);
      }
      if (state.libraryIndexKey !== key) return;
      if (data && data.ok) {
        state.libraryTotal = Number(data.total) || state.libraryTotal;
        state.bulkMigBuckets = new Set(Array.isArray(data.bulkBuckets) ? data.bulkBuckets.map(Number) : []);
        state.libraryIndex = Array.isArray(data.anchors) ? data.anchors : [];
        if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      }
    } catch (e) {}
  }

  var scrubControllers = [];
  var fastScrubBubbleEl = document.getElementById('fastScrubBubble');
  function showScrubBubble(text, clientY, rightPx) {
    if (!fastScrubBubbleEl) return;
    fastScrubBubbleEl.textContent = text || '#';
    var y = Math.max(54, Math.min((window.innerHeight || 700) - 54, clientY || ((window.innerHeight || 700) * 0.5)));
    fastScrubBubbleEl.style.top = Math.round(y) + 'px';
    if (typeof rightPx === 'number' && Number.isFinite(rightPx)) {
      fastScrubBubbleEl.style.right = Math.round(rightPx) + 'px';
    }
    fastScrubBubbleEl.classList.add('open');
  }
  function hideScrubBubble() {
    if (!fastScrubBubbleEl) return;
    fastScrubBubbleEl.classList.remove('open');
  }
  function lookupAnchorLabelForOffset(anchors, offset, fallbackSong) {
    if (state.sort === 'title' || state.sort === 'artist') {
      if (fallbackSong) return formatClientSongAnchor(fallbackSong, state.sort, offset);
    } else if (fallbackSong) {
      var directLbl = formatTsToMonthYear(fallbackSong.created_at);
      if (directLbl) return directLbl;
    }
    if (Array.isArray(anchors) && anchors.length > 0) {
      var chosen = anchors[0];
      for (var i = 0; i < anchors.length; i++) {
        if ((Number(anchors[i].offset) || 0) <= offset) chosen = anchors[i];
        else break;
      }
      if (chosen && chosen.label) {
        if (state.sort === 'newest' && String(chosen.label).charAt(0) === '#') {
          var nowD = new Date();
          return nowD.getUTCFullYear() + ' ' + MONTH_NAMES_CLIENT[nowD.getUTCMonth()];
        }
        return String(chosen.label);
      }
    }
    return formatClientSongAnchor(fallbackSong, state.sort, offset);
  }

  function bindFastScrubber(cfg) {
    var host = document.getElementById(cfg.hostId);
    if (!host) return;
    var track = host.querySelector('.fast-scrubber-track') || host;
    var thumb = host.querySelector('.fast-scrubber-thumb');
    var dragging = false;
    var minItems = cfg.minItems || 7;
    var rafId = 0;
    var lastFrameAt = 0;
    var holdEdgeAt = 0;
    var dragStartPtrRatio = 0;
    var dragAnchorFloatIdx = 0;
    var currentPtrRatio = 0;
    var displayFloatIdx = 0;
    var desiredFloatIdx = 0;
    var visualThumbRatio = 0;
    var settleRafId = 0;

    function getTotalCount() {
      return typeof cfg.getTotal === 'function' ? cfg.getTotal() : 0;
    }
    function syncVisibility() {
      var active = typeof cfg.isActive === 'function' ? cfg.isActive() : true;
      var total = getTotalCount();
      var se = typeof cfg.getScrollEl === 'function' ? cfg.getScrollEl() : null;
      var show = Boolean(active && (total >= minItems || (se && total > 1 && se.scrollHeight > se.clientHeight + 8)));
      host.classList.toggle('visible', show);
      host.setAttribute('aria-hidden', show ? 'false' : 'true');
      return show;
    }
    function readGlobalRatio() {
      var ratio = 0;
      if (typeof cfg.getScrollRatio === 'function') {
        ratio = cfg.getScrollRatio();
      } else {
        var se = typeof cfg.getScrollEl === 'function' ? cfg.getScrollEl() : null;
        if (se) {
          var maxS = Math.max(1, se.scrollHeight - se.clientHeight);
          ratio = se.scrollTop / maxS;
        }
      }
      return Math.max(0, Math.min(1, ratio || 0));
    }
    function syncThumbFromScroll() {
      if (dragging || settleRafId || !thumb) return;
      if (!syncVisibility()) return;
      var ratio = readGlobalRatio();
      visualThumbRatio = ratio;
      thumb.style.top = (ratio * 100).toFixed(2) + '%';
    }
    function stopLoops() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (settleRafId) { cancelAnimationFrame(settleRafId); settleRafId = 0; }
    }
    function syncBubbleToThumb(label) {
      if (!label) return;
      var tr = track.getBoundingClientRect();
      var clampedRatio = Math.max(0, Math.min(1, visualThumbRatio));
      var bubbleY = tr.top + clampedRatio * tr.height;
      var bubbleRight = Math.max(28, (window.innerWidth || 390) - tr.left + 12);
      showScrubBubble(label, bubbleY, bubbleRight);
    }
    function runDragFrame(now) {
      if (!dragging) { rafId = 0; return; }
      var dtSec = lastFrameAt ? Math.min(0.05, Math.max(0.004, (now - lastFrameAt) / 1000)) : 0.016;
      lastFrameAt = now;

      var total = Math.max(1, getTotalCount());
      var maxIdx = Math.max(0, total - 1);
      var spanTracks = maxIdx <= 36 ? maxIdx : 36;
      var deltaRatio = currentPtrRatio - dragStartPtrRatio;

      // Edge-hold auto-scroll when thumb reaches top or bottom while songs still remain
      var edgeThreshold = 0.11;
      if (maxIdx > 0 && currentPtrRatio >= (1 - edgeThreshold)) {
        var curEst = dragAnchorFloatIdx + deltaRatio * spanTracks;
        if (curEst < maxIdx) {
          if (!holdEdgeAt) holdEdgeAt = now;
          var holdSec = Math.max(0, (now - holdEdgeAt) / 1000);
          var pressure = Math.max(0.25, Math.min(1, (currentPtrRatio - (1 - edgeThreshold)) / edgeThreshold));
          var speed = (8 + 26 * Math.min(1, holdSec * 0.95)) * pressure;
          dragAnchorFloatIdx = Math.min(maxIdx - deltaRatio * spanTracks, dragAnchorFloatIdx + speed * dtSec);
        }
      } else if (maxIdx > 0 && currentPtrRatio <= edgeThreshold) {
        var curEstUp = dragAnchorFloatIdx + deltaRatio * spanTracks;
        if (curEstUp > 0) {
          if (!holdEdgeAt) holdEdgeAt = now;
          var holdSecUp = Math.max(0, (now - holdEdgeAt) / 1000);
          var pressureUp = Math.max(0.25, Math.min(1, (edgeThreshold - currentPtrRatio) / edgeThreshold));
          var speedUp = (8 + 26 * Math.min(1, holdSecUp * 0.95)) * pressureUp;
          dragAnchorFloatIdx = Math.max(-deltaRatio * spanTracks, dragAnchorFloatIdx - speedUp * dtSec);
        }
      } else {
        holdEdgeAt = 0;
      }

      desiredFloatIdx = Math.max(0, Math.min(maxIdx, dragAnchorFloatIdx + deltaRatio * spanTracks));
      var alpha = 1 - Math.exp(-16 * dtSec);
      displayFloatIdx += (desiredFloatIdx - displayFloatIdx) * alpha;
      if (Math.abs(desiredFloatIdx - displayFloatIdx) < 0.01) displayFloatIdx = desiredFloatIdx;

      visualThumbRatio += (currentPtrRatio - visualThumbRatio) * (1 - Math.exp(-26 * dtSec));
      var clampedRatio = Math.max(0, Math.min(1, visualThumbRatio));
      if (thumb) thumb.style.top = (clampedRatio * 100).toFixed(2) + '%';

      var info = cfg.onScrub(displayFloatIdx, false, total);
      if (info && info.label) syncBubbleToThumb(info.label);

      rafId = requestAnimationFrame(runDragFrame);
    }

    function updatePointerCoords(clientY) {
      var rect = track.getBoundingClientRect();
      var h = Math.max(24, rect.height || 1);
      currentPtrRatio = Math.max(0, Math.min(1, (clientY - rect.top) / h));
    }

    var scrubPointerId = null;
    function onScrubTouchMove(e) {
      if (dragging && e.cancelable) e.preventDefault();
    }
    host.addEventListener('pointerdown', function (e) {
      if (!syncVisibility()) return;
      e.preventDefault();
      e.stopPropagation();
      stopLoops();
      dragging = true;
      state.scrubbingActive = true;
      host.classList.add('active');
      scrubPointerId = e.pointerId != null ? e.pointerId : null;
      safeSetPointerCapture(host, scrubPointerId);
      window.addEventListener('pointermove', onScrubPointerMove, { capture: true, passive: false });
      window.addEventListener('pointerup', finishDrag, { capture: true });
      window.addEventListener('pointercancel', finishDrag, { capture: true });
      window.addEventListener('touchmove', onScrubTouchMove, { capture: true, passive: false });
      window.addEventListener('blur', finishDrag, { capture: true });
      host.addEventListener('lostpointercapture', finishDrag);
      var total = Math.max(1, getTotalCount());
      var maxIdx = Math.max(0, total - 1);
      var startGlobalRatio = readGlobalRatio();
      var startFloatIdx = typeof cfg.getCurrentFloatIndex === 'function'
        ? Math.max(0, Math.min(maxIdx, cfg.getCurrentFloatIndex()))
        : startGlobalRatio * maxIdx;

      updatePointerCoords(e.clientY);
      dragStartPtrRatio = currentPtrRatio;
      dragAnchorFloatIdx = startFloatIdx;
      displayFloatIdx = startFloatIdx;
      desiredFloatIdx = startFloatIdx;
      visualThumbRatio = currentPtrRatio;
      if (thumb) thumb.style.top = (visualThumbRatio * 100).toFixed(2) + '%';
      holdEdgeAt = 0;
      lastFrameAt = performance.now();
      var initInfo = cfg.onScrub(displayFloatIdx, false, total);
      if (initInfo && initInfo.label) syncBubbleToThumb(initInfo.label);
      rafId = requestAnimationFrame(runDragFrame);
    });
    function onScrubPointerMove(e) {
      if (!dragging) return;
      if (scrubPointerId != null && e.pointerId != null && e.pointerId !== scrubPointerId) return;
      if (e.cancelable) e.preventDefault();
      updatePointerCoords(e.clientY);
    }
    function finishDrag(e) {
      var prevId = scrubPointerId;
      window.removeEventListener('pointermove', onScrubPointerMove, true);
      window.removeEventListener('pointerup', finishDrag, true);
      window.removeEventListener('pointercancel', finishDrag, true);
      window.removeEventListener('touchmove', onScrubTouchMove, true);
      window.removeEventListener('blur', finishDrag, true);
      host.removeEventListener('lostpointercapture', finishDrag);
      safeReleasePointerCapture(host, prevId);
      scrubPointerId = null;
      if (!dragging) return;
      dragging = false;
      state.scrubbingActive = false;
      host.classList.remove('active');
      hideScrubBubble();
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (e && typeof e.clientY === 'number' && e.clientY > 0) {
        updatePointerCoords(e.clientY);
      }
      var total = Math.max(1, getTotalCount());
      var finalIdx = Math.max(0, Math.min(Math.max(0, total - 1), displayFloatIdx));
      cfg.onScrub(finalIdx, true, total);

      var startThumb = visualThumbRatio;
      var targetThumb = readGlobalRatio();
      var settleStart = performance.now();
      function settleStep(ts) {
        var p = Math.min(1, (ts - settleStart) / 240);
        var ease = 1 - Math.pow(1 - p, 3);
        var cur = startThumb + (targetThumb - startThumb) * ease;
        if (thumb) thumb.style.top = (Math.max(0, Math.min(1, cur)) * 100).toFixed(2) + '%';
        if (p < 1 && !dragging) {
          settleRafId = requestAnimationFrame(settleStep);
        } else {
          settleRafId = 0;
          syncThumbFromScroll();
        }
      }
      settleRafId = requestAnimationFrame(settleStep);
    }

    var se = typeof cfg.getScrollEl === 'function' ? cfg.getScrollEl() : null;
    if (se) {
      se.addEventListener('scroll', syncThumbFromScroll, { passive: true });
    }
    scrubControllers.push({ syncVisibility: syncVisibility, syncThumbFromScroll: syncThumbFromScroll });
  }

  function getFirstVisibleSongFloatIndex(containerEl) {
    if (!containerEl) return 0;
    var rows = containerEl.querySelectorAll('.song-item');
    if (!rows || rows.length === 0) return 0;
    var anchorY = 148;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i].getBoundingClientRect();
      if (r.bottom >= anchorY) {
        var frac = Math.max(0, Math.min(0.999, (anchorY - r.top) / Math.max(1, r.height)));
        return i + frac;
      }
    }
    return Math.max(0, rows.length - 1);
  }

  function scrollWindowToFloatIndex(containerEl, floatIdx) {
    if (!containerEl) return;
    var rows = containerEl.querySelectorAll('.song-item');
    if (!rows || rows.length === 0) return;
    var clamped = Math.max(0, Math.min(rows.length - 1, floatIdx));
    var baseIdx = Math.floor(clamped);
    var frac = clamped - baseIdx;
    var rowA = rows[baseIdx];
    var rowB = rows[Math.min(rows.length - 1, baseIdx + 1)];
    if (!rowA) return;
    var listDocTop = containerEl.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);
    var rowSpan = (rowB && rowB !== rowA) ? (rowB.offsetTop - rowA.offsetTop) : (rowA.offsetHeight || 64);
    var targetY = listDocTop + rowA.offsetTop + rowSpan * frac - 148;
    window.scrollTo({ top: Math.max(0, targetY), behavior: 'auto' });
  }

  function scrollBoxToFloatIndex(scrollBox, containerEl, floatIdx) {
    if (!scrollBox) return;
    var rows = containerEl ? containerEl.querySelectorAll('.song-item') : null;
    if (rows && rows.length > 0) {
      var clamped = Math.max(0, Math.min(rows.length - 1, floatIdx));
      var baseIdx = Math.floor(clamped);
      var frac = clamped - baseIdx;
      var rowA = rows[baseIdx];
      var rowB = rows[Math.min(rows.length - 1, baseIdx + 1)];
      if (rowA) {
        var rowSpan = (rowB && rowB !== rowA) ? (rowB.offsetTop - rowA.offsetTop) : (rowA.offsetHeight || 60);
        scrollBox.scrollTop = Math.max(0, rowA.offsetTop + rowSpan * frac - 8);
        return;
      }
    }
    var maxScroll = Math.max(0, scrollBox.scrollHeight - scrollBox.clientHeight);
    scrollBox.scrollTop = Math.round(Math.max(0, Math.min(1, floatIdx)) * maxScroll);
  }

  var scrubJumpTimer = 0;
  var lastScrubJumpAt = 0;
  var lastScrubWindowTarget = -1;
  var activeScrubFloatIdx = 0;
  var pendingScrubJump = null;
  var libFetchAbortCtrl = null;
  var libFetchSeq = 0;

  function runPendingScrubJump() {
    if (!pendingScrubJump || state.loading || state.activeTab !== 'tabLibrary') return;
    var pending = pendingScrubJump;
    pendingScrubJump = null;
    var target = Math.max(0, Math.round(Number(pending.floatIdx) || 0));
    var loadedStart = state.libraryOffset;
    var loadedEnd = loadedStart + state.songs.length;
    if (target >= loadedStart && target < loadedEnd) {
      scrollWindowToFloatIndex(document.getElementById('songList'), target - loadedStart);
      return;
    }
    var retryWait = libraryRetryNotBefore - Date.now();
    if (retryWait > 0) {
      pendingScrubJump = pending;
      setTimeout(runPendingScrubJump, Math.min(retryWait, 5000));
      return;
    }
    lastScrubJumpAt = performance.now();
    lastScrubWindowTarget = pending.startOffset;
    fetchSongs(true, pending.startOffset, {
      fromScrub: true,
      scrubLimit: 50,
      focusFloatIdx: pending.floatIdx,
      commitAfter: Boolean(pending.commitAfter)
    });
  }

  function scheduleLiveScrubFetch(floatIdx, commit) {
    activeScrubFloatIdx = floatIdx;
    var targetOffset = Math.max(0, Math.round(floatIdx));
    var total = Math.max(state.libraryTotal || 0, state.songs.length);
    var loadedStart = state.libraryOffset;
    var loadedEnd = loadedStart + state.songs.length;
    var nearTopEdge = loadedStart > 0 && floatIdx < loadedStart + 8;
    var nearBotEdge = loadedEnd < total && floatIdx > loadedEnd - 10;
    var outOfLoaded = targetOffset < loadedStart || targetOffset >= loadedEnd;

    if (commit) {
      if (scrubJumpTimer) { clearTimeout(scrubJumpTimer); scrubJumpTimer = 0; }
      if (outOfLoaded) {
        var commitWinStart = Math.max(0, targetOffset - 18);
        lastScrubWindowTarget = commitWinStart;
        if (state.loading) {
          // Do not abort an in-flight page request just because the thumb reached
          // another window. Keep only the latest destination and load it next.
          pendingScrubJump = { startOffset: commitWinStart, floatIdx: floatIdx, commitAfter: true };
        } else {
          pendingScrubJump = null;
          lastScrubJumpAt = performance.now();
          fetchSongs(true, commitWinStart, { fromScrub: true, scrubLimit: 50, focusFloatIdx: floatIdx, commitAfter: true });
        }
      } else {
        pendingScrubJump = null;
        if (libLoadNewerBtn) libLoadNewerBtn.classList.toggle('visible', state.libraryOffset > 0);
      }
      return;
    }

    if (!outOfLoaded && !nearTopEdge && !nearBotEdge) return;
    var winStart = targetOffset <= 18 ? 0 : Math.max(0, targetOffset - 18);
    var now = performance.now();
    if (state.loading) {
      pendingScrubJump = { startOffset: winStart, floatIdx: floatIdx, commitAfter: false };
      return;
    }
    if (Math.abs(winStart - lastScrubWindowTarget) < 6 && now - lastScrubJumpAt < 220) return;

    var fireJump = function (startOff) {
      if (state.loading) {
        pendingScrubJump = { startOffset: startOff, floatIdx: activeScrubFloatIdx, commitAfter: false };
        return;
      }
      lastScrubJumpAt = performance.now();
      lastScrubWindowTarget = startOff;
      fetchSongs(true, startOff, { fromScrub: true, scrubLimit: 50, focusFloatIdx: activeScrubFloatIdx });
    };

    if (outOfLoaded && now - lastScrubJumpAt >= 110) {
      if (scrubJumpTimer) { clearTimeout(scrubJumpTimer); scrubJumpTimer = 0; }
      fireJump(winStart);
    } else if (!state.loading && now - lastScrubJumpAt >= 180) {
      if (scrubJumpTimer) { clearTimeout(scrubJumpTimer); scrubJumpTimer = 0; }
      fireJump(winStart);
    } else {
      if (scrubJumpTimer) clearTimeout(scrubJumpTimer);
      scrubJumpTimer = setTimeout(function () {
        scrubJumpTimer = 0;
        var off = Math.max(0, Math.round(activeScrubFloatIdx));
        var desiredStart = off <= 18 ? 0 : Math.max(0, off - 18);
        if (state.loading) {
          pendingScrubJump = { startOffset: desiredStart, floatIdx: activeScrubFloatIdx, commitAfter: false };
          return;
        }
        fireJump(desiredStart);
      }, 110);
    }
  }

  bindFastScrubber({
    hostId: 'libScrubHost',
    minItems: 8,
    isActive: function () { return state.activeTab === 'tabLibrary'; },
    getTotal: function () { return Math.max(state.libraryTotal || 0, state.songs ? state.songs.length : 0); },
    getCurrentFloatIndex: function () {
      var localFloat = getFirstVisibleSongFloatIndex(document.getElementById('songList'));
      return state.libraryOffset + localFloat;
    },
    getScrollRatio: function () {
      var total = Math.max(1, Math.max(state.libraryTotal || 0, state.songs.length));
      var localFloat = getFirstVisibleSongFloatIndex(document.getElementById('songList'));
      var globalFloat = state.libraryOffset + localFloat;
      return Math.max(0, Math.min(1, globalFloat / Math.max(1, total - 1)));
    },
    onScrub: function (floatIdx, commit, totalCount) {
      var total = Math.max(totalCount || 0, state.libraryTotal || 0, state.songs.length);
      if (total <= 0) return null;
      var clampedFloat = Math.max(0, Math.min(total - 1, floatIdx));
      var targetOffset = Math.round(clampedFloat);
      var inLoaded = clampedFloat >= state.libraryOffset && clampedFloat < (state.libraryOffset + state.songs.length - 0.001);
      var localRounded = Math.max(0, Math.min(state.songs.length - 1, Math.round(clampedFloat - state.libraryOffset)));
      var loadedSong = inLoaded ? state.songs[localRounded] : null;
      var label = lookupAnchorLabelForOffset(state.libraryIndex, targetOffset, loadedSong);
      if (inLoaded) {
        scrollWindowToFloatIndex(document.getElementById('songList'), clampedFloat - state.libraryOffset);
      }
      scheduleLiveScrubFetch(clampedFloat, Boolean(commit));
      return { label: label };
    }
  });

  bindFastScrubber({
    hostId: 'favScrubHost',
    minItems: 7,
    isActive: function () { return state.activeTab === 'tabFavorites'; },
    getTotal: function () {
      return state.favorites.filter(function (s) { return songMatchesQuery(s, state.query); }).length;
    },
    getCurrentFloatIndex: function () {
      return getFirstVisibleSongFloatIndex(document.getElementById('favSongList'));
    },
    getScrollRatio: function () {
      var listLen = Math.max(1, state.favorites.filter(function (s) { return songMatchesQuery(s, state.query); }).length);
      return Math.max(0, Math.min(1, getFirstVisibleSongFloatIndex(document.getElementById('favSongList')) / Math.max(1, listLen - 1)));
    },
    onScrub: function (floatIdx) {
      var list = state.favorites.filter(function (s) { return songMatchesQuery(s, state.query); });
      if (list.length === 0) return null;
      var idx = Math.max(0, Math.min(list.length - 1, Math.round(floatIdx)));
      scrollWindowToFloatIndex(document.getElementById('favSongList'), floatIdx);
      return { label: formatClientSongAnchor(list[idx], state.sort, idx) };
    }
  });

  bindFastScrubber({
    hostId: 'mySongsScrubHost',
    minItems: 7,
    isActive: function () { return state.activeTab === 'tabMySongs'; },
    getTotal: function () {
      return (state.mySongs || []).filter(function (s) { return songMatchesQuery(s, state.query); }).length;
    },
    getCurrentFloatIndex: function () {
      return getFirstVisibleSongFloatIndex(document.getElementById('mySongsList'));
    },
    getScrollRatio: function () {
      var listLen = Math.max(1, (state.mySongs || []).filter(function (s) { return songMatchesQuery(s, state.query); }).length);
      return Math.max(0, Math.min(1, getFirstVisibleSongFloatIndex(document.getElementById('mySongsList')) / Math.max(1, listLen - 1)));
    },
    onScrub: function (floatIdx) {
      var list = (state.mySongs || []).filter(function (s) { return songMatchesQuery(s, state.query); });
      if (list.length === 0) return null;
      var idx = Math.max(0, Math.min(list.length - 1, Math.round(floatIdx)));
      scrollWindowToFloatIndex(document.getElementById('mySongsList'), floatIdx);
      return { label: formatClientSongAnchor(list[idx], state.sort, idx) };
    }
  });

  bindFastScrubber({
    hostId: 'plDetailScrubHost',
    minItems: 7,
    isActive: function () {
      return Boolean(state.openPlaylistId && document.getElementById('playlistDetailView').classList.contains('open'));
    },
    getTotal: function () {
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      if (!pl || !Array.isArray(pl.songs)) return 0;
      return pl.songs.filter(function (s) { return songMatchesQuery(s, state.query); }).length;
    },
    getScrollEl: function () { return document.getElementById('plDetailScroll'); },
    onScrub: function (floatIdx) {
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      if (!pl || !Array.isArray(pl.songs)) return null;
      var list = pl.songs.filter(function (s) { return songMatchesQuery(s, state.query); });
      if (list.length === 0) return null;
      var idx = Math.max(0, Math.min(list.length - 1, Math.round(floatIdx)));
      scrollBoxToFloatIndex(document.getElementById('plDetailScroll'), document.getElementById('plDetailTracks'), floatIdx);
      return { label: formatClientSongAnchor(list[idx], state.sort, idx) };
    }
  });

  bindFastScrubber({
    hostId: 'queueScrubHost',
    minItems: 5,
    isActive: function () {
      var qs = document.getElementById('queueSheet');
      return Boolean(qs && qs.classList.contains('open'));
    },
    getTotal: function () {
      var qStr = (state.queueSearch || state.query || '').trim();
      var list = qStr ? state.queue.filter(function (s) { return songMatchesQuery(s, qStr); }) : state.queue;
      return list.length;
    },
    getScrollEl: function () { return document.getElementById('queueScrollWrap'); },
    onScrub: function (floatIdx) {
      var qStr = (state.queueSearch || state.query || '').trim();
      var list = qStr ? state.queue.filter(function (s) { return songMatchesQuery(s, qStr); }) : state.queue;
      if (list.length === 0) return null;
      var idx = Math.max(0, Math.min(list.length - 1, Math.round(floatIdx)));
      scrollBoxToFloatIndex(document.getElementById('queueScrollWrap'), document.getElementById('queueList'), floatIdx);
      var track = list[idx];
      var lbl = '#' + String(idx + 1) + (track && track.title ? ' · ' + String(track.title).slice(0, 18) : '');
      return { label: lbl };
    }
  });

  function refreshAllScrubbers() {
    scrubControllers.forEach(function (ctrl) {
      ctrl.syncVisibility();
      ctrl.syncThumbFromScroll();
    });
  }
  window.addEventListener('scroll', function () {
    scrubControllers.forEach(function (ctrl) { ctrl.syncThumbFromScroll(); });
  }, { passive: true });

  var libLoadNewerBtn = document.getElementById('libLoadNewerBtn');
  var libraryLoadCheckTimer = 0;
  var libraryLoadCheckRaf = 0;
  var libraryRetryNotBefore = 0;
  var libraryRetryDelay = 1200;

  function isLibraryNearLoadEdge() {
    if (state.activeTab !== 'tabLibrary' || !state.hasMore) return false;
    var doc = document.documentElement;
    var body = document.body;
    var scrollTop = Math.max(
      Number(window.scrollY) || 0,
      Number(window.pageYOffset) || 0,
      Number(doc && doc.scrollTop) || 0,
      Number(body && body.scrollTop) || 0
    );
    var viewportH = Number(window.innerHeight) || Number(doc && doc.clientHeight) || 0;
    var docHeight = Math.max(
      Number(doc && doc.scrollHeight) || 0,
      Number(doc && doc.offsetHeight) || 0,
      Number(body && body.scrollHeight) || 0,
      Number(body && body.offsetHeight) || 0
    );
    return docHeight - (scrollTop + viewportH) <= 680;
  }

  // Re-check after a page is appended as well as on user scroll. This matters
  // when one page is not tall enough to create another native scroll event.
  function scheduleLibraryLoadCheck(delayMs) {
    if (state.activeTab !== 'tabLibrary' || !state.hasMore) return;
    if (libraryLoadCheckTimer) clearTimeout(libraryLoadCheckTimer);
    libraryLoadCheckTimer = setTimeout(function () {
      libraryLoadCheckTimer = 0;
      if (libraryLoadCheckRaf) cancelAnimationFrame(libraryLoadCheckRaf);
      libraryLoadCheckRaf = requestAnimationFrame(function () {
        libraryLoadCheckRaf = 0;
        if (state.activeTab !== 'tabLibrary' || !state.hasMore || state.loading) return;
        var waitMs = libraryRetryNotBefore - Date.now();
        if (waitMs > 0) {
          scheduleLibraryLoadCheck(Math.min(waitMs, 5000));
          return;
        }
        if (isLibraryNearLoadEdge()) fetchSongs(false);
      });
    }, Math.max(0, Number(delayMs) || 0));
  }

  if (libLoadNewerBtn) {
    libLoadNewerBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      fetchSongs(true, 0);
    });
  }

  async function fetchSongs(reset, startOffset, opts) {
    var fromScrub = Boolean(opts && opts.fromScrub);
    var forceNet = Boolean(opts && opts.forceNetwork);
    var reqLimit = (opts && opts.scrubLimit) ? Math.min(50, Math.max(20, opts.scrubLimit)) : state.limit;
    var nextOffset = (typeof startOffset === 'number' && startOffset > 0) ? Math.floor(startOffset) : 0;
    if (!reset && state.loading) return;
    if (reset && libFetchAbortCtrl) {
      try { libFetchAbortCtrl.abort(); } catch (err) {}
      libFetchAbortCtrl = null;
    }
    var mySeq = ++libFetchSeq;
    var loadSucceeded = false;
    var songListEl = document.getElementById('songList');
    if (reset) {
      state.page = 0;
      if (!fromScrub) {
        state.libraryOffset = nextOffset;
        state.songs = [];
        songListEl.innerHTML = '';
        songListEl.classList.remove('scrub-loading');
        if (libLoadNewerBtn) libLoadNewerBtn.classList.toggle('visible', state.libraryOffset > 0);
      } else {
        songListEl.classList.add('scrub-loading');
      }
      state.hasMore = true;
    }
    if (!state.hasMore) return;
    state.loading = true;
    state.lastLibraryFetchKey = state.query.trim() + '|' + state.genre + '|' + state.sort;
    if (!fromScrub) {
      document.getElementById('loadingIndicator').style.display = 'block';
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    libFetchAbortCtrl = ctrl;
    var fetchTimer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (err) {} }, 12000) : null;
    try {
      var reqOffset = reset ? nextOffset : (state.libraryOffset + state.songs.length);
      var queryClean = state.query.trim();
      var cacheKey = 'songs_v3:' + reqOffset + ':' + reqLimit + ':' + state.sort + ':' + state.genre + ':' + queryClean;
      var data = !forceNet ? await smartCacheReadJson(cacheKey, 120 * 1000) : null;
      if (mySeq !== libFetchSeq) return;
      if (!data) {
        var url = '/api/app/songs?offset=' + reqOffset + '&limit=' + reqLimit + '&sort=' + encodeURIComponent(state.sort) + '&genre=' + encodeURIComponent(state.genre);
        if (queryClean) url += '&q=' + encodeURIComponent(queryClean);
        var fetchOpts = { method: 'GET', cache: 'no-store', headers: buildAuthHeaders() };
        if (ctrl) fetchOpts.signal = ctrl.signal;
        var res = await fetch(url, fetchOpts);
        if (mySeq !== libFetchSeq) return;
        if (res.status === 403) {
          var errSongs = await res.json().catch(function () { return null; });
          if (handleApiMembershipDenied(res, errSongs)) return;
        }
        if (!res.ok) throw new Error('Songs API HTTP ' + res.status);
        data = await res.json();
        if (mySeq !== libFetchSeq) return;
        if (data && data.ok !== false && Array.isArray(data.songs)) {
          smartCacheWriteJson(cacheKey, data);
        }
      }
      if (!data || data.ok === false || !Array.isArray(data.songs)) {
        throw new Error((data && data.error) || 'Invalid songs response');
      }
      loadSucceeded = true;
      libraryRetryDelay = 1200;
      libraryRetryNotBefore = 0;
      var items = data.songs;
      if (typeof data.total === 'number') state.libraryTotal = data.total;
      if (reset) {
        state.libraryOffset = reqOffset;
        state.songs = [];
      }
      var baseIdx = state.songs.length;
      state.songs = state.songs.concat(items);
      if (!reset && state.sectionSource === 'library' && state.currentSong && playbackQueueRules) {
        state.sectionQueue = state.songs.slice();
        var curSecIdx = state.sectionQueue.findIndex(function (s) { return isSameSong(s, state.currentSong); });
        if (curSecIdx >= 0 && !state.playingFromPriority) state.sectionIndex = curSecIdx;
        playbackQueueRules.syncDisplayQueue(state);
        renderQueueTab();
      }
      state.page++;
      if (items.length < reqLimit || (state.libraryTotal > 0 && (state.libraryOffset + state.songs.length) >= state.libraryTotal)) {
        state.hasMore = false;
      }
      songListEl.classList.remove('scrub-loading');
      renderSongList(items, reset, baseIdx);
      if (fromScrub) {
        var focusFloat = state.scrubbingActive
          ? activeScrubFloatIdx
          : ((opts && typeof opts.focusFloatIdx === 'number') ? opts.focusFloatIdx : reqOffset);
        scrollWindowToFloatIndex(songListEl, focusFloat - state.libraryOffset);
      }
      if (libLoadNewerBtn && (!state.scrubbingActive || (opts && opts.commitAfter))) {
        libLoadNewerBtn.classList.toggle('visible', state.libraryOffset > 0);
      }
      updateLibraryCount();
      if (reset && !fromScrub) fetchLibraryIndex({ forceNetwork: forceNet });
      if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      if (reset && items.length === 0) {
        songListEl.innerHTML =
          '<div class="empty-state" style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      }
    } catch (e) {
      if (mySeq !== libFetchSeq) return;
      console.error('Grove Mini App load error:', e);
      loadSucceeded = false;
      // A temporary network/API failure must not permanently disable pagination.
      // Keep hasMore intact and retry with a short exponential backoff while the
      // user is still close to the end of the currently loaded list.
      libraryRetryNotBefore = Date.now() + libraryRetryDelay;
      libraryRetryDelay = Math.min(15000, Math.max(1200, libraryRetryDelay * 2));
      songListEl.classList.remove('scrub-loading');
      if (reset && !fromScrub) {
        songListEl.innerHTML =
          '<div class="empty-state" style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('loadError') + '</div>';
      }
      if (!fromScrub && (!e || e.name !== 'AbortError')) showToast(t('loadError'), '⚠️');
    } finally {
      if (fetchTimer) clearTimeout(fetchTimer);
      if (mySeq === libFetchSeq) {
        libFetchAbortCtrl = null;
        state.loading = false;
        songListEl.classList.remove('scrub-loading');
        document.getElementById('loadingIndicator').style.display = 'none';
        if (pendingScrubJump && state.activeTab === 'tabLibrary') {
          setTimeout(runPendingScrubJump, loadSucceeded ? 0 : Math.max(1200, libraryRetryNotBefore - Date.now()));
        } else if (!fromScrub && state.hasMore) {
          scheduleLibraryLoadCheck(loadSucceeded ? 100 : Math.max(1200, libraryRetryNotBefore - Date.now()));
        }
      }
    }
  }

  function isSameSong(a, b) {
    if (!a || !b) return false;
    if (a.id != null && b.id != null && String(a.id) === String(b.id)) return true;
    if (a.file_id && b.file_id && String(a.file_id) === String(b.file_id)) return true;
    return false;
  }

  function isSongFav(songOrId) {
    if (songOrId && typeof songOrId === 'object') {
      return state.favorites.some(function (f) { return isSameSong(f, songOrId); });
    }
    return state.favorites.some(function (f) { return String(f.id) === String(songOrId); });
  }

  function heartSvg(filled) {
    if (filled) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    }
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  }

  var resolvedCoverCache = new Map();
  function songCacheId(song) {
    if (!song) return '';
    if (song.id != null) return 'id:' + String(song.id);
    if (song.file_id) return 'fid:' + String(song.file_id);
    return (song.artist || '') + '|' + (song.title || '');
  }
  function resolveSongCoverRawSrc(song, variant) {
    if (!song) return DEFAULT_COVER;
    var quality = variant === 'player' ? 'player' : 'list';
    var cacheId = songCacheId(song) + ':' + quality;
    if (cacheId && resolvedCoverCache.has(cacheId)) return resolvedCoverCache.get(cacheId);
    var size = quality === 'player' ? 640 : 280;
    var raw = String(song.artwork_url || '').trim();
    var resolved = '';
    if (raw) {
      if (/^https?:\/\//i.test(raw)) {
        resolved = '/api/app/art?size=' + size + '&url=' + encodeURIComponent(raw);
      } else {
        resolved = raw;
      }
    } else if (song.title) {
      resolved = '/api/app/art-lookup?size=' + size + '&id=' + encodeURIComponent(song.id != null ? String(song.id) : '') +
        '&artist=' + encodeURIComponent(song.artist || '') +
        '&title=' + encodeURIComponent(song.title || '');
    } else {
      resolved = DEFAULT_COVER;
    }
    if (cacheId && resolved) resolvedCoverCache.set(cacheId, resolved);
    return resolved;
  }
  function resolveSongCoverSrc(song) {
    var rawSrc = resolveSongCoverRawSrc(song);
    return getBestCoverDisplaySrc(rawSrc);
  }
  function bindCoverImageFallback(imgEl, song, cacheResolved) {
    if (!imgEl) return;
    var raw = song && song.artwork_url ? String(song.artwork_url).trim() : '';
    var rawSrc = resolveSongCoverRawSrc(song, 'list');
    imgEl.dataset.retriedDirect = '';
    imgEl.dataset.rawCoverSrc = rawSrc;
    imgEl.onload = function () {
      imgEl.classList.add('loaded');
      if (cacheResolved && song) {
        var k = songCacheId(song) + ':list';
        var curSrc = imgEl.getAttribute('src') || imgEl.src;
        if (k && curSrc && curSrc.indexOf('data:image/svg+xml') !== 0 && curSrc.indexOf('blob:') !== 0) {
          resolvedCoverCache.set(k, rawSrc);
        }
      }
      if (state.currentSong && isSameSong(state.currentSong, song) && !paletteIsCoverDerived && !isDefaultCoverSrc(imgEl.currentSrc || imgEl.src)) {
        try {
          var colsNow = sampleImagePalette(imgEl);
          if (colsNow) {
            cacheCoverPalette(song, resolveSongCoverRawSrc(song, 'player'), rawSrc, colsNow);
            setLiquidColors(colsNow[0], colsNow[1], colsNow[2], true);
          }
        } catch (e) {}
      }
      // The <img> request is the primary request. Once it has completed, the
      // browser HTTP cache can satisfy this optional CacheStorage copy without
      // competing with the first visible paint.
      if (state.offlineCache && isSmartCacheableCoverSrc(rawSrc) && !smartCoverBlobUrls.has(rawSrc)) {
        setTimeout(function () { smartFetchCoverBlobUrl(rawSrc); }, 180);
      }
    };
    imgEl.onerror = function () {
      if (raw && /^https?:\/\//i.test(raw) && !imgEl.dataset.retriedDirect) {
        imgEl.dataset.retriedDirect = '1';
        imgEl.src = raw;
        return;
      }
      if (imgEl.src !== DEFAULT_COVER) {
        imgEl.src = DEFAULT_COVER;
        imgEl.classList.add('loaded');
      }
    };
    if (imgEl.complete && imgEl.naturalWidth > 0) imgEl.classList.add('loaded');
    else if (imgEl.getAttribute('src') === DEFAULT_COVER) imgEl.classList.add('loaded');
  }
  function preloadSongCovers() { /* Visible <img> elements own cover loading; avoid duplicate speculative fetches. */ }

  function createSongElement(song, opts) {
    opts = opts || {};
    var div = document.createElement('div');
    var songIdStr = String(song.id);
    var cacheKey = audioCacheRules ? audioCacheRules.getAudioCacheKey(song) : '';
    var isCached = Boolean(cacheKey && cachedAudioKeys.has(cacheKey));
    div.className = 'song-item' + (state.currentSong && String(state.currentSong.id) === songIdStr ? ' playing' : '') + (isCached ? ' is-cached' : '');
    div.dataset.id = songIdStr;
    if (cacheKey) div.dataset.cacheKey = cacheKey;
    var coverUrl = resolveSongCoverSrc(song);
    var liked = isSongFav(song.id);
    var itemIdx = typeof opts.itemIndex === 'number' ? opts.itemIndex : (typeof opts.trackIndex === 'number' ? opts.trackIndex : 0);
    var loadMode = itemIdx < 8 ? 'eager' : 'lazy';
    var prioAttr = itemIdx < 4 ? ' fetchpriority="high"' : '';

    var html = '';
    if (opts.reorderable) {
      html += '<div class="drag-handle" aria-label="Reorder"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/><circle cx="15" cy="18" r="2"/></svg></div>';
    }
    if (typeof opts.trackIndex === 'number') {
      html += '<span class="track-index">' + (opts.trackIndex + 1) + '</span>';
    }
    html +=
      '<div class="song-cover' + (opts.compact ? ' compact' : '') + '">' +
        '<img src="' + escapeHtmlLocal(coverUrl) + '" alt="Cover" loading="' + loadMode + '" decoding="async"' + prioAttr + '>' +
        '<div class="song-cover-wave"><div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div></div>' +
      '</div>' +
      '<div class="song-meta">' +
        '<div class="song-title">' + escapeHtmlLocal(song.title || '') + '</div>' +
        '<div class="song-artist-row">' +
          '<span class="song-cached-badge" title="' + escapeHtmlLocal(t('savedOfflineTitle')) + '" aria-label="' + escapeHtmlLocal(t('savedOfflineTitle')) + '"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M5 20h14"/></svg></span>' +
          '<div class="song-artist">' + escapeHtmlLocal(song.artist || 'Unknown') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="song-actions">' +
        '<button type="button" class="song-fav-btn' + (liked ? ' liked' : '') + '" aria-label="Favorite">' + heartSvg(liked) + '</button>' +
        '<button type="button" class="song-dots-btn" aria-label="Options">⋮</button>' +
        '<div class="song-checkbox' + (state.selectedSongs.has(songIdStr) ? ' checked' : '') + '" data-check="true">✓</div>' +
      '</div>';

    div.innerHTML = html;

    var imgEl = div.querySelector('.song-cover img');
    bindCoverImageFallback(imgEl, song, true);

    var pressTimer = null, isLongPress = false;
    var startPress = function (e) {
      if (e.target.closest('.drag-handle') || e.target.closest('.song-fav-btn') || e.target.closest('.song-dots-btn')) return;
      isLongPress = false;
      pressTimer = setTimeout(function () {
        isLongPress = true;
        enterSelectMode(song);
      }, 500);
    };
    var startPressX = 0, startPressY = 0;
    var startPress = function (e) {
      if (e.target.closest('.song-fav-btn, .song-dots-btn, .drag-handle')) return;
      isLongPress = false;
      startPressX = e.clientX;
      startPressY = e.clientY;
      pressTimer = setTimeout(function () {
        isLongPress = true;
        enterSelectMode(song);
      }, 500);
    };
    var onLongPressMove = function (e) {
      if (Math.hypot(e.clientX - startPressX, e.clientY - startPressY) > 8) {
        clearTimeout(pressTimer);
      }
    };
    var cancelPress = function () { clearTimeout(pressTimer); };
    div.addEventListener('pointerdown', startPress);
    div.addEventListener('pointerup', cancelPress);
    div.addEventListener('pointermove', onLongPressMove);
    div.addEventListener('pointercancel', cancelPress);
    div.addEventListener('pointerleave', cancelPress);

    div.addEventListener('click', function (e) {
      if (isLongPress) return;
      if (e.target.closest('.drag-handle')) return;
      if (e.target.closest('.song-fav-btn')) {
        e.stopPropagation();
        toggleFavorite(song);
        return;
      }
      if (e.target.closest('.song-dots-btn')) {
        e.stopPropagation();
        openSongActionsSheet(song, opts.playlistId || null);
        return;
      }
      if (state.selectMode) {
        toggleSongSelection(song, div);
        return;
      }
      if (typeof opts.onPlay === 'function') opts.onPlay(song);
      else playSong(song);
    });

    if (opts.reorderable && typeof opts.onReorder === 'function') {
      var handle = div.querySelector('.drag-handle');
      if (handle) bindRowReorder(handle, div, opts.onReorder);
    }
    return div;
  }

  function bindRowReorder(handle, row, onReorder) {
    handle.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      e.preventDefault();
      var container = row.parentNode;
      if (!container) return;
      var rows = Array.prototype.slice.call(container.children);
      var fromIdx = rows.indexOf(row);
      var currentIdx = fromIdx;
      var startY = e.clientY;
      var rowH = row.offsetHeight || 58;
      var reorderPointerId = e.pointerId != null ? e.pointerId : null;
      row.classList.add('dragging-row');
      safeSetPointerCapture(handle, reorderPointerId);
      function onTouchMove(ev) {
        if (ev.cancelable) ev.preventDefault();
      }
      function onMove(ev) {
        if (reorderPointerId != null && ev.pointerId != null && ev.pointerId !== reorderPointerId) return;
        if (ev.cancelable) ev.preventDefault();
        var dy = ev.clientY - startY;
        var shift = Math.round(dy / rowH);
        var nextIdx = Math.max(0, Math.min(rows.length - 1, fromIdx + shift));
        if (nextIdx !== currentIdx) {
          currentIdx = nextIdx;
          if (currentIdx === rows.length - 1) container.appendChild(row);
          else container.insertBefore(row, container.children[currentIdx > fromIdx ? currentIdx + 1 : currentIdx]);
        }
        row.style.transform = 'translateY(' + (dy * 0.25) + 'px)';
      }
      function onUp() {
        var prevId = reorderPointerId;
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        window.removeEventListener('touchmove', onTouchMove, true);
        window.removeEventListener('blur', onUp, true);
        handle.removeEventListener('lostpointercapture', onUp);
        safeReleasePointerCapture(handle, prevId);
        reorderPointerId = null;
        row.classList.remove('dragging-row');
        row.style.transform = '';
        if (currentIdx !== fromIdx) onReorder(fromIdx, currentIdx);
      }
      window.addEventListener('pointermove', onMove, { capture: true, passive: false });
      window.addEventListener('pointerup', onUp, { capture: true });
      window.addEventListener('pointercancel', onUp, { capture: true });
      window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
      window.addEventListener('blur', onUp, { capture: true });
      handle.addEventListener('lostpointercapture', onUp);
    });
  }

  function renderSongList(songs, clear, baseIndex) {
    var c = document.getElementById('songList');
    if (clear) c.innerHTML = '';
    var offset = typeof baseIndex === 'number' ? baseIndex : 0;
    var fragment = document.createDocumentFragment();
    songs.forEach(function (s, idx) {
      fragment.appendChild(createSongElement(s, {
        itemIndex: offset + idx,
        onPlay: function (track) { playSong(track, { queueList: state.songs, sectionSource: 'library' }); }
      }));
    });
    c.appendChild(fragment);
  }

  function enterSelectMode(initialSong) {
    state.selectMode = true;
    document.body.classList.add('select-mode');
    state.selectedSongs.clear();
    if (initialSong) state.selectedSongs.add(String(initialSong.id));
    haptic('medium');
    updateSelectModeUI();
  }
  function exitSelectMode() {
    state.selectMode = false;
    document.body.classList.remove('select-mode');
    state.selectedSongs.clear();
    document.querySelectorAll('.song-checkbox').forEach(function (el) { el.classList.remove('checked'); });
  }
  function toggleSongSelection(song, rowElement) {
    var id = String(song.id);
    var chk = rowElement.querySelector('.song-checkbox');
    if (state.selectedSongs.has(id)) {
      state.selectedSongs.delete(id);
      if (chk) chk.classList.remove('checked');
    } else {
      state.selectedSongs.add(id);
      if (chk) chk.classList.add('checked');
    }
    if (state.selectedSongs.size === 0) exitSelectMode();
    else updateSelectModeUI();
  }
  function canDeleteSong(song) {
    if (!song || song.id == null) return false;
    if (state.isAdmin) return true;
    return song.source === 'user' && currentUserId && currentUserId !== 'guest' && String(song.owner_id || '') === String(currentUserId);
  }

  function getActiveSongCollection() {
    if (document.getElementById('queueSheet').classList.contains('open')) return state.queue;
    if (state.openPlaylistId) {
      var openPl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      return openPl && Array.isArray(openPl.songs) ? openPl.songs : [];
    }
    if (state.activeTab === 'tabMySongs') return state.mySongs;
    if (state.activeTab === 'tabFavorites') return state.favorites;
    return state.songs;
  }

  function updateSelectModeUI() {
    document.getElementById('msCount').textContent = t('selectedCount', { n: state.selectedSongs.size });
    var inQueue = document.getElementById('queueSheet').classList.contains('open');
    var inPlaylist = !inQueue && Boolean(state.openPlaylistId);
    var inMySongs = !inQueue && !inPlaylist && state.activeTab === 'tabMySongs';
    var inFavorites = !inQueue && !inPlaylist && state.activeTab === 'tabFavorites';
    var addBtn = document.getElementById('msAddToQueue');
    var plBtn = document.getElementById('msAddToPlaylist');
    var remBtn = document.getElementById('msRemoveSelected');
    var delBtn = document.getElementById('msDeleteSelected');
    if (addBtn) addBtn.style.display = inQueue ? 'none' : 'inline-flex';
    if (plBtn) {
      plBtn.style.display = 'inline-flex';
      plBtn.textContent = t('addToPlaylistTitle');
      plBtn.disabled = state.selectedSongs.size === 0;
    }
    if (remBtn) {
      remBtn.style.display = (inQueue || inPlaylist || inFavorites) ? 'inline-flex' : 'none';
      remBtn.textContent = inPlaylist ? t('removeFromPlaylist') : (inQueue ? t('removeFromQueue') : (inFavorites ? t('removeFromFav') : t('remove')));
      remBtn.disabled = state.selectedSongs.size === 0;
    }
    if (delBtn) {
      var canGlobalDel = Boolean(!inQueue && !inPlaylist && (state.isAdmin || inMySongs));
      delBtn.style.display = canGlobalDel ? 'inline-flex' : 'none';
      delBtn.disabled = state.selectedSongs.size === 0;
    }
    document.querySelectorAll('.song-item').forEach(function (item) {
      var id = String(item.dataset.id);
      var chk = item.querySelector('.song-checkbox');
      if (chk) chk.classList.toggle('checked', state.selectedSongs.has(id));
    });
  }

  async function deleteSongsGlobally(rawIds) {
    var cleanIds = (Array.isArray(rawIds) ? rawIds : []).map(function (x) { return parseInt(x, 10); }).filter(function (n) { return Number.isFinite(n) && n > 0; });
    if (cleanIds.length === 0) return false;
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    try {
      var res = await fetch('/api/app/songs/delete', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          ids: cleanIds,
          uid: currentUserId,
          userId: currentUserId,
          sig: currentUserSig,
          initData: initStr
        })
      });
      var d = await res.json();
      if (handleApiMembershipDenied(res, d)) return false;
      if (!res.ok || !d || !d.ok) {
        showToast(t('deleteDbErr'), '⚠️');
        return false;
      }
      var deletedList = Array.isArray(d.deletedIds) && d.deletedIds.length > 0 ? d.deletedIds : cleanIds;
      var delSet = new Set(deletedList.map(function (n) { return String(n); }));
      state.songs = state.songs.filter(function (s) { return !delSet.has(String(s.id)); });
      state.mySongs = state.mySongs.filter(function (s) { return !delSet.has(String(s.id)); });
      saveMySongsSnapshotSync();
      state.favorites = state.favorites.filter(function (s) { return !delSet.has(String(s.id)); });
      safeStore.set('gm_favorites', JSON.stringify(state.favorites));
      state.queue = state.queue.filter(function (s) { return !delSet.has(String(s.id)); });
      if (Array.isArray(state.priorityQueue)) {
        state.priorityQueue = state.priorityQueue.filter(function (s) { return !delSet.has(String(s.id)); });
      }
      if (Array.isArray(state.sectionQueue)) {
        state.sectionQueue = state.sectionQueue.filter(function (s) { return !delSet.has(String(s.id)); });
      }
      if (Array.isArray(state.playbackPool)) {
        state.playbackPool = state.playbackPool.filter(function (s) { return !delSet.has(String(s.id)); });
        if (state.playbackPoolIndex >= state.playbackPool.length) {
          state.playbackPoolIndex = state.playbackPool.length - 1;
        }
      }
      state.playlists.forEach(function (pl) {
        if (Array.isArray(pl.songs)) {
          pl.songs = pl.songs.filter(function (s) { return !delSet.has(String(s.id)); });
        }
      });
      safeStore.set('gm_playlists', JSON.stringify(state.playlists));

      if (state.currentSong && delSet.has(String(state.currentSong.id))) {
        try { audio.pause(); audio.removeAttribute('src'); } catch (err) {}
        state.currentSong = null;
        state.queueIndex = -1;
        state.sectionIndex = -1;
        state.playingFromPriority = false;
        setPlayingVisuals(false);
        document.getElementById('miniPlayer').classList.remove('active');
        if (state.playerOpen) closeFullPlayer();
        saveActivePlaybackSnapshot(true);
      } else if (state.currentSong) {
        if (Array.isArray(state.sectionQueue) && !state.playingFromPriority) {
          state.sectionIndex = state.sectionQueue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
        }
        if (playbackQueueRules) playbackQueueRules.syncDisplayQueue(state);
        state.queueIndex = state.queue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
      }
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      if (state.shuffle) rebuildShuffleOrder(true);

      document.querySelectorAll('#songList .song-item').forEach(function (el) {
        if (delSet.has(String(el.dataset.id))) el.remove();
      });
      if (state.songs.length === 0) {
        document.getElementById('songList').innerHTML =
          '<div class="empty-state" style="text-align:center;padding:34px 16px;color:var(--text-dim);font-size:14px;">' + t('noSongs') + '</div>';
      }
      if (state.selectMode) exitSelectMode();
      renderFavoritesTab();
      renderPlaylistsTab();
      renderQueueTab();
      if (typeof renderMySongsTab === 'function') renderMySongsTab();
      if (state.openPlaylistId) renderPlaylistDetail();
      state.libraryIndexKey = '';
      await smartCacheDeletePrefix('songs:');
      await smartCacheDeletePrefix('songs_index:');
      await smartCacheDeletePrefix('songs_v2:');
      await smartCacheDeletePrefix('songs_index_v2:');
      await smartCacheDeletePrefix('songs_v3:');
      await smartCacheDeletePrefix('songs_index_v3:');
      await smartCacheDeletePrefix('genres_v1');
      await smartCacheDeletePrefix('genres_v2');
      await smartCacheDeletePrefix('genres_v3');
      await smartCacheDeletePrefix('mysongs:');
      refreshGenreChips({ forceNetwork: true });
      showToast(t('deletedFromDb', { n: deletedList.length }), '🗑');
      return true;
    } catch (e) {
      showToast(t('connErr'), '⚠️');
      return false;
    }
  }

  document.getElementById('msCancel').addEventListener('click', exitSelectMode);
  document.getElementById('msSelectAll').addEventListener('click', function () {
    getActiveSongCollection().forEach(function (s) { state.selectedSongs.add(String(s.id)); });
    updateSelectModeUI();
  });
  document.getElementById('msAddToQueue').addEventListener('click', function () {
    var list = getActiveSongCollection();
    var toAdd = list.filter(function (s) { return state.selectedSongs.has(String(s.id)); });
    if (playbackQueueRules) {
      playbackQueueRules.enqueueBatchFifo(state, toAdd);
    } else {
      state.queue.push.apply(state.queue, toAdd);
    }
    if (state.shuffle) rebuildShuffleOrder(true);
    safeStore.set('gm_queue', JSON.stringify(state.queue));
    showToast(t('addedQueue') + ' (' + toAdd.length + ')', '➕');
    exitSelectMode();
    renderQueueTab();
  });
  var msAddToPlBtn = document.getElementById('msAddToPlaylist');
  if (msAddToPlBtn) {
    msAddToPlBtn.addEventListener('click', function () {
      if (state.selectedSongs.size === 0) return;
      var list = getActiveSongCollection();
      var selSongs = list.filter(function (s) { return state.selectedSongs.has(String(s.id)); });
      if (selSongs.length === 0) return;
      exitSelectMode();
      openPlaylistPicker(selSongs[0]);
    });
  }
  document.getElementById('msDeleteSelected').addEventListener('click', function () {
    if (state.selectedSongs.size === 0) return;
    var selList = Array.from(state.selectedSongs);
    showConfirmDialog(
      t('confirmDeleteTitle'),
      t('deleteSongsBatchDesc', { n: selList.length }),
      function () { deleteSongsGlobally(selList); }
    );
  });
  document.getElementById('msRemoveSelected').addEventListener('click', function () {
    if (state.selectedSongs.size === 0) return;
    var selIds = new Set(Array.from(state.selectedSongs));
    if (document.getElementById('queueSheet').classList.contains('open')) {
      var prevQueue = state.queue.slice();
      var prevPri = state.priorityQueue.slice();
      var prevSec = state.sectionQueue.slice();
      var prevSecIdx = state.sectionIndex;
      var prevIdx = state.queueIndex;
      if (playbackQueueRules) {
        selIds.forEach(function (idVal) { playbackQueueRules.removeSongById(state, idVal); });
      } else {
        state.queue = state.queue.filter(function (s) { return !selIds.has(String(s.id)); });
        if (state.currentSong) {
          state.queueIndex = state.queue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
        } else {
          state.queueIndex = -1;
        }
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      exitSelectMode();
      renderQueueTab();
      showToast(t('removeFromQueue'), '🗑', function () {
        state.queue = prevQueue;
        state.priorityQueue = prevPri;
        state.sectionQueue = prevSec;
        state.sectionIndex = prevSecIdx;
        state.queueIndex = prevIdx;
        if (state.shuffle) rebuildShuffleOrder(true);
        safeStore.set('gm_queue', JSON.stringify(state.queue));
        renderQueueTab();
      });
      return;
    }
    if (!document.getElementById('queueSheet').classList.contains('open') && !state.openPlaylistId && state.activeTab === 'tabFavorites') {
      var previousFavorites = state.favorites.slice();
      state.favorites = state.favorites.filter(function (song) { return !selIds.has(String(song.id)); });
      safeStore.set('gm_favorites', JSON.stringify(state.favorites));
      exitSelectMode();
      renderFavoritesTab();
      updateFavoriteButtonsForSong(state.currentSong);
      showToast(t('removedFav'), '🤍', function () {
        var restored = state.favorites.slice();
        previousFavorites.forEach(function (song) {
          if (!restored.some(function (item) { return isSameSong(item, song); })) restored.push(song);
        });
        state.favorites = restored;
        safeStore.set('gm_favorites', JSON.stringify(state.favorites));
        renderFavoritesTab();
        updateFavoriteButtonsForSong(state.currentSong);
      });
      return;
    }
    if (state.openPlaylistId) {
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      if (!pl) return;
      var prevSongs = pl.songs.slice();
      pl.songs = pl.songs.filter(function (s) { return !selIds.has(String(s.id)); });
      safeStore.set('gm_playlists', JSON.stringify(state.playlists));
      exitSelectMode();
      renderPlaylistsTab();
      renderPlaylistDetail();
      showToast(t('removedFromPl'), '🗑', function () {
        pl.songs = prevSongs;
        safeStore.set('gm_playlists', JSON.stringify(state.playlists));
        renderPlaylistsTab();
        if (state.openPlaylistId === pl.id) renderPlaylistDetail();
      });
    }
  });

  var audio = document.getElementById('audioEngine');
  // Playback intent is independent from the media request/cache sequence. A user
  // pause/stop invalidates every delayed canplay, timer, and stream-recovery play().
  var playbackIntentSeq = 0;
  var playbackWanted = false;
  var playbackStartPending = false;
  var pendingPlaybackRetryTimer = 0;
  var pendingPlaybackCanPlayHandler = null;
  var pendingPlaybackGestureHandler = null;
  var activeStreamPlaybackToken = 0;
  var activeStreamRetryCancel = null;
  var playbackGestureEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];
  function clearPendingPlaybackRetries() {
    if (pendingPlaybackRetryTimer) {
      clearTimeout(pendingPlaybackRetryTimer);
      pendingPlaybackRetryTimer = 0;
    }
    if (pendingPlaybackCanPlayHandler) {
      audio.removeEventListener('canplay', pendingPlaybackCanPlayHandler);
      pendingPlaybackCanPlayHandler = null;
    }
    if (pendingPlaybackGestureHandler) {
      playbackGestureEvents.forEach(function (eventName) {
        document.removeEventListener(eventName, pendingPlaybackGestureHandler, true);
      });
      pendingPlaybackGestureHandler = null;
    }
  }
  function beginPlaybackIntent(wantsPlayback) {
    playbackIntentSeq += 1;
    playbackWanted = Boolean(wantsPlayback);
    playbackStartPending = playbackWanted;
    activeStreamPlaybackToken = playbackIntentSeq;
    clearPendingPlaybackRetries();
    if (!playbackWanted && typeof activeStreamRetryCancel === 'function') activeStreamRetryCancel();
    if (!playbackWanted) state.deepLinkAutoplayPending = false;
    return playbackIntentSeq;
  }
  function isCurrentPlaybackIntent(token, song) {
    return playbackWanted && token === playbackIntentSeq && Boolean(state.currentSong) && (!song || isSameSong(state.currentSong, song));
  }
  function armPlaybackCanPlayRetry(token, song, delayMs) {
    if (!isCurrentPlaybackIntent(token, song)) return;
    clearPendingPlaybackRetries();
    var retry = function () {
      if (pendingPlaybackCanPlayHandler === retry) {
        audio.removeEventListener('canplay', retry);
        pendingPlaybackCanPlayHandler = null;
      }
      if (pendingPlaybackRetryTimer) {
        clearTimeout(pendingPlaybackRetryTimer);
        pendingPlaybackRetryTimer = 0;
      }
      if (!isCurrentPlaybackIntent(token, song) || !audio.paused) return;
      try {
        var retryPromise = audio.play();
        if (retryPromise && typeof retryPromise.then === 'function') {
          retryPromise.then(function () {
            if (isCurrentPlaybackIntent(token, song)) {
              playbackStartPending = false;
              setPlayingVisuals(true);
            }
          }).catch(function () {});
        }
      } catch (e) {}
    };
    pendingPlaybackCanPlayHandler = retry;
    audio.addEventListener('canplay', retry, { once: true });
    pendingPlaybackRetryTimer = setTimeout(retry, Math.max(0, Number(delayMs) || 0));
  }
  // The previous track's duration must never be shown while the next source loads.
  var audioDurationReadyForSong = false;
  audio.volume = 1;
  audio.muted = false;
  var audioCtx = null, analyser = null, dataArray = null, mediaSourceNode = null;

  function attachAudioAnalyserIfRunning() {
    if (!audioCtx || audioCtx.state !== 'running' || !audio || mediaSourceNode) return;
    try {
      mediaSourceNode = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.36;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      mediaSourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch (e) {
      analyser = null;
      dataArray = null;
    }
  }

  function initAudioContext(fromUserGesture) {
    if (audio) {
      audio.volume = 1;
      audio.muted = false;
    }
    if (!audioCtx && fromUserGesture !== false) {
      try {
        var AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextCtor) return;
        audioCtx = new AudioContextCtor({ latencyHint: 'playback' });
      } catch (e) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e2) {}
      }
    }
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(function () {
          attachAudioAnalyserIfRunning();
        }).catch(function () {});
      } else if (audioCtx.state === 'running') {
        attachAudioAnalyserIfRunning();
      }
    }
  }
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (evName) {
    window.addEventListener(evName, function () {
      initAudioContext(true);
    }, { capture: true, passive: true });
  });

  function formatTime(sec) {
    var safe = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    var m = Math.floor(safe / 60);
    var s = safe % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  var isUserSeeking = false;
  var userSeekTargetPercent = 0;

  function syncTimeLabels() {
    if (isUserSeeking) return;
    var cur = audio.currentTime || 0;
    var dur = audioDurationReadyForSong && Number.isFinite(audio.duration) ? audio.duration : 0;
    var percent = dur > 0 ? (cur / dur) * 100 : 0;
    currentProgressPercent = percent;
    document.getElementById('seekSlider').value = percent;
    document.getElementById('lyrSeekSlider').value = percent;
    document.getElementById('currentTimeLabel').textContent = formatTime(cur);
    document.getElementById('lyrCurTime').textContent = formatTime(cur);
    var rightText = state.showRemaining ? ('-' + formatTime(Math.max(0, dur - cur))) : formatTime(dur);
    document.getElementById('durationLabel').textContent = rightText;
    document.getElementById('lyrRemTime').textContent = rightText;
    renderPlayerWave(percent, wavePhase, waveAmpScale);
    renderLyricsWave(percent, wavePhase, waveAmpScale);
    renderMiniWave(percent, wavePhase, waveAmpScale);
    wakeVisualLoop();
  }

  function toggleDurationMode() {
    state.showRemaining = !state.showRemaining;
    haptic('light');
    syncTimeLabels();
  }
  document.getElementById('durationLabel').addEventListener('click', toggleDurationMode);
  document.getElementById('lyrRemTime').addEventListener('click', toggleDurationMode);

  var SVG_PLAY_LG = '<svg class="pp-play-svg" width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M7.4 6.22Q7.4 4.4 8.84 5.31L17.96 11.09Q19.4 12 17.96 12.91L8.84 18.69Q7.4 19.6 7.4 17.78Z"/></svg>';
  var SVG_PAUSE_LG = '<svg class="pp-pause-svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.4" height="15" rx="2"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="2"/></svg>';
  var SVG_PLAY_SM = '<svg class="pp-play-svg" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M7.4 6.22Q7.4 4.4 8.84 5.31L17.96 11.09Q19.4 12 17.96 12.91L8.84 18.69Q7.4 19.6 7.4 17.78Z"/></svg>';
  var SVG_PAUSE_SM = '<svg class="pp-pause-svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6.2" y="5" width="4.2" height="14" rx="1.8"/><rect x="13.6" y="5" width="4.2" height="14" rx="1.8"/></svg>';
  var SVG_PREV = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="4.5" y="5.5" width="2.6" height="13" rx="1.3"/><path d="M18.6 6.2c0-.9-.9-1.4-1.7-1l-8.4 5.8c-.6.4-.6 1.4 0 1.8l8.4 5.8c.8.5 1.7 0 1.7-1V6.2z"/></svg>';
  var SVG_NEXT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="16.9" y="5.5" width="2.6" height="13" rx="1.3"/><path d="M5.4 6.2c0-.9.9-1.4 1.7-1l8.4 5.8c.6.4.6 1.4 0 1.8l-8.4 5.8c-.8.5-1.7 0-1.7-1V6.2z"/></svg>';
  var SVG_SHUFFLE = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>';
  var SVG_REPEAT = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>';
  var SVG_REPEAT_ONE = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10.5l1.5-1v5" stroke-width="2.1"/></svg>';

  document.getElementById('ctrlShuffle').innerHTML = SVG_SHUFFLE;
  document.getElementById('ctrlPrev').innerHTML = SVG_PREV;
  document.getElementById('ctrlNext').innerHTML = SVG_NEXT;
  document.getElementById('ctrlRepeat').innerHTML = SVG_REPEAT;
  document.getElementById('lyrPrevBtn').innerHTML = SVG_PREV;
  document.getElementById('lyrNextBtn').innerHTML = SVG_NEXT;
  document.getElementById('ctrlPlay').innerHTML = '<span class="pp-icon-stack">' + SVG_PLAY_LG + SVG_PAUSE_LG + '</span>';
  document.getElementById('miniPlayBtn').innerHTML = '<span class="pp-icon-stack sm">' + SVG_PLAY_SM + SVG_PAUSE_SM + '</span>';
  document.getElementById('lyrPlayBtn').innerHTML = '<span class="pp-icon-stack sm">' + SVG_PLAY_SM + SVG_PAUSE_SM + '</span>';

  function syncShuffleUI() {
    var active = Boolean(state.shuffle);
    ['ctrlShuffle', 'libraryShuffleBtn', 'favShuffleBtn', 'mySongsShuffleBtn', 'plDetailShuffleBtn', 'queueShuffleBtn'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.toggle('active', active);
    });
  }

  function updateRepeatIcon() {
    var btn = document.getElementById('ctrlRepeat');
    if (!btn) return;
    btn.classList.toggle('active', Boolean(state.repeat));
    btn.innerHTML = state.repeat === 'one' ? SVG_REPEAT_ONE : SVG_REPEAT;
  }

  function setPlayingVisuals(playing) {
    var nextPlaying = Boolean(playing);
    var changed = state.isPlaying !== nextPlaying;
    state.isPlaying = nextPlaying;
    var ctrlPlay = document.getElementById('ctrlPlay');
    if (ctrlPlay) {
      ctrlPlay.classList.toggle('is-playing', nextPlaying);
      if (changed) {
        ctrlPlay.classList.remove('toggled');
        requestAnimationFrame(function () {
          ctrlPlay.classList.add('toggled');
        });
      }
    }
    var miniPlayBtn = document.getElementById('miniPlayBtn');
    if (miniPlayBtn) miniPlayBtn.classList.toggle('is-playing', nextPlaying);
    var miniVinyl = document.getElementById('miniVinylEl');
    if (miniVinyl) miniVinyl.classList.toggle('spinning', nextPlaying && state.playerMode === 'vinyl');
    var lyrPlayBtn = document.getElementById('lyrPlayBtn');
    if (lyrPlayBtn) lyrPlayBtn.classList.toggle('is-playing', nextPlaying);
    document.getElementById('vinylTonearm').classList.toggle('engaged', nextPlaying);
    var fpEl = document.getElementById('fullPlayer');
    if (fpEl) fpEl.classList.toggle('is-playing', nextPlaying);
    if (nextPlaying) wakeVisualLoop();
  }

  function updateFavoriteButtonsForSong(song) {
    var isFav = song && isSongFav(song);
    var pBtn = document.getElementById('playerFavToggle');
    var pIcon = document.getElementById('playerFavIcon');
    if (pBtn) pBtn.classList.toggle('active', Boolean(isFav));
    if (pIcon) pIcon.innerHTML = heartSvg(Boolean(isFav));
    document.querySelectorAll('.song-item').forEach(function (row) {
      var fb = row.querySelector('.song-fav-btn');
      if (!fb) return;
      var liked = isSongFav(row.dataset.id);
      fb.classList.toggle('liked', liked);
      fb.innerHTML = heartSvg(liked);
    });
  }

  function applyPlayerMode(mode) {
    state.playerMode = mode;
    safeStore.set('gm_player_mode', mode);
    document.getElementById('bassOrbWrapper').style.display = mode === 'orb' ? 'flex' : 'none';
    document.getElementById('vinylWrapper').style.display = mode === 'vinyl' ? 'flex' : 'none';
    document.getElementById('coverArtWrapper').style.display = mode === 'cover' ? 'block' : 'none';
    var fpEl = document.getElementById('fullPlayer');
    if (fpEl) fpEl.classList.toggle('cover-mode-active', mode === 'cover');
    document.querySelectorAll('.mini-mode-layer').forEach(function (layer) {
      layer.classList.toggle('visible', layer.getAttribute('data-mini-mode') === mode);
    });
    updateOptionsLabels();
    if (mode === 'cover') measureCoverCanvas();
    wakeVisualLoop();
  }

  function updatePlayerUI(song) {
    var rawCoverUrl = resolveSongCoverRawSrc(song, 'player');
    var listRawUrl = resolveSongCoverRawSrc(song, 'list');
    var coverUrl = getBestCoverDisplaySrc(rawCoverUrl);
    var miniCoverUrl = smartCoverBlobUrls.has(rawCoverUrl)
      ? smartCoverBlobUrls.get(rawCoverUrl)
      : (smartCoverBlobUrls.has(listRawUrl) ? smartCoverBlobUrls.get(listRawUrl) : coverUrl);
    var sKey = songCacheId(song);
    // Extract cover palette BEFORE overwriting miniCover.src if the track row or previous img already has decoded pixels
    extractPaletteFromCover(rawCoverUrl, song, listRawUrl);
    ['miniCover', 'miniVinylImg', 'vinylCenterArt', 'playerCoverImg', 'lyricsThumb', 'lyricsBackdropImg'].forEach(function (imgId) {
      var imgEl = document.getElementById(imgId);
      if (imgEl && imgEl.dataset) {
        imgEl.dataset.retriedDirect = '';
        imgEl.dataset.songKey = sKey;
      }
    });
    document.getElementById('miniTitle').textContent = song.title;
    document.getElementById('miniArtist').textContent = song.artist || 'Grove Music';
    document.getElementById('miniCover').src = miniCoverUrl;
    document.getElementById('miniVinylImg').src = miniCoverUrl;
    document.getElementById('miniPlayer').classList.add('active');
    document.body.classList.add('has-mini-player');
    document.getElementById('playerTitle').textContent = song.title;
    document.getElementById('playerArtist').textContent = song.artist || 'Grove Music';
    document.getElementById('playerCoverImg').src = coverUrl;
    document.getElementById('vinylCenterArt').src = coverUrl;
    document.getElementById('lyricsTrackTitle').textContent = song.title;
    document.getElementById('lyricsTrackArtist').textContent = song.artist || 'Grove Music';
    document.getElementById('lyricsThumb').src = miniCoverUrl;
    var lyrBackdropEl = document.getElementById('lyricsBackdropImg');
    if (lyrBackdropEl) lyrBackdropEl.src = miniCoverUrl || coverUrl;
    updateFavoriteButtonsForSong(song);
    applyPlayerMode(state.playerMode);
    syncTimeLabels();
  }

  function cryptoRandInt(maxExclusive) {
    if (maxExclusive <= 1) return 0;
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      var buf = new Uint32Array(1);
      var limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
      var x;
      do {
        window.crypto.getRandomValues(buf);
        x = buf[0];
      } while (x >= limit);
      return x % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function fisherYatesShuffle(arr) {
    var copy = Array.isArray(arr) ? arr.slice() : [];
    for (var i = copy.length - 1; i > 0; i--) {
      var j = cryptoRandInt(i + 1);
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  var audioCacheRules = typeof __createAudioCacheRules === 'function' ? __createAudioCacheRules() : null;
  var AUDIO_CACHE_DB = 'gm_audio_cache_v1';
  var AUDIO_META_STORE = 'meta';
  var AUDIO_BLOB_STORE = 'blobs';
  var cachedAudioKeys = new Set();
  var cachedAudioStats = { count: 0, totalBytes: 0 };
  var audioDbPromise = null;
  var playRequestSeq = 0;
  var activeAudioBlobUrl = '';
  var activeStreamCleanup = null;
  var activeCacheDelayTimer = null;
  var activeCacheAbortCtrl = null;
  var inFlightCacheKeys = new Set();

  function openAudioCacheDb() {
    if (audioDbPromise) return audioDbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    audioDbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(AUDIO_CACHE_DB, 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(AUDIO_META_STORE)) {
            db.createObjectStore(AUDIO_META_STORE, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(AUDIO_BLOB_STORE)) {
            db.createObjectStore(AUDIO_BLOB_STORE, { keyPath: 'key' });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (err) {
        resolve(null);
      }
    });
    return audioDbPromise;
  }

  async function requestPersistentStorageOnce() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        await navigator.storage.persist();
      }
    } catch (e) {}
  }

  function refreshCachedSongMarkers() {
    document.querySelectorAll('.song-item[data-cache-key]').forEach(function (el) {
      var k = el.dataset.cacheKey;
      el.classList.toggle('is-cached', Boolean(k && cachedAudioKeys.has(k)));
    });
  }

  function updateAudioCacheStatsUI() {
    var el = document.getElementById('audioCacheStats');
    if (!el || !audioCacheRules) return;
    var totalAllBytes = (cachedAudioStats.totalBytes || 0) + (smartAssetBytes || 0);
    var sizeText = audioCacheRules.formatCacheBytes(totalAllBytes);
    if (cachedAudioStats.count > 0) {
      el.innerHTML = escapeHtmlLocal(formatSongsCount(cachedAudioStats.count)) + ' · <bdi dir="ltr">' + escapeHtmlLocal(sizeText) + '</bdi>';
    } else {
      el.innerHTML = '<bdi dir="ltr">' + escapeHtmlLocal(sizeText) + '</bdi>';
    }
  }

  async function listAudioCacheMeta(db) {
    if (!db) return [];
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(AUDIO_META_STORE, 'readonly');
        var store = tx.objectStore(AUDIO_META_STORE);
        var req = store.getAll();
        req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : []); };
        req.onerror = function () { resolve([]); };
      } catch (err) {
        resolve([]);
      }
    });
  }

  async function hydrateAudioCacheIndex() {
    var db = await openAudioCacheDb();
    if (!db) return;
    var records = await new Promise(function (resolve) {
      try {
        var tx = db.transaction([AUDIO_META_STORE, AUDIO_BLOB_STORE], 'readonly');
        var metaReq = tx.objectStore(AUDIO_META_STORE).getAll();
        var blobReq = tx.objectStore(AUDIO_BLOB_STORE).getAll();
        var metas = [], blobs = [];
        metaReq.onsuccess = function () { metas = Array.isArray(metaReq.result) ? metaReq.result : []; };
        blobReq.onsuccess = function () { blobs = Array.isArray(blobReq.result) ? blobReq.result : []; };
        tx.oncomplete = function () { resolve({ metas: metas, blobs: blobs }); };
        tx.onerror = function () { resolve({ metas: [], blobs: [] }); };
        tx.onabort = function () { resolve({ metas: [], blobs: [] }); };
      } catch (e) { resolve({ metas: [], blobs: [] }); }
    });
    var blobByKey = new Map();
    records.blobs.forEach(function (record) { if (record && record.key) blobByKey.set(String(record.key), record); });
    var nextKeys = new Set();
    var total = 0;
    var minBytes = audioCacheRules ? audioCacheRules.MIN_VALID_BYTES : 4096;
    var maxBytes = audioCacheRules ? audioCacheRules.MAX_SINGLE_TRACK_BYTES : (45 * 1024 * 1024);
    records.metas.forEach(function (meta) {
      if (!meta || !meta.key || meta.complete === false) return;
      var blobRecord = blobByKey.get(String(meta.key));
      if (!blobRecord || !blobRecord.bytes) return;
      var bytes = blobRecord.bytes;
      var byteLength = Number(bytes.byteLength || bytes.size) || 0;
      var expectedLength = Number(meta.size) || 0;
      if (byteLength < minBytes || byteLength > maxBytes || !expectedLength || byteLength !== expectedLength) return;
      nextKeys.add(String(meta.key));
      total += byteLength;
    });
    cachedAudioKeys = nextKeys;
    cachedAudioStats = { count: nextKeys.size, totalBytes: total };
    refreshCachedSongMarkers();
    updateAudioCacheStatsUI();
  }

  async function readCachedAudioRecord(cacheKey) {
    if (!cacheKey) return null;
    var db = await openAudioCacheDb();
    if (!db) return null;
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction([AUDIO_META_STORE, AUDIO_BLOB_STORE], 'readonly');
        var metaReq = tx.objectStore(AUDIO_META_STORE).get(cacheKey);
        var blobReq = tx.objectStore(AUDIO_BLOB_STORE).get(cacheKey);
        var metaRes = null, blobRes = null;
        metaReq.onsuccess = function () { metaRes = metaReq.result || null; };
        blobReq.onsuccess = function () { blobRes = blobReq.result || null; };
        tx.oncomplete = function () {
          if (blobRes && blobRes.bytes && metaRes && metaRes.complete !== false) {
            var storedLength = Number(blobRes.bytes.byteLength || blobRes.bytes.size) || 0;
            var expectedLength = Number(metaRes.size) || 0;
            var minimumLength = audioCacheRules ? audioCacheRules.MIN_VALID_BYTES : 4096;
            var maximumLength = audioCacheRules ? audioCacheRules.MAX_SINGLE_TRACK_BYTES : (45 * 1024 * 1024);
            var mime = metaRes.mime || blobRes.mime || 'audio/mpeg';
            if (storedLength >= minimumLength && storedLength <= maximumLength && storedLength === expectedLength) {
              try {
                resolve({ meta: metaRes, blob: new Blob([blobRes.bytes], { type: mime }) });
                return;
              } catch (err) {}
            }
          }
          resolve(null);
        };
        tx.onerror = function () { resolve(null); };
      } catch (err) {
        resolve(null);
      }
    });
  }

  async function touchCachedAudioAccess(cacheKey) {
    if (!cacheKey) return;
    var db = await openAudioCacheDb();
    if (!db) return;
    try {
      var tx = db.transaction(AUDIO_META_STORE, 'readwrite');
      var store = tx.objectStore(AUDIO_META_STORE);
      var req = store.get(cacheKey);
      req.onsuccess = function () {
        var rec = req.result;
        if (rec) {
          rec.lastAccessedAt = Date.now();
          store.put(rec);
        }
      };
    } catch (e) {}
  }

  function getEffectiveCacheConstraints(estQuota) {
    var limitBytes = audioCacheRules ? audioCacheRules.limitMbToBytes(state.cacheLimitMb) : 250 * 1024 * 1024;
    var maxBytes = limitBytes;
    if (typeof estQuota === 'number' && estQuota > 0) {
      var safeQuota = Math.floor(estQuota * 0.85);
      if (limitBytes === Infinity) {
        maxBytes = Math.max(250 * 1024 * 1024, safeQuota);
      } else {
        maxBytes = Math.max(20 * 1024 * 1024, Math.min(limitBytes, safeQuota));
      }
    }
    var maxTracks = limitBytes > audioCacheRules.DEFAULT_MAX_BYTES ? Infinity : audioCacheRules.DEFAULT_MAX_TRACKS;
    return { maxBytes: maxBytes, maxTracks: maxTracks };
  }

  async function trimAudioCacheToLimit() {
    if (!audioCacheRules) return;
    var db = await openAudioCacheDb();
    if (!db) return;
    var estQuota = 0;
    try {
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        var est = await navigator.storage.estimate();
        if (est && typeof est.quota === 'number') estQuota = est.quota;
      }
    } catch (e) {}
    var limits = getEffectiveCacheConstraints(estQuota);
    if (limits.maxBytes === Infinity && limits.maxTracks === Infinity) return;
    var existing = await listAudioCacheMeta(db);
    var totalBytes = existing.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);
    if (totalBytes <= limits.maxBytes && existing.length <= limits.maxTracks) return;
    var sorted = existing.slice().sort(function (a, b) {
      return (Number(a.lastAccessedAt) || 0) - (Number(b.lastAccessedAt) || 0);
    });
    var evictKeys = [];
    while (sorted.length > 0 && (totalBytes > limits.maxBytes || sorted.length > limits.maxTracks)) {
      var victim = sorted.shift();
      if (victim && victim.key) evictKeys.push(victim.key);
      totalBytes -= (Number(victim && victim.size) || 0);
    }
    if (evictKeys.length === 0) return;
    await new Promise(function (resolve) {
      try {
        var tx = db.transaction([AUDIO_META_STORE, AUDIO_BLOB_STORE], 'readwrite');
        var metaStore = tx.objectStore(AUDIO_META_STORE);
        var blobStore = tx.objectStore(AUDIO_BLOB_STORE);
        for (var i = 0; i < evictKeys.length; i++) {
          metaStore.delete(evictKeys[i]);
          blobStore.delete(evictKeys[i]);
        }
        tx.oncomplete = function () {
          hydrateAudioCacheIndex();
          resolve();
        };
        tx.onerror = function () { resolve(); };
      } catch (err) {
        resolve();
      }
    });
  }

  async function writeAudioToCache(song, cacheKey, arrayBuf, mime) {
    if (!audioCacheRules || !cacheKey || !arrayBuf) return false;
    var db = await openAudioCacheDb();
    if (!db) return false;
    var byteLen = arrayBuf.byteLength || 0;
    var minValidBytes = audioCacheRules.MIN_VALID_BYTES || 4096;
    var maxSingleTrackBytes = audioCacheRules.MAX_SINGLE_TRACK_BYTES || (45 * 1024 * 1024);
    if (byteLen < minValidBytes || byteLen > maxSingleTrackBytes) return false;
    var estQuota = 0;
    try {
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        var est = await navigator.storage.estimate();
        if (est && typeof est.quota === 'number' && est.quota > 0) {
          estQuota = est.quota;
        }
      }
    } catch (e) {}
    var limits = getEffectiveCacheConstraints(estQuota);
    var existing = await listAudioCacheMeta(db);
    var plan = audioCacheRules.planCacheEvictions(existing, byteLen, {
      maxBytes: limits.maxBytes,
      maxTracks: limits.maxTracks,
      incomingKey: cacheKey
    });
    if (!plan.store) return false;

    return new Promise(function (resolve) {
      try {
        var tx = db.transaction([AUDIO_META_STORE, AUDIO_BLOB_STORE], 'readwrite');
        var metaStore = tx.objectStore(AUDIO_META_STORE);
        var blobStore = tx.objectStore(AUDIO_BLOB_STORE);
        for (var i = 0; i < plan.evictKeys.length; i++) {
          metaStore.delete(plan.evictKeys[i]);
          blobStore.delete(plan.evictKeys[i]);
        }
        var now = Date.now();
        metaStore.put({
          key: cacheKey,
          fileId: song && song.file_id ? String(song.file_id) : '',
          title: song && song.title ? String(song.title) : '',
          artist: song && song.artist ? String(song.artist) : '',
          mime: mime || 'audio/mpeg',
          size: byteLen,
          complete: true,
          cachedAt: now,
          lastAccessedAt: now
        });
        blobStore.put({ key: cacheKey, mime: mime || 'audio/mpeg', bytes: arrayBuf });
        tx.oncomplete = function () {
          hydrateAudioCacheIndex();
          resolve(true);
        };
        tx.onerror = function () { resolve(false); };
      } catch (err) {
        resolve(false);
      }
    });
  }

  async function clearAllAudioCache() {
    await clearAllSmartCacheStorage();
    var db = await openAudioCacheDb();
    if (!db) {
      cachedAudioKeys = new Set();
      cachedAudioStats = { count: 0, totalBytes: 0 };
      refreshCachedSongMarkers();
      updateAudioCacheStatsUI();
      return;
    }
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction([AUDIO_META_STORE, AUDIO_BLOB_STORE], 'readwrite');
        tx.objectStore(AUDIO_META_STORE).clear();
        tx.objectStore(AUDIO_BLOB_STORE).clear();
        tx.oncomplete = function () {
          cachedAudioKeys = new Set();
          cachedAudioStats = { count: 0, totalBytes: 0 };
          refreshCachedSongMarkers();
          updateAudioCacheStatsUI();
          resolve();
        };
        tx.onerror = function () {
          updateAudioCacheStatsUI();
          resolve();
        };
      } catch (err) {
        updateAudioCacheStatsUI();
        resolve();
      }
    });
  }

  function appendStreamUrlParam(rawUrl, key, val) {
    var s = String(rawUrl || '').trim();
    if (!s || s.indexOf('blob:') === 0 || s.indexOf('data:') === 0) return s;
    var sep = s.indexOf('?') === -1 ? '?' : '&';
    return s + sep + encodeURIComponent(key) + '=' + encodeURIComponent(String(val));
  }

  function scheduleBackgroundAudioCache(song, cacheKey, streamUrl, reqSeq) {
    clearTimeout(activeCacheDelayTimer);
    if (activeCacheAbortCtrl) {
      try { activeCacheAbortCtrl.abort(); } catch (e) {}
      activeCacheAbortCtrl = null;
    }
    if (!state.offlineCache || !audioCacheRules || !cacheKey || !streamUrl) return;
    if (cachedAudioKeys.has(cacheKey) || inFlightCacheKeys.has(cacheKey)) return;

    // Partition background download URL from <audio> Range URL so Chromium never stalls on a shared HTTP cache lock,
    // and wait until initial audio buffering succeeds before claiming background bandwidth.
    var bgUrl = appendStreamUrlParam(streamUrl, 'bg', '1');
    var startDownload = async function () {
      if (reqSeq !== playRequestSeq || !state.offlineCache) return;
      if (!state.currentSong || audioCacheRules.getAudioCacheKey(state.currentSong) !== cacheKey) return;
      if (cachedAudioKeys.has(cacheKey) || inFlightCacheKeys.has(cacheKey)) return;
      if (audio.readyState < 2) {
        activeCacheDelayTimer = setTimeout(startDownload, 1600);
        return;
      }

      inFlightCacheKeys.add(cacheKey);
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      activeCacheAbortCtrl = ctrl;
      try {
        var res = await fetch(bgUrl, ctrl ? { signal: ctrl.signal } : undefined);
        // A 206 body is only a range, not the complete track; never badge it as offline.
        if (!res.ok || res.status === 206 || res.type === 'opaque') return;
        var ct = res.headers.get('content-type') || 'audio/mpeg';
        if (!audioCacheRules.isCacheableContentType(ct)) return;
        var advertisedLength = parseInt(res.headers.get('content-length') || '0', 10) || 0;
        var buf = await res.arrayBuffer();
        var receivedLength = buf && buf.byteLength ? buf.byteLength : 0;
        if (reqSeq !== playRequestSeq) return;
        if (receivedLength < audioCacheRules.MIN_VALID_BYTES || receivedLength > audioCacheRules.MAX_SINGLE_TRACK_BYTES) return;
        if (advertisedLength > 0 && advertisedLength !== receivedLength) return;
        var normCt = (ct && ct.toLowerCase().indexOf('audio/') === 0) ? ct : 'audio/mpeg';
        await writeAudioToCache(song, cacheKey, buf, normCt);
      } catch (e) {
      } finally {
        inFlightCacheKeys.delete(cacheKey);
        if (activeCacheAbortCtrl === ctrl) activeCacheAbortCtrl = null;
      }
    };
    activeCacheDelayTimer = setTimeout(startDownload, 2400);
  }

  function revokeActiveBlobUrl(urlToRevoke) {
    if (!urlToRevoke) return;
    setTimeout(function () {
      try { URL.revokeObjectURL(urlToRevoke); } catch (e) {}
    }, 2500);
  }

  function buildShuffleOrder(len, currentIdx) {
    if (len <= 0) return [];
    var indices = [];
    for (var i = 0; i < len; i++) {
      if (i !== currentIdx) indices.push(i);
    }
    var shuffled = fisherYatesShuffle(indices);
    if (currentIdx >= 0 && currentIdx < len) shuffled.unshift(currentIdx);
    return shuffled;
  }

  function rebuildShuffleOrder(keepCurrentSong) {
    if (!state.shuffle || state.queue.length === 0) {
      state.shuffleOrder = [];
      state.shufflePos = -1;
      return;
    }
    var curIdx = -1;
    if (keepCurrentSong && state.currentSong) {
      curIdx = state.queue.findIndex(function (s) { return isSameSong(s, state.currentSong); });
      if (curIdx >= 0) state.queueIndex = curIdx;
    } else if (state.queueIndex >= 0 && state.queueIndex < state.queue.length) {
      curIdx = state.queueIndex;
    }
    state.shuffleOrder = buildShuffleOrder(state.queue.length, curIdx);
    state.shufflePos = curIdx >= 0 ? 0 : -1;
  }

  function emitListeningEvent(song, eventType, extra) {
    if (!song || !song.id) return;
    try {
      var payload = Object.assign({
        songId: song.id,
        eventType: eventType,
        playedSeconds: 0
      }, extra || {});
      fetch('/api/app/analytics/events', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.guestToken) saveGuestToken(d.guestToken);
      }).catch(function () {});
    } catch (e) {}
  }

  async function playSong(song, opts) {
    if (!song) return;
    if (state.lastPlayedMeta && state.currentSong && !isSameSong(state.currentSong, song)) {
      var elapsedPrev = Math.max(0, Math.round((Date.now() - (state.lastPlayedMeta.startedAt || Date.now())) / 1000));
      if (elapsedPrev > 0 && elapsedPrev < 15 && !state.lastPlayedMeta.completed && !state.lastPlayedMeta.skipSent) {
        state.lastPlayedMeta.skipSent = true;
        emitListeningEvent(state.currentSong, 'skip', { playedSeconds: elapsedPrev });
      }
    }
    var playOptsPre = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
    var prevSongRef = state.currentSong;
    state.lastPlayedMeta = {
      songId: song.id,
      startedAt: Date.now(),
      meaningfulSent: false,
      completed: false,
      skipSent: false,
      playlistId: playOptsPre.playlistId || null
    };
    // Ignore the pause event emitted while replacing the previous media source;
    // it belongs to the old track, not the newly selected song.
    suppressEndDetectionUntil = Date.now() + 1400;
    endedTransitionSongKey = '';
    resetPlaybackEndEvidence(song);
    var playOpts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
    var explicitQueueList = Array.isArray(playOpts.queueList) ? playOpts.queueList : (Array.isArray(opts) ? opts : null);
    var preservePool = Boolean(playOpts.preservePool);
    if (!preservePool) {
      state.playbackPool = [];
      state.playbackPoolIndex = -1;
    }
    var isDeepLinkAutoplay = Boolean(playOpts.autoplayDeepLink);
    var intentToken = beginPlaybackIntent(true);
    var reqSeq = ++playRequestSeq;
    clearTimeout(activeCacheDelayTimer);
    if (activeCacheAbortCtrl) {
      try { activeCacheAbortCtrl.abort(); } catch (e) {}
      activeCacheAbortCtrl = null;
    }
    initAudioContext(!isDeepLinkAutoplay);
    audio.volume = 1;
    audio.muted = false;
    state.currentSong = song;
    if (Array.isArray(explicitQueueList) && explicitQueueList.length > 0) {
      if (playbackQueueRules) {
        playbackQueueRules.setSectionContext(state, explicitQueueList, song, playOpts.sectionSource || '');
      } else {
        var cleanCtx = explicitQueueList.slice();
        if (!cleanCtx.some(function (s) { return isSameSong(s, song); })) cleanCtx.unshift(song);
        state.queue = cleanCtx;
        state.queueIndex = cleanCtx.findIndex(function (s) { return isSameSong(s, song); });
        if (state.queueIndex < 0) state.queueIndex = 0;
      }
      // Preserve a playlist/favorites/library context as an immutable shuffle
      // pool. When a user taps a track while Shuffle is enabled, that tapped
      // track plays first and only the remaining tracks from the same section
      // are shuffled; no tracks from the previously viewed section can leak in.
      if (state.shuffle && !preservePool) {
        var sectionSnapshot = Array.isArray(state.sectionQueue) ? state.sectionQueue.slice() : explicitQueueList.slice();
        var currentInSection = sectionSnapshot.some(function (item) { return isSameSong(item, song); });
        if (!currentInSection) sectionSnapshot.unshift(song);
        var remainingSection = sectionSnapshot.filter(function (item) { return !isSameSong(item, song); });
        state.playbackPool = [song].concat(fisherYatesShuffle(remainingSection));
        state.playbackPoolIndex = 0;
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      renderQueueTab();
    } else if (!playOpts.fromQueueEngine) {
      if (playbackQueueRules) {
        var secIdx = state.sectionQueue.findIndex(function (s) { return isSameSong(s, song); });
        if (secIdx !== -1) {
          state.sectionIndex = secIdx;
          state.playingFromPriority = false;
          playbackQueueRules.syncDisplayQueue(state);
        } else {
          var priIdx = state.priorityQueue.findIndex(function (s) { return isSameSong(s, song); });
          if (priIdx !== -1) {
            state.priorityQueue.splice(priIdx, 1);
            state.playingFromPriority = true;
            playbackQueueRules.syncDisplayQueue(state);
          } else {
            state.sectionQueue = [song];
            state.sectionSource = state.sectionSource || 'direct';
            state.sectionIndex = 0;
            state.playingFromPriority = false;
            playbackQueueRules.syncDisplayQueue(state);
          }
        }
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      renderQueueTab();
    } else {
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      renderQueueTab();
    }
    updatePlayerUI(song);
    if (lyricsFetchDelayTimer) {
      clearTimeout(lyricsFetchDelayTimer);
      lyricsFetchDelayTimer = 0;
    }
    state.lyricsLoadedForSongId = null;
    state.lyricsLoadedDuration = 0;
    state.lyrics = [];
    state.lyricsRawPlain = '';
    state.lyricsTranslations = [];
    state.lyricsTranslatedKey = '';
    state.lyricsTranslating = false;
    state.lyricsActiveIndex = -1;
    state.lastLyricsState = 'loading';
    if (lyricsContentEl) {
      lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
      lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('loadingLyrics') + '</div>';
    }
    lyricsFetchDelayTimer = setTimeout(function () {
      lyricsFetchDelayTimer = 0;
      if (state.currentSong && isSameSong(state.currentSong, song)) {
        loadLyricsForSong(song);
      }
    }, 360);
    document.querySelectorAll('.song-item').forEach(function (el) {
      el.classList.toggle('playing', el.dataset.id === String(song.id));
    });

    function startPlaybackWithAutoplaySupport() {
      function cancelPendingAutoplayUnlock() {
        if (pendingPlaybackGestureHandler === unlockAutoplayOnGesture) {
          playbackGestureEvents.forEach(function (eventName) {
            document.removeEventListener(eventName, unlockAutoplayOnGesture, true);
          });
          pendingPlaybackGestureHandler = null;
        }
        if (pendingPlaybackCanPlayHandler === retryAutoplayOnCanPlay) {
          audio.removeEventListener('canplay', retryAutoplayOnCanPlay);
          pendingPlaybackCanPlayHandler = null;
        }
        if (pendingPlaybackRetryTimer) {
          clearTimeout(pendingPlaybackRetryTimer);
          pendingPlaybackRetryTimer = 0;
        }
      }
      function unlockAutoplayOnGesture(ev) {
        if (!isCurrentPlaybackIntent(intentToken, song) || !state.deepLinkAutoplayPending) {
          cancelPendingAutoplayUnlock();
          return;
        }
        var target = ev && ev.target;
        if (target && target.closest && target.closest('#ctrlPlay, #miniPlayBtn, #lyrPlayBtn')) return;
        initAudioContext(true);
        audio.muted = false;
        audio.volume = 1;
        if (audio.paused) {
          try {
            var unlockPromise = audio.play();
            if (unlockPromise && typeof unlockPromise.then === 'function') {
              unlockPromise.then(function () {
                if (!isCurrentPlaybackIntent(intentToken, song)) return;
                state.deepLinkAutoplayPending = false;
                playbackStartPending = false;
                setPlayingVisuals(true);
                cancelPendingAutoplayUnlock();
              }).catch(function () {});
            }
          } catch (e) {}
        } else {
          state.deepLinkAutoplayPending = false;
          cancelPendingAutoplayUnlock();
        }
      }
      function retryAutoplayOnCanPlay() {
        if (!isCurrentPlaybackIntent(intentToken, song) || !state.deepLinkAutoplayPending || !audio.paused) return;
        audio.muted = false;
        audio.volume = 1;
        try {
          var retryPromise = audio.play();
          if (retryPromise && typeof retryPromise.then === 'function') {
            retryPromise.then(function () {
              if (!isCurrentPlaybackIntent(intentToken, song)) return;
              state.deepLinkAutoplayPending = false;
              playbackStartPending = false;
              setPlayingVisuals(true);
              cancelPendingAutoplayUnlock();
            }).catch(function () {});
          }
        } catch (e) {}
      }
      function armAutoplayRecovery() {
        if (!isCurrentPlaybackIntent(intentToken, song)) return;
        state.deepLinkAutoplayPending = true;
        if (pendingPlaybackCanPlayHandler) audio.removeEventListener('canplay', pendingPlaybackCanPlayHandler);
        pendingPlaybackCanPlayHandler = retryAutoplayOnCanPlay;
        audio.addEventListener('canplay', retryAutoplayOnCanPlay, { once: true });
        if (pendingPlaybackGestureHandler) {
          playbackGestureEvents.forEach(function (eventName) {
            document.removeEventListener(eventName, pendingPlaybackGestureHandler, true);
          });
        }
        pendingPlaybackGestureHandler = unlockAutoplayOnGesture;
        playbackGestureEvents.forEach(function (eventName) {
          document.addEventListener(eventName, unlockAutoplayOnGesture, true);
        });
      }
      state.deepLinkAutoplayPending = isDeepLinkAutoplay;
      var playPromise;
      try { playPromise = audio.play(); } catch (playErr) { playPromise = Promise.reject(playErr); }
      if (!playPromise || typeof playPromise.then !== 'function') return;
      playPromise.then(function () {
        if (!isCurrentPlaybackIntent(intentToken, song)) return;
        playbackStartPending = false;
        setPlayingVisuals(true);
        cancelPendingAutoplayUnlock();
      }).catch(function (err) {
        if (!isCurrentPlaybackIntent(intentToken, song)) return;
        if (isDeepLinkAutoplay && err && err.name === 'NotAllowedError') {
          audio.muted = true;
          try {
            var mutedPromise = audio.play();
            Promise.resolve(mutedPromise).then(function () {
              if (!isCurrentPlaybackIntent(intentToken, song)) return;
              setTimeout(function () {
                if (!isCurrentPlaybackIntent(intentToken, song)) return;
                audio.muted = false;
                audio.volume = 1;
                setTimeout(function () {
                  if (!isCurrentPlaybackIntent(intentToken, song)) return;
                  if (audio.paused) {
                    try { audio.currentTime = 0; } catch (e0) {}
                    setPlayingVisuals(false);
                    armAutoplayRecovery();
                  } else {
                    setPlayingVisuals(true);
                  }
                }, 80);
              }, 30);
            }).catch(function () {
              if (!isCurrentPlaybackIntent(intentToken, song)) return;
              audio.muted = false;
              setPlayingVisuals(false);
              armAutoplayRecovery();
            });
          } catch (mutedError) {
            audio.muted = false;
            setPlayingVisuals(false);
            armAutoplayRecovery();
          }
        } else if (isDeepLinkAutoplay) {
          setPlayingVisuals(false);
          armAutoplayRecovery();
        } else {
          setPlayingVisuals(false);
          armPlaybackCanPlayRetry(intentToken, song, 350);
        }
      });
    }

    if (typeof activeStreamCleanup === 'function') { activeStreamCleanup(); activeStreamCleanup = null; }
    var hasSource = Boolean(song.stream_url || song.file_id);
    if (!hasSource) {
      setPlayingVisuals(false);
      playbackStartPending = false;
      if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
      return;
    }
    var streamUrl = song.stream_url || ('/audio/' + encodeURIComponent(song.file_id));
    var cacheKey = audioCacheRules ? audioCacheRules.getAudioCacheKey(song) : '';
    audio.preload = 'auto';
    try { audio.pause(); } catch (e) {}
    syncTimeLabels();

    // Prefer a complete Smart Cache copy when it is already available. The
    // bounded lookup keeps a slow IndexedDB transaction from blocking streaming.
    var cachedRecordForPlayback = null;
    if (state.offlineCache && cacheKey && cachedAudioKeys.has(cacheKey)) {
      try {
        var cacheReadOutcome = await Promise.race([
          readCachedAudioRecord(cacheKey).then(function (record) { return { completed: true, record: record }; }),
          new Promise(function (resolve) { setTimeout(function () { resolve({ completed: false, record: null }); }, 110); })
        ]);
        if (cacheReadOutcome && cacheReadOutcome.completed && cacheReadOutcome.record && cacheReadOutcome.record.blob) {
          cachedRecordForPlayback = cacheReadOutcome.record;
        }
      } catch (cacheReadError) {}
    }
    if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(intentToken, song)) return;

    var selectedPlaybackUrl = streamUrl;
    var usingCachedAudioBlob = false;
    if (cachedRecordForPlayback) {
      try {
        selectedPlaybackUrl = URL.createObjectURL(cachedRecordForPlayback.blob);
        usingCachedAudioBlob = true;
        cachedAudioKeys.add(cacheKey);
        touchCachedAudioAccess(cacheKey);
      } catch (cacheUrlError) {
        selectedPlaybackUrl = streamUrl;
        usingCachedAudioBlob = false;
      }
    }

    if (!usingCachedAudioBlob && !song.stream_url && song.file_id) {
      try {
        var stRes = await fetch('/api/app/stream-token', {
          method: 'POST',
          cache: 'no-store',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ songId: song.id, fileId: song.file_id })
        });
        if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(intentToken, song)) return;
        var stData = await stRes.json().catch(function () { return null; });
        if (stData && stData.guestToken) saveGuestToken(stData.guestToken);
        if (stData && stData.guestPreview) {
          state.guestPreview = stData.guestPreview;
          updateAccessStatusPill();
        }
        if (!stRes.ok || !stData || !stData.ok || !stData.streamUrl) {
          playbackStartPending = false;
          playbackWanted = false;
          setPlayingVisuals(false);
          if (prevSongRef && !isSameSong(prevSongRef, song)) {
            state.currentSong = prevSongRef;
            updatePlayerUI(prevSongRef);
          }
          if (handleApiMembershipDenied(stRes, stData, function () { playSong(song, opts); }, stData && stData.error === 'PREVIEW_LIMIT_REACHED' ? 'previewLimitGateReason' : 'featureGateReason')) return;
          if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
          return;
        }
        streamUrl = stData.streamUrl;
        selectedPlaybackUrl = streamUrl;
      } catch (stErr) {
        if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(intentToken, song)) return;
        playbackStartPending = false;
        setPlayingVisuals(false);
        if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
        return;
      }
    }
    emitListeningEvent(song, 'play_start', { playedSeconds: 0, playlistId: playOptsPre.playlistId || null });

    var streamRetryCount = 0;
    var streamRetryTimer = 0;
    var waitingRetryTimer = 0;
    var cacheFallbackStarted = Boolean(usingCachedAudioBlob);
    var blobRecoveryStarted = false;
    var lastObservedMediaTime = 0;
    var lastObservedAdvanceAt = Date.now();

    var restoreTimeAndPlay = function (savedTime) {
      if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return;
      try {
        if (savedTime > 0.25 && Number.isFinite(audio.duration) && audio.duration > 1) {
          audio.currentTime = Math.min(savedTime, Math.max(0, audio.duration - 0.25));
        }
      } catch (e) {}
      if (playbackWanted && audio.paused) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
      }
    };

    var attemptBlobStreamRecovery = async function (savedTime) {
      if (blobRecoveryStarted || reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return false;
      blobRecoveryStarted = true;
      clearTimeout(activeCacheDelayTimer);
      if (activeCacheAbortCtrl) {
        try { activeCacheAbortCtrl.abort(); } catch (e) {}
        activeCacheAbortCtrl = null;
      }
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var fetchTimer = ctrl ? setTimeout(function () {
        try { ctrl.abort(); } catch (e) {}
      }, 28000) : 0;
      try {
        var fbUrl = appendStreamUrlParam(streamUrl, '_fb', Date.now());
        var res = await fetch(fbUrl, ctrl ? { signal: ctrl.signal } : undefined);
        if (!res.ok || res.type === 'opaque') throw new Error('HTTP ' + res.status);
        var ct = res.headers.get('content-type') || 'audio/mpeg';
        if (audioCacheRules && !audioCacheRules.isCacheableContentType(ct)) {
          throw new Error('Non-audio content-type: ' + ct);
        }
        var buf = await res.arrayBuffer();
        if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return false;
        if (!buf || buf.byteLength < 512) throw new Error('Empty audio payload');
        var mime = (ct && ct.toLowerCase().indexOf('audio/') === 0) ? ct.split(';')[0].trim() : 'audio/mpeg';
        var blob = new Blob([buf], { type: mime });
        var blobUrl = URL.createObjectURL(blob);
        var previous = activeAudioBlobUrl;
        activeAudioBlobUrl = blobUrl;
        usingCachedAudioBlob = true;
        audio.src = blobUrl;
        if (previous) revokeActiveBlobUrl(previous);
        var restoredOnce = false;
        var onReady = function () {
          if (restoredOnce) return;
          restoredOnce = true;
          restoreTimeAndPlay(savedTime);
        };
        audio.addEventListener('canplay', onReady, { once: true });
        setTimeout(onReady, 600);
        if (state.offlineCache && audioCacheRules && cacheKey && res.status !== 206 &&
            buf.byteLength >= audioCacheRules.MIN_VALID_BYTES &&
            buf.byteLength <= audioCacheRules.MAX_SINGLE_TRACK_BYTES) {
          writeAudioToCache(song, cacheKey, buf, mime).catch(function () {});
        }
        return true;
      } catch (fbErr) {
        return false;
      } finally {
        if (fetchTimer) clearTimeout(fetchTimer);
      }
    };

    var tryOfflineCacheOrBlobFallback = function (savedTime) {
      if (!cacheFallbackStarted && cacheKey) {
        cacheFallbackStarted = true;
        readCachedAudioRecord(cacheKey).then(function (record) {
          if (record && record.blob && reqSeq === playRequestSeq && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
            var blobUrl = URL.createObjectURL(record.blob);
            var previous = activeAudioBlobUrl;
            activeAudioBlobUrl = blobUrl;
            usingCachedAudioBlob = true;
            audio.src = blobUrl;
            if (previous) revokeActiveBlobUrl(previous);
            audio.addEventListener('canplay', function () { restoreTimeAndPlay(savedTime); }, { once: true });
            setTimeout(function () { restoreTimeAndPlay(savedTime); }, 600);
            return;
          }
          if (navigator.onLine) {
            attemptBlobStreamRecovery(savedTime).then(function (ok) {
              if (!ok && reqSeq === playRequestSeq && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
                playbackStartPending = false;
                setPlayingVisuals(false);
                if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
              }
            });
          } else if (reqSeq === playRequestSeq && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
            playbackStartPending = false;
            setPlayingVisuals(false);
            if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
          }
        }).catch(function () {
          if (navigator.onLine) {
            attemptBlobStreamRecovery(savedTime).then(function (ok) {
              if (!ok && reqSeq === playRequestSeq && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
                playbackStartPending = false;
                setPlayingVisuals(false);
                if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
              }
            });
          }
        });
        return;
      }
      if (navigator.onLine && !blobRecoveryStarted) {
        attemptBlobStreamRecovery(savedTime).then(function (ok) {
          if (!ok && reqSeq === playRequestSeq && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
            playbackStartPending = false;
            setPlayingVisuals(false);
            if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
          }
        });
      }
    };

    var streamRetryHandler = function (ev) {
      if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return;
      var isMediaError = Boolean((ev && ev.type === 'error') || audio.error);
      var savedTime = Number(audio.currentTime) || 0;
      if (usingCachedAudioBlob && navigator.onLine && isMediaError && !blobRecoveryStarted) {
        usingCachedAudioBlob = false;
        var failedBlobUrl = activeAudioBlobUrl;
        activeAudioBlobUrl = '';
        audio.src = appendStreamUrlParam(streamUrl, '_r', 1);
        if (failedBlobUrl) revokeActiveBlobUrl(failedBlobUrl);
        restoreTimeAndPlay(savedTime);
        return;
      }
      if (blobRecoveryStarted) {
        if (isMediaError) {
          playbackStartPending = false;
          setPlayingVisuals(false);
          if (typeof showToast === 'function') showToast(t('audioLoadFailed'), '⚠️');
        }
        return;
      }
      if (streamRetryCount >= 2 || !navigator.onLine) {
        tryOfflineCacheOrBlobFallback(savedTime);
        return;
      }
      streamRetryCount += 1;
      clearTimeout(activeCacheDelayTimer);
      if (activeCacheAbortCtrl) {
        try { activeCacheAbortCtrl.abort(); } catch (e) {}
        activeCacheAbortCtrl = null;
      }
      clearTimeout(streamRetryTimer);
      var delayMs = isMediaError ? ([350, 1000][streamRetryCount - 1] || 1000) : ([900, 1800][streamRetryCount - 1] || 1800);
      streamRetryTimer = setTimeout(function () {
        if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return;
        var resumePos = Number(audio.currentTime) || savedTime || 0;
        var nextSrc = appendStreamUrlParam(streamUrl, '_r', streamRetryCount);
        audio.src = nextSrc;
        var applied = false;
        var onRetryCanPlay = function () {
          if (applied) return;
          applied = true;
          restoreTimeAndPlay(resumePos);
        };
        audio.addEventListener('canplay', onRetryCanPlay, { once: true });
        if (audio.paused && isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) {
          var retryPlay = audio.play();
          if (retryPlay && retryPlay.catch) retryPlay.catch(function () {});
        }
      }, delayMs);
    };
    var clearWaitingRetry = function () {
      clearTimeout(waitingRetryTimer);
      waitingRetryTimer = 0;
      lastObservedMediaTime = Number(audio.currentTime) || 0;
      lastObservedAdvanceAt = Date.now();
    };
    var clearStreamRetryTimers = function () {
      clearTimeout(streamRetryTimer);
      streamRetryTimer = 0;
      clearWaitingRetry();
    };
    activeStreamRetryCancel = clearStreamRetryTimers;
    var armStallOrWaitingWatchdog = function (delayMs) {
      if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return;
      if (usingCachedAudioBlob || blobRecoveryStarted) return;
      if (audio.readyState >= 3 && !audio.error) return;
      if (waitingRetryTimer) return;
      var baselineTime = Number(audio.currentTime) || 0;
      waitingRetryTimer = setTimeout(function () {
        waitingRetryTimer = 0;
        if (reqSeq !== playRequestSeq || !isCurrentPlaybackIntent(activeStreamPlaybackToken, song)) return;
        if (usingCachedAudioBlob || blobRecoveryStarted) return;
        var progressed = Math.abs((Number(audio.currentTime) || 0) - baselineTime) > 0.25;
        if (progressed || audio.readyState >= 3) return;
        streamRetryHandler({ type: 'stall-timeout' });
      }, delayMs);
    };
    var waitingRetryHandler = function () {
      armStallOrWaitingWatchdog(6500);
    };
    var stalledRetryHandler = function () {
      if (audio.readyState >= 2) return;
      armStallOrWaitingWatchdog(5500);
    };
    var onProgressAdvance = function () {
      var cur = Number(audio.currentTime) || 0;
      if (Math.abs(cur - lastObservedMediaTime) > 0.1 || audio.readyState >= 3) {
        clearWaitingRetry();
      }
    };
    audio.addEventListener('error', streamRetryHandler);
    audio.addEventListener('stalled', stalledRetryHandler);
    audio.addEventListener('waiting', waitingRetryHandler);
    audio.addEventListener('playing', clearWaitingRetry);
    audio.addEventListener('canplay', clearWaitingRetry);
    audio.addEventListener('canplaythrough', clearWaitingRetry);
    audio.addEventListener('timeupdate', onProgressAdvance);
    activeStreamCleanup = function () {
      clearStreamRetryTimers();
      if (activeStreamRetryCancel === clearStreamRetryTimers) activeStreamRetryCancel = null;
      audio.removeEventListener('error', streamRetryHandler);
      audio.removeEventListener('stalled', stalledRetryHandler);
      audio.removeEventListener('waiting', waitingRetryHandler);
      audio.removeEventListener('playing', clearWaitingRetry);
      audio.removeEventListener('canplay', clearWaitingRetry);
      audio.removeEventListener('canplaythrough', clearWaitingRetry);
      audio.removeEventListener('timeupdate', onProgressAdvance);
    };
    var prevBlobUrl = activeAudioBlobUrl;
    activeAudioBlobUrl = usingCachedAudioBlob ? selectedPlaybackUrl : '';
    audioDurationReadyForSong = false;
    audio.src = selectedPlaybackUrl;
    revokeActiveBlobUrl(prevBlobUrl);
    syncTimeLabels();
    startPlaybackWithAutoplaySupport();
    if (audioCacheRules && !cachedAudioKeys.has(cacheKey)) {
      scheduleBackgroundAudioCache(song, cacheKey, streamUrl, reqSeq);
    }
    scheduleNextTrackPrewarm(song);
  }

  var activeNextPrewarmTimer = 0;
  function scheduleNextTrackPrewarm(currentPlayingSong) {
    clearTimeout(activeNextPrewarmTimer);
    activeNextPrewarmTimer = setTimeout(function () {
      if (!state.currentSong || !isSameSong(state.currentSong, currentPlayingSong)) return;
      var nextSong = null;
      if (playbackQueueRules && typeof playbackQueueRules.peekNextSong === 'function') {
        nextSong = playbackQueueRules.peekNextSong(state);
      } else if (Array.isArray(state.queue) && state.queue.length > 1) {
        var idx = state.queueIndex + 1;
        if (idx < state.queue.length) nextSong = state.queue[idx];
        else if (state.repeat === 1) nextSong = state.queue[0];
      }
      if (!nextSong || isSameSong(nextSong, currentPlayingSong)) return;
      var nextCacheKey = audioCacheRules ? audioCacheRules.getAudioCacheKey(nextSong) : '';
      if (nextCacheKey && cachedAudioKeys.has(nextCacheKey)) return;
      var nextStreamUrl = nextSong.stream_url || ('/audio/' + encodeURIComponent(nextSong.file_id));
      if (nextStreamUrl && typeof fetch === 'function') {
        fetch(appendStreamUrlParam(nextStreamUrl, 'prewarm', '1'), {
          headers: { Range: 'bytes=0-16383' },
          priority: 'low'
        }).catch(function () {});
      }
    }, 2800);
  }

  function togglePlayPause() {
    if (!state.currentSong) {
      if (state.songs.length > 0) playSong(state.songs[0]);
      return;
    }
    initAudioContext(true);
    if (audio.paused && !(playbackWanted && playbackStartPending && !state.deepLinkAutoplayPending)) {
      state.deepLinkAutoplayPending = false;
      var intentToken = beginPlaybackIntent(true);
      var songAtIntent = state.currentSong;
      audio.muted = false;
      audio.volume = 1;
      try {
        var playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            if (isCurrentPlaybackIntent(intentToken, songAtIntent)) {
              playbackStartPending = false;
              setPlayingVisuals(true);
            }
          }).catch(function () {
            if (isCurrentPlaybackIntent(intentToken, songAtIntent)) armPlaybackCanPlayRetry(intentToken, songAtIntent, 250);
          });
        }
      } catch (e) {
        armPlaybackCanPlayRetry(intentToken, songAtIntent, 250);
      }
      setPlayingVisuals(true);
    } else {
      beginPlaybackIntent(false);
      audio.pause();
      setPlayingVisuals(false);
    }
  }

  function shufflePlaybackCycle(poolCopy, curTrack) {
    var nextPool = fisherYatesShuffle(poolCopy);
    if (nextPool.length > 1 && curTrack && isSameSong(nextPool[0], curTrack)) {
      var swapPos = 1 + cryptoRandInt(nextPool.length - 1);
      var tmpP = nextPool[0];
      nextPool[0] = nextPool[swapPos];
      nextPool[swapPos] = tmpP;
    }
    return nextPool;
  }

  function playNextSong() {
    if (playbackQueueRules) {
      if (state.shuffle && (!Array.isArray(state.playbackPool) || state.playbackPool.length <= 1) && state.sectionQueue.length > 1) {
        var cur = state.currentSong;
        var rest = state.sectionQueue.filter(function (s) { return !cur || !isSameSong(s, cur); });
        state.playbackPool = (cur ? [cur] : []).concat(fisherYatesShuffle(rest));
        state.playbackPoolIndex = 0;
      }
      var res = playbackQueueRules.advanceNext(state, {
        shuffle: state.shuffle,
        shuffleFn: shufflePlaybackCycle
      });
      if (res && res.song) {
        if (res.restartOnly) {
          var restartIntent = beginPlaybackIntent(true);
          var restartSong = state.currentSong;
          try { audio.currentTime = 0; var restartPromise = audio.play(); if (restartPromise && restartPromise.catch) restartPromise.catch(function () { if (isCurrentPlaybackIntent(restartIntent, restartSong)) armPlaybackCanPlayRetry(restartIntent, restartSong, 250); }); } catch (e) { armPlaybackCanPlayRetry(restartIntent, restartSong, 250); }
          return;
        }
        playSong(res.song, { preservePool: true, fromQueueEngine: true });
        return;
      }
      // Recovery path for a stale/empty queue context: continue from the active
      // section's next item instead of leaving playback stopped.
      var fallbackPool = Array.isArray(state.sectionQueue) && state.sectionQueue.length
        ? state.sectionQueue
        : (Array.isArray(state.songs) ? state.songs : []);
      if (fallbackPool.length > 0) {
        var fallbackIndex = fallbackPool.findIndex(function (item) { return isSameSong(item, state.currentSong); });
        var fallbackNext = fallbackPool[(fallbackIndex >= 0 ? fallbackIndex + 1 : 0) % fallbackPool.length];
        if (fallbackNext) {
          playSong(fallbackNext, { preservePool: true, fromQueueEngine: true });
          return;
        }
      }
    }
    if (state.queue.length === 0) {
      if (state.songs.length > 0) playSong(state.songs[0], { queueList: state.songs, sectionSource: 'library' });
      return;
    }
    if (state.queue.length === 1) {
      var singleQueueIntent = beginPlaybackIntent(true);
      var singleQueueSong = state.currentSong;
      try { audio.currentTime = 0; var singleQueuePromise = audio.play(); if (singleQueuePromise && singleQueuePromise.catch) singleQueuePromise.catch(function () { if (isCurrentPlaybackIntent(singleQueueIntent, singleQueueSong)) armPlaybackCanPlayRetry(singleQueueIntent, singleQueueSong, 250); }); } catch (e) { armPlaybackCanPlayRetry(singleQueueIntent, singleQueueSong, 250); }
      return;
    }
    state.queueIndex = (state.queueIndex + 1) % state.queue.length;
    playSong(state.queue[state.queueIndex], { fromQueueEngine: true, preservePool: true });
  }

  function playPrevSong() {
    if (audio.currentTime > 3) {
      var prevRestartIntent = beginPlaybackIntent(true);
      var prevRestartSong = state.currentSong;
      audio.currentTime = 0;
      try { var prevRestartPromise = audio.play(); if (prevRestartPromise && prevRestartPromise.catch) prevRestartPromise.catch(function () { if (isCurrentPlaybackIntent(prevRestartIntent, prevRestartSong)) armPlaybackCanPlayRetry(prevRestartIntent, prevRestartSong, 250); }); } catch (e) { armPlaybackCanPlayRetry(prevRestartIntent, prevRestartSong, 250); }
      return;
    }
    if (playbackQueueRules) {
      var res = playbackQueueRules.stepPrev(state, { shuffle: state.shuffle });
      if (res && res.song) {
        playSong(res.song, { preservePool: true, fromQueueEngine: true });
        return;
      }
    }
    if (state.queue.length === 0) return;
    state.queueIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
    playSong(state.queue[state.queueIndex], { fromQueueEngine: true });
  }

  var endedTransitionSongKey = '';
  var suppressEndDetectionUntil = 0;
  var playbackEndEvidence = { key: '', nearEndAt: 0, duration: 0, currentTime: 0, sampledAt: 0, resetAt: 0 };
  function resetPlaybackEndEvidence(song) {
    playbackEndEvidence = {
      key: getPlaybackSongKey(song),
      nearEndAt: 0,
      duration: 0,
      currentTime: 0,
      sampledAt: 0,
      resetAt: 0
    };
  }
  function getPlaybackSongKey(song) {
    if (!song) return '';
    var stable = [song.id != null ? String(song.id) : '', song.file_id || '', song.stream_url || ''].filter(Boolean).join('|');
    return stable || (String(song.title || '') + '|' + String(song.artist || '')) || 'unknown';
  }
  function getFallbackNextSong(endedSong) {
    var endedKey = getPlaybackSongKey(endedSong);
    var currentKey = getPlaybackSongKey(state.currentSong);
    if (state.currentSong && currentKey && currentKey !== endedKey) return state.currentSong;
    var candidates = [];
    if (Array.isArray(state.priorityQueue) && state.priorityQueue.length) {
      candidates.push(state.priorityQueue[0]);
    }
    var section = Array.isArray(state.sectionQueue) ? state.sectionQueue : [];
    if (section.length > 1) {
      var idx = section.findIndex(function (item) { return isSameSong(item, endedSong); });
      if (idx >= 0) candidates.push(section[(idx + 1) % section.length]);
      else candidates.push(section[0]);
    }
    var queue = Array.isArray(state.queue) ? state.queue : [];
    if (queue.length > 1) {
      var qidx = queue.findIndex(function (item) { return isSameSong(item, endedSong); });
      if (qidx >= 0) candidates.push(queue[(qidx + 1) % queue.length]);
    }
    var songs = Array.isArray(state.songs) ? state.songs : [];
    if (songs.length > 1) {
      var sidx = songs.findIndex(function (item) { return isSameSong(item, endedSong); });
      if (sidx >= 0) candidates.push(songs[(sidx + 1) % songs.length]);
    }
    return candidates.find(function (item) { return item && getPlaybackSongKey(item) !== endedKey; }) || null;
  }

  function advancePlaybackAfterEnd() {
    if (!playbackWanted) return;
    var endedSong = state.currentSong;
    if (!endedSong) return;
    var endedKey = getPlaybackSongKey(endedSong);
    if (!endedKey || endedTransitionSongKey === endedKey) return;
    if (state.lastPlayedMeta && String(state.lastPlayedMeta.songId) === String(endedSong.id) && !state.lastPlayedMeta.completed) {
      state.lastPlayedMeta.completed = true;
      emitListeningEvent(endedSong, 'complete', { playedSeconds: Math.round(audio.duration || audio.currentTime || 0) });
    }

    if (state.repeat === 'one') {
      endedTransitionSongKey = endedKey;
      try { audio.currentTime = 0; } catch (e) {}
      var repeatPromise = audio.play();
      if (repeatPromise && typeof repeatPromise.catch === 'function') repeatPromise.catch(function () { setPlayingVisuals(false); });
      return;
    }
    if (state.autoPlay === false) {
      endedTransitionSongKey = endedKey;
      playbackStartPending = false;
      setPlayingVisuals(false);
      return;
    }

    endedTransitionSongKey = endedKey;
    var requestBefore = playRequestSeq;
    // Run on the media event itself. Some Android Telegram WebViews reject a
    // delayed ended->setTimeout->play chain even though playback was already active.
    playNextSong();

    // If queue bookkeeping selected a next item but did not actually switch
    // the media source, recover from the active priority/section queue.
    setTimeout(function () {
      if (playRequestSeq !== requestBefore || !audio.paused) return;
      var fallback = getFallbackNextSong(endedSong);
      if (!fallback) return;
      if (getPlaybackSongKey(fallback) === endedKey) return;
      playSong(fallback, { preservePool: true, fromQueueEngine: true });
    }, 420);
  }
  audio.addEventListener('play', function () {
    if (!playbackWanted) {
      try { audio.pause(); } catch (e) {}
      playbackStartPending = false;
      setPlayingVisuals(false);
      return;
    }
    audio.volume = 1;
    audio.muted = false;
    endedTransitionSongKey = '';
    initAudioContext(false);
    setPlayingVisuals(true);
  });
  audio.addEventListener('playing', function () {
    if (!playbackWanted) {
      try { audio.pause(); } catch (e) {}
      playbackStartPending = false;
      return;
    }
    playbackStartPending = false;
    initAudioContext(false);
    setPlayingVisuals(true);
    syncTimeLabels();
  });
  function rememberEndProgress() {
    if (!state.currentSong || audio.seeking || Date.now() < suppressEndDetectionUntil) return;
    var key = getPlaybackSongKey(state.currentSong);
    if (playbackEndEvidence.key !== key) resetPlaybackEndEvidence(state.currentSong);
    var d = Number(audio.duration);
    var c = Number(audio.currentTime);
    if (!Number.isFinite(d) || d <= 1 || !Number.isFinite(c) || c < 0) return;
    var now = Date.now();
    var previousTime = Number(playbackEndEvidence.currentTime) || 0;
    var previousAt = Number(playbackEndEvidence.sampledAt) || 0;
    var tailWindow = Math.max(1.1, Math.min(3.2, d * 0.012));
    // Some Telegram Android WebViews reset currentTime to zero at completion and
    // omit the ended event. Detect a near-end -> zero rollback using the last media samples.
    if (previousAt > 0 && now - previousAt < 4200 && previousTime >= d - tailWindow && c < 1.25 && previousTime - c > 1.0) {
      playbackEndEvidence.resetAt = now;
    }
    playbackEndEvidence.duration = d;
    playbackEndEvidence.currentTime = c;
    playbackEndEvidence.sampledAt = now;
    // Record end evidence even if WebView has already marked the element paused.
    if (c >= d - tailWindow) playbackEndEvidence.nearEndAt = now;
  }
  function maybeAdvanceAfterTerminalPause() {
    if (!playbackWanted || !state.currentSong || state.autoPlay === false || audio.seeking || Date.now() < suppressEndDetectionUntil) return;
    var key = getPlaybackSongKey(state.currentSong);
    if (endedTransitionSongKey === key) return;
    var d = Number(audio.duration);
    var c = Number(audio.currentTime);
    var endMargin = Number.isFinite(d) ? Math.max(0.55, Math.min(1.0, d * 0.006)) : 0.85;
    var atEnd = Number.isFinite(d) && d > 1 && Number.isFinite(c) && c > 0 && c >= d - endMargin;
    var recentReset = playbackEndEvidence.key === key && playbackEndEvidence.resetAt > 0 && Date.now() - playbackEndEvidence.resetAt < 4200;
    var recentNearEndReset = playbackEndEvidence.key === key && playbackEndEvidence.nearEndAt > 0 &&
      Date.now() - playbackEndEvidence.nearEndAt < 3600 && Number.isFinite(c) && c < 1.25;
    if (audio.ended || atEnd || recentReset || (audio.paused && recentNearEndReset)) advancePlaybackAfterEnd();
  }
  audio.addEventListener('pause', function () {
    setPlayingVisuals(false);
    rememberEndProgress();
    // Wait a beat so a normal user pause can settle before checking the end.
    setTimeout(maybeAdvanceAfterTerminalPause, 160);
  });
  audio.addEventListener('ended', function () { advancePlaybackAfterEnd(); });
  audio.addEventListener('seeking', function () {
    // A user-initiated seek must never be mistaken for Android's end-of-track reset.
    playbackEndEvidence.nearEndAt = 0;
    playbackEndEvidence.sampledAt = 0;
    playbackEndEvidence.resetAt = 0;
  });
  audio.addEventListener('seeked', function () {
    if (!state.currentSong) return;
    playbackEndEvidence.key = getPlaybackSongKey(state.currentSong);
    playbackEndEvidence.currentTime = Number(audio.currentTime) || 0;
    playbackEndEvidence.sampledAt = Date.now();
    playbackEndEvidence.nearEndAt = 0;
    playbackEndEvidence.resetAt = 0;
  });

  audio.addEventListener('timeupdate', function () {
    syncTimeLabels();
    syncLyricsTime((audio.currentTime || 0) + 0.12);
    rememberEndProgress();
    var curPlaySec = Number(audio.currentTime) || 0;
    if (state.currentSong && state.lastPlayedMeta && String(state.lastPlayedMeta.songId) === String(state.currentSong.id) && !state.lastPlayedMeta.meaningfulSent) {
      var durSec = Number(audio.duration) || 0;
      if (curPlaySec >= 30 || (durSec > 5 && (curPlaySec / durSec) >= 0.4)) {
        state.lastPlayedMeta.meaningfulSent = true;
        emitListeningEvent(state.currentSong, 'meaningful_listen', { playedSeconds: Math.round(curPlaySec) });
      }
    }
    // Some Telegram Android WebViews stop dispatching timeupdate just before
    // the last frame. Advance only at the real tail, not during ordinary playback.
    if (audio.duration > 0 && Number.isFinite(audio.duration) &&
        audio.currentTime >= audio.duration - 0.12 && !audio.seeking) {
      advancePlaybackAfterEnd();
    }
  });

  // Independent end watcher for mobile WebViews where ended/timeupdate are lost.
  var playbackEndWatchdog = setInterval(function () {
    if (!state.currentSong || state.autoPlay === false || audio.seeking || Date.now() < suppressEndDetectionUntil) return;
    rememberEndProgress();
    var key = getPlaybackSongKey(state.currentSong);
    var d = Number(audio.duration);
    var c = Number(audio.currentTime);
    var endMargin = Number.isFinite(d) ? Math.max(0.45, Math.min(0.9, d * 0.005)) : 0.7;
    var atEnd = Number.isFinite(d) && d > 1 && Number.isFinite(c) && c > 0 && c >= d - endMargin;
    var recentReset = playbackEndEvidence.key === key && playbackEndEvidence.resetAt > 0 && Date.now() - playbackEndEvidence.resetAt < 4200;
    var recentNearEndReset = playbackEndEvidence.key === key && playbackEndEvidence.nearEndAt > 0 &&
      Date.now() - playbackEndEvidence.nearEndAt < 3600 && Number.isFinite(c) && c < 1.25;
    if (audio.ended || (audio.paused && (atEnd || recentReset || recentNearEndReset))) {
      advancePlaybackAfterEnd();
    }
  }, 120);

  function handleAudioDurationResolved() {
    audio.volume = 1;
    audio.muted = false;
    audioDurationReadyForSong = Boolean(audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 0);
    syncTimeLabels();
    if (!audioDurationReadyForSong || !state.currentSong) return;
    var resolvedDur = Math.round(audio.duration);
    if (lyricsFetchDelayTimer) {
      clearTimeout(lyricsFetchDelayTimer);
      lyricsFetchDelayTimer = 0;
    }
    var needsReload = state.lyricsLoadedForSongId !== state.currentSong.id ||
      state.lyricsLoadedDuration === 0 ||
      Math.abs(resolvedDur - state.lyricsLoadedDuration) >= 2;
    if (needsReload) {
      loadLyricsForSong(state.currentSong, true);
    }
  }
  audio.addEventListener('loadedmetadata', handleAudioDurationResolved);
  audio.addEventListener('durationchange', handleAudioDurationResolved);

  function handleSeekInput(percent) {
    isUserSeeking = true;
    userSeekTargetPercent = percent;
    currentProgressPercent = percent;
    document.body.classList.add('seeking');
    var dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    var previewTime = (percent / 100) * dur;
    var sl = document.getElementById('seekSlider');
    var lsl = document.getElementById('lyrSeekSlider');
    if (sl) sl.value = percent;
    if (lsl) lsl.value = percent;
    document.getElementById('currentTimeLabel').textContent = formatTime(previewTime);
    document.getElementById('lyrCurTime').textContent = formatTime(previewTime);
    var rightText = state.showRemaining ? ('-' + formatTime(Math.max(0, dur - previewTime))) : formatTime(dur);
    document.getElementById('durationLabel').textContent = rightText;
    document.getElementById('lyrRemTime').textContent = rightText;
    // Keep the seek line perfectly straight while the user is scrubbing.
    renderPlayerWave(percent, wavePhase, 0);
    renderLyricsWave(percent, wavePhase, 0);
    renderMiniWave(percent);
    syncLyricsTime(previewTime);
  }

  function commitSeek(percent) {
    isUserSeeking = false;
    document.body.classList.remove('seeking');
    var dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    if (!dur) {
      syncTimeLabels();
      return;
    }
    if (percent >= 98.5) {
      if (state.repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(function () {});
      } else {
        playNextSong();
      }
    } else {
      var targetTime = Math.max(0, Math.min(dur - 0.2, (percent / 100) * dur));
      audio.currentTime = targetTime;
      syncLyricsTime(targetTime);
    }
    syncTimeLabels();
  }

  ['seekSlider', 'lyrSeekSlider'].forEach(function (id) {
    var sl = document.getElementById(id);
    if (!sl) return;
    sl.addEventListener('pointerdown', function () {
      isUserSeeking = true;
      document.body.classList.add('seeking');
      renderPlayerWave(currentProgressPercent, wavePhase, 0);
      renderLyricsWave(currentProgressPercent, wavePhase, 0);
    });
    sl.addEventListener('input', function (e) {
      handleSeekInput(Number(e.target.value) || 0);
    });
    sl.addEventListener('change', function (e) {
      commitSeek(Number(e.target.value) || 0);
    });
    sl.addEventListener('pointerup', function (e) {
      commitSeek(Number(e.target.value) || 0);
    });
    sl.addEventListener('pointercancel', function (e) {
      commitSeek(Number(e.target.value) || 0);
    });
  });

  document.getElementById('ctrlPlay').addEventListener('click', togglePlayPause);
  document.getElementById('miniPlayBtn').addEventListener('click', function (e) { e.stopPropagation(); togglePlayPause(); });
  document.getElementById('lyrPlayBtn').addEventListener('click', togglePlayPause);
  document.getElementById('ctrlNext').addEventListener('click', playNextSong);
  document.getElementById('lyrNextBtn').addEventListener('click', playNextSong);
  document.getElementById('ctrlPrev').addEventListener('click', playPrevSong);
  document.getElementById('lyrPrevBtn').addEventListener('click', playPrevSong);
  document.getElementById('ctrlShuffle').addEventListener('click', function () {
    state.shuffle = !state.shuffle;
    syncShuffleUI();
    haptic('light');
    if (state.shuffle) {
      // sectionQueue is the authoritative active tab/playlist context. The
      // rendered queue may also contain user-priority tracks, so never use it
      // as a fallback shuffle source while a real section context exists.
      var poolSrc = Array.isArray(state.sectionQueue) && state.sectionQueue.length > 0
        ? state.sectionQueue.slice()
        : (Array.isArray(state.queue) ? state.queue.slice() : []);
      if (state.currentSong && !poolSrc.some(function (s) { return isSameSong(s, state.currentSong); }) && poolSrc.length === 0) {
        poolSrc = [state.currentSong];
      }
      if (poolSrc.length > 1) {
        var cur = state.currentSong;
        var hasCur = cur && poolSrc.some(function (s) { return isSameSong(s, cur); });
        var rest = hasCur ? poolSrc.filter(function (s) { return !isSameSong(s, cur); }) : poolSrc.slice();
        state.playbackPool = (hasCur ? [cur] : []).concat(fisherYatesShuffle(rest));
        state.playbackPoolIndex = hasCur ? 0 : -1;
      } else {
        state.playbackPool = poolSrc.slice();
        state.playbackPoolIndex = poolSrc.length > 0 ? 0 : -1;
      }
      rebuildShuffleOrder(true);
      var curSub = state.currentSong ? ((state.currentSong.title || '') + (state.currentSong.artist ? ' · ' + state.currentSong.artist : '')) : '';
      showToast(t('shuffle'), '🔀', null, { variant: 'shuffle', subtitle: curSub || t('shuffleSub') });
    } else {
      state.playbackPool = [];
      state.playbackPoolIndex = -1;
      state.shuffleOrder = [];
      state.shufflePos = -1;
    }
  });
  function shuffleSectionPool(pool, emptyToastKey, sectionSource) {
    if (!Array.isArray(pool) || pool.length === 0) {
      showToast(t(emptyToastKey || 'noSongs'), '⚠️');
      return;
    }
    var candidates = pool.slice();
    if (state.currentSong && candidates.length > 1) {
      var nonCur = candidates.filter(function (s) { return !isSameSong(s, state.currentSong); });
      if (nonCur.length > 0) candidates = nonCur;
    }
    var first = candidates[cryptoRandInt(candidates.length)];
    var rest = pool.filter(function (s) { return !isSameSong(s, first); });
    var orderedPool = [first].concat(fisherYatesShuffle(rest));
    state.playbackPool = orderedPool.slice();
    state.playbackPoolIndex = 0;
    state.shuffle = true;
    if (playbackQueueRules) {
      playbackQueueRules.setSectionContext(state, pool, first, sectionSource || '');
    }
    syncShuffleUI();
    haptic('light');
    playSong(first, { preservePool: true, fromQueueEngine: Boolean(playbackQueueRules) });
    var firstSub = (first.title || '') + (first.artist ? ' · ' + first.artist : '');
    showToast(t('shuffle'), '🔀', null, { variant: 'shuffle', subtitle: firstSub });
  }

  var libShuffleBtnEl = document.getElementById('libraryShuffleBtn');
  if (libShuffleBtnEl) {
    libShuffleBtnEl.addEventListener('click', function () {
      shuffleSectionPool(state.songs, 'noSongs', 'library');
    });
  }
  document.getElementById('ctrlRepeat').addEventListener('click', function () {
    if (!state.repeat) state.repeat = true;
    else if (state.repeat === true) state.repeat = 'one';
    else state.repeat = false;
    updateRepeatIcon();
  });
  setPlayingVisuals(false);
  updateRepeatIcon();

  /* Full Player Open / Close & Smooth Velocity-Preserving Spring Gesture Engine */
  var fullPlayerEl = document.getElementById('fullPlayer');
  var miniPlayerEl = document.getElementById('miniPlayer');
  var gestureRules = typeof __createPlayerGestureRules === 'function'
    ? __createPlayerGestureRules()
    : {
        MIN_DRAG_THRESHOLD_PX: 10,
        shouldStartDrag: function (dx, dy) { return Math.abs(dy) >= 10 && Math.abs(dy) >= Math.abs(dx) * 1.1; },
        shouldOpenFromDrag: function (dy, velPxPerMs, vh) { return (-dy > Math.max(68, (vh || 800) * 0.20) && velPxPerMs <= 0.15) || velPxPerMs < -0.35; },
        shouldCloseFromDrag: function (dy, velPxPerMs, vh) { return (dy > Math.max(76, (vh || 800) * 0.22) && velPxPerMs >= -0.15) || (velPxPerMs > 0.35 && dy > 20); },
        isInteractiveDragTarget: function (target) { return Boolean(target && target.closest && target.closest('button, a, input, select, textarea, .wavy-seeker, .player-quick-actions')); }
      };
  var playerSpringRaf = 0;
  var fpSlideTimer = 0;
  var fpCloseTimer = 0;
  var resetPlayerSwipeState = function () {};

  function clearFpCloseTimer() {
    if (fpCloseTimer) {
      clearTimeout(fpCloseTimer);
      fpCloseTimer = 0;
    }
  }

  function flushWebViewHitTest() {
    try {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (window.getSelection) window.getSelection().removeAllRanges();
      var root = document.documentElement;
      void root.offsetHeight; // force reflow
    } catch (e) {}
  }

  function forceWebViewHitTest() {
    try {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      window.scrollBy(0, 1);
      setTimeout(function() { window.scrollBy(0, -1); }, 10);
    } catch (e) {}
  }

  function finishFullPlayerClose() {
    clearFpCloseTimer();
    if (fullPlayerEl && !state.playerOpen) {
      fullPlayerEl.classList.remove('is-closing', 'fp-sliding', 'dragging', 'spring-anim', 'spring-closing', 'open');
      fullPlayerEl.style.pointerEvents = 'none';
      fullPlayerEl.style.transform = '';
      fullPlayerEl.inert = true;
      if (overlayStack.length === 0) document.body.classList.remove('overlay-scroll-lock');
    }
  }

  if (fullPlayerEl) {
    fullPlayerEl.inert = true;
    fullPlayerEl.addEventListener('transitionend', function (ev) {
      if (ev.target === fullPlayerEl && ev.propertyName === 'transform' && !state.playerOpen) {
        finishFullPlayerClose();
      }
    });
  }

  function markPlayerSliding(ms) {
    if (!fullPlayerEl) return;
    if (fpSlideTimer) clearTimeout(fpSlideTimer);
    fullPlayerEl.classList.add('fp-sliding');
    fpSlideTimer = setTimeout(function () {
      fpSlideTimer = 0;
      if (fullPlayerEl) fullPlayerEl.classList.remove('fp-sliding');
      wakeVisualLoop();
    }, ms || 225);
  }

  function stopPlayerSpring() {
    if (playerSpringRaf) {
      cancelAnimationFrame(playerSpringRaf);
      playerSpringRaf = 0;
    }
    if (fpSlideTimer) {
      clearTimeout(fpSlideTimer);
      fpSlideTimer = 0;
    }
    clearFpCloseTimer();
    if (fullPlayerEl) fullPlayerEl.classList.remove('spring-anim', 'spring-closing', 'fp-sliding', 'fp-opening', 'dragging', 'is-closing');
    if (miniPlayerEl) miniPlayerEl.classList.remove('dragging-player');
    resetPlayerSwipeState();
  }

  function syncMiniPlayerForFullY(yPx, vh) {
    if (!miniPlayerEl) return;
    var prog = Math.max(0, Math.min(1, 1 - (yPx / Math.max(1, vh))));
    var miniOpacity = Math.max(0, 1 - prog * 1.45);
    var miniLift = -prog * 14;
    var miniScale = 1 - prog * 0.03;
    if (!miniPlayerEl.classList.contains('dragging-player')) miniPlayerEl.classList.add('dragging-player');
    miniPlayerEl.style.opacity = miniOpacity.toFixed(3);
    miniPlayerEl.style.transform = 'translate3d(0, ' + miniLift.toFixed(2) + 'px, 0) scale(' + miniScale.toFixed(4) + ')';
  }

  function clearMiniPlayerDragStyles() {
    if (!miniPlayerEl) return;
    miniPlayerEl.classList.remove('dragging-player');
    miniPlayerEl.style.opacity = '';
    miniPlayerEl.style.transform = '';
  }

  function ensurePlayerCoverReady() {
    var pImg = document.getElementById('playerCoverImg');
    if (pImg && (!pImg.getAttribute('src') || (pImg.complete && pImg.naturalWidth === 0))) {
      pImg.src = DEFAULT_COVER;
    }
  }

  function animatePlayerSpring(startY, startVelPxPerMs, shouldOpen) {
    stopPlayerSpring();
    var vh = window.innerHeight || 800;
    var y = Math.max(-vh * 0.25, Math.min(vh, startY));
    var v = Math.max(-4200, Math.min(4200, (startVelPxPerMs || 0) * 1000));
    var targetY = shouldOpen ? 0 : vh;

    if (shouldOpen) {
      if (fullPlayerEl) {
        fullPlayerEl.scrollTop = 0;
        fullPlayerEl.style.zIndex = '205';
        fullPlayerEl.classList.add('fp-opening');
      }
      ensurePlayerCoverReady();
      ensurePlayerPaletteReady();
      document.body.classList.add('overlay-scroll-lock');
      if (!state.playerOpen) {
        state.playerOpen = true;
        pushOverlay('fullPlayer', closeFullPlayer);
      }
      document.body.classList.add('player-open');
      fullPlayerEl.inert = false;
      fullPlayerEl.style.pointerEvents = 'auto';
      fullPlayerEl.setAttribute('aria-hidden', 'false');
      fullPlayerEl.classList.remove('spring-closing', 'is-closing');
      fullPlayerEl.classList.add('open');
    } else {
      state.playerOpen = false;
      document.body.classList.remove('player-open');
      fullPlayerEl.inert = true;
      fullPlayerEl.style.pointerEvents = 'none';
      fullPlayerEl.style.zIndex = '';
      fullPlayerEl.setAttribute('aria-hidden', 'true');
      fullPlayerEl.classList.add('spring-closing');
      fullPlayerEl.classList.remove('open', 'is-closing');
      popOverlay('fullPlayer');
      if (overlayStack.length === 0) document.body.classList.remove('overlay-scroll-lock');
    }

    fullPlayerEl.classList.remove('dragging');
    fullPlayerEl.classList.add('spring-anim');
    var stiffness = 460;
    var damping = 43;
    var springStartedAt = performance.now();
    var prevTime = springStartedAt;

    function step(now) {
      var dtSec = Math.min(0.036, Math.max(0.004, (now - prevTime) / 1000));
      var elapsed = now - springStartedAt;
      prevTime = now;
      var accel = -stiffness * (y - targetY) - damping * v;
      v += accel * dtSec;
      y += v * dtSec;
      if (elapsed > 175) {
        var blend = Math.min(1, (elapsed - 175) / 55);
        y += (targetY - y) * blend;
      }
      if (shouldOpen && y < -4) { y = -4; v = Math.max(0, v); }
      if (!shouldOpen && y > vh + 2) { y = vh; v = 0; }

      fullPlayerEl.style.transform = 'translate3d(0, ' + y.toFixed(2) + 'px, 0)';
      syncMiniPlayerForFullY(y, vh);

      if ((Math.abs(targetY - y) < 0.9 && Math.abs(v) < 25) || elapsed >= 235) {
        playerSpringRaf = 0;
        fullPlayerEl.style.transform = '';
        fullPlayerEl.classList.remove('spring-anim', 'spring-closing', 'dragging', 'is-closing');
        fullPlayerEl.inert = !shouldOpen;
        fullPlayerEl.style.pointerEvents = shouldOpen ? 'auto' : 'none';
        fullPlayerEl.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
        clearMiniPlayerDragStyles();
        if (shouldOpen) {
          requestAnimationFrame(function () {
            if (fullPlayerEl && state.playerOpen) {
              fullPlayerEl.classList.remove('fp-opening');
              fullPlayerEl.style.pointerEvents = 'auto';
            }
            measureCoverCanvas();
            wakeVisualLoop();
            flushWebViewHitTest();
          });
        } else {
          if (fullPlayerEl) fullPlayerEl.classList.remove('fp-opening');
          if (overlayStack.length === 0) document.body.classList.remove('overlay-scroll-lock');
          flushWebViewHitTest();
        }
        return;
      }
      playerSpringRaf = requestAnimationFrame(step);
    }
    playerSpringRaf = requestAnimationFrame(step);
  }

  function openFullPlayer() {
    stopPlayerSpring();
    state.playerOpen = true;
    document.body.classList.add('player-open');
    if (fullPlayerEl) {
      fullPlayerEl.style.zIndex = '205';
      fullPlayerEl.scrollTop = 0;
      fullPlayerEl.classList.add('fp-opening');
    }
    document.body.classList.add('overlay-scroll-lock');
    ensurePlayerCoverReady();
    ensurePlayerPaletteReady();
    fullPlayerEl.inert = false;
    fullPlayerEl.classList.remove('dragging', 'spring-anim', 'spring-closing', 'is-closing');
    fullPlayerEl.style.transform = '';
    fullPlayerEl.style.pointerEvents = 'auto';
    fullPlayerEl.setAttribute('aria-hidden', 'false');
    clearMiniPlayerDragStyles();
    markPlayerSliding(240);
    fullPlayerEl.classList.add('open');
    pushOverlay('fullPlayer', closeFullPlayer);
    wakeVisualLoop();
    requestAnimationFrame(function () {
      measureCoverCanvas();
      flushWebViewHitTest();
      requestAnimationFrame(function () {
        if (fullPlayerEl) fullPlayerEl.classList.remove('fp-opening');
      });
    });
  }
  function closeFullPlayer() {
    stopPlayerSpring();
    state.playerOpen = false;
    document.body.classList.remove('player-open');
    if (fullPlayerEl) fullPlayerEl.style.zIndex = '';
    fullPlayerEl.inert = true;
    fullPlayerEl.classList.remove('dragging', 'spring-anim', 'spring-closing');
    fullPlayerEl.style.transform = '';
    fullPlayerEl.style.pointerEvents = 'none';
    fullPlayerEl.setAttribute('aria-hidden', 'true');
    clearMiniPlayerDragStyles();
    markPlayerSliding(240);
    fullPlayerEl.classList.add('is-closing');
    fullPlayerEl.classList.remove('open');
    popOverlay('fullPlayer');
    if (overlayStack.length === 0) document.body.classList.remove('overlay-scroll-lock');
    fpCloseTimer = setTimeout(finishFullPlayerClose, 240);
  }

  var playerCloseBtnEl = document.getElementById('playerCloseBtn');
  if (playerCloseBtnEl) {
    playerCloseBtnEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    playerCloseBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      closeFullPlayer();
    });
  }
  var playerMenuBtnEl = document.getElementById('playerMenuBtn');
  if (playerMenuBtnEl) {
    playerMenuBtnEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    playerMenuBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (state.currentSong) openSongActionsSheet(state.currentSong, null);
    });
  }

  (function bindPlayerSwipeEngine() {
    function createVelTracker() {
      var samples = [];
      return {
        reset: function (y) { samples = [{ y: y, t: performance.now() }]; },
        push: function (y) {
          var now = performance.now();
          samples.push({ y: y, t: now });
          while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
        },
        getVel: function () {
          if (samples.length < 2) return 0;
          var a = samples[0], b = samples[samples.length - 1];
          var dt = Math.max(8, b.t - a.t);
          return (b.y - a.y) / dt;
        }
      };
    }

    var mpVel = createVelTracker();
    var miniSuppressClickUntil = 0;
    var mpStartX = 0, mpStartY = 0, mpLastY = 0, mpDragging = false, mpMoved = false, mpPointerId = null;
    var mpRenderRaf = 0;
    var mpLastPointerMoveTs = 0;
    function renderMiniDragFrame() {
      if (!mpDragging || !mpMoved || !fullPlayerEl) return;
      var vh = window.innerHeight || 800;
      var offset = Math.max(0, Math.min(vh, vh + mpLastY - mpStartY));
      fullPlayerEl.style.transform = 'translate3d(0, ' + offset.toFixed(1) + 'px, 0)';
      syncMiniPlayerForFullY(offset, vh);
    }
    function scheduleMiniDragRender() {
      if (mpRenderRaf) return;
      mpRenderRaf = requestAnimationFrame(function () {
        mpRenderRaf = 0;
        renderMiniDragFrame();
      });
    }

    function processMiniMove(cx, cy, ev) {
      if (!mpDragging) return;
      mpLastY = cy;
      mpVel.push(mpLastY);
      var dx = cx - mpStartX;
      var dy = mpLastY - mpStartY;
      if (!mpMoved) {
        if (Math.abs(dx) > Math.abs(dy) + 12 && Math.abs(dx) >= 14) {
          detachMiniWindowListeners();
          mpDragging = false;
          mpPointerId = null;
          return;
        }
        if (gestureRules.shouldStartDrag(dx, dy, gestureRules.MIN_DRAG_THRESHOLD_PX)) {
          if (dy < 0) {
            mpMoved = true;
            ensurePlayerCoverReady();
            ensurePlayerPaletteReady();
            if (fullPlayerEl) {
              fullPlayerEl.style.zIndex = '205';
              fullPlayerEl.inert = false;
              fullPlayerEl.classList.add('dragging');
            }
            renderMiniDragFrame();
          } else if (dy >= 14) {
            detachMiniWindowListeners();
            mpDragging = false;
            mpPointerId = null;
            return;
          }
        }
      }
      if (mpMoved) {
        if (ev && ev.cancelable) ev.preventDefault();
        scheduleMiniDragRender();
      }
    }

    function onMiniTouchMove(e) {
      if (!mpDragging) return;
      if (e.touches && e.touches.length > 0) {
        var t0 = e.touches[0];
        var tx = t0.clientX || 0;
        var ty = t0.clientY || 0;
        if (mpMoved || (Math.abs(ty - mpStartY) >= 2 && Math.abs(ty - mpStartY) >= Math.abs(tx - mpStartX) * 0.75)) {
          if (e.cancelable) e.preventDefault();
        }
        if (performance.now() - mpLastPointerMoveTs > 24) {
          processMiniMove(tx, ty, e);
        }
      } else if (mpMoved && e.cancelable) {
        e.preventDefault();
      }
    }

    function onMiniTouchEnd(e) {
      if (!mpDragging) return;
      if (e.changedTouches && e.changedTouches.length > 0) {
        mpLastY = e.changedTouches[0].clientY;
        mpVel.push(mpLastY);
      }
      finishMiniDrag(e);
    }

    function onMiniWindowMove(e) {
      if (!mpDragging) return;
      if (mpPointerId != null && e.pointerId != null && e.pointerId !== mpPointerId) return;
      mpLastPointerMoveTs = performance.now();
      processMiniMove(e.clientX || 0, e.clientY || 0, e);
    }

    function finishMiniDrag(e) {
      if (!mpDragging) return;
      if (e && mpPointerId != null && e.pointerId != null && e.pointerId !== mpPointerId && e.type !== 'touchend' && e.type !== 'touchcancel') return;
      var wasMoved = mpMoved;
      detachMiniWindowListeners();
      mpDragging = false;
      mpMoved = false;
      mpPointerId = null;
      if (wasMoved) miniSuppressClickUntil = Date.now() + 260;

      if (!wasMoved) {
        fullPlayerEl.classList.remove('dragging');
        if (!state.playerOpen) {
          fullPlayerEl.style.transform = '';
          fullPlayerEl.style.zIndex = '';
          fullPlayerEl.style.pointerEvents = 'none';
          fullPlayerEl.inert = true;
        }
        clearMiniPlayerDragStyles();
        return;
      }
      if (e && (e.type === 'pointercancel' || e.type === 'touchcancel')) {
        var cancelDy = mpLastY - mpStartY;
        var cancelVh = window.innerHeight || 800;
        if (-cancelDy > Math.max(56, cancelVh * 0.16)) {
          animatePlayerSpring(Math.max(0, Math.min(cancelVh, cancelVh + cancelDy)), 0, true);
        } else {
          animatePlayerSpring(Math.max(0, Math.min(cancelVh, cancelVh + cancelDy)), 0, false);
        }
        return;
      }
      var dy = mpLastY - mpStartY;
      var vel = mpVel.getVel();
      var vh = window.innerHeight || 800;
      var currentOffset = Math.max(0, Math.min(vh, vh + dy));
      var shouldOpen = gestureRules.shouldOpenFromDrag(dy, vel, vh);
      animatePlayerSpring(currentOffset, vel, shouldOpen);
    }

    function detachMiniWindowListeners() {
      if (mpRenderRaf) { cancelAnimationFrame(mpRenderRaf); mpRenderRaf = 0; }
      window.removeEventListener('pointermove', onMiniWindowMove, true);
      window.removeEventListener('pointerup', finishMiniDrag, true);
      window.removeEventListener('pointercancel', finishMiniDrag, true);
      window.removeEventListener('touchmove', onMiniTouchMove, true);
      window.removeEventListener('touchend', onMiniTouchEnd, true);
      window.removeEventListener('touchcancel', finishMiniDrag, true);
    }

    function beginMiniDragSession(startX, startY, pointerId) {
      detachMiniWindowListeners();
      stopPlayerSpring();
      miniSuppressClickUntil = 0;
      mpStartX = startX;
      mpStartY = startY;
      mpLastY = startY;
      mpLastPointerMoveTs = 0;
      mpVel.reset(startY);
      mpDragging = true;
      mpMoved = false;
      mpPointerId = pointerId != null ? pointerId : null;
      window.addEventListener('pointermove', onMiniWindowMove, { capture: true, passive: false });
      window.addEventListener('pointerup', finishMiniDrag, { capture: true });
      window.addEventListener('pointercancel', finishMiniDrag, { capture: true });
      window.addEventListener('touchmove', onMiniTouchMove, { capture: true, passive: false });
      window.addEventListener('touchend', onMiniTouchEnd, { capture: true, passive: false });
      window.addEventListener('touchcancel', finishMiniDrag, { capture: true, passive: false });
    }

    miniPlayerEl.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
    miniPlayerEl.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (gestureRules.isInteractiveDragTarget(e.target)) return;
      if (mpDragging && e.pointerType === 'touch') {
        if (mpPointerId == null && e.pointerId != null) mpPointerId = e.pointerId;
        return;
      }
      beginMiniDragSession(e.clientX || 0, e.clientY || 0, e.pointerId);
    });
    miniPlayerEl.addEventListener('touchstart', function (e) {
      if (mpDragging || !e.touches || e.touches.length === 0) return;
      if (gestureRules.isInteractiveDragTarget(e.target)) return;
      beginMiniDragSession(e.touches[0].clientX || 0, e.touches[0].clientY || 0, null);
    }, { passive: true });

    miniPlayerEl.addEventListener('click', function (e) {
      if (gestureRules.isInteractiveDragTarget(e.target)) return;
      if (Date.now() < miniSuppressClickUntil) {
        miniSuppressClickUntil = 0;
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      openFullPlayer();
    });

    var fpVel = createVelTracker();
    var fpStartX = 0, fpStartY = 0, fpLastY = 0, fpDragging = false, fpMoved = false, fpPointerId = null;
    var fpRenderRaf = 0;
    var fpLastPointerMoveTs = 0;
    function scheduleFullDragRender() {
      if (fpRenderRaf) return;
      fpRenderRaf = requestAnimationFrame(function () {
        fpRenderRaf = 0;
        if (!fpDragging || !fpMoved) return;
        var vh = window.innerHeight || 800;
        var dy = fpLastY - fpStartY;
        var rubber = dy < 0 ? dy * 0.16 : Math.min(vh, dy);
        fullPlayerEl.style.transform = 'translate3d(0, ' + rubber.toFixed(1) + 'px, 0)';
        if (dy > 0) syncMiniPlayerForFullY(rubber, vh);
      });
    }

    function detachFullWindowListeners() {
      if (fpRenderRaf) { cancelAnimationFrame(fpRenderRaf); fpRenderRaf = 0; }
      window.removeEventListener('pointermove', moveFullDrag, true);
      window.removeEventListener('pointerup', endFullDrag, true);
      window.removeEventListener('pointercancel', endFullDrag, true);
      window.removeEventListener('touchmove', onFullTouchMove, true);
      window.removeEventListener('touchend', onFullTouchEnd, true);
      window.removeEventListener('touchcancel', endFullDrag, true);
    }

    function processFullMove(cx, cy, ev) {
      if (!fpDragging) return;
      fpLastY = cy;
      fpVel.push(fpLastY);
      var dx = cx - fpStartX;
      var dy = fpLastY - fpStartY;
      if (!fpMoved) {
        if (Math.abs(dx) > Math.abs(dy) + 12 && Math.abs(dx) >= 14) {
          detachFullWindowListeners();
          fpDragging = false;
          fpPointerId = null;
          return;
        }
        if (gestureRules.shouldStartDrag(dx, dy, gestureRules.MIN_DRAG_THRESHOLD_PX)) {
          fpMoved = true;
          fullPlayerEl.classList.add('dragging');
        } else {
          return;
        }
      }
      if (ev && ev.cancelable) ev.preventDefault();
      scheduleFullDragRender();
    }

    function onFullTouchMove(e) {
      if (!fpDragging) return;
      if (e.touches && e.touches.length > 0) {
        var t0 = e.touches[0];
        var tx = t0.clientX || 0;
        var ty = t0.clientY || 0;
        if (fpMoved || (ty - fpStartY >= 3 && Math.abs(ty - fpStartY) >= Math.abs(tx - fpStartX) * 0.8)) {
          if (e.cancelable) e.preventDefault();
        }
        if (performance.now() - fpLastPointerMoveTs > 24) {
          processFullMove(tx, ty, e);
        }
      } else if (fpMoved && e.cancelable) {
        e.preventDefault();
      }
    }

    function onFullTouchEnd(e) {
      if (!fpDragging) return;
      if (e.changedTouches && e.changedTouches.length > 0) {
        fpLastY = e.changedTouches[0].clientY;
        fpVel.push(fpLastY);
      }
      endFullDrag(e);
    }

    function beginFullDragSession(startX, startY, pointerId) {
      detachFullWindowListeners();
      stopPlayerSpring();
      fpStartX = startX;
      fpStartY = startY;
      fpLastY = startY;
      fpLastPointerMoveTs = 0;
      fpVel.reset(startY);
      fpDragging = true;
      fpMoved = false;
      fpPointerId = pointerId != null ? pointerId : null;
      window.addEventListener('pointermove', moveFullDrag, { capture: true, passive: false });
      window.addEventListener('pointerup', endFullDrag, { capture: true });
      window.addEventListener('pointercancel', endFullDrag, { capture: true });
      window.addEventListener('touchmove', onFullTouchMove, { capture: true, passive: false });
      window.addEventListener('touchend', onFullTouchEnd, { capture: true, passive: false });
      window.addEventListener('touchcancel', endFullDrag, { capture: true, passive: false });
    }

    function startFullDrag(e) {
      if (!state.playerOpen || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (gestureRules.isInteractiveDragTarget(e.target)) return;
      if (fullPlayerEl.scrollTop > 2) return;
      if (fpDragging && e.pointerType === 'touch') {
        if (fpPointerId == null && e.pointerId != null) fpPointerId = e.pointerId;
        return;
      }
      beginFullDragSession(e.clientX || 0, e.clientY || 0, e.pointerId);
    }

    function startFullTouchDrag(e) {
      if (!state.playerOpen || fpDragging || !e.touches || e.touches.length === 0) return;
      if (gestureRules.isInteractiveDragTarget(e.target)) return;
      if (fullPlayerEl.scrollTop > 2) return;
      beginFullDragSession(e.touches[0].clientX || 0, e.touches[0].clientY || 0, null);
    }

    function moveFullDrag(e) {
      if (!fpDragging) return;
      if (fpPointerId != null && e.pointerId != null && e.pointerId !== fpPointerId) return;
      fpLastPointerMoveTs = performance.now();
      processFullMove(e.clientX || 0, e.clientY || 0, e);
    }

    function endFullDrag(e) {
      if (!fpDragging) return;
      if (e && fpPointerId != null && e.pointerId != null && e.pointerId !== fpPointerId && e.type !== 'touchend' && e.type !== 'touchcancel') return;
      var wasMoved = fpMoved;
      detachFullWindowListeners();
      fpDragging = false;
      fpMoved = false;
      fpPointerId = null;
      if (!wasMoved) {
        fullPlayerEl.classList.remove('dragging');
        fullPlayerEl.style.transform = '';
        fullPlayerEl.style.pointerEvents = state.playerOpen ? 'auto' : 'none';
        clearMiniPlayerDragStyles();
        return;
      }
      var dy = fpLastY - fpStartY;
      var vel = (e && (e.type === 'pointercancel' || e.type === 'touchcancel')) ? 0 : fpVel.getVel();
      var vh = window.innerHeight || 800;
      var rubber = dy < 0 ? dy * 0.16 : Math.min(vh, dy);
      var shouldClose = gestureRules.shouldCloseFromDrag(dy, vel, vh);
      animatePlayerSpring(rubber, vel, !shouldClose);
    }

    resetPlayerSwipeState = function () {
      detachMiniWindowListeners();
      detachFullWindowListeners();
      mpDragging = false;
      mpMoved = false;
      mpPointerId = null;
      fpDragging = false;
      fpMoved = false;
      fpPointerId = null;
    };

    window.addEventListener('blur', function () {
      if (mpDragging || fpDragging || playerSpringRaf) {
        stopPlayerSpring();
        if (fullPlayerEl) {
          fullPlayerEl.style.transform = '';
          fullPlayerEl.style.pointerEvents = state.playerOpen ? 'auto' : 'none';
        }
        clearMiniPlayerDragStyles();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && (mpDragging || fpDragging || playerSpringRaf)) {
        stopPlayerSpring();
        if (fullPlayerEl) {
          fullPlayerEl.style.transform = '';
          fullPlayerEl.style.pointerEvents = state.playerOpen ? 'auto' : 'none';
        }
        clearMiniPlayerDragStyles();
      }
    });

    var dragZones = [
      document.getElementById('playerTopBar'),
      document.getElementById('visualizerArea'),
      document.querySelector('#fullPlayer .player-meta')
    ];
    dragZones.forEach(function (zone) {
      if (!zone) return;
      zone.addEventListener('pointerdown', startFullDrag);
      zone.addEventListener('touchstart', startFullTouchDrag, { passive: true });
      zone.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
    });
  })();

  /* Unified Visualizer, Cover Ambient Particles & Wavy Animation Loop */
  (function startVisualLoop() {
    var orbScaleEl = document.getElementById('bassOrbScale');
    var orbGlowEl = document.querySelector('.orb-glow');
    var miniOrbEl = document.getElementById('miniOrbEl');
    var vinylDiscEl = document.getElementById('vinylDisc');
    var miniVinylEl = document.getElementById('miniVinylEl');
    var coverCanvas = document.getElementById('coverAmbientCanvas');
    var coverCtx = coverCanvas ? coverCanvas.getContext('2d') : null;
    var coverParticles = [];
    for (var cpIdx = 0; cpIdx < 14; cpIdx++) {
      coverParticles.push({
        x: ((cpIdx * 37 + 13) % 100) / 100,
        y: ((cpIdx * 61 + 29) % 100) / 100,
        vx: (((cpIdx % 7) - 3) * 0.012),
        vy: -0.018 - ((cpIdx % 5) * 0.008),
        r: 2.0 + (cpIdx % 4) * 1.15,
        cIdx: cpIdx % 3,
        phase: cpIdx * 0.85,
        alpha: 0.25 + (cpIdx % 4) * 0.14
      });
    }
    var coverCanvasW = 0;
    var coverCanvasH = 0;
    var cachedCoverCssW = 320;
    var cachedCoverCssH = 260;
    var particleSprites = [];
    var particleSpriteSig = '';
    var particleAccumulator = 0;
    var waveAccumulator = 0;

    function syncCoverDimensionsFromRect(w, h) {
      if (w >= 120 && h >= 120) {
        cachedCoverCssW = Math.round(w);
        cachedCoverCssH = Math.round(h);
      }
    }
    measureCoverCanvas = function () {
      if (!coverCanvas) return;
      try {
        var r = coverCanvas.getBoundingClientRect();
        syncCoverDimensionsFromRect(r.width, r.height);
      } catch (e) {}
    };
    if (coverCanvas && typeof ResizeObserver !== 'undefined') {
      try {
        var coverRo = new ResizeObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var cr = entries[i].contentRect;
            if (cr) syncCoverDimensionsFromRect(cr.width, cr.height);
          }
        });
        coverRo.observe(coverCanvas);
      } catch (e) {}
    } else if (coverCanvas) {
      window.addEventListener('resize', measureCoverCanvas, { passive: true });
    }

    function getCoverParticleSprites(cols) {
      var sig = cols.map(function (c) { return c.join(','); }).join('|');
      if (sig === particleSpriteSig && particleSprites.length === cols.length) {
        return particleSprites;
      }
      particleSpriteSig = sig;
      particleSprites = cols.map(function (rgb) {
        var c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        var sctx = c.getContext('2d');
        if (sctx) {
          var grad = sctx.createRadialGradient(12, 12, 0, 12, 12, 12);
          grad.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',1)');
          grad.addColorStop(0.5, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.32)');
          grad.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
          sctx.fillStyle = grad;
          sctx.fillRect(0, 0, 24, 24);
        }
        return c;
      });
      return particleSprites;
    }

    function renderCoverParticles(dtSec, pulseVal, playingNow) {
      if (!coverCanvas || !coverCtx) return;
      var cssW = cachedCoverCssW;
      var cssH = cachedCoverCssH;
      var bufW = Math.max(80, Math.round(cssW * 0.5));
      var bufH = Math.max(80, Math.round(cssH * 0.5));
      if (bufW !== coverCanvasW || bufH !== coverCanvasH) {
        coverCanvasW = bufW;
        coverCanvasH = bufH;
        coverCanvas.width = bufW;
        coverCanvas.height = bufH;
      }
      coverCtx.setTransform(1, 0, 0, 1, 0, 0);
      coverCtx.clearRect(0, 0, bufW, bufH);
      coverCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      var speedBoost = playingNow ? (1 + pulseVal * 1.85) : 0.35;
      var cols = coverParticleColors && coverParticleColors.length >= 3
        ? coverParticleColors
        : getThemeParticleFallback(state && state.theme);
      var sprites = getCoverParticleSprites(cols);
      for (var i = 0; i < coverParticles.length; i++) {
        var pt = coverParticles[i];
        pt.phase += dtSec * (playingNow ? (1.8 + pulseVal * 2.2) : 0.7);
        pt.x += (pt.vx + Math.sin(pt.phase) * 0.009) * dtSec * speedBoost;
        pt.y += pt.vy * dtSec * speedBoost;
        if (pt.y < -0.06) { pt.y = 1.06; pt.x = ((i * 53 + Math.floor(tClock * 11)) % 100) / 100; }
        if (pt.x < -0.06) pt.x = 1.05;
        if (pt.x > 1.06) pt.x = -0.05;
        var edgeFadeY = 1;
        if (pt.y < 0.22) {
          edgeFadeY = Math.max(0, pt.y / 0.22);
        } else if (pt.y > 0.82) {
          edgeFadeY = Math.max(0, (1 - pt.y) / 0.18);
        }
        var edgeFadeX = 1;
        if (pt.x < 0.1) {
          edgeFadeX = Math.max(0, pt.x / 0.1);
        } else if (pt.x > 0.9) {
          edgeFadeX = Math.max(0, (1 - pt.x) / 0.1);
        }
        var op = Math.min(0.85, pt.alpha * (0.7 + 0.3 * Math.sin(pt.phase)) * (playingNow ? (0.85 + pulseVal * 0.45) : 0.45)) * edgeFadeY * edgeFadeX;
        if (op <= 0.01) continue;
        var px = pt.x * cssW;
        var py = pt.y * cssH;
        var sprite = sprites[pt.cIdx % sprites.length];
        var drawRadius = pt.r * (1 + (playingNow ? pulseVal * 0.65 : 0)) * 3.4;
        coverCtx.globalAlpha = op;
        coverCtx.drawImage(sprite, px - drawRadius, py - drawRadius, drawRadius * 2, drawRadius * 2);
      }
      coverCtx.globalAlpha = 1;
    }

    var orbBeatRules = typeof __createOrbBeatRules === 'function' ? __createOrbBeatRules() : null;
    var orbBeatState = orbBeatRules ? orbBeatRules.createState() : null;
    var tClock = 0;
    var orbPulse = 0;
    var vinylAngle = 0;
    var vinylSpeed = 0;
    var lastTick = performance.now();
    var lyricsViewEl = document.getElementById('lyricsView');
    var visualRafId = 0;
    function tick(now) {
      visualRafId = 0;
      var ts = now || performance.now();
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTick) / 1000));
      lastTick = ts;
      tClock += dt * 1.8;

      var activeBins = null;
      if (analyser && dataArray && state.isPlaying && !audio.paused) {
        analyser.getByteFrequencyData(dataArray);
        activeBins = dataArray;
      }
      var beatRes = orbBeatRules
        ? orbBeatRules.step(orbBeatState, {
            dtSec: dt,
            isPlaying: Boolean(state.isPlaying && !audio.paused),
            bins: activeBins,
            songTimeSec: Number.isFinite(audio.currentTime) ? audio.currentTime : -1
          })
        : { pulse: 0, hasRealAudio: false, glowOpacity: 0.56, glowScale: 1.0 };
      orbPulse = beatRes.pulse;

      var isPlayerTransitioning = fullPlayerEl && (
        fullPlayerEl.classList.contains('dragging') ||
        fullPlayerEl.classList.contains('spring-anim') ||
        fullPlayerEl.classList.contains('fp-sliding') ||
        fullPlayerEl.classList.contains('is-closing')
      );

      var idleBreath = (state.isPlaying && !audio.paused) ? 0 : Math.sin(tClock * 0.7) * 0.018 * (1 - Math.min(1, orbPulse * 2.5));
      var scale = 1.0 + orbPulse * 0.34 + idleBreath;
      if (state.playerOpen && state.playerMode === 'orb' && !isPlayerTransitioning) {
        if (orbScaleEl) orbScaleEl.style.transform = 'scale(' + scale.toFixed(3) + ')';
        if (orbGlowEl) {
          orbGlowEl.style.opacity = beatRes.glowOpacity.toFixed(2);
          orbGlowEl.style.transform = 'scale(' + beatRes.glowScale.toFixed(3) + ')';
        }
      }
      if (state.currentSong && !state.playerOpen && state.playerMode === 'orb' && miniOrbEl && (state.isPlaying || orbPulse > 0)) {
        miniOrbEl.style.transform = 'scale(' + (1.0 + (scale - 1.0) * 0.72).toFixed(3) + ')';
      }

      // Stable, frame-rate-independent turntable motion. Keep the full and
      // mini vinyl at the exact same angle when opening/closing the player,
      // including while paused (the old code only synced while speed > 0).
      var vinylActive = state.playerMode === 'vinyl';
      var targetSpeed = state.isPlaying && vinylActive ? 18.0 : 0;
      var speedBlend = 1 - Math.exp(-dt * (state.isPlaying ? 1.7 : 1.25));
      vinylSpeed += (targetSpeed - vinylSpeed) * speedBlend;
      if (!state.isPlaying && vinylSpeed < 0.08) vinylSpeed = 0;
      if (vinylActive) {
        if (vinylSpeed > 0) vinylAngle = (vinylAngle + vinylSpeed * dt) % 360;
        var rotStr = 'rotate(' + vinylAngle.toFixed(2) + 'deg)';
        if (state.currentSong) {
          if (vinylDiscEl && vinylDiscEl.style.transform !== rotStr) vinylDiscEl.style.transform = rotStr;
          if (miniVinylEl && miniVinylEl.style.transform !== rotStr) miniVinylEl.style.transform = rotStr;
        }
      }

      if (state.playerOpen && state.playerMode === 'cover' && !isPlayerTransitioning) {
        particleAccumulator += dt;
        if (particleAccumulator >= 0.066) {
          var steppedDt = particleAccumulator;
          particleAccumulator = 0;
          renderCoverParticles(steppedDt, orbPulse, state.isPlaying);
        }
      } else {
        particleAccumulator = 0;
      }

      if (state.isPlaying) {
        wavePhase += 0.042;
        waveAmpScale += (1.0 - waveAmpScale) * 0.11;
      } else {
        waveAmpScale += (0 - waveAmpScale) * 0.11;
        if (waveAmpScale < 0.004) waveAmpScale = 0;
      }
      var lyricsOpen = Boolean(lyricsViewEl && lyricsViewEl.classList.contains('open'));
      if (lyricsOpen && state.isPlaying && !audio.paused) {
        syncLyricsTime((audio.currentTime || 0) + 0.12);
      }
      waveAccumulator += dt;
      if (waveAccumulator >= 0.032) {
        waveAccumulator = 0;
        var seekerAmpScale = isUserSeeking ? 0 : waveAmpScale;
        if (state.playerOpen && !isPlayerTransitioning) {
          renderPlayerWave(currentProgressPercent, wavePhase, seekerAmpScale);
        }
        if (lyricsOpen) {
          renderLyricsWave(currentProgressPercent, wavePhase, seekerAmpScale);
        }
      }
      if (state.currentSong && !state.playerOpen) {
        renderMiniWave(currentProgressPercent);
      }

      var keepRunning = state.isPlaying ||
        (state.playerOpen && !isPlayerTransitioning && state.playerMode === 'cover') ||
        (state.playerOpen && !isPlayerTransitioning && state.playerMode === 'orb') ||
        lyricsOpen ||
        vinylSpeed > 0 ||
        orbPulse > 0 ||
        waveAmpScale > 0 ||
        Boolean(isPlayerTransitioning);
      if (keepRunning && document.visibilityState !== 'hidden') {
        visualRafId = requestAnimationFrame(tick);
      }
    }
    wakeVisualLoop = function () {
      if (visualRafId || document.visibilityState === 'hidden') return;
      lastTick = performance.now();
      visualRafId = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') wakeVisualLoop();
    });
    wakeVisualLoop();
  })();

  /* Lyrics Engine + Click-to-Seek Single-Jump Fix (Req #9 & #10) */
  var lyricsContentEl = document.getElementById('lyricsContent');
  var lyricsLineButtons = [];
  var lyricsDomActiveIndex = -1;
  function updateLyricsLineHighlight(nextIndex) {
    var prevIndex = lyricsDomActiveIndex;
    var indices = new Set();
    for (var d = -3; d <= 3; d++) {
      if (prevIndex + d >= 0 && prevIndex + d < lyricsLineButtons.length) indices.add(prevIndex + d);
      if (nextIndex + d >= 0 && nextIndex + d < lyricsLineButtons.length) indices.add(nextIndex + d);
    }
    if (nextIndex < 0) {
      for (var k = 0; k < Math.min(4, lyricsLineButtons.length); k++) indices.add(k);
    }
    indices.forEach(function (idx) {
      var lineEl = lyricsLineButtons[idx];
      if (!lineEl || !lineEl.isConnected) return;
      var dist = nextIndex < 0 ? (idx + 1) : Math.abs(idx - nextIndex);
      var isActive = nextIndex >= 0 && dist === 0;
      var isNear = dist === 1;
      var isMid = dist === 2;
      var isFar = dist >= 3;
      if (lineEl.classList.contains('active') !== isActive) lineEl.classList.toggle('active', isActive);
      if (lineEl.classList.contains('near') !== isNear) lineEl.classList.toggle('near', isNear);
      if (lineEl.classList.contains('mid') !== isMid) lineEl.classList.toggle('mid', isMid);
      if (lineEl.classList.contains('far') !== isFar) lineEl.classList.toggle('far', isFar);
    });
    lyricsDomActiveIndex = nextIndex;
  }
  var isProgrammaticLyricScroll = false;
  var programmaticScrollUntil = 0;
  var lyricScrollAnimId = 0;
  var lyricSpringPos = 0;
  var lyricSpringVel = 0;
  var lyricSpringTarget = 0;
  var lyricSpringLastTs = 0;
  function setLyricsScrollTopProgrammatic(topVal) {
    if (!lyricsContentEl) return;
    isProgrammaticLyricScroll = true;
    programmaticScrollUntil = performance.now() + 140;
    lyricsContentEl.scrollTop = topVal;
    lyricSpringPos = topVal;
    lyricSpringVel = 0;
    requestAnimationFrame(function () { isProgrammaticLyricScroll = false; });
  }
  function cancelLyricScrollAnim() {
    if (lyricScrollAnimId) {
      cancelAnimationFrame(lyricScrollAnimId);
      lyricScrollAnimId = 0;
    }
    lyricSpringVel = 0;
    lyricSpringLastTs = 0;
    isProgrammaticLyricScroll = false;
  }
  var lyricsManualScrollTimer = 0;
  var lyricsStageEl = document.getElementById('lyricsStage');
  function clearManualLyricsScrolling() {
    if (lyricsManualScrollTimer) {
      clearTimeout(lyricsManualScrollTimer);
      lyricsManualScrollTimer = 0;
    }
    if (lyricsContentEl) lyricsContentEl.classList.remove('is-manual-scrolling');
    if (lyricsStageEl) lyricsStageEl.classList.remove('is-manual-scrolling');
  }
  function triggerManualLyricsScrolling() {
    cancelLyricScrollAnim();
    programmaticScrollUntil = 0;
    state.lyricsUserScrollUntil = performance.now() + 2600;
    if (lyricsContentEl) lyricsContentEl.classList.add('is-manual-scrolling');
    if (lyricsStageEl) lyricsStageEl.classList.add('is-manual-scrolling');
    if (lyricsManualScrollTimer) clearTimeout(lyricsManualScrollTimer);
    lyricsManualScrollTimer = setTimeout(function () {
      lyricsManualScrollTimer = 0;
      if (lyricsContentEl) lyricsContentEl.classList.remove('is-manual-scrolling');
      if (lyricsStageEl) lyricsStageEl.classList.remove('is-manual-scrolling');
      var lyrView = document.getElementById('lyricsView');
      if (lyrView && lyrView.classList.contains('open') && state.lastLyricsState === 'synced' && performance.now() >= state.lyricsUserScrollUntil - 50) {
        var activeBtn = lyricsContentEl ? lyricsContentEl.querySelector('button.lyrics-line.active') : null;
        if (activeBtn) scrollLyricToCenter(activeBtn, false);
      }
    }, 2600);
  }
  ['wheel', 'touchstart', 'pointerdown'].forEach(function (evtName) {
    lyricsContentEl.addEventListener(evtName, triggerManualLyricsScrolling, { passive: true });
  });
  lyricsContentEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home' || e.key === 'End' || e.key === ' ') {
      triggerManualLyricsScrolling();
    }
  });
  if (typeof ResizeObserver !== 'undefined') {
    try {
      new ResizeObserver(function () {
        var lyrView = document.getElementById('lyricsView');
        if (!lyrView || !lyrView.classList.contains('open')) return;
        syncLyricsAnchorPadding();
        var activeBtn = lyricsContentEl.querySelector('button.lyrics-line.active');
        if (activeBtn && state.lastLyricsState === 'synced' && performance.now() > state.lyricsUserScrollUntil) {
          scrollLyricToCenter(activeBtn, true);
        }
      }).observe(lyricsContentEl);
    } catch (e) {}
  }

  function buildLyricsLinesSignature(lines) {
    if (!Array.isArray(lines) || lines.length === 0) return '';
    return lines.map(function (it) { return String(it && it.text !== undefined ? it.text : it).trim(); }).join('\n');
  }

  var lyricsLoadSeq = 0;
  var lyricsAbortCtrl = null;
  var lyricsFetchDelayTimer = 0;
  var lyricsLoadTimeoutTimer = 0;

  async function loadLyricsForSong(song, forceWithDuration) {
    if (!song) return;
    if (lyricsFetchDelayTimer) {
      clearTimeout(lyricsFetchDelayTimer);
      lyricsFetchDelayTimer = 0;
    }
    var dur = (Number.isFinite(audio.duration) && audio.duration > 0) ? Math.round(audio.duration) : 0;
    if (!forceWithDuration && state.lyricsLoadedForSongId === song.id) return;
    if (forceWithDuration && state.lyricsLoadedForSongId === song.id && state.lyricsLoadedDuration > 0 && (dur === 0 || Math.abs(dur - state.lyricsLoadedDuration) < 2)) return;
    var isSameReload = forceWithDuration && state.lyricsLoadedForSongId === song.id;
    state.lyricsLoadedForSongId = song.id;
    state.lyricsLoadedDuration = dur;
    var myLyricsSeq = ++lyricsLoadSeq;
    if (lyricsLoadTimeoutTimer) clearTimeout(lyricsLoadTimeoutTimer);
    lyricsLoadTimeoutTimer = setTimeout(function () {
      if (myLyricsSeq !== lyricsLoadSeq || state.lastLyricsState !== 'loading') return;
      state.lastLyricsState = 'notFound';
      state.lyrics = [];
      state.lyricsRawPlain = '';
      lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
      lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
      if (lyricsAbortCtrl) {
        try { lyricsAbortCtrl.abort(); } catch (e) {}
      }
      lyricsLoadTimeoutTimer = 0;
    }, 15000);
    if (lyricsAbortCtrl) {
      try { lyricsAbortCtrl.abort(); } catch (err) {}
      lyricsAbortCtrl = null;
    }
    if (!isSameReload) {
      state.lyrics = [];
      state.lyricsRawPlain = '';
      state.lyricsTranslations = [];
      state.lyricsTranslatedKey = '';
      state.lyricsTranslating = false;
      state.lyricsActiveIndex = -1;
      state.lastLyricsState = 'loading';
      lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
      lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('loadingLyrics') + '</div>';
      isProgrammaticLyricScroll = true;
      programmaticScrollUntil = performance.now() + 140;
      lyricsContentEl.scrollTop = 0;
      requestAnimationFrame(function () { isProgrammaticLyricScroll = false; });
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    lyricsAbortCtrl = ctrl;
    try {
      var durBucket = dur > 0 ? Math.round(dur / 5) * 5 : 0;
      var lCacheKey = 'lyrics_v5:' + String(song.id != null ? song.id : '') + ':' +
        String(song.artist || '').toLowerCase().trim() + ':' +
        String(song.title || '').toLowerCase().trim() + ':' + String(durBucket);
      // Negative results are cached briefly as well, so tracks with no lyrics
      // do not show a fresh loading state every time the lyrics panel is opened.
      var data = await smartCacheReadJson(lCacheKey, 12 * 60 * 60 * 1000);
      if (data && !data.synced && !data.notFound) {
        data = await smartCacheReadJson(lCacheKey, durBucket > 0 ? 15 * 60 * 1000 : 5 * 60 * 1000);
      }
      if (myLyricsSeq !== lyricsLoadSeq) return;
      if (!data) {
        var lUrl = '/api/app/lyrics?songId=' + encodeURIComponent(song.id != null ? String(song.id) : '') +
          '&artist=' + encodeURIComponent(song.artist || '') +
          '&title=' + encodeURIComponent(song.title || '') +
          '&album=' + encodeURIComponent(song.album || '');
        if (dur > 0) lUrl += '&duration=' + encodeURIComponent(String(dur));
        var lFetchOpts = { headers: buildAuthHeaders() };
        if (ctrl) lFetchOpts.signal = ctrl.signal;
        var res = await fetch(lUrl, lFetchOpts);
        if (myLyricsSeq !== lyricsLoadSeq) return;
        data = await res.json();
        if (handleApiMembershipDenied(res, data)) return;
        if (myLyricsSeq !== lyricsLoadSeq) return;
        if (data && (data.notFound || ((data.lyrics || data.plain) && (data.synced || durBucket > 0)))) {
          smartCacheWriteJson(lCacheKey, data);
        }
      }
      if (!state.currentSong || String(state.currentSong.id) !== String(song.id)) return;
      if (data && data.lyrics && data.synced) {
        var newParsed = parseLRC(data.lyrics);
        var prevSig = state.lastLyricsState === 'synced' ? buildLyricsLinesSignature(state.lyrics) : '';
        var nextSig = buildLyricsLinesSignature(newParsed);
        var isLyrOpenNow = Boolean(document.getElementById('lyricsView').classList.contains('open'));
        if (isSameReload && prevSig && prevSig === nextSig) {
          state.lyrics = newParsed;
          syncLyricsTime((audio.currentTime || 0) + 0.12, isLyrOpenNow && performance.now() > state.lyricsUserScrollUntil, isLyrOpenNow);
          return;
        }
        state.lastLyricsState = 'synced';
        state.lyrics = newParsed;
        state.lyricsActiveIndex = -1;
        renderLyrics(state.lyrics);
        syncLyricsTime((audio.currentTime || 0) + 0.12, isLyrOpenNow, isLyrOpenNow);
        if (state.lyricsTranslateEnabled) requestLyricsTranslation(song);
      } else if (data && (data.lyrics || data.plain)) {
        if (!isSameReload || (state.lyrics.length === 0 && !state.lyricsRawPlain)) {
          state.lastLyricsState = 'plain';
          state.lyricsRawPlain = data.lyrics || data.plain;
          renderPlainLyrics(state.lyricsRawPlain);
          if (state.lyricsTranslateEnabled) requestLyricsTranslation(song);
        }
      } else if (!isSameReload) {
        state.lastLyricsState = 'notFound';
        lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
        lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
      }
    } catch (e) {
      if ((e && e.name === 'AbortError') || myLyricsSeq !== lyricsLoadSeq) return;
      if (!isSameReload) {
        state.lastLyricsState = 'error';
        lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
        lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('lyricsError') + '</div>';
      }
    } finally {
      if (myLyricsSeq === lyricsLoadSeq && lyricsLoadTimeoutTimer) {
        clearTimeout(lyricsLoadTimeoutTimer);
        lyricsLoadTimeoutTimer = 0;
      }
      if (lyricsAbortCtrl === ctrl) lyricsAbortCtrl = null;
    }
  }

  function parseLRC(lrcText) {
    var lines = String(lrcText || '').split(/\r?\n/);
    var list = [];
    var offsetSec = 0;
    var offsetRegex = /\[offset:\s*([+-]?\d+)\s*\]/i;
    lines.forEach(function (l) {
      var om = l.match(offsetRegex);
      if (om) offsetSec = parseInt(om[1], 10) / 1000;
    });
    var timeRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    var metaTagRegex = /^\[[a-zA-Z]+:[^\]]*\]$/;
    lines.forEach(function (l) {
      if (metaTagRegex.test(l.trim())) return;
      var text = l.replace(timeRegex, '').trim();
      if (!text) return;
      timeRegex.lastIndex = 0;
      var match;
      while ((match = timeRegex.exec(l)) !== null) {
        var min = parseInt(match[1], 10);
        var sec = parseInt(match[2], 10);
        var ms = match[3] ? parseInt((match[3] + '000').slice(0, 3), 10) : 0;
        var tVal = Math.max(0, min * 60 + sec + ms / 1000 - offsetSec);
        list.push({ time: tVal, text: text });
      }
    });
    return list.sort(function (a, b) { return a.time - b.time; });
  }

  var _lyricsAnchorOffsetPx = 0;
  function getLyricsAnchorOffset() {
    var lyrView = document.getElementById('lyricsView');
    var topBar = lyrView ? lyrView.querySelector('.lyrics-top-bar') : null;
    var bottomBar = lyrView ? lyrView.querySelector('.lyrics-bottom-bar') : null;
    var contentH = (lyricsContentEl && lyricsContentEl.clientHeight > 0) ? lyricsContentEl.clientHeight : 0;
    if (!contentH) {
      var viewH = (lyrView && lyrView.clientHeight > 0) ? lyrView.clientHeight : (window.innerHeight || 760);
      var topH = (topBar && topBar.offsetHeight > 0) ? topBar.offsetHeight : 68;
      var botH = (bottomBar && bottomBar.offsetHeight > 0) ? bottomBar.offsetHeight : 138;
      contentH = Math.max(240, viewH - topH - botH);
    }
    _lyricsAnchorOffsetPx = Math.round(Math.max(120, Math.min(360, contentH * 0.44)));
    return _lyricsAnchorOffsetPx;
  }

  function syncLyricsAnchorPadding() {
    if (!lyricsContentEl) return;
    programmaticScrollUntil = Math.max(programmaticScrollUntil, performance.now() + 180);
    var hasLines = Boolean(lyricsContentEl.querySelector('button.lyrics-line'));
    lyricsContentEl.classList.toggle('has-lines', hasLines);
    var isPlain = lyricsContentEl.classList.contains('lyrics-plain-mode');
    var lyrView = document.getElementById('lyricsView');
    var viewH = (lyrView && lyrView.clientHeight > 0) ? lyrView.clientHeight : (window.innerHeight || 760);
    var contentH = (lyricsContentEl.clientHeight > 0) ? lyricsContentEl.clientHeight : viewH;
    var anchor = getLyricsAnchorOffset();
    var padTop = isPlain ? 20 : Math.max(80, anchor);
    var padBot = isPlain ? 48 : Math.max(280, Math.round(contentH - anchor + 140));
    lyricsContentEl.style.setProperty('--lyr-pad-top', padTop + 'px');
    lyricsContentEl.style.setProperty('--lyr-pad-bot', padBot + 'px');
  }

  function scrollLyricToCenter(el, instant) {
    if (!el || !lyricsContentEl) return;
    var anchorOffset = _lyricsAnchorOffsetPx || getLyricsAnchorOffset();
    var elTop = (el.offsetParent === lyricsContentEl)
      ? el.offsetTop
      : (lyricsContentEl.scrollTop + (el.getBoundingClientRect().top - lyricsContentEl.getBoundingClientRect().top));
    var rowHeight = el.offsetHeight > 0 ? el.offsetHeight : 58;
    var maxScroll = Math.max(0, lyricsContentEl.scrollHeight - lyricsContentEl.clientHeight);
    var rawTarget = Math.max(0, elTop + (rowHeight * 0.5) - anchorOffset);
    var targetTop = Math.min(maxScroll, rawTarget);
    var prefersReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || prefersReduced || Math.abs(targetTop - lyricsContentEl.scrollTop) < 1.5) {
      cancelLyricScrollAnim();
      setLyricsScrollTopProgrammatic(targetTop);
      return;
    }
    lyricSpringTarget = targetTop;
    if (!lyricScrollAnimId) {
      lyricSpringPos = lyricsContentEl.scrollTop;
      lyricSpringLastTs = performance.now();
      var omega = 9.2;
      function stepScroll(now) {
        if (!lyricsContentEl) {
          lyricScrollAnimId = 0;
          return;
        }
        var dt = Math.min(0.05, Math.max(0.001, (now - lyricSpringLastTs) / 1000));
        lyricSpringLastTs = now;
        var x0 = lyricSpringPos - lyricSpringTarget;
        var v0 = lyricSpringVel;
        var exp = Math.exp(-omega * dt);
        var c1 = x0;
        var c2 = v0 + omega * x0;
        lyricSpringPos = lyricSpringTarget + (c1 + c2 * dt) * exp;
        lyricSpringVel = (c2 - omega * (c1 + c2 * dt)) * exp;
        isProgrammaticLyricScroll = true;
        programmaticScrollUntil = now + 80;
        lyricsContentEl.scrollTop = lyricSpringPos;
        if (Math.abs(lyricSpringPos - lyricSpringTarget) < 0.5 && Math.abs(lyricSpringVel) < 2.0) {
          lyricsContentEl.scrollTop = lyricSpringTarget;
          lyricSpringPos = lyricSpringTarget;
          lyricSpringVel = 0;
          lyricScrollAnimId = 0;
          requestAnimationFrame(function () { isProgrammaticLyricScroll = false; });
          return;
        }
        lyricScrollAnimId = requestAnimationFrame(stepScroll);
      }
      lyricScrollAnimId = requestAnimationFrame(stepScroll);
    }
  }

  var lyricsTranslateCache = new Map();
  var lyricsTransSeq = 0;
  function getActiveLyricsTextLines() {
    if (state.lastLyricsState === 'synced' && state.lyrics && state.lyrics.length > 0) {
      return state.lyrics.map(function (it) { return it.text; });
    }
    if (state.lastLyricsState === 'plain' && state.lyricsRawPlain) {
      return String(state.lyricsRawPlain || '').split('\n').map(function (ln) { return ln.trim(); }).filter(function (ln) { return ln.length > 0; });
    }
    return [];
  }
  function computeLinesSignatureHash(lines) {
    var h = 5381;
    for (var i = 0; i < lines.length; i++) {
      var s = String(lines[i] || '');
      for (var j = 0; j < s.length; j++) {
        h = ((h << 5) + h + s.charCodeAt(j)) | 0;
      }
    }
    return String(lines.length) + ':' + String(h >>> 0);
  }
  function buildTranslateCacheKey(targetSong, rawLines, manualFlag) {
    return 'v13|' + String(targetSong && targetSong.id ? targetSong.id : '') +
      '|' + String(state.lyricsSkipLang || 'none') +
      '|' + String(state.lyricsTargetLang || 'fa') +
      '|' + (manualFlag ? '1' : '0') +
      '|' + computeLinesSignatureHash(rawLines);
  }
  function hasNonEmptyTranslations(arr) {
    return Array.isArray(arr) && arr.some(function (item) { return String(item || '').trim().length > 0; });
  }
  function isCompleteTranslations(rawLines, arr) {
    if (!Array.isArray(rawLines) || !Array.isArray(arr) || arr.length < rawLines.length) return false;
    for (var i = 0; i < rawLines.length; i++) {
      if (String(rawLines[i] || '').trim() && !String(arr[i] || '').trim()) return false;
    }
    return true;
  }
  function applyLyricsTranslationsToDOM(translations, badgeText, isLoading) {
    if (!lyricsContentEl) return;
    programmaticScrollUntil = Math.max(programmaticScrollUntil, performance.now() + 240);
    var oldBadge = lyricsContentEl.querySelector('.lyrics-translate-badge');
    if (oldBadge) oldBadge.remove();
    var trList = Array.isArray(translations) ? translations : [];
    var hasAny = hasNonEmptyTranslations(trList);
    if (badgeText && (isLoading || hasAny)) {
      var badge = document.createElement('div');
      badge.className = 'lyrics-translate-badge';
      badge.textContent = badgeText;
      lyricsContentEl.insertBefore(badge, lyricsContentEl.firstChild);
    }
    var domChanged = Boolean(oldBadge) || Boolean(badgeText && (isLoading || hasAny));
    lyricsContentEl.querySelectorAll('button.lyrics-line').forEach(function (btnEl, idx) {
      var trText = trList[idx] ? String(trList[idx]).trim() : '';
      var subEl = btnEl.querySelector('.lyrics-line-sub');
      if (trText) {
        if (!subEl) {
          subEl = document.createElement('span');
          subEl.className = 'lyrics-line-sub sub-enter';
          btnEl.appendChild(subEl);
          domChanged = true;
        } else if (subEl.textContent !== trText) {
          subEl.classList.remove('sub-enter');
          requestAnimationFrame(function () {
            if (subEl.parentNode) subEl.classList.add('sub-enter');
          });
          domChanged = true;
        }
        subEl.textContent = trText;
        var subIsRtl = getTextDirection(trText) === 'rtl';
        subEl.classList.toggle('rtl', subIsRtl);
        subEl.classList.toggle('ltr', !subIsRtl);
        subEl.dir = subIsRtl ? 'rtl' : 'ltr';
        subEl.style.direction = subIsRtl ? 'rtl' : 'ltr';
        subEl.style.textAlign = 'center';
      } else if (subEl) {
        subEl.remove();
        domChanged = true;
      }
    });
    if (domChanged && document.getElementById('lyricsView').classList.contains('open')) {
      syncLyricsAnchorPadding();
      var activeBtn = lyricsContentEl.querySelector('button.lyrics-line.active');
      if (activeBtn && performance.now() > state.lyricsUserScrollUntil) {
        scrollLyricToCenter(activeBtn, true);
        requestAnimationFrame(function () {
          if (activeBtn.isConnected && performance.now() > state.lyricsUserScrollUntil) {
            scrollLyricToCenter(activeBtn, true);
          }
        });
      }
    }
  }
  async function requestLyricsTranslation(song, opts) {
    var targetSong = song || state.currentSong;
    var manualFlag = Boolean(opts && opts.manual);
    var mySeq = ++lyricsTransSeq;
    if (!targetSong || !state.lyricsTranslateEnabled) {
      state.lyricsTranslations = [];
      state.lyricsTranslatedKey = '';
      applyLyricsTranslationsToDOM([], '', false);
      return;
    }
    var rawLines = getActiveLyricsTextLines();
    if (rawLines.length === 0) return;
    var cacheKey = buildTranslateCacheKey(targetSong, rawLines, manualFlag);
    var persistCacheKey = 'lyr_tr_v13:' + String(state.lyricsTargetLang || 'fa') + ':' + String(state.lyricsSkipLang || 'none') + ':' + computeLinesSignatureHash(rawLines);
    var langMap = { fa: 'langFa', en: 'langEn', ru: 'langRu', ar: 'langAr' };
    var langLabel = t(langMap[state.lyricsTargetLang] || 'langFa');

    var seedPartial = null;
    if (lyricsTranslateCache.has(cacheKey)) {
      var cached = lyricsTranslateCache.get(cacheKey);
      if (isCompleteTranslations(rawLines, cached)) {
        state.lyricsTranslations = cached;
        state.lyricsTranslatedKey = cacheKey;
        applyLyricsTranslationsToDOM(state.lyricsTranslations, t('lyricsTranslatedBadge', { lang: langLabel }), false);
        return;
      }
      if (hasNonEmptyTranslations(cached)) seedPartial = cached.slice();
      lyricsTranslateCache.delete(cacheKey);
    }
    var persistedTr = await smartCacheReadJson(persistCacheKey, 0);
    if (mySeq !== lyricsTransSeq) return;
    if (persistedTr && Array.isArray(persistedTr.translations)) {
      if (isCompleteTranslations(rawLines, persistedTr.translations)) {
        lyricsTranslateCache.set(cacheKey, persistedTr.translations);
        state.lyricsTranslations = persistedTr.translations;
        state.lyricsTranslatedKey = cacheKey;
        applyLyricsTranslationsToDOM(persistedTr.translations, t('lyricsTranslatedBadge', { lang: langLabel }), false);
        return;
      }
      if (!seedPartial && hasNonEmptyTranslations(persistedTr.translations)) {
        seedPartial = persistedTr.translations.slice();
      }
    }

    state.lyricsTranslating = true;
    if (seedPartial) {
      state.lyricsTranslations = seedPartial;
      applyLyricsTranslationsToDOM(seedPartial, t('lyricsTranslating'), true);
    } else {
      applyLyricsTranslationsToDOM([], t('lyricsTranslating'), true);
    }

    try {
      var res = null;
      var data = null;
      var merged = new Array(rawLines.length).fill('');
      if (seedPartial) {
        for (var spIdx = 0; spIdx < rawLines.length; spIdx++) {
          merged[spIdx] = seedPartial[spIdx] ? String(seedPartial[spIdx]).trim() : '';
        }
      }
      var sendTranslateRequest = async function (linesArr, isChunkFlag, skipLangVal) {
        var r = await fetch('/api/app/lyrics/translate', {
          method: 'POST',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            songId: targetSong.id != null ? String(targetSong.id) : '',
            artist: targetSong.artist || '',
            title: targetSong.title || '',
            lines: linesArr,
            skipLang: skipLangVal,
            targetLang: state.lyricsTargetLang || 'fa',
            manual: manualFlag || Boolean(isChunkFlag),
            isChunk: Boolean(isChunkFlag)
          })
        });
        var d = await r.json().catch(function () { return null; });
        return { res: r, data: d };
      };

      try {
        var initialOutcome = await sendTranslateRequest(rawLines, false, state.lyricsSkipLang || 'none');
        res = initialOutcome.res;
        data = initialOutcome.data;
      } catch (initialErr) {
        res = null;
        data = null;
      }
      if (res && handleApiMembershipDenied(res, data)) return;
      if (mySeq !== lyricsTransSeq) return;
      if (!state.currentSong || String(state.currentSong.id) !== String(targetSong.id) || !state.lyricsTranslateEnabled) {
        applyLyricsTranslationsToDOM([], '', false);
        return;
      }

      if (res && res.ok && data && data.ok && data.skipped) {
        lyricsTranslateCache.delete(cacheKey);
        state.lyricsTranslations = [];
        state.lyricsTranslatedKey = '';
        applyLyricsTranslationsToDOM([], '', false);
        if (manualFlag && data.detectedLang === state.lyricsTargetLang) {
          showToast(t('lyricsAlreadyInTarget'), '🌐');
        }
        return;
      }

      if (res && res.ok && data && data.ok && !data.skipped && Array.isArray(data.translations)) {
        for (var mIdx = 0; mIdx < rawLines.length; mIdx++) {
          var fromApi = data.translations[mIdx] ? String(data.translations[mIdx]).trim() : '';
          if (fromApi) merged[mIdx] = fromApi;
        }
      }

      // If whole-song request returned partial (or timed out), progressively translate missing unique lines
      var missingByText = new Map();
      rawLines.forEach(function (ln, idx) {
        var clean = String(ln || '').trim();
        if (clean && !merged[idx]) {
          if (!missingByText.has(clean)) missingByText.set(clean, []);
          missingByText.get(clean).push(idx);
        }
      });
      if (missingByText.size > 0 && hasNonEmptyTranslations(merged)) {
        state.lyricsTranslations = merged;
        state.lyricsTranslatedKey = cacheKey;
        applyLyricsTranslationsToDOM(merged, t('lyricsTranslatedBadge', { lang: langLabel }), false);
        var missKeys = Array.from(missingByText.keys());
        var consecutiveChunkFails = 0;
        for (var ms = 0; ms < missKeys.length; ms += 16) {
          if (mySeq !== lyricsTransSeq) return;
          var missSlice = missKeys.slice(ms, ms + 16);
          try {
            var chunkOutcome = await sendTranslateRequest(missSlice, true, 'none');
            if (handleApiMembershipDenied(chunkOutcome.res, chunkOutcome.data)) return;
            if (mySeq !== lyricsTransSeq) return;
            if (!state.currentSong || String(state.currentSong.id) !== String(targetSong.id) || !state.lyricsTranslateEnabled) {
              applyLyricsTranslationsToDOM([], '', false);
              return;
            }
            if (chunkOutcome.res && chunkOutcome.res.ok && chunkOutcome.data && chunkOutcome.data.ok && Array.isArray(chunkOutcome.data.translations)) {
              var chunkAdded = 0;
              missSlice.forEach(function (origTxt, kIdx) {
                var tr2 = chunkOutcome.data.translations[kIdx] ? String(chunkOutcome.data.translations[kIdx]).trim() : '';
                if (tr2) {
                  chunkAdded++;
                  (missingByText.get(origTxt) || []).forEach(function (pos) {
                    merged[pos] = tr2;
                  });
                }
              });
              consecutiveChunkFails = chunkAdded > 0 ? 0 : consecutiveChunkFails + 1;
              state.lyricsTranslations = merged;
              state.lyricsTranslatedKey = cacheKey;
              applyLyricsTranslationsToDOM(merged, t('lyricsTranslatedBadge', { lang: langLabel }), false);
            } else {
              consecutiveChunkFails++;
            }
          } catch (err2) {
            consecutiveChunkFails++;
          }
          if (consecutiveChunkFails >= 2) break;
        }
      }

      // Client-side direct residential-IP fallback for ANY remaining missing lines (partial or full)
      var remainingMissing = new Map();
      rawLines.forEach(function (ln, idx) {
        var clean = String(ln || '').trim();
        if (clean && !merged[idx]) {
          if (!remainingMissing.has(clean)) remainingMissing.set(clean, []);
          remainingMissing.get(clean).push(idx);
        }
      });
      if (remainingMissing.size > 0) {
        var clientKeys = Array.from(remainingMissing.keys());
        var dstLang = state.lyricsTargetLang || 'fa';
        var expandClippedClient = function (s) {
          return String(s || '')
            .replace(/[’‘]/g, "'")
            .replace(/\b([A-Za-z])-\1([A-Za-z]{2,})/gi, '$1$2')
            .replace(/\bgonna\b/gi, 'going to')
            .replace(/\bwanna\b/gi, 'want to')
            .replace(/\bgotta\b/gi, 'got to')
            .replace(/\btryna\b/gi, 'trying to')
            .replace(/\bfinna\b/gi, 'going to')
            .replace(/\boutta\b/gi, 'out of')
            .replace(/\bkinda\b/gi, 'kind of')
            .replace(/\blemme\b/gi, 'let me')
            .replace(/\bgimme\b/gi, 'give me')
            .replace(/\bain'?t\b/gi, 'is not')
            .replace(/(^|\s)'?cause\b|\bcuz\b/gi, '$1because')
            .replace(/(^|\s)'bout\b/gi, '$1about')
            .replace(/(^|\s)'?til\b/gi, '$1until')
            .replace(/(^|\s)'em\b/gi, '$1them')
            .replace(/\by'?all\b/gi, 'you all')
            .replace(/\b(mak|tak|com|lov|liv|giv|hav|hid|rid|slid|shin|smok|mov|los)in'?\b/gi, '$1ing')
            .replace(/\b([A-Za-z]{2,})in'(?=\s|$|[,.;:!?…])/gi, '$1ing')
            .replace(/\b(noth|someth|everyth|anyth|fuck|runn|wait|walk|talk|look|think|feel|fall|call)in\b/gi, '$1ing');
        };
        var normalizeFaClient = function (txt) {
          if (dstLang !== 'fa') return String(txt || '').trim();
          return String(txt || '')
            .replace(/برای من/g, 'برام').replace(/برای تو/g, 'برات').replace(/برای او/g, 'براش')
            .replace(/به من/g, 'بهم').replace(/به تو/g, 'بهت').replace(/به او/g, 'بهش')
            .replace(/از من/g, 'ازم').replace(/از تو/g, 'ازت').replace(/از او/g, 'ازش')
            .replace(/با من/g, 'باهام').replace(/با تو/g, 'باهات').replace(/با او/g, 'باهاش')
            .replace(/نمی‌?دانم/g, 'نمی‌دونم').replace(/می‌?دانم/g, 'می‌دونم')
            .replace(/نمی‌?خواهم/g, 'نمی‌خوام').replace(/می‌?خواهم/g, 'می‌خوام')
            .replace(/نمی‌?توانم/g, 'نمی‌تونم').replace(/می‌?توانم/g, 'می‌تونم')
            .replace(/می‌?گویم/g, 'می‌گم').replace(/نمی‌?گویم/g, 'نمی‌گم')
            .replace(/می‌?شود/g, 'می‌شه').replace(/نمی‌?شود/g, 'نمی‌شه')
            .replace(/می‌?گوید/g, 'می‌گه').replace(/می‌?خواهد/g, 'می‌خواد')
            .replace(/می‌?کند/g, 'می‌کنه').replace(/نمی‌?کند/g, 'نمی‌کنه')
            .replace(/همه\s*چیز/g, 'همه‌چی').replace(/هیچ\s*چیز/g, 'هیچ‌چی')
            .replace(/آنها/g, 'اونا').replace(/اینها/g, 'اینا').replace(/دیگر/g, 'دیگه')
            .trim();
        };
        var applyClientBatchText = function (cgCombined, sliceKeys) {
          if (!cgCombined) return 0;
          var addedCount = 0;
          var mRe = /(?:【\s*(\d+)\s*】|\[\s*(\d+)\s*\])/g;
          var mHits = [];
          var mMatch;
          while ((mMatch = mRe.exec(cgCombined)) !== null) {
            var slotIdx = parseInt(mMatch[1] || mMatch[2], 10);
            if (Number.isInteger(slotIdx) && slotIdx >= 0 && slotIdx < sliceKeys.length) {
              mHits.push({ slot: slotIdx, bodyStart: mRe.lastIndex, markerStart: mMatch.index });
            }
          }
          if (mHits.length > 0) {
            for (var mh = 0; mh < mHits.length; mh++) {
              var endI = mh + 1 < mHits.length ? mHits[mh + 1].markerStart : cgCombined.length;
              var trBody = normalizeFaClient(cgCombined.slice(mHits[mh].bodyStart, endI).replace(/\r?\n+/g, ' ').trim());
              if (trBody) {
                addedCount++;
                (remainingMissing.get(sliceKeys[mHits[mh].slot]) || []).forEach(function (pos) {
                  merged[pos] = trBody;
                });
              }
            }
          } else {
            var plainLines = cgCombined.split(/\r?\n/).map(function (ln) {
              return normalizeFaClient(ln.replace(/^(?:【\s*\d+\s*】|\[\s*\d+\s*\])\s*/, '').trim());
            }).filter(Boolean);
            if (plainLines.length === sliceKeys.length) {
              sliceKeys.forEach(function (origK, kPos) {
                if (plainLines[kPos]) {
                  addedCount++;
                  (remainingMissing.get(origK) || []).forEach(function (pos) {
                    merged[pos] = plainLines[kPos];
                  });
                }
              });
            }
          }
          return addedCount;
        };
        for (var ck = 0; ck < clientKeys.length; ck += 20) {
          if (mySeq !== lyricsTransSeq) return;
          var sliceKeys = clientKeys.slice(ck, ck + 20);
          var batchSolved = false;
          // Prefer multi-q POST (1-to-1 JSON array, zero marker loss)
          var mqParams = new URLSearchParams();
          sliceKeys.forEach(function (lnTxt) {
            mqParams.append('q', expandClippedClient(lnTxt.replace(/\r?\n/g, ' ').trim()));
          });
          var multiEndpoints = [
            'https://translate.googleapis.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=' + encodeURIComponent(dstLang),
            'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=' + encodeURIComponent(dstLang)
          ];
          for (var meIdx = 0; meIdx < multiEndpoints.length; meIdx++) {
            try {
              var mqRes = await fetch(multiEndpoints[meIdx], {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: mqParams.toString()
              });
              if (!mqRes.ok) continue;
              var mqJson = await mqRes.json();
              if (Array.isArray(mqJson)) {
                var mqAdded = 0;
                if (sliceKeys.length === 1 && typeof mqJson[0] === 'string') {
                  var oneTr = normalizeFaClient(String(mqJson[0] || '').trim());
                  if (oneTr) {
                    mqAdded++;
                    (remainingMissing.get(sliceKeys[0]) || []).forEach(function (pos) { merged[pos] = oneTr; });
                  }
                } else {
                  for (var mk = 0; mk < sliceKeys.length && mk < mqJson.length; mk++) {
                    var itemM = mqJson[mk];
                    var trM = normalizeFaClient(Array.isArray(itemM) ? String(itemM[0] || '').trim() : (typeof itemM === 'string' ? itemM.trim() : ''));
                    if (trM) {
                      mqAdded++;
                      (remainingMissing.get(sliceKeys[mk]) || []).forEach(function (pos) { merged[pos] = trM; });
                    }
                  }
                }
                if (mqAdded > 0) {
                  batchSolved = true;
                  break;
                }
              }
            } catch (mqErr) {}
          }
          if (!batchSolved) {
            var taggedQ = sliceKeys.map(function (lnTxt, pIdx) {
              return '【' + pIdx + '】 ' + expandClippedClient(lnTxt.replace(/\r?\n/g, ' ').trim());
            }).join('\n');
            try {
              var cgRes = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(dstLang) + '&dt=t', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: 'q=' + encodeURIComponent(taggedQ)
              });
              if (cgRes.ok) {
                var cgJson = await cgRes.json();
                var cgCombined = '';
                if (Array.isArray(cgJson) && Array.isArray(cgJson[0])) {
                  cgCombined = cgJson[0].map(function (seg) { return Array.isArray(seg) && seg[0] ? String(seg[0]) : (typeof seg === 'string' ? seg : ''); }).join('');
                }
                if (applyClientBatchText(cgCombined, sliceKeys) > 0) batchSolved = true;
              }
            } catch (cgErr) {}
          }
          if (!batchSolved) break;
        }
      }

      if (hasNonEmptyTranslations(merged)) {
        state.lyricsTranslations = merged;
        state.lyricsTranslatedKey = cacheKey;
        applyLyricsTranslationsToDOM(merged, t('lyricsTranslatedBadge', { lang: langLabel }), false);
        if (isCompleteTranslations(rawLines, merged)) {
          lyricsTranslateCache.set(cacheKey, merged);
          smartCacheWriteJson(persistCacheKey, { translations: merged });
        }
      } else {
        lyricsTranslateCache.delete(cacheKey);
        state.lyricsTranslations = [];
        state.lyricsTranslatedKey = '';
        applyLyricsTranslationsToDOM([], '', false);
        if (manualFlag) {
          showToast(t('lyricsTranslateError'), '⚠️');
        }
      }
    } catch (e) {
      if (mySeq !== lyricsTransSeq) return;
      state.lyricsTranslations = [];
      state.lyricsTranslatedKey = '';
      applyLyricsTranslationsToDOM([], '', false);
      if (manualFlag) showToast(t('lyricsTranslateError'), '⚠️');
    } finally {
      if (mySeq === lyricsTransSeq) state.lyricsTranslating = false;
    }
  }

  function getTextDirection(text) {
    var value = String(text || '');
    // Unicode script detection covers RTL scripts beyond only Persian/Arabic.
    var rtlStrong = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}\p{Script=Imperial_Aramaic}\p{Script=Phoenician}\p{Script=Old_South_Arabian}\p{Script=Old_North_Arabian}]/u;
    var ltrStrong = /\p{Letter}/u;
    for (var i = 0; i < value.length;) {
      var cp = value.codePointAt(i);
      var ch = String.fromCodePoint(cp);
      if (rtlStrong.test(ch)) return 'rtl';
      if (ltrStrong.test(ch)) return 'ltr';
      i += ch.length;
    }
    return 'ltr';
  }

  function renderLyrics(lines) {
    cancelLyricScrollAnim();
    clearManualLyricsScrolling();
    lyricsLineButtons = [];
    lyricsDomActiveIndex = -1;
    lyricsContentEl.classList.remove('lyrics-plain-mode');
    lyricsContentEl.innerHTML = '';
    setLyricsScrollTopProgrammatic(0);
    if (lines.length === 0) {
      state.lastLyricsState = 'notFound';
      lyricsContentEl.classList.remove('has-lines', 'lyrics-plain-mode');
      lyricsContentEl.innerHTML = '<div class="lyrics-empty-state">' + t('lyricsNotFound') + '</div>';
      return;
    }
    lines.forEach(function (item, index) {
      var btn = document.createElement('button');
      btn.type = 'button';
      var lineDir = getTextDirection(item.text);
      var initTier = index === 0 ? 'near' : (index === 1 ? 'mid' : 'far');
      btn.className = 'lyrics-line ' + lineDir + ' ' + initTier;
      btn.dataset.index = String(index);
      var mainSpan = document.createElement('span');
      mainSpan.className = 'lyrics-line-main';
      mainSpan.dir = lineDir;
      mainSpan.textContent = item.text;
      btn.appendChild(mainSpan);
      btn.addEventListener('click', function () {
        clearManualLyricsScrolling();
        state.lyricsSeekLockUntil = performance.now() + 650;
        state.lyricsUserScrollUntil = 0;
        state.lyricsActiveIndex = index;
        updateLyricsLineHighlight(index);
        audio.currentTime = Math.max(0, item.time + 0.04);
        if (audio.paused) audio.play().catch(function () {});
        scrollLyricToCenter(btn);
      });
      lyricsContentEl.appendChild(btn);
      lyricsLineButtons.push(btn);
    });
    syncLyricsAnchorPadding();
    if (state.lyricsTranslateEnabled && state.lyricsTranslatedKey === buildTranslateCacheKey(state.currentSong, lines.map(function (it) { return it.text; }), false) && hasNonEmptyTranslations(state.lyricsTranslations)) {
      var langMapSynced = { fa: 'langFa', en: 'langEn', ru: 'langRu', ar: 'langAr' };
      applyLyricsTranslationsToDOM(state.lyricsTranslations, t('lyricsTranslatedBadge', { lang: t(langMapSynced[state.lyricsTargetLang] || 'langFa') }), false);
    }
  }

  function renderPlainLyrics(plain) {
    cancelLyricScrollAnim();
    lyricsLineButtons = [];
    lyricsDomActiveIndex = -1;
    lyricsContentEl.classList.add('lyrics-plain-mode');
    lyricsContentEl.innerHTML = '';
    setLyricsScrollTopProgrammatic(0);
    var note = document.createElement('div');
    note.className = 'lyrics-unsynced-note';
    note.textContent = t('lyricsUnsynced');
    lyricsContentEl.appendChild(note);
    var lines = String(plain || '').split('\n').map(function (ln) { return ln.trim(); }).filter(function (ln) { return ln.length > 0; });
    lines.forEach(function (lineText) {
      var btn = document.createElement('button');
      btn.type = 'button';
      var lineDir = getTextDirection(lineText);
      btn.className = 'lyrics-line ' + lineDir;
      var mainSpan = document.createElement('span');
      mainSpan.className = 'lyrics-line-main';
      mainSpan.dir = lineDir;
      mainSpan.textContent = lineText;
      btn.appendChild(mainSpan);
      lyricsContentEl.appendChild(btn);
      lyricsLineButtons.push(btn);
    });
    syncLyricsAnchorPadding();
    if (state.lyricsTranslateEnabled && state.lyricsTranslatedKey === buildTranslateCacheKey(state.currentSong, lines, false) && hasNonEmptyTranslations(state.lyricsTranslations)) {
      var langMapPlain = { fa: 'langFa', en: 'langEn', ru: 'langRu', ar: 'langAr' };
      applyLyricsTranslationsToDOM(state.lyricsTranslations, t('lyricsTranslatedBadge', { lang: t(langMapPlain[state.lyricsTargetLang] || 'langFa') }), false);
    }
  }

  function syncLyricsTime(currentTime, forceCenter, instantCenter) {
    if (!state.lyrics || state.lyrics.length === 0) return;
    if (audio.seeking || (!forceCenter && performance.now() < state.lyricsSeekLockUntil)) return;
    // LRC timestamps are sorted; binary search avoids scanning every lyric line
    // on each audio time update.
    var lo = 0;
    var hi = state.lyrics.length;
    while (lo < hi) {
      var mid = (lo + hi) >>> 1;
      if (currentTime >= state.lyrics[mid].time) lo = mid + 1;
      else hi = mid;
    }
    var activeIdx = lo - 1;
    if (activeIdx !== state.lyricsActiveIndex || forceCenter) {
      state.lyricsActiveIndex = activeIdx;
      updateLyricsLineHighlight(activeIdx);
      var targetEl = activeIdx >= 0 ? lyricsLineButtons[activeIdx] : null;
      if (targetEl && (forceCenter || performance.now() > state.lyricsUserScrollUntil)) {
        scrollLyricToCenter(targetEl, Boolean(instantCenter));
      } else if (forceCenter && activeIdx < 0 && lyricsContentEl) {
        cancelLyricScrollAnim();
        setLyricsScrollTopProgrammatic(0);
      }
    }
  }

  function openLyricsView() {
    cancelLyricScrollAnim();
    clearManualLyricsScrolling();
    state.lyricsUserScrollUntil = 0;
    state.lyricsSeekLockUntil = 0;
    if (typeof ensurePlayerPaletteReady === 'function') ensurePlayerPaletteReady();
    var lyrView = document.getElementById('lyricsView');
    if (lyrView) {
      var fpEl = document.getElementById('fullPlayer');
      if (fpEl) {
        var c1 = fpEl.style.getPropertyValue('--fp-c1');
        var c2 = fpEl.style.getPropertyValue('--fp-c2');
        var c3 = fpEl.style.getPropertyValue('--fp-c3');
        if (c1) lyrView.style.setProperty('--fp-c1', c1);
        if (c2) lyrView.style.setProperty('--fp-c2', c2);
        if (c3) lyrView.style.setProperty('--fp-c3', c3);
      }
      var lyrBackdrop = document.getElementById('lyricsBackdropImg');
      if (lyrBackdrop && state.currentSong) {
        var rawCoverUrl = resolveSongCoverRawSrc(state.currentSong, 'player');
        var listRawUrl = resolveSongCoverRawSrc(state.currentSong, 'list');
        var curSrc = smartCoverBlobUrls.get(rawCoverUrl) || smartCoverBlobUrls.get(listRawUrl) || getBestCoverDisplaySrc(rawCoverUrl);
        if (curSrc && lyrBackdrop.src !== curSrc) lyrBackdrop.src = curSrc;
      }
      lyrView.classList.add('open');
      lyrView.classList.toggle('lyrics-style-classic', state.lyricsStyle === 'classic');
    }
    document.body.classList.add('lyrics-open');
    pushOverlay('lyricsView', closeLyricsView);
    wakeVisualLoop();
    syncLyricsAnchorPadding();
    if (state.lastLyricsState === 'synced' && state.lyrics && state.lyrics.length > 0) {
      syncLyricsTime((audio.currentTime || 0) + 0.12, true, true);
      requestAnimationFrame(function () {
        if (lyrView.classList.contains('open')) {
          syncLyricsAnchorPadding();
          syncLyricsTime((audio.currentTime || 0) + 0.12, true, true);
        }
      });
    } else {
      setLyricsScrollTopProgrammatic(0);
    }
    if (state.lyricsTranslateEnabled && state.currentSong && getActiveLyricsTextLines().length > 0 && !isCompleteTranslations(getActiveLyricsTextLines(), state.lyricsTranslations) && !state.lyricsTranslating) {
      requestLyricsTranslation(state.currentSong);
    }
  }
  function closeLyricsView() {
    cancelLyricScrollAnim();
    clearManualLyricsScrolling();
    var lyrView = document.getElementById('lyricsView');
    if (lyrView) {
      lyrView.classList.remove('open', 'is-fullscreen');
      var fsBtn = document.getElementById('lyricsFullscreenBtn');
      if (fsBtn) fsBtn.setAttribute('aria-pressed', 'false');
    }
    document.body.classList.remove('lyrics-open');
    popOverlay('lyricsView');
  }
  document.getElementById('openLyricsBtn').addEventListener('click', openLyricsView);
  document.getElementById('miniLyricsBtn').addEventListener('click', function (e) { e.stopPropagation(); openLyricsView(); });
  document.getElementById('lyricsCloseBtn').addEventListener('click', closeLyricsView);
  var lyricsFullscreenBtnEl = document.getElementById('lyricsFullscreenBtn');
  if (lyricsFullscreenBtnEl) {
    lyricsFullscreenBtnEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    lyricsFullscreenBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      var lyrView = document.getElementById('lyricsView');
      if (!lyrView) return;
      programmaticScrollUntil = Math.max(programmaticScrollUntil, performance.now() + 240);
      var nextFs = !lyrView.classList.contains('is-fullscreen');
      lyrView.classList.toggle('is-fullscreen', nextFs);
      lyricsFullscreenBtnEl.setAttribute('aria-pressed', nextFs ? 'true' : 'false');
      haptic('light');
      requestAnimationFrame(function () {
        syncLyricsAnchorPadding();
        var activeBtn = lyricsContentEl ? lyricsContentEl.querySelector('button.lyrics-line.active') : null;
        if (activeBtn && state.lastLyricsState === 'synced') {
          scrollLyricToCenter(activeBtn, true);
        }
      });
    });
  }
  var lyricsSubToggleBtn = document.getElementById('lyricsTranslateToggleBtn');
  if (lyricsSubToggleBtn) {
    lyricsSubToggleBtn.addEventListener('click', function () {
      state.lyricsTranslateEnabled = !state.lyricsTranslateEnabled;
      safeStore.set('gm_lyr_tr_on', String(state.lyricsTranslateEnabled));
      state.lyricsTranslatedKey = '';
      updateOptionsLabels();
      haptic('light');
      if (state.lyricsTranslateEnabled) {
        requestLyricsTranslation(state.currentSong, { manual: true });
      } else {
        lyricsTransSeq++;
        state.lyricsTranslations = [];
        state.lyricsTranslating = false;
        applyLyricsTranslationsToDOM([], '', false);
      }
    });
  }

  /* Neon Pulse — 3D Perspective Neon-Glass Rhythm Arcade */
  var ARCADE_RULES = typeof __createArcadeRules === 'function' ? __createArcadeRules() : null;
  var PARTICLE_POOL_SIZE = 96;
  var particlePool = [];
  for (var pIdx = 0; pIdx < PARTICLE_POOL_SIZE; pIdx++) {
    particlePool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, life: 0, maxLife: 0.45, size: 4, color: '#67e8f9' });
  }
  var particleCursor = 0;

  var ARCADE_STARS = [];
  for (var stIdx = 0; stIdx < 28; stIdx++) {
    ARCADE_STARS.push({
      x: (stIdx * 73 + 19) % 100 / 100,
      y: (stIdx * 41 + 7) % 100 / 100,
      r: 0.8 + (stIdx % 3) * 0.55,
      spd: 0.4 + (stIdx % 5) * 0.25
    });
  }

  var game = {
    mode: 'idle', // 'idle' | 'title' | 'playing' | 'paused' | 'gameover'
    diff: safeStore.get('gm_arcade_diff', 'arcade') || 'arcade',
    bestScore: parseInt(safeStore.get('gm_arcade_best', '0') || '0', 10) || 0,
    mutedSfx: safeStore.get('gm_arcade_mute', 'false') === 'true',
    score: 0, combo: 0, maxCombo: 0, orbsCaught: 0, shields: 3, maxShields: 3,
    overdriveCharge: 0, overdriveTimer: 0,
    shipLane: 1, targetLane: 1, shipTilt: 0, smoothBass: 0, songDurationSec: 180,
    jump: { height: 0, vy: 0, scaleX: 1, scaleY: 1 },
    jumpBuffer: 0, invulnTimer: 0, hitstopTimer: 0, flashTimer: 0,
    trauma: 0, scrollPhase: 0, gameOverDelay: 0,
    entities: [], rings: [], floatCues: [], eqBins: new Array(12).fill(0),
    lanePulse: [0, 0, 0],
    animFrame: null, lastSpawn: 0, lastSweeperAt: -10, lastSpawnLane: 1, startedAt: 0,
    prevSpectrum: new Array(16).fill(0), fluxHistory: [],
    width: 390, height: 844, dpr: 1, ctx: null
  };
  var lastGameTime = 0;
  var scorePopTimer = null;
  var arcadeHeldKeys = new Set();

  function setGameBodyState(nextMode) {
    game.mode = nextMode;
    document.body.dataset.state = nextMode;
    document.body.dataset.gameState = nextMode;
  }

  function resizeGameCanvas() {
    var view = document.getElementById('rhythmGameView');
    var canvas = document.getElementById('gameCanvas');
    if (!view || !canvas) return;
    var w = Math.max(240, view.clientWidth || window.innerWidth);
    var h = Math.max(360, view.clientHeight || window.innerHeight);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    game.width = w;
    game.height = h;
    game.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    game.ctx = canvas.getContext('2d');
  }
  window.addEventListener('resize', function () {
    if (game.mode !== 'idle') resizeGameCanvas();
  });

  function playArcadeSfx(type, comboVal) {
    if (game.mutedSfx || !audioCtx) return;
    try {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === 'orb') {
        var step = Math.min(12, comboVal || 0);
        var freq = 523.25 * Math.pow(1.059463, step);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
        gain.gain.setValueAtTime(0.065, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'jump') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.11);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'overdrive') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      }
    } catch (e) {}
  }

  function renderShieldPips() {
    var row = document.getElementById('gameShieldsRow');
    if (!row) return;
    var html = '';
    for (var i = 0; i < game.maxShields; i++) {
      var full = i < game.shields;
      html += '<svg class="game-shield-pip' + (full ? '' : ' lost') + '" viewBox="0 0 24 24" fill="none">' +
        '<polygon points="12,2 21,10 12,22 3,10" fill="' + (full ? 'rgba(34,211,238,0.45)' : 'rgba(255,255,255,0.06)') + '" stroke="' + (full ? '#67e8f9' : 'rgba(255,255,255,0.28)') + '" stroke-width="1.8"/>' +
        (full ? '<polygon points="12,5 17,10 12,17 7,10" fill="rgba(255,255,255,0.45)"/>' : '') +
        '</svg>';
    }
    row.innerHTML = html;
  }

  function updateArcadeHud(animateScore) {
    var prefixEl = document.getElementById('gameScorePrefix');
    var valEl = document.getElementById('gameScoreValue');
    var comboEl = document.getElementById('gameComboBadge');
    var odEl = document.getElementById('gameOdBar');
    var trackEl = document.getElementById('gameTrackTitle');
    var titleTrackEl = document.getElementById('gameTitleTrack');
    var bestEl = document.getElementById('gameBestBadge');
    var cleanPrefix = String(t('scorePrefix') || 'SCORE').replace(/[:\s]+$/g, '');
    if (prefixEl) prefixEl.textContent = cleanPrefix;
    if (valEl) {
      valEl.textContent = String(Math.round(game.score));
      if (animateScore) {
        valEl.classList.remove('pop');
        requestAnimationFrame(function () {
          valEl.classList.add('pop');
        });
        clearTimeout(scorePopTimer);
        scorePopTimer = setTimeout(function () { valEl.classList.remove('pop'); }, 130);
      }
    }
    var mult = ARCADE_RULES ? ARCADE_RULES.computeMultiplier(game.combo, game.overdriveTimer) : 1;
    if (comboEl) {
      var isOd = game.overdriveTimer > 0;
      comboEl.textContent = isOd ? ('x4 OD') : ('x' + mult + (game.combo > 1 ? ' · ' + game.combo : ''));
      comboEl.classList.toggle('overdrive', isOd);
    }
    if (odEl) {
      var pct = game.overdriveTimer > 0 ? Math.max(0, (game.overdriveTimer / 6.0) * 100) : Math.min(100, (game.overdriveCharge / 12) * 100);
      odEl.style.width = pct.toFixed(1) + '%';
    }
    var trackText = (state.currentSong && state.currentSong.title)
      ? ((state.currentSong.artist && state.currentSong.artist !== 'Unknown Artist' ? state.currentSong.artist + ' · ' : '') + state.currentSong.title)
      : t('noTrack');
    if (trackEl) trackEl.textContent = (state.currentSong && state.currentSong.title) ? state.currentSong.title : t('noTrack');
    if (titleTrackEl) titleTrackEl.textContent = trackText;
    if (bestEl) bestEl.textContent = t('bestScore') + ' ' + game.bestScore;
    renderShieldPips();
  }

  function syncArcadeModalsAndHud() {
    var isPlayingOrPaused = game.mode === 'playing' || game.mode === 'paused';
    document.getElementById('gameTopHud').classList.toggle('game-hud-hidden', !isPlayingOrPaused);
    document.getElementById('gameBottomHud').classList.toggle('game-hud-hidden', game.mode !== 'playing');
    document.getElementById('gameTitleOverlay').classList.toggle('open', game.mode === 'title');
    document.getElementById('gamePauseModal').classList.toggle('open', game.mode === 'paused');
    document.getElementById('gameOverModal').classList.toggle('open', game.mode === 'gameover');
    document.querySelectorAll('.game-diff-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-diff') === game.diff);
    });
    var muteBtn = document.getElementById('gameMuteBtn');
    if (muteBtn) muteBtn.classList.toggle('muted', game.mutedSfx);
  }

  function spawnGlassBurst(x, y, color, count) {
    var n = count || 12;
    for (var k = 0; k < n; k++) {
      var pt = particlePool[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_POOL_SIZE;
      var angle = (Math.PI * 2 * k) / n + (Math.random() - 0.5) * 0.45;
      var spd = 95 + Math.random() * 230;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * spd;
      pt.vy = Math.sin(angle) * spd - 45;
      pt.rot = Math.random() * Math.PI * 2;
      pt.vrot = (Math.random() - 0.5) * 10;
      pt.life = 0;
      pt.maxLife = 0.28 + Math.random() * 0.2;
      pt.size = 3 + Math.random() * 4.5;
      pt.color = color;
    }
  }

  function addFloatCue(text, x, y, color) {
    game.floatCues.push({ text: text, x: x, y: y, color: color, life: 0, maxLife: 0.65 });
  }

  function openArcadeTitleScreen() {
    if (!state.currentSong && state.songs && state.songs.length > 0) {
      playSong(state.songs[0]);
    }
    if (!state.currentSong) { showToast(t('selectSongFirst'), '⚠️'); return; }
    initAudioContext();
    document.getElementById('rhythmGameView').classList.add('open');
    pushOverlay('rhythmGameView', exitRhythmGame);
    resizeGameCanvas();
    setGameBodyState('title');
    game.entities = [];
    game.rings = [];
    game.floatCues = [];
    game.shipLane = 1;
    game.targetLane = 1;
    game.jump = { height: 0, vy: 0, scaleX: 1, scaleY: 1 };
    updateArcadeHud(false);
    syncArcadeModalsAndHud();
    lastGameTime = performance.now();
    cancelAnimationFrame(game.animFrame);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function resolveGameSongDurationSec() {
    if (audio && typeof audio.duration === 'number' && isFinite(audio.duration) && audio.duration >= 20) {
      return audio.duration;
    }
    if (state.currentSong && typeof state.currentSong.duration === 'number' && state.currentSong.duration >= 20) {
      return state.currentSong.duration;
    }
    return 180;
  }

  function beginArcadeRun(fromRestart) {
    if (!state.currentSong && state.songs && state.songs.length > 0) {
      playSong(state.songs[0]);
    }
    if (!state.currentSong) { showToast(t('selectSongFirst'), '⚠️'); return; }
    initAudioContext();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    arcadeHeldKeys.clear();
    document.getElementById('rhythmGameView').classList.add('open');
    pushOverlay('rhythmGameView', exitRhythmGame);
    resizeGameCanvas();
    setGameBodyState('playing');
    game.score = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.orbsCaught = 0;
    game.shields = game.maxShields;
    game.overdriveCharge = 0;
    game.overdriveTimer = 0;
    game.shipLane = 1;
    game.targetLane = 1;
    game.shipTilt = 0;
    game.smoothBass = 0;
    game.songDurationSec = resolveGameSongDurationSec();
    game.jump = { height: 0, vy: 0, scaleX: 1, scaleY: 1 };
    game.jumpBuffer = 0;
    game.invulnTimer = 0;
    game.hitstopTimer = 0;
    game.flashTimer = 0;
    game.trauma = 0;
    game.gameOverDelay = 0;
    game.entities = [];
    game.rings = [];
    game.floatCues = [];
    game.lanePulse = [0, 0, 0];
    for (var i = 0; i < PARTICLE_POOL_SIZE; i++) particlePool[i].active = false;
    var now = performance.now();
    game.startedAt = now;
    game.lastSpawn = now - 150;
    game.lastSweeperAt = -10;
    game.lastSpawnLane = 1;
    game.prevSpectrum = new Array(16).fill(0);
    game.fluxHistory = [];
    var progEl = document.getElementById('gameTrackProgFill');
    if (progEl) progEl.style.width = '0%';
    if (fromRestart) audio.currentTime = 0;
    if (audio.paused) audio.play().catch(function () {});
    setPlayingVisuals(true);
    updateArcadeHud(false);
    syncArcadeModalsAndHud();
    lastGameTime = now;
    cancelAnimationFrame(game.animFrame);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function pauseRhythmGame() {
    if (game.mode !== 'playing') return;
    arcadeHeldKeys.clear();
    setGameBodyState('paused');
    audio.pause();
    setPlayingVisuals(false);
    document.getElementById('pauseStatScore').textContent = String(Math.round(game.score));
    document.getElementById('pauseStatCombo').textContent = String(game.maxCombo);
    document.getElementById('pauseStatOrbs').textContent = String(game.orbsCaught);
    syncArcadeModalsAndHud();
  }

  function resumeRhythmGame() {
    if (game.mode !== 'paused') return;
    if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
    arcadeHeldKeys.clear();
    setGameBodyState('playing');
    syncArcadeModalsAndHud();
    audio.play().catch(function () {});
    setPlayingVisuals(true);
    lastGameTime = performance.now();
    cancelAnimationFrame(game.animFrame);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function finishArcadeGameOver() {
    setGameBodyState('gameover');
    audio.pause();
    setPlayingVisuals(false);
    var finalScore = Math.round(game.score);
    if (finalScore > game.bestScore) {
      game.bestScore = finalScore;
      safeStore.set('gm_arcade_best', String(game.bestScore));
    }
    document.getElementById('overStatScore').textContent = String(finalScore);
    document.getElementById('overStatBest').textContent = String(game.bestScore);
    document.getElementById('overStatCombo').textContent = String(game.maxCombo);
    updateArcadeHud(false);
    syncArcadeModalsAndHud();
  }

  function exitRhythmGame() {
    arcadeHeldKeys.clear();
    setGameBodyState('idle');
    cancelAnimationFrame(game.animFrame);
    audio.pause();
    setPlayingVisuals(false);
    document.getElementById('rhythmGameView').classList.remove('open');
    syncArcadeModalsAndHud();
    popOverlay('rhythmGameView');
  }

  function steerArcadeLane(deltaOrTarget, isAbsolute) {
    if (game.mode !== 'playing' || game.gameOverDelay > 0) return;
    var next = isAbsolute ? deltaOrTarget : (game.targetLane + deltaOrTarget);
    next = Math.max(0, Math.min(2, next));
    if (next !== game.targetLane) {
      game.shipTilt = next > game.targetLane ? 0.36 : -0.36;
      game.targetLane = next;
      game.lanePulse[next] = 1.0;
      haptic('light');
    }
  }

  function triggerArcadeJump() {
    if (game.mode !== 'playing' || game.gameOverDelay > 0) return;
    if (game.jump.height <= 0.02 && game.jump.vy <= 0.01) {
      game.jump.vy = 2.48;
      game.jump.scaleX = 0.82;
      game.jump.scaleY = 1.22;
      game.jumpBuffer = 0;
      playArcadeSfx('jump', game.combo);
      haptic('light');
      if (ARCADE_RULES) {
        var jp = ARCADE_RULES.projectHighwayPoint(game.shipLane, 0, game.width, game.height);
        spawnGlassBurst(jp.x, jp.y + 8, '#67e8f9', 6);
      }
    } else {
      game.jumpBuffer = 0.13;
    }
  }

  function analyzeGameBeat(now, elapsedSec) {
    var elapsedSinceSpawn = now - game.lastSpawn;
    var dur = game.songDurationSec || resolveGameSongDurationSec();
    var minBeatMs = ARCADE_RULES ? ARCADE_RULES.computeEffectiveBeatMs(game.diff, elapsedSec || 0, dur) : 440;
    var progress = ARCADE_RULES ? ARCADE_RULES.computeSongProgress(elapsedSec || 0, dur) : 0;
    if (analyser && dataArray && !audio.paused) {
      analyser.getByteFrequencyData(dataArray);
      var binCount = Math.min(16, dataArray.length);
      var energySum = 0;
      var bassSum = 0;
      var flux = 0;
      for (var b = 0; b < binCount; b++) {
        var norm = dataArray[b] / 255;
        energySum += norm;
        if (b < 4) bassSum += norm;
        if (b < 12) game.eqBins[b] = game.eqBins[b] * 0.78 + norm * 0.22;
        var prev = game.prevSpectrum[b] || 0;
        var delta = norm - prev;
        if (delta > 0) flux += delta * (b < 4 ? 1.65 : (b < 11 ? 1.0 : 0.45));
        game.prevSpectrum[b] = norm;
      }
      if (energySum > 0.02) {
        var bass = Math.min(1, bassSum / 4);
        var avgFlux = 0;
        for (var fi = 0; fi < game.fluxHistory.length; fi++) avgFlux += game.fluxHistory[fi];
        avgFlux = game.fluxHistory.length > 0 ? avgFlux / game.fluxHistory.length : flux;
        game.fluxHistory.push(flux);
        if (game.fluxHistory.length > 34) game.fluxHistory.shift();
        var threshold = Math.max(0.14, avgFlux * 1.44 + 0.08);
        var isOnset = (flux > threshold && elapsedSinceSpawn >= minBeatMs) ||
          (flux > threshold * 1.75 && elapsedSinceSpawn >= Math.max(240, minBeatMs - 65));
        var bridgeInterval = Math.round(920 - progress * 240);
        var isBridge = elapsedSinceSpawn >= bridgeInterval && bass > 0.06;
        var isHeavy = flux > threshold * 1.72;
        return { bass: bass, beat: isOnset || isBridge, heavy: isHeavy };
      }
    }
    var fallbackPeriod = Math.round(620 - progress * 200);
    var beatPos = (now * 0.0018) % 1;
    var kickEnv = Math.pow(Math.max(0, 1 - beatPos * 2.4), 2.1);
    for (var k = 0; k < 12; k++) {
      var wave = 0.2 + 0.45 * Math.abs(Math.sin(now * 0.004 + k * 0.55)) * (0.5 + kickEnv * 0.65);
      game.eqBins[k] = game.eqBins[k] * 0.84 + wave * 0.16;
    }
    return { bass: Math.min(1, 0.2 + kickEnv * 0.6), beat: elapsedSinceSpawn >= fallbackPeriod, heavy: Math.floor(now / fallbackPeriod) % 4 === 0 };
  }

  function renderArcadeScene(bass, now) {
    var ctx = game.ctx;
    if (!ctx || !ARCADE_RULES) return;
    var w = game.width;
    var h = game.height;
    var shakeMag = game.trauma * game.trauma * 11;
    var sx = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    var sy = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    var isOd = game.overdriveTimer > 0;
    var sb = game.smoothBass || bass;

    ctx.save();
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(sx, sy);

    var horizonY = h * 0.24;

    // Subtle cosmic sky starfield above horizon (never overlaps HUD cards aggressively)
    for (var si = 0; si < ARCADE_STARS.length; si++) {
      var st = ARCADE_STARS[si];
      var starX = st.x * w;
      var starY = st.y * (horizonY - 12);
      var twinkle = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(now * 0.002 * st.spd + si));
      ctx.fillStyle = 'rgba(224, 242, 254, ' + twinkle.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(starX, starY, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Synth Sun Glow centered behind the highway vanishing point
    var sunR = Math.min(w, h) * (0.12 + sb * 0.022);
    var sunGrad = ctx.createRadialGradient(w * 0.5, horizonY - 4, 4, w * 0.5, horizonY - 4, sunR * 2.3);
    sunGrad.addColorStop(0, isOd ? 'rgba(244,114,182,0.52)' : 'rgba(103,232,249,0.46)');
    sunGrad.addColorStop(0.45, 'rgba(168,85,247,0.22)');
    sunGrad.addColorStop(1, 'rgba(10,6,26,0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, horizonY + sunR * 1.4);

    // Centered Horizon Spectrum Bars (confined cleanly to center horizon, clear of top HUD corners)
    var centerHalf = Math.min(w * 0.26, 118);
    var barCount = 10;
    var barStep = centerHalf / barCount;
    for (var bi = 0; bi < barCount; bi++) {
      var binVal = game.eqBins[bi % 12] || 0.14;
      var taper = 1 - (bi / barCount) * 0.68;
      var barH = (5 + binVal * 34) * taper;
      var xR = w * 0.5 + 6 + bi * barStep;
      var xL = w * 0.5 - 10 - bi * barStep;
      ctx.fillStyle = isOd ? 'rgba(244, 114, 182, 0.38)' : 'rgba(103, 232, 249, 0.34)';
      ctx.fillRect(xR, horizonY - barH, 4, barH);
      ctx.fillRect(xL, horizonY - barH, 4, barH);
    }

    // Cyber Horizon Glow Line
    var hLineGrad = ctx.createLinearGradient(0, horizonY, w, horizonY);
    hLineGrad.addColorStop(0, 'rgba(103,232,249,0)');
    hLineGrad.addColorStop(0.5, isOd ? 'rgba(244,114,182,0.8)' : 'rgba(103,232,249,0.75)');
    hLineGrad.addColorStop(1, 'rgba(103,232,249,0)');
    ctx.strokeStyle = hLineGrad;
    ctx.lineWidth = 1.6 + sb * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();

    // 3D Perspective Neon-Glass Synth Highway Deck
    var topPt = ARCADE_RULES.projectHighwayPoint(1, 1.0, w, h);
    var botPt = ARCADE_RULES.projectHighwayPoint(1, -0.25, w, h);
    var deckGrad = ctx.createLinearGradient(0, topPt.y, 0, botPt.y);
    deckGrad.addColorStop(0, 'rgba(168, 85, 247, 0.05)');
    deckGrad.addColorStop(0.5, isOd ? 'rgba(236, 72, 153, 0.13)' : 'rgba(34, 211, 238, 0.09)');
    deckGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - topPt.width / 2, topPt.y);
    ctx.lineTo(w * 0.5 + topPt.width / 2, topPt.y);
    ctx.lineTo(w * 0.5 + botPt.width / 2, botPt.y);
    ctx.lineTo(w * 0.5 - botPt.width / 2, botPt.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(9, 7, 24, 0.78)';
    ctx.fill();
    ctx.fillStyle = deckGrad;
    ctx.fill();

    // Smoothly Gliding Active Ship Lane Highlight
    var activeLaneLeft = game.shipLane - 0.5;
    var activeLaneRight = game.shipLane + 0.5;
    var lt = ARCADE_RULES.projectHighwayPoint(activeLaneLeft, 1.0, w, h);
    var rt = ARCADE_RULES.projectHighwayPoint(activeLaneRight, 1.0, w, h);
    var lb = ARCADE_RULES.projectHighwayPoint(activeLaneLeft, -0.22, w, h);
    var rb = ARCADE_RULES.projectHighwayPoint(activeLaneRight, -0.22, w, h);
    var laneSheen = ctx.createLinearGradient(0, lt.y, 0, lb.y);
    laneSheen.addColorStop(0, 'rgba(34, 211, 238, 0)');
    laneSheen.addColorStop(0.65, isOd ? 'rgba(236, 72, 153, 0.2)' : 'rgba(34, 211, 238, 0.15)');
    laneSheen.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
    ctx.beginPath();
    ctx.moveTo(lt.x, lt.y);
    ctx.lineTo(rt.x, rt.y);
    ctx.lineTo(rb.x, rb.y);
    ctx.lineTo(lb.x, lb.y);
    ctx.closePath();
    ctx.fillStyle = laneSheen;
    ctx.fill();

    // Scrolling Perspective Crossbars
    ctx.lineWidth = 1.2;
    for (var gi = 0; gi < 10; gi++) {
      var gz = ((gi / 10) - (game.scrollPhase % 0.1) + 1) % 1;
      var gp = ARCADE_RULES.projectHighwayPoint(1, gz, w, h);
      var gridAlpha = Math.min(1, (1 - gz) * 4) * (0.04 + gp.p * 0.18);
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + gridAlpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - gp.width / 2, gp.y);
      ctx.lineTo(w * 0.5 + gp.width / 2, gp.y);
      ctx.stroke();
    }

    // Lane Dividers & Outer Neon Rails
    var railOffsets = [-1.5, -0.5, 0.5, 1.5];
    for (var ri = 0; ri < railOffsets.length; ri++) {
      var off = 1 + railOffsets[ri];
      var ptTop = ARCADE_RULES.projectHighwayPoint(off, 1.0, w, h);
      var ptBot = ARCADE_RULES.projectHighwayPoint(off, -0.25, w, h);
      var isOuter = ri === 0 || ri === 3;
      ctx.strokeStyle = isOuter
        ? (isOd ? 'rgba(244, 114, 182, 0.85)' : 'rgba(103, 232, 249, 0.82)')
        : 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = isOuter ? (2.2 + sb * 1.1) : 1.0;
      ctx.beginPath();
      ctx.moveTo(ptTop.x, ptTop.y);
      ctx.lineTo(ptBot.x, ptBot.y);
      ctx.stroke();
    }

    // Player Receptor Line (z = 0)
    var recPt = ARCADE_RULES.projectHighwayPoint(1, 0, w, h);
    ctx.strokeStyle = isOd ? 'rgba(244, 114, 182, 0.65)' : 'rgba(103, 232, 249, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - recPt.width / 2, recPt.y);
    ctx.lineTo(w * 0.5 + recPt.width / 2, recPt.y);
    ctx.stroke();

    // Sort Entities Far -> Near
    game.entities.sort(function (a, b) { return b.z - a.z; });
    for (var ei = 0; ei < game.entities.length; ei++) {
      var ent = game.entities[ei];
      if (ent.z > 1.02 || ent.z < -0.14) continue;
      var ep = ARCADE_RULES.projectHighwayPoint(ent.lane, ent.z, w, h);
      var sc = ep.scale;
      var entAlpha = ent.z < 0 ? Math.max(0, 1 + ent.z / 0.14) : Math.min(1, (1.02 - ent.z) / 0.2);
      ctx.save();
      ctx.globalAlpha = entAlpha;
      if (ent.type === 'orb') {
        var floatY = ep.y - (17 + Math.sin(now * 0.006 + ent.z * 5) * 3.5) * sc;
        var rad = Math.max(3.5, 15 * sc);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.beginPath();
        ctx.ellipse(ep.x, ep.y, rad * 0.85, rad * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(ep.x, floatY);
        ctx.beginPath();
        ctx.moveTo(0, -rad * 1.15);
        ctx.lineTo(rad * 0.95, 0);
        ctx.lineTo(0, rad * 1.15);
        ctx.lineTo(-rad * 0.95, 0);
        ctx.closePath();
        var orbG = ctx.createLinearGradient(-rad, -rad, rad, rad);
        orbG.addColorStop(0, '#ffffff');
        orbG.addColorStop(0.45, isOd ? '#f472b6' : '#22d3ee');
        orbG.addColorStop(1, '#a855f7');
        ctx.fillStyle = orbG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = Math.max(1, 1.4 * sc);
        ctx.stroke();
        ctx.restore();
      } else if (ent.type === 'spike') {
        var telBot = ARCADE_RULES.projectHighwayPoint(ent.lane, 0, w, h);
        ctx.strokeStyle = 'rgba(244, 63, 94, ' + (0.14 + ep.p * 0.32).toFixed(2) + ')';
        ctx.lineWidth = Math.max(1.5, 3 * sc);
        ctx.beginPath();
        ctx.moveTo(ep.x, ep.y);
        ctx.lineTo(telBot.x, telBot.y);
        ctx.stroke();

        var sw = Math.max(9, ep.laneW * 0.56);
        var sh = Math.max(9, 40 * sc);
        ctx.beginPath();
        ctx.moveTo(ep.x, ep.y - sh);
        ctx.lineTo(ep.x + sw * 0.5, ep.y);
        ctx.lineTo(ep.x, ep.y + sh * 0.16);
        ctx.lineTo(ep.x - sw * 0.5, ep.y);
        ctx.closePath();
        var spG = ctx.createLinearGradient(ep.x, ep.y - sh, ep.x, ep.y);
        spG.addColorStop(0, '#fda4af');
        spG.addColorStop(0.45, '#f43f5e');
        spG.addColorStop(1, '#881337');
        ctx.fillStyle = spG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.85)';
        ctx.lineWidth = Math.max(1, 1.4 * sc);
        ctx.stroke();
      } else if (ent.type === 'sweeper') {
        var barH = Math.max(5, 15 * sc);
        var bx = w * 0.5 - ep.width * 0.48;
        var bw = ep.width * 0.96;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
        ctx.fillRect(bx - 2, ep.y - barH - 3, bw + 4, barH + 6);
        var swG = ctx.createLinearGradient(bx, ep.y - barH, bx, ep.y);
        swG.addColorStop(0, '#ffe4e6');
        swG.addColorStop(0.4, '#f43f5e');
        swG.addColorStop(1, '#9f1239');
        ctx.fillStyle = swG;
        ctx.fillRect(bx, ep.y - barH, bw, barH);
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, ep.y - barH, bw, barH);
        if (sc > 0.35) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 - 10 * sc, ep.y - barH - 6 * sc);
          ctx.lineTo(w * 0.5, ep.y - barH - 16 * sc);
          ctx.lineTo(w * 0.5 + 10 * sc, ep.y - barH - 6 * sc);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Shockwave Rings
    for (var rIdx = 0; rIdx < game.rings.length; rIdx++) {
      var rg = game.rings[rIdx];
      var rp = rg.life / rg.maxLife;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, 16 + rp * 50, 8 + rp * 20, 0, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color + ((1 - rp) * 0.85).toFixed(2) + ')';
      ctx.lineWidth = Math.max(1, 2.8 * (1 - rp));
      ctx.stroke();
    }

    // Glass Prism Player Craft
    var blinkSkip = game.invulnTimer > 0 && Math.floor(game.invulnTimer * 18) % 2 === 1;
    if (!blinkSkip) {
      var sp = ARCADE_RULES.projectHighwayPoint(game.shipLane, 0, w, h);
      var jumpPx = game.jump.height * 165;
      var shScale = Math.max(0.42, 1 - game.jump.height * 0.9);
      ctx.fillStyle = isOd ? 'rgba(244, 114, 182, 0.32)' : 'rgba(34, 211, 238, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y + 4, 27 * shScale, 8.5 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sp.x, sp.y - 14 - jumpPx);
      ctx.rotate(game.shipTilt);
      ctx.scale(game.jump.scaleX, game.jump.scaleY);

      // Smooth thruster flame ribbon behind ship
      var flameLen = 18 + sb * 12 + (isOd ? 10 : 0);
      var flameG = ctx.createLinearGradient(0, 8, 0, 8 + flameLen);
      flameG.addColorStop(0, isOd ? 'rgba(254, 240, 138, 0.9)' : 'rgba(103, 232, 249, 0.85)');
      flameG.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = flameG;
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.lineTo(0, 9 + flameLen);
      ctx.lineTo(6, 9);
      ctx.closePath();
      ctx.fill();

      if (isOd) {
        ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
        ctx.beginPath();
        ctx.moveTo(-40, 14);
        ctx.lineTo(-12, -16);
        ctx.lineTo(-10, 12);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(40, 14);
        ctx.lineTo(12, -16);
        ctx.lineTo(10, 12);
        ctx.closePath();
        ctx.fill();
      }

      // Left translucent glass wing
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(-26, 16);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fillStyle = game.flashTimer > 0 ? '#ffffff' : 'rgba(34, 211, 238, 0.65)';
      ctx.fill();

      // Right translucent glass wing
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(26, 16);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fillStyle = game.flashTimer > 0 ? '#ffffff' : (isOd ? 'rgba(236, 72, 153, 0.72)' : 'rgba(168, 85, 247, 0.7)');
      ctx.fill();

      // Specular highlight spine & outer rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(26, 16);
      ctx.lineTo(0, 7);
      ctx.lineTo(-26, 16);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(0, 7);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.stroke();

      // Glowing thruster core
      ctx.fillStyle = isOd ? '#fef08a' : '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, 9, 4.2 + sb * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pooled Glass Shard Particles
    for (var pi = 0; pi < PARTICLE_POOL_SIZE; pi++) {
      var pt = particlePool[pi];
      if (!pt.active) continue;
      var alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      var s = pt.size * (0.5 + 0.5 * alpha);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.75, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Floating Feedback Cues (Close Call / Overdrive)
    for (var fi = 0; fi < game.floatCues.length; fi++) {
      var fc = game.floatCues[fi];
      var fa = Math.max(0, 1 - fc.life / fc.maxLife);
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fc.color;
      ctx.fillText(fc.text, fc.x, fc.y - (fc.life * 44));
      ctx.restore();
    }

    ctx.restore();
  }

  function gameLoop(now) {
    if (game.mode === 'idle' || game.mode === 'paused' || game.mode === 'gameover') return;
    var rawDt = (now - lastGameTime) / 1000;
    lastGameTime = now;
    var dt = Math.min(0.05, Math.max(0.001, rawDt));

    var elapsedSec = game.mode === 'playing' ? (now - game.startedAt) / 1000 : 0;
    var analysis = analyzeGameBeat(now, elapsedSec);
    var bass = analysis.bass;
    game.smoothBass += (bass - game.smoothBass) * Math.min(1, dt * 10);

    game.trauma = Math.max(0, game.trauma - dt * 1.9);
    game.flashTimer = Math.max(0, game.flashTimer - dt);

    // Hitstop freezes simulation physics briefly on impact while visuals/shake tick
    if (game.hitstopTimer > 0) {
      game.hitstopTimer = Math.max(0, game.hitstopTimer - dt);
      renderArcadeScene(bass, now);
      game.animFrame = requestAnimationFrame(gameLoop);
      return;
    }

    if (game.mode === 'title') {
      game.scrollPhase += dt * 0.34;
      game.shipLane = 1 + Math.sin(now * 0.0012) * 0.32;
      game.shipTilt = Math.cos(now * 0.0012) * 0.11;
      renderArcadeScene(bass, now);
      game.animFrame = requestAnimationFrame(gameLoop);
      return;
    }

    if (game.gameOverDelay > 0) {
      game.gameOverDelay -= dt;
      for (var gpIdx = 0; gpIdx < PARTICLE_POOL_SIZE; gpIdx++) {
        var gpt = particlePool[gpIdx];
        if (!gpt.active) continue;
        gpt.life += dt;
        if (gpt.life >= gpt.maxLife) gpt.active = false;
        else { gpt.x += gpt.vx * dt; gpt.y += gpt.vy * dt; gpt.vy += 320 * dt; gpt.rot += gpt.vrot * dt; }
      }
      renderArcadeScene(bass, now);
      if (game.gameOverDelay <= 0) finishArcadeGameOver();
      else game.animFrame = requestAnimationFrame(gameLoop);
      return;
    }

    if (audio && typeof audio.duration === 'number' && isFinite(audio.duration) && audio.duration >= 20) {
      game.songDurationSec = audio.duration;
    }
    var durSec = game.songDurationSec || 180;
    var songProgPct = ARCADE_RULES ? (ARCADE_RULES.computeSongProgress(elapsedSec, durSec) * 100) : 0;
    var trackProgFill = document.getElementById('gameTrackProgFill');
    if (trackProgFill) trackProgFill.style.width = songProgPct.toFixed(1) + '%';

    if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dt);
    if (game.overdriveTimer > 0) {
      game.overdriveTimer = Math.max(0, game.overdriveTimer - dt);
      if (game.overdriveTimer === 0) updateArcadeHud(false);
    }

    // Smooth Lane Glide, Banking Tilt & Jump Buffering
    var prevLanePos = game.shipLane;
    game.shipLane += (game.targetLane - game.shipLane) * Math.min(1, dt * 15);
    var laneVel = (game.shipLane - prevLanePos) / Math.max(0.001, dt);
    var desiredTilt = Math.max(-0.34, Math.min(0.34, laneVel * 0.065));
    game.shipTilt += (desiredTilt - game.shipTilt) * Math.min(1, dt * 16);
    if (game.jumpBuffer > 0) {
      game.jumpBuffer = Math.max(0, game.jumpBuffer - dt);
      if (game.jump.height <= 0.02 && game.jump.vy <= 0.01) triggerArcadeJump();
    }
    if (ARCADE_RULES) game.jump = ARCADE_RULES.stepJumpPhysics(game.jump, dt);

    var speed = ARCADE_RULES ? ARCADE_RULES.computeScrollSpeed(game.diff, elapsedSec, bass, game.overdriveTimer > 0, durSec) : 0.65;
    game.scrollPhase += dt * speed;

    if (analysis.beat && ARCADE_RULES) {
      var wave = ARCADE_RULES.generateWaveSpawn(game.diff, elapsedSec, analysis.heavy, game.lastSpawnLane, (elapsedSec - game.lastSweeperAt) >= 3.8, undefined, durSec);
      game.lastSpawnLane = wave.nextLane;
      if (wave.sweeperSpawned) game.lastSweeperAt = elapsedSec;
      for (var wi = 0; wi < wave.items.length; wi++) {
        game.entities.push(wave.items[wi]);
      }
      game.lastSpawn = now;
    }

    // Advance Highway Entities & Resolve Interactions
    var hudDirty = false;
    var hudPop = false;
    for (var i = game.entities.length - 1; i >= 0; i--) {
      var ent = game.entities[i];
      ent.z -= speed * dt;
      if (ent.type === 'orb' && game.overdriveTimer > 0 && ent.z < 0.25 && ent.z > -0.05) {
        ent.lane += (game.shipLane - ent.lane) * Math.min(1, dt * 10);
      }
      var outcome = ARCADE_RULES ? ARCADE_RULES.checkEntityInteraction(ent, game.shipLane, game.jump.height, game.overdriveTimer > 0) : null;
      if (outcome === 'collect') {
        var sp = ARCADE_RULES.projectHighwayPoint(ent.lane, 0, game.width, game.height);
        game.combo += 1;
        if (game.combo > game.maxCombo) game.maxCombo = game.combo;
        game.orbsCaught += 1;
        var mult = ARCADE_RULES.computeMultiplier(game.combo, game.overdriveTimer);
        game.score += 100 * mult;
        if (game.overdriveTimer <= 0) {
          game.overdriveCharge += 1;
          if (game.overdriveCharge >= 12) {
            game.overdriveCharge = 0;
            game.overdriveTimer = 6.0;
            playArcadeSfx('overdrive', game.combo);
            addFloatCue(t('overdriveReady'), sp.x, sp.y - 36, '#f472b6');
            spawnGlassBurst(sp.x, sp.y - 20, '#f472b6', 18);
          } else {
            playArcadeSfx('orb', game.combo);
          }
        } else {
          playArcadeSfx('orb', game.combo);
        }
        game.rings.push({ x: sp.x, y: sp.y, color: 'rgba(103,232,249,', life: 0, maxLife: 0.32 });
        spawnGlassBurst(sp.x, sp.y - 16, '#67e8f9', 8);
        game.entities.splice(i, 1);
        hudDirty = true;
        hudPop = true;
        continue;
      }
      if (outcome === 'close_call' && !ent.cleared) {
        ent.cleared = true;
        var cp = ARCADE_RULES.projectHighwayPoint(game.shipLane, 0, game.width, game.height);
        var cMult = ARCADE_RULES.computeMultiplier(game.combo, game.overdriveTimer);
        game.score += 75 * cMult;
        addFloatCue(t('closeCall'), cp.x, cp.y - 44, '#67e8f9');
        hudDirty = true;
        hudPop = true;
      } else if (outcome === 'hit') {
        game.entities.splice(i, 1);
        if (game.invulnTimer <= 0) {
          var hp = ARCADE_RULES.projectHighwayPoint(game.shipLane, 0, game.width, game.height);
          game.shields = Math.max(0, game.shields - 1);
          game.combo = 0;
          game.overdriveCharge = 0;
          game.overdriveTimer = 0;
          game.invulnTimer = 1.15;
          game.hitstopTimer = 0.055;
          game.flashTimer = 0.07;
          game.trauma = Math.min(1, game.trauma + 0.72);
          playArcadeSfx('hit', 0);
          haptic('heavy');
          spawnGlassBurst(hp.x, hp.y - 14, '#f43f5e', 24);
          game.rings.push({ x: hp.x, y: hp.y, color: 'rgba(244,63,94,', life: 0, maxLife: 0.4 });
          hudDirty = true;
          if (game.shields <= 0) {
            game.gameOverDelay = 0.48;
            break;
          }
        }
        continue;
      }
      if (ent.z < -0.18) {
        if (ent.type === 'orb') {
          if (game.combo > 0) { game.combo = 0; hudDirty = true; }
        }
        game.entities.splice(i, 1);
      }
    }

    if (hudDirty) updateArcadeHud(hudPop);
    else if (game.overdriveTimer > 0) {
      var odEl = document.getElementById('gameOdBar');
      if (odEl) odEl.style.width = Math.max(0, (game.overdriveTimer / 6.0) * 100).toFixed(1) + '%';
    }

    for (var r = game.rings.length - 1; r >= 0; r--) {
      game.rings[r].life += dt;
      if (game.rings[r].life >= game.rings[r].maxLife) game.rings.splice(r, 1);
    }
    for (var fcIdx = game.floatCues.length - 1; fcIdx >= 0; fcIdx--) {
      game.floatCues[fcIdx].life += dt;
      if (game.floatCues[fcIdx].life >= game.floatCues[fcIdx].maxLife) game.floatCues.splice(fcIdx, 1);
    }
    for (var p = 0; p < PARTICLE_POOL_SIZE; p++) {
      var pt = particlePool[p];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) pt.active = false;
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.rot += pt.vrot * dt;
      }
    }

    renderArcadeScene(bass, now);
    game.animFrame = requestAnimationFrame(gameLoop);
  }

  function bindArcadeControlBtn(btnId, onPress) {
    var btnEl = document.getElementById(btnId);
    if (!btnEl) return;
    btnEl.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      e.preventDefault();
      btnEl.classList.add('pressed');
      onPress();
    });
    function releaseBtn() { btnEl.classList.remove('pressed'); }
    btnEl.addEventListener('pointerup', releaseBtn);
    btnEl.addEventListener('pointercancel', releaseBtn);
    btnEl.addEventListener('pointerleave', releaseBtn);
  }
  bindArcadeControlBtn('gameLeftBtn', function () { steerArcadeLane(-1, false); });
  bindArcadeControlBtn('gameRightBtn', function () { steerArcadeLane(1, false); });
  bindArcadeControlBtn('gameJumpBtn', triggerArcadeJump);

  document.addEventListener('keydown', function (e) {
    if (game.mode === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        beginArcadeRun(false);
      } else if (e.key === 'Escape') {
        exitRhythmGame();
      }
      return;
    }
    if (game.mode !== 'playing' && game.mode !== 'paused') return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      e.preventDefault();
      if (game.mode === 'playing') pauseRhythmGame();
      else if (game.mode === 'paused') resumeRhythmGame();
      return;
    }
    if (game.mode !== 'playing') return;
    if (arcadeHeldKeys.has(e.code || e.key)) return;
    arcadeHeldKeys.add(e.code || e.key);
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steerArcadeLane(-1, false);
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steerArcadeLane(1, false);
    else if (e.key === '1') steerArcadeLane(0, true);
    else if (e.key === '2') steerArcadeLane(1, true);
    else if (e.key === '3') steerArcadeLane(2, true);
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      triggerArcadeJump();
    } else if (e.key === 'm' || e.key === 'M') {
      document.getElementById('gameMuteBtn').click();
    } else if (e.key === 'r' || e.key === 'R') {
      beginArcadeRun(true);
    }
  });
  document.addEventListener('keyup', function (e) {
    arcadeHeldKeys.delete(e.code || e.key);
    if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && game.jump.vy > 0.6) {
      game.jump.vy *= 0.55;
    }
  });
  window.addEventListener('blur', function () {
    arcadeHeldKeys.clear();
    document.querySelectorAll('.game-steer-btn.pressed, .game-jump-pad.pressed').forEach(function (b) { b.classList.remove('pressed'); });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      arcadeHeldKeys.clear();
      document.querySelectorAll('.game-steer-btn.pressed, .game-jump-pad.pressed').forEach(function (b) { b.classList.remove('pressed'); });
    }
  });

  document.querySelectorAll('.game-diff-btn').forEach(function (btnEl) {
    btnEl.addEventListener('click', function () {
      game.diff = btnEl.getAttribute('data-diff') || 'arcade';
      safeStore.set('gm_arcade_diff', game.diff);
      syncArcadeModalsAndHud();
    });
  });
  document.getElementById('openGameBtn').addEventListener('click', openArcadeTitleScreen);
  document.getElementById('gameStartBtn').addEventListener('click', function () { beginArcadeRun(false); });
  document.getElementById('gameTitleExitBtn').addEventListener('click', exitRhythmGame);
  document.getElementById('gamePauseBtn').addEventListener('click', function (e) { e.currentTarget.blur(); pauseRhythmGame(); });
  document.getElementById('gameMuteBtn').addEventListener('click', function (e) {
    e.currentTarget.blur();
    game.mutedSfx = !game.mutedSfx;
    safeStore.set('gm_arcade_mute', String(game.mutedSfx));
    syncArcadeModalsAndHud();
  });
  document.getElementById('gameResumeBtn').addEventListener('click', resumeRhythmGame);
  document.getElementById('gameRestartBtn').addEventListener('click', function () { beginArcadeRun(true); });
  document.getElementById('gameExitBtn').addEventListener('click', exitRhythmGame);
  document.getElementById('gameRetryBtn').addEventListener('click', function () { beginArcadeRun(true); });
  document.getElementById('gameModeTitleBtn').addEventListener('click', function () {
    setGameBodyState('title');
    updateArcadeHud(false);
    syncArcadeModalsAndHud();
  });
  document.getElementById('gameOverExitBtn').addEventListener('click', exitRhythmGame);

  // Testability hook for deterministic unit/browser state checks & ?autostart=1
  window.__groveArcade = {
    getState: function () { return game; },
    triggerDamage: function () {
      if (game.mode !== 'playing') return;
      game.invulnTimer = 0;
      game.shields = Math.max(0, game.shields - 1);
      game.combo = 0;
      updateArcadeHud(false);
      if (game.shields <= 0) finishArcadeGameOver();
    }
  };
  window.__groveDebug = {
    getState: function () {
      return {
        channelChecked: state.channelChecked,
        isMember: state.isMember,
        playerOpen: state.playerOpen,
        isPlaying: state.isPlaying,
        activeTab: state.activeTab,
        songsCount: (state.songs || []).length,
        dragging: Boolean(fullPlayerEl && fullPlayerEl.classList.contains('dragging')),
        springAnim: Boolean(fullPlayerEl && fullPlayerEl.classList.contains('spring-anim')),
        fpSliding: Boolean(fullPlayerEl && fullPlayerEl.classList.contains('fp-sliding'))
      };
    },
    openFullPlayer: function () { openFullPlayer(); },
    closeFullPlayer: function () { closeFullPlayer(); },
    verifyMembership: function (opts) { return verifyMembershipAndBoot(opts); }
  };

  /* Favorites + Cloud Sync + Undo */
  function saveFavoritesLocal() {
    safeStore.set('gm_favorites', JSON.stringify(state.favorites));
  }
  async function syncFavoritesToCloud(force) {
    if (!state.isMember && !state.isAdmin) return;
    var uidStr = String(currentUserId || '');
    if (!force && uidStr && state.favoritesSyncedUid === uidStr) return;
    try {
      var songIds = (Array.isArray(state.favorites) ? state.favorites : []).map(function (s) { return s && s.id; }).filter(Boolean);
      var res = await fetch('/api/app/favorites/sync', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ songIds: songIds })
      });
      if (!res.ok) return;
      var d = await res.json().catch(function () { return null; });
      if (d && d.ok && Array.isArray(d.favorites)) {
        state.favorites = d.favorites;
        state.favoritesSyncedUid = uidStr || 'member';
        saveFavoritesLocal();
        updateFavoriteButtonsForSong(state.currentSong);
        renderFavoritesTab();
        if (state.openPlaylistId) renderPlaylistDetail();
      }
    } catch (e) {}
  }
  async function syncFavoriteToggleServer(song, liked) {
    if (!song || !song.id || (!state.isMember && !state.isAdmin)) return;
    try {
      await fetch('/api/app/favorites/toggle', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ songId: song.id, liked: Boolean(liked) })
      });
    } catch (e) {}
  }
  function toggleFavorite(song) {
    if (!song) return;
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { toggleFavorite(song); });
      return;
    }
    var existingIdx = state.favorites.findIndex(function (f) { return isSameSong(f, song); });
    haptic('light');
    if (existingIdx !== -1) {
      var removed = state.favorites[existingIdx];
      state.favorites.splice(existingIdx, 1);
      saveFavoritesLocal();
      syncFavoriteToggleServer(song, false);
      showToast(t('removedFav'), '🤍', function () {
        if (!isSongFav(removed)) {
          state.favorites.splice(Math.min(existingIdx, state.favorites.length), 0, removed);
          saveFavoritesLocal();
          syncFavoriteToggleServer(removed, true);
          updateFavoriteButtonsForSong(state.currentSong);
          renderFavoritesTab();
          if (state.openPlaylistId) renderPlaylistDetail();
        }
      });
    } else {
      state.favorites.unshift(song);
      saveFavoritesLocal();
      syncFavoriteToggleServer(song, true);
      emitListeningEvent(song, 'favorite', {});
      showToast(t('addedFav'), '❤️');
    }
    updateFavoriteButtonsForSong(state.currentSong);
    renderFavoritesTab();
    if (state.openPlaylistId) renderPlaylistDetail();
  }
  (function bindPlayerFavButton() {
    var favBtn = document.getElementById('playerFavToggle');
    var lastFavTrigger = 0;
    var pDownX = 0, pDownY = 0, pActive = false;
    function fireFavToggle() {
      var now = performance.now();
      if (now - lastFavTrigger < 220) return;
      lastFavTrigger = now;
      if (state.currentSong) toggleFavorite(state.currentSong);
    }
    favBtn.addEventListener('pointerdown', function (e) {
      pDownX = e.clientX;
      pDownY = e.clientY;
      pActive = true;
    });
    favBtn.addEventListener('pointerup', function (e) {
      if (!pActive) return;
      pActive = false;
      if (Math.hypot(e.clientX - pDownX, e.clientY - pDownY) < 16) {
        fireFavToggle();
      }
    });
    favBtn.addEventListener('pointercancel', function () { pActive = false; });
    favBtn.addEventListener('click', fireFavToggle);
  })();

  function getSortedFavorites(ignoreQuery) {
    var base = sectionSortRules ? sectionSortRules.sortSongsList(state.favorites, state.favSort) : state.favorites.slice();
    if (ignoreQuery || !state.query || !state.query.trim()) return base;
    return base.filter(function (s) { return songMatchesQuery(s, state.query); });
  }
  function renderFavoritesTab() {
    var c = document.getElementById('favSongList');
    c.innerHTML = '';
    if (state.favorites.length === 0) {
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:44px 16px;font-size:14px;">' + t('noFavs') + '</div>';
      return;
    }
    var list = getSortedFavorites(false);
    if (list.length === 0) {
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:44px 16px;font-size:14px;">' + t('noSongs') + '</div>';
      return;
    }
    list.forEach(function (s, idx) {
      c.appendChild(createSongElement(s, {
        itemIndex: idx,
        onPlay: function (track) { playSong(track, { queueList: list, sectionSource: 'favorites' }); }
      }));
    });
    if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
  }
  var favShuffleBtnEl = document.getElementById('favShuffleBtn');
  if (favShuffleBtnEl) {
    favShuffleBtnEl.addEventListener('click', function () {
      var list = getSortedFavorites(false);
      shuffleSectionPool(list.length > 0 ? list : getSortedFavorites(true), 'noFavs', 'favorites');
    });
  }

  /* My Songs Tab, Daily Quota & Bot Upload Flow */
  function formatMySongsQuotaLabel(quota) {
    var q = quota || state.mySongsQuota || {};
    if (state.isAdmin || q.isAdmin) return t('mySongsQuotaUnlimited');
    var used = Math.max(0, Number(q.used) || 0);
    var limit = Math.max(1, Number(q.limit) || 10);
    return used + '/' + limit;
  }
  function updateMySongsQuotaBadges() {
    var label = formatMySongsQuotaLabel(state.mySongsQuota);
    var b1 = document.getElementById('mySongsEmptyQuota');
    var b2 = document.getElementById('mySongsQuotaBadge');
    if (b1) b1.textContent = label;
    if (b2) b2.textContent = label;
  }
  function getSortedMySongs(ignoreQuery) {
    var allMy = Array.isArray(state.mySongs) ? state.mySongs : [];
    var base = sectionSortRules ? sectionSortRules.sortSongsList(allMy, state.mySongsSort) : allMy.slice();
    if (ignoreQuery || !state.query || !state.query.trim()) return base;
    return base.filter(function (s) { return songMatchesQuery(s, state.query); });
  }
  function renderMySongsTab() {
    updateMySongsQuotaBadges();
    var emptyEl = document.getElementById('mySongsEmptyState');
    var activeEl = document.getElementById('mySongsActiveState');
    var listEl = document.getElementById('mySongsList');
    if (!emptyEl || !activeEl || !listEl) return;
    var allMy = Array.isArray(state.mySongs) ? state.mySongs : [];
    if (allMy.length === 0) {
      if (!state.mySongsLoaded) {
        // Initial fetch still in flight: keep empty screen hidden to avoid flash
        emptyEl.style.display = 'none';
        activeEl.style.display = 'none';
        return;
      }
      emptyEl.style.display = 'flex';
      activeEl.style.display = 'none';
      if (listEl.innerHTML !== '') listEl.innerHTML = '';
      if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      return;
    }
    emptyEl.style.display = 'none';
    activeEl.style.display = 'block';
    var visible = getSortedMySongs(false);
    if (visible.length === 0) {
      listEl.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:40px 16px;font-size:14px;">' + t('noSongs') + '</div>';
      if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      return;
    }

    // In-place DOM reconciliation: reuse existing song nodes so background updates
    // never flash, wipe, or reload cover images.
    var existingById = new Map();
    Array.from(listEl.children).forEach(function (el) {
      if (el.classList && el.classList.contains('song-item') && el.dataset && el.dataset.id) {
        var keyId = String(el.dataset.id);
        if (!existingById.has(keyId)) existingById.set(keyId, el);
        else el.remove();
      } else {
        el.remove();
      }
    });
    var targetNodes = [];
    var targetSet = new Set();
    for (var i = 0; i < visible.length; i++) {
      var track = visible[i];
      var tid = String(track.id);
      var existingEl = existingById.get(tid);
      var sig = String(track.title || '') + '|' + String(track.artist || '');
      if (existingEl && existingEl.dataset.songSig === sig) {
        var isPlayingNow = Boolean(state.currentSong && String(state.currentSong.id) === tid);
        existingEl.classList.toggle('playing', isPlayingNow);
        var favBtn = existingEl.querySelector('.song-fav-btn');
        if (favBtn) {
          var isLikedNow = isSongFav(track.id);
          favBtn.classList.toggle('liked', isLikedNow);
          favBtn.innerHTML = heartSvg(isLikedNow);
        }
        targetNodes.push(existingEl);
        targetSet.add(existingEl);
      } else {
        var freshEl = createSongElement(track, {
          itemIndex: i,
          onPlay: function (tItem) { playSong(tItem, { queueList: getSortedMySongs(false), sectionSource: 'mysongs' }); }
        });
        freshEl.dataset.songSig = sig;
        targetNodes.push(freshEl);
        targetSet.add(freshEl);
      }
    }
    Array.from(listEl.children).forEach(function (ch) {
      if (!targetSet.has(ch)) ch.remove();
    });
    for (var j = 0; j < targetNodes.length; j++) {
      var node = targetNodes[j];
      var currentAtPos = listEl.children[j];
      if (currentAtPos !== node) {
        listEl.insertBefore(node, currentAtPos || null);
      }
    }
    if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
  }
  var _lastMySongsNetworkSyncAt = 0;
  async function fetchMySongs(opts) {
    var forceNet = Boolean(opts && opts.forceNetwork);
    var silent = Boolean(opts && opts.silent);
    if (state.mySongsLoading) return;
    currentUserId = resolveClientUserId();
    // Hydrate from synchronous snapshot if state is still empty (or uid resolved late)
    if (!state.mySongsLoaded || _mySongsHydratedUid !== String(currentUserId || 'guest')) {
      hydrateMySongsSnapshotSync();
    }
    var myKey = 'mysongs:' + String(currentUserId || 'guest');
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    state.mySongsLoading = true;
    try {
      // Seed quickly from CacheStorage if not yet loaded
      if (!state.mySongsLoaded) {
        var cachedD = await smartCacheReadJson(myKey, 0);
        if (cachedD && cachedD.ok && Array.isArray(cachedD.songs)) {
          state.mySongs = cachedD.songs;
          if (cachedD.quota) state.mySongsQuota = cachedD.quota;
          state.mySongsLoaded = true;
          saveMySongsSnapshotSync();
          renderMySongsTab();
        }
      }
      // Background network update (stale-while-revalidate): always keeps songs up-to-date
      // silently without flashing the UI, throttled only within 3s unless forced.
      var nowMs = Date.now();
      if (!forceNet && state.mySongsLoaded && (nowMs - _lastMySongsNetworkSyncAt) < 3000) {
        return;
      }
      var u = '/api/app/mysongs?userId=' + encodeURIComponent(currentUserId) +
        (currentUserSig ? ('&sig=' + encodeURIComponent(currentUserSig)) : '') +
        (initStr ? ('&initData=' + encodeURIComponent(initStr)) : '');
      var res = await fetch(u, { cache: 'no-store', headers: buildAuthHeaders() });
      if (res.status === 403) {
        var errMy = await res.json().catch(function () { return null; });
        if (handleApiMembershipDenied(res, errMy)) return;
      }
      if (!res.ok) return;
      var d = await res.json();
      if (d && d.ok) {
        _lastMySongsNetworkSyncAt = Date.now();
        var nextSongs = Array.isArray(d.songs) ? d.songs : state.mySongs;
        var prevJson = JSON.stringify(state.mySongs || []);
        var nextJson = JSON.stringify(nextSongs || []);
        var songsChanged = prevJson !== nextJson;
        var wasLoaded = state.mySongsLoaded;
        state.mySongs = nextSongs;
        if (d.quota) state.mySongsQuota = d.quota;
        state.mySongsLoaded = true;
        smartCacheWriteJson(myKey, d);
        saveMySongsSnapshotSync();
        if (!wasLoaded || songsChanged || !silent) {
          renderMySongsTab();
        } else {
          updateMySongsQuotaBadges();
        }
      }
    } catch (e) {
    } finally {
      state.mySongsLoading = false;
    }
  }
  function showMySongsTelegramFallback(botUrl) {
    if (document.getElementById('mySongsTelegramFallback')) return;
    var lang = String(state.lang || 'fa').toLowerCase().split('-')[0];
    var copyByLang = {
      fa: { title: 'چت ربات باز نشد؟', desc: 'یکی از روش‌های زیر را برای باز کردن چت Grove Music امتحان کنید.', app: 'باز کردن با تلگرام', link: 'باز کردن لینک ربات', close: 'بستن' },
      en: { title: 'Bot chat did not open?', desc: 'Try one of these links to open the Grove Music bot chat.', app: 'Open with Telegram', link: 'Open bot link', close: 'Close' },
      ru: { title: 'Чат с ботом не открылся?', desc: 'Попробуйте один из способов открыть чат Grove Music.', app: 'Открыть в Telegram', link: 'Открыть ссылку бота', close: 'Закрыть' },
      ar: { title: 'لم تُفتح محادثة البوت؟', desc: 'جرّب إحدى الطريقتين لفتح محادثة Grove Music.', app: 'فتح عبر تيليجرام', link: 'فتح رابط البوت', close: 'إغلاق' }
    };
    var copy = copyByLang[lang] || copyByLang.en;
    var panel = document.createElement('div');
    panel.id = 'mySongsTelegramFallback';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-live', 'polite');
    panel.style.cssText = 'position:fixed;left:14px;right:14px;bottom:calc(var(--safe-bottom, 0px) + 18px);z-index:10020;padding:16px;border-radius:18px;background:rgba(16,20,34,.98);border:1px solid rgba(255,255,255,.18);box-shadow:0 14px 42px rgba(0,0,0,.58);color:#fff;font-family:inherit;direction:' + (lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr') + ';';
    var title = document.createElement('div');
    title.textContent = copy.title;
    title.style.cssText = 'font-size:14px;font-weight:800;margin:0 28px 6px 0;';
    var desc = document.createElement('div');
    desc.textContent = copy.desc;
    desc.style.cssText = 'font-size:12px;line-height:1.6;color:rgba(255,255,255,.7);margin-bottom:12px;';
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
    var appLink = document.createElement('a');
    appLink.href = 'tg://resolve?domain=grovemusicbot&start=mysongs';
    appLink.target = '_blank';
    appLink.rel = 'noopener noreferrer';
    appLink.textContent = copy.app;
    appLink.style.cssText = 'flex:1 1 130px;min-height:42px;display:flex;align-items:center;justify-content:center;padding:8px 12px;border-radius:12px;background:#3288f5;color:#fff;text-decoration:none;font-size:12px;font-weight:800;';
    var webLink = document.createElement('a');
    webLink.href = botUrl;
    webLink.target = '_blank';
    webLink.rel = 'noopener noreferrer';
    webLink.textContent = copy.link;
    webLink.style.cssText = 'flex:1 1 130px;min-height:42px;display:flex;align-items:center;justify-content:center;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14);color:#fff;text-decoration:none;font-size:12px;font-weight:800;';
    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', copy.close);
    close.style.cssText = 'position:absolute;top:8px;right:10px;width:30px;height:30px;border:0;border-radius:9px;background:rgba(255,255,255,.08);color:#fff;font-size:22px;line-height:1;cursor:pointer;';
    close.addEventListener('click', function () { panel.remove(); });
    actions.appendChild(appLink);
    actions.appendChild(webLink);
    panel.appendChild(title);
    panel.appendChild(desc);
    panel.appendChild(actions);
    panel.appendChild(close);
    document.body.appendChild(panel);
  }

  function triggerMySongsUpload() {
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { triggerMySongsUpload(); });
      return;
    }
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr && !hasPreviewFlag) {
      showToast(t('mySongsStartErr'), '⚠️');
      return;
    }

    var q = state.mySongsQuota || {};
    if (!state.isAdmin && !q.isAdmin && typeof q.remaining === 'number' && q.remaining <= 0) {
      showToast(t('mySongsQuotaExceeded'), '⚠️');
      return;
    }

    // Keep Telegram's native WebApp bridge as the first choice (official clients).
    // Some alternative clients expose an incomplete bridge or silently ignore
    // openTelegramLink, so we also provide a real user-tappable deep-link fallback.
    var botUrl = 'https://t.me/grovemusicbot?start=mysongs';
    haptic('medium');
    var navigationDetected = false;
    var fallbackTimer = null;
    function markNavigationAway() {
      navigationDetected = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('blur', markNavigationAway);
      window.removeEventListener('pagehide', markNavigationAway);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') markNavigationAway();
    }
    window.addEventListener('blur', markNavigationAway, { once: true });
    window.addEventListener('pagehide', markNavigationAway, { once: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    var openedWithBridge = false;
    if (TG && typeof TG.openTelegramLink === 'function') {
      try {
        TG.openTelegramLink(botUrl);
        openedWithBridge = true;
      } catch (e) {}
    }

    // If the client has no Telegram bridge method, try a normal HTTPS anchor
    // click from the original user gesture so Android/iOS can route the link.
    if (!openedWithBridge) {
      try {
        var directLink = document.createElement('a');
        directLink.href = botUrl;
        directLink.target = '_blank';
        directLink.rel = 'noopener noreferrer';
        directLink.style.display = 'none';
        document.body.appendChild(directLink);
        directLink.click();
        setTimeout(function () { if (directLink.parentNode) directLink.remove(); }, 1200);
      } catch (e) {}
    }

    // Do not fire a second automatic navigation (which could open two chats).
    // If the app stayed in the foreground, expose two explicit fallback links.
    fallbackTimer = setTimeout(function () {
      if (!navigationDetected) showMySongsTelegramFallback(botUrl);
      window.removeEventListener('blur', markNavigationAway);
      window.removeEventListener('pagehide', markNavigationAway);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }, 1600);
  }
  var myCenterAddEl = document.getElementById('mySongsCenterAddBtn');
  if (myCenterAddEl) myCenterAddEl.addEventListener('click', triggerMySongsUpload);
  var myTopAddEl = document.getElementById('mySongsTopAddBtn');
  if (myTopAddEl) myTopAddEl.addEventListener('click', triggerMySongsUpload);
  var mySongsShuffleEl = document.getElementById('mySongsShuffleBtn');
  if (mySongsShuffleEl) {
    mySongsShuffleEl.addEventListener('click', function () {
      var list = getSortedMySongs(false);
      shuffleSectionPool(list.length > 0 ? list : getSortedMySongs(true), 'mySongsEmptyTitle', 'mysongs');
    });
  }

  /* Cloud Playlists Grid + Discovery + Public Sharing + Daily Mix */
  function savePlaylistsLocal() {
    safeStore.set('gm_playlists', JSON.stringify(state.playlists));
  }
  function buildPlaylistDeepLink(shareToken) {
    return 'https://t.me/grovemusicbot?startapp=playlist_' + encodeURIComponent(String(shareToken || ''));
  }
  async function syncPlaylistsToCloud(force) {
    if (!state.isMember && !state.isAdmin) return;
    var uidStr = String(currentUserId || '');
    if (!force && uidStr && state.playlistsSyncedUid === uidStr) return;
    try {
      var res = await fetch('/api/app/playlists/sync', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ playlists: Array.isArray(state.playlists) ? state.playlists : [] })
      });
      if (res.status === 403) {
        var err = await res.json().catch(function () { return null; });
        handleApiMembershipDenied(res, err);
        return;
      }
      if (!res.ok) return;
      var d = await res.json().catch(function () { return null; });
      if (d && d.ok && Array.isArray(d.playlists)) {
        var prevOpenId = state.openPlaylistId;
        state.playlists = d.playlists;
        state.playlistsSyncedUid = uidStr || 'member';
        savePlaylistsLocal();
        renderPlaylistsTab();
        if (prevOpenId) {
          var matched = state.playlists.find(function (p) { return String(p.id) === String(prevOpenId) || String(p.clientRef) === String(prevOpenId); });
          if (matched) state.openPlaylistId = matched.id;
          renderPlaylistDetail();
        }
      }
    } catch (e) {}
  }

  var plToggleCreateBtn = document.getElementById('plToggleCreateBtn');
  var plInputRow = document.getElementById('plInputRow');
  var plCancelCreateBtn = document.getElementById('plCancelCreateBtn');
  var plNewInput = document.getElementById('plNewInput');
  var plCreateBtn = document.getElementById('plCreateBtn');

  function openPlaylistCreateBar() {
    if (!plInputRow) return;
    plInputRow.style.display = 'flex';
    if (plToggleCreateBtn) {
      plToggleCreateBtn.style.display = 'none';
      plToggleCreateBtn.setAttribute('aria-expanded', 'true');
    }
    if (plNewInput) {
      plNewInput.value = '';
      setTimeout(function () { try { plNewInput.focus(); } catch (e) {} }, 60);
    }
    if (plCreateBtn) plCreateBtn.classList.remove('active');
  }

  function closePlaylistCreateBar() {
    if (!plInputRow) return;
    plInputRow.style.display = 'none';
    if (plToggleCreateBtn) {
      plToggleCreateBtn.style.display = 'inline-flex';
      plToggleCreateBtn.setAttribute('aria-expanded', 'false');
    }
    if (plNewInput) {
      plNewInput.value = '';
      try { plNewInput.blur(); } catch (e) {}
    }
    if (plCreateBtn) plCreateBtn.classList.remove('active');
  }

  if (plToggleCreateBtn) plToggleCreateBtn.addEventListener('click', openPlaylistCreateBar);
  if (plCancelCreateBtn) plCancelCreateBtn.addEventListener('click', closePlaylistCreateBar);

  if (plNewInput) {
    plNewInput.addEventListener('input', function () {
      if (plCreateBtn) plCreateBtn.classList.toggle('active', plNewInput.value.trim().length > 0);
    });
    plNewInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (plCreateBtn && plCreateBtn.classList.contains('active')) plCreateBtn.click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePlaylistCreateBar();
      }
    });
  }

  async function createCloudPlaylist(name, initialSongs) {
    var cleanName = String(name || '').trim();
    if (!cleanName) return null;
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { createCloudPlaylist(cleanName, initialSongs); });
      return null;
    }
    try {
      var res = await fetch('/api/app/playlists/create', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: cleanName,
          songIds: Array.isArray(initialSongs) ? initialSongs.map(function (s) { return s.id; }).filter(Boolean) : []
        })
      });
      var d = await res.json().catch(function () { return null; });
      if (res.status === 403 && handleApiMembershipDenied(res, d, function () { createCloudPlaylist(cleanName, initialSongs); })) return null;
      if (res.ok && d && d.ok && d.playlist) {
        state.playlists.unshift(d.playlist);
        savePlaylistsLocal();
        renderPlaylistsTab();
        return d.playlist;
      }
    } catch (e) {}
    var localPl = { id: 'pl_' + Date.now(), name: cleanName, visibility: 'private', shareToken: '', songs: Array.isArray(initialSongs) ? initialSongs.slice() : [] };
    state.playlists.unshift(localPl);
    savePlaylistsLocal();
    renderPlaylistsTab();
    return localPl;
  }
  if (plCreateBtn) {
    plCreateBtn.addEventListener('click', async function () {
      var name = plNewInput ? plNewInput.value.trim() : '';
      if (!name) return;
      closePlaylistCreateBar();
      if (!state.isMember && !state.isAdmin) {
        openContextualGate('featureGateReason', function () {
          createCloudPlaylist(name, []).then(function (pl) {
            if (pl) showToast(t('plCreated'), '📑');
          });
        });
        return;
      }
      var created = await createCloudPlaylist(name, []);
      if (created) showToast(t('plCreated'), '📑');
    });
  }

  function enterPlaylistSelectMode(plId) {
    state.plSelectMode = true;
    document.body.classList.add('pl-select-mode');
    state.selectedPlaylists.clear();
    if (plId) state.selectedPlaylists.add(String(plId));
    haptic('medium');
    updatePlaylistSelectUI();
  }
  function exitPlaylistSelectMode() {
    state.plSelectMode = false;
    document.body.classList.remove('pl-select-mode');
    state.selectedPlaylists.clear();
    document.querySelectorAll('.pl-grid-card').forEach(function (card) {
      card.classList.remove('pl-selected');
      var chk = card.querySelector('.pl-card-check');
      if (chk) chk.classList.remove('checked');
    });
  }
  function togglePlaylistSelection(plId) {
    var id = String(plId);
    if (state.selectedPlaylists.has(id)) state.selectedPlaylists.delete(id);
    else state.selectedPlaylists.add(id);
    if (state.selectedPlaylists.size === 0) exitPlaylistSelectMode();
    else updatePlaylistSelectUI();
  }
  function updatePlaylistSelectUI() {
    var cnt = state.selectedPlaylists.size;
    var countEl = document.getElementById('plMsCount');
    if (countEl) countEl.textContent = t('selectedCount', { n: cnt });
    var renameBtn = document.getElementById('plMsRename');
    if (renameBtn) renameBtn.disabled = cnt !== 1;
    var firstIdx = state.playlists.findIndex(function (p) { return state.selectedPlaylists.has(String(p.id)); });
    var lastIdx = -1;
    for (var i = state.playlists.length - 1; i >= 0; i--) {
      if (state.selectedPlaylists.has(String(state.playlists[i].id))) { lastIdx = i; break; }
    }
    var prevBtn = document.getElementById('plMsMovePrev');
    var nextBtn = document.getElementById('plMsMoveNext');
    if (prevBtn) prevBtn.disabled = cnt === 0 || firstIdx <= 0;
    if (nextBtn) nextBtn.disabled = cnt === 0 || lastIdx === -1 || lastIdx >= state.playlists.length - 1;
    document.querySelectorAll('#playlistsContainer .pl-grid-card').forEach(function (card) {
      var id = String(card.dataset.plId || '');
      var isSel = state.selectedPlaylists.has(id);
      card.classList.toggle('pl-selected', isSel);
      var chk = card.querySelector('.pl-card-check');
      if (chk) chk.classList.toggle('checked', isSel);
    });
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
    savePlaylistsLocal();
    renderPlaylistsTab();
    updatePlaylistSelectUI();
  }

  async function updateCloudPlaylist(plId, patch) {
    try {
      var res = await fetch('/api/app/playlists/update', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(Object.assign({ id: plId }, patch || {}))
      });
      var d = await res.json().catch(function () { return null; });
      if (res.status === 403 && handleApiMembershipDenied(res, d)) return null;
      if (res.ok && d && d.ok && d.playlist) {
        var idx = state.playlists.findIndex(function (p) { return String(p.id) === String(plId); });
        if (idx !== -1) state.playlists[idx] = d.playlist;
        savePlaylistsLocal();
        renderPlaylistsTab();
        if (state.openPlaylistId === plId) renderPlaylistDetail();
        return d.playlist;
      }
    } catch (e) {}
    return null;
  }

  async function deleteCloudPlaylist(plId) {
    try {
      var res = await fetch('/api/app/playlists/delete', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id: plId })
      });
      var d = await res.json().catch(function () { return null; });
      if (res.status === 403 && handleApiMembershipDenied(res, d)) return false;
      return Boolean(res.ok && d && d.ok);
    } catch (e) {}
    return false;
  }

  document.getElementById('plMsCancel').addEventListener('click', exitPlaylistSelectMode);
  document.getElementById('plMsMovePrev').addEventListener('click', function () { moveSelectedPlaylists(-1); });
  document.getElementById('plMsMoveNext').addEventListener('click', function () { moveSelectedPlaylists(1); });
  document.getElementById('plMsRename').addEventListener('click', function () {
    if (state.selectedPlaylists.size !== 1) return;
    var targetId = Array.from(state.selectedPlaylists)[0];
    var pl = state.playlists.find(function (p) { return String(p.id) === String(targetId); });
    if (!pl) return;
    requireMemberOrGate('featureGateReason', function () {
      showPromptSheet(t('renamePlaylist'), pl.name, async function (newName) {
        pl.name = newName;
        savePlaylistsLocal();
        await updateCloudPlaylist(pl.id, { name: newName });
        showToast(t('plRenamed'), '✏️');
        exitPlaylistSelectMode();
        renderPlaylistsTab();
        if (state.openPlaylistId === pl.id) renderPlaylistDetail();
      });
    });
  });
  document.getElementById('plMsDelete').addEventListener('click', function () {
    if (state.selectedPlaylists.size === 0) return;
    var selIds = new Set(Array.from(state.selectedPlaylists));
    requireMemberOrGate('featureGateReason', function () {
      showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), async function () {
        var toDelete = Array.from(selIds);
        exitPlaylistSelectMode();
        state.playlists = state.playlists.filter(function (pl) { return !selIds.has(String(pl.id)); });
        savePlaylistsLocal();
        renderPlaylistsTab();
        for (var i = 0; i < toDelete.length; i++) {
          await deleteCloudPlaylist(toDelete[i]);
        }
        showToast(t('plDeleted'), '🗑');
        fetchDiscoverPlaylists();
      });
    });
  });

  function renderPlaylistsTab() {
    var c = document.getElementById('playlistsContainer');
    c.innerHTML = '';
    if (state.playlists.length === 0) {
      c.style.display = 'block';
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:40px 16px;font-size:14px;">' + t('noPlaylists') + '</div>';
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
      c.style.display = 'block';
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:40px 16px;font-size:14px;">' + t('noSongs') + '</div>';
      return;
    }
    c.style.display = 'grid';
    filtered.forEach(function (pl) {
      var card = document.createElement('div');
      var isSel = state.selectedPlaylists.has(String(pl.id));
      var isPub = pl.visibility === 'public';
      card.className = 'pl-grid-card' + (isSel ? ' pl-selected' : '');
      card.dataset.plId = String(pl.id);
      var glyph = String(pl.name || '♪').trim().slice(0, 1).toUpperCase() || '♪';
      var visLabel = t(isPub ? 'plPublic' : 'plPrivate');
      card.innerHTML =
        '<div class="pl-card-check' + (isSel ? ' checked' : '') + '">✓</div>' +
        '<div class="pl-card-art" style="background:' + getPlaylistGradient(pl.name) + ';">' + escapeHtmlLocal(glyph) + '</div>' +
        '<div><div class="pl-card-name">' + escapeHtmlLocal(pl.name) + '</div>' +
        '<div class="pl-card-count" style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;"><span>' + formatSongsCount(Array.isArray(pl.songs) ? pl.songs.length : 0) + '</span><span class="pl-vis-pill' + (isPub ? ' is-public' : '') + '">' + escapeHtmlLocal(visLabel) + '</span></div></div>';

      var pressTimer = null, isLongPress = false;
      function startPlPress() {
        isLongPress = false;
        clearTimeout(pressTimer);
        pressTimer = setTimeout(function () {
          isLongPress = true;
          enterPlaylistSelectMode(pl.id);
        }, 480);
      }
      function cancelPlPress() { clearTimeout(pressTimer); }
      card.addEventListener('pointerdown', startPlPress);
      card.addEventListener('pointerup', cancelPlPress);
      card.addEventListener('pointermove', cancelPlPress);
      card.addEventListener('pointercancel', cancelPlPress);

      card.addEventListener('click', function () {
        if (isLongPress) return;
        if (state.plSelectMode) {
          togglePlaylistSelection(pl.id);
          return;
        }
        openPlaylistDetail(pl.id);
      });
      c.appendChild(card);
    });
  }

  var playlistDetailCloseTimer = 0;
  function openPlaylistDetail(plId) {
    if (playlistDetailCloseTimer) { clearTimeout(playlistDetailCloseTimer); playlistDetailCloseTimer = 0; }
    state.openPlaylistId = plId;
    renderPlaylistDetail();
    if (state.openPlaylistId !== plId) return;
    var view = document.getElementById('playlistDetailView');
    view.style.display = 'flex';
    view.style.visibility = 'visible';
    view.inert = false;
    view.style.pointerEvents = 'auto';
    document.body.classList.add('pl-detail-open');
    // Force the off-screen start position to be committed before opening.
    view.classList.remove('open');
    void view.offsetWidth;
    requestAnimationFrame(function () { view.classList.add('open'); });
    view.setAttribute('aria-hidden', 'false');
    pushOverlay('playlistDetailView', closePlaylistDetail);
    if (typeof refreshAllScrubbers === 'function') requestAnimationFrame(refreshAllScrubbers);
  }
  function closePlaylistDetail() {
    state.openPlaylistId = null;
    var view = document.getElementById('playlistDetailView');
    document.body.classList.remove('pl-detail-open');
    view.classList.remove('open');
    view.setAttribute('aria-hidden', 'true');
    view.inert = true;
    view.style.pointerEvents = 'none';
    popOverlay('playlistDetailView');
    if (playlistDetailCloseTimer) clearTimeout(playlistDetailCloseTimer);
    playlistDetailCloseTimer = setTimeout(function () {
      if (!state.openPlaylistId) {
        view.style.display = 'none';
        view.style.visibility = 'hidden';
      }
      playlistDetailCloseTimer = 0;
    }, 320);
    // Restore the page's native vertical pan after the fixed playlist screen is
    // removed. Do not unlock while another registered overlay remains open.
    if (overlayStack.length === 0 && !state.playerOpen) {
      document.body.classList.remove('overlay-scroll-lock');
      document.body.style.removeProperty('overflow');
      document.documentElement.style.removeProperty('overflow');
      document.body.style.touchAction = 'pan-y';
    }
    requestAnimationFrame(function () {
      window.dispatchEvent(new Event('resize'));
      if (document.body.classList.contains('overlay-scroll-lock') && overlayStack.length === 0 && !state.playerOpen) {
        document.body.classList.remove('overlay-scroll-lock');
      }
    });
  }
  document.getElementById('plDetailBackBtn').addEventListener('click', closePlaylistDetail);

  function getSortedPlaylistSongs(pl, ignoreQuery) {
    var songs = (pl && Array.isArray(pl.songs)) ? pl.songs : [];
    var base = sectionSortRules ? sectionSortRules.sortSongsList(songs, state.plDetailSort) : songs.slice();
    if (ignoreQuery || !state.query || !state.query.trim()) return base;
    return base.filter(function (s) { return songMatchesQuery(s, state.query); });
  }

  function renderPlaylistDetail() {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl) { closePlaylistDetail(); return; }
    var isPub = pl.visibility === 'public';
    var currentUid = String(resolveClientUserId() || '').trim();
    var ownerIdStr = String(pl.owner_id || '').trim();
    var isOwner = !ownerIdStr || !currentUid || currentUid === 'guest' || ownerIdStr === currentUid || ownerIdStr === 'undefined';
    var settingsBtnEl = document.getElementById('plDetailSettingsBtn');
    if (settingsBtnEl) {
      settingsBtnEl.style.display = isOwner ? 'inline-flex' : 'none';
    }
    var glyph = String(pl.name || '♪').trim().slice(0, 1).toUpperCase() || '♪';
    document.getElementById('plDetailHeaderTitle').textContent = pl.name;
    document.getElementById('plDetailName').textContent = pl.name;
    document.getElementById('plDetailCount').textContent = formatSongsCount(pl.songs.length);
    var visBadge = document.getElementById('plDetailVisBadge');
    if (visBadge) {
      visBadge.className = 'pl-vis-pill' + (isPub ? ' is-public' : '');
      visBadge.textContent = t(isPub ? 'plPublic' : 'plPrivate');
    }
    var descEl = document.getElementById('plDetailDesc');
    if (descEl) {
      if (pl.description) {
        descEl.style.display = 'block';
        descEl.textContent = pl.description;
      } else {
        descEl.style.display = 'none';
        descEl.textContent = '';
      }
    }
    var menuToggleLbl = document.getElementById('plMenuToggleVisLabel');
    if (menuToggleLbl) menuToggleLbl.textContent = t(isPub ? 'makePrivate' : 'makePublic');
    var coverEl = document.getElementById('plDetailCover');
    coverEl.textContent = glyph;
    coverEl.style.background = getPlaylistGradient(pl.name);
    var tracksEl = document.getElementById('plDetailTracks');
    tracksEl.innerHTML = '';
    if (pl.songs.length === 0) {
      tracksEl.innerHTML =
        '<div style="text-align:center;padding:32px 16px;color:var(--text-dim);display:flex;flex-direction:column;align-items:center;gap:12px;">' +
          '<div>' + t('emptyPlaylist') + '</div>' +
          '<button type="button" id="plEmptyAddBtn" class="pl-action-btn primary">' + t('addFromLibrary') + '</button>' +
        '</div>';
      var btnAdd = document.getElementById('plEmptyAddBtn');
      if (btnAdd) btnAdd.addEventListener('click', function () {
        closePlaylistDetail();
        switchTab('tabLibrary');
      });
      return;
    }
    var hasQ = Boolean(state.query.trim());
    var visibleSongs = getSortedPlaylistSongs(pl, false);
    if (visibleSongs.length === 0) {
      tracksEl.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:32px 16px;font-size:14px;">' + t('noSongs') + '</div>';
      return;
    }
    visibleSongs.forEach(function (song, idx) {
      tracksEl.appendChild(createSongElement(song, {
        compact: true,
        itemIndex: idx,
        trackIndex: idx,
        reorderable: false,
        playlistId: pl.id,
        onPlay: function (track) { playSong(track, { queueList: visibleSongs, sectionSource: 'playlist:' + pl.id, playlistId: pl.id }); },
        onReorder: function (fromIdx, toIdx) {
          var moved = pl.songs.splice(fromIdx, 1)[0];
          pl.songs.splice(toIdx, 0, moved);
          savePlaylistsLocal();
          renderPlaylistDetail();
        }
      }));
    });
    if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
  }

  document.getElementById('plDetailPlayBtn').addEventListener('click', function () {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl || pl.songs.length === 0) { showToast(t('plEmptyWarn'), '⚠️'); return; }
    var list = getSortedPlaylistSongs(pl, false);
    var playList = list.length > 0 ? list : getSortedPlaylistSongs(pl, true);
    state.shuffle = false;
    syncShuffleUI();
    playSong(playList[0], { queueList: playList, sectionSource: 'playlist:' + pl.id, playlistId: pl.id });
  });
  document.getElementById('plDetailShuffleBtn').addEventListener('click', function () {
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl || pl.songs.length === 0) { showToast(t('plEmptyWarn'), '⚠️'); return; }
    var list = getSortedPlaylistSongs(pl, false);
    shuffleSectionPool(list.length > 0 ? list : getSortedPlaylistSongs(pl, true), 'plEmptyWarn', 'playlist:' + pl.id);
  });

  function syncSharePlaylistSheetUI(pl) {
    if (!pl) return;
    var isPub = pl.visibility === 'public';
    var titleEl = document.getElementById('sharePlaylistSheetTitle');
    if (titleEl) titleEl.textContent = pl.name || t('sharePlaylist');
    var visLbl = document.getElementById('spToggleVisLabel');
    if (visLbl) visLbl.textContent = t(isPub ? 'makePrivate' : 'makePublic');
    var linkBox = document.getElementById('spShareLinkBox');
    var linkText = document.getElementById('spShareLinkText');
    if (linkBox && linkText) {
      if (isPub && pl.shareToken) {
        linkBox.style.display = 'flex';
        linkText.textContent = buildPlaylistDeepLink(pl.shareToken);
      } else {
        linkBox.style.display = 'none';
        linkText.textContent = '';
      }
    }
  }
  function openSharePlaylistSheet(plId) {
    var pl = state.playlists.find(function (p) { return String(p.id) === String(plId); });
    if (!pl) return;
    requireMemberOrGate('featureGateReason', function () {
      state.shareTargetPlaylistId = pl.id;
      syncSharePlaylistSheetUI(pl);
      openSheet('sharePlaylistSheet');
    });
  }
  async function ensurePlaylistPublicAndToken(pl) {
    if (!pl) return null;
    if (pl.visibility === 'public' && pl.shareToken) return pl;
    var updated = await updateCloudPlaylist(pl.id, { visibility: 'public' });
    if (updated) {
      fetchDiscoverPlaylists();
      return updated;
    }
    return pl;
  }

  var plDetailShareBtnEl = document.getElementById('plDetailShareBtn');
  if (plDetailShareBtnEl) {
    plDetailShareBtnEl.addEventListener('click', function () {
      if (state.openPlaylistId) openSharePlaylistSheet(state.openPlaylistId);
    });
  }
  document.getElementById('plDetailSettingsBtn').addEventListener('click', function () { openSheet('plSettingsSheet'); });
  document.getElementById('plSettingsCloseBtn').addEventListener('click', function () { closeSheet('plSettingsSheet'); });
  var plMenuShareEl = document.getElementById('plMenuShare');
  if (plMenuShareEl) {
    plMenuShareEl.addEventListener('click', function () {
      closeSheet('plSettingsSheet');
      if (state.openPlaylistId) openSharePlaylistSheet(state.openPlaylistId);
    });
  }
  var plMenuToggleVisEl = document.getElementById('plMenuToggleVis');
  if (plMenuToggleVisEl) {
    plMenuToggleVisEl.addEventListener('click', async function () {
      closeSheet('plSettingsSheet');
      var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
      if (!pl) return;
      requireMemberOrGate('featureGateReason', async function () {
        var nextVis = pl.visibility === 'public' ? 'private' : 'public';
        var upd = await updateCloudPlaylist(pl.id, { visibility: nextVis });
        if (upd) {
          showToast(t(nextVis === 'public' ? 'plPublic' : 'plPrivate'), '🌐');
          fetchDiscoverPlaylists();
        }
      });
    });
  }

  var sharePlCloseBtnEl = document.getElementById('sharePlCloseBtn');
  if (sharePlCloseBtnEl) sharePlCloseBtnEl.addEventListener('click', function () { closeSheet('sharePlaylistSheet'); });
  var spToggleVisBtnEl = document.getElementById('spToggleVisBtn');
  if (spToggleVisBtnEl) {
    spToggleVisBtnEl.addEventListener('click', async function () {
      var pl = state.playlists.find(function (p) { return p.id === state.shareTargetPlaylistId; });
      if (!pl) return;
      var nextVis = pl.visibility === 'public' ? 'private' : 'public';
      var upd = await updateCloudPlaylist(pl.id, { visibility: nextVis });
      if (upd) {
        syncSharePlaylistSheetUI(upd);
        showToast(t(nextVis === 'public' ? 'plPublic' : 'plPrivate'), '🌐');
        fetchDiscoverPlaylists();
      }
    });
  }
  var spCopyLinkBtnEl = document.getElementById('spCopyLinkBtn');
  if (spCopyLinkBtnEl) {
    spCopyLinkBtnEl.addEventListener('click', async function () {
      var pl = state.playlists.find(function (p) { return p.id === state.shareTargetPlaylistId; });
      if (!pl) return;
      pl = await ensurePlaylistPublicAndToken(pl);
      syncSharePlaylistSheetUI(pl);
      var link = buildPlaylistDeepLink(pl.shareToken);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(link);
        } else {
          var ta = document.createElement('textarea');
          ta.value = link;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        haptic('light');
        showToast(t('linkCopied'), '🔗');
      } catch (e) {
        showToast(t('copyLinkErr'), '⚠️');
      }
    });
  }
  var spShareTgBtnEl = document.getElementById('spShareTgBtn');
  if (spShareTgBtnEl) {
    spShareTgBtnEl.addEventListener('click', async function () {
      var pl = state.playlists.find(function (p) { return p.id === state.shareTargetPlaylistId; });
      if (!pl) return;
      pl = await ensurePlaylistPublicAndToken(pl);
      syncSharePlaylistSheetUI(pl);
      var link = buildPlaylistDeepLink(pl.shareToken);
      var shareText = '🎶 ' + pl.name + ' (' + formatSongsCount(Array.isArray(pl.songs) ? pl.songs.length : 0) + ')\n' + t('shareCaption');
      var tgShareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(shareText);
      closeSheet('sharePlaylistSheet');
      if (TG && typeof TG.openTelegramLink === 'function') TG.openTelegramLink(tgShareUrl);
      else window.open(tgShareUrl, '_blank');
    });
  }
  var spRegenLinkBtnEl = document.getElementById('spRegenLinkBtn');
  if (spRegenLinkBtnEl) {
    spRegenLinkBtnEl.addEventListener('click', async function () {
      var pl = state.playlists.find(function (p) { return p.id === state.shareTargetPlaylistId; });
      if (!pl) return;
      try {
        var res = await fetch('/api/app/playlists/regenerate-token', {
          method: 'POST',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ id: pl.id })
        });
        var d = await res.json().catch(function () { return null; });
        if (res.status === 403 && handleApiMembershipDenied(res, d)) return;
        if (res.ok && d && d.ok && d.shareToken) {
          pl.shareToken = d.shareToken;
          savePlaylistsLocal();
          syncSharePlaylistSheetUI(pl);
          showToast(t('linkRegenerated'), '🔄');
        }
      } catch (e) {}
    });
  }

  document.getElementById('plMenuRename').addEventListener('click', function () {
    closeSheet('plSettingsSheet');
    var pl = state.playlists.find(function (p) { return p.id === state.openPlaylistId; });
    if (!pl) return;
    requireMemberOrGate('featureGateReason', function () {
      showPromptSheet(t('renamePlaylist'), pl.name, async function (newName) {
        pl.name = newName;
        savePlaylistsLocal();
        await updateCloudPlaylist(pl.id, { name: newName });
        showToast(t('plRenamed'), '✏️');
        renderPlaylistsTab();
        renderPlaylistDetail();
      });
    });
  });
  document.getElementById('plMenuDelete').addEventListener('click', function () {
    closeSheet('plSettingsSheet');
    var idx = state.playlists.findIndex(function (p) { return p.id === state.openPlaylistId; });
    if (idx === -1) return;
    var removedPl = state.playlists[idx];
    requireMemberOrGate('featureGateReason', function () {
      showConfirmDialog(t('confirmDeleteTitle'), t('confirmDeleteDesc'), async function () {
        state.playlists.splice(idx, 1);
        savePlaylistsLocal();
        closePlaylistDetail();
        renderPlaylistsTab();
        await deleteCloudPlaylist(removedPl.id);
        showToast(t('plDeleted'), '🗑');
        fetchDiscoverPlaylists();
      });
    });
  });

  /* Public Playlist Discovery & Shared Playlist View */
  async function fetchDiscoverPlaylists() {
    try {
      var res = await fetch('/api/app/playlists/discover', { cache: 'no-store', headers: buildAuthHeaders() });
      if (!res.ok) return;
      var d = await res.json().catch(function () { return null; });
      if (d && d.ok) {
        state.discoverPlaylists = d;
        renderDiscoverySection();
      }
    } catch (e) {}
  }
  function recordPublicPlaylistPlay(plId) {
    if (!plId) return;
    try {
      fetch('/api/app/playlists/play', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id: plId })
      }).catch(function () {});
    } catch (e) {}
  }
  function renderDiscoverySection() {
    var grid = document.getElementById('plDiscoveryGrid');
    var tabsEl = document.getElementById('plDiscTabs');
    if (!grid) return;
    if (tabsEl) {
      tabsEl.querySelectorAll('.pl-disc-tab').forEach(function (tabBtn) {
        var cat = tabBtn.getAttribute('data-cat') || tabBtn.getAttribute('data-disc-cat') || '';
        tabBtn.classList.toggle('active', cat === state.discoverCat);
      });
    }
    var disc = state.discoverPlaylists;
    var list = (disc && Array.isArray(disc[state.discoverCat])) ? disc[state.discoverCat] : [];
    grid.innerHTML = '';
    if (list.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-dim);padding:18px 8px;font-size:12.5px;">' + t('noPlaylists') + '</div>';
      return;
    }
    list.forEach(function (pl) {
      var card = document.createElement('div');
      card.className = 'pl-disc-card';
      var songs = Array.isArray(pl.songs) ? pl.songs : [];
      var firstCover = songs[0] ? resolveSongCoverRawSrc(songs[0], 'list') : '';
      var glyph = String(pl.name || '♪').trim().slice(0, 1).toUpperCase() || '♪';
      var artHtml = firstCover && !isDefaultCoverSrc(firstCover)
        ? '<img src="' + escapeHtmlLocal(firstCover) + '" alt="" style="width:100%;height:100%;object-fit:cover;">'
        : '<span>' + escapeHtmlLocal(glyph) + '</span>';
      card.innerHTML =
        '<div class="pl-disc-art" style="background:' + getPlaylistGradient(pl.name) + ';">' +
          artHtml +
          '<button type="button" class="pl-disc-play-btn" aria-label="Play"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg></button>' +
        '</div>' +
        '<div class="pl-card-name">' + escapeHtmlLocal(pl.name) + '</div>' +
        '<div class="pl-card-count">' + formatSongsCount(pl.trackCount || songs.length) + '</div>';
      var playBtn = card.querySelector('.pl-disc-play-btn');
      if (playBtn) {
        playBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (songs.length === 0) { showToast(t('plEmptyWarn'), '⚠️'); return; }
          recordPublicPlaylistPlay(pl.id);
          playSong(songs[0], { queueList: songs, sectionSource: 'shared:' + pl.id, playlistId: pl.id });
        });
      }
      card.addEventListener('click', function () {
        openSharedPlaylistView(pl);
      });
      grid.appendChild(card);
    });
  }
  var plDiscTabsEl = document.getElementById('plDiscTabs');
  if (plDiscTabsEl) {
    plDiscTabsEl.querySelectorAll('.pl-disc-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cat') || btn.getAttribute('data-disc-cat') || 'popular';
        state.discoverCat = cat;
        renderDiscoverySection();
      });
    });
  }

  function renderSharedPlaylistView() {
    var pl = state.sharedPlaylist;
    if (!pl) return;
    var songs = Array.isArray(pl.songs) ? pl.songs : [];
    var glyph = String(pl.name || '♪').trim().slice(0, 1).toUpperCase() || '♪';
    var hTitle = document.getElementById('sharedPlHeaderTitle');
    var nameEl = document.getElementById('sharedPlName');
    var descEl = document.getElementById('sharedPlDesc');
    var countEl = document.getElementById('sharedPlCount');
    var coverEl = document.getElementById('sharedPlCover');
    var tracksEl = document.getElementById('sharedPlTracks');
    if (hTitle) hTitle.textContent = pl.name || '';
    if (nameEl) nameEl.textContent = pl.name || '';
    if (descEl) descEl.textContent = pl.description || '';
    if (countEl) countEl.textContent = formatSongsCount(songs.length);
    if (coverEl) {
      coverEl.textContent = glyph;
      coverEl.style.background = getPlaylistGradient(pl.name);
    }
    if (!tracksEl) return;
    tracksEl.innerHTML = '';
    if (songs.length === 0) {
      tracksEl.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:32px 16px;">' + t('emptyPlaylist') + '</div>';
      return;
    }
    songs.forEach(function (song, idx) {
      tracksEl.appendChild(createSongElement(song, {
        compact: true,
        itemIndex: idx,
        onPlay: function (track) {
          recordPublicPlaylistPlay(pl.id);
          playSong(track, { queueList: songs, sectionSource: 'shared:' + pl.id, playlistId: pl.id });
        }
      }));
    });
  }
  function openSharedPlaylistView(pl) {
    if (!pl) return;
    state.sharedPlaylist = pl;
    renderSharedPlaylistView();
    var view = document.getElementById('sharedPlaylistView');
    if (!view) return;
    view.style.display = 'flex';
    view.style.visibility = 'visible';
    view.inert = false;
    view.style.pointerEvents = 'auto';
    view.classList.remove('open');
    void view.offsetWidth;
    requestAnimationFrame(function () { view.classList.add('open'); });
    view.setAttribute('aria-hidden', 'false');
    pushOverlay('sharedPlaylistView', closeSharedPlaylistView);
  }
  function closeSharedPlaylistView() {
    state.sharedPlaylist = null;
    var view = document.getElementById('sharedPlaylistView');
    if (!view) return;
    view.classList.remove('open');
    view.setAttribute('aria-hidden', 'true');
    view.inert = true;
    view.style.pointerEvents = 'none';
    popOverlay('sharedPlaylistView');
    setTimeout(function () {
      if (!state.sharedPlaylist) {
        view.style.display = 'none';
        view.style.visibility = 'hidden';
      }
    }, 320);
  }
  async function openSharedPlaylistByToken(token) {
    if (!token) return;
    try {
      var res = await fetch('/api/app/playlist/shared?token=' + encodeURIComponent(token), { cache: 'no-store', headers: buildAuthHeaders() });
      var d = await res.json().catch(function () { return null; });
      if (res.ok && d && d.ok && d.playlist) {
        openSharedPlaylistView(d.playlist);
      } else {
        showToast(t('noPlaylists'), '⚠️');
      }
    } catch (e) {}
  }
  var sharedPlBackEl = document.getElementById('sharedPlBackBtn');
  if (sharedPlBackEl) sharedPlBackEl.addEventListener('click', closeSharedPlaylistView);
  var sharedPlPlayEl = document.getElementById('sharedPlPlayBtn');
  if (sharedPlPlayEl) {
    sharedPlPlayEl.addEventListener('click', function () {
      var pl = state.sharedPlaylist;
      var songs = (pl && Array.isArray(pl.songs)) ? pl.songs : [];
      if (songs.length === 0) { showToast(t('plEmptyWarn'), '⚠️'); return; }
      recordPublicPlaylistPlay(pl.id);
      state.shuffle = false;
      syncShuffleUI();
      playSong(songs[0], { queueList: songs, sectionSource: 'shared:' + pl.id, playlistId: pl.id });
    });
  }
  var sharedPlShuffleEl = document.getElementById('sharedPlShuffleBtn');
  if (sharedPlShuffleEl) {
    sharedPlShuffleEl.addEventListener('click', function () {
      var pl = state.sharedPlaylist;
      var songs = (pl && Array.isArray(pl.songs)) ? pl.songs : [];
      if (songs.length === 0) { showToast(t('plEmptyWarn'), '⚠️'); return; }
      recordPublicPlaylistPlay(pl.id);
      shuffleSectionPool(songs, 'plEmptyWarn', 'shared:' + pl.id);
    });
  }
  var sharedPlShareEl = document.getElementById('sharedPlShareBtn');
  if (sharedPlShareEl) {
    sharedPlShareEl.addEventListener('click', async function () {
      var pl = state.sharedPlaylist;
      if (!pl || !pl.shareToken) return;
      var link = buildPlaylistDeepLink(pl.shareToken);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(link);
        }
        showToast(t('linkCopied'), '🔗');
      } catch (e) {}
    });
  }
  var sharedPlCopyEl = document.getElementById('sharedPlCopyBtn');
  if (sharedPlCopyEl) {
    sharedPlCopyEl.addEventListener('click', function () {
      var pl = state.sharedPlaylist;
      if (!pl) return;
      requireMemberOrGate('featureGateReason', async function () {
        try {
          var res = await fetch('/api/app/playlists/copy', {
            method: 'POST',
            headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ id: pl.id, token: pl.shareToken || '' })
          });
          var d = await res.json().catch(function () { return null; });
          if (res.status === 403 && handleApiMembershipDenied(res, d)) return;
          if (res.ok && d && d.ok && d.playlist) {
            state.playlists.unshift(d.playlist);
            savePlaylistsLocal();
            renderPlaylistsTab();
            showToast(t('playlistCopied'), '✅');
          }
        } catch (e) {
          showToast(t('connErr'), '⚠️');
        }
      });
    });
  }

  /* GROVE DAILY MIX */
  function buildDailyMixMosaicHtml(songs) {
    var list = Array.isArray(songs) ? songs : [];
    // Prioritize tracks that actually have an artwork_url
    var withCover = list.filter(function (s) {
      return s && s.artwork_url && typeof s.artwork_url === 'string' && s.artwork_url.trim().length > 0;
    });
    var chosen = [];
    for (var c = 0; c < withCover.length && chosen.length < 4; c++) {
      var candSrc = resolveSongCoverRawSrc(withCover[c], 'list');
      if (candSrc && !isDefaultCoverSrc(candSrc) && chosen.indexOf(candSrc) === -1) {
        chosen.push(candSrc);
      }
    }
    for (var i = 0; chosen.length < 4 && i < list.length; i++) {
      var sSrc = resolveSongCoverRawSrc(list[i], 'list');
      if (sSrc && chosen.indexOf(sSrc) === -1) chosen.push(sSrc);
    }
    while (chosen.length < 4) {
      chosen.push(DEFAULT_COVER);
    }
    var cells = '';
    for (var j = 0; j < 4; j++) {
      var src = chosen[j] || DEFAULT_COVER;
      var escSrc = escapeHtmlLocal(src);
      var escDef = escapeHtmlLocal(DEFAULT_COVER);
      cells += '<img src="' + escSrc + '" alt="" loading="lazy" onerror="if(this.dataset.err){return;}this.dataset.err=\'1\';this.src=\'' + escDef + '\';">';
    }
    return cells;
  }
  function renderDailyMixHeroCard() {
    var mount = document.getElementById('dailyMixHeroMount');
    if (!mount) return;
    var mix = state.dailyMix;
    var songs = (mix && Array.isArray(mix.songs)) ? mix.songs : [];
    if (songs.length === 0) {
      mount.innerHTML = '';
      return;
    }
    var genres = (mix.breakdown && Array.isArray(mix.breakdown.topGenres)) ? mix.breakdown.topGenres : [];
    var tasteLabel = genres.length > 0 ? genres.slice(0, 3).join(' · ') : t('dailyMixTaste');
    mount.innerHTML =
      '<div class="daily-mix-hero" id="dailyMixHeroCard">' +
        '<div class="dm-mosaic">' + buildDailyMixMosaicHtml(songs) + '</div>' +
        '<div class="dm-hero-meta">' +
          '<div class="dm-hero-kicker"><span>✨ ' + escapeHtmlLocal(t('dailyMixTitle')) + '</span><span>·</span><span>' + formatSongsCount(songs.length) + '</span></div>' +
          '<div class="dm-hero-title">' + escapeHtmlLocal(t('dailyMixSubtitle')) + '</div>' +
          '<div class="dm-hero-sub">' + escapeHtmlLocal(tasteLabel) + '</div>' +
        '</div>' +
        '<button type="button" class="dm-hero-play" id="dmHeroPlayBtn" aria-label="Play Daily Mix"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg></button>' +
      '</div>';
    var cardEl = document.getElementById('dailyMixHeroCard');
    var playBtn = document.getElementById('dmHeroPlayBtn');
    if (playBtn) {
      playBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        state.shuffle = false;
        syncShuffleUI();
        playSong(songs[0], { queueList: songs, sectionSource: 'dailymix' });
      });
    }
    if (cardEl) {
      cardEl.addEventListener('click', function () {
        openDailyMixView();
      });
    }
  }
  function renderDailyMixView() {
    var mix = state.dailyMix;
    if (!mix) return;
    var songs = Array.isArray(mix.songs) ? mix.songs : [];
    var mosaic = document.getElementById('dmCoverMosaic');
    if (mosaic) mosaic.innerHTML = buildDailyMixMosaicHtml(songs);
    var tasteEl = document.getElementById('dmTasteSummary');
    if (tasteEl) {
      var genres = (mix.breakdown && Array.isArray(mix.breakdown.topGenres)) ? mix.breakdown.topGenres : [];
      tasteEl.textContent = genres.length > 0 ? (t('dailyMixTaste') + ': ' + genres.slice(0, 3).join(' · ')) : t('dailyMixTaste');
    }
    var cntEl = document.getElementById('dmTrackCount');
    if (cntEl) cntEl.textContent = formatSongsCount(songs.length);
    updateOptionsLabels();
    var listEl = document.getElementById('dmTracksList');
    if (!listEl) return;
    listEl.innerHTML = '';
    songs.forEach(function (song, idx) {
      listEl.appendChild(createSongElement(song, {
        compact: true,
        itemIndex: idx,
        onPlay: function (track) { playSong(track, { queueList: songs, sectionSource: 'dailymix' }); }
      }));
    });
  }
  async function fetchDailyMix(forceRefresh) {
    if (state.dailyMixLoading) return state.dailyMix;
    state.dailyMixLoading = true;
    try {
      var res = await fetch(forceRefresh ? '/api/app/daily-mix/refresh' : '/api/app/daily-mix', {
        method: forceRefresh ? 'POST' : 'GET',
        cache: 'no-store',
        headers: buildAuthHeaders(forceRefresh ? { 'Content-Type': 'application/json' } : {}),
        body: forceRefresh ? JSON.stringify({}) : undefined
      });
      var d = await res.json().catch(function () { return null; });
      if (d && d.guestToken) saveGuestToken(d.guestToken);
      if (res.ok && d && d.ok) {
        state.dailyMix = d;
        if (typeof d.notifyEnabled === 'boolean') {
          state.dailyMixNotify = d.notifyEnabled;
          updateOptionsLabels();
        }
        renderDailyMixHeroCard();
        var dmView = document.getElementById('dailyMixView');
        if (dmView && dmView.classList.contains('open')) renderDailyMixView();
      }
      return state.dailyMix;
    } catch (e) {
      return state.dailyMix;
    } finally {
      state.dailyMixLoading = false;
    }
  }
  async function openDailyMixView() {
    if (!state.dailyMix) await fetchDailyMix(false);
    renderDailyMixView();
    var view = document.getElementById('dailyMixView');
    if (!view) return;
    view.style.display = 'flex';
    view.style.visibility = 'visible';
    view.inert = false;
    view.style.pointerEvents = 'auto';
    view.classList.remove('open');
    void view.offsetWidth;
    requestAnimationFrame(function () { view.classList.add('open'); });
    view.setAttribute('aria-hidden', 'false');
    pushOverlay('dailyMixView', closeDailyMixView);
  }
  function closeDailyMixView() {
    var view = document.getElementById('dailyMixView');
    if (!view) return;
    view.classList.remove('open');
    view.setAttribute('aria-hidden', 'true');
    view.inert = true;
    view.style.pointerEvents = 'none';
    popOverlay('dailyMixView');
    setTimeout(function () {
      if (!view.classList.contains('open')) {
        view.style.display = 'none';
        view.style.visibility = 'hidden';
      }
    }, 320);
  }
  async function toggleDailyMixNotify() {
    requireMemberOrGate('featureGateReason', async function () {
      var nextVal = !state.dailyMixNotify;
      try {
        var res = await fetch('/api/app/daily-mix/notify', {
          method: 'POST',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ enabled: nextVal })
        });
        var d = await res.json().catch(function () { return null; });
        if (res.status === 403 && handleApiMembershipDenied(res, d)) return;
        if (res.ok && d && d.ok) {
          state.dailyMixNotify = Boolean(d.enabled);
          updateOptionsLabels();
          showToast(t(state.dailyMixNotify ? 'dailyMixNotifyOn' : 'dailyMixNotifyOff'), state.dailyMixNotify ? '🔔' : '🔕');
        }
      } catch (e) {}
    });
  }
  var dmBackBtnEl = document.getElementById('dmBackBtn');
  if (dmBackBtnEl) dmBackBtnEl.addEventListener('click', closeDailyMixView);
  var dmPlayBtnEl = document.getElementById('dmPlayBtn');
  if (dmPlayBtnEl) {
    dmPlayBtnEl.addEventListener('click', function () {
      var songs = (state.dailyMix && Array.isArray(state.dailyMix.songs)) ? state.dailyMix.songs : [];
      if (songs.length === 0) return;
      state.shuffle = false;
      syncShuffleUI();
      playSong(songs[0], { queueList: songs, sectionSource: 'dailymix' });
    });
  }
  var dmShuffleBtnEl = document.getElementById('dmShuffleBtn');
  if (dmShuffleBtnEl) {
    dmShuffleBtnEl.addEventListener('click', function () {
      var songs = (state.dailyMix && Array.isArray(state.dailyMix.songs)) ? state.dailyMix.songs : [];
      if (songs.length === 0) return;
      shuffleSectionPool(songs, 'noSongs', 'dailymix');
    });
  }
  var dmRefreshBtnEl = document.getElementById('dmRefreshBtn');
  if (dmRefreshBtnEl) {
    dmRefreshBtnEl.addEventListener('click', async function () {
      await fetchDailyMix(true);
      showToast(t('dailyMixRefreshed'), '✨');
    });
  }
  var dmNotifyBtnEl = document.getElementById('dmNotifyToggleBtn');
  if (dmNotifyBtnEl) dmNotifyBtnEl.addEventListener('click', toggleDailyMixNotify);
  var optDailyMixNotifyEl = document.getElementById('optDailyMixNotify');
  if (optDailyMixNotifyEl) optDailyMixNotifyEl.addEventListener('click', toggleDailyMixNotify);

  function openPlaylistPicker(song) {
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { openPlaylistPicker(song); });
      return;
    }
    state.sheetTargetSong = song;
    var listEl = document.getElementById('pickerList');
    listEl.innerHTML = '';
    if (state.playlists.length === 0) {
      listEl.innerHTML = '<div style="padding:18px 4px;color:var(--text-dim);font-size:13px;">' + t('noPlaylists') + '</div>';
    } else {
      state.playlists.forEach(function (pl) {
        var already = song && pl.songs.some(function (s) { return String(s.id) === String(song.id); });
        var row = document.createElement('div');
        row.className = 'picker-row' + (already ? ' added' : '');
        var glyph = String(pl.name || '♪').trim().slice(0, 1).toUpperCase() || '♪';
        row.innerHTML =
          '<div class="picker-row-main">' +
            '<div class="picker-tile" style="background:' + getPlaylistGradient(pl.name) + ';">' + escapeHtmlLocal(glyph) + '</div>' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtmlLocal(pl.name) + '</div>' +
              '<div style="font-size:12px;color:var(--text-dim);">' + (already ? ('✓ ' + t('alreadyAdded')) : formatSongsCount(pl.songs.length)) + '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="picker-go-btn" aria-label="Open playlist"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 5l7 7-7 7"/></svg></button>';
        row.querySelector('.picker-row-main').addEventListener('click', async function () {
          if (!song) return;
          if (already) {
            showToast(t('alreadyInPl', { name: pl.name }), 'ℹ️');
            return;
          }
          pl.songs.push(song);
          savePlaylistsLocal();
          showToast(t('addedToPl', { name: pl.name }), '📑');
          renderPlaylistsTab();
          if (state.openPlaylistId === pl.id) renderPlaylistDetail();
          closeSheet('playlistPickerSheet');
          try {
            var res = await fetch('/api/app/playlists/tracks', {
              method: 'POST',
              headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
              body: JSON.stringify({ playlistId: pl.id, action: 'add', songId: song.id })
            });
            var d = await res.json().catch(function () { return null; });
            if (res.ok && d && d.ok && d.playlist) {
              var idx = state.playlists.findIndex(function (x) { return String(x.id) === String(pl.id); });
              if (idx !== -1) state.playlists[idx] = d.playlist;
              savePlaylistsLocal();
            }
          } catch (e) {}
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
    var target = state.sheetTargetSong;
    closeSheet('playlistPickerSheet');
    requireMemberOrGate('featureGateReason', function () {
      showPromptSheet(t('newPlaylist'), '', async function (name) {
        await createCloudPlaylist(name, target ? [target] : []);
        showToast(target ? t('addedToPl', { name: name }) : t('plCreated'), '📑');
        renderPlaylistsTab();
      });
    });
  });

  /* Queue Sheet (Reorderable + Searchable + Scrubber) */
  function renderQueueTab() {
    var c = document.getElementById('queueList');
    if (!c) return;
    c.innerHTML = '';
    if (state.queue.length === 0) {
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:44px 16px;font-size:14px;">' + t('emptyQueue') + '</div>';
      if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      return;
    }
    var qStr = (state.queueSearch || '').trim();
    var hasQ = Boolean(qStr);
    var visibleQueue = hasQ
      ? state.queue.filter(function (s) { return songMatchesQuery(s, qStr); })
      : state.queue;
    if (visibleQueue.length === 0) {
      c.innerHTML = '<div style="text-align:center;color:var(--text-dim);padding:44px 16px;font-size:14px;">' + t('noSongs') + '</div>';
      if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
      return;
    }
    visibleQueue.forEach(function (s, idx) {
      c.appendChild(createSongElement(s, {
        itemIndex: idx,
        reorderable: !hasQ,
        trackIndex: idx,
        onPlay: function (track) {
          if (playbackQueueRules) {
            var priIdx = state.priorityQueue.findIndex(function (p) { return isSameSong(p, track); });
            if (priIdx !== -1) {
              state.priorityQueue.splice(priIdx, 1);
              state.playingFromPriority = true;
              playbackQueueRules.syncDisplayQueue(state);
              playSong(track, { fromQueueEngine: true, preservePool: true });
              return;
            }
            var secIdx = state.sectionQueue.findIndex(function (p) { return isSameSong(p, track); });
            if (secIdx !== -1) {
              state.sectionIndex = secIdx;
              state.playingFromPriority = false;
              if (state.shuffle && Array.isArray(state.playbackPool)) {
                var poolIdx = state.playbackPool.findIndex(function (p) { return isSameSong(p, track); });
                if (poolIdx !== -1) state.playbackPoolIndex = poolIdx;
              }
              playbackQueueRules.syncDisplayQueue(state);
              playSong(track, { fromQueueEngine: true, preservePool: true });
              return;
            }
          }
          // Older/restored Queue entries may not yet be represented in the
          // section/priority engine. Promote the visible Queue order to the
          // playback section so Previous/Next traverse the actual Queue.
          var queueSnapshot = state.queue.slice();
          state.priorityQueue = [];
          playSong(track, { queueList: queueSnapshot, sectionSource: 'queue' });
        },
        onReorder: function (fromIdx, toIdx) {
          var priIds = new Set(state.priorityQueue.map(function (p) { return String(p.id); }));
          var moved = state.queue.splice(fromIdx, 1)[0];
          state.queue.splice(toIdx, 0, moved);
          if (state.sectionQueue.length > 0 || state.priorityQueue.length > 0) {
            var nextPri = [];
            var nextSec = [];
            state.queue.forEach(function (item) {
              if (priIds.has(String(item.id)) && !(state.currentSong && isSameSong(item, state.currentSong))) {
                nextPri.push(item);
              } else {
                nextSec.push(item);
              }
            });
            state.priorityQueue = nextPri;
            state.sectionQueue = nextSec;
            if (state.currentSong && !state.playingFromPriority) {
              state.sectionIndex = state.sectionQueue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
            }
            if (playbackQueueRules) playbackQueueRules.syncDisplayQueue(state);
          }
          if (state.currentSong) {
            state.queueIndex = state.queue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
          }
          if (state.shuffle) rebuildShuffleOrder(true);
          safeStore.set('gm_queue', JSON.stringify(state.queue));
          renderQueueTab();
        }
      }));
    });
    if (typeof refreshAllScrubbers === 'function') refreshAllScrubbers();
  }
  var miniQueueBtnEl = document.getElementById('miniQueueBtn');
  if (miniQueueBtnEl) {
    miniQueueBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      renderQueueTab();
      openSheet('queueSheet');
      if (typeof refreshAllScrubbers === 'function') {
        requestAnimationFrame(refreshAllScrubbers);
        setTimeout(refreshAllScrubbers, 280);
      }
    });
  }
  var queueCloseBtnEl = document.getElementById('queueCloseBtn');
  if (queueCloseBtnEl) {
    queueCloseBtnEl.addEventListener('click', function () { closeSheet('queueSheet'); });
  }
  var queueSearchInpEl = document.getElementById('queueSearchInput');
  if (queueSearchInpEl) {
    queueSearchInpEl.addEventListener('input', function () {
      state.queueSearch = queueSearchInpEl.value || '';
      renderQueueTab();
    });
  }
  var queueShuffleBtnEl = document.getElementById('queueShuffleBtn');
  if (queueShuffleBtnEl) {
    queueShuffleBtnEl.addEventListener('click', function () {
      if (!Array.isArray(state.queue) || state.queue.length === 0) {
        showToast(t('emptyQueue'), '⚠️');
        return;
      }
      state.shuffle = true;
      var curSong = state.currentSong;
      var baseSec = state.queue.slice();
      var hasCur = curSong && baseSec.some(function (s) { return isSameSong(s, curSong); });

      if (baseSec.length > 1) {
        var restQ = hasCur ? baseSec.filter(function (s) { return !isSameSong(s, curSong); }) : baseSec.slice();
        var curObj = hasCur ? baseSec.find(function (s) { return isSameSong(s, curSong); }) : baseSec[0];
        var newQueue = (curObj ? [curObj] : []).concat(fisherYatesShuffle(restQ));
        state.sectionQueue = newQueue;
        state.sectionSource = 'queue';
        state.priorityQueue = [];
        state.sectionIndex = 0;
        state.playingFromPriority = false;
        state.playbackPool = newQueue.slice();
        state.playbackPoolIndex = 0;
      } else {
        state.sectionQueue = baseSec.slice();
        state.sectionSource = 'queue';
        state.playbackPool = baseSec.slice();
        state.playbackPoolIndex = baseSec.length > 0 ? 0 : -1;
      }

      if (playbackQueueRules) playbackQueueRules.syncDisplayQueue(state);
      syncShuffleUI();
      haptic('light');
      renderQueueTab();
      var qSub = state.currentSong ? ((state.currentSong.title || '') + (state.currentSong.artist ? ' · ' + state.currentSong.artist : '')) : '';
      showToast(t('shuffle'), '🔀', null, { variant: 'shuffle', subtitle: qSub || t('shuffleSub') });
    });
  }
  document.getElementById('clearQueueBtn').addEventListener('click', function () {
    showConfirmDialog(t('clearQueue'), t('clearQueueDesc'), function () {
      state.queue = [];
      state.priorityQueue = [];
      state.sectionQueue = [];
      state.sectionIndex = -1;
      state.sectionSource = '';
      state.playingFromPriority = false;
      state.playbackPool = [];
      state.playbackPoolIndex = -1;
      state.queueIndex = -1;
      state.shuffleOrder = [];
      state.shufflePos = -1;
      safeStore.set('gm_queue', '[]');
      renderQueueTab();
      showToast(t('queueCleared'), '🗑');
    });
  });

  /* Share Track Sheet (Deep Link + Telegram Forward) */
  function buildSongDeepLink(song) {
    if (!song || song.id == null) return 'https://t.me/grovemusicbot';
    return 'https://t.me/grovemusicbot?startapp=song_' + encodeURIComponent(String(song.id));
  }
  function openShareSongSheet(song) {
    if (!song) return;
    state.shareTargetSong = song;
    var link = buildSongDeepLink(song);
    var titleEl = document.getElementById('shareSongSheetTitle');
    if (titleEl) titleEl.textContent = song.title || t('shareSongTitle');
    var previewEl = document.getElementById('shareSongLinkPreview');
    if (previewEl) previewEl.textContent = link;
    openSheet('shareSongSheet');
  }
  var playerShareBtnEl = document.getElementById('playerShareBtn');
  if (playerShareBtnEl) {
    playerShareBtnEl.addEventListener('click', function () {
      if (state.currentSong) openShareSongSheet(state.currentSong);
    });
  }
  var shareCloseBtnEl = document.getElementById('shareCloseBtn');
  if (shareCloseBtnEl) {
    shareCloseBtnEl.addEventListener('click', function () { closeSheet('shareSongSheet'); });
  }
  var shareCopyBtnEl = document.getElementById('shareCopyLinkBtn');
  if (shareCopyBtnEl) {
    shareCopyBtnEl.addEventListener('click', async function () {
      var target = state.shareTargetSong || state.currentSong;
      var link = buildSongDeepLink(target);
      closeSheet('shareSongSheet');
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(link);
        } else {
          var ta = document.createElement('textarea');
          ta.value = link;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        haptic('light');
        showToast(t('linkCopied'), '🔗');
      } catch (e) {
        showToast(t('copyLinkErr'), '⚠️');
      }
    });
  }
  var shareForwardBtnEl = document.getElementById('shareForwardBtn');
  if (shareForwardBtnEl) {
    shareForwardBtnEl.addEventListener('click', function () {
      var target = state.shareTargetSong || state.currentSong;
      var link = buildSongDeepLink(target);
      var metaText = target ? ((target.artist ? target.artist + ' - ' : '') + (target.title || '')) : '';
      var shareText = (metaText ? ('🎵 ' + metaText + '\n') : '') + t('shareCaption');
      var tgShareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(shareText);
      closeSheet('shareSongSheet');
      if (TG && typeof TG.openTelegramLink === 'function') TG.openTelegramLink(tgShareUrl);
      else window.open(tgShareUrl, '_blank');
    });
  }

  /* Song Action Sheet */
  function openSongActionsSheet(song, sourcePlaylistId) {
    state.sheetTargetSong = song;
    state.sheetSourcePlaylistId = sourcePlaylistId || null;
    document.getElementById('sheetTrackTitle').textContent = song.title;
    var favNow = isSongFav(song.id);
    document.getElementById('sheetFavLabel').textContent = t(favNow ? 'removeFromFav' : 'addToFav');
    var sheetFavIconEl = document.getElementById('sheetFavIcon');
    if (sheetFavIconEl) sheetFavIconEl.innerHTML = heartSvg(favNow);
    document.getElementById('actionRemoveFromPlaylist').style.display = sourcePlaylistId ? 'flex' : 'none';
    var queueSheetEl = document.getElementById('queueSheet');
    var inQueueSheet = Boolean(queueSheetEl && queueSheetEl.classList.contains('open'));
    document.getElementById('actionRemoveFromQueue').style.display = (!sourcePlaylistId && inQueueSheet && !state.playerOpen) ? 'flex' : 'none';
    var delGlobalEl = document.getElementById('actionDeleteGlobal');
    if (delGlobalEl) delGlobalEl.style.display = (canDeleteSong(song) && song && song.id != null) ? 'flex' : 'none';
    openSheet('dwSheet');
  }
  document.getElementById('sheetCloseBtn').addEventListener('click', function () { closeSheet('dwSheet'); });
  document.getElementById('actionPlayNow').addEventListener('click', function () {
    if (state.sheetTargetSong) playSong(state.sheetTargetSong);
    closeSheet('dwSheet');
  });
  document.getElementById('actionPlayNext').addEventListener('click', function () {
    if (state.sheetTargetSong) {
      if (playbackQueueRules) {
        playbackQueueRules.enqueueNext(state, state.sheetTargetSong);
      } else {
        var insertIdx = Math.max(0, state.queueIndex + 1);
        state.queue.splice(insertIdx, 0, state.sheetTargetSong);
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      showToast(t('willPlayNext'), '⏭');
      renderQueueTab();
    }
    closeSheet('dwSheet');
  });
  document.getElementById('actionAddToQueue').addEventListener('click', function () {
    if (state.sheetTargetSong) {
      if (playbackQueueRules) {
        playbackQueueRules.enqueueFifo(state, state.sheetTargetSong);
      } else {
        state.queue.push(state.sheetTargetSong);
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      showToast(t('addedQueue'), '➕');
      renderQueueTab();
    }
    closeSheet('dwSheet');
  });
  document.getElementById('actionToggleFav').addEventListener('click', function () {
    if (state.sheetTargetSong) toggleFavorite(state.sheetTargetSong);
    closeSheet('dwSheet');
  });
  document.getElementById('actionAddToPlaylist').addEventListener('click', function () {
    var target = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (target) openPlaylistPicker(target);
  });
  function buildSongDownloadFileName(song) {
    var artist = (song && song.artist && song.artist !== 'Unknown Artist') ? String(song.artist).trim() : '';
    var title = (song && song.title) ? String(song.title).trim() : 'track';
    var base = artist ? (artist + ' - ' + title) : title;
    base = base.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'track';
    if (base.length > 100) base = base.slice(0, 100).trim();
    if (!/\.(mp3|m4a|aac|ogg|opus|flac|wav|webm)$/i.test(base)) base += '.mp3';
    return base;
  }
  function triggerBrowserAnchorDownload(href, fileName) {
    var a = document.createElement('a');
    a.href = href;
    if (fileName) a.setAttribute('download', fileName);
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e) {}
    }, 1500);
  }
  function extractDispositionFilename(headerVal, fallbackName) {
    if (!headerVal) return fallbackName;
    try {
      var utf8Match = headerVal.match(/filename\*=UTF-8''([^;]+)/i);
      if (utf8Match && utf8Match[1]) return decodeURIComponent(utf8Match[1].trim());
      var asciiMatch = headerVal.match(/filename="?([^";]+)"?/i);
      if (asciiMatch && asciiMatch[1]) return asciiMatch[1].trim();
    } catch (e) {}
    return fallbackName;
  }
  async function saveSongToDevice(song) {
    if (!song || !song.file_id) return;
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { saveSongToDevice(song); });
      return;
    }
    var fileName = buildSongDownloadFileName(song);
    var baseNoExt = fileName.replace(/\.(mp3|m4a|aac|ogg|opus|flac|wav|webm)$/i, '');
    var dlPath = '/audio/' + encodeURIComponent(song.file_id);
    try {
      var stRes = await fetch('/api/app/stream-token', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ songId: song.id, fileId: song.file_id })
      });
      var stD = await stRes.json().catch(function () { return null; });
      if (!stRes.ok || !stD || !stD.ok || !stD.streamUrl) {
        if (handleApiMembershipDenied(stRes, stD, function () { saveSongToDevice(song); })) return;
      } else {
        dlPath = stD.streamUrl;
      }
    } catch (eSt) {}
    var dlUrl = window.location.origin + appendStreamUrlParam(appendStreamUrlParam(dlPath, 'download', '1'), 'name', baseNoExt);
    if (TG && typeof TG.downloadFile === 'function' && (!TG.isVersionAtLeast || TG.isVersionAtLeast('8.0'))) {
      try {
        showToast(t('savingMusic'), '⬇️');
        TG.downloadFile({ url: dlUrl, file_name: fileName }, function (accepted) {
          if (accepted) showToast(t('savedMusic'), '✅');
        });
        return;
      } catch (e) {}
    }
    var isTgWebView = !!(TG && TG.platform && TG.platform !== 'unknown' && typeof TG.initData === 'string' && TG.initData.length > 0);
    if (isTgWebView) {
      showToast(t('savingMusic'), '⬇️');
      triggerBrowserAnchorDownload(dlUrl, fileName);
      return;
    }
    showToast(t('savingMusic'), '⬇️');
    try {
      var cacheKey = audioCacheRules ? audioCacheRules.getAudioCacheKey(song) : '';
      var cached = cacheKey ? await readCachedAudioRecord(cacheKey) : null;
      var blob = null;
      var serverFileName = fileName;
      if (cached && cached.blob) {
        blob = cached.blob;
      } else {
        var res = await fetch(dlUrl);
        if (!res.ok) throw new Error('HTTP_' + res.status);
        serverFileName = extractDispositionFilename(res.headers.get('Content-Disposition'), fileName);
        blob = await res.blob();
      }
      var objUrl = URL.createObjectURL(blob);
      triggerBrowserAnchorDownload(objUrl, serverFileName);
      setTimeout(function () {
        try { URL.revokeObjectURL(objUrl); } catch (e) {}
      }, 60000);
      showToast(t('savedMusic'), '✅');
    } catch (err) {
      try {
        triggerBrowserAnchorDownload(dlUrl, fileName);
      } catch (e2) {
        showToast(t('saveMusicErr'), '⚠️');
      }
    }
  }
  var saveToMusicBtn = document.getElementById('actionSaveToMusic');
  if (saveToMusicBtn) {
    saveToMusicBtn.addEventListener('click', function () {
      var target = state.sheetTargetSong;
      closeSheet('dwSheet');
      if (target) saveSongToDevice(target);
    });
    saveToMusicBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        saveToMusicBtn.click();
      }
    });
  }
  document.getElementById('actionRemoveFromPlaylist').addEventListener('click', async function () {
    var target = state.sheetTargetSong;
    var plId = state.sheetSourcePlaylistId;
    closeSheet('dwSheet');
    if (!target || !plId) return;
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', null);
      return;
    }
    var pl = state.playlists.find(function (p) { return p.id === plId; });
    if (!pl) return;
    pl.songs = pl.songs.filter(function (s) { return String(s.id) !== String(target.id); });
    savePlaylistsLocal();
    showToast(t('removedFromPl'), '🗑');
    renderPlaylistsTab();
    if (state.openPlaylistId === plId) renderPlaylistDetail();
    try {
      await fetch('/api/app/playlists/tracks', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ playlistId: plId, action: 'remove', songId: target.id })
      });
    } catch (e) {}
  });
  document.getElementById('actionRemoveFromQueue').addEventListener('click', function () {
    var target = state.sheetTargetSong;
    closeSheet('dwSheet');
    if (!target) return;
    var removed = false;
    if (playbackQueueRules) {
      removed = playbackQueueRules.removeSongById(state, target.id);
    }
    if (!removed) {
      var idx = state.queue.findIndex(function (q) { return String(q.id) === String(target.id); });
      if (idx !== -1) {
        state.queue.splice(idx, 1);
        removed = true;
      }
    }
    if (removed) {
      if (Array.isArray(state.playbackPool) && state.playbackPool.length > 0) {
        state.playbackPool = state.playbackPool.filter(function (s) { return String(s.id) !== String(target.id); });
        if (state.playbackPoolIndex >= state.playbackPool.length) state.playbackPoolIndex = state.playbackPool.length - 1;
      }
      if (state.currentSong) {
        state.queueIndex = state.queue.findIndex(function (q) { return String(q.id) === String(state.currentSong.id); });
      }
      if (state.shuffle) rebuildShuffleOrder(true);
      safeStore.set('gm_queue', JSON.stringify(state.queue));
      renderQueueTab();
      showToast(t('removeFromQueue'), '🗑');
    }
  });
  var actionDelGlobalEl = document.getElementById('actionDeleteGlobal');
  if (actionDelGlobalEl) {
    actionDelGlobalEl.addEventListener('click', function () {
      var target = state.sheetTargetSong;
      closeSheet('dwSheet');
      if (!target || !canDeleteSong(target)) return;
      showConfirmDialog(
        t('confirmDeleteTitle'),
        t('deleteSongConfirmDesc'),
        function () { deleteSongsGlobally([target.id]); }
      );
    });
  }
  async function sendSongToTelegram(song) {
    if (!song) return;
    if (!state.isMember && !state.isAdmin) {
      openContextualGate('featureGateReason', function () { sendSongToTelegram(song); });
      return;
    }
    currentUserId = resolveClientUserId();
    var initStr = (TG && typeof TG.initData === 'string') ? TG.initData : '';
    if ((!currentUserId || currentUserId === 'guest') && !initStr && !hasPreviewFlag) {
      showToast(t('openFromBotErr'), '⚠️');
      return;
    }
    showToast(t('sendingTg'), '📤');
    try {
      var res = await fetch('/api/app/send', {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: currentUserId, uid: currentUserId, sig: currentUserSig, initData: initStr, fileId: song.file_id })
      });
      var d = await res.json();
      if (handleApiMembershipDenied(res, d, function () { sendSongToTelegram(song); })) return;
      if (d && d.ok) showToast(t('sentTg'), '✅');
      else if (d && d.error === 'NO_USER_ID') showToast(t('openFromBotErr'), '⚠️');
      else showToast(t('sendTgErr'), '⚠️');
    } catch (e) {
      showToast(t('connErr'), '⚠️');
    }
  }
  document.getElementById('playerSendTgBtn').addEventListener('click', function () {
    sendSongToTelegram(state.currentSong);
  });

  /* Settings Sheet & Options */
  document.getElementById('settingsBtn').addEventListener('click', function () { openSheet('settingsModal'); });
  document.getElementById('settingsCloseBtn').addEventListener('click', function () { closeSheet('settingsModal'); });
  document.querySelectorAll('.settings-tab-btn').forEach(function (btnEl) {
    btnEl.addEventListener('click', function () {
      document.querySelectorAll('.settings-tab-btn').forEach(function (b) { b.classList.remove('active'); });
      btnEl.classList.add('active');
      document.querySelectorAll('.settings-pane').forEach(function (p) { p.classList.remove('active'); });
      document.getElementById(btnEl.getAttribute('data-pane')).classList.add('active');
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
    row.addEventListener('click', async function () {
      currentLang = row.getAttribute('data-lang');
      safeStore.set('gm_lang', currentLang);
      applyI18n();
      showToast(t('langChanged'), '🌐');
      pushLangToServer(currentLang);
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
    safeStore.set('gm_autoplay_v2', String(state.autoPlay));
    safeStore.set('gm_autoplay', String(state.autoPlay));
    updateOptionsLabels();
  });
  document.getElementById('optOfflineCache').addEventListener('click', function () {
    state.offlineCache = !state.offlineCache;
    safeStore.set('gm_offline_cache', String(state.offlineCache));
    updateOptionsLabels();
  });
  var optLyricsTrBtn = document.getElementById('optLyricsTranslate');
  if (optLyricsTrBtn) {
    optLyricsTrBtn.addEventListener('click', function () {
      state.lyricsTranslateEnabled = !state.lyricsTranslateEnabled;
      safeStore.set('gm_lyr_tr_on', String(state.lyricsTranslateEnabled));
      state.lyricsTranslatedKey = '';
      updateOptionsLabels();
      if (state.lyricsTranslateEnabled) requestLyricsTranslation(state.currentSong);
      else applyLyricsTranslationsToDOM([], '');
    });
  }
  function openLyricsLangPicker(mode) {
    var listEl = document.getElementById('lyricsLangPickerList');
    var titleEl = document.getElementById('lyricsLangPickerTitle');
    if (!listEl || !titleEl) return;
    var isSkip = mode === 'skip';
    titleEl.textContent = t(isSkip ? 'lyrSkipLabel' : 'lyrTargetLabel');
    var curVal = isSkip ? (state.lyricsSkipLang || 'none') : (state.lyricsTargetLang || 'fa');
    var codes = isSkip ? ['none', 'fa', 'en', 'ru', 'ar'] : ['fa', 'en', 'ru', 'ar'];
    var keyMap = { none: 'langNone', fa: 'langFa', en: 'langEn', ru: 'langRu', ar: 'langAr' };
    listEl.innerHTML = '';
    codes.forEach(function (code) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lyrics-lang-option' + (code === curVal ? ' selected' : '');
      btn.innerHTML = '<span>' + escapeHtmlLocal(t(keyMap[code] || 'langFa')) + '</span><span class="lyrics-lang-radio" aria-hidden="true"></span>';
      btn.addEventListener('click', function () {
        if (isSkip) {
          state.lyricsSkipLang = code;
          safeStore.set('gm_lyr_tr_skip', code);
        } else {
          state.lyricsTargetLang = code;
          safeStore.set('gm_lyr_tr_target', code);
        }
        state.lyricsTranslatedKey = '';
        updateOptionsLabels();
        haptic('light');
        closeSheet('lyricsLangPickerSheet');
        if (state.lyricsTranslateEnabled) requestLyricsTranslation(state.currentSong);
      });
      listEl.appendChild(btn);
    });
    openSheet('lyricsLangPickerSheet');
  }
  var lyrSkipBtn = document.getElementById('lyricsSkipLangBtn');
  if (lyrSkipBtn) {
    lyrSkipBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openLyricsLangPicker('skip');
    });
  }
  var lyrTargetBtn = document.getElementById('lyricsTargetLangBtn');
  if (lyrTargetBtn) {
    lyrTargetBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openLyricsLangPicker('target');
    });
  }
  var lyrPickerCloseBtn = document.getElementById('lyricsLangPickerCloseBtn');
  if (lyrPickerCloseBtn) {
    lyrPickerCloseBtn.addEventListener('click', function () { closeSheet('lyricsLangPickerSheet'); });
  }
  applyLyricsStyle(state.lyricsStyle);
  document.querySelectorAll('#optLyricsStyleCard .lyrics-style-option').forEach(function (optBtn) {
    optBtn.addEventListener('click', function () {
      haptic('light');
      applyLyricsStyle(optBtn.getAttribute('data-lyrics-style'));
      showToast(t('lyricsStyleChanged'), '✨');
    });
  });

  var cacheLimitSliderEl = document.getElementById('cacheLimitSlider');
  var cacheLimitBadgeEl = document.getElementById('cacheLimitLiveBadge');
  var pendingCacheLimitMb = state.cacheLimitMb;
  function renderCacheLimitSliderState(sliderIdx) {
    if (!cacheLimitSliderEl || !audioCacheRules) return;
    var maxIdx = audioCacheRules.CACHE_LIMIT_STEPS_MB.length - 1;
    var clamped = Math.max(0, Math.min(maxIdx, Math.round(Number(sliderIdx) || 0)));
    cacheLimitSliderEl.max = String(maxIdx);
    cacheLimitSliderEl.value = String(clamped);
    var pct = maxIdx > 0 ? Math.round((clamped / maxIdx) * 1000) / 10 : 0;
    cacheLimitSliderEl.style.setProperty('--slider-pct', pct + '%');
    pendingCacheLimitMb = audioCacheRules.sliderIndexToLimitMb(clamped);
    var label = audioCacheRules.formatCacheLimitLabel(pendingCacheLimitMb, t('unlimited'));
    if (cacheLimitBadgeEl) {
      cacheLimitBadgeEl.innerHTML = pendingCacheLimitMb === Infinity
        ? escapeHtmlLocal(label)
        : '<bdi dir="ltr">' + escapeHtmlLocal(label) + '</bdi>';
    }
  }
  function openCacheLimitSelector() {
    if (!audioCacheRules) return;
    var startIdx = audioCacheRules.limitMbToSliderIndex(state.cacheLimitMb);
    renderCacheLimitSliderState(startIdx);
    openSheet('cacheLimitSheet');
  }
  document.getElementById('optCacheLimit').addEventListener('click', function () {
    openCacheLimitSelector();
  });
  document.getElementById('cacheLimitTriggerBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    openCacheLimitSelector();
  });
  if (cacheLimitSliderEl) {
    cacheLimitSliderEl.addEventListener('input', function () {
      renderCacheLimitSliderState(cacheLimitSliderEl.value);
    });
  }
  document.getElementById('cacheLimitCloseBtn').addEventListener('click', function () {
    closeSheet('cacheLimitSheet');
  });
  document.getElementById('cacheLimitCancelBtn').addEventListener('click', function () {
    closeSheet('cacheLimitSheet');
  });
  document.getElementById('cacheLimitSaveBtn').addEventListener('click', async function () {
    if (!audioCacheRules) return;
    state.cacheLimitMb = audioCacheRules.normalizeCacheLimitMb(pendingCacheLimitMb);
    safeStore.set('gm_cache_limit_mb', audioCacheRules.serializeCacheLimitStorage(state.cacheLimitMb));
    updateOptionsLabels();
    closeSheet('cacheLimitSheet');
    haptic('light');
    var label = audioCacheRules.formatCacheLimitLabel(state.cacheLimitMb, t('unlimited'));
    showToast(t('cacheLimitChanged', { size: label }), '💾');
    await trimAudioCacheToLimit();
  });

  document.getElementById('optClearAudioCache').addEventListener('click', function () {
    if (cachedAudioStats.count === 0 && smartAssetBytes === 0) {
      showToast(t('cacheEmpty'), 'ℹ️');
      return;
    }
    showConfirmDialog(t('optClearCache'), t('clearCacheConfirm'), async function () {
      await clearAllAudioCache();
      showToast(t('cacheCleared'), '🗑');
    });
  });

  /* Section Sort Popups (Library, Favorites, My Songs, Playlist Detail) */
  function closeAllSortPopups(exceptId) {
    document.querySelectorAll('.sort-popup.open').forEach(function (sp) {
      if (exceptId && sp.id === exceptId) return;
      sp.classList.remove('open');
    });
    document.querySelectorAll('.sort-btn[aria-expanded="true"]').forEach(function (sb) {
      if (exceptId && sb.nextElementSibling && sb.nextElementSibling.id === exceptId) return;
      sb.setAttribute('aria-expanded', 'false');
    });
  }
  function bindSortDropdown(btnId, popupId, stateKey, storageKey, onChange) {
    var btn = document.getElementById(btnId);
    var popup = document.getElementById(popupId);
    if (!btn || !popup) return;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !popup.classList.contains('open');
      closeAllSortPopups(open ? popupId : '');
      popup.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    popup.querySelectorAll('.sort-option').forEach(function (opt) {
      opt.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextSort = opt.getAttribute('data-sort') || 'newest';
        state[stateKey] = sectionSortRules ? sectionSortRules.normalizeSortMode(nextSort) : nextSort;
        safeStore.set(storageKey, state[stateKey]);
        popup.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        applyI18n();
        if (typeof onChange === 'function') onChange();
      });
    });
  }
  bindSortDropdown('sortMenuBtn', 'sortPopup', 'sort', 'gm_sort', function () { fetchSongs(true); });
  bindSortDropdown('favSortMenuBtn', 'favSortPopup', 'favSort', 'gm_fav_sort', renderFavoritesTab);
  bindSortDropdown('mySongsSortMenuBtn', 'mySongsSortPopup', 'mySongsSort', 'gm_mysongs_sort', renderMySongsTab);
  bindSortDropdown('plDetailSortMenuBtn', 'plDetailSortPopup', 'plDetailSort', 'gm_pl_sort', renderPlaylistDetail);
  document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.sort-wrap')) {
      closeAllSortPopups('');
    }
  });

  /* Tabs, Search, Chips, Refresh, Pagination & Two-way Lang Sync */
  var tabScrollPositions = Object.create(null);
  function switchTab(tabId) {
    var previousTabId = state.activeTab;
    if (previousTabId) {
      tabScrollPositions[previousTabId] = Math.max(0, window.scrollY || window.pageYOffset || 0);
    }
    if (state.openPlaylistId != null) closePlaylistDetail();
    if (tabId !== 'tabPlaylists' && state.plSelectMode) exitPlaylistSelectMode();
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.toggle('active', n.getAttribute('data-tab') === tabId);
    });
    state.activeTab = tabId;
    setLibraryControlsHidden(false);
    setOtherSectionChromeHidden(false);
    var targetTabScrollY = Math.max(0, Number(tabScrollPositions[tabId]) || 0);
    smartLibLastScrollY = targetTabScrollY;
    // Pre-render cached state synchronously BEFORE activating the tab so there is zero flash.
    if (tabId === 'tabFavorites') renderFavoritesTab();
    if (tabId === 'tabPlaylists') {
      renderPlaylistsTab();
      renderDiscoverySection();
      if (!state.discoverPlaylists) fetchDiscoverPlaylists();
    }
    if (tabId === 'tabMySongs') renderMySongsTab();
    document.querySelectorAll('.tab-view').forEach(function (v) {
      v.classList.toggle('active', v.id === tabId);
    });
    var isLib = tabId === 'tabLibrary';
    var stickyControlsEl = document.getElementById('libraryControlsSticky');
    if (stickyControlsEl) {
      stickyControlsEl.style.display = isLib ? 'block' : 'none';
      if (isLib) stickyControlsEl.classList.remove('controls-hidden');
    }
    document.getElementById('chipsBar').style.display = isLib ? 'flex' : 'none';
    document.getElementById('libraryToolbar').style.display = isLib ? 'flex' : 'none';
    if (typeof syncTopHeaderHeight === 'function') syncTopHeaderHeight();
    // Restore this tab's own scroll offset after its section becomes active.
    // A second frame lets the browser recalculate the newly visible section height.
    requestAnimationFrame(function () {
      if (state.activeTab !== tabId) return;
      if (Math.abs((window.scrollY || window.pageYOffset || 0) - targetTabScrollY) > 1) {
        window.scrollTo(0, targetTabScrollY);
      }
      smartLibLastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      if (isLib) scheduleLibraryLoadCheck(80);
    });
    // Trigger background updates silently without blocking or flashing UI.
    requestAnimationFrame(function () {
      if (state.activeTab !== tabId) return;
      if (isLib && state.lastLibraryFetchKey !== (state.query.trim() + '|' + state.genre + '|' + state.sort)) fetchSongs(true);
      if (tabId === 'tabMySongs') fetchMySongs({ silent: true });
      if (typeof refreshAllScrubbers === 'function') requestAnimationFrame(refreshAllScrubbers);
    });
  }
  document.querySelectorAll('.nav-item').forEach(function (nav) {
    var lastPointerActivation = 0;
    nav.addEventListener('pointerup', function (e) {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      lastPointerActivation = Date.now();
      switchTab(nav.getAttribute('data-tab'));
    }, { passive: true });
    // Keep keyboard/accessibility activation; ignore the synthetic click after pointerup.
    nav.addEventListener('click', function (e) {
      if (Date.now() - lastPointerActivation < 700) { e.preventDefault(); return; }
      if (e.detail === 0) switchTab(nav.getAttribute('data-tab'));
    });
  });

  function applyGlobalSearchUpdate(val) {
    state.query = val;
    renderFavoritesTab();
    renderPlaylistsTab();
    renderQueueTab();
    renderMySongsTab();
    if (state.openPlaylistId) renderPlaylistDetail();
    if (state.activeTab === 'tabLibrary') fetchSongs(true);
  }

  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');
  var searchTimeout = null;
  searchInput.addEventListener('input', function () {
    var val = searchInput.value;
    searchClear.style.display = val.length > 0 ? 'flex' : 'none';
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(function () { applyGlobalSearchUpdate(val); }, 280);
  });
  searchClear.addEventListener('click', function () {
    searchInput.value = '';
    searchClear.style.display = 'none';
    clearTimeout(searchTimeout);
    applyGlobalSearchUpdate('');
  });

  document.querySelectorAll('.chip').forEach(function (ch) {
    ch.addEventListener('click', function () {
      document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      ch.classList.add('active');
      state.genre = ch.getAttribute('data-genre') || 'channel';
      fetchSongs(true);
    });
  });

  document.getElementById('refreshBtn').addEventListener('click', async function () {
    showToast(t('refreshing'), '↻');
    await smartCacheDeletePrefix('songs:');
    await smartCacheDeletePrefix('songs_index:');
    await smartCacheDeletePrefix('songs_v2:');
    await smartCacheDeletePrefix('songs_index_v2:');
    await smartCacheDeletePrefix('songs_v3:');
    await smartCacheDeletePrefix('songs_index_v3:');
    await smartCacheDeletePrefix('genres_v1');
    await smartCacheDeletePrefix('genres_v2');
    await smartCacheDeletePrefix('genres_v3');
    await smartCacheDeletePrefix('mysongs:');
    refreshGenreChips({ forceNetwork: true });
    fetchSongs(true, 0, { forceNetwork: true });
    if (state.activeTab === 'tabMySongs') fetchMySongs({ forceNetwork: true });
  });
  var smartLibLastScrollY = window.scrollY || window.pageYOffset || 0;
  var smartLibHidden = false;
  var smartSectionChromeHidden = false;
  function setLibraryControlsHidden(nextHidden) {
    if (smartLibHidden === Boolean(nextHidden)) return;
    smartLibHidden = Boolean(nextHidden);
    var el = document.getElementById('libraryControlsSticky');
    if (el) el.classList.toggle('controls-hidden', smartLibHidden);
  }
  function setOtherSectionChromeHidden(nextHidden) {
    smartSectionChromeHidden = Boolean(nextHidden);
    document.querySelectorAll('.section-scroll-chrome').forEach(function (el) {
      el.classList.toggle('section-chrome-hidden', smartSectionChromeHidden && el.closest('.tab-view.active'));
    });
  }
  function handleSmartLibraryScrollChrome() {
    var curY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    var delta = curY - smartLibLastScrollY;
    smartLibLastScrollY = curY;
    if (state.playerOpen || document.body.classList.contains('overlay-scroll-lock')) return;
    var sortOpen = Boolean(document.querySelector('.tab-view.active .sort-popup.open'));
    var searchFocused = document.activeElement && document.activeElement.id === 'searchInput';
    if (sortOpen || searchFocused || curY <= 14) {
      setLibraryControlsHidden(false);
      setOtherSectionChromeHidden(false);
      return;
    }
    if (delta > 6 && curY > 56) {
      if (state.activeTab === 'tabLibrary') setLibraryControlsHidden(true);
      else setOtherSectionChromeHidden(true);
    } else if (delta < -3) {
      setLibraryControlsHidden(false);
      setOtherSectionChromeHidden(false);
    }
  }
  window.addEventListener('scroll', function () {
    if (state.activeTab) tabScrollPositions[state.activeTab] = Math.max(0, window.scrollY || window.pageYOffset || 0);
    handleSmartLibraryScrollChrome();
    if (state.activeTab !== 'tabLibrary' || state.loading || !state.hasMore) return;
    scheduleLibraryLoadCheck(0);
  }, { passive: true });

  document.querySelectorAll('.sample-cover-img').forEach(function (img) {
    img.src = LET_IT_HAPPEN_COVER;
  });

  ['miniCover', 'miniVinylImg', 'vinylCenterArt', 'playerCoverImg', 'lyricsThumb', 'lyricsBackdropImg'].forEach(function (imgId) {
    var el = document.getElementById(imgId);
    if (el) {
      if (!el.getAttribute('src')) el.src = DEFAULT_COVER;
      el.addEventListener('error', function () {
        var rawArt = state.currentSong && state.currentSong.artwork_url ? String(state.currentSong.artwork_url).trim() : '';
        if (!this.dataset.retriedDirect && rawArt && /^https?:\/\//i.test(rawArt) && this.src.indexOf('/api/app/art') !== -1) {
          this.dataset.retriedDirect = '1';
          this.src = rawArt;
          return;
        }
        if (this.src !== DEFAULT_COVER) this.src = DEFAULT_COVER;
      });
    }
  });

  async function waitForTelegramAuthReady(timeoutMs) {
    var until = Date.now() + (Number(timeoutMs) || 2600);
    while (Date.now() < until) {
      var initStr = getTgInitDataString();
      var uid = resolveClientUserId();
      if (initStr || (uid && uid !== 'guest' && currentUserSig)) return { initData: initStr, userId: uid };
      await new Promise(function (resolve) { setTimeout(resolve, 120); });
    }
    return { initData: getTgInitDataString(), userId: resolveClientUserId() };
  }

  async function fetchAdminStatus(opts) {
    var isManual = Boolean(opts && opts.manual);
    // On the first Telegram launch initDataUnsafe.user can appear before the
    // signed initData. Wait briefly so we never send an unauthenticated bootstrap
    // POST that would otherwise be treated as a definitive 401.
    var identity = await waitForTelegramAuthReady(isManual ? 700 : 2600);
    var initStr = identity.initData || getTgInitDataString();
    currentUserId = identity.userId || resolveClientUserId();
    var lastRes = null;
    for (var authAttempt = 0; authAttempt < 4; authAttempt++) {
      try {
        // Re-read Telegram fields every attempt; the WebView can populate initData
        // while the first-open verification is waiting.
        initStr = getTgInitDataString() || initStr;
        currentUserId = resolveClientUserId();
        lastRes = await fetch('/api/app/me', {
          method: 'POST',
          cache: 'no-store',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            uid: currentUserId,
            userId: currentUserId,
            sig: currentUserSig,
            initData: initStr,
            manual: isManual
          })
        });
        // Retry 401 only while signed Telegram data may still be arriving.
        if (lastRes.status === 401 && !initStr && !currentUserSig && authAttempt < 3) {
          await new Promise(function (resolve) { setTimeout(resolve, 240 * (authAttempt + 1)); });
          continue;
        }
        if (!lastRes.ok) {
          var errData = null;
          try { errData = await lastRes.json(); } catch (eJson) {}
          if (errData && errData.guestToken) saveGuestToken(errData.guestToken);
          if (errData && errData.guestPreview) state.guestPreview = errData.guestPreview;
          if (lastRes.status === 503 || (errData && errData.transient)) {
            state.accessState = 'tg_unavailable';
            state.channelChecked = true;
            return {
              ok: false,
              transient: true,
              status: 503,
              error: (errData && errData.error) || 'TG_UNAVAILABLE',
              accessState: 'tg_unavailable',
              isAdmin: false,
              isMember: false
            };
          }
          if (lastRes.status === 403 || (errData && errData.error === 'NOT_CHANNEL_MEMBER')) {
            state.isAdmin = false;
            state.isMember = false;
            state.channelChecked = true;
            return {
              ok: false,
              status: lastRes.status,
              error: (errData && errData.error) || 'NOT_CHANNEL_MEMBER',
              accessState: (errData && errData.accessState) || 'guest_preview',
              guestPreview: errData && errData.guestPreview ? errData.guestPreview : state.guestPreview,
              isAdmin: false,
              isMember: false
            };
          }
          if (lastRes.status === 401) {
            state.isAdmin = false;
            state.isMember = false;
            state.channelChecked = true;
            return {
              ok: false,
              status: 401,
              error: (errData && errData.error) || 'AUTH_REQUIRED',
              accessState: 'guest_preview',
              isAdmin: false,
              isMember: false
            };
          }
          return null;
        }
        var d = await lastRes.json();
        if (!d) return null;
        if (d.guestToken) saveGuestToken(d.guestToken);
        if (d.guestPreview) state.guestPreview = d.guestPreview;
        if (d.preferences && typeof d.preferences.dailyMixNotify === 'boolean') {
          state.dailyMixNotify = d.preferences.dailyMixNotify;
        }
        if (!d.ok) {
          if (d.error === 'NOT_CHANNEL_MEMBER' || d.isMember === false) {
            state.isAdmin = false;
            state.isMember = false;
            state.channelChecked = true;
            return { ok: false, error: d.error || 'NOT_CHANNEL_MEMBER', accessState: d.accessState || 'guest_preview', isAdmin: false, isMember: false };
          }
          return null;
        }
        state.isAdmin = Boolean(d.isAdmin);
        state.isMember = Boolean(d.isMember);
        state.accessState = d.accessState || (state.isMember ? 'member' : 'guest_preview');
        state.channelChecked = true;
        updateAccessStatusPill();
        updateOptionsLabels();
        if (d.quota) {
          state.mySongsQuota = d.quota;
          updateMySongsQuotaBadges();
        }
        if (state.selectMode) updateSelectModeUI();
        if (state.sheetTargetSong && document.getElementById('dwSheet').classList.contains('open')) {
          var delGlobalEl = document.getElementById('actionDeleteGlobal');
          if (delGlobalEl) delGlobalEl.style.display = canDeleteSong(state.sheetTargetSong) ? 'flex' : 'none';
        }
        return d;
      } catch (e) {
        if (authAttempt >= 3 || !navigator.onLine) return null;
        await new Promise(function (resolve) { setTimeout(resolve, 300 * (authAttempt + 1)); });
      }
    }
    return null;
  }

  async function handleStartupDeepLink() {
    var startParam = '';
    try {
      if (TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param) {
        startParam = String(TG.initDataUnsafe.start_param).trim();
      }
      var qp = new URLSearchParams(searchStr);
      if (!startParam) {
        startParam = String(qp.get('tgWebAppStartParam') || qp.get('startapp') || '').trim();
      }
      if (!startParam && location.hash) {
        try {
          var hp = new URLSearchParams(location.hash.replace(/^#/, ''));
          startParam = String(hp.get('tgWebAppStartParam') || hp.get('startapp') || '').trim();
        } catch (eH) {}
      }
      if (!startParam) {
        var initStr = getTgInitDataString();
        if (initStr) {
          try {
            var idp = new URLSearchParams(initStr);
            startParam = String(idp.get('start_param') || '').trim();
          } catch (eI) {}
        }
      }
      var directPlaylistParam = String(qp.get('playlist') || '').trim();
      var plMatch = startParam.match(/^playlist_([a-zA-Z0-9_-]{6,64})$/i);
      var sharedPlToken = directPlaylistParam || (plMatch ? plMatch[1] : '');
      if (sharedPlToken) {
        window.__groveDeepLinkActive = true;
        switchTab('tabPlaylists');
        await openSharedPlaylistByToken(sharedPlToken);
        return;
      }
      if (startParam.toLowerCase() === 'dailymix' || qp.get('tab') === 'dailymix') {
        window.__groveDeepLinkActive = true;
        await openDailyMixView();
        return;
      }
      var directSongParam = qp.get('song') || qp.get('track');
      var targetSongId = 0;
      if (directSongParam && /^\d+$/.test(directSongParam.trim())) {
        targetSongId = parseInt(directSongParam.trim(), 10);
      } else {
        var spMatch = startParam.match(/^song_(\d+)$/i);
        if (spMatch) targetSongId = parseInt(spMatch[1], 10);
      }
      if (startParam === 'mysongs' || qp.get('tab') === 'mysongs') {
        switchTab('tabMySongs');
      }
      if (targetSongId > 0) {
        window.__groveDeepLinkActive = true;
        var d = null;
        if (window.__groveEarlyDeepSongPromise) {
          var earlySongP = window.__groveEarlyDeepSongPromise;
          window.__groveEarlyDeepSongPromise = null;
          try { d = await earlySongP; } catch (eEarly) { d = null; }
        }
        var songKey = 'song_detail:' + String(targetSongId);
        if (!d || !d.ok || !d.song) {
          d = await smartCacheReadJson(songKey, 6 * 3600 * 1000);
        }
        if (!d || !d.ok || !d.song) {
          var res = await fetch('/api/app/song?id=' + encodeURIComponent(String(targetSongId)), {
            cache: 'no-store',
            headers: buildAuthHeaders()
          });
          if (res.status === 403) {
            var errSong = await res.json().catch(function () { return null; });
            if (handleApiMembershipDenied(res, errSong)) return;
          }
          if (!res.ok) return;
          d = await res.json();
          if (d && d.ok && d.song) smartCacheWriteJson(songKey, d);
        } else {
          smartCacheWriteJson(songKey, d);
        }
        if (d && d.ok && d.song) {
          syncTgSafeAreas();
          reanchorFixedChrome();
          openFullPlayer();
          await playSong(d.song, { autoplayDeepLink: true });
        }
      }
    } catch (e) {}
  }

  var channelPollTimer = 0;
  var channelCheckInFlight = false;
  var appContentBooted = false;
  var channelGateEl = document.getElementById('channelGate');
  var channelGateCardEl = document.getElementById('channelGateCard');
  var channelJoinBtnEl = document.getElementById('channelJoinBtn');
  var channelCheckBtnEl = document.getElementById('channelCheckBtn');
  var channelGateAlertEl = document.getElementById('channelGateAlert');
  var channelGateReasonBannerEl = document.getElementById('channelGateReasonBanner');
  var channelGateReasonTextEl = document.getElementById('channelGateReasonText');
  var channelGateBackBtnEl = document.getElementById('channelGateBackBtn');
  var accessStatusPillEl = document.getElementById('accessStatusPill');

  if (accessStatusPillEl) {
    accessStatusPillEl.addEventListener('click', function () {
      if (state.accessState === 'tg_unavailable') {
        verifyMembershipAndBoot({ manual: true });
      } else if (!state.isMember && !state.isAdmin) {
        openContextualGate('featureGateReason', null);
      }
    });
  }
  if (channelGateBackBtnEl) {
    channelGateBackBtnEl.addEventListener('click', function () {
      state.pendingGateAction = null;
      state.gateReasonKey = '';
      hideChannelGate();
      bootAppContent();
    });
  }

  function setChannelGateAlert(visible) {
    if (!channelGateAlertEl) return;
    channelGateAlertEl.classList.toggle('visible', Boolean(visible));
  }

  function setChannelCheckBusy(busy) {
    if (!channelCheckBtnEl) return;
    channelCheckBtnEl.classList.toggle('checking', Boolean(busy));
    channelCheckBtnEl.disabled = Boolean(busy);
  }

  function openChannelLink(e) {
    var href = 'https://t.me/Grove_street_music';
    setChannelGateAlert(false);
    if (TG && typeof TG.openTelegramLink === 'function') {
      if (e) e.preventDefault();
      try { TG.openTelegramLink(href); } catch (err) {}
    }
  }
  if (channelGateCardEl) channelGateCardEl.addEventListener('click', openChannelLink);
  if (channelJoinBtnEl) channelJoinBtnEl.addEventListener('click', openChannelLink);
  if (channelCheckBtnEl) {
    channelCheckBtnEl.addEventListener('click', function () {
      verifyMembershipAndBoot({ manual: true });
    });
  }

  function showChannelGate() {
    state.isMember = false;
    state.channelChecked = true;
    document.body.classList.remove('channel-checking');
    document.body.classList.add('channel-locked');
    if (channelGateReasonBannerEl && channelGateReasonTextEl) {
      if (state.gateReasonKey) {
        channelGateReasonTextEl.textContent = t(state.gateReasonKey);
        channelGateReasonBannerEl.classList.add('visible');
      } else {
        channelGateReasonTextEl.textContent = '';
        channelGateReasonBannerEl.classList.remove('visible');
      }
    }
    if (channelGateBackBtnEl) {
      channelGateBackBtnEl.style.display = 'block';
    }
    if (channelGateEl) channelGateEl.setAttribute('aria-hidden', 'false');
    if (state.playerOpen) closeFullPlayer();
    if (!channelPollTimer) {
      channelPollTimer = setInterval(function () {
        if (document.visibilityState === 'visible' && !state.isMember && document.body.classList.contains('channel-locked')) {
          verifyMembershipAndBoot({ silent: true });
        }
      }, 2500);
    }
  }

  function hideChannelGate() {
    if (channelPollTimer) {
      clearInterval(channelPollTimer);
      channelPollTimer = 0;
    }
    setChannelGateAlert(false);
    setChannelCheckBusy(false);
    document.body.classList.remove('channel-checking', 'channel-locked');
    if (channelGateEl) channelGateEl.setAttribute('aria-hidden', 'true');
  }

  /* Liquid Glass 4-Page Onboarding Guide */
  var guideModalEl = document.getElementById('guideModal');
  var guideSlideBodyEl = document.getElementById('guideSlideBody');
  var guideStepPillEl = document.getElementById('guideStepPill');
  var guideDotsEl = document.getElementById('guideDots');
  var guideSkipBtnEl = document.getElementById('guideSkipBtn');
  var guideNextBtnEl = document.getElementById('guideNextBtn');
  var guideBtnEl = document.getElementById('guideBtn');
  var guideStepIdx = 0;

  var GUIDE_ICONS = [
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8 8 0 0 1-8 8H5.5L2.5 22v-9.5a8 8 0 0 1 8-8h2.5a8 8 0 0 1 8 7z"/><path d="M8.5 10.5h7M8.5 14.2h4.5"/></svg>',
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12M3 12h10M3 18h7"/><path d="M16 18V9l5-1v8"/><circle cx="14.5" cy="18" r="1.5"/></svg>',
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="15" cy="11" r="1" fill="currentColor"/><circle cx="18" cy="13" r="1" fill="currentColor"/></svg>'
  ];

  function renderGuideSlide(idx) {
    var slides = (I18N[currentLang] && Array.isArray(I18N[currentLang].guideSlides))
      ? I18N[currentLang].guideSlides
      : I18N.fa.guideSlides;
    var total = slides.length || 4;
    guideStepIdx = Math.max(0, Math.min(total - 1, Number(idx) || 0));
    var slide = slides[guideStepIdx] || slides[0];
    if (guideStepPillEl) {
      guideStepPillEl.textContent = (guideStepIdx + 1) + ' / ' + total;
    }
    if (guideDotsEl) {
      guideDotsEl.querySelectorAll('.guide-dot').forEach(function (dot, i) {
        dot.classList.toggle('active', i === guideStepIdx);
      });
    }
    if (guideSlideBodyEl && slide) {
      var ptsHtml = (Array.isArray(slide.points) ? slide.points : []).map(function (pt) {
        return '<div class="guide-feature-item"><span class="guide-feature-bullet"></span><span>' + escapeHtmlLocal(pt) + '</span></div>';
      }).join('');
      guideSlideBodyEl.style.animation = 'none';
      void guideSlideBodyEl.offsetWidth;
      guideSlideBodyEl.style.animation = '';
      guideSlideBodyEl.innerHTML =
        '<div class="guide-hero-icon" aria-hidden="true">' + (GUIDE_ICONS[guideStepIdx] || GUIDE_ICONS[0]) + '</div>' +
        '<div class="guide-slide-title">' + escapeHtmlLocal(slide.title) + '</div>' +
        '<div class="guide-slide-desc">' + escapeHtmlLocal(slide.desc) + '</div>' +
        '<div class="guide-feature-chips">' + ptsHtml + '</div>';
    }
    if (guideSkipBtnEl) guideSkipBtnEl.textContent = t('guideSkip');
    if (guideNextBtnEl) {
      guideNextBtnEl.textContent = (guideStepIdx >= total - 1) ? t('guideDone') : t('guideNext');
    }
  }

  function openGuideModal(startIdx) {
    if (!guideModalEl) return;
    renderGuideSlide(typeof startIdx === 'number' ? startIdx : 0);
    guideModalEl.classList.add('open');
    guideModalEl.setAttribute('aria-hidden', 'false');
    pushOverlay('guideModal', closeGuideModal);
  }

  function closeGuideModal(markSeen) {
    if (markSeen !== false) {
      safeStore.set('gm_guide_seen', '1');
    }
    if (guideModalEl) {
      guideModalEl.classList.remove('open');
      guideModalEl.setAttribute('aria-hidden', 'true');
    }
    popOverlay('guideModal');
  }

  if (guideSkipBtnEl) {
    guideSkipBtnEl.addEventListener('click', function () {
      haptic('light');
      closeGuideModal(true);
    });
  }
  if (guideNextBtnEl) {
    guideNextBtnEl.addEventListener('click', function () {
      haptic('light');
      var slides = (I18N[currentLang] && Array.isArray(I18N[currentLang].guideSlides))
        ? I18N[currentLang].guideSlides
        : I18N.fa.guideSlides;
      if (guideStepIdx >= slides.length - 1) {
        closeGuideModal(true);
      } else {
        renderGuideSlide(guideStepIdx + 1);
      }
    });
  }
  if (guideBtnEl) {
    guideBtnEl.addEventListener('click', function () {
      haptic('light');
      openGuideModal(0);
    });
  }
  if (guideModalEl) {
    guideModalEl.addEventListener('click', function (e) {
      if (e.target === guideModalEl) closeGuideModal(true);
    });
  }

  function bootAppContent() {
    if (appContentBooted) return;
    appContentBooted = true;
    hydrateAudioCacheIndex();
    requestPersistentStorageOnce();
    refreshGenreChips();
    var initialLoadPromise = fetchSongs(true);
    fetchDailyMix(false);
    fetchDiscoverPlaylists();
    if (state.isMember || state.isAdmin) {
      fetchMySongs({ forceNetwork: true, silent: true });
      syncPlaylistsToCloud();
      syncFavoritesToCloud();
    }
    var deepLinkJob = handleStartupDeepLink();
    Promise.resolve(initialLoadPromise).then(function () {
      if (state.currentSong && (!state.sectionQueue || state.sectionQueue.length <= 1) && state.songs && state.songs.length > 0) {
        if (playbackQueueRules) {
          playbackQueueRules.setSectionContext(state, state.songs, state.currentSong, 'library');
        } else {
          state.sectionQueue = state.songs.slice();
          state.sectionIndex = state.songs.findIndex(function (s) { return isSameSong(s, state.currentSong); });
          state.queue = state.songs.slice();
          state.queueIndex = state.sectionIndex;
        }
        renderQueueTab();
      }
    }).catch(function () {});
    if (searchStr.indexOf('autostart=1') !== -1) {
      Promise.resolve(initialLoadPromise).then(function () {
        if (state.songs && state.songs.length > 0 && game.mode === 'idle') {
          beginArcadeRun(false);
        }
      }).catch(function () {});
    }
    syncLangFromServer();
    if (safeStore.get('gm_guide_seen', '') !== '1') {
      setTimeout(function () {
        if (!state.playerOpen && !state.currentSong && overlayStack.length === 0 && !window.__groveDeepLinkActive && !document.body.classList.contains('channel-locked')) {
          openGuideModal(0);
        }
      }, 320);
    }
    return deepLinkJob;
  }

  var channelTransientFailures = 0;
  async function verifyMembershipAndBoot(opts) {
    if (channelCheckInFlight) return state.isMember;
    channelCheckInFlight = true;
    var isManual = Boolean(opts && opts.manual);
    var isSilent = Boolean(opts && opts.silent);
    if (isManual) {
      setChannelGateAlert(false);
      setChannelCheckBusy(true);
    }
    try {
      var me = await fetchAdminStatus({ forceNetwork: true, manual: isManual });
      if (me === null && !isManual) {
        await new Promise(function (r) { setTimeout(r, 220); });
        me = await fetchAdminStatus({ forceNetwork: true });
      }
      if (me && me.ok && me.isMember) {
        channelTransientFailures = 0;
        state.isMember = true;
        state.accessState = 'member';
        state.gateReasonKey = '';
        updateAccessStatusPill();
        hideChannelGate();
        bootAppContent();
        syncPlaylistsToCloud();
        syncFavoritesToCloud();
        fetchMySongs({ forceNetwork: true, silent: true });
        if (typeof state.pendingGateAction === 'function') {
          var resumeFn = state.pendingGateAction;
          state.pendingGateAction = null;
          setTimeout(function () { try { resumeFn(); } catch (eResume) {} }, 60);
        }
        return true;
      }
      if (me && me.transient) {
        state.accessState = 'tg_unavailable';
        updateAccessStatusPill();
        if (!appContentBooted) {
          hideChannelGate();
          bootAppContent();
        }
        if (isManual) showToast(t('accessError'), '⚠️');
        return false;
      }
      if (me && me.isMember === false) {
        channelTransientFailures = 0;
        state.isMember = false;
        state.accessState = 'guest_preview';
        updateAccessStatusPill();
        if (isManual || document.body.classList.contains('channel-locked')) {
          showChannelGate();
          if (isManual) setChannelGateAlert(true);
          return false;
        }
        hideChannelGate();
        bootAppContent();
        return false;
      }
      if (isSilent && state.isMember) {
        return true;
      }
      if (!appContentBooted) {
        state.accessState = 'guest_preview';
        updateAccessStatusPill();
        hideChannelGate();
        bootAppContent();
      }
      return state.isMember;
    } finally {
      channelCheckInFlight = false;
      if (isManual) setChannelCheckBusy(false);
    }
  }

  var GROVE_ACTIVE_SESSION_KEY = 'gm_active_session_v1';
  var _lastSessionSaveAt = 0;
  function saveActivePlaybackSnapshot(force) {
    try {
      var now = Date.now();
      if (!force && now - _lastSessionSaveAt < 2500) return;
      _lastSessionSaveAt = now;
      if (!state.currentSong) {
        try { sessionStorage.removeItem(GROVE_ACTIVE_SESSION_KEY); } catch (e0) {}
        try { localStorage.removeItem(GROVE_ACTIVE_SESSION_KEY); } catch (e0b) {}
        return;
      }
      var snap = JSON.stringify({
        song: state.currentSong,
        currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
        wasPlaying: Boolean(audio && !audio.paused),
        playerOpen: Boolean(state.playerOpen),
        activeTab: state.activeTab || 'tabLibrary',
        updatedAt: now
      });
      try { sessionStorage.setItem(GROVE_ACTIVE_SESSION_KEY, snap); } catch (e1) {}
      try { localStorage.setItem(GROVE_ACTIVE_SESSION_KEY, snap); } catch (e2) {}
    } catch (e) {}
  }

  function restoreActivePlaybackSnapshotIfNeeded() {
    try {
      if (state.currentSong || window.__groveDeepLinkActive) return;
      var raw = '';
      var fromSessionStorage = false;
      try {
        raw = sessionStorage.getItem(GROVE_ACTIVE_SESSION_KEY) || '';
        if (raw) fromSessionStorage = true;
      } catch (e1) {}
      if (!raw) {
        try { raw = localStorage.getItem(GROVE_ACTIVE_SESSION_KEY) || ''; } catch (e2) {}
      }
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.song || !parsed.song.file_id) return;
      var ageMs = Date.now() - (Number(parsed.updatedAt) || 0);
      if (!fromSessionStorage && ageMs > 5 * 60 * 1000) return;
      if (ageMs > 30 * 60 * 1000) return;
      state.currentSong = parsed.song;
      if (!Array.isArray(state.sectionQueue) || state.sectionQueue.length === 0) {
        state.sectionQueue = [parsed.song];
        state.sectionIndex = 0;
        if (playbackQueueRules) playbackQueueRules.syncDisplayQueue(state);
      }
      updatePlayerUI(parsed.song);
      document.querySelectorAll('.song-item').forEach(function (el) {
        el.classList.toggle('playing', el.dataset.id === String(parsed.song.id));
      });
      if (typeof loadLyricsForSong === 'function') {
        try { loadLyricsForSong(parsed.song); } catch (eLyr) {}
      }
      if (parsed.activeTab && parsed.activeTab !== state.activeTab) {
        var tabBtn = document.querySelector('.nav-item[data-tab="' + parsed.activeTab + '"]');
        if (tabBtn) tabBtn.click();
      }
      if (parsed.playerOpen) {
        openFullPlayer();
      }
      setPlayingVisuals(false);
      if (parsed.wasPlaying && audio) {
        playSong(parsed.song, { preservePool: true });
      }
    } catch (e) {}
  }

  if (audio) {
    audio.addEventListener('timeupdate', function () { saveActivePlaybackSnapshot(false); });
    audio.addEventListener('pause', function () { saveActivePlaybackSnapshot(true); });
    audio.addEventListener('play', function () { saveActivePlaybackSnapshot(true); });
  }

  applyTheme(state.theme);
  syncTopHeaderHeight();
  applyPlayerMode(state.playerMode);
  applyI18n();
  verifyMembershipAndBoot().then(function (ok) {
    if (ok) restoreActivePlaybackSnapshotIfNeeded();
  }).catch(function () {});

  var GROVE_REENTRY_HIDDEN_KEY = 'gm_webview_hidden_at_v1';
  var GROVE_REENTRY_RELOAD_KEY = 'gm_webview_reload_at_v1';
  var GROVE_REENTRY_PENDING_KEY = 'gm_webview_reload_pending_v1';
  var GROVE_REENTRY_ATTEMPTS_KEY = 'gm_webview_reload_attempts_v1';
  function clearStaleReentryFlags() {
    try {
      localStorage.removeItem(GROVE_REENTRY_HIDDEN_KEY);
      localStorage.removeItem(GROVE_REENTRY_RELOAD_KEY);
      localStorage.removeItem(GROVE_REENTRY_PENDING_KEY);
      localStorage.removeItem(GROVE_REENTRY_ATTEMPTS_KEY);
    } catch (e) {}
  }
  clearStaleReentryFlags();

  function markGroveWebViewInactive() {
    saveActivePlaybackSnapshot(true);
  }
  var lastForegroundSyncAt = 0;
  var lastForegroundLibraryRefreshAt = Date.now();
  function onAppForegrounded() {
    clearStaleReentryFlags();
    var now = Date.now();
    if (now - lastForegroundSyncAt < 600) return;
    lastForegroundSyncAt = now;
    try { reanchorFixedChrome(); } catch (e) {}
    try { ensureSwipeLock(true); } catch (e) {}
    try { wakeVisualLoop(); } catch (e) {}
    verifyMembershipAndBoot({ silent: true }).then(function (ok) {
      if (!ok) return;
      syncLangFromServer();
      if (state.activeTab === 'tabMySongs' && !state.playerOpen && now - lastForegroundLibraryRefreshAt > 60000) {
        lastForegroundLibraryRefreshAt = now;
        fetchMySongs({ forceNetwork: true, silent: true });
      } else if (state.activeTab === 'tabLibrary' && !state.playerOpen && (state.songs.length === 0 || now - lastForegroundLibraryRefreshAt > 300000)) {
        lastForegroundLibraryRefreshAt = now;
        smartCacheDeletePrefix('songs_v2:');
        smartCacheDeletePrefix('songs_index_v2:');
        smartCacheDeletePrefix('songs_v3:');
        smartCacheDeletePrefix('songs_index_v3:');
        smartCacheDeletePrefix('genres_v2');
        smartCacheDeletePrefix('genres_v3');
        fetchSongs(true, 0, { forceNetwork: true });
        refreshGenreChips({ forceNetwork: true });
      }
    }).catch(function () {});
  }
  window.addEventListener('focus', onAppForegrounded);
  window.addEventListener('pageshow', onAppForegrounded);
  window.addEventListener('pagehide', markGroveWebViewInactive);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') markGroveWebViewInactive();
    else if (document.visibilityState === 'visible') onAppForegrounded();
  });
  if (TG && typeof TG.onEvent === 'function' && !window.__groveTgLifecycleBound) {
    window.__groveTgLifecycleBound = true;
    try {
      TG.onEvent('deactivated', markGroveWebViewInactive);
      TG.onEvent('activated', onAppForegrounded);
    } catch (e) {}
  }
  setInterval(function () {
    if (document.visibilityState === 'visible' && state.isMember) syncLangFromServer();
  }, 25000);

  window.__groveBootDone = true;
  // A successful client boot confirms that the document navigation recovered.
  try {
    localStorage.removeItem(GROVE_REENTRY_PENDING_KEY);
    localStorage.removeItem(GROVE_REENTRY_ATTEMPTS_KEY);
    localStorage.removeItem(GROVE_REENTRY_HIDDEN_KEY);
  } catch (e) {}
  var oldErr = document.getElementById('groveBootError');
  if (oldErr) oldErr.remove();
})();`;