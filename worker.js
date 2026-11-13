// ============================================================================
// Grove Music Bot — worker.js (v7.1)
// ============================================================================

import { handleMiniApp } from './miniapp.js';

const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const BOT_USERNAME = 'grovemusicbot';
const ADMIN_IDS = [1113439693, 8480671643];
const isAdminUser = id => ADMIN_IDS.includes(Number(id));
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';
const MINI_LINK = 'https://t.me/' + BOT_USERNAME + '?start=open_app';
const DAILY_USER_LIMIT = 10;

const cfg = e => ({
  BOT_TOKEN: e.BOT_TOKEN,
  LASTFM: e.LASTFM_API_KEY,
  SP_ID: e.SPOTIFY_CLIENT_ID,
  SP_SEC: e.SPOTIFY_CLIENT_SECRET,
  APIFY: String(e.APIFY_TOKENS || '').split(',').map(s => s.trim()).filter(Boolean)
});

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
    send_files: '📥 ورژن‌های دیگر را بفرستید.\nبرای پایان، دستور /done را بزنید.',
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
    video_received: '🎬 ویدیو دریافت شد. لطفاً نام خواننده و آهنگ (یا لینک) را بفرستید تا کپشن اختصاصی و دکمه‌های ارسال آماده شود.',
    document_received: '📥 سند/فایل دریافت شد. در صورت امکان فایل صوتی موزیک (MP3) بفرستید.',
    video_success: '✅ ویدیو / پست کانال با موفقیت به آهنگ <b>{song}</b> متصل شد و کپشن آن تنظیم گردید!',
    song_not_found_db: '❌ آهنگ در دیتابیس پیدا نشد.',
    invalid_link_format: '❌ فرمت لینک اشتباه است.',
    app_btn: '🟣 ورود به مینی‌اپ و پلیر',
    only_private: '⚠️ این دستور فقط در چت خصوصی ربات کار می‌کند.',
    player_prompt: '🎧 برای پخش آنلاین آهنگ‌ها، اجرای بازی ریتمیک و مشاهده متن ترانه‌ها روی دکمه زیر بزنید:',
    open_song_prompt: '🎧 برای پخش این آهنگ در مینی‌اپ روی دکمه زیر بزنید:',
    mysongs_prompt: '🎵 لطفا آهنگ‌های خود را به صورت فایل <b>MP3</b> یا <b>M4A</b> ارسال کنید.\n\nپس از ارسال فایل‌ها روی دکمه <b>ذخیره</b> بزنید:',
    mysongs_save_btn: '✅ ذخیره',
    mysongs_cancel_btn: '❌ لغو',
    mysongs_received: '✅ فایل دریافت شد ({count}). فایل بعدی را بفرستید یا دکمه <b>ذخیره</b> را بزنید.',
    mysongs_saved_all: '✅ تمام آهنگ‌ها ذخیره شد! ({n} آهنگ)',
    mysongs_cancelled: '❌ افزودن آهنگ لغو شد.',
    mysongs_empty_draft: '⚠️ هنوز هیچ فایل MP3 یا M4A ارسال نکرده‌اید.',
    mysongs_only_audio: '⚠️ لطفاً فقط فایل صوتی با فرمت MP3 یا M4A ارسال کنید یا دکمه ذخیره/لغو را بزنید.',
    mysongs_quota_full: '⚠️ ظرفیت اضافه کردن آهنگ شما برای امروز پر شده است 10/10\nساعت ۱۲ شب به وقت ایران ظرفیت دوباره باز می‌شود.',
    mysongs_view_btn: '🟣 مشاهده در My Songs'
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
    send_files: '📥 Send the other versions.\nWhen finished, send /done.',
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
    video_received: '🎬 Video received. Please send the artist and song name (or link) to generate the caption and post buttons.',
    document_received: '📥 Document/File received. Please send an audio file (MP3) if possible.',
    video_success: '✅ Video / Channel post successfully linked to <b>{song}</b> and caption updated!',
    song_not_found_db: '❌ Song not found in DB.',
    invalid_link_format: '❌ Invalid link format.',
    app_btn: '🟣 Open Mini App',
    only_private: '⚠️ Private chat only.',
    player_prompt: '🎧 Tap below to launch the Mini App player, rhythm game, and synced lyrics:',
    open_song_prompt: '🎧 Tap below to open this track in the Mini App:',
    mysongs_prompt: '🎵 Please send your songs as <b>MP3</b> or <b>M4A</b> files.\n\nTap <b>Save</b> when you are done:',
    mysongs_save_btn: '✅ Save',
    mysongs_cancel_btn: '❌ Cancel',
    mysongs_received: '✅ File received ({count}). Send the next file or tap <b>Save</b>.',
    mysongs_saved_all: '✅ All songs saved! ({n} tracks)',
    mysongs_cancelled: '❌ Cancelled.',
    mysongs_empty_draft: '⚠️ You have not sent any MP3 or M4A files yet.',
    mysongs_only_audio: '⚠️ Please send MP3 or M4A audio files only, or tap Save/Cancel.',
    mysongs_quota_full: '⚠️ Your daily upload limit is full (10/10).\nIt resets at 00:00 Iran time.',
    mysongs_view_btn: '🟣 View in My Songs'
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
    send_files: '📥 Отправьте другие версии.\nДля завершения отправьте /done.',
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
    stats_title: '📊 Статус',
    stats_total: 'Всего:',
    stats_linked: 'С ссылкой:',
    stats_missing: 'Без ссылки:',
    stats_top: 'Топ:',
    random_empty: '❌ Нет треков.',
    purge_start: '🧹 Очистка...',
    purge_done: '✅ Готово!',
    video_received: '🎬 Видео получено. Отправьте имя исполнителя и название трека (или ссылку).',
    document_received: '📥 Документ получен. Отправьте аудиофайл (MP3).',
    video_success: '✅ Видео успешно привязано к <b>{song}</b>!',
    song_not_found_db: '❌ Трек не найден в БД.',
    invalid_link_format: '❌ Неверный формат.',
    app_btn: '🟣 Открыть мини-апп',
    only_private: '⚠️ Только личный чат.',
    player_prompt: '🎧 Нажмите ниже, чтобы открыть плеер, тексты и игру:',
    open_song_prompt: '🎧 Нажмите ниже, чтобы открыть этот трек в мини-аппе:',
    mysongs_prompt: '🎵 Отправьте свои треки в формате <b>MP3</b> или <b>M4A</b>.\n\nЗатем нажмите <b>Сохранить</b>:',
    mysongs_save_btn: '✅ Сохранить',
    mysongs_cancel_btn: '❌ Отмена',
    mysongs_received: '✅ Файл получен ({count}). Отправьте следующий или нажмите <b>Сохранить</b>.',
    mysongs_saved_all: '✅ Все треки сохранены! ({n})',
    mysongs_cancelled: '❌ Отменено.',
    mysongs_empty_draft: '⚠️ Вы еще не отправили файлы MP3 или M4A.',
    mysongs_only_audio: '⚠️ Отправляйте только файлы MP3 или M4A.',
    mysongs_quota_full: '⚠️ Дневной лимит исчерпан (10/10).\nОбновление в 00:00 по Ирану.',
    mysongs_view_btn: '🟣 Открыть My Songs'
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
    send_files: '📥 أرسل النسخ الأخرى.\nللانتهاء أرسل /done.',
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
    video_received: '🎬 تم استلام الفيديو. أرسل اسم الفنان واسم الأغنية (أو الرابط).',
    document_received: '📥 تم استلام المستند/الملف. يرجى إرسال ملف صوتي (MP3).',
    video_success: '✅ تم ربط الفيديو بـ <b>{song}</b> بنجاح!',
    song_not_found_db: '❌ الأغنية غير موجودة في القاعدة.',
    invalid_link_format: '❌ تنسيق الرابط غير صالح.',
    app_btn: '🟣 فتح التطبيق المصغر',
    only_private: '⚠️ المحادثات الخاصة فقط.',
    player_prompt: '🎧 اضغط أدناه لفتح المشغل ولعبة الإيقاع وكلمات الأغاني:',
    open_song_prompt: '🎧 اضغط أدناه لفتح هذه الأغنية في التطبيق المصغر:',
    mysongs_prompt: '🎵 يرجى إرسال أغانيك بصيغة <b>MP3</b> أو <b>M4A</b>.\n\nثم اضغط على <b>حفظ</b>:',
    mysongs_save_btn: '✅ حفظ',
    mysongs_cancel_btn: '❌ إلغاء',
    mysongs_received: '✅ تم استلام الملف ({count}). أرسل التالي أو اضغط <b>حفظ</b>.',
    mysongs_saved_all: '✅ تم حفظ جميع الأغاني! ({n})',
    mysongs_cancelled: '❌ تم الإلغاء.',
    mysongs_empty_draft: '⚠️ لم ترسل أي ملفات MP3 أو M4A بعد.',
    mysongs_only_audio: '⚠️ يرجى إرسال ملفات MP3 أو M4A فقط.',
    mysongs_quota_full: '⚠️ امتلأ حد الإضافة اليومي الخاص بك (10/10).\nيتجدد الساعة 12 منتصف الليل بتوقيت إيران.',
    mysongs_view_btn: '🟣 عرض في أغانيّ'
  }
};

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const buildChannelLink = id => 'https://t.me/' + CHANNEL_USERNAME + '/' + id;

function getIranDayKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch (e) {
    return new Date(Date.now() + 3.5 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

async function getUserDailyUsed(userId, env) {
  if (isAdminUser(userId)) return 0;
  const dayKey = getIranDayKey();
  const row = await env.MY_DB.prepare('SELECT count FROM user_upload_quota WHERE user_id=? AND day_key=?')
    .bind(Number(userId), dayKey).first();
  return row && Number.isFinite(Number(row.count)) ? Number(row.count) : 0;
}

async function incrementUserDailyUsed(userId, delta, env) {
  if (isAdminUser(userId) || delta <= 0) return;
  const dayKey = getIranDayKey();
  await env.MY_DB.prepare(
    'INSERT INTO user_upload_quota(user_id,day_key,count) VALUES(?,?,?) ON CONFLICT(user_id,day_key) DO UPDATE SET count=count+excluded.count'
  ).bind(Number(userId), dayKey, delta).run();
}

let groveMenuButtonReset = false;

async function resetGroveMenuButton(env) {
  if (groveMenuButtonReset) return;
  await tgApi('setChatMenuButton', { menu_button: { type: 'default' } }, env);
  groveMenuButtonReset = true;
}

async function tgApi(m, p, env) {
  const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/' + m, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p)
  });
  const d = await r.json();
  if (!d.ok) throw new Error('Telegram API ' + m + ' failed (' + r.status + '): ' + (d.description || 'unknown error'));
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

function channelKeyboard(appUrl, songKey, hasVersions, songId) {
  const miniUrl = songId
    ? ('https://t.me/' + BOT_USERNAME + '?startapp=song_' + songId)
    : ('https://t.me/' + BOT_USERNAME + '?startapp=open');
  const kb = [
    [btn('📢 Join', { url: 'https://t.me/' + CHANNEL_USERNAME }, 'success'), btn('🟣 Mini Player', { url: miniUrl }, 'primary')]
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
        "CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT,artwork_url TEXT,source TEXT DEFAULT 'channel',owner_id INTEGER,created_at INTEGER)",
        "CREATE TABLE IF NOT EXISTS versions(version_id TEXT PRIMARY KEY,song_key TEXT,label TEXT,file_id TEXT)",
        "CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY,lang TEXT DEFAULT 'fa',state_type TEXT,payload TEXT)",
        "CREATE TABLE IF NOT EXISTS pending_posts(post_id TEXT PRIMARY KEY,data TEXT)",
        "CREATE TABLE IF NOT EXISTS schedules(id INTEGER PRIMARY KEY AUTOINCREMENT,post_id TEXT,target_time INTEGER,data TEXT)",
        "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)",
        "CREATE TABLE IF NOT EXISTS autogenre_jobs(song_rowid INTEGER PRIMARY KEY,status TEXT DEFAULT 'done',attempts INTEGER DEFAULT 0,last_error TEXT,updated_at TEXT)",
        "CREATE TABLE IF NOT EXISTS user_upload_quota(user_id INTEGER,day_key TEXT,count INTEGER DEFAULT 0,PRIMARY KEY(user_id,day_key))"
      ];

      for (const statement of q) {
        await env.MY_DB.prepare(statement).run();
      }

      const tableInfo = await env.MY_DB.prepare("PRAGMA table_info(songs)").all();
      const columns = (tableInfo && tableInfo.results) || [];
      const colNames = new Set(columns.map(c => c.name));
      const migrations = [
        ['artwork_url', 'ALTER TABLE songs ADD COLUMN artwork_url TEXT'],
        ['source', "ALTER TABLE songs ADD COLUMN source TEXT DEFAULT 'channel'"],
        ['owner_id', 'ALTER TABLE songs ADD COLUMN owner_id INTEGER'],
        ['created_at', 'ALTER TABLE songs ADD COLUMN created_at INTEGER']
      ];
      for (const [col, sql] of migrations) {
        if (!colNames.has(col)) {
          try {
            await env.MY_DB.prepare(sql).run();
          } catch (error) {
            const msg = String((error && error.message) || error);
            if (!/duplicate column name/i.test(msg)) throw error;
          }
        }
      }
    })().catch(error => {
      schemaPromise = null;
      throw error;
    });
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
const clearState = (id, env) => env.MY_DB.prepare('UPDATE user_states SET state_type=NULL, payload=NULL WHERE chat_id=?').bind(id).run();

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
    return !!(r && r.result && ['creator', 'administrator', 'member'].includes(r.result.status));
  } catch (e) {
    return false;
  }
};

function buildMiniAppUrl(origin, lang, songId, tab, uid) {
  const safeLang = ['fa', 'en', 'ru', 'ar'].includes(String(lang || '')) ? lang : 'fa';
  let url = origin + '/app?lang=' + encodeURIComponent(safeLang);
  if (songId) url += '&song=' + encodeURIComponent(String(songId));
  if (tab) url += '&tab=' + encodeURIComponent(String(tab));
  if (uid && /^\d+$/.test(String(uid))) url += '&uid=' + encodeURIComponent(String(uid));
  return url;
}

const UNCLASSIFIED_GENRE_TOKENS = new Set(['', 'other', 'trend', 'remix', 'bass', 'dance', 'all', 'music', 'audio']);

