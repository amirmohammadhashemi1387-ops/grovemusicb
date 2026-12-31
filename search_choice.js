// Grove search-choice feature:
//   admin audio/video (sent or forwarded) -> «پست در کانال / جستجوی آهنگ»
//     (post question admin-only, per Lyc; non-admin media gets the
//     Fast/Exact choice directly, no post question)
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
// Secondary/tertiary (Ample) sleep when idle and wake on first request;
// only used when their key is set (or URL given explicitly).
const DEFAULT_BACKEND_URL_2 = 'https://uzuzgbkt4def.ample.run';
const DEFAULT_BACKEND_URL_3 = 'https://qtb2yf8rq5jn.ample.run';
// Instabox auto-pauses after 30 idle minutes; a health ping wakes it.
const DEFAULT_BACKEND_URL_4 =
  'https://3000-agrlytmpstk6pmvyq4pl3tcsmy.instabox.tech';
const DEFAULT_BACKEND_URL_5 =
  'https://3000-agrlzttaljxn6tavdhyy5pklli.instabox.tech';

const SOURCE_LABEL = {
  spotify: '🟢 Spotify',
  ytmusic: '🔴 YouTube Music',
  soundcloud: '🟠 SoundCloud'
};


// Feature texts follow the user's bot language (getUserLang).
const STR = {
  fa: {
    post_channel: '📣 پست در کانال', search: '🔍 جستجوی آهنگ', search_fast: '⚡ سریع', search_exact: '🎯 دقیق', search_both: '⚡🎯 هر دو', recognizing_both: '⚡🎯 در حال شناسایی سریع و دقیق…', both_header: '⚡🎯 نتایج سریع و دقیق (دقیق اول):', recognizing_exact: '🎯 در حال شناسایی دقیق نسخه…', exact_header: v => '🎯 نسخه دقیق' + (v ? ' (' + v + ')' : '') + '؛ فقط همون نسخه فرستاده می‌شه:',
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
    download_btn: '⬇️ دانلود', downloading_btn: '⬇️ در حال دانلود...', open_tracks: '🎵 دیدن آهنگ‌ها',
    join_pm: '📢 اول عضو کانال شو', type_to_search: '🔍 اسم رو بنویس…',
    track_label: 'ترک', play_mini: '🟣 پخش در مینی‌پلیر',
    album_label: 'آلبوم', playlist_label: 'پلی‌لیست', artist_label: 'خواننده',
    owner_label: 'سازنده', date_label: 'تاریخ انتشار',
    total_tracks: n => 'مجموع آهنگ‌ها: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ در حال ارسال آهنگ‌ها… ' + d + '/' + t,
    get_all_done: (ok, f, svc) => '✅ ' + ok + ' آهنگ ارسال شد' + (f ? '؛ ' + f + ' آهنگ نسخه دقیقش پیدا نشد.' : '') + (svc ? '؛ ' + svc + ' آهنگ به‌خاطر خطای سرور ارسال نشد، دوباره امتحان کن.' : '.'),
    zip_preparing: '🗜 در حال ساخت فایل ZIP…',
    zip_failed: '⚠️ ساخت ZIP انجام نشد؛ GET ALL رو امتحان کن.',
    zip_too_large: '⚠️ حجم ZIP از حد تلگرام بیشتر شد؛ GET ALL رو امتحان کن.',
    open_failed: '⚠️ لیست آهنگ‌ها گرفته نشد؛ دوباره امتحان کن.',
    room_invite_title: '🎧 ورود به روم زنده Grove', room_invite_text: name => '🎧 بیا تو روم زندهٔ Grove با هم آهنگ گوش بدیم' + (name ? '\n🏠 ' + name : ''), room_join_btn: '🎧 ورود به روم',
    error: '⚠️ خطا پیش اومد.'
  },
  en: {
    post_channel: '📣 Post to channel', search: '🔍 Search song', search_fast: '⚡ Fast', search_exact: '🎯 Exact', search_both: '⚡🎯 Both', recognizing_both: '⚡🎯 Identifying fast and exact…', both_header: '⚡🎯 Fast + exact results (exact first):', recognizing_exact: '🎯 Identifying the exact version…', exact_header: v => '🎯 Exact version' + (v ? ' (' + v + ')' : '') + '; only that version will be sent:',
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
    download_btn: '⬇️ Download', downloading_btn: '⬇️ Downloading...', open_tracks: '🎵 View tracks',
    join_pm: '📢 Join the channel first', type_to_search: '🔍 Type a name…',
    track_label: 'Track', play_mini: '🟣 Play in Mini Player',
    album_label: 'Album', playlist_label: 'Playlist', artist_label: 'Artist',
    owner_label: 'Owner', date_label: 'Date',
    total_tracks: n => 'Total tracks: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ Sending tracks… ' + d + '/' + t,
    get_all_done: (ok, f, svc) => '✅ Sent ' + ok + ' track(s)' + (f ? '; ' + f + ' had no exact copy.' : '') + (svc ? '; ' + svc + ' failed on the server, try again.' : '.'),
    zip_preparing: '🗜 Preparing ZIP file…',
    zip_failed: '⚠️ ZIP failed; try GET ALL.',
    zip_too_large: '⚠️ ZIP is larger than Telegram allows; try GET ALL.',
    open_failed: '⚠️ Could not load the track list; try again.',
    room_invite_title: '🎧 Join the Grove Live Room', room_invite_text: name => '🎧 Join my Grove Live Room and let’s listen together' + (name ? '\n🏠 ' + name : ''), room_join_btn: '🎧 Join the room',
    error: '⚠️ Something went wrong.'
  },
  ru: {
    post_channel: '📣 Опубликовать в канале', search: '🔍 Найти песню', search_fast: '⚡ Быстро', search_exact: '🎯 Точно', search_both: '⚡🎯 Оба', recognizing_both: '⚡🎯 Быстрое и точное распознавание…', both_header: '⚡🎯 Быстрые и точные результаты (точные первыми):', recognizing_exact: '🎯 Определяю точную версию…', exact_header: v => '🎯 Точная версия' + (v ? ' (' + v + ')' : '') + '; будет отправлена только она:',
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
    download_btn: '⬇️ Скачать', downloading_btn: '⬇️ Скачивание...', open_tracks: '🎵 Показать треки',
    join_pm: '📢 Сначала вступите в канал', type_to_search: '🔍 Введите название…',
    track_label: 'Трек', play_mini: '🟣 Слушать в Mini Player',
    album_label: 'Альбом', playlist_label: 'Плейлист', artist_label: 'Исполнитель',
    owner_label: 'Владелец', date_label: 'Дата',
    total_tracks: n => 'Всего треков: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ Отправляю треки… ' + d + '/' + t,
    get_all_done: (ok, f, svc) => '✅ Отправлено треков: ' + ok + (f ? '; без точной копии: ' + f + '.' : '') + (svc ? '; ошибка сервера: ' + svc + ', попробуйте ещё.' : '.'),
    zip_preparing: '🗜 Готовлю ZIP…',
    zip_failed: '⚠️ ZIP не удалось; попробуйте GET ALL.',
    zip_too_large: '⚠️ ZIP больше лимита Telegram; попробуйте GET ALL.',
    open_failed: '⚠️ Не удалось загрузить список треков; попробуйте ещё раз.',
    
    error: '⚠️ Что-то пошло не так.'
  },
  ar: {
    post_channel: '📣 نشر في القناة', search: '🔍 بحث عن الأغنية', search_fast: '⚡ سريع', search_exact: '🎯 دقيق', search_both: '⚡🎯 كلاهما', recognizing_both: '⚡🎯 جارٍ التعرف السريع والدقيق…', both_header: '⚡🎯 نتائج سريعة ودقيقة (الدقيقة أولاً):', recognizing_exact: '🎯 جارٍ التعرف على النسخة الدقيقة…', exact_header: v => '🎯 النسخة الدقيقة' + (v ? ' (' + v + ')' : '') + '؛ ستُرسل هذه النسخة فقط:',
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
    download_btn: '⬇️ تنزيل', downloading_btn: '⬇️ جارٍ التنزيل...', open_tracks: '🎵 عرض المقاطع',
    join_pm: '📢 انضم إلى القناة أولاً', type_to_search: '🔍 اكتب اسماً…',
    track_label: 'المقطع', play_mini: '🟣 التشغيل في Mini Player',
    album_label: 'الألبوم', playlist_label: 'القائمة', artist_label: 'الفنان',
    owner_label: 'المالك', date_label: 'التاريخ',
    total_tracks: n => 'مجموع المقاطع: ' + n,
    get_all: 'GET ALL ⬇️', download_zip: 'Download ZIP 🗜', back_btn: 'BACK ⬅️',
    get_all_progress: (d, t) => '⬇️ جارٍ إرسال المقاطع… ' + d + '/' + t,
    get_all_done: (ok, f, svc) => '✅ تم إرسال ' + ok + ' مقطع' + (f ? '؛ ' + f + ' لم توجد نسختها الدقيقة.' : '') + (svc ? '؛ ' + svc + ' فشل بسبب الخادم، حاول مجدداً.' : '.'),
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
    tgApi, tgApiForm, btn, escapeHtml, isAdminUser, adminIds,
    getState, setState, clearState, signAudioStreamToken,
    handleAudioMessage, handleMySongsIncomingAudio,
    checkMembership, sendForceJoin, getUserLang, T, buildMiniAppUrl,
    saveSongToIndex
  } = deps;
  const fetchFn = deps.fetchFn || ((...args) => fetch(...args));
  const now = deps.now || (() => Date.now());
  // Long work (download / GET ALL / ZIP / recognition search) is
  // awaited here, but this code no longer runs in the webhook
  // request: worker.js hands long updates to a per-job Durable
  // Object (GroveJobDO) and returns 200 at once, because Telegram
  // delivers one chat's updates in order and would otherwise hold
  // back every later button until the download finished
  // (max_connections only parallelises across chats). No
  // ctx.waitUntil either — its post-response cap can kill a long
  // download; the DO alarm has no such cap. inFlight dedupes repeat
  // taps of the same action in this isolate; a D1 claim (below)
  // covers other isolates/requests.
  const inFlight = new Map();

  // ---- Inline speed: short-lived isolate caches -------------------
  // Inline queries arrive per keystroke, so the three gate reads
  // (flag / language / membership) and the last search responses
  // are cached in-isolate for seconds/minutes. Membership is
  // cached POSITIVE only (a non-member is always re-checked, so
  // joining takes effect immediately); flag/language delays are
  // bounded to seconds. Keyed by D1 binding identity so separate
  // databases/tests never share entries.
  const isolateStates = new WeakMap();
  function isolateState(env) {
    const key = (env && env.MY_DB) || env || {};
    let st = isolateStates.get(key);
    if (!st) {
      st = { flag: null, lang: new Map(), member: new Map(),
        inline: new Map(), sessions: new Map(), refresh: new Map(),
        infoSize: null, infoSizeP: null };
      isolateStates.set(key, st);
    }
    return st;
  }
  function trimMap(map, cap) {
    while (map.size > cap) map.delete(map.keys().next().value);
  }
  async function flagEnabledCached(env) {
    const st = isolateState(env);
    if (st.flag && st.flag.exp > now()) return st.flag.v;
    const v = await flagEnabled(env);
    st.flag = { v, exp: now() + 10000 };
    return v;
  }
  async function langProbeCached(chatId, env) {
    const st = isolateState(env);
    const hit = st.lang.get(String(chatId));
    if (hit && hit.exp > now()) return hit.v;
    const v = await langProbe(chatId, env);
    if (v) {
      st.lang.set(String(chatId), { v, exp: now() + 60000 });
      trimMap(st.lang, 500);
    }
    return v;
  }
  async function membershipOkCached(userId, env) {
    if (isAdminUser(userId)) return true;
    const st = isolateState(env);
    const hit = st.member.get(String(userId));
    if (hit && hit.exp > now()) return true;
    const ok = await membershipOk(userId, env);
    if (ok) {
      st.member.set(String(userId), { exp: now() + 60000 });
      trimMap(st.member, 1000);
    }
    return ok;
  }
  // Run work off the answer path. With a Worker ctx it is kept
  // alive via waitUntil; the returned promise lets callers without
  // a ctx (tests) still settle it after answering.
  function background(ctx, promise) {
    const p = Promise.resolve(promise).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') {
      try { ctx.waitUntil(p); } catch (e) { /* already running */ }
    }
    return p;
  }
  const normInlineQuery = q => String(q || '').trim().toLowerCase()
    .replace(/\s+/g, ' ');
  function cloneJson(v) {
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
  }
  function rememberInlineData(env, type, query, data) {
    if (!data || !Array.isArray(data.results) || !data.results.length) return;
    const st = isolateState(env);
    st.inline.set(type + '|' + normInlineQuery(query),
      { data: cloneJson(data), at: now() });
    trimMap(st.inline, 200);
  }
  // Exact isolate hit, or a prefix hit: while typing, the previous
  // shorter query's results filtered by the extra typed tokens are
  // answered immediately and the exact query refreshes in the
  // background for the next keystroke. A prefix answer is only
  // used when enough filtered results remain, so relevance is not
  // traded for speed.
  function inlineDataFromIsolate(env, type, query) {
    const st = isolateState(env);
    const q = normInlineQuery(query);
    const exact = st.inline.get(type + '|' + q);
    if (exact && now() - exact.at < 30 * 60 * 1000) {
      return { data: cloneJson(exact.data), exact: true,
        stale: now() - exact.at > 5 * 60 * 1000 };
    }
    let best = null;
    for (const [key, entry] of st.inline) {
      const sep = key.indexOf('|');
      if (key.slice(0, sep) !== type) continue;
      const cachedQ = key.slice(sep + 1);
      if (cachedQ.length < 3 || cachedQ.length >= q.length) continue;
      if (!q.startsWith(cachedQ)) continue;
      if (now() - entry.at > 30 * 60 * 1000) continue;
      if (!best || cachedQ.length > best.cachedQ.length) {
        best = { cachedQ, entry };
      }
    }
    if (!best) return null;
    const extra = q.slice(best.cachedQ.length).trim().split(/\s+/)
      .filter(Boolean);
    if (!extra.length) return null;
    const results = (best.entry.data.results || []).filter(item => {
      const text = [item.title, item.name, item.artist, item.owner,
        item.album].filter(Boolean).join(' ').toLowerCase();
      return extra.every(tok => text.includes(tok));
    });
    if (results.length < 3) return null;
    return { data: { ok: true, results: cloneJson(results) },
      exact: false, stale: true };
  }

  // Valid user language only, or null. Lets callers fetch the language
  // in parallel with a session/draft read and still apply that
  // record's stored-language fallback afterwards, and lets a language
  // already probed by the caller be passed down (knownLang) instead
  // of re-reading D1 at every layer of one request.
  async function langProbe(chatId, env) {
    try {
      const l = getUserLang ? await getUserLang(chatId, env) : null;
      return (l && STR[l]) ? l : null;
    } catch (e) { return null; }
  }
  async function langOf(chatId, env, stored, knownLang) {
    if (knownLang && STR[knownLang]) return knownLang;
    const l = await langProbe(chatId, env);
    if (l) return l;
    return (stored && STR[stored]) ? stored : 'fa';
  }
  const resolveLang = (probed, stored) =>
    probed || ((stored && STR[stored]) ? stored : 'fa');

  // Stage timing for speed work: stage name + milliseconds only.
  // Never log ids, titles, urls, tokens or keys here.
  function logStage(stage, startedAt, extra) {
    try {
      console.log('sc_timing stage=' + stage + ' ms='
        + Math.max(0, Date.now() - startedAt) + (extra ? ' ' + extra : ''));
    } catch (e) { /* logging only */ }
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

  // ---- Metadata/info cache (D1, NO audio file) ---------------------------
  // Lyc 2026-12-30: most download latency is gathering information
  // (five-source search, exact-copy discovery, enrichment), not the
  // audio bytes. So persist only information in D1: whole search /
  // catalog responses and per-track snapshots (ids, also_available
  // exact copies, cover/date/genre/lyrics text). No MP3, no Telegram
  // file_id and no user-specific exact context (sent_features /
  // sent_duration_ms) is stored here. The displayed snapshot always
  // wins on merge; cached info only fills gaps and adds
  // also_available copies that pass the same strict match check, so
  // exactness is unchanged and the backend still verifies the file.
  // Lyc 2026-12-31: stored information is never deleted. Search /
  // catalog rows only stop being *served* after their freshness TTL
  // (the row stays and is overwritten by a fresher identical key);
  // per-track information has no expiry at all. Instead of deleting,
  // new information stops being stored once a D1 database reaches
  // 90% of the Workers Free per-database limit (500 MB), and the
  // admins are notified once per database. The size is read from
  // D1's own meta.size_after and cached in-isolate, so the fast
  // read/write path gains no extra query except a rare probe when
  // the cached size is stale or close to the stop line.
  const INFO_SEARCH_TTL_MS = 24 * 60 * 60 * 1000;
  const INFO_CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const INFO_TRACK_TTL_MS = Infinity;
  const INFO_DB_LIMIT_BYTES_DEFAULT = 500 * 1000 * 1000;
  const INFO_CAPACITY_STOP_RATIO = 0.9;
  const INFO_SIZE_CACHE_MS = 5 * 60 * 1000;
  const INFO_SIZE_NEAR_BYTES = 5 * 1000 * 1000;
  let infoSchemaDb = null;
  let infoSchemaP = null;
  async function ensureInfoCache(env) {
    if (!env || !env.MY_DB) return false;
    if (infoSchemaDb === env.MY_DB && infoSchemaP) return infoSchemaP;
    infoSchemaDb = env.MY_DB;
    infoSchemaP = (async () => {
      try {
        await env.MY_DB.prepare(
          'CREATE TABLE IF NOT EXISTS track_info_cache('
          + 'cache_key TEXT PRIMARY KEY, info_json TEXT NOT NULL, '
          + 'updated_at INTEGER NOT NULL, hits INTEGER DEFAULT 0)'
        ).run();
        return true;
      } catch (e) { return false; }
    })();
    return infoSchemaP;
  }
  function stableInfoKey(value) {
    if (Array.isArray(value)) return value.map(stableInfoKey);
    if (value && typeof value === 'object') {
      const out = {};
      for (const k of Object.keys(value).sort()) {
        if (value[k] === undefined) continue;
        out[k] = stableInfoKey(value[k]);
      }
      return out;
    }
    return value;
  }
  function infoCacheKey(kind, value) {
    return kind + ':' + hashKey(JSON.stringify(stableInfoKey(value)));
  }
  // ---- Overflow shard: second Cloudflare account D1 ------------------
  // A D1 binding cannot cross accounts, so half the info cache lives
  // behind a tiny Worker on Lyc's second Cloudflare account
  // (INFO_CACHE_OVERFLOW_URL). Auth is an ECDSA keypair generated by
  // this Worker; the private key stays in the primary D1 settings
  // table, the public key is registered once on the overflow Worker
  // and locked there. No shared secret is configured or exposed.
  // Shard rule: stable hash of the cache key; odd -> overflow,
  // even -> primary. Reads fall back to the other shard on a miss
  // (legacy rows / overflow outage), writes fall back to primary,
  // so an overflow failure can never lose or block information.
  function overflowUrl(env) {
    const u = String((env && env.INFO_CACHE_OVERFLOW_URL) || '').trim()
      .replace(/\/+$/, '');
    return /^https:\/\//.test(u) ? u : '';
  }
  function infoShardOverflow(key) {
    return parseInt(hashKey(key).slice(-4), 36) % 2 === 1;
  }
  let overflowKeyP = null;
  async function overflowKeypair(env) {
    if (overflowKeyP) return overflowKeyP;
    overflowKeyP = (async () => {
      const stored = await settingGet(env, 'sc_info_overflow_keypair')
        .catch(() => null);
      if (stored) {
        try { return JSON.parse(stored); } catch (e) { /* regenerate */ }
      }
      const pair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const record = {
        private_jwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
        public_jwk: await crypto.subtle.exportKey('jwk', pair.publicKey)
      };
      const claim = await env.MY_DB.prepare(
        'INSERT INTO settings(key,value) VALUES(?,?) '
        + 'ON CONFLICT(key) DO NOTHING')
        .bind('sc_info_overflow_keypair', JSON.stringify(record)).run();
      if (claim && claim.meta && Number(claim.meta.changes || 0) > 0) {
        return record;
      }
      const winner = await settingGet(env, 'sc_info_overflow_keypair')
        .catch(() => null);
      return winner ? JSON.parse(winner) : record;
    })().catch(e => { overflowKeyP = null; throw e; });
    return overflowKeyP;
  }
  function b64url(bytes) {
    let bin = '';
    for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  async function overflowFetchRaw(env, path, payload, signed) {
    const base = overflowUrl(env);
    if (!base) return null;
    const bodyText = JSON.stringify(payload || {});
    const headers = { 'content-type': 'application/json' };
    if (signed) {
      const record = await overflowKeypair(env);
      const ts = Date.now();
      const key = await crypto.subtle.importKey(
        'jwk', record.private_jwk,
        { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      const sig = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' }, key,
        new TextEncoder().encode(ts + '.' + bodyText));
      headers['x-grove-ts'] = String(ts);
      headers['x-grove-sig'] = b64url(sig);
    }
    const ctrl = typeof AbortController !== 'undefined'
      ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
    try {
      const res = await fetchFn(base + path, {
        method: 'POST', headers, body: bodyText,
        signal: ctrl ? ctrl.signal : undefined
      });
      const data = await res.json().catch(() => null);
      return { status: res.status, data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  let overflowRegistered = false;
  async function ensureInfoOverflow(env) {
    try {
      if (!overflowUrl(env) || !env.MY_DB) return false;
      if (overflowRegistered) return true;
      if (await settingGet(env, 'sc_info_overflow_registered')
          .catch(() => null) === '1') {
        overflowRegistered = true;
        return true;
      }
      const record = await overflowKeypair(env);
      const res = await overflowFetchRaw(env, '/v1/register',
        { public_jwk: record.public_jwk }, false);
      if (res && res.data && res.data.ok) {
        overflowRegistered = true;
        await settingSet(env, 'sc_info_overflow_registered', '1')
          .catch(() => {});
        return true;
      }
      return false;
    } catch (e) { return false; }
  }
  async function overflowFetch(env, path, payload) {
    let res = await overflowFetchRaw(env, path, payload, true);
    if (res && res.status === 401 && res.data
        && res.data.error === 'unregistered') {
      overflowRegistered = false;
      await settingDelete(env, 'sc_info_overflow_registered');
      if (await ensureInfoOverflow(env)) {
        res = await overflowFetchRaw(env, path, payload, true);
      }
    }
    return res && res.data && res.data.ok ? res.data : null;
  }
  // ---- Capacity guard: stop storing at 90%, notify, never delete --
  function infoDbLimitBytes(env) {
    const parsed = Number(env && env.GROVE_INFO_DB_LIMIT_BYTES);
    return Number.isFinite(parsed) && parsed >= 1000
      ? Math.floor(parsed) : INFO_DB_LIMIT_BYTES_DEFAULT;
  }
  function infoStopBytes(env) {
    return Math.floor(infoDbLimitBytes(env) * INFO_CAPACITY_STOP_RATIO);
  }
  function infoRowBytes(key, infoJson) {
    // UTF-8 payload plus a generous per-row/index overhead estimate.
    return new TextEncoder().encode(String(key || '')).length
      + new TextEncoder().encode(String(infoJson || '')).length + 128;
  }
  function recordPrimaryDbSize(env, result) {
    const rows = Array.isArray(result) ? result : [result];
    let size = null;
    for (const row of rows) {
      const value = Number(row && row.meta && row.meta.size_after);
      if (Number.isFinite(value) && value > 0) {
        size = size == null ? value : Math.max(size, value);
      }
    }
    if (size != null) {
      isolateState(env).infoSize = { size, at: now() };
    }
    return size;
  }
  async function primaryDbSize(env, force) {
    const st = isolateState(env);
    const cached = st.infoSize;
    if (!force && cached && now() - cached.at < INFO_SIZE_CACHE_MS) {
      return cached.size;
    }
    if (st.infoSizeP) return st.infoSizeP;
    const probe = (async () => {
      try {
        if (!(await ensureInfoCache(env))) {
          return cached ? cached.size : null;
        }
        const res = await env.MY_DB.prepare(
          'SELECT 1 AS grove_info_size_probe').run();
        const size = recordPrimaryDbSize(env, res);
        return size != null ? size : (cached ? cached.size : null);
      } catch (e) { return cached ? cached.size : null; }
    })();
    st.infoSizeP = probe;
    try { return await probe; } finally {
      if (st.infoSizeP === probe) st.infoSizeP = null;
    }
  }
  function infoAdminIds(env) {
    const fromDeps = Array.isArray(adminIds) ? adminIds : [];
    const fromEnv = String((env && env.GROVE_ADMIN_IDS) || '')
      .split(/[,\s]+/).filter(Boolean);
    return [...new Set([...fromDeps, ...fromEnv]
      .map(Number).filter(id => Number.isFinite(id) && id > 0))];
  }
  async function notifyInfoCapacity(env, shard, sizeBytes, limitBytes) {
    try {
      const claimKey = 'sc_info_capacity_notified_' + shard;
      const claim = await env.MY_DB.prepare(
        'INSERT INTO settings(key,value) VALUES(?,?) '
        + 'ON CONFLICT(key) DO NOTHING')
        .bind(claimKey, String(now())).run();
      if (!claim || !claim.meta || Number(claim.meta.changes || 0) < 1) {
        return false; // already notified for this database
      }
      const limit = Number(limitBytes) || infoDbLimitBytes(env);
      const size = Number(sizeBytes) || 0;
      const pct = limit > 0 ? Math.floor(size * 100 / limit) : 90;
      const where = shard === 'overflow'
        ? 'دیتابیس دوم اطلاعات' : 'دیتابیس اصلی';
      const text = '⚠️ فضای ذخیره اطلاعات Grove به ۹۰٪ رسید.\n'
        + where + ': حدود ' + Math.round(size / 1000000) + ' از '
        + Math.round(limit / 1000000) + ' مگابایت (' + pct + '٪).\n'
        + 'ذخیره اطلاعات جدید در این دیتابیس متوقف شد؛ '
        + 'اطلاعات قبلی حذف نمی‌شوند و همچنان استفاده می‌شوند.';
      let delivered = 0;
      for (const adminId of infoAdminIds(env)) {
        try {
          await tgApi('sendMessage', { chat_id: adminId, text }, env);
          delivered++;
        } catch (e) { /* try the next admin */ }
      }
      if (!delivered) {
        // Nobody got it: release the claim so a later check retries.
        await settingDelete(env, claimKey);
        return false;
      }
      return true;
    } catch (e) { return false; }
  }
  async function clearInfoCapacityNotice(env, shard) {
    try {
      const claimKey = 'sc_info_capacity_notified_' + shard;
      if (await settingGet(env, claimKey).catch(() => null)) {
        await settingDelete(env, claimKey);
      }
    } catch (e) { /* notice state only */ }
  }
  // Returns { stopped, size, limit }. A cached size far below the
  // stop line is trusted (fast path, no query); near the line or on
  // a forced (hourly) check the real size is probed once.
  async function primaryInfoCapacity(env, incomingBytes, force) {
    const limit = infoDbLimitBytes(env);
    const stop = infoStopBytes(env);
    const incoming = Math.max(0, Number(incomingBytes) || 0);
    let size = await primaryDbSize(env, false);
    const near = size == null || size + incoming >= stop
      || stop - size <= INFO_SIZE_NEAR_BYTES;
    if (force || near) size = await primaryDbSize(env, true);
    const stopped = size != null && size + incoming >= stop;
    if (stopped) {
      await notifyInfoCapacity(env, 'primary', size, limit);
    } else if (force && size != null && size < stop) {
      await clearInfoCapacityNotice(env, 'primary');
    }
    return { stopped, size, limit, stop };
  }
  async function overflowInfoCapacity(env, force) {
    const limit = infoDbLimitBytes(env);
    if (!overflowUrl(env)) {
      return { stopped: false, available: false, size: null, limit,
        stop: infoStopBytes(env) };
    }
    const data = await overflowFetch(env, '/v1/usage',
      { limit_bytes: limit }).catch(() => null);
    if (!data) {
      return { stopped: false, available: false, size: null, limit,
        stop: infoStopBytes(env) };
    }
    const size = Number(data.size_bytes);
    const stopped = data.stopped === true
      || (Number.isFinite(size) && size >= infoStopBytes(env));
    if (stopped) {
      await notifyInfoCapacity(env, 'overflow',
        Number.isFinite(size) ? size : infoStopBytes(env), limit);
    } else if (force) {
      await clearInfoCapacityNotice(env, 'overflow');
    }
    return { stopped, available: true,
      size: Number.isFinite(size) ? size : null,
      limit, stop: infoStopBytes(env) };
  }
  async function handleOverflowWriteResult(env, res) {
    if (res && (res.stopped === true || Number(res.skipped || 0) > 0)) {
      await notifyInfoCapacity(env, 'overflow',
        Number(res.size_bytes) || infoStopBytes(env),
        Number(res.limit_bytes) || infoDbLimitBytes(env));
      return true;
    }
    return false;
  }
  async function primaryInfoRow(env, key) {
    if (!(await ensureInfoCache(env))) return null;
    return env.MY_DB.prepare(
      'SELECT info_json, updated_at FROM track_info_cache WHERE cache_key=?'
    ).bind(key).first();
  }
  async function primaryInfoPut(env, key, infoJson, updatedAt) {
    if (!(await ensureInfoCache(env))) return false;
    const capacity = await primaryInfoCapacity(
      env, infoRowBytes(key, infoJson), false);
    if (capacity.stopped) return false;
    const res = await env.MY_DB.prepare(
      'INSERT INTO track_info_cache(cache_key,info_json,updated_at,hits) '
      + 'VALUES(?,?,?,0) ON CONFLICT(cache_key) DO UPDATE SET '
      + 'info_json=excluded.info_json, updated_at=excluded.updated_at'
    ).bind(key, infoJson, updatedAt).run();
    const size = recordPrimaryDbSize(env, res);
    if (size != null && size >= capacity.stop) {
      await notifyInfoCapacity(env, 'primary', size, capacity.limit);
    }
    return true;
  }
  async function infoCacheGet(env, key, ttlMs) {
    try {
      const fresh = row => row
        && (!Number.isFinite(ttlMs)
          || now() - Number(row.updated_at || 0) <= ttlMs)
        ? JSON.parse(row.info_json) : null;
      if (overflowUrl(env) && infoShardOverflow(key)) {
        const data = await overflowFetch(env, '/v1/get', { key })
          .catch(() => null);
        const hit = data ? fresh(data.row) : null;
        if (hit) return hit;
        return fresh(await primaryInfoRow(env, key).catch(() => null));
      }
      const hit = fresh(await primaryInfoRow(env, key).catch(() => null));
      if (hit || !overflowUrl(env)) return hit;
      const data = await overflowFetch(env, '/v1/get', { key })
        .catch(() => null);
      return data ? fresh(data.row) : null;
    } catch (e) { return null; }
  }
  async function infoCachePut(env, key, data) {
    try {
      const infoJson = JSON.stringify(data);
      const updatedAt = now();
      if (overflowUrl(env) && infoShardOverflow(key)) {
        const res = await overflowFetch(env, '/v1/put',
          { key, info_json: infoJson, updated_at: updatedAt,
            limit_bytes: infoDbLimitBytes(env) })
          .catch(() => null);
        if (res) {
          // A capacity stop on the overflow shard is final for this
          // row: never reroute it into the primary database.
          await handleOverflowWriteResult(env, res);
          return;
        }
      }
      await primaryInfoPut(env, key, infoJson, updatedAt);
    } catch (e) { /* cache only */ }
  }
  // NOTE: there is deliberately no info-cache delete path. Stored
  // information is retained forever; growth is bounded only by the
  // 90% capacity stop above.
  const INFO_FIELDS = ['result_id', 'source', 'source_track_id', 'track_id',
    'id', 'spotify_id', 'isrc', 'title', 'artist', 'album', 'cover_url',
    'url', 'duration_ms', 'version_tags', 'release_date', 'year', 'genre',
    'lyrics', 'downloadable'];
  function slimTrackInfo(r, depth) {
    if (!r || typeof r !== 'object' || !r.result_id) return null;
    const out = {};
    for (const f of INFO_FIELDS) {
      if (r[f] !== undefined && r[f] !== null && r[f] !== '') out[f] = r[f];
    }
    if (!depth && Array.isArray(r.also_available)) {
      out.also_available = r.also_available.slice(0, 5)
        .map(c => slimTrackInfo(c, 1)).filter(Boolean);
    }
    return out;
  }
  function trackInfoKey(resultId) {
    return infoCacheKey('track', String(resultId || ''));
  }
  async function rememberTrackInfo(env, results) {
    try {
      const rows = (Array.isArray(results) ? results : [results])
        .slice(0, 40).map(r => slimTrackInfo(r, 0)).filter(Boolean);
      if (!rows.length || !(await ensureInfoCache(env))) return;
      const updatedAt = now();
      const primary = [];
      const overflow = [];
      for (const info of rows) {
        const row = { key: trackInfoKey(info.result_id),
          info_json: JSON.stringify(info), updated_at: updatedAt };
        if (overflowUrl(env) && infoShardOverflow(row.key)) {
          overflow.push(row);
        } else primary.push(row);
      }
      if (overflow.length) {
        const res = await overflowFetch(env, '/v1/batch-put',
          { rows: overflow, limit_bytes: infoDbLimitBytes(env) })
          .catch(() => null);
        if (res) {
          await handleOverflowWriteResult(env, res);
        } else {
          // Overflow unreachable (not a capacity stop): primary
          // fallback keeps the information, still capacity-guarded.
          primary.push(...overflow);
        }
      }
      if (!primary.length) return;
      // Store only the prefix that fits below the 90% stop line.
      const capacity = await primaryInfoCapacity(env, 0, false);
      let fitting = primary;
      if (capacity.size != null) {
        fitting = [];
        let projected = capacity.size;
        for (const row of primary) {
          const bytes = infoRowBytes(row.key, row.info_json);
          if (projected + bytes >= capacity.stop) break;
          projected += bytes;
          fitting.push(row);
        }
        if (fitting.length < primary.length) {
          await notifyInfoCapacity(env, 'primary',
            Math.max(capacity.size, projected), capacity.limit);
        }
      }
      if (!fitting.length) return;
      const stmt = 'INSERT INTO track_info_cache(cache_key,info_json,updated_at,hits) '
        + 'VALUES(?,?,?,0) ON CONFLICT(cache_key) DO UPDATE SET '
        + 'info_json=excluded.info_json, updated_at=excluded.updated_at';
      const prepared = fitting.map(row => env.MY_DB.prepare(stmt)
        .bind(row.key, row.info_json, row.updated_at));
      const batchResults = typeof env.MY_DB.batch === 'function'
        ? await env.MY_DB.batch(prepared)
        : await Promise.all(prepared.map(p => p.run()));
      const size = recordPrimaryDbSize(env, batchResults);
      if (size != null && size >= capacity.stop) {
        await notifyInfoCapacity(env, 'primary', size, capacity.limit);
      }
    } catch (e) { /* cache only */ }
  }
  // Merge cached info into the displayed snapshot without ever
  // overriding what the user saw (title/artist/cover/duration/
  // version/ISRC stay the snapshot's). Identity must match strictly;
  // a mismatched cache row is ignored, never substituted.
  function mergeTrackInfo(snapshot, info) {
    if (!snapshot || !info || String(info.result_id || '')
        !== String(snapshot.result_id || '')) return snapshot;
    if (normTitleKey(info.title) !== normTitleKey(snapshot.title)
        || normTitleKey(info.artist) !== normTitleKey(snapshot.artist)) {
      return snapshot;
    }
    const tags = a => (Array.isArray(a) ? a.slice().sort().join(',') : '');
    if (tags(info.version_tags) !== tags(snapshot.version_tags)) return snapshot;
    if (snapshot.isrc && info.isrc
        && String(snapshot.isrc) !== String(info.isrc)) return snapshot;
    if (snapshot.duration_ms && info.duration_ms
        && Math.abs(Number(snapshot.duration_ms)
          - Number(info.duration_ms)) > 8000) return snapshot;
    const out = { ...snapshot };
    for (const f of INFO_FIELDS) {
      if ((out[f] === undefined || out[f] === null || out[f] === '')
          && info[f] !== undefined) out[f] = info[f];
    }
    const seen = new Set((out.also_available || [])
      .map(c => String(c && c.result_id || '')));
    const extra = (Array.isArray(info.also_available)
      ? info.also_available : [])
      .filter(c => c && c.result_id && !seen.has(String(c.result_id))
        && copyMatchesSnapshot(out, c));
    if (extra.length) {
      out.also_available = [...(out.also_available || []), ...extra]
        .slice(0, 5);
    }
    return out;
  }
  async function withCachedTrackInfo(env, snapshot) {
    if (!snapshot || !snapshot.result_id) return snapshot;
    const info = await infoCacheGet(
      env, trackInfoKey(snapshot.result_id), INFO_TRACK_TTL_MS);
    return info ? mergeTrackInfo(snapshot, info) : snapshot;
  }
  // Atomic-ish compare-and-swap on the stored JSON string.
  async function settingCas(env, key, oldValue, newValue) {
    const res = await env.MY_DB.prepare(
      'UPDATE settings SET value=? WHERE key=? AND value=?'
    ).bind(newValue, key, oldValue).run();
    const changes = res && res.meta ? Number(res.meta.changes || 0) : 0;
    return changes > 0;
  }

  // Cross-isolate duplicate guard for one long action (same user +
  // same callback data). INSERT ... DO NOTHING is the atomic claim;
  // a stale claim (isolate killed mid-download) can be reclaimed via
  // CAS after INFLIGHT_TTL_MS so retries are never blocked forever.
  const INFLIGHT_TTL_MS = 15 * 60 * 1000;
  async function claimInFlight(env, key) {
    const dbKey = 'sc_inflight_' + hashKey(key);
    // Owner token: release deletes only our own claim, never a
    // later job's reclaim of an expired claim.
    const token = now() + ':' + newId();
    try {
      const res = await env.MY_DB.prepare(
        'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING'
      ).bind(dbKey, token).run();
      if (res && res.meta && Number(res.meta.changes || 0) > 0) {
        return { dbKey, token };
      }
      const old = await settingGet(env, dbKey).catch(() => null);
      if (old != null && now() - parseInt(old, 10) > INFLIGHT_TTL_MS
          && await settingCas(env, dbKey, old, token)) {
        return { dbKey, token };
      }
      return null;
    } catch (e) {
      // Fail open (in-memory guard still applies) but with no
      // releasable key: ownership was never confirmed.
      return { dbKey: null, token: null };
    }
  }
  async function releaseInFlight(env, claim) {
    if (!claim || !claim.dbKey || !claim.token) return;
    try {
      await env.MY_DB.prepare(
        'DELETE FROM settings WHERE key=? AND value=?'
      ).bind(claim.dbKey, claim.token).run();
    } catch (e) { /* cleanup only */ }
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

  // Backend list, in failover order: Instabox 1 first (strongest),
  // Instabox 2, media-api, Ample 1, Ample 2, then Altare last.
  //   1. DOWNLOADER_API_URL_4 (default Instabox 1) — key DOWNLOADER_API_KEY_4;
  //      included only when its key is set or URL_4 was given explicitly.
  //   2. DOWNLOADER_API_URL_5 (default Instabox 2) — key
  //      DOWNLOADER_API_KEY_5; included when KEY_5 is set, when KEY_4
  //      is present as its fallback key, or when URL_5 is explicit
  //      (key then falls back to KEY_4/3/2/main).
  //   3. DOWNLOADER_API_URL_6 (media-api) — key DOWNLOADER_API_KEY_6;
  //      included only when URL_6 is explicit (no default URL is
  //      baked in; key then falls back to KEY_4/3/2/main).
  //   4. DOWNLOADER_API_URL_2 (default Ample 1) — key DOWNLOADER_API_KEY_2;
  //      included only when its key is set or URL_2 was given explicitly.
  //   5. DOWNLOADER_API_URL_3 (default Ample 2) — key DOWNLOADER_API_KEY_3;
  //      included only when its key is set or URL_3 was given explicitly.
  //   6. DOWNLOADER_API_URLS (comma-separated) if set, else
  //      DOWNLOADER_API_URL / default Altare — key DOWNLOADER_API_KEY.
  // Extra URLs from DOWNLOADER_API_URLS reuse the secondary key.
  function backendList(env) {
    const e = env || {};
    const clean = u => String(u || '').trim().replace(/\/+$/, '');
    const key = String(e.DOWNLOADER_API_KEY || '');
    const key2 = String(e.DOWNLOADER_API_KEY_2 || '');
    const key3 = String(e.DOWNLOADER_API_KEY_3 || '');
    const key4 = String(e.DOWNLOADER_API_KEY_4 || '');
    const key5 = String(e.DOWNLOADER_API_KEY_5 || '');
    const key6 = String(e.DOWNLOADER_API_KEY_6 || '');
    const listed = String(e.DOWNLOADER_API_URLS || '')
      .split(',').map(clean).filter(Boolean);
    const list = [];
    const push = (url, k) => {
      if (url && !list.some(b => b.url === url)) list.push({ url, key: k });
    };
    if (key4 || e.DOWNLOADER_API_URL_4) {
      push(clean(e.DOWNLOADER_API_URL_4) || DEFAULT_BACKEND_URL_4,
        key4 || key3 || key2 || key);
    }
    if (key5 || key4 || e.DOWNLOADER_API_URL_5) {
      push(clean(e.DOWNLOADER_API_URL_5) || DEFAULT_BACKEND_URL_5,
        key5 || key4 || key3 || key2 || key);
    }
    if (e.DOWNLOADER_API_URL_6) {
      push(clean(e.DOWNLOADER_API_URL_6),
        key6 || key4 || key3 || key2 || key);
    }
    if (key2 || e.DOWNLOADER_API_URL_2) {
      push(clean(e.DOWNLOADER_API_URL_2) || DEFAULT_BACKEND_URL_2, key2 || key);
    }
    if (key3 || e.DOWNLOADER_API_URL_3) {
      push(clean(e.DOWNLOADER_API_URL_3) || DEFAULT_BACKEND_URL_3,
        key3 || key2 || key);
    }
    if (listed.length) {
      listed.forEach((u, i) => push(u, i === 0 ? key : (key2 || key)));
    } else {
      push(clean(e.DOWNLOADER_API_URL) || DEFAULT_BACKEND_URL, key);
    }
    return list;
  }

  // Circuit breaker: a backend that just 5xx'd (e.g. its IP is
  // YouTube-blocked and every download burns ~14s before failing)
  // goes to the BACK of the order for 5 minutes instead of leading
  // every race. Success clears it; after cooldown it is half-open
  // (normal order again, one real request decides).
  const backendDownUntil = new Map();
  // Backend capability version from /health (v19 = normal-fast).
  // Normal races prefer updated+healthy backends and skip known-old
  // ones (they may return a high file for a normal request).
  const backendVersion = new Map(); // url -> {version, at}
  function noteBackendHealth(url, resp) {
    try {
      if (!resp || !resp.ok || typeof resp.json !== 'function') return;
      resp.json().then(info => {
        const v = Number(info && info.version) || 0;
        backendVersion.set(url, { version: v, at: Date.now() });
      }).catch(() => {});
    } catch (e) {}
  }
  function knownBackendVersion(url) {
    const hit = backendVersion.get(url);
    if (!hit || Date.now() - hit.at > 10 * 60 * 1000) return null;
    return hit.version;
  }
  function wakePing(b) {
    try {
      const init = { method: 'GET' };
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
        init.signal = AbortSignal.timeout(20000);
      }
      Promise.resolve(fetchFn(b.url + '/health', init))
        .then(resp => noteBackendHealth(b.url, resp)).catch(() => {});
    } catch (e) { /* wake ping only; the POST decides */ }
  }
  function noteBackendResult(url, ok, kind) {
    // Scoped by kind: a download-IP-blocked backend still searches
    // fine, so only download failures demote it for downloads.
    const k = (kind || 'download') + '|' + url;
    try {
      if (ok) backendDownUntil.delete(k);
      else backendDownUntil.set(k, Date.now() + 5 * 60 * 1000);
    } catch (e) {}
  }
  function orderBackends(list, kind) {
    const now = Date.now();
    const down = b => backendDownUntil.get((kind || 'download') + '|' + b.url) > now;
    const up = list.filter(b => !down(b));
    const dn = list.filter(down);
    return up.length ? up.concat(dn) : list;
  }

  function backendConfig(env, kind) {
    const list = orderBackends(backendList(env), kind);
    const first = list[0] || { url: DEFAULT_BACKEND_URL, key: '' };
    // key = any configured key, so "not configured" checks pass when
    // only a fallback backend is set up.
    const anyKey = (list.find(b => b.key) || {}).key || '';
    return { url: first.url, key: anyKey, backends: list };
  }

  // Sequential failover for every backend POST (search / download /
  // recognize / catalog / zip): try primary; on network error, 429 or
  // 5xx try the next backend. Any other status (200, 409 exact-match,
  // 401, 413...) returns immediately — a successful download is never
  // duplicated on the secondary. Before a secondary attempt, a health
  // ping wakes the sleeping Ample app (result ignored).
  async function backendPost(env, path, payload, timeoutMs) {
    const { backends } = backendConfig(env, path.includes('download') ? 'download' : 'other');
    let lastErr = null;
    let lastResp = null;
    for (let i = 0; i < backends.length; i++) {
      const b = backends[i];
      const attemptT0 = Date.now();
      if (i > 0 || b.url.includes('.ample.run')
          || b.url.includes('.instabox.tech')) {
        // Wake ping is fire-and-forget: awaiting it added a full
        // round trip (~1s live) before every search/download, and
        // the POST itself wakes a sleeping app anyway.
        wakePing(b);
        logStage(i > 0 ? 'backend_failover' : 'backend_warmup', attemptT0,
          'to=' + (i + 1) + ' path=' + path);
      }
      const init = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': b.key },
        body: JSON.stringify(payload)
      };
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
        init.signal = AbortSignal.timeout(timeoutMs || 60000);
      }
      try {
        const resp = await fetchFn(b.url + path, init);
        try { resp._backendUrl = b.url; } catch (e) {}
        if (resp.status < 500) noteBackendResult(b.url, true, path.includes('download') ? 'download' : 'other');
        if (resp.status === 429 || resp.status >= 500) {
          if (resp.status >= 500) noteBackendResult(b.url, false, path.includes('download') ? 'download' : 'other');
          lastResp = resp;
          continue;
        }
        return resp;
      } catch (e) {
        lastErr = e;
      }
    }
    if (lastResp) return lastResp;
    throw lastErr || new Error('no backend configured');
  }

  async function backendPostHedged(env, path, payload, timeoutMs, hedgeMs) {
    const { backends } = backendConfig(env, 'other');
    const list = backends;
    if (list.length < 2) return backendPost(env, path, payload, timeoutMs);
    return await new Promise((resolve, reject) => {
      let done=false, launched=0, settled=0, lastErr=null, lastResp=null;
      const controllers=list.map(()=>new AbortController());
      const finish=(fn,val,winner)=>{ if(done)return; done=true;
        controllers.forEach((c,i)=>{ if(i!==winner){try{c.abort()}catch(e){}} });
        fn(val); };
      const launch=i=>{
        if(done||i>=list.length||i<launched)return; launched=i+1;
        if(i===0 && list.length>1) setTimeout(()=>launch(1), hedgeMs||700);
        (async()=>{
          const b=list[i]; wakePing(b);
          const timer=setTimeout(()=>{try{controllers[i].abort()}catch(e){}}, timeoutMs||20000);
          try{
            const resp=await fetchFn(b.url+path,{method:'POST',
              headers:{'Content-Type':'application/json','X-Api-Key':b.key},
              body:JSON.stringify(payload),signal:controllers[i].signal});
            clearTimeout(timer);
            try{resp._backendUrl=b.url}catch(e){}
            if(resp.ok){ noteBackendResult(b.url,true,'other'); return finish(resolve,resp,i); }
            if(resp.status>=500) noteBackendResult(b.url,false,'other');
            lastResp=resp;
          }catch(e){ clearTimeout(timer); lastErr=e; }
          settled++;
          if(!done && launched<list.length) launch(launched);
          else if(!done && settled>=launched){
            if(lastResp) finish(resolve,lastResp,-1);
            else finish(reject,lastErr||new Error('no backend'),-1);
          }
        })();
      };
      launch(0);
    });
  }

  // Hedged race for /download-result: primary starts immediately,
  // each next backend (2nd, 3rd, 4th) only if no success after
  // another 1.5s (a fast failure launches the next at once). First
  // verified 200 wins at headers (backend verifies exact match and
  // embeds cover/lyrics before responding, so the body can stream
  // straight to Telegram); losers aborted, never sent. 409 only
  // when ALL launched backends exact-fail.
  async function backendDownloadRace(env, payload, timeoutMs, path, opts) {
    path = path || '/download-result';
    const raceOpts = opts || {};
    let { backends } = backendConfig(env);
    const wantQuality = payload && payload.quality === 'normal'
      ? 'normal' : 'high';
    if (wantQuality === 'normal' && !raceOpts.allowOld) {
      // Only healthy updated backends race for normal: known-old
      // backends (pre-v19, no normal-fast pipeline / may serve the
      // wrong quality) are skipped while an updated one exists.
      // Unknown-version backends stay (Altare health has no version
      // field) but rank after updated ones. Circuit-down backends
      // are already demoted by backendConfig ordering; drop them
      // from the normal race entirely while a healthy one exists.
      const nowMs = Date.now();
      const isDown = b =>
        backendDownUntil.get('download|' + b.url) > nowMs;
      const updated = backends.filter(b =>
        (knownBackendVersion(b.url) || 0) >= 19 && !isDown(b));
      const unknown = backends.filter(b =>
        knownBackendVersion(b.url) === null && !isDown(b));
      const healthy = updated.concat(unknown);
      if (healthy.length) backends = healthy;
    }
    if (backends.length === 1) {
      const single = await backendPost(env, path, payload, timeoutMs);
      try { single._backendUrl = backends[0].url; } catch (e) {}
      return single;
    }
    const controllers = backends.map(() => new AbortController());
    return await new Promise((resolve, reject) => {
      const failures = []; const timers = [];
      let done = false, launched = 0, settled = 0;
      if (raceOpts.signal) {
        const onAbort = () => finish(reject, new Error('race_aborted'));
        if (raceOpts.signal.aborted) {
          // finish is defined below; defer to next tick.
          timers.push(setTimeout(onAbort, 0));
        } else if (raceOpts.signal.addEventListener) {
          raceOpts.signal.addEventListener('abort', onAbort,
            { once: true });
        }
      }
      const finish = (fn, val, winner) => {
        if (done) return; done = true;
        timers.forEach(clearTimeout);
        // Never abort the winner: its body streams to Telegram.
        controllers.forEach((c, i) => {
          if (i !== winner) { try { c.abort(); } catch (e) {} }
        });
        fn(val);
      };
      const launch = i => {
        if (done || i >= backends.length || i < launched) return;
        launched = i + 1;
        if (i + 1 < backends.length) {
          // Normal hedge 2s (v19): the primary backend now races
          // two direct copies itself and speculative prefetch may
          // already be warming it; launching every backend at
          // +250ms only stampeded all five cold downloads at once.
          // A fast failure still launches the next backend at once.
          timers.push(setTimeout(() => launch(i + 1),
            payload && payload.quality === 'normal' ? 2000 : 1500));
        }
        (async () => {
          const b = backends[i];
          const launchT0 = Date.now();
          try {
            if (i > 0 || b.url.includes('.ample.run')
          || b.url.includes('.instabox.tech')) {
              // Fire-and-forget wake ping (was awaited up to 3s
              // before the download POST even started).
              wakePing(b);
            }
            const timer = setTimeout(() => {
              try { controllers[i].abort(); } catch (e) {} },
              timeoutMs || 300000);
            timers.push(timer);
            let resp;
            try {
              resp = await fetchFn(b.url + path, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json',
                  'X-Api-Key': b.key },
                body: JSON.stringify(payload),
                signal: controllers[i].signal });
            } finally { clearTimeout(timer); }
            if (done) { try { resp.body && resp.body.cancel(); } catch (e) {} return; }
            if (resp.status < 500) noteBackendResult(b.url, true);
            else noteBackendResult(b.url, false);
            if (resp.status === 200) {
              // Quality mismatch is a failure, never a delivery: an
              // old backend answering a normal request with the
              // high file (or vice versa) must not win the race.
              const hdrQ = resp.headers && resp.headers.get
                ? resp.headers.get('x-quality') : null;
              if (hdrQ && String(hdrQ).toLowerCase() !== wantQuality) {
                try { resp.body && resp.body.cancel(); } catch (e) {}
                throw new Error('quality_mismatch');
              }
              if (path === '/download-result-url'
                  && typeof resp.clone === 'function') {
                try {
                  const info = await resp.clone().json();
                  if (info && info.quality
                      && String(info.quality).toLowerCase()
                        !== wantQuality) {
                    try { resp.body && resp.body.cancel(); } catch (e) {}
                    throw new Error('quality_mismatch');
                  }
                  if (info && info.backend_version) {
                    backendVersion.set(b.url, {
                      version: Number(info.backend_version) || 0,
                      at: Date.now() });
                  }
                } catch (e) {
                  if (e && e.message === 'quality_mismatch') throw e;
                  // Unparseable body: downloadOne validates again.
                }
              }
              // Missing Content-Length (chunked) is not empty;
              // only an explicit zero length is.
              const lenRaw = resp.headers && resp.headers.get
                ? resp.headers.get('content-length') : null;
              if (lenRaw != null && Number(lenRaw) === 0) {
                throw new Error('empty');
              }
              logStage('backend_race', launchT0, 'winner=' + (i + 1));
              try { resp._backendUrl = b.url; } catch (e) {}
              finish(resolve, resp, i); return;
            }
            try { resp._raceIdx = i; } catch (e) {}
            failures.push(resp);
          } catch (e) {
            if (done) return;
            failures.push(e);
          }
          settled++;
          if (settled < launched) return;
          if (launched < backends.length) { launch(launched); return; }
          const resps = failures.filter(f => f && typeof f.status === 'number');
          const exact = resps.filter(f => f.status === 409);
          // 409 is an exact-match verdict only when EVERY backend
          // returned it; 409 + a network/service failure elsewhere
          // is a service failure, not proof of no exact copy.
          if (exact.length === backends.length) {
            finish(resolve, exact[0], exact[0]._raceIdx);
          } else if (resps.some(f => f.status !== 409)) {
            const chosen = resps.find(f => f.status !== 409);
            finish(resolve, chosen, chosen._raceIdx);
          } else {
            finish(reject, failures.find(f => !(f && typeof f.status === 'number'))
              || new Error('no backend'));
          }
        })();
      };
      // Hard deadline: button must never stay Downloading forever.
      timers.push(setTimeout(() => {
        const resps = failures.filter(f => f && typeof f.status === 'number');
        const nonExact = resps.find(f => f.status !== 409);
        // A lone 409 at the deadline, with other backends still
        // pending, is not an exact-match verdict either.
        if (nonExact) finish(resolve, nonExact, nonExact._raceIdx);
        else finish(reject, new Error('download_timeout'));
      }, Math.min(timeoutMs || 300000, 180000)));
      launch(0);
    });
  }

  // Shared-cache probe: verified-result caches are per-backend, so a
  // track warmed on backend 3 was invisible to a tap race that starts
  // cold on backend 1 (hedge reaches #3 at +3s, after duplicate cold
  // downloads launched). Probe every backend cache-only in parallel
  // (no download, no server load beyond a disk lookup); first hit
  // wins. All-miss costs one parallel round trip, then the normal
  // hedged race runs unchanged. GROVE_CACHE_PROBE=0 disables.
  // Two-stage probe: stage 1 waits ~120ms for an instant
  // disk-cache hit (high quality too; a sleeping backend must not
  // delay a cold race by 350ms); stage 2 keeps waiting up to ~1s
  // for a warm backend WHILE the race already runs, so a cold
  // download is never delayed and a warm hit still beats it.
  function backendCacheProbe(env, payload) {
    const none = { first: Promise.resolve(null),
                   full: Promise.resolve(null) };
    if (String((env || {}).GROVE_CACHE_PROBE || '1') === '0') return none;
    const { backends } = backendConfig(env);
    if (!backends.length) return none;
    const body = JSON.stringify({ ...payload, cache_only: true });
    const attempts = backends.map(async b => {
      const init = { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': b.key },
        body };
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
        init.signal = AbortSignal.timeout(1400);
      }
      const resp = await fetchFn(b.url + '/download-result-url', init);
      if (!resp || resp.status !== 200) {
        try { resp && resp.body && resp.body.cancel(); } catch (e) {}
        return null;
      }
      try { resp._backendUrl = b.url; } catch (e) {}
      return resp;
    });
    const isNormal = payload && payload.quality === 'normal';
    let settled = 0, hit = null;
    const waiters = [];
    const notify = () => {
      while (waiters.length) waiters.shift()(hit);
    };
    attempts.forEach(a => a.then(v => {
      if (v && !hit) {
        // Reject a quality-mismatched probe hit too.
        const hdrQ = v.headers && v.headers.get
          ? v.headers.get('x-quality') : null;
        if (hdrQ && String(hdrQ).toLowerCase()
            !== (isNormal ? 'normal' : 'high')) {
          try { v.body && v.body.cancel(); } catch (e) {}
        } else {
          hit = v;
        }
      } else if (v) {
        try { v.body && v.body.cancel(); } catch (e) {}
      }
      settled++;
      notify();
    }).catch(() => { settled++; notify(); }));
    const waitStage = ms => new Promise(resolve => {
      if (hit || settled >= attempts.length) { resolve(hit); return; }
      const timer = setTimeout(() => resolve(hit), ms);
      waiters.push(v => { clearTimeout(timer); resolve(v); });
    });
    return {
      first: waitStage(120),
      full: waitStage(1000),
    };
  }

  // Recognition across ALL backends: a fast 200 {found:false} from the
  // first server must not end the search (video audio often fails on
  // one recognizer and hits on another — Altare also has AudD/STT).
  // Exact mode launches every backend at once (hit rate unchanged),
  // but no longer WAITS for every backend once the answer is settled:
  // each backend already majority-votes its own segments, so two
  // independent backends agreeing on title+artist is consensus and
  // finishes immediately; a single hit finishes after a short grace
  // with no conflicting hit. Previously the slowest sleeping backend
  // (Ample/sandbox, up to the 150s timeout) dictated recognition time
  // even when the primary pair had already agreed. Not-found still
  // requires every backend to answer (or the hard cap), so the
  // not-found rate does not change. STT transcript hits are weak:
  // they never trigger early exit and lose ties to real recognizers.
  function recVoteKey(h) {
    const norm = v => String(v || '').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
    return norm(h.artist) + '|' + norm(h.title);
  }
  async function backendRecognize(env, mediaUrl, mode, onStrongHit) {
    const { backends } = backendConfig(env);
    if (!backends.length) return null;
    const num = (v, d) => {
      const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d;
    };
    // 2026-12-31 speed pass (Lyc: recognition takes too long): the
    // 7s single-hit grace alone was most of the wait on the common
    // path. One backend already majority-votes its segments, so a
    // short no-conflict grace keeps the exactness check without
    // sitting idle; conflict/hard caps shrink the same way.
    const graceMs = num(env && env.GROVE_REC_GRACE_MS, 1800);
    const conflictCapMs = num(env && env.GROVE_REC_CONFLICT_MS, 12000);
    const hardCapMs = num(env && env.GROVE_REC_HARD_MS, 60000);
    const controllers = backends.map(() => new AbortController());
    return await new Promise(resolve => {
      let done = false, launched = 0, settled = 0, notFound = null;
      const exactHits = [];
      const timers = [];
      const finish = val => {
        if (done) return; done = true;
        timers.forEach(clearTimeout);
        controllers.forEach(c => { try { c.abort(); } catch (e) {} });
        resolve(val);
      };
      const strongHits = () => exactHits.filter(h => h.method !== 'stt');
      const finishBest = () => {
        const counts = {};
        exactHits.forEach(h => {
          const k = recVoteKey(h);
          counts[k] = (counts[k] || 0) + 1;
        });
        const ranked = exactHits.slice().sort((a, b) =>
          (counts[recVoteKey(b)] || 0) - (counts[recVoteKey(a)] || 0) ||
          ((b.method !== 'stt' ? 1 : 0) - (a.method !== 'stt' ? 1 : 0)) ||
          ((b.audio_features ? 1 : 0) - (a.audio_features ? 1 : 0)));
        const best = ranked[0];
        // Features describe the exact version heard (tempo/pitch):
        // only borrow them from a hit that voted for the SAME
        // title+artist, never from a conflicting version's hit.
        const bestKey = recVoteKey(best);
        const withFeat = ranked.find(h =>
          recVoteKey(h) === bestKey && h.audio_features);
        if (!best.audio_features && withFeat) {
          best.audio_features = withFeat.audio_features;
        }
        best.exact_votes = counts[recVoteKey(best)];
        finish(best);
      };
      // After a hit: consensus (2 agreeing) finishes at once; one hit
      // with no conflict finishes after the grace; conflicting hits
      // wait for a second vote, all-settled, or the conflict cap.
      let graceTimer = null, conflictTimer = null;
      const armEarlyExit = () => {
        if (done || mode !== 'exact') return;
        const strong = strongHits();
        if (!strong.length) return;
        const counts = {};
        strong.forEach(h => {
          const k = recVoteKey(h);
          counts[k] = (counts[k] || 0) + 1;
        });
        const top = Math.max(...Object.values(counts));
        const distinct = Object.keys(counts).length;
        const topKey = Object.keys(counts)
          .sort((a, b) => counts[b] - counts[a])[0];
        const hasFeatures = strong.some(h =>
          recVoteKey(h) === topKey && h.audio_features);
        if (top >= 2 && (hasFeatures || settled >= launched)) {
          finishBest(); return;
        }
        if (top >= 2 && !graceTimer) {
          // Consensus but no audio features yet: brief wait for a
          // features-carrying hit (exact-version matching uses them).
          graceTimer = setTimeout(() => { if (!done) finishBest(); },
            Math.min(graceMs, 1200));
          timers.push(graceTimer);
          return;
        }
        if (distinct === 1 && !graceTimer) {
          graceTimer = setTimeout(() => { if (!done) finishBest(); },
            graceMs);
          timers.push(graceTimer);
        }
        if (distinct > 1 && top < 2) {
          if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; }
          if (!conflictTimer) {
            conflictTimer = setTimeout(() => { if (!done) finishBest(); },
              conflictCapMs);
            timers.push(conflictTimer);
          }
        }
      };
      timers.push(setTimeout(() => {
        if (done) return;
        if (exactHits.length) finishBest();
        else finish(notFound);
      }, hardCapMs));
      // Hedged launch (like downloads): the two primary backends
      // start at once; the rest join at 2s/5s/8s/12s only if the
      // answer is not settled yet. Launching all six at once made
      // every backend fetch the whole media file through this
      // Worker simultaneously and contend; the common case now
      // finishes on the primary pair alone. A settled miss/error
      // with no hit still launches the next backend immediately
      // (below), so the not-found path does not wait out the hedge.
      const hedgeUnit = num(env && env.GROVE_REC_HEDGE_MS, 1000);
      const hedgeDelays = [0, 2, 3, 3, 4].map(n => n * hedgeUnit);
      const launch = i => {
        if (done || i >= backends.length || i < launched) return;
        launched = i + 1;
        if (i + 1 < backends.length) {
          timers.push(setTimeout(() => launch(i + 1),
            mode === 'exact' ? (hedgeDelays[i] ?? 4000) : 6000));
        }
        (async () => {
          const b = backends[i];
          const launchT0 = Date.now();
          try {
            // Wake ping fire-and-forget: the POST itself wakes a
            // sleeping app; awaiting /health first added a full
            // round trip (~1s) before every recognition attempt.
            if (i > 0 || b.url.includes('.ample.run')
                || b.url.includes('.instabox.tech')) wakePing(b);
            const timer = setTimeout(() => {
              try { controllers[i].abort(); } catch (e) {} }, hardCapMs);
            timers.push(timer);
            let resp, rec;
            try {
              resp = await fetchFn(b.url + '/recognize-search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json',
                  'X-Api-Key': b.key },
                body: JSON.stringify({ url: mediaUrl, mode: mode === 'exact' ? 'exact' : 'fast' }),
                signal: controllers[i].signal });
              // Deadline covers body consumption too, not just headers.
              rec = await resp.json().catch(() => null);
            } finally { clearTimeout(timer); }
            if (done) return;
            if (resp.ok && rec && rec.ok === true) {
              if (rec.found && String(rec.title || '').trim()) {
                logStage('recognize_backend', launchT0,
                  'winner=' + (i + 1) + ' method=' + (rec.method || ''));
                if (mode !== 'exact') { finish(rec); return; }
                exactHits.push(rec);
                if (!notFound) notFound = rec;
                settled++;
                // Let the caller overlap the catalog search with
                // the remaining consensus/grace wait.
                if (rec.method !== 'stt' && onStrongHit) {
                  try { onStrongHit(rec); } catch (e) {}
                }
                armEarlyExit();
                if (done) return;
                if (settled >= launched && launched >= backends.length) {
                  finishBest(); return;
                }
                return;
              } else if (!notFound) notFound = rec;
            }
          } catch (e) { if (done) return; }
          settled++;
          if (settled < launched) return;
          if (launched < backends.length) {
            // Miss/error with no hit: next backend now, not at the
            // hedge timer. With a hit already in, let the grace /
            // consensus logic finish without more fan-out.
            if (!strongHits().length) launch(launched);
            return;
          }
          if (mode === 'exact' && exactHits.length) {
            finishBest(); return;
          }
          finish(notFound); // null only when every backend errored
        })();
      };
      // Wake every backend up front (fire-and-forget) so a hedged
      // backend is already awake when its turn comes.
      if (mode === 'exact') backends.forEach(b => wakePing(b));
      launch(0);
    });
  }

  // Apify Shazam actor already configured for channel posting.
  // Started as a delayed hedge (see doSearch) only when no backend
  // has produced a hit after several seconds, and its result is
  // used only if every backend misses/errors — so the success path
  // and its exactness are unchanged, but a slow not-found no longer
  // pays backend time + Apify time back to back.
  async function apifyRecognize(env, mediaUrl) {
    const tokens = String((env && env.APIFY_TOKENS) || '')
      .split(',').map(t => t.trim()).filter(Boolean);
    for (const token of tokens) {
      try {
        const init = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioUrl: mediaUrl })
        };
        if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
          init.signal = AbortSignal.timeout(30000);
        }
        const r = await fetchFn(
          'https://api.apify.com/v2/acts/dev00~shazam-song-recognition-api'
          + '/run-sync-get-dataset-items?token='
          + encodeURIComponent(token) + '&timeout=60', init);
        if (!r.ok) continue;
        const items = await r.json().catch(() => null);
        const song = Array.isArray(items) ? items[0] : null;
        const title = String((song && (song.title || song.name)) || '')
          .trim();
        if (!title) return null; // actor answered: genuine no-match
        const artist = String(song.artist || song.artist_name
          || song.subtitle
          || (song.artists && song.artists[0] && song.artists[0].name)
          || '').trim();
        return { ok: true, found: true, method: 'apify_shazam',
          title, artist, audio_features: null };
      } catch (e) { /* try next token */ }
    }
    return null;
  }

  // Cache/wake warming: after a search, ping every backend health in
  // parallel (fire-and-forget) so sleeping Ample apps are awake by
  // the time the user taps download.
  function warmBackends(env) {
    try {
      backendConfig(env).backends.forEach(b => {
        const init = { method: 'GET' };
        if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
          init.signal = AbortSignal.timeout(20000);
        }
        Promise.resolve(fetchFn(b.url + '/health', init)).catch(() => {});
      });
    } catch (e) {}
  }


  // Popular-track cache warming (Lyc approved 2026-12-29): after a
  // track search, background-prefetch only the most popular results
  // so their verified backend cache is warm at tap time. Bounded:
  // top GROVE_PREFETCH_TOP (default 2, max 3) of the first 8 results
  // with popularity >= GROVE_PREFETCH_MIN_POPULARITY (default 0.45),
  // first 2 download backends only, isolate dedupe 30 min, backend
  // queue 1-concurrent/max-8 with failure cooldown. Skipped when a
  // Telegram file_id is already cached. GROVE_PREFETCH=0 disables.
  // Fire-and-forget: never delays results or a real download.
  // v6 file_id cache: older caches could hold a remix file (also_available
  // copy with same cover) or a lyric-less file forever. Entries are
  // JSON {file_id, lyrics, ts}; lyric-less entries expire in 30m so a
  // transient lyrics-lookup failure is retried, not locked in.
  const FILE_CACHE_PREFIX = 'sc_cache_v7_';
  const FILE_CACHE_NO_LYRICS_TTL_MS = 30 * 60 * 1000;
  function parseFileCache(raw) {
    if (!raw) return null;
    try {
      const v = JSON.parse(raw);
      if (v && v.file_id) {
        if (!v.lyrics && Date.now() - Number(v.ts || 0)
            > FILE_CACHE_NO_LYRICS_TTL_MS) return null;
        return String(v.file_id);
      }
    } catch (e) { /* plain v4 value: orphaned by prefix bump */ }
    return null;
  }
  function normTitleKey(x) {
    return String(x || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
      .trim();
  }
  function copyMatchesSnapshot(snap, c) {
    if (!c || !c.result_id) return false;
    if (String(c.cover_url || '') !== String(snap.cover_url || '')) return false;
    if (normTitleKey(c.title) !== normTitleKey(snap.title)) return false;
    if (normTitleKey(c.artist) !== normTitleKey(snap.artist)) return false;
    const tags = a => (Array.isArray(a) ? a.slice().sort().join(',') : '');
    if (tags(c.version_tags) !== tags(snap.version_tags)) return false;
    if (snap.duration_ms && c.duration_ms
        && Math.abs(Number(snap.duration_ms) - Number(c.duration_ms)) > 12000) return false;
    if (snap.isrc && c.isrc && String(snap.isrc) !== String(c.isrc)) return false;
    return true;
  }
  function fileCacheKeys(snap, quality) {
    // High keeps the existing v6 keys; normal is a different file
    // (128k) and must never serve/be served as high, or vice versa.
    const suffix = quality === 'normal' ? '_normal' : '';
    const coverKey = hashKey(upgradeCoverUrl(snap.cover_url || ''));
    return [FILE_CACHE_PREFIX + hashKey(snap.result_id) + '_' + coverKey + suffix,
      ...(Array.isArray(snap.also_available)
        ? snap.also_available.filter(c => copyMatchesSnapshot(snap, c))
          .map(c => FILE_CACHE_PREFIX + hashKey(c.result_id) + '_' + coverKey + suffix) : [])];
  }
  const prefetchSeen = new Map();
  // Speculative warming for ONE track+quality on the first two
  // healthy backends (bounded: 1 concurrent per backend, dedupe
  // 30min, skipped when a Telegram file_id is already cached).
  function prefetchOne(env, r, quality) {
    try {
      if (!env || String(env.GROVE_PREFETCH || '1') === '0') return;
      if (!r || !r.result_id || r.downloadable === false) return;
      const q = 'high'; // quality choice removed: always high exact
      const backends = backendConfig(env, 'download').backends
        .filter(b => !(backendDownUntil.get('download|' + b.url)
          > Date.now()))
        .slice(0, 2);
      if (!backends.length) return;
      const nowMs = Date.now();
      for (const [k, at] of prefetchSeen) {
        if (nowMs - at > 30 * 60 * 1000) prefetchSeen.delete(k);
      }
      const seenKey = String(r.result_id) + '|' + q + '|'
        + String(r.cover_url || '');
      if (prefetchSeen.has(seenKey)) return;
      if (prefetchSeen.size >= 256) prefetchSeen.clear();
      prefetchSeen.set(seenKey, nowMs);
      (async () => {
        try {
          const keys = fileCacheKeys(r, q);
          const hits = await Promise.all(keys.map(k =>
            settingGet(env, k).catch(() => null)));
          if (hits.some(h => parseFileCache(h))) return;
          const slim = Object.assign({}, r);
          delete slim.match_reasons; delete slim.popularity;
          delete slim.score;
          await Promise.all(backends.map(b => {
            wakePing(b);
            const init = { method: 'POST',
              headers: { 'Content-Type': 'application/json',
                'X-Api-Key': b.key },
              body: JSON.stringify({ result_id: r.result_id,
                snapshot: slim, quality: q }) };
            if (typeof AbortSignal !== 'undefined'
                && AbortSignal.timeout) {
              init.signal = AbortSignal.timeout(15000);
            }
            return Promise.resolve(
              fetchFn(b.url + '/prefetch-result', init))
              .then(resp => {
                try { resp.body && resp.body.cancel(); } catch (e) {}
              }).catch(() => {});
          }));
          logStage('prefetch', nowMs, 'queued=1 q=' + q);
        } catch (e) { /* warming only */ }
      })();
    } catch (e) { /* warming only */ }
  }
  function prefetchPopular(env, results) {
    try {
      if (!env || String(env.GROVE_PREFETCH || '1') === '0') return;
      if (!Array.isArray(results) || !results.length) return;
      const topN = Math.max(0, Math.min(3,
        parseInt(env.GROVE_PREFETCH_TOP || '2', 10) || 2));
      const minPop = Number(env.GROVE_PREFETCH_MIN_POPULARITY || 0.45);
      if (!topN) return;
      const cands = results.slice(0, 8)
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => r && r.result_id && r.downloadable !== false
          && Number(r.popularity || 0) >= (Number.isFinite(minPop) ? minPop : 0.45))
        .sort((a, b) => Number(b.r.popularity || 0) - Number(a.r.popularity || 0)
          || a.i - b.i)
        .slice(0, topN);
      if (!cands.length) return;
      cands.forEach(({ r }) => prefetchOne(env, r, 'high'));
    } catch (e) { /* warming only */ }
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
  async function claimDraft(env, draftId, from, to, preloaded) {
    // preloaded: draft already read by the caller in parallel with
    // other checks. The CAS below still guards against double-taps
    // and any change since that read.
    const loaded = preloaded !== undefined ? preloaded
      : await loadDraft(env, draftId);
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

  // Fast and Exact are independent: tapping one never locks the
  // other. Each mode may start once per draft (double-tap guard);
  // status stays pending so the other button remains usable.
  async function claimSearchMode(env, draftId, mode, preloaded) {
    let loaded = preloaded !== undefined ? preloaded : await loadDraft(env, draftId);
    for (let i = 0; i < 5; i++) {
      if (!loaded) return null;
      const { raw, draft } = loaded;
      if (now() - Number(draft.createdAt || 0) > DRAFT_TTL_MS) {
        await settingDelete(env, 'sc_draft_' + draftId); return null;
      }
      const started = Array.isArray(draft.modes_started) ? draft.modes_started : [];
      if (started.includes(mode)) return null;
      if (draft.status !== 'pending' && draft.status !== 'search' && draft.status !== 'exact') return null;
      const next = Object.assign({}, draft, { status: 'pending', modes_started: started.concat(mode) });
      if (await settingCas(env, 'sc_draft_' + draftId, raw, JSON.stringify(next))) return next;
      loaded = await loadDraft(env, draftId);
    }
    return null;
  }

  async function resetDraftPending(env, draftId, mode) {
    for (let i = 0; i < 5; i++) {
      const loaded = await loadDraft(env, draftId);
      if (!loaded) return false;
      if (now() - Number(loaded.draft.createdAt || 0) > DRAFT_TTL_MS) return false;
      // Only a search attempt may be reopened; never resurrect a
      // draft already claimed for post/mini-app.
      if (!['pending', 'search', 'exact'].includes(loaded.draft.status)) {
        return false;
      }
      const started = (Array.isArray(loaded.draft.modes_started) ? loaded.draft.modes_started : [])
        .filter(m => m !== mode);
      const next = Object.assign({}, loaded.draft, { status: 'pending', modes_started: started });
      if (await settingCas(env, 'sc_draft_' + draftId, loaded.raw,
          JSON.stringify(next))) return true;
      // CAS lost to a concurrent mode claim: reload and retry.
    }
    return false;
  }

  function primaryButton(draftId, isAdmin, kind, lang) {
    const L = str(lang);
    if (isAdmin) {
      return btn(L.post_channel, { callback_data: 'sc:post:' + draftId }, 'primary');
    }
    return null; // non-admin: no post/mini-app question, search only
  }

  function choiceKeyboard(draftId, isAdmin, kind, lang, withMiniApp) {
    const L = str(lang);
    const rows = [];
    const primary = primaryButton(draftId, isAdmin, kind, lang);
    if (primary) rows.push([primary]);
    // Recognition is exact-only (Lyc): no Fast download type.
    rows.push([
      btn(L.search_exact, { callback_data: 'sc:exact:' + draftId }, 'primary')
    ]);
    if (withMiniApp) {
      rows.push([btn(str(lang).add_miniapp,
        { callback_data: 'sc:mini:' + draftId }, 'primary')]);
    }
    return { inline_keyboard: rows };
  }

  // ---- Intercept: audio/video -------------------------------------------
  // Admin: post/search choice buttons («این قابلیت فقط برای ادمینه»).
  // Non-admin member: Exact-only button, no post question
  // («کاربر ها هم میتونن با فرستادن ویدیو یا موسیقی اون رو دریافت
  // کنن، فقط ازشون سوال نمیشه» — سوال پست پرسیده نمی‌شه).
  // Non-member: force-join.
  // Returns true when taken over. Flag off / active consuming state
  // (mysongs_upload/playlist/version/...) / error -> false, previous
  // behaviour unchanged. Leftover sc_awaiting_query never blocks media:
  // cleared first. Forwarded channel media treated like direct media.
  async function maybeInterceptMedia(m, origin, env, senderIsAdmin, ctx) {
    // Once side effects start (state cleared, draft saved, message
    // sent), a failure must not fall through to the legacy handler
    // with the original state already gone.
    let committed = false;
    try {
      if (!m || !m.chat) return false;
      const kind = m.audio ? 'audio' : (m.video || m.video_note) ? 'video' : null;
      if (!kind) return false;
      // Independent reads in parallel: flag (D1), state (D1), lang
      // (D1). A state-read error is only surfaced when the flag is on,
      // exactly as when the reads were serial.
      const [flagOn, stateRes, probedLang] = await Promise.all([
        flagEnabled(env),
        Promise.resolve().then(() => getState(m.chat.id, env))
          .then(v => ({ v }), e => ({ e })),
        langProbe(m.chat.id, env)
      ]);
      if (!flagOn) {
        if (senderIsAdmin) console.error('search_choice admin intercept fallthrough: flag_off');
        return false;
      }
      if (stateRes.e) throw stateRes.e;
      const state = stateRes.v;
      const lang = resolveLang(probedLang, null);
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
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      let needClear = false;
      if (stateType && stateType !== 'sc_awaiting_query'
          && !(senderIsAdmin && stateType === 'mysongs_upload')) {
        if (!senderIsAdmin) return false; // consuming flow (mysongs/...)
        needClear = true; // admin stale state: clear + choice below
      } else if (stateType === 'sc_awaiting_query') {
        needClear = true;
      }
      // Clearing the stale state, the membership check (Telegram) and
      // the cooldown read (D1) are independent: run them together.
      // The visible outcomes below are decided in the original order
      // (force-join before cooldown), and the state is cleared even
      // when membership fails, as before.
      committed = true;
      const clearP = (needClear && clearState)
        ? Promise.resolve().then(() => clearState(m.chat.id, env)).catch(() => {})
        : Promise.resolve();
      if (!senderIsAdmin) {
        const [, member, lastRaw] = await Promise.all([
          clearP,
          membershipOk(senderId, env),
          settingGet(env, 'sc_cool_' + senderId).catch(() => null)
        ]);
        if (!member) {
          if (sendForceJoin) await sendForceJoin(m.chat.id, env);
          return true;
        }
        const last = Number(lastRaw || 0);
        if (now() - last < SEARCH_COOLDOWN_MS) {
          const wait = Math.ceil((SEARCH_COOLDOWN_MS - (now() - last)) / 1000);
          await tgApi('sendMessage', {
            chat_id: m.chat.id, text: str(lang).cooldown(wait),
            reply_to_message_id: m.message_id || undefined
          }, env);
          return true;
        }
      } else {
        await clearP;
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
        lang,
        createdAt: now(),
        status: 'pending'
      };
      await settingSet(env, 'sc_draft_' + draftId, JSON.stringify(draft));
      // Non-admin gets Exact only (no post question, no Fast).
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
      return committed;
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
  async function offerPostAgain(env, draft, draftId, text, knownLang, mode) {
    const [resetOk, lang] = await Promise.all([
      resetDraftPending(env, draftId, mode),
      langOf(draft.chatId, env, draft.lang, knownLang)
    ]);
    const L = str(lang);
    await tgApi('sendMessage', {
      chat_id: draft.chatId,
      text,
      parse_mode: 'HTML',
      // No dead retry buttons when the draft expired / was claimed.
      reply_markup: resetOk ? { inline_keyboard: [[
        btn(L.search_exact, { callback_data: 'sc:exact:' + draftId }, 'primary')
      ]] } : undefined
    }, env);
  }

  async function doSearch(draft, draftId, origin, env, knownLang, mode) {
    // Exact-only recognition/download: legacy Fast/Both callbacks
    // are treated as Exact, never as a fast download.
    mode = 'exact';
    const chatId = draft.chatId;
    const lang = await langOf(chatId, env, draft.lang, knownLang);
    const L = str(lang);
    const { key } = backendConfig(env);
    if (!key) {
      await offerPostAgain(env, draft, draftId,
        L.not_configured, knownLang, mode);
      return;
    }
    const exp = Math.floor(now() / 1000) + 600;
    // «recognizing» status and stream-token signing are independent;
    // recognition itself still waits for both, and search still waits
    // for the recognition result (no speculative backend quota use).
    const [, token] = await Promise.all([
      tgApi('sendMessage', { chat_id: chatId, text: mode === 'exact' ? L.recognizing_exact : mode === 'both' ? L.recognizing_both : L.recognizing }, env),
      signAudioStreamToken(draft.fileId, 'worker_shazam', exp,
        env && env.BOT_TOKEN)
    ]);
    const mediaUrl = origin + '/audio/' + encodeURIComponent(draft.fileId) +
      (token ? ('?st=' + encodeURIComponent(token) + '&exp=' + exp + '&suid=worker_shazam') : '');

    const sentSecs = Number((draft.audio && draft.audio.duration) ||
      (draft.video && draft.video.duration) || 0);
    const sentDurationMs = sentSecs > 0 ? Math.round(sentSecs * 1000) : 0;
    const versionHint = [
      draft.audio && draft.audio.title, draft.audio && draft.audio.file_name,
      draft.video && draft.video.file_name, draft.caption
    ].filter(Boolean).join(' ').slice(0, 300);
    const runSearch = async (m, r0) => {
      if (!r0 || !r0.found || !String(r0.title || '').trim()) return null;
      const t = String(r0.title).trim(), a = String(r0.artist || '').trim();
      try {
        // backendJson = D1 metadata cache first, backend gather
        // only on a miss. null = service failure; a successful
        // empty results array stays a valid empty search.
        const j = await backendJson(env, '/search', {
          query: (t + ' ' + a).trim(), title: t, artist: a,
          duration_ms: sentDurationMs || (r0.duration ? Math.round(Number(r0.duration) * 1000) : undefined),
          exact_version: m === 'exact', exact_mode: m === 'exact', fast: m === 'fast',
          baseline_duration_ms: r0.duration ? Math.round(Number(r0.duration) * 1000) : undefined,
          identity_spotify_id: r0.spotify_id || undefined,
          identity_isrc: r0.isrc || undefined,
          version_hint: versionHint,
          sources: ['spotify', 'ytmusic', 'soundcloud', 'deezer', 'itunes'],
          limit: m === 'exact' ? 30 : SEARCH_LIMIT
        }, 60000);
        return (j && Array.isArray(j.results)) ? j : null;
      } catch (e) { return null; }
    };

    let rec = null, recFast = null, recExact = null;
    const recT0 = Date.now();
    // Recognition cache: the same Telegram file (file_unique_id is
    // content-stable across chats/users) never needs recognizing
    // twice. Only confident hits are cached (never STT transcripts,
    // never not-found), for 7 days.
    const recCacheKey = draft.fileUniqueId
      ? 'sc_rec_v1_' + draft.fileUniqueId : '';
    if (recCacheKey) {
      try {
        const raw = await settingGet(env, recCacheKey);
        const cached = raw ? JSON.parse(raw) : null;
        if (cached && cached.found && cached.title
            && Date.now() - Number(cached._ts || 0) < 7 * 86400000) {
          rec = cached;
        }
      } catch (e) { rec = null; }
    }
    // Speculative search: start the catalog search on the first
    // strong hit, overlapping the consensus/grace wait. Reused
    // only when the final recognition is the same track; a failed
    // or empty speculative search falls back to a normal search
    // with the final identity fields.
    let specSearch = null;
    let sawStrongHit = false;
    const onStrongHit = hit => {
      sawStrongHit = true;
      if (!specSearch && hit.audio_features) {
        specSearch = { key: recVoteKey(hit),
          promise: runSearch('exact', hit).catch(() => null) };
      }
    };
    if (!rec) {
      // Apify hedge: if no backend has hit after 10s, start Apify
      // in parallel; used only on a full backend miss.
      let apifyPromise = null;
      const apifyHedgeMs = Number(env && env.GROVE_REC_APIFY_HEDGE_MS);
      const apifyTimer = setTimeout(() => {
        if (!sawStrongHit) {
          apifyPromise = apifyRecognize(env, mediaUrl)
            .catch(() => null);
        }
      }, Number.isFinite(apifyHedgeMs) && apifyHedgeMs >= 0
        ? apifyHedgeMs : 10000);
      try {
        rec = await backendRecognize(env, mediaUrl, mode, onStrongHit);
      } catch (e) { rec = null; }
      clearTimeout(apifyTimer);
      if (!rec || !rec.found || !String(rec.title || '').trim()) {
        const apify = await (apifyPromise
          || apifyRecognize(env, mediaUrl).catch(() => null));
        if (apify) rec = apify;
      } else if (apifyPromise) {
        apifyPromise.catch(() => {}); // backend hit wins; ignore
      }
      if (recCacheKey && rec && rec.found && rec.title
          && rec.method !== 'stt') {
        settingSet(env, recCacheKey,
          JSON.stringify({ ...rec, _ts: Date.now() }))
          .catch(() => {});
      }
    }
    logStage('recognize', recT0, 'ok=' + (rec ? 1 : 0));

    if (!rec) {
      await offerPostAgain(env, draft, draftId,
        L.recognize_failed, knownLang, mode);
      return;
    }
    const title = String(rec.title || '').trim();
    const artist = String(rec.artist || '').trim();
    if (!rec.found || !title) {
      await offerPostAgain(env, draft, draftId,
        L.not_found, knownLang, mode);
      return;
    }

    const searchT0 = Date.now();
    let search = null, searchFailed = false, results = [];
    if (mode === 'both') {
      const [sFast, sExact] = await Promise.all([runSearch('fast', recFast), runSearch('exact', recExact)]);
      search = sExact || sFast;
      // Either leg failing with no results at all is an outage,
      // not a proven empty catalog.
      searchFailed = (!sFast && recFast && recFast.found)
        || (!sExact && recExact && recExact.found);
      const exactResults = ((sExact && sExact.results) || []).map(r => Object.assign({}, r, {
        exact_required: true,
        sent_features: (recExact && recExact.audio_features) || null,
        sent_duration_ms: sentDurationMs || null, _mode: 'exact'
      }));
      const fastResults = ((sFast && sFast.results) || []).map(r => Object.assign({}, r, { _mode: 'fast' }));
      const seen = new Set();
      for (const r of exactResults.concat(fastResults)) {
        const k1 = String(r.result_id || '');
        const k2 = [r.source, r.track_id || r.id || '', String(r.artist || '').toLowerCase().trim(),
          String(r.title || '').toLowerCase().trim(), r.duration_ms || ''].join('|');
        if ((k1 && seen.has(k1)) || seen.has(k2)) continue;
        if (k1) seen.add(k1); seen.add(k2); results.push(r);
      }
      results = results.slice(0, 40);
    } else {
      if (specSearch && specSearch.key === recVoteKey(rec)) {
        search = await specSearch.promise;
        if (!search || !search.results || !search.results.length) {
          search = await runSearch(mode, rec);
        }
      } else {
        search = await runSearch(mode, rec);
      }
      searchFailed = !search;
      results = search && Array.isArray(search.results) ? search.results : [];
      if (mode === 'exact') {
        results = results.map(r => Object.assign({}, r, {
          exact_required: true, sent_features: rec.audio_features || null,
          sent_duration_ms: sentDurationMs || null
        }));
      }
    }
    logStage('recognize_search', searchT0, 'ok=' + (results.length ? 1 : 0));
    if (!results.length) {
      await offerPostAgain(env, draft, draftId,
        searchFailed ? L.error
          : L.identified_no_results(escapeHtml(artist), escapeHtml(title)),
        knownLang, mode);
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
      mode,
      exact_tags: (search && search.exact
        && search.exact.inferred_version_tags) || [],
      createdAt: now()
    }));

    const session = {
      draftId, kind: draft.kind, isAdmin: draft.isAdmin !== false,
      identified: { title, artist }, results, lang, mode,
      exact_tags: (search && search.exact
        && search.exact.inferred_version_tags) || []
    };
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: resultsText(session, 0, lang),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: resultsRows(session, resultsId, 0, lang) }
    }, env);
    prefetchPopular(env, results);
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
    const L = str(lang);
    let text = session.header || L.results_header(
      escapeHtml(idf.artist || ''), escapeHtml(idf.title || ''));
    // Exact/both context survives pagination (persisted mode/tags).
    if (!session.header && session.mode === 'exact') {
      text += '\n' + L.exact_header(
        escapeHtml((session.exact_tags || []).join(', ')));
    } else if (!session.header && session.mode === 'both') {
      text += '\n' + L.both_header;
    }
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

  async function doPage(cq, resultsId, page, env, knownLang) {
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id) || cq.from.id;
    const [raw, probedLang] = await Promise.all([
      settingGet(env, 'sc_results_' + resultsId),
      knownLang ? Promise.resolve(knownLang) : langProbe(chatId, env)
    ]);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = resolveLang(probedLang, session && session.lang);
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
    const [member, draftLoaded] = await Promise.all([
      membershipOk(cq.from.id, env),
      (!session.kind && session.draftId)
        ? loadDraft(env, session.draftId).catch(() => null)
        : Promise.resolve(null)
    ]);
    if (!member) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    if (draftLoaded) session.kind = draftLoaded.draft.kind;
    try {
      const kb = { inline_keyboard: resultsRows(session, resultsId, page, lang) };
      // Paging while a download runs: persist the new page as the
      // latest rows in D1 (download/page run in separate DO
      // isolates, so in-memory state cannot see each other). The
      // download restore then re-renders this page, not page 1.
      const busyState = await mutateMarkupState(env,
        markupKey(chatId, cq.message.message_id), null, (st) => {
          if (!st) return false;
          st.rows = kb.inline_keyboard;
          return true;
        }).catch(() => null);
      if (busyState && Object.keys(busyState.busy || {}).length) {
        kb.inline_keyboard = renderBusyRows(busyState);
      }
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
    } catch (e) {
      if (!/message is not modified/i.test(String(e && e.message || e))) {
        console.error('search_choice page edit error:',
          e && e.message ? e.message : e);
      }
    }
  }

  // Cover art for sendAudio thumbnail: https only, jpeg/png, <=2MB.
  // Any failure returns null and the audio is sent without a cover.

  // Largest known cover variant; original kept as fallback.
  function upgradeCoverUrl(url) {
    let u = String(url || '');
    if (!u.startsWith('https://')) return u;
    u = u.replace(/\/\d+x\d+bb\./, '/1200x1200bb.');
    u = u.replace(/-(large|t300x300|badge|small|tiny|mini|stream)\.(jpg|png)/, '-t500x500.$2');
    u = u.replace(/=w\d+-h\d+[^?]*/, '=w1200-h1200-l90-rj');
    u = u.replace(/=s\d+[^?]*/, '=s1200');
    u = u.replace(/\/vi\/([A-Za-z0-9_-]{11})\/(hq|mq|sd|default)[^/]*\.jpg/, '/vi/$1/maxresdefault.jpg');
    return u;
  }

  async function fetchCover(coverUrl) {
    const coverT0 = Date.now();
    try {
      const candidates = [upgradeCoverUrl(coverUrl), String(coverUrl || '')].filter((v,i,a)=>v&&a.indexOf(v)===i);
      for (const url of candidates) { try { const got = await fetchCoverOnce(url, coverT0); if (got) return got; } catch(e){} }
      logStage('cover_fetch', coverT0, 'have=0'); return null;
    } catch(e){ logStage('cover_fetch', coverT0, 'have=0'); return null; }
  }
  async function fetchCoverOnce(url, coverT0) {
    try {
      if (!url.startsWith('https://')) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
      const init = {};
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) {
        init.signal = AbortSignal.timeout(15000);
      }
      const r = await fetchFn(url, init);
      if (!r || !r.ok) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
      const type = String((r.headers && r.headers.get
        && r.headers.get('content-type')) || '').toLowerCase();
      const declared = Number(r.headers && r.headers.get
        && r.headers.get('content-length'));
      if (declared > 2 * 1024 * 1024) {
        logStage('cover_fetch', coverT0, 'have=0'); return null;
      }
      let buf;
      if (r.body && typeof r.body.getReader === 'function') {
        // Enforce the cap while reading, not after buffering.
        const reader = r.body.getReader();
        const chunks = []; let total = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > 2 * 1024 * 1024) {
            try { await reader.cancel(); } catch (e) {}
            logStage('cover_fetch', coverT0, 'have=0'); return null;
          }
          chunks.push(value);
        }
        buf = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
        buf = buf.buffer;
      } else {
        buf = await r.arrayBuffer();
      }
      if (!buf || !buf.byteLength || buf.byteLength > 2 * 1024 * 1024) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
      const head = new Uint8Array(buf.slice(0, 8));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      if (!isJpeg && !isPng) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
      if (type && !type.includes('image/') && !type.includes('octet-stream')) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
      logStage('cover_fetch', coverT0, 'have=1');
      return {
        blob: new Blob([buf], { type: isPng ? 'image/png' : 'image/jpeg' }),
        filename: isPng ? 'cover.png' : 'cover.jpg'
      };
    } catch (e) { logStage('cover_fetch', coverT0, 'have=0'); return null; }
  }

  // Post-send bookkeeping (file cache / indexing / metadata) must
  // never make a delivered track look stuck or hold GET ALL's final
  // message hostage. The work keeps running if it is merely slow;
  // only the caller's wait is bounded.
  function settleWithin(promise, ms) {
    let timer = null;
    return Promise.race([
      Promise.resolve(promise).catch(() => null),
      new Promise(resolve => {
        timer = setTimeout(() => resolve(null), Math.max(1, ms));
      })
    ]).finally(() => { if (timer) clearTimeout(timer); });
  }

  // ---- Download chosen result (exact snapshot only) ------------------------
  // Returns { ok, fileId, messageId, cached, error } — error is an STR
  // key (dl_no_exact / dl_unavailable / dl_no_service / not_configured).
  // quiet=true (GET ALL, inline selection) suppresses per-track
  // status messages; the caller reports/edits status itself. The
  // audio is always sent to chatId exactly once (cover card first);
  // an inline top message is never transformed into a second copy
  // of the audio (Lyc: «اون ترک بالایی حذف شه» — card + audio below,
  // once). The caller removes/marks that top message afterwards.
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
    // Fill information gaps (exact copies, genre/date/lyrics) from
    // the D1 metadata cache; displayed identity never changes.
    snapshot = await withCachedTrackInfo(env, snapshot);
    const duration = Number(snapshot.duration_ms) > 0
      ? Math.round(Number(snapshot.duration_ms) / 1000) : undefined;
    // v6: older caches could serve a remix also_available file (same cover)
    // or a lyric-less file forever; both orphaned. also_available
    // hits must match title/artist/tags/duration/ISRC, not just cover.
    const quality = 'high'; // always high exact; legacy normal upgraded
    const cacheKeys = fileCacheKeys(snapshot, quality);
    const cacheT0 = Date.now();
    const cachedHits = await Promise.all(cacheKeys.map(k =>
      settingGet(env, k).catch(() => null)));
    const cachedFileId = cachedHits.map(parseFileCache).find(Boolean) || null;
    logStage('download_cache', cacheT0, 'hit=' + (cachedFileId ? 1 : 0));
    if (cachedFileId) {
      // Index (file_id known) and cover-card preparation (dedupe
      // read) are independent; the card itself is still sent before
      // the audio and can deep-link straight to the indexed song.
      const prepP = o.prepare
        ? Promise.resolve().then(() => o.prepare({ dedupeOnly: true }))
            .catch(() => null)
        : Promise.resolve(null);
      if (o.onFileId) { try { await o.onFileId(cachedFileId); } catch (e) {} }
      await prepP;
      let cardPending = null;
      if (o.beforeSend) {
        const cardT0 = Date.now();
        try { cardPending = await o.beforeSend(); } catch (e) {}
        logStage('card', cardT0, 'cached=1');
      }
      try {
        const upT0 = Date.now();
        const sent = await tgApi('sendAudio', {
          chat_id: chatId,
          audio: cachedFileId,
          title: snapshot.title || undefined,
          performer: snapshot.artist || undefined,
          duration
        }, env);
        logStage('upload', upT0, 'cached=1');
        // Report delivery before any post-send bookkeeping: GET ALL's
        // counter must move when the file reaches the chat, not when
        // indexing/cache writes eventually settle.
        if (o.onSent) {
          try { Promise.resolve(o.onSent()).catch(() => {}); } catch (e) {}
        }
        // Card dedupe write overlapped the audio send above.
        if (cardPending) {
          await settleWithin(cardPending,
            Number(env && env.GROVE_POST_SEND_WAIT_MS) || 15000);
        }
        return {
          ok: true, fileId: cachedFileId, cached: true,
          messageId: sent && sent.result ? sent.result.message_id : null
        };
      } catch (e) {
        if (cardPending) { try { await cardPending; } catch (e2) {} }
        // Definitive invalid cached file_id: evict and fall through
        // to the exact-download path instead of failing forever on
        // this cache key. Other errors keep the cache entry.
        if (!/wrong (remote )?file identifier|invalid file_?id/i
            .test(String(e && e.message || e))) {
          return fail('dl_no_service');
        }
        await Promise.all(cacheKeys.map(k => settingDelete(env, k).catch(() => {})));
      }
    }
    const { key } = backendConfig(env);
    if (!key) return fail('not_configured');
    // Overlap everything that does not depend on the exact file:
    // «downloading» status, cover-thumbnail fetch (same cover, same
    // validation, just started now instead of after the download),
    // and cover-card preparation (dedupe/song lookup/mini URL).
    // The card message itself is still sent only after the exact
    // download succeeds and before the audio upload, so a 409/failure
    // still sends no card and no file, exactly as before.
    const statusP = quiet ? Promise.resolve()
      : tgApi('sendMessage', { chat_id: chatId, text: L.downloading }, env)
          .catch(() => {});
    const coverP = fetchCover(snapshot.cover_url);
    const prepP = o.prepare
      ? Promise.resolve().then(() => o.prepare({})).catch(() => null)
      : Promise.resolve(null);
    const slim = { ...snapshot };
    delete slim.match_reasons; delete slim.popularity; delete slim.score;
    if (Array.isArray(slim.also_available))
      slim.also_available = slim.also_available.slice(0, 5);
    slim.exact_required = true;
    const payload = { result_id: snapshot.result_id, snapshot: slim, quality, exact_required: true };
    const backendT0 = Date.now();
    // Direct Telegram fetch: backend keeps the verified file and
    // returns a one-time URL; Telegram downloads it itself (<=20MB
    // by URL), skipping the Worker transfer leg. Any failure falls
    // back to the streaming upload below. Old backends without the
    // endpoint (404/throw) fall back immediately.
    let urlInfo = null;
    let resp = null;
    let lyricsEmbedded = false;
    try {
      const probe = backendCacheProbe(env, payload);
      let urlResp = await probe.first;
      if (!urlResp) {
        const raceAbort = new AbortController();
        const raceP = backendDownloadRace(env, payload, 300000,
          '/download-result-url', { signal: raceAbort.signal });
        urlResp = await Promise.race([
          raceP,
          probe.full.then(hit => {
            if (hit) {
              try { raceAbort.abort(); } catch (e) {}
              return hit;
            }
            return raceP;
          }),
        ]);
      }
      if (urlResp && urlResp.status === 409) {
        // Stored information is never deleted (Lyc 2026-12-31); the
        // backend exact check still rejects a non-exact copy, and a
        // fresh search overwrites this row with newer information.
        logStage('download_backend', backendT0, 'ok=0');
        await statusP;
        return fail('dl_no_exact');
      }
      if (urlResp && urlResp.ok) {
        const info = await urlResp.json().catch(() => null);
        if (info && (info.file_url || info.file_path)
            && Number(info.size) > 0
            && (!info.quality
                || String(info.quality).toLowerCase() === quality)) {
          lyricsEmbedded = !!info.lyrics_embedded;
          urlInfo = info;
          urlInfo._backendUrl = urlResp._backendUrl || '';
        }
      }
    } catch (e) { /* fall back to streaming upload */ }
    if (!urlInfo) {
      // One retry on a transient service failure (502/429/auth):
      // p3rest hoodtrap reported "unavailable" 2026-12-31 although
      // every backend could stream the exact item minutes later.
      // A 409 exact verdict is definitive and never retries.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          resp = await backendDownloadRace(env, payload, 300000,
            '/download-result', { allowOld: true });
        } catch (e) {
          if (attempt === 0) {
            await new Promise(r => setTimeout(r, 800));
            continue;
          }
          logStage('download_backend', backendT0, 'ok=0');
          await statusP; // keep status-before-error message order
          return fail('dl_no_service');
        }
        if (resp && resp.ok) break;
        if (!resp || resp.status === 409 || attempt === 1) break;
        try { resp.body && resp.body.cancel(); } catch (e) {}
        resp = null;
        await new Promise(r => setTimeout(r, 800));
      }
      if (resp.status === 409) {
        // No-delete rule: keep stored information (see above).
        logStage('download_backend', backendT0, 'ok=0');
        await statusP;
        return fail('dl_no_exact');
      }
      if (!resp.ok) {
        logStage('download_backend', backendT0, 'ok=0');
        await statusP;
        return fail('dl_unavailable');
      }
      lyricsEmbedded = !!(resp.headers && resp.headers.get
        && resp.headers.get('x-lyrics-embedded') === '1');
    }
    logStage('download_backend', backendT0, 'ok=1');
    const extRaw = String((urlInfo && urlInfo.file_ext)
      || (resp && resp.headers && resp.headers.get
        && resp.headers.get('x-file-ext')) || 'mp3')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = ['mp3','m4a','mp4','flac','ogg','opus','webm','wav'].includes(extRaw) ? extRaw : 'mp3';
    const mime = { mp3:'audio/mpeg', m4a:'audio/mp4', mp4:'audio/mp4', flac:'audio/flac',
      ogg:'audio/ogg', opus:'audio/ogg', webm:'audio/webm', wav:'audio/wav' }[ext];
    const filename = ([snapshot.artist, snapshot.title].filter(Boolean).join(' - ')
      || 'song').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.' + ext;
    await prepP;
    await statusP;
    const fields = {
      chat_id: chatId,
      title: snapshot.title || '',
      performer: snapshot.artist || ''
    };
    if (duration) fields.duration = duration;
    // The cover blob is only needed for a multipart fallback upload.
    // Telegram fetching the verified file by URL must not wait for a
    // slow cover CDN: the exact MP3 already carries its embedded
    // cover, and Bot API thumbnails are multipart-only. Resolve the
    // already-running cover fetch lazily inside uploadStream().
    let extraFiles;
    let coverResolved = false;
    const ensureCover = async () => {
      if (coverResolved) return;
      coverResolved = true;
      const coverWaitT0 = Date.now();
      const cover = await coverP;
      logStage('cover_wait', coverWaitT0, 'have=' + (cover ? 1 : 0));
      if (cover) {
        fields.thumbnail = 'attach://thumbnail';
        extraFiles = { thumbnail: cover };
      }
    };
    // Cover info card first, then the audio (Lyc: «اول کاور بیاد بعد آهنگ»).
    let cardPending = null;
    if (o.beforeSend) {
      const cardT0 = Date.now();
      try { cardPending = await o.beforeSend(); } catch (e) {}
      logStage('card', cardT0, 'cached=0');
    }
    // Streaming upload of a verified response body (fallback path,
    // also used for >20MB files Telegram will not fetch by URL).
    const uploadStream = async (streamResp, knownSize) => {
      await ensureCover();
      const size = Number(knownSize)
        || Number(streamResp.headers && streamResp.headers.get
          && streamResp.headers.get('content-length'));
      let blob;
      if (streamResp.body && size > 0) {
        blob = { stream: streamResp.body, size, type: mime };
      } else {
        const bytes = await streamResp.arrayBuffer();
        if (!bytes || !bytes.byteLength) throw new Error('empty');
        blob = new Blob([bytes], { type: mime });
      }
      return await tgApiForm('sendAudio', fields,
        'audio', blob, filename, env, extraFiles);
    };
    let sent = null;
    const upT0 = Date.now();
    if (urlInfo) {
      const rawUrl = String(urlInfo.file_url || '');
      const fileUrl = rawUrl.startsWith('https://') ? rawUrl
        : (urlInfo._backendUrl && String(urlInfo.file_path || '').startsWith('/')
          ? String(urlInfo._backendUrl).replace(/\/+$/, '') + urlInfo.file_path : '');
      if (fileUrl && Number(urlInfo.size) <= 20 * 1024 * 1024) {
        try {
          // No thumbnail parameter here: Bot API thumbnails only
          // apply to multipart uploads, so a hi-res cover URL could
          // only slow/reject this direct fetch and force a retry.
          // The embedded APIC cover in the exact MP3 is unchanged.
          sent = await tgApi('sendAudio', {
            chat_id: chatId,
            audio: fileUrl,
            title: snapshot.title || undefined,
            performer: snapshot.artist || undefined,
            duration
          }, env);
          logStage('upload', upT0, 'via=url');
        } catch (e) { sent = null; }
      }
      if (!sent) {
        // Fallback: stream the same temp file through the Worker.
        try {
          if (!fileUrl) throw new Error('missing_file_url');
          const fr = await fetchFn(fileUrl, { method: 'GET' });
          if (fr && fr.ok) sent = await uploadStream(fr, urlInfo.size);
        } catch (e) { sent = null; }
      }
      if (!sent) {
        // Temp file already consumed/gone: re-download and stream.
        try {
          const again = await backendDownloadRace(env, payload, 300000,
            '/download-result', { allowOld: true });
          if (again && again.ok) {
            lyricsEmbedded = !!(again.headers && again.headers.get
              && again.headers.get('x-lyrics-embedded') === '1');
            sent = await uploadStream(again, 0);
          }
        } catch (e) { sent = null; }
      }
    } else {
      try { sent = await uploadStream(resp, 0); }
      catch (e) { sent = null; }
    }
    if (!sent) {
      logStage('upload', upT0, 'ok=0');
      if (cardPending) { try { await cardPending; } catch (e2) {} }
      return fail('dl_no_service');
    }
    logStage('upload', upT0, 'ok=1');
    if (o.onSent) {
      try { Promise.resolve(o.onSent()).catch(() => {}); } catch (e) {}
    }
    const fileId = sent && sent.result && sent.result.audio
      ? sent.result.audio.file_id : null;
    if (fileId) {
      // Cache write, indexing (+ card-button edit) and the card
      // dedupe write are independent of each other: run together,
      // but bound the wait so slow D1/overflow writes cannot stall
      // the next GET ALL track after this file already arrived.
      await settleWithin(Promise.all([
        Promise.all(cacheKeys.map(k => settingSet(env, k,
          JSON.stringify({ file_id: fileId, lyrics: lyricsEmbedded,
            ts: Date.now() })).catch(() => {}))),
        // Information only: this snapshot verified downloadable.
        rememberTrackInfo(env, [snapshot]),
        o.onFileId
          ? Promise.resolve().then(() => o.onFileId(fileId)).catch(() => {})
          : Promise.resolve(),
        cardPending
          ? Promise.resolve(cardPending).catch(() => {})
          : Promise.resolve()
      ]), Number(env && env.GROVE_POST_SEND_WAIT_MS) || 15000);
    } else if (cardPending) {
      await settleWithin(cardPending,
        Number(env && env.GROVE_POST_SEND_WAIT_MS) || 15000);
    }
    return {
      ok: true, fileId,
      messageId: sent && sent.result ? sent.result.message_id : null
    };
  }

  async function loadResultsSession(cq, resultsId, env, knownLang) {
    // Inline-message callbacks may carry no cq.message (inline result
    // posted in another chat); fall back to the user's private chat.
    const inlineId = cq.inline_message_id || null;
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id)
      || cq.from.id;
    const [raw, probedLang] = await Promise.all([
      settingGet(env, 'sc_results_' + resultsId),
      knownLang ? Promise.resolve(knownLang) : langProbe(chatId, env)
    ]);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    if (!session) {
      // Inline session writes overlap the answer; if this tap beat
      // the D1 write (same isolate), rebuild from the descriptor
      // kept at answer time and heal the stored copy.
      const desc = isolateState(env).sessions.get(String(resultsId));
      if (desc && desc.kind === 'track'
          && now() - Number(desc.createdAt || 0) <= RESULTS_TTL_MS) {
        session = cloneJson(desc.session);
        await settingSet(env, 'sc_results_' + resultsId,
          JSON.stringify(session)).catch(() => {});
      }
    }
    const lang = resolveLang(probedLang, session && session.lang);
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
      if (inlineId) {
        // Deny the tapper only; editing the shared inline message
        // would strip the owner's keyboard too.
        await tgApi('answerCallbackQuery', {
          callback_query_id: cq.id, text: str(lang).not_yours,
          show_alert: true
        }, env).catch(() => {});
      } else {
        await notify(str(lang).not_yours);
      }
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
  // visible title+artist row); their metadata is not overwritten,
  // except empty cover/album/genre are backfilled from this exact
  // download's snapshot — a row first created without a cover (older
  // download, channel/user row) otherwise stayed coverless in the
  // Mini App forever even though the download card showed the cover.
  async function indexSearchSong(env, userId, snapshot, fileId) {
    try {
      if (!fileId || !env || !env.MY_DB) return null;
      // Independent lookups together; file_id match still wins over
      // the title+artist match, exactly as when they were serial.
      const [byFile, byName] = await Promise.all([
        env.MY_DB.prepare(
          'SELECT rowid AS id, artwork_url, album, genre FROM songs WHERE file_id=? LIMIT 1'
        ).bind(String(fileId)).first().catch(() => null),
        env.MY_DB.prepare(
          'SELECT rowid AS id, artwork_url, album, genre FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) AND file_id IS NOT NULL AND (channel_msg_id > 0 OR owner_id=?) ORDER BY CASE WHEN channel_msg_id > 0 THEN 0 ELSE 1 END, rowid DESC LIMIT 1'
        ).bind(String(snapshot.title || ''), String(snapshot.artist || ''),
          Number(userId) || 0).first().catch(() => null)
      ]);
      const existing = (byFile && Number(byFile.id) > 0) ? byFile
        : (byName && Number(byName.id) > 0) ? byName : null;
      if (existing) {
        const cover = upgradeCoverUrl(snapshot.cover_url);
        // Same file_id: the displayed cover is this file's cover, so
        // it also replaces a different stored one. Title+artist reuse
        // may be another copy, so there only an empty cover is filled.
        const artwork = (existing === byFile && cover)
          ? cover : (String(existing.artwork_url || '').trim() || cover);
        const album = String(existing.album || '').trim()
          || String(snapshot.album || '');
        const genre = String(existing.genre || '').trim()
          || String(snapshot.genre || '');
        if (artwork !== String(existing.artwork_url || '')
            || album !== String(existing.album || '')
            || genre !== String(existing.genre || '')) {
          await env.MY_DB.prepare(
            'UPDATE songs SET artwork_url=?, album=?, genre=? WHERE rowid=?'
          ).bind(artwork, album, genre, Number(existing.id))
            .run().catch(() => null);
        }
        return Number(existing.id);
      }
      const title = String(snapshot.title || 'Unknown Title');
      const artist = String(snapshot.artist || 'Unknown Artist');
      const album = String(snapshot.album || '');
      const genre = String(snapshot.genre || '');
      const artwork = upgradeCoverUrl(snapshot.cover_url);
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
      appUrl = String(env.APP_URL).replace(/\/+$/, '') + '/app?v=20261231v335&lang='
        + encodeURIComponent(lang) + (songId ? '&song=' + songId : '');
    }
    return appUrl;
  }

  // DeezLoad-style track info card: large cover + Track/Artist/Album/
  // Date caption (known fields only) with a Mini Player button under
  // the cover, deep-linking to song=<id> when known. One card per
  // results session + track.
  //
  // Split into prepare + send so the reads (dedupe, existing-song
  // lookup, mini-player URL) can overlap the backend download while
  // the card message itself is still sent only after the exact
  // download succeeds and before the audio. The dedupe write is
  // returned as a pending promise so it can overlap the audio send /
  // indexing instead of delaying them; callers always await it
  // before finishing.
  async function prepareTrackInfoCard(userId, snapshot, lang, env, origin, resultsId, presetSongId, dedupeOnly) {
    try {
      const dedupeKey = 'sc_card_' + hashKey((resultsId || '') + '|' + snapshot.result_id);
      let songId = Number(presetSongId) > 0 ? Number(presetSongId) : null;
      const [deduped, foundId] = await Promise.all([
        settingGet(env, dedupeKey).catch(() => null),
        (!songId && !dedupeOnly)
          ? env.MY_DB.prepare(
              'SELECT rowid AS id FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) AND file_id IS NOT NULL AND (channel_msg_id > 0 OR owner_id=?) ORDER BY CASE WHEN channel_msg_id > 0 THEN 0 ELSE 1 END, rowid DESC LIMIT 1'
            ).bind(String(snapshot.title || ''), String(snapshot.artist || ''),
              Number(userId) || 0).first()
              .then(row => (row && Number(row.id) > 0 ? Number(row.id) : null))
              .catch(() => null)
          : Promise.resolve(null)
      ]);
      if (!songId) songId = foundId;
      const appUrl = (!deduped && songId)
        ? await miniPlayerUrl(origin, lang, userId, env, songId)
        : null;
      return { dedupeKey, deduped: !!deduped, songId, appUrl };
    } catch (e) { return null; /* info card never blocks the download */ }
  }

  // Returns { messageId, pending } — pending is the dedupe write.
  async function sendTrackInfoCard(chatId, userId, snapshot, lang, env, origin, resultsId, presetSongId, prepared) {
    let claimedKey = null;
    try {
      const L = str(lang);
      const prep = prepared || await prepareTrackInfoCard(
        userId, snapshot, lang, env, origin, resultsId, presetSongId, false);
      if (!prep || prep.deduped) return { messageId: null, pending: null };
      // Atomic dedupe claim before sending (prepare's read alone is
      // a check-then-send race). Released below if sending fails.
      const claimToken = String(now()) + ':' + newId();
      const claimRes = await env.MY_DB.prepare(
        'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING'
      ).bind(prep.dedupeKey, claimToken).run().catch(() => null);
      if (claimRes && claimRes.meta
          && Number(claimRes.meta.changes || 0) === 0) {
        return { messageId: null, pending: null };
      }
      if (claimRes) claimedKey = prep.dedupeKey;
      const songId = Number(presetSongId) > 0 ? Number(presetSongId) : prep.songId;
      const appUrl = (prep.appUrl && songId === prep.songId)
        ? prep.appUrl
        : await miniPlayerUrl(origin, lang, userId, env, songId);
      const lines = ['🎧 ' + L.track_label + ': <b>' + escapeHtml(snapshot.title || '') + '</b>'];
      if (snapshot.artist) lines.push('👤 ' + L.artist_label + ': ' + escapeHtml(snapshot.artist));
      if (snapshot.album) lines.push('💿 ' + L.album_label + ': ' + escapeHtml(snapshot.album));
      const date = snapshot.release_date || (snapshot.year ? String(snapshot.year) : '');
      if (date) lines.push('📅 ' + L.date_label + ': ' + escapeHtml(String(date)));
      const caption = lines.join('\n');
      // web_app buttons are private-chat only; omit in groups.
      const kb = appUrl && appUrl.startsWith('https://')
          && Number(chatId) === Number(userId)
        ? { inline_keyboard: [[btn(L.play_mini, { web_app: { url: appUrl } }, 'primary')]] }
        : undefined;
      const cover = upgradeCoverUrl(snapshot.cover_url);
      let sentMsg = null;
      if (cover.startsWith('https://')) {
        try {
          sentMsg = await tgApi('sendPhoto', { chat_id: chatId, photo: cover, caption, parse_mode: 'HTML', reply_markup: kb }, env);
        } catch (e) { sentMsg = null; }
      }
      if (!sentMsg) {
        sentMsg = await tgApi('sendMessage', { chat_id: chatId, text: caption, parse_mode: 'HTML', reply_markup: kb }, env);
      }
      // Dedupe already claimed atomically above; pending kept for
      // callers that overlap/await it (already resolved).
      return {
        messageId: sentMsg && sentMsg.result ? sentMsg.result.message_id : null,
        pending: claimedKey ? Promise.resolve() : null
      };
    } catch (e) {
      if (claimedKey) await settingDelete(env, claimedKey);
      return { messageId: null, pending: null };
    }
  }

  // Cover-first card + indexing hooks for downloadOne. Cached file:
  // onFileId runs first (card preparation overlaps it), card button
  // already deep-links. Fresh file: card preparation overlaps the
  // backend download, the card goes first (cover before audio), then
  // after the upload the track is indexed and the card button is
  // edited to song=<id>. With deferIndex, that index+edit runs while
  // the caller removes/marks the top inline message; settle() must be
  // awaited before the request finishes.
  function cardHooks(chatId, userId, snapshot, lang, env, origin, resultsId, withCard, hookOpts) {
    let cardMsgId = null;
    let indexedId = null;
    let prepared = null;
    let indexPending = null;
    const deferIndex = !!(hookOpts && hookOpts.deferIndex);
    const skipIndex = false; // high exact downloads are indexed
    const runIndex = async (fileId) => {
      if (skipIndex) return; // 128k file must not enter the library
      const idxT0 = Date.now();
      indexedId = await indexSearchSong(env, userId, snapshot, fileId);
      if (indexedId && cardMsgId) {
        const appUrl = await miniPlayerUrl(origin, lang, userId, env, indexedId);
        if (appUrl && appUrl.startsWith('https://')
            && Number(chatId) === Number(userId)) {
          await tgApi('editMessageReplyMarkup', {
            chat_id: chatId, message_id: cardMsgId,
            reply_markup: { inline_keyboard: [[
              btn(str(lang).play_mini, { web_app: { url: appUrl } }, 'primary')
            ]] }
          }, env).catch(() => {});
        }
      }
      logStage('index', idxT0, 'ok=' + (indexedId ? 1 : 0));
    };
    return {
      prepare: async (prepOpts) => {
        if (withCard === false) return null;
        prepared = await prepareTrackInfoCard(userId, snapshot, lang,
          env, origin, resultsId, indexedId,
          !!(prepOpts && prepOpts.dedupeOnly));
        return prepared;
      },
      beforeSend: async () => {
        // Collection track click (album/playlist/artist card already
        // showed the cover): audio only, no track info card (Lyc).
        if (withCard === false) return null;
        const card = await sendTrackInfoCard(chatId, userId, snapshot,
          lang, env, origin, resultsId, indexedId, prepared);
        cardMsgId = card.messageId;
        return card.pending;
      },
      onFileId: async (fileId) => {
        if (deferIndex && cardMsgId) {
          indexPending = runIndex(fileId).catch(() => {});
          return;
        }
        await runIndex(fileId);
      },
      settle: async () => {
        if (indexPending) { try { await indexPending; } catch (e) {} }
      }
    };
  }


  // While a download runs, the tapped button itself reads
  // «⬇️ Downloading...» (localized) with a no-op callback so it
  // cannot be tapped again (Lyc screenshot: status said downloading
  // but the button still said Download). Bot-message buttons are
  // transformed in place from cq.message.reply_markup (preserving
  // page/other rows exactly) and restored afterwards — on failure
  // so the user can retry, on success so the list stays usable.
  function downloadingKb(lang) {
    return [[btn(str(lang).downloading_btn,
      { callback_data: 'sc:noop' }, 'success')]];
  }
  // Busy-button state per message, shared by concurrent downloads
  // from the same list: each download marks only its own button and
  // restores only its own. (Before, every download captured the
  // current rows and restored them wholesale, so a second download
  // captured the first one's «Downloading...»/noop button and
  // restored it permanently — other buttons looked dead.) Markup
  // edits for one message are serialized on a promise chain.
  function markupKey(chatId, messageId) {
    return 'sc_markup_' + hashKey(chatId + ':' + messageId);
  }
  function renderBusyRows(state) {
    const busy = state.busy || {};
    return (state.rows || []).map(row => (Array.isArray(row) ? row : []).map(b => {
      if (b && b.callback_data && busy[b.callback_data]) {
        return Object.assign({}, b, {
          text: (state.labels || {})[b.callback_data], callback_data: 'sc:noop' });
      }
      return b;
    }));
  }
  // Shared markup state in D1 with CAS: download and page callbacks
  // run in separate Durable Object isolates. mutator(state|null)
  // returns false to abort (no write). initialRows seeds a new state.
  async function mutateMarkupState(env, key, initialRows, mutator) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const raw = await settingGet(env, key);
      let state = null;
      try { state = raw ? JSON.parse(raw) : null; } catch (e) { state = null; }
      if (!state && initialRows) {
        state = { rows: initialRows, busy: {}, labels: {}, version: 0 };
      }
      if (!mutator(state)) return state;
      state.version = Number(state.version || 0) + 1;
      state.updatedAt = now();
      const value = JSON.stringify(state);
      if (raw == null) {
        const res = await env.MY_DB.prepare(
          'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING'
        ).bind(key, value).run();
        if (res && res.meta && Number(res.meta.changes || 0) > 0) return state;
        continue;
      }
      if (await settingCas(env, key, raw, value)) return state;
    }
    return null;
  }
  async function editMarkupFromState(env, key, chatId, messageId, state) {
    let current = state;
    for (let i = 0; i < 3 && current; i++) {
      await tgApi('editMessageReplyMarkup', {
        chat_id: chatId, message_id: messageId,
        reply_markup: { inline_keyboard: renderBusyRows(current) }
      }, env).catch(() => {});
      // If a page tap landed while this edit was in flight, render
      // the newer page instead of leaving the stale one on screen.
      const raw = await settingGet(env, key).catch(() => null);
      let latest = null;
      try { latest = raw ? JSON.parse(raw) : null; } catch (e) { latest = null; }
      if (!latest || Number(latest.version || 0) <= Number(current.version || 0)) break;
      current = latest;
    }
  }
  async function markButtonDownloading(cq, lang, env) {
    const msg = cq && cq.message;
    const rows = msg && msg.reply_markup && msg.reply_markup.inline_keyboard;
    if (!msg || !msg.chat || !msg.message_id || !Array.isArray(rows)
        || !cq.data) return async () => {};
    const key = markupKey(msg.chat.id, msg.message_id);
    let marked = false;
    const state = await mutateMarkupState(env, key, rows, (st) => {
      if (!st.rows.flat().some(b => b && b.callback_data === cq.data)
          && !(st.busy || {})[cq.data]) return false;
      st.busy = st.busy || {}; st.labels = st.labels || {};
      st.busy[cq.data] = (st.busy[cq.data] || 0) + 1;
      st.labels[cq.data] = str(lang).downloading_btn;
      marked = true;
      return true;
    }).catch(() => null);
    if (!marked || !state) return async () => {};
    await editMarkupFromState(env, key, msg.chat.id, msg.message_id, state);
    let restored = false;
    return async () => {
      if (restored) return;
      restored = true;
      const latest = await mutateMarkupState(env, key, null, (st) => {
        if (!st) return false;
        st.busy = st.busy || {}; st.labels = st.labels || {};
        const left = (st.busy[cq.data] || 1) - 1;
        if (left > 0) st.busy[cq.data] = left;
        else { delete st.busy[cq.data]; delete st.labels[cq.data]; }
        return true;
      }).catch(() => null);
      // Restore only this button on the latest page rows.
      if (latest) await editMarkupFromState(env, key, msg.chat.id, msg.message_id, latest);
    };
  }
  async function doDownload(cq, resultsId, index, env, origin, opts) {
    const quality = 'high';
    const loaded = await loadResultsSession(cq, resultsId, env,
      opts && opts.knownLang);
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
      const restoreBtn = await markButtonDownloading(cq, loaded.lang, env);
      try {
        await downloadOne(loaded.chatId, snapshot, loaded.lang, env,
          Object.assign({ quality },
            cardHooks(loaded.chatId, cq.from.id, snapshot, loaded.lang, env, origin, resultsId,
              !loaded.session.collection, { quality })));
      } finally {
        await restoreBtn();
      }
      return;
    }
    // Inline track selection: status/errors edit the top inline
    // message in place; on success the cover card + exact audio are
    // in the private chat once and the top message is removed/✅.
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
    // The «downloading» edit overlaps the download itself; it is
    // awaited before any later edit of the same inline message, so
    // the message still goes downloading -> removed/✅/error in
    // order. Indexing + card-button edit (deferIndex) likewise
    // overlap removing the top message and are settled before
    // returning.
    //
    // The audio goes to the private chat exactly once, after the
    // cover card. The top inline track message is NOT transformed
    // into a duplicate audio player (Lyc): it is deleted when its
    // chat/message id is available, otherwise edited to a minimal
    // ✅, and left as-is only if both fail.
    const statusP = editInlineText(label + '\n' + L.downloading, downloadingKb(loaded.lang));
    const hooks = cardHooks(cq.from.id, cq.from.id, snapshot, loaded.lang,
      env, origin, resultsId, undefined, { deferIndex: true, quality });
    let res;
    try {
      res = await downloadOne(cq.from.id, snapshot, loaded.lang, env,
        Object.assign({ quiet: true, quality }, hooks));
    } catch (e) {
      console.error('search_choice inline download error:',
        e && e.message ? e.message : e);
      await statusP;
      await editInlineText(label + '\n' + L.dl_no_service, retryKb);
      await hooks.settle();
      return;
    }
    await statusP;
    if (!res.ok) {
      await editInlineText(
        label + '\n' + (L[res.error] || L.dl_unavailable), retryKb);
      await hooks.settle();
      return;
    }
    let removed = false;
    if (cq.message && cq.message.chat && cq.message.message_id) {
      try {
        await tgApi('deleteMessage', {
          chat_id: cq.message.chat.id,
          message_id: cq.message.message_id
        }, env);
        removed = true;
      } catch (e) { removed = false; /* fall through to ✅ edit */ }
    }
    if (!removed) {
      await editInlineText('✅', null);
    }
    await hooks.settle();
  }

  // GET ALL: every collection track, sequentially, exact path only.
  async function doGetAllInner(cq, resultsId, env, knownLang, quality) {
    const loaded = await loadResultsSession(cq, resultsId, env, knownLang);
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
    let ok = 0, failed = 0, failedService = 0;
    // Tracks still download/send strictly one by one in order.
    // Progress is reported for EVERY processed track and, for a
    // successful send, immediately from downloadOne's onSent hook
    // before post-send indexing/cache work. (The old every-third
    // edit left a 5-track run showing 0/5 while files were already
    // in the chat.) Edits are serialized and coalesced to the
    // newest count; a failed edit retries once with that newest
    // count instead of being silently dropped.
    const indexPending = [];
    let reported = 0;
    let progressQueued = 0;
    let progressClosed = false;
    let progressChain = Promise.resolve();
    const reportProgress = (done) => {
      if (!progressId || progressClosed) return;
      const target = Math.min(tracks.length, Math.max(0, done));
      if (target <= reported || target <= progressQueued) return;
      progressQueued = target;
      progressChain = progressChain.then(async () => {
        if (progressClosed || progressQueued <= reported) return;
        for (let editAttempt = 0; editAttempt < 2; editAttempt++) {
          const sending = progressQueued;
          try {
            await tgApi('editMessageText', {
              chat_id: chatId, message_id: progressId,
              text: L.get_all_progress(sending, tracks.length)
            }, env);
            reported = Math.max(reported, sending);
            return;
          } catch (e) {
            if (progressClosed) return;
            if (editAttempt === 0) {
              await new Promise(resolve => setTimeout(resolve,
                Number(env && env.GROVE_PROGRESS_RETRY_MS) || 1000));
              if (progressClosed || progressQueued <= reported) return;
            }
          }
        }
        // Let a later track/final message try again rather than
        // pinning this count as if the edit had landed.
        progressQueued = reported;
      }).catch(() => { progressQueued = reported; });
    };
    for (let i = 0; i < tracks.length; i++) {
      let outcome = { ok: false, error: 'dl_no_service' };
      const track = tracks[i];
      for (let attempt = 0; attempt < 2 && !outcome.ok; attempt++) {
        const attemptT0 = Date.now();
        try { outcome = await downloadOne(chatId, track, lang, env,
          { quiet: true, quality,
            onSent: () => reportProgress(i + 1),
            onFileId: (fid) => {
              if (quality === 'normal') return;
              indexPending.push(indexSearchSong(env, cq.from.id, track, fid)
                .catch(() => null));
            } }); }
        catch (e) { outcome = { ok: false, error: 'dl_no_service' }; }
        // Only a service failure retries; no-exact is a verdict.
        // A failure that already burned a long backend race does
        // not get a second multi-minute attempt inside GET ALL:
        // count it and move on so the run always completes.
        if (!outcome.ok && outcome.error === 'dl_no_exact') break;
        if (!outcome.ok && Date.now() - attemptT0 > 75000) break;
      }
      if (outcome.ok) ok++;
      else if (outcome.error === 'dl_no_exact') failed++;
      else failedService++;
      reportProgress(i + 1);
    }
    // Final completion must not wait forever on a progress edit or
    // indexing. Bound both waits; if a progress edit is still in
    // flight after the bound, send completion as a fresh message
    // so a stale edit cannot overwrite it.
    let progressSettled = true;
    let progressTimer = null;
    await Promise.race([
      progressChain,
      new Promise(resolve => {
        progressTimer = setTimeout(() => {
          progressSettled = false; resolve();
        }, Number(env && env.GROVE_PROGRESS_WAIT_MS) || 10000);
      })
    ]);
    if (progressTimer) clearTimeout(progressTimer);
    progressClosed = true;
    await settleWithin(Promise.all(indexPending),
      Number(env && env.GROVE_GET_ALL_INDEX_WAIT_MS) || 15000);
    const doneText = L.get_all_done(ok, failed, failedService);
    if (progressId && progressSettled) {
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
  async function doZipInner(cq, resultsId, env, knownLang, quality) {
    const loaded = await loadResultsSession(cq, resultsId, env, knownLang);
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
    const statusP = tgApi('sendMessage',
      { chat_id: chatId, text: L.zip_preparing }, env).catch(() => {});
    // Essential snapshot fields only (request body stays small),
    // information gaps filled from the D1 metadata cache first.
    const enriched = await Promise.all(
      tracks.map(t => withCachedTrackInfo(env, t)));
    const snapshots = enriched.map(t => ({
      result_id: t.result_id, source: t.source,
      source_track_id: t.source_track_id, title: t.title,
      artist: t.artist, album: t.album, genre: t.genre,
      year: t.year, release_date: t.release_date,
      duration_ms: t.duration_ms, cover_url: t.cover_url,
      url: t.url, version_tags: t.version_tags, isrc: t.isrc,
      lyrics: t.lyrics,
      also_available: (t.also_available || []).slice(0, 3)
    }));
    let resp;
    const zipT0 = Date.now();
    try {
      resp = await backendPost(env, '/download-zip', { snapshots, quality }, 900000);
    } catch (e) {
      logStage('zip_backend', zipT0, 'ok=0');
      await statusP;
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_failed }, env);
      return;
    }
    await statusP; // preparing message before error/document, as before
    if (resp.status === 413) {
      logStage('zip_backend', zipT0, 'ok=0');
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_too_large }, env);
      return;
    }
    if (!resp.ok) {
      logStage('zip_backend', zipT0, 'ok=0');
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_failed }, env);
      return;
    }
    try {
      const bytes = await resp.arrayBuffer();
      logStage('zip_backend', zipT0, 'ok=1');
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
    } catch (e) {
      logStage('zip_backend', zipT0, 'ok=0');
      await tgApi('sendMessage', { chat_id: chatId, text: L.zip_failed }, env)
        .catch(() => {});
    }
  }


  // GET ALL / ZIP buttons also read «⬇️ Downloading...» while they
  // run and are restored afterwards (retry on failure).
  async function withDownloadingButton(cq, env, knownLang, fn) {
    let lang = null;
    try {
      lang = resolveLang(await (knownLang || langProbe(
        (cq.message && cq.message.chat && cq.message.chat.id) || cq.from.id,
        env)), null);
    } catch (e) { lang = 'en'; }
    const restoreBtn = await markButtonDownloading(cq, lang, env);
    try { return await fn(); } finally { await restoreBtn(); }
  }
  async function doGetAll(cq, resultsId, env, knownLang, quality) {
    return withDownloadingButton(cq, env, knownLang,
      () => doGetAllInner(cq, resultsId, env, knownLang, 'high'));
  }
  async function doZip(cq, resultsId, env, knownLang, quality) {
    return withDownloadingButton(cq, env, knownLang,
      () => doZipInner(cq, resultsId, env, knownLang, 'high'));
  }

  // Quality choice removed (Lyc, 2026-12-31): every download
  // starts immediately as high-quality exact MP3.

  // BACK: return to the 2x2 search menu for the original query.
  async function doBack(cq, resultsId, env, knownLang) {
    const loaded = await loadResultsSession(cq, resultsId, env, knownLang);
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
      const [flagOn, member, probedLang] = await Promise.all([
        flagEnabled(env), membershipOk(senderId, env),
        langProbe(chatId, env)
      ]);
      if (!flagOn) return false;
      if (!member) {
        if (sendForceJoin) await sendForceJoin(chatId, env);
        return true;
      }
      const lang = resolveLang(probedLang, null);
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
      const [flagOn, stateRes, probedLang] = await Promise.all([
        flagEnabled(env),
        Promise.resolve().then(() => getState(m.chat.id, env))
          .then(v => ({ v }), e => ({ e })),
        langProbe(m.chat.id, env)
      ]);
      if (!flagOn) return false;
      if (stateRes.e) throw stateRes.e;
      const state = stateRes.v;
      if (state && state.state_type && state.state_type !== 'sc_awaiting_query') {
        return false; // another flow consumes this text
      }
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      if (!senderIsAdmin && !(await membershipOk(senderId, env))) {
        if (sendForceJoin) await sendForceJoin(m.chat.id, env);
        return true;
      }
      const lang = resolveLang(probedLang, null);
      const queryId = newId();
      // Persist the query before consuming the awaiting state, so a
      // failed write does not lose both.
      await settingSet(env, 'sc_query_' + queryId, JSON.stringify({
        userId: senderId, chatId: m.chat.id, query: text, lang,
        createdAt: now()
      }));
      if (state && state.state_type === 'sc_awaiting_query' && clearState) {
        await Promise.resolve().then(() => clearState(m.chat.id, env))
          .catch(() => {});
      }
      await sendMenu(m.chat.id, text, lang, env, m.message_id);
      return true;
    } catch (e) {
      console.error('search_choice text intercept error:', e && e.message ? e.message : e);
      return false;
    }
  }

  async function backendJson(env, path, payload, timeoutMs, opts) {
    const bopts = opts || {};
    // D1 metadata cache: a repeated search/catalog request returns
    // the stored information immediately instead of re-gathering it
    // from five sources on a backend. Only clean, non-empty
    // responses are stored; errors/empty results never pin.
    const cacheable = path === '/search' || path.endsWith('-tracks')
      || path.startsWith('/search-');
    let infoKey = null;
    const requestedLimit = Number(payload.limit || 0);
    if (cacheable) {
      const normPayload = { ...payload };
      for (const f of ['query', 'title', 'artist']) {
        if (typeof normPayload[f] === 'string') {
          normPayload[f] = normPayload[f].trim().toLowerCase()
            .replace(/\s+/g, ' ');
        }
      }
      if (Array.isArray(normPayload.sources)) {
        normPayload.sources = [...normPayload.sources].sort();
      }
      // One cache entry per search regardless of the caller's
      // limit/fast flag: hourly ingestion (limit 20) and bot search
      // then serve inline (limit 8) and vice versa. The stored
      // _grove_limit records how many results were requested; a
      // truncated entry only serves requests it can fully cover.
      delete normPayload.limit;
      delete normPayload.fast;
      infoKey = infoCacheKey('search', { path, payload: normPayload });
      const hitT0 = Date.now();
      const cached = bopts.force ? null : await infoCacheGet(env, infoKey,
        path.endsWith('-tracks') ? INFO_CATALOG_TTL_MS
          : INFO_SEARCH_TTL_MS);
      const cachedLimit = cached
        ? Number(cached._grove_limit || (cached.results || []).length) : 0;
      const cachedCovers = cached && Array.isArray(cached.results)
        && (cachedLimit >= requestedLimit
          || cached.results.length < cachedLimit);
      if (cached && cached.ok === true && cachedCovers
          && Array.isArray(cached.results) && cached.results.length) {
        logStage('info_cache', hitT0, 'hit=1 path=' + path);
        if (path === '/search' && !bopts.noPrefetch) warmBackends(env);
        if (!bopts.noPrefetch
            && (path === '/search' || path.endsWith('-tracks'))) {
          prefetchPopular(env, cached.results);
        }
        return cached;
      }
      logStage('info_cache', hitT0, 'hit=0 path=' + path);
    }
    let r = bopts.hedge ? await backendPostHedged(env, path, payload, timeoutMs || 20000, bopts.hedgeMs) : await backendPost(env, path, payload, timeoutMs || 60000);
    if (path === '/search' && r.ok && !bopts.noPrefetch) warmBackends(env);
    if (bopts.onStatus) { try { bopts.onStatus(r.status); } catch (e) {} }
    let data = await r.json().catch(() => null);
    if (r.ok && !data) {
      // Live 2026-12-30: Instabox proxy intermittently returns 200
      // with Content-Length set but an empty/truncated body. That
      // is a service failure, not "no results": demote that backend
      // for non-download calls and retry once on the next backend.
      try { if (r._backendUrl) noteBackendResult(r._backendUrl, false, 'other'); } catch (e) {}
      r = await backendPost(env, path, payload, timeoutMs || 60000);
      data = await r.json().catch(() => null);
    }
    if (!bopts.noPrefetch && r.ok && data && Array.isArray(data.results)
        && (path === '/search' || path.endsWith('-tracks'))) {
      prefetchPopular(env, data.results);
    }
    if (!r.ok || !data || data.ok !== true) return null;
    if (infoKey && Array.isArray(data.results) && data.results.length
        && !(data.source_errors
          && Object.keys(data.source_errors).length)) {
      // Store information only (response + per-track snapshots).
      // Inline passes deferCacheWrite: the write overlaps the
      // answer (kept alive by ctx.waitUntil) instead of delaying
      // it; other callers keep the awaited guarantee.
      const stored = { ...data, _grove_limit: requestedLimit
        || data.results.length };
      const writeP = Promise.all([
        infoCachePut(env, infoKey, stored),
        (path === '/search' || path.endsWith('-tracks'))
          ? rememberTrackInfo(env, data.results)
          : Promise.resolve()
      ]);
      if (bopts.deferCacheWrite) {
        if (bopts.background) bopts.background(writeP);
        else writeP.catch(() => {});
      } else {
        await writeP;
      }
    }
    return data;
  }

  async function storeResultsSession(env, userId, chatId, results, header, lang, collection, fixedId) {
    const resultsId = fixedId || newId();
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
    const total = Math.max(results.length, Number(item.track_count) || 0);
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
    const cover = upgradeCoverUrl(item.cover_url);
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
  async function doOpen(cq, type, itemId, catId, index, env, opts) {
    const chatId = (cq.message && cq.message.chat && cq.message.chat.id)
      || cq.from.id;
    const knownSession = opts && 'knownSession' in opts
      ? opts.knownSession : undefined;
    const [raw, probedLang] = await Promise.all([
      (catId && knownSession === undefined)
        ? settingGet(env, 'sc_cat_' + catId).catch(() => null)
        : Promise.resolve(null),
      (opts && opts.knownLang)
        ? Promise.resolve(opts.knownLang) : langProbe(chatId, env)
    ]);
    let session = knownSession !== undefined ? knownSession : null;
    if (knownSession === undefined && raw) {
      try { session = JSON.parse(raw); } catch (e) { session = null; }
    }
    if (session && now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      session = null; // stale enrichment only; itemId still opens it
    }
    const lang = resolveLang(probedLang, session && session.lang);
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
    // «searching» status overlaps the backend tracks fetch; it is
    // awaited before the error/collection message, preserving order.
    const statusP = tgApi('sendMessage',
      { chat_id: chatId, text: L.searching }, env)
      .then(v => ({ v }), e => ({ e }));
    let data = null;
    const openT0 = Date.now();
    try {
      data = await backendJson(env, spec.tracks,
        { [spec.idKey]: itemId, limit: SEARCH_LIMIT });
    } catch (e) {
      console.error('search_choice open backend error:', e && e.message ? e.message : e);
      data = null;
    }
    logStage('open_backend', openT0, 'ok=' + (data ? 1 : 0));
    const statusRes = await statusP;
    if (statusRes.e) {
      // A failed progress message must not discard fetched results.
      console.error('search_choice open status error:',
        statusRes.e && statusRes.e.message ? statusRes.e.message : statusRes.e);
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
    if (!item.track_count && info.track_count) item.track_count = info.track_count;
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
    if (thumb && String(thumb).startsWith('https://')) {
      article.thumbnail_url = thumb;
      article.thumb_url = thumb;
    }
    return article;
  }

  async function handleInlineQuery(iq, origin, env, ctx) {
    const inlineT0 = Date.now();
    const userId = Number(iq.from && iq.from.id);
    // Clean room invite share (.room <token>): the posted message carries
    // only invite text + a Join button; no raw https:// address is shown.
    // Validated against the hashed room token in D1, before the search
    // flag/membership gates (sharing an invite is not a search).
    const roomShareMatch = String(iq.query || '').trim().match(/^\.room\s+([a-zA-Z0-9_-]{8,64})$/);
    if (roomShareMatch) {
      const answerRoom = results => tgApi('answerInlineQuery', {
        inline_query_id: iq.id, results, cache_time: 0, is_personal: true
      }, env).catch(() => {});
      try {
        const token = roomShareMatch[1];
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
        const tokenHash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
        const room = await env.MY_DB.prepare(
          'SELECT name, closed, deleted FROM rooms WHERE token_hash=?'
        ).bind(tokenHash).first();
        if (!room || room.closed || room.deleted) return answerRoom([]);
        const lang = resolveLang(await langProbeCached(userId, env), null);
        const L = str(lang);
        const inviteText = (L.room_invite_text || STR.en.room_invite_text)(escapeHtml(String(room.name || '').slice(0, 80)));
        return answerRoom([inlineArticle(
          'room:' + hashKey(token),
          L.room_invite_title || STR.en.room_invite_title,
          String(room.name || '').slice(0, 120),
          null,
          inviteText,
          [[{ text: L.room_join_btn || STR.en.room_join_btn, url: 'https://t.me/grovemusicbot?startapp=room_' + token }]]
        )]);
      } catch (e) {
        console.error('search_choice room inline error:', e && e.message ? e.message : e);
        return answerRoom([]);
      }
    }
    const { type, query } = parseInlineQuery(iq.query);
    const answer = (results, extra) => tgApi('answerInlineQuery', Object.assign({
      inline_query_id: iq.id, results, cache_time: 3600, is_personal: true
    }, extra || {}), env).catch(e => {
      console.error('search_choice inline answer error:',
        e && e.message ? e.message : e);
    });
    // Fetch exact results (D1 info cache inside backendJson first,
    // hedged backend second backend after 250ms) and remember them
    // in-isolate for the next keystroke. Cache writes are deferred
    // off the answer path via ctx.waitUntil.
    const pendingBackground = [];
    const fetchInlineData = async () => {
      const backendT0 = Date.now();
      const data = type === 'track'
        ? await backendJson(env, '/search', {
            query, sources: ['spotify','ytmusic','soundcloud','deezer','itunes'],
            limit: 8, fast: true
          }, 20000, { hedge: true, hedgeMs: 250,
            deferCacheWrite: true,
            background: p => { pendingBackground.push(background(ctx, p)); } })
        : await backendJson(env, CATALOG[type].search,
            { query, limit: 8 }, 20000,
            { hedge: true, hedgeMs: 250,
              deferCacheWrite: true,
              background: p => { pendingBackground.push(background(ctx, p)); } });
      logStage('inline_backend', backendT0, 'ok=' + (data ? 1 : 0));
      if (data) rememberInlineData(env, type, query, data);
      return data;
    };
    const refreshInlineInBackground = () => {
      const st = isolateState(env);
      const key = type + '|' + normInlineQuery(query);
      if (st.refresh.has(key)) return;
      const p = fetchInlineData().catch(() => null)
        .finally(() => st.refresh.delete(key));
      st.refresh.set(key, p);
      background(ctx, p);
    };
    try {
      // Deterministic session id per user+type+query within a
      // 5-minute bucket: a repeated identical inline query reuses
      // the same session instead of writing a duplicate one.
      const bucket = Math.floor(now() / (5 * 60 * 1000));
      const sessionId = query
        ? 'i' + hashKey(userId + '|' + type + '|' + query.toLowerCase()
            + '|' + bucket)
        : null;
      const sessionKey = sessionId
        ? (type === 'track' ? 'sc_results_' : 'sc_cat_') + sessionId : null;
      // Gates in parallel, isolate-cached (membership positive
      // only). Outcomes decided in the original order
      // (flag -> membership -> empty query -> results); the
      // backend is never called for a non-member or flag off, and
      // gate/empty answers are never Telegram-cached.
      const [flagOn, probedLang, member] = await Promise.all([
        flagEnabledCached(env),
        langProbeCached(userId, env),
        membershipOkCached(userId, env)
      ]);
      const lang = resolveLang(probedLang, null);
      const L = str(lang);
      if (!flagOn) return answer([], { cache_time: 0 });
      if (!member) {
        return answer([], { cache_time: 0,
          switch_pm_text: L.join_pm, switch_pm_parameter: 'join' });
      }
      if (!query) {
        return answer([], { cache_time: 0,
          switch_pm_text: L.type_to_search, switch_pm_parameter: 'search' });
      }
      // Cache-first: exact isolate hit, else filtered prefix hit
      // while typing (exact query refreshes in background), else
      // D1 info cache / hedged backend via fetchInlineData.
      let data = null;
      let cacheHit = false;
      let prefixHit = false;
      const isolateHit = inlineDataFromIsolate(env, type, query);
      if (isolateHit) {
        data = isolateHit.data;
        cacheHit = true;
        prefixHit = !isolateHit.exact;
        if (isolateHit.stale) refreshInlineInBackground();
      } else {
        data = await fetchInlineData();
      }
      const items = data && Array.isArray(data.results)
        ? data.results.slice(0, 8) : [];
      if (!items.length) {
        logStage('inline_search', inlineT0, 'cache=' + (cacheHit ? 1 : 0));
        return answer([], { cache_time: 60 });
      }
      const answerExtra = prefixHit ? { cache_time: 0 } : undefined;
      // Session descriptor kept in-isolate before answering: the
      // D1 session write overlaps the answer below, and a tap that
      // beats it rebuilds from this descriptor (loadResultsSession
      // / chosen), so removing the await cannot lose the session.
      const desc = isolateState(env).sessions.get(String(sessionId));
      const descFresh = desc && desc.userId === userId
        && desc.lang === lang
        && now() - Number(desc.createdAt || 0) < 5 * 60 * 1000;

      if (type === 'track') {
        const header = L.tracks_header(escapeHtml(query));
        const reuse = descFresh && desc.kind === 'track'
          && desc.session.header === header
          && JSON.stringify(desc.session.results) === JSON.stringify(items);
        let sessionWriteP = Promise.resolve();
        if (!reuse) {
          const session = {
            userId, adminId: userId, isAdmin: isAdminUser(userId),
            chatId: userId, draftId: null, kind: 'text', header,
            results: items, lang, collection: null, createdAt: now()
          };
          const st = isolateState(env);
          st.sessions.set(String(sessionId),
            { kind: 'track', userId, lang, createdAt: now(), session });
          trimMap(st.sessions, 200);
          sessionWriteP = background(ctx,
            settingSet(env, sessionKey, JSON.stringify(session)));
        }
        logStage('inline_search', inlineT0,
          'cache=' + (cacheHit ? 1 : 0) + ' prefix=' + (prefixHit ? 1 : 0)
          + ' session_reuse=' + (reuse ? 1 : 0));
        const answerP = answer(items.map((res, i) => inlineArticle(
          't:' + sessionId + ':' + i, res.title || '🎵',
          'Artist: ' + (res.artist || '-')
            + (fmtDuration(res.duration_ms)
              ? '\n⏱ ' + fmtDuration(res.duration_ms) : ''),
          res.cover_url,
          '🎵 <b>' + escapeHtml([res.artist, res.title].filter(Boolean).join(' - ')) + '</b>'
            + (res.album ? '\n💿 ' + escapeHtml(res.album) : ''),
          [[btn(L.download_btn, { callback_data: 'sc:dl:' + sessionId + ':' + i }, 'success')]]
        )), answerExtra);
        // Answer already sent; settling the parallel session write
        // here only bounds webhook lifetime, not user latency.
        await Promise.all([answerP, sessionWriteP,
          ...(ctx ? [] : pendingBackground)]);
        return;
      }

      const slimItems = items.map(it => ({
        type: it.type, album_id: it.album_id, artist_id: it.artist_id,
        playlist_id: it.playlist_id, title: it.title, name: it.name,
        artist: it.artist, owner: it.owner, genre: it.genre,
        year: it.year, release_date: it.release_date,
        track_count: it.track_count, cover_url: it.cover_url
      }));
      const reuse = descFresh && desc.kind === 'catalog'
        && desc.session.type === type
        && desc.session.query === query
        && JSON.stringify(desc.session.items) === JSON.stringify(slimItems);
      let sessionWriteP = Promise.resolve();
      if (!reuse) {
        const session = { userId, type, query, items: slimItems, lang,
          createdAt: now() };
        const st = isolateState(env);
        st.sessions.set(String(sessionId),
          { kind: 'catalog', userId, lang, createdAt: now(), session });
        trimMap(st.sessions, 200);
        sessionWriteP = background(ctx,
          settingSet(env, sessionKey, JSON.stringify(session)));
      }
      logStage('inline_search', inlineT0,
        'cache=' + (cacheHit ? 1 : 0) + ' prefix=' + (prefixHit ? 1 : 0)
        + ' session_reuse=' + (reuse ? 1 : 0));
      const answerP = answer(items.map((item, i) => {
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
        let openCb = 'sc:open:' + type + ':' + itemId + ':' + sessionId + ':' + i;
        // Telegram caps callback_data at 64 bytes; oversized item
        // ids fall back to the legacy session-only form.
        if (new TextEncoder().encode(openCb).length > 64) {
          openCb = 'sc:open:' + sessionId + ':' + i;
        }
        return inlineArticle('c:' + type + ':' + sessionId + ':' + i, title, desc, item.cover_url, msg,
          [[btn(L.open_tracks, {
            callback_data: openCb
          }, 'success')]]);
      }), answerExtra);
      await Promise.all([answerP, sessionWriteP,
          ...(ctx ? [] : pendingBackground)]);
      return;
    } catch (e) {
      console.error('search_choice inline error:', e && e.message ? e.message : e);
      return answer([]);
    }
  }


  // ---- Chosen inline result: direct result, no button press ------------
  // Requires BotFather inline feedback > 0 (100% recommended). The via
  // message buttons remain as fallback when feedback is off. Track ->
  // cover card + audio delivered once to the private chat; the top
  // inline track message is removed / marked ✅, never turned into
  // a duplicate audio. Album/playlist/artist -> photo collection card.
  // Lazy session rebuild for chosen results: session writes now
  // overlap the inline answer, so if a chosen update lands in a
  // fresh isolate before the write, rebuild the exact session from
  // the chosen query (D1 info cache first) instead of expiring.
  async function rebuildInlineSession(cir, sessionId, userId, lang, env, ctx) {
    const { type, query } = parseInlineQuery(cir && cir.query);
    if (!query) return null;
    const data = type === 'track'
      ? await backendJson(env, '/search', {
          query, sources: ['spotify','ytmusic','soundcloud','deezer','itunes'],
          limit: 8, fast: true
        }, 20000, { hedge: true, hedgeMs: 250, noPrefetch: true,
          deferCacheWrite: true, background: p => background(ctx, p) })
      : await backendJson(env, CATALOG[type].search, { query, limit: 8 },
          20000, { hedge: true, hedgeMs: 250, noPrefetch: true,
            deferCacheWrite: true, background: p => background(ctx, p) });
    const items = data && Array.isArray(data.results)
      ? data.results.slice(0, 8) : [];
    if (!items.length) return null;
    rememberInlineData(env, type, query, data);
    const L = str(lang);
    let session, kind, key;
    if (type === 'track') {
      kind = 'track'; key = 'sc_results_' + sessionId;
      session = { userId, adminId: userId, isAdmin: isAdminUser(userId),
        chatId: userId, draftId: null, kind: 'text',
        header: L.tracks_header(escapeHtml(query)), results: items,
        lang, collection: null, createdAt: now() };
    } else {
      kind = 'catalog'; key = 'sc_cat_' + sessionId;
      session = { userId, type, query, lang, createdAt: now(),
        items: items.map(it => ({
          type: it.type, album_id: it.album_id, artist_id: it.artist_id,
          playlist_id: it.playlist_id, title: it.title, name: it.name,
          artist: it.artist, owner: it.owner, genre: it.genre,
          year: it.year, release_date: it.release_date,
          track_count: it.track_count, cover_url: it.cover_url })) };
    }
    const st = isolateState(env);
    st.sessions.set(String(sessionId),
      { kind, userId, lang, createdAt: now(), session });
    trimMap(st.sessions, 200);
    await settingSet(env, key, JSON.stringify(session)).catch(() => {});
    return session;
  }

  async function handleChosenInlineResult(cir, origin, env, ctx) {
    const userId = Number(cir && cir.from && cir.from.id);
    if (!userId) return;
    const parts = String((cir && cir.result_id) || '').split(':');
    // Dedupe repeated chosen updates for the same inline message.
    const dedupeKey = 'sc_chosen_' + hashKey(
      String(cir.result_id || '') + '|' + String(cir.inline_message_id || userId));
    const [flagOn, probedLang] = await Promise.all([
      flagEnabled(env), langProbe(userId, env)
    ]);
    const lang = resolveLang(probedLang, null);
    const L = str(lang);
    const fail = async (text) => {
      await tgApi('sendMessage', { chat_id: userId, text }, env).catch(() => {});
    };
    try {
      if (!flagOn) return;
      // Atomic claim: concurrent duplicate chosen updates cannot
      // both proceed (separate get+set could).
      try {
        const claimRes = await env.MY_DB.prepare(
          'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING'
        ).bind(dedupeKey, String(now())).run();
        if (claimRes && claimRes.meta
            && Number(claimRes.meta.changes || 0) === 0) return;
      } catch (e) { /* fail open: button fallback still dedupes */ }
      const cq = { id: 'chosen', from: cir.from,
        inline_message_id: cir.inline_message_id || null,
        // Usually absent on chosen results (then the top message is
        // edited to ✅); passed through so it can be deleted when a
        // chat/message id is available.
        message: cir.message || null };
      if (parts[0] === 't' && parts[1]) {
        const desc = isolateState(env).sessions.get(String(parts[1]));
        if (!desc || desc.kind !== 'track') {
          const raw = await settingGet(env, 'sc_results_' + parts[1])
            .catch(() => null);
          if (!raw) {
            await rebuildInlineSession(cir, parts[1], userId, lang, env, ctx)
              .catch(() => null);
          }
        }
        await doDownload(cq, parts[1], Number(parts[2]), env, origin,
          { knownLang: probedLang, quality: 'high' });
        return;
      }
      if (parts[0] === 'c' && CATALOG[parts[1]] && parts[2]) {
        const type = parts[1], catId = parts[2], index = Number(parts[3]);
        const raw = await settingGet(env, 'sc_cat_' + catId).catch(() => null);
        let session = null;
        try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
        if (!session) {
          const desc = isolateState(env).sessions.get(String(catId));
          if (desc && desc.kind === 'catalog'
              && now() - Number(desc.createdAt || 0) <= RESULTS_TTL_MS) {
            session = cloneJson(desc.session);
          } else {
            session = await rebuildInlineSession(cir, catId, userId, lang,
              env, ctx).catch(() => null);
          }
        }
        const item = session && (session.items || [])[index];
        const itemId = item && item[CATALOG[type].idKey];
        if (!itemId) { await fail(L.expired); return; }
        await doOpen(cq, type, String(itemId), catId, index, env,
          { knownLang: probedLang, knownSession: session });
        return;
      }
      await fail(L.expired);
    } catch (e) {
      console.error('search_choice chosen error:', e && e.message ? e.message : e);
      await fail(L.error);
    }
  }

  // ---- Callback routing ('sc:' prefix, owner-only, always ack) -------------
  async function handleCallbackInner(cq, origin, env) {
    const ack = (txt, alert) => tgApi('answerCallbackQuery', {
      callback_query_id: cq.id, text: txt, show_alert: !!alert
    }, env).catch(() => {});
    const parts = String(cq.data || '').split(':');
    const action = parts[1];
    // Language probed once for the whole callback and passed down
    // (as a promise where the callee can overlap it with its session
    // read) instead of every layer re-reading D1.
    let probedLang = null;
    const langP = langProbe(cq.message && cq.message.chat
      ? cq.message.chat.id : cq.from.id, env)
      .then(v => { probedLang = v; return v; });
    try {
      if (action === 'post' || action === 'search' || action === 'exact' || action === 'mini') {
        const draftId = parts[2] || '';
        // Draft, membership and cooldown reads overlap the language
        // probe; owner/membership/cooldown are still enforced in
        // that order before anything is claimed or searched.
        const [, loaded, member, lastRaw] = await Promise.all([
          langP,
          loadDraft(env, draftId),
          (action === 'search' || action === 'exact') ? membershipOk(cq.from.id, env)
            : Promise.resolve(true),
          ((action === 'search' || action === 'exact') && !isAdminUser(cq.from.id))
            ? settingGet(env, 'sc_cool_' + cq.from.id).catch(() => null)
            : Promise.resolve(null)
        ]);
        const L = str(resolveLang(probedLang, null));
        if (loaded && Number(loaded.draft.userId || loaded.draft.adminId) !== Number(cq.from.id)) {
          await ack(L.not_yours, true);
          return true;
        }
        if ((action === 'search' || action === 'exact') && !member) {
          await ack(L.join_first, true);
          if (sendForceJoin) await sendForceJoin((cq.message && cq.message.chat && cq.message.chat.id) || cq.from.id, env);
          return true;
        }
        const thisMode = 'exact'; // legacy sc:search = exact-only
        const otherModeStarted = loaded && Array.isArray(loaded.draft.modes_started)
          && loaded.draft.modes_started.length && !loaded.draft.modes_started.includes(thisMode);
        if ((action === 'search' || action === 'exact') && !isAdminUser(cq.from.id) && !otherModeStarted) {
          const last = Number(lastRaw || 0);
          if (now() - last < SEARCH_COOLDOWN_MS) {
            const wait = Math.ceil((SEARCH_COOLDOWN_MS - (now() - last)) / 1000);
            await ack(L.cooldown(wait), true);
            return true;
          }
        }
        const claimed = (action === 'search' || action === 'exact')
          ? await claimSearchMode(env, draftId, thisMode, loaded)
          : await claimDraft(env, draftId, ['pending', 'search'], action, loaded);
        if (!claimed) {
          await ack(L.already_done, true);
          return true;
        }
        // Cooldown write overlaps the ack; the work starts after both.
        await Promise.all([
          ack((action === 'search' || action === 'exact') ? L.search_started : L.preparing),
          ((action === 'search' || action === 'exact') && !isAdminUser(cq.from.id))
            ? settingSet(env, 'sc_cool_' + cq.from.id, String(now()))
                .catch(() => {})
            : Promise.resolve()
        ]);
        if (action === 'mini') {
          await doPost(Object.assign({}, claimed, { isAdmin: false }), origin, env);
        } else if (action === 'post') await doPost(claimed, origin, env);
        else await doSearch(claimed, draftId, origin, env, probedLang, 'exact');
        return true;
      }

      // Ack overlaps the work below (it is started first, as before);
      // each callee overlaps the language probe with its session read.
      if (action === 'noop') {
        await ack();
        return true;
      }

      if (action === 'page') {
        const ackP = ack();
        await doPage(cq, parts[2] || '', Number(parts[3]), env, langP);
        await ackP;
        return true;
      }

      if (action === 'open') {
        const ackP = ack();
        if (CATALOG[parts[2]]) {
          // sc:open:<type>:<itemId>:<catId>:<index>
          await doOpen(cq, parts[2], parts[3] || '', parts[4] || '',
            Number(parts[5]), env, { knownLang: langP });
        } else {
          // Legacy sc:open:<catId>:<index> from already-sent messages:
          // resolve type/itemId from the stored session.
          const [raw] = await Promise.all([
            settingGet(env, 'sc_cat_' + (parts[2] || ''))
              .catch(() => null),
            langP
          ]);
          let sess = null;
          try { sess = raw ? JSON.parse(raw) : null; } catch (e) { sess = null; }
          const idx = Number(parts[3]);
          const it = sess && (sess.items || [])[idx];
          const spec = sess && CATALOG[sess.type];
          if (sess && spec && it) {
            await doOpen(cq, sess.type, String(it[spec.idKey] || ''),
              parts[2] || '', idx, env,
              { knownLang: probedLang, knownSession: sess });
          } else {
            const legacyChat = (cq.message && cq.message.chat
              && cq.message.chat.id) || cq.from.id;
            await tgApi('sendMessage', {
              chat_id: legacyChat,
              text: str(resolveLang(probedLang, null)).expired
            }, env);
          }
        }
        await ackP;
        return true;
      }

      if (action === 'all' || action === 'zip') {
        const ackP = ack('⬇️');
        if (action === 'all') await doGetAll(cq, parts[2] || '', env, langP, 'high');
        else await doZip(cq, parts[2] || '', env, langP, 'high');
        await ackP;
        return true;
      }

      if (action === 'qa' || action === 'qz') {
        const ackP = ack('⬇️');
        const quality = 'high'; // legacy quality buttons upgraded
        if (action === 'qa') await doGetAll(cq, parts[3] || '', env, langP, quality);
        else await doZip(cq, parts[3] || '', env, langP, quality);
        await ackP;
        return true;
      }

      if (action === 'back') {
        const ackP = ack();
        await doBack(cq, parts[2] || '', env, langP);
        await ackP;
        return true;
      }

      if (action === 'dl') {
        const ackP = ack('⬇️');
        await doDownload(cq, parts[2] || '', Number(parts[3]), env, origin,
          { knownLang: langP, quality: 'high' });
        await ackP;
        return true;
      }

      if (action === 'q') {
        const ackP = ack('⬇️');
        await doDownload(cq, parts[3] || '', Number(parts[4]), env, origin,
          { knownLang: langP, quality: 'high' });
        await ackP;
        return true;
      }

      await ack();
      return true;
    } catch (e) {
      console.error('search_choice callback error:', e && e.message ? e.message : e);
      await langP.catch(() => null);
      await ack(str(resolveLang(probedLang, null)).error, true);
      return true;
    }
  }

  // Long actions: ack at once (stops the button spinner), then keep
  // the work awaited — inside the per-job Durable Object worker.js
  // queued this update into, not the webhook request, so the chat's
  // other buttons are delivered and handled meanwhile. Never
  // ctx.waitUntil (post-response cap can kill long downloads).
  // Repeat taps of the same action while it runs are acked and
  // ignored (no duplicate file). ctx is accepted for call-site
  // compatibility and deliberately unused for long work.
  const LONG_ACTIONS = { dl: '⬇️', all: '⬇️', zip: '🗜', q: '⬇️', qa: '⬇️', qz: '🗜', open: '', search: null };
  async function handleCallback(cq, origin, env, ctx) {
    const action = String((cq && cq.data) || '').split(':')[1];
    if (!(action in LONG_ACTIONS)) return handleCallbackInner(cq, origin, env);
    const key = Number(cq.from && cq.from.id) + '|' + String(cq.data || '');
    const ackNow = (txt) => tgApi('answerCallbackQuery', {
      callback_query_id: cq.id, text: txt, show_alert: false
    }, env).catch(() => {});
    if (inFlight.has(key)) { await ackNow('⬇️'); return true; }
    // dl/all/zip/open ack generically inside too; acking here first
    // stops the button spinner immediately (the inner ack then fails
    // harmlessly). 'search' keeps its specific alerts, so no pre-ack.
    const ackP = LONG_ACTIONS[action] !== null
      ? ackNow(LONG_ACTIONS[action] || undefined) : null;
    const work = (async () => {
      const claim = await claimInFlight(env, key);
      if (!claim) { // same action already running elsewhere
        if (!ackP) await ackNow('⬇️');
        return;
      }
      try { await handleCallbackInner(cq, origin, env); }
      finally { await releaseInFlight(env, claim); }
    })();
    inFlight.set(key, work);
    const done = Promise.all([ackP, work.catch(e => {
      console.error('search_choice long callback error:',
        e && e.message ? e.message : e);
    })]).finally(() => {
      if (inFlight.get(key) === work) inFlight.delete(key);
    });
    await done;
    return true;
  }

  // ---- Hourly metadata ingestion (popular/new, NO audio) -----------------
  // Every hour (dedicated cron trigger in wrangler.toml) gather
  // information for a rotating slice of popular/new queries into the
  // sharded D1 metadata cache, so likely searches/downloads skip
  // gathering. Default 10 backend searches/hour (hard clamp 10),
  // 20 results each => up to 240 searches and ~4,800 track-info
  // results/day. Including search-response rows, that is roughly
  // 5,040 row writes/day split across the two D1 accounts (~2,520
  // each, ~2.5% of each account's 100k rows-written/day free quota;
  // quota checked 2026-12-30 in Cloudflare docs). Searches run
  // sequentially, so backend pressure stays at one search at a time.
  // No prefetch, no download, no audio bytes. Stops immediately on
  // HTTP 429 and after 3 consecutive failures.
  // GROVE_INGEST=0 disables; GROVE_INGEST_MAX_QUERIES overrides (<=10).
  const INGEST_ARTISTS = [
    'Billie Eilish', 'The Weeknd', 'Taylor Swift', 'Dua Lipa', 'Adele',
    'Ed Sheeran', 'Eminem', 'Imagine Dragons', 'Coldplay', 'Bruno Mars',
    'Ariana Grande', 'Justin Bieber', 'Shakira', 'BTS', 'BLACKPINK',
    'Tame Impala', 'Arctic Monkeys', 'Lana Del Rey', 'Post Malone',
    'Drake', 'Rihanna', 'Beyonce', 'Lady Gaga', 'Katy Perry',
    'Selena Gomez', 'Miley Cyrus', 'Harry Styles', 'Olivia Rodrigo',
    'Sabrina Carpenter', 'SZA', 'Kendrick Lamar', 'Travis Scott',
    'Bad Bunny', 'Karol G', 'Rosalia', 'Anitta', 'Arijit Singh',
    'Diljit Dosanjh', 'Atif Aslam', 'Nusrat Fateh Ali Khan',
    'Shadmehr Aghili', 'Mohsen Yeganeh', 'Alireza Talischi', 'Ebi',
    'Googoosh', 'Hayedeh', 'Sirvan Khosravi', 'Reza Bahram',
    'Mohsen Chavoshi', 'Behnam Bani', 'Homayoun Shajarian',
    'Mehdi Yarrahi', 'Moein', 'Dariush', 'Sattar', 'Leila Forouhar',
    'Arash', 'Sasy', 'Tataloo', 'Yas', 'Hichkas', 'Zedbazi',
    'Metallica', 'Queen', 'The Beatles', 'Pink Floyd', 'Led Zeppelin',
    'AC/DC', 'Nirvana', 'Radiohead', 'Linkin Park', 'Evanescence',
    'ABBA', 'Michael Jackson', 'Madonna', 'Elton John', 'Bob Dylan',
    'Frank Sinatra', 'Louis Armstrong', 'Miles Davis', 'Ludovico Einaudi',
    'Hans Zimmer', 'Yiruma', 'Two Steps From Hell', 'Alan Walker',
    'Avicii', 'David Guetta', 'Calvin Harris', 'Martin Garrix',
    'Marshmello', 'The Chainsmokers', 'Kygo', 'Zedd', 'Daft Punk'
  ];
  const INGEST_TOPICS = [
    'top songs 2026', 'new music releases 2026', 'pop hits 2026',
    'rap hits 2026', 'viral songs 2026', 'trending songs',
    'top Persian songs', 'new Persian songs', 'Persian pop hits',
    'top songs 2025', 'top songs 2024', 'top songs 2023',
    'top songs 2022', 'top songs 2021', 'top songs 2020',
    'best songs 2019', 'best songs 2018', 'best songs 2017',
    'best songs 2016', 'best songs 2015', '90s hits', '80s hits',
    '70s hits', 'classic rock hits', 'rock hits', 'metal hits',
    'hip hop hits', 'R&B hits', 'Latin hits', 'K-pop hits',
    'Bollywood hits', 'Arabic hits', 'Turkish hits', 'French hits',
    'Spanish hits', 'Italian hits', 'German hits', 'Russian hits',
    'Japanese hits', 'Chinese hits', 'Afrobeats hits', 'reggaeton hits',
    'EDM hits', 'house music hits', 'techno hits', 'trance hits',
    'jazz classics', 'blues classics', 'classical music popular',
    'piano music popular', 'lofi hits', 'chill songs', 'sad songs',
    'love songs', 'workout songs', 'party songs', 'summer hits',
    'Christmas songs', 'movie soundtrack songs', 'anime songs',
    'game soundtrack songs', 'viral TikTok songs', 'new rap songs',
    'new pop songs', 'new rock songs', 'new Latin songs',
    'new K-pop songs', 'new Persian pop', 'old Persian songs',
    'Persian rap', 'Persian classical music', 'Afghan songs',
    'Kurdish songs', 'Azerbaijani songs', 'Uzbek songs'
  ];
  const INGEST_QUERIES = [...new Set([
    ...INGEST_TOPICS,
    ...INGEST_ARTISTS.flatMap(name => [
      name, name + ' top songs', name + ' best songs',
      name + ' new song', name + ' hits'
    ])
  ])];
  async function ingestDailyMetadata(env) {
    const ingestT0 = Date.now();
    const stats = { day: null, slot: null, queries: 0, results: 0, failures: 0,
      skipped: null, capacity: null };
    try {
      if (!env || !env.MY_DB) { stats.skipped = 'no_db'; return stats; }
      if (String(env.GROVE_INGEST || '1') === '0') {
        stats.skipped = 'disabled'; return stats;
      }
      const iso = new Date(now()).toISOString();
      const day = iso.slice(0, 10);
      const slot = iso.slice(0, 13); // UTC hour, e.g. 2026-12-31T03
      stats.day = day;
      stats.slot = slot;
      // Hourly forced capacity check (also the 90% notification
      // path if a database filled from non-info data). Stored
      // information is never deleted; ingestion simply stops when
      // every information database is at/above the stop line. If
      // only one shard is full, the other keeps storing its half.
      const primaryCap = await primaryInfoCapacity(env, 0, true);
      const overflowCap = await overflowInfoCapacity(env, true);
      stats.capacity = {
        primary_size: primaryCap.size,
        overflow_size: overflowCap.size,
        limit: primaryCap.limit,
        primary_stopped: primaryCap.stopped,
        overflow_stopped: overflowCap.stopped
      };
      if (primaryCap.stopped
          && (!overflowUrl(env) || overflowCap.stopped)) {
        stats.skipped = 'capacity_90';
        await settingSet(env, 'sc_ingest_last', JSON.stringify({
          ...stats, at: now()
        })).catch(() => {});
        return stats;
      }
      const guardKey = 'sc_ingest_hour_' + slot;
      if (await settingGet(env, guardKey).catch(() => null)) {
        stats.skipped = 'already_ran'; return stats;
      }
      // Atomic claim: only one isolate/cron tick runs this hour's batch.
      const claim = await env.MY_DB.prepare(
        'INSERT INTO settings(key,value) VALUES(?,?) '
        + 'ON CONFLICT(key) DO NOTHING'
      ).bind(guardKey, String(now())).run();
      if (!claim || !claim.meta || Number(claim.meta.changes || 0) < 1) {
        stats.skipped = 'claimed_elsewhere'; return stats;
      }
      const parsedMaxQ = parseInt(env.GROVE_INGEST_MAX_QUERIES || '10', 10);
      const maxQ = Math.max(0, Math.min(10,
        Number.isFinite(parsedMaxQ) ? parsedMaxQ : 10));
      const hourNumber = Math.floor(now() / 3600000);
      const start = maxQ
        ? (hourNumber * maxQ) % INGEST_QUERIES.length : 0;
      let consecutiveFailures = 0;
      for (let i = 0; i < maxQ; i++) {
        const query = INGEST_QUERIES[(start + i) % INGEST_QUERIES.length];
        let status = 0;
        const data = await backendJson(env, '/search', {
          query,
          sources: ['spotify', 'ytmusic', 'soundcloud', 'deezer', 'itunes'],
          limit: 20, fast: true
        }, 30000, { force: true, noPrefetch: true,
          onStatus: s => { status = s; } }).catch(() => null);
        stats.queries++;
        if (status === 429) { stats.failures++; break; }
        if (data && Array.isArray(data.results) && data.results.length) {
          stats.results += data.results.length;
          consecutiveFailures = 0;
        } else {
          stats.failures++;
          if (++consecutiveFailures >= 3) break;
        }
      }
      // No cleanup/deletion ever. Re-check capacity once after the
      // batch so crossing 90% during ingestion notifies promptly.
      const primaryAfter = await primaryInfoCapacity(env, 0, true);
      const overflowAfter = await overflowInfoCapacity(env, true);
      stats.capacity = {
        primary_size: primaryAfter.size,
        overflow_size: overflowAfter.size,
        limit: primaryAfter.limit,
        primary_stopped: primaryAfter.stopped,
        overflow_stopped: overflowAfter.stopped
      };
      await settingSet(env, 'sc_ingest_last', JSON.stringify({
        ...stats, at: now()
      })).catch(() => {});
      logStage('ingest_hourly', ingestT0,
        'queries=' + stats.queries + ' results=' + stats.results
        + ' failures=' + stats.failures);
      return stats;
    } catch (e) {
      stats.skipped = 'error';
      return stats;
    }
  }

  return { maybeInterceptMedia, maybeInterceptText, maybePromptSearch, handleCallback, handleInlineQuery, handleChosenInlineResult, flagEnabled, ingestDailyMetadata, ensureInfoOverflow };
}
