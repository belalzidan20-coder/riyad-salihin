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
  function tkc(t) {
    if (!play) return ["#5c5348", "#efeeea"];
    return play.tkc[t] || play.tkdef || ["#5c5348", "#efeeea"];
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
  function openingFor(n) { return (play && play.openings && play.openings[n]) || ""; }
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
      memo.innerHTML = sent ? '<span class="smRng">' + arn((play.seq && play.seq[n]) || "") + '</span> ' + esc(sent) : "";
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
    if (ov) ov.classList.remove("on");
  }
  function openPicker(level, babI) {
    var ov = $("smOverlay"); if (!ov) return;
    ov.classList.add("on");
    var body = $("smPickBody"); if (!body) return;
    var saved = loadSaved();
    if (!level || level === "bab") {
      var html = '<div class="smH"><button type="button" class="smX" id="smPickClose">إغلاق</button><h3>اختر باب الراوي</h3></div>';
      if (saved && saved.bab) {
        var sb = babOf(saved.bab);
        if (sb) html += '<button type="button" class="smResume" data-resume="1">متابعة: ' +
          esc(sb.name) + " · " + esc(saved.tk) + " · " + arn((saved.i || 0) + 1) + "</button>";
      }
      for (var i = 0; i < play.babs.length; i++) {
        var b = play.babs[i];
        html += '<button type="button" class="smBab" data-bab="' + b.i +
          '" style="--c:' + b.col + '"><span class="smBi">' + arn(b.i) + '</span><span class="smBt">' +
          esc(b.t) + '</span><span class="smBc">' + arn(b.c) + '</span></button>';
      }
      body.innerHTML = html;
      return;
    }
    var b = babOf(babI); if (!b) return openPicker("bab");
    var html = '<div class="smH"><button type="button" class="smBack" id="smPickBack">▶ الأبواب</button><h3>' +
      esc(b.t) + "</h3></div>";
    for (var i = 0; i < b.s.length; i++) {
      var s = b.s[i], c = tkc(s.t);
      var prev = (s.hs && s.hs.length) ? openingFor(s.hs[0]) : "";
      html += '<button type="button" class="smSec" data-bab="' + b.i + '" data-sec="' + esc(s.t) +
        '"><span class="smTk" style="color:' + c[0] + ";background:" + c[1] + ";border-color:" + c[0] + '">' +
        esc(s.t) + '</span><span class="smSc">(' + arn(s.hs.length) + ')</span>' +
        (prev ? '<span class="smPrev">' + esc(prev) + "</span>" : "") + "</button>";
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
        var at = box.querySelector('span.w[data-w="' + brk[k] + '"]');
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
      "#smPickBtn{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border:0;border-radius:14px;background:#1b4d3e;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer;text-align:right}",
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
      ".smH h3{flex:1;margin:0;font-size:18px;color:#1b4d3e;line-height:1.4}",
      ".smX,.smBack{min-height:44px;padding:8px 14px;border:0;border-radius:12px;background:#1b4d3e;color:#fff;font:inherit;font-weight:700;cursor:pointer}",
      ".smResume{display:block;width:100%;min-height:52px;margin:0 0 10px;padding:10px 14px;border:0;border-radius:14px;background:#e7f0eb;color:#1b4d3e;font:inherit;font-weight:700;font-size:16px;cursor:pointer;text-align:right}",
      ".smBab{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:0 0 8px;padding:10px 12px;border:0;border-radius:14px;background:#fff;border-right:6px solid var(--c,#1b4d3e);box-shadow:0 1px 4px rgba(0,0,0,.08);font:inherit;cursor:pointer;text-align:right}",
      ".smBi{background:var(--c,#1b4d3e);color:#fff;font-weight:700;min-width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px}",
      ".smBt{flex:1;font-weight:700;font-size:16px;color:var(--c,#1b4d3e);line-height:1.45}",
      ".smBc{background:#e7f0eb;color:var(--c,#1b4d3e);border-radius:20px;padding:0 10px;font-weight:700;font-size:14px;white-space:nowrap}",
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

    var bar = document.createElement("div");
    bar.id = "smBar";
    bar.innerHTML = '<button type="button" id="smPickBtn" aria-label="اختر بابًا للتسميع"><span class="smNow">اختر بابًا للتسميع</span><span class="smNowP">☰</span></button><button type="button" id="smMemoBtn" style="display:none" aria-label="بداية الحديث">بداية<br>الحديث</button>';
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
      if (t.id === "smPickBtn") { openPicker("bab"); return; }
      if (t.id === "smPickClose") { closePicker(); return; }
      if (t.id === "smPickBack") { openPicker("bab"); return; }
      if (t.getAttribute("data-resume")) {
        var sv = loadSaved();
        if (sv) startSection(sv.bab, sv.tk, sv.n);
        return;
      }
      if (t.classList.contains("smBab")) { openPicker("sec", +t.getAttribute("data-bab")); return; }
      if (t.classList.contains("smSec")) { startSection(t.getAttribute("data-bab"), t.getAttribute("data-sec")); return; }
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
    watchBox();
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

  fetch(PLAY_URL).then(function (r) { return r.json(); }).then(function (data) {
    play = data;
    whenReady(start);
  }).catch(function (e) { console.warn("ruwat-play", e); });
})();
