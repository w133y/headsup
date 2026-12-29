(function (root) {
  "use strict";
  const FCS = root.FCS;

  // Кольори чисел від слабкого до топового, акцент (рамка при наведенні) і фон. Порожній tint: фон як на FACEIT.
  const COLORS = { bad: "#ff5c5c", low: "#d4966f", avg: "#f2f2f2", good: "#4ade80", top: "#ffde2e", accent: "#ff6a1f", tint: "" };
  const THEMES = {
    faceit: COLORS,
    pink: { ...COLORS, avg: "#ffeef6", good: "#7cf0c4", accent: "#ff4fa3", tint: "#ff4fa3" },
    violet: { ...COLORS, accent: "#a78bfa", tint: "#8b5cf6" },
    ocean: { ...COLORS, accent: "#38bdf8", tint: "#0ea5e9" },
    // Без пари червоний і зелений: слабке оранжеве, добре блакитне
    colorblind: { ...COLORS, bad: "#ff8a3d", low: "#e3c6a8", good: "#8cc8ff", top: "#ffe94d", accent: "#8cc8ff" },
  };

  // Українською, якщо нею відкрито FACEIT або вона є серед мов браузера.
  const ukrainian = location.pathname.startsWith("/uk/") || (navigator.languages || []).some((x) => /^uk\b/i.test(x));

  const DEFAULTS = {
    language: ukrainian ? "uk" : "en",
    metrics: FCS.PRESETS.standard,
    back: FCS.backOf(FCS.PRESETS.standard),
    groups: FCS.GROUPS,
    flip: true,
    backMaps: true,
    sample: 30,
    flags: true,
    roles: true,
    mapHover: true,
    winChance: true,
    banChance: true,
    links: true,
    today: true,
    leetify: false,
    cswatch: false,
    promo: true,
    colors: COLORS,
  };
  const FORMAT = "faceit-stats-settings"; // мітка у файлі експорту, не залежить від назви розширення

  // Невідомі або зіпсовані значення замінюємо типовими.
  function clean(raw) {
    const s = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) if (typeof raw?.[key] === typeof DEFAULTS[key]) s[key] = raw[key];
    for (const key of ["metrics", "back"]) {
      if (!Array.isArray(s[key])) s[key] = DEFAULTS[key];
      s[key] = [...new Set(s[key])].filter((id) => FCS.metricById[id] && s[FCS.metricById[id].group] !== false); // false: Leetify чи CSWatch вимкнено
    }
    s.back = s.back.filter((id) => id !== "formLast" && !s.metrics.includes(id)); // показник стоїть лише на одному боці
    // Групи, яких у збереженому списку немає (наприклад, нові), стають у кінець.
    s.groups = [...new Set([...(Array.isArray(s.groups) ? s.groups : []), ...FCS.GROUPS])].filter((g) => FCS.GROUPS.includes(g));
    // Кольори потрапляють у стилі сторінки, тож приймаємо лише #rrggbb.
    s.colors = Object.fromEntries(Object.keys(COLORS).map((k) => {
      const v = raw?.colors?.[k];
      return [k, /^#[0-9a-f]{6}$/i.test(v) || (k === "tint" && v === "") ? v.toLowerCase() : COLORS[k]];
    }));
    if (![10, 20, 30, 50, 100].includes(s.sample)) s.sample = DEFAULTS.sample;
    if (!FCS.TEXT[s.language]) s.language = DEFAULTS.language;
    return s;
  }

  FCS.settings = {
    COLORS, THEMES, DEFAULTS,
    clean,
    // Файл для перенесення. Ключа Leetify в ньому немає: він зберігається окремо.
    pack: (s) => JSON.stringify({ format: FORMAT, settings: clean(s) }, null, 2),
    unpack(text) {
      try {
        const raw = JSON.parse(text);
        return raw?.format === FORMAT && raw.settings && typeof raw.settings === "object" ? clean(raw.settings) : null;
      } catch {
        return null;
      }
    },
    load: async () => clean((await chrome.storage.local.get("settings")).settings),
    save: (s) => chrome.storage.local.set({ settings: clean(s) }),
    onChange: (fn) =>
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes.settings) fn(clean(changes.settings.newValue));
      }),
  };
})(globalThis);
