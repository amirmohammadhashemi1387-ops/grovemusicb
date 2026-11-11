// ============================================================================
// Grove Music Bot — v5.1 "Violet Room" (Fixed Security & AI Model)
// ============================================================================
// Required D1 binding: MY_DB
// Optional Workers AI binding: AI
//
// Set secrets before deploy:
//   wrangler secret put BOT_TOKEN
//   wrangler secret put APIFY_TOKENS
//   wrangler secret put LASTFM_API_KEY
//   wrangler secret put SPOTIFY_CLIENT_ID
//   wrangler secret put SPOTIFY_CLIENT_SECRET
//   wrangler secret put TELEGRAM_WEBHOOK_SECRET
//   wrangler secret put MEDIA_SIGNING_SECRET
//
// BotFather Mini App URL: https://<your-worker-domain>/app
// ============================================================================

const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const BOT_USERNAME = 'grovemusicbot';
const ADMIN_IDS = [1113439693, 8480671643];
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';
const DAILY_AI_LIMIT = 400;

const T = {
  fa: {
    welcome: '👋 به ربات موسیقی Grove خوش آمدید!\n\n🔍 نام آهنگ یا خواننده را بفرستید.\n\n📢 دستورات:\n▪️ /player - پخش موسیقی\n▪️ /app - مینی‌اپ\n▪️ /language - تغییر زبان\n\n🎧 ',
    lang_changed: '✅ فارسی', invalid_language: '❌ زبان انتخاب‌شده معتبر نیست.', private_only: '⚠️ این دستور فقط در گفت‌وگوی خصوصی کار می‌کند.', expired: 'درخواست منقضی شده است.', join_req: '⚠️ ابتدا عضو کانال شوید.', join_btn: '📢 عضویت در کانال',
    check_join: '✅ تأیید', joined: '✅ تأیید شد!', not_joined: '❌ عضو نشده‌اید!',
    search_btn: '🔍 جستجو', search_prompt: '🔍 نام آهنگ را بفرستید:', no_results: '❌ یافت نشد.',
    results: '🔍 نتایج: ', cancel: '❌ لغو', link_btn: '🎵 مشاهده در کانال', sent: '✅ ارسال شد!',
    post_channel: '📤 ارسال به کانال', send_now: '🚀 فوری', m15: '⏰ ۱۵ دقیقه', m30: '⏰ ۳۰ دقیقه',
    h1: '⏰ ۱ ساعت', h2: '⏰ ۲ ساعت', imported: '✅ اضافه شد',
    import_prompt: '📥 حالت ایمپورت فعال شد. آهنگ بفرستید و در آخر /done بزنید.', import_done: '✅ تمام شد.',
    other_versions: '🎵 سایر نسخه‌ها', add_version: '➕ افزودن نسخه', del_versions: '🗑 حذف',
    select_version: '🎵 نسخه را انتخاب کنید:', no_versions: '❌ نسخه دیگری نیست.',
    done: '✅ اتمام', cancel_op: '❌ لغو', close: '🔙 بستن', del_title: '🗑 حذف کن: ',
    all_del: '🗑 همه حذف شدند', del_prefix: '❌ ', ver_recv: '✅ نسخه دریافت شد. فایل بعدی:',
    send_files: '📥 فایل‌های دیگر را بفرستید.', now_playing: '🎶 Now Playing',
    artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'عضویت', myid: '🆔 آیدی:',
    rec_error: '⚠️ خطا:', not_found: '❌ شناسایی نشد.', bulkfix: '📦 حالت تعمیر لینک فعال شد.\n\nپست‌های کانال را فوروارد کنید.\nبرای پایان /done بزنید.',
    bulkfix_done: '✅ حالت تعمیر لینک بسته شد.', link_added: '✅ لینک ثبت شد.',
    bulkfix_updated: '✅ آپدیت شد', bulkfix_notfound: '⚠️ در دیتابیس پیدا نشد:', invalid_link: '❌ لینک نامعتبر.',
    not_found_name: '❌ پیدا نشد: ', db_status: '🗄 وضعیت دیتابیس', must_be_numbers: '❌ اعداد باید معتبر باشند.',
    row_not_found: '❌ ردیف پیدا نشد: ', updated: '✅ آپدیت شد:', no_rows: '❌ ردیفی یافت نشد: ',
    dedupe_start: '🔄 اصلاح تکراری‌ها...', dedupe_done: '✅ اصلاح تکراری تمام شد.',
    stats_title: '📊 آمار', stats_total: 'کل آهنگ‌ها:', stats_linked: 'دارای لینک:', stats_missing: 'فاقد لینک:',
    stats_top: 'برترین خواننده‌ها:', random_empty: '❌ آهنگی در دیتابیس نیست.',
    purge_start: '🧹 پاکسازی...', purge_done: '✅ پاکسازی تمام شد!',
    video_received: '🎬 ویدیو دریافت شد. لینک پست کانال را بفرستید.',
    song_not_found_db: '❌ آهنگ در دیتابیس پیدا نشد.', invalid_link_format: '❌ فرمت لینک اشتباه است.',
    app_btn: '🟣 باز کردن مینی‌اپ', usage_setmsg: '📝用法:\n/setmsg <rowid> <msg_id>',
    usage_addlink: '📝用法:\n/addlink <link> <song name>',
    usage_setgenre: '📝 روش استفاده:\n/setgenre <song name> | <genre>\nیا /setgenre #12 | Phonk'
  },
  en: {
    welcome: '👋 Welcome to Grove Music Bot!\n\n🔍 Send a song or artist name.\n\n📢 Commands:\n▪️ /player - Music widget\n▪️ /app - Mini App\n▪️ /language - Language\n\n🎧 ',
    lang_changed: '✅ English', invalid_language: '❌ Invalid language selection.', private_only: '⚠️ This command works only in private chat.', expired: 'This request has expired.', join_req: '⚠️ Join the channel first.', join_btn: '📢 Join Channel',
    check_join: '✅ Check', joined: '✅ Confirmed!', not_joined: '❌ Not joined!',
    search_btn: '🔍 Search', search_prompt: '🔍 Send song name:', no_results: '❌ Not found.',
    results: '🔍 Results: ', cancel: '❌ Cancel', link_btn: '🎵 View in Channel', sent: '✅ Sent!',
    post_channel: '📤 Post to Channel', send_now: '🚀 Now', m15: '⏰ 15 min', m30: '⏰ 30 min',
    h1: '⏰ 1 hour', h2: '⏰ 2 hours', imported: '✅ Added', import_prompt: '📥 Import mode. Send /done when finished.',
    import_done: '✅ Done.', other_versions: '🎵 Other Versions', add_version: '➕ Add Version',
    del_versions: '🗑 Delete', select_version: '🎵 Select version:', no_versions: '❌ No other versions.',
    done: '✅ Done', cancel_op: '❌ Cancel', close: '🔙 Close', del_title: '🗑 Delete: ',
    all_del: '🗑 All deleted', del_prefix: '❌ ', ver_recv: '✅ Version received. Next file:',
    send_files: '📥 Send more files.', now_playing: '🎶 Now Playing', artist: '👤 Artist:',
    title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:', genres: '🎼 Genres:',
    album_label: '💿 Album:', join_us: 'Join', myid: '🆔 ID:', rec_error: '⚠️ Error:',
    not_found: '❌ Not recognized.', bulkfix: '📦 Link Fix Mode.\n\nForward channel posts here.\nSend /done when finished.',
    bulkfix_done: '✅ Link Fix Mode closed.', link_added: '✅ Link added.', bulkfix_updated: '✅ Updated',
    bulkfix_notfound: '⚠️ Not found in DB:', invalid_link: '❌ Invalid link.', not_found_name: '❌ Not found: ',
    db_status: '🗄 DB Status', must_be_numbers: '❌ Numbers must be valid.', row_not_found: '❌ Row not found: ',
    updated: '✅ Updated:', no_rows: '❌ No rows matching: ', dedupe_start: '🔄 Fixing duplicates...',
    dedupe_done: '✅ Dedupe completed.', stats_title: '📊 Statistics', stats_total: 'Total songs:',
    stats_linked: 'With link:', stats_missing: 'Missing link:', stats_top: 'Top artists:',
    random_empty: '❌ No songs in DB.', purge_start: '🧹 Cleaning...', purge_done: '✅ Purge complete!',
    video_received: '🎬 Video received. Send the channel post link.', song_not_found_db: '❌ Song not found in DB.',
    invalid_link_format: '❌ Invalid link format.', app_btn: '🟣 Open Mini App',
    usage_setmsg: '📝 Usage:\n/setmsg <rowid> <msg_id>', usage_addlink: '📝 Usage:\n/addlink <link> <song name>',
    usage_setgenre: '📝 Usage:\n/setgenre <song name> | <genre>\nor /setgenre #12 | Phonk'
  },
  ru: {
    welcome: '👋 Добро пожаловать в Grove Music Bot!\n\n🔍 Отправьте название трека.\n\n📢 Команды:\n▪️ /player - Виджет\n▪️ /app - Мини-приложение\n▪️ /language - Язык\n\n🎧 ',
    lang_changed: '✅ Русский', invalid_language: '❌ Неверный выбор языка.', private_only: '⚠️ Команда доступна только в личном чате.', expired: 'Срок действия запроса истёк.', join_req: '⚠️ Сначала подпишитесь на канал.', join_btn: '📢 Подписаться',
    check_join: '✅ Проверить', joined: '✅ Подтверждено!', not_joined: '❌ Не подписаны!',
    search_btn: '🔍 Поиск', search_prompt: '🔍 Отправьте название:', no_results: '❌ Не найдено.',
    results: '🔍 Результаты: ', cancel: '❌ Отмена', link_btn: '🎵 Посмотреть', sent: '✅ Отправлено!',
    post_channel: '📤 Пост в канал', send_now: '🚀 Сейчас', m15: '⏰ 15 мин', m30: '⏰ 30 мин',
    h1: '⏰ 1 час', h2: '⏰ 2 часа', imported: '✅ Добавлено', import_prompt: '📥 Режим импорта. /done для завершения.',
    import_done: '✅ Готово.', other_versions: '🎵 Другие версии', add_version: '➕ Добавить',
    del_versions: '🗑 Удалить', select_version: '🎵 Выберите версию:', no_versions: '❌ Нет других версий.',
    done: '✅ Готово', cancel_op: '❌ Отмена', close: '🔙 Закрыть', del_title: '🗑 Удалить: ',
    all_del: '🗑 Всё удалено', del_prefix: '❌ ', ver_recv: '✅ Версия получена.', send_files: '📥.Send files.',
    now_playing: '🎶 Now Playing', artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:',
    lyrics: '📜 Lyrics:', genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'Подписаться',
    myid: '🆔 ID:', rec_error: '⚠️ Ошибка:', not_found: '❌ Не распознано.',
    bulkfix: '📦 Режим ссылок. Пересылайте посты канала. /done для завершения.', bulkfix_done: '✅ Готово.',
    link_added: '✅ Ссылка добавлена.', bulkfix_updated: '✅ Обновлено', bulkfix_notfound: '⚠️ Не найдено:',
    invalid_link: '❌ Неверная ссылка.', not_found_name: '❌ Не найдено: ', db_status: '🗄 Статус БД',
    must_be_numbers: '❌ Числа неверны.', row_not_found: '❌ Строка не найдена: ', updated: '✅ Обновлено:',
    no_rows: '❌ Нет строк: ', dedupe_start: '🔄 Исправление дублей...', dedupe_done: '✅ Готово.',
    stats_title: '📊 Статистика', stats_total: 'Всего треков:', stats_linked: 'Со ссылками:',
    stats_missing: 'Без ссылок:', stats_top: 'Топ исполнителей:', random_empty: '❌ Нет треков.',
    purge_start: '🧹 Очистка...', purge_done: '✅ Готово!', video_received: '🎬 Видео получено. Отправьте ссылку.',
    song_not_found_db: '❌ Трек не найден.', invalid_link_format: '❌ Неверный формат.', app_btn: '🟣 Открыть приложение',
    usage_setmsg: '📝 /setmsg <rowid> <msg_id>', usage_addlink: '📝 /addlink <link> <song name>',
    usage_setgenre: '📝 /setgenre <song> | <genre>'
  },
  ar: {
    welcome: '👋 مرحباً بك في Grove Music Bot!\n\n🔍 أرسل اسم الأغنية أو الفنان.\n\n📢 الأوامر:\n▪️ /player - مشغل\n▪️ /app - التطبيق\n▪️ /language - اللغة\n\n🎧 ',
    lang_changed: '✅ العربية', invalid_language: '❌ اختيار اللغة غير صالح.', private_only: '⚠️ هذا الأمر يعمل في المحادثة الخاصة فقط.', expired: 'انتهت صلاحية الطلب.', join_req: '⚠️ انضم للقناة أولاً.', join_btn: '📢 انضم', check_join: '✅ تحقق',
    joined: '✅ تم!', not_joined: '❌ لم تنضم!', search_btn: '🔍 بحث', search_prompt: '🔍 أرسل الاسم:',
    no_results: '❌ لا يوجد.', results: '🔍 النتائج: ', cancel: '❌ إلغاء', link_btn: '🎵 عرض',
    sent: '✅ تم الإرسال!', post_channel: '📤 نشر', send_now: '🚀 الآن', m15: '⏰ 15 د', m30: '⏰ 30 د',
    h1: '⏰ ساعة', h2: '⏰ ساعتان', imported: '✅ تمت الإضافة', import_prompt: '📥 وضع الاستيراد. /done للإنهاء.',
    import_done: '✅ تم.', other_versions: '🎵 نسخ أخرى', add_version: '➕ إضافة', del_versions: '🗑 حذف',
    select_version: '🎵 اختر نسخة:', no_versions: '❌ لا توجد نسخ.', done: '✅ تم', cancel_op: '❌ إلغاء',
    close: '🔙 إغلاق', del_title: '🗑 حذف: ', all_del: '🗑 حُذف الكل', del_prefix: '❌ ',
    ver_recv: '✅ تم استلام النسخة.', send_files: '📥 أرسل المزيد.', now_playing: '🎶 Now Playing',
    artist: '👤 Artist:', title: '🎵 Title:', released: '📅 Released:', lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:', album_label: '💿 Album:', join_us: 'انضم', myid: '🆔 ID:', rec_error: '⚠️ خطأ:',
    not_found: '❌ لم يتم التعرف.', bulkfix: '📦 وضع الروابط. أعد توجيه منشورات القناة. /done للإنهاء.',
    bulkfix_done: '✅ تم.', link_added: '✅ أضيف الرابط.', bulkfix_updated: '✅ تم التحديث',
    bulkfix_notfound: '⚠️ غير موجود:', invalid_link: '❌ رابط غير صالح.', not_found_name: '❌ غير موجود: ',
    db_status: '🗄 حالة القاعدة', must_be_numbers: '❌ أرقام غير صالحة.', row_not_found: '❌ لم يوجد الصف: ',
    updated: '✅ تم التحديث:', no_rows: '❌ لا صفوف: ', dedupe_start: '🔄 إصلاح التكرار...',
    dedupe_done: '✅ تم.', stats_title: '📊 إحصائيات', stats_total: 'إجمالي الأغاني:', stats_linked: 'بروابط:',
    stats_missing: 'بدون روابط:', stats_top: 'أبرز الفنانين:', random_empty: '❌ لا أغاني.',
    purge_start: '🧹 تنظيف...', purge_done: '✅ تم!', video_received: '🎬 تم استلام الفيديو. أرسل الرابط.',
    song_not_found_db: '❌ الأغنية غير موجودة.', invalid_link_format: '❌ تنسيق غير صالح.',
    app_btn: '🟣 افتح التطبيق', usage_setmsg: '📝 /setmsg <rowid> <msg_id>',
    usage_addlink: '📝 /addlink <link> <song name>', usage_setgenre: '📝 /setgenre <song> | <genre>'
  }
};

// ---------------------------------------------------------------------------
// Core helpers
// ---------------------------------------------------------------------------
function getTexts(lang) { return Object.assign({}, T.en, T[lang] || T.fa); }
function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function buildChannelLink(msgId) { return 'https://t.me/' + CHANNEL_USERNAME + '/' + msgId; }
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
async function tgApi(method, params, env) {
  if (!env.BOT_TOKEN) throw new Error('BOT_TOKEN secret is missing');
  const res = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params)
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description || 'Telegram API error');
  return data;
}
let schemaReadyPromise = null;
async function ensureSchema(env) {
  if (schemaReadyPromise) return schemaReadyPromise;
  schemaReadyPromise = (async () => {
  const qs = [
    `CREATE TABLE IF NOT EXISTS songs (file_id TEXT PRIMARY KEY, title TEXT, artist TEXT, channel_msg_id INTEGER, album TEXT, genre TEXT)`,
    `CREATE TABLE IF NOT EXISTS versions (version_id TEXT PRIMARY KEY, song_key TEXT, label TEXT, file_id TEXT)`,
    `CREATE TABLE IF NOT EXISTS user_states (chat_id INTEGER PRIMARY KEY, lang TEXT DEFAULT 'fa', state_type TEXT, payload TEXT)`,
    `CREATE TABLE IF NOT EXISTS pending_posts (post_id TEXT PRIMARY KEY, data TEXT)`,
    `CREATE TABLE IF NOT EXISTS schedules (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id TEXT, target_time INTEGER, data TEXT)`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
    `CREATE TABLE IF NOT EXISTS autogenre_jobs (song_rowid INTEGER PRIMARY KEY, status TEXT DEFAULT 'done', attempts INTEGER DEFAULT 0, last_error TEXT, updated_at TEXT)`
  ];
  for (const q of qs) await env.MY_DB.prepare(q).run();
  // Migrate older user_states tables created by earlier bot versions.
  const userCols = await env.MY_DB.prepare('PRAGMA table_info(user_states)').all();
  const knownCols = new Set((userCols.results || []).map(c => c.name));
  if (!knownCols.has('lang')) await env.MY_DB.prepare("ALTER TABLE user_states ADD COLUMN lang TEXT DEFAULT 'fa'").run();
  if (!knownCols.has('state_type')) await env.MY_DB.prepare('ALTER TABLE user_states ADD COLUMN state_type TEXT').run();
  if (!knownCols.has('payload')) await env.MY_DB.prepare('ALTER TABLE user_states ADD COLUMN payload TEXT').run();
  })();
  try { return await schemaReadyPromise; } catch (e) { schemaReadyPromise = null; throw e; }
}
async function getUserLang(chatId, env) {
  const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
  return (r && r.lang) || 'fa';
}
async function setUserLang(chatId, lang, env) {
  await env.MY_DB.prepare('INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang').bind(chatId, lang).run();
}
async function getState(chatId, env) {
  return await env.MY_DB.prepare('SELECT state_type,payload FROM user_states WHERE chat_id=?').bind(chatId).first();
}
async function setState(chatId, type, payload, env) {
  await env.MY_DB.prepare('INSERT INTO user_states(chat_id,state_type,payload) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload').bind(chatId, type, payload || '').run();
}
async function clearState(chatId, env) {
  await env.MY_DB.prepare('UPDATE user_states SET state_type=NULL,payload=NULL WHERE chat_id=?').bind(chatId).run();
}
function getSongKey(artist, title) {
  const str = (String(artist || '') + ' ' + String(title || '')).toLowerCase().trim();
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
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
async function checkMembership(userId, env) {
  try {
    const r = await tgApi('getChatMember', { chat_id: CHANNEL_ID, user_id: userId }, env);
    return ['creator', 'administrator', 'member'].includes(r.result.status);
  } catch { return false; }
}
async function saveSongToIndex(fileId, title, artist, channelMsgId, env, album = '', genre = '') {
  const existing = await env.MY_DB.prepare('SELECT channel_msg_id,album,genre FROM songs WHERE file_id=?').bind(fileId).first();
  const albumToSave = String(album || '').trim() || (existing ? existing.album : '') || '';
  let genreToSave = String(genre || '').trim() || (existing ? existing.genre : '') || '';
  if (!genreToSave || genreToSave === 'Other') {
    const v = (artist + ' ' + title).toLowerCase();
    if (/phonk|drift/.test(v)) genreToSave = 'Phonk';
    else if (/funk|\bmc\b|\bdj\b|baile/.test(v)) genreToSave = 'Funk';
    else if (/pop/.test(v)) genreToSave = 'Pop';
    else if (/rock/.test(v)) genreToSave = 'Rock';
    else if (/rap|hip|trap/.test(v)) genreToSave = 'Hip-Hop';
    else if (/remix|edm|electro|house/.test(v)) genreToSave = 'Electronic';
    else genreToSave = 'Other';
  }
  if (existing) {
    const msg = channelMsgId > 0 ? channelMsgId : existing.channel_msg_id;
    await env.MY_DB.prepare('UPDATE songs SET title=?,artist=?,channel_msg_id=?,album=?,genre=? WHERE file_id=?').bind(title, artist, msg, albumToSave, genreToSave, fileId).run();
  } else {
    await env.MY_DB.prepare('INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre) VALUES(?,?,?,?,?,?)').bind(fileId, title, artist, channelMsgId || null, albumToSave, genreToSave).run();
  }
}

// ---------------------------------------------------------------------------
// Bot menus / search / versions
// ---------------------------------------------------------------------------
async function sendForceJoin(chatId, env) {
  const t = getTexts(await getUserLang(chatId, env));
  await tgApi('sendMessage', { chat_id: chatId, text: t.join_req, reply_markup: { inline_keyboard: [[{ text: t.join_btn, url: 'https://t.me/' + CHANNEL_USERNAME }], [{ text: t.check_join, callback_data: 'check_join' }]] } }, env);
}
async function sendLanguageMenu(chatId, env) {
  await tgApi('sendMessage', {
    chat_id: chatId, text: '🌐 Select your language / زبان خود را انتخاب کنید:',
    reply_markup: { inline_keyboard: [[{ text: '🇮🇷 فارسی', callback_data: 'setlang_fa' }, { text: '🇬🇧 English', callback_data: 'setlang_en' }], [{ text: '🇷🇺 Русский', callback_data: 'setlang_ru' }, { text: '🇸🇦 العربية', callback_data: 'setlang_ar' }]] }
  }, env);
}
async function sendWelcome(chatId, env, origin) {
  const t = getTexts(await getUserLang(chatId, env));
  await tgApi('sendMessage', {
    chat_id: chatId, text: t.welcome + CHANNEL_ID, parse_mode: 'HTML',
    reply_markup: { inline_keyboard: [[{ text: t.search_btn, callback_data: 'start_search' }], [{ text: t.app_btn, web_app: { url: origin + '/app?lang=' + encodeURIComponent(await getUserLang(chatId, env)) } }]] }
  }, env);
}
async function performSearch(chatId, query, env, t) {
  const q = String(query || '').slice(0, 60).toLowerCase().trim();
  if (!q) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 10').bind(q, q).all();
  if (!results?.length) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  await tgApi('sendMessage', {
    chat_id: chatId, text: t.results, reply_markup: { inline_keyboard: results.map(r => [{ text: '🎵 ' + r.artist + ' — ' + r.title, callback_data: 'find-' + r.id }]) }
  }, env);
}
async function sendVersionsToUser(chatId, songKey, env, lang) {
  const t = T[lang] || T.fa;
  const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(songKey).all();
  if (results?.length) {
    await tgApi('sendMessage', { chat_id: chatId, text: t.select_version, reply_markup: { inline_keyboard: results.map(v => [{ text: '🎵 ' + v.label, callback_data: 'get-' + v.id }]) } }, env);
  } else await tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
}
async function updateOriginalPost(chatId, state, env) {
  if (!state.origAudioMsgId) return;
  const t = getTexts(await getUserLang(chatId, env));
  const r = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(state.key).first();
  const hasV = r && r.c > 0;
  let kb = state.origKeyboard || { inline_keyboard: [] };
  if (kb.inline_keyboard) {
    kb.inline_keyboard = kb.inline_keyboard.filter(row => !row.some(b => (b.callback_data && /^(addver|manver)-/.test(b.callback_data)) || (b.url && b.url.includes('?start=ver_' + state.key))));
    if (hasV) kb.inline_keyboard.push([{ text: t.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + state.key }]);
    kb.inline_keyboard.push([{ text: t.add_version, callback_data: 'addver-' + state.key }]);
    if (hasV) kb.inline_keyboard.push([{ text: t.del_versions, callback_data: 'manver-' + state.key }]);
  }
  try { await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: state.origAudioMsgId, reply_markup: kb }, env); } catch {}
}

