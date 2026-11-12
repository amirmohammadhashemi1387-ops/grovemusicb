// ════════════════════════════════════════════════════════════════════════════
// GROVE MUSIC BOT - v7.0 (Full Integrated Code with Mini App v7)
// ════════════════════════════════════════════════════════════════════════════

const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const BOT_USERNAME = 'grovemusicbot';
const ADMIN_IDS = [1113439693, 8480671643];
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';
const MINI_LINK = 'https://t.me/' + BOT_USERNAME + '/app';

const cfg = (e) => ({
  BOT_TOKEN: e.BOT_TOKEN,
  LASTFM: e.LASTFM_API_KEY,
  SP_ID: e.SPOTIFY_CLIENT_ID,
  SP_SEC: e.SPOTIFY_CLIENT_SECRET,
  APIFY: String(e.APIFY_TOKENS || '').split(',').map(s => s.trim()).filter(Boolean)
});

const T = {
  fa: {
    welcome: '👋 به ربات موسیقی Grove خوش آمدید!\n\n🔍 نام آهنگ یا خواننده را بفرستید.\n\n📢 دستورات:\n▪️ /player - پخش موسیقی (ویجت)\n▪️ /app - مینی‌اپ\n▪️ /language - تغییر زبان\n\n🎧 ',
    lang_changed: '✅ فارسی', join_req: '⚠️ ابتدا عضو کانال شوید.', join_btn: '📢 عضویت در کانال', check_join: '✅ تأیید', joined: '✅ تأیید شد!', not_joined: '❌ عضو نشده‌اید!', search_btn: '🔍 جستجو', search_prompt: '🔍 نام آهنگ را بفرستید:', no_results: '❌ یافت نشد.', results: '🔍 نتایج: ', cancel: '❌ لغو', link_btn: '🎵 مشاهده در کانال', sent: '✅ ارسال شد!', post_channel: '📤 ارسال به کانال', send_now: '🚀 فوری', m15: '⏰ ۱۵ دقیقه', m30: '⏰ ۳۰ دقیقه', h1: '⏰ ۱ ساعت', h2: '⏰ ۲ ساعت', imported: '✅ اضافه شد', import_prompt: '📥 حالت ایمپورت فعال شد. آهنگ بفرستید و در آخر /done بزنید.', import_done: '✅ تمام شد.', other_versions: '🎵 سایر نسخه‌ها', add_version: '➕ افزودن نسخه', del_versions: '🗑 حذف', select_version: '🎵 نسخه را انتخاب کنید:', no_versions: '❌ نسخه دیگری نیست.', done: '✅ اتمام', cancel_op: '❌ لغو', close: '🔙 بستن', del_title: '🗑 حذف کن: ', all_del: '🗑 همه حذف شدند', del_prefix: '❌ ', ver_recv: '✅ نسخه دریافت شد. فایل بعدی:', send_files: '📥 فایل‌های دیگر را بفرستید.', now_playing: '🎶 Now Playing', artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:', genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'عضویت', myid: '🆔 آیدی:', rec_error: '⚠️ خطا:', not_found: '❌ شناسایی نشد.', bulkfix: '📦 حالت تعمیر لینک فعال شد.\n\nپست‌های کانال را فوروارد کنید.\nبرای پایان /done بزنید.', bulkfix_done: '✅ حالت تعمیر لینک بسته شد.', link_added: '✅ لینک ثبت شد.', bulkfix_updated: '✅ آپدیت شد', bulkfix_notfound: '⚠️ در دیتابیس پیدا نشد:', invalid_link: '❌ لینک نامعتبر.', not_found_name: '❌ پیدا نشد: ', db_status: '🗄 وضعیت دیتابیس', usage_setmsg: '📝用法:\n/setmsg <rowid> <msg_id>', usage_addlink: '📝用法:\n/addlink <link> <song name>', usage_setgenre: '📝 روش استفاده:\n/setgenre <song name> | <genre>\nیا /setgenre #12 | Phonk', must_be_numbers: '❌ اعداد باید معتبر باشند.', row_not_found: '❌ ردیف پیدا نشد: ', updated: '✅ آپدیت شد:', no_rows: '❌ ردیفی یافت نشد: ', dedupe_start: '🔄 اصلاح تکراری‌ها...', dedupe_done: '✅ اصلاح تکراری تمام شد.', stats_title: '📊 آمار', stats_total: 'کل آهنگ‌ها:', stats_linked: 'دارای لینک:', stats_missing: 'فاقد لینک:', stats_top: 'برترین خواننده‌ها:', random_empty: '❌ آهنگی در دیتابیس نیست.', purge_start: '🧹 پاکسازی...', purge_done: '✅ پاکسازی تمام شد!', video_received: '🎬 ویدیو دریافت شد. لینک پست کانال را بفرستید.', song_not_found_db: '❌ آهنگ در دیتابیس پیدا نشد.', invalid_link_format: '❌ فرمت لینک اشتباه است.', app_btn: '🟣 مینی‌اپ', widget_btn: '🎛 ویجت پلیر', game_sent: '🎮 ویجت بازی ارسال شد؛ از فلش بالای تلگرام مینی‌اپ را کوچک کن.', only_private: '⚠️ فقط در چت خصوصی.'
  },
  en: {
    welcome: '👋 Welcome to Grove Music Bot!\n\n🔍 Send a song or artist name.\n\n📢 Commands:\n▪️ /player - Music widget\n▪️ /app - Mini App\n▪️ /language - Language\n\n🎧 ',
    lang_changed: '✅ English', join_req: '⚠️ Join the channel first.', join_btn: '📢 Join Channel', check_join: '✅ Check', joined: '✅ Confirmed!', not_joined: '❌ Not joined!', search_btn: '🔍 Search', search_prompt: '🔍 Send song name:', no_results: '❌ Not found.', results: '🔍 Results: ', cancel: '❌ Cancel', link_btn: '🎵 View in Channel', sent: '✅ Sent!', post_channel: '📤 Post to Channel', send_now: '🚀 Now', m15: '⏰ 15 min', m30: '⏰ 30 min', h1: '⏰ 1 hour', h2: '⏰ 2 hours', imported: '✅ Added', import_prompt: '📥 Import mode. Send /done when finished.', import_done: '✅ Done.', other_versions: '🎵 Other Versions', add_version: '➕ Add Version', del_versions: '🗑 Delete', select_version: '🎵 Select version:', no_versions: '❌ No other versions.', done: '✅ Done', cancel_op: '❌ Cancel', close: '🔙 Close', del_title: '🗑 Delete: ', all_del: '🗑 All deleted', del_prefix: '❌ ', ver_recv: '✅ Version received. Next file:', send_files: '📥 Send more files.', now_playing: '🎶 Now Playing', artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:', genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'Join', myid: '🆔 ID:', rec_error: '⚠️ Error: ', not_found: '❌ Not recognized.', bulkfix: '📦 Link Fix Mode.\n\nForward channel posts here.\nSend /done when finished.', bulkfix_done: '✅ Link Fix Mode closed.', link_added: '✅ Link added.', bulkfix_updated: '✅ Updated', bulkfix_notfound: '⚠️ Not found in DB:', invalid_link: '❌ Invalid link.', not_found_name: '❌ Not found: ', db_status: '🗄 DB Status', usage_setmsg: '📝 Usage:\n/setmsg <rowid> <msg_id>', usage_addlink: '📝 Usage:\n/addlink <link> <song name>', usage_setgenre: '📝 Usage:\n/setgenre <song name> | <genre>', must_be_numbers: '❌ Numbers must be valid.', row_not_found: '❌ Row not found: ', updated: '✅ Updated:', no_rows: '❌ No rows matching: ', dedupe_start: '🔄 Fixing duplicates...', dedupe_done: '✅ Dedupe completed.', stats_title: '📊 Statistics', stats_total: 'Total songs:', stats_linked: 'With link:', stats_missing: 'Missing link:', stats_top: 'Top artists:', random_empty: '❌ No songs in DB.', purge_start: '🧹 Cleaning...', purge_done: '✅ Purge complete!', video_received: '🎬 Video received. Send the channel post link.', song_not_found_db: '❌ Song not found in DB.', invalid_link_format: '❌ Invalid link format.', app_btn: '🟣 Mini App', widget_btn: '🎛 Player Widget', game_sent: '🎮 Game widget sent; minimize the Mini App from Telegram’s chevron.', only_private: '⚠️ Private chat only.'
  },
  ru: {
    welcome: '👋 Добро пожаловать в Grove Music Bot!\n\n🔍 Отправьте название трека.\n\n📢 Команды:\n▪️ /player - Виджет\n▪️ /app - Мини-приложение\n▪️ /language - Язык\n\n🎧 ',
    lang_changed: '✅ Русский', join_req: '⚠️ Сначала подпишитесь на канал.', join_btn: '📢 Подписаться', check_join: '✅ Проверить', joined: '✅ Подтверждено!', not_joined: '❌ Не подписаны!', search_btn: '🔍 Поиск', search_prompt: '🔍 Отправьте название:', no_results: '❌ Не найдено.', results: '🔍 Результаты: ', cancel: '❌ Отмена', link_btn: '🎵 Посмотреть', sent: '✅ Отправлено!', post_channel: '📤 Пост в канал', send_now: '🚀 Сейчас', m15: '⏰ 15 мин', m30: '⏰ 30 мин', h1: '⏰ 1 час', h2: '⏰ 2 часа', imported: '✅ Добавлено', import_prompt: '📥 Режим импорта. /done для завершения.', import_done: '✅ Готово.', other_versions: '🎵 Другие версии', add_version: '➕ Добавить', del_versions: '🗑 Удалить', select_version: '🎵 Выберите:', no_versions: '❌ Нет версий.', done: '✅ Готово', cancel_op: '❌ Отмена', close: '🔙 Закрыть', del_title: '🗑 Удалить: ', all_del: '🗑 Всё удалено', del_prefix: '❌ ', ver_recv: '✅ Версия получена.', send_files: '📥 Файлы:', now_playing: '🎶 Now Playing', artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:', genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'Подписаться', myid: '🆔 ID:', rec_error: '⚠️ Ошибка:', not_found: '❌ Не распознано.', bulkfix: '📦 Режим ссылок.\n\nПересылайте посты.\n/done для завершения.', bulkfix_done: '✅ Закрыто.', link_added: '✅ Ссылка добавлена.', bulkfix_updated: '✅ Обновлено', bulkfix_notfound: '⚠️ Не найдено:', invalid_link: '❌ Неверная ссылка.', not_found_name: '❌ Не найдено: ', db_status: '🗄 Статус БД', usage_setmsg: '📝 /setmsg <rowid> <msg_id>', usage_addlink: '📝 /addlink <link> <song>', usage_setgenre: '📝 /setgenre <song> | <genre>', must_be_numbers: '❌ Числа неверны.', row_not_found: '❌ Строка не найдена: ', updated: '✅ Обновлено:', no_rows: '❌ Нет строк: ', dedupe_start: '🔄 Исправление...', dedupe_done: '✅ Готово.', stats_title: '📊 Статистика', stats_total: 'Всего:', stats_linked: 'Со ссылкой:', stats_missing: 'Без ссылки:', stats_top: 'Топ:', random_empty: '❌ Нет треков.', purge_start: '🧹 Очистка...', purge_done: '✅ Готово!', video_received: '🎬 Видео получено. Отправьте ссылку.', song_not_found_db: '❌ Трек не найден.', invalid_link_format: '❌ Неверный формат.', app_btn: '🟣 Мини-приложение', widget_btn: '🎛 Виджет', game_sent: '🎮 Виджет отправлен.', only_private: '⚠️ Только личный чат.'
  },
  ar: {
    welcome: '👋 مرحباً بك في Grove Music Bot!\n\n🔍 أرسل اسم الأغنية أو الفنان.\n\n📢 الأوامر:\n▪️ /player - مشغل\n▪️ /app - التطبيق\n▪️ /language - اللغة\n\n🎧 ',
    lang_changed: '✅ العربية', join_req: '⚠️ انضم للقناة.', join_btn: '📢 انضم', check_join: '✅ تحقق', joined: '✅ تم!', not_joined: '❌ لم تنضم!', search_btn: '🔍 بحث', search_prompt: '🔍 أرسل الاسم:', no_results: '❌ لا يوجد.', results: '🔍 النتائج: ', cancel: '❌ إلغاء', link_btn: '🎵 عرض', sent: '✅ تم الإرسال!', post_channel: '📤 نشر', send_now: '🚀 الآن', m15: '⏰ 15 د', m30: '⏰ 30 د', h1: '⏰ ساعة', h2: '⏰ ساعتان', imported: '✅ تمت الإضافة', import_prompt: '📥 وضع الاستيراد. /done للإنهاء.', import_done: '✅ تم.', other_versions: '🎵 نسخ أخرى', add_version: '➕ إضافة', del_versions: '🗑 حذف', select_version: '🎵 اختر:', no_versions: '❌ لا نسخ.', done: '✅ تم', cancel_op: '❌ إلغاء', close: '🔙 إغلاق', del_title: '🗑 حذف: ', all_del: '🗑 حُذف الكل', del_prefix: '❌ ', ver_recv: '✅ تم الاستلام.', send_files: '📥 المزيد:', now_playing: '🎶 Now Playing', artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:', genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'انضم', myid: '🆔 ID:', rec_error: '⚠️ خطأ:', not_found: '❌ لم يتم التعرف.', bulkfix: '📦 وضع الروابط.\n\nأعد توجيه المنشورات.\n/done للإنهاء.', bulkfix_done: '✅ تم الإغلاق.', link_added: '✅ تمت الإضافة.', bulkfix_updated: '✅ تم التحديث', bulkfix_notfound: '⚠️ غير موجود:', invalid_link: '❌ رابط غير صالح.', not_found_name: '❌ غير موجود: ', db_status: '🗄 حالة القاعدة', usage_setmsg: '📝 /setmsg <rowid> <msg_id>', usage_addlink: '📝 /addlink <link> <song>', usage_setgenre: '📝 /setgenre <song> | <genre>', must_be_numbers: '❌ أرقام غير صالحة.', row_not_found: '❌ الصف غير موجود: ', updated: '✅ تم التحديث:', no_rows: '❌ لا صفوف: ', dedupe_start: '🔄 إصلاح...', dedupe_done: '✅ تم.', stats_title: '📊 إحصائيات', stats_total: 'الإجمالي:', stats_linked: 'بروابط:', stats_missing: 'بدون:', stats_top: 'الأبرز:', random_empty: '❌ لا أغاني.', purge_start: '🧹 تنظيف...', purge_done: '✅ تم!', video_received: '🎬 تم استلام الفيديو. أرسل الرابط.', song_not_found_db: '❌ الأغنية غير موجودة.', invalid_link_format: '❌ تنسيق غير صالح.', app_btn: '🟣 التطبيق', widget_btn: '🎛 الأداة', game_sent: '🎮 تم إرسال الأداة.', only_private: '⚠️チャット خاص فقط.'
  }
};

// ── Core Helpers ─────────────────────────────────────────────────────────────

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const buildChannelLink = id => 'https://t.me/' + CHANNEL_USERNAME + '/' + id;

async function tgApi(m, p, env) {
  const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/' + m, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p)
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || m + ' failed');
  return d;
}

const btn = (text, extra = {}, style = 'primary') => Object.assign({ text, style }, extra);
function sanitizeKeyboard(kb, isChannel) {
  const out = [];
  for (const row of (kb && kb.inline_keyboard) || []) {
    const r = [];
    for (const b of row) {
      if (!b || !b.text) continue;
      const c = { text: b.text };
      if (b.url) c.url = b.url;
      else if (b.callback_data) c.callback_data = b.callback_data;
      else if (b.web_app) {
        if (isChannel) c.url = MINI_LINK;
        else c.web_app = b.web_app;
      } else continue;
      if (['primary', 'danger', 'success'].includes(b.style)) c.style = b.style;
      r.push(c);
    }
    if (r.length) out.push(r);
  }
  return { inline_keyboard: out };
}

async function ensureSchema(env) {
  const qs = [
    `CREATE TABLE IF NOT EXISTS songs (file_id TEXT PRIMARY KEY, title TEXT, artist TEXT, channel_msg_id INTEGER, album TEXT, genre TEXT, artwork_url TEXT)`,
    `CREATE TABLE IF NOT EXISTS versions (version_id TEXT PRIMARY KEY, song_key TEXT, label TEXT, file_id TEXT)`,
    `CREATE TABLE IF NOT EXISTS user_states (chat_id INTEGER PRIMARY KEY, lang TEXT DEFAULT 'fa', state_type TEXT, payload TEXT)`,
    `CREATE TABLE IF NOT EXISTS pending_posts (post_id TEXT PRIMARY KEY, data TEXT)`,
    `CREATE TABLE IF NOT EXISTS schedules (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id TEXT, target_time INTEGER, data TEXT)`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
    `CREATE TABLE IF NOT EXISTS autogenre_jobs (song_rowid INTEGER PRIMARY KEY, status TEXT DEFAULT 'done', attempts INTEGER DEFAULT 0, last_error TEXT, updated_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS widget_bindings (wid TEXT PRIMARY KEY, song_rowid INTEGER, user_id INTEGER, updated_at TEXT)`
  ];
  for (const q of qs) {
    try { await env.MY_DB.prepare(q).run(); } catch (e) {}
  }
  // Add missing columns for lyrics
  for (const c of ['artwork_url TEXT', 'lyrics TEXT', 'lyrics_lrc TEXT', 'lyrics_checked INTEGER DEFAULT 0']) {
    try { await env.MY_DB.prepare('ALTER TABLE songs ADD COLUMN ' + c).run(); } catch (e) {}
  }
}

const getUserLang = async (id, env) => {
  const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(id).first();
  return (r && r.lang) || 'fa';
};
const setUserLang = async (id, l, env) => env.MY_DB.prepare("INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang").bind(id, l).run();
const getState = (id, env) => env.MY_DB.prepare('SELECT state_type,payload FROM user_states WHERE chat_id=?').bind(id).first();
const setState = (id, t, p, env) => env.MY_DB.prepare('INSERT INTO user_states(chat_id,state_type,payload) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload').bind(id, t, p || '').run();
const clearState = (id, env) => env.MY_DB.prepare('DELETE FROM user_states WHERE chat_id=?').bind(id).run();

function getSongKey(a, t) {
  const s = (a + ' ' + t).toLowerCase().trim();
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 's' + (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

function genreCaseSql(column = 'genre') {
  const g = `lower(COALESCE(${column}, ''))`;
  return `CASE
    WHEN ${g} LIKE '%phonk%' OR ${g} LIKE '%funk%' THEN 'Phonk / Funk'
    WHEN ${g} LIKE '%jazz%' OR ${g} LIKE '%classic%' OR ${g} LIKE '%orchestra%' THEN 'Jazz / Classical'
    WHEN ${g} LIKE '%hip%' OR ${g} LIKE '%rap%' OR ${g} LIKE '%trap%' OR ${g} LIKE '%drill%' OR ${g} LIKE '%grime%' OR ${g} LIKE '%pop%' OR ${g} LIKE '%rock%' OR ${g} LIKE '%grunge%' OR ${g} LIKE '%punk%' OR ${g} LIKE '%emo%' OR ${g} LIKE '%alternative%' THEN 'Hip-Hop / Pop / Rock'
    WHEN ${g} LIKE '%electronic%' OR ${g} LIKE '%electronica%' OR ${g} LIKE '%edm%' OR ${g} LIKE '%house%' OR ${g} LIKE '%techno%' OR ${g} LIKE '%trance%' OR ${g} LIKE '%dubstep%' OR ${g} LIKE '%drum and bass%' OR ${g} LIKE '%dnb%' OR ${g} LIKE '%synthwave%' OR ${g} LIKE '%electro%' OR ${g} LIKE '%dance%' THEN 'Electronic'
    WHEN ${g} LIKE '%metal%' THEN 'Metal'
    WHEN ${g} LIKE '%country%' OR ${g} LIKE '%bluegrass%' THEN 'Country'
    WHEN ${g} LIKE '%r&b%' OR ${g} LIKE '%rnb%' OR ${g} LIKE '%soul%' THEN 'R&B / Soul'
    ELSE NULL END`;
}

const checkMembership = async (id, env) => {
  try {
    const r = await tgApi('getChatMember', { chat_id: CHANNEL_ID, user_id: id }, env);
    return ['creator', 'administrator', 'member'].includes(r.result.status);
  } catch (e) { return false; }
};

async function saveSongToIndex(fileId, title, artist, msgId, env, album, genre, artwork) {
  const ex = await env.MY_DB.prepare('SELECT channel_msg_id,album,genre,artwork_url FROM songs WHERE file_id=?').bind(fileId).first();
  const al = (album && String(album).trim()) || ((ex && ex.album) || '');
  let g = (genre && String(genre).trim()) || ((ex && ex.genre) || '');
  if (!g || g === 'Other') {
    const v = (artist + ' ' + title).toLowerCase();
    g = /phonk|drift/.test(v) ? 'Phonk' : /funk|\bmc |\bdj |baile/.test(v) ? 'Funk' : /pop/.test(v) ? 'Pop' : /rock/.test(v) ? 'Rock' : /rap|hip|trap/.test(v) ? 'Hip-Hop' : /remix|edm|electro|house/.test(v) ? 'Electronic' : 'Other';
  }
  const art = artwork || ((ex && ex.artwork_url) || '');
  if (ex) {
    const m = (msgId && msgId > 0) ? msgId : ex.channel_msg_id;
    await env.MY_DB.prepare('UPDATE songs SET title=?,artist=?,channel_msg_id=?,album=?,genre=?,artwork_url=? WHERE file_id=?').bind(title, artist, m, al, g, art, fileId).run();
  } else {
    await env.MY_DB.prepare('INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url) VALUES(?,?,?,?,?,?,?)').bind(fileId, title, artist, msgId || null, al, g, art).run();
  }
}

// ── Mini App Logic ───────────────────────────────────────────────────────────

async function ensureMiniSchema(env) {
  for (const q of [
    "CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT)",
    "CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY,lang TEXT DEFAULT 'fa',state_type TEXT,payload TEXT)",
    "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)"
  ]) { try { await env.MY_DB.prepare(q).run(); } catch (e) {} }
  for (const c of ['artwork_url TEXT', 'lyrics TEXT', 'lyrics_lrc TEXT', 'lyrics_checked INTEGER DEFAULT 0']) {
    try { await env.MY_DB.prepare('ALTER TABLE songs ADD COLUMN ' + c).run(); } catch (e) {}
  }
}

function parseLRC(lrc) {
  if (!lrc) return [];
  const out = []; let offset = 0;
  const stamp = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
  for (const raw of String(lrc).split(/\r?\n/)) {
    const off = raw.match(/^\[offset:\s*(-?\d+)\s*\]/i);
    if (off) { offset = parseInt(off[1], 10) / 1000; continue; }
    if (/^\s*\[(ar|ti|al|au|by|re|ve|length|tool|lr|id|hash|sign|qq|total|offset):/i.test(raw)) continue;
    stamp.lastIndex = 0;
    const ms = [...raw.matchAll(stamp)];
    if (!ms.length) continue;
    const text = raw.replace(stamp, '').trim();
    if (!text) continue;
    for (const m of ms) {
      const t = parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + (m[3] ? parseInt(m[3].padEnd(3, '0'), 10) / 1000 : 0) + offset;
      out.push({ t: Math.max(0, t), text });
    }
  }
  out.sort((a, b) => a.t - b.t);
  const clean = [];
  for (let i = 0; i < out.length; i++) {
    if (i && out[i].t - out[i - 1].t > 8) clean.push({ t: out[i - 1].t + 3, text: '♪' });
    clean.push(out[i]);
  }
  return clean;
}

function cleanTrackTitle(s) {
  return String(s || '')
    .replace(/\((?:feat|ft|with)\.?[^)]*\)/gi, '')
    .replace(/\[(?:feat|ft|with)\.?[^\]]*\]/gi, '')
    .replace(/\((?:official\s*)?(?:audio|video|lyrics?|visualizer|music video)\)/gi, '')
    .replace(/\((?:super\s*)?(?:slowed|sped up|speed up|reverb|remix|edit|version|mix)[^)]*\)/gi, '')
    .replace(/-\s*(?:remaster(?:ed)?|radio edit|single version).*$/gi, '')
    .replace(/\s+/g, ' ').trim();
}

async function fetchLyricsProviders(artist, title) {
  const A = cleanTrackTitle(artist), T2 = cleanTrackTitle(title);
  const H = { 'User-Agent': 'GroveMusicBot/7.0 (+https://t.me/' + CHANNEL_USERNAME + ')' };
  for (const q of [
    'https://lrclib.net/api/get?artist_name=' + encodeURIComponent(A) + '&track_name=' + encodeURIComponent(T2),
    'https://lrclib.net/api/search?artist_name=' + encodeURIComponent(A) + '&track_name=' + encodeURIComponent(T2)
  ]) {
    try {
      const r = await fetch(q, { headers: H, signal: AbortSignal.timeout(7000) });
      if (!r.ok) continue;
      const d = await r.json();
      const rec = Array.isArray(d) ? (d.find(x => x.syncedLyrics) || d.find(x => x.plainLyrics)) : d;
      if (rec && (rec.syncedLyrics || rec.plainLyrics)) {
        return { lrc: rec.syncedLyrics || '', plain: (rec.plainLyrics || '').trim(), src: 'lrclib' };
      }
    } catch (e) {}
  }
  try {
    const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(A) + '/' + encodeURIComponent(T2), { signal: AbortSignal.timeout(7000) });
    if (r.ok) { const d = await r.json(); if (d.lyrics) return { lrc: '', plain: String(d.lyrics).replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), src: 'ovh' }; }
  } catch (e) {}
  return { lrc: '', plain: '', src: '' };
}

async function findArtworkFallback(a, t) {
  try {
    const r = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(cleanTrackTitle(a) + ' ' + cleanTrackTitle(t)) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    if (d.results && d.results[0] && d.results[0].artworkUrl100) return d.results[0].artworkUrl100.replace('100x100bb', '600x600bb');
  } catch (e) {}
  try {
    const r = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(cleanTrackTitle(a) + ' ' + cleanTrackTitle(t)), { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    if (d.data && d.data[0] && d.data[0].album) return d.data[0].album.cover_xl || null;
  } catch (e) {}
  return null;
}

const miniFpCache = new Map();
async function miniResolvePath(fId, env) {
  if (miniFpCache.has(fId)) return miniFpCache.get(fId);
  const fi = await tgApi('getFile', { file_id: fId }, env);
  const p = fi.result.file_path;
  miniFpCache.set(fId, p);
  if (miniFpCache.size > 400) miniFpCache.delete(miniFpCache.keys().next().value);
  return p;
}
const mjson = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function handleMiniApp(request, url, env) {
  const path = url.pathname;
  if (path === '/app' || path === '/app/') {
    await ensureMiniSchema(env);
    return new Response(buildMiniAppHTML(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  }
  if (path.startsWith('/audio/')) {
    const fId = path.split('/')[2];
    if (!fId) return new Response('Missing', { status: 400 });
    try {
      const fp = await miniResolvePath(decodeURIComponent(fId), env);
      const rg = request.headers.get('Range');
      const up = await fetch('https://api.telegram.org/file/bot' + cfg(env).BOT_TOKEN + '/' + fp, { headers: rg ? { Range: rg } : {} });
      const h = new Headers(up.headers);
      h.set('Accept-Ranges', 'bytes');
      h.set('Cache-Control', 'public, max-age=31536000, immutable');
      h.set('Access-Control-Allow-Origin', '*');
      if (!h.get('Content-Type')) h.set('Content-Type', 'audio/mpeg');
      return new Response(up.body, { status: up.status, headers: h });
    } catch (e) { return new Response('Audio error', { status: 500 }); }
  }
  if (!path.startsWith('/api/app/')) return null;
  await ensureMiniSchema(env);

  const bucket = "COALESCE(" + genreCaseSql('genre') + ",'Other')";
  const cols = 'rowid AS id,title,artist,album,genre,channel_msg_id,' + bucket + ' AS bucket';

  try {
    if (path === '/api/app/genres' && request.method === 'GET') {
      const tot = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL').first();
      const { results } = await env.MY_DB.prepare('SELECT ' + bucket + ' AS name,COUNT(*) AS count FROM songs WHERE file_id IS NOT NULL GROUP BY ' + bucket + " HAVING name!='Other' ORDER BY count DESC,name").all();
      return mjson({ total: (tot && tot.c) || 0, genres: results || [] });
    }
    if (path === '/api/app/songs' && request.method === 'GET') {
      const genre = (url.searchParams.get('genre') || 'All').slice(0, 60);
      const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
      const sort = (url.searchParams.get('sort') || 'title').slice(0, 10);
      const page = Math.max(0, parseInt(url.searchParams.get('page') || '0', 10) || 0);
      const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '24', 10) || 24));
      const order = ({ title: 'lower(title)', artist: 'lower(artist)', newest: 'rowid DESC' })[sort] || 'lower(title)';
      const where = ['file_id IS NOT NULL'], binds = [];
      if (genre !== 'All') { where.push(bucket + '=?'); binds.push(genre); }
      if (q) { const like = '%' + q.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%'; where.push("(lower(title) LIKE ? ESCAPE '\\' OR lower(artist) LIKE ? ESCAPE '\\')"); binds.push(like, like); }
      const cl = where.join(' AND ');
      const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE ' + cl).bind(...binds).first();
      const total = (c && c.c) || 0, pages = Math.max(1, Math.ceil(total / limit)), sp = Math.min(page, pages - 1);
      const { results } = await env.MY_DB.prepare('SELECT ' + cols + ' FROM songs WHERE ' + cl + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?').bind(...binds, limit, sp * limit).all();
      return mjson({ total, total_pages: pages, page: sp, songs: results || [] });
    }
    if (path === '/api/app/random' && request.method === 'GET') {
      const s = await env.MY_DB.prepare('SELECT ' + cols + ' FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
      return mjson({ song: s || null });
    }
    if (path === '/api/app/song' && request.method === 'GET') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) return mjson({ error: 'bad id' }, 400);
      const s = await env.MY_DB.prepare('SELECT ' + cols + ',file_id FROM songs WHERE rowid=?').bind(id).first();
      return s ? mjson({ song: s }) : mjson({ error: 'not found' }, 404);
    }
    if (path === '/api/app/art' && request.method === 'GET') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) return new Response('', { status: 404 });
      const s = await env.MY_DB.prepare('SELECT artist,title,artwork_url FROM songs WHERE rowid=?').bind(id).first();
      if (!s) return new Response('', { status: 404 });
      let art = s.artwork_url;
      if (!art) { art = await findArtworkFallback(s.artist, s.title); if (art) { try { await env.MY_DB.prepare('UPDATE songs SET artwork_url=? WHERE rowid=?').bind(art, id).run(); } catch (e) {} } }
      if (!art) return new Response('', { status: 404 });
      const up = await fetch(art, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) });
      if (!up.ok) return new Response('', { status: 404 });
      const h = new Headers(up.headers);
      h.set('Cache-Control', 'public, max-age=2592000');
      h.set('Access-Control-Allow-Origin', '*');
      return new Response(up.body, { status: 200, headers: h });
    }
    if (path === '/api/app/lyrics' && request.method === 'GET') {
      const id = Number(url.searchParams.get('id'));
      const refresh = url.searchParams.get('refresh') === '1';
      if (!Number.isSafeInteger(id) || id <= 0) return mjson({ synced: [], plain: '' });
      const s = await env.MY_DB.prepare('SELECT artist,title,lyrics,lyrics_lrc,lyrics_checked FROM songs WHERE rowid=?').bind(id).first();
      if (!s) return mjson({ synced: [], plain: '' });
      const now = Math.floor(Date.now() / 1000);
      let lrc = s.lyrics_lrc || '', plain = s.lyrics || '';
      const stale = !lrc && !plain && (!s.lyrics_checked || now - s.lyrics_checked > 86400);
      if (refresh || (!lrc && !plain && stale)) {
        const got = await fetchLyricsProviders(s.artist, s.title);
        lrc = got.lrc; plain = got.plain;
        try { await env.MY_DB.prepare('UPDATE songs SET lyrics=?,lyrics_lrc=?,lyrics_checked=? WHERE rowid=?').bind(plain.slice(0, 9000), lrc.slice(0, 14000), now, id).run(); } catch (e) {}
      }
      return mjson({ synced: parseLRC(lrc), plain, source: lrc ? 'lrclib' : (plain ? 'text' : '') });
    }
    if (path === '/api/app/lang' && request.method === 'POST') {
      const b = await request.json().catch(() => null);
      const u = await verifyMiniAppAuth(b && b.initData, env);
      if (!u) return mjson({ lang: 'fa' });
      if (b && b.set && ['fa', 'en', 'ru', 'ar'].includes(b.set)) {
        await env.MY_DB.prepare('INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang').bind(u.id, b.set).run();
        return mjson({ lang: b.set });
      }
      return mjson({ lang: await getUserLang(u.id, env) });
    }
    if (path === '/api/app/delete' && request.method === 'POST') {
      const b = await request.json().catch(() => null);
      const u = await verifyMiniAppAuth(b && b.initData, env);
      if (!u || !ADMIN_IDS.includes(u.id)) return mjson({ ok: false }, 403);
      const ids = (b.ids || []).map(Number).filter(n => Number.isSafeInteger(n) && n > 0).slice(0, 100);
      for (const id of ids) await env.MY_DB.prepare('DELETE FROM songs WHERE rowid=?').bind(id).run();
      return mjson({ ok: true, deleted: ids.length });
    }
    if (path === '/api/app/send' && request.method === 'POST') {
      const b = await request.json().catch(() => null);
      const u = await verifyMiniAppAuth(b && b.initData, env);
      if (!u) return mjson({ ok: false, error: 'unauthorized' }, 401);
      const s = await env.MY_DB.prepare('SELECT title,artist,file_id,channel_msg_id FROM songs WHERE rowid=?').bind(Number(b.id)).first();
      if (!s || !s.file_id) return mjson({ ok: false }, 404);
      const p = { chat_id: u.id, audio: s.file_id, title: s.title, performer: s.artist, caption: '🎵 <b>' + escapeHtml(s.artist) + '</b> — ' + escapeHtml(s.title) + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>', parse_mode: 'HTML' };
      if (s.channel_msg_id > 0) p.reply_markup = { inline_keyboard: [[{ text: '🎵 View in channel', url: buildChannelLink(s.channel_msg_id), style: 'primary' }]] };
      await tgApi('sendAudio', p, env);
      return mjson({ ok: true });
    }
    return mjson({ error: 'not found' }, 404);
  } catch (e) { return mjson({ error: 'request failed' }, 500); }
}

