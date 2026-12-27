// Grove search-choice feature (admin «پست در کانال / جستجوی آهنگ»).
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
const DEFAULT_BACKEND_URL = 'https://dl.grovemusic.kdns.fr';

const SOURCE_LABEL = {
  spotify: '🟢 Spotify',
  ytmusic: '🔴 YouTube Music',
  soundcloud: '🟠 SoundCloud'
};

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
    getState, setState, signAudioStreamToken,
    handleAudioMessage, getUserLang, T
  } = deps;
  const fetchFn = deps.fetchFn || ((...args) => fetch(...args));
  const now = deps.now || (() => Date.now());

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

  function choiceKeyboard(draftId) {
    return {
      inline_keyboard: [[
        btn('📣 پست در کانال', { callback_data: 'sc:post:' + draftId }, 'primary'),
        btn('🔍 جستجوی آهنگ', { callback_data: 'sc:search:' + draftId }, 'success')
      ]]
    };
  }

  // ---- Intercept: admin audio/video -> choice buttons ----------------------
  // Returns true when the message was taken over by this feature.
  // Any doubt (flag off, non-admin, active admin state, error) -> false,
  // and the caller runs the previous behaviour unchanged.
  async function maybeInterceptMedia(m, origin, env, senderIsAdmin) {
    try {
      if (!senderIsAdmin || !m || !m.chat) return false;
      const kind = m.audio ? 'audio' : (m.video || m.video_note) ? 'video' : null;
      if (!kind) return false;
      if (!(await flagEnabled(env))) return false;
      const state = await getState(m.chat.id, env);
      if (state && state.state_type) return false; // mysongs/playlist/version/...

      const media = m.audio || m.video || m.video_note;
      const draftId = newId();
      const draft = {
        adminId: Number((m.from && m.from.id) || m.chat.id),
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
        createdAt: now(),
        status: 'pending'
      };
      await settingSet(env, 'sc_draft_' + draftId, JSON.stringify(draft));
      await tgApi('sendMessage', {
        chat_id: m.chat.id,
        text: kind === 'video'
          ? '🎬 ویدیو دریافت شد. چیکار کنم؟'
          : '🎵 فایل صوتی دریافت شد. چیکار کنم؟',
        reply_to_message_id: m.message_id || undefined,
        reply_markup: choiceKeyboard(draftId)
      }, env);
      return true;
    } catch (e) {
      console.error('search_choice intercept error:', e && e.message ? e.message : e);
      return false;
    }
  }

  // ---- «پست در کانال»: replay existing path unchanged -----------------------
  async function doPost(draft, origin, env) {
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
    await tgApi('sendMessage', {
      chat_id: draft.chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [[
          btn('📣 پست در کانال', { callback_data: 'sc:post:' + draftId }, 'primary')
        ]]
      }
    }, env);
  }

  async function doSearch(draft, draftId, origin, env) {
    const chatId = draft.chatId;
    const { key } = backendConfig(env);
    if (!key) {
      await offerPostAgain(env, draft, draftId,
        '⚠️ بخش جستجو هنوز پیکربندی نشده (DOWNLOADER_API_KEY تنظیم نشده).');
      return;
    }
    await tgApi('sendMessage', {
      chat_id: chatId, text: '🔍 در حال شناسایی آهنگ…'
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
        '⚠️ شناسایی آهنگ انجام نشد؛ سرویس شناسایی جواب نداد.');
      return;
    }
    const title = String(rec.title || '').trim();
    const artist = String(rec.artist || '').trim();
    if (!rec.found || !title) {
      await offerPostAgain(env, draft, draftId,
        '❌ آهنگ شناسایی نشد.');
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
        limit: 10
      }, 60000);
      search = await r.json().catch(() => null);
      if (!r.ok || !search || search.ok !== true) search = null;
    } catch (e) { search = null; }

    const results = search && Array.isArray(search.results) ? search.results : [];
    if (!results.length) {
      await offerPostAgain(env, draft, draftId,
        '🎵 شناسایی شد: <b>' + escapeHtml(artist) + ' - ' + escapeHtml(title) +
        '</b>\nولی توی منابع نتیجه‌ای پیدا نشد.');
      return;
    }

    const resultsId = newId();
    await settingSet(env, 'sc_results_' + resultsId, JSON.stringify({
      adminId: draft.adminId,
      chatId,
      draftId,
      identified: { title, artist },
      results,
      createdAt: now()
    }));

    const rows = results.map((res, i) => {
      const label = [
        SOURCE_LABEL[res.source] || res.source,
        [res.artist, res.title].filter(Boolean).join(' - '),
        (res.version_tags && res.version_tags.length)
          ? '(' + res.version_tags.join(', ') + ')' : '',
        fmtDuration(res.duration_ms)
      ].filter(Boolean).join(' · ');
      return [btn(label.slice(0, 120),
        { callback_data: 'sc:dl:' + resultsId + ':' + i }, 'primary')];
    });
    rows.push([btn('📣 پست در کانال',
      { callback_data: 'sc:post:' + draftId }, 'success')]);

    await tgApi('sendMessage', {
      chat_id: chatId,
      text: '🎵 شناسایی شد: <b>' + escapeHtml(artist) + ' - ' + escapeHtml(title) +
        '</b>\nدقیق‌ترین نتیجه‌ها از هر سه منبع؛ روی هرکدوم بزنی دقیقاً همون فایل فرستاده می‌شه:',
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: rows }
    }, env);
  }

  // ---- Download chosen result (exact snapshot only) ------------------------
  async function doDownload(cq, resultsId, index, env) {
    const chatId = cq.message.chat.id;
    const raw = await settingGet(env, 'sc_results_' + resultsId);
    let session = null;
    try { session = raw ? JSON.parse(raw) : null; } catch (e) { session = null; }
    if (!session || now() - Number(session.createdAt || 0) > RESULTS_TTL_MS) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '⏳ این دکمه‌ها منقضی شدن؛ فایل رو دوباره بفرست.'
      }, env);
      return;
    }
    if (Number(session.adminId) !== Number(cq.from.id)) return;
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
        text: '⚠️ بخش دانلود هنوز پیکربندی نشده (DOWNLOADER_API_KEY تنظیم نشده).'
      }, env);
      return;
    }

    await tgApi('sendMessage', {
      chat_id: chatId, text: '⬇️ در حال دانلود نسخه دقیق…'
    }, env);

    let resp;
    try {
      resp = await backendPost(env, '/download',
        { result_id: snapshot.result_id, snapshot }, 300000);
    } catch (e) {
      await tgApi('sendMessage', {
        chat_id: chatId, text: '⚠️ دانلود انجام نشد؛ سرویس دانلود جواب نداد.'
      }, env);
      return;
    }

    if (resp.status === 409) {
      // Mismatch / no exact match: send NOTHING, keep other buttons usable.
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '❌ نسخه دقیق این آهنگ پیدا نشد؛ فایلی فرستاده نشد. یکی از نتیجه‌های دیگه رو امتحان کن.'
      }, env);
      return;
    }
    if (!resp.ok) {
      await tgApi('sendMessage', {
        chat_id: chatId,
        text: '⚠️ دانلود انجام نشد (خطای سرویس دانلود).'
      }, env);
      return;
    }

    const bytes = await resp.arrayBuffer();
    const blob = new Blob([bytes], { type: 'audio/mpeg' });
    const filename = ([snapshot.artist, snapshot.title].filter(Boolean).join(' - ')
      || 'song').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.mp3';
    const sent = await tgApiForm('sendAudio', {
      chat_id: chatId,
      title: snapshot.title || '',
      performer: snapshot.artist || ''
    }, 'audio', blob, filename, env);
    const fileId = sent && sent.result && sent.result.audio
      ? sent.result.audio.file_id : null;
    if (fileId) {
      try { await settingSet(env, cacheKey, fileId); } catch (e) { /* cache only */ }
    }
  }

  // ---- Callback routing ('sc:' prefix, admin-only, always ack) -------------
  async function handleCallback(cq, origin, env) {
    const ack = (txt, alert) => tgApi('answerCallbackQuery', {
      callback_query_id: cq.id, text: txt, show_alert: !!alert
    }, env).catch(() => {});
    try {
      if (!isAdminUser(cq.from && cq.from.id)) {
        await ack('⛔️ فقط ادمین.', true);
        return true;
      }
      const parts = String(cq.data || '').split(':');
      const action = parts[1];

      if (action === 'post' || action === 'search') {
        const draftId = parts[2] || '';
        const loaded = await loadDraft(env, draftId);
        if (loaded && Number(loaded.draft.adminId) !== Number(cq.from.id)) {
          await ack('⛔️ این دکمه مال ادمین دیگه‌ایه.', true);
          return true;
        }
        const claimed = await claimDraft(env, draftId,
          action === 'post' ? ['pending', 'search'] : ['pending'], action);
        if (!claimed) {
          await ack('⏳ این انتخاب قبلاً انجام شده یا منقضی شده.', true);
          return true;
        }
        await ack(action === 'post' ? '📣 در حال آماده‌سازی پست…' : '🔍 جستجو شروع شد…');
        if (action === 'post') await doPost(claimed, origin, env);
        else await doSearch(claimed, draftId, origin, env);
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
      await ack('⚠️ خطا پیش اومد.', true);
      return true;
    }
  }

  return { maybeInterceptMedia, handleCallback, flagEnabled };
}