// ---------------------------------------------------------------------------
// Audio recognition + metadata enrichment
// ---------------------------------------------------------------------------
async function handleAudioMessage(message, origin, env) {
  const chatId = message.chat.id;
  const fileId = message.audio.file_id;
  const t = getTexts(await getUserLang(chatId, env));
  const tCap = T.en;
  try {
    let artist = message.audio.performer || 'Unknown Artist';
    let title = message.audio.title || 'Unknown Title';
    let album = message.audio.album || '';
    let releaseDate = '', lyrics = '', artworkUrl = null, rawGenres = [], song = null;
    let titleFromFile = false, artistFromFile = false;

    if (message.audio.file_name) {
      const fn = message.audio.file_name.replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
      if (title === 'Unknown Title') { title = fn; titleFromFile = true; }
      if (artist === 'Unknown Artist' && fn.includes(' - ')) {
        const p = fn.split(' - '); artist = p[0].trim(); title = p.slice(1).join(' - ').trim();
        artistFromFile = true; titleFromFile = true;
      }
    }
    artist = artist.replace(/\s+/g, ' ').trim();
    title = title.replace(/\s+/g, ' ').trim();
    album = String(album).replace(/\s+/g, ' ').trim();
    const dirtyArtist = artist;
    artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim();
    const wasDirty = dirtyArtist !== artist;
    const lowerCheck = (artist + ' ' + title).toLowerCase();
    if (/phonk|drift|aggrophonck/.test(lowerCheck)) rawGenres.push('phonk');
    if (/funk|baile|brazilian/.test(lowerCheck) || /^mc |^dj /.test(artist.toLowerCase())) rawGenres.push('funk');

    const reliableMeta = artist !== 'Unknown Artist' && !artistFromFile && title !== 'Unknown Title' && !titleFromFile && !wasDirty;
    if (!reliableMeta) {
      const publicAudioUrl = origin + '/audio/' + encodeURIComponent(fileId);
      const tokens = String(env.APIFY_TOKENS || env.APIFY_TOKEN || '').split(',').map(x => x.trim()).filter(Boolean);
      for (const token of tokens) {
        try {
          const r = await fetch('https://api.apify.com/v2/acts/' + APIFY_ACTOR + '/run-sync-get-dataset-items?token=' + encodeURIComponent(token) + '&timeout=120', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audioUrl: publicAudioUrl }), signal: AbortSignal.timeout(45000)
          });
          if (r.ok) { const items = await r.json(); song = items[0]; if (song?.title) break; }
        } catch {}
      }
      if (song?.title) {
        artist = song.artist || song.artist_name || song.subtitle || song.artists?.[0]?.name || artist;
        title = song.title || song.name || title;
        lyrics = song.lyrics || '';
        artworkUrl = song.albumArt || song.cover || song.image || null;
        album = song.album || album;
        if (Array.isArray(song.genre)) rawGenres.push(...song.genre);
        else if (song.genre) rawGenres.push(song.genre);
      } else if (artist === 'Unknown Artist' || title === 'Unknown Title') {
        return tgApi('sendMessage', { chat_id: chatId, text: t.not_found, reply_to_message_id: message.message_id }, env);
      }
    }

    if (!lyrics.trim()) {
      try {
        const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) });
        if (r.ok) { const d = await r.json(); if (d.lyrics) lyrics = d.lyrics.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
      } catch {}
    }

    if (!artworkUrl || !releaseDate || rawGenres.length < 6 || !album) {
      try {
        if (env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET) {
          const cred = btoa(env.SPOTIFY_CLIENT_ID + ':' + env.SPOTIFY_CLIENT_SECRET);
          const tr = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + cred }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(5000) });
          const td = await tr.json();
          if (td.access_token) {
            const sr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(artist + ' ' + title) + '&type=track&limit=1', { headers: { Authorization: 'Bearer ' + td.access_token }, signal: AbortSignal.timeout(5000) });
            const sd = await sr.json();
            const track = sd.tracks?.items?.[0];
            if (track) {
              releaseDate ||= track.album?.release_date || '';
              artworkUrl ||= track.album?.images?.[0]?.url || null;
              album ||= track.album?.name || '';
              const aid = track.artists?.[0]?.id;
              if (aid) {
                const ar = await fetch('https://api.spotify.com/v1/artists/' + aid, { headers: { Authorization: 'Bearer ' + td.access_token }, signal: AbortSignal.timeout(5000) });
                const ad = await ar.json();
                if (ad.genres) rawGenres.push(...ad.genres);
              }
            }
          }
        }
      } catch {}
    }

    if (!artworkUrl || !releaseDate || rawGenres.length < 6 || !album) {
      try {
        const r = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title), { signal: AbortSignal.timeout(5000) });
        const d = await r.json();
        if (d.data?.length) {
          const tr = await fetch('https://api.deezer.com/track/' + d.data[0].id, { signal: AbortSignal.timeout(5000) });
          const td = await tr.json();
          releaseDate ||= td.release_date && td.release_date !== '0000-00-00' ? td.release_date : '';
          artworkUrl ||= td.album?.cover_xl || null;
          album ||= td.album?.title || '';
          if (td.album?.id) {
            const ar = await fetch('https://api.deezer.com/album/' + td.album.id, { signal: AbortSignal.timeout(5000) });
            const ad = await ar.json();
            if (ad.genres?.data) rawGenres.push(...ad.genres.data.map(g => g.name));
          }
        }
      } catch {}
    }

    if (!artworkUrl || rawGenres.length < 6) {
      try {
        if (env.LASTFM_API_KEY) {
          const r = await fetch('https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key=' + encodeURIComponent(env.LASTFM_API_KEY) + '&artist=' + encodeURIComponent(artist) + '&format=json', { signal: AbortSignal.timeout(5000) });
          const d = await r.json();
          let tags = Array.isArray(d.toptags?.tag) ? d.toptags.tag : d.toptags?.tag ? [d.toptags.tag] : [];
          const bad = ['seen live', 'favorites', 'spotify', 'female vocalists', 'male vocalists', 'awesome', 'love', 'beautiful', 'party', 'usa', 'uk', 'american', 'british', 'canadian', 'album', 'single', 'track', 'songs', 'youtube', 'soundcloud', 'chill', 'summer', 'happy', 'sad', 'melancholy', 'greatest hits', 'best', 'cover', 'remix', 'live', 'top', 'favorite', 'good', 'cool', 'amazing', 'epic', 'classic', 'oldies', 'swag', 'experimental', 'underground', 'indie', '00s', '80s', '90s', '10s', '2020s'];
          tags.filter(x => x.name && x.name.length > 2 && !bad.includes(x.name.toLowerCase())).slice(0, 6).forEach(x => rawGenres.push(x.name));
        }
      } catch {}
    }

    if (!releaseDate || !artworkUrl || !album) {
      try {
        const r = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(artist + ' ' + title) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) });
        const d = await r.json();
        const track = d.results?.[0];
        if (track) {
          releaseDate ||= track.releaseDate ? track.releaseDate.split('T')[0] : '';
          artworkUrl ||= track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : null;
          album ||= track.collectionName || '';
          if (track.primaryGenreName) rawGenres.push(track.primaryGenreName);
        }
      } catch {}
    }

    if (!releaseDate) releaseDate = 'N/A';
    if (!rawGenres.length && /[\u0600-\u06FF]/.test(artist + ' ' + title)) rawGenres.push('Persian');

    if (env.AI) {
      try {
        // مدل به‌روزرسانی شده به 3.1
        const ai = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [
            { role: 'system', content: 'You are a music genre expert. Reply ONLY with a comma-separated list of 2 to 4 music genres. No explanations. If artist starts with MC or DJ, or contains Baile/Funk, output Brazilian Funk. If title contains Phonk/Drift, output Phonk.' },
            { role: 'user', content: `Artist: ${artist}, Title: ${title}` }
          ], temperature: 0.1, max_tokens: 30
        });
        if (ai?.response) String(ai.response).split(',').map(g => g.trim().replace(/^[-*\s]+/, '')).filter(g => g.length > 1 && g.length < 25).forEach(g => rawGenres.push(g));
      } catch {}
    }

    const uniqueGenres = [...new Set(rawGenres.map(g => {
      let s = String(g).trim(), l = s.toLowerCase();
      if (['electro', 'electro-pop'].includes(l)) return 'Electronic';
      if (['hip hop', 'hip-hop'].includes(l)) return 'Hip-Hop';
      if (['lo-fi', 'lofi'].includes(l)) return 'Lofi';
      if (['r &b', 'rnb'].includes(l)) return 'R&B';
      if (l === 'dance') return '';
      return s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }))].filter(Boolean);
    uniqueGenres.sort((a, b) => (/phonk|funk|drift/.test(b.toLowerCase()) ? 1 : 0) - (/phonk|funk|drift/.test(a.toLowerCase()) ? 1 : 0));
    const finalGenres = uniqueGenres.slice(0, 5);
    const genreToSave = finalGenres.join(', ');

    let tags = [];
    finalGenres.forEach(g => String(g).split(/[\/,]|\s+and\s+/i).forEach(p => {
      const c = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, '');
      if (c && c !== 'dance') tags.push('#' + c);
    }));
    if (uniqueGenres.some(g => /phonk/.test(g.toLowerCase())) && !tags.some(h => h.includes('phonk'))) tags.unshift('#phonk');
    if (uniqueGenres.some(g => /funk/.test(g.toLowerCase())) && !tags.some(h => h.includes('funk'))) tags.unshift('#funk');
    const hashtags = [...new Set(['#trend', ...tags])].slice(0, 6).join(' ¦ ');
    const sep = '━━━━━━━━━━━━━━━━━━━━';
    const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';
    const caption1 = `${tCap.now_playing}\n${sep}\n${tCap.artist} ${escapeHtml(artist)}\n${tCap.title} ${escapeHtml(title)}${albumLine}\n${tCap.released} ${escapeHtml(releaseDate)}\n${sep}\n🖤 @${CHANNEL_USERNAME}`;
    const lyricBlock = lyrics.trim() ? '\n' + tCap.lyrics + '\n' + escapeHtml(lyrics.slice(0, 450)) + '...\n\n' : '';
    const genreBlock = hashtags ? '\n' + tCap.genres + ' ' + hashtags + '\n\n' : '';
    const caption2 = lyricBlock + genreBlock + `🖤 @${CHANNEL_USERNAME}`;

    let firstMessageId = null;
    if (artworkUrl?.startsWith('http')) {
      const pr = await tgApi('sendPhoto', { chat_id: chatId, photo: artworkUrl, caption: caption1, parse_mode: 'HTML' }, env).catch(() => null);
      if (pr) firstMessageId = pr.result.message_id;
    }
    if (!firstMessageId) {
      const tr = await tgApi('sendMessage', { chat_id: chatId, text: caption1, parse_mode: 'HTML' }, env).catch(() => null);
      if (tr) firstMessageId = tr.result.message_id;
    }

    const songKey = getSongKey(artist, title);
    const baseKb = { inline_keyboard: [
      [{ text: 'Spotify', url: 'https://open.spotify.com/search/' + encodeURIComponent(artist + ' ' + title) }, { text: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(artist + ' ' + title) }],
      [{ text: 'Join', url: 'https://t.me/' + CHANNEL_USERNAME }]
    ] };
    const adminKb = JSON.parse(JSON.stringify(baseKb));
    const vr = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
    if (vr?.c > 0) adminKb.inline_keyboard.push([{ text: t.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey }]);
    adminKb.inline_keyboard.push([{ text: t.add_version, callback_data: 'addver-' + songKey }]);
    if (vr?.c > 0) adminKb.inline_keyboard.push([{ text: t.del_versions, callback_data: 'manver-' + songKey }]);

    const ap = { chat_id: chatId, audio: fileId, caption: caption2, parse_mode: 'HTML', reply_markup: adminKb };
    if (firstMessageId) ap.reply_to_message_id = firstMessageId;
    try { await tgApi('sendAudio', ap, env); } catch (e) {
      if (ap.reply_to_message_id) { delete ap.reply_to_message_id; await tgApi('sendAudio', ap, env); } else throw e;
    }

    const postId = Math.random().toString(36).slice(2, 8);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId, JSON.stringify({
      userChatId: chatId, fileId, caption1, caption2, artworkUrl, inlineKeyboard: baseKb, songKey, title, artist, album, genre: genreToSave, mediaType: 'audio'
    })).run();

    await tgApi('sendMessage', {
      chat_id: chatId, text: t.post_channel,
      reply_markup: { inline_keyboard: [[{ text: t.send_now, callback_data: 'pnow-' + postId }], [{ text: t.m15, callback_data: 's15-' + postId }, { text: t.m30, callback_data: 's30-' + postId }], [{ text: t.h1, callback_data: 's60-' + postId }, { text: t.h2, callback_data: 's120-' + postId }], [{ text: t.cancel, callback_data: 'scancel-' + postId }]] }
    }, env);
  } catch (err) {
    await tgApi('sendMessage', { chat_id: chatId, text: '⚠️ ' + err.message }, env).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Callback handler
// ---------------------------------------------------------------------------
async function handleCallbackQuery(q, env, origin) {
  const cbId = q.id, chatId = q.message.chat.id, msgId = q.message.message_id, data = q.data || '';
  try {
    const t = getTexts(await getUserLang(chatId, env));
    if (data === 'start_search') {
      await tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt, reply_markup: { inline_keyboard: [[{ text: t.cancel, callback_data: 'cancel_search' }]] } }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (data === 'cancel_search') {
      await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (data.startsWith('find-')) {
      const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE rowid=?').bind(Number(data.slice(5))).first();
      if (s) {
        const p = { chat_id: chatId, audio: s.file_id, caption: '🎵 ' + escapeHtml(s.artist) + ' — ' + escapeHtml(s.title), parse_mode: 'HTML' };
        if (s.channel_msg_id > 0) p.reply_markup = { inline_keyboard: [[{ text: t.link_btn, url: buildChannelLink(s.channel_msg_id) }]] };
        await tgApi('sendAudio', p, env);
      } else await tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (data.startsWith('setlang_')) {
      const lang = data.slice(8);
      if (!Object.prototype.hasOwnProperty.call(T, lang)) {
        await tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.invalid_language, show_alert: true }, env).catch(() => {});
        return;
      }
      await setUserLang(chatId, lang, env);
      await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: T[lang].lang_changed }, env);
      const st = await getState(chatId, env);
      if (st?.state_type === 'pending' && st.payload?.startsWith('ver_')) {
        await clearState(chatId, env);
        await sendVersionsToUser(chatId, st.payload.slice(4), env, lang);
      } else await sendWelcome(chatId, env, origin);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (data === 'check_join') {
      if (await checkMembership(chatId, env)) {
        await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
        await sendWelcome(chatId, env, origin);
        return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.joined }, env);
      }
      return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.not_joined, show_alert: true }, env);
    }

    if (!ADMIN_IDS.includes(chatId) && !data.startsWith('get-')) return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    const dash = data.indexOf('-'), action = dash >= 0 ? data.slice(0, dash) : data, uid = dash >= 0 ? data.slice(dash + 1) : '';

    if (action === 'get') {
      const v = await env.MY_DB.prepare('SELECT * FROM versions WHERE rowid=?').bind(Number(uid)).first();
      if (v) await tgApi('sendAudio', { chat_id: chatId, audio: v.file_id, caption: '🔊 ' + v.label }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (action === 'closedel') {
      await clearState(chatId, env);
      await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (action === 'manver') {
      const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(uid).all();
      if (!results?.length) return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.no_versions, show_alert: true }, env);
      await setState(chatId, 'manver_panel', JSON.stringify({ songKey: uid, audioMsgId: msgId, originalKeyboard: q.message.reply_markup }), env);
      const kb = results.map(v => [{ text: t.del_prefix + v.label, callback_data: 'delver-' + v.id }]);
      kb.push([{ text: t.close, callback_data: 'closedel-x' }]);
      await tgApi('sendMessage', { chat_id: chatId, text: t.del_title, reply_markup: { inline_keyboard: kb } }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (action === 'delver') {
      const v = await env.MY_DB.prepare('SELECT song_key FROM versions WHERE rowid=?').bind(Number(uid)).first();
      await env.MY_DB.prepare('DELETE FROM versions WHERE rowid=?').bind(Number(uid)).run();
      if (v?.song_key) {
        const st = await getState(chatId, env);
        if (st?.state_type === 'manver_panel') {
          const p = JSON.parse(st.payload);
          if (p.songKey === v.song_key) await updateOriginalPost(chatId, { key: p.songKey, origAudioMsgId: p.audioMsgId, origKeyboard: p.originalKeyboard }, env);
        }
      }
      let kb = q.message.reply_markup?.inline_keyboard || [];
      kb = kb.filter(row => !row.some(b => b.callback_data === data));
      if (kb.length === 1 && kb[0][0].callback_data === 'closedel-x') {
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.all_del }, env);
        await clearState(chatId, env);
      } else await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: kb } }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (action === 'cancelver') {
      const st = await getState(chatId, env);
      if (st?.state_type === 'version') {
        const p = JSON.parse(st.payload);
        await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(p.key).run();
        await updateOriginalPost(chatId, p, env);
      }
      await clearState(chatId, env);
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.cancel_op }, env);
    }
    if (action === 'donever') {
      const st = await getState(chatId, env);
      if (st?.state_type === 'version') { const p = JSON.parse(st.payload); await clearState(chatId, env); await updateOriginalPost(chatId, p, env); }
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.done }, env);
    }
    if (action === 'addver') {
      await setState(chatId, 'version', JSON.stringify({ key: uid, origAudioMsgId: msgId, origKeyboard: q.message.reply_markup }), env);
      await tgApi('sendMessage', { chat_id: chatId, text: t.send_files }, env);
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
    if (action === 'pnow') {
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (!row) return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.expired, show_alert: true }, env);
      await publishPending(JSON.parse(row.data), env);
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.sent }, env);
    }
    if (action === 'scancel') {
      await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }, env).catch(() => {});
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
      return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.cancel }, env);
    }
    if (/^s\d+$/.test(action)) {
      const min = parseInt(action.slice(1), 10);
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (row) {
        await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(uid, Date.now() + min * 60000, row.data).run();
        await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: '✅ ' + min + ' min' }, env);
      }
      return tgApi('answerCallbackQuery', { callback_query_id: cbId }, env);
    }
  } catch (err) {
    await tgApi('answerCallbackQuery', { callback_query_id: cbId, text: '⚠️ ' + err.message, show_alert: true }, env).catch(() => {});
  }
}

async function publishPending(pd, env) {
  if (pd.mediaType === 'video' || pd.mediaType === 'animation') {
    const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation';
    const param = pd.mediaType === 'video' ? 'video' : 'animation';
    const ap = { chat_id: CHANNEL_ID, [param]: pd.fileId, caption: pd.caption, parse_mode: 'HTML', reply_markup: pd.inlineKeyboard };
    if (pd.targetMsgId) ap.reply_to_message_id = pd.targetMsgId;
    return tgApi(method, ap, env);
  }
  const kb = JSON.parse(JSON.stringify(pd.inlineKeyboard || { inline_keyboard: [] }));
  const vr = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(pd.songKey).first();
  if (vr?.c > 0) kb.inline_keyboard.push([{ text: T.en.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + pd.songKey }]);
  let pMsgId = null;
  if (pd.artworkUrl) {
    const p = await tgApi('sendPhoto', { chat_id: CHANNEL_ID, photo: pd.artworkUrl, caption: pd.caption1, parse_mode: 'HTML' }, env).catch(() => null);
    if (p) pMsgId = p.result.message_id;
  } else {
    const p = await tgApi('sendMessage', { chat_id: CHANNEL_ID, text: pd.caption1, parse_mode: 'HTML' }, env).catch(() => null);
    if (p) pMsgId = p.result.message_id;
  }
  const ap = { chat_id: CHANNEL_ID, audio: pd.fileId, caption: pd.caption2, parse_mode: 'HTML', reply_markup: kb };
  if (pMsgId) ap.reply_to_message_id = pMsgId;
  const ar = await tgApi('sendAudio', ap, env);
  await saveSongToIndex(pd.fileId, pd.title, pd.artist, ar.result.message_id, env, pd.album, pd.genre);
}

// ---------------------------------------------------------------------------
// Widget
// ---------------------------------------------------------------------------
function buildWidgetHTML(lang) {
  const rtl = lang === 'fa' || lang === 'ar';
  const L = { fa: { random: '🎲 تصادفی', all: 'همه', search: 'نام آهنگ…', loading: 'در حال بارگذاری…', empty: 'چیزی نیست', help:'راهنما',helpTitle:'راهنمای استفاده',step1:'۱. مینی‌اپ را باز کنید.',step2:'۲. یک آهنگ انتخاب کنید.',step3:'۳. گزینه «اجرای بازی» را بزنید.',back:'بازگشت' }, en: { random: '🎲 Random', all: 'All', search: 'Song name…', loading: 'Loading…', empty: 'Nothing here',help:'Help',helpTitle:'How to use Grove',step1:'1. Open the Mini App.',step2:'2. Select a song.',step3:'3. Press “Run Game”.',back:'Back' }, ru: { random: '🎲 Случайный', all: 'Все', search: 'Название…', loading: 'Загрузка…', empty: 'Пусто',help:'Помощь',helpTitle:'Как пользоваться',step1:'1. Откройте мини-приложение.',step2:'2. Выберите песню.',step3:'3. Нажмите «Запустить игру».',back:'Назад' }, ar: { random: '🎲 عشوائي', all: 'الكل', search: 'اسم الأغنية…', loading: 'جارٍ التحميل…', empty: 'لا يوجد',help:'مساعدة',helpTitle:'طريقة الاستخدام',step1:'١. افتح التطبيق المصغر.',step2:'٢. اختر أغنية.',step3:'٣. اضغط «تشغيل اللعبة».',back:'رجوع' } }[lang] || T.en;
  return String.raw`<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
:root{--bg:#0b0713;--s:#171026;--s2:#1e1533;--l:#322650;--t:#f3eefc;--m:#b3a6cc;--a:#a855f7;--a2:#e879f9;--c:#22d3ee}
*{box-sizing:border-box;margin:0}body{font-family:system-ui,'Segoe UI',Tahoma,sans-serif;background:radial-gradient(120% 100% at 50% 0,#1a0f2e,var(--bg));color:var(--t);padding:12px;min-height:100vh}
.head{display:flex;align-items:center;gap:8px;margin-bottom:10px}.logo{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--a2),var(--a));display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff}.title{font-weight:900;letter-spacing:.12em;font-size:13px}.sp{flex:1}
button{font:inherit;color:inherit;border:1px solid var(--l);background:var(--s);border-radius:10px;padding:8px 10px;cursor:pointer}button.p{background:linear-gradient(115deg,var(--a2),var(--a));border:0;color:#fff;font-weight:800}
.row{display:flex;gap:6px;margin-bottom:8px}.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}.chip{white-space:nowrap;font-size:11px;padding:6px 10px}.chip.on{border-color:var(--a2);color:var(--a2)}
input{flex:1;min-width:0;background:var(--s);border:1px solid var(--l);border-radius:10px;padding:9px 10px;color:var(--t);outline:none;font-size:12px}
#list{display:flex;flex-direction:column;gap:6px;margin-top:8px;min-height:120px}.song{display:flex;align-items:center;gap:8px;background:var(--s);border:1px solid var(--l);border-radius:12px;padding:8px}.song .i{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,var(--a),var(--c));display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;flex:none}.song .m{flex:1;min-width:0}.song b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.song small{color:var(--m);font-size:10.5px}.song button{padding:6px 9px}
.foot{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;font-size:11px;color:var(--m)}.state{text-align:center;color:var(--m);font-size:12px;padding:28px 0}
</style></head><body>
<div class="head"><div class="logo">G</div><div class="title">GROVE</div><div class="sp"></div><button id="helpBtn">${L.help}</button><button class="p" id="rnd">${L.random}</button></div>
<div id="mainPage"><div class="row"><input id="q" placeholder="${L.search}"><button id="go">🔍</button></div>
<div class="chips" id="chips"></div><div id="list"><div class="state">${L.loading}</div></div>
<div class="foot"><button id="prev">‹</button><span id="pg">1 / 1</span><button id="next">›</button></div></div>
<div id="helpPage" hidden><h3 style="margin:12px 0">${L.helpTitle}</h3><p style="line-height:1.8">${L.step1}<br>${L.step2}<br>${L.step3}</p><button id="backBtn" class="p" style="margin-top:16px">← ${L.back}</button></div>
<script>
var L=${JSON.stringify(L)};var page=0,pages=1,genre='All',q='';
function req(o){try{return Promise.resolve(TelegramWidget.request(JSON.stringify(o))).then(function(d){return typeof d==='string'?JSON.parse(d):d;});}catch(e){return Promise.resolve({});}}
function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function load(){document.getElementById('list').innerHTML='<div class="state">'+L.loading+'</div>';req({action:'list_by_genre',genre:genre,page:page,q:q}).then(function(d){pages=d.total_pages||1;document.getElementById('pg').textContent=(page+1)+' / '+pages;var s=d.songs||[];document.getElementById('list').innerHTML=s.length?s.map(function(x){return '<div class="song"><div class="i">'+esc((x.title||'?')[0])+'</div><div class="m"><b>'+esc(x.title)+'</b><small>'+esc(x.artist)+'</small></div><button data-id="'+x.song_id+'">▶</button></div>';}).join(''):'<div class="state">'+L.empty+'</div>';});}
req({action:'genre_stats'}).then(function(d){var g=d.genres||{};var h='<button class="chip on" data-g="All">'+L.all+'</button>';Object.keys(g).forEach(function(k){h+='<button class="chip" data-g="'+esc(k)+'">'+esc(k)+' '+g[k]+'</button>';});document.getElementById('chips').innerHTML=h;load();});
document.getElementById('helpBtn').onclick=function(){document.getElementById('mainPage').hidden=true;document.getElementById('helpPage').hidden=false;document.getElementById('rnd').hidden=true;};
document.getElementById('backBtn').onclick=function(){document.getElementById('helpPage').hidden=true;document.getElementById('mainPage').hidden=false;document.getElementById('rnd').hidden=false;};
document.getElementById('chips').onclick=function(e){var b=e.target.closest('[data-g]');if(!b)return;genre=b.dataset.g;page=0;document.querySelectorAll('.chip').forEach(function(c){c.classList.toggle('on',c===b);});load();};
document.getElementById('list').onclick=function(e){var b=e.target.closest('[data-id]');if(b)req({action:'play',id:Number(b.dataset.id)});};
document.getElementById('rnd').onclick=function(){req({action:'random'});};
document.getElementById('go').onclick=function(){q=document.getElementById('q').value.slice(0,24);page=0;load();};
document.getElementById('q').onkeydown=function(e){if(e.key==='Enter')document.getElementById('go').click();};
document.getElementById('prev').onclick=function(){if(page>0){page--;load();}};
document.getElementById('next').onclick=function(){if(page<pages-1){page++;load();}};
</script></body></html>`;
}

