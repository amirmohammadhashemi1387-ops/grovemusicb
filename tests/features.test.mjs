// Run with: node --experimental-sqlite --test tests/features.test.mjs
// (Node 22.12 ships node:sqlite behind --experimental-sqlite.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import * as W from '../worker.js';
import { mapGenresToMiniAppTabs } from '../miniapp.js';

class D1Adapter {
  constructor() {
    this.db = new DatabaseSync(':memory:');
  }
  prepare(sql) {
    const db = this.db;
    const bind = (binds) => ({
      async first() {
        const row = db.prepare(sql).get(...binds);
        return row ? { ...row } : null;
      },
      async all() {
        const rows = db.prepare(sql).all(...binds);
        return { results: rows.map((r) => ({ ...r })) };
      },
      async run() {
        const info = db.prepare(sql).run(...binds);
        return {
          success: true,
          meta: { last_row_id: Number(info.lastInsertRowid || 0), changes: Number(info.changes || 0) }
        };
      },
      bind(...args) {
        return bind(args.map((b) => (b === undefined ? null : b)));
      }
    });
    return bind([]);
  }
}

function jsonResponse(obj, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => obj,
    text: async () => JSON.stringify(obj)
  };
}

function installFetch(handler) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    let body = init && init.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (e) {}
    }
    const call = { url: u, init, body };
    calls.push(call);
    if (handler) {
      const custom = await handler(u, body, init, call);
      if (custom !== undefined) return custom;
    }
    if (u.includes('api.telegram.org')) {
      const method = u.split('/').pop().split('?')[0];
      if (['sendMessage', 'sendAudio', 'sendPhoto', 'sendVideo'].includes(method)) {
        return jsonResponse({ ok: true, result: { message_id: 700 + calls.length, chat: { id: (body && body.chat_id) || 1 } } });
      }
      return jsonResponse({ ok: true, result: true });
    }
    return jsonResponse({ ok: false, description: 'not mocked' }, 404);
  };
  return {
    calls,
    restore() { globalThis.fetch = original; }
  };
}

function createSongsTables(env) {
  env.MY_DB.db.exec(`
    CREATE TABLE IF NOT EXISTS songs(
      file_id TEXT PRIMARY KEY, title TEXT, artist TEXT, channel_msg_id INTEGER,
      album TEXT, genre TEXT, artwork_url TEXT, source TEXT DEFAULT 'channel',
      owner_id INTEGER, created_at INTEGER, file_unique_id TEXT
    );
    CREATE TABLE IF NOT EXISTS versions(version_id TEXT PRIMARY KEY, song_key TEXT, label TEXT, file_id TEXT);
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
  `);
}

function insertSong(env, data) {
  env.MY_DB.db.prepare(
    'INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url,source,owner_id,created_at,file_unique_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)'
  ).run(
    data.file_id,
    data.title || 'Unknown Title',
    data.artist || 'Unknown Artist',
    data.channel_msg_id ?? null,
    data.album || '',
    data.genre || '',
    data.artwork_url || '',
    data.source || 'channel',
    data.owner_id ?? null,
    data.created_at || Math.floor(Date.now() / 1000),
    data.file_unique_id || null
  );
}

// ---------------------------------------------------------------------------
// 1. syncChannelVersionButton
// ---------------------------------------------------------------------------

test('syncChannelVersionButton adds and removes the channel Other Versions button while keeping base buttons', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  createSongsTables(env);
  insertSong(env, {
    file_id: 'parent-file',
    title: 'Murder In My Mind',
    artist: 'Kordhell',
    channel_msg_id: 4242,
    genre: 'Phonk'
  });
  const key = W.getSongKey('Kordhell', 'Murder In My Mind');
  const mock = installFetch();
  try {
    // 0 versions: button must be absent
    const updated0 = await W.syncChannelVersionButton(key, env);
    assert.equal(updated0, 1);
    const c0 = mock.calls.filter((c) => c.url.endsWith('/editMessageReplyMarkup'));
    assert.equal(c0.length, 1);
    assert.equal(c0[0].body.chat_id, '@Grove_street_music');
    assert.equal(c0[0].body.message_id, 4242);
    const flat0 = c0[0].body.reply_markup.inline_keyboard.flat();
    assert.ok(flat0.some((b) => b.url === 'https://t.me/Grove_street_music'), 'Join button kept');
    assert.ok(flat0.some((b) => b.url === 'https://t.me/grovemusicbot?startapp=song_1'), 'Mini Player button kept');
    assert.ok(!flat0.some((b) => b.url && b.url.includes('start=ver_')), 'no Other Versions button when 0 versions');
    // editMessageReplyMarkup payload must carry the same styled buttons as channelKeyboard()
    assert.deepEqual(c0[0].body.reply_markup, {
      inline_keyboard: [[
        { text: '📢 Join', url: 'https://t.me/Grove_street_music', style: 'success' },
        { text: '🟣 Mini Player', url: 'https://t.me/grovemusicbot?startapp=song_1', style: 'primary' }
      ]]
    }, 'sync base buttons keep success/primary styles');

    // Add a version: button must appear
    db.db.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)')
      .run('v1', key, 'Kordhell - Murder In My Mind (Slowed)', 'ver-file-1');
    mock.calls.length = 0;
    const updated1 = await W.syncChannelVersionButton(key, env);
    assert.equal(updated1, 1);
    const c1 = mock.calls.filter((c) => c.url.endsWith('/editMessageReplyMarkup'));
    assert.equal(c1.length, 1);
    const flat1 = c1[0].body.reply_markup.inline_keyboard.flat();
    const other = flat1.find((b) => b.url && b.url.includes('start=ver_'));
    assert.ok(other, 'Other Versions button exists');
    assert.equal(other.url, 'https://t.me/grovemusicbot?start=ver_' + key);
    assert.equal(other.text, '🎵 Other Versions');
    assert.ok(flat1.some((b) => b.url === 'https://t.me/Grove_street_music'));
    assert.ok(flat1.some((b) => b.url === 'https://t.me/grovemusicbot?startapp=song_1'));
    assert.equal(other.style, 'success', 'Other Versions button keeps success style');
    assert.deepEqual(c1[0].body.reply_markup, {
      inline_keyboard: [
        [
          { text: '📢 Join', url: 'https://t.me/Grove_street_music', style: 'success' },
          { text: '🟣 Mini Player', url: 'https://t.me/grovemusicbot?startapp=song_1', style: 'primary' }
        ],
        [{ text: '🎵 Other Versions', url: 'https://t.me/grovemusicbot?start=ver_' + key, style: 'success' }]
      ]
    }, 'sync payload matches channelKeyboard() with success/primary/success styles');

    // Remove the last version: button must be removed
    db.db.prepare('DELETE FROM versions WHERE song_key=?').run(key);
    mock.calls.length = 0;
    const updated2 = await W.syncChannelVersionButton(key, env);
    assert.equal(updated2, 1);
    const c2 = mock.calls.filter((c) => c.url.endsWith('/editMessageReplyMarkup'));
    const flat2 = c2[0].body.reply_markup.inline_keyboard.flat();
    assert.ok(!flat2.some((b) => b.url && b.url.includes('start=ver_')));
  } finally {
    mock.restore();
  }
});

test('syncChannelVersionButton ignores "message is not modified" and warns on other Telegram errors', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  createSongsTables(env);
  insertSong(env, { file_id: 'f1', title: 'Track', artist: 'Artist', channel_msg_id: 77 });
  const key = W.getSongKey('Artist', 'Track');

  let mode = 'not-modified';
  const mock = installFetch((u) => {
    if (u.endsWith('/editMessageReplyMarkup')) {
      if (mode === 'not-modified') {
        return jsonResponse({
          ok: false, error_code: 400,
          description: 'Bad Request: message is not modified: specified new message content and reply markup are exactly the same'
        }, 400);
      }
      return jsonResponse({ ok: false, error_code: 400, description: 'Bad Request: chat not found' }, 400);
    }
  });
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.join(' '));
  try {
    const res1 = await W.syncChannelVersionButton(key, env);
    assert.equal(res1, 0);
    assert.equal(warns.length, 0, 'message is not modified should not warn');

    mode = 'other-error';
    const res2 = await W.syncChannelVersionButton(key, env);
    assert.equal(res2, 0);
    assert.ok(warns.some((w) => w.includes('syncChannelVersionButton warn')), 'other errors are warned, not thrown');
  } finally {
    console.warn = origWarn;
    mock.restore();
  }
});

test('syncChannelVersionButton does not retry stripped styles when Telegram says message is not modified', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  createSongsTables(env);
  insertSong(env, { file_id: 'f-style', title: 'Styled Song', artist: 'Styled Artist', channel_msg_id: 88 });
  const key = W.getSongKey('Styled Artist', 'Styled Song');
  const mock = installFetch((u) => {
    if (u.endsWith('/editMessageReplyMarkup')) {
      return jsonResponse({
        ok: false, error_code: 400,
        description: 'Bad Request: message is not modified: specified new message content and reply markup are exactly the same'
      }, 400);
    }
  });
  try {
    const updated = await W.syncChannelVersionButton(key, env);
    assert.equal(updated, 0);
    const calls = mock.calls.filter((c) => c.url.endsWith('/editMessageReplyMarkup'));
    assert.equal(calls.length, 1, 'must not retry editMessageReplyMarkup with stripped styles');
    const flat = calls[0].body.reply_markup.inline_keyboard.flat();
    assert.deepEqual(flat.map((b) => b.style), ['success', 'primary'], 'button styles remain untouched');
  } finally {
    mock.restore();
  }
});

// ---------------------------------------------------------------------------
// 2. Genre detection upgrades
// ---------------------------------------------------------------------------

test('stripVersionMarkers and buildGenreSearchQuery clean markers for external queries', () => {
  assert.equal(W.stripVersionMarkers('Song Name (Slowed + Reverb)'), 'Song Name');
  assert.equal(W.stripVersionMarkers('Song Name (Remix)'), 'Song Name');
  assert.equal(W.stripVersionMarkers('Song Name [Official Audio]'), 'Song Name');
  assert.equal(W.stripVersionMarkers('Song Name - Nightcore'), 'Song Name');
  assert.equal(W.stripVersionMarkers('Song Name (Bass Boosted)'), 'Song Name');
  assert.equal(W.buildGenreSearchQuery('Kordhell', 'Murder In My Mind (Slowed + Reverb)'), 'Kordhell Murder In My Mind');
  assert.equal(W.buildGenreSearchQuery('Unknown Artist', 'Artist - Track (Remix).mp3'), 'Artist Track');
});

test('match verification rejects wrong iTunes/Deezer/Spotify tracks and picks the verified candidate', () => {
  assert.equal(W.verifyArtistTitleMatch('Kordhell', 'Murder In My Mind', 'Darude', 'Sandstorm').accepted, false);
  assert.equal(W.verifyArtistTitleMatch('Kordhell', 'Murder In My Mind', 'Kordhell', 'Murder In My Mind').accepted, true);
  assert.equal(W.verifyArtistTitleMatch('Kordhell', 'Murder In My Mind', 'Some Cover Band', 'Murder In My Mind').accepted, false, 'covers by wrong artists rejected');
  assert.equal(W.verifyArtistTitleMatch('', 'Murder In My Mind', 'Kordhell', 'Murder In My Mind').accepted, true);

  const itunes = [
    { artistName: 'Darude', trackName: 'Sandstorm', primaryGenreName: 'Electronic' },
    { artistName: 'Kordhell', trackName: 'Murder In My Mind', primaryGenreName: 'Electronic' }
  ];
  assert.equal(W.pickBestItunesResult(itunes, 'Kordhell', 'Murder In My Mind').primaryGenreName, 'Electronic');
  assert.equal(W.pickBestItunesResult(itunes, 'Kordhell', 'Murder In My Mind').artistName, 'Kordhell');
  assert.equal(W.pickBestItunesResult(itunes, 'Nobody', 'Nothing'), null);

  const deezer = [
    { id: 1, title: 'Sandstorm', artist: { name: 'Darude' } },
    { id: 2, title: 'Murder In My Mind', artist: { name: 'Kordhell' } }
  ];
  assert.equal(W.pickBestDeezerResult(deezer, 'Kordhell', 'Murder In My Mind').id, 2);
  assert.equal(W.pickBestDeezerResult(deezer, 'Nobody', 'Nothing'), null);

  const spotifyTracks = [
    { name: 'Sandstorm', artists: [{ id: 'x', name: 'Darude' }] },
    { name: 'Murder In My Mind', artists: [{ id: 'y', name: 'Kordhell' }] }
  ];
  assert.equal(W.pickBestSpotifyTrackItem(spotifyTracks, 'Kordhell', 'Murder In My Mind').artists[0].id, 'y');
  const spotifyArtists = [
    { id: 'bad', name: 'Completely Different' },
    { id: 'good', name: 'Kordhell' }
  ];
  assert.equal(W.pickBestSpotifyArtistItem(spotifyArtists, 'Kordhell').id, 'good');
});

