"use strict";
(async () => {
  const { METRICS, PRESETS, TEXT, LINKS, metricById, ui, core } = FCS;
  const $ = (id) => document.getElementById(id);
  const h = ui.h;

  const ORIGINS = { leetify: "https://api-public.cs-prod.leetify.com/*", cswatch: "https://cswatch.gg/*" };
  const T = {
    uk: {
      auto: "Автоматизація", autoRisk: "Умови FACEIT (п. 36.1, 37.1 і 37.3) забороняють ботів, макроси та скрипти. Про покарання саме за автоприйняття нам не відомо, але й гарантії немає. Тому все тут вимкнено, доки не ввімкнеш сам. Перед кожною дією є відлік і кнопка «Скасувати».",
      autoAccept: "Приймати знайдений матч", autoAcceptHint: "Працює й тоді, коли вкладка FACEIT у фоні, але вона має бути відкрита. Якщо прийняти не вийде, HeadsUp подасть звук.",
      autoInvite: "Приймати запрошення в групу", invites: { off: "ні", friends: "лише від друзів", all: "від усіх" }, autoInviteHint: "Якщо ти вже в матчі чи в іншій групі, запрошення лишиться тобі.",
      autoMaps: "Банити карти, коли ти капітан", maps: { off: "ні", list: "за моїм списком", chance: "де шанс перемоги найменший" }, mapOrder: "Перша карта в списку – перша на бан.", mapChanceHint: "Шанс рахуємо для обох команд цього матчу. Якщо даних бракує, HeadsUp банить за списком:",
      autoServers: "Банити сервери, коли ти капітан", autoServersHint: "У звичайному пошуку матчу небажані сервери блокують у панелі серверів FACEIT ще до пошуку. Цей список діє там, де сервер обирають у кімнаті, наприклад у хабах.", serverOrder: "Перший сервер у списку – перший на бан. Решту HeadsUp не чіпає.",
      autoConnect: "Підключатися, коли сервер готовий", autoConnectHint: "Один раз за матч відкриває FACEIT Anti-Cheat, а той запускає гру. Уперше браузер спитає дозволу: постав позначку «Завжди дозволяти».",
      autoDelay: "Час на скасування", seconds: (n) => `${n} с`,
      notes: "Нотатки про гравців", together: "Скільки разів ви вже грали разом чи одне проти одного", notesTitle: "Твої нотатки", notesHint: "Щоб додати нотатку, натисни олівець у картці гравця. Вони зберігаються лише в цьому браузері й не потрапляють у файл експорту.", noNotes: "Нотаток ще немає", noteSample: "Класно комунікує, грає A на Mirage", noteDone: "Нотатку видалено", noteText: "Текст нотатки",
      language: "Мова", sample: "Скільки останніх матчів враховувати", preview: "Попередній перегляд", view: "Вигляд", chosen: "Показники",
      chosenHint: "Перетягуй рядки, щоб змінити порядок. × ховає показник, + повертає його, ⇄ переносить з іншого боку. Стрілки біля назви групи пересувають усю групу.",
      blocks: "Що показувати", services: "Додаткові джерела", saveKey: "Зберегти ключ", accuracy: "Точність прогнозів", about: "Важливо знати",
      minimum: "Простий", standard: "Стандартний", all: "Розширений", minimumHint: "Головні числа, решта на звороті", standardHint: "Ще й дуелі та гранати", allHint: "Майже все на лицьовому боці",
      front: "Лицьовий бік", back: "Зворотний бік", flip: "Клік по картці гравця перевертає її", backMaps: "Таблиця карт на зворотному боці", move: "Перенести сюди",
      up: "Вище", down: "Нижче", remove: "Сховати", add: "Показати", main: "Головні числа", none: "На цьому боці поки нічого немає",
      transfer: "Перенесення налаштувань", export: "Експорт у файл", import: "Імпорт із файлу", reset: "Скинути", transferHint: "Файл можна відкрити в іншому браузері або дати другові. Ключа Leetify в ньому немає.",
      imported: "Налаштування імпортовано.", importedOff: "Leetify і CSWatch увімкни вручну: браузер має попросити твій дозвіл.", importedAuto: "Автоматизацію з файлу не вмикаємо, вирішуй сам.", badFile: "Це не файл налаштувань HeadsUp. Нічого не змінено.",
      resetDone: "Відновлено типові налаштування", modeDone: "Вигляд змінено", undo: "Скасувати", site: "Сайт", author: "Підтримати проєкт", ukraine: "Підтримати Україну",
      tones: { bad: "слабко", low: "нижче середнього", avg: "середньо", good: "добре", top: "топ" }, colors: "Кольори", colorsHint: "Фон завжди стає темним відтінком вибраного кольору, щоб ніки було легко читати. Кольори теж потрапляють у файл експорту.",
      themes: { faceit: "Як на FACEIT", pink: "Рожева", violet: "Фіолетова", ocean: "Морська", colorblind: "Без червоного й зеленого" }, accent: "Акцент і рамка", tint: "Фон", formLast: "Останні 5 матчів стовпчиками", promo: "Реклама партнера",
      roles: "Роль гравця", flags: "Прапор країни", flagPlaces: { after: "після ніка", before: "перед ніком" }, mapHover: "Статистика гравців на карті, на яку наведено курсор", today: "Форма за сьогодні", winChance: "Шанс перемоги на картах", banChance: "Шанс бану карт", links: "Посилання на FaceitScout і Faceit Analyser",
      cswatchOn: "CSWatch: оцінка довіри до акаунта й бани", cswatchHint: "CSWatch отримає SteamID гравців кімнати. Оцінка приблизна й не доводить, що гравець – читер чи смурф.",
      leetifyOn: "Leetify: Aim, Utility, рейтинг за CT і T", leetifyHint: "Потрібен твій безкоштовний ключ Leetify. Він зберігається лише в цьому браузері. Дані є тільки про гравців, зареєстрованих у Leetify.",
      saved: "Збережено", cleared: "Ключ видалено", noKey: "Ключа ще немає", hasKey: "Ключ збережено",
      noLog: "Поки немає прогнозів із відомим результатом. Результат записується, якщо кімната матчу відкрита після його завершення.",
      log: (b) => `Матчів: ${b.count}. Похибка прогнозу HeadsUp: ${b.final.toFixed(3)}, прогнозу FACEIT: ${b.base.toFixed(3)}. Що менше, то точніше; якщо вгадувати навмання, вийде 0.250.`,
      risk: "Умови FACEIT забороняють автоматичний збір даних із сайту. Розширення запитує дані лише для відкритої кімнати, але формально це все одно може бути порушенням, і FACEIT має право обмежити акаунт.",
      privacy: "Розширення не має власного сервера, не читає твого пароля чи токена FACEIT і нікуди не надсилає статистику. З FACEIT воно не пов'язане.",
    },
    en: {
      auto: "Automation", autoRisk: "FACEIT's terms (36.1, 37.1 and 37.3) forbid bots, macros and scripts. We know of no punishment for auto-accept, but there is no guarantee either. That is why everything here is off until you turn it on. Every action starts with a countdown and a Cancel button.",
      autoAccept: "Accept a found match", autoAcceptHint: "Works while the FACEIT tab is in the background, but the tab has to stay open. If accepting fails, HeadsUp plays a sound.",
      autoInvite: "Accept party invites", invites: { off: "no", friends: "from friends only", all: "from everyone" }, autoInviteHint: "If you are already in a match or in another party, the invite is left to you.",
      autoMaps: "Ban maps when you are the captain", maps: { off: "no", list: "from my list", chance: "where our win chance is lowest" }, mapOrder: "The first map in the list is banned first.", mapChanceHint: "The chance is calculated for both teams of the match. When data is missing, HeadsUp bans from the list:",
      autoServers: "Ban servers when you are the captain", autoServersHint: "In regular matchmaking you block servers in FACEIT's own server panel before queueing. This list is for rooms where captains choose the server, for example in hubs.", serverOrder: "The first server in the list is banned first. HeadsUp leaves the rest alone.",
      autoConnect: "Connect when the server is ready", autoConnectHint: "Opens FACEIT Anti-Cheat once per match, and it starts the game. The first time, the browser asks for permission: tick “Always allow”.",
      autoDelay: "Time to cancel", seconds: (n) => `${n} s`,
      notes: "Notes about players", together: "How many times you have played together or against each other", notesTitle: "Your notes", notesHint: "To add a note, press the pencil on a player's card. Notes are stored only in this browser and are not included in the export file.", noNotes: "No notes yet", noteSample: "Great comms, plays A on Mirage", noteDone: "Note deleted", noteText: "Note text",
      language: "Language", sample: "Recent matches to use", preview: "Preview", view: "View", chosen: "Stats",
      chosenHint: "Drag rows to reorder them. × hides a stat, + brings it back, ⇄ moves it from the other side. The arrows next to a group name move the whole group.",
      blocks: "Blocks", services: "Extra sources", saveKey: "Save key", accuracy: "Prediction accuracy", about: "Good to know",
      minimum: "Simple", standard: "Standard", all: "Extended", minimumHint: "Main numbers, the rest on the back", standardHint: "Plus duels and grenades", allHint: "Almost everything on the front",
      front: "Front", back: "Back", flip: "Clicking a card flips it", backMaps: "Map table on the back", move: "Move here",
      up: "Move up", down: "Move down", remove: "Hide", add: "Show", main: "Main numbers", none: "Nothing on this side",
      transfer: "Move your settings", export: "Export to file", import: "Import from file", reset: "Reset", transferHint: "Open the file in another browser or share it with a friend. It does not contain your Leetify key.",
      imported: "Settings imported.", importedOff: "Turn on Leetify and CSWatch yourself: the browser has to ask for your permission.", importedAuto: "Automation from the file stays off, turn it on yourself.", badFile: "This is not a settings file from this extension. Nothing was changed.",
      resetDone: "Default settings restored", modeDone: "View changed", undo: "Undo", site: "Website", author: "Support the project", ukraine: "Support Ukraine",
      tones: { bad: "weak", low: "below average", avg: "average", good: "good", top: "top" }, colors: "Colours", colorsHint: "The background always becomes a dark shade of the colour you pick, so that nicknames stay readable. Colours are included in the export file.",
      themes: { faceit: "FACEIT", pink: "Pink", violet: "Violet", ocean: "Ocean", colorblind: "No red and green" }, accent: "Accent and outline", tint: "Background", formLast: "Last 5 matches as bars", promo: "Partner ad",
      roles: "Player role", flags: "Country flag", flagPlaces: { after: "after the nickname", before: "before the nickname" }, mapHover: "Hovering a map switches players to their stats on it", today: "Performance scale for today", winChance: "Map win chance", banChance: "Map ban chance", links: "Links to positions and Faceit Analyser",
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
    note: s.notes ? T[s.language].noteSample : null, together: s.together ? { mates: { matches: 3, wins: 2 } } : null,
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
  let { notes = {}, maps: newMaps = [] } = await chrome.storage.local.get(["notes", "maps"]);
  let side = "metrics"; // який бік плашки редагуємо: metrics або back
  const save = async () => {
    notice(""); // «Скасувати» стосується лише останньої зміни
    s = FCS.settings.clean(s);
    draw();
    await FCS.settings.save(s);
  };

  // Повідомлення внизу. Якщо передано попередні налаштування або дію back, зміну можна скасувати.
  function notice(text, previous, back = previous && (() => ((s = previous), save()))) {
    const undo = back && h("button", {}, T[s.language].undo);
    if (undo) undo.onclick = () => (notice(""), back());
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

  // ---------- Автоматизація ----------

  function choice(key, options, text) {
    const x = h("select", { "data-key": "select:" + key, "aria-label": text }, options.map(([value, label]) => h("option", { value }, label)));
    x.value = String(s[key]);
    x.onchange = () => ((s[key] = typeof s[key] === "number" ? Number(x.value) : x.value), save());
    return x;
  }
  const select = (key, options, text) => h("label", {}, h("span", {}, text), choice(key, options, text));

  // Черга на бан: зверху те, що банити першим. rest: чого в черзі ще немає, з'являється кнопками «+».
  function order(key, ids, name, hint, rest) {
    const t = T[s.language];
    const set = (next) => ((s[key] = next), save());
    const list = h("ul", {}, ids.map((id, i) => {
      const named = (word) => `${word}: ${name(id)}`;
      return h("li", { draggable: "true", "data-id": id }, h("b", {}, name(id)),
        small(`up:${key}:${id}`, "↑", named(t.up), i === 0, () => set(swap(ids, i, i - 1))),
        small(`down:${key}:${id}`, "↓", named(t.down), i === ids.length - 1, () => set(swap(ids, i, i + 1))),
        rest ? small(`hide:${key}:${id}`, "×", named(t.remove), false, () => set(ids.filter((x) => x !== id))) : null);
    }));
    sortable(list, set);
    return h("div", { class: "order", "data-order": key }, h("p", { class: "hint" }, hint), list,
      rest ? h("div", { class: "more" }, rest.map((id) => {
        const b = h("button", { "aria-label": `${t.add}: ${name(id)}`, "data-key": `show:${key}:${id}` }, "+ " + name(id));
        b.onclick = () => set([...ids, id]);
        return b;
      })) : null);
  }

  function automation() {
    const t = T[s.language];
    const { SERVERS, serverName, automated } = FCS.settings;
    const hint = (text) => h("p", { class: "hint" }, text);
    const maps = [...s.mapOrder, ...newMaps.filter((x) => !s.mapOrder.includes(x))];
    $("autoRows").replaceChildren(...[
      toggle(t.autoAccept, s.autoAccept, (on) => (s.autoAccept = on)), hint(t.autoAcceptHint),
      select("autoInvite", Object.entries(t.invites), t.autoInvite), s.autoInvite !== "off" && hint(t.autoInviteHint),
      select("autoMaps", Object.entries(t.maps), t.autoMaps),
      s.autoMaps !== "off" && order("mapOrder", maps, (x) => x, s.autoMaps === "chance" ? t.mapChanceHint : t.mapOrder),
      toggle(t.autoServers, s.autoServers, (on) => (s.autoServers = on)), hint(t.autoServersHint),
      s.autoServers && order("serverOrder", s.serverOrder, (x) => serverName(x, s.language), t.serverOrder, Object.keys(SERVERS).filter((x) => !s.serverOrder.includes(x))),
      toggle(t.autoConnect, s.autoConnect, (on) => (s.autoConnect = on)), hint(t.autoConnectHint),
      automated(s) && select("autoDelay", [1, 3, 5, 10].map((n) => [n, t.seconds(n)]), t.autoDelay),
    ].filter(Boolean));
  }

  // ---------- Нотатки ----------

  const setNotes = async (next) => {
    notes = next;
    await chrome.storage.local.set({ notes });
    drawNotes();
  };
  function drawNotes() {
    const t = T[s.language];
    const rows = Object.entries(notes).sort((a, b) => b[1].t - a[1].t).map(([id, note]) => {
      const field = h("input", { value: note.text, maxlength: ui.NOTE_SIZE, "aria-label": `${t.noteText}: ${note.nick}`, "data-key": "note:" + id });
      const remove = () => {
        const { [id]: _, ...rest } = notes;
        setNotes(rest);
        notice(t.noteDone, null, () => setNotes({ ...notes, [id]: note }));
      };
      field.onchange = () => (field.value.trim() ? setNotes({ ...notes, [id]: { ...note, text: field.value.trim() } }) : remove());
      return h("li", {}, h("b", { title: note.nick }, note.nick), field, small("drop:" + id, "×", `${t.remove}: ${note.nick}`, false, remove));
    });
    $("notes").replaceChildren(...(rows.length ? rows : [h("p", { class: "hint" }, t.noNotes)]));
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
    const nick = h("span", {}, "player");
    if (s.flags) {
      const flag = ui.host("flag");
      ui.paint(flag, ui.flag("ua", s.language));
      ui.placeFlag(nick, flag, s.flagPlace);
    }
    const nodes = [h("div", { class: "card" }, h("i"), nick, h("span", {}, "2140")), plate, map];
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
    automation();
    drawNotes();
    $("groups").replaceChildren(...["form", ...s.groups].filter((g) => s[g] !== false).map(group));

    const flags = ["flags", "roles", "together", "notes", "today", "mapHover", "winChance", "banChance", "links", "flip", ...(s.flip ? ["backMaps"] : []), ...(FCS.activePartner(null) ? ["promo"] : [])];
    $("toggles").replaceChildren(
      toggle(t.formLast, s.metrics.includes("formLast"), (on) => (s.metrics = on ? [...s.metrics, "formLast"] : s.metrics.filter((x) => x !== "formLast"))),
      ...flags.map((key) => {
        const box = toggle(t[key], s[key], (on) => (s[key] = on));
        return key === "flags" && s.flags ? h("div", { class: "row" }, box, choice("flagPlace", Object.entries(t.flagPlaces), t.flags)) : box;
      }));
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
    const { AUTO } = FCS.settings;
    const extra = AUTO.some((key) => next[key] !== s[key]);
    for (const key of AUTO) next[key] = s[key];
    replace(next, [t.imported, off && t.importedOff, extra && t.importedAuto].filter(Boolean).join(" "));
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

  // Нотатки могли додати в матч-румі, поки ця сторінка відкрита.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.notes) return;
    notes = changes.notes.newValue || {};
    drawNotes();
  });
  ui.tips(document);
  draw();
  status();
})();