async function verifyMiniAppAuth(initData, env) {
  if (!initData || typeof initData !== 'string') return null;
  const p = new URLSearchParams(initData);
  const h = p.get('hash'); if (!h) return null;
  p.delete('hash');
  const cs = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const enc = new TextEncoder();
  const km = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sec = await crypto.subtle.sign('HMAC', km, enc.encode(cfg(env).BOT_TOKEN));
  const dk = await crypto.subtle.importKey('raw', sec, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', dk, enc.encode(cs)));
  const calc = [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
  if (calc.length !== h.length) return null;
  let d = 0; for (let i = 0; i < calc.length; i++) d |= calc.charCodeAt(i) ^ h.toLowerCase().charCodeAt(i);
  if (d) return null;
  const ad = Number(p.get('auth_date') || 0);
  if (!ad || Math.abs(Date.now() / 1000 - ad) > 86400) return null;
  try { const u = JSON.parse(p.get('user') || 'null'); return u && Number.isSafeInteger(Number(u.id)) ? u : null; } catch (e) { return null; }
}

// ── Bot Logic (Audio, Search, Callbacks) ─────────────────────────────────────

async function handleAudioMessage(m, origin, env) {
  const chatId = m.chat.id, fileId = m.audio.file_id, t = T[await getUserLang(chatId, env)], tCap = T.en;
  try {
    let artist = m.audio.performer || 'Unknown Artist', title = m.audio.title || 'Unknown Title', album = m.audio.album || '', releaseDate = '', lyrics = '', artworkUrl = null, rawGenres = [], song = null, tF = false, aF = false;
    if (m.audio.file_name) {
      const fn = m.audio.file_name.replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
      if (title === 'Unknown Title') { title = fn; tF = true; }
      if (artist === 'Unknown Artist' && fn.includes(' - ')) { const p = fn.split(' - '); artist = p[0].trim(); title = p.slice(1).join(' - ').trim(); aF = true; tF = true; }
    }
    artist = artist.replace(/\s+/g, ' ').trim(); title = title.replace(/\s+/g, ' ').trim(); album = String(album).replace(/\s+/g, ' ').trim();
    const dirty = artist; artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim(); const wasDirty = dirty !== artist;
    const lc = (artist + ' ' + title).toLowerCase();
    if (/phonk|drift|aggrophonck/.test(lc)) rawGenres.push('phonk');
    if (/funk|baile|brazilian/.test(lc) || artist.toLowerCase().startsWith('mc ') || artist.toLowerCase().startsWith('dj ')) rawGenres.push('funk');
    
    const reliable = artist !== 'Unknown Artist' && !aF && title !== 'Unknown Title' && !tF && !wasDirty; const C = cfg(env);
    if (!reliable) {
      const pub = origin + '/audio/' + encodeURIComponent(fileId); let ok = false, ti = 0;
      while (ti < C.APIFY.length && !ok) {
        try {
          const r = await fetch('https://api.apify.com/v2/acts/' + APIFY_ACTOR + '/run-sync-get-dataset-items?token=' + encodeURIComponent(C.APIFY[ti]) + '&timeout=120', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audioUrl: pub }), signal: AbortSignal.timeout(45000) });
          if (r.ok) { const it = await r.json(); song = it[0]; ok = true; }
        } catch (e) {}
        if (!ok) ti++;
      }
      if (ok && song && song.title) {
        artist = song.artist || song.artist_name || song.subtitle || (song.artists && song.artists[0] && song.artists[0].name) || artist;
        title = song.title || song.name || title; lyrics = song.lyrics || ''; artworkUrl = song.albumArt || song.cover || song.image || null;
        if (song.album) album = song.album;
        if (Array.isArray(song.genre)) rawGenres.push(...song.genre.filter(g => typeof g === 'string'));
        else if (song.genre) rawGenres.push(song.genre);
      } else if (artist === 'Unknown Artist' || title === 'Unknown Title') {
        return tgApi('sendMessage', { chat_id: chatId, text: t.not_found, reply_to_message_id: m.message_id }, env);
      }
    }
    
    if (!lyrics.trim()) {
      try { const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) }); if (r.ok) { const d = await r.json(); if (d.lyrics) lyrics = d.lyrics.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); } } catch (e) {}
    }
    if (!artworkUrl || !releaseDate || !album) {
      try {
        const cr = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(C.SP_ID + ':' + C.SP_SEC) }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(5000) });
        const td = await cr.json();
        if (td.access_token) {
          const sr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(artist + ' ' + title) + '&type=track&limit=1', { headers: { Authorization: 'Bearer ' + td.access_token }, signal: AbortSignal.timeout(5000) });
          const sd = await sr.json(); const tr = sd.tracks && sd.tracks.items && sd.tracks.items[0];
          if (tr) {
            releaseDate = releaseDate || (tr.album && tr.album.release_date) || '';
            artworkUrl = artworkUrl || (tr.album && tr.album.images && tr.album.images[0] && tr.album.images[0].url) || null;
            album = album || (tr.album && tr.album.name) || '';
            const aid = tr.artists && tr.artists[0] && tr.artists[0].id;
            if (aid) { const ar = await fetch('https://api.spotify.com/v1/artists/' + aid, { headers: { Authorization: 'Bearer ' + td.access_token }, signal: AbortSignal.timeout(5000) }); const ad = await ar.json(); if (ad.genres) rawGenres.push(...ad.genres); }
          }
        }
      } catch (e) {}
    }
    if (!artworkUrl || !releaseDate || !album) {
      try { const ds = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title), { signal: AbortSignal.timeout(5000) }); const dd = await ds.json();
        if (dd.data && dd.data.length) {
          const td = await (await fetch('https://api.deezer.com/track/' + dd.data[0].id, { signal: AbortSignal.timeout(5000) })).json();
          releaseDate = releaseDate || (td.release_date && td.release_date !== '0000-00-00' ? td.release_date : '');
          artworkUrl = artworkUrl || (td.album && td.album.cover_xl) || null;
          album = album || (td.album && td.album.title) || '';
        }
      } catch (e) {}
    }
    if (!artworkUrl || rawGenres.length < 6) {
      try {
        const lf = await fetch('https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key=' + encodeURIComponent(C.LASTFM) + '&artist=' + encodeURIComponent(artist) + '&format=json', { signal: AbortSignal.timeout(5000) });
        const ld = await lf.json();
        if (ld.toptags && ld.toptags.tag) {
          let tags = Array.isArray(ld.toptags.tag) ? ld.toptags.tag : [ld.toptags.tag];
          const bad = ['seen live', 'favorites', 'spotify', 'female vocalists', 'male vocalists', 'awesome', 'love', 'beautiful', 'party', 'usa', 'uk', 'american', 'british', 'canadian', 'album', 'single', 'track', 'songs', 'youtube', 'soundcloud', 'chill', 'summer', 'happy', 'sad', 'melancholy', 'greatest hits', 'best', 'cover', 'remix', 'live', 'top', 'favorite', 'good', 'cool', 'amazing', 'epic', 'classic', 'oldies', 'swag', 'experimental', 'underground', 'indie', '00s', '80s', '90s', '10s', '2020s'];
          tags.filter(x => x.name && x.name.length > 2 && !bad.includes(x.name.toLowerCase())).slice(0, 6).forEach(x => rawGenres.push(x.name));
        }
      } catch (e) {}
    }
    if (!releaseDate || !artworkUrl || !album) {
      try { const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(artist + ' ' + title) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) }); const id = await it.json(); const tr = id.results && id.results[0];
        if (tr) {
          releaseDate = releaseDate || (tr.releaseDate ? tr.releaseDate.split('T')[0] : '');
          artworkUrl = artworkUrl || (tr.artworkUrl100 ? tr.artworkUrl100.replace('100x100bb', '600x600bb') : null);
          album = album || tr.collectionName || '';
          if (tr.primaryGenreName) rawGenres.push(tr.primaryGenreName);
        }
      } catch (e) {}
    }
    if (!releaseDate) releaseDate = 'N/A';
    if (!rawGenres.length && /[\u0600-\u06FF]/.test(artist + ' ' + title)) rawGenres.push('Persian');
    
    if (env.AI) {
      try {
        const ai = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages: [{ role: 'system', content: 'Reply ONLY with 2-4 comma-separated music genres. No explanations.' }, { role: 'user', content: 'Artist: ' + artist + ', Title: ' + title }], temperature: 0.1, max_tokens: 30 });
        if (ai && ai.response) String(ai.response).split(',').map(g => g.trim().replace(/^[-*\s]+/, '')).filter(g => g.length > 1 && g.length < 25).forEach(g => rawGenres.push(g));
      } catch (e) {}
    }
    
    const uniq = [...new Set(rawGenres.map(g => {
      let s = String(g).trim(), l = s.toLowerCase();
      if (l === 'electro' || l === 'electro-pop') return 'Electronic';
      if (l === 'hip hop' || l === 'hip-hop') return 'Hip-Hop';
      if (l === 'lo-fi' || l === 'lofi') return 'Lofi';
      if (l === 'r &b' || l === 'rnb') return 'R&B';
      if (l === 'dance') return '';
      return s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }))].filter(Boolean);
    
    uniq.sort((a, b) => ((/phonk|funk|drift/.test(b.toLowerCase()) ? 1 : 0) - (/phonk|funk|drift/.test(a.toLowerCase()) ? 1 : 0)));
    const finalG = uniq.slice(0, 5), genreToSave = finalG.join(', ');
    let tags = [];
    finalG.forEach(g => String(g).split(/[\/,]|\s+and\s+/i).forEach(p => { const c = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, ''); if (c && c !== 'dance') tags.push('#' + c); }));
    if (uniq.some(g => /phonk/.test(g.toLowerCase())) && !tags.some(h => h.includes('phonk'))) tags.unshift('#phonk');
    if (uniq.some(g => /funk/.test(g.toLowerCase())) && !tags.some(h => h.includes('funk'))) tags.unshift('#funk');
    const hashtags = [...new Set(['#trend', ...tags])].slice(0, 6).join(' ¦ ');
    
    const sep = '━━━━━━━━━━━━━━━━━━━━';
    const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';
    const caption1 = `${tCap.now_playing}\n${sep}\n${tCap.artist} ${escapeHtml(artist)}\n${tCap.title} ${escapeHtml(title)}${albumLine}\n${tCap.released} ${escapeHtml(releaseDate)}\n${sep}\n🖤 <a href="https://t.me/${CHANNEL_USERNAME}">${CHANNEL_ID}</a>`;
    const lyricBlock = lyrics.trim() ? '\n' + tCap.lyrics + '\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 900)) + '</blockquote>\n' : '';
    const genreBlock = hashtags ? '\n' + tCap.genres + '\n<blockquote>' + escapeHtml(hashtags) + '</blockquote>\n' : '';
    const caption2 = lyricBlock + genreBlock + `\n🖤 <a href="https://t.me/${CHANNEL_USERNAME}">Share us with your friends</a>`;
    
    let firstId = null;
    if (artworkUrl && artworkUrl.startsWith('http')) {
      try { const pr = await tgApi('sendPhoto', { chat_id: chatId, photo: artworkUrl, caption: caption1, parse_mode: 'HTML' }, env); firstId = pr.result.message_id; } catch (e) {}
    }
    if (!firstId) {
      try { const tr = await tgApi('sendMessage', { chat_id: chatId, text: caption1, parse_mode: 'HTML' }, env); firstId = tr.result.message_id; } catch (e) {}
    }
    
    const songKey = getSongKey(artist, title);
    const adminKb = { inline_keyboard: [] };
    const vr = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
    if (vr && vr.c > 0) adminKb.inline_keyboard.push([btn(t.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey }, 'success')]);
    adminKb.inline_keyboard.push([btn(t.add_version, { callback_data: 'addver-' + songKey }, 'primary')]);
    if (vr && vr.c > 0) adminKb.inline_keyboard.push([btn(t.del_versions, { callback_data: 'manver-' + songKey }, 'danger')]);
    
    const ap = { chat_id: chatId, audio: fileId, title, performer: artist, caption: caption2, parse_mode: 'HTML', reply_markup: sanitizeKeyboard(adminKb, false) };
    if (firstId) ap.reply_to_message_id = firstId;
    try { await tgApi('sendAudio', ap, env); } catch (e) { if (ap.reply_to_message_id) { delete ap.reply_to_message_id; await tgApi('sendAudio', ap, env); } else throw e; }
    
    const postId = Math.random().toString(36).slice(2, 8);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId, JSON.stringify({ userChatId: chatId, fileId, caption1, caption2, artworkUrl, songKey, title, artist, album, genre: genreToSave, mediaType: 'audio', appUrl: origin + '/app' })).run();
    
    await tgApi('sendMessage', {
      chat_id: chatId, text: t.post_channel, parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.send_now, { callback_data: 'pnow-' + postId }, 'success')], [btn(t.m15, { callback_data: 's15-' + postId }, 'primary'), btn(t.m30, { callback_data: 's30-' + postId }, 'primary')], [btn(t.h1, { callback_data: 's60-' + postId }, 'primary'), btn(t.h2, { callback_data: 's120-' + postId }, 'primary')], [btn(t.cancel, { callback_data: 'scancel-' + postId }, 'danger')]] }, false)
    }, env);
  } catch (err) {
    try { await tgApi('sendMessage', { chat_id: chatId, text: '⚠️ ' + err.message }, env); } catch (e) {}
  }
}

async function handleCallbackQuery(q, env, origin) {
  const cbId = q.id, chatId = q.message.chat.id, msgId = q.message.message_id, data = q.data || '';
  const answer = (extra) => tgApi('answerCallbackQuery', Object.assign({ callback_query_id: cbId }, extra || {}), env).catch(() => {});
  try {
    const t = T[await getUserLang(chatId, env)];
    if (data === 'start_search') { await tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt, reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.cancel, { callback_data: 'cancel_search' }, 'danger')]] }, false) }, env); return answer(); }
    if (data === 'cancel_search') { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {}); return answer(); }
    if (data === 'welcome_lang') { await tgApi('sendMessage', { chat_id: chatId, text: '🌐 Select language:', reply_markup: sanitizeKeyboard({ inline_keyboard: [[{ text: '🇮🇷 فارسی', callback_data: 'setlang_fa' }, { text: '🇬🇧 English', callback_data: 'setlang_en' }], [{ text: '🇷🇺 Русский', callback_data: 'setlang_ru' }, { text: '🇸🇦 العربية', callback_data: 'setlang_ar' }]] }, false) }, env); return answer(); }
    if (data === 'send_widget') { await tgApi('sendWidget', { chat_id: chatId, allow_queries: true, html: buildWidgetHTML(await getUserLang(chatId, env)) }, env); return answer(); }
    if (data === 'welcome_random') { await answer(); const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first(); if (s) await sendSongToChat(chatId, s, env); return; }
    if (data.startsWith('find-')) { const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE rowid=?').bind(Number(data.slice(5))).first(); if (s) await sendSongToChat(chatId, s, env); else await tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env); return answer(); }
    if (data.startsWith('setlang_')) {
      const l = data.slice(8); await setUserLang(chatId, l, env);
      await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: T[l].lang_changed }, env);
      const st = await getState(chatId, env);
      if (st && st.state_type === 'pending' && st.payload && st.payload.startsWith('ver_')) {
        await clearState(chatId, env); await sendVersionsToUser(chatId, st.payload.slice(4), env, l);
      } else await sendWelcome(chatId, env, origin);
      return answer();
    }
    if (data === 'check_join') {
      if (await checkMembership(chatId, env)) {
        await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
        await sendWelcome(chatId, env, origin); return answer({ text: t.joined });
      }
      return answer({ text: t.not_joined, show_alert: true });
    }

    if (!ADMIN_IDS.includes(chatId) && !data.startsWith('get-')) return answer();
    const di = data.indexOf('-'), action = di >= 0 ? data.slice(0, di) : data, uid = di >= 0 ? data.slice(di + 1) : '';

    if (action === 'get') { const v = await env.MY_DB.prepare('SELECT * FROM versions WHERE rowid=?').bind(Number(uid)).first(); if (v) await tgApi('sendAudio', { chat_id: chatId, audio: v.file_id, caption: '🔊 ' + v.label }, env); return answer(); }
    if (action === 'closedel') { await clearState(chatId, env); await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {}); return answer(); }
    if (action === 'manver') {
      const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(uid).all();
      if (!results || !results.length) return answer({ text: t.no_versions, show_alert: true });
      await setState(chatId, 'manver_panel', JSON.stringify({ songKey: uid, audioMsgId: msgId, originalKeyboard: q.message.reply_markup }), env);
      const kb = results.map(v => [btn(t.del_prefix + v.label, { callback_data: 'delver-' + v.id }, 'danger')]); kb.push([btn(t.close, { callback_data: 'closedel-x' }, 'primary')]);
      await tgApi('sendMessage', { chat_id: chatId, text: t.del_title, parse_mode: 'HTML', reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false) }, env); return answer();
    }
    if (action === 'delver') {
      const v = await env.MY_DB.prepare('SELECT song_key FROM versions WHERE rowid=?').bind(Number(uid)).first();
      await env.MY_DB.prepare('DELETE FROM versions WHERE rowid=?').bind(Number(uid)).run();
      if (v && v.song_key) {
        const s = await getState(chatId, env);
        if (s && s.state_type === 'manver_panel') {
          const p = JSON.parse(s.payload);
          if (p.songKey === v.song_key) await updateOriginalPost(chatId, { key: p.songKey, origAudioMsgId: p.audioMsgId, origKeyboard: p.originalKeyboard }, env);
        }
      }
      let kb = (q.message.reply_markup && q.message.reply_markup.inline_keyboard) || [];
      kb = kb.filter(r => !r.some(b => b.callback_data === data));
      if (kb.length === 1 && kb[0][0].callback_data === 'closedel-x') {
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.all_del, parse_mode: 'HTML' }, env); await clearState(chatId, env);
      } else await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false) }, env);
      return answer();
    }
    if (action === 'cancelver') { const s = await getState(chatId, env); if (s && s.state_type === 'version') { const p = JSON.parse(s.payload); await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(p.key).run(); await updateOriginalPost(chatId, p, env); } await clearState(chatId, env); return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.cancel_op }, env); }
    if (action === 'donever') { const s = await getState(chatId, env); if (s && s.state_type === 'version') { const p = JSON.parse(s.payload); await clearState(chatId, env); await updateOriginalPost(chatId, p, env); } return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.done }, env); }
    if (action === 'addver') { await setState(chatId, 'version', JSON.stringify({ key: uid, origAudioMsgId: msgId, origKeyboard: q.message.reply_markup }), env); await tgApi('sendMessage', { chat_id: chatId, text: t.send_files }, env); return answer(); }
    
    if (action === 'pnow') {
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (!row) return answer({ text: 'Expired', show_alert: true });
      await publishPending(JSON.parse(row.data), env);
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.sent }, env);
    }
    if (action === 'scancel') {
      await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
      return answer({ text: t.cancel });
    }
    if (/^s\d+$/.test(action)) {
      const min = parseInt(action.slice(1), 10);
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (row) {
        await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(uid, Date.now() + min * 60000, row.data).run();
        await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: '✅ ' + min + ' min' }, env);
      }
      return answer();
    }
    return answer();
  } catch (err) { return answer({ text: '⚠️ ' + err.message, show_alert: true }); }
}

async function sendSongToChat(chatId, s, env) {
  const t = T[await getUserLang(chatId, env)];
  const p = { chat_id: chatId, audio: s.file_id, title: s.title, performer: s.artist, caption: '🎵 ' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>', parse_mode: 'HTML' };
  if (s.channel_msg_id > 0) p.reply_markup = sanitizeKeyboard({ inline_keyboard: [[btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')]] }, false);
  await tgApi('sendAudio', p, env);
}

async function publishPending(pd, env) {
  if (pd.mediaType === 'video' || pd.mediaType === 'animation') {
    const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation', param = pd.mediaType === 'video' ? 'video' : 'animation';
    const ap = { chat_id: CHANNEL_ID, [param]: pd.fileId, caption: pd.caption, parse_mode: 'HTML', reply_markup: sanitizeKeyboard(pd.inlineKeyboard || { inline_keyboard: [] }, true) };
    if (pd.targetMsgId) ap.reply_to_message_id = pd.targetMsgId;
    try { await tgApi(method, ap, env); } catch (e) { delete ap.reply_to_message_id; await tgApi(method, ap, env); }
    return;
  }
  const vr = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(pd.songKey).first();
  const kb = [[{ text: '📢 Join', url: 'https://t.me/' + CHANNEL_USERNAME, style: 'success' }, { text: '🟣 Mini App', url: MINI_LINK, style: 'primary' }]];
  if (vr && vr.c > 0) kb.push([{ text: '🎵 Other versions', url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + pd.songKey, style: 'success' }]);
  const channelKb = sanitizeKeyboard({ inline_keyboard: kb }, true);
  
  let pMsgId = null;
  if (pd.artworkUrl && pd.artworkUrl.startsWith('http')) {
    try { const p = await tgApi('sendPhoto', { chat_id: CHANNEL_ID, photo: pd.artworkUrl, caption: pd.caption1, parse_mode: 'HTML' }, env); if (p) pMsgId = p.result.message_id; } catch (e) {}
  } else {
    try { const p = await tgApi('sendMessage', { chat_id: CHANNEL_ID, text: pd.caption1, parse_mode: 'HTML' }, env); if (p) pMsgId = p.result.message_id; } catch (e) {}
  }
  
  const ap = { chat_id: CHANNEL_ID, audio: pd.fileId, caption: pd.caption2, parse_mode: 'HTML', reply_markup: channelKb };
  if (pMsgId) ap.reply_to_message_id = pMsgId;
  const ar = await tgApi('sendAudio', ap, env);
  await saveSongToIndex(pd.fileId, pd.title, pd.artist, ar.result.message_id, env, pd.album, pd.genre, pd.artworkUrl);
}

async function updateOriginalPost(chatId, state, env) {
  if (!state.origAudioMsgId) return;
  const t = T[await getUserLang(chatId, env)];
  const r = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(state.key).first();
  const hasV = r && r.c > 0;
  let kb = state.origKeyboard || { inline_keyboard: [] };
  if (kb.inline_keyboard) {
    kb.inline_keyboard = kb.inline_keyboard.filter(row => !row.some(b => (b.callback_data && /^(addver|manver)-/.test(b.callback_data)) || (b.url && b.url.includes('?start=ver_' + state.key))));
    if (hasV) kb.inline_keyboard.push([btn(t.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + state.key }, 'success')]);
    kb.inline_keyboard.push([btn(t.add_version, { callback_data: 'addver-' + state.key }, 'primary')]);
    if (hasV) kb.inline_keyboard.push([btn(t.del_versions, { callback_data: 'manver-' + state.key }, 'danger')]);
  }
  try { await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: state.origAudioMsgId, reply_markup: sanitizeKeyboard(kb, false) }, env); } catch (e) {}
}

async function sendWelcome(chatId, env, origin) {
  const l = await getUserLang(chatId, env); const t = T[l] || T.fa;
  await tgApi('sendMessage', { chat_id: chatId, text: t.welcome + CHANNEL_ID, parse_mode: 'HTML', reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.search_btn, { callback_data: 'start_search' }, 'primary'), btn('🎲 Random', { callback_data: 'welcome_random' }, 'success')], [btn(t.widget_btn, { callback_data: 'send_widget' }, 'primary'), btn(t.app_btn, { web_app: { url: origin + '/app' } }, 'primary')], [btn('🌐 Language', { callback_data: 'welcome_lang' }, 'primary')]] }, false) }, env);
}

// ── Widget (Game) ────────────────────────────────────────────────────────────

