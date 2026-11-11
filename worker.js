// ==========================================
// Grove Music Bot - v5.1 (Final with Security Check)
// ==========================================

// Runtime credentials are supplied through Cloudflare Worker Secrets.
// These module-level values are initialized from this Worker environment at
// the beginning of each request and scheduled invocation.
let BOT_TOKEN = '';
let LASTFM_API_KEY = '';
let SPOTIFY_CLIENT_ID = '';
let SPOTIFY_CLIENT_SECRET = '';
let APIFY_TOKENS = [];

function loadRuntimeSecrets(env) {
  BOT_TOKEN = String(env.BOT_TOKEN || '').trim();
  LASTFM_API_KEY = String(env.LASTFM_API_KEY || '').trim();
  SPOTIFY_CLIENT_ID = String(env.SPOTIFY_CLIENT_ID || '').trim();
  SPOTIFY_CLIENT_SECRET = String(env.SPOTIFY_CLIENT_SECRET || '').trim();
  APIFY_TOKENS = String(env.APIFY_TOKENS || '')
    .split(/[\s,]+/)
    .map(token => token.trim())
    .filter(Boolean);
}

const CHANNEL_ID = '@Grove_street_music';
const CHANNEL_USERNAME = 'Grove_street_music';
const ADMIN_IDS = [1113439693, 8480671643];
const BOT_USERNAME = 'grovemusicbot';
const APIFY_ACTOR = 'dev00~shazam-song-recognition-api';

const W = {
  fa: {
    title: '\u067E\u0644\u06CC\u0631 \u0645\u0648\u0632\u06CC\u06A9 Grove',
    random: '\uD83C\uDFB2 \u0622\u0647\u0646\u06AF \u062A\u0635\u0627\u062F\u0641\u06CC',
    by_genre: '\uD83D\uDCDC \u0627\u0646\u062A\u062E\u0627\u0628 \u0627\u0632 \u0698\u0627\u0646\u0631\u0647\u0627',
    back: '\uD83D\uDD19 \u0628\u0627\u0632\u06AF\u0634\u062A',
    loading: '\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC...',
    no_songs: '\u0622\u0647\u0646\u06AF\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.',
    prev: '\u2B05\uFE0F \u0642\u0628\u0644\u06CC',
    next: '\u0628\u0639\u062F\u06CC \u27A1\uFE0F',
    sending: '\u062F\u0631 \u062D\u0627\u0644 \u0627\u0631\u0633\u0627\u0644...',
    sent: '\u0627\u0631\u0633\u0627\u0644 \u0634\u062F!',
    error: '\u062E\u0637\u0627 \u062F\u0631 \u0627\u0631\u062A\u0628\u0627\u0637',
    select_genre: '\u0698\u0627\u0646\u0631 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F:',
    all: '\u0647\u0645\u0647 \u0622\u0647\u0646\u06AF\u200C\u0647\u0627',
    search: '\uD83D\uDD0D',
    search_ph: '\u0646\u0627\u0645 \u0622\u0647\u0646\u06AF...',
    search_results: '\u0646\u062A\u0627\u06CC\u062C \u062C\u0633\u062A\u062C\u0648'
  },
  en: {
    title: 'Grove Music Player',
    random: '\uD83C\uDFB2 Random Song',
    by_genre: '\uD83D\uDCDC Browse by Genre',
    back: '\uD83D\uDD19 Back',
    loading: 'Loading...',
    no_songs: 'No songs found.',
    prev: '\u2B05\uFE0F Prev',
    next: 'Next \u27A1\uFE0F',
    sending: 'Sending...',
    sent: 'Sent!',
    error: 'Connection Error',
    select_genre: 'Select a Genre:',
    all: 'All Songs',
    search: '\uD83D\uDD0D',
    search_ph: 'Song name...',
    search_results: 'Results'
  },
  ru: {
    title: '\u041F\u043B\u0435\u0435\u0440 Grove',
    random: '\uD83C\uDFB2 \u0421\u043B\u0443\u0447\u0430\u0439\u043D\u0430\u044F \u043F\u0435\u0441\u043D\u044F',
    by_genre: '\uD83D\uDCDC \u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043F\u043E \u0436\u0430\u043D\u0440\u0443',
    back: '\uD83D\uDD19 \u041D\u0430\u0437\u0430\u0434',
    loading: '\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430...',
    no_songs: '\u041F\u0435\u0441\u043D\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B.',
    prev: '\u2B05\uFE0F \u041D\u0430\u0437\u0430\u0434',
    next: '\u0412\u043F\u0435\u0440\u0435\u0434 \u27A1\uFE0F',
    sending: '\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430...',
    sent: '\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E!',
    error: '\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F',
    select_genre: '\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0436\u0430\u043D\u0440:',
    all: '\u0412\u0441\u0435 \u043F\u0435\u0441\u043D\u0438',
    search: '\uD83D\uDD0D',
    search_ph: '\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435...',
    search_results: '\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B'
  },
  ar: {
    title: '\u0645\u0634\u063A\u0644 Grove',
    random: '\uD83C\uDFB2 \u0623\u063A\u0646\u064A\u0629 \u0639\u0634\u0648\u0627\u0626\u064A\u0629',
    by_genre: '\uD83D\uDCDC \u0627\u062E\u062A\u0631 \u062D\u0633\u0628 \u0627\u0644\u0646\u0648\u0639',
    back: '\uD83D\uDD19 \u0631\u062C\u0648\u0639',
    loading: '\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062D\u0645\u064A\u0644...',
    no_songs: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0623\u063A\u0627\u0646\u064A.',
    prev: '\u2B05\uFE0F \u0627\u0644\u0633\u0627\u0628\u0642',
    next: '\u0627\u0644\u062A\u0627\u0644\u064A \u27A1\uFE0F',
    sending: '\u062C\u0627\u0631\u064A \u0627\u0644\u0625\u0631\u0633\u0627\u0644...',
    sent: '\u062A\u0645 \u0627\u0644\u0625\u0631\u0633\u0627\u0644!',
    error: '\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644',
    select_genre: '\u0627\u062E\u062A\u0631 \u0627\u0644\u0646\u0648\u0639:',
    all: '\u0643\u0644 \u0627\u0644\u0623\u063A\u0627\u0646\u064A',
    search: '\uD83D\uDD0D',
    search_ph: '\u0627\u0633\u0645 \u0627\u0644\u0623\u063A\u0646\u064A\u0629...',
    search_results: '\u0627\u0644\u0646\u062A\u0627\u0626\u062C'
  }
};

function buildWidgetHTML(lang) {
  const w = W[lang] || W['fa'];
  return `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  body {
    background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
    color: white; display: flex; justify-content: center; align-items: flex-start; min-height: 100vh; padding: 12px;
  }
  .container {
    background: linear-gradient(160deg, rgba(32, 20, 54, .96), rgba(13, 15, 35, .97));
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(190, 90, 255, .24); border-radius: 24px; padding: 18px 15px 16px;
    width: 100%; max-width: 390px; min-height: 320px; max-height: 92vh; overflow-y: auto;
    box-shadow: 0 22px 55px rgba(0, 0, 0, .48), inset 0 1px rgba(255,255,255,.05);
    text-align: center; display: flex; flex-direction: column; gap: 12px;
  }
  .container::-webkit-scrollbar { width: 4px; }
  .container::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }
  .header { display: flex; flex-direction: column; align-items: center; justify-content: center; margin-bottom: 3px; gap: 5px; }
  .tagline { color: rgba(235,220,255,.62); font-size: 11px; letter-spacing: .4px; }
  .total-badge { display: inline-flex; align-items: center; gap: 6px; margin-top: 5px; padding: 5px 11px; border: 1px solid rgba(176,38,255,.32); border-radius: 30px; background: rgba(176,38,255,.12); color: #e8c8ff; font-size: 11px; }
  .logo {
    font-size: 42px;
    line-height: 1.15;
    filter: saturate(1.55) brightness(1.28) drop-shadow(0 0 5px rgba(214, 91, 255, .95)) drop-shadow(0 0 13px rgba(176, 38, 255, .72));
    animation: pulse 2.4s ease-in-out infinite;
  }
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
  .channel-name {
    font-size: 18px; font-weight: 900; letter-spacing: 1px;
    color: #B026FF;
    text-shadow: 0 0 10px rgba(176, 38, 255, 0.65);
  }
  h2 { font-size: 16px; margin-bottom: 8px; font-weight: 700; line-height: 1.3; }
  .btn { display: block; width: 100%; padding: 13px 12px; margin-bottom: 8px; background: rgba(255, 255, 255, 0.065); color: white; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 14px; font-size: 14px; cursor: pointer; transition: .18s ease; font-family: inherit; flex-shrink: 0; }
  .btn:focus-visible, .nav-btn:focus-visible, .song-item:focus-visible { outline: 2px solid #d65bff; outline-offset: 2px; }
  .btn:hover { background: rgba(255, 255, 255, 0.2); }
  .btn:active { transform: scale(0.98); }
  .btn-primary { background: linear-gradient(100deg, #9d00ff, #c044ff); color: #fff; border: none; font-weight: 800; box-shadow: 0 7px 22px rgba(157,0,255,.24); }
  .btn-primary:hover { background: linear-gradient(100deg, #ad24ff, #d05dff); }
  .btn-secondary { background: linear-gradient(100deg, rgba(176,38,255,.10), rgba(192,68,255,.07)); border: 1px solid rgba(190,90,255,.25); color: rgba(245,232,255,.92); font-weight: 600; }
  .btn-secondary:hover { background: rgba(176,38,255,.18); }
  .song-list { display: flex; flex-direction: column; gap: 7px; margin-bottom: 12px; max-height: 280px; overflow-y: auto; padding-right: 2px; flex-shrink: 0; }
  .song-list::-webkit-scrollbar { width: 4px; }
  .song-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.25); border-radius: 2px; }
  #songContainer { min-height: 230px; transition: opacity .12s ease; }
  #songContainer.is-loading { opacity: .68; }
  #genreContainer { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; max-height: none; overflow: visible; margin-bottom: 12px; padding: 0; }
  #genreContainer .song-item { padding: 12px 9px; text-align: center; border: 1px solid rgba(190,130,255,.18); border-bottom: 2px solid rgba(176,38,255,.72); font-size: 13px; min-height: 54px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; white-space: normal; font-weight: 700; background: rgba(255,255,255,.055); }
  #genreContainer .song-item:last-child { grid-column: 1 / -1; min-height: 56px; font-weight: 800; font-size: 14px; background: linear-gradient(100deg, rgba(157,0,255,.22), rgba(192,68,255,.12)); border: 1px solid rgba(190,90,255,.38); }
  .genre-count { font-size: 10px; color: rgba(232,210,255,.62); font-weight: 500; }
  .song-item { padding: 12px 12px; background: rgba(255,255,255,0.055); border-radius: 12px; font-size: 13px; cursor: pointer; text-align: left; border-left: 3px solid #b026ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: background 0.15s, transform .15s; flex-shrink: 0; }
  .song-item:hover { background: rgba(176,38,255,.14); }
  .song-item:active { background: rgba(176,38,255,.24); transform: scale(.99); }
  .nav-btns { display: flex; gap: 8px; margin-bottom: 10px; flex-shrink: 0; }
  .nav-btn { flex: 1; padding: 11px 8px; background: rgba(176,38,255,.11); border: 1px solid rgba(190,130,255,.2); color: white; border-radius: 11px; cursor: pointer; font-size: 12px; font-family: inherit; }
  .nav-btn:hover { background: rgba(255,255,255,0.2); }
  .status { font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 4px; min-height: 16px; flex-shrink: 0; }
  .hidden { display: none !important; }
  .empty { font-size: 13px; color: rgba(255,255,255,0.6); padding: 20px 0; text-align: center; }
  #menuView { display: flex; flex-direction: column; justify-content: center; flex: 1; min-height: 180px; }
</style>
</head>
<body>
  <div class="container">
    <div class="header"><div class="logo">&#127911;</div><div class="channel-name">Grove Music</div><div class="tagline">MUSIC LIBRARY</div><div class="total-badge">&#9835; <span id="totalSongs">...</span></div></div>
    <div id="menuView">
      <button class="btn btn-primary" id="genreBtn">${w.by_genre}</button>
      <button class="btn btn-secondary" id="randomBtn">${w.random}</button>
    </div>
    <div id="genreView" class="hidden">
      <h2>${w.select_genre}</h2>
      <div class="song-list" id="genreContainer"><div class="empty">${w.loading}</div></div>
      <button class="btn" id="backFromGenreBtn">${w.back}</button>
    </div>
    <div id="listView" class="hidden">
      <h2 id="listTitle"></h2>
      <div class="song-list" id="songContainer"></div>
      <div class="nav-btns" id="navBtns">
        <button class="nav-btn" id="prevBtn">${w.prev}</button>
        <span id="pageIndicator" style="font-size:13px; display:flex; align-items:center; justify-content:center; color:#ccc; min-width:50px;">1 / 1</span>
        <button class="nav-btn" id="nextBtn">${w.next}</button>
      </div>
      <button class="btn" id="backFromListBtn">${w.back}</button>
    </div>
    <div id="statusText" class="status"></div>
  </div>
  <script>
    let currentPage = 0;
    let currentGenre = '';
    const views = ['menuView', 'genreView', 'listView'];
    const status = document.getElementById('statusText');
    const songContainer = document.getElementById('songContainer');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    function showView(id) { views.forEach(v => document.getElementById(v).classList.add('hidden')); document.getElementById(id).classList.remove('hidden'); }
    function showStatus(msg) { status.textContent = msg; }
    function clearStatus() { status.textContent = ''; }
    const genreNames = ['Phonk', 'Funk', 'Hip-Hop', 'Pop', 'Rock', 'Electronic'];
    function loadGenreStats() {
      const box = document.getElementById('genreContainer');
      TelegramWidget.request(JSON.stringify({ action: 'genre_stats' })).then((res) => {
        const data = JSON.parse(res.result || '{}');
        document.getElementById('totalSongs').textContent = Number(data.total || 0).toLocaleString();
        box.innerHTML = '';
        genreNames.forEach((name) => {
          const item = document.createElement('div'); item.className = 'song-item';
          const label = document.createElement('span'); label.textContent = '# ' + name;
          const count = document.createElement('span'); count.className = 'genre-count'; count.textContent = Number((data.genres || {})[name] || 0).toLocaleString() + ' songs';
          item.append(label, count); item.onclick = () => loadSongsByGenre(name, 0); box.appendChild(item);
        });
        const all = document.createElement('div'); all.className = 'song-item';
        const allLabel = document.createElement('span'); allLabel.textContent = '${w.all}';
        const allCount = document.createElement('span'); allCount.className = 'genre-count'; allCount.textContent = Number(data.total || 0).toLocaleString() + ' songs';
        all.append(allLabel, allCount); all.onclick = () => loadSongsByGenre('All', 0); box.appendChild(all);
      }).catch(() => { box.innerHTML = '<div class="empty">${w.error}</div>'; });
    }
    document.getElementById('genreBtn').onclick = () => { showView('genreView'); loadGenreStats(); };
    loadGenreStats();
    document.getElementById('randomBtn').onclick = () => {
      showStatus('${w.sending}');
      TelegramWidget.request(JSON.stringify({ action: 'random' })).then(() => { showStatus('${w.sent}'); setTimeout(clearStatus, 3000); }).catch(() => showStatus('${w.error}'));
    };
    document.getElementById('backFromGenreBtn').onclick = () => showView('menuView');
    document.getElementById('backFromListBtn').onclick = () => showView('genreView');
    function loadSongsByGenre(genre, page) {
      currentGenre = genre; showView('listView');
      document.getElementById('listTitle').textContent = genre === 'All' ? '${w.all}' : '# ' + genre;
      showStatus('${w.loading}'); currentPage = page; songContainer.classList.add('is-loading');
      TelegramWidget.request(JSON.stringify({ action: 'list_by_genre', genre: genre, page: page })).then((res) => {
        clearStatus();
        try {
          const data = JSON.parse(res.result || '{}');
          songContainer.innerHTML = '';
          if (!data.songs || data.songs.length === 0) {
            songContainer.innerHTML = '<div class="empty">${w.no_songs}</div>';
            prevBtn.style.display = page > 0 ? 'block' : 'none'; nextBtn.style.display = 'none';
            songContainer.classList.remove('is-loading'); return;
          }
          data.songs.forEach(song => { const div = document.createElement('div'); div.className = 'song-item'; div.textContent = song.title + ' - ' + song.artist; div.onclick = () => playSong(song.song_id); songContainer.appendChild(div); });
          prevBtn.style.display = page > 0 ? 'block' : 'none'; nextBtn.style.display = data.has_next ? 'block' : 'none';
          document.getElementById('pageIndicator').textContent = 'Page ' + (page + 1) + ' / ' + (data.total_pages || 1);
          songContainer.classList.remove('is-loading');
        } catch(e) { songContainer.classList.remove('is-loading'); showStatus('${w.error}'); }
      }).catch(() => { songContainer.classList.remove('is-loading'); showStatus('${w.error}'); });
    }
    prevBtn.onclick = () => loadSongsByGenre(currentGenre, currentPage - 1);
    nextBtn.onclick = () => loadSongsByGenre(currentGenre, currentPage + 1);
    function playSong(songId) {
      showStatus('${w.sending}');
      try {
        // TelegramWidget.request data is limited to 64 UTF-8 bytes; send a short row ID.
        TelegramWidget.request(JSON.stringify({ action: 'play', id: songId })).then((answer) => {
          let result = {};
          try { result = JSON.parse((answer && answer.result) || '{}'); } catch (e) {}
          if (result.ok) { showStatus('${w.sent}'); setTimeout(clearStatus, 3000); }
          else showStatus(result.error || '${w.error}');
        }).catch((err) => showStatus('${w.error} ' + (err && err.code ? err.code : '')));
      } catch (err) {
        showStatus('${w.error} ' + (err && err.message ? err.message : ''));
      }
    }
  </script>
</body>
</html>
  `;
}

function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function buildChannelLink(msgId) {
  return 'https://t.me/' + CHANNEL_USERNAME + '/' + msgId;
}