function inferMultiGenres(artist, title, rawGenres = []) {
  const out = new Set();
  for (const raw of rawGenres) {
    for (const part of String(raw || '').split(/[,/|]+/)) {
      const trimmed = part.trim();
      const l = trimmed.toLowerCase();
      if (!trimmed || UNCLASSIFIED_GENRE_TOKENS.has(l)) continue;
      if (/phonk|drift/.test(l)) out.add('Phonk');
      if (/\bfunk\b|baile|brazilian|montagem/.test(l)) out.add('Funk');
      if (/\brap\b|hip[\s-]?hop|trap|drill|grime|boom bap/.test(l)) out.add('Hip-Hop');
      if (/\bpop\b|synth[\s-]?pop|indie pop|dream pop|electropop/.test(l)) out.add('Pop');
      if (/electronic|electro|edm|house|techno|trance|dubstep|dnb|drum and bass|synthwave|synth[\s-]?pop|future bass/.test(l)) out.add('Electronic');
      if (/\brock\b|metal|punk|alternative|grunge|psychedelic/.test(l)) out.add('Rock');
      if (/\br\s*&\s*b\b|\brnb\b/.test(l)) out.add('R&B');
      if (/lo-?fi/.test(l)) out.add('Lofi');
      if (/persian|iranian|farsi/.test(l)) out.add('Persian');
      if (!/phonk|drift|funk|baile|brazilian|montagem|\brap\b|hip|trap|drill|grime|\bpop\b|electronic|electro|edm|house|techno|trance|dubstep|dnb|synthwave|\brock\b|metal|punk|alternative|grunge|psychedelic|\brnb\b|lo-?fi|persian|iranian|farsi/.test(l)) {
        out.add(trimmed.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '));
      }
    }
  }
  const v = ((artist || '') + ' ' + (title || '')).toLowerCase();
  if (/phonk|drift/.test(v)) out.add('Phonk');
  if (/\bfunk\b|\bmc |\bdj |baile|montagem/.test(v)) out.add('Funk');
  if (/\brap\b|hip[\s-]?hop|trap|drill/.test(v)) out.add('Hip-Hop');
  if (/edm|house|techno|dubstep|synthwave/.test(v)) out.add('Electronic');
  if (/\brock\b|metal|punk|psychedelic/.test(v)) out.add('Rock');
  if (/[\u0600-\u06FF]/.test(v) && out.size === 0) out.add('Persian');
  const list = [...out].slice(0, 5);
  return list.length ? list : ['Other'];
}

async function saveSongToIndex(fileId, title, artist, msgId, env, album, genre, artwork, opts = {}) {
  const ex = await env.MY_DB.prepare('SELECT rowid AS id,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at FROM songs WHERE file_id=?').bind(fileId).first();
  const al = (album && String(album).trim()) || ((ex && ex.album) || '');
  const rawG = (genre && String(genre).trim()) || ((ex && ex.genre) || '');
  const inferred = inferMultiGenres(artist, title, rawG ? [rawG] : []);
  const g = inferred.join(', ');
  const art = artwork || ((ex && ex.artwork_url) || '');
  const nowSec = Math.floor(Date.now() / 1000);
  const src = opts.source || (ex && ex.source) || 'channel';
  const ownerId = opts.ownerId != null ? Number(opts.ownerId) : (ex && ex.owner_id != null ? ex.owner_id : null);
  const createdAt = (ex && ex.created_at) || opts.createdAt || nowSec;
  if (ex) {
    const m = (msgId && msgId > 0) ? msgId : ex.channel_msg_id;
    const finalSrc = (m && m > 0) ? 'channel' : src;
    await env.MY_DB.prepare('UPDATE songs SET title=?,artist=?,channel_msg_id=?,album=?,genre=?,artwork_url=?,source=?,owner_id=?,created_at=? WHERE file_id=?')
      .bind(title, artist, m, al, g, art, finalSrc, ownerId, createdAt, fileId).run();
    return ex.id;
  } else {
    const res = await env.MY_DB.prepare('INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .bind(fileId, title, artist, msgId || null, al, g, art, src, ownerId, createdAt).run();
    if (res && res.meta && res.meta.last_row_id) return res.meta.last_row_id;
    const row = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').bind(fileId).first();
    return row ? row.id : null;
  }
}

async function detectSongMetadataFast(artistIn, titleIn, albumIn, fileNameIn, env, cache) {
  let artist = artistIn || 'Unknown Artist';
  let title = titleIn || 'Unknown Title';
  let album = albumIn || '';
  if (fileNameIn) {
    const fn = String(fileNameIn).replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
    if (title === 'Unknown Title') title = fn || 'Unknown Title';
    if (artist === 'Unknown Artist' && fn.includes(' - ')) {
      const p = fn.split(' - ');
      artist = p[0].trim() || artist;
      title = p.slice(1).join(' - ').trim() || title;
    }
  }
  artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim();
  title = title.replace(/\s+/g, ' ').trim();
  album = String(album).replace(/\s+/g, ' ').trim();

  const rawGenres = [];
  let artworkUrl = null;
  const C = cfg(env);

  try {
    const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(artist + ' ' + title) + '&entity=song&limit=1', { signal: AbortSignal.timeout(3000) });
    if (it.ok) {
      const id = await it.json();
      const tr = id.results && id.results[0];
      if (tr) {
        if (artist === 'Unknown Artist' && tr.artistName) artist = tr.artistName;
        if (title === 'Unknown Title' && tr.trackName) title = tr.trackName;
        artworkUrl = tr.artworkUrl100 ? tr.artworkUrl100.replace('100x100bb', '600x600bb') : null;
        album = album || tr.collectionName || '';
        if (tr.primaryGenreName) rawGenres.push(tr.primaryGenreName);
      }
    }
  } catch (e) {}

  if ((!artworkUrl || rawGenres.length === 0) && C.SP_ID && C.SP_SEC) {
    try {
      let spToken = cache && cache.spotifyToken ? cache.spotifyToken : null;
      if (!spToken) {
        const cr = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(C.SP_ID + ':' + C.SP_SEC) },
          body: 'grant_type=client_credentials',
          signal: AbortSignal.timeout(3000)
        });
        const td = await cr.json();
        spToken = td && td.access_token ? td.access_token : null;
        if (spToken && cache) cache.spotifyToken = spToken;
      }
      if (spToken) {
        const sr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(artist + ' ' + title) + '&type=track&limit=1', {
          headers: { Authorization: 'Bearer ' + spToken },
          signal: AbortSignal.timeout(3000)
        });
        const sd = await sr.json();
        const tr = sd.tracks && sd.tracks.items && sd.tracks.items[0];
        if (tr) {
          artworkUrl = artworkUrl || (tr.album && tr.album.images && tr.album.images[0] && tr.album.images[0].url) || null;
          album = album || (tr.album && tr.album.name) || '';
          const aid = tr.artists && tr.artists[0] && tr.artists[0].id;
          if (aid && rawGenres.length === 0) {
            const ar = await fetch('https://api.spotify.com/v1/artists/' + aid, { headers: { Authorization: 'Bearer ' + spToken }, signal: AbortSignal.timeout(2500) });
            const ad = await ar.json();
            if (ad.genres) rawGenres.push(...ad.genres);
          }
        }
      }
    } catch (e) {}
  }

  if (!artworkUrl) {
    try {
      const ds = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title), { signal: AbortSignal.timeout(3000) });
      const dd = await ds.json();
      if (dd.data && dd.data[0]) {
        artworkUrl = (dd.data[0].album && dd.data[0].album.cover_xl) || null;
      }
    } catch (e) {}
  }

  if (rawGenres.length === 0 && C.LASTFM) {
    try {
      const lf = await fetch('https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key=' + encodeURIComponent(C.LASTFM) + '&artist=' + encodeURIComponent(artist) + '&format=json', { signal: AbortSignal.timeout(2500) });
      const ld = await lf.json();
      if (ld.toptags && ld.toptags.tag) {
        const tags = Array.isArray(ld.toptags.tag) ? ld.toptags.tag : [ld.toptags.tag];
        tags.slice(0, 4).forEach(x => { if (x && x.name) rawGenres.push(x.name); });
      }
    } catch (e) {}
  }

  if (env.AI && rawGenres.length === 0) {
    try {
      const ai = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: 'Reply ONLY with 2-3 comma-separated music genres (e.g. Phonk, Pop, Rap, Electronic, Rock, R&B, Persian). No explanations.' },
          { role: 'user', content: 'Artist: ' + artist + ', Title: ' + title }
        ],
        temperature: 0.1,
        max_tokens: 24
      });
      if (ai && ai.response) {
        String(ai.response).split(',').map(g => g.trim()).filter(g => g.length > 1 && g.length < 25).forEach(g => rawGenres.push(g));
      }
    } catch (e) {}
  }

  const finalG = inferMultiGenres(artist, title, rawGenres).join(', ');
  return { artist, title, album, genre: finalG, artworkUrl };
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

