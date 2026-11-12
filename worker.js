// ============================================================================
// Grove Music Bot — v5.5 "Violet Ultra"
// Complete In-App Engine: Synced Lyrics, Rhythm Game, Seamless Player & Native UX
// ============================================================================
const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const BOT_USERNAME = 'grovemusicbot';
const ADMIN_IDS = [1113439693, 8480671643];
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';
const MINI_APP_SHORT = 'app';

const FALLBACK = {
  BOT_TOKEN: '9217210312:AAFuYZnO86Ff2pflcZFj2bLmnVYER6pEts',
  LASTFM_API_KEY: 'dd92931d2d4addeffe6c5cd1242deacb',
  SPOTIFY_CLIENT_ID: 'f261b32eabd24fc6a0e6fde9d94a1c47',
  SPOTIFY_CLIENT_SECRET: '80702d7f63e54d4cbe58dfe6e76143c7',
  APIFY_TOKENS: ['apify_api_nQPs7Lb7mrC9yCZjbA9Hm6xxpMTegE2oQgQU']
};

const cfg = e => ({
  BOT_TOKEN: (e && e.BOT_TOKEN) || FALLBACK.BOT_TOKEN,
  LASTFM: (e && e.LASTFM_API_KEY) || FALLBACK.LASTFM_API_KEY,
  SP_ID: (e && e.SPOTIFY_CLIENT_ID) || FALLBACK.SPOTIFY_CLIENT_ID,
  SP_SEC: (e && e.SPOTIFY_CLIENT_SECRET) || FALLBACK.SPOTIFY_CLIENT_SECRET,
  APIFY: (e && e.APIFY_TOKENS) ? String(e.APIFY_TOKENS).split(',').map(s => s.trim()).filter(Boolean) : FALLBACK.APIFY
});

const APP_URL = o => o + '/app';
const MINI_LINK = 'https://t.me/' + BOT_USERNAME + '/' + MINI_APP_SHORT;

const T = {
  fa: {
    welcome: '👋 به ربات موسیقی Grove خوش آمدید!\n\n🎧 ',
    welcome_sub: 'از دکمه‌های زیر استفاده کنید:',
    lang_changed: '✅ زبان به فارسی تغییر یافت.',
    language_prompt: '🌐 زبان مورد نظر خود را انتخاب کنید:',
    join_req: '⚠️ برای استفاده از ربات، ابتدا عضو کانال ما شوید.',
    join_btn: '📢 عضویت در کانال',
    check_join: '✅ عضو شدم / بررسی',
    joined: '✅ عضویت شما تأیید شد!',
    not_joined: '❌ شما هنوز عضو کانال نشده‌اید!',
    search_btn: '🔍 جستجوی آهنگ',
    search_prompt: '🔍 نام آهنگ یا خواننده را بفرستید:',
    no_results: '❌ هیچ آهنگی یافت نشد.',
    results: '🔍 نتایج جستجو: ',
    cancel: '❌ لغو',
    link_btn: '🎵 مشاهده در کانال',
    sent: '✅ ارسال شد!',
    post_channel: '📤 ارسال به کانال',
    send_now: '🚀 فوری',
    m15: '⏰ ۱۵ دقیقه',
    m30: '⏰ ۳۰ دقیقه',
    h1: '⏰ ۱ ساعت',
    h2: '⏰ ۲ ساعت',
    imported: '✅ اضافه شد',
    import_prompt: '📥 حالت ایمپورت فعال شد. آهنگ بفرستید و در آخر /done بزنید.',
    import_done: '✅ ایمپورت تمام شد.',
    other_versions: '🎵 سایر نسخه‌ها',
    add_version: '➕ افزودن نسخه',
    del_versions: '🗑 حذف نسخه',
    select_version: '🎵 نسخه را انتخاب کنید:',
    no_versions: '❌ نسخه دیگری ثبت نشده است.',
    done: '✅ اتمام',
    cancel_op: '❌ لغو',
    close: '🔙 بستن',
    del_title: '🗑 حذف کن: ',
    all_del: '🗑 همه نسخه‌ها حذف شدند',
    del_prefix: '❌ ',
    ver_recv: '✅ نسخه دریافت شد. فایل بعدی:',
    send_files: '📥 فایل‌های دیگر را بفرستید.',
    now_playing: '🎶 Now Playing',
    artist: '👤 Artist:',
    title: '🎵 Title:',
    released: '📅 Released:',
    lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:',
    album_label: '💿 Album:',
    join_us: 'عضویت',
    myid: '🆔 آیدی:',
    rec_error: '⚠️ خطا در پردازش صوت.',
    not_found: '❌ آهنگ شناسایی نشد.',
    bulkfix: '📦 حالت تعمیر لینک فعال شد.\n\nپست‌های کانال را فوروارد کنید.\nبرای پایان /done بزنید.',
    bulkfix_done: '✅ حالت تعمیر لینک بسته شد.',
    link_added: '✅ لینک ثبت شد.',
    bulkfix_updated: '✅ آپدیت شد',
    bulkfix_notfound: '⚠️ در دیتابیس پیدا نشد:',
    invalid_link: '❌ لینک نامعتبر.',
    not_found_name: '❌ پیدا نشد: ',
    db_status: '🗄 وضعیت دیتابیس',
    usage_setmsg: '📝 روش استفاده:\n/setmsg <rowid> <msg_id>',
    usage_addlink: '📝 روش استفاده:\n/addlink <link> <song name>',
    usage_setgenre: '📝 روش استفاده:\n/setgenre <song name> | <genre>\nیا /setgenre #12 | Phonk',
    must_be_numbers: '❌ اعداد باید معتبر باشند.',
    row_not_found: '❌ ردیف پیدا نشد: ',
    updated: '✅ آپدیت شد:',
    no_rows: '❌ ردیفی یافت نشد: ',
    dedupe_start: '🔄 اصلاح تکراری‌ها...',
    dedupe_done: '✅ اصلاح تکراری تمام شد.',
    stats_title: '📊 آمار دیتابیس',
    stats_total: 'کل آهنگ‌ها:',
    stats_linked: 'دارای لینک کانال:',
    stats_missing: 'فاقد لینک کانال:',
    stats_top: 'برترین خواننده‌ها:',
    random_empty: '❌ آهنگی در دیتابیس نیست.',
    purge_start: '🧹 در حال پاکسازی تگ‌های اضافی...',
    purge_done: '✅ پاکسازی تگ‌ها تمام شد!',
    video_received: '🎬 ویدیو دریافت شد. لینک پست کانال آهنگ مربوطه را بفرستید.',
    song_not_found_db: '❌ آهنگ در دیتابیس پیدا نشد.',
    invalid_link_format: '❌ فرمت لینک اشتباه است.',
    app_btn: '🟣 ورود به مینی‌اپ و پلیر',
    only_private: '⚠️ این دستور فقط در چت خصوصی ربات کار می‌کند.',
    player_prompt: '🎧 برای پخش آنلاین آهنگ‌ها، اجرای بازی ریتمیک و مشاهده متن ترانه‌ها روی دکمه زیر بزنید:'
  },
  en: {
    welcome: '👋 Welcome to Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'Use the buttons below:',
    lang_changed: '✅ Language changed to English.',
    language_prompt: '🌐 Select your language:',
    join_req: '⚠️ Please join our channel first.',
    join_btn: '📢 Join Channel',
    check_join: '✅ Check Membership',
    joined: '✅ Membership confirmed!',
    not_joined: '❌ You have not joined yet!',
    search_btn: '🔍 Search Songs',
    search_prompt: '🔍 Send song title or artist:',
    no_results: '❌ No songs found.',
    results: '🔍 Search Results: ',
    cancel: '❌ Cancel',
    link_btn: '🎵 View in Channel',
    sent: '✅ Sent!',
    post_channel: '📤 Post to Channel',
    send_now: '🚀 Post Now',
    m15: '⏰ 15 min',
    m30: '⏰ 30 min',
    h1: '⏰ 1 hour',
    h2: '⏰ 2 hours',
    imported: '✅ Added',
    import_prompt: '📥 Import mode activated. Send audio files and /done when finished.',
    import_done: '✅ Import completed.',
    other_versions: '🎵 Other Versions',
    add_version: '➕ Add Version',
    del_versions: '🗑 Delete Version',
    select_version: '🎵 Select version:',
    no_versions: '❌ No other versions.',
    done: '✅ Done',
    cancel_op: '❌ Cancel',
    close: '🔙 Close',
    del_title: '🗑 Delete: ',
    all_del: '🗑 All deleted',
    del_prefix: '❌ ',
    ver_recv: '✅ Version received. Next file:',
    send_files: '📥 Send more files.',
    now_playing: '🎶 Now Playing',
    artist: '👤 Artist:',
    title: '🎵 Title:',
    released: '📅 Released:',
    lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:',
    album_label: '💿 Album:',
    join_us: 'Join',
    myid: '🆔 ID:',
    rec_error: '⚠️ Error recognizing audio.',
    not_found: '❌ Song not recognized.',
    bulkfix: '📦 Link Fix Mode.\n\nForward channel posts here.\nSend /done when finished.',
    bulkfix_done: '✅ Link Fix Mode closed.',
    link_added: '✅ Link added.',
    bulkfix_updated: '✅ Updated',
    bulkfix_notfound: '⚠️ Not found in DB:',
    invalid_link: '❌ Invalid link.',
    not_found_name: '❌ Not found: ',
    db_status: '🗄 DB Status',
    usage_setmsg: '📝 Usage:\n/setmsg <rowid> <msg_id>',
    usage_addlink: '📝 Usage:\n/addlink <link> <song name>',
    usage_setgenre: '📝 Usage:\n/setgenre <song name> | <genre>',
    must_be_numbers: '❌ Numbers must be valid.',
    row_not_found: '❌ Row not found: ',
    updated: '✅ Updated:',
    no_rows: '❌ No rows matching: ',
    dedupe_start: '🔄 Fixing duplicates...',
    dedupe_done: '✅ Dedupe completed.',
    stats_title: '📊 Statistics',
    stats_total: 'Total songs:',
    stats_linked: 'With channel link:',
    stats_missing: 'Missing link:',
    stats_top: 'Top artists:',
    random_empty: '❌ No songs in DB.',
    purge_start: '🧹 Cleaning tags...',
    purge_done: '✅ Purge complete!',
    video_received: '🎬 Video received. Send the channel post link.',
    song_not_found_db: '❌ Song not found in DB.',
    invalid_link_format: '❌ Invalid link format.',
    app_btn: '🟣 Open Mini App',
    only_private: '⚠️ Private chat only.',
    player_prompt: '🎧 Tap below to launch the Mini App player, rhythm game, and synced lyrics:'
  },
  ru: {
    welcome: '👋 Добро пожаловать в Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'Используйте кнопки ниже:',
    lang_changed: '✅ Язык изменен на Русский.',
    language_prompt: '🌐 Выберите язык:',
    join_req: '⚠️ Сначала подпишитесь на наш канал.',
    join_btn: '📢 Подписаться',
    check_join: '✅ Проверить',
    joined: '✅ Подтверждено!',
    not_joined: '❌ Вы еще не подписались!',
    search_btn: '🔍 Поиск',
    search_prompt: '🔍 Отправьте название трека:',
    no_results: '❌ Не найдено.',
    results: '🔍 Результаты: ',
    cancel: '❌ Отмена',
    link_btn: '🎵 Открыть в канале',
    sent: '✅ Отправлено!',
    post_channel: '📤 Опубликовать',
    send_now: '🚀 Сейчас',
    m15: '⏰ 15 мин',
    m30: '⏰ 30 мин',
    h1: '⏰ 1 час',
    h2: '⏰ 2 часа',
    imported: '✅ Добавлено',
    import_prompt: '📥 Режим импорта. /done для завершения.',
    import_done: '✅ Готово.',
    other_versions: '🎵 Другие версии',
    add_version: '➕ Добавить',
    del_versions: '🗑 Удалить',
    select_version: '🎵 Выберите версию:',
    no_versions: '❌ Версий нет.',
    done: '✅ Готово',
    cancel_op: '❌ Отмена',
    close: '🔙 Закрыть',
    del_title: '🗑 Удалить: ',
    all_del: '🗑 Всё удалено',
    del_prefix: '❌ ',
    ver_recv: '✅ Версия получена.',
    send_files: '📥 Файлы:',
    now_playing: '🎶 Now Playing',
    artist: '👤 Artist:',
    title: '🎵 Title:',
    released: '📅 Released:',
    lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:',
    album_label: '💿 Album:',
    join_us: 'Подписаться',
    myid: '🆔 ID:',
    rec_error: '⚠️ Ошибка распознавания.',
    not_found: '❌ Не найдено.',
    bulkfix: '📦 Режим ссылок.\n\n/done для завершения.',
    bulkfix_done: '✅ Закрыто.',
    link_added: '✅ Ссылка сохранена.',
    bulkfix_updated: '✅ Обновлено',
    bulkfix_notfound: '⚠️ Не найдено:',
    invalid_link: '❌ Неверная ссылка.',
    not_found_name: '❌ Не найдено: ',
    db_status: '🗄 Статус БД',
    usage_setmsg: '📝 /setmsg <rowid> <msg_id>',
    usage_addlink: '📝 /addlink <link> <song>',
    usage_setgenre: '📝 /setgenre <song> | <genre>',
    must_be_numbers: '❌ Числа неверны.',
    row_not_found: '❌ Не найдено: ',
    updated: '✅ Обновлено:',
    no_rows: '❌ Нет строк: ',
    dedupe_start: '🔄 Исправление...',
    dedupe_done: '✅ Готово.',
    stats_title: '📊 Статистика',
    stats_total: 'Всего:',
    stats_linked: 'С ссылкой:',
    stats_missing: 'Без ссылки:',
    stats_top: 'Топ:',
    random_empty: '❌ Нет треков.',
    purge_start: '🧹 Очистка...',
    purge_done: '✅ Готово!',
    video_received: '🎬 Видео получено. Отправьте ссылку на пост.',
    song_not_found_db: '❌ Трек не найден в БД.',
    invalid_link_format: '❌ Неверный формат.',
    app_btn: '🟣 Открыть мини-апп',
    only_private: '⚠️ Только личный чат.',
    player_prompt: '🎧 Нажмите ниже, чтобы открыть плеер, тексты и игру:'
  },
  ar: {
    welcome: '👋 مرحباً بك في Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'استخدم الأزرار أدناه:',
    lang_changed: '✅ تم تغيير اللغة إلى العربية.',
    language_prompt: '🌐 اختر لغتك المفضلة:',
    join_req: '⚠️ يرجى الانضمام إلى قناتنا أولاً.',
    join_btn: '📢 الانضمام للقناة',
    check_join: '✅ تحقق من الانضمام',
    joined: '✅ تم تأكيد انضمامك!',
    not_joined: '❌ لم تنضم للقناة بعد!',
    search_btn: '🔍 بحث عن أغنية',
    search_prompt: '🔍 أرسل اسم الأغنية أو الفنان:',
    no_results: '❌ لم يتم العثور على نتائج.',
    results: '🔍 نتائج البحث: ',
    cancel: '❌ إلغاء',
    link_btn: '🎵 عرض في القناة',
    sent: '✅ تم الإرسال!',
    post_channel: '📤 نشر في القناة',
    send_now: '🚀 نشر فوري',
    m15: '⏰ 15 دقيقة',
    m30: '⏰ 30 دقيقة',
    h1: '⏰ ساعة',
    h2: '⏰ ساعتان',
    imported: '✅ تمت الإضافة',
    import_prompt: '📥 وضع الاستيراد. أرسل الملفات ثم /done عند الانتهاء.',
    import_done: '✅ انتهى الاستيراد.',
    other_versions: '🎵 نسخ أخرى',
    add_version: '➕ إضافة نسخة',
    del_versions: '🗑 حذف نسخة',
    select_version: '🎵 اختر النسخة:',
    no_versions: '❌ لا توجد نسخ أخرى.',
    done: '✅ تم',
    cancel_op: '❌ إلغاء',
    close: '🔙 إغلاق',
    del_title: '🗑 حذف: ',
    all_del: '🗑 تم حذف جميع النسخ',
    del_prefix: '❌ ',
    ver_recv: '✅ تم استلام النسخة.',
    send_files: '📥 أرسل المزيد:',
    now_playing: '🎶 Now Playing',
    artist: '👤 Artist:',
    title: '🎵 Title:',
    released: '📅 Released:',
    lyrics: '📜 Lyrics:',
    genres: '🎼 Genres:',
    album_label: '💿 Album:',
    join_us: 'انضمام',
    myid: '🆔 ID:',
    rec_error: '⚠️ خطأ في التعرف على الصوت.',
    not_found: '❌ لم يتم التعرف على الصوت.',
    bulkfix: '📦 وضع تصحيح الروابط.\n\n/done للإنهاء.',
    bulkfix_done: '✅ تم الإغلاق.',
    link_added: '✅ تمت إضافة الرابط.',
    bulkfix_updated: '✅ تم التحديث',
    bulkfix_notfound: '⚠️ غير موجود في القاعدة:',
    invalid_link: '❌ رابط غير صالح.',
    not_found_name: '❌ غير موجود: ',
    db_status: '🗄 حالة قاعدة البيانات',
    usage_setmsg: '📝 /setmsg <rowid> <msg_id>',
    usage_addlink: '📝 /addlink <link> <song>',
    usage_setgenre: '📝 /setgenre <song> | <genre>',
    must_be_numbers: '❌ الأرقام غير صالحة.',
    row_not_found: '❌ الصف غير موجود: ',
    updated: '✅ تم التحديث:',
    no_rows: '❌ لا توجد صفوف: ',
    dedupe_start: '🔄 إصلاح التكرار...',
    dedupe_done: '✅ تم إصلاح التكرار.',
    stats_title: '📊 إحصائيات',
    stats_total: 'الإجمالي:',
    stats_linked: 'مع روابط:',
    stats_missing: 'بدون روابط:',
    stats_top: 'الأكثر استماعاً:',
    random_empty: '❌ لا توجد أغاني.',
    purge_start: '🧹 جاري التنظيف...',
    purge_done: '✅ تم التنظيف!',
    video_received: '🎬 تم استلام الفيديو. أرسل رابط المنشور.',
    song_not_found_db: '❌ الأغنية غير موجودة في القاعدة.',
    invalid_link_format: '❌ تنسيق الرابط غير صالح.',
    app_btn: '🟣 فتح التطبيق المصغر',
    only_private: '⚠️ المحادثات الخاصة فقط.',
    player_prompt: '🎧 اضغط أدناه لفتح المشغل ولعبة الإيقاع وكلمات الأغاني:'
  }
};

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const buildChannelLink = id => 'https://t.me/' + CHANNEL_USERNAME + '/' + id;
const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }
});

