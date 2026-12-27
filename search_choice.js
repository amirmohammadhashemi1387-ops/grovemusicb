// Grove search-choice feature for everyone:
//   admin audio/video -> «پست در کانال / جستجوی آهنگ»
//   user audio        -> «افزودن به مینی‌اپ / جستجوی آهنگ»
//   user video        -> «جستجوی آهنگ»
// Non-admins pass the bot's existing membership gate (admins exempt)
// and a small per-user search cooldown.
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

export function createSearchChoice(deps) {
  const {
    tgApi, tgApiForm, btn, escapeHtml, isAdminUser,
    getState, setState, clearState, signAudioStreamToken,
    handleAudioMessage, handleMySongsIncomingAudio,
    checkMembership, sendForceJoin, getUserLang, T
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
    if (kind === 'audio') {
      return btn(L.add_miniapp, { callback_data: 'sc:post:' + draftId }, 'primary');
    }
    return null; // user video: search only
  }

  function choiceKeyboard(draftId, isAdmin, kind, lang) {
    const row = [];
    const primary = primaryButton(draftId, isAdmin, kind, lang);
    if (primary) row.push(primary);
    row.push(btn(str(lang).search, { callback_data: 'sc:search:' + draftId }, 'success'));
    return { inline_keyboard: [row] };
  }

  // ---- Intercept: audio/video -> choice buttons (admin + users) -----------
  // Returns true when the message was taken over by this feature.
  // Any doubt (flag off, active state incl. mysongs_upload, error) ->
  // false, and the caller runs the previous behaviour unchanged.
  async function maybeInterceptMedia(m, origin, env, senderIsAdmin) {
    try {
      if (!m || !m.chat) return false;
      const kind = m.audio ? 'audio' : (m.video || m.video_note) ? 'video' : null;
      if (!kind) return false;
      if (!(await flagEnabled(env))) return false;
      const state = await getState(m.chat.id, env);
      if (state && state.state_type) return false; // mysongs/playlist/version/...
      const senderId = Number((m.from && m.from.id) || m.chat.id);
      if (!senderIsAdmin && !(await membershipOk(senderId, env))) {
        // Same force-join the mini-app flow sends today.
        if (sendForceJoin) await sendForceJoin(m.chat.id, env);
        return true;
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
        status: 'pending'
      };
      await settingSet(env, 'sc_draft_' + draftId, JSON.stringify(draft));
      await tgApi('sendMessage', {
        chat_id: m.chat.id,
        text: kind === 'video' ? str(draft.lang).got_video : str(draft.lang).got_audio,
        reply_to_message_id: m.message_id || undefined,
        reply_markup: choiceKeyboard(draftId, !!senderIsAdmin, kind, draft.lang)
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
    const primary = primaryButton(draftId, draft.isAdmin !== false, draft.kind, lang);
    const button = primary ||
      btn(str(lang).search, { callback_data: 'sc:search:' + draftId }, 'success');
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
      const year = Number(res.year);
      const label = ([res.artist, res.title].filter(Boolean).join(' - ') || '🎵')
        + (year >= 1900 && year <= 2099 ? ' (' + year + ')' : '');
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
    const primary = session.draftId
      ? primaryButton(session.draftId, session.isAdmin !== false,
          session.kind, lang)
      : null;
    if (primary) rows.push([primary]);
    return rows;
  }

  async function doPage(cq, resultsId, page, env) {
    const chatId = cq.message.chat.id;
    const raw = await settingGet(env, 'sc_results_' + resultsId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = await langOf(chatId, env, session && session.lang);
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await tgApi('sendMessage', { chat_id: chatId, text: str(lang).expired }, env);
      return;
    }
    if (Number(session.userId || session.adminId) !== Number(cq.from.id)) return;
    if (!(await membershipOk(cq.from.id, env))) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    if (!session.kind && session.draftId) {
      const loaded = await loadDraft(env, session.draftId).catch(() => null);
      if (loaded) session.kind = loaded.draft.kind;
    }
    try {
      await tgApi('editMessageText', {
        chat_id: chatId,
        message_id: cq.message.message_id,
        text: resultsText(session, page, lang),
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: resultsRows(session, resultsId, page, lang) }
      }, env);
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
  async function doDownload(cq, resultsId, index, env) {
    const chatId = cq.message.chat.id;
    const raw = await settingGet(env, 'sc_results_' + resultsId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = await langOf(chatId, env, session && session.lang);
    const L = str(lang);
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.expired }, env);
      return;
    }
    if (Number(session.userId || session.adminId) !== Number(cq.from.id)) return;
    if (!(await membershipOk(cq.from.id, env))) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    const snapshot = (session.results || [])[index];
    if (!snapshot || !snapshot.result_id) return;

    const cacheKey = 'sc_cache_' + hashKey(snapshot.result_id);
    const cachedFileId = await settingGet(env, cacheKey).catch(() => null);
    if (cachedFileId) {
      await tgApi('sendAudio', {
        chat_id: chatId,
        audio: cachedFileId,
        title: snapshot.title || undefined,
        performer: snapshot.artist || undefined
      }, env);
      return;
    }

    const { key } = backendConfig(env);
    if (!key) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: L.not_configured
      }, env);
      return;
    }

    await tgApi('sendMessage', {
      chat_id: chatId, text: L.downloading
    }, env);

    let resp;
    try {
      resp = await backendPost(env, '/download-result',
        { result_id: snapshot.result_id, snapshot }, 300000);
    } catch (e) {
      await tgApi('sendMessage', {
        chat_id: chatId, text: L.dl_no_service
      }, env);
      return;
    }

    if (resp.status === 409) {
      // Mismatch / no exact match: send NOTHING, keep other buttons usable.
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: L.dl_no_exact
      }, env);
      return;
    }
    if (!resp.ok) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: L.dl_unavailable
      }, env);
      return;
    }

    const bytes = await resp.arrayBuffer();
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
    let extraFiles;
    if (cover) {
      fields.thumbnail = 'attach://thumbnail';
      extraFiles = { thumbnail: cover };
    }
    const sent = await tgApiForm('sendAudio', fields,
      'audio', blob, filename, env, extraFiles);
    const fileId = sent && sent.result && sent.result.audio
      ? sent.result.audio.file_id : null;
    if (fileId) {
      try { await settingSet(env, cacheKey, fileId); } catch (e) { /* cache only */ }
    }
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

  async function storeResultsSession(env, userId, chatId, results, header, lang) {
    const resultsId = newId();
    await settingSet(env, 'sc_results_' + resultsId, JSON.stringify({
      userId, adminId: userId, isAdmin: isAdminUser(userId), chatId,
      draftId: null, kind: 'text', header, results, lang,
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

  // Open album/artist/playlist -> its tracks as download buttons.
  async function doOpen(cq, catId, index, env) {
    const chatId = cq.message.chat.id;
    const raw = await settingGet(env, 'sc_cat_' + catId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    const lang = await langOf(chatId, env, session && session.lang);
    const L = str(lang);
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.expired }, env);
      return;
    }
    if (Number(session.userId) !== Number(cq.from.id)) return;
    if (!(await membershipOk(cq.from.id, env))) {
      if (sendForceJoin) await sendForceJoin(chatId, env);
      return;
    }
    const item = (session.items || [])[index];
    const spec = CATALOG[session.type];
    if (!item || !spec) return;
    await tgApi('sendMessage', { chat_id: chatId, text: L.searching }, env);
    const data = await backendJson(env, spec.tracks,
      { [spec.idKey]: item[spec.idKey], limit: SEARCH_LIMIT });
    const results = data && Array.isArray(data.results) ? data.results : [];
    if (!results.length) {
      await tgApi('sendMessage', { chat_id: chatId, text: L.no_results }, env);
      return;
    }
    const name = item.title || item.name || session.query || '';
    await sendTrackList(env, chatId, cq.from.id, results,
      L.collection_header(escapeHtml(name)), lang);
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
          't' + i, res.title || '🎵',
          'Artist: ' + (res.artist || '-') + '\nAlbum: ' + (res.album || '-'),
          res.cover_url,
          '🎵 <b>' + escapeHtml([res.artist, res.title].filter(Boolean).join(' - ')) + '</b>'
            + (res.album ? '\n💿 ' + escapeHtml(res.album) : ''),
          [[btn(L.download_btn, { callback_data: 'sc:dl:' + resultsId + ':' + i }, 'success')]]
        )));
      }

      const catId = newId();
      await settingSet(env, 'sc_cat_' + catId, JSON.stringify({
        userId, type, query, items, lang, createdAt: now()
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
        return inlineArticle(type[0] + i, title, desc, item.cover_url, msg,
          [[btn(L.open_tracks, { callback_data: 'sc:open:' + catId + ':' + i }, 'success')]]);
      }));
    } catch (e) {
      console.error('search_choice inline error:', e && e.message ? e.message : e);
      return answer([]);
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

      if (action === 'post' || action === 'search') {
        const draftId = parts[2] || '';
        const loaded = await loadDraft(env, draftId);
        if (loaded && Number(loaded.draft.userId || loaded.draft.adminId) !== Number(cq.from.id)) {
          await ack(L.not_yours, true);
          return true;
        }
        if (action === 'search' && !(await membershipOk(cq.from.id, env))) {
          await ack(L.join_first, true);
          if (sendForceJoin) await sendForceJoin(cq.message.chat.id, env);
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
          action === 'post' ? ['pending', 'search'] : ['pending'], action);
        if (!claimed) {
          await ack(L.already_done, true);
          return true;
        }
        if (action === 'search' && !isAdminUser(cq.from.id)) {
          try { await settingSet(env, 'sc_cool_' + cq.from.id, String(now())); } catch (e) {}
        }
        await ack(action === 'post' ? L.preparing : L.search_started);
        if (action === 'post') await doPost(claimed, origin, env);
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
        await doOpen(cq, parts[2] || '', Number(parts[3]), env);
        return true;
      }

      if (action === 'dl') {
        await ack('⬇️');
        await doDownload(cq, parts[2] || '', Number(parts[3]), env);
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

  return { maybeInterceptMedia, maybeInterceptText, maybePromptSearch, handleCallback, handleInlineQuery, flagEnabled };
}