test('Spotify OAuth token is cached and track search uses verified match -> artist genres', async () => {
  W.resetSpotifyTokenCache();
  let tokenCalls = 0;
  let searchCalls = 0;
  const mock = installFetch((u) => {
    if (u.startsWith('https://accounts.spotify.com/api/token')) {
      tokenCalls++;
      return jsonResponse({ access_token: 'cached-token', expires_in: 3600 });
    }
    if (u.startsWith('https://api.spotify.com/v1/search') && u.includes('type=track')) {
      searchCalls++;
      assert.ok(u.includes('limit=5'));
      assert.ok(!u.includes('Slowed'), 'version markers stripped from Spotify query');
      return jsonResponse({
        tracks: {
          items: [
            { name: 'Sandstorm', artists: [{ id: 'wrong', name: 'Darude' }] },
            { name: 'Murder In My Mind', artists: [{ id: 'artist-1', name: 'Kordhell' }] }
          ]
        }
      });
    }
    if (u.startsWith('https://api.spotify.com/v1/artists/artist-1')) {
      return jsonResponse({ id: 'artist-1', name: 'Kordhell', genres: ['phonk', 'drift phonk', 'electronic'] });
    }
    if (u.startsWith('https://api.spotify.com/v1/artists/wrong')) {
      return jsonResponse({ id: 'wrong', name: 'Darude', genres: ['trance'] });
    }
  });
  try {
    const C = { SP_ID: 'id', SP_SEC: 'sec' };
    const first = await W.fetchSpotifyGenreSignals('Kordhell', 'Murder In My Mind', C);
    assert.ok(first.tags.some((t) => t.tag === 'phonk'));
    assert.ok(!first.tags.some((t) => t.tag === 'trance'), 'wrong first result never fetched');
    assert.equal(tokenCalls, 1);
    const second = await W.fetchSpotifyGenreSignals('Kordhell', 'Murder In My Mind', C);
    assert.ok(second.tags.some((t) => t.tag === 'electronic'));
    assert.equal(tokenCalls, 1, 'token endpoint called once across two songs');
    assert.equal(searchCalls, 2);
    assert.equal(W.hasCachedSpotifyToken(C), true);
  } finally {
    mock.restore();
    W.resetSpotifyTokenCache();
  }
});

test('Last.fm uses track.getTopTags first, filters noise, then falls back to artist tags', async () => {
  const fetched = [];
  const mock = installFetch((u) => {
    fetched.push(u);
    if (u.includes('method=track.getTopTags')) {
      return jsonResponse({
        toptags: {
          tag: [
            { name: 'seen live', count: 100 },
            { name: 'favorites', count: 100 },
            { name: 'favorite', count: 100 },
            { name: 'under 2000 listeners', count: 50 },
            { name: 'awesome', count: 100 },
            { name: 'love', count: 90 },
            { name: 'Phonk', count: 85 },
            { name: 'electronic', count: 70 }
          ]
        }
      });
    }
    if (u.includes('method=artist.getTopTags')) {
      return jsonResponse({
        toptags: { tag: [{ name: 'persian pop', count: 95 }, { name: 'seen live', count: 100 }] }
      });
    }
  });
  try {
    const res = await W.fetchLastfmGenreSignals('Kordhell', 'Murder In My Mind', { LASTFM: 'key' });
    assert.ok(fetched[0].includes('method=track.getTopTags'));
    assert.ok(fetched[0].includes('artist=Kordhell'));
    assert.ok(decodeURIComponent(fetched[0]).includes('track=Murder In My Mind'));
    assert.ok(!fetched.some((u) => u.includes('method=artist.getTopTags')), 'artist tags not called when track tags exist');
    const names = res.tags.map((t) => t.tag);
    assert.ok(names.includes('Phonk'));
    assert.ok(names.some((n) => /electronic/i.test(n)));
    for (const noise of ['seen live', 'favorites', 'favorite', 'under 2000 listeners', 'awesome', 'love']) {
      assert.ok(!names.includes(noise), 'noise tag removed: ' + noise);
    }
    assert.equal(res.source, 'lastfm-track');

    // Filtered tags directly
    const filtered = W.filterLastfmTags([
      { name: 'seen live' }, { name: 'under 1000 listeners' }, { name: 'favorite' },
      { name: 'Phonk', count: 10 }
    ]);
    assert.deepEqual(filtered.map((x) => x.name), ['Phonk']);

    // Track tags only noise -> fall back to artist.getTopTags
    fetched.length = 0;
    mock.restore();
    const mock2 = installFetch((u) => {
      fetched.push(u);
      if (u.includes('method=track.getTopTags')) {
        return jsonResponse({ toptags: { tag: [{ name: 'seen live' }, { name: 'awesome' }] } });
      }
      if (u.includes('method=artist.getTopTags')) {
        return jsonResponse({ toptags: { tag: [{ name: 'persian pop', count: 95 }, { name: 'seen live' }] } });
      }
    });
    try {
      const artistFallback = await W.fetchLastfmGenreSignals('Some Artist', 'Some Track', { LASTFM: 'key' });
      assert.equal(fetched[0].includes('method=track.getTopTags'), true);
      assert.equal(fetched[1].includes('method=artist.getTopTags'), true);
      assert.equal(artistFallback.source, 'lastfm-artist');
      assert.equal(artistFallback.tags[0].tag, 'persian pop');
      assert.ok(W.inferMultiGenres('Some Artist', 'Some Track', artistFallback.tags).includes('Persian Pop'));
    } finally {
      mock2.restore();
    }
  } finally {
    mock.restore();
  }
});

test('inferMultiGenres scores sources by weight and handles Persian, Phonk, Remix/Electronic cases', () => {
  // Weighted scoring: repeated/weighted Pop beats single Rock even if Rock appeared first
  const weighted = W.inferMultiGenres('Artist', 'Song', [
    { tag: 'Rock', weight: 1 },
    { tag: 'Pop', weight: 2 }
  ]);
  assert.equal(weighted[0], 'Pop');

  // Generic/unclassified source tags do not win
  assert.deepEqual(W.inferMultiGenres('Artist', 'Song', ['Music', 'Other', 'Trend', 'Remix', 'Bass', 'All', 'Unknown']), ['Other']);

  // Phonk + Remix/Slowed/Electronic keywords
  const phonk = W.inferMultiGenres('Kordhell', 'Murder In My Mind (Slowed + Reverb)', ['Music', 'Other']);
  assert.ok(phonk.includes('Phonk'));
  assert.ok(phonk.includes('Electronic'));
  const remix = W.inferMultiGenres('Some Artist', 'Some Song (Remix)', []);
  assert.ok(remix.includes('Electronic'));
  const funk = W.inferMultiGenres('MC GW', 'Montagem Coral (Baile Funk)', []);
  assert.ok(funk.includes('Funk'));

  // Persian terms/tags map to mini-app compatible labels
  assert.deepEqual(W.inferMultiGenres('Hichkas', 'Ye Mosht Sarbaz', ['persian', 'rap farsi']), ['Persian Rap']);
  assert.ok(W.inferMultiGenres('Artist', 'Track', ['persian pop', 'pop farsi']).includes('Persian Pop'));
  assert.ok(W.inferMultiGenres('Artist', 'Track', ['sonati']).includes('Persian Traditional'));
  assert.ok(W.inferMultiGenres('Artist', 'آهنگ فارسی', []).includes('Persian Pop'));
  assert.ok(W.inferLocalStrongGenres('Kordhell', 'Murder In My Mind').includes('Phonk'));
  assert.ok(!W.inferLocalStrongGenres('Artist', 'Song (Remix)').length, 'remix is weak cue so external APIs still run');
});

test('collectGenreSignals does not stop at a generic iTunes tag, verifies results, strips markers, and respects budget', async () => {
  W.resetSpotifyTokenCache();
  const fetched = [];
  const mock = installFetch((u) => {
    fetched.push(u);
    if (u.startsWith('https://itunes.apple.com/search')) {
      assert.ok(u.includes('limit=5'));
      assert.ok(!/Slowed|Reverb/i.test(decodeURIComponent(u)), 'version markers stripped from iTunes query');
      return jsonResponse({
        results: [
          { artistName: 'Wrong Person', trackName: 'Sandstorm', primaryGenreName: 'Rock' },
          { artistName: 'Kordhell', trackName: 'Murder In My Mind', primaryGenreName: 'Music' }
        ]
      });
    }
    if (u.startsWith('https://api.deezer.com/search')) {
      return jsonResponse({ data: [{ id: 999, title: 'Wrong Song', artist: { name: 'Nope' } }] });
    }
    if (u.startsWith('https://api.deezer.com/track/999')) {
      throw new Error('wrong deezer result must not be fetched');
    }
    if (u.includes('method=track.getTopTags')) {
      return jsonResponse({ toptags: { tag: [{ name: 'seen live', count: 100 }, { name: 'phonk', count: 90 }] } });
    }
    if (u.startsWith('https://accounts.spotify.com/api/token')) {
      return jsonResponse({ access_token: 'tok', expires_in: 3600 });
    }
    if (u.startsWith('https://api.spotify.com/v1/search')) {
      return jsonResponse({ tracks: { items: [] }, artists: { items: [] } });
    }
  });
  try {
    let spent = 0;
    const result = await W.collectGenreSignals('Kordhell', 'Murder In My Mind (Slowed + Reverb)', {
      env: {},
      C: { LASTFM: 'lf', SP_ID: 'id', SP_SEC: 'sec' },
      canFetch: (cost) => spent + cost <= 10,
      onFetch: (cost) => { spent += cost; }
    });
    assert.ok(result.genres.includes('Phonk'), 'Found Phonk from later source after generic Music tag');
    assert.ok(!result.genres.includes('Rock'), 'wrong first iTunes result rejected');
    assert.ok(!result.genres.includes('Music'));
    assert.ok(fetched.some((u) => u.includes('method=track.getTopTags')), 'continued to Last.fm after generic iTunes tag');
    assert.ok(spent <= 10);
    assert.equal(result.requests, spent);
  } finally {
    mock.restore();
    W.resetSpotifyTokenCache();
  }
});

test('AI fallback receives partial context and output is strictly validated against allowed genres', async () => {
  assert.deepEqual(W.parseAiGenreResponse('Phonk, NotAGenre, hip hop, lo-fi'), ['Phonk', 'Hip-Hop', 'Lofi']);
  assert.deepEqual(W.parseAiGenreResponse('<script>alert(1)</script>'), []);
  let capturedMessages = null;
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const env = {
      AI: {
        async run(model, input) {
          capturedMessages = input.messages;
          return { response: 'Persian Rap, not-a-genre, <script>' };
        }
      }
    };
    const result = await W.collectGenreSignals('Hichkas', 'Ye Mosht Sarbaz', {
      env,
      C: {},
      album: 'Test Album',
      extraTags: ['Music', 'seen live']
    });
    assert.ok(result.usedAI);
    assert.deepEqual(result.genres, ['Persian Rap']);
    assert.ok(capturedMessages);
    assert.ok(capturedMessages[0].content.includes('Phonk'));
    assert.ok(capturedMessages[0].content.includes('Persian Rap'));
    const userMsg = capturedMessages[1].content;
    assert.ok(userMsg.includes('Artist: Hichkas'));
    assert.ok(userMsg.includes('Title: Ye Mosht Sarbaz'));
    assert.ok(userMsg.includes('Album: Test Album'));
    assert.ok(userMsg.includes('seen live'));
  } finally {
    mock.restore();
  }
});

