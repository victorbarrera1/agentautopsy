const { decide } = require("./engine");
const ratio = (n, d) => (d ? n / d : null);
function metrics(samples, cut) {
  let faults = 0,
    fp = 0,
    tp = 0,
    one = 0,
    three = 0;
  for (const { truth, top } of samples) {
    const chosen = decide(top, cut);
    if (truth === "no_fault") {
      fp += Number(!!chosen.length);
      continue;
    }
    faults++;
    tp += Number(!!chosen.length);
    one += Number(chosen[0]?.label === truth);
    three += Number(chosen.some((x) => x.label === truth));
  }
  const controls = samples.length - faults;
  if (!controls || !faults) throw Error("Both classes required");
  return {
    faults,
    controls,
    tp,
    fp,
    one,
    three,
    fpr: fp / controls,
    coverage: (tp + fp) / samples.length,
    sensitivity: tp / faults,
    precision: ratio(tp, tp + fp),
    top1GivenFaultAlert: ratio(one, tp),
    top3GivenFaultAlert: ratio(three, tp),
    top1: one / faults,
    top3: three / faults,
  };
}
// Fixed predictor: no fitted parameters in the inner folds.
// Validate each candidate separately on each training system, equal weights.
function select(train) {
  const validation = [7, 8, 9, 10].map((cut) => {
    const scores = Object.fromEntries(
      [...train].map(([name, set]) => {
        const m = metrics(set, cut);
        return [name, m.sensitivity - m.fpr];
      }),
    );
    return {
      cut,
      scores,
      meanJ: Object.values(scores).reduce((a, b) => a + b, 0) / train.size,
    };
  });
  const best = validation.reduce((a, b) =>
    b.meanJ >= a.meanJ - 1e-12 ? b : a,
  );
  return { cut: best.cut, validation };
}
function evaluate(groups) {
  const folds = [],
    all = [],
    out = [];
  for (const [test, set] of groups) {
    const train = new Map(groups);
    train.delete(test);
    const { cut, validation } = select(train);
    folds.push({
      test,
      cut,
      validation,
      initial: metrics(set, 0),
      selected: metrics(set, cut),
    });
    all.push(...set);
    out.push(
      ...set.map(({ truth, top }) => ({ truth, top: decide(top, cut) })),
    );
  }
  return {
    initial: metrics(all, 0),
    selected: metrics(out, 0),
    folds,
    deploymentOnly: select(groups).cut,
  };
}
module.exports = { metrics, select, evaluate };
