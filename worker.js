// Grove Music Bot — v5.5 "Violet Ultra"
// Complete In-App Engine: Synced Lyrics, Rhythm Game, Seamless Player & Native UX
// ============================================================================
const CHANNEL_ID='@Grove_street_music', CHANNEL_USERNAME='Grove_street_music', BOT_USERNAME='grovemusicbot';
const ADMIN_IDS=[1113439693,8480671643], APIFY_ACTOR='dev00~shazam-song-recognition-api', MINI_APP_SHORT='app';
const FALLBACK={BOT_TOKEN:'9217210312:AAFuYZnO86Ff2pflcZFj2bLmnVYER6pEts',LASTFM_API_KEY:'dd92931d2d4addeffe6c5cd1242deacb',SPOTIFY_CLIENT_ID:'f261b32eabd24fc6a0e6fde9d94a1c47',SPOTIFY_CLIENT_SECRET:'80702d7f63e54d4cbe58dfe6e76143c7',APIFY_TOKENS:['apify_api_nQPs7Lb7mrC9yCZjbA9Hm6xxpMTegE2oQgQU']};
const cfg=e=>({BOT_TOKEN:(e&&e.BOT_TOKEN)||FALLBACK.BOT_TOKEN,LASTFM:(e&&e.LASTFM_API_KEY)||FALLBACK.LASTFM_API_KEY,SP_ID:(e&&e.SPOTIFY_CLIENT_ID)||FALLBACK.SPOTIFY_CLIENT_ID,SP_SEC:(e&&e.SPOTIFY_CLIENT_SECRET)||FALLBACK.SPOTIFY_CLIENT_SECRET,APIFY:(e&&e.APIFY_TOKENS)?String(e.APIFY_TOKENS).split(',').map(s=>s.trim()).filter(Boolean):FALLBACK.APIFY});
const APP_URL=o=>o+'/app', MINI_LINK='https://t.me/'+BOT_USERNAME+'/'+MINI_APP_SHORT;

const T={fa:{welcome:'👋 به ربات موسیقی Grove خوش آمدید!\n\n🎧 ',welcome_sub:'از دکمه‌های زیر استفاده کنید:',lang_changed:'✅ زبان فارسی',language_prompt:'🌐 زبان را انتخاب کنید:',join_req:'⚠️ ابتدا عضو کانال شوید.',join_btn:'📢 عضویت در کانال',check_join:'✅ تأیید',joined:'✅ تأیید شد!',not_joined:'❌ عضو نشده‌اید!',search_btn:'🔍 جستجو',search_prompt:'🔍 نام آهنگ را بفرستید:',no_results:'❌ یافت نشد.',results:'🔍 نتایج: ',cancel:'❌ لغو',link_btn:'🎵 مشاهده در کانال',sent:'✅ ارسال شد!',post_channel:'📤 ارسال به کانال',send_now:'🚀 فوری',m15:'⏰ ۱۵ دقیقه',m30:'⏰ ۳۰ دقیقه',h1:'⏰ ۱ ساعت',h2:'⏰ ۲ ساعت',imported:'✅ اضافه شد',import_prompt:'📥 حالت ایمپورت فعال شد. آهنگ بفرستید و در آخر /done بزنید.',import_done:'✅ تمام شد.',other_versions:'🎵 سایر نسخه‌ها',add_version:'➕ افزودن نسخه',del_versions:'🗑 حذف',select_version:'🎵 نسخه را انتخاب کنید:',no_versions:'❌ نسخه دیگری نیست.',done:'✅ اتمام',cancel_op:'❌ لغو',close:'🔙 بستن',del_title:'🗑 حذف کن: ',all_del:'🗑 همه حذف شدند',del_prefix:'❌ ',ver_recv:'✅ نسخه دریافت شد. فایل بعدی:',send_files:'📥 فایل‌های دیگر را بفرستید.',now_playing:'🎶 Now Playing',artist:'👤 Artist:',title:'🎵 Title:',released:'📅 Released:',lyrics:'📜 Lyrics:',genres:'🎼 Genres:',album_label:'💿 Album:',join_us:'عضویت',myid:'🆔 آیدی:',rec_error:'⚠️ خطا:',not_found:'❌ شناسایی نشد.',bulkfix:'📦 حالت تعمیر لینک فعال شد.\n\nپست‌های کانال را فوروارد کنید.\nبرای پایان /done بزنید.',bulkfix_done:'✅ حالت تعمیر لینک بسته شد.',link_added:'✅ لینک ثبت شد.',bulkfix_updated:'✅ آپدیت شد',bulkfix_notfound:'⚠️ در دیتابیس پیدا نشد:',invalid_link:'❌ لینک نامعتبر.',not_found_name:'❌ پیدا نشد: ',db_status:'🗄 وضعیت دیتابیس',usage_setmsg:'📝用法:\n/setmsg <rowid> <msg_id>',usage_addlink:'📝用法:\n/addlink <link> <song name>',usage_setgenre:'📝 روش استفاده:\n/setgenre <song name> | <genre>\nیا /setgenre #12 | Phonk',must_be_numbers:'❌ اعداد باید معتبر باشند.',row_not_found:'❌ ردیف پیدا نشد: ',updated:'✅ آپدیت شد:',no_rows:'❌ ردیفی یافت نشد: ',dedupe_start:'🔄 اصلاح تکراری‌ها...',dedupe_done:'✅ اصلاح تکراری تمام شد.',stats_title:'📊 آمار',stats_total:'کل آهنگ‌ها:',stats_linked:'دارای لینک:',stats_missing:'فاقد لینک:',stats_top:'برترین خواننده‌ها:',random_empty:'❌ آهنگی در دیتابیس نیست.',purge_start:'🧹 پاکسازی...',purge_done:'✅ پاکسازی تمام شد!',video_received:'🎬 ویدیو دریافت شد. لینک پست کانال را بفرستید.',song_not_found_db:'❌ آهنگ در دیتابیس پیدا نشد.',invalid_link_format:'❌ فرمت لینک اشتباه است.',app_btn:'🟣 باز کردن مینی‌اپ',only_private:'⚠️ فقط در چت خصوصی.',player_prompt:'🎧 برای اجرای پلیر و دسترسی به آهنگ‌ها و بازی ریتمیک، روی دکمه زیر بزنید:'},
en:{welcome:'👋 Welcome to Grove Music Bot!\n\n🎧 ',welcome_sub:'Use the buttons below:',lang_changed:'✅ English',language_prompt:'🌐 Select your language:',join_req:'⚠️ Join the channel first.',join_btn:'📢 Join Channel',check_join:'✅ Check',joined:'✅ Confirmed!',not_joined:'❌ Not joined!',search_btn:'🔍 Search',search_prompt:'🔍 Send song name:',no_results:'❌ Not found.',results:'🔍 Results: ',cancel:'❌ Cancel',link_btn:'🎵 View in Channel',sent:'✅ Sent!',post_channel:'📤 Post to Channel',send_now:'🚀 Now',m15:'⏰ 15 min',m30:'⏰ 30 min',h1:'⏰ 1 hour',h2:'⏰ 2 hours',imported:'✅ Added',import_prompt:'📥 Import mode. Send /done when finished.',import_done:'✅ Done.',other_versions:'🎵 Other Versions',add_version:'➕ Add Version',del_versions:'🗑 Delete',select_version:'🎵 Select version:',no_versions:'❌ No other versions.',done:'✅ Done',cancel_op:'❌ Cancel',close:'🔙 Close',del_title:'🗑 Delete: ',all_del:'🗑 All deleted',del_prefix:'❌ ',ver_recv:'✅ Version received. Next file:',send_files:'📥 Send more files.',now_playing:'🎶 Now Playing',artist:'👤 Artist:',title:'🎵 Title:',released:'📅 Released:',lyrics:'📜 Lyrics:',genres:'🎼 Genres:',album_label:'💿 Album:',join_us:'Join',myid:'🆔 ID:',rec_error:'⚠️ Error:',not_found:'❌ Not recognized.',bulkfix:'📦 Link Fix Mode.\n\nForward channel posts here.\nSend /done when finished.',bulkfix_done:'✅ Link Fix Mode closed.',link_added:'✅ Link added.',bulkfix_updated:'✅ Updated',bulkfix_notfound:'⚠️ Not found in DB:',invalid_link:'❌ Invalid link.',not_found_name:'❌ Not found: ',db_status:'🗄 DB Status',usage_setmsg:'📝 Usage:\n/setmsg <rowid> <msg_id>',usage_addlink:'📝 Usage:\n/addlink <link> <song name>',usage_setgenre:'📝 Usage:\n/setgenre <song name> | <genre>',must_be_numbers:'❌ Numbers must be valid.',row_not_found:'❌ Row not found: ',updated:'✅ Updated:',no_rows:'❌ No rows matching: ',dedupe_start:'🔄 Fixing duplicates...',dedupe_done:'✅ Dedupe completed.',stats_title:'📊 Statistics',stats_total:'Total songs:',stats_linked:'With link:',stats_missing:'Missing link:',stats_top:'Top artists:',random_empty:'❌ No songs in DB.',purge_start:'🧹 Cleaning...',purge_done:'✅ Purge complete!',video_received:'🎬 Video received. Send the channel post link.',song_not_found_db:'❌ Song not found in DB.',invalid_link_format:'❌ Invalid link format.',app_btn:'🟣 Open Mini App',only_private:'⚠️ Private chat only.',player_prompt:'🎧 Tap below to launch the Mini App player and rhythm game:'},
ru:{welcome:'👋 Добро пожаловать в Grove Music Bot!\n\n🎧 ',welcome_sub:'Используйте кнопки:',lang_changed:'✅ Русский',language_prompt:'🌐 Выберите язык:',join_req:'⚠️ Подпишитесь на канал.',join_btn:'📢 Подписаться',check_join:'✅ Проверить',joined:'✅ Подтверждено!',not_joined:'❌ Не подписаны!',search_btn:'🔍 Поиск',search_prompt:'🔍 Отправьте название:',no_results:'❌ Не найдено.',results:'🔍 Результаты: ',cancel:'❌ Отмена',link_btn:'🎵 Посмотреть',sent:'✅ Отправлено!',post_channel:'📤 Пост в канал',send_now:'🚀 Сейчас',m15:'⏰ 15 мин',m30:'⏰ 30 мин',h1:'⏰ 1 час',h2:'⏰ 2 часа',imported:'✅ Добавлено',import_prompt:'📥 Режим импорта. /done для завершения.',import_done:'✅ Готово.',other_versions:'🎵 Другие версии',add_version:'➕ Добавить',del_versions:'🗑 Удалить',select_version:'🎵 Выберите:',no_versions:'❌ Нет версий.',done:'✅ Готово',cancel_op:'❌ Отмена',close:'🔙 Закрыть',del_title:'🗑 Удалить: ',all_del:'🗑 Всё удалено',del_prefix:'❌ ',ver_recv:'✅ Версия получена.',send_files:'📥 Файлы:',now_playing:'🎶 Now Playing',artist:'👤 Artist:',title:'🎵 Title:',released:'📅 Released:',lyrics:'📜 Lyrics:',genres:'🎼 Genres:',album_label:'💿 Album:',join_us:'Подписаться',myid:'🆔 ID:',rec_error:'⚠️ Ошибка:',not_found:'❌ Не распознано.',bulkfix:'📦 Режим ссылок.\n\nПересылайте посты.\n/done для завершения.',bulkfix_done:'✅ Закрыто.',link_added:'✅ Ссылка добавлена.',bulkfix_updated:'✅ Обновлено',bulkfix_notfound:'⚠️ Не найдено:',invalid_link:'❌ Неверная ссылка.',not_found_name:'❌ Не найдено: ',db_status:'🗄 Статус БД',usage_setmsg:'📝 /setmsg <rowid> <msg_id>',usage_addlink:'📝 /addlink <link> <song>',usage_setgenre:'📝 /setgenre <song> | <genre>',must_be_numbers:'❌ Числа неверны.',row_not_found:'❌ Строка не найдена: ',updated:'✅ Обновлено:',no_rows:'❌ Нет строк: ',dedupe_start:'🔄 Исправление...',dedupe_done:'✅ Готово.',stats_title:'📊 Статистика',stats_total:'Всего:',stats_linked:'Со ссылкой:',stats_missing:'Без ссылки:',stats_top:'Топ:',random_empty:'❌ Нет треков.',purge_start:'🧹 Очистка...',purge_done:'✅ Готово!',video_received:'🎬 Видео получено. Отправьте ссылку.',song_not_found_db:'❌ Трек не найден.',invalid_link_format:'❌ Неверный формат.',app_btn:'🟣 Открыть мини-апп',only_private:'⚠️ Только личный чат.',player_prompt:'🎧 Нажмите ниже, чтобы открыть плеер и игру:'},
ar:{welcome:'👋 مرحباً بك في Grove Music Bot!\n\n🎧 ',welcome_sub:'استخدم الأزرار:',lang_changed:'✅ العربية',language_prompt:'🌐 اختر اللغة:',join_req:'⚠️ انضم للقناة.',join_btn:'📢 انضم',check_join:'✅ تحقق',joined:'✅ تم!',not_joined:'❌ لم تنضم!',search_btn:'🔍 بحث',search_prompt:'🔍 أرسل الاسم:',no_results:'❌ لا يوجد.',results:'🔍 النتائج: ',cancel:'❌ إلغاء',link_btn:'🎵 عرض',sent:'✅ تم الإرسال!',post_channel:'📤 نشر',send_now:'🚀 الآن',m15:'⏰ 15 د',m30:'⏰ 30 د',h1:'⏰ ساعة',h2:'⏰ ساعتان',imported:'✅ تمت الإضافة',import_prompt:'📥 وضع الاستيراد. /done للإنهاء.',import_done:'✅ تم.',other_versions:'🎵 نسخ أخرى',add_version:'➕ إضافة',del_versions:'🗑 حذف',select_version:'🎵 اختر:',no_versions:'❌ لا نسخ.',done:'✅ تم',cancel_op:'❌ إلغاء',close:'🔙 إغلاق',del_title:'🗑 حذف: ',all_del:'🗑 حُذف الكل',del_prefix:'❌ ',ver_recv:'✅ تم الاستلام.',send_files:'📥 المزيد:',now_playing:'🎶 Now Playing',artist:'👤 Artist:',title:'🎵 Title:',released:'📅 Released:',lyrics:'📜 Lyrics:',genres:'🎼 Genres:',album_label:'💿 Album:',join_us:'انضم',myid:'🆔 ID:',rec_error:'⚠️ خطأ:',not_found:'❌ لم يتم التعرف.',bulkfix:'📦 وضع الروابط.\n\nأعد توجيه المنشورات.\n/done للإنهاء.',bulkfix_done:'✅ تم الإغلاق.',link_added:'✅ تمت الإضافة.',bulkfix_updated:'✅ تم التحديث',bulkfix_notfound:'⚠️ غير موجود:',invalid_link:'❌ رابط غير صالح.',not_found_name:'❌ غير موجود: ',db_status:'🗄 حالة القاعدة',usage_setmsg:'📝 /setmsg <rowid> <msg_id>',usage_addlink:'📝 /addlink <link> <song>',usage_setgenre:'📝 /setgenre <song> | <genre>',must_be_numbers:'❌ أرقام غير صالحة.',row_not_found:'❌ الصف غير موجود: ',updated:'✅ تم التحديث:',no_rows:'❌ لا صفوف: ',dedupe_start:'🔄 إصلاح...',dedupe_done:'✅ تم.',stats_title:'📊 إحصائيات',stats_total:'الإجمالي:',stats_linked:'بروابط:',stats_missing:'بدون:',stats_top:'الأبرز:',random_empty:'❌ لا أغاني.',purge_start:'🧹 تنظيف...',purge_done:'✅ تم!',video_received:'🎬 تم استلام الفيديو. أرسل الرابط.',song_not_found_db:'❌ الأغنية غير موجودة.',invalid_link_format:'❌ تنسيق غير صالح.',app_btn:'🟣 فتح التطبيق',only_private:'⚠️ خاص فقط.',player_prompt:'🎧 اضغط أدناه لفتح المشغل ولعبة الإيقاع:'}};

function escapeHtml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
const buildChannelLink=id=>'https://t.me/'+CHANNEL_USERNAME+'/'+id;
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function tgApi(m,p,env){const r=await fetch('https://api.telegram.org/bot'+cfg(env).BOT_TOKEN+'/'+m,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});const d=await r.json();if(!d.ok)throw new Error(d.description||m+' failed');return d;}
async function tgApiForm(m,fields,fileField,blob,filename,env){const f=new FormData();for(const[k,v]of Object.entries(fields))f.append(k,String(v));f.append(fileField,blob,filename);const r=await fetch('https://api.telegram.org/bot'+cfg(env).BOT_TOKEN+'/'+m,{method:'POST',body:f});const d=await r.json();if(!d.ok)throw new Error(d.description||m+' failed');return d;}
const btn=(text,extra={},style='primary')=>Object.assign({text,style},extra);
function sanitizeKeyboard(kb,isChannel){const out=[];for(const row of (kb&&kb.inline_keyboard)||[]){const r=[];for(const b of row){if(!b||!b.text)continue;const c={text:b.text};if(b.url)c.url=b.url;else if(b.callback_data)c.callback_data=b.callback_data;else if(b.web_app){if(isChannel)c.url=MINI_LINK;else c.web_app=b.web_app;}else continue;if(['primary','danger','success'].includes(b.style))c.style=b.style;r.push(c);}if(r.length)out.push(r);}return{inline_keyboard:out};}
function channelKeyboard(appUrl,songKey,hasVersions){const kb=[[btn('📢 Join',{url:'https://t.me/'+CHANNEL_USERNAME},'success'),btn('🟣 Mini App',{url:MINI_LINK},'primary')]];if(hasVersions&&songKey)kb.push([btn(T.en.other_versions,{url:'https://t.me/'+BOT_USERNAME+'?start=ver_'+songKey},'success')]);return sanitizeKeyboard({inline_keyboard:kb},true);}
let schemaPromise=null;
function ensureSchema(env){if(!schemaPromise)schemaPromise=(async()=>{const q=["CREATE TABLE IF NOT EXISTS songs(file_id TEXT PRIMARY KEY,title TEXT,artist TEXT,channel_msg_id INTEGER,album TEXT,genre TEXT,artwork_url TEXT)","CREATE TABLE IF NOT EXISTS versions(version_id TEXT PRIMARY KEY,song_key TEXT,label TEXT,file_id TEXT)","CREATE TABLE IF NOT EXISTS user_states(chat_id INTEGER PRIMARY KEY,lang TEXT DEFAULT 'fa',state_type TEXT,payload TEXT)","CREATE TABLE IF NOT EXISTS pending_posts(post_id TEXT PRIMARY KEY,data TEXT)","CREATE TABLE IF NOT EXISTS schedules(id INTEGER PRIMARY KEY AUTOINCREMENT,post_id TEXT,target_time INTEGER,data TEXT)","CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)","CREATE TABLE IF NOT EXISTS autogenre_jobs(song_rowid INTEGER PRIMARY KEY,status TEXT DEFAULT 'done',attempts INTEGER DEFAULT 0,last_error TEXT,updated_at TEXT)"];for(const s of q){try{await env.MY_DB.prepare(s).run();}catch(e){}}try{await env.MY_DB.prepare('ALTER TABLE songs ADD COLUMN artwork_url TEXT').run();}catch(e){}})();return schemaPromise;}
const getUserLang=async(id,env)=>{const r=await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(id).first();return(r&&r.lang)||'fa';};
const setUserLang=async(id,l,env)=>env.MY_DB.prepare("INSERT INTO user_states(chat_id,lang) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET lang=excluded.lang").bind(id,l).run();
const getState=(id,env)=>env.MY_DB.prepare('SELECT state_type,payload FROM user_states WHERE chat_id=?').bind(id).first();
const setState=(id,t,p,env)=>env.MY_DB.prepare('INSERT INTO user_states(chat_id,state_type,payload) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET state_type=excluded.state_type,payload=excluded.payload').bind(id,t,p||'').run();
const clearState=(id,env)=>env.MY_DB.prepare('DELETE FROM user_states WHERE chat_id=?').bind(id).run();
function getSongKey(a,t){const s=(a+' '+t).toLowerCase().trim();let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 's'+(h2>>>0).toString(36)+(h1>>>0).toString(36);}
const checkMembership=async(id,env)=>{try{const r=await tgApi('getChatMember',{chat_id:CHANNEL_ID,user_id:id},env);return['creator','administrator','member'].includes(r.result.status);}catch(e){return false;}};
async function saveSongToIndex(fileId,title,artist,msgId,env,album,genre,artwork){const ex=await env.MY_DB.prepare('SELECT channel_msg_id,album,genre,artwork_url FROM songs WHERE file_id=?').bind(fileId).first();const al=(album&&String(album).trim())||((ex&&ex.album)||'');let g=(genre&&String(genre).trim())||((ex&&ex.genre)||'');if(!g||g==='Other'){const v=(artist+' '+title).toLowerCase();g=/phonk|drift/.test(v)?'Phonk':/funk|\bmc |\bdj |baile/.test(v)?'Funk':/pop/.test(v)?'Pop':/rock/.test(v)?'Rock':/rap|hip|trap/.test(v)?'Hip-Hop':/remix|edm|electro|house/.test(v)?'Electronic':'Other';}const art=artwork||((ex&&ex.artwork_url)||'');if(ex){const m=(msgId&&msgId>0)?msgId:ex.channel_msg_id;await env.MY_DB.prepare('UPDATE songs SET title=?,artist=?,channel_msg_id=?,album=?,genre=?,artwork_url=? WHERE file_id=?').bind(title,artist,m,al,g,art,fileId).run();}else{await env.MY_DB.prepare('INSERT INTO songs(file_id,title,artist,channel_msg_id,album,genre,artwork_url) VALUES(?,?,?,?,?,?,?)').bind(fileId,title,artist,msgId||null,al,g,art).run();}}
async function fetchImageBlob(url){if(!url||!/^https?:\/\//i.test(url))return null;try{const r=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{'User-Agent':'Mozilla/5.0',Accept:'image/*'}});if(!r.ok)return null;const ct=r.headers.get('content-type')||'';if(!ct.startsWith('image/'))return null;const b=await r.arrayBuffer();if(b.byteLength<500||b.byteLength>8e6)return null;return new Blob([b],{type:ct});}catch(e){return null;}}
async function findArtworkFallback(a,t){try{const r=await fetch('https://itunes.apple.com/search?term='+encodeURIComponent(a+' '+t)+'&entity=song&limit=1',{signal:AbortSignal.timeout(5000)});const d=await r.json();if(d.results&&d.results[0]&&d.results[0].artworkUrl100)return d.results[0].artworkUrl100.replace('100x100bb','600x600bb');}catch(e){}try{const r=await fetch('https://api.deezer.com/search?q='+encodeURIComponent(a+' '+t),{signal:AbortSignal.timeout(5000)});const d=await r.json();if(d.data&&d.data[0]&&d.data[0].album&&d.data[0].album.cover_xl)return d.data[0].album.cover_xl;}catch(e){}return null;}
async function sendCoverPhoto(chatId,a,t,artUrl,caption,env){const fb=await findArtworkFallback(a,t);const ph='https://placehold.co/600x600/171026/e879f9/png?text='+encodeURIComponent(String(t||'Grove').slice(0,40));for(const u of[artUrl,fb,ph].filter(Boolean)){const b=await fetchImageBlob(u);if(!b)continue;try{const r=await tgApiForm('sendPhoto',{chat_id:String(chatId),caption,parse_mode:'HTML'},'photo',b,'cover.jpg',env);return r.result.message_id;}catch(e){}}try{const r=await tgApi('sendMessage',{chat_id:chatId,text:caption,parse_mode:'HTML'},env);return r.result.message_id;}catch(e){return null;}}
function welcomeKeyboard(lang,origin){const t=T[lang]||T.fa;return sanitizeKeyboard({inline_keyboard:[[btn(t.search_btn,{callback_data:'start_search'},'primary'),btn('🎲 '+(lang==='fa'?'تصادفی':lang==='ru'?'Случайный':lang==='ar'?'عشوائي':'Random'),{callback_data:'welcome_random'},'success')],[btn(t.app_btn,{web_app:{url:APP_URL(origin)}},'primary')],[btn('🌐 '+(lang==='fa'?'زبان':lang==='ru'?'Язык':lang==='ar'?'اللغة':'Language'),{callback_data:'welcome_lang'},'primary')]]},false);}
async function sendWelcome(chatId,env,origin){const l=await getUserLang(chatId,env);const t=T[l]||T.fa;await tgApi('sendMessage',{chat_id:chatId,text:t.welcome+t.welcome_sub+'\n\n🎧 '+CHANNEL_ID,parse_mode:'HTML',reply_markup:welcomeKeyboard(l,origin)},env);}
const sendForceJoin=async(id,env)=>{const t=T[await getUserLang(id,env)];await tgApi('sendMessage',{chat_id:id,text:t.join_req,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:[[btn(t.join_btn,{url:'https://t.me/'+CHANNEL_USERNAME},'primary')],[btn(t.check_join,{callback_data:'check_join'},'success')]]},false)},env);};
const sendLanguageMenu=async(id,env)=>tgApi('sendMessage',{chat_id:id,text:(T[await getUserLang(id,env)]||T.fa).language_prompt,reply_markup:sanitizeKeyboard({inline_keyboard:[[{text:'🇮🇷 فارسی',callback_data:'setlang_fa'},{text:'🇬🇧 English',callback_data:'setlang_en'}],[{text:'🇷 Русский',callback_data:'setlang_ru'},{text:'🇸🇦 العربية',callback_data:'setlang_ar'}]]},false)},env);
async function performSearch(chatId,q,env,t){const s=String(q||'').slice(0,50).toLowerCase().trim();if(!s)return tgApi('sendMessage',{chat_id:chatId,text:t.no_results},env);const{results}=await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 10').bind(s,s).all();if(!results||!results.length)return tgApi('sendMessage',{chat_id:chatId,text:t.no_results},env);return tgApi('sendMessage',{chat_id:chatId,text:t.results,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:results.map(r=>[btn('🎵 '+r.artist+' - '+r.title,{callback_data:'find-'+r.id},'primary')])},false)},env);}
async function sendVersionsToUser(chatId,key,env,lang){const t=T[lang]||T.fa;const{results}=await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(key).all();if(results&&results.length)await tgApi('sendMessage',{chat_id:chatId,text:t.select_version,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:results.map(v=>[btn('🎵 '+v.label,{callback_data:'get-'+v.id},'primary')])},false)},env);else await tgApi('sendMessage',{chat_id:chatId,text:t.no_versions},env);}
async function updateOriginalPost(chatId,st,env){if(!st.origAudioMsgId)return;const t=T[await getUserLang(chatId,env)];const r=await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(st.key).first();const hasV=r&&r.c>0;let kb=st.origKeyboard||{inline_keyboard:[]};kb.inline_keyboard=(kb.inline_keyboard||[]).filter(row=>!row.some(b=>(b.callback_data&&/^(addver|manver)-/.test(b.callback_data))||(b.url&&b.url.includes('?start=ver_'+st.key))));if(hasV)kb.inline_keyboard.push([btn(t.other_versions,{url:'https://t.me/'+BOT_USERNAME+'?start=ver_'+st.key},'success')]);kb.inline_keyboard.push([btn(t.add_version,{callback_data:'addver-'+st.key},'primary')]);if(hasV)kb.inline_keyboard.push([btn(t.del_versions,{callback_data:'manver-'+st.key},'danger')]);try{await tgApi('editMessageReplyMarkup',{chat_id:chatId,message_id:st.origAudioMsgId,reply_markup:sanitizeKeyboard(kb,false)},env);}catch(e){}}