async function sendCoverPhoto(chatId, a, t, artUrl, caption, env, replyTo) {
  const fb = await findArtworkFallback(a, t);
  const ph = 'https://placehold.co/600x600/171026/e879f9/png?text=' + encodeURIComponent(String(t || 'Grove').slice(0, 40));
  for (const u of [artUrl, fb, ph].filter(Boolean)) {
    const b = await fetchImageBlob(u);
    if (!b) continue;
    try {
      const params = { chat_id: String(chatId), caption, parse_mode: 'HTML' };
      if (replyTo) params.reply_to_message_id = replyTo;
      const r = await tgApiForm('sendPhoto', params, 'photo', b, 'cover.jpg', env);
      return r.result.message_id;
    } catch (e) {}
  }
  try {
    const params = { chat_id: chatId, text: caption, parse_mode: 'HTML' };
    if (replyTo) params.reply_to_message_id = replyTo;
    const r = await tgApi('sendMessage', params, env);
    return r.result.message_id;
  } catch (e) {
    return null;
  }
}

function welcomeMenuTexts(lang) {
  return {
    random: '🎲 ' + (lang === 'fa' ? 'تصادفی' : lang === 'ru' ? 'Случайный' : lang === 'ar' ? 'عشوائي' : 'Random'),
    language: '🌐 ' + (lang === 'fa' ? 'زبان' : lang === 'ru' ? 'Язык' : lang === 'ar' ? 'اللغة' : 'Language')
  };
}

function welcomeKeyboard(lang, origin, chatId) {
  const t = T[lang] || T.fa;
  const labels = welcomeMenuTexts(lang);
  return {
    keyboard: [
      [{ text: t.app_btn, web_app: { url: buildMiniAppUrl(origin, lang, null, null, chatId) } }],
      [{ text: t.search_btn }, { text: labels.random }],
      [{ text: labels.language }]
    ],
    resize_keyboard: true,
    one_time_keyboard: true,
    is_persistent: false,
    input_field_placeholder: t.search_prompt
  };
}

async function sendWelcome(chatId, env, origin) {
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  await tgApi('sendMessage', {
    chat_id: chatId,
    text: t.welcome + t.welcome_sub + '\n\n🎧 ' + CHANNEL_ID,
    parse_mode: 'HTML',
    reply_markup: welcomeKeyboard(l, origin, chatId)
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

async function performSearch(chatId, q, env, t, origin, lang) {
  const s = String(q || '').slice(0, 50).toLowerCase().trim();
  if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  const { results } = await env.MY_DB.prepare(
    "SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL AND (channel_msg_id IS NOT NULL OR source='user') AND (instr(lower(title),?)>0 OR instr(lower(artist),?)>0) LIMIT 10"
  ).bind(s, s).all();
  if (!results || !results.length) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
  const isPrivateChat = Number(chatId) > 0;
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: t.results,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: results.map(r => [
        btn(
          '🎵 ' + r.artist + ' - ' + r.title,
          isPrivateChat
            ? { web_app: { url: buildMiniAppUrl(origin, lang, r.id, null, chatId) } }
            : { url: 'https://t.me/' + BOT_USERNAME + '?startapp=song_' + r.id },
          'primary'
        )
      ])
    }, false)
  }, env);
}

async function startMySongsFlow(chatId, actorId, env) {
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const used = await getUserDailyUsed(actorId, env);
  if (!isAdminUser(actorId) && used >= DAILY_USER_LIMIT) {
    return tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_quota_full, parse_mode: 'HTML' }, env);
  }
  await setState(actorId, 'mysongs_upload', JSON.stringify({ draft: [] }), env);
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: t.mysongs_prompt,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [[
        btn(t.mysongs_save_btn, { callback_data: 'mysongs_save' }, 'success'),
        btn(t.mysongs_cancel_btn, { callback_data: 'mysongs_cancel' }, 'danger')
      ]]
    }, false)
  }, env);
}

async function sendVersionsToUser(chatId, key, env, lang) {
  const t = T[lang] || T.fa;
  const { results } = await env.MY_DB.prepare('SELECT version_id,label FROM versions WHERE song_key=? ORDER BY rowid ASC').bind(key).all();
  if (results && results.length) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.select_version,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: results.map(v => [btn('🎵 ' + v.label, { callback_data: 'get-' + v.version_id }, 'primary')])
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
  const kb = st.origKeyboard || { inline_keyboard: [] };
  kb.inline_keyboard = (kb.inline_keyboard || []).filter(row => !row.some(b => (b.callback_data && /^(addver|manver)-/.test(b.callback_data)) || (b.url && b.url.includes('?start=ver_' + st.key))));
  if (hasV) kb.inline_keyboard.push([btn(t.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + st.key }, 'success')]);
  kb.inline_keyboard.push([btn(t.add_version, { callback_data: 'addver-' + st.key }, 'primary')]);
  if (hasV) kb.inline_keyboard.push([btn(t.del_versions, { callback_data: 'manver-' + st.key }, 'danger')]);
  try {
    await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: st.origAudioMsgId, reply_markup: sanitizeKeyboard(kb, false) }, env);
  } catch (e) {}
}

