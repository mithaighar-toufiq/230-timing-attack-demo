"use strict";
/* 230 Timing Attack Demo.
   Comparison logic + examination counts: REAL.
   Nanosecond timings: SIMULATED model, always labelled, because real
   browser timers cannot honestly resolve a few character comparisons. */
var MAX_LEN = 64;
var SIM_BASE_NS = 40;
var SIM_PER_CHAR_NS = 25;

function earlyExitCompare(secret, guess) {
  var examined = 0;
  var len = Math.min(secret.length, guess.length);
  for (var i = 0; i < len; i++) {
    examined++;
    if (secret.charCodeAt(i) !== guess.charCodeAt(i)) {
      return { equal: false, examined: examined, stoppedAt: i };
    }
  }
  if (secret.length !== guess.length) {
    return { equal: false, examined: examined, stoppedAt: len };
  }
  return { equal: true, examined: examined, stoppedAt: null };
}

function constantTimeCompare(secret, guess) {
  /* Always examines every position of the longer string; the result is
     decided once, after the loop, from the accumulated difference. */
  var diff = secret.length ^ guess.length;
  var len = Math.max(secret.length, guess.length);
  var examined = 0;
  for (var i = 0; i < len; i++) {
    examined++;
    var a = i < secret.length ? secret.charCodeAt(i) : 0;
    var b = i < guess.length ? guess.charCodeAt(i) : 0;
    diff |= a ^ b;
  }
  return { equal: diff === 0, examined: examined, stoppedAt: null };
}

/* Deterministic small jitter so the SIMULATED chart looks like averaged
   measurements without pretending to be a real measurement. */
function simulatedNs(examined, seed) {
  var jitter = ((seed * 37 + examined * 13) % 11) - 5; /* -5..+5 ns */
  return SIM_BASE_NS + examined * SIM_PER_CHAR_NS + jitter;
}

function compareBoth(secret, guess) {
  if (typeof secret !== "string" || typeof guess !== "string") return { ok: false, error: "Secret and guess must be text." };
  if (secret.length === 0) return { ok: false, error: "Enter a secret first." };
  if (secret.length > MAX_LEN || guess.length > MAX_LEN) return { ok: false, error: "Keep secret and guess at " + MAX_LEN + " characters or fewer." };
  var early = earlyExitCompare(secret, guess);
  var constant = constantTimeCompare(secret, guess);
  early.simulatedNs = simulatedNs(early.examined, 1);
  constant.simulatedNs = simulatedNs(constant.examined, 2);
  return { ok: true, early: early, constant: constant, agree: early.equal === constant.equal };
}

function leakSeries(secret) {
  if (!secret || secret.length > MAX_LEN) return { ok: false, error: "Enter a secret of 1 to " + MAX_LEN + " characters." };
  var rows = [];
  for (var prefix = 0; prefix <= secret.length; prefix++) {
    var guess;
    if (prefix === secret.length) {
      guess = secret;
    } else {
      var wrongChar = secret.charAt(prefix) === "X" ? "Y" : "X";
      guess = secret.slice(0, prefix) + wrongChar + secret.slice(prefix + 1);
    }
    var early = earlyExitCompare(secret, guess);
    var constant = constantTimeCompare(secret, guess);
    rows.push({
      correctPrefix: prefix,
      earlyExamined: early.examined,
      constantExamined: constant.examined,
      earlySimulatedNs: simulatedNs(early.examined, prefix + 3),
      constantSimulatedNs: simulatedNs(constant.examined, prefix + 7),
      equal: early.equal
    });
  }
  return { ok: true, rows: rows };
}

function el(tag, text) { var e = document.createElement(tag); if (text != null) e.textContent = text; return e; }
function simTag() { var s = el("span", "SIMULATED"); s.className = "tag"; return s; }