async function handleWidgetQuery(wq, env) {
  let d = {};
  try { d = JSON.parse(wq.data || '{}'); } catch {}
  const chatId = wq.from?.id;
  const answer = data => tgApi('answerWidgetQuery', { widget_query_id: wq.id, data: JSON.stringify(data) }, env).catch(() => {});
  try {
    if (d.action === 'random') {
      await answer({ ok: true });
      const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
      if (s && chatId) await sendSongToChat(chatId, s, env);
      return;
    }
    if (d.action === 'genre_stats') {
      const e = genreCaseSql('genre');
      const total = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL').first();
      const { results } = await env.MY_DB.prepare(`SELECT COALESCE(${e},'Other') AS g,COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL GROUP BY g ORDER BY c DESC`).all();
      const genres = {};
      (results || []).forEach(r => { genres[r.g] = r.c; });
      return answer({ total: total?.c || 0, genres });
    }
    if (d.action === 'list_by_genre') {
      const page = Math.max(0, Number(d.page) || 0), limit = 5;
      const genre = String(d.genre || 'All').slice(0, 40);
      const q = String(d.q || '').toLowerCase().trim().slice(0, 40);
      const where = ['file_id IS NOT NULL'], binds = [];
      if (genre !== 'All') { where.push(`COALESCE(${genreCaseSql('genre')},'Other')=?`); binds.push(genre); }
      if (q) { where.push('(instr(lower(title),?)>0 OR instr(lower(artist),?)>0)'); binds.push(q, q); }
      const clause = where.join(' AND ');
      const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE ' + clause).bind(...binds).first();
      const totalPages = Math.max(1, Math.ceil((c?.c || 0) / limit));
      const safePage = Math.min(page, totalPages - 1);
      const { results } = await env.MY_DB.prepare('SELECT rowid AS song_id,title,artist FROM songs WHERE ' + clause + ' ORDER BY lower(title) LIMIT ? OFFSET ?').bind(...binds, limit, safePage * limit).all();
      return answer({ songs: results || [], total_pages: totalPages, page: safePage });
    }
    if (d.action === 'play') {
      await answer({ ok: true });
      const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE rowid=?').bind(Number(d.id)).first();
      if (s && chatId) await sendSongToChat(chatId, s, env);
      return;
    }
    await answer({ ok: false });
  } catch { await answer({ ok: false }); }
}
async function sendSongToChat(chatId, s, env) {
  const t = getTexts(await getUserLang(chatId, env));
  const p = { chat_id: chatId, audio: s.file_id, title: s.title, performer: s.artist, caption: '🎵 ' + escapeHtml(s.artist) + ' — ' + escapeHtml(s.title) + '\n\n🟣 @' + CHANNEL_USERNAME, parse_mode: 'HTML' };
  if (s.channel_msg_id > 0) p.reply_markup = { inline_keyboard: [[{ text: t.link_btn, url: buildChannelLink(s.channel_msg_id) }]] };
  await tgApi('sendAudio', p, env);
}