async function handleAudioMessage(m, origin, env) {
  const chatId = m.chat.id, fileId = m.audio.file_id, t = T[await getUserLang(chatId, env)], tCap = T.en;

  const currentState = await getState(chatId, env);
  if (currentState && currentState.state_type === 'version') {
    let versionState;
    try { versionState = JSON.parse(currentState.payload || '{}'); } catch (_) { versionState = {}; }
    if (!versionState.key) {
      await clearState(chatId, env);
      await tgApi('sendMessage', { chat_id: chatId, text: t.rec_error }, env);
      return;
    }
    const label = [m.audio.performer, m.audio.title].filter(Boolean).join(' - ') ||
      (m.audio.file_name || 'Alternative version').replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
    const versionId = 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    await env.MY_DB.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)')
      .bind(versionId, versionState.key, label.slice(0, 180), fileId).run();
    await updateOriginalPost(chatId, versionState, env);
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: '✅ ورژن اضافه شد: <b>' + escapeHtml(label) + '</b>\nمی‌توانید ورژن بعدی را هم بفرستید یا /done را بزنید.',
      parse_mode: 'HTML'
    }, env);
    return;
  }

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
          const tags = Array.isArray(ld.toptags.tag) ? ld.toptags.tag : [ld.toptags.tag];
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
        const ai = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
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

    const uniq = inferMultiGenres(artist, title, rawGenres).filter(g => g !== 'Other');
    uniq.sort((a, b) => ((/phonk|funk|drift/.test(b.toLowerCase()) ? 1 : 0) - (/phonk|funk|drift/.test(a.toLowerCase()) ? 1 : 0)));
    const finalG = uniq.slice(0, 5), genreToSave = finalG.join(', ');
    const tags = [];
    finalG.forEach(g => String(g).split(/[\/,]|\s+and\s+/i).forEach(p => {
      const c = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, '');
      if (c && c !== 'dance') tags.push('#' + c);
    }));
    if (uniq.some(g => /phonk/.test(g.toLowerCase())) && !tags.some(h => h.includes('phonk'))) tags.unshift('#phonk');
    if (uniq.some(g => /funk/.test(g.toLowerCase())) && !tags.some(h => h.includes('funk'))) tags.unshift('#funk');
    const hashtags = [...new Set(['#trend', ...tags])].slice(0, 6).join(' ¦ ');

    const sep = '━━━━━━━━━━━━━━━━━━━━';
    const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';

    const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' ' + escapeHtml(artist) + '\n' + tCap.title + ' <b><u>' + escapeHtml(title) + '</u></b>' + albumLine + '\n' + tCap.released + ' ' + escapeHtml(releaseDate) + '\n' + sep + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>';
    const lyricBlock = lyrics.trim() ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 350)) + '</blockquote>\n\n' : '';
    const genreBlock = '<blockquote>🎼 Genres: ' + hashtags + '</blockquote>\n';
    let caption2 = lyricBlock + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';

    if (caption2.length > 1000) {
      const shortLy = lyrics.trim() ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 250)) + '</blockquote>\n\n' : '';
      caption2 = shortLy + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    }

    const savedRowId = await saveSongToIndex(fileId, title, artist, null, env, album, genreToSave, artworkUrl, {
      source: 'channel',
      createdAt: m.date || Math.floor(Date.now() / 1000)
    });

    const postData = { songId: savedRowId, fileId, artist, title, album, releaseDate, genre: genreToSave, artworkUrl, caption1, caption2, origin };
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
  } catch (e) {
    await tgApi('sendMessage', { chat_id: chatId, text: t.rec_error + ' ' + (e.message || String(e)) }, env);
  }
}

async function publishPending(postData, env) {
  if (postData.isVideo) {
    const { fileId, caption, origin, targetMsgId, songId } = postData;
    const ap = {
      chat_id: CHANNEL_ID,
      video: fileId,
      caption,
      parse_mode: 'HTML',
      reply_markup: channelKeyboard(origin + '/app', null, false, songId || null)
    };
    if (targetMsgId) ap.reply_to_message_id = targetMsgId;
    await tgApi('sendVideo', ap, env);
    return;
  }
  const { fileId, artist, title, album, genre, artworkUrl, caption1, caption2, origin, targetMsgId } = postData;
  let songId = postData.songId || null;
  if (!songId && fileId) {
    songId = await saveSongToIndex(fileId, title, artist, null, env, album, genre, artworkUrl, { source: 'channel' });
  }
  const songKey = getSongKey(artist, title);
  const rV = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
  const hasV = rV && rV.c > 0;

  const coverMsgId = await sendCoverPhoto(CHANNEL_ID, artist, title, artworkUrl, caption1, env, targetMsgId);

  const ap = {
    chat_id: CHANNEL_ID,
    audio: fileId,
    caption: caption2,
    parse_mode: 'HTML',
    reply_markup: channelKeyboard(origin + '/app', songKey, hasV, songId)
  };
  if (coverMsgId) ap.reply_to_message_id = coverMsgId;
  else if (targetMsgId) ap.reply_to_message_id = targetMsgId;

  const ar = await tgApi('sendAudio', ap, env);
  if (ar.result && ar.result.message_id) {
    await saveSongToIndex(fileId, title, artist, ar.result.message_id, env, album, genre, artworkUrl, { source: 'channel' });
  }
}

async function handleMySongsMedia(m, fileObj, isDoc, env) {
  const chatId = m.chat.id;
  const senderId = Number((m.from && m.from.id) || chatId);
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;

  const st = await getState(senderId, env);
  if (!st || st.state_type !== 'mysongs_upload') return false;

  const fileName = String(fileObj.file_name || '');
  const mime = String(fileObj.mime_type || '').toLowerCase();
  const validExt = /\.(mp3|m4a)$/i.test(fileName);
  const validMime = mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/mp4' || mime === 'audio/x-m4a' || mime === 'audio/m4a' || mime === 'audio/aac';
  if (isDoc && !validExt && !validMime) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_only_audio,
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[
          btn(t.mysongs_save_btn, { callback_data: 'mysongs_save' }, 'success'),
          btn(t.mysongs_cancel_btn, { callback_data: 'mysongs_cancel' }, 'danger')
        ]]
      }, false)
    }, env);
    return true;
  }

  let payload = { draft: [] };
  try { payload = JSON.parse(st.payload || '{}'); } catch (e) {}
  if (!Array.isArray(payload.draft)) payload.draft = [];

  const usedToday = await getUserDailyUsed(senderId, env);
  if (!isAdminUser(senderId) && (usedToday + payload.draft.length) >= DAILY_USER_LIMIT) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_quota_full,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[
          btn(t.mysongs_save_btn, { callback_data: 'mysongs_save' }, 'success'),
          btn(t.mysongs_cancel_btn, { callback_data: 'mysongs_cancel' }, 'danger')
        ]]
      }, false)
    }, env);
    return true;
  }

  payload.draft.push({
    fileId: fileObj.file_id,
    title: fileObj.title || '',
    performer: fileObj.performer || '',
    album: fileObj.album || '',
    fileName,
    date: m.date || Math.floor(Date.now() / 1000)
  });

  await setState(senderId, 'mysongs_upload', JSON.stringify(payload), env);

  const countDisplay = isAdminUser(senderId)
    ? String(payload.draft.length)
    : (usedToday + payload.draft.length) + '/' + DAILY_USER_LIMIT;

  await tgApi('sendMessage', {
    chat_id: chatId,
    text: t.mysongs_received.replace('{count}', countDisplay),
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [[
        btn(t.mysongs_save_btn, { callback_data: 'mysongs_save' }, 'success'),
        btn(t.mysongs_cancel_btn, { callback_data: 'mysongs_cancel' }, 'danger')
      ]]
    }, false)
  }, env);
  return true;
}