const T = {
  fa: {
    welcome: '\uD83D\uDC4B <b>\u0628\u0647 \u0631\u0628\u0627\u062A \u0645\u0648\u0632\u06CC\u06A9 Grove \u062E\u0648\u0634 \u0622\u0645\u062F\u06CC\u062F!</b>\n\n\uD83D\uDD0D \u0646\u0627\u0645 \u0622\u0647\u0646\u06AF \u06CC\u0627 \u062E\u0648\u0627\u0646\u0646\u062F\u0647 \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F.\n\n\uD83D\uDCE2 <b>\u062F\u0633\u062A\u0648\u0631\u0627\u062A:</b>\n\u25AA\uFE0F /player - \u067E\u062E\u0634 \u0645\u0648\u0632\u06CC\u06A9 (\u0648\u06CC\u062C\u062A)\n\u25AA\uFE0F /language - \u062A\u063A\u06CC\u06CC\u0631 \u0632\u0628\u0627\u0646\n\n\uD83C\uDFA7 ',
    lang_changed: '\u2705 \u0632\u0628\u0627\u0646 \u0641\u0627\u0631\u0633\u06CC',
    join_req: '\u26A0\uFE0F <b>\u0627\u0628\u062A\u062F\u0627 \u0639\u0636\u0648 \u06A9\u0627\u0646\u0627\u0644 \u0634\u0648\u06CC\u062F.</b>',
    join_btn: '\uD83D\uDCE2 \u0639\u0636\u0648\u06CC\u062A \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644',
    check_join: '\u2705 \u062A\u0627\u06CC\u06CC\u062F',
    joined: '\u2705 \u062A\u0627\u06CC\u06CC\u062F \u0634\u062F!',
    not_joined: '\u274C \u0639\u0636\u0648 \u0646\u0634\u062F\u0647\u200C\u0627\u06CC\u062F!',
    search_btn: '\uD83D\uDD0D \u062C\u0633\u062A\u062C\u0648',
    search_prompt: '\uD83D\uDD0D \u0646\u0627\u0645 \u0622\u0647\u0646\u06AF \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F:',
    no_results: '\u274C \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.',
    results: '\uD83D\uDD0D <b>\u0646\u062A\u0627\u06CC\u062C:</b>',
    cancel: '\u274C \u0644\u063A\u0648',
    link_btn: '\uD83C\uDFB5 \u0645\u0634\u0627\u0647\u062F\u0647 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644',
    sent: '\u2705 \u0627\u0631\u0633\u0627\u0644 \u0634\u062F!',
    post_channel: '\uD83D\uDCE4 <b>\u0627\u0631\u0633\u0627\u0644 \u0628\u0647 \u06A9\u0627\u0646\u0627\u0644</b>',
    send_now: '\uD83D\uDE80 \u0641\u0648\u0631\u06CC',
    m15: '\u23F0 \u06F1\u06F5 \u062F\u0642\u06CC\u0642\u0647',
    m30: '\u23F0 \u06F3\u06F0 \u062F\u0642\u06CC\u0642\u0647',
    h1: '\u23F0 \u06F1 \u0633\u0627\u0639\u062A',
    h2: '\u23F0 \u06F2 \u0633\u0627\u0639\u062A',
    imported: '\u2705 \u0627\u0636\u0627\u0641\u0647 \u0634\u062F',
    import_prompt: '\uD83D\uDCE5 \u062D\u0627\u0644\u062A \u0627\u06CC\u0645\u067E\u0648\u0631\u062A \u0641\u0639\u0627\u0644 \u0634\u062F. \u0622\u0647\u0646\u06AF \u0628\u0641\u0631\u0633\u062A\u06CC\u062F \u0648 \u062F\u0631 \u0622\u062E\u0631 /done \u0628\u0632\u0646\u06CC\u062F.',
    import_done: '\u2705 \u062A\u0645\u0627\u0645 \u0634\u062F.',
    other_versions: '\uD83C\uDFB5 \u0633\u0627\u06CC\u0631 \u0646\u0633\u062E\u0647\u200C\u0647\u0627',
    add_version: '\u2795 \u0627\u0641\u0632\u0648\u062F\u0646 \u0646\u0633\u062E\u0647',
    del_versions: '\uD83D\uDDD1 \u062D\u0630\u0641',
    select_version: '\uD83C\uDFB5 \u0646\u0633\u062E\u0647 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F:',
    no_versions: '\u274C \u0646\u0633\u062E\u0647 \u062F\u06CC\u06AF\u0631\u06CC \u0646\u06CC\u0633\u062A.',
    done: '\u2705 \u0627\u062A\u0645\u0627\u0645',
    cancel_op: '\u274C \u0644\u063A\u0648',
    close: '\uD83D\uDD19 \u0628\u0633\u062A\u0646',
    del_title: '\uD83D\uDDD1 <b>\u062D\u0630\u0641 \u06A9\u0646:</b>',
    all_del: '\uD83D\uDDD1 <b>\u0647\u0645\u0647 \u062D\u0630\u0641 \u0634\u062F\u0646\u062F</b>',
    del_prefix: '\u274C ',
    ver_recv: '\u2705 \u0646\u0633\u062E\u0647 \u062F\u0631\u06CC\u0627\u0641\u062A \u0634\u062F. \u0641\u0627\u06CC\u0644 \u0628\u0639\u062F\u06CC:',
    send_files: '\uD83D\uDCE5 \u0641\u0627\u06CC\u0644\u200C\u0647\u0627\u06CC \u062F\u06CC\u06AF\u0631 \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F.',
    now_playing: '\uD83C\uDFB6 <b>Now Playing</b>',
    artist: '\uD83D\uDC64 Artist:',
    title: '\uD83C\uDFB5 Title:',
    released: '\uD83D\uDCC5 Released:',
    lyrics: '\uD83D\uDCDC <b>Lyrics:</b>',
    genres: '\uD83C\uDFBC <b>Genres:</b>',
    join_us: '\u0639\u0636\u0648\u06CC\u062A',
    myid: '\uD83C\uDD94 \u0622\u06CC\u062F\u06CC:',
    rec_error: '\u26A0\uFE0F \u062E\u0637\u0627: ',
    not_found: '\u274C \u0634\u0646\u0627\u0633\u0627\u06CC\u06CC \u0646\u0634\u062F.',
    bulkfix: '\uD83D\uDCE6 <b>\u062D\u0627\u0644\u062A \u062A\u0639\u0645\u06CC\u0631 \u0644\u06CC\u0646\u06A9 \u0641\u0639\u0627\u0644 \u0634\u062F</b>\n\n\u0627\u0632 \u0627\u06CC\u0646 \u0628\u0647 \u0628\u0639\u062F \u067E\u0633\u062A\u200C\u0647\u0627\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0631\u0627 \u0628\u0647 \u0627\u06CC\u0646 \u0686\u062A \u0641\u0648\u0631\u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0641\u0642\u0637 \u0644\u06CC\u0646\u06A9\u0634\u0627\u0646 \u0622\u067E\u062F\u06CC\u062A \u0634\u0648\u062F.\n\n\u067E\u0633 \u0627\u0632 \u067E\u0627\u06CC\u0627\u0646\u060C /done \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F.',
    bulkfix_done: '\u2705 \u062D\u0627\u0644\u062A \u062A\u0639\u0645\u06CC\u0631 \u0644\u06CC\u0646\u06A9 \u0628\u0633\u062A\u0647 \u0634\u062F.',
    link_added: '\u2705 \u0644\u06CC\u0646\u06A9 \u0628\u0631\u0627\u06CC \u0622\u0647\u0646\u06AF \u062B\u0628\u062A \u0634\u062F.',
    bulkfix_updated: '\u2705 <b>\u0622\u067E\u062F\u06CC\u062A \u0634\u062F</b>',
    bulkfix_notfound: '\u26A0\uFE0F \u062F\u0631 \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F:',
    invalid_link: '\u274C \u0644\u06CC\u0646\u06A9 \u0646\u0627\u0645\u0639\u062A\u0628\u0631.',
    not_found_name: '\u274C \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F: ',
    db_status: '\uD83D\uDDC4 <b>DB Status</b>',
    usage_setmsg: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setmsg &lt;rowid&gt; &lt;msg_id&gt;</code>\n\nExample: <code>/setmsg 12 453</code>',
    usage_addlink: '\uD83D\uDCDD <b>Usage:</b>\n<code>/addlink &lt;link&gt; &lt;song name&gt;</code>',
    usage_setgenre: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setgener &lt;song name&gt; | &lt;genre&gt;</code>\n\nExample: <code>/setgener Shape of You | Pop</code>',
    must_be_numbers: '\u274C rowid and msg_id must be numbers.',
    row_not_found: '\u274C Row not found: ',
    updated: '\u2705 Updated:',
    no_rows: '\u274C No rows matching: ',
    dedupe_start: '\uD83D\uDD04 \u062F\u0631 \u062D\u0627\u0644 \u0627\u0635\u0644\u0627\u062D \u062A\u06A9\u0631\u0627\u0631\u06CC\u200C\u0647\u0627...',
    dedupe_done: '\u2705 \u0627\u0635\u0644\u0627\u062D \u062A\u06A9\u0631\u0627\u0631\u06CC \u062A\u0645\u0627\u0645 \u0634\u062F.',
    stats_title: '\uD83D\uDCCA <b>\u0622\u0645\u0627\u0631</b>',
    stats_total: '\u06A9\u0644 \u0622\u0647\u0646\u06AF\u200C\u0647\u0627:',
    stats_linked: '\u062F\u0627\u0631\u0627\u06CC \u0644\u06CC\u0646\u06A9:',
    stats_missing: '\u0641\u0627\u0642\u062F \u0644\u06CC\u0646\u06A9:',
    stats_top: '\u0628\u0631\u062A\u0631\u06CC\u0646 \u062E\u0648\u0627\u0646\u0646\u062F\u0647\u200C\u0647\u0627:',
    random_empty: '\u274C \u0622\u0647\u0646\u06AF\u06CC \u062F\u0631 \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u0646\u06CC\u0633\u062A.',
    purge_start: '\uD83E\uDDF9 \u062F\u0631 \u062D\u0627\u0644 \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC...',
    purge_done: '\u2705 \u067E\u0627\u06A9\u0633\u0627\u0632\u06CC \u062A\u0645\u0627\u0645 \u0634\u062F!',
    album_label: '\uD83D\uDCBF Album:',
    video_received: '\uD83C\uDFAC \u0648\u06CC\u062F\u06CC\u0648 \u062F\u0631\u06CC\u0627\u0641\u062A \u0634\u062F. \u0644\u0637\u0641\u0627\u064B \u0644\u06CC\u0646\u06A9 \u067E\u0633\u062A \u06A9\u0627\u0646\u0627\u0644 \u0622\u0647\u0646\u06AF \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F.',
    song_not_found_db: '\u274C \u0622\u0647\u0646\u06AF \u062F\u0631 \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F. \u0644\u0637\u0641\u0627\u064B \u0627\u0628\u062A\u062F\u0627 \u0622\u0647\u0646\u06AF \u0631\u0627 \u0628\u0647 \u0631\u0628\u0627\u062A \u0628\u0641\u0631\u0633\u062A\u06CC\u062F \u062A\u0627 \u062F\u0631 \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u062B\u0628\u062A \u0634\u0648\u062F.',
    invalid_link_format: '\u274C \u0641\u0631\u0645\u062A \u0644\u06CC\u0646\u06A9 \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A.'
  },
  en: {
    welcome: '\uD83D\uDC4B <b>Welcome to Grove Music Bot!</b>\n\n\uD83D\uDD0D Send a song name.\n\n\uD83D\uDCE2 <b>Commands:</b>\n\u25AA\uFE0F /player - Play Music (Widget)\n\u25AA\uFE0F /language - Change Language\n\n\uD83C\uDFA7 ',
    lang_changed: '\u2705 English',
    join_req: '\u26A0\uFE0F <b>Join channel first.</b>',
    join_btn: '\uD83D\uDCE2 Join Channel',
    check_join: '\u2705 Check',
    joined: '\u2705 Confirmed!',
    not_joined: '\u274C Not joined!',
    search_btn: '\uD83D\uDD0D Search',
    search_prompt: '\uD83D\uDD0D Send song name:',
    no_results: '\u274C Not found.',
    results: '\uD83D\uDD0D <b>Results:</b>',
    cancel: '\u274C Cancel',
    link_btn: '\uD83C\uDFB5 View in Channel',
    sent: '\u2705 Sent!',
    post_channel: '\uD83D\uDCE4 <b>Post to Channel</b>',
    send_now: '\uD83D\uDE80 Now',
    m15: '\u23F0 15 min',
    m30: '\u23F0 30 min',
    h1: '\u23F0 1 hour',
    h2: '\u23F0 2 hours',
    imported: '\u2705 Added',
    import_prompt: '\uD83D\uDCE5 Import mode. Send /done when finished.',
    import_done: '\u2705 Done.',
    other_versions: '\uD83C\uDFB5 Other Versions',
    add_version: '\u2795 Add Version',
    del_versions: '\uD83D\uDDD1 Delete',
    select_version: '\uD83C\uDFB5 Select version:',
    no_versions: '\u274C No other versions.',
    done: '\u2705 Done',
    cancel_op: '\u274C Cancel',
    close: '\uD83D\uDD19 Close',
    del_title: '\uD83D\uDDD1 <b>Delete:</b>',
    all_del: '\uD83D\uDDD1 <b>All deleted</b>',
    del_prefix: '\u274C ',
    ver_recv: '\u2705 Version received. Next file:',
    send_files: '\uD83D\uDCE5 Send more files.',
    now_playing: '\uD83C\uDFB6 <b>Now Playing</b>',
    artist: '\uD83D\uDC64 Artist:',
    title: '\uD83C\uDFB5 Title:',
    released: '\uD83D\uDCC5 Released:',
    lyrics: '\uD83D\uDCDC <b>Lyrics:</b>',
    genres: '\uD83C\uDFBC <b>Genres:</b>',
    join_us: 'Join',
    myid: '\uD83C\uDD94 ID:',
    rec_error: '\u26A0\uFE0F Error: ',
    not_found: '\u274C Not recognized.',
    bulkfix: '\uD83D\uDCE6 <b>Link Fix Mode Activated</b>\n\nForward channel posts to this chat. The bot will ONLY update their links without posting.\n\nSend /done when finished.',
    bulkfix_done: '\u2705 Link Fix Mode closed.',
    link_added: '\u2705 Link added.',
    bulkfix_updated: '\u2705 <b>Updated</b>',
    bulkfix_notfound: '\u26A0\uFE0F Not found in DB:',
    invalid_link: '\u274C Invalid link.',
    not_found_name: '\u274C Not found: ',
    db_status: '\uD83D\uDDC4 <b>DB Status</b>',
    usage_setmsg: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setmsg &lt;rowid&gt; &lt;msg_id&gt;</code>\n\nExample: <code>/setmsg 12 453</code>',
    usage_addlink: '\uD83D\uDCDD <b>Usage:</b>\n<code>/addlink &lt;link&gt; &lt;song name&gt;</code>',
    usage_setgenre: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setgener &lt;song name&gt; | &lt;genre&gt;</code>\n\nExample: <code>/setgener Shape of You | Pop</code>',
    must_be_numbers: '\u274C rowid and msg_id must be numbers.',
    row_not_found: '\u274C Row not found: ',
    updated: '\u2705 Updated:',
    no_rows: '\u274C No rows matching: ',
    dedupe_start: '\uD83D\uDD04 Fixing duplicates...',
    dedupe_done: '\u2705 Dedupe completed.',
    stats_title: '\uD83D\uDCCA <b>Statistics</b>',
    stats_total: 'Total songs:',
    stats_linked: 'With link:',
    stats_missing: 'Missing link:',
    stats_top: 'Top artists:',
    random_empty: '\u274C No songs in DB.',
    purge_start: '\uD83E\uDDF9 Cleaning duplicates...',
    purge_done: '\u2705 Purge complete!',
    album_label: '\uD83D\uDCBF Album:',
    video_received: '\uD83C\uDFAC Video received. Please send the channel post link of the song.',
    song_not_found_db: '\u274C Song not found in DB. Please add it first.',
    invalid_link_format: '\u274C Invalid link format.'
  },
  ru: {
    welcome: '\uD83D\uDC4B <b>\u0414\u043E\u0431\u0440\u043E \u043F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C \u0432 Grove Music Bot!</b>\n\n\uD83D\uDD0D \u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0435\u0441\u043D\u0438.\n\n\uD83D\uDCE2 <b>\u041A\u043E\u043C\u0430\u043D\u0434\u044B:</b>\n\u25AA\uFE0F /player - \u041F\u043B\u0435\u0435\u0440\n\u25AA\uFE0F /language - \u042F\u0437\u044B\u043A\n\n\uD83C\uDFA7 ',
    lang_changed: '\u2705 \u0420\u0443\u0441\u0441\u043A\u0438\u0439',
    join_req: '\u26A0\uFE0F <b>\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u043E\u0434\u043F\u0438\u0448\u0438\u0442\u0435\u0441\u044C.</b>',
    join_btn: '\uD83D\uDCE2 \u041F\u043E\u0434\u043F\u0438\u0441\u0430\u0442\u044C\u0441\u044F',
    check_join: '\u2705 \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C',
    joined: '\u2705 \u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E!',
    not_joined: '\u274C \u041D\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u044B!',
    search_btn: '\uD83D\uDD0D \u041F\u043E\u0438\u0441\u043A',
    search_prompt: '\uD83D\uDD0D \u041E\u0442\u043F\u0440\u0430\u0432\u044C\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435:',
    no_results: '\u274C \u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E.',
    results: '\uD83D\uDD0D <b>\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B:</b>',
    cancel: '\u274C \u041E\u0442\u043C\u0435\u043D\u0430',
    link_btn: '\uD83C\uDFB5 \u041F\u043E\u0441\u043C\u043E\u0442\u0440\u0435\u0442\u044C',
    sent: '\u2705 \u041E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E!',
    post_channel: '\uD83D\uDCE4 <b>\u041F\u043E\u0441\u0442</b>',
    send_now: '\uD83D\uDE80 \u0421\u0435\u0439\u0447\u0430\u0441',
    m15: '\u23F0 15 \u043C\u0438\u043D',
    m30: '\u23F0 30 \u043C\u0438\u043D',
    h1: '\u23F0 1 \u0447\u0430\u0441',
    h2: '\u23F0 2 \u0447\u0430\u0441\u0430',
    imported: '\u2705 \u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E',
    import_prompt: '\uD83D\uDCE5 \u0420\u0435\u0436\u0438\u043C \u0438\u043C\u043F\u043E\u0440\u0442\u0430.',
    import_done: '\u2705 \u0413\u043E\u0442\u043E\u0432\u043E.',
    other_versions: '\uD83C\uDFB5 \u0414\u0440\u0443\u0433\u0438\u0435',
    add_version: '\u2795 \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C',
    del_versions: '\uD83D\uDDD1 \u0423\u0434\u0430\u043B\u0438\u0442\u044C',
    select_version: '\uD83C\uDFB5 \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435:',
    no_versions: '\u274C \u041D\u0435\u0442.',
    done: '\u2705 \u0413\u043E\u0442\u043E\u0432\u043E',
    cancel_op: '\u274C \u041E\u0442\u043C\u0435\u043D\u0430',
    close: '\uD83D\uDD19 \u0417\u0430\u043A\u0440\u044B\u0442\u044C',
    del_title: '\uD83D\uDDD1 <b>\u0423\u0434\u0430\u043B\u0438\u0442\u044C:</b>',
    all_del: '\uD83D\uDDD1 <b>\u0412\u0441\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u043E</b>',
    del_prefix: '\u274C ',
    ver_recv: '\u2705 \u0412\u0435\u0440\u0441\u0438\u044F \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430.',
    send_files: '\uD83D\uDCE5 \u0424\u0430\u0439\u043B\u044B:',
    now_playing: '\uD83C\uDFB6 <b>Now Playing</b>',
    artist: '\uD83D\uDC64 Artist:',
    title: '\uD83C\uDFB5 Title:',
    released: '\uD83D\uDCC5 Released:',
    lyrics: '\uD83D\uDCDC <b>Lyrics:</b>',
    genres: '\uD83C\uDFBC <b>Genres:</b>',
    join_us: '\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u0442\u044C\u0441\u044F',
    myid: '\uD83C\uDD94 ID:',
    rec_error: '\u26A0\uFE0F \u041E\u0448\u0438\u0431\u043A\u0430: ',
    not_found: '\u274C \u041D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043E.',
    bulkfix: '\uD83D\uDCE6 <b>Link Fix Mode Activated</b>\n\nForward channel posts to this chat. The bot will ONLY update their links without posting.\n\nSend /done when finished.',
    bulkfix_done: '\u2705 Link Fix Mode closed.',
    link_added: '\u2705 \u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E.',
    bulkfix_updated: '\u2705 <b>\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u043E</b>',
    bulkfix_notfound: '\u26A0\uFE0F \u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E:',
    invalid_link: '\u274C \u041D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430.',
    not_found_name: '\u274C \u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E: ',
    db_status: '\uD83D\uDDC4 <b>DB Status</b>',
    usage_setmsg: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setmsg &lt;rowid&gt; &lt;msg_id&gt;</code>',
    usage_addlink: '\uD83D\uDCDD <b>Usage:</b>\n<code>/addlink &lt;link&gt; &lt;song name&gt;</code>',
    usage_setgenre: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setgenre &lt;song name&gt; &lt;genre&gt;</code>',
    must_be_numbers: '\u274C rowid and msg_id must be numbers.',
    row_not_found: '\u274C Row not found: ',
    updated: '\u2705 Updated:',
    no_rows: '\u274C No rows matching: ',
    dedupe_start: '\uD83D\uDD04 Fixing duplicates...',
    dedupe_done: '\u2705 Dedupe completed.',
    stats_title: '\uD83D\uDCCA <b>Statistics</b>',
    stats_total: 'Total songs:',
    stats_linked: 'With link:',
    stats_missing: 'Missing link:',
    stats_top: 'Top artists:',
    random_empty: '\u274C No songs in DB.',
    purge_start: '\uD83E\uDDF9 Cleaning duplicates...',
    purge_done: '\u2705 Purge complete!',
    album_label: '\uD83D\uDCBF Album:',
    video_received: '\uD83C\uDFAC Video received. Please send the channel post link of the song.',
    song_not_found_db: '\u274C Song not found in DB. Please add it first.',
    invalid_link_format: '\u274C Invalid link format.'
  },
  ar: {
    welcome: '\uD83D\uDC4B <b>\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643!</b>\n\n\uD83D\uDD0D \u0623\u0631\u0633\u0644 \u0627\u0633\u0645 \u0627\u0644\u0623\u063A\u0646\u064A\u0629.\n\n\uD83D\uDCE2 <b>\u0627\u0644\u0623\u0648\u0627\u0645\u0631:</b>\n\u25AA\uFE0F /player - \u0645\u0634\u063A\u0644 \u0627\u0644\u0645\u0648\u0633\u064A\u0642\u0649\n\u25AA\uFE0F /language - \u0627\u0644\u0644\u063A\u0629\n\n\uD83C\uDFA7 ',
    lang_changed: '\u2705 \u0627\u0644\u0639\u0631\u0628\u064A\u0629',
    join_req: '\u26A0\uFE0F <b>\u0627\u0646\u0636\u0645 \u0644\u0644\u0642\u0646\u0627\u0629.</b>',
    join_btn: '\uD83D\uDCE2 \u0627\u0646\u0636\u0645',
    check_join: '\u2705 \u062A\u062D\u0642\u0642',
    joined: '\u2705 \u062A\u0645!',
    not_joined: '\u274C \u0644\u0645 \u062A\u0646\u0636\u0645!',
    search_btn: '\uD83D\uDD0D \u0628\u062D\u062B',
    search_prompt: '\uD83D\uDD0D \u0623\u0631\u0633\u0644 \u0627\u0644\u0627\u0633\u0645:',
    no_results: '\u274C \u0644\u0645 \u064A\u0648\u062C\u062F.',
    results: '\uD83D\uDD0D <b>\u0627\u0644\u0646\u062A\u0627\u0626\u062C:</b>',
    cancel: '\u274C \u0625\u0644\u063A\u0627\u0621',
    link_btn: '\uD83C\uDFB5 \u0639\u0631\u0636',
    sent: '\u2705 \u062A\u0645 \u0627\u0644\u0625\u0631\u0633\u0627\u0644!',
    post_channel: '\uD83D\uDCE4 <b>\u0646\u0634\u0631</b>',
    send_now: '\uD83D\uDE80 \u0627\u0644\u0622\u0646',
    m15: '\u23F0 15 \u062F',
    m30: '\u23F0 30 \u062F',
    h1: '\u23F0 \u0633\u0627\u0639\u0629',
    h2: '\u23F0 \u0633\u0627\u0639\u062A\u0627\u0646',
    imported: '\u2705 \u062A\u0645\u062A \u0627\u0644\u0625\u0636\u0627\u0641\u0629',
    import_prompt: '\uD83D\uDCE5 \u0648\u0636\u0639 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F.',
    import_done: '\u2705 \u062A\u0645.',
    other_versions: '\uD83C\uDFB5 \u0646\u0633\u062E \u0623\u062E\u0631\u0649',
    add_version: '\u2795 \u0625\u0636\u0627\u0641\u0629',
    del_versions: '\uD83D\uDDD1 \u062D\u0630\u0641',
    select_version: '\uD83C\uDFB5 \u0627\u062E\u062A\u0631:',
    no_versions: '\u274C \u0644\u0627 \u064A\u0648\u062C\u062F.',
    done: '\u2705 \u062A\u0645',
    cancel_op: '\u274C \u0625\u0644\u063A\u0627\u0621',
    close: '\uD83D\uDD19 \u0625\u063A\u0644\u0627\u0642',
    del_title: '\uD83D\uDDD1 <b>\u062D\u0630\u0641:</b>',
    all_del: '\uD83D\uDDD1 <b>\u062A\u0645 \u0627\u0644\u062D\u0630\u0641</b>',
    del_prefix: '\u274C ',
    ver_recv: '\u2705 \u062A\u0645 \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645.',
    send_files: '\uD83D\uDCE5 \u0627\u0644\u0645\u0632\u064A\u062F:',
    now_playing: '\uD83C\uDFB6 <b>Now Playing</b>',
    artist: '\uD83D\uDC64 Artist:',
    title: '\uD83C\uDFB5 Title:',
    released: '\uD83D\uDCC5 Released:',
    lyrics: '\uD83D\uDCDC <b>Lyrics:</b>',
    genres: '\uD83C\uDFBC <b>Genres:</b>',
    join_us: '\u0627\u0646\u0636\u0645',
    myid: '\uD83C\uDD94 ID:',
    rec_error: '\u26A0\uFE0F \u062E\u0637\u0623: ',
    not_found: '\u274C \u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u062A\u0639\u0631\u0641.',
    bulkfix: '\uD83D\uDCE6 <b>Link Fix Mode Activated</b>\n\nForward channel posts to this chat. The bot will ONLY update their links without posting.\n\nSend /done when finished.',
    bulkfix_done: '\u2705 Link Fix Mode closed.',
    link_added: '\u2705 \u062A\u0645\u062A \u0627\u0644\u0625\u0636\u0627\u0641\u0629.',
    bulkfix_updated: '\u2705 <b>\u062A\u0645 \u0627\u0644\u062A\u062D\u062F\u064A\u062B</b>',
    bulkfix_notfound: '\u26A0\uFE0F \u0644\u0645 \u064A\u0648\u062C\u062F:',
    invalid_link: '\u274C \u0631\u0627\u0628\u0637 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.',
    not_found_name: '\u274C \u0644\u0645 \u064A\u0648\u062C\u062F: ',
    db_status: '\uD83D\uDDC4 <b>DB Status</b>',
    usage_setmsg: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setmsg &lt;rowid&gt; &lt;msg_id&gt;</code>',
    usage_addlink: '\uD83D\uDCDD <b>Usage:</b>\n<code>/addlink &lt;link&gt; &lt;song name&gt;</code>',
    usage_setgenre: '\uD83D\uDCDD <b>Usage:</b>\n<code>/setgenre &lt;song name&gt; &lt;genre&gt;</code>',
    must_be_numbers: '\u274C rowid and msg_id must be numbers.',
    row_not_found: '\u274C Row not found: ',
    updated: '\u2705 Updated:',
    no_rows: '\u274C No rows matching: ',
    dedupe_start: '\uD83D\uDD04 Fixing duplicates...',
    dedupe_done: '\u2705 Dedupe completed.',
    stats_title: '\uD83D\uDCCA <b>Statistics</b>',
    stats_total: 'Total songs:',
    stats_linked: 'With link:',
    stats_missing: 'Missing link:',
    stats_top: 'Top artists:',
    random_empty: '\u274C No songs in DB.',
    purge_start: '\uD83E\uDDF9 Cleaning duplicates...',
    purge_done: '\u2705 Purge complete!',
    album_label: '\uD83D\uDCBF Album:',
    video_received: '\uD83C\uDFAC \u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0641\u064A\u062F\u064A\u0648. \u064A\u0631\u062C\u0649 \u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0646\u0634\u0648\u0631.',
    song_not_found_db: '\u274C \u0627\u0644\u0623\u063A\u0646\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629. \u064A\u0631\u062C\u0649 \u0625\u0636\u0627\u0641\u062A\u0647\u0627 \u0623\u0648\u0644\u0627\u064B.',
    invalid_link_format: '\u274C \u0631\u0627\u0628\u0637 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.'
  }
};

