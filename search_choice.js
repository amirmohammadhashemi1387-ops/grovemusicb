// Grove search-choice feature:
//   admin audio/video (sent or forwarded) -> «پست در کانال / جستجوی آهنگ»
//     (admin-only, per Lyc; non-admin media keeps the previous flow)
//   text name / inline search (.trk/.alb/.ply/.art) -> all users,
//     behind the membership gate (admins exempt) + search cooldown.
//
// Split of responsibilities (Lyc's architecture):
//   Cloudflare Worker (this file): Telegram buttons, channel-post replay,
//     mini-app flow untouched, result buttons, sending the chosen file.
//   Altare sandbox backend (https://dl.grovemusic.kdns.fr): recognition,
//     search across Spotify / YouTube Music / SoundCloud, exact download.
//
// Whole feature is behind the D1 settings flag `search_choice_enabled`.
// Missing / '0' / any error reading it = previous behaviour exactly.
// Callbacks for already-sent buttons still finish gracefully if the flag
// is later turned off (no new choice messages are created then).
//
// Download contract: only by result_id + the exact snapshot that was
// shown on the button. Never re-search by name at download time. A 409
// (track_mismatch / no_exact_match) sends nothing.

const FLAG_KEY = 'search_choice_enabled';
const DRAFT_TTL_MS = 30 * 60 * 1000;
const RESULTS_TTL_MS = 30 * 60 * 1000;
const SEARCH_COOLDOWN_MS = 20 * 1000; // non-admins only
const RESULTS_PAGE_SIZE = 8;
const SEARCH_LIMIT = 24;
const DEFAULT_BACKEND_URL = 'https://dl.grovemusic.kdns.fr';

const SOURCE_LABEL = {
  spotify: '🟢 Spotify',
  ytmusic: '🔴 YouTube Music',
  soundcloud: '🟠 SoundCloud'
};