// ---------------------------------------------------------------- audio pipe
async function handleAudioMessage(m,origin,env){const chatId=m.chat.id,fileId=m.audio.file_id,t=T[await getUserLang(chatId,env)],tCap=T.en;try{
let artist=m.audio.performer||'Unknown Artist',title=m.audio.title||'Unknown Title',album=m.audio.album||'',releaseDate='',lyrics='',artworkUrl=null,rawGenres=[],song=null,tF=false,aF=false;
if(m.audio.file_name){const fn=m.audio.file_name.replace(/\.(mp3|m4a|ogg|wav|flac|aac)$/i,'');if(title==='Unknown Title'){title=fn;tF=true;}if(artist==='Unknown Artist'&&fn.includes(' - ')){const p=fn.split(' - ');artist=p[0].trim();title=p.slice(1).join(' - ').trim();aF=true;tF=true;}}
artist=artist.replace(/\s+/g,' ').trim();title=title.replace(/\s+/g,' ').trim();album=String(album).replace(/\s+/g,' ').trim();
const dirty=artist;artist=artist.replace(/\s*-\s*Topic/gi,'').replace(/VEVO/gi,'').replace(/\s+/g,' ').trim();const wasDirty=dirty!==artist;
const lc=(artist+' '+title).toLowerCase();if(/phonk|drift|aggrophonck/.test(lc))rawGenres.push('phonk');if(/funk|baile|brazilian/.test(lc)||artist.toLowerCase().startsWith('mc ')||artist.toLowerCase().startsWith('dj '))rawGenres.push('funk');
const reliable=artist!=='Unknown Artist'&&!aF&&title!=='Unknown Title'&&!tF&&!wasDirty;const C=cfg(env);
if(!reliable){const pub=origin+'/audio/'+encodeURIComponent(fileId);let ok=false,ti=0;while(ti<C.APIFY.length&&!ok){try{const r=await fetch('https://api.apify.com/v2/acts/'+APIFY_ACTOR+'/run-sync-get-dataset-items?token='+encodeURIComponent(C.APIFY[ti])+'&timeout=120',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audioUrl:pub}),signal:AbortSignal.timeout(45000)});if(r.ok){const it=await r.json();song=it[0];ok=true;}}catch(e){}if(!ok)ti++;}
if(ok&&song&&song.title){artist=song.artist||song.artist_name||song.subtitle||(song.artists&&song.artists[0]&&song.artists[0].name)||artist;title=song.title||song.name||title;lyrics=song.lyrics||'';artworkUrl=song.albumArt||song.cover||song.image||null;if(song.album)album=song.album;if(Array.isArray(song.genre))rawGenres.push(...song.genre.filter(g=>typeof g==='string'));else if(song.genre)rawGenres.push(song.genre);}else if(artist==='Unknown Artist'||title==='Unknown Title'){return tgApi('sendMessage',{chat_id:chatId,text:t.not_found,reply_to_message_id:m.message_id},env);}}
if(!lyrics.trim()){try{const r=await fetch('https://api.lyrics.ovh/v1/'+encodeURIComponent(artist)+'/'+encodeURIComponent(title),{signal:AbortSignal.timeout(5000)});if(r.ok){const d=await r.json();if(d.lyrics)lyrics=d.lyrics.replace(/\r\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();}}catch(e){}}
if(!artworkUrl||!releaseDate||!album){try{const cr=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Basic '+btoa(C.SP_ID+':'+C.SP_SEC)},body:'grant_type=client_credentials',signal:AbortSignal.timeout(5000)});const td=await cr.json();if(td.access_token){const sr=await fetch('https://api.spotify.com/v1/search?q='+encodeURIComponent(artist+' '+title)+'&type=track&limit=1',{headers:{Authorization:'Bearer '+td.access_token},signal:AbortSignal.timeout(5000)});const sd=await sr.json();const tr=sd.tracks&&sd.tracks.items&&sd.tracks.items[0];if(tr){releaseDate=releaseDate||(tr.album&&tr.album.release_date)||'';artworkUrl=artworkUrl||(tr.album&&tr.album.images&&tr.album.images[0]&&tr.album.images[0].url)||null;album=album||(tr.album&&tr.album.name)||'';const aid=tr.artists&&tr.artists[0]&&tr.artists[0].id;if(aid){const ar=await fetch('https://api.spotify.com/v1/artists/'+aid,{headers:{Authorization:'Bearer '+td.access_token},signal:AbortSignal.timeout(5000)});const ad=await ar.json();if(ad.genres)rawGenres.push(...ad.genres);}}}}catch(e){}}
if(!artworkUrl||!releaseDate||!album){try{const ds=await fetch('https://api.deezer.com/search?q='+encodeURIComponent(artist+' '+title),{signal:AbortSignal.timeout(5000)});const dd=await ds.json();if(dd.data&&dd.data.length){const td=await(await fetch('https://api.deezer.com/track/'+dd.data[0].id,{signal:AbortSignal.timeout(5000)})).json();releaseDate=releaseDate||(td.release_date&&td.release_date!=='0000-00-00'?td.release_date:'');artworkUrl=artworkUrl||(td.album&&td.album.cover_xl)||null;album=album||(td.album&&td.album.title)||'';}}catch(e){}}
if(!artworkUrl||rawGenres.length<6){try{const lf=await fetch('https://ws.audioscrobbler.com/2.0/?method=artist.getTopTags&api_key='+encodeURIComponent(C.LASTFM)+'&artist='+encodeURIComponent(artist)+'&format=json',{signal:AbortSignal.timeout(5000)});const ld=await lf.json();if(ld.toptags&&ld.toptags.tag){let tags=Array.isArray(ld.toptags.tag)?ld.toptags.tag:[ld.toptags.tag];const bad=['seen live','favorites','spotify','female vocalists','male vocalists','awesome','love','beautiful','party','usa','uk','american','british','canadian','album','single','track','songs','youtube','soundcloud','chill','summer','happy','sad','melancholy','greatest hits','best','cover','remix','live','top','favorite','good','cool','amazing','epic','classic','oldies','swag','experimental','underground','indie','00s','80s','90s','10s','2020s'];tags.filter(x=>x.name&&x.name.length>2&&!bad.includes(x.name.toLowerCase())).slice(0,6).forEach(x=>rawGenres.push(x.name));}}catch(e){}}
if(!releaseDate||!artworkUrl||!album){try{const it=await fetch('https://itunes.apple.com/search?term='+encodeURIComponent(artist+' '+title)+'&entity=song&limit=1',{signal:AbortSignal.timeout(5000)});const id=await it.json();const tr=id.results&&id.results[0];if(tr){releaseDate=releaseDate||(tr.releaseDate?tr.releaseDate.split('T')[0]:'');artworkUrl=artworkUrl||(tr.artworkUrl100?tr.artworkUrl100.replace('100x100bb','600x600bb'):null);album=album||tr.collectionName||'';if(tr.primaryGenreName)rawGenres.push(tr.primaryGenreName);}}catch(e){}}
if(!releaseDate)releaseDate='N/A';if(!rawGenres.length&&/[\u0600-\u06FF]/.test(artist+' '+title))rawGenres.push('Persian');
if(env.AI){try{const ai=await env.AI.run('@cf/meta/llama-3-8b-instruct',{messages:[{role:'system',content:'Reply ONLY with 2-4 comma-separated music genres. No explanations.'},{role:'user',content:'Artist: '+artist+', Title: '+title}],temperature:0.1,max_tokens:30});if(ai&&ai.response)String(ai.response).split(',').map(g=>g.trim().replace(/^[-*\s]+/,'')).filter(g=>g.length>1&&g.length<25).forEach(g=>rawGenres.push(g));}catch(e){}}
const uniq=[...new Set(rawGenres.map(g=>{let s=String(g).trim(),l=s.toLowerCase();if(l==='electro'||l==='electro-pop')return'Electronic';if(l==='hip hop'||l==='hip-hop')return'Hip-Hop';if(l==='lo-fi'||l==='lofi')return'Lofi';if(l==='r &b'||l==='rnb')return'R&B';if(l==='dance')return'';return s.split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join(' ');}))].filter(Boolean);
uniq.sort((a,b)=>((/phonk|funk|drift/.test(b.toLowerCase())?1:0)-(/phonk|funk|drift/.test(a.toLowerCase())?1:0)));
const finalG=uniq.slice(0,5),genreToSave=finalG.join(', ');
let tags=[];finalG.forEach(g=>String(g).split(/[\/,]|\s+and\s+/i).forEach(p=>{const c=p.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF\u0400-\u04FF]+/g,'_').replace(/^_+|_+$/g,'');if(c&&c!=='dance')tags.push('#'+c);}));
if(uniq.some(g=>/phonk/.test(g.toLowerCase()))&&!tags.some(h=>h.includes('phonk')))tags.unshift('#phonk');
if(uniq.some(g=>/funk/.test(g.toLowerCase()))&&!tags.some(h=>h.includes('funk')))tags.unshift('#funk');
const hashtags=[...new Set(['#trend',...tags])].slice(0,6).join(' ¦ ');
const sep='━━━━━━━━━━━━━━━━━━━━';
const albumLine=album?'\n'+tCap.album_label+' '+escapeHtml(album):'';
const caption1=tCap.now_playing+'\n'+sep+'\n'+tCap.artist+' '+escapeHtml(artist)+'\n'+tCap.title+' '+escapeHtml(title)+albumLine+'\n'+tCap.released+' '+escapeHtml(releaseDate)+'\n'+sep+'\n🖤 <a href="https://t.me/'+CHANNEL_USERNAME+'">'+CHANNEL_ID+'</a>';
const lyricBlock=lyrics.trim()?'\n'+tCap.lyrics+'\n<blockquote expandable>'+escapeHtml(lyrics.slice(0,900))+'</blockquote>\n':'';
const genreBlock=hashtags?'\n'+tCap.genres+'\n<blockquote>'+escapeHtml(hashtags)+'</blockquote>\n':'';
const caption2=lyricBlock+genreBlock+'\n🖤 <a href="https://t.me/'+CHANNEL_USERNAME+'">Share us with your friends</a>';
const firstId=await sendCoverPhoto(chatId,artist,title,artworkUrl,caption1,env);
const songKey=getSongKey(artist,title);
const adminKb={inline_keyboard:[]};const vr=await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(songKey).first();
if(vr&&vr.c>0)adminKb.inline_keyboard.push([btn(t.other_versions,{url:'https://t.me/'+BOT_USERNAME+'?start=ver_'+songKey},'success')]);
adminKb.inline_keyboard.push([btn(t.add_version,{callback_data:'addver-'+songKey},'primary')]);
if(vr&&vr.c>0)adminKb.inline_keyboard.push([btn(t.del_versions,{callback_data:'manver-'+songKey},'danger')]);
const ap={chat_id:chatId,audio:fileId,title,performer:artist,caption:caption2,parse_mode:'HTML',reply_markup:sanitizeKeyboard(adminKb,false)};
if(firstId)ap.reply_to_message_id=firstId;
try{await tgApi('sendAudio',ap,env);}catch(e){if(ap.reply_to_message_id){delete ap.reply_to_message_id;await tgApi('sendAudio',ap,env);}else throw e;}
const postId=Math.random().toString(36).slice(2,8);
await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId,JSON.stringify({userChatId:chatId,fileId,caption1,caption2,artworkUrl,songKey,title,artist,album,genre:genreToSave,mediaType:'audio',appUrl:APP_URL(origin)})).run();
await tgApi('sendMessage',{chat_id:chatId,text:t.post_channel,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:[[btn(t.send_now,{callback_data:'pnow-'+postId},'success')],[btn(t.m15,{callback_data:'s15-'+postId},'primary'),btn(t.m30,{callback_data:'s30-'+postId},'primary')],[btn(t.h1,{callback_data:'s60-'+postId},'primary'),btn(t.h2,{callback_data:'s120-'+postId},'primary')],[btn(t.cancel,{callback_data:'scancel-'+postId},'danger')]]},false)},env);
}catch(err){try{await tgApi('sendMessage',{chat_id:chatId,text:'⚠️ '+err.message},env);}catch(e){}}}

async function publishPending(pd,env){const appUrl=pd.appUrl||'';
if(pd.mediaType==='video'||pd.mediaType==='animation'){const method=pd.mediaType==='video'?'sendVideo':'sendAnimation',param=pd.mediaType==='video'?'video':'animation';const ap={chat_id:CHANNEL_ID,[param]:pd.fileId,caption:pd.caption,parse_mode:'HTML',reply_markup:sanitizeKeyboard(pd.inlineKeyboard||{inline_keyboard:[]},true)};if(pd.targetMsgId)ap.reply_to_message_id=pd.targetMsgId;try{await tgApi(method,ap,env);}catch(e){delete ap.reply_to_message_id;await tgApi(method,ap,env);}return;}
const vr=await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM versions WHERE song_key=?').bind(pd.songKey).first();
const kb=channelKeyboard(appUrl,pd.songKey,(vr&&vr.c>0));
const pMsg=await sendCoverPhoto(CHANNEL_ID,pd.artist,pd.title,pd.artworkUrl,pd.caption1,env);
const ap={chat_id:CHANNEL_ID,audio:pd.fileId,title:pd.title,performer:pd.artist,caption:pd.caption2,parse_mode:'HTML',reply_markup:kb};
if(pMsg)ap.reply_to_message_id=pMsg;
let ar;try{ar=await tgApi('sendAudio',ap,env);}catch(e){delete ap.reply_to_message_id;ar=await tgApi('sendAudio',ap,env);}
await saveSongToIndex(pd.fileId,pd.title,pd.artist,ar.result.message_id,env,pd.album,pd.genre,pd.artworkUrl);}

// ---------------------------------------------------------------- callbacks
async function handleCallbackQuery(q,env,origin){const cbId=q.id,chatId=q.message.chat.id,msgId=q.message.message_id,data=q.data||'';
const answer=(extra)=>tgApi('answerCallbackQuery',Object.assign({callback_query_id:cbId},extra||{}),env).catch(()=>{});
try{const t=T[await getUserLang(chatId,env)];
if(data==='start_search'){await tgApi('sendMessage',{chat_id:chatId,text:t.search_prompt,reply_markup:sanitizeKeyboard({inline_keyboard:[[btn(t.cancel,{callback_data:'cancel_search'},'danger')]]},false)},env);return answer();}
if(data==='cancel_search'){await tgApi('deleteMessage',{chat_id:chatId,message_id:msgId},env).catch(()=>{});return answer();}
if(data==='welcome_lang'){await sendLanguageMenu(chatId,env);return answer();}
if(data==='welcome_random'){await answer();const s=await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();if(s)await sendSongToChat(chatId,s,env);return;}
if(data.startsWith('find-')){const s=await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE rowid=?').bind(Number(data.slice(5))).first();if(s)await sendSongToChat(chatId,s,env);else await tgApi('sendMessage',{chat_id:chatId,text:t.no_results},env);return answer();}
if(data.startsWith('setlang_')){const l=data.slice(8);await setUserLang(chatId,l,env);await tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:T[l].lang_changed},env);const st=await getState(chatId,env);if(st&&st.state_type==='pending'&&st.payload&&st.payload.startsWith('ver_')){await clearState(chatId,env);await sendVersionsToUser(chatId,st.payload.slice(4),env,l);}else await sendWelcome(chatId,env,origin);return answer();}
if(data==='check_join'){if(await checkMembership(chatId,env)){await tgApi('deleteMessage',{chat_id:chatId,message_id:msgId},env).catch(()=>{});const st=await getState(chatId,env);if(st&&st.state_type==='pending'&&st.payload&&st.payload.startsWith('ver_')){await clearState(chatId,env);await sendVersionsToUser(chatId,st.payload.slice(4),env,await getUserLang(chatId,env));}else await sendWelcome(chatId,env,origin);return answer({text:t.joined});}return answer({text:t.not_joined,show_alert:true});}
if(!ADMIN_IDS.includes(chatId)&&!data.startsWith('get-'))return answer();
const di=data.indexOf('-'),action=di>=0?data.slice(0,di):data,uid=di>=0?data.slice(di+1):'';
if(action==='get'){const v=await env.MY_DB.prepare('SELECT * FROM versions WHERE rowid=?').bind(Number(uid)).first();if(v)await tgApi('sendAudio',{chat_id:chatId,audio:v.file_id,caption:'🔊 '+v.label},env);return answer();}
if(action==='closedel'){await clearState(chatId,env);await tgApi('deleteMessage',{chat_id:chatId,message_id:msgId},env).catch(()=>{});return answer();}
if(action==='manver'){const{results}=await env.MY_DB.prepare('SELECT rowid AS id,* FROM versions WHERE song_key=?').bind(uid).all();if(!results||!results.length)return answer({text:t.no_versions,show_alert:true});await setState(chatId,'manver_panel',JSON.stringify({songKey:uid,audioMsgId:msgId,originalKeyboard:q.message.reply_markup}),env);const kb=results.map(v=>[btn(t.del_prefix+v.label,{callback_data:'delver-'+v.id},'danger')]);kb.push([btn(t.close,{callback_data:'closedel-x'},'primary')]);await tgApi('sendMessage',{chat_id:chatId,text:t.del_title,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:kb},false)},env);return answer();}
if(action==='delver'){const v=await env.MY_DB.prepare('SELECT song_key FROM versions WHERE rowid=?').bind(Number(uid)).first();await env.MY_DB.prepare('DELETE FROM versions WHERE rowid=?').bind(Number(uid)).run();if(v&&v.song_key){const s=await getState(chatId,env);if(s&&s.state_type==='manver_panel'){const p=JSON.parse(s.payload);if(p.songKey===v.song_key)await updateOriginalPost(chatId,{key:p.songKey,origAudioMsgId:p.audioMsgId,origKeyboard:p.originalKeyboard},env);}}let kb=(q.message.reply_markup&&q.message.reply_markup.inline_keyboard)||[];kb=kb.filter(r=>!r.some(b=>b.callback_data===data));if(kb.length===1&&kb[0][0].callback_data==='closedel-x'){await tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:t.all_del,parse_mode:'HTML'},env);await clearState(chatId,env);}else await tgApi('editMessageReplyMarkup',{chat_id:chatId,message_id:msgId,reply_markup:sanitizeKeyboard({inline_keyboard:kb},false)},env);return answer();}
if(action==='cancelver'){const s=await getState(chatId,env);if(s&&s.state_type==='version'){const p=JSON.parse(s.payload);await env.MY_DB.prepare('DELETE FROM versions WHERE song_key=?').bind(p.key).run();await updateOriginalPost(chatId,p,env);}await clearState(chatId,env);return tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:t.cancel_op},env);}
if(action==='donever'){const s=await getState(chatId,env);if(s&&s.state_type==='version'){const p=JSON.parse(s.payload);await clearState(chatId,env);await updateOriginalPost(chatId,p,env);}return tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:t.done},env);}
if(action==='addver'){await setState(chatId,'version',JSON.stringify({key:uid,origAudioMsgId:msgId,origKeyboard:q.message.reply_markup}),env);await tgApi('sendMessage',{chat_id:chatId,text:t.send_files},env);return answer();}
if(action==='pnow'){const row=await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();if(!row)return answer({text:'Expired',show_alert:true});await publishPending(JSON.parse(row.data),env);await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();return tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:t.sent},env);}
if(action==='scancel'){await tgApi('deleteMessage',{chat_id:chatId,message_id:msgId},env).catch(()=>{});await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();return answer({text:t.cancel});}
if(/^s\d+$/.test(action)){const min=parseInt(action.slice(1),10);const row=await env.MY_DB.prepare('SELECT data FROM pending_posts WHERE post_id=?').bind(uid).first();if(row){await env.MY_DB.prepare('INSERT INTO schedules(post_id,target_time,data) VALUES(?,?,?)').bind(uid,Date.now()+min*60000,row.data).run();await env.MY_DB.prepare('DELETE FROM pending_posts WHERE post_id=?').bind(uid).run();await tgApi('editMessageText',{chat_id:chatId,message_id:msgId,text:'✅ '+min+' min'},env);}return answer();}
return answer();
}catch(err){return answer({text:'⚠️ '+err.message,show_alert:true});}}
async function sendSongToChat(chatId,s,env){const t=T[await getUserLang(chatId,env)];const p={chat_id:chatId,audio:s.file_id,title:s.title,performer:s.artist,caption:'🎵 '+escapeHtml(s.artist)+' - '+escapeHtml(s.title)+'\n\n🖤 <a href="https://t.me/'+CHANNEL_USERNAME+'">@'+CHANNEL_USERNAME+'</a>',parse_mode:'HTML'};if(s.channel_msg_id>0)p.reply_markup=sanitizeKeyboard({inline_keyboard:[[btn(t.link_btn,{url:buildChannelLink(s.channel_msg_id)},'primary')]]},false);await tgApi('sendAudio',p,env);}

