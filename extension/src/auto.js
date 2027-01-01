// Автоматизація: приймає матч і запрошення в групу, банить карти й сервери, підключає до сервера.
// Кожну дію вмикає сам користувач у налаштуваннях, а перед дією є відлік із кнопкою «Скасувати».
// Кнопки натискаємо ті самі, що й людина. Запити до FACEIT тут лише читають: хто запросив, чи зараховано прийняття.
(function (root) {
  "use strict";
  const FCS = root.FCS;
  const { api, core, ui, WORDS } = FCS;
  const { h } = ui;

  const VERIFY = 2500; // за скільки перевіряємо, чи спрацювала кнопка
  const PATIENCE = 8000; // скільки чекаємо на шанси карт, перш ніж банити за списком
  const CONNECT_DELAY = 10; // секунд до підключення
  const CONNECT_LINK = "faceitac://connect/"; // те саме посилання, що й у кнопки FACEIT

  let s = null; // налаштування
  let room = null; // відкрита кімната: { id, mine, status, server, pool, win(карта) }
  let wake = () => {}; // просить content.js перевірити адресу сторінки й стан матчу
  const t = () => FCS.TEXT[s.language].auto;

  // ---------- Час ----------

  // У прихованій вкладці Chrome запускає вкладені таймери раз на хвилину, а на матч є 30 секунд.
  // Таймер, поставлений з повідомлення, вкладеним не вважається.
  function later(fn, ms) {
    const timer = { stopped: false };
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      if (!timer.stopped) setTimeout(() => timer.stopped || fn(), ms);
    };
    port2.postMessage(0);
    return timer;
  }
  const sleep = (ms) => new Promise((r) => later(r, ms));
  // Відповідь або null, якщо FACEIT відмовив чи думає задовго.
  const quick = (promise) => Promise.race([promise.catch(() => null), sleep(4000).then(() => null)]);

  // ---------- Вікна HeadsUp ----------

  const CSS = `
    :host { all: initial; position: fixed; top: 72px; left: 50%; transform: translateX(-50%); z-index: 2147483001; display: grid; gap: 8px; width: 340px; max-width: calc(100vw - 24px); pointer-events: auto; }
    * { box-sizing: border-box; }
    .card { position: relative; overflow: hidden; padding: 12px 14px 14px; background: #1b1b1b; border: 1px solid #4a4a4a; border-left: 3px solid var(--accent); border-radius: 8px; box-shadow: 0 8px 28px #000c; color: #f2f2f2; font: 12px/1.4 "Segoe UI", Roboto, Arial, sans-serif; }
    .card.bad { border-color: #ff5c5c; } b { display: block; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; } p { margin: 2px 0 0; color: #b8b8b8; }
    .row { display: flex; gap: 8px; margin-top: 10px; }
    button { flex: 1; min-height: 32px; padding: 5px 12px; border: 1px solid #4a4a4a; border-radius: 6px; background: #2a2a2a; color: #f2f2f2; font: inherit; font-weight: 600; cursor: pointer; } button:hover { border-color: #8a8a8a; }
    button.main { background: var(--accent); border-color: var(--accent); color: #141414; } button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
    i { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--accent); transform-origin: left; animation: run linear forwards; }
    @keyframes run { to { transform: scaleX(0); } }
  `;
  let box = null;
  const cards = new Map(); // ключ -> елемент

  function show(key, { title, text, tone, seconds, buttons }) {
    close(key);
    if (!box) {
      box = document.createElement("div");
      box.className = "fcs-auto";
      box.attachShadow({ mode: "open" }).append(h("style", {}, CSS));
      // Клік по нашому вікну не має закрити вікно FACEIT під ним.
      for (const type of ["pointerdown", "mousedown", "click", "keydown"]) box.addEventListener(type, (e) => e.stopPropagation());
    }
    // Поза body: коли відкрите вікно FACEIT, решта body може не приймати кліків.
    if (!box.isConnected) document.documentElement.append(box);
    box.style.setProperty("--accent", s.colors.accent);
    const el = h("div", { class: "card " + (tone || ""), role: tone === "bad" ? "alert" : "status" }, h("b", {}, title), text ? h("p", {}, text) : null,
      h("div", { class: "row" }, buttons.filter(Boolean).map(([label, fn, main]) => {
        const b = h("button", { type: "button", class: main ? "main" : "" }, label);
        b.onclick = fn;
        return b;
      })));
    if (seconds) {
      const bar = h("i", { "aria-hidden": "true" });
      bar.style.animationDuration = seconds + "s";
      el.append(bar);
    }
    box.shadowRoot.append(el);
    cards.set(key, el);
    return el;
  }

  function close(key) {
    cards.get(key)?.remove();
    cards.delete(key);
    if (!cards.size) box?.remove();
  }

  function info(key, title, text) {
    const el = show(key, { title, text, buttons: [[t().close, () => close(key)]] });
    later(() => cards.get(key) === el && close(key), 5000);
  }

  // Щось пішло не так, а часу мало: звук, назва вкладки й червоне вікно, яке саме не зникає.
  function alarm(title, text) {
    const mark = "⚠ " + title;
    const before = document.title;
    const restore = () => {
      if (document.title === mark) document.title = before;
    };
    document.title = mark;
    if (document.hidden) document.addEventListener("visibilitychange", restore, { once: true });
    else later(restore, 10000);
    const sound = beep();
    show("alarm", { title, text, tone: "bad", buttons: [[t().close, () => (close("alarm"), sound?.close())]] });
  }

  function beep() {
    try {
      const audio = new AudioContext();
      for (let i = 0; i < 12; i += 1) {
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        volume.gain.value = 0.2;
        tone.frequency.value = i % 2 ? 660 : 880;
        tone.connect(volume).connect(audio.destination);
        tone.start(audio.currentTime + i * 0.5);
        tone.stop(audio.currentTime + i * 0.5 + 0.25);
      }
      return audio;
    } catch {
      return null; // без звуку лишаються вікно і назва вкладки
    }
  }

  // ---------- Відлік ----------

  const pending = new Map(); // ключ -> { timer, cancel }
  const cancelled = new Map(); // ключ -> коли скасовано, у цій вкладці чи в іншій

  function stop(key) {
    const job = pending.get(key);
    if (!job) return;
    job.timer.stopped = true;
    pending.delete(key);
    close(key);
  }

  // go виконується один раз: після відліку або від кнопки now. Ключ однаковий у всіх вкладках, тож скасування діє в усіх.
  function countdown(key, { title, text, now, seconds = s.autoDelay, go, cancel }) {
    if (Date.now() - cancelled.get(key) < 30000) return cancel(); // скасовано в іншій вкладці, поки ця дізнавалася
    const run = () => {
      stop(key);
      go();
    };
    pending.set(key, { timer: later(run, seconds * 1000), cancel });
    show(key, {
      title, text, seconds,
      buttons: [[t().cancel, () => {
        onCancelled({ key, t: Date.now() });
        chrome.storage.local.set({ autoCancel: { key, t: Date.now() } });
      }], now && [now, run, true]],
    });
  }

  function onCancelled({ key, t: at }) {
    cancelled.set(key, at);
    const job = pending.get(key);
    if (!job) return;
    stop(key);
    job.cancel();
  }

  // ---------- Кнопки FACEIT ----------

  const word = (el) => el.textContent.trim().toLowerCase();
  const says = (el, key) => WORDS[key].includes(word(el));
  const buttonsIn = (el) => [...el.querySelectorAll("button, [role=button]")];
  const live = (b) => !b.disabled && b.getAttribute("aria-disabled") !== "true" && b.getClientRects().length > 0;
  const accepts = (b) => says(b, "accept") || says(b, "acceptInvite");
  const acceptButtons = () => buttonsIn(document).filter((b) => accepts(b) && live(b));

  // Блоки навколо кнопки, від найменшого, у межах її вікна.
  function* around(b) {
    let el = b.parentElement;
    for (let i = 0; el && el !== document.body && i < 10; i += 1) {
      yield el;
      if (el.matches('[role="dialog"]')) return;
      el = el.parentElement;
    }
  }
  const declines = (el) => buttonsIn(el).some((x) => says(x, "decline"));

  // ---------- Прийняття матчу ----------

  const match = { phase: "idle", gone: 0 }; // idle, wait (відлік), busy (натиснуто), over (вирішено)
  let asked = new WeakSet(); // кнопки, про які вже питали FACEIT
  const trusted = new WeakSet(); // кнопки, які він підтвердив

  // Кнопки «Прийняти» без «Відхилити» поруч, на відміну від запрошень.
  // sure: це точно матч, бо вікно має його заголовок або FACEIT підтвердив.
  const matchButtons = (buttons = acceptButtons()) =>
    buttons.filter((b) => says(b, "accept") && ![...around(b)].some(declines)).map((button) => {
      const dialog = button.closest('[role="dialog"]');
      const text = dialog?.textContent.toLowerCase() || "";
      return { button, dialog, sure: trusted.has(button) || WORDS.matchReady.some((x) => text.includes(x)) };
    });
  const matchButton = (buttons) => matchButtons(buttons).find((x) => x.sure)?.button;

  // Матч, який чекає на прийняття.
  const waiting = async () => (await quick(api.active()))?.find((x) => x.state === "CHECK_IN") || null;

  function checkMatch(buttons) {
    const here = matchButton(buttons);
    if (match.gone && Date.now() - match.gone > 3000 && match.phase === "over") match.phase = "idle"; // кнопки давно немає, тож далі буде інший матч
    match.gone = here ? 0 : match.gone || Date.now();
    if (!here) {
      if (match.phase === "wait") {
        stop("match"); // прийняли самі або в іншій вкладці
        match.phase = "idle";
      }
      return checkUnknown(buttons);
    }
    if (match.phase !== "idle") return;
    match.phase = "wait";
    countdown("match", { title: t().match, go: acceptMatch, cancel: () => (match.phase = "over") });
  }

  async function acceptMatch() {
    match.phase = "busy";
    let done = false;
    for (let attempt = 0; attempt < 2 && !done; attempt += 1) {
      matchButton()?.click();
      await sleep(VERIFY);
      done = await accepted();
    }
    match.phase = "over";
    if (done) info("match", t().accepted);
    else alarm(t().acceptFailed, t().acceptYourself);
  }

  // Точно знає лише FACEIT. Якщо він не відповів, віримо сторінці: після прийняття кнопка зникає.
  async function accepted() {
    const matches = await quick(api.active());
    const open = matches?.find((x) => x.state === "CHECK_IN");
    const answer = open ? await quick(api.checkedIn(open.id)) : matches?.length ? true : null;
    return answer ?? !matchButton();
  }

  // З'явилося незнайоме вікно або кнопка «Прийняти» поза вікном: питаємо FACEIT, чи це матч.
  async function checkUnknown(buttons) {
    const inDialog = (x) => x.dialog;
    const found = matchButtons(buttons);
    const candidates = found.some(inDialog) ? found.filter(inDialog) : found;
    const fresh = [...candidates.map((x) => x.button), ...document.querySelectorAll('[role="dialog"]')].filter((x) => !asked.has(x));
    if (!fresh.length || match.phase !== "idle") return;
    fresh.forEach((x) => asked.add(x));
    const open = await waiting();
    if (!open) return;
    if (candidates.length === 1) {
      trusted.add(candidates[0].button);
      return schedule();
    }
    // Матч чекає, а кнопки не впізнати: FACEIT щось змінив. Кличемо людину, поки є час.
    await sleep(1500);
    if ((await quick(api.checkedIn(open.id))) !== false || match.phase !== "idle" || matchButton()) return;
    match.phase = "over";
    alarm(t().acceptFailed, t().acceptYourself);
  }

  // ---------- Запрошення в групу ----------

  const invites = new Map(); // id групи -> нік того, хто запросив

  // Чи згадано нік у тексті блока окремим словом.
  function mentions(el, nickname) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.nodeValue;
      const at = text.indexOf(nickname);
      if (at >= 0 && !/[\w-]/.test((text[at - 1] || "") + (text[at + nickname.length] || ""))) return true;
    }
    return false;
  }

  // Кнопка саме цього запрошення: у її блоці є нік, «Відхилити» і немає інших «Прийняти».
  const inviteButton = (nickname, buttons = acceptButtons()) =>
    buttons.find((b) => [...around(b)].some((el) => buttonsIn(el).filter(accepts).length === 1 && declines(el) && mentions(el, nickname)));

  async function checkInvites(buttons) {
    for (const [id, nickname] of invites) {
      if (inviteButton(nickname, buttons)) continue;
      invites.delete(id); // прийнято, відхилено або час минув
      stop("invite:" + id);
    }
    const fresh = buttons.filter((b) => !asked.has(b) && [...around(b)].some(declines));
    if (!fresh.length) return;
    fresh.forEach((b) => asked.add(b));
    for (const { id, from } of (await quick(api.invites())) || []) {
      if (invites.has(id) || !inviteButton(from.nickname)) continue;
      invites.set(id, from.nickname);
      if (!(await welcome(from.id)) || !invites.has(id)) continue;
      countdown("invite:" + id, { title: t().invite(from.nickname), go: () => inviteButton(from.nickname)?.click(), cancel: () => {} });
    }
  }

  // Приймаємо, лише якщо все перевірено: це той, від кого дозволено, ти не в матчі й не в іншій групі.
  async function welcome(playerId) {
    const [known, matches, party] = await Promise.all([
      s.autoInvite === "all" || quick(api.isFriend(playerId)), quick(api.active()), quick(api.inParty()),
    ]);
    return known === true && matches?.length === 0 && party === false;
  }

  // ---------- Вето ----------

  const veto = { turn: "", since: 0, busy: false };

  // Рядки вето, за які зараз можна голосувати. FACEIT показує в них кнопку лише тому, чия черга.
  function vetoRows() {
    return [...document.querySelectorAll('[data-testid="matchPreference"]')].flatMap((row) => {
      const button = buttonsIn(row).find((b) => live(b) && (says(b, "ban") || says(b, "pick")));
      if (!button) return [];
      const copy = row.cloneNode(true);
      buttonsIn(copy).forEach((x) => x.remove());
      const name = copy.textContent.trim();
      const map = room.pool.find((m) => m.name.toLowerCase() === name.toLowerCase());
      return [{ button, name, id: map?.name || FCS.settings.serverId(name), mapId: map?.id, picking: says(button, "pick") }];
    });
  }

  // Що вибрати: { id, name, why }. null: вирішує користувач. undefined: ще рахуємо шанси.
  function choose(rows) {
    const { picking } = rows[0];
    const servers = !rows[0].mapId;
    if (rows.some((x) => !x.mapId !== servers || x.picking !== picking)) return null;
    const pick = (id, why) => (id ? { id, name: rows.find((x) => x.id === id).name, why } : null);
    if (servers) return s.autoServers ? pick(core.vetoChoice(rows.map((x) => x.id), s.serverOrder, picking), t().byList) : null;
    if (s.autoMaps === "off") return null;
    if (s.autoMaps === "chance") {
      const rated = rows.map((x) => ({ id: x.id, win: room.win(x.mapId) }));
      if (rated.every((x) => x.win !== null)) {
        const best = rated.reduce((a, b) => (picking ? b.win > a.win : b.win < a.win) ? b : a);
        return pick(best.id, t().byChance(FCS.format.pct(best.win)));
      }
      if (Date.now() - veto.since < PATIENCE) return undefined;
    }
    return pick(core.vetoChoice(rows.map((x) => x.id).filter((x) => s.mapOrder.includes(x)), s.mapOrder, picking), t().byList);
  }

  function checkVeto() {
    if (!room?.mine || (s.autoMaps === "off" && !s.autoServers)) return;
    const key = "veto:" + room.id;
    const rows = vetoRows();
    const turn = rows.map((x) => x.id).join();
    if (turn !== veto.turn) {
      Object.assign(veto, { turn, since: Date.now() });
      stop(key); // черга минула, або користувач проголосував сам
    }
    if (!rows.length || veto.busy || cancelled.has(key) || pending.has(key)) return; // після скасування користувач банить сам до кінця матчу
    const choice = choose(rows);
    if (choice === undefined) later(schedule, 1000);
    if (!choice) return;
    const { picking } = rows[0];
    countdown(key, {
      title: picking ? t().pick(choice.name) : t().ban(choice.name), text: `${choice.why}. ${t().vetoNote}`,
      go: () => vote(choice.id), cancel: () => {},
    });
  }

  async function vote(id) {
    const current = room;
    const row = () => (room && room.id === current.id ? vetoRows().find((x) => x.id === id) : null);
    veto.busy = true;
    for (let attempt = 0; attempt < 2 && row(); attempt += 1) {
      row().button.click();
      await sleep(VERIFY);
    }
    veto.busy = false;
    if (!row()) return schedule();
    cancelled.set("veto:" + current.id, Date.now());
    alarm(t().vetoFailed, t().vetoYourself);
  }

  // ---------- Підключення ----------

  let connecting = null; // матч, про який уже подбали

  // Кожен матч підключаємо один раз, скільки б не було вкладок і оновлень сторінки. true: ми перші.
  const claim = (id) => navigator.locks.request("headsup-connect", async () => {
    const { connected = {} } = await chrome.storage.local.get("connected");
    if (connected[id]) return false;
    const recent = Object.entries({ ...connected, [id]: Date.now() }).sort((a, b) => b[1] - a[1]).slice(0, 20);
    await chrome.storage.local.set({ connected: Object.fromEntries(recent) });
    return true;
  });

  async function checkConnect() {
    if (!s.autoConnect || !room?.mine || room.status !== "READY" || !room.server || connecting === room.id) return;
    const { id, server } = room;
    connecting = id;
    if ((await chrome.storage.local.get("connected")).connected?.[id]) return;
    countdown("connect:" + id, {
      title: t().connect, text: t().connectNote, now: t().connectNow, seconds: CONNECT_DELAY,
      go: async () => (await claim(id)) && api.launch(CONNECT_LINK + server),
      cancel: () => claim(id),
    });
  }

  // ---------- Запуск ----------

  const quiet = (promise) => promise?.catch?.(() => {}); // збій тут не має ламати решту
  let timer = null;
  let last = 0;

  function scan() {
    last = Date.now();
    if (timer) timer.stopped = true;
    timer = null;
    if (!FCS.settings.automated(s)) return;
    wake();
    const buttons = acceptButtons();
    if (s.autoAccept) quiet(checkMatch(buttons));
    if (s.autoInvite !== "off") quiet(checkInvites(buttons));
    checkVeto();
    quiet(checkConnect());
  }

  // Сторінка змінилася. Прихована вкладка таймерам не довіряє, тому там перевіряємо одразу.
  function schedule() {
    if (document.hidden && Date.now() - last > 500) scan();
    else timer ||= later(scan, 200);
  }
  const observer = new MutationObserver(schedule);

  function update(settings) {
    s = settings;
    observer.disconnect();
    for (const key of [...pending.keys()]) stop(key); // те, що лишилося ввімкненим, відлік почне знову
    Object.assign(match, { phase: match.phase === "wait" ? "idle" : match.phase });
    connecting = null;
    invites.clear();
    asked = new WeakSet();
    if (!FCS.settings.automated(s)) return;
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "aria-disabled"] });
    schedule();
  }

  FCS.auto = {
    update,
    start(settings, onWake) {
      wake = onWake;
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes.autoCancel?.newValue) onCancelled(changes.autoCancel.newValue);
      });
      update(settings);
      quiet(api.me()); // знадобиться одразу, щойно знайдеться матч
    },
    room(next) {
      if (room && room.id !== next?.id) stop("veto:" + room.id);
      room = next;
      schedule();
    },
  };
})(globalThis);