async function handleTextCommand(m, origin, env) {
  const chatId = m.chat.id;
  const text = (m.text || '').trim();
  const senderId = Number((m.from && m.from.id) || chatId);
  const isAdmin = isAdminUser(senderId);

  if (text === '/start open_app') {
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    if (!isAdmin && !(await checkMembership(senderId, env))) return sendForceJoin(chatId, env);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.player_prompt,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.app_btn, { web_app: { url: buildMiniAppUrl(origin, l, null, null, senderId) } }, 'primary')]]
      }, false)
    }, env);
  }

  if (text === '/start mysongs') {
    if (!isAdmin && !(await checkMembership(senderId, env))) return sendForceJoin(chatId, env);
    return startMySongsFlow(chatId, senderId, env);
  }

  if (text.startsWith('/start song_')) {
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    if (!isAdmin && !(await checkMembership(senderId, env))) return sendForceJoin(chatId, env);
    const sid = text.slice('/start song_'.length).trim();
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.open_song_prompt,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.app_btn, { web_app: { url: buildMiniAppUrl(origin, l, sid, null, senderId) } }, 'primary')]]
      }, false)
    }, env);
  }

  const curSt = await getState(senderId, env);
  if (curSt && curSt.state_type === 'mysongs_upload' && !text.startsWith('/start')) {
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    if (text === '/cancel' || text === t.cancel || text === t.mysongs_cancel_btn) {
      await clearState(senderId, env);
      return tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_cancelled }, env);
    }
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_only_audio,
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[
          btn(t.mysongs_save_btn, { callback_data: 'mysongs_save' }, 'success'),
          btn(t.mysongs_cancel_btn, { callback_data: 'mysongs_cancel' }, 'danger')
        ]]
      }, false)
    }, env);
  }

  if (!isAdmin) {
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    const labels = welcomeMenuTexts(l);

    if (text === labels.language) return sendLanguageMenu(chatId, env);

    if (text === '/start') {
      const hasLangRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
      if (!hasLangRow || !hasLangRow.lang) return sendLanguageMenu(chatId, env);
      const isMember = await checkMembership(senderId, env);
      if (!isMember) return sendForceJoin(chatId, env);
      return sendWelcome(chatId, env, origin);
    }

    const isMember = await checkMembership(senderId, env);
    if (!isMember) return sendForceJoin(chatId, env);

    if (text.startsWith('/start ')) {
      const p = text.split(' ')[1] || '';
      if (p.startsWith('ver_')) return sendVersionsToUser(chatId, p.slice(4), env, l);
      return sendWelcome(chatId, env, origin);
    }
    if (text === t.search_btn) return tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt }, env);
    if (text === labels.random || text === '/random') {
      const song = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
      if (!song) return tgApi('sendMessage', { chat_id: chatId, text: t.random_empty }, env);
      const songLink = buildChannelLink(song.channel_msg_id);
      const titleText = `🎵 <a href="${songLink}"><b>${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>`;
      return tgApi('sendAudio', {
        chat_id: chatId,
        audio: song.file_id,
        caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [
            [btn(t.link_btn, { url: songLink }, 'primary')],
            [btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]
          ]
        }, false)
      }, env);
    } else if (text === '/player') {
      if (m.chat.type !== 'private') return tgApi('sendMessage', { chat_id: chatId, text: t.only_private }, env);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: '🎧 <b>Grove Music Player</b>\n\n' + t.player_prompt,
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [[btn(t.app_btn, { web_app: { url: buildMiniAppUrl(origin, l, null, null, senderId) } }, 'primary')]]
        }, false)
      }, env);
    } else if (text.startsWith('/')) return;
    else return performSearch(chatId, text, env, t, origin, l);
  }

  const st = await getState(chatId, env);
  if (st && st.state_type === 'waiting_for_song_for_video') {
    let payloadData = { fileId: '' };
    try { payloadData = JSON.parse(st.payload); } catch (e) { payloadData.fileId = st.payload; }
    const fileId = payloadData.fileId;

    let song = null;
    let targetMsgId = null;
    let postLink = 'https://t.me/' + CHANNEL_USERNAME;

    if (text.includes('t.me/')) {
      const mMatch = text.match(/\/(\d+)\/?$/);
      if (mMatch) targetMsgId = parseInt(mMatch[1], 10);
      postLink = text.trim();
    }

    if (text.includes('t.me/') || text.length < 3) {
      song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
    } else {
      song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs WHERE lower(title) LIKE ? OR lower(artist) LIKE ? LIMIT 1')
        .bind('%' + text.toLowerCase() + '%', '%' + text.toLowerCase() + '%').first();
      if (!song) {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
      }
    }

    if (!song) song = { id: null, artist: 'Various Artists', title: 'Music Edit' };

    await clearState(chatId, env);

    const videoCaption = `<blockquote>#edit</blockquote>\n🎵 <a href="${postLink}"><b>Music | ${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
    const postData = { isVideo: true, songId: song.id || null, fileId, artist: song.artist, title: song.title, caption: videoCaption, origin, targetMsgId };
    const pid = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(pid, JSON.stringify(postData)).run();

    const t = T[await getUserLang(chatId, env)];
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

  if (text.includes('t.me/') && text.match(/\/(\d+)$/)) {
    const mMatch = text.match(/\/(\d+)$/);
    if (mMatch) {
      const msgId = parseInt(mMatch[1], 10);
      const latestSong = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
      if (latestSong) {
        await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE file_id=?').bind(msgId, latestSong.file_id).run();
        await clearState(chatId, env);

        const pendingRow = await env.MY_DB.prepare('SELECT post_id, data FROM pending_posts ORDER BY rowid DESC LIMIT 1').first();
        if (pendingRow) {
          const pData = JSON.parse(pendingRow.data);
          pData.targetMsgId = msgId;
          pData.songId = pData.songId || latestSong.id;

          const postLink = text.trim();
          if (pData.isVideo) {
            pData.caption = `<blockquote>#edit</blockquote>\n🎵 <a href="${postLink}"><b>Music | ${escapeHtml(latestSong.artist)} - ${escapeHtml(latestSong.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
          } else if (pData.caption1) {
            const titleRegex = /(🎵 Title:\s*)<b><u>(.*?)<\/u><\/b>/;
            pData.caption1 = pData.caption1.replace(titleRegex, `$1<a href="${postLink}"><b><u>$2</u></b></a>`);
          }
          await env.MY_DB.prepare('UPDATE pending_posts SET data=? WHERE post_id=?').bind(JSON.stringify(pData), pendingRow.post_id).run();
        }

        try {
          const customCaption = `<blockquote>#edit</blockquote>\n🎵 <a href="${text.trim()}"><b>Music | ${escapeHtml(latestSong.artist)} - ${escapeHtml(latestSong.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
          await tgApi('editMessageCaption', {
            chat_id: CHANNEL_ID,
            message_id: msgId,
            caption: customCaption,
            parse_mode: 'HTML'
          }, env);
        } catch (e) {}

        return send(t.video_success.replace('{song}', escapeHtml(latestSong.artist) + ' - ' + escapeHtml(latestSong.title)));
      }
    }
  }

  if (text === '/start' || text.startsWith('/start ')) {
    const p = text.split(' ')[1] || '';
    if (p.startsWith('ver_')) return sendVersionsToUser(chatId, p.slice(4), env, l);
    const hasLangRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
    if (!hasLangRow || !hasLangRow.lang) return sendLanguageMenu(chatId, env);
    return sendWelcome(chatId, env, origin);
  }

  const menuLabels = welcomeMenuTexts(l);
  if (text === t.search_btn) return send(t.search_prompt);
  if (text === menuLabels.random) return handleTextCommand({ ...m, text: '/random' }, origin, env);
  if (text === menuLabels.language) return sendLanguageMenu(chatId, env);

  if (text === '/player') {
    if (m.chat.type !== 'private') return send(t.only_private);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: '🎧 <b>Grove Music Player</b>\n\n' + t.player_prompt,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.app_btn, { web_app: { url: buildMiniAppUrl(origin, l, null, null, senderId) } }, 'primary')]]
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
    const songLink = s.channel_msg_id ? buildChannelLink(s.channel_msg_id) : 'https://t.me/' + CHANNEL_USERNAME;
    const titleText = `🎵 <a href="${songLink}"><b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b></a>`;
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          [btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')],
          [btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]
        ]
      }, false)
    }, env);
  }

  if (text === '/bulkfix' && isAdmin) {
    await setState(chatId, 'bulkfix', '', env);
    return send(t.bulkfix);
  }

  if (text === '/import' && isAdmin) {
    await setState(chatId, 'import', '', env);
    return send(t.import_prompt);
  }

  if (text === '/done' && isAdmin) {
    const activeState = await getState(chatId, env);
    const wasAddingVersions = activeState && activeState.state_type === 'version';
    await clearState(chatId, env);
    if (wasAddingVersions) return send('✅ حالت افزودن ورژن پایان یافت.');
    return send(t.done);
  }

  if (text.startsWith('/addlink ') && isAdmin) {
    const parts = text.slice(9).trim().split(/\s+/);
    if (parts.length < 2) return send(t.usage_addlink);
    const link = parts[0];
    const name = parts.slice(1).join(' ').toLowerCase();
    const mMatch = link.match(/\/(\d+)$/);
    if (!mMatch) return send(t.invalid_link_format);
    const msgId = parseInt(mMatch[1], 10);
    const r = await env.MY_DB.prepare('SELECT file_id,artist,title FROM songs WHERE lower(title) LIKE ? OR lower(artist) LIKE ? LIMIT 1').bind(`%${name}%`, `%${name}%`).first();
    if (!r) return send(t.song_not_found_db);
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE file_id=?').bind(msgId, r.file_id).run();
    return send(`✅ <b>${r.artist} - ${r.title}</b> linked to ${msgId}`);
  }

  if (text.startsWith('/setgenre ') && isAdmin) {
    const raw = text.slice(10).trim();
    const parts = raw.split('|').map(s => s.trim());
    if (parts.length < 2) return send(t.usage_setgenre);
    const target = parts[0], g = parts[1];
    if (target.startsWith('#')) {
      const rowid = parseInt(target.slice(1), 10);
      await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(g, rowid).run();
      return send(`✅ #${rowid} genre set to: ${g}`);
    }
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE lower(title)=lower(?) OR lower(artist)=lower(?)').bind(g, target, target).run();
    return send(`✅ Genre updated to: ${g}`);
  }

  return performSearch(chatId, text, env, t, origin, l);
}

