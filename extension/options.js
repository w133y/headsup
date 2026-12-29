"use strict";
(async () => {
  const { METRICS, PRESETS, TEXT, LINKS, metricById, ui, core } = FCS;
  const $ = (id) => document.getElementById(id);
  const h = ui.h;

  const ORIGINS = { leetify: "https://api-public.cs-prod.leetify.com/*", cswatch: "https://cswatch.gg/*" };
  const T = {
    uk: {
      language: "Мова", sample: "Скільки останніх матчів враховувати", preview: "Попередній перегляд", view: "Вигляд", chosen: "Показники",
      chosenHint: "Перетягуй рядки, щоб змінити порядок. × ховає показник, + повертає його, ⇄ переносить з іншого боку. Стрілки біля назви групи пересувають усю групу.",
      blocks: "Що показувати", services: "Додаткові джерела", saveKey: "Зберегти ключ", accuracy: "Точність прогнозів", about: "Важливо знати",
      minimum: "Простий", standard: "Стандартний", all: "Розширений", minimumHint: "Головні числа, решта на звороті", standardHint: "Ще й дуелі та гранати", allHint: "Майже все на лицьовому боці",
      front: "Лицьовий бік", back: "Зворотний бік", flip: "Клік по картці гравця перевертає її", backMaps: "Таблиця карт на зворотному боці", move: "Перенести сюди",
      up: "Вище", down: "Нижче", remove: "Сховати", add: "Показати", main: "Головні числа", none: "На цьому боці поки нічого немає",
      transfer: "Перенесення налаштувань", export: "Експорт у файл", import: "Імпорт із файлу", reset: "Скинути", transferHint: "Файл можна відкрити в іншому браузері або дати другові. Ключа Leetify в ньому немає.",
      imported: "Налаштування імпортовано", importedOff: "Налаштування імпортовано. Leetify і CSWatch увімкни вручну: браузер має попросити твій дозвіл.", badFile: "Це не файл налаштувань HeadsUp. Нічого не змінено.",
      resetDone: "Відновлено типові налаштування", modeDone: "Вигляд змінено", undo: "Скасувати", site: "Сайт", author: "Підтримати проєкт", ukraine: "Підтримати Україну",
      tones: { bad: "слабко", low: "нижче середнього", avg: "середньо", good: "добре", top: "топ" }, colors: "Кольори", colorsHint: "Фон завжди стає темним відтінком вибраного кольору, щоб ніки було легко читати. Кольори теж потрапляють у файл експорту.",
      themes: { faceit: "Як на FACEIT", pink: "Рожева", violet: "Фіолетова", ocean: "Морська", colorblind: "Без червоного й зеленого" }, accent: "Акцент і рамка", tint: "Фон", formLast: "Останні 5 матчів стовпчиками", promo: "Реклама партнера",
      roles: "Роль гравця", flags: "Прапор країни після ніка", mapHover: "Статистика гравців на карті, на яку наведено курсор", today: "Форма за сьогодні", winChance: "Шанс перемоги на картах", banChance: "Шанс бану карт", links: "Посилання на FaceitScout і Faceit Analyser",
      cswatchOn: "CSWatch: оцінка довіри до акаунта й бани", cswatchHint: "CSWatch отримає SteamID гравців кімнати. Оцінка приблизна й не доводить, що гравець – читер чи смурф.",
      leetifyOn: "Leetify: Aim, Utility, рейтинг за CT і T", leetifyHint: "Потрібен твій безкоштовний ключ Leetify. Він зберігається лише в цьому браузері. Дані є тільки про гравців, зареєстрованих у Leetify.",
      saved: "Збережено", cleared: "Ключ видалено", noKey: "Ключа ще немає", hasKey: "Ключ збережено",
      noLog: "Поки немає прогнозів із відомим результатом. Результат записується, якщо кімната матчу відкрита після його завершення.",
      log: (b) => `Матчів: ${b.count}. Похибка прогнозу HeadsUp: ${b.final.toFixed(3)}, прогнозу FACEIT: ${b.base.toFixed(3)}. Що менше, то точніше; якщо вгадувати навмання, вийде 0.250.`,
      risk: "Умови FACEIT забороняють автоматичний збір даних із сайту. Розширення запитує дані лише для відкритої кімнати, але формально це все одно може бути порушенням, і FACEIT має право обмежити акаунт.",
      privacy: "Розширення не має власного сервера, не читає твого пароля чи токена FACEIT і нікуди не надсилає статистику. З FACEIT воно не пов'язане.",
    },
    en: {
      language: "Language", sample: "Recent matches to use", preview: "Preview", view: "View", chosen: "Stats",
      chosenHint: "Drag rows to reorder them. × hides a stat, + brings it back, ⇄ moves it from the other side. The arrows next to a group name move the whole group.",
      blocks: "Blocks", services: "Extra sources", saveKey: "Save key", accuracy: "Prediction accuracy", about: "Good to know",
      minimum: "Simple", standard: "Standard", all: "Extended", minimumHint: "Main numbers, the rest on the back", standardHint: "Plus duels and grenades", allHint: "Almost everything on the front",
      front: "Front", back: "Back", flip: "Clicking a card flips it", backMaps: "Map table on the back", move: "Move here",
      up: "Move up", down: "Move down", remove: "Hide", add: "Show", main: "Main numbers", none: "Nothing on this side",
      transfer: "Move your settings", export: "Export to file", import: "Import from file", reset: "Reset", transferHint: "Open the file in another browser or share it with a friend. It does not contain your Leetify key.",
      imported: "Settings imported", importedOff: "Settings imported. Turn on Leetify and CSWatch yourself: the browser has to ask for your permission.", badFile: "This is not a settings file from this extension. Nothing was changed.",
      resetDone: "Default settings restored", modeDone: "View changed", undo: "Undo", site: "Website", author: "Support the project", ukraine: "Support Ukraine",
      tones: { bad: "weak", low: "below average", avg: "average", good: "good", top: "top" }, colors: "Colours", colorsHint: "The background always becomes a dark shade of the colour you pick, so that nicknames stay readable. Colours are included in the export file.",
      themes: { faceit: "FACEIT", pink: "Pink", violet: "Violet", ocean: "Ocean", colorblind: "No red and green" }, accent: "Accent and outline", tint: "Background", formLast: "Last 5 matches as bars", promo: "Partner ad",
      roles: "Player role", flags: "Country flag after the nickname", mapHover: "Hovering a map switches players to their stats on it", today: "Performance scale for today", winChance: "Map win chance", banChance: "Map ban chance", links: "Links to positions and Faceit Analyser",
      cswatchOn: "CSWatch: account trust score and bans", cswatchHint: "CSWatch receives the SteamIDs of players in the room. The score is an estimate and proves nothing about cheating or smurfing.",
      leetifyOn: "Leetify: aim, utility, CT and T rating", leetifyHint: "Needs your own free Leetify key. It is stored only in this browser. Data exists only for players registered with Leetify.",
      saved: "Saved", cleared: "Key removed", noKey: "No key yet", hasKey: "Key saved",
      noLog: "No predictions with a known result yet. The result is recorded when the match room is open after the match ends.",
      log: (b) => `Matches: ${b.count}. Our error: ${b.final.toFixed(3)}, FACEIT's own: ${b.base.toFixed(3)}. Lower is better; random guessing gives 0.250.`,
      risk: "FACEIT's terms forbid automated data collection from the site. The extension only requests data for the room you open, but this may still formally break the rules, and FACEIT may restrict your account.",
      privacy: "There is no server of our own. The extension does not read your FACEIT password or token and sends no statistics anywhere. Not affiliated with FACEIT.",
    },
  };

  // Вигадані гравець і прогноз для попереднього перегляду: [карта, виграш, бан суперника, зіграють].
  const ODDS = [["Mirage", 0.57, 0.17, 0.24], ["Dust2", 0.46, 0.52, 0.08], ["Inferno", 0.52, 0.3, 0.19], ["Ancient", 0.59, 0.2, 0.21], ["Nuke", 0.42, 0.48, 0.1], ["Anubis", 0.54, 0.33, 0.18], ["Overpass", 0.48]]
    .map(([name, win, ban, played]) => ({ id: name, name, win, ban, played, vetoes: 8, ours: true, out: !ban }));
  const BLOCK = {
    matches: 1240, wins: 657, winRate: 0.53, kd: 1.16, adr: 82, hs: 51, entryRate: 0.28, entrySuccess: 0.53, sniperRate: 0.08,
    flashesPerRound: 0.4, flashedPerRound: 0.24, flashSuccess: 0.46, utilityDamage: 4.1, damagePerNade: 17, nadeSuccess: 0.41,
    clutch1v1: 0.52, clutch1v1Count: 80, clutch1v2: 0.24,
  };
  const MAPS = Object.fromEntries([["mirage", 412, 0.56, 1.21], ["dust2", 301, 0.51, 1.14], ["inferno", 188, 0.47, 1.08], ["ancient", 140, 0.58, 1.19], ["nuke", 122, 0.43, 0.98], ["anubis", 71, 0.52, 1.1], ["overpass", 34, 0.5, 1.04], ["cache", 6, 0.5, 1.02]]
    .map(([id, matches, winRate, kd]) => ["de_" + id, { ...BLOCK, matches, winRate, kd }]));
  const sampleContext = () => ({
    player: { nickname: "player", elo: 2140, level: 10, steamId: "0" }, stats: { overall: BLOCK, maps: MAPS }, pickedMap: "de_mirage",
    map: null, block: BLOCK,
    form: { matches: s.sample, kd: 1.22, kr: 0.79, kills: 17.4, adr: 86, hs: 49, winRate: 0.6, eloDelta: 74, streak: 3, last: [[true, 1.31], [true, 1.08], [true, 1.44], [false, 0.82], [true, 1.15]].map(([win, rating]) => ({ win, rating })) },
    impact: { rating: 1.18, ratingT: 1.24, ratingCt: 1.11, swing: 0.021, swingT: 0.034, swingCt: 0.008 },
    today: { matches: 3, sinceMidnight: true, change: 0.14 },
    leetify: { aim: 82, positioning: 61, utility: 55, clutch: 0.11, opening: 0.03, ct_leetify: 0.021, t_leetify: 0.014 },
    cswatch: { score: 88, bans: 0 },
  });

  // Firefox 140+ окремо питає згоду на передачу даних (тут це SteamID). Інші браузери такого поля не знають.
  // Дізнаємося заздалегідь: після await у самому кліку браузер уже не покаже запит.
  const consent = "data_collection" in (await chrome.permissions.getAll()) ? { data_collection: ["websiteContent"] } : {};

  let s = await FCS.settings.load();
  let side = "metrics"; // який бік плашки редагуємо: metrics або back
  const save = async () => {
    notice(""); // «Скасувати» стосується лише останньої зміни
    s = FCS.settings.clean(s);
    draw();
    await FCS.settings.save(s);
  };

  // Повідомлення внизу. Якщо передано попередні налаштування, їх можна повернути.
  function notice(text, previous) {
    const undo = previous && h("button", {}, T[s.language].undo);
    if (undo) undo.onclick = () => ((s = previous), save());
    $("notice").replaceChildren(text, ...(undo ? [undo] : []));
    $("notice").hidden = !text;
  }
  function replace(next, text) {
    const previous = structuredClone(s);
    s = { ...next, language: s.language };
    save();
    notice(text, previous);
  }

  // Перетягування рядків мишею. З клавіатури те саме роблять кнопки ↑ і ↓.
  function sortable(list, commit) {
    let row = null;
    list.ondragstart = (e) => {
      row = e.target.closest("li");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", row.dataset.id); // без даних Firefox не почне перетягування
      row.classList.add("dragged");
    };
    list.ondragover = (e) => {
      if (!row) return;
      e.preventDefault();
      const over = e.target.closest("li");
      if (!over || over === row) return;
      const box = over.getBoundingClientRect();
      over[e.clientY > box.top + box.height / 2 ? "after" : "before"](row);
    };
    list.ondrop = (e) => e.preventDefault();
    list.ondragend = (e) => {
      row = null;
      if (e.dataTransfer.dropEffect === "none") draw(); // відпустили повз список: повертаємо як було
      else commit([...list.children].map((x) => x.dataset.id));
    };
  }

  const swap = (xs, i, j) => ((xs = [...xs]), ([xs[i], xs[j]] = [xs[j], xs[i]]), xs);

  function small(key, text, title, off, fn) {
    const b = h("button", { class: "mini", title, "aria-label": title, "data-key": key }, text);
    b.disabled = off;
    b.onclick = fn;
    return b;
  }

  // Одна група показників: видимі рядками у своєму порядку, сховані кнопками під ними.
  function group(id) {
    const t = T[s.language];
    const lang = s.language;
    const mine = (x) => metricById[x].group === id && x !== "formLast"; // «Останні 5» стоять у шапці, їх вмикають у блоках
    const other = side === "back" ? "metrics" : "back";
    const shown = s[side].filter(mine);
    const there = (x) => s[other].includes(x);
    const hidden = METRICS.map((m) => m.id).filter((x) => mine(x) && !shown.includes(x)).sort((a, b) => there(a) - there(b));
    const set = (ids) => {
      s[side] = [...s[side].filter((x) => !mine(x)), ...ids];
      s[other] = s[other].filter((x) => !ids.includes(x));
      save();
    };
    const visible = s.groups.filter((g) => s[g] !== false); // групи вимкнених Leetify і CSWatch тут не показуємо
    const place = visible.indexOf(id);
    const move = (to) => ((s.groups = swap(s.groups, s.groups.indexOf(id), s.groups.indexOf(visible[to]))), save());
    const title = id === "form" ? `${t.main}: ${TEXT[lang].form.toLowerCase()}` : TEXT[lang][id];

    const about = (x) => ui.tip(metricById[x].label[lang], metricById[x].about[lang]);
    const list = h("ul", {}, shown.map((x, i) => {
      const { label, hint } = metricById[x];
      const named = (word) => `${word}: ${hint[lang]}`;
      return h("li", { draggable: "true", "data-id": x, ...about(x) }, h("b", {}, label[lang]), h("span", {}, hint[lang] === label[lang] ? "" : hint[lang]),
        small("up:" + x, "↑", named(t.up), i === 0, () => set(swap(shown, i, i - 1))),
        small("down:" + x, "↓", named(t.down), i === shown.length - 1, () => set(swap(shown, i, i + 1))),
        small("hide:" + x, "×", named(t.remove), false, () => set(shown.filter((y) => y !== x))));
    }));
    sortable(list, set);
    return h("div", { class: "group", "data-group": id },
      h("div", { class: "row" }, h("h3", {}, title), id === "form" ? null : [
        small("up:" + id, "↑", `${t.up}: ${title}`, place === 0, () => move(place - 1)),
        small("down:" + id, "↓", `${t.down}: ${title}`, place === visible.length - 1, () => move(place + 1)),
      ]),
      list, shown.length ? null : h("p", { class: "hint" }, t.none),
      hidden.length ? h("div", { class: "more" }, hidden.map((x) => {
        const b = h("button", { "aria-label": `${there(x) ? t.move : t.add}: ${metricById[x].hint[lang]}`, "data-key": "show:" + x, ...about(x) }, (there(x) ? "⇄ " : "+ ") + metricById[x].hint[lang]);
        b.onclick = () => set([...shown, x]);
        return b;
      })) : null);
  }

  function toggle(text, on, fn) {
    const box = h("input", { type: "checkbox", "data-key": "toggle:" + text });
    box.checked = on;
    box.onchange = () => (fn(box.checked), save());
    return h("label", {}, box, text);
  }

  function preview() {
    const plate = ui.host("preview");
    plate.dataset.joined = "";
    const flip = () => ui.turn($("preview").querySelector(":scope > .fcs-host"), () => ((side = side === "back" ? "metrics" : "back"), draw()));
    ui.paint(plate, ui.strip({ ...sampleContext(), back: side === "back", flip: s.flip ? flip : null }, s));
    const map = ui.host("preview-map");
    map.style.setProperty("--web", "310px");
    const odds = ODDS.map((m) => (s.banChance ? m : { ...m, ban: null, played: null }));
    const forecast = s.winChance ? ui.radar(odds, s, { ours: true }) : ui.mapLine({ ...odds[0], win: null }, s);
    ui.paint(map, ...(forecast ? [forecast] : []));
    const flag = ui.host("flag");
    if (s.flags) ui.paint(flag, ui.flag("ua", s.language));
    const nodes = [h("div", { class: "card" }, h("i"), h("span", {}, "player", flag), h("span", {}, "2140")), plate, map];
    const partner = s.promo && FCS.activePartner(null);
    if (partner) {
      const ad = ui.host("preview-promo");
      ui.paint(ad, ui.promo(partner, s, () => ((s.promo = false), save())));
      nodes.push(ad);
    }
    for (const x of nodes.slice(1)) ui.theme(x, s.colors, x === plate ? { surface: "#121212", edge: "#242424" } : null);
    paintPage();
    const old = $("preview").querySelector(":scope > .fcs-host");
    if (old) { // плашку лишаємо ту саму, щоб переворот не обірвався
      old.shadowRoot.querySelector(".strip").replaceWith(plate.shadowRoot.querySelector(".strip"));
      old.style.cssText = plate.style.cssText;
      nodes[1] = old;
    }
    $("preview").replaceChildren(...nodes);
  }

  // Сторінка налаштувань носить ті самі кольори.
  function paintPage() {
    const root = document.documentElement.style;
    for (const [k, v] of Object.entries(s.colors)) if (k !== "tint") root.setProperty("--" + k, v);
    const own = ui.surface(s.colors.tint);
    for (const k of ["surface", "edge"]) own ? root.setProperty("--" + k, own[k]) : root.removeProperty("--" + k);
  }

  // Поля вибору кольору створюємо один раз: якщо їх перемалювати, відкрита палітра закриється.
  const pickers = Object.fromEntries(Object.keys(s.colors).map((k) => {
    const input = h("input", { type: "color", "data-key": "color:" + k });
    const text = h("span");
    input.oninput = () => ((s.colors = { ...s.colors, [k]: input.value }), preview()); // показуємо одразу, а зберігаємо, коли вибір завершено
    input.onchange = () => save();
    $("pickers").append(h("label", {}, input, text));
    return [k, { input, text }];
  }));

  function draw() {
    const t = T[s.language];
    const focused = document.activeElement?.dataset.key; // списки малюються заново, фокус повертаємо самі
    document.documentElement.lang = s.language;
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t[el.dataset.t]));
    $("language").ariaLabel = t.language;
    for (const b of $("language").children) b.setAttribute("aria-pressed", String(b.dataset.lang === s.language));
    $("sample").value = String(s.sample);
    if (!s.flip) side = "metrics";
    preview();
    $("legend").replaceChildren(...Object.entries(t.tones).map(([tone, word]) => h("b", { class: tone }, word)));

    const { THEMES } = FCS.settings;
    $("themes").replaceChildren(...Object.entries(THEMES).map(([name, colors]) => {
      const dots = ["tint", "accent", "top"].map((k) => {
        const dot = h("i");
        dot.style.background = colors[k] || "#121212";
        return dot;
      });
      const b = h("button", { "aria-pressed": String(JSON.stringify(colors) === JSON.stringify(s.colors)), "data-key": "theme:" + name }, h("span", { class: "row", style: "gap: 0", "aria-hidden": "true" }, dots), t.themes[name]);
      b.onclick = () => ((s.colors = { ...colors }), save());
      return b;
    }));
    for (const [k, { input, text }] of Object.entries(pickers)) {
      input.value = s.colors[k] || "#121212";
      text.textContent = t.tones[k] ? t.tones[k][0].toUpperCase() + t.tones[k].slice(1) : t[k];
    }

    $("modes").replaceChildren(...Object.keys(PRESETS).map((name) => {
      const same = (a, b) => [...a].sort().join() === [...b].sort().join();
      const on = same(s.metrics, PRESETS[name]) && same(s.back, FCS.backOf(PRESETS[name]));
      const b = h("button", { "aria-pressed": String(on), "data-key": "mode:" + name }, h("b", {}, t[name]), h("small", {}, t[name + "Hint"]));
      b.onclick = () => replace({ ...s, metrics: [...PRESETS[name], ...s.metrics.filter((x) => ["leetify", "cswatch"].includes(metricById[x].group))], back: FCS.backOf(PRESETS[name]) }, t.modeDone);
      return b;
    }));
    $("sides").hidden = !s.flip;
    $("sides").replaceChildren(...["metrics", "back"].map((x) => {
      const b = h("button", { "aria-pressed": String(side === x), "data-key": "side:" + x }, x === "back" ? t.back : t.front);
      b.onclick = () => side !== x && ((side = x), draw());
      return b;
    }));
    $("groups").replaceChildren(...["form", ...s.groups].filter((g) => s[g] !== false).map(group));

    const flags = ["flags", "roles", "today", "mapHover", "winChance", "banChance", "links", "flip", ...(s.flip ? ["backMaps"] : []), ...(FCS.activePartner(null) ? ["promo"] : [])];
    $("toggles").replaceChildren(
      toggle(t.formLast, s.metrics.includes("formLast"), (on) => (s.metrics = on ? [...s.metrics, "formLast"] : s.metrics.filter((x) => x !== "formLast"))),
      ...flags.map((key) => toggle(t[key], s[key], (on) => (s[key] = on))));
    $("leetify").checked = s.leetify;
    $("cswatch").checked = s.cswatch;

    if (focused && document.activeElement?.dataset.key !== focused) {
      const same = document.querySelector(`[data-key="${CSS.escape(focused)}"]`);
      (same?.disabled ? same.parentElement.querySelector("button:not(:disabled)") : same)?.focus();
    }
  }

  for (const b of $("language").children) b.onclick = () => ((s.language = b.dataset.lang), save().then(status));
  $("sample").onchange = (e) => ((s.sample = Number(e.target.value)), save());
  for (const key of ["leetify", "cswatch"])
    $(key).onchange = async (e) => {
      // Доступ до сайту просимо лише тоді, коли функцію вмикають. Її показники з'являються і зникають разом із нею.
      s[key] = e.target.checked && (await chrome.permissions.request({ origins: [ORIGINS[key]], ...consent }));
      if (s[key]) s.metrics = [...s.metrics, ...METRICS.filter((m) => m.group === key).map((m) => m.id)];
      save();
    };

  $("export").onclick = () => {
    const url = URL.createObjectURL(new Blob([FCS.settings.pack(s)], { type: "application/json" }));
    h("a", { href: url, download: "headsup-settings.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const t = T[s.language];
    const next = file.size < 100e3 ? FCS.settings.unpack(await file.text()) : null;
    e.target.value = ""; // щоб той самий файл можна було вибрати ще раз
    if (!next) return notice(t.badFile);
    let off = false;
    for (const key of Object.keys(ORIGINS))
      if (next[key] && !(await chrome.permissions.contains({ origins: [ORIGINS[key]] }))) {
        next[key] = false;
        off = true;
      }
    replace(next, off ? t.importedOff : t.imported);
  };
  $("reset").onclick = () => replace(FCS.settings.DEFAULTS, T[s.language].resetDone);

  for (const key of ["site", "author", "ukraine"]) {
    $(key).hidden = !LINKS[key];
    if (LINKS[key]) $(key).href = LINKS[key];
  }
  $("version").textContent = chrome.runtime.getManifest().version;

  async function status() {
    const t = T[s.language];
    const { leetifyKey, predictions = {} } = await chrome.storage.local.get(["leetifyKey", "predictions"]);
    $("keyStatus").textContent = leetifyKey ? t.hasKey : t.noKey;
    const b = core.brier(Object.values(predictions));
    $("accuracy").textContent = b.count ? t.log(b) : t.noLog;
  }
  $("saveKey").onclick = async () => {
    const key = $("leetifyKey").value.trim();
    if (key) await chrome.storage.local.set({ leetifyKey: key });
    else await chrome.storage.local.remove("leetifyKey");
    $("leetifyKey").value = "";
    $("keyStatus").textContent = key ? T[s.language].saved : T[s.language].cleared;
  };

  ui.tips(document);
  draw();
  status();
})();
