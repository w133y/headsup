// Заміна chrome.* для тестів поза розширенням.
(() => {
  const data = {};
  const listeners = [];
  const pick = (k) => (k === null || k === undefined ? { ...data } : Object.fromEntries([k].flat().filter((x) => x in data).map((x) => [x, structuredClone(data[x])])));
  globalThis.chrome = {
    storage: {
      local: {
        get: async (k) => pick(k),
        set: async (o) => {
          const ch = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { oldValue: data[k], newValue: v }]));
          Object.assign(data, structuredClone(o));
          listeners.forEach((f) => f(ch, "local"));
        },
        remove: async (k) => [k].flat().forEach((x) => delete data[x]),
      },
      onChanged: { addListener: (f) => listeners.push(f) },
    },
    runtime: { getManifest: () => ({ version: "0.0.0" }), sendMessage: async (m) => (m.source === "cswatch" ? { score: 88, bans: 0 } : { aim: 80, ct_leetify: 0.02 }) },
    permissions: { request: async () => true, contains: async () => false, getAll: async () => ({}) },
  };
})();