// ---------------------------------------------------------------------------
// Mini App API
// ---------------------------------------------------------------------------
async function verifyMiniAppAuth(initData, env) {
  if (!initData || typeof initData !== 'string' || !env.BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const pairs = [...params.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const enc = new TextEncoder();
  const km = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const secret = await crypto.subtle.sign('HMAC', km, enc.encode(env.BOT_TOKEN));
  const dk = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', dk, enc.encode(pairs)));
  const calc = [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
  if (calc.length !== hash.length) return null;
  let diff = 0;
  for (let i = 0; i < calc.length; i++) diff |= calc.charCodeAt(i) ^ hash.toLowerCase().charCodeAt(i);
  if (diff) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
  try { const u = JSON.parse(params.get('user') || 'null'); return u && Number.isSafeInteger(Number(u.id)) ? u : null; } catch { return null; }
}

async function handleMiniApp(request, url, env) {
  const path = url.pathname;
  if (path === '/app' || path === '/app/') {
    return new Response(buildMiniAppHTML(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  }
  if (!path.startsWith('/api/app/')) return null;
  const bucket = `COALESCE(${genreCaseSql('genre')},'Other')`;
  const cols = `rowid AS id,title,artist,album,genre,channel_msg_id,${bucket} AS bucket`;
  try {
    if (path === '/api/app/genres' && request.method === 'GET') {
      const total = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL').first();
      const { results } = await env.MY_DB.prepare(`SELECT ${bucket} AS name,COUNT(*) AS count FROM songs WHERE file_id IS NOT NULL GROUP BY ${bucket} ORDER BY count DESC,name`).all();
      return json({ total: total?.c || 0, genres: results || [] });
    }
    if (path === '/api/app/songs' && request.method === 'GET') {
      const genre = (url.searchParams.get('genre') || 'All').slice(0, 60);
      const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
      const sort = (url.searchParams.get('sort') || 'title').slice(0, 10);
      const page = Math.max(0, parseInt(url.searchParams.get('page') || '0', 10) || 0);
      const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
      const order = ({ title: 'lower(title)', artist: 'lower(artist)', newest: 'rowid DESC' })[sort] || 'lower(title)';
      const where = ['file_id IS NOT NULL'], binds = [];
      if (genre !== 'All') { where.push(bucket + '=?'); binds.push(genre); }
      if (q) { const like = '%' + q.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%'; where.push("(lower(title) LIKE ? ESCAPE '\\' OR lower(artist) LIKE ? ESCAPE '\\')"); binds.push(like, like); }
      const clause = where.join(' AND ');
      const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE ' + clause).bind(...binds).first();
      const total = c?.c || 0, pages = Math.max(1, Math.ceil(total / limit)), safePage = Math.min(page, pages - 1);
      const { results } = await env.MY_DB.prepare(`SELECT ${cols} FROM songs WHERE ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...binds, limit, safePage * limit).all();
      return json({ total, total_pages: pages, page: safePage, songs: results || [] });
    }
    if (path === '/api/app/random' && request.method === 'GET') {
      const s = await env.MY_DB.prepare(`SELECT ${cols} FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1`).first();
      return json({ song: s || null });
    }
    if (path === '/api/app/song' && request.method === 'GET') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) return json({ error: 'Invalid id' }, 400);
      const s = await env.MY_DB.prepare(`SELECT ${cols},file_id FROM songs WHERE rowid=?`).bind(id).first();
      return s ? json({ song: s }) : json({ error: 'Not found' }, 404);
    }
    if (path === '/api/app/versions' && request.method === 'GET') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) return json({ versions: [] });
      const s = await env.MY_DB.prepare('SELECT artist,title FROM songs WHERE rowid=?').bind(id).first();
      if (!s) return json({ versions: [] });
      const { results } = await env.MY_DB.prepare('SELECT rowid AS id,label,file_id FROM versions WHERE song_key=? ORDER BY rowid').bind(getSongKey(s.artist, s.title)).all();
      return json({ versions: results || [] });
    }
    if (path === '/api/app/send' && request.method === 'POST') {
      const body = await request.json().catch(() => null);
      const user = await verifyMiniAppAuth(body?.initData, env);
      if (!user) return json({ ok: false, error: 'Unauthorized' }, 401);
      let fileId, caption, channelMsgId = null;
      if (body.version_id != null) {
        const v = await env.MY_DB.prepare('SELECT label,file_id FROM versions WHERE rowid=?').bind(Number(body.version_id)).first();
        if (!v?.file_id) return json({ ok: false, error: 'Not found' }, 404);
        fileId = v.file_id; caption = '🎵 <b>' + escapeHtml(v.label || 'Version') + '</b>\n\n🟣 @' + CHANNEL_USERNAME;
      } else {
        const s = await env.MY_DB.prepare('SELECT title,artist,file_id,channel_msg_id FROM songs WHERE rowid=?').bind(Number(body.id)).first();
        if (!s?.file_id) return json({ ok: false, error: 'Not found' }, 404);
        fileId = s.file_id; channelMsgId = s.channel_msg_id;
        caption = '🎵 <b>' + escapeHtml(s.artist) + '</b> — ' + escapeHtml(s.title) + '\n\n🟣 @' + CHANNEL_USERNAME;
      }
      const p = { chat_id: user.id, audio: fileId, caption, parse_mode: 'HTML' };
      if (channelMsgId > 0) p.reply_markup = { inline_keyboard: [[{ text: '🎵 View in Channel', url: buildChannelLink(channelMsgId) }]] };
      await tgApi('sendAudio', p, env);
      return json({ ok: true });
    }
    return json({ error: 'Not found' }, 404);
  } catch (e) {
    return json({ error: 'Request failed', detail: e.message }, 500);
  }
}

// ---------------------------------------------------------------------------
// Mini App HTML — Violet Room
// ---------------------------------------------------------------------------
function buildMiniAppHTML() {
  return String.raw`<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#0b0713"><title>Grove — Violet Room</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Vazirmatn:wght@300;400;500;700;900&display=swap" rel="stylesheet">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{--bg:#0b0713;--s:#171026;--s2:#1e1533;--o:#241a3d;--l:#322650;--l2:#453469;--t:#f3eefc;--m:#b3a6cc;--f:#7d6f99;--a:#a855f7;--a2:#7c3aed;--a3:#e879f9;--c:#22d3ee;--pink:#fb7185;--amber:#fbbf24;--ok:#34d399;--warn:#fbbf24;--bad:#fb7185;--info:#38bdf8;--vh:100dvh;--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--ph:0px;--disp:'Unbounded','Vazirmatn',system-ui;--body:'Vazirmatn',system-ui}
body[data-accent=fuchsia]{--a:#e879f9;--a2:#c026d3;--a3:#fb7185}body[data-accent=indigo]{--a:#818cf8;--a2:#4f46e5;--a3:#22d3ee}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}html{scrollbar-color:var(--l2) transparent;scrollbar-width:thin}body{font-family:var(--body);background:var(--bg);color:var(--t);min-height:var(--vh);overflow-x:hidden;line-height:1.55;padding-bottom:calc(var(--ph) + var(--sab) + 20px)}body.has-player{--ph:72px}
::-webkit-scrollbar{width:7px;height:7px}::-webkit-scrollbar-thumb{background:var(--l2);border-radius:8px}::-webkit-scrollbar-thumb:hover{background:var(--a2)}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}input,select{font:inherit;color:inherit}.ic{width:19px;height:19px;flex:none}.ic.sm{width:15px;height:15px}.ic.lg{width:26px;height:26px}
#bg{position:fixed;inset:0;z-index:-2;background:radial-gradient(120% 90% at 50% -10%,#1a0f2e,var(--bg) 55%)}#bg i{position:absolute;border-radius:50%;filter:blur(74px);opacity:.3}#bg .b1{width:54vmax;height:54vmax;left:-20vmax;top:-24vmax;background:radial-gradient(circle,var(--a2),transparent 65%);animation:d1 26s ease-in-out infinite alternate}#bg .b2{width:46vmax;height:46vmax;right:-18vmax;top:4vmax;background:radial-gradient(circle,var(--a3),transparent 65%);animation:d2 31s ease-in-out infinite alternate}#bg .b3{width:34vmax;height:34vmax;left:20vw;bottom:-20vmax;background:radial-gradient(circle,var(--c),transparent 65%);opacity:.13;animation:d1 37s ease-in-out infinite alternate-reverse}@keyframes d1{to{transform:translate(9vmax,7vmax) scale(1.12)}}@keyframes d2{to{transform:translate(-8vmax,-6vmax) scale(.92)}}
#grain{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.06;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")}
#top{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:8px;padding:calc(var(--sat) + 10px) 14px 10px;background:rgba(11,7,19,.78);backdrop-filter:blur(16px);border-bottom:1px solid var(--l)}.logo{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--a3),var(--a2));display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;color:#fff;box-shadow:0 0 22px rgba(168,85,247,.4)}.wm{font-family:var(--disp);font-weight:900;font-size:15px;letter-spacing:.14em;background:linear-gradient(100deg,var(--a3),var(--a),var(--c));-webkit-background-clip:text;background-clip:text;color:transparent}.wm small{display:block;font-family:var(--body);font-size:8.5px;letter-spacing:.3em;color:var(--f);-webkit-text-fill-color:var(--f);margin-top:2px}.sp{flex:1}
.ib{width:37px;height:37px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:12px;border:1px solid var(--l);background:rgba(23,16,38,.62);color:var(--m);transition:.18s;position:relative}.ib:hover{color:var(--t);border-color:var(--l2);background:var(--s2);transform:translateY(-1px)}.ib:active{transform:scale(.93)}.ib.on{color:var(--a3);border-color:var(--a2);background:rgba(168,85,247,.12)}.ib.bad:hover{color:var(--bad);border-color:var(--bad)}#langBtn{width:auto;padding:0 10px;gap:5px;font-size:11.5px;font-weight:800}.badge{position:absolute;top:-5px;inset-inline-end:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:9px;background:var(--a3);color:#16091f;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center}
.pop{position:fixed;top:calc(var(--sat) + 56px);inset-inline-end:14px;z-index:96;width:210px;background:var(--o);border:1px solid var(--l2);border-radius:16px;padding:6px;box-shadow:0 18px 50px rgba(0,0,0,.55);opacity:0;transform:translateY(-8px) scale(.97);pointer-events:none;transition:.2s}.pop.open{opacity:1;transform:none;pointer-events:auto}.pop button{display:flex;align-items:center;gap:9px;width:100%;padding:9px 11px;border-radius:11px;font-size:13px}.pop button:hover{background:var(--s2)}.pop .chk{margin-inline-start:auto;color:var(--a3);opacity:0}.pop button.cur .chk{opacity:1}.sw{width:17px;height:17px;border-radius:6px;flex:none}
main{max-width:800px;margin:0 auto;padding:0 14px}#hero{padding:24px 4px 12px;position:relative}.eyebrow{font-size:10px;font-weight:800;letter-spacing:.3em;color:var(--f)}#hero h1{font-family:var(--disp);font-weight:900;font-size:clamp(25px,6.2vw,42px);line-height:1.2;margin:9px 0 7px;background:linear-gradient(95deg,#f3eefc,var(--a3) 42%,var(--a) 70%,var(--c));-webkit-background-clip:text;background-clip:text;color:transparent}html[lang=fa] #hero h1,html[lang=ar] #hero h1{font-family:var(--body)}#hero p{color:var(--m);font-size:13px;max-width:54ch}.hero-row{display:flex;align-items:center;gap:12px;margin-top:16px;flex-wrap:wrap}.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 16px;border-radius:13px;font-size:12.5px;font-weight:800;border:1px solid var(--l2);background:var(--s2);transition:.18s}.btn:hover{border-color:var(--a2);transform:translateY(-1px)}.btn:active{transform:scale(.96)}.btn.p{background:linear-gradient(115deg,var(--a3),var(--a));color:#fff;border:0;font-weight:900;box-shadow:0 6px 20px rgba(168,85,247,.28)}.btn.g{background:transparent}.btn.w{width:100%}.btn[disabled]{opacity:.45;pointer-events:none}.btn.load .ic{animation:rot 1s linear infinite}@keyframes rot{to{transform:rotate(360deg)}}#randomBtn{padding:12px 20px;font-size:14px}.stats{display:flex;gap:7px;flex-wrap:wrap}.stat{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;font-size:11.5px;border:1px solid var(--l);background:rgba(23,16,38,.55);color:var(--m)}.stat b{color:var(--t);font-weight:900}.stat .ic{width:14px;height:14px;color:var(--a3)}
#ticker{margin:8px -14px 0;border-block:1px solid var(--l);overflow:hidden;direction:ltr;background:rgba(18,11,31,.5)}#tickerTrack{display:inline-flex;white-space:nowrap;padding:8px 0;animation:mq 34s linear infinite}#tickerTrack span{font-family:var(--disp);font-size:10px;font-weight:700;letter-spacing:.22em;padding:0 16px}#tickerTrack b{color:var(--a3);font-weight:400}@keyframes mq{to{transform:translateX(-50%)}}
#demo{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding:9px 13px;border-radius:13px;font-size:11.5px;color:var(--warn);background:rgba(251,191,36,.07);border:1px solid rgba(251,191,36,.28)}
#toolbar{position:sticky;top:calc(var(--sat) + 55px);z-index:40;margin:14px -14px 0;padding:9px 14px;background:rgba(11,7,19,.86);backdrop-filter:blur(16px);border-bottom:1px solid var(--l);display:flex;flex-direction:column;gap:9px}#tabs{display:flex;gap:4px;background:var(--s);border:1px solid var(--l);border-radius:13px;padding:4px}#tabs button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 4px;border-radius:10px;font-size:11.5px;font-weight:800;color:var(--m);min-width:0}#tabs .ic{width:14px;height:14px}#tabs em{font-style:normal;font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;background:var(--s2);color:var(--f)}#tabs button.cur{background:linear-gradient(115deg,var(--a3),var(--a));color:#fff}#tabs button.cur em{background:rgba(0,0,0,.2);color:#fff}@media(max-width:480px){#tabs button span{display:none}}.tools{display:flex;gap:7px}.search{flex:1;display:flex;align-items:center;gap:7px;background:var(--s);border:1px solid var(--l);border-radius:13px;padding:0 11px;min-width:0}.search:focus-within{border-color:var(--a2);box-shadow:0 0 0 3px rgba(168,85,247,.14)}.search .ic{width:16px;height:16px;color:var(--f)}#q{flex:1;background:none;border:0;outline:0;padding:10px 0;font-size:13px;min-width:0}#q::placeholder{color:var(--f)}#qc{display:none;color:var(--f);padding:3px}#qc.show{display:block}select{appearance:none;background:var(--s) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%23b3a6cc' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;border:1px solid var(--l);border-radius:13px;padding:0 30px 0 11px;font-size:12px;font-weight:800;color:var(--m);outline:0;height:40px;color-scheme:dark}html[dir=rtl] select{background-position:left 10px center;padding:0 11px 0 30px}
.hscroll{display:flex;gap:7px;overflow-x:auto;padding:11px 2px 3px;scrollbar-width:none}.hscroll::-webkit-scrollbar{display:none}.chip{display:inline-flex;align-items:center;gap:7px;flex:none;padding:8px 13px;border-radius:13px;font-size:12px;font-weight:800;border:1px solid var(--l);background:rgba(23,16,38,.6);color:var(--m)}.chip .dot{width:7px;height:7px;border-radius:50%;box-shadow:0 0 8px currentColor}.chip em{font-style:normal;font-size:9.5px;font-weight:900;padding:1px 6px;border-radius:8px;background:rgba(255,255,255,.06);color:var(--f)}.sv{display:inline-flex;align-items:center;gap:6px;flex:none;padding:7px 11px;border-radius:11px;font-size:11px;font-weight:800;border:1px dashed var(--l2);color:var(--m)}.sv.add{color:var(--a3)}.sv .x{color:var(--f);padding:2px}.sv .x:hover{color:var(--bad)}body:not([data-tab=library]) #savedRow,body:not([data-tab=library]) #chips{display:none}body.pl-detail #sort{display:none}
#plHero{display:none;align-items:center;gap:13px;margin-top:14px;padding:15px;border-radius:20px;border:1px solid var(--l2);background:linear-gradient(120deg,rgba(168,85,247,.16),rgba(34,211,238,.06));position:relative}body.pl-detail #plHero{display:flex}#plCover{width:80px;height:80px;border-radius:18px;flex:none;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:24px;color:#fff}#plName{font-size:17px;font-weight:900}#plCount{font-size:11.5px;color:var(--m)}.pl-btns{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}.pl-btns .btn{padding:7px 10px;font-size:11px}#plBack{position:absolute;top:9px;inset-inline-end:9px}
#listHead{display:flex;align-items:center;gap:7px;padding:14px 4px 9px;flex-wrap:wrap}#listTitle{font-size:10.5px;font-weight:900;letter-spacing:.2em;color:var(--f)}#listTitle:before{content:'✦';color:var(--a3);margin-inline-end:6px}#listCount{font-size:11px;color:var(--f)}#selectAllWrap{display:none;align-items:center;gap:6px;font-size:11px;color:var(--m)}body.selecting #selectAllWrap{display:inline-flex}.head-btn{padding:6px 10px;font-size:10.5px}
#list{display:flex;flex-direction:column;gap:6px;min-height:170px}#list.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:9px}.row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;border:1px solid transparent;background:rgba(23,16,38,.44);cursor:pointer;transition:.18s;animation:in .3s ease backwards}@keyframes in{from{opacity:0;transform:translateY(7px)}}.row:hover{background:var(--s2);border-color:var(--l);transform:translateY(-1px)}.row.playing{border-color:var(--a2);background:linear-gradient(100deg,rgba(168,85,247,.14),rgba(34,211,238,.05))}.row.selected{border-color:var(--a3);background:rgba(232,121,249,.08)}body.compact .row{padding:5px 8px}body.compact .thumb{width:37px;height:37px}.ck{width:19px;height:19px;flex:none;border-radius:7px;border:2px solid var(--l2);display:none;align-items:center;justify-content:center;color:#fff}.row.selected .ck{background:var(--a);border-color:var(--a)}body.selecting .ck{display:inline-flex}.ck .ic{width:12px;height:12px;opacity:0}.row.selected .ck .ic{opacity:1}.grip{color:var(--f);cursor:grab;touch-action:none;padding:5px 2px}.thumb{width:44px;height:44px;flex:none;border-radius:12px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}.thumb span{font-family:var(--disp);font-weight:900;font-size:13px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.4)}.thumb:after{content:'';position:absolute;inset:0;background:radial-gradient(90% 70% at 25% 18%,rgba(255,255,255,.28),transparent 55%)}.thumb-play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,5,15,.5);opacity:0;z-index:2}.row:hover .thumb-play{opacity:1}.thumb-eq{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;gap:3px;padding-bottom:10px;background:rgba(8,5,15,.55);z-index:2}.thumb-eq i{width:4px;height:17px;border-radius:3px;background:var(--a3);animation:eq .8s ease-in-out infinite alternate}.thumb-eq i:nth-child(2){animation-delay:.22s;background:var(--c)}.thumb-eq i:nth-child(3){animation-delay:.44s}.row.playing .thumb-eq{display:flex}.row.playing .thumb-play{display:none}.row.playing.paused .thumb-eq i{animation-play-state:paused;transform:scaleY(.3)}@keyframes eq{from{transform:scaleY(.35)}to{transform:scaleY(1)}}.meta{flex:1;min-width:0}.rtitle{font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row.playing .rtitle{color:var(--a3)}.rartist{font-size:11.5px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gb{flex:none;font-size:9.5px;font-weight:900;padding:3px 8px;border-radius:9px;border:1px solid;max-width:105px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:540px){.gb{display:none}}.row .ib{width:32px;height:32px;border-color:transparent;background:transparent}.heart.on{color:var(--pink)!important}.heart.on .ic{fill:var(--pink)}
.pl-card{border-radius:18px;border:1px solid var(--l);background:rgba(23,16,38,.55);padding:11px;cursor:pointer;position:relative;overflow:hidden;animation:in .3s ease backwards}.pl-card:hover{transform:translateY(-3px);border-color:var(--a2)}.pl-card .cover{height:105px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:28px;color:#fff;margin-bottom:9px}.pl-card .pname{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl-card .pcount{font-size:10.5px;color:var(--m)}.pl-card.new{border-style:dashed;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:170px;color:var(--a3)}
.state{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding:40px 16px;color:var(--m)}.state .art{width:70px;height:70px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--s);border:1px solid var(--l2);color:var(--a3);font-size:28px}.state h3{font-size:14px;font-weight:900;color:var(--t)}.state p{font-size:12px;max-width:34ch}.skel{display:flex;gap:10px;padding:8px 10px;border-radius:16px;background:rgba(23,16,38,.44)}.skel i{display:block;border-radius:10px;background:linear-gradient(100deg,var(--s) 35%,var(--s2) 50%,var(--s) 65%);background-size:220% 100%;animation:sh 1.3s linear infinite}.skel .a{width:44px;height:44px}.skel .b{flex:1;height:12px}.skel .c{width:60px;height:10px}@keyframes sh{to{background-position:-120% 0}}
#more{display:flex;flex-direction:column;align-items:center;gap:7px;padding:16px 0 5px}#moreInfo{font-size:10.5px;color:var(--f)}#foot{padding:30px 0 10px;text-align:center;font-family:var(--disp);font-size:9px;font-weight:700;letter-spacing:.28em;color:var(--f)}
#selBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ph) + var(--sab) + 11px);z-index:60;display:flex;align-items:center;gap:6px;padding:8px 11px;border-radius:16px;background:var(--o);border:1px solid var(--a3);box-shadow:0 14px 40px rgba(0,0,0,.55)}#selCount{font-size:11.5px;font-weight:900;color:var(--a3);white-space:nowrap}#selBar .btn{padding:7px 10px;font-size:11px}@media(max-width:520px){#selBar .btn span{display:none}}
#player{position:fixed;left:0;right:0;bottom:0;z-index:65;height:calc(72px + var(--sab));padding:0 12px var(--sab);display:flex;align-items:center;gap:10px;background:rgba(18,11,31,.95);backdrop-filter:blur(20px);border-top:1px solid var(--l2)}.seek{position:relative;height:20px;cursor:pointer;touch-action:none;direction:ltr}.seek:before{content:'';position:absolute;left:0;right:0;top:50%;height:5px;transform:translateY(-50%);border-radius:4px;background:var(--s2)}.seek-fill{position:absolute;left:0;top:50%;height:5px;transform:translateY(-50%);border-radius:4px;width:calc(var(--p,0)*100%);background:linear-gradient(90deg,var(--a2),var(--a3))}.seek-knob{position:absolute;top:50%;left:calc(var(--p,0)*100%);width:14px;height:14px;border-radius:50%;transform:translate(-50%,-50%);background:var(--a3);opacity:0}.seek:hover .seek-knob,.seek.drag .seek-knob{opacity:1}#pSeek{position:absolute;top:-10px;left:0;right:0}#pSeek:before,#pSeek .seek-fill{height:3px}#pThumb{width:44px;height:44px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:11px;color:#fff;animation:spin 14s linear infinite;animation-play-state:paused;cursor:pointer}body.is-playing #pThumb{animation-play-state:running}@keyframes spin{to{transform:rotate(360deg)}}#pMeta{flex:1;min-width:0;cursor:pointer}#pTitle{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pArtist{font-size:11px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pSleep{font-size:9.5px;color:var(--c);display:none}#pSleep.show{display:block}.pc{display:flex;align-items:center;gap:5px;direction:ltr}.play{width:43px;height:43px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(115deg,var(--a3),var(--a));color:#fff;box-shadow:0 5px 18px rgba(168,85,247,.38)}.play .ic{width:20px;height:20px}@media(max-width:470px){#pPrev,#pFav{display:none}}
#np{position:fixed;inset:0;z-index:80;background:linear-gradient(180deg,#160c26,var(--bg) 62%);transform:translateY(102%);transition:transform .4s cubic-bezier(.25,1,.35,1);visibility:hidden}#np.open{transform:none;visibility:visible}#npScroll{height:100%;overflow-y:auto;padding:calc(var(--sat) + 10px) 20px calc(var(--sab) + 26px);max-width:620px;margin:0 auto}.np-top{display:flex;align-items:center;justify-content:space-between}.np-top .lbl{font-size:9.5px;font-weight:900;letter-spacing:.28em;color:var(--f)}#npArtWrap{position:relative;width:min(70vw,290px);margin:14px auto 8px}#npGlow{position:absolute;inset:-14%;border-radius:50%;filter:blur(46px);opacity:.42}.vinyl{position:relative;width:100%;display:block;animation:spin 14s linear infinite;animation-play-state:paused}body.is-playing .vinyl{animation-play-state:running}#npViz{display:flex;align-items:flex-end;justify-content:center;gap:3px;height:32px;margin:9px 0 4px}#npViz i{width:4px;height:100%;border-radius:3px;background:linear-gradient(180deg,var(--a3),var(--a2));transform:scaleY(.12);transform-origin:bottom;transition:transform .13s}#npViz.orb{align-items:center;position:relative}.orb-core{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--a3),var(--a2));box-shadow:0 0 24px var(--a)}.orb-ring{position:absolute;border:1px solid var(--a3);border-radius:50%;opacity:.3}#npTitle{text-align:center;font-size:19px;font-weight:900;margin-top:7px}#npArtist{text-align:center;font-size:13px;color:var(--m)}#npBadges{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin-top:9px}#npSeek{margin-top:16px}.times{display:flex;justify-content:space-between;font-size:10.5px;color:var(--f);direction:ltr}.nc{display:flex;align-items:center;justify-content:center;gap:15px;margin-top:13px;direction:ltr}.nc .play{width:62px;height:62px}.nc .play .ic{width:27px;height:27px}.nc .ib{width:42px;height:42px;border-radius:50%}.nu{display:flex;align-items:center;gap:9px;margin-top:15px;direction:ltr}.nu input[type=range]{flex:1;accent-color:var(--a)}.nu select{height:36px;font-size:11px}#sleepMenu{position:absolute;bottom:44px;inset-inline-start:0;top:auto;width:160px}.na{display:flex;gap:7px;margin-top:16px}.na .btn{flex:1}.na .ib{width:44px;height:44px;border-radius:13px}#queueWrap{margin-top:24px;border-top:1px solid var(--l);padding-top:14px}.qhead{display:flex;align-items:center;gap:8px;margin-bottom:9px}.qhead h3{font-size:10.5px;font-weight:900;letter-spacing:.2em;color:var(--f)}.qhead .btn{margin-inline-start:auto;padding:5px 9px;font-size:10.5px}#queueList,.ver-list{display:flex;flex-direction:column;gap:5px}.qrow{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:13px;background:rgba(23,16,38,.5);border:1px solid transparent}.qrow.cur{border-color:var(--a2);background:rgba(168,85,247,.1)}.qrow.dragging{opacity:.35}.qrow .thumb{width:34px;height:34px}.qrow .rtitle{font-size:12px}.qrow .rartist{font-size:10.5px}.qrow .ib{width:28px;height:28px}.qrow .ib .ic{width:13px;height:13px}.q-ghost{position:fixed;z-index:120;pointer-events:none;opacity:.94;transform:rotate(1.4deg);box-shadow:0 16px 40px rgba(0,0,0,.6);border-color:var(--a3)!important;background:var(--o)!important}.q-empty{text-align:center;color:var(--f);font-size:11.5px;padding:16px 0}
#scrim{position:fixed;inset:0;z-index:88;background:rgba(6,3,12,.66);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:.25s}#scrim.show{opacity:1;pointer-events:auto}#drawer{position:fixed;left:50%;bottom:0;z-index:90;width:min(100%,580px);max-height:calc(var(--vh) - 60px);transform:translate(-50%,105%);transition:transform .38s cubic-bezier(.25,1,.35,1);background:var(--o);border:1px solid var(--l2);border-bottom:0;border-radius:24px 24px 0 0;display:flex;flex-direction:column}#drawer.open{transform:translate(-50%,0)}.dw-grip{width:42px;height:4px;border-radius:3px;background:var(--l2);margin:10px auto 0}#dwScroll{overflow-y:auto;padding:13px 20px calc(var(--sab) + 22px)}.dw-head{display:flex;gap:13px;align-items:center}#dwArt{width:80px;height:80px;flex:none;border-radius:18px;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:23px;color:#fff}#dwTitle{font-size:16px;font-weight:900}#dwArtist{font-size:12.5px;color:var(--m)}#dwBadges{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}#dwMeta{margin-top:14px;border:1px solid var(--l);border-radius:15px;overflow:hidden}.dw-row{display:flex;gap:9px;padding:9px 13px;font-size:12px;border-bottom:1px solid var(--l)}.dw-row:last-child{border:0}.dw-row:nth-child(odd){background:rgba(23,16,38,.5)}.dw-row .k{color:var(--f);width:90px;flex:none}.dw-row .v{font-weight:600;overflow-wrap:anywhere}.dw-actions{display:flex;flex-direction:column;gap:7px;margin-top:14px}.dw-actions .grid{display:flex;gap:7px}.dw-actions .grid .btn{flex:1}.dw-close{position:absolute;top:11px;inset-inline-end:13px}#dwVersions{margin-top:13px}#dwVersions h4{font-size:10.5px;font-weight:900;letter-spacing:.18em;color:var(--f);margin-bottom:7px}.ver-row{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:12px;background:rgba(23,16,38,.5);border:1px solid var(--l)}.ver-row .rtitle{font-size:12px}.ver-row .ib{width:30px;height:30px}
#modal{position:fixed;left:50%;top:50%;transform:translate(-50%,-46%) scale(.96);z-index:96;width:min(92vw,370px);background:var(--o);border:1px solid var(--l2);border-radius:20px;padding:19px;opacity:0;pointer-events:none;transition:.22s;max-height:80vh;overflow-y:auto}#modal.open{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}#modalTitle{font-size:14px;font-weight:900;margin-bottom:11px}#modalBody input{width:100%;background:var(--s);border:1px solid var(--l2);border-radius:12px;padding:10px 12px;font-size:13px;outline:0;margin-top:7px}#modalBody input:focus{border-color:var(--a)}#modalActions{display:flex;gap:7px;margin-top:13px}#modalActions .btn{flex:1}.pick-row{display:flex;align-items:center;gap:9px;width:100%;padding:9px;border-radius:12px;background:var(--s);border:1px solid var(--l);margin-bottom:6px;text-align:start}.pick-row .mini{width:34px;height:34px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:11px;color:#fff}#modalClose{position:absolute;top:11px;inset-inline-end:11px;width:29px;height:29px}
#toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ph) + var(--sab) + 13px);z-index:110;display:flex;flex-direction:column-reverse;gap:7px;width:min(92vw,420px);pointer-events:none}.toast{display:flex;align-items:center;gap:9px;padding:11px 14px;border-radius:15px;font-size:12px;background:var(--o);border:1px solid var(--l2);box-shadow:0 14px 40px rgba(0,0,0,.55);pointer-events:auto;animation:ti .3s cubic-bezier(.2,.9,.3,1.25)}.toast.out{animation:to .25s ease forwards}@keyframes ti{from{opacity:0;transform:translateY(12px)}}@keyframes to{to{opacity:0;transform:translateY(10px)}}.toast span{flex:1}.toast.ok{border-color:rgba(52,211,153,.5)}.toast.bad{border-color:rgba(251,113,133,.5)}.toast.warn{border-color:rgba(251,191,36,.5)}.t-act{font-size:11.5px;font-weight:900;color:var(--a3);padding:5px 10px;border-radius:9px;background:rgba(232,121,249,.1);border:1px solid rgba(232,121,249,.35)}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style></head><body data-tab="library" data-accent="violet">
<svg width="0" height="0" style="position:absolute"><defs>
<symbol id="i-play" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></symbol><symbol id="i-pause" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></symbol><symbol id="i-prev" viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2.2v12H6zM18.5 6v12L9.8 12z"/></symbol><symbol id="i-next" viewBox="0 0 24 24"><path fill="currentColor" d="M15.8 6H18v12h-2.2zM5.5 6v12l8.7-6z"/></symbol>
<symbol id="i-heart" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 20.5s-7.4-4.6-9.6-9C.9 8 2.7 4.9 6 4.9c2.1 0 3.4 1.1 4.2 2.4l1.8 2.6 1.8-2.6c.8-1.3 2.1-2.4 4.2-2.4 3.3 0 5.1 3.1 3.6 6.6-2.2 4.4-9.6 9-9.6 9z"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.6 16.6L21 21"/></g></symbol><symbol id="i-globe" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.6 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.6-4-9s1.3-6.4 4-9z"/></g></symbol>
<symbol id="i-dice" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle cx="8.4" cy="8.4" r="1.5"/><circle cx="15.6" cy="8.4" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="8.4" cy="15.6" r="1.5"/><circle cx="15.6" cy="15.6" r="1.5"/></g></symbol>
<symbol id="i-queue" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 6h16M4 11h16M4 16h9"/></g><path fill="currentColor" d="M16.5 14.5v6l5-3z"/></symbol><symbol id="i-close" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></symbol><symbol id="i-down" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 9l6 6 6-6"/></symbol><symbol id="i-up" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 15l6-6 6 6"/></symbol><symbol id="i-left" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M21 3L3 10.5l7 3 3 7L21 3zM10 13.5L21 3"/></symbol><symbol id="i-link" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M10 14a5 5 0 007.1 0l2.4-2.4a5 5 0 00-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 00-7.1 0l-2.4 2.4a5 5 0 007.1 7.1L13 18.1"/></g></symbol><symbol id="i-info" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></g></symbol><symbol id="i-grip" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></symbol>
<symbol id="i-trash" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4.8a.8.8 0 01.8-.8h4.4a.8.8 0 01.8.8V7M6.5 7l1 12.2a1 1 0 001 .8h7a1 1 0 001-.8L17.5 7M10 11v5M14 11v5"/></g></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 5v14M5 12h14"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M4.5 12.5l5 5L19.5 7"/></symbol><symbol id="i-vol" viewBox="0 0 24 24"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 9a4.2 4.2 0 010 6M18.5 6.5a8 8 0 010 11"/></symbol><symbol id="i-mute" viewBox="0 0 24 24"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></symbol>
<symbol id="i-shuffle" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3.5c5.5 0 8 12 13.5 12H21M3 18h3.5c2.2 0 3.8-1.9 5.2-4M13.3 8.2C14.7 6.9 16.3 6 18 6h3"/><path d="M18.5 3.5L21 6l-2.5 2.5M18.5 15.5L21 18l-2.5 2.5"/></g></symbol><symbol id="i-repeat" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5L20 5.5l-3 3M4 11V9.5a4 4 0 014-4h12M7 21.5l-3-3 3-3M20 13v1.5a4 4 0 01-4 4H4"/></g></symbol>
<symbol id="i-note" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M9 18.5V5.5l11-2v12.5"/><circle cx="6.5" cy="18.5" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/></symbol><symbol id="i-disc" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/></g></symbol><symbol id="i-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/></g></symbol><symbol id="i-star" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></symbol><symbol id="i-alert" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3.5L22 20H2z" stroke-linejoin="round"/><path d="M12 10v4.5"/></g><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/></symbol><symbol id="i-layers" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></g></symbol><symbol id="i-moon" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M20 15.5A8.5 8.5 0 018.5 4 8.5 8.5 0 1020 15.5z"/></symbol><symbol id="i-palette" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3a9 9 0 100 18h1.5a2 2 0 000-4H12a1.5 1.5 0 010-3h3a6 6 0 000-12h-3z"/><g fill="currentColor"><circle cx="7.5" cy="10" r="1.2"/><circle cx="10" cy="6.8" r="1.2"/><circle cx="14" cy="6.8" r="1.2"/></g></symbol><symbol id="i-copy" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></g></symbol><symbol id="i-rows" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/></symbol><symbol id="i-activity" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M3 12h4l2.5-7 5 14 2.5-7H21"/></symbol><symbol id="i-checksq" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M8 12.2l2.8 2.8L16.5 9"/></g></symbol>
</defs></svg>
<div id="bg"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div><div id="grain"></div>
<header id="top"><div class="logo">G</div><div class="wm">GROVE<small>VIOLET ROOM</small></div><div class="sp"></div><button class="ib" id="densityBtn"><svg class="ic"><use href="#i-rows"/></svg></button><button class="ib" id="themeBtn"><svg class="ic"><use href="#i-palette"/></svg></button><button class="ib" id="muteBtn"><svg class="ic"><use id="muteIco" href="#i-vol"/></svg></button><button class="ib" id="langBtn"><svg class="ic"><use href="#i-globe"/></svg><span id="langCode">FA</span></button></header>
<div id="langMenu" class="pop"><button data-lang="fa">🇮 فارسی<svg class="ic sm chk"><use href="#i-check"/></svg></button><button data-lang="en">🇬 English<svg class="ic sm chk"><use href="#i-check"/></svg></button><button data-lang="ru">🇷🇺 Русский<svg class="ic sm chk"><use href="#i-check"/></svg></button><button data-lang="ar">🇸 العربية<svg class="ic sm chk"><use href="#i-check"/></svg></button></div>
<div id="themeMenu" class="pop"><button data-accent="violet"><span class="sw" style="background:linear-gradient(135deg,#e879f9,#a855f7)"></span>Violet<svg class="ic sm chk"><use href="#i-check"/></svg></button><button data-accent="fuchsia"><span class="sw" style="background:linear-gradient(135deg,#fb7185,#e879f9)"></span>Fuchsia<svg class="ic sm chk"><use href="#i-check"/></svg></button><button data-accent="indigo"><span class="sw" style="background:linear-gradient(135deg,#22d3ee,#818cf8)"></span>Indigo<svg class="ic sm chk"><use href="#i-check"/></svg></button></div>
<main><section id="hero"><div class="eyebrow">GROVE STREET MUSIC</div><h1 data-i18n="heroTitle">اتاقِ بنفشِ صدای تو</h1><p data-i18n="heroSub">آرشیو موسیقی Grove را کاوش کن، پلی‌لیست بساز و هر آهنگ را داخل تلگرام پخش یا ارسال کن.</p><div class="hero-row"><button class="btn p" id="randomBtn"><svg class="ic"><use href="#i-dice"/></svg><span data-i18n="random">کشف تصادفی</span></button><div class="stats"><span class="stat"><svg class="ic"><use href="#i-note"/></svg><b id="statSongs">0</b><span data-i18n="songs">آهنگ</span></span><span class="stat"><svg class="ic"><use href="#i-disc"/></svg><b id="statGenres">0</b><span data-i18n="genres">ژانر</span></span><span class="stat"><svg class="ic"><use href="#i-heart"/></svg><b id="statFavs">0</b><span data-i18n="favorites">علاقه‌مندی</span></span></div></div></section>
<div id="ticker"><div id="tickerTrack"></div></div><div id="demo" hidden><svg class="ic sm"><use href="#i-alert"/></svg><span data-i18n="demo">حالت دمو — دادهٔ نمونه.</span></div>
<section id="toolbar"><div id="tabs"><button data-tab="library" class="cur"><svg class="ic"><use href="#i-note"/></svg><span data-i18n="library">کتابخانه</span><em id="cntLib">0</em></button><button data-tab="favorites"><svg class="ic"><use href="#i-heart"/></svg><span data-i18n="favorites">علاقه‌مندی</span><em id="cntFav">0</em></button><button data-tab="playlists"><svg class="ic"><use href="#i-layers"/></svg><span data-i18n="playlists">پلی‌لیست</span><em id="cntPl">0</em></button><button data-tab="recent"><svg class="ic"><use href="#i-clock"/></svg><span data-i18n="recent">اخیر</span><em id="cntRec">0</em></button></div><div class="tools"><div class="search"><svg class="ic"><use href="#i-search"/></svg><input id="q" type="search" autocomplete="off" data-i18n-ph="searchPh" placeholder="نام آهنگ یا خواننده…"><button id="qc"><svg class="ic sm"><use href="#i-close"/></svg></button></div><select id="sort"><option value="title" data-i18n="sortTitle">عنوان</option><option value="artist" data-i18n="sortArtist">خواننده</option><option value="newest" data-i18n="sortNewest">جدیدترین</option></select><button class="ib" id="selectBtn"><svg class="ic"><use href="#i-checksq"/></svg></button></div></section>
<div class="hscroll" id="savedRow"><button class="sv add" id="saveViewBtn"><svg class="ic sm"><use href="#i-plus"/></svg><span data-i18n="saveView">ذخیرهٔ نما</span></button><span id="savedChips" style="display:contents"></span></div><div class="hscroll" id="chips"></div>
<section id="plHero"><button class="ib" id="plBack"><svg class="ic"><use href="#i-left"/></svg></button><div id="plCover"></div><div style="flex:1;min-width:0"><div id="plName"></div><div id="plCount"></div><div class="pl-btns"><button class="btn p" id="plPlay"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playAll">پخش همه</span></button><button class="btn" id="plShuffle"><svg class="ic sm"><use href="#i-shuffle"/></svg><span data-i18n="shuffleAll">شافل</span></button><button class="btn g" id="plRename"><span data-i18n="rename">تغییر نام</span></button><button class="btn g" id="plDelete"><svg class="ic sm"><use href="#i-trash"/></svg></button></div></div></section>
<div id="listHead"><span id="listTitle">کتابخانه</span><span id="listCount"></span><span class="sp"></span><label id="selectAllWrap"><span class="ck" id="selectAll" style="display:inline-flex"><svg class="ic"><use href="#i-check"/></svg></span><span data-i18n="selAll">انتخاب همه</span></label><button class="btn g head-btn" id="playAllBtn"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playAll">پخش همه</span></button><button class="btn g head-btn" id="shuffleAllBtn"><svg class="ic sm"><use href="#i-shuffle"/></svg><span data-i18n="shuffleAll">شافل</span></button><button class="btn g head-btn" id="clearRecentBtn"><svg class="ic sm"><use href="#i-trash"/></svg><span data-i18n="clearAll">پاک‌کردن</span></button><button class="btn p head-btn" id="newPlBtn"><svg class="ic sm"><use href="#i-plus"/></svg><span data-i18n="newPlaylist">پلی‌لیست جدید</span></button></div>
<section id="list"></section><div id="more" hidden><button class="btn" id="moreBtn"><svg class="ic sm"><use href="#i-down"/></svg><span data-i18n="loadMore">نمایش بیشتر</span></button><span id="moreInfo"></span></div><footer id="foot">GROVE STREET MUSIC ✦ VIOLET ROOM</footer></main>
<div id="selBar" hidden><span id="selCount">0</span><button class="btn" id="selQueue"><svg class="ic sm"><use href="#i-queue"/></svg><span data-i18n="addToQueue">افزودن به صف</span></button><button class="btn" id="selFav"><svg class="ic sm"><use href="#i-heart"/></svg><span data-i18n="fav">علاقه‌مندی</span></button><button class="btn" id="selPl"><svg class="ic sm"><use href="#i-layers"/></svg><span data-i18n="playlist">پلی‌لیست</span></button><button class="ib" id="selCancel"><svg class="ic"><use href="#i-close"/></svg></button></div>
<div id="player" hidden><div class="seek" id="pSeek"><div class="seek-fill"></div></div><div id="pThumb"></div><div id="pMeta"><div id="pTitle"></div><div id="pArtist"></div><div id="pSleep"></div></div><div class="pc"><button class="ib heart" id="pFav"><svg class="ic"><use href="#i-heart"/></svg></button><button class="ib" id="pPrev"><svg class="ic"><use href="#i-prev"/></svg></button><button class="play" id="pPlay"><svg class="ic"><use id="pPlayIco" href="#i-play"/></svg></button><button class="ib" id="pNext"><svg class="ic"><use href="#i-next"/></svg></button><button class="ib" id="pQueueBtn"><svg class="ic"><use href="#i-queue"/></svg><span class="badge" id="pQueueCnt">0</span></button><button class="ib" id="pExpand"><svg class="ic"><use href="#i-up"/></svg></button></div></div>
<div id="np"><div id="npScroll"><div class="np-top"><button class="ib" id="npClose"><svg class="ic"><use href="#i-down"/></svg></button><span class="lbl" data-i18n="nowPlaying">در حال پخش</span><button class="ib" id="npInfo"><svg class="ic"><use href="#i-info"/></svg></button></div><div id="npArtWrap"><div id="npGlow"></div><div id="npArt"></div></div><div id="npViz"></div><div style="text-align:center"><button class="btn g" id="npVizBtn" style="padding:5px 9px;font-size:10px"><svg class="ic sm"><use href="#i-activity"/></svg><span data-i18n="viz">ویژوالایزر</span></button></div><div id="npTitle"></div><div id="npArtist"></div><div id="npBadges"></div><div class="seek" id="npSeek"><div class="seek-fill"></div><div class="seek-knob"></div></div><div class="times"><span id="npCur">0:00</span><span id="npDur">0:00</span></div><div class="nc"><button class="ib" id="npShuffle"><svg class="ic"><use href="#i-shuffle"/></svg></button><button class="ib" id="npPrev"><svg class="ic lg"><use href="#i-prev"/></svg></button><button class="play" id="npPlay"><svg class="ic"><use id="npPlayIco" href="#i-play"/></svg></button><button class="ib" id="npNext"><svg class="ic lg"><use href="#i-next"/></svg></button><button class="ib" id="npRepeat"><svg class="ic"><use href="#i-repeat"/></svg><span class="badge" id="npRepeatOne" hidden>1</span></button></div><div class="nu"><button class="ib" id="npSleepBtn"><svg class="ic"><use href="#i-moon"/></svg></button><div id="sleepMenu" class="pop"><button data-min="0"><span data-i18n="off">خاموش</span></button><button data-min="15">15 <span data-i18n="min">دقیقه</span></button><button data-min="30">30 <span data-i18n="min">دقیقه</span></button><button data-min="60">60 <span data-i18n="min">دقیقه</span></button></div><svg class="ic sm"><use href="#i-vol"/></svg><input type="range" id="npVol" min="0" max="100" value="90"><select id="npSpeed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></div><div class="na"><button class="ib heart" id="npFav"><svg class="ic"><use href="#i-heart"/></svg></button><button class="ib" id="npPl"><svg class="ic"><use href="#i-layers"/></svg></button><button class="btn p" id="npSend"><svg class="ic sm"><use href="#i-send"/></svg><span data-i18n="sendTg">ارسال به تلگرام</span></button><button class="ib" id="npChannel" hidden><svg class="ic"><use href="#i-link"/></svg></button><button class="ib" id="npCopy"><svg class="ic"><use href="#i-copy"/></svg></button></div><div id="queueWrap"><div class="qhead"><svg class="ic sm" style="color:var(--a3)"><use href="#i-queue"/></svg><h3><span data-i18n="upNext">صف پخش</span> · <b id="npQueueCnt">0</b></h3><button class="btn g" id="npClearQueue"><svg class="ic sm"><use href="#i-trash"/></svg></button></div><div id="queueList"></div></div></div></div>
<div id="scrim"></div><div id="drawer"><div class="dw-grip"></div><button class="ib dw-close" id="dwClose"><svg class="ic"><use href="#i-close"/></svg></button><div id="dwScroll"><div class="dw-head"><div id="dwArt"></div><div class="meta"><div id="dwTitle"></div><div id="dwArtist"></div><div id="dwBadges"></div></div></div><div id="dwMeta"></div><div id="dwVersions" hidden><h4 data-i18n="versions">نسخه‌های دیگر</h4><div class="ver-list" id="verList"></div></div><div class="dw-actions"><button class="btn p w" id="dwPlay"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playNow">پخش</span></button><div class="grid"><button class="btn" id="dwNext"><svg class="ic sm"><use href="#i-next"/></svg><span data-i18n="playNext">پخش بعدی</span></button><button class="btn" id="dwQueue"><svg class="ic sm"><use href="#i-queue"/></svg><span data-i18n="addToQueue">افزودن به صف</span></button></div><div class="grid"><button class="btn heart" id="dwFav"><svg class="ic sm"><use href="#i-heart"/></svg><span data-i18n="fav">علاقه‌مندی</span></button><button class="btn" id="dwPl"><svg class="ic sm"><use href="#i-layers"/></svg><span data-i18n="addToPlaylist">افزودن به پلی‌لیست</span></button></div><div class="grid"><button class="btn" id="dwChannel" hidden><svg class="ic sm"><use href="#i-link"/></svg><span data-i18n="viewChannel">پست کانال</span></button><button class="btn" id="dwCopy"><svg class="ic sm"><use href="#i-copy"/></svg><span data-i18n="copyLink">کپی لینک</span></button></div><button class="btn w" id="dwSend" style="border-color:rgba(56,189,248,.5);color:var(--info)"><svg class="ic sm"><use href="#i-send"/></svg><span data-i18n="sendTg">ارسال به تلگرام</span></button></div></div></div>
<div id="modal"><button class="ib" id="modalClose"><svg class="ic sm"><use href="#i-close"/></svg></button><div id="modalTitle"></div><div id="modalBody"></div><div id="modalActions"></div></div><div id="toasts"></div>
<script>
'use strict';
var CHANNEL='${CHANNEL_USERNAME}';var TG=window.Telegram&&Telegram.WebApp?Telegram.WebApp:null;var $=function(id){return document.getElementById(id)};var LIMIT=20;
var I18N={fa:{heroTitle:'اتاقِ بنفشِ صدای تو',heroSub:'آرشیو موسیقی Grove را کاوش کن، پلی‌لیست بساز و هر آهنگ را داخل تلگرام پخش یا ارسال کن.',random:'کشف تصادفی',library:'کتابخانه',favorites:'علاقه‌مندی',playlists:'پلی‌لیست',recent:'اخیر',searchPh:'نام آهنگ یا خواننده…',sortTitle:'عنوان',sortArtist:'خواننده',sortNewest:'جدیدترین',all:'همه',other:'سایر',saveView:'ذخیرهٔ نما',viewNamePh:'نام نما…',save:'ذخیره',cancel:'انصراف',undo:'بازگردانی',loadMore:'نمایش بیشتر',loading:'در حال بارگذاری…',showing:'{a} از {b}',tracks:'{n} آهنگ',noResults:'چیزی پیدا نشد',noResultsSub:'عبارت دیگری را امتحان کنید.',clearFilters:'پاک‌کردن فیلترها',noFavs:'هنوز علاقه‌مندی ندارید',noFavsSub:'روی قلب هر آهنگ بزنید.',noRecent:'تاریخچه خالی است',noRecentSub:'هر آهنگی که پخش کنید اینجا ثبت می‌شود.',clearAll:'پاک‌کردن',selAll:'انتخاب همه',selected:'{n} انتخاب شد',addToQueue:'افزودن به صف',playNext:'پخش بعدی',playNow:'پخش',playAll:'پخش همه',shuffleAll:'شافل',fav:'علاقه‌مندی',unfav:'حذف از علاقه‌مندی',playlist:'پلی‌لیست',newPlaylist:'پلی‌لیست جدید',rename:'تغییر نام',addToPlaylist:'افزودن به پلی‌لیست',playlistNamePh:'نام پلی‌لیست…',addedToPlaylist:'{n} آهنگ به «{p}» اضافه شد',playlistCreated:'پلی‌لیست ساخته شد',playlistRenamed:'نام تغییر کرد',playlistDeleted:'پلی‌لیست حذف شد',trackRemoved:'آهنگ حذف شد',sendTg:'ارسال به تلگرام',sentTg:'به چت شما ارسال شد ✓',sendFail:'ارسال ناموفق بود',demo:'حالت دمو — دادهٔ نمونه. با اتصال به Worker، آرشیو واقعی شما بارگذاری می‌شود.',demoSend:'ارسال فقط داخل ربات فعال است.',retry:'تلاش دوباره',errTitle:'خطا در بارگذاری',errSub:'ارتباط با سرور برقرار نشد.',upNext:'صف پخش',queueEmpty:'صف خالی است',nowPlaying:'در حال پخش',artist:'خواننده',title:'عنوان',album:'آلبوم',genre:'ژانر',released:'انتشار',duration:'مدت',viewChannel:'پست کانال',copyLink:'کپی لینک',copied:'لینک کپی شد',mute:'بی‌صدا',unmute:'باصدا',addedQueue:'{n} آهنگ به صف اضافه شد',addedFav:'{n} آهنگ به علاقه‌مندی‌ها اضافه شد',removedFav:'از علاقه‌مندی‌ها حذف شد',removedQueue:'از صف حذف شد',queueCleared:'صف خالی شد',recentCleared:'تاریخچه پاک شد',viewSaved:'نما ذخیره شد',viewDeleted:'نما حذف شد',playFail:'پخش ممکن نشد — دوباره بزنید',noAudio:'فایل صوتی در دسترس نیست.',songs:'آهنگ',genres:'ژانر',viz:'ویژوالایزر',off:'خاموش',min:'دقیقه',sleepDone:'تایمر خواب پایان یافت',sleepSet:'تایمر خواب: {n} دقیقه',versions:'نسخه‌های دیگر',agoNow:'الان',agoMin:'{n} دقیقه پیش',agoHr:'{n} ساعت پیش',agoDay:'{n} روز پیش'},en:{heroTitle:'Your violet sound room',heroSub:'Explore the Grove archive, build playlists and play or send any track inside Telegram.',random:'Random discovery',library:'Library',favorites:'Favorites',playlists:'Playlists',recent:'Recent',searchPh:'Song or artist…',sortTitle:'Title',sortArtist:'Artist',sortNewest:'Newest',all:'All',other:'Other',saveView:'Save view',viewNamePh:'View name…',save:'Save',cancel:'Cancel',undo:'Undo',loadMore:'Load more',loading:'Loading…',showing:'{a} of {b}',tracks:'{n} tracks',noResults:'Nothing found',noResultsSub:'Try another phrase.',clearFilters:'Clear filters',noFavs:'No favorites yet',noFavsSub:'Tap the heart on any track.',noRecent:'History is empty',noRecentSub:'Everything you play appears here.',clearAll:'Clear',selAll:'Select all',selected:'{n} selected',addToQueue:'Add to queue',playNext:'Play next',playNow:'Play now',playAll:'Play all',shuffleAll:'Shuffle',fav:'Favorite',unfav:'Unfavorite',playlist:'Playlist',newPlaylist:'New playlist',rename:'Rename',addToPlaylist:'Add to playlist',playlistNamePh:'Playlist name…',addedToPlaylist:'{n} tracks added to “{p}”',playlistCreated:'Playlist created',playlistRenamed:'Playlist renamed',playlistDeleted:'Playlist deleted',trackRemoved:'Track removed',sendTg:'Send to Telegram',sentTg:'Sent to your chat ✓',sendFail:'Could not send',demo:'Demo mode — sample data. Connect the Worker to load your real archive.',demoSend:'Sending works only inside the bot.',retry:'Retry',errTitle:'Loading failed',errSub:'Could not reach the server.',upNext:'Up next',queueEmpty:'Queue is empty',nowPlaying:'Now playing',artist:'Artist',title:'Title',album:'Album',genre:'Genre',released:'Released',duration:'Duration',viewChannel:'Channel post',copyLink:'Copy link',copied:'Link copied',mute:'Mute',unmute:'Unmute',addedQueue:'{n} tracks added to queue',addedFav:'{n} tracks added to favorites',removedFav:'Removed from favorites',removedQueue:'Removed from queue',queueCleared:'Queue cleared',recentCleared:'History cleared',viewSaved:'View saved',viewDeleted:'View deleted',playFail:'Playback blocked — tap again',noAudio:'Audio unavailable.',songs:'tracks',genres:'genres',viz:'Visualizer',off:'Off',min:'min',sleepDone:'Sleep timer finished',sleepSet:'Sleep timer: {n} min',versions:'Other versions',agoNow:'now',agoMin:'{n}m ago',agoHr:'{n}h ago',agoDay:'{n}d ago'},ru:{heroTitle:'Твоя фиолетовая комната звука',heroSub:'Исследуйте архив Grove, создавайте плейлисты и слушайте треки в Telegram.',random:'Случайный трек',library:'Библиотека',favorites:'Избранное',playlists:'Плейлисты',recent:'Недавние',searchPh:'Трек или исполнитель…',sortTitle:'Название',sortArtist:'Исполнитель',sortNewest:'Новые',all:'Все',other:'Другое',saveView:'Сохранить вид',viewNamePh:'Название…',save:'Сохранить',cancel:'Отмена',undo:'Вернуть',loadMore:'Ещё',loading:'Загрузка…',showing:'{a} из {b}',tracks:'{n} треков',noResults:'Ничего не найдено',noResultsSub:'Попробуйте другой запрос.',clearFilters:'Сбросить',noFavs:'Нет избранного',noFavsSub:'Нажмите сердечко.',noRecent:'История пуста',noRecentSub:'Треки появятся здесь.',clearAll:'Очистить',selAll:'Выбрать все',selected:'Выбрано: {n}',addToQueue:'В очередь',playNext:'Следующим',playNow:'Играть',playAll:'Играть всё',shuffleAll:'Шафл',fav:'В избранное',unfav:'Убрать',playlist:'Плейлист',newPlaylist:'Новый плейлист',rename:'Переименовать',addToPlaylist:'В плейлист',playlistNamePh:'Название…',addedToPlaylist:'Добавлено в «{p}»: {n}',playlistCreated:'Плейлист создан',playlistRenamed:'Переименован',playlistDeleted:'Удалён',trackRemoved:'Трек удалён',sendTg:'Отправить в Telegram',sentTg:'Отправлено ✓',sendFail:'Не удалось отправить',demo:'Демо-режим.',demoSend:'Отправка только внутри бота.',retry:'Повторить',errTitle:'Ошибка',errSub:'Сервер недоступен.',upNext:'Далее',queueEmpty:'Очередь пуста',nowPlaying:'Сейчас играет',artist:'Исполнитель',title:'Название',album:'Альбом',genre:'Жанр',released:'Релиз',duration:'Длительность',viewChannel:'Пост канала',copyLink:'Копировать',copied:'Скопировано',mute:'Без звука',unmute:'Со звуком',addedQueue:'В очередь: {n}',addedFav:'В избранное: {n}',removedFav:'Убрано',removedQueue:'Убрано из очереди',queueCleared:'Очередь очищена',recentCleared:'История очищена',viewSaved:'Сохранено',viewDeleted:'Удалено',playFail:'Нажмите ещё раз',noAudio:'Аудио недоступно.',songs:'треков',genres:'жанров',viz:'Визуализатор',off:'Выкл',min:'мин',sleepDone:'Таймер завершён',sleepSet:'Таймер: {n} мин',versions:'Другие версии',agoNow:'сейчас',agoMin:'{n} мин назад',agoHr:'{n} ч назад',agoDay:'{n} дн назад'},ar:{heroTitle:'غرفتك الصوتية البنفسجية',heroSub:'استكشف أرشيف Grove، أنشئ قوائم تشغيل وشغّل الأغاني داخل تيليغرام.',random:'اكتشاف عشوائي',library:'المكتبة',favorites:'المفضلة',playlists:'قوائم التشغيل',recent:'الأخيرة',searchPh:'أغنية أو فنان…',sortTitle:'العنوان',sortArtist:'الفنان',sortNewest:'الأحدث',all:'الكل',other:'أخرى',saveView:'حفظ العرض',viewNamePh:'اسم العرض…',save:'حفظ',cancel:'إلغاء',undo:'تراجع',loadMore:'المزيد',loading:'جارٍ التحميل…',showing:'{a} من {b}',tracks:'{n} أغنية',noResults:'لا نتائج',noResultsSub:'جرّب عبارة أخرى.',clearFilters:'مسح الفلاتر',noFavs:'لا مفضلات',noFavsSub:'اضغط القلب.',noRecent:'السجل فارغ',noRecentSub:'كل ما تشغله يظهر هنا.',clearAll:'مسح',selAll:'تحديد الكل',selected:'تم تحديد {n}',addToQueue:'إلى الانتظار',playNext:'تشغيل تالياً',playNow:'تشغيل',playAll:'تشغيل الكل',shuffleAll:'عشوائي',fav:'مفضلة',unfav:'إزالة',playlist:'قائمة',newPlaylist:'قائمة جديدة',rename:'إعادة تسمية',addToPlaylist:'إضافة إلى قائمة',playlistNamePh:'اسم القائمة…',addedToPlaylist:'أُضيفت {n} إلى «{p}»',playlistCreated:'أُنشئت القائمة',playlistRenamed:'تمت إعادة التسمية',playlistDeleted:'حُذفت القائمة',trackRemoved:'أُزيلت الأغنية',sendTg:'إرسال إلى تيليغرام',sentTg:'أُرسلت ✓',sendFail:'تعذّر الإرسال',demo:'وضع تجريبي.',demoSend:'الإرسال داخل البوت فقط.',retry:'إعادة المحاولة',errTitle:'فشل التحميل',errSub:'تعذّر الوصول للخادم.',upNext:'التالي',queueEmpty:'القائمة فارغة',nowPlaying:'قيد التشغيل',artist:'الفنان',title:'العنوان',album:'الألبوم',genre:'النوع',released:'الإصدار',duration:'المدة',viewChannel:'منشور القناة',copyLink:'نسخ الرابط',copied:'نُسخ الرابط',mute:'كتم',unmute:'إلغاء الكتم',addedQueue:'أُضيفت {n} للانتظار',addedFav:'أُضيفت {n} للمفضلة',removedFav:'أُزيلت من المفضلة',removedQueue:'أُزيلت من الانتظار',queueCleared:'أُفرغ الانتظار',recentCleared:'مُسح السجل',viewSaved:'حُفظ العرض',viewDeleted:'حُذف العرض',playFail:'اضغط مرة أخرى',noAudio:'الصوت غير متاح.',songs:'أغنية',genres:'نوع',viz:'مؤثر بصري',off:'إيقاف',min:'دقيقة',sleepDone:'انتهى المؤقت',sleepSet:'المؤقت: {n} د',versions:'نسخ أخرى',agoNow:'الآن',agoMin:'قبل {n} د',agoHr:'قبل {n} س',agoDay:'قبل {n} يوم'}};
var SEED=[['Kordhell','Murder In My Mind','Phonk','Phonk, Drift',2022,141],['DVRST','Close Eyes','Phonk','Phonk',2021,154],['Ghostface Playa','Why Not','Phonk','Drift Phonk',2022,127],['Interworld','Metamorphosis','Phonk','Phonk, Wave',2021,175],['MoonDeity','Neon Blade','Phonk','Phonk',2022,160],['KSLV Noh','Disaster','Phonk','Drift Phonk',2021,143],['Hensonn','Sahara','Phonk','Phonk',2021,150],['MC Fioti','Bum Bum Tam Tam','Funk','Brazilian Funk',2017,173],['Pedro Sampaio','Dançarina','Funk','Funk, Pop',2022,158],['The Weeknd','Blinding Lights','After Hours','Pop, Synthwave',2019,200],['Dua Lipa','Levitating','Future Nostalgia','Pop, Disco',2020,203],['Eminem','Lose Yourself','8 Mile','Hip-Hop, Rap',2002,326],['Kendrick Lamar','HUMBLE.','DAMN.','Hip-Hop, Trap',2017,177],['Travis Scott','SICKO MODE','Astroworld','Hip-Hop, Trap',2018,312],['Billie Eilish','bad guy','When We All Fall Asleep','Pop, Alternative',2019,194],['Post Malone','Circles','Hollywood’s Bleeding','Pop, Rock',2019,215],['Arctic Monkeys','Do I Wanna Know?','AM','Indie Rock',2013,272],['Linkin Park','Numb','Meteora','Rock, Alternative',2003,187],['Imagine Dragons','Believer','Evolve','Pop Rock',2017,204],['Nirvana','Smells Like Teen Spirit','Nevermind','Rock, Grunge',1991,301],['Coldplay','Viva La Vida','Viva la Vida','Pop, Rock',2008,242],['Adele','Rolling in the Deep','21','Pop, Soul',2010,228],['Shadmehr Aghili','Taghdir','Taghdir','Persian Pop',2009,261],['Mohsen Yeganeh','Behet Ghol Midam','Behet Ghol Midam','Persian Pop',2016,281],['Siavash Ghomayshi','Baroon','Baroon','Persian Pop',2013,254],['Googoosh','Talagh','Talagh','Persian Pop, Classic',1976,240],['Dariush','Shaghayegh','Shaghayegh','Persian Pop',1989,292],['Hayedeh','Soghati','Soghati','Persian Traditional',1984,312],['Homayoun Shajarian','Chera Rafti','Rag-e Khab','Persian Classical',2003,341],['Ebi','Khalij','Khalij-e Fars','Persian Pop',2006,288],['Daft Punk','Get Lucky','Random Access Memories','Electronic, Disco',2013,369],['Avicii','Wake Me Up','True','Electronic, House',2013,249],['Calvin Harris','Summer','Motion','Electronic, EDM',2014,222],['David Guetta','Titanium','Nothing but the Beat','Electronic, House',2011,245],['The Prodigy','Breathe','The Fat of the Land','Electronic, Big Beat',1996,242],['deadmau5','Strobe','For Lack of a Better Name','Electronic, Progressive House',2009,637],['Robert Miles','Children','Dreamland','Trance, Electronic',1995,430],['Sade','Smooth Operator','Diamond Life','R&B, Soul',1984,299],['Alicia Keys','Fallin’','Songs in A Minor','R&B, Soul',2001,210],['John Legend','All of Me','Love in the Future','R&B, Soul',2013,269],['Frank Sinatra','Fly Me to the Moon','It Might as Well Be Swing','Jazz',1964,147],['Nina Simone','Feeling Good','I Put a Spell on You','Jazz, Soul',1965,177],['Ludovico Einaudi','Experience','In a Time Lapse','Classical',2013,315],['Hans Zimmer','Time','Inception OST','Soundtrack, Classical',2010,275],['Metallica','Nothing Else Matters','Metallica','Metal',1991,388],['System of a Down','Chop Suey!','Toxicity','Metal, Alternative',2001,210],['Rammstein','Du Hast','Sehnsucht','Metal, Industrial',1997,234],['Johnny Cash','Hurt','American IV','Country',2002,218],['Dolly Parton','Jolene','Jolene','Country',1973,162],['Kino','Gruppa Krovi','Gruppa Krovi','Rock, Post-Punk',1988,286],['Miyagi & Endspiel','Minor','Minor','Hip-Hop',2020,201],['Molchat Doma','Sudno','Etazhi','Post-Punk, Electronic',2018,141],['Amr Diab','Tamally Maak','Tamally Maak','Arabic Pop',2000,263],['Fairuz','Kifak Inta','Kifak Inta','Arabic, Classical',1991,300],['Bob Marley','Three Little Birds','Exodus','Reggae',1977,180],['Gipsy Kings','Bamboléo','Gipsy Kings','Latin, Flamenco',1987,219]];
function bucketOf(g){g=String(g||'').toLowerCase();if(/phonk|funk/.test(g))return'Phonk / Funk';if(/jazz|classic|orchestra/.test(g))return'Jazz / Classical';if(/hip|rap|trap|drill|grime|pop|rock|grunge|punk|emo|alternative/.test(g))return'Hip-Hop / Pop / Rock';if(/electronic|electronica|edm|house|techno|trance|dubstep|drum and bass|dnb|synthwave|electro|dance/.test(g))return'Electronic';if(/metal/.test(g))return'Metal';if(/country|bluegrass/.test(g))return'Country';if(/r ?& ?b|rnb|soul/.test(g))return'R&B / Soul';return'Other'}
var SEED_SONGS=SEED.map(function(r,i){return{id:9000+i,artist:r[0],title:r[1],album:r[2],genre:r[3],year:r[4],dur:r[5],bucket:bucketOf(r[3]),channel_msg_id:null,demo:true}});
var BC={'Phonk / Funk':'#e879f9','Hip-Hop / Pop / Rock':'#fbbf24','Electronic':'#22d3ee','Jazz / Classical':'#c084fc','Metal':'#fb7185','Country':'#fb923c','R&B / Soul':'#34d399','Other':'#a78bfa'};
var S={lang:'fa',tab:'library',genre:'All',q:'',sort:'title',page:0,pages:1,total:0,songs:[],loading:false,error:false,demo:false,genres:[],favs:{},recent:[],queue:[],qi:-1,playing:false,dur:0,cur:0,shuffle:false,repeat:0,muted:false,vol:.9,speed:1,selectMode:false,sel:{},saved:[],playlists:[],activePl:null,drawerSong:null,npOpen:false,seekDrag:false,sleepEnd:0,vizStyle:0,accent:'violet',compact:false};
var detailCache={},versionsCache={},audio=new Audio(),AC=null,master=null,noiseBuf=null,synth=null,synthTimer=null,playMode=null,unlocked=false,vizBars=[],searchTimer=null,saveTimer=null,dragCtx=null,modalState=null;
audio.preload='metadata';
function t(k){var d=I18N[S.lang]||I18N.en;return d[k]||I18N.en[k]||k}function tf(k,n){return t(k).replace('{n}',fmt(n))}function fmt(n){try{return Number(n||0).toLocaleString(S.lang==='fa'?'fa-IR':S.lang)}catch(e){return String(n)}}function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}function ico(n,c){return'<svg class="ic '+(c||'')+'"><use href="#i-'+n+'"/></svg>'}function hashStr(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var x=Math.imul(a^a>>>15,1|a);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}}function fmtTime(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}function haptic(k){try{if(TG&&TG.HapticFeedback){if(k==='success'||k==='error')TG.HapticFeedback.notificationOccurred(k);else TG.HapticFeedback.impactOccurred(k||'light')}}catch(e){}}function bcolor(b){return BC[b]||BC.Other}function artColors(s){var h=hashStr((s.id||0)+'|'+s.title+'|'+s.artist),b=bcolor(s.bucket||bucketOf(s.genre)),p=[[b,'#a855f7'],[b,'#22d3ee'],['#7c3aed',b],[b,'#fb7185'],['#e879f9',b]][h%5];return{css:'linear-gradient('+(100+h%140)+'deg,'+p[0]+','+p[1]+')',a:p[0],b:p[1]}}function initials(s){var w=String(s.title||'?').trim().split(/\s+/);return((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase()}function badgeText(s){return String(s.genre||'').split(',')[0].trim()||t('other')}function ago(ts){var d=Math.max(0,Date.now()-ts);if(d<60000)return t('agoNow');if(d<3600000)return tf('agoMin',Math.floor(d/60000));if(d<86400000)return tf('agoHr',Math.floor(d/3600000));return tf('agoDay',Math.floor(d/86400000))}function curSong(){return S.queue[S.qi]||null}function isFav(id){return!!S.favs[id]}function uid(){return'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}function activePl(){return S.playlists.find(function(p){return p.id===S.activePl})||null}function plInitials(n){var w=String(n||'GR').trim().split(/\s+/);return((w[0]||'G')[0]+(w[1]?w[1][0]:'')).toUpperCase()}function plCoverCss(p){var h=hashStr(p.id+p.name),c=['#a855f7','#e879f9','#22d3ee','#fb7185','#818cf8'];return'linear-gradient('+(110+h%120)+'deg,'+c[h%5]+','+c[(h+2)%5]+')'}function copyText(x){if(navigator.clipboard)return navigator.clipboard.writeText(x);var a=document.createElement('textarea');a.value=x;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}a.remove();return Promise.resolve()}
function loadPrefs(){try{var requestedLang=(new URLSearchParams(location.search).get('lang')||'').slice(0,2);var p=JSON.parse(localStorage.getItem('grove.violet.v2')||'null');if(p)['lang','favs','recent','saved','playlists','accent'].forEach(function(k){if(p[k]!=null)S[k]=p[k]});if(I18N[requestedLang])S.lang=requestedLang;if(!p)return;if(Array.isArray(p.queue)){S.queue=p.queue.slice(0,200);S.qi=Math.min(p.qi==null?-1:p.qi,S.queue.length-1)}if(typeof p.vol==='number')S.vol=p.vol;S.muted=!!p.muted;S.shuffle=!!p.shuffle;S.repeat=p.repeat||0;S.speed=p.speed||1;S.vizStyle=p.vizStyle||0;S.compact=!!p.compact}catch(e){}}
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(function(){try{localStorage.setItem('grove.violet.v2',JSON.stringify({lang:S.lang,favs:S.favs,recent:S.recent.slice(0,60),queue:S.queue.slice(0,200),qi:S.qi,saved:S.saved,playlists:S.playlists,vol:S.vol,muted:S.muted,shuffle:S.shuffle,repeat:S.repeat,speed:S.speed,vizStyle:S.vizStyle,accent:S.accent,compact:S.compact}))}catch(e){}},250)}
function setupTG(){if(!TG)return;try{TG.ready();TG.expand();if(TG.disableVerticalSwipes)TG.disableVerticalSwipes();if(TG.setHeaderColor)TG.setHeaderColor('#0b0713');if(TG.setBackgroundColor)TG.setBackgroundColor('#0b0713');var setVh=function(){var h=TG.viewportStableHeight||TG.viewportHeight;if(h)document.documentElement.style.setProperty('--vh',h+'px')};setVh();TG.onEvent('viewportChanged',setVh);TG.BackButton.onClick(function(){if($('modal').classList.contains('open'))return closeModal();if($('langMenu').classList.contains('open')||$('themeMenu').classList.contains('open')||$('sleepMenu').classList.contains('open'))return closeMenus();if($('drawer').classList.contains('open'))return closeDrawer();if(S.npOpen)return closeNP();if(S.selectMode)return exitSelect();try{TG.close()}catch(e){}});if(!localStorage.getItem('grove.violet.v2')&&!new URLSearchParams(location.search).get('lang')){var lc=(TG.initDataUnsafe&&TG.initDataUnsafe.user&&TG.initDataUnsafe.user.language_code||'').slice(0,2);if(I18N[lc])S.lang=lc}}catch(e){}}
function updateBackBtn(){if(!TG||!TG.BackButton)return;var need=S.npOpen||$('drawer').classList.contains('open')||S.selectMode||$('modal').classList.contains('open')||$('langMenu').classList.contains('open')||$('themeMenu').classList.contains('open')||$('sleepMenu').classList.contains('open');try{need?TG.BackButton.show():TG.BackButton.hide()}catch(e){}}
function apiGet(p,attempt){attempt=attempt||0;var c=new AbortController(),to=setTimeout(function(){c.abort()},15000);return fetch(p,{signal:c.signal,cache:'no-store',headers:{Accept:'application/json'}}).then(function(r){clearTimeout(to);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).catch(function(e){clearTimeout(to);if(attempt<2){return new Promise(function(resolve){setTimeout(resolve,350*Math.pow(2,attempt))}).then(function(){return apiGet(p,attempt+1)})}throw e})}
function getDetail(id){if(detailCache[id])return Promise.resolve(detailCache[id]);if(S.demo)return Promise.resolve(SEED_SONGS.find(function(x){return x.id===id}));if(!Number.isInteger(Number(id))||Number(id)<=0)return Promise.resolve(null);return apiGet('/api/app/song?id='+encodeURIComponent(id)).then(function(d){detailCache[id]=d.song;return d.song}).catch(function(){return null})}
function getVersions(s){if(!s)return Promise.resolve([]);if(versionsCache[s.id])return Promise.resolve(versionsCache[s.id]);if(S.demo||s.demo){var o=[];if(Number(s.id)%4===0)o.push({id:Number(s.id)*10+1,label:'Sped Up',file_id:null,demo:true});if(Number(s.id)%6===0)o.push({id:Number(s.id)*10+2,label:'Slowed + Reverb',file_id:null,demo:true});versionsCache[s.id]=o;return Promise.resolve(o)}if(!Number.isInteger(Number(s.id))||Number(s.id)<=0)return Promise.resolve([]);return apiGet('/api/app/versions?id='+encodeURIComponent(s.id)).then(function(d){versionsCache[s.id]=d.versions||[];return versionsCache[s.id]}).catch(function(){return[]})}
function demoQuery(){var q=S.q.toLowerCase(),a=SEED_SONGS.filter(function(s){return(S.genre==='All'||s.bucket===S.genre)&&(!q||s.title.toLowerCase().indexOf(q)>=0||s.artist.toLowerCase().indexOf(q)>=0)});a.sort(function(x,y){if(S.sort==='artist')return x.artist.toLowerCase()<y.artist.toLowerCase()?-1:1;if(S.sort==='newest')return y.id-x.id;return x.title.toLowerCase()<y.title.toLowerCase()?-1:1});return a}
function loadGenres(){return apiGet('/api/app/genres').then(function(d){S.demo=false;S.genres=[{name:'All',count:d.total}].concat(d.genres||[]);S.total=d.total||0;$('demo').hidden=true;renderChips();renderTicker();renderStats();return true}).catch(function(e){S.demo=false;S.genres=[{name:'All',count:0}];S.total=0;$('demo').hidden=true;S.error=true;renderChips();renderTicker();renderStats();$('list').innerHTML='<div class="state">'+esc(t('errSub'))+'<br><button class="btn" id="retryLoad">'+esc(t('retry'))+'</button></div>';var rb=$('retryLoad');if(rb)rb.onclick=function(){S.error=false;loadGenres().then(function(){return loadSongs(true)})};return false})}
function loadSongs(reset){if(S.loading)return Promise.resolve();if(reset){S.page=0;S.songs=[];S.error=false}S.loading=true;renderList();renderMore();var done=function(){S.loading=false;renderAll()};if(S.demo)return new Promise(function(r){setTimeout(r,150)}).then(function(){var a=demoQuery();S.total=a.length;S.pages=Math.max(1,Math.ceil(a.length/LIMIT));S.page=Math.min(S.page,S.pages-1);S.songs=a.slice(0,(S.page+1)*LIMIT);done()});return apiGet('/api/app/songs?genre='+encodeURIComponent(S.genre)+'&q='+encodeURIComponent(S.q)+'&sort='+S.sort+'&page='+S.page+'&limit='+LIMIT).then(function(d){S.total=d.total||0;S.pages=d.total_pages||1;S.page=d.page||0;S.songs=reset?(d.songs||[]):S.songs.concat(d.songs||[]);done()}).catch(function(){S.loading=false;if(reset&&!S.songs.length){S.error=true;renderList();renderMore();var eb=$('retryLoad');if(eb)eb.onclick=function(){S.error=false;loadGenres().then(function(ok){if(ok)loadSongs(true)})}}else toast(t('errSub'),'bad')})}
function loadMore(){if(S.loading||S.page>=S.pages-1)return Promise.resolve();S.page++;return loadSongs(false)}
function visibleSongs(){var a;if(S.tab==='library')a=S.songs;else if(S.tab==='favorites')a=Object.keys(S.favs).map(function(k){return S.favs[k]});else if(S.tab==='recent')a=S.recent.slice();else if(S.tab==='playlists'&&activePl())a=activePl().tracks.slice();else a=[];if(S.tab!=='library'){var q=S.q.toLowerCase();if(q)a=a.filter(function(s){return s.title.toLowerCase().indexOf(q)>=0||s.artist.toLowerCase().indexOf(q)>=0});if(S.tab!=='playlists')a=a.slice().sort(function(x,y){if(S.sort==='artist')return x.artist.toLowerCase()<y.artist.toLowerCase()?-1:1;if(S.sort==='title')return x.title.toLowerCase()<y.title.toLowerCase()?-1:1;return(y._at||0)-(x._at||0)})}return a}
function renderStats(){$('statSongs').textContent=fmt(S.demo?SEED_SONGS.length:S.total);$('statGenres').textContent=fmt(Math.max(0,S.genres.length-1));$('statFavs').textContent=fmt(Object.keys(S.favs).length)}
function renderTabs(){['Lib','Fav','Pl','Rec'].forEach(function(k,i){var v=[S.demo?SEED_SONGS.length:S.total,Object.keys(S.favs).length,S.playlists.length,S.recent.length][i];$('cnt'+k).textContent=fmt(v)});$('tabs').querySelectorAll('button').forEach(function(b){b.classList.toggle('cur',b.dataset.tab===S.tab)});document.body.dataset.tab=S.tab;document.body.classList.toggle('pl-detail',S.tab==='playlists'&&!!activePl())}
function renderTicker(){var n=S.genres.length?S.genres.slice(1).map(function(g){return g.name}):['Phonk','Funk','Hip-Hop','Pop','Rock','Electronic','Jazz','Metal'];var h=n.map(function(x){return'<span style="color:'+bcolor(x)+'">'+esc(x.toUpperCase())+'</span><b>✦</b>'}).join('');$('tickerTrack').innerHTML=h+h}
function renderChips(){$('chips').innerHTML=S.genres.map(function(g){var c=g.name==='All'?'#a855f7':bcolor(g.name),cur=S.genre===g.name,l=g.name==='All'?t('all'):(g.name==='Other'?t('other'):g.name);return'<button class="chip'+(cur?' cur':'')+'" data-genre="'+esc(g.name)+'" style="'+(cur?'border-color:'+c+';background:'+c+'1f;color:'+c:'')+'"><span class="dot" style="background:'+c+';color:'+c+'"></span>'+esc(l)+'<em>'+fmt(g.count)+'</em></button>'}).join('')}
function renderSaved(){$('savedChips').innerHTML=S.saved.map(function(v,i){return'<button class="sv" data-vi="'+i+'">'+ico('star','sm')+esc(v.name)+'<span class="x" data-vdel="'+i+'">'+ico('close','sm')+'</span></button>'}).join('')}
function rowHTML(s,i,o){o=o||{};var ac=artColors(s),cur=curSong(),pl=cur&&String(cur.id)===String(s.id),bc=bcolor(s.bucket||bucketOf(s.genre)),sub=esc(s.artist);if(S.tab==='recent'&&s._at)sub+=' · '+esc(ago(s._at));return'<div class="row'+(pl?' playing'+(S.playing?'':' paused'):'')+(S.sel[s.id]?' selected':'')+'" data-id="'+esc(s.id)+'" data-idx="'+i+'" style="animation-delay:'+Math.min(i*25,250)+'ms">'+(o.drag?'<span class="grip" data-act="drag">'+ico('grip')+'</span>':'')+'<span class="ck">'+ico('check')+'</span><div class="thumb" style="background:'+ac.css+'"><span>'+esc(initials(s))+'</span><div class="thumb-play">'+ico('play')+'</div><div class="thumb-eq"><i></i><i></i><i></i></div></div><div class="meta"><div class="rtitle">'+esc(s.title)+'</div><div class="rartist">'+sub+'</div></div><span class="gb" style="color:'+bc+';background:'+bc+'14;border-color:'+bc+'45">'+esc(badgeText(s))+'</span>'+(o.del?'<button class="ib bad" data-act="pldel">'+ico('close')+'</button>':'')+'<button class="ib heart'+(isFav(s.id)?' on':'')+'" data-act="fav">'+ico('heart')+'</button><button class="ib" data-act="info">'+ico('info')+'</button></div>'}
function renderListHead(){var pl=activePl(),cards=S.tab==='playlists'&&!pl,a=visibleSongs(),can=a.length>0&&!cards;$('listTitle').textContent=cards?t('playlists'):(pl?pl.name:t(S.tab));$('listCount').textContent=cards?(fmt(S.playlists.length)+' '+t('playlists')):(S.tab==='library'?t('showing').replace('{a}',fmt(a.length)).replace('{b}',fmt(S.total)):tf('tracks',a.length));$('playAllBtn').style.display=can?'inline-flex':'none';$('shuffleAllBtn').style.display=can?'inline-flex':'none';$('clearRecentBtn').style.display=S.tab==='recent'?'inline-flex':'none';$('newPlBtn').style.display=cards?'inline-flex':'none';$('selectAllWrap').style.display=S.selectMode&&can?'inline-flex':'none';var all=a.length>0&&a.every(function(s){return S.sel[s.id]});$('selectAll').style.background=all?'var(--a)':'';$('selectAll').style.borderColor=all?'var(--a)':'';$('selectAll').querySelector('.ic').style.opacity=all?1:0}
function renderPlaylistHero(){var pl=activePl();if(!pl){$('plHero').style.display='none';return}$('plHero').style.display='flex';$('plCover').style.background=plCoverCss(pl);$('plCover').textContent=plInitials(pl.name);$('plName').textContent=pl.name;$('plCount').textContent=tf('tracks',pl.tracks.length)}
function renderList(){renderListHead();renderPlaylistHero();var el=$('list');el.classList.remove('cards');var pl=activePl();if(S.tab==='library'&&S.loading&&!S.songs.length){el.innerHTML=Array.from({length:7},function(){return'<div class="skel"><i class="a"></i><i class="b"></i><i class="c"></i></div>'}).join('');return}if(S.tab==='library'&&S.error){el.innerHTML='<div class="state"><div class="art">'+ico('alert')+'</div><h3>'+t('errTitle')+'</h3><p>'+t('errSub')+'</p><button class="btn" id="retryBtn">'+t('retry')+'</button></div>';return}if(S.tab==='playlists'&&!pl){el.classList.add('cards');var ps=S.playlists.filter(function(p){return!S.q||p.name.toLowerCase().indexOf(S.q.toLowerCase())>=0});el.innerHTML=ps.map(function(p,i){return'<div class="pl-card" data-plid="'+p.id+'" style="animation-delay:'+Math.min(i*40,250)+'ms"><div class="cover" style="background:'+plCoverCss(p)+'">'+esc(plInitials(p.name))+'</div><div class="pname">'+esc(p.name)+'</div><div class="pcount">'+tf('tracks',p.tracks.length)+'</div></div>'}).join('')+'<div class="pl-card new" data-act="newpl">'+ico('plus')+'<span>'+t('newPlaylist')+'</span></div>';return}var a=visibleSongs();if(!a.length){var k=S.tab==='favorites'?'noFavs':S.tab==='recent'?'noRecent':'noResults',ic=S.tab==='favorites'?'heart':S.tab==='recent'?'clock':pl?'layers':'search',act=(S.tab==='library'&&(S.q||S.genre!=='All'))?'<button class="btn" id="clearFiltersBtn">'+t('clearFilters')+'</button>':(pl?'<button class="btn p" id="browseLibBtn">'+t('library')+'</button>':'');el.innerHTML='<div class="state"><div class="art">'+ico(ic)+'</div><h3>'+t(k)+'</h3><p>'+t(k+'Sub')+'</p>'+act+'</div>';return}el.innerHTML=a.map(function(s,i){return rowHTML(s,i,{drag:!!pl&&!S.q,del:!!pl})}).join('')}
function renderMore(){var show=S.tab==='library'&&!S.error&&S.songs.length>0&&S.page<S.pages-1;$('more').hidden=!show;$('moreBtn').classList.toggle('load',S.loading);$('moreInfo').textContent=t('showing').replace('{a}',fmt(S.songs.length)).replace('{b}',fmt(S.total))}
function renderSelBar(){var n=Object.keys(S.sel).length;$('selBar').hidden=!S.selectMode;document.body.classList.toggle('selecting',S.selectMode);$('selectBtn').classList.toggle('on',S.selectMode);$('selCount').textContent=tf('selected',n);$('selQueue').disabled=!n;$('selFav').disabled=!n;$('selPl').disabled=!n}
function renderPlayer(){var s=curSong(),has=!!s;$('player').hidden=!has;document.body.classList.toggle('has-player',has);document.body.classList.toggle('is-playing',has&&S.playing);$('muteBtn').classList.toggle('on',S.muted);$('muteIco').setAttribute('href',S.muted?'#i-mute':'#i-vol');if(!has)return;var ac=artColors(s);$('pThumb').style.background=ac.css;$('pThumb').textContent=initials(s);$('pTitle').textContent=s.title;$('pArtist').textContent=s.artist;$('pPlayIco').setAttribute('href',S.playing?'#i-pause':'#i-play');$('npPlayIco').setAttribute('href',S.playing?'#i-pause':'#i-play');$('pFav').classList.toggle('on',isFav(s.id));$('pFav').querySelector('.ic').style.fill=isFav(s.id)?'var(--pink)':'none';$('pQueueCnt').textContent=fmt(S.queue.length);renderSeek();updateSleepUI()}
function renderSeek(){var p=S.dur>0?Math.min(1,S.cur/S.dur):0;$('pSeek').style.setProperty('--p',p);$('npSeek').style.setProperty('--p',p);$('npCur').textContent=fmtTime(S.cur);$('npDur').textContent=fmtTime(S.dur)}
function vinylSVG(s){var ac=artColors(s),gid='vg'+hashStr(s.id+s.title),g=[88,79,70,61,52].map(function(r){return'<circle cx="100" cy="100" r="'+r+'" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1.2"/>'}).join('');return'<svg class="vinyl" viewBox="0 0 200 200"><defs><radialGradient id="'+gid+'" cx="35%" cy="30%"><stop offset="0" stop-color="'+ac.a+'"/><stop offset="1" stop-color="'+ac.b+'"/></radialGradient></defs><circle cx="100" cy="100" r="98" fill="#0e0918" stroke="#322650" stroke-width="1.5"/>'+g+'<circle cx="100" cy="100" r="40" fill="url(#'+gid+')"/><text x="100" y="94" text-anchor="middle" font-family="Unbounded,Vazirmatn,sans-serif" font-weight="900" font-size="20" fill="#fff">'+esc(initials(s))+'</text><text x="100" y="114" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-weight="700" font-size="7.5" fill="rgba(255,255,255,.7)">GROVE</text><circle cx="100" cy="100" r="5" fill="#0b0713"/></svg>'}
function badgesHTML(s){var gs=String(s.genre||'').split(',').map(function(x){return x.trim()}).filter(Boolean).slice(0,3);if(!gs.length)gs=[t('other')];var c=bcolor(s.bucket||bucketOf(s.genre));return gs.map(function(g){return'<span class="gb" style="display:inline-block;color:'+c+';background:'+c+'14;border-color:'+c+'45">'+esc(g)+'</span>'}).join('')}
function renderNP(){var s=curSong();if(!s)return;var ac=artColors(s);$('npArt').innerHTML=vinylSVG(s);$('npGlow').style.background='radial-gradient(circle,'+ac.a+','+ac.b+' 70%,transparent)';$('npTitle').textContent=s.title;$('npArtist').textContent=s.artist;$('npBadges').innerHTML=badgesHTML(s);$('npFav').classList.toggle('on',isFav(s.id));$('npFav').querySelector('.ic').style.fill=isFav(s.id)?'var(--pink)':'none';$('npChannel').hidden=!(s.channel_msg_id>0);$('npShuffle').classList.toggle('on',S.shuffle);$('npRepeat').classList.toggle('on',S.repeat>0);$('npRepeatOne').hidden=S.repeat!==2;$('npVol').value=Math.round(S.vol*100);$('npSpeed').value=String(S.speed);renderViz();renderSeek();renderQueue();updateSleepUI()}
function renderQueue(){$('npQueueCnt').textContent=fmt(S.queue.length);$('queueList').innerHTML=S.queue.length?S.queue.map(function(s,i){var ac=artColors(s);return'<div class="qrow'+(i===S.qi?' cur':'')+'" data-idx="'+i+'"><span class="grip" data-act="drag">'+ico('grip')+'</span><div class="thumb" style="background:'+ac.css+'" data-act="jump"><span>'+esc(initials(s))+'</span></div><div class="meta" data-act="jump"><div class="rtitle">'+esc(s.title)+'</div><div class="rartist">'+esc(s.artist)+'</div></div><button class="ib" data-act="qup" '+(i===0?'disabled':'')+'>'+ico('up')+'</button><button class="ib" data-act="qdown" '+(i===S.queue.length-1?'disabled':'')+'>'+ico('down')+'</button><button class="ib bad" data-act="qdel">'+ico('close')+'</button></div>'}).join(''):'<div class="q-empty">'+t('queueEmpty')+'</div>'}
function renderPlayingRow(){var c=curSong();$('list').querySelectorAll('.row').forEach(function(r){var on=c&&String(c.id)===r.dataset.id;r.classList.toggle('playing',!!on);r.classList.toggle('paused',!!on&&!S.playing)})}
function renderViz(){var v=$('npViz');v.className=S.vizStyle?'orb':'';vizBars=[];if(S.vizStyle){v.innerHTML='<div class="orb-ring" style="width:60px;height:60px"></div><div class="orb-ring" style="width:90px;height:90px"></div><div class="orb-core"></div>';vizBars=[{el:v.querySelector('.orb-core'),core:true}].concat([].slice.call(v.querySelectorAll('.orb-ring')).map(function(el){return{el:el,ring:true}}))}else{v.innerHTML=Array.from({length:28},function(){return'<i></i>'}).join('');vizBars=[].slice.call(v.children).map(function(el,i){return{el:el,ph:Math.random()*6.28,sp:.8+Math.random()*2.2,i:i}})}}
setInterval(function(){if(!S.npOpen||!vizBars.length)return;var n=performance.now()/1000;vizBars.forEach(function(b,i){if(b.core)b.el.style.transform='scale('+(S.playing?.9+.35*Math.abs(Math.sin(n*3)):.85)+')';else if(b.ring){b.el.style.transform='scale('+(S.playing?1+.25*Math.abs(Math.sin(n*2+i)):.9)+')';b.el.style.opacity=S.playing?.2+.35*Math.abs(Math.sin(n*2.4+i)):.15}else b.el.style.transform='scaleY('+(S.playing?.2+.8*Math.abs(Math.sin(n*b.sp+b.ph))*(.65+.35*Math.random()):.12)+')'})},130);
function renderAll(){renderStats();renderTabs();renderChips();renderSaved();renderList();renderMore();renderSelBar();renderPlayer();if(S.npOpen)renderNP()}
function toast(m,type,action){type=type||'info';var box=$('toasts');while(box.children.length>=3)box.removeChild(box.firstChild);var el=document.createElement('div');el.className='toast '+type;el.innerHTML=ico(type==='ok'?'check':type==='bad'||type==='warn'?'alert':'info')+'<span>'+esc(m)+'</span>'+(action?'<button class="t-act">'+esc(action.label)+'</button>':'');var kill=function(){el.classList.add('out');setTimeout(function(){el.remove()},260)};if(action)el.querySelector('.t-act').onclick=function(){action.fn();kill()};box.appendChild(el);setTimeout(kill,action?6000:3800)}
function ensureAC(){if(AC)return true;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return false;AC=new C();master=AC.createGain();master.gain.value=S.muted?0:S.vol*.85;master.connect(AC.destination);noiseBuf=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);var d=noiseBuf.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return true}catch(e){AC=null;return false}}
function unlockAudio(){if(unlocked)return;unlocked=true;try{ensureAC();if(AC&&AC.state==='suspended')AC.resume();audio.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';var p=audio.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
function applyVolume(){audio.volume=S.vol;audio.muted=S.muted;if(master)master.gain.setTargetAtTime(S.muted?0:S.vol*.85,AC.currentTime,.04)}
function applySpeed(){audio.playbackRate=S.speed;if(synth){var e=synthElapsed();synth.spb=60/synth.bpm/2/S.speed;synth.t0=synth.clock()-e;synth.step=Math.floor(e/synth.spb)}persist()}
function midiFreq(m){return 440*Math.pow(2,(m-69)/12)}function tone(bus,f,time,dur,type,g){var o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;gn.gain.setValueAtTime(0,time);gn.gain.linearRampToValueAtTime(g,time+.02);gn.gain.exponentialRampToValueAtTime(.0008,time+dur);o.connect(gn);gn.connect(bus);o.start(time);o.stop(time+dur+.05)}function hat(bus,time,g){var s=AC.createBufferSource();s.buffer=noiseBuf;var f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=7000;var gn=AC.createGain();gn.gain.setValueAtTime(g,time);gn.gain.exponentialRampToValueAtTime(.0008,time+.05);s.connect(f);f.connect(gn);gn.connect(bus);s.start(time);s.stop(time+.08)}
function startSynth(s,off){var has=ensureAC();if(has&&AC.state==='suspended')AC.resume();var r=rng(hashStr(s.id+'|'+s.title)),bpm=84+Math.floor(r()*40),root=45+Math.floor(r()*7),scale=[0,3,5,7,10],progs=[[0,3,4,3],[0,2,3,4],[0,4,2,3],[0,1,3,4]],bus=has?AC.createGain():null;if(bus){bus.gain.value=1;bus.connect(master)}var spb=60/bpm/2/S.speed,clock=function(){return has?AC.currentTime:performance.now()/1000};synth={song:s,bpm:bpm,root:root,scale:scale,prog:progs[Math.floor(r()*progs.length)],lead:Math.floor(r()*5),spb:spb,bus:bus,hasAC:has,clock:clock,t0:clock()-(off||0),step:Math.floor((off||0)/spb)};clearInterval(synthTimer);synthTimer=setInterval(function(){if(!synth||!S.playing||!synth.hasAC)return;var ahead=AC.currentTime+.28;while(synth.t0+synth.step*synth.spb<ahead){var time=synth.t0+synth.step*synth.spb;if(time>=AC.currentTime-.02)synthNote(synth.step,time);synth.step++}},90)}
function synthNote(i,time){var st=synth;if(!st||!st.bus)return;var bar=Math.floor(i/8)%4,deg=st.prog[bar],root=st.root+st.scale[deg%5]+12*Math.floor(deg/5),s=i%8;if(s===0){tone(st.bus,midiFreq(root),time,st.spb*7.5,'sawtooth',.028);tone(st.bus,midiFreq(root+st.scale[2]),time,st.spb*7.5,'sawtooth',.022);tone(st.bus,midiFreq(root+st.scale[4]),time,st.spb*7.5,'triangle',.03)}if(s===0||s===4||(s===6&&bar%2===1))tone(st.bus,midiFreq(root-12),time,st.spb*1.7,'square',.075);hat(st.bus,time,s%2===1?.05:.026);if(s%2===0){var idx=(st.lead+i*3+bar)%5,oct=((i>>3)%2)*12;tone(st.bus,midiFreq(st.root+24+st.scale[idx]+oct),time,st.spb*1.4,'triangle',.055)}}
function synthElapsed(){return synth?Math.max(0,synth.clock()-synth.t0):0}function pauseSynth(){clearInterval(synthTimer);synthTimer=null;if(synth)synth.pausedAt=synthElapsed()}function resumeSynth(){if(!synth)return;var off=synth.pausedAt||0;synth.t0=synth.clock()-off;synth.step=Math.floor(off/synth.spb);clearInterval(synthTimer);synthTimer=setInterval(function(){if(!synth||!S.playing||!synth.hasAC)return;var ahead=AC.currentTime+.28;while(synth.t0+synth.step*synth.spb<ahead){var time=synth.t0+synth.step*synth.spb;if(time>=AC.currentTime-.02)synthNote(synth.step,time);synth.step++}},90)}function stopSynth(){clearInterval(synthTimer);synthTimer=null;if(synth&&synth.bus){try{synth.bus.gain.setTargetAtTime(0,AC.currentTime,.05);var b=synth.bus;setTimeout(function(){try{b.disconnect()}catch(e){}},400)}catch(e){}}synth=null}function stopAllAudio(){try{audio.pause()}catch(e){}stopSynth();playMode=null}
function addRecent(s){S.recent=S.recent.filter(function(x){return x.id!==s.id});S.recent.unshift(Object.assign({},s,{_at:Date.now()}));if(S.recent.length>60)S.recent.length=60;persist();renderTabs();if(S.tab==='recent')renderList()}
function playCurrent(){var s=curSong();if(!s)return;S.playing=true;S.cur=0;S.dur=s.dur||0;renderPlayer();renderNP();renderPlayingRow();addRecent(s);syncMediaSession(s);stopAllAudio();var begin=function(song){if(song.file_id){playMode='file';audio.src='/audio/'+encodeURIComponent(song.file_id);audio.currentTime=0;applyVolume();applySpeed();var p=audio.play();if(p&&p.catch)p.catch(function(){S.playing=false;renderPlayer();renderPlayingRow();toast(t('playFail'),'warn')})}else if(S.demo||song.demo){playMode='synth';if(!S.dur)S.dur=150+(hashStr(song.title)%120);applyVolume();startSynth(song,0)}else{S.playing=false;renderPlayer();renderPlayingRow();toast(t('noAudio'),'warn')}};if(s.file_id||s.demo||S.demo)begin(s);else getDetail(s.id).then(function(d){if(d)Object.assign(s,d);if(curSong()===s)begin(s)});haptic('light')}
function setQueueAndPlay(a,i){S.queue=a.slice(0,200);S.qi=Math.max(0,Math.min(i,S.queue.length-1));persist();playCurrent()}function playFromList(id){var a=visibleSongs(),i=a.findIndex(function(s){return String(s.id)===String(id)});if(i>=0)setQueueAndPlay(a,i)}
function togglePlay(){unlockAudio();if(!curSong())return;if(S.playing){S.playing=false;if(playMode==='file')audio.pause();else pauseSynth()}else{if(!playMode){playCurrent();return}S.playing=true;if(playMode==='file'){var p=audio.play();if(p&&p.catch)p.catch(function(){S.playing=false;renderPlayer();toast(t('playFail'),'warn')})}else resumeSynth()}renderPlayer();renderPlayingRow();haptic('light')}
function nextTrack(auto){if(!S.queue.length)return;if(S.repeat===2&&auto){seekTo(0);if(!S.playing)togglePlay();return}var n;if(S.shuffle&&S.queue.length>1){do{n=Math.floor(Math.random()*S.queue.length)}while(n===S.qi)}else n=S.qi+1;if(n>=S.queue.length){if(S.tab==='library'&&!S.demo&&S.page<S.pages-1){loadMore().then(function(){if(S.songs.length>S.queue.length)S.queue=S.songs.slice(0,200);if(S.qi+1<S.queue.length){S.qi++;persist();playCurrent()}else if(S.repeat===1){S.qi=0;persist();playCurrent()}else{S.playing=false;renderPlayer();renderPlayingRow()}});return}if(S.repeat===1)n=0;else{S.playing=false;S.cur=S.dur;stopAllAudio();renderPlayer();renderPlayingRow();renderSeek();return}}S.qi=n;persist();playCurrent()}
function prevTrack(){if(!S.queue.length)return;if(S.cur>3){seekTo(0);return}S.qi=S.qi>0?S.qi-1:(S.repeat===1?S.queue.length-1:0);persist();playCurrent()}
function seekTo(sec){sec=Math.max(0,Math.min(sec,S.dur||0));S.cur=sec;if(playMode==='file'){try{audio.currentTime=sec}catch(e){}}else if(synth){synth.t0=synth.clock()-sec;synth.step=Math.floor(sec/synth.spb);synth.pausedAt=sec}renderSeek()}
audio.addEventListener('loadedmetadata',function(){if(playMode==='file'&&isFinite(audio.duration)&&audio.duration>0){S.dur=audio.duration;renderSeek()}});audio.addEventListener('ended',function(){if(playMode==='file')nextTrack(true)});audio.addEventListener('error',function(){if(playMode==='file'&&S.playing){S.playing=false;renderPlayer();renderPlayingRow();toast(t('playFail'),'bad')}});
setInterval(function(){if(!S.playing||S.seekDrag)return;if(playMode==='file'){S.cur=audio.currentTime||0;if(isFinite(audio.duration)&&audio.duration>0)S.dur=audio.duration}else if(playMode==='synth'){S.cur=synthElapsed();if(S.cur>=S.dur){nextTrack(true);return}}renderSeek()},250);
function syncMediaSession(s){try{if(!('mediaSession'in navigator))return;navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:s.artist,album:s.album||'Grove'});navigator.mediaSession.setActionHandler('play',function(){if(!S.playing)togglePlay()});navigator.mediaSession.setActionHandler('pause',function(){if(S.playing)togglePlay()});navigator.mediaSession.setActionHandler('nexttrack',function(){nextTrack(false)});navigator.mediaSession.setActionHandler('previoustrack',prevTrack)}catch(e){}}
function fixQi(id){S.qi=S.queue.findIndex(function(x){return String(x.id)===String(id)})}
function enqueue(a,next){var cur=curSong(),added=[];a.forEach(function(s){var c=Object.assign({},s);if(next)S.queue.splice(S.qi+1,0,c);else S.queue.push(c);added.push(c)});if(S.qi<0&&S.queue.length){S.qi=0;persist();playCurrent()}else{persist();renderQueue();renderPlayer()}haptic('success');toast(tf('addedQueue',a.length),'ok',{label:t('undo'),fn:function(){added.forEach(function(x){var i=S.queue.indexOf(x);if(i>=0)S.queue.splice(i,1)});if(cur)fixQi(cur.id);persist();renderQueue();renderPlayer()}})}
function qRemove(i){var cur=curSong(),rm=S.queue.splice(i,1)[0];if(i===S.qi){stopAllAudio();S.playing=false;S.qi=Math.min(i,S.queue.length-1);S.cur=0;S.dur=0}else if(cur)fixQi(cur.id);persist();renderQueue();renderPlayer();renderPlayingRow();toast(t('removedQueue'),'info',{label:t('undo'),fn:function(){S.queue.splice(Math.min(i,S.queue.length),0,rm);if(cur)fixQi(cur.id);else if(S.qi<0)S.qi=0;persist();renderQueue();renderPlayer()}})}
function qMove(i,d){var j=i+d;if(j<0||j>=S.queue.length)return;var cur=curSong(),tmp=S.queue[i];S.queue[i]=S.queue[j];S.queue[j]=tmp;if(cur)fixQi(cur.id);persist();renderQueue();haptic('light')}
function clearQueue(){var q=S.queue.slice(),qi=S.qi,pl=S.playing;stopAllAudio();S.queue=[];S.qi=-1;S.playing=false;S.cur=0;S.dur=0;persist();renderQueue();renderPlayer();renderPlayingRow();toast(t('queueCleared'),'info',{label:t('undo'),fn:function(){S.queue=q;S.qi=qi;persist();renderQueue();renderPlayer();renderPlayingRow();if(pl&&curSong())playCurrent()}})}
function dragArr(){if(!dragCtx)return null;return dragCtx.kind==='queue'?S.queue:(activePl()?activePl().tracks:null)}
function dragStart(e,row,kind){e.preventDefault();var i=Number(row.dataset.idx),ghost=row.cloneNode(true);ghost.className=(kind==='queue'?'qrow':'row')+' q-ghost';ghost.style.width=row.offsetWidth+'px';document.body.appendChild(ghost);row.classList.add('dragging');dragCtx={kind:kind,i:i,row:row,ghost:ghost,curId:kind==='queue'&&curSong()?curSong().id:null};if(!dragArr()){dragCtx=null;ghost.remove();return}dragMove(e);try{row.setPointerCapture(e.pointerId)}catch(err){}haptic('light')}
function dragMove(e){if(!dragCtx)return;dragCtx.ghost.style.left=(e.clientX-dragCtx.ghost.offsetWidth/2)+'px';dragCtx.ghost.style.top=(e.clientY-24)+'px';var container=dragCtx.kind==='queue'?$('queueList'):$('list'),rows=[].slice.call(container.children),target=dragCtx.i;for(var k=0;k<rows.length;k++){var r=rows[k].getBoundingClientRect();if(e.clientY<r.top+r.height/2){target=k;break}target=k}if(target!==dragCtx.i){var a=dragArr();if(!a)return;var item=a.splice(dragCtx.i,1)[0];a.splice(target,0,item);dragCtx.i=target;if(dragCtx.curId!=null)fixQi(dragCtx.curId);if(dragCtx.kind==='queue')renderQueue();else renderList();var nr=container.querySelector('[data-idx="'+target+'"]');if(nr){nr.classList.add('dragging');dragCtx.row=nr;try{nr.setPointerCapture(e.pointerId)}catch(err){}}}}
function dragEnd(){if(!dragCtx)return;dragCtx.ghost.remove();dragCtx.row.classList.remove('dragging');var k=dragCtx.kind;dragCtx=null;persist();if(k==='queue'){renderQueue();renderPlayer()}else renderList();haptic('success')}
function toggleFav(s){if(isFav(s.id)){var snap=S.favs[s.id];delete S.favs[s.id];persist();renderAll();syncDrawerFav();haptic('light');toast(t('removedFav'),'info',{label:t('undo'),fn:function(){S.favs[s.id]=snap;persist();renderAll();syncDrawerFav()}})}else{S.favs[s.id]=Object.assign({},s,{_at:Date.now()});persist();renderAll();syncDrawerFav();haptic('success')}}
function syncDrawerFav(){var s=S.drawerSong;if(!s)return;var on=isFav(s.id);$('dwFav').classList.toggle('on',on);$('dwFav').querySelector('.ic').style.fill=on?'var(--pink)':'none';$('dwFav').querySelector('span').textContent=on?t('unfav'):t('fav')}
function clearRecent(){var snap=S.recent.slice();S.recent=[];persist();renderTabs();renderList();toast(t('recentCleared'),'info',{label:t('undo'),fn:function(){S.recent=snap;persist();renderTabs();renderList()}})}
function seedDemoPlaylists(){if(S.playlists.length)return;var pick=function(ids){return ids.map(function(i){return Object.assign({},SEED_SONGS[i])})};S.playlists=[{id:uid(),name:'Late Night Drive',tracks:pick([0,1,3,4,30,36])},{id:uid(),name:'Persian Memories',tracks:pick([22,23,24,25,27,29])},{id:uid(),name:'Neon Soul',tracks:pick([9,37,38,39,41,10])}];persist();renderTabs()}
function createPlaylist(name,songs){var p={id:uid(),name:name,tracks:(songs||[]).map(function(s){return Object.assign({},s)}),created:Date.now()};S.playlists.unshift(p);persist();renderTabs();renderList();toast(t('playlistCreated'),'ok');return p}function renamePlaylist(p,n){p.name=n;persist();renderTabs();renderList();toast(t('playlistRenamed'),'ok')}function deletePlaylist(p){var i=S.playlists.indexOf(p),snap=S.playlists.splice(i,1)[0];if(S.activePl===p.id)S.activePl=null;persist();renderTabs();renderList();toast(t('playlistDeleted'),'info',{label:t('undo'),fn:function(){S.playlists.splice(Math.min(i,S.playlists.length),0,snap);persist();renderTabs();renderList()}})}
function addTracks(p,songs){var added=[];songs.forEach(function(s){if(!p.tracks.some(function(x){return String(x.id)===String(s.id)})){p.tracks.push(Object.assign({},s));added.push(s.id)}});persist();renderTabs();renderList();toast(t('addedToPlaylist').replace('{n}',fmt(added.length)).replace('{p}',p.name),'ok',{label:t('undo'),fn:function(){p.tracks=p.tracks.filter(function(x){return added.indexOf(x.id)<0});persist();renderTabs();renderList()}})}
function removePlTrack(p,id){var i=p.tracks.findIndex(function(x){return String(x.id)===String(id)});if(i<0)return;var rm=p.tracks.splice(i,1)[0];persist();renderList();toast(t('trackRemoved'),'info',{label:t('undo'),fn:function(){p.tracks.splice(Math.min(i,p.tracks.length),0,rm);persist();renderList()}})}
function openPl(id){S.activePl=id;S.q='';$('q').value='';$('qc').classList.remove('show');exitSelect();renderTabs();renderList()}
function enterSelect(){S.selectMode=true;S.sel={};renderSelBar();renderList();updateBackBtn()}function exitSelect(){S.selectMode=false;S.sel={};renderSelBar();renderList();updateBackBtn()}function toggleSel(id){if(S.sel[id])delete S.sel[id];else S.sel[id]=true;renderSelBar();var r=$('list').querySelector('.row[data-id="'+id+'"]');if(r)r.classList.toggle('selected',!!S.sel[id]);haptic('light')}function selectedSongs(){return visibleSongs().filter(function(s){return S.sel[s.id]})}
function openDrawer(s){S.drawerSong=s;var ac=artColors(s);$('dwArt').style.background=ac.css;$('dwArt').textContent=initials(s);$('dwTitle').textContent=s.title;$('dwArtist').textContent=s.artist;$('dwBadges').innerHTML=badgesHTML(s);renderDrawerMeta(s);syncDrawerFav();$('dwChannel').hidden=!(s.channel_msg_id>0);$('drawer').classList.add('open');$('scrim').classList.add('show');updateBackBtn();haptic('light');$('dwVersions').hidden=true;if(!s.demo&&!S.demo&&Number.isInteger(Number(s.id))&&Number(s.id)>0)getDetail(s.id).then(function(d){if(d&&S.drawerSong&&S.drawerSong.id===s.id){Object.assign(s,d);$('dwBadges').innerHTML=badgesHTML(s);$('dwChannel').hidden=!(s.channel_msg_id>0);renderDrawerMeta(s)}});getVersions(s).then(function(v){if(S.drawerSong&&S.drawerSong.id===s.id)renderVersions(v)})}
function renderDrawerMeta(s){var rows=[['user',t('artist'),s.artist],['note',t('title'),s.title],['disc',t('album'),s.album||'—'],['star',t('genre'),s.genre||s.bucket||'—'],['clock',t('released'),s.year||'—'],['clock',t('duration'),s.dur?fmtTime(s.dur):'—']];$('dwMeta').innerHTML=rows.map(function(r){return'<div class="dw-row"><span class="k">'+esc(r[1])+'</span><span class="v">'+esc(r[2])+'</span></div>'}).join('')}
function renderVersions(v){if(!v||!v.length){$('dwVersions').hidden=true;return}$('dwVersions').hidden=false;$('verList').innerHTML=v.map(function(x,i){return'<div class="ver-row" data-vi="'+i+'"><div class="meta" data-act="vplay"><div class="rtitle">'+esc(x.label||'Version '+(i+1))+'</div><div class="rartist">'+t('versions')+'</div></div><button class="ib" data-act="vplay">'+ico('play')+'</button><button class="ib" data-act="vsend">'+ico('send')+'</button></div>'}).join('')}
function closeDrawer(){$('drawer').classList.remove('open');if(!$('modal').classList.contains('open')&&!$('langMenu').classList.contains('open')&&!$('themeMenu').classList.contains('open'))$('scrim').classList.remove('show');S.drawerSong=null;updateBackBtn()}
function playVersion(v,base){var s=Object.assign({},base,{id:'v'+base.id+'_'+v.id,title:base.title+' · '+(v.label||'Version'),file_id:v.file_id||null,demo:v.demo||base.demo,version_id:v.demo?null:v.id});setQueueAndPlay([s],0)}
function openNP(){if(!curSong())return;S.npOpen=true;renderNP();$('np').classList.add('open');updateBackBtn();haptic('light')}function closeNP(){S.npOpen=false;$('np').classList.remove('open');closeMenus();updateBackBtn()}
function setBtnLoading(b,on){b.classList.toggle('load',on);var u=b.querySelector('use');if(on){b.dataset.ico=u.getAttribute('href');u.setAttribute('href','#i-repeat')}else if(b.dataset.ico)u.setAttribute('href',b.dataset.ico)}
function sendToTg(s,b){if(!TG||!TG.initData||s.demo){toast(t('demoSend'),'info');return}if(b)setBtnLoading(b,true);var payload={initData:TG.initData};if(s.version_id)payload.version_id=s.version_id;else payload.id=s.id;fetch('/api/app/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json()}).then(function(d){if(b)setBtnLoading(b,false);toast(d.ok?t('sentTg'):t('sendFail'),d.ok?'ok':'bad');haptic(d.ok?'success':'error')}).catch(function(){if(b)setBtnLoading(b,false);toast(t('sendFail'),'bad')})}
function sendVersion(v,b){if(!TG||!TG.initData||v.demo){toast(t('demoSend'),'info');return}if(b)setBtnLoading(b,true);fetch('/api/app/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TG.initData,version_id:v.id})}).then(function(r){return r.json()}).then(function(d){if(b)setBtnLoading(b,false);toast(d.ok?t('sentTg'):t('sendFail'),d.ok?'ok':'bad')}).catch(function(){if(b)setBtnLoading(b,false);toast(t('sendFail'),'bad')})}
function songLink(s){return s.channel_msg_id>0?'https://t.me/'+CHANNEL+'/'+s.channel_msg_id:'https://t.me/'+CHANNEL}function openChannel(s){var u=songLink(s);if(TG&&TG.openTelegramLink)TG.openTelegramLink(u);else window.open(u,'_blank')}
function doRandom(){unlockAudio();var b=$('randomBtn');b.style.transform='scale(.95)';setTimeout(function(){b.style.transform=''},150);haptic('medium');var play=function(s){if(s)setQueueAndPlay([s],0);else toast(t('noResults'),'warn')};if(S.demo){play(SEED_SONGS[Math.floor(Math.random()*SEED_SONGS.length)]);return}apiGet('/api/app/random').then(function(d){play(d.song)}).catch(function(){toast(t('errSub'),'bad')})}
function openModal(kind,data){modalState={kind:kind,data:data||{}};var title='',body='',act='';if(kind==='saveView'){title=t('saveView');body='<input id="modalInput" maxlength="24" placeholder="'+esc(t('viewNamePh'))+'">';act='<button class="btn p" data-mact="save">'+t('save')+'</button><button class="btn g" data-mact="close">'+t('cancel')+'</button>'}else if(kind==='newPl'||kind==='renamePl'){title=t(kind==='newPl'?'newPlaylist':'rename');body='<input id="modalInput" maxlength="32" placeholder="'+esc(t('playlistNamePh'))+'" value="'+esc(kind==='renamePl'?data.pl.name:'')+'">';act='<button class="btn p" data-mact="save">'+t('save')+'</button><button class="btn g" data-mact="close">'+t('cancel')+'</button>'}else if(kind==='picker'){title=t('addToPlaylist');body=S.playlists.map(function(p){return'<button class="pick-row" data-pl="'+p.id+'"><span class="mini" style="background:'+plCoverCss(p)+'">'+esc(plInitials(p.name))+'</span><span class="meta"><span class="rtitle">'+esc(p.name)+'</span><span class="rartist">'+tf('tracks',p.tracks.length)+'</span></span></button>'}).join('')+'<button class="pick-row" data-newpl="1"><span class="mini" style="background:var(--s2);border:1px dashed var(--a3);color:var(--a3)">'+ico('plus','sm')+'</span><span class="meta"><span class="rtitle">'+t('newPlaylist')+'</span></span></button>';act='<button class="btn g w" data-mact="close">'+t('cancel')+'</button>'}$('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modalActions').innerHTML=act;$('modal').classList.add('open');$('scrim').classList.add('show');updateBackBtn();setTimeout(function(){var i=$('modalInput');if(i){i.focus();i.select()}},200)}
function closeModal(){$('modal').classList.remove('open');modalState=null;if(!$('drawer').classList.contains('open')&&!$('langMenu').classList.contains('open')&&!$('themeMenu').classList.contains('open'))$('scrim').classList.remove('show');updateBackBtn()}
function saveModal(){if(!modalState)return;var i=$('modalInput'),n=i?i.value.trim():'';if(!n){if(i)i.focus();return}var st=modalState;if(st.kind==='saveView'){S.saved.push({name:n,genre:S.genre,q:S.q,sort:S.sort});if(S.saved.length>12)S.saved.shift();persist();renderSaved();toast(t('viewSaved'),'ok')}else if(st.kind==='newPl')createPlaylist(n,st.data.songs||[]);else if(st.kind==='renamePl')renamePlaylist(st.data.pl,n);closeModal();haptic('success')}
function applyView(i){var v=S.saved[i];if(!v)return;S.genre=v.genre;S.q=v.q;S.sort=v.sort;S.tab='library';$('q').value=v.q;$('qc').classList.toggle('show',!!v.q);$('sort').value=v.sort;renderChips();renderTabs();loadSongs(true);haptic('light')}function delView(i){var snap=S.saved.splice(i,1)[0];persist();renderSaved();toast(t('viewDeleted'),'info',{label:t('undo'),fn:function(){S.saved.splice(Math.min(i,S.saved.length),0,snap);persist();renderSaved()}})}
function closeMenus(){['langMenu','themeMenu','sleepMenu'].forEach(function(id){$(id).classList.remove('open')});if(!$('drawer').classList.contains('open')&&!$('modal').classList.contains('open'))$('scrim').classList.remove('show');updateBackBtn()}function toggleMenu(id){var m=$(id),open=!m.classList.contains('open');closeMenus();if(open){m.classList.add('open');if(id!=='sleepMenu')$('scrim').classList.add('show')}updateBackBtn()}
function setLang(l){if(!I18N[l])return;S.lang=l;persist();closeMenus();closeModal();applyLang();haptic('success')}function setAccent(a){S.accent=a;document.body.dataset.accent=a;persist();$('themeMenu').querySelectorAll('button').forEach(function(b){b.classList.toggle('cur',b.dataset.accent===a)});haptic('light')}
function applyLang(){document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='fa'||S.lang==='ar'?'rtl':'ltr';$('langCode').textContent=S.lang.toUpperCase();document.querySelectorAll('[data-i18n]').forEach(function(e){e.textContent=t(e.dataset.i18n)});document.querySelectorAll('[data-i18n-ph]').forEach(function(e){e.placeholder=t(e.dataset.i18nPh)});$('langMenu').querySelectorAll('button').forEach(function(b){b.classList.toggle('cur',b.dataset.lang===S.lang)});renderAll()}
function setSleep(min){if(!min){S.sleepEnd=0;toast(t('off'),'info')}else{S.sleepEnd=Date.now()+min*60000;toast(t('sleepSet').replace('{n}',fmt(min)),'ok')}closeMenus();updateSleepUI();haptic('light')}function updateSleepUI(){var on=S.sleepEnd>Date.now();$('npSleepBtn').classList.toggle('on',on);$('pSleep').classList.toggle('show',on);$('pSleep').textContent=on?'🌙 '+fmtTime(Math.ceil((S.sleepEnd-Date.now())/1000)):''}
setInterval(function(){if(S.sleepEnd&&Date.now()>S.sleepEnd){S.sleepEnd=0;if(S.playing)togglePlay();toast(t('sleepDone'),'info')}updateSleepUI()},1000);
function bindSeek(el){var ratio=function(e){var r=el.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))};el.onpointerdown=function(e){if(!curSong())return;S.seekDrag=true;el.classList.add('drag');try{el.setPointerCapture(e.pointerId)}catch(x){}S.cur=ratio(e)*(S.dur||0);renderSeek()};el.onpointermove=function(e){if(S.seekDrag){S.cur=ratio(e)*(S.dur||0);renderSeek()}};el.onpointerup=function(e){if(!S.seekDrag)return;S.seekDrag=false;el.classList.remove('drag');seekTo(ratio(e)*(S.dur||0))};el.onpointercancel=function(){S.seekDrag=false;el.classList.remove('drag')}}
function bindEvents(){document.addEventListener('pointerdown',unlockAudio,{once:true});$('muteBtn').onclick=function(){S.muted=!S.muted;applyVolume();persist();renderPlayer();haptic('light')};$('densityBtn').onclick=function(){S.compact=!S.compact;document.body.classList.toggle('compact',S.compact);$('densityBtn').classList.toggle('on',S.compact);persist();haptic('light')};$('themeBtn').onclick=function(){toggleMenu('themeMenu')};$('langBtn').onclick=function(){toggleMenu('langMenu')};$('langMenu').onclick=function(e){var b=e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)};$('themeMenu').onclick=function(e){var b=e.target.closest('[data-accent]');if(b){setAccent(b.dataset.accent);closeMenus()}};$('randomBtn').onclick=doRandom;
$('tabs').onclick=function(e){var b=e.target.closest('[data-tab]');if(!b)return;S.tab=b.dataset.tab;S.activePl=null;exitSelect();renderTabs();renderList();renderMore();haptic('light')};$('q').oninput=function(){var v=this.value;$('qc').classList.toggle('show',!!v);clearTimeout(searchTimer);searchTimer=setTimeout(function(){S.q=v.trim();if(S.tab==='library')loadSongs(true);else renderList()},300)};$('qc').onclick=function(){$('q').value='';this.classList.remove('show');S.q='';if(S.tab==='library')loadSongs(true);else renderList()};$('sort').onchange=function(){S.sort=this.value;if(S.tab==='library')loadSongs(true);else renderList();haptic('light')};$('selectBtn').onclick=function(){S.selectMode?exitSelect():enterSelect()};$('chips').onclick=function(e){var c=e.target.closest('.chip');if(!c)return;S.genre=c.dataset.genre;renderChips();loadSongs(true);haptic('light')};$('saveViewBtn').onclick=function(){openModal('saveView')};$('savedChips').onclick=function(e){var x=e.target.closest('[data-vdel]');if(x){e.stopPropagation();delView(Number(x.dataset.vdel));return}var c=e.target.closest('[data-vi]');if(c)applyView(Number(c.dataset.vi))};
$('list').onclick=function(e){if(e.target.closest('#retryBtn'))return loadSongs(true);if(e.target.closest('#clearFiltersBtn')){S.q='';S.genre='All';$('q').value='';$('qc').classList.remove('show');renderChips();loadSongs(true);return}if(e.target.closest('#browseLibBtn')){S.tab='library';S.activePl=null;renderTabs();renderList();return}var card=e.target.closest('.pl-card');if(card){if(card.dataset.act==='newpl')return openModal('newPl');if(card.dataset.plid)openPl(card.dataset.plid);return}var row=e.target.closest('.row');if(!row)return;var id=row.dataset.id,act=e.target.closest('[data-act]'),pl=activePl(),song=visibleSongs().find(function(s){return String(s.id)===String(id)});if(act){var a=act.dataset.act;if(a==='fav'&&song)toggleFav(song);else if(a==='info'&&song)openDrawer(song);else if(a==='pldel'&&pl)removePlTrack(pl,id);return}if(S.selectMode){toggleSel(id);return}if(song)playFromList(id)};
$('list').onpointerdown=function(e){var g=e.target.closest('[data-act="drag"]');if(!g)return;var r=g.closest('.row');if(r)dragStart(e,r,'playlist')};$('selectAllWrap').onclick=function(){var a=visibleSongs(),all=a.length&&a.every(function(s){return S.sel[s.id]});S.sel={};if(!all)a.forEach(function(s){S.sel[s.id]=true});renderSelBar();renderList()};$('selCancel').onclick=exitSelect;$('selQueue').onclick=function(){var a=selectedSongs();if(a.length){enqueue(a,false);exitSelect()}};$('selFav').onclick=function(){var a=selectedSongs();if(!a.length)return;var ids=[];a.forEach(function(s){if(!isFav(s.id)){S.favs[s.id]=Object.assign({},s,{_at:Date.now()});ids.push(s.id)}});persist();renderAll();exitSelect();toast(tf('addedFav',ids.length),'ok',{label:t('undo'),fn:function(){ids.forEach(function(id){delete S.favs[id]});persist();renderAll()}})};$('selPl').onclick=function(){var a=selectedSongs();if(a.length)openModal('picker',{songs:a})};$('playAllBtn').onclick=function(){var a=visibleSongs();if(a.length)setQueueAndPlay(a,0)};$('shuffleAllBtn').onclick=function(){var a=visibleSongs().slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),tmp=a[i];a[i]=a[j];a[j]=tmp}if(a.length)setQueueAndPlay(a,0)};$('clearRecentBtn').onclick=clearRecent;$('newPlBtn').onclick=function(){openModal('newPl')};$('moreBtn').onclick=loadMore;if('IntersectionObserver'in window)new IntersectionObserver(function(en){if(en[0].isIntersecting&&S.tab==='library'&&!S.loading&&!S.error&&S.page<S.pages-1)loadMore()},{rootMargin:'320px'}).observe($('more'));
$('plBack').onclick=function(){S.activePl=null;exitSelect();renderTabs();renderList()};$('plPlay').onclick=function(){var p=activePl();if(p&&p.tracks.length)setQueueAndPlay(p.tracks,0)};$('plShuffle').onclick=function(){var p=activePl();if(!p||!p.tracks.length)return;var a=p.tracks.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),tmp=a[i];a[i]=a[j];a[j]=tmp}setQueueAndPlay(a,0)};$('plRename').onclick=function(){var p=activePl();if(p)openModal('renamePl',{pl:p})};$('plDelete').onclick=function(){var p=activePl();if(p)deletePlaylist(p)};
$('pPlay').onclick=togglePlay;$('npPlay').onclick=togglePlay;$('pNext').onclick=function(){nextTrack(false)};$('npNext').onclick=function(){nextTrack(false)};$('pPrev').onclick=prevTrack;$('npPrev').onclick=prevTrack;$('pFav').onclick=function(){var s=curSong();if(s)toggleFav(s)};$('npFav').onclick=function(){var s=curSong();if(s)toggleFav(s)};$('pExpand').onclick=openNP;$('pMeta').onclick=openNP;$('pThumb').onclick=openNP;$('pQueueBtn').onclick=function(){openNP();setTimeout(function(){$('queueWrap').scrollIntoView({behavior:'smooth'})},380)};$('npClose').onclick=closeNP;$('npInfo').onclick=function(){var s=curSong();if(s)openDrawer(s)};$('npSend').onclick=function(){var s=curSong();if(s)sendToTg(s,this)};$('npPl').onclick=function(){var s=curSong();if(s)openModal('picker',{songs:[s]})};$('npChannel').onclick=function(){var s=curSong();if(s)openChannel(s)};$('npCopy').onclick=function(){var s=curSong();if(s)copyText(songLink(s)).then(function(){toast(t('copied'),'ok')})};$('npShuffle').onclick=function(){S.shuffle=!S.shuffle;persist();renderNP();haptic('light')};$('npRepeat').onclick=function(){S.repeat=(S.repeat+1)%3;persist();renderNP();haptic('light')};$('npVol').oninput=function(){S.vol=this.value/100;applyVolume();persist()};$('npSpeed').onchange=function(){S.speed=Number(this.value)||1;applySpeed();haptic('light')};$('npSleepBtn').onclick=function(){toggleMenu('sleepMenu')};$('sleepMenu').onclick=function(e){var b=e.target.closest('[data-min]');if(b)setSleep(Number(b.dataset.min))};$('npVizBtn').onclick=function(){S.vizStyle=(S.vizStyle+1)%2;persist();renderViz();haptic('light')};$('npClearQueue').onclick=clearQueue;bindSeek($('pSeek'));bindSeek($('npSeek'));
$('queueList').onclick=function(e){var r=e.target.closest('.qrow');if(!r||dragCtx)return;var i=Number(r.dataset.idx),act=e.target.closest('[data-act]');if(!act)return;var a=act.dataset.act;if(a==='jump'){S.qi=i;persist();playCurrent()}else if(a==='qup')qMove(i,-1);else if(a==='qdown')qMove(i,1);else if(a==='qdel')qRemove(i)};$('queueList').onpointerdown=function(e){var g=e.target.closest('[data-act="drag"]');if(!g)return;var r=g.closest('.qrow');if(r)dragStart(e,r,'queue')};document.addEventListener('pointermove',dragMove);document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd);
$('dwClose').onclick=closeDrawer;$('scrim').onclick=function(){closeDrawer();closeModal();closeMenus()};$('dwPlay').onclick=function(){var s=S.drawerSong;if(s){closeDrawer();setQueueAndPlay([s],0)}};$('dwNext').onclick=function(){var s=S.drawerSong;if(s){enqueue([s],true);closeDrawer()}};$('dwQueue').onclick=function(){var s=S.drawerSong;if(s){enqueue([s],false);closeDrawer()}};$('dwFav').onclick=function(){var s=S.drawerSong;if(s)toggleFav(s)};$('dwPl').onclick=function(){var s=S.drawerSong;if(s)openModal('picker',{songs:[s]})};$('dwSend').onclick=function(){var s=S.drawerSong;if(s)sendToTg(s,this)};$('dwChannel').onclick=function(){var s=S.drawerSong;if(s)openChannel(s)};$('dwCopy').onclick=function(){var s=S.drawerSong;if(s)copyText(songLink(s)).then(function(){toast(t('copied'),'ok')})};$('verList').onclick=function(e){var r=e.target.closest('.ver-row');if(!r)return;var i=Number(r.dataset.vi),base=S.drawerSong;getVersions(base).then(function(vs){var v=vs[i];if(!v)return;var act=e.target.closest('[data-act]');if(act&&act.dataset.act==='vsend')sendVersion(v,e.target.closest('button'));else playVersion(v,base)})};
$('modalClose').onclick=closeModal;$('modal').onclick=function(e){var act=e.target.closest('[data-mact]');if(act){if(act.dataset.mact==='close')closeModal();else saveModal();return}var np=e.target.closest('[data-newpl]');if(np){var songs=modalState&&modalState.data?modalState.data.songs||[]:[];openModal('newPl',{songs:songs});return}var pl=e.target.closest('[data-pl]');if(pl&&modalState){var p=S.playlists.find(function(x){return x.id===pl.dataset.pl}),songs=modalState.data.songs||[];if(p&&songs.length){addTracks(p,songs);closeModal();exitSelect()}else if(p){closeModal();S.tab='playlists';openPl(p.id)}}};$('modal').onkeydown=function(e){if(e.key==='Enter'&&e.target.id==='modalInput')saveModal()};
document.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;if(e.code==='Space'){e.preventDefault();togglePlay()}else if(e.key==='ArrowRight')nextTrack(false);else if(e.key==='ArrowLeft')prevTrack();else if(e.key.toLowerCase()==='m')$('muteBtn').click();else if(e.key.toLowerCase()==='f'){var s=curSong();if(s)toggleFav(s)}else if(e.key==='/'){e.preventDefault();$('q').focus()}else if(e.key==='Escape'){closeModal();closeMenus();closeDrawer();if(S.npOpen)closeNP()}})}
loadPrefs();setupTG();document.body.dataset.accent=S.accent;document.body.classList.toggle('compact',S.compact);$('densityBtn').classList.toggle('on',S.compact);$('themeMenu').querySelectorAll('button').forEach(function(b){b.classList.toggle('cur',b.dataset.accent===S.accent)});applyVolume();applySpeed();bindEvents();applyLang();loadGenres().then(function(ok){if(ok)return loadSongs(true);return null});if(curSong()){S.dur=curSong().dur||0;renderPlayer()}
</script></body></html>`;
}

// ---------------------------------------------------------------------------
// Text commands
// ---------------------------------------------------------------------------
async function handleTextCommand(m, env, ctx, origin) {
  const text = m.text || '', chatId = m.chat.id, isAdmin = ADMIN_IDS.includes(chatId);
  const t = getTexts(await getUserLang(chatId, env));
  const send = (txt, extra = {}) => tgApi('sendMessage', { chat_id: chatId, text: txt, parse_mode: 'HTML', ...extra }, env);

  if (text === '/myid') return send(t.myid + '\n' + chatId);
  if (text === '/app') return send(t.app_btn, { reply_markup: { inline_keyboard: [[{ text: t.app_btn, web_app: { url: origin + '/app?lang=' + encodeURIComponent(await getUserLang(chatId, env)) } }]] } });
  if (text === '/language' || text === '/lang') return sendLanguageMenu(chatId, env);

  if (text === '/player') {
    if (m.chat.type !== 'private') return send(t.private_only);
    return tgApi('sendWidget', { chat_id: chatId, allow_queries: true, html: buildWidgetHTML(await getUserLang(chatId, env)) }, env);
  }
  if (text === '/bulkfix' && isAdmin) { await setState(chatId, 'bulkfix', '', env); return send(t.bulkfix); }
  if (text === '/import' && isAdmin) { await setState(chatId, 'import', '', env); return send(t.import_prompt); }
  if (text === '/done' && isAdmin) {
    const st = await getState(chatId, env);
    if (st?.state_type === 'import') { await clearState(chatId, env); return send(t.import_done); }
    if (st?.state_type === 'version') { const p = JSON.parse(st.payload); await clearState(chatId, env); await updateOriginalPost(chatId, p, env); return send(t.done); }
    if (st?.state_type === 'bulkfix') { await clearState(chatId, env); return send(t.bulkfix_done); }
    return send(t.done);
  }
  if (text === '/stats' && isAdmin) {
    const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
    const top = await env.MY_DB.prepare('SELECT artist,COUNT(*) AS cnt FROM songs GROUP BY lower(artist) ORDER BY cnt DESC LIMIT 5').all();
    const total = c?.c || 0, linked = c?.wl || 0;
    const lines = (top.results || []).map((r, i) => (i + 1) + '. ' + escapeHtml(r.artist) + ' — ' + r.cnt).join('\n');
    return send(`${t.stats_title}\n\n${t.stats_total} ${total}\n${t.stats_linked} ${linked}\n${t.stats_missing} ${total - linked}\n\n${t.stats_top}\n${lines || '—'}`);
  }
  if (text === '/random') {
    const s = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return send(t.random_empty);
    return sendSongToChat(chatId, s, env);
  }
  if (text === '/purge' && isAdmin) {
    await send(t.purge_start);
    const clean = await env.MY_DB.prepare("UPDATE songs SET artist=TRIM(REPLACE(REPLACE(REPLACE(REPLACE(artist,' - Topic',''),' - VEVO',''),'VEVO',''),'Topic','')) WHERE artist LIKE '%Topic%' OR artist LIKE '%VEVO%'").run();
    const { results: dupes } = await env.MY_DB.prepare('SELECT channel_msg_id,COUNT(*) AS c FROM songs WHERE channel_msg_id>0 GROUP BY channel_msg_id HAVING c>1').all();
    let deleted = 0;
    for (const d of dupes || []) {
      const r = await env.MY_DB.prepare('DELETE FROM songs WHERE channel_msg_id=? AND rowid>(SELECT MIN(rowid) FROM songs WHERE channel_msg_id=?)').bind(d.channel_msg_id, d.channel_msg_id).run();
      deleted += r.meta?.changes || 0;
    }
    return send(`${t.purge_done}\n\nArtists cleaned: ${clean.meta?.changes || 0}\nDuplicate groups: ${(dupes || []).length}\nRows deleted: ${deleted}`);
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
    return send(`${t.link_added}\n\n#${r.rowid}\n${escapeHtml(r.artist)} - ${escapeHtml(r.title)}\n${buildChannelLink(msgId)}`);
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
      const lines = matches.map((s, i) => `${i + 1}. #${s.rowid} ${escapeHtml(s.artist)} - ${escapeHtml(s.title)}\n   ${escapeHtml(s.genre || '—')}`).join('\n\n');
      return send(`🔎 چند آهنگ پیدا شد:\n\n${lines}\n\n/setgenre #${matches[0].rowid} | ${escapeHtml(genre)}`);
    }
    const s = matches[0];
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre, s.rowid).run();
    return send(`✅ ژانر تغییر کرد:\n\n${escapeHtml(s.artist)} - ${escapeHtml(s.title)}\n${escapeHtml(s.genre || '—')} → <b>${escapeHtml(genre)}</b>`);
  }
  if (text === '/autogenre' && isAdmin) return handleAutoGenre(chatId, env, send);
  if (text === '/dbstatus' && isAdmin) {
    const c = await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
    const schema = await env.MY_DB.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='songs'").first();
    return send(`${t.db_status}\n\nTotal: ${c?.c || 0}\nWith link: ${c?.wl || 0}\nMissing: ${(c?.c || 0) - (c?.wl || 0)}\n\n<pre>${escapeHtml(schema?.sql || 'no schema')}</pre>`);
  }
  if (text.startsWith('/dbcheck ') && isAdmin) {
    const q = text.replace(/^\/dbcheck(?:@\w+)?\s*/i, '').trim().toLowerCase();
    const { results } = await env.MY_DB.prepare('SELECT rowid,title,artist,channel_msg_id FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 15').bind(q, q).all();
    if (!results?.length) return send(t.no_rows + '"' + escapeHtml(q) + '"');
    return send('🔎\n\n' + results.map(r => `#${r.rowid} | ${escapeHtml(r.artist)} - ${escapeHtml(r.title)}\nmsg_id: ${r.channel_msg_id || 'NULL'}`).join('\n\n'));
  }
  if (text.startsWith('/setmsg') && isAdmin) {
    const p = text.replace(/^\/setmsg(?:@\w+)?\s*/i, '').trim().split(/\s+/);
    if (p.length !== 2) return send(t.usage_setmsg);
    const rowid = parseInt(p[0], 10), msgId = parseInt(p[1], 10);
    if (!Number.isSafeInteger(rowid) || !Number.isSafeInteger(msgId)) return send(t.must_be_numbers);
    const r = await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE rowid=?').bind(rowid).first();
    if (!r) return send(t.row_not_found + rowid);
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId, rowid).run();
    return send(`${t.updated}\n\n#${rowid}\n${escapeHtml(r.artist)} - ${escapeHtml(r.title)}\nmsg_id = ${msgId}\n${buildChannelLink(msgId)}`);
  }
  if (text === '/dedupe' && isAdmin) {
    await send(t.dedupe_start);
    const { results } = await env.MY_DB.prepare("SELECT lower(artist) AS a,lower(title) AS t,COUNT(*) AS c,MAX(COALESCE(channel_msg_id,0)) AS maxid,MIN(COALESCE(channel_msg_id,0)) AS minid FROM songs GROUP BY lower(artist),lower(title) HAVING c>1 AND maxid>0 AND minid=0").all();
    let fixed = 0;
    for (const r of results || []) {
      const u = await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE lower(artist)=? AND lower(title)=? AND (channel_msg_id IS NULL OR channel_msg_id=0)').bind(r.maxid, r.a, r.t).run();
      fixed += u.meta?.changes || 0;
    }
    return send(t.dedupe_done + '\n✅ Fixed: ' + fixed);
  }
  if (text.startsWith('/start')) {
    const payload = text.split(' ')[1];
    if (!isAdmin && !(await checkMembership(chatId, env))) {
      if (payload?.startsWith('ver_')) await setState(chatId, 'pending', payload, env);
      return sendForceJoin(chatId, env);
    }
    if (payload?.startsWith('ver_')) return sendVersionsToUser(chatId, payload.slice(4), env, await getUserLang(chatId, env));
    const has = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
    if (!has) return sendLanguageMenu(chatId, env);
    return sendWelcome(chatId, env, origin);
  }
  if (!text.startsWith('/')) return performSearch(chatId, text, env, t);
  return send('🟣 Grove Music Bot\n\n' + t.welcome);
}

