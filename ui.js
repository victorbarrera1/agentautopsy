const $ = (id) => document.getElementById(id);
function element(tag, value, parent) {
  const node = document.createElement(tag);
  node.textContent = value;
  parent.append(node);
  return node;
}
function show(data) {
  const paired = data.reference !== undefined;
  const {
    rows,
    first,
    top: raw,
  } = diagnose(
    normalize(data.observed ?? data),
    paired ? normalize(data.reference) : undefined,
  );
  const top = paired ? raw : decide(raw, 9);
  $("decision").textContent = paired
    ? "Paired exploration · No calibrated alert"
    : (top.length
        ? "Alert · Error status (9/9)"
        : "Abstained · No error status (threshold 9/9)") +
      " · Raw signals below are for review only";
  const names = new Map();
  $("title").textContent =
    (data === fixture ? "Synthetic · Inventory check" : "Private import") +
    (paired ? " / Paired" : " / Single");
  $("summary").textContent =
    rows.length +
    " rows · " +
    first.length +
    " raw signals · " +
    (paired ? "First divergence" : "First anomaly") +
    " " +
    (first.length ? "#" + (first[0] + 1) : "—");
  const list = $("timeline");
  list.replaceChildren();
  const head = element("div", "", list);
  for (const text of ["#", paired ? "REFERENCE" : "NO CONTROL", "OBSERVED"])
    element("small", text, head);
  let current;
  function select(i) {
    if (current !== undefined) buttons[current].classList.remove("selected");
    current = i;
    buttons[i].classList.add("selected");
    buttons[i].scrollIntoView({ block: "nearest" });
    $("prev").disabled = i === 0;
    $("next").disabled = i === rows.length - 1;
    $("step").textContent = "Evidence · #" + (i + 1);
    $("detail").textContent =
      rows[i].evidence?.join("\n") || "No rule triggered";
  }
  const buttons = rows.map(({ a, b, changed }, i) => {
    const btn = element("button", "", list);
    btn.onclick = () => select(i);
    if (changed) btn.className = "diff";
    element("span", String(i + 1).padStart(2, "0"), btn);
    for (const e of [a, b]) {
      if (!e) {
        element("span", "—", btn);
        continue;
      }
      if (!names.has(e.key)) names.set(e.key, "Event " + (names.size + 1));
      const cell = element(
        "span",
        data === fixture ? e.name : names.get(e.key),
        btn,
      );
      element(
        "em",
        e.ms + " ms · " + (e.error ? "ERROR" : "—") + " · index " + e.i,
        cell,
      );
    }
    return btn;
  });
  $("ranking").replaceChildren();
  if (!top.length)
    element(
      "p",
      paired ? "Insufficient evidence" : "Cause ranking withheld",
      $("ranking"),
    );
  top.forEach(({ label, score, i, why }, rank) => {
    const btn = element(
      "button",
      rank + 1 + ". " + label.replaceAll("_", " "),
      $("ranking"),
    );
    element("em", "#" + (i + 1) + " · " + why + " · " + score + "/9", btn);
    btn.onclick = () => select(i);
  });
  $("prev").onclick = () => select(current - 1);
  $("next").onclick = () => select(current + 1);
  $("jump").textContent = "Next flag ↗";
  $("jump").disabled = !first.length;
  $("jump").onclick = () => select(first.find((i) => i > current) ?? first[0]);
  select(first[0] ?? 0);
}
$("reset").onclick = () => show(fixture);
$("file").onchange = async (event) => {
  const f = event.target.files[0];
  if (!f) return;
  event.target.value = "";
  try {
    if (f.size > 16000000) throw Error();
    show(JSON.parse(await f.text()));
  } catch {
    alert(
      "Invalid JSON or event schema. Limit 16 MB and 2000 events per trace.",
    );
  }
};
show(fixture);
