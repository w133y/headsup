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

  // Карти змагального пулу FACEIT за назвами: id карт із майстерні з часом змінюються.
  // Нові карти додаються до списку самі, коли трапляються в матч-румі.
  const MAPS = ["Ancient", "Anubis", "Cache", "Dust2", "Inferno", "Mirage", "Nuke", "Overpass", "Train"];
  // Сервери FACEIT: назва, код країни або готовий підпис. Спершу Європа.
  const SERVERS = {
    Germany: "DE", France: "FR", Netherlands: "NL", Sweden: "SE", Finland: "FI", Poland: "PL", UK: "GB", Spain: "ES", Portugal: "PT", Turkey: "TR", Ukraine: "UA", Kazakhstan: "KZ", Moscow: "Moscow",
    Chicago: "Chicago", Dallas: "Dallas", Denver: "Denver", NewYork: "New York", Atlanta: "Atlanta", Miami: "Miami", Virginia: "Virginia", LosAngeles: "Los Angeles", SanJose: "San Jose", Seattle: "Seattle",
    SaoPaulo: "São Paulo", BuenosAires: "Buenos Aires", Chile: "CL", Peru: "PE", Singapore: "SG", HongKong: "HK", India: "IN", Tokyo: "Tokyo", Dubai: "Dubai", Sydney: "Sydney", Johannesburg: "Johannesburg",
  };

  const DEFAULTS = {
    language: ukrainian ? "uk" : "en",
    metrics: FCS.PRESETS.standard,
    back: FCS.backOf(FCS.PRESETS.standard),
    groups: FCS.GROUPS,
    flip: true,
    backMaps: true,
    sample: 30,
    flags: true,
    flagPlace: "after", // after, before: після ніка чи перед ним
    roles: true,
    mapHover: true,
    winChance: true,
    banChance: true,
    links: true,
    today: true,
    leetify: false,
    cswatch: false,
    promo: true,
    notes: true,
    together: true,
    // Автоматизація. Типово все вимкнено: правила FACEIT її забороняють, тож вмикає лише сам користувач.
    autoAccept: false,
    autoInvite: "off", // off, friends, all
    autoDelay: 3, // скільки секунд є, щоб скасувати дію
    autoMaps: "off", // off, list, chance
    mapOrder: MAPS, // що банити, від найгіршої
    autoServers: false,
    serverOrder: [], // лише ті сервери, які треба банити
    autoConnect: false,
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
    const oneOf = (key, values) => values.includes(s[key]) || (s[key] = DEFAULTS[key]);
    oneOf("flagPlace", ["after", "before"]);
    oneOf("autoInvite", ["off", "friends", "all"]);
    oneOf("autoMaps", ["off", "list", "chance"]);
    oneOf("autoDelay", [1, 3, 5, 10]);
    const names = (xs, pattern) => [...new Set(Array.isArray(xs) ? xs : [])].filter((x) => typeof x === "string" && pattern.test(x)).slice(0, 60);
    s.mapOrder = [...new Set([...names(s.mapOrder, /^[\w .'-]{2,30}$/), ...DEFAULTS.mapOrder])];
    s.serverOrder = names(s.serverOrder, /^[A-Za-z]{2,40}$/);
    if (![10, 20, 30, 50, 100].includes(s.sample)) s.sample = DEFAULTS.sample;
    if (!FCS.TEXT[s.language]) s.language = DEFAULTS.language;
    return s;
  }

  // Перемикачі, які діють замість користувача. З чужого файлу налаштувань їх не вмикаємо.
  const AUTO = ["autoAccept", "autoInvite", "autoMaps", "autoServers", "autoConnect"];
  const automated = (s) => AUTO.some((key) => s[key] !== DEFAULTS[key]);

  // Назва сервера мовою користувача. Невідому показуємо так, як її пише FACEIT.
  const serverName = (id, lang) => {
    const x = SERVERS[id] || id;
    return /^[A-Z]{2}$/.test(x) ? new Intl.DisplayNames([lang], { type: "region" }).of(x) : x;
  };
  // Сервер за назвою зі сторінки: "Hong Kong" і "Hong-Kong 1" це HongKong, "Türkiye" це Turkey.
  const letters = (x) => x.normalize("NFD").replace(/[^a-z]/gi, "");
  const serverId = (name) => {
    const same = (x) => letters(x).toLowerCase() === letters(name).toLowerCase();
    return Object.keys(SERVERS).find((id) => same(id) || same(serverName(id, "en"))) || letters(name);
  };

  FCS.settings = {
    COLORS, THEMES, DEFAULTS, MAPS, SERVERS, serverName, serverId, AUTO, automated,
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