async function handleAutoGenre(chatId, env, send) {
  const today = new Date().toISOString().slice(0, 10), key = 'ai_calls_' + today;
  const models = ['@cf/meta/llama-3.1-8b-instruct', '@cf/meta/llama-3.2-3b-instruct', '@cf/qwen/qwen3-30b-a3b-fp8'];
  const allowed = ['Pop', 'Rock', 'Hip-Hop', 'Electronic', 'House', 'Techno', 'Trance', 'Phonk', 'Funk', 'R&B', 'Soul', 'Jazz', 'Blues', 'Country', 'Classical', 'Metal', 'Indie', 'Alternative', 'Reggae', 'Latin', 'K-Pop', 'Soundtrack', 'Folk', 'Disco', 'Afrobeat', 'Lo-fi', 'Ambient', 'Punk', 'Gospel', 'World', 'Acoustic', 'Dance', 'Drum and Bass', 'Dubstep'];
  const aliases = { 'hip hop': 'Hip-Hop', hiphop: 'Hip-Hop', rap: 'Hip-Hop', edm: 'Electronic', electro: 'Electronic', kpop: 'K-Pop', lofi: 'Lo-fi', 'r &b': 'R&B', rnb: 'R&B' };
  const norm = raw => {
    const v = String(raw || '').split(/[\r\n]/)[0].replace(/^\s*genre\s*:\s*/i, '').replace(/["'`]/g, '').trim().replace(/[.!]+$/, '');
    if (!v || v.length > 45) return null;
    const parts = v.split(/\s*(?:,|\/|\+|&| and )\s*/i).map(x => x.trim()).filter(Boolean).slice(0, 2), out = [];
    for (const p of parts) { const k = p.toLowerCase(), g = aliases[k] || allowed.find(x => x.toLowerCase() === k); if (!g) return null; if (!out.includes(g)) out.push(g); }
    return out.length ? out.join(', ') : null;
  };
  const keyword = s => {
    const v = `${s.artist || ''} ${s.title || ''}`.toLowerCase();
    if (/\b(phonk|drift|cowbell)\b/.test(v)) return 'Phonk';
    if (/\b(trap|rap|hip.?hop|drill)\b/.test(v)) return 'Hip-Hop';
    if (/\b(pop|k.?pop)\b/.test(v)) return 'Pop';
    if (/\bmetal\b/.test(v)) return 'Metal';
    if (/\b(rock|punk)\b/.test(v)) return 'Rock';
    const m = v.match(/\b(jazz|blues|funk|reggae|country|classical|techno|house|trance|edm|electronic)\b/);
    return m ? (m[1] === 'edm' ? 'Electronic' : m[1][0].toUpperCase() + m[1].slice(1)) : 'Other';
  };
  await env.MY_DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?,'0')").bind(key).run();
  const usage = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
  let calls = parseInt(usage?.value || '0', 10) || 0;
  if (calls >= DAILY_AI_LIMIT) return send(`⚠️ Daily AI limit (${DAILY_AI_LIMIT}) reached.`);
  await send('⏳ Checking songs that need a genre...');
  const { results } = await env.MY_DB.prepare("SELECT s.rowid,s.title,s.artist FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry') ORDER BY s.rowid LIMIT 5").all();
  if (!results?.length) {
    const pending = await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs WHERE genre IS NULL OR TRIM(genre)='' OR lower(TRIM(genre))='other'").first();
    return send(`✅ No unprocessed songs remain.\nStill Other/empty: ${pending?.c || 0}\nDaily usage: ${calls}/${DAILY_AI_LIMIT}`);
  }
  let categorized = 0, aiOk = 0, fallback = 0, failed = 0, rateLimited = false;
  const manual = [];
  for (const song of results) {
    if (calls >= DAILY_AI_LIMIT) break;
    let genre = null, lastError = '', attempts = 0;
    for (const model of models) {
      if (calls >= DAILY_AI_LIMIT) break;
      await env.MY_DB.prepare('UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key=?').bind(key).run();
      calls++; attempts++;
      try {
        if (!env.AI) throw new Error('Workers AI binding missing');
        const r = await env.AI.run(model, { messages: [{ role: 'system', content: 'Reply with ONLY 1 or 2 comma-separated genres from this list: ' + allowed.join(', ') + '. No explanations.' }, { role: 'user', content: `Artist: ${song.artist || ''}\nTitle: ${song.title || ''}` }], temperature: 0, max_tokens: 20 });
        genre = norm(r?.response);
        if (genre) { aiOk++; break; }
        lastError = 'Invalid model output';
      } catch (e) { lastError = e.message; if (/rate|limit|429/i.test(e.message)) { rateLimited = true; break; } }
    }
    if (!genre) { genre = keyword(song); if (genre && genre !== 'Other') fallback++; else { failed++; manual.push(`#${song.rowid} ${song.artist} - ${song.title}`); genre = 'Other'; } }
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre, song.rowid).run();
    await env.MY_DB.prepare("INSERT INTO autogenre_jobs(song_rowid,status,attempts,last_error,updated_at) VALUES(?,?,?,?,datetime('now')) ON CONFLICT(song_rowid) DO UPDATE SET status=excluded.status,attempts=excluded.attempts,last_error=excluded.last_error,updated_at=excluded.updated_at").bind(song.rowid, failed ? 'retry' : 'done', attempts, lastError).run();
    if (genre !== 'Other') categorized++;
  }
  const remaining = await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry')").first();
  let report = `✅ AutoGenre finished.\n\nProcessed: ${results.length}\nCategorized: ${categorized}\nAI success: ${aiOk}\nKeyword fallback: ${fallback}\nNeeds review: ${failed}\nRemaining: ${remaining?.c || 0}\nDaily usage: ${calls}/${DAILY_AI_LIMIT}`;
  if (calls > Math.ceil(DAILY_AI_LIMIT * .7)) report += '\n⚠️ More than 70% of the daily AI quota used.';
  if (rateLimited) report += '\n⚠️ AI rate limit reached.';
  if (manual.length) report += '\n\nManual review:\n' + manual.slice(0, 5).join('\n');
  return send(report);
}

