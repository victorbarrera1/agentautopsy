const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { normalize, diagnose } = require("./engine");
const classes =
  "a2a_latency a2a_timeout agent_misroute context_overflow corruption guardrail_bypass infinite_loop latency tool_failure wrong_tool".split(
    " ",
  );
const root = process.argv[2];
const report = [],
  groups = new Map();
for (const system of [
  "dataset",
  "dataset_bookwriter",
  "dataset_landingpage",
  "dataset_recruitment",
  "dataset_socialmedia",
]) {
  groups.set(system, []);
  const dir = fs.realpathSync(path.join(root, system));
  const cases = fs
    .readFileSync(path.join(dir, "labels.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
  assert.equal(new Set(cases.map((x) => x.path)).size, 55);
  assert.equal(cases.length, 55);
  for (const k of [...classes, "no_fault"])
    assert.equal(cases.filter((x) => x.fault_type === k).length, 5);
  function read(x) {
    const file = fs.realpathSync(path.join(dir, x.path));
    assert(file.startsWith(dir + path.sep));
    const data = JSON.parse(fs.readFileSync(file));
    assert(
      data.case_uid === x.case_uid && data.trace.spans.length === x.spans_total,
    );
    return data;
  }
  for (const mode of ["single", "paired"]) {
    let one = 0,
      three = 0,
      location = 0,
      eligible = 0,
      baseline = 0,
      alerts = 0;
    for (const c of cases) {
      const data = read(c),
        events = normalize(data);
      const controls = cases.filter(
        (x) => x.source_case === c.source_case && x.fault_type === "no_fault",
      );
      assert.equal(controls.length, 1);
      const control = read(controls[0]);
      assert.equal(control.question, data.question);
      if (mode === "paired" && c.fault_type === "no_fault") continue;
      const { top, rows } = diagnose(
        events,
        mode === "paired" ? normalize(control) : undefined,
      );
      if (mode === "single")
        groups.get(system).push({ truth: c.fault_type, top });
      if (c.fault_type === "no_fault") {
        alerts += Number(!!top.length);
        continue;
      }
      one += Number(top[0]?.label === c.fault_type);
      three += Number(top.some((t) => t.label === c.fault_type));
      const loc = c.location;
      if (loc?.name && loc.kind) {
        eligible++;
        const match = (e) => e?.name === loc.name && e.kind === loc.kind;
        const row = rows[top[0]?.i];
        location += Number(match(row?.a) || match(row?.b));
        baseline += Number(
          match(events.find((e) => ["tool", "a2a"].includes(e.kind))),
        );
      }
    }
    report.push({
      system,
      mode,
      n: 50,
      one,
      three,
      location,
      eligible,
      baseline,
      controlAlerts: mode === "single" ? alerts : null,
    });
  }
}
console.log(
  JSON.stringify(
    process.argv[3] === "--cv" ? require("./cv").evaluate(groups) : report,
    null,
    2,
  ),
);
