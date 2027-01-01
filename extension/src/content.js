// Зв'язує все разом: знаходить матч-рум, завантажує дані, вставляє блоки на сторінку.
(function (root) {
  "use strict";
  const FCS = root.FCS;
  const { api, core, ui, auto } = FCS;

  const ROOM = /\/cs2\/room\/(1-[0-9a-f-]{36})(?:[/?#]|$)/i;
  const LIVE = 5000; // під час вето
  const SLOW = 60000; // поки матч триває
  const ENDED = ["FINISHED", "CANCELLED", "ABORTED"];

  let settings = null;
  let room = null; // стан відкритої кімнати
  let hover = null; // { map, el } карта, на яку наведено
  let hoverTimer = null;
  let panel = null;
  let hiddenPromo = null; // id реклами, яку користувач сховав
  let notes = {}; // нотатки користувача: id гравця -> { nick, text, t }
  let areas = []; // частини сторінки, у яких ми малюємо
  let pruned = false;
  const hovered = new WeakMap(); // картка карти -> id карти

  // ---------- Пошук елементів ----------

  // Класи на FACEIT змінюються з кожною збіркою, тому шукаємо за видимим текстом.
  // Повертає для кожної назви елемент із самим текстом (leaves) і найбільший блок, у якому є лише вона (blocks).
  function blocksByText(container, names) {
    const wanted = new Map(names.map((n) => [n.toLowerCase(), n]));
    const hits = new Map();
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const name = wanted.get(walker.currentNode.nodeValue.trim().toLowerCase());
      if (name && !hits.has(name)) hits.set(name, walker.currentNode.parentElement);
    }
    const blocks = new Map();
    for (const [name, leaf] of hits) {
      let el = leaf;
      while (el.parentElement && el.parentElement !== container) {
        const up = el.parentElement;
        if ([...hits].some(([other, node]) => other !== name && up.contains(node))) break;
        el = up;
      }
      blocks.set(name, el);
    }
    return { leaves: hits, blocks };
  }

  function mapBlocks(container, pool) {
    const blocks = new Map();
    const tagged = [...container.querySelectorAll('[data-testid="matchPreference"]')];
    for (const map of pool) {
      const el = tagged.find((x) => x.textContent.trim().toLowerCase() === map.name.toLowerCase());
      if (el) blocks.set(map.name, el);
    }
    if (blocks.size || pool.length < 2) return blocks;
    return blocksByText(container, pool.map((m) => m.name)).blocks;
  }

  // Блок із цим ключем одразу після елемента або, якщо side = "before", перед ним.
  function attach(el, key, side = "after") {
    let host = side === "after" ? el.nextElementSibling : el.previousElementSibling;
    if (!(host?.classList.contains("fcs-host") && host.dataset.fcs === key)) {
      host = ui.host(key);
      el[side](host);
    }
    return host;
  }

  // Картка гравця на FACEIT: перший широкий непрозорий елемент у його блоці.
  function findCard(block) {
    return [block, ...block.querySelectorAll("*")].find(
      (x) => x.offsetWidth >= block.offsetWidth * 0.8 && getComputedStyle(x).backgroundColor !== "rgba(0, 0, 0, 0)"
    );
  }

  // Плашка продовжує картку гравця: той самий фон і рамка, без щілини.
  // remeasure = false: сторінка не змінювалася, відступи ті самі.
  function join(pairs, remeasure) {
    const fresh = [];
    for (const [block, host] of pairs) {
      if (host.fcsCard?.isConnected) continue;
      const card = (host.fcsCard = findCard(block));
      if (!card) continue;
      const css = getComputedStyle(card);
      host.fcsNatural = { surface: css.backgroundColor, edge: css.borderLeftColor };
      host.fcsAvatar = [...card.querySelectorAll("*")].find((x) => {
        const c = getComputedStyle(x);
        return c.position === "absolute" && c.backgroundColor === css.backgroundColor;
      });
      host.dataset.joined = ""; // до замірів: від цього залежать відступи самої плашки
      fresh.push(host);
    }
    const hosts = pairs.map(([, host]) => host).filter((x) => x.fcsCard);
    // Спершу всі заміри, потім усі зміни, щоб сторінка перерахувалася один раз.
    const moves = (remeasure ? hosts : fresh).map((host) => {
      const margin = parseFloat(host.style.marginTop) || 0;
      const gap = host.getBoundingClientRect().top - host.fcsCard.getBoundingClientRect().bottom;
      return { host, margin, natural: gap - margin };
    });
    for (const { host, margin, natural } of moves) {
      const joined = Math.abs(natural) <= 60; // інакше верстка незнайома, плашка лишається окремою
      host.toggleAttribute("data-joined", joined);
      const wanted = joined ? -natural - 1 : 0;
      if (Math.abs(wanted - margin) > 0.5) host.style.marginTop = wanted + "px";
    }
    for (const host of hosts) {
      if (!host.hasAttribute("data-joined")) continue;
      const { style } = host.fcsCard;
      const { accent, tint } = settings.colors;
      const own = ui.surface(tint);
      ui.theme(host, settings.colors, host.fcsNatural);
      for (const x of [host.fcsCard, host.fcsAvatar]) if (x) x.style.backgroundColor = own?.surface || "";
      if (host.fcsAvatar) host.fcsAvatar.style.borderColor = own?.edge || "";
      style.transition = "border-color .2s"; // разом із рамкою плашки
      style.borderColor = hover ? accent : own?.edge || "";
      style.borderBottomColor = "transparent";
      style.borderBottomLeftRadius = style.borderBottomRightRadius = "0";
    }
  }

  // Повертаємо картці FACEIT її власний вигляд.
  function release(host) {
    for (const x of [host.fcsCard, host.fcsAvatar])
      for (const k of ["background-color", "border-color", "transition", "border-bottom-left-radius", "border-bottom-right-radius"]) x?.style.removeProperty(k);
    host.remove();
  }

  // Перемальовуємо, лише якщо дані змінилися: інакше спостерігач за сторінкою зациклиться.
  function render(host, signature, build) {
    if (host.fcsSignature === signature) return;
    host.fcsSignature = signature;
    ui.theme(host, settings.colors, host.fcsNatural);
    const node = build();
    ui.paint(host, ...(node ? [node] : []));
  }

  // ---------- Дані ----------

  const needsImpact = () => settings.today || [...settings.metrics, ...(settings.flip ? settings.back : [])].some((id) => id === "formLast" || FCS.IMPACT_METRICS.includes(id));

  async function loadPlayer(state, player, isCaptain) {
    const entry = state.players.get(player.id);
    const jobs = [
      api.stats(player.id).then((v) => (entry.stats = v)),
      // Довша історія потрібна капітану, щоб знайти його минулі вето, і всім, щоб знайти спільні матчі.
      api.rows(player.id, settings.together || (isCaptain && settings.banChance) ? 100 : settings.sample).then((v) => (entry.rows = v)),
    ];
    if (needsImpact()) {
      entry.impactLoading = true;
      api.impact(player.id, () => state === room).then((v) => (entry.ratings = v), () => {}).then(() => {
        entry.impactLoading = false;
        touch(state);
      });
    }
    const results = await Promise.allSettled(jobs);
    const failed = results.find((r) => r.status === "rejected");
    if (failed) entry.error = failed.reason?.status || "network";
    entry.loading = false;
    touch(state);
    for (const source of ["leetify", "cswatch"]) {
      if (!settings[source] || !player.steamId) continue;
      chrome.runtime.sendMessage({ type: "lookup", source, steamId: player.steamId }).then(
        (v) => {
          entry[source] = v;
          touch(state);
        },
        () => {}
      );
    }
  }

  function touch(state) {
    if (state !== room) return;
    state.version += 1;
    if (document.hidden) redraw(); // там таймери можуть спати, а автоматизація чекає на дані
    else schedule();
  }

  const teamStats = (state, faction) => state.match[faction].players.map((p) => state.players.get(p.id)?.stats || null);
  const other = (f) => (f === "faction1" ? "faction2" : "faction1");

  function calcMaps(state) {
    const { match } = state;
    const left = match.faction1;
    const us = state.mine || "faction1";
    const a = teamStats(state, "faction1");
    const b = teamStats(state, "faction2");
    const ready = (state.ready = [...state.players.values()].every((p) => !p.loading));
    const avgElo = (t) => {
      const xs = t.players.map((p) => p.elo).filter((x) => x !== null);
      return xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : null;
    };
    const elo1 = avgElo(left);
    const elo2 = avgElo(match.faction2);
    const base = left.winProbability ?? (elo1 && elo2 ? core.eloChance(elo1, elo2) : null);

    const dropped = new Set(state.veto.filter((s) => s.status === "drop").map((s) => s.map));
    const remaining = match.pool.map((m) => m.id).filter((m) => !dropped.has(m));
    let outcome = null;
    let vetoes = 0;
    if (ready && settings.banChance && !match.picked && remaining.length > 1 && !ENDED.includes(match.status)) {
      const edge = (m) => core.mapEdge(a, b, m);
      const r1 = core.banRates(state.history.faction1, remaining, edge);
      const r2 = core.banRates(state.history.faction2, remaining, (m) => -edge(m));
      vetoes = (us === "faction1" ? r2 : r1).vetoes;
      outcome = core.vetoOutcome(remaining, dropped.size % 2 ? "faction2" : "faction1", { faction1: r1.rates, faction2: r2.rates });
    }

    state.maps = new Map(
      match.pool.map((m) => {
        // Забанені карти теж рахуємо, щоб контур діаграми не стрибав після кожного бану.
        const info = { ours: Boolean(state.mine), vetoes, low: false, out: !match.picked && dropped.has(m.id) };
        const relevant = !match.picked || m.id === match.picked;
        if (relevant && ready && base !== null) {
          const p = core.winChance(base, a, b, m.id);
          info.final1 = p;
          info.base1 = base;
          info.low = core.lowData(a, b, m.id);
          if (settings.winChance) info.win = us === "faction1" ? p : 1 - p;
        }
        if (outcome && !info.out) {
          info.ban = outcome[other(us)][m.id];
          info.played = outcome.played[m.id];
        }
        return [m.id, info];
      })
    );
  }

  // Прогноз зберігаємо до кінця матчу, потім звіряємо з результатом.
  async function logPrediction(state) {
    calcMaps(state);
    const { match } = state;
    const { predictions = {} } = await chrome.storage.local.get("predictions");
    const saved = predictions[match.id];
    if (match.status === "FINISHED") {
      if (!saved || typeof saved.win === "boolean" || !match.winner) return;
      saved.win = match.winner === "faction1";
    } else {
      const info = match.picked && state.maps.get(match.picked);
      if (saved || !info || info.final1 === undefined || ENDED.includes(match.status)) return;
      predictions[match.id] = { t: Date.now(), base: info.base1, final: info.final1 };
    }
    const recent = Object.entries(predictions).sort((x, y) => y[1].t - x[1].t).slice(0, 300);
    await chrome.storage.local.set({ predictions: Object.fromEntries(recent) });
  }

  // Твої останні матчі, з якими порівнюємо історію решти.
  function loadMine(state) {
    if (!settings.together || !state?.me || state.myRows) return;
    state.myRows = [];
    api.rows(state.me, 100).then((v) => {
      state.myRows = v;
      touch(state);
    }, () => {});
  }

  async function saveNote(player, text) {
    // Читаємо щойно перед записом: нотатку могли додати в іншій вкладці.
    const { notes: saved = {} } = await chrome.storage.local.get("notes");
    if (text) saved[player.id] = { nick: player.nickname, text: text.slice(0, ui.NOTE_SIZE), t: Date.now() };
    else delete saved[player.id];
    await chrome.storage.local.set({ notes: saved });
  }

  // Нові карти пулу запам'ятовуємо, щоб їх можна було поставити в порядок автовето.
  async function rememberMaps(pool) {
    const { maps = [] } = await chrome.storage.local.get("maps");
    const fresh = pool.map((m) => m.name).filter((x) => ![...FCS.settings.MAPS, ...maps].includes(x));
    if (fresh.length) await chrome.storage.local.set({ maps: [...maps, ...fresh] });
  }

  function loadCountries(state) {
    if (!settings.flags || !state?.match || state.countries) return;
    state.countries = {};
    api.countries([...state.players.keys()]).then((v) => {
      state.countries = v;
      touch(state);
    }, () => {}); // без прапорів решта працює так само
  }

  async function openRoom(matchId) {
    const state = {
      matchId, match: null, players: new Map(), veto: [], maps: new Map(), me: null, myRows: null, mine: null, error: null, polledAt: 0,
      history: { faction1: [], faction2: [] }, version: 0, flipped: new Set(), openedAt: Date.now(), timer: null,
    };
    room = state;
    const [match, me] = await Promise.all([
      api.match(matchId).catch((e) => ((state.error = e.status || "network"), null)),
      api.me().catch(() => null),
    ]);
    if (state !== room) return;
    if (!match || match.game !== "cs2") return touch(state);
    state.match = match;
    state.me = me;
    for (const f of ["faction1", "faction2"]) {
      if (match[f].players.some((p) => p.id === me)) state.mine = f;
      for (const p of match[f].players) state.players.set(p.id, { player: p, stats: null, rows: null, loading: true });
    }
    touch(state);
    loadCountries(state);
    loadMine(state);
    rememberMaps(match.pool).catch(() => {});
    poll(state);

    await Promise.all(["faction1", "faction2"].flatMap((f) => match[f].players.map((p) => loadPlayer(state, p, p.id === match[f].captain))));
    if (state !== room) return;

    if (settings.banChance && !state.match.picked && match.pool.length > 1 && !ENDED.includes(match.status)) {
      await Promise.all(["faction1", "faction2"].map(async (f) => {
        const captain = match[f].captain;
        const rows = state.players.get(captain)?.rows;
        if (!rows) return;
        state.history[f] = await api.captainVetoes(captain, rows, matchId).catch(() => []);
        touch(state);
      }));
    }
    touch(state);
    logPrediction(state).catch(() => {});
    if (!pruned) {
      pruned = true;
      api.prune().catch(() => {});
    }
  }

  // Автопідключенню треба побачити сервер одразу, навіть якщо вкладку сховано.
  const expecting = (state) => settings.autoConnect && Boolean(state.mine) && !["READY", "ONGOING", ...ENDED].includes(state.match.status);

  async function poll(state) {
    if (state !== room) return;
    state.polledAt = Date.now();
    if (!document.hidden || expecting(state)) {
      try {
        const match = await api.match(state.matchId);
        if (state !== room) return;
        const stage = () => JSON.stringify([state.match.status, state.match.picked, state.match.server, state.veto.length]);
        const before = stage();
        if (match) state.match = { ...state.match, status: match.status, picked: match.picked, winner: match.winner, server: match.server, pool: match.pool.length ? match.pool : state.match.pool };
        if (!state.match.picked && state.match.pool.length > 1 && !ENDED.includes(state.match.status))
          state.veto = await api.liveVeto(state.matchId).catch(() => state.veto);
        if (before !== stage()) {
          touch(state);
          setTimeout(() => logPrediction(state).catch(() => {}), 1000);
        }
      } catch (e) {
        // Тимчасовий збій: лишаємо попередні дані й пробуємо знову.
      }
    }
    if (state !== room || ENDED.includes(state.match.status)) return;
    clearTimeout(state.timer);
    state.timer = setTimeout(() => poll(state), state.match.picked && !expecting(state) ? SLOW : LIVE);
  }

  // Сторінка змінилася, а таймери прихованої вкладки сплять: перевіряємо адресу і матч тут.
  function wake() {
    checkRoute();
    if (room?.match && document.hidden && expecting(room) && Date.now() - room.polledAt > LIVE) poll(room);
  }

  // Що автоматизації треба знати про кімнату.
  function tellAuto(state) {
    const { id, status, server, pool } = state.match;
    auto.room({
      id, status, server, pool, mine: state.mine,
      win(map) {
        const p = state.maps.get(map)?.final1;
        return p === undefined ? null : state.mine === "faction2" ? 1 - p : p;
      },
    });
  }

  // ---------- Малювання ----------

  // Під час вето всі шанси на одній діаграмі. Після вибору карти лишається рядок під нею.
  const showsRadar = (state) => settings.winChance && !state.match.picked && state.match.pool.length > 2;
  const radar = (state, onHover) => ui.radar(state.match.pool.map((m) => ({ ...m, ...state.maps.get(m.id) })), settings, { ours: Boolean(state.mine), loading: !state.ready, onHover });

  // Прапор стоїть поруч із ніком, у тому ж елементі.
  function drawFlag(nick, country) {
    let host = nick.querySelector(":scope > .fcs-host");
    if (!settings.flags || !country) return host?.remove();
    if (!host) host = ui.host("flag");
    ui.placeFlag(nick, host, settings.flagPlace);
    render(host, country + settings.language, () => ui.flag(country, settings.language));
  }

  // host: плашка в картці гравця. Без нього (запасна панель) плашка не перевертається.
  function playerContext(state, id, host) {
    const e = state.players.get(id);
    const empty = e.error && !e.stats && !e.rows;
    return {
      back: settings.flip && state.flipped.has(id),
      flip: settings.flip && host && !empty ? () => ui.turn(host, () => {
        if (!state.flipped.delete(id)) state.flipped.add(id);
        draw(false);
      }) : null,
      pool: state.match.pool,
      player: e.player, stats: e.stats, leetify: e.leetify, cswatch: e.cswatch,
      loading: e.loading, impactLoading: e.impactLoading, error: e.error,
      pickedMap: state.match.picked, mapName: state.match.pool.find((m) => m.id === hover?.map)?.name,
      today: e.loading ? null : core.today(e),
      note: settings.notes ? notes[id]?.text : null,
      onNote: settings.notes && id !== state.me ? (event) => ui.editNote(host || event.currentTarget, { nickname: e.player.nickname, value: notes[id]?.text, save: (text) => saveNote(e.player, text) }, settings) : null,
      together: settings.together && id !== state.me ? core.together(state.myRows, e.rows, state.matchId) : null,
      ...core.view(e, settings.sample, hover?.map),
    };
  }

  function draw(remeasure = true) {
    const state = room;
    if (!state) return;
    if (!state.match) {
      if (state.error) drawPanel(state, true);
      return;
    }
    if (hover && !hover.el.isConnected) hover = null; // сайт прибрав картку з-під курсора
    const stamp = JSON.stringify([state.version, settings]);
    const playerStamp = stamp + (hover?.map || "");
    if (state.mapsStamp !== stamp) {
      calcMaps(state);
      state.mapsStamp = stamp;
      tellAuto(state);
    }
    areas = [];
    const pairs = []; // [блок гравця, плашка]
    for (const [f, selector] of [["faction1", '[name="roster1"]'], ["faction2", '[name="roster2"]']]) {
      const container = document.querySelector(selector);
      if (!container) continue;
      areas.push(container);
      const players = state.match[f].players;
      const { leaves, blocks } = blocksByText(container, players.map((p) => p.nickname));
      for (const p of players) {
        const el = blocks.get(p.nickname);
        if (!el) continue;
        drawFlag(leaves.get(p.nickname), state.countries?.[p.id]);
        const host = attach(el, "p:" + p.id);
        render(host, playerStamp + state.flipped.has(p.id), () => ui.strip(playerContext(state, p.id, host), settings));
        pairs.push([el, host]);
      }
    }
    join(pairs, remeasure);
    const info = document.querySelector('[name="info"]');
    let last = null; // нижня картка карти або підпис під нею
    if (info) {
      areas.push(info);
      const blocks = mapBlocks(info, state.match.pool);
      const inOrder = [...blocks.values()].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      const chart = showsRadar(state) && inOrder.length ? attach(inOrder[0], "radar", "before") : null;
      const used = new Set([chart]);
      if (chart) {
        chart.style.gridColumn = "1 / -1"; // якщо FACEIT складе карти сіткою
        render(chart, JSON.stringify([[...state.maps], state.ready, settings]), () => radar(state, (map) => (map ? showMap(chart, map) : leaveMap())));
        for (const x of chart.shadowRoot.querySelectorAll(".tile")) x.classList.toggle("here", x.dataset.map === hover?.map);
      }
      for (const map of state.match.pool) {
        const el = blocks.get(map.name);
        if (!el) continue;
        const targets = [el];
        if (!chart) {
          const host = attach(el, "m:" + map.id);
          render(host, stamp, () => ui.mapLine(state.maps.get(map.id), settings));
          targets.push(host);
          used.add(host);
        }
        if (el === inOrder.at(-1)) last = targets.at(-1);
        for (const target of targets) {
          if (!hovered.has(target)) {
            target.addEventListener("mouseenter", () => showMap(target, hovered.get(target)));
            target.addEventListener("mouseleave", leaveMap);
          }
          hovered.set(target, map.id);
        }
      }
      for (const x of info.querySelectorAll('.fcs-host[data-fcs="radar"], .fcs-host[data-fcs^="m:"]')) if (!used.has(x)) x.remove();
    }
    if (remeasure) drawPromo(pairs.length > 0, last);
    // Якщо FACEIT змінить верстку, дані все одно видно в окремій панелі.
    const onOverview = !/\/(scoreboard|stats)/.test(location.pathname);
    if (!pairs.length && onOverview && Date.now() - state.openedAt > 10000) drawPanel(state, false);
    else if (panel) {
      panel.remove();
      panel = null;
    }
  }

  // Вільне місце внизу збоку від гравців або null, якщо реклама закрила б їх.
  function freeCorner(side) {
    const roster = document.querySelector(side === "right" ? '[name="roster2"]' : '[name="roster1"]');
    if (!roster) return null;
    let page = document.documentElement; // без бічних меню FACEIT: беремо зовнішній блок, що прокручується
    for (let e = roster; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) page = e;
    const outer = page.getBoundingClientRect();
    const inner = roster.getBoundingClientRect();
    const width = Math.min(300, (side === "right" ? outer.right - inner.right : inner.left - outer.left) - 24);
    if (width < 200) return null;
    return { width, x: side === "right" ? document.documentElement.clientWidth - outer.right + 12 : outer.left + 12 };
  }

  // Одна реклама на кімнату: у нижньому куті, а якщо там затісно, під останньою картою.
  function drawPromo(onOverview, lastMap) {
    const partner = settings.promo && onOverview && FCS.activePartner(hiddenPromo);
    const old = document.querySelector('.fcs-host[data-fcs="promo"]');
    const side = partner?.side === "right" ? "right" : "left";
    const corner = partner && freeCorner(side);
    if (!partner || !(corner || lastMap)) return old?.remove();
    let host = old;
    if (corner) {
      if (old?.parentElement !== document.body) {
        old?.remove();
        document.body.append((host = ui.host("promo")));
      }
      host.style.cssText = `position: fixed; z-index: 2; bottom: 4px; ${side}: ${corner.x}px; width: ${corner.width}px;`;
    } else if (old !== lastMap.nextElementSibling || !old) {
      old?.remove();
      host = attach(lastMap, "promo");
    }
    render(host, partner.id + settings.language + JSON.stringify(settings.colors), () => ui.promo(partner, settings, () => {
      hiddenPromo = partner.id;
      chrome.storage.local.set({ hiddenPromo });
      host.remove();
    }));
  }

  function drawPanel(state, onlyError) {
    if (!panel) panel = ui.host("panel");
    if (!panel.isConnected) document.body.append(panel);
    const t = FCS.TEXT[settings.language];
    render(panel, JSON.stringify([state.version, settings, onlyError]), () => {
      if (onlyError) return ui.h("div", { class: "panel" }, [401, 403].includes(state.error) ? t.login : `${t.error} (${state.error})`);
      const maps = showsRadar(state) ? [radar(state)] : state.match.pool.map((m) => [ui.h("div", { class: "name" }, m.name), ui.mapLine(state.maps.get(m.id), settings)]);
      const players = [...state.players.values()].map((e) => {
        const name = ui.h("div", { class: "name" }, e.player.nickname);
        const flag = settings.flags && ui.flag(state.countries?.[e.player.id], settings.language);
        if (flag) ui.placeFlag(name, flag, settings.flagPlace);
        return [name, ui.strip(playerContext(state, e.player.id), settings)];
      });
      return ui.h("div", { class: "panel" }, maps.flat(), players.flat());
    });
  }

  // Наведення на карту перемикає плашки всіх гравців на їхню статистику на ній.
  function showMap(el, map) {
    clearTimeout(hoverTimer);
    if (!settings.mapHover || !room?.match || hover?.map === map) return;
    hover = { map, el };
    draw(false);
  }

  // Невелика затримка, щоб числа не блимали між сусідніми картами.
  function leaveMap() {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      hover = null;
      draw(false);
    }, 150);
  }

  // ---------- Запуск ----------

  let drawTimer = null;
  function redraw() {
    clearTimeout(drawTimer);
    drawTimer = null;
    draw();
    observer.takeRecords(); // власні зміни не є приводом малювати знову
  }
  function schedule() {
    drawTimer ||= setTimeout(redraw, 150);
  }

  // Сайт змінює сторінку постійно (реклама, чат, таймери). Реагуємо лише на зміни там, де малюємо.
  const observer = new MutationObserver((records) => {
    const outside = areas.length === 3 && areas.every((a) => a.isConnected) && !records.some((r) => areas.some((a) => a.contains(r.target)));
    if (!outside) schedule();
  });

  function clear() {
    if (room?.timer) clearTimeout(room.timer);
    room = null;
    areas = [];
    observer.disconnect();
    clearTimeout(hoverTimer);
    hover = null;
    panel = null;
    ui.hideTip();
    ui.closeNote();
    auto.room(null);
    document.querySelectorAll(".fcs-host").forEach(release);
  }

  function checkRoute() {
    const id = location.pathname.match(ROOM)?.[1] || null;
    if (id === (room?.matchId || null)) return;
    clear();
    if (!id) return;
    observer.observe(document.body, { childList: true, subtree: true });
    openRoom(id);
  }

  async function start() {
    // Мову сторінки FACEIT запам'ятовуємо, щоб і налаштування відкрилися нею.
    if (!(await chrome.storage.local.get("settings")).settings) await chrome.storage.local.set({ settings: { language: FCS.settings.DEFAULTS.language } });
    settings = await FCS.settings.load();
    ({ hiddenPromo = null, notes = {} } = await chrome.storage.local.get(["hiddenPromo", "notes"]));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.notes) return;
      notes = changes.notes.newValue || {};
      if (room) touch(room);
    });
    FCS.settings.onChange((s) => {
      const before = needsImpact();
      const reload = ["sample", "banChance", "together", "leetify", "cswatch"].some((k) => s[k] !== settings[k]);
      settings = s;
      if (reload || (needsImpact() && !before)) clear();
      checkRoute();
      loadCountries(room);
      auto.update(s);
      schedule();
    });
    addEventListener("resize", () => room && schedule());
    setInterval(() => {
      checkRoute();
      if (room && !document.querySelector(".fcs-host")) schedule();
    }, 1000);
    auto.start(settings, wake);
    checkRoute();
  }

  start();
})(globalThis);