test('collectGenreSignals adds 2-3 AI genres on top of verified genres without capping total at 3', async () => {
  let aiReply = 'Electronic, Hip-Hop, R&B, NotAGenre';
  let capturedMessages = null;
  const mock = installFetch((u) => {
    const decoded = decodeURIComponent(u);
    if (u.startsWith('https://itunes.apple.com/search')) {
      if (decoded.includes('Solo Artist')) {
        return jsonResponse({
          results: [{ artistName: 'Solo Artist', trackName: 'Solo Song', primaryGenreName: 'Pop' }]
        });
      }
      return jsonResponse({
        results: [{ artistName: 'Dual Artist', trackName: 'Dual Song', primaryGenreName: 'Pop' }]
      });
    }
    if (u.startsWith('https://api.deezer.com/search')) {
      if (decoded.includes('Solo Artist')) return jsonResponse({ data: [] });
      return jsonResponse({ data: [{ id: 1, title: 'Dual Song', artist: { name: 'Dual Artist' } }] });
    }
    if (u.startsWith('https://api.deezer.com/track/1')) {
      return jsonResponse({ genres: { data: [{ name: 'Rock' }] } });
    }
    if (u.startsWith('https://api.deezer.com')) return jsonResponse({ data: [] });
  });
  try {
    const env = {
      AI: {
        async run(model, input) {
          capturedMessages = input.messages;
          return { response: aiReply };
        }
      }
    };

    // 2 verified genres + 3 AI genres = 5 total (NOT truncated to 3), verified first.
    const dual = await W.collectGenreSignals('Dual Artist', 'Dual Song', { env, C: {} });
    assert.equal(dual.usedAI, true);
    assert.deepEqual(dual.genres, ['Pop', 'Rock', 'Electronic', 'Hip-Hop', 'R&B']);
    assert.equal(new Set(dual.genres).size, dual.genres.length, 'no duplicate genres');
    assert.ok(dual.genres.every((g) => W.ALLOWED_GENRES.includes(g)), 'only ALLOWED_GENRES returned');
    assert.ok(dual.genres.length > 3, 'verified + AI genres are not truncated to 3');
    assert.equal(dual.genres[0], 'Pop', 'first verified genre stays first');
    assert.equal(dual.genres[1], 'Rock', 'second verified genre stays second');
    assert.ok(capturedMessages[0].content.includes('2-3'), 'prompt requests 2-3 genres');
    assert.ok(capturedMessages[0].content.includes('additional'), 'prompt asks for additional genres');
    assert.ok(capturedMessages[1].content.includes('Pop') && capturedMessages[1].content.includes('Rock'), 'verified genres sent as AI context');

    // 1 verified genre + 3 AI genres = 4 total, verified stays first.
    aiReply = 'Electronic, Rock, Lofi';
    const solo = await W.collectGenreSignals('Solo Artist', 'Solo Song', { env, C: {} });
    assert.equal(solo.usedAI, true);
    assert.deepEqual(solo.genres, ['Pop', 'Electronic', 'Rock', 'Lofi']);
  } finally {
    mock.restore();
  }
});

test('genre detection is cleanly capped at 7 when sources yield more genres', async () => {
  const many = W.inferMultiGenres('Artist', 'Song', ['Rock', 'Pop', 'Hip-Hop', 'Electronic', 'R&B', 'Lofi', 'Phonk', 'Funk']);
  assert.equal(many.length, 7);
  assert.equal(new Set(many).size, 7);

  const mock = installFetch((u) => {
    if (u.startsWith('https://itunes.apple.com/search')) {
      return jsonResponse({
        results: [{ artistName: 'Cap Artist', trackName: 'Cap Song', primaryGenreName: 'Rock' }]
      });
    }
    if (u.startsWith('https://api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('method=track.getTopTags')) {
      return jsonResponse({
        toptags: {
          tag: [
            { name: 'rock', count: 95 },
            { name: 'pop', count: 90 },
            { name: 'hip hop', count: 85 },
            { name: 'electronic', count: 80 },
            { name: 'r&b', count: 75 },
            { name: 'lofi', count: 70 },
            { name: 'phonk', count: 65 },
            { name: 'funk', count: 60 }
          ]
        }
      });
    }
  });
  try {
    const result = await W.collectGenreSignals('Cap Artist', 'Cap Song', { env: {}, C: { LASTFM: 'lf' } });
    assert.equal(result.genres.length, 7, 'saved/displayed genres capped at 7: ' + result.genres.join(', '));
    assert.equal(new Set(result.genres).size, 7);
    assert.ok(result.genres.includes('Rock'));
    const cappedExtra = W.inferMultiGenres('A', 'B', ['Rock', 'Pop', 'Hip-Hop', 'Electronic', 'R&B', 'Lofi', 'Phonk', 'Funk', 'Persian Pop']);
    assert.equal(cappedExtra.length, 7);
  } finally {
    mock.restore();
  }
});

test('processAutoGenreWave uses the verified multi-source pipeline end-to-end', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token', LASTFM_API_KEY: 'lf', SPOTIFY_CLIENT_ID: 'id', SPOTIFY_CLIENT_SECRET: 'sec' };
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) {
      return jsonResponse({ results: [{ artistName: 'Kordhell', trackName: 'Murder In My Mind', primaryGenreName: 'Music' }] });
    }
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('method=track.getTopTags')) {
      return jsonResponse({ toptags: { tag: [{ name: 'seen live', count: 100 }, { name: 'phonk', count: 90 }] } });
    }
    if (u.includes('accounts.spotify.com')) return jsonResponse({ access_token: 't', expires_in: 3600 });
    if (u.includes('api.spotify.com')) return jsonResponse({ tracks: { items: [] }, artists: { items: [] } });
  });
  try {
    await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }), env);
    insertSong(env, { file_id: 'wave-1', title: 'Murder In My Mind', artist: 'Kordhell', genre: 'Other' });
    W.resetSpotifyTokenCache();
    const job = {
      chatId: 1113439693, messageId: 888, lang: 'fa', status: 'running',
      processedTotal: 0, categorizedTotal: 0, localMatchedTotal: 0, otherTotal: 0,
      remainingAfter: 1, startedAt: Date.now() - 1000, updatedAt: Date.now(), initialQueued: 1
    };
    await W.processAutoGenreWave(env, { job, lang: 'fa', maxWaveTracks: 10 });
    const row = db.db.prepare('SELECT genre FROM songs WHERE file_id=?').get('wave-1');
    assert.ok(String(row.genre).includes('Phonk'), 'wave should save Phonk from later source, got: ' + row.genre);
    assert.notEqual(row.genre, 'Other');
  } finally {
    mock.restore();
    W.resetSpotifyTokenCache();
  }
});

test('processAutoGenreWave enriches a single verified genre with AI up to the 7-genre cap', async () => {
  const db = new D1Adapter();
  const aiCalls = [];
  const env = {
    MY_DB: db,
    BOT_TOKEN: 'test-token',
    AI: {
      async run(model, input) {
        aiCalls.push(input.messages);
        return { response: 'Electronic, Rock, Funk, R&B, Hip-Hop, Lofi, NotAGenre' };
      }
    }
  };
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) {
      return jsonResponse({
        results: [{ artistName: 'Neon Artist', trackName: 'Night Drive', primaryGenreName: 'Pop' }]
      });
    }
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
  });
  try {
    await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }), env);
    insertSong(env, { file_id: 'wave-ai-1', title: 'Night Drive', artist: 'Neon Artist', genre: 'Other' });
    const job = {
      chatId: 1113439693, messageId: 889, lang: 'fa', status: 'running',
      processedTotal: 0, categorizedTotal: 0, localMatchedTotal: 0, otherTotal: 0,
      remainingAfter: 1, startedAt: Date.now() - 1000, updatedAt: Date.now(), initialQueued: 1
    };
    await W.processAutoGenreWave(env, { job, lang: 'fa', maxWaveTracks: 10 });
    const row = db.db.prepare('SELECT genre FROM songs WHERE file_id=?').get('wave-ai-1');
    const parts = String(row.genre).split(',').map((g) => g.trim()).filter(Boolean);
    assert.equal(parts.length, 7, 'saved up to the 7-genre cap: ' + row.genre);
    assert.deepEqual(parts, ['Pop', 'Funk', 'Electronic', 'Rock', 'R&B', 'Hip-Hop', 'Lofi']);
    assert.equal(parts[0], 'Pop', 'verified genre stays first');
    assert.equal(aiCalls.length, 1, 'AI enrichment called once for the single verified genre');
    assert.ok(aiCalls[0][1].content.includes('Pop'), 'verified genre passed as AI context');
  } finally {
    mock.restore();
  }
});

// ---------------------------------------------------------------------------
// 2b. Minimum 4 genres target (max 7)
// ---------------------------------------------------------------------------

function genreEnvWithAi(replies) {
  const calls = [];
  const queue = Array.isArray(replies) ? replies.slice() : [replies];
  return {
    calls,
    env: {
      AI: {
        async run(model, input) {
          calls.push(input.messages);
          const reply = queue.length > 1 ? queue.shift() : queue[0];
          return { response: reply };
        }
      }
    }
  };
}

function assertGenreList(list, label) {
  assert.ok(list.length >= 4 && list.length <= 7, label + ' has 4..7 genres: ' + list.join(', '));
  assert.equal(new Set(list.map((g) => g.toLowerCase())).size, list.length, label + ' is deduplicated');
  assert.ok(list.every((g) => W.ALLOWED_GENRES.includes(g)), label + ' uses only ALLOWED_GENRES: ' + list.join(', '));
}

test('genre target constants keep the 7-genre cap and set minimum target to 4', () => {
  assert.equal(W.MAX_OUTPUT_GENRES, 7);
  assert.equal(W.MIN_TARGET_GENRES, 4);
  assert.equal(W.getAiGenreAskRange(0).min, 4);
  assert.equal(W.getAiGenreAskRange(1).min, 3);
  assert.equal(W.getAiGenreAskRange(2).min, 2);
  assert.equal(W.getAiGenreAskRange(3).min, 1);
  assert.equal(W.getAiGenreAskRange(4), null);
  assert.equal(W.getAiGenreAskRange(7), null);
});

test('0 verified genres + AI reaches at least 4 genres and still caps at 7', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const full = genreEnvWithAi('Pop, Rock, Electronic, Hip-Hop, R&B, Lofi, Rap, Funk, Phonk');
    const resFull = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env: full.env, C: {} });
    assert.equal(resFull.usedAI, true);
    assertGenreList(resFull.genres, '0 verified + AI (full reply)');
    assert.equal(resFull.genres.length, 7, 'capped at 7 even when AI returns more');
    assert.equal(full.calls.length, 1, 'no retry needed when AI already filled the list');
    const sysFull = full.calls[0][0].content;
    assert.ok(sysFull.includes('4-5'), 'asks AI for 4-5 genres: ' + sysFull);
    assert.ok(sysFull.includes('at least 4'), 'prompt states the minimum target');
    assert.ok(!full.calls[0][1].content.includes('Already detected'), 'no verified context when 0 verified');

    const exact = genreEnvWithAi('Pop, Rock, Electronic, Hip-Hop');
    const resExact = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env: exact.env, C: {} });
    assert.equal(resExact.usedAI, true);
    assert.equal(resExact.genres.length, 4, 'reaches exactly 4 when AI returns 4 valid genres');
    assertGenreList(resExact.genres, '0 verified + AI (exact 4)');
    assert.equal(exact.calls.length, 1);
  } finally {
    mock.restore();
  }
});

test('1 verified genre + AI adds at least 3 AI genres to reach 4 (cap 7)', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const ai = genreEnvWithAi('Electronic, Rock, Lofi');
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: ai.env, C: {}, extraTags: ['Pop']
    });
    assert.equal(res.usedAI, true);
    assertGenreList(res.genres, '1 verified + AI');
    assert.equal(res.genres.length, 4);
    assert.equal(res.genres[0], 'Pop', 'verified genre stays first');
    assert.equal(res.aiGenres.length, 3, 'AI added 3 distinct genres');
    assert.equal(ai.calls.length, 1);
    assert.ok(ai.calls[0][0].content.includes('3-4'), 'asks AI for 3-4 genres when only 1 verified');
    assert.ok(ai.calls[0][1].content.includes('Pop'), 'verified genre sent as excluded context');
  } finally {
    mock.restore();
  }
});

test('2 verified genres + AI adds at least 2 AI genres to reach 4 (cap 7)', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const ai = genreEnvWithAi('Electronic, Hip-Hop');
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: ai.env, C: {}, extraTags: ['Pop', 'Rock']
    });
    assert.equal(res.usedAI, true);
    assertGenreList(res.genres, '2 verified + AI');
    assert.equal(res.genres.length, 4);
    assert.deepEqual(res.genres.slice(0, 2), ['Pop', 'Rock'], 'verified genres stay first and intact');
    assert.equal(res.aiGenres.length, 2, 'AI added 2 distinct genres');
    assert.equal(ai.calls.length, 1);
    assert.ok(ai.calls[0][0].content.includes('2-3'), 'asks AI for 2-3 genres when 2 verified');
    assert.ok(ai.calls[0][1].content.includes('Pop') && ai.calls[0][1].content.includes('Rock'));
  } finally {
    mock.restore();
  }
});

test('3 verified genres + AI adds at least 1 AI genre to reach 4 (cap 7)', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const ai = genreEnvWithAi('Hip-Hop');
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: ai.env, C: {}, extraTags: ['Pop', 'Rock', 'Electronic']
    });
    assert.equal(res.usedAI, true);
    assertGenreList(res.genres, '3 verified + AI');
    assert.equal(res.genres.length, 4);
    assert.deepEqual(res.genres.slice(0, 3), ['Pop', 'Rock', 'Electronic'], 'verified genres stay first and intact');
    assert.equal(res.aiGenres.length, 1, 'AI added 1 distinct genre');
    assert.equal(ai.calls.length, 1);
    assert.ok(ai.calls[0][0].content.includes('1-2'), 'asks AI for 1-2 genres when 3 verified');
  } finally {
    mock.restore();
  }
});