async function getUserLang(chatId, env) { const row = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id = ?').bind(chatId).first(); return (row && row.lang) || 'fa'; }
async function setUserLang(chatId, lang, env) { await env.MY_DB.prepare('INSERT INTO user_states (chat_id, lang) VALUES (?, ?) ON CONFLICT(chat_id) DO UPDATE SET lang = excluded.lang').bind(chatId, lang).run(); }
async function getState(chatId, env) { return await env.MY_DB.prepare('SELECT state_type, payload FROM user_states WHERE chat_id = ?').bind(chatId).first(); }
async function setState(chatId, type, payload, env) { await env.MY_DB.prepare('INSERT INTO user_states (chat_id, state_type, payload) VALUES (?, ?, ?) ON CONFLICT(chat_id) DO UPDATE SET state_type = excluded.state_type, payload = excluded.payload').bind(chatId, type, payload || '').run(); }
async function clearState(chatId, env) { await env.MY_DB.prepare('DELETE FROM user_states WHERE chat_id = ?').bind(chatId).run(); }

async function tgApi(method, params) {
  const res = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description);
  return data;
}

function getSongKey(artist, title) {
  const str = (artist + ' ' + title).toLowerCase().trim();
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 's' + (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

function constantTimeEqual(a, b) {
  const x = String(a || ''), y = String(b || '');
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x.charCodeAt(i % (x.length || 1)) || 0) ^ (y.charCodeAt(i % (y.length || 1)) || 0);
  return diff === 0;
}

async function signMediaToken(value, expires, secret) {
  if (!secret || String(secret).length < 32) return null;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(String(value) + '.' + String(expires))));
  return Array.from(sig, b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyMediaToken(value, expiresRaw, signature, secret, maxAgeSeconds = 3600) {
  const expires = Number(expiresRaw);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + maxAgeSeconds || !signature) return false;
  const expected = await signMediaToken(value, expires, secret);
  return !!expected && constantTimeEqual(expected, signature.toLowerCase());
}

async function checkMembership(userId) {
  try {
    const res = await tgApi('getChatMember', { chat_id: CHANNEL_ID, user_id: userId });
    const member = res && res.result;
    return !!(res.ok && member && (['creator', 'administrator', 'member'].includes(member.status) || (member.status === 'restricted' && member.is_member === true)));
  } catch (e) { console.error('checkMembership:', e.message); return false; }
}

async function saveSongToIndex(fileId, title, artist, channelMsgId, env, album, genre) {
  const existing = await env.MY_DB.prepare('SELECT channel_msg_id, album, genre FROM songs WHERE file_id = ?').bind(fileId).first();
  const albumToSave = (album && String(album).trim()) ? String(album).trim() : (existing ? existing.album : '');
  let genreToSave = (genre && String(genre).trim()) ? String(genre).trim() : (existing ? existing.genre : '');

  // Automatic keyword-based genre fallback when no genre is available.
  if (!genreToSave || String(genreToSave).trim() === '' || genreToSave === 'Other') {
    const checkStr = (String(artist || '') + ' ' + String(title || '')).toLowerCase();
    if (checkStr.includes('phonk') || checkStr.includes('drift')) genreToSave = 'Phonk';
    else if (checkStr.includes('funk') || checkStr.includes('mc ') || checkStr.includes('dj ') || checkStr.includes('baile')) genreToSave = 'Funk';
    else if (checkStr.includes('pop')) genreToSave = 'Pop';
    else if (checkStr.includes('rock')) genreToSave = 'Rock';
    else if (checkStr.includes('rap') || checkStr.includes('hip') || checkStr.includes('trap')) genreToSave = 'Hip-Hop';
    else if (checkStr.includes('remix') || checkStr.includes('edm') || checkStr.includes('electro') || checkStr.includes('house')) genreToSave = 'Electronic';
    else genreToSave = 'Other';
  }

  if (existing) {
    const newMsgId = (channelMsgId && channelMsgId > 0) ? channelMsgId : existing.channel_msg_id;
    await env.MY_DB.prepare('UPDATE songs SET title = ?, artist = ?, channel_msg_id = ?, album = ?, genre = ? WHERE file_id = ?').bind(title, artist, newMsgId, albumToSave || '', genreToSave, fileId).run();
  } else {
    await env.MY_DB.prepare('INSERT INTO songs (file_id, title, artist, channel_msg_id, album, genre) VALUES (?, ?, ?, ?, ?, ?)').bind(fileId, title, artist, channelMsgId || null, albumToSave || '', genreToSave).run();
  }
}

async function sendForceJoin(chatId, env) {
  const t = T[await getUserLang(chatId, env)];
  await tgApi('sendMessage', { chat_id: chatId, text: t.join_req, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: t.join_btn, url: 'https://t.me/' + CHANNEL_USERNAME, style: 'primary' }], [{ text: t.check_join, callback_data: 'check_join', style: 'success' }]] } });
}

async function sendLanguageMenu(chatId) {
  await tgApi('sendMessage', { chat_id: chatId, text: '\uD83C\uDF10 Select language / \u0632\u0628\u0627\u0646 / \u042F\u0437\u044B\u043A / \u0627\u0644\u0644\u063A\u0629:', reply_markup: { inline_keyboard: [[{ text: '\uD83C\uDDEE\uD83C\uDDF7 \u0641\u0627\u0631\u0633\u06CC', callback_data: 'setlang_fa' }, { text: '\uD83C\uDDEC\uD83C\uDDE7 English', callback_data: 'setlang_en' }], [{ text: '\uD83C\uDDF7\uD83C\uDDFA \u0420\u0443\u0441\u0441\u043A\u0438\u0439', callback_data: 'setlang_ru' }, { text: '\uD83C\uDDF8\uD83C\uDDE6 \u0627\u0644\u0639\u0631\u0628\u064A\u0629', callback_data: 'setlang_ar' }]] } });
}

async function performSearch(chatId, query, env, t) {
  const q = query.substring(0, 50).toLowerCase().trim();
  if (!q) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results });
  const { results } = await env.MY_DB.prepare('SELECT rowid as id, * FROM songs WHERE instr(lower(title), ?) > 0 OR instr(lower(artist), ?) > 0 LIMIT 10').bind(q, q).all();
  if (!results || results.length === 0) return tgApi('sendMessage', { chat_id: chatId, text: t.no_results });
  await tgApi('sendMessage', { chat_id: chatId, text: t.results, parse_mode: 'HTML', reply_markup: { inline_keyboard: results.map(r => [{ text: '\uD83C\uDFB5 ' + r.artist + ' - ' + r.title, callback_data: 'find-' + r.id, style: 'primary' }]) } });
}

async function sendVersionsToUser(chatId, songKey, env, lang) {
  const t = T[lang];
  const { results } = await env.MY_DB.prepare('SELECT rowid as id, * FROM versions WHERE song_key = ?').bind(songKey).all();
  if (results && results.length > 0) await tgApi('sendMessage', { chat_id: chatId, text: t.select_version, parse_mode: 'HTML', reply_markup: { inline_keyboard: results.map(v => [{ text: '\uD83C\uDFB5 ' + v.label, callback_data: 'get-' + v.id, style: 'primary' }]) } });
  else await tgApi('sendMessage', { chat_id: chatId, text: t.no_versions });
}

async function updateOriginalPost(chatId, state, env) {
  const { results } = await env.MY_DB.prepare('SELECT COUNT(*) as c FROM versions WHERE song_key = ?').bind(state.key).all();
  const hasV = results && results[0] && results[0].c > 0;
  const t = T[await getUserLang(chatId, env)];
  if (!state.origAudioMsgId) return;
  let kb = state.origKeyboard || { inline_keyboard: [] };
  if (kb.inline_keyboard) {
    kb.inline_keyboard = kb.inline_keyboard.filter(r => !r.some(b =>
      (b.callback_data && (b.callback_data.startsWith('addver-') || b.callback_data.startsWith('manver-'))) ||
      (b.url && b.url.includes('?start=ver_' + state.key))
    ));
    if (hasV) kb.inline_keyboard.push([{ text: t.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + state.key, style: 'success' }]);
    kb.inline_keyboard.push([{ text: t.add_version, callback_data: 'addver-' + state.key, style: 'primary' }]);
    if (hasV) kb.inline_keyboard.push([{ text: t.del_versions, callback_data: 'manver-' + state.key, style: 'danger' }]);
  }
  try { await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: state.origAudioMsgId, reply_markup: kb }); } catch (e) {}
}