async function tgApi(m, p, env) {
  const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/' + m, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p)
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || m + ' failed');
  return d;
}

async function tgApiForm(m, fields, fileField, blob, filename, env) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, String(v));
  f.append(fileField, blob, filename);
  const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/' + m, { method: 'POST', body: f });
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

function channelKeyboard(appUrl, songKey, hasVersions) {
  const kb = [
    [btn('📢 Join', { url: 'https://t.me/' + CHANNEL_USERNAME }, 'success'), btn('🟣 Mini App', { url: MINI_LINK }, 'primary')]
  ];
  if (hasVersions && songKey) {
    kb.push([btn(T.en.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey }, 'success')]);
  }
  return sanitizeKeyboard({ inline_keyboard: kb }, true);
}

let schemaPromise = null;
function ensureSchema(env) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const q = [
        "CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT,artwork_url TEXT)",
        "CREATE TABLE IF NOT EXISTS versions(version_id TEXT PRIMARY KEY,song_key TEXT,label TEXT,file_id TEXT)",
        "CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY,lang TEXT DEFAULT 'fa',state_type TEXT,payload TEXT)",
        "CREATE TABLE IF NOT EXISTS pending_posts(post_id TEXT PRIMARY KEY,data TEXT)",
        "CREATE TABLE IF NOT EXISTS schedules(id INTEGER PRIMARY KEY AUTOINCREMENT,post_id TEXT,target_time INTEGER,data TEXT)",
        "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)",
        "CREATE TABLE IF NOT EXISTS autogenre_jobs(song_rowid INTEGER PRIMARY KEY,status TEXT DEFAULT 'done',attempts INTEGER DEFAULT 0,last_error TEXT,updated_at TEXT)"
      ];
      for (const s of q) {
        try { await env.MY_DB.prepare(s).run(); } catch (e) {}
      }
      try { await env.MY_DB.prepare('ALTER TABLE songs ADD COLUMN artwork_url TEXT').run(); } catch (e) {}
    })();
  }
  return schemaPromise;
}

const getUserLang = async (id, env) => {
  const r = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(id).first();
  return (r && r.lang) || 'fa';
};
const setUserLang = async (id, l, env) => env.MY_DB.prepare(
  "INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang"
).bind(id, l).run();
const getState = (id, env) => env.MY_DB.prepare('SELECT state_type,payload FROM user_states WHERE chat_id=?').bind(id).first();
const setState = (id, t, p, env) => env.MY_DB.prepare(
  'INSERT INTO user_states(chat_id,state_type,payload) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload'
).bind(id, t, p || '').run();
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

const checkMembership = async (id, env) => {
  try {
    const r = await tgApi('getChatMember', { chat_id: CHANNEL_ID, user_id: id }, env);
    return ['creator', 'administrator', 'member'].includes(r.result.status);
  } catch (e) {
    return false;
  }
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

async function fetchImageBlob(url) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' } });
    if (!r.ok) return null;
    const ct = r.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const b = await r.arrayBuffer();
    if (b.byteLength < 500 || b.byteLength > 8e6) return null;
    return new Blob([b], { type: ct });
  } catch (e) {
    return null;
  }
}

async function findArtworkFallback(a, t) {
  try {
    const r = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(a + ' ' + t) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    if (d.results && d.results[0] && d.results[0].artworkUrl100) return d.results[0].artworkUrl100.replace('100x100bb', '600x600bb');
  } catch (e) {}
  try {
    const r = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(a + ' ' + t), { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    if (d.data && d.data[0] && d.data[0].album && d.data[0].album.cover_xl) return d.data[0].album.cover_xl;
  } catch (e) {}
  return null;
}

async function sendCoverPhoto(chatId, a, t, artUrl, caption, env) {
  const fb = await findArtworkFallback(a, t);
  const ph = 'https://placehold.co/600x600/171026/e879f9/png?text=' + encodeURIComponent(String(t || 'Grove').slice(0, 40));
  for (const u of [artUrl, fb, ph].filter(Boolean)) {
    const b = await fetchImageBlob(u);
    if (!b) continue;
    try {
      const r = await tgApiForm('sendPhoto', { chat_id: String(chatId), caption, parse_mode: 'HTML' }, 'photo', b, 'cover.jpg', env);
      return r.result.message_id;
    } catch (e) {}
  }
  try {
    const r = await tgApi('sendMessage', { chat_id: chatId, text: caption, parse_mode: 'HTML' }, env);
    return r.result.message_id;
  } catch (e) {
    return null;
  }
}

function welcomeKeyboard(lang, origin) {
  const t = T[lang] || T.fa;
  return sanitizeKeyboard({
    inline_keyboard: [
      [
        btn(t.search_btn, { callback_data: 'start_search' }, 'primary'),
        btn('🎲 ' + (lang === 'fa' ? 'تصادفی' : lang === 'ru' ? 'Случайный' : lang === 'ar' ? 'عشوائي' : 'Random'), { callback_data: 'welcome_random' }, 'success')
      ],
      [btn(t.app_btn, { web_app: { url: APP_URL(origin) } }, 'primary')],
      [btn('🌐 ' + (lang === 'fa' ? 'زبان' : lang === 'ru' ? 'Язык' : lang === 'ar' ? 'اللغة' : 'Language'), { callback_data: 'welcome_lang' }, 'primary')]
    ]
  }, false);
}

async function sendWelcome(chatId, env, origin) {
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  await tgApi('sendMessage', {
    chat_id: chatId,
    text: t.welcome + t.welcome_sub + '\n\n🎧 ' + CHANNEL_ID,
    parse_mode: 'HTML',
    reply_markup: welcomeKeyboard(l, origin)
  }, env);
}

const sendForceJoin = async (id, env) => {
  const t = T[await getUserLang(id, env)];
  await tgApi('sendMessage', {
    chat_id: id,
    text: t.join_req,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [
        [btn(t.join_btn, { url: 'https://t.me/' + CHANNEL_USERNAME }, 'primary')],
        [btn(t.check_join, { callback_data: 'check_join' }, 'success')]
      ]
    }, false)
  }, env);
};

const sendLanguageMenu = async (id, env) => tgApi('sendMessage', {
  chat_id: id,
  text: (T[await getUserLang(id, env)] || T.fa).language_prompt,
  reply_markup: sanitizeKeyboard({
    inline_keyboard: [
      [{ text: '🇮🇷 فارسی', callback_data: 'setlang_fa' }, { text: '🇬🇧 English', callback_data: 'setlang_en' }],
      [{ text: '🇷🇺 Русский', callback_data: 'setlang_ru' }, { text: '🇸🇦 العربية', callback_data: 'setlang_ar' }]
    ]
  }, false)
}, env);

async function performSearch(chatId, q, env, t) {
  const s = String(q || '').slice(0, 50).toLowerCase().trim();
  if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  const { results } = await env.MY_DB.prepare(
    'SELECT rowid AS id,* FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 10'
  ).bind(s, s).all();
  if (!results || !results.length) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: t.results,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: results.map(r => [btn('🎵 ' + r.artist + ' - ' + r.title, { callback_data: 'find-' + r.id }, 'primary')])
    }, false)
  }, env);
}

async function sendVersionsToUser(chatId, key, env, lang) {
  const t = T[lang] || T.fa;
  const { results } = await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(key).all();
  if (results && results.length) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.select_version,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: results.map(v => [btn('🎵 ' + v.label, { callback_data: 'get-' + v.id }, 'primary')])
      }, false)
    }, env);
  } else {
    await tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
  }
}

async function updateOriginalPost(chatId, st, env) {
  if (!st.origAudioMsgId) return;
  const t = T[await getUserLang(chatId, env)];
  const r = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(st.key).first();
  const hasV = r && r.c > 0;
  let kb = st.origKeyboard || { inline_keyboard: [] };
  kb.inline_keyboard = (kb.inline_keyboard || []).filter(row => !row.some(b => (b.callback_data && /^(addver|manver)-/.test(b.callback_data)) || (b.url && b.url.includes('?start=ver_' + st.key))));
  if (hasV) kb.inline_keyboard.push([btn(t.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + st.key }, 'success')]);
  kb.inline_keyboard.push([btn(t.add_version, { callback_data: 'addver-' + st.key }, 'primary')]);
  if (hasV) kb.inline_keyboard.push([btn(t.del_versions, { callback_data: 'manver-' + st.key }, 'danger')]);
  try {
    await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: st.origAudioMsgId, reply_markup: sanitizeKeyboard(kb, false) }, env);
  } catch (e) {}
}

// ---------------------------------------------------------------- audio pipe
async function handleAudioMessage(m, origin, env) {
  const chatId = m.chat.id, fileId = m.audio.file_id, t = T[await getUserLang(chatId, env)], tCap = T.en;
  try {
    let artist = m.audio.performer || 'Unknown Artist', title = m.audio.title || 'Unknown Title', album = m.audio.album || '', releaseDate = '', lyrics = '', artworkUrl = null, rawGenres = [], song = null, tF = false, aF = false;
    if (m.audio.file_name) {
      const fn = m.audio.file_name.replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
      if (title === 'Unknown Title') { title = fn; tF = true; }
      if (artist === 'Unknown Artist' && fn.includes(' - ')) {
        const p = fn.split(' - ');
        artist = p[0].trim();
        title = p.slice(1).join(' - ').trim();
        aF = true;
        tF = true;
      }
    }
    artist = artist.replace(/\s+/g, ' ').trim();
    title = title.replace(/\s+/g, ' ').trim();
    album = String(album).replace(/\s+/g, ' ').trim();
    const dirty = artist;
    artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim();
    const wasDirty = dirty !== artist;
    const lc = (artist + ' ' + title).toLowerCase();
    if (/phonk|drift|aggrophonck/.test(lc)) rawGenres.push('phonk');
    if (/funk|baile|brazilian/.test(lc) || artist.toLowerCase().startsWith('mc ') || artist.toLowerCase().startsWith('dj ')) rawGenres.push('funk');
    const reliable = artist !== 'Unknown Artist' && !aF && title !== 'Unknown Title' && !tF && !wasDirty;
    const C = cfg(env);
    if (!reliable) {
      const pub = origin + '/audio/' + encodeURIComponent(fileId);
      let ok = false, ti = 0;
      while (ti < C.APIFY.length && !ok) {
        try {
          const r = await fetch('https://api.apify.com/v2/acts/' + APIFY_ACTOR + '/run-sync-get-dataset-items?token=' + encodeURIComponent(C.APIFY[ti]) + '&timeout=120', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioUrl: pub }),
            signal: AbortSignal.timeout(45000)
          });
          if (r.ok) {
            const it = await r.json();
            song = it[0];
            ok = true;
          }
        } catch (e) {}
        if (!ok) ti++;
      }
      if (ok && song && song.title) {
        artist = song.artist || song.artist_name || song.subtitle || (song.artists && song.artists[0] && song.artists[0].name) || artist;
        title = song.title || song.name || title;
        lyrics = song.lyrics || '';
        artworkUrl = song.albumArt || song.cover || song.image || null;
        if (song.album) album = song.album;
        if (Array.isArray(song.genre)) rawGenres.push(...song.genre.filter(g => typeof g === 'string'));
        else if (song.genre) rawGenres.push(song.genre);
      } else if (artist === 'Unknown Artist' || title === 'Unknown Title') {
        return tgApi('sendMessage', { chat_id: chatId, text: t.not_found, reply_to_message_id: m.message_id }, env);
      }
    }
    if (!lyrics.trim()) {
      try {
        const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) });
        if (r.ok) {
          const d = await r.json();
          if (d.lyrics) lyrics = d.lyrics.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        }
      } catch (e) {}
    }
    if (!artworkUrl || !releaseDate || !album) {
      try {
        const cr = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(C.SP_ID + ':' + C.SP_SEC) },
          body: 'grant_type=client_credentials',
          signal: AbortSignal.timeout(5000)
        });
        const td = await cr.json();
        if (td.access_token) {
          const sr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(artist + ' ' + title) + '&type=track&limit=1', {
            headers: { Authorization: 'Bearer ' + td.access_token },
            signal: AbortSignal.timeout(5000)
          });
          const sd = await sr.json();
          const tr = sd.tracks && sd.tracks.items && sd.tracks.items[0];
          if (tr) {
            releaseDate = releaseDate || (tr.album && tr.album.release_date) || '';
            artworkUrl = artworkUrl || (tr.album && tr.album.images && tr.album.images[0] && tr.album.images[0].url) || null;
            album = album || (tr.album && tr.album.name) || '';
            const aid = tr.artists && tr.artists[0] && tr.artists[0].id;
            if (aid) {
              const ar = await fetch('https://api.spotify.com/v1/artists/' + aid, { headers: { Authorization: 'Bearer ' + td.access_token }, signal: AbortSignal.timeout(5000) });
              const ad = await ar.json();
              if (ad.genres) rawGenres.push(...ad.genres);
            }
          }
        }
      } catch (e) {}
    }
    if (!artworkUrl || !releaseDate || !album) {
      try {
        const ds = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title), { signal: AbortSignal.timeout(5000) });
        const dd = await ds.json();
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
      try {
        const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(artist + ' ' + title) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) });
        const id = await it.json();
        const tr = id.results && id.results[0];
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
        const ai = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
          messages: [
            { role: 'system', content: 'Reply ONLY with 2-4 comma-separated music genres. No explanations.' },
            { role: 'user', content: 'Artist: ' + artist + ', Title: ' + title }
          ],
          temperature: 0.1,
          max_tokens: 30
        });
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
    finalG.forEach(g => String(g).split(/[\/,]|\s+and\s+/i).forEach(p => {
      const c = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, '');
      if (c && c !== 'dance') tags.push('#' + c);
    }));
    if (uniq.some(g => /phonk/.test(g.toLowerCase())) && !tags.some(h => h.includes('phonk'))) tags.unshift('#phonk');
    if (uniq.some(g => /funk/.test(g.toLowerCase())) && !tags.some(h => h.includes('funk'))) tags.unshift('#funk');
    const hashtags = [...new Set(['#trend', ...tags])].slice(0, 6).join(' ¦ ');
    const sep = '━━━━━━━━━━━━━━━━━━━━';
    const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';
    const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' ' + escapeHtml(artist) + '\n' + tCap.title + ' ' + escapeHtml(title) + albumLine + '\n' + tCap.released + ' ' + escapeHtml(releaseDate) + '\n' + sep + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    const lyricBlock = lyrics.trim() ? '\n' + tCap.lyrics + '\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 350)) + '</blockquote>\n' : '';
    const validGenres = finalG.length ? finalG : ['Pop', 'Trend', 'Alternative'];
    const genresAndTagsStr = tCap.genres + ' ¦ ' + hashtags;
    const genreBlock = '<blockquote>🎼 ' + genresAndTagsStr + '</blockquote>\n';
    let caption2 = lyricBlock + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    if (caption2.length > 1000) {
      const shortLy = lyrics.trim() ? '\n' + tCap.lyrics + '\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 250)) + '</blockquote>\n' : '';
      caption2 = shortLy + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    }
    const postData = { fileId, artist, title, album, releaseDate, genre: genreToSave, artworkUrl, caption1, caption2, origin };
    const pid = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(pid, JSON.stringify(postData)).run();
    const songKey = getSongKey(artist, title);
    const rV = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
    const hasV = rV && rV.c > 0;
    const coverMsgId = await sendCoverPhoto(chatId, artist, title, artworkUrl, caption1, env);
    const pubKb = [
      [btn(t.send_now, { callback_data: 'pub_' + pid + '_0' }, 'primary')],
      [
        btn(t.m15, { callback_data: 'pub_' + pid + '_15' }, 'primary'),
        btn(t.m30, { callback_data: 'pub_' + pid + '_30' }, 'primary')
      ],
      [
        btn(t.h1, { callback_data: 'pub_' + pid + '_60' }, 'primary'),
        btn(t.h2, { callback_data: 'pub_' + pid + '_120' }, 'primary')
      ]
    ];
    const audRes = await tgApi('sendAudio', {
      chat_id: chatId,
      audio: fileId,
      caption: caption2,
      parse_mode: 'HTML',
      reply_to_message_id: coverMsgId || undefined,
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          ...pubKb,
          ...(hasV ? [[btn(t.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey }, 'success')]] : []),
          [btn(t.add_version, { callback_data: 'addver-' + songKey }, 'primary')],
          ...(hasV ? [[btn(t.del_versions, { callback_data: 'manver-' + songKey }, 'danger')]] : [])
        ]
      }, false)
    }, env);
    postData.origAudioMsgId = audRes.result && audRes.result.message_id;
    await env.MY_DB.prepare('UPDATE pending_posts SET data=? WHERE post_id=?').bind(JSON.stringify(postData), pid).run();
    await saveSongToIndex(fileId, title, artist, null, env, album, genreToSave, artworkUrl);
  } catch (e) {
    await tgApi('sendMessage', { chat_id: chatId, text: t.rec_error + ' ' + (e.message || String(e)) }, env);
  }
}