async function handleCallbackQuery(cq, origin, env) {
  const id = cq.id, chatId = cq.message.chat.id, data = cq.data || '', msgId = cq.message.message_id;
  const actorId = cq.from.id;
  const isAdminActor = isAdminUser(actorId);
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const ack = (txt, alert = false) => tgApi('answerCallbackQuery', { callback_query_id: id, text: txt, show_alert: alert }, env);

  const publicCallback = data.startsWith('setlang_') ||
    data === 'check_join' || data === 'welcome_lang' || data === 'start_search' ||
    data === 'welcome_random' || data.startsWith('find-') || data.startsWith('get-') ||
    data === 'mysongs_save' || data === 'mysongs_cancel';
  if (!isAdminActor && !publicCallback) return ack();

  if (data.startsWith('setlang_')) {
    const n = data.slice(8);
    await setUserLang(chatId, n, env);
    await ack(T[n].lang_changed);
    if (!isAdminActor) {
      const isM = await checkMembership(actorId, env);
      if (!isM) return sendForceJoin(chatId, env);
    }
    return sendWelcome(chatId, env, origin);
  }

  if (data === 'check_join') {
    const isM = await checkMembership(actorId, env);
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

  if (!isAdminActor) {
    const isM = await checkMembership(actorId, env);
    if (!isM) {
      await ack(t.not_joined, true);
      return sendForceJoin(chatId, env);
    }
  }

  if (data === 'mysongs_cancel') {
    await clearState(actorId, env);
    await ack(t.mysongs_cancelled);
    try {
      await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.mysongs_cancelled }, env);
    } catch (e) {
      await tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_cancelled }, env);
    }
    return;
  }

  if (data === 'mysongs_save') {
    const st = await getState(actorId, env);
    let payload = { draft: [] };
    if (st && st.state_type === 'mysongs_upload') {
      try { payload = JSON.parse(st.payload || '{}'); } catch (e) {}
    }
    const draft = Array.isArray(payload.draft) ? payload.draft : [];
    if (draft.length === 0) {
      return ack(t.mysongs_empty_draft, true);
    }

    const usedToday = await getUserDailyUsed(actorId, env);
    const allowedCount = isAdminActor ? draft.length : Math.max(0, DAILY_USER_LIMIT - usedToday);
    if (allowedCount === 0) {
      await clearState(actorId, env);
      await ack(t.mysongs_quota_full, true);
      return tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_quota_full, parse_mode: 'HTML' }, env);
    }

    await ack('⏳ ...');
    const toProcess = draft.slice(0, allowedCount);
    const batchCache = {};
    let savedCount = 0;

    for (const item of toProcess) {
      try {
        const meta = await detectSongMetadataFast(item.performer, item.title, item.album, item.fileName, env, batchCache);
        await saveSongToIndex(
          item.fileId,
          meta.title,
          meta.artist,
          null,
          env,
          meta.album,
          meta.genre,
          meta.artworkUrl,
          { source: 'user', ownerId: actorId, createdAt: item.date || Math.floor(Date.now() / 1000) }
        );
        savedCount++;
      } catch (e) {}
    }

    if (savedCount > 0) {
      await incrementUserDailyUsed(actorId, savedCount, env);
    }
    await clearState(actorId, env);

    const doneText = t.mysongs_saved_all.replace('{n}', String(savedCount));
    const replyKb = sanitizeKeyboard({
      inline_keyboard: [[btn(t.mysongs_view_btn, { web_app: { url: buildMiniAppUrl(origin, l, null, 'tabMySongs', actorId) } }, 'primary')]]
    }, false);
    try {
      await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
    } catch (e) {}
    return tgApi('sendMessage', { chat_id: chatId, text: doneText, parse_mode: 'HTML', reply_markup: replyKb }, env);
  }

  if (data === 'start_search') {
    await ack();
    return tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt }, env);
  }

  if (data === 'welcome_random') {
    await ack();
    const s = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.random_empty }, env);
    const songLink = s.channel_msg_id ? buildChannelLink(s.channel_msg_id) : 'https://t.me/' + CHANNEL_USERNAME;
    const titleText = `🎵 <a href="${songLink}"><b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b></a>`;
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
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
    const rowid = parseInt(data.slice(5), 10);
    const s = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowid).first();
    await ack();
    if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results }, env);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>\n\n${t.open_song_prompt}`,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.app_btn, { web_app: { url: buildMiniAppUrl(origin, l, s.id, null, actorId) } }, 'primary')]]
      }, false)
    }, env);
  }

  const dashIdx = data.indexOf('-');
  const action = dashIdx >= 0 ? data.slice(0, dashIdx) : data;
  const uid = dashIdx >= 0 ? data.slice(dashIdx + 1) : '';

  if (action === 'get') {
    const version = await env.MY_DB.prepare('SELECT label,file_id FROM versions WHERE version_id=?').bind(uid).first();
    await ack();
    if (!version) return tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: version.file_id,
      caption: '🎵 <b>' + escapeHtml(version.label || 'Alternative version') + '</b>',
      parse_mode: 'HTML'
    }, env);
  }

  if (action === 'manver') {
    const versions = await env.MY_DB.prepare('SELECT version_id,label FROM versions WHERE song_key=? ORDER BY rowid ASC').bind(uid).all();
    await ack();
    if (!versions.results || !versions.results.length) {
      return tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
    }
    await setState(actorId, 'version_manage', JSON.stringify({ key: uid, origAudioMsgId: msgId, origKeyboard: cq.message.reply_markup }), env);
    const rows = versions.results.map(v => [btn('🗑 ' + (v.label || 'Version'), { callback_data: 'delver-' + v.version_id }, 'danger')]);
    rows.push([btn(t.close || '🔙 Back', { callback_data: 'manback-' + uid }, 'primary')]);
    return tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false) }, env);
  }

  if (action === 'delver') {
    const version = await env.MY_DB.prepare('SELECT song_key FROM versions WHERE version_id=?').bind(uid).first();
    await ack();
    if (!version) return tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
    await env.MY_DB.prepare('DELETE FROM versions WHERE version_id=?').bind(uid).run();
    const stRow = await getState(actorId, env);
    let st = {};
    try { st = stRow && stRow.state_type === 'version_manage' ? JSON.parse(stRow.payload || '{}') : {}; } catch (_) {}
    if (!st.key) st = { key: version.song_key, origAudioMsgId: msgId, origKeyboard: cq.message.reply_markup };
    const remaining = await env.MY_DB.prepare('SELECT version_id,label FROM versions WHERE song_key=? ORDER BY rowid ASC').bind(version.song_key).all();
    if (!remaining.results || !remaining.results.length) {
      await updateOriginalPost(chatId, st, env);
      await clearState(actorId, env);
      return tgApi('sendMessage', { chat_id: chatId, text: t.all_del || '✅ All versions deleted.' }, env);
    }
    const rows = remaining.results.map(v => [btn('🗑 ' + (v.label || 'Version'), { callback_data: 'delver-' + v.version_id }, 'danger')]);
    rows.push([btn(t.close || '🔙 Back', { callback_data: 'manback-' + version.song_key }, 'primary')]);
    return tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false) }, env);
  }

  if (action === 'manback') {
    const stRow = await getState(actorId, env);
    let st = {};
    try { st = stRow && stRow.state_type === 'version_manage' ? JSON.parse(stRow.payload || '{}') : {}; } catch (_) {}
    if (!st.key) st = { key: uid, origAudioMsgId: msgId, origKeyboard: cq.message.reply_markup };
    await clearState(actorId, env);
    await ack();
    return updateOriginalPost(chatId, st, env);
  }

  if (action === 'addver') {
    await setState(actorId, 'version', JSON.stringify({ key: uid, origAudioMsgId: msgId, origKeyboard: cq.message.reply_markup }), env);
    await tgApi('sendMessage', { chat_id: actorId, text: t.send_files }, env);
    return ack();
  }

  if (action === 'pnow') {
    const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
    if (!row) return ack('Expired', true);
    const pData = JSON.parse(row.data);
    await publishPending(pData, env);
    await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
    return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.sent }, env);
  }

  if (action === 'scancel') {
    try { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }); } catch (e) {}
    await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
    return ack(t.cancel);
  }

  if (/^s\d+$/.test(action)) {
    const min = parseInt(action.substring(1), 10);
    if (!isNaN(min)) {
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (row) {
        await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(uid, Math.floor(Date.now() / 1000) + min * 60, row.data).run();
        await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: '✅ ' + min + ' min' }, env);
      }
    }
    return ack();
  }

  if (data.startsWith('pub_')) {
    const parts = data.split('_');
    const delayMinStr = parts.pop();
    const pid = parts.slice(1).join('_');
    const delayMin = parseInt(delayMinStr, 10);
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

async function handleBotRequest(req, env) {
  if (req.method !== 'POST') {
    return new Response('Grove Music Bot is active & running.', { status: 200 });
  }
  try {
    const update = await req.json();
    const origin = new URL(req.url).origin;

    if (update.channel_post) {
      const cp = update.channel_post;
      if (cp.audio && (cp.chat.username === CHANNEL_USERNAME || String(cp.chat.id) === String(CHANNEL_ID))) {
        await saveSongToIndex(cp.audio.file_id, cp.audio.title || 'Unknown Title', cp.audio.performer || 'Unknown Artist', cp.message_id, env, cp.audio.album || '', '', null, {
          source: 'channel',
          createdAt: cp.date || Math.floor(Date.now() / 1000)
        });
      }
      return new Response('OK', { status: 200 });
    }

    if (update.message) {
      const m = update.message;
      if (m.chat && m.chat.type === 'private') {
        try {
          await tgApi('setChatMenuButton', { chat_id: m.chat.id, menu_button: { type: 'default' } }, env);
        } catch (e) {}
      }
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      const senderIsAdmin = isAdminUser(senderId);

      if (m.audio) {
        if (await handleMySongsMedia(m, m.audio, false, env)) return new Response('OK', { status: 200 });
        if (senderIsAdmin) await handleAudioMessage(m, origin, env);
      } else if (m.video || m.video_note) {
        if (!senderIsAdmin) return new Response('OK', { status: 200 });
        const chatId = m.chat.id;
        const lang = await getUserLang(chatId, env);
        const t = T[lang] || T.fa;
        const fileId = m.video ? m.video.file_id : m.video_note.file_id;
        await setState(chatId, 'waiting_for_song_for_video', JSON.stringify({ fileId }), env);
        await tgApi('sendMessage', { chat_id: chatId, text: t.video_received, parse_mode: 'HTML' }, env);
      } else if (m.document) {
        if (await handleMySongsMedia(m, m.document, true, env)) return new Response('OK', { status: 200 });
        if (!senderIsAdmin) return new Response('OK', { status: 200 });
        const chatId = m.chat.id;
        const lang = await getUserLang(chatId, env);
        const t = T[lang] || T.fa;
        const docName = m.document.file_name || '';
        const isAudioDocument = /^audio\//i.test(m.document.mime_type || '') || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(docName);
        const currentState = await getState(chatId, env);
        if (currentState && currentState.state_type === 'version' && isAudioDocument) {
          await handleAudioMessage({ chat: m.chat, audio: m.document, from: m.from, date: m.date }, origin, env);
        } else {
          await tgApi('sendMessage', { chat_id: chatId, text: t.document_received, parse_mode: 'HTML' }, env);
        }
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

export default {
  async fetch(req, env, ctx) {
    await ensureSchema(env);
    const url = new URL(req.url);

    if (url.pathname.startsWith('/app') || url.pathname.startsWith('/api/app') || url.pathname.startsWith('/audio/')) {
      return handleMiniApp(req, env);
    }

    if (req.method === 'POST') {
      try {
        await resetGroveMenuButton(env);
      } catch (e) {}
      const expectedSecret = env.TELEGRAM_WEBHOOK_SECRET;
      const receivedSecret = req.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (expectedSecret && receivedSecret !== expectedSecret) {
        return new Response('Unauthorized', { status: 401 });
      }
    }

    return handleBotRequest(req, env);
  },

  async scheduled(event, env, ctx) {
    await ensureSchema(env);
    const now = Math.floor(Date.now() / 1000);
    const { results } = await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 10').bind(now).all();
    for (const row of results || []) {
      try { await publishPending(JSON.parse(row.data), env); } catch (e) {}
      try { await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run(); } catch (e) {}
    }
  }
};