test('4+ verified genres stay intact, skip AI, and remain capped at 7', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const verified = ['Phonk', 'Funk', 'Hip-Hop', 'Pop', 'Rap', 'Electronic', 'Rock', 'R&B', 'Lofi'];
    const ai = genreEnvWithAi('Persian Pop, Persian Rap');
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: ai.env, C: {}, extraTags: verified
    });
    assert.equal(res.usedAI, false, 'AI not used once 4+ verified genres exist');
    assert.equal(ai.calls.length, 0, 'AI is not called for 4+ verified genres');
    assert.equal(res.genres.length, 7, 'still capped at 7');
    assert.equal(new Set(res.genres).size, 7, 'deduplicated');
    assert.ok(res.genres.every((g) => verified.includes(g)), 'keeps only verified genres intact');
  } finally {
    mock.restore();
  }
});

test('AI enrichment retries once with remaining detected genres and never fabricates junk', async () => {
  const mock = installFetch(() => jsonResponse({ ok: false }, 404));
  try {
    const ai = genreEnvWithAi(['Pop, Rock', 'Electronic, NotAGenre, Pop, Hip-Hop']);
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env: ai.env, C: {} });
    assert.equal(ai.calls.length, 2, 'one deterministic retry after a short/invalid first reply');
    assertGenreList(res.genres, 'retry enrichment');
    assert.equal(res.genres.length, 4);
    for (const g of ['Pop', 'Rock', 'Electronic', 'Hip-Hop']) {
      assert.ok(res.genres.includes(g), 'expected ' + g + ', got ' + res.genres.join(', '));
    }
    assert.ok(!res.genres.includes('NotAGenre'), 'invalid token dropped');
    const retryPrompt = ai.calls[1][1].content;
    assert.ok(retryPrompt.includes('Pop') && retryPrompt.includes('Rock'), 'retry passes already-detected genres');
    assert.ok(ai.calls[1][0].content.includes('2-3'), 'retry asks only for what is still needed (2-3)');

    // Duplicate/invalid-only replies must not produce fabricated genres.
    const dupAi = genreEnvWithAi('Pop, NotAGenre');
    const dupRes = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: dupAi.env, C: {}, extraTags: ['Pop']
    });
    assert.equal(dupAi.calls.length, 2, 'one retry then stops');
    assert.equal(dupRes.usedAI, false, 'no new valid genre means AI not counted as used');
    assert.deepEqual(dupRes.aiGenres, [], 'duplicate and invalid AI tokens are rejected');
    assert.deepEqual(dupRes.genres, ['Pop'], 'keeps verified genre without random filler');
  } finally {
    mock.restore();
  }
});

test('applyDuplicateMetadataUpdate applies the 4-genre minimum with AI and the 7 cap', async () => {
  const db = new D1Adapter();
  const ai = genreEnvWithAi('Electronic, Rock, Lofi');
  const env = { MY_DB: db, BOT_TOKEN: 'test-token', AI: ai.env.AI };
  createSongsTables(env);
  insertSong(env, {
    file_id: 'DUP-GENRE-F', file_unique_id: 'DUP-GENRE-U', title: 'Dup Track', artist: 'Dup Artist',
    genre: 'Other', channel_msg_id: null, album: ''
  });
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) {
      return jsonResponse({
        results: [{ artistName: 'Dup Artist', trackName: 'Dup Track', primaryGenreName: 'Pop', collectionName: 'Dup Album', artworkUrl100: 'https://img.test/100x100bb.jpg' }]
      });
    }
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
  });
  try {
    const existing = db.db.prepare('SELECT rowid AS id, * FROM songs WHERE file_id=?').get('DUP-GENRE-F');
    const result = await W.applyDuplicateMetadataUpdate(existing, {
      incoming: { artist: 'Dup Artist', title: 'Dup Track' },
      fileUniqueId: 'DUP-GENRE-U'
    }, env);
    assert.equal(result.ok, true);
    const row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('DUP-GENRE-F');
    const parts = String(row.genre).split(',').map((g) => g.trim()).filter(Boolean);
    assert.equal(ai.calls.length, 1, 'AI called when duplicate update finds only 1 verified genre');
    assert.ok(ai.calls[0][0].content.includes('3-4'), 'duplicate path asks for 3-4 genres');
    assertGenreList(parts, 'duplicate update genres');
    assert.equal(parts.length, 4);
    assert.equal(parts[0], 'Pop', 'verified iTunes genre stays first');
    assert.ok(parts.includes('Electronic') && parts.includes('Rock') && parts.includes('Lofi'), 'AI genres saved');
  } finally {
    mock.restore();
  }
});

// ---------------------------------------------------------------------------
// 3. Duplicate audio detection & update flow
// ---------------------------------------------------------------------------

test('findExistingSongForAudio matches by file_id, file_unique_id, and songKey', async () => {
  const env = { MY_DB: new D1Adapter(), BOT_TOKEN: 'test-token' };
  createSongsTables(env);
  insertSong(env, {
    file_id: 'FILE-1', file_unique_id: 'UNIQ-1', title: 'Song One', artist: 'Artist One',
    genre: 'Phonk', channel_msg_id: 900, album: 'Album One'
  });

  const byFile = await W.findExistingSongForAudio({ file_id: 'FILE-1', file_unique_id: 'OTHER', performer: 'X', title: 'Y' }, env);
  assert.equal(byFile.matchType, 'file_id');
  assert.equal(byFile.song.title, 'Song One');

  const byUnique = await W.findExistingSongForAudio({ file_id: 'NEW-FILE', file_unique_id: 'UNIQ-1', performer: 'X', title: 'Y' }, env);
  assert.equal(byUnique.matchType, 'file_unique_id');
  assert.equal(byUnique.song.file_id, 'FILE-1');

  const byKey = await W.findExistingSongForAudio({ file_id: 'NEW-2', file_unique_id: 'UNIQ-2', performer: 'artist one', title: 'song one' }, env);
  assert.equal(byKey.matchType, 'song_key');
  assert.equal(byKey.song.file_id, 'FILE-1');

  const none = await W.findExistingSongForAudio({ file_id: 'NEW-3', file_unique_id: 'UNIQ-3', performer: 'Different', title: 'Different' }, env);
  assert.equal(none, null);
});

test('normal duplicate upload shows existing-song actions without inserting a new row/post; version_add mode still adds a version', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u, body) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  try {
    // Initialize full schema with an empty update
    const initRes = await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }), env);
    assert.equal(initRes.status, 200);

    insertSong(env, {
      file_id: 'PARENT-F', file_unique_id: 'PARENT-U', title: 'Parent Song', artist: 'Parent Artist',
      genre: 'Phonk', channel_msg_id: 555, source: 'channel'
    });
    const parentKey = W.getSongKey('Parent Artist', 'Parent Song');

    // Version-add mode must NOT be hijacked by duplicate detection (even with same file_id)
    db.db.prepare('INSERT INTO user_states(chat_id,lang,state_type,payload) VALUES(?,?,?,?)').run(
      adminId, 'fa', 'version',
      JSON.stringify({ key: parentKey, origAudioMsgId: 321, origKeyboard: { inline_keyboard: [] }, parentSongId: 1, parentFileId: 'PARENT-F', channelMessageId: 555 })
    );
    mock.calls.length = 0;
    const versionRes = await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          message_id: 10, date: 1700000000,
          chat: { id: adminId, type: 'private' },
          from: { id: adminId },
          audio: { file_id: 'PARENT-F', file_unique_id: 'PARENT-U', performer: 'Parent Artist', title: 'Parent Song', file_name: 'parent.mp3' }
        }
      })
    }), env);
    assert.equal(versionRes.status, 200);
    const vCount = db.db.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').get(parentKey).c;
    assert.equal(vCount, 1, 'version inserted in version_add mode');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM songs').get().c, 1, 'no duplicate song row');
    assert.ok(!mock.calls.some((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه')), 'no duplicate notice in version mode');
    assert.ok(mock.calls.some((c) => c.url.endsWith('/editMessageReplyMarkup') && c.body.chat_id === '@Grove_street_music'), 'channel post synced after version add');

    // Normal mode with same audio (matched by file_unique_id, fresh file_id) -> duplicate notice, no new row/post
    db.db.prepare('DELETE FROM user_states WHERE chat_id=?').run(adminId);
    mock.calls.length = 0;
    const dupRes = await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          message_id: 11, date: 1700000100,
          chat: { id: adminId, type: 'private' },
          from: { id: adminId },
          audio: { file_id: 'FRESH-F', file_unique_id: 'PARENT-U', performer: 'Updated Artist', title: 'Updated Title', file_name: 'parent.mp3' }
        }
      })
    }), env);
    assert.equal(dupRes.status, 200);
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM songs').get().c, 1, 'no new songs row inserted');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM pending_posts').get().c, 0, 'no pending post created');
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(dupMsg, 'duplicate notice sent');
    assert.ok(dupMsg.body.text.includes('Parent Song'));
    assert.ok(dupMsg.body.text.includes('Parent Artist'));
    assert.ok(dupMsg.body.text.includes('Phonk'));
    assert.ok(dupMsg.body.text.includes('در کانال پست شده'));
    const buttons = dupMsg.body.reply_markup.inline_keyboard.flat();
    const viewBtn = buttons.find((b) => b.url === 'https://t.me/Grove_street_music/555');
    assert.ok(viewBtn, 'View in Channel URL button points to the exact channel post');
    assert.equal(viewBtn.text, '📢 مشاهده در کانال');
    assert.equal(viewBtn.style, 'success');
    assert.equal(dupMsg.body.reply_markup.inline_keyboard[0][0].url, 'https://t.me/Grove_street_music/555', 'View in Channel button is placed first');
    const callbacks = buttons.map((b) => b.callback_data).filter(Boolean);
    assert.ok(callbacks.some((d) => d.startsWith('dupupd-')));
    assert.ok(callbacks.some((d) => d.startsWith('dupedit-')));
    assert.ok(callbacks.some((d) => d.startsWith('dupgenre-')));
    assert.ok(callbacks.includes('addver-' + parentKey));
    assert.ok(callbacks.includes('manver-' + parentKey), 'manage versions shown because version exists');
    assert.ok(callbacks.includes('syncver-' + parentKey));
    assert.ok(!mock.calls.some((c) => c.url.endsWith('/sendAudio')), 'not treated as new audio post');

    // Tapping "Update details from file" safely updates the existing row (no duplicate)
    const token = callbacks.find((d) => d.startsWith('dupupd-')).slice('dupupd-'.length);
    mock.restore();
    const mock2 = installFetch((u) => {
      if (u.includes('itunes.apple.com')) {
        return jsonResponse({
          results: [{ artistName: 'Updated Artist', trackName: 'Updated Title', primaryGenreName: 'Funk', collectionName: 'New Album', artworkUrl100: 'https://img.test/100x100bb.jpg' }]
        });
      }
      if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    });
    try {
      mock2.calls.length = 0;
      const cbRes = await W.handleBotRequest(new Request('https://grove.test/webhook', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query: {
            id: 'cb-1',
            from: { id: adminId },
            message: { message_id: 812, chat: { id: adminId, type: 'private' } },
            data: 'dupupd-' + token
          }
        })
      }), env);
      assert.equal(cbRes.status, 200);
      const row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('PARENT-F');
      assert.equal(row.artist, 'Updated Artist');
      assert.equal(row.title, 'Updated Title');
      assert.equal(row.album, 'New Album');
      assert.equal(row.genre, 'Funk');
      assert.equal(row.file_unique_id, 'PARENT-U');
      assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM songs').get().c, 1, 'still no duplicate row');
      assert.ok(mock2.calls.some((c) => c.url.endsWith('/answerCallbackQuery') && c.body.callback_query_id === 'cb-1'));
    } finally {
      mock2.restore();
    }
  } finally {
    mock.restore();
  }
});

