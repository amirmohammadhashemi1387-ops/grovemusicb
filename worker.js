// ============================================================================
// Grove Music Bot — v6.2 "Violet Ultra" (Full Features + Fixes)
// ============================================================================

import {
  GENRE_ALIAS_MAP,
  GENRE_ORDER,
  classifyChannelMemberUpdate,
  computeDailyMixPlan,
  handleMiniApp,
  recordChannelMembershipState,
  mapGenresToMiniAppTabs,
  normalizeArtistTitle,
  scoreLyricsCandidate,
  signAudioStreamToken
} from './miniapp.js';
// Auto-generated promo photo asset for Grove Music.
// Single source of truth: ./promo_asset.js (identical bytes; avoids 154 KB duplication).
import { getPromoImageUint8Array } from './promo_asset.js';
import { createSearchChoice } from './search_choice.js';
export { PROMO_IMAGE_BASE64, getPromoImageUint8Array } from './promo_asset.js';


const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const BOT_USERNAME = 'grovemusicbot';
export const ADMIN_IDS = [1113439693, 8480671643, 5719212691];
export const isAdminUser = id => ADMIN_IDS.includes(Number(id));
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';
// Channel posts cannot launch a Telegram Web App directly. Deep-link to the bot;
// after the user starts the bot, it sends a private message with a real web_app button.
const MINI_LINK = 'https://t.me/' + BOT_USERNAME + '?start=open_app';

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
    join_req: 'برای دسترسی به ربات و مینی‌اپ، ابتدا در کانال رسمی عضو شوید:',
    join_btn: 'عضویت در کانال تلگرام',
    check_join: 'تأیید عضویت و ورود',
    joined: 'عضویت شما تأیید شد.',
    not_joined: 'شما هنوز در کانال رسمی عضو نشده‌اید.',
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
    stats_title: '📊 آمار دیتابیس و ممبرها',
    stats_songs_section: '🎵 <b>وضعیت آهنگ‌ها</b>',
    stats_total: 'کل آهنگ‌ها:',
    stats_channel_label: 'کانال',
    stats_mysongs_label: 'آهنگ‌های من',
    stats_linked: 'دارای لینک کانال:',
    stats_missing: 'فاقد لینک کانال:',
    stats_members_section: '👥 <b>وضعیت ممبرها و کاربران</b>',
    stats_channel_members: 'ممبرهای کانال (@Grove_street_music):',
    stats_total_users: 'کل کاربران شناخته‌شده:',
    stats_bot_users: 'کاربران ربات (ثبت زبان):',
    stats_active_users: 'کاربران فعال (۲۴ ساعت / ۷ روز):',
    stats_guest_users: 'مهمان‌های فعال (امروز/۲۴ ساعت):',
    stats_dailymix_optin: 'اعلان Daily Mix فعال:',
    stats_creators_uploaders: 'سازندگان پلی‌لیست / آپلود «آهنگ‌های من»:',
    stats_unavailable: 'نامشخص',
    stats_admin_only: '⛔️ دستور <code>/stats</code> فقط مخصوص ادمین‌های ربات است.',
    stats_top: 'برترین خواننده‌ها:',
    random_empty: '❌ آهنگی در دیتابیس نیست.',
    purge_start: '🧹 در حال پاکسازی تگ‌های اضافی...',
    purge_done: '✅ پاکسازی تگ‌ها تمام شد!',
    video_received: '🎬 ویدیو دریافت شد. لطفاً نام خواننده و آهنگ (یا لینک) را بفرستید تا کپشن اختصاصی و دکمه‌های ارسال آماده شود.',
    document_received: '📥 سند/فایل دریافت شد. در صورت امکان فایل صوتی موزیک (MP3) بفرستید.',
    video_success: '✅ ویدیو / پست کانال با موفقیت به آهنگ <b>{song}</b> متصل شد و کپشن آن تنظیم گردید!',
    song_not_found_db: '❌ آهنگ در دیتابیس پیدا نشد.',
    invalid_link_format: '❌ فرمت لینک اشتباه است.',
    app_btn: '🟣 مینی پلیر',
    only_private: '⚠️ این دستور فقط در چت خصوصی ربات کار می‌کند.',
    player_prompt: '🎧 برای پخش آنلاین آهنگ‌ها، اجرای بازی ریتمیک و مشاهده متن ترانه‌ها روی دکمه زیر بزنید:',
    my_files: '📁 فایل‌های من',
    support: '✉️ پشتیبانی',
    upload_url: '📤 آپلود از لینک',
    help: '❓ راهنما',
    help_text: '❓ راهنمای ربات Grove Music:\n\n🎧 از طریق دکمه «مینی پلیر» می‌توانید به کتابخانه کامل موزیک‌ها، پلیر پیشرفته، متن ترانه‌ها و بازی ریتمیک نئونی دسترسی داشته باشید.\n\n🔍 همچنین می‌توانید نام خواننده یا آهنگ را مستقیماً در چت بفرستید تا جستجو شود.',
    support_text: '💬 پشتیبانی و کانال رسمی:\n\nhttps://t.me/Grove_street_music',
    upload_instructions: '📥 برای ارسال و ذخیره موزیک در ربات، کافی است فایل صوتی (MP3) یا لینک مستقیم آن را بفرستید.',
    my_files_text: '📁 بخش فایل‌ها و موزیک‌های شما:\n\nبرای دسترسی به کتابخانه کامل، پلی‌لیست‌ها و علاقه‌مندی‌ها، روی دکمه مینی پلیر کلیک کنید.',
    change_link_btn: '🔗 عوض کردن لینک چنل',
    add_link_btn: '🔗 اضافه کردن لینک',
    failed_songs_btn: '⚠️ آهنگ های ناموفق',
    ask_channel_link: '🔗 لینک جدید پست کانال را برای آهنگ زیر ارسال کنید:\n\n🎵 <b>{song}</b>\n\nمثال: <code>https://t.me/Grove_street_music/123</code>',
    link_updated: '✅ لینک کانال برای <b>{song}</b> با موفقیت بروزرسانی شد!',
    link_cancelled: '❌ تغییر لینک کانال لغو شد.',
    no_failed_songs: '✅ همه آهنگ‌ها دارای لینک کانال هستند و هیچ آهنگ ناموفقی وجود ندارد.',
    failed_songs_header: '⚠️ <b>آهنگ‌های فاقد لینک کانال ({n}):</b>\nبرای هر آهنگ روی «اضافه کردن لینک» بزنید:',
    next_failed_btn: '➡️ صفحه بعدی آهنگ‌های ناموفق',
    mysongs_prompt: '🎵 <b>افزودن به آهنگ‌های من</b>\n\nفایل‌های صوتی <b>MP3</b> یا <b>M4A</b> خود را ارسال کنید و در پایان دستور /done را بزنید.\nسهمیه امروز شما: <b>{rem}</b>',
    mysongs_quota_full: '⚠️ سهمیه روزانه شما (۱۰ آهنگ در روز به وقت تهران) تکمیل شده است.',
    mysongs_bad_format: '⚠️ فقط فایل‌های صوتی <b>MP3</b> یا <b>M4A</b> پذیرفته می‌شوند.',
    mysongs_added: '✅ آهنگ <b>{song}</b> به آهنگ‌های شما افزوده شد!',
    mysongs_draft_added: '📥 آهنگ <b>{song}</b> در صف ثبت قرار گرفت ({count} فایل).\nفایل بعدی را بفرستید یا برای ثبت در «آهنگ‌های من»، دستور /done را بزنید.',
    mysongs_need_start: '⚠️ برای افزودن آهنگ به «آهنگ‌های من»، ابتدا در مینی‌اپ وارد بخش <b>آهنگ‌های من</b> شوید، روی دکمه <b>+</b> بزنید، آهنگ‌ها را بفرستید و سپس /done را ارسال کنید.',
    mysongs_done_btn: '✅ ثبت نهایی (/done)',
    mysongs_save_btn: '💾 ذخیره',
    mysongs_cancel_btn: '❌ لغو',
    mysongs_empty_draft: '⚠️ فایلی ارسال نشده است. ابتدا فایل‌های MP3 یا M4A را بفرستید و سپس /done را بزنید.',
    mysongs_saved: '✅ آهنگ با موفقیت در «آهنگ‌های من» ثبت شد!',
    mysongs_saved_count: '✅ تعداد <b>{count}</b> آهنگ با موفقیت در «آهنگ‌های من» ثبت شد!',
    mysongs_cancelled: '❌ عملیات لغو شد.',
    mysongs_open_btn: '🎵 مشاهده در آهنگ‌های من'
  },
  en: {
    welcome: '👋 Welcome to Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'Use the buttons below:',
    lang_changed: '✅ Language changed to English.',
    language_prompt: '🌐 Select your language:',
    join_req: 'Please join our official channel to continue:',
    join_btn: 'Join @Grove_street_music',
    check_join: 'Verify Membership',
    joined: 'Membership confirmed.',
    not_joined: 'You have not joined the channel yet.',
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
    stats_title: '📊 Database & Member Stats',
    stats_songs_section: '🎵 <b>Songs Status</b>',
    stats_total: 'Total songs:',
    stats_channel_label: 'Channel',
    stats_mysongs_label: 'My Songs',
    stats_linked: 'With channel link:',
    stats_missing: 'Missing link:',
    stats_members_section: '👥 <b>Members & Users Status</b>',
    stats_channel_members: 'Channel members (@Grove_street_music):',
    stats_total_users: 'Total known users:',
    stats_bot_users: 'Bot users (language set):',
    stats_active_users: 'Active listeners (24h / 7d):',
    stats_guest_users: 'Active guests (today/24h):',
    stats_dailymix_optin: 'Daily Mix notify opt-in:',
    stats_creators_uploaders: 'Playlist creators / My Songs uploaders:',
    stats_unavailable: 'Unavailable',
    stats_admin_only: '⛔️ The <code>/stats</code> command is restricted to bot admins only.',
    stats_top: 'Top artists:',
    random_empty: '❌ No songs in DB.',
    purge_start: '🧹 Cleaning tags...',
    purge_done: '✅ Purge complete!',
    video_received: '🎬 Video received. Please send the artist and song name (or link) to generate the caption and post buttons.',
    document_received: '📥 Document/File received. Please send an audio file (MP3) if possible.',
    video_success: '✅ Video / Channel post successfully linked to <b>{song}</b> and caption updated!',
    song_not_found_db: '❌ Song not found in DB.',
    invalid_link_format: '❌ Invalid link format.',
    app_btn: '🟣 Mini Player',
    only_private: '⚠️ Private chat only.',
    player_prompt: '🎧 Tap below to launch the Mini Player, rhythm game, and synced lyrics:',
    my_files: '📁 My files',
    support: '✉️ Support',
    upload_url: '📤 Upload from URL',
    help: '❓ Help',
    help_text: '❓ Grove Music Help:\n\n🎧 Tap "Mini Player" to access the full library, advanced player, synced lyrics, and rhythm arcade.\n\n🔍 You can also send any song title or artist name here to search.',
    support_text: '💬 Support & Official Channel:\n\nhttps://t.me/Grove_street_music',
    upload_instructions: '📥 To upload music, simply send an audio file (MP3) or direct media link.',
    my_files_text: '📁 Your Music Library:\n\nOpen the Mini Player to access your playlists, favorites, and downloaded tracks.',
    change_link_btn: '🔗 Change Channel Link',
    add_link_btn: '🔗 Add Link',
    failed_songs_btn: '⚠️ Failed / Unlinked Songs',
    ask_channel_link: '🔗 Send the new channel post link for:\n\n🎵 <b>{song}</b>\n\nExample: <code>https://t.me/Grove_street_music/123</code>',
    link_updated: '✅ Channel link updated for <b>{song}</b>!',
    link_cancelled: '❌ Channel link update cancelled.',
    no_failed_songs: '✅ All songs already have a valid channel link.',
    failed_songs_header: '⚠️ <b>Songs without channel link ({n}):</b>\nTap "Add Link" on any track:',
    next_failed_btn: '➡️ Next Unlinked Songs',
    mysongs_prompt: '🎵 <b>Add to My Songs</b>\n\nSend your <b>MP3</b> or <b>M4A</b> audio files, then send /done when finished.\nRemaining today: <b>{rem}</b>',
    mysongs_quota_full: '⚠️ Your daily upload quota (10 songs/day Tehran time) is full.',
    mysongs_bad_format: '⚠️ Only <b>MP3</b> or <b>M4A</b> audio files are accepted.',
    mysongs_added: '✅ <b>{song}</b> added to your songs!',
    mysongs_draft_added: '📥 Queued <b>{song}</b> ({count} track(s)).\nSend more files or send /done to save to My Songs.',
    mysongs_need_start: '⚠️ To add songs to My Songs, first tap the <b>+</b> button in <b>My Songs</b> inside the Mini App, send your audio files, then send /done.',
    mysongs_done_btn: '✅ Save (/done)',
    mysongs_save_btn: '💾 Save',
    mysongs_cancel_btn: '❌ Cancel',
    mysongs_empty_draft: '⚠️ No audio files queued yet. Send MP3/M4A files first, then send /done.',
    mysongs_saved: '✅ Song(s) saved to My Songs!',
    mysongs_saved_count: '✅ Saved <b>{count}</b> track(s) to My Songs!',
    mysongs_cancelled: '❌ Upload cancelled.',
    mysongs_open_btn: '🎵 Open My Songs'
  },
  ru: {
    welcome: '👋 Добро пожаловать в Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'Используйте кнопки ниже:',
    lang_changed: '✅ Язык изменен на Русский.',
    language_prompt: '🌐 Выберите язык:',
    join_req: 'Подпишитесь на официальный канал, чтобы продолжить:',
    join_btn: 'Подписаться на @Grove_street_music',
    check_join: 'Проверить подписку',
    joined: 'Подписка подтверждена.',
    not_joined: 'Вы еще не подписались на канал.',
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
    stats_title: '📊 Статистика базы и участников',
    stats_songs_section: '🎵 <b>Треки</b>',
    stats_total: 'Всего треков:',
    stats_channel_label: 'Канал',
    stats_mysongs_label: 'Мои треки',
    stats_linked: 'С ссылкой:',
    stats_missing: 'Без ссылки:',
    stats_members_section: '👥 <b>Участники и пользователи</b>',
    stats_channel_members: 'Подписчики канала (@Grove_street_music):',
    stats_total_users: 'Всего известных пользователей:',
    stats_bot_users: 'Пользователи бота (язык):',
    stats_active_users: 'Активные слушатели (24ч / 7д):',
    stats_guest_users: 'Гости (сегодня/24ч):',
    stats_dailymix_optin: 'Уведомления Daily Mix:',
    stats_creators_uploaders: 'Авторы плейлистов / загрузки Мои треки:',
    stats_unavailable: 'Недоступно',
    stats_admin_only: '⛔️ Команда <code>/stats</code> доступна только администраторам бота.',
    stats_top: 'Топ:',
    random_empty: '❌ Нет треков.',
    purge_start: '🧹 Очистка...',
    purge_done: '✅ Готово!',
    video_received: '🎬 Видео получено. Отправьте имя исполнителя и название трека (или ссылку), чтобы создать подпись и кнопки.',
    document_received: '📥 Документ/Файл получен. Пожалуйста, отправьте аудиофайл (MP3), если возможно.',
    video_success: '✅ Видео успешно привязано к <b>{song}</b> и подпись обновлена!',
    song_not_found_db: '❌ Трек не найден в БД.',
    invalid_link_format: '❌ Неверный формат.',
    app_btn: '🟣 Мини-плеер',
    only_private: '⚠️ Только личный чат.',
    player_prompt: '🎧 Нажмите ниже, чтобы открыть плеер, тексты и игру:',
    change_link_btn: '🔗 Изменить ссылку канала',
    add_link_btn: '🔗 Добавить ссылку',
    failed_songs_btn: '⚠️ Треки без ссылки',
    ask_channel_link: '🔗 Отправьте новую ссылку поста канала для:\n\n🎵 <b>{song}</b>\n\nПример: <code>https://t.me/Grove_street_music/123</code>',
    link_updated: '✅ Ссылка канала обновлена для <b>{song}</b>!',
    link_cancelled: '❌ Изменение ссылки отменено.',
    no_failed_songs: '✅ У всех треков есть ссылка канала.',
    failed_songs_header: '⚠️ <b>Треки без ссылки канала ({n}):</b>',
    next_failed_btn: '➡️ Следующие треки',
    mysongs_prompt: '🎵 <b>Добавить в Мои треки</b>\n\nОтправьте аудиофайлы <b>MP3</b> или <b>M4A</b>, затем отправьте /done для сохранения.\nОсталось сегодня: <b>{rem}</b>',
    mysongs_quota_full: '⚠️ Дневной лимит (10 треков в день по Тегерану) исчерпан.',
    mysongs_bad_format: '⚠️ Принимаются только файлы <b>MP3</b> и <b>M4A</b>.',
    mysongs_added: '✅ Трек <b>{song}</b> добавлен в ваши треки!',
    mysongs_draft_added: '📥 Трек <b>{song}</b> добавлен в очередь ({count} файл.).\nОтправьте ещё файлы или команду /done для сохранения в «Мои треки».',
    mysongs_need_start: '⚠️ Чтобы добавить треки в «Мои треки», сначала нажмите <b>+</b> в разделе <b>Мои треки</b> в мини-приложении, отправьте файлы и затем /done.',
    mysongs_done_btn: '✅ Сохранить (/done)',
    mysongs_save_btn: '💾 Сохранить',
    mysongs_cancel_btn: '❌ Отмена',
    mysongs_empty_draft: '⚠️ Аудиофайлы не отправлены. Сначала отправьте MP3/M4A, затем /done.',
    mysongs_saved: '✅ Трек успешно сохранён в «Мои треки»!',
    mysongs_saved_count: '✅ Сохранено треков в «Мои треки»: <b>{count}</b>!',
    mysongs_cancelled: '❌ Отменено.',
    mysongs_open_btn: '🎵 Открыть Мои треки'
  },
  ar: {
    welcome: '👋 مرحباً بك في Grove Music Bot!\n\n🎧 ',
    welcome_sub: 'استخدم الأزرار أدناه:',
    lang_changed: '✅ تم تغيير اللغة إلى العربية.',
    language_prompt: '🌐 اختر لغتك المفضلة:',
    join_req: 'يرجى الانضمام إلى القناة الرسمية للمتابعة:',
    join_btn: 'الانضمام إلى @Grove_street_music',
    check_join: 'تأكيد العضوية والمتابعة',
    joined: 'تم تأكيد انضمامك.',
    not_joined: 'لم تنضم إلى القناة بعد.',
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
    stats_title: '📊 إحصائيات القاعدة والأعضاء',
    stats_songs_section: '🎵 <b>حالة الأغاني</b>',
    stats_total: 'الإجمالي:',
    stats_channel_label: 'القناة',
    stats_mysongs_label: 'أغانيّ',
    stats_linked: 'مع روابط:',
    stats_missing: 'بدون روابط:',
    stats_members_section: '👥 <b>حالة الأعضاء والمستخدمين</b>',
    stats_channel_members: 'أعضاء القناة (@Grove_street_music):',
    stats_total_users: 'إجمالي المستخدمين المعروفين:',
    stats_bot_users: 'مستخدمو البوت (اللغة):',
    stats_active_users: 'المستمعون النشطون (24س / 7أ):',
    stats_guest_users: 'الضيوف النشطون (اليوم/24س):',
    stats_dailymix_optin: 'إشعارات Daily Mix المفعّلة:',
    stats_creators_uploaders: 'منشئو قوائم التشغيل / رافعو أغانيّ:',
    stats_unavailable: 'غير متاح',
    stats_admin_only: '⛔️ الأمر <code>/stats</code> مخصص لمسؤولي البوت فقط.',
    stats_top: 'الأكثر استماعاً:',
    random_empty: '❌ لا توجد أغاني.',
    purge_start: '🧹 جاري التنظيف...',
    purge_done: '✅ تم التنظيف!',
    video_received: '🎬 تم استلام الفيديو. أرسل اسم الفنان واسم الأغنية (أو الرابط) لإنشاء الكابشن وأزرار النشر.',
    document_received: '📥 تم استلام المستند/الملف. يرجى إرسال ملف صوتي (MP3) إن أمكن.',
    video_success: '✅ تم ربط الفيديو / المنشور بنجاح بـ <b>{song}</b> وتم تحديث الكابشن!',
    song_not_found_db: '❌ الأغنية غير موجودة في القاعدة.',
    invalid_link_format: '❌ تنسيق الرابط غير صالح.',
    app_btn: '🟣 ميني بلاير',
    only_private: '⚠️ المحادثات الخاصة فقط.',
    player_prompt: '🎧 اضغط أدناه لفتح المشغل ولعبة الإيقاع وكلمات الأغاني:',
    change_link_btn: '🔗 تغيير رابط القناة',
    add_link_btn: '🔗 إضافة رابط',
    failed_songs_btn: '⚠️ الأغاني غير المرتبطة',
    ask_channel_link: '🔗 أرسل رابط منشور القناة الجديد للأغنية:\n\n🎵 <b>{song}</b>\n\nمثال: <code>https://t.me/Grove_street_music/123</code>',
    link_updated: '✅ تم تحديث رابط القناة للأغنية <b>{song}</b>!',
    link_cancelled: '❌ تم إلغاء تغيير الرابط.',
    no_failed_songs: '✅ جميع الأغاني تحتوي على رابط قناة.',
    failed_songs_header: '⚠️ <b>الأغاني بدون رابط قناة ({n}):</b>',
    next_failed_btn: '➡️ الأغاني التالية',
    mysongs_prompt: '🎵 <b>إضافة إلى أغانيّ</b>\n\nأرسل ملفات الصوت <b>MP3</b> أو <b>M4A</b>، ثم أرسل /done عند الانتهاء.\nالمتبقي اليوم: <b>{rem}</b>',
    mysongs_quota_full: '⚠️ لقد استهلكت حصتك اليومية (١٠ أغاني يومياً بتوقیت طهران).',
    mysongs_bad_format: '⚠️ يتم قبول ملفات <b>MP3</b> أو <b>M4A</b> فقط.',
    mysongs_added: '✅ تمت إضافة <b>{song}</b> إلى أغانيّ!',
    mysongs_draft_added: '📥 تمت إضافة <b>{song}</b> إلى المسودة ({count} ملف).\nأرسل ملفات أخرى أو أرسل /done للحفظ في «أغانيّ».',
    mysongs_need_start: '⚠️ لإضافة أغانٍ إلى «أغانيّ»، اضغط أولاً على زر <b>+</b> داخل قسم <b>أغانيّ</b> في التطبيق المصغّر، ثم أرسل الأغاني وبعدها /done.',
    mysongs_done_btn: '✅ حفظ (/done)',
    mysongs_save_btn: '💾 حفظ',
    mysongs_cancel_btn: '❌ إلغاء',
    mysongs_empty_draft: '⚠️ لم يتم إرسال أي ملفات صوتية. أرسل ملفات MP3 أو M4A أولاً ثم أرسل /done.',
    mysongs_saved: '✅ تم حفظ الأغنية في «أغانيّ» بنجاح!',
    mysongs_saved_count: '✅ تم حفظ <b>{count}</b> أغنية في «أغانيّ» بنجاح!',
    mysongs_cancelled: '❌ تم الإلغاء.',
    mysongs_open_btn: '🎵 فتح أغانيّ'
  }
};

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const buildChannelLink = id => 'https://t.me/' + CHANNEL_USERNAME + '/' + id;

let groveMenuButtonReset = false;

// Remove the extra Web App menu button beside the message input.
// The Mini App remains available as the first button in the welcome keyboard.
// NOTE: No longer called on every incoming webhook POST (removed from the hot
// path). Invoke only from explicit admin/setup code if a reset is needed.
async function resetGroveMenuButton(env) {
  if (groveMenuButtonReset) return;
  await tgApi('setChatMenuButton', { menu_button: { type: 'default' } }, env);
  groveMenuButtonReset = true;
}

// --- Channel Direct Messages / forum topic preservation ---------------------
// Bot API 9.2+ delivers messages from a channel's Direct Messages chat with
// `message.direct_messages_topic.topic_id` (and `chat.is_direct_messages=true`).
// Every send/copy/forward to that chat must carry `direct_messages_topic_id`,
// otherwise Telegram rejects it with 400 "channel direct messages topic must be
// specified". Forum messages likewise carry `message_thread_id`.
// We remember the topic of the latest incoming message per chat (short TTL) and
// attach it automatically to outgoing Telegram API payloads for that chat.
const DIRECT_MESSAGES_TOPIC_METHODS = new Set([
  'sendMessage', 'sendPhoto', 'sendVideo', 'sendAnimation', 'sendAudio', 'sendDocument',
  'sendPaidMedia', 'sendSticker', 'sendVideoNote', 'sendVoice', 'sendLocation',
  'sendVenue', 'sendContact', 'sendDice', 'sendInvoice', 'sendMediaGroup',
  'copyMessage', 'copyMessages', 'forwardMessage', 'forwardMessages'
]);
const MESSAGE_THREAD_METHODS = new Set([
  'sendMessage', 'sendPhoto', 'sendVideo', 'sendAnimation', 'sendAudio', 'sendDocument',
  'sendMediaGroup', 'copyMessage', 'forwardMessage'
]);
const ACTIVE_CHAT_TOPIC_TTL_MS = 60 * 60 * 1000;
// chat_id (string) -> { directMessagesTopicId, messageThreadId, ts }
const activeChatTopics = new Map();
const warnedDirectMessagesTopic = new Set();

function rememberIncomingChatTopic(msg) {
  const chat = msg && msg.chat;
  if (!chat || chat.id == null) return;
  const key = String(chat.id);
  const rawDmTopic = msg.direct_messages_topic && msg.direct_messages_topic.topic_id;
  const directMessagesTopicId = Number(rawDmTopic) > 0 ? Number(rawDmTopic) : null;
  const rawThreadId = msg.message_thread_id;
  const messageThreadId = (chat.is_forum || msg.is_topic_message) && Number(rawThreadId) > 0
    ? Number(rawThreadId)
    : null;
  if (directMessagesTopicId == null && messageThreadId == null) {
    // General forum topic / topic-less message: do not reuse another user's topic.
    if (chat.is_direct_messages || chat.is_forum) activeChatTopics.delete(key);
    return;
  }
  activeChatTopics.set(key, { directMessagesTopicId, messageThreadId, ts: Date.now() });
}

function getActiveChatTopic(chatId) {
  if (chatId == null) return null;
  const key = String(chatId);
  const entry = activeChatTopics.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > ACTIVE_CHAT_TOPIC_TTL_MS) {
    activeChatTopics.delete(key);
    return null;
  }
  return entry;
}

function applyActiveChatTopic(method, payload) {
  if (!payload || payload.chat_id == null) return payload;
  if (payload.direct_messages_topic_id != null) return payload;
  const entry = getActiveChatTopic(payload.chat_id);
  if (!entry) return payload;
  if (entry.directMessagesTopicId != null && DIRECT_MESSAGES_TOPIC_METHODS.has(method)) {
    return Object.assign({}, payload, { direct_messages_topic_id: entry.directMessagesTopicId });
  }
  if (
    entry.directMessagesTopicId == null &&
    entry.messageThreadId != null &&
    payload.message_thread_id == null &&
    MESSAGE_THREAD_METHODS.has(method)
  ) {
    return Object.assign({}, payload, { message_thread_id: entry.messageThreadId });
  }
  return payload;
}

function isDirectMessagesTopicError(data) {
  return !!(
    data &&
    Number(data.error_code) === 400 &&
    /channel direct messages topic must be specified/i.test(String(data.description || ''))
  );
}

async function tgApi(m, p, env) {
  const token = cfg(env).BOT_TOKEN;
  const doCall = async (payload) => {
    const r = await fetch('https://api.telegram.org/bot' + token + '/' + m, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    return { status: r.status, data: d };
  };
  let payload = applyActiveChatTopic(m, p);
  let res = await doCall(payload);
  const errDesc = String((res.data && res.data.description) || '');
  const isStyleError = /\bstyle\b/i.test(errDesc) && !/message is not modified/i.test(errDesc);
  if (!res.data.ok && isStyleError && payload && payload.reply_markup && Array.isArray(payload.reply_markup.inline_keyboard)) {
    const hasStyledBtn = payload.reply_markup.inline_keyboard.some(
      (row) => Array.isArray(row) && row.some((b) => b && typeof b === 'object' && 'style' in b)
    );
    if (hasStyledBtn) {
      const strippedKb = payload.reply_markup.inline_keyboard.map((row) =>
        Array.isArray(row)
          ? row.map((b) => {
              if (!b || typeof b !== 'object') return b;
              const copy = Object.assign({}, b);
              delete copy.style;
              return copy;
            })
          : row
      );
      res = await doCall(Object.assign({}, payload, {
        reply_markup: Object.assign({}, payload.reply_markup, { inline_keyboard: strippedKb })
      }));
    }
  }
  // If a direct-messages topic is still required, retry once with the remembered
  // topic when one exists; otherwise log one concise warning and fail quietly.
  if (isDirectMessagesTopicError(res.data) && payload && payload.chat_id != null &&
      payload.direct_messages_topic_id == null && DIRECT_MESSAGES_TOPIC_METHODS.has(m)) {
    const entry = getActiveChatTopic(payload.chat_id);
    if (entry && entry.directMessagesTopicId != null) {
      payload = Object.assign({}, payload, { direct_messages_topic_id: entry.directMessagesTopicId });
      res = await doCall(payload);
    }
  }
  if (!res.data.ok) {
    if (isDirectMessagesTopicError(res.data)) {
      const warnKey = m + ':' + String(p && p.chat_id);
      if (!warnedDirectMessagesTopic.has(warnKey)) {
        warnedDirectMessagesTopic.add(warnKey);
        console.warn('Telegram ' + m + ' skipped for chat ' + String(p && p.chat_id) +
          ': channel direct messages topic is required but no direct_messages_topic was available');
      }
      const topicErr = new Error('Telegram API ' + m + ' skipped: channel direct messages topic is required for this chat');
      topicErr.code = 'DIRECT_MESSAGES_TOPIC_REQUIRED';
      throw topicErr;
    }
    throw new Error('Telegram API ' + m + ' failed (' + res.status + '): ' + (res.data.description || 'unknown error'));
  }
  return res.data;
}

async function tgApiForm(m, fields, fileField, blob, filename, env, extraFiles) {
  const payload = applyActiveChatTopic(m, fields);
  // Streaming file ({stream,size,type}): build multipart manually so
  // the file flows backend -> Worker -> Telegram without buffering.
  if (blob && blob.stream) {
    const boundary = '----grove' + Math.random().toString(36).slice(2)
      + Date.now().toString(36);
    const enc = new TextEncoder();
    const esc = v => String(v).replace(/["\r\n]/g, '');
    let head = '';
    for (const [k, v] of Object.entries(payload)) {
      head += '--' + boundary + '\r\nContent-Disposition: form-data; name="'
        + esc(k) + '"\r\n\r\n' + String(v) + '\r\n';
    }
    head += '--' + boundary + '\r\nContent-Disposition: form-data; name="'
      + esc(fileField) + '"; filename="' + esc(filename)
      + '"\r\nContent-Type: ' + (blob.type || 'application/octet-stream')
      + '\r\n\r\n';
    const seq = [{ bytes: enc.encode(head) }, { stream: blob.stream }];
    let total = seq[0].bytes.byteLength + Number(blob.size || 0);
    if (extraFiles) {
      for (const [k, v] of Object.entries(extraFiles)) {
        if (v && v.blob) {
          const ph = enc.encode('\r\n--' + boundary
            + '\r\nContent-Disposition: form-data; name="' + esc(k)
            + '"; filename="' + esc(v.filename || k)
            + '"\r\nContent-Type: ' + (v.blob.type || 'application/octet-stream')
            + '\r\n\r\n');
          seq.push({ bytes: ph }, { stream: v.blob.stream() });
          total += ph.byteLength + v.blob.size;
        }
      }
    }
    const tail = enc.encode('\r\n--' + boundary + '--\r\n');
    seq.push({ bytes: tail });
    total += tail.byteLength;
    let stage = 0, reader = null;
    const body = new ReadableStream({
      async pull(controller) {
        try {
          while (stage < seq.length) {
            const item = seq[stage];
            if (item.bytes) { stage++; controller.enqueue(item.bytes); return; }
            if (!reader) reader = item.stream.getReader();
            const { done, value } = await reader.read();
            if (!done) { controller.enqueue(value); return; }
            reader = null; stage++;
          }
          controller.close();
        } catch (e) { controller.error(e); }
      }
    });
    const headers = { 'Content-Type': 'multipart/form-data; boundary=' + boundary };
    if (Number(blob.size) > 0) headers['Content-Length'] = String(total);
    const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN
      + '/' + m, { method: 'POST', headers, body, duplex: 'half' });
    const d = await r.json();
    if (!d.ok) throw new Error(d.description || m + ' failed');
    return d;
  }
  const f = new FormData();
  for (const [k, v] of Object.entries(payload)) f.append(k, String(v));
  f.append(fileField, blob, filename);
  // Optional extra file parts (e.g. sendAudio thumbnail via
  // fields.thumbnail='attach://thumbnail'); existing callers omit it.
  if (extraFiles) {
    for (const [k, v] of Object.entries(extraFiles)) {
      if (v && v.blob) f.append(k, v.blob, v.filename || k);
    }
  }
  const r = await fetch('https://api.telegram.org/bot' + cfg(env).BOT_TOKEN + '/' + m, { method: 'POST', body: f });
  const d = await r.json();
  if (!d.ok) {
    if (isDirectMessagesTopicError(d)) {
      const warnKey = m + ':' + String(fields && fields.chat_id);
      if (!warnedDirectMessagesTopic.has(warnKey)) {
        warnedDirectMessagesTopic.add(warnKey);
        console.warn('Telegram ' + m + ' skipped for chat ' + String(fields && fields.chat_id) +
          ': channel direct messages topic is required but no direct_messages_topic was available');
      }
      const topicErr = new Error('Telegram API ' + m + ' skipped: channel direct messages topic is required for this chat');
      topicErr.code = 'DIRECT_MESSAGES_TOPIC_REQUIRED';
      throw topicErr;
    }
    throw new Error(d.description || m + ' failed');
  }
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

function channelKeyboard(appUrl, songKey, hasVersions, songRowId = null) {
  const miniTarget = (songRowId != null && Number(songRowId) > 0)
    ? ('https://t.me/' + BOT_USERNAME + '?startapp=song_' + Number(songRowId))
    : MINI_LINK;
  const kb = [
    [btn('📢 Join', { url: 'https://t.me/' + CHANNEL_USERNAME }, 'success'), btn((songRowId != null && Number(songRowId) > 0) ? '🟣 Play this song' : '🟣 Mini Player', { url: miniTarget }, 'primary')]
  ];
  if (hasVersions && songKey) {
    kb.push([btn(T.en.other_versions, { url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey }, 'success')]);
  }
  return sanitizeKeyboard({ inline_keyboard: kb }, true);
}

// Track schema initialization per DB binding so separate Worker or test DB
// instances initialize cleanly without sharing promises across requests.
const _workerSchemaReadyDbs = new WeakSet();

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

async function ensureSchema(env) {
  if (!env || !env.MY_DB) throw new Error('D1 binding MY_DB is unavailable');
  if (_workerSchemaReadyDbs.has(env.MY_DB)) return;

  const tables = [
    "CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT,artwork_url TEXT,source TEXT DEFAULT 'channel',owner_id INTEGER,created_at INTEGER,file_unique_id TEXT)",
    "CREATE TABLE IF NOT EXISTS versions(version_id TEXT PRIMARY KEY,song_key TEXT,label TEXT,file_id TEXT)",
    "CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY,lang TEXT DEFAULT 'fa',state_type TEXT,payload TEXT)",
    "CREATE TABLE IF NOT EXISTS pending_posts(post_id TEXT PRIMARY KEY,data TEXT)",
    "CREATE TABLE IF NOT EXISTS schedules(id INTEGER PRIMARY KEY AUTOINCREMENT,post_id TEXT,target_time INTEGER,data TEXT)",
    "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)",
    "CREATE TABLE IF NOT EXISTS autogenre_jobs(song_rowid INTEGER PRIMARY KEY,status TEXT DEFAULT 'done',attempts INTEGER DEFAULT 0,last_error TEXT,updated_at TEXT)",
    "CREATE TABLE IF NOT EXISTS user_upload_quota(chat_id INTEGER,day_key TEXT,used_count INTEGER DEFAULT 0,PRIMARY KEY(chat_id,day_key))",
    "CREATE TABLE IF NOT EXISTS user_upload_quota_v2(chat_id INTEGER PRIMARY KEY,day_key TEXT NOT NULL,used_count INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS lyrics_cache(cache_key TEXT PRIMARY KEY,song_id TEXT,artist TEXT,title TEXT,duration_bucket INTEGER,synced INTEGER DEFAULT 0,time_scale REAL DEFAULT 1,lyrics TEXT NOT NULL,source TEXT,created_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS lyrics_translations_cache(cache_key TEXT PRIMARY KEY,song_id TEXT,artist TEXT,title TEXT,target_lang TEXT NOT NULL,detected_lang TEXT,lines_hash TEXT NOT NULL,translations_json TEXT NOT NULL,created_at INTEGER NOT NULL,hits INTEGER DEFAULT 1)",
    "CREATE TABLE IF NOT EXISTS playlists(id TEXT PRIMARY KEY,client_ref TEXT,owner_id TEXT NOT NULL,owner_name TEXT NOT NULL DEFAULT '',name TEXT NOT NULL,description TEXT DEFAULT '',artwork_url TEXT NOT NULL DEFAULT '',visibility TEXT NOT NULL DEFAULT 'private',share_token TEXT,play_count INTEGER NOT NULL DEFAULT 0,is_featured INTEGER NOT NULL DEFAULT 0,custom_position INTEGER NOT NULL DEFAULT 0,published_at INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS playlist_tracks(playlist_id TEXT NOT NULL,song_id INTEGER NOT NULL,position INTEGER NOT NULL DEFAULT 0,added_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(playlist_id,song_id))",
    "CREATE TABLE IF NOT EXISTS playlist_likes(id INTEGER PRIMARY KEY AUTOINCREMENT,playlist_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,UNIQUE(playlist_id,user_id))",
    "CREATE TABLE IF NOT EXISTS playlist_follows(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,playlist_id TEXT NOT NULL,followed_at INTEGER NOT NULL,last_seen_updated_at INTEGER NOT NULL DEFAULT 0,UNIQUE(user_id,playlist_id))",
    "CREATE TABLE IF NOT EXISTS playlist_events(id INTEGER PRIMARY KEY AUTOINCREMENT,playlist_id TEXT NOT NULL,user_id TEXT NOT NULL,event_type TEXT NOT NULL,created_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS user_favorites(user_id TEXT NOT NULL,song_id INTEGER NOT NULL,added_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,song_id))",
    "CREATE TABLE IF NOT EXISTS listening_events(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,song_id INTEGER NOT NULL,event_type TEXT NOT NULL,played_seconds REAL DEFAULT 0,playlist_id TEXT,created_at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS daily_mixes(user_id TEXT NOT NULL,day_key TEXT NOT NULL,song_ids_json TEXT NOT NULL,breakdown_json TEXT,created_at INTEGER NOT NULL,refreshed_count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,day_key))",
    "CREATE TABLE IF NOT EXISTS user_preferences(user_id TEXT PRIMARY KEY,daily_mix_notify INTEGER NOT NULL DEFAULT 0,last_notified_day TEXT,updated_at INTEGER NOT NULL,lyrics_view_style TEXT NOT NULL DEFAULT 'glass',lyrics_view_style_set INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS guest_preview_usage(user_id TEXT NOT NULL,day_key TEXT NOT NULL,used_count INTEGER NOT NULL DEFAULT 0,played_song_ids_json TEXT NOT NULL DEFAULT '[]',updated_at INTEGER NOT NULL,PRIMARY KEY(user_id,day_key))"
  ];

  // 1. Create tables if not present
  for (const statement of tables) {
    await env.MY_DB.prepare(statement).run();
  }

  // 2. Add any missing columns to pre-existing tables before creating indexes
  await ensureTableColumns(env.MY_DB, 'songs', [
    ['artwork_url', 'TEXT'],
    ['source', "TEXT DEFAULT 'channel'"],
    ['owner_id', 'INTEGER'],
    ['created_at', 'INTEGER'],
    ['file_unique_id', 'TEXT']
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
    ['owner_name', "TEXT NOT NULL DEFAULT ''"],
    ['description', "TEXT DEFAULT ''"],
    ['artwork_url', "TEXT NOT NULL DEFAULT ''"],
    ['visibility', "TEXT NOT NULL DEFAULT 'private'"],
    ['share_token', 'TEXT'],
    ['play_count', 'INTEGER NOT NULL DEFAULT 0'],
    ['is_featured', 'INTEGER NOT NULL DEFAULT 0'],
    ['custom_position', 'INTEGER NOT NULL DEFAULT 0'],
    ['published_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['created_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['updated_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['channel_msg_id', 'INTEGER']
  ]);
  await ensureTableColumns(env.MY_DB, 'playlist_follows', [
    ['followed_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['last_seen_updated_at', 'INTEGER NOT NULL DEFAULT 0']
  ]);
  await ensureTableColumns(env.MY_DB, 'user_preferences', [
    ['daily_mix_notify', 'INTEGER NOT NULL DEFAULT 0'],
    ['last_notified_day', 'TEXT'],
    ['updated_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['lyrics_view_style', "TEXT NOT NULL DEFAULT 'glass'"],
    ['lyrics_view_style_set', 'INTEGER NOT NULL DEFAULT 0']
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

  // 3. Create indexes safely (each in try/catch to ensure schema readiness never fails)
  const indexes = [
    "CREATE INDEX IF NOT EXISTS idx_playlists_owner ON playlists(owner_id,updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlists_owner_pos ON playlists(owner_id,custom_position ASC,updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlists_visibility_updated ON playlists(visibility,updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlists_visibility_published ON playlists(visibility,published_at DESC,updated_at DESC)",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_playlists_share_token ON playlists(share_token)",
    "CREATE INDEX IF NOT EXISTS idx_playlists_popular ON playlists(visibility,play_count DESC,updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlists_featured ON playlists(visibility,is_featured DESC,updated_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_tracks_pos ON playlist_tracks(playlist_id,position ASC,added_at ASC)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_tracks_song ON playlist_tracks(song_id)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_likes_playlist ON playlist_likes(playlist_id,created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_likes_user ON playlist_likes(user_id,playlist_id)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_follows_user ON playlist_follows(user_id,followed_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_follows_playlist ON playlist_follows(playlist_id)",
    "CREATE INDEX IF NOT EXISTS idx_playlist_events_pl_type_created ON playlist_events(playlist_id,event_type,created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_user_favorites_user_added ON user_favorites(user_id,added_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_le_user_created ON listening_events(user_id,created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_le_song_type ON listening_events(song_id,event_type,created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_songs_file_unique_id ON songs(file_unique_id)"
  ];
  for (const idxStmt of indexes) {
    try {
      await env.MY_DB.prepare(idxStmt).run();
    } catch (e) {
      console.warn("Index creation notice:", e && e.message ? e.message : e);
    }
  }

  _workerSchemaReadyDbs.add(env.MY_DB);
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

// Search-choice for everyone (admin: «پست در کانال / جستجوی آهنگ»,
// user: «افزودن به مینی‌اپ / جستجوی آهنگ»), behind the D1 settings
// flag search_choice_enabled. Heavy work runs on the Altare backend;
// see search_choice.js. checkMembership is a const declared below, so
// it is wrapped to avoid TDZ at instantiation time.
const searchChoice = createSearchChoice({
  tgApi, tgApiForm, btn, escapeHtml, isAdminUser, adminIds: ADMIN_IDS,
  getState, setState, clearState, signAudioStreamToken,
  handleAudioMessage,
  handleMySongsIncomingAudio: (m, env, origin) => handleMySongsIncomingAudio(m, env, origin),
  checkMembership: (id, env) => checkMembership(id, env),
  sendForceJoin: (id, env) => sendForceJoin(id, env),
  getUserLang, T,
  buildMiniAppUrl: (origin, lang, userId, env, songId) =>
    buildMiniAppUrl(origin, lang, userId, env, songId),
  // Index searched downloads into songs (source='search', owner=user)
  // so the cover card Mini Player button deep-links to the track.
  saveSongToIndex: (fileId, title, artist, msgId, env, album, genre, artwork, opts) =>
    saveSongToIndex(fileId, title, artist, msgId, env, album, genre, artwork, opts)
});

export function getSongKey(a, t) {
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

async function signMiniAppUid(uid, botToken) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid || !botToken || botToken === 'mock-token') return '';
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(String(botToken)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    // Signed mini-app link: "<exp>.<hmac>" over "gm_uid:<uid>:<exp>", 7-day TTL.
    const exp = Math.floor(Date.now() / 1000) + 7 * 86400;
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode('gm_uid:' + cleanUid + ':' + exp));
    const hex = Array.from(new Uint8Array(sigBuf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return exp + '.' + hex;
  } catch (e) {
    return '';
  }
}

async function buildMiniAppUrl(origin, lang, userId, env, songId = null, tab = null, extraParams = null) {
  const safeLang = ['fa', 'en', 'ru', 'ar'].includes(String(lang || '')) ? lang : 'fa';
  const configuredOrigin = env && (env.APP_URL || env.WORKER_URL) ? String(env.APP_URL || env.WORKER_URL).replace(/\/+$/, '') : '';
  let url = (configuredOrigin || origin) + '/app?v=20261231v333&lang=' + encodeURIComponent(safeLang);
  const cleanUid = userId != null ? String(userId).trim() : '';
  if (cleanUid && cleanUid !== 'guest') {
    url += '&uid=' + encodeURIComponent(cleanUid);
    const token = env && env.BOT_TOKEN ? String(env.BOT_TOKEN) : '';
    const sig = await signMiniAppUid(cleanUid, token);
    if (sig) url += '&sig=' + sig;
  }
  const numSong = Number(songId);
  if (Number.isFinite(numSong) && numSong > 0) {
    url += '&song=' + encodeURIComponent(String(Math.floor(numSong)));
  }
  if (tab && /^[a-z0-9_-]{1,24}$/i.test(String(tab))) {
    url += '&tab=' + encodeURIComponent(String(tab));
  }
  if (extraParams && typeof extraParams === 'object') {
    if (extraParams.startapp && /^[a-z0-9_-]{1,64}$/i.test(String(extraParams.startapp))) {
      url += '&startapp=' + encodeURIComponent(String(extraParams.startapp));
    }
    if (extraParams.playlist && /^[a-z0-9_-]{4,64}$/i.test(String(extraParams.playlist))) {
      url += '&playlist=' + encodeURIComponent(String(extraParams.playlist));
    }
  }
  return url;
}

export const UNCLASSIFIED_GENRE_TOKENS = new Set(['', 'other', 'trend', 'remix', 'bass', 'all', 'music', 'audio', 'unknown']);

export const ALLOWED_GENRES = [
  // Core genres
  'Phonk', 'Funk', 'Hip-Hop', 'Pop', 'Rap', 'Electronic', 'Rock', 'R&B', 'Lofi',
  // Electronic sub-genres and styles
  'Hardtekk', 'Tekk', 'Techno', 'Hardstyle', 'House', 'Deep House', 'Tech House',
  'Trance', 'EDM', 'Dubstep', 'Drum & Bass', 'Synthwave', 'Darkwave', 'Ambient',
  'Chill', 'Garage',
  // Phonk sub-genres
  'Drift Phonk', 'Brazilian Phonk',
  // Hip-Hop / Rap sub-genres
  'Trap', 'Drill',
  // Pop / Rock / other real music genres
  'Hyperpop', 'Indie', 'Alternative', 'Metal', 'Jazz', 'Classical', 'Soul',
  'Reggae', 'Disco', 'Afrobeats', 'Latin', 'Acoustic', 'Instrumental',
  // Persian genres
  'Persian Pop', 'Persian Rap', 'Persian Hip-Hop', 'Persian Traditional'
];
const ALLOWED_GENRE_LOOKUP = new Map(ALLOWED_GENRES.map((g) => [g.toLowerCase(), g]));
export const MAX_OUTPUT_GENRES = 7;
// Always enrich up to at least 4 genres while never exceeding the 7-genre cap.
export const MIN_TARGET_GENRES = 4;
// Backwards-compatible alias for existing callers/tests.
export const AI_ENRICH_THRESHOLD = MIN_TARGET_GENRES;

export function mergeVerifiedAndAiGenres(verifiedGenres, inferredGenres, max = MAX_OUTPUT_GENRES) {
  const out = [];
  const seen = new Set();
  const add = (g) => {
    if (!g || !ALLOWED_GENRES.includes(g)) return;
    const key = g.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(g);
  };
  for (const g of verifiedGenres || []) add(g);
  for (const g of inferredGenres || []) add(g);
  return out.slice(0, max);
}

// How many additional distinct complementary genres AI should be asked for so the
// final list reaches at least MIN_TARGET_GENRES without exceeding max.
export function getAiGenreAskRange(existingCount = 0, max = MAX_OUTPUT_GENRES) {
  const have = Math.max(0, Math.min(Number(existingCount) || 0, max));
  const room = max - have;
  if (have >= MIN_TARGET_GENRES || room <= 0) return null;
  const needed = Math.min(MIN_TARGET_GENRES - have, room);
  return { have, room, needed, min: needed, max: Math.min(needed + 1, room) };
}

// Keep only canonical ALLOWED_GENRES that are not already present, deduplicated, capped at max.
export function pickUnusedAllowedGenres(genres, exclude = [], max = MAX_OUTPUT_GENRES) {
  if (!(max > 0)) return [];
  const seen = new Set();
  for (const g of exclude || []) {
    const key = String(g || '').trim().toLowerCase();
    if (key) seen.add(key);
  }
  const out = [];
  for (const raw of genres || []) {
    const key = String(raw || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    const canonical = ALLOWED_GENRE_LOOKUP.get(key);
    if (!canonical) continue;
    seen.add(key);
    out.push(canonical);
    if (out.length >= max) break;
  }
  return out;
}

export const GENRE_NOISE_TAGS = new Set([
  'seen live', 'favorites', 'favorite', 'favourites', 'favourite', 'under 2000 listeners',
  'awesome', 'love', 'beautiful', 'party', 'usa', 'uk', 'u.s.a', 'american', 'british', 'canadian',
  'album', 'single', 'track', 'songs', 'song', 'youtube', 'soundcloud', 'spotify', 'summer',
  'happy', 'sad', 'melancholy', 'greatest hits', 'best', 'cover', 'live', 'top', 'good', 'cool',
  'amazing', 'epic', 'classic', 'oldies', 'swag', 'experimental', 'underground', 'female vocalists',
  'male vocalists', '00s', '80s', '90s', '10s', '2020s', 'english', 'french', 'german', 'korean',
  'japanese', 'arabic', 'spanish', 'italian', 'russian', 'turkish', 'australian', 'swedish', 'norwegian',
  'genre', 'genres', 'music', 'other', 'trend', 'bass', 'all', 'unknown', 'audio', 'remix'
]);

export function isNoiseGenreTag(tag) {
  const t = String(tag || '').toLowerCase().trim();
  if (!t) return true;
  if (UNCLASSIFIED_GENRE_TOKENS.has(t)) return true;
  if (GENRE_NOISE_TAGS.has(t)) return true;
  if (/^\d{2,4}s?$/.test(t)) return true;
  if (/^(?:under|less than)\s+\d+\s+listeners?$/.test(t)) return true;
  if (t.length > 30) return true;
  if (/https?:\/\/|@/.test(t)) return true;
  return false;
}

const PHONK_RE = /phonk|driftphonk|drift\s*phonk|aggrophonch?|krushfunk|super\s*slowed|automotivo|kordhell|dvrst|mc\s*orsen|interworld|sxmpra|ghostface\s*playa|kslv|moondeity|playaphonk/;
const FUNK_RE = /\bfunk\b|baile\s*funk|brazilian\s*funk|funk\s*brasileiro|funk\s*carioca|funk\s*proibid|funk\s*mandelao|montagem|memphis\s*funk|carioca/;
const RAP_RE = /\brap\b|\btrap\b|\bdrill\b|uk\s*drill|\bgrime\b|boom\s*bap|melodic\s*rap|cloud\s*rap|gangsta\s*rap|persian\s*rap|rap\s*farsi|farsi\s*rap|رپ/;
const HIPHOP_RE = /hip[\s-]?hop|hiphop|persian\s*hip[\s-]?hop|هیپ\s*هاپ/;
const POP_RE = /\bpop\b|synth[\s-]?pop|indie\s*pop|dance\s*pop|dream\s*pop|electropop|electro-?pop|psychedelic\s*pop|persian\s*pop|pop\s*farsi|afrobeat|k[\s-]?pop|j[\s-]?pop|hyperpop|city\s*pop|پاپ/;
const ELECTRONIC_RE = /electronic|electro|\bedm\b|\bdance\b|house|techno|trance|dubstep|\bdnb\b|drum\s*(?:and|&)\s*bass|synthwave|future\s*bass|hardstyle|ambient|chillwave|uk\s*garage|phonk\s*house|bass\s*house|slap\s*house|melodic\s*techno|hypertechno|breakbeat|\bjungle\b|downtempo|trip[\s-]?hop|remix|slowed|reverb|sped\s*up|speed\s*up|nightcore|bass\s*boosted|الکترونیک/;
const ROCK_RE = /\brock\b|metal|punk|alternative\s*(?:rock|metal)|alt\s*(?:rock|metal)|indie\s*rock|hard\s*rock|grunge|psychedelic\s*rock|shoegaze|emo|screamo|metalcore|deathcore|post[\s-]?punk|راک/;
const RNB_RE = /r\s*&\s*b|\brnb\b|\bsoul\b|neo[\s-]?soul|rhythm\s*and\s*blues/;
const LOFI_RE = /lo-?fi|lofi/;
// Specific sub-genre / style cues (never version modifiers like sped up/slowed/remix).
const DRIFT_PHONK_RE = /\bdrift\s*phonk\b|\bdriftphonk\b/;
const BRAZILIAN_PHONK_RE = /\bbrazilian\s*phonk\b|\bphonk\s*brasileiro\b/;
const HARDTEKK_RE = /\bhardtekk\b|\bhard\s*tekk\b/;
const TEKK_RE = /\btekk\b/;
const TECHNO_RE = /\btechno\b|\bhypertechno\b/;
const HARDSTYLE_RE = /\bhardstyle\b|\brawstyle\b/;
const DEEP_HOUSE_RE = /\bdeep\s*house\b/;
const TECH_HOUSE_RE = /\btech\s*house\b/;
const HOUSE_RE = /\bhouse\b/;
const TRANCE_RE = /\btrance\b|\bpsytrance\b|\bpsy\s*trance\b/;
const EDM_RE = /\bedm\b/;
const DUBSTEP_RE = /\bdubstep\b|\briddim\b|\btearout\b/;
const DRUM_BASS_RE = /\bdrum\s*(?:and|&|n)\s*bass\b|\bdnb\b|\bd\s*&\s*b\b/;
const SYNTHWAVE_RE = /\bsynthwave\b|\bretrowave\b|\boutrun\b/;
const DARKWAVE_RE = /\bdarkwave\b|\bdark\s*wave\b/;
const AMBIENT_RE = /\bambient\b/;
const CHILL_RE = /\bchill\b|\bchillout\b|\bchill\s*out\b|\bchillhop\b|\bchillwave\b/;
const GARAGE_RE = /\bgarage\b(?!\s*(?:rock|band|punk|revival))|\b2-?step\b|\bbassline\b/;
const TRAP_RE = /\btrap\b/;
const DRILL_RE = /\bdrill\b/;
const HYPERPOP_RE = /\bhyperpop\b/;
const INDIE_RE = /\bindie\b/;
const ALTERNATIVE_RE = /\balternative\b/;
const METAL_RE = /\bmetal\b|\bmetalcore\b|\bdeathcore\b|\bheavy\s*metal\b|\bthrash\b|\bnu[\s-]?metal\b/;
const JAZZ_RE = /\bjazz\b|\bbebop\b/;
const CLASSICAL_RE = /\bclassical\b|\borchestral\b|\bsymphon(?:y|ic)\b|\bconcerto\b|\bopera\b|\bchamber\s*music\b/;
const SOUL_RE = /\bsoul\b|\bneo[\s-]?soul\b|\bmotown\b/;
const REGGAE_RE = /\breggae\b|\bdancehall\b|\bska\b/;
const DISCO_RE = /\bdisco\b|\bnu[\s-]?disco\b|\bitalo[\s-]?disco\b/;
const AFROBEATS_RE = /\bafrobeats?\b|\bamapiano\b|\bafro\s*house\b|\bafro\s*fusion\b/;
const LATIN_RE = /\blatin\b|\blatino\b|\breggaeton\b|\bbachata\b|\bsalsa\b|\bcumbia\b|\bmerengue\b/;
const ACOUSTIC_RE = /\bacoustic\b|\bunplugged\b/;
const INSTRUMENTAL_RE = /\binstrumental\b/;
const GENRE_MODIFIER_ONLY_RE = /^(?:sped\s*up|speed\s*up|slowed(?:\s*(?:\+|&|and)\s*reverb)?|reverb|nightcore|remix|edit|mix|bass\s*boosted|8d(?:\s*audio)?|version|extended(?:\s*mix)?|radio\s*edit)$/i;
const PERSIAN_EXPLICIT_RE = /persian|iranian|farsi|پارسی|فارسی|ایرانی/;
const PERSIAN_TRAD_RE = /\bsonati\b|\btraditional\b|سنتی|کلاسیک|\bclassical\b/;
const SONATI_RE = /\bsonati\b|سنتی/;

const EXACT_GENRE_TAGS = new Set();
for (const key of Object.keys(GENRE_ALIAS_MAP || {})) {
  for (const alias of GENRE_ALIAS_MAP[key] || []) EXACT_GENRE_TAGS.add(String(alias).toLowerCase());
}
for (const g of ALLOWED_GENRES) EXACT_GENRE_TAGS.add(g.toLowerCase());
['persian', 'iranian', 'farsi', 'sonati', 'traditional', 'pop farsi', 'rap farsi', 'persian pop', 'persian rap', 'persian hip-hop', 'persian hip hop', 'persian traditional', 'phonk', 'funk'].forEach((t) => EXACT_GENRE_TAGS.add(t));

export function detectGenresFromText(value) {
  const text = String(value || '').toLowerCase();
  if (!text.trim()) return [];
  const out = [];
  const add = (g) => { if (g && !out.includes(g)) out.push(g); };
  const isPersianScript = /[\u0600-\u06FF]/.test(text);
  const explicitPersian = PERSIAN_EXPLICIT_RE.test(text);
  const persianCtx = isPersianScript || explicitPersian || SONATI_RE.test(text);
  // Specific sub-genres are matched first so they rank before broader parent genres.
  const hasDriftPhonk = DRIFT_PHONK_RE.test(text);
  const hasBrazilianPhonk = BRAZILIAN_PHONK_RE.test(text);
  const hasHardtekk = HARDTEKK_RE.test(text);
  const hasTekk = !hasHardtekk && TEKK_RE.test(text);
  const hasTechno = TECHNO_RE.test(text);
  const hasHardstyle = HARDSTYLE_RE.test(text);
  const hasDeepHouse = DEEP_HOUSE_RE.test(text);
  const hasTechHouse = TECH_HOUSE_RE.test(text);
  const hasHouse = !hasDeepHouse && !hasTechHouse && HOUSE_RE.test(text);
  const hasTrance = TRANCE_RE.test(text);
  const hasEdm = EDM_RE.test(text);
  const hasDubstep = DUBSTEP_RE.test(text);
  const hasDrumBass = DRUM_BASS_RE.test(text);
  const hasSynthwave = SYNTHWAVE_RE.test(text);
  const hasDarkwave = DARKWAVE_RE.test(text);
  const hasAmbient = AMBIENT_RE.test(text);
  const hasChill = CHILL_RE.test(text);
  const hasGarage = GARAGE_RE.test(text);
  const hasTrap = TRAP_RE.test(text);
  const hasDrill = DRILL_RE.test(text);
  const hasHyperpop = HYPERPOP_RE.test(text);
  const hasIndie = INDIE_RE.test(text);
  const hasAlternative = ALTERNATIVE_RE.test(text);
  const hasMetal = METAL_RE.test(text);
  const hasJazz = JAZZ_RE.test(text);
  const hasClassical = CLASSICAL_RE.test(text);
  const hasSoul = SOUL_RE.test(text);
  const hasReggae = REGGAE_RE.test(text);
  const hasDisco = DISCO_RE.test(text);
  const hasAfrobeats = AFROBEATS_RE.test(text);
  const hasLatin = LATIN_RE.test(text);
  const hasAcoustic = ACOUSTIC_RE.test(text);
  const hasInstrumental = INSTRUMENTAL_RE.test(text);
  const hasPhonk = PHONK_RE.test(text);
  const hasFunk = FUNK_RE.test(text);
  const hasRap = RAP_RE.test(text);
  const hasHipHop = HIPHOP_RE.test(text);
  const hasPop = POP_RE.test(text);
  const hasElectronic = ELECTRONIC_RE.test(text) || hasHardtekk || hasTekk || hasTechno || hasHardstyle || hasDeepHouse || hasTechHouse || hasHouse || hasTrance || hasEdm || hasDubstep || hasDrumBass || hasSynthwave || hasDarkwave || hasAmbient || hasChill || hasGarage;
  const hasRock = ROCK_RE.test(text) || hasMetal || hasIndie || hasAlternative;
  const hasRnb = RNB_RE.test(text);
  const hasLofi = LOFI_RE.test(text);
  const hasTrad = PERSIAN_TRAD_RE.test(text);
  const baseCount = [hasPhonk, hasFunk, hasRap, hasHipHop, hasPop, hasElectronic, hasRock, hasRnb, hasLofi].filter(Boolean).length;
  if (persianCtx) {
    if (hasRap) add('Persian Rap');
    else if (hasHipHop) add('Persian Hip-Hop');
    else if (hasTrad) add('Persian Traditional');
    else if (hasPop) add('Persian Pop');
    else if (explicitPersian) add('Persian Pop');
    else if (isPersianScript && baseCount === 0) add('Persian Pop');
  }
  // Specific sub-genres first.
  if (hasDriftPhonk) add('Drift Phonk');
  if (hasBrazilianPhonk) add('Brazilian Phonk');
  if (hasHardtekk) add('Hardtekk');
  else if (hasTekk) add('Tekk');
  if (hasTechno) add('Techno');
  if (hasHardstyle) add('Hardstyle');
  if (hasDeepHouse) add('Deep House');
  if (hasTechHouse) add('Tech House');
  if (hasHouse) add('House');
  if (hasTrance) add('Trance');
  if (hasEdm) add('EDM');
  if (hasDubstep) add('Dubstep');
  if (hasDrumBass) add('Drum & Bass');
  if (hasSynthwave) add('Synthwave');
  if (hasDarkwave) add('Darkwave');
  if (hasAmbient) add('Ambient');
  if (hasChill) add('Chill');
  if (hasGarage) add('Garage');
  if (hasTrap) add('Trap');
  if (hasDrill) add('Drill');
  if (hasHyperpop) add('Hyperpop');
  if (hasIndie) add('Indie');
  if (hasAlternative) add('Alternative');
  if (hasMetal) add('Metal');
  if (hasJazz) add('Jazz');
  if (hasClassical && !(persianCtx && hasTrad)) add('Classical');
  if (hasSoul) add('Soul');
  if (hasReggae) add('Reggae');
  if (hasDisco) add('Disco');
  if (hasAfrobeats) add('Afrobeats');
  if (hasLatin) add('Latin');
  if (hasAcoustic) add('Acoustic');
  if (hasInstrumental) add('Instrumental');
  // Broader parent genres.
  if (hasPhonk) add('Phonk');
  if (hasFunk) add('Funk');
  if (hasRap && !out.includes('Persian Rap')) add('Rap');
  if (hasHipHop && !out.includes('Persian Hip-Hop')) add('Hip-Hop');
  if (hasPop && !out.includes('Persian Pop')) add('Pop');
  if (hasElectronic) add('Electronic');
  if (hasRock) add('Rock');
  if (hasRnb) add('R&B');
  if (hasLofi) add('Lofi');
  return out;
}

function isFreeGenreTagAllowed(tag) {
  const t = String(tag || '').trim().toLowerCase();
  if (!t || isNoiseGenreTag(t)) return false;
  if (!/^[\p{L}\p{N}][\p{L}\p{N}\s&'’.-]{1,29}$/u.test(t)) return false;
  const words = t.split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 3;
}

function capitalizeGenrePart(part) {
  return String(part || '').split(/\s+/).map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '')).join(' ').trim();
}

const LOCAL_STRONG_GENRE_RULES = [
  [DRIFT_PHONK_RE, 'Drift Phonk'],
  [BRAZILIAN_PHONK_RE, 'Brazilian Phonk'],
  [HARDTEKK_RE, 'Hardtekk'],
  [TEKK_RE, 'Tekk'],
  [TECHNO_RE, 'Techno'],
  [HARDSTYLE_RE, 'Hardstyle'],
  [DEEP_HOUSE_RE, 'Deep House'],
  [TECH_HOUSE_RE, 'Tech House'],
  [HOUSE_RE, 'House'],
  [TRANCE_RE, 'Trance'],
  [EDM_RE, 'EDM'],
  [DUBSTEP_RE, 'Dubstep'],
  [DRUM_BASS_RE, 'Drum & Bass'],
  [SYNTHWAVE_RE, 'Synthwave'],
  [DARKWAVE_RE, 'Darkwave'],
  [AMBIENT_RE, 'Ambient'],
  [CHILL_RE, 'Chill'],
  [GARAGE_RE, 'Garage'],
  [TRAP_RE, 'Trap'],
  [DRILL_RE, 'Drill'],
  [HYPERPOP_RE, 'Hyperpop'],
  [INDIE_RE, 'Indie'],
  [ALTERNATIVE_RE, 'Alternative'],
  [METAL_RE, 'Metal'],
  [JAZZ_RE, 'Jazz'],
  [CLASSICAL_RE, 'Classical'],
  [REGGAE_RE, 'Reggae'],
  [SOUL_RE, 'Soul'],
  [DISCO_RE, 'Disco'],
  [AFROBEATS_RE, 'Afrobeats'],
  [LATIN_RE, 'Latin'],
  [ACOUSTIC_RE, 'Acoustic'],
  [INSTRUMENTAL_RE, 'Instrumental']
];

export function inferLocalStrongGenres(artist, title) {
  const text = (String(artist || '') + ' ' + String(title || '')).toLowerCase();
  const found = [];
  const add = (g) => { if (!found.includes(g)) found.push(g); };
  if (PHONK_RE.test(text)) add('Phonk');
  if (FUNK_RE.test(text)) add('Funk');
  if (LOFI_RE.test(text)) add('Lofi');
  if (/\b(?:persian|iranian|farsi)\s*(?:rap|hip[\s-]?hop|pop)\b|(?:rap|pop)\s*farsi\b/.test(text)) {
    if (/rap/.test(text)) add('Persian Rap');
    else if (/hip/.test(text)) add('Persian Hip-Hop');
    else add('Persian Pop');
  }
  if (/\bsonati\b|سنتی|(?:persian|iranian)\s*traditional\b|traditional\s*(?:persian|iranian)\b/.test(text)) add('Persian Traditional');
  for (const [re, label] of LOCAL_STRONG_GENRE_RULES) {
    if (label === 'House' && (found.includes('Deep House') || found.includes('Tech House'))) continue;
    if (label === 'Tekk' && found.includes('Hardtekk')) continue;
    if (re.test(text)) add(label);
  }
  return found.slice(0, MAX_OUTPUT_GENRES);
}

export function inferMultiGenres(artist, title, rawGenres = []) {
  const scores = new Map();
  const firstSeen = new Map();
  let seq = 0;
  const addScore = (genre, weight) => {
    if (!genre) return;
    if (!scores.has(genre)) { scores.set(genre, 0); firstSeen.set(genre, seq++); }
    scores.set(genre, scores.get(genre) + Math.max(0.05, Number(weight) || 1));
  };
  const processGenreText = (text, weight, allowLegacyFallback = false) => {
    const lower = String(text || '').toLowerCase().trim();
    if (!lower) return false;
    const matches = detectGenresFromText(lower);
    if (matches.length) {
      const bonus = EXACT_GENRE_TAGS.has(lower) ? 0.5 : 0;
      // The first match is the specific genre; broader parent genres that follow
      // get a reduced weight so the precise label always ranks above its parent.
      matches.forEach((g, idx) => addScore(g, idx === 0 ? (weight + bonus) : (weight * 0.45)));
      return true;
    }
    if (!allowLegacyFallback) return false;
    if (/\bhip[\s/&-]?hop\b|\brap\b/.test(lower)) { addScore('Hip-Hop', weight); return true; }
    if (/\balternative\b|\bindie\b/.test(lower)) { addScore('Rock', weight); return true; }
    if (/\brb\b|\br&b\b|rhythm\s+and\s+blues/.test(lower)) { addScore('R&B', weight); return true; }
    return false;
  };

  const rawTexts = [];
  for (const rawItem of rawGenres || []) {
    const isObj = rawItem && typeof rawItem === 'object';
    const raw = isObj ? (rawItem.tag || rawItem.name || '') : rawItem;
    const weight = isObj ? Math.max(0.1, Number(rawItem.weight) || 1) : 1;
    rawTexts.push(String(raw || ''));
    const parts = String(raw || '').split(/[,/|;]+/).map((part) => part.trim()).filter(Boolean);
    for (const part of parts) {
      const lower = part.toLowerCase();
      if (UNCLASSIFIED_GENRE_TOKENS.has(lower)) continue;
      if (isNoiseGenreTag(lower)) continue;
      if (processGenreText(lower, weight, true)) continue;
      if (isFreeGenreTagAllowed(lower)) addScore(capitalizeGenrePart(part), Math.min(weight, 1) * 0.5);
    }
  }
  processGenreText((artist || '') + ' ' + (title || ''), 1.2, false);

  const rawJoined = rawTexts.join(' ') + ' ' + (artist || '') + ' ' + (title || '');
  const lowerRawJoined = rawJoined.toLowerCase();
  const persianHint = PERSIAN_EXPLICIT_RE.test(lowerRawJoined) || /[\u0600-\u06FF]/.test(rawJoined);
  const explicitPopSignal = rawTexts.some((raw) => /persian\s*pop|pop\s*farsi|پاپ|\bpop\b/i.test(raw));
  if (persianHint) {
    if (scores.has('Rap')) {
      const merged = (scores.get('Rap') || 0) + (scores.get('Persian Rap') || 0) + 0.35;
      const hadPersianRap = scores.has('Persian Rap');
      const seen = hadPersianRap ? firstSeen.get('Persian Rap') : (firstSeen.get('Rap') ?? seq++);
      scores.delete('Rap');
      scores.set('Persian Rap', merged);
      firstSeen.set('Persian Rap', seen);
    }
    if (scores.has('Traditional') && /\btraditional\b|\bsonati\b|سنتی/i.test(lowerRawJoined)) {
      const merged = (scores.get('Traditional') || 0) + (scores.get('Persian Traditional') || 0) + 0.4;
      const hadPersianTrad = scores.has('Persian Traditional');
      const seen = hadPersianTrad ? firstSeen.get('Persian Traditional') : (firstSeen.get('Traditional') ?? seq++);
      scores.delete('Traditional');
      scores.set('Persian Traditional', merged);
      firstSeen.set('Persian Traditional', seen);
    }
  }
  if (scores.has('Persian Rap')) scores.delete('Rap');
  if (scores.has('Persian Hip-Hop')) scores.delete('Hip-Hop');
  if (scores.has('Persian Pop')) {
    scores.delete('Pop');
    if (!explicitPopSignal && scores.size > 1) scores.delete('Persian Pop');
  }
  if (!scores.size) return ['Other'];
  const PRIORITY = { Phonk: 1, Funk: 2, 'Persian Rap': 3, 'Persian Pop': 4, 'Persian Hip-Hop': 5, 'Persian Traditional': 6 };
  const ranked = Array.from(scores.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    const pa = PRIORITY[a[0]] || 50;
    const pb = PRIORITY[b[0]] || 50;
    if (pa !== pb) return pa - pb;
    return firstSeen.get(a[0]) - firstSeen.get(b[0]);
  });
  return ranked.slice(0, MAX_OUTPUT_GENRES).map(([g]) => g);
}

const VERSION_MARKER_WORDS = 'slowed|reverb|sped\\s*up|speed\\s*up|nightcore|remix|bass\\s*boosted|official\\s*(?:audio|video|lyrics?|music\\s*video)|lyrics?|audio|video|edit|version|ver\\.?|8d|instrumental|karaoke|cover|live|acoustic|extended|radio|bootleg|mashup|loop|tiktok|prod\\.?|deluxe|remaster(?:ed)?|explicit|clean|hd|4k';

export function stripVersionMarkers(text) {
  let s = String(text || '');
  try {
    const bracketRe = new RegExp('\\s*[\\(\\[\\{][^\\)\\]\\}]*?(?:' + VERSION_MARKER_WORDS + ')[^\\)\\]\\}]*?[\\)\\]\\}]', 'gi');
    s = s.replace(bracketRe, ' ');
    const tailRe = new RegExp('\\s*[-–—]\\s*(?:' + VERSION_MARKER_WORDS + ')(?:\\s*[+&/]\\s*(?:' + VERSION_MARKER_WORDS + '))*\\s*$', 'gi');
    s = s.replace(tailRe, ' ');
    s = s.replace(/\s+(?:slowed|reverb|bass\s*boosted|nightcore|sped\s*up|speed\s*up)(?:\s*[+&/]\s*(?:slowed|reverb|bass\s*boosted|nightcore|sped\s*up|speed\s*up))*\s*$/gi, ' ');
  } catch (e) {}
  return s.replace(/[\(\[\{]\s*[\)\]\}]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function buildGenreSearchMeta(artist, title) {
  const stripExt = (v) => String(v || '').replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '').trim();
  const rawArtist = stripExt(artist);
  const rawTitle = stripExt(title);
  const cleanMeta = normalizeArtistTitle(rawArtist, rawTitle);
  let cleanArtist = stripVersionMarkers(cleanMeta && cleanMeta.artist ? cleanMeta.artist : (/^(?:unknown(?:\s+artist)?|various(?:\s+artists)?)$/i.test(rawArtist) ? '' : rawArtist));
  let cleanTitle = stripVersionMarkers(cleanMeta && cleanMeta.title ? cleanMeta.title : (/^unknown(?:\s+title)?$/i.test(rawTitle) ? '' : rawTitle));
  if (/^(?:unknown(?:\s+artist)?|various(?:\s+artists)?)$/i.test(cleanArtist)) cleanArtist = '';
  if (/^unknown(?:\s+title)?$/i.test(cleanTitle)) cleanTitle = '';
  const query = [cleanArtist, cleanTitle].filter(Boolean).join(' ').trim();
  return { artist: cleanArtist, title: cleanTitle, query };
}

export function buildGenreSearchQuery(artist, title) {
  return buildGenreSearchMeta(artist, title).query;
}

const MATCH_STOP_WORDS = new Set(['feat', 'ft', 'featuring', 'remix', 'slowed', 'reverb', 'sped', 'nightcore', 'official', 'audio', 'video', 'lyric', 'lyrics', 'music', 'version', 'edit', 'bass', 'boosted', 'original', 'prod']);

const MATCH_FOLD = {
  'ي': 'ی', 'ك': 'ک', 'ة': 'ه', 'ؤ': 'و', 'إ': 'ا', 'أ': 'ا', 'آ': 'ا',
  'ٱ': 'ا', 'ى': 'ی', 'ئ': 'ی', 'ۀ': 'ه', 'ھ': 'ه', 'ہ': 'ه', 'ے': 'ی',
  'ں': 'ن', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'đ': 'd',
  'ð': 'd', 'þ': 'th', 'ł': 'l', 'ħ': 'h', 'ŋ': 'n', 'ı': 'i',
  'ſ': 's', 'ς': 'σ', 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ',
};
// Non-ASCII decimal digit blocks -> ASCII digit.
const DIGIT_BLOCKS = [0x0660, 0x06F0, 0x07C0, 0x0966, 0x09E6, 0x0A66,
  0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66, 0x0DE6, 0x0E50,
  0x0ED0, 0x0F20, 0x1040, 0x1090, 0x17E0, 0x1810, 0x1946, 0x19D0,
  0x1A80, 0x1A90, 0x1B50, 0x1BB0, 0x1C40, 0x1C50, 0xA620, 0xA8D0,
  0xA900, 0xA9D0, 0xA9F0, 0xAA50, 0xABF0, 0xFF10];

export function normalizeMatchText(value) {
  // Mirror backend normalize(): fold equivalent spellings in every
  // script, drop only optional diacritics/vocalisation, and keep
  // meaningful combining marks (Indic vowel signs, Thai tones,
  // Japanese dakuten) instead of splitting/merging those words.
  let text = String(value || '').normalize('NFKC').toLowerCase();
  text = [...text].map((ch) => {
    if (MATCH_FOLD[ch]) return MATCH_FOLD[ch];
    const code = ch.codePointAt(0);
    if (code >= 0x30A1 && code <= 0x30F6) {
      return String.fromCodePoint(code - 0x60); // katakana -> hiragana
    }
    for (const base of DIGIT_BLOCKS) {
      if (code >= base && code <= base + 9) return String(code - base);
    }
    return ch;
  }).join('');
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0483-\u0489\u0591-\u05bd\u05bf\u05c1-\u05c2\u05c4-\u05c7\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed\u0711\u0730-\u074a\u07a6-\u07b0\u07eb-\u07f3\u0816-\u0828\u0859-\u085b\u08d3-\u08ff\u1ab0-\u1ace\u1dc0-\u1dff\u20d0-\u20f0\ufe00-\ufe0f\ufe20-\ufe2f\u0640\ufeff\u00ad\u200d]/g, '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim();
}

function matchTokens(value) {
  const tokens = [];
  for (const token of normalizeMatchText(value).split(' ')) {
    if (!token || MATCH_STOP_WORDS.has(token)) continue;
    // Single Han/kana/Hangul characters are whole words.
    if (token.length < 2
        && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(token)) {
      continue;
    }
    tokens.push(token);
    // No-space scripts: character bigrams expose artist/title parts.
    const chars = [...token];
    if (chars.length >= 3
        && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(token)) {
      for (let i = 0; i + 1 < chars.length; i++) {
        tokens.push(chars[i] + chars[i + 1]);
      }
    }
  }
  return tokens;
}

function stemToken(token) {
  return token.length >= 4 ? token.replace(/(?:es|s)$/, '') : token;
}

function hasTokenHit(token, candidateSet) {
  if (candidateSet.has(token)) return true;
  const stem = stemToken(token);
  for (const c of candidateSet) {
    if (stemToken(c) === stem) return true;
  }
  return false;
}

function overlapFraction(queryTokens, candidateText) {
  if (!queryTokens.length) return 0;
  const candidateSet = new Set(matchTokens(candidateText));
  if (!candidateSet.size) return 0;
  let hit = 0;
  for (const t of queryTokens) {
    if (hasTokenHit(t, candidateSet)) hit++;
  }
  return hit / queryTokens.length;
}

export function verifyArtistTitleMatch(qArtist, qTitle, cArtist, cTitle) {
  const qa = matchTokens(qArtist);
  const qt = matchTokens(qTitle);
  const titleOverlap = overlapFraction(qt, cTitle);
  const artistOverlap = overlapFraction(qa, cArtist);
  const normQ = normalizeMatchText((qArtist || '') + ' ' + (qTitle || ''));
  const normC = normalizeMatchText((cArtist || '') + ' ' + (cTitle || ''));
  if (normQ && normQ === normC) return { accepted: true, score: 1, titleOverlap: 1, artistOverlap: 1 };
  if (qt.length) {
    const titleOk = qt.length === 1 ? titleOverlap >= 1 : titleOverlap >= 0.6;
    if (!titleOk) return { accepted: false, score: titleOverlap, titleOverlap, artistOverlap };
    if (qa.length) {
      const artistOk = qa.length === 1 ? artistOverlap >= 1 : artistOverlap >= 0.5;
      if (!artistOk) return { accepted: false, score: titleOverlap * 0.6, titleOverlap, artistOverlap };
      const score = titleOverlap * 0.65 + artistOverlap * 0.35;
      return { accepted: true, score, titleOverlap, artistOverlap };
    }
    if (titleOverlap < 0.75) return { accepted: false, score: titleOverlap, titleOverlap, artistOverlap };
    return { accepted: true, score: titleOverlap, titleOverlap, artistOverlap };
  }
  if (qa.length) {
    const artistOk = qa.length === 1 ? artistOverlap >= 1 : artistOverlap >= 0.5;
    if (!artistOk) return { accepted: false, score: artistOverlap, titleOverlap, artistOverlap };
    return { accepted: true, score: artistOverlap, titleOverlap, artistOverlap };
  }
  return { accepted: false, score: 0, titleOverlap, artistOverlap };
}

export function verifyArtistNameMatch(qArtist, cArtist) {
  const qa = matchTokens(qArtist);
  if (!qa.length) return { accepted: false, score: 0 };
  const overlap = overlapFraction(qa, cArtist);
  const accepted = qa.length === 1 ? overlap >= 1 : overlap >= 0.5;
  return { accepted, score: overlap };
}

function getPathValue(obj, path) {
  if (typeof path === 'function') return path(obj);
  return String(path || '').split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function pickBestVerifiedMatch(candidates, queryArtist, queryTitle, fields) {
  let best = null;
  for (const cand of candidates || []) {
    if (!cand) continue;
    const cArtist = getPathValue(cand, fields.artist);
    const cTitle = getPathValue(cand, fields.title);
    const v = verifyArtistTitleMatch(queryArtist, queryTitle, cArtist, cTitle);
    if (v.accepted && (!best || v.score > best.score)) best = { item: cand, score: v.score };
  }
  return best ? best.item : null;
}

export function pickBestItunesResult(results, artist, title) {
  return pickBestVerifiedMatch(results, artist, title, { artist: 'artistName', title: 'trackName' });
}

export function pickBestDeezerResult(data, artist, title) {
  return pickBestVerifiedMatch(data, artist, title, { artist: (r) => r && r.artist && r.artist.name, title: 'title' });
}

export function pickBestSpotifyTrackItem(items, artist, title) {
  return pickBestVerifiedMatch(items, artist, title, { artist: (r) => ((r && r.artists) || []).map((a) => a && a.name).filter(Boolean).join(' '), title: 'name' });
}

export function pickBestSpotifyArtistItem(items, artist) {
  let best = null;
  for (const item of items || []) {
    const v = verifyArtistNameMatch(artist, item && item.name);
    if (v.accepted && (!best || v.score > best.score)) best = { item, score: v.score };
  }
  return best ? best.item : null;
}

export function pickBestItunesArtistResult(results, artist) {
  let best = null;
  for (const item of results || []) {
    const v = verifyArtistNameMatch(artist, item && item.artistName);
    if (v.accepted && (!best || v.score > best.score)) best = { item, score: v.score };
  }
  return best ? best.item : null;
}

function createRequestBudget(opts = {}) {
  const canFetch = typeof opts.canFetch === 'function' ? opts.canFetch : () => true;
  const onFetch = typeof opts.onFetch === 'function' ? opts.onFetch : () => {};
  let count = 0;
  return {
    can(cost = 1) { return canFetch(cost); },
    spend(cost = 1) { count += cost; onFetch(cost); },
    get count() { return count; }
  };
}

async function fetchJsonSafe(url, init) {
  try {
    const r = await fetch(url, init);
    if (!r || !r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

let _spotifyTokenCache = { token: '', expiresAt: 0, key: '' };

export function resetSpotifyTokenCache() {
  _spotifyTokenCache = { token: '', expiresAt: 0, key: '' };
}

export function hasCachedSpotifyToken(C) {
  const spId = C && C.SP_ID;
  const spSec = C && C.SP_SEC;
  if (!spId || !spSec) return false;
  return !!(_spotifyTokenCache.token && _spotifyTokenCache.key === (String(spId) + ':' + String(spSec)) && Date.now() < _spotifyTokenCache.expiresAt);
}

export async function getSpotifyAccessToken(C, opts = {}) {
  const spId = C && C.SP_ID;
  const spSec = C && C.SP_SEC;
  if (!spId || !spSec || String(spId).startsWith('MY_') || String(spSec).startsWith('MY_')) return '';
  const key = String(spId) + ':' + String(spSec);
  if (_spotifyTokenCache.token && _spotifyTokenCache.key === key && Date.now() < _spotifyTokenCache.expiresAt) return _spotifyTokenCache.token;
  const budget = opts.budget || null;
  if (budget && !budget.can(1)) return '';
  if (budget) budget.spend(1);
  try {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + btoa(String(spId) + ':' + String(spSec))
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(5000)
    });
    if (!res || !res.ok) return '';
    const data = await res.json();
    if (!data || !data.access_token) return '';
    const expiresIn = Number(data.expires_in) || 3600;
    const ttlSec = Math.max(30, expiresIn - 60);
    _spotifyTokenCache = { token: data.access_token, expiresAt: Date.now() + ttlSec * 1000, key };
    return data.access_token;
  } catch (e) {
    return '';
  }
}

export async function fetchSpotifyGenreSignals(cleanArtist, cleanTitle, C, opts = {}) {
  const budget = createRequestBudget(opts);
  const subOpts = { canFetch: (c = 1) => budget.can(c), onFetch: (c = 1) => budget.spend(c) };
  const out = { tags: [], requests: 0 };
  if (!C || !C.SP_ID || !C.SP_SEC || String(C.SP_ID).startsWith('MY_') || String(C.SP_SEC).startsWith('MY_')) return out;
  const token = await getSpotifyAccessToken(C, { budget });
  if (!token) { out.requests = budget.count; return out; }
  const auth = { Authorization: 'Bearer ' + token };
  let foundArtistId = '';
  if (cleanArtist && cleanTitle && budget.can(1)) {
    budget.spend(1);
    const query = [cleanArtist, cleanTitle].join(' ');
    const data = await fetchJsonSafe('https://api.spotify.com/v1/search?q=' + encodeURIComponent(query) + '&type=track&limit=5', { headers: auth, signal: AbortSignal.timeout(5000) });
    const items = data && data.tracks && data.tracks.items;
    const track = pickBestSpotifyTrackItem(items, cleanArtist, cleanTitle);
    if (track) {
      const artists = track.artists || [];
      const matchedArtist = artists.find((a) => a && verifyArtistNameMatch(cleanArtist, a.name).accepted) || artists[0];
      foundArtistId = matchedArtist && matchedArtist.id ? matchedArtist.id : '';
    }
  }
  if (foundArtistId && budget.can(1)) {
    budget.spend(1);
    const ad = await fetchJsonSafe('https://api.spotify.com/v1/artists/' + encodeURIComponent(foundArtistId), { headers: auth, signal: AbortSignal.timeout(5000) });
    if (ad && Array.isArray(ad.genres)) ad.genres.slice(0, 8).forEach((g) => out.tags.push({ tag: g, weight: 1.3, source: 'spotify' }));
  }
  if (!out.tags.length && cleanArtist && budget.can(1)) {
    budget.spend(1);
    const data = await fetchJsonSafe('https://api.spotify.com/v1/search?q=' + encodeURIComponent(cleanArtist) + '&type=artist&limit=5', { headers: auth, signal: AbortSignal.timeout(5000) });
    const items = data && data.artists && data.artists.items;
    const artist = pickBestSpotifyArtistItem(items, cleanArtist);
    if (artist && artist.id && budget.can(1)) {
      budget.spend(1);
      const ad = await fetchJsonSafe('https://api.spotify.com/v1/artists/' + encodeURIComponent(artist.id), { headers: auth, signal: AbortSignal.timeout(5000) });
      if (ad && Array.isArray(ad.genres)) ad.genres.slice(0, 8).forEach((g) => out.tags.push({ tag: g, weight: 1.2, source: 'spotify' }));
    }
  }
  out.requests = budget.count;
  return out;
}

export async function fetchItunesGenreSignals(cleanArtist, cleanTitle, opts = {}) {
  const budget = createRequestBudget(opts);
  const subOpts = { canFetch: (c = 1) => budget.can(c), onFetch: (c = 1) => budget.spend(c) };
  const out = { tags: [], requests: 0 };
  const query = [cleanArtist, cleanTitle].filter(Boolean).join(' ').trim();
  if (!query || !budget.can(1)) return out;
  budget.spend(1);
  const data = await fetchJsonSafe('https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=song&limit=5', { signal: AbortSignal.timeout(4000) });
  const best = pickBestItunesResult(data && data.results, cleanArtist, cleanTitle);
  if (best && best.primaryGenreName) out.tags.push({ tag: best.primaryGenreName, weight: 1.4, source: 'itunes' });
  out.requests = budget.count;
  return out;
}

export async function fetchItunesArtistGenreSignals(cleanArtist, opts = {}) {
  const budget = createRequestBudget(opts);
  const subOpts = { canFetch: (c = 1) => budget.can(c), onFetch: (c = 1) => budget.spend(c) };
  const out = { tags: [], requests: 0 };
  if (!cleanArtist || !budget.can(1)) return out;
  budget.spend(1);
  const data = await fetchJsonSafe('https://itunes.apple.com/search?term=' + encodeURIComponent(cleanArtist) + '&entity=song&limit=5', { signal: AbortSignal.timeout(4000) });
  const best = pickBestItunesArtistResult(data && data.results, cleanArtist);
  if (best && best.primaryGenreName) out.tags.push({ tag: best.primaryGenreName, weight: 1.0, source: 'itunes-artist' });
  out.requests = budget.count;
  return out;
}

export async function fetchDeezerGenreSignals(cleanArtist, cleanTitle, opts = {}) {
  const budget = createRequestBudget(opts);
  const subOpts = { canFetch: (c = 1) => budget.can(c), onFetch: (c = 1) => budget.spend(c) };
  const out = { tags: [], requests: 0 };
  const query = [cleanArtist, cleanTitle].filter(Boolean).join(' ').trim();
  if (!query || !budget.can(1)) return out;
  budget.spend(1);
  const data = await fetchJsonSafe('https://api.deezer.com/search?q=' + encodeURIComponent(query) + '&limit=5', { signal: AbortSignal.timeout(4000) });
  const best = pickBestDeezerResult(data && data.data, cleanArtist, cleanTitle);
  if (!best || !best.id || !budget.can(1)) { out.requests = budget.count; return out; }
  budget.spend(1);
  const td = await fetchJsonSafe('https://api.deezer.com/track/' + encodeURIComponent(best.id), { signal: AbortSignal.timeout(4000) });
  if (td && td.genres && Array.isArray(td.genres.data)) {
    td.genres.data.slice(0, 4).forEach((g) => { if (g && g.name) out.tags.push({ tag: g.name, weight: 1.2, source: 'deezer' }); });
  }
  out.requests = budget.count;
  return out;
}

export function filterLastfmTags(rawTags) {
  const arr = Array.isArray(rawTags) ? rawTags : (rawTags ? [rawTags] : []);
  return arr
    .filter((x) => x && typeof x.name === 'string')
    .map((x) => ({ name: x.name.trim(), count: Number(x.count) || 0 }))
    .filter((x) => x.name.length > 2 && x.name.length <= 30 && !isNoiseGenreTag(x.name))
    .slice(0, 10);
}

export async function fetchLastfmGenreSignals(cleanArtist, cleanTitle, C, opts = {}) {
  const budget = createRequestBudget(opts);
  const out = { tags: [], requests: 0, source: '' };
  const apiKey = C && C.LASTFM;
  if (!apiKey || !budget.can(1)) return out;
  let warnedForbidden = false;
  const fetchLastfmJson = async (url) => {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'GroveMusicBot/1.0', Accept: 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (!r || !r.ok) {
        if (r && r.status === 403 && !warnedForbidden) {
          warnedForbidden = true;
          console.warn('Last.fm genre tags returned HTTP 403; continuing without Last.fm tags for this track.');
        }
        return null;
      }
      return await r.json();
    } catch (e) {
      return null;
    }
  };
  const addTags = (filtered, source) => {
    filtered.forEach((t, i) => {
      const weight = 0.6 + (Math.min(100, Math.max(0, t.count)) / 100) * 1.4;
      out.tags.push({ tag: t.name, weight, source, rank: i });
    });
    if (filtered.length) out.source = source;
  };
  if (cleanArtist && cleanTitle && budget.can(1)) {
    budget.spend(1);
    const url = 'https://ws.audioscrobbler.com/2.0/?method=track.getTopTags&api_key=' + encodeURIComponent(apiKey) + '&artist=' + encodeURIComponent(cleanArtist) + '&track=' + encodeURIComponent(cleanTitle) + '&autocorrect=1&format=json';
    const ld = await fetchLastfmJson(url);
    const filtered = filterLastfmTags(ld && ld.toptags && ld.toptags.tag);
    if (filtered.length) { addTags(filtered, 'lastfm-track'); out.requests = budget.count; return out; }
  }
  if (cleanArtist && budget.can(1)) {
    budget.spend(1);
    const url = 'https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key=' + encodeURIComponent(apiKey) + '&artist=' + encodeURIComponent(cleanArtist) + '&autocorrect=1&format=json';
    const ld = await fetchLastfmJson(url);
    const filtered = filterLastfmTags(ld && ld.toptags && ld.toptags.tag);
    if (filtered.length) addTags(filtered, 'lastfm-artist');
  }
  out.requests = budget.count;
  return out;
}

export function parseAiGenreResponse(text) {
  const out = [];
  const push = (g) => { if (g && ALLOWED_GENRES.includes(g) && !out.includes(g)) out.push(g); };
  String(text || '').split(/[,\n;|]+/).forEach((raw) => {
    const cleaned = String(raw || '').replace(/^[\s\-*•\d.)]+/, '').replace(/[.!?:]+$/, '').trim();
    if (!cleaned || cleaned.length > 30) return;
    // Version modifiers (sped up / slowed / remix / edit / mix …) are never genres.
    if (GENRE_MODIFIER_ONLY_RE.test(cleaned)) return;
    const direct = ALLOWED_GENRE_LOOKUP.get(cleaned.toLowerCase());
    if (direct) { push(direct); return; }
    detectGenresFromText(cleaned).filter((g) => ALLOWED_GENRES.includes(g)).forEach(push);
  });
  return out.slice(0, MAX_OUTPUT_GENRES);
}

// Workers AI can answer with { response: '...' }, a plain string, or an array of
// chunks depending on the binding/model. Normalise all shapes to a single string.
export function extractAiGenreResponseText(ai) {
  if (ai == null) return '';
  if (typeof ai === 'string') return ai;
  if (Array.isArray(ai)) {
    return ai.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        if (typeof item.response === 'string') return item.response;
        if (typeof item.text === 'string') return item.text;
        if (typeof item.generated_text === 'string') return item.generated_text;
      }
      return '';
    }).filter(Boolean).join(', ');
  }
  if (typeof ai === 'object') {
    if (typeof ai.response === 'string') return ai.response;
    if (ai.response && typeof ai.response === 'object') return extractAiGenreResponseText(ai.response);
    if (typeof ai.generated_text === 'string') return ai.generated_text;
    if (typeof ai.text === 'string') return ai.text;
    try { return JSON.stringify(ai); } catch (e) { return ''; }
  }
  return String(ai);
}

// Build the caption genre hashtag line: #trend + up to max genre tags
// (so with the 7-genre cap the line can hold #trend + 7 = 8 hashtags total).
export function buildGenreHashtags(genres, max = MAX_OUTPUT_GENRES) {
  const cap = Math.max(0, Number(max) || 0);
  const list = (Array.isArray(genres) ? genres : []).slice(0, cap);
  const tags = [];
  list.forEach((g) => String(g).split(/[\/,]|\s+and\s+/i).forEach((p) => {
    const c = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, '');
    if (c && c !== 'dance') tags.push('#' + c);
  }));
  if (list.some((g) => /phonk/.test(String(g).toLowerCase())) && !tags.some((h) => h.includes('phonk'))) tags.unshift('#phonk');
  if (list.some((g) => /funk/.test(String(g).toLowerCase())) && !tags.some((h) => h.includes('funk'))) tags.unshift('#funk');
  return [...new Set(['#trend', ...tags])].slice(0, 1 + cap).join(' ¦ ');
}

// ---------------------------------------------------------------------------
// Intern-AI (OpenAI-compatible) provider support
// ---------------------------------------------------------------------------
export const INTERN_AI_DEFAULT_BASE_URL = 'https://discovery-api.intern-ai.org.cn/v1';
export const INTERN_AI_DEFAULT_MODEL = 'deepseek-v4.1-flash-1214';
export const INTERN_AI_FALLBACK_MODEL = 'qwen3.8-27b';
export const INTERN_AI_ZRO_HOST = 'zro.moonmath.ai';
export const INTERN_AI_ZRO_DEFAULT_MODEL = 'deepseek-v4.1-flash';
export const INTERN_AI_ZRO_FALLBACK_MODELS = ['deepseek-v4-flash-0731', 'auto'];
// Cloudflare rejects requests to zro.moonmath.ai without a User-Agent (HTTP 403).
export const INTERN_AI_USER_AGENT = 'GroveMusicBot/1.0';
export const INTERN_AI_QUOTA_COOLDOWN_MS = 5 * 60 * 1000;
export const INTERN_AI_AUTH_COOLDOWN_MS = 10 * 60 * 1000;

// In-isolate cooldown timestamps keyed by base URL. When Intern-AI reports
// quota_exceeded / 429 or an auth failure (401/403), skip it until the window
// passes so requests go straight to Workers AI with zero wasted subrequests.
const internAiCooldownUntil = new Map();

export function resetInternAiCooldown() {
  internAiCooldownUntil.clear();
}

export function getInternAiCooldown(baseUrl, now = Date.now()) {
  if (!baseUrl) return 0;
  const until = internAiCooldownUntil.get(String(baseUrl).replace(/\/+$/, '')) || 0;
  return until > now ? until : 0;
}

function setInternAiCooldown(baseUrl, ms, now = Date.now()) {
  const key = String(baseUrl || '').replace(/\/+$/, '');
  if (!key) return;
  const until = now + ms;
  if (until > (internAiCooldownUntil.get(key) || 0)) internAiCooldownUntil.set(key, until);
}

export function getInternAiConfig(env) {
  if (!env) return null;
  const apiKey = String(env.INTERN_AI_API_KEY || '').trim();
  if (!apiKey) return null;
  let baseUrl = String(env.INTERN_AI_BASE_URL || '').trim() || INTERN_AI_DEFAULT_BASE_URL;
  baseUrl = baseUrl.replace(/\/+$/, '');
  const isZro = baseUrl.includes(INTERN_AI_ZRO_HOST);
  const primary = String(env.INTERN_AI_MODEL || '').trim() || (isZro ? INTERN_AI_ZRO_DEFAULT_MODEL : INTERN_AI_DEFAULT_MODEL);
  const models = [primary];
  if (isZro) {
    for (const m of INTERN_AI_ZRO_FALLBACK_MODELS) if (!models.includes(m)) models.push(m);
  } else if (primary !== INTERN_AI_FALLBACK_MODEL) {
    models.push(INTERN_AI_FALLBACK_MODEL);
  }
  return { apiKey, baseUrl, models };
}

// True when either Intern-AI or the Workers AI binding can enrich genres.
export function hasGenreAiProvider(env) {
  if (!env) return false;
  if (getInternAiConfig(env)) return true;
  return Boolean(env.AI && typeof env.AI.run === 'function');
}

function buildGenreAiRequest(context) {
  const artist = String((context && context.artist) || '').trim();
  const title = String((context && context.title) || '').trim();
  const album = String((context && context.album) || '').trim();
  const rawTags = [];
  for (const item of (context && context.rawTags) || []) {
    const name = item && typeof item === 'object' ? (item.tag || item.name) : item;
    if (name && !UNCLASSIFIED_GENRE_TOKENS.has(String(name).toLowerCase())) rawTags.push(String(name));
  }
  // Collect every canonical allowed genre already detected so AI never repeats one.
  const detectedGenres = [];
  for (const source of [
    context && context.verifiedGenres,
    context && context.detectedGenres,
    context && context.excludeGenres
  ]) {
    for (const g of source || []) {
      const canonical = ALLOWED_GENRE_LOOKUP.get(String(g || '').trim().toLowerCase());
      if (canonical && !detectedGenres.includes(canonical)) detectedGenres.push(canonical);
    }
  }
  const askRange = getAiGenreAskRange(detectedGenres.length, MAX_OUTPUT_GENRES);
  if (!askRange) return null;
  const parts = ['Artist: ' + (artist || 'Unknown'), 'Title: ' + (title || 'Unknown')];
  if (album) parts.push('Album: ' + album);
  if (context && context.cleanArtist) parts.push('Clean artist: ' + context.cleanArtist);
  if (context && context.cleanTitle) parts.push('Clean title: ' + context.cleanTitle);
  if (detectedGenres.length) parts.push('Already detected genres (do NOT repeat; suggest ' + askRange.min + '-' + askRange.max + ' additional distinct complementary genres): ' + detectedGenres.join(', '));
  if (rawTags.length) parts.push('Other tags/signals: ' + [...new Set(rawTags)].slice(0, 12).join(', '));
  const messages = [
    { role: 'system', content: 'You classify music genres. Reply ONLY with ' + askRange.min + '-' + askRange.max + ' distinct comma-separated genres ordered from most specific to broader, chosen from: ' + ALLOWED_GENRES.join(', ') + '. When genres are already detected, do not repeat them: suggest ' + askRange.min + '-' + askRange.max + ' additional distinct complementary genres instead, so the final list reaches at least ' + MIN_TARGET_GENRES + ' genres (never more than ' + MAX_OUTPUT_GENRES + ' total). No explanations.' },
    { role: 'user', content: parts.join('\n') }
  ];
  return { artist, title, album, rawTags, detectedGenres, askRange, messages };
}

function extractOpenAiChatText(data) {
  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  const msg = choice && (choice.message || choice.delta);
  if (msg) {
    if (typeof msg.content === 'string') return msg.content;
    if (Array.isArray(msg.content)) {
      return msg.content.map((pt) => (typeof pt === 'string' ? pt : (pt && (pt.text || pt.content)) || '')).join('');
    }
  }
  if (data && typeof data.output_text === 'string') return data.output_text;
  return '';
}

// Preferred provider tier: Intern-AI OpenAI-compatible /chat/completions.
// Falls back from env.INTERN_AI_MODEL (default deepseek-v4.1-flash-1214) to
// qwen3.8-27b on non-fatal errors, and engages an in-isolate cooldown on
// 429/quota_exceeded (5 min) and 401/403 (10 min) so exhausted keys never
// waste subrequests or latency before Workers AI takes over.
export async function askOpenAiCompatibleForGenres(context, opts = {}) {
  const env = opts.env || {};
  const budget = opts.budget || null;
  const cfg = getInternAiConfig(env);
  if (!cfg) return [];
  const req = buildGenreAiRequest(context);
  if (!req) return [];
  if (getInternAiCooldown(cfg.baseUrl)) return [];
  if (budget && !budget.can(1)) return [];
  const endpoint = cfg.baseUrl + '/chat/completions';
  let best = [];
  for (const model of cfg.models) {
    if (getInternAiCooldown(cfg.baseUrl)) break;
    if (budget && !budget.can(1)) break;
    if (budget) budget.spend(1);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + cfg.apiKey,
          'User-Agent': INTERN_AI_USER_AGENT
        },
        body: JSON.stringify({
          model,
          messages: req.messages,
          temperature: 0.1,
          // Reasoning models (e.g. deepseek-v4.1-flash) spend tokens on reasoning before content.
          max_tokens: 500
        }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
      });
      if (res && (res.status === 429 || res.status === 401 || res.status === 403)) {
        let errCode = '';
        try {
          const errBody = await res.json();
          errCode = String((errBody && errBody.error && (errBody.error.code || errBody.error.type || errBody.error.status)) || '').toLowerCase();
        } catch (e) {}
        const cooldownMs = (res.status === 401 || res.status === 403) ? INTERN_AI_AUTH_COOLDOWN_MS : INTERN_AI_QUOTA_COOLDOWN_MS;
        setInternAiCooldown(cfg.baseUrl, cooldownMs);
        console.warn('Intern-AI genre provider cooling down after HTTP ' + res.status + (errCode ? ' (' + errCode + ')' : ''));
        break;
      }
      if (!res || !res.ok) {
        console.warn('Intern-AI genre request failed on model ' + model + ': HTTP ' + (res && res.status));
        continue;
      }
      const data = await res.json();
      const rawText = extractOpenAiChatText(data);
      const parsed = parseAiGenreResponse(rawText);
      const kept = pickUnusedAllowedGenres(parsed, req.detectedGenres, MAX_OUTPUT_GENRES - req.detectedGenres.length);
      if (kept.length > best.length) best = kept;
      if (kept.length >= req.askRange.min) return kept;
      const rawSnippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 180);
      console.warn('Intern-AI genre response empty/short/unparseable: ' + JSON.stringify({
        model,
        artist: req.artist || 'Unknown',
        title: req.title || 'Unknown',
        rawSnippet,
        parsedCount: parsed.length,
        keptCount: kept.length,
        needed: req.askRange.min,
        alreadyDetected: req.detectedGenres.join(', ')
      }));
    } catch (e) {
      console.warn('Intern-AI genre request failed on model ' + model + ':', e && e.message ? e.message : e);
    }
  }
  return best;
}

export async function askWorkersAiForGenres(context, opts = {}) {
  const env = opts.env || {};
  const budget = opts.budget || null;
  if (!env || !env.AI || typeof env.AI.run !== 'function') return [];
  const req = buildGenreAiRequest(context);
  if (!req) return [];
  const { artist, title, detectedGenres, messages } = req;
  if (budget && !budget.can(1)) return [];
  if (budget) budget.spend(1);
  try {
    const ai = await env.AI.run('@cf/meta/llama-3.1-8b-instruct-fast', {
      messages,
      temperature: 0.1,
      max_tokens: 80
    });
    const rawText = extractAiGenreResponseText(ai);
    const parsed = parseAiGenreResponse(rawText);
    const kept = pickUnusedAllowedGenres(parsed, detectedGenres, MAX_OUTPUT_GENRES - detectedGenres.length);
    if (!rawText.trim() || rawText.trim().length < 2 || !parsed.length || !kept.length || kept.length < req.askRange.min) {
      const rawSnippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 180);
      console.warn('Workers AI genre response empty/short/unparseable: ' + JSON.stringify({
        artist: artist || 'Unknown',
        title: title || 'Unknown',
        rawSnippet,
        parsedCount: parsed.length,
        keptCount: kept.length,
        needed: req.askRange.min,
        alreadyDetected: detectedGenres.join(', ')
      }));
    }
    return kept;
  } catch (e) {
    console.warn('AI genre fallback failed:', e && e.message ? e.message : e);
    return [];
  }
}

// Ask AI for enough new complementary genres to reach MIN_TARGET_GENRES (max 2 attempts,
// one deterministic retry when the first reply is short or repeats/invalid tokens).
export async function enrichGenresWithAi(params = {}) {
  const env = params.env || {};
  const budget = params.budget || null;
  const maxGenres = params.maxGenres || MAX_OUTPUT_GENRES;
  const verifiedGenres = pickUnusedAllowedGenres(params.verifiedGenres, [], maxGenres);
  const aiGenres = [];
  let calls = 0;
  const internCfg = getInternAiConfig(env);
  const hasWorkersAi = Boolean(env && env.AI && typeof env.AI.run === 'function');
  if (!internCfg && !hasWorkersAi) return { aiGenres, usedAI: false, calls };
  for (let attempt = 0; attempt < 2; attempt++) {
    const have = verifiedGenres.length + aiGenres.length;
    if (have >= MIN_TARGET_GENRES || have >= maxGenres) break;
    if (budget && !budget.can(1)) break;
    const detectedGenres = [...verifiedGenres, ...aiGenres].slice(0, maxGenres);
    const context = {
      artist: params.artist,
      title: params.title,
      album: params.album || '',
      cleanArtist: params.cleanArtist || '',
      cleanTitle: params.cleanTitle || '',
      verifiedGenres,
      detectedGenres,
      rawTags: params.rawTags || []
    };
    // Preferred tier: Intern-AI when configured and not cooling down.
    if (internCfg && !getInternAiCooldown(internCfg.baseUrl)) {
      const got = await askOpenAiCompatibleForGenres(context, { env, budget });
      calls++;
      const fresh = pickUnusedAllowedGenres(got, detectedGenres, maxGenres - have);
      for (const g of fresh) if (!aiGenres.includes(g)) aiGenres.push(g);
    }
    // Seamless fallback: Workers AI fills whatever Intern-AI could not provide.
    const haveNow = verifiedGenres.length + aiGenres.length;
    if (haveNow < MIN_TARGET_GENRES && haveNow < maxGenres && hasWorkersAi) {
      if (budget && !budget.can(1)) break;
      const retryDetected = [...verifiedGenres, ...aiGenres].slice(0, maxGenres);
      const got = await askWorkersAiForGenres({ ...context, detectedGenres: retryDetected }, { env, budget });
      calls++;
      const fresh = pickUnusedAllowedGenres(got, retryDetected, maxGenres - haveNow);
      for (const g of fresh) if (!aiGenres.includes(g)) aiGenres.push(g);
    }
  }
  return { aiGenres, usedAI: aiGenres.length > 0, calls };
}

// Backwards-compatible alias for callers/tests that use the descriptive name.
export const runAiGenreFallback = askWorkersAiForGenres;

export async function collectGenreSignals(artist, title, opts = {}) {
  const env = opts.env || {};
  const C = opts.C || cfg(env);
  const budget = createRequestBudget(opts);
  const subOpts = { canFetch: (c = 1) => budget.can(c), onFetch: (c = 1) => budget.spend(c) };
  const meta = buildGenreSearchMeta(artist, title);
  const signals = [];
  if (Array.isArray(opts.extraTags)) for (const t of opts.extraTags) if (t) signals.push(t);
  const isRealArtist = !!meta.artist;
  if (meta.query && budget.can(1)) {
    const r = await fetchItunesGenreSignals(meta.artist, meta.title, subOpts);
    signals.push(...r.tags);
  }
  if (meta.query && budget.can(1)) {
    const r = await fetchDeezerGenreSignals(meta.artist, meta.title, subOpts);
    signals.push(...r.tags);
  }
  const validated = () => inferMultiGenres(artist, title, signals).filter((g) => g !== 'Other' && !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));
  const canonicalCount = () => validated().filter((g) => ALLOWED_GENRES.includes(g)).length;
  // Keep checking each available source until we reach the 7-genre cap or run out of sources.
  if (canonicalCount() < MAX_OUTPUT_GENRES && isRealArtist && meta.artist !== meta.query && budget.can(1)) {
    const r = await fetchItunesArtistGenreSignals(meta.artist, subOpts);
    signals.push(...r.tags);
  }
  if (C.LASTFM && canonicalCount() < MAX_OUTPUT_GENRES && budget.can(1)) {
    const r = await fetchLastfmGenreSignals(meta.artist, meta.title, C, subOpts);
    signals.push(...r.tags);
  }
  if (C.SP_ID && C.SP_SEC && !String(C.SP_ID).startsWith('MY_') && !String(C.SP_SEC).startsWith('MY_') && canonicalCount() < MAX_OUTPUT_GENRES && budget.can(1)) {
    const r = await fetchSpotifyGenreSignals(meta.artist, meta.title, C, subOpts);
    signals.push(...r.tags);
  }
  let genres = validated();
  let usedAI = false;
  let aiGenres = [];
  // Enrich when verified sources gave 0-3 canonical genres: AI must add enough distinct
  // complementary genres to reach at least MIN_TARGET_GENRES (4), capped at 7 total.
  const verifiedBeforeAi = genres.filter((g) => ALLOWED_GENRES.includes(g)).slice(0, MAX_OUTPUT_GENRES);
  if (verifiedBeforeAi.length < MIN_TARGET_GENRES && hasGenreAiProvider(env) && opts.allowAI !== false) {
    const enrichment = await enrichGenresWithAi({
      artist,
      title,
      album: opts.album || '',
      cleanArtist: meta.artist,
      cleanTitle: meta.title,
      verifiedGenres: verifiedBeforeAi,
      rawTags: signals.slice(),
      env,
      budget
    });
    aiGenres = enrichment.aiGenres;
    if (aiGenres.length) {
      usedAI = true;
      aiGenres.forEach((g) => signals.push({ tag: g, weight: 1.2, source: 'ai' }));
      const inferredAfterAi = validated();
      genres = mergeVerifiedAndAiGenres(verifiedBeforeAi, inferredAfterAi);
      if (!genres.length) genres = inferredAfterAi;
    }
  }
  return { genres, rawGenres: signals, meta, usedAI, aiGenres, requests: budget.count };
}

const MYSONGS_DAILY_LIMIT = 10;

function getTehranDayKey(nowMs = Date.now()) {
  // Tehran uses UTC+03:30. Calculate the calendar date explicitly rather than
  // relying on locale-specific Intl formatting, which can vary by runtime.
  const tehranMs = Number(nowMs) + 210 * 60 * 1000;
  const d = new Date(tehranMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

async function getUserDailyQuota(chatId, env) {
  const dayKey = getTehranDayKey();
  const isAdm = isAdminUser(chatId);
  let used = 0;
  try {
    const row = await env.MY_DB.prepare(
      'SELECT day_key, used_count FROM user_upload_quota_v2 WHERE chat_id=?'
    ).bind(Number(chatId)).first();
    // A row from yesterday (or any earlier day) is never counted against today.
    if (row && String(row.day_key || '') === dayKey) {
      used = Math.max(0, Number(row.used_count) || 0);
    }
  } catch (e) {
    console.error('Daily My Songs quota read failed:', e && e.message ? e.message : e);
  }
  return {
    dayKey,
    used,
    limit: MYSONGS_DAILY_LIMIT,
    remaining: isAdm ? 999999 : Math.max(0, MYSONGS_DAILY_LIMIT - used),
    isAdmin: isAdm
  };
}

async function incrementUserDailyQuota(chatId, env, delta = 1) {
  const dayKey = getTehranDayKey();
  const d = Math.max(1, Number(delta) || 1);
  const nowSec = Math.floor(Date.now() / 1000);
  await env.MY_DB.prepare(
    'INSERT INTO user_upload_quota_v2(chat_id, day_key, used_count, updated_at) VALUES(?,?,?,?) ' +
    'ON CONFLICT(chat_id) DO UPDATE SET ' +
    'used_count = CASE WHEN user_upload_quota_v2.day_key = excluded.day_key ' +
    'THEN user_upload_quota_v2.used_count + excluded.used_count ELSE excluded.used_count END, ' +
    'day_key = excluded.day_key, updated_at = excluded.updated_at'
  ).bind(Number(chatId), dayKey, d, nowSec).run();
}

export const AUTOGENRE_DAILY_LIMIT = 200;
export const AUTOGENRE_SAFE_QUOTA_PCT = 0.60;
export const AUTOGENRE_MAX_DAILY_CALLS = Math.floor(AUTOGENRE_DAILY_LIMIT * AUTOGENRE_SAFE_QUOTA_PCT); // 120 calls (60% cap)
export const MAX_WAVE_SUBREQUESTS = 30; // 60% of Cloudflare Workers' 50-subrequest per-invocation limit
const RESERVED_REPORT_SUBREQUESTS = 3;
const AUTOGENRE_JOB_KEY = 'autogenre_active_job';
const UNCLASSIFIED_GENRE_SQL = "(genre IS NULL OR trim(genre) = '' OR lower(trim(genre)) IN ('other', 'trend', 'remix', 'bass', 'all', 'music', 'audio', 'unknown'))";

function createEmptyTabCounts() {
  return {
    funkphonk: 0,
    hippoppop: 0,
    rap: 0,
    electronic: 0,
    rock: 0,
    other: 0
  };
}

async function getAutoGenreDailyUsage(env) {
  const dayKey = getTehranDayKey();
  const settingKey = 'autogenre_usage_' + dayKey;
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(settingKey).first();
    const parsed = Number(row && row.value) || 0;
    return {
      dayKey,
      used: Math.max(0, parsed),
      max: AUTOGENRE_MAX_DAILY_CALLS,
      dailyLimit: AUTOGENRE_DAILY_LIMIT,
      pctLimit: Math.round(AUTOGENRE_SAFE_QUOTA_PCT * 100)
    };
  } catch (e) {
    return {
      dayKey,
      used: 0,
      max: AUTOGENRE_MAX_DAILY_CALLS,
      dailyLimit: AUTOGENRE_DAILY_LIMIT,
      pctLimit: Math.round(AUTOGENRE_SAFE_QUOTA_PCT * 100)
    };
  }
}

async function incrementAutoGenreDailyUsage(env, count = 1) {
  const dayKey = getTehranDayKey();
  const settingKey = 'autogenre_usage_' + dayKey;
  try {
    const existing = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(settingKey).first();
    const current = Number(existing && existing.value) || 0;
    const next = current + Math.max(1, count);
    await env.MY_DB.prepare(
      'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
    ).bind(settingKey, String(next)).run();
    return next;
  } catch (e) {
    return 0;
  }
}

export async function getActiveAutoGenreJob(env) {
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(AUTOGENRE_JOB_KEY).first();
    if (!row || !row.value) return null;
    return JSON.parse(row.value);
  } catch (e) {
    return null;
  }
}

export async function saveActiveAutoGenreJob(env, job) {
  try {
    await env.MY_DB.prepare(
      'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
    ).bind(AUTOGENRE_JOB_KEY, JSON.stringify(job)).run();
  } catch (e) {}
}

async function countRemainingAutoGenreTracks(env) {
  const row = await env.MY_DB.prepare(
    `SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL AND ${UNCLASSIFIED_GENRE_SQL} AND rowid NOT IN (SELECT song_rowid FROM autogenre_jobs WHERE status = 'done')`
  ).first();
  return Number(row && row.c) || 0;
}

function buildProgressBar(ratio, width = 10) {
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  const filled = Math.round(clamped * width);
  return '█'.repeat(filled) + '░'.repeat(Math.max(0, width - filled));
}

function formatDurationCompact(ms, isPersian) {
  const totalSec = Math.max(1, Math.round((Number(ms) || 0) / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min <= 0) return isPersian ? `${sec} ثانیه` : `${sec}s`;
  return isPersian ? `${min} دقیقه و ${sec} ثانیه` : `${min}m ${sec}s`;
}

export function buildAutoGenreStatusHtml(job, quotaInfo, isPersian = true) {
  const qMax = Math.max(1, Number(quotaInfo && quotaInfo.max) || AUTOGENRE_MAX_DAILY_CALLS);
  const qUsed = Math.min(qMax, Math.max(0, Number(quotaInfo && quotaInfo.used) || 0));
  const capacityRatio = qUsed / qMax;
  const capacityPctOfCap = Math.min(100, Math.round(capacityRatio * 100));
  const capacityPctOfTotal = Math.min(60, Math.round((qUsed / AUTOGENRE_DAILY_LIMIT) * 100));

  const processed = Number(job.processedTotal) || 0;
  const categorized = Number(job.categorizedTotal) || 0;
  const localMatched = Number(job.localMatchedTotal) || 0;
  const otherCount = Number(job.otherTotal) || 0;
  const remaining = Math.max(0, Number(job.remainingAfter) || 0);
  const initialTotal = Math.max(processed + remaining, Number(job.initialQueued) || 0, 1);
  const queueRatio = remaining === 0 ? 1 : Math.min(1, processed / initialTotal);
  const queuePct = Math.round(queueRatio * 100);
  const tabCounts = Object.assign(createEmptyTabCounts(), job.genreTabCounts || {});
  const elapsed = formatDurationCompact((job.updatedAt || Date.now()) - (job.startedAt || Date.now()), isPersian);

  const isRunning = job.status === 'running';
  const isContinuing = job.status === 'continuing';
  const isFinal = !isRunning && !isContinuing;

  let header = '';
  if (isRunning) {
    header = isPersian
      ? '⚡ <b>پردازش زنده دسته‌بندی خودکار ژانرها (/setgener)</b>'
      : '⚡ <b>Live Auto Genre Classification (/setgener)</b>';
  } else if (isContinuing) {
    header = isPersian
      ? '🔄 <b>ادامه خودکار موج بعدی دسته‌بندی ژانرها (/setgener)</b>'
      : '🔄 <b>Auto-Continuing Next Wave (/setgener)</b>';
  } else if (job.status === 'stopped_capacity') {
    header = isPersian
      ? '🛑 <b>گزارش نهایی — توقف در سقف ۶۰٪ ظرفیت پردازش (/setgener)</b>'
      : '🛑 <b>Final Report — Stopped at 60% Processing Capacity (/setgener)</b>';
  } else if (job.status === 'stopped_user') {
    header = isPersian
      ? '⏹ <b>گزارش نهایی — توقف به درخواست ادمین (/setgener)</b>'
      : '⏹ <b>Final Report — Stopped by Admin (/setgener)</b>';
  } else if (job.status === 'error') {
    header = isPersian
      ? '⚠️ <b>گزارش وضعیت — توقف با خطای غیرمنتظره (/setgener)</b>'
      : '⚠️ <b>Status Report — Stopped on Unexpected Error (/setgener)</b>';
  } else {
    header = isPersian
      ? '✅ <b>گزارش کامل پایان دسته‌بندی خودکار ژانرها (/setgener)</b>'
      : '✅ <b>Complete Auto Genre Classification Report (/setgener)</b>';
  }

  const lines = [header, '━━━━━━━━━━━━━━━━━━━━'];

  if (!isFinal) {
    lines.push(
      isPersian
        ? `📈 پیشرفت صف: <code>[${buildProgressBar(queueRatio)}]</code> <b>${queuePct}%</b> (${processed} از ${initialTotal})`
        : `📈 Queue progress: <code>[${buildProgressBar(queueRatio)}]</code> <b>${queuePct}%</b> (${processed}/${initialTotal})`
    );
    if (job.lastTrack) {
      lines.push(
        isPersian
          ? `🎵 آخرین آهنگ: <b>${escapeHtml(job.lastTrack)}</b>${job.lastGenres ? ` ← <code>${escapeHtml(job.lastGenres)}</code>` : ''}`
          : `🎵 Current track: <b>${escapeHtml(job.lastTrack)}</b>${job.lastGenres ? ` → <code>${escapeHtml(job.lastGenres)}</code>` : ''}`
      );
    }
  }

  lines.push(
    isPersian
      ? `✅ پردازش‌شده: <b>${processed}</b> آهنگ (تطبیق سریع/محلی: <b>${localMatched}</b>)`
      : `✅ Processed: <b>${processed}</b> tracks (Fast/DB reuse: <b>${localMatched}</b>)`
  );
  lines.push(
    isPersian
      ? `🎯 قرارگرفته در ژانرهای مینی‌اپ: <b>${categorized}</b> | 📁 نامشخص (Other): <b>${otherCount}</b>`
      : `🎯 Placed in Mini App tabs: <b>${categorized}</b> | 📁 Unclassified (Other): <b>${otherCount}</b>`
  );
  lines.push(
    isPersian
      ? `📦 باقی‌مانده در صف: <b>${remaining}</b> آهنگ`
      : `📦 Remaining in queue: <b>${remaining}</b> tracks`
  );
  lines.push('');
  lines.push(
    isPersian
      ? '🎼 <b>توزیع آهنگ‌ها در بخش‌های مینی‌اپ:</b>'
      : '🎼 <b>Mini App Tab Placement:</b>'
  );
  lines.push(
    `• Funk & Phonk: <b>${tabCounts.funkphonk}</b> | Hip-Hop & Pop: <b>${tabCounts.hippoppop}</b>`
  );
  lines.push(
    `• Rap: <b>${tabCounts.rap}</b> | Electronic: <b>${tabCounts.electronic}</b> | Rock: <b>${tabCounts.rock}</b>`
  );
  lines.push('');
  lines.push(
    isPersian
      ? `⚙️ مصرف ظرفیت مجاز (۶۰٪): <code>[${buildProgressBar(capacityRatio)}]</code> <b>${qUsed}/${qMax}</b> (${capacityPctOfCap}٪ از سقف ۶۰٪ | ${capacityPctOfTotal}٪ کل)`
      : `⚙️ 60% Capacity used: <code>[${buildProgressBar(capacityRatio)}]</code> <b>${qUsed}/${qMax}</b> (${capacityPctOfCap}% of cap | ${capacityPctOfTotal}% total)`
  );
  lines.push(isPersian ? `⏱ زمان سپری‌شده: <b>${elapsed}</b>` : `⏱ Elapsed: <b>${elapsed}</b>`);
  lines.push('━━━━━━━━━━━━━━━━━━━━');

  if (isRunning) {
    lines.push(
      isPersian
        ? '⏳ در حال پردازش لحظه‌ای و جایگذاری خودکار در بخش‌های مینی‌اپ...'
        : '⏳ Classifying in real time and placing tracks into Mini App sections...'
    );
  } else if (isContinuing) {
    lines.push(
      isPersian
        ? '⏳ این موج به سقف امن زیرساخت رسید؛ موج بعدی تا ۱ دقیقه دیگر خودکار ادامه می‌یابد (یا روی «ادامه فوری» بزنید).'
        : '⏳ Safe wave limit reached; next wave will auto-resume within 1 minute (or tap Continue Now).'
    );
  } else if (job.status === 'stopped_capacity') {
    lines.push(
      isPersian
        ? `🛑 پردازش دقیقاً در سقف <b>۶۰٪ ظرفیت مجاز (${qUsed}/${qMax})</b> متوقف شد. تمامی <b>${categorized}</b> آهنگِ شناسایی‌شده همین الان در تب‌های مربوطه مینی‌اپ قرار گرفتند. برای ادامه ${remaining} آهنگ باقی‌مانده، فردا دوباره <code>/setgener</code> بزنید.`
        : `🛑 Stopped cleanly at the <b>60% capacity limit (${qUsed}/${qMax})</b>. All <b>${categorized}</b> classified songs are live in their Mini App tabs. Run <code>/setgener</code> tomorrow for the remaining ${remaining} tracks.`
    );
  } else if (job.status === 'stopped_user') {
    lines.push(
      isPersian
        ? `⏹ پردازش توسط ادمین متوقف شد. تمام <b>${categorized}</b> آهنگ پردازش‌شده در مینی‌اپ ثبت شده‌اند.`
        : `⏹ Stopped by admin. All <b>${categorized}</b> classified tracks are saved in the Mini App.`
    );
  } else if (job.status === 'error') {
    lines.push(
      isPersian
        ? `⚠️ خطا: <code>${escapeHtml(job.errorMessage || 'Unknown error')}</code>\nپیشرفت تا این لحظه در دیتابیس ذخیره شد.`
        : `⚠️ Error: <code>${escapeHtml(job.errorMessage || 'Unknown error')}</code>\nProgress up to this point has been saved.`
    );
  } else {
    lines.push(
      isPersian
        ? '✨ تمام آهنگ‌های صف با موفقیت دسته‌بندی و در بخش‌های مربوطه مینی‌اپ قرار گرفتند!'
        : '✨ All queued tracks have been classified and placed in their Mini App sections!'
    );
  }

  return lines.join('\n');
}

function buildAutoGenreKeyboard(job, isPersian = true) {
  if (job.status === 'running') {
    return sanitizeKeyboard({
      inline_keyboard: [[
        btn(isPersian ? '⏹ توقف و گزارش کامل' : '⏹ Stop & Final Report', { callback_data: 'autogenre_stop' }, 'danger')
      ]]
    }, false);
  }
  if (job.status === 'continuing') {
    return sanitizeKeyboard({
      inline_keyboard: [[
        btn(isPersian ? '🔄 ادامه فوری موج بعدی' : '🔄 Continue Now', { callback_data: 'autogenre_batch' }, 'primary'),
        btn(isPersian ? '⏹ توقف و گزارش' : '⏹ Stop & Report', { callback_data: 'autogenre_stop' }, 'danger')
      ]]
    }, false);
  }
  return undefined;
}

async function editAutoGenreStatusMessage(chatId, messageId, html, replyMarkup, env) {
  if (!chatId || !messageId) return false;
  const payload = {
    chat_id: chatId,
    message_id: messageId,
    text: html,
    parse_mode: 'HTML'
  };
  if (replyMarkup && replyMarkup.inline_keyboard && replyMarkup.inline_keyboard.length) {
    payload.reply_markup = replyMarkup;
  }
  try {
    await tgApi('editMessageText', payload, env);
    return true;
  } catch (e) {
    const msg = String(e && e.message || e);
    if (/message is not modified/i.test(msg)) return true;
    throw e;
  }
}

export async function processAutoGenreWave(env, opts = {}) {
  const isPersian = ((opts && opts.lang) || 'fa') === 'fa';
  let job = opts.job || await getActiveAutoGenreJob(env);
  if (!job || !job.chatId || !job.messageId) return null;

  const nowTs = Date.now();
  if (job.status === 'running' && job.lockTs && (nowTs - Number(job.lockTs) < 45000) && !opts.forceTakeover) {
    return job;
  }

  const chatId = job.chatId;
  const messageId = job.messageId;
  const effectivePersian = (job.lang || opts.lang || 'fa') === 'fa';
  const quotaInfo = await getAutoGenreDailyUsage(env);
  const artistGenreCache = new Map();
  const C = cfg(env);

  let waveSubrequests = 0;
  let anyGenresUpdated = false;
  let lastProgressEditAt = Date.now();
  let lastProgressCount = Number(job.processedTotal) || 0;
  const waveId = 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

  job.status = 'running';
  job.lockTs = Date.now();
  job.waveId = waveId;
  job.updatedAt = Date.now();
  await saveActiveAutoGenreJob(env, job);

  const pushLiveEdit = async (force = false) => {
    const now = Date.now();
    const delta = (Number(job.processedTotal) || 0) - lastProgressCount;
    if (!force && delta < 5 && (now - lastProgressEditAt) < 2000) return;
    if (!force && waveSubrequests >= MAX_WAVE_SUBREQUESTS - RESERVED_REPORT_SUBREQUESTS) return;
    waveSubrequests += 1;
    lastProgressEditAt = now;
    lastProgressCount = Number(job.processedTotal) || 0;
    job.updatedAt = now;
    try {
      const rem = await countRemainingAutoGenreTracks(env);
      job.remainingAfter = rem;
      await saveActiveAutoGenreJob(env, job);
      await editAutoGenreStatusMessage(
        chatId,
        messageId,
        buildAutoGenreStatusHtml(job, quotaInfo, effectivePersian),
        buildAutoGenreKeyboard(job, effectivePersian),
        env
      );
    } catch (e) {}
  };

  try {
    if (quotaInfo.used >= quotaInfo.max) {
      job.status = 'stopped_capacity';
      job.stopReason = 'capacity_60_limit';
    } else {
      const waveFetchLimit = Math.min(60, Math.max(10, Number(opts.maxWaveTracks) || 60));
      const { results: candidates } = await env.MY_DB.prepare(
        `SELECT rowid AS id, file_id, title, artist, album, genre, source FROM songs WHERE file_id IS NOT NULL AND ${UNCLASSIFIED_GENRE_SQL} AND rowid NOT IN (SELECT song_rowid FROM autogenre_jobs WHERE status = 'done') ORDER BY rowid ASC LIMIT ?`
      ).bind(waveFetchLimit).all();

      const list = candidates || [];
      if (list.length === 0) {
        job.status = 'completed';
        job.stopReason = 'queue_empty';
      } else {
        for (const song of list) {
          // Respect admin cancellation pressed mid-wave
          const latestJob = await getActiveAutoGenreJob(env);
          if (latestJob && latestJob.stopRequested) {
            job.status = 'stopped_user';
            job.stopReason = 'admin_stopped';
            break;
          }

          job.lockTs = Date.now();
          const songRowId = Number(song.id);
          const artist = String(song.artist || '').trim();
          const title = String(song.title || '').trim();
          const normArtistKey = artist.toLowerCase();
          const isRealArtist = normArtistKey && !['unknown artist', 'unknown', 'various artists', 'various'].includes(normArtistKey);

          let resolvedViaLocal = false;
          let detected = inferLocalStrongGenres(artist, title).filter(g => !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));

          // Zero-cost DB artist genre reuse before calling external APIs
          if (!detected.length && isRealArtist) {
            if (artistGenreCache.has(normArtistKey)) {
              detected = artistGenreCache.get(normArtistKey).slice();
              resolvedViaLocal = detected.length > 0;
            } else {
              try {
                const sameArtist = await env.MY_DB.prepare(
                  `SELECT genre FROM songs WHERE lower(trim(artist)) = ? AND NOT ${UNCLASSIFIED_GENRE_SQL} LIMIT 1`
                ).bind(normArtistKey).first();
                if (sameArtist && sameArtist.genre) {
                  const reused = inferMultiGenres(artist, title, [sameArtist.genre]).filter(g => !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));
                  if (reused.length) {
                    detected = reused;
                    resolvedViaLocal = true;
                    artistGenreCache.set(normArtistKey, reused);
                  }
                }
              } catch (e) {}
            }
          } else if (detected.length) {
            resolvedViaLocal = true;
          }

          // Keep gathering from available sources within the wave subrequest budget until
          // at least MIN_TARGET_GENRES (4) canonical genres are covered, including AI enrichment.
          const canonicalDetectedCount = () => detected.filter((g) => ALLOWED_GENRES.includes(g)).length;
          if (canonicalDetectedCount() < MIN_TARGET_GENRES) {
            if (quotaInfo.used >= quotaInfo.max) {
              if (!detected.length) {
                job.status = 'stopped_capacity';
                job.stopReason = 'capacity_60_limit';
                break;
              }
            } else {
              const waveRequestLimit = MAX_WAVE_SUBREQUESTS - RESERVED_REPORT_SUBREQUESTS;
              if (waveSubrequests + 2 > waveRequestLimit) {
                if (!detected.length) {
                  job.status = 'continuing';
                  job.stopReason = 'wave_subrequest_cap';
                  break;
                }
              } else {
                quotaInfo.used = await incrementAutoGenreDailyUsage(env, 1);
                job.apiCallsUsed = (Number(job.apiCallsUsed) || 0) + 1;

                const genreResult = await collectGenreSignals(artist, title, {
                  env,
                  C,
                  album: song.album || '',
                  extraTags: detected.length ? detected.slice() : undefined,
                  canFetch: (cost = 1) => (waveSubrequests + cost) <= waveRequestLimit,
                  onFetch: (cost = 1) => { waveSubrequests += Math.max(0, Number(cost) || 0); }
                });
                const enriched = (genreResult.genres || []).filter(g => !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase())).slice(0, MAX_OUTPUT_GENRES);
                if (enriched.length) detected = enriched;
                if (detected.length && isRealArtist) {
                  artistGenreCache.set(normArtistKey, detected.slice());
                }
              }
            }
          }

          let genreString = 'Other';
          let mappedTabs = [];
          if (detected.length > 0) {
            genreString = detected.slice(0, MAX_OUTPUT_GENRES).join(', ');
            await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genreString, songRowId).run();
            anyGenresUpdated = true;
            job.categorizedTotal = (Number(job.categorizedTotal) || 0) + 1;
            if (resolvedViaLocal) {
              job.localMatchedTotal = (Number(job.localMatchedTotal) || 0) + 1;
            }
            mappedTabs = mapGenresToMiniAppTabs(genreString, title, artist);
          } else {
            await env.MY_DB.prepare("UPDATE songs SET genre='Other' WHERE rowid=? AND (genre IS NULL OR trim(genre)='')").bind(songRowId).run();
            job.otherTotal = (Number(job.otherTotal) || 0) + 1;
          }

          if (!job.genreTabCounts) job.genreTabCounts = createEmptyTabCounts();
          if (mappedTabs.length > 0) {
            for (const tabKey of mappedTabs) {
              job.genreTabCounts[tabKey] = (Number(job.genreTabCounts[tabKey]) || 0) + 1;
            }
          } else if (detected.length === 0) {
            job.genreTabCounts.other = (Number(job.genreTabCounts.other) || 0) + 1;
          }

          await env.MY_DB.prepare(
            "INSERT INTO autogenre_jobs(song_rowid, status, attempts, updated_at) VALUES(?, 'done', 1, datetime('now')) ON CONFLICT(song_rowid) DO UPDATE SET status='done', attempts=attempts+1, updated_at=datetime('now')"
          ).bind(songRowId).run();

          job.processedTotal = (Number(job.processedTotal) || 0) + 1;
          job.lastTrack = [artist === 'Unknown Artist' ? '' : artist, title === 'Unknown Title' ? '' : title].filter(Boolean).join(' - ') || ('Track #' + songRowId);
          job.lastGenres = genreString;

          if (quotaInfo.used >= quotaInfo.max) {
            job.status = 'stopped_capacity';
            job.stopReason = 'capacity_60_limit';
            break;
          }

          await pushLiveEdit(false);
        }
      }
    }

    const remAfter = await countRemainingAutoGenreTracks(env);
    job.remainingAfter = remAfter;

    if (job.status === 'running') {
      if (remAfter === 0) {
        job.status = 'completed';
        job.stopReason = 'queue_empty';
      } else if (quotaInfo.used >= quotaInfo.max) {
        job.status = 'stopped_capacity';
        job.stopReason = 'capacity_60_limit';
      } else {
        job.status = 'continuing';
        job.stopReason = 'wave_batch_complete';
      }
    }
  } catch (err) {
    job.status = 'error';
    job.stopReason = 'exception';
    job.errorMessage = String((err && err.message) || err || 'Unknown error').slice(0, 240);
  } finally {
    job.lockTs = 0;
    job.updatedAt = Date.now();
    if (anyGenresUpdated) {
      try {
        await env.MY_DB.prepare(
          "INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
        ).bind(String(Date.now())).run();
      } catch (e) {}
    }
    try {
      job.remainingAfter = await countRemainingAutoGenreTracks(env);
    } catch (e) {}
    await saveActiveAutoGenreJob(env, job);

    const latestQuota = await getAutoGenreDailyUsage(env);
    const reportHtml = buildAutoGenreStatusHtml(job, latestQuota, effectivePersian);
    const kb = buildAutoGenreKeyboard(job, effectivePersian);
    try {
      await editAutoGenreStatusMessage(chatId, messageId, reportHtml, kb, env);
    } catch (e) {
      try {
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: reportHtml,
          parse_mode: 'HTML',
          reply_markup: kb
        }, env);
      } catch (e2) {}
    }
  }

  return job;
}

export async function runAutoGenreClassification(chatId, env, lang, opts = {}) {
  if (opts && opts.actorId != null && !isAdminUser(opts.actorId)) {
    const denyText = (lang || 'fa') === 'fa'
      ? '⛔️ این قابلیت فقط مخصوص ادمین‌های ربات است.'
      : '⛔️ This feature is restricted to bot admins only.';
    return tgApi('sendMessage', { chat_id: chatId, text: denyText, parse_mode: 'HTML' }, env);
  }

  const isPersian = (lang || 'fa') === 'fa';
  const initialRemaining = await countRemainingAutoGenreTracks(env);

  if (initialRemaining === 0) {
    const emptyText = isPersian
      ? '✅ تمام آهنگ‌های مینی‌اپ قبلاً بررسی شده‌اند یا دارای دسته‌بندی مشخص هستند و موردی برای پردازش وجود ندارد.'
      : '✅ All library songs have already been checked or categorized.';
    return tgApi('sendMessage', { chat_id: chatId, text: emptyText, parse_mode: 'HTML' }, env);
  }

  const quotaInfo = await getAutoGenreDailyUsage(env);
  if (quotaInfo.used >= quotaInfo.max) {
    const quotaMsg = isPersian
      ? `🛑 <b>توقف در سقف ۶۰٪ ظرفیت پردازش:</b>\nسقف ۶۰٪ سهمیه روزانه (${quotaInfo.used}/${quotaInfo.max} درخواست از ${AUTOGENRE_DAILY_LIMIT}) پر شده است.\nبرای ادامه بقیه صف، لطفاً فردا مجدداً دستور <code>/setgener</code> را ارسال کنید.`
      : `🛑 <b>60% Capacity Limit Reached:</b>\nDaily 60% quota (${quotaInfo.used}/${quotaInfo.max} of ${AUTOGENRE_DAILY_LIMIT}) has been used. Run /setgener again tomorrow.`;
    return tgApi('sendMessage', { chat_id: chatId, text: quotaMsg, parse_mode: 'HTML' }, env);
  }

  let job = await getActiveAutoGenreJob(env);
  const reuseMessageId = opts.messageId || (job && job.status === 'continuing' ? job.messageId : null);

  if (!opts.resumeOnly || !job || job.chatId !== chatId || ['completed', 'stopped_capacity', 'stopped_user', 'error'].includes(job.status)) {
    job = {
      status: 'running',
      chatId,
      messageId: reuseMessageId || null,
      lang: lang || 'fa',
      startedAt: Date.now(),
      updatedAt: Date.now(),
      lockTs: 0,
      stopRequested: false,
      initialQueued: initialRemaining,
      remainingAfter: initialRemaining,
      processedTotal: 0,
      categorizedTotal: 0,
      localMatchedTotal: 0,
      otherTotal: 0,
      apiCallsUsed: 0,
      genreTabCounts: createEmptyTabCounts(),
      lastTrack: '',
      lastGenres: '',
      stopReason: '',
      errorMessage: ''
    };
  } else {
    job.stopRequested = false;
    job.status = 'running';
    if (reuseMessageId) job.messageId = reuseMessageId;
  }

  if (!job.messageId) {
    const initialHtml = buildAutoGenreStatusHtml(job, quotaInfo, isPersian);
    const initialKb = buildAutoGenreKeyboard(job, isPersian);
    const sentNotice = await tgApi('sendMessage', {
      chat_id: chatId,
      text: initialHtml,
      parse_mode: 'HTML',
      reply_markup: initialKb
    }, env);
    job.messageId = sentNotice && sentNotice.result && sentNotice.result.message_id;
  } else {
    await editAutoGenreStatusMessage(
      chatId,
      job.messageId,
      buildAutoGenreStatusHtml(job, quotaInfo, isPersian),
      buildAutoGenreKeyboard(job, isPersian),
      env
    );
  }

  await saveActiveAutoGenreJob(env, job);

  const wavePromise = processAutoGenreWave(env, {
    job,
    lang: lang || 'fa',
    maxWaveTracks: opts.maxWaveTracks,
    forceTakeover: Boolean(opts.forceTakeover)
  });

  if (opts.ctx && typeof opts.ctx.waitUntil === 'function' && !opts.sync) {
    opts.ctx.waitUntil(wavePromise);
    return { ok: true, async: true, messageId: job.messageId, job };
  }

  return wavePromise;
}

function isAcceptedMySongsAudio(media) {
  if (!media || !media.file_id) return false;
  const name = String(media.file_name || '').trim();
  const mime = String(media.mime_type || '').toLowerCase().trim();
  if (/\.(mp3|m4a)$/i.test(name)) return true;
  return ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac'].includes(mime);
}

async function detectSongMetadataFast(artist, title, env, batchCache = new Map()) {
  const cacheKey = (artist + '|' + title).toLowerCase().trim();
  if (batchCache.has(cacheKey)) return batchCache.get(cacheKey);
  let album = '';
  let artworkUrl = null;
  const rawGenres = [];
  const meta = buildGenreSearchMeta(artist, title);
  const query = meta.query;
  if (query) {
    try {
      const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=song&limit=5', { signal: AbortSignal.timeout(4000) });
      if (it.ok) {
        const id = await it.json();
        const tr = pickBestItunesResult(id && id.results, meta.artist || artist, meta.title || title);
        if (tr) {
          if (tr.artworkUrl100) artworkUrl = tr.artworkUrl100.replace('100x100bb', '600x600bb');
          if (tr.collectionName) album = tr.collectionName;
          if (tr.primaryGenreName) rawGenres.push({ tag: tr.primaryGenreName, weight: 1.4, source: 'itunes' });
        }
      }
    } catch (e) {}
    if (!artworkUrl) {
      try {
        const ds = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(query) + '&limit=5', { signal: AbortSignal.timeout(4000) });
        if (ds.ok) {
          const dd = await ds.json();
          const tr = pickBestDeezerResult(dd && dd.data, meta.artist || artist, meta.title || title);
          if (tr) {
            if (tr.album && tr.album.cover_xl) artworkUrl = tr.album.cover_xl;
            if (!album && tr.album && tr.album.title) album = tr.album.title;
          }
        }
      } catch (e) {}
    }
  }
  let genres = inferMultiGenres(artist, title, rawGenres).filter((g) => g !== 'Other' && !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));
  const canonicalBeforeAi = genres.filter((g) => ALLOWED_GENRES.includes(g)).slice(0, MAX_OUTPUT_GENRES);
  // Apply the same >= 4 target / <= 7 cap to duplicate updates, channel posts and My Songs uploads.
  if (canonicalBeforeAi.length < MIN_TARGET_GENRES && hasGenreAiProvider(env)) {
    try {
      const enrichment = await enrichGenresWithAi({
        artist,
        title,
        album,
        cleanArtist: meta.artist,
        cleanTitle: meta.title,
        verifiedGenres: canonicalBeforeAi,
        rawTags: rawGenres,
        env
      });
      if (enrichment.aiGenres.length) {
        const aiSignals = enrichment.aiGenres.map((g) => ({ tag: g, weight: 1.2, source: 'ai' }));
        const inferredAfterAi = inferMultiGenres(artist, title, [...rawGenres, ...aiSignals]).filter((g) => g !== 'Other' && !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));
        genres = mergeVerifiedAndAiGenres(canonicalBeforeAi, inferredAfterAi);
      }
    } catch (e) {
      console.warn('Song metadata genre AI enrichment failed:', e && e.message ? e.message : e);
    }
  }
  const res = { album, artworkUrl, genre: genres.slice(0, MAX_OUTPUT_GENRES).join(', ') };
  batchCache.set(cacheKey, res);
  return res;
}

function parseArtistTitleFromMedia(media) {
  let artist = String((media && media.performer) || '').trim();
  let title = String((media && media.title) || '').trim();
  const fn = String((media && media.file_name) || '').replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '').replace(/_/g, ' ').trim();
  if ((!artist || !title) && fn) {
    if (fn.includes(' - ')) {
      const idx = fn.indexOf(' - ');
      if (!artist) artist = fn.slice(0, idx).trim();
      if (!title) title = fn.slice(idx + 3).trim();
    } else if (!title) {
      title = fn;
    }
  }
  return {
    artist: (artist || 'Unknown Artist').replace(/\s+/g, ' ').trim(),
    title: (title || 'Unknown Title').replace(/\s+/g, ' ').trim(),
    album: String((media && media.album) || '').replace(/\s+/g, ' ').trim()
  };
}

function parseMySongsDraftPayload(rawPayload) {
  try {
    const parsed = rawPayload ? JSON.parse(String(rawPayload)) : {};
    const list = Array.isArray(parsed && parsed.draft) ? parsed.draft : [];
    const seen = new Set();
    const draft = [];
    for (const item of list) {
      if (!item || !item.file_id) continue;
      const fid = String(item.file_id).trim();
      if (!fid || seen.has(fid)) continue;
      seen.add(fid);
      draft.push({
        file_id: fid,
        title: String(item.title || 'Unknown Title').trim(),
        artist: String(item.artist || 'Unknown Artist').trim(),
        album: String(item.album || '').trim(),
        createdAt: Number(item.createdAt) || Math.floor(Date.now() / 1000)
      });
    }
    return { draft };
  } catch (e) {
    return { draft: [] };
  }
}

async function commitMySongsUploadDraft(chatId, senderId, l, env, origin) {
  const t = T[l] || T.fa;
  const isAdm = isAdminUser(senderId);
  if (!isAdm && !(await checkMembership(senderId, env))) {
    try {
      const st = await getState(chatId, env);
      if (st && st.state_type === 'mysongs_upload') await clearState(chatId, env);
    } catch (e) {}
    await saveForceJoinPending(chatId, { type: 'mysongs', origin }, env);
    return sendForceJoin(chatId, env);
  }

  const st = await getState(chatId, env);
  if (!st || st.state_type !== 'mysongs_upload') {
    const mySongsUrl = await buildMiniAppUrl(origin, l, chatId, env, null, 'mysongs');
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_need_start,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.mysongs_open_btn || '🎵 مشاهده در آهنگ‌های من', { web_app: { url: mySongsUrl } }, 'primary')]]
      }, false)
    }, env);
  }

  const { draft } = parseMySongsDraftPayload(st.payload);
  await clearState(chatId, env);

  if (draft.length === 0) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_empty_draft,
      parse_mode: 'HTML',
      reply_markup: await welcomeKeyboard(l, origin, chatId, env)
    }, env);
  }

  const quota = await getUserDailyQuota(senderId, env);
  if (!quota.isAdmin && quota.remaining <= 0) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_quota_full,
      parse_mode: 'HTML',
      reply_markup: await welcomeKeyboard(l, origin, chatId, env)
    }, env);
  }

  const tracksToCommit = quota.isAdmin ? draft : draft.slice(0, quota.remaining);
  let lastSongId = null;
  let committedCount = 0;
  for (const item of tracksToCommit) {
    let detected = { album: '', genre: '', artworkUrl: '' };
    try {
      detected = await detectSongMetadataFast(item.artist, item.title, env);
    } catch (e) {}
    const rowId = await saveSongToIndex(
      item.file_id,
      item.title,
      item.artist,
      null,
      env,
      item.album || detected.album || '',
      detected.genre || '',
      detected.artworkUrl || '',
      { source: 'user', ownerId: senderId, createdAt: item.createdAt }
    );
    if (rowId) lastSongId = rowId;
    committedCount++;
  }

  if (!quota.isAdmin && committedCount > 0) {
    await incrementUserDailyQuota(senderId, env, committedCount);
  }

  const confirmText = committedCount === 1
    ? (t.mysongs_saved || '✅ آهنگ با موفقیت در «آهنگ‌های من» ثبت شد!')
    : (t.mysongs_saved_count || '✅ تعداد <b>{count}</b> آهنگ با موفقیت در «آهنگ‌های من» ثبت شد!').replace('{count}', String(committedCount));
  const mySongsUrl = await buildMiniAppUrl(origin, l, chatId, env, lastSongId, 'mysongs');

  return tgApi('sendMessage', {
    chat_id: chatId,
    text: confirmText,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [[
        btn(t.mysongs_open_btn || '🎵 مشاهده در آهنگ‌های من', { web_app: { url: mySongsUrl } }, 'primary')
      ]]
    }, false)
  }, env);
}

async function handleMySongsIncomingAudio(m, env, origin) {
  const chatId = m.chat.id;
  const senderId = Number((m.from && m.from.id) || chatId);
  const isAdm = isAdminUser(senderId);
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;

  if (!isAdm && !(await checkMembership(senderId, env))) {
    try {
      const staleSt = await getState(chatId, env);
      if (staleSt && staleSt.state_type === 'mysongs_upload') await clearState(chatId, env);
    } catch (e) {}
    return sendForceJoin(chatId, env);
  }

  await cleanupForceJoinMsg(chatId, env);
  await consumeForceJoinPending(chatId, env);

  const st = await getState(chatId, env);
  if (!st || st.state_type !== 'mysongs_upload') {
    const mySongsUrl = await buildMiniAppUrl(origin, l, chatId, env, null, 'mysongs');
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_need_start,
      parse_mode: 'HTML',
      reply_to_message_id: m.message_id,
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[
          btn(t.mysongs_open_btn || '🎵 مشاهده در آهنگ‌های من', { web_app: { url: mySongsUrl } }, 'primary')
        ]]
      }, false)
    }, env);
  }

  const media = m.audio || m.document;
  if (!isAcceptedMySongsAudio(media)) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_bad_format,
      parse_mode: 'HTML',
      reply_to_message_id: m.message_id
    }, env);
  }

  const { draft } = parseMySongsDraftPayload(st.payload);
  const quota = await getUserDailyQuota(senderId, env);
  const alreadyQueued = draft.some(item => item.file_id === String(media.file_id));
  if (!alreadyQueued && !quota.isAdmin && (quota.remaining <= 0 || draft.length >= quota.remaining)) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_quota_full,
      parse_mode: 'HTML',
      reply_to_message_id: m.message_id
    }, env);
  }

  const parsedMeta = parseArtistTitleFromMedia(media);
  if (!alreadyQueued) {
    draft.push({
      file_id: String(media.file_id),
      title: parsedMeta.title,
      artist: parsedMeta.artist,
      album: parsedMeta.album || '',
      createdAt: resolveMessageTimestamp(m)
    });
    await setState(chatId, 'mysongs_upload', JSON.stringify({ draft }), env);
  }

  const labelStr = escapeHtml(parsedMeta.artist) + ' - ' + escapeHtml(parsedMeta.title);
  const replyText = (t.mysongs_draft_added || '📥 آهنگ <b>{song}</b> در صف ثبت قرار گرفت ({count} فایل).')
    .replace('{song}', labelStr)
    .replace('{count}', String(draft.length));

  return tgApi('sendMessage', {
    chat_id: chatId,
    text: replyText,
    parse_mode: 'HTML',
    reply_to_message_id: m.message_id,
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [[
        btn(t.mysongs_done_btn || '✅ ثبت نهایی (/done)', { callback_data: 'mysongs_save' }, 'success'),
        btn(t.mysongs_cancel_btn || '❌ لغو', { callback_data: 'mysongs_cancel' }, 'danger')
      ]]
    }, false)
  }, env);
}

function resolveMessageTimestamp(msg) {
  const raw =
    (msg && msg.forward_origin && msg.forward_origin.date) ||
    (msg && msg.forward_date) ||
    (msg && msg.date) ||
    0;
  const n = Number(raw) || 0;
  return n > 0 ? Math.round(n) : Math.floor(Date.now() / 1000);
}

async function saveSongToIndex(fileId, title, artist, msgId, env, album, genre, artwork, opts = {}) {
  const ex = await env.MY_DB.prepare('SELECT rowid AS id,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at,file_unique_id FROM songs WHERE file_id=?').bind(fileId).first();
  // Security: only trusted callers (channel indexing, admin publish/version
  // flows) may overwrite an existing row, via opts.allowOverwrite. A normal
  // user upload («آهنگ‌های من») must never rewrite a channel song or another
  // user's private song just by sending the same Telegram file; it may only
  // update its own previous upload. When blocked, return the existing row id
  // so duplicate handling keeps working.
  if (ex && !(opts && opts.allowOverwrite)) {
    const incomingSource = String((opts && opts.source) || '').toLowerCase();
    const existingSource = String(ex.source || 'channel').toLowerCase();
    const sameOwnerUserUpload = incomingSource === 'user' && existingSource === 'user'
      && opts.ownerId != null && ex.owner_id != null
      && Number(ex.owner_id) === Number(opts.ownerId);
    if (!sameOwnerUserUpload) {
      // Reuse must not leave the Mini App coverless: fill only empty
      // cover/album/genre from the incoming exact metadata, never
      // overwrite curated values or any other field.
      const fillArt = String(ex.artwork_url || '').trim() || String(artwork || '').trim();
      const fillAlbum = String(ex.album || '').trim() || String(album || '').trim();
      const fillGenre = String(ex.genre || '').trim() || String(genre || '').trim();
      if (fillArt !== String(ex.artwork_url || '')
          || fillAlbum !== String(ex.album || '')
          || fillGenre !== String(ex.genre || '')) {
        await env.MY_DB.prepare('UPDATE songs SET artwork_url=?,album=?,genre=? WHERE file_id=?')
          .bind(fillArt, fillAlbum, fillGenre, fileId).run().catch(() => null);
      }
      return Number(ex.id) || null;
    }
  }
  const al = (album && String(album).trim()) || ((ex && ex.album) || '');
  const rawG = (genre && String(genre).trim()) || ((ex && ex.genre) || '');
  // If the caller already handed us a curated list of canonical ALLOWED_GENRES,
  // keep that exact order (specific/verified genres first) instead of re-scoring
  // the joined string and letting broader parent genres bubble up.
  const rawParts = rawG ? rawG.split(',').map((p) => p.trim()).filter(Boolean) : [];
  const curated = rawParts.length > 0 && rawParts.every((p) => ALLOWED_GENRES.includes(p))
    ? pickUnusedAllowedGenres(rawParts, [], MAX_OUTPUT_GENRES)
    : null;
  const inferred = curated || inferMultiGenres(artist, title, rawG ? [rawG] : []);
  const g = inferred.join(', ');
  const art = artwork || ((ex && ex.artwork_url) || '');
  const src = (opts && opts.source) || (ex && ex.source) || 'channel';
  const ownerId = (opts && opts.ownerId != null) ? Number(opts.ownerId) : (ex && ex.owner_id != null ? Number(ex.owner_id) : null);
  const explicitTs = (opts && opts.createdAt != null && Number(opts.createdAt) > 0) ? Math.round(Number(opts.createdAt)) : 0;
  const existingTs = (ex && Number(ex.created_at) > 0) ? Math.round(Number(ex.created_at)) : 0;
  const createdAt = existingTs > 0 ? existingTs : (explicitTs > 0 ? explicitTs : Math.floor(Date.now() / 1000));
  const incomingUnique = (opts && opts.fileUniqueId != null) ? String(opts.fileUniqueId).trim() : '';
  const existingUnique = (ex && ex.file_unique_id) ? String(ex.file_unique_id).trim() : '';
  const fileUniqueId = incomingUnique || existingUnique || null;
  if (ex) {
    const m = (msgId && msgId > 0) ? msgId : ex.channel_msg_id;
    await env.MY_DB.prepare('UPDATE songs SET title=?,artist=?,channel_msg_id=?,album=?,genre=?,artwork_url=?,source=?,owner_id=?,created_at=?,file_unique_id=? WHERE file_id=?')
      .bind(title, artist, m, al, g, art, src, ownerId, createdAt, fileUniqueId, fileId).run();
    return Number(ex.id) || null;
  } else {
    const res = await env.MY_DB.prepare('INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at,file_unique_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .bind(fileId, title, artist, msgId || null, al, g, art, src, ownerId, createdAt, fileUniqueId).run();
    const lastId = res && res.meta && Number(res.meta.last_row_id);
    if (lastId > 0) return lastId;
    const inserted = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').bind(fileId).first();
    return inserted && Number(inserted.id) ? Number(inserted.id) : null;
  }
}

function normalizeAudioMetadata(audio) {
  let artist = (audio && audio.performer) || 'Unknown Artist';
  let title = (audio && audio.title) || 'Unknown Title';
  let album = String((audio && audio.album) || '');
  let tF = false;
  let aF = false;
  if (audio && audio.file_name) {
    const fn = String(audio.file_name).replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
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
  album = album.replace(/\s+/g, ' ').trim();
  const dirty = artist;
  artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim();
  const wasDirty = dirty !== artist;
  return { artist, title, album, tF, aF, wasDirty };
}

export async function findExistingSongForAudio(audio, env, normalizedMeta = null) {
  if (!audio || !env || !env.MY_DB) return null;
  const db = env.MY_DB;
  const runFirst = async (sql, binds) => {
    try { return await db.prepare(sql).bind(...binds).first(); } catch (e) { return null; }
  };
  const hasChannelMsg = (row) => !!(row && Number(row.channel_msg_id) > 0);
  // A duplicate song can have several rows (e.g. an unposted library/user row
  // and the row that was actually posted to the channel). Prefer the posted row
  // so the duplicate notice shows the real channel status and View in Channel.
  const postedOrder = 'CASE WHEN channel_msg_id IS NOT NULL AND channel_msg_id > 0 THEN 0 ELSE 1 END, CASE WHEN lower(COALESCE(source,\'\'))=\'version\' THEN 1 ELSE 0 END, rowid ASC';
  const findPostedSibling = async (row) => {
    if (!row || hasChannelMsg(row)) return row;
    const key = getSongKey(row.artist || '', row.title || '');
    if (!key) return row;
    const byExactPosted = await runFirst(
      "SELECT rowid AS id, * FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0 AND lower(trim(artist))=lower(?) AND lower(trim(title))=lower(?) ORDER BY CASE WHEN lower(COALESCE(source,''))='version' THEN 1 ELSE 0 END, rowid ASC LIMIT 1",
      [String(row.artist || '').trim(), String(row.title || '').trim()]
    );
    if (byExactPosted) return byExactPosted;
    try {
      const res = await db.prepare("SELECT rowid AS id, * FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0 AND file_id IS NOT NULL ORDER BY CASE WHEN lower(COALESCE(source,''))='version' THEN 1 ELSE 0 END, rowid ASC LIMIT 5000").all();
      const rows = (res && res.results) || [];
      for (const cand of rows) {
        if (getSongKey(cand.artist || '', cand.title || '') === key) return cand;
      }
    } catch (e) {}
    return row;
  };
  const fileId = String(audio.file_id || '').trim();
  const fileUniqueId = String(audio.file_unique_id || '').trim();
  if (fileId) {
    const byFile = await runFirst('SELECT rowid AS id, * FROM songs WHERE file_id=? LIMIT 1', [fileId]);
    if (byFile) return { song: await findPostedSibling(byFile), matchType: 'file_id' };
  }
  if (fileUniqueId) {
    const byUnique = await runFirst("SELECT rowid AS id, * FROM songs WHERE file_unique_id=? AND file_unique_id IS NOT NULL AND trim(file_unique_id)!='' ORDER BY " + postedOrder + ' LIMIT 1', [fileUniqueId]);
    if (byUnique) return { song: await findPostedSibling(byUnique), matchType: 'file_unique_id' };
  }
  const meta = normalizedMeta || normalizeAudioMetadata(audio);
  const artist = String(meta.artist || '').trim();
  const title = String(meta.title || '').trim();
  const unknownArtist = !artist || /^(?:unknown(?:\s+artist)?|various(?:\s+artists)?)$/i.test(artist);
  const unknownTitle = !title || /^(?:unknown(?:\s+title)?)$/i.test(title);
  if (!unknownArtist && !unknownTitle) {
    const byExact = await runFirst(
      "SELECT rowid AS id, * FROM songs WHERE lower(trim(artist))=? AND lower(trim(title))=? ORDER BY " + postedOrder + ' LIMIT 1',
      [artist.toLowerCase(), title.toLowerCase()]
    );
    if (byExact) return { song: byExact, matchType: 'song_key' };
    const targetKey = getSongKey(artist, title);
    try {
      const res = await db.prepare('SELECT rowid AS id, * FROM songs WHERE file_id IS NOT NULL ORDER BY rowid ASC LIMIT 5000').all();
      const rows = (res && res.results) || [];
      let best = null;
      const rank = (row) => [
        hasChannelMsg(row) ? 0 : 1,
        String(row.source || '').toLowerCase() === 'version' ? 1 : 0,
        Number(row.id) || 0
      ];
      for (const row of rows) {
        if (getSongKey(row.artist || '', row.title || '') !== targetKey) continue;
        if (!best) { best = row; continue; }
        const a = rank(row), b = rank(best);
        if (a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))) best = row;
      }
      if (best) return { song: best, matchType: 'song_key' };
    } catch (e) {}
  }
  return null;
}

const DUP_SONG_TEXT = {
  fa: {
    exists: '⚠️ این آهنگ از قبل در کتابخانه وجود دارد.',
    artist: '👤 خواننده:',
    title: '🎵 عنوان:',
    genre: '🎼 ژانر:',
    album: '💿 آلبوم:',
    channel: '📢 وضعیت کانال:',
    posted: '✅ در کانال پست شده',
    not_posted: '❌ هنوز در کانال پست نشده',
    row: '🆔 شناسه ردیف:',
    meta_diff: '🔔 متادیتای این فایل با نسخه ذخیره‌شده تفاوت دارد. با دکمه «آپدیت جزئیات از این فایل» می‌توانید اطلاعات را به‌روز کنید.',
    genre_hint: 'برای تغییر ژانر می‌توانید از دکمه «تغییر ژانر» یا دستور زیر استفاده کنید:',
    btn_update: '🔄 آپدیت جزئیات از این فایل',
    btn_edit: '✏️ ویرایش عنوان/خواننده',
    btn_genre: '🎼 تغییر ژانر',
    btn_addver: '➕ افزودن نسخه',
    btn_manver: '🗑 مدیریت نسخه‌ها',
    btn_sync: '🔄 سینک دکمه کانال',
    btn_view_channel: '📢 مشاهده در کانال',
    btn_post_channel: '📢 پست در کانال',
    btn_repost_channel: '📢 پست مجدد در کانال',
    reposted_ok: '✅ آهنگ دوباره در کانال پست شد.',
    posting: '⏳ در حال پست در کانال...',
    posted_ok: '✅ آهنگ در کانال پست شد.',
    already_posted: '✅ این آهنگ قبلاً در کانال پست شده است.',
    post_busy: '⏳ پست این آهنگ در حال انجام است.',
    post_failed: '⚠️ پست در کانال انجام نشد. لطفاً دوباره تلاش کنید.',
    updated_ok: '✅ جزئیات آهنگ از فایل جدید آپدیت شد.',
    updated_nothing: 'ℹ️ تغییری در جزئیات پیدا نشد، اما ژانر/کاور بررسی شد.',
    update_failed: '⚠️ آپدیت جزئیات آهنگ انجام نشد. لطفاً دوباره تلاش کنید.',
    actions_unavailable: '⚠️ آماده‌سازی دکمه‌های ویرایش ممکن نشد. لطفاً فایل را دوباره ارسال کنید.',
    edit_prompt: '✏️ عنوان و خواننده جدید را در قالب <code>Artist - Title</code> بفرستید.\nبرای لغو /cancel را بزنید.',
    genre_prompt: '🎼 ژانر جدید را بفرستید (مثلاً <code>Phonk</code> یا <code>Persian Rap</code>).\nبرای لغو /cancel را بزنید.',
    edit_done: '✅ عنوان و خواننده آپدیت شد:',
    genre_done: '✅ ژانر آپدیت شد به:',
    cancelled: '❌ عملیات لغو شد.',
    expired: '⚠️ این دکمه منقضی شده است. لطفاً فایل را دوباره ارسال کنید.',
    sync_ok: '✅ دکمه‌های پست کانال همگام‌سازی شد.',
    sync_none: '⚠️ پست کانالی برای این آهنگ پیدا نشد یا دکمه‌ای تغییر نکرد.'
  },
  en: {
    exists: '⚠️ This song already exists in the library.',
    artist: '👤 Artist:',
    title: '🎵 Title:',
    genre: '🎼 Genre:',
    album: '💿 Album:',
    channel: '📢 Channel status:',
    posted: '✅ Posted to channel',
    not_posted: '❌ Not posted to channel yet',
    row: '🆔 Row ID:',
    meta_diff: '🔔 The metadata of this file differs from the stored version. Use “Update details from file” to refresh it.',
    genre_hint: 'To change the genre use the “Change Genre” button or this command:',
    btn_update: '🔄 Update details from file',
    btn_edit: '✏️ Edit title/artist',
    btn_genre: '🎼 Change genre',
    btn_addver: '➕ Add version',
    btn_manver: '🗑 Manage versions',
    btn_sync: '🔄 Sync channel button',
    btn_view_channel: '📢 View in Channel',
    btn_post_channel: '📢 Post to Channel',
    btn_repost_channel: '📢 Repost to Channel',
    reposted_ok: '✅ Song reposted to channel.',
    posting: '⏳ Posting to channel...',
    posted_ok: '✅ Song posted to channel.',
    already_posted: '✅ This song is already posted to the channel.',
    post_busy: '⏳ This song is already being posted.',
    post_failed: '⚠️ Failed to post to channel. Please try again.',
    updated_ok: '✅ Song details updated from the new file.',
    updated_nothing: 'ℹ️ No detail changed, but genre/artwork was checked.',
    update_failed: '⚠️ Failed to update song details. Please try again.',
    actions_unavailable: '⚠️ Could not prepare the edit buttons. Please send the file again.',
    edit_prompt: '✏️ Send the new title and artist as <code>Artist - Title</code>.\nSend /cancel to abort.',
    genre_prompt: '🎼 Send the new genre (for example <code>Phonk</code> or <code>Persian Rap</code>).\nSend /cancel to abort.',
    edit_done: '✅ Title and artist updated:',
    genre_done: '✅ Genre updated to:',
    cancelled: '❌ Cancelled.',
    expired: '⚠️ This button has expired. Please send the file again.',
    sync_ok: '✅ Channel post buttons synced.',
    sync_none: '⚠️ No channel post found or no button changed.'
  },
  ru: {
    exists: '⚠️ Этот трек уже есть в библиотеке.',
    artist: '👤 Исполнитель:',
    title: '🎵 Название:',
    genre: '🎼 Жанр:',
    album: '💿 Альбом:',
    channel: '📢 Статус в канале:',
    posted: '✅ Опубликован в канале',
    not_posted: '❌ Ещё не опубликован в канале',
    row: '🆔 ID строки:',
    meta_diff: '🔔 Метаданные этого файла отличаются от сохранённых. Нажмите «Обновить детали из файла».',
    genre_hint: 'Чтобы изменить жанр, используйте кнопку «Изменить жанр» или команду:',
    btn_update: '🔄 Обновить детали из файла',
    btn_edit: '✏️ Изменить название/исполнителя',
    btn_genre: '🎼 Изменить жанр',
    btn_addver: '➕ Добавить версию',
    btn_manver: '🗑 Управлять версиями',
    btn_sync: '🔄 Синхронизировать кнопку канала',
    btn_view_channel: '📢 Открыть в канале',
    btn_post_channel: '📢 Опубликовать в канале',
    btn_repost_channel: '📢 Опубликовать снова',
    reposted_ok: '✅ Трек опубликован в канале снова.',
    posting: '⏳ Публикация в канале...',
    posted_ok: '✅ Трек опубликован в канале.',
    already_posted: '✅ Этот трек уже опубликован в канале.',
    post_busy: '⏳ Публикация этого трека уже выполняется.',
    post_failed: '⚠️ Не удалось опубликовать в канале. Попробуйте ещё раз.',
    updated_ok: '✅ Детали трека обновлены из нового файла.',
    updated_nothing: 'ℹ️ Детали не изменились, но жанр/обложка проверены.',
    update_failed: '⚠️ Не удалось обновить детали трека. Попробуйте ещё раз.',
    actions_unavailable: '⚠️ Не удалось подготовить кнопки редактирования. Отправьте файл ещё раз.',
    edit_prompt: '✏️ Отправьте новые название и исполнителя в формате <code>Artist - Title</code>.\nДля отмены отправьте /cancel.',
    genre_prompt: '🎼 Отправьте новый жанр (например <code>Phonk</code> или <code>Persian Rap</code>).\nДля отмены отправьте /cancel.',
    edit_done: '✅ Название и исполнитель обновлены:',
    genre_done: '✅ Жанр обновлён на:',
    cancelled: '❌ Операция отменена.',
    expired: '⚠️ Кнопка устарела. Отправьте файл ещё раз.',
    sync_ok: '✅ Кнопки поста канала синхронизированы.',
    sync_none: '⚠️ Пост в канале не найден или кнопка не изменилась.'
  },
  ar: {
    exists: '⚠️ هذه الأغنية موجودة بالفعل في المكتبة.',
    artist: '👤 الفنان:',
    title: '🎵 العنوان:',
    genre: '🎼 النوع:',
    album: '💿 الألبوم:',
    channel: '📢 حالة القناة:',
    posted: '✅ منشورة في القناة',
    not_posted: '❌ لم تُنشر في القناة بعد',
    row: '🆔 رقم الصف:',
    meta_diff: '🔔 بيانات هذا الملف تختلف عن النسخة المحفوظة. استخدم زر «تحديث التفاصيل من الملف».',
    genre_hint: 'لتغيير النوع استخدم زر «تغيير النوع» أو الأمر التالي:',
    btn_update: '🔄 تحديث التفاصيل من الملف',
    btn_edit: '✏️ تعديل العنوان/الفنان',
    btn_genre: '🎼 تغيير النوع',
    btn_addver: '➕ إضافة نسخة',
    btn_manver: '🗑 إدارة النسخ',
    btn_sync: '🔄 مزامنة زر القناة',
    btn_view_channel: '📢 عرض في القناة',
    btn_post_channel: '📢 نشر في القناة',
    btn_repost_channel: '📢 إعادة النشر في القناة',
    reposted_ok: '✅ تمت إعادة نشر الأغنية في القناة.',
    posting: '⏳ جارٍ النشر في القناة...',
    posted_ok: '✅ تم نشر الأغنية في القناة.',
    already_posted: '✅ هذه الأغنية منشورة بالفعل في القناة.',
    post_busy: '⏳ نشر هذه الأغنية قيد التنفيذ.',
    post_failed: '⚠️ تعذّر النشر في القناة. حاول مرة أخرى.',
    updated_ok: '✅ تم تحديث تفاصيل الأغنية من الملف الجديد.',
    updated_nothing: 'ℹ️ لم يتغير شيء، لكن تم فحص النوع/الغلاف.',
    update_failed: '⚠️ تعذّر تحديث تفاصيل الأغنية. حاول مرة أخرى.',
    actions_unavailable: '⚠️ تعذّر تجهيز أزرار التعديل. أرسل الملف مرة أخرى.',
    edit_prompt: '✏️ أرسل العنوان والفنان الجديدين بالصيغة <code>Artist - Title</code>.\nأرسل /cancel للإلغاء.',
    genre_prompt: '🎼 أرسل النوع الجديد (مثل <code>Phonk</code> أو <code>Persian Rap</code>).\nأرسل /cancel للإلغاء.',
    edit_done: '✅ تم تحديث العنوان والفنان:',
    genre_done: '✅ تم تحديث النوع إلى:',
    cancelled: '❌ تم إلغاء العملية.',
    expired: '⚠️ انتهت صلاحية هذا الزر. أرسل الملف مرة أخرى.',
    sync_ok: '✅ تمت مزامنة أزرار منشور القناة.',
    sync_none: '⚠️ لا يوجد منشور في القناة أو لم يتغير أي زر.'
  }
};

function dupSongText(lang) {
  return DUP_SONG_TEXT[lang] || DUP_SONG_TEXT.fa;
}

export function buildDuplicateCardKeyboard(tD, song, songKey, hasVersions, hasChannel, token) {
  const kbRows = [];
  if (hasChannel && CHANNEL_USERNAME) {
    kbRows.push([btn(tD.btn_view_channel, { url: buildChannelLink(Number(song.channel_msg_id)) }, 'success')]);
  } else if (!hasChannel && token) {
    kbRows.push([btn(tD.btn_post_channel, { callback_data: 'duppost-' + token }, 'primary')]);
  }
  if (token) {
    const updRow = [btn(tD.btn_update, { callback_data: 'dupupd-' + token }, 'success')];
    if (hasChannel) updRow.push(btn(tD.btn_repost_channel, { callback_data: 'duprepost-' + token }, 'primary'));
    kbRows.push(updRow);
    kbRows.push([
      btn(tD.btn_edit, { callback_data: 'dupedit-' + token }, 'primary'),
      btn(tD.btn_genre, { callback_data: 'dupgenre-' + token }, 'primary')
    ]);
  }
  kbRows.push([btn(tD.btn_addver, { callback_data: 'addver-' + songKey }, 'primary')]);
  if (hasVersions) kbRows.push([btn(tD.btn_manver, { callback_data: 'manver-' + songKey }, 'danger')]);
  if (hasChannel) kbRows.push([btn(tD.btn_sync, { callback_data: 'syncver-' + songKey }, 'primary')]);
  return sanitizeKeyboard({ inline_keyboard: kbRows }, false);
}

export function buildDuplicateCardText(tD, song, incomingMeta, l, token) {
  const s = song || {};
  const inc = incomingMeta || {};
  const hasChannel = Number(s.channel_msg_id) > 0;
  const lines = [tD.exists, ''];
  lines.push(tD.artist + ' <b>' + escapeHtml(s.artist || 'Unknown Artist') + '</b>');
  lines.push(tD.title + ' <b>' + escapeHtml(s.title || 'Unknown Title') + '</b>');
  if (s.album) lines.push(tD.album + ' <b>' + escapeHtml(s.album) + '</b>');
  lines.push(tD.genre + ' <b>' + escapeHtml(s.genre || 'Other') + '</b>');
  lines.push(tD.channel + ' ' + (hasChannel ? tD.posted : tD.not_posted));
  lines.push(tD.row + ' <code>#' + Number(s.id || 0) + '</code>');
  const incA = inc.artist && inc.artist !== 'Unknown Artist' ? inc.artist : '';
  const incT = inc.title && inc.title !== 'Unknown Title' ? inc.title : '';
  const changed = (incA && incA !== (s.artist || '')) || (incT && incT !== (s.title || '')) || (inc.album && inc.album !== (s.album || ''));
  if (changed) lines.push('', tD.meta_diff);
  lines.push('', tD.genre_hint, '<code>/setgenre #' + Number(s.id || 0) + ' | ' + (l === 'fa' ? 'ژانر' : 'Genre') + '</code>');
  if (!token) lines.push('', tD.actions_unavailable);
  return lines.join('\n');
}

export function buildSongChannelCaptions(song, lyricsOverride = '') {
  const tCap = T.en;
  const artist = (song && song.artist) || 'Unknown Artist';
  const title = (song && song.title) || 'Unknown Title';
  const album = (song && song.album) || '';
  const genre = (song && song.genre) || '';
  const lyrics = String((song && song.lyrics) || lyricsOverride || '').trim();
  const releaseDate = (song && song.releaseDate && String(song.releaseDate).trim()) || 'N/A';
  const sep = '━━━━━━━━━━━━━━━━━━━━';
  const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';
  const releasedLine = releaseDate && releaseDate !== 'N/A' ? '\n' + tCap.released + ' ' + escapeHtml(releaseDate) : '';
  const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' ' + escapeHtml(artist) + '\n' + tCap.title + ' <b><u>' + escapeHtml(title) + '</u></b>' + albumLine + releasedLine + '\n' + sep + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>';
  const genreList = Array.isArray(song && song.genre)
    ? song.genre
    : String(genre).split(',').map((p) => p.trim()).filter(Boolean);
  const hashtags = buildGenreHashtags(genreList);
  const lyricBlock = lyrics ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 350)) + '</blockquote>\n\n' : '';
  const genreBlock = '<blockquote>🎼 Genres: ' + hashtags + '</blockquote>\n';
  let caption2 = lyricBlock + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
  if (caption2.length > 1000) {
    const shortLy = lyrics ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 250)) + '</blockquote>\n\n' : '';
    caption2 = shortLy + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
  }
  return { caption1, caption2 };
}

export function isDuplicatePosted(duplicate) {
  return !!(duplicate && duplicate.song && Number(duplicate.song.channel_msg_id) > 0);
}

async function fetchLyricsForSong(artist, title) {
  let lyrics = '';
  try {
    const cleanMeta = normalizeArtistTitle(artist, title);
    const lrcUrl =
      'https://lrclib.net/api/get?artist_name=' +
      encodeURIComponent(cleanMeta.artist || artist) +
      '&track_name=' +
      encodeURIComponent(cleanMeta.title || title);
    const lr = await fetch(lrcUrl, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'GroveMusicBot/7.0' } });
    if (lr.ok) {
      const ld = await lr.json();
      if (ld && (ld.plainLyrics || ld.syncedLyrics)) {
        const sc = scoreLyricsCandidate(cleanMeta.artist || artist, cleanMeta.title || title, 0, ld.artistName || '', ld.trackName || '', Number(ld.duration) || 0, { allowDurationShift: true });
        if (sc >= 45) {
          const rawTxt = ld.plainLyrics || String(ld.syncedLyrics).replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, '');
          lyrics = String(rawTxt).replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        }
      }
    }
  } catch (e) {}
  if (!lyrics.trim()) {
    try {
      const cleanMeta = normalizeArtistTitle(artist, title);
      const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(cleanMeta.artist || artist) + '/' + encodeURIComponent(cleanMeta.title || title), { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const d = await r.json();
        if (d.lyrics) lyrics = d.lyrics.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      }
    } catch (e) {}
  }
  return lyrics;
}

async function saveDupMetaToken(env, data) {
  const token = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try {
    const res = await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .bind('dupmeta_' + token, JSON.stringify(Object.assign({ createdAt: Date.now() }, data))).run();
    if (res && res.success === false) {
      console.warn('Failed to save duplicate meta token: database returned failure');
      return null;
    }
    return token;
  } catch (e) {
    console.warn('Failed to save duplicate meta token:', e && e.message ? e.message : e);
    return null;
  }
}

async function getDupMetaToken(env, token) {
  if (!token || !/^[a-z0-9]{4,24}$/i.test(String(token))) return null;
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind('dupmeta_' + token).first();
    if (!row || !row.value) return null;
    const data = JSON.parse(row.value);
    if (!data || Date.now() - (Number(data.createdAt) || 0) > 24 * 3600 * 1000) return null;
    return data;
  } catch (e) {
    return null;
  }
}

async function deleteDupMetaToken(env, token) {
  try { await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind('dupmeta_' + token).run(); } catch (e) {}
}

async function handleDuplicateAudioNotice(chatId, m, incomingMeta, duplicate, origin, env) {
  const l = await getUserLang(chatId, env);
  const tD = dupSongText(l);
  const song = (duplicate && duplicate.song) || {};
  const songKey = getSongKey(song.artist || '', song.title || '');
  let hasVersions = false;
  try {
    const vRow = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
    hasVersions = Number(vRow && vRow.c) > 0;
  } catch (e) {}
  const hasChannel = Number(song.channel_msg_id) > 0;
  const token = await saveDupMetaToken(env, {
    songRowId: Number(song.id),
    songKey,
    fileId: String((m.audio && m.audio.file_id) || ''),
    fileUniqueId: String((m.audio && m.audio.file_unique_id) || ''),
    incoming: { artist: incomingMeta.artist, title: incomingMeta.title, album: incomingMeta.album },
    existing: {
      artist: song.artist || '', title: song.title || '', album: song.album || '',
      genre: song.genre || '', artworkUrl: song.artwork_url || '', channelMsgId: Number(song.channel_msg_id) || 0
    },
    matchType: duplicate && duplicate.matchType || ''
  });
  const cardText = buildDuplicateCardText(tD, song, incomingMeta, l, token);
  const dupKeyboard = buildDuplicateCardKeyboard(tD, song, songKey, hasVersions, hasChannel, token);
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: cardText,
    parse_mode: 'HTML',
    reply_to_message_id: m.message_id,
    reply_markup: dupKeyboard
  }, env);
}

export async function syncChannelVersionButton(songKey, env) {
  const key = String(songKey || '').trim();
  if (!key || !env || !env.MY_DB) return 0;
  try {
    const versionsRow = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(key).first();
    const hasVersions = Number(versionsRow && versionsRow.c) > 0;
    const res = await env.MY_DB.prepare('SELECT rowid AS id, artist, title, channel_msg_id, source FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0 ORDER BY rowid ASC').all();
    const rows = (res && res.results) || [];
    const matches = [];
    const seenMsgIds = new Set();
    for (const row of rows) {
      if (getSongKey(row.artist || '', row.title || '') !== key) continue;
      const msgId = Number(row.channel_msg_id);
      if (!msgId || msgId <= 0 || seenMsgIds.has(msgId)) continue;
      seenMsgIds.add(msgId);
      matches.push(row);
    }
    if (!matches.length) return 0;
    matches.sort((a, b) => {
      const av = String(a.source || '').toLowerCase() === 'version' ? 1 : 0;
      const bv = String(b.source || '').toLowerCase() === 'version' ? 1 : 0;
      return av - bv;
    });
    let updated = 0;
    for (const song of matches) {
      const kb = channelKeyboard('', key, hasVersions, song.id);
      try {
        await tgApi('editMessageReplyMarkup', {
          chat_id: CHANNEL_ID,
          message_id: Number(song.channel_msg_id),
          reply_markup: kb
        }, env);
        updated++;
      } catch (e) {
        const msg = String(e && e.message ? e.message : e);
        if (/message is not modified/i.test(msg)) continue;
        console.warn('syncChannelVersionButton warn:', msg);
      }
    }
    return updated;
  } catch (e) {
    console.warn('syncChannelVersionButton lookup failed:', e && e.message ? e.message : e);
    return 0;
  }
}


const CHANNEL_BUTTON_JOB_KEY = 'channel_caption_button_update_v196';

async function readChannelButtonJob(env) {
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(CHANNEL_BUTTON_JOB_KEY).first();
    return row && row.value ? JSON.parse(row.value) : null;
  } catch (e) { return null; }
}

async function saveChannelButtonJob(env, job) {
  job.updatedAt = Math.floor(Date.now() / 1000);
  await env.MY_DB.prepare(
    "INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  ).bind(CHANNEL_BUTTON_JOB_KEY, JSON.stringify(job)).run();
  return job;
}

// One-time migration: refresh reply markup on old channel song posts so the
// button reads "🟣 Play this song". Runs in small cron batches (30 posts/min)
// with a persisted cursor, so it is resumable and respects Telegram flood
// limits: on HTTP 429 the batch stops and the next cron tick resumes.
export async function processChannelButtonUpdate(env) {
  if (!env || !env.MY_DB || !env.BOT_TOKEN) return null;
  let job = await readChannelButtonJob(env);
  if (!job) {
    job = { status: 'running', cursor: 0, processed: 0, updated: 0, unchanged: 0, failed: 0, coverUpdated: 0, coverSkipped: 0, total: null, startedAt: Math.floor(Date.now() / 1000), lastError: '' };
    await saveChannelButtonJob(env, job);
  }
  if (job.status !== 'running') return job;
  if (job.total == null) {
    const c = await env.MY_DB.prepare('SELECT COUNT(DISTINCT channel_msg_id) AS c FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0').first();
    job.total = Number(c && c.c) || 0;
  }
  const res = await env.MY_DB.prepare(
    'SELECT rowid AS id, artist, title, album, genre, channel_msg_id, source FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > ? ORDER BY channel_msg_id ASC, rowid ASC LIMIT 60'
  ).bind(Number(job.cursor) || 0).all();
  const rows = (res && res.results) || [];
  const groups = [];
  const byMsg = new Map();
  for (const row of rows) {
    const msgId = Number(row.channel_msg_id);
    if (!msgId) continue;
    const prev = byMsg.get(msgId);
    if (!prev) { byMsg.set(msgId, row); groups.push(row); }
    else if (String(prev.source || '').toLowerCase() === 'version' && String(row.source || '').toLowerCase() !== 'version') {
      byMsg.set(msgId, row);
      groups[groups.indexOf(prev)] = row;
    }
    if (groups.length >= 20) break;
  }
  if (!groups.length) {
    job.status = 'done';
    job.finishedAt = Math.floor(Date.now() / 1000);
    await saveChannelButtonJob(env, job);
    for (const adminId of ADMIN_IDS) {
      try {
        await tgApi('sendMessage', {
          chat_id: adminId,
          text: '✅ دکمه و کپشن پست‌های قدیمی کانال به‌روز شد: 🟣 Play this song\nبه‌روزشده: ' + job.updated + ' | کاور: ' + (job.coverUpdated || 0) + ' | بدون تغییر: ' + job.unchanged + ' | ناموفق: ' + job.failed + ' | کل: ' + job.total
        }, env);
      } catch (e) {}
    }
    return job;
  }
  let versionKeys = new Set();
  try {
    const vres = await env.MY_DB.prepare('SELECT DISTINCT song_key FROM versions').all();
    versionKeys = new Set(((vres && vres.results) || []).map(r => String(r.song_key || '')));
  } catch (e) {}
  let allMsgIds = [];
  const knownMsgIds = new Set();
  try {
    const idRes = await env.MY_DB.prepare('SELECT DISTINCT channel_msg_id AS mid FROM songs WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0 ORDER BY channel_msg_id ASC').all();
    allMsgIds = ((idRes && idRes.results) || []).map(r => Number(r.mid)).filter(Boolean);
    allMsgIds.forEach(id => knownMsgIds.add(id));
    const plRes = await env.MY_DB.prepare('SELECT channel_msg_id AS mid FROM playlists WHERE channel_msg_id IS NOT NULL AND channel_msg_id > 0').all();
    ((plRes && plRes.results) || []).forEach(r => { const id = Number(r.mid); if (id) knownMsgIds.add(id); });
  } catch (e) {}
  for (const song of groups) {
    const msgId = Number(song.channel_msg_id);
    const key = getSongKey(song.artist || '', song.title || '');
    let lyrics = '';
    try {
      const lrow = await env.MY_DB.prepare('SELECT lyrics FROM lyrics_cache WHERE song_id=? ORDER BY synced ASC, length(lyrics) DESC LIMIT 1').bind(String(song.id)).first();
      if (lrow && lrow.lyrics) {
        lyrics = String(lrow.lyrics).replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/g, '').replace(/\n{3,}/g, '\n\n').trim();
      }
    } catch (e) {}
    const caps = buildSongChannelCaptions({ artist: song.artist, title: song.title, album: song.album, genre: song.genre, lyrics, releaseDate: '' });
    // Cover photo is the message right before the audio in the normal
    // cover+audio pair (previous audio exactly 2 ids earlier). Only then is
    // msgId-1 certainly this song's cover; otherwise skip the cover caption
    // rather than risk overwriting an unrelated message.
    const prevAudioId = allMsgIds.filter(id => id < msgId).pop() || 0;
    const coverId = msgId - 1;
    if (coverId > 0 && !knownMsgIds.has(coverId) && (prevAudioId === msgId - 2 || (prevAudioId === 0 && msgId <= 3))) {
      try {
        await tgApi('editMessageCaption', {
          chat_id: CHANNEL_ID,
          message_id: coverId,
          caption: caps.caption1,
          parse_mode: 'HTML'
        }, env);
        job.coverUpdated = (job.coverUpdated || 0) + 1;
      } catch (e) {
        const cmsg = String(e && e.message ? e.message : e);
        if (/too many requests|retry after/i.test(cmsg)) {
          job.lastError = cmsg.slice(0, 200);
          await saveChannelButtonJob(env, job);
          return job;
        }
        if (!/message is not modified/i.test(cmsg)) job.coverSkipped = (job.coverSkipped || 0) + 1;
      }
      await new Promise(r => setTimeout(r, 200));
    } else {
      job.coverSkipped = (job.coverSkipped || 0) + 1;
    }
    try {
      await tgApi('editMessageCaption', {
        chat_id: CHANNEL_ID,
        message_id: msgId,
        caption: caps.caption2,
        parse_mode: 'HTML',
        reply_markup: channelKeyboard('', key, versionKeys.has(key), song.id)
      }, env);
      job.updated++;
    } catch (e) {
      const msg = String(e && e.message ? e.message : e);
      if (/message is not modified/i.test(msg)) {
        job.unchanged++;
      } else if (/too many requests|retry after/i.test(msg)) {
        job.lastError = msg.slice(0, 200);
        await saveChannelButtonJob(env, job);
        return job;
      } else {
        job.failed++;
        job.lastError = msg.slice(0, 200);
      }
    }
    job.cursor = msgId;
    job.processed++;
    await new Promise(r => setTimeout(r, 200));
  }
  await saveChannelButtonJob(env, job);
  return job;
}

export async function applyDuplicateMetadataUpdate(existing, tokenData, env) {
  try {
    const inc = (tokenData && tokenData.incoming) || {};
    const incArtist = String(inc.artist || '').trim();
    const incTitle = String(inc.title || '').trim();
    const incAlbum = String(inc.album || '').trim();
    const artist = incArtist && !/^(?:unknown\s+artist|unknown)$/i.test(incArtist) ? incArtist : (existing.artist || 'Unknown Artist');
    const title = incTitle && !/^(?:unknown\s+title|unknown)$/i.test(incTitle) ? incTitle : (existing.title || 'Unknown Title');
    let album = incAlbum || existing.album || '';
    let artworkUrl = existing.artwork_url || '';
    let genre = existing.genre || '';
    try {
      const detected = await detectSongMetadataFast(artist, title, env);
      if (detected) {
        if (!album && detected.album) album = detected.album;
        if (detected.artworkUrl) artworkUrl = detected.artworkUrl;
        const detectedGenres = [];
        for (const g of String(detected.genre || '').split(',').map((x) => x.trim())) {
          if (!g || g === 'Other' || UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase())) continue;
          if (detectedGenres.some((x) => x.toLowerCase() === g.toLowerCase())) continue;
          detectedGenres.push(g);
        }
        if (detectedGenres.length) genre = detectedGenres.slice(0, MAX_OUTPUT_GENRES).join(', ');
      }
    } catch (e) {}
    if (!genre) genre = 'Other';
    const oldKey = getSongKey(existing.artist || '', existing.title || '');
    const newKey = getSongKey(artist, title);
    const newUniqueId = String((tokenData && tokenData.fileUniqueId) || '').trim();
    const oldUniqueId = String(existing.file_unique_id || '').trim();
    const changed = artist !== (existing.artist || '') || title !== (existing.title || '') || album !== (existing.album || '') || genre !== (existing.genre || '') || (newUniqueId && oldUniqueId !== newUniqueId);
    await env.MY_DB.prepare("UPDATE songs SET artist=?, title=?, album=?, genre=?, artwork_url=?, file_unique_id=COALESCE(NULLIF(?, ''), file_unique_id) WHERE rowid=?")
      .bind(artist, title, album, genre, artworkUrl, newUniqueId, Number(existing.id)).run();
    if (oldKey && newKey && oldKey !== newKey) {
      try { await env.MY_DB.prepare('UPDATE versions SET song_key=? WHERE song_key=?').bind(newKey, oldKey).run(); } catch (e) {}
      try {
        await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
          .bind(String(Date.now())).run();
      } catch (e) {}
      await syncChannelVersionButton(newKey, env);
    } else if (Number(existing.channel_msg_id) > 0) {
      await syncChannelVersionButton(newKey, env);
    }
    return { ok: true, changed, song: { id: existing.id, artist, title, album, genre, artworkUrl } };
  } catch (e) {
    console.warn('Duplicate metadata update failed:', e && e.message ? e.message : e);
    return { ok: false, changed: false, song: existing };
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
  const meta = buildGenreSearchMeta(a, t);
  const query = meta.query || (a + ' ' + t);
  try {
    const r = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=song&limit=5', { signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const d = await r.json();
      const tr = pickBestItunesResult(d && d.results, meta.artist || a, meta.title || t);
      if (tr && tr.artworkUrl100) return tr.artworkUrl100.replace('100x100bb', '600x600bb');
    }
  } catch (e) {}
  try {
    const r = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(query) + '&limit=5', { signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const d = await r.json();
      const tr = pickBestDeezerResult(d && d.data, meta.artist || a, meta.title || t);
      if (tr && tr.album && tr.album.cover_xl) return tr.album.cover_xl;
    }
  } catch (e) {}
  return null;
}

export async function sendCoverPhoto(chatId, a, t, artUrl, caption, env, replyTo) {
  const fb = await findArtworkFallback(a, t);
  const ph = 'https://placehold.co/600x600/171026/e879f9/png?text=' + encodeURIComponent(String(t || 'Grove').slice(0, 40));
  for (const u of [artUrl, fb, ph].filter(Boolean)) {
    const params = { chat_id: String(chatId), caption, parse_mode: 'HTML' };
    if (replyTo) params.reply_to_message_id = replyTo;
    // Telegram fetches the cover itself first; this keeps the original
    // photo+caption post even when the Worker cannot fetch the image.
    try {
      const r = await tgApi('sendPhoto', Object.assign({ photo: u }, params), env);
      return r.result.message_id;
    } catch (e) {
      console.warn('Cover sendPhoto by URL failed:', e && e.message ? e.message : e);
    }
    const b = await fetchImageBlob(u);
    if (!b) continue;
    try {
      const ext = /png/i.test(b.type || '') ? 'png' : /webp/i.test(b.type || '') ? 'webp' : 'jpg';
      const r = await tgApiForm('sendPhoto', params, 'photo', b, 'cover.' + ext, env);
      return r.result.message_id;
    } catch (e) {
      console.warn('Cover sendPhoto upload failed:', e && e.message ? e.message : e);
    }
  }
  try {
    const params = {
      chat_id: chatId, text: caption, parse_mode: 'HTML',
      disable_web_page_preview: true,
      link_preview_options: { is_disabled: true }
    };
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

function welcomeKeyboard(lang, origin, userId, env) {
  return buildReplyWelcomeKeyboard(lang, origin, userId, env);
}

async function buildReplyWelcomeKeyboard(lang, origin, userId, env) {
  const t = T[lang] || T.fa;
  const labels = welcomeMenuTexts(lang);
  const appUrl = await buildMiniAppUrl(origin, lang, userId, env);

  return {
    keyboard: [
      [{ text: t.app_btn || '🟣 Mini Player', web_app: { url: appUrl } }],
      [
        { text: t.search_btn || '🔍 Search Songs' },
        { text: labels.random }
      ],
      [{ text: labels.language }],
      [{ text: '🐞 Report a Bug / Send a Request' }]
    ],
    resize_keyboard: true,
    is_persistent: false,
    one_time_keyboard: false,
    input_field_placeholder: String(t.search_prompt || '').replace(/^🔍\s*/, '')
  };
}

async function cleanupForceJoinMsg(chatId, env, extraMsgId) {
  const key = 'fj_msg_' + String(chatId);
  const ids = new Set();
  if (extraMsgId) ids.add(Number(extraMsgId));
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
    if (row && row.value) {
      for (const part of String(row.value).split(',')) {
        const n = Number(part.trim());
        if (Number.isFinite(n) && n > 0) ids.add(n);
      }
    }
  } catch (e) {}
  for (const mid of ids) {
    if (!Number.isFinite(mid) || mid <= 0) continue;
    try {
      await tgApi('deleteMessage', { chat_id: chatId, message_id: mid }, env);
    } catch (e) {}
  }
  try {
    await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind(key).run();
  } catch (e) {}
}

async function sendWelcome(chatId, env, origin) {
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  await tgApi('sendMessage', {
    chat_id: chatId,
    text: t.welcome + t.welcome_sub + '\n\n🎧 ' + CHANNEL_ID,
    parse_mode: 'HTML',
    reply_markup: await welcomeKeyboard(l, origin, chatId, env)
  }, env);
}

async function sendForceJoin(id, env) {
  await cleanupForceJoinMsg(id, env);
  const t = T[await getUserLang(id, env)] || T.fa;
  const channelUrl = 'https://t.me/' + CHANNEL_USERNAME;
  const sent = await tgApi('sendMessage', {
    chat_id: id,
    text: '<a href="' + channelUrl + '">' + escapeHtml(t.join_req) + '</a>\n\n🎧 ' + CHANNEL_ID,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [
        [btn(t.join_btn, { url: channelUrl }, 'primary')],
        [btn(t.check_join, { callback_data: 'check_join' }, 'success')]
      ]
    }, false)
  }, env);
  if (sent && sent.result && sent.result.message_id) {
    try {
      await env.MY_DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
        .bind('fj_msg_' + String(id), String(sent.result.message_id))
        .run();
    } catch (e) {}
  }
}

async function saveForceJoinPending(chatId, action, env) {
  try {
    await env.MY_DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
      .bind('fj_pending_' + String(chatId), JSON.stringify(Object.assign({ ts: Date.now() }, action || {})))
      .run();
  } catch (e) {}
}

async function peekForceJoinPending(chatId, env) {
  const key = 'fj_pending_' + String(chatId);
  try {
    const row = await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
    if (!row || !row.value) return null;
    try { return JSON.parse(row.value); } catch (e) { return null; }
  } catch (e) {
    return null;
  }
}

async function consumeForceJoinPending(chatId, env) {
  const key = 'fj_pending_' + String(chatId);
  const parsed = await peekForceJoinPending(chatId, env);
  try {
    await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind(key).run();
  } catch (e) {}
  return parsed;
}

async function sendMiniAppLaunchMessage(chatId, lang, origin, env, opts = {}) {
  const t = T[lang] || T.fa;
  const tab = opts.tab || null;
  const songId = opts.songId || null;
  const extraParams = opts.extraParams || null;
  const appUrl = await buildMiniAppUrl(origin, lang, chatId, env, songId, tab, extraParams);
  const customText = opts.text || ('🎧 <b>Grove Music Player</b>\n\n' + (t.player_prompt || ''));
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: customText,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [[btn(opts.btnText || t.app_btn || '🟣 Mini Player', { web_app: { url: appUrl } }, 'primary')]]
    }, false)
  }, env);
}

async function sendMySongsUploadPrompt(chatId, senderId, l, env, origin) {
  const t = T[l] || T.fa;
  const isAdm = isAdminUser(senderId);
  if (!isAdm && !(await checkMembership(senderId, env))) {
    await saveForceJoinPending(chatId, { type: 'mysongs', origin }, env);
    return sendForceJoin(chatId, env);
  }
  const quota = await getUserDailyQuota(senderId, env);
  if (!quota.isAdmin && quota.remaining <= 0) {
    return tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_quota_full, parse_mode: 'HTML' }, env);
  }
  await setState(chatId, 'mysongs_upload', JSON.stringify({ draft: [] }), env);
  const remLabel = quota.isAdmin ? '∞' : (quota.remaining + '/' + quota.limit);
  const promptText = t.mysongs_prompt.replace('{rem}', remLabel);
  const mySongsUrl = await buildMiniAppUrl(origin, l, chatId, env, null, 'mysongs');
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: promptText,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({
      inline_keyboard: [
        [btn(t.mysongs_open_btn || '🎵 مشاهده در آهنگ‌های من', { web_app: { url: mySongsUrl } }, 'primary')],
        [btn(t.mysongs_cancel_btn || '❌ لغو', { callback_data: 'mysongs_cancel' }, 'danger')]
      ]
    }, false)
  }, env);
}

async function deliverPendingOrWelcome(chatId, actorId, l, origin, env) {
  const pending = await consumeForceJoinPending(chatId, env);
  const effectiveOrigin = (pending && pending.origin) || origin;
  const t = T[l] || T.fa;
  if (pending && pending.type === 'open_app') {
    return sendMiniAppLaunchMessage(chatId, l, effectiveOrigin, env);
  }
  if (pending && pending.type === 'mysongs_tab') {
    return sendMiniAppLaunchMessage(chatId, l, effectiveOrigin, env, {
      tab: 'mysongs',
      text: t.my_files_text
    });
  }
  if (pending && pending.type === 'mysongs') {
    return sendMySongsUploadPrompt(chatId, actorId, l, env, effectiveOrigin);
  }
  if (pending && pending.type === 'song' && pending.songId) {
    const song = await env.MY_DB.prepare('SELECT rowid AS id, artist, title FROM songs WHERE rowid=?').bind(Number(pending.songId)).first();
    if (!song) {
      return tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db }, env);
    }
    return sendMiniAppLaunchMessage(chatId, l, effectiveOrigin, env, {
      songId: song.id,
      text: '🎵 <b>' + escapeHtml(song.artist) + ' - ' + escapeHtml(song.title) + '</b>\n\n' + (t.player_prompt || '')
    });
  }
  if (pending && pending.type === 'ver' && pending.key) {
    return sendVersionsToUser(chatId, pending.key, env, l, effectiveOrigin);
  }
  return sendWelcome(chatId, env, effectiveOrigin);
}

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

async function performSearch(chatId, q, env, t, lang = 'fa', origin = '', isPrivateChat = true, requesterId = 0) {
  const s = String(q || '').slice(0, 50).toLowerCase().trim();
  if (!s) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.no_results,
      reply_markup: origin ? await welcomeKeyboard(lang, origin, chatId, env) : undefined
    }, env);
  }
  // Privacy: search only exposes channel songs and the requester's own
  // uploads — never other users' private or unpublished songs.
  const { results } = await env.MY_DB.prepare(
    'SELECT rowid AS id,* FROM songs WHERE (instr(lower(title),?)>0 OR instr(lower(artist),?)>0) AND file_id IS NOT NULL AND (channel_msg_id > 0 OR owner_id = ?) ORDER BY CASE WHEN channel_msg_id IS NOT NULL AND channel_msg_id > 0 THEN 0 ELSE 1 END, rowid DESC LIMIT 10'
  ).bind(s, s, Number(requesterId) || 0).all();
  if (!results || !results.length) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.no_results,
      reply_markup: origin ? await welcomeKeyboard(lang, origin, chatId, env) : undefined
    }, env);
  }
  const rows = await Promise.all(results.map(async r => {
    const label = '🎵 ' + r.artist + ' - ' + r.title;
    if (isPrivateChat && origin) {
      const songAppUrl = await buildMiniAppUrl(origin, lang, chatId, env, r.id);
      return [btn(label, { web_app: { url: songAppUrl } }, 'primary')];
    }
    return [btn(label, { url: 'https://t.me/' + BOT_USERNAME + '?startapp=song_' + r.id }, 'primary')];
  }));
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: t.results,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false)
  }, env);
}

async function findParentSongForVersion(songKey, env, preferredSongId = null, preferredFileId = '', channelMessageId = null) {
  if (preferredSongId) {
    const byId = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(Number(preferredSongId)).first();
    if (byId) return byId;
  }
  if (preferredFileId) {
    const byFile = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id=? AND file_id IS NOT NULL').bind(String(preferredFileId)).first();
    if (byFile) return byFile;
  }
  if (channelMessageId) {
    const byMessage = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE channel_msg_id=? AND file_id IS NOT NULL ORDER BY rowid DESC LIMIT 1').bind(Number(channelMessageId)).first();
    if (byMessage) return byMessage;
  }
  // Fallback for versions created before the parent song ID was stored in
  // the add-version state. This path runs only during version management.
  const allSongs = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY rowid DESC').all();
  return ((allSongs && allSongs.results) || []).find((song) => getSongKey(song.artist || '', song.title || '') === String(songKey || '')) || null;
}

async function mirrorVersionToMiniApp(version, parentSong, env, audioMeta = {}) {
  if (!version || !version.file_id) return null;
  const fileId = String(version.file_id);
  const existing = await env.MY_DB.prepare('SELECT rowid AS id,source FROM songs WHERE file_id=?').bind(fileId).first();
  // Never overwrite a normal channel track or a user's own upload just because
  // the same Telegram file was also attached as an alternative version.
  if (existing && String(existing.source || '').toLowerCase() !== 'version') {
    return Number(existing.id) || null;
  }

  const label = String(version.label || 'Alternative version').trim();
  const labelParts = label.split(/\s+-\s+/);
  const fallbackArtist = labelParts.length > 1
    ? labelParts.shift().trim()
    : String((parentSong && parentSong.artist) || 'Unknown Artist');
  const fallbackTitle = labelParts.length > 1 ? labelParts.join(' - ').trim() : (labelParts[0] || label);
  const artist = String(audioMeta.artist || fallbackArtist || (parentSong && parentSong.artist) || 'Unknown Artist').trim();
  const title = String(audioMeta.title || fallbackTitle || label || 'Alternative version').trim();
  const linkedChannelMessageId = Number(parentSong && parentSong.channel_msg_id) || null;
  const album = (parentSong && parentSong.album) || '';
  const genre = (parentSong && parentSong.genre) || '';
  const artwork = (parentSong && parentSong.artwork_url) || '';
  return saveSongToIndex(
    fileId, title, artist, linkedChannelMessageId, env, album, genre, artwork,
    { source: 'version', allowOverwrite: true, createdAt: Math.floor(Date.now() / 1000), fileUniqueId: audioMeta.fileUniqueId || '' }
  );
}

async function syncVersionsToMiniApp(songKey, parentSong, env) {
  const parent = parentSong || await findParentSongForVersion(songKey, env);
  if (!parent) return 0;
  const { results } = await env.MY_DB.prepare('SELECT version_id,label,file_id FROM versions WHERE song_key=? ORDER BY rowid ASC').bind(songKey).all();
  let synced = 0;
  for (const version of (results || [])) {
    try {
      const id = await mirrorVersionToMiniApp(version, parent, env);
      if (id) synced++;
    } catch (e) {
      console.warn('Mini App version sync failed:', e && e.message ? e.message : e);
    }
  }
  return synced;
}

async function sendVersionsToUser(chatId, key, env, lang, origin = '') {
  const t = T[lang] || T.fa;
  const parentSong = await findParentSongForVersion(key, env);
  if (parentSong) await syncVersionsToMiniApp(key, parentSong, env);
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
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.no_versions,
      reply_markup: origin ? await welcomeKeyboard(lang, origin, chatId, env) : undefined
    }, env);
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

async function handleAudioMessage(m, origin, env) {
  const chatId = m.chat.id, fileId = m.audio.file_id, t = T[await getUserLang(chatId, env)], tCap = T.en;

  // While Add Version mode is active, every incoming audio is saved as a
  // version of the selected song; it must not enter the normal caption flow.
  const currentState = await getState(chatId, env);
  if (currentState && currentState.state_type === 'version') {
    let versionState;
    try { versionState = JSON.parse(currentState.payload || '{}'); } catch (_) { versionState = {}; }
    if (!versionState.key) {
      await clearState(chatId, env);
      await tgApi('sendMessage', { chat_id: chatId, text: t.rec_error }, env);
      return;
    }
    const fileBase = String(m.audio.file_name || '').replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '').trim();
    const label = [m.audio.performer, m.audio.title].filter(Boolean).join(' - ') || fileBase || 'Alternative version';
    const versionId = 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    await env.MY_DB.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)')
      .bind(versionId, versionState.key, label.slice(0, 180), fileId).run();

    // Mirror each alternative version into the main songs catalog so it is
    // searchable, playable, and eligible for Channel library / Daily Mix.
    const parentSong = await findParentSongForVersion(
      versionState.key, env, versionState.parentSongId, versionState.parentFileId, versionState.channelMessageId
    );
    let versionArtist = String(m.audio.performer || '').trim();
    let versionTitle = String(m.audio.title || '').trim();
    if (!versionTitle && fileBase) {
      const dash = fileBase.indexOf(' - ');
      if (!versionArtist && dash > 0) {
        versionArtist = fileBase.slice(0, dash).trim();
        versionTitle = fileBase.slice(dash + 3).trim();
      } else {
        versionTitle = fileBase;
      }
    }
    if (!versionArtist) versionArtist = String((parentSong && parentSong.artist) || 'Unknown Artist');
    await mirrorVersionToMiniApp(
      { version_id: versionId, label: label.slice(0, 180), file_id: fileId },
      parentSong,
      env,
      { artist: versionArtist, title: versionTitle || label, fileUniqueId: m.audio.file_unique_id || '' }
    );
    await updateOriginalPost(chatId, versionState, env);
    await syncChannelVersionButton(versionState.key, env);
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: '✅ ورژن اضافه شد: <b>' + escapeHtml(label) + '</b>\nمی‌توانید ورژن بعدی را هم بفرستید یا /done را بزنید.',
      parse_mode: 'HTML'
    }, env);
    return;
  }

  const plAddState = isAdminUser(chatId) ? await readPlaylistAddState(chatId, env) : null;
  const plAdd = plAddState && await getOwnedPlaylist(env, plAddState.playlistId, chatId)
    ? plAddState : null;
  const sendPlDupPreview = async (dup) => {
    const song = (dup && dup.song) || {};
    const l2 = await getUserLang(chatId, env);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l2,
        '🎵 <b>' + escapeHtml(song.artist || '') + ' - ' + escapeHtml(song.title || '') + '</b>\n' +
        'این آهنگ از قبل توی کانال هست و عمومیه؛ دوباره پست نمی‌شه. به پلی‌لیست اضافه بشه؟',
        '🎵 <b>' + escapeHtml(song.artist || '') + ' - ' + escapeHtml(song.title || '') + '</b>\n' +
        'Already in the channel and public; it will not be reposted. Add it to the playlist?'),
      parse_mode: 'HTML',
      reply_to_message_id: m.message_id,
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          [btn(plMsg(l2, '➕ اضافه به پلی‌لیست', '➕ Add to playlist'), { callback_data: 'pldup-' + Number(song.id) }, 'success')],
          [btn(plMsg(l2, '⏭ رد کن', '⏭ Skip'), { callback_data: 'pldupskip' }, 'danger')],
          [btn('✅ Done', { callback_data: 'pldone' }, 'primary')]
        ]
      }, false)
    }, env);
  };
  const incomingMeta = normalizeAudioMetadata(m.audio);
  const duplicateSong = await findExistingSongForAudio(m.audio, env, incomingMeta);
  // Only treat the upload as a duplicate when the matched song is actually
  // posted to the channel. An unposted catalog/library row should still open
  // the normal new-song preview/post menu so the admin can finish posting it.
  if (isDuplicatePosted(duplicateSong)) {
    if (plAdd) { await sendPlDupPreview(duplicateSong); return; }
    await handleDuplicateAudioNotice(chatId, m, incomingMeta, duplicateSong, origin, env);
    return;
  }

  try {
    let artist = incomingMeta.artist, title = incomingMeta.title, album = incomingMeta.album, releaseDate = '', lyrics = '', artworkUrl = null, rawGenres = [], song = null;
    const tF = incomingMeta.tF;
    const aF = incomingMeta.aF;
    const wasDirty = incomingMeta.wasDirty;
    inferLocalStrongGenres(artist, title).forEach((g) => rawGenres.push({ tag: g, weight: 1.2, source: 'local' }));
    const hasValidatedGenre = () => inferMultiGenres(artist, title, rawGenres).some((g) => g !== 'Other' && !UNCLASSIFIED_GENRE_TOKENS.has(g.toLowerCase()));
    const hasEnoughGenres = () => inferMultiGenres(artist, title, rawGenres).filter((g) => ALLOWED_GENRES.includes(g)).length >= MIN_TARGET_GENRES;
    const reliable = artist !== 'Unknown Artist' && !aF && title !== 'Unknown Title' && !tF && !wasDirty;
    const C = cfg(env);
    if (!reliable) {
      const shazamExp = Math.floor(Date.now() / 1000) + 600;
      const shazamToken = await signAudioStreamToken(fileId, 'worker_shazam', shazamExp, env && env.BOT_TOKEN);
      const pub = origin + '/audio/' + encodeURIComponent(fileId) + (shazamToken ? ('?st=' + encodeURIComponent(shazamToken) + '&exp=' + shazamExp + '&suid=worker_shazam') : '');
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
    if (!isDuplicatePosted(duplicateSong) && (artist !== incomingMeta.artist || title !== incomingMeta.title)) {
      const recognizedDup = await findExistingSongForAudio({ file_id: '', file_unique_id: '' }, env, { artist, title, album });
      if (isDuplicatePosted(recognizedDup)) {
        if (plAdd) { await sendPlDupPreview(recognizedDup); return; }
        await handleDuplicateAudioNotice(chatId, m, { artist, title, album, tF: false, aF: false, wasDirty: false }, recognizedDup, origin, env);
        return;
      }
    }
    if (!lyrics.trim()) {
      lyrics = await fetchLyricsForSong(artist, title);
    }
    if (!artworkUrl || !releaseDate || !album || !hasValidatedGenre() || !hasEnoughGenres()) {
      try {
        const spIdOk = C.SP_ID && C.SP_SEC && !String(C.SP_ID).startsWith('MY_') && !String(C.SP_SEC).startsWith('MY_');
        const spToken = spIdOk ? await getSpotifyAccessToken(C) : '';
        if (spToken) {
          const searchMeta = buildGenreSearchMeta(artist, title);
          const spQuery = searchMeta.query || (artist + ' ' + title);
          const sr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(spQuery) + '&type=track&limit=5', {
            headers: { Authorization: 'Bearer ' + spToken },
            signal: AbortSignal.timeout(5000)
          });
          if (sr.ok) {
            const sd = await sr.json();
            const tr = pickBestSpotifyTrackItem(sd && sd.tracks && sd.tracks.items, searchMeta.artist || artist, searchMeta.title || title);
            if (tr) {
              releaseDate = releaseDate || (tr.album && tr.album.release_date) || '';
              artworkUrl = artworkUrl || (tr.album && tr.album.images && tr.album.images[0] && tr.album.images[0].url) || null;
              album = album || (tr.album && tr.album.name) || '';
              const artists = tr.artists || [];
              const matchedArtist = artists.find((a) => a && verifyArtistNameMatch(searchMeta.artist || artist, a.name).accepted) || artists[0];
              const aid = matchedArtist && matchedArtist.id;
              if (aid) {
                const ar = await fetch('https://api.spotify.com/v1/artists/' + aid, { headers: { Authorization: 'Bearer ' + spToken }, signal: AbortSignal.timeout(5000) });
                if (ar.ok) {
                  const ad = await ar.json();
                  if (ad && ad.genres) ad.genres.slice(0, 8).forEach((g) => rawGenres.push({ tag: g, weight: 1.3, source: 'spotify' }));
                }
              }
            } else if (searchMeta.artist) {
              const asr = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(searchMeta.artist) + '&type=artist&limit=5', {
                headers: { Authorization: 'Bearer ' + spToken },
                signal: AbortSignal.timeout(5000)
              });
              if (asr.ok) {
                const asd = await asr.json();
                const spArtist = pickBestSpotifyArtistItem(asd && asd.artists && asd.artists.items, searchMeta.artist);
                if (spArtist && spArtist.id) {
                  const ar = await fetch('https://api.spotify.com/v1/artists/' + spArtist.id, { headers: { Authorization: 'Bearer ' + spToken }, signal: AbortSignal.timeout(5000) });
                  if (ar.ok) {
                    const ad = await ar.json();
                    if (ad && ad.genres) ad.genres.slice(0, 8).forEach((g) => rawGenres.push({ tag: g, weight: 1.2, source: 'spotify' }));
                  }
                }
              }
            }
          }
        }
      } catch (e) {}
    }
    if (!artworkUrl || !releaseDate || !album || !hasValidatedGenre() || !hasEnoughGenres()) {
      try {
        const searchMeta = buildGenreSearchMeta(artist, title);
        const dzQuery = searchMeta.query || (artist + ' ' + title);
        const ds = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(dzQuery) + '&limit=5', { signal: AbortSignal.timeout(5000) });
        if (ds.ok) {
          const dd = await ds.json();
          const dzPick = pickBestDeezerResult(dd && dd.data, searchMeta.artist || artist, searchMeta.title || title);
          if (dzPick && dzPick.id) {
            const trRes = await fetch('https://api.deezer.com/track/' + encodeURIComponent(dzPick.id), { signal: AbortSignal.timeout(5000) });
            if (trRes.ok) {
              const td = await trRes.json();
              releaseDate = releaseDate || (td.release_date && td.release_date !== '0000-00-00' ? td.release_date : '');
              artworkUrl = artworkUrl || (td.album && td.album.cover_xl) || null;
              album = album || (td.album && td.album.title) || '';
              if (td && td.genres && Array.isArray(td.genres.data)) {
                td.genres.data.forEach((g) => {
                  if (g && g.name) rawGenres.push({ tag: g.name, weight: 1.2, source: 'deezer' });
                });
              }
            }
          }
        }
      } catch (e) {}
    }
    if (C.LASTFM && (!artworkUrl || !hasValidatedGenre() || !hasEnoughGenres() || rawGenres.length < 4)) {
      try {
        const searchMeta = buildGenreSearchMeta(artist, title);
        const lf = await fetchLastfmGenreSignals(searchMeta.artist || artist, searchMeta.title || title, C);
        if (lf && lf.tags) rawGenres.push(...lf.tags);
      } catch (e) {}
    }
    if (!releaseDate || !artworkUrl || !album || !hasValidatedGenre() || !hasEnoughGenres()) {
      try {
        const searchMeta = buildGenreSearchMeta(artist, title);
        const itQuery = searchMeta.query || (artist + ' ' + title);
        const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(itQuery) + '&entity=song&limit=5', { signal: AbortSignal.timeout(5000) });
        if (it.ok) {
          const id = await it.json();
          const tr = pickBestItunesResult(id && id.results, searchMeta.artist || artist, searchMeta.title || title);
          if (tr) {
            releaseDate = releaseDate || (tr.releaseDate ? tr.releaseDate.split('T')[0] : '');
            artworkUrl = artworkUrl || (tr.artworkUrl100 ? tr.artworkUrl100.replace('100x100bb', '600x600bb') : null);
            album = album || tr.collectionName || '';
            if (tr.primaryGenreName) rawGenres.push({ tag: tr.primaryGenreName, weight: 1.4, source: 'itunes' });
          }
        }
      } catch (e) {}
    }
    if (!releaseDate) releaseDate = 'N/A';

    let uniq = inferMultiGenres(artist, title, rawGenres).filter(g => g !== 'Other');
    const canonicalBeforeAi = uniq.filter((g) => ALLOWED_GENRES.includes(g)).slice(0, MAX_OUTPUT_GENRES);
    // Enrich with AI when verified sources gave 0-3 genres: ask for enough distinct
    // complementary allowed genres to reach at least 4 total, keeping verified first and ≤ 7.
    if (canonicalBeforeAi.length < MIN_TARGET_GENRES && hasGenreAiProvider(env)) {
      try {
        const aiMeta = buildGenreSearchMeta(artist, title);
        const enrichment = await enrichGenresWithAi({
          artist, title, album,
          cleanArtist: aiMeta.artist,
          cleanTitle: aiMeta.title,
          verifiedGenres: canonicalBeforeAi,
          rawTags: rawGenres,
          env
        });
        const aiGenres = enrichment.aiGenres;
        if (aiGenres.length) {
          aiGenres.forEach((g) => rawGenres.push({ tag: g, weight: 1.2, source: 'ai' }));
          const inferredAfterAi = inferMultiGenres(artist, title, rawGenres).filter(g => g !== 'Other');
          uniq = mergeVerifiedAndAiGenres(canonicalBeforeAi, inferredAfterAi);
          if (!uniq.length) uniq = inferredAfterAi;
        }
      } catch (e) {
        console.warn('Caption genre AI fallback failed:', e && e.message ? e.message : e);
      }
    }
    const finalG = uniq.slice(0, MAX_OUTPUT_GENRES), genreToSave = finalG.join(', ');
    const hashtags = buildGenreHashtags(finalG);

    const sep = '━━━━━━━━━━━━━━━━━━━━';
    const albumLine = album ? '\n' + tCap.album_label + ' ' + escapeHtml(album) : '';

    // کپشن کاور آهنگ (caption1): لینک کانال در پایین
    const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' ' + escapeHtml(artist) + '\n' + tCap.title + ' <b><u>' + escapeHtml(title) + '</u></b>' + albumLine + '\n' + tCap.released + ' ' + escapeHtml(releaseDate) + '\n' + sep + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>';
    
    // کپشن فایل آهنگ (caption2): فاصله بین لیریکس و ژانر + لینک Share us
    const lyricBlock = lyrics.trim() ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 350)) + '</blockquote>\n\n' : '';
    const genreBlock = '<blockquote>🎼 Genres: ' + hashtags + '</blockquote>\n';
    let caption2 = lyricBlock + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    
    if (caption2.length > 1000) {
      const shortLy = lyrics.trim() ? '\n📜 Lyrics\n<blockquote expandable>' + escapeHtml(lyrics.slice(0, 250)) + '</blockquote>\n\n' : '';
      caption2 = shortLy + genreBlock + '\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';
    }

    const msgCreatedAt = resolveMessageTimestamp(m);
    const postData = { fileId, fileUniqueId: m.audio.file_unique_id || '', artist, title, album, releaseDate, genre: genreToSave, artworkUrl, caption1, caption2, origin, createdAt: msgCreatedAt, playlistId: plAdd ? plAdd.playlistId : null };
    const pid = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(pid, JSON.stringify(postData)).run();

    const songKey = getSongKey(artist, title);
    const rV = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
    const hasV = rV && rV.c > 0;
    
    const coverMsgId = await sendCoverPhoto(chatId, artist, title, artworkUrl, caption1, env);
    
    const pubKb = plAdd ? [
      [btn('➕ Add to playlist & publish', { callback_data: 'plpub-' + pid }, 'success')],
      [btn('⏭ Skip', { callback_data: 'plskip-' + pid }, 'danger')],
      [btn('✅ Done', { callback_data: 'pldone' }, 'primary')]
    ] : [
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

    const rowId = await saveSongToIndex(fileId, title, artist, null, env, album, genreToSave, artworkUrl, { allowOverwrite: true, createdAt: msgCreatedAt, fileUniqueId: m.audio.file_unique_id || '' });
    postData.rowId = rowId;
    postData.origAudioMsgId = audRes.result && audRes.result.message_id;
    await env.MY_DB.prepare('UPDATE pending_posts SET data=? WHERE post_id=?').bind(JSON.stringify(postData), pid).run();
  } catch (e) {
    await tgApi('sendMessage', { chat_id: chatId, text: t.rec_error + ' ' + (e.message || String(e)) }, env);
  }
}

async function publishPending(postData, env) {
  if (postData.isVideo) {
    const { fileId, caption, origin, targetMsgId } = postData;
    if (!postData.rowId && targetMsgId) {
      try {
        const linked = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE channel_msg_id=? LIMIT 1').bind(Number(targetMsgId)).first();
        if (linked && linked.id) postData.rowId = Number(linked.id);
      } catch (e) {}
    }
    const ap = {
      chat_id: CHANNEL_ID,
      video: fileId,
      caption: caption,
      parse_mode: 'HTML',
      reply_markup: channelKeyboard(origin + '/app', null, false, postData.rowId || null)
    };
    if (targetMsgId) ap.reply_to_message_id = targetMsgId;
    const vr = await tgApi('sendVideo', ap, env);
    return (vr && vr.result && Number(vr.result.message_id)) || null;
  }
  const { fileId, artist, title, album, releaseDate, genre, artworkUrl, caption1, caption2, origin, targetMsgId } = postData;
  const songKey = getSongKey(artist, title);
  const rV = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
  const hasV = rV && rV.c > 0;
  let songRowId = postData.rowId || null;
  const fallbackCreatedAt = Number(postData.createdAt) > 0 ? Number(postData.createdAt) : Math.floor(Date.now() / 1000);
  const postFileUniqueId = postData.fileUniqueId || '';
  if (!songRowId) {
    const existing = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').bind(fileId).first();
    songRowId = (existing && existing.id) || await saveSongToIndex(fileId, title, artist, null, env, album, genre, artworkUrl, { allowOverwrite: true, createdAt: fallbackCreatedAt, fileUniqueId: postFileUniqueId });
  }

  const coverMsgId = await sendCoverPhoto(CHANNEL_ID, artist, title, artworkUrl, caption1, env, targetMsgId);
  
  const ap = {
    chat_id: CHANNEL_ID,
    audio: fileId,
    caption: caption2,
    parse_mode: 'HTML',
    reply_markup: channelKeyboard(origin + '/app', songKey, hasV, songRowId)
  };
  if (coverMsgId) ap.reply_to_message_id = coverMsgId;
  else if (targetMsgId) ap.reply_to_message_id = targetMsgId;
  
  const ar = await tgApi('sendAudio', ap, env);
  if (ar.result && ar.result.message_id) {
    await saveSongToIndex(fileId, title, artist, ar.result.message_id, env, album, genre, artworkUrl, { allowOverwrite: true, createdAt: fallbackCreatedAt, fileUniqueId: postFileUniqueId });
    const parentSong = await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id=?').bind(fileId).first();
    // Versions may have been attached before the original upload was posted
    // to the channel. Link them now so they appear in the Channel tab as well.
    await syncVersionsToMiniApp(songKey, parentSong, env);
    return Number(ar.result.message_id) || null;
  }
  return null;
}

const NUMERIC_TEXT_ID_SQL = (col) =>
  `${col} IS NOT NULL AND length(${col}) > 0 AND ${col} NOT GLOB '*[^0-9]*' AND CAST(${col} AS INTEGER) > 0`;

async function safeDbFirst(db, sql, binds = []) {
  try {
    const stmt = db.prepare(sql);
    return binds.length ? await stmt.bind(...binds).first() : await stmt.first();
  } catch (e) {
    return null;
  }
}

async function safeDbAll(db, sql, binds = []) {
  try {
    const stmt = db.prepare(sql);
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
    return (res && res.results) || [];
  } catch (e) {
    return [];
  }
}

export async function collectBotStats(env, nowMs = Date.now()) {
  const db = env && env.MY_DB;
  const nowSec = Math.floor(Number(nowMs) / 1000);
  const cutoff24h = nowSec - 86400;
  const cutoff7d = nowSec - 7 * 86400;
  const todayKey = getTehranDayKey(nowMs);

  const channelMembersPromise = (async () => {
    const token = cfg(env).BOT_TOKEN;
    if (!token || token === 'mock-token') return null;
    try {
      const r = await tgApi('getChatMemberCount', { chat_id: CHANNEL_ID }, env);
      const count = r && r.result != null ? Number(r.result) : NaN;
      return Number.isFinite(count) && count >= 0 ? count : null;
    } catch (e) {
      return null;
    }
  })();

  if (!db) {
    return {
      songs: { total: 0, linked: 0, missing: 0, channel: 0, userUploaded: 0, topArtists: [] },
      members: {
        channelMembers: await channelMembersPromise,
        totalUsers: 0,
        botUsers: 0,
        langs: { fa: 0, en: 0, ru: 0, ar: 0 },
        active24h: 0,
        active7d: 0,
        guestsToday: 0,
        dailyMixNotify: 0,
        playlistCreators: 0,
        mySongsUsers: 0
      }
    };
  }

  const tsExpr = '(CASE WHEN created_at > 1000000000000 THEN created_at / 1000 ELSE created_at END)';

  const [
    songsRow,
    topArtists,
    knownUsersRow,
    botLangRow,
    activeListenersRow,
    guestsRow,
    dailyMixRow,
    creatorsRow,
    mySongsUsersRow,
    channelMembers
  ] = await Promise.all([
    safeDbFirst(
      db,
      "SELECT COUNT(*) AS total, SUM(CASE WHEN channel_msg_id IS NOT NULL AND channel_msg_id > 0 THEN 1 ELSE 0 END) AS linked, SUM(CASE WHEN lower(COALESCE(source, 'channel')) = 'user' THEN 1 ELSE 0 END) AS user_songs FROM songs"
    ),
    safeDbAll(
      db,
      "SELECT COALESCE(NULLIF(TRIM(artist), ''), 'Unknown') AS artist, COUNT(*) AS c FROM songs GROUP BY artist ORDER BY c DESC, artist ASC LIMIT 5"
    ),
    safeDbFirst(
      db,
      `SELECT COUNT(*) AS c FROM (
        SELECT CAST(chat_id AS TEXT) AS uid FROM user_states WHERE chat_id > 0
        UNION
        SELECT user_id AS uid FROM user_preferences WHERE ${NUMERIC_TEXT_ID_SQL('user_id')}
        UNION
        SELECT CAST(chat_id AS TEXT) AS uid FROM user_upload_quota_v2 WHERE chat_id > 0
        UNION
        SELECT owner_id AS uid FROM playlists WHERE ${NUMERIC_TEXT_ID_SQL('owner_id')}
        UNION
        SELECT user_id AS uid FROM user_favorites WHERE ${NUMERIC_TEXT_ID_SQL('user_id')}
        UNION
        SELECT user_id AS uid FROM playlist_follows WHERE ${NUMERIC_TEXT_ID_SQL('user_id')}
        UNION
        SELECT user_id AS uid FROM listening_events WHERE ${NUMERIC_TEXT_ID_SQL('user_id')}
        UNION
        SELECT CAST(owner_id AS TEXT) AS uid FROM songs WHERE owner_id IS NOT NULL AND owner_id > 0
      )`
    ),
    safeDbFirst(
      db,
      "SELECT COUNT(*) AS total, SUM(CASE WHEN COALESCE(lang, 'fa') = 'fa' THEN 1 ELSE 0 END) AS fa, SUM(CASE WHEN lang = 'en' THEN 1 ELSE 0 END) AS en, SUM(CASE WHEN lang = 'ru' THEN 1 ELSE 0 END) AS ru, SUM(CASE WHEN lang = 'ar' THEN 1 ELSE 0 END) AS ar FROM user_states WHERE chat_id > 0"
    ),
    safeDbFirst(
      db,
      `SELECT
        COUNT(DISTINCT CASE WHEN ${tsExpr} >= ? AND ${NUMERIC_TEXT_ID_SQL('user_id')} THEN user_id END) AS active_24h,
        COUNT(DISTINCT CASE WHEN ${tsExpr} >= ? AND ${NUMERIC_TEXT_ID_SQL('user_id')} THEN user_id END) AS active_7d
      FROM listening_events`,
      [cutoff24h, cutoff7d]
    ),
    safeDbFirst(
      db,
      `SELECT COUNT(*) AS c FROM (
        SELECT user_id FROM guest_preview_usage WHERE day_key = ?
        UNION
        SELECT user_id FROM listening_events WHERE user_id LIKE 'guest:%' AND ${tsExpr} >= ?
      )`,
      [todayKey, cutoff24h]
    ),
    safeDbFirst(db, 'SELECT COUNT(*) AS c FROM user_preferences WHERE daily_mix_notify = 1'),
    safeDbFirst(db, `SELECT COUNT(DISTINCT owner_id) AS c FROM playlists WHERE ${NUMERIC_TEXT_ID_SQL('owner_id')}`),
    safeDbFirst(db, "SELECT COUNT(DISTINCT owner_id) AS c FROM songs WHERE lower(COALESCE(source, 'channel')) = 'user' AND owner_id IS NOT NULL AND owner_id > 0"),
    channelMembersPromise
  ]);

  const totalSongs = Number(songsRow && songsRow.total) || 0;
  const linkedSongs = Number(songsRow && songsRow.linked) || 0;
  const userUploadedSongs = Number(songsRow && songsRow.user_songs) || 0;

  return {
    songs: {
      total: totalSongs,
      linked: linkedSongs,
      missing: Math.max(0, totalSongs - linkedSongs),
      channel: Math.max(0, totalSongs - userUploadedSongs),
      userUploaded: userUploadedSongs,
      topArtists: (topArtists || []).map(r => ({
        artist: String((r && r.artist) || 'Unknown'),
        count: Number(r && r.c) || 0
      }))
    },
    members: {
      channelMembers,
      totalUsers: Number(knownUsersRow && knownUsersRow.c) || 0,
      botUsers: Number(botLangRow && botLangRow.total) || 0,
      langs: {
        fa: Number(botLangRow && botLangRow.fa) || 0,
        en: Number(botLangRow && botLangRow.en) || 0,
        ru: Number(botLangRow && botLangRow.ru) || 0,
        ar: Number(botLangRow && botLangRow.ar) || 0
      },
      active24h: Number(activeListenersRow && activeListenersRow.active_24h) || 0,
      active7d: Number(activeListenersRow && activeListenersRow.active_7d) || 0,
      guestsToday: Number(guestsRow && guestsRow.c) || 0,
      dailyMixNotify: Number(dailyMixRow && dailyMixRow.c) || 0,
      playlistCreators: Number(creatorsRow && creatorsRow.c) || 0,
      mySongsUsers: Number(mySongsUsersRow && mySongsUsersRow.c) || 0
    }
  };
}

function fmtStatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function formatStatsMessage(stats, t, lang = 'fa') {
  const s = (stats && stats.songs) || {};
  const m = (stats && stats.members) || {};
  const langs = m.langs || {};
  const topList = Array.isArray(s.topArtists) ? s.topArtists : [];
  const topText = topList.length
    ? topList.map((x, i) => `${i + 1}. ${escapeHtml(x.artist)} (${fmtStatNum(x.count)})`).join('\n')
    : '—';

  const channelMembersText = m.channelMembers != null && Number.isFinite(Number(m.channelMembers))
    ? `<b>${fmtStatNum(m.channelMembers)}</b>`
    : escapeHtml(t.stats_unavailable || 'N/A');

  const lines = [
    `<b>${t.stats_title}</b>`,
    '',
    t.stats_songs_section || '🎵 <b>Songs</b>',
    `• ${t.stats_total} <b>${fmtStatNum(s.total)}</b> (${escapeHtml(t.stats_channel_label || 'Channel')}: ${fmtStatNum(s.channel)} | ${escapeHtml(t.stats_mysongs_label || 'My Songs')}: ${fmtStatNum(s.userUploaded)})`,
    `• ${t.stats_linked} <b>${fmtStatNum(s.linked)}</b>`,
    `• ${t.stats_missing} <b>${fmtStatNum(s.missing)}</b>`,
    '',
    t.stats_members_section || '👥 <b>Members</b>',
    `• ${t.stats_channel_members} ${channelMembersText}`,
    `• ${t.stats_total_users} <b>${fmtStatNum(m.totalUsers)}</b>`,
    `• ${t.stats_bot_users} <b>${fmtStatNum(m.botUsers)}</b>`,
    `  └ 🇮🇷 FA: ${fmtStatNum(langs.fa)} | 🇬🇧 EN: ${fmtStatNum(langs.en)} | 🇷🇺 RU: ${fmtStatNum(langs.ru)} | 🇸🇦 AR: ${fmtStatNum(langs.ar)}`,
    `• ${t.stats_active_users} <b>${fmtStatNum(m.active24h)}</b> / <b>${fmtStatNum(m.active7d)}</b>`,
    `• ${t.stats_guest_users} <b>${fmtStatNum(m.guestsToday)}</b>`,
    `• ${t.stats_dailymix_optin} <b>${fmtStatNum(m.dailyMixNotify)}</b>`,
    `• ${t.stats_creators_uploaders} <b>${fmtStatNum(m.playlistCreators)}</b> / <b>${fmtStatNum(m.mySongsUsers)}</b>`,
    '',
    `🏆 <b>${t.stats_top}</b>`,
    topText
  ];
  return lines.join('\n');
}

/**
 * @param {any} m
 * @param {string} origin
 * @param {any} env
 * @param {any} [ctx]
 */

/* ===== v165: admin playlist posting + add-by-file mode ===== */
const plMsg = (l, fa, en) => (l === 'fa' ? fa : en);

async function getOwnedPlaylist(env, playlistId, ownerId) {
  if (!playlistId) return null;
  const pl = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?').bind(String(playlistId)).first();
  if (!pl || String(pl.owner_id) !== String(ownerId)) return null;
  return pl;
}

async function getPlaylistPublicTracks(env, playlistId) {
  const res = await env.MY_DB.prepare(
    "SELECT s.rowid AS id, s.title, s.artist, s.artwork_url, s.channel_msg_id FROM playlist_tracks pt " +
    "JOIN songs s ON s.rowid = pt.song_id WHERE pt.playlist_id=? AND s.file_id IS NOT NULL " +
    "AND s.channel_msg_id > 0 AND lower(COALESCE(s.source,'channel')) != 'user' " +
    "ORDER BY pt.position ASC, pt.added_at ASC"
  ).bind(String(playlistId)).all();
  return (res && res.results) || [];
}

async function getPlaylistTrackCounts(env, playlistId) {
  const totalRow = await env.MY_DB.prepare(
    'SELECT COUNT(*) AS c FROM playlist_tracks WHERE playlist_id=?'
  ).bind(String(playlistId)).first();
  const total = Number(totalRow && totalRow.c) || 0;
  const pub = await getPlaylistPublicTracks(env, playlistId);
  return { total, publicCount: pub.length, excluded: Math.max(0, total - pub.length), tracks: pub };
}

async function ensurePlaylistShareToken(env, pl) {
  if (pl.share_token) return pl.share_token;
  const token = (Date.now().toString(36) + Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 8)).slice(0, 24);
  await env.MY_DB.prepare('UPDATE playlists SET share_token=? WHERE id=?').bind(token, pl.id).run();
  pl.share_token = token;
  return token;
}

function buildPlaylistCaption(pl, tracks) {
  const lines = [];
  lines.push('🎧 <b>G R O V E · P L A Y L I S T</b>');
  lines.push('✨ <b><i>' + escapeHtml(pl.name || 'Playlist') + '</i></b>');
  if (pl.description) {
    lines.push('<blockquote><i>' + escapeHtml(String(pl.description).slice(0, 200)) + '</i></blockquote>');
  }
  lines.push('─ ─ ─ ✦ ─ ─ ─');
  lines.push('🎼 <b>Tracklist</b> · ' + tracks.length + ' track' + (tracks.length === 1 ? '' : 's'));
  const trackLine = (tr, i) => (i + 1) + '. <b>' +
    escapeHtml(String(tr.title || 'Unknown Title').slice(0, 50)) + '</b> · <i>' +
    escapeHtml(String(tr.artist || 'Unknown Artist').slice(0, 40)) + '</i>';
  if (tracks.length > 5) {
    // Short form: the whole list sits in an expandable quote.
    const quoteLines = [];
    let used = lines.join('\n').length + 160;
    for (let i = 0; i < tracks.length; i++) {
      const line = trackLine(tracks[i], i);
      if (used + line.length + 1 > 870) {
        quoteLines.push('➕ <i>' + (tracks.length - i) + ' more tracks…</i>');
        break;
      }
      quoteLines.push(line);
      used += line.length + 1;
    }
    lines.push('<blockquote expandable>' + quoteLines.join('\n') + '</blockquote>');
  } else {
    tracks.forEach((tr, i) => lines.push(trackLine(tr, i)));
  }
  lines.push('─ ─ ─ ✦ ─ ─ ─');
  lines.push('▶️ Tap <b>Open Playlist</b> below and enjoy 🎶');
  lines.push('🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">@' + CHANNEL_USERNAME + '</a>');
  return lines.join('\n');
}

function playlistChannelKeyboard(token) {
  return sanitizeKeyboard({
    inline_keyboard: [[
      btn('📢 Join', { url: 'https://t.me/' + CHANNEL_USERNAME }, 'success'),
      btn('▶ Open Playlist', { url: 'https://t.me/' + BOT_USERNAME + '?startapp=playlist_' + token }, 'primary')
    ]]
  }, true);
}

function coverValueToPhoto(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  const dataMatch = value.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (dataMatch) {
    try {
      const bin = atob(dataMatch[2]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ext = dataMatch[1].toLowerCase() === 'jpg' ? 'jpeg' : dataMatch[1].toLowerCase();
      return { blob: new Blob([bytes], { type: 'image/' + ext }), filename: 'playlist-cover.' + ext };
    } catch (e) { return null; }
  }
  if (/^https?:\/\//i.test(value)) return { url: value };
  return null;
}

async function resolvePlaylistCoverPhoto(env, pl, tracks) {
  // The post photo is the playlist's own cover, in whichever mode the admin
  // set it in the Mini App: uploaded image, picked track cover, first-track
  // cover, or auto (app-rendered collage; the first cover stands in here).
  const raw = String(pl.artwork_url || '').trim();
  const own = coverValueToPhoto(raw);
  if (own) return own;
  if (/^song:\d+$/.test(raw)) {
    try {
      const row = await env.MY_DB.prepare('SELECT artwork_url FROM songs WHERE rowid=?')
        .bind(Number(raw.slice(5))).first();
      const picked = coverValueToPhoto(row && row.artwork_url);
      if (picked) return picked;
    } catch (e) {}
  }
  if (raw === 'first_track' || raw === 'first') {
    try {
      const row = await env.MY_DB.prepare(
        'SELECT s.artwork_url FROM playlist_tracks pt JOIN songs s ON s.rowid = pt.song_id ' +
        'WHERE pt.playlist_id=? ORDER BY pt.position ASC, pt.added_at ASC LIMIT 1'
      ).bind(String(pl.id)).first();
      const first = coverValueToPhoto(row && row.artwork_url);
      if (first) return first;
    } catch (e) {}
  }
  for (const tr of tracks) {
    const photo = coverValueToPhoto(tr.artwork_url);
    if (photo) return photo;
  }
  return null;
}

async function sendPlaylistPhoto(chatId, cover, caption, kb, env) {
  if (!cover) return null;
  if (cover.blob) {
    try {
      return await tgApiForm('sendPhoto', {
        chat_id: String(chatId), caption, parse_mode: 'HTML',
        reply_markup: JSON.stringify(kb)
      }, 'photo', cover.blob, cover.filename || 'playlist-cover.jpg', env);
    } catch (e) { return null; }
  }
  const blob = await fetchImageBlob(cover.url);
  if (blob) {
    try {
      const sent = await tgApiForm('sendPhoto', {
        chat_id: String(chatId), caption, parse_mode: 'HTML',
        reply_markup: JSON.stringify(kb)
      }, 'photo', blob, 'playlist-cover.jpg', env);
      if (sent && sent.result && sent.result.message_id) return sent;
    } catch (e) {}
  }
  return tgApi('sendPhoto', {
    chat_id: chatId, photo: cover.url, caption, parse_mode: 'HTML', reply_markup: kb
  }, env);
}

async function ensurePlaylistSchedules(env) {
  await env.MY_DB.prepare(
    'CREATE TABLE IF NOT EXISTS playlist_schedules(' +
    'id INTEGER PRIMARY KEY AUTOINCREMENT, playlist_id TEXT NOT NULL, owner_id TEXT NOT NULL, ' +
    'target_time INTEGER NOT NULL, update_existing INTEGER NOT NULL DEFAULT 0, ' +
    'attempts INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)'
  ).run();
}

function tehranWallToEpochSec(hour, minute, addDays) {
  const offsetMs = 3.5 * 3600 * 1000;
  const tehranNow = new Date(Date.now() + offsetMs);
  let target = Date.UTC(tehranNow.getUTCFullYear(), tehranNow.getUTCMonth(),
    tehranNow.getUTCDate() + (addDays || 0), hour, minute, 0) - offsetMs;
  if (!addDays && target <= Date.now() + 60000) target += 24 * 3600 * 1000;
  return Math.floor(target / 1000);
}

function formatTehranTime(epochSec) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran', weekday: 'short', day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date(epochSec * 1000)) + ' (Tehran)';
  } catch (e) {
    return new Date(epochSec * 1000).toISOString();
  }
}

async function getPlaylistSchedule(env, playlistId) {
  await ensurePlaylistSchedules(env);
  return env.MY_DB.prepare(
    'SELECT * FROM playlist_schedules WHERE playlist_id=? ORDER BY target_time ASC LIMIT 1'
  ).bind(String(playlistId)).first();
}

async function schedulePlaylistPost(env, pl, ownerId, targetSec, updateExisting) {
  await ensurePlaylistSchedules(env);
  await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE playlist_id=?')
    .bind(String(pl.id)).run();
  await env.MY_DB.prepare(
    'INSERT INTO playlist_schedules(playlist_id, owner_id, target_time, update_existing, created_at) VALUES(?,?,?,?,?)'
  ).bind(String(pl.id), String(ownerId), targetSec, updateExisting ? 1 : 0,
    Math.floor(Date.now() / 1000)).run();
}

async function sendPlaylistScheduleOptions(chatId, pl, env, l) {
  const nowSec = Math.floor(Date.now() / 1000);
  const at = (labelFa, labelEn, targetSec) => btn(plMsg(l, labelFa, labelEn),
    { callback_data: 'plscht-' + pl.id + '-' + Math.max(1, Math.round((targetSec - nowSec) / 60)) }, 'primary');
  const rows = [
    [at('⏱ ۳۰ دقیقه دیگر', '⏱ In 30 min', nowSec + 30 * 60),
     at('⏱ ۱ ساعت دیگر', '⏱ In 1 hour', nowSec + 3600)],
    [at('⏱ ۳ ساعت دیگر', '⏱ In 3 hours', nowSec + 3 * 3600),
     at('⏱ ۶ ساعت دیگر', '⏱ In 6 hours', nowSec + 6 * 3600)],
    [at('🌙 امشب ۲۱:۰۰', '🌙 Tonight 21:00', tehranWallToEpochSec(21, 0, 0)),
     at('☀️ فردا ۱۲:۰۰', '☀️ Tomorrow 12:00', tehranWallToEpochSec(12, 0, 1))],
    [at('🌙 فردا ۲۱:۰۰', '🌙 Tomorrow 21:00', tehranWallToEpochSec(21, 0, 1)),
     btn(plMsg(l, '✍️ ساعت دلخواه', '✍️ Custom time'),
       { callback_data: 'plschcustom-' + pl.id }, 'success')],
    [btn(plMsg(l, '❌ لغو', '❌ Cancel'), { callback_data: 'plcancel' }, 'danger')]
  ];
  const existing = await getPlaylistSchedule(env, pl.id);
  const note = existing
    ? plMsg(l, '\n🕐 زمان‌بندی فعلی: ', '\n🕐 Current schedule: ') + formatTehranTime(Number(existing.target_time))
    : '';
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: plMsg(l, '🕐 پلی‌لیست «', '🕐 When should playlist “') + escapeHtml(pl.name) +
      plMsg(l, '» کی توی کانال پست بشه؟ (ساعت تهران)', '” be posted to the channel? (Tehran time)') + note,
    parse_mode: 'HTML',
    reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false)
  }, env);
}

function parseCustomScheduleTime(text) {
  const raw = String(text || '').trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const nowSec = Math.floor(Date.now() / 1000);
  let m = raw.match(/^\+\s*(\d{1,5})\s*(m|min|دقیقه)?$/i);
  if (m) return nowSec + Math.max(1, parseInt(m[1], 10)) * 60;
  m = raw.match(/^(\d{1,3})\s*(h|hour|hours|ساعت)$/i);
  if (m) return nowSec + Math.max(1, parseInt(m[1], 10)) * 3600;
  m = raw.match(/^(فردا|tomorrow)?\s*(\d{1,2})[:٫.](\d{2})$/i);
  if (m) {
    const hour = parseInt(m[2], 10), minute = parseInt(m[3], 10);
    if (hour > 23 || minute > 59) return null;
    return tehranWallToEpochSec(hour, minute, m[1] ? 1 : 0);
  }
  return null;
}

async function processDuePlaylistSchedules(env) {
  await ensurePlaylistSchedules(env);
  const nowSec = Math.floor(Date.now() / 1000);
  const res = await env.MY_DB.prepare(
    'SELECT * FROM playlist_schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 5'
  ).bind(nowSec).all();
  for (const row of (res && res.results) || []) {
    const pl = await env.MY_DB.prepare('SELECT * FROM playlists WHERE id=?')
      .bind(String(row.playlist_id)).first();
    const ownerChat = Number(row.owner_id) || null;
    if (!pl) {
      await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE id=?').bind(row.id).run();
      continue;
    }
    let result = null;
    try {
      result = await postPlaylistToChannel(pl, env, Number(row.update_existing) === 1);
    } catch (e) {
      result = { ok: false, reason: 'error' };
    }
    if (result && result.ok) {
      await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE id=?').bind(row.id).run();
      if (ownerChat) {
        const l = await getUserLang(ownerChat, env);
        await tgApi('sendMessage', {
          chat_id: ownerChat,
          text: plMsg(l, '🕐✅ پلی‌لیست زمان‌بندی‌شدهٔ «', '🕐✅ Scheduled playlist “') +
            escapeHtml(pl.name) + plMsg(l, '» در کانال پست شد.\n', '” was posted to the channel.\n') +
            buildChannelLink(result.msgId),
          parse_mode: 'HTML'
        }, env).catch(() => {});
      }
    } else if (result && result.reason === 'empty') {
      await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE id=?').bind(row.id).run();
      if (ownerChat) {
        const l = await getUserLang(ownerChat, env);
        await tgApi('sendMessage', {
          chat_id: ownerChat,
          text: plMsg(l, '🕐⚠️ زمان پست پلی‌لیست «', '🕐⚠️ Scheduled playlist “') +
            escapeHtml(pl.name) + plMsg(l, '» رسید ولی آهنگ عمومی نداره؛ پست نشد.',
              '” was due but has no public tracks; not posted.'),
          parse_mode: 'HTML'
        }, env).catch(() => {});
      }
    } else {
      const attempts = (Number(row.attempts) || 0) + 1;
      if (attempts >= 5) {
        await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE id=?').bind(row.id).run();
        if (ownerChat) {
          const l = await getUserLang(ownerChat, env);
          await tgApi('sendMessage', {
            chat_id: ownerChat,
            text: plMsg(l, '🕐⚠️ پست زمان‌بندی‌شدهٔ «', '🕐⚠️ Scheduled post “') +
              escapeHtml(pl.name) + plMsg(l, '» بعد از چند تلاش ناموفق بود؛ دستی پستش کن.',
                '” failed after several attempts; post it manually.'),
            parse_mode: 'HTML'
          }, env).catch(() => {});
        }
      } else {
        await env.MY_DB.prepare(
          'UPDATE playlist_schedules SET attempts=?, target_time=? WHERE id=?'
        ).bind(attempts, nowSec + 300, row.id).run();
      }
    }
  }
}

async function sendPlaylistPostPreview(chatId, pl, env, l) {
  const counts = await getPlaylistTrackCounts(env, pl.id);
  const token = await ensurePlaylistShareToken(env, pl);
  const caption = buildPlaylistCaption(pl, counts.tracks);
  const cover = await resolvePlaylistCoverPhoto(env, pl, counts.tracks);
  const rows = [];
  if (Number(pl.channel_msg_id) > 0) {
    rows.push([btn(plMsg(l, '🔄 آپدیت پست کانال', '🔄 Update channel post'), { callback_data: 'plupdate-' + pl.id }, 'primary')]);
    rows.push([btn(plMsg(l, '📤 پست جدید', '📤 Post as new'), { callback_data: 'plconfirm-' + pl.id }, 'success')]);
  } else {
    rows.push([btn(plMsg(l, '✅ پست در کانال', '✅ Post to channel'), { callback_data: 'plconfirm-' + pl.id }, 'success')]);
  }
  rows.push([btn(plMsg(l, '🕐 زمان‌بندی پست', '🕐 Schedule post'),
    { callback_data: 'plsched-' + pl.id }, 'primary')]);
  const existingSchedule = await getPlaylistSchedule(env, pl.id).catch(() => null);
  if (existingSchedule) {
    rows.push([btn(plMsg(l, '🗑 حذف زمان‌بندی', '🗑 Remove schedule'),
      { callback_data: 'plschedcancel-' + pl.id }, 'danger')]);
  }
  rows.push([btn(plMsg(l, '❌ لغو', '❌ Cancel'), { callback_data: 'plcancel' }, 'danger')]);
  const kb = sanitizeKeyboard({ inline_keyboard: rows }, false);
  await tgApi('sendMessage', {
    chat_id: chatId,
    text: plMsg(l, '👀 پیش‌نمایش پست پلی‌لیست در کانال:', '👀 Playlist channel post preview:') +
      (existingSchedule
        ? plMsg(l, '\n🕐 زمان‌بندی فعلی: ', '\n🕐 Current schedule: ') +
          formatTehranTime(Number(existingSchedule.target_time))
        : ''),
    parse_mode: 'HTML'
  }, env);
  let previewSent = null;
  if (cover) {
    previewSent = await sendPlaylistPhoto(chatId, cover, caption, kb, env);
  }
  if (!previewSent || !previewSent.result || !previewSent.result.message_id) {
    await tgApi('sendMessage', { chat_id: chatId, text: caption, parse_mode: 'HTML', reply_markup: kb }, env);
  }
  if (counts.excluded > 0) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l,
        '⚠️ ' + counts.excluded + ' آهنگ این پلی‌لیست عمومی نیست (توی کانال پست نشده) و در لیست پست نمیاد.',
        '⚠️ ' + counts.excluded + ' track(s) are not public (not posted to the channel) and will not appear in the post.'),
      parse_mode: 'HTML'
    }, env);
  }
  if (counts.publicCount === 0) {
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, '⚠️ این پلی‌لیست هیچ آهنگ عمومی نداره؛ اول با «افزودن با فایل» آهنگ اضافه کن.',
        '⚠️ This playlist has no public tracks yet; add tracks first.'),
      parse_mode: 'HTML'
    }, env);
  }
  return counts;
}

async function postPlaylistToChannel(pl, env, updateExisting) {
  const counts = await getPlaylistTrackCounts(env, pl.id);
  if (counts.publicCount === 0) return { ok: false, reason: 'empty' };
  const token = await ensurePlaylistShareToken(env, pl);
  const nowSec = Math.floor(Date.now() / 1000);
  await env.MY_DB.prepare(
    "UPDATE playlists SET visibility='public', is_featured=1, published_at=CASE WHEN published_at>0 THEN published_at ELSE ? END, updated_at=? WHERE id=?"
  ).bind(nowSec, nowSec, pl.id).run();
  const caption = buildPlaylistCaption(pl, counts.tracks);
  const kb = playlistChannelKeyboard(token);
  const cover = await resolvePlaylistCoverPhoto(env, pl, counts.tracks);
  if (updateExisting && Number(pl.channel_msg_id) > 0) {
    if (cover) {
      try {
        let mediaRes = null;
        if (cover.blob) {
          mediaRes = await tgApiForm('editMessageMedia', {
            chat_id: CHANNEL_ID,
            message_id: String(Number(pl.channel_msg_id)),
            media: JSON.stringify({ type: 'photo', media: 'attach://cover', caption, parse_mode: 'HTML' }),
            reply_markup: JSON.stringify(kb)
          }, 'cover', cover.blob, cover.filename || 'playlist-cover.jpg', env);
        } else {
          mediaRes = await tgApi('editMessageMedia', {
            chat_id: CHANNEL_ID,
            message_id: Number(pl.channel_msg_id),
            media: { type: 'photo', media: cover.url, caption, parse_mode: 'HTML' },
            reply_markup: kb
          }, env);
        }
        if (mediaRes && mediaRes.ok !== false && mediaRes.result) {
          return { ok: true, msgId: Number(pl.channel_msg_id), updated: true };
        }
      } catch (e) {}
    }
    try {
      const r = await tgApi('editMessageCaption', {
        chat_id: CHANNEL_ID, message_id: Number(pl.channel_msg_id),
        caption, parse_mode: 'HTML', reply_markup: kb
      }, env);
      if (r && r.ok !== false) return { ok: true, msgId: Number(pl.channel_msg_id), updated: true };
    } catch (e) {}
    try {
      const r2 = await tgApi('editMessageText', {
        chat_id: CHANNEL_ID, message_id: Number(pl.channel_msg_id),
        text: caption, parse_mode: 'HTML', reply_markup: kb
      }, env);
      if (r2 && r2.ok !== false) return { ok: true, msgId: Number(pl.channel_msg_id), updated: true };
    } catch (e) {}
  }
  let sent = null;
  if (cover) {
    sent = await sendPlaylistPhoto(CHANNEL_ID, cover, caption, kb, env);
  }
  if (!sent || !sent.result || !sent.result.message_id) {
    sent = await tgApi('sendMessage', {
      chat_id: CHANNEL_ID, text: caption, parse_mode: 'HTML', reply_markup: kb
    }, env);
  }
  const msgId = sent && sent.result && Number(sent.result.message_id);
  if (!(msgId > 0)) return { ok: false, reason: 'send_failed' };
  await env.MY_DB.prepare('UPDATE playlists SET channel_msg_id=? WHERE id=?').bind(msgId, pl.id).run();
  return { ok: true, msgId, updated: false };
}

async function addSongToPlaylist(env, playlistId, songId) {
  const sid = Number(songId);
  if (!(sid > 0)) return { added: false, count: 0 };
  const existing = await env.MY_DB.prepare(
    'SELECT song_id FROM playlist_tracks WHERE playlist_id=? AND song_id=?'
  ).bind(String(playlistId), sid).first();
  let added = false;
  if (!existing) {
    await env.MY_DB.prepare(
      'INSERT OR IGNORE INTO playlist_tracks(playlist_id, song_id, position, added_at) ' +
      'SELECT ?, ?, COALESCE(MAX(position), -1) + 1, ? FROM playlist_tracks WHERE playlist_id=?'
    ).bind(String(playlistId), sid, Math.floor(Date.now() / 1000), String(playlistId)).run();
    added = true;
    await env.MY_DB.prepare('UPDATE playlists SET updated_at=? WHERE id=?')
      .bind(Math.floor(Date.now() / 1000), String(playlistId)).run();
  }
  const countRow = await env.MY_DB.prepare(
    'SELECT COUNT(*) AS c FROM playlist_tracks WHERE playlist_id=?'
  ).bind(String(playlistId)).first();
  return { added, count: Number(countRow && countRow.c) || 0 };
}

async function readPlaylistAddState(chatId, env) {
  const st = await getState(chatId, env);
  if (!st || st.state_type !== 'playlist_add') return null;
  try {
    const payload = JSON.parse(st.payload || '{}');
    if (payload && payload.playlistId) return payload;
  } catch (e) {}
  return null;
}

async function bumpPlaylistAddCounts(chatId, env, dAdded, dSkipped) {
  const payload = await readPlaylistAddState(chatId, env);
  if (!payload) return null;
  payload.added = (Number(payload.added) || 0) + dAdded;
  payload.skipped = (Number(payload.skipped) || 0) + dSkipped;
  await setState(chatId, 'playlist_add', JSON.stringify(payload), env);
  return payload;
}

function playlistAddDoneKeyboard(l) {
  return sanitizeKeyboard({
    inline_keyboard: [[
      btn('✅ Done', { callback_data: 'pldone' }, 'success'),
      btn(plMsg(l, '❌ لغو', '❌ Cancel'), { callback_data: 'plcancel' }, 'danger')
    ]]
  }, false);
}

async function startPlaylistAddMode(chatId, actorId, playlistId, env, l) {
  if (!isAdminUser(actorId)) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, '⛔️ این بخش فقط مخصوص ادمینه.', '⛔️ Admin-only section.'),
      parse_mode: 'HTML'
    }, env);
  }
  const pl = await getOwnedPlaylist(env, playlistId, actorId);
  if (!pl) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, '❌ پلی‌لیست پیدا نشد یا مال تو نیست.', '❌ Playlist not found or not yours.'),
      parse_mode: 'HTML'
    }, env);
  }
  await setState(chatId, 'playlist_add', JSON.stringify({ playlistId: pl.id, added: 0, skipped: 0 }), env);
  const counts = await getPlaylistTrackCounts(env, pl.id);
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: plMsg(l,
      '📁 <b>حالت افزودن با فایل به پلی‌لیست «' + escapeHtml(pl.name) + '»</b> (' + counts.total + ' آهنگ)\n\n' +
      'فایل‌های صوتی رو بفرست؛ برای هر فایل اول پیش‌نمایش میاد و خودت تأیید می‌کنی.\n' +
      'آهنگ تأییدشده توی کانال منتشر می‌شه، توی بخش‌های عمومی مینی‌اپ میاد و به پلی‌لیست اضافه می‌شه.\n' +
      'وقتی تموم شد <b>Done</b> رو بزن.',
      '📁 <b>Add-by-file mode for playlist “' + escapeHtml(pl.name) + '”</b> (' + counts.total + ' tracks)\n\n' +
      'Send audio files; each one gets a preview for your confirmation.\n' +
      'Confirmed tracks are posted to the channel, appear in the Mini App public sections, and join the playlist.\n' +
      'Tap <b>Done</b> when finished.'),
    parse_mode: 'HTML',
    reply_markup: playlistAddDoneKeyboard(l)
  }, env);
}

async function finishPlaylistAdd(chatId, actorId, env, l) {
  const payload = await readPlaylistAddState(chatId, env);
  await clearState(chatId, env);
  if (!payload) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, 'حالت افزودن فعالی نیست.', 'No active add mode.'),
      parse_mode: 'HTML'
    }, env);
  }
  const pl = await getOwnedPlaylist(env, payload.playlistId, actorId);
  const added = Number(payload.added) || 0;
  const skipped = Number(payload.skipped) || 0;
  const rows = [];
  if (pl) {
    if (Number(pl.channel_msg_id) > 0) {
      rows.push([btn(plMsg(l, '🔄 آپدیت پست پلی‌لیست در کانال', '🔄 Update playlist channel post'),
        { callback_data: 'plupdate-' + pl.id }, 'primary')]);
    } else {
      rows.push([btn(plMsg(l, '📤 پست پلی‌لیست در کانال', '📤 Post playlist to channel'),
        { callback_data: 'plpost-' + pl.id }, 'success')]);
    }
    const token = pl.share_token || '';
    rows.push([btn(plMsg(l, '🎧 باز کردن پلی‌لیست', '🎧 Open playlist'),
      { url: token ? ('https://t.me/' + BOT_USERNAME + '?startapp=playlist_' + token) : MINI_LINK }, 'primary')]);
  }
  return tgApi('sendMessage', {
    chat_id: chatId,
    text: plMsg(l,
      '✅ <b>تمام شد.</b> ' + added + ' آهنگ اضافه شد' + (skipped ? '، ' + skipped + ' تا رد شد' : '') +
        (pl ? '.\nپلی‌لیست «' + escapeHtml(pl.name) + '» آمادهٔ پست شدنه.' : '.'),
      '✅ <b>Done.</b> ' + added + ' track(s) added' + (skipped ? ', ' + skipped + ' skipped' : '') +
        (pl ? '.\nPlaylist “' + escapeHtml(pl.name) + '” is ready to post.' : '.')),
    parse_mode: 'HTML',
    ...(rows.length ? { reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false) } : {})
  }, env);
}

async function handleTextCommand(m, origin, env, ctx = null) {
  if (m.via_bot) return; // inline result message, not a typed command/search
  const chatId = m.chat.id;
  let text = (m.text || '').trim();
  const senderId = Number(m.from && m.from.id || chatId);
  const isAdmin = isAdminUser(senderId);

  if (isAdmin && !text.startsWith('/start')) {
    const schedSt = await getState(chatId, env);
    if (schedSt && schedSt.state_type === 'playlist_schedule_time') {
      const l = await getUserLang(chatId, env);
      if (/^\/cancel(?:@\w+)?$/i.test(text)) {
        await clearState(chatId, env);
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l, '❌ زمان‌بندی لغو شد.', '❌ Scheduling cancelled.'),
          parse_mode: 'HTML'
        }, env);
      }
      let payload = {};
      try { payload = JSON.parse(schedSt.payload || '{}'); } catch (e) {}
      const pl = payload.playlistId
        ? await getOwnedPlaylist(env, payload.playlistId, senderId) : null;
      if (!pl) {
        await clearState(chatId, env);
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l, '❌ پلی‌لیست پیدا نشد.', '❌ Playlist not found.'),
          parse_mode: 'HTML'
        }, env);
      }
      const targetSec = parseCustomScheduleTime(text);
      if (!targetSec) {
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l,
            '⚠️ ساعت رو نفهمیدم. مثل <code>21:30</code> یا <code>فردا 21:30</code> یا <code>+90</code> بفرست. لغو: /cancel',
            '⚠️ Could not parse that time. Send e.g. <code>21:30</code>, <code>tomorrow 21:30</code> or <code>+90</code>. Cancel: /cancel'),
          parse_mode: 'HTML'
        }, env);
      }
      await clearState(chatId, env);
      await schedulePlaylistPost(env, pl, senderId, targetSec, Number(pl.channel_msg_id) > 0);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: plMsg(l, '🕐 پلی‌لیست «', '🕐 Playlist “') + escapeHtml(pl.name) +
          plMsg(l, '» برای ', '” will be posted ') + '<b>' + formatTehranTime(targetSec) + '</b>' +
          plMsg(l, ' در کانال پست می‌شه.\nبرای حذف یا تغییر، دوباره پیش‌نمایش پست رو باز کن.',
            ' to the channel.\nOpen the post preview again to change or remove it.'),
        parse_mode: 'HTML'
      }, env);
    }
  }

  // Progressive Access deep links launch the Mini App directly; the Mini App
  // enforces server-side guest preview limits (3 tracks/day) and contextual Force Join.
  if (text === '/start open_app') {
    const l = await getUserLang(chatId, env);
    return sendMiniAppLaunchMessage(chatId, l, origin, env);
  }

  if (text === '/room' || /^\/room(?:@\w+)?$/.test(text)) {
    const l = await getUserLang(chatId, env);
    return sendMiniAppLaunchMessage(chatId, l, origin, env, {
      extraParams: { startapp: 'create_room' },
      text: l === 'fa'
        ? '🎧 <b>اتاق زندهٔ Grove</b>\n\nیک اتاق بساز، لینکش رو بفرست برای دوستات و با هم هم‌زمان آهنگ گوش بدید. انتخاب آهنگ می‌تونه فقط دست تو باشه، واگذارش کنی به یک نفر، یا چرخشی نوبتی بچرخه.'
        : '🎧 <b>Grove Live Room</b>\n\nCreate a room, send the link to friends and listen together in sync. You choose who picks: only you, one delegated person, or rotation.',
      btnText: l === 'fa' ? '🎧 ساخت اتاق زنده' : '🎧 Create Live Room'
    });
  }

  if (/^\/start(?:@\w+)?\s+room_([a-zA-Z0-9_-]{8,64})$/i.test(text)) {
    const token = text.match(/^\/start(?:@\w+)?\s+room_([a-zA-Z0-9_-]{8,64})$/i)[1];
    const l = await getUserLang(chatId, env);
    return sendMiniAppLaunchMessage(chatId, l, origin, env, {
      extraParams: { startapp: 'room_' + token },
      text: l === 'fa'
        ? '🎧 برای ورود به اتاق زنده و گوش دادن هم‌زمان با بقیه، دکمه زیر را بزنید:'
        : '🎧 Tap below to join the Live Room and listen together:',
      btnText: l === 'fa' ? '🎧 ورود به اتاق' : '🎧 Join Room'
    });
  }

  if (/^\/start(?:@\w+)?\s+addpl_([a-z0-9_-]{4,64})$/i.test(text)) {
    const addPlId = text.match(/^\/start(?:@\w+)?\s+addpl_([a-z0-9_-]{4,64})$/i)[1];
    const l = await getUserLang(chatId, env);
    return startPlaylistAddMode(chatId, senderId, addPlId, env, l);
  }

  if (/^\/start(?:@\w+)?\s+postpl_([a-z0-9_-]{4,64})$/i.test(text)) {
    const postPlId = text.match(/^\/start(?:@\w+)?\s+postpl_([a-z0-9_-]{4,64})$/i)[1];
    const l = await getUserLang(chatId, env);
    if (!isAdmin) {
      return tgApi('sendMessage', { chat_id: chatId, text: plMsg(l, '⛔️ این بخش فقط مخصوص ادمینه.', '⛔️ Admin-only section.'), parse_mode: 'HTML' }, env);
    }
    const pl = await getOwnedPlaylist(env, postPlId, senderId);
    if (!pl) {
      return tgApi('sendMessage', { chat_id: chatId, text: plMsg(l, '❌ پلی‌لیست پیدا نشد یا مال تو نیست.', '❌ Playlist not found or not yours.'), parse_mode: 'HTML' }, env);
    }
    return sendPlaylistPostPreview(chatId, pl, env, l);
  }

  if (/^\/start(?:@\w+)?\s+playlist_([a-z0-9_-]{4,64})$/i.test(text)) {
    const token = text.match(/^\/start(?:@\w+)?\s+playlist_([a-z0-9_-]{4,64})$/i)[1];
    const l = await getUserLang(chatId, env);
    const pl = await env.MY_DB.prepare("SELECT name FROM playlists WHERE share_token=? AND visibility='public'").bind(token).first();
    const label = pl && pl.name
      ? ('🎶 <b>' + escapeHtml(pl.name) + '</b>\n\n' + (l === 'fa' ? 'برای مشاهده و پخش پلی‌لیست، دکمه زیر را بزنید:' : 'Tap below to open and listen to this public playlist:'))
      : (l === 'fa' ? '🎶 برای مشاهده پلی‌لیست اشتراکی، دکمه زیر را بزنید:' : '🎶 Tap below to open the shared playlist:');
    return sendMiniAppLaunchMessage(chatId, l, origin, env, {
      extraParams: { startapp: 'playlist_' + token, playlist: token },
      text: label,
      btnText: l === 'fa' ? '🎶 باز کردن پلی‌لیست' : '🎶 Open Playlist'
    });
  }

  if (/^\/start(?:@\w+)?\s+dailymix$/i.test(text)) {
    const l = await getUserLang(chatId, env);
    return sendMiniAppLaunchMessage(chatId, l, origin, env, {
      tab: 'dailymix',
      extraParams: { startapp: 'dailymix' },
      text: l === 'fa'
        ? '✨ <b>Grove Daily Mix</b>\n\nمیکس شخصی امروز شما آماده است! برای شنیدن دکمه زیر را بزنید:'
        : '✨ <b>Grove Daily Mix</b>\n\nYour personalized daily mix is ready! Tap below to listen:',
      btnText: l === 'fa' ? '✨ باز کردن Daily Mix' : '✨ Open Daily Mix'
    });
  }

  if (/^\/start(?:@\w+)?\s+mysongs(?:\s|$)/i.test(text)) {
    const l = await getUserLang(chatId, env);
    if (!isAdmin) {
      await cleanupForceJoinMsg(chatId, env);
      await consumeForceJoinPending(chatId, env);
    }
    return sendMySongsUploadPrompt(chatId, senderId, l, env, origin);
  }

  if (/^\/start song_\d+$/i.test(text)) {
    const songId = parseInt(text.split('_')[1], 10);
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    const song = songId > 0
      ? await env.MY_DB.prepare('SELECT rowid AS id, artist, title, channel_msg_id, owner_id FROM songs WHERE rowid=?').bind(songId).first()
      : null;
    // Privacy: a guessable song id must not reveal other users' private or
    // unpublished songs. Channel songs, own songs, and admins only; anything
    // else looks exactly like "not found".
    const canSeeSong = !!song && (Number(song.channel_msg_id) > 0
      || (song.owner_id != null && Number(song.owner_id) === senderId)
      || isAdmin);
    if (!canSeeSong) {
      return tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db }, env);
    }
    return sendMiniAppLaunchMessage(chatId, l, origin, env, {
      songId: song.id,
      extraParams: { startapp: 'song_' + song.id },
      text: '🎵 <b>' + escapeHtml(song.artist) + ' - ' + escapeHtml(song.title) + '</b>\n\n' + (t.player_prompt || '')
    });
  }

  // Members can chat with the bot without channel membership checks;
  // channel membership remains enforced inside the Mini App.
  if (!isAdmin) {
    const l = await getUserLang(chatId, env);
    const t = T[l] || T.fa;
    const labels = welcomeMenuTexts(l);

    if (text === labels.language) return sendLanguageMenu(chatId, env);

    if (text === '/start') {
      const hasLangRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
      if (!hasLangRow || !hasLangRow.lang) return sendLanguageMenu(chatId, env);
      await cleanupForceJoinMsg(chatId, env);
      await consumeForceJoinPending(chatId, env);
      return sendWelcome(chatId, env, origin);
    }

    await cleanupForceJoinMsg(chatId, env);
    await consumeForceJoinPending(chatId, env);

    if (text.startsWith('/start ')) {
      const p = text.split(' ')[1] || '';
      if (p.startsWith('ver_')) {
        return sendVersionsToUser(chatId, p.slice(4), env, l, origin);
      }
      return sendWelcome(chatId, env, origin);
    }
    if (text === t.app_btn) {
      return sendMiniAppLaunchMessage(chatId, l, origin, env);
    }
    if (text === t.my_files || text === '📁 فایل‌های من' || text === '📁 My files' || text === '📁 Мои файлы' || text === '📁 ملفاتي') {
      return sendMiniAppLaunchMessage(chatId, l, origin, env, {
        tab: 'mysongs',
        text: t.my_files_text
      });
    }
    if (text === t.support || text === '✉️ پشتیبانی' || text === '✉️ Support' || text === '✉️ Поддержка' || text === '✉️ الدعم') {
      return tgApi('sendMessage', { chat_id: chatId, text: t.support_text, parse_mode: 'HTML', reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    }
    if (text === t.upload_url || text === '📤 آپلود از لینک' || text === '📤 Upload from URL' || text === '📤 Загрузить по ссылке' || text === '📤 رفع من الرابط') {
      return tgApi('sendMessage', { chat_id: chatId, text: t.upload_instructions, parse_mode: 'HTML', reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    }
    if (text === t.help || text === '❓ راهنما' || text === '❓ Help' || text === '❓ Помощь' || text === '❓ المساعدة') {
      return tgApi('sendMessage', { chat_id: chatId, text: t.help_text, parse_mode: 'HTML', reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    }
    if (text === t.search_btn) {
      if (await searchChoice.maybePromptSearch(chatId, senderId, env)) return;
      return tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    }
    if (text === labels.random || text === '/random') {
      const song = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
      if (!song) return tgApi('sendMessage', { chat_id: chatId, text: t.random_empty, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
      const hasLink = Number(song.channel_msg_id) > 0;
      const songLink = hasLink ? buildChannelLink(song.channel_msg_id) : '';
      const titleText = hasLink
        ? `🎵 <a href="${songLink}"><b>${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>`
        : `🎵 <b>${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b>`;
      const rKb = [];
      if (hasLink) rKb.push([btn(t.link_btn, { url: songLink }, 'primary')]);
      rKb.push([btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]);
      return tgApi('sendAudio', {
        chat_id: chatId, audio: song.file_id,
        caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({ inline_keyboard: rKb }, false)
      }, env);
    }
    else if (text === '/player') {
      if (m.chat.type !== 'private') return tgApi('sendMessage', { chat_id: chatId, text: t.only_private }, env);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: '🎧 <b>Grove Music Player</b>\n\n' + (t.player_prompt || '🎧 برای اجرای پلیر، روی دکمه زیر بزنید:'),
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [[btn(t.app_btn, { web_app: { url: await buildMiniAppUrl(origin, l, chatId, env) } }, 'primary')]]
        }, false)
      }, env);
    } else if (/^\/done(?:@\w+)?$/i.test(text)) {
      return commitMySongsUploadDraft(chatId, senderId, l, env, origin);
    } else if (/^\/cancel(?:@\w+)?$/i.test(text)) {
      const activeSt = await getState(chatId, env);
      if (activeSt && activeSt.state_type === 'mysongs_upload') {
        await clearState(chatId, env);
        return tgApi('sendMessage', { chat_id: chatId, text: t.mysongs_cancelled, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
      }
      return;
    } else if (/^\/(?:setgener|setgenre|autogenre)(?:@\w+)?(?:\s|$)/i.test(text)) {
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: l === 'fa'
          ? '⛔️ دستور <code>/setgener</code> فقط مخصوص ادمین‌های ربات است.'
          : '⛔️ The <code>/setgener</code> command is restricted to bot admins only.',
        parse_mode: 'HTML'
      }, env);
    } else if (/^\/(?:stats|state)(?:@\w+)?(?:\s|$)/i.test(text)) {
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: t.stats_admin_only,
        parse_mode: 'HTML'
      }, env);
    } else if (text.startsWith('/')) return;
    else {
      if (await searchChoice.maybeInterceptText(m, origin, env, false)) return;
      return performSearch(chatId, text, env, t, l, origin, m.chat.type === 'private', senderId);
    }
  }

  const st = await getState(chatId, env);
  if (st && st.state_type === 'waiting_for_song_for_video') {
    let payloadData = { fileId: '' };
    try { payloadData = JSON.parse(st.payload); } catch(e) { payloadData.fileId = st.payload; }
    const fileId = payloadData.fileId;
    
    let song = null;
    let targetMsgId = null;
    let postLink = 'https://t.me/' + CHANNEL_USERNAME;
    
    if (text.includes('t.me/')) {
      const mMatch = text.match(/\/(\d+)\/?$/);
      if (mMatch) {
        targetMsgId = parseInt(mMatch[1]);
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs WHERE channel_msg_id = ? LIMIT 1').bind(targetMsgId).first();
      }
      postLink = text.trim();
    }

    if (!song) {
      if (text.includes('t.me/') || text.length < 3) {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
      } else {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs WHERE lower(title) LIKE ? OR lower(artist) LIKE ? LIMIT 1').bind('%' + text.toLowerCase() + '%', '%' + text.toLowerCase() + '%').first();
        if (!song) {
          song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
        }
      }
    }

    if (!song) {
      song = { artist: 'Various Artists', title: 'Music Edit' };
    }

    await clearState(chatId, env);

    const videoCaption = `<blockquote>#edit</blockquote>\n🎵 <a href="${postLink}"><b>Music | ${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
    const postData = { isVideo: true, fileId, artist: song.artist, title: song.title, caption: videoCaption, origin, targetMsgId, rowId: (song && song.id) ? Number(song.id) : null };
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
  const send = async (txt, kb) => tgApi('sendMessage', {
    chat_id: chatId,
    text: txt,
    parse_mode: 'HTML',
    reply_markup: kb || (m.chat.type === 'private' ? await welcomeKeyboard(l, origin, chatId, env) : undefined)
  }, env);

  if (st && st.state_type === 'waiting_for_channel_link') {
    let linkState = {};
    try { linkState = JSON.parse(st.payload || '{}'); } catch (e) {}
    if (text === '/cancel' || text === '/done' || text === t.cancel) {
      await clearState(chatId, env);
      return send(t.link_cancelled);
    }
    const cleaned = text.trim();
    const linkMatch = cleaned.match(/(?:t\.me\/(?:c\/\d+\/)?[^/\s]+\/)(\d+)(?:\?.*)?$/i) || cleaned.match(/^(\d+)$/);
    const msgId = linkMatch ? parseInt(linkMatch[1], 10) : 0;
    if (!Number.isFinite(msgId) || msgId <= 0) {
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: t.invalid_link_format,
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [[btn(t.cancel, { callback_data: 'cancel_chglink' }, 'danger')]]
        }, false)
      }, env);
    }
    const targetRowId = Number(linkState.rowid);
    const songRow = targetRowId ? await env.MY_DB.prepare('SELECT rowid AS id, artist, title FROM songs WHERE rowid=?').bind(targetRowId).first() : null;
    if (!songRow) {
      await clearState(chatId, env);
      return send(t.song_not_found_db);
    }
    await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId, songRow.id).run();
    await clearState(chatId, env);
    const labelStr = escapeHtml(songRow.artist) + ' - ' + escapeHtml(songRow.title);
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: t.link_updated.replace('{song}', labelStr),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.link_btn, { url: buildChannelLink(msgId) }, 'primary')]]
      }, false)
    }, env);
    return;
  }

  if (st && st.state_type === 'waiting_for_dup_edit') {
    const tD = dupSongText(l);
    if (text === '/cancel' || text === '/done' || text === t.cancel) {
      await clearState(chatId, env);
      return send(tD.cancelled);
    }
    let stData = {};
    try { stData = JSON.parse(st.payload || '{}'); } catch (e) {}
    const rowId = Number(stData.rowid);
    let existing = null;
    try { existing = rowId ? await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowId).first() : null; } catch (e) {}
    if (!existing) {
      await clearState(chatId, env);
      return send(t.song_not_found_db || 'Song not found.');
    }
    const cleaned = text.replace(/^\/settitle\s+/i, '').trim();
    if (!cleaned || cleaned.length > 200) return send(tD.edit_prompt);
    const sepMatch = cleaned.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
    let newArtist = existing.artist || 'Unknown Artist';
    let newTitle = cleaned;
    if (sepMatch && sepMatch[1].trim() && sepMatch[2].trim()) {
      newArtist = sepMatch[1].trim();
      newTitle = sepMatch[2].trim();
    }
    const oldKey = getSongKey(existing.artist || '', existing.title || '');
    const newKey = getSongKey(newArtist, newTitle);
    await env.MY_DB.prepare('UPDATE songs SET artist=?, title=? WHERE rowid=?').bind(newArtist, newTitle, Number(existing.id)).run();
    if (oldKey && newKey && oldKey !== newKey) {
      try { await env.MY_DB.prepare('UPDATE versions SET song_key=? WHERE song_key=?').bind(newKey, oldKey).run(); } catch (e) {}
      try {
        await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
          .bind(String(Date.now())).run();
      } catch (e) {}
    }
    if (Number(existing.channel_msg_id) > 0) await syncChannelVersionButton(newKey, env);
    await clearState(chatId, env);
    return send(tD.edit_done + '\n<b>' + escapeHtml(newArtist) + ' - ' + escapeHtml(newTitle) + '</b>');
  }

  if (st && st.state_type === 'waiting_for_dup_genre') {
    const tD = dupSongText(l);
    if (text === '/cancel' || text === '/done' || text === t.cancel) {
      await clearState(chatId, env);
      return send(tD.cancelled);
    }
    let stData = {};
    try { stData = JSON.parse(st.payload || '{}'); } catch (e) {}
    const rowId = Number(stData.rowid);
    let existing = null;
    try { existing = rowId ? await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE rowid=?').bind(rowId).first() : null; } catch (e) {}
    if (!existing) {
      await clearState(chatId, env);
      return send(t.song_not_found_db || 'Song not found.');
    }
    const newGenre = text.replace(/^\/setgenre\s+/i, '').trim().slice(0, 80);
    if (!newGenre) return send(tD.genre_prompt);
    await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(newGenre, rowId).run();
    try {
      await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
        .bind(String(Date.now())).run();
    } catch (e) {}
    await clearState(chatId, env);
    return send(tD.genre_done + ' <b>' + escapeHtml(newGenre) + '</b>');
  }

  if (text.includes('t.me/') && text.match(/\/(\d+)$/)) {
    const mMatch = text.match(/\/(\d+)$/);
    if (mMatch) {
      const msgId = parseInt(mMatch[1]);
      let song = await env.MY_DB.prepare('SELECT file_id, artist, title FROM songs WHERE channel_msg_id = ? LIMIT 1').bind(msgId).first();
      if (!song) {
        song = await env.MY_DB.prepare('SELECT rowid AS id, file_id, artist, title FROM songs ORDER BY rowid DESC LIMIT 1').first();
        if (song) {
          await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE file_id=?').bind(msgId, song.file_id).run();
        }
      }
      if (song) {
        await clearState(chatId, env);
        
        const pendingRow = await env.MY_DB.prepare('SELECT post_id, data FROM pending_posts ORDER BY rowid DESC LIMIT 1').first();
        if (pendingRow) {
          const pData = JSON.parse(pendingRow.data);
          pData.targetMsgId = msgId;
          
          const postLink = text.trim();
          if (pData.isVideo) {
             pData.caption = `<blockquote>#edit</blockquote>\n🎵 <a href="${postLink}"><b>Music | ${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
          } else {
             if (pData.caption1) {
                const titleRegex = /(🎵 Title:\s*)<b><u>(.*?)<\/u><\/b>/;
                pData.caption1 = pData.caption1.replace(titleRegex, `$1<a href="${postLink}"><b><u>$2</u></b></a>`);
             }
          }
          
          await env.MY_DB.prepare('UPDATE pending_posts SET data=? WHERE post_id=?').bind(JSON.stringify(pData), pendingRow.post_id).run();
        }

        try {
          const customCaption = `<blockquote>#edit</blockquote>\n🎵 <a href="${text.trim()}"><b>Music | ${escapeHtml(song.artist)} - ${escapeHtml(song.title)}</b></a>\n\n🖤 @${CHANNEL_USERNAME}`;
          await tgApi('editMessageCaption', {
            chat_id: CHANNEL_ID,
            message_id: msgId,
            caption: customCaption,
            parse_mode: 'HTML'
          }, env);
        } catch (e) {}
        
        return send(t.video_success.replace('{song}', escapeHtml(song.artist) + ' - ' + escapeHtml(song.title)));
      }
    }
  }

  if (text === '/start' || text.startsWith('/start ')) {
    const p = text.split(' ')[1] || '';
    if (p.startsWith('ver_')) {
      const key = p.slice(4);
      return sendVersionsToUser(chatId, key, env, l, origin);
    }
    
    const hasLangRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
    if (!hasLangRow || !hasLangRow.lang) {
      return sendLanguageMenu(chatId, env);
    }
    return sendWelcome(chatId, env, origin);
  }

  // Main menu buttons are ReplyKeyboard messages, so route their text here.
  const menuLabels = welcomeMenuTexts(l);
  if (text === t.app_btn) {
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: '🎧 <b>Grove Music Player</b>\n\n' + (t.player_prompt || '🎧 برای اجرای پلیر، روی دکمه زیر بزنید:'),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.app_btn, { web_app: { url: await buildMiniAppUrl(origin, l, chatId, env) } }, 'primary')]]
      }, false)
    }, env);
  }
  if (text === t.search_btn) {
    if (await searchChoice.maybePromptSearch(chatId, senderId, env)) return;
    return send(t.search_prompt);
  }
  if (text === menuLabels.random) {
    return handleTextCommand({ ...m, text: '/random' }, origin, env);
  }
  if (text === menuLabels.language) {
    return sendLanguageMenu(chatId, env);
  }

  if (text === '/player') {
    if (m.chat.type !== 'private') return send(t.only_private);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: '🎧 <b>Grove Music Player</b>\n\n' + (t.player_prompt || '🎧 برای اجرای پلیر، روی دکمه زیر بزنید:'),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [
          [btn(t.app_btn, { web_app: { url: await buildMiniAppUrl(origin, l, chatId, env) } }, 'primary')]
        ]
      }, false)
    }, env);
  }

  if (/^\/(?:stats|state)(?:@\w+)?(?:\s|$)/i.test(text)) {
    if (!isAdmin) {
      return send(t.stats_admin_only);
    }
    const stats = await collectBotStats(env);
    const statsMsg = formatStatsMessage(stats, t, l);
    const statsKb = sanitizeKeyboard({
      inline_keyboard: [[btn(t.failed_songs_btn, { callback_data: 'failed_songs-0' }, 'danger')]]
    }, false);
    return send(statsMsg, statsKb);
  }

  if (/^\/post(?:@\w+)?(?:\s|$)/i.test(text)) {
    if (!isAdmin) {
      return send('⛔️ دستور <code>/post</code> فقط مخصوص ادمین‌های ربات است.');
    }
    const isPreview = /\bpreview\b/i.test(text);
    const targetChat = isPreview ? chatId : CHANNEL_ID;

    const promoCaption = `🎧 موسیقی، فقط چند لمس باهات فاصله داره!

با مینی‌اپ GroveMusic،
آهنگ‌های موردعلاقه‌ات رو پیدا کن، گوش بده و پلی‌لیست خودت رو بساز.

<blockquote>✨ Lyrics & Subtitles | Daily Mix | Equalizer</blockquote>

 یک تجربه موسیقی متفاوت،  داخل تلگرام

👇 همین حالا وارد دنیای موسیقی شو!

<a href="https://t.me/Grovemusicbot">@Grovemusicbot</a>
<a href="https://t.me/Grove_street_music">Channel</a>`;

    const promoKeyboard = sanitizeKeyboard({
      inline_keyboard: [
        [btn('🟣 Mini Player', { url: MINI_LINK })]
      ]
    }, !isPreview);

    try {
      const cachedFileIdRow = await env.MY_DB.prepare("SELECT value FROM settings WHERE key='promo_photo_file_id'").first();
      let sent = null;
      if (cachedFileIdRow && cachedFileIdRow.value) {
        try {
          sent = await tgApi('sendPhoto', {
            chat_id: targetChat,
            photo: cachedFileIdRow.value,
            caption: promoCaption,
            parse_mode: 'HTML',
            reply_markup: promoKeyboard
          }, env);
        } catch (cacheErr) {
          console.warn('Cached promo photo send failed, falling back to upload:', cacheErr && cacheErr.message ? cacheErr.message : cacheErr);
        }
      }

      if (!sent) {
        const imgBytes = getPromoImageUint8Array();
        const blob = new Blob([imgBytes], { type: 'image/jpeg' });
        const fields = {
          chat_id: targetChat,
          caption: promoCaption,
          parse_mode: 'HTML',
          reply_markup: JSON.stringify(promoKeyboard)
        };
        sent = await tgApiForm('sendPhoto', fields, 'photo', blob, 'grove_promo.jpg', env);
        if (sent && sent.result && Array.isArray(sent.result.photo) && sent.result.photo.length > 0) {
          const largestPhoto = sent.result.photo[sent.result.photo.length - 1];
          if (largestPhoto && largestPhoto.file_id) {
            await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('promo_photo_file_id',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(largestPhoto.file_id).run();
          }
        }
      }

      if (isPreview) {
        return send('✅ <b>پیش‌نمایش پست برای شما ارسال شد.</b>\nبرای انتشار رسمی در کانال، دستور <code>/post</code> را بدون کلمه preview ارسال کنید.');
      } else {
        return send(`✅ <b>پست معرفی با موفقیت به کانال رسمی (${CHANNEL_ID}) ارسال شد!</b>`);
      }
    } catch (err) {
      return send(`⚠️ <b>خطا در ارسال پست:</b>\n<code>${escapeHtml(err && err.message ? err.message : 'Unknown error')}</code>`);
    }
  }

  if (/^\/reply(?:@\w+)?(?:\s|_|$)/i.test(text)) {
    if (!isAdmin) {
      return send('⛔️ دستور <code>/reply</code> فقط مخصوص ادمین‌های ربات است.');
    }
    const match = text.match(/^\/reply(?:@\w+)?(?:\s+|_)([0-9]+)\s+([\s\S]+)$/i);
    if (!match) {
      return send('⚠️ <b>نحوه استفاده از دستور پاسخ:</b>\n<code>/reply [User_ID] [متن پیام]</code>\n\nمثال:\n<code>/reply 12345678 سلام، مشکل شما بررسی و رفع شد.</code>\n\n<i>نکته: همچنین می‌توانید مستقیماً روی پیام ارسالی کاربر ریپلای (Reply) کنید.</i>');
    }
    const targetUserId = Number(match[1]);
    const replyBody = match[2].trim();
    try {
      await tgApi('sendMessage', {
        chat_id: targetUserId,
        text: `💬 <b>پاسخ پشتیبانی Grove Music:</b>\n\n${escapeHtml(replyBody)}`,
        parse_mode: 'HTML'
      }, env);
      return send(`✅ <b>پاسخ شما با موفقیت برای کاربر (<code>${targetUserId}</code>) ارسال شد.</b>`);
    } catch (err) {
      return send(`⚠️ <b>خطا در ارسال پیام به کاربر (<code>${targetUserId}</code>):</b>\n<code>${escapeHtml(err && err.message ? err.message : 'Unknown error')}</code>`);
    }
  }

  if (text === '/random') {
    const s = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return send(t.random_empty);
    const hasLink = Number(s.channel_msg_id) > 0;
    const songLink = hasLink ? buildChannelLink(s.channel_msg_id) : '';
    const titleText = hasLink
      ? `🎵 <a href="${songLink}"><b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b></a>`
      : `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`;
    const rKb = [];
    if (hasLink) rKb.push([btn(t.link_btn, { url: songLink }, 'primary')]);
    if (isAdmin && s.id) rKb.push([btn(hasLink ? t.change_link_btn : t.add_link_btn, { callback_data: 'chglink-' + s.id }, 'primary')]);
    rKb.push([btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]);
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: rKb }, false)
    }, env);
  }

  if (/^\/(?:postplaylist|postplalist|postpl)(?:@\w+)?(?:\s|$)/i.test(text)) {
    if (!isAdmin) {
      return send(plMsg(l, '⛔️ دستور <code>/postplaylist</code> فقط مخصوص ادمینه.',
        '⛔️ <code>/postplaylist</code> is admin-only.'));
    }
    const arg = text.replace(/^\/(?:postplaylist|postplalist|postpl)(?:@\w+)?\s*/i, '').trim();
    if (arg) {
      const pl = await getOwnedPlaylist(env, arg, senderId);
      if (!pl) return send(plMsg(l, '❌ پلی‌لیست پیدا نشد یا مال تو نیست.',
        '❌ Playlist not found or not yours.'));
      return sendPlaylistPostPreview(chatId, pl, env, l);
    }
    const res = await env.MY_DB.prepare(
      'SELECT p.*, (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id) AS track_count ' +
      'FROM playlists p WHERE p.owner_id=? ORDER BY p.updated_at DESC LIMIT 15'
    ).bind(String(senderId)).all();
    const rows = ((res && res.results) || []).map((pl) => [btn(
      (Number(pl.channel_msg_id) > 0 ? '📌 ' : '') + String(pl.name || 'Playlist').slice(0, 40) +
      ' • ' + (Number(pl.track_count) || 0) + ' 🎵 ' + (pl.visibility === 'public' ? '🌐' : '🔒'),
      { callback_data: 'plpost-' + pl.id }, 'primary')]);
    if (!rows.length) {
      return send(plMsg(l, 'پلی‌لیستی نداری؛ اول توی مینی‌اپ بسازش.',
        'You have no playlists yet; create one in the Mini App first.'));
    }
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, '📤 کدوم پلی‌لیست توی کانال پست بشه؟', '📤 Which playlist should be posted to the channel?'),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false)
    }, env);
  }

  if (/^\/(?:addplaylist|addplalist|addpl)(?:@\w+)?(?:\s|$)/i.test(text)) {
    if (!isAdmin) {
      return send(plMsg(l, '⛔️ این دستور فقط مخصوص ادمینه.', '⛔️ Admin-only command.'));
    }
    const res = await env.MY_DB.prepare(
      'SELECT p.*, (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id) AS track_count ' +
      'FROM playlists p WHERE p.owner_id=? ORDER BY p.updated_at DESC LIMIT 15'
    ).bind(String(senderId)).all();
    const rows = ((res && res.results) || []).map((pl) => [btn(
      '📁 ' + String(pl.name || 'Playlist').slice(0, 40) + ' • ' + (Number(pl.track_count) || 0) + ' 🎵',
      { callback_data: 'pladd-' + pl.id }, 'primary')]);
    if (!rows.length) {
      return send(plMsg(l, 'پلی‌لیستی نداری؛ اول توی مینی‌اپ بسازش.',
        'You have no playlists yet; create one in the Mini App first.'));
    }
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: plMsg(l, '📁 آهنگ با فایل به کدوم پلی‌لیست اضافه بشه؟',
        '📁 Add tracks by file to which playlist?'),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: rows }, false)
    }, env);
  }

  if (/^\/updatebuttons(?:@\w+)?(?:\s+(stop|restart|status))?$/i.test(text) && isAdmin) {
    const action = (text.trim().split(/\s+/)[1] || 'status').toLowerCase();
    if (action === 'restart') {
      await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind(CHANNEL_BUTTON_JOB_KEY).run();
      const job = await processChannelButtonUpdate(env);
      return send('🔄 به‌روزرسانی دکمه‌های کانال از اول شروع شد. پیشرفت: ' + job.processed + '/' + job.total);
    }
    if (action === 'stop') {
      const job = await readChannelButtonJob(env);
      if (job) { job.status = 'stopped'; await saveChannelButtonJob(env, job); }
      return send('⏸ به‌روزرسانی دکمه‌های کانال متوقف شد. با /updatebuttons restart از اول شروع می‌شود.');
    }
    const job = await readChannelButtonJob(env);
    if (!job) return send('⏳ به‌روزرسانی دکمه‌های کانال هنوز شروع نشده؛ با تیک بعدی کرون خودکار شروع می‌شود.');
    return send('🟣 وضعیت دکمه و کپشن کانال: ' + job.status + '\nپیشرفت: ' + job.processed + '/' + (job.total == null ? '?' : job.total) + '\nبه‌روزشده: ' + job.updated + ' | کاور: ' + (job.coverUpdated || 0) + ' | بدون تغییر: ' + job.unchanged + ' | ناموفق: ' + job.failed + (job.lastError ? '\nآخرین خطا: ' + escapeHtml(job.lastError) : ''));
  }

  if (text === '/bulkfix' && isAdmin) {
    await setState(chatId, 'bulkfix', '', env);
    return send(t.bulkfix);
  }

  if (text === '/import' && isAdmin) {
    await setState(chatId, 'import', '', env);
    return send(t.import_prompt);
  }

  if (/^\/done(?:@\w+)?$/i.test(text) && isAdmin) {
    const activeState = await getState(chatId, env);
    if (activeState && activeState.state_type === 'playlist_add') {
      return finishPlaylistAdd(chatId, senderId, env, l);
    }
    if (activeState && activeState.state_type === 'mysongs_upload') {
      return commitMySongsUploadDraft(chatId, senderId, l, env, origin);
    }
    const wasAddingVersions = activeState && activeState.state_type === 'version';
    await clearState(chatId, env);
    if (wasAddingVersions) return send('✅ حالت افزودن ورژن پایان یافت.');
    return send(t.done);
  }

  if (/^\/cancel(?:@\w+)?$/i.test(text) && isAdmin) {
    const activeState = await getState(chatId, env);
    if (activeState && activeState.state_type === 'playlist_add') {
      await clearState(chatId, env);
      return send(plMsg(l, '❌ حالت افزودن به پلی‌لیست لغو شد.', '❌ Add-to-playlist mode cancelled.'));
    }
    if (activeState && activeState.state_type === 'mysongs_upload') {
      await clearState(chatId, env);
      return send(t.mysongs_cancelled);
    }
  }

  if ((text.startsWith('/featureplaylist ') || text.startsWith('/unfeatureplaylist ')) && isAdmin) {
    const featuredFlag = text.startsWith('/featureplaylist ') ? 1 : 0;
    const targetKey = text.split(/\s+/).slice(1).join(' ').trim();
    if (!targetKey) return send('Usage: /featureplaylist <playlist_id|share_token>');
    const pl = await env.MY_DB.prepare(
      "SELECT id, name, visibility FROM playlists WHERE id=? OR share_token=?"
    ).bind(targetKey, targetKey).first();
    if (!pl) return send('❌ Playlist not found.');
    if (featuredFlag === 1 && pl.visibility !== 'public') {
      return send('⚠️ Only public playlists can be featured.');
    }
    await env.MY_DB.prepare('UPDATE playlists SET is_featured=? WHERE id=?').bind(featuredFlag, pl.id).run();
    return send((featuredFlag ? '⭐ Featured: ' : '➖ Unfeatured: ') + escapeHtml(pl.name || pl.id));
  }

  if (text.startsWith('/addlink ') && isAdmin) {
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

  if (
    /^\/(?:setgener|setgenre|autogenre)(?:@\w+)?(?:\s|$)/i.test(text)
  ) {
    if (!isAdmin) {
      return send(
        l === 'fa'
          ? '⛔️ دستور <code>/setgener</code> فقط مخصوص ادمین‌های ربات است.'
          : '⛔️ Admin-only command.'
      );
    }
    if (text.includes('|')) {
      const raw = text.replace(/^\/(?:setgenre|setgener)(?:@\w+)?\s*/i, '').trim();
      const parts = raw.split('|').map(s => s.trim());
      if (parts.length < 2) return send(t.usage_setgenre);
      const target = parts[0], g = parts[1];
      if (target.startsWith('#')) {
        const rowid = parseInt(target.slice(1));
        await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(g, rowid).run();
        await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(Date.now())).run();
        return send(`✅ #${rowid} genre set to: ${g}`);
      }
      await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE lower(title)=lower(?) OR lower(artist)=lower(?)').bind(g, target, target).run();
      await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('genres_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(Date.now())).run();
      return send(`✅ Genre updated to: ${g}`);
    }
    if (/^\/(?:setgener|setgenre|autogenre)(?:@\w+)?\s+recheck(?:\s|$)/i.test(text)) {
      await env.MY_DB.prepare(
        `DELETE FROM autogenre_jobs WHERE song_rowid IN (SELECT rowid FROM songs WHERE ${UNCLASSIFIED_GENRE_SQL})`
      ).run();
    }
    return runAutoGenreClassification(chatId, env, l, { origin, ctx, actorId: senderId });
  }

  if (text === '/purge' && isAdmin) {
    const { results } = await env.MY_DB.prepare('SELECT file_id, title, artist, channel_msg_id FROM songs').all();
    if (!results || results.length === 0) return send('❌ هیچ آهنگی در دیتابیس نیست.');
    const groups = {};
    for (const s of results) {
      const key = (String(s.artist || '').trim() + ' - ' + String(s.title || '').trim()).toLowerCase();
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    }
    let deletedCount = 0;
    for (const [key, list] of Object.entries(groups)) {
      if (list.length <= 1) continue;
      list.sort((a, b) => {
        const aHasLink = Number(a.channel_msg_id) > 0 ? 1 : 0;
        const bHasLink = Number(b.channel_msg_id) > 0 ? 1 : 0;
        if (aHasLink !== bHasLink) return bHasLink - aHasLink;
        return 0;
      });
      for (let i = 1; i < list.length; i++) {
        const item = list[i];
        const itemHasLink = Number(item.channel_msg_id) > 0;
        if (!itemHasLink) {
          await env.MY_DB.prepare('DELETE FROM songs WHERE file_id=?').bind(item.file_id).run();
          const sk = getSongKey(item.artist, item.title);
          await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(sk).run();
          deletedCount++;
        }
      }
    }
    return send(`✅ پاکسازی آهنگ‌های تکراری فاقد لینک انجام شد.\nتعداد <b>${deletedCount}</b> آهنگ تکراری پاک شدند.`);
  }

  if (text === '/delete' && isAdmin) {
    const reply = m.reply_to_message;
    if (!reply) return send('⚠️ لطفاً این دستور را روی پیام آهنگ یا ربات ریپلای کنید.');
    let songToDelete = null;
    if (reply.audio && reply.audio.file_id) {
      songToDelete = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id=?').bind(reply.audio.file_id).first();
    }
    if (!songToDelete && reply.message_id) {
      songToDelete = await env.MY_DB.prepare('SELECT * FROM songs WHERE channel_msg_id=?').bind(reply.message_id).first();
    }
    if (!songToDelete && (reply.text || reply.caption)) {
      const txt = (reply.text || reply.caption || '').toLowerCase();
      const allS = await env.MY_DB.prepare('SELECT * FROM songs').all();
      songToDelete = (allS.results || []).find(s => txt.includes(s.title.toLowerCase()) || txt.includes(s.artist.toLowerCase()));
    }
    if (!songToDelete) {
      return send('❌ آهنگ مربوط به پیام ریپلای‌شده در دیتابیس پیدا نشد.');
    }
    await env.MY_DB.prepare('DELETE FROM songs WHERE file_id=?').bind(songToDelete.file_id).run();
    const sk = getSongKey(songToDelete.artist, songToDelete.title);
    await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(sk).run();
    try {
      await tgApi('deleteMessage', { chat_id: chatId, message_id: reply.message_id }, env);
    } catch (e) {}
    return send(`✅ آهنگ <b>${escapeHtml(songToDelete.artist)} - ${escapeHtml(songToDelete.title)}</b> با موفقیت کامل از دیتابیس حذف شد.`);
  }

  if (await searchChoice.maybeInterceptText(m, origin, env, isAdmin)) return;
  return performSearch(chatId, text, env, t, l, origin, m.chat.type === 'private', senderId);
}

/**
 * @param {any} cq
 * @param {string} origin
 * @param {any} env
 * @param {any} [ctx]
 */
async function handleCallbackQuery(cq, origin, env, ctx = null) {
  const id = cq.id, data = cq.data || '';
  const actorId = cq.from.id;
  // Inline-message callbacks carry inline_message_id and NO message;
  // accessing cq.message here crashed before sc: routing (Download /
  // View buttons on via messages silently did nothing).
  if (data.startsWith('sc:')) {
    return searchChoice.handleCallback(cq, origin, env, ctx);
  }
  const chatId = (cq.message && cq.message.chat && cq.message.chat.id) || actorId;
  const msgId = cq.message ? cq.message.message_id : null;
  const isAdminActor = isAdminUser(actorId);
  const l = await getUserLang(chatId, env);
  const t = T[l] || T.fa;
  const ack = (txt, alert = false) => tgApi('answerCallbackQuery', { callback_query_id: id, text: txt, show_alert: alert }, env);

  if (data.startsWith('autogenre_') && !isAdminActor) {
    return ack(l === 'fa' ? '⛔️ این بخش فقط مخصوص ادمین‌های ربات است.' : '⛔️ Admin-only action.', true);
  }

  // Only these callback actions are public. Every other callback (publishing,
  // importing, version management, database tools, etc.) is admin-only.
  const publicCallback = data.startsWith('setlang_') ||
    data === 'check_join' || data === 'welcome_lang' || data === 'start_search' ||
    data === 'welcome_random' || data === 'mysongs_save' || data === 'mysongs_cancel' ||
    data.startsWith('find-') || data.startsWith('get-');
  if (!isAdminActor && !publicCallback) return ack();

  if (data.startsWith('setlang_')) {
    const n = data.slice(8);
    await setUserLang(chatId, n, env);
    await ack(T[n].lang_changed);
    await cleanupForceJoinMsg(chatId, env);
    return deliverPendingOrWelcome(chatId, actorId, n, origin, env);
  }

  if (data === 'check_join') {
    if (!isAdminActor && !(await checkMembership(actorId, env))) {
      await ack(t.not_joined, true);
      return;
    }
    await ack(t.joined);
    await cleanupForceJoinMsg(chatId, env, msgId);
    return deliverPendingOrWelcome(chatId, actorId, l, origin, env);
  }

  if (data === 'welcome_lang') {
    await ack();
    return sendLanguageMenu(chatId, env);
  }

  if (!isAdminActor) {
    await cleanupForceJoinMsg(chatId, env);
  }

  if (data === 'mysongs_cancel') {
    await clearState(chatId, env);
    await ack(t.cancel);
    try {
      await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
    } catch (e) {}
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.mysongs_cancelled,
      parse_mode: 'HTML',
      reply_markup: await welcomeKeyboard(l, origin, chatId, env)
    }, env);
  }

  if (data === 'mysongs_save') {
    await ack();
    try {
      await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
    } catch (e) {}
    return commitMySongsUploadDraft(chatId, actorId, l, env, origin);
  }

  if (data === 'autogenre_batch' && isAdminActor) {
    await ack('⚡ در حال ادامه موج بعدی...');
    return runAutoGenreClassification(chatId, env, l, { messageId: msgId, origin, ctx, actorId, resumeOnly: true, forceTakeover: true });
  }

  if (data === 'autogenre_stop' && isAdminActor) {
    await ack('⏹ در حال توقف و صدور گزارش نهایی...');
    const activeJob = await getActiveAutoGenreJob(env);
    if (activeJob) {
      activeJob.stopRequested = true;
      if (activeJob.status !== 'running') {
        activeJob.status = 'stopped_user';
        activeJob.stopReason = 'admin_stopped';
        activeJob.updatedAt = Date.now();
        activeJob.remainingAfter = await countRemainingAutoGenreTracks(env);
        await saveActiveAutoGenreJob(env, activeJob);
        const qInfo = await getAutoGenreDailyUsage(env);
        const effFa = (activeJob.lang || l || 'fa') === 'fa';
        await editAutoGenreStatusMessage(
          activeJob.chatId || chatId,
          activeJob.messageId || msgId,
          buildAutoGenreStatusHtml(activeJob, qInfo, effFa),
          undefined,
          env
        );
      } else {
        await saveActiveAutoGenreJob(env, activeJob);
      }
    }
    return;
  }

  if (data === 'start_search') {
    await ack();
    if (await searchChoice.maybePromptSearch(chatId, actorId, env)) return;
    return tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
  }

  if (data === 'welcome_random') {
    await ack();
    const s = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE channel_msg_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
    if (!s) return tgApi('sendMessage', { chat_id: chatId, text: t.random_empty, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    const hasLink = Number(s.channel_msg_id) > 0;
    const songLink = hasLink ? buildChannelLink(s.channel_msg_id) : '';
    const titleText = hasLink
      ? `🎵 <a href="${songLink}"><b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b></a>`
      : `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`;
    const rKb = [];
    if (hasLink) rKb.push([btn(t.link_btn, { url: songLink }, 'primary')]);
    if (isAdminActor && s.id) rKb.push([btn(hasLink ? t.change_link_btn : t.add_link_btn, { callback_data: 'chglink-' + s.id }, 'primary')]);
    rKb.push([btn('🎲 ' + (l === 'fa' ? 'یکی دیگه' : 'Next'), { callback_data: 'welcome_random' }, 'success')]);
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption: titleText + '\n\n🖤 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>',
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: rKb }, false)
    }, env);
  }

  if (data.startsWith('find-')) {
    const rowid = parseInt(data.slice(5), 10);
    const s = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowid).first();
    await ack();
    // Same privacy rule as search: channel songs, own songs, and admins only.
    const canSeeSong = !!s && (Number(s.channel_msg_id) > 0
      || (s.owner_id != null && Number(s.owner_id) === Number(actorId))
      || isAdminActor);
    if (!canSeeSong) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    const isUserSong = String(s.source || '').toLowerCase() === 'user';
    const hasLink = !isUserSong && Number(s.channel_msg_id) > 0;
    const kb = [];
    if (hasLink) kb.push([btn(t.link_btn, { url: buildChannelLink(s.channel_msg_id) }, 'primary')]);
    if (isAdminActor && !isUserSong) {
      kb.push([btn(hasLink ? t.change_link_btn : t.add_link_btn, { callback_data: 'chglink-' + s.id }, 'primary')]);
    }
    kb.push([btn(t.app_btn, { web_app: { url: await buildMiniAppUrl(origin, l, chatId, env, s.id) } }, 'primary')]);
    const caption = isUserSong
      ? `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`
      : `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>\n\n🖤 <a href="https://t.me/${CHANNEL_USERNAME}">${CHANNEL_ID}</a>`;
    return tgApi('sendAudio', {
      chat_id: chatId,
      audio: s.file_id,
      caption,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: kb }, false)
    }, env);
  }

  if (data === 'cancel_chglink') {
    await clearState(chatId, env);
    await ack(t.cancel);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.link_cancelled,
      parse_mode: 'HTML',
      reply_markup: await welcomeKeyboard(l, origin, chatId, env)
    }, env);
  }

  if (data.startsWith('chglink-')) {
    const rowid = parseInt(data.slice(8), 10);
    const s = Number.isFinite(rowid) && rowid > 0
      ? await env.MY_DB.prepare('SELECT rowid AS id, artist, title FROM songs WHERE rowid=?').bind(rowid).first()
      : null;
    await ack();
    if (!s) {
      return tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db, reply_markup: await welcomeKeyboard(l, origin, chatId, env) }, env);
    }
    await setState(chatId, 'waiting_for_channel_link', JSON.stringify({ rowid: s.id, msgId }), env);
    const songLabel = escapeHtml(s.artist) + ' - ' + escapeHtml(s.title);
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: t.ask_channel_link.replace('{song}', songLabel),
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({
        inline_keyboard: [[btn(t.cancel, { callback_data: 'cancel_chglink' }, 'danger')]]
      }, false)
    }, env);
  }

  if (data.startsWith('failed_songs-')) {
    const offset = Math.max(0, parseInt(data.slice(13), 10) || 0);
    const BATCH = 10;
    const countRow = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE channel_msg_id IS NULL OR channel_msg_id <= 0').first();
    const totalUnlinked = Number(countRow && countRow.c) || 0;
    await ack();
    if (totalUnlinked === 0) {
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: t.no_failed_songs,
        parse_mode: 'HTML',
        reply_markup: await welcomeKeyboard(l, origin, chatId, env)
      }, env);
    }
    const { results } = await env.MY_DB.prepare(
      'SELECT rowid AS id, file_id, title, artist, channel_msg_id FROM songs WHERE channel_msg_id IS NULL OR channel_msg_id <= 0 ORDER BY rowid DESC LIMIT ? OFFSET ?'
    ).bind(BATCH, offset).all();
    const list = results || [];
    if (offset === 0) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: t.failed_songs_header.replace('{n}', String(totalUnlinked)),
        parse_mode: 'HTML'
      }, env);
    }
    for (const s of list) {
      await tgApi('sendAudio', {
        chat_id: chatId,
        audio: s.file_id,
        caption: `🎵 <b>${escapeHtml(s.artist)} - ${escapeHtml(s.title)}</b>`,
        parse_mode: 'HTML',
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [[btn(t.add_link_btn, { callback_data: 'chglink-' + s.id }, 'primary')]]
        }, false)
      }, env);
    }
    const nextOffset = offset + list.length;
    if (nextOffset < totalUnlinked) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: `📌 ${nextOffset} / ${totalUnlinked}`,
        reply_markup: sanitizeKeyboard({
          inline_keyboard: [[btn(t.next_failed_btn, { callback_data: 'failed_songs-' + nextOffset }, 'primary')]]
        }, false)
      }, env);
    }
    return;
  }


  if (data === 'pldone' || data === 'plcancel' || data.startsWith('pladd-') || data.startsWith('plpost-') ||
      data.startsWith('plconfirm-') || data.startsWith('plupdate-') ||
      data.startsWith('plsched-') || data.startsWith('plscht-') ||
      data.startsWith('plschcustom-') || data.startsWith('plschedcancel-') ||
      data.startsWith('plpub-') || data.startsWith('plskip-') ||
      data.startsWith('pldup-') || data === 'pldupskip') {
    if (!isAdminActor) return ack(plMsg(l, '⛔️ فقط ادمین.', '⛔️ Admin-only.'), true);

    if (data === 'pldone') {
      await ack();
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      return finishPlaylistAdd(chatId, actorId, env, l);
    }
    if (data === 'plcancel') {
      const st = await readPlaylistAddState(chatId, env);
      if (st) await clearState(chatId, env);
      await ack(plMsg(l, 'لغو شد', 'Cancelled'));
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: plMsg(l, '❌ لغو شد.', '❌ Cancelled.'),
        parse_mode: 'HTML'
      }, env);
    }
    if (data.startsWith('pladd-')) {
      await ack();
      return startPlaylistAddMode(chatId, actorId, data.slice(6), env, l);
    }
    if (data.startsWith('plpost-')) {
      const pl = await getOwnedPlaylist(env, data.slice(7), actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      await ack();
      return sendPlaylistPostPreview(chatId, pl, env, l);
    }
    if (data.startsWith('plsched-')) {
      const pl = await getOwnedPlaylist(env, data.slice(8), actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      await ack();
      return sendPlaylistScheduleOptions(chatId, pl, env, l);
    }
    if (data.startsWith('plschedcancel-')) {
      const pl = await getOwnedPlaylist(env, data.slice(14), actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      await ensurePlaylistSchedules(env);
      await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE playlist_id=?')
        .bind(String(pl.id)).run();
      await ack(plMsg(l, 'زمان‌بندی حذف شد', 'Schedule removed'));
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: plMsg(l, '🗑 زمان‌بندی پست «', '🗑 Schedule for “') + escapeHtml(pl.name) +
          plMsg(l, '» حذف شد.', '” removed.'),
        parse_mode: 'HTML'
      }, env);
    }
    if (data.startsWith('plschcustom-')) {
      const pl = await getOwnedPlaylist(env, data.slice(12), actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      await setState(chatId, 'playlist_schedule_time',
        JSON.stringify({ playlistId: pl.id }), env);
      await ack();
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: plMsg(l,
          '✍️ ساعت پست «' + escapeHtml(pl.name) + '» رو بفرست (ساعت تهران):\n' +
          '• <code>21:30</code> — امشب، اگه گذشته باشه فردا\n' +
          '• <code>فردا 21:30</code>\n' +
          '• <code>+90</code> — ۹۰ دقیقه دیگر\n' +
          '• <code>2h</code> — دو ساعت دیگر\nلغو: /cancel',
          '✍️ Send the post time for “' + escapeHtml(pl.name) + '” (Tehran):\n' +
          '• <code>21:30</code> — tonight, or tomorrow if passed\n' +
          '• <code>tomorrow 21:30</code>\n' +
          '• <code>+90</code> — in 90 minutes\n' +
          '• <code>2h</code> — in 2 hours\nCancel: /cancel'),
        parse_mode: 'HTML'
      }, env);
    }
    if (data.startsWith('plscht-')) {
      const rest = data.slice(7);
      const cut = rest.lastIndexOf('-');
      const plId = cut > 0 ? rest.slice(0, cut) : '';
      const minutes = cut > 0 ? parseInt(rest.slice(cut + 1), 10) : NaN;
      const pl = plId ? await getOwnedPlaylist(env, plId, actorId) : null;
      if (!pl || !Number.isFinite(minutes) || minutes < 1) {
        return ack(plMsg(l, 'زمان‌بندی نامعتبره', 'Invalid schedule'), true);
      }
      const targetSec = Math.floor(Date.now() / 1000) + minutes * 60;
      await schedulePlaylistPost(env, pl, actorId, targetSec, Number(pl.channel_msg_id) > 0);
      await ack(plMsg(l, 'زمان‌بندی شد 🕐', 'Scheduled 🕐'));
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: plMsg(l, '🕐 پلی‌لیست «', '🕐 Playlist “') + escapeHtml(pl.name) +
          plMsg(l, '» برای ', '” will be posted ') + '<b>' + formatTehranTime(targetSec) + '</b>' +
          plMsg(l, ' در کانال پست می‌شه.\nبرای حذف یا تغییر، دوباره پیش‌نمایش پست رو باز کن.',
            ' to the channel.\nOpen the post preview again to change or remove it.'),
        parse_mode: 'HTML'
      }, env);
    }
    if (data.startsWith('plconfirm-') || data.startsWith('plupdate-')) {
      const updateExisting = data.startsWith('plupdate-');
      const pl = await getOwnedPlaylist(env, data.slice(updateExisting ? 9 : 10), actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      await ack(plMsg(l, 'در حال پست…', 'Posting…'));
      const result = await postPlaylistToChannel(pl, env, updateExisting);
      if (result.ok) {
        try {
          await ensurePlaylistSchedules(env);
          await env.MY_DB.prepare('DELETE FROM playlist_schedules WHERE playlist_id=?')
            .bind(String(pl.id)).run();
        } catch (e) {}
      }
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      if (!result.ok) {
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: result.reason === 'empty'
            ? plMsg(l, '⚠️ پلی‌لیست آهنگ عمومی نداره؛ پست نشد.', '⚠️ No public tracks; not posted.')
            : plMsg(l, '⚠️ پست کردن ناموفق بود؛ دوباره تلاش کن.', '⚠️ Posting failed; try again.'),
          parse_mode: 'HTML'
        }, env);
      }
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: (result.updated
          ? plMsg(l, '🔄 پست پلی‌لیست «', '🔄 Playlist post “')
          : plMsg(l, '✅ پلی‌لیست «', '✅ Playlist “')) +
          escapeHtml(pl.name) + plMsg(l, '» در کانال ', '” ') +
          (result.updated ? plMsg(l, 'آپدیت شد.', 'updated in the channel.') : plMsg(l, 'پست شد.', 'posted to the channel.')) +
          '\n' + buildChannelLink(result.msgId),
        parse_mode: 'HTML'
      }, env);
    }
    if (data.startsWith('plpub-') || data.startsWith('plskip-')) {
      const isPub = data.startsWith('plpub-');
      const pid = data.slice(isPub ? 6 : 7);
      const pRow = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(pid).first();
      if (!pRow) return ack(plMsg(l, 'این پیش‌نمایش منقضی شده', 'Preview expired'), true);
      const pData = JSON.parse(pRow.data);
      const pl = pData.playlistId ? await getOwnedPlaylist(env, pData.playlistId, actorId) : null;
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      if (!isPub) {
        await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(pid).run();
        await bumpPlaylistAddCounts(chatId, env, 0, 1);
        await ack(plMsg(l, 'رد شد', 'Skipped'));
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l, '⏭ رد شد. فایل بعدی رو بفرست یا Done بزن.', '⏭ Skipped. Send the next file or tap Done.'),
          parse_mode: 'HTML',
          reply_markup: playlistAddDoneKeyboard(l)
        }, env);
      }
      await ack(plMsg(l, 'در حال انتشار…', 'Publishing…'));
      const sentMsgId = await publishPending(pData, env);
      const songRow = await env.MY_DB.prepare('SELECT rowid AS id, channel_msg_id FROM songs WHERE file_id=?')
        .bind(pData.fileId).first();
      if (!(Number(sentMsgId) > 0) && !(songRow && Number(songRow.channel_msg_id) > 0)) {
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l, '⚠️ انتشار توی کانال ناموفق بود؛ پیش‌نمایش نگه داشته شد، دوباره دکمه رو بزن.',
            '⚠️ Channel publish failed; preview kept, tap the button again.'),
          parse_mode: 'HTML'
        }, env);
      }
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(pid).run();
      const songId = Number(pData.rowId) || Number(songRow && songRow.id) || 0;
      const addRes = await addSongToPlaylist(env, pl.id, songId);
      await bumpPlaylistAddCounts(chatId, env, addRes.added ? 1 : 0, addRes.added ? 0 : 1);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: (addRes.added
          ? plMsg(l, '✅ <b>' + escapeHtml(pData.artist) + ' - ' + escapeHtml(pData.title) + '</b> منتشر و به پلی‌لیست «' +
              escapeHtml(pl.name) + '» اضافه شد (' + addRes.count + ' آهنگ).',
              '✅ <b>' + escapeHtml(pData.artist) + ' - ' + escapeHtml(pData.title) + '</b> published and added to “' +
              escapeHtml(pl.name) + '” (' + addRes.count + ' tracks).')
          : plMsg(l, 'ℹ️ این آهنگ از قبل توی پلی‌لیست بود (' + addRes.count + ' آهنگ).',
              'ℹ️ Already in the playlist (' + addRes.count + ' tracks).')) +
          plMsg(l, '\nفایل بعدی رو بفرست یا Done بزن.', '\nSend the next file or tap Done.'),
        parse_mode: 'HTML',
        reply_markup: playlistAddDoneKeyboard(l)
      }, env);
    }
    if (data.startsWith('pldup-') || data === 'pldupskip') {
      const payload = await readPlaylistAddState(chatId, env);
      if (!payload) return ack(plMsg(l, 'حالت افزودن فعال نیست', 'Add mode is not active'), true);
      const pl = await getOwnedPlaylist(env, payload.playlistId, actorId);
      if (!pl) return ack(plMsg(l, 'پلی‌لیست پیدا نشد', 'Playlist not found'), true);
      try {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } }, env);
      } catch (e) {}
      if (data === 'pldupskip') {
        await bumpPlaylistAddCounts(chatId, env, 0, 1);
        await ack(plMsg(l, 'رد شد', 'Skipped'));
        return tgApi('sendMessage', {
          chat_id: chatId,
          text: plMsg(l, '⏭ رد شد. فایل بعدی رو بفرست یا Done بزن.', '⏭ Skipped. Send the next file or tap Done.'),
          parse_mode: 'HTML',
          reply_markup: playlistAddDoneKeyboard(l)
        }, env);
      }
      const songId = parseInt(data.slice(6), 10);
      const songRow = songId > 0
        ? await env.MY_DB.prepare('SELECT rowid AS id, artist, title, channel_msg_id FROM songs WHERE rowid=?').bind(songId).first()
        : null;
      if (!songRow || !(Number(songRow.channel_msg_id) > 0)) {
        return ack(plMsg(l, 'آهنگ پیدا نشد', 'Song not found'), true);
      }
      const addRes = await addSongToPlaylist(env, pl.id, songId);
      await bumpPlaylistAddCounts(chatId, env, addRes.added ? 1 : 0, addRes.added ? 0 : 1);
      await ack(addRes.added ? '✅' : 'ℹ️');
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: (addRes.added
          ? plMsg(l, '✅ <b>' + escapeHtml(songRow.artist) + ' - ' + escapeHtml(songRow.title) + '</b> به پلی‌لیست «' +
              escapeHtml(pl.name) + '» اضافه شد (' + addRes.count + ' آهنگ).',
              '✅ <b>' + escapeHtml(songRow.artist) + ' - ' + escapeHtml(songRow.title) + '</b> added to “' +
              escapeHtml(pl.name) + '” (' + addRes.count + ' tracks).')
          : plMsg(l, 'ℹ️ این آهنگ از قبل توی پلی‌لیست بود (' + addRes.count + ' آهنگ).',
              'ℹ️ Already in the playlist (' + addRes.count + ' tracks).')) +
          plMsg(l, '\nفایل بعدی رو بفرست یا Done بزن.', '\nSend the next file or tap Done.'),
        parse_mode: 'HTML',
        reply_markup: playlistAddDoneKeyboard(l)
      }, env);
    }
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

  if (action === 'syncver') {
    const tD = dupSongText(l);
    const updated = await syncChannelVersionButton(uid, env);
    await ack(updated > 0 ? tD.sync_ok : tD.sync_none, updated > 0 ? false : true);
    return;
  }

  if (action === 'duppost' || action === 'duprepost') {
    const isRepost = action === 'duprepost';
    const tD = dupSongText(l);
    const tokenData = await getDupMetaToken(env, uid);
    if (!tokenData) return ack(tD.expired, true);
    const rowId = Number(tokenData.songRowId);
    if (!(rowId > 0)) return ack(tD.expired, true);
    let existing = null;
    try {
      existing = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowId).first();
    } catch (e) {}
    if (!existing) return ack(tD.expired, true);
    const viewKb = (channelMsgId) => {
      const mid = Number(channelMsgId);
      if (!(mid > 0) || !CHANNEL_USERNAME) return null;
      return sanitizeKeyboard({ inline_keyboard: [[btn(tD.btn_view_channel, { url: buildChannelLink(mid) }, 'success')]] }, false);
    };
    const notifyAlreadyPosted = async (row) => {
      await ack(tD.already_posted, true);
      const kb = viewKb(row && row.channel_msg_id);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: '✅ <b>' + escapeHtml((row && row.artist) || existing.artist || 'Unknown Artist') + ' - ' + escapeHtml((row && row.title) || existing.title || 'Unknown Title') + '</b>\n' + tD.already_posted,
        parse_mode: 'HTML',
        ...(kb ? { reply_markup: kb } : {})
      }, env);
    };
    if (!isRepost && Number(existing.channel_msg_id) > 0) return notifyAlreadyPosted(existing);

    // Atomically claim so concurrent taps cannot double-post. A repost keeps
    // the old channel_msg_id until the new post succeeds, so it claims via a
    // settings row instead of overwriting the link to the existing post.
    let claimed = false;
    const repostClaimKey = 'duprepost_claim_' + uid;
    try {
      if (isRepost) {
        const claim = await env.MY_DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING')
          .bind(repostClaimKey, String(Date.now())).run();
        claimed = !!(claim && claim.meta && Number(claim.meta.changes) === 1);
      } else {
        const claim = await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=-1 WHERE rowid=? AND (channel_msg_id IS NULL OR channel_msg_id <= 0)').bind(rowId).run();
        claimed = !!(claim && claim.meta && Number(claim.meta.changes) === 1);
      }
    } catch (e) {}
    if (!claimed) {
      if (!isRepost) {
        let again = null;
        try { again = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowId).first(); } catch (e) {}
        if (again && Number(again.channel_msg_id) > 0) return notifyAlreadyPosted(again);
      }
      return ack(tD.post_busy, true);
    }

    await ack(tD.posting);
    try {
      const artist = existing.artist || 'Unknown Artist';
      const title = existing.title || 'Unknown Title';
      let lyrics = '';
      try { lyrics = await fetchLyricsForSong(artist, title); } catch (e) { lyrics = ''; }
      const { caption1, caption2 } = buildSongChannelCaptions({
        artist, title, album: existing.album || '', genre: existing.genre || '', lyrics
      });
      const postData = {
        fileId: (isRepost && tokenData.fileId) || existing.file_id,
        fileUniqueId: (isRepost && tokenData.fileUniqueId) || existing.file_unique_id || '',
        artist, title,
        album: existing.album || '',
        releaseDate: 'N/A',
        genre: existing.genre || '',
        artworkUrl: existing.artwork_url || '',
        lyrics,
        caption1, caption2,
        origin,
        createdAt: Number(existing.created_at) > 0 ? Number(existing.created_at) : Math.floor(Date.now() / 1000),
        rowId
      };
      const sentId = await publishPending(postData, env);
      if (isRepost && Number(sentId) > 0) {
        // Point the song row at the newest post; the old post stays in channel.
        try { await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(Number(sentId), rowId).run(); } catch (e) {}
      }
      let updated = null;
      try { updated = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(rowId).first(); } catch (e) {}
      const postedMsgId = Number(updated && updated.channel_msg_id) > 0 ? Number(updated.channel_msg_id) : (Number(sentId) || 0);
      if (!(postedMsgId > 0)) throw new Error('channel post was not linked to the song row');
      const songKey = getSongKey((updated && updated.artist) || artist, (updated && updated.title) || title);
      let hasVersions = false;
      try {
        const vRow = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
        hasVersions = Number(vRow && vRow.c) > 0;
      } catch (e) {}
      const cardSong = Object.assign({}, (updated || existing), { channel_msg_id: postedMsgId });
      const kb = buildDuplicateCardKeyboard(tD, cardSong, songKey, hasVersions, true, uid);
      const cardText = buildDuplicateCardText(tD, cardSong, tokenData.incoming || {}, l, uid);
      try {
        await tgApi('editMessageText', {
          chat_id: chatId, message_id: msgId, text: cardText,
          parse_mode: 'HTML', reply_markup: kb
        }, env);
      } catch (e) {
        try {
          await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: kb }, env);
        } catch (e2) {}
      }
      const viewKbNow = viewKb(postedMsgId);
      return tgApi('sendMessage', {
        chat_id: chatId,
        text: '✅ <b>' + escapeHtml(cardSong.artist || artist) + ' - ' + escapeHtml(cardSong.title || title) + '</b>\n' + (isRepost ? tD.reposted_ok : tD.posted_ok),
        parse_mode: 'HTML',
        ...(viewKbNow ? { reply_markup: viewKbNow } : {})
      }, env);
    } catch (e) {
      if (!isRepost) {
        try { await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=NULL WHERE rowid=? AND channel_msg_id=-1').bind(rowId).run(); } catch (_) {}
      }
      return tgApi('sendMessage', { chat_id: chatId, text: tD.post_failed, parse_mode: 'HTML' }, env);
    } finally {
      if (isRepost) {
        try { await env.MY_DB.prepare('DELETE FROM settings WHERE key=?').bind(repostClaimKey).run(); } catch (_) {}
      }
    }
  }

  if (action === 'dupupd') {
    const tD = dupSongText(l);
    const tokenData = await getDupMetaToken(env, uid);
    if (!tokenData) return ack(tD.expired, true);
    let existing = null;
    try {
      existing = await env.MY_DB.prepare('SELECT rowid AS id, * FROM songs WHERE rowid=?').bind(Number(tokenData.songRowId)).first();
    } catch (e) {}
    if (!existing) return ack(tD.expired, true);
    const result = await applyDuplicateMetadataUpdate(existing, tokenData, env);
    if (!result || !result.ok) return ack(tD.update_failed, true);
    await ack(result.changed ? tD.updated_ok : tD.updated_nothing, false);
    await tgApi('sendMessage', {
      chat_id: chatId,
      text: '✅ <b>' + escapeHtml(result.song.artist) + ' - ' + escapeHtml(result.song.title) + '</b>\n' + tD.genre + ' <b>' + escapeHtml(result.song.genre || 'Other') + '</b>',
      parse_mode: 'HTML'
    }, env);
    return;
  }

  if (action === 'dupedit') {
    const tD = dupSongText(l);
    const tokenData = await getDupMetaToken(env, uid);
    if (!tokenData) return ack(tD.expired, true);
    let existing = null;
    try {
      existing = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE rowid=?').bind(Number(tokenData.songRowId)).first();
    } catch (e) {}
    if (!existing) return ack(tD.expired, true);
    await setState(chatId, 'waiting_for_dup_edit', JSON.stringify({ rowid: Number(existing.id), token: uid }), env);
    await ack();
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: tD.edit_prompt,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.cancel, { callback_data: 'cancel_dup' }, 'danger')]] }, false)
    }, env);
  }

  if (action === 'dupgenre') {
    const tD = dupSongText(l);
    const tokenData = await getDupMetaToken(env, uid);
    if (!tokenData) return ack(tD.expired, true);
    let existing = null;
    try {
      existing = await env.MY_DB.prepare('SELECT rowid AS id FROM songs WHERE rowid=?').bind(Number(tokenData.songRowId)).first();
    } catch (e) {}
    if (!existing) return ack(tD.expired, true);
    await setState(chatId, 'waiting_for_dup_genre', JSON.stringify({ rowid: Number(existing.id), token: uid }), env);
    await ack();
    return tgApi('sendMessage', {
      chat_id: chatId,
      text: tD.genre_prompt,
      parse_mode: 'HTML',
      reply_markup: sanitizeKeyboard({ inline_keyboard: [[btn(t.cancel, { callback_data: 'cancel_dup' }, 'danger')]] }, false)
    }, env);
  }

  if (action === 'cancel_dup') {
    await clearState(chatId, env);
    await ack(t.cancel);
    return tgApi('sendMessage', { chat_id: chatId, text: dupSongText(l).cancelled, parse_mode: 'HTML' }, env);
  }

  // Open version manager on the original admin message. Keep its original
  // keyboard in state so it can be restored after management is finished.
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
    const version = await env.MY_DB.prepare('SELECT song_key,file_id FROM versions WHERE version_id=?').bind(uid).first();
    await ack();
    if (!version) return tgApi('sendMessage', { chat_id: chatId, text: t.no_versions }, env);
    await env.MY_DB.prepare('DELETE FROM versions WHERE version_id=?').bind(uid).run();
    // Remove only the Mini App mirror created for this alternative version.
    // Keep any independent song record that happens to share the same file ID.
    const sameFileVersions = await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE file_id=?').bind(version.file_id).first();
    if (!Number(sameFileVersions && sameFileVersions.c)) {
      await env.MY_DB.prepare("DELETE FROM songs WHERE file_id=? AND lower(COALESCE(source,''))='version'").bind(version.file_id).run();
    }
    await syncChannelVersionButton(version.song_key, env);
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
    const parentAudioFileId = String((cq.message && cq.message.audio && cq.message.audio.file_id) || '');
    const parentSong = await findParentSongForVersion(uid, env, null, parentAudioFileId, msgId);
    await setState(actorId, 'version', JSON.stringify({
      key: uid,
      origAudioMsgId: msgId,
      origKeyboard: cq.message.reply_markup,
      parentSongId: parentSong ? Number(parentSong.id) : null,
      parentFileId: parentAudioFileId,
      channelMessageId: parentSong ? Number(parentSong.channel_msg_id) || null : null
    }), env);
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
    const min = parseInt(action.substring(1));
    if (!isNaN(min)) {
      const row = await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();
      if (row) {
        await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(uid, Date.now() + min * 60000, row.data).run();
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

/**
 * @param {Request} req
 * @param {any} env
 * @param {any} [ctx]
 * @returns {Promise<Response>}
 */
// Telegram delivers updates from one chat IN ORDER: while a webhook
// request for that chat is still running (a download), later updates
// from the same chat — other buttons, messages — are held back, no
// matter what max_connections says (40 is Telegram's default anyway;
// it only parallelises across chats). So long work must not run in
// the webhook request at all: it is handed to a per-job Durable
// Object (GroveJobDO below, alarm-driven, no waitUntil lifetime cap)
// and the webhook returns 200 immediately, freeing the chat.
export function isLongBotUpdate(update) {
  if (!update) return false;
  if (update.chosen_inline_result) return true;
  const cq = update.callback_query;
  if (cq) return /^sc:(dl|all|zip|q|qa|qz|open|search|post|mini):/.test(String(cq.data || ''));
  const m = update.message;
  if (m && m.chat && m.chat.type === 'private') {
    if (m.audio || m.video || m.video_note) return true;
    if (m.document && (/^audio\//i.test(m.document.mime_type || '')
      || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(m.document.file_name || ''))) return true;
  }
  return false;
}

// Fair download queue: downloads run in parallel up to capacity;
// only when every slot is busy do further downloads queue (FIFO,
// with per-user fairness so one user cannot monopolise the slots).
// Queued users get a position notice that updates as the queue
// moves, and the file is sent when their turn comes.
export function isDownloadUpdate(update) {
  if (!update) return false;
  // No quality prompt: track/GET ALL/ZIP taps and chosen inline
  // tracks are downloads immediately. Legacy sc:q/qa/qz buttons
  // from old messages also queue (and are upgraded to high exact).
  const cir = update.chosen_inline_result;
  if (cir && /^t:/.test(String(cir.result_id || ''))) return true;
  const cq = update.callback_query;
  return !!(cq && /^sc:(dl|all|zip|q|qa|qz):/.test(String(cq.data || '')));
}

export function downloadQueueCapacity(env) {
  const n = parseInt(env && env.GROVE_DOWNLOAD_CONCURRENCY, 10);
  return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : 4;
}

export function downloadJobWeight(update) {
  const data = String(update && update.callback_query
    && update.callback_query.data || '');
  return /^sc:(all|zip|qa|qz):/.test(data) ? 2 : 1;
}

// Fair order for pending jobs: repeatedly pick the job whose user
// currently holds the fewest slots (active + already picked),
// oldest first on ties. Returns jobs in admission order.
export function fairQueueOrder(pending, activeByUser) {
  const counts = { ...(activeByUser || {}) };
  const rest = [...(pending || [])].sort(
    (a, b) => (a.enqueuedAt - b.enqueuedAt)
      || ((a.seq || 0) - (b.seq || 0))
      || String(a.id).localeCompare(String(b.id)));
  const order = [];
  while (rest.length) {
    let best = 0;
    for (let i = 1; i < rest.length; i++) {
      if ((counts[rest[i].userId] || 0) < (counts[rest[best].userId] || 0)) best = i;
    }
    const [job] = rest.splice(best, 1);
    counts[job.userId] = (counts[job.userId] || 0) + (job.weight || 1);
    order.push(job);
  }
  return order;
}

async function enqueueLongUpdate(update, origin, env) {
  if (!env || !env.GROVE_JOBS || typeof env.GROVE_JOBS.newUniqueId !== 'function') return false;
  try {
    const cq = update.callback_query;
    if (cq && /^sc:(dl|all|zip|q|qa|qz|open):/.test(String(cq.data || ''))) {
      // Stop the button spinner now; the job's own ack later is a
      // harmless duplicate. 'search'/'post' keep their specific
      // alerts inside the job (alarm fires ~immediately).
      await tgApi('answerCallbackQuery', {
        callback_query_id: cq.id, text: '⬇️', show_alert: false
      }, env).catch(() => {});
    }
    if (isDownloadUpdate(update)
        && typeof env.GROVE_JOBS.idFromName === 'function') {
      // One global queue DO admits downloads up to capacity in
      // parallel and queues the rest fairly with position notices.
      const cq = update.callback_query;
      const userId = (cq && cq.from && cq.from.id)
        || (update.chosen_inline_result
          && update.chosen_inline_result.from
          && update.chosen_inline_result.from.id) || 0;
      const chatId = (cq && cq.message && cq.message.chat
          && cq.message.chat.id) || userId;
      const stub = env.GROVE_JOBS.get(
        env.GROVE_JOBS.idFromName('grove-download-queue'));
      const res = await stub.fetch('https://grove-job/enqueue-queue', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ update, origin, userId, chatId })
      });
      return !!(res && res.ok);
    }
    // One DO instance per non-download job: recognition/search run
    // in parallel and never queue behind downloads.
    const stub = env.GROVE_JOBS.get(env.GROVE_JOBS.newUniqueId());
    const res = await stub.fetch('https://grove-job/enqueue', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ update, origin })
    });
    return !!(res && res.ok);
  } catch (e) {
    console.error('enqueueLongUpdate failed, handling inline:', e && e.message ? e.message : e);
    return false;
  }
}

export async function handleBotRequest(req, env, ctx = null) {
  if (req.method !== 'POST') {
    return new Response('Grove Music Bot is active & running.', { status: 200 });
  }
  try {
    await ensureSchema(env);
    const update = await req.json();
    // Remember channel direct-messages / forum topic so replies through tgApi
    // stay in the same topic as the incoming update.
    if (update && update.message) {
      rememberIncomingChatTopic(update.message);
    } else if (update && update.callback_query && update.callback_query.message) {
      rememberIncomingChatTopic(update.callback_query.message);
    }
    const origin = new URL(req.url).origin;
    if (origin && /^https?:\/\//i.test(origin) && !origin.includes('grove.test')) {
      try {
        await env.MY_DB.prepare(
          "INSERT INTO settings(key,value) VALUES('app_origin',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
        ).bind(origin).run();
      } catch (e) {}
    }
    
    // Long work goes to a per-job Durable Object; returning 200 now
    // is what unblocks the rest of this chat's buttons/messages
    // (Telegram delivers one chat's updates in order). Jobs re-enter
    // here with x-grove-job and run inline. No DO binding (local /
    // not yet migrated) falls back to the old inline behaviour.
    if (req.headers.get('x-grove-job') !== '1' && isLongBotUpdate(update)) {
      if (await enqueueLongUpdate(update, origin, env)) {
        return new Response('OK', { status: 200 });
      }
    }

    // ✅ ذخیره خودکار پست‌های کانال (اگر ادمین مستقیماً فایل صوتی در کانال بفرستد)
    if (update.channel_post) {
      const cp = update.channel_post;
      if (cp.audio && (cp.chat.username === CHANNEL_USERNAME || String(cp.chat.id) === String(CHANNEL_ID))) {
        const cpTitle = cp.audio.title || 'Unknown Title';
        const cpArtist = cp.audio.performer || 'Unknown Artist';
        let cpArt = null;
        let cpGenre = '';
        let cpAlbum = cp.audio.album || '';
        try {
          const existing = await env.MY_DB.prepare('SELECT artwork_url,genre,album FROM songs WHERE file_id=?').bind(cp.audio.file_id).first();
          if (existing && existing.artwork_url) cpArt = existing.artwork_url;
          if (existing && existing.genre) cpGenre = existing.genre;
          if (!cpAlbum && existing && existing.album) cpAlbum = existing.album;
        } catch (e) {}
        if (cpArtist !== 'Unknown Artist' || cpTitle !== 'Unknown Title') {
          try {
            const meta = await detectSongMetadataFast(cpArtist, cpTitle, env);
            cpArt = cpArt || meta.artworkUrl || await findArtworkFallback(cpArtist, cpTitle);
            cpGenre = meta.genre || cpGenre;
            cpAlbum = cpAlbum || meta.album || '';
          } catch (e) {
            if (!cpArt) cpArt = await findArtworkFallback(cpArtist, cpTitle);
          }
        }
        await saveSongToIndex(cp.audio.file_id, cpTitle, cpArtist, cp.message_id, env, cpAlbum, cpGenre, cpArt, { allowOverwrite: true, createdAt: resolveMessageTimestamp(cp), fileUniqueId: cp.audio.file_unique_id || '' });
      }
      return new Response('OK', { status: 200 });
    }

    async function handleAdminFeedbackReply(adminMsg, env) {
      if (!adminMsg || !adminMsg.reply_to_message) return false;
      const repliedMsgId = adminMsg.reply_to_message.message_id;
      let targetUserId = null;

      try {
        const row = await env.MY_DB.prepare("SELECT value FROM settings WHERE key=?")
          .bind('fb_reply_' + adminMsg.chat.id + '_' + repliedMsgId)
          .first();
        if (row && row.value) {
          try {
            const parsed = JSON.parse(row.value);
            targetUserId = (parsed && parsed.userId) || row.value;
          } catch (_) {
            targetUserId = row.value;
          }
        }
      } catch (dbErr) {
        console.error('Failed to query fb_reply mapping:', dbErr);
      }

      if (!targetUserId) {
        const textToCheck = String(adminMsg.reply_to_message.text || adminMsg.reply_to_message.caption || '');
        const codeMatch = textToCheck.match(/<code>(\d{4,16})<\/code>/);
        if (codeMatch) {
          targetUserId = codeMatch[1];
        }
      }

      if (!targetUserId && adminMsg.reply_to_message.forward_from && adminMsg.reply_to_message.forward_from.id) {
        targetUserId = adminMsg.reply_to_message.forward_from.id;
      }

      if (!targetUserId) return false;

      const numTarget = Number(targetUserId);
      if (!Number.isFinite(numTarget) || numTarget <= 0) return false;

      try {
        if (adminMsg.text) {
          await tgApi('sendMessage', {
            chat_id: numTarget,
            text: `💬 <b>پاسخ پشتیبانی Grove Music:</b>\n\n${escapeHtml(adminMsg.text.trim())}`,
            parse_mode: 'HTML'
          }, env);
        } else {
          const userCaption = adminMsg.caption
            ? `💬 <b>پاسخ پشتیبانی Grove Music:</b>\n\n${escapeHtml(adminMsg.caption.trim())}`
            : '💬 <b>پاسخ پشتیبانی Grove Music</b>';
          await tgApi('copyMessage', {
            chat_id: numTarget,
            from_chat_id: adminMsg.chat.id,
            message_id: adminMsg.message_id,
            caption: userCaption,
            parse_mode: 'HTML'
          }, env);
        }

        await tgApi('sendMessage', {
          chat_id: adminMsg.chat.id,
          text: `✅ <b>پاسخ شما با موفقیت برای کاربر (<code>${numTarget}</code>) ارسال شد.</b>`,
          parse_mode: 'HTML',
          reply_to_message_id: adminMsg.message_id
        }, env);
      } catch (sendErr) {
        await tgApi('sendMessage', {
          chat_id: adminMsg.chat.id,
          text: `⚠️ <b>خطا در ارسال پاسخ به کاربر (<code>${numTarget}</code>):</b>\n<code>${escapeHtml(sendErr && sendErr.message ? sendErr.message : 'Unknown error')}</code>`,
          parse_mode: 'HTML',
          reply_to_message_id: adminMsg.message_id
        }, env);
      }
      return true;
    }

    if (update.message) {
      const m = update.message;
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      const senderIsAdmin = isAdminUser(senderId);
      const incomingText = String(m.text || '').trim();
      const feedbackButtonText = '🐞 Report a Bug / Send a Request';

      if (m.chat.type === 'private' && senderIsAdmin && m.reply_to_message) {
        const handledReply = await handleAdminFeedbackReply(m, env);
        if (handledReply) {
          return new Response('OK', { status: 200 });
        }
      }

      if (m.chat.type === 'private' && incomingText === feedbackButtonText) {
        const feedbackLang = await getUserLang(m.chat.id, env);
        await setState(m.chat.id, 'bug_report', '', env);
        await tgApi('sendMessage', {
          chat_id: m.chat.id,
          text: feedbackLang === 'fa'
            ? 'پیام یا نظر خود را برای ادمین بفرستید.\nبرای پایان، /done را بزنید.'
            : feedbackLang === 'ru'
              ? 'Отправьте сообщение или отзыв администратору.\nЧтобы закончить, отправьте /done.'
              : feedbackLang === 'ar'
                ? 'أرسل رسالتك أو ملاحظتك إلى المسؤول.\nلإنهاء، أرسل /done.'
                : 'Send your message or feedback to the admin.\nSend /done when finished.'
        }, env);
        return new Response('OK', { status: 200 });
      }

      const activeFeedbackState = await getState(m.chat.id, env);
      if (m.chat.type === 'private' && activeFeedbackState && activeFeedbackState.state_type === 'bug_report') {
        const feedbackLang = await getUserLang(m.chat.id, env);
        if (/^\/done(?:@\w+)?$/i.test(incomingText)) {
          await clearState(m.chat.id, env);
          await tgApi('sendMessage', {
            chat_id: m.chat.id,
            text: feedbackLang === 'fa'
              ? '✅ از بخش ارسال پیام خارج شدید.'
              : feedbackLang === 'ru'
                ? '✅ Вы вышли из режима отправки сообщений.'
                : feedbackLang === 'ar'
                  ? '✅ تم الخروج من وضع إرسال الرسائل.'
                  : '✅ You have left the message submission mode.',
            reply_markup: await welcomeKeyboard(feedbackLang, origin, m.chat.id, env)
          }, env);
          return new Response('OK', { status: 200 });
        }

        let feedbackSent = false;
        const feedbackRecipients = Array.from(new Set([5719212691, ...ADMIN_IDS].map(Number))).filter(Boolean);

        for (const adminChatId of feedbackRecipients) {
          let sentMsgId = null;
          try {
            const fRes = await tgApi('forwardMessage', {
              chat_id: adminChatId,
              from_chat_id: m.chat.id,
              message_id: m.message_id
            }, env);
            if (fRes && fRes.result && fRes.result.message_id) {
              sentMsgId = fRes.result.message_id;
            }
          } catch (forwardError) {
            try {
              const cRes = await tgApi('copyMessage', {
                chat_id: adminChatId,
                from_chat_id: m.chat.id,
                message_id: m.message_id
              }, env);
              if (cRes && cRes.result && cRes.result.message_id) {
                sentMsgId = cRes.result.message_id;
              }
            } catch (copyError) {
              console.error('Feedback delivery failed for admin ' + adminChatId + ':', copyError && copyError.message ? copyError.message : copyError);
            }
          }

          if (sentMsgId) {
            feedbackSent = true;
            try {
              await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
                .bind('fb_reply_' + adminChatId + '_' + sentMsgId, String(m.chat.id))
                .run();
            } catch (dbErr) {
              console.error('Failed to store fb_reply map:', dbErr);
            }

            try {
              const senderName = [m.from && m.from.first_name, m.from && m.from.last_name].filter(Boolean).join(' ') || 'کاربر';
              const senderTag = m.from && m.from.username ? `@${m.from.username}` : senderName;
              const noteRes = await tgApi('sendMessage', {
                chat_id: adminChatId,
                text: `📩 <b>گزارش / پیام جدید از کاربر:</b>\n👤 <b>${escapeHtml(senderTag)}</b> (<code>${m.chat.id}</code>)\n\n<i>💬 برای پاسخ به این کاربر، روی پیام بالا یا همین پیام ریپلای (Reply) کنید، یا بنویسید:</i>\n<code>/reply ${m.chat.id} متن پیام شما</code>`,
                parse_mode: 'HTML',
                reply_to_message_id: sentMsgId
              }, env);
              if (noteRes && noteRes.result && noteRes.result.message_id) {
                await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
                  .bind('fb_reply_' + adminChatId + '_' + noteRes.result.message_id, String(m.chat.id))
                  .run();
              }
            } catch (noteErr) {
              // Non-fatal if info note fails
            }
          }
        }

        await tgApi('sendMessage', {
          chat_id: m.chat.id,
          text: feedbackSent
            ? (feedbackLang === 'fa'
              ? '✅ پیام شما برای ادمین ارسال شد.\nاگر پیام دیگری ندارید، /done را بزنید.'
              : feedbackLang === 'ru'
                ? '✅ Ваше сообщение отправлено администратору.\nЕсли больше нет сообщений, отправьте /done.'
                : feedbackLang === 'ar'
                  ? '✅ تم إرسال رسالتك إلى المسؤول.\nإذا لم تكن لديك رسائل أخرى، أرسل /done.'
                  : '✅ Your message has been sent to the admin.\nSend /done if you have no more messages.')
            : (feedbackLang === 'fa'
              ? '⚠️ ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید.'
              : '⚠️ Message delivery failed. Please try again.')
        }, env);
        return new Response('OK', { status: 200 });
      }

      if (m.audio) {
        if (await searchChoice.maybeInterceptMedia(m, origin, env, senderIsAdmin, ctx)) {
          // Choice buttons sent; post/mini-app/search from the callback.
        } else if (!senderIsAdmin) {
          await handleMySongsIncomingAudio(m, env, origin);
        } else {
          const currentState = await getState(m.chat.id, env);
          if (currentState && currentState.state_type === 'mysongs_upload') {
            await handleMySongsIncomingAudio(m, env, origin);
          } else {
            await handleAudioMessage(m, origin, env);
          }
        }
      } else if (m.video || m.video_note) {
        if (await searchChoice.maybeInterceptMedia(m, origin, env, senderIsAdmin, ctx)) {
          return new Response('OK', { status: 200 });
        }
        if (!senderIsAdmin) return new Response('OK', { status: 200 });
        const chatId = m.chat.id;
        const lang = await getUserLang(chatId, env);
        const t = T[lang] || T.fa;
        const fileId = m.video ? m.video.file_id : m.video_note.file_id;
        await setState(chatId, 'waiting_for_song_for_video', JSON.stringify({ fileId }), env);
        await tgApi('sendMessage', {
          chat_id: chatId,
          text: t.video_received,
          parse_mode: 'HTML'
        }, env);
      } else if (m.document) {
        const chatId = m.chat.id;
        const currentState = await getState(chatId, env);
        const docName = m.document.file_name || '';
        const isAudioDoc = isAcceptedMySongsAudio(m.document) || /^audio\//i.test(m.document.mime_type || '') || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(docName);
        if (isAudioDoc && await searchChoice.maybeInterceptMedia(
          { ...m, audio: m.document }, origin, env, senderIsAdmin, ctx)) {
          // Admin post/search choice (or user direct search) for
          // audio sent as document; version/playlist flows fall through.
        } else if (!senderIsAdmin) {
          if (isAudioDoc) {
            await handleMySongsIncomingAudio(m, env, origin);
          } else {
            const lang = await getUserLang(chatId, env);
            const t = T[lang] || T.fa;
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: t.document_received,
              parse_mode: 'HTML'
            }, env);
          }
        } else if (senderIsAdmin) {
          const lang = await getUserLang(chatId, env);
          const t = T[lang] || T.fa;
          const docName = m.document.file_name || '';
          const isAudioDocument = /^audio\//i.test(m.document.mime_type || '') || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(docName);
          if (currentState && currentState.state_type === 'mysongs_upload' && isAudioDocument) {
            await handleMySongsIncomingAudio(m, env, origin);
          } else if (currentState && currentState.state_type === 'playlist_add' && isAudioDocument) {
            await handleAudioMessage({ chat: m.chat, audio: m.document, from: m.from, date: m.date, forward_date: m.forward_date, forward_origin: m.forward_origin }, origin, env);
          } else if (currentState && currentState.state_type === 'version' && isAudioDocument) {
            // Telegram may deliver an MP3 sent as a document instead of m.audio.
            await handleAudioMessage({ chat: m.chat, audio: m.document, from: m.from, date: m.date, forward_date: m.forward_date, forward_origin: m.forward_origin }, origin, env);
          } else {
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: t.document_received,
              parse_mode: 'HTML'
            }, env);
          }
        }
      } else if (m.text) {
        await handleTextCommand(m, origin, env, ctx);
      }
    } else if (update.inline_query) {
      await searchChoice.handleInlineQuery(update.inline_query, origin, env, ctx);
    } else if (update.chosen_inline_result) {
      await searchChoice.handleChosenInlineResult(update.chosen_inline_result, origin, env, ctx);
    } else if (update.callback_query) {
      await handleCallbackQuery(update.callback_query, origin, env, ctx);
    } else if (update.chat_member) {
      const cm = update.chat_member;
      // Record every join/leave/kick/restrict so the Mini App gate and member
      // APIs see the change instantly instead of waiting for a re-check.
      const classified = classifyChannelMemberUpdate(cm, CHANNEL_USERNAME);
      if (classified.relevant) {
        const cmUser = cm.new_chat_member.user;
        const displayName = [String(cmUser.first_name || '').trim(), String(cmUser.last_name || '').trim()]
          .filter(Boolean).join(' ').trim() ||
          (cmUser.username ? '@' + String(cmUser.username).replace(/^@+/, '') : '');
        await recordChannelMembershipState(classified.userId, env, {
          isMember: classified.isMember,
          status: classified.status || (classified.isMember ? 'member' : 'left'),
          displayName,
          cachePositive: classified.isMember,
        });
        if (classified.isMember) {
          await cleanupForceJoinMsg(classified.userId, env);
          const pending = await peekForceJoinPending(classified.userId, env);
          if (pending) {
            const l = await getUserLang(classified.userId, env);
            await deliverPendingOrWelcome(classified.userId, classified.userId, l, (pending && pending.origin) || origin, env);
          }
        }
      }
    }
  } catch (e) {
    if (e && e.code === 'DIRECT_MESSAGES_TOPIC_REQUIRED') {
      // Permanent Telegram 400 for channel direct-messages chats with no known
      // topic; tgApi already logged one concise warning, so don't re-log noise.
    } else {
      console.error('handleBotRequest error:', e);
    }
  }
  return new Response('OK', { status: 200 });
}

// Per-job Durable Object: stores one long update and processes it
// from alarm(), outside any webhook request — no 30s waitUntil cap,
// and the chat's later updates are delivered meanwhile. The job is
// deleted before processing so an alarm retry can never send the
// same file twice (the D1 in-flight claim in search_choice is the
// second guard).
export class GroveJobDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this._active = new Map(); // jobId -> {userId, weight}
    this._runJob = null; // injectable for tests
    this._notify = null; // injectable for tests
    this._queueLock = Promise.resolve();
  }
  // Serialize every queue read-modify-write: concurrent enqueues /
  // completions interleaving at storage awaits would otherwise
  // overwrite each other's queue snapshot and lose jobs.
  _withQueueLock(fn) {
    const run = this._queueLock.then(fn, fn);
    this._queueLock = run.then(() => {}, () => {});
    return run;
  }
  async fetch(req) {
    const url = new URL(req.url);
    const job = await req.json();
    if (url.pathname === '/enqueue-queue') {
      return this._withQueueLock(async () => {
        const queue = (await this.state.storage.get('queue')) || [];
        const entry = {
          id: 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
          update: job.update, origin: job.origin,
          userId: job.userId || 0, chatId: job.chatId || job.userId || 0,
          weight: downloadJobWeight(job.update),
          // Monotonic within the stored queue (assigned under the
          // lock) so same-millisecond arrivals keep true FIFO order
          // instead of sorting by random id.
          seq: queue.reduce((m, j) => Math.max(m, j.seq || 0), 0) + 1,
          enqueuedAt: Date.now(), status: 'pending',
          noticeMsgId: null, noticePos: null, attempts: 0
        };
        queue.push(entry);
        await this.state.storage.put('queue', queue);
        await this._pumpLocked();
        const after = (await this.state.storage.get('queue')) || [];
        const mine = after.find((j) => j.id === entry.id);
        return Response.json({ ok: true,
          queued: !!(mine && mine.status === 'pending'),
          position: mine ? mine.noticePos : null });
      });
    }
    await this.state.storage.put('job', job);
    await this.state.storage.setAlarm(Date.now() + 1);
    return Response.json({ ok: true });
  }
  async _sendNotice(job, text) {
    try {
      if (this._notify) return await this._notify(job, text);
      if (job.noticeMsgId) {
        await tgApi('editMessageText', { chat_id: job.chatId,
          message_id: job.noticeMsgId, text }, this.env);
        return job.noticeMsgId;
      }
      const r = await tgApi('sendMessage',
        { chat_id: job.chatId, text }, this.env);
      return r && r.result && r.result.message_id;
    } catch (e) { return job.noticeMsgId; }
  }
  async _pump() {
    return this._withQueueLock(() => this._pumpLocked());
  }
  async _pumpLocked() {
    let queue = (await this.state.storage.get('queue')) || [];
    // Recover jobs a crashed/evicted instance left running.
    const now = Date.now();
    for (const job of queue) {
      if (job.status === 'running' && !this._active.has(job.id)
          && now - (job.startedAt || 0) > 240000) {
        job.status = job.attempts >= 2 ? 'done' : 'pending';
        job.attempts = (job.attempts || 0) + 1;
      }
    }
    queue = queue.filter((j) => j.status !== 'done');
    const capacity = downloadQueueCapacity(this.env);
    const activeWeight = () => [...this._active.values()]
      .reduce((n, a) => n + a.weight, 0);
    const activeByUser = {};
    for (const a of this._active.values()) {
      activeByUser[a.userId] = (activeByUser[a.userId] || 0) + a.weight;
    }
    const pending = queue.filter((j) => j.status === 'pending');
    const order = fairQueueOrder(pending, activeByUser);
    const started = [];
    for (const job of order) {
      if (activeWeight() + job.weight > capacity
          && this._active.size > 0) break;
      job.status = 'running';
      job.startedAt = now;
      this._active.set(job.id, { userId: job.userId, weight: job.weight });
      started.push(job);
    }
    // Position notices for everyone still waiting (1 = next).
    const waiting = order.filter((j) => j.status === 'pending');
    for (let i = 0; i < waiting.length; i++) {
      const job = waiting[i];
      if (job.noticePos !== i + 1) {
        job.noticePos = i + 1;
        job.noticeMsgId = await this._sendNotice(job,
          `⏳ در صف دانلود هستی؛ نفر ${i + 1}ی. نوبتت که شد فایل ارسال می‌شه.\n`
          + `Queue position: ${i + 1}. Your file will be sent when your turn comes.`);
      }
    }
    await this.state.storage.put('queue', queue);
    for (const job of started) {
      if (job.noticeMsgId) {
        job.noticeMsgId = await this._sendNotice(job,
          '⬇️ نوبتت شد؛ در حال دانلود…\nYour turn — downloading…');
        const q2 = (await this.state.storage.get('queue')) || [];
        const mine = q2.find((j) => j.id === job.id);
        if (mine) { mine.noticeMsgId = job.noticeMsgId; mine.noticePos = null; }
        await this.state.storage.put('queue', q2);
      }
      const run = (async () => {
        try {
          if (this._runJob) await this._runJob(job);
          else {
            const origin = (job.origin && /^https?:\/\//i.test(job.origin))
              ? job.origin : 'https://grovemusicb.numberpey1.workers.dev';
            await handleBotRequest(new Request(origin + '/', {
              method: 'POST',
              headers: { 'content-type': 'application/json',
                'x-grove-job': '1' },
              body: JSON.stringify(job.update)
            }), this.env, null);
          }
        } catch (e) {
          console.error('queued download failed:', e && e.message ? e.message : e);
        } finally {
          await this._withQueueLock(async () => {
            this._active.delete(job.id);
            const q3 = ((await this.state.storage.get('queue')) || [])
              .filter((j) => j.id !== job.id);
            await this.state.storage.put('queue', q3);
            await this._pumpLocked();
          });
        }
      })();
      if (this.state.waitUntil) this.state.waitUntil(run);
    }
    if (queue.some((j) => j.status === 'pending'
        || j.status === 'running')) {
      // Watchdog: recover stale running jobs even if no new
      // download arrives to trigger a pump.
      await this.state.storage.setAlarm(Date.now() + 60000);
    }
  }
  async alarm() {
    const queue = await this.state.storage.get('queue');
    if (queue && queue.length) { await this._pump(); return; }
    const job = await this.state.storage.get('job');
    if (!job || !job.update) return;
    await this.state.storage.delete('job');
    const origin = (job.origin && /^https?:\/\//i.test(job.origin))
      ? job.origin : 'https://grovemusicb.numberpey1.workers.dev';
    await handleBotRequest(new Request(origin + '/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-grove-job': '1' },
      body: JSON.stringify(job.update)
    }), this.env, null);
  }
}

export const groveMusicWorker = {
  /**
   * @param {Request} req
   * @param {any} env
   * @param {any} [ctx]
   * @returns {Promise<Response>}
   */
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

    // Telegram's WebView may request a favicon before loading /app. This
    // static no-content response must never trigger D1 initialization.
    if (url.pathname === '/favicon.ico' && (req.method === 'GET' || req.method === 'HEAD')) {
      return new Response(null, {
        status: 204,
        headers: { 'Cache-Control': 'public, max-age=86400' },
      });
    }

    // Serve the Mini App shell and JavaScript bundle before touching D1.
    // The previous order forced every first /app request to wait for all bot
    // schema migrations; a transient D1 cold-start/reset could therefore make
    // Telegram's first WebView navigation fail with ERR_CONNECTION_RESET.
    if (
      url.pathname === '/' && req.method === 'GET' ||
      url.pathname.startsWith('/app') ||
      url.pathname.startsWith('/api/app') ||
      url.pathname.startsWith('/api/prefs/') ||
      url.pathname.startsWith('/audio/')
    ) {
      try {
        return await handleMiniApp(req, env, ctx);
      } catch (error) {
        console.error('Mini App request failed:', error && error.stack ? error.stack : error);
        return new Response('Grove is temporarily unavailable. Please refresh and try again.', {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'Retry-After': '2',
          },
        });
      }
    }

    try {
      await ensureSchema(env);
    } catch (error) {
      console.error('Grove schema initialization failed:', error && error.stack ? error.stack : error);
      return new Response('Grove is temporarily unavailable. Please retry.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '2' },
      });
    }

    if (req.method === 'POST') {
      // Telegram webhook (mini-app routes were handled above). Fail closed:
      // without a configured secret anyone could POST a forged update and
      // impersonate an admin, so refuse updates until it is set. Deploying
      // this requires TELEGRAM_WEBHOOK_SECRET in Cloudflare AND setWebhook
      // with the same secret_token, otherwise the bot receives nothing.
      const expectedSecret = String(env.TELEGRAM_WEBHOOK_SECRET || '');
      if (!expectedSecret) {
        return new Response('Webhook secret not configured', { status: 503 });
      }
      const receivedSecret = String(req.headers.get('X-Telegram-Bot-Api-Secret-Token') || '');
      let secretDiff = receivedSecret.length ^ expectedSecret.length;
      for (let i = 0; i < Math.max(receivedSecret.length, expectedSecret.length); i++) {
        secretDiff |= (receivedSecret.charCodeAt(i) || 0) ^ (expectedSecret.charCodeAt(i) || 0);
      }
      if (secretDiff !== 0) {
        return new Response('Unauthorized', { status: 401 });
      }
    }

    return handleBotRequest(req, env, ctx);
  },

  /**
   * @param {any} event
   * @param {any} env
   * @param {any} [ctx]
   */
  async scheduled(event, env, ctx) {
    await ensureSchema(env);
    try {
      await ensureWebhookForCurrentToken(env);
    } catch (e) {
      console.error('webhook self-heal error:', e && e.message ? e.message : e);
    }
    const now = Math.floor(Date.now() / 1000);
    
    const { results } = await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 10').bind(now).all();
    for (const row of results || []) {
      try {
        await publishPending(JSON.parse(row.data), env);
      } catch (e) {
        // Keep the row so a failed publish can be retried on the next tick;
        // never delete a scheduled post that was not actually published.
        console.error('Scheduled post publish failed for schedule id ' + row.id + ':', e && e.message ? e.message : e);
        continue;
      }
      try {
        await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run();
      } catch (e) {
        console.error('Failed to delete published schedule id ' + row.id + ':', e && e.message ? e.message : e);
      }
    }

    try {
      await processDuePlaylistSchedules(env);
    } catch (e) {
      console.error('scheduled playlist post error:', e);
    }

    // Automatically resume any pending multi-wave /setgener job on cron ticks
    try {
      const job = await getActiveAutoGenreJob(env);
      if (job && !job.stopRequested && isAdminUser(job.chatId)) {
        const isStaleRunning = job.status === 'running' && (Date.now() - (Number(job.lockTs) || 0) > 75000);
        if (job.status === 'continuing' || isStaleRunning) {
          await processAutoGenreWave(env, { job, lang: job.lang || 'fa', forceTakeover: isStaleRunning });
        }
      }
    } catch (e) {
      console.error('scheduled autogenre error:', e);
    }

    try {
      await processChannelButtonUpdate(env);
    } catch (e) {
      console.error('scheduled channel button update error:', e);
    }

    // Register Grove's public key on the overflow info-cache Worker
    // (second Cloudflare account) as soon as possible after deploy;
    // no-op once registered.
    try {
      if (searchChoice.ensureInfoOverflow) {
        await searchChoice.ensureInfoOverflow(env);
      }
    } catch (e) {
      console.error('info overflow register error:', e);
    }

    // Hourly metadata ingestion (popular/new track information only,
    // no audio): runs only on its dedicated hourly cron trigger; the
    // function itself also guards once-per-hour in D1.
    if (event && event.cron === '17 * * * *') {
      try {
        await searchChoice.ingestDailyMetadata(env);
      } catch (e) {
        console.error('scheduled metadata ingestion error:', e);
      }
    }

    // Opt-in Daily Mix notifications (strictly opt-in via user_preferences.daily_mix_notify = 1)
    try {
      await dispatchOptInDailyMixNotifications(env);
    } catch (e) {
      console.error('scheduled daily mix notify error:', e);
    }
  }
};

/**
 * @param {any} env
 * @param {string | null} [originOverride]
 */
/**
 * Re-register the Telegram webhook whenever BOT_TOKEN changes (e.g. after a
 * token rotation in BotFather + Cloudflare secrets). Compares a SHA-256 hash
 * of the current token with the hash stored at last successful setWebhook;
 * secret values themselves are never logged or stored.
 * @param {any} env
 */
export async function ensureWebhookForCurrentToken(env) {
  if (!env || !env.MY_DB || !env.BOT_TOKEN) return { skipped: true };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(env.BOT_TOKEN)));
  const tokenHash = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  let stored = '';
  try {
    const row = await env.MY_DB.prepare("SELECT value FROM settings WHERE key='webhook_token_hash_v4'").first();
    stored = row && row.value ? String(row.value) : '';
  } catch (e) {}
  if (stored === tokenHash) return { unchanged: true };
  const res = await tgApi('setWebhook', {
    url: 'https://grovemusicb.numberpey1.workers.dev/',
    secret_token: env.TELEGRAM_WEBHOOK_SECRET || undefined,
    allowed_updates: ['message', 'channel_post', 'callback_query', 'inline_query', 'chosen_inline_result', 'chat_member', 'my_chat_member'],
    // 40 is Telegram's default and only parallelises across chats;
    // one chat's updates arrive in order, so unblocking buttons
    // during a download is done by the GroveJobDO queue, not this.
    // webhook_token_hash_v4 forces one re-register with this setting.
    max_connections: 40,
    drop_pending_updates: false,
  }, env);
  if (!res || res.ok !== true) throw new Error('setWebhook not ok');
  await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('webhook_token_hash_v4',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(tokenHash).run();
  try {
    const info = await tgApi('getWebhookInfo', {}, env);
    const r = (info && info.result) || {};
    console.log('webhook re-registered url=' + String(r.url || '') + ' pending=' + String(r.pending_update_count ?? '') + (r.last_error_message ? ' last_error=' + String(r.last_error_message) : ''));
  } catch (e) {
    console.error('getWebhookInfo after setWebhook failed:', e && e.message ? e.message : e);
  }
  return { updated: true };
}

export async function dispatchOptInDailyMixNotifications(env, originOverride = '') {
  if (!env || !env.MY_DB || !env.BOT_TOKEN) return { sent: 0 };
  const dayKey = getTehranDayKey();
  let origin = originOverride || env.APP_URL || env.WORKER_URL || '';
  if (!origin) {
    try {
      const sRow = await env.MY_DB.prepare("SELECT value FROM settings WHERE key='app_origin'").first();
      if (sRow && sRow.value) origin = sRow.value;
    } catch (e) {}
  }
  if (!origin) origin = 'https://' + BOT_USERNAME + '.workers.dev';

  let optedUsers = [];
  try {
    const res = await env.MY_DB.prepare(
      "SELECT user_id FROM user_preferences WHERE daily_mix_notify = 1 AND (last_notified_day IS NULL OR last_notified_day != '') AND (last_notified_day IS NULL OR last_notified_day != ?) LIMIT 25"
    ).bind(dayKey).all();
    optedUsers = (res && res.results) || [];
  } catch (e) {
    return { sent: 0 };
  }
  if (!optedUsers.length) return { sent: 0 };

  let catalog = [];
  try {
    const cRes = await env.MY_DB.prepare(
      'SELECT rowid AS id, file_id, title, artist, album, genre, artwork_url, source, owner_id, created_at FROM songs ORDER BY rowid DESC LIMIT 400'
    ).all();
    catalog = (cRes && cRes.results) || [];
  } catch (e) {}

  let sentCount = 0;
  const nowSec = Math.floor(Date.now() / 1000);
  for (const row of optedUsers) {
    const userId = String(row.user_id || '').trim();
    const numId = Number(userId);
    if (!userId || !Number.isFinite(numId) || numId <= 0) continue;

    try {
      if (catalog.length > 0) {
        const existingMix = await env.MY_DB.prepare(
          'SELECT song_ids_json FROM daily_mixes WHERE user_id=? AND day_key=?'
        ).bind(userId, dayKey).first();
        if (!existingMix) {
          const evRes = await env.MY_DB.prepare(
            'SELECT song_id, event_type, played_seconds, created_at FROM listening_events WHERE user_id=? ORDER BY created_at DESC LIMIT 300'
          ).bind(userId).all();
          const favRes = await env.MY_DB.prepare(
            'SELECT song_id FROM user_favorites WHERE user_id=?'
          ).bind(userId).all();
          const plan = computeDailyMixPlan(
            catalog,
            (evRes && evRes.results) || [],
            ((favRes && favRes.results) || []).map(r => Number(r.song_id)),
            dayKey
          );
          await env.MY_DB.prepare(
            'INSERT INTO daily_mixes(user_id, day_key, song_ids_json, breakdown_json, created_at, refreshed_count) VALUES(?,?,?,?,?,0) ON CONFLICT(user_id, day_key) DO NOTHING'
          ).bind(userId, dayKey, JSON.stringify(plan.trackIds || []), JSON.stringify(plan.breakdown || {}), nowSec).run();
        }
      }

      const l = await getUserLang(numId, env);
      const notifyText = l === 'fa'
        ? '✨ <b>Grove Daily Mix امروز شما آماده شد!</b>\n\n۲۰ آهنگ تازه بر اساس سلیقه و گوش‌دادن‌های اخیرتان انتخاب شده است.'
        : l === 'ru'
          ? '✨ <b>Ваш Grove Daily Mix на сегодня готов!</b>\n\n20 треков, подобранных специально под ваш вкус.'
          : l === 'ar'
            ? '✨ <b>مزيج Grove اليومي الخاص بك جاهز الآن!</b>\n\nتم اختيار ٢٠ أغنية تناسب ذوقك اليوم.'
            : '✨ <b>Your Grove Daily Mix is ready!</b>\n\n20 personalized tracks curated from your recent listening.';
      const btnLabel = l === 'fa' ? '✨ باز کردن Daily Mix' : (l === 'ru' ? '✨ Открыть Daily Mix' : (l === 'ar' ? '✨ فتح Daily Mix' : '✨ OPEN DAILY MIX'));

      await sendMiniAppLaunchMessage(numId, l, origin, env, {
        tab: 'dailymix',
        extraParams: { startapp: 'dailymix' },
        text: notifyText,
        btnText: btnLabel
      });

      await env.MY_DB.prepare(
        'UPDATE user_preferences SET last_notified_day=?, updated_at=? WHERE user_id=?'
      ).bind(dayKey, nowSec, userId).run();
      sentCount++;
    } catch (e) {
      console.error('Daily Mix notify error for user', userId, e);
    }
  }
  return { sent: sentCount };
}

export default groveMusicWorker;