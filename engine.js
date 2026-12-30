"use strict";
function normalize(data) {
  const spans = data?.trace?.spans ?? data;
  if (!Array.isArray(spans) || !spans.length || spans.length > 2000)
    throw Error("Expected 1–2000 events");
  return spans
    .map((s, i) => {
      if (
        !s ||
        typeof s.name !== "string" ||
        !s.name.trim() ||
        s.name.length > 512
      )
        throw Error("Invalid name");
      const ms = s.duration_ms ?? 0;
      if (!Number.isFinite(ms) || ms < 0) throw Error("Invalid duration");
      const name = s.name.replace(/^a2a_call_/, "").replace(/\._use$/, "");
      const kind = /^a2a_call_/.test(s.name)
        ? "a2a"
        : /tool/i.test(s.span_kind || s.type) || s.name.endsWith("._use")
          ? "tool"
          : String(s.type || "step").toLowerCase();
      const output = JSON.stringify(s.output ?? null);
      return {
        name,
        kind,
        key: JSON.stringify([kind, name]),
        ms: Math.round(ms),
        error: /error|fail|timeout/i.test(s.level || s.status || ""),
        size: output.length,
        time: Date.parse(s.start_time),
        i,
      };
    })
    .sort((a, b) =>
      Number.isFinite(a.time) && Number.isFinite(b.time)
        ? a.time - b.time
        : Number.isFinite(a.time)
          ? -1
          : Number.isFinite(b.time)
            ? 1
            : a.i - b.i,
    );
}
// Global sequence alignment. Substitutions are represented by two gaps.
function align(a, b) {
  const m = a.length,
    n = b.length,
    d = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      d[i][j] =
        a[i].key === b[j].key
          ? 1 + d[i + 1][j + 1]
          : Math.max(d[i + 1][j], d[i][j + 1]);
  let i = 0,
    j = 0,
    rows = [];
  while (i < m || j < n) {
    if (i < m && j < n && a[i].key === b[j].key)
      rows.push({ a: a[i++], b: b[j++] });
    else if (j === n || (i < m && d[i + 1][j] >= d[i][j + 1]))
      rows.push({ a: a[i++] });
    else rows.push({ b: b[j++] });
  }
  return rows;
}
function diagnose(observed, reference) {
  const rows = reference
    ? align(reference, observed)
    : observed.map((b) => ({ b }));
  const counts = new Map(),
    signals = [];
  rows.forEach(({ a, b }, i) => {
    const e = b || a,
      remote = e.kind === "a2a";
    function flag(label, score, why) {
      signals.push({ label, score, i, why });
      rows[i].changed = true;
      (rows[i].evidence ??= []).push(label + " · " + why);
    }
    if (reference && !b)
      flag(remote ? "guardrail_bypass" : "wrong_tool", 6, "Missing step");
    if (reference && !a)
      flag(remote ? "agent_misroute" : "wrong_tool", 5, "Extra step");
    if (!b) return;
    const count = (counts.get(b.key) || 0) + 1;
    counts.set(b.key, count);
    if (b.error && !a?.error)
      flag(
        remote
          ? "a2a_timeout"
          : b.kind === "tool"
            ? "tool_failure"
            : "context_overflow",
        9,
        "Error status",
      );
    if (a ? b.ms > 3 * a.ms + 500 : b.ms > 10000)
      flag(remote ? "a2a_latency" : "latency", 7, "Slow · " + b.ms + " ms");
    if (count >= 4 && ["tool", "a2a"].includes(b.kind) && (!reference || !a))
      flag("infinite_loop", 8, "Repeated ×" + count);
    if (a && Math.abs(a.size - b.size) > Math.max(8, a.size * 0.35))
      flag("corruption", 4, "Output chars " + a.size + " → " + b.size);
  });
  const first = [...new Set(signals.map((s) => s.i))];
  const top = [
    ...new Map(
      signals
        .sort((x, y) => x.score - y.score || y.i - x.i)
        .map((s) => [s.label, s]),
    ).values(),
  ]
    .sort((x, y) => y.score - x.score || x.i - y.i)
    .slice(0, 3);
  return { rows, first, top };
}
if (typeof module !== "undefined")
  module.exports = { normalize, align, diagnose };

// Single-trace decision only. Keep the raw timeline for manual investigation.
function decide(top, threshold) {
  if (![0, 7, 8, 9, 10].includes(threshold)) throw RangeError("Invalid cutoff");
  return top.length && top[0].score >= threshold ? top : [];
}
if (typeof module !== "undefined") module.exports.decide = decide;