async function publishPending(postData, env) {
  if (postData.isVideo) {
    const { fileId, caption, origin } = postData;
    await tgApi('sendVideo', {
      chat_id: CHANNEL_ID,
      video: fileId,
      caption: caption,
      parse_mode: 'HTML',
      reply_markup: channelKeyboard(APP_URL(origin), null, false)
    }, env);
    return;
  }
  const { fileId, artist, title, album, releaseDate, genre, artworkUrl, caption1, caption2, origin } = postData;
  const songKey = getSongKey(artist, title);
  const rV = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
  const hasV = rV && rV.c > 0;
  const coverMsgId = await sendCoverPhoto(CHANNEL_ID, artist, title, artworkUrl, caption1, env);
  const ar = await tgApi('sendAudio', {
    chat_id: CHANNEL_ID,
    audio: fileId,
    caption: caption2,
    parse_mode: 'HTML',
    reply_to_message_id: coverMsgId || undefined,
    reply_markup: channelKeyboard(APP_URL(origin), songKey, hasV)
  }, env);
  if (ar.result && ar.result.message_id) {
    await saveSongToIndex(fileId, title, artist, ar.result.message_id, env, album, genre, artworkUrl);
  }
}

// ---------------------------------------------------------------- commands
async function handleTextCommand(m, origin, env) {
  const chatId = m.chat.id, text = (m.text || '').trim();

  const st = await getState(chatId, env);
  if (st && st.state_type === 'waiting_for_song_for_video') {
    let payloadData = { fileId: '' };
    try { payloadData = JSON.parse(st.payload); } catch(e) { payloadData.fileId = st.payload; }
    const fileId = payloadData.fileId;
    
    let song = null;
    if (text.includes('t.me/') || text.length < 3) {
      song = await env.MY_DB.prepare('SELECT file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
    } else {
      song = await env.MY_DB.prepare('SELECT file_id, artist, title FROM songs WHERE lower(title) LIKE ? OR lower(artist) LIKE ? LIMIT 1').bind('%' + text.toLowerCase() + '%', '%' + text.toLowerCase() + '%').first();
      if (!song) {
        song = await env.MY_DB.prepare('SELECT file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
      }
    }

    if (!song) {
      song = { artist: 'Various Artists', title: 'Music Edit' };
    }

    await clearState(chatId, env);

    const videoCaption = '<blockquote>#edit</blockquote>\n🎵 <b>Music | ' + escapeHtml(song.artist) + ' - ' + escapeHtml(song.title) + '</b>\n\n🖤 @' + CHANNEL_USERNAME;
    const postData = { isVideo: true, fileId, artist: song.artist, title: song.title, caption: videoCaption, origin };
    const pid = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(pid, JSON.stringify(postData)).run();

    const pubKb = [
      [btn(t.send_now, { callback_data: 'pub_' + pid + '_0' }, 'primary')],
      [btn(t.m15, { callback_data: 'pub_' + pid + '_15' }, 'primary'), btn(t.m30, { callback_data: 'pub_' + pid + '_30' }, 'primary')],
      [btn(t.h1, { callback_data: 'pub_' + pid + '_60' }, 'primary'), btn(t.h2, { callback_data: 'pub_' + pid + '_120' }, 'primary')]
    ];

    await tgApi('sendVideo', {
      chat_id: chatId,
      video: fileId,
      caption: videoCaption,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: pubKb }, false)
    }, env);

    return;
  }


  


  
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const send = (txt, kb) => tgApi('sendMessage', { chat_id: chatId, text: txt, parse_mode: 'HTML', reply_markup: kb }, env);

  // If user sends a Telegram post link (e.g. after sending video), automatically link to latest song
  if (text.includes('t.me/') && text.match(/\/(\d+)$/)) {
    const mMatch = text.match(/\/(\d+)$/);
    if (mMatch) {
      const msgId = parseInt(mMatch[1]);
      const latestSong = await env.MY_DB.prepare('SELECT file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
      if (latestSong) {
        await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE file_id=?').bind(msgId, latestSong.file_id).run();
        await clearState(chatId, env);
        
        // Also update caption of the channel message to match user screenshot format
        try {
          const customCaption = '<blockquote>#edit</blockquote>\n🎵 <b>Music | ' + escapeHtml(latestSong.artist) + ' - ' + escapeHtml(latestSong.title) + '</b>\n\n🖤 @' + CHANNEL_USERNAME;
          await tgApi('editMessageCaption', {
            chat_id: CHANNEL_ID,
            message_id: msgId,
            caption: customCaption,
            parse_mode: 'HTML'
          }, env);
        } catch (e) {
          console.error('Edit caption error:', e);
        }

        return send('✅ ویدیو / پست کانال با موفقیت به آهنگ <b>' + escapeHtml(latestSong.artist) + ' - ' + escapeHtml(latestSong.title) + '</b> متصل شد و کپشن آن تنظیم گردید! (مسیج آیدی: ' + msgId + ')');
      }
    }
  }

  if (text === '/start' || text.startsWith('/start ')) {
    const p = text.split(' ')[1] || '';
    if (p.startsWith('ver_')) {
      const key = p.slice(4);
      return sendVersionsToUser(chatId, key, env, l);
    }
    return sendWelcome(chatId, env, origin);
  }

  if (text === '/player') {
    if (m.chat.type !== 'private') return send(t.only_private);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: '🎧 <b>Grove Music Player</b>\n\n' + (t.player_prompt || '🎧 برای اجرای پلیر، روی دکمه زیر بزنید:'),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          [btn(t.app_btn, { web_app: { url: APP_URL(origin) } }, 'primary')]
        ]
      }, false)
    }, env);
  }

  if (text === '/stats') {
    const total = (await env.MY_DB.prepare('SELECT COUNT(*) as c FROM songs').first()).c;
    const linked = (await env.MY_DB.prepare('SELECT COUNT(*) as c FROM songs WHERE channel_msg_id IS NOT NULL').first()).c;
    const top = await env.MY_DB.prepare('SELECT artist, COUNT(*) as c FROM songs GROUP BY artist ORDER BY c DESC LIMIT 5').all();
    const topText = (top.results || []).map((x, i) => `${i + 1}. ${x.artist} (${x.c})`).join('\n');
    return send(`📊 <b>${t.stats_title}</b>\n\n${t.stats_total} ${total}\n${t.stats_linked} ${linked}\n${t.stats_missing} ${total - linked}\n\n<b>${t.stats_top}</b>\n${topText}`);
  }

  if (text === '/random') {
    const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return send(t.random_empty);
    return send(`🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`, sanitizeKeyboard({
      inline_keyboard: [
        [btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')],
        [btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]
      ]
    }, false));
  }

  if (text === '/bulkfix' && ADMIN_IDS.includes(chatId)) {
    await setState(chatId, 'bulkfix', '', env);
    return send(t.bulkfix);
  }

  if (text === '/import' && ADMIN_IDS.includes(chatId)) {
    await setState(chatId, 'import', '', env);
    return send(t.import_prompt);
  }

  if (text === '/done' && ADMIN_IDS.includes(chatId)) {
    await clearState(chatId, env);
    return send(t.done);
  }

  if (text.startsWith('/addlink ') && ADMIN_IDS.includes(chatId)) {
    const parts = text.slice(9).trim().split(/\s+/);
    if (parts.length < 2) return send(t.usage_addlink);
    const link = parts[0];
    const name = parts.slice(1).join(' ').toLowerCase();
    const mMatch = link.match(/\/(\d+)$/);
    if (!mMatch) return send(t.invalid_link_format);
    const msgId = parseInt(mMatch[1]);
    const r = await env.MY_DB.prepare('SELECT file_id,artist,title FROM songs WHERE lower(title) LIKE ? OR lower(artist) LIKE ? LIMIT 1').bind(`%${name}%`, `%${name}%`).first();
    if (!r) return send(t.song_not_found_db);
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE file_id=?').bind(msgId, r.file_id).run();
    return send(`✅ <b>${r.artist} - ${r.title}</b> linked to ${msgId}`);
  }

  if (text.startsWith('/setgenre ') && ADMIN_IDS.includes(chatId)) {
    const raw = text.slice(10).trim();
    const parts = raw.split('|').map(s => s.trim());
    if (parts.length < 2) return send(t.usage_setgenre);
    const target = parts[0], g = parts[1];
    if (target.startsWith('#')) {
      const rowid = parseInt(target.slice(1));
      await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(g, rowid).run();
      return send(`✅ #${rowid} genre set to: ${g}`);
    }
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE lower(title)=lower(?) OR lower(artist)=lower(?)').bind(g, target, target).run();
    return send(`✅ Genre updated to: ${g}`);
  }

  return performSearch(chatId, text, env, t);
}

// ---------------------------------------------------------------- callbacks
async function handleCallbackQuery(cq, origin, env) {
  const id = cq.id, chatId = cq.message.chat.id, data = cq.data || '', msgId = cq.message.message_id;
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const ack = (txt, alert = false) => tgApi('answerCallbackQuery', { callback_query_id: id, text: txt, show_alert: alert }, env);

  if (data.startsWith('setlang_')) {
    const n = data.slice(8);
    await setUserLang(chatId, n, env);
    await ack(T[n].lang_changed);
    return sendWelcome(chatId, env, origin);
  }

  if (data === 'check_join') {
    const isM = await checkMembership(chatId, env);
    if (isM) {
      await ack(t.joined);
      return sendWelcome(chatId, env, origin);
    }
    return ack(t.not_joined, true);
  }

  if (data === 'welcome_lang') {
    await ack();
    return sendLanguageMenu(chatId, env);
  }

  if (data === 'start_search') {
    await ack();
    return tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt }, env);
  }

  if (data === 'welcome_random') {
    await ack();
    const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.random_empty }, env);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          [btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')],
          [btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]
        ]
      }, false)
    }, env);
  }

  if (data.startsWith('find-')) {
    const rowid = parseInt(data.slice(5));
    const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE rowid=?').bind(rowid).first();
    await ack();
    if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
    const kb = [];
    if (s.channel_msg_id) kb.push([btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
    kb.push([btn(t.app_btn, { web_app: { url: APP_URL(origin) } }, 'primary')]);
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption: `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>\n\n🖤 <a href="https://t.me/${CHANNEL_USERNAME}">${CHANNEL_ID}</a>`,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false)
    }, env);
  }

  if (data.startsWith('pub_')) {
    const parts = data.split('_');
    const delayMinStr = parts.pop();
    const pid = parts.slice(1).join('_');
    const delayMin = parseInt(delayMinStr);
    const pRow = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(pid).first();
    if (!pRow) return ack('Post not found.', true);
    const pData = JSON.parse(pRow.data);
    if (delayMin === 0) {
      await publishPending(pData, env);
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(pid).run();
      await ack(t.sent);
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
    } else {
      const targetTime = Math.floor(Date.now() / 1000) + (delayMin * 60);
      await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(pid, targetTime, pRow.data).run();
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(pid).run();
      await ack(`⏰ Scheduled for ${delayMin} min.`);
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
    }
  }
}