async function handleAudioMessage(message, origin, env) {
  const chatId = message.chat.id;
  const fileId = message.audio.file_id;
  const t = T[await getUserLang(chatId, env)];
  const tCap = T.en;
  try {
    let artist = message.audio.performer || 'Unknown Artist';
    let title = message.audio.title || 'Unknown Title';
    let album = message.audio.album || '';
    let releaseDate = '';
    let lyrics = '';
    let artworkUrl = null;
    let rawGenres = [];
    let song = null;
    let titleFromFile = false;
    let artistFromFile = false;

    if (message.audio.file_name) {
      const fileName = message.audio.file_name.replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i, '');
      if (title === 'Unknown Title') { title = fileName; titleFromFile = true; }
      if (artist === 'Unknown Artist' && fileName.includes(' - ')) {
        const parts = fileName.split(' - ');
        artist = parts[0].trim();
        title = parts.slice(1).join(' - ').trim();
        artistFromFile = true; titleFromFile = true;
      }
    }
    artist = artist.replace(/\s+/g, ' ').trim();
    title = title.replace(/\s+/g, ' ').trim();
    album = String(album).replace(/\s+/g, ' ').trim();

    const dirtyArtist = artist;
    artist = artist.replace(/\s*-\s*Topic/gi, '').replace(/VEVO/gi, '').replace(/\s+/g, ' ').trim();
    const wasDirty = (dirtyArtist !== artist);

    const lowerCheck = (artist + ' ' + title).toLowerCase();
    if (lowerCheck.includes('phonk') || lowerCheck.includes('drift') || lowerCheck.includes('aggrophonck')) rawGenres.push('phonk');
    if (lowerCheck.includes('funk') || lowerCheck.includes('baile') || lowerCheck.includes('brazilian') || artist.toLowerCase().startsWith('mc ') || artist.toLowerCase().startsWith('dj ')) rawGenres.push('funk');

    const reliableMeta = (artist !== 'Unknown Artist' && !artistFromFile && title !== 'Unknown Title' && !titleFromFile && !wasDirty);

    if (!reliableMeta) {
      const mediaExpires = Math.floor(Date.now() / 1000) + 900;
      const mediaSignature = await signMediaToken('audio:' + fileId, mediaExpires, env.MEDIA_SIGNING_SECRET);
      const publicAudioUrl = mediaSignature ? (origin + '/audio/' + encodeURIComponent(fileId) + '?expires=' + mediaExpires + '&sig=' + mediaSignature) : null;
      let success = false;
      let tokenIndex = 0;
      while (publicAudioUrl && tokenIndex < APIFY_TOKENS.length && !success) {
        try {
          const apifyUrl = 'https://api.apify.com/v2/acts/' + APIFY_ACTOR + '/run-sync-get-dataset-items?token=' + APIFY_TOKENS[tokenIndex] + '&timeout=120';
          const apifyRes = await fetch(apifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audioUrl: publicAudioUrl }), signal: AbortSignal.timeout(45000) });
          if (apifyRes.ok) { const items = await apifyRes.json(); song = items[0]; success = true; }
        } catch (e) {}
        if (!success) tokenIndex++;
      }
      if (success && song && song.title) {
        artist = song.artist || song.artist_name || song.subtitle || (song.artists && song.artists[0] && song.artists[0].name) || artist;
        title = song.title || song.name || title;
        lyrics = song.lyrics || '';
        artworkUrl = song.albumArt || song.cover || song.image || null;

        if (song.genre) {
          if (Array.isArray(song.genre)) {
            song.genre.forEach(gg => { if (gg && typeof gg === 'string') rawGenres.push(gg); });
          } else if (typeof song.genre === 'string') {
            rawGenres.push(song.genre);
          }
        }
        if (song.album) album = song.album;
      } else if (artist === 'Unknown Artist' || title === 'Unknown Title') {
        return tgApi('sendMessage', { chat_id: chatId, text: t.not_found, reply_to_message_id: message.message_id });
      }
    }

    if (!lyrics || lyrics.trim() === '') {
      try {
        const lyricsRes = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title), { signal: AbortSignal.timeout(5000) });
        if (lyricsRes.ok) { const ld = await lyricsRes.json(); if (ld.lyrics) lyrics = ld.lyrics.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
      } catch (e) {}
    }

    if (!artworkUrl || !releaseDate || rawGenres.length < 6 || !album) {
      try {
        const credentials = btoa(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET);
        const tokenRes = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Authorization': 'Basic ' + credentials }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(5000) });
        const tokenData = await tokenRes.json();
        if (tokenData.access_token) {
          const searchRes = await fetch('https://api.spotify.com/v1/search?q=' + encodeURIComponent(artist + ' ' + title) + '&type=track&limit=1', { headers: { 'Authorization': 'Bearer ' + tokenData.access_token }, signal: AbortSignal.timeout(5000) });
          const sd = await searchRes.json();
          if (sd.tracks && sd.tracks.items.length > 0) {
            const track = sd.tracks.items[0];
            if (!releaseDate && track.album && track.album.release_date) releaseDate = track.album.release_date;
            if (!artworkUrl && track.album && track.album.images.length > 0) artworkUrl = track.album.images[0].url;
            if (!album && track.album && track.album.name) album = track.album.name;
            const artistId = track.artists[0] && track.artists[0].id;
            if (artistId) {
              const ar = await fetch('https://api.spotify.com/v1/artists/' + artistId, { headers: { 'Authorization': 'Bearer ' + tokenData.access_token }, signal: AbortSignal.timeout(5000) });
              const ad = await ar.json();
              if (ad.genres) ad.genres.forEach(g => rawGenres.push(g));
            }
          }
        }
      } catch (e) {}
    }

    if (!artworkUrl || !releaseDate || rawGenres.length < 6 || !album) {
      try {
        const dS = await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title), { signal: AbortSignal.timeout(5000) });
        const dD = await dS.json();
        if (dD.data && dD.data.length > 0) {
          const tD = await fetch('https://api.deezer.com/track/' + dD.data[0].id, { signal: AbortSignal.timeout(5000) });
          const td = await tD.json();
          if (!releaseDate && td.release_date && td.release_date !== '0000-00-00') releaseDate = td.release_date;
          if (!artworkUrl && td.album && td.album.cover_xl) artworkUrl = td.album.cover_xl;
          if (!album && td.album && td.album.title) album = td.album.title;
          if (td.album && td.album.id) {
            const aD = await fetch('https://api.deezer.com/album/' + td.album.id, { signal: AbortSignal.timeout(5000) });
            const ad = await aD.json();
            if (ad.genres && ad.genres.data) ad.genres.data.forEach(g => rawGenres.push(g.name));
          }
        }
      } catch (e) {}
    }

    if (!artworkUrl || rawGenres.length < 6) {
      try {
        const lf = await fetch('https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key=' + LASTFM_API_KEY + '&artist=' + encodeURIComponent(artist) + '&format=json', { signal: AbortSignal.timeout(5000) });
        const ld = await lf.json();
        if (ld.toptags && ld.toptags.tag) {
          let tags = Array.isArray(ld.toptags.tag) ? ld.toptags.tag : [ld.toptags.tag];
          const metaTags = ['seen live', 'favorites', 'favourite', 'spotify', 'female vocalists', 'male vocalists', 'awesome', 'love', 'beautiful', 'party', 'usa', 'uk', 'american', 'british', 'canadian', 'album', 'single', 'track', 'songs', 'youtube', 'soundcloud', 'chill', 'summer', 'happy', 'sad', 'melancholy', 'greatest hits', 'best', 'cover', 'remix', 'live', 'top', 'favorite', 'good', 'cool', 'amazing', 'epic', 'classic', 'oldies', 'swag', 'experimental', 'underground', 'indie', '00s', '80s', '90s', '10s', '2020s'];
          tags.filter(tg => tg.name && tg.name.length > 2 && !metaTags.includes(tg.name.toLowerCase())).slice(0, 6).forEach(tg => rawGenres.push(tg.name));
        }
      } catch (e) {}
    }

    if (!releaseDate || !artworkUrl || !album) {
      try {
        const it = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(artist + ' ' + title) + '&entity=song&limit=1', { signal: AbortSignal.timeout(5000) });
        const id = await it.json();
        if (id.resultCount > 0) {
          const track = id.results[0];
          if (!releaseDate && track.releaseDate) releaseDate = track.releaseDate.split('T')[0];
          if (!artworkUrl && track.artworkUrl100) artworkUrl = track.artworkUrl100.replace('100x100bb', '600x600bb');
          if (!album && track.collectionName) album = track.collectionName;
          if (track.primaryGenreName) rawGenres.push(track.primaryGenreName);
        }
      } catch (e) {}
    }

    if (!releaseDate) releaseDate = 'N/A';
    if (rawGenres.length === 0 && /[\u0600-\u06FF]/.test(artist + ' ' + title)) rawGenres.push('Persian');

    if (env.AI) {
      try {
        const aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
          messages: [
            { role: 'system', content: 'You are a music genre expert. Reply ONLY with a comma-separated list of 2 to 4 music genres for the given artist and title. Do not include any other text, no explanations. Example: Phonk, Drift Phonk, Hip-Hop. If the artist name starts with MC or DJ, or contains Baile or Funk, output Brazilian Funk. If the title contains Phonk or Drift, output Phonk.' },
            { role: 'user', content: `Artist: ${artist}, Title: ${title}` }
          ],
          temperature: 0.1,
          max_tokens: 30
        });
        if (aiResponse && aiResponse.response) {
          const aiGenres = aiResponse.response.split(',').map(g => g.trim().replace(/^[-\*\s]+/, ''));
          aiGenres.forEach(g => { if (g.length > 1 && g.length < 25) rawGenres.push(g); });
        }
      } catch (e) { console.error('AI Error:', e.message); }
    }

    let uniqueGenres = [...new Set(rawGenres.map(g => {
        let s = String(g).trim();
        let lower = s.toLowerCase();
        if (lower === 'electro' || lower === 'electro-pop') return 'Electronic';
        if (lower === 'hip hop' || lower === 'hip-hop') return 'Hip-Hop';
        if (lower === 'lo-fi' || lower === 'lofi') return 'Lofi';
        if (lower === 'r&b' || lower === 'rnb') return 'R&B';
        if (lower === 'dance') return '';
        return s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }))].filter(g => g !== '');

    const priorityGenres = ['phonk', 'funk', 'drift'];
    uniqueGenres.sort((a, b) => {
        const aStr = String(a).toLowerCase();
        const bStr = String(b).toLowerCase();
        const aPri = priorityGenres.some(p => aStr.includes(p)) ? 1 : 0;
        const bPri = priorityGenres.some(p => bStr.includes(p)) ? 1 : 0;
        return bPri - aPri;
    });

    const finalGenres = uniqueGenres.slice(0, 5);
    const genreToSave = finalGenres.join(', ');

    let allHashtags = [];
    finalGenres.forEach(g => {
      if (!g) return;
      const strG = Array.isArray(g) ? g.join(',') : String(g);
      const parts = strG.split(/[\/,]|\s+and\s+/i);
      parts.forEach(part => {
        if (!part) return;
        const clean = part.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g, '_').replace(/^_+|_+$/g, '');
        if (clean && clean !== 'dance') allHashtags.push('#' + clean);
      });
    });

    if (uniqueGenres.some(g => String(g).toLowerCase().includes('phonk')) && !allHashtags.some(h => h.includes('phonk'))) allHashtags.unshift('#phonk');
    if (uniqueGenres.some(g => String(g).toLowerCase().includes('funk')) && !allHashtags.some(h => h.includes('funk'))) allHashtags.unshift('#funk');

    const uniqueHashtags = [...new Set(['#trend', ...allHashtags])].slice(0, 6);
    const hashtags = uniqueHashtags.length > 0 ? uniqueHashtags.join(' \u00A6 ') : '';

    const sep = '\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501';
    const albumLine = album ? '\n' + tCap.album_label + ' <b>' + escapeHtml(album) + '</b>' : '';

    const caption1 = tCap.now_playing + '\n' + sep + '\n' + tCap.artist + ' <b>' + escapeHtml(artist) + '</b>\n' + tCap.title + ' <b><u>' + escapeHtml(title) + '</u></b>' + albumLine + '\n' + tCap.released + ' ' + escapeHtml(releaseDate) + '\n' + sep + '\n\uD83D\uDDA4 <a href="https://t.me/' + CHANNEL_USERNAME + '">' + CHANNEL_ID + '</a>';

    let lyricBlock = '';
    if (lyrics && lyrics.trim()) {
      lyricBlock = '<blockquote expandable>' + tCap.lyrics + '\n' + escapeHtml(lyrics.slice(0, 450)) + '...</blockquote>\n\n';
    }

    const genreBlock = hashtags ? '<blockquote>' + tCap.genres + ' ' + hashtags + '</blockquote>\n\n' : '';
    const caption2 = lyricBlock + genreBlock + '\uD83D\uDDA4 <a href="https://t.me/' + CHANNEL_USERNAME + '">Share us with your friends</a>';

    let firstMessageId = null;
    if (artworkUrl && artworkUrl.startsWith('http')) {
      try {
        const pr = await tgApi('sendPhoto', { chat_id: chatId, photo: artworkUrl, caption: caption1, parse_mode: 'HTML' });
        firstMessageId = pr.result.message_id;
      } catch (e) {
        try { await tgApi('sendMessage', { chat_id: chatId, text: '\u26A0\uFE0F Photo Error: ' + e.message }); } catch (e2) {}
      }
    }
    if (!firstMessageId) {
      try {
        const tr = await tgApi('sendMessage', { chat_id: chatId, text: caption1, parse_mode: 'HTML' });
        firstMessageId = tr.result.message_id;
      } catch (e) {
        try {
          const plain = caption1.replace(/<[^>]*>/g, '');
          const tr2 = await tgApi('sendMessage', { chat_id: chatId, text: plain });
          firstMessageId = tr2.result.message_id;
        } catch(e3) {}
      }
    }

    const songKey = getSongKey(artist, title);
    const baseKb = {
      inline_keyboard: [
        [{ text: 'Spotify', url: 'https://open.spotify.com/search/' + encodeURIComponent(artist + ' ' + title), style: 'success' }, { text: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(artist + ' ' + title), style: 'danger' }],
        [{ text: 'Join', url: 'https://t.me/' + CHANNEL_USERNAME, style: 'primary' }]
      ]
    };

    const adminKeyboard = JSON.parse(JSON.stringify(baseKb));
    const { results: vResults } = await env.MY_DB.prepare('SELECT COUNT(*) as count FROM versions WHERE song_key = ?').bind(songKey).all();
    const hasVersions = vResults && vResults.length > 0 && vResults[0].count > 0;
    if (hasVersions) adminKeyboard.inline_keyboard.push([{ text: t.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + songKey, style: 'success' }]);
    adminKeyboard.inline_keyboard.push([{ text: t.add_version, callback_data: 'addver-' + songKey, style: 'primary' }]);
    if (hasVersions) adminKeyboard.inline_keyboard.push([{ text: t.del_versions, callback_data: 'manver-' + songKey, style: 'danger' }]);

    const audioParams = { chat_id: chatId, audio: fileId, caption: caption2, parse_mode: 'HTML', reply_markup: adminKeyboard };
    if (firstMessageId) audioParams.reply_to_message_id = firstMessageId;
    try { await tgApi('sendAudio', audioParams); }
    catch (e) { if (audioParams.reply_to_message_id) { delete audioParams.reply_to_message_id; await tgApi('sendAudio', audioParams); } else throw e; }

    const uniqueId = Math.random().toString(36).substring(2, 8);
    await env.MY_DB.prepare('INSERT INTO pending_posts (post_id, data) VALUES (?, ?)').bind(uniqueId, JSON.stringify({ userChatId: chatId, fileId, caption1, caption2, artworkUrl, inlineKeyboard: baseKb, songKey, title, artist, album, genre: genreToSave, mediaType: 'audio' })).run();

    await tgApi('sendMessage', {
      chat_id: chatId, text: t.post_channel, parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [
        [{ text: t.send_now, callback_data: 'pnow-' + uniqueId, style: 'success' }],
        [{ text: t.m15, callback_data: 's15-' + uniqueId }, { text: t.m30, callback_data: 's30-' + uniqueId }],
        [{ text: t.h1, callback_data: 's60-' + uniqueId }, { text: t.h2, callback_data: 's120-' + uniqueId }],
        [{ text: t.cancel, callback_data: 'scancel-' + uniqueId, style: 'danger' }]
      ] }
    });
  } catch (err) { try { await tgApi('sendMessage', { chat_id: chatId, text: '\u26A0\uFE0F ' + err.message }); } catch (_) {} }
}

async function handleCallbackQuery(q, env) {
  const cbId = q.id;
  const chatId = q.message.chat.id;
  const msgId = q.message.message_id;
  const data = q.data;
  const actorId = Number(q.from?.id || chatId);
  const isAdminActor = ADMIN_IDS.includes(actorId);
  try {
    const t = T[await getUserLang(chatId, env)];
    if (!isAdminActor && data !== 'check_join' && !(await checkMembership(actorId))) {
      await sendForceJoin(chatId, env);
      try { await tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.not_joined, show_alert: true }); } catch (_) {}
      return;
    }

    if (data === 'start_search') { await tgApi('sendMessage', { chat_id: chatId, text: t.search_prompt, reply_markup: { inline_keyboard: [[{ text: t.cancel, callback_data: 'cancel_search', style: 'danger' }]] } }); return tgApi('answerCallbackQuery', { callback_query_id: cbId }); }
    if (data === 'cancel_search') { try { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }); } catch (e) {} return tgApi('answerCallbackQuery', { callback_query_id: cbId }); }
    if (data.startsWith('find-')) {
      const { results } = await env.MY_DB.prepare('SELECT * FROM songs WHERE rowid = ?').bind(data.replace('find-', '')).all();
      const s = results && results[0];
      if (s) {
        const p = { chat_id: chatId, audio: s.file_id, caption: '\uD83C\uDFB5 <b>' + escapeHtml(s.artist) + '</b> - <b>' + escapeHtml(s.title) + '</b>', parse_mode: 'HTML' };
        if (s.channel_msg_id > 0) p.reply_markup = { inline_keyboard: [[{ text: t.link_btn, url: buildChannelLink(s.channel_msg_id), style: 'primary' }]] };
        await tgApi('sendAudio', p);
      } else await tgApi('sendMessage', { chat_id: chatId, text: t.no_results });
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (data.startsWith('setlang_')) {
      const newLang = data.replace('setlang_', '');
      await setUserLang(chatId, newLang, env);
      const newT = T[newLang];
      await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: newT.lang_changed });
      const state = await getState(chatId, env);
      if (state && state.state_type === 'pending' && state.payload && state.payload.startsWith('ver_')) {
        await clearState(chatId, env);
        await sendVersionsToUser(chatId, state.payload.replace('ver_', ''), env, newLang);
        return tgApi('answerCallbackQuery', { callback_query_id: cbId });
      }
      await tgApi('sendMessage', { chat_id: chatId, text: newT.welcome + CHANNEL_ID, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: newT.search_btn, callback_data: 'start_search', style: 'primary' }]] } });
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (data === 'check_join') {
      if (await checkMembership(actorId)) {
        try { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }); } catch (e) {}
        await tgApi('sendMessage', { chat_id: chatId, text: t.welcome + CHANNEL_ID, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: t.search_btn, callback_data: 'start_search', style: 'primary' }]] } });
        return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.joined });
      } else return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.not_joined, show_alert: true });
    }

    if (!isAdminActor && !data.startsWith('get-')) return;

    const dashIdx = data.indexOf('-');
    const action = dashIdx >= 0 ? data.slice(0, dashIdx) : data;
    const uid = dashIdx >= 0 ? data.slice(dashIdx + 1) : '';

    if (action === 'get') {
      const { results } = await env.MY_DB.prepare('SELECT * FROM versions WHERE rowid = ?').bind(uid).all();
      if (results && results[0]) await tgApi('sendAudio', { chat_id: chatId, audio: results[0].file_id, caption: '\uD83D\uDD0A ' + results[0].label });
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (action === 'closedel') { await clearState(chatId, env); try { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }); } catch (e) {} return tgApi('answerCallbackQuery', { callback_query_id: cbId }); }
    if (action === 'manver') {
      const { results } = await env.MY_DB.prepare('SELECT rowid as id, * FROM versions WHERE song_key = ?').bind(uid).all();
      if (!results || results.length === 0) return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.no_versions, show_alert: true });
      await setState(chatId, 'manver_panel', JSON.stringify({ songKey: uid, audioMsgId: msgId, originalKeyboard: q.message.reply_markup }), env);
      const kb = results.map(v => [{ text: t.del_prefix + v.label, callback_data: 'delver-' + v.id, style: 'danger' }]);
      kb.push([{ text: t.close, callback_data: 'closedel-x', style: 'primary' }]);
      await tgApi('sendMessage', { chat_id: chatId, text: t.del_title, parse_mode: 'HTML', reply_markup: { inline_keyboard: kb } });
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (action === 'delver') {
      const v = await env.MY_DB.prepare('SELECT song_key FROM versions WHERE rowid = ?').bind(uid).first();
      await env.MY_DB.prepare('DELETE FROM versions WHERE rowid = ?').bind(uid).run();
      if (v && v.song_key) {
        const s = await getState(chatId, env);
        if (s && s.state_type === 'manver_panel') {
          const ps = JSON.parse(s.payload);
          if (ps.songKey === v.song_key) await updateOriginalPost(chatId, { key: ps.songKey, origAudioMsgId: ps.audioMsgId, origKeyboard: ps.originalKeyboard }, env);
        }
      }
      let newKb = q.message.reply_markup ? q.message.reply_markup.inline_keyboard : [];
      newKb = newKb.filter(row => !row.some(btn => btn.callback_data === data));
      if (newKb.length === 1 && newKb[0][0].callback_data === 'closedel-x') {
        await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.all_del, parse_mode: 'HTML' });
        await clearState(chatId, env);
      } else {
        await tgApi('editMessageReplyMarkup', { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: newKb } });
      }
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (action === 'cancelver') {
      const s = await getState(chatId, env);
      if (s && s.state_type === 'version') { const sd = JSON.parse(s.payload); await env.MY_DB.prepare('DELETE FROM versions WHERE song_key = ?').bind(sd.key).run(); await updateOriginalPost(chatId, sd, env); }
      await clearState(chatId, env);
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.cancel_op });
    }
    if (action === 'donever') {
      const s = await getState(chatId, env);
      if (s && s.state_type === 'version') { const sd = JSON.parse(s.payload); await clearState(chatId, env); await updateOriginalPost(chatId, sd, env); }
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.done });
    }
    if (action === 'addver') {
      await setState(chatId, 'version', JSON.stringify({ key: uid, origAudioMsgId: msgId, origKeyboard: q.message.reply_markup }), env);
      await tgApi('sendMessage', { chat_id: chatId, text: t.send_files });
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
    if (action === 'pnow') {
      const { results } = await env.MY_DB.prepare('SELECT * FROM pending_posts WHERE post_id = ?').bind(uid).all();
      if (!results || results.length === 0) return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: 'Expired', show_alert: true });
      const pd = JSON.parse(results[0].data);

      if (pd.mediaType === 'video' || pd.mediaType === 'animation') {
        const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation';
        const paramName = pd.mediaType === 'video' ? 'video' : 'animation';
        const ap = { chat_id: CHANNEL_ID, [paramName]: pd.fileId, caption: pd.caption, parse_mode: 'HTML', reply_markup: pd.inlineKeyboard };
        if (pd.targetMsgId) ap.reply_to_message_id = pd.targetMsgId;
        await tgApi(method, ap);
      } else {
        let channelKeyboard = JSON.parse(JSON.stringify(pd.inlineKeyboard));
        const { results: vRes } = await env.MY_DB.prepare('SELECT COUNT(*) as count FROM versions WHERE song_key = ?').bind(pd.songKey).all();
        const hasVersions = vRes && vRes.length > 0 && vRes[0].count > 0;
        if (hasVersions) channelKeyboard.inline_keyboard.push([{ text: T.en.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + pd.songKey, style: 'success' }]);

        let pMsgId = null;
        if (pd.artworkUrl) {
          const photo = await tgApi('sendPhoto', { chat_id: CHANNEL_ID, photo: pd.artworkUrl, caption: pd.caption1, parse_mode: 'HTML' }).catch(() => null);
          if (photo) pMsgId = photo.result.message_id;
        } else {
          const txt = await tgApi('sendMessage', { chat_id: CHANNEL_ID, text: pd.caption1, parse_mode: 'HTML' }).catch(() => null);
          if (txt) pMsgId = txt.result.message_id;
        }
        const ap = { chat_id: CHANNEL_ID, audio: pd.fileId, caption: pd.caption2, parse_mode: 'HTML', reply_markup: channelKeyboard };
        if (pMsgId) ap.reply_to_message_id = pMsgId;
        const ar = await tgApi('sendAudio', ap);
        await saveSongToIndex(pd.fileId, pd.title, pd.artist, ar.result.message_id, env, pd.album, pd.genre);
      }

      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id = ?').bind(uid).run();
      return tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: t.sent });
    }
    if (action === 'scancel') {
      try { await tgApi('deleteMessage', { chat_id: chatId, message_id: msgId }); } catch (e) {}
      await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id = ?').bind(uid).run();
      return tgApi('answerCallbackQuery', { callback_query_id: cbId, text: t.cancel });
    }
    if (/^s\d+$/.test(action)) {
      const min = parseInt(action.substring(1));
      if (!isNaN(min)) {
        const { results } = await env.MY_DB.prepare('SELECT * FROM pending_posts WHERE post_id = ?').bind(uid).all();
        if (results && results.length > 0) {
          await env.MY_DB.prepare('INSERT INTO schedules (post_id, target_time, data) VALUES (?, ?, ?)').bind(uid, Date.now() + min * 60000, results[0].data).run();
          await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id = ?').bind(uid).run();
          await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: '\u2705 ' + min + ' min' });
        }
      }
      return tgApi('answerCallbackQuery', { callback_query_id: cbId });
    }
  } catch (err) { try { await tgApi('answerCallbackQuery', { callback_query_id: cbId, text: '\u26A0\uFE0F ' + err.message, show_alert: true }); } catch (_) {} }
}


// Telegram Mini App helpers
async function verifyMiniAppInitData(initData) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  if (!receivedHash) return null;
  params.delete('hash');
  const pairs = [];
  for (const [key, value] of params.entries()) pairs.push(key + '=' + value);
  pairs.sort();
  const checkString = pairs.join('\n');
  const enc = new TextEncoder();
  const importKey = async (raw) => crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const secretKey = await importKey(enc.encode('WebAppData'));
  const secret = await crypto.subtle.sign('HMAC', secretKey, enc.encode(BOT_TOKEN));
  const dataKey = await importKey(secret);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', dataKey, enc.encode(checkString)));
  const calculated = Array.from(signature, b => b.toString(16).padStart(2, '0')).join('');
  if (calculated.length !== receivedHash.length) return null;
  let diff = 0;
  for (let i = 0; i < calculated.length; i++) diff |= calculated.charCodeAt(i) ^ receivedHash.toLowerCase().charCodeAt(i);
  if (diff !== 0) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && Number.isSafeInteger(Number(user.id)) ? user : null;
  } catch (_) { return null; }
}

function genreCaseSql(column = "genre") {
  const g = `lower(COALESCE(${column}, ''))`;
  return `CASE
    WHEN ${g} LIKE '%phonk%' OR ${g} LIKE '%funk%' THEN 'Phonk / Funk'
    WHEN ${g} LIKE '%jazz%' OR ${g} LIKE '%classic%' OR ${g} LIKE '%orchestra%' THEN 'Jazz / Classical'
    WHEN ${g} LIKE '%hip%' OR ${g} LIKE '%rap%' OR ${g} LIKE '%trap%' OR ${g} LIKE '%drill%' OR ${g} LIKE '%grime%' OR ${g} LIKE '%pop%' OR ${g} LIKE '%rock%' OR ${g} LIKE '%grunge%' OR ${g} LIKE '%punk%' OR ${g} LIKE '%emo%' OR ${g} LIKE '%alternative%' THEN 'Hip-Hop / Pop / Rock'
    WHEN ${g} LIKE '%electronic%' OR ${g} LIKE '%electronica%' OR ${g} LIKE '%edm%' OR ${g} LIKE '%house%' OR ${g} LIKE '%techno%' OR ${g} LIKE '%trance%' OR ${g} LIKE '%dubstep%' OR ${g} LIKE '%drum and bass%' OR ${g} LIKE '%dnb%' OR ${g} LIKE '%synthwave%' OR ${g} LIKE '%electro%' OR ${g} LIKE '%dance%' THEN 'Electronic'
    WHEN ${g} LIKE '%metal%' THEN 'Metal'
    WHEN ${g} LIKE '%country%' OR ${g} LIKE '%bluegrass%' THEN 'Country'
    WHEN ${g} LIKE '%r&b%' OR ${g} LIKE '%rnb%' OR ${g} LIKE '%soul%' THEN 'R&B / Soul'
    ELSE NULL
  END`;
}