// ---------------------------------------------------------------------------
// Audio streaming (Range-aware proxy)
// ---------------------------------------------------------------------------
async function handleAudioStream(request, url, env) {
  const fId = url.pathname.split('/')[2];
  if (!fId) return new Response('Missing file_id', { status: 400 });
  try {
    const fi = await tgApi('getFile', { file_id: decodeURIComponent(fId) }, env);
    const fileUrl = 'https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + fi.result.file_path;
    const headers = {};
    const range = request.headers.get('Range');
    if (range) headers.Range = range;
    const upstream = await fetch(fileUrl, { headers });
    const out = new Headers(upstream.headers);
    out.set('Content-Type', 'audio/mpeg');
    out.set('Accept-Ranges', 'bytes');
    out.set('Cache-Control', 'public, max-age=31536000, immutable');
    out.set('Access-Control-Allow-Origin', '*');
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch (e) {
    return new Response('Audio error: ' + e.message, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// Main fetch
// ---------------------------------------------------------------------------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try { await ensureSchema(env); } catch (e) {
      if (url.pathname.startsWith('/api/app/')) return json({ ok: false, error: 'Database unavailable', detail: e.message }, 503);
      return new Response('Service temporarily unavailable', { status: 503 });
    }

    const mini = await handleMiniApp(request, url, env);
    if (mini) return mini;

    if (url.pathname.startsWith('/audio/')) return handleAudioStream(request, url, env);

    if (request.method !== 'POST') return new Response('Grove Music Bot is running 🟣', { status: 200 });

    // 🔒 چک کردن امنیت Webhook (فیکس شده)
    const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET;
    const receivedSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (expectedSecret && receivedSecret !== expectedSecret) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const u = await request.json();
      if (u.widget_query) { ctx.waitUntil(handleWidgetQuery(u.widget_query, env)); return new Response('OK'); }
      if (u.callback_query) { ctx.waitUntil(handleCallbackQuery(u.callback_query, env, url.origin)); return new Response('OK'); }
      const m = u.message;
      if (!m) return new Response('OK');

      const chatId = m.chat.id, isAdmin = ADMIN_IDS.includes(chatId);
      const st = await getState(chatId, env);

      if (isAdmin && st?.state_type === 'awaiting_video_link' && m.text) {
        const mm = m.text.match(/\/(\d+)\/?$/);
        const t = getTexts(await getUserLang(chatId, env));
        if (!mm) return tgApi('sendMessage', { chat_id: chatId, text: t.invalid_link_format }, env).then(() => new Response('OK'));
        const msgId = parseInt(mm[1], 10);
        const song = await env.MY_DB.prepare('SELECT artist,title FROM songs WHERE channel_msg_id=?').bind(msgId).first();
        if (!song) { await clearState(chatId, env); await tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db }, env); return new Response('OK'); }
        const pd = JSON.parse(st.payload), link = buildChannelLink(msgId);
        const caption = `#edit\n🎵 Music | ${escapeHtml(song.artist)} - ${escapeHtml(song.title)}\n\n🖤 @${CHANNEL_USERNAME}`;
        const kb = { inline_keyboard: [
          [{ text: 'Spotify', url: 'https://open.spotify.com/search/' + encodeURIComponent(song.artist + ' ' + song.title) }, { text: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(song.artist + ' ' + song.title) }],
          [{ text: 'Join', url: 'https://t.me/' + CHANNEL_USERNAME }]
        ] };
        const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation', param = pd.mediaType === 'video' ? 'video' : 'animation';
        await tgApi(method, { chat_id: chatId, [param]: pd.fileId, caption, parse_mode: 'HTML', reply_markup: kb }, env);
        const postId = Math.random().toString(36).slice(2, 8);
        await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId, JSON.stringify({ mediaType: pd.mediaType, fileId: pd.fileId, caption, inlineKeyboard: kb, targetMsgId: msgId })).run();
        await clearState(chatId, env);
        await tgApi('sendMessage', { chat_id: chatId, text: t.post_channel, reply_markup: { inline_keyboard: [[{ text: t.send_now, callback_data: 'pnow-' + postId }], [{ text: t.m15, callback_data: 's15-' + postId }, { text: t.m30, callback_data: 's30-' + postId }], [{ text: t.h1, callback_data: 's60-' + postId }, { text: t.h2, callback_data: 's120-' + postId }], [{ text: t.cancel, callback_data: 'scancel-' + postId }]] } }, env);
        return new Response('OK');
      }

      if (isAdmin && m.audio) {
        if (m.forward_from_chat && m.forward_from_message_id && st?.state_type === 'bulkfix') {
          const isChannel = m.forward_from_chat.username === CHANNEL_USERNAME || String(m.forward_from_chat.id) === String(CHANNEL_ID);
          if (isChannel) {
            const t = getTexts(await getUserLang(chatId, env));
            const byFile = await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE file_id=?').bind(m.audio.file_id).first();
            const matched = byFile || await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) LIMIT 1').bind(m.audio.title || '', m.audio.performer || '').first();
            if (matched) {
              await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(m.forward_from_message_id, matched.rowid).run();
              await tgApi('sendMessage', { chat_id: chatId, text: `${t.bulkfix_updated}\n${escapeHtml(matched.artist)} - ${escapeHtml(matched.title)}\nmsg_id = ${m.forward_from_message_id}`, parse_mode: 'HTML' }, env);
            } else await tgApi('sendMessage', { chat_id: chatId, text: t.bulkfix_notfound + '\n' + escapeHtml((m.audio.performer || '?') + ' - ' + (m.audio.title || '?')), parse_mode: 'HTML' }, env);
            return new Response('OK');
          }
        }
        if (st?.state_type === 'version') {
          const p = JSON.parse(st.payload), label = m.audio.title || m.audio.file_name || 'New';
          const vId = 'v' + p.key.replace(/[^a-z0-9]/gi, '') + Math.random().toString(36).slice(2, 8);
          await env.MY_DB.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)').bind(vId, p.key, label, m.audio.file_id).run();
          const t = getTexts(await getUserLang(chatId, env));
          await tgApi('sendMessage', { chat_id: chatId, text: t.ver_recv, reply_markup: { inline_keyboard: [[{ text: t.done, callback_data: 'donever-' + p.key }], [{ text: t.cancel_op, callback_data: 'cancelver-' + p.key }]] } }, env);
          return new Response('OK');
        }
        if (st?.state_type === 'import') {
          const oid = m.forward_from_chat?.username === CHANNEL_USERNAME ? m.forward_from_message_id : null;
          await saveSongToIndex(m.audio.file_id, m.audio.title || 'Unknown', m.audio.performer || 'Unknown', oid, env, m.audio.album || '', '');
          const t = getTexts(await getUserLang(chatId, env));
          await tgApi('sendMessage', { chat_id: chatId, text: t.imported }, env);
          return new Response('OK');
        }
        ctx.waitUntil(handleAudioMessage(m, url.origin, env));
        return new Response('OK');
      }

      if (isAdmin && (m.video || m.animation)) {
        if (st && ['version', 'import', 'bulkfix'].includes(st.state_type)) return new Response('OK');
        const mediaType = m.video ? 'video' : 'animation', fileId = m.video ? m.video.file_id : m.animation.file_id;
        await setState(chatId, 'awaiting_video_link', JSON.stringify({ fileId, mediaType }), env);
        const t = getTexts(await getUserLang(chatId, env));
        await tgApi('sendMessage', { chat_id: chatId, text: t.video_received }, env);
        return new Response('OK');
      }

      if (m.text) { ctx.waitUntil(handleTextCommand(m, env, ctx, url.origin)); return new Response('OK'); }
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
      if (now - (parseInt(last?.value || '0', 10) || 0) >= 86400000) {
        const songs = await env.MY_DB.prepare('SELECT rowid,* FROM songs ORDER BY rowid').all();
        const versions = await env.MY_DB.prepare('SELECT rowid,* FROM versions ORDER BY rowid').all();
        const backup = { date: new Date().toISOString(), songs_count: (songs.results || []).length, songs: songs.results || [], versions: versions.results || [] };
        const form = new FormData();
        form.append('chat_id', String(ADMIN_IDS[0]));
        form.append('document', new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), 'grove_backup_' + new Date().toISOString().slice(0, 10) + '.json');
        form.append('caption', '💾 Backup | ' + (songs.results || []).length + ' songs');
        const res = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendDocument', { method: 'POST', body: form });
        if (res.ok) await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('last_backup',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(now)).run();
      }
    } catch (e) { console.error('backup:', e.message); }

    const { results } = await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 10').bind(now).all();
    for (const row of results || []) {
      try { await publishPending(JSON.parse(row.data), env); } catch (e) { console.error('schedule:', e.message); }
      await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run();
    }
  }
};