// ---------------------------------------------------------------- Mini App Backend
async function handleMiniApp(req, env) {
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
      const g = await tgApi('getFile', { file_id: fileId }, env);
      if (!g.result || !g.result.file_path) return new Response('Not found', { status: 404 });
      const fUrl = 'https://api.telegram.org/file/bot' + cfg(env).BOT_TOKEN + '/' + g.result.file_path;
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

  // --- API: Songs
  if (p === '/api/app/songs') {
    const page = parseInt(url.searchParams.get('page') || '0');
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20')));
    const genre = url.searchParams.get('genre') || '';
    const q = url.searchParams.get('q') || '';
    const offset = page * limit;

    let sql = 'SELECT rowid AS id, file_id, title, artist, album, genre, channel_msg_id, artwork_url FROM songs WHERE 1=1';
    const params = [];
    if (genre && genre !== 'All') {
      sql += ' AND lower(genre) LIKE ?';
      params.push('%' + genre.toLowerCase() + '%');
    }
    if (q) {
      sql += ' AND (lower(title) LIKE ? OR lower(artist) LIKE ?)';
      params.push('%' + q.toLowerCase() + '%', '%' + q.toLowerCase() + '%');
    }
    sql += ' ORDER BY rowid DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    let { results } = await env.MY_DB.prepare(sql).bind(...params).all();
    if ((!results || results.length === 0) && page === 0 && !q && (!genre || genre === 'all')) {
      results = [
        { id: 1, file_id: 'sample_1', title: 'Beni Özle', artist: 'Various Artists', album: 'Trend Mix', genre: 'Pop, Turkish', artwork_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80' },
        { id: 2, file_id: 'sample_2', title: 'Borderline', artist: 'Tame Impala', album: 'The Slow Rush', genre: 'Alternative, Indie', artwork_url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&q=80' },
        { id: 3, file_id: 'sample_3', title: 'Midnight Phonk', artist: 'Kordhell', album: 'Phonk Classics', genre: 'Phonk, Electronic', artwork_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80' },
        { id: 4, file_id: 'sample_4', title: 'Cyberpunk Bass', artist: 'REZZ', album: 'Spiral', genre: 'Bass, Electronic', artwork_url: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&q=80' }
      ];
    }
    return json({ page, limit, songs: results || [] });
  }

  // --- API: Genres
  if (p === '/api/app/genres') {
    const { results } = await env.MY_DB.prepare('SELECT genre FROM songs WHERE genre IS NOT NULL AND genre != ""').all();
    const set = new Set();
    for (const r of (results || [])) {
      String(r.genre).split(/[,/]/).map(s => s.trim()).filter(Boolean).forEach(g => set.add(g));
    }
    return json({ genres: Array.from(set).slice(0, 30) });
  }

  // --- API: Multi-tier Synced Lyrics
  if (p === '/api/app/lyrics') {
    const rawArtist = url.searchParams.get('artist') || '';
    const rawTitle = url.searchParams.get('title') || '';
    if (!rawArtist || !rawTitle) return json({ notFound: true, message: 'متنی پیدا نشد' });

    const cleanTitle = rawTitle.replace(/\s*[\(\[][^\)\]]*(feat|ft|remix|slowed|speed|edit|prod|version)[^\)\]]*[\)\]]/gi, '').replace(/\s*-\s*.*$/, '').trim();
    const cleanArtist = rawArtist.replace(/\s*[\(\[][^\)\]]*(feat|ft)[^\)\]]*[\)\]]/gi, '').trim();

    // 1. Direct LRCLIB get
    try {
      const u = 'https://lrclib.net/api/get?artist_name=' + encodeURIComponent(cleanArtist) + '&track_name=' + encodeURIComponent(cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'GroveMusicBot/5.5' } });
      if (r.ok) {
        const d = await r.json();
        if (d && (d.syncedLyrics || d.plainLyrics)) {
          return json({ synced: !!d.syncedLyrics, lyrics: d.syncedLyrics || d.plainLyrics });
        }
      }
    } catch(e) {}

    // 2. LRCLIB Search
    try {
      const u = 'https://lrclib.net/api/search?q=' + encodeURIComponent(cleanArtist + ' ' + cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500), headers: { 'User-Agent': 'GroveMusicBot/5.5' } });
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

    // 3. Fallback: Lyrics.ovh
    try {
      const u = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(cleanArtist) + '/' + encodeURIComponent(cleanTitle);
      const r = await fetch(u, { signal: AbortSignal.timeout(4500) });
      if (r.ok) {
        const d = await r.json();
        if (d && d.lyrics) {
          return json({ synced: false, lyrics: d.lyrics.trim() });
        }
      }
    } catch(e) {}

    return json({ notFound: true, message: 'متنی پیدا نشد' });
  }

  // --- API: Language Sync
  if (p === '/api/app/lang') {
    if (req.method === 'POST') {
      try {
        const b = await req.json();
        const userId = b.userId || b.chatId;
        const lang = b.lang || 'fa';
        if (userId) await setUserLang(userId, lang, env);
        return json({ ok: true, lang });
      } catch(e) {
        return json({ ok: false });
      }
    }
    const userId = url.searchParams.get('userId');
    const lang = userId ? await getUserLang(userId, env) : 'fa';
    return json({ lang });
  }

  // --- API: Send to Telegram
  if (p === '/api/app/send') {
    const b = await req.json();
    const chatId = b.chatId || b.userId;
    const fileId = b.fileId;
    if (!chatId || !fileId) return json({ ok: false, error: 'Missing params' }, 400);
    const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id=?').bind(fileId).first();
    if (!s) return json({ ok: false, error: 'Song not found' }, 404);
    const kb = [];
    if (s.channel_msg_id) kb.push([btn('🎵 View in Channel', { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
    kb.push([btn('🟣 Open Mini App', { url: MINI_LINK }, 'primary')]);
    await tgApi('sendAudio', {
      chat_id: chatId,
      audio: fileId,
      caption: '🎵 <b>' + escapeHtml(s.artist) + ' - ' + escapeHtml(s.title) + '</b>\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>',
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false)
    }, env);
    return json({ ok: true });
  }

  return new Response('Not found', { status: 404 });
}



async function handleBotRequest(req, env) {
  if (req.method !== 'POST') {
    return new Response('Grove Music Bot is active & running.', { status: 200 });
  }
  try {
    const update = await req.json();
    const origin = new URL(req.url).origin;
    if (update.message) {
      const m = update.message;
      if (m.audio) {
        await handleAudioMessage(m, origin, env);
      } else if (m.video || m.video_note) {
        const chatId = m.chat.id;
        const fileId = m.video ? m.video.file_id : m.video_note.file_id;
        await setState(chatId, 'waiting_for_song_for_video', JSON.stringify({ fileId }), env);
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: '🎬 ویدیو دریافت شد. لطفاً نام خواننده و آهنگ (یا لینک) را بفرستید تا ویدیو با کپشن اختصاصی و دکمه‌های ارسال آماده شود.',
          parse_mode: 'HTML'
        }, env);
      } else if (m.document) {
        const chatId = m.chat.id;
        const lang = await getUserLang(chatId, env);
        const t = T[lang] || T.fa;
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: '📥 سند/فایل دریافت شد. در صورت امکان فایل صوتی موزیک (MP3) بفرستید.',
          parse_mode: 'HTML'
        }, env);
      } else if (m.text) {
        await handleTextCommand(m, origin, env);
      }
    } else if (update.callback_query) {
      await handleCallbackQuery(update.callback_query, origin, env);
    }
  } catch (e) {
    console.error('handleBotRequest error:', e);
  }
  return new Response('OK', { status: 200 });
}