function buildWidgetHTML(lang) {
  const w = { fa: { select_first: 'اول یک آهنگ انتخاب کنید', select_first_sub: 'برای اجرای بازی، ابتدا آهنگ را در مینی‌اپ انتخاب کنید.', open_app: 'انتخاب آهنگ در مینی‌اپ', guide: 'راهنما', guide_title: 'راهنمای بازی', g1: 'مینی‌اپ را باز کنید.', g2: 'یک آهنگ انتخاب کنید.', g3: 'گزینهٔ «اجرای بازی» را بزنید.', tips: 'نکات: منوی توقف = ادامه / بستن / برگشت. امتیاز با دقت ضربه بالا می‌رود.', start: 'شروع بازی', pause: 'توقف', resume: 'ادامهٔ بازی', close_game: 'بستن بازی', back_app: 'برگشت به مینی‌اپ', score: 'امتیاز', combo: 'کمبو', perfect: 'عالی', good: 'خوب', miss: 'خطا' } }[lang] || {};
  return `<!doctype html><html lang="${lang}" dir="${['fa','ar'].includes(lang)?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
:root{--bg:#0b0713;--s:#171026;--s2:#1e1533;--o:#241a3d;--l:#322650;--l2:#453469;--t:#f3eefc;--m:#b3a6cc;--f:#7d6f99;--a:#a855f7;--a2:#7c3aed;--a3:#e879f9;--c:#22d3ee;--ok:#34d399;--bad:#fb7185}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}body{font-family:system-ui,'Segoe UI',Tahoma,sans-serif;background:radial-gradient(120% 100% at 50% 0,#1a0f2e,var(--bg));color:var(--t);min-height:100vh;padding:12px;overflow:hidden}
button{font:inherit;color:inherit;border:1px solid var(--l);background:var(--s);border-radius:12px;padding:10px 14px;cursor:pointer;font-weight:700}button.p{background:linear-gradient(115deg,var(--a3),var(--a));border:0;color:#fff}button.g{background:transparent}button.d{border-color:var(--bad);color:var(--bad)}
.card{background:var(--o);border:1px solid var(--l2);border-radius:20px;padding:18px;text-align:center}
.hd{display:flex;align-items:center;gap:8px;margin-bottom:10px}.logo{width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--a3),var(--a2));display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff}.ti{font-weight:900;letter-spacing:.1em;font-size:13px}.sp{flex:1}.ib{width:34px;height:34px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:10px}
#empty .ic{font-size:40px;margin-bottom:8px}#empty h3{font-size:16px;margin-bottom:6px}#empty p{color:var(--m);font-size:12px;margin-bottom:14px}#empty .row{display:flex;gap:8px;justify-content:center}
#game{display:none}#ghead{display:flex;align-items:center;gap:8px;margin-bottom:8px}#gtitle{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gartist{font-size:11px;color:var(--m)}canvas{width:100%;height:46vh;background:var(--s);border:1px solid var(--l);border-radius:16px;display:block}#lanes{display:flex;gap:6px;margin-top:8px}#lanes button{flex:1;height:52px;border-radius:14px;font-size:16px;background:var(--s2)}#hud{display:flex;gap:10px;justify-content:center;margin-top:8px;font-size:12px;color:var(--m)}#hud b{color:var(--a3)}
#pause,#guide{position:fixed;inset:0;background:rgba(6,3,12,.8);display:none;align-items:center;justify-content:center;z-index:20}#pause .card,#guide .card{width:min(92vw,340px);text-align:start}#pause .card button,#guide .card button{width:100%;margin-top:8px}#guide ol{margin:10px 0 10px 18px;color:var(--m);font-size:12.5px;line-height:1.9}#guide .tips{font-size:11.5px;color:var(--f);margin-bottom:10px}
.hit{position:absolute;font-weight:900;pointer-events:none;animation:pop .5s ease forwards}@keyframes pop{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-26px)}}
</style></head><body>
<div class="hd"><div class="logo">G</div><div class="ti">GROVE</div><div class="sp"></div></div>
<div id="empty" class="card"><div class="ic">🎮</div><h3>${w.select_first}</h3><p>${w.select_first_sub}</p><div class="row"><button class="p" id="openApp">${w.open_app}</button><button id="guideBtn2">${w.guide}</button></div></div>
<div id="game"><div id="ghead"><div><div id="gtitle"></div><div id="gartist"></div></div><div class="sp"></div><button class="ib" id="pauseBtn">⏸</button><button class="ib" id="changeBtn">🔄</button></div><canvas id="cv"></canvas><div id="lanes"><button data-l="0">◀</button><button data-l="1">▼</button><button data-l="2">▲</button><button data-l="3">▶</button></div><div id="hud"><span>${w.score}: <b id="score">0</b></span><span>${w.combo}: <b id="combo">0</b></span><button class="p" id="startBtn">${w.start}</button></div></div>
<div id="pause"><div class="card"><h3>${w.pause}</h3><button class="p" id="resumeBtn">${w.resume}</button><button class="d" id="closeBtn">${w.close_game}</button><button id="backBtn">${w.back_app}</button></div></div>
<div id="guide"><div class="card"><h3>${w.guide_title}</h3><ol><li>${w.g1}</li><li>${w.g2}</li><li>${w.g3}</li></ol><button class="p" id="guideBack">${w.back_app}</button></div></div>
<script>
var APP='https://t.me/${BOT_USERNAME}/app';
function req(o){try{return Promise.resolve(TelegramWidget.request(JSON.stringify(o))).then(function(d){return typeof d==='string'?JSON.parse(d):d;});}catch(e){return Promise.resolve({});}}
var song=null,poll=null;
function showGame(){$('empty').style.display='none';$('game').style.display='block';$('gtitle').textContent=song.title;$('gartist').textContent=song.artist;}
function pollSong(){poll=setInterval(function(){req({action:'get_song',wid:WID}).then(function(d){if(d&&d.song&&!song){song=d.song;clearInterval(poll);showGame();}});},4000);}
req({action:'get_song',wid:WID}).then(function(d){if(d&&d.song){song=d.song;showGame();}else pollSong();});
$('openApp').onclick=function(){location.href=APP+'?startapp=w'+WID;};
$('changeBtn').onclick=function(){location.href=APP+'?startapp=w'+WID;};
$('guideBtn').onclick=$('guideBtn2').onclick=function(){$('guide').style.display='flex';};
$('guideBack').onclick=function(){$('guide').style.display='none';};
$('pauseBtn').onclick=function(){pauseGame();$('pause').style.display='flex';};
$('resumeBtn').onclick=function(){$('pause').style.display='none';resumeGame();};
$('closeBtn').onclick=function(){req({action:'close_game',wid:WID});};
$('backBtn').onclick=function(){location.href=APP;};
var AC=null,src=null,analyser=null,started=false,paused=false,notes=[],score=0,combo=0,lastOnset=0,hist=[],raf=null,freq=null,speed=0.35;
var cv=$('cv'),ctx=cv.getContext('2d');function size(){cv.width=cv.clientWidth*2;cv.height=cv.clientHeight*2;}size();
$('startBtn').onclick=function(){if(started)return;started=true;$('startBtn').style.display='none';startAudio();loop();};
function startAudio(){var C=window.AudioContext||window.webkitAudioContext;AC=new C();fetch('/audio/'+encodeURIComponent(song.file_id)).then(function(r){return r.arrayBuffer();}).then(function(b){return AC.decodeAudioData(b);}).then(function(buf){src=AC.createBufferSource();src.buffer=buf;analyser=AC.createAnalyser();analyser.fftSize=1024;src.connect(analyser);analyser.connect(AC.destination);freq=new Uint8Array(analyser.frequencyBinCount);src.start();});}
function pauseGame(){paused=true;if(AC)AC.suspend();}
function resumeGame(){paused=false;if(AC)AC.resume();}
function bass(){analyser.getByteFrequencyData(freq);var s=0;for(var i=1;i<=8;i++)s+=freq[i];return s/8;}
function loop(){raf=requestAnimationFrame(loop);if(paused)return;var b=bass();hist.push(b);if(hist.length>43)hist.shift();var avg=hist.reduce(function(a,c){return a+c;},0)/hist.length;var now=performance.now();if(b>avg*1.32&&b>60&&now-lastOnset>190){var gap=now-lastOnset;lastOnset=now;speed=Math.max(0.2,Math.min(0.75,140/Math.max(240,gap)));notes.push({l:Math.floor(Math.random()*4),y:0});}ctx.clearRect(0,0,cv.width,cv.height);var lw=cv.width/4;for(var i=0;i<4;i++){ctx.strokeStyle='rgba(168,85,247,.18)';ctx.beginPath();ctx.moveTo(i*lw,0);ctx.lineTo(i*lw,cv.height);ctx.stroke();}ctx.strokeStyle='rgba(232,121,249,.8)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,cv.height-40);ctx.lineTo(cv.width,cv.height-40);ctx.stroke();ctx.lineWidth=1;for(var n=notes.length-1;n>=0;n--){var nt=notes[n];nt.y+=speed*8;if(nt.y>cv.height){notes.splice(n,1);combo=0;upd();continue;}ctx.fillStyle='linear'?'#e879f9':'#e879f9';ctx.beginPath();ctx.roundRect?ctx.roundRect(nt.l*lw+10,nt.y-16,lw-20,32,10):ctx.rect(nt.l*lw+10,nt.y-16,lw-20,32);ctx.fill();}upd();}
function upd(){$('score').textContent=score;$('combo').textContent=combo;}
function hit(l){if(!started||paused)return;var best=-1,bd=1e9;for(var i=0;i<notes.length;i++){var d=Math.abs(notes[i].y-(cv.height-40));if(notes[i].l===l&&d<bd){bd=d;best=i;}}if(best>=0&&bd<70){notes.splice(best,1);var perfect=bd<30;score+=perfect?100:60;combo++;float(perfect?'${w.perfect}':'${w.good}',l,perfect);}else{combo=0;float('${w.miss}',l,false);}upd();}
function float(txt,l,good){var el=document.createElement('div');el.className='hit';el.style.color=good?'#34d399':'#fb7185';el.style.left=(l*25+8)+'%';el.style.top='60%';el.textContent=txt;document.body.appendChild(el);setTimeout(function(){el.remove();},500);}
document.getElementById('lanes').addEventListener('pointerdown',function(e){var b=e.target.closest('[data-l]');if(b)hit(Number(b.dataset.l));});
</script></body></html>`;
}

async function handleWidgetQuery(wq, env) {
  let d = {}; try { d = JSON.parse(wq.data || '{}'); } catch (e) {}
  const chatId = wq.from && wq.from.id;
  const answer = data => tgApi('answerWidgetQuery', { widget_query_id: wq.id, data: JSON.stringify(data) }, env).catch(() => {});
  try {
    if (d.action === 'get_song') {
      const b = await env.MY_DB.prepare('SELECT song_rowid FROM widget_bindings WHERE wid=?').bind(String(d.wid || '')).first();
      if (!b || !b.song_rowid) return answer({ song: null });
      const s = await env.MY_DB.prepare('SELECT rowid AS id,title,artist,file_id,channel_msg_id FROM songs WHERE rowid=?').bind(b.song_rowid).first();
      return answer({ song: s || null });
    }
    if (d.action === 'close_game') {
      const b = await env.MY_DB.prepare('SELECT user_id FROM widget_bindings WHERE wid=?').bind(String(d.wid || '')).first();
      await env.MY_DB.prepare('DELETE FROM widget_bindings WHERE wid=?').bind(String(d.wid || '')).run();
      await answer({ ok: true });
      if (b && wq.message_id) { try { await tgApi('deleteMessage', { chat_id: b.user_id, message_id: wq.message_id }, env); } catch (e) {} }
      return;
    }
    return answer({ ok: false });
  } catch (e) { return answer({ ok: false }); }
}

// ── Text Commands ────────────────────────────────────────────────────────────

async function handleTextCommand(m, env, ctx, origin) {
  const text = m.text || '', chatId = m.chat.id, isAdmin = ADMIN_IDS.includes(chatId), t = T[await getUserLang(chatId, env)];
  const send = (x, ex) => tgApi('sendMessage', Object.assign({ chat_id: chatId, text: x, parse_mode: 'HTML' }, ex || {}), env);

  if (text === '/myid') return send(t.myid + '\n' + chatId);
  if (text === '/language' || text === '/lang') { await tgApi('sendMessage', { chat_id: chatId, text: '🌐 Select language:', reply_markup: { inline_keyboard: [[{ text: '🇮🇷 فارسی', callback_data: 'setlang_fa' }, { text: '🇬🇧 English', callback_data: 'setlang_en' }], [{ text: '🇷🇺 Русский', callback_data: 'setlang_ru' }, { text: '🇸🇦 العربية', callback_data: 'setlang_ar' }]] } }, env); return; }
  if (text === '/player') { if (m.chat.type !== 'private') return send(t.only_private); await sendWidgetTo(chatId, env, 'w' + Math.random().toString(36).slice(2, 10), null); return; }
  if (text === '/bulkfix' && isAdmin) { await setState(chatId, 'bulkfix', '', env); return send(t.bulkfix); }
  if (text === '/import' && isAdmin) { await setState(chatId, 'import', '', env); return send(t.import_prompt); }
  if (text === '/done' && isAdmin) {
    const s = await getState(chatId, env);
    if (s && s.state_type === 'import') { await clearState(chatId, env); return send(t.import_done); }
    if (s && s.state_type === 'version') { const p = JSON.parse(s.payload); await clearState(chatId, env); await updateOriginalPost(chatId, p, env); return send(t.done); }
    if (s && s.state_type === 'bulkfix') { await clearState(chatId, env); return send(t.bulkfix_done); }
    if (s && s.state_type === 'awaiting_video_link') { await clearState(chatId, env); return send(t.cancel_op); }
    return send(t.done);
  }
  if (text === '/stats' && isAdmin) {
    const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
    const top = await env.MY_DB.prepare('SELECT artist,COUNT(*) AS cnt FROM songs GROUP BY lower(artist) ORDER BY cnt DESC LIMIT 5').all();
    const total = (c && c.c) || 0, linked = (c && c.wl) || 0;
    const lines = (top.results || []).map((r, i) => (i + 1) + '. ' + escapeHtml(r.artist) + ' — ' + r.cnt).join('\n');
    return send(t.stats_title + '\n\n' + t.stats_total + ' ' + total + '\n' + t.stats_linked + ' ' + linked + '\n' + t.stats_missing + ' ' + (total - linked) + '\n\n' + t.stats_top + '\n' + (lines || '—'));
  }
  if (text === '/random') {
    const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return send(t.random_empty);
    return sendSongToChat(chatId, s, env);
  }
  if (text === '/purge' && isAdmin) {
    await send(t.purge_start);
    const cl = await env.MY_DB.prepare("UPDATE songs SET artist=TRIM(REPLACE(REPLACE(REPLACE(REPLACE(artist,' - Topic',''),' - VEVO',''),'VEVO',''),'Topic','')) WHERE artist LIKE '%Topic%' OR artist LIKE '%VEVO%'").run();
    const { results: du } = await env.MY_DB.prepare('SELECT channel_msg_id,COUNT(*) AS c FROM songs WHERE channel_msg_id>0 GROUP BY channel_msg_id HAVING c>1').all();
    let del = 0;
    for (const d of du || []) { const r = await env.MY_DB.prepare('DELETE FROM songs WHERE channel_msg_id=? AND rowid>(SELECT MIN(rowid) FROM songs WHERE channel_msg_id=?)').bind(d.channel_msg_id, d.channel_msg_id).run(); del += (r.meta && r.meta.changes) || 0; }
    return send(t.purge_done + '\n\nArtists cleaned: ' + ((cl.meta && cl.meta.changes) || 0) + '\nDuplicate groups: ' + (du || []).length + '\nRows deleted: ' + del);
  }
  if (text.startsWith('/addlink') && isAdmin) {
    const parts = text.replace(/^\/addlink(?:@\w+)?\s*/i, '').trim().split(/\s+/);
    if (parts.length < 2) return send(t.usage_addlink);
    const link = parts[0], name = parts.slice(1).join(' '), mm = link.match(/\/(\d+)\/?$/);
    if (!mm) return send(t.invalid_link);
    const msgId = parseInt(mm[1], 10);
    const r = await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 1').bind(name.toLowerCase(), name.toLowerCase()).first();
    if (!r) return send(t.not_found_name + '"' + escapeHtml(name) + '"');
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId, r.rowid).run();
    return send(t.link_added + '\n\n#' + r.rowid + '\n' + escapeHtml(r.artist) + ' - ' + escapeHtml(r.title) + '\n' + buildChannelLink(msgId));
  }
  if ((text.startsWith('/setgenre') || text.startsWith('/setgener')) && isAdmin) {
    const cmd = text.replace(/^\/(?:setgener|setgenre)(?:@\w+)?\s*/i, '').trim();
    const sep = cmd.lastIndexOf('|');
    let name = '', genre = '';
    if (sep >= 0) { name = cmd.slice(0, sep).trim(); genre = cmd.slice(sep + 1).trim(); }
    else { const p = cmd.split(/\s+/); if (p.length >= 2) { genre = p.pop(); name = p.join(' ').trim(); } }
    if (!name || !genre) return send(t.usage_setgenre);
    let matches = [];
    const rid = name.match(/^#(\d+)$/);
    if (rid) { const r = await env.MY_DB.prepare('SELECT rowid,title,artist,genre FROM songs WHERE rowid=?').bind(Number(rid[1])).first(); if (r) matches = [r]; }
    else { const q = name.toLowerCase(); const r = await env.MY_DB.prepare('SELECT rowid,title,artist,genre FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 ORDER BY rowid LIMIT 6').bind(q, q).all(); matches = r.results || []; }
    if (!matches.length) return send(t.not_found_name + '"' + escapeHtml(name) + '"');
    if (matches.length > 1) {
      const lines = matches.map((s, i) => (i + 1) + '. #' + s.rowid + ' ' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '\n   ' + escapeHtml(s.genre || '—')).join('\n\n');
      return send('🔎:\n\n' + lines + '\n\n/setgenre #' + matches[0].rowid + ' | ' + escapeHtml(genre));
    }
    const s = matches[0];
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre, s.rowid).run();
    return send('✅\n\n' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '\n' + escapeHtml(s.genre || '—') + ' → <b>' + escapeHtml(genre) + '</b>');
  }
  if (text === '/autogenre' && isAdmin) return handleAutoGenre(chatId, env, send);
  if (text === '/dbstatus' && isAdmin) {
    const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
    const sc = await env.MY_DB.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='songs'").first();
    return send(t.db_status + '\n\nTotal: ' + ((c && c.c) || 0) + '\nWith link: ' + ((c && c.wl) || 0) + '\nMissing: ' + (((c && c.c) || 0) - ((c && c.wl) || 0)) + '\n\n<pre>' + escapeHtml((sc && sc.sql) || 'no schema') + '</pre>');
  }
  if (text.startsWith('/dbcheck ') && isAdmin) {
    const q = text.replace(/^\/dbcheck(?:@\w+)?\s*/i, '').trim().toLowerCase();
    const { results } = await env.MY_DB.prepare('SELECT rowid,title,artist,channel_msg_id FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 15').bind(q, q).all();
    if (!results || !results.length) return send(t.no_rows + '"' + escapeHtml(q) + '"');
    return send('🔎\n\n' + results.map(r => '#' + r.rowid + ' | ' + escapeHtml(r.artist) + ' - ' + escapeHtml(r.title) + '\nmsg_id: ' + (r.channel_msg_id || 'NULL')).join('\n\n'));
  }
  if (text.startsWith('/setmsg') && isAdmin) {
    const p = text.replace(/^\/setmsg(?:@\w+)?\s*/i, '').trim().split(/\s+/);
    if (p.length !== 2) return send(t.usage_setmsg);
    const rowid = parseInt(p[0], 10), msgId = parseInt(p[1], 10);
    if (!Number.isSafeInteger(rowid) || !Number.isSafeInteger(msgId)) return send(t.must_be_numbers);
    const r = await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE rowid=?').bind(rowid).first();
    if (!r) return send(t.row_not_found + rowid);
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId, rowid).run();
    return send(t.updated + '\n\n#' + rowid + '\n' + escapeHtml(r.artist) + ' - ' + escapeHtml(r.title) + '\nmsg_id = ' + msgId + '\n' + buildChannelLink(msgId));
  }
  if (text === '/dedupe' && isAdmin) {
    await send(t.dedupe_start);
    const { results } = await env.MY_DB.prepare("SELECT lower(artist) AS a,lower(title) AS t,COUNT(*) AS c,MAX(COALESCE(channel_msg_id,0)) AS maxid,MIN(COALESCE(channel_msg_id,0)) AS minid FROM songs GROUP BY lower(artist),lower(title) HAVING c>1 AND maxid>0 AND minid=0").all();
    let fixed = 0;
    for (const r of results || []) {
      const u = await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE lower(artist)=? AND lower(title)=? AND (channel_msg_id IS NULL OR channel_msg_id=0)').bind(r.maxid, r.a, r.t).run();
      fixed += (u.meta && u.meta.changes) || 0;
    }
    return send(t.dedupe_done + '\n✅ Fixed: ' + fixed);
  }
  if (text.startsWith('/start')) {
    const payload = text.split(' ')[1];
    if (!isAdmin && !(await checkMembership(chatId, env))) {
      if (payload && payload.startsWith('ver_')) await setState(chatId, 'pending', payload, env);
      await tgApi('sendMessage', { chat_id: chatId, text: t.join_req, reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.join_btn, { url: 'https://t.me/' + CHANNEL_USERNAME }, 'primary')], [btn(t.check_join, { callback_data: 'check_join' }, 'success')]] }, false) }, env); return;
    }
    if (payload && payload.startsWith('ver_')) { await sendVersionsToUser(chatId, payload.slice(4), env, await getUserLang(chatId, env)); return; }
    const has = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
    if (!has) {
      await tgApi('sendMessage', { chat_id: chatId, text: '🌐 Select language:', reply_markup: { inline_keyboard: [[{ text: '🇮🇷 فارسی', callback_data: 'setlang_fa' }, { text: '🇬🇧 English', callback_data: 'setlang_en' }], [{ text: '🇷🇺 Русский', callback_data: 'setlang_ru' }, { text: '🇸🇦 العربية', callback_data: 'setlang_ar' }]] } }, env); return;
    }
    await sendWelcome(chatId, env, origin); return;
  }
  if (!text.startsWith('/')) { await performSearch(chatId, text, env, t); return; }
  await sendWelcome(chatId, env, origin);
}

async function performSearch(chatId, q, env, t) {
  const s = String(q || '').slice(0, 50).toLowerCase().trim();
  if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 10').bind(s, s).all();
  if (!results || !results.length) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  return tgApi('sendMessage', { chat_id: chatId, text: t.results, parse_mode: 'HTML', reply_markup: sanitizeKeyboard({ inline_keyboard: results.map(r => [btn('🎵 ' + r.artist + ' - ' + r.title, { callback_data: 'find-' + r.id }, 'primary')]) }, false) }, env);
}

async function sendVersionsToUser(chatId, key, env, lang) {
  const t = T[lang] || T.fa;
  const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(key).all();
  if (results && results.length) await tgApi('sendMessage', { chat_id: chatId, text: t.select_version, parse_mode: 'HTML', reply_markup: sanitizeKeyboard({ inline_keyboard: results.map(v => [btn('🎵 ' + v.label, { callback_data: 'get-' + v.id }, 'primary')]) }, false) }, env);
  else await tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
}

async function sendWidgetTo(chatId, env, wid, songRowid) {
  const lang = await getUserLang(chatId, env);
  const html = buildWidgetHTML(lang);
  const r = await tgApi('sendWidget', { chat_id: chatId, allow_queries: true, html }, env);
  await env.MY_DB.prepare("INSERT INTO widget_bindings(wid,song_rowid,user_id,updated_at) VALUES(?,?,?,datetime('now')) ON CONFLICT(wid) DO UPDATE SET song_rowid=excluded.song_rowid,updated_at=excluded.updated_at").bind(wid, songRowid || null, chatId).run();
  return r;
}