test('unposted row does not trigger the duplicate card; upload opens the normal preview/post menu', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  try {
    const initRes = await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }), env);
    assert.equal(initRes.status, 200);
    insertSong(env, {
      file_id: 'UNPOSTED-F', file_unique_id: 'UNPOSTED-U', title: 'Unposted Song', artist: 'Unposted Artist',
      genre: 'Phonk', channel_msg_id: null, source: 'library'
    });
    const originalRowId = db.db.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').get('UNPOSTED-F').id;
    mock.calls.length = 0;
    const res = await W.handleBotRequest(new Request('https://grove.test/webhook', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          message_id: 21, date: 1700000200,
          chat: { id: adminId, type: 'private' },
          from: { id: adminId },
          audio: { file_id: 'UNPOSTED-F', file_unique_id: 'UNPOSTED-U', performer: 'Unposted Artist', title: 'Unposted Song', file_name: 'unposted.mp3' }
        }
      })
    }), env);
    assert.equal(res.status, 200);
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(!dupMsg, 'no duplicate card for an unposted row');
    const previewAudio = mock.calls.find((c) => c.url.endsWith('/sendAudio') && c.body && c.body.chat_id === adminId);
    assert.ok(previewAudio, 'normal new-song preview audio sent to admin');
    const previewButtons = previewAudio.body.reply_markup.inline_keyboard.flat();
    assert.ok(previewButtons.some((b) => b.callback_data && b.callback_data.startsWith('pub_')), 'preview carries publish buttons');
    assert.ok(String(previewAudio.body.caption || '').includes('Genres:'), 'preview includes genre caption');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM pending_posts').get().c, 1, 'pending post created for preview');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM songs').get().c, 1, 'unposted row reused, not duplicated');
    const row = db.db.prepare('SELECT rowid AS id, channel_msg_id FROM songs WHERE file_id=?').get('UNPOSTED-F');
    assert.equal(Number(row.id), Number(originalRowId), 'same row id updated');
    assert.equal(row.channel_msg_id, null, 'row stays unposted until admin posts');
  } finally {
    mock.restore();
  }
});

test('duplicate action buttons remain usable after Update Details: dupedit, dupgenre, and repeated dupupd do not expire', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  let itunesResults = [];
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: itunesResults });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  try {
    const initRes = await postJson({});
    assert.equal(initRes.status, 200);
    insertSong(env, {
      file_id: 'DUP-JSON-F', file_unique_id: 'DUP-JSON-U', title: 'Original Song', artist: 'Original Artist',
      genre: 'Phonk', channel_msg_id: 900, source: 'channel'
    });

    mock.calls.length = 0;
    const dupRes = await postJson({
      message: {
        message_id: 41, date: 1700000300,
        chat: { id: adminId, type: 'private' },
        from: { id: adminId },
        audio: { file_id: 'DUP-JSON-NEW', file_unique_id: 'DUP-JSON-U', performer: 'Incoming Artist', title: 'Incoming Title', file_name: 'incoming.mp3' }
      }
    });
    assert.equal(dupRes.status, 200);
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(dupMsg, 'duplicate notice sent');
    const callbacks = dupMsg.body.reply_markup.inline_keyboard.flat().map((b) => b.callback_data).filter(Boolean);
    const token = callbacks.find((d) => d.startsWith('dupupd-')).slice('dupupd-'.length);
    assert.match(token, /^[a-z0-9]{4,24}$/i, 'token fits getDupMetaToken validation');
    assert.ok(!token.includes('-'), 'token has no hyphen to break callback_data splitting');
    assert.ok(Buffer.byteLength('dupupd-' + token, 'utf8') <= 64, 'callback_data fits Telegram limit');
    const tokenKey = 'dupmeta_' + token;
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token saved before buttons are sent');

    let cbSeq = 0;
    const tap = async (callbackData) => {
      const id = 'cb-dup-' + (++cbSeq);
      const before = mock.calls.length;
      const res = await postJson({
        callback_query: {
          id,
          from: { id: adminId },
          message: { message_id: 812, chat: { id: adminId, type: 'private' } },
          data: callbackData
        }
      });
      assert.equal(res.status, 200);
      const calls = mock.calls.slice(before);
      const answer = calls.find((c) => c.url.endsWith('/answerCallbackQuery') && c.body.callback_query_id === id);
      assert.ok(answer, 'callback answered');
      return { answer, calls };
    };

    itunesResults = [{
      artistName: 'Incoming Artist', trackName: 'Incoming Title', primaryGenreName: 'Funk',
      collectionName: 'Incoming Album', artworkUrl100: 'https://img.test/100x100bb.jpg'
    }];

    // 1) First Update Details tap succeeds.
    const upd1 = await tap('dupupd-' + token);
    assert.ok(!String(upd1.answer.body.text || '').includes('منقضی'), 'first dupupd did not expire');
    assert.equal(String(upd1.answer.body.text || ''), '✅ جزئیات آهنگ از فایل جدید آپدیت شد.');
    let row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('DUP-JSON-F');
    assert.equal(row.artist, 'Incoming Artist');
    assert.equal(row.title, 'Incoming Title');
    assert.equal(row.genre, 'Funk');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token kept after dupupd');

    // 2) Edit Title/Artist still opens, and completing the edit keeps the token.
    const editTap = await tap('dupedit-' + token);
    assert.ok(!String(editTap.answer.body.text || '').includes('منقضی'), 'dupedit did not expire after dupupd');
    assert.equal(db.db.prepare('SELECT state_type FROM user_states WHERE chat_id=?').get(adminId).state_type, 'waiting_for_dup_edit');
    assert.ok(editTap.calls.some((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('Artist - Title')), 'edit prompt sent');

    const editRes = await postJson({
      message: {
        message_id: 42, date: 1700000310,
        chat: { id: adminId, type: 'private' },
        from: { id: adminId },
        text: 'Manual Artist - Manual Title'
      }
    });
    assert.equal(editRes.status, 200);
    row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('DUP-JSON-F');
    assert.equal(row.artist, 'Manual Artist');
    assert.equal(row.title, 'Manual Title');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token kept after title/artist edit');

    // 3) Change Genre still opens, and completing the change keeps the token.
    const genreTap = await tap('dupgenre-' + token);
    assert.ok(!String(genreTap.answer.body.text || '').includes('منقضی'), 'dupgenre did not expire after dupupd');
    assert.equal(db.db.prepare('SELECT state_type FROM user_states WHERE chat_id=?').get(adminId).state_type, 'waiting_for_dup_genre');
    assert.ok(genreTap.calls.some((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('ژانر جدید')), 'genre prompt sent');

    const genreRes = await postJson({
      message: {
        message_id: 43, date: 1700000320,
        chat: { id: adminId, type: 'private' },
        from: { id: adminId },
        text: 'Ambient'
      }
    });
    assert.equal(genreRes.status, 200);
    row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('DUP-JSON-F');
    assert.equal(row.genre, 'Ambient');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token kept after genre change');

    // 4) Update Details can be tapped again on the same card.
    const upd2 = await tap('dupupd-' + token);
    assert.ok(!String(upd2.answer.body.text || '').includes('منقضی'), 'second dupupd did not expire');
    assert.notEqual(String(upd2.answer.body.text || ''), '⚠️ آپدیت جزئیات آهنگ انجام نشد. لطفاً دوباره تلاش کنید.');
    row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('DUP-JSON-F');
    assert.equal(row.artist, 'Incoming Artist');
    assert.equal(row.title, 'Incoming Title');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token kept after repeated dupupd');
  } finally {
    mock.restore();
  }
});

test('dupupd reports an update failure instead of expired when applying metadata fails, and keeps the token usable', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  const originalWarn = console.warn;
  try {
    await postJson({});
    insertSong(env, {
      file_id: 'FAIL-F', file_unique_id: 'FAIL-U', title: 'Failure Song', artist: 'Failure Artist',
      genre: 'Phonk', channel_msg_id: 901, source: 'channel'
    });
    mock.calls.length = 0;
    await postJson({
      message: {
        message_id: 51, date: 1700000400,
        chat: { id: adminId, type: 'private' },
        from: { id: adminId },
        audio: { file_id: 'FAIL-NEW', file_unique_id: 'FAIL-U', performer: 'Updated Artist', title: 'Updated Title', file_name: 'fail.mp3' }
      }
    });
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(dupMsg, 'duplicate notice sent');
    const token = dupMsg.body.reply_markup.inline_keyboard.flat()
      .map((b) => b.callback_data).filter(Boolean)
      .find((d) => d.startsWith('dupupd-')).slice('dupupd-'.length);
    const tokenKey = 'dupmeta_' + token;

    db.db.exec("CREATE TRIGGER fail_song_update BEFORE UPDATE ON songs BEGIN SELECT RAISE(ABORT, 'forced update failure'); END;");
    console.warn = () => {};
    mock.calls.length = 0;
    await postJson({
      callback_query: {
        id: 'cb-fail-1', from: { id: adminId },
        message: { message_id: 813, chat: { id: adminId, type: 'private' } },
        data: 'dupupd-' + token
      }
    });
    const failAnswer = mock.calls.find((c) => c.url.endsWith('/answerCallbackQuery') && c.body.callback_query_id === 'cb-fail-1');
    assert.ok(failAnswer, 'failure callback answered');
    assert.equal(failAnswer.body.text, '⚠️ آپدیت جزئیات آهنگ انجام نشد. لطفاً دوباره تلاش کنید.');
    assert.equal(failAnswer.body.show_alert, true);
    assert.ok(!String(failAnswer.body.text || '').includes('منقضی'), 'apply failure is not reported as an expired button');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token survives apply failure');
    assert.equal(db.db.prepare('SELECT artist FROM songs WHERE file_id=?').get('FAIL-F').artist, 'Failure Artist', 'failed update did not corrupt row');

    db.db.exec('DROP TRIGGER fail_song_update;');
    console.warn = originalWarn;
    mock.calls.length = 0;
    await postJson({
      callback_query: {
        id: 'cb-fail-2', from: { id: adminId },
        message: { message_id: 813, chat: { id: adminId, type: 'private' } },
        data: 'dupupd-' + token
      }
    });
    const retryAnswer = mock.calls.find((c) => c.url.endsWith('/answerCallbackQuery') && c.body.callback_query_id === 'cb-fail-2');
    assert.ok(!String(retryAnswer.body.text || '').includes('منقضی'), 'retry after failure works without expired error');
    assert.equal(db.db.prepare('SELECT artist FROM songs WHERE file_id=?').get('FAIL-F').artist, 'Updated Artist');
    assert.equal(db.db.prepare('SELECT COUNT(*) AS c FROM settings WHERE key=?').get(tokenKey).c, 1, 'token still kept after successful retry');
  } finally {
    console.warn = originalWarn;
    mock.restore();
  }
});

test('duplicate notice omits token-backed buttons when the metadata token cannot be saved', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  const originalWarn = console.warn;
  try {
    await postJson({});
    insertSong(env, {
      file_id: 'NOSAVE-F', file_unique_id: 'NOSAVE-U', title: 'No Token Song', artist: 'No Token Artist',
      genre: 'Phonk', channel_msg_id: 902, source: 'channel'
    });
    db.db.exec("CREATE TRIGGER fail_dupmeta_insert BEFORE INSERT ON settings WHEN NEW.key LIKE 'dupmeta_%' BEGIN SELECT RAISE(ABORT, 'forced token save failure'); END;");
    console.warn = () => {};
    mock.calls.length = 0;
    await postJson({
      message: {
        message_id: 61, date: 1700000500,
        chat: { id: adminId, type: 'private' },
        from: { id: adminId },
        audio: { file_id: 'NOSAVE-NEW', file_unique_id: 'NOSAVE-U', performer: 'Incoming Artist', title: 'Incoming Title', file_name: 'nosave.mp3' }
      }
    });
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(dupMsg, 'duplicate notice still sent');
    assert.ok(dupMsg.body.text.includes('آماده‌سازی دکمه‌های ویرایش ممکن نشد'), 'notice explains why edit buttons are missing');
    const buttons = dupMsg.body.reply_markup.inline_keyboard.flat();
    assert.ok(!buttons.some((b) => b.callback_data && (b.callback_data.startsWith('dupupd-') || b.callback_data.startsWith('dupedit-') || b.callback_data.startsWith('dupgenre-'))), 'no dead token-backed buttons are sent');
  } finally {
    console.warn = originalWarn;
    mock.restore();
  }
});

// ---------------------------------------------------------------------------
// 4. Duplicate-song channel priority & Post to Channel button
// ---------------------------------------------------------------------------