function buildMiniAppHTML(env) {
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
      --bg: #08060d;
      --surface: #140f21;
      --surface-2: #1e1730;
      --surface-3: #2b2044;
      --primary: #a855f7;
      --primary-hover: #9333ea;
      --accent: #ec4899;
      --accent-cyan: #06b6d4;
      --text: #ffffff;
      --text-dim: #9ca3af;
      --text-muted: #6b7280;
      --border: rgba(255, 255, 255, 0.08);
      --border-light: rgba(255, 255, 255, 0.15);
      --radius-sm: 8px;
      --radius-md: 14px;
      --radius-lg: 20px;
      --radius-full: 9999px;
      --safe-top: env(safe-area-inset-top, 0px);
      --safe-bottom: env(safe-area-inset-bottom, 0px);
    }

    [data-theme="midnight"] {
      --bg: #030712;
      --surface: #0f172a;
      --surface-2: #1e293b;
      --surface-3: #334155;
      --primary: #3b82f6;
      --accent: #60a5fa;
    }
    [data-theme="neon"] {
      --bg: #05050a;
      --surface: #0e0e1a;
      --surface-2: #191932;
      --surface-3: #26264d;
      --primary: #10b981;
      --accent: #06b6d4;
    }
    [data-theme="rose"] {
      --bg: #0d060a;
      --surface: #1f0f19;
      --surface-2: #2e1726;
      --surface-3: #432238;
      --primary: #f43f5e;
      --accent: #fb7185;
    }
    [data-theme="sunset"] {
      --bg: #0f0805;
      --surface: #1f120a;
      --surface-2: #331d10;
      --surface-3: #4a2b18;
      --primary: #f97316;
      --accent: #fbbf24;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent !important;
      outline: none !important;
      user-select: none;
      -webkit-user-select: none;
    }

    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      overflow-x: hidden;
      min-height: 100vh;
      padding-top: var(--safe-top);
      padding-bottom: calc(var(--safe-bottom) + 76px);
      transition: background-color 0.3s ease;
    }

    button, input, select {
      font-family: inherit;
      border: none;
      outline: none !important;
      background: none;
      color: inherit;
    }
    button:focus, button:active, input:focus, select:focus {
      outline: none !important;
      box-shadow: none !important;
    }

    /* Top Header */
    .top-header {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(14, 10, 24, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--border);
      padding: 10px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .header-brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-logo {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      background: linear-gradient(135deg, var(--primary), var(--accent));
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 18px;
      box-shadow: 0 4px 14px rgba(168, 85, 247, 0.3);
    }
    .brand-title {
      font-weight: 800;
      font-size: 17px;
      letter-spacing: -0.5px;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .icon-btn {
      width: 38px;
      height: 38px;
      border-radius: var(--radius-full);
      background: var(--surface);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text);
      cursor: pointer;
      transition: transform 0.15s, background 0.15s;
    }
    .icon-btn:active {
      transform: scale(0.92);
      background: var(--surface-2);
    }

    /* Search Box */
    .search-box {
      position: relative;
      width: 100%;
    }
    .search-input {
      width: 100%;
      height: 42px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 0 40px 0 14px;
      color: var(--text);
      font-size: 13px;
      transition: border-color 0.2s, background 0.2s;
    }
    .search-input:focus {
      border-color: var(--primary);
      background: var(--surface-2);
    }
    .search-icon {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-dim);
      pointer-events: none;
    }
    .search-clear {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 20px;
      height: 20px;
      border-radius: var(--radius-full);
      background: rgba(255, 255, 255, 0.15);
      display: none;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      cursor: pointer;
      color: #fff;
    }

    /* Chips Filter */
    .chips-row {
      display: flex;
      align-items: center;
      gap: 8px;
      overflow-x: auto;
      padding: 10px 16px 4px;
      scrollbar-width: none;
    }
    .chips-row::-webkit-scrollbar {
      display: none;
    }
    .chip {
      padding: 6px 14px;
      border-radius: var(--radius-full);
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-dim);
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.2s;
    }
    .chip.active {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
      box-shadow: 0 2px 10px rgba(168, 85, 247, 0.3);
    }

    /* Main Container Tabs */
    .tab-view {
      display: none;
      padding: 8px 16px;
    }
    .tab-view.active {
      display: block;
    }

    /* Song Item */
    .song-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      border-radius: var(--radius-md);
      background: transparent;
      transition: background 0.15s, transform 0.1s;
      cursor: pointer;
      position: relative;
    }
    .song-item:active {
      background: rgba(255, 255, 255, 0.04);
    }
    .song-item.playing {
      background: rgba(168, 85, 247, 0.12);
      border: 1px solid rgba(168, 85, 247, 0.25);
    }
    .song-cover {
      width: 50px;
      height: 50px;
      border-radius: 12px;
      background: var(--surface-2);
      flex-shrink: 0;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .song-cover img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .song-cover-wave {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: none;
      align-items: center;
      justify-content: center;
      gap: 2px;
    }
    .song-item.playing .song-cover-wave {
      display: flex;
    }
    .wave-bar {
      width: 3px;
      height: 14px;
      background: var(--primary);
      border-radius: 2px;
      animation: waveAnim 0.8s ease-in-out infinite alternate;
    }
    .wave-bar:nth-child(2) { animation-delay: 0.2s; height: 20px; }
    .wave-bar:nth-child(3) { animation-delay: 0.4s; height: 10px; }
    @keyframes waveAnim {
      0% { transform: scaleY(0.3); }
      100% { transform: scaleY(1); }
    }

    .song-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .song-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .song-artist {
      font-size: 12px;
      color: var(--text-dim);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .song-extra {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .song-dots-btn {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 18px;
      flex-shrink: 0;
      transition: color 0.15s;
    }
    .song-dots-btn:active {
      color: var(--text);
      background: rgba(255, 255, 255, 0.08);
    }
    .song-checkbox {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      border: 2px solid var(--border-light);
      display: none;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.15s;
    }
    body.select-mode .song-checkbox {
      display: flex;
    }
    body.select-mode .song-dots-btn {
      display: none;
    }
    .song-checkbox.checked {
      background: var(--primary);
      border-color: var(--primary);
    }

    /* Floating Multi-Select Action Bar */
    .multiselect-bar {
      position: fixed;
      bottom: calc(var(--safe-bottom) + 82px);
      left: 16px;
      right: 16px;
      z-index: 45;
      background: rgba(24, 18, 38, 0.95);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 12px 16px;
      display: none;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
      animation: slideUp 0.25s ease;
    }
    body.select-mode .multiselect-bar {
      display: flex;
    }
    @keyframes slideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    .ms-info {
      font-size: 13px;
      font-weight: 700;
      color: #fff;
    }
    .ms-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ms-btn {
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      background: var(--surface-3);
      color: #fff;
    }
    .ms-btn.primary {
      background: var(--primary);
    }

    /* Bottom Navigation Bar */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 50;
      background: rgba(14, 10, 24, 0.94);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-top: 1px solid var(--border);
      height: calc(var(--safe-bottom) + 60px);
      padding-bottom: var(--safe-bottom);
      display: flex;
      align-items: center;
      justify-content: space-around;
    }
    .nav-item {
      flex: 1;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      color: var(--text-dim);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: color 0.15s, transform 0.1s;
    }
    .nav-item:active {
      transform: scale(0.92);
    }
    .nav-item.active {
      color: var(--primary);
    }
    .nav-icon {
      font-size: 18px;
      line-height: 1;
    }

    /* Mini Player Bar */
    .mini-player {
      position: fixed;
      bottom: calc(var(--safe-bottom) + 62px);
      left: 12px;
      right: 12px;
      z-index: 48;
      height: 58px;
      background: rgba(25, 18, 42, 0.95);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 0 10px;
      display: none;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5);
      overflow: hidden;
    }
    .mini-player.active {
      display: flex;
    }
    .mini-progress {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background: rgba(255, 255, 255, 0.1);
    }
    .mini-progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--primary), var(--accent));
      transition: width 0.1s linear;
    }
    .mini-cover {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      background: var(--surface-3);
    }
    .mini-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .mini-title {
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mini-artist {
      font-size: 11px;
      color: var(--text-dim);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mini-controls {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .mini-btn {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      color: #fff;
      cursor: pointer;
      border-radius: var(--radius-full);
    }
    .mini-btn:active {
      transform: scale(0.9);
      background: rgba(255, 255, 255, 0.1);
    }

    /* FULL PLAYER OVERLAY */
    .full-player {
      position: fixed;
      inset: 0;
      z-index: 100;
      background: linear-gradient(180deg, #130d24 0%, #08060d 100%);
      display: none;
      flex-direction: column;
      padding: calc(var(--safe-top) + 12px) 20px calc(var(--safe-bottom) + 20px);
      overflow-y: auto;
      overflow-x: hidden;
      transform: translateY(100%);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .full-player.open {
      display: flex;
      transform: translateY(0);
    }
    .player-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    .player-close-btn {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      background: rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      color: #fff;
      cursor: pointer;
    }
    .player-header-title {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-dim);
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    /* Visualizer Area */
    .visualizer-area {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 280px;
      max-height: 360px;
      margin: 10px 0;
      position: relative;
    }

    /* 1. Organic Bass Orb */
    .bass-orb-wrapper {
      position: relative;
      width: 240px;
      height: 240px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bass-orb {
      width: 180px;
      height: 180px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ec4899, #a855f7 50%, #3b82f6 90%);
      box-shadow: 0 0 60px rgba(168, 85, 247, 0.5), inset 0 0 30px rgba(255, 255, 255, 0.3);
      filter: blur(0.5px);
      transition: transform 0.08s ease-out;
      position: relative;
    }
    .orb-glow-ring {
      position: absolute;
      inset: -25px;
      border-radius: 50%;
      border: 2px dashed rgba(168, 85, 247, 0.4);
      animation: rotateRing 15s linear infinite;
    }
    @keyframes rotateRing {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    /* 2. Vinyl Record */
    .vinyl-wrapper {
      width: 260px;
      height: 260px;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .vinyl-disc {
      width: 250px;
      height: 250px;
      border-radius: 50%;
      background: radial-gradient(circle, #0a0a0a 25%, #1c1c1c 45%, #080808 65%, #1a1a1a 85%, #050505 100%);
      border: 3px solid #333;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), inset 0 0 10px rgba(255, 255, 255, 0.1);
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: spinVinyl 8s linear infinite paused;
    }
    .vinyl-disc.spinning {
      animation-play-state: running;
    }
    @keyframes spinVinyl {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .vinyl-center-art {
      width: 95px;
      height: 95px;
      border-radius: 50%;
      border: 4px solid #111;
      object-fit: cover;
    }
    .vinyl-center-hole {
      position: absolute;
      width: 16px;
      height: 16px;
      background: #000;
      border-radius: 50%;
      border: 2px solid #555;
    }

    /* 3. Cover Art Standard */
    .cover-art-view {
      width: 260px;
      height: 260px;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7), 0 0 30px rgba(168, 85, 247, 0.25);
    }
    .cover-art-view img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* Song Info in Full Player */
    .player-meta {
      margin: 16px 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .player-title {
      font-size: 20px;
      font-weight: 800;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .player-artist {
      font-size: 14px;
      color: var(--text-dim);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Player Action Buttons */
    .player-quick-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 20px;
    }
    .p-action-btn {
      flex: 1;
      height: 40px;
      border-radius: var(--radius-md);
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #fff;
      cursor: pointer;
      transition: background 0.15s, transform 0.1s;
    }
    .p-action-btn:active {
      transform: scale(0.95);
      background: rgba(255, 255, 255, 0.14);
    }
    .p-action-btn.active {
      background: rgba(168, 85, 247, 0.2);
      border-color: var(--primary);
      color: var(--primary);
    }

    /* Seekbar */
    .player-seeker {
      margin-bottom: 16px;
    }
    .seek-slider {
      width: 100%;
      -webkit-appearance: none;
      height: 5px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.18);
      cursor: pointer;
    }
    .seek-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
      cursor: pointer;
    }
    .seek-time-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 6px;
      font-variant-numeric: tabular-nums;
    }

    /* Main Player Controls - NO WHITE OUTLINE */
    .player-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 10px;
      margin-bottom: 20px;
    }
    .ctrl-sub-btn {
      width: 42px;
      height: 42px;
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-dim);
      font-size: 20px;
      cursor: pointer;
    }
    .ctrl-sub-btn.active {
      color: var(--primary);
    }
    .ctrl-step-btn {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 24px;
      cursor: pointer;
    }
    .ctrl-step-btn:active {
      transform: scale(0.9);
    }
    .ctrl-play-btn {
      width: 66px;
      height: 66px;
      border-radius: 50% !important;
      background: linear-gradient(135deg, var(--primary), var(--accent)) !important;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff !important;
      font-size: 28px;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(168, 85, 247, 0.4) !important;
      border: none !important;
      outline: none !important;
      -webkit-tap-highlight-color: transparent !important;
    }
    .ctrl-play-btn:active {
      transform: scale(0.94);
    }

    /* SPOTIFY-STYLE SYNCHRONIZED LYRICS VIEW (Matches User Screenshot 6) */
    .lyrics-view {
      position: fixed;
      inset: 0;
      z-index: 200;
      background: linear-gradient(180deg, #1c2616 0%, #0d120a 100%);
      display: none;
      flex-direction: column;
      overflow-x: hidden;
      touch-action: pan-y;
      width: 100vw;
      height: 100vh;
      padding-top: var(--safe-top);
      padding-bottom: var(--safe-bottom);
    }
    .lyrics-view.open {
      display: flex;
    }
    .lyrics-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 18px;
      background: rgba(0, 0, 0, 0.25);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      flex-shrink: 0;
    }
    .lyrics-track-info {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .lyrics-thumb {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      object-fit: cover;
      background: #222;
      flex-shrink: 0;
    }
    .lyrics-track-meta {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .lyrics-track-title {
      font-size: 15px;
      font-weight: 800;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .lyrics-track-artist {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.7);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .lyrics-header-buttons {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .lyrics-round-btn {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      background: rgba(255, 255, 255, 0.16);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 16px;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .lyrics-round-btn:active {
      background: rgba(255, 255, 255, 0.25);
      transform: scale(0.92);
    }

    /* Scrollable Lyrics Text Container */
    .lyrics-content {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      touch-action: pan-y;
      padding: 40px 24px 60px;
      display: flex;
      flex-direction: column;
      gap: 22px;
      scroll-behavior: smooth;
    }
    .lyrics-content::-webkit-scrollbar {
      display: none;
    }
    .lyrics-line {
      font-size: 24px;
      font-weight: 700;
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.42);
      transition: all 0.22s ease-out;
      cursor: pointer;
      transform-origin: left center;
    }
    .lyrics-line.rtl {
      direction: rtl !important;
      text-align: right !important;
      transform-origin: right center;
    }
    .lyrics-line.ltr {
      direction: ltr !important;
      text-align: left !important;
    }
    .lyrics-line.active {
      color: #ffffff !important;
      font-weight: 900;
      font-size: 28px;
      transform: scale(1.03);
      text-shadow: 0 0 16px rgba(255, 255, 255, 0.35);
    }
    .lyrics-empty-state {
      margin: auto;
      text-align: center;
      color: rgba(255, 255, 255, 0.5);
      font-size: 16px;
      line-height: 1.6;
    }

    /* Bottom Playback bar inside Lyrics screen */
    .lyrics-bottom-bar {
      flex-shrink: 0;
      background: rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      padding: 12px 20px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .lyrics-seek-slider {
      width: 100%;
      -webkit-appearance: none;
      height: 4px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.25);
    }
    .lyrics-seek-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #fff;
    }
    .lyrics-time-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: rgba(255, 255, 255, 0.6);
      font-variant-numeric: tabular-nums;
    }
    .lyrics-controls-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 36px;
    }
    .lyrics-ctrl-btn {
      font-size: 24px;
      color: #fff;
      cursor: pointer;
    }
    .lyrics-ctrl-play {
      font-size: 32px;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #fff;
      color: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
    }

    /* IN-APP 4-LANE RHYTHM GAME */
    .game-view {
      position: fixed;
      inset: 0;
      z-index: 210;
      background: #080512;
      display: none;
      flex-direction: column;
      overflow: hidden;
      padding-top: var(--safe-top);
      padding-bottom: var(--safe-bottom);
    }
    .game-view.open {
      display: flex;
    }
    .game-header {
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(18, 12, 34, 0.8);
      border-bottom: 1px solid var(--border);
    }
    .game-score-box {
      font-size: 16px;
      font-weight: 900;
      color: var(--accent-cyan);
    }
    .game-combo-box {
      font-size: 14px;
      font-weight: 800;
      color: var(--accent);
    }
    .game-pause-btn {
      width: 38px;
      height: 38px;
      border-radius: var(--radius-full);
      background: rgba(255, 255, 255, 0.12);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 16px;
      cursor: pointer;
    }

    /* 4-Lane Play Area */
    .game-lanes-container {
      flex: 1;
      position: relative;
      display: flex;
      background: linear-gradient(180deg, #090616 0%, #150d2b 100%);
      overflow: hidden;
    }
    .game-lane {
      flex: 1;
      height: 100%;
      position: relative;
      border-right: 1px solid rgba(255, 255, 255, 0.06);
    }
    .game-lane:last-child {
      border-right: none;
    }
    .game-hit-line {
      position: absolute;
      bottom: 84px;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, #ec4899, #a855f7, #06b6d4, #10b981);
      box-shadow: 0 0 12px rgba(168, 85, 247, 0.8);
      z-index: 10;
    }
    .game-falling-note {
      position: absolute;
      width: calc(100% - 16px);
      left: 8px;
      height: 24px;
      border-radius: 12px;
      background: linear-gradient(135deg, #06b6d4, #a855f7);
      box-shadow: 0 0 15px rgba(6, 182, 212, 0.8);
      z-index: 5;
    }
    .game-feedback {
      position: absolute;
      bottom: 120px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 26px;
      font-weight: 900;
      pointer-events: none;
      z-index: 20;
      opacity: 0;
      transition: opacity 0.2s, transform 0.2s;
    }
    .game-feedback.show {
      opacity: 1;
      transform: translateX(-50%) scale(1.15);
    }

    /* 4 Neon Touch Pads at bottom */
    .game-pads-row {
      height: 84px;
      display: flex;
      background: #0d081f;
      border-top: 1px solid var(--border);
    }
    .game-pad {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border-right: 1px solid rgba(255, 255, 255, 0.08);
      cursor: pointer;
      transition: background 0.08s;
      gap: 4px;
    }
    .game-pad:last-child {
      border-right: none;
    }
    .game-pad:active, .game-pad.pressed {
      background: rgba(168, 85, 247, 0.35);
    }
    .pad-key-neon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      border: 2px solid var(--primary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 900;
      color: #fff;
      box-shadow: 0 0 10px rgba(168, 85, 247, 0.4);
    }

    /* Game Pause Modal */
    .game-pause-modal {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(12px);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      z-index: 30;
    }
    .game-pause-modal.open {
      display: flex;
    }
    .pause-title {
      font-size: 24px;
      font-weight: 900;
      color: #fff;
      margin-bottom: 8px;
    }
    .pause-action-btn {
      width: 220px;
      height: 48px;
      border-radius: var(--radius-md);
      background: var(--surface-2);
      border: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: #fff;
      cursor: pointer;
    }
    .pause-action-btn.primary {
      background: var(--primary);
      border-color: var(--primary);
    }

    /* PLAYLISTS TAB VIEW */
    .pl-create-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 16px;
      margin-bottom: 20px;
    }
    .pl-card-title {
      font-size: 15px;
      font-weight: 800;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pl-input-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .pl-input {
      flex: 1;
      height: 44px;
      background: var(--surface-2);
      border: 1.5px solid rgba(255, 255, 255, 0.15);
      border-radius: var(--radius-md);
      padding: 0 14px;
      font-size: 13px;
      color: #fff;
      transition: border-color 0.2s;
    }
    .pl-input:focus {
      border-color: #f59e0b;
    }
    .pl-create-btn {
      height: 44px;
      padding: 0 20px;
      border-radius: var(--radius-md);
      background: linear-gradient(135deg, #ec4899, #a855f7);
      color: #fff;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      opacity: 0.35;
      pointer-events: none;
      transition: opacity 0.2s, transform 0.1s;
    }
    .pl-create-btn.active {
      opacity: 1;
      pointer-events: auto;
    }
    .pl-item-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
    }
    .pl-item-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .pl-item-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(168, 85, 247, 0.15);
      color: var(--primary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    }

    /* MODAL SHEETS */
    .sheet-overlay {
      position: fixed;
      inset: 0;
      z-index: 150;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: none;
      align-items: flex-end;
      justify-content: center;
    }
    .sheet-overlay.open {
      display: flex;
    }
    .sheet-body {
      width: 100%;
      max-width: 520px;
      background: #140e24;
      border-top: 1px solid var(--border-light);
      border-radius: 24px 24px 0 0;
      padding: 16px 20px calc(var(--safe-bottom) + 24px);
      max-height: 80vh;
      overflow-y: auto;
      animation: sheetUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes sheetUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    .sheet-handle {
      width: 40px;
      height: 4px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.2);
      margin: 0 auto 16px;
    }
    .sheet-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .sheet-title {
      font-size: 16px;
      font-weight: 800;
    }
    .sheet-close-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      cursor: pointer;
    }
    .sheet-menu-item {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
      font-size: 14px;
      font-weight: 600;
      color: var(--text);
      cursor: pointer;
    }
    .sheet-menu-item:last-child {
      border-bottom: none;
    }
    .sheet-menu-icon {
      font-size: 18px;
      width: 28px;
      color: var(--primary);
    }

    /* SETTINGS MODAL & TABS */
    .settings-nav-tabs {
      display: flex;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 4px;
      gap: 4px;
      margin-bottom: 16px;
    }
    .settings-tab-btn {
      flex: 1;
      padding: 8px 4px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      color: var(--text-dim);
      cursor: pointer;
      text-align: center;
      transition: all 0.15s;
    }
    .settings-tab-btn.active {
      background: var(--primary);
      color: #fff;
      box-shadow: 0 2px 8px rgba(168, 85, 247, 0.3);
    }
    .settings-pane {
      display: none;
      flex-direction: column;
      gap: 12px;
    }
    .settings-pane.active {
      display: flex;
    }
    .settings-row-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
    }

    /* DELETE CONFIRMATION DIALOG (Red button strictly on RIGHT) */
    .confirm-dialog {
      position: fixed;
      inset: 0;
      z-index: 300;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .confirm-dialog.open {
      display: flex;
    }
    .confirm-box {
      width: 100%;
      max-width: 340px;
      background: #191228;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 20px;
      text-align: center;
    }
    .confirm-title {
      font-size: 16px;
      font-weight: 800;
      margin-bottom: 8px;
    }
    .confirm-desc {
      font-size: 13px;
      color: var(--text-dim);
      margin-bottom: 20px;
    }
    .confirm-actions {
      display: flex;
      gap: 10px;
      flex-direction: row;
    }
    .confirm-btn-danger {
      flex: 1;
      height: 42px;
      border-radius: var(--radius-md);
      background: #ef4444;
      color: #fff;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
    }
    .confirm-btn-cancel {
      flex: 1;
      height: 42px;
      border-radius: var(--radius-md);
      background: var(--surface-3);
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }

    /* TOAST CONTAINER & DIRECTIONAL SWIPE */
    .toast-container {
      position: fixed;
      top: calc(var(--safe-top) + 64px);
      left: 16px;
      right: 16px;
      z-index: 500;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }
    .toast-card {
      background: rgba(26, 19, 44, 0.95);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 12px 16px;
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
      touch-action: pan-y;
      transition: transform 0.2s ease-out, opacity 0.2s ease-out;
    }
  </style>
</head>
<body>
  <!-- Header -->
  <header class="top-header">
    <div class="header-row">
      <div class="header-brand">
        <div class="brand-logo">G</div>
        <div class="brand-title">Grove Music</div>
      </div>
      <div class="header-actions">
        <button id="refreshBtn" class="icon-btn" title="بروزرسانی">🔄</button>
        <button id="settingsBtn" class="icon-btn" title="تنظیمات">⚙️</button>
      </div>
    </div>
    <div class="search-box">
      <input type="text" id="searchInput" class="search-input" placeholder="جستجوی آهنگ، خواننده یا ژانر...">
      <span class="search-icon">🔍</span>
      <span id="searchClear" class="search-clear">✕</span>
    </div>
  </header>

  <!-- Chips Category Filters -->
  <div id="chipsBar" class="chips-row">
    <div class="chip active" data-genre="all">همه</div>
    <div class="chip" data-genre="rap">رپ و هیپ‌هاپ</div>
    <div class="chip" data-genre="trend">ترند 🔥</div>
    <div class="chip" data-genre="pop">پاپ</div>
    <div class="chip" data-genre="remix">ریمیکس</div>
    <div class="chip" data-genre="bass">بیس‌دار</div>
  </div>

  <!-- TAB 1: LIBRARY (MAIN SONGS) -->
  <main id="tabLibrary" class="tab-view active">
    <div id="songList" class="space-y-1"></div>
    <div id="loadingIndicator" style="text-align: center; padding: 20px; color: var(--text-dim); font-size: 13px;">در حال بارگذاری...</div>
  </main>

  <!-- TAB 2: FAVORITES -->
  <section id="tabFavorites" class="tab-view">
    <div style="font-size: 16px; font-weight: 800; margin: 8px 0 16px;">آهنگ‌های مورد علاقه ❤️</div>
    <div id="favSongList"></div>
  </section>

  <!-- TAB 3: PLAYLISTS -->
  <section id="tabPlaylists" class="tab-view">
    <div class="pl-create-card">
      <div class="pl-card-title">
        <span>پلی‌لیست‌ها</span>
      </div>
      <div class="pl-input-row">
        <input type="text" id="plNewInput" class="pl-input" placeholder="نام پلی‌لیست جدید...">
        <button id="plCreateBtn" class="pl-create-btn">ساخت</button>
      </div>
    </div>
    <div id="playlistsContainer"></div>
  </section>

  <!-- TAB 4: QUEUE -->
  <section id="tabQueue" class="tab-view">
    <div style="display: flex; justify-content: space-between; align-items: center; margin: 8px 0 16px;">
      <span style="font-size: 16px; font-weight: 800;">صف پخش جاری 📋</span>
      <button id="clearQueueBtn" style="font-size: 12px; color: var(--accent); font-weight: 700; cursor: pointer;">پاکسازی صف</button>
    </div>
    <div id="queueList"></div>
  </section>

  <!-- Multi-Select Floating Bar -->
  <div id="multiselectBar" class="multiselect-bar">
    <div id="msCount" class="ms-info">۰ آهنگ انتخاب شده</div>
    <div class="ms-actions">
      <button id="msSelectAll" class="ms-btn">انتخاب همه</button>
      <button id="msAddToQueue" class="ms-btn primary">+ به صف</button>
      <button id="msCancel" class="ms-btn">لغو</button>
    </div>
  </div>

  <!-- Mini Player Bar -->
  <div id="miniPlayer" class="mini-player">
    <div class="mini-progress"><div id="miniProgressFill" class="mini-progress-fill"></div></div>
    <img id="miniCover" class="mini-cover" src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&q=80" alt="Cover">
    <div class="mini-info">
      <div id="miniTitle" class="mini-title">آهنگی انتخاب نشده</div>
      <div id="miniArtist" class="mini-artist">Grove Music</div>
    </div>
    <div class="mini-controls">
      <button id="miniLyricsBtn" class="mini-btn" title="متن ترانه">📜</button>
      <button id="miniPlayBtn" class="mini-btn" title="پخش/توقف">▶</button>
    </div>
  </div>

  <!-- Bottom Navigation -->
  <nav class="bottom-nav">
    <div class="nav-item active" data-tab="tabLibrary">
      <span class="nav-icon">🎵</span>
      <span>کتابخانه</span>
    </div>
    <div class="nav-item" data-tab="tabFavorites">
      <span class="nav-icon">❤️</span>
      <span>علاقه‌ها</span>
    </div>
    <div class="nav-item" data-tab="tabPlaylists">
      <span class="nav-icon">📑</span>
      <span>پلی‌لیست</span>
    </div>
    <div class="nav-item" data-tab="tabQueue">
      <span class="nav-icon">📋</span>
      <span>صف پخش</span>
    </div>
  </nav>

  <!-- FULL SCREEN PLAYER OVERLAY -->
  <div id="fullPlayer" class="full-player">
    <div class="player-top-bar">
      <button id="playerCloseBtn" class="player-close-btn" title="بستن">✕</button>
      <div class="player-header-title">در حال پخش</div>
      <button id="playerMenuBtn" class="player-close-btn" title="گزینه‌ها">⋮</button>
    </div>

    <!-- Center Visualizer Area -->
    <div class="visualizer-area">
      <div id="bassOrbWrapper" class="bass-orb-wrapper" style="display: none;">
        <div class="orb-glow-ring"></div>
        <div id="bassOrb" class="bass-orb"></div>
      </div>
      <div id="vinylWrapper" class="vinyl-wrapper" style="display: none;">
        <div id="vinylDisc" class="vinyl-disc">
          <img id="vinylCenterArt" class="vinyl-center-art" src="" alt="Vinyl">
          <div class="vinyl-center-hole"></div>
        </div>
      </div>
      <div id="coverArtWrapper" class="cover-art-view">
        <img id="playerCoverImg" src="" alt="Cover Art">
      </div>
    </div>

    <!-- Track Meta -->
    <div class="player-meta">
      <div id="playerTitle" class="player-title">---</div>
      <div id="playerArtist" class="player-artist">---</div>
    </div>

    <!-- Action Shortcuts -->
    <div class="player-quick-actions">
      <button id="openLyricsBtn" class="p-action-btn">
        <span>📜</span>
        <span>متن ترانه</span>
      </button>
      <button id="openGameBtn" class="p-action-btn">
        <span>🎮</span>
        <span>بازی ریتمیک</span>
      </button>
      <button id="playerFavToggle" class="p-action-btn">
        <span>❤️</span>
        <span>علاقه‌مندی</span>
      </button>
      <button id="playerSendTgBtn" class="p-action-btn">
        <span>📤</span>
        <span>تلگرام</span>
      </button>
    </div>

    <!-- Scrubber -->
    <div class="player-seeker">
      <input type="range" id="seekSlider" class="seek-slider" min="0" max="100" value="0">
      <div class="seek-time-row">
        <span id="currentTimeLabel">0:00</span>
        <span id="durationLabel">-0:00</span>
      </div>
    </div>

    <!-- Controls Row (No white borders!) -->
    <div class="player-controls">
      <button id="ctrlShuffle" class="ctrl-sub-btn" title="پخش تصادفی">🔀</button>
      <button id="ctrlPrev" class="ctrl-step-btn" title="قبلی">⏮</button>
      <button id="ctrlPlay" class="ctrl-play-btn" title="پخش/توقف">▶</button>
      <button id="ctrlNext" class="ctrl-step-btn" title="بعدی">⏭</button>
      <button id="ctrlRepeat" class="ctrl-sub-btn" title="تکرار">🔁</button>
    </div>
  </div>

  <!-- SPOTIFY-STYLE SYNCHRONIZED LYRICS VIEW (Matches Screenshot 6) -->
  <div id="lyricsView" class="lyrics-view">
    <div class="lyrics-top-bar">
      <div class="lyrics-track-info">
        <img id="lyricsThumb" class="lyrics-thumb" src="" alt="Album Art">
        <div class="lyrics-track-meta">
          <div id="lyricsTrackTitle" class="lyrics-track-title">Title</div>
          <div id="lyricsTrackArtist" class="lyrics-track-artist">Artist</div>
        </div>
      </div>
      <div class="lyrics-header-buttons">
        <button id="lyricsCloseBtn" class="lyrics-round-btn" title="بستن">✕</button>
      </div>
    </div>

    <!-- Fluid lyrics scroll (auto RTL/LTR, jump on tap, prevent horizontal swipe) -->
    <div id="lyricsContent" class="lyrics-content">
      <div class="lyrics-empty-state">در حال جستجوی متن ترانه...</div>
    </div>

    <!-- Bottom Playback Bar in Lyrics View -->
    <div class="lyrics-bottom-bar">
      <input type="range" id="lyrSeekSlider" class="lyrics-seek-slider" min="0" max="100" value="0">
      <div class="lyrics-time-row">
        <span id="lyrCurTime">0:00</span>
        <span id="lyrRemTime">-0:00</span>
      </div>
      <div class="lyrics-controls-row">
        <span id="lyrPrevBtn" class="lyrics-ctrl-btn">⏮</span>
        <span id="lyrPlayBtn" class="lyrics-ctrl-play">▶</span>
        <span id="lyrNextBtn" class="lyrics-ctrl-btn">⏭</span>
      </div>
    </div>
  </div>

  <!-- IN-APP 4-LANE RHYTHM GAME (Touch pads only, No arrow buttons) -->
  <div id="rhythmGameView" class="game-view">
    <div class="game-header">
      <div id="gameScoreLabel" class="game-score-box">SCORE: 0</div>
      <div id="gameComboLabel" class="game-combo-box">COMBO x0</div>
      <button id="gamePauseBtn" class="game-pause-btn" title="توقف">⏸</button>
    </div>

    <div class="game-lanes-container" id="gameLanesContainer">
      <div class="game-lane" data-lane="0"></div>
      <div class="game-lane" data-lane="1"></div>
      <div class="game-lane" data-lane="2"></div>
      <div class="game-lane" data-lane="3"></div>
      <div class="game-hit-line"></div>
      <div id="gameFeedbackText" class="game-feedback">PERFECT!</div>
    </div>

    <!-- 4 Neon Touch Pads (No Arrow Buttons!) -->
    <div class="game-pads-row">
      <div class="game-pad" data-lane="0">
        <div class="pad-key-neon">1</div>
      </div>
      <div class="game-pad" data-lane="1">
        <div class="pad-key-neon">2</div>
      </div>
      <div class="game-pad" data-lane="2">
        <div class="pad-key-neon">3</div>
      </div>
      <div class="game-pad" data-lane="3">
        <div class="pad-key-neon">4</div>
      </div>
    </div>

    <!-- Working Pause Modal -->
    <div id="gamePauseModal" class="game-pause-modal">
      <div class="pause-title">بازی متوقف شد</div>
      <button id="gameResumeBtn" class="pause-action-btn primary">▶ ادامه بازی</button>
      <button id="gameRestartBtn" class="pause-action-btn">🔄 شروع مجدد</button>
      <button id="gameExitBtn" class="pause-action-btn">✕ خروج از بازی</button>
    </div>
  </div>

  <!-- SONG DETAILS & ACTIONS BOTTOM SHEET -->
  <div id="dwSheet" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle"></div>
      <div class="sheet-header-row">
        <div id="sheetTrackTitle" class="sheet-title">گزینه‌های آهنگ</div>
        <button id="sheetCloseBtn" class="sheet-close-btn">✕</button>
      </div>
      <div id="actionPlayNow" class="sheet-menu-item">
        <span class="sheet-menu-icon">▶</span>
        <span>پخش اکنون</span>
      </div>
      <div id="actionPlayNext" class="sheet-menu-item">
        <span class="sheet-menu-icon">⏭</span>
        <span>پخش به عنوان بعدی</span>
      </div>
      <div id="actionAddToQueue" class="sheet-menu-item">
        <span class="sheet-menu-icon">➕</span>
        <span>افزودن به صف پخش</span>
      </div>
      <div id="actionToggleFav" class="sheet-menu-item">
        <span class="sheet-menu-icon">❤️</span>
        <span id="sheetFavLabel">افزودن به علاقه‌مندی‌ها</span>
      </div>
      <div id="actionAddToPlaylist" class="sheet-menu-item">
        <span class="sheet-menu-icon">📑</span>
        <span>افزودن به پلی‌لیست...</span>
      </div>
      <div id="actionViewInChannel" class="sheet-menu-item">
        <span class="sheet-menu-icon">🔗</span>
        <span>مشاهده در کانال تلگرام</span>
      </div>
      <div id="actionSendToChat" class="sheet-menu-item">
        <span class="sheet-menu-icon">📤</span>
        <span>ارسال در پی‌وی تلگرام</span>
      </div>
    </div>
  </div>

  <!-- SETTINGS MODAL -->
  <div id="settingsModal" class="sheet-overlay">
    <div class="sheet-body">
      <div class="sheet-handle"></div>
      <div class="sheet-header-row">
        <div class="sheet-title">تنظیمات</div>
        <button id="settingsCloseBtn" class="sheet-close-btn">✕</button>
      </div>

      <!-- 4 Tab Switchers -->
      <div class="settings-nav-tabs">
        <div class="settings-tab-btn active" data-pane="paneThemes">ظاهر 🎨</div>
        <div class="settings-tab-btn" data-pane="panePlayer">پلیر 🎛</div>
        <div class="settings-tab-btn" data-pane="paneOptions">گزینه‌ها ⚙️</div>
        <div class="settings-tab-btn" data-pane="paneLanguage">زبان 🌐</div>
      </div>

      <!-- Pane 1: Themes -->
      <div id="paneThemes" class="settings-pane active">
        <div class="settings-row-card" data-theme="violet">
          <span>🟣 بنفش نئونی (پیش‌فرض)</span>
          <span class="theme-check">✓</span>
        </div>
        <div class="settings-row-card" data-theme="midnight">
          <span>🔵 تاریکی شب (Midnight)</span>
        </div>
        <div class="settings-row-card" data-theme="neon">
          <span>🟢 نئون سایبرپانک (Neon Cyber)</span>
        </div>
        <div class="settings-row-card" data-theme="rose">
          <span>🌸 رز گلد (Rose Gold)</span>
        </div>
        <div class="settings-row-card" data-theme="sunset">
          <span>🟠 غروب خورشید (Sunset)</span>
        </div>
      </div>

      <!-- Pane 2: Player Visual Style -->
      <div id="panePlayer" class="settings-pane">
        <div class="settings-row-card" data-player-mode="orb">
          <span>🔮 گوی ارگانیک (نبض بیس Bass)</span>
          <span class="player-style-check">✓</span>
        </div>
        <div class="settings-row-card" data-player-mode="vinyl">
          <span>💿 دیسک گرامافون (چرخشی)</span>
        </div>
        <div class="settings-row-card" data-player-mode="cover">
          <span>🖼 کاور آرت استاندارد</span>
        </div>
      </div>

      <!-- Pane 3: Options -->
      <div id="paneOptions" class="settings-pane">
        <div class="settings-row-card" id="optHaptics">
          <span>لرزش لمسی (Haptic Feedback)</span>
          <span id="hapticsStatus">فعال ✓</span>
        </div>
        <div class="settings-row-card" id="optHighQuality">
          <span>کیفیت پخش بالا (HQ Audio)</span>
          <span id="hqStatus">فعال ✓</span>
        </div>
        <div class="settings-row-card" id="optAutoPlay">
          <span>پخش خودکار آهنگ بعدی</span>
          <span id="autoPlayStatus">فعال ✓</span>
        </div>
      </div>

      <!-- Pane 4: Language -->
      <div id="paneLanguage" class="settings-pane">
        <div class="settings-row-card" data-lang="fa">
          <span>🇮🇷 فارسی (Persian)</span>
          <span class="lang-check">✓</span>
        </div>
        <div class="settings-row-card" data-lang="en">
          <span>🇬🇧 English</span>
        </div>
        <div class="settings-row-card" data-lang="ru">
          <span>🇷🇺 Русский (Russian)</span>
        </div>
        <div class="settings-row-card" data-lang="ar">
          <span>🇸🇦 العربية (Arabic)</span>
        </div>
      </div>
    </div>
  </div>

  <!-- DELETE CONFIRMATION DIALOG (Red on RIGHT) -->
  <div id="confirmDialog" class="confirm-dialog">
    <div class="confirm-box">
      <div id="confirmTitle" class="confirm-title">آیا مطمئن هستید؟</div>
      <div id="confirmDesc" class="confirm-desc">این مورد برای همیشه حذف خواهد شد.</div>
      <div class="confirm-actions">
        <button id="confirmBtnYes" class="confirm-btn-danger">حذف</button>
        <button id="confirmBtnCancel" class="confirm-btn-cancel">انصراف</button>
      </div>
    </div>
  </div>

  <!-- Toast Notification Container -->
  <div id="toastContainer" class="toast-container"></div>

  <!-- Hidden Audio Engine -->
  <audio id="audioEngine" preload="metadata"></audio>

  <!-- CLIENT SCRIPT -->
  <script>
    (function() {
      const TG = window.Telegram?.WebApp;
      try {
        TG?.ready?.();
        TG?.expand?.();
        TG?.enableClosingConfirmation?.();
      } catch (e) {
        console.warn('TG init fallback', e);
      }

      function getStorage(key, fallback) {
        try {
          const val = localStorage.getItem(key);
          return val ? JSON.parse(val) : fallback;
        } catch (e) {
          return fallback;
        }
      }
      function setStorage(key, val) {
        try {
          localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {}
      }

      const state = {
        songs: [],
        page: 0,
        limit: 20,
        hasMore: true,
        loading: false,
        genre: 'all',
        query: '',
        currentSong: null,
        isPlaying: false,
        favorites: getStorage('gm_favorites', []),
        playlists: getStorage('gm_playlists', []),
        queue: getStorage('gm_queue', []),
        queueIndex: -1,
        shuffle: false,
        repeat: false,
        theme: getStorage('gm_theme', 'violet'),
        playerMode: getStorage('gm_player_mode', 'orb'),
        lang: getStorage('gm_lang', 'fa'),
        haptics: getStorage('gm_haptics', true),
        activeTab: 'tabLibrary',
        lyrics: [],
        lyricsActiveIndex: -1,
        lyricsLoadedForSongId: null,
        selectedSongs: new Set(),
        selectMode: false,
        sheetTargetSong: null,
        dialogCallback: null
      };

      const tgUser = TG?.initDataUnsafe?.user;
      const currentUserId = tgUser?.id || 'guest';

      document.body.setAttribute('data-theme', state.theme);

      const audio = document.getElementById('audioEngine');
      let audioCtx = null;
      let analyser = null;
      let dataArray = null;

      function initAudioContext() {
        if (!audioCtx) {
          try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            const source = audioCtx.createMediaElementSource(audio);
            source.connect(analyser);
            analyser.connect(audioCtx.destination);
            dataArray = new Uint8Array(analyser.frequencyBinCount);
          } catch (e) {
            console.log('WebAudio blocked', e);
          }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
      }

      function showToast(text, icon) {
        icon = icon || 'ℹ️';
        const c = document.getElementById('toastContainer');
        const card = document.createElement('div');
        card.className = 'toast-card';
        card.innerHTML = '<span>' + icon + '</span><span>' + text + '</span>';

        let startX = 0;
        let deltaX = 0;
        let isTouching = false;

        card.addEventListener('touchstart', (e) => {
          startX = e.touches[0].clientX;
          isTouching = true;
        }, { passive: true });

        card.addEventListener('touchmove', (e) => {
          if (!isTouching) return;
          deltaX = e.touches[0].clientX - startX;
          card.style.transform = 'translateX(' + deltaX + 'px)';
          card.style.opacity = Math.max(0.2, 1 - Math.abs(deltaX) / 160);
        }, { passive: true });

        card.addEventListener('touchend', () => {
          isTouching = false;
          if (deltaX < -50) {
            card.style.transform = 'translateX(-150%)';
            card.style.opacity = '0';
            setTimeout(() => card.remove(), 200);
          } else if (deltaX > 50) {
            card.style.transform = 'translateX(150%)';
            card.style.opacity = '0';
            setTimeout(() => card.remove(), 200);
          } else {
            card.style.transform = 'translateX(0)';
            card.style.opacity = '1';
          }
        });

        c.appendChild(card);
        setTimeout(() => {
          if (card.parentNode) {
            card.style.opacity = '0';
            setTimeout(() => card.remove(), 250);
          }
        }, 3200);
      }

      async function fetchSongs(reset) {
        if (state.loading) return;
        if (reset) {
          state.page = 0;
          state.songs = [];
          state.hasMore = true;
          document.getElementById('songList').innerHTML = '';
        }
        if (!state.hasMore) return;

        state.loading = true;
        document.getElementById('loadingIndicator').style.display = 'block';

        try {
          let url = '/api/app/songs?page=' + state.page + '&limit=' + state.limit;
          if (state.query.trim()) url += '&q=' + encodeURIComponent(state.query.trim());
          if (state.genre !== 'all') url += '&genre=' + encodeURIComponent(state.genre);

          const res = await fetch(url);
          const data = await res.json();
          const items = data.songs || [];
          if (items.length < state.limit) state.hasMore = false;

          state.songs = state.songs.concat(items);
          state.page++;
          renderSongList(items, reset);
        } catch (e) {
          console.error('Songs fetch error', e);
          showToast('خطا در دریافت لیست آهنگ‌ها', '⚠️');
        } finally {
          state.loading = false;
          document.getElementById('loadingIndicator').style.display = state.hasMore ? 'block' : 'none';
        }
      }

      function createSongElement(song) {
        const div = document.createElement('div');
        div.className = 'song-item' + (state.currentSong && state.currentSong.id === song.id ? ' playing' : '');
        div.dataset.id = song.id;

        const coverUrl = song.cover_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120&q=80';

        div.innerHTML =
          '<div class="song-checkbox" data-check="true">✓</div>' +
          '<div class="song-cover">' +
            '<img src="' + coverUrl + '" alt="Cover" loading="lazy">' +
            '<div class="song-cover-wave">' +
              '<div class="wave-bar"></div>' +
              '<div class="wave-bar"></div>' +
              '<div class="wave-bar"></div>' +
            '</div>' +
          '</div>' +
          '<div class="song-meta">' +
            '<div class="song-title">' + (song.title || '') + '</div>' +
            '<div class="song-artist">' + (song.artist || 'Unknown') + '</div>' +
          '</div>' +
          '<div class="song-extra">' +
            '<div class="song-dots-btn" title="گزینه‌ها">⋮</div>' +
          '</div>';

        let pressTimer = null;
        let isLongPress = false;

        const startPress = () => {
          isLongPress = false;
          pressTimer = setTimeout(() => {
            isLongPress = true;
            enterSelectMode(song);
          }, 500);
        };
        const cancelPress = () => clearTimeout(pressTimer);

        div.addEventListener('touchstart', startPress, { passive: true });
        div.addEventListener('touchend', cancelPress);
        div.addEventListener('touchmove', cancelPress);
        div.addEventListener('mousedown', startPress);
        div.addEventListener('mouseup', cancelPress);
        div.addEventListener('mouseleave', cancelPress);

        div.addEventListener('click', (e) => {
          if (isLongPress) return;
          if (e.target.closest('.song-dots-btn')) {
            e.stopPropagation();
            openSongActionsSheet(song);
            return;
          }
          if (state.selectMode) {
            toggleSongSelection(song, div);
            return;
          }
          playSong(song);
        });

        return div;
      }

      function renderSongList(songs, clear) {
        const c = document.getElementById('songList');
        if (clear) c.innerHTML = '';
        const fragment = document.createDocumentFragment();
        songs.forEach(s => fragment.appendChild(createSongElement(s)));
        c.appendChild(fragment);
      }

      function enterSelectMode(initialSong) {
        state.selectMode = true;
        document.body.classList.add('select-mode');
        state.selectedSongs.clear();
        if (initialSong) state.selectedSongs.add(initialSong.id);
        updateSelectModeUI();
        showToast('حالت انتخاب چندگانه فعال شد', '✅');
      }

      function exitSelectMode() {
        state.selectMode = false;
        document.body.classList.remove('select-mode');
        state.selectedSongs.clear();
        document.querySelectorAll('.song-checkbox').forEach(el => el.classList.remove('checked'));
      }

      function toggleSongSelection(song, rowElement) {
        if (state.selectedSongs.has(song.id)) {
          state.selectedSongs.delete(song.id);
          const chk = rowElement.querySelector('.song-checkbox');
          if (chk) chk.classList.remove('checked');
        } else {
          state.selectedSongs.add(song.id);
          const chk = rowElement.querySelector('.song-checkbox');
          if (chk) chk.classList.add('checked');
        }
        if (state.selectedSongs.size === 0) {
          exitSelectMode();
        } else {
          updateSelectModeUI();
        }
      }

      function updateSelectModeUI() {
        document.getElementById('msCount').innerText = state.selectedSongs.size + ' آهنگ انتخاب شده';
        document.querySelectorAll('.song-item').forEach(item => {
          const id = item.dataset.id;
          const chk = item.querySelector('.song-checkbox');
          if (state.selectedSongs.has(id)) {
            if (chk) chk.classList.add('checked');
          } else {
            if (chk) chk.classList.remove('checked');
          }
        });
      }

      document.getElementById('msCancel').addEventListener('click', exitSelectMode);
      document.getElementById('msSelectAll').addEventListener('click', () => {
        state.songs.forEach(s => state.selectedSongs.add(s.id));
        updateSelectModeUI();
      });
      document.getElementById('msAddToQueue').addEventListener('click', () => {
        const toAdd = state.songs.filter(s => state.selectedSongs.has(s.id));
        state.queue.push(...toAdd);
        setStorage('gm_queue', state.queue);
        showToast(toAdd.length + ' آهنگ به صف افزوده شد', '➕');
        exitSelectMode();
        renderQueueTab();
      });

      async function playSong(song) {
        if (!song) return;
        initAudioContext();
        state.currentSong = song;
        state.isPlaying = true;

        const existingIdx = state.queue.findIndex(s => s.id === song.id);
        if (existingIdx !== -1) {
          state.queueIndex = existingIdx;
        } else {
          state.queue.unshift(song);
          state.queueIndex = 0;
          setStorage('gm_queue', state.queue);
        }

        const streamUrl = song.stream_url || '/api/app/stream?id=' + song.id;
        audio.src = streamUrl;
        audio.play().catch(e => console.warn('Play interrupted', e));

        updatePlayerUI(song);
        loadLyricsForSong(song);

        document.querySelectorAll('.song-item').forEach(el => {
          el.classList.toggle('playing', el.dataset.id === song.id);
        });
      }

      function updatePlayerUI(song) {
        const coverUrl = song.cover_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80';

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
        if (!state.currentSong) {
          if (state.songs.length > 0) playSong(state.songs[0]);
          return;
        }
        if (audio.paused) {
          audio.play();
          state.isPlaying = true;
          document.getElementById('ctrlPlay').innerText = '❚❚';
          document.getElementById('miniPlayBtn').innerText = '❚❚';
          document.getElementById('lyrPlayBtn').innerText = '❚❚';
          document.getElementById('vinylDisc').classList.add('spinning');
        } else {
          audio.pause();
          state.isPlaying = false;
          document.getElementById('ctrlPlay').innerText = '▶';
          document.getElementById('miniPlayBtn').innerText = '▶';
          document.getElementById('lyrPlayBtn').innerText = '▶';
          document.getElementById('vinylDisc').classList.remove('spinning');
        }
      }

      function playNextSong() {
        if (state.queue.length === 0) return;
        if (state.shuffle) {
          state.queueIndex = Math.floor(Math.random() * state.queue.length);
        } else {
          state.queueIndex = (state.queueIndex + 1) % state.queue.length;
        }
        playSong(state.queue[state.queueIndex]);
      }

      function playPrevSong() {
        if (state.queue.length === 0) return;
        if (audio.currentTime > 3) {
          audio.currentTime = 0;
          return;
        }
        state.queueIndex = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
        playSong(state.queue[state.queueIndex]);
      }

      audio.addEventListener('play', () => {
        state.isPlaying = true;
        document.getElementById('ctrlPlay').innerText = '❚❚';
        document.getElementById('miniPlayBtn').innerText = '❚❚';
        document.getElementById('lyrPlayBtn').innerText = '❚❚';
        document.getElementById('vinylDisc').classList.add('spinning');
      });
      audio.addEventListener('pause', () => {
        state.isPlaying = false;
        document.getElementById('ctrlPlay').innerText = '▶';
        document.getElementById('miniPlayBtn').innerText = '▶';
        document.getElementById('lyrPlayBtn').innerText = '▶';
        document.getElementById('vinylDisc').classList.remove('spinning');
      });
      audio.addEventListener('ended', () => {
        if (state.repeat === 'one') {
          audio.currentTime = 0;
          audio.play();
        } else {
          playNextSong();
        }
      });
      audio.addEventListener('timeupdate', () => {
        const cur = audio.currentTime || 0;
        const dur = audio.duration || 0;
        const percent = dur > 0 ? (cur / dur) * 100 : 0;

        document.getElementById('miniProgressFill').style.width = percent + '%';
        document.getElementById('seekSlider').value = percent;
        document.getElementById('lyrSeekSlider').value = percent;

        document.getElementById('currentTimeLabel').innerText = formatTime(cur);
        document.getElementById('lyrCurTime').innerText = formatTime(cur);

        const rem = Math.max(0, dur - cur);
        document.getElementById('durationLabel').innerText = '-' + formatTime(rem);
        document.getElementById('lyrRemTime').innerText = '-' + formatTime(rem);

        syncLyricsTime(cur);
      });

      function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
      }

      const seekSlider = document.getElementById('seekSlider');
      seekSlider.addEventListener('input', () => {
        if (audio.duration) {
          audio.currentTime = (seekSlider.value / 100) * audio.duration;
        }
      });
      const lyrSeekSlider = document.getElementById('lyrSeekSlider');
      lyrSeekSlider.addEventListener('input', () => {
        if (audio.duration) {
          audio.currentTime = (lyrSeekSlider.value / 100) * audio.duration;
        }
      });

      document.getElementById('ctrlPlay').addEventListener('click', togglePlayPause);
      document.getElementById('miniPlayBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        togglePlayPause();
      });
      document.getElementById('lyrPlayBtn').addEventListener('click', togglePlayPause);
      document.getElementById('ctrlNext').addEventListener('click', playNextSong);
      document.getElementById('lyrNextBtn').addEventListener('click', playNextSong);
      document.getElementById('ctrlPrev').addEventListener('click', playPrevSong);
      document.getElementById('lyrPrevBtn').addEventListener('click', playPrevSong);

      document.getElementById('ctrlShuffle').addEventListener('click', function() {
        state.shuffle = !state.shuffle;
        this.classList.toggle('active', state.shuffle);
        showToast(state.shuffle ? 'پخش تصادفی فعال شد' : 'پخش تصادفی غیرفعال شد');
      });
      document.getElementById('ctrlRepeat').addEventListener('click', function() {
        if (!state.repeat) {
          state.repeat = true;
          this.classList.add('active');
          showToast('تکرار همه فعال شد');
        } else if (state.repeat === true) {
          state.repeat = 'one';
          this.innerText = '🔂';
          showToast('تکرار همین آهنگ فعال شد');
        } else {
          state.repeat = false;
          this.innerText = '🔁';
          this.classList.remove('active');
          showToast('تکرار غیرفعال شد');
        }
      });

      document.getElementById('miniPlayer').addEventListener('click', () => {
        document.getElementById('fullPlayer').classList.add('open');
      });
      document.getElementById('playerCloseBtn').addEventListener('click', () => {
        document.getElementById('fullPlayer').classList.remove('open');
      });

      // SPOTIFY-STYLE SYNCHRONIZED LYRICS ENGINE
      async function loadLyricsForSong(song) {
        if (!song) return;
        if (state.lyricsLoadedForSongId === song.id) return;

        state.lyricsLoadedForSongId = song.id;
        state.lyrics = [];
        state.lyricsActiveIndex = -1;

        const container = document.getElementById('lyricsContent');
        container.innerHTML = '<div class="lyrics-empty-state">در حال بارگذاری متن ترانه...</div>';

        try {
          const res = await fetch('/api/app/lyrics?artist=' + encodeURIComponent(song.artist || '') + '&title=' + encodeURIComponent(song.title || ''));
          const data = await res.json();
          const rawSynced = data.syncedLyrics;
          const rawPlain = data.plainLyrics;

          if (rawSynced) {
            state.lyrics = parseLRC(rawSynced);
            renderLyrics(state.lyrics);
          } else if (rawPlain) {
            renderPlainLyrics(rawPlain);
          } else {
            container.innerHTML = '<div class="lyrics-empty-state">متن برای این آهنگ یافت نشد 🖤</div>';
          }
        } catch (e) {
          container.innerHTML = '<div class="lyrics-empty-state">خطا در بارگذاری متن ترانه</div>';
        }
      }

      function parseLRC(lrcText) {
        const lines = lrcText.split('\n');
        const list = [];
        const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

        lines.forEach(l => {
          let match;
          const text = l.replace(timeRegex, '').trim();
          if (!text) return;
          timeRegex.lastIndex = 0;
          while ((match = timeRegex.exec(l)) !== null) {
            const min = parseInt(match[1], 10);
            const sec = parseInt(match[2], 10);
            const ms = match[3] ? parseInt(match[3].padEnd(3, '0').slice(0, 3), 10) : 0;
            const time = min * 60 + sec + ms / 1000;
            list.push({ time, text });
          }
        });
        list.sort((a, b) => a.time - b.time);
        return list;
      }

      function renderLyrics(lines) {
        const c = document.getElementById('lyricsContent');
        c.innerHTML = '';
        if (lines.length === 0) {
          c.innerHTML = '<div class="lyrics-empty-state">متن همگام یافت نشد</div>';
          return;
        }

        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

        lines.forEach((item, index) => {
          const div = document.createElement('div');
          const isRtl = rtlRegex.test(item.text);
          div.className = 'lyrics-line ' + (isRtl ? 'rtl' : 'ltr');
          div.innerText = item.text;
          div.dataset.index = index;

          div.addEventListener('click', () => {
            audio.currentTime = Math.max(0, item.time - 0.2);
            audio.play();
          });

          c.appendChild(div);
        });
      }

      function renderPlainLyrics(plain) {
        const c = document.getElementById('lyricsContent');
        c.innerHTML = '';
        const lines = plain.split('\n');
        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

        lines.forEach(lineText => {
          if (!lineText.trim()) return;
          const div = document.createElement('div');
          const isRtl = rtlRegex.test(lineText);
          div.className = 'lyrics-line ' + (isRtl ? 'rtl' : 'ltr') + ' active';
          div.innerText = lineText;
          c.appendChild(div);
        });
      }

      function syncLyricsTime(currentTime) {
        if (!state.lyrics || state.lyrics.length === 0) return;

        let activeIdx = -1;
        for (let i = 0; i < state.lyrics.length; i++) {
          if (currentTime >= state.lyrics[i].time) {
            activeIdx = i;
          } else {
            break;
          }
        }

        if (activeIdx !== state.lyricsActiveIndex) {
          state.lyricsActiveIndex = activeIdx;
          const container = document.getElementById('lyricsContent');
          const allLines = container.querySelectorAll('.lyrics-line');

          allLines.forEach((el, idx) => {
            if (idx === activeIdx) {
              el.classList.add('active');
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
              el.classList.remove('active');
            }
          });
        }
      }

      document.getElementById('openLyricsBtn').addEventListener('click', () => {
        document.getElementById('lyricsView').classList.add('open');
      });
      document.getElementById('miniLyricsBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('lyricsView').classList.add('open');
      });
      document.getElementById('lyricsCloseBtn').addEventListener('click', () => {
        document.getElementById('lyricsView').classList.remove('open');
      });

      // IN-APP 4-LANE RHYTHM GAME ENGINE
      const game = {
        active: false,
        paused: false,
        score: 0,
        combo: 0,
        notes: [],
        animFrame: null,
        lastSpawn: 0,
        speed: 340
      };

      let lastGameTime = 0;
      function startRhythmGame() {
        if (!state.currentSong) {
          showToast('ابتدا یک آهنگ برای بازی انتخاب کنید', '⚠️');
          return;
        }
        document.getElementById('rhythmGameView').classList.add('open');
        game.active = true;
        game.paused = false;
        game.score = 0;
        game.combo = 0;
        game.notes = [];
        updateGameHeader();

        document.querySelectorAll('.game-falling-note').forEach(n => n.remove());

        if (audio.paused) audio.play();

        lastGameTime = performance.now();
        gameLoop(lastGameTime);
      }

      function pauseRhythmGame() {
        game.paused = true;
        audio.pause();
        document.getElementById('gamePauseModal').classList.add('open');
      }

      function resumeRhythmGame() {
        game.paused = false;
        document.getElementById('gamePauseModal').classList.remove('open');
        audio.play();
        lastGameTime = performance.now();
        gameLoop(lastGameTime);
      }

      function exitRhythmGame() {
        game.active = false;
        game.paused = false;
        cancelAnimationFrame(game.animFrame);
        document.getElementById('rhythmGameView').classList.remove('open');
        document.getElementById('gamePauseModal').classList.remove('open');
        document.querySelectorAll('.game-falling-note').forEach(n => n.remove());
      }

      function gameLoop(now) {
        if (!game.active || game.paused) return;

        const dt = (now - lastGameTime) / 1000;
        lastGameTime = now;

        if (now - game.lastSpawn > 480) {
          spawnGameNote();
          game.lastSpawn = now;
        }

        const lanesContainer = document.getElementById('gameLanesContainer');
        const containerHeight = lanesContainer.clientHeight;
        const hitLineY = containerHeight - 84;

        for (let i = game.notes.length - 1; i >= 0; i--) {
          const n = game.notes[i];
          n.y += game.speed * dt;
          n.el.style.top = n.y + 'px';

          if (n.y > hitLineY + 60) {
            triggerHitFeedback('MISS', '#ef4444');
            game.combo = 0;
            updateGameHeader();
            n.el.remove();
            game.notes.splice(i, 1);
          }
        }

        game.animFrame = requestAnimationFrame(gameLoop);
      }

      function spawnGameNote() {
        const lane = Math.floor(Math.random() * 4);
        const laneEl = document.querySelector('.game-lane[data-lane="' + lane + '"]');
        if (!laneEl) return;

        const noteEl = document.createElement('div');
        noteEl.className = 'game-falling-note';
        noteEl.style.top = '0px';
        laneEl.appendChild(noteEl);

        game.notes.push({
          lane: lane,
          y: 0,
          el: noteEl
        });
      }

      function handleLaneTap(laneIndex) {
        if (!game.active || game.paused) return;

        if (state.haptics && TG?.HapticFeedback) {
          try { TG.HapticFeedback.impactOccurred('light'); } catch (e) {}
        }

        const lanesContainer = document.getElementById('gameLanesContainer');
        const containerHeight = lanesContainer.clientHeight;
        const hitLineY = containerHeight - 84;

        let hitIdx = -1;
        let minDist = 9999;

        for (let i = 0; i < game.notes.length; i++) {
          const n = game.notes[i];
          if (n.lane === laneIndex) {
            const dist = Math.abs(n.y - hitLineY);
            if (dist < minDist) {
              minDist = dist;
              hitIdx = i;
            }
          }
        }

        if (hitIdx !== -1 && minDist < 65) {
          const note = game.notes[hitIdx];
          if (minDist < 25) {
            game.score += 100;
            game.combo++;
            triggerHitFeedback('PERFECT! +100', '#10b981');
          } else {
            game.score += 50;
            game.combo++;
            triggerHitFeedback('GOOD +50', '#06b6d4');
          }
          note.el.remove();
          game.notes.splice(hitIdx, 1);
          updateGameHeader();
        }
      }

      function triggerHitFeedback(text, color) {
        const fb = document.getElementById('gameFeedbackText');
        fb.innerText = text;
        fb.style.color = color;
        fb.classList.add('show');
        setTimeout(() => fb.classList.remove('show'), 350);
      }

      function updateGameHeader() {
        document.getElementById('gameScoreLabel').innerText = 'SCORE: ' + game.score;
        document.getElementById('gameComboLabel').innerText = 'COMBO x' + game.combo;
      }

      document.querySelectorAll('.game-pad').forEach(pad => {
        const lane = parseInt(pad.dataset.lane, 10);
        const tap = (e) => {
          e.preventDefault();
          pad.classList.add('pressed');
          setTimeout(() => pad.classList.remove('pressed'), 120);
          handleLaneTap(lane);
        };
        pad.addEventListener('touchstart', tap, { passive: false });
        pad.addEventListener('mousedown', tap);
      });
      document.querySelectorAll('.game-lane').forEach(laneEl => {
        const lane = parseInt(laneEl.dataset.lane, 10);
        laneEl.addEventListener('click', () => handleLaneTap(lane));
      });

      document.getElementById('openGameBtn').addEventListener('click', startRhythmGame);
      document.getElementById('gamePauseBtn').addEventListener('click', pauseRhythmGame);
      document.getElementById('gameResumeBtn').addEventListener('click', resumeRhythmGame);
      document.getElementById('gameRestartBtn').addEventListener('click', () => {
        document.getElementById('gamePauseModal').classList.remove('open');
        startRhythmGame();
      });
      document.getElementById('gameExitBtn').addEventListener('click', exitRhythmGame);

      // ANIMATED ORGANIC BASS ORB
      function startBassOrbAnimation() {
        const orb = document.getElementById('bassOrb');
        let t = 0;

        function animateOrb() {
          t += 0.05;
          let scale = 1.0;

          if (analyser && dataArray && state.isPlaying) {
            analyser.getByteFrequencyData(dataArray);
            const bassAvg = (dataArray[1] + dataArray[2] + dataArray[3]) / 3;
            scale = 1.0 + (bassAvg / 255) * 0.22;
          } else if (state.isPlaying) {
            scale = 1.0 + Math.sin(t * 3) * 0.08;
          } else {
            scale = 1.0 + Math.sin(t) * 0.02;
          }

          if (orb) {
            orb.style.transform = 'scale(' + scale + ')';
          }
          requestAnimationFrame(animateOrb);
        }
        animateOrb();
      }
      startBassOrbAnimation();

      function applyPlayerMode(mode) {
        state.playerMode = mode;
        setStorage('gm_player_mode', mode);

        document.getElementById('bassOrbWrapper').style.display = mode === 'orb' ? 'flex' : 'none';
        document.getElementById('vinylWrapper').style.display = mode === 'vinyl' ? 'flex' : 'none';
        document.getElementById('coverArtWrapper').style.display = mode === 'cover' ? 'block' : 'none';
      }

      // PLAYLISTS TAB
      const plNewInput = document.getElementById('plNewInput');
      const plCreateBtn = document.getElementById('plCreateBtn');

      plNewInput.addEventListener('input', () => {
        const hasText = plNewInput.value.trim().length > 0;
        plCreateBtn.classList.toggle('active', hasText);
      });

      plCreateBtn.addEventListener('click', () => {
        const name = plNewInput.value.trim();
        if (!name) return;
        const newPl = {
          id: 'pl_' + Date.now(),
          name: name,
          songs: []
        };
        state.playlists.push(newPl);
        setStorage('gm_playlists', state.playlists);
        plNewInput.value = '';
        plCreateBtn.classList.remove('active');
        showToast('پلی‌لیست «' + name + '» ایجاد شد', '📑');
        renderPlaylistsTab();
      });

      function renderPlaylistsTab() {
        const c = document.getElementById('playlistsContainer');
        c.innerHTML = '';

        if (state.playlists.length === 0) {
          c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">پلی‌لیستی وجود ندارد</div>';
          return;
        }

        state.playlists.forEach(pl => {
          const card = document.createElement('div');
          card.className = 'pl-item-card';
          card.innerHTML =
            '<div class="pl-item-info">' +
              '<div class="pl-item-icon">📑</div>' +
              '<div>' +
                '<div style="font-weight: 800; font-size: 14px;">' + pl.name + '</div>' +
                '<div style="font-size: 12px; color: var(--text-dim);">' + pl.songs.length + ' آهنگ</div>' +
              '</div>' +
            '</div>' +
            '<div style="display: flex; gap: 8px;">' +
              '<button class="pl-play-btn icon-btn" title="پخش">▶</button>' +
              '<button class="pl-del-btn icon-btn" style="color: #ef4444;" title="حذف">🗑</button>' +
            '</div>';

          card.querySelector('.pl-play-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (pl.songs.length === 0) {
              showToast('این پلی‌لیست خالی است', '⚠️');
              return;
            }
            state.queue = [...pl.songs];
            setStorage('gm_queue', state.queue);
            playSong(pl.songs[0]);
            showToast('پخش پلی‌لیست «' + pl.name + '» شروع شد', '▶');
          });

          card.querySelector('.pl-del-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            showConfirmDialog('حذف پلی‌لیست', 'آیا از حذف پلی‌لیست «' + pl.name + '» مطمئن هستید؟', () => {
              state.playlists = state.playlists.filter(p => p.id !== pl.id);
              setStorage('gm_playlists', state.playlists);
              showToast('پلی‌لیست حذف شد', '🗑');
              renderPlaylistsTab();
            });
          });

          c.appendChild(card);
        });
      }

      // QUEUE TAB
      function renderQueueTab() {
        const c = document.getElementById('queueList');
        c.innerHTML = '';

        if (state.queue.length === 0) {
          c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">صف پخش خالی است</div>';
          return;
        }

        state.queue.forEach(s => {
          c.appendChild(createSongElement(s));
        });
      }

      document.getElementById('clearQueueBtn').addEventListener('click', () => {
        showConfirmDialog('پاکسازی صف', 'آیا می‌خواهید تمام آهنگ‌های صف حذف شوند؟', () => {
          state.queue = [];
          setStorage('gm_queue', []);
          renderQueueTab();
          showToast('صف پخش پاک شد', '🗑');
        });
      });

      // FAVORITES TAB
      function renderFavoritesTab() {
        const c = document.getElementById('favSongList');
        c.innerHTML = '';

        if (state.favorites.length === 0) {
          c.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px 0; font-size: 14px;">هیچ آهنگی در علاقه‌مندی‌ها نیست</div>';
          return;
        }

        state.favorites.forEach(s => {
          c.appendChild(createSongElement(s));
        });
      }

      function toggleFavorite(song) {
        const exists = state.favorites.some(f => f.id === song.id);
        if (exists) {
          state.favorites = state.favorites.filter(f => f.id !== song.id);
          showToast('از علاقه‌مندی‌ها حذف شد', '🤍');
        } else {
          state.favorites.push(song);
          showToast('به علاقه‌مندی‌ها افزوده شد', '❤️');
        }
        setStorage('gm_favorites', state.favorites);
        document.getElementById('playerFavToggle').classList.toggle('active', !exists);
        renderFavoritesTab();
      }

      document.getElementById('playerFavToggle').addEventListener('click', () => {
        if (state.currentSong) toggleFavorite(state.currentSong);
      });

      // SONG ACTION SHEET
      function openSongActionsSheet(song) {
        state.sheetTargetSong = song;
        document.getElementById('sheetTrackTitle').innerText = song.title;
        const isFav = state.favorites.some(f => f.id === song.id);
        document.getElementById('sheetFavLabel').innerText = isFav ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها';
        document.getElementById('dwSheet').classList.add('open');
      }

      document.getElementById('sheetCloseBtn').addEventListener('click', () => {
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionPlayNow').addEventListener('click', () => {
        if (state.sheetTargetSong) playSong(state.sheetTargetSong);
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionPlayNext').addEventListener('click', () => {
        if (state.sheetTargetSong) {
          state.queue.splice(state.queueIndex + 1, 0, state.sheetTargetSong);
          setStorage('gm_queue', state.queue);
          showToast('به عنوان آهنگ بعدی پخش خواهد شد', '⏭');
        }
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionAddToQueue').addEventListener('click', () => {
        if (state.sheetTargetSong) {
          state.queue.push(state.sheetTargetSong);
          setStorage('gm_queue', state.queue);
          showToast('به صف پخش اضافه شد', '➕');
          renderQueueTab();
        }
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionToggleFav').addEventListener('click', () => {
        if (state.sheetTargetSong) toggleFavorite(state.sheetTargetSong);
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionAddToPlaylist').addEventListener('click', () => {
        if (state.playlists.length === 0) {
          showToast('ابتدا یک پلی‌لیست در تب پلی‌لیست‌ها بسازید', '⚠️');
        } else {
          state.playlists[0].songs.push(state.sheetTargetSong);
          setStorage('gm_playlists', state.playlists);
          showToast('به پلی‌لیست «' + state.playlists[0].name + '» اضافه شد', '📑');
        }
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionViewInChannel').addEventListener('click', () => {
        if (state.sheetTargetSong && state.sheetTargetSong.channel_msg_id) {
          TG?.openTelegramLink?.('https://t.me/Grove_street_music/' + state.sheetTargetSong.channel_msg_id);
        } else {
          TG?.openTelegramLink?.('https://t.me/Grove_street_music');
        }
        document.getElementById('dwSheet').classList.remove('open');
      });
      document.getElementById('actionSendToChat').addEventListener('click', async () => {
        if (!state.sheetTargetSong) return;
        showToast('در حال ارسال به چت تلگرام...', '📤');
        document.getElementById('dwSheet').classList.remove('open');
        try {
          const res = await fetch('/api/app/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: currentUserId,
              fileId: state.sheetTargetSong.file_id
            })
          });
          const d = await res.json();
          if (d.ok) showToast('آهنگ با موفقیت به پی‌وی شما ارسال شد', '✅');
          else showToast('خطا در ارسال آهنگ', '⚠️');
        } catch (e) {
          showToast('خطا در اتصال به سرور', '⚠️');
        }
      });

      // SETTINGS MODAL & FIXED TAB ROUTING
      document.getElementById('settingsBtn').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.add('open');
      });
      document.getElementById('settingsCloseBtn').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.remove('open');
      });

      document.querySelectorAll('.settings-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const targetPaneId = btn.dataset.pane;
          document.querySelectorAll('.settings-pane').forEach(p => p.classList.remove('active'));
          const p = document.getElementById(targetPaneId);
          if (p) p.classList.add('active');
        });
      });

      document.querySelectorAll('#paneThemes .settings-row-card').forEach(row => {
        row.addEventListener('click', () => {
          const t = row.dataset.theme;
          state.theme = t;
          setStorage('gm_theme', t);
          document.body.setAttribute('data-theme', t);
          showToast('تم ' + t + ' اعمال شد', '🎨');
        });
      });

      document.querySelectorAll('#panePlayer .settings-row-card').forEach(row => {
        row.addEventListener('click', () => {
          const m = row.dataset.playerMode;
          applyPlayerMode(m);
          showToast('سبک پلیر تغییر کرد', '🎛');
        });
      });

      document.querySelectorAll('#paneLanguage .settings-row-card').forEach(row => {
        row.addEventListener('click', async () => {
          const langCode = row.dataset.lang;
          state.lang = langCode;
          setStorage('gm_lang', langCode);
          showToast('زبان به ' + langCode + ' تغییر یافت', '🌐');

          if (currentUserId) {
            try {
              await fetch('/api/app/lang?userId=' + currentUserId + '&lang=' + langCode);
            } catch (e) {}
          }
        });
      });

      document.getElementById('optHaptics').addEventListener('click', () => {
        state.haptics = !state.haptics;
        setStorage('gm_haptics', state.haptics);
        document.getElementById('hapticsStatus').innerText = state.haptics ? 'فعال ✓' : 'غیرفعال';
      });

      // CONFIRM DIALOG (Red on RIGHT)
      function showConfirmDialog(title, desc, onConfirm) {
        document.getElementById('confirmTitle').innerText = title;
        document.getElementById('confirmDesc').innerText = desc;
        state.dialogCallback = onConfirm;
        document.getElementById('confirmDialog').classList.add('open');
      }

      document.getElementById('confirmBtnYes').addEventListener('click', () => {
        if (state.dialogCallback) state.dialogCallback();
        document.getElementById('confirmDialog').classList.remove('open');
        state.dialogCallback = null;
      });
      document.getElementById('confirmBtnCancel').addEventListener('click', () => {
        document.getElementById('confirmDialog').classList.remove('open');
        state.dialogCallback = null;
      });

      // BOTTOM NAVIGATION ROUTING
      document.querySelectorAll('.nav-item').forEach(nav => {
        nav.addEventListener('click', () => {
          document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
          nav.classList.add('active');

          const tabId = nav.dataset.tab;
          state.activeTab = tabId;
          document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
          const target = document.getElementById(tabId);
          if (target) target.classList.add('active');

          document.getElementById('chipsBar').style.display = tabId === 'tabLibrary' ? 'flex' : 'none';

          if (tabId === 'tabFavorites') renderFavoritesTab();
          if (tabId === 'tabPlaylists') renderPlaylistsTab();
          if (tabId === 'tabQueue') renderQueueTab();
        });
      });

      // SEARCH & GENRE CHIPS
      const searchInput = document.getElementById('searchInput');
      const searchClear = document.getElementById('searchClear');
      let searchTimeout = null;

      searchInput.addEventListener('input', () => {
        const val = searchInput.value;
        searchClear.style.display = val.length > 0 ? 'flex' : 'none';
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          state.query = val;
          fetchSongs(true);
        }, 400);
      });
      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchClear.style.display = 'none';
        state.query = '';
        fetchSongs(true);
      });

      document.querySelectorAll('.chip').forEach(ch => {
        ch.addEventListener('click', () => {
          document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
          ch.classList.add('active');
          state.genre = ch.dataset.genre;
          fetchSongs(true);
        });
      });

      document.getElementById('refreshBtn').addEventListener('click', () => {
        showToast('در حال بروزرسانی...', '🔄');
        fetchSongs(true);
      });

      window.addEventListener('scroll', () => {
        if (state.activeTab !== 'tabLibrary' || state.loading || !state.hasMore) return;
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 700) {
          fetchSongs(false);
        }
      });

      fetchSongs(true);
    })();
  </script>
</body>
</html>`;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/app') || url.pathname.startsWith('/api/app')) {
      return handleMiniApp(req, env);
    }
    return handleBotRequest(req, env);
  }
};