async function handleAutoGenre(chatId, env, send) {
  const today = new Date().toISOString().slice(0, 10), key = 'ai_calls_' + today, daily = 400;
  const models = ['@cf/meta/llama-3.1-8b-instruct', '@cf/meta/llama-3.2-3b-instruct', '@cf/qwen/qwen3-30b-a3b-fp8'];
  const allowed = ['Pop', 'Rock', 'Hip-Hop', 'Electronic', 'House', 'Techno', 'Trance', 'Phonk', 'Funk', 'R&B', 'Soul', 'Jazz', 'Blues', 'Country', 'Classical', 'Metal', 'Indie', 'Alternative', 'Reggae', 'Latin', 'K-Pop', 'Soundtrack', 'Folk', 'Disco', 'Afrobeat', 'Lo-fi', 'Ambient', 'Punk', 'Gospel', 'World', 'Acoustic', 'Dance', 'Drum and Bass', 'Dubstep'];
  const aliases = { 'hip hop': 'Hip-Hop', hiphop: 'Hip-Hop', rap: 'Hip-Hop', edm: 'Electronic', electro: 'Electronic', kpop: 'K-Pop', lofi: 'Lo-fi' };
  const norm = raw => { const v = String(raw || '').split(/[\r\n]/)[0].replace(/^\s*genre\s*:\s*/i, '').replace(/["'`]/g, '').trim().replace(/[.!]+$/, ''); if (!v || v.length > 45) return null; const parts = v.split(/\s*(?:,|\/|\+|&| and )\s*/i).map(x => x.trim()).filter(Boolean).slice(0, 2), out = []; for (const p of parts) { const k = p.toLowerCase(), g = aliases[k] || allowed.find(x => x.toLowerCase() === k); if (!g) return null; if (!out.includes(g)) out.push(g); } return out.length ? out.join(', ') : null; };
  const kw = s => { const v = ((s.artist || '') + ' ' + (s.title || '')).toLowerCase(); if (/\b(phonk|drift|cowbell)\b/.test(v)) return 'Phonk'; if (/\b(trap|rap|hip.?hop|drill)\b/.test(v)) return 'Hip-Hop'; if (/\b(pop|k.?pop)\b/.test(v)) return 'Pop'; if (/\bmetal\b/.test(v)) return 'Metal'; if (/\b(rock|punk)\b/.test(v)) return 'Rock'; const m = v.match(/\b(jazz|blues|funk|reggae|country|classical|techno|house|trance|edm|electronic)\b/); return m ? (m[1] === 'edm' ? 'Electronic' : m[1][0].toUpperCase() + m[1].slice(1)) : 'Other'; };
  await env.MY_DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?,'0')").bind(key).run();
  const usage = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
  let calls = parseInt((usage && usage.value) || '0', 10) || 0;
  if (calls >= daily) return send('⚠️ Daily AI limit (' + daily + ') reached.');
  await send('⏳ Checking songs that need a genre...');
  const { results } = await env.MY_DB.prepare("SELECT s.rowid,s.title,s.artist FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry') ORDER BY s.rowid LIMIT 5").all();
  if (!results || !results.length) {
    const p = await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs WHERE genre IS NULL OR TRIM(genre)='' OR lower(TRIM(genre))='other'").first();
    return send('✅ No unprocessed songs remain.\nStill Other/empty: ' + ((p && p.c) || 0) + '\nDaily usage: ' + calls + '/' + daily);
  }
  let cat = 0, ai = 0, fb = 0, fail = 0, rl = false; const manual = [];
  for (const song of results) {
    if (calls >= daily) break;
    let genre = null, lastErr = '', att = 0;
    for (const model of models) {
      if (calls >= daily) break;
      await env.MY_DB.prepare('UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key=?').bind(key).run(); calls++; att++;
      try {
        if (!env.AI) throw new Error('AI binding missing');
        const r = await env.AI.run(model, { messages: [{ role: 'system', content: 'Reply with ONLY 1-2 comma-separated genres from: ' + allowed.join(', ') + '.' }, { role: 'user', content: 'Artist: ' + (song.artist || '') + '\nTitle: ' + (song.title || '') }], temperature: 0, max_tokens: 20 });
        genre = norm(r && r.response);
        if (genre) { ai++; break; }
        lastErr = 'Invalid output';
      } catch (e) { lastErr = e.message; if (/rate|limit|429/i.test(e.message)) { rl = true; break; } }
    }
    if (!genre) { genre = kw(song); if (genre && genre !== 'Other') fb++; else { fail++; manual.push('#' + song.rowid + ' ' + song.artist + ' - ' + song.title); genre = 'Other'; } }
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre, song.rowid).run();
    await env.MY_DB.prepare("INSERT INTO autogenre_jobs(song_rowid,status,attempts,last_error,updated_at) VALUES(?,?,?,?,datetime('now')) ON CONFLICT(song_rowid) DO UPDATE SET status=excluded.status,attempts=excluded.attempts,last_error=excluded.last_error,updated_at=excluded.updated_at").bind(song.rowid, fail ? 'retry' : 'done', att, lastErr).run();
    if (genre !== 'Other') cat++;
  }
  const rem = await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry')").first();
  let rep = '✅ AutoGenre finished.\n\nProcessed: ' + results.length + '\nCategorized: ' + cat + '\nAI success: ' + ai + '\nKeyword fallback: ' + fb + '\nNeeds review: ' + fail + '\nRemaining: ' + ((rem && rem.c) || 0) + '\nDaily usage: ' + calls + '/' + daily;
  if (calls > Math.ceil(daily * 0.7)) rep += '\n⚠️ >70% quota used.';
  if (rl) rep += '\n⚠️ Rate limit reached.';
  if (manual.length) rep += '\n\nManual:\n' + manual.slice(0, 5).join('\n');
  return send(rep);
}

// ── Mini App HTML (v7) ───────────────────────────────────────────────────────

function buildMiniAppHTML() {
  return String.raw`<!doctype html>
<html lang="fa" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#0a0812">
<title>Grove</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
--bg:#0a0812;--s1:#120e1c;--s2:#191325;--s3:#211934;--s4:#2a2040;
--ln:#2c2340;--ln2:#3b2f55;
--tx:#f4f0fb;--mu:#a294bd;--fa:#6f6389;
--ac:#a97bff;--ac2:#7c4dff;--ac3:#d9bcff;
--cy:#4dd8f0;--pk:#ff5f92;--ok:#3ad9a0;--wn:#ffc44d;--bd:#ff5f6d;
--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);
--bar:0px;--top:56px;
--f:'Vazirmatn',system-ui,-apple-system,'Segoe UI',sans-serif;
}
body[data-t="rose"]{--bg:#100710;--s1:#1a0d18;--s2:#221221;--s3:#2b182b;--s4:#351f35;--ln:#3d2439;--ln2:#523049;--ac:#ff6f9c;--ac2:#e0447a;--ac3:#ffc2d6;--cy:#ffa8c4}
body[data-t="ocean"]{--bg:#050d16;--s1:#0b1723;--s2:#101f2e;--s3:#16283a;--s4:#1d3348;--ln:#24405a;--ln2:#315473;--ac:#48c6f5;--ac2:#1a86c9;--ac3:#b3e6ff;--cy:#6fe8dd}
body[data-t="mono"]{--bg:#0a0a0d;--s1:#131318;--s2:#1a1a21;--s3:#22222b;--s4:#2b2b36;--ln:#33333f;--ln2:#454553;--ac:#b9a8ff;--ac2:#8878d8;--ac3:#e4dcff;--cy:#9aa4b8}
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
html,body{height:100%}
body{font-family:var(--f);background:var(--bg);color:var(--tx);line-height:1.6;overflow:hidden;
 font-size:14px;-webkit-font-smoothing:antialiased}
body::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;
 background:radial-gradient(80% 55% at 15% -5%,rgba(124,77,255,.20),transparent 62%),radial-gradient(70% 50% at 92% 8%,rgba(77,216,240,.10),transparent 60%)}
body[data-t="rose"]::before{background:radial-gradient(80% 55% at 15% -5%,rgba(224,68,122,.20),transparent 62%),radial-gradient(70% 50% at 92% 8%,rgba(255,168,196,.09),transparent 60%)}
body[data-t="ocean"]::before{background:radial-gradient(80% 55% at 15% -5%,rgba(26,134,201,.22),transparent 62%),radial-gradient(70% 50% at 92% 8%,rgba(111,232,221,.09),transparent 60%)}
body[data-t="mono"]::before{background:radial-gradient(80% 55% at 15% -5%,rgba(136,120,216,.16),transparent 62%),radial-gradient(70% 50% at 92% 8%,rgba(154,164,184,.07),transparent 60%)}
button,input,select{font:inherit;color:inherit;background:none;border:0;outline:0}
button{cursor:pointer;touch-action:manipulation}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--ln2);border-radius:9px}
::-webkit-scrollbar-thumb:hover{background:var(--ac2)}
*{scrollbar-width:thin;scrollbar-color:var(--ln2) transparent}
svg.i{width:20px;height:20px;flex:none;display:block}
svg.i.s{width:16px;height:16px}svg.i.l{width:26px;height:26px}
.sp{flex:1}

#app{position:relative;z-index:1;height:100%;display:flex;flex-direction:column}
#hdr{flex:none;display:flex;align-items:center;gap:10px;padding:calc(var(--sat) + 12px) 16px 12px;
 background:rgba(10,8,18,.72);backdrop-filter:blur(14px);border-bottom:1px solid var(--ln)}
body[data-t="rose"] #hdr{background:rgba(16,7,16,.72)}
body[data-t="ocean"] #hdr{background:rgba(5,13,22,.72)}
body[data-t="mono"] #hdr{background:rgba(10,10,13,.72)}
.mark{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none;
 background:linear-gradient(140deg,var(--ac3),var(--ac2));color:#150c26;font-weight:900;font-size:15px}
.brand{font-weight:900;font-size:15px;letter-spacing:.16em}
.ico{width:36px;height:36px;flex:none;border-radius:11px;display:grid;place-items:center;color:var(--mu);
 border:1px solid var(--ln);background:var(--s1);transition:.15s;position:relative}
.ico:active{transform:scale(.9)}
.ico.on{color:var(--ac3);border-color:var(--ac2);background:var(--s3)}
.ico.dgr{color:var(--bd)}
.dot{position:absolute;top:-4px;inset-inline-end:-4px;min-width:16px;height:16px;padding:0 4px;border-radius:9px;
 background:var(--ac);color:#150c26;font-size:9px;font-weight:900;display:grid;place-items:center}

#main{flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding-bottom:calc(var(--bar) + var(--sab) + 16px)}
.wrap{max-width:720px;margin:0 auto;padding:0 16px}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 16px;border-radius:12px;
 font-size:13px;font-weight:700;border:1px solid var(--ln2);background:var(--s2);transition:.15s;white-space:nowrap}
.btn:active{transform:scale(.96)}
.btn.pri{background:linear-gradient(120deg,var(--ac3),var(--ac));color:#160c28;border-color:transparent;font-weight:800}
.btn.gh{background:transparent}
.btn.dgr{border-color:rgba(255,95,109,.5);color:var(--bd);background:rgba(255,95,109,.07)}
.btn.full{width:100%}
.btn.sm{padding:7px 12px;font-size:12px;border-radius:10px}
.btn[disabled]{opacity:.35;pointer-events:none}

.tools{display:flex;gap:8px;align-items:center;padding:14px 0 10px}
.search{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:42px;padding:0 12px;border-radius:12px;
 background:var(--s1);border:1px solid var(--ln);transition:.15s}
.search:focus-within{border-color:var(--ac2)}
.search svg{color:var(--fa)}
#q{flex:1;min-width:0;font-size:13.5px}
#q::placeholder{color:var(--fa)}
#q::-webkit-search-cancel-button,#q::-webkit-search-decoration{-webkit-appearance:none;display:none}
#qx{color:var(--fa);padding:4px;display:none}
#qx.on{display:block}
.dd{position:relative;flex:none}
.dd>button{height:42px;display:flex;align-items:center;gap:6px;padding:0 12px;border-radius:12px;
 background:var(--s1);border:1px solid var(--ln);font-size:12.5px;font-weight:700;color:var(--mu)}
.ddm{position:absolute;top:48px;inset-inline-end:0;z-index:30;min-width:158px;padding:5px;border-radius:14px;
 background:var(--s3);border:1px solid var(--ln2);box-shadow:0 18px 44px rgba(0,0,0,.6);
 opacity:0;transform:translateY(-6px);pointer-events:none;transition:.16s}
.ddm.on{opacity:1;transform:none;pointer-events:auto}
.ddm button{display:flex;align-items:center;gap:8px;width:100%;padding:9px 11px;border-radius:10px;font-size:13px;text-align:start}
.ddm button.on{color:var(--ac3);background:rgba(169,123,255,.1)}
.ddm button svg{margin-inline-start:auto;opacity:0}
.ddm button.on svg{opacity:1}

.tabs{display:flex;gap:3px;padding:4px;border-radius:13px;background:var(--s1);border:1px solid var(--ln);margin-bottom:12px}
.tabs button{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 4px;
 border-radius:10px;font-size:12px;font-weight:700;color:var(--mu);transition:.15s}
.tabs button.on{background:linear-gradient(120deg,var(--ac3),var(--ac));color:#160c28}
.tabs button b{font-size:10px;font-weight:900;opacity:.7}
@media(max-width:430px){.tabs button span{display:none}}

.chips{display:flex;gap:7px;overflow-x:auto;padding:2px 0 12px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:none;display:inline-flex;align-items:center;gap:7px;padding:7px 13px;border-radius:11px;
 font-size:12px;font-weight:700;color:var(--mu);background:var(--s1);border:1px solid var(--ln);transition:.15s}
.chip i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.chip b{font-size:10px;font-weight:900;opacity:.55}
.chip.on{color:var(--ac3);border-color:var(--ac2);background:rgba(169,123,255,.12)}

.head{display:flex;align-items:center;gap:8px;padding:4px 0 10px;flex-wrap:wrap}
.head h2{font-size:11px;font-weight:800;letter-spacing:.16em;color:var(--fa);text-transform:uppercase}
.head .n{font-size:11px;color:var(--fa)}

.list{display:flex;flex-direction:column;gap:5px}
.row{display:flex;align-items:center;gap:11px;padding:8px 10px;border-radius:14px;background:var(--s1);
 border:1px solid transparent;transition:background .15s,border-color .15s;user-select:none;position:relative}
.row:active{background:var(--s2)}
.row.play{border-color:var(--ac2);background:linear-gradient(100deg,rgba(169,123,255,.13),var(--s1))}
.row.sel{border-color:var(--ac3);background:rgba(169,123,255,.14)}
.art{width:44px;height:44px;flex:none;border-radius:11px;overflow:hidden;position:relative;display:grid;place-items:center;
 font-weight:900;font-size:13px;color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.5)}
.art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}
.art img.ok{opacity:1}
.art .bdg{position:absolute;bottom:2px;inset-inline-end:2px;z-index:2;width:14px;height:14px;border-radius:5px;
 display:grid;place-items:center;background:rgba(8,5,14,.8)}
.art .bdg svg{width:9px;height:9px}
.art .eq{position:absolute;inset:0;z-index:3;display:none;align-items:flex-end;justify-content:center;gap:2.5px;
 padding-bottom:12px;background:rgba(8,5,14,.6)}
.art .eq i{width:3px;height:15px;border-radius:2px;background:var(--ac3);animation:eqa .75s ease-in-out infinite alternate}
.art .eq i:nth-child(2){animation-delay:.2s;background:var(--cy)}
.art .eq i:nth-child(3){animation-delay:.4s}
.row.play .eq{display:flex}
.row.play.pause .eq i{animation-play-state:paused}
@keyframes eqa{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
.meta{flex:1;min-width:0}
.meta .t{font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row.play .meta .t{color:var(--ac3)}
.meta .a{font-size:11.5px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .ico{width:32px;height:32px;border:0;background:transparent}
.tick{width:20px;height:20px;flex:none;border-radius:7px;border:2px solid var(--ln2);display:none;place-items:center;color:#160c28}
body.selmode .tick{display:grid}
.row.sel .tick{background:var(--ac);border-color:var(--ac)}
.tick svg{width:12px;height:12px;opacity:0}
.row.sel .tick svg{opacity:1}

.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.card{padding:10px;border-radius:16px;background:var(--s1);border:1px solid var(--ln);position:relative;transition:.15s}
.card:active{transform:scale(.97)}
.card .cv{height:96px;border-radius:12px;display:grid;place-items:center;font-weight:900;font-size:26px;color:#fff;margin-bottom:9px;text-shadow:0 2px 8px rgba(0,0,0,.4)}
.card .nm{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card .ct{font-size:11px;color:var(--mu);margin-top:1px}
.card .kb{position:absolute;top:14px;inset-inline-end:14px;width:28px;height:28px;border-radius:9px;
 background:rgba(8,5,14,.6);display:grid;place-items:center;color:#fff}
.card.new{display:grid;place-items:center;min-height:158px;border-style:dashed;border-color:var(--ln2);color:var(--ac3);gap:6px}

.empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:52px 20px;color:var(--mu)}
.empty .ic{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;background:var(--s2);border:1px solid var(--ln2);color:var(--ac3);margin-bottom:4px}
.empty h3{font-size:14px;font-weight:800;color:var(--tx)}
.empty p{font-size:12px;max-width:30ch}
.sk{display:flex;gap:11px;padding:8px 10px;border-radius:14px;background:var(--s1)}
.sk i{display:block;border-radius:9px;background:linear-gradient(100deg,var(--s2) 35%,var(--s3) 50%,var(--s2) 65%);background-size:220% 100%;animation:sh 1.2s linear infinite}
.sk .x{width:44px;height:44px;flex:none}.sk .y{flex:1;height:12px;margin-top:8px}.sk .z{width:52px;height:10px;margin-top:9px}
@keyframes sh{to{background-position:-120% 0}}
.more{display:flex;justify-content:center;padding:16px 0 4px}

#selbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--bar) + var(--sab) + 12px);z-index:60;
 display:flex;align-items:center;gap:6px;padding:8px 10px;border-radius:15px;background:var(--s4);
 border:1px solid var(--ac2);box-shadow:0 16px 40px rgba(0,0,0,.6);max-width:calc(100vw - 24px)}
#selbar .n{font-size:12px;font-weight:800;color:var(--ac3);padding:0 6px;white-space:nowrap}

#bar{position:fixed;left:0;right:0;bottom:0;z-index:55;height:calc(64px + var(--sab));padding:0 12px var(--sab);
 display:flex;align-items:center;gap:10px;background:rgba(18,14,28,.94);backdrop-filter:blur(18px);
 border-top:1px solid var(--ln2);touch-action:none}
body[data-t="rose"] #bar{background:rgba(26,13,24,.94)}
body[data-t="ocean"] #bar{background:rgba(11,23,35,.94)}
body[data-t="mono"] #bar{background:rgba(19,19,24,.94)}
#grip{position:absolute;top:5px;left:50%;transform:translateX(-50%);width:34px;height:3px;border-radius:3px;background:var(--ln2)}
#bseek{position:absolute;top:-2px;left:0;right:0;height:4px;background:var(--s3);cursor:pointer}
#bseek i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--ac2),var(--ac3))}
#bart{width:42px;height:42px;flex:none;border-radius:50%;overflow:hidden;position:relative;display:grid;place-items:center;
 font-weight:900;font-size:11px;color:#fff}
#bart img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#bmeta{flex:1;min-width:0}
#bmeta .t{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bmeta .a{font-size:11px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbtn{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;
 background:linear-gradient(120deg,var(--ac3),var(--ac));color:#160c28}
.pbtn:active{transform:scale(.92)}
.pbtn svg{width:20px;height:20px}
@media(max-width:400px){#bprev{display:none}}

.page{position:fixed;inset:0;z-index:70;background:var(--bg);display:flex;flex-direction:column;
 transform:translateY(100%);transition:transform .34s cubic-bezier(.22,.9,.28,1);visibility:hidden}
.page.on{transform:none;visibility:visible}
.page.slide{transform:translateX(100%)}
html[dir="rtl"] .page.slide{transform:translateX(-100%)}
.page.slide.on{transform:none}
.ph{flex:none;display:flex;align-items:center;gap:10px;padding:calc(var(--sat) + 12px) 16px 12px;border-bottom:1px solid var(--ln)}
.ph .ttl{font-size:13px;font-weight:800;letter-spacing:.06em}
.pb{flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:16px 16px calc(var(--sab) + 20px)}
.pb.tight{padding:0}

#np .pb{display:flex;flex-direction:column;max-width:520px;margin:0 auto;width:100%}
#stage{position:relative;width:min(66vw,250px);aspect-ratio:1;margin:6px auto 18px;flex:none}
#glow{position:absolute;inset:-16%;border-radius:50%;filter:blur(44px);opacity:.4}
.vinyl{position:absolute;inset:0;animation:spin 16s linear infinite;animation-play-state:paused}
body.playing .vinyl{animation-play-state:running}
@keyframes spin{to{transform:rotate(360deg)}}
.arm{position:absolute;top:2%;inset-inline-end:-4%;width:38%;height:38%;transform-origin:top right;
 transform:rotate(-26deg);transition:transform .7s cubic-bezier(.3,1.2,.5,1)}
body.playing .arm{transform:rotate(4deg)}
#orb{position:absolute;inset:16%;border-radius:50%;will-change:transform}
#ring{position:absolute;inset:0}
#ring svg{width:100%;height:100%;transform:rotate(-90deg)}
#bars{position:absolute;left:50%;bottom:14%;transform:translateX(-50%);display:flex;align-items:flex-end;gap:3px;height:38px}
#bars i{width:3.5px;height:100%;border-radius:3px;background:linear-gradient(180deg,var(--ac3),var(--ac2));transform:scaleY(.14);transform-origin:bottom}
#npt{text-align:center;font-size:19px;font-weight:900;margin-bottom:2px;overflow-wrap:anywhere}
#npa{text-align:center;font-size:13px;color:var(--mu);margin-bottom:16px}
.seek{position:relative;height:22px;cursor:pointer;touch-action:none;direction:ltr;flex:none}
.seek::before{content:'';position:absolute;left:0;right:0;top:50%;height:4px;transform:translateY(-50%);border-radius:4px;background:var(--s3)}
.seek i{position:absolute;left:0;top:50%;height:4px;transform:translateY(-50%);border-radius:4px;width:0;background:linear-gradient(90deg,var(--ac2),var(--ac3))}
.seek b{position:absolute;top:50%;left:0;width:13px;height:13px;border-radius:50%;transform:translate(-50%,-50%);background:var(--ac3);opacity:0;transition:opacity .15s}
.seek:hover b,.seek.act b{opacity:1}
.times{display:flex;justify-content:space-between;font-size:11px;color:var(--fa);direction:ltr;margin-top:3px;font-variant-numeric:tabular-nums}
.npc{display:flex;align-items:center;justify-content:center;gap:14px;margin:18px 0;direction:ltr;flex:none}
.npc .pbtn{width:62px;height:62px}
.npc .pbtn svg{width:27px;height:27px}
.npc .ico{width:42px;height:42px;border-radius:50%}
.npa{display:flex;gap:8px;justify-content:center;margin-top:auto;padding-top:16px;flex:none}
.npa .ico{width:46px;height:46px;border-radius:14px}
.heart.on{color:var(--pk)!important;border-color:rgba(255,95,146,.45)!important;background:rgba(255,95,146,.1)!important}
.heart.on svg{fill:var(--pk)}
.heart.pop svg{animation:hp .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes hp{0%{transform:scale(.5)}55%{transform:scale(1.35)}100%{transform:scale(1)}}

#lyr{background:#0d0d10}
#lyrbg{position:absolute;inset:0;z-index:0;transition:background .6s}
#lyr .ph,#lyr .pb,#lyr .lf{position:relative;z-index:1}
#lyr .ph{border:0;align-items:flex-start}
#lcv{width:52px;height:52px;border-radius:9px;overflow:hidden;flex:none;position:relative;background:var(--s3)}
#lcv img{width:100%;height:100%;object-fit:cover}
#lmeta{flex:1;min-width:0;padding-top:3px}
#lmeta .t{font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lmeta .a{font-size:12.5px;color:rgba(255,255,255,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rnd{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14);color:#fff}
.rnd:active{transform:scale(.9)}
#llines{padding:8px 4px 40px;display:flex;flex-direction:column;gap:22px}
.ll{font-size:clamp(21px,5.6vw,29px);font-weight:800;line-height:1.3;color:#fff;cursor:pointer;
 transition:opacity .35s,filter .35s,transform .35s;transform-origin:var(--to,left);overflow-wrap:anywhere;letter-spacing:-.01em}
.ll[data-d="0"]{opacity:1;filter:none}
.ll[data-d="1"]{opacity:.5;filter:blur(1.4px)}
.ll[data-d="2"]{opacity:.34;filter:blur(2.4px)}
.ll[data-d="3"]{opacity:.24;filter:blur(3.2px)}
.ll[data-d="4"]{opacity:.18;filter:blur(4px)}
.ll[data-d="5"]{opacity:.14;filter:blur(4.6px)}
body.noblur .ll{filter:none!important}
.ll.plain{opacity:.82;filter:none;cursor:default;font-size:clamp(17px,4.4vw,21px)}
#lsync{position:absolute;left:50%;bottom:calc(var(--sab) + 168px);transform:translateX(-50%);z-index:3;
 padding:8px 16px;border-radius:20px;background:rgba(255,255,255,.16);color:#fff;font-size:12px;font-weight:700;backdrop-filter:blur(8px)}
.lf{flex:none;padding:0 20px calc(var(--sab) + 18px)}
.lf .seek::before{background:rgba(255,255,255,.26)}
.lf .seek i{background:#fff}
.lf .seek b{background:#fff}
.lf .times{color:rgba(255,255,255,.6)}
.lc{display:flex;align-items:center;justify-content:center;gap:44px;margin:14px 0 10px;direction:ltr}
.lc button{color:#fff;padding:6px}
.lc button:active{transform:scale(.9)}
.lc svg{width:30px;height:30px}
.lc .big svg{width:40px;height:40px}
.lv{display:flex;align-items:center;gap:12px;direction:ltr;color:rgba(255,255,255,.7)}
.lv input{flex:1;-webkit-appearance:none;height:4px;border-radius:4px;background:rgba(255,255,255,.26)}
.lv input::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff}
.lv input::-moz-range-thumb{width:12px;height:12px;border:0;border-radius:50%;background:#fff}

#gm .pb{padding:0;display:flex;flex-direction:column;max-width:560px;margin:0 auto;width:100%}
#gwrap{position:relative;flex:1;min-height:0;margin:0 14px;border-radius:18px;overflow:hidden;background:var(--s1);border:1px solid var(--ln)}
#gcv{display:block;width:100%;height:100%;touch-action:none}
#ghud{flex:none;display:flex;align-items:center;justify-content:center;gap:22px;padding:14px 16px calc(var(--sab) + 16px);font-size:12px;color:var(--mu)}
#ghud b{color:var(--ac3);font-size:16px;font-weight:900;font-variant-numeric:tabular-nums}
.gov{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;
 background:rgba(8,5,14,.9);backdrop-filter:blur(6px);padding:24px;text-align:center}
.gov h3{font-size:18px;font-weight:900}
.gov p{font-size:12.5px;color:var(--mu);max-width:32ch}
.gov .btn{min-width:180px}
#ggrade{font-size:56px;font-weight:900;background:linear-gradient(120deg,var(--ac3),var(--cy));-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1}
#gstats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%;max-width:300px;margin:4px 0}
#gstats div{padding:9px;border-radius:11px;background:var(--s2);border:1px solid var(--ln)}
#gstats span{display:block;font-size:10px;color:var(--fa)}
#gstats b{font-size:15px;font-weight:900}

#scrim{position:fixed;inset:0;z-index:80;background:rgba(5,3,10,.66);opacity:0;pointer-events:none;transition:opacity .26s}
#scrim.on{opacity:1;pointer-events:auto}
.sheet{position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;justify-content:center;pointer-events:none}
.sheet .pan{pointer-events:auto;width:min(100%,560px);max-height:86vh;display:flex;flex-direction:column;
 background:var(--s3);border:1px solid var(--ln2);border-bottom:0;border-radius:22px 22px 0 0;
 transform:translateY(102%);transition:transform .34s cubic-bezier(.22,.9,.28,1);box-shadow:0 -18px 50px rgba(0,0,0,.6)}
.sheet.on .pan{transform:none}
.gz{flex:none;padding:10px 16px 0;touch-action:none;cursor:grab}
.gz .g{width:36px;height:4px;border-radius:3px;background:var(--ln2);margin:0 auto 10px}
.sh{display:flex;align-items:center;gap:10px;padding:0 16px 12px}
.sh h3{font-size:14px;font-weight:800;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb{overflow-y:auto;overscroll-behavior:contain;padding:0 16px calc(var(--sab) + 18px)}
.stabs{display:flex;gap:3px;padding:4px;margin:0 16px 14px;border-radius:12px;background:var(--s1);border:1px solid var(--ln)}
.stabs button{flex:1;padding:8px 4px;border-radius:9px;font-size:11.5px;font-weight:700;color:var(--mu)}
.stabs button.on{background:var(--s4);color:var(--ac3)}
.sec{margin-bottom:18px}
.sec>h4{font-size:10px;font-weight:800;letter-spacing:.16em;color:var(--fa);text-transform:uppercase;margin-bottom:9px}
.themes{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.th{padding:9px;border-radius:13px;background:var(--s1);border:1px solid var(--ln);display:flex;align-items:center;gap:9px;font-size:12px;font-weight:700;color:var(--mu)}
.th i{width:26px;height:26px;border-radius:8px;flex:none}
.th.on{border-color:var(--ac2);color:var(--tx);background:var(--s2)}
.opts{display:flex;flex-direction:column;gap:6px}
.opt{display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:12px;background:var(--s1);border:1px solid var(--ln);font-size:13px;width:100%;text-align:start}
.opt .fl{width:22px;height:15px;border-radius:3px;flex:none;overflow:hidden}
.opt .ck{margin-inline-start:auto;color:var(--ac3);opacity:0}
.opt.on{border-color:var(--ac2)}
.opt.on .ck{opacity:1}
.tg{width:40px;height:23px;border-radius:12px;background:var(--ln2);position:relative;flex:none;margin-inline-start:auto;transition:.2s}
.tg::after{content:'';position:absolute;top:3px;left:3px;width:17px;height:17px;border-radius:50%;background:#fff;transition:.2s}
.tg.on{background:var(--ac)}
.tg.on::after{left:20px}
.seg{display:flex;gap:5px}
.seg button{flex:1;padding:9px;border-radius:11px;background:var(--s1);border:1px solid var(--ln);font-size:12px;font-weight:700;color:var(--mu)}
.seg button.on{border-color:var(--ac2);color:var(--ac3);background:var(--s2)}
.rng{display:flex;align-items:center;gap:11px;padding:11px 13px;border-radius:12px;background:var(--s1);border:1px solid var(--ln);font-size:12.5px}
.rng input{flex:1;-webkit-appearance:none;height:4px;border-radius:4px;background:var(--ln2)}
.rng input::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:var(--ac)}
.rng input::-moz-range-thumb{width:15px;height:15px;border:0;border-radius:50%;background:var(--ac)}
.rng b{font-size:11px;color:var(--ac3);min-width:34px;text-align:end;font-variant-numeric:tabular-nums}
.plrow{display:flex;align-items:center;gap:11px;width:100%;padding:10px;border-radius:13px;background:var(--s1);border:1px solid var(--ln);margin-bottom:6px;text-align:start}
.plrow .cv{width:38px;height:38px;border-radius:10px;flex:none;display:grid;place-items:center;font-weight:900;font-size:13px;color:#fff}
.plrow .m{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.plrow .m .t{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.plrow .m .c{font-size:11px;color:var(--mu)}
.plrow.in{border-color:var(--ac2);background:rgba(169,123,255,.09)}
.badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:7px;font-size:10px;font-weight:800;
 background:rgba(169,123,255,.18);color:var(--ac3);border:1px solid rgba(169,123,255,.35)}
.fld{width:100%;padding:12px 14px;border-radius:12px;background:var(--s1);border:1px solid var(--ln2);font-size:14px}
.fld:focus{border-color:var(--ac2)}
.acts{display:flex;gap:8px;margin-top:14px}
.acts .btn{flex:1}
.acts.del{direction:ltr}
.dgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}
.dcell{padding:10px 12px;border-radius:12px;background:var(--s1);border:1px solid var(--ln)}
.dcell span{display:block;font-size:10px;color:var(--fa);font-weight:700;letter-spacing:.06em}
.dcell b{font-size:12.5px;font-weight:700;overflow-wrap:anywhere}
.dhead{display:flex;gap:12px;align-items:center}
.dart{width:72px;height:72px;border-radius:16px;flex:none;overflow:hidden;position:relative;display:grid;place-items:center;font-weight:900;font-size:20px;color:#fff}
.dart img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}

.qrow{display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:12px;background:var(--s1);border:1px solid transparent;margin-bottom:5px}
.qrow.cur{border-color:var(--ac2);background:rgba(169,123,255,.1)}
.qrow .art{width:36px;height:36px;border-radius:9px}
.qrow .meta .t{font-size:12.5px}
.qrow .meta .a{font-size:11px}
.qrow .ico{width:28px;height:28px}
.qrow .ico svg{width:14px;height:14px}
.qrow.drag{opacity:.35}
.qghost{position:fixed;z-index:200;pointer-events:none;opacity:.95;background:var(--s4)!important;border-color:var(--ac3)!important;box-shadow:0 16px 40px rgba(0,0,0,.7)}

#toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--bar) + var(--sab) + 14px);z-index:150;
 display:flex;flex-direction:column-reverse;gap:7px;width:min(calc(100vw - 24px),400px);pointer-events:none}
.toast{display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:14px;background:var(--s4);
 border:1px solid var(--ln2);box-shadow:0 14px 36px rgba(0,0,0,.6);font-size:12.5px;pointer-events:auto;
 touch-action:pan-x;animation:tin .26s cubic-bezier(.2,.9,.3,1.2)}
@keyframes tin{from{opacity:0;transform:translateY(12px)}}
.toast span{flex:1;min-width:0}
.toast.ok{border-color:rgba(58,217,160,.45)}
.toast.ok svg{color:var(--ok)}
.toast.bad{border-color:rgba(255,95,109,.45)}
.toast.bad svg{color:var(--bd)}
.toast .un{flex:none;padding:5px 11px;border-radius:9px;font-size:11.5px;font-weight:800;color:var(--ac3);
 background:rgba(169,123,255,.14);border:1px solid rgba(169,123,255,.35)}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style></head>
<body data-t="violet">
<!-- SVG Icons (omitted for brevity, they are included in the actual string below) -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="i-play" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.2v13.6L19 12z"/></symbol>
<symbol id="i-pause" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></symbol>
<symbol id="i-prev" viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2.2v12H6zM19 6v12l-9.5-6z"/></symbol>
<symbol id="i-next" viewBox="0 0 24 24"><path fill="currentColor" d="M15.8 6H18v12h-2.2zM5 6v12l9.5-6z"/></symbol>
<symbol id="i-up" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M6 15l6-6 6 6"/></symbol>
<symbol id="i-dn" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/></symbol>
<symbol id="i-back" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></symbol>
<symbol id="i-gear" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3"/><path stroke-linejoin="round" d="M12 2.6l1.3 2.5 2.8-.5.9 2.7 2.7.9-.5 2.8 2.5 1.3-2.5 1.3.5 2.8-2.7.9-.9 2.7-2.8-.5L12 21.4l-1.3-2.5-2.8.5-.9-2.7-2.7-.9.5-2.8L2.3 12l2.5-1.3-.5-2.8 2.7-.9.9-2.7 2.8.5z"/></g></symbol>
<symbol id="i-dots" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></g></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></g></symbol>
<symbol id="i-heart" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 20.4C10.4 20 3.6 15.7 2.2 11.2 1 7.5 3 4.6 6.2 4.6c2.2 0 3.6 1.2 4.4 2.5L12 9.4l1.4-2.3c.8-1.3 2.2-2.5 4.4-2.5 3.2 0 5.2 2.9 4 6.6-1.4 4.5-8.2 8.8-9.8 9.2z"/></symbol>
<symbol id="i-note" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="17.5" cy="16" r="2.5" fill="currentColor"/></symbol>
<symbol id="i-list" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 16.5l9 5 9-5"/></g></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/></g></symbol>
<symbol id="i-queue" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 11h16M4 16h9"/></g><path fill="currentColor" d="M16.5 14.5v6l5-3z"/></symbol>
<symbol id="i-shuf" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3.5c5.5 0 8 12 13.5 12H21M3 18h3.5c2.2 0 3.8-1.9 5.2-4M13.3 8.2C14.7 6.9 16.3 6 18 6h3"/><path d="M18.5 3.5L21 6l-2.5 2.5M18.5 15.5L21 18l-2.5 2.5"/></g></symbol>
<symbol id="i-rep" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5L20 5.5l-3 3M4 11V9.5a4 4 0 014-4h12M7 21.5l-3-3 3-3M20 13v1.5a4 4 0 01-4 4H4"/></g></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.5l5 5L19.5 7"/></symbol>
<symbol id="i-plus" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M12 5v14M5 12h14"/></symbol>
<symbol id="i-trash" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M9 7V4.8a.8.8 0 01.8-.8h4.4a.8.8 0 01.8.8V7M6.5 7l1 12.2a1 1 0 001 .8h7a1 1 0 001-.8L17.5 7"/></g></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M21 3L3 10.5l7 3 3 7z"/></symbol>
<symbol id="i-link" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a5 5 0 007.1 0l2.4-2.4a5 5 0 00-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 00-7.1 0l-2.4 2.4a5 5 0 007.1 7.1L13 18.1"/></g></symbol>
<symbol id="i-lyr" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 4h14v16H5z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/></g></symbol>
<symbol id="i-game" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M7 8h10a4 4 0 014 4v3.5a2.8 2.8 0 01-5.1 1.6L14.5 15h-5l-1.4 2.1A2.8 2.8 0 013 15.5V12a4 4 0 014-4z"/><path stroke-linecap="round" d="M8 11v2.5M6.8 12.2h2.4M15.5 11.5h.01M17.5 13.5h.01"/></g></symbol>
<symbol id="i-dice" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.9"/><g fill="currentColor"><circle cx="8.5" cy="8.5" r="1.4"/><circle cx="15.5" cy="8.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/></g></symbol>
<symbol id="i-alert" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5L22 20H2z"/><path d="M12 10v4"/></g><circle cx="12" cy="17" r="1.1" fill="currentColor"/></symbol>
<symbol id="i-grip" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></g></symbol>
<symbol id="i-vol" viewBox="0 0 24 24"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9z"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M16 9.5a3.6 3.6 0 010 5M18.5 7a7.2 7.2 0 010 10"/></symbol>
<symbol id="i-mute" viewBox="0 0 24 24"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9z"/><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></symbol>
<symbol id="i-edit" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14.5 5.5l4 4"/></g></symbol>
</defs></svg>

<div id="app">
  <header id="hdr">
    <div class="mark">G</div>
    <div class="brand">GROVE</div>
    <div class="sp"></div>
    <button class="ico" id="btnSet" aria-label="Settings"><svg class="i"><use href="#i-gear"/></svg></button>
  </header>

  <div id="main"><div class="wrap">
    <div class="tools">
      <div class="search">
        <svg class="i s"><use href="#i-search"/></svg>
        <input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Song or artist…">
        <button id="qx" aria-label="Clear"><svg class="i s"><use href="#i-x"/></svg></button>
      </div>
      <div class="dd" id="sortDD">
        <button id="sortBtn"><span id="sortLbl">Title</span><svg class="i s"><use href="#i-dn"/></svg></button>
        <div class="ddm" id="sortMenu">
          <button data-s="title" class="on"><span>Title</span><svg class="i s"><use href="#i-check"/></svg></button>
          <button data-s="artist"><span>Artist</span><svg class="i s"><use href="#i-check"/></svg></button>
          <button data-s="newest"><span>Newest</span><svg class="i s"><use href="#i-check"/></svg></button>
        </div>
      </div>
      <button class="ico" id="btnRand" aria-label="Random"><svg class="i"><use href="#i-dice"/></svg></button>
    </div>

    <div class="tabs" id="tabs">
      <button data-v="library" class="on"><svg class="i s"><use href="#i-note"/></svg><span>Library</span><b id="cLib">0</b></button>
      <button data-v="favorites"><svg class="i s"><use href="#i-heart"/></svg><span>Liked</span><b id="cFav">0</b></button>
      <button data-v="playlists"><svg class="i s"><use href="#i-list"/></svg><span>Lists</span><b id="cPl">0</b></button>
      <button data-v="recent"><svg class="i s"><use href="#i-clock"/></svg><span>Recent</span><b id="cRec">0</b></button>
    </div>

    <div class="chips" id="chips"></div>

    <div class="head">
      <h2 id="lTitle">Library</h2><span class="n" id="lCount"></span><div class="sp"></div>
      <button class="btn gh sm" id="bPlayAll"><svg class="i s"><use href="#i-play"/></svg><span>Play all</span></button>
      <button class="btn gh sm" id="bShufAll"><svg class="i s"><use href="#i-shuf"/></svg></button>
      <button class="btn gh sm" id="bClearRec" hidden><svg class="i s"><use href="#i-trash"/></svg></button>
      <button class="btn pri sm" id="bNewPl" hidden><svg class="i s"><use href="#i-plus"/></svg><span>New</span></button>
    </div>

    <div class="list" id="list"></div>
    <div class="more" id="more" hidden><button class="btn" id="bMore"><span>Load more</span></button></div>
    <div style="height:20px"></div>
  </div></div>
</div>

<div id="selbar" hidden>
  <span class="n" id="selN">0</span>
  <button class="btn sm" id="selQ"><svg class="i s"><use href="#i-queue"/></svg></button>
  <button class="btn sm" id="selF"><svg class="i s"><use href="#i-heart"/></svg></button>
  <button class="btn sm" id="selP"><svg class="i s"><use href="#i-list"/></svg></button>
  <button class="btn sm dgr" id="selD"><svg class="i s"><use href="#i-trash"/></svg></button>
  <button class="ico" id="selX"><svg class="i s"><use href="#i-x"/></svg></button>
</div>

<div id="bar" hidden>
  <div id="grip"></div>
  <div id="bseek"><i></i></div>
  <div id="bart"></div>
  <div id="bmeta"><div class="t"></div><div class="a"></div></div>
  <button class="ico" id="bprev"><svg class="i"><use href="#i-prev"/></svg></button>
  <button class="pbtn" id="bplay"><svg class="i"><use id="bplayI" href="#i-play"/></svg></button>
  <button class="ico" id="bnext"><svg class="i"><use href="#i-next"/></svg></button>
  <button class="ico" id="bqueue"><svg class="i"><use href="#i-queue"/></svg><span class="dot" id="bqn">0</span></button>
</div>

<!-- NOW PLAYING -->
<div class="page" id="np">
  <div class="ph" id="npHead">
    <button class="ico" id="npClose"><svg class="i"><use href="#i-dn"/></svg></button>
    <div class="sp"></div>
    <div class="ttl" id="npLbl">Now playing</div>
    <div class="sp"></div>
    <button class="ico" id="npMenu"><svg class="i"><use href="#i-dots"/></svg></button>
  </div>
  <div class="pb">
    <div id="stage"><div id="glow"></div><div id="viz"></div></div>
    <div id="npt"></div><div id="npa"></div>
    <div class="seek" id="npSeek"><i></i><b></b></div>
    <div class="times"><span id="npCur">0:00</span><span id="npDur">0:00</span></div>
    <div class="npc">
      <button class="ico" id="npShuf"><svg class="i"><use href="#i-shuf"/></svg></button>
      <button class="ico" id="npPrev"><svg class="i l"><use href="#i-prev"/></svg></button>
      <button class="pbtn" id="npPlay"><svg class="i"><use id="npPlayI" href="#i-play"/></svg></button>
      <button class="ico" id="npNext"><svg class="i l"><use href="#i-next"/></svg></button>
      <button class="ico" id="npRep"><svg class="i"><use href="#i-rep"/></svg></button>
    </div>
    <div class="npa">
      <button class="ico heart" id="npFav"><svg class="i"><use href="#i-heart"/></svg></button>
      <button class="ico" id="npPl"><svg class="i"><use href="#i-list"/></svg></button>
      <button class="ico" id="npLyr"><svg class="i"><use href="#i-lyr"/></svg></button>
      <button class="ico" id="npGame"><svg class="i"><use href="#i-game"/></svg></button>
      <button class="ico" id="npSend"><svg class="i"><use href="#i-send"/></svg></button>
    </div>
  </div>
</div>

<!-- LYRICS -->
<div class="page" id="lyr">
  <div id="lyrbg"></div>
  <div class="ph">
    <div id="lcv"></div>
    <div id="lmeta"><div class="t"></div><div class="a"></div></div>
    <button class="rnd" id="lyrX"><svg class="i"><use href="#i-x"/></svg></button>
    <button class="rnd" id="lyrMenu"><svg class="i"><use href="#i-dots"/></svg></button>
  </div>
  <div class="pb" id="lyrScroll"><div id="llines"></div></div>
  <button id="lsync" hidden>Resume sync</button>
  <div class="lf">
    <div class="seek" id="lyrSeek"><i></i><b></b></div>
    <div class="times"><span id="lyrCur">0:00</span><span id="lyrRem">-0:00</span></div>
    <div class="lc">
      <button id="lyrPrev"><svg class="i"><use href="#i-prev"/></svg></button>
      <button id="lyrPlay" class="big"><svg class="i"><use id="lyrPlayI" href="#i-play"/></svg></button>
      <button id="lyrNext"><svg class="i"><use href="#i-next"/></svg></button>
    </div>
    <div class="lv">
      <button id="lyrMute"><svg class="i s"><use id="lyrVolI" href="#i-mute"/></svg></button>
      <input type="range" id="lyrVol" min="0" max="100" value="90">
      <svg class="i s"><use href="#i-vol"/></svg>
    </div>
  </div>
</div>

<!-- GAME -->
<div class="page" id="gm">
  <div class="ph">
    <button class="ico" id="gmX"><svg class="i"><use href="#i-back"/></svg></button>
    <div class="ttl" id="gmTitle" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
    <button class="ico" id="gmSet"><svg class="i"><use href="#i-gear"/></svg></button>
    <button class="ico" id="gmPause"><svg class="i"><use href="#i-pause"/></svg></button>
  </div>
  <div class="pb">
    <div id="gwrap">
      <canvas id="gcv"></canvas>
      <div class="gov" id="gStart">
        <h3 id="gmH">Bass Rush</h3>
        <p id="gmP">Tap the notes right when they reach the line.</p>
        <button class="btn pri" id="gmGo"><svg class="i s"><use href="#i-play"/></svg><span>Start</span></button>
      </div>
      <div class="gov" id="gPause" hidden>
        <h3 id="gmPH">Paused</h3>
        <button class="btn pri" id="gmResume"><span>Resume</span></button>
        <button class="btn dgr" id="gmQuit"><span>Close game</span></button>
      </div>
      <div class="gov" id="gEnd" hidden>
        <div id="ggrade">A</div>
        <div id="gstats"></div>
        <p id="grec"></p>
        <button class="btn pri" id="gmAgain"><span>Play again</span></button>
        <button class="btn gh" id="gmClose2"><span>Close</span></button>
      </div>
    </div>
    <div id="ghud">
      <span id="gmSL">Score <b id="gScore">0</b></span>
      <span id="gmCL">Combo <b id="gCombo">0</b></span>
      <span id="gmAL">Acc <b id="gAcc">100%</b></span>
    </div>
  </div>
</div>

<!-- PLAYLIST PAGE -->
<div class="page slide" id="plp">
  <div class="ph">
    <button class="ico" id="plX"><svg class="i"><use href="#i-back"/></svg></button>
    <div class="ttl" id="plTitle" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
    <button class="ico" id="plMenu"><svg class="i"><use href="#i-dots"/></svg></button>
  </div>
  <div class="pb">
    <div style="display:flex;gap:13px;align-items:center;margin-bottom:16px">
      <div id="plCv" style="width:78px;height:78px;border-radius:16px;flex:none;display:grid;place-items:center;font-weight:900;font-size:24px;color:#fff"></div>
      <div style="flex:1;min-width:0">
        <div id="plName" style="font-size:17px;font-weight:900;overflow-wrap:anywhere"></div>
        <div id="plCount" style="font-size:12px;color:var(--mu)"></div>
        <div style="display:flex;gap:6px;margin-top:9px">
          <button class="btn pri sm" id="plPlay"><svg class="i s"><use href="#i-play"/></svg><span>Play</span></button>
          <button class="btn sm" id="plShuf"><svg class="i s"><use href="#i-shuf"/></svg></button>
        </div>
      </div>
    </div>
    <div class="list" id="plList"></div>
  </div>
</div>

<div id="scrim"></div>

<!-- SETTINGS -->
<div class="sheet" id="shSet"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="setTitle">Settings</h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="stabs" id="setTabs">
    <button data-p="look" class="on">Appearance</button>
    <button data-p="player">Player</button>
    <button data-p="lang">Language</button>
    <button data-p="more">Options</button>
  </div>
  <div class="sb">
    <div data-p="look">
      <div class="sec"><h4 id="stTheme">Theme</h4><div class="themes" id="thGrid"></div></div>
      <div class="sec"><h4 id="stTint">Accent</h4>
        <div class="opt" id="opTint"><span id="stTintL">Tint from cover</span><span class="tg"></span></div>
      </div>
    </div>
    <div data-p="player" hidden>
      <div class="sec"><h4 id="stViz">Visual</h4><div class="seg" id="vizSeg"></div></div>
      <div class="sec"><h4 id="stMotion">Motion</h4>
        <div class="opt" id="opAnim"><span id="stAnimL">Animations</span><span class="tg"></span></div>
      </div>
    </div>
    <div data-p="lang" hidden>
      <div class="sec"><h4 id="stLang">Language</h4><div class="opts" id="langList"></div></div>
    </div>
    <div data-p="more" hidden>
      <div class="sec"><h4 id="stAbout">About</h4>
        <div class="opts">
          <button class="opt" id="opCh"><svg class="i s"><use href="#i-link"/></svg><span id="stCh">Channel</span></button>
          <button class="opt" id="opBot"><svg class="i s"><use href="#i-send"/></svg><span id="stBot">Bot</span></button>
        </div>
      </div>
    </div>
  </div>
</div></div>

<!-- SONG SHEET -->
<div class="sheet" id="shSong"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="ssTitle"></h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb">
    <div class="dhead"><div class="dart" id="ssArt"></div>
      <div style="flex:1;min-width:0"><div id="ssName" style="font-size:15px;font-weight:800;overflow-wrap:anywhere"></div>
      <div id="ssArtist" style="font-size:12.5px;color:var(--mu)"></div>
      <div id="ssBadge" style="margin-top:6px"></div></div>
    </div>
    <div class="dgrid" id="ssMeta"></div>
    <div class="opts">
      <button class="opt" id="ssPlay"><svg class="i s"><use href="#i-play"/></svg><span>Play now</span></button>
      <button class="opt" id="ssNext"><svg class="i s"><use href="#i-next"/></svg><span>Play next</span></button>
      <button class="opt" id="ssQueue"><svg class="i s"><use href="#i-queue"/></svg><span>Add to queue</span></button>
      <button class="opt" id="ssPl"><svg class="i s"><use href="#i-list"/></svg><span>Add to playlist</span></button>
      <button class="opt" id="ssCh" hidden><svg class="i s"><use href="#i-link"/></svg><span>Channel post</span></button>
    </div>
  </div>
</div></div>

<!-- QUEUE -->
<div class="sheet" id="shQueue"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="qTitle">Up next</h3>
    <button class="ico" id="qClear"><svg class="i s"><use href="#i-trash"/></svg></button>
    <button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb"><div id="qList"></div></div>
</div></div>

<!-- PICKER -->
<div class="sheet" id="shPick"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="pkTitle">Add to playlist</h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb"><div id="pkList"></div></div>
</div></div>

<!-- INPUT -->
<div class="sheet" id="shInput"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="inTitle"></h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb">
    <input class="fld" id="inFld" maxlength="40">
    <div class="acts"><button class="btn gh" id="inCancel">Cancel</button><button class="btn pri" id="inOk" disabled>Save</button></div>
  </div>
</div></div>

<!-- CONFIRM -->
<div class="sheet" id="shConfirm"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="cfTitle"></h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb">
    <p id="cfText" style="font-size:13px;color:var(--mu)"></p>
    <div class="acts del"><button class="btn gh" id="cfNo">Cancel</button><button class="btn dgr" id="cfYes">Delete</button></div>
  </div>
</div></div>

<!-- PLAYLIST MENU -->
<div class="sheet" id="shPlMenu"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="pmTitle"></h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb"><div class="opts">
    <button class="opt" id="pmPlay"><svg class="i s"><use href="#i-play"/></svg><span>Play all</span></button>
    <button class="opt" id="pmShuf"><svg class="i s"><use href="#i-shuf"/></svg><span>Shuffle</span></button>
    <button class="opt" id="pmRen"><svg class="i s"><use href="#i-edit"/></svg><span>Rename</span></button>
    <button class="opt" id="pmDel" style="color:var(--bd)"><svg class="i s"><use href="#i-trash"/></svg><span>Delete</span></button>
  </div></div>
</div></div>

<!-- LYRICS OPTIONS -->
<div class="sheet" id="shLyr"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="loTitle">Lyrics</h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb">
    <div class="sec"><h4 id="loSize">Text size</h4><div class="seg" id="loSeg">
      <button data-z="s">S</button><button data-z="m" class="on">M</button><button data-z="l">L</button></div></div>
    <div class="sec"><div class="opts">
      <div class="opt" id="loBlur"><span id="loBlurL">Blur other lines</span><span class="tg on"></span></div>
      <div class="opt" id="loAuto"><span id="loAutoL">Auto scroll</span><span class="tg on"></span></div>
    </div></div>
    <div class="sec"><div class="opts">
      <button class="opt" id="loCopy"><svg class="i s"><use href="#i-list"/></svg><span id="loCopyL">Copy lyrics</span></button>
      <button class="opt" id="loReload"><svg class="i s"><use href="#i-rep"/></svg><span id="loReloadL">Search again</span></button>
    </div></div>
  </div>
</div></div>

<!-- GAME SETTINGS -->
<div class="sheet" id="shGame"><div class="pan">
  <div class="gz"><div class="g"></div></div>
  <div class="sh"><h3 id="gsTitle">Game settings</h3><button class="ico shx"><svg class="i s"><use href="#i-x"/></svg></button></div>
  <div class="sb">
    <div class="sec"><h4 id="gsDiffL">Difficulty</h4><div class="seg" id="gsDiff">
      <button data-d="easy">Easy</button><button data-d="normal" class="on">Normal</button><button data-d="hard">Hard</button></div></div>
    <div class="sec"><h4 id="gsTun">Fine tuning</h4>
      <div class="rng"><span id="gsSpeedL">Speed</span><input type="range" id="gsSpeed" min="60" max="160" value="100"><b id="gsSpeedV">1.0×</b></div>
      <div class="rng" style="margin-top:6px"><span id="gsOffL">Offset</span><input type="range" id="gsOff" min="-200" max="200" value="0"><b id="gsOffV">0ms</b></div>
    </div>
    <div class="sec"><div class="opts">
      <div class="opt" id="gsHap"><span id="gsHapL">Haptics</span><span class="tg on"></span></div>
      <div class="opt" id="gsJudge"><span id="gsJudgeL">Show judgements</span><span class="tg on"></span></div>
    </div></div>
    <div class="sec"><h4 id="gsRecL">Best</h4><div id="gsRec" style="font-size:12.5px;color:var(--mu)"></div></div>
  </div>
</div></div>

<div id="toasts"></div>

<script>
'use strict';
var CH='${CHANNEL_USERNAME}',BOT='${BOT_USERNAME}';
var TG=window.Telegram&&Telegram.WebApp?Telegram.WebApp:null;
var $=function(i){return document.getElementById(i)};
var el=function(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
var PAGE=24;

var L={
fa:{lib:'کتابخانه',fav:'علاقه‌مندی',pl:'پلی‌لیست',rec:'اخیر',ph:'نام آهنگ یا خواننده…',title:'عنوان',artist:'خواننده',newest:'جدیدترین',all:'همه',tracks:'آهنگ',one:'۱ آهنگ',n:'{n} آهنگ',show:'{a} از {b}',more:'بیشتر',playAll:'پخش همه',newPl:'پلی‌لیست جدید',empty:'چیزی پیدا نشد',emptyS:'عبارت دیگری را امتحان کن.',clear:'پاک کردن فیلتر',noFav:'علاقه‌مندی خالی',noFavS:'از منوی هر آهنگ به پلی‌لیست «لایک» اضافه کن.',noRec:'تاریخچه خالی',noRecS:'هرچه پخش کنی اینجا می‌آید.',noPl:'پلی‌لیستی نیست',noPlS:'اولین پلی‌لیستت را بساز.',now:'در حال پخش',queue:'صف پخش',qEmpty:'صف خالی است',settings:'تنظیمات',look:'ظاهر',player:'پلیر',lang:'زبان',more2:'گزینه‌ها',theme:'تم',tint:'رنگ از کاور',viz:'ویژوال',anim:'انیمیشن‌ها',about:'درباره',channel:'کانال',bot:'ربات',vinyl:'دیسک',orb:'گوی',wave:'موج',playNow:'پخش',playNext:'پخش بعدی',addQ:'افزودن به صف',addPl:'افزودن به پلی‌لیست',chPost:'پست کانال',album:'آلبوم',genre:'ژانر',year:'سال',dur:'مدت',rename:'تغییر نام',del:'حذف',cancel:'انصراف',save:'ذخیره',shuffle:'شافل',name:'نام پلی‌لیست…',created:'ساخته شد',renamed:'نام تغییر کرد',deleted:'حذف شد',added:'{n} آهنگ به «{p}» اضافه شد',removed:'حذف شد',undo:'بازگردانی',inPl:'در پلی‌لیست',askDel:'حذف شود؟',askDelPl:'«{p}» حذف شود؟',askDelSong:'این آهنگ از «{p}» حذف شود؟',askDelLib:'{n} آهنگ از کتابخانه حذف شود؟',qCleared:'صف خالی شد',recCleared:'تاریخچه پاک شد',sent:'به چت شما ارسال شد',sendFail:'ارسال ناموفق',inBot:'فقط داخل ربات',sel:'{n} انتخاب شد',lyrics:'متن آهنگ',noLyr:'متن پیدا نشد',noLyrS:'برای این آهنگ متنی یافت نشد.',retry:'تلاش دوباره',loading:'در حال بارگذاری…',sync:'همگام‌سازی',size:'اندازهٔ متن',blur:'محو کردن بقیه',auto:'اسکرول خودکار',copy:'کپی متن',copied:'کپی شد',again:'جستجوی دوباره',plain:'بدون زمان‌بندی',game:'بازی بیس',gameP:'روی نت‌ها دقیقاً وقتی به خط رسیدند بزن.',start:'شروع',paused:'توقف',resume:'ادامه',quit:'بستن بازی',score:'امتیاز',combo:'کمبو',acc:'دقت',again2:'دوباره',close:'بستن',diff:'سختی',easy:'آسان',normal:'معمولی',hard:'سخت',tune:'تنظیم دقیق',speed:'سرعت',offset:'آفست',hap:'لرزش',judge:'نمایش قضاوت',best:'رکورد',noRec2:'رکوردی ثبت نشده',newRec:'رکورد جدید!',perfect:'عالی',good:'خوب',miss:'خطا',err:'خطا در بارگذاری',errS:'ارتباط با سرور برقرار نشد.',buffer:'در حال بافر…',noAudio:'فایل صوتی در دسترس نیست',adminOnly:'حذف از کتابخانه فقط برای ادمین',liked:'به علاقه‌مندی اضافه شد',unliked:'از علاقه‌مندی حذف شد',like:'علاقه‌مندی'},
en:{lib:'Library',fav:'Liked',pl:'Playlists',rec:'Recent',ph:'Song or artist…',title:'Title',artist:'Artist',newest:'Newest',all:'All',tracks:'tracks',one:'1 track',n:'{n} tracks',show:'{a} of {b}',more:'Load more',playAll:'Play all',newPl:'New playlist',empty:'Nothing found',emptyS:'Try a different phrase.',clear:'Clear filters',noFav:'No liked songs',noFavS:'Like songs from their menu.',noRec:'History is empty',noRecS:'Everything you play shows up here.',noPl:'No playlists',noPlS:'Create your first playlist.',now:'Now playing',queue:'Up next',qEmpty:'Queue is empty',settings:'Settings',look:'Appearance',player:'Player',lang:'Language',more2:'Options',theme:'Theme',tint:'Tint from cover',viz:'Visual',anim:'Animations',about:'About',channel:'Channel',bot:'Bot',vinyl:'Vinyl',orb:'Orb',wave:'Wave',playNow:'Play now',playNext:'Play next',addQ:'Add to queue',addPl:'Add to playlist',chPost:'Channel post',album:'Album',genre:'Genre',year:'Year',dur:'Duration',rename:'Rename',del:'Delete',cancel:'Cancel',save:'Save',shuffle:'Shuffle',name:'Playlist name…',created:'Playlist created',renamed:'Playlist renamed',deleted:'Deleted',added:'{n} added to “{p}”',removed:'Removed',undo:'Undo',inPl:'In playlist',askDel:'Delete?',askDelPl:'Delete “{p}”?',askDelSong:'Remove this song from “{p}”?',askDelLib:'Delete {n} songs from library?',qCleared:'Queue cleared',recCleared:'History cleared',sent:'Sent to your chat',sendFail:'Could not send',inBot:'Only inside the bot',sel:'{n} selected',lyrics:'Lyrics',noLyr:'Lyrics not found',noLyrS:'No lyrics available for this song.',retry:'Try again',loading:'Loading…',sync:'Resume sync',size:'Text size',blur:'Blur other lines',auto:'Auto scroll',copy:'Copy lyrics',copied:'Copied',again:'Search again',plain:'Not time-synced',game:'Bass Rush',gameP:'Tap the notes right when they reach the line.',start:'Start',paused:'Paused',resume:'Resume',quit:'Close game',score:'Score',combo:'Combo',acc:'Acc',again2:'Play again',close:'Close',diff:'Difficulty',easy:'Easy',normal:'Normal',hard:'Hard',tune:'Fine tuning',speed:'Speed',offset:'Offset',hap:'Haptics',judge:'Show judgements',best:'Best',noRec2:'No record yet',newRec:'New record!',perfect:'Perfect',good:'Good',miss:'Miss',err:'Loading failed',errS:'Could not reach the server.',buffer:'Buffering…',noAudio:'Audio unavailable',adminOnly:'Library delete is admin-only',liked:'Added to liked',unliked:'Removed from liked',like:'Liked'},
ru:{lib:'Библиотека',fav:'Избранное',pl:'Плейлисты',rec:'Недавние',ph:'Трек или исполнитель…',title:'Название',artist:'Исполнитель',newest:'Новые',all:'Все',tracks:'треков',one:'1 трек',n:'{n} треков',show:'{a} из {b}',more:'Ещё',playAll:'Играть всё',newPl:'Новый плейлист',empty:'Ничего не найдено',emptyS:'Попробуйте другой запрос.',clear:'Сбросить',noFav:'Нет избранного',noFavS:'Добавляйте треки из меню.',noRec:'История пуста',noRecS:'Здесь появится всё, что вы слушали.',noPl:'Нет плейлистов',noPlS:'Создайте первый плейлист.',now:'Сейчас играет',queue:'Далее',qEmpty:'Очередь пуста',settings:'Настройки',look:'Вид',player:'Плеер',lang:'Язык',more2:'Опции',theme:'Тема',tint:'Цвет из обложки',viz:'Визуал',anim:'Анимации',about:'О приложении',channel:'Канал',bot:'Бот',vinyl:'Винил',orb:'Сфера',wave:'Волна',playNow:'Играть',playNext:'Следующим',addQ:'В очередь',addPl:'В плейлист',chPost:'Пост канала',album:'Альбом',genre:'Жанр',year:'Год',dur:'Длительность',rename:'Переименовать',del:'Удалить',cancel:'Отмена',save:'Сохранить',shuffle:'Шафл',name:'Название…',created:'Плейлист создан',renamed:'Переименован',deleted:'Удалено',added:'{n} в «{p}»',removed:'Удалено',undo:'Вернуть',inPl:'В плейлисте',askDel:'Удалить?',askDelPl:'Удалить «{p}»?',askDelSong:'Убрать трек из «{p}»?',askDelLib:'Удалить {n} треков?',qCleared:'Очередь очищена',recCleared:'История очищена',sent:'Отправлено в чат',sendFail:'Не удалось отправить',inBot:'Только внутри бота',sel:'Выбрано: {n}',lyrics:'Текст',noLyr:'Текст не найден',noLyrS:'Для этого трека текста нет.',retry:'Повторить',loading:'Загрузка…',sync:'Синхронизировать',size:'Размер текста',blur:'Размывать строки',auto:'Автопрокрутка',copy:'Копировать',copied:'Скопировано',again:'Искать снова',plain:'Без синхронизации',game:'Bass Rush',gameP:'Нажимайте ноты у линии.',start:'Старт',paused:'Пауза',resume:'Продолжить',quit:'Закрыть',score:'Счёт',combo:'Комбо',acc:'Точность',again2:'Ещё раз',close:'Закрыть',diff:'Сложность',easy:'Легко',normal:'Обычно',hard:'Сложно',tune:'Настройка',speed:'Скорость',offset:'Смещение',hap:'Вибрация',judge:'Показывать оценки',best:'Рекорд',noRec2:'Рекорда нет',newRec:'Новый рекорд!',perfect:'Идеально',good:'Хорошо',miss:'Мимо',err:'Ошибка загрузки',errS:'Сервер недоступен.',buffer:'Буферизация…',noAudio:'Аудио недоступно',adminOnly:'Удаление только для админа',liked:'В избранное',unliked:'Убрано из избранного',like:'Избранное'},
ar:{lib:'المكتبة',fav:'المفضلة',pl:'القوائم',rec:'الأخيرة',ph:'أغنية أو فنان…',title:'العنوان',artist:'الفنان',newest:'الأحدث',all:'الكل',tracks:'أغنية',one:'أغنية واحدة',n:'{n} أغنية',show:'{a} من {b}',more:'المزيد',playAll:'تشغيل الكل',newPl:'قائمة جديدة',empty:'لا نتائج',emptyS:'جرّب عبارة أخرى.',clear:'مسح الفلاتر',noFav:'لا مفضلات',noFavS:'أضف الأغاني من قائمتها.',noRec:'السجل فارغ',noRecS:'كل ما تشغّله يظهر هنا.',noPl:'لا قوائم',noPlS:'أنشئ قائمتك الأولى.',now:'قيد التشغيل',queue:'التالي',qEmpty:'القائمة فارغة',settings:'الإعدادات',look:'المظهر',player:'المشغّل',lang:'اللغة',more2:'خيارات',theme:'السمة',tint:'لون من الغلاف',viz:'الشكل',anim:'الحركات',about:'حول',channel:'القناة',bot:'البوت',vinyl:'قرص',orb:'كرة',wave:'موجة',playNow:'تشغيل',playNext:'تالياً',addQ:'إلى الانتظار',addPl:'إلى قائمة',chPost:'منشور القناة',album:'الألبوم',genre:'النوع',year:'السنة',dur:'المدة',rename:'إعادة تسمية',del:'حذف',cancel:'إلغاء',save:'حفظ',shuffle:'عشوائي',name:'اسم القائمة…',created:'أُنشئت',renamed:'تمت التسمية',deleted:'حُذف',added:'{n} إلى «{p}»',removed:'أُزيل',undo:'تراجع',inPl:'في القائمة',askDel:'حذف؟',askDelPl:'حذف «{p}»؟',askDelSong:'إزالة الأغنية من «{p}»؟',askDelLib:'حذف {n} أغنية؟',qCleared:'أُفرغت القائمة',recCleared:'مُسح السجل',sent:'أُرسلت إلى محادثتك',sendFail:'تعذّر الإرسال',inBot:'داخل البوت فقط',sel:'تم تحديد {n}',lyrics:'الكلمات',noLyr:'لم توجد الكلمات',noLyrS:'لا كلمات لهذه الأغنية.',retry:'إعادة المحاولة',loading:'جارٍ التحميل…',sync:'مزامنة',size:'حجم النص',blur:'تمويه السطور',auto:'تمرير تلقائي',copy:'نسخ الكلمات',copied:'نُسخ',again:'بحث مجدد',plain:'بدون تزامن',game:'Bass Rush',gameP:'المس النوتات عند الخط.',start:'ابدأ',paused:'إيقاف',resume:'متابعة',quit:'إغلاق',score:'النقاط',combo:'كومبو',acc:'الدقة',again2:'مرة أخرى',close:'إغلاق',diff:'الصعوبة',easy:'سهل',normal:'عادي',hard:'صعب',tune:'ضبط دقيق',speed:'السرعة',offset:'الإزاحة',hap:'الاهتزاز',judge:'إظهار التقييم',best:'الأفضل',noRec2:'لا رقم قياسي',newRec:'رقم جديد!',perfect:'ممتاز',good:'جيد',miss:'خطأ',err:'فشل التحميل',errS:'تعذّر الوصول للخادم.',buffer:'تخزين…',noAudio:'الصوت غير متاح',adminOnly:'الحذف للمدير فقط',liked:'إلى المفضلة',unliked:'أُزيلت من المفضلة',like:'المفضلة'}
};
var TH=[['violet','Violet','#a97bff','#d9bcff'],['rose','Rose','#ff6f9c','#ffc2d6'],['ocean','Ocean','#48c6f5','#b3e6ff'],['mono','Mono','#b9a8ff','#e4dcff']];
var FLAGS={fa:'<svg viewBox="0 0 36 27"><rect width="36" height="9" fill="#239f40"/><rect y="9" width="36" height="9" fill="#fff"/><rect y="18" width="36" height="9" fill="#da0000"/></svg>',en:'<svg viewBox="0 0 36 27"><rect width="36" height="27" fill="#012169"/><path d="M0 0l36 27M36 0L0 27" stroke="#fff" stroke-width="6"/><path d="M0 0l36 27M36 0L0 27" stroke="#C8102E" stroke-width="2.4"/><path d="M18 0v27M0 13.5h36" stroke="#fff" stroke-width="9"/><path d="M18 0v27M0 13.5h36" stroke="#C8102E" stroke-width="5"/></svg>',ru:'<svg viewBox="0 0 36 27"><rect width="36" height="9" fill="#fff"/><rect y="9" width="36" height="9" fill="#0039a6"/><rect y="18" width="36" height="9" fill="#d52b1e"/></svg>',ar:'<svg viewBox="0 0 36 27"><rect width="36" height="27" fill="#006c35"/><rect x="7" y="10" width="22" height="2.6" rx="1.3" fill="#fff"/><rect x="11" y="16" width="14" height="1.8" rx="1" fill="#fff"/></svg>'};
var LANGN={fa:'فارسی',en:'English',ru:'Русский',ar:'العربية'};
var BC={'Phonk / Funk':'#d9bcff','Hip-Hop / Pop / Rock':'#ffc44d','Electronic':'#4dd8f0','Jazz / Classical':'#b9a8ff','Metal':'#ff5f6d','Country':'#ff9f43','R&B / Soul':'#3ad9a0','Other':'#a294bd'};

var S={lang:'en',theme:'violet',viz:'vinyl',tint:true,anim:true,
 view:'library',genre:'All',q:'',sort:'title',page:0,pages:1,total:0,songs:[],loading:false,err:false,
 genres:[],favs:{},rec:[],pls:[],queue:[],qi:-1,ctx:[],ci:-1,
 playing:false,dur:0,cur:0,shuf:false,rep:0,vol:.9,mute:false,
 sel:{},selMode:false,curPl:null,sheetSong:null,
 lyr:{synced:[],plain:'',idx:-1,size:'m',blur:true,auto:true,hold:0},
 g:{diff:'normal',speed:1,off:0,hap:true,judge:true},
 lp:{}};
var audio=new Audio();audio.preload='metadata';
var AC=null,AN=null,FREQ=null,srcNode=null,bassSm=0;
var cache={},dcache={},lcache={},chartCache={};
var stack=[],sheets=[],lockY=0,locks=0,raf=null,dirty={},queued=false;
var gRaf=null,gState=null,gChart=null;

function t(k){var d=L[S.lang]||L.en;return d[k]!=null?d[k]:(L.en[k]!=null?L.en[k]:k)}
function tn(k,n){return t(k).replace('{n}',fm(n))}
function fm(n){try{return Number(n||0).toLocaleString(S.lang==='fa'?'fa-IR':S.lang)}catch(e){return String(n)}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ic(n,c){return '<svg class="i '+(c||'')+'"><use href="#i-'+n+'"/></svg>'}
function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function tt(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
function hap(k){try{if(!TG||!TG.HapticFeedback)return;if(k==='ok'||k==='bad')TG.HapticFeedback.notificationOccurred(k==='ok'?'success':'error');else TG.HapticFeedback.impactOccurred(k||'light')}catch(e){}}
function bc(b){return BC[b]||BC.Other}
function bucket(g){g=String(g||'').toLowerCase();
 if(/phonk|funk/.test(g))return'Phonk / Funk';
 if(/jazz|classic|orchestra/.test(g))return'Jazz / Classical';
 if(/hip|rap|trap|drill|pop|rock|punk|indie|alternative/.test(g))return'Hip-Hop / Pop / Rock';
 if(/electro|edm|house|techno|trance|dubstep|dnb|synth|dance/.test(g))return'Electronic';
 if(/metal/.test(g))return'Metal';if(/country/.test(g))return'Country';
 if(/r ?& ?b|rnb|soul/.test(g))return'R&B / Soul';return'Other'}
function colors(s){var h=hash(String(s.id)+'|'+s.title),b=bc(s.bucket||bucket(s.genre));
 var p=[[b,'#7c4dff'],[b,'#4dd8f0'],['#5b21b6',b],[b,'#ff5f92']][h%4];
 return{css:'linear-gradient('+(105+h%130)+'deg,'+p[0]+','+p[1]+')',a:p[0],b:p[1]}}
function ini(s){var w=String(s.title||'?').trim().split(/\s+/);return((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase()}
function ago(ts){var d=Date.now()-ts;if(d<6e4)return S.lang==='fa'?'الان':'now';
 var m=Math.floor(d/6e4);if(m<60)return m+(S.lang==='fa'?' دقیقه':'m');
 var h=Math.floor(m/60);if(h<24)return h+(S.lang==='fa'?' ساعت':'h');return Math.floor(h/24)+(S.lang==='fa'?' روز':'d')}
function cur(){return S.queue[S.qi]||null}
function liked(id){return!!S.favs[id]}
function inPls(id){return S.pls.filter(function(p){return p.tracks.some(function(x){return String(x.id)===String(id)})})}
function uid(){return'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function plCv(p){var h=hash(p.id+p.name),c=['#7c4dff','#d9bcff','#4dd8f0','#ff5f92','#5b21b6'];return'linear-gradient('+(110+h%120)+'deg,'+c[h%5]+','+c[(h+2)%5]+')'}
function plIni(n){var w=String(n||'G').trim().split(/\s+/);return((w[0]||'G')[0]+(w[1]?w[1][0]:'')).toUpperCase()}

function load(){try{var p=JSON.parse(localStorage.getItem('grove7')||'null');if(!p)return;
 ['lang','theme','viz','favs','rec','pls','g'].forEach(function(k){if(p[k]!=null)S[k]=p[k]});
 S.tint=p.tint!==false;S.anim=p.anim!==false;S.shuf=!!p.shuf;S.rep=p.rep||0;
 S.vol=typeof p.vol==='number'?p.vol:.9;S.mute=!!p.mute;
 if(p.lyr)Object.assign(S.lyr,p.lyr);
 if(Array.isArray(p.queue)){S.queue=p.queue.slice(0,300);S.qi=Math.min(p.qi==null?-1:p.qi,S.queue.length-1)}
}catch(e){}}
var svT=null;
function save(){clearTimeout(svT);svT=setTimeout(saveNow,300)}
function saveNow(){try{localStorage.setItem('grove7',JSON.stringify({lang:S.lang,theme:S.theme,viz:S.viz,tint:S.tint,anim:S.anim,
 favs:S.favs,rec:S.rec.slice(0,80),pls:S.pls,queue:S.queue.slice(0,300),qi:S.qi,shuf:S.shuf,rep:S.rep,vol:S.vol,mute:S.mute,
 lyr:{size:S.lyr.size,blur:S.lyr.blur,auto:S.lyr.auto},g:S.g}))}catch(e){}}

function lock(){if(locks++)return;lockY=window.scrollY||document.documentElement.scrollTop||0;document.body.style.position='fixed';document.body.style.top=-lockY+'px';document.body.style.width='100%'}
function unlock(){if(--locks>0)return;locks=0;document.body.style.position='';document.body.style.top='';document.body.style.width='';window.scrollTo(0,lockY)}

function openSheet(id){var s=$(id);if(s.classList.contains('on'))return;s.classList.add('on');sheets.push(id);
 $('scrim').classList.add('on');lock();backBtn();
 var pan=s.querySelector('.pan');pan.style.transform='';pan.style.transition=''}
function closeSheet(id){var s=$(id);if(!s||!s.classList.contains('on'))return;
 s.classList.remove('on');sheets=sheets.filter(function(x){return x!==id});
 var pan=s.querySelector('.pan');pan.style.transform='';pan.style.transition='';
 syncScrim()}
function syncScrim(){var any=sheets.length>0;$('scrim').classList.toggle('on',any);if(!any&&locks>0){while(locks>0)unlock()}backBtn()}
function topSheet(){return sheets[sheets.length-1]}
function openPage(id){var p=$(id);if(p.classList.contains('on'))return;p.classList.add('on');stack.push(id);lock();backBtn()}
function closePage(id){var p=$(id);if(!p.classList.contains('on'))return;p.classList.remove('on');
 stack=stack.filter(function(x){return x!==id});p.style.transform='';p.style.transition='';
 if(id==='gm')stopGame();if(!sheets.length&&locks>0){while(locks>0)unlock()}backBtn()}
function backBtn(){if(!TG||!TG.BackButton)return;
 var need=sheets.length>0||stack.length>0||S.selMode;
 try{need?TG.BackButton.show():TG.BackButton.hide()}catch(e){}}
function goBack(){
 if(sheets.length){closeSheet(topSheet());return true}
 if(stack.length){closePage(stack[stack.length-1]);return true}
 if(S.view==='playlists'&&S.curPl){closePl();return true}
 if(S.selMode){exitSel();return true}
 return false}

function sheetDrag(id){var s=$(id),pan=s.querySelector('.pan'),gz=s.querySelector('.gz');
 var sy=0,dy=0,on=false,t0=0;
 gz.addEventListener('pointerdown',function(e){on=true;sy=e.clientY;dy=0;t0=performance.now();
  pan.style.transition='none';try{gz.setPointerCapture(e.pointerId)}catch(x){}});
 gz.addEventListener('pointermove',function(e){if(!on)return;dy=Math.max(0,e.clientY-sy);pan.style.transform='translateY('+dy+'px)'});
 function end(){if(!on)return;on=false;pan.style.transition='';pan.style.transform='';
  var v=dy/Math.max(1,performance.now()-t0);
  if(dy>pan.offsetHeight*.28||v>.55){hap();closeSheet(id)}dy=0}
 gz.addEventListener('pointerup',end);gz.addEventListener('pointercancel',end)}

function toast(msg,kind,undo){
 var box=$('toasts');while(box.children.length>=3)box.removeChild(box.firstChild);
 var e=el('div','toast '+(kind||''));
 e.innerHTML=ic(kind==='ok'?'check':kind==='bad'?'alert':'note','s')+'<span>'+esc(msg)+'</span>'+(undo?'<button class="un">'+esc(t('undo'))+'</button>':'');
 var timer=setTimeout(kill,undo?3200:1900);
 function kill(){clearTimeout(timer);e.style.transition='transform .2s,opacity .2s';e.style.opacity='0';e.style.transform='translateY(8px)';setTimeout(function(){e.remove()},210)}
 var sx=0,dx=0,dn=false;
 e.addEventListener('pointerdown',function(ev){if(ev.target.closest('.un'))return;dn=true;sx=ev.clientX;dx=0;clearTimeout(timer);
  e.style.transition='none';try{e.setPointerCapture(ev.pointerId)}catch(x){}});
 e.addEventListener('pointermove',function(ev){if(!dn)return;dx=ev.clientX-sx;
  e.style.transform='translateX('+dx+'px)';e.style.opacity=String(Math.max(.15,1-Math.abs(dx)/170))});
 function up(){if(!dn)return;dn=false;
  if(Math.abs(dx)>62){var dir=dx>0?1:-1;e.style.transition='transform .22s ease-out,opacity .22s';
   e.style.transform='translateX('+(dir*(e.offsetWidth+40))+'px)';e.style.opacity='0';clearTimeout(timer);setTimeout(function(){e.remove()},230)}
  else{e.style.transition='transform .2s,opacity .2s';e.style.transform='';e.style.opacity='';timer=setTimeout(kill,1600)}dx=0}
 e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);
 if(undo)e.querySelector('.un').onclick=function(){undo();kill()};
 box.appendChild(e)}

function api(p){var c=new AbortController(),to=setTimeout(function(){c.abort()},8000);
 return fetch(p,{signal:c.signal,headers:{Accept:'application/json'}}).then(function(r){clearTimeout(to);
  if(!r.ok)throw new Error('http');return r.json()})}
function detail(id){if(dcache[id])return Promise.resolve(dcache[id]);
 if(!Number.isInteger(Number(id))||Number(id)<=0)return Promise.resolve(null);
 return api('/api/app/song?id='+encodeURIComponent(id)).then(function(d){dcache[id]=d.song;return d.song}).catch(function(){return null})}
function syncLang(set){if(!TG||!TG.initData)return Promise.resolve();
 return fetch('/api/app/lang',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({initData:TG.initData,set:set||undefined})}).then(function(r){return r.json()})
  .then(function(d){if(d&&L[d.lang]&&d.lang!==S.lang){S.lang=d.lang;save();applyLang()}}).catch(function(){})}

function loadGenres(){return api('/api/app/genres').then(function(d){
 S.genres=[{name:'All',count:d.total}].concat(d.genres||[]);S.total=d.total||0;
}).catch(function(){S.genres=[{name:'All',count:0}]}).then(function(){paintChips()})}
function loadSongs(reset){
 if(S.loading)return Promise.resolve();
 if(reset){S.page=0;S.err=false}
 var key=S.genre+'|'+S.q+'|'+S.sort+'|'+S.page;
 if(reset&&cache[key]){var c=cache[key];S.songs=c.s;S.total=c.t;S.pages=c.p;paint();return Promise.resolve()}
 S.loading=true;if(reset)S.songs=[];paintList();paintMore();
 return api('/api/app/songs?genre='+encodeURIComponent(S.genre)+'&q='+encodeURIComponent(S.q)+'&sort='+S.sort+'&page='+S.page+'&limit='+PAGE)
 .then(function(d){S.total=d.total||0;S.pages=d.total_pages||1;S.page=d.page||0;
  S.songs=reset?(d.songs||[]):S.songs.concat(d.songs||[]);
  cache[key]={s:S.songs.slice(),t:S.total,p:S.pages};
  S.loading=false;paint()})
 .catch(function(){S.loading=false;if(reset&&!S.songs.length){S.err=true;paintList();paintMore()}else toast(t('err'),'bad')})}
function more(){if(S.loading||S.page>=S.pages-1)return;S.page++;loadSongs(false)}
function visible(){
 var a;
 if(S.view==='library')a=S.songs;
 else if(S.view==='favorites')a=Object.keys(S.favs).map(function(k){return S.favs[k]});
 else if(S.view==='recent')a=S.rec.slice();
 else if(S.view==='playlists'&&S.curPl)a=S.curPl.tracks.slice();
 else a=[];
 if(S.view!=='library'){
  var q=S.q.toLowerCase();
  if(q)a=a.filter(function(s){return (s.title||'').toLowerCase().indexOf(q)>=0||(s.artist||'').toLowerCase().indexOf(q)>=0});
  if(S.view!=='playlists')a=a.slice().sort(function(x,y){
   if(S.sort==='artist')return String(x.artist).toLowerCase()<String(y.artist).toLowerCase()?-1:1;
   if(S.sort==='title')return String(x.title).toLowerCase()<String(y.title).toLowerCase()?-1:1;
   return(y.at||0)-(x.at||0)});
 }
 return a}

function paint(f){Object.assign(dirty,f||{all:1});if(queued)return;queued=true;
 requestAnimationFrame(function(){queued=false;var d=dirty;dirty={};
  if(d.all){paintTabs();paintChips();paintList();paintMore();paintSel();paintBar();if($('np').classList.contains('on'))paintNP();if($('shQueue').classList.contains('on'))paintQueue()}
  else{if(d.tabs)paintTabs();if(d.chips)paintChips();if(d.list){paintList();paintMore()}
   if(d.sel)paintSel();if(d.bar)paintBar();if(d.np&&$('np').classList.contains('on'))paintNP();
   if(d.queue&&$('shQueue').classList.contains('on'))paintQueue()}})}
function paintTabs(){
 $('cLib').textContent=fm(S.total);$('cFav').textContent=fm(Object.keys(S.favs).length);
 $('cPl').textContent=fm(S.pls.length);$('cRec').textContent=fm(S.rec.length);
 $('tabs').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.view)});
 $('chips').hidden=S.view!=='library';$('sortDD').hidden=S.view==='playlists'&&!S.curPl}
function paintChips(){
 $('chips').innerHTML=S.genres.map(function(g){
  var on=S.genre===g.name,c=g.name==='All'?'var(--ac)':bc(g.name);
  return '<button class="chip'+(on?' on':'')+'" data-g="'+esc(g.name)+'"'+(on?' style="color:'+c+'"':'')+
   '><i style="background:'+c+'"></i>'+esc(g.name==='All'?t('all'):g.name)+'<b>'+fm(g.count)+'</b></button>'}).join('')}
function artHTML(s,extra){
 var c=colors(s),lp=inPls(s.id).length;
 var badge=liked(s.id)?'<span class="bdg" style="color:var(--pk)">'+ic('heart')+'</span>':(lp?'<span class="bdg" style="color:var(--ac3)">'+ic('list')+'</span>':'');
 return '<div class="art" style="background:'+c.css+'"><span>'+esc(ini(s))+'</span>'+
  '<img loading="lazy" decoding="async" alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onload="this.classList.add(\'ok\')" onerror="this.remove()">'+
  badge+'<div class="eq"><i></i><i></i><i></i></div></div>'}
function rowHTML(s,i,del){
 var c=cur(),p=c&&String(c.id)===String(s.id);
 var sub=esc(s.artist||'');
 if(S.view==='recent'&&s.at)sub+=' · '+esc(ago(s.at));
 return '<div class="row'+(p?' play'+(S.playing?'':' pause'):'')+(S.sel[s.id]?' sel':'')+'" data-id="'+esc(s.id)+'" data-i="'+i+'">'+
  '<span class="tick">'+ic('check')+'</span>'+artHTML(s)+
  '<div class="meta"><div class="t">'+esc(s.title)+'</div><div class="a">'+sub+'</div></div>'+
  (del?'<button class="ico dgr" data-a="rm">'+ic('x','s')+'</button>':'')+
  '<button class="ico" data-a="menu">'+ic('dots','s')+'</button></div>'}
function paintList(){
 paintHead();
 var box=$('list');box.className='list';
 if(S.view==='library'&&S.loading&&!S.songs.length){
  box.innerHTML=Array.from({length:6},function(){return'<div class="sk"><i class="x"></i><i class="y"></i><i class="z"></i></div>'}).join('');return}
 if(S.view==='library'&&S.err){
  box.innerHTML='<div class="empty"><div class="ic">'+ic('alert')+'</div><h3>'+esc(t('err'))+'</h3><p>'+esc(t('errS'))+'</p><button class="btn" id="retry">'+esc(t('retry'))+'</button></div>';return}
 if(S.view==='playlists'&&!S.curPl){
  box.className='cards';
  var ps=S.pls.filter(function(p){return!S.q||p.name.toLowerCase().indexOf(S.q.toLowerCase())>=0});
  box.innerHTML=ps.map(function(p){
   return '<div class="card" data-pl="'+p.id+'"><button class="kb" data-a="plmenu">'+ic('dots','s')+'</button>'+
    '<div class="cv" style="background:'+plCv(p)+'">'+esc(plIni(p.name))+'</div>'+
    '<div class="nm">'+esc(p.name)+'</div><div class="ct">'+(p.tracks.length===1?t('one'):tn('n',p.tracks.length))+'</div></div>'}).join('')+
   '<button class="card new" data-a="newpl">'+ic('plus')+'<span style="font-size:12px;font-weight:700">'+esc(t('newPl'))+'</span></button>';
  return}
 var a=visible();
 if(!a.length){
  var k=S.view==='favorites'?'noFav':S.view==='recent'?'noRec':(S.view==='playlists'?'empty':'empty');
  var icon=S.view==='favorites'?'heart':S.view==='recent'?'clock':S.view==='playlists'?'list':'search';
  var act=(S.view==='library'&&(S.q||S.genre!=='All'))?'<button class="btn" id="clearF">'+esc(t('clear'))+'</button>':'';
  box.innerHTML='<div class="empty"><div class="ic">'+ic(icon)+'</div><h3>'+esc(t(k))+'</h3><p>'+esc(t(k+'S'))+'</p>'+act+'</div>';return}
 box.innerHTML=a.map(function(s,i){return rowHTML(s,i,S.view==='playlists'&&!!S.curPl)}).join('')}
function paintHead(){
 var cards=S.view==='playlists'&&!S.curPl,a=visible(),can=a.length>0&&!cards&&!S.selMode;
 $('lTitle').textContent=cards?t('pl'):t(S.view==='library'?'lib':S.view==='favorites'?'fav':S.view==='recent'?'rec':'pl');
 $('lCount').textContent=cards?'':(S.view==='library'?t('show').replace('{a}',fm(a.length)).replace('{b}',fm(S.total)):(a.length===1?t('one'):tn('n',a.length)));
 $('bPlayAll').hidden=!can;$('bShufAll').hidden=!can;
 $('bClearRec').hidden=!(S.view==='recent'&&!S.selMode&&S.rec.length);
 $('bNewPl').hidden=!cards}
function paintMore(){
 $('more').hidden=!(S.view==='library'&&!S.err&&S.songs.length>0&&S.page<S.pages-1);
 $('bMore').querySelector('span').textContent=S.loading?t('loading'):t('more')}
function paintSel(){
 var n=Object.keys(S.sel).length;
 $('selbar').hidden=!S.selMode;document.body.classList.toggle('selmode',S.selMode);
 $('selN').textContent=tn('sel',n);
 ['selQ','selF','selP','selD'].forEach(function(i){$(i).disabled=!n});
 paintHead()}
function paintBar(){
 var s=cur(),has=!!s;
 $('bar').hidden=!has;document.documentElement.style.setProperty('--bar',has?'64px':'0px');
 document.body.classList.toggle('playing',has&&S.playing);
 if(!has)return;
 var c=colors(s);
 $('bart').style.background=c.css;
 $('bart').innerHTML='<span>'+esc(ini(s))+'</span><img alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.remove()">';
 $('bmeta').querySelector('.t').textContent=s.title;
 $('bmeta').querySelector('.a').textContent=s.artist||'';
 $('bplayI').setAttribute('href',S.playing?'#i-pause':'#i-play');
 $('npPlayI').setAttribute('href',S.playing?'#i-pause':'#i-play');
 $('lyrPlayI').setAttribute('href',S.playing?'#i-pause':'#i-play');
 $('bqn').textContent=fm(Math.max(0,S.queue.length-S.qi-1));
 paintSeek();tint(s)}
function paintSeek(){
 var p=S.dur>0?Math.min(1,S.cur/S.dur):0;
 $('bseek').firstElementChild.style.width=(p*100)+'%';
 ['npSeek','lyrSeek'].forEach(function(id){var e=$(id);e.querySelector('i').style.width=(p*100)+'%';e.querySelector('b').style.left=(p*100)+'%'});
 $('npCur').textContent=tt(S.cur);$('npDur').textContent=tt(S.dur);
 $('lyrCur').textContent=tt(S.cur);$('lyrRem').textContent='-'+tt(Math.max(0,S.dur-S.cur))}
function tint(s){
 if(!S.tint){document.documentElement.style.removeProperty('--ac');document.documentElement.style.removeProperty('--ac3');return}
 var c=colors(s);document.documentElement.style.setProperty('--ac',c.a);document.documentElement.style.setProperty('--ac3',c.b)}

function vizHTML(s){
 var c=colors(s);
 if(S.viz==='orb')return '<div id="orb" style="background:radial-gradient(circle at 34% 28%,'+c.b+','+c.a+')"></div>';
 if(S.viz==='wave')return '<div id="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="'+c.a+'33" stroke-width="2.5"/><circle id="rprog" cx="50" cy="50" r="46" fill="none" stroke="'+c.b+'" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289"/></svg></div><div id="bars">'+Array.from({length:16},function(){return'<i></i>'}).join('')+'</div>';
 var g='vg'+hash(String(s.id));
 return '<svg class="vinyl" viewBox="0 0 200 200"><defs><radialGradient id="'+g+'" cx="34%" cy="28%"><stop offset="0" stop-color="'+c.b+'"/><stop offset="1" stop-color="'+c.a+'"/></radialGradient></defs>'+
  '<circle cx="100" cy="100" r="98" fill="#0d0a16" stroke="'+c.a+'44" stroke-width="1.5"/>'+
  [88,79,70,61,52].map(function(r){return'<circle cx="100" cy="100" r="'+r+'" fill="none" stroke="rgba(255,255,255,.055)" stroke-width="1.1"/>'}).join('')+
  '<circle cx="100" cy="100" r="39" fill="url(#'+g+')"/>'+
  '<text x="100" y="96" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-weight="900" font-size="19" fill="#fff">'+esc(ini(s))+'</text>'+
  '<text x="100" y="114" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-weight="700" font-size="7" fill="rgba(255,255,255,.7)">GROVE</text>'+
  '<circle cx="100" cy="100" r="4.5" fill="#0a0812"/></svg>'+
  '<svg class="arm" viewBox="0 0 100 100"><circle cx="86" cy="12" r="7" fill="#241a38" stroke="'+c.b+'" stroke-width="2"/><path d="M86 12L42 76" stroke="'+c.b+'" stroke-width="3.5" stroke-linecap="round"/><rect x="34" y="70" width="15" height="11" rx="3" fill="'+c.b+'"/></svg>'}
function paintNP(){
 var s=cur();if(!s)return;
 var c=colors(s);
 $('glow').style.background='radial-gradient(circle,'+c.a+','+c.b+' 68%,transparent)';
 var v=$('viz');
 if(v.dataset.k!==S.viz+'|'+s.id){v.dataset.k=S.viz+'|'+s.id;v.innerHTML=vizHTML(s)}
 $('npt').textContent=s.title;$('npa').textContent=s.artist||'';
 $('npFav').classList.toggle('on',liked(s.id));
 $('npShuf').classList.toggle('on',S.shuf);
 $('npRep').classList.toggle('on',S.rep>0);
 $('npRep').style.position='relative';
 paintSeek()}

function initAC(){
 if(AC)return true;
 try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
  AC=new C();srcNode=AC.createMediaElementSource(audio);AN=AC.createAnalyser();AN.fftSize=1024;AN.smoothingTimeConstant=.75;
  FREQ=new Uint8Array(AN.frequencyBinCount);srcNode.connect(AN);AN.connect(AC.destination);return true}catch(e){AC=null;return false}}
function unlock(){try{initAC();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}}
function applyVol(){audio.volume=S.mute?0:S.vol;
 $('lyrVolI').setAttribute('href',S.mute||S.vol===0?'#i-mute':'#i-vol');
 $('lyrVol').value=Math.round(S.vol*100)}
function play(){
 var s=cur();if(!s)return;
 S.playing=true;S.cur=0;S.dur=s.dur||0;
 paint({bar:1,np:1,list:1});addRec(s);
 audio.pause();audio.removeAttribute('src');
 var go=function(x){
  if(!x.file_id){S.playing=false;paint({bar:1,list:1});toast(t('noAudio'),'bad');return}
  audio.src='/audio/'+encodeURIComponent(x.file_id);audio.load();applyVol();
  var pr=audio.play();
  if(pr&&pr.catch)pr.catch(function(er){
   if(er&&er.name==='AbortError')return;
   if(er&&er.name==='NotAllowedError'){unlock();audio.play().catch(function(){S.playing=false;paint({bar:1,list:1})})}
   else{S.playing=false;paint({bar:1,list:1})}})};
 if(s.file_id)go(s);else detail(s.id).then(function(d){if(d){Object.assign(s,d);if(cur()===s)go(s)}else go(s)});
 hap();prefetch()}
function prefetch(){var n=S.queue[S.qi+1]||S.ctx[S.ci+1];if(n&&n.id&&!dcache[n.id])detail(n.id)}
function setQueue(list,i,keepCtx){
 S.queue=list.slice(0,300);S.qi=Math.max(0,Math.min(i,S.queue.length-1));
 if(!keepCtx){S.ctx=[];S.ci=-1}
 save();play()}
function playFrom(id){
 var a=visible(),i=a.findIndex(function(s){return String(s.id)===String(id)});
 if(i<0)return;
 S.ctx=a;S.ci=i;
 var at=S.qi+1;
 S.queue.splice(at,0,Object.assign({},a[i]));
 S.qi=at;save();play()}
function toggle(){
 unlock();if(!cur())return;
 if(S.playing){S.playing=false;audio.pause()}
 else{S.playing=true;var p=audio.play();if(p&&p.catch)p.catch(function(){})}
 paint({bar:1,np:1,list:1});hap()}
function next(auto){
 if(S.rep===2&&auto){seek(0);if(!S.playing)toggle();return}
 var n;
 if(S.shuf&&S.queue.length>1){do{n=Math.floor(Math.random()*S.queue.length)}while(n===S.qi)}
 else n=S.qi+1;
 if(n>=S.queue.length){
  if(S.ctx.length>1&&S.ci<S.ctx.length-1&&!S.shuf){S.ci++;var at=S.qi+1;S.queue.splice(at,0,Object.assign({},S.ctx[S.ci]));S.qi=at;save();play();return}
  if(S.rep===1)n=0;else{S.playing=false;audio.pause();paint({bar:1,np:1,list:1});return}}
 S.qi=n;save();play()}
function prev(){
 if(S.cur>3){seek(0);return}
 if(S.qi>0){S.qi--;save();play();return}
 if(S.ctx.length>1&&S.ci>0){S.ci--;S.queue.splice(S.qi,0,Object.assign({},S.ctx[S.ci]));save();play();return}
 seek(0)}
function seek(v){S.cur=Math.max(0,Math.min(v,S.dur||0));try{audio.currentTime=S.cur}catch(e){}paintSeek();if($('lyr').classList.contains('on'))lyrTick(true)}
audio.addEventListener('loadedmetadata',function(){if(isFinite(audio.duration)&&audio.duration>0){S.dur=audio.duration;paintSeek()}});
audio.addEventListener('ended',function(){next(true)});
audio.addEventListener('error',function(){if(S.playing){S.playing=false;paint({bar:1,list:1});toast(t('err'),'bad',{label:t('retry'),fn:play})}});
audio.addEventListener('play',function(){S.playing=true;paint({bar:1,list:1})});
audio.addEventListener('pause',function(){if(!audio.ended){S.playing=false;paint({bar:1,list:1})}});

var lastT=0;
function loop(ts){
 raf=requestAnimationFrame(loop);
 if(ts-lastT<50)return;lastT=ts;
 if(S.playing&&!seeking){S.cur=audio.currentTime||0;if(isFinite(audio.duration)&&audio.duration>0)S.dur=audio.duration;paintSeek()}
 var b=0;
 if(AN&&S.playing){AN.getByteFrequencyData(FREQ);var sum=0;for(var i=1;i<=7;i++)sum+=FREQ[i];b=sum/7/255}
 bassSm+=(b-bassSm)*.18;
 if($('np').classList.contains('on')&&S.anim){
  if(S.viz==='orb'){var o=$('orb');if(o){var sc=1+bassSm*.16;o.style.transform='scale('+sc.toFixed(3)+')';
   o.style.boxShadow='0 0 '+(30+bassSm*70).toFixed(0)+'px '+colors(cur()||{id:0,title:''}).a+'66'}}
  else if(S.viz==='wave'){
   var rp=$('rprog');if(rp&&S.dur)rp.setAttribute('stroke-dashoffset',String(289*(1-Math.min(1,S.cur/S.dur))));
   var bs=$('bars');if(bs)for(var j=0;j<bs.children.length;j++){
    var v=AN&&S.playing?FREQ[2+j*3]/255:.12;
    bs.children[j].style.transform='scaleY('+Math.max(.12,v).toFixed(3)+')'}}}
 if($('lyr').classList.contains('on'))lyrTick(false)}

function addRec(s){S.rec=S.rec.filter(function(x){return String(x.id)!==String(s.id)});
 S.rec.unshift(Object.assign({},s,{at:Date.now()}));if(S.rec.length>80)S.rec.length=80;save();paint({tabs:1})}
function like(s,btn){
 if(liked(s.id)){var old=S.favs[s.id];delete S.favs[s.id];save();paint();toast(t('unliked'),'',function(){S.favs[s.id]=old;save();paint()})}
 else{S.favs[s.id]=Object.assign({},s,{at:Date.now()});save();paint();hap('ok');toast(t('liked'),'ok');
  if(btn){btn.classList.add('pop');setTimeout(function(){btn.classList.remove('pop')},460)}}}
function enqueue(list,atNext){
 var c=cur(),added=[];
 list.forEach(function(s){var o=Object.assign({},s);
  if(atNext)S.queue.splice(S.qi+1,0,o);else S.queue.push(o);added.push(o)});
 if(S.qi<0&&S.queue.length){S.qi=0;save();play()}else{save();paint({bar:1,queue:1})}
 hap('ok');toast(tn('added',list.length).replace('{p}',t('queue')),'ok',function(){
  added.forEach(function(o){var i=S.queue.indexOf(o);if(i>=0)S.queue.splice(i,1)});
  if(c)S.qi=S.queue.findIndex(function(x){return String(x.id)===String(c.id)});save();paint({bar:1,queue:1})})}
function clearQueue(){
 var q=S.queue.slice(),qi=S.qi,was=S.playing;
 audio.pause();S.queue=[];S.qi=-1;S.playing=false;S.cur=0;S.dur=0;saveNow();paint({bar:1,queue:1,list:1});
 toast(t('qCleared'),'',function(){S.queue=q;S.qi=qi;save();paint({bar:1,queue:1});if(was&&cur())play()})}
function enterSel(id){S.selMode=true;S.sel={};if(id)S.sel[id]=true;paint({sel:1,list:1});backBtn();hap('medium')}
function exitSel(){S.selMode=false;S.sel={};paint({sel:1,list:1});backBtn()}
function toggleSel(id){if(S.sel[id])delete S.sel[id];else S.sel[id]=true;
 if(!Object.keys(S.sel).length){exitSel();return}
 paint({sel:1});var r=$('list').querySelector('.row[data-id="'+id+'"]');if(r)r.classList.toggle('sel',!!S.sel[id]);hap()}
function selSongs(){return visible().filter(function(s){return S.sel[s.id]})}

function newPl(name,songs){
 var p={id:uid(),name:name,tracks:(songs||[]).map(function(s){return Object.assign({},s)}),at:Date.now()};
 S.pls.unshift(p);save();paint({tabs:1,list:1});toast(t('created'),'ok');return p}
function addToPl(p,songs){
 var added=[];
 songs.forEach(function(s){if(!p.tracks.some(function(x){return String(x.id)===String(s.id)})){p.tracks.push(Object.assign({},s));added.push(s.id)}});
 save();paint({list:1,tabs:1});if($('plp').classList.contains('on'))paintPl();
 hap('ok');toast(t('added').replace('{n}',fm(added.length)).replace('{p}',p.name),'ok',function(){
  p.tracks=p.tracks.filter(function(x){return added.indexOf(x.id)<0});save();paint({list:1});if($('plp').classList.contains('on'))paintPl()})}
function rmFromPl(p,id){
 var i=p.tracks.findIndex(function(x){return String(x.id)===String(id)});if(i<0)return;
 var rm=p.tracks.splice(i,1)[0];save();paint({list:1});paintPl();
 toast(t('removed'),'',function(){p.tracks.splice(Math.min(i,p.tracks.length),0,rm);save();paint({list:1});paintPl()})}
function openPl(p){S.curPl=p;S.q='';$('q').value='';$('qx').classList.remove('on');
 $('plTitle').textContent=p.name;paintPl();openPage('plp')}
function closePl(){S.curPl=null;closePage('plp');paint({list:1,tabs:1})}
function paintPl(){
 var p=S.curPl;if(!p)return;
 $('plCv').style.background=plCv(p);$('plCv').textContent=plIni(p.name);
 $('plName').textContent=p.name;$('plTitle').textContent=p.name;
 $('plCount').textContent=p.tracks.length===1?t('one'):tn('n',p.tracks.length);
 var box=$('plList');
 if(!p.tracks.length){box.innerHTML='<div class="empty"><div class="ic">'+ic('list')+'</div><h3>'+esc(t('empty'))+'</h3><p>'+esc(t('noPlS'))+'</p></div>';return}
 box.innerHTML=p.tracks.map(function(s,i){return rowHTML(s,i,true)}).join('')}
function pickPlaylist(songs){
 $('pkTitle').textContent=t('addPl');
 var html=S.pls.map(function(p){
  var all=songs.length&&songs.every(function(s){return p.tracks.some(function(x){return String(x.id)===String(s.id)})});
  return '<button class="plrow'+(all?' in':'')+'" data-p="'+p.id+'"><span class="cv" style="background:'+plCv(p)+'">'+esc(plIni(p.name))+'</span>'+
   '<span class="m"><span class="t">'+esc(p.name)+'</span><span class="c">'+
   (all?'<span class="badge">'+ic('check','s')+esc(t('inPl'))+'</span>':(p.tracks.length===1?t('one'):tn('n',p.tracks.length)))+
   '</span></span></button>'}).join('');
 html+='<button class="plrow" data-new="1"><span class="cv" style="background:var(--s2);border:1px dashed var(--ac3);color:var(--ac3)">'+ic('plus','s')+'</span><span class="m"><span class="t">'+esc(t('newPl'))+'</span></span></button>';
 $('pkList').innerHTML=html;
 $('pkList').dataset.n=songs.length;
 $('pkList')._songs=songs;
 openSheet('shPick')}
function askInput(title,val,cb){
 $('inTitle').textContent=title;$('inFld').value=val||'';$('inFld').placeholder=t('name');
 $('inOk').disabled=!(val&&val.trim());$('inOk').textContent=t('save');$('inCancel').textContent=t('cancel');
 $('shInput')._cb=cb;openSheet('shInput');setTimeout(function(){$('inFld').focus()},260)}
function askConfirm(title,text,cb){
 $('cfTitle').textContent=title;$('cfText').textContent=text;
 $('cfYes').textContent=t('del');$('cfNo').textContent=t('cancel');
 $('shConfirm')._cb=cb;openSheet('shConfirm')}

function openSong(s){
 S.sheetSong=s;var c=colors(s);
 $('ssTitle').textContent=s.artist||'';
 $('ssArt').style.background=c.css;
 $('ssArt').innerHTML='<span>'+esc(ini(s))+'</span><img alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.remove()">';
 $('ssName').textContent=s.title;$('ssArtist').textContent=s.artist||'';
 var lp=inPls(s.id);
 $('ssBadge').innerHTML=(liked(s.id)?'<span class="badge" style="color:var(--pk);background:rgba(255,95,146,.14);border-color:rgba(255,95,146,.35)">'+ic('heart','s')+esc(t('like'))+'</span> ':'')+
  (lp.length?'<span class="badge">'+ic('list','s')+esc(t('inPl'))+'</span>':'');
 $('ssMeta').innerHTML=[[t('album'),s.album||'—'],[t('genre'),s.genre||s.bucket||'—'],[t('year'),s.year||'—'],[t('dur'),s.dur?tt(s.dur):'—']]
  .map(function(r){return'<div class="dcell"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join('');
 $('ssCh').hidden=!(s.channel_msg_id>0);
 $('ssPlay').querySelector('span').textContent=t('playNow');
 $('ssNext').querySelector('span').textContent=t('playNext');
 $('ssQueue').querySelector('span').textContent=t('addQ');
 $('ssPl').querySelector('span').textContent=t('addPl');
 $('ssCh').querySelector('span').textContent=t('chPost');
 openSheet('shSong');
 if(!s.file_id&&Number.isInteger(Number(s.id)))detail(s.id).then(function(d){if(d&&S.sheetSong&&S.sheetSong.id===s.id){Object.assign(s,d);$('ssCh').hidden=!(s.channel_msg_id>0)}})}

function paintQueue(){
 $('qTitle').textContent=t('queue');
 var box=$('qList');
 if(!S.queue.length){box.innerHTML='<div class="empty"><div class="ic">'+ic('queue')+'</div><h3>'+esc(t('qEmpty'))+'</h3></div>';return}
 box.innerHTML=S.queue.map(function(s,i){
  return '<div class="qrow'+(i===S.qi?' cur':'')+'" data-i="'+i+'"><span class="grip" data-a="grip" style="color:var(--fa);touch-action:none;padding:4px">'+ic('grip','s')+'</span>'+
   artHTML(s)+'<div class="meta" data-a="jump"><div class="t">'+esc(s.title)+'</div><div class="a">'+esc(s.artist||'')+'</div></div>'+
   '<button class="ico" data-a="up"'+(i===0?' disabled':'')+'>'+ic('up','s')+'</button>'+
   '<button class="ico" data-a="dn"'+(i===S.queue.length-1?' disabled':'')+'>'+ic('dn','s')+'</button>'+
   '<button class="ico dgr" data-a="rm">'+ic('x','s')+'</button></div>'}).join('')}
var qDrag=null;
function qDown(e,row){
 e.preventDefault();
 var i=Number(row.dataset.i),gh=row.cloneNode(true);
 gh.className='qrow qghost';gh.style.width=row.offsetWidth+'px';document.body.appendChild(gh);
 row.classList.add('drag');
 qDrag={i:i,row:row,gh:gh,cid:cur()?String(cur().id):null};
 qMove(e);try{row.setPointerCapture(e.pointerId)}catch(x){}}
function qMove(e){
 if(!qDrag)return;
 qDrag.gh.style.left=(e.clientX-qDrag.gh.offsetWidth/2)+'px';
 qDrag.gh.style.top=(e.clientY-22)+'px';
 var rows=[].slice.call($('qList').children),tgt=qDrag.i;
 for(var k=0;k<rows.length;k++){var r=rows[k].getBoundingClientRect();
  if(e.clientY<r.top+r.height/2){tgt=k;break}tgt=k}
 if(tgt!==qDrag.i){
  var it=S.queue.splice(qDrag.i,1)[0];S.queue.splice(tgt,0,it);qDrag.i=tgt;
  if(qDrag.cid)S.qi=S.queue.findIndex(function(x){return String(x.id)===qDrag.cid});
  paintQueue();
  var nr=$('qList').querySelector('[data-i="'+tgt+'"]');
  if(nr){nr.classList.add('drag');qDrag.row=nr;try{nr.setPointerCapture(e.pointerId)}catch(x){}}}}
function qUp(){if(!qDrag)return;qDrag.gh.remove();qDrag.row.classList.remove('drag');qDrag=null;save();paintQueue();paint({bar:1});hap('ok')}

function openLyr(){
 var s=cur();if(!s)return;
 $('lmeta').querySelector('.t').textContent=s.title;
 $('lmeta').querySelector('.a').textContent=s.artist||'';
 $('lcv').innerHTML='<img alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.parentNode.style.background=\''+colors(s).css+'\'">';
 $('lsync').textContent=t('sync');
 $('llines').innerHTML='<div class="empty"><div class="ic">'+ic('lyr')+'</div><p>'+esc(t('loading'))+'</p></div>';
 openPage('lyr');lyrBg(s);loadLyr(s,false)}
function lyrBg(s){
 var img=new Image();img.crossOrigin='anonymous';
 img.onload=function(){
  try{var cv=document.createElement('canvas');cv.width=cv.height=20;
   var cx=cv.getContext('2d');cx.drawImage(img,0,0,20,20);
   var d=cx.getImageData(0,0,20,20).data,best=null,bs=-1;
   for(var i=0;i<d.length;i+=4){var r=d[i],g=d[i+1],b=d[i+2];
    var mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0,lum=(r+g+b)/3;
    var sc=sat*1.6+(lum>40&&lum<210?.5:0);
    if(sc>bs){bs=sc;best=[r,g,b]}}
   if(!best)throw 0;
   var f=function(v,k){return Math.round(v*k)};
   $('lyrbg').style.background='linear-gradient(180deg,rgb('+f(best[0],.55)+','+f(best[1],.55)+','+f(best[2],.55)+') 0%,rgb('+f(best[0],.28)+','+f(best[1],.28)+','+f(best[2],.3)+') 42%,#101013 100%)';
  }catch(e){fallbackBg(s)}};
 img.onerror=function(){fallbackBg(s)};
 img.src='/api/app/art?id='+encodeURIComponent(s.id)}
function fallbackBg(s){var c=colors(s);$('lyrbg').style.background='linear-gradient(180deg,'+c.a+'55,#101013 70%)'}
function loadLyr(s,refresh){
 var key=String(s.id);
 if(!refresh&&lcache[key]){renderLyr(lcache[key],s);return}
 api('/api/app/lyrics?id='+encodeURIComponent(s.id)+(refresh?'&refresh=1':'')).then(function(d){
  lcache[key]=d;if(cur()&&String(cur().id)===key)renderLyr(d,s)}).catch(function(){renderLyr({synced:[],plain:''},s)})}
function renderLyr(d,s){
 S.lyr.synced=d.synced||[];S.lyr.plain=d.plain||'';S.lyr.idx=-1;S.lyr.hold=0;
 var box=$('llines');
 var sizes={s:'clamp(17px,4.6vw,23px)',m:'clamp(21px,5.6vw,29px)',l:'clamp(25px,6.6vw,35px)'};
 if(S.lyr.synced.length){
  box.innerHTML=S.lyr.synced.map(function(l,i){
   var rtl=/[\u0600-\u06FF\u0750-\u077F]/.test(l.text);
   return '<div class="ll" data-i="'+i+'" data-d="5" dir="'+(rtl?'rtl':'ltr')+'" style="text-align:'+(rtl?'right':'left')+';--to:'+(rtl?'right':'left')+';font-size:'+sizes[S.lyr.size]+'">'+esc(l.text)+'</div>'}).join('');
 }else if(S.lyr.plain){
  box.innerHTML='<div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:6px">'+esc(t('plain'))+'</div>'+
   S.lyr.plain.split(/\n/).filter(function(x){return x.trim()}).map(function(l){
    var rtl=/[\u0600-\u06FF\u0750-\u077F]/.test(l);
    return '<div class="ll plain" dir="'+(rtl?'rtl':'ltr')+'" style="text-align:'+(rtl?'right':'left')+'">'+esc(l)+'</div>'}).join('');
 }else{
  box.innerHTML='<div class="empty" style="color:rgba(255,255,255,.6)"><div class="ic" style="background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);color:#fff">'+ic('lyr')+'</div><h3 style="color:#fff">'+esc(t('noLyr'))+'</h3><p>'+esc(t('noLyrS'))+'</p><button class="btn" id="lyrRetry" style="border-color:rgba(255,255,255,.3);color:#fff">'+esc(t('again'))+'</button></div>';
  var rb=$('lyrRetry');if(rb)rb.onclick=function(){box.innerHTML='<div class="empty"><p style="color:rgba(255,255,255,.6)">'+esc(t('loading'))+'</p></div>';loadLyr(s,true)};
 }
 $('lyrScroll').scrollTop=0;lyrTick(true)}
function lyrTick(force){
 if(!S.lyr.synced.length)return;
 var time=S.cur,idx=-1;
 for(var i=0;i<S.lyr.synced.length;i++){if(S.lyr.synced[i].t<=time+.25)idx=i;else break}
 if(idx===S.lyr.idx&&!force)return;
 S.lyr.idx=idx;
 var box=$('llines'),kids=box.children;
 for(var j=0;j<kids.length;j++){var d=Math.abs(j-idx);kids[j].dataset.d=String(Math.min(5,d))}
 if(S.lyr.auto&&(!S.lyr.hold||Date.now()-S.lyr.hold>3500)&&idx>=0){
  S.lyr.hold=0;$('lsync').hidden=true;
  var node=kids[idx];if(node){
   var sc=$('lyrScroll');
   var top=node.offsetTop-sc.clientHeight*.36;
   sc.scrollTo({top:Math.max(0,top),behavior:force?'auto':'smooth'})}}}

var GCV=$('gcv'),GX=GCV.getContext('2d');
function gSize(){var r=GCV.parentNode.getBoundingClientRect();var dpr=Math.min(2,window.devicePixelRatio||1);
 GCV.width=Math.max(1,r.width*dpr);GCV.height=Math.max(1,r.height*dpr);GX.setTransform(dpr,0,0,dpr,0,0)}
function openGame(){
 var s=cur();if(!s){toast(t('noAudio'),'bad');return}
 $('gmTitle').textContent=s.title;
 $('gmH').textContent=t('game');$('gmP').textContent=t('gameP');
 $('gmGo').querySelector('span').textContent=t('start');
 $('gmPH').textContent=t('paused');
 $('gmResume').querySelector('span').textContent=t('resume');
 $('gmQuit').querySelector('span').textContent=t('quit');
 $('gmAgain').querySelector('span').textContent=t('again2');
 $('gmClose2').querySelector('span').textContent=t('close');
 $('gmSL').innerHTML=esc(t('score'))+' <b id="gScore">0</b>';
 $('gmCL').innerHTML=esc(t('combo'))+' <b id="gCombo">0</b>';
 $('gmAL').innerHTML=esc(t('acc'))+' <b id="gAcc">100%</b>';
 $('gStart').hidden=false;$('gPause').hidden=true;$('gEnd').hidden=true;
 openPage('gm');setTimeout(gSize,60);gDrawIdle();paintGameSet()}
function stopGame(){if(gRaf){cancelAnimationFrame(gRaf);gRaf=null}gState=null}
function gDrawIdle(){
 gSize();var w=GCV.clientWidth,h=GCV.clientHeight;
 GX.clearRect(0,0,w,h);
 GX.strokeStyle='rgba(169,123,255,.55)';GX.lineWidth=2;
 GX.beginPath();GX.moveTo(16,h*.84);GX.lineTo(w-16,h*.84);GX.stroke()}
function buildChart(buf,diff){
 var sr=buf.sampleRate,ch=buf.getChannelData(0);
 var win=Math.floor(sr*0.02),hop=win;
 var env=[],prev=0;
 for(var i=0;i+win<ch.length;i+=hop){
  var e=0;for(var j=0;j<win;j+=2){var v=ch[i+j];prev=prev*.86+v*.14;e+=prev*prev}
  env.push(Math.sqrt(e/(win/2)))}
 var mx=0;for(var k=0;k<env.length;k++)if(env[k]>mx)mx=env[k];
 if(mx<=0)return[];
 for(var k2=0;k2<env.length;k2++)env[k2]/=mx;
 var cfg2={easy:{th:.42,gap:.55},normal:{th:.33,gap:.36},hard:{th:.26,gap:.24}}[diff]||{th:.33,gap:.36};
 var out=[],last=-9;
 for(var n=2;n<env.length-2;n++){
  var v2=env[n];
  if(v2<cfg2.th)continue;
  if(!(v2>env[n-1]&&v2>=env[n+1]))continue;
  var local=0,cnt=0;
  for(var m=Math.max(0,n-25);m<Math.min(env.length,n+25);m++){local+=env[m];cnt++}
  var avg=cnt?local/cnt:0;
  if(v2<avg*1.25)continue;
  var time=n*hop/sr;
  if(time-last<cfg2.gap)continue;
  last=time;
  out.push({t:time,x:.16+((hash(String(time))%1000)/1000)*.68,hit:false,judged:false})}
 return out}
function startGame(){
 var s=cur();if(!s||!s.file_id){toast(t('noAudio'),'bad');return}
 $('gStart').hidden=true;$('gEnd').hidden=true;$('gPause').hidden=true;
 $('gmGo').querySelector('span').textContent=t('loading');
 var url='/audio/'+encodeURIComponent(s.file_id);
 var key=String(s.id)+'|'+S.g.diff;
 var ready=function(chart){
  gChart=chart;
  gState={notes:chart.map(function(n){return{t:n.t,x:n.x,hit:false,judged:false}}),
   score:0,combo:0,max:0,perfect:0,good:0,miss:0,idx:0,started:performance.now(),paused:false,pauseAt:0,offset:0,fx:[]};
  audio.currentTime=0;S.cur=0;var p=audio.play();if(p&&p.catch)p.catch(function(){});
  S.playing=true;paint({bar:1});
  if(gRaf)cancelAnimationFrame(gRaf);
  gRaf=requestAnimationFrame(gLoop)};
 if(chartCache[key]){ready(chartCache[key]);return}
 fetch(url).then(function(r){return r.arrayBuffer()}).then(function(ab){
  var C=window.AudioContext||window.webkitAudioContext;var tmp=AC||new C();
  return tmp.decodeAudioData(ab.slice(0))}).then(function(buf){
  var chart=buildChart(buf,S.g.diff);chartCache[key]=chart;ready(chart)})
 .catch(function(){toast(t('err'),'bad');$('gStart').hidden=false;$('gmGo').querySelector('span').textContent=t('start')})}
function gLoop(ts){
 gRaf=requestAnimationFrame(gLoop);
 if(!gState)return;
 var w=GCV.clientWidth,h=GCV.clientHeight;
 if(GCV.width===0)gSize();
 if(gState.paused)return;
 var time=audio.currentTime+S.g.off/1000;
 var lead=2.0/S.g.speed;
 var line=h*.84;
 GX.clearRect(0,0,w,h);
 var c=colors(cur()||{id:0,title:''});
 var grd=GX.createLinearGradient(0,0,0,h);grd.addColorStop(0,'rgba(169,123,255,.05)');grd.addColorStop(1,'rgba(169,123,255,0)');
 GX.fillStyle=grd;GX.fillRect(0,0,w,h);
 GX.strokeStyle=c.b+'99';GX.lineWidth=2;
 GX.beginPath();GX.moveTo(14,line);GX.lineTo(w-14,line);GX.stroke();
 GX.strokeStyle=c.b+'22';GX.lineWidth=10;
 GX.beginPath();GX.moveTo(14,line);GX.lineTo(w-14,line);GX.stroke();
 var notes=gState.notes,perfectW=.075,goodW=.16;
 for(var i=0;i<notes.length;i++){
  var n=notes[i];
  if(n.judged)continue;
  var dt=n.t-time;
  if(dt>lead+.2)break;
  if(dt<-goodW){n.judged=true;gState.miss++;gState.combo=0;gFx(n.x*w,line,t('miss'),false);gUpd();continue}
  var y=line-(dt/lead)*(line-h*.06);
  if(y<-40)continue;
  var near=Math.abs(dt)<goodW;
  var r=near?19:16;
  GX.beginPath();GX.arc(n.x*w,y,r,0,6.2832);
  GX.fillStyle=near?c.b+'ee':c.a+'88';GX.fill();
  GX.lineWidth=near?2.5:1.5;GX.strokeStyle=near?'#fff':c.b+'aa';GX.stroke();
  GX.beginPath();GX.arc(n.x*w,y,r*.34,0,6.2832);GX.fillStyle='#fff';GX.fill()}
 for(var f=gState.fx.length-1;f>=0;f--){
  var fx=gState.fx[f],age=(ts-fx.at)/500;
  if(age>=1){gState.fx.splice(f,1);continue}
  GX.globalAlpha=1-age;
  GX.fillStyle=fx.ok?'#3ad9a0':'#ff5f6d';
  GX.font='700 14px Vazirmatn,sans-serif';GX.textAlign='center';
  GX.fillText(fx.txt,fx.x,fx.y-age*26);
  GX.globalAlpha=1;
  if(fx.ok){GX.strokeStyle=c.b;GX.globalAlpha=(1-age)*.7;GX.lineWidth=2;
   GX.beginPath();GX.arc(fx.x,line,18+age*30,0,6.2832);GX.stroke();GX.globalAlpha=1}}
 if(audio.ended||time>=(audio.duration||0)-.05){gFinish()}}
function gFx(x,y,txt,ok){if(!S.g.judge)return;gState.fx.push({x:x,y:y,txt:txt,ok:ok,at:performance.now()})}
function gUpd(){
 var s=gState;if(!s)return;
 var tot=s.perfect+s.good+s.miss;
 var acc=tot?Math.round((s.perfect*100+s.good*62)/tot):100;
 var a=$('gScore'),b=$('gCombo'),c=$('gAcc');
 if(a)a.textContent=fm(s.score);if(b)b.textContent=fm(s.combo);if(c)c.textContent=acc+'%'}
function gTap(e){
 if(!gState||gState.paused)return;
 var r=GCV.getBoundingClientRect();
 var x=e.clientX-r.left,y=e.clientY-r.top;
 var w=GCV.clientWidth,h=GCV.clientHeight,line=h*.84;
 var time=audio.currentTime+S.g.off/1000,lead=2/S.g.speed;
 var best=-1,bd=1e9;
 for(var i=0;i<gState.notes.length;i++){
  var n=gState.notes[i];if(n.judged)continue;
  var dt=n.t-time;if(dt>lead)break;
  var ny=line-(dt/lead)*(line-h*.06);
  var d=Math.hypot(n.x*w-x,ny-y);
  if(d<38&&Math.abs(dt)<.2&&d<bd){bd=d;best=i}}
 if(best<0)return;
 var nn=gState.notes[best],dd=Math.abs(nn.t-time);
 nn.judged=true;nn.hit=true;
 if(dd<.075){gState.perfect++;gState.score+=100+gState.combo*2;gState.combo++;gFx(nn.x*w,line,t('perfect'),true);if(S.g.hap)hap('light')}
 else{gState.good++;gState.score+=55+gState.combo;gState.combo++;gFx(nn.x*w,line,t('good'),true);if(S.g.hap)hap('light')}
 if(gState.combo>gState.max)gState.max=gState.combo;
 gUpd()}
function gPause(){if(!gState||gState.paused)return;gState.paused=true;audio.pause();$('gPause').hidden=false}
function gResume(){if(!gState)return;gState.paused=false;$('gPause').hidden=true;var p=audio.play();if(p&&p.catch)p.catch(function(){})}
function gFinish(){
 if(!gState)return;
 var s=gState;gState=null;if(gRaf){cancelAnimationFrame(gRaf);gRaf=null}
 audio.pause();S.playing=false;paint({bar:1,list:1});
 var tot=s.perfect+s.good+s.miss;
 var acc=tot?Math.round((s.perfect*100+s.good*62)/tot):0;
 var grade=acc>=95?'S':acc>=88?'A':acc>=76?'B':acc>=60?'C':'D';
 $('ggrade').textContent=grade;
 $('gstats').innerHTML=[[t('score'),fm(s.score)],[t('combo'),fm(s.max)],[t('acc'),acc+'%'],
  [t('perfect'),fm(s.perfect)],[t('good'),fm(s.good)],[t('miss'),fm(s.miss)]]
  .map(function(r){return'<div><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join('');
 var song=cur(),key='rec_'+(song?song.id:0)+'_'+S.g.diff;
 var prev=0;try{prev=Number(localStorage.getItem('grove7_'+key)||0)}catch(e){}
 if(s.score>prev){try{localStorage.setItem('grove7_'+key,String(s.score))}catch(e){}
  $('grec').textContent=t('newRec');hap('ok')}
 else $('grec').textContent=t('best')+': '+fm(prev);
 $('gEnd').hidden=false}
function paintGameSet(){
 $('gsTitle').textContent=t('settings');
 $('gsDiffL').textContent=t('diff');$('gsTun').textContent=t('tune');
 $('gsSpeedL').textContent=t('speed');$('gsOffL').textContent=t('offset');
 $('gsHapL').textContent=t('hap');$('gsJudgeL').textContent=t('judge');$('gsRecL').textContent=t('best');
 $('gsDiff').querySelectorAll('button').forEach(function(b){
  b.textContent=t(b.dataset.d);b.classList.toggle('on',b.dataset.d===S.g.diff)});
 $('gsSpeed').value=Math.round(S.g.speed*100);$('gsSpeedV').textContent=S.g.speed.toFixed(1)+'×';
 $('gsOff').value=S.g.off;$('gsOffV').textContent=S.g.off+'ms';
 $('gsHap').querySelector('.tg').classList.toggle('on',S.g.hap);
 $('gsJudge').querySelector('.tg').classList.toggle('on',S.g.judge);
 var song=cur(),v=0;try{v=Number(localStorage.getItem('grove7_rec_'+(song?song.id:0)+'_'+S.g.diff)||0)}catch(e){}
 $('gsRec').textContent=v?fm(v):t('noRec2')}

function paintSet(){
 $('setTitle').textContent=t('settings');
 var tb=$('setTabs').querySelectorAll('button');
 tb[0].textContent=t('look');tb[1].textContent=t('player');tb[2].textContent=t('lang');tb[3].textContent=t('more2');
 $('stTheme').textContent=t('theme');$('stTint').textContent=t('theme');$('stTintL').textContent=t('tint');
 $('stViz').textContent=t('viz');$('stMotion').textContent=t('anim');$('stAnimL').textContent=t('anim');
 $('stLang').textContent=t('lang');$('stAbout').textContent=t('about');
 $('stCh').textContent=t('channel');$('stBot').textContent=t('bot');
 $('thGrid').innerHTML=TH.map(function(x){
  return '<button class="th'+(S.theme===x[0]?' on':'')+'" data-th="'+x[0]+'"><i style="background:linear-gradient(135deg,'+x[3]+','+x[2]+')"></i>'+esc(x[1])+'</button>'}).join('');
 $('vizSeg').innerHTML=[['vinyl',t('vinyl')],['orb',t('orb')],['wave',t('wave')]].map(function(v){
  return '<button data-v="'+v[0]+'" class="'+(S.viz===v[0]?'on':'')+'">'+esc(v[1])+'</button>'}).join('');
 $('langList').innerHTML=['fa','en','ru','ar'].map(function(l){
  return '<button class="opt'+(S.lang===l?' on':'')+'" data-l="'+l+'"><span class="fl">'+FLAGS[l]+'</span><span>'+esc(LANGN[l])+'</span><span class="ck">'+ic('check','s')+'</span></button>'}).join('');
 $('opTint').querySelector('.tg').classList.toggle('on',S.tint);
 $('opAnim').querySelector('.tg').classList.toggle('on',S.anim);
 $('loTitle').textContent=t('lyrics');$('loSize').textContent=t('size');
 $('loBlurL').textContent=t('blur');$('loAutoL').textContent=t('auto');
 $('loCopyL').textContent=t('copy');$('loReloadL').textContent=t('again');
 $('loBlur').querySelector('.tg').classList.toggle('on',S.lyr.blur);
 $('loAuto').querySelector('.tg').classList.toggle('on',S.lyr.auto);
 $('loSeg').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.z===S.lyr.size)});
 document.body.classList.toggle('noblur',!S.lyr.blur)}
function setTab(p){
 $('setTabs').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.p===p)});
 $('shSet').querySelectorAll('[data-p]').forEach(function(e){if(e.tagName!=='BUTTON')e.hidden=e.dataset.p!==p})}
function applyLang(){
 document.documentElement.lang=S.lang;
 document.documentElement.dir=(S.lang==='fa'||S.lang==='ar')?'rtl':'ltr';
 $('q').placeholder=t('ph');
 $('sortLbl').textContent=t(S.sort==='title'?'title':S.sort==='artist'?'artist':'newest');
 var sm=$('sortMenu').querySelectorAll('button');
 sm[0].querySelector('span').textContent=t('title');
 sm[1].querySelector('span').textContent=t('artist');
 sm[2].querySelector('span').textContent=t('newest');
 var tb=$('tabs').querySelectorAll('button span');
 tb[0].textContent=t('lib');tb[1].textContent=t('fav');tb[2].textContent=t('pl');tb[3].textContent=t('rec');
 $('bPlayAll').querySelector('span').textContent=t('playAll');
 $('bNewPl').querySelector('span').textContent=t('newPl');
 $('bMore').querySelector('span').textContent=t('more');
 $('npLbl').textContent=t('now');
 paintSet();paintGameSet();paint()}

var seeking=false;
function bindSeek(id){
 var e=$(id);
 function ratio(ev){var r=e.getBoundingClientRect();return Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width))}
 e.addEventListener('pointerdown',function(ev){if(!cur())return;seeking=true;e.classList.add('act');
  try{e.setPointerCapture(ev.pointerId)}catch(x){}S.cur=ratio(ev)*(S.dur||0);paintSeek()});
 e.addEventListener('pointermove',function(ev){if(!seeking)return;S.cur=ratio(ev)*(S.dur||0);paintSeek()});
 function up(ev){if(!seeking)return;seeking=false;e.classList.remove('act');seek(ratio(ev)*(S.dur||0));if($('lyr').classList.contains('on'))lyrTick(true)}
 e.addEventListener('pointerup',up);e.addEventListener('pointercancel',function(){seeking=false;e.classList.remove('act')})}

function pageDrag(pageId,handleSel,guard,closeFn){
 var p=$(pageId),sy=0,dy=0,on=false,t0=0;
 document.addEventListener('pointerdown',function(e){
  if(!p.classList.contains('on'))return;
  var h=e.target.closest(handleSel);if(!h)return;
  if(e.target.closest('button,input,.seek'))return;
  if(guard&&!guard())return;
  on=true;sy=e.clientY;dy=0;t0=performance.now();p.style.transition='none'},true);
 document.addEventListener('pointermove',function(e){
  if(!on)return;dy=Math.max(0,e.clientY-sy);
  p.style.transform='translateY('+dy+'px)'});
 function end(){if(!on)return;on=false;p.style.transition='';p.style.transform='';
  var v=dy/Math.max(1,performance.now()-t0);
  if(dy>window.innerHeight*.26||v>.6){hap();closeFn()}dy=0}
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)}
function barDrag(){
 var bar=$('bar'),np=$('np'),sy=0,dy=0,on=false,t0=0;
 bar.addEventListener('pointerdown',function(e){
  if(e.target.closest('button')||np.classList.contains('on')||!cur())return;
  on=true;sy=e.clientY;dy=0;t0=performance.now();
  np.style.visibility='visible';np.style.transition='none';np.style.transform='translateY(100%)';
  try{bar.setPointerCapture(e.pointerId)}catch(x){}});
 bar.addEventListener('pointermove',function(e){
  if(!on)return;dy=e.clientY-sy;
  var pr=Math.max(0,Math.min(1,-dy/(window.innerHeight*.7)));
  np.style.transform='translateY('+((1-pr)*100)+'%)'});
 function end(){if(!on)return;on=false;
  var pr=Math.max(0,Math.min(1,-dy/(window.innerHeight*.7)));
  var v=-dy/Math.max(1,performance.now()-t0);
  np.style.transition='';np.style.transform='';
  if(pr>.28||v>.6){np.style.visibility='';openNP()}
  else{np.style.visibility=''}
  dy=0}
 bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end)}
function openNP(){if(!cur())return;paintNP();openPage('np')}

function bind(){
 document.addEventListener('pointerdown',unlock,{once:true});
 $('btnSet').onclick=function(){paintSet();setTab('look');openSheet('shSet')};
 $('btnRand').onclick=function(){api('/api/app/random').then(function(d){if(d.song){S.ctx=[];S.ci=-1;setQueue([d.song],0)}else toast(t('empty'),'bad')}).catch(function(){toast(t('err'),'bad')})};
 $('tabs').onclick=function(e){var b=e.target.closest('[data-v]');if(!b)return;
  S.view=b.dataset.v;S.curPl=null;exitSel();paint();hap()};
 var qT=null;
 $('q').oninput=function(){var v=this.value;$('qx').classList.toggle('on',!!v);
  clearTimeout(qT);qT=setTimeout(function(){S.q=v.trim();if(S.view==='library')loadSongs(true);else paint({list:1})},260)};
 $('qx').onclick=function(){$('q').value='';this.classList.remove('on');S.q='';
  if(S.view==='library')loadSongs(true);else paint({list:1})};
 $('sortBtn').onclick=function(e){e.stopPropagation();$('sortMenu').classList.toggle('on')};
 $('sortMenu').onclick=function(e){var b=e.target.closest('[data-s]');if(!b)return;
  S.sort=b.dataset.s;$('sortLbl').textContent=t(S.sort==='title'?'title':S.sort==='artist'?'artist':'newest');
  $('sortMenu').querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b)});
  $('sortMenu').classList.remove('on');
  if(S.view==='library')loadSongs(true);else paint({list:1});hap()};
 document.addEventListener('click',function(e){if(!e.target.closest('#sortDD'))$('sortMenu').classList.remove('on')});
 $('chips').onclick=function(e){var c=e.target.closest('[data-g]');if(!c)return;
  S.genre=c.dataset.g;paintChips();loadSongs(true);hap()};

 var lpT=null,lpMoved=false;
 $('list').addEventListener('pointerdown',function(e){
  var row=e.target.closest('.row');if(!row||e.target.closest('[data-a]'))return;
  lpMoved=false;var id=row.dataset.id;
  lpT=setTimeout(function(){if(!lpMoved){enterSel(id);lpT=null}},460)});
 $('list').addEventListener('pointermove',function(e){if(lpT&&(Math.abs(e.movementX)>4||Math.abs(e.movementY)>4)){lpMoved=true;clearTimeout(lpT);lpT=null}});
 ['pointerup','pointercancel','pointerleave'].forEach(function(ev){$('list').addEventListener(ev,function(){if(lpT){clearTimeout(lpT);lpT=null}})});
 $('list').addEventListener('contextmenu',function(e){if(e.target.closest('.row'))e.preventDefault()});
 $('list').onclick=function(e){
  if(e.target.closest('#retry')){loadSongs(true);return}
  if(e.target.closest('#clearF')){S.q='';S.genre='All';$('q').value='';$('qx').classList.remove('on');paintChips();loadSongs(true);return}
  if(e.target.closest('[data-a="newpl"]')){askInput(t('newPl'),'',function(v){newPl(v)});return}
  var card=e.target.closest('[data-pl]');
  if(card){var p=S.pls.find(function(x){return x.id===card.dataset.pl});if(!p)return;
   if(e.target.closest('[data-a="plmenu"]')){plMenu(p);return}
   openPl(p);return}
  var row=e.target.closest('.row');if(!row)return;
  var id=row.dataset.id,a=visible(),s=a.find(function(x){return String(x.id)===String(id)});
  var act=e.target.closest('[data-a]');
  if(act){var k=act.dataset.a;
   if(k==='menu'&&s)openSong(s);
   else if(k==='rm'&&S.curPl)askConfirm(t('askDel'),t('askDelSong').replace('{p}',S.curPl.name),function(){rmFromPl(S.curPl,id)});
   return}
  if(S.selMode){toggleSel(id);return}
  if(lpMoved)return;
  if(s)playFrom(id)};

 $('bPlayAll').onclick=function(){var a=visible();if(a.length)setQueue(a,0)};
 $('bShufAll').onclick=function(){var a=visible().slice();if(!a.length)return;
  for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}
  S.shuf=true;setQueue(a,0)};
 $('bClearRec').onclick=function(){var old=S.rec.slice();S.rec=[];save();paint({tabs:1,list:1});
  toast(t('recCleared'),'',function(){S.rec=old;save();paint({tabs:1,list:1})})};
 $('bNewPl').onclick=function(){askInput(t('newPl'),'',function(v){newPl(v)})};
 $('bMore').onclick=more;
 if('IntersectionObserver'in window)new IntersectionObserver(function(en){
  if(en[0].isIntersecting&&S.view==='library'&&!S.loading&&!S.err&&S.page<S.pages-1)more()},{rootMargin:'300px'}).observe($('more'));

 $('selX').onclick=exitSel;
 $('selQ').onclick=function(){var a=selSongs();if(a.length){enqueue(a,false);exitSel()}};
 $('selF').onclick=function(){var a=selSongs();a.forEach(function(s){if(!liked(s.id))S.favs[s.id]=Object.assign({},s,{at:Date.now()})});
  save();paint();exitSel();hap('ok');toast(t('liked'),'ok')};
 $('selP').onclick=function(){var a=selSongs();if(a.length)pickPlaylist(a)};
 $('selD').onclick=function(){
  var a=selSongs();if(!a.length)return;
  if(S.curPl){askConfirm(t('askDel'),t('askDelSong').replace('{p}',S.curPl.name),function(){
   a.forEach(function(s){var i=S.curPl.tracks.findIndex(function(x){return String(x.id)===String(s.id)});if(i>=0)S.curPl.tracks.splice(i,1)});
   save();paint({list:1});paintPl();exitSel();toast(t('deleted'),'ok')});return}
  if(S.view==='favorites'){a.forEach(function(s){delete S.favs[s.id]});save();paint();exitSel();toast(t('unliked'),'');return}
  if(S.view==='recent'){var ids=a.map(function(s){return String(s.id)});S.rec=S.rec.filter(function(x){return ids.indexOf(String(x.id))<0});save();paint({tabs:1,list:1});exitSel();return}
  askConfirm(t('askDel'),t('askDelLib').replace('{n}',fm(a.length)),function(){
   fetch('/api/app/delete',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({initData:TG?TG.initData:'',ids:a.map(function(s){return s.id})})})
   .then(function(r){return r.json()}).then(function(d){
    if(d.ok){cache={};exitSel();loadGenres().then(function(){loadSongs(true)});toast(t('deleted'),'ok')}
    else toast(t('adminOnly'),'bad')}).catch(function(){toast(t('err'),'bad')})})};

 $('bplay').onclick=toggle;$('bnext').onclick=function(){next(false)};$('bprev').onclick=prev;
 $('bqueue').onclick=function(){paintQueue();openSheet('shQueue')};
 $('bart').onclick=openNP;$('bmeta').onclick=openNP;
 $('bseek').onclick=function(e){if(!cur())return;var r=this.getBoundingClientRect();seek((e.clientX-r.left)/r.width*(S.dur||0))};
 barDrag();

 $('npClose').onclick=function(){closePage('np')};
 $('npMenu').onclick=function(){var s=cur();if(s)openSong(s)};
 $('npPlay').onclick=toggle;$('npNext').onclick=function(){next(false)};$('npPrev').onclick=prev;
 $('npShuf').onclick=function(){S.shuf=!S.shuf;save();paintNP();hap()};
 $('npRep').onclick=function(){S.rep=(S.rep+1)%3;save();paintNP();hap();
  toast(S.rep===0?'Repeat off':S.rep===1?'Repeat all':'Repeat one')};
 $('npFav').onclick=function(){var s=cur();if(s)like(s,this)};
 $('npPl').onclick=function(){var s=cur();if(s)pickPlaylist([s])};
 $('npLyr').onclick=openLyr;
 $('npGame').onclick=openGame;
 $('npSend').onclick=function(){var s=cur();if(!s)return;
  if(!TG||!TG.initData){toast(t('inBot'));return}
  fetch('/api/app/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TG.initData,id:s.id})})
  .then(function(r){return r.json()}).then(function(d){toast(d.ok?t('sent'):t('sendFail'),d.ok?'ok':'bad');hap(d.ok?'ok':'bad')})
  .catch(function(){toast(t('sendFail'),'bad')})};
 pageDrag('np','#npHead',null,function(){closePage('np')});
 pageDrag('np','#stage',null,function(){closePage('np')});

 $('lyrX').onclick=function(){closePage('lyr')};
 $('lyrMenu').onclick=function(){paintSet();openSheet('shLyr')};
 $('lyrPlay').onclick=toggle;$('lyrNext').onclick=function(){next(false)};$('lyrPrev').onclick=prev;
 $('lyrMute').onclick=function(){S.mute=!S.mute;applyVol();save()};
 $('lyrVol').oninput=function(){S.vol=this.value/100;S.mute=false;applyVol();save()};
 $('llines').onclick=function(e){var l=e.target.closest('.ll');if(!l||l.dataset.i==null)return;
  var i=Number(l.dataset.i);if(S.lyr.synced[i]){seek(S.lyr.synced[i].t);S.lyr.hold=0;lyrTick(true)}};
 $('lyrScroll').addEventListener('scroll',function(){if(!S.lyr.auto)return;S.lyr.hold=Date.now();$('lsync').hidden=false},{passive:true});
 $('lsync').onclick=function(){S.lyr.hold=0;this.hidden=true;lyrTick(true)};
 $('loSeg').onclick=function(e){var b=e.target.closest('[data-z]');if(!b)return;
  S.lyr.size=b.dataset.z;save();paintSet();var s=cur();if(s)renderLyr({synced:S.lyr.synced,plain:S.lyr.plain},s)};
 $('loBlur').onclick=function(){S.lyr.blur=!S.lyr.blur;save();paintSet()};
 $('loAuto').onclick=function(){S.lyr.auto=!S.lyr.auto;save();paintSet();if(S.lyr.auto){S.lyr.hold=0;$('lsync').hidden=true;lyrTick(true)}};
 $('loCopy').onclick=function(){var txt=S.lyr.synced.length?S.lyr.synced.map(function(l){return l.text}).join('\n'):S.lyr.plain;
  if(!txt)return;
  if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){toast(t('copied'),'ok')});
  else{var ta=el('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast(t('copied'),'ok')}catch(e){}ta.remove()}
  closeSheet('shLyr')};
 $('loReload').onclick=function(){closeSheet('shLyr');var s=cur();if(s){$('llines').innerHTML='<div class="empty"><p style="color:rgba(255,255,255,.6)">'+esc(t('loading'))+'</p></div>';loadLyr(s,true)}};

 $('gmX').onclick=function(){closePage('gm')};
 $('gmPause').onclick=gPause;
 $('gmSet').onclick=function(){paintGameSet();openSheet('shGame')};
 $('gmGo').onclick=startGame;
 $('gmResume').onclick=gResume;
 $('gmQuit').onclick=function(){closePage('gm')};
 $('gmAgain').onclick=function(){$('gEnd').hidden=true;startGame()};
 $('gmClose2').onclick=function(){closePage('gm')};
 GCV.addEventListener('pointerdown',gTap);
 window.addEventListener('resize',function(){if($('gm').classList.contains('on')){gSize();if(!gState)gDrawIdle()}});
 $('gsDiff').onclick=function(e){var b=e.target.closest('[data-d]');if(!b)return;S.g.diff=b.dataset.d;save();paintGameSet()};
 $('gsSpeed').oninput=function(){S.g.speed=this.value/100;$('gsSpeedV').textContent=S.g.speed.toFixed(1)+'×';save()};
 $('gsOff').oninput=function(){S.g.off=Number(this.value);$('gsOffV').textContent=S.g.off+'ms';save()};
 $('gsHap').onclick=function(){S.g.hap=!S.g.hap;save();paintGameSet()};
 $('gsJudge').onclick=function(){S.g.judge=!S.g.judge;save();paintGameSet()};

 $('plX').onclick=closePl;
 $('plMenu').onclick=function(){if(S.curPl)plMenu(S.curPl)};
 $('plPlay').onclick=function(){if(S.curPl&&S.curPl.tracks.length)setQueue(S.curPl.tracks,0)};
 $('plShuf').onclick=function(){if(!S.curPl||!S.curPl.tracks.length)return;
  var a=S.curPl.tracks.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}
  S.shuf=true;setQueue(a,0)};
 $('plList').onclick=function(e){
  var row=e.target.closest('.row');if(!row||!S.curPl)return;
  var id=row.dataset.id,s=S.curPl.tracks.find(function(x){return String(x.id)===String(id)});
  var act=e.target.closest('[data-a]');
  if(act){if(act.dataset.a==='menu'&&s)openSong(s);
   else if(act.dataset.a==='rm')askConfirm(t('askDel'),t('askDelSong').replace('{p}',S.curPl.name),function(){rmFromPl(S.curPl,id)});
   return}
  if(s){S.ctx=S.curPl.tracks.slice();S.ci=S.curPl.tracks.indexOf(s);
   var at=S.qi+1;S.queue.splice(at,0,Object.assign({},s));S.qi=at;save();play()}};

 $('qClear').onclick=clearQueue;
 $('qList').onclick=function(e){
  var row=e.target.closest('.qrow');if(!row||qDrag)return;
  var i=Number(row.dataset.i),act=e.target.closest('[data-a]');if(!act)return;
  var a=act.dataset.a;
  if(a==='jump'){S.qi=i;save();play();paintQueue()}
  else if(a==='up'||a==='dn'){var j=i+(a==='up'?-1:1);if(j<0||j>=S.queue.length)return;
   var cid=cur()?String(cur().id):null;var x=S.queue[i];S.queue[i]=S.queue[j];S.queue[j]=x;
   if(cid)S.qi=S.queue.findIndex(function(y){return String(y.id)===cid});save();paintQueue();paint({bar:1});hap()}
  else if(a==='rm'){var c=cur(),rm=S.queue.splice(i,1)[0];
   if(i===S.qi){audio.pause();S.playing=false;S.qi=Math.min(i,S.queue.length-1);S.cur=0;S.dur=0}
   else if(c)S.qi=S.queue.findIndex(function(y){return String(y.id)===String(c.id)});
   save();paintQueue();paint({bar:1,list:1});
   toast(t('removed'),'',function(){S.queue.splice(Math.min(i,S.queue.length),0,rm);
    if(c)S.qi=S.queue.findIndex(function(y){return String(y.id)===String(c.id)});save();paintQueue();paint({bar:1})})}};
 $('qList').addEventListener('pointerdown',function(e){var g=e.target.closest('[data-a="grip"]');if(!g)return;
  qDown(e,g.closest('.qrow'))});
 document.addEventListener('pointermove',qMove);
 document.addEventListener('pointerup',qUp);document.addEventListener('pointercancel',qUp);

 $('ssPlay').onclick=function(){var s=S.sheetSong;if(!s)return;closeSheet('shSong');
  S.ctx=[];S.ci=-1;var at=S.qi+1;S.queue.splice(at,0,Object.assign({},s));S.qi=at;save();play()};
 $('ssNext').onclick=function(){var s=S.sheetSong;if(s){enqueue([s],true);closeSheet('shSong')}};
 $('ssQueue').onclick=function(){var s=S.sheetSong;if(s){enqueue([s],false);closeSheet('shSong')}};
 $('ssPl').onclick=function(){var s=S.sheetSong;if(s)pickPlaylist([s])};
 $('ssCh').onclick=function(){var s=S.sheetSong;if(!s||!(s.channel_msg_id>0))return;
  var u='https://t.me/'+CH+'/'+s.channel_msg_id;
  if(TG&&TG.openTelegramLink)TG.openTelegramLink(u);else window.open(u,'_blank')};

 $('pkList').onclick=function(e){
  var songs=$('pkList')._songs||[];
  if(e.target.closest('[data-new]')){askInput(t('newPl'),'',function(v){var p=newPl(v,songs);if(S.selMode)exitSel()});return}
  var b=e.target.closest('[data-p]');if(!b)return;
  var p=S.pls.find(function(x){return x.id===b.dataset.p});if(!p)return;
  var all=songs.length&&songs.every(function(s){return p.tracks.some(function(x){return String(x.id)===String(s.id)})});
  if(all){askConfirm(t('askDel'),t('askDelSong').replace('{p}',p.name),function(){
   songs.forEach(function(s){var i=p.tracks.findIndex(function(x){return String(x.id)===String(s.id)});if(i>=0)p.tracks.splice(i,1)});
   save();paint({list:1});if($('plp').classList.contains('on'))paintPl();if(S.selMode)exitSel();toast(t('deleted'),'ok')});return}
  addToPl(p,songs);closeSheet('shPick');if(S.selMode)exitSel()};

 $('inFld').oninput=function(){$('inOk').disabled=!this.value.trim()};
 $('inFld').onkeydown=function(e){if(e.key==='Enter'&&this.value.trim())$('inOk').click()};
 $('inOk').onclick=function(){var v=$('inFld').value.trim();if(!v)return;
  var cb=$('shInput')._cb;closeSheet('shInput');if(cb)cb(v)};
 $('inCancel').onclick=function(){closeSheet('shInput')};
 $('cfYes').onclick=function(){var cb=$('shConfirm')._cb;closeSheet('shConfirm');if(cb)cb()};
 $('cfNo').onclick=function(){closeSheet('shConfirm')};

 $('pmPlay').onclick=function(){var p=$('shPlMenu')._pl;closeSheet('shPlMenu');if(p&&p.tracks.length)setQueue(p.tracks,0)};
 $('pmShuf').onclick=function(){var p=$('shPlMenu')._pl;closeSheet('shPlMenu');if(!p||!p.tracks.length)return;
  var a=p.tracks.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}S.shuf=true;setQueue(a,0)};
 $('pmRen').onclick=function(){var p=$('shPlMenu')._pl;closeSheet('shPlMenu');if(!p)return;
  askInput(t('rename'),p.name,function(v){p.name=v;save();paint({list:1});if(S.curPl===p){$('plName').textContent=v;$('plTitle').textContent=v;$('plCv').textContent=plIni(v)}})};
 $('pmDel').onclick=function(){var p=$('shPlMenu')._pl;closeSheet('shPlMenu');if(!p)return;
  askConfirm(t('askDel'),t('askDelPl').replace('{p}',p.name),function(){
   var i=S.pls.indexOf(p),old=S.pls.splice(i,1)[0];
   if(S.curPl===p)closePl();save();paint({tabs:1,list:1});
   toast(t('deleted'),'',function(){S.pls.splice(Math.min(i,S.pls.length),0,old);save();paint({tabs:1,list:1})})})};

 $('setTabs').onclick=function(e){var b=e.target.closest('[data-p]');if(b){setTab(b.dataset.p);hap()}};
 $('thGrid').onclick=function(e){var b=e.target.closest('[data-th]');if(!b)return;
  S.theme=b.dataset.th;document.body.dataset.t=S.theme;save();paintSet();
  var s=cur();if(s){tint(s);var v=$('viz');v.dataset.k='';paintNP()}hap()};
 $('vizSeg').onclick=function(e){var b=e.target.closest('[data-v]');if(!b)return;
  S.viz=b.dataset.v;save();paintSet();var v=$('viz');v.dataset.k='';paintNP();hap()};
 $('langList').onclick=function(e){var b=e.target.closest('[data-l]');if(!b)return;
  S.lang=b.dataset.l;save();applyLang();syncLang(S.lang);hap('ok')};
 $('opTint').onclick=function(){S.tint=!S.tint;save();paintSet();var s=cur();if(s)tint(s);
  if(!S.tint){document.documentElement.style.removeProperty('--ac');document.documentElement.style.removeProperty('--ac3')}};
 $('opAnim').onclick=function(){S.anim=!S.anim;save();paintSet()};
 $('opCh').onclick=function(){var u='https://t.me/'+CH;if(TG&&TG.openTelegramLink)TG.openTelegramLink(u);else window.open(u,'_blank')};
 $('opBot').onclick=function(){var u='https://t.me/'+BOT;if(TG&&TG.openTelegramLink)TG.openTelegramLink(u);else window.open(u,'_blank')};

 document.querySelectorAll('.shx').forEach(function(b){b.onclick=function(){var s=b.closest('.sheet');if(s)closeSheet(s.id)}});
 $('scrim').onclick=function(){while(sheets.length)closeSheet(topSheet())};
 ['shSet','shSong','shQueue','shPick','shInput','shConfirm','shPlMenu','shLyr','shGame'].forEach(sheetDrag);
 bindSeek('npSeek');bindSeek('lyrSeek');

 document.addEventListener('keydown',function(e){
  if(e.target.tagName==='INPUT')return;
  if(e.code==='Space'){e.preventDefault();toggle()}
  else if(e.key==='Escape'){if(!goBack()&&TG)try{TG.close()}catch(x){}}});
 document.addEventListener('visibilitychange',function(){if(!document.hidden)syncLang()});
}
function plMenu(p){
 $('pmTitle').textContent=p.name;$('shPlMenu')._pl=p;
 $('pmPlay').querySelector('span').textContent=t('playAll');
 $('pmShuf').querySelector('span').textContent=t('shuffle');
 $('pmRen').querySelector('span').textContent=t('rename');
 $('pmDel').querySelector('span').textContent=t('del');
 openSheet('shPlMenu')}

function tgInit(){
 if(!TG)return;
 try{TG.ready();TG.expand();
  if(TG.disableVerticalSwipes)TG.disableVerticalSwipes();
  if(TG.setHeaderColor)TG.setHeaderColor('#0a0812');
  if(TG.setBackgroundColor)TG.setBackgroundColor('#0a0812');
  var vh=function(){var h=TG.viewportStableHeight||TG.viewportHeight;if(h)document.documentElement.style.setProperty('--vh',h+'px')};
  vh();TG.onEvent('viewportChanged',vh);
  TG.BackButton.onClick(function(){if(!goBack())try{TG.close()}catch(e){}});
  if(!localStorage.getItem('grove7')){
   var lc=(TG.initDataUnsafe&&TG.initDataUnsafe.user&&TG.initDataUnsafe.user.language_code||'').slice(0,2);
   if(L[lc])S.lang=lc}
 }catch(e){}}

load();tgInit();
document.body.dataset.t=S.theme;
applyVol();bind();applyLang();
raf=requestAnimationFrame(loop);
loadGenres().then(function(){return loadSongs(true)}).then(syncLang);
if(cur()){S.dur=cur().dur||0;paintBar()}
</script></body></html>`;
}

// ── Main Fetch Entry ─────────────────────────────────────────────────────────

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    await ensureSchema(env);

    const mini = await handleMiniApp(request, url, env);
    if (mini) return mini;

    if (request.method !== 'POST') return new Response('Grove Music Bot is running 🟣', { status: 200 });

    // 🔒 Security Check
    const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET;
    const receivedSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (expectedSecret && receivedSecret !== expectedSecret) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const u = await request.json();

      if (u.widget_query) {
        ctx.waitUntil(handleWidgetQuery(u.widget_query, env));
        return new Response('OK');
      }
      if (u.callback_query) {
        ctx.waitUntil(handleCallbackQuery(u.callback_query, env, url.origin));
        return new Response('OK');
      }
      const m = u.message;
      if (!m) return new Response('OK');

      const chatId = m.chat.id, isAdmin = ADMIN_IDS.includes(chatId), st = await getState(chatId, env);

      if (isAdmin && st && st.state_type === 'awaiting_video_link' && m.text) {
        const mm = m.text.match(/\/(\d+)\/?$/);
        const t = T[await getUserLang(chatId, env)];
        if (!mm) { await tgApi('sendMessage', { chat_id: chatId, text: t.invalid_link_format }, env); return new Response('OK'); }
        const msgId = parseInt(mm[1], 10);
        const song = await env.MY_DB.prepare('SELECT artist,title FROM songs WHERE channel_msg_id=?').bind(msgId).first();
        if (!song) { await clearState(chatId, env); await tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db }, env); return new Response('OK'); }
        const pd = JSON.parse(st.payload), link = buildChannelLink(msgId);
        const caption = `#edit\n🎵 Music | <a href="${link}">${escapeHtml(song.artist + ' - ' + song.title)}</a>\n\n🖤 @${CHANNEL_USERNAME}`;
        const songKey = getSongKey(song.artist, song.title);
        const kb = channelKeyboard(url.origin + '/app', songKey, false);
        const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation', param = pd.mediaType === 'video' ? 'video' : 'animation';
        await tgApi(method, { chat_id: chatId, [param]: pd.fileId, caption, parse_mode: 'HTML', reply_markup: sanitizeKeyboard(kb, false), reply_to_message_id: m.message_id }, env);
        const postId = Math.random().toString(36).slice(2, 8);
        await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId, JSON.stringify({ mediaType: pd.mediaType, fileId: pd.fileId, caption, inlineKeyboard: kb, targetMsgId: msgId, appUrl: url.origin + '/app' })).run();
        await clearState(chatId, env);
        await tgApi('sendMessage', {
          chat_id: chatId, text: t.post_channel, parse_mode: 'HTML',
          reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.send_now, { callback_data: 'pnow-' + postId }, 'success')], [btn(t.m15, { callback_data: 's15-' + postId }, 'primary'), btn(t.m30, { callback_data: 's30-' + postId }, 'primary')], [btn(t.h1, { callback_data: 's60-' + postId }, 'primary'), btn(t.h2, { callback_data: 's120-' + postId }, 'primary')], [btn(t.cancel, { callback_data: 'scancel-' + postId }, 'danger')]] }, false)
        }, env);
        return new Response('OK');
      }

      if (m.audio && isAdmin) {
        if (m.forward_from_chat && m.forward_from_message_id && st && st.state_type === 'bulkfix') {
          const isCh = m.forward_from_chat.username === CHANNEL_USERNAME || String(m.forward_from_chat.id) === String(CHANNEL_ID);
          if (isCh) {
            const t = T[await getUserLang(chatId, env)];
            const byF = await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE file_id=?').bind(m.audio.file_id).first();
            const matched = byF || await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) LIMIT 1').bind(m.audio.title || '', m.audio.performer || '').first();
            if (matched) {
              await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(m.forward_from_message_id, matched.rowid).run();
              await tgApi('sendMessage', { chat_id: chatId, text: t.bulkfix_updated + '\n' + escapeHtml(matched.artist) + ' - ' + escapeHtml(matched.title) + '\nmsg_id = ' + m.forward_from_message_id, parse_mode: 'HTML' }, env);
            } else await tgApi('sendMessage', { chat_id: chatId, text: t.bulkfix_notfound + '\n' + escapeHtml((m.audio.performer || '?') + ' - ' + (m.audio.title || '?')), parse_mode: 'HTML' }, env);
            return new Response('OK');
          }
        }
        if (st && st.state_type === 'version') {
          const p = JSON.parse(st.payload), label = m.audio.title || m.audio.file_name || 'New';
          const vId = 'v' + p.key.replace(/[^a-z0-9]/gi, '') + Math.random().toString(36).slice(2, 8);
          await env.MY_DB.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)').bind(vId, p.key, label, m.audio.file_id).run();
          const t = T[await getUserLang(chatId, env)];
          await tgApi('sendMessage', { chat_id: chatId, text: t.ver_recv, reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.done, { callback_data: 'donever-' + p.key }, 'success')], [btn(t.cancel_op, { callback_data: 'cancelver-' + p.key }, 'danger')]] }, false) }, env);
          return new Response('OK');
        }
        if (st && st.state_type === 'import') {
          const oid = (m.forward_from_chat && m.forward_from_chat.username === CHANNEL_USERNAME) ? m.forward_from_message_id : null;
          await saveSongToIndex(m.audio.file_id, m.audio.title || 'Unknown', m.audio.performer || 'Unknown', oid, env, m.audio.album || '', '');
          const t = T[await getUserLang(chatId, env)];
          await tgApi('sendMessage', { chat_id: chatId, text: t.imported }, env);
          return new Response('OK');
        }
        ctx.waitUntil(handleAudioMessage(m, url.origin, env));
        return new Response('OK');
      }

      if ((m.video || m.animation) && isAdmin) {
        if (st && ['version', 'import', 'bulkfix'].includes(st.state_type)) return new Response('OK');
        const mediaType = m.video ? 'video' : 'animation', fileId = m.video ? m.video.file_id : m.animation.file_id;
        await setState(chatId, 'awaiting_video_link', JSON.stringify({ fileId, mediaType }), env);
        const t = T[await getUserLang(chatId, env)];
        await tgApi('sendMessage', { chat_id: chatId, text: t.video_received }, env);
        return new Response('OK');
      }

      if (m.text) {
        ctx.waitUntil(handleTextCommand(m, env, ctx, url.origin));
        return new Response('OK');
      }
      return new Response('OK');
    } catch (e) {
      return new Response('Error: ' + e.message, { status: 500 });
    }
  },

  async scheduled(event, env, ctx) {
    await ensureSchema(env);
    const now = Date.now();
    try {
      const last = await env.MY_DB.prepare("SELECT value FROM settings WHERE key='last_backup'").first();
      if (now - (parseInt((last && last.value) || '0', 10) || 0) >= 86400000) {
        const songs = await env.MY_DB.prepare('SELECT rowid,* FROM songs ORDER BY rowid').all();
        const versions = await env.MY_DB.prepare('SELECT rowid,* FROM versions ORDER BY rowid').all();
        const backup = { date: new Date().toISOString(), songs_count: (songs.results || []).length, songs: songs.results || [], versions: versions.results || [] };
        const form = new FormData();
        form.append('chat_id', String(ADMIN_IDS[0]));
        form.append('document', new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), 'grove_backup_' + new Date().toISOString().slice(0, 10) + '.json');
        form.append('caption', '💾 Backup | ' + (songs.results || []).length + ' songs');
        const res = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/sendDocument', { method: 'POST', body: form });
        if (res.ok) await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('last_backup',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(now)).run();
      }
    } catch (e) {}

    const { results } = await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 10').bind(now).all();
    for (const row of results || []) {
      try { await publishPending(JSON.parse(row.data), env); } catch (e) {}
      try { await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run(); } catch (e) {}
    }
  }
};