test('findExistingSongForAudio prefers the posted row when duplicate rows share the same song', async () => {
  const env = { MY_DB: new D1Adapter(), BOT_TOKEN: 'test-token' };
  createSongsTables(env);
  insertSong(env, {
    file_id: 'UNPOSTED-FILE', file_unique_id: 'UNPOSTED-UNIQ', title: 'Same Song', artist: 'Same Artist',
    genre: 'Phonk', channel_msg_id: null, source: 'library'
  });
  insertSong(env, {
    file_id: 'POSTED-FILE', file_unique_id: 'POSTED-UNIQ', title: 'Same Song', artist: 'Same Artist',
    genre: 'Phonk', channel_msg_id: 777, source: 'channel'
  });
  const postedId = env.MY_DB.db.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').get('POSTED-FILE').id;
  const unpostedId = env.MY_DB.db.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').get('UNPOSTED-FILE').id;
  assert.notEqual(postedId, unpostedId);

  // song_key match picks the posted row even though the unposted row has a lower rowid
  const byKey = await W.findExistingSongForAudio(
    { file_id: 'NEW-F', file_unique_id: 'NEW-U', performer: 'Same Artist', title: 'Same Song' }, env
  );
  assert.equal(byKey.matchType, 'song_key');
  assert.equal(Number(byKey.song.id), Number(postedId));
  assert.equal(Number(byKey.song.channel_msg_id), 777);

  // file_id matching the unposted row still prefers the posted sibling
  const byFile = await W.findExistingSongForAudio(
    { file_id: 'UNPOSTED-FILE', file_unique_id: 'UNPOSTED-UNIQ', performer: 'Same Artist', title: 'Same Song' }, env
  );
  assert.equal(byFile.matchType, 'file_id');
  assert.equal(Number(byFile.song.id), Number(postedId));
  assert.equal(Number(byFile.song.channel_msg_id), 777);

  // file_unique_id matching the unposted row also prefers the posted sibling
  const byUnique = await W.findExistingSongForAudio(
    { file_id: 'OTHER-F', file_unique_id: 'UNPOSTED-UNIQ', performer: 'Same Artist', title: 'Same Song' }, env
  );
  assert.equal(byUnique.matchType, 'file_unique_id');
  assert.equal(Number(byUnique.song.id), Number(postedId));
  assert.equal(Number(byUnique.song.channel_msg_id), 777);
});

test('posted duplicate upload still shows the card with View in Channel and no Post to Channel button', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  try {
    await postJson({});
    insertSong(env, {
      file_id: 'CARD-POSTED-F', file_unique_id: 'CARD-POSTED-U', title: 'Card Posted', artist: 'Card Artist',
      genre: 'Phonk', channel_msg_id: 888, source: 'channel'
    });
    mock.calls.length = 0;
    await postJson({
      message: {
        message_id: 82, date: 1700000710,
        chat: { id: adminId, type: 'private' }, from: { id: adminId },
        audio: { file_id: 'CARD-NEW-2', file_unique_id: 'CARD-POSTED-U', performer: 'Card Artist', title: 'Card Posted', file_name: 'card2.mp3' }
      }
    });
    const dupMsg = mock.calls.find((c) => c.url.endsWith('/sendMessage') && String(c.body && c.body.text || '').includes('از قبل در کتابخانه'));
    assert.ok(dupMsg, 'posted duplicate notice sent');
    const buttons = dupMsg.body.reply_markup.inline_keyboard.flat();
    const viewBtn = buttons.find((b) => b.url === 'https://t.me/Grove_street_music/888');
    assert.ok(viewBtn, 'View in Channel shown when posted');
    assert.equal(viewBtn.text, '📢 مشاهده در کانال');
    assert.ok(!buttons.some((b) => b.callback_data && b.callback_data.startsWith('duppost-')), 'no Post to Channel button when posted');
    assert.ok(!buttons.some((b) => b.text && b.text === '📢 پست در کانال'), 'no Post to Channel label when posted');
    assert.ok(!mock.calls.some((c) => c.url.endsWith('/sendAudio')), 'posted duplicate is not treated as a new preview');
  } finally {
    mock.restore();
  }
});

test('duppost publishes an unposted duplicate song once via publishPending, adds lyrics, and refreshes the card text', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const lyricsText = 'First lyric line\nSecond lyric line';
  const mock = installFetch((u) => {
    if (u.includes('lrclib.net/api/get')) {
      return jsonResponse({
        artistName: 'Post Me Artist', trackName: 'Post Me Song',
        plainLyrics: lyricsText, duration: 0
      });
    }
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  try {
    await postJson({});
    insertSong(env, {
      file_id: 'POSTME-F', file_unique_id: 'POSTME-U', title: 'Post Me Song', artist: 'Post Me Artist',
      genre: 'Phonk', channel_msg_id: null, source: 'library', album: 'Post Album'
    });
    const key = W.getSongKey('Post Me Artist', 'Post Me Song');
    const rowId = db.db.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').get('POSTME-F').id;
    db.db.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)')
      .run('v-postme', key, 'Post Me Artist - Post Me Song (Slowed)', 'POSTME-VER');
    const token = 'postmetok1';
    db.db.prepare('INSERT INTO settings(key,value) VALUES(?,?)').run('dupmeta_' + token, JSON.stringify({
      createdAt: Date.now(), songRowId: rowId, songKey: key,
      incoming: { artist: 'Post Me Artist', title: 'Post Me Song', album: 'Post Album' },
      existing: { artist: 'Post Me Artist', title: 'Post Me Song', album: 'Post Album', genre: 'Phonk', artworkUrl: '', channelMsgId: 0 },
      matchType: 'file_unique_id'
    }));
    const postCb = 'duppost-' + token;

    // First tap posts to the channel once, with the styled channelKeyboard buttons.
    let before = mock.calls.length;
    await postJson({
      callback_query: {
        id: 'cb-post-1', from: { id: adminId },
        message: { message_id: 812, chat: { id: adminId, type: 'private' } },
        data: postCb
      }
    });
    let calls = mock.calls.slice(before);
    const audioCalls = calls.filter((c) => c.url.endsWith('/sendAudio') && c.body && c.body.chat_id === '@Grove_street_music');
    assert.equal(audioCalls.length, 1, 'published once to channel');
    const kb = audioCalls[0].body.reply_markup.inline_keyboard;
    assert.equal(kb[0][0].text, '📢 Join');
    assert.equal(kb[0][0].style, 'success');
    assert.equal(kb[0][1].text, '🟣 Mini Player');
    assert.equal(kb[0][1].style, 'primary');
    assert.equal(kb[1][0].text, '🎵 Other Versions');
    assert.equal(kb[1][0].style, 'success');
    const channelCaption = String(audioCalls[0].body.caption || '');
    assert.ok(channelCaption.includes('Genres:'), 'genre caption used');
    assert.ok(channelCaption.includes('📜 Lyrics\n<blockquote expandable>'), 'lyrics block included in duppost caption');
    assert.ok(channelCaption.includes('First lyric line\nSecond lyric line'), 'lyrics text included');
    assert.ok(channelCaption.includes('#trend ¦ #phonk'), 'buildGenreHashtags used for duppost caption');

    const row = db.db.prepare('SELECT * FROM songs WHERE file_id=?').get('POSTME-F');
    assert.ok(Number(row.channel_msg_id) > 0, 'channel_msg_id saved on the row');
    const postedMsgId = Number(row.channel_msg_id);
    assert.ok(calls.some((c) => c.url.endsWith('/sendMessage') && c.body && c.body.chat_id === adminId && String(c.body.text || '').includes('در کانال پست شد')), 'confirmation sent');
    assert.ok(calls.some((c) => c.url.endsWith('/sendMessage') && c.body && c.body.reply_markup && c.body.reply_markup.inline_keyboard.flat().some((b) => b.url === 'https://t.me/Grove_street_music/' + postedMsgId)), 'confirmation has View in Channel link');
    const cardEdit = calls.find((c) => c.url.endsWith('/editMessageText') && c.body && c.body.message_id === 812);
    assert.ok(cardEdit, 'duplicate card text updated');
    assert.equal(cardEdit.body.parse_mode, 'HTML');
    assert.ok(cardEdit.body.text.includes('در کانال پست شده'), 'card text now says posted');
    assert.ok(!cardEdit.body.text.includes('هنوز در کانال پست نشده'), 'card text no longer says not posted');
    const editedButtons = cardEdit.body.reply_markup.inline_keyboard.flat();
    assert.ok(editedButtons.some((b) => b.url === 'https://t.me/Grove_street_music/' + postedMsgId), 'card now has View in Channel');
    assert.ok(!editedButtons.some((b) => b.callback_data && b.callback_data.startsWith('duppost-')), 'card no longer offers Post to Channel');
    assert.ok(!calls.some((c) => c.url.endsWith('/editMessageReplyMarkup') && c.body && c.body.message_id === 812), 'no markup-only fallback needed when editMessageText succeeds');

    // Second tap does not post again.
    before = mock.calls.length;
    await postJson({
      callback_query: {
        id: 'cb-post-2', from: { id: adminId },
        message: { message_id: 812, chat: { id: adminId, type: 'private' } },
        data: postCb
      }
    });
    calls = mock.calls.slice(before);
    assert.equal(calls.filter((c) => c.url.endsWith('/sendAudio')).length, 0, 'no second channel post');
    const answer2 = calls.find((c) => c.url.endsWith('/answerCallbackQuery') && c.body.callback_query_id === 'cb-post-2');
    assert.ok(answer2, 'second tap answered');
    assert.ok(String(answer2.body.text || '').includes('قبلاً در کانال پست شده'), 'already-posted notice shown');
    assert.equal(answer2.body.show_alert, true);
    assert.equal(Number(db.db.prepare('SELECT channel_msg_id FROM songs WHERE file_id=?').get('POSTME-F').channel_msg_id), postedMsgId, 'row keeps original channel_msg_id');
  } finally {
    mock.restore();
  }
});

test('duppost falls back to editMessageReplyMarkup when editMessageText fails', async () => {
  const db = new D1Adapter();
  const env = { MY_DB: db, BOT_TOKEN: 'test-token' };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.endsWith('/editMessageText')) {
      return jsonResponse({ ok: false, error_code: 400, description: 'Bad Request: message to edit not found' }, 400);
    }
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
    if (u.includes('ws.audioscrobbler.com')) return jsonResponse({ toptags: { tag: [] } });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  try {
    await postJson({});
    insertSong(env, {
      file_id: 'FALLBACK-F', file_unique_id: 'FALLBACK-U', title: 'Fallback Song', artist: 'Fallback Artist',
      genre: 'Phonk', channel_msg_id: null, source: 'library'
    });
    const key = W.getSongKey('Fallback Artist', 'Fallback Song');
    const rowId = db.db.prepare('SELECT rowid AS id FROM songs WHERE file_id=?').get('FALLBACK-F').id;
    const token = 'fallbacktok1';
    db.db.prepare('INSERT INTO settings(key,value) VALUES(?,?)').run('dupmeta_' + token, JSON.stringify({
      createdAt: Date.now(), songRowId: rowId, songKey: key,
      incoming: { artist: 'Fallback Artist', title: 'Fallback Song', album: '' }
    }));
    mock.calls.length = 0;
    await postJson({
      callback_query: {
        id: 'cb-fallback-1', from: { id: adminId },
        message: { message_id: 814, chat: { id: adminId, type: 'private' } },
        data: 'duppost-' + token
      }
    });
    const editTextCalls = mock.calls.filter((c) => c.url.endsWith('/editMessageText') && c.body && c.body.message_id === 814);
    assert.equal(editTextCalls.length, 1, 'editMessageText attempted first');
    const editMarkupCalls = mock.calls.filter((c) => c.url.endsWith('/editMessageReplyMarkup') && c.body && c.body.message_id === 814);
    assert.equal(editMarkupCalls.length, 1, 'editMessageReplyMarkup fallback used');
    const fallbackButtons = editMarkupCalls[0].body.reply_markup.inline_keyboard.flat();
    assert.ok(fallbackButtons.some((b) => b.url && b.url.startsWith('https://t.me/Grove_street_music/')), 'fallback keyboard has View in Channel');
    assert.ok(!fallbackButtons.some((b) => b.callback_data && b.callback_data.startsWith('duppost-')), 'fallback keyboard drops Post to Channel');
    assert.ok(Number(db.db.prepare('SELECT channel_msg_id FROM songs WHERE file_id=?').get('FALLBACK-F').channel_msg_id) > 0, 'song still posted');
  } finally {
    mock.restore();
  }
});

test('isDuplicatePosted only treats channel_msg_id > 0 as posted', () => {
  assert.equal(W.isDuplicatePosted(null), false);
  assert.equal(W.isDuplicatePosted({ song: {} }), false);
  assert.equal(W.isDuplicatePosted({ song: { channel_msg_id: null } }), false);
  assert.equal(W.isDuplicatePosted({ song: { channel_msg_id: 0 } }), false);
  assert.equal(W.isDuplicatePosted({ song: { channel_msg_id: -1 } }), false);
  assert.equal(W.isDuplicatePosted({ song: { channel_msg_id: 5 } }), true);
  assert.equal(W.isDuplicatePosted({ song: { channel_msg_id: '42' } }), true);
});

