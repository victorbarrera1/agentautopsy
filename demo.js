const fixture = {
  reference: [
    { name: "planner", duration_ms: 114 },
    { name: "catalog.search", type: "tool", duration_ms: 236 },
    {
      name: "stock.read",
      type: "tool",
      duration_ms: 82,
      output: "available in store",
    },
    { name: "basket.reserve", type: "tool", duration_ms: 177 },
    { name: "compose", duration_ms: 510 },
  ],
  observed: [
    { name: "planner", duration_ms: 122 },
    { name: "catalog.search", type: "tool", duration_ms: 251 },
    { name: "stock.read", type: "tool", duration_ms: 4810, level: "ERROR" },
    { name: "compose", duration_ms: 413 },
  ],
};