// Feature texts follow the user's bot language (getUserLang).
const STR = {
  fa: {
    post_channel: '📣 پست در کانال', search: '🔍 جستجوی آهنگ',
    add_miniapp: '➕ افزودن به مینی‌اپ', prev_page: '⬅️ قبلی', next_page: 'بعدی ➡️',
    got_video: '🎬 ویدیو دریافت شد. چیکار کنم؟',
    got_audio: '🎵 فایل صوتی دریافت شد. چیکار کنم؟',
    not_configured: '⚠️ بخش جستجو هنوز پیکربندی نشده.',
    recognizing: '🔍 در حال شناسایی آهنگ…',
    recognize_failed: '⚠️ شناسایی آهنگ انجام نشد؛ سرویس شناسایی جواب نداد.',
    not_found: '❌ آهنگ شناسایی نشد.',
    identified_no_results: (a, t) => '🎵 شناسایی شد: <b>' + a + ' - ' + t + '</b>\nولی توی منابع نتیجه‌ای پیدا نشد.',
    results_header: (a, t) => '🎵 شناسایی شد: <b>' + a + ' - ' + t + '</b>\nدقیق‌ترین نتیجه‌ها از هر سه منبع؛ روی هرکدوم بزنی دقیقاً همون فایل فرستاده می‌شه:',
    expired: '⏳ این دکمه‌ها منقضی شدن؛ فایل رو دوباره بفرست.',
    downloading: '⬇️ در حال دانلود نسخه دقیق…',
    dl_no_exact: '❌ نسخه دقیق این آهنگ پیدا نشد؛ فایلی فرستاده نشد. یکی از نتیجه‌های دیگه رو امتحان کن.',
    dl_unavailable: '⚠️ این نسخه از منبعش در دسترس نیست و نسخه دقیق دیگه‌ای هم پیدا نشد؛ یکی از نتیجه‌های دیگه رو امتحان کن.',
    dl_no_service: '⚠️ دانلود انجام نشد؛ سرویس دانلود جواب نداد.',
    dl_done: '✅ دانلود شد؛ فایل توی چت خصوصی رباته.',
    not_yours: '⛔️ این دکمه مال کاربر دیگه‌ایه.',
    join_first: '⛔️ اول عضو کانال شو.',
    cooldown: w => '⏳ چند ثانیه صبر کن؛ ' + w + ' ثانیه دیگه دوباره امتحان کن.',
    already_done: '⏳ این انتخاب قبلاً انجام شده یا منقضی شده.',
    preparing: 'در حال آماده‌سازی…', search_started: '🔍 جستجو شروع شد…',
    menu_prompt: q => '🔍 برای «<b>' + q + '</b>» چی بگردم؟',
    search_track: 'جستجوی ترک 🎧', search_album: 'جستجوی آلبوم 💿',
    search_playlist: 'جستجوی پلی‌لیست 📁', search_artist: 'جستجوی خواننده 👤',
    prompt_name: '🔍 اسم آهنگ، آلبوم، پلی‌لیست یا خواننده رو بفرست:',
    searching: '🔍 در حال جستجو…', no_results: '❌ نتیجه‌ای پیدا نشد.',
    tracks_header: q => '🎵 نتیجه‌ها برای «<b>' + q + '</b>»؛ روی هرکدوم بزنی دقیقاً همون فایل فرستاده می‌شه:',
    albums_header: q => '💿 آلبوم‌های «<b>' + q + '</b>»:',
    artists_header: q => '👤 خواننده‌های «<b>' + q + '</b>»:',
    playlists_header: q => '📁 پلی‌لیست‌های «<b>' + q + '</b>»:',
    collection_header: n => '🎵 آهنگ‌های «<b>' + n + '</b>»؛ روی هرکدوم بزنی دقیقاً همون فایل فرستاده می‌شه:',
    download_btn: '⬇️ دانلود', open_tracks: '🎵 دیدن آهنگ‌ها',
    join_pm: '📢 اول عضو کانال شو', type_to_search: '🔍 اسم رو بنویس…',
    track_label: 'ترک', play_mini: '🟣 پخش در مینی‌پلیر',
    album_label: 'آلبوم', playlist_label: 'پلی‌لیست', artist_label: 'خواننده',
    owner_label: 'سازنده', date_label: 'تاریخ انتشار',
    total_tracks: n => 'مجموع آهنگ‌ها: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ در حال ارسال آهنگ‌ها… ' + d + '/' + t,
    get_all_done: (ok, f) => '✅ ' + ok + ' آهنگ ارسال شد' + (f ? '؛ ' + f + ' آهنگ نسخه دقیقش پیدا نشد و ارسال نشد.' : '.'),
    zip_preparing: '🗜 در حال ساخت فایل ZIP…',
    zip_failed: '⚠️ ساخت ZIP انجام نشد؛ GET ALL رو امتحان کن.',
    zip_too_large: '⚠️ حجم ZIP از حد تلگرام بیشتر شد؛ GET ALL رو امتحان کن.',
    open_failed: '⚠️ لیست آهنگ‌ها گرفته نشد؛ دوباره امتحان کن.',
    error: '⚠️ خطا پیش اومد.'
  },
  en: {
    post_channel: '📣 Post to channel', search: '🔍 Search song',
    add_miniapp: '➕ Add to mini app', prev_page: '⬅️ Previous', next_page: 'Next ➡️',
    got_video: '🎬 Video received. What should I do?',
    got_audio: '🎵 Audio received. What should I do?',
    not_configured: '⚠️ Search is not configured yet.',
    recognizing: '🔍 Identifying the song…',
    recognize_failed: '⚠️ Identification failed; the recognition service did not respond.',
    not_found: '❌ Song not identified.',
    identified_no_results: (a, t) => '🎵 Identified: <b>' + a + ' - ' + t + '</b>\nBut no results were found in the sources.',
    results_header: (a, t) => '🎵 Identified: <b>' + a + ' - ' + t + '</b>\nMost exact results from all three sources; tap one and exactly that file will be sent:',
    expired: '⏳ These buttons expired; send the file again.',
    downloading: '⬇️ Downloading the exact version…',
    dl_no_exact: '❌ The exact version of this song was not found; no file was sent. Try another result.',
    dl_unavailable: '⚠️ This version is unavailable from its source and no other exact copy was found; try another result.',
    dl_no_service: '⚠️ Download failed; the download service did not respond.',
    dl_done: '✅ Downloaded; the file is in your private chat with the bot.',
    not_yours: '⛔️ This button belongs to another user.',
    join_first: '⛔️ Join the channel first.',
    cooldown: w => '⏳ Please wait; try again in ' + w + ' seconds.',
    already_done: '⏳ This choice was already made or has expired.',
    preparing: 'Preparing…', search_started: '🔍 Search started…',
    menu_prompt: q => '🔍 What should I search for «<b>' + q + '</b>»?',
    search_track: 'Search track 🎧', search_album: 'Search album 💿',
    search_playlist: 'Search playlist 📁', search_artist: 'Search artist 👤',
    prompt_name: '🔍 Send a track, album, playlist or artist name:',
    searching: '🔍 Searching…', no_results: '❌ No results found.',
    tracks_header: q => '🎵 Results for «<b>' + q + '</b>»; tap one and exactly that file will be sent:',
    albums_header: q => '💿 Albums for «<b>' + q + '</b>»:',
    artists_header: q => '👤 Artists for «<b>' + q + '</b>»:',
    playlists_header: q => '📁 Playlists for «<b>' + q + '</b>»:',
    collection_header: n => '🎵 Tracks of «<b>' + n + '</b>»; tap one and exactly that file will be sent:',
    download_btn: '⬇️ Download', open_tracks: '🎵 View tracks',
    join_pm: '📢 Join the channel first', type_to_search: '🔍 Type a name…',
    track_label: 'Track', play_mini: '🟣 Play in Mini Player',
    album_label: 'Album', playlist_label: 'Playlist', artist_label: 'Artist',
    owner_label: 'Owner', date_label: 'Date',
    total_tracks: n => 'Total tracks: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ Sending tracks… ' + d + '/' + t,
    get_all_done: (ok, f) => '✅ Sent ' + ok + ' track(s)' + (f ? '; ' + f + ' had no exact copy and were not sent.' : '.'),
    zip_preparing: '🗜 Preparing ZIP file…',
    zip_failed: '⚠️ ZIP failed; try GET ALL.',
    zip_too_large: '⚠️ ZIP is larger than Telegram allows; try GET ALL.',
    open_failed: '⚠️ Could not load the track list; try again.',
    error: '⚠️ Something went wrong.'
  },
  ru: {
    post_channel: '📣 Опубликовать в канале', search: '🔍 Найти песню',
    add_miniapp: '➕ Добавить в мини-приложение', prev_page: '⬅️ Назад', next_page: 'Вперёд ➡️',
    got_video: '🎬 Видео получено. Что сделать?',
    got_audio: '🎵 Аудио получено. Что сделать?',
    not_configured: '⚠️ Поиск ещё не настроен.',
    recognizing: '🔍 Распознаю песню…',
    recognize_failed: '⚠️ Не удалось распознать; сервис не ответил.',
    not_found: '❌ Песня не распознана.',
    identified_no_results: (a, t) => '🎵 Распознано: <b>' + a + ' - ' + t + '</b>\nНо в источниках ничего не нашлось.',
    results_header: (a, t) => '🎵 Распознано: <b>' + a + ' - ' + t + '</b>\nСамые точные результаты из всех трёх источников; нажмите — придёт именно этот файл:',
    expired: '⏳ Кнопки истекли; отправьте файл ещё раз.',
    downloading: '⬇️ Скачиваю точную версию…',
    dl_no_exact: '❌ Точная версия не найдена; файл не отправлен. Попробуйте другой результат.',
    dl_unavailable: '⚠️ Эта версия недоступна в источнике, другой точной копии нет; попробуйте другой результат.',
    dl_no_service: '⚠️ Скачивание не удалось; сервис не ответил.',
    dl_done: '✅ Скачано; файл в личном чате с ботом.',
    not_yours: '⛔️ Эта кнопка другого пользователя.',
    join_first: '⛔️ Сначала вступите в канал.',
    cooldown: w => '⏳ Подождите; попробуйте через ' + w + ' с.',
    already_done: '⏳ Выбор уже сделан или истёк.',
    preparing: 'Подготовка…', search_started: '🔍 Поиск начался…',
    menu_prompt: q => '🔍 Что искать по «<b>' + q + '</b>»?',
    search_track: 'Найти трек 🎧', search_album: 'Найти альбом 💿',
    search_playlist: 'Найти плейлист 📁', search_artist: 'Найти исполнителя 👤',
    prompt_name: '🔍 Отправьте название трека, альбома, плейлиста или исполнителя:',
    searching: '🔍 Ищу…', no_results: '❌ Ничего не найдено.',
    tracks_header: q => '🎵 Результаты для «<b>' + q + '</b>»; нажмите — придёт именно этот файл:',
    albums_header: q => '💿 Альбомы для «<b>' + q + '</b>»:',
    artists_header: q => '👤 Исполнители для «<b>' + q + '</b>»:',
    playlists_header: q => '📁 Плейлисты для «<b>' + q + '</b>»:',
    collection_header: n => '🎵 Треки «<b>' + n + '</b>»; нажмите — придёт именно этот файл:',
    download_btn: '⬇️ Скачать', open_tracks: '🎵 Показать треки',
    join_pm: '📢 Сначала вступите в канал', type_to_search: '🔍 Введите название…',
    track_label: 'Трек', play_mini: '🟣 Слушать в Mini Player',
    album_label: 'Альбом', playlist_label: 'Плейлист', artist_label: 'Исполнитель',
    owner_label: 'Владелец', date_label: 'Дата',
    total_tracks: n => 'Всего треков: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ Отправляю треки… ' + d + '/' + t,
    get_all_done: (ok, f) => '✅ Отправлено треков: ' + ok + (f ? '; без точной копии и не отправлено: ' + f + '.' : '.'),
    zip_preparing: '🗜 Готовлю ZIP…',
    zip_failed: '⚠️ ZIP не удалось; попробуйте GET ALL.',
    zip_too_large: '⚠️ ZIP больше лимита Telegram; попробуйте GET ALL.',
    open_failed: '⚠️ Не удалось загрузить список треков; попробуйте ещё раз.',
    error: '⚠️ Что-то пошло не так.'
  },
  ar: {
    post_channel: '📣 نشر في القناة', search: '🔍 بحث عن الأغنية',
    add_miniapp: '➕ إضافة إلى التطبيق المصغّر', prev_page: '⬅️ السابق', next_page: 'التالي ➡️',
    got_video: '🎬 تم استلام الفيديو. ماذا أفعل؟',
    got_audio: '🎵 تم استلام الصوت. ماذا أفعل؟',
    not_configured: '⚠️ البحث غير مُهيأ بعد.',
    recognizing: '🔍 جارٍ التعرف على الأغنية…',
    recognize_failed: '⚠️ فشل التعرف؛ خدمة التعرف لم تستجب.',
    not_found: '❌ لم يتم التعرف على الأغنية.',
    identified_no_results: (a, t) => '🎵 تم التعرف: <b>' + a + ' - ' + t + '</b>\nلكن لم توجد نتائج في المصادر.',
    results_header: (a, t) => '🎵 تم التعرف: <b>' + a + ' - ' + t + '</b>\nأدق النتائج من المصادر الثلاثة؛ اضغط وسيصلك هذا الملف بالضبط:',
    expired: '⏳ انتهت صلاحية الأزرار؛ أرسل الملف مجدداً.',
    downloading: '⬇️ جارٍ تنزيل النسخة الدقيقة…',
    dl_no_exact: '❌ لم توجد النسخة الدقيقة؛ لم يُرسل أي ملف. جرّب نتيجة أخرى.',
    dl_unavailable: '⚠️ هذه النسخة غير متاحة من مصدرها ولا توجد نسخة دقيقة أخرى؛ جرّب نتيجة أخرى.',
    dl_no_service: '⚠️ فشل التنزيل؛ خدمة التنزيل لم تستجب.',
    dl_done: '✅ تم التنزيل؛ الملف في محادثتك الخاصة مع البوت.',
    not_yours: '⛔️ هذا الزر لمستخدم آخر.',
    join_first: '⛔️ انضم إلى القناة أولاً.',
    cooldown: w => '⏳ انتظر قليلاً؛ حاول بعد ' + w + ' ثانية.',
    already_done: '⏳ تم هذا الاختيار أو انتهت صلاحيته.',
    preparing: 'جارٍ التحضير…', search_started: '🔍 بدأ البحث…',
    menu_prompt: q => '🔍 ماذا أبحث عن «<b>' + q + '</b>»؟',
    search_track: 'بحث عن مقطع 🎧', search_album: 'بحث عن ألبوم 💿',
    search_playlist: 'بحث عن قائمة 📁', search_artist: 'بحث عن فنان 👤',
    prompt_name: '🔍 أرسل اسم مقطع أو ألبوم أو قائمة أو فنان:',
    searching: '🔍 جارٍ البحث…', no_results: '❌ لم توجد نتائج.',
    tracks_header: q => '🎵 نتائج «<b>' + q + '</b>»؛ اضغط وسيصلك هذا الملف بالضبط:',
    albums_header: q => '💿 ألبومات «<b>' + q + '</b>»:',
    artists_header: q => '👤 فنانون «<b>' + q + '</b>»:',
    playlists_header: q => '📁 قوائم «<b>' + q + '</b>»:',
    collection_header: n => '🎵 مقاطع «<b>' + n + '</b>»؛ اضغط وسيصلك هذا الملف بالضبط:',
    download_btn: '⬇️ تنزيل', open_tracks: '🎵 عرض المقاطع',
    join_pm: '📢 انضم إلى القناة أولاً', type_to_search: '🔍 اكتب اسماً…',
    track_label: 'المقطع', play_mini: '🟣 التشغيل في Mini Player',
    album_label: 'الألبوم', playlist_label: 'القائمة', artist_label: 'الفنان',
    owner_label: 'المالك', date_label: 'التاريخ',
    total_tracks: n => 'مجموع المقاطع: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ جارٍ إرسال المقاطع… ' + d + '/' + t,
    get_all_done: (ok, f) => '✅ تم إرسال ' + ok + ' مقطع' + (f ? '؛ ' + f + ' لم توجد نسختها الدقيقة ولم تُرسل.' : '.'),
    zip_preparing: '🗜 جارٍ تجهيز ملف ZIP…',
    zip_failed: '⚠️ فشل ZIP؛ جرّب GET ALL.',
    zip_too_large: '⚠️ حجم ZIP أكبر من حد تيليغرام؛ جرّب GET ALL.',
    open_failed: '⚠️ تعذر تحميل قائمة المقاطع؛ حاول مجدداً.',
    error: '⚠️ حدث خطأ.'
  }
};
const str = lang => STR[lang] || STR.en;

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Small stable hash for cache keys (result_id may contain ':'/'/' etc.).
export function hashKey(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

function fmtDuration(durationMs) {
  const sec = Math.round(Number(durationMs || 0) / 1000);
  if (!sec) return '';
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

// DeezLoad style: 0:01:32 (always h:mm:ss when known).
function fmtDurationHms(durationMs) {
  const sec = Math.round(Number(durationMs || 0) / 1000);
  if (!sec) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h + ':' + String(m).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
}

const COLLECTION_CAP = 30; // GET ALL / ZIP track cap

export function createSearchChoice(deps) {
  const {
    tgApi, tgApiForm, btn, escapeHtml, isAdminUser,
    getState, setState, clearState, signAudioStreamToken,
    handleAudioMessage, handleMySongsIncomingAudio,
    checkMembership, sendForceJoin, getUserLang, T, buildMiniAppUrl,
    saveSongToIndex
  } = deps;
  const fetchFn = deps.fetchFn || ((...args) => fetch(...args));
  const now = deps.now || (() => Date.now());

  async function langOf(chatId, env, stored) {
    try {
      const l = getUserLang ? await getUserLang(chatId, env) : null;
      if (l && STR[l]) return l;
    } catch (e) { /* fall through */ }
    return (stored && STR[stored]) ? stored : 'fa';
  }

  // ---- D1 settings helpers -------------------------------------------------
  async function settingGet(env, key) {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?')
      .bind(key).first();
    return row ? row.value : null;
  }
  async function settingSet(env, key, value) {
    await env.MY_DB.prepare(
      'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
    ).bind(key, value).run();
  }
  async function settingDelete(env, key) {
    try {
      await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind(key).run();
    } catch (e) { /* cleanup only */ }
  }
  // Atomic-ish compare-and-swap on the stored JSON string.
  async function settingCas(env, key, oldValue, newValue) {
    const res = await env.MY_DB.prepare(
      'UPDATE settings SET value=? WHERE key=? AND value=?'
    ).bind(newValue, key, oldValue).run();
    const changes = res && res.meta ? Number(res.meta.changes || 0) : 0;
    return changes > 0;
  }

  async function flagEnabled(env) {
    try {
      const v = await settingGet(env, FLAG_KEY);
      return v === '1' || v === 'true';
    } catch (e) {
      return false;
    }
  }

  // Existing membership rule: admins exempt, everyone else must be a
  // channel member. Missing dep / error = not a member (fail closed,
  // same as checkMembership itself).
  async function membershipOk(userId, env) {
    if (isAdminUser(userId)) return true;
    if (!checkMembership) return false;
    try { return !!(await checkMembership(userId, env)); }
    catch (e) { return false; }
  }

  function backendConfig(env) {
    const url = String((env && env.DOWNLOADER_API_URL) || DEFAULT_BACKEND_URL)
      .replace(/\/+$/, '');
    const key = String((env && env.DOWNLOADER_API_KEY) || '');
    return { url, key };
  }

  async function backendPost(env, path, payload, timeoutMs) {
    const { url, key } = backendConfig(env);
    const init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': key },
      body: JSON.stringify(payload)
    };
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
      init.signal = AbortSignal.timeout(timeoutMs || 60000);
    }
    return fetchFn(url + path, init);
  }

  // ---- Draft lifecycle -----------------------------------------------------
  async function loadDraft(env, draftId) {
    const raw = await settingGet(env, 'sc_draft_' + draftId);
    if (!raw) return null;
    let draft;
    try { draft = JSON.parse(raw); } catch (e) { return null; }
    return { raw, draft };
  }

  // Transition draft status; returns claimed draft or null (double-tap /
  // expired / wrong state). `from` lists acceptable current statuses.
  async function claimDraft(env, draftId, from, to) {
    const loaded = await loadDraft(env, draftId);
    if (!loaded) return null;
    const { raw, draft } = loaded;
    if (now() - Number(draft.createdAt || 0) > DRAFT_TTL_MS) {
      await settingDelete(env, 'sc_draft_' + draftId);
      return null;
    }
    if (!from.includes(draft.status)) return null;
    const next = Object.assign({}, draft, { status: to });
    const ok = await settingCas(env, 'sc_draft_' + draftId, raw, JSON.stringify(next));
    return ok ? next : null;
  }

  async function resetDraftPending(env, draftId) {
    const loaded = await loadDraft(env, draftId);
    if (!loaded) return false;
    if (now() - Number(loaded.draft.createdAt || 0) > DRAFT_TTL_MS) return false;
    const next = Object.assign({}, loaded.draft, { status: 'pending' });
    return settingCas(env, 'sc_draft_' + draftId, loaded.raw, JSON.stringify(next));
  }

  function primaryButton(draftId, isAdmin, kind, lang) {
    const L = str(lang);
    if (isAdmin) {
      return btn(L.post_channel, { callback_data: 'sc:post:' + draftId }, 'primary');
    }
    return null; // non-admin: no post/mini-app question, search only
  }

  function choiceKeyboard(draftId, isAdmin, kind, lang, withMiniApp) {
    const row = [];
    const primary = primaryButton(draftId, isAdmin, kind, lang);
    if (primary) row.push(primary);
    row.push(btn(str(lang).search, { callback_data: 'sc:search:' + draftId }, 'success'));
    const rows = [row];
    if (withMiniApp) {
      rows.push([btn(str(lang).add_miniapp,
        { callback_data: 'sc:mini:' + draftId }, 'primary')]);
    }
    return { inline_keyboard: rows };
  }

  // ---- Intercept: audio/video -------------------------------------------
  // Admin: post/search choice buttons («این قابلیت فقط برای ادمینه»).
  // Non-admin member: NO question — straight into recognize -> results
  // -> download («کاربر ها هم میتونن با فرستادن ویدیو یا موسیقی اون رو
  // دریافت کنن، فقط ازشون سوال نمیشه»). Non-member: force-join.
  // Returns true when taken over. Flag off / active consuming state
  // (mysongs_upload/playlist/version/...) / error -> false, previous
  // behaviour unchanged. Leftover sc_awaiting_query never blocks media:
  // cleared first. Forwarded channel media treated like direct media.
  async function maybeInterceptMedia(m, origin, env, senderIsAdmin) {
    try {
      if (!m || !m.chat) return false;
      const kind = m.audio ? 'audio' : (m.video || m.video_note) ? 'video' : null;
      if (!kind) return false;
      if (!(await flagEnabled(env))) {
        if (senderIsAdmin) console.error('search_choice admin intercept fallthrough: flag_off');
        return false;
      }
      const state = await getState(m.chat.id, env);
      const stateType = state && state.state_type ? String(state.state_type) : '';
      // Admin ALWAYS gets post/search choice (Lyc: bot must ask, never
      // direct-post). Only explicitly-started version/playlist_add flows
      // consume admin media. Any other leftover state (waiting_for_song_
      // for_video, bug_report, sc_awaiting_query, ...) is stale for media
      // and must not silently block the choice; clear it. mysongs_upload
      // stays alive and gets an extra mini-app button on the choice.
      const explicitFlow = stateType === 'version' || stateType === 'playlist_add';
      if (explicitFlow) {
        if (senderIsAdmin) {
          console.error('search_choice admin intercept fallthrough: state_type=' + stateType);
        }
        return false;
      }
      if (stateType && stateType !== 'sc_awaiting_query'
          && !(senderIsAdmin && stateType === 'mysongs_upload')) {
        if (!senderIsAdmin) return false; // consuming flow (mysongs/...)
        // admin stale state: fall through to clear + choice below
        if (clearState) {
          try { await clearState(m.chat.id, env); } catch (e) {}
        }
      } else if (stateType === 'sc_awaiting_query' && clearState) {
        try { await clearState(m.chat.id, env); } catch (e) {}
      }
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      if (!senderIsAdmin) {
        if (!(await membershipOk(senderId, env))) {
          if (sendForceJoin) await sendForceJoin(m.chat.id, env);
          return true;
        }
        const last = Number(await settingGet(env, 'sc_cool_' + senderId).catch(() => null) || 0);
        if (now() - last < SEARCH_COOLDOWN_MS) {
          const wait = Math.ceil((SEARCH_COOLDOWN_MS - (now() - last)) / 1000);
          const lang = await langOf(m.chat.id, env);
          await tgApi('sendMessage', {
            chat_id: m.chat.id, text: str(lang).cooldown(wait),
            reply_to_message_id: m.message_id || undefined
          }, env);
          return true;
        }
      }

      const media = m.audio || m.video || m.video_note;
      const draftId = newId();
      const draft = {
        userId: senderId,
        adminId: senderId, // kept for drafts/sessions stored by older code
        isAdmin: !!senderIsAdmin,
        chatId: m.chat.id,
        kind,
        fileId: media.file_id,
        fileUniqueId: media.file_unique_id || '',
        messageId: m.message_id || null,
        caption: m.caption || '',
        date: m.date || null,
        forward_date: m.forward_date || null,
        forward_origin: m.forward_origin || null,
        from: m.from || null,
        chat: m.chat,
        audio: m.audio ? {
          file_id: m.audio.file_id,
          file_unique_id: m.audio.file_unique_id || '',
          title: m.audio.title || '',
          performer: m.audio.performer || '',
          duration: m.audio.duration || null,
          file_name: m.audio.file_name || '',
          mime_type: m.audio.mime_type || ''
        } : null,
        video: kind === 'video' ? {
          file_id: media.file_id,
          file_unique_id: media.file_unique_id || '',
          duration: media.duration || null,
          file_name: media.file_name || '',
          mime_type: media.mime_type || ''
        } : null,
        lang: await langOf(m.chat.id, env),
        createdAt: now(),
        status: senderIsAdmin ? 'pending' : 'search'
      };
      await settingSet(env, 'sc_draft_' + draftId, JSON.stringify(draft));
      if (!senderIsAdmin) {
        try { await settingSet(env, 'sc_cool_' + senderId, String(now())); } catch (e) {}
        await doSearch(draft, draftId, origin, env);
        return true;
      }
      await tgApi('sendMessage', {
        chat_id: m.chat.id,
        text: kind === 'video' ? str(draft.lang).got_video : str(draft.lang).got_audio,
        reply_to_message_id: m.message_id || undefined,
        reply_markup: choiceKeyboard(draftId, !!senderIsAdmin, kind, draft.lang,
          stateType === 'mysongs_upload' && kind === 'audio')
      }, env);
      return true;
    } catch (e) {
      console.error('search_choice intercept error:', e && e.message ? e.message : e);
      return false;
    }
  }

  // ---- Primary button: replay existing path unchanged ----------------------
  // admin audio -> handleAudioMessage (channel post flow)
  // admin video -> waiting_for_song_for_video state + message
  // user audio  -> handleMySongsIncomingAudio (mini-app addition,
  //                incl. its membership / need-start behaviour)
  async function doPost(draft, origin, env) {
    if (draft.isAdmin === false) {
      await handleMySongsIncomingAudio({
        chat: draft.chat || { id: draft.chatId },
        from: draft.from || undefined,
        date: draft.date || undefined,
        forward_date: draft.forward_date || undefined,
        forward_origin: draft.forward_origin || undefined,
        message_id: draft.messageId || undefined,
        caption: draft.caption || undefined,
        audio: draft.audio
      }, env, origin);
      return;
    }
    if (draft.kind === 'video') {
      const lang = await getUserLang(draft.chatId, env);
      const t = (T && T[lang]) || (T && T.fa) || {};
      await setState(draft.chatId, 'waiting_for_song_for_video',
        JSON.stringify({ fileId: draft.fileId }), env);
      await tgApi('sendMessage', {
        chat_id: draft.chatId,
        text: t.video_received || '🎬 ویدیو دریافت شد.',
        parse_mode: 'HTML'
      }, env);
      return;
    }
    const m = {
      chat: draft.chat || { id: draft.chatId },
      from: draft.from || undefined,
      date: draft.date || undefined,
      forward_date: draft.forward_date || undefined,
      forward_origin: draft.forward_origin || undefined,
      message_id: draft.messageId || undefined,
      caption: draft.caption || undefined,
      audio: draft.audio
    };
    await handleAudioMessage(m, origin, env);
  }

  // ---- «جستجوی آهنگ»: recognize -> search -> result buttons -----------------
  async function offerPostAgain(env, draft, draftId, text) {
    await resetDraftPending(env, draftId);
    const lang = await langOf(draft.chatId, env, draft.lang);
    const button = btn(str(lang).search, { callback_data: 'sc:search:' + draftId }, 'success');
    await tgApi('sendMessage', {
      chat_id: draft.chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [[button]] }
    }, env);
  }

  async function doSearch(draft, draftId, origin, env) {
    const chatId = draft.chatId;
    const lang = await langOf(chatId, env, draft.lang);
    const L = str(lang);
    const { key } = backendConfig(env);
    if (!key) {
      await offerPostAgain(env, draft, draftId,
        L.not_configured);
      return;
    }
    await tgApi('sendMessage', {
      chat_id: chatId, text: L.recognizing
    }, env);

    const exp = Math.floor(now() / 1000) + 600;
    const token = await signAudioStreamToken(
      draft.fileId, 'worker_shazam', exp, env && env.BOT_TOKEN);
    const mediaUrl = origin + '/audio/' + encodeURIComponent(draft.fileId) +
      (token ? ('?st=' + encodeURIComponent(token) + '&exp=' + exp + '&suid=worker_shazam') : '');

    let rec = null;
    try {
      const r = await backendPost(env, '/recognize-search', { url: mediaUrl }, 120000);
      rec = await r.json().catch(() => null);
      if (!r.ok || !rec || rec.ok !== true) rec = null;
    } catch (e) { rec = null; }

    if (!rec) {
      await offerPostAgain(env, draft, draftId,
        L.recognize_failed);
      return;
    }
    const title = String(rec.title || '').trim();
    const artist = String(rec.artist || '').trim();
    if (!rec.found || !title) {
      await offerPostAgain(env, draft, draftId,
        L.not_found);
      return;
    }

    let search = null;
    try {
      const r = await backendPost(env, '/search', {
        query: (title + ' ' + artist).trim(),
        title,
        artist,
        duration_ms: rec.duration ? Math.round(Number(rec.duration) * 1000) : undefined,
        sources: ['spotify', 'ytmusic', 'soundcloud'],
        limit: SEARCH_LIMIT
      }, 60000);
      search = await r.json().catch(() => null);
      if (!r.ok || !search || search.ok !== true) search = null;
    } catch (e) { search = null; }

    const results = search && Array.isArray(search.results) ? search.results : [];
    if (!results.length) {
      await offerPostAgain(env, draft, draftId,
        L.identified_no_results(escapeHtml(artist), escapeHtml(title)));
      return;
    }

    const resultsId = newId();
    await settingSet(env, 'sc_results_' + resultsId, JSON.stringify({
      userId: draft.userId || draft.adminId,
      adminId: draft.adminId,
      isAdmin: draft.isAdmin !== false,
      chatId,
      draftId,
      kind: draft.kind,
      identified: { title, artist },
      results,
      lang,
      createdAt: now()
    }));

    const session = {
      draftId, kind: draft.kind, isAdmin: draft.isAdmin !== false,
      identified: { title, artist }, results, lang
    };
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: resultsText(session, 0, lang),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: resultsRows(session, resultsId, 0, lang) }
    }, env);
  }

  // ---- Results pagination (8 per page, prev/next when more pages) -------
  function pageCount(results) {
    return Math.max(1, Math.ceil((results || []).length / RESULTS_PAGE_SIZE));
  }
  function clampPage(page, results) {
    const p = Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 0;
    return Math.min(Math.max(0, p), pageCount(results) - 1);
  }
  function resultsText(session, page, lang) {
    const idf = session.identified || {};
    let text = session.header || str(lang).results_header(
      escapeHtml(idf.artist || ''), escapeHtml(idf.title || ''));
    const pages = pageCount(session.results);
    if (pages > 1) text += '\n(' + (clampPage(page, session.results) + 1) + '/' + pages + ')';
    return text;
  }
  function resultsRows(session, resultsId, page, lang) {
    const results = session.results || [];
    const p = clampPage(page, results);
    const start = p * RESULTS_PAGE_SIZE;
    const rows = results.slice(start, start + RESULTS_PAGE_SIZE).map((res, j) => {
      const i = start + j; // global index into full results
      let label;
      if (session.collection) {
        const dur = fmtDurationHms(res.duration_ms);
        label = (dur ? dur + ' | ' : '')
          + ([res.artist, res.title].filter(Boolean).join(' - ') || '🎵');
      } else {
        const year = Number(res.year);
        label = ([res.artist, res.title].filter(Boolean).join(' - ') || '🎵')
          + (year >= 1900 && year <= 2099 ? ' (' + year + ')' : '');
      }
      return [btn(label.slice(0, 120),
        { callback_data: 'sc:dl:' + resultsId + ':' + i }, 'primary')];
    });
    const pages = pageCount(results);
    if (pages > 1) {
      const nav = [];
      if (p > 0) nav.push(btn(str(lang).prev_page,
        { callback_data: 'sc:page:' + resultsId + ':' + (p - 1) }, 'primary'));
      if (p < pages - 1) nav.push(btn(str(lang).next_page,
        { callback_data: 'sc:page:' + resultsId + ':' + (p + 1) }, 'primary'));
      if (nav.length) rows.push(nav);
    }
    if (session.collection) {
      const L = str(lang);
      rows.push([
        btn(L.get_all, { callback_data: 'sc:all:' + resultsId }, 'success'),
        btn(L.download_zip, { callback_data: 'sc:zip:' + resultsId }, 'primary')
      ]);
      rows.push([btn(L.back_btn, { callback_data: 'sc:back:' + resultsId }, 'danger')]);
    }
    // No post row in results (Lyc): post choice only at media intercept.
    return rows;
  }

  async function doPage(cq, resultsId, page, env) {
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id) || cq.from.id;
    const raw = await settingGet(env, 'sc_results_' + resultsId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = await langOf(chatId, env, session && session.lang);
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await tgApi('sendMessage', { chat_id: chatId, text: str(lang).expired }, env);
      return;
    }
    if (Number(session.userId || session.adminId) !== Number(cq.from.id)) {
      await tgApi('sendMessage', { chat_id: chatId, text: str(lang).not_yours }, env).catch(() => {});
      return;
    }
    if (!cq.message) {
      await tgApi('sendMessage', { chat_id: chatId, text: str(lang).expired }, env).catch(() => {});
      return;
    }
    if (!(await membershipOk(cq.from.id, env))) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    if (!session.kind && session.draftId) {
      const loaded = await loadDraft(env, session.draftId).catch(() => null);
      if (loaded) session.kind = loaded.draft.kind;
    }
    try {
      const kb = { inline_keyboard: resultsRows(session, resultsId, page, lang) };
      if (cq.message && cq.message.photo) {
        await tgApi('editMessageCaption', {
          chat_id: chatId,
          message_id: cq.message.message_id,
          caption: resultsText(session, page, lang),
          parse_mode: 'HTML',
          reply_markup: kb
        }, env);
      } else {
        await tgApi('editMessageText', {
          chat_id: chatId,
          message_id: cq.message.message_id,
          text: resultsText(session, page, lang),
          parse_mode: 'HTML',
          reply_markup: kb
        }, env);
      }
    } catch (e) { /* e.g. message not modified on double-tap */ }
  }

  // Cover art for sendAudio thumbnail: https only, jpeg/png, <=2MB.
  // Any failure returns null and the audio is sent without a cover.
  async function fetchCover(coverUrl) {
    try {
      const url = String(coverUrl || '');
      if (!url.startsWith('https://')) return null;
      const init = {};
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
        init.signal = AbortSignal.timeout(15000);
      }
      const r = await fetchFn(url, init);
      if (!r || !r.ok) return null;
      const type = String((r.headers && r.headers.get
        && r.headers.get('content-type')) || '').toLowerCase();
      const buf = await r.arrayBuffer();
      if (!buf || !buf.byteLength || buf.byteLength > 2 * 1024 * 1024) return null;
      const head = new Uint8Array(buf.slice(0, 8));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      if (!isJpeg && !isPng) return null;
      if (type && !type.includes('image/') && !type.includes('octet-stream')) return null;
      return {
        blob: new Blob([buf], { type: isPng ? 'image/png' : 'image/jpeg' }),
        filename: isPng ? 'cover.png' : 'cover.jpg'
      };
    } catch (e) { return null; }
  }

  // ---- Download chosen result (exact snapshot only) ------------------------
  // Returns { ok, fileId, messageId, cached, error } — error is an STR
  // key (dl_no_exact / dl_unavailable / dl_no_service / not_configured).
  // quiet=true (GET ALL, inline transform) suppresses per-track status
  // messages; the caller reports/edits status itself. inline=true: a
  // cached file_id is returned without sending anything, so the caller
  // can edit the inline message straight into the audio; a fresh file
  // is sent to chatId (the user's private chat) as a temporary upload
  // to obtain its file_id, and the caller deletes that temp message
  // once the inline edit succeeds.
  async function downloadOne(chatId, snapshot, lang, env, opts) {
    const o = (opts && typeof opts === 'object') ? opts : { quiet: !!opts };
    const quiet = !!o.quiet;
    const L = str(lang);
    const fail = async (error) => {
      if (!quiet) {
        await tgApi('sendMessage', { chat_id: chatId, text: L[error] }, env)
          .catch(() => {});
      }
      return { ok: false, error };
    };
    if (!snapshot || !snapshot.result_id) return { ok: false, error: 'dl_unavailable' };
    const duration = Number(snapshot.duration_ms) > 0
      ? Math.round(Number(snapshot.duration_ms) / 1000) : undefined;
    const cacheKey = 'sc_cache_' + hashKey(snapshot.result_id);
    const cachedFileId = await settingGet(env, cacheKey).catch(() => null);
    if (cachedFileId) {
      // Index first (file_id known) so the cover card button can
      // deep-link straight to this song in the mini player.
      if (o.onFileId) { try { await o.onFileId(cachedFileId); } catch (e) {} }
      if (o.beforeSend) { try { await o.beforeSend(); } catch (e) {} }
      if (o.inline) return { ok: true, fileId: cachedFileId, cached: true };
      try {
        const sent = await tgApi('sendAudio', {
          chat_id: chatId,
          audio: cachedFileId,
          title: snapshot.title || undefined,
          performer: snapshot.artist || undefined,
          duration
        }, env);
        return {
          ok: true, fileId: cachedFileId, cached: true,
          messageId: sent && sent.result ? sent.result.message_id : null
        };
      } catch (e) { return fail('dl_no_service'); }
    }
    const { key } = backendConfig(env);
    if (!key) return fail('not_configured');
    if (!quiet) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.downloading }, env)
        .catch(() => {});
    }
    let resp;
    try {
      resp = await backendPost(env, '/download-result',
        { result_id: snapshot.result_id, snapshot }, 300000);
    } catch (e) {
      return fail('dl_no_service');
    }
    if (resp.status === 409) {
      // Mismatch / no exact match: send NOTHING, keep other buttons usable.
      return fail('dl_no_exact');
    }
    if (!resp.ok) {
      return fail('dl_unavailable');
    }
    let bytes;
    try { bytes = await resp.arrayBuffer(); }
    catch (e) { return fail('dl_no_service'); }
    const extRaw = String((resp.headers && resp.headers.get &&
      resp.headers.get('x-file-ext')) || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = ['mp3','m4a','mp4','flac','ogg','opus','webm','wav'].includes(extRaw) ? extRaw : 'mp3';
    const mime = { mp3:'audio/mpeg', m4a:'audio/mp4', mp4:'audio/mp4', flac:'audio/flac',
      ogg:'audio/ogg', opus:'audio/ogg', webm:'audio/webm', wav:'audio/wav' }[ext];
    const blob = new Blob([bytes], { type: mime });
    const filename = ([snapshot.artist, snapshot.title].filter(Boolean).join(' - ')
      || 'song').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.' + ext;
    const cover = await fetchCover(snapshot.cover_url);
    const fields = {
      chat_id: chatId,
      title: snapshot.title || '',
      performer: snapshot.artist || ''
    };
    if (duration) fields.duration = duration;
    let extraFiles;
    if (cover) {
      fields.thumbnail = 'attach://thumbnail';
      extraFiles = { thumbnail: cover };
    }
    // Cover info card first, then the audio (Lyc: «اول کاور بیاد بعد آهنگ»).
    if (o.beforeSend) { try { await o.beforeSend(); } catch (e) {} }
    let sent;
    try {
      sent = await tgApiForm('sendAudio', fields,
        'audio', blob, filename, env, extraFiles);
    } catch (e) { return fail('dl_no_service'); }
    const fileId = sent && sent.result && sent.result.audio
      ? sent.result.audio.file_id : null;
    if (fileId) {
      try { await settingSet(env, cacheKey, fileId); } catch (e) { /* cache only */ }
      // Index into songs DB + fix the already-sent cover card button
      // to deep-link to the real song id.
      if (o.onFileId) { try { await o.onFileId(fileId); } catch (e) {} }
    }
    return {
      ok: true, fileId,
      messageId: sent && sent.result ? sent.result.message_id : null
    };
  }

  async function loadResultsSession(cq, resultsId, env) {
    // Inline-message callbacks may carry no cq.message (inline result
    // posted in another chat); fall back to the user's private chat.
    const inlineId = cq.inline_message_id || null;
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id)
      || cq.from.id;
    const raw = await settingGet(env, 'sc_results_' + resultsId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = await langOf(chatId, env, session && session.lang);
    const notify = async (text) => {
      if (inlineId) {
        try {
          await tgApi('editMessageText', {
            inline_message_id: inlineId, text,
            reply_markup: { inline_keyboard: [] }
          }, env);
          return;
        } catch (e) { /* fall through to private message */ }
      }
      await tgApi('sendMessage', { chat_id: chatId, text }, env).catch(() => {});
    };
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await notify(str(lang).expired);
      return null;
    }
    if (Number(session.userId || session.adminId) !== Number(cq.from.id)) {
      await notify(str(lang).not_yours);
      return null;
    }
    if (!(await membershipOk(cq.from.id, env))) {
      await notify(str(lang).join_first);
      if (sendForceJoin) {
        try { await sendForceJoin(inlineId ? cq.from.id : chatId, env); } catch (e) {}
      }
      return null;
    }
    return { session, lang, chatId };
  }

  // Index a successfully downloaded searched track into the songs DB
  // so the Mini Player deep link (song=<rowid>, confirmed in
  // miniapp.js) actually loads it. Visibility in miniapp.js is
  // channel_msg_id > 0 OR owner_id = viewer (admins see all), so a
  // searched download is stored source='search', owner_id=user,
  // channel_msg_id NULL: visible to its owner, not in the public
  // channel library. Existing rows are reused (same file_id, or a
  // visible title+artist row) and never overwritten.
  async function indexSearchSong(env, userId, snapshot, fileId) {
    try {
      if (!fileId || !env || !env.MY_DB) return null;
      const byFile = await env.MY_DB.prepare(
        'SELECT rowid AS id FROM songs WHERE file_id=? LIMIT 1'
      ).bind(String(fileId)).first().catch(() => null);
      if (byFile && Number(byFile.id) > 0) return Number(byFile.id);
      const byName = await env.MY_DB.prepare(
        'SELECT rowid AS id FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) AND file_id IS NOT NULL AND (channel_msg_id > 0 OR owner_id=?) ORDER BY CASE WHEN channel_msg_id > 0 THEN 0 ELSE 1 END, rowid DESC LIMIT 1'
      ).bind(String(snapshot.title || ''), String(snapshot.artist || ''),
        Number(userId) || 0).first().catch(() => null);
      if (byName && Number(byName.id) > 0) return Number(byName.id);
      const title = String(snapshot.title || 'Unknown Title');
      const artist = String(snapshot.artist || 'Unknown Artist');
      const album = String(snapshot.album || '');
      const genre = String(snapshot.genre || '');
      const artwork = String(snapshot.cover_url || '');
      if (saveSongToIndex) {
        const id = await saveSongToIndex(String(fileId), title, artist,
          null, env, album, genre, artwork,
          { source: 'search', ownerId: Number(userId) || null,
            createdAt: Math.floor(now() / 1000) });
        return Number(id) > 0 ? Number(id) : null;
      }
      const res = await env.MY_DB.prepare(
        'INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at) VALUES(?,?,?,NULL,?,?,?,?,?,?)'
      ).bind(String(fileId), title, artist, album, genre, artwork,
        'search', Number(userId) || null,
        Math.floor(now() / 1000)).run();
      const lastId = res && res.meta && Number(res.meta.last_row_id);
      if (lastId > 0) return lastId;
      const row = await env.MY_DB.prepare(
        'SELECT rowid AS id FROM songs WHERE file_id=? LIMIT 1'
      ).bind(String(fileId)).first().catch(() => null);
      return row && Number(row.id) > 0 ? Number(row.id) : null;
    } catch (e) { return null; }
  }

  async function miniPlayerUrl(origin, lang, userId, env, songId) {
    let appUrl = '';
    if (buildMiniAppUrl) {
      try { appUrl = await buildMiniAppUrl(origin || '', lang, userId, env, songId); }
      catch (e) { appUrl = ''; }
    }
    if (!appUrl && env && env.APP_URL) {
      appUrl = String(env.APP_URL).replace(/\/+$/, '') + '/app?lang='
        + encodeURIComponent(lang) + (songId ? '&song=' + songId : '');
    }
    return appUrl;
  }

  // DeezLoad-style track info card: large cover + Track/Artist/Album/
  // Date caption (known fields only) with a Mini Player button under
  // the cover, deep-linking to song=<id> when known. One card per
  // results session + track. Returns the card message id (or null
  // when deduped/failed) so the button can be fixed after indexing.
  async function sendTrackInfoCard(chatId, userId, snapshot, lang, env, origin, resultsId, presetSongId) {
    try {
      const L = str(lang);
      const dedupeKey = 'sc_card_' + hashKey((resultsId || '') + '|' + snapshot.result_id);
      if (await settingGet(env, dedupeKey).catch(() => null)) return null;
      let songId = Number(presetSongId) > 0 ? Number(presetSongId) : null;
      if (!songId) {
        try {
          const row = await env.MY_DB.prepare(
            'SELECT rowid AS id FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) AND file_id IS NOT NULL AND (channel_msg_id > 0 OR owner_id=?) ORDER BY CASE WHEN channel_msg_id > 0 THEN 0 ELSE 1 END, rowid DESC LIMIT 1'
          ).bind(String(snapshot.title || ''), String(snapshot.artist || ''),
            Number(userId) || 0).first();
          if (row && Number(row.id) > 0) songId = Number(row.id);
        } catch (e) { /* button fixed after indexing below */ }
      }
      const appUrl = await miniPlayerUrl(origin, lang, userId, env, songId);
      const lines = ['🎧 ' + L.track_label + ': <b>' + escapeHtml(snapshot.title || '') + '</b>'];
      if (snapshot.artist) lines.push('👤 ' + L.artist_label + ': ' + escapeHtml(snapshot.artist));
      if (snapshot.album) lines.push('💿 ' + L.album_label + ': ' + escapeHtml(snapshot.album));
      const date = snapshot.release_date || (snapshot.year ? String(snapshot.year) : '');
      if (date) lines.push('📅 ' + L.date_label + ': ' + escapeHtml(String(date)));
      const caption = lines.join('\n');
      const kb = appUrl && appUrl.startsWith('https://')
        ? { inline_keyboard: [[btn(L.play_mini, { web_app: { url: appUrl } }, 'primary')]] }
        : undefined;
      const cover = String(snapshot.cover_url || '');
      let sentMsg = null;
      if (cover.startsWith('https://')) {
        try {
          sentMsg = await tgApi('sendPhoto', { chat_id: chatId, photo: cover, caption, parse_mode: 'HTML', reply_markup: kb }, env);
        } catch (e) { sentMsg = null; }
      }
      if (!sentMsg) {
        sentMsg = await tgApi('sendMessage', { chat_id: chatId, text: caption, parse_mode: 'HTML', reply_markup: kb }, env);
      }
      try { await settingSet(env, dedupeKey, '1'); } catch (e) {}
      return sentMsg && sentMsg.result ? sentMsg.result.message_id : null;
    } catch (e) { return null; /* info card never blocks the download */ }
  }

  // Cover-first card + indexing hooks for downloadOne. Cached file:
  // onFileId runs first, card button already deep-links. Fresh file:
  // card goes first (cover before audio), then after the upload the
  // track is indexed and the card button is edited to song=<id>.
  function cardHooks(chatId, userId, snapshot, lang, env, origin, resultsId, withCard) {
    let cardMsgId = null;
    let indexedId = null;
    return {
      beforeSend: async () => {
        // Collection track click (album/playlist/artist card already
        // showed the cover): audio only, no track info card (Lyc).
        if (withCard === false) return;
        cardMsgId = await sendTrackInfoCard(chatId, userId, snapshot,
          lang, env, origin, resultsId, indexedId);
      },
      onFileId: async (fileId) => {
        indexedId = await indexSearchSong(env, userId, snapshot, fileId);
        if (indexedId && cardMsgId) {
          const appUrl = await miniPlayerUrl(origin, lang, userId, env, indexedId);
          if (appUrl && appUrl.startsWith('https://')) {
            await tgApi('editMessageReplyMarkup', {
              chat_id: chatId, message_id: cardMsgId,
              reply_markup: { inline_keyboard: [[
                btn(str(lang).play_mini, { web_app: { url: appUrl } }, 'primary')
              ]] }
            }, env).catch(() => {});
          }
        }
      }
    };
  }

  async function doDownload(cq, resultsId, index, env, origin, opts) {
    const direct = !!(opts && opts.direct);
    const loaded = await loadResultsSession(cq, resultsId, env);
    if (!loaded) return;
    const snapshot = (loaded.session.results || [])[index];
    if (!snapshot || !snapshot.result_id) {
      const text = str(loaded.lang).expired;
      if (cq.inline_message_id) {
        await tgApi('editMessageText', {
          inline_message_id: cq.inline_message_id, text,
          reply_markup: { inline_keyboard: [] }
        }, env).catch(async () => {
          await tgApi('sendMessage', { chat_id: cq.from.id, text }, env).catch(() => {});
        });
      } else {
        await tgApi('sendMessage', { chat_id: loaded.chatId, text }, env).catch(() => {});
      }
      return;
    }
    const inlineId = cq.inline_message_id || null;
    if (!inlineId) {
      // Bot-message buttons (recognition results, album/playlist track
      // lists): send the audio separately, keep that message intact so
      // more tracks can be picked from it.
      await downloadOne(loaded.chatId, snapshot, loaded.lang, env,
        cardHooks(loaded.chatId, cq.from.id, snapshot, loaded.lang, env, origin, resultsId,
          !loaded.session.collection));
      return;
    }
    // Inline track selection (DeezLoad style): the inline message
    // itself becomes the audio player. Status/errors edit that same
    // message in place; the exact file is uploaded to the user's
    // private chat only to obtain its file_id, then that temporary
    // message is deleted once the inline edit succeeds.
    const L = str(loaded.lang);
    const label = '🎵 <b>' + escapeHtml(
      [snapshot.artist, snapshot.title].filter(Boolean).join(' - ') || '🎵')
      + '</b>' + (snapshot.album
        ? '\n💿 ' + escapeHtml(snapshot.album) : '');
    const retryKb = [[btn(L.download_btn,
      { callback_data: 'sc:dl:' + resultsId + ':' + index }, 'success')]];
    const editInlineText = async (text, kb) => {
      try {
        await tgApi('editMessageText', {
          inline_message_id: inlineId, text, parse_mode: 'HTML',
          reply_markup: { inline_keyboard: kb || [] }
        }, env);
        return true;
      } catch (e) { return false; }
    };
    await editInlineText(label + '\n' + L.downloading, retryKb);
    const res = await downloadOne(cq.from.id, snapshot, loaded.lang, env,
      Object.assign({ quiet: true, inline: true },
        cardHooks(cq.from.id, cq.from.id, snapshot, loaded.lang, env, origin, resultsId)));
    if (!res.ok) {
      await editInlineText(
        label + '\n' + (L[res.error] || L.dl_unavailable), retryKb);
      return;
    }
    if (res.fileId) {
      const duration = Number(snapshot.duration_ms) > 0
        ? Math.round(Number(snapshot.duration_ms) / 1000) : undefined;
      try {
        await tgApi('editMessageMedia', {
          inline_message_id: inlineId,
          media: {
            type: 'audio',
            media: res.fileId,
            title: snapshot.title || undefined,
            performer: snapshot.artist || undefined,
            duration
          },
          reply_markup: { inline_keyboard: [] }
        }, env);
        if (res.messageId && !direct) {
          await tgApi('deleteMessage', {
            chat_id: cq.from.id, message_id: res.messageId
          }, env).catch(() => {});
        }
        if (direct && !res.messageId) {
          // Cached file: also deliver it to the private chat directly.
          await tgApi('sendAudio', {
            chat_id: cq.from.id, audio: res.fileId,
            title: snapshot.title || undefined,
            performer: snapshot.artist || undefined,
            duration
          }, env).catch(() => {});
        }
        return;
      } catch (e) { /* keep the audio; mark the inline message below */ }
    }
    // Inline edit impossible (permissions/chat) or no file_id: keep the
    // audio in the private chat — sending the cached file now if the
    // transform path had skipped the temporary upload.
    if (!res.messageId && res.fileId) {
      try {
        await tgApi('sendAudio', {
          chat_id: cq.from.id, audio: res.fileId,
          title: snapshot.title || undefined,
          performer: snapshot.artist || undefined
        }, env);
      } catch (e) {
        await editInlineText(label + '\n' + L.dl_no_service, retryKb);
        return;
      }
    }
    await editInlineText(label + '\n' + L.dl_done, null);
  }

  // GET ALL: every collection track, sequentially, exact path only.
  async function doGetAll(cq, resultsId, env) {
    const loaded = await loadResultsSession(cq, resultsId, env);
    if (!loaded) return;
    const { session, lang, chatId } = loaded;
    const L = str(lang);
    const tracks = (session.results || []).slice(0, COLLECTION_CAP);
    if (!tracks.length) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.no_results }, env).catch(() => {});
      return;
    }
    const progress = await tgApi('sendMessage', {
      chat_id: chatId, text: L.get_all_progress(0, tracks.length)
    }, env).catch(() => null);
    const progressId = progress && progress.result && progress.result.message_id;
    let ok = 0, failed = 0;
    for (let i = 0; i < tracks.length; i++) {
      let sent = false;
      try { sent = (await downloadOne(chatId, tracks[i], lang, env,
        { quiet: true, onFileId: (fid) =>
          indexSearchSong(env, cq.from.id, tracks[i], fid) })).ok; }
      catch (e) { sent = false; }
      if (sent) ok++; else failed++;
      if (progressId && (i + 1) % 3 === 0 && i + 1 < tracks.length) {
        await tgApi('editMessageText', {
          chat_id: chatId, message_id: progressId,
          text: L.get_all_progress(i + 1, tracks.length)
        }, env).catch(() => {});
      }
    }
    const doneText = L.get_all_done(ok, failed);
    if (progressId) {
      await tgApi('editMessageText', {
        chat_id: chatId, message_id: progressId, text: doneText
      }, env).catch(async () => {
        await tgApi('sendMessage', { chat_id: chatId, text: doneText }, env);
      });
    } else {
      await tgApi('sendMessage', { chat_id: chatId, text: doneText }, env);
    }
  }

  // Download ZIP: backend zips exact downloads; worker sends document.
  async function doZip(cq, resultsId, env) {
    const loaded = await loadResultsSession(cq, resultsId, env);
    if (!loaded) return;
    const { session, lang, chatId } = loaded;
    const L = str(lang);
    const tracks = (session.results || []).slice(0, COLLECTION_CAP);
    if (!tracks.length) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.no_results }, env).catch(() => {});
      return;
    }
    const { key } = backendConfig(env);
    if (!key) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.not_configured }, env);
      return;
    }
    await tgApi('sendMessage', { chat_id: chatId, text: L.zip_preparing }, env);
    // Essential snapshot fields only (request body stays small).
    const snapshots = tracks.map(t => ({
      result_id: t.result_id, source: t.source,
      source_track_id: t.source_track_id, title: t.title,
      artist: t.artist, album: t.album, genre: t.genre,
      year: t.year, release_date: t.release_date,
      duration_ms: t.duration_ms, cover_url: t.cover_url,
      url: t.url, version_tags: t.version_tags,
      also_available: (t.also_available || []).slice(0, 3)
    }));
    let resp;
    try {
      resp = await backendPost(env, '/download-zip', { snapshots }, 900000);
    } catch (e) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_failed }, env);
      return;
    }
    if (resp.status === 413) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_too_large }, env);
      return;
    }
    if (!resp.ok) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_failed }, env);
      return;
    }
    const bytes = await resp.arrayBuffer();
    const name = ((session.collection && (session.collection.title || session.collection.name))
      || 'grove').replace(/[\\/:*?"<>|]/g, '').slice(0, 60) || 'grove';
    const okN = resp.headers && resp.headers.get && resp.headers.get('x-zip-success');
    const failN = resp.headers && resp.headers.get && resp.headers.get('x-zip-failed');
    const caption = (okN ? ('✅ ' + okN) : '')
      + (failN && Number(failN) > 0 ? (' · ❌ ' + failN) : '');
    await tgApiForm('sendDocument',
      { chat_id: chatId, caption: caption || undefined },
      'document', new Blob([bytes], { type: 'application/zip' }),
      name + '.zip', env);
  }

  // BACK: return to the 2x2 search menu for the original query.
  async function doBack(cq, resultsId, env) {
    const loaded = await loadResultsSession(cq, resultsId, env);
    if (!loaded) return;
    const { session, lang, chatId } = loaded;
    const query = (session.collection && session.collection.query) || '';
    await sendMenu(chatId, query, lang, env, null);
  }

  // ---- Text search type menu + inline search (.trk/.alb/.ply/.art) -------
  // Plain text name -> 2x2 menu; buttons open inline search in this
  // chat prefilled with the name (DeezLoad style). Inline results carry
  // cover thumbnails; tapping one posts a message with a Download /
  // View-tracks button bound to the stored session snapshot.
  const INLINE_PREFIX = { track: '.trk ', album: '.alb ', playlist: '.ply ', artist: '.art ' };

  function menuKeyboard(query, lang) {
    const L = str(lang);
    const q = String(query || '').trim();
    const mk = (label, type) => btn(label, {
      switch_inline_query_current_chat: INLINE_PREFIX[type] + q
    }, 'primary');
    return { inline_keyboard: [
      [mk(L.search_track, 'track'), mk(L.search_album, 'album')],
      [mk(L.search_playlist, 'playlist'), mk(L.search_artist, 'artist')]
    ] };
  }

  async function sendMenu(chatId, query, lang, env, replyTo) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: str(lang).menu_prompt(escapeHtml(query)),
      parse_mode: 'HTML',
      reply_to_message_id: replyTo || undefined,
      reply_markup: menuKeyboard(query, lang)
    }, env);
  }

  // Welcome Search button: prompt for a name; next text shows the menu.
  async function maybePromptSearch(chatId, senderId, env) {
    try {
      if (!(await flagEnabled(env))) return false;
      if (!(await membershipOk(senderId, env))) {
        if (sendForceJoin) await sendForceJoin(chatId, env);
        return true;
      }
      const lang = await langOf(chatId, env);
      if (setState) await setState(chatId, 'sc_awaiting_query', '', env);
      await tgApi('sendMessage', {
        chat_id: chatId, text: str(lang).prompt_name,
        reply_markup: menuKeyboard('', lang)
      }, env);
      return true;
    } catch (e) { return false; }
  }

  // Plain text name in private chat -> type menu (no Mini App search).
  async function maybeInterceptText(m, origin, env, senderIsAdmin) {
    try {
      if (!m || !m.chat || m.chat.type !== 'private') return false;
      if (m.via_bot) return false; // inline result posted by a bot, not a typed name
      const text = String(m.text || '').trim();
      if (!text || text.startsWith('/') || text.length > 200) return false;
      if (!(await flagEnabled(env))) return false;
      const state = await getState(m.chat.id, env);
      if (state && state.state_type && state.state_type !== 'sc_awaiting_query') {
        return false; // another flow consumes this text
      }
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      if (!senderIsAdmin && !(await membershipOk(senderId, env))) {
        if (sendForceJoin) await sendForceJoin(m.chat.id, env);
        return true;
      }
      if (state && state.state_type === 'sc_awaiting_query' && clearState) {
        try { await clearState(m.chat.id, env); } catch (e) {}
      }
      const lang = await langOf(m.chat.id, env);
      const queryId = newId();
      await settingSet(env, 'sc_query_' + queryId, JSON.stringify({
        userId: senderId, chatId: m.chat.id, query: text, lang,
        createdAt: now()
      }));
      await sendMenu(m.chat.id, text, lang, env, m.message_id);
      return true;
    } catch (e) {
      console.error('search_choice text intercept error:', e && e.message ? e.message : e);
      return false;
    }
  }

  async function backendJson(env, path, payload, timeoutMs) {
    const r = await backendPost(env, path, payload, timeoutMs || 60000);
    const data = await r.json().catch(() => null);
    if (!r.ok || !data || data.ok !== true) return null;
    return data;
  }

  async function storeResultsSession(env, userId, chatId, results, header, lang, collection) {
    const resultsId = newId();
    await settingSet(env, 'sc_results_' + resultsId, JSON.stringify({
      userId, adminId: userId, isAdmin: isAdminUser(userId), chatId,
      draftId: null, kind: 'text', header, results, lang,
      collection: collection || null,
      createdAt: now()
    }));
    return resultsId;
  }

  async function sendTrackList(env, chatId, userId, results, header, lang) {
    const resultsId = await storeResultsSession(env, userId, chatId, results, header, lang);
    const session = { draftId: null, kind: 'text', isAdmin: isAdminUser(userId), header, results, lang };
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: resultsText(session, 0, lang),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: resultsRows(session, resultsId, 0, lang) }
    }, env);
    return resultsId;
  }

  const CATALOG = {
    album: { search: '/search-albums', tracks: '/album-tracks', idKey: 'album_id' },
    artist: { search: '/search-artists', tracks: '/artist-tracks', idKey: 'artist_id' },
    playlist: { search: '/search-playlists', tracks: '/playlist-tracks', idKey: 'playlist_id' }
  };

  // DeezLoad-style collection caption.
  function collectionCaption(type, item, total, lang) {
    const L = str(lang);
    const lines = [];
    if (type === 'album') {
      lines.push('💿 ' + L.album_label + ': <b>' + escapeHtml(item.title || '') + '</b>');
      if (item.artist) lines.push('👤 ' + L.artist_label + ': ' + escapeHtml(item.artist));
    } else if (type === 'playlist') {
      lines.push('📁 ' + L.playlist_label + ': <b>' + escapeHtml(item.title || '') + '</b>');
      if (item.owner) lines.push('👤 ' + L.owner_label + ': ' + escapeHtml(item.owner));
    } else {
      lines.push('👤 ' + L.artist_label + ': <b>' + escapeHtml(item.name || item.title || '') + '</b>');
      if (item.genre) lines.push('🎼 ' + escapeHtml(item.genre));
    }
    const date = item.release_date || (item.year ? String(item.year) : '');
    if (date) lines.push('📅 ' + L.date_label + ': ' + escapeHtml(String(date)));
    lines.push('🎧 ' + L.total_tracks(total));
    return lines.join('\n');
  }

  async function sendCollection(env, chatId, userId, type, item, query, results, lang) {
    const total = results.length;
    const caption = collectionCaption(type, item, total, lang);
    const collection = {
      type, query: query || '',
      title: item.title || item.name || '',
      name: item.name || item.title || '',
      artist: item.artist || '', owner: item.owner || '',
      release_date: item.release_date || null, year: item.year || null,
      cover_url: item.cover_url || ''
    };
    const resultsId = await storeResultsSession(
      env, userId, chatId, results, caption, lang, collection);
    const session = {
      draftId: null, kind: 'text', isAdmin: isAdminUser(userId),
      header: caption, results, lang, collection
    };
    const kb = { inline_keyboard: resultsRows(session, resultsId, 0, lang) };
    const cover = String(item.cover_url || '');
    if (cover.startsWith('https://')) {
      try {
        await tgApi('sendPhoto', {
          chat_id: chatId, photo: cover, caption,
          parse_mode: 'HTML', reply_markup: kb
        }, env);
        return resultsId;
      } catch (e) { /* fall back to text below */ }
    }
    await tgApi('sendMessage', {
      chat_id: chatId, text: caption, parse_mode: 'HTML', reply_markup: kb
    }, env);
    return resultsId;
  }

  // Open album/artist/playlist -> DeezLoad-style collection message.
  // The item id rides in the callback (sc:open:<type>:<itemId>:<catId>:<i>)
  // so the button still works even if the stored catalog session is
  // missing/expired; the session only enriches title/cover/query.
  // Every failure path answers the user — never a silent no-op.
  async function doOpen(cq, type, itemId, catId, index, env) {
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id)
      || cq.from.id;
    let session = null;
    if (catId) {
      const raw = await settingGet(env, 'sc_cat_' + catId).catch(() => null);
      try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
      if (session && now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
        session = null; // stale enrichment only; itemId still opens it
      }
    }
    const lang = await langOf(chatId, env, session && session.lang);
    const L = str(lang);
    if (session && Number(session.userId) !== Number(cq.from.id)) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.not_yours }, env);
      return;
    }
    if (!(await membershipOk(cq.from.id, env))) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    const spec = CATALOG[type];
    if (!spec || !itemId) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.open_failed }, env);
      return;
    }
    let item = (session && session.type === type
      ? (session.items || [])[index] : null) || null;
    if (!item || String(item[spec.idKey]) !== String(itemId)) {
      item = { [spec.idKey]: itemId };
    }
    await tgApi('sendMessage', { chat_id: chatId, text: L.searching }, env);
    let data = null;
    try {
      data = await backendJson(env, spec.tracks,
        { [spec.idKey]: itemId, limit: SEARCH_LIMIT });
    } catch (e) {
      console.error('search_choice open backend error:', e && e.message ? e.message : e);
      data = null;
    }
    const results = data && Array.isArray(data.results) ? data.results : [];
    if (!data) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.open_failed }, env);
      return;
    }
    if (!results.length) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.no_results }, env);
      return;
    }
    // Enrich item from backend collection info when session had none.
    const info = data.album || data.playlist || data.artist || {};
    if (!item.title && info.title) item.title = info.title;
    if (!item.artist && info.artist) item.artist = info.artist;
    if (!item.owner && info.owner) item.owner = info.owner;
    if (!item.name && info.name) item.name = info.name;
    if (!item.cover_url && info.cover_url) item.cover_url = info.cover_url;
    if (!item.release_date && info.release_date) item.release_date = info.release_date;
    if (!item.genre && info.genre) item.genre = info.genre;
    if (!item.cover_url && results[0] && results[0].cover_url) {
      item.cover_url = results[0].cover_url;
    }
    await sendCollection(env, chatId, cq.from.id, type, item,
      (session && session.query) || '', results, lang);
  }

  function parseInlineQuery(raw) {
    const text = String(raw || '').trim();
    const m = text.match(/^\.(trk|alb|ply|art)\b\s*(.*)$/i);
    if (!m) return { type: 'track', query: text };
    const type = { trk: 'track', alb: 'album', ply: 'playlist', art: 'artist' }[m[1].toLowerCase()];
    return { type, query: (m[2] || '').trim() };
  }

  function inlineArticle(id, title, description, thumb, messageText, keyboard) {
    const article = {
      type: 'article', id: String(id), title: String(title || '').slice(0, 120),
      description: String(description || '').slice(0, 200),
      input_message_content: { message_text: messageText, parse_mode: 'HTML' },
      reply_markup: { inline_keyboard: keyboard }
    };
    if (thumb && String(thumb).startsWith('https://')) article.thumb_url = thumb;
    return article;
  }

  async function handleInlineQuery(iq, origin, env) {
    const userId = Number(iq.from && iq.from.id);
    const lang = await langOf(userId, env);
    const L = str(lang);
    const answer = (results, extra) => tgApi('answerInlineQuery', Object.assign({
      inline_query_id: iq.id, results, cache_time: 30, is_personal: true
    }, extra || {}), env).catch(() => {});
    try {
      if (!(await flagEnabled(env))) return answer([]);
      if (!(await membershipOk(userId, env))) {
        return answer([], { switch_pm_text: L.join_pm, switch_pm_parameter: 'join' });
      }
      const { type, query } = parseInlineQuery(iq.query);
      if (!query) {
        return answer([], { switch_pm_text: L.type_to_search, switch_pm_parameter: 'search' });
      }
      const cacheKey = 'sc_inline_' + hashKey(type + '|' + query.toLowerCase());
      let data = null;
      try {
        const cached = await settingGet(env, cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (now() - Number(parsed.at || 0) < 5 * 60 * 1000) data = parsed.data;
        }
      } catch (e) { data = null; }
      if (!data) {
        if (type === 'track') {
          data = await backendJson(env, '/search', {
            query, sources: ['spotify', 'ytmusic', 'soundcloud'], limit: SEARCH_LIMIT
          });
        } else {
          data = await backendJson(env, CATALOG[type].search,
            { query, limit: SEARCH_LIMIT });
        }
        if (data) {
          try {
            await settingSet(env, cacheKey, JSON.stringify({ at: now(), data }));
          } catch (e) {}
        }
      }
      const items = data && Array.isArray(data.results) ? data.results.slice(0, 20) : [];
      if (!items.length) return answer([]);

      if (type === 'track') {
        const resultsId = await storeResultsSession(env, userId, userId, items,
          L.tracks_header(escapeHtml(query)), lang);
        return answer(items.map((res, i) => inlineArticle(
          't:' + resultsId + ':' + i, res.title || '🎵',
          'Artist: ' + (res.artist || '-') + '\nAlbum: ' + (res.album || '-'),
          res.cover_url,
          '🎵 <b>' + escapeHtml([res.artist, res.title].filter(Boolean).join(' - ')) + '</b>'
            + (res.album ? '\n💿 ' + escapeHtml(res.album) : ''),
          [[btn(L.download_btn, { callback_data: 'sc:dl:' + resultsId + ':' + i }, 'success')]]
        )));
      }

      const catId = newId();
      const slimItems = items.map(it => ({
        type: it.type, album_id: it.album_id, artist_id: it.artist_id,
        playlist_id: it.playlist_id, title: it.title, name: it.name,
        artist: it.artist, owner: it.owner, genre: it.genre,
        year: it.year, release_date: it.release_date,
        track_count: it.track_count, cover_url: it.cover_url
      }));
      await settingSet(env, 'sc_cat_' + catId, JSON.stringify({
        userId, type, query, items: slimItems, lang, createdAt: now()
      }));
      return answer(items.map((item, i) => {
        let title, desc, msg;
        if (type === 'album') {
          title = item.title || '💿';
          desc = 'Artist: ' + (item.artist || '-')
            + (item.year ? '\nYear: ' + item.year : '')
            + (item.track_count ? '\nTracks: ' + item.track_count : '');
          msg = '💿 <b>' + escapeHtml([item.artist, item.title].filter(Boolean).join(' - ')) + '</b>';
        } else if (type === 'artist') {
          title = item.name || '👤';
          desc = item.genre ? 'Genre: ' + item.genre : '';
          msg = '👤 <b>' + escapeHtml(item.name || '') + '</b>';
        } else {
          title = item.title || '📁';
          desc = 'Owner: ' + (item.owner || '-')
            + (item.track_count ? '\nTracks: ' + item.track_count : '');
          msg = '📁 <b>' + escapeHtml(item.title || '') + '</b>';
        }
        const itemId = item[CATALOG[type].idKey] || '';
        return inlineArticle('c:' + type + ':' + catId + ':' + i, title, desc, item.cover_url, msg,
          [[btn(L.open_tracks, {
            callback_data: 'sc:open:' + type + ':' + itemId + ':' + catId + ':' + i
          }, 'success')]]);
      }));
    } catch (e) {
      console.error('search_choice inline error:', e && e.message ? e.message : e);
      return answer([]);
    }
  }


  // ---- Chosen inline result: direct result, no button press ------------
  // Requires BotFather inline feedback > 0 (100% recommended). The via
  // message buttons remain as fallback when feedback is off. Track ->
  // audio delivered to private chat + info card + inline message edited
  // into the audio. Album/playlist/artist -> photo collection card.
  async function handleChosenInlineResult(cir, origin, env) {
    const userId = Number(cir && cir.from && cir.from.id);
    if (!userId) return;
    const lang = await langOf(userId, env);
    const L = str(lang);
    const fail = async (text) => {
      await tgApi('sendMessage', { chat_id: userId, text }, env).catch(() => {});
    };
    try {
      if (!(await flagEnabled(env))) return;
      const parts = String((cir && cir.result_id) || '').split(':');
      // Dedupe repeated chosen updates for the same inline message.
      const dedupeKey = 'sc_chosen_' + hashKey(
        String(cir.result_id || '') + '|' + String(cir.inline_message_id || userId));
      if (await settingGet(env, dedupeKey).catch(() => null)) return;
      try { await settingSet(env, dedupeKey, '1'); } catch (e) {}
      const cq = { id: 'chosen', from: cir.from,
        inline_message_id: cir.inline_message_id || null };
      if (parts[0] === 't' && parts[1]) {
        await doDownload(cq, parts[1], Number(parts[2]), env, origin,
          { direct: true });
        return;
      }
      if (parts[0] === 'c' && CATALOG[parts[1]] && parts[2]) {
        const type = parts[1], catId = parts[2], index = Number(parts[3]);
        const raw = await settingGet(env, 'sc_cat_' + catId).catch(() => null);
        let session = null;
        try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
        const item = session && (session.items || [])[index];
        const itemId = item && item[CATALOG[type].idKey];
        if (!itemId) { await fail(L.expired); return; }
        await doOpen(cq, type, String(itemId), catId, index, env);
        return;
      }
      await fail(L.expired);
    } catch (e) {
      console.error('search_choice chosen error:', e && e.message ? e.message : e);
      await fail(L.error);
    }
  }

  // ---- Callback routing ('sc:' prefix, owner-only, always ack) -------------
  async function handleCallback(cq, origin, env) {
    const ack = (txt, alert) => tgApi('answerCallbackQuery', {
      callback_query_id: cq.id, text: txt, show_alert: !!alert
    }, env).catch(() => {});
    const L = str(await langOf(cq.message && cq.message.chat
      ? cq.message.chat.id : cq.from.id, env));
    try {
      const parts = String(cq.data || '').split(':');
      const action = parts[1];

      if (action === 'post' || action === 'search' || action === 'mini') {
        const draftId = parts[2] || '';
        const loaded = await loadDraft(env, draftId);
        if (loaded && Number(loaded.draft.userId || loaded.draft.adminId) !== Number(cq.from.id)) {
          await ack(L.not_yours, true);
          return true;
        }
        if (action === 'search' && !(await membershipOk(cq.from.id, env))) {
          await ack(L.join_first, true);
          if (sendForceJoin) await sendForceJoin((cq.message && cq.message.chat && cq.message.chat.id) || cq.from.id, env);
          return true;
        }
        if (action === 'search' && !isAdminUser(cq.from.id)) {
          const last = Number(await settingGet(env, 'sc_cool_' + cq.from.id).catch(() => null) || 0);
          if (now() - last < SEARCH_COOLDOWN_MS) {
            const wait = Math.ceil((SEARCH_COOLDOWN_MS - (now() - last)) / 1000);
            await ack(L.cooldown(wait), true);
            return true;
          }
        }
        const claimed = await claimDraft(env, draftId,
          (action === 'post' || action === 'mini') ? ['pending', 'search'] : ['pending'], action);
        if (!claimed) {
          await ack(L.already_done, true);
          return true;
        }
        if (action === 'search' && !isAdminUser(cq.from.id)) {
          try { await settingSet(env, 'sc_cool_' + cq.from.id, String(now())); } catch (e) {}
        }
        await ack(action === 'search' ? L.search_started : L.preparing);
        if (action === 'mini') {
          await doPost(Object.assign({}, claimed, { isAdmin: false }), origin, env);
        } else if (action === 'post') await doPost(claimed, origin, env);
        else await doSearch(claimed, draftId, origin, env);
        return true;
      }

      if (action === 'page') {
        await ack();
        await doPage(cq, parts[2] || '', Number(parts[3]), env);
        return true;
      }

      if (action === 'open') {
        await ack();
        if (CATALOG[parts[2]]) {
          // sc:open:<type>:<itemId>:<catId>:<index>
          await doOpen(cq, parts[2], parts[3] || '', parts[4] || '',
            Number(parts[5]), env);
        } else {
          // Legacy sc:open:<catId>:<index> from already-sent messages:
          // resolve type/itemId from the stored session.
          const raw = await settingGet(env, 'sc_cat_' + (parts[2] || ''))
            .catch(() => null);
          let sess = null;
          try { sess = raw ? JSON.parse(raw) : null; } catch (e) { sess = null; }
          const idx = Number(parts[3]);
          const it = sess && (sess.items || [])[idx];
          const spec = sess && CATALOG[sess.type];
          if (sess && spec && it) {
            await doOpen(cq, sess.type, String(it[spec.idKey] || ''),
              parts[2] || '', idx, env);
          } else {
            const legacyChat = (cq.message && cq.message.chat
              && cq.message.chat.id) || cq.from.id;
            const lang = await langOf(legacyChat, env);
            await tgApi('sendMessage', {
              chat_id: legacyChat, text: str(lang).expired
            }, env);
          }
        }
        return true;
      }

      if (action === 'all') {
        await ack('⬇️');
        await doGetAll(cq, parts[2] || '', env);
        return true;
      }

      if (action === 'zip') {
        await ack('🗜');
        await doZip(cq, parts[2] || '', env);
        return true;
      }

      if (action === 'back') {
        await ack();
        await doBack(cq, parts[2] || '', env);
        return true;
      }

      if (action === 'dl') {
        await ack('⬇️');
        await doDownload(cq, parts[2] || '', Number(parts[3]), env, origin);
        return true;
      }

      await ack();
      return true;
    } catch (e) {
      console.error('search_choice callback error:', e && e.message ? e.message : e);
      await ack(L.error, true);
      return true;
    }
  }

  return { maybeInterceptMedia, maybeInterceptText, maybePromptSearch, handleCallback, handleInlineQuery, handleChosenInlineResult, flagEnabled };
}