test('buildSongChannelCaptions includes expandable lyrics and uses buildGenreHashtags', () => {
  const { caption2 } = W.buildSongChannelCaptions({
    artist: 'A', title: 'B',
    genre: 'Phonk, Funk, Electronic, Rock, Pop, Rap, Hip-Hop, Lofi',
    lyrics: 'Line one <tag> & more'
  });
  assert.ok(caption2.includes('📜 Lyrics\n<blockquote expandable>'), 'lyrics header uses expandable blockquote');
  assert.ok(caption2.includes('Line one &lt;tag&gt; &amp; more'), 'lyrics are HTML escaped');
  assert.ok(caption2.includes('</blockquote>\n\n<blockquote>🎼 Genres: '), 'lyrics block sits before genres block');
  const hashtagLine = caption2.match(/🎼 Genres: ([^<]+)<\/blockquote>/)[1];
  assert.equal(hashtagLine, W.buildGenreHashtags(['Phonk', 'Funk', 'Electronic', 'Rock', 'Pop', 'Rap', 'Hip-Hop', 'Lofi']));
  assert.equal(hashtagLine.split(' ¦ ').length, 8, '#trend plus 7 genre tags');
  assert.ok(hashtagLine.startsWith('#trend ¦ '));

  const withoutLyrics = W.buildSongChannelCaptions({ artist: 'A', title: 'B', genre: 'Phonk' }).caption2;
  assert.ok(!withoutLyrics.includes('📜 Lyrics'), 'no lyrics block when lyrics are empty');
  assert.ok(withoutLyrics.includes('🎼 Genres: #trend ¦ #phonk'));

  const arrayGenres = W.buildSongChannelCaptions({ artist: 'A', title: 'B', genre: ['Hardtekk', 'Electronic'] }).caption2;
  assert.ok(arrayGenres.includes('🎼 Genres: #trend ¦ #hardtekk ¦ #electronic'));

  const truncated = W.buildSongChannelCaptions({ artist: 'A', title: 'B', genre: 'Phonk', lyrics: 'a'.repeat(400) }).caption2;
  assert.ok(truncated.includes('a'.repeat(350)), 'lyrics truncated to 350 chars like normal upload');
  assert.ok(!truncated.includes('a'.repeat(351)));
});

test('buildDuplicateCardText shows posted when channel_msg_id > 0 and not_posted otherwise', () => {
  const tD = {
    exists: 'EXISTS', artist: 'ARTIST:', title: 'TITLE:', album: 'ALBUM:', genre: 'GENRE:',
    channel: 'CHANNEL:', posted: 'POSTED_OK', not_posted: 'NOT_POSTED_YET', row: 'ROW:',
    meta_diff: 'META_DIFF', genre_hint: 'GENRE_HINT', actions_unavailable: 'ACTIONS_UNAVAILABLE'
  };
  const song = { id: 77, artist: 'A', title: 'B', genre: 'Phonk', album: '' };
  const posted = W.buildDuplicateCardText(tD, { ...song, channel_msg_id: 123 }, { artist: 'A', title: 'B', album: '' }, 'en', 'tok1');
  assert.ok(posted.includes('CHANNEL: POSTED_OK'));
  assert.ok(!posted.includes('NOT_POSTED_YET'));
  const unposted = W.buildDuplicateCardText(tD, { ...song, channel_msg_id: null }, { artist: 'A', title: 'B', album: '' }, 'en', 'tok1');
  assert.ok(unposted.includes('CHANNEL: NOT_POSTED_YET'));
  assert.ok(!unposted.includes('POSTED_OK'));
  const zero = W.buildDuplicateCardText(tD, { ...song, channel_msg_id: 0 }, { artist: 'A', title: 'B', album: '' }, 'en', '');
  assert.ok(zero.includes('CHANNEL: NOT_POSTED_YET'));
  assert.ok(zero.includes('ACTIONS_UNAVAILABLE'));
});

// ---------------------------------------------------------------------------
// 4. Expanded genre taxonomy, caption hashtags, AI diagnostics, Last.fm header
// ---------------------------------------------------------------------------

test('expanded ALLOWED_GENRES includes sub-genres and stays compatible with mini-app tabs', () => {
  const required = [
    'Phonk', 'Funk', 'Hip-Hop', 'Pop', 'Rap', 'Electronic', 'Rock', 'R&B', 'Lofi',
    'Persian Pop', 'Persian Rap', 'Persian Hip-Hop', 'Persian Traditional',
    'Hardtekk', 'Tekk', 'Techno', 'Hardstyle', 'House', 'Trance', 'EDM', 'Trap', 'Drill',
    'Synthwave', 'Darkwave', 'Drum & Bass', 'Dubstep', 'Hyperpop', 'Indie', 'Alternative',
    'Ambient', 'Chill', 'Disco', 'Afrobeats', 'Latin', 'Jazz', 'Classical', 'Metal', 'Soul',
    'Reggae', 'Acoustic', 'Instrumental', 'Drift Phonk', 'Brazilian Phonk', 'Deep House',
    'Tech House', 'Garage'
  ];
  for (const g of required) assert.ok(W.ALLOWED_GENRES.includes(g), 'ALLOWED_GENRES includes ' + g);
  for (const bad of ['Sped Up', 'Slowed', 'Reverb', 'Remix', 'Edit', 'Mix']) {
    assert.ok(!W.ALLOWED_GENRES.includes(bad), 'modifier is not a genre: ' + bad);
  }
  const electronic = ['Hardtekk', 'Tekk', 'Techno', 'Hardstyle', 'House', 'Deep House', 'Tech House', 'Trance', 'EDM', 'Dubstep', 'Drum & Bass', 'Synthwave', 'Darkwave', 'Ambient', 'Chill', 'Garage'];
  for (const g of electronic) {
    assert.ok(mapGenresToMiniAppTabs(g).includes('electronic'), g + ' maps to electronic: ' + mapGenresToMiniAppTabs(g));
  }
  for (const g of ['Trap', 'Drill', 'Rap']) assert.ok(mapGenresToMiniAppTabs(g).includes('rap'), g + ' maps to rap');
  for (const g of ['Drift Phonk', 'Brazilian Phonk', 'Phonk']) assert.ok(mapGenresToMiniAppTabs(g).includes('funkphonk'), g + ' maps to funkphonk');
  for (const g of ['Indie', 'Alternative', 'Metal', 'Rock']) assert.ok(mapGenresToMiniAppTabs(g).includes('rock'), g + ' maps to rock');
  for (const g of ['Hyperpop', 'Pop', 'Afrobeats', 'Latin', 'Disco', 'Jazz', 'Soul', 'Reggae']) {
    assert.ok(mapGenresToMiniAppTabs(g).includes('hippoppop'), g + ' maps to hippoppop');
  }
});

test('detectGenresFromText and inferLocalStrongGenres recognize real sub-genres and ignore version modifiers', () => {
  const cases = [
    ['Hardtekk', 'Hardtekk'], ['Tekk', 'Tekk'], ['Techno', 'Techno'], ['Hardstyle', 'Hardstyle'],
    ['Deep House', 'Deep House'], ['Tech House', 'Tech House'], ['House', 'House'], ['Trance', 'Trance'],
    ['EDM', 'EDM'], ['Dubstep', 'Dubstep'], ['Drum & Bass', 'Drum & Bass'], ['Synthwave', 'Synthwave'],
    ['Darkwave', 'Darkwave'], ['Ambient', 'Ambient'], ['Chill', 'Chill'], ['Garage', 'Garage'],
    ['Trap', 'Trap'], ['Drill', 'Drill'], ['Hyperpop', 'Hyperpop'], ['Indie', 'Indie'],
    ['Alternative', 'Alternative'], ['Metal', 'Metal'], ['Jazz', 'Jazz'], ['Classical', 'Classical'],
    ['Reggae', 'Reggae'], ['Soul', 'Soul'], ['Disco', 'Disco'], ['Afrobeats', 'Afrobeats'],
    ['Latin', 'Latin'], ['Drift Phonk', 'Drift Phonk'], ['Brazilian Phonk', 'Brazilian Phonk']
  ];
  for (const [text, expected] of cases) {
    const detected = W.detectGenresFromText(text);
    assert.ok(detected.includes(expected), 'detectGenresFromText(' + text + ') should include ' + expected + ', got: ' + detected.join(', '));
    const local = W.inferLocalStrongGenres('Some Artist', 'Some Song (' + text + ')');
    assert.ok(local.includes(expected), 'inferLocalStrongGenres should include ' + expected + ', got: ' + local.join(', '));
  }
  assert.deepEqual(W.detectGenresFromText('Hardtekk'), ['Hardtekk', 'Electronic']);
  assert.deepEqual(W.detectGenresFromText('Trap'), ['Trap', 'Rap']);
  assert.deepEqual(W.detectGenresFromText('Drift Phonk'), ['Drift Phonk', 'Phonk']);

  // Version modifiers must never become genre labels by themselves.
  for (const modifier of ['Sped Up', 'Slowed', 'Reverb', 'Edit', 'Mix', 'Remix']) {
    assert.ok(!W.ALLOWED_GENRES.includes(modifier), modifier + ' is not an allowed genre');
    assert.ok(!W.detectGenresFromText(modifier).includes(modifier), modifier + ' never returned as a genre');
    assert.deepEqual(W.inferLocalStrongGenres('Some Artist', 'Some Song (' + modifier + ')'), [], modifier + ' is not a local strong genre');
  }
  assert.deepEqual(W.parseAiGenreResponse('Hardtekk, Techno, Sped Up, Slowed, Edit, Mix, NotAGenre'), ['Hardtekk', 'Techno']);
});