function buildMiniAppHTML() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta name="theme-color" content="#100b1c"><title>Grove Music</title><script src="https://telegram.org/js/telegram-web-app.js"></script><style>
  :root{color-scheme:dark;--bg:#090711;--glass:rgba(255,255,255,.075);--glass2:rgba(255,255,255,.11);--line:rgba(255,255,255,.14);--purple:#b62cff;--pink:#ed78ff;--muted:#b8acc8;--text:#fff}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;min-height:100vh;color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(ellipse at 15% -8%,rgba(156,54,255,.32),transparent 38%),radial-gradient(ellipse at 100% 35%,rgba(80,35,130,.25),transparent 42%),linear-gradient(160deg,#130d20,#090711 65%);padding:env(safe-area-inset-top) 14px calc(112px + env(safe-area-inset-bottom));overflow-x:hidden}body:before{content:"";position:fixed;inset:0;pointer-events:none;background:linear-gradient(120deg,transparent 25%,rgba(255,255,255,.025) 48%,transparent 68%);z-index:-1}.wrap{max-width:720px;margin:auto}.glass{background:linear-gradient(135deg,rgba(255,255,255,.105),rgba(255,255,255,.035));border:1px solid var(--line);box-shadow:0 12px 36px rgba(0,0,0,.24),inset 0 1px rgba(255,255,255,.12);backdrop-filter:blur(24px) saturate(150%);-webkit-backdrop-filter:blur(24px) saturate(150%)}.head{text-align:center;padding:24px 8px 20px}.logo{width:58px;height:58px;margin:0 auto 9px;border-radius:20px;display:grid;place-items:center;font-size:30px;background:linear-gradient(145deg,rgba(203,90,255,.32),rgba(110,32,180,.12));border:1px solid rgba(234,177,255,.28);box-shadow:0 0 34px rgba(176,38,255,.3),inset 0 1px rgba(255,255,255,.25)}.brand{font-size:27px;font-weight:950;letter-spacing:2px;background:linear-gradient(90deg,#e5a0ff,#b83cff,#f2c0ff);background-clip:text;-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(190,65,255,.35))}.sub{font-size:10px;letter-spacing:4px;color:#bca9d0;margin-top:5px}.stats{display:inline-flex;margin-top:15px;padding:8px 15px;border:1px solid rgba(219,153,255,.23);border-radius:30px;background:rgba(255,255,255,.055);color:#ead7f8;font-size:12px;backdrop-filter:blur(16px)}.searchWrap{position:relative;margin:4px 0 12px}.searchIcon{position:absolute;left:16px;top:50%;transform:translateY(-50%);font-size:17px;color:#c99ce9}.search{width:100%;padding:16px 44px 16px 46px;border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.065);color:white;font-size:15px;outline:none;box-shadow:inset 0 1px rgba(255,255,255,.07);backdrop-filter:blur(20px)}.search::placeholder{color:#9e91ae}.search:focus{border-color:rgba(211,130,255,.7);box-shadow:0 0 0 3px rgba(176,38,255,.13),0 8px 30px rgba(176,38,255,.12)}.clearSearch{position:absolute;right:10px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#c8b5d8;font-size:19px;padding:7px}.toolbar{display:flex;gap:9px;margin:10px 0 16px}.random{flex:1;border:1px solid rgba(255,255,255,.22);border-radius:16px;padding:14px 12px;color:white;font-weight:850;font-size:14px;background:linear-gradient(110deg,rgba(160,28,255,.9),rgba(211,67,255,.8));box-shadow:0 9px 25px rgba(153,0,255,.22),inset 0 1px rgba(255,255,255,.3)}.random:active,.chip:active,.play:active,.pager button:active,.toolBtn:active{transform:scale(.97)}.filters{display:flex;gap:8px;overflow-x:auto;padding:4px 1px 14px;scrollbar-width:none}.filters::-webkit-scrollbar{display:none}.chip{flex:0 0 auto;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.055);color:#e8dced;padding:10px 15px;border-radius:30px;white-space:nowrap;font-size:12px;backdrop-filter:blur(16px);transition:.2s}.chip.active{background:linear-gradient(110deg,#8f20dc,#ca52f5);border-color:rgba(255,255,255,.28);box-shadow:0 5px 18px rgba(164,39,255,.25);font-weight:800}.section{font-size:13px;color:#dfc9ef;margin:7px 3px 12px;font-weight:750;letter-spacing:.2px}.list{display:grid;gap:9px;transition:opacity .2s}.song{display:flex;align-items:center;gap:12px;padding:12px;border-radius:19px;border:1px solid rgba(255,255,255,.12);background:linear-gradient(130deg,rgba(255,255,255,.09),rgba(255,255,255,.035));box-shadow:0 7px 22px rgba(0,0,0,.13),inset 0 1px rgba(255,255,255,.07);backdrop-filter:blur(18px);transition:transform .18s,border-color .18s}.song:active{transform:scale(.985)}.disc{width:46px;height:46px;border-radius:16px;display:grid;place-items:center;flex-shrink:0;background:linear-gradient(145deg,rgba(202,70,255,.85),rgba(100,30,160,.75));border:1px solid rgba(255,255,255,.22);font-size:22px;box-shadow:0 5px 20px rgba(164,37,255,.2)}.meta{min-width:0;flex:1}.title{font-weight:750;font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.artist{font-size:11px;color:var(--muted);margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.play{border:1px solid rgba(255,255,255,.22);border-radius:13px;background:linear-gradient(120deg,#9b1ce8,#c43df1);color:white;font-weight:850;padding:10px 13px;min-width:64px;box-shadow:0 5px 15px rgba(154,0,255,.2)}.play:disabled{opacity:.5}.pager{display:flex;align-items:center;justify-content:center;gap:14px;margin:18px 0 22px;color:#d8c8e5;font-size:12px}.pager button{border:1px solid var(--line);background:rgba(255,255,255,.07);color:white;border-radius:13px;padding:10px 14px;backdrop-filter:blur(16px)}.pager button:disabled{opacity:.3}.empty,.notice{text-align:center;color:var(--muted);padding:30px 8px;border:1px dashed rgba(255,255,255,.12);border-radius:18px}.player{position:fixed;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:5;max-width:696px;margin:auto;padding:12px;border:1px solid rgba(234,182,255,.28);border-radius:23px;background:linear-gradient(145deg,rgba(54,31,72,.88),rgba(20,13,31,.9));box-shadow:0 18px 50px rgba(0,0,0,.48),0 0 30px rgba(168,47,255,.18),inset 0 1px rgba(255,255,255,.18);backdrop-filter:blur(32px) saturate(170%);-webkit-backdrop-filter:blur(32px) saturate(170%)}.player[hidden]{display:none}.playerTop{display:flex;gap:11px;align-items:center}.cover{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(145deg,#c44cff,#542078);border:1px solid rgba(255,255,255,.24);font-size:23px;box-shadow:0 0 20px rgba(174,46,255,.24)}.playerMeta{min-width:0;flex:1}.playerMeta b,.playerMeta small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.playerMeta b{font-size:13px}.playerMeta small{color:#c2b1d2;font-size:11px;margin-top:3px}.miniControls{display:flex;align-items:center;gap:8px}.iconBtn{width:38px;height:38px;border:1px solid rgba(255,255,255,.17);border-radius:13px;background:rgba(255,255,255,.08);color:white;font-size:16px}.iconBtn.main{background:linear-gradient(135deg,#a521ed,#d24cff);border-color:rgba(255,255,255,.25);font-size:18px}.progressLine{display:flex;align-items:center;gap:8px;margin:9px 2px 2px;color:#c9b8d8;font-size:10px}.progressLine input{flex:1;min-width:0;accent-color:#d65bff;height:4px}.expandedTools{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.toolBtn,.toolLink{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.075);color:#f7edff;border-radius:12px;padding:9px 10px;text-decoration:none;font-size:11px;backdrop-filter:blur(14px)}.toolBtn:active{background:rgba(192,70,255,.22)}.playerToggle{font-size:11px;color:#d9b9ed;background:none;border:0;padding:6px}.player.collapsed .progressLine,.player.collapsed .expandedTools{display:none}.player.collapsed{padding:9px 11px}.modal{position:fixed;inset:0;background:rgba(5,3,10,.68);z-index:20;display:none;align-items:flex-end;justify-content:center;padding:14px;backdrop-filter:blur(8px)}.modalBox{width:100%;max-width:520px;background:linear-gradient(145deg,rgba(55,34,72,.96),rgba(20,13,31,.97));border:1px solid rgba(236,184,255,.25);border-radius:25px;padding:20px;box-shadow:0 20px 70px #0009;backdrop-filter:blur(30px)}.modalHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.modalBox h3{font-size:17px;margin:0}.modalBox p{font-size:13px;color:#d2c1df;margin:11px 0}.modalBox button{border:1px solid var(--line);background:rgba(255,255,255,.1);color:white;border-radius:11px;padding:8px 12px}.foot{text-align:center;color:#887994;font-size:10px;margin:25px 0 5px}
  </style></head><body><main class="wrap"><header class="head"><div class="logo">&#127911;</div><div class="brand">GROVE MUSIC</div><div class="sub">YOUR MUSIC LIBRARY</div><div class="stats"><span id="total">Loading library…</span></div></header><div class="toolbar"><button class="random" id="randomBtn">✦ &nbsp; Random discovery</button></div><div class="searchWrap"><span class="searchIcon">⌕</span><input class="search" id="search" placeholder="Search songs or artists…" autocomplete="off"><button class="clearSearch" id="clearSearch" aria-label="Clear search">×</button></div><nav class="filters" id="genres"><button class="chip active" data-genre="All">All</button></nav><div class="section" id="section">All songs</div><section class="list" id="list"><div class="empty">Loading songs…</div></section><div class="pager"><button id="prev">← Previous</button><span id="page">1 / 1</span><button id="next">Next →</button></div><div class="foot">GROVE STREET MUSIC · YOUR SOUND SPACE</div></main><section class="player glass collapsed" id="player" hidden><div class="playerTop"><div class="cover">♫</div><div class="playerMeta"><b id="nowTitle">Select a song</b><small id="nowArtist">Grove Music</small></div><div class="miniControls"><button class="iconBtn" id="expandPlayer" aria-label="Expand player">⌃</button><button class="iconBtn main" id="playPause" aria-label="Play or pause">▶</button></div></div><div class="progressLine"><span id="currentTime">0:00</span><input id="seek" type="range" min="0" max="1000" value="0"><span id="duration">0:00</span></div><audio id="audio" preload="none"></audio><div class="expandedTools"><button class="toolBtn" id="prevTrack">⏮ Previous</button><button class="toolBtn" id="nextTrack">Next ⏭</button><button class="toolBtn" id="sendBtn">↗ Send to Telegram</button><button class="toolBtn" id="infoBtn">ⓘ Details</button><button class="toolBtn" id="favBtn">♡ Favorite</button><a class="toolLink" id="downloadBtn" href="#" download>↓ Save</a></div></section><div class="modal" id="detailsModal"><div class="modalBox"><div class="modalHead"><h3 id="detailTitle">Song details</h3><button id="closeDetails">Close</button></div><p id="detailArtist"></p><p id="detailAlbum"></p><p id="detailGenre"></p></div></div><script>
  const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand();try{tg.setHeaderColor('#100b1c');tg.setBackgroundColor('#100b1c')}catch(e){}}
  const $=id=>document.getElementById(id);let genre='All',page=0,totalPages=1,searchTimer=null,loading=false,currentSong=null,queue=[],shuffle=false,favoriteIds=new Set();const audio=$('audio');
  async function api(url,opts={}){const r=await fetch(url,{...opts,headers:{'Content-Type':'application/json','X-Telegram-Init-Data':tg?.initData||'',...(opts.headers||{})}});if(!r.ok)throw new Error('Request failed ('+r.status+')');return r.json()}
  function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function isFav(id){return favoriteIds.has(Number(id))}
  async function loadFavorites(){const d=await api('/api/app/favorites');favoriteIds=new Set((d.favorites||[]).map(Number));if(currentSong)$('favBtn').textContent=isFav(currentSong.id)?'♥ Favorited':'♡ Favorite';}
  async function loadGenres(){const d=await api('/api/app/genres');$('total').textContent=Number(d.total||0).toLocaleString()+' tracks · '+Math.ceil((d.total||0)/15)+' pages';const box=$('genres');box.innerHTML='';[{name:'All',count:Number(d.total||0)},...(d.genres||[])].forEach(g=>{const name=typeof g==='string'?g:g.name;const count=typeof g==='string'?null:Number(g.count||0);const b=document.createElement('button');b.className='chip'+(name===genre?' active':'');b.textContent=name+(count===null?'':' · '+count.toLocaleString());b.dataset.genre=name;b.onclick=()=>{genre=name;page=0;loadGenres().then(loadSongs)};box.appendChild(b)})}
  async function loadSongs(){if(loading)return;loading=true;$('list').style.opacity='.45';try{const q=new URLSearchParams({genre,page:String(page)});const term=$('search').value.trim();if(term)q.set('q',term);const d=await api('/api/app/songs?'+q);totalPages=Math.max(1,Number(d.total_pages||1));page=Math.min(page,totalPages-1);$('section').textContent=(genre==='All'?'All songs':genre)+(term?' · Search results':'');$('list').innerHTML='';queue=d.songs||[];if(!queue.length){$('list').innerHTML='<div class="empty">No songs found.</div>'}else queue.forEach(s=>{const row=document.createElement('article');row.className='song';row.innerHTML='<div class="disc">♫</div><div class="meta"><div class="title">'+esc(s.title)+'</div><div class="artist">'+esc(s.artist)+'</div></div><button class="play">Play</button>';const btn=row.querySelector('button');btn.onclick=()=>playSong(s.id,btn);$('list').appendChild(row)});$('page').textContent=(page+1)+' / '+totalPages;$('prev').disabled=page<=0;$('next').disabled=page>=totalPages-1}catch(e){$('list').innerHTML='<div class="notice">Could not load songs. Please try again.</div>'}finally{$('list').style.opacity='1';loading=false}}
  function fmt(t){if(!Number.isFinite(t))return '0:00';const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0')}
  async function playSong(id,btn){if(btn){btn.disabled=true;btn.textContent='…'}try{const d=await api('/api/app/song?id='+encodeURIComponent(id));if(!d.song)throw new Error('Song not found');currentSong=d.song;$('player').hidden=false;$('player').classList.remove('collapsed');$('nowTitle').textContent=d.song.title;$('nowArtist').textContent=d.song.artist;if(!d.stream_url)throw new Error('Secure stream link unavailable.');$('audio').src=d.stream_url;$('downloadBtn').href=$('audio').src;$('downloadBtn').download=(d.song.artist+' - '+d.song.title+'.mp3').replace(/[\\/:*?"<>|]/g,'_');$('favBtn').textContent=isFav(id)?'♥ Favorited':'♡ Favorite';$('playPause').textContent='Ⅱ';await audio.play();$('player').scrollIntoView({behavior:'smooth',block:'nearest'})}catch(e){alert('Could not play this song: '+e.message)}finally{if(btn){btn.disabled=false;btn.textContent='Play'}}}
  $('playPause').onclick=()=>{if(!audio.src)return;if(audio.paused)audio.play().catch(()=>{});else audio.pause()};audio.addEventListener('play',()=>$('playPause').textContent='Ⅱ');audio.addEventListener('pause',()=>$('playPause').textContent='▶');audio.addEventListener('timeupdate',()=>{if(audio.duration){$('seek').value=Math.round(audio.currentTime/audio.duration*1000);$('currentTime').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration)}});audio.addEventListener('loadedmetadata',()=>{$('duration').textContent=fmt(audio.duration)});$('seek').oninput=()=>{if(audio.duration)audio.currentTime=(Number($('seek').value)/1000)*audio.duration};
  $('expandPlayer').onclick=()=>{$('player').classList.toggle('collapsed');$('expandPlayer').textContent=$('player').classList.contains('collapsed')?'⌃':'⌄'};
  function stepTrack(direction){if(!queue.length)return;let i=queue.findIndex(x=>Number(x.id)===Number(currentSong?.id));if(shuffle){let n=Math.floor(Math.random()*queue.length);if(queue.length>1&&n===i)n=(n+1)%queue.length;i=n}else i+=direction;if(i<0||i>=queue.length){if(direction>0){page++;if(page<totalPages)loadSongs().then(()=>queue[0]&&playSong(queue[0].id));else page=totalPages-1}return}playSong(queue[i].id)}$('prevTrack').onclick=()=>stepTrack(-1);$('nextTrack').onclick=()=>stepTrack(1);audio.addEventListener('ended',()=>stepTrack(1));
  $('sendBtn').onclick=async()=>{if(!currentSong)return;if(!tg?.initData){alert('Open this Mini App inside Telegram first.');return}const b=$('sendBtn');b.disabled=true;try{const d=await api('/api/app/play',{method:'POST',body:JSON.stringify({id:currentSong.id,initData:tg.initData})});if(!d.ok)throw new Error(d.error||'Could not send');tg.showPopup?.({title:'Grove Music',message:'Sent to your Telegram chat.',buttons:[{type:'ok'}]})}catch(e){alert(e.message)}finally{b.disabled=false}};
  $('infoBtn').onclick=()=>{if(!currentSong)return;$('detailTitle').textContent=currentSong.title;$('detailArtist').textContent='Artist: '+(currentSong.artist||'Unknown');$('detailAlbum').textContent='Album: '+(currentSong.album||'Unknown');$('detailGenre').textContent='Genre: '+(currentSong.genre||'Unknown');$('detailsModal').style.display='flex'};$('closeDetails').onclick=()=>$('detailsModal').style.display='none';$('detailsModal').onclick=e=>{if(e.target===$('detailsModal'))$('detailsModal').style.display='none'};
  $('favBtn').onclick=async()=>{if(!currentSong)return;const id=Number(currentSong.id),wasFav=isFav(id),b=$('favBtn');b.disabled=true;try{await api('/api/app/favorite',{method:'POST',body:JSON.stringify({id,favorite:!wasFav})});if(wasFav)favoriteIds.delete(id);else favoriteIds.add(id);b.textContent=isFav(id)?'♥ Favorited':'♡ Favorite'}catch(e){alert('Could not update favorites: '+e.message)}finally{b.disabled=false}};
  $('prev').onclick=()=>{if(page>0){page--;loadSongs()}};$('next').onclick=()=>{if(page<totalPages-1){page++;loadSongs()}};$('search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{page=0;loadSongs()},280)});$('clearSearch').onclick=()=>{$('search').value='';page=0;loadSongs();$('search').focus()};$('randomBtn').onclick=async()=>{const b=$('randomBtn');b.disabled=true;b.textContent='Finding your next track…';try{const d=await api('/api/app/random');if(!d.song?.id)throw new Error('No songs are available.');await playSong(d.song.id)}catch(e){alert(e.message||'Could not play a random song')}finally{b.disabled=false;b.textContent='✦  Random discovery'}};
  loadGenres().then(loadSongs).catch(()=>{$('total').textContent='Grove Music';$('list').innerHTML='<div class="notice">Unable to connect to the library.</div>'});loadFavorites().catch(()=>{});
  </script></body></html>`;
}

export default {
  async fetch(request, env, ctx) {
    loadRuntimeSecrets(env);
    if (!BOT_TOKEN) return new Response('Worker is missing the BOT_TOKEN secret.', { status: 500 });
    
    const url = new URL(request.url);
    if (url.pathname === '/app' || url.pathname === '/app/') {
      return new Response(buildMiniAppHTML(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    
    let miniAppUser = null;
    if (url.pathname.startsWith('/api/app/') && url.pathname !== '/api/app/stream') {
      miniAppUser = await verifyMiniAppInitData(request.headers.get('X-Telegram-Init-Data') || '');
      if (!miniAppUser) return Response.json({ error: 'Open Grove Music from Telegram.' }, { status: 401 });
      if (!ADMIN_IDS.includes(Number(miniAppUser.id)) && !(await checkMembership(Number(miniAppUser.id)))) {
        return Response.json({ error: 'Join the Grove Street Music channel to use the player.' }, { status: 403 });
      }
    }
    
    if (url.pathname === '/api/app/genres' && request.method === 'GET') {
      try {
        const totalRow = await env.MY_DB.prepare('SELECT COUNT(*) AS total FROM songs WHERE file_id IS NOT NULL').first();
        const genreExpr = genreCaseSql('genre');
        const { results } = await env.MY_DB.prepare(`SELECT ${genreExpr} AS genre, COUNT(*) AS count FROM songs WHERE file_id IS NOT NULL GROUP BY ${genreExpr} ORDER BY count DESC, genre ASC`).all();
        const grouped = (results || []).filter(r => r.genre).map(r => ({ name: r.genre, count: Number(r.count || 0) }));
        return Response.json({ total: Number(totalRow?.total || 0), genres: grouped });
      } catch (e) { return Response.json({ error: 'Database query failed' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/songs' && request.method === 'GET') {
      try {
        const genre = (url.searchParams.get('genre') || 'All').slice(0, 60);
        const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
        const page = Math.max(0, Math.min(100000, Number.parseInt(url.searchParams.get('page') || '0', 10) || 0));
        const limit = 15, where = ['file_id IS NOT NULL'], binds = [];
        if (genre !== 'All') { where.push(`${genreCaseSql('genre')} = ?`); binds.push(genre); }
        if (q) { where.push('(lower(title) LIKE ? OR lower(artist) LIKE ?)'); binds.push('%' + q.toLowerCase() + '%', '%' + q.toLowerCase() + '%'); }
        const clause = where.join(' AND ');
        const count = await env.MY_DB.prepare('SELECT COUNT(*) AS total FROM songs WHERE ' + clause).bind(...binds).first();
        const total = Number(count?.total || 0), pages = Math.max(1, Math.ceil(total / limit)), safePage = Math.min(page, pages - 1);
        const { results } = await env.MY_DB.prepare('SELECT rowid AS id, title, artist FROM songs WHERE ' + clause + ' ORDER BY lower(title) ASC LIMIT ? OFFSET ?').bind(...binds, limit, safePage * limit).all();
        return Response.json({ total, total_pages: pages, page: safePage, songs: results || [] }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (e) { return Response.json({ error: 'Database query failed' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/random' && request.method === 'GET') {
      try {
        const song = await env.MY_DB.prepare('SELECT rowid AS id, title, artist FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
        return Response.json({ song: song || null });
      } catch (e) { return Response.json({ error: 'Database query failed' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/song' && request.method === 'GET') {
      try {
        const id = Number(url.searchParams.get('id'));
        if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ error: 'Invalid song.' }, { status: 400 });
        const song = await env.MY_DB.prepare('SELECT rowid AS id,title,artist,album,genre FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(id).first();
        if (!song) return Response.json({ song: null }, { headers: { 'Cache-Control': 'no-store' } });
        const expires = Math.floor(Date.now() / 1000) + 3600;
        const sig = await signMediaToken('stream:' + id, expires, env.MEDIA_SIGNING_SECRET);
        if (!sig) return Response.json({ error: 'MEDIA_SIGNING_SECRET is not configured.' }, { status: 503 });
        song.stream_url = '/api/app/stream?id=' + id + '&expires=' + expires + '&sig=' + sig;
        return Response.json({ song, stream_url: song.stream_url }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (e) { return Response.json({ error: 'Could not load song.' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/favorites' && request.method === 'GET') {
      try {
        await env.MY_DB.prepare('CREATE TABLE IF NOT EXISTS user_favorites (user_id INTEGER NOT NULL, song_id INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY (user_id, song_id))').run();
        const { results } = await env.MY_DB.prepare('SELECT song_id FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC').bind(Number(miniAppUser.id)).all();
        return Response.json({ favorites: (results || []).map(r => Number(r.song_id)) }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (e) { return Response.json({ error: 'Could not load favorites.' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/favorite' && request.method === 'POST') {
      try {
        const body = await request.json();
        const id = Number(body.id);
        if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ error: 'Invalid song.' }, { status: 400 });
        const exists = await env.MY_DB.prepare('SELECT rowid FROM songs WHERE rowid = ? AND file_id IS NOT NULL').bind(id).first();
        if (!exists) return Response.json({ error: 'Song not found.' }, { status: 404 });
        await env.MY_DB.prepare('CREATE TABLE IF NOT EXISTS user_favorites (user_id INTEGER NOT NULL, song_id INTEGER NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY (user_id, song_id))').run();
        if (body.favorite === true) await env.MY_DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, song_id) VALUES (?, ?)').bind(Number(miniAppUser.id), id).run();
        else await env.MY_DB.prepare('DELETE FROM user_favorites WHERE user_id = ? AND song_id = ?').bind(Number(miniAppUser.id), id).run();
        return Response.json({ ok: true, favorite: body.favorite === true });
      } catch (e) { return Response.json({ error: 'Could not update favorite.' }, { status: 500 }); }
    }
    
    if (url.pathname === '/api/app/stream' && request.method === 'GET') {
      try {
        const id = Number(url.searchParams.get('id'));
        if (!Number.isSafeInteger(id) || id <= 0) return new Response('Invalid song', { status: 400 });
        if (!(await verifyMediaToken('stream:' + id, url.searchParams.get('expires'), url.searchParams.get('sig'), env.MEDIA_SIGNING_SECRET, 3600))) return new Response('Invalid or expired stream link', { status: 403 });
        const song = await env.MY_DB.prepare('SELECT file_id FROM songs WHERE rowid=? AND file_id IS NOT NULL').bind(id).first();
        if (!song?.file_id) return new Response('Song not found', { status: 404 });
        const fi = await tgApi('getFile', { file_id: song.file_id });
        const fileUrl = 'https://api.telegram.org/file/bot' + BOT_TOKEN + '/' + fi.result.file_path;
        const headers = {}; const range = request.headers.get('Range'); if (range) headers.Range = range;
        const upstream = await fetch(fileUrl, { headers });
        if (!upstream.ok && upstream.status !== 206) return new Response('Audio source unavailable', { status: 502 });
        const outHeaders = new Headers(); outHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'audio/mpeg'); outHeaders.set('Accept-Ranges', 'bytes'); outHeaders.set('Cache-Control', 'private, no-store');
        for (const h of ['Content-Length', 'Content-Range']) { const v = upstream.headers.get(h); if (v) outHeaders.set(h, v); }
        return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
      } catch (e) { return new Response('Audio stream unavailable', { status: 502 }); }
    }
    
    if (url.pathname === '/api/app/play' && request.method === 'POST') {
      try {
        const body = await request.json();
        const user = miniAppUser;
        if (!user) return Response.json({ ok: false, error: 'Open this Mini App through Telegram and try again.' }, { status: 401 });
        const id = Number(body.id);
        if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ ok: false, error: 'Invalid song.' }, { status: 400 });
        const song = await env.MY_DB.prepare('SELECT file_id, title, artist, channel_msg_id FROM songs WHERE rowid = ?').bind(id).first();
        if (!song?.file_id) return Response.json({ ok: false, error: 'Song not found.' }, { status: 404 });
        await tgApi('sendAudio', { chat_id: user.id, audio: song.file_id, title: song.title, performer: song.artist, caption: '\U0001f3b5 <b>' + escapeHtml(song.artist) + '</b> - ' + escapeHtml(song.title) + '\n\n\U0001f5a4 @Grove_street_music', parse_mode: 'HTML' });
        return Response.json({ ok: true });
      } catch (e) { return Response.json({ ok: false, error: 'Could not send the song. Start the bot first, then retry.' }, { status: 500 }); }
    }
    
    if (url.pathname.startsWith('/audio/')) {
      const rawId = url.pathname.split('/')[2];
      if (!rawId) return new Response('Missing', { status: 400 });
      try {
        const fId = decodeURIComponent(rawId);
        if (!(await verifyMediaToken('audio:' + fId, url.searchParams.get('expires'), url.searchParams.get('sig'), env.MEDIA_SIGNING_SECRET, 900))) return new Response('Invalid or expired media link', { status: 403 });
        const fi = await tgApi('getFile', { file_id: fId });
        const fu = 'https://api.telegram.org/file/bot' + BOT_TOKEN + '/' + fi.result.file_path;
        const upstream = await fetch(fu);
        if (!upstream.ok) return new Response('Audio source unavailable', { status: 502 });
        return new Response(upstream.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, no-store' } });
      } catch (e) { return new Response('Audio unavailable', { status: 502 }); }
    }
    
    if (request.method !== 'POST') return new Response('Bot is running', { status: 200 });

    // 🔒 چک کردن امنیت Webhook (دقیقاً طبق درخواست شما)
    const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (secretHeader !== 'grove_music_secure_2026') {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const u = await request.json();

      if (u.widget_query) {
        const widgetQuery = u.widget_query;
        const chatId = widgetQuery.from.id;
        if (!ADMIN_IDS.includes(Number(chatId)) && !(await checkMembership(Number(chatId)))) {
          try { await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: false, error: 'Join the channel first, then open the player again.' }) }); } catch (_) {}
          return new Response('OK', { status: 200 });
        }
        let reqData = {};
        try { reqData = JSON.parse(widgetQuery.data); } catch (e) {}

        if (reqData.action === 'random') {
          const { results } = await env.MY_DB.prepare('SELECT * FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').all();
          
          try {
            await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: true }) });
          } catch (e) {}

          if (results && results.length > 0) {
            const song = results[0];
            const btns = [];
            if (song.channel_msg_id && song.channel_msg_id > 0) {
              btns.push([{ text: '\uD83C\uDFB5 \u0645\u0634\u0627\u0647\u062F\u0647 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644', url: buildChannelLink(song.channel_msg_id), style: 'primary' }]);
            }
            const p = {
              chat_id: chatId, audio: song.file_id, title: song.title, performer: song.artist,
              caption: '\uD83C\uDFB5 <b>' + escapeHtml(song.artist) + '</b> - ' + escapeHtml(song.title) + '\n\n\uD83D\uDDA4 @Grove_street_music',
              parse_mode: 'HTML'
            };
            if (btns.length > 0) p.reply_markup = { inline_keyboard: btns };
            
            try {
              await tgApi('sendAudio', p);
            } catch (err) {
              // Send the error directly to the admin.
              await tgApi('sendMessage', { chat_id: ADMIN_IDS[0], text: '\u274c \u062e\u0637\u0627\u06cc \u0627\u0631\u0633\u0627\u0644 \u0622\u0647\u0646\u06af \u062a\u0635\u0627\u062f\u0641\u06cc:\n' + err.message });
            }
          }
          return new Response('OK', { status: 200 });
        }

        else if (reqData.action === 'genre_stats') {
          const stats = await env.MY_DB.prepare(`
            SELECT COUNT(*) AS total,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%phonk%' OR lower(COALESCE(title,'')) LIKE '%phonk%' OR lower(COALESCE(title,'')) LIKE '%drift%' OR lower(COALESCE(artist,'')) LIKE '%phonk%' THEN 1 ELSE 0 END) AS phonk,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%funk%' OR lower(COALESCE(title,'')) LIKE '%funk%' OR lower(COALESCE(artist,'')) LIKE '%mc %' OR lower(COALESCE(artist,'')) LIKE '%dj %' THEN 1 ELSE 0 END) AS funk,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%hip%' OR lower(COALESCE(genre,'')) LIKE '%rap%' THEN 1 ELSE 0 END) AS hiphop,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%pop%' THEN 1 ELSE 0 END) AS pop,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%rock%' THEN 1 ELSE 0 END) AS rock,
              SUM(CASE WHEN lower(COALESCE(genre,'')) LIKE '%electro%' OR lower(COALESCE(genre,'')) LIKE '%edm%' OR lower(COALESCE(genre,'')) LIKE '%house%' THEN 1 ELSE 0 END) AS electronic
            FROM songs WHERE file_id IS NOT NULL
          `).first();
          const payload = {
            total: Number(stats && stats.total || 0),
            genres: {
              'Phonk': Number(stats && stats.phonk || 0),
              'Funk': Number(stats && stats.funk || 0),
              'Hip-Hop': Number(stats && stats.hiphop || 0),
              'Pop': Number(stats && stats.pop || 0),
              'Rock': Number(stats && stats.rock || 0),
              'Electronic': Number(stats && stats.electronic || 0)
            }
          };
          await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify(payload) });
          return new Response('OK', { status: 200 });
        }

        else if (reqData.action === 'list_by_genre') {
          const page = reqData.page || 0;
          const limit = 5;
          const offset = page * limit;
          const genre = reqData.genre || 'All';

          // Shared filters for the count and song queries.
          let condition = " AND file_id IS NOT NULL";
          const params = [];
          if (genre === 'Phonk') condition += " AND (lower(genre) LIKE '%phonk%' OR lower(title) LIKE '%phonk%' OR lower(title) LIKE '%drift%' OR lower(artist) LIKE '%phonk%')";
          else if (genre === 'Funk') condition += " AND (lower(genre) LIKE '%funk%' OR lower(title) LIKE '%funk%' OR lower(artist) LIKE '%mc %' OR lower(artist) LIKE '%dj %')";
          else if (genre === 'Hip-Hop') condition += " AND (lower(genre) LIKE '%hip%' OR lower(genre) LIKE '%rap%')";
          else if (genre === 'Pop') condition += " AND (lower(genre) LIKE '%pop%')";
          else if (genre === 'Rock') condition += " AND (lower(genre) LIKE '%rock%')";
          else if (genre === 'Electronic') condition += " AND (lower(genre) LIKE '%electro%' OR lower(genre) LIKE '%edm%' OR lower(genre) LIKE '%house%')";

          // 1. Count all matching songs for the page indicator.
          const countRes = await env.MY_DB.prepare("SELECT COUNT(*) as total FROM songs WHERE 1=1" + condition).first();
          const totalPages = Math.ceil((countRes ? countRes.total : 0) / limit) || 1;

          // 2. Fetch songs for the current page.
          const sql = "SELECT rowid AS song_id, file_id, title, artist, channel_msg_id FROM songs WHERE 1=1" + condition + ' ORDER BY lower(title) ASC LIMIT ? OFFSET ?';
          params.push(limit + 1, offset);

          const { results } = await env.MY_DB.prepare(sql).bind(...params).all();
          const songs = [];
          let hasNext = false;
          if (results && results.length > 0) {
            if (results.length > limit) hasNext = true;
            for (let i = 0; i < Math.min(results.length, limit); i++) {
              songs.push({ song_id: results[i].song_id, title: results[i].title, artist: results[i].artist });
            }
          }

          await tgApi('answerWidgetQuery', {
            widget_query_id: widgetQuery.id,
            data: JSON.stringify({ songs, has_next: hasNext, total_pages: totalPages })
          });
          return new Response('OK', { status: 200 });
        }

        else if (reqData.action === 'play') {
          // TelegramWidget.request accepts at most 64 UTF-8 bytes, so use the compact database row ID.
          const songId = Number(reqData.id);
          if (!Number.isSafeInteger(songId) || songId <= 0) {
            await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: false, error: 'Invalid song ID' }) });
            return new Response('OK', { status: 200 });
          }

          const song = await env.MY_DB.prepare('SELECT file_id, title, artist, channel_msg_id FROM songs WHERE rowid = ?').bind(songId).first();
          if (!song || !song.file_id) {
            await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: false, error: 'Song not found' }) });
            return new Response('OK', { status: 200 });
          }

          // Acknowledge the widget request first, then send the audio.
          await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: true }) });
          const audioParams = {
            chat_id: chatId,
            audio: song.file_id,
            title: song.title,
            performer: song.artist,
            caption: '\uD83C\uDFB5 <b>' + escapeHtml(song.artist) + '</b> - ' + escapeHtml(song.title) + '\n\n\uD83D\uDDA4 @Grove_street_music',
            parse_mode: 'HTML'
          };
          if (song.channel_msg_id && song.channel_msg_id > 0) {
            audioParams.reply_markup = { inline_keyboard: [[{ text: '\uD83C\uDFB5 \u0645\u0634\u0627\u0647\u062F\u0647 \u062F\u0631 \u06A9\u0627\u0646\u0627\u0644', url: buildChannelLink(song.channel_msg_id), style: 'primary' }]] };
          }
          try {
            await tgApi('sendAudio', audioParams);
          } catch (err) {
            try { await tgApi('sendMessage', { chat_id: chatId, text: '\u274c \u062e\u0637\u0627\u06cc \u0627\u0631\u0633\u0627\u0644 \u0622\u0647\u0646\u06af: ' + err.message }); } catch (notifyErr) {}
          }
          return new Response('OK', { status: 200 });
        }

        try { await tgApi('answerWidgetQuery', { widget_query_id: widgetQuery.id, data: JSON.stringify({ ok: false }) }); } catch (e) {}
        return new Response('OK', { status: 200 });
      }

      if (u.callback_query) { ctx.waitUntil(handleCallbackQuery(u.callback_query, env)); return new Response('OK', { status: 200 }); }
      const m = u.message;
      if (!m) return new Response('OK', { status: 200 });
      const actorId = Number(m.from?.id || m.chat.id);
      const messageIsAdmin = ADMIN_IDS.includes(actorId);
      if (m.chat.type === 'private' && !messageIsAdmin && m.text !== '/start' && !(await checkMembership(actorId))) {
        await sendForceJoin(m.chat.id, env);
        return new Response('OK', { status: 200 });
      }

      if (m.text === '/myid') { await tgApi('sendMessage', { chat_id: m.chat.id, text: '\uD83C\uDD94 ID: <code>' + m.chat.id + '</code>', parse_mode: 'HTML' }); return new Response('OK', { status: 200 }); }

      if (m.text === '/player') {
        if (m.chat.type !== 'private') {
          await tgApi('sendMessage', { chat_id: m.chat.id, text: '\u26A0\uFE0F \u0627\u06CC\u0646 \u062F\u0633\u062A\u0648\u0631 \u0641\u0642\u0637 \u062F\u0631 \u0686\u062A \u062E\u0635\u0648\u0635\u06CC \u0628\u0627 \u0631\u0628\u0627\u062A \u06A9\u0627\u0631 \u0645\u06CC\u200C\u06A9\u0646\u062F.' });
          return new Response('OK', { status: 200 });
        }
        const userLang = await getUserLang(m.chat.id, env);
        await tgApi('sendWidget', { chat_id: m.chat.id, allow_queries: true, html: buildWidgetHTML(userLang) });
        return new Response('OK', { status: 200 });
      }

      if (m.text === '/postplayer' && messageIsAdmin) {
        await tgApi('sendMessage', {
          chat_id: m.chat.id,
          text: '\uD83C\uDFA7 <b>Grove Music Player</b>\n\n\u0628\u0631\u0627\u06CC \u06AF\u0648\u0634 \u062F\u0627\u062F\u0646 \u0628\u0647 \u0622\u0647\u0646\u06AF\u200C\u0647\u0627\u06CC \u06A9\u0627\u0646\u0627\u0644\u060C \u0631\u0648\u06CC \u062F\u06A9\u0645\u0647 \u0632\u06CC\u0631 \u06A9\u0644\u06CC\u06A9 \u06A9\u0646\u06CC\u062F:',
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[
              { text: '\uD83C\uDFB5 \u0648\u0631\u0648\u062F \u0628\u0647 \u067E\u0644\u06CC\u0631 \u0645\u0648\u0632\u06CC\u06A9', url: 'https://t.me/' + BOT_USERNAME + '?start=player', style: 'primary' }
            ]]
          }
        });
        return new Response('OK', { status: 200 });
      }

      if (m.audio && ADMIN_IDS.includes(m.chat.id) && m.forward_from_chat && m.forward_from_message_id) {
        const s = await getState(m.chat.id, env);
        const isFromChannel = (m.forward_from_chat.username === CHANNEL_USERNAME) || (m.forward_from_chat.id && String(m.forward_from_chat.id) === String(CHANNEL_ID));
        if (s && s.state_type === 'bulkfix' && isFromChannel) {
          const fwdMsgId = m.forward_from_message_id;
          const fileId = m.audio.file_id;
          const title = (m.audio.title || '').trim();
          const performer = (m.audio.performer || '').trim();
          const t = T[await getUserLang(m.chat.id, env)];
          const byFileId = await env.MY_DB.prepare('SELECT rowid, title, artist FROM songs WHERE file_id = ?').bind(fileId).first();
          let matched = byFileId;
          if (!matched && title && performer) matched = await env.MY_DB.prepare('SELECT rowid, title, artist FROM songs WHERE lower(title) = lower(?) AND lower(artist) = lower(?) LIMIT 1').bind(title, performer).first();
          if (matched) {
            await env.MY_DB.prepare('UPDATE songs SET channel_msg_id = ? WHERE rowid = ?').bind(fwdMsgId, matched.rowid).run();
            await tgApi('sendMessage', { chat_id: m.chat.id, text: t.bulkfix_updated + '\n<b>' + escapeHtml(matched.artist) + '</b> - ' + escapeHtml(matched.title) + '\nmsg_id = <code>' + fwdMsgId + '</code>', parse_mode: 'HTML' });
          } else {
            await tgApi('sendMessage', { chat_id: m.chat.id, text: t.bulkfix_notfound + '\n<b>' + escapeHtml(performer || '?') + '</b> - ' + escapeHtml(title || '?'), parse_mode: 'HTML' });
          }
          return new Response('OK', { status: 200 });
        }
      }

      if (m.audio && ADMIN_IDS.includes(m.chat.id)) {
        const s = await getState(m.chat.id, env);
        if (s && s.state_type === 'version') {
          const sd = JSON.parse(s.payload);
          const label = m.audio.title || m.audio.file_name || 'New';
          const vId = 'v' + sd.key.replace(/[^a-z0-9]/gi, '') + Math.random().toString(36).substring(2, 8);
          await env.MY_DB.prepare('INSERT INTO versions (version_id, song_key, label, file_id) VALUES (?, ?, ?, ?)').bind(vId, sd.key, label, m.audio.file_id).run();
          const t2 = T[await getUserLang(m.chat.id, env)];
          await tgApi('sendMessage', { chat_id: m.chat.id, text: t2.ver_recv, reply_markup: { inline_keyboard: [[{ text: t2.done, callback_data: 'donever-' + sd.key, style: 'success' }], [{ text: t2.cancel_op, callback_data: 'cancelver-' + sd.key, style: 'danger' }]] } });
          return new Response('OK', { status: 200 });
        }
        if (s && s.state_type === 'import') {
          let oid = (m.forward_from_chat && m.forward_from_chat.username === CHANNEL_USERNAME) ? m.forward_from_message_id : null;
          await saveSongToIndex(m.audio.file_id, m.audio.title || 'Unknown', m.audio.performer || 'Unknown', oid, env, m.audio.album || '', '');
          const t2 = T[await getUserLang(m.chat.id, env)];
          await tgApi('sendMessage', { chat_id: m.chat.id, text: t2.imported });
          return new Response('OK', { status: 200 });
        }
      }

      if (m.text) {
        const text = m.text;
        const chatId = m.chat.id;
        const isAdmin = ADMIN_IDS.includes(actorId);
        const t = T[await getUserLang(chatId, env)];

        if (isAdmin) {
          const s = await getState(chatId, env);
          if (s && s.state_type === 'awaiting_video_link') {
            const mId = text.match(/\/(\d+)\/?$/);
            if (!mId) {
              await tgApi('sendMessage', { chat_id: chatId, text: t.invalid_link_format });
              return new Response('OK', { status: 200 });
            }
            const msgId = parseInt(mId[1]);
            const songRow = await env.MY_DB.prepare('SELECT artist, title FROM songs WHERE channel_msg_id = ?').bind(msgId).first();
            if (!songRow) {
              await clearState(chatId, env);
              await tgApi('sendMessage', { chat_id: chatId, text: t.song_not_found_db });
              return new Response('OK', { status: 200 });
            }

            const pd = JSON.parse(s.payload);
            const songLink = buildChannelLink(msgId);
            const caption = `<blockquote>#edit</blockquote>\n\uD83C\uDFB5 <a href="${songLink}">Music</a> | <b><a href="${songLink}">${escapeHtml(songRow.artist)} - ${escapeHtml(songRow.title)}</a></b>\n\n\uD83D\uDDA4 @${CHANNEL_USERNAME}`;
            const kb = { inline_keyboard: [[{ text: 'Join', url: 'https://t.me/' + CHANNEL_USERNAME, style: 'primary' }]] };

            const method = pd.mediaType === 'video' ? 'sendVideo' : 'sendAnimation';
            const paramName = pd.mediaType === 'video' ? 'video' : 'animation';
            await tgApi(method, { chat_id: chatId, [paramName]: pd.fileId, caption: caption, parse_mode: 'HTML', reply_markup: kb });

            const uniqueId = Math.random().toString(36).substring(2, 8);
            await env.MY_DB.prepare('INSERT INTO pending_posts (post_id, data) VALUES (?, ?)').bind(uniqueId, JSON.stringify({
              mediaType: pd.mediaType,
              fileId: pd.fileId,
              caption: caption,
              inlineKeyboard: kb,
              targetMsgId: msgId
            })).run();

            await clearState(chatId, env);
            await tgApi('sendMessage', {
              chat_id: chatId, text: t.post_channel, parse_mode: 'HTML',
              reply_markup: { inline_keyboard: [
                [{ text: t.send_now, callback_data: 'pnow-' + uniqueId, style: 'success' }],
                [{ text: t.m15, callback_data: 's15-' + uniqueId }, { text: t.m30, callback_data: 's30-' + uniqueId }],
                [{ text: t.h1, callback_data: 's60-' + uniqueId }, { text: t.h2, callback_data: 's120-' + uniqueId }],
                [{ text: t.cancel, callback_data: 'scancel-' + uniqueId, style: 'danger' }]
              ] }
            });
            return new Response('OK', { status: 200 });
          }
        }

        if (text === '/language' || text === '/lang') { await sendLanguageMenu(chatId); return new Response('OK', { status: 200 }); }

        if (text === '/bulkfix' && isAdmin) { await setState(chatId, 'bulkfix', '', env); await tgApi('sendMessage', { chat_id: chatId, text: t.bulkfix, parse_mode: 'HTML' }); return new Response('OK', { status: 200 }); }

        if (text === '/failed' && isAdmin) {
          try {
            await env.MY_DB.prepare('CREATE TABLE IF NOT EXISTS failed_schedules (id INTEGER PRIMARY KEY AUTOINCREMENT, original_id INTEGER, post_id TEXT, target_time INTEGER, data TEXT, retry_count INTEGER, last_error TEXT, failed_at INTEGER, sent_message_id INTEGER, caption_message_id INTEGER)').run();
            const { results } = await env.MY_DB.prepare('SELECT id, post_id, retry_count, last_error, failed_at FROM failed_schedules ORDER BY failed_at DESC LIMIT 10').all();
            const lines = (results || []).map(r => '#' + r.id + ' | post ' + r.post_id + ' | tries: ' + r.retry_count + '\n' + String(r.last_error || '').slice(0, 180));
            await tgApi('sendMessage', { chat_id: chatId, text: lines.length ? '<b>Failed scheduled posts</b>\n\n' + escapeHtml(lines.join('\n\n')) + '\n\nUse /retryfailed ID to retry.' : 'No failed scheduled posts.', parse_mode: 'HTML' });
          } catch (e) { await tgApi('sendMessage', { chat_id: chatId, text: 'Could not load failed posts: ' + escapeHtml(e.message), parse_mode: 'HTML' }); }
          return new Response('OK', { status: 200 });
        }
        if (text.startsWith('/retryfailed') && isAdmin) {
          const failedId = Number(text.split(/\s+/)[1]);
          if (!Number.isSafeInteger(failedId) || failedId <= 0) { await tgApi('sendMessage', { chat_id: chatId, text: 'Usage: /retryfailed ID' }); return new Response('OK', { status: 200 }); }
          const failed = await env.MY_DB.prepare('SELECT * FROM failed_schedules WHERE id = ?').bind(failedId).first();
          if (!failed) { await tgApi('sendMessage', { chat_id: chatId, text: 'Failed post not found.' }); return new Response('OK', { status: 200 }); }
          await env.MY_DB.prepare('INSERT INTO schedules (post_id, target_time, data, retry_count, last_error, sent_message_id, caption_message_id) VALUES (?, ?, ?, 0, NULL, ?, ?)').bind(failed.post_id, Date.now(), failed.data, failed.sent_message_id || null, failed.caption_message_id || null).run();
          await env.MY_DB.prepare('DELETE FROM failed_schedules WHERE id = ?').bind(failedId).run();
          await tgApi('sendMessage', { chat_id: chatId, text: 'Queued failed post #' + failedId + ' for immediate retry.' });
          return new Response('OK', { status: 200 });
        }

        if (text === '/stats' && isAdmin) {
          const c = await env.MY_DB.prepare('SELECT COUNT(*) as c, SUM(CASE WHEN channel_msg_id > 0 THEN 1 ELSE 0 END) as wl FROM songs').first();
          const top = await env.MY_DB.prepare('SELECT artist, COUNT(*) as cnt FROM songs GROUP BY lower(artist) ORDER BY cnt DESC LIMIT 5').all();
          const total = (c && c.c) || 0;
          const linked = (c && c.wl) || 0;
          const topLines = (top.results || []).map((r, i) => (i + 1) + '. ' + escapeHtml(r.artist) + ' \u2014 <b>' + r.cnt + '</b>').join('\n');
          const statsText = t.stats_title + '\n\n' + t.stats_total + ' <b>' + total + '</b>\n' + t.stats_linked + ' <b>' + linked + '</b>\n' + t.stats_missing + ' <b>' + (total - linked) + '</b>\n\n' + t.stats_top + '\n' + (topLines || '\u2014');
          await tgApi('sendMessage', { chat_id: chatId, text: statsText, parse_mode: 'HTML' });
          return new Response('OK', { status: 200 });
        }

        if (text === '/random') {
          const { results } = await env.MY_DB.prepare('SELECT rowid, file_id, title, artist, channel_msg_id, album FROM songs WHERE channel_msg_id > 0 ORDER BY RANDOM() LIMIT 1').all();
          if (!results || results.length === 0) {
            await tgApi('sendMessage', { chat_id: chatId, text: t.random_empty });
          } else {
            const s = results[0];
            const caption = '\uD83C\uDFB5 <b>' + escapeHtml(s.artist) + '</b> - <b>' + escapeHtml(s.title) + '</b>' + (s.album ? '\n' + T.en.album_label + ' ' + escapeHtml(s.album) : '');
            try {
              await tgApi('sendAudio', { chat_id: chatId, audio: s.file_id, caption, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: t.link_btn, url: buildChannelLink(s.channel_msg_id), style: 'primary' }]] } });
            } catch (e) {
              await tgApi('sendMessage', { chat_id: chatId, text: '\u26A0\uFE0F ' + e.message });
            }
          }
          return new Response('OK', { status: 200 });
        }

        if (text === '/purge' && isAdmin) {
          await tgApi('sendMessage', { chat_id: chatId, text: t.purge_start });
          const cleanRes = await env.MY_DB.prepare(
            "UPDATE songs SET artist = TRIM(REPLACE(REPLACE(REPLACE(REPLACE(artist, ' - Topic', ''), ' - VEVO', ''), 'VEVO', ''), 'Topic', '')) WHERE artist LIKE '%Topic%' OR artist LIKE '%VEVO%'"
          ).run();
          const cleaned = (cleanRes.meta && cleanRes.meta.changes) || 0;
          const { results: dupes } = await env.MY_DB.prepare(
            'SELECT channel_msg_id, COUNT(*) as c FROM songs WHERE channel_msg_id > 0 GROUP BY channel_msg_id HAVING c > 1'
          ).all();
          let deleted = 0, groups = 0;
          if (dupes && dupes.length) {
            for (const d of dupes) {
              groups++;
              const delRes = await env.MY_DB.prepare(
                'DELETE FROM songs WHERE channel_msg_id = ? AND rowid > (SELECT MIN(rowid) FROM songs WHERE channel_msg_id = ?)'
              ).bind(d.channel_msg_id, d.channel_msg_id).run();
              deleted += (delRes.meta && delRes.meta.changes) || 0;
            }
          }
          await tgApi('sendMessage', {
            chat_id: chatId,
            text: t.purge_done + '\n\nArtists cleaned: <b>' + cleaned + '</b>\nDuplicate groups: <b>' + groups + '</b>\nRows deleted: <b>' + deleted + '</b>',
            parse_mode: 'HTML'
          });
          return new Response('OK', { status: 200 });
        }

        if (text.startsWith('/addlink') && isAdmin) {
          const parts = text.replace('/addlink', '').trim().split(' ');
          if (parts.length < 3) { await tgApi('sendMessage', { chat_id: chatId, text: t.usage_addlink, parse_mode: 'HTML' }); return new Response('OK', { status: 200 }); }
          const link = parts[0];
          const songName = parts.slice(1).join(' ');
          const mId = link.match(/\/(\d+)\/?$/);
          if (!mId) { await tgApi('sendMessage', { chat_id: chatId, text: t.invalid_link }); return new Response('OK', { status: 200 }); }
          const msgId = parseInt(mId[1]);
          const searchName = songName.toLowerCase();
          const { results } = await env.MY_DB.prepare('SELECT rowid, title, artist FROM songs WHERE instr(lower(title), ?) > 0 OR instr(lower(artist), ?) > 0 LIMIT 1').bind(searchName, searchName).all();
          if (results && results.length > 0) {
            const matched = results[0];
            await env.MY_DB.prepare('UPDATE songs SET channel_msg_id = ? WHERE rowid = ?').bind(msgId, matched.rowid).run();
            await tgApi('sendMessage', { chat_id: chatId, text: t.link_added + '\n\n<b>#' + matched.rowid + '</b>\n' + escapeHtml(matched.artist) + ' - ' + escapeHtml(matched.title) + '\n' + buildChannelLink(msgId), parse_mode: 'HTML' });
          } else { await tgApi('sendMessage', { chat_id: chatId, text: t.not_found_name + '"' + escapeHtml(songName) + '"' }); }
          return new Response('OK', { status: 200 });
        }

        // \x949\x8b5 \x811\x847\x811\x851\x811\x842\x811\x872\x811\x849 \x811\x844\x811\x847\x811\x944\x811\x847 \x811\x840\x811\x849\x811\x839\x811\x944 \x811\x842\x811\x870\x811\x856\x811\x944\x811\x869 \x811\x847\x811\x851\x811\x842\x811\x944 \x811\x8f2\x811\x839\x811\x870\x811\x849
        if ((text.startsWith('/setgener') || text.startsWith('/setgenre')) && isAdmin) {
          // /setgener <song name> | <genre>; exact selection: /setgener #<rowid> | <genre>
          const commandText = text.replace(/^\/(?:setgener|setgenre)(?:@\w+)?\s*/i, '').trim();
          const separatorIndex = commandText.lastIndexOf('|');
          let songName = '';
          let genre = '';

          if (separatorIndex >= 0) {
            songName = commandText.slice(0, separatorIndex).trim();
            genre = commandText.slice(separatorIndex + 1).trim();
          } else {
            const parts = commandText.split(/\s+/);
            if (parts.length >= 2) {
              genre = parts.pop();
              songName = parts.join(' ').trim();
            }
          }

          if (!songName || !genre) {
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: '\uD83D\uDCDD <b>\u0631\u0648\u0634 \u0627\u0633\u062a\u0641\u0627\u062f\u0647:</b>\n<code>/setgener \u0646\u0627\u0645 \u0622\u0647\u0646\u06AF | \u0698\u0627\u0646\u0631</code>\n\n\u0645\u062b\u0627\u0644: <code>/setgener Shape of You | Hip-Hop</code>\n\u0628\u0631\u0627\u06cc \u0627\u0646\u062a\u062e\u0627\u0628 \u062f\u0642\u06cc\u0642: <code>/setgener #12 | Phonk</code>',
              parse_mode: 'HTML'
            });
            return new Response('OK', { status: 200 });
          }

          let matches = [];
          const rowIdMatch = songName.match(/^#(\d+)$/);
          if (rowIdMatch) {
            const row = await env.MY_DB.prepare('SELECT rowid, title, artist, genre FROM songs WHERE rowid = ?').bind(Number(rowIdMatch[1])).first();
            if (row) matches = [row];
          } else {
            const searchTerm = songName.toLowerCase();
            const result = await env.MY_DB.prepare(
              'SELECT rowid, title, artist, genre FROM songs WHERE instr(lower(title), ?) > 0 OR instr(lower(artist), ?) > 0 ORDER BY rowid LIMIT 6'
            ).bind(searchTerm, searchTerm).all();
            matches = result.results || [];
          }

          if (matches.length === 0) {
            await tgApi('sendMessage', { chat_id: chatId, text: t.not_found_name + '"' + escapeHtml(songName) + '"' });
          } else if (matches.length > 1) {
            const lines = matches.map((song, index) =>
              `${index + 1}. <b>#${song.rowid}</b> ${escapeHtml(song.artist || 'Unknown')} - ${escapeHtml(song.title || 'Untitled')}\n   \u0698\u0627\u0646\u0631 \u0641\u0639\u0644\u06cc: <code>${escapeHtml(song.genre || '\u0628\u062f\u0648\u0646 \u0698\u0627\u0646\u0631')}</code>`
            );
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: '\uD83D\uDD0E \u0686\u0646\u062f \u0622\u0647\u0646\u06AF \u067e\u06cc\u062f\u0627 \u0634\u062f. \u0628\u0631\u0627\u06cc \u062a\u063a\u06cc\u06cc\u0631 \u0698\u0627\u0646\u0631\u060c \u0634\u0646\u0627\u0633\u0647 \u0622\u0647\u0646\u06af \u0645\u0648\u0631\u062f\u0646\u0638\u0631 \u0631\u0627 \u0648\u0627\u0631\u062f \u06a9\u0646:\n\n' + lines.join('\n\n') + '\n\n\u0645\u062b\u0627\u0644: <code>/setgener #' + matches[0].rowid + ' | ' + escapeHtml(genre) + '</code>',
              parse_mode: 'HTML'
            });
          } else {
            const matched = matches[0];
            await env.MY_DB.prepare('UPDATE songs SET genre = ? WHERE rowid = ?').bind(genre, matched.rowid).run();
            await tgApi('sendMessage', {
              chat_id: chatId,
              text: `\u2705 \u0698\u0627\u0646\u0631 \u0622\u0647\u0646\u06AF \u0628\u0627 \u0645\u0648\u0641\u0642\u06cc\u062a \u062a\u063a\u06cc\u06cc\u0631 \u06a9\u0631\u062f:\n\n<b>\u0622\u0647\u0646\u06af:</b> ${escapeHtml(matched.artist || 'Unknown')} - ${escapeHtml(matched.title || 'Untitled')}\n<b>\u0698\u0627\u0646\u0631 \u0642\u0628\u0644\u06cc:</b> <code>${escapeHtml(matched.genre || '\u0628\u062f\u0648\u0646 \u0698\u0627\u0646\u0631')}</code>\n<b>\u0698\u0627\u0646\u0631 \u062c\u062f\u06cc\u062f:</b> <code>${escapeHtml(genre)}</code>`,
              parse_mode: 'HTML'
            });
          }
          return new Response('OK', { status: 200 });
        }

        // \xf0\x9f\x86\x95 \xd8\xaf\xd8\xb3\xd8\xaa\xd9\x88\xd8\xb1 \xd8\xae\xd9\x88\xd8\xaf\xda\xa9\xd8\xa7\xd8\xb1 \xda\xa9\xd8\xb1\xd8\xaf\xd9\x86 \xda\x98\xd8\xa7\xd9\x86\xd8\xb1\xd9\x87\xd8\xa7 \xd8\xa8\xd8\xa7 \xd9\x87\xd9\x88\xd8\xb4 \xd9\x85\xd8\xb5\xd9\x86\xd9\x88\xd8\xb9\xdb\x8c \xda\xa9\xd9\x84\xd8\xa7\xd8\xaf\xd9\x81\xd9\x84\xd8\xb1
        if (text === '/autogenre' && isAdmin) {
          const today = new Date().toISOString().slice(0, 10);
          const settingKey = 'ai_calls_' + today;
          const dailyLimit = 400;
          const models = ['@cf/meta/llama-3.1-8b-instruct', '@cf/meta/llama-3.2-3b-instruct', '@cf/qwen/qwen3-30b-a3b-fp8'];
          try {
            await env.MY_DB.prepare(`CREATE TABLE IF NOT EXISTS autogenre_jobs (song_rowid INTEGER PRIMARY KEY, status TEXT NOT NULL DEFAULT 'done', attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, updated_at TEXT NOT NULL)`).run();
            await env.MY_DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, '0')").bind(settingKey).run();
            const usage = await env.MY_DB.prepare('SELECT value FROM settings WHERE key = ?').bind(settingKey).first();
            let currentCalls = usage ? (parseInt(usage.value, 10) || 0) : 0;
            if (currentCalls >= dailyLimit) {
              await tgApi('sendMessage', { chat_id: chatId, text: '\u26A0\uFE0F Daily AI limit (400 calls) reached. Try again tomorrow.' });
              return new Response('OK', { status: 200 });
            }
            await tgApi('sendMessage', { chat_id: chatId, text: '\u23F3 Checking songs that need a genre...' });
            const { results } = await env.MY_DB.prepare(`SELECT s.rowid, s.title, s.artist FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry') ORDER BY s.rowid ASC LIMIT 5`).all();
            if (!results || !results.length) {
              const pending = await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs WHERE genre IS NULL OR TRIM(genre)='' OR lower(TRIM(genre))='other'").first();
              await tgApi('sendMessage', { chat_id: chatId, text: `\u2705 No unprocessed songs remain. Songs still marked Other/empty: ${pending ? pending.c : 0}. Daily usage: ${currentCalls}/${dailyLimit}` });
              return new Response('OK', { status: 200 });
            }
            const allowed = ['Pop','Rock','Hip-Hop','Electronic','House','Techno','Trance','Phonk','Funk','R&B','Soul','Jazz','Blues','Country','Classical','Metal','Indie','Alternative','Reggae','Latin','K-Pop','Soundtrack','Folk','Disco','Afrobeat','Lo-fi','Ambient','Punk','Gospel','World','Acoustic','Dance','Drum and Bass','Dubstep'];
            const normalizeGenre = (raw) => {
              if (!raw) return null;
              const value = String(raw).split(/[\r\n]/)[0].replace(/^\s*genre\s*:\s*/i, '').replace(/["'`]/g, '').trim().replace(/[.!]+$/, '');
              if (!value || value.length > 45) return null;
              const aliases = { 'hip hop':'Hip-Hop', hiphop:'Hip-Hop', rap:'Hip-Hop', edm:'Electronic', electro:'Electronic', kpop:'K-Pop', lofi:'Lo-fi' };
              const parts = value.split(/\s*(?:,|\/|\+|&| and )\s*/i).map(x => x.trim()).filter(Boolean).slice(0,2);
              const out = [];
              for (const part of parts) { const key=part.toLowerCase(); const g=aliases[key] || allowed.find(x=>x.toLowerCase()===key); if(!g) return null; if(!out.includes(g)) out.push(g); }
              return out.length ? out.join(', ') : null;
            };
            const keywordGenre = (song) => {
              const v = `${song.artist || ''} ${song.title || ''}`.toLowerCase();
              if (/\b(phonk|drift|cowbell)\b/.test(v)) return 'Phonk';
              if (/\b(trap|rapper|rap|hip.?hop|drill)\b/.test(v)) return 'Hip-Hop';
              if (/\b(pop|k.?pop)\b/.test(v)) return 'Pop';
              if (/\bmetal\b/.test(v)) return 'Metal';
              if (/\b(rock|punk)\b/.test(v)) return 'Rock';
              const m=v.match(/\b(jazz|blues|funk|reggae|country|classical|techno|house|trance|edm|electronic)\b/);
              return m ? (m[1]==='edm'?'Electronic':m[1][0].toUpperCase()+m[1].slice(1)) : 'Other';
            };
            let categorized=0, aiSuccess=0, fallbackCount=0, failed=0, rateLimited=false;
            const manual=[];
            for (const song of results) {
              let genre=null, lastError='', attempts=0;
              for (const model of models) {
                const reservation=await env.MY_DB.prepare('UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key=? AND CAST(value AS INTEGER)<? RETURNING value').bind(settingKey,dailyLimit).first();
                if (!reservation) { currentCalls=dailyLimit; break; }
                currentCalls=parseInt(reservation.value,10)||currentCalls+1; attempts++;
                try {
                  const r=await env.AI.run(model,{messages:[
                    {role:'system',content:'Classify the music genre. Reply only with one or two labels from this list: '+allowed.join(', ')+'. No explanation.'},
                    {role:'user',content:`Artist: ${song.artist||'Unknown'}; Title: ${song.title||'Unknown'}`}
                  ],temperature:0.1,max_tokens:20});
                  genre=normalizeGenre(r&&r.response);
                  if(genre) break;
                  lastError='Invalid genre response';
                } catch(e) {
                  lastError=e&&e.message?e.message:String(e);
                  const low=lastError.toLowerCase();
                  if(low.includes('429')||low.includes('rate limit')||low.includes('capacity')||low.includes('quota')||low.includes('too many requests')){rateLimited=true;break;}
                }
              }
              if(genre) aiSuccess++;
              else { genre=keywordGenre(song); fallbackCount++; }
              try {
                await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre,song.rowid).run();
                await env.MY_DB.prepare(`INSERT INTO autogenre_jobs(song_rowid,status,attempts,last_error,updated_at) VALUES(?,'done',?,?,?) ON CONFLICT(song_rowid) DO UPDATE SET status='done',attempts=autogenre_jobs.attempts+excluded.attempts,last_error=excluded.last_error,updated_at=excluded.updated_at`).bind(song.rowid,attempts,lastError||null,new Date().toISOString()).run();
                categorized++;
                if(genre==='Other') manual.push(`#${song.rowid} ${song.title||'Untitled'}: needs manual genre review`);
              } catch(e) {
                failed++;
                const msg=e&&e.message?e.message:String(e);
                await env.MY_DB.prepare(`INSERT INTO autogenre_jobs(song_rowid,status,attempts,last_error,updated_at) VALUES(?,'retry',?,?,?) ON CONFLICT(song_rowid) DO UPDATE SET status='retry',attempts=autogenre_jobs.attempts+excluded.attempts,last_error=excluded.last_error,updated_at=excluded.updated_at`).bind(song.rowid,attempts,msg.slice(0,300),new Date().toISOString()).run();
              }
              if(rateLimited) break;
            }
            const remain=await env.MY_DB.prepare(`SELECT COUNT(*) AS c FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry')`).first();
            const remaining=remain?remain.c:0;
            let report=`\u2705 /autogenre report\n\nChecked: ${results.length}\nAI classifications: ${aiSuccess}\nKeyword fallback: ${fallbackCount}\nSaved: ${categorized}\nFailed: ${failed}\nRemaining: ${remaining}\n\nDaily AI usage: ${currentCalls}/${dailyLimit}`;
            if(currentCalls>=Math.ceil(dailyLimit*0.7)) report+='\n\u26A0\uFE0F More than 70% of the daily AI quota has been used.';
            if(rateLimited) report+='\n\u26A0\uFE0F AI service rate limit reached; remaining songs are saved for a later run.';
            if(manual.length) report+='\n\nManual review:\n'+manual.slice(0,5).join('\n');
            if(remaining>0&&currentCalls<dailyLimit&&!rateLimited) report+='\n\nRun /autogenre again to continue.';
            await tgApi('sendMessage',{chat_id:chatId,text:report});
          } catch(e) {
            await tgApi('sendMessage',{chat_id:chatId,text:'\u274C /autogenre error: '+escapeHtml(e&&e.message?e.message:String(e))});
          }
          return new Response('OK',{status:200});
        }

        if (text === '/dbcheck' && isAdmin) {
          try {
            const schema = await env.MY_DB.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='songs'").all();
            const count = await env.MY_DB.prepare('SELECT COUNT(*) as c, SUM(CASE WHEN channel_msg_id IS NOT NULL AND channel_msg_id > 0 THEN 1 ELSE 0 END) as with_link FROM songs').all();
            const c = (count.results && count.results[0]) || {};
            const schemaStr = schema.results && schema.results[0] ? schema.results[0].sql : 'no schema';
            await tgApi('sendMessage', { chat_id: chatId, text: t.db_status + '\n\nTotal songs: <b>' + (c.c || 0) + '</b>\nWith channel link: <b>' + (c.with_link || 0) + '</b>\nMissing link: <b>' + ((c.c || 0) - (c.with_link || 0)) + '</b>\n\n<b>Schema:</b>\n<pre>' + escapeHtml(schemaStr) + '</pre>', parse_mode: 'HTML' });
          } catch (e) { await tgApi('sendMessage', { chat_id: chatId, text: '\u274C ' + e.message }); }
          return new Response('OK', { status: 200 });
        }

        if (text.startsWith('/dbcheck ') && isAdmin) {
          const q = text.replace('/dbcheck', '').trim().toLowerCase();
          const { results } = await env.MY_DB.prepare('SELECT rowid, title, artist, channel_msg_id FROM songs WHERE instr(lower(title), ?) > 0 OR instr(lower(artist), ?) > 0 LIMIT 15').bind(q, q).all();
          if (!results || results.length === 0) { await tgApi('sendMessage', { chat_id: chatId, text: t.no_rows + '"' + escapeHtml(q) + '"' }); return new Response('OK', { status: 200 }); }
          const lines = results.map(r => '#' + r.rowid + ' | ' + r.artist + ' - ' + r.title + '\n   msg_id: ' + (r.channel_msg_id || '\u274C NULL'));
          await tgApi('sendMessage', { chat_id: chatId, text: '\uD83D\uDD0D <b>Rows for "' + escapeHtml(q) + '":</b>\n\n<pre>' + escapeHtml(lines.join('\n\n')) + '</pre>', parse_mode: 'HTML' });
          return new Response('OK', { status: 200 });
        }

        if (text.startsWith('/setmsg') && isAdmin) {
          const parts = text.replace('/setmsg', '').trim().split(/\s+/);
          if (parts.length !== 2) { await tgApi('sendMessage', { chat_id: chatId, text: t.usage_setmsg, parse_mode: 'HTML' }); return new Response('OK', { status: 200 }); }
          const rowid = parseInt(parts[0]);
          const msgId = parseInt(parts[1]);
          if (isNaN(rowid) || isNaN(msgId)) { await tgApi('sendMessage', { chat_id: chatId, text: t.must_be_numbers }); return new Response('OK', { status: 200 }); }
          const row = await env.MY_DB.prepare('SELECT rowid, title, artist FROM songs WHERE rowid = ?').bind(rowid).first();
          if (!row) { await tgApi('sendMessage', { chat_id: chatId, text: t.row_not_found + rowid }); return new Response('OK', { status: 200 }); }
          await env.MY_DB.prepare('UPDATE songs SET channel_msg_id = ? WHERE rowid = ?').bind(msgId, rowid).run();
          await tgApi('sendMessage', { chat_id: chatId, text: t.updated + '\n\n<b>#' + rowid + '</b>\n' + escapeHtml(row.artist) + ' - ' + escapeHtml(row.title) + '\nmsg_id = <code>' + msgId + '</code>\n\n' + buildChannelLink(msgId), parse_mode: 'HTML' });
          return new Response('OK', { status: 200 });
        }

        if (text === '/dedupe' && isAdmin) {
          await tgApi('sendMessage', { chat_id: chatId, text: t.dedupe_start });
          const { results } = await env.MY_DB.prepare(
            "SELECT lower(artist) as a, lower(title) as t, COUNT(*) as c, MAX(COALESCE(channel_msg_id,0)) as maxid, MIN(COALESCE(channel_msg_id,0)) as minid FROM songs GROUP BY lower(artist), lower(title) HAVING c > 1 AND maxid > 0 AND minid = 0"
          ).all();
          let fixed = 0;
          if (results && results.length) {
            for (const r of results) {
              const r2 = await env.MY_DB.prepare('UPDATE songs SET channel_msg_id = ? WHERE lower(artist) = ? AND lower(title) = ? AND (channel_msg_id IS NULL OR channel_msg_id = 0)').bind(r.maxid, r.a, r.t).run();
              fixed += (r2.meta && r2.meta.changes) || 0;
            }
          }
          await tgApi('sendMessage', { chat_id: chatId, text: t.dedupe_done + '\n\u2705 Fixed: <b>' + fixed + '</b> row(s)', parse_mode: 'HTML' });
          return new Response('OK', { status: 200 });
        }

        if (text.startsWith('/start')) {
          const payload = text.split(' ')[1];
          if (!isAdmin && !(await checkMembership(actorId))) {
            if (payload && payload.startsWith('ver_')) await setState(chatId, 'pending', payload, env);
            await sendForceJoin(chatId, env);
            return new Response('OK', { status: 200 });
          }
          if (payload && payload.startsWith('ver_')) ctx.waitUntil(sendVersionsToUser(chatId, payload.replace('ver_', ''), env, await getUserLang(chatId, env)));
          else {
            const hasRow = await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id = ?').bind(chatId).first();
            if (!hasRow) await sendLanguageMenu(chatId);
            else await tgApi('sendMessage', { chat_id: chatId, text: t.welcome + CHANNEL_ID, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: t.search_btn, callback_data: 'start_search', style: 'primary' }]] } });
          }
          return new Response('OK', { status: 200 });
        }
        if (text === '/import' && isAdmin) { await setState(chatId, 'import', '', env); await tgApi('sendMessage', { chat_id: chatId, text: t.import_prompt }); return new Response('OK', { status: 200 }); }
        if (text === '/done' && isAdmin) {
          const s = await getState(chatId, env);
          if (s && s.state_type === 'import') { await clearState(chatId, env); await tgApi('sendMessage', { chat_id: chatId, text: t.import_done }); }
          else if (s && s.state_type === 'version') { const sd = JSON.parse(s.payload); await clearState(chatId, env); await updateOriginalPost(chatId, sd, env); await tgApi('sendMessage', { chat_id: chatId, text: t.done }); }
          else if (s && s.state_type === 'bulkfix') { await clearState(chatId, env); await tgApi('sendMessage', { chat_id: chatId, text: t.bulkfix_done }); }
          return new Response('OK', { status: 200 });
        }
        if (!text.startsWith('/')) { await performSearch(chatId, text, env, t); return new Response('OK', { status: 200 }); }
      }

      if (m.audio) {
        if (!ADMIN_IDS.includes(m.chat.id)) return new Response('OK', { status: 200 });
        ctx.waitUntil(handleAudioMessage(m, url.origin, env));
      }

      if (m.video || m.animation) {
        if (!ADMIN_IDS.includes(m.chat.id)) return new Response('OK', { status: 200 });
        const s = await getState(m.chat.id, env);
        if (!s || s.state_type === 'version' || s.state_type === 'import' || s.state_type === 'bulkfix') return new Response('OK', { status: 200 });

        const mediaType = m.video ? 'video' : 'animation';
        const fileId = m.video ? m.video.file_id : m.animation.file_id;
        await setState(m.chat.id, 'awaiting_video_link', JSON.stringify({ fileId, mediaType }), env);
        const t2 = T[await getUserLang(m.chat.id, env)];
        await tgApi('sendMessage', { chat_id: m.chat.id, text: t2.video_received });
        return new Response('OK', { status: 200 });
      }

      return new Response('OK', { status: 200 });
    } catch (e) { return new Response('Error: ' + e.message, { status: 500 }); }
  },

  async scheduled(event, env, ctx) {
    loadRuntimeSecrets(env);
    if (!BOT_TOKEN) {
      console.error('Scheduled task skipped: BOT_TOKEN secret is missing.');
      return;
    }
    const now = Date.now();

    try {
      const lastBk = await env.MY_DB.prepare("SELECT value FROM settings WHERE key = 'last_backup'").first();
      const lastTime = lastBk ? (parseInt(lastBk.value) || 0) : 0;
      if (now - lastTime >= 24 * 60 * 60 * 1000) {
        const songsR = await env.MY_DB.prepare('SELECT rowid, file_id, title, artist, channel_msg_id, album FROM songs ORDER BY rowid').all();
        const versionsR = await env.MY_DB.prepare('SELECT * FROM versions ORDER BY rowid').all();
        const backup = { date: new Date().toISOString(), songs_count: (songsR.results || []).length, songs: songsR.results || [], versions: versionsR.results || [] };
        const json = JSON.stringify(backup, null, 2);
        const dateStr = new Date().toISOString().slice(0, 10);
        const form = new FormData();
        form.append('chat_id', String(ADMIN_IDS[0]));
        form.append('document', new Blob([json], { type: 'application/json' }), 'grove_backup_' + dateStr + '.json');
        form.append('caption', '\uD83D\uDCBE Backup ' + dateStr + ' | ' + (songsR.results || []).length + ' songs');
        const bkRes = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', { method: 'POST', body: form });
        if (bkRes.ok) {
          await env.MY_DB.prepare("INSERT INTO settings (key, value) VALUES ('last_backup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(now)).run();
        }
      }
    } catch (e) { console.error('backup error:', e.message); }

    try { await env.MY_DB.prepare('ALTER TABLE schedules ADD COLUMN retry_count INTEGER NOT NULL DEFAULT 0').run(); } catch (_) {}
    try { await env.MY_DB.prepare('ALTER TABLE schedules ADD COLUMN last_error TEXT').run(); } catch (_) {}
    try { await env.MY_DB.prepare('ALTER TABLE schedules ADD COLUMN sent_message_id INTEGER').run(); } catch (_) {}
    try { await env.MY_DB.prepare('ALTER TABLE schedules ADD COLUMN caption_message_id INTEGER').run(); } catch (_) {}
    try { await env.MY_DB.prepare('CREATE TABLE IF NOT EXISTS failed_schedules (id INTEGER PRIMARY KEY AUTOINCREMENT, original_id INTEGER, post_id TEXT, target_time INTEGER, data TEXT, retry_count INTEGER, last_error TEXT, failed_at INTEGER, sent_message_id INTEGER, caption_message_id INTEGER)').run(); } catch (e) { console.error('failed_schedules migration:', e.message); }
    try { await env.MY_DB.prepare('ALTER TABLE failed_schedules ADD COLUMN sent_message_id INTEGER').run(); } catch (_) {}
    try { await env.MY_DB.prepare('ALTER TABLE failed_schedules ADD COLUMN caption_message_id INTEGER').run(); } catch (_) {}
    const { results } = await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time <= ? ORDER BY target_time ASC').bind(now).all();
    if (!results) return;
    for (const row of results) {
      try {
        const d = JSON.parse(row.data);
        // If Telegram accepted the media on a previous attempt, finish indexing/cleanup without reposting it.
        if (row.sent_message_id) {
          if (d.mediaType !== 'video' && d.mediaType !== 'animation') {
            await saveSongToIndex(d.fileId, d.title, d.artist, row.sent_message_id, env, d.album, d.genre);
          }
          await env.MY_DB.prepare('DELETE FROM schedules WHERE id = ?').bind(row.id).run();
          continue;
        }

        if (d.mediaType === 'video' || d.mediaType === 'animation') {
          const method = d.mediaType === 'video' ? 'sendVideo' : 'sendAnimation';
          const paramName = d.mediaType === 'video' ? 'video' : 'animation';
          const ap = { chat_id: CHANNEL_ID, [paramName]: d.fileId, caption: d.caption, parse_mode: 'HTML', reply_markup: d.inlineKeyboard };
          if (d.targetMsgId) ap.reply_to_message_id = d.targetMsgId;
          const mediaResult = await tgApi(method, ap);
          await env.MY_DB.prepare('UPDATE schedules SET sent_message_id = ? WHERE id = ?').bind(mediaResult.result.message_id, row.id).run();
        } else {
          let channelKeyboard = JSON.parse(JSON.stringify(d.inlineKeyboard));
          const { results: vRes } = await env.MY_DB.prepare('SELECT COUNT(*) as count FROM versions WHERE song_key = ?').bind(d.songKey).all();
          const hasVersions = vRes && vRes.length > 0 && vRes[0].count > 0;
          if (hasVersions) channelKeyboard.inline_keyboard.push([{ text: T.en.other_versions, url: 'https://t.me/' + BOT_USERNAME + '?start=ver_' + d.songKey, style: 'success' }]);

          let pMsgId = row.caption_message_id || null;
          if (!pMsgId) {
            if (d.artworkUrl) { const p = await tgApi('sendPhoto', { chat_id: CHANNEL_ID, photo: d.artworkUrl, caption: d.caption1, parse_mode: 'HTML' }).catch(() => null); if (p) pMsgId = p.result.message_id; }
            else { const txt = await tgApi('sendMessage', { chat_id: CHANNEL_ID, text: d.caption1, parse_mode: 'HTML' }).catch(() => null); if (txt) pMsgId = txt.result.message_id; }
            if (pMsgId) await env.MY_DB.prepare('UPDATE schedules SET caption_message_id = ? WHERE id = ?').bind(pMsgId, row.id).run();
          }
          const ap = { chat_id: CHANNEL_ID, audio: d.fileId, caption: d.caption2, parse_mode: 'HTML', reply_markup: channelKeyboard };
          if (pMsgId) ap.reply_to_message_id = pMsgId;
          const ar = await tgApi('sendAudio', ap);
          await env.MY_DB.prepare('UPDATE schedules SET sent_message_id = ? WHERE id = ?').bind(ar.result.message_id, row.id).run();
          await saveSongToIndex(d.fileId, d.title, d.artist, ar.result.message_id, env, d.album, d.genre);
        }

        await env.MY_DB.prepare('DELETE FROM schedules WHERE id = ?').bind(row.id).run();
      } catch (e) {
        const retryCount = Number(row.retry_count || 0) + 1;
        const errorText = String(e?.message || e || 'Unknown publishing error').slice(0, 500);
        if (retryCount < 5) {
          const delays = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
          try {
            await env.MY_DB.prepare('UPDATE schedules SET retry_count = ?, last_error = ?, target_time = ? WHERE id = ?').bind(retryCount, errorText, now + delays[Math.min(retryCount - 1, delays.length - 1)], row.id).run();
          } catch (updateError) { console.error('schedule retry update failed:', updateError.message, 'original:', errorText); }
        } else {
          try {
            await env.MY_DB.prepare('INSERT INTO failed_schedules (original_id, post_id, target_time, data, retry_count, last_error, failed_at, sent_message_id, caption_message_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(row.id, row.post_id, row.target_time, row.data, retryCount, errorText, now, row.sent_message_id || null, row.caption_message_id || null).run();
            await env.MY_DB.prepare('DELETE FROM schedules WHERE id = ?').bind(row.id).run();
            try { await tgApi('sendMessage', { chat_id: ADMIN_IDS[0], text: '\u26A0\uFE0F A scheduled post failed after 5 attempts and was moved to failed_schedules. Use /failed to inspect and /retryfailed ID to retry.\nError: ' + errorText.slice(0, 300) }); } catch (_) {}
          } catch (archiveError) { console.error('Could not archive failed schedule; original row retained:', archiveError.message); }
        }
        console.error('Scheduled post failed; retry', retryCount, 'post', row.post_id, errorText);
      }
    }
  }
};
