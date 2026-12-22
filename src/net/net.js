/* 《學者對決》v5 網路模組（window.SDNet，正式版）
   - 在 src/net/mock.js 之後載入，覆蓋 window.SDNet。介面見 SPEC_V5.md「SDNet 介面」。
   - 共用教檢網的 Firebase 專案 teacher-exam-bank（compat 10.14.1、App Check ReCaptchaEnterprise，與教檢網相同）。
   - file:// 、Firebase 載入失敗、沒登入：方法回傳 {ok:false, reason:'offline'|'guest'}，不丟例外。
   - 想保留 mock（開發／測試）：網址加 ?mock=1，或在載入前設 window.SD_NET_KEEP_MOCK=true，或 localStorage['sduel-net']='mock'。
   - 讀寫節制（Spark 免費額度）：不輪詢；監聽只在有訂閱者時開；配對完刪佇列；結束後刪 moves。
   所有 Firestore 集合與欄位對應 firebase/firestore.rules。 */
(function () {
  'use strict';
  var W = window;
  var qs = ''; try { qs = location.search || ''; } catch (e) {}
  var keepMock = false;
  try { keepMock = !!(W.SD_NET_KEEP_MOCK || /[?&]mock=1\b/.test(qs) || localStorage.getItem('sduel-net') === 'mock'); } catch (e) {}
  if (keepMock && W.SDNet) { return; }
  /* ?emu=1（只在 localhost／127.0.0.1 有效）：連本機 Firestore／Auth 模擬器並略過 App Check，供 e2e 測試；正式網址不會觸發 */
  try {
    if (/[?&]emu=1\b/.test(qs) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !W.SD_FB_EMULATOR) {
      var qv = function (k, d) { var m = new RegExp('[?&]' + k + '=(\\d+)').exec(qs); return m ? +m[1] : d; };
      W.SD_FB_EMULATOR = { host: location.hostname, firestore: qv('efs', 8080), auth: qv('eau', 9099) };
    }
  } catch (e) {}

  var CFG = { apiKey: 'AIzaSyAZhjkwVemO-h-n4-wwdevlUFTMlxr1yxE', authDomain: 'teacher-exam-bank.firebaseapp.com', projectId: 'teacher-exam-bank', storageBucket: 'teacher-exam-bank.firebasestorage.app', messagingSenderId: '335687954778', appId: '1:335687954778:web:760e739292893e1754c363' };
  var SITE_KEY = '6LehUUwuAAAAAKt2nEq19MHqSidltOuedAIdT1mw';
  var FBV = '10.14.1';
  var TEXAM_URL = 'https://102938374jdk.github.io/teacher-exam/';
  var UDOM = '@id.teacher-exam-bank.web.app';
  var CODEA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var EMO_RE = /^[a-z0-9_]{1,20}$/;
  var HB_MS = 20000, DEAD_MS = 60000, QUEUE_MS = 30000, NOSHOW_MS = 20000, ROOM_MS = 10 * 60000, TTL_MS = 36 * 3600000;

  var S = { mode: 'offline', reason: 'offline', u: null, db: null, auth: null, doc: null, DK: null, name: '', pendingPw: '', userCbs: [], p: null, cache: null, cacheAt: 0, cloudAt: 0, cloudT: null, cloudQ: null };

  /* ---------- 小工具 ---------- */
  function fail(r, x) { var o = {}; if (x) for (var k in x) o[k] = x[k]; o.ok = false; o.reason = r; return o; }
  function gate() { if (S.mode !== 'firebase') return fail('offline'); if (!S.u) return fail('guest'); return null; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function TS() { return W.firebase.firestore.FieldValue.serverTimestamp(); }
  function EXP() { return W.firebase.firestore.Timestamp.fromMillis(Date.now() + TTL_MS); }
  function ms(t) { return t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : 0); }
  function b64e(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function b64d(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  var TE = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null, TD = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  function randCode() { var k = ''; for (var i = 0; i < 6; i++) k += CODEA[Math.floor(Math.random() * CODEA.length)]; return k; }
  function loadL(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function emitUser() { var u = api.user(); S.userCbs.slice().forEach(function (f) { try { f(u); } catch (e) { console.error(e); } }); }
  function mkSub(arr, cb) { arr.push(cb); return function () { var i = arr.indexOf(cb); if (i >= 0) arr.splice(i, 1); }; }

  /* ---------- 資料金鑰（與教檢網 src.html 的 kek / wrapDK / unwrapDK / dec 完全相同） ---------- */
  async function kek(secret, salt) {
    var base = await crypto.subtle.importKey('raw', TE.encode(secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function unwrapDK(w, secret) { var k = await kek(secret, b64d(w.s)); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(w.i) }, k, b64d(w.c))); }
  async function decWith(DK, e) { return JSON.parse(TD.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(e.i) }, DK, b64d(e.c)))); }
  function normRC(x) { return (x || '').toUpperCase().replace(/[^A-Z2-9]/g, '').replace(/(.{4})(?=.)/g, '$1-'); }
  function dkKey() { return 'texam-dk-' + S.u.uid; }
  async function setDK(raw) {
    S.DK = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    try { localStorage.setItem(dkKey(), b64e(raw)); } catch (e) {}
    S.pendingPw = ''; S.cache = null; return true;
  }
  async function tryCachedDK() {
    var c = S.doc; S.DK = null;
    if (!c || !c.wk) return false;
    var cached = null; try { cached = localStorage.getItem(dkKey()); } catch (e) {}
    if (!cached) return false;
    try {
      var k = await crypto.subtle.importKey('raw', b64d(cached), 'AES-GCM', false, ['encrypt', 'decrypt']);
      if (c.enc) await decWith(k, c.enc);   /* 驗證金鑰真的能解 */
      S.DK = k; return true;
    } catch (e) { return false; }
  }

  /* ---------- 載入 Firebase ---------- */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); var done = false;
      var t = setTimeout(function () { if (!done) { done = true; rej(new Error('timeout ' + src)); } }, 9000);
      s.src = src; s.onload = function () { if (!done) { done = true; clearTimeout(t); res(); } };
      s.onerror = function () { if (!done) { done = true; clearTimeout(t); rej(new Error('load ' + src)); } };
      document.head.appendChild(s);
    });
  }
  async function ensureFirebase() {
    if (W.firebase && W.firebase.firestore && W.firebase.auth) return;
    var base = 'https://www.gstatic.com/firebasejs/' + FBV + '/firebase-';
    if (!W.firebase) await loadScript(base + 'app-compat.js');
    if (!W.firebase.appCheck) { try { await loadScript(base + 'app-check-compat.js'); } catch (e) { /* 沒有 App Check 也試試 */ } }
    if (!W.firebase.auth) await loadScript(base + 'auth-compat.js');
    if (!W.firebase.firestore) await loadScript(base + 'firestore-compat.js');
  }
  function setupFirebase() {
    var fb = W.firebase, app;
    if (fb.apps && fb.apps.length) app = fb.app();
    else {
      app = fb.initializeApp(W.FB_CONFIG || CFG);
      if (!W.SD_FB_EMULATOR) try { fb.appCheck().activate(new fb.appCheck.ReCaptchaEnterpriseProvider(SITE_KEY), true); } catch (e) { console.warn('[SDNet] AppCheck', e && e.message); }
    }
    S.auth = fb.auth(); S.db = fb.firestore();
    if (W.SD_FB_EMULATOR) {   /* 僅測試用：連本機模擬器 */
      var em = W.SD_FB_EMULATOR; S.db.useEmulator(em.host || '127.0.0.1', em.firestore || 8080); S.auth.useEmulator('http://' + (em.host || '127.0.0.1') + ':' + (em.auth || 9099), { disableWarnings: true });
    }
  }

  /* ---------- 登入狀態 ---------- */
  async function onAuth(u) {
    stopAllWatchers();
    S.cache = null; S.doc = null; S.DK = null; S.name = ''; S.acc = null; S.adm = null; accStop();
    if (!u) { var had = !!S.u; S.u = null; S.reason = 'guest'; presenceStop(); if (had) api.clearPkg(); emitUser(); return; }
    S.u = u; S.reason = '';
    try {
      var snap = await S.db.collection('users').doc(u.uid).get();
      S.doc = snap.exists ? snap.data() : null;
    } catch (e) { console.warn('[SDNet] users', e && e.message); S.doc = null; }
    var nick = loadL('texam-nick-' + u.uid);
    S.name = ((S.doc && S.doc.name) || (typeof nick === 'string' ? nick : '') || showId(u) || '同學').slice(0, 20);
    await tryCachedDK();
    try { await accRefresh(); } catch (e) {}
    accAttach();
    presenceStart();
    emitUser();
  }
  function showId(u) { var m = u && u.email || ''; return m.endsWith(UDOM) ? m.slice(0, -UDOM.length) : m.split('@')[0]; }

  /* ---------- 教檢網作答紀錄 ---------- */
  var quizSecs = null;
  function secsOf(id) {
    if (!quizSecs) { quizSecs = {}; (W.SD_QUIZ || []).forEach(function (q) { quizSecs[q.id] = q.secs || []; }); }
    return quizSecs[id] || null;
  }
  /* prog：{題目id:{n:作答次數,c:答對次數,w,st,last}}；secs：節次 id（chi-5-2）；章＝前兩段（chi-5） */
  function calcTexam(prog, secsFn) {
    var out = { ok: true, unlocked: true, bySec: {}, byChap: {}, correctIds: [], total: 0, correct: 0, tries: 0, hits: 0, last: 0 };
    Object.keys(prog || {}).forEach(function (id) {
      var p = prog[id]; if (!p || !(p.n > 0)) return;
      out.total++; out.tries += p.n | 0; out.hits += p.c | 0; if (p.last > out.last) out.last = p.last;
      var good = (p.c | 0) > 0; if (good) { out.correct++; out.correctIds.push(id); }
      var secs = (secsFn || secsOf)(id); if (!secs) return;
      var seenC = {};
      secs.forEach(function (sec) {
        var b = out.bySec[sec] || (out.bySec[sec] = { n: 0, ok: 0 }); b.n++; if (good) b.ok++;
        var ch = sec.split('-').slice(0, 2).join('-');
        if (!seenC[ch]) { seenC[ch] = 1; var c = out.byChap[ch] || (out.byChap[ch] = { n: 0, ok: 0 }); c.n++; if (good) c.ok++; }
      });
    });
    out.correctIds.sort();
    return out;
  }
  function emptyTexam(unlocked, reason) { return { ok: !reason || reason === 'locked' || reason === 'nodata', unlocked: !!unlocked, reason: reason || '', bySec: {}, byChap: {}, correctIds: [], total: 0, correct: 0, tries: 0, hits: 0, last: 0 }; }

  /* ---------- 公開 API ---------- */
  var api = {
    __real: true,
    get mode() { return S.mode; },
    init: function () {
      if (S.p) return S.p;
      S.p = (async function () {
        try {
          if (!/^https?:$/.test(location.protocol)) { S.mode = 'offline'; return; }
          if (!(W.crypto && W.crypto.subtle)) { S.mode = 'offline'; return; }
          await ensureFirebase(); setupFirebase();
          S.mode = 'firebase';
          await new Promise(function (res) {
            var done = false, t = setTimeout(function () { if (!done) { done = true; res(); } }, 8000);
            S.auth.onAuthStateChanged(function (u) {
              (S.authP = onAuth(u)).catch(function (e) { console.warn(e); }).then(function () { if (!done) { done = true; clearTimeout(t); res(); } });
            }, function () { if (!done) { done = true; res(); } });
          });
        } catch (e) { console.warn('[SDNet] 降級為離線：', e && e.message); S.mode = 'offline'; S.u = null; }
      })();
      return S.p;
    },
    status: function () { return { mode: S.mode, signedIn: !!S.u, unlocked: !!S.DK }; },
    user: function () { return S.u ? { uid: S.u.uid, name: S.name, provider: S.u.providerData && S.u.providerData.some(function (p) { return p.providerId === 'password'; }) ? 'password' : (S.u.providerData && S.u.providerData.some(function (p) { return p.providerId === 'google.com'; }) ? 'google' : 'other') } : null; },
    onUser: function (cb) { return mkSub(S.userCbs, cb); },
    /* 開教檢網登入頁（新分頁）。本站內登入請用 signIn / signInGoogle。 */
    login: function () { try { W.open(TEXAM_URL, '_blank', 'noopener'); } catch (e) {} return { ok: true, url: TEXAM_URL }; },
    texamUrl: function (hash) { return TEXAM_URL + (hash ? '#' + hash : ''); },
    /* 本站內登入：帳號名稱或 email＋密碼（與教檢網相同對應）；成功後登入密碼會順便拿來解鎖資料金鑰 */
    signIn: async function (id, pw) {
      if (S.mode !== 'firebase') return fail('offline');
      id = String(id || '').trim(); if (!id || !pw) return fail('empty');
      var mail = id.indexOf('@') < 0 ? id.toLowerCase() + UDOM : id;
      S.pendingPw = pw;
      try { await S.auth.signInWithEmailAndPassword(mail, pw); await waitUser(); if (S.u && !S.DK) await api.unlock(pw, true); return { ok: true, unlocked: !!S.DK }; }
      catch (e) { S.pendingPw = ''; return fail(e && e.code || 'error', { message: e && e.message }); }
    },
    signInGoogle: async function () {
      if (S.mode !== 'firebase') return fail('offline');
      try { var pv = new W.firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' }); await S.auth.signInWithPopup(pv); await waitUser(); return { ok: true, unlocked: !!S.DK }; }
      catch (e) { return fail(e && e.code || 'error', { message: e && e.message }); }
    },
    logout: async function () {
      if (S.mode !== 'firebase') return fail('offline');
      try { await api.clearPkg(); await S.auth.signOut(); return { ok: true }; } catch (e) { return fail('error', { message: e && e.message }); }
    },
    /* 解鎖教檢資料：登入密碼／資料密碼／備援碼（不會寫入 users 文件） */
    unlock: async function (secret, silent) {
      var g = gate(); if (g) return g;
      secret = String(secret || '').trim(); if (!secret) return fail('empty');
      var c = S.doc; if (!c || !c.wk) return fail('nodata');
      var raw = null, ws = [c.wk.dp, c.wk.pw].filter(Boolean), i;
      for (i = 0; i < ws.length && !raw; i++) { try { raw = await unwrapDK(ws[i], secret); } catch (e) {} }
      if (!raw && c.wk.rc) { try { raw = await unwrapDK(c.wk.rc, normRC(secret)); } catch (e) {} }
      if (!raw) return fail('wrong');
      await setDK(raw);
      if (!silent) emitUser();
      return { ok: true };
    },
    /* 教檢網作答統計；opts.force 略過 60 秒快取 */
    texam: async function (opts) {
      if (S.mode !== 'firebase') return fail('offline', emptyTexam(false));
      if (!S.u) return fail('guest', emptyTexam(false));
      if (!S.DK) { var r = emptyTexam(false, S.doc && S.doc.wk ? 'locked' : 'nodata'); r.ok = true; return r; }
      if (S.cache && !(opts && opts.force) && Date.now() - S.cacheAt < 60000) return S.cache;
      try {
        var snap = await S.db.collection('users').doc(S.u.uid).get();
        var c = snap.exists ? snap.data() : null; S.doc = c || S.doc;
        var data = c && c.enc ? await decWith(S.DK, c.enc) : { prog: {} };
        S.cache = calcTexam(data.prog); S.cacheAt = Date.now(); return S.cache;
      } catch (e) { return fail('error', Object.assign(emptyTexam(true), { message: e && e.message })); }
    },

    /* ---------- 雲端存檔 duel/{uid}（欄位 v、save（JSON 字串）、at） ---------- */
    cloudLoad: async function () {
      var g = gate() || noAcc(); if (g) return g;
      try { var s = await S.db.doc('duel/' + S.u.uid).get(); if (!s.exists) return { ok: true, save: null, at: 0 }; var d = s.data(); return { ok: true, save: JSON.parse(d.save), at: ms(d.at) }; }
      catch (e) { return fail('error', { message: e && e.message }); }
    },
    /* 最短 8 秒寫一次（合併最後一份）；超過 280k 字元不寫 */
    cloudSave: function (save) {
      var g = gate() || noAcc(); if (g) return Promise.resolve(g);
      var str; try { str = JSON.stringify(save); } catch (e) { return Promise.resolve(fail('badsave')); }
      if (str.length > 280000) return Promise.resolve(fail('toolarge'));
      return new Promise(function (res) {
        S.cloudQ = { str: str, res: (S.cloudQ ? S.cloudQ.res.concat([res]) : [res]) };
        function flush() {
          var q = S.cloudQ; S.cloudQ = null; S.cloudT = null; if (!q) return; S.cloudAt = Date.now();
          S.db.doc('duel/' + S.u.uid).set({ v: 1, save: q.str, at: TS() }).then(function () { q.res.forEach(function (f) { f({ ok: true }); }); }, function (e) { q.res.forEach(function (f) { f(fail(e && e.code === 'permission-denied' ? 'noaccess' : 'error', { message: e && e.message })); }); });
        }
        var wt = Math.max(0, 8000 - (Date.now() - S.cloudAt));
        if (!S.cloudT) S.cloudT = setTimeout(flush, wt);
      });
    },

    friends: null, chat: null, match: null
  };
  function waitUser() { return new Promise(function (r) { var t = 0; (function chk() { if (S.u || t > 60) return r(S.authP); t++; setTimeout(chk, 100); })(); }).then(function () { return S.authP; }); }

  /* ---------- 遊玩資格（向站長申請；duelAccess/{uid}；管理員＝admins/{uid}，視同核准） ---------- */
  var AC = { un: null, subs: [] };
  function accOf(d, adm) {
    if (adm) return { ok: true, st: 'ok', admin: true, note: '', at: 0 };
    if (!d) return { ok: true, st: 'none', note: '', at: 0 };
    return { ok: true, st: d.st === 'ok' || d.st === 'no' || d.st === 'pending' ? d.st : 'none', note: d.note || '', at: ms(d.at), dat: ms(d.dat) };
  }
  async function accRefresh() {
    if (!S.u || S.mode !== 'firebase') return null;
    var netErr = function (e) { if (e && (e.code === 'unavailable' || /offline|network/i.test(e.message || ''))) throw e; };
    var r = await Promise.all([S.db.doc('admins/' + S.u.uid).get().then(function (x) { return x.exists; }, function (e) { netErr(e); return false; }), S.db.doc('duelAccess/' + S.u.uid).get().then(function (x) { return x.exists ? x.data() : null; }, function (e) { netErr(e); return null; })]);
    S.adm = r[0]; S.accDoc = r[1]; S.acc = accOf(r[1], r[0]); return S.acc;
  }
  function accWatch() {}
  function accStop() { if (AC.un) { AC.un(); AC.un = null; } }
  function noAcc() { if (S.acc && S.acc.st !== 'ok') return { ok: false, reason: 'noaccess', st: S.acc.st }; return null; }
  api.access = async function () {
    var g = gate(); if (g) return Object.assign({ st: 'none', note: '', at: 0 }, g);
    try { return await accRefresh(); }
    catch (e) {   /* 連不上伺服器：這個瀏覽器若有同一帳號的本體快取，就讓閘門放行（loadGame 會用快取離線開啟） */
      var c = await cacheGet(); if (c && c.uid === S.u.uid) return { ok: true, st: 'ok', note: '', at: 0, offline: true };
      return fail('error', { st: 'none', message: e && e.message });
    }
  };
  /* 訂閱遊玩資格變化。登入前訂閱也有效：登入（或換帳號）後會自動接上，登出時停止。 */
  function accAttach() {
    if (AC.un || !AC.subs.length || !S.u || S.mode !== 'firebase') return;
    var lastK = null;
    AC.un = S.db.doc('duelAccess/' + S.u.uid).onSnapshot(function (x) {
      if (x.metadata.hasPendingWrites || x.metadata.fromCache) return;   /* 本地樂觀寫入（可能之後被規則退回）不算數，只認伺服器確認的狀態 */
      S.accDoc = x.exists ? x.data() : null; S.acc = accOf(S.accDoc, S.adm);
      var k = S.acc.st + '|' + S.acc.note; if (k === lastK) return; lastK = k;   /* 狀態沒變就不重複通知 */
      AC.subs.slice().forEach(function (f) { try { f(S.acc); } catch (e) { console.error(e); } });
    }, function () {});
  }
  api.onAccess = function (cb) {
    var un = mkSub(AC.subs, cb); accAttach();
    return function () { un(); if (!AC.subs.length) accStop(); };
  };
  api.isAdmin = async function () { var g = gate(); if (g) return false; if (S.adm == null) await accRefresh(); return !!S.adm; };
  api.apply = async function (msg) {
    var g = gate(); if (g) return g;
    try {
      var ref = S.db.doc('duelAccess/' + S.u.uid), x = await ref.get();
      if (x.exists) {
        var d = x.data();
        if (d.st === 'ok') return fail('already'); if (d.st === 'pending') return fail('pending');
        var dat = ms(d.dat);
        if (d.st === 'no' && dat && Date.now() - dat < 86400000) return fail('wait', { until: dat + 86400000, note: d.note || '' });
        await ref.delete();   /* 被拒滿 24 小時：刪掉舊的再重申請 */
      }
      await ref.set({ name: S.name, msg: String(msg || '').slice(0, 200), at: TS(), st: 'pending' });
      await accRefresh(); return { ok: true, st: 'pending' };
    } catch (e) { return fail(e && e.code === 'permission-denied' ? 'wait' : 'error', { message: e && e.message }); }
  };
  api.withdraw = async function () {
    var g = gate(); if (g) return g;
    try { await S.db.doc('duelAccess/' + S.u.uid).delete(); await accRefresh(); return { ok: true }; } catch (e) { return fail('error', { message: e && e.message }); }
  };
  function adminSet(uid, st, note) {
    var g = gate(); if (g) return Promise.resolve(g);
    var d = { st: st, by: S.u.uid, dat: TS() }; if (note) d.note = String(note).slice(0, 100);
    return S.db.doc('duelAccess/' + uid).update(d).then(function () { return { ok: true }; }, function (e) { return fail(e && e.code === 'permission-denied' ? 'notadmin' : 'error', { message: e && e.message }); });
  }
  api.admin = {
    list: function (cb) {
      if (!S.u || S.mode !== 'firebase') { setTimeout(function () { cb([], gate() || fail('guest')); }, 0); return function () {}; }
      return S.db.collection('duelAccess').limit(300).onSnapshot(function (s) {
        var items = s.docs.map(function (d) { var x = d.data(); return { uid: d.id, name: x.name || '', msg: x.msg || '', st: x.st, at: ms(x.at), by: x.by || '', dat: ms(x.dat), note: x.note || '' }; });
        var rank = { pending: 0, no: 1, ok: 2 };
        items.sort(function (a, b) { return (rank[a.st] - rank[b.st]) || (b.at - a.at); });
        try { cb(items); } catch (e) { console.error(e); }
      }, function (e) { try { cb([], fail(e && e.code === 'permission-denied' ? 'notadmin' : 'error')); } catch (x) {} });
    },
    approve: function (uid) { return adminSet(uid, 'ok'); },
    reject: function (uid, note) { return adminSet(uid, 'no', note); },
    revoke: function (uid, note) { return adminSet(uid, 'no', note); }
  };

  /* ---------- 遊戲本體（只給核准者下載）：duelPkg/meta ＋ duelPkgParts/{ver}_{n} ---------- */
  var DEV = false;
  try { DEV = /[?&]dev=1\b/.test(qs) && (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); } catch (e) {}
  var PKG = { loaded: false, revokeUn: null, revCbs: [], loading: null };
  async function sha256(text) { var b = await crypto.subtle.digest('SHA-256', TE.encode(text)); return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function idb() {
    return new Promise(function (res, rej) {
      if (typeof indexedDB === 'undefined') return rej(new Error('noidb'));
      var r = indexedDB.open('sduel-pkg', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('k'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function idbDo(mode, fn) { return idb().then(function (d) { return new Promise(function (res, rej) { var tx = d.transaction('k', mode), q = fn(tx.objectStore('k')); tx.oncomplete = function () { d.close(); res(q && q.result); }; tx.onerror = function () { d.close(); rej(tx.error); }; }); }); }
  function cacheGet() { return idbDo('readonly', function (st) { return st.get('cur'); }).catch(function () { return null; }); }
  function cachePut(v) { return idbDo('readwrite', function (st) { return st.put(v, 'cur'); }).catch(function () {}); }
  function cacheDel() { return idbDo('readwrite', function (st) { return st.delete('cur'); }).catch(function () {}); }
  function injectOne(f) {
    return new Promise(function (res, rej) {
      if (f.type === 'css') { var st = document.createElement('style'); st.setAttribute('data-pkg', f.path); st.textContent = f.text; document.head.appendChild(st); return res(); }
      var url = URL.createObjectURL(new Blob([f.text], { type: 'text/javascript;charset=utf-8' })), sc = document.createElement('script');
      sc.async = false; sc.src = url; sc.setAttribute('data-pkg', f.path);
      sc.onload = function () { URL.revokeObjectURL(url); res(); }; sc.onerror = function () { URL.revokeObjectURL(url); rej(new Error('inject ' + f.path)); };
      document.head.appendChild(sc);
    });
  }
  function revokeWatch() {
    if (PKG.revokeUn || !S.u || S.adm) return;
    PKG.revokeUn = S.db.doc('duelAccess/' + S.u.uid).onSnapshot(function (x) {
      if (x.metadata.hasPendingWrites || x.metadata.fromCache) return;   /* 離線時的空快取不算撤銷，只認伺服器確認 */
      var d = x.exists ? x.data() : null;
      if (!d || d.st !== 'ok') { api.clearPkg().then(function () { if (PKG.revCbs.length) PKG.revCbs.slice().forEach(function (f) { try { f(); } catch (e) {} }); else { try { location.reload(); } catch (e) {} } }); }
    }, function () {});
  }
  api.gateRequired = function () { return !DEV; };
  api.onRevoked = function (cb) { return mkSub(PKG.revCbs, cb); };
  api.clearPkg = async function () { await cacheDel(); if (PKG.revokeUn) { PKG.revokeUn(); PKG.revokeUn = null; } return { ok: true }; };
  /* 下載（或讀快取）並注入遊戲本體。onProgress({done,total,phase})。成功 {ok:true,ver,cached}；失敗 reason：offline／guest／denied／nopkg／hash／error */
  api.loadGame = function (onProgress) {
    if (PKG.loaded) return Promise.resolve({ ok: true, ver: PKG.ver, cached: true, already: true });
    if (PKG.loading) return PKG.loading;
    var prog = function (d, t, ph) { if (onProgress) { try { onProgress({ done: d, total: t, phase: ph }); } catch (e) {} } };
    PKG.loading = (async function () {
      try {
        if (DEV) {   /* 本機開發：依 src/gate/manifest.js 直接載入本機檔案（部署的空殼沒有這些檔案） */
          var list = W.SD_MANIFEST || [], n = 0;
          for (var i = 0; i < list.length; i++) {
            var f = list[i];
            await new Promise(function (res, rej) {
              if (f.type === 'css') { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = f.path; l.onload = function () { res(); }; l.onerror = function () { rej(new Error(f.path)); }; document.head.appendChild(l); }
              else { var sc = document.createElement('script'); sc.src = f.path; sc.async = false; sc.onload = function () { res(); }; sc.onerror = function () { rej(new Error(f.path)); }; document.head.appendChild(sc); }
            });
            prog(++n, list.length, 'dev');
          }
          PKG.loaded = true; PKG.ver = 'dev'; return { ok: true, ver: 'dev', cached: false, dev: true };
        }
        if (S.mode !== 'firebase') return fail('offline');
        await waitInit(); if (!S.u) return fail('guest');
        var acc = await accRefresh().catch(function () { return null; });
        var cached = await cacheGet(), meta = null, offline = false;
        if (!acc) { if (cached && cached.uid === S.u.uid) offline = true; else return fail('offline'); }
        else if (acc.st !== 'ok') { await cacheDel(); return fail('denied', { st: acc.st }); }
        if (!offline) {
          try { var ms0 = await S.db.doc('duelPkg/meta').get(); meta = ms0.exists ? ms0.data() : null; }
          catch (e) { if (e && e.code === 'permission-denied') { await cacheDel(); return fail('denied'); } if (cached && cached.uid === S.u.uid) offline = true; else return fail('offline', { message: e && e.message }); }
          if (!offline && !meta) return fail('nopkg');
        }
        var files, ver, hit = false;
        if (offline || (cached && cached.uid === S.u.uid && meta && cached.ver === meta.ver)) { files = cached.files; ver = cached.ver; hit = true; }
        if (!hit) {
          var total = 1 + meta.n + 0; prog(1, total + 3, 'meta');
          var texts = new Array(meta.n), got = 0, idx = 0;
          async function worker() {
            while (idx < meta.n) {
              var k = idx++, snap = await S.db.doc('duelPkgParts/' + meta.ver + '_' + k).get();
              if (!snap.exists) throw new Error('missing part ' + k);
              var d = snap.data();
              if (d.h !== meta.hashes[k] || (await sha256(d.text)) !== meta.hashes[k]) { var e = new Error('hash ' + k); e.code = 'hash'; throw e; }
              texts[k] = d.text; got++; prog(1 + got, total + 3, 'download');
            }
          }
          await Promise.all([worker(), worker(), worker()]);
          var full = texts.join('');
          if ((await sha256(full)).slice(0, 12) !== meta.ver) { var e2 = new Error('hash ver'); e2.code = 'hash'; throw e2; }
          files = JSON.parse(full).files; ver = meta.ver;
          await cachePut({ ver: ver, uid: S.u.uid, files: files, at: Date.now() });
        }
        var base = hit ? 0 : (meta.n + 1);
        for (var j = 0; j < files.length; j++) { await injectOne(files[j]); prog(base + j + 1, base + files.length, 'inject'); }
        PKG.loaded = true; PKG.ver = ver; revokeWatch();
        return { ok: true, ver: ver, cached: hit, offline: offline };
      } catch (e) {
        console.warn('[SDNet] loadGame', e && e.message);
        return fail(e && e.code === 'hash' ? 'hash' : (e && e.code === 'permission-denied' ? 'denied' : 'error'), { message: e && e.message });
      }
    })();
    PKG.loading.then(function () { PKG.loading = null; }, function () { PKG.loading = null; });
    return PKG.loading;
  };
  function waitInit() { return S.p || api.init(); }
  api.admin.pkgInfo = async function () {
    var g = gate(); if (g) return g;
    try { var m = await S.db.doc('duelPkg/meta').get(); if (!m.exists) return { ok: true, version: '未發佈', at: 0, parts: 0, size: 0 }; var d = m.data(); return { ok: true, version: d.ver, at: ms(d.at), parts: d.n, size: d.size, files: d.files }; }
    catch (e) { return fail(e && e.code === 'permission-denied' ? 'notadmin' : 'error', { message: e && e.message }); }
  };
  /* 管理員：上傳 build_pkg.py 產生的 dist_pkg（meta.json＋part_*.json；可傳 FileList／File 陣列／已解析的物件陣列）。先寫 parts、最後才寫 meta，再刪舊版 parts。 */
  api.admin.publishPkg = async function (input, onProgress) {
    var g = gate(); if (g) return g;
    var prog = function (d, t, ph) { if (onProgress) { try { onProgress({ done: d, total: t, phase: ph }); } catch (e) {} } };
    try {
      if (S.adm == null) await accRefresh(); if (!S.adm) return fail('notadmin');
      var objs = [], arr = Array.prototype.slice.call(input || []);
      for (var i = 0; i < arr.length; i++) { var it = arr[i]; objs.push(it && typeof it.text === 'function' ? JSON.parse(await it.text()) : it); }
      var meta = objs.filter(function (o) { return o && o.hashes && o.ver; })[0], parts = objs.filter(function (o) { return o && typeof o.text === 'string'; });
      if (!meta || !parts.length) return fail('badpkg');
      parts.sort(function (a, b) { return a.n - b.n; });
      if (parts.length !== meta.n) return fail('badpkg', { message: 'parts ' + parts.length + ' != ' + meta.n });
      for (var k = 0; k < parts.length; k++) { if (parts[k].n !== k || parts[k].h !== meta.hashes[k] || (await sha256(parts[k].text)) !== meta.hashes[k]) return fail('hash', { message: 'part ' + k }); }
      var full = parts.map(function (p) { return p.text; }).join('');
      if ((await sha256(full)).slice(0, 12) !== meta.ver) return fail('hash', { message: 'ver' });
      var total = parts.length + 2, old = null;
      try { var om = await S.db.doc('duelPkg/meta').get(); old = om.exists ? om.data() : null; } catch (e) {}
      for (var q = 0; q < parts.length; q++) { await S.db.doc('duelPkgParts/' + meta.ver + '_' + q).set({ ver: meta.ver, n: q, h: parts[q].h, text: parts[q].text }); prog(q + 1, total, 'upload'); }
      await S.db.doc('duelPkg/meta').set({ ver: meta.ver, n: meta.n, hashes: meta.hashes, size: meta.size | 0, files: meta.files | 0, at: TS() });
      prog(parts.length + 1, total, 'meta');
      if (old && old.ver && old.ver !== meta.ver) { for (var z = 0; z < (old.n | 0); z++) { try { await S.db.doc('duelPkgParts/' + old.ver + '_' + z).delete(); } catch (e) {} } }
      prog(total, total, 'done');
      return { ok: true, version: meta.ver, count: parts.length };
    } catch (e) { return fail(e && e.code === 'permission-denied' ? 'notadmin' : 'error', { message: e && e.message }); }
  };

  /* ---------- 好友（沿用教檢網 friends / friendReqs / codes / presence） ---------- */
  var FR = { list: {}, pres: {}, last: {}, reqs: [], unF: null, unR: null, unP: {}, unL: {}, subs: [], rsubs: [], idleT: null, ready: null, readyRes: null };
  function chatId(a, b) { return a < b ? a + '_' + b : b + '_' + a; }
  function chRead() { return loadL('texam-chatread') || {}; }
  function chMark(fid) { var r = chRead(); r[fid] = Date.now(); try { localStorage.setItem('texam-chatread', JSON.stringify(r)); } catch (e) {} }
  function isOn(p) { return !!(p && p.on && p.at && p.at.toMillis && Date.now() - p.at.toMillis() < 150000); }
  function frItems() {
    var rd = chRead();
    return Object.keys(FR.list).map(function (id) {
      var p = FR.pres[id], l = FR.last[id];
      return { uid: id, name: (p && p.name) || FR.list[id].name || '同學', online: isOn(p), doing: p && p.doing || '', lastSeen: p && p.at ? ms(p.at) : 0, unread: !!(l && l.from !== S.u.uid && l.at > (rd[id] || 0)) };
    }).sort(function (a, b) { return (b.online ? 1 : 0) - (a.online ? 1 : 0); });
  }
  function frEmit() { var it = frItems(); FR.subs.slice().forEach(function (f) { try { f(it); } catch (e) { console.error(e); } }); FR.rsubs.slice().forEach(function (f) { try { f(FR.reqs.slice()); } catch (e) { console.error(e); } }); }
  function watchF(store, id, n, mk) {
    var un = null, dead = false;
    store[id] = function () { dead = true; if (un) un(); };
    un = mk(null, function () { if (dead || n >= 5) return; if (un) { try { un(); } catch (e) {} } setTimeout(function () { if (!dead && FR.list[id] && store[id]) { var keep = store[id]; dead = true; delete store[id]; watchF(store, id, n + 1, mk); } }, 1500 * (n + 1)); });
  }
  function frStart() {
    if (FR.unF || !S.u || S.mode !== 'firebase') return FR.ready;
    var me = S.u.uid, need = 2;
    function got() { if (--need <= 0 && FR.readyRes) FR.readyRes(); }
    FR.ready = new Promise(function (r) { FR.readyRes = r; });
    setTimeout(function () { FR.readyRes && FR.readyRes(); }, 6000);
    FR.unF = S.db.collection('friends/' + me + '/list').onSnapshot(function (s) {
      var ids = {}; s.docs.forEach(function (d) { ids[d.id] = d.data(); });
      Object.keys(FR.list).forEach(function (id) { if (!ids[id]) { FR.unP[id] && FR.unP[id](); FR.unL[id] && FR.unL[id](); delete FR.unP[id]; delete FR.unL[id]; delete FR.list[id]; delete FR.pres[id]; delete FR.last[id]; } });
      Object.keys(ids).forEach(function (id) {
        FR.list[id] = { name: ids[id].name };
        /* 剛成為好友時，本機的好友名單先更新、伺服器那邊的好友文件還沒寫完 → 監聽會被規則擋掉；失敗就稍後重試（最多 5 次） */
        if (!FR.unP[id]) watchF(FR.unP, id, 0, function (cb, er) { return S.db.doc('presence/' + id).onSnapshot(function (p) { FR.pres[id] = p.exists ? p.data() : null; frEmit(); }, er); });
        if (!FR.unL[id]) watchF(FR.unL, id, 0, function (cb, er) { return S.db.collection('chats/' + chatId(me, id) + '/msgs').orderBy('at', 'desc').limit(1).onSnapshot(function (m) { var d = m.docs[0]; FR.last[id] = d ? { from: d.data().from, at: d.data().at && d.data().at.toMillis ? d.data().at.toMillis() : Date.now() } : null; frEmit(); }, er); });
      });
      if (!FR.firstF) { FR.firstF = true; got(); } frEmit();
    }, function (e) { console.warn('[SDNet] friends', e && e.message); FR.readyRes && FR.readyRes(); });
    FR.unR = S.db.collection('friendReqs/' + me + '/from').onSnapshot(function (s) {
      FR.reqs = s.docs.map(function (d) { return { uid: d.id, name: d.data().name || '同學', at: ms(d.data().at) }; }); if (!FR.firstR) { FR.firstR = true; got(); } frEmit();
    }, function () {});
    return FR.ready;
  }
  function frStop() {
    FR.unF && FR.unF(); FR.unR && FR.unR(); Object.keys(FR.unP).forEach(function (k) { FR.unP[k](); }); Object.keys(FR.unL).forEach(function (k) { FR.unL[k](); });
    FR.firstF = FR.firstR = false; FR.unF = FR.unR = null; FR.unP = {}; FR.unL = {}; FR.list = {}; FR.pres = {}; FR.last = {}; FR.reqs = []; FR.ready = null;
  }
  function frIdle() { clearTimeout(FR.idleT); FR.idleT = setTimeout(function () { if (!FR.subs.length && !FR.rsubs.length) frStop(); }, 45000); }

  api.friends = {
    list: async function () { var g = gate(); if (g) return g; await frStart(); frIdle(); return { ok: true, items: frItems() }; },
    onList: function (cb) { if (S.u && S.mode === 'firebase') frStart(); var un = mkSub(FR.subs, cb); if (FR.unF) { try { cb(frItems()); } catch (e) {} } return function () { un(); frIdle(); }; },
    onRequests: function (cb) { if (S.u && S.mode === 'firebase') frStart(); var un = mkSub(FR.rsubs, cb); return function () { un(); frIdle(); }; },
    requests: async function () { var g = gate(); if (g) return g; await frStart(); frIdle(); return { ok: true, items: FR.reqs.slice() }; },
    badge: function () { var n = FR.reqs.length; Object.keys(FR.list).forEach(function (id) { var l = FR.last[id]; if (l && l.from !== (S.u && S.u.uid) && l.at > (chRead()[id] || 0)) n++; }); return n; },
    myCode: async function () {
      var g = gate(); if (g) return g;
      if (S.doc && S.doc.fcode) { S.db.doc('codes/' + S.doc.fcode).set({ uid: S.u.uid, name: S.name }).catch(function () {}); return { ok: true, code: S.doc.fcode }; }
      for (var t = 0; t < 4; t++) {
        var k = randCode();
        try { var ex = await S.db.doc('codes/' + k).get(); if (ex.exists) continue; await S.db.doc('codes/' + k).set({ uid: S.u.uid, name: S.name }); await S.db.collection('users').doc(S.u.uid).set({ fcode: k, updatedAt: TS() }, { merge: true });   /* 規則要求 updatedAt==request.time，合併時一併寫 */ S.doc = Object.assign({}, S.doc, { fcode: k }); return { ok: true, code: k }; } catch (e) {}
      }
      return fail('error');
    },
    add: async function (code) {
      var g = gate(); if (g) return g;
      code = String(code || '').trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(code)) return fail('badcode');
      try {
        var d = await S.db.doc('codes/' + code).get(); if (!d.exists) return fail('notfound');
        var to = d.data().uid; if (to === S.u.uid) return fail('self');
        await frStart(); if (FR.list[to]) return fail('already');
        await S.db.doc('friendReqs/' + to + '/from/' + S.u.uid).set({ name: S.name, at: TS() });
        return { ok: true, name: d.data().name || '對方' };
      } catch (e) { return fail('error', { message: e && e.message }); }
    },
    accept: async function (uid) {
      var g = gate(); if (g) return g; var me = S.u.uid;
      try {
        var r = FR.reqs.filter(function (x) { return x.uid === uid; })[0];
        var bt = S.db.batch();
        bt.set(S.db.doc('friends/' + me + '/list/' + uid), { name: ((r && r.name) || '同學').slice(0, 20), at: TS() });
        bt.set(S.db.doc('friends/' + uid + '/list/' + me), { name: S.name, at: TS() });
        bt.delete(S.db.doc('friendReqs/' + me + '/from/' + uid));
        await bt.commit(); return { ok: true };
      } catch (e) { return fail('error', { message: e && e.message }); }
    },
    reject: async function (uid) { var g = gate(); if (g) return g; try { await S.db.doc('friendReqs/' + S.u.uid + '/from/' + uid).delete(); return { ok: true }; } catch (e) { return fail('error'); } },
    remove: async function (uid) {
      var g = gate(); if (g) return g; var me = S.u.uid;
      try { var bt = S.db.batch(); bt.delete(S.db.doc('friends/' + me + '/list/' + uid)); bt.delete(S.db.doc('friends/' + uid + '/list/' + me)); await bt.commit(); return { ok: true }; } catch (e) { return fail('error'); }
    }
  };

  /* 上線狀態：寫教檢網同一份 presence/{uid}（只動 name/at/on/doing，today 保留教檢網寫的值） */
  var PR = { t: null, off: false };
  async function presenceWrite(on) {
    if (!S.u || S.mode !== 'firebase') return;
    var ref = S.db.doc('presence/' + S.u.uid), data = { name: S.name, at: TS(), on: !!on, doing: on ? '玩學者對決' : '' };
    try { await ref.update(data); } catch (e) { try { await ref.set(Object.assign({ today: 0 }, data)); } catch (e2) {} }   /* 文件還不存在時 update 會被規則擋（沒有 today），改用 set */
  }
  function presenceStart() {
    if (PR.t || PR.off || typeof document === 'undefined') return;
    if (document.visibilityState === 'visible') presenceWrite(true);
    PR.t = setInterval(function () { if (document.visibilityState === 'visible') presenceWrite(true); }, 100000);
  }
  function presenceStop() { clearInterval(PR.t); PR.t = null; }
  api.presence = function (on) { PR.off = !on; if (on) presenceStart(); else { presenceStop(); presenceWrite(false); } };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () { if (S.u && !PR.off) presenceWrite(document.visibilityState === 'visible'); });
    W.addEventListener('pagehide', function () { if (S.u && !PR.off) presenceWrite(false); });
  }

  /* ---------- 聊天（沿用 chats/{cid}/msgs；新增 k:'e'，欄位 e＝表情 id） ---------- */
  var CH = { un: null, fid: null };
  api.chat = {
    open: function (fid, cb) {
      var g = gate(); if (g) return g;
      api.chat.close(); CH.fid = fid; var me = S.u.uid;
      chMark(fid);
      CH.un = S.db.collection('chats/' + chatId(me, fid) + '/msgs').orderBy('at', 'asc').limitToLast(100).onSnapshot(function (s) {
        var items = s.docs.map(function (d) {
          var x = d.data();
          return { id: d.id, from: x.from, mine: x.from === me, at: x.at && x.at.toMillis ? x.at.toMillis() : Date.now(), k: x.k, text: x.text || '', emote: x.k === 'e' ? x.e : '', stk: x.stk, note: x.note };
        });
        chMark(fid); frEmit();
        try { cb(items); } catch (e) { console.error(e); }
      }, function (e) { try { cb([], { error: e && e.code === 'permission-denied' ? 'notfriend' : (e && e.message) }); } catch (x) {} });
      return { ok: true, close: api.chat.close };
    },
    send: async function (fid, msg) {
      var g = gate(); if (g) return g; msg = msg || {};
      var d = null;
      if (msg.emote != null) { if (!EMO_RE.test(String(msg.emote))) return fail('bademote'); d = { k: 'e', e: String(msg.emote) }; }
      else if (typeof msg.text === 'string' && msg.text.trim()) d = { k: 't', text: msg.text.trim().slice(0, 500) };
      else return fail('empty');
      try { await S.db.collection('chats/' + chatId(S.u.uid, fid) + '/msgs').add(Object.assign({ from: S.u.uid, at: TS() }, d)); return { ok: true }; }
      catch (e) { return fail(e && e.code === 'permission-denied' ? 'notfriend' : 'error', { message: e && e.message }); }
    },
    close: function () { if (CH.un) { CH.un(); CH.un = null; } CH.fid = null; }
  };

  /* ---------- 線上對戰 ---------- */
  function mkHandle(kind) {
    var ev = {}, h = { ok: true, kind: kind, closed: false, onFallback: null, _x: [], _started: null };
    h.on = function (e, cb) { (ev[e] = ev[e] || []).push(cb); if (e === 'start' && h._started) { var s = h._started; setTimeout(function () { try { cb(s); } catch (x) { console.error(x); } }, 0); } return h; };
    h.emit = function (e, a) {
      if (e === 'start') h._started = a;
      (ev[e] || []).slice().forEach(function (f) { try { f(a); } catch (x) { console.error(x); } });
      if (e === 'fallback' && typeof h.onFallback === 'function') { try { h.onFallback(a); } catch (x) { console.error(x); } }
    };
    h.send = function () { return Promise.resolve(fail('notstarted')); };
    h.emote = function () { return Promise.resolve(fail('notstarted')); };
    h.close = function () { h.closed = true; h._x.splice(0).forEach(function (f) { try { f(); } catch (e) {} }); };
    return h;
  }
  function stubHandle(r) {
    var h = { ok: false, reason: r, closed: true, onFallback: null };
    h.on = function (e, cb) { if (e === 'error') setTimeout(function () { cb({ reason: r }); }, 0); return h; };
    h.send = h.emote = function () { return Promise.resolve(fail(r)); }; h.close = function () {};
    return h;
  }
  function helloOf(o) {
    o = o || {};
    var deck = o.deck; if (!deck && typeof o.getDeck === 'function') { try { deck = o.getDeck(o.deckId); } catch (e) {} }
    var hero = o.hero; if (deck && !Array.isArray(deck) && deck.cards) { hero = hero || deck.hero; deck = deck.cards; }
    deck = Array.isArray(deck) ? deck.map(String).slice(0, 80) : [];
    return { deck: deck, cosm: o.cosm || {}, hero: hero || '', name: S.name, v: 1 };
  }
  function pretty(s) { return JSON.stringify(s); }

  /* 進入一場比賽：雙方各寫 hello（牌組＋cosm），都到齊就 start；之後交換 action */
  function runMatch(h, mid, hello, opt) {
    var db = S.db, me = S.u.uid, ref = db.doc('matches/' + mid), mv = ref.collection('moves');
    var st = { seat: -1, p: null, d: null, oppHello: null, started: false, ended: false, nextN: 1, maxN: 0, buf: {}, own: {}, mine: [], emoteN: 0, oppLast: Date.now(), lastHb: 0, ownOk: Date.now(), t0: Date.now(), lastEmote: 0, gapT: null };
    var unM = null, unV = null, hbT = null, wdT = null;

    function startIfReady() {
      if (st.started || !st.oppHello || !st.helloSent) return;
      st.started = true; st.oppLast = Date.now();
      var d = st.d, seat = st.seat, oh = st.oppHello;
      h.emit('start', { seed: d.seed, you: seat, first: d.f, mid: mid, opp: { name: oh.name || d.pn[1 - seat] || '對手', cosm: oh.cosm || {}, hero: oh.hero || '', deckSize: (oh.deck || []).length }, oppDeck: oh.deck || [], myDeck: hello.deck, myHero: hello.hero });
      flush();
    }
    function flush() {
      if (!st.started) return;
      for (;;) {
        if (st.own[st.nextN]) { st.nextN++; continue; }
        if (st.buf[st.nextN] !== undefined) { var a = st.buf[st.nextN]; delete st.buf[st.nextN]; st.nextN++; h.emit('action', a); continue; }
        break;
      }
      var later = Object.keys(st.buf).length;
      if (later && !st.gapT) st.gapT = setTimeout(function () { st.gapT = null; var ks = Object.keys(st.buf).map(Number).sort(function (a, b) { return a - b; }); if (ks.length && st.nextN < ks[0]) { st.nextN = ks[0]; } flush(); }, 4000);
    }
    function leave(reason) { if (st.ended) return; st.ended = true; h.emit('leave', { reason: reason }); }
    function cleanup() { unM && unM(); unV && unV(); clearInterval(hbT); clearInterval(wdT); clearTimeout(st.gapT); unM = unV = null; }
    h._x.push(cleanup);

    unM = ref.onSnapshot(function (snap) {
      if (!snap.exists) { if (st.started && !st.ended && !h.closed) leave('gone'); return; }
      var d = snap.data();
      if (!st.p) {
        st.p = d.p; st.d = d; st.seat = d.p[0] === me ? 0 : 1;
        mv.doc('h' + st.seat).set({ u: me, t: 'h', d: pretty(hello), at: TS(), exp: EXP() }).then(function () { st.helloSent = true; st.mine.push('h' + st.seat); startIfReady(); }, function (e) { h.emit('error', { reason: 'hello', message: e && e.message }); });
        st.mine.push('h' + st.seat);
        unV = mv.onSnapshot(onMoves, function (e) { h.emit('error', { reason: 'moves', message: e && e.message }); });
        hbT = setInterval(function () { ref.update(st.seat === 0 ? { hb0: TS() } : { hb1: TS() }).then(function () { st.ownOk = Date.now(); }, function () {}); }, HB_MS);
        wdT = setInterval(watchdog, 5000);
      }
      var v = ms(d['hb' + (1 - st.seat)]);
      if (v && v !== st.lastHb) { st.lastHb = v; st.oppLast = Date.now(); }
    }, function (e) { h.emit('error', { reason: 'match', message: e && e.message }); });

    function onMoves(s) {
      s.docChanges().forEach(function (c) {
        if (c.type !== 'added') return;
        var x = c.doc.data(), id = c.doc.id, mineDoc = x.u === me;
        if (!mineDoc) st.oppLast = Date.now();
        if (x.t === 'h') { if (!mineDoc) { try { st.oppHello = JSON.parse(x.d); } catch (e) { st.oppHello = { deck: [] }; } startIfReady(); } }
        else if (x.t === 'a') {
          var n = parseInt(id.slice(1), 10); if (n > st.maxN) st.maxN = n;
          if (mineDoc) st.own[n] = 1; else { try { st.buf[n] = JSON.parse(x.d); } catch (e) { st.buf[n] = null; } }
        } else if (x.t === 'e') { if (!mineDoc && st.started && !h.closed) h.emit('emote', x.d); }
        else if (x.t === 'l') { if (!mineDoc) leave('left'); }
      });
      flush();
    }
    function watchdog() {
      if (st.ended || h.closed) return;
      if (!st.started) { if (Date.now() - st.t0 > NOSHOW_MS) { st.ended = true; h.emit('error', { reason: 'noshow' }); if (opt && opt.fallbackOnNoShow) h.emit('fallback', { reason: 'noshow' }); h.close(); } return; }
      if (Date.now() - st.oppLast > DEAD_MS && Date.now() - st.ownOk < 2 * HB_MS + 5000 && (typeof navigator === 'undefined' || navigator.onLine !== false)) leave('timeout');
    }
    h.send = async function (action) {
      if (!st.started) return fail('notstarted'); if (st.ended || h.closed) return fail('ended');
      var d = pretty(action); if (d.length > 3000) return fail('toolarge');
      for (var tries = 0; tries < 4; tries++) {
        var n = st.maxN + 1; st.maxN = n; st.own[n] = 1; var id = 'a' + pad(n, 5);
        try { await mv.doc(id).set({ u: me, t: 'a', d: d, at: TS(), exp: EXP() }); st.mine.push(id); return { ok: true, n: n }; }
        catch (e) { delete st.own[n]; if (!(e && e.code === 'permission-denied')) return fail('error', { message: e && e.message }); await wait(300); }
      }
      return fail('conflict');
    };
    h.emote = async function (id) {
      if (!EMO_RE.test(String(id))) return fail('bademote'); if (!st.started || st.ended || h.closed) return fail('notstarted');
      if (Date.now() - st.lastEmote < 800 || st.emoteN > 990) return fail('toofast'); st.lastEmote = Date.now();
      var k = 'e' + st.seat + '_' + (st.emoteN++);
      try { await mv.doc(k).set({ u: me, t: 'e', d: String(id), at: TS(), exp: EXP() }); st.mine.push(k); return { ok: true }; } catch (e) { return fail('error', { message: e && e.message }); }
    };
    var baseClose = h.close;
    function tidy() {
      /* 延後清掉自己寫的 moves 與 match 文件，讓對手有時間收到最後一手 */
      var ids = st.mine.slice();
      setTimeout(function () { ids.forEach(function (i) { mv.doc(i).delete().catch(function () {}); }); setTimeout(function () { ref.delete().catch(function () {}); }, 1500); }, 15000);
    }
    h.close = function () {
      if (h.closed) return; var wasLive = st.started && !st.ended;
      if (wasLive && st.seat >= 0) { st.ended = true; mv.doc('l' + st.seat).set({ u: me, t: 'l', d: '', at: TS(), exp: EXP() }).then(function () { st.mine.push('l' + st.seat); }, function () {}).then(tidy); }
      else if (st.seat >= 0) tidy();
      baseClose();
    };
    h._st = st;
    return h;
  }

  function makeMatchDoc(a, b, src, rc) {
    var order = Math.random() < 0.5 ? [a, b] : [b, a];
    var d = { p: [order[0].uid, order[1].uid], pn: [order[0].name, order[1].name], seed: 1 + Math.floor(Math.random() * 2147483646), f: Math.random() < 0.5 ? 0 : 1, src: src, at: TS(), hb0: TS(), hb1: TS(), exp: EXP() };
    if (rc) d.rc = rc; return d;
  }

  api.match = {
    /* 隨機配對：o={deck:[id…]|getDeck+deckId, cosm, hero}；30 秒沒人 → handle.onFallback()／'fallback' 事件 */
    quick: function (o) {
      var g = gate() || noAcc(); if (g) return stubHandle(g.reason);
      var h = mkHandle('quick'), me = S.u.uid, hello = helloOf(o), db = S.db;
      var mqRef = db.doc('mq/' + me), t0 = Date.now(), off = 0, done = false, scanT = null, hbT = null, unMq = null, busy = false;
      function stop() { done = true; clearInterval(scanT); clearInterval(hbT); clearTimeout(toT); unMq && unMq(); unMq = null; }
      h._x.push(function () { var was = !done; stop(); if (was) mqRef.delete().catch(function () {}); });
      function joined(mid) { if (done) return; stop(); mqRef.delete().catch(function () {}); runMatch(h, mid, hello, { fallbackOnNoShow: true }); }
      var toT = setTimeout(function () { if (done) return; stop(); mqRef.delete().catch(function () {}); h.emit('fallback', { reason: 'timeout' }); }, QUEUE_MS);
      mqRef.set({ name: S.name, at: TS(), st: 'wait', exp: EXP() }).then(function () {
        if (done) { mqRef.delete().catch(function () {}); return; }
        unMq = mqRef.onSnapshot(function (s) {
          var d = s.exists ? s.data() : null;
          if (d && d.at && d.at.toMillis && !s.metadata.hasPendingWrites && !off) off = d.at.toMillis() - Date.now();
          if (d && d.st === 'matched' && d.mid) joined(d.mid);
        }, function () {});
        hbT = setInterval(function () { if (!done) mqRef.update({ name: S.name, at: TS(), st: 'wait' }).catch(function () {}); }, 10000);
        scan(); scanT = setInterval(scan, 4000);
      }, function (e) { if (done) return; stop(); h.emit('error', { reason: e && e.code === 'permission-denied' ? 'noaccess' : 'queue', message: e && e.message }); h.emit('fallback', { reason: 'error' }); });
      function scan() {
        if (done || busy) return; busy = true;
        db.collection('mq').orderBy('at', 'asc').limit(8).get().then(function (qs) {
          if (done) return;
          var now = Date.now() + off, cand = qs.docs.filter(function (d) { var x = d.data(); return d.id !== me && x.st === 'wait' && x.at && x.at.toMillis && now - x.at.toMillis() < 30000; });
          if (!cand.length) return;
          var other = cand[0];
          return db.runTransaction(function (tx) {
            return Promise.all([tx.get(mqRef), tx.get(other.ref)]).then(function (r) {
              if (!r[0].exists || r[0].data().st !== 'wait' || !r[1].exists || r[1].data().st !== 'wait') throw new Error('gone');
              var mref = db.collection('matches').doc();
              tx.set(mref, makeMatchDoc({ uid: me, name: S.name }, { uid: other.id, name: r[1].data().name || '對手' }, 'q'));
              tx.update(other.ref, { st: 'matched', mid: mref.id });
              tx.delete(mqRef);
              return mref.id;
            });
          }).then(function (mid) { joined(mid); }, function () { /* 被別人搶先：下一輪再試／等別人配我 */ });
        }).catch(function () {}).then(function () { busy = false; });
      }
      return h;
    },
    /* 房號：{create:true} 建房（handle.code）；{code} 加入 */
    room: function (o) {
      var g = gate() || noAcc(); if (g) return stubHandle(g.reason);
      o = o || {};
      var h = mkHandle('room'), me = S.u.uid, db = S.db, hello = helloOf(o);
      if (o.create) { hostRoom(h, hello, o.to || null); return h; }
      var code = String(o.code || '').trim().toUpperCase();
      if (!/^[A-Z2-9]{6}$/.test(code)) { setTimeout(function () { h.emit('error', { reason: 'badcode' }); }, 0); return h; }
      var rref = db.doc('rooms/' + code);
      db.runTransaction(function (tx) {
        return tx.get(rref).then(function (s) {
          if (!s.exists) throw new Error('notfound');
          var r = s.data();
          if (r.st !== 'open') throw new Error('taken');
          if (r.host === me) throw new Error('self');
          if (r.to && r.to !== me) throw new Error('notyou');
          var mref = db.collection('matches').doc();
          tx.set(mref, makeMatchDoc({ uid: me, name: S.name }, { uid: r.host, name: r.hn || '朋友' }, 'r', code));
          tx.update(rref, { st: 'taken', mid: mref.id, g: me });
          return mref.id;
        });
      }).then(function (mid) { if (h.closed) return; runMatch(h, mid, hello); }, function (e) {
        var m = e && e.message || ''; var r = /notfound|taken|self|notyou/.exec(m);
        h.emit('error', { reason: r ? r[0] : (e && e.code === 'permission-denied' ? 'taken' : 'error'), message: m });
      });
      return h;
    },
    /* 邀請好友：建一間只有該好友能加入的房；好友端用 SDNet.onInvite 收到 → match.room({code}) */
    invite: function (fid, o) {
      var g = gate() || noAcc(); if (g) return stubHandle(g.reason);
      var h = mkHandle('invite'); hostRoom(h, helloOf(o), fid); return h;
    }
  };
  function hostRoom(h, hello, to) {
    var db = S.db, me = S.u.uid, code = '', rref = null, unR = null, tmo = null;
    function end() { clearTimeout(tmo); unR && unR(); unR = null; }
    h._x.push(function () { end(); if (rref && !h._joined) rref.delete().catch(function () {}); });
    (async function () {
      for (var t = 0; t < 5 && !code; t++) {
        var k = randCode();
        try {
          var ok = await db.runTransaction(function (tx) {
            var r = db.doc('rooms/' + k);
            return tx.get(r).then(function (s) {
              if (s.exists) return false;
              var d = { host: me, hn: S.name, at: TS(), st: 'open', exp: EXP() }; if (to) d.to = to;
              tx.set(r, d); return true;
            });
          });
          if (ok) code = k;
        } catch (e) { if (e && e.code === 'permission-denied' && to) { h.emit('error', { reason: 'notfriend' }); return; } }
      }
      if (!code) { h.emit('error', { reason: 'error' }); return; }
      if (h.closed) { db.doc('rooms/' + code).delete().catch(function () {}); return; }
      h.code = code; rref = db.doc('rooms/' + code); h.emit('room', { code: code });
      unR = rref.onSnapshot(function (s) {
        var d = s.exists ? s.data() : null;
        if (d && d.st === 'taken' && d.mid && !h._joined) { h._joined = true; end(); rref.delete().catch(function () {}); runMatch(h, d.mid, hello); }
      }, function () {});
      tmo = setTimeout(function () { if (!h._joined && !h.closed) { h.emit('error', { reason: 'expired' }); h.close(); } }, ROOM_MS);
    })();
  }
  /* 收到好友邀請（rooms.to == 我，3 分鐘內）：cb({code, from, name, at}) */
  var invUn = null, invSubs = [];
  api.onInvite = function (cb) {
    var un = mkSub(invSubs, cb);
    if (!invUn && S.u && S.mode === 'firebase') {
      invUn = S.db.collection('rooms').where('to', '==', S.u.uid).onSnapshot(function (s) {
        s.docChanges().forEach(function (c) {
          if (c.type !== 'added') return; var d = c.doc.data();
          if (d.st !== 'open' || !d.at || !d.at.toMillis || Date.now() - d.at.toMillis() > 180000) return;
          var o = { code: c.doc.id, from: d.host, name: d.hn || '朋友', at: d.at.toMillis() };
          invSubs.slice().forEach(function (f) { try { f(o); } catch (e) { console.error(e); } });
        });
      }, function () {});
    }
    return function () { un(); if (!invSubs.length && invUn) { invUn(); invUn = null; } };
  };
  function stopAllWatchers() { frStop(); api.chat && api.chat.close(); if (invUn) { invUn(); invUn = null; } }

  api._t = { calcTexam: calcTexam, unwrapDK: unwrapDK, decWith: decWith, normRC: normRC, chatId: chatId, randCode: randCode, helloOf: helloOf, EMO_RE: EMO_RE };
  W.SDNet = api;
})();
