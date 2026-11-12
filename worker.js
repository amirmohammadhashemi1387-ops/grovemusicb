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
    const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' ' + escapeHtml(artist) + '\n' + tCap.title + ' ' + escapeHtml(title) + albumLine + '\n' + tCap.released + ' ' + escapeHtml(releaseDate) + '\n' + sep + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>';
    const lyricBlock = lyrics.trim() ? '\n' + tCap.lyrics + '\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 900)) + '</blockquote>\n' : '';
    const caption2 = lyricBlock + (finalG.length ? tCap.genres + ' ' + escapeHtml(finalG.join(', ')) + '\n' : '') + hashtags + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>';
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
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const send = (txt, kb) => tgApi('sendMessage', { chat_id: chatId, text: txt, parse_mode: 'HTML', reply_markup: kb }, env);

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
    const [_, pid, delayMinStr] = data.split('_');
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

  // --- API Routes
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
      params.push(`%${genre.toLowerCase()}%`);
    }
    if (q) {
      sql += ' AND (lower(title) LIKE ? OR lower(artist) LIKE ?)';
      params.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
    }
    sql += ' ORDER BY rowid DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const { results } = await env.MY_DB.prepare(sql).bind(...params).all();
    return json({
      page,
      limit,
      songs: results || []
    });
  }

  if (p === '/api/app/genres') {
    const { results } = await env.MY_DB.prepare('SELECT genre FROM songs WHERE genre IS NOT NULL AND genre != ""').all();
    const set = new Set();
    for (const r of (results || [])) {
      String(r.genre).split(/[,/]/).map(s => s.trim()).filter(Boolean).forEach(g => set.add(g));
    }
    return json({ genres: Array.from(set).slice(0, 30) });
  }

  if (p === '/api/app/lyrics') {
    const artist = url.searchParams.get('artist') || '';
    const title = url.searchParams.get('title') || '';
    if (!artist || !title) return json({ notFound: true });

    // 1. Try LRCLIB for synced lyrics
    try {
      const lrcRes = await fetch(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`, {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'GroveMusicBot/5.5 (https://t.me/grovemusicbot)' }
      });
      if (lrcRes.ok) {
        const lrcData = await lrcRes.json();
        if (lrcData && (lrcData.syncedLyrics || lrcData.plainLyrics)) {
          return json({
            synced: !!lrcData.syncedLyrics,
            lyrics: lrcData.syncedLyrics || lrcData.plainLyrics
          });
        }
      }
    } catch (e) {}

    // 2. Fallback to Lyrics.ovh
    try {
      const ovhRes = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, { signal: AbortSignal.timeout(5000) });
      if (ovhRes.ok) {
        const ovhData = await ovhRes.json();
        if (ovhData && ovhData.lyrics) {
          return json({ synced: false, lyrics: ovhData.lyrics.trim() });
        }
      }
    } catch (e) {}

    return json({ notFound: true, message: 'متنی پیدا نشد' });
  }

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
      caption: `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>\n\n🖤 <a href="https://t.me/${CHANNEL_USERNAME}">${CHANNEL_ID}</a>`,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false)
    }, env);
    return json({ ok: true });
  }

  return new Response('Not found', { status: 404 });
}

// ---------------------------------------------------------------- Mini App HTML & SPA
function buildMiniAppHTML() {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Grove Music</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0c0814;
      --card: #161024;
      --card-hover: #1e1533;
      --border: rgba(255,255,255,0.08);
      --accent: #a855f7;
      --accent-glow: rgba(168,85,247,0.35);
      --text: #ffffff;
      --text-sub: #9ca3af;
      --text-muted: #6b7280;
      --danger: #ef4444;
      --success: #10b981;
      --font-main: 'Plus Jakarta Sans', 'Vazirmatn', -apple-system, sans-serif;
      --sat: var(--tg-content-safe-area-inset-top, var(--tg-safe-area-inset-top, env(safe-area-inset-top, 0px)));
      --sab: var(--tg-safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
      --header-h: 56px;
      --tab-h: 56px;
      --mini-player-h: 68px;
    }
    [data-theme="rose"] { --bg: #0f070c; --card: #1a0f16; --card-hover: #261520; --accent: #ec4899; --accent-glow: rgba(236,72,153,0.35); }
    [data-theme="ocean"] { --bg: #050b14; --card: #0a1526; --card-hover: #0f2038; --accent: #0ea5e9; --accent-glow: rgba(14,165,233,0.35); }
    [data-theme="forest"] { --bg: #050e0a; --card: #091a13; --card-hover: #0e271d; --accent: #10b981; --accent-glow: rgba(16,185,129,0.35); }
    [data-theme="amber"] { --bg: #0e0a05; --card: #1a130a; --card-hover: #261c0e; --accent: #f59e0b; --accent-glow: rgba(245,158,11,0.35); }
    [data-theme="slate"] { --bg: #0b0f17; --card: #151c28; --card-hover: #1e2838; --accent: #94a3b8; --accent-glow: rgba(148,163,184,0.3); }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; margin: 0; padding: 0; }
    html, body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-main);
      overflow: hidden;
      width: 100%;
      height: 100%;
      user-select: none;
      -webkit-user-select: none;
    }

    #app {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      position: relative;
    }

    /* Fixed Top Safe Area Header */
    #top {
      padding-top: max(var(--sat), 12px);
      padding-bottom: 8px;
      padding-left: 16px;
      padding-right: 16px;
      background: rgba(12, 8, 20, 0.85);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      z-index: 50;
      flex-shrink: 0;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo {
      width: 34px; height: 34px; border-radius: 10px;
      background: linear-gradient(135deg, var(--accent), #7c3aed);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 14px var(--accent-glow);
    }
    .brand-logo svg { width: 18px; height: 18px; fill: #fff; }
    .brand-name { font-size: 17px; font-weight: 800; letter-spacing: -0.3px; }
    .icon-btn {
      width: 38px; height: 38px; border-radius: 50%;
      background: rgba(255,255,255,0.06); border: 1px solid var(--border);
      color: var(--text); display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: all 0.2s;
    }
    .icon-btn:active { transform: scale(0.92); background: rgba(255,255,255,0.12); }
    .icon-btn svg { width: 20px; height: 20px; stroke: currentColor; stroke-width: 2; fill: none; }

    /* Search & Chips */
    #searchWrap { padding: 10px 16px 6px; }
    .search-bar {
      position: relative; width: 100%; height: 42px; border-radius: 12px;
      background: var(--card); border: 1px solid var(--border);
      display: flex; align-items: center; padding: 0 12px; gap: 10px;
    }
    .search-bar svg { width: 18px; height: 18px; stroke: var(--text-muted); stroke-width: 2; fill: none; flex-shrink: 0; }
    .search-bar input {
      background: transparent; border: none; outline: none; width: 100%;
      color: var(--text); font-family: inherit; font-size: 14px;
    }
    .search-bar input::placeholder { color: var(--text-muted); }

    #chips {
      display: flex; gap: 8px; overflow-x: auto; padding: 6px 16px 10px;
      scrollbar-width: none; flex-shrink: 0;
    }
    #chips::-webkit-scrollbar { display: none; }
    .chip {
      padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
      background: var(--card); border: 1px solid var(--border); color: var(--text-sub);
      white-space: nowrap; cursor: pointer; transition: all 0.2s;
    }
    .chip.active {
      background: var(--accent); color: #fff; border-color: var(--accent);
      box-shadow: 0 2px 10px var(--accent-glow);
    }

    /* Song List Container */
    #mainContent {
      flex: 1; overflow-y: auto; overflow-x: hidden;
      padding: 0 16px calc(var(--mini-player-h) + var(--tab-h) + var(--sab) + 16px);
      -webkit-overflow-scrolling: touch;
    }
    .song-row {
      display: flex; align-items: center; padding: 10px 12px; border-radius: 14px;
      margin-bottom: 6px; background: var(--card); border: 1px solid transparent;
      cursor: pointer; transition: background 0.15s, transform 0.1s; position: relative;
    }
    .song-row:active { transform: scale(0.98); background: var(--card-hover); }
    .song-row.playing { border-color: var(--accent); background: rgba(168,85,247,0.08); }
    .song-cover {
      width: 48px; height: 48px; border-radius: 10px; overflow: hidden;
      background: #251b3d; flex-shrink: 0; margin-inline-end: 12px; position: relative;
    }
    .song-cover img { width: 100%; height: 100%; object-fit: cover; }
    .song-cover .fallback-cover {
      width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #3b1d60, #171026); font-size: 18px; font-weight: 700; color: #fff;
    }
    .song-info { flex: 1; min-width: 0; }
    .song-title { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .song-artist { font-size: 12px; color: var(--text-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
    .song-actions { display: flex; align-items: center; gap: 4px; margin-inline-start: 8px; }
    .action-sub-btn {
      width: 34px; height: 34px; border-radius: 50%; display: flex;
      align-items: center; justify-content: center; background: transparent; border: none;
      color: var(--text-muted); cursor: pointer;
    }
    .action-sub-btn:active { color: var(--text); }
    .action-sub-btn svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; }
    .action-sub-btn.liked svg { fill: var(--danger); stroke: var(--danger); }

    /* Skeleton Loading */
    .skeleton-row {
      display: flex; align-items: center; padding: 10px 12px; border-radius: 14px;
      margin-bottom: 6px; background: var(--card); opacity: 0.6;
    }
    .sk-box {
      background: linear-gradient(90deg, rgba(255,255,255,0.03), rgba(255,255,255,0.08), rgba(255,255,255,0.03));
      background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px;
    }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

    /* Mini Player Bar */
    #player {
      position: fixed; bottom: calc(var(--tab-h) + var(--sab));
      left: 12px; right: 12px; height: var(--mini-player-h);
      background: rgba(22, 16, 36, 0.95); backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px); border-radius: 18px;
      border: 1px solid var(--border); box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      display: flex; align-items: center; padding: 0 12px; z-index: 60;
      touch-action: pan-y; transition: transform 0.3s cubic-bezier(0.25, 1, 0.35, 1);
    }
    .mini-cover {
      width: 44px; height: 44px; border-radius: 10px; overflow: hidden;
      margin-inline-end: 12px; flex-shrink: 0; background: #251b3d; cursor: pointer;
    }
    .mini-cover img { width: 100%; height: 100%; object-fit: cover; }
    .mini-meta { flex: 1; min-width: 0; cursor: pointer; }
    .mini-title { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-artist { font-size: 11px; color: var(--text-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
    .mini-controls { display: flex; align-items: center; gap: 8px; }
    .play-circle {
      width: 42px; height: 42px; border-radius: 50%;
      background: var(--accent); color: #fff; border: none;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; box-shadow: 0 2px 12px var(--accent-glow);
    }
    .play-circle svg { width: 18px; height: 18px; fill: currentColor; }

    /* Bottom Navigation Tabs */
    #bottomTabs {
      position: fixed; bottom: 0; left: 0; right: 0;
      height: calc(var(--tab-h) + var(--sab));
      padding-bottom: var(--sab);
      background: rgba(12, 8, 20, 0.96); backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px); border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-around; z-index: 55;
    }
    .tab-btn {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 3px; background: none; border: none;
      color: var(--text-muted); font-size: 10px; font-weight: 600; cursor: pointer;
    }
    .tab-btn.active { color: var(--accent); }
    .tab-btn svg { width: 20px; height: 20px; stroke: currentColor; fill: none; stroke-width: 2; }

    /* Fullscreen Now Playing (#np) */
    #np {
      position: fixed; inset: 0; background: var(--bg);
      z-index: 100; display: flex; flex-direction: column;
      transform: translateY(100%);
      transition: transform 0.45s cubic-bezier(0.25, 1, 0.35, 1);
      will-change: transform;
      padding-top: max(var(--sat), 16px);
      padding-bottom: max(var(--sab), 20px);
      padding-left: 20px; padding-right: 20px;
    }
    #np.open { transform: translateY(0); }
    .np-header {
      display: flex; align-items: center; justify-content: space-between;
      height: 48px; margin-bottom: 10px;
    }
    .np-grip {
      width: 44px; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.2);
      margin: 0 auto; cursor: grab;
    }
    .np-body {
      flex: 1; display: flex; flex-direction: column;
      justify-content: space-between; padding-bottom: 10px;
    }
    .np-stage {
      flex: 1; display: flex; align-items: center; justify-content: center;
      position: relative; max-height: 44vh;
    }

    /* Vinyl Disc */
    .vinyl-wrapper {
      position: relative; width: 240px; height: 240px; border-radius: 50%;
      background: #111; box-shadow: 0 12px 40px rgba(0,0,0,0.6);
      display: flex; align-items: center; justify-content: center;
      animation: spin 18s linear infinite;
      animation-play-state: paused;
    }
    .vinyl-wrapper.rotating { animation-play-state: running; }
    .vinyl-grooves {
      position: absolute; inset: 6px; border-radius: 50%;
      border: 1px solid rgba(255,255,255,0.08);
      background: repeating-radial-gradient(circle, #151515, #151515 2px, #0a0a0a 3px, #0a0a0a 4px);
    }
    .vinyl-center {
      position: relative; width: 100px; height: 100px; border-radius: 50%;
      overflow: hidden; border: 4px solid #111; z-index: 2;
    }
    .vinyl-center img { width: 100%; height: 100%; object-fit: cover; }
    @keyframes spin { 100% { transform: rotate(360deg); } }

    /* Reactive Bass Orb */
    .orb-visual {
      width: 220px; height: 220px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, var(--accent), #4c1d95 60%, #1e1035);
      box-shadow: 0 0 50px var(--accent-glow);
      transition: transform 0.12s cubic-bezier(0.2, 0.8, 0.3, 1.2), box-shadow 0.12s ease;
      display: flex; align-items: center; justify-content: center;
    }
    .orb-core {
      width: 70px; height: 70px; border-radius: 50%;
      background: rgba(255,255,255,0.25); filter: blur(8px);
    }

    /* NP Metadata & Controls */
    .np-meta { text-align: center; margin: 12px 0 16px; }
    .np-title { font-size: 20px; font-weight: 800; }
    .np-artist { font-size: 14px; color: var(--text-sub); margin-top: 4px; }

    .np-seek { width: 100%; margin-bottom: 12px; }
    .seek-slider {
      width: 100%; -webkit-appearance: none; height: 4px; border-radius: 2px;
      background: rgba(255,255,255,0.15); outline: none; cursor: pointer;
    }
    .seek-slider::-webkit-slider-thumb {
      -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%;
      background: var(--accent); cursor: pointer; box-shadow: 0 0 8px var(--accent);
    }
    .seek-times { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-muted); margin-top: 6px; }

    .np-controls {
      display: flex; align-items: center; justify-content: space-around;
      padding: 0 10px; margin-bottom: 16px;
    }
    .ctrl-btn { background: none; border: none; color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .ctrl-btn svg { width: 24px; height: 24px; stroke: currentColor; fill: none; stroke-width: 2; }
    .ctrl-btn.active { color: var(--accent); }
    .ctrl-play {
      width: 64px; height: 64px; border-radius: 50%; background: var(--accent);
      color: #fff; box-shadow: 0 4px 20px var(--accent-glow);
    }
    .ctrl-play svg { width: 28px; height: 28px; fill: currentColor; }

    .np-actions {
      display: flex; align-items: center; justify-content: space-around;
      border-top: 1px solid var(--border); padding-top: 14px;
    }
    .act-btn {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      background: none; border: none; color: var(--text-sub); font-size: 11px; cursor: pointer;
    }
    .act-btn svg { width: 22px; height: 22px; stroke: currentColor; fill: none; stroke-width: 2; }
    .act-btn.active svg { stroke: var(--accent); fill: var(--accent); color: var(--accent); }

    /* Modals & Sheets */
    .sheet-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.65);
      backdrop-filter: blur(10px); z-index: 120; display: none;
      align-items: flex-end; justify-content: center;
    }
    .sheet-overlay.active { display: flex; }
    .sheet-panel {
      width: 100%; max-height: 85vh; background: var(--card);
      border-top-left-radius: 24px; border-top-right-radius: 24px;
      border-top: 1px solid var(--border); padding: 16px 20px calc(var(--sab) + 20px);
      display: flex; flex-direction: column; transform: translateY(100%);
      transition: transform 0.4s cubic-bezier(0.25, 1, 0.35, 1);
      position: relative;
    }
    .sheet-overlay.active .sheet-panel { transform: translateY(0); }
    .sheet-close-x {
      position: absolute; top: 16px; inset-inline-end: 16px; width: 32px; height: 32px;
      border-radius: 50%; background: rgba(255,255,255,0.06); border: none; color: var(--text);
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .sheet-tabs {
      display: flex; gap: 8px; margin: 16px 0 12px; border-bottom: 1px solid var(--border);
      padding-bottom: 8px; overflow-x: auto;
    }
    .sheet-tab-item {
      padding: 6px 14px; border-radius: 12px; font-size: 12px; font-weight: 700;
      background: rgba(255,255,255,0.05); color: var(--text-sub); border: none; cursor: pointer;
    }
    .sheet-tab-item.active { background: var(--accent); color: #fff; }

    /* Modal Confirmation: Right-aligned Danger Button */
    .confirm-modal {
      width: 90%; max-width: 360px; background: var(--card); border-radius: 20px;
      border: 1px solid var(--border); padding: 22px; text-align: center;
    }
    .confirm-btns { display: flex; gap: 10px; margin-top: 18px; }
    .confirm-btns .btn-cancel {
      flex: 1; padding: 10px; border-radius: 12px; background: rgba(255,255,255,0.08);
      color: var(--text); border: none; font-weight: 600; cursor: pointer;
    }
    .confirm-btns .btn-delete {
      flex: 1; padding: 10px; border-radius: 12px; background: var(--danger);
      color: #fff; border: none; font-weight: 700; cursor: pointer; order: 2; /* Always on Right */
    }

    /* Playlist Pill Badge */
    .pl-badge {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px;
      border-radius: 12px; background: rgba(16,185,129,0.15); color: var(--success);
      font-size: 11px; font-weight: 700; border: 1px solid rgba(16,185,129,0.3);
    }

    /* Floating Toast */
    #toast {
      position: fixed; top: calc(var(--sat) + 64px); left: 20px; right: 20px;
      background: rgba(26, 18, 42, 0.95); backdrop-filter: blur(15px);
      border: 1px solid var(--accent); border-radius: 14px; padding: 12px 16px;
      font-size: 13px; font-weight: 600; color: #fff; text-align: center;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5); z-index: 200;
      transform: translateY(-150%); opacity: 0;
      transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.3, 1), opacity 0.25s ease;
      touch-action: pan-x;
    }
    #toast.show { transform: translateY(0); opacity: 1; }

    /* Spotify-Style Synced Lyrics Sheet */
    #lyricsScreen {
      position: fixed; inset: 0; background: #0a0612; z-index: 150;
      display: flex; flex-direction: column; transform: translateY(100%);
      transition: transform 0.45s cubic-bezier(0.25, 1, 0.35, 1);
      padding: max(var(--sat), 16px) 20px max(var(--sab), 20px);
    }
    #lyricsScreen.open { transform: translateY(0); }
    .lyrics-top {
      display: flex; align-items: center; justify-content: space-between;
      height: 48px; border-bottom: 1px solid var(--border);
    }
    .lyrics-container {
      flex: 1; overflow-y: auto; padding: 30px 0;
      display: flex; flex-direction: column; gap: 20px;
      scroll-behavior: smooth;
    }
    .lyric-line {
      font-size: 22px; font-weight: 800; color: rgba(255,255,255,0.25);
      transition: color 0.2s, transform 0.2s; cursor: pointer; line-height: 1.4;
    }
    .lyric-line.active {
      color: #ffffff; transform: scale(1.05); transform-origin: right center;
      text-shadow: 0 0 20px var(--accent-glow);
    }
    .lyrics-empty {
      text-align: center; margin: auto; font-size: 16px; color: var(--text-muted);
    }

    /* Rhythm Game Screen (#gameScreen) */
    #gameScreen {
      position: fixed; inset: 0; background: #08040d; z-index: 180;
      display: flex; flex-direction: column; transform: translateY(100%);
      transition: transform 0.4s cubic-bezier(0.25, 1, 0.35, 1);
    }
    #gameScreen.open { transform: translateY(0); }
    .game-top {
      display: flex; align-items: center; justify-content: space-between;
      padding: max(var(--sat), 12px) 16px 8px; z-index: 10;
    }
    .game-score { font-size: 22px; font-weight: 800; color: #fff; }
    .game-combo { font-size: 13px; color: var(--accent); font-weight: 700; }
    #gameCanvas { width: 100%; flex: 1; display: block; }
    .game-buttons {
      display: flex; gap: 10px; padding: 12px 16px calc(var(--sab) + 12px);
      background: rgba(12, 8, 20, 0.9); z-index: 10;
    }
    .game-lane-btn {
      flex: 1; height: 68px; border-radius: 16px; border: 2px solid var(--accent);
      background: rgba(168,85,247,0.15); color: #fff; font-size: 24px;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .game-lane-btn:active { background: var(--accent); transform: scale(0.94); }

    /* Playlist & Details Sheet Styles */
    .sheet-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,0.03);
      margin-bottom: 8px; cursor: pointer; border: 1px solid transparent;
    }
    .sheet-item:active { background: rgba(255,255,255,0.08); }
    .sheet-item-title { font-size: 14px; font-weight: 700; }
    .sheet-item-count { font-size: 12px; color: var(--text-muted); }
  </style>
</head>
<body>
  <div id="app">
    <!-- Top Header -->
    <header id="top">
      <div class="brand">
        <div class="brand-logo">
          <svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
        </div>
        <div class="brand-name">GROVE</div>
      </div>
      <button class="icon-btn" id="setBtn">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      </button>
    </header>

    <!-- Search & Genre Chips -->
    <div id="searchWrap">
      <div class="search-bar">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="searchInput" placeholder="جستجوی آهنگ، خواننده..." />
      </div>
    </div>
    <div id="chips">
      <div class="chip active" data-genre="All">همه</div>
      <div class="chip" data-genre="Phonk">Phonk</div>
      <div class="chip" data-genre="Funk">Funk</div>
      <div class="chip" data-genre="Hip-Hop">Hip-Hop</div>
      <div class="chip" data-genre="Electronic">Electronic</div>
      <div class="chip" data-genre="Pop">Pop</div>
      <div class="chip" data-genre="Rock">Rock</div>
    </div>

    <!-- Main Song List -->
    <main id="mainContent">
      <div id="songList"></div>
      <div id="loadingIndicator" style="display: none;">
        <div class="skeleton-row"><div class="sk-box" style="width:48px;height:48px;"></div><div style="flex:1;margin-inline-start:12px;"><div class="sk-box" style="width:60%;height:14px;margin-bottom:6px;"></div><div class="sk-box" style="width:40%;height:12px;"></div></div></div>
        <div class="skeleton-row"><div class="sk-box" style="width:48px;height:48px;"></div><div style="flex:1;margin-inline-start:12px;"><div class="sk-box" style="width:50%;height:14px;margin-bottom:6px;"></div><div class="sk-box" style="width:30%;height:12px;"></div></div></div>
      </div>
      <div id="emptyView" style="display:none; text-align:center; padding: 40px 20px; color: var(--text-muted);">
        آهنگی در این بخش یافت نشد
      </div>
    </main>

    <!-- Mini Player Bar -->
    <div id="player" style="display: none;">
      <div class="mini-cover" id="miniCover">
        <div class="fallback-cover">🎵</div>
      </div>
      <div class="mini-meta" id="miniMeta">
        <div class="mini-title" id="miniTitle">Title</div>
        <div class="mini-artist" id="miniArtist">Artist</div>
      </div>
      <div class="mini-controls">
        <button class="play-circle" id="miniPlayBtn">
          <svg viewBox="0 0 24 24" id="miniPlayIcon"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </button>
      </div>
    </div>

    <!-- Bottom Navigation Tabs -->
    <nav id="bottomTabs">
      <button class="tab-btn active" data-tab="library">
        <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        کتابخانه
      </button>
      <button class="tab-btn" data-tab="favorites">
        <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        علاقه‌مندی‌ها
      </button>
      <button class="tab-btn" data-tab="playlists">
        <svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        پلی‌لیست‌ها
      </button>
      <button class="tab-btn" data-tab="queue">
        <svg viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
        صف پخش
      </button>
    </nav>

    <!-- Fullscreen Player (#np) -->
    <div id="np">
      <div class="np-header">
        <button class="icon-btn" id="npDownBtn">
          <svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="np-grip" id="npGrip"></div>
        <button class="icon-btn" id="npQueueBtn">
          <svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>

      <div class="np-body">
        <div class="np-stage" id="npStage">
          <!-- Vinyl or Orb rendered here -->
          <div class="vinyl-wrapper" id="vinylDisc">
            <div class="vinyl-grooves"></div>
            <div class="vinyl-center">
              <img id="npCoverImg" src="" alt="" />
            </div>
          </div>
          <div class="orb-visual" id="orbVisual" style="display: none;">
            <div class="orb-core"></div>
          </div>
        </div>

        <div>
          <div class="np-meta">
            <div class="np-title" id="npTitle">Title</div>
            <div class="np-artist" id="npArtist">Artist</div>
          </div>

          <div class="np-seek">
            <input type="range" class="seek-slider" id="npSeekSlider" min="0" max="100" value="0" />
            <div class="seek-times">
              <span id="npCurTime">0:00</span>
              <span id="npDurTime">0:00</span>
            </div>
          </div>

          <div class="np-controls">
            <button class="ctrl-btn" id="npShuffleBtn">
              <svg viewBox="0 0 24 24"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
            </button>
            <button class="ctrl-btn" id="npPrevBtn">
              <svg viewBox="0 0 24 24"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>
            </button>
            <button class="ctrl-play" id="npPlayBtn">
              <svg viewBox="0 0 24 24" id="npPlayIcon"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </button>
            <button class="ctrl-btn" id="npNextBtn">
              <svg viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
            </button>
            <button class="ctrl-btn" id="npLoopBtn">
              <svg viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
            </button>
          </div>

          <div class="np-actions">
            <button class="act-btn" id="npFavBtn">
              <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              علاقه‌مندی
            </button>
            <button class="act-btn" id="npAddPlBtn">
              <svg viewBox="0 0 24 24"><path d="M19 11H5m14 0a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2m14 0V9a2 2 0 0 0-2-2M5 11V9a2 2 0 0 1 2-2m0 0V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2M7 7h10"/></svg>
              پلی‌لیست
            </button>
            <button class="act-btn" id="npLyricsBtn">
              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              متن ترانه
            </button>
            <button class="act-btn" id="npGameBtn">
              <svg viewBox="0 0 24 24"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="6"/></svg>
              بازی ریتمیک
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Synced Lyrics Screen -->
    <div id="lyricsScreen">
      <div class="lyrics-top">
        <span style="font-weight:700;">📜 متن ترانه</span>
        <button class="icon-btn" id="closeLyricsBtn">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="lyrics-container" id="lyricsBox">
        <div class="lyrics-empty">در حال جستجوی متن ترانه...</div>
      </div>
    </div>

    <!-- In-App Rhythm Game Screen -->
    <div id="gameScreen">
      <div class="game-top">
        <button class="icon-btn" id="pauseGameBtn">
          <svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
        </button>
        <div>
          <div class="game-score" id="gameScoreText">0</div>
          <div class="game-combo" id="gameComboText">COMBO 0</div>
        </div>
        <button class="icon-btn" id="exitGameBtn">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <canvas id="gameCanvas"></canvas>
      <div class="game-buttons">
        <button class="game-lane-btn" data-lane="0">◀</button>
        <button class="game-lane-btn" data-lane="1">▼</button>
        <button class="game-lane-btn" data-lane="2">▲</button>
        <button class="game-lane-btn" data-lane="3">▶</button>
      </div>
    </div>

    <!-- Settings Sheet -->
    <div class="sheet-overlay" id="setOverlay">
      <div class="sheet-panel" id="setPanel">
        <button class="sheet-close-x" id="setCloseX">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="np-grip"></div>
        <div class="sheet-tabs">
          <button class="sheet-tab-item active" data-settab="themes">🎨 ظاهر</button>
          <button class="sheet-tab-item" data-settab="visual">🎛 پلیر</button>
          <button class="sheet-tab-item" data-settab="options">⚙️ گزینه‌ها</button>
        </div>
        <div id="setTabContent" style="padding: 10px 0; max-height: 50vh; overflow-y: auto;"></div>
      </div>
    </div>

    <!-- Playlists Sheet -->
    <div class="sheet-overlay" id="plOverlay">
      <div class="sheet-panel" id="plPanel">
        <button class="sheet-close-x" id="plCloseX">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="np-grip"></div>
        <h3 style="font-size:16px; margin: 12px 0 8px;">پلی‌لیست‌ها</h3>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <input type="text" id="newPlInput" placeholder="نام پلی‌لیست جدید..." style="flex:1; padding:8px 12px; border-radius:12px; background:rgba(255,255,255,0.06); border:1px solid var(--border); color:#fff; font-family:inherit;" />
          <button id="addPlBtn" style="padding:8px 14px; border-radius:12px; background:var(--accent); color:#fff; border:none; font-weight:700; cursor:pointer;">ساخت</button>
        </div>
        <div id="plList" style="max-height: 50vh; overflow-y: auto;"></div>
      </div>
    </div>

    <!-- Queue / Up Next Sheet -->
    <div class="sheet-overlay" id="queueOverlay">
      <div class="sheet-panel" id="queuePanel">
        <button class="sheet-close-x" id="queueCloseX">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="np-grip"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin: 12px 0 8px;">
          <h3 style="font-size:16px;">صف پخش (Up Next)</h3>
          <button id="clearQueueBtn" style="font-size:12px; color:var(--danger); background:none; border:none; cursor:pointer;">پاک کردن صف</button>
        </div>
        <div id="queueList" style="max-height: 50vh; overflow-y: auto;"></div>
      </div>
    </div>

    <!-- Generic Confirmation Modal (Delete Button Always on Right) -->
    <div class="sheet-overlay" id="confirmOverlay">
      <div class="confirm-modal">
        <h3 id="confirmTitle" style="font-size:16px; margin-bottom:8px;">حذف</h3>
        <p id="confirmDesc" style="font-size:13px; color:var(--text-sub);">آیا مطمئن هستید؟</p>
        <div class="confirm-btns">
          <button class="btn-cancel" id="confirmCancelBtn">خیر</button>
          <button class="btn-delete" id="confirmOkBtn">بله، حذف شود</button>
        </div>
      </div>
    </div>

    <!-- Floating Toast Notification -->
    <div id="toast"></div>
  </div>

  <script>
    // Safe storage helper to avoid Storage SecurityError in WebViews
    function getStorage(k, def) {
      try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(def)); } catch(e) { return def; }
    }
    function setStorage(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {}
    }

    const TG = window.Telegram?.WebApp;
    if (TG) {
      try { TG.ready(); } catch(e){}
      try { TG.expand(); } catch(e){}
      try { TG.enableClosingConfirmation?.(); } catch(e){}
      const applyTGInsets = () => {
        const topInset = TG.contentSafeAreaInset?.top || TG.safeAreaInset?.top || 0;
        if (topInset > 0) document.documentElement.style.setProperty('--sat', topInset + 'px');
      };
      applyTGInsets();
      try { TG.onEvent?.('safeAreaChanged', applyTGInsets); } catch(e){}
      try { TG.onEvent?.('viewportChanged', applyTGInsets); } catch(e){}
    }

    const S = {
      activeTab: 'library',
      page: 0, limit: 20, genre: 'All', query: '', loading: false, hasMore: true,
      songs: [], currentSong: null, isPlaying: false, queue: [], queueIdx: -1,
      isShuffle: false, isLoop: false,
      favs: getStorage('grove_favs', []),
      playlists: getStorage('grove_pls', []),
      theme: getStorage('grove_theme', 'violet'),
      playerVisual: getStorage('grove_pvis', 'vinyl'),
      lyrics: [], activeLyricIdx: -1, isLyricsSynced: false,
      confirmCallback: null
    };

    if (S.theme && S.theme !== 'violet') {
      document.documentElement.setAttribute('data-theme', S.theme);
    }

    const audio = new Audio();
    let audioCtx = null, analyser = null, dataArray = null;

    function initAudioContext() {
      if (!audioCtx) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          dataArray = new Uint8Array(analyser.frequencyBinCount);
          const src = audioCtx.createMediaElementSource(audio);
          src.connect(analyser);
          analyser.connect(audioCtx.destination);
        } catch(e) {}
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.add('show');
      let startX = 0, curX = 0;
      t.ontouchstart = e => { startX = e.touches[0].clientX; };
      t.ontouchmove = e => {
        curX = e.touches[0].clientX - startX;
        t.style.transform = 'translate(' + curX + 'px, 0)';
      };
      t.ontouchend = () => {
        if (Math.abs(curX) > 35) {
          t.style.transform = 'translate(' + (curX > 0 ? '120%' : '-120%') + ', 0)';
          setTimeout(() => { t.classList.remove('show'); t.style.transform = ''; }, 200);
        } else {
          t.style.transform = 'translate(0, 0)';
        }
      };
      setTimeout(() => { t.classList.remove('show'); }, 3000);
    }

    // --- Loading & Rendering Songs ---
    let fetchAbortController = null;
    async function fetchSongs(reset = false) {
      if (S.loading || (!S.hasMore && !reset)) return;
      S.loading = true;
      document.getElementById('loadingIndicator').style.display = 'block';
      if (reset) {
        S.page = 0; S.hasMore = true; S.songs = [];
        document.getElementById('songList').innerHTML = '';
        document.getElementById('emptyView').style.display = 'none';
      }

      if (fetchAbortController) fetchAbortController.abort();
      fetchAbortController = new AbortController();

      try {
        const u = '/api/app/songs?page=' + S.page + '&limit=' + S.limit + '&genre=' + encodeURIComponent(S.genre) + '&q=' + encodeURIComponent(S.query);
        const r = await fetch(u, { signal: fetchAbortController.signal });
        const d = await r.json();
        const incoming = d.songs || [];
        if (incoming.length < S.limit) S.hasMore = false;
        S.songs.push(...incoming);
        renderAppendedSongs(incoming);
        S.page++;
        if (S.songs.length === 0) {
          document.getElementById('emptyView').style.display = 'block';
        }
      } catch (e) {
        if (e.name !== 'AbortError') showToast('خطا در دریافت آهنگ‌ها');
      } finally {
        S.loading = false;
        document.getElementById('loadingIndicator').style.display = 'none';
      }
    }

    function renderAppendedSongs(list) {
      const box = document.getElementById('songList');
      const html = list.map(s => {
        const isPlaying = S.currentSong && S.currentSong.file_id === s.file_id;
        const isLiked = S.favs.includes(s.file_id);
        const cover = s.artwork_url ? '<img src="' + s.artwork_url + '" loading="lazy" alt="" />' : '<div class="fallback-cover">🎵</div>';
        return '<div class="song-row ' + (isPlaying ? 'playing' : '') + '" data-id="' + s.file_id + '">' +
          '<div class="song-cover">' + cover + '</div>' +
          '<div class="song-info">' +
            '<div class="song-title">' + (s.title || 'Unknown') + '</div>' +
            '<div class="song-artist">' + (s.artist || 'Unknown') + '</div>' +
          '</div>' +
          '<div class="song-actions">' +
            '<button class="action-sub-btn fav-btn ' + (isLiked ? 'liked' : '') + '" data-fav="' + s.file_id + '">' +
              '<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>';
      }).join('');
      box.insertAdjacentHTML('beforeend', html);
    }

    // --- Song List Click & Infinite Scroll ---
    document.getElementById('songList').addEventListener('click', e => {
      const favBtn = e.target.closest('.fav-btn');
      if (favBtn) {
        e.stopPropagation();
        const fid = favBtn.dataset.fav;
        if (S.favs.includes(fid)) {
          S.favs = S.favs.filter(x => x !== fid);
          favBtn.classList.remove('liked');
          showToast('از علاقه‌مندی‌ها حذف شد');
        } else {
          S.favs.push(fid);
          favBtn.classList.add('liked');
          showToast('به علاقه‌مندی‌ها اضافه شد');
        }
        setStorage('grove_favs', S.favs);
        if (S.activeTab === 'favorites') renderFavoritesTab();
        return;
      }
      const row = e.target.closest('.song-row');
      if (row) {
        const fid = row.dataset.id;
        const song = S.songs.find(x => x.file_id === fid);
        if (song) playSong(song);
      }
    });

    const mainScroll = document.getElementById('mainContent');
    mainScroll.addEventListener('scroll', () => {
      if (S.activeTab === 'library' && mainScroll.scrollTop + mainScroll.clientHeight >= mainScroll.scrollHeight - 750) {
        fetchSongs();
      }
    });

    // --- Audio Player Logic ---
    function playSong(song) {
      initAudioContext();
      S.currentSong = song;
      // Preserve existing upcoming queue or append
      if (!S.queue.some(x => x.file_id === song.file_id)) {
        if (S.queueIdx >= 0) S.queue.splice(S.queueIdx + 1, 0, song);
        else S.queue.push(song);
      }
      S.queueIdx = S.queue.findIndex(x => x.file_id === song.file_id);

      audio.src = '/audio/' + encodeURIComponent(song.file_id);
      audio.play().catch(() => {});
      S.isPlaying = true;
      updatePlayerUI();
      loadLyrics(song);
      highlightPlayingRow();
    }

    function togglePlay() {
      if (!S.currentSong) return;
      initAudioContext();
      if (audio.paused) {
        audio.play().catch(() => {});
        S.isPlaying = true;
      } else {
        audio.pause();
        S.isPlaying = false;
      }
      updatePlayIcons();
    }

    function playNext() {
      if (!S.queue.length) return;
      if (S.isShuffle) {
        const nextIdx = Math.floor(Math.random() * S.queue.length);
        playSong(S.queue[nextIdx]);
      } else {
        const nextIdx = (S.queueIdx + 1) % S.queue.length;
        playSong(S.queue[nextIdx]);
      }
    }

    function playPrev() {
      if (!S.queue.length) return;
      const prevIdx = (S.queueIdx - 1 + S.queue.length) % S.queue.length;
      playSong(S.queue[prevIdx]);
    }

    function highlightPlayingRow() {
      document.querySelectorAll('.song-row').forEach(r => {
        if (S.currentSong && r.dataset.id === S.currentSong.file_id) r.classList.add('playing');
        else r.classList.remove('playing');
      });
    }

    function updatePlayerUI() {
      const s = S.currentSong;
      if (!s) return;
      document.getElementById('player').style.display = 'flex';
      document.getElementById('miniTitle').textContent = s.title || 'Unknown';
      document.getElementById('miniArtist').textContent = s.artist || 'Unknown';
      document.getElementById('npTitle').textContent = s.title || 'Unknown';
      document.getElementById('npArtist').textContent = s.artist || 'Unknown';
      const cImg = document.getElementById('npCoverImg');
      if (s.artwork_url) {
        cImg.src = s.artwork_url;
        document.getElementById('miniCover').innerHTML = '<img src="' + s.artwork_url + '" alt="" />';
      } else {
        cImg.src = '';
        document.getElementById('miniCover').innerHTML = '<div class="fallback-cover">🎵</div>';
      }
      updatePlayIcons();
      updateFavIcon();
      updateVisualMode();
    }

    function updatePlayIcons() {
      const playSvg = '<polygon points="5 3 19 12 5 21 5 3"/>';
      const pauseSvg = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
      const ic = S.isPlaying ? pauseSvg : playSvg;
      document.getElementById('miniPlayIcon').innerHTML = ic;
      document.getElementById('npPlayIcon').innerHTML = ic;
      const disc = document.getElementById('vinylDisc');
      if (disc) {
        if (S.isPlaying) disc.classList.add('rotating');
        else disc.classList.remove('rotating');
      }
    }

    function updateFavIcon() {
      const isLiked = S.currentSong && S.favs.includes(S.currentSong.file_id);
      const b = document.getElementById('npFavBtn');
      if (isLiked) b.classList.add('active');
      else b.classList.remove('active');
    }

    function updateVisualMode() {
      const disc = document.getElementById('vinylDisc');
      const orb = document.getElementById('orbVisual');
      if (S.playerVisual === 'orb') {
        disc.style.display = 'none';
        orb.style.display = 'flex';
      } else {
        disc.style.display = 'flex';
        orb.style.display = 'none';
      }
    }

    audio.addEventListener('play', () => { S.isPlaying = true; updatePlayIcons(); });
    audio.addEventListener('pause', () => { S.isPlaying = false; updatePlayIcons(); });
    audio.addEventListener('ended', () => {
      if (S.isLoop) { audio.currentTime = 0; audio.play().catch(()=>{}); }
      else { playNext(); }
    });
    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      const cur = audio.currentTime, dur = audio.duration;
      document.getElementById('npSeekSlider').value = (cur / dur) * 100;
      document.getElementById('npCurTime').textContent = formatTime(cur);
      document.getElementById('npDurTime').textContent = formatTime(dur);
      updateActiveLyric(cur);
    });

    function formatTime(sec) {
      const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    document.getElementById('miniPlayBtn').onclick = e => { e.stopPropagation(); togglePlay(); };
    document.getElementById('npPlayBtn').onclick = togglePlay;
    document.getElementById('npNextBtn').onclick = playNext;
    document.getElementById('npPrevBtn').onclick = playPrev;
    document.getElementById('npShuffleBtn').onclick = () => {
      S.isShuffle = !S.isShuffle;
      document.getElementById('npShuffleBtn').classList.toggle('active', S.isShuffle);
      showToast(S.isShuffle ? 'پخش تصادفی فعال شد' : 'پخش تصادفی غیرفعال شد');
    };
    document.getElementById('npLoopBtn').onclick = () => {
      S.isLoop = !S.isLoop;
      document.getElementById('npLoopBtn').classList.toggle('active', S.isLoop);
      showToast(S.isLoop ? 'تکرار قطعه فعال شد' : 'تکرار غیرفعال شد');
    };
    document.getElementById('npSeekSlider').oninput = e => {
      if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration;
    };

    // --- Interactive Drag for Now Playing ---
    const np = document.getElementById('np');
    const player = document.getElementById('player');
    player.onclick = () => { np.classList.add('open'); };
    document.getElementById('npDownBtn').onclick = () => { np.classList.remove('open'); };

    let npStartY = 0, npCurY = 0;
    np.addEventListener('touchstart', e => { npStartY = e.touches[0].clientY; }, { passive: true });
    np.addEventListener('touchmove', e => {
      npCurY = e.touches[0].clientY - npStartY;
      if (npCurY > 0) np.style.transform = 'translateY(' + npCurY + 'px)';
    }, { passive: true });
    np.addEventListener('touchend', () => {
      if (npCurY > 90) np.classList.remove('open');
      np.style.transform = '';
      npCurY = 0;
    });

    // --- Bottom Tabs Management ---
    document.getElementById('bottomTabs').addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      S.activeTab = tab;

      if (tab === 'library') {
        document.getElementById('searchWrap').style.display = 'block';
        document.getElementById('chips').style.display = 'flex';
        fetchSongs(true);
      } else if (tab === 'favorites') {
        document.getElementById('searchWrap').style.display = 'none';
        document.getElementById('chips').style.display = 'none';
        renderFavoritesTab();
      } else if (tab === 'playlists') {
        openPlaylistsSheet();
      } else if (tab === 'queue') {
        openQueueSheet();
      }
    });

    function renderFavoritesTab() {
      const box = document.getElementById('songList');
      box.innerHTML = '';
      const favSongs = S.songs.filter(s => S.favs.includes(s.file_id));
      if (!favSongs.length) {
        document.getElementById('emptyView').style.display = 'block';
        document.getElementById('emptyView').textContent = 'هیچ آهنگی در علاقه‌مندی‌ها نیست';
      } else {
        document.getElementById('emptyView').style.display = 'none';
        renderAppendedSongs(favSongs);
      }
    }

    // --- Queue / Up Next Sheet ---
    function openQueueSheet() {
      const panel = document.getElementById('queueOverlay');
      panel.classList.add('active');
      renderQueueList();
    }
    document.getElementById('queueCloseX').onclick = () => { document.getElementById('queueOverlay').classList.remove('active'); };
    document.getElementById('npQueueBtn').onclick = openQueueSheet;

    function renderQueueList() {
      const qBox = document.getElementById('queueList');
      if (!S.queue.length) {
        qBox.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-muted);">صف پخش خالی است</div>';
        return;
      }
      qBox.innerHTML = S.queue.map((s, idx) => {
        const isCurrent = S.queueIdx === idx;
        return '<div class="sheet-item ' + (isCurrent ? 'playing' : '') + '" data-qidx="' + idx + '">' +
          '<div style="flex:1; min-width:0;">' +
            '<div class="sheet-item-title">' + (s.title || 'Unknown') + '</div>' +
            '<div class="sheet-item-count">' + (s.artist || 'Unknown') + '</div>' +
          '</div>' +
          '<div style="display:flex; gap:6px;">' +
            (idx > 0 ? '<button class="icon-btn q-up" data-qidx="' + idx + '" style="width:28px;height:28px;">▲</button>' : '') +
            (idx < S.queue.length - 1 ? '<button class="icon-btn q-down" data-qidx="' + idx + '" style="width:28px;height:28px;">▼</button>' : '') +
            '<button class="icon-btn q-del" data-qidx="' + idx + '" style="width:28px;height:28px;color:var(--danger);">✕</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    document.getElementById('queueList').addEventListener('click', e => {
      const up = e.target.closest('.q-up');
      const down = e.target.closest('.q-down');
      const del = e.target.closest('.q-del');
      const item = e.target.closest('.sheet-item');

      if (up) {
        e.stopPropagation();
        const i = parseInt(up.dataset.qidx);
        if (i > 0) {
          const tmp = S.queue[i]; S.queue[i] = S.queue[i - 1]; S.queue[i - 1] = tmp;
          if (S.queueIdx === i) S.queueIdx = i - 1;
          else if (S.queueIdx === i - 1) S.queueIdx = i;
          renderQueueList();
        }
        return;
      }
      if (down) {
        e.stopPropagation();
        const i = parseInt(down.dataset.qidx);
        if (i < S.queue.length - 1) {
          const tmp = S.queue[i]; S.queue[i] = S.queue[i + 1]; S.queue[i + 1] = tmp;
          if (S.queueIdx === i) S.queueIdx = i + 1;
          else if (S.queueIdx === i + 1) S.queueIdx = i;
          renderQueueList();
        }
        return;
      }
      if (del) {
        e.stopPropagation();
        const i = parseInt(del.dataset.qidx);
        S.queue.splice(i, 1);
        if (S.queueIdx >= i) S.queueIdx = Math.max(-1, S.queueIdx - 1);
        renderQueueList();
        return;
      }
      if (item) {
        const i = parseInt(item.dataset.qidx);
        if (S.queue[i]) playSong(S.queue[i]);
      }
    });

    document.getElementById('clearQueueBtn').onclick = () => {
      S.queue = S.currentSong ? [S.currentSong] : [];
      S.queueIdx = S.queue.length ? 0 : -1;
      renderQueueList();
      showToast('صف پخش پاک شد');
    };

    // --- Playlists Management ---
    function openPlaylistsSheet() {
      document.getElementById('plOverlay').classList.add('active');
      renderPlaylists();
    }
    document.getElementById('plCloseX').onclick = () => { document.getElementById('plOverlay').classList.remove('active'); };
    document.getElementById('npAddPlBtn').onclick = () => {
      if (!S.currentSong) return;
      openPlaylistsSheet();
    };

    document.getElementById('addPlBtn').onclick = () => {
      const inp = document.getElementById('newPlInput');
      const name = inp.value.trim();
      if (!name) return;
      const newPl = { id: 'pl_' + Date.now(), name, songs: [] };
      S.playlists.push(newPl);
      setStorage('grove_pls', S.playlists);
      inp.value = '';
      renderPlaylists();
      showToast('پلی‌لیست ساخته شد');
    };

    function renderPlaylists() {
      const box = document.getElementById('plList');
      if (!S.playlists.length) {
        box.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-muted);">پلی‌لیستی وجود ندارد</div>';
        return;
      }
      box.innerHTML = S.playlists.map(pl => {
        const inPl = S.currentSong && pl.songs.includes(S.currentSong.file_id);
        const badge = inPl ? '<span class="pl-badge">✓ در این لیست</span>' : '';
        return '<div class="sheet-item" data-plid="' + pl.id + '">' +
          '<div style="flex:1;">' +
            '<div style="display:flex; align-items:center; gap:8px;">' +
              '<span class="sheet-item-title">' + pl.name + '</span>' + badge +
            '</div>' +
            '<div class="sheet-item-count">' + pl.songs.length + ' آهنگ</div>' +
          '</div>' +
          '<button class="icon-btn pl-del-btn" data-plid="' + pl.id + '" style="color:var(--danger);width:32px;height:32px;">' +
            '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
          '</button>' +
        '</div>';
      }).join('');
    }

    document.getElementById('plList').addEventListener('click', e => {
      const delBtn = e.target.closest('.pl-del-btn');
      const item = e.target.closest('.sheet-item');
      if (delBtn) {
        e.stopPropagation();
        const plid = delBtn.dataset.plid;
        const pl = S.playlists.find(x => x.id === plid);
        openConfirm('حذف پلی‌لیست', 'آیا از حذف پلی‌لیست «' + (pl?.name || '') + '» مطمئن هستید؟', () => {
          S.playlists = S.playlists.filter(x => x.id !== plid);
          setStorage('grove_pls', S.playlists);
          renderPlaylists();
          showToast('پلی‌لیست حذف شد');
        });
        return;
      }
      if (item && S.currentSong) {
        const plid = item.dataset.plid;
        const pl = S.playlists.find(x => x.id === plid);
        if (!pl) return;
        if (pl.songs.includes(S.currentSong.file_id)) {
          openConfirm('حذف از پلی‌لیست', 'آهنگ از پلی‌لیست «' + pl.name + '» حذف شود؟', () => {
            pl.songs = pl.songs.filter(x => x !== S.currentSong.file_id);
            setStorage('grove_pls', S.playlists);
            renderPlaylists();
            showToast('از پلی‌لیست حذف شد');
          });
        } else {
          pl.songs.push(S.currentSong.file_id);
          setStorage('grove_pls', S.playlists);
          renderPlaylists();
          showToast('به پلی‌لیست اضافه شد');
        }
      }
    });

    // --- Confirmation Modal ---
    function openConfirm(title, desc, onOk) {
      document.getElementById('confirmTitle').textContent = title;
      document.getElementById('confirmDesc').textContent = desc;
      S.confirmCallback = onOk;
      document.getElementById('confirmOverlay').classList.add('active');
    }
    document.getElementById('confirmCancelBtn').onclick = () => {
      document.getElementById('confirmOverlay').classList.remove('active');
      S.confirmCallback = null;
    };
    document.getElementById('confirmOkBtn').onclick = () => {
      if (S.confirmCallback) S.confirmCallback();
      document.getElementById('confirmOverlay').classList.remove('active');
      S.confirmCallback = null;
    };

    // --- Settings Sheet ---
    document.getElementById('setBtn').onclick = () => {
      document.getElementById('setOverlay').classList.add('active');
      renderSettingsTab('themes');
    };
    document.getElementById('setCloseX').onclick = () => { document.getElementById('setOverlay').classList.remove('active'); };

    document.querySelectorAll('.sheet-tab-item').forEach(b => {
      b.onclick = () => {
        document.querySelectorAll('.sheet-tab-item').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        renderSettingsTab(b.dataset.settab);
      };
    });

    function renderSettingsTab(tab) {
      const box = document.getElementById('setTabContent');
      if (tab === 'themes') {
        const themes = [
          { id: 'violet', name: 'Violet Noir (پیش‌فرض)' },
          { id: 'rose', name: 'Rose Noir' },
          { id: 'ocean', name: 'Deep Ocean' },
          { id: 'forest', name: 'Forest Noir' },
          { id: 'amber', name: 'Amber Gold' },
          { id: 'slate', name: 'Mono Slate' }
        ];
        box.innerHTML = themes.map(t =>
          '<div class="sheet-item theme-item" data-themeid="' + t.id + '">' +
            '<span class="sheet-item-title">' + t.name + '</span>' +
            (S.theme === t.id ? '<span style="color:var(--accent);font-weight:700;">✓ فعال</span>' : '') +
          '</div>'
        ).join('');
      } else if (tab === 'visual') {
        box.innerHTML =
          '<div class="sheet-item vis-item" data-vis="vinyl">' +
            '<span class="sheet-item-title">💿 دیسک گرامافون (چرخشی)</span>' +
            (S.playerVisual === 'vinyl' ? '<span style="color:var(--accent);font-weight:700;">✓ فعال</span>' : '') +
          '</div>' +
          '<div class="sheet-item vis-item" data-vis="orb">' +
            '<span class="sheet-item-title">🔮 گوی ارگانیک (نبض بیس Bass)</span>' +
            (S.playerVisual === 'orb' ? '<span style="color:var(--accent);font-weight:700;">✓ فعال</span>' : '') +
          '</div>';
      } else if (tab === 'options') {
        box.innerHTML =
          '<div class="sheet-item" id="clearCacheBtn">' +
            '<span class="sheet-item-title" style="color:var(--danger);">🗑 پاک کردن کش محلی</span>' +
          '</div>' +
          '<div style="padding:16px; font-size:12px; color:var(--text-muted); text-align:center;">' +
            'Grove Music Bot v5.5 Ultra Engine<br/>مبتنی بر Cloudflare Workers & Telegram WebApp' +
          '</div>';
      }
    }

    document.getElementById('setTabContent').addEventListener('click', e => {
      const th = e.target.closest('.theme-item');
      const vi = e.target.closest('.vis-item');
      const cc = e.target.closest('#clearCacheBtn');
      if (th) {
        const tid = th.dataset.themeid;
        S.theme = tid;
        setStorage('grove_theme', tid);
        if (tid === 'violet') document.documentElement.removeAttribute('data-theme');
        else document.documentElement.setAttribute('data-theme', tid);
        renderSettingsTab('themes');
        showToast('تم تغییر کرد');
      }
      if (vi) {
        const vid = vi.dataset.vis;
        S.playerVisual = vid;
        setStorage('grove_pvis', vid);
        updateVisualMode();
        renderSettingsTab('visual');
        showToast('مدل ویژوال تغییر کرد');
      }
      if (cc) {
        openConfirm('پاک کردن حافظه', 'آیا می‌خواهید تمام علاقه‌مندی‌ها و پلی‌لیست‌های محلی پاک شوند؟', () => {
          try { localStorage.clear(); } catch(e){}
          S.favs = []; S.playlists = [];
          showToast('کش پاک شد');
          renderSettingsTab('options');
        });
      }
    });

    // --- Synced Lyrics System ---
    async function loadLyrics(song) {
      const box = document.getElementById('lyricsBox');
      box.innerHTML = '<div class="lyrics-empty">در حال دریافت متن ترانه...</div>';
      S.lyrics = [];
      S.isLyricsSynced = false;

      try {
        const r = await fetch('/api/app/lyrics?artist=' + encodeURIComponent(song.artist) + '&title=' + encodeURIComponent(song.title));
        const d = await r.json();
        if (d.notFound || !d.lyrics) {
          box.innerHTML = '<div class="lyrics-empty">متنی پیدا نشد</div>';
          return;
        }

        if (d.synced) {
          S.isLyricsSynced = true;
          S.lyrics = parseLRC(d.lyrics);
          renderLyricsHTML();
        } else {
          S.isLyricsSynced = false;
          const clean = d.lyrics.split('\\n').map(l => '<div class="lyric-line">' + (l || '&nbsp;') + '</div>').join('');
          box.innerHTML = clean;
        }
      } catch (e) {
        box.innerHTML = '<div class="lyrics-empty">متنی پیدا نشد</div>';
      }
    }

    function parseLRC(lrc) {
      const lines = lrc.split('\\n');
      const out = [];
      const timeRegex = /\\\[(\\d{2}):(\\d{2})(?:\\.(\\d{2,3}))?\\\]/;
      for (const line of lines) {
        const m = timeRegex.exec(line);
        if (m) {
          const sec = parseInt(m[1]) * 60 + parseInt(m[2]) + (m[3] ? parseFloat('0.' + m[3]) : 0);
          const txt = line.replace(timeRegex, '').trim();
          out.push({ time: sec, text: txt });
        }
      }
      return out;
    }

    function renderLyricsHTML() {
      const box = document.getElementById('lyricsBox');
      box.innerHTML = S.lyrics.map((l, i) =>
        '<div class="lyric-line" data-idx="' + i + '" data-time="' + l.time + '">' + (l.text || '♪') + '</div>'
      ).join('');
    }

    function updateActiveLyric(curTime) {
      if (!S.isLyricsSynced || !S.lyrics.length) return;
      let activeIdx = -1;
      for (let i = 0; i < S.lyrics.length; i++) {
        if (curTime >= S.lyrics[i].time) activeIdx = i;
        else break;
      }
      if (activeIdx !== S.activeLyricIdx && activeIdx >= 0) {
        S.activeLyricIdx = activeIdx;
        const lines = document.querySelectorAll('.lyric-line');
        lines.forEach(l => l.classList.remove('active'));
        const activeLine = lines[activeIdx];
        if (activeLine) {
          activeLine.classList.add('active');
          activeLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }

    document.getElementById('lyricsBox').addEventListener('click', e => {
      const line = e.target.closest('.lyric-line');
      if (line && line.dataset.time) {
        audio.currentTime = parseFloat(line.dataset.time);
      }
    });

    document.getElementById('npLyricsBtn').onclick = () => { document.getElementById('lyricsScreen').classList.add('open'); };
    document.getElementById('closeLyricsBtn').onclick = () => { document.getElementById('lyricsScreen').classList.remove('open'); };

    // --- In-App Rhythm Game Engine ---
    let gameLoopId = null, gameScore = 0, gameCombo = 0, gameNotes = [];
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    function startRhythmGame() {
      document.getElementById('gameScreen').classList.add('open');
      initAudioContext();
      resizeGameCanvas();
      gameScore = 0;
      gameCombo = 0;
      gameNotes = [];
      updateGameUI();
      gameLoopId = requestAnimationFrame(gameLoop);
    }

    function resizeGameCanvas() {
      canvas.width = canvas.clientWidth * (window.devicePixelRatio || 1);
      canvas.height = canvas.clientHeight * (window.devicePixelRatio || 1);
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    }

    function gameLoop() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Draw 4 lanes
      const laneW = w / 4;
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(i * laneW, 0);
        ctx.lineTo(i * laneW, h);
        ctx.stroke();
      }

      // Hit Target Line
      const targetY = h - 60;
      ctx.strokeStyle = 'rgba(168,85,247,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, targetY);
      ctx.lineTo(w, targetY);
      ctx.stroke();

      // Real-time Bass Detection
      if (analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray);
        const bassVal = dataArray[2] || 0;
        if (bassVal > 195 && Math.random() < 0.28) {
          const lane = Math.floor(Math.random() * 4);
          if (!gameNotes.some(n => n.lane === lane && n.y < 80)) {
            gameNotes.push({ lane, y: 0, speed: 4.5 });
          }
        }
      }

      // Update & Render Notes
      for (let i = gameNotes.length - 1; i >= 0; i--) {
        const n = gameNotes[i];
        n.y += n.speed;
        const nx = n.lane * laneW + (laneW - 48) / 2;
        ctx.fillStyle = '#a855f7';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(nx, n.y, 48, 18, 8);
        else ctx.rect(nx, n.y, 48, 18);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Missed note
        if (n.y > h) {
          gameNotes.splice(i, 1);
          gameCombo = 0;
          updateGameUI();
        }
      }

      gameLoopId = requestAnimationFrame(gameLoop);
    }

    function hitLane(lane) {
      const targetY = canvas.clientHeight - 60;
      let hit = false;
      for (let i = 0; i < gameNotes.length; i++) {
        const n = gameNotes[i];
        if (n.lane === lane && Math.abs(n.y - targetY) < 45) {
          hit = true;
          const diff = Math.abs(n.y - targetY);
          const points = diff < 20 ? 100 : 60;
          gameScore += points;
          gameCombo++;
          gameNotes.splice(i, 1);
          updateGameUI();
          break;
        }
      }
      if (!hit) {
        gameCombo = 0;
        updateGameUI();
      }
    }

    function updateGameUI() {
      document.getElementById('gameScoreText').textContent = gameScore;
      document.getElementById('gameComboText').textContent = 'COMBO ' + gameCombo;
    }

    document.querySelectorAll('.game-lane-btn').forEach(b => {
      b.onclick = () => hitLane(parseInt(b.dataset.lane));
    });

    document.getElementById('npGameBtn').onclick = startRhythmGame;
    document.getElementById('exitGameBtn').onclick = () => {
      cancelAnimationFrame(gameLoopId);
      document.getElementById('gameScreen').classList.remove('open');
    };
    document.getElementById('pauseGameBtn').onclick = () => {
      cancelAnimationFrame(gameLoopId);
      audio.pause();
      openConfirm('توقف بازی', 'آیا می‌خواهید از بازی خارج شوید؟', () => {
        document.getElementById('gameScreen').classList.remove('open');
      });
    };

    // --- Search & Genre Chips Events ---
    document.getElementById('chips').onclick = e => {
      const c = e.target.closest('.chip');
      if (c) {
        document.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
        c.classList.add('active');
        S.genre = c.dataset.genre;
        fetchSongs(true);
      }
    };

    let searchTimeout = null;
    document.getElementById('searchInput').oninput = e => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        S.query = e.target.value.trim();
        fetchSongs(true);
      }, 350);
    };

    // --- Initial Load ---
    fetchSongs();
  </script>
</body>
</html>`;
}

export default {
  async fetch(req, env) {
    await ensureSchema(env);
    const url = new URL(req.url);

    if (url.pathname === '/app' || url.pathname.startsWith('/audio/') || url.pathname.startsWith('/api/app/')) {
      return handleMiniApp(req, env);
    }

    if (req.method !== 'POST') {
      return new Response('Grove Music Bot v5.5 Running.', { status: 200 });
    }

    try {
      const u = await req.json();
      const origin = url.origin;
      if (u.message) {
        const m = u.message;
        if (m.audio) await handleAudioMessage(m, origin, env);
        else if (m.text) await handleTextCommand(m, origin, env);
      } else if (u.callback_query) {
        await handleCallbackQuery(u.callback_query, origin, env);
      }
      return new Response('OK');
    } catch (e) {
      return new Response('OK');
    }
  },

  async scheduled(event, env) {
    await ensureSchema(env);
    const now = Math.floor(Date.now() / 1000);
    const { results } = await env.MY_DB.prepare('SELECT id, data FROM schedules WHERE target_time <= ?').bind(now).all();
    for (const row of (results || [])) {
      try {
        const postData = JSON.parse(row.data);
        await publishPending(postData, env);
        await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run();
      } catch (e) {}
    }
  }
};