test('DJ SENSX Hardtekk (Sped Up) detects Hardtekk + Electronic, enriches to 4+ genres, and captions #trend ¦ #hardtekk without #sped_up', async () => {
  const db = new D1Adapter();
  const aiInputs = [];
  const env = {
    MY_DB: db,
    BOT_TOKEN: 'test-token',
    AI: {
      async run(model, input) {
        aiInputs.push(input);
        return { response: 'Techno, House, EDM' };
      }
    }
  };
  const adminId = 1113439693;
  const mock = installFetch((u) => {
    if (u.includes('itunes.apple.com')) return jsonResponse({ results: [] });
    if (u.includes('api.deezer.com')) return jsonResponse({ data: [] });
  });
  const postJson = (payload) => W.handleBotRequest(new Request('https://grove.test/webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  }), env);
  try {
    await postJson({});
    mock.calls.length = 0;
    const title = 'Night , Blooming Jasmine . (Hardtekk) (Sped Up)';
    assert.deepEqual(W.detectGenresFromText('DJ SENSX ' + title), ['Hardtekk', 'Electronic']);
    assert.ok(W.inferLocalStrongGenres('DJ SENSX', title).includes('Hardtekk'));

    await postJson({
      message: {
        message_id: 301, date: 1700000900,
        chat: { id: adminId, type: 'private' }, from: { id: adminId },
        audio: {
          file_id: 'HARDTEKK-F', file_unique_id: 'HARDTEKK-U',
          performer: 'DJ SENSX', title,
          file_name: 'DJ SENSX - Night , Blooming Jasmine . (Hardtekk) (Sped Up).mp3'
        }
      }
    });

    const audioCall = mock.calls.find((c) => c.url.endsWith('/sendAudio') && c.body && c.body.chat_id === adminId);
    assert.ok(audioCall, 'preview audio sent to admin');
    const caption = String(audioCall.body.caption || '');
    assert.ok(caption.includes('Genres:'), 'caption has genre block: ' + caption);
    assert.ok(caption.includes('#trend ¦ #hardtekk'), 'caption starts with #trend ¦ #hardtekk: ' + caption);
    assert.ok(caption.includes('#electronic'), 'caption keeps broader Electronic genre');
    assert.ok(!caption.includes('#sped_up'), 'no #sped_up hashtag');
    assert.ok(!/sped\s*up/i.test(caption.replace(/<[^>]+>/g, '')), 'sped up modifier is not shown as genre');

    const row = db.db.prepare('SELECT genre FROM songs WHERE file_id=?').get('HARDTEKK-F');
    const genres = String(row.genre).split(',').map((g) => g.trim()).filter(Boolean);
    assert.equal(genres.length, 5, 'Hardtekk + Electronic + 3 AI genres: ' + row.genre);
    assert.ok(genres.length >= 4 && genres.length <= 7, 'genre count within 4..7: ' + row.genre);
    assert.equal(genres[0], 'Hardtekk', 'specific Hardtekk stays first');
    assert.equal(genres[1], 'Electronic', 'Electronic stays second');
    for (const g of ['Techno', 'House', 'EDM']) assert.ok(genres.includes(g), 'AI genre kept: ' + g);
    assert.equal(new Set(genres.map((g) => g.toLowerCase())).size, genres.length, 'deduplicated');

    assert.ok(aiInputs.length >= 1, 'Workers AI enrichment was called');
    assert.equal(aiInputs[0].max_tokens, 80, 'max_tokens raised to 80');
    const sysPrompt = aiInputs[0].messages[0].content;
    assert.ok(sysPrompt.includes('Hardtekk') && sysPrompt.includes('Techno'), 'AI prompt lists the expanded allowed genres');
    assert.ok(aiInputs[0].messages[1].content.includes('Hardtekk') && aiInputs[0].messages[1].content.includes('Electronic'), 'detected genres passed to AI');
  } finally {
    mock.restore();
  }
});

test('caption hashtags allow #trend plus 7 genre tags (8 total)', () => {
  const line = W.buildGenreHashtags(['Phonk', 'Funk', 'Electronic', 'Rock', 'Pop', 'Rap', 'Hip-Hop', 'Lofi']);
  const parts = line.split(' ¦ ');
  assert.equal(parts.length, 8, '8 hashtags total: ' + line);
  assert.equal(parts[0], '#trend');
  assert.equal(parts[1], '#phonk');
  assert.equal(parts[7], '#hip_hop');
  assert.equal(new Set(parts).size, 8);
  assert.ok(!line.includes('#lofi'), '8th genre dropped beyond the 7-genre cap: ' + line);

  assert.equal(W.buildGenreHashtags(['Hardtekk', 'Electronic']), '#trend ¦ #hardtekk ¦ #electronic');
  assert.equal(W.buildGenreHashtags([]), '#trend');
});

test('Workers AI genre response is parsed defensively (string/array/object), uses 80 max_tokens, and logs diagnostics on unusable replies', async () => {
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    const runWith = async (ret) => W.askWorkersAiForGenres({ artist: 'DJ SENSX', title: 'Night' }, {
      env: { AI: { async run() { return ret; } } }
    });
    assert.deepEqual(await runWith({ response: 'Hardtekk, Techno, Hardstyle' }), ['Hardtekk', 'Techno', 'Hardstyle']);
    assert.deepEqual(await runWith('Dubstep, EDM'), ['Dubstep', 'EDM']);
    assert.deepEqual(await runWith([{ response: 'House, Trance' }]), ['House', 'Trance']);
    assert.deepEqual(await runWith({ response: { response: 'Deep House, Chill' } }), ['Deep House', 'Chill']);
    assert.deepEqual(await runWith({ response: 'Sped Up, Slowed, Edit, Mix' }), [], 'modifier-only reply yields no genre');

    let inputs = [];
    const env = { AI: { async run(model, input) { inputs.push(input); return { response: 'Hardtekk' }; } } };
    await W.askWorkersAiForGenres({ artist: 'A', title: 'B' }, { env });
    assert.equal(inputs[0].max_tokens, 80);

    warns.length = 0;
    const empty = await runWith({ response: '' });
    assert.deepEqual(empty, []);
    assert.ok(warns.some((w) => w.includes('DJ SENSX') && w.includes('Night') && w.includes('keptCount') && w.includes('rawSnippet')), 'empty reply logs artist/title/keptCount/rawSnippet: ' + warns.join(' || '));

    warns.length = 0;
    const weird = await runWith({ response: '<weird>' });
    assert.deepEqual(weird, []);
    assert.ok(warns.some((w) => w.includes('DJ SENSX') && w.includes('<weird>') && w.includes('"keptCount":0')), 'unparseable reply logs raw snippet and kept count: ' + warns.join(' || '));

    warns.length = 0;
    const good = await runWith({ response: 'Hardtekk, Techno, House, EDM' });
    assert.equal(good.length, 4);
    assert.equal(warns.filter((w) => w.includes('Workers AI genre response')).length, 0, 'no diagnostic warning for a full valid reply');
  } finally {
    console.warn = origWarn;
  }
});

test('Intern-AI provider supplies valid genres, keeps verified first, and skips Workers AI', async () => {
  W.resetInternAiCooldown();
  const internCalls = [];
  const workersAiCalls = [];
  const mock = installFetch((u, body, init) => {
    if (u.includes('discovery-api.intern-ai.org.cn/v1/chat/completions')) {
      internCalls.push({ url: u, body, headers: init && init.headers });
      return jsonResponse({ choices: [{ message: { role: 'assistant', content: 'Electronic, Rock, Lofi' } }] });
    }
    return jsonResponse({ ok: false }, 404);
  });
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    const env = {
      INTERN_AI_API_KEY: 'dummy-key-for-tests',
      AI: { async run(model, input) { workersAiCalls.push({ model, input }); return { response: 'Jazz, Blues, Funk' }; } },
    };
    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env, C: {}, extraTags: ['Pop'] });
    assert.equal(res.usedAI, true);
    assert.deepEqual(res.genres, ['Pop', 'Electronic', 'Rock', 'Lofi'], 'verified first, then Intern-AI genres');
    assert.equal(res.genres.length, 4);
    assert.ok(res.genres.every((g) => W.ALLOWED_GENRES.includes(g)), 'only ALLOWED_GENRES returned');
    assert.equal(internCalls.length, 1, 'one Intern-AI request');
    assert.ok(internCalls[0].url.endsWith('/v1/chat/completions'));
    assert.equal(internCalls[0].body.model, 'deepseek-v4.1-flash-1214');
    assert.equal(internCalls[0].body.temperature, 0.1);
    assert.equal(internCalls[0].body.max_tokens, 500);
    const auth = (internCalls[0].headers && (internCalls[0].headers.Authorization || internCalls[0].headers.authorization)) || '';
    assert.equal(auth, 'Bearer dummy-key-for-tests');
    const ua = (internCalls[0].headers && (internCalls[0].headers['User-Agent'] || internCalls[0].headers['user-agent'])) || '';
    assert.equal(ua, 'GroveMusicBot/1.0');
    assert.equal(workersAiCalls.length, 0, 'Workers AI skipped when Intern-AI fills the target');
    assert.equal(warns.filter((w) => w.includes('Intern-AI')).length, 0, 'no Intern-AI warning on a valid reply');

    // Triggering works with INTERN_AI_API_KEY alone (no Workers AI binding present).
    const solo = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
      env: { INTERN_AI_API_KEY: 'dummy-key-for-tests' }, C: {}, extraTags: ['Pop']
    });
    assert.equal(solo.usedAI, true);
    assert.deepEqual(solo.genres, ['Pop', 'Electronic', 'Rock', 'Lofi']);
    assert.equal(internCalls.length, 2);
    assert.equal(workersAiCalls.length, 0);
  } finally {
    console.warn = origWarn;
    mock.restore();
    W.resetInternAiCooldown();
  }
});

test('zro.moonmath.ai reasoning model gets User-Agent, max_tokens >= 500, and deepseek-v4.1-flash default', async () => {
  W.resetInternAiCooldown();
  const internCalls = [];
  const mock = installFetch((u, body, init) => {
    if (u.includes('zro.moonmath.ai/v1/chat/completions')) {
      internCalls.push({ url: u, body, headers: init && init.headers });
      return jsonResponse({ choices: [{ message: { role: 'assistant', content: 'Electronic, Rock, Lofi' } }] });
    }
    return jsonResponse({ ok: false }, 404);
  });
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    const env = {
      INTERN_AI_API_KEY: 'dummy-key-for-tests',
      INTERN_AI_BASE_URL: 'https://zro.moonmath.ai/v1',
    };
    const cfg = W.getInternAiConfig(env);
    assert.deepEqual(cfg.models, ['deepseek-v4.1-flash', 'deepseek-v4-flash-0731', 'auto'], 'zro model list deduped in order');

    const res = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env, C: {}, extraTags: ['Pop'] });
    assert.equal(res.usedAI, true);
    assert.deepEqual(res.genres, ['Pop', 'Electronic', 'Rock', 'Lofi']);
    assert.equal(internCalls.length, 1, 'one zro request');
    assert.ok(internCalls[0].url === 'https://zro.moonmath.ai/v1/chat/completions', 'hits zro endpoint: ' + internCalls[0].url);
    assert.equal(internCalls[0].body.model, 'deepseek-v4.1-flash', 'default model for zro');
    assert.ok(internCalls[0].body.max_tokens >= 500, 'max_tokens leaves room for reasoning tokens: ' + internCalls[0].body.max_tokens);
    const ua = internCalls[0].headers && (internCalls[0].headers['User-Agent'] || internCalls[0].headers['user-agent']);
    assert.equal(ua, 'GroveMusicBot/1.0', 'User-Agent avoids Cloudflare 403');
    assert.equal(warns.filter((w) => w.includes('Intern-AI')).length, 0, 'no Intern-AI warning on a valid reply');
  } finally {
    console.warn = origWarn;
    mock.restore();
    W.resetInternAiCooldown();
  }
});

test('Intern-AI 429 quota_exceeded engages cooldown and falls back cleanly to Workers AI', async () => {
  W.resetInternAiCooldown();
  const internCalls = [];
  const workersAiCalls = [];
  const mock = installFetch((u, body) => {
    if (u.includes('discovery-api.intern-ai.org.cn/v1/chat/completions')) {
      internCalls.push({ url: u, body });
      return jsonResponse({ error: { code: 'quota_exceeded', message: 'quota exceeded' } }, 429);
    }
    return jsonResponse({ ok: false }, 404);
  });
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    const env = {
      INTERN_AI_API_KEY: 'dummy-key-for-tests',
      AI: { async run(model, input) { workersAiCalls.push({ model, input }); return { response: 'Electronic, Rock, Lofi' }; } },
    };
    const first = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env, C: {}, extraTags: ['Pop'] });
    assert.equal(internCalls.length, 1, 'primary Intern-AI request attempted once');
    assert.equal(first.usedAI, true);
    assert.deepEqual(first.genres, ['Pop', 'Electronic', 'Rock', 'Lofi']);
    assert.equal(workersAiCalls.length, 1, 'Workers AI filled in immediately on the same call');
    const cooldownUntil = W.getInternAiCooldown(W.INTERN_AI_DEFAULT_BASE_URL);
    assert.ok(cooldownUntil > Date.now(), 'cooldown recorded for the default base URL');
    assert.ok(cooldownUntil <= Date.now() + W.INTERN_AI_QUOTA_COOLDOWN_MS + 1000, 'cooldown is ~5 minutes');
    assert.ok(warns.some((w) => w.includes('Intern-AI') && w.includes('429') && w.includes('quota_exceeded')), 'cooldown warning logs status and quota code: ' + warns.join(' || '));

    const second = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', { env, C: {}, extraTags: ['Pop'] });
    assert.equal(internCalls.length, 1, 'subsequent call skips the exhausted endpoint during cooldown');
    assert.equal(workersAiCalls.length, 2, 'subsequent call goes straight to Workers AI');
    assert.deepEqual(second.genres, ['Pop', 'Electronic', 'Rock', 'Lofi']);

    // Auth failures cool down longer (10 minutes).
    W.resetInternAiCooldown();
    const authMock = installFetch((u) => {
      if (u.includes('discovery-api.intern-ai.org.cn/v1/chat/completions')) {
        return jsonResponse({ error: { code: 'invalid_api_key' } }, 401);
      }
      return jsonResponse({ ok: false }, 404);
    });
    try {
      const authRes = await W.collectGenreSignals('Neutral Singer', 'Quiet Night', {
        env: { INTERN_AI_API_KEY: 'dummy-bad-key-for-tests' }, C: {}, extraTags: ['Pop']
      });
      assert.equal(authRes.usedAI, false, 'no fake genres when both providers fail');
      const until = W.getInternAiCooldown(W.INTERN_AI_DEFAULT_BASE_URL);
      assert.ok(until > Date.now() + W.INTERN_AI_QUOTA_COOLDOWN_MS, '401 cooldown is longer than quota cooldown');
    } finally {
      authMock.restore();
    }
  } finally {
    console.warn = origWarn;
    mock.restore();
    W.resetInternAiCooldown();
  }
});

test('fetchLastfmGenreSignals sends a User-Agent header and logs one warning on HTTP 403 without failing', async () => {
  const urls = [];
  const headers = [];
  const mock = installFetch((u, body, init) => {
    urls.push(u);
    headers.push(init && init.headers);
    return jsonResponse({ error: 9, message: 'HTTP 403' }, 403);
  });
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...args) => warns.push(args.map(String).join(' '));
  try {
    const res = await W.fetchLastfmGenreSignals('DJ SENSX', 'Night', { LASTFM: 'key' });
    assert.deepEqual(res.tags, []);
    assert.equal(urls.length, 2, 'tries track tags then artist tags');
    for (const h of headers) {
      assert.equal((h && (h['User-Agent'] || h['user-agent'])) || '', 'GroveMusicBot/1.0', 'standard User-Agent sent');
    }
    assert.equal(warns.filter((w) => /403/.test(w)).length, 1, 'single clean 403 warning per call: ' + warns.join(' || '));
  } finally {
    console.warn = origWarn;
    mock.restore();
  }
});