function renderCompare(result) {
  var box = document.getElementById("compareOut");
  box.textContent = "";
  var table = el("table");
  var head = el("tr");
  ["Algorithm", "Verdict", "Characters examined (real)", "Time"].forEach(function (h) { head.appendChild(el("th", h)); });
  table.appendChild(head);
  [["Early-exit (ordinary equality)", result.early], ["Constant-time (defence)", result.constant]].forEach(function (pair) {
    var tr = el("tr");
    tr.appendChild(el("td", pair[0]));
    tr.appendChild(el("td", pair[1].equal ? "MATCH" : "NO MATCH"));
    tr.appendChild(el("td", String(pair[1].examined)));
    var td = el("td", pair[1].simulatedNs + " ns ");
    td.appendChild(simTag());
    tr.appendChild(td);
    table.appendChild(tr);
  });
  box.appendChild(table);
  var msg;
  if (result.early.equal) {
    msg = "Exact match: both algorithms examine everything, so even early-exit leaks nothing extra on a correct guess. The leak appears on wrong guesses.";
  } else if (result.early.examined < result.constant.examined) {
    msg = "Early-exit stopped after " + result.early.examined + " character(s), revealing roughly how long the correct prefix was. Constant-time examined all " + result.constant.examined + " positions regardless, so its SIMULATED time reveals nothing about where the guess went wrong.";
  } else {
    msg = "Both examined the same number of positions here (for example a length difference at the end). Try a guess that is wrong earlier to see the leak.";
  }
  var p = el("p", msg); p.className = "note"; box.appendChild(p);
}

function renderChart(rows) {
  var box = document.getElementById("chartOut");
  box.textContent = "";
  var max = 0;
  rows.forEach(function (r) { if (r.earlySimulatedNs > max) max = r.earlySimulatedNs; });
  var table = el("table");
  var head = el("tr");
  ["Correct prefix", "Early-exit examined", "Early-exit time", "Bar", "Constant-time examined", "Constant-time time", "Bar"].forEach(function (h) { head.appendChild(el("th", h)); });
  table.appendChild(head);
  rows.forEach(function (r) {
    var tr = el("tr");
    tr.appendChild(el("td", String(r.correctPrefix) + (r.equal ? " (full match)" : "")));
    tr.appendChild(el("td", String(r.earlyExamined)));
    var tdE = el("td", r.earlySimulatedNs + " ns "); tdE.appendChild(simTag()); tr.appendChild(tdE);
    var tdB = el("td"); var w = el("div"); w.className = "bar-wrap";
    var b = el("div"); b.className = "bar"; b.style.width = Math.max(2, Math.round(r.earlySimulatedNs / max * 100)) + "%";
    w.appendChild(b); tdB.appendChild(w); tr.appendChild(tdB);
    tr.appendChild(el("td", String(r.constantExamined)));
    var tdC = el("td", r.constantSimulatedNs + " ns "); tdC.appendChild(simTag()); tr.appendChild(tdC);
    var tdF = el("td"); var w2 = el("div"); w2.className = "bar-wrap";
    var b2 = el("div"); b2.className = "bar flat"; b2.style.width = Math.max(2, Math.round(r.constantSimulatedNs / max * 100)) + "%";
    w2.appendChild(b2); tdF.appendChild(w2); tr.appendChild(tdF);
    table.appendChild(tr);
  });
  box.appendChild(table);
  var p = el("p", "All times above are SIMULATED (40 ns base + 25 ns per examined character + small jitter). Examination counts are real. In a real attack the per-character difference is tiny and buried in network noise, so attackers send many guesses and average - which is also why rate limiting is a real second defence.");
  p.className = "note"; box.appendChild(p);
}

function init() {
  var secret = document.getElementById("secret");
  var guess = document.getElementById("guess");
  var error = document.getElementById("error");
  document.getElementById("compareBtn").addEventListener("click", function () {
    var r = compareBoth(secret.value, guess.value);
    if (!r.ok) { error.textContent = r.error; return; }
    error.textContent = "";
    renderCompare(r);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".preset"), function (btn) {
    btn.addEventListener("click", function () { guess.value = btn.getAttribute("data-guess"); error.textContent = ""; });
  });
  document.getElementById("chartBtn").addEventListener("click", function () {
    var r = leakSeries(secret.value);
    if (!r.ok) { error.textContent = r.error; return; }
    error.textContent = "";
    renderChart(r.rows);
  });
}

if (typeof document !== "undefined" && document.getElementById("compareBtn")) init();

if (typeof window !== "undefined") {
  window.__lab230 = { earlyExitCompare: earlyExitCompare, constantTimeCompare: constantTimeCompare, compareBoth: compareBoth, leakSeries: leakSeries, simulatedNs: simulatedNs };
}
