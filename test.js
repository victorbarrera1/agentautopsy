const assert = require("node:assert/strict");
const { normalize, diagnose } = require("./engine");
const { reference, observed } = require("./demo.json");
const a = normalize(reference),
  b = normalize(observed);
const result = diagnose(b, a);
assert.deepEqual(result.first, [2, 3]);
assert.equal(result.rows[3].b, undefined);
assert.equal(result.rows[4].b.name, "compose");
assert.equal(result.top.length, 3);
assert.equal(result.top[0].label, "tool_failure");
assert.equal(diagnose(b).top.length, 1);
assert.equal(diagnose(a, a).first.length, 0);
assert.equal(diagnose(a, b).rows[3].a, undefined);
assert.throws(() => normalize([]));
assert.throws(() => normalize([{ name: "X", duration_ms: -1 }]));
assert.equal(normalize({ trace: { spans: observed } }).length, 4);
const { decide } = require("./engine");
const { metrics, evaluate, select } = require("./cv");
const slow = [{ label: "latency", score: 7 }];
const error = [{ label: "tool_failure", score: 9 }];
assert.deepEqual(decide(slow, 9), []);
assert.deepEqual(decide(error, 9), error);
assert.deepEqual(decide([], 9), []);
const examples = [
  { truth: "no_fault", top: slow },
  { truth: "tool_failure", top: error },
];
assert.equal(metrics(examples, 10).precision, null);
assert.equal(metrics(examples, 9).coverage, 0.5);
assert.equal(metrics(examples, 7).fp, 1);
assert.equal(metrics(examples, 9).one, 1);
const groups = new Map(["A", "B", "C", "D", "E"].map((k) => [k, examples]));
const before = evaluate(groups);
groups.set(
  "A",
  examples.map((e) => ({ ...e, top: error })),
);
const after = evaluate(groups);
assert.deepEqual(before.folds[0].validation, after.folds[0].validation);
assert.equal(after.folds[0].cut, 9);
assert.equal(after.folds[0].selected.fp, 1);
assert.equal(select(new Map([["x", groups.get("A")]])).cut, 10);
const cv = require("./cv-results.json");
for (const f of cv.folds) {
  const original = require("./results.json").find(
    (x) => x.system === f.test && x.mode === "single",
  );
  assert.deepEqual(
    [f.initial.one, f.initial.three, f.initial.fp],
    [original.one, original.three, original.controlAlerts],
  );
  for (const v of f.validation) assert(!Object.hasOwn(v.scores, f.test));
}