// ---------------------------------------------------------------- mini app API
async function verifyInitData(initData,env){if(!initData||typeof initData!=='string')return null;const p=new URLSearchParams(initData);const h=p.get('hash');if(!h)return null;p.delete('hash');const cs=[...p.entries()].map(([k,v])=>k+'='+v).sort().join('\n');const enc=new TextEncoder();const km=await crypto.subtle.importKey('raw',enc.encode('WebAppData'),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sec=await crypto.subtle.sign('HMAC',km,enc.encode(cfg(env).BOT_TOKEN));const dk=await crypto.subtle.importKey('raw',sec,{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=new Uint8Array(await crypto.subtle.sign('HMAC',dk,enc.encode(cs)));const calc=[...sig].map(b=>b.toString(16).padStart(2,'0')).join('');if(calc.length!==h.length)return null;let d=0;for(let i=0;i<calc.length;i++)d|=calc.charCodeAt(i)^h.toLowerCase().charCodeAt(i);if(d)return null;const ad=Number(p.get('auth_date')||0);if(!ad||Math.abs(Date.now()/1000-ad)>86400)return null;try{const u=JSON.parse(p.get('user')||'null');return u&&Number.isSafeInteger(Number(u.id))?u:null;}catch(e){return null;}}
function genreCaseSql(c='genre'){const g='lower(COALESCE('+c+", ''))";return`CASE WHEN ${g} LIKE '%phonk%' OR ${g} LIKE '%funk%' THEN 'Phonk / Funk' WHEN ${g} LIKE '%jazz%' OR ${g} LIKE '%classic%' OR ${g} LIKE '%orchestra%' THEN 'Jazz / Classical' WHEN ${g} LIKE '%hip%' OR ${g} LIKE '%rap%' OR ${g} LIKE '%trap%' OR ${g} LIKE '%drill%' OR ${g} LIKE '%grime%' OR ${g} LIKE '%pop%' OR ${g} LIKE '%rock%' OR ${g} LIKE '%grunge%' OR ${g} LIKE '%punk%' OR ${g} LIKE '%emo%' OR ${g} LIKE '%alternative%' THEN 'Hip-Hop / Pop / Rock' WHEN ${g} LIKE '%electronic%' OR ${g} LIKE '%electronica%' OR ${g} LIKE '%edm%' OR ${g} LIKE '%house%' OR ${g} LIKE '%techno%' OR ${g} LIKE '%trance%' OR ${g} LIKE '%dubstep%' OR ${g} LIKE '%drum and bass%' OR ${g} LIKE '%dnb%' OR ${g} LIKE '%synthwave%' OR ${g} LIKE '%electro%' OR ${g} LIKE '%dance%' THEN 'Electronic' WHEN ${g} LIKE '%metal%' THEN 'Metal' WHEN ${g} LIKE '%country%' OR ${g} LIKE '%bluegrass%' THEN 'Country' WHEN ${g} LIKE '%r&b%' OR ${g} LIKE '%rnb%' OR ${g} LIKE '%soul%' THEN 'R&B / Soul' ELSE NULL END`;}
const filePathCache=new Map();
async function resolveFilePath(fId,env){if(filePathCache.has(fId))return filePathCache.get(fId);const fi=await tgApi('getFile',{file_id:fId},env);const p=fi.result.file_path;filePathCache.set(fId,p);if(filePathCache.size>500)filePathCache.delete(filePathCache.keys().next().value);return p;}

async function handleMiniApp(request,url,env){const path=url.pathname;
if(path==='/app'||path==='/app/')return new Response(buildMiniAppHTML(),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
if(path.startsWith('/audio/')){const fId=path.split('/')[2];if(!fId)return new Response('Missing',{status:400});try{const fp=await resolveFilePath(decodeURIComponent(fId),env);const fu='https://api.telegram.org/file/bot'+cfg(env).BOT_TOKEN+'/'+fp;const h={};const rg=request.headers.get('Range');if(rg)h.Range=rg;const up=await fetch(fu,{headers:h});const oh=new Headers(up.headers);oh.set('Accept-Ranges','bytes');oh.set('Cache-Control','public, max-age=31536000, immutable');oh.set('Access-Control-Allow-Origin','*');if(!oh.get('Content-Type'))oh.set('Content-Type','audio/mpeg');return new Response(up.body,{status:up.status,headers:oh});}catch(e){return new Response('Audio error: '+e.message,{status:500});}}
if(!path.startsWith('/api/app/'))return null;
const bucket='COALESCE('+genreCaseSql('genre')+",'Other')",cols='rowid AS id,title,artist,album,genre,channel_msg_id,artwork_url,'+bucket+' AS bucket';
try{
if(path==='/api/app/genres'&&request.method==='GET'){const tot=await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE file_id IS NOT NULL').first();const{results}=await env.MY_DB.prepare('SELECT '+bucket+' AS name,COUNT(*) AS count FROM songs WHERE file_id IS NOT NULL GROUP BY '+bucket+" HAVING name!='Other' ORDER BY count DESC,name").all();return json({total:(tot&&tot.c)||0,genres:results||[]});}
if(path==='/api/app/songs'&&request.method==='GET'){const genre=(url.searchParams.get('genre')||'All').slice(0,60),q=(url.searchParams.get('q')||'').trim().slice(0,100),sort=(url.searchParams.get('sort')||'title').slice(0,10),page=Math.max(0,parseInt(url.searchParams.get('page')||'0',10)||0),limit=Math.max(1,Math.min(50,parseInt(url.searchParams.get('limit')||'20',10)||20));const order=({title:'lower(title)',artist:'lower(artist)',newest:'rowid DESC'})[sort]||'lower(title)';const where=['file_id IS NOT NULL'],binds=[];if(genre!=='All'){where.push(bucket+'=?');binds.push(genre);}if(q){const like='%'+q.toLowerCase().replace(/[\\%_]/g,'\\$&')+'%';where.push("(lower(title) LIKE ? ESCAPE '\\' OR lower(artist) LIKE ? ESCAPE '\\')");binds.push(like,like);}const cl=where.join(' AND ');const c=await env.MY_DB.prepare('SELECT COUNT(*) AS c FROM songs WHERE '+cl).bind(...binds).first();const total=(c&&c.c)||0,pages=Math.max(1,Math.ceil(total/limit)),sp=Math.min(page,pages-1);const{results}=await env.MY_DB.prepare('SELECT '+cols+' FROM songs WHERE '+cl+' ORDER BY '+order+' LIMIT ? OFFSET ?').bind(...binds,limit,sp*limit).all();return json({total,total_pages:pages,page:sp,songs:results||[]});}
if(path==='/api/app/random'&&request.method==='GET'){const s=await env.MY_DB.prepare('SELECT '+cols+' FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();return json({song:s||null});}
if(path==='/api/app/song'&&request.method==='GET'){const id=Number(url.searchParams.get('id'));if(!Number.isSafeInteger(id)||id<=0)return json({error:'Invalid id'},400);const s=await env.MY_DB.prepare('SELECT '+cols+',file_id FROM songs WHERE rowid=?').bind(id).first();return s?json({song:s}):json({error:'Not found'},404);}
if(path==='/api/app/versions'&&request.method==='GET'){const id=Number(url.searchParams.get('id'));if(!Number.isSafeInteger(id)||id<=0)return json({versions:[]});const s=await env.MY_DB.prepare('SELECT artist,title FROM songs WHERE rowid=?').bind(id).first();if(!s)return json({versions:[]});const{results}=await env.MY_DB.prepare('SELECT rowid AS id,label,file_id FROM versions WHERE song_key=? ORDER BY rowid').bind(getSongKey(s.artist,s.title)).all();return json({versions:results||[]});}
if(path==='/api/app/art'&&request.method==='GET'){const id=Number(url.searchParams.get('id'));if(!Number.isSafeInteger(id)||id<=0)return new Response('',{status:404});let s=await env.MY_DB.prepare('SELECT artist,title,artwork_url FROM songs WHERE rowid=?').bind(id).first();if(!s)return new Response('',{status:404});let art=s.artwork_url;if(!art){art=await findArtworkFallback(s.artist,s.title);if(art)await env.MY_DB.prepare('UPDATE songs SET artwork_url=? WHERE rowid=?').bind(art,id).run();}if(!art)return new Response('',{status:404});const up=await fetch(art,{headers:{'User-Agent':'Mozilla/5.0'}});if(!up.ok)return new Response('',{status:404});const h=new Headers(up.headers);h.set('Cache-Control','public, max-age=2592000');h.set('Access-Control-Allow-Origin','*');return new Response(up.body,{status:200,headers:h});}
if(path==='/api/app/lyrics'&&request.method==='GET'){const id=Number(url.searchParams.get('id')),artist=(url.searchParams.get('artist')||'').trim(),title=(url.searchParams.get('title')||'').trim();let synced='',plain='';try{const r=await fetch('https://lrclib.net/api/get?artist_name='+encodeURIComponent(artist)+'&track_name='+encodeURIComponent(title),{headers:{'User-Agent':'GroveMusic/5.5 (https://t.me/grovemusicbot)'},signal:AbortSignal.timeout(4500)});if(r.ok){const d=await r.json();synced=d.syncedLyrics||'';plain=d.plainLyrics||'';}}catch(e){}if(!synced&&!plain){try{const r=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(artist+' '+title),{headers:{'User-Agent':'GroveMusic/5.5 (https://t.me/grovemusicbot)'},signal:AbortSignal.timeout(4500)});if(r.ok){const list=await r.json();if(list&&list.length){synced=list[0].syncedLyrics||'';plain=list[0].plainLyrics||'';}}}catch(e){}}if(!synced&&!plain){try{const r=await fetch('https://api.lyrics.ovh/v1/'+encodeURIComponent(artist)+'/'+encodeURIComponent(title),{signal:AbortSignal.timeout(4000)});if(r.ok){const d=await r.json();if(d.lyrics)plain=d.lyrics.trim();}}catch(e){}}return json({synced,plain,notFound:!synced&&!plain});}
if(path==='/api/app/lang'&&request.method==='POST'){const b=await request.json().catch(()=>null);const u=await verifyInitData(b&&b.initData,env);if(!u)return json({lang:'fa'});return json({lang:await getUserLang(u.id,env)});}
if(path==='/api/app/delete'&&request.method==='POST'){const b=await request.json().catch(()=>null);const u=await verifyInitData(b&&b.initData,env);if(!u||!ADMIN_IDS.includes(u.id))return json({ok:false},403);const ids=(b.ids||[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0).slice(0,100);if(!ids.length)return json({ok:false},400);for(const id of ids)await env.MY_DB.prepare('DELETE FROM songs WHERE rowid=?').bind(id).run();return json({ok:true,deleted:ids.length});}
if(path==='/api/app/send'&&request.method==='POST'){const b=await request.json().catch(()=>null);const u=await verifyInitData(b&&b.initData,env);if(!u)return json({ok:false,error:'Unauthorized'},401);let fileId,caption,chMsg=null;if(b.version_id!=null){const v=await env.MY_DB.prepare('SELECT label,file_id FROM versions WHERE rowid=?').bind(Number(b.version_id)).first();if(!v||!v.file_id)return json({ok:false},404);fileId=v.file_id;caption='🎵 <b>'+escapeHtml(v.label||'Version')+'</b>\n\n🖤 <a href="https://t.me/'+CHANNEL_USERNAME+'">@'+CHANNEL_USERNAME+'</a>';}else{const s=await env.MY_DB.prepare('SELECT title,artist,file_id,channel_msg_id FROM songs WHERE rowid=?').bind(Number(b.id)).first();if(!s||!s.file_id)return json({ok:false},404);fileId=s.file_id;chMsg=s.channel_msg_id;caption='🎵 <b>'+escapeHtml(s.artist)+'</b> - '+escapeHtml(s.title)+'\n\n🖤 <a href="https://t.me/'+CHANNEL_USERNAME+'">@'+CHANNEL_USERNAME+'</a>';}const p={chat_id:u.id,audio:fileId,caption,parse_mode:'HTML'};if(chMsg>0)p.reply_markup=sanitizeKeyboard({inline_keyboard:[[btn(T.en.link_btn,{url:buildChannelLink(chMsg)},'primary')]]},false);await tgApi('sendAudio',p,env);return json({ok:true});}
return json({error:'Not found'},404);
}catch(e){return json({error:'Request failed',detail:e.message},500);}}

// ---------------------------------------------------------------- mini app SPA HTML
function buildMiniAppHTML(){return String.raw`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#0b0713"><title>Grove</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Vazirmatn:wght@300;400;500;700;900&display=swap" rel="stylesheet"><script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{--bg:#0b0713;--s:#150e21;--s2:#1c142c;--o:#241a38;--o2:#2d2145;--l:#31254a;--l2:#423263;--t:#f2edfa;--m:#ab9dc6;--f:#7b6d97;--a:#a855f7;--a2:#7c3aed;--a3:#e0aaff;--c:#4cc9f0;--pink:#ff5d8f;--ok:#3ddc97;--warn:#ffc857;--bad:#ff5c5c;--sat:var(--tg-content-safe-area-inset-top,var(--tg-safe-area-inset-top,env(safe-area-inset-top,0px)));--sab:var(--tg-content-safe-area-inset-bottom,var(--tg-safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));--ph:0px;--vh:100dvh;--disp:'Unbounded','Vazirmatn',system-ui;--body:'Vazirmatn',system-ui}
body[data-theme=rose]{--bg:#140812;--s:#200e1c;--s2:#291525;--o:#331b2e;--o2:#3d2238;--l:#4b2a44;--l2:#5f3856;--a:#ff4d8d;--a2:#d6336c;--a3:#ffa8c5;--c:#ff8fab}
body[data-theme=ocean]{--bg:#050e18;--s:#0c1a28;--s2:#122334;--o:#182c40;--o2:#1f364e;--l:#28405c;--l2:#355173;--a:#38bdf8;--a2:#0284c7;--a3:#a5e3ff;--c:#67e8f9}
body[data-theme=forest]{--bg:#06120b;--s:#0e1d14;--s2:#14271b;--o:#1b3123;--o2:#223c2c;--l:#2b4a37;--l2:#3a5f48;--a:#34d399;--a2:#059669;--a3:#a7f3d0;--c:#bef264}
body[data-theme=amber]{--bg:#150e05;--s:#211709;--s2:#2a1e0e;--o:#352715;--o2:#40301b;--l:#4e3b22;--l2:#634c2e;--a:#f59e0b;--a2:#d97706;--a3:#fde68a;--c:#fbbf24}
body[data-theme=mono]{--bg:#0c0c0f;--s:#16161b;--s2:#1d1d24;--o:#26262e;--o2:#2f2f39;--l:#3a3a45;--l2:#4b4b58;--a:#c4b5fd;--a2:#8b7cf6;--a3:#e6e0ff;--c:#9ca3af}
body[data-theme=neon]{--bg:#070312;--s:#120a24;--s2:#180e30;--o:#20133d;--o2:#281a4b;--l:#33205e;--l2:#432b7a;--a:#c026d3;--a2:#9333ea;--a3:#f0abfc;--c:#22d3ee}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}html{scrollbar-color:var(--l2) transparent;scrollbar-width:thin}body{font-family:var(--body);background:var(--bg);color:var(--t);min-height:var(--vh);overflow-x:hidden;line-height:1.55;padding-bottom:calc(var(--ph) + var(--sab) + 18px);padding-top:calc(var(--sat))}body.has-player{--ph:70px}body.locked{overflow:hidden;position:fixed;left:0;right:0}
::-webkit-scrollbar{width:7px;height:7px}::-webkit-scrollbar-thumb{background:var(--l2);border-radius:8px}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}input,select{font:inherit;color:inherit}.ic{width:19px;height:19px;flex:none}.ic.sm{width:15px;height:15px}.ic.lg{width:26px;height:26px}
#bg{position:fixed;inset:0;z-index:-2;background:radial-gradient(90% 70% at 20% 0%,color-mix(in srgb,var(--a2) 26%,transparent),transparent 60%),radial-gradient(80% 60% at 85% 20%,color-mix(in srgb,var(--c) 16%,transparent),transparent 60%),radial-gradient(100% 80% at 50% 100%,color-mix(in srgb,var(--a) 12%,transparent),transparent 60%),var(--bg)}
#top{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:8px;padding:10px 14px 10px;background:color-mix(in srgb,var(--bg) 92%,transparent);border-bottom:1px solid var(--l);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}.logo{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,var(--a3),var(--a2));display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;color:#fff}.wm{font-family:var(--disp);font-weight:900;font-size:15px;letter-spacing:.14em}.sp{flex:1}
.ib{width:37px;height:37px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:12px;border:1px solid var(--l);background:color-mix(in srgb,var(--s) 70%,transparent);color:var(--m);transition:.18s;position:relative}.ib:hover{color:var(--t);border-color:var(--l2)}.ib.on{color:var(--a3);border-color:var(--a2);background:color-mix(in srgb,var(--a) 14%,transparent)}.ib.bad:hover{color:var(--bad);border-color:var(--bad)}.badge{position:absolute;top:-5px;inset-inline-end:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:9px;background:var(--a3);color:#16091f;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center}
.sheet{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center;pointer-events:none}.sheet>.panel{pointer-events:auto;width:min(100%,560px);max-height:86vh;overflow-y:auto;background:var(--o2);border:1px solid var(--l2);border-bottom:0;border-radius:24px 24px 0 0;padding:14px 18px calc(var(--sab) + 20px);transform:translateY(105%);transition:transform .45s cubic-bezier(.25,1,.35,1);overscroll-behavior:contain;position:relative}.sheet.open{pointer-events:auto}.sheet.open>.panel{transform:none}.grip{width:42px;height:4px;border-radius:3px;background:var(--l2);margin:0 auto 12px;cursor:grab}
main{max-width:780px;margin:0 auto;padding:0 14px}.stats{display:flex;gap:7px;flex-wrap:wrap;padding:14px 2px 4px;align-items:center}.stat{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;font-size:11.5px;border:1px solid var(--l);background:color-mix(in srgb,var(--s) 60%,transparent);color:var(--m)}.stat b{color:var(--t);font-weight:900}.stat .ic{width:14px;height:14px;color:var(--a3)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 16px;border-radius:13px;font-size:12.5px;font-weight:800;border:1px solid var(--l2);background:var(--s2);transition:.18s}.btn:hover{border-color:var(--a2)}.btn.p{background:linear-gradient(115deg,var(--a3),var(--a));color:#16091f;border:0;font-weight:900}.btn.g{background:transparent}.btn.w{width:100%}.btn[disabled]{opacity:.45;pointer-events:none}.btn.load .ic{animation:rot 1s linear infinite}@keyframes rot{to{transform:rotate(360deg)}}
#toolbar{position:sticky;top:55px;z-index:40;margin:10px -14px 0;padding:9px 14px;background:color-mix(in srgb,var(--bg) 90%,transparent);border-bottom:1px solid var(--l);display:flex;flex-direction:column;gap:9px}#tabs{display:flex;gap:4px;background:var(--s);border:1px solid var(--l);border-radius:13px;padding:4px}#tabs button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 4px;border-radius:10px;font-size:11.5px;font-weight:800;color:var(--m);min-width:0}#tabs .ic{width:14px;height:14px}#tabs em{font-style:normal;font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;background:var(--s2);color:var(--f)}#tabs button.cur{background:linear-gradient(115deg,var(--a3),var(--a));color:#16091f}#tabs button.cur em{background:rgba(0,0,0,.18);color:#16091f}@media(max-width:480px){#tabs button span{display:none}}.tools{display:flex;gap:7px}.search{flex:1;display:flex;align-items:center;gap:7px;background:var(--s);border:1px solid var(--l);border-radius:13px;padding:0 11px;min-width:0}.search:focus-within{border-color:var(--a2)}.search .ic{width:16px;height:16px;color:var(--f)}#q{flex:1;background:none;border:0;outline:0;padding:10px 0;font-size:13px;min-width:0}#q::placeholder{color:var(--f)}#q::-webkit-search-cancel-button,#q::-webkit-search-decoration{-webkit-appearance:none;appearance:none;display:none}#qc{display:none;color:var(--f);padding:3px}#qc.show{display:block}
.dd{position:relative}.dd-btn{height:40px;display:flex;align-items:center;gap:6px;padding:0 12px;border-radius:13px;border:1px solid var(--l);background:var(--s);font-size:12px;font-weight:800;color:var(--m)}.dd-menu{position:absolute;top:44px;inset-inline-end:0;z-index:60;min-width:150px;background:var(--o2);border:1px solid var(--l2);border-radius:14px;padding:5px;opacity:0;transform:translateY(-6px);pointer-events:none;transition:.18s}.dd-menu.open{opacity:1;transform:none;pointer-events:auto}.dd-menu button{display:flex;width:100%;align-items:center;gap:8px;padding:9px 11px;border-radius:10px;font-size:12.5px}.dd-menu button.cur{color:var(--a3);background:color-mix(in srgb,var(--a) 12%,transparent)}
.hscroll{display:flex;gap:7px;overflow-x:auto;padding:11px 2px 3px;scrollbar-width:none}.hscroll::-webkit-scrollbar{display:none}.chip{display:inline-flex;align-items:center;gap:7px;flex:none;padding:8px 13px;border-radius:13px;font-size:12px;font-weight:800;border:1px solid var(--l);background:color-mix(in srgb,var(--s) 60%,transparent);color:var(--m)}.chip .dot{width:7px;height:7px;border-radius:50%;box-shadow:0 0 8px currentColor}.chip em{font-style:normal;font-size:9.5px;font-weight:900;padding:1px 6px;border-radius:8px;background:rgba(255,255,255,.06);color:var(--f)}body:not([data-tab=library]) #chips{display:none}body.pl-detail #sortWrap{display:none}
#plHero{display:none;align-items:center;gap:13px;margin-top:14px;padding:15px;border-radius:20px;border:1px solid var(--l2);background:linear-gradient(120deg,color-mix(in srgb,var(--a) 16%,transparent),color-mix(in srgb,var(--c) 6%,transparent));position:relative}body.pl-detail #plHero{display:flex}#plCover{width:78px;height:78px;border-radius:18px;flex:none;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:23px;color:#fff}#plName{font-size:17px;font-weight:900}#plCount{font-size:11.5px;color:var(--m)}.pl-btns{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}.pl-btns .btn{padding:7px 10px;font-size:11px}#plBack{position:absolute;top:9px;inset-inline-end:9px}
#listHead{display:flex;align-items:center;gap:7px;padding:14px 4px 9px;flex-wrap:wrap}#listTitle{font-size:10.5px;font-weight:900;letter-spacing:.2em;color:var(--f)}#listCount{font-size:11px;color:var(--f)}.head-btn{padding:6px 10px;font-size:10.5px}
#list{display:flex;flex-direction:column;gap:6px;min-height:170px}#list.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:9px}.row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;border:1px solid transparent;background:color-mix(in srgb,var(--s) 55%,transparent);cursor:pointer;transition:.18s;user-select:none;-webkit-user-select:none;content-visibility:auto;contain-intrinsic-size:60px}.row:hover{background:var(--s2);border-color:var(--l)}.row.playing{border-color:var(--a2);background:linear-gradient(100deg,color-mix(in srgb,var(--a) 14%,transparent),color-mix(in srgb,var(--c) 5%,transparent))}.row.selected{border-color:var(--a3);background:color-mix(in srgb,var(--a3) 10%,transparent)}.thumb{width:44px;height:44px;flex:none;border-radius:12px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}.thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.thumb img.ld{opacity:1}.thumb span{font-family:var(--disp);font-weight:900;font-size:13px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.4)}.thumb-eq{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;gap:3px;padding-bottom:10px;background:rgba(8,5,15,.55);z-index:2}.thumb-eq i{width:4px;height:17px;border-radius:3px;background:var(--a3);animation:eq .8s ease-in-out infinite alternate}.thumb-eq i:nth-child(2){animation-delay:.22s;background:var(--c)}.thumb-eq i:nth-child(3){animation-delay:.44s}.row.playing .thumb-eq{display:flex}.row.playing.paused .thumb-eq i{animation-play-state:paused;transform:scaleY(.3)}@keyframes eq{from{transform:scaleY(.35)}to{transform:scaleY(1)}}.meta{flex:1;min-width:0}.rtitle{font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row.playing .rtitle{color:var(--a3)}.rartist{font-size:11.5px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gb{flex:none;font-size:9.5px;font-weight:900;padding:3px 8px;border-radius:9px;border:1px solid;max-width:105px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:540px){.gb{display:none}}.row .ib{width:32px;height:32px;border-color:transparent;background:transparent}
.heart{position:relative}.heart .ic{transition:transform .2s}.heart.on{color:var(--pink)!important}.heart.on .ic{fill:url(#hg);stroke:var(--pink);filter:drop-shadow(0 0 6px color-mix(in srgb,var(--pink) 70%,transparent))}.heart.pop .ic{animation:hpop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes hpop{0%{transform:scale(.5)}55%{transform:scale(1.35)}100%{transform:scale(1)}}.burst{position:absolute;inset:0;pointer-events:none}.burst i{position:absolute;left:50%;top:50%;width:5px;height:5px;border-radius:50%;background:var(--pink);animation:bp .5s ease-out forwards}@keyframes bp{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
.pl-card{border-radius:18px;border:1px solid var(--l);background:color-mix(in srgb,var(--s) 65%,transparent);padding:11px;cursor:pointer;position:relative;overflow:hidden}.pl-card:hover{transform:translateY(-3px);border-color:var(--a2)}.pl-card .cover{height:105px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:28px;color:#fff;margin-bottom:9px}.pl-card .pname{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl-card .pcount{font-size:10.5px;color:var(--m)}.pl-card .keb{position:absolute;top:8px;inset-inline-end:8px;width:30px;height:30px;border-radius:9px;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}.pl-card.new{border-style:dashed;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:170px;color:var(--a3)}
.state{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding:40px 16px;color:var(--m)}.state .art{width:70px;height:70px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--s);border:1px solid var(--l2);color:var(--a3)}.state h3{font-size:14px;font-weight:900;color:var(--t)}.state p{font-size:12px;max-width:34ch}.skel{display:flex;gap:10px;padding:8px 10px;border-radius:16px;background:color-mix(in srgb,var(--s) 55%,transparent)}.skel i{display:block;border-radius:10px;background:linear-gradient(100deg,var(--s) 35%,var(--s2) 50%,var(--s) 65%);background-size:220% 100%;animation:sh 1.3s linear infinite}.skel .a{width:44px;height:44px}.skel .b{flex:1;height:12px}.skel .c{width:60px;height:10px}@keyframes sh{to{background-position:-120% 0}}
#more{display:flex;flex-direction:column;align-items:center;gap:7px;padding:16px 0 5px}#moreInfo{font-size:10.5px;color:var(--f)}#foot{padding:30px 0 10px;text-align:center;font-family:var(--disp);font-size:9px;font-weight:700;letter-spacing:.28em;color:var(--f)}
#selBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ph) + var(--sab) + 11px);z-index:60;display:flex;align-items:center;gap:6px;padding:8px 11px;border-radius:16px;background:var(--o2);border:1px solid var(--a3);box-shadow:0 14px 40px rgba(0,0,0,.55);max-width:min(96vw,560px)}#selCount{font-size:11.5px;font-weight:900;color:var(--a3);white-space:nowrap}#selBar .btn{padding:7px 10px;font-size:11px}@media(max-width:520px){#selBar .btn span{display:none}}
#player{position:fixed;left:0;right:0;bottom:0;z-index:65;height:calc(70px + var(--sab));padding:0 12px var(--sab);display:flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--s) 92%,transparent);border-top:1px solid var(--l2);touch-action:none;cursor:pointer}#pGrip{position:absolute;top:4px;left:50%;transform:translateX(-50%);width:38px;height:4px;border-radius:3px;background:var(--l2)}.seek{position:relative;height:20px;cursor:pointer;touch-action:none;direction:ltr}.seek:before{content:'';position:absolute;left:0;right:0;top:50%;height:5px;transform:translateY(-50%);border-radius:4px;background:var(--s2)}.seek-fill{position:absolute;left:0;top:50%;height:5px;transform:translateY(-50%);border-radius:4px;width:calc(var(--p,0)*100%);background:linear-gradient(90deg,var(--a2),var(--a3))}.seek-knob{position:absolute;top:50%;left:calc(var(--p,0)*100%);width:14px;height:14px;border-radius:50%;transform:translate(-50%,-50%);background:var(--a3);opacity:0}.seek:hover .seek-knob,.seek.drag .seek-knob{opacity:1}#pSeek{position:absolute;top:-10px;left:0;right:0}#pSeek:before,#pSeek .seek-fill{height:3px}#pThumb{width:44px;height:44px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:11px;color:#fff;animation:spin 14s linear infinite;animation-play-state:paused;cursor:pointer;overflow:hidden}#pThumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}body.is-playing #pThumb{animation-play-state:running}@keyframes spin{to{transform:rotate(360deg)}}#pMeta{flex:1;min-width:0;cursor:pointer}#pTitle{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pArtist{font-size:11px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pc{display:flex;align-items:center;gap:5px;direction:ltr}.play{width:43px;height:43px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(115deg,var(--a3),var(--a));color:#16091f;position:relative}.play .ic{width:20px;height:20px}.play.buf:after{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid transparent;border-top-color:var(--a3);animation:rot 1s linear infinite}@media(max-width:470px){#pPrev{display:none}}
#np{position:fixed;inset:0;z-index:80;background:linear-gradient(180deg,var(--s2),var(--bg) 62%);transform:translateY(102%);transition:transform .45s cubic-bezier(.25,1,.35,1);visibility:hidden}#np.open{transform:none;visibility:visible}#npScroll{height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:calc(var(--sat) + 10px) 20px calc(var(--sab) + 18px);max-width:540px;margin:0 auto;box-sizing:border-box;overscroll-behavior:contain}.np-top{display:flex;align-items:center;justify-content:space-between}.np-top .lbl{font-size:10px;font-weight:900;letter-spacing:.25em;color:var(--f)}
#npArtWrap{position:relative;width:min(66vw,270px);margin:10px auto 4px}#npGlow{position:absolute;inset:-14%;border-radius:50%;filter:blur(46px);opacity:.35}.stage{position:relative;width:100%;aspect-ratio:1}.vinyl{position:relative;width:100%;height:100%;animation:spin 14s linear infinite;animation-play-state:paused}body.is-playing .vinyl{animation-play-state:running}.tonearm{position:absolute;top:6%;inset-inline-end:2%;width:34%;height:34%;transform-origin:top right;transform:rotate(-24deg);transition:transform .6s cubic-bezier(.3,1.3,.5,1)}body.is-playing .tonearm{transform:rotate(6deg)}.wring{position:absolute;inset:-6%;border-radius:50%}.wring svg{width:100%;height:100%;transform:rotate(-90deg)}.eqb{position:absolute;bottom:-14px;left:50%;transform:translateX(-50%);display:flex;gap:3px;align-items:flex-end;height:26px}.eqb i{width:4px;height:100%;border-radius:3px;background:linear-gradient(180deg,var(--a3),var(--a2));transform:scaleY(.15);transform-origin:bottom;transition:transform .12s}.notes{position:absolute;inset:0;pointer-events:none;overflow:hidden}.notes i{position:absolute;font-size:14px;color:color-mix(in srgb,var(--a3) 60%,transparent);animation:fl 6s linear infinite;opacity:0}body.is-playing .notes i{opacity:1}@keyframes fl{0%{transform:translateY(20px);opacity:0}20%{opacity:.7}100%{transform:translateY(-140px);opacity:0}}
#npTitle{text-align:center;font-size:18px;font-weight:900;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#npArtist{text-align:center;font-size:12.5px;color:var(--m)}#npBadges{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin-top:6px}#npSeek{margin-top:12px}.times{display:flex;justify-content:space-between;font-size:10.5px;color:var(--f);direction:ltr}.nc{display:flex;align-items:center;justify-content:center;gap:15px;margin-top:10px;direction:ltr}.nc .play{width:62px;height:62px}.nc .play .ic{width:26px;height:26px}.nc .ib{width:44px;height:44px;border-radius:50%}.na{display:flex;gap:7px;margin-top:14px;align-items:center}.na .btn{flex:1}.na .ib{width:44px;height:44px;border-radius:13px}
#queuePanel{position:fixed;inset:0;z-index:82;background:var(--bg);transform:translateX(100%);transition:transform .35s cubic-bezier(.25,1,.35,1);visibility:hidden}#queuePanel.open{transform:none;visibility:visible}html[dir=rtl] #queuePanel{transform:translateX(-100%)}html[dir=rtl] #queuePanel.open{transform:none}#queueScroll{height:100%;overflow-y:auto;padding:calc(var(--sat) + 10px) 18px calc(var(--sab) + 24px);max-width:600px;margin:0 auto;overscroll-behavior:contain}.qp-top{display:flex;align-items:center;gap:10px;margin-bottom:14px}.qp-top h3{font-size:14px;font-weight:900}#queueList{display:flex;flex-direction:column;gap:6px}.qrow{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:13px;background:color-mix(in srgb,var(--s) 60%,transparent);border:1px solid transparent;cursor:pointer}.qrow.cur{border-color:var(--a2);background:color-mix(in srgb,var(--a) 12%,transparent)}.qrow .thumb{width:36px;height:36px}.qrow .rtitle{font-size:12.5px}.qrow .rartist{font-size:11px}.qrow .ib{width:30px;height:30px}.qrow .ib .ic{width:14px;height:14px}.q-empty{text-align:center;color:var(--f);font-size:12px;padding:24px 0}
.dw-head{display:flex;gap:13px;align-items:center}#dwArt{width:80px;height:80px;flex:none;border-radius:18px;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:22px;color:#fff;position:relative;overflow:hidden}#dwArt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#dwTitle{font-size:15px;font-weight:900}#dwArtist{font-size:12px;color:var(--m)}#dwBadges{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}#dwMeta{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:7px}#dwMeta .cell{background:var(--s);border:1px solid var(--l);border-radius:13px;padding:9px 11px}#dwMeta .k{font-size:9.5px;color:var(--f);font-weight:800;letter-spacing:.08em}#dwMeta .v{font-size:12px;font-weight:700;margin-top:2px;overflow-wrap:anywhere}.dw-actions{display:flex;flex-direction:column;gap:7px;margin-top:12px}.dw-actions .grid{display:flex;gap:7px}.dw-actions .grid .btn{flex:1}
#modal{position:fixed;left:50%;top:50%;transform:translate(-50%,-46%) scale(.96);z-index:96;width:min(92vw,360px);background:var(--o2);border:1px solid var(--l2);border-radius:20px;padding:19px;opacity:0;pointer-events:none;transition:.22s;max-height:80vh;overflow-y:auto}#modal.open{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}#modalTitle{font-size:14px;font-weight:900;margin-bottom:11px}#modalBody input{width:100%;background:var(--s);border:1px solid var(--l2);border-radius:12px;padding:10px 12px;font-size:13px;outline:0;margin-top:7px}#modalBody input:focus{border-color:var(--a)}
#modalActions{display:flex;gap:8px;margin-top:14px;direction:ltr}#modalActions .btn{flex:1}.btn-del-right{border-color:var(--bad)!important;color:var(--bad)!important}
.pick-row{display:flex;align-items:center;gap:9px;width:100%;padding:9px;border-radius:12px;background:var(--s);border:1px solid var(--l);margin-bottom:6px;text-align:start}.pick-row .mini{width:34px;height:34px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-family:var(--disp);font-weight:900;font-size:11px;color:#fff}.pick-row .meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.pick-row .rtitle{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pick-row .rartist{font-size:11px;color:var(--m)}.pick-row.inpl{border-color:var(--a2);background:color-mix(in srgb,var(--a) 12%,var(--s))}.pl-badge-check{margin-inline-start:auto;font-size:10px;font-weight:900;color:var(--ok);display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:8px;background:color-mix(in srgb,var(--ok) 12%,transparent);border:1px solid color-mix(in srgb,var(--ok) 35%,transparent)}#modalClose{position:absolute;top:11px;inset-inline-end:11px;width:29px;height:29px}
.set-tabs{display:flex;gap:4px;background:var(--s);border:1px solid var(--l);border-radius:13px;padding:3px;margin-bottom:14px}.set-tabs button{flex:1;padding:8px 4px;border-radius:10px;font-size:11px;font-weight:800;color:var(--m);text-align:center}.set-tabs button.cur{background:linear-gradient(115deg,var(--a3),var(--a));color:#16091f}.set-view{display:none}.set-view.cur{display:block}
.set-sec{margin-bottom:14px}.set-sec h4{font-size:10.5px;font-weight:900;letter-spacing:.18em;color:var(--f);margin-bottom:9px}.themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px}.th{border:1px solid var(--l);border-radius:14px;padding:9px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:10.5px;font-weight:800;color:var(--m)}.th .sw{width:100%;height:26px;border-radius:9px}.th.cur{border-color:var(--a3);color:var(--t)}.langs{display:flex;flex-direction:column;gap:6px}.lang-row{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:var(--s);border:1px solid var(--l);font-size:13px}.lang-row.cur{border-color:var(--a2)}.lang-row .chk{margin-inline-start:auto;color:var(--a3);opacity:0}.lang-row.cur .chk{opacity:1}.vs{display:flex;gap:7px;flex-wrap:wrap}.vs button{padding:8px 12px;border-radius:11px;border:1px solid var(--l);background:var(--s);font-size:11.5px;font-weight:800;color:var(--m)}.vs button.cur{border-color:var(--a3);color:var(--t)}.sw-row{display:flex;align-items:center;justify-content:space-between;padding:9px 11px;border-radius:12px;background:var(--s);border:1px solid var(--l);font-size:12.5px;margin-bottom:7px}.sw-row .tg{width:42px;height:24px;border-radius:13px;background:var(--l2);position:relative;transition:.2s}.sw-row .tg:after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.2s}.sw-row .tg.on{background:var(--a)}.sw-row .tg.on:after{left:21px}
#scrim{position:fixed;inset:0;z-index:88;background:rgba(6,3,12,.65);opacity:0;pointer-events:none;transition:.25s}#scrim.show{opacity:1;pointer-events:auto}
#toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ph) + var(--sab) + 13px);z-index:110;display:flex;flex-direction:column-reverse;gap:7px;width:min(92vw,400px);pointer-events:none}.toast{display:flex;align-items:center;gap:9px;padding:11px 14px;border-radius:15px;font-size:12px;background:var(--o2);border:1px solid var(--l2);box-shadow:0 14px 40px rgba(0,0,0,.55);pointer-events:auto;touch-action:none;transition:transform .22s ease,opacity .22s ease}.toast span{flex:1}.toast.ok{border-color:color-mix(in srgb,var(--ok) 50%,var(--l2))}.toast.bad{border-color:color-mix(in srgb,var(--bad) 50%,var(--l2))}.t-act{font-size:11.5px;font-weight:900;color:var(--a3);padding:5px 10px;border-radius:9px;background:color-mix(in srgb,var(--a3) 12%,transparent);border:1px solid color-mix(in srgb,var(--a3) 35%,transparent)}
#gameScreen,#lyricsScreen{position:fixed;inset:0;z-index:92;background:var(--bg);display:none;flex-direction:column;padding:calc(var(--sat) + 10px) 16px calc(var(--sab) + 16px)}#gameScreen.open,#lyricsScreen.open{display:flex}
.gs-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}.gs-title{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gs-artist{font-size:11px;color:var(--m)}#gameCanvas{width:100%;flex:1;background:#06030b;border:1px solid var(--l2);border-radius:18px;display:block;touch-action:none}
#gameLanes{display:flex;gap:6px;margin-top:10px}#gameLanes button{flex:1;height:56px;border-radius:14px;font-size:18px;background:var(--s2);border:1px solid var(--l2);color:var(--a3);font-weight:900}#gameLanes button:active{background:var(--a);color:#fff}#gameHud{display:flex;gap:12px;align-items:center;justify-content:space-between;margin-top:9px;font-size:12px;color:var(--m)}#gameHud b{color:var(--a3)}
#gamePause,#gameOverModal{position:fixed;inset:0;background:rgba(5,2,10,.85);z-index:95;display:none;align-items:center;justify-content:center}#gamePause.open,#gameOverModal.open{display:flex}#gamePause .card,#gameOverModal .card{width:min(90vw,340px);background:var(--o2);border:1px solid var(--l2);border-radius:20px;padding:18px;text-align:center}#gamePause .card button,#gameOverModal .card button{width:100%;margin-top:9px}
.hit-tag{position:absolute;font-weight:900;pointer-events:none;font-size:15px;animation:hpop .45s ease forwards}@keyframes hpop{from{opacity:1;transform:scale(1.2) translateY(0)}to{opacity:0;transform:scale(.8) translateY(-30px)}}
#lyricsBody{flex:1;overflow-y:auto;padding:16px 4px;display:flex;flex-direction:column;gap:16px;text-align:center;overscroll-behavior:contain}.lyr-line{font-size:16px;font-weight:700;color:rgba(255,255,255,.45);transition:color .25s,transform .25s,font-size .25s;cursor:pointer;padding:4px 6px;border-radius:8px}.lyr-line.active{font-size:21px;font-weight:900;color:#ffffff;transform:scale(1.04);text-shadow:0 0 16px var(--a3)}.lyr-empty{margin:auto;color:var(--m);font-size:14px}
</style></head><body data-tab="library" data-theme="violet">
<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5d8f"/><stop offset="1" stop-color="var(--a)"/></linearGradient>
<symbol id="i-play" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></symbol><symbol id="i-pause" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></symbol><symbol id="i-prev" viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2.2v12H6zM18.5 6v12L9.8 12z"/></symbol><symbol id="i-next" viewBox="0 0 24 24"><path fill="currentColor" d="M15.8 6H18v12h-2.2zM5.5 6v12l8.7-6z"/></symbol>
<symbol id="i-heart" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 20.6c-1.6-.3-8.4-4.6-10-9.2C.8 7.7 2.8 4.6 6.1 4.6c2.2 0 3.6 1.2 4.4 2.5l1.5 2.4 1.5-2.4c.8-1.3 2.2-2.5 4.4-2.5 3.3 0 5.3 3.1 4.1 6.8-1.6 4.6-8.4 8.9-10 9.2z"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.6 16.6L21 21"/></g></symbol><symbol id="i-gear" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.2 2.6 2.8-.6 1 2.7 2.8.7-.6 2.8 2 2-2 2 .6 2.8-2.8.7-1 2.7-2.8-.6L12 21.2l-1.2-2.6-2.8.6-1-2.7-2.8-.7.6-2.8-2-2 2-2-.6-2.8 2.8-.7 1-2.7 2.8.6z" stroke-linejoin="round"/></g></symbol>
<symbol id="i-dice" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle cx="8.4" cy="8.4" r="1.5"/><circle cx="15.6" cy="8.4" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="8.4" cy="15.6" r="1.5"/><circle cx="15.6" cy="15.6" r="1.5"/></g></symbol>
<symbol id="i-queue" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 6h16M4 11h16M4 16h9"/></g><path fill="currentColor" d="M16.5 14.5v6l5-3z"/></symbol><symbol id="i-close" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></symbol><symbol id="i-down" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 9l6 6 6-6"/></symbol><symbol id="i-up" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M6 15l6-6 6 6"/></symbol><symbol id="i-left" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M21 3L3 10.5l7 3 3 7L21 3zM10 13.5L21 3"/></symbol><symbol id="i-link" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M10 14a5 5 0 007.1 0l2.4-2.4a5 5 0 00-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 00-7.1 0l-2.4 2.4a5 5 0 007.1 7.1L13 18.1"/></g></symbol><symbol id="i-info" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></symbol>
<symbol id="i-trash" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4.8a.8.8 0 01.8-.8h4.4a.8.8 0 01.8.8V7M6.5 7l1 12.2a1 1 0 001 .8h7a1 1 0 001-.8L17.5 7M10 11v5M14 11v5"/></g></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 5v14M5 12h14"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M4.5 12.5l5 5L19.5 7"/></symbol>
<symbol id="i-shuffle" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3.5c5.5 0 8 12 13.5 12H21M3 18h3.5c2.2 0 3.8-1.9 5.2-4M13.3 8.2C14.7 6.9 16.3 6 18 6h3"/><path d="M18.5 3.5L21 6l-2.5 2.5M18.5 15.5L21 18l-2.5 2.5"/></g></symbol><symbol id="i-repeat" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5L20 5.5l-3 3M4 11V9.5a4 4 0 014-4h12M7 21.5l-3-3 3-3M20 13v1.5a4 4 0 01-4 4H4"/></g></symbol>
<symbol id="i-note" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M9 18.5V5.5l11-2v12.5"/><circle cx="6.5" cy="18.5" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/></symbol><symbol id="i-disc" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/></g></symbol><symbol id="i-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/></g></symbol><symbol id="i-alert" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3.5L22 20H2z" stroke-linejoin="round"/><path d="M12 10v4.5"/></g><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/></symbol><symbol id="i-layers" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></g></symbol><symbol id="i-game" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 9h12a4 4 0 014 4v3a3 3 0 01-5.4 1.8L15 16H9l-1.6 1.8A3 3 0 012 16v-3a4 4 0 014-4z"/><path d="M8 12v3M6.5 13.5h3M15.5 12.5h.01M17.5 14.5h.01" stroke-linecap="round"/></g></symbol>
<symbol id="i-lyrics" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 6h16M4 12h11M4 18h14"/><circle cx="18" cy="12" r="2.2" fill="currentColor"/></symbol>
</defs></svg>
<div id="bg"></div>
<header id="top"><div class="logo">G</div><div class="wm">GROVE</div><div class="sp"></div><button class="ib" id="setBtn"><svg class="ic"><use href="#i-gear"/></svg></button></header>
<div id="setSheet" class="sheet"><div class="panel"><div class="grip"></div><button class="ib" id="setClose" style="position:absolute;top:12px;inset-inline-end:14px;width:32px;height:32px"><svg class="ic sm"><use href="#i-close"/></svg></button>
<div class="set-tabs" id="setTabs"><button class="cur" data-set-tab="theme">🎨 ظاهر</button><button data-set-tab="visual">🎛 ویژوال</button><button data-set-tab="lang">🌐 زبان</button><button data-set-tab="opt">⚙️ گزینه‌ها</button></div>
<div class="set-view cur" id="sv-theme"><div class="set-sec"><h4 data-i18n="appearance">ظاهر و تم</h4><div class="themes" id="themeGrid"></div></div></div>
<div class="set-view" id="sv-visual"><div class="set-sec"><h4 data-i18n="visualStyle">سبک ویژوال پلیر</h4><div class="vs" id="vsGrid"></div></div></div>
<div class="set-view" id="sv-lang"><div class="set-sec"><h4 data-i18n="language">زبان</h4><div class="langs" id="langList"></div></div></div>
<div class="set-view" id="sv-opt"><div class="set-sec"><h4 data-i18n="options">گزینه‌ها</h4>
<div class="sw-row"><span data-i18n="dynTint">رنگ پویا از کاور</span><span class="tg" id="tgTint"></span></div>
<div class="sw-row"><span data-i18n="animations">انیمیشن‌ها و ذرات</span><span class="tg" id="tgAnim"></span></div></div>
<div class="set-sec"><h4 data-i18n="about">درباره</h4><div style="display:flex;gap:7px"><button class="btn g" id="aboutCh" style="flex:1"><svg class="ic sm"><use href="#i-link"/></svg><span data-i18n="channel">کانال</span></button><button class="btn g" id="aboutBot" style="flex:1"><svg class="ic sm"><use href="#i-send"/></svg><span data-i18n="bot">ربات</span></button></div></div></div>
</div></div>
<main><div class="stats"><span class="stat"><svg class="ic"><use href="#i-note"/></svg><b id="statSongs">0</b><span data-i18n="songs">آهنگ</span></span><span class="stat"><svg class="ic"><use href="#i-disc"/></svg><b id="statGenres">0</b><span data-i18n="genres">ژانر</span></span><button class="btn p" id="randomBtn" style="padding:8px 14px;font-size:12px"><svg class="ic sm"><use href="#i-dice"/></svg><span data-i18n="random">تصادفی</span></button></div>
<section id="toolbar"><div id="tabs"><button data-tab="library" class="cur"><svg class="ic"><use href="#i-note"/></svg><span data-i18n="library">کتابخانه</span><em id="cntLib">0</em></button><button data-tab="favorites"><svg class="ic"><use href="#i-heart"/></svg><span data-i18n="favorites">علاقه‌مندی</span><em id="cntFav">0</em></button><button data-tab="playlists"><svg class="ic"><use href="#i-layers"/></svg><span data-i18n="playlists">پلی‌لیست</span><em id="cntPl">0</em></button><button data-tab="recent"><svg class="ic"><use href="#i-clock"/></svg><span data-i18n="recent">اخیر</span><em id="cntRec">0</em></button></div><div class="tools"><div class="search"><svg class="ic"><use href="#i-search"/></svg><input id="q" type="search" autocomplete="off" enterkeyhint="search" data-i18n-ph="searchPh" placeholder="نام آهنگ یا خواننده…"><button id="qc"><svg class="ic sm"><use href="#i-close"/></svg></button></div><div class="dd" id="sortWrap"><button class="dd-btn" id="sortBtn"><span id="sortLbl">عنوان</span><svg class="ic sm"><use href="#i-down"/></svg></button><div class="dd-menu" id="sortMenu"><button data-sort="title" class="cur" data-i18n="sortTitle">عنوان</button><button data-sort="artist" data-i18n="sortArtist">خواننده</button><button data-sort="newest" data-i18n="sortNewest">جدیدترین</button></div></div></div></section>
<div class="hscroll" id="chips"></div>
<section id="plHero"><button class="ib" id="plBack"><svg class="ic"><use href="#i-left"/></svg></button><div id="plCover"></div><div style="flex:1;min-width:0"><div id="plName"></div><div id="plCount"></div><div class="pl-btns"><button class="btn p" id="plPlay"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playAll">پخش همه</span></button><button class="btn" id="plShuffle"><svg class="ic sm"><use href="#i-shuffle"/></svg><span data-i18n="shuffleAll">شافل</span></button></div></div></section>
<div id="listHead"><span id="listTitle">کتابخانه</span><span id="listCount"></span><span class="sp"></span><button class="btn g head-btn" id="playAllBtn"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playAll">پخش همه</span></button><button class="btn g head-btn" id="shuffleAllBtn"><svg class="ic sm"><use href="#i-shuffle"/></svg><span data-i18n="shuffleAll">شافل</span></button><button class="btn g head-btn" id="clearRecentBtn"><svg class="ic sm"><use href="#i-trash"/></svg><span data-i18n="clearAll">پاک‌کردن</span></button><button class="btn p head-btn" id="newPlBtn"><svg class="ic sm"><use href="#i-plus"/></svg><span data-i18n="newPlaylist">پلی‌لیست جدید</span></button></div>
<section id="list"></section><div id="more" hidden><button class="btn" id="moreBtn"><svg class="ic sm"><use href="#i-down"/></svg><span data-i18n="loadMore">نمایش بیشتر</span></button><span id="moreInfo"></span></div><footer id="foot">GROVE STREET MUSIC</footer></main>
<div id="selBar" hidden><span id="selCount">0</span><button class="btn" id="selQueue"><svg class="ic sm"><use href="#i-queue"/></svg><span data-i18n="addToQueue">افزودن به صف</span></button><button class="btn" id="selPl"><svg class="ic sm"><use href="#i-layers"/></svg><span data-i18n="playlist">پلی‌لیست</span></button><button class="btn bad" id="selDel" style="border-color:var(--bad);color:var(--bad)"><svg class="ic sm"><use href="#i-trash"/></svg><span data-i18n="remove">حذف</span></button><button class="ib" id="selCancel"><svg class="ic"><use href="#i-close"/></svg></button></div>
<div id="player" hidden><div id="pGrip"></div><div class="seek" id="pSeek"><div class="seek-fill"></div></div><div id="pThumb"></div><div id="pMeta"><div id="pTitle"></div><div id="pArtist"></div></div><div class="pc"><button class="ib" id="pPrev"><svg class="ic"><use href="#i-prev"/></svg></button><button class="play" id="pPlay"><svg class="ic"><use id="pPlayIco" href="#i-play"/></svg></button><button class="ib" id="pNext"><svg class="ic"><use href="#i-next"/></svg></button><button class="ib" id="pQueueBtn"><svg class="ic"><use href="#i-queue"/></svg><span class="badge" id="pQueueCnt">0</span></button><button class="ib" id="pExpand"><svg class="ic"><use href="#i-up"/></svg></button></div></div>
<div id="np"><div id="npScroll"><div class="np-top"><button class="ib" id="npClose"><svg class="ic"><use href="#i-down"/></svg></button><span class="lbl" data-i18n="nowPlaying">در حال پخش</span><button class="ib" id="npInfo"><svg class="ic"><use href="#i-info"/></svg></button></div><div id="npArtWrap"><div id="npGlow"></div><div class="stage" id="stage"></div></div><div><div id="npTitle"></div><div id="npArtist"></div><div id="npBadges"></div></div><div class="seek" id="npSeek"><div class="seek-fill"></div><div class="seek-knob"></div></div><div class="times"><span id="npCur">0:00</span><span id="npDur">0:00</span></div><div class="nc"><button class="ib" id="npShuffle"><svg class="ic"><use href="#i-shuffle"/></svg></button><button class="ib" id="npPrev"><svg class="ic lg"><use href="#i-prev"/></svg></button><button class="play" id="npPlay"><svg class="ic"><use id="npPlayIco" href="#i-play"/></svg></button><button class="ib" id="npNext"><svg class="ic lg"><use href="#i-next"/></svg></button><button class="ib" id="npRepeat"><svg class="ic"><use href="#i-repeat"/></svg><span class="badge" id="npRepeatOne" hidden>1</span></button></div><div class="na"><button class="ib heart" id="npFav"><svg class="ic"><use href="#i-heart"/></svg></button><button class="ib" id="npPl"><svg class="ic"><use href="#i-layers"/></svg></button><button class="btn p" id="npSend"><svg class="ic sm"><use href="#i-send"/></svg><span data-i18n="sendTg">ارسال به تلگرام</span></button><button class="ib" id="npLyrics" title="متن ترانه"><svg class="ic"><use href="#i-lyrics"/></svg></button><button class="ib" id="npGame" title="بازی ریتمیک"><svg class="ic"><use href="#i-game"/></svg></button><button class="ib" id="npChannel" hidden><svg class="ic"><use href="#i-link"/></svg></button></div></div></div>
<div id="queuePanel"><div id="queueScroll"><div class="qp-top"><button class="ib" id="queueBack"><svg class="ic"><use href="#i-left"/></svg></button><h3 data-i18n="upNext">صف پخش</h3><span class="sp"></span><button class="btn g" id="npClearQueue"><svg class="ic sm"><use href="#i-trash"/></svg></button></div><div id="queueList"></div></div></div>
<div id="scrim"></div>
<div id="dwSheet" class="sheet"><div class="panel"><div class="grip"></div><button class="ib" id="dwClose" style="position:absolute;top:12px;inset-inline-end:14px;width:32px;height:32px"><svg class="ic sm"><use href="#i-close"/></svg></button><div class="dw-head"><div id="dwArt"></div><div class="meta"><div id="dwTitle"></div><div id="dwArtist"></div><div id="dwBadges"></div></div></div><div id="dwMeta"></div><div class="dw-actions"><button class="btn p w" id="dwPlay"><svg class="ic sm"><use href="#i-play"/></svg><span data-i18n="playNow">پخش</span></button><div class="grid"><button class="btn" id="dwNext"><svg class="ic sm"><use href="#i-next"/></svg><span data-i18n="playNext">پخش بعدی</span></button><button class="btn" id="dwQueue"><svg class="ic sm"><use href="#i-queue"/></svg><span data-i18n="addToQueue">افزودن به صف</span></button></div><div class="grid"><button class="btn" id="dwPl"><svg class="ic sm"><use href="#i-layers"/></svg><span data-i18n="addToPlaylist">افزودن به پلی‌لیست</span></button><button class="btn" id="dwChannel" hidden><svg class="ic sm"><use href="#i-link"/></svg><span data-i18n="viewChannel">پست کانال</span></button></div></div></div></div>
<div id="modal"><button class="ib" id="modalClose"><svg class="ic sm"><use href="#i-close"/></svg></button><div id="modalTitle"></div><div id="modalBody"></div><div id="modalActions"></div></div>
<div id="toasts"></div>
<div id="gameScreen"><div class="gs-top"><button class="ib" id="gamePauseBtn">⏸</button><div style="flex:1;min-width:0;margin:0 8px"><div class="gs-title" id="gtTitle">Title</div><div class="gs-artist" id="gtArtist">Artist</div></div><button class="ib" id="gameDiffBtn" style="font-size:11px;font-weight:900">NORM</button></div><canvas id="gameCanvas"></canvas><div id="gameLanes"><button data-l="0">◀</button><button data-l="1">▼</button><button data-l="2">▲</button><button data-l="3">▶</button></div><div id="gameHud"><span>امتیاز: <b id="gameScore">0</b></span><span>کمبو: <b id="gameCombo">0</b></span><span>رکورد: <b id="gameHi">0</b></span></div></div>
<div id="gamePause"><div class="card"><h3>بازی متوقف شد</h3><button class="btn p w" id="gpResume">▶ ادامه بازی</button><button class="btn w" id="gpRestart">🔄 شروع دوباره</button><button class="btn bad w" id="gpExit" style="border-color:var(--bad);color:var(--bad)">❌ خروج از بازی</button></div></div>
<div id="gameOverModal"><div class="card"><h3>بازی پایان یافت!</h3><p style="margin:10px 0;color:var(--m)">امتیاز شما: <b id="govScore" style="color:var(--a3);font-size:18px">0</b></p><button class="btn p w" id="govRestart">🔄 بازی دوباره</button><button class="btn w" id="govExit">بازگشت به آهنگ‌ها</button></div></div>
<div id="lyricsScreen"><div class="gs-top"><span style="font-size:11px;font-weight:900;letter-spacing:.15em;color:var(--f)">LYRICS</span><div style="flex:1;text-align:center"><div id="lyrTitle" style="font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div><div id="lyrArtist" style="font-size:11px;color:var(--m)"></div></div><button class="ib" id="lyricsClose"><svg class="ic sm"><use href="#i-close"/></svg></button></div><div id="lyricsBody"><div class="lyr-empty">در حال بارگذاری متن ترانه…</div></div></div>

<script>
'use strict';
var CHANNEL='${CHANNEL_USERNAME}',BOT='${BOT_USERNAME}';var TG=window.Telegram&&Telegram.WebApp?Telegram.WebApp:null;var $=function(i){return document.getElementById(i)};var LIMIT=20;
var FLAGS={fa:'<svg class="flag" viewBox="0 0 36 27"><rect width="36" height="9" fill="#239f40"/><rect y="9" width="36" height="9" fill="#fff"/><rect y="18" width="36" height="9" fill="#da0000"/><circle cx="18" cy="13.5" r="3" fill="#da0000"/></svg>',en:'<svg class="flag" viewBox="0 0 36 27"><rect width="36" height="27" fill="#012169"/><path d="M0 0l36 27M36 0L0 27" stroke="#fff" stroke-width="6"/><path d="M0 0l36 27M36 0L0 27" stroke="#C8102E" stroke-width="2.5"/><path d="M18 0v27M0 13.5h36" stroke="#fff" stroke-width="9"/><path d="M18 0v27M0 13.5h36" stroke="#C8102E" stroke-width="5"/></svg>',ru:'<svg class="flag" viewBox="0 0 36 27"><rect width="36" height="9" fill="#fff"/><rect y="9" width="36" height="9" fill="#0039a6"/><rect y="18" width="36" height="9" fill="#d52b1e"/></svg>',ar:'<svg class="flag" viewBox="0 0 36 27"><rect width="36" height="27" fill="#165d31"/><rect x="6" y="9" width="24" height="3" rx="1.5" fill="#fff"/><rect x="10" y="16" width="16" height="2" rx="1" fill="#fff"/></svg>'};
var I18N={fa:{library:'کتابخانه',favorites:'علاقه‌مندی',playlists:'پلی‌لیست',recent:'اخیر',searchPh:'نام آهنگ یا خواننده…',sortTitle:'عنوان',sortArtist:'خواننده',sortNewest:'جدیدترین',all:'همه',random:'تصادفی',songs:'آهنگ',genres:'ژانر',loadMore:'نمایش بیشتر',loading:'در حال بارگذاری…',showing:'{a} از {b}',tracks:'{n} آهنگ',track:'۱ آهنگ',noResults:'چیزی پیدا نشد',noResultsSub:'عبارت دیگری را امتحان کنید.',clearFilters:'پاک‌کردن فیلترها',noFavs:'هنوز علاقه‌مندی ندارید',noFavsSub:'روی قلب هر آهنگ بزنید.',noRecent:'تاریخچه خالی است',noRecentSub:'هر آهنگی که پخش کنید اینجا ثبت می‌شود.',clearAll:'پاک‌کردن',playAll:'پخش همه',shuffleAll:'شافل',newPlaylist:'پلی‌لیست جدید',rename:'تغییر نام',addToPlaylist:'افزودن به پلی‌لیست',playlistNamePh:'نام پلی‌لیست…',addedToPlaylist:'{n} آهنگ به «{p}» اضافه شد',playlistCreated:'پلی‌لیست ساخته شد',playlistRenamed:'نام تغییر کرد',playlistDeleted:'پلی‌لیست حذف شد',trackRemoved:'آهنگ حذف شد',sendTg:'ارسال به تلگرام',sentTg:'به چت شما ارسال شد ✓',sendFail:'ارسال ناموفق بود',demoSend:'ارسال فقط داخل ربات فعال است.',retry:'تلاش دوباره',errTitle:'خطا در بارگذاری',errSub:'ارتباط با سرور برقرار نشد.',upNext:'صف پخش',queueEmpty:'صف خالی است',nowPlaying:'در حال پخش',artist:'خواننده',title:'عنوان',album:'آلبوم',genre:'ژانر',released:'انتشار',duration:'مدت',viewChannel:'پست کانال',fav:'علاقه‌مندی',unfav:'حذف از علاقه‌مندی',addToQueue:'افزودن به صف',playNext:'پخش بعدی',playNow:'پخش',addedQueue:'{n} آهنگ به صف اضافه شد',removedFav:'از علاقه‌مندی‌ها حذف شد',removedQueue:'از صف حذف شد',queueCleared:'صف خالی شد',recentCleared:'تاریخچه پاک شد',undo:'بازگردانی',save:'ذخیره',cancel:'انصراف',playFail:'پخش ممکن نشد — دوباره بزنید',buffering:'در حال بافر…',noAudio:'فایل صوتی در دسترس نیست.',agoNow:'الان',agoMin:'{n} دقیقه پیش',agoHr:'{n} ساعت پیش',agoDay:'{n} روز پیش',appearance:'ظاهر',visualStyle:'سبک ویژوال پلیر',language:'زبان',options:'گزینه‌ها',dynTint:'رنگ پویا از کاور',animations:'انیمیشن‌ها و ذرات',about:'درباره',channel:'کانال',bot:'ربات',remove:'حذف',selected:'{n} انتخاب شد',confirmRemove:'حذف از «{p}»؟',confirmRemoveSub:'این آهنگ از پلی‌لیست حذف می‌شود.',yes:'بله، حذف شود',no:'خیر',inPlaylist:'موجود در پلی‌لیست',vsVinyl:'دیسک',vsCassette:'کاست',vsWave:'ویوفرُم',vsOrb:'اورب',settings:'تنظیمات',plDeleted:'پلی‌لیست حذف شد',adminOnly:'حذف از کتابخانه فقط برای ادمین',noLyrics:'متنی پیدا نشد',noLyricsSub:'برای این آهنگ متن ترانه‌ای ثبت نشده است.'},
en:{library:'Library',favorites:'Favorites',playlists:'Playlists',recent:'Recent',searchPh:'Song or artist…',sortTitle:'Title',sortArtist:'Artist',sortNewest:'Newest',all:'All',random:'Random',songs:'tracks',genres:'genres',loadMore:'Load more',loading:'Loading…',showing:'{a} of {b}',tracks:'{n} tracks',track:'1 track',noResults:'Nothing found',noResultsSub:'Try another phrase.',clearFilters:'Clear filters',noFavs:'No favorites yet',noFavsSub:'Tap the heart on any track.',noRecent:'History is empty',noRecentSub:'Everything you play appears here.',clearAll:'Clear',playAll:'Play all',shuffleAll:'Shuffle',newPlaylist:'New playlist',rename:'Rename',addToPlaylist:'Add to playlist',playlistNamePh:'Playlist name…',addedToPlaylist:'{n} tracks added to “{p}”',playlistCreated:'Playlist created',playlistRenamed:'Playlist renamed',playlistDeleted:'Playlist deleted',trackRemoved:'Track removed',sendTg:'Send to Telegram',sentTg:'Sent to your chat ✓',sendFail:'Could not send',demoSend:'Sending works only inside the bot.',retry:'Retry',errTitle:'Loading failed',errSub:'Could not reach the server.',upNext:'Up next',queueEmpty:'Queue is empty',nowPlaying:'Now playing',artist:'Artist',title:'Title',album:'Album',genre:'Genre',released:'Released',duration:'Duration',viewChannel:'Channel post',fav:'Favorite',unfav:'Unfavorite',addToQueue:'Add to queue',playNext:'Play next',playNow:'Play now',addedQueue:'{n} tracks added to queue',removedFav:'Removed from favorites',removedQueue:'Removed from queue',queueCleared:'Queue cleared',recentCleared:'History cleared',undo:'Undo',save:'Save',cancel:'Cancel',playFail:'Playback blocked — tap again',buffering:'Buffering…',noAudio:'Audio unavailable.',agoNow:'now',agoMin:'{n}m ago',agoHr:'{n}h ago',agoDay:'{n}d ago',appearance:'Appearance',visualStyle:'Player visual',language:'Language',options:'Options',dynTint:'Dynamic tint from cover',animations:'Animations & particles',about:'About',channel:'Channel',bot:'Bot',remove:'Delete',selected:'{n} selected',confirmRemove:'Remove from “{p}”?',confirmRemoveSub:'The track will be removed from this playlist.',yes:'Yes, remove',no:'No',inPlaylist:'In playlist',vsVinyl:'Vinyl',vsCassette:'Cassette',vsWave:'Waveform',vsOrb:'Orb',settings:'Settings',plDeleted:'Playlist deleted',adminOnly:'Library delete is admin-only',noLyrics:'No lyrics found',noLyricsSub:'No lyrics available for this song.'},
ru:{library:'Библиотека',favorites:'Избранное',playlists:'Плейлисты',recent:'Недавние',searchPh:'Трек или исполнитель…',sortTitle:'Название',sortArtist:'Исполнитель',sortNewest:'Новые',all:'Все',random:'Случайный',songs:'треков',genres:'жанров',loadMore:'Ещё',loading:'Загрузка…',showing:'{a} из {b}',tracks:'{n} треков',track:'1 трек',noResults:'Ничего не найдено',noResultsSub:'Попробуйте другой запрос.',clearFilters:'Сбросить',noFavs:'Нет избранного',noFavsSub:'Нажмите сердечко.',noRecent:'История пуста',noRecentSub:'Треки появятся здесь.',clearAll:'Очистить',playAll:'Играть всё',shuffleAll:'Шафл',newPlaylist:'Новый плейлист',rename:'Переименовать',addToPlaylist:'В плейлист',playlistNamePh:'Название…',addedToPlaylist:'Добавлено в «{p}»: {n}',playlistCreated:'Создан',playlistRenamed:'Переименован',playlistDeleted:'Удалён',trackRemoved:'Трек удалён',sendTg:'Отправить',sentTg:'Отправлено ✓',sendFail:'Ошибка отправки',demoSend:'Только внутри бота.',retry:'Повторить',errTitle:'Ошибка',errSub:'Сервер недоступен.',upNext:'Далее',queueEmpty:'Очередь пуста',nowPlaying:'Сейчас играет',artist:'Исполнитель',title:'Название',album:'Альбом',genre:'Жанр',released:'Релиз',duration:'Длительность',viewChannel:'Пост',fav:'В избранное',unfav:'Убрать',addToQueue:'В очередь',playNext:'Следующим',playNow:'Играть',addedQueue:'В очередь: {n}',removedFav:'Убрано',removedQueue:'Убрано',queueCleared:'Очередь очищена',recentCleared:'История очищена',undo:'Вернуть',save:'Сохранить',cancel:'Отмена',playFail:'Нажмите ещё раз',buffering:'Буфер…',noAudio:'Аудио недоступно.',agoNow:'сейчас',agoMin:'{n} мин',agoHr:'{n} ч',agoDay:'{n} дн',appearance:'Вид',visualStyle:'Визуал плеера',language:'Язык',options:'Опции',dynTint:'Динамический оттенок',animations:'Анимации',about:'О приложении',channel:'Канал',bot:'Бот',remove:'Удалить',selected:'Выбрано: {n}',confirmRemove:'Убрать из «{p}»?',confirmRemoveSub:'Трек будет удалён из плейлиста.',yes:'Да, убрать',no:'Нет',inPlaylist:'В плейлисте',vsVinyl:'Винил',vsCassette:'Кассета',vsWave:'Волна',vsOrb:'Сфера',settings:'Настройки',plDeleted:'Плейлист удалён',adminOnly:'Удаление только для админа',noLyrics:'Текст не найден',noLyricsSub:'Для этого трека нет текста.'},
ar:{library:'المكتبة',favorites:'المفضلة',playlists:'قوائم',recent:'الأخيرة',searchPh:'أغنية أو فنان…',sortTitle:'العنوان',sortArtist:'الفنان',sortNewest:'الأحدث',all:'الكل',random:'عشوائي',songs:'أغنية',genres:'نوع',loadMore:'المزيد',loading:'جارٍ التحميل…',showing:'{a} من {b}',tracks:'{n} أغنية',track:'أغنية واحدة',noResults:'لا نتائج',noResultsSub:'جرّب عبارة أخرى.',clearFilters:'مسح الفلاتر',noFavs:'لا مفضلات',noFavsSub:'اضغط القلب.',noRecent:'السجل فارغ',noRecentSub:'كل ما تشغله يظهر هنا.',clearAll:'مسح',playAll:'تشغيل الكل',shuffleAll:'عشوائي',newPlaylist:'قائمة جديدة',rename:'إعادة تسمية',addToPlaylist:'إضافة إلى قائمة',playlistNamePh:'اسم القائمة…',addedToPlaylist:'أُضيفت {n} إلى «{p}»',playlistCreated:'أُنشئت',playlistRenamed:'تمت التسمية',playlistDeleted:'حُذفت',trackRemoved:'أُزيلت',sendTg:'إرسال',sentTg:'أُرسلت ✓',sendFail:'تعذّر الإرسال',demoSend:'داخل البوت فقط.',retry:'إعادة',errTitle:'فشل التحميل',errSub:'تعذّر الوصول.',upNext:'التالي',queueEmpty:'القائمة فارغة',nowPlaying:'قيد التشغيل',artist:'الفنان',title:'العنوان',album:'الألبوم',genre:'النوع',released:'الإصدار',duration:'المدة',viewChannel:'منشور',fav:'مفضلة',unfav:'إزالة',addToQueue:'للانتظار',playNext:'تالياً',playNow:'تشغيل',addedQueue:'أُضيفت {n}',removedFav:'أُزيلت من المفضلة',removedQueue:'أُزيلت',queueCleared:'أُفرغت',recentCleared:'مُسح السجل',undo:'تراجع',save:'حفظ',cancel:'إلغاء',playFail:'اضغط مرة أخرى',buffering:'تخزين…',noAudio:'الصوت غير متاح.',agoNow:'الآن',agoMin:'قبل {n} د',agoHr:'قبل {n} س',agoDay:'قبل {n} يوم',appearance:'المظهر',visualStyle:'شكل المشغل',language:'اللغة',options:'خيارات',dynTint:'لون ديناميكي',animations:'الحركات',about:'حول',channel:'القناة',bot:'البوت',remove:'حذف',selected:'تم تحديد {n}',confirmRemove:'إزالة من «{p}»؟',confirmRemoveSub:'ستُزال الأغنية من القائمة.',yes:'نعم، أزل',no:'لا',inPlaylist:'في القائمة',vsVinyl:'قرص',vsCassette:'كاسيت',vsWave:'موجة',vsOrb:'كرة',settings:'الإعدادات',plDeleted:'حُذفت القائمة',adminOnly:'الحذف للمدير فقط',noLyrics:'لم يتم العثور على كلمات',noLyricsSub:'لا توجد كلمات متاحة لهذه الأغنية.'}};
var THEMES=[['violet','Violet Noir','#a855f7','#e0aaff'],['rose','Rose Noir','#ff4d8d','#ffa8c5'],['ocean','Deep Ocean','#38bdf8','#a5e3ff'],['forest','Forest Noir','#34d399','#a7f3d0'],['amber','Amber Noir','#f59e0b','#fde68a'],['mono','Mono Slate','#c4b5fd','#e6e0ff'],['neon','Neon Dusk','#c026d3','#f0abfc']];
var SEED=[['Kordhell','Murder In My Mind','Phonk, Drift',2022,141],['DVRST','Close Eyes','Phonk',2021,154],['Interworld','Metamorphosis','Phonk, Wave',2021,175],['The Weeknd','Blinding Lights','Pop, Synthwave',2019,200],['Dua Lipa','Levitating','Pop, Disco',2020,203],['Eminem','Lose Yourself','Hip-Hop, Rap',2002,326],['Arctic Monkeys','Do I Wanna Know?','Indie Rock',2013,272],['Linkin Park','Numb','Rock, Alternative',2003,187],['Shadmehr Aghili','Taghdir','Persian Pop',2009,261],['Mohsen Yeganeh','Behet Ghol Midam','Persian Pop',2016,281],['Googoosh','Talagh','Persian Pop, Classic',1976,240],['Hayedeh','Soghati','Persian Traditional',1984,312],['Daft Punk','Get Lucky','Electronic, Disco',2013,369],['Avicii','Wake Me Up','Electronic, House',2013,249],['deadmau5','Strobe','Electronic, Progressive House',2009,637],['Sade','Smooth Operator','R&B, Soul',1984,299],['John Legend','All of Me','R&B, Soul',2013,269],['Frank Sinatra','Fly Me to the Moon','Jazz',1964,147],['Ludovico Einaudi','Experience','Classical',2013,315],['Metallica','Nothing Else Matters','Metal',1991,388],['Johnny Cash','Hurt','Country',2002,218],['Kino','Gruppa Krovi','Rock, Post-Punk',1988,286],['Molchat Doma','Sudno','Post-Punk, Electronic',2018,141],['Amr Diab','Tamally Maak','Arabic Pop',2000,263],['Fairuz','Kifak Inta','Arabic, Classical',1991,300]];
function bucketOf(g){g=String(g||'').toLowerCase();if(/phonk|funk/.test(g))return'Phonk / Funk';if(/jazz|classic|orchestra/.test(g))return'Jazz / Classical';if(/hip|rap|trap|drill|grime|pop|rock|grunge|punk|emo|alternative/.test(g))return'Hip-Hop / Pop / Rock';if(/electronic|edm|house|techno|trance|dubstep|dnb|synthwave|electro|dance/.test(g))return'Electronic';if(/metal/.test(g))return'Metal';if(/country|bluegrass/.test(g))return'Country';if(/r ?& ?b|rnb|soul/.test(g))return'R&B / Soul';return'Other'}
var SEED_SONGS=SEED.map(function(r,i){return{id:9000+i,artist:r[0],title:r[1],genre:r[2],year:r[3],dur:r[4],bucket:bucketOf(r[2]),demo:true}});
var BC={'Phonk / Funk':'#e0aaff','Hip-Hop / Pop / Rock':'#ffc857','Electronic':'#4cc9f0','Jazz / Classical':'#c4b5fd','Metal':'#ff5c5c','Country':'#fb923c','R&B / Soul':'#3ddc97','Other':'#a78bfa'};
var S={lang:'fa',theme:'violet',vs:'vinyl',tint:true,anim:true,tab:'library',genre:'All',q:'',sort:'title',page:0,pages:1,total:0,songs:[],loading:false,error:false,demo:false,genres:[],favs:{},recent:[],queue:[],qi:-1,epoch:0,playing:false,buf:false,dur:0,cur:0,shuffle:false,repeat:0,playlists:[],activePl:null,drawerSong:null,npOpen:false,queueOpen:false,seekDrag:false,selectMode:false,sel:{},ctx:[],ctxI:-1,renderedSongId:null,renderedVs:null,lyricsOpen:false,lyricsData:null,gameOpen:false};
var cache={},detailCache={},audio=new Audio(),AC=null,audioAnalyser=null,audioFreq=null,playMode=null,unlocked=false,searchTimer=null,saveTimer=null,modalState=null,scrollY=0,lockCount=0,lpTimers={},sheetStack=[],abortCtrl=null;audio.preload='metadata';
function t(k){var d=I18N[S.lang]||I18N.en;return d[k]||I18N.en[k]||k}function tf(k,n){return t(k).replace('{n}',fmt(n))}function fmt(n){try{return Number(n||0).toLocaleString(S.lang==='fa'?'fa-IR':S.lang)}catch(e){return String(n)}}function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}function ico(n,c){return'<svg class="ic '+(c||'')+'"><use href="#i-'+n+'"/></svg>'}function hashStr(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}function fmtTime(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}function haptic(k){try{if(TG&&TG.HapticFeedback){if(k==='success'||k==='error')TG.HapticFeedback.notificationOccurred(k);else TG.HapticFeedback.impactOccurred(k||'light')}}catch(e){}}function bcolor(b){return BC[b]||BC.Other}function artColors(s){var h=hashStr(String(s.id)+'|'+s.title+'|'+s.artist),b=bcolor(s.bucket||bucketOf(s.genre)),p=[[b,'#7c3aed'],[b,'#4cc9f0'],['#5b21b6',b],[b,'#ff5d8f'],['#e0aaff',b]][h%5];return{css:'linear-gradient('+(100+h%140)+'deg,'+p[0]+','+p[1]+')',a:p[0],b:p[1]}}function initials(s){var w=String(s.title||'?').trim().split(/\s+/);return((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase()}function badgeText(s){return String(s.genre||'').split(',')[0].trim()||t('all')}function ago(ts){var d=Math.max(0,Date.now()-ts);if(d<60000)return t('agoNow');if(d<3600000)return tf('agoMin',Math.floor(d/60000));if(d<86400000)return tf('agoHr',Math.floor(d/3600000));return tf('agoDay',Math.floor(d/86400000))}function curSong(){return S.queue[S.qi]||null}function isFav(id){return!!S.favs[id]}function uid(){return'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}function activePl(){return S.playlists.find(function(p){return p.id===S.activePl})||null}function plInitials(n){var w=String(n||'GR').trim().split(/\s+/);return((w[0]||'G')[0]+(w[1]?w[1][0]:'')).toUpperCase()}function plCoverCss(p){var h=hashStr(p.id+p.name),c=['#7c3aed','#e0aaff','#4cc9f0','#ff5d8f','#5b21b6'];return'linear-gradient('+(110+h%120)+'deg,'+c[h%5]+','+c[(h+2)%5]+')'}
function inPlaylists(id){return S.playlists.filter(function(p){return p.tracks.some(function(x){return String(x.id)===String(id)})})}
function loadPrefs(){try{var p=JSON.parse(localStorage.getItem('grove.v5')||'null');if(!p)return;['lang','theme','vs','favs','recent','playlists'].forEach(function(k){if(p[k]!=null)S[k]=p[k]});S.tint=p.tint!==false;S.anim=p.anim!==false;if(Array.isArray(p.queue)){S.queue=p.queue.slice(0,200);S.qi=Math.min(p.qi==null?-1:p.qi,S.queue.length-1)}S.shuffle=!!p.shuffle;S.repeat=p.repeat||0}catch(e){}}
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(function(){try{localStorage.setItem('grove.v5',JSON.stringify({lang:S.lang,theme:S.theme,vs:S.vs,tint:S.tint,anim:S.anim,favs:S.favs,recent:S.recent.slice(0,60),queue:S.queue.slice(0,200),qi:S.qi,playlists:S.playlists,shuffle:S.shuffle,repeat:S.repeat}))}catch(e){}},300)}
function lockScroll(){if(lockCount++>0)return;scrollY=window.scrollY;document.body.classList.add('locked');document.body.style.top=-scrollY+'px'}
function unlockScroll(){if(--lockCount>0)return;lockCount=0;document.body.classList.remove('locked');document.body.style.top='';window.scrollTo(0,scrollY)}
function openSheet(id){var el=$(id);if(el.classList.contains('open'))return;el.classList.add('open');$('scrim').classList.add('show');sheetStack.push(id);lockScroll();updateBackBtn()}
function closeSheet(id){var el=$(id);if(!el||!el.classList.contains('open'))return;el.classList.remove('open');sheetStack=sheetStack.filter(function(x){return x!==id});syncScrim()}
function syncScrim(){var anyOpen=sheetStack.length>0||$('modal').classList.contains('open');$('scrim').classList.toggle('show',anyOpen);if(!anyOpen&&lockCount>0){while(lockCount>0)unlockScroll();}updateBackBtn()}
function updateBackBtn(){if(!TG||!TG.BackButton)return;var need=sheetStack.length>0||$('modal').classList.contains('open')||S.queueOpen||S.npOpen||S.lyricsOpen||S.gameOpen||(S.tab==='playlists'&&!!activePl());try{need?TG.BackButton.show():TG.BackButton.hide()}catch(e){}}
function apiGet(p){var c=new AbortController();var to=setTimeout(function(){c.abort()},12000);return fetch(p,{signal:c.signal,headers:{Accept:'application/json','Cache-Control':'no-cache'}}).then(function(r){clearTimeout(to);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).catch(function(e){clearTimeout(to);throw e})}
function syncLang(){if(!TG||!TG.initData)return Promise.resolve();return fetch('/api/app/lang',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TG.initData})}).then(function(r){return r.json()}).then(function(d){if(d&&I18N[d.lang]&&d.lang!==S.lang){S.lang=d.lang;persist();applyLang()}}).catch(function(){})}
function getDetail(id){if(detailCache[id])return Promise.resolve(detailCache[id]);if(S.demo)return Promise.resolve(SEED_SONGS.find(function(x){return x.id===id})||null);if(!Number.isInteger(Number(id))||Number(id)<=0)return Promise.resolve(null);return apiGet('/api/app/song?id='+encodeURIComponent(id)).then(function(d){detailCache[id]=d.song;return d.song}).catch(function(){return null})}
function demoQuery(){var q=S.q.toLowerCase(),a=SEED_SONGS.filter(function(s){return(S.genre==='All'||s.bucket===S.genre)&&(!q||s.title.toLowerCase().indexOf(q)>=0||s.artist.toLowerCase().indexOf(q)>=0)});a.sort(function(x,y){if(S.sort==='artist')return x.artist.toLowerCase()<y.artist.toLowerCase()?-1:1;if(S.sort==='newest')return y.id-x.id;return x.title.toLowerCase()<y.title.toLowerCase()?-1:1});return a}
function loadGenres(){return apiGet('/api/app/genres').then(function(d){S.demo=false;S.genres=[{name:'All',count:d.total}].concat((d.genres||[]).filter(function(g){return g.name!=='Other'}));S.total=d.total||0}).catch(function(){S.demo=true;var c={};SEED_SONGS.forEach(function(s){c[s.bucket]=(c[s.bucket]||0)+1});S.genres=[{name:'All',count:SEED_SONGS.length}].concat(Object.keys(c).map(function(k){return{name:k,count:c[k]}}).sort(function(a,b){return b.count-a.count}));S.total=SEED_SONGS.length;seedDemoPlaylists()}).then(function(){renderChips();renderStats()})}

function loadSongs(reset){
if(S.loading)return Promise.resolve();
if(reset){S.page=0;S.songs=[];S.error=false;if(abortCtrl)abortCtrl.abort();abortCtrl=new AbortController();}
var key=S.genre+'|'+S.q+'|'+S.sort+'|'+S.page;
if(reset&&cache[key]){S.songs=cache[key].songs;S.total=cache[key].total;S.pages=cache[key].pages;scheduleRender({all:1});return Promise.resolve();}
S.loading=true;
if(reset)renderList();else appendSkeletons();
renderMore();
var done=function(){S.loading=false;cache[key]={songs:S.songs.slice(),total:S.total,pages:S.pages};scheduleRender({all:1})};
if(S.demo)return new Promise(function(r){setTimeout(r,140)}).then(function(){var a=demoQuery();S.total=a.length;S.pages=Math.max(1,Math.ceil(a.length/LIMIT));S.page=Math.min(S.page,S.pages-1);S.songs=a.slice(0,(S.page+1)*LIMIT);done();});
var url='/api/app/songs?genre='+encodeURIComponent(S.genre)+'&q='+encodeURIComponent(S.q)+'&sort='+S.sort+'&page='+S.page+'&limit='+LIMIT;
return fetch(url,{signal:abortCtrl?abortCtrl.signal:undefined,headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(d){
S.total=d.total||0;S.pages=d.total_pages||1;S.page=d.page||0;
if(reset){S.songs=d.songs||[];done();}else{var newItems=d.songs||[];S.songs=S.songs.concat(newItems);removeSkeletons();appendRows(newItems);done();}
}).catch(function(err){if(err&&err.name==='AbortError')return;S.loading=false;removeSkeletons();if(reset&&!S.songs.length){S.error=true;renderList();renderMore();}else toast(t('errSub'),'bad');});
}
function loadMore(){if(S.loading||S.page>=S.pages-1)return Promise.resolve();S.page++;return loadSongs(false)}
function visibleSongs(){var a;if(S.tab==='library')a=S.songs;else if(S.tab==='favorites')a=Object.keys(S.favs).map(function(k){return S.favs[k]});else if(S.tab==='recent')a=S.recent.slice();else if(S.tab==='playlists'&&activePl())a=activePl().tracks.slice();else a=[];if(S.tab!=='library'){var q=S.q.toLowerCase();if(q)a=a.filter(function(s){return s.title.toLowerCase().indexOf(q)>=0||s.artist.toLowerCase().indexOf(q)>=0});if(S.tab!=='playlists')a=a.slice().sort(function(x,y){if(S.sort==='artist')return x.artist.toLowerCase()<y.artist.toLowerCase()?-1:1;if(S.sort==='title')return x.title.toLowerCase()<y.title.toLowerCase()?-1:1;return(y._at||0)-(x._at||0)})}return a}
var renderQueued=false,dirty={};function scheduleRender(flags){Object.assign(dirty,flags||{all:1});if(renderQueued)return;renderQueued=true;requestAnimationFrame(function(){renderQueued=false;var f=dirty;dirty={};if(f.all){renderStats();renderTabs();renderChips();renderList();renderMore();renderSelBar();renderPlayer();if(S.npOpen)renderNP();if(S.queueOpen)renderQueue()}else{if(f.stats)renderStats();if(f.tabs)renderTabs();if(f.list){renderList();renderMore()}if(f.sel)renderSelBar();if(f.player)renderPlayer();if(f.np&&S.npOpen)renderNP();if(f.queue&&S.queueOpen)renderQueue()}})}
function renderStats(){$('statSongs').textContent=fmt(S.demo?SEED_SONGS.length:S.total);$('statGenres').textContent=fmt(Math.max(0,S.genres.length-1))}
function renderTabs(){var v=[S.demo?SEED_SONGS.length:S.total,Object.keys(S.favs).length,S.playlists.length,S.recent.length];['cntLib','cntFav','cntPl','cntRec'].forEach(function(id,i){$(id).textContent=fmt(v[i])});$('tabs').querySelectorAll('button').forEach(function(b){b.classList.toggle('cur',b.dataset.tab===S.tab)});document.body.dataset.tab=S.tab;document.body.classList.toggle('pl-detail',S.tab==='playlists'&&!!activePl())}
function renderChips(){$('chips').innerHTML=S.genres.filter(function(g){return g.name!=='Other'}).map(function(g){var c=g.name==='All'?'var(--a)':bcolor(g.name),cur=S.genre===g.name,l=g.name==='All'?t('all'):g.name;return'<button class="chip'+(cur?' cur':'')+'" data-genre="'+esc(g.name)+'" style="'+(cur?'border-color:'+c+';background:color-mix(in srgb,'+c+' 14%,transparent);color:'+c:'')+'"><span class="dot" style="background:'+c+';color:'+c+'"></span>'+esc(l)+'<em>'+fmt(g.count)+'</em></button>'}).join('')}
function coverHTML(s,cls){var ac=artColors(s);return'<div class="thumb '+(cls||'')+'" style="background:'+ac.css+'" data-art="'+esc(s.id)+'"><span>'+esc(initials(s))+'</span><img loading="lazy" decoding="async" alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.remove()" onload="this.classList.add(\'ld\')"><div class="thumb-eq"><i></i><i></i><i></i></div></div>'}
function rowHTML(s,i,o){o=o||{};var cur=curSong(),pl=cur&&String(cur.id)===String(s.id),bc=bcolor(s.bucket||bucketOf(s.genre)),sub=esc(s.artist);if(S.tab==='recent'&&s._at)sub+=' · '+esc(ago(s._at));return'<div class="row'+(pl?' playing'+(S.playing?'':' paused'):'')+(S.sel[s.id]?' selected':'')+'" data-id="'+esc(s.id)+'" data-idx="'+i+'">'+coverHTML(s)+'<div class="meta"><div class="rtitle">'+esc(s.title)+'</div><div class="rartist">'+sub+'</div></div><span class="gb" style="color:'+bc+';background:color-mix(in srgb,'+bc+' 10%,transparent);border-color:color-mix(in srgb,'+bc+' 35%,transparent)">'+esc(badgeText(s))+'</span>'+(o.del?'<button class="ib bad" data-act="pldel">'+ico('close')+'</button>':'')+'<button class="ib heart'+(isFav(s.id)?' on':'')+'" data-act="fav">'+ico('heart')+'</button><button class="ib" data-act="info">'+ico('info')+'</button></div>'}
function renderListHead(){var pl=activePl(),cards=S.tab==='playlists'&&!pl,a=visibleSongs(),can=a.length>0&&!cards&&!S.selectMode;$('listTitle').textContent=cards?t('playlists'):(pl?pl.name:t(S.tab));$('listCount').textContent=cards?fmt(S.playlists.length)+' '+t('playlists'):(S.tab==='library'?t('showing').replace('{a}',fmt(a.length)).replace('{b}',fmt(S.total)):tf('tracks',a.length));$('playAllBtn').style.display=can?'inline-flex':'none';$('shuffleAllBtn').style.display=can?'inline-flex':'none';$('clearRecentBtn').style.display=(S.tab==='recent'&&!S.selectMode)?'inline-flex':'none';$('newPlBtn').style.display=cards?'inline-flex':'none'}
function renderPlaylistHero(){var pl=activePl();if(!pl){$('plHero').style.display='none';return}$('plHero').style.display='flex';$('plCover').style.background=plCoverCss(pl);$('plCover').textContent=plInitials(pl.name);$('plName').textContent=pl.name;$('plCount').textContent=pl.tracks.length===1?t('track'):tf('tracks',pl.tracks.length)}
function appendSkeletons(){var el=$('list');if($('listSkel'))return;var s=document.createElement('div');s.id='listSkel';s.innerHTML='<div class="skel"><i class="a"></i><i class="b"></i><i class="c"></i></div><div class="skel"><i class="a"></i><i class="b"></i><i class="c"></i></div>';el.appendChild(s);}
function removeSkeletons(){var s=$('listSkel');if(s)s.remove();}
function appendRows(items){var el=$('list'),st=el.children.length;items.forEach(function(s,idx){el.insertAdjacentHTML('beforeend',rowHTML(s,st+idx,{del:!!activePl()}));});}
function renderList(){renderListHead();renderPlaylistHero();var el=$('list');el.classList.remove('cards');var pl=activePl();if(S.tab==='library'&&S.loading&&!S.songs.length){el.innerHTML=Array.from({length:7},function(){return'<div class="skel"><i class="a"></i><i class="b"></i><i class="c"></i></div>'}).join('');return}if(S.tab==='library'&&S.error){el.innerHTML='<div class="state"><div class="art">'+ico('alert')+'</div><h3>'+t('errTitle')+'</h3><p>'+t('errSub')+'</p><button class="btn" id="retryBtn">'+t('retry')+'</button></div>';return}if(S.tab==='playlists'&&!pl){el.classList.add('cards');var ps=S.playlists.filter(function(p){return!S.q||p.name.toLowerCase().indexOf(S.q.toLowerCase())>=0});el.innerHTML=ps.map(function(p){return'<div class="pl-card" data-plid="'+p.id+'"><button class="keb" data-act="keb">'+ico('info','sm')+'</button><div class="cover" style="background:'+plCoverCss(p)+'">'+esc(plInitials(p.name))+'</div><div class="pname">'+esc(p.name)+'</div><div class="pcount">'+(p.tracks.length===1?t('track'):tf('tracks',p.tracks.length))+'</div></div>'}).join('')+'<div class="pl-card new" data-act="newpl">'+ico('plus')+'<span>'+t('newPlaylist')+'</span></div>';return}var a=visibleSongs();if(!a.length){var k=S.tab==='favorites'?'noFavs':S.tab==='recent'?'noRecent':'noResults',ic=S.tab==='favorites'?'heart':S.tab==='recent'?'clock':pl?'layers':'search',act=(S.tab==='library'&&(S.q||S.genre!=='All'))?'<button class="btn" id="clearFiltersBtn">'+t('clearFilters')+'</button>':'';el.innerHTML='<div class="state"><div class="art">'+ico(ic)+'</div><h3>'+t(k)+'</h3><p>'+t(k+'Sub')+'</p>'+act+'</div>';return}el.innerHTML=a.map(function(s,i){return rowHTML(s,i,{del:!!pl})}).join('')}
function renderMore(){var show=S.tab==='library'&&!S.error&&S.songs.length>0&&S.page<S.pages-1;$('more').hidden=!show;$('moreBtn').classList.toggle('load',S.loading);$('moreInfo').textContent=t('showing').replace('{a}',fmt(S.songs.length)).replace('{b}',fmt(S.total))}
function renderSelBar(){var n=Object.keys(S.sel).length;$('selBar').hidden=!S.selectMode;$('selCount').textContent=tf('selected',n)}
function renderPlayer(){var s=curSong(),has=!!s;$('player').hidden=!has;document.body.classList.toggle('has-player',has);document.body.classList.toggle('is-playing',has&&S.playing);if(!has)return;var ac=artColors(s);$('pThumb').style.background=ac.css;$('pThumb').innerHTML='<span>'+esc(initials(s))+'</span><img loading="lazy" alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.remove()">';$('pTitle').textContent=s.title;$('pArtist').textContent=s.artist;$('pPlayIco').setAttribute('href',S.playing?'#i-pause':'#i-play');$('npPlayIco').setAttribute('href',S.playing?'#i-pause':'#i-play');$('pPlay').classList.toggle('buf',S.buf);$('pQueueCnt').textContent=fmt(S.queue.length);renderSeek();applyTint(s)}
function applyTint(s){if(!S.tint)return;var ac=artColors(s);document.documentElement.style.setProperty('--a',ac.a);document.documentElement.style.setProperty('--a3',ac.b)}
function renderSeek(){var p=S.dur>0?Math.min(1,S.cur/S.dur):0;$('pSeek').style.setProperty('--p',p);$('npSeek').style.setProperty('--p',p);$('npCur').textContent=fmtTime(S.cur);$('npDur').textContent=fmtTime(S.dur);var wp=$('wprog');if(wp&&S.dur)wp.setAttribute('stroke-dashoffset',String(289*(1-p)));}

function stageHTML(s){var ac=artColors(s);
if(S.vs==='cassette')return'<div class="stage"><div style="position:absolute;inset:6% 0;border-radius:14px;background:linear-gradient(135deg,'+ac.a+','+ac.b+');box-shadow:inset 0 0 0 2px rgba(255,255,255,.2)"><div style="position:absolute;inset:26% 12%;border-radius:10px;background:#12091c;display:flex;align-items:center;justify-content:center;gap:8%"><span class="reel" style="width:22%;aspect-ratio:1;border-radius:50%;background:#2a1740;border:3px solid '+ac.b+';animation:spin 3s linear infinite;animation-play-state:'+(S.playing?'running':'paused')+'"></span><span class="reel" style="width:22%;aspect-ratio:1;border-radius:50%;background:#2a1740;border:3px solid '+ac.b+';animation:spin 3s linear infinite;animation-play-state:'+(S.playing?'running':'paused')+'"></span></div></div>'+notesHTML()+'</div>';
if(S.vs==='wave')return'<div class="stage"><div class="wring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="'+ac.a+'33" stroke-width="3"/><circle id="wprog" cx="50" cy="50" r="46" fill="none" stroke="'+ac.b+'" stroke-width="3" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289"/></svg></div><div class="eqb" id="eqb">'+Array.from({length:14},function(){return'<i></i>'}).join('')+'</div>'+notesHTML()+'</div>';
if(S.vs==='orb')return'<div class="stage"><div id="orb" style="position:absolute;inset:22%;border-radius:50%;background:radial-gradient(circle at 35% 30%,'+ac.b+','+ac.a+');box-shadow:0 0 60px '+ac.a+'66;transition:transform 0.14s cubic-bezier(0.2,0.8,0.3,1.2),box-shadow 0.16s ease"></div>'+notesHTML()+'</div>';
return'<div class="stage"><svg class="vinyl" viewBox="0 0 200 200"><defs><radialGradient id="vg" cx="35%" cy="30%"><stop offset="0" stop-color="'+ac.b+'"/><stop offset="1" stop-color="'+ac.a+'"/></radialGradient></defs><circle cx="100" cy="100" r="98" fill="#0e0918" stroke="'+ac.a+'55" stroke-width="1.5"/>'+[88,79,70,61,52].map(function(r){return'<circle cx="100" cy="100" r="'+r+'" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1.2"/>'}).join('')+'<circle cx="100" cy="100" r="40" fill="url(#vg)"/><text x="100" y="94" text-anchor="middle" font-family="Unbounded,Vazirmatn,sans-serif" font-weight="900" font-size="20" fill="#fff">'+esc(initials(s))+'</text><text x="100" y="114" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-weight="700" font-size="7.5" fill="rgba(255,255,255,.7)">GROVE</text><circle cx="100" cy="100" r="5" fill="#0b0713"/></svg><svg class="tonearm" viewBox="0 0 100 100"><circle cx="88" cy="10" r="8" fill="#2a1740" stroke="'+ac.b+'" stroke-width="2"/><path d="M88 10 L40 78" stroke="'+ac.b+'" stroke-width="4" stroke-linecap="round"/><rect x="32" y="72" width="16" height="12" rx="3" fill="'+ac.b+'"/></svg>'+notesHTML()+'</div>'}
function notesHTML(){if(!S.anim)return'';return'<div class="notes">'+Array.from({length:6},function(_,i){return'<i style="left:'+(8+i*15)+'%;animation-delay:'+(i*0.9)+'s">♪</i>'}).join('')+'</div>'}
function badgesHTML(s){var gs=String(s.genre||'').split(',').map(function(x){return x.trim()}).filter(Boolean).slice(0,3);if(!gs.length)gs=[t('all')];var c=bcolor(s.bucket||bucketOf(s.genre));return gs.map(function(g){return'<span class="gb" style="display:inline-block;color:'+c+';background:color-mix(in srgb,'+c+' 10%,transparent);border-color:color-mix(in srgb,'+c+' 35%,transparent)">'+esc(g)+'</span>'}).join('')}

function renderNP(){var s=curSong();if(!s)return;var ac=artColors(s);
$('npGlow').style.background='radial-gradient(circle,'+ac.a+','+ac.b+' 70%,transparent)';
if(S.renderedSongId!==s.id||S.renderedVs!==S.vs){$('stage').innerHTML=stageHTML(s);S.renderedSongId=s.id;S.renderedVs=S.vs;}
$('npTitle').textContent=s.title;$('npArtist').textContent=s.artist;$('npBadges').innerHTML=badgesHTML(s);
$('npFav').classList.toggle('on',isFav(s.id));$('npChannel').hidden=!(s.channel_msg_id>0);$('npShuffle').classList.toggle('on',S.shuffle);$('npRepeat').classList.toggle('on',S.repeat>0);$('npRepeatOne').hidden=S.repeat!==2;
renderSeek();}

function renderQueue(){$('queueList').innerHTML=S.queue.length?S.queue.map(function(s,i){return'<div class="qrow'+(i===S.qi?' cur':'')+'" data-idx="'+i+'">'+coverHTML(s)+'<div class="meta"><div class="rtitle">'+esc(s.title)+'</div><div class="rartist">'+esc(s.artist)+'</div></div><button class="ib" data-act="qup" '+(i===0?'disabled':'')+'>'+ico('up')+'</button><button class="ib" data-act="qdown" '+(i===S.queue.length-1?'disabled':'')+'>'+ico('down')+'</button><button class="ib bad" data-act="qdel">'+ico('close')+'</button></div>'}).join(''):'<div class="q-empty">'+t('queueEmpty')+'</div>'}

function toast(m,type,action){
type=type||'info';var box=$('toasts');while(box.children.length>=3)box.removeChild(box.firstChild);
var el=document.createElement('div');el.className='toast '+type;el.innerHTML=ico(type==='ok'?'check':'alert')+'<span>'+esc(m)+'</span>'+(action?'<button class="t-act">'+esc(action.label)+'</button>':'');
var timer=setTimeout(kill,action?2600:1800);
function kill(dir){clearTimeout(timer);el.style.opacity='0';el.style.transform=dir?'translateX('+(dir>0?140:-140)+'%)':'translateY(10px)';setTimeout(function(){el.remove()},220)}
var sx=0,down=false;
el.addEventListener('pointerdown',function(e){if(e.target.closest('.t-act'))return;down=true;sx=e.clientX;clearTimeout(timer);try{el.setPointerCapture(e.pointerId)}catch(x){}});
el.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx;el.style.transform='translateX('+dx+'px)';el.style.opacity=String(Math.max(.2,1-Math.abs(dx)/140))});
el.addEventListener('pointerup',function(e){if(!down)return;down=false;var dx=e.clientX-sx;if(Math.abs(dx)>35){kill(dx)}else{el.style.transform='';el.style.opacity='';timer=setTimeout(kill,1500)}});
if(action)el.querySelector('.t-act').onclick=function(){action.fn();kill()};box.appendChild(el)}

function ensureAC(){if(AC)return true;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return false;AC=new C();return true}catch(e){return false}}
function unlockAudio(){if(unlocked)return;unlocked=true;try{ensureAC();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}}
function setupAudioGraph(){if(audioAnalyser||!ensureAC())return;try{var src=AC.createMediaElementSource(audio);audioAnalyser=AC.createAnalyser();audioAnalyser.fftSize=256;audioAnalyser.smoothingTimeConstant=0.8;src.connect(audioAnalyser);audioAnalyser.connect(AC.destination);audioFreq=new Uint8Array(audioAnalyser.frequencyBinCount);}catch(e){}}

function playCurrent(){var s=curSong();if(!s)return;var ep=++S.epoch;S.playing=true;S.buf=true;S.cur=0;S.dur=s.dur||0;scheduleRender({player:1,np:1,list:1});addRecent(s);stopAllAudio();
var begin=function(song){if(ep!==S.epoch)return;if(song.file_id){playMode='file';audio.src='/audio/'+encodeURIComponent(song.file_id);audio.currentTime=0;var played=false;
var onReady=function(){if(played||ep!==S.epoch)return;played=true;S.buf=false;unlockAudio();setupAudioGraph();var p=audio.play();if(p&&p.catch)p.catch(function(er){if(ep!==S.epoch)return;if(er&&er.name==='AbortError')return;S.playing=false;scheduleRender({player:1});toast(t('playFail'),'warn');});scheduleRender({player:1,np:1})};
audio.addEventListener('loadeddata',onReady,{once:true});audio.addEventListener('canplay',onReady,{once:true});setTimeout(function(){if(!played&&ep===S.epoch)onReady()},2500);}else if(S.demo||song.demo){playMode='demo';S.buf=false;if(!S.dur)S.dur=150+(hashStr(song.title)%120);scheduleRender({player:1,np:1});}else{S.playing=false;S.buf=false;scheduleRender({player:1});toast(t('noAudio'),'warn')}};
if(s.file_id||s.demo||S.demo)begin(s);else getDetail(s.id).then(function(d){if(d)Object.assign(s,d);if(curSong()===s)begin(s)});haptic('light');prefetchNext()}
function prefetchNext(){var n=S.queue[S.qi+1];if(n&&n.id&&!detailCache[n.id]&&!S.demo)getDetail(n.id).catch(function(){})}
function stopAllAudio(){try{audio.pause();audio.removeAttribute('src')}catch(e){}playMode=null}
function setQueueAndPlay(a,i){S.queue=a.slice(0,200);S.qi=Math.max(0,Math.min(i,S.queue.length-1));persist();playCurrent()}

function playFromList(id){
var a=visibleSongs(),i=a.findIndex(function(s){return String(s.id)===String(id)});if(i<0)return;
var s=a[i];S.ctx=a;S.ctxI=i;
if(S.queue.length>0&&S.qi>=0){var upcoming=S.queue.slice(S.qi+1);S.queue=[s].concat(upcoming);S.qi=0;persist();playCurrent();}else{setQueueAndPlay([s],0);}
}

function togglePlay(){unlockAudio();if(!curSong())return;if(S.playing){S.playing=false;if(playMode==='file')audio.pause()}else{if(!playMode){playCurrent();return}S.playing=true;if(playMode==='file'){audio.play().catch(function(){})}}scheduleRender({player:1,np:1,list:1});haptic('light')}
function nextTrack(auto){if(!S.queue.length)return;if(S.repeat===2&&auto){seekTo(0);if(!S.playing)togglePlay();return}if(S.queue.length===1&&S.ctx.length>1&&S.ctxI<S.ctx.length-1&&!S.shuffle){S.ctxI++;S.queue=[S.ctx[S.ctxI]];S.qi=0;persist();playCurrent();return}var n;if(S.shuffle&&S.queue.length>1){do{n=Math.floor(Math.random()*S.queue.length)}while(n===S.qi)}else n=S.qi+1;if(n>=S
if(n>=S.queue.length){if(S.repeat===1)n=0;else{S.playing=false;S.cur=S.dur;stopAllAudio();scheduleRender({player:1,np:1,list:1});return}}
        S.qi=n;persist();playCurrent();
    }
    function prevTrack(){if(!S.queue.length)return;if(S.cur<=3&&S.queue.length===1&&S.ctxI>0){S.ctxI--;S.queue=[S.ctx[S.ctxI]];S.qi=0;persist();playCurrent();return}if(S.cur>3){seekTo(0);return}S.qi=S.qi>0?S.qi-1:(S.repeat===1?S.queue.length-1:0);persist();playCurrent()}
    function seekTo(sec){sec=Math.max(0,Math.min(sec,S.dur||0));S.cur=sec;if(playMode==='file'){try{audio.currentTime=sec}catch(e){}}renderSeek()}

    audio.addEventListener('loadedmetadata',function(){if(playMode==='file'&&isFinite(audio.duration)&&audio.duration>0){S.dur=audio.duration;renderSeek()}});
    audio.addEventListener('ended',function(){if(playMode==='file')nextTrack(true)});
    audio.addEventListener('error',function(){if(playMode==='file'&&S.playing){S.playing=false;S.buf=false;scheduleRender({player:1,list:1});toast(t('playFail'),'bad',{label:t('retry'),fn:function(){playCurrent()}})}});
    audio.addEventListener('waiting',function(){S.buf=true;scheduleRender({player:1})});
    audio.addEventListener('playing',function(){S.buf=false;scheduleRender({player:1})});

    setInterval(function(){
        if(!S.playing||S.seekDrag)return;
        if(playMode==='file'){S.cur=audio.currentTime||0;if(isFinite(audio.duration)&&audio.duration>0)S.dur=audio.duration}
        else if(playMode==='demo'){S.cur+=0.25;if(S.cur>=S.dur){nextTrack(true);return}}
        renderSeek();
        syncLyricsLive();

        var bassVal=0;
        if(audioAnalyser&&audioFreq){
            audioAnalyser.getByteFrequencyData(audioFreq);
            var bSum=0;for(var bi=1;bi<=6;bi++)bSum+=audioFreq[bi];
            bassVal=bSum/6/255;
        }else{
            bassVal=0.3+0.2*Math.sin(performance.now()/160);
        }

        var o=$('orb');
        if(o){
            var scale=1+(bassVal*0.22);
            o.style.transform='scale('+scale.toFixed(3)+')';
            o.style.boxShadow='0 0 '+(40+bassVal*80)+'px var(--a)';
        }
        if(S.vs==='wave'&&S.playing){
            var bars=$('eqb');
            if(bars)[].forEach.call(bars.children,function(b,i){
                var h=Math.min(1,0.2+bassVal*1.2*Math.abs(Math.sin(performance.now()/150+i)));
                b.style.transform='scaleY('+h.toFixed(2)+')';
            });
        }
    },200);

    function addRecent(s){S.recent=S.recent.filter(function(x){return x.id!==s.id});S.recent.unshift(Object.assign({},s,{_at:Date.now()}));if(S.recent.length>60)S.recent.length=60;persist();scheduleRender({tabs:1,list:1})}
    function toggleFav(s,btn){
        if(isFav(s.id)){
            var snap=S.favs[s.id];delete S.favs[s.id];persist();scheduleRender({all:1});haptic('light');
            toast(t('removedFav'),'info',{label:t('undo'),fn:function(){S.favs[s.id]=snap;persist();scheduleRender({all:1})}});
        }else{
            S.favs[s.id]=Object.assign({},s,{_at:Date.now()});persist();scheduleRender({all:1});haptic('success');
            if(btn){
                btn.classList.add('pop');var b=document.createElement('span');b.className='burst';
                for(var i=0;i<7;i++){var p=document.createElement('i');var a=i/7*6.28;p.style.setProperty('--dx',Math.cos(a)*22+'px');p.style.setProperty('--dy',Math.sin(a)*22+'px');b.appendChild(p)}
                btn.appendChild(b);setTimeout(function(){b.remove();btn.classList.remove('pop')},520);
            }
        }
    }
    function clearRecent(){var snap=S.recent.slice();S.recent=[];persist();scheduleRender({tabs:1,list:1});toast(t('recentCleared'),'info',{label:t('undo'),fn:function(){S.recent=snap;persist();scheduleRender({tabs:1,list:1})}})}
    function seedDemoPlaylists(){if(S.playlists.length)return;var pick=function(ids){return ids.map(function(i){return Object.assign({},SEED_SONGS[i])})};S.playlists=[{id:uid(),name:'Late Night',tracks:pick([0,1,2,12,13])},{id:uid(),name:'Persian Memories',tracks:pick([8,9,10,11])}];persist();scheduleRender({tabs:1})}
    function createPlaylist(name,songs){var p={id:uid(),name:name,tracks:(songs||[]).map(function(s){return Object.assign({},s)}),created:Date.now()};S.playlists.unshift(p);persist();scheduleRender({tabs:1,list:1});toast(t('playlistCreated'),'ok');return p}
    function renamePlaylist(p,n){p.name=n;persist();scheduleRender({tabs:1,list:1});toast(t('playlistRenamed'),'ok')}
    function deletePlaylist(p){var i=S.playlists.indexOf(p),snap=S.playlists.splice(i,1)[0];if(S.activePl===p.id)S.activePl=null;persist();scheduleRender({tabs:1,list:1});toast(t('plDeleted'),'info',{label:t('undo'),fn:function(){S.playlists.splice(Math.min(i,S.playlists.length),0,snap);persist();scheduleRender({tabs:1,list:1})}})}
    function addTracks(p,songs){var added=[];songs.forEach(function(s){if(!p.tracks.some(function(x){return String(x.id)===String(s.id)})){p.tracks.push(Object.assign({},s));added.push(s.id)}});persist();scheduleRender({tabs:1,list:1});toast(t('addedToPlaylist').replace('{n}',fmt(added.length)).replace('{p}',p.name),'ok',{label:t('undo'),fn:function(){p.tracks=p.tracks.filter(function(x){return added.indexOf(x.id)<0});persist();scheduleRender({tabs:1,list:1})}})}
    function removePlTrack(p,id){var i=p.tracks.findIndex(function(x){return String(x.id)===String(id)});if(i<0)return;var rm=p.tracks.splice(i,1)[0];persist();scheduleRender({list:1,tabs:1});toast(t('trackRemoved'),'info',{label:t('undo'),fn:function(){p.tracks.splice(Math.min(i,p.tracks.length),0,rm);persist();scheduleRender({list:1,tabs:1})}})}
    function openPl(id){S.activePl=id;S.q='';$('q').value='';$('qc').classList.remove('show');scheduleRender({tabs:1,list:1});updateBackBtn()}
    function enqueue(a,next){var cur=curSong(),added=[];a.forEach(function(s){var c=Object.assign({},s);if(next)S.queue.splice(S.qi+1,0,c);else S.queue.push(c);added.push(c)});if(S.qi<0&&S.queue.length){S.qi=0;persist();playCurrent()}else{persist();scheduleRender({queue:1,player:1})}haptic('success');toast(tf('addedQueue',a.length),'ok',{label:t('undo'),fn:function(){added.forEach(function(x){var i=S.queue.indexOf(x);if(i>=0)S.queue.splice(i,1)});if(cur)S.qi=S.queue.findIndex(function(x){return x.id===cur.id});persist();scheduleRender({queue:1,player:1})}})}
    function qRemove(i){var cur=curSong(),rm=S.queue.splice(i,1)[0];if(i===S.qi){stopAllAudio();S.playing=false;S.qi=Math.min(i,S.queue.length-1);S.cur=0;S.dur=0}else if(cur)S.qi=S.queue.findIndex(function(x){return x.id===cur.id});persist();scheduleRender({queue:1,player:1,list:1});toast(t('removedQueue'),'info',{label:t('undo'),fn:function(){S.queue.splice(Math.min(i,S.queue.length),0,rm);if(cur)S.qi=S.queue.findIndex(function(x){return x.id===cur.id});persist();scheduleRender({queue:1,player:1})}})}

    function qMove(i,d){
        var j=i+d;if(j<0||j>=S.queue.length)return;
        var cur=curSong(),tmp=S.queue[i];S.queue[i]=S.queue[j];S.queue[j]=tmp;
        if(cur)S.qi=S.queue.findIndex(function(x){return x.id===cur.id});
        persist();haptic('light');
        var list=$('queueList');
        if(list&&list.children[i]&&list.children[j]){
            var rowA=list.children[i],rowB=list.children[j];
            if(d>0)list.insertBefore(rowB,rowA);else list.insertBefore(rowA,rowB);
            rowA.dataset.idx=j;rowB.dataset.idx=i;
            var upA=rowA.querySelector('[data-act="qup"]'),downA=rowA.querySelector('[data-act="qdown"]');
            var upB=rowB.querySelector('[data-act="qup"]'),downB=rowB.querySelector('[data-act="qdown"]');
            if(upA)upA.disabled=(j===0);if(downA)downA.disabled=(j===S.queue.length-1);
            if(upB)upB.disabled=(i===0);if(downB)downB.disabled=(i===S.queue.length-1);
        }else{scheduleRender({queue:1});}
    }

    function clearQueue(){var q=S.queue.slice(),qi=S.qi,pl=S.playing,ep=S.epoch;stopAllAudio();S.epoch++;S.queue=[];S.qi=-1;S.ctx=[];S.ctxI=-1;S.playing=false;S.cur=0;S.dur=0;persist();scheduleRender({queue:1,player:1,list:1});toast(t('queueCleared'),'info',{label:t('undo'),fn:function(){if(ep!==S.epoch)return;S.queue=q;S.qi=qi;persist();scheduleRender({queue:1,player:1,list:1});if(pl&&curSong())playCurrent()}})}
    function openDrawer(s){S.drawerSong=s;var ac=artColors(s);$('dwArt').style.background=ac.css;$('dwArt').innerHTML='<span>'+esc(initials(s))+'</span><img loading="lazy" alt="" src="/api/app/art?id='+encodeURIComponent(s.id)+'" onerror="this.remove()">';$('dwTitle').textContent=s.title;$('dwArtist').textContent=s.artist;$('dwBadges').innerHTML=badgesHTML(s)+(inPlaylists(s.id).length?'<span class="gb" style="color:var(--a3);border-color:var(--a2)">'+ico('layers','sm')+' '+t
$('dwBadges').innerHTML=badgesHTML(s)+(inPlaylists(s.id).length?'<span class="gb" style="color:var(--a3);border-color:var(--a2)">'+ico('layers','sm')+' '+t('inPlaylist')+'</span>':'');
        $('dwMeta').innerHTML=[[t('artist'),s.artist],[t('title'),s.title],[t('album'),s.album||'—'],[t('genre'),s.genre||s.bucket||'—'],[t('released'),s.year||'—'],[t('duration'),s.dur?fmtTime(s.dur):'—']].map(function(r){return'<div class="cell"><div class="k">'+esc(r[0])+'</div><div class="v">'+esc(r[1])+'</div></div>'}).join('');
        $('dwChannel').hidden=!(s.channel_msg_id>0);
        openSheet('dwSheet');haptic('light');
        if(!s.demo&&!S.demo&&Number.isInteger(Number(s.id))&&Number(s.id)>0){
            getDetail(s.id).then(function(d){if(d&&S.drawerSong&&S.drawerSong.id===s.id){Object.assign(s,d);$('dwChannel').hidden=!(s.channel_msg_id>0);}});
        }
    }

    function openNP(){if(!curSong())return;S.npOpen=true;renderNP();$('np').classList.add('open');updateBackBtn();haptic('light')}
    function closeNP(){S.npOpen=false;$('np').classList.remove('open');updateBackBtn()}
    function openQueue(){S.queueOpen=true;renderQueue();$('queuePanel').classList.add('open');lockScroll();updateBackBtn();haptic('light')}
    function closeQueue(){S.queueOpen=false;$('queuePanel').classList.remove('open');unlockScroll();updateBackBtn()}
    function setBtnLoading(b,on){b.classList.toggle('load',on)}

    function sendToTg(s,b){
        if(!TG||!TG.initData||s.demo){toast(t('demoSend'),'info');return}
        if(b)setBtnLoading(b,true);
        fetch('/api/app/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TG.initData,id:s.id})})
            .then(function(r){return r.json()})
            .then(function(d){if(b)setBtnLoading(b,false);toast(d.ok?t('sentTg'):t('sendFail'),d.ok?'ok':'bad');haptic(d.ok?'success':'error')})
            .catch(function(){if(b)setBtnLoading(b,false);toast(t('sendFail'),'bad')});
    }

    function songLink(s){return s.channel_msg_id>0?'https://t.me/'+CHANNEL+'/'+s.channel_msg_id:'https://t.me/'+CHANNEL}
    function openChannel(s){var u=songLink(s);if(TG&&TG.openTelegramLink)TG.openTelegramLink(u);else window.open(u,'_blank')}
    function doRandom(){
        unlockAudio();haptic('medium');
        var play=function(s){if(s)playFromList(s.id);else toast(t('noResults'),'warn')};
        if(S.demo){play(SEED_SONGS[Math.floor(Math.random()*SEED_SONGS.length)]);return}
        apiGet('/api/app/random').then(function(d){play(d.song)}).catch(function(){toast(t('errSub'),'bad')});
    }

    // ==========================================
    // IN-APP SPOTIFY-STYLE SYNCED LYRICS ENGINE
    // ==========================================
    var parsedLyrics=[];
    function parseLRC(lrc){
        var lines=String(lrc||'').split('\n'),out=[];
        var reg=/\[(\d{2}):(\d{2}(?:\.\d{2,3})?)\](.*)/;
        for(var i=0;i<lines.length;i++){
            var m=reg.exec(lines[i]);
            if(m){
                var sec=parseInt(m[1],10)*60+parseFloat(m[2]);
                var txt=m[3].trim();
                if(txt)out.push({time:sec,text:txt});
            }
        }
        return out;
    }

    function openLyrics(){
        var s=curSong();if(!s)return;
        S.lyricsOpen=true;$('lyricsScreen').classList.add('open');
        $('lyrTitle').textContent=s.title;$('lyrArtist').textContent=s.artist;
        $('lyricsBody').innerHTML='<div class="lyr-empty">'+t('loading')+'</div>';
        updateBackBtn();haptic('light');

        fetch('/api/app/lyrics?id='+encodeURIComponent(s.id)+'&artist='+encodeURIComponent(s.artist)+'&title='+encodeURIComponent(s.title))
            .then(function(r){return r.json()})
            .then(function(d){
                if(d.synced){
                    parsedLyrics=parseLRC(d.synced);
                    if(parsedLyrics.length){
                        $('lyricsBody').innerHTML=parsedLyrics.map(function(l,idx){
                            return '<div class="lyr-line" data-idx="'+idx+'" data-time="'+l.time+'">'+esc(l.text)+'</div>';
                        }).join('');
                        syncLyricsLive(true);
                        return;
                    }
                }
                if(d.plain){
                    parsedLyrics=[];
                    $('lyricsBody').innerHTML=d.plain.split('\n').filter(Boolean).map(function(line){
                        return '<div class="lyr-line plain" style="opacity:0.85">'+esc(line)+'</div>';
                    }).join('');
                    return;
                }
                $('lyricsBody').innerHTML='<div class="lyr-empty"><h3 style="margin-bottom:6px">'+t('noLyrics')+'</h3><p style="font-size:12px">'+t('noLyricsSub')+'</p></div>';
            })
            .catch(function(){
                $('lyricsBody').innerHTML='<div class="lyr-empty">'+t('noLyrics')+'</div>';
            });
    }

    function closeLyrics(){
        S.lyricsOpen=false;$('lyricsScreen').classList.remove('open');updateBackBtn();
    }

    function syncLyricsLive(force){
        if(!S.lyricsOpen||!parsedLyrics.length)return;
        var cur=S.cur,activeIdx=-1;
        for(var i=0;i<parsedLyrics.length;i++){
            if(cur>=parsedLyrics[i].time) activeIdx=i; else break;
        }
        var lines=$('lyricsBody').querySelectorAll('.lyr-line');
        lines.forEach(function(el,idx){
            var on=(idx===activeIdx);
            el.classList.toggle('active',on);
            if(on&&(force||!el._scrolled)){
                el.scrollIntoView({behavior:'smooth',block:'center'});
                el._scrolled=true;
            }else if(!on){
                el._scrolled=false;
            }
        });
    }

    $('lyricsBody').addEventListener('click',function(e){
        var l=e.target.closest('.lyr-line');
        if(l&&l.dataset.time!=null){
            seekTo(parseFloat(l.dataset.time));
            syncLyricsLive(true);
        }
    });
    $('lyricsClose').onclick=closeLyrics;
    $('npLyrics').onclick=openLyrics;

    // ==========================================
    // IN-APP RHYTHM GAME ENGINE (CANVAS + FFT)
    // ==========================================
    var gameCanvas=$('gameCanvas'),gctx=gameCanvas.getContext('2d');
    var gScore=0,gCombo=0,gHi=parseInt(localStorage.getItem('grove_hi')||'0',10);
    var gSpeed=0.38,gRaf=null,gStarted=false,gPaused=false,gNotes=[],gLastOnset=0,gHist=[];
    var gDiffs=['EASY','NORM','HARD'],gDiffIdx=1;

    function resizeGameCanvas(){
        if(!gameCanvas)return;
        gameCanvas.width=gameCanvas.clientWidth*2;
        gameCanvas.height=gameCanvas.clientHeight*2;
    }

    function openGame(){
        var s=curSong();if(!s)return;
        S.gameOpen=true;$('gameScreen').classList.add('open');
        $('gtTitle').textContent=s.title;$('gtArtist').textContent=s.artist;
        $('gameHi').textContent=gHi;
        updateBackBtn();haptic('medium');
        setTimeout(function(){resizeGameCanvas();startGameSession();},100);
    }

    function startGameSession(){
        gScore=0;gCombo=0;gNotes=[];gHist=[];gLastOnset=0;gPaused=false;gStarted=true;
        $('gameScore').textContent='0';$('gameCombo').textContent='0';
        $('gamePause').classList.remove('open');$('gameOverModal').classList.remove('open');
        if(!S.playing) togglePlay();
        cancelAnimationFrame(gRaf);
        gameLoop();
    }

    function pauseGame(){gPaused=true;$('gamePause').classList.add('open');if(S.playing)togglePlay();}
    function resumeGame(){gPaused=false;$('gamePause').classList.remove('open');if(!S.playing)togglePlay();gameLoop();}
    function exitGame(){
        gStarted=false;gPaused=false;cancelAnimationFrame(gRaf);
        $('gamePause').classList.remove('open');$('gameOverModal').classList.remove('open');
        $('gameScreen').classList.remove('open');
        S.gameOpen=false;updateBackBtn();
    }

    function getGameBass(){
        if(audioAnalyser&&audioFreq){
            audioAnalyser.getByteFrequencyData(audioFreq);
            var sum=0;for(var i=1;i<=8;i++)sum+=audioFreq[i];
            return sum/8;
        }
        return 40+35*Math.abs(Math.sin(performance.now()/200));
    }

    function gameLoop(){
        if(!gStarted||gPaused)return;
        gRaf=requestAnimationFrame(gameLoop);
        var b=getGameBass();
        gHist.push(b);if(gHist.length>40)gHist.shift();
        var avg=gHist.reduce(function(a,c){return a+c;},0)/gHist.length;
        var now=performance.now();

        var onsetInterval=gDiffIdx===0?260:(gDiffIdx===1?190:140);
        if(b>avg*1.3&&b>50&&now-gLastOnset>onsetInterval){
            gLastOnset=now;
            gNotes.push({l:Math.floor(Math.random()*4),y:0});
        }

        gctx.clearRect(0,0,gameCanvas.width,gameCanvas.height);
        var lw=gameCanvas.width/4;
        for(var i=0;i<4;i++){
            gctx.strokeStyle='rgba(168,85,247,.16)';gctx.lineWidth=2;
            gctx.beginPath();gctx.moveTo(i*lw,0);gctx.lineTo(i*lw,gameCanvas.height);gctx.stroke();
        }

        var hitY=gameCanvas.height-60;
        gctx.strokeStyle='rgba(232,121,249,.85)';gctx.lineWidth=5;
        gctx.beginPath();gctx.moveTo(0,hitY);gctx.lineTo(gameCanvas.width,hitY);gctx.stroke();

        var spd=gSpeed*(gDiffIdx===0?0.8:(gDiffIdx===1?1:1.35));
        for(var n=gNotes.length-1;n>=0;n--){
            var nt=gNotes[n];
            nt.y+=spd*10;
            if(nt.y>gameCanvas.height){
                gNotes.splice(n,1);
                gCombo=0;
                $('gameCombo').textContent=gCombo;
                continue;
            }
            gctx.fillStyle='#e879f9';
            var nx=nt.l*lw+12,nw=lw-24;
            gctx.beginPath();
            if(gctx.roundRect) gctx.roundRect(nx,nt.y-18,nw,36,10); else gctx.rect(nx,nt.y-18,nw,36);
            gctx.fill();
        }
    }

    function hitLane(l){
        if(!gStarted||gPaused)return;
        var hitY=gameCanvas.height-60,best=-1,minDist=9999;
        for(var i=0;i<gNotes.length;i++){
            if(gNotes[i].l===l){
                var d=Math.abs(gNotes[i].y-hitY);
                if(d<minDist){minDist=d;best=i;}
            }
        }
        if(best>=0&&minDist<85){
            gNotes.splice(best,1);
            var perf=minDist<35;
            gScore+=perf?100:60;
            gCombo++;
            if(gScore>gHi){gHi=gScore;localStorage.setItem('grove_hi',String(gHi));$('gameHi').textContent=gHi;}
            $('gameScore').textContent=gScore;$('gameCombo').textContent=gCombo;
            spawnHitTag(perf?'PERFECT!':'GOOD',l,perf);
            haptic(perf?'medium':'light');
        }else{
            gCombo=0;$('gameCombo').textContent='0';
            spawnHitTag('MISS',l,false);
            haptic('error');
        }
    }

    function spawnHitTag(txt,l,ok){
        var tag=document.createElement('div');tag.className='hit-tag';
        tag.textContent=txt;tag.style.color=ok?(txt==='PERFECT!'?'#34d399':'#fbbf24'):'#fb7185';
        tag.style.left=(l*25+6)+'%';tag.style.top='68%';
        $('gameScreen').appendChild(tag);
        setTimeout(function(){tag.remove();},450);
    }

    $('gameLanes').addEventListener('pointerdown',function(e){
        var b=e.target.closest('[data-l]');
        if(b) hitLane(Number(b.dataset.l));
    });
    document.addEventListener('keydown',function(e){
        if(!S.gameOpen)return;
        var map={KeyD:0,KeyF:1,KeyJ:2,KeyK:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};
        if(map[e.code]!=null){e.preventDefault();hitLane(map[e.code]);}
        else if(e.key==='Escape') pauseGame();
    });

    $('gamePauseBtn').onclick=pauseGame;
    $('gpResume').onclick=resumeGame;
    $('gpRestart').onclick=startGameSession;
    $('gpExit').onclick=exitGame;
    $('govRestart').onclick=startGameSession;
    $('govExit').onclick=exitGame;
    $('gameDiffBtn').onclick=function(){
        gDiffIdx=(gDiffIdx+1)%3;
        this.textContent=gDiffs[gDiffIdx];
        haptic('light');
    };
    $('npGame').onclick=openGame;

    // ==========================================
    // MODAL, SELECTION & CONFIRMATION
    // ==========================================
    function openModal(kind,data){
        modalState={kind:kind,data:data||{}};var title='',body='',act='';
        if(kind==='newPl'||kind==='renamePl'){
            title=t(kind==='newPl'?'newPlaylist':'rename');
            body='<input id="modalInput" maxlength="32" placeholder="'+esc(t('playlistNamePh'))+'" value="'+esc(kind==='renamePl'?data.pl.name:'')+'">';
            act='<button class="btn g" data-mact="close">'+t('cancel')+'</button><button class="btn p" data-mact="save">'+t('save')+'</button>';
        }else if(kind==='picker'){
            title=t('addToPlaylist');
            body=S.playlists.map(function(p){
                var inpl=data.songs&&data.songs.length&&data.songs.every(function(s){return p.tracks.some(function(x){return String(x.id)===String(s.id)})});
                return'<button class="pick-row'+(inpl?' inpl':'')+'" data-pl="'+p.id+'"><span class="mini" style="background:'+plCoverCss(p)+'">'+esc(plInitials(p.name))+'</span><span class="meta"><span class="rtitle">'+esc(p.name)+'</span><span class="rartist">'+(inpl?t('inPlaylist'):(p.tracks.length===1?t('track'):tf('tracks',p.tracks.length)))+'</span></span>'+(inpl?'<span class="pl-badge-check">'+ico('check','sm')+' '+t('inPlaylist')+'</span>':'')+'</button>';
            }).join('')+'<button class="pick-row" data-newpl="1"><span class="mini" style="background:var(--s2);border:1px dashed var(--a3);color:var(--a3)">'+ico('plus','sm')+'</span><span class="meta"><span class="rtitle">'+t('newPlaylist')+'</span></span></button>';
            act='<button class="btn g w" data-mact="close">'+t('cancel')+'</button>';
        }else if(kind==='plMenu'){
            title=data.pl.name;
            body='<div style="display:flex;flex-direction:column;gap:7px"><button class="btn w" data-pact="play">'+ico('play','sm')+' '+t('playAll')+'</button><button class="btn w" data-pact="shuffle">'+ico('shuffle','sm')+' '+t('shuffleAll')+'</button><button class="btn w" data-pact="rename">'+ico('info','sm')+' '+t('rename')+'</button><button class="btn w btn-del-right" data-pact="delete">'+ico('trash','sm')+' '+t('remove')+'</button></div>';
            act='<button class="btn g w" data-mact="close">'+t('cancel')+'</button>';
        }else if(kind==='confirm'){
            title=data.title||'';body='<p style="color:var(--m);font-size:12.5px">'+esc(data.sub||'')+'</p>';
            // Always Delete (Red) on the Right side!
            act='<button class="btn g" data-mact="close">'+esc(data.no||t('no'))+'</button><button class="btn btn-del-right" data-mact="yes">'+esc(data.yes||t('yes'))+'</button>';
        }
        $('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modalActions').innerHTML=act;
        $('modal').classList.add('open');$('scrim').classList.add('show');lockScroll();updateBackBtn();
        setTimeout(function(){var inp=$('modalInput');if(inp){inp.focus();inp.select();}},200);
    }

    function closeModal(){$('modal').classList.remove('open');modalState=null;unlockScroll();syncScrim();}
    function saveModal(){
        if(!modalState)return;
        var inp=$('modalInput'),n=inp?inp.value.trim():'';if(!n){if(inp)inp.focus();return;}
        var st=modalState;
        if(st.kind==='newPl')createPlaylist(n,st.data.songs||[]);
        else if(st.kind==='renamePl')renamePlaylist(st.data.pl,n);
        closeModal();haptic('success');
    }

    function pickPlaylist(pl,songs){
        var allIn=songs.length&&songs.every(function(s){return pl.tracks.some(function(x){return String(x.id)===String(s.id)})});
        if(allIn){
            openModal('confirm',{
                title:t('confirmRemove').replace('{p}',pl.name),
                sub:t('confirmRemoveSub'),
                yes:t('yes'),no:t('no'),
                onYes:function(){songs.forEach(function(s){removePlTrack(pl,s.id);});closeModal();}
            });
        }else{
            addTracks(pl,songs);
            closeModal();
        }
    }

    function renderSettings(){
        $('themeGrid').innerHTML=THEMES.map(function(th){return'<button class="th'+(S.theme===th[0]?' cur':'')+'" data-th="'+th[0]+'"><span class="sw" style="background:linear-gradient(135deg,'+th[3]+','+th[2]+')"></span>'+th[1]+'</button>'}).join('');
        $('vsGrid').innerHTML=[['vinyl',t('vsVinyl')],['cassette',t('vsCassette')],['wave',t('vsWave')],['orb',t('vsOrb')]].map(function(v){return'<button data-vs="'+v[0]+'" class="'+(S.vs===v[0]?'cur':'')+'">'+v[1]+'</button>'}).join('');
        $('langList').innerHTML=['fa','en','ru','ar'].map(function(l){return'<button class="lang-row'+(S.lang===l?' cur':'')+'" data-lang="'+l+'">'+FLAGS[l]+'<span>'+({fa:'فارسی',en:'English',ru:'Русский',ar:'العربية'})[l]+'</span><svg class="ic sm chk"><use href="#i-check"/></svg></button>'}).join('');
        $('tgTint').classList.toggle('on',S.tint);$('tgAnim').classList.toggle('on',S.anim);
    }
    function setTheme(th){S.theme=th;document.body.dataset.theme=th;persist();renderSettings();haptic('light')}
    function setLang(l){if(!I18N[l])return;S.lang=l;persist();applyLang();renderSettings();haptic('success')}
    function applyLang(){
        document.documentElement.lang=S.lang;document.documentElement.dir=['fa','ar'].includes(S.lang)?'rtl':'ltr';
        document.querySelectorAll('[data-i18n]').forEach(function(e){e.textContent=t(e.dataset.i18n)});
        document.querySelectorAll('[data-i18n-ph]').forEach(function(e){e.placeholder=t(e.dataset.i18nPh)});
        $('sortLbl').textContent=t(({title:'sortTitle',artist:'sortArtist',newest:'sortNewest'})[S.sort]);
        scheduleRender({all:1});
    }

    function bindSeek(el){
        var ratio=function(e){var r=el.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))};
        el.onpointerdown=function(e){if(!curSong())return;S.seekDrag=true;el.classList.add('drag');try{el.setPointerCapture(e.pointerId)}catch(x){}S.cur=ratio(e)*(S.dur||0);renderSeek()};
        el.onpointermove=function(e){if(S.seekDrag){S.cur=ratio(e)*(S.dur||0);renderSeek()}};
        el.onpointerup=function(e){if(!S.seekDrag)return;S.seekDrag=false;el.classList.remove('drag');seekTo(ratio(e)*(S.dur||0))};
        el.onpointercancel=function(){S.seekDrag=false;el.classList.remove('drag')};
    }

    // ==========================================
    // SEAMLESS INTERACTIVE SWIPE-DOWN TO DISMISS
    // ==========================================
    function setupSheetDrag(sheetId,panelSel,onClose){
        var sy=0,dy=0,active=false,sheet=$(sheetId),panel=sheet.querySelector(panelSel);
        if(!sheet||!panel)return;
        panel.addEventListener('pointerdown',function(e){
            if(panel.scrollTop>5||e.target.closest('button,input'))return;
            active=true;sy=e.clientY;dy=0;panel.style.transition='none';
            try{panel.setPointerCapture(e.pointerId)}catch(x){}
        });
        panel.addEventListener('pointermove',function(e){
            if(!active)return;
            dy=e.clientY-sy;
            if(dy>0) panel.style.transform='translateY('+dy+'px)';
        });
        var endDrag=function(){
            if(!active)return;active=false;panel.style.transition='';
            if(dy>85){panel.style.transform='';onClose();}
            else{panel.style.transform='none';}
            dy=0;
        };
        panel.addEventListener('pointerup',endDrag);
        panel.addEventListener('pointercancel',endDrag);
    }

    function setupNPDrag(){
        var p=$('player'),np=$('np'),sy=0,dy=0,draggingUp=false,draggingDown=false;
        p.addEventListener('pointerdown',function(e){
            if(e.target.closest('button,.seek'))return;
            draggingUp=true;sy=e.clientY;dy=0;np.style.transition='none';np.style.visibility='visible';
        });
        np.addEventListener('pointerdown',function(e){
            if($('npScroll').scrollTop>5||e.target.closest('button,.seek'))return;
            draggingDown=true;sy=e.clientY;dy=0;np.style.transition='none';
        });
        document.addEventListener('pointermove',function(e){
            if(draggingUp){
                dy=e.clientY-sy;
                if(dy<0){var prog=Math.min(100,Math.abs(dy)/window.innerHeight*100);np.style.transform='translateY('+(100-prog)+'%)';}
            }else if(draggingDown){
                dy=e.clientY-sy;
                if(dy>0){np.style.transform='translateY('+dy+'px)';}
            }
        });
        var finish=function(){
            if(draggingUp){
                draggingUp=false;np.style.transition='';
                if(dy<-75) openNP(); else{np.style.transform='';np.style.visibility='hidden';}
            }else if(draggingDown){
                draggingDown=false;np.style.transition='';
                if(dy>90) closeNP(); else np.style.transform='none';
            }
            dy=0;
        };
        document.addEventListener('pointerup',finish);
        document.addEventListener('pointercancel',finish);
    }

    function bindEvents(){
        document.addEventListener('pointerdown',unlockAudio,{once:true});
        $('setBtn').onclick=function(){renderSettings();openSheet('setSheet')};
        $('setClose').onclick=function(){closeSheet('setSheet')};
        $('dwClose').onclick=function(){closeSheet('dwSheet')};

        $('setTabs').onclick=function(e){
            var b=e.target.closest('[data-set-tab]');if(!b)return;
            $('setTabs').querySelectorAll('button').forEach(function(x){x.classList.toggle('cur',x===b)});
            document.querySelectorAll('.set-view').forEach(function(v){v.classList.remove('cur')});
            var target=$('sv-'+b.dataset.setTab);if(target)target.classList.add('cur');
        };

        $('themeGrid').onclick=function(e){var b=e.target.closest('[data-th]');if(b)setTheme(b.dataset.th)};
        $('vsGrid').onclick=function(e){var b=e.target.closest('[data-vs]');if(b){S.vs=b.dataset.vs;persist();renderSettings();if(S.npOpen)renderNP();haptic('light')}};
        $('langList').onclick=function(e){var b=e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)};
        $('tgTint').onclick=function(){S.tint=!S.tint;persist();renderSettings();if(!S.tint){document.documentElement.style.removeProperty('--a');document.documentElement.style.removeProperty('--a3');}else if(curSong())applyTint(curSong())};
        $('tgAnim').onclick=function(){S.anim=!S.anim;persist();renderSettings();if(S.npOpen)renderNP()};
        $('aboutCh').onclick=function(){if(TG&&TG.openTelegramLink)TG.openTelegramLink('https://t.me/'+CHANNEL);else window.open('https://t.me/'+CHANNEL)};
        $('aboutBot').onclick=function(){if(TG&&TG.openTelegramLink)TG.openTelegramLink('https://t.me/'+BOT);else window.open('https://t.me/'+BOT)};
        $('randomBtn').onclick=doRandom;

        $('tabs').onclick=function(e){var b=e.target.closest('[data-tab]');if(!b)return;S.tab=b.dataset.tab;S.activePl=null;S.selectMode=false;S.sel={};scheduleRender({all:1});updateBackBtn();haptic('light')};
        $('q').oninput=function(){var v=this.value;$('qc').classList.toggle('show',!!v);clearTimeout(searchTimer);searchTimer=setTimeout(function(){S.q=v.trim();if(S.tab==='library')loadSongs(true);else scheduleRender({list:1})},240)};
        $('qc').onclick=function(){$('q').value='';this.classList.remove('show');S.q='';if(S.tab==='library')loadSongs(true);else scheduleRender({list:1})};

        $('sortBtn').onclick=function(e){e.stopPropagation();$('sortMenu').classList.toggle('open')};
        $('sortMenu').onclick=function(e){var b=e.target.closest('[data-sort]');if(!b)return;S.sort=b.dataset.sort;$('sortLbl').textContent=b.textContent;$('sortMenu').querySelectorAll('button').forEach(function(x){x.classList.toggle('cur',x===b)});$('sortMenu').classList.remove('open');if(S.tab==='library')loadSongs(true);else scheduleRender({list:1});haptic('light')};
        document.addEventListener('click',function(e){if(!e.target.closest('#sortWrap'))$('sortMenu').classList.remove('open')});
        $('chips').onclick=function(e){var c=e.target.closest('.chip');if(!c)return;S.genre=c.dataset.genre;renderChips();loadSongs(true);haptic('light')};

        // Long press for multi-select
        $('list').addEventListener('pointerdown',function(e){
            var row=e.target.closest('.row');if(!row||e.target.closest('[data-act]'))return;
            var id=row.dataset.id;
            lpTimers[id]=setTimeout(function(){S.selectMode=true;S.sel={};S.sel[id]=true;scheduleRender({sel:1,list:1});haptic('medium')},450);
        });
        ['pointerup','pointerleave','pointercancel','scroll'].forEach(function(ev){document.addEventListener(ev,function(){for(var k in lpTimers){clearTimeout(lpTimers[k]);delete lpTimers[k]}},{passive:true})});

        $('list').onclick=function(e){
            if(e.target.closest('#retryBtn'))return loadSongs(true);
            if(e.target.closest('#clearFiltersBtn')){S.q='';S.genre='All';$('q').value='';$('qc').classList.remove('show');renderChips();loadSongs(true);return}
            var card=e.target.closest('.pl-card');
            if(card){
                if(card.dataset.act==='newpl')return openModal('newPl');
                var keb=e.target.closest('[data-act="keb"]');
                if(keb){var p=S.playlists.find(function(x){return x.id===card.dataset.plid});if(p)openModal('plMenu',{pl:p});return}
                if(card.dataset.plid)openPl(card.dataset.plid);return;
            }
            var row=e.target.closest('.row');if(!row)return;
            var id=row.dataset.id,act=e.target.closest('[data-act]'),pl=activePl(),song=visibleSongs().find(function(s){return String(s.id)===String(id)});
            if(act){
                var a=act.dataset.act;
                if(a==='fav'&&song)toggleFav(song,act);
                else if(a==='info'&&song)openDrawer(song);
                else if(a==='pldel'&&pl)removePlTrack(pl,id);
                return;
            }
            if(S.selectMode){
                if(S.sel[id])delete S.sel[id];else S.sel[id]=true;
                row.classList.toggle('selected',!!S.sel[id]);
                var remaining=Object.keys(S.sel).length;
                if(remaining===0){S.selectMode=false;scheduleRender({sel:1,list:1});}else{scheduleRender({sel:1});}
                haptic('light');return;
            }
            playFromList(id);
        };

        $('playAllBtn').onclick=function(){var a=visibleSongs();if(a.length){S.ctx=[];S.ctxI=-1;setQueueAndPlay(a,0)}};
        $('shuffleAllBtn').onclick=function(){var a=visibleSongs().slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),tmp=a[i];a[i]=a[j];a[j]=tmp}if(a.length){S.ctx=[];S.ctxI=-1;setQueueAndPlay(a,0)}};
        $('clearRecentBtn').onclick=clearRecent;$('newPlBtn').onclick=function(){openModal('newPl')};$('moreBtn').onclick=loadMore;

        if('IntersectionObserver'in window){
            new IntersectionObserver(function(en){
                if(en[0].isIntersecting&&S.tab==='library'&&!S.loading&&!S.error&&S.page<S.pages-1)loadMore();
            },{rootMargin:'750px'}).observe($('more'));
        }

        $('plBack').onclick=function(){S.activePl=null;scheduleRender({tabs:1,list:1});updateBackBtn()};
        $('plPlay').onclick=function(){var p=activePl();if(p&&p.tracks.length){S.ctx=[];S.ctxI=-1;setQueueAndPlay(p.tracks,0)}};
        $('plShuffle').onclick=function(){var p=activePl();if(!p||!p.tracks.length)return;var a=p.tracks.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),tmp=a[i];a[i]=a[j];a[j]=tmp}S.ctx=[];S.ctxI=-1;setQueueAndPlay(a,0)};

        $('selCancel').onclick=function(){S.selectMode=false;S.sel={};scheduleRender({sel:1,list:1})};
        $('selQueue').onclick=function(){var a=visibleSongs().filter(function(s){return S.sel[s.id]});if(a.length){enqueue(a,false);S.selectMode=false;S.sel={};scheduleRender({sel:1,list:1})}};
        $('selPl').onclick=function(){var a=visibleSongs().filter(function(s){return S.sel[s.id]});if(a.length){S._fromSel=true;openModal('picker',{songs:a})}};
        $('selDel').onclick=function(){
            var a=visibleSongs().filter(function(s){return S.sel[s.id]});if(!a.length)return;var pl=activePl();
            if(pl){openModal('confirm',{title:t('confirmRemove').replace('{p}',pl.name),sub:tf('selected',a.length),yes:t('yes'),no:t('no'),onYes:function(){a.forEach(function(s){removePlTrack(pl,s.id)})}});return}
            if(S.tab==='favorites'){a.forEach(function(s){if(S.favs[s.id])toggleFav(s)});return}
            if(S.tab==='recent'){a.forEach(function(s){S.recent=S.recent.filter(function(x){return x.id!==s.id})});persist();scheduleRender({tabs:1,list:1});return}
            if(S.tab==='library'){fetch('/api/app/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TG?TG.initData:'',ids:a.map(function(s){return s.id})})}).then(function(r){return r.json()}).then(function(d){if(d.ok){S.songs=S.songs.filter(function(s){return!S.sel[s.id]});S.total=Math.max(0,S.total-a.length);loadGenres();scheduleRender({list:1});toast(tf('selected',a.length)+' ✓','ok')}else toast(t('adminOnly'),'bad')}).catch(function(){toast(t('errSub'),'bad')})}
        };

        $('pPlay').onclick=togglePlay;$('npPlay').onclick=togglePlay;
        $('pNext').onclick=function(){nextTrack(false)};$('npNext').onclick=function(){nextTrack(false)};
        $('pPrev').onclick=prevTrack;$('npPrev').onclick=prevTrack;
        $('pExpand').onclick=openNP;$('pMeta').onclick=openNP;$('pThumb').onclick=openNP;
        $('pQueueBtn').onclick=openQueue;$('npClose').onclick=closeNP;
        $('npInfo').onclick=function(){var s=curSong();if(s)openDrawer(s)};
        $('npSend').onclick=function(){var s=curSong();if(s)sendToTg(s,this)};
        $('npPl').onclick=function(){var s=curSong();if(s)openModal('picker',{songs:[s]})};
        $('npFav').onclick=function(){var s=curSong();if(s)toggleFav(s,this)};
        $('npChannel').onclick=function(){var s=curSong();if(s)openChannel(s)};
        $('npShuffle').onclick=function(){S.shuffle=!S.shuffle;persist();renderNP();haptic('light')};
        $('npRepeat').onclick=function(){S.repeat=(S.repeat+1)%3;persist();renderNP();haptic('light')};
        $('queueBack').onclick=closeQueue;$('npClearQueue').onclick=clearQueue;

        bindSeek($('pSeek'));bindSeek($('npSeek'));

        // Play any song directly by clicking on its row in Up Next
        $('queueList').onclick=function(e){
            var r=e.target.closest('.qrow');if(!r)return;
            var i=Number(r.dataset.idx),btn=e.target.closest('button[data-act]');
            if(btn){
                var a=btn.dataset.act;
                if(a==='qup')qMove(i,-1);
                else if(a==='qdown')qMove(i,1);
                else if(a==='qdel')qRemove(i);
                return;
            }
            S.qi=i;persist();playCurrent();
        };

        $('scrim').onclick=function(){while(sheetStack.length)closeSheet(sheetStack[sheetStack.length-1]);closeModal();};
        $('dwPlay').onclick=function(){var s=S.drawerSong;if(s){closeSheet('dwSheet');playFromList(s.id)}};
        $('dwNext').onclick=function(){var s=S.drawerSong;if(s){enqueue([s],true);closeSheet('dwSheet')}};
        $('dwQueue').onclick=function(){var s=S.drawerSong;if(s){enqueue([s],false);closeSheet('dwSheet')}};
        $('dwPl').onclick=function(){var s=S.drawerSong;if(s)openModal('picker',{songs:[s]})};
        $('dwChannel').onclick=function(){var s=S.drawerSong;if(s)openChannel(s)};
        $('modalClose').onclick=closeModal;

        $('modal').onclick=function(e){
            var pa=e.target.closest('[data-pact]');
            if(pa&&modalState&&modalState.data&&modalState.data.pl){
                var pp=modalState.data.pl,pa2=pa.dataset.pact;closeModal();
                if(pa2==='play'){S.ctx=[];S.ctxI=-1;setQueueAndPlay(pp.tracks.slice(),0)}
                else if(pa2==='shuffle'){var ar=pp.tracks.slice();for(var i3=ar.length-1;i3>0;i3--){var j3=Math.floor(Math.random()*(i3+1)),tp3=ar[i3];ar[i3]=ar[j3];ar[j3]=tp3}S.ctx=[];S.ctxI=-1;setQueueAndPlay(ar,0)}
                else if(pa2==='rename')openModal('renamePl',{pl:pp});
                else if(pa2==='delete')openModal('confirm',{title:t('remove')+' «'+pp.name+'»',sub:pp.tracks.length===1?t('track'):tf('tracks',pp.tracks.length),yes:t('yes'),no:t('no'),onYes:function(){deletePlaylist(pp)}});
                return;
            }
            var act=e.target.closest('[data-mact]');
            if(act){
                var a=act.dataset.mact;
                if(a==='close')closeModal();
                else if(a==='save')saveModal();
                else if(a==='yes'){var f=modalState&&modalState.data&&modalState.data.onYes;if(f)f();}
                return;
            }
            var np=e.target.closest('[data-newpl]');
            if(np){var songs=modalState&&modalState.data?modalState.data.songs||[]:[];openModal('newPl',{songs:songs});return}
            var pr=e.target.closest('[data-pl]');
            if(pr&&modalState){
                var p=S.playlists.find(function(x){return x.id===pr.dataset.pl});
                var songs2=modalState.data.songs||[];
                if(p&&songs2.length){pickPlaylist(p,songs2);if(S._fromSel){S._fromSel=false;S.selectMode=false;S.sel={};scheduleRender({sel:1,list:1})}}
                else if(p){closeModal();S.tab='playlists';openPl(p.id)}
            }
        };

        $('modal').onkeydown=function(e){if(e.key==='Enter'&&e.target.id==='modalInput')saveModal()};

        setupNPDrag();
        setupSheetDrag('dwSheet','.panel',function(){closeSheet('dwSheet')});
        setupSheetDrag('setSheet','.panel',function(){closeSheet('setSheet')});

        document.addEventListener('keydown',function(e){
            if(e.target.tagName==='INPUT'||S.gameOpen)return;
            if(e.code==='Space'){e.preventDefault();togglePlay()}
            else if(e.key==='ArrowRight')nextTrack(false);
            else if(e.key==='ArrowLeft')prevTrack();
            else if(e.key==='Escape'){
                if(S.lyricsOpen)closeLyrics();
                else if($('modal').classList.contains('open'))closeModal();
                else if(sheetStack.length)closeSheet(sheetStack[sheetStack.length-1]);
                else if(S.queueOpen)closeQueue();
                else if(S.npOpen)closeNP();
            }
        });

        document.addEventListener('visibilitychange',function(){if(!document.hidden)syncLang()});
        window.addEventListener('focus',syncLang);
    }

    function setupTG(){
        if(!TG)return;
        try{
            TG.ready();TG.expand();
            if(TG.disableVerticalSwipes)TG.disableVerticalSwipes();
            if(TG.setHeaderColor)TG.setHeaderColor('#0b0713');
            if(TG.setBackgroundColor)TG.setBackgroundColor('#0b0713');

            var updateSafeAreas=function(){
                var top=0,bot=0;
                if(TG.contentSafeAreaInset&&TG.contentSafeAreaInset.top) top=TG.contentSafeAreaInset.top;
                else if(TG.safeAreaInset&&TG.safeAreaInset.top) top=TG.safeAreaInset.top;
                if(TG.contentSafeAreaInset&&TG.contentSafeAreaInset.bottom) bot=TG.contentSafeAreaInset.bottom;
                else if(TG.safeAreaInset&&TG.safeAreaInset.bottom) bot=TG.safeAreaInset.bottom;
                if(top>0) document.documentElement.style.setProperty('--sat',top+'px');
                if(bot>0) document.documentElement.style.setProperty('--sab',bot+'px');
                var h=TG.viewportStableHeight||TG.viewportHeight;
                if(h)document.documentElement.style.setProperty('--vh',h+'px');
            };
            updateSafeAreas();
            TG.onEvent('viewportChanged',updateSafeAreas);
            TG.onEvent('safeAreaChanged',updateSafeAreas);
            TG.onEvent('contentSafeAreaChanged',updateSafeAreas);

            TG.BackButton.onClick(function(){
                if(S.gameOpen)return exitGame();
                if(S.lyricsOpen)return closeLyrics();
                if($('modal').classList.contains('open'))return closeModal();
                if(sheetStack.length)return closeSheet(sheetStack[sheetStack.length-1]);
                if(S.queueOpen)return closeQueue();
                if(S.npOpen)return closeNP();
                if(S.tab==='playlists'&&activePl()){S.activePl=null;scheduleRender({tabs:1,list:1});return updateBackBtn()}
                try{TG.close()}catch(e){}
            });

            if(!localStorage.getItem('grove.v5')){
                var lc=(TG.initDataUnsafe&&TG.initDataUnsafe.user&&TG.initDataUnsafe.user.language_code||'').slice(0,2);
                if(I18N[lc])S.lang=lc;
            }
        }catch(e){}
    }

    loadPrefs();setupTG();document.body.dataset.theme=S.theme;
    bindEvents();applyLang();renderSettings();
    loadGenres().then(function(){return loadSongs(true)}).then(syncLang);
    if(curSong()){S.dur=curSong().dur||0;renderPlayer()}
</script></body></html>`;}

// ---------------------------------------------------------------- text commands
async function handleTextCommand(m,env,ctx,origin){
    const text=m.text||'',chatId=m.chat.id,isAdmin=ADMIN_IDS.includes(chatId),t=T[await getUserLang(chatId,env)];
    const send=(x,ex)=>tgApi('sendMessage',Object.assign({chat_id:chatId,text:x,parse_mode:'HTML'},ex||{}),env);

    if(text==='/myid')return send(t.myid+'\n'+chatId);
    if(text==='/language'||text==='/lang'){await sendLanguageMenu(chatId,env);return;}

    // /player command now connects directly to the Mini App with Web App button
    if(text==='/player'){
        if(m.chat.type!=='private')return send(t.only_private);
        return send(t.player_prompt,{
            reply_markup:sanitizeKeyboard({
                inline_keyboard:[[btn(t.app_btn,{web_app:{url:APP_URL(origin)}},'primary')]]
            },false)
        });
    }

    if(text==='/bulkfix'&&isAdmin){await setState(chatId,'bulkfix','',env);return send(t.bulkfix);}
    if(text==='/import'&&isAdmin){await setState(chatId,'import','',env);return send(t.import_prompt);}
    if(text==='/done'&&isAdmin){
        const s=await getState(chatId,env);
        if(s&&s.state_type==='import'){await clearState(chatId,env);return send(t.import_done);}
        if(s&&s.state_type==='version'){const p=JSON.parse(s.payload);await clearState(chatId,env);await updateOriginalPost(chatId,p,env);return send(t.done);}
        if(s&&s.state_type==='bulkfix'){await clearState(chatId,env);return send(t.bulkfix_done);}
        if(s&&s.state_type==='awaiting_video_link'){await clearState(chatId,env);return send(t.cancel_op);}
        return send(t.done);
    }
    if(text==='/stats'&&isAdmin){
        const c=await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
        const top=await env.MY_DB.prepare('SELECT artist,COUNT(*) AS cnt FROM songs GROUP BY lower(artist) ORDER BY cnt DESC LIMIT 5').all();
        const total=(c&&c.c)||0,linked=(c&&c.wl)||0;
        const lines=(top.results||[]).map((r,i)=>(i+1)+'. '+escapeHtml(r.artist)+' — '+r.cnt).join('\n');
        return send(t.stats_title+'\n\n'+t.stats_total+' '+total+'\n'+t.stats_linked+' '+linked+'\n'+t.stats_missing+' '+(total-linked)+'\n\n'+t.stats_top+'\n'+(lines||'—'));
    }
    if(text==='/random'){
        const s=await env.MY_DB.prepare('SELECT rowid AS id,* FROM songs WHERE file_id IS NOT NULL ORDER BY RANDOM() LIMIT 1').first();
        if(!s)return send(t.random_empty);
        return sendSongToChat(chatId,s,env);
    }
    if(text==='/purge'&&isAdmin){
        await send(t.purge_start);
        const cl=await env.MY_DB.prepare("UPDATE songs SET artist=TRIM(REPLACE(REPLACE(REPLACE(REPLACE(artist,' - Topic',''),' - VEVO',''),'VEVO',''),'Topic','')) WHERE artist LIKE '%Topic%' OR artist LIKE '%VEVO%'").run();
        const{results:du}=await env.MY_DB.prepare('SELECT channel_msg_id,COUNT(*) AS c FROM songs WHERE channel_msg_id>0 GROUP BY channel_msg_id HAVING c>1').all();
        let del=0;
        for(const d of du||[]){
            const r=await env.MY_DB.prepare('DELETE FROM songs WHERE channel_msg_id=? AND rowid>(SELECT MIN(rowid) FROM songs WHERE channel_msg_id=?)').bind(d.channel_msg_id,d.channel_msg_id).run();
            del+=(r.meta&&r.meta.changes)||0;
        }
        return send(t.purge_done+'\n\nArtists cleaned: '+((cl.meta&&cl.meta.changes)||0)+'\nDuplicate groups: '+(du||[]).length+'\nRows deleted: '+del);
    }
    if(text.startsWith('/addlink')&&isAdmin){
        const parts=text.replace(/^\/addlink(?:@\w+)?\s*/i,'').trim().split(/\s+/);
        if(parts.length<2)return send(t.usage_addlink);
        const link=parts[0],name=parts.slice(1).join(' '),mm=link.match(/\/(\d+)\/?$/);
        if(!mm)return send(t.invalid_link);
        const msgId=parseInt(mm[1],10);
        const r=await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 1').bind(name.toLowerCase(),name.toLowerCase()).first();
        if(!r)return send(t.not_found_name+'"'+escapeHtml(name)+'"');
        await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId,r.rowid).run();
        return send(t.link_added+'\n\n#'+r.rowid+'\n'+escapeHtml(r.artist)+' - '+escapeHtml(r.title)+'\n'+buildChannelLink(msgId));
    }
    if((text.startsWith('/setgenre')||text.startsWith('/setgener'))&&isAdmin){
        const cmd=text.replace(/^\/(?:setgener|setgenre)(?:@\w+)?\s*/i,'').trim();
        const sep=cmd.lastIndexOf('|');let name='',genre='';
        if(sep>=0){name=cmd.slice(0,sep).trim();genre=cmd.slice(sep+1).trim();}
        else{const p=cmd.split(/\s+/);if(p.length>=2){genre=p.pop();name=p.join(' ').trim();}}
        if(!name||!genre)return send(t.usage_setgenre);
        let matches=[];const rid=name.match(/^#(\d+)$/);
        if(rid){const r=await env.MY_DB.prepare('SELECT rowid,title,artist,genre FROM songs WHERE rowid=?').bind(Number(rid[1])).first();if(r)matches=[r];}
        else{const q=name.toLowerCase();const r=await env.MY_DB.prepare('SELECT rowid,title,artist,genre FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 ORDER BY rowid LIMIT 6').bind(q,q).all();matches=r.results||[];}
        if(!matches.length)return send(t.not_found_name+'"'+escapeHtml(name)+'"');
        if(matches.length>1){
            const lines=matches.map((s,i)=>(i+1)+'. #'+s.rowid+' '+escapeHtml(s.artist)+' - '+escapeHtml(s.title)+'\n   '+escapeHtml(s.genre||'—')).join('\n\n');
            return send('🔎:\n\n'+lines+'\n\n/setgenre #'+matches[0].rowid+' | '+escapeHtml(genre));
        }
        const s=matches[0];
        await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre,s.rowid).run();
        return send('✅\n\n'+escapeHtml(s.artist)+' - '+escapeHtml(s.title)+'\n'+escapeHtml(s.genre||'—')+' → <b>'+escapeHtml(genre)+'</b>');
    }
    if(text==='/autogenre'&&isAdmin)return handleAutoGenre(chatId,env,send);
    if(text==='/dbstatus'&&isAdmin){
        const c=await env.MY_DB.prepare('SELECT COUNT(*) AS c,SUM(CASE WHEN channel_msg_id>0 THEN 1 ELSE 0 END) AS wl FROM songs').first();
        const sc=await env.MY_DB.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='songs'").first();
        return send(t.db_status+'\n\nTotal: '+((c&&c.c)||0)+'\nWith link: '+((c&&c.wl)||0)+'\nMissing: '+(((c&&c.c)||0)-((c&&c.wl)||0))+'\n\n<pre>'+escapeHtml((sc&&sc.sql)||'no schema')+'</pre>');
    }
    if(text.startsWith('/dbcheck ')&&isAdmin){
        const q=text.replace(/^\/dbcheck(?:@\w+)?\s*/i,'').trim().toLowerCase();
        const{results}=await env.MY_DB.prepare('SELECT rowid,title,artist,channel_msg_id FROM songs WHERE instr(lower(title),?)>0 OR instr(lower(artist),?)>0 LIMIT 15').bind(q,q).all();
        if(!results||!results.length)return send(t.no_rows+'"'+escapeHtml(q)+'"');
        return send('🔎\n\n'+results.map(r=>'#'+r.rowid+' | '+escapeHtml(r.artist)+' - '+escapeHtml(r.title)+'\nmsg_id: '+(r.channel_msg_id||'NULL')).join('\n\n'));
    }
    if(text.startsWith('/setmsg')&&isAdmin){
        const p=text.replace(/^\/setmsg(?:@\w+)?\s*/i,'').trim().split(/\s+/);
        if(p.length!==2)return send(t.usage_setmsg);
        const rowid=parseInt(p[0],10),msgId=parseInt(p[1],10);
        if(!Number.isSafeInteger(rowid)||!Number.isSafeInteger(msgId))return send(t.must_be_numbers);
        const r=await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE rowid=?').bind(rowid).first();
        if(!r)return send(t.row_not_found+rowid);
        await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(msgId,rowid).run();
        return send(t.updated+'\n\n#'+rowid+'\n'+escapeHtml(r.artist)+' - '+escapeHtml(r.title)+'\nmsg_id = '+msgId+'\n'+buildChannelLink(msgId));
    }
    if(text==='/dedupe'&&isAdmin){
        await send(t.dedupe_start);
        const{results}=await env.MY_DB.prepare("SELECT lower(artist) AS a,lower(title) AS t,COUNT(*) AS c,MAX(COALESCE(channel_msg_id,0)) AS maxid,MIN(COALESCE(channel_msg_id,0)) AS minid FROM songs GROUP BY lower(artist),lower(title) HAVING c>1 AND maxid>0 AND minid=0").all();
        let fixed=0;
        for(const r of results||[]){
            const u=await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE lower(artist)=? AND lower(title)=? AND (channel_msg_id IS NULL OR channel_msg_id=0)').bind(r.maxid,r.a,r.t).run();
            fixed+=(u.meta&&u.meta.changes)||0;
        }
        return send(t.dedupe_done+'\n✅ Fixed: '+fixed);
    }
    if(text.startsWith('/start')){
        const payload=text.split(' ')[1];
        if(!isAdmin&&!(await checkMembership(chatId,env))){
            if(payload&&payload.startsWith('ver_'))await setState(chatId,'pending',payload,env);
            await sendForceJoin(chatId,env);return;
        }
        if(payload&&payload.startsWith('ver_')){await sendVersionsToUser(chatId,payload.slice(4),env,await getUserLang(chatId,env));return;}
        const has=await env.MY_DB.prepare('SELECT lang FROM user_states WHERE chat_id=?').bind(chatId).first();
        if(!has){await sendLanguageMenu(chatId,env);return;}
        await sendWelcome(chatId,env,origin);return;
    }
    if(!text.startsWith('/')){await performSearch(chatId,text,env,t);return;}
    await sendWelcome(chatId,env,origin);
}

async function handleAutoGenre(chatId,env,send){
    const today=new Date().toISOString().slice(0,10),key='ai_calls_'+today,daily=400;
    const models=['@cf/meta/llama-3.1-8b-instruct','@cf/meta/llama-3.2-3b-instruct','@cf/qwen/qwen3-30b-a3b-fp8'];
    const allowed=['Pop','Rock','Hip-Hop','Electronic','House','Techno','Trance','Phonk','Funk','R&B','Soul','Jazz','Blues','Country','Classical','Metal','Indie','Alternative','Reggae','Latin','K-Pop','Soundtrack','Folk','Disco','Afrobeat','Lo-fi','Ambient','Punk','Gospel','World','Acoustic','Dance','Drum and Bass','Dubstep'];
    const aliases={'hip hop':'Hip-Hop',hiphop:'Hip-Hop',rap:'Hip-Hop',edm:'Electronic',electro:'Electronic',kpop:'K-Pop',lofi:'Lo-fi'};
    const norm=raw=>{
        const v=String(raw||'').split(/[\r\n]/)[0].replace(/^\s*genre\s*:\s*/i,'').replace(/["'`]/g,'').trim().replace(/[.!]+$/,'');
        if(!v||v.length>45)return null;
        const parts=v.split(/\s*(?:,|\/|\+|&| and )\s*/i).map(x=>x.trim()).filter(Boolean).slice(0,2),out=[];
        for(const p of parts){const k=p.toLowerCase(),g=aliases[k]||allowed.find(x=>x.toLowerCase()===k);if(!g)return null;if(!out.includes(g))out.push(g);}
        return out.length?out.join(', '):null;
    };
    const kw=s=>{
        const v=((s.artist||'')+' '+(s.title||'')).toLowerCase();
        if(/\b(phonk|drift|cowbell)\b/.test(v))return'Phonk';
        if(/\b(trap|rap|hip.?hop|drill)\b/.test(v))return'Hip-Hop';
        if(/\b(pop|k.?pop)\b/.test(v))return'Pop';
        if(/\bmetal\b/.test(v))return'Metal';
        if(/\b(rock|punk)\b/.test(v))return'Rock';
        const m=v.match(/\b(jazz|blues|funk|reggae|country|classical|techno|house|trance|edm|electronic)\b/);
        return m?(m[1]==='edm'?'Electronic':m[1][0].toUpperCase()+m[1].slice(1)):'Other';
    };
    await env.MY_DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?,'0')").bind(key).run();
    const usage=await env.MY_DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
    let calls=parseInt((usage&&usage.value)||'0',10)||0;
    if(calls>=daily)return send('⚠️ Daily AI limit ('+daily+') reached.');
    await send('⏳ Checking songs that need a genre...');
    const{results}=await env.MY_DB.prepare("SELECT s.rowid,s.title,s.artist FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry') ORDER BY s.rowid LIMIT 5").all();
    if(!results||!results.length){
        const p=await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs WHERE genre IS NULL OR TRIM(genre)='' OR lower(TRIM(genre))='other'").first();
        return send('✅ No unprocessed songs remain.\nStill Other/empty: '+((p&&p.c)||0)+'\nDaily usage: '+calls+'/'+daily);
    }
    let cat=0,ai=0,fb=0,fail=0,rl=false;const manual=[];
    for(const song of results){
        if(calls>=daily)break;let genre=null,lastErr='',att=0;
        for(const model of models){
            if(calls>=daily)break;
            await env.MY_DB.prepare('UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key=?').bind(key).run();
            calls++;att++;
            try{
                if(!env.AI)throw new Error('AI binding missing');
                const r=await env.AI.run(model,{messages:[{role:'system',content:'Reply with ONLY 1-2 comma-separated genres from: '+allowed.join(', ')+'.'},{role:'user',content:'Artist: '+(song.artist||'')+'\nTitle: '+(song.title||'')}],temperature:0,max_tokens:20});
                genre=norm(r&&r.response);if(genre){ai++;break;}lastErr='Invalid output';
            }catch(e){lastErr=e.message;if(/rate|limit|429/i.test(e.message)){rl=true;break;}}
        }
        if(!genre){genre=kw(song);if(genre&&genre!=='Other')fb++;else{fail++;manual.push('#'+song.rowid+' '+song.artist+' - '+song.title);genre='Other';}}
        await env.MY_DB.prepare('UPDATE songs SET genre=? WHERE rowid=?').bind(genre,song.rowid).run();
        await env.MY_DB.prepare("INSERT INTO autogenre_jobs(song_rowid,status,attempts,last_error,updated_at) VALUES(?,?,?,?,datetime('now')) ON CONFLICT(song_rowid) DO UPDATE SET status=excluded.status,attempts=excluded.attempts,last_error=excluded.last_error,updated_at=excluded.updated_at").bind(song.rowid,fail?'retry':'done',att,lastErr).run();
        if(genre!=='Other')cat++;
    }
    const rem=await env.MY_DB.prepare("SELECT COUNT(*) AS c FROM songs s LEFT JOIN autogenre_jobs j ON j.song_rowid=s.rowid WHERE (s.genre IS NULL OR TRIM(s.genre)='' OR lower(TRIM(s.genre))='other') AND (j.song_rowid IS NULL OR j.status='retry')").first();
    let rep='✅ AutoGenre finished.\n\nProcessed: '+results.length+'\nCategorized: '+cat+'\nAI success: '+ai+'\nKeyword fallback: '+fb+'\nNeeds review: '+fail+'\nRemaining: '+((rem&&rem.c)||0)+'\nDaily usage: '+calls+'/'+daily;
    if(calls>Math.ceil(daily*0.7))rep+='\n⚠️ >70% quota used.';
    if(rl)rep+='\n⚠️ Rate limit reached.';
    if(manual.length)rep+='\n\nManual:\n'+manual.slice(0,5).join('\n');
    return send(rep);
}

// ---------------------------------------------------------------- entry points
export default{
    async fetch(request,env,ctx){
        const url=new URL(request.url);
        await ensureSchema(env);
        const mini=await handleMiniApp(request,url,env);
        if(mini)return mini;
        if(request.method!=='POST')return new Response('Grove Music Bot is running 🟣',{status:200});

        try{
            const u=await request.json();
            if(u.callback_query){ctx.waitUntil(handleCallbackQuery(u.callback_query,env,url.origin));return new Response('OK');}
            const m=u.message;if(!m)return new Response('OK');
            const chatId=m.chat.id,isAdmin=ADMIN_IDS.includes(chatId),st=await getState(chatId,env);

            if(isAdmin&&st&&st.state_type==='awaiting_video_link'&&m.text){
                const mm=m.text.match(/\/(\d+)\/?$/);const t=T[await getUserLang(chatId,env)];
                if(!mm){await tgApi('sendMessage',{chat_id:chatId,text:t.invalid_link_format},env);return new Response('OK');}
                const msgId=parseInt(mm[1],10);
                const song=await env.MY_DB.prepare('SELECT artist,title FROM songs WHERE channel_msg_id=?').bind(msgId).first();
                if(!song){await clearState(chatId,env);await tgApi('sendMessage',{chat_id:chatId,text:t.song_not_found_db},env);return new Response('OK');}
                const pd=JSON.parse(st.payload),link=buildChannelLink(msgId);
                const caption='#edit\n🎵 Music | <a href="'+link+'">'+escapeHtml(song.artist+' - '+song.title)+'</a>\n\n🖤 @'+CHANNEL_USERNAME;
                const songKey=getSongKey(song.artist,song.title);
                const kb=channelKeyboard(url.origin+'/app',songKey,false);
                const method=pd.mediaType==='video'?'sendVideo':'sendAnimation',param=pd.mediaType==='video'?'video':'animation';
                await tgApi(method,{chat_id:chatId,[param]:pd.fileId,caption,parse_mode:'HTML',reply_markup:sanitizeKeyboard(kb,false),reply_to_message_id:m.message_id},env);
                const postId=Math.random().toString(36).slice(2,8);
                await env.MY_DB.prepare('INSERT INTO pending_posts(post_id,data) VALUES(?,?)').bind(postId,JSON.stringify({mediaType:pd.mediaType,fileId:pd.fileId,caption,inlineKeyboard:kb,targetMsgId:msgId,appUrl:url.origin+'/app'})).run();
                await clearState(chatId,env);
                await tgApi('sendMessage',{chat_id:chatId,text:t.post_channel,parse_mode:'HTML',reply_markup:sanitizeKeyboard({inline_keyboard:[[btn(t.send_now,{callback_data:'pnow-'+postId},'success')],[btn(t.m15,{callback_data:'s15-'+postId},'primary'),btn(t.m30,{callback_data:'s30-'+postId},'primary')],[btn(t.h1,{callback_data:'s60-'+postId},'primary'),btn(t.h2,{callback_data:'s120-'+postId},'primary')],[btn(t.cancel,{callback_data:'scancel-'+postId},'danger')]]},false)},env);
                return new Response('OK');
            }

            if(m.audio&&isAdmin){
                if(m.forward_from_chat&&m.forward_from_message_id&&st&&st.state_type==='bulkfix'){
                    const isCh=m.forward_from_chat.username===CHANNEL_USERNAME||String(m.forward_from_chat.id)===String(CHANNEL_ID);
                    if(isCh){
                        const t=T[await getUserLang(chatId,env)];
                        const byF=await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE file_id=?').bind(m.audio.file_id).first();
                        const matched=byF||await env.MY_DB.prepare('SELECT rowid,title,artist FROM songs WHERE lower(title)=lower(?) AND lower(artist)=lower(?) LIMIT 1').bind(m.audio.title||'',m.audio.performer||'').first();
                        if(matched){
                            await env.MY_DB.prepare('UPDATE songs SET channel_msg_id=? WHERE rowid=?').bind(m.forward_from_message_id,matched.rowid).run();
                            await tgApi('sendMessage',{chat_id:chatId,text:t.bulkfix_updated+'\n'+escapeHtml(matched.artist)+' - '+escapeHtml(matched.title)+'\nmsg_id = '+m.forward_from_message_id,parse_mode:'HTML'},env);
                        }else await tgApi('sendMessage',{chat_id:chatId,text:t.bulkfix_notfound+'\n'+escapeHtml((m.audio.performer||'?')+' - '+(m.audio.title||'?')),parse_mode:'HTML'},env);
                        return new Response('OK');
                    }
                }
                if(st&&st.state_type==='version'){
                    const p=JSON.parse(st.payload),label=m.audio.title||m.audio.file_name||'New';
                    const vId='v'+p.key.replace(/[^a-z0-9]/gi,'')+Math.random().toString(36).slice(2,8);
                    await env.MY_DB.prepare('INSERT INTO versions(version_id,song_key,label,file_id) VALUES(?,?,?,?)').bind(vId,p.key,label,m.audio.file_id).run();
                    const t=T[await getUserLang(chatId,env)];
                    await tgApi('sendMessage',{chat_id:chatId,text:t.ver_recv,reply_markup:sanitizeKeyboard({inline_keyboard:[[btn(t.done,{callback_data:'donever-'+p.key},'success')],[btn(t.cancel_op,{callback_data:'cancelver-'+p.key},'danger')]]},false)},env);
                    return new Response('OK');
                }
                if(st&&st.state_type==='import'){
                    const oid=(m.forward_from_chat&&m.forward_from_chat.username===CHANNEL_USERNAME)?m.forward_from_message_id:null;
                    await saveSongToIndex(m.audio.file_id,m.audio.title||'Unknown',m.audio.performer||'Unknown',oid,env,m.audio.album||'','');
                    const t=T[await getUserLang(chatId,env)];
                    await tgApi('sendMessage',{chat_id:chatId,text:t.imported},env);
                    return new Response('OK');
                }
                ctx.waitUntil(handleAudioMessage(m,url.origin,env));
                return new Response('OK');
            }

            if((m.video||m.animation)&&isAdmin){
                if(st&&['version','import','bulkfix'].includes(st.state_type))return new Response('OK');
                const mediaType=m.video?'video':'animation',fileId=m.video?m.video.file_id:m.animation.file_id;
                await setState(chatId,'awaiting_video_link',JSON.stringify({fileId,mediaType}),env);
                const t=T[await getUserLang(chatId,env)];
                await tgApi('sendMessage',{chat_id:chatId,text:t.video_received},env);
                return new Response('OK');
            }

            if(m.text){ctx.waitUntil(handleTextCommand(m,env,ctx,url.origin));return new Response('OK');}
            return new Response('OK');
        }catch(e){return new Response('Error: '+e.message,{status:500});}
    },

    async scheduled(event,env,ctx){
        await ensureSchema(env);const now=Date.now();
        try{
            const last=await env.MY_DB.prepare("SELECT value FROM settings WHERE key='last_backup'").first();
            if(now-(parseInt((last&&last.value)||'0',10)||0)>=86400000){
                const songs=await env.MY_DB.prepare('SELECT rowid,* FROM songs ORDER BY rowid').all();
                const versions=await env.MY_DB.prepare('SELECT rowid,* FROM versions ORDER BY rowid').all();
                const backup={date:new Date().toISOString(),songs_count:(songs.results||[]).length,songs:songs.results||[],versions:versions.results||[]};
                const form=new FormData();
                form.append('chat_id',String(ADMIN_IDS[0]));
                form.append('document',new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),'grove_backup_'+new Date().toISOString().slice(0,10)+'.json');
                form.append('caption','💾 Backup | '+(songs.results||[]).length+' songs');
                const res=await fetch('https://api.telegram.org/bot'+cfg(env).BOT_TOKEN+'/sendDocument',{method:'POST',body:form});
                if(res.ok)await env.MY_DB.prepare("INSERT INTO settings(key,value) VALUES('last_backup',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(now)).run();
            }
        }catch(e){}

        const{results}=await env.MY_DB.prepare('SELECT * FROM schedules WHERE target_time<=? ORDER BY target_time ASC LIMIT 10').bind(now).all();
        for(const row of results||[]){
            try{await publishPending(JSON.parse(row.data),env);}catch(e){}
            try{await env.MY_DB.prepare('DELETE FROM schedules WHERE id=?').bind(row.id).run();}catch(e){}
        }
    }
};
