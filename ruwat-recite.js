/* Recitation playlist: narrator chapter → takhrij section, new book order. */
(function () {
  if (window.__ruwatSamma) return;
  window.__ruwatSamma = true;

  var PLAY_URL = "ruwat-play.json";
  var LS = "ruwatSamma";
  var play = null, pl = null; /* {bab, tk, hs, i} */
  var DIG = "٠١٢٣٤٥٦٧٨٩";
  function arn(n) { return String(n).replace(/\d/g, function (d) { return DIG[d]; }); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  var mapTkColors = {};
  function tkc(t) {
    if (play && play.tkc && play.tkc[t]) return play.tkc[t];
    if (mapTkColors[t]) return mapTkColors[t];
    return (play && play.tkdef) || ["#5c5348", "#efeeea"];
  }
  function goToN(n) {
    var go = window.__tarteelGo;
    if (!go) return;
    go(Number(n) - 1);
  }
  function preloadN(n) {
    try {
      var IMGS = window.__tarteelIMGS;
      if (!IMGS || !IMGS[n]) return;
      var L = IMGS[n];
      for (var k = 0; k < L.length; k++) {
        var im = new Image();
        im.decoding = "async";
        if (L[k].src1) im.src = L[k].src1;
        else im.src = L[k].src;
      }
    } catch (e) {}
  }
  function save() {
    if (!pl) return;
    try {
      localStorage.setItem(LS, JSON.stringify({ bab: pl.bab, tk: pl.tk, n: pl.hs[pl.i], i: pl.i }));
    } catch (e) {}
  }
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) { return null; }
  }
  function babOf(i) {
    for (var k = 0; k < play.babs.length; k++) if (play.babs[k].i === i) return play.babs[k];
    return null;
  }
  function secOf(b, tk) {
    if (!b) return null;
    for (var k = 0; k < b.s.length; k++) if (b.s[k].t === tk) return b.s[k];
    return null;
  }
var syncInstalled = false;
  /* ترتيب التسميع والقائمة حسب خريطة العناقيد — قراءة فقط من khareeta-all.json (المصدر المعتمد للعدد والترتيب والمجموعات). */
  var mapCards = {}, mapMerged = {}, mapSections = {}, mapLoaded = false, pickerMap = null;
  function plainMap(v) {
    var t = document.createElement("template");
    t.innerHTML = String(v == null ? "" : v).replace(/<br[^>]*>/gi, " ");
    return t.content.textContent || "";
  }
  function isMapRuwat(b) { return b && !Array.isArray(b) && b.mode === "ruwat"; }
  function collectMerged(h) {
    var out = [], seen = {};
    (h.includes || []).forEach(function (m) {
      var k = String(+m);
      if (!seen[k]) { seen[k] = 1; out.push(+m); }
    });
    (h.variants || []).forEach(function (v) {
      if (v && v.n != null) {
        var k = String(+v.n);
        if (!seen[k]) { seen[k] = 1; out.push(+v.n); }
      }
    });
    return out;
  }
  function applyMapOrder(j) {
    if (!j || !j.babs || !play) throw new Error("map data unavailable");
    pickerMap = j;
    mapCards = {}; mapMerged = {}; mapSections = {}; mapTkColors = {};
    pickerIndex = null; pickerCache = {};

    play.babs.forEach(function (b) {
      var mb = j.babs[String(b.i)];
      if (!mb) return;
      if (isMapRuwat(mb)) {
        var origOrder = b.s.map(function (s) { return s.t; });
        var byTk = {}, tkOrder = [];
        mb.nr.forEach(function (nr, ni) {
          var nrName = plainMap(nr.name);
          (nr.s || []).forEach(function (s) {
            if (!byTk[s.t]) {
              byTk[s.t] = { t: s.t, hs: [], cards: [], nrGroups: [], c: s.c, bg: s.bg };
              tkOrder.push(s.t);
              if (s.c && s.bg && !mapTkColors[s.t]) mapTkColors[s.t] = [s.c, s.bg];
            }
            var secObj = byTk[s.t];
            var grp = { key: String(ni), name: nrName, items: [] };
            (s.L || []).forEach(function (h) {
              var n = +h.n, idx = secObj.hs.length;
              var merged = collectMerged(h);
              secObj.hs.push(n);
              var card = { n: n, i: idx, uid: String(h.uid || h.n), h: h, nr: nrName, ni: ni, merged: merged };
              secObj.cards.push(card);
              grp.items.push(card);
              var sk = b.i + "|" + s.t + "|" + n;
              if (!mapSections[sk]) mapSections[sk] = h;
              if (!mapCards[String(n)]) mapCards[String(n)] = { h: h, bab: b.i, tk: s.t };
              merged.forEach(function (m) {
                if (!mapMerged[String(m)]) mapMerged[String(m)] = { host: h, bab: b.i, tk: s.t };
              });
            });
            if (grp.items.length) secObj.nrGroups.push(grp);
          });
        });
        var ordered = [];
        origOrder.forEach(function (t) { if (byTk[t]) { ordered.push(byTk[t]); delete byTk[t]; } });
        tkOrder.forEach(function (t) { if (byTk[t]) { ordered.push(byTk[t]); delete byTk[t]; } });
        b.s = ordered;
        b.c = ordered.reduce(function (sum, s) { return sum + s.hs.length; }, 0);
      } else if (Array.isArray(mb)) {
        var newSecs = [];
        mb.forEach(function (sec) {
          if (sec.c && sec.bg && !mapTkColors[sec.t]) mapTkColors[sec.t] = [sec.c, sec.bg];
          var secObj = { t: sec.t, hs: [], cards: [], clusters: [], c: sec.c, bg: sec.bg };
          (sec.cl || []).forEach(function (cl) {
            var clObj = { id: cl.id || "", e: cl.e || "", name: cl.name || "", hook: cl.hook || "", items: [] };
            (cl.L || []).forEach(function (h) {
              var n = +h.n, idx = secObj.hs.length;
              var merged = collectMerged(h);
              secObj.hs.push(n);
              var card = { n: n, i: idx, uid: String(h.uid || h.n), h: h, cl: clObj, merged: merged };
              secObj.cards.push(card);
              clObj.items.push(card);
              var sk = b.i + "|" + sec.t + "|" + n;
              if (!mapSections[sk]) mapSections[sk] = h;
              if (!mapCards[String(n)]) mapCards[String(n)] = { h: h, bab: b.i, tk: sec.t };
              merged.forEach(function (m) {
                if (!mapMerged[String(m)]) mapMerged[String(m)] = { host: h, bab: b.i, tk: sec.t };
              });
            });
            if (clObj.items.length) secObj.clusters.push(clObj);
          });
          newSecs.push(secObj);
        });
        b.s = newSecs;
        b.c = newSecs.reduce(function (sum, s) { return sum + s.hs.length; }, 0);
      }
    });
    mapLoaded = true;

    /* مزامنة عدّاد التسميع بعد الانتقال إلى حديث برقمه الأصلي. */
    if (!syncInstalled) {
      syncInstalled = true;
      ["click", "change", "keydown"].forEach(function (ev) {
        document.addEventListener(ev, function () { setTimeout(syncCurrent, 0); });
      });
      var box = $("box");
      if (box) new MutationObserver(syncCurrent).observe(box, { childList: true });
    }
  }
  function syncCurrent() {
    if (!play || !pl || !mapLoaded) return;
    var data = window.__tarteelDATA, get = window.__tarteelGetIdx;
    if (!data || !get || !data[get()]) return;
    var n = data[get()].n;
    if (pl.hs[pl.i] === n) return;
    var inCur = pl.hs.indexOf(n);
    if (inCur >= 0) {
      pl.i = inCur;
      refreshMeta();
      return;
    }
    var found = locate(n);
    if (!found) { pl = null; refreshFreeMeta(); return; }
    var section = secOf(found.bab, found.tk);
    if (!section) return;
    pl = { bab: found.bab.i, tk: found.tk, hs: section.hs, i: section.hs.indexOf(n) };
    refreshMeta();
  }
  function refreshFreeMeta() {
    var pick = $("smPickBtn"), memo = $("smMemo"), mb = $("smMemoBtn");
    if (pick) pick.innerHTML = '<span class="smNow">اختر بابًا للتسميع</span><span class="smNowP">☰</span>';
    if (memo) { memo.textContent = ""; memo.style.display = "none"; }
    if (mb) mb.style.display = "none";
  }
  function stripQudsiIntro(text) {
    var s = String(text || "").trim();
    var ci = s.indexOf(":");
    if (ci > 0 && ci < 120) {
      var pref = s.slice(0, ci)
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
        .replace(/\s+/g, " ").trim();
      if (/^(?:قال|يقول)\s+الله(?:\s+(?:تعالى|عز\s+وجل|تبارك\s+وتعالى))?$/.test(pref) ||
          /^إن\s+الله(?:\s+(?:تعالى|عز\s+وجل|تبارك\s+وتعالى))?\s+(?:قال|يقول)(?:\s+.*)?$/.test(pref) ||
          /فيما\s+يروي\s+عن\s+(?:ربه|الله)/.test(pref)) {
        return s.slice(ci + 1).replace(/^[\s«"“]+/, "").trim();
      }
    }
    return s;
  }
  function threeWords(text) {
    var tokens = String(text || "").trim().split(new RegExp("[" + String.fromCharCode(9, 10, 13, 32, 160) + "]+")); var out = [];
    for (var i = 0; i < tokens.length && out.length < 3; i++) {
      var token = tokens[i];
      if (!/[؀-ۿA-Za-z0-9]/.test(token)) {
        if (out.length && token.indexOf("»") >= 0) break;
        continue;
      }
      while (token.length && "«“( ".indexOf(token[0]) >= 0) token = token.slice(1);
      while (token.length && "»”)".indexOf(token[token.length - 1]) >= 0) token = token.slice(0, -1);
      if (token) out.push(token);
    }
    if (out.length) {
      while (out[out.length - 1].length && "،,؛;:.!".indexOf(out[out.length - 1].slice(-1)) >= 0) {
        out[out.length - 1] = out[out.length - 1].slice(0, -1);
      }
    }
    return out.join(" ");
  }
  function openingFromH(h) {
    if (!h) return "";
    var start = plainMap(h.o);
    if (!start.trim()) return "";
    var rest = plainMap(h.r).split("»")[0];
    return threeWords(stripQudsiIntro(start + " " + rest));
  }
  function openingFor(n, hObj) {
    if (hObj) {
      var direct = openingFromH(hObj);
      if (direct) return direct;
    }
    var own = (play && play.openings && play.openings[n]) || "";
    if (mapLoaded) {
      var h = null;
      if (pl) h = mapSections[pl.bab + "|" + pl.tk + "|" + n] || null;
      if (!h) {
        var found = locate(+n);
        if (found) h = mapSections[found.bab.i + "|" + found.tk + "|" + n] || null;
      }
      if (!h && mapCards[String(n)]) h = mapCards[String(n)].h;
      if (h) {
        var res = openingFromH(h);
        if (res) return res;
      }
      if (own) return threeWords(stripQudsiIntro(own));
      if (mapMerged[String(n)]) {
        var host = mapMerged[String(n)].host;
        var hres = openingFromH(host);
        if (hres) return hres;
      }
    }
    return threeWords(stripQudsiIntro(own));
  }

  function memoFor(n) {
    if (!pl) return null;
    var sents = play.memos[pl.bab + "|" + pl.tk] || [];
    for (var i = 0; i < sents.length; i++) {
      if (sents[i].n.indexOf(n) >= 0) return sents[i];
    }
    return sents[0] || null;
  }
  function hlOf(tk) { return (play.hl && (play.hl[tk] || play.hldef)) || "#F6D26E"; }
  var memoOn = false;
  try { memoOn = localStorage.getItem("smMemoOn") === "1"; } catch (e) {}
  function decorateMemo(sent, n) {
    if (!sent) return "";
    var rec = (window.__tarteelDATA && window.__tarteelDATA[n - 1]) ? null : null;
    var kw = "";
    /* current hadith's takhrij keyword from play memos */
    var ix = sent.n.indexOf(n);
    if (ix >= 0) kw = sent.kws[ix] || "";
    var text = sent.text, pos = 0, out = "";
    var c = tkc(pl.tk);
    for (var i = 0; i < sent.kws.length; i++) {
      var w = sent.kws[i], j = text.indexOf(w, pos);
      if (j < 0) { out += esc(text.slice(pos)); pos = text.length; break; }
      out += esc(text.slice(pos, j));
      var cur = (w === kw && i === ix);
      out += '<b class="' + (cur ? "smCur" : "") + '" style="background:' + hlOf(pl.tk) + '">' + esc(w) + "</b>";
      pos = j + w.length;
    }
    out += esc(text.slice(pos));
    var lab = sent.numbered && sent.label ? '<span class="smRng">' + esc(sent.label) + "</span> " : "";
    return lab + out;
  }
  function refreshMeta() {
    if (!pl || !play) return;
    var n = pl.hs[pl.i];
    var b = babOf(pl.bab);
    var w = (play.who && play.who[n]) || {};
    var seq = (play.seq && play.seq[n]) || "";
    var c = tkc(pl.tk);
    var ch = $("ch"), title = $("title"), who = $("who");
    if (ch) {
      var cnt = "";
      var sb = secOf(b, pl.tk); if (sb) cnt = ' <span class="smCnt">(' + arn(sb.hs.length) + ' حديثًا)</span>';
      var dash = (play.tkg && play.tkg.indexOf(pl.tk) >= 0) ? ";border-style:dashed" : "";
      ch.innerHTML = '<span class="smBabT">' + esc(b ? b.t : "") + '</span><span class="smTk" style="color:' + c[0] + ";background:" + c[1] + ";border-color:" + c[0] + dash + '">' + esc(pl.tk) + "</span>" + cnt;
    }
    if (title) title.textContent = "";
    if (who) who.innerHTML = "";
    var prog = $("smProg");
    if (prog) prog.textContent = arn(pl.i + 1) + "/" + arn(pl.hs.length);
    var pickBtn = $("smPickBtn");
    if (pickBtn) {
      pickBtn.innerHTML = '<span class="smNow">' + esc(b ? b.name : "") +
        " · " + esc(pl.tk) + '</span><span class="smNowP">' + arn(pl.i + 1) + "/" + arn(pl.hs.length) + "</span>";
    }
    var memo = $("smMemo");
    if (memo) {
      var sent = openingFor(n);
      memo.innerHTML = sent ? '<span class="smStartLabel">بداية الحديث</span>' + esc(sent) : "";
      memo.style.display = (sent && memoOn) ? "block" : "none";
      var mb = $("smMemoBtn"); if (mb) { mb.style.display = sent ? "" : "none"; mb.classList.toggle("on", memoOn); }
    }
    var pv = $("btnPrevH"), nx = $("btnNextH");
    if (pv) pv.disabled = (pl.i <= 0 && !prevSection());
    if (nx) nx.disabled = false;
    save();
    if (pl.i + 1 < pl.hs.length) preloadN(pl.hs[pl.i + 1]);
    if (pl.i > 0) preloadN(pl.hs[pl.i - 1]);
  }
  function prevSection() {
    if (!pl) return null;
    var b = babOf(pl.bab); if (!b) return null;
    var si = -1, k;
    for (k = 0; k < b.s.length; k++) if (b.s[k].t === pl.tk) si = k;
    if (si > 0) return { bab: pl.bab, tk: b.s[si - 1].t, end: true };
    var bi = -1;
    for (k = 0; k < play.babs.length; k++) if (play.babs[k].i === pl.bab) bi = k;
    if (bi > 0) {
      var pb = play.babs[bi - 1], ps = pb.s[pb.s.length - 1];
      if (ps) return { bab: pb.i, tk: ps.t, end: true };
    }
    return null;
  }
  function nextSection() {
    if (!pl) return null;
    var b = babOf(pl.bab); if (!b) return null;
    var si = -1, k;
    for (k = 0; k < b.s.length; k++) if (b.s[k].t === pl.tk) si = k;
    if (si >= 0 && si + 1 < b.s.length) return { bab: pl.bab, tk: b.s[si + 1].t, end: false };
    var bi = -1;
    for (k = 0; k < play.babs.length; k++) if (play.babs[k].i === pl.bab) bi = k;
    if (bi >= 0 && bi + 1 < play.babs.length) {
      var nb = play.babs[bi + 1], ns = nb.s[0];
      if (ns) return { bab: nb.i, tk: ns.t, end: false };
    }
    return null;
  }
  function startSection(bab, tk, nOrEnd) {
    var b = babOf(+bab), s = secOf(b, tk);
    if (!s || !s.hs.length) return false;
    var i = 0;
    if (nOrEnd === "end" || (nOrEnd && nOrEnd.end)) i = s.hs.length - 1;
    else if (typeof nOrEnd === "number" || (typeof nOrEnd === "string" && nOrEnd)) {
      var n = +nOrEnd, j = s.hs.indexOf(n);
      if (j < 0) j = s.hs.indexOf(+n);
      if (j >= 0) i = j;
    }
    pl = { bab: b.i, tk: s.t, hs: s.hs, i: i };
    closePicker();
    goToN(s.hs[i]);
    refreshMeta();
    return true;
  }
  function move(dir) {
    if (!pl) return false;
    var ni = pl.i + dir;
    if (ni >= 0 && ni < pl.hs.length) {
      pl.i = ni;
      goToN(pl.hs[ni]);
      refreshMeta();
      return true;
    }
    if (dir > 0) {
      var nx = nextSection();
      if (nx) return startSection(nx.bab, nx.tk, null);
      return true; /* stay on last */
    }
    if (dir < 0) {
      var pv = prevSection();
      if (pv) return startSection(pv.bab, pv.tk, "end");
      return true;
    }
    return true;
  }

  function closePicker() {
    var ov = $("smOverlay");
    if (ov && ov.classList.contains("on")) {
      ov.classList.remove("on");
      if (pickerOverflow !== null) {
        document.body.style.overflow = pickerOverflow;
        pickerOverflow = null;
      }
      var back = $("smPickBtn");
      if (back && ov.contains(document.activeElement)) back.focus({ preventScroll: true });
    }
  }
  function resumeIndex(saved) {
    var sec = secOf(babOf(+saved.bab), saved.tk);
    var ix = sec ? sec.hs.indexOf(+saved.n) : -1;
    return ix >= 0 ? ix : (saved.i || 0);
  }
  /* قائمة أحاديث القسم: مطابقة تمامًا لخريطة العناقيد (العدد، العنقود الأعلى، المجموعات الفرعية، البدايات المميّزة). */
  var pickerIndex = null, pickerView = null, pickerCache = {}, pickerOverflow = null;
  function pkDone() {
    try {
      var d = JSON.parse(localStorage.getItem("khAH_done") || "{}");
      return d && typeof d === "object" ? d : {};
    } catch (e) { return {}; }
  }
  function pkNorm(v) {
    return String(v == null ? "" : v)
      .replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)); })
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, " ").trim().toLowerCase();
  }
  function pkDataIndex() {
    var D = window.__tarteelDATA || [], out = {};
    for (var i = 0; i < D.length; i++) out[String(D[i].n)] = i;
    return out;
  }
  function pkBuildEntry(card, data, D) {
    var h = card.h, n = card.n, key = String(n);
    var dk = card.uid || key;
    var opening = openingFor(n, h);
    var group = h && h.g ? plainMap(h.g) : "";
    var clName = card.cl ? card.cl.name : "";
    var nr = card.nr || "";
    var di = data[key], d = di == null ? null : D[di];
    var merged = card.merged || [];
    return {
      n: n, i: card.i, dk: dk, opening: opening, group: group, clName: clName, nr: nr,
      merged: merged, di: di,
      search: pkNorm([opening, group, clName, nr, h ? plainMap(h.o) + " " + plainMap(h.r) : "", d && d.text ? d.text : ""].join(" "))
    };
  }
  function pkEntries(b, s) {
    var ck = b.i + "|" + s.t;
    if (pickerCache[ck]) return pickerCache[ck];
    var data = pkDataIndex(), D = window.__tarteelDATA || [];
    var cards = s.cards || s.hs.map(function (n, i) { return { n: n, i: i, uid: String(n), h: null, merged: [] }; });
    var entries = cards.map(function (card) { return pkBuildEntry(card, data, D); });
    pickerCache[ck] = entries;
    return entries;
  }
  function pkSync() {
    syncCurrent();
    if (!pl) return;
    var b = babOf(pl.bab), s = secOf(b, pl.tk);
    if (!s) return;
    var D = window.__tarteelDATA, get = window.__tarteelGetIdx;
    var current = D && get && D[get()] ? D[get()].n : pl.hs[pl.i];
    var i = s.hs.indexOf(current);
    if (i >= 0) {
      pl.hs = s.hs;
      pl.i = i;
      refreshMeta();
    }
  }
  function pkOpenCurrent() {
    pkSync();
    if (pl) openPicker("list", pl.bab, pl.tk);
    else openPicker("bab");
  }
  function pkFirstOpened() { return !!(pickerView && pickerView.opened); }
  function pkIsCurrent(e) {
    return !!(pl && pickerView && +pl.bab === +pickerView.bab && pl.tk === pickerView.tk && pl.hs[pl.i] === e.n);
  }
  function pkItemHtml(e, done) {
    var cur = pkIsCurrent(e), dn = !!done[e.dk];
    var varsHtml = "";
    if (e.merged && e.merged.length) {
      varsHtml = '<div class="pkVars"><span class="pkVarLbl">رواية مدمجة:</span>' +
        e.merged.map(function (m) {
          return '<button type="button" class="pkVarBtn" data-pk-jump="' + esc(m) + '">حديث ' + arn(m) + '</button>';
        }).join("") + '</div>';
    }
    var btn = '<button type="button" class="pkItem' + (cur ? " pkCurrent" : "") + (dn ? " pkDone" : "") +
      '" data-pk-n="' + esc(e.n) + '" data-dk="' + esc(e.dk) + '"' + (cur ? ' aria-current="true"' : "") + '>' +
      '<span class="pkNum"><small>الحديث</small>' + arn(e.n) + '</span>' +
      '<span class="pkText"><span class="pkWords">' + esc(e.opening || "بدون بداية") + '</span>' +
      '<span class="pkMeta">الترتيب ' + arn(e.i + 1) +
      (cur ? ' · الحديث الحالي' : '') + '</span></span>' +
      (dn ? '<span class="pkMark">✓ حفظته</span>' : '') + '</button>';
    if (varsHtml) return '<div class="pkCardWrap" data-pk-wrap="' + esc(e.n) + '">' + btn + varsHtml + '</div>';
    return btn;
  }
  function pkSubGroupsHtml(entries, done, parentOpen) {
    var distinct = {};
    entries.forEach(function (e) { distinct[e.group || ""] = 1; });
    var multi = Object.keys(distinct).length > 1;
    if (!multi) {
      return '<div class="pkItems">' + entries.map(function (e) { return pkItemHtml(e, done); }).join("") + '</div>';
    }
    var groups = [];
    entries.forEach(function (e) {
      var gname = e.group || "أحاديث أخرى";
      var last = groups[groups.length - 1];
      if (!last || last.name !== gname) { last = { name: gname, entries: [] }; groups.push(last); }
      last.entries.push(e);
    });
    return groups.map(function (g, gi) {
      var current = g.entries.some(pkIsCurrent);
      var nd = g.entries.filter(function (e) { return !!done[e.dk]; }).length;
      var open = current || (parentOpen && !pickerView.hasCurrent && gi === 0);
      return '<details class="pkGroup"' + (open ? " open" : "") + '><summary><span class="pkArrow" aria-hidden="true">◂</span>' +
        '<span class="pkName">' + esc(g.name) + '</span>' +
        (nd ? '<span class="pkGroupDone" title="المحفوظ">✓ ' + arn(nd) + '</span>' : '') +
        '<span class="pkCount">' + arn(g.entries.length) + '</span></summary><div class="pkItems">' +
        g.entries.map(function (e) { return pkItemHtml(e, done); }).join("") + '</div></details>';
    }).join("");
  }
  function pkRenderList(babI, tk) {
    var b = babOf(+babI); if (!b) return openPicker("bab");
    var s = secOf(b, tk) || (pl && +pl.bab === +b.i ? secOf(b, pl.tk) : null) || b.s[0];
    if (!s) return openPicker("bab");
    pickerView = { bab: b.i, tk: s.t, hasCurrent: false, opened: false };
    var entries = pkEntries(b, s), done = pkDone();
    var byIdx = {};
    entries.forEach(function (e) { byIdx[e.i] = e; });
    pickerView.hasCurrent = entries.some(pkIsCurrent);
    var nd = entries.filter(function (e) { return !!done[e.dk]; }).length;
    var same = pl && +pl.bab === +b.i && pl.tk === s.t;
    var html = '<div class="pkTop"><div class="smH"><button type="button" class="smBack" id="smPickBack">الأبواب</button><h3>' +
      esc(b.t) + '</h3><button type="button" class="smX" id="smPickClose">إغلاق</button></div>' +
      '<div class="pkControls"><label class="pkSelect"><span>التخريج</span><select id="pkTk" aria-label="اختر التخريج">' +
      b.s.map(function (x) { return '<option value="' + esc(x.t) + '"' + (x.t === s.t ? " selected" : "") + '>' + esc(x.t) + ' (' + arn(x.hs.length) + ')</option>'; }).join("") +
      '</select></label><input type="search" id="pkSearch" aria-label="البحث في أحاديث هذا القسم" placeholder="ابحث برقم الحديث أو بكلماته أو مجموعته" autocomplete="off"></div>' +
      '<div class="pkSummary"><span>' + (same ? 'موضعي: ' + arn(pl.i + 1) + ' / ' + arn(s.hs.length) : 'عدد الأحاديث: ' + arn(s.hs.length)) +
      ' · المحفوظ: ' + arn(nd) + '</span></div>' +
      '<div class="pkActions"><button type="button" data-pk-action="expand">فتح الكل</button><button type="button" data-pk-action="collapse">طيّ الكل</button>' +
      (same ? '<button type="button" data-pk-action="current">الحديث الحالي</button>' : '') +
      (!same && pl ? '<button type="button" data-pk-action="return">العودة إلى قسمي</button>' : '') +
      '</div></div>';
    html += '<p id="pkResult" class="pkResult" role="status" hidden></p><div id="pkList">';
    var rw = isMapRuwat(pickerMap && pickerMap.babs[String(b.i)]);
    if (rw && s.nrGroups) {
      s.nrGroups.forEach(function (c, ci) {
        var cEntries = c.items.map(function (card) { return byIdx[card.i]; }).filter(Boolean);
        var open = cEntries.some(pkIsCurrent) || (!pickerView.hasCurrent && ci === 0);
        var dn = cEntries.filter(function (e) { return !!done[e.dk]; }).length;
        html += '<details class="pkComp"' + (open ? " open" : "") + '><summary><span class="pkArrow" aria-hidden="true">◂</span><span class="pkName">' +
          esc(c.name) + '</span>' + (dn ? '<span class="pkGroupDone">✓ ' + arn(dn) + '</span>' : '') +
          '<span class="pkCount">' + arn(cEntries.length) + '</span></summary><div class="pkCompBody"><div class="pkItems">' +
          cEntries.map(function (e) { return pkItemHtml(e, done); }).join("") + '</div></div></details>';
      });
    } else if (s.clusters && s.clusters.length) {
      s.clusters.forEach(function (cl, ci) {
        var cEntries = cl.items.map(function (card) { return byIdx[card.i]; }).filter(Boolean);
        var open = cEntries.some(pkIsCurrent) || (!pickerView.hasCurrent && ci === 0);
        if (open) pickerView.opened = true;
        var dn = cEntries.filter(function (e) { return !!done[e.dk]; }).length;
        html += '<details class="pkCluster"' + (open ? " open" : "") + '><summary><span class="pkArrow" aria-hidden="true">◂</span>' +
          (cl.e ? '<span class="pkEm" aria-hidden="true">' + esc(cl.e) + '</span>' : '') +
          '<span class="pkName">' + esc(cl.name) + '</span>' +
          (dn ? '<span class="pkGroupDone" title="المحفوظ">✓ ' + arn(dn) + '</span>' : '') +
          '<span class="pkCount">' + arn(cEntries.length) + '</span></summary><div class="pkClusterBody">' +
          pkSubGroupsHtml(cEntries, done, open) + '</div></details>';
      });
    } else {
      html += pkSubGroupsHtml(entries, done, true);
    }
    html += '</div>';
    $("smPickBody").innerHTML = html;
    $("smOverlay").scrollTop = 0;
    pkToCurrent(false);
  }
  function pkToCurrent(openIt) {
    var cur = document.querySelector("#smPickBody .pkCurrent");
    if (!cur) return;
    if (openIt) {
      var search = $("pkSearch");
      if (search && search.value) { search.value = ""; pkFilter(); }
      var p = cur.parentElement;
      while (p && p.id !== "smPickBody") { if (p.tagName === "DETAILS") p.open = true; p = p.parentElement; }
    }
    if (!cur.getClientRects().length) return;
    var ov = $("smOverlay"), top = document.querySelector("#smPickBody .pkTop");
    var offset = top ? top.getBoundingClientRect().height : 0;
    var epos = pickerView && pl ? pl.i : 0;
    if (!openIt && epos === 0) { ov.scrollTop = 0; return; }
    var r = cur.getBoundingClientRect(), o = ov.getBoundingClientRect();
    ov.scrollTop += r.top - o.top - Math.min(offset, ov.clientHeight * .45) - 70;
  }
  var pkBeforeSearch = null;
  function pkFilter() {
    if (!pickerView) return;
    var input = $("pkSearch"), list = $("pkList");
    if (!input || !list) return;
    var b = babOf(pickerView.bab), s = secOf(b, pickerView.tk);
    var entries = pkEntries(b, s), byN = {};
    entries.forEach(function (e) { byN[String(e.n)] = e; });
    var q = pkNorm(input.value), tokens = q ? q.split(/\s+/) : [];
    var details = Array.prototype.slice.call(list.querySelectorAll("details"));
    if (q && !pkBeforeSearch) pkBeforeSearch = details.map(function (d) { return d.open; });
    var count = 0;
    Array.prototype.forEach.call(list.querySelectorAll(".pkItem"), function (el) {
      var e = byN[el.getAttribute("data-pk-n")];
      var match = !q;
      if (q && e) {
        if (/^\d+$/.test(q)) {
          var qn = +q;
          match = (e.n === qn) || (e.merged && e.merged.indexOf(qn) >= 0);
        } else {
          match = tokens.every(function (t) { return e.search.indexOf(t) >= 0; });
        }
      }
      el.hidden = !match;
      var wrap = el.closest ? el.closest(".pkCardWrap") : null;
      if (wrap) wrap.hidden = !match;
      if (match) count++;
    });
    details.forEach(function (d, i) {
      var visible = d.querySelectorAll(".pkItem:not([hidden])").length;
      d.hidden = !!q && !visible;
      var c = d.querySelector(":scope > summary .pkCount");
      if (c) c.textContent = arn(q ? visible : d.querySelectorAll(".pkItem").length);
      if (q && visible) d.open = true;
      else if (!q && pkBeforeSearch) d.open = !!pkBeforeSearch[i];
    });
    if (!q) pkBeforeSearch = null;
    var result = $("pkResult");
    result.hidden = !q;
    result.textContent = q ? (count ? "نتائج البحث: " + arn(count) : "لا توجد نتائج في هذا القسم. يمكنك اختيار تخريج آخر أو باب آخر.") : "";
  }

  function openPicker(level, babI, tk) {
    var ov = $("smOverlay"); if (!ov) return;
    if (!play) return;
    if (!ov.classList.contains("on")) {
      pickerOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    ov.classList.add("on");
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "قائمة أحاديث التسميع");
    var body = $("smPickBody"); if (!body) return;
    pkBeforeSearch = null;
    ov.scrollTop = 0;
    if (level === "list") { pkRenderList(babI, tk); return; }
    pickerView = null;
    var saved = loadSaved();
    if (!level || level === "bab") {
      var html = '<div class="smH"><button type="button" class="smX" id="smPickClose">إغلاق</button><h3>اختر باب الراوي</h3></div>';
      if (saved && saved.bab) {
        var sb = babOf(saved.bab);
        if (sb) html += '<button type="button" class="smResume" data-resume="1">متابعة: ' +
          esc(sb.name) + " · " + esc(saved.tk) + " · " + arn(resumeIndex(saved) + 1) +
          (secOf(sb, saved.tk) ? " / " + arn(secOf(sb, saved.tk).hs.length) : "") + "</button>";
      }
      if (pl) html += '<button type="button" class="pkReturn" data-pk-action="return">العودة إلى أحاديث قسمي</button>';
      html += '<div class="pkBabGrid">';
      for (var i = 0; i < play.babs.length; i++) {
        var b = play.babs[i];
        html += '<button type="button" class="smBab" data-bab="' + b.i +
          '" style="--c:' + b.col + '"><span class="smBi">' + arn(b.i) + '</span><span class="smBt">' +
          esc(b.t) + '</span><span class="smBc">' + arn(b.c) + '</span></button>';
      }
      body.innerHTML = html + '</div>';
      return;
    }
    var b = babOf(babI); if (!b) return openPicker("bab");
    var html = '<div class="smH"><button type="button" class="smBack" id="smPickBack">الأبواب</button><h3>' +
      esc(b.t) + '</h3><button type="button" class="smX" id="smPickClose">إغلاق</button></div>';
    for (var i = 0; i < b.s.length; i++) {
      var s = b.s[i], c = tkc(s.t);
      var prev = (s.hs && s.hs.length) ? openingFor(s.hs[0]) : "";
      html += '<button type="button" class="smSec" data-bab="' + b.i + '" data-sec="' + esc(s.t) +
        '"><span class="smTk" style="color:' + c[0] + ";background:" + c[1] + ";border-color:" + c[0] + '">' +
        esc(s.t) + '</span><span class="smSc">(' + arn(s.hs.length) + ')</span>' +
        (prev ? '<span class="smPrev">' + esc(prev) + "</span>" : "") + "</button>" +
        '<button type="button" class="pkBrowse" data-pk-browse="' + b.i + '" data-pk-tk="' + esc(s.t) + '">عرض أحاديث «' + esc(s.t) + '» حسب العناقيد</button>';
    }
    body.innerHTML = html;
  }


  /* ===== book shape (2026-12-16): the text recitation shows each hadith as printed in the latest narrator book =====
     Same words (display-only typography of parenthetical dashes as in the book), number badge in the takhrij colour at the start,
     narrator name (dark) only in the merged chapter, «رقمه في الأصل…» at the end, appendix notes under their host,
     paragraph breaks of long hadiths at the same places as the book. Word spans keep their data-w indices, so matching is unchanged. */
  function typoTok(w) {
    w = w.replace(/^-(?=[^\s\d-])/, "–\u2060");
    w = w.replace(/([^\s\d-])-(?=$|[،,.:؛؟!»)\]])/, "$1\u2060–");
    return w;
  }

  /* مواضع بداية المتن في الأحاديث المكررة خارج بطاقات الخريطة. */
  var extraMatnStarts = {"8":15,"41":9,"51":7,"52":11,"55":11,"57":10,"88":0,"95":12,"97":12,"100":9,"101":0,"124":7,"125":12,"129":6,"133":8,"135":8,"139":0,"141":8,"142":3,"143":0,"160":0,"162":16,"176":0,"180":7,"186":6,"188":11,"200":12,"209":11,"213":7,"219":6,"222":14,"247":9,"255":11,"292":0,"304":25,"307":10,"318":6,"326":10,"332":2,"348":0,"350":14,"385":0,"392":6,"393":4,"403":11,"404":15,"405":13,"421":12,"441":7,"446":10,"453":6,"454":10,"459":11,"461":12,"462":10,"463":11,"464":6,"465":11,"466":6,"469":3,"471":6,"476":6,"478":6,"486":2,"495":12,"506":0,"507":11,"541":13,"569":6,"581":10,"583":6,"590":13,"593":7,"612":8,"620":7,"622":11,"623":6,"628":10,"631":12,"632":8,"633":13,"634":11,"647":6,"658":7,"665":7,"666":11,"667":7,"669":6,"670":2,"672":12,"676":8,"678":10,"709":14,"711":16,"713":10,"715":8,"721":8,"731":18,"733":8,"747":14,"759":9,"760":8,"763":3,"773":6,"779":9,"781":11,"787":0,"798":9,"811":9,"813":11,"815":10,"854":13,"858":6,"866":11,"877":8,"913":12,"914":7,"915":8,"916":11,"934":8,"935":7,"936":9,"943":11,"944":11,"945":8,"947":11,"954":12,"990":0,"991":1,"992":8,"1010":0,"1012":11,"1021":10,"1047":11,"1054":6,"1055":12,"1056":9,"1069":7,"1072":11,"1078":10,"1080":8,"1082":0,"1098":11,"1100":7,"1101":11,"1102":6,"1109":11,"1112":7,"1139":7,"1140":8,"1148":0,"1149":0,"1154":0,"1155":5,"1170":7,"1171":10,"1179":6,"1180":5,"1185":10,"1189":12,"1192":0,"1198":12,"1201":2,"1206":7,"1207":6,"1213":5,"1214":12,"1217":9,"1225":2,"1241":11,"1243":7,"1245":9,"1251":10,"1255":6,"1272":11,"1278":11,"1303":11,"1314":13,"1317":7,"1318":7,"1319":7,"1321":8,"1338":12,"1345":10,"1349":2,"1353":12,"1356":29,"1359":9,"1371":11,"1374":6,"1375":0,"1392":7,"1410":10,"1411":10,"1412":15,"1414":11,"1415":11,"1416":6,"1424":6,"1429":10,"1430":14,"1446":12,"1449":11,"1451":7,"1455":9,"1465":11,"1491":11,"1498":9,"1502":9,"1526":0,"1533":11,"1537":0,"1541":0,"1547":0,"1548":0,"1549":0,"1550":0,"1552":10,"1565":19,"1568":11,"1571":27,"1588":12,"1592":11,"1602":2,"1615":2,"1619":6,"1620":10,"1627":11,"1631":0,"1638":15,"1669":0,"1675":0,"1699":5,"1710":8,"1724":11,"1739":7,"1771":15,"1773":14,"1791":12,"1792":11,"1794":10,"1796":10,"1807":11,"1808":11,"1851":10,"1853":11,"1864":10,"1910":6,"1928":12,"1929":6,"1934":6,"1945":9};
  /* تحديد بداية المتن من تقسيم خريطة العناقيد مع إبقاء بقية نص التسميع الأصلي كما هو. */
  var matnCache = {};
  function mtWords(s) { return String(s == null ? "" : s).trim().split(/\s+/).filter(Boolean); }
  function mtNorm(w) {
    return String(w || "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[^\u0621-\u064A\u0671-\u06D3a-zA-Z0-9]/g, "");
  }
  function mtFind(x, seq, from) {
    if (!seq.length) return -1;
    outer: for (var i = from || 0; i <= x.length - seq.length; i++) {
      for (var k = 0; k < seq.length; k++) if (x[i + k] !== seq[k]) continue outer;
      return i;
    }
    return -1;
  }
  function mtTrim(d, index, opening, key) {
    var x = mtWords(d.text), out = x.slice(index);
    if (!out.length) return null;
    var firstOpen = mtWords(opening)[0] || "";
    /* إزالة علامة الاقتباس التي فتحت المتن في نهاية الإسناد فقط. */
    while (out[0].length > 1 && "«“".indexOf(out[0].charAt(0)) >= 0 && firstOpen.charAt(0) !== out[0].charAt(0)) {
      out[0] = out[0].slice(1);
    }
    return { words: out, offset: index, key: key };
  }
  function matnFromCard(d, h, key) {
    var p = plainMap(h.p), o = plainMap(h.o), r = plainMap(h.r);
    var combined = mtWords(o + r);
    if (!combined.length) return null;
    var x = mtWords(d.text), nx = x.map(mtNorm);
    /* مطابقة حدود الحروف الأصلية أولًا. */
    var target = (p + o).replace(/\s+/g, "");
    var compact = "", positions = [];
    for (var q = 0; q < d.text.length; q++) {
      if (!/\s/.test(d.text.charAt(q))) { compact += d.text.charAt(q); positions.push(q); }
    }
    var pc = p.replace(/\s+/g, "").length;
    var at = target ? compact.indexOf(target) : -1;
    if (at >= 0) {
      var leading = o.length - o.replace(/^\s+/, "").length;
      var charAt = positions[at + pc];
      if (charAt != null) {
        var before = d.text.slice(0, charAt);
        var prefix = mtWords(before);
        var inside = before.length && !/\s/.test(before.charAt(before.length - 1));
        var index = prefix.length - (inside ? 1 : 0);
        if (index < x.length) {
          var result = x.slice(index);
          if (inside) {
            var begin = before.length;
            while (begin > 0 && !/\s/.test(before.charAt(begin - 1))) begin--;
            result[0] = x[index].slice(before.length - begin);
          }
          if (result[0]) return { words: result, offset: index, key: key };
        }
      }
    }
    var full = mtWords(p + o + r);
    var start = mtWords(p).length - (p.length && !/\s$/.test(p) ? 1 : 0);
    var seq = full.slice(0, start + 1).map(mtNorm);
    var found = mtFind(nx, seq, 0);
    if (found >= 0) return mtTrim(d, found + start, o, key);
    found = mtFind(nx, combined.slice(0, 5).map(mtNorm), 0);
    if (found >= 0) return mtTrim(d, found, o, key);
    return { words: combined, offset: 0, key: key, independent: true };
  }
  function matnFor(d) {
    if (!mapLoaded || !d) return null;
    var n = +d.n, h = null, key = "";
    if (pl) {
      h = mapSections[pl.bab + "|" + pl.tk + "|" + n] || null;
      if (h) key = pl.bab + "|" + pl.tk + "|" + n;
    }
    /* عند الانتقال إلى حديث خارج القسم الحالي، استخدم ترتيبه كما تفعل مزامنة القائمة. */
    if (pl && pl.hs.indexOf(n) < 0) { h = null; key = ""; }
    if (!h) {
      var foundLoc = locate(n);
      if (foundLoc) {
        key = foundLoc.bab.i + "|" + foundLoc.tk + "|" + n;
        h = mapSections[key] || null;
      }
    }
    if (!h && mapCards[String(n)]) { h = mapCards[String(n)].h; key = "map|" + n; }
    if (!h) key = "fallback|" + n;
    if (matnCache[key]) return matnCache[key];
    var v = null;
    if (h) v = matnFromCard(d, h, key);
    if (!v && Object.prototype.hasOwnProperty.call(extraMatnStarts, String(n))) {
      var extraIndex = extraMatnStarts[String(n)];
      if (extraIndex > 0) v = mtTrim(d, extraIndex, "متن", key);
    }
    if (!v) v = { words: mtWords(d.text), offset: 0, key: key, fallback: true };
    matnCache[key] = v;
    return v;
  }
  window.__ruwatMatn = matnFor;
  window.__ruwatVerifyMatn = function () {
    var D = window.__tarteelDATA || [], by = {}, out = [];
    D.forEach(function (d) { by[String(d.n)] = d; });
    Object.keys(mapSections).forEach(function (key) {
      var h = mapSections[key], d = by[String(h.n)];
      var v = d ? matnFromCard(d, h, key) : null;
      out.push({ n: +h.n, key: key, words: v ? v.words : [], offset: v ? v.offset : -1,
        independent: !!(v && v.independent), opening: plainMap(h.o), rest: plainMap(h.r), intro: plainMap(h.p) });
    });
    return out;
  };

  function matnFinishLoading() {
    document.documentElement.classList.remove("smMatnPending");
  }
  window.__ruwatSyncNarrator = function (d) {
    var narrator = $("smNarrator"), row = $("smFullRow");
    if (!narrator || !row) return;
    var who = play && play.showwho && play.showwho[d.n];
    narrator.textContent = who ? "الراوي: " + who : "";
    row.classList.toggle("fullReading", !!(window.__tarteelReadState && window.__tarteelReadState().full));
  };
  function renderFullReading(host, d) {
    var n = d.n, info = play && play.bk && play.bk[n];
    var frag = document.createDocumentFragment();
    var loc = locate(n) || (pl ? { bab: babOf(pl.bab), tk: pl.tk } : null);
    var tk = loc ? loc.tk : "";
    if (pl && mapSections[pl.bab + "|" + pl.tk + "|" + n]) tk = pl.tk;
    if (info) {
      var head = document.createElement("span");
      head.className = "smHN";
      head.style.background = (play.tkn && play.tkn[tk]) || "#34312d";
      head.textContent = arn((play.seq && play.seq[n]) || "");
      frag.appendChild(head);
      var who = play.showwho && play.showwho[n];
      if (who) {
        var nw = document.createElement("span"); nw.className = "smNW"; nw.textContent = who;
        frag.appendChild(nw);
      }
    }
    var list = mtWords(d.text), brk = (play && play.paras && play.paras[n]) || [];
    list.forEach(function (w, i) {
      if (brk.indexOf(i) > 0) {
        var pb = document.createElement("span"); pb.className = "smPB"; pb.setAttribute("aria-hidden", "true");
        frag.appendChild(pb);
      }
      var sp = document.createElement("span"); sp.className = "smReadWord";
      sp.textContent = info ? typoTok(w) : w;
      frag.appendChild(sp); frag.appendChild(document.createTextNode(" "));
    });
    if (info) {
      var og = document.createElement("span"); og.className = "smOrig"; og.textContent = info.o;
      frag.appendChild(og);
      (info.a || []).forEach(function (a) {
        var ap = document.createElement("div"); ap.className = "smApx";
        ap.appendChild(document.createTextNode(typoText(a[0]) + " "));
        var ao = document.createElement("span"); ao.className = "smOrig"; ao.textContent = a[1];
        ap.appendChild(ao); frag.appendChild(ap);
      });
    }
    host.appendChild(frag);
  }
  window.__ruwatFull = renderFullReading;

  function installFullReadingButton() {
    if ($("smFullBtn")) return;
    var meta = document.querySelector(".meta");
    var row = document.createElement("div");
    row.id = "smFullRow";
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "smFullBtn";
    btn.setAttribute("aria-pressed", "false");
    row.appendChild(btn);
    var narrator = document.createElement("span");
    narrator.id = "smNarrator";
    row.appendChild(narrator);
    var stage = document.querySelector(".stage");
    if (stage && stage.parentNode) stage.parentNode.insertBefore(row, stage);
    else if (meta) meta.appendChild(row);
    var st = document.createElement("style");
    st.textContent =
      "#smFullRow{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:2px 8px 4px;flex:0 0 auto}" +
      "html body #box .smNW{display:none!important}" +
      "#smNarrator{flex:1;min-width:0;font-family:Cairo,sans-serif;font-size:13px;line-height:1.5;color:#4e463a;text-align:left;overflow-wrap:anywhere}" +
      "#smNarrator:empty,#smFullRow.fullReading #smNarrator{display:none}" +
      "html body #smFullBtn{box-sizing:border-box;min-height:44px;max-width:100%;margin:0;padding:6px 14px;border:1.5px solid #8b6f3e;border-radius:12px;background:#fffdf6;color:#4d3b22;font-family:inherit;font-size:14px;font-weight:700;line-height:1.3;white-space:normal;cursor:pointer;touch-action:manipulation}" +
      "html body #smFullBtn.on{background:#f3cc6a;color:#2a2a28}" +
      "html body #box.smReadingHidden{display:none!important}" +
      "html body #smFullText{color:#2a2a28;font-weight:400}" +
      "html.smBook body #smFullText{font-family:Amiri,serif;font-size:25px;line-height:1.8;text-align:justify;text-align-last:right;text-justify:inter-word;padding:0}" +
      "#smFullText .smReadWord{font-weight:400}";
    document.head.appendChild(st);
    btn.addEventListener("click", function () {
      if (typeof window.__tarteelToggleFull === "function") window.__tarteelToggleFull();
    });
  }

  function typoText(t) {
    return t.split(/(\s+)/).map(function (x) { return /^\s+$/.test(x) ? x : typoTok(x); }).join("");
  }
  function locate(n) {
    for (var i = 0; i < play.babs.length; i++) {
      var b = play.babs[i];
      for (var j = 0; j < b.s.length; j++) if (b.s[j].hs.indexOf(n) >= 0) return { bab: b, tk: b.s[j].t };
    }
    return null;
  }
  var shaping = false;
  function shapeBook() {
    if (shaping) return;
    try {
      var box = $("box"); if (!box || !play || !play.bk) return;
      var D = window.__tarteelDATA, gi = window.__tarteelGetIdx; if (!D || !gi) return;
      var rec = D[gi()]; if (!rec) return;
      var n = rec.n, info = play.bk[n];
      var spans = box.querySelectorAll("span.w[data-w]");
      if (!info || !spans.length || box.querySelector(".ln")) { document.documentElement.classList.remove("smBook"); return; }
      if (box.querySelector(".smHN")) return; /* already shaped: our own insertions must not re-trigger shaping */
      shaping = true;
      document.documentElement.classList.add("smBook");
      var loc = locate(n) || (pl ? { bab: babOf(pl.bab), tk: pl.tk } : null);
      var tk = loc ? loc.tk : "";
      for (var s = 0; s < spans.length; s++) {
        var w = spans[s].textContent, tw = typoTok(w);
        if (tw !== w) spans[s].textContent = tw;
      }
      var brk = (play.paras && play.paras[n]) || [];
      for (var k = 0; k < brk.length; k++) {
        var mv = typeof window.__tarteelMatnInfo === "function" ? window.__tarteelMatnInfo() : null;
        var pos = brk[k] - (mv && !mv.independent ? mv.offset : 0);
        if (pos <= 0 || (mv && mv.independent)) continue;
        var at = box.querySelector('span.w[data-w="' + pos + '"]');
        if (at) { var pb = document.createElement("span"); pb.className = "smPB"; pb.setAttribute("aria-hidden", "true"); at.parentNode.insertBefore(pb, at); }
      }
      var seq = (play.seq && play.seq[n]) || "";
      var nc = (play.tkn && play.tkn[tk]) || "#34312d";
      var head = document.createElement("span");
      head.className = "smHN"; head.style.background = nc; head.textContent = arn(seq);
      box.insertBefore(head, box.firstChild);
      var who = play.showwho && play.showwho[n];
      if (who) {
        var nw = document.createElement("span"); nw.className = "smNW"; nw.textContent = who;
        head.parentNode.insertBefore(nw, head.nextSibling);
      }
      var last = spans[spans.length - 1];
      var oe = document.createElement("span"); oe.className = "smOE";
      var og = document.createElement("span"); og.className = "smOrig"; og.textContent = info.o;
      last.parentNode.insertBefore(oe, last.nextSibling);
      oe.parentNode.insertBefore(og, oe.nextSibling);
      if (info.a && info.a.length) {
        for (var q = 0; q < info.a.length; q++) {
          var ap = document.createElement("div"); ap.className = "smApx";
          ap.appendChild(document.createTextNode(typoText(info.a[q][0]) + " "));
          var ao = document.createElement("span"); ao.className = "smOrig"; ao.textContent = info.a[q][1];
          ap.appendChild(ao);
          box.appendChild(ap);
        }
      }
      var r1 = oe.getBoundingClientRect(), r2 = og.getClientRects()[0];
      if (r2 && r2.top > r1.top + 4) og.classList.add("ob");
    } catch (e) { console.warn("shapeBook", e); }
    shaping = false;
  }
  function watchBox() {
    var box = $("box"); if (!box || box._kwObs) return;
    box._kwObs = new MutationObserver(function () { shapeBook(); });
    box._kwObs.observe(box, { childList: true });
    shapeBook();
  }
  function inject() {
    if ($("smBar")) return;
    var st = document.createElement("style");
    st.textContent = [
      "#smBar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0 6px;padding:0 2px}",
      "#smPickBtn{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border:0;border-radius:14px;background:#26292e;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer;text-align:right}",
      "#smPickBtn .smNow{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      "#smPickBtn .smNowP{flex:0 0 auto;background:rgba(255,255,255,.18);border-radius:999px;padding:2px 10px;font-size:15px}",
      "#smMemo{display:none;background:#f3eee4;border-right:3px solid #7a5420;border-radius:12px;padding:8px 12px;margin:0 0 8px;font-size:15px;line-height:1.85;color:#3a332a}",
      "#smMemo .smRng{color:#8a7a5e;font-weight:700;margin-left:8px;font-size:13px}",
      "#smMemo b{font-weight:700;color:#2a2a28;padding:.1em .2em .04em;border-radius:.3em}",
      "#smMemoBtn{flex:0 0 auto;min-height:52px;padding:8px 12px;border:1.5px solid #8b6f3e;border-radius:14px;background:#fffdf6;color:#6b5230;font:inherit;font-weight:700;font-size:14px;cursor:pointer;line-height:1.3}",
      "#smMemoBtn.on{background:#f3cc6a;color:#2a2a28}",
      "#smMemo b.smCur{box-shadow:0 0 0 2px #2a2a28;border-radius:.3em}",
      ".smWho{font-weight:700}",
      ".smTk{display:inline-block;border-radius:20px;padding:1px 10px;font-weight:700;font-size:14px;border:1px solid;line-height:1.6}",
      "#smOverlay{display:none;position:fixed;inset:0;z-index:100010;background:#f6f2e7;direction:rtl;overflow:auto;-webkit-overflow-scrolling:touch}",
      "#smOverlay.on{display:block}",
      "#smPickBody{max-width:760px;margin:0 auto;padding:12px 12px calc(20px + env(safe-area-inset-bottom,0px))}",
      ".smH{display:flex;align-items:center;gap:8px;position:sticky;top:0;background:#f6f2e7;padding:8px 0 calc(8px + env(safe-area-inset-top,0px));z-index:1}",
      ".smH h3{flex:1;margin:0;font-size:18px;color:#26292e;line-height:1.4}",
      ".smX,.smBack{min-height:44px;padding:8px 14px;border:0;border-radius:12px;background:#26292e;color:#fff;font:inherit;font-weight:700;cursor:pointer}",
      ".smResume{display:block;width:100%;min-height:52px;margin:0 0 10px;padding:10px 14px;border:0;border-radius:14px;background:#f0f1f3;color:#26292e;font:inherit;font-weight:700;font-size:16px;cursor:pointer;text-align:right}",
      ".smBab{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:0 0 8px;padding:10px 12px;border:0;border-radius:14px;background:#fff;border-right:6px solid var(--c,#26292e);box-shadow:0 1px 4px rgba(0,0,0,.08);font:inherit;cursor:pointer;text-align:right}",
      ".smBi{background:var(--c,#26292e);color:#fff;font-weight:700;min-width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px}",
      ".smBt{flex:1;font-weight:700;font-size:16px;color:var(--c,#26292e);line-height:1.45}",
      ".smBc{background:#f0f1f3;color:var(--c,#26292e);border-radius:20px;padding:0 10px;font-weight:700;font-size:14px;white-space:nowrap}",
      ".smSec{display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%;min-height:56px;margin:0 0 8px;padding:12px;border:1px solid #e8dfc8;border-radius:14px;background:#fffdf8;font:inherit;cursor:pointer;text-align:right}",
      ".smSec .smSc{color:#888;font-size:14px}",
      ".smSec .smPrev{flex-basis:100%;font-size:13px;color:#7a6a55;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-align:right}",
      "html.smBook body .sheet{background:#fff!important;border:0!important;box-shadow:none!important;border-radius:0!important;padding:4px 10px 8px!important}",
      "html.smBook body #box{font-family:Amiri,serif;font-size:25px;line-height:1.8;color:#2a2a28;text-align:justify;text-align-last:right;text-justify:inter-word;padding:0}",
      "html.smBook body #box .w{margin-left:0;padding:0 .02em;border-radius:.25em}",
      "html.smBook body #box .hide{background:#ece7da}",
      ".smHN{display:inline-block;background:#34312d;color:#fff;font-weight:700;border-radius:6px;padding:0 7px;font-size:.78em;line-height:1.45;margin-left:.35em;vertical-align:.08em}",
      ".smNW{font-weight:700;font-size:.86em;margin-left:.5em;color:#34312d;white-space:nowrap}",
      ".smPB{display:block;height:0;margin-top:.35em}",
      ".smOE{display:inline}",
      ".smOrig{font-size:.72em;color:#7a766f;font-weight:400;white-space:nowrap;margin-right:.3em}",
      ".smOrig.ob{display:block;text-align:left;line-height:1.5;margin-top:-.15em}",
      ".smApx{display:block;font-size:.86em;line-height:1.7;color:#3f3c38;margin-top:.45em;padding:.3em .6em 0 0;border-top:1px dashed #d8d4ce;border-right:2px solid #d8d4ce;text-align:justify;text-align-last:right}",
      "html.smBook body .meta{padding:4px 10px 2px!important}",
      "html.smBook body #title,html.smBook body .who{display:none!important}",
      "html.smBook body #ch{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:transparent!important;padding:0!important;border-radius:0!important}",
      "html.smBook body #ch .smBabT{flex:1 1 100%;text-align:center;font-family:Amiri,serif;font-weight:700;font-size:19px;color:#34312d;background:#efedea;border-top:2.5px solid #34312d;border-bottom:2.5px solid #34312d;border-radius:6px;padding:3px 8px;line-height:1.5}",
      "html.smBook body #ch .smTk{display:inline-block;border-radius:10px;padding:0 12px;font-weight:700;font-size:16px;border:1px solid;line-height:1.6;font-family:Amiri,serif}",
      "html.smBook body #ch .smCnt{color:#888;font-size:14px}",
      "html.phone #micRow>#btnPrevH,html.phone #micRow>#btnNextH{min-width:96px;min-height:68px;font-size:18px}",
      "#micRow>#btnPrevH:disabled,#micRow>#btnNextH:disabled{opacity:.4}"
    ].join("");
    document.head.appendChild(st);
    var pkStyle = document.createElement("style");
    pkStyle.id = "smPickerStyle";
    pkStyle.textContent = "\n#smOverlay,#smOverlay *{box-sizing:border-box}\nhtml body #smOverlay{overscroll-behavior:contain;direction:rtl;color:#26292e}\nhtml body #smOverlay #smPickBody{padding-top:0;max-width:900px;text-align:right}\nhtml body #smOverlay [hidden]{display:none!important}\nhtml body #smOverlay .pkTop{padding-bottom:8px}\nhtml body #smOverlay .smH{align-items:center;gap:8px;min-height:60px;z-index:3}\nhtml body #smOverlay .smH h3{min-width:0;font-size:18px;overflow-wrap:anywhere}\nhtml body #smOverlay .smH button{flex:0 0 auto;min-height:44px;padding:6px 12px;white-space:nowrap}\nhtml body #smOverlay .pkControls{display:grid;grid-template-columns:1fr;gap:8px;margin-top:4px}\nhtml body #smOverlay .pkSelect{display:flex;align-items:center;gap:8px;font-weight:700;min-width:0}\nhtml body #smOverlay select,html body #smOverlay input{width:100%;min-width:0;min-height:46px;border:1px solid #bdb5a6;border-radius:12px;background:#fff;color:#26292e;font:inherit;font-size:16px;padding:8px 12px;margin:0}\nhtml body #smOverlay .pkSummary{display:flex;justify-content:space-between;gap:8px;margin:10px 0 6px;font-size:14px;font-weight:700;color:#494238}\nhtml body #smOverlay .pkActions{display:flex;flex-wrap:wrap;gap:6px}\nhtml body #smOverlay .pkActions button{min-height:42px;padding:5px 11px;border:1px solid #cfc6b6;border-radius:10px;background:#fffdf8;color:#34312d;font:inherit;font-size:14px;cursor:pointer}\nhtml body #smOverlay .pkResult{margin:4px 0 10px;color:#34312d;font-weight:700}\nhtml body #smOverlay #pkList details{margin:0 0 9px;border:1px solid #d9d1c2;border-radius:14px;background:#fffdf8;overflow:hidden}\nhtml body #smOverlay #pkList summary{display:flex;align-items:center;gap:9px;list-style:none;min-height:50px;padding:9px 12px;background:#efede8;color:#292722;font-size:16px;font-weight:700;cursor:pointer;line-height:1.5;user-select:none;-webkit-tap-highlight-color:transparent}\nhtml body #smOverlay #pkList summary::-webkit-details-marker{display:none}\nhtml body #smOverlay #pkList summary::marker{content:\"\"}\nhtml body #smOverlay .pkArrow{display:inline-block;flex:0 0 auto;font-size:12px;transition:transform .15s}\nhtml body #smOverlay details[open]>summary .pkArrow{transform:rotate(-90deg)}\nhtml body #smOverlay .pkName{flex:1;min-width:0;overflow-wrap:anywhere}\nhtml body #smOverlay .pkCount{flex:0 0 auto;min-width:30px;text-align:center;border-radius:999px;background:#fff;padding:1px 9px;font-size:14px;color:#292722}\nhtml body #smOverlay .pkGroupDone{flex:0 0 auto;font-size:13px;color:#494238;font-weight:600}\nhtml body #smOverlay .pkItems{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:8px}\nhtml body #smOverlay #pkList .pkComp{border-color:#bdb7ac}\nhtml body #smOverlay #pkList .pkComp>summary{background:#34312d;color:#fff;font-size:17px;min-height:54px}\nhtml body #smOverlay #pkList .pkComp>summary .pkGroupDone{color:#f1eee8}\nhtml body #smOverlay .pkCompBody{padding:8px 7px 0;background:#f6f2e7}\nhtml body #smOverlay .pkItem{display:flex;align-items:center;gap:10px;width:100%;min-width:0;min-height:64px;margin:0;padding:8px 10px;border:1px solid #e1dacd;border-right:4px solid #c9c1b4;border-radius:11px;background:#fff;color:#26292e;font:inherit;text-align:right;cursor:pointer;box-shadow:none}\nhtml body #smOverlay .pkNum{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:48px;padding:2px 6px;border-radius:9px;background:#efede8;color:#292722;font-size:16px;font-weight:700;line-height:1.3}\nhtml body #smOverlay .pkNum small{font-size:11px;font-weight:500;color:#534c42}\nhtml body #smOverlay .pkText{display:flex;flex-direction:column;flex:1;min-width:0;overflow-wrap:anywhere}\nhtml body #smOverlay .pkWords{font-family:Amiri,serif;font-size:21px;font-weight:700;line-height:1.65;color:#26292e}\nhtml body #smOverlay .pkMeta{font-size:12px;line-height:1.5;color:#5d5549}\nhtml body #smOverlay .pkMark{flex:0 0 auto;align-self:center;font-size:12px;font-weight:700;border-radius:999px;padding:4px 8px;background:#e8e5df;color:#34312d;white-space:nowrap}\nhtml body #smOverlay .pkItem.pkDone{background:#f5f3ef}\nhtml body #smOverlay .pkItem.pkCurrent{background:#fff3ce;border-color:#8c6d2b;border-right:4px solid #34312d}\nhtml body #smOverlay .pkCurrent .pkNum{background:#34312d;color:#fff}\nhtml body #smOverlay .pkCurrent .pkNum small{color:#fff}\nhtml body #smOverlay .pkBrowse,html body #smOverlay .pkReturn{display:block;width:100%;min-height:44px;padding:8px 12px;border:1px solid #cfc6b6;border-radius:11px;background:#efede8;color:#292722;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:right}\nhtml body #smOverlay .pkBrowse{margin:-5px 0 12px}\nhtml body #smOverlay .pkReturn{margin:0 0 10px}\nhtml body #smOverlay button:focus-visible,html body #smOverlay summary:focus-visible,html body #smOverlay input:focus-visible,html body #smOverlay select:focus-visible{outline:3px solid #34312d;outline-offset:2px}\n@media(max-width:359px){\n html body #smOverlay #smPickBody{padding-left:8px;padding-right:8px}\n html body #smOverlay .smH{flex-wrap:wrap}\n html body #smOverlay .smH h3{font-size:16px}\n html body #smOverlay .pkItem{gap:7px;padding:7px}\n html body #smOverlay .pkNum{min-width:42px}\n html body #smOverlay .pkWords{font-size:19px}\n html body #smOverlay .pkMark{font-size:11px;padding:3px 5px}\n}\n@media(min-width:700px){\n html body #smOverlay #smPickBody{padding-left:20px;padding-right:20px}\n html body #smOverlay .pkControls{grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr)}\n html body #smOverlay .pkItems,html body #smOverlay .pkBabGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n html body #smOverlay .pkBabGrid{gap:0 10px}\n html body #smOverlay .smH h3{font-size:21px}\n html body #smOverlay .pkWords{font-size:23px}\n}\nhtml body #smOverlay #pkList .pkCluster{border-color:#c4bba9;margin:0 0 11px}\nhtml body #smOverlay #pkList .pkCluster>summary{background:#34312d;color:#fff;font-size:17px;min-height:54px}\nhtml body #smOverlay #pkList .pkCluster>summary .pkCount{background:rgba(255,255,255,.18);color:#fff}\nhtml body #smOverlay #pkList .pkCluster>summary .pkGroupDone{color:#f1eee8}\nhtml body #smOverlay .pkEm{flex:0 0 auto;font-size:18px;line-height:1}\nhtml body #smOverlay .pkClusterBody{padding:8px 8px 2px;background:#f6f2e7}\nhtml body #smOverlay .pkClusterBody>.pkItems{padding:0 0 6px}\nhtml body #smOverlay .pkCardWrap{display:flex;flex-direction:column;gap:4px;min-width:0}\nhtml body #smOverlay .pkVars{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 6px 2px;font-size:12px;color:#5d5549}\nhtml body #smOverlay .pkVarLbl{font-weight:700}\nhtml body #smOverlay .pkVarBtn{min-height:30px;padding:2px 9px;border:1px solid #cfc6b6;border-radius:999px;background:#f3efe6;color:#292722;font:inherit;font-size:12px;font-weight:700;cursor:pointer}\n@media(prefers-reduced-motion:reduce){html body #smOverlay .pkArrow{transition:none}}\n";
    document.head.appendChild(pkStyle);

    var bar = document.createElement("div");
    bar.id = "smBar";
    bar.innerHTML = '<button type="button" id="smPickBtn" aria-haspopup="dialog" aria-controls="smOverlay" title="عرض أحاديث القسم حسب العناقيد"><span class="smNow">اختر بابًا للتسميع</span><span class="smNowP">☰</span></button><button type="button" id="smMemoBtn" style="display:none" aria-label="بداية الحديث">بداية<br>الحديث</button>';
    var meta = document.querySelector(".meta");
    var stack = document.querySelector(".stack") || document.querySelector("main");
    if (meta && meta.parentNode) meta.parentNode.insertBefore(bar, meta);
    else if (stack) stack.insertBefore(bar, stack.firstChild);

    var memo = document.createElement("div");
    memo.id = "smMemo";
    if (meta && meta.parentNode) meta.parentNode.insertBefore(memo, meta.nextSibling);
    else bar.insertAdjacentElement("afterend", memo);

    var ov = document.createElement("div");
    ov.id = "smOverlay";
    ov.innerHTML = '<div id="smPickBody"></div>';
    document.body.appendChild(ov);

    document.addEventListener("click", function (e) {
      var t = e.target.closest ? (e.target.closest("#smMemoBtn") || e.target.closest("#smPickBtn") || e.target.closest("[data-bab]") ||
        e.target.closest("#smPickClose") || e.target.closest("#smPickBack") || e.target.closest("[data-resume]")) : null;
      if (!t) return;
      if (t.id === "smMemoBtn") { memoOn = !memoOn; try { localStorage.setItem("smMemoOn", memoOn ? "1" : "0"); } catch (e2) {} refreshMeta(); return; }
      if (t.id === "smPickBtn") { pkOpenCurrent(); return; }
      if (t.id === "smPickClose") { closePicker(); return; }
      if (t.id === "smPickBack") { openPicker("bab"); return; }
      if (t.getAttribute("data-resume")) {
        var sv = loadSaved();
        if (sv) startSection(sv.bab, sv.tk, sv.n);
        return;
      }
      if (t.classList.contains("smBab")) {
        var selected = babOf(+t.getAttribute("data-bab"));
        if (selected && selected.s.length) openPicker("list", selected.i, pl && +pl.bab === +selected.i ? pl.tk : selected.s[0].t);
        return;
      }
      if (t.classList.contains("smSec")) { startSection(t.getAttribute("data-bab"), t.getAttribute("data-sec")); return; }
    });

    ov.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-pk-n],[data-pk-jump],[data-pk-action],[data-pk-browse]") : null;
      if (!el) return;
      if (el.hasAttribute("data-pk-browse")) {
        openPicker("list", +el.getAttribute("data-pk-browse"), el.getAttribute("data-pk-tk"));
        return;
      }
      if (el.hasAttribute("data-pk-jump")) {
        var jn = +el.getAttribute("data-pk-jump");
        var jdi = pkDataIndex()[String(jn)];
        if (jdi != null && window.__tarteelGo) {
          closePicker();
          window.__tarteelGo(jdi);
        }
        return;
      }
      if (el.hasAttribute("data-pk-n") && pickerView) {
        var n = +el.getAttribute("data-pk-n");
        var b = babOf(pickerView.bab), sec = secOf(b, pickerView.tk);
        if (!sec) return;
        var i = sec.hs.indexOf(n);
        if (i < 0) return;
        var di = pkDataIndex()[String(n)];
        if (di == null) return;
        pl = { bab: b.i, tk: sec.t, hs: sec.hs, i: i };
        if (window.__tarteelGetIdx() !== di) window.__tarteelGo(di);
        else if (window.__tarteelRefreshMatn) window.__tarteelRefreshMatn();
        refreshMeta();
        closePicker();
        return;
      }
      var action = el.getAttribute("data-pk-action");
      if (action === "expand" || action === "collapse") {
        Array.prototype.forEach.call(ov.querySelectorAll("#pkList details"), function (d) { if (!d.hidden) d.open = action === "expand"; });
      } else if (action === "current") pkToCurrent(true);
      else if (action === "return") pkOpenCurrent();
      else if (action === "sections" && pickerView) openPicker("sec", pickerView.bab);
    });
    ov.addEventListener("input", function (e) { if (e.target && e.target.id === "pkSearch") pkFilter(); });
    ov.addEventListener("change", function (e) {
      if (e.target && e.target.id === "pkTk" && pickerView) openPicker("list", pickerView.bab, e.target.value);
    });
    window.addEventListener("keydown", function (e) {
      if (!ov.classList.contains("on")) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closePicker(); return; }
      if (e.code === "Space" || e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "ArrowUp" || e.code === "ArrowDown" || e.key === "Enter") {
        // Allow native typing and controls, without triggering recitation shortcuts behind the list.
        e.stopImmediatePropagation();
      } else if (e.key === "Tab") {
        var focusable = Array.prototype.filter.call(ov.querySelectorAll("button,input,select,summary"), function (x) {
          return !x.disabled && x.getClientRects().length && !x.closest("[hidden]");
        });
        if (!focusable.length) return;
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !ov.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !ov.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    }, true);
    window.addEventListener("storage", function (e) {
      if (e.key === "khAH_done" && ov.classList.contains("on") && pickerView) {
        var q = $("pkSearch") ? $("pkSearch").value : "";
        var v = pickerView;
        openPicker("list", v.bab, v.tk);
        if (q) { $("pkSearch").value = q; pkFilter(); }
      }
    });

    document.addEventListener("click", function (e) {
      if (!pl) return;
      var b = e.target.closest ? e.target.closest("#btnPrevH, #btnNextH, #btnGoNext") : null;
      if (!b) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      move(b.id === "btnPrevH" ? -1 : 1);
    }, true);

    window.addEventListener("message", function (e) {
      var d = e.data || {};
      if (d.type !== "ruwat-samma") return;
      var ov = $("rwOverlay"); if (ov) ov.classList.remove("on");
      startSection(d.bab, d.sec, d.n);
    });
  }

  function findBySeqOrOrig(num) {
    /* helper if needed; keep jump unchanged */
    return null;
  }

  function bootFromUrl() {
    var q = new URLSearchParams(location.search);
    if (q.get("samma") || q.get("bab")) {
      var bab = +(q.get("bab") || 0), sec = q.get("sec") || q.get("tk") || "", n = q.get("n");
      if (bab && sec) {
        startSection(bab, sec, n ? +n : null);
        try { history.replaceState({}, "", location.pathname + location.hash); } catch (e) {}
        return true;
      }
    }
    return false;
  }

  function start() {
    inject();
    if (window.__tarteelToggleFull) installFullReadingButton();
    watchBox();
    try {
      startInitial();
    } finally {
      if (window.__tarteelRefreshMatn) window.__tarteelRefreshMatn();
      matnFinishLoading();
    }
  }
  function startInitial() {
    if (bootFromUrl()) return;
    var sv = loadSaved();
    if (sv && sv.bab && sv.tk) {
      /* Resume quietly to last hadith; picker still available. */
      startSection(sv.bab, sv.tk, sv.n);
    }
  }

  function whenReady(cb) {
    var n = 0, t = setInterval(function () {
      n++;
      if (typeof window.__tarteelGo === "function") { clearInterval(t); cb(); }
      else if (n > 200) clearInterval(t);
    }, 25);
  }

  var playRequest = fetch(PLAY_URL).then(function (r) {
    if (!r.ok) throw new Error("ruwat-play " + r.status);
    return r.json();
  });
  var mapRequest = fetch("khareeta-all.json").then(function (r) {
    if (!r.ok) throw new Error("khareeta-all " + r.status);
    return r.json();
  }).catch(function (e) { console.warn("khareeta-all", e); return null; });
  Promise.all([playRequest, mapRequest]).then(function (data) {
    play = data[0];
    whenReady(function () {
      if (data[1]) {
        try { applyMapOrder(data[1]); }
        catch (e) { console.warn("map order", e); }
      }
      start();
    });
  }).catch(function (e) { matnFinishLoading(); console.warn("ruwat-play", e); });
})();
