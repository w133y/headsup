// Демо: справжній код розширення (ext/*.js) і вигадані гравці.
(() => {
  "use strict";
  const { ui, core } = FCS;
  const { h } = ui;
  const POOL = ["Mirage", "Dust2", "Inferno", "Ancient", "Nuke"].map((name) => ({ id: "de_" + name.toLowerCase(), name }));
  const HOUR = 3600e3;

  // maps: [матчі, вінрейт, K/D] у порядку POOL; day: наскільки сьогодні краще чи гірше, ніж зазвичай
  const PLAYERS = [
    { nickname: "moroz", elo: 2314, kd: 1.21, adr: 84, day: -0.22, maps: [[412, .56, 1.24], [201, .52, 1.17], [88, .44, 1.02], [140, .58, 1.31], [36, .47, .98]], style: { sniperRate: .41, entryRate: .15 } },
    { nickname: "kava_na_b", elo: 2087, kd: 1.04, adr: 78, day: .14, maps: [[260, .53, 1.08], [344, .55, 1.12], [150, .51, 1.01], [62, .45, .94], [118, .5, 1.03]], style: { entryRate: .28, flashesPerRound: .33 } },
    { nickname: "sova", elo: 2190, kd: .97, adr: 74, day: .05, maps: [[180, .48, .95], [97, .46, .92], [390, .57, 1.06], [201, .52, .99], [44, .5, .96]], style: { flashesPerRound: .64, utilityDamage: 6.1 } },
    { nickname: "Tetris99", elo: 2401, kd: 1.38, adr: 97, day: .31, maps: [[501, .59, 1.42], [120, .5, 1.3], [230, .54, 1.36], [33, .42, 1.19], [309, .61, 1.45]], style: { entryRate: .22 } },
  ].map((p, i) => {
    const block = (matches, winRate, kd) => ({
      matches, wins: Math.round(matches * winRate), winRate, kd, kr: .72, kills: 17, adr: p.adr, hs: 48, entryRate: .2, entrySuccess: .52, sniperRate: .05, flashesPerRound: .3,
      flashedPerRound: .22, flashSuccess: .45, utilityDamage: 4.2, damagePerNade: 16, nadeSuccess: .4, clutch1v1: .36, clutch1v1Count: 70, clutch1v2: .22, ...p.style });
    const wave = (n) => Math.sin(n * 2.4 + i * 1.7); // «випадковість», однакова при кожному відкритті
    const rows = Array.from({ length: 30 }, (_, n) => {
      const level = p.kd * (1 + .18 * wave(n)) * (n < 3 ? 1 + p.day : 1);
      return {
        matchId: `${i}-${n}`, map: POOL[(n * 2 + i) % 5].id, date: Date.now() - (n < 3 ? (n + 1) * HOUR : (n + 9) * 5 * HOUR), win: level > p.kd * .99, rounds: 21,
        kills: Math.round(14 * level), deaths: 14, headshots: 7, adr: p.adr * level / p.kd, eloDelta: level > p.kd * .99 ? 25 : -25,
      };
    });
    const ratings = rows.map((r) => {
      const rating = r.kills / 14 * .45 + .55 * (r.adr / 79);
      return { ...r, rating, ratingT: rating + .04, ratingCt: rating - .04, swing: (rating - 1) / 12, swingT: (rating - .97) / 12, swingCt: (rating - 1.03) / 12 };
    });
    const maps = Object.fromEntries(POOL.map((m, k) => [m.id, block(...p.maps[k])]));
    const matches = p.maps.reduce((a, [n]) => a + n, 0);
    const wins = p.maps.reduce((a, [n, w]) => a + n * w, 0);
    return { player: { nickname: p.nickname, elo: p.elo, level: 10, steamId: "0" }, stats: { overall: block(matches, wins / matches, p.kd), maps }, rows, ratings, back: false };
  });

  const teams = [PLAYERS.slice(0, 2), PLAYERS.slice(2)].map((t) => t.map((x) => x.stats));
  const edge = (a, b) => (map) => core.mapEdge(a, b, map);
  const ids = POOL.map((m) => m.id);
  const rates = (e) => Object.fromEntries(ids.map((m) => [m, .25 * Math.exp(-4 * e(m))]));
  const veto = core.vetoOutcome(ids, "faction1", { faction1: rates(edge(teams[0], teams[1])), faction2: rates(edge(teams[1], teams[0])) });

  const settings = { ...FCS.settings.DEFAULTS, links: false, colors: { ...FCS.settings.COLORS, accent: "#ffc80f" } };
  let hover = null; // карта під курсором
  let pinned = null; // карта, вибрана кліком чи з клавіатури

  const room = document.getElementById("room");
  const plates = PLAYERS.map((p) => {
    const host = ui.host("p");
    host.dataset.joined = "";
    const card = h("div", { class: "card" }, h("i", { "aria-hidden": "true" }, p.player.nickname[0].toUpperCase()), h("span", {}, p.player.nickname), h("span", {}, String(p.player.elo)));
    return { p, card, host, node: h("div", {}, card, host) };
  });
  const maps = POOL.map((m) => {
    const button = h("button", { type: "button", class: "map" }, m.name);
    const host = ui.host("m");
    const node = h("div", {}, button, host);
    button.onclick = () => ((pinned = pinned === m.id ? null : m.id), draw());
    node.onpointerenter = (e) => e.pointerType === "mouse" && ((hover = m.id), draw());
    node.onpointerleave = () => ((hover = null), draw());
    return { m, button, host, node };
  });
  room.replaceChildren(
    h("div", { class: "team" }, plates.slice(0, 2).map((x) => x.node)),
    h("div", { class: "maps" }, maps.map((x) => x.node)),
    h("div", { class: "team" }, plates.slice(2).map((x) => x.node)));

  function draw() {
    const map = hover || pinned;
    for (const { p, card, host } of plates) {
      card.classList.toggle("on", Boolean(map));
      ui.theme(host, settings.colors, { surface: "#121212", edge: map ? "#ffc80f" : "#2c2a33" });
      const flip = () => ui.turn(host, () => ((p.back = !p.back), draw()));
      ui.paint(host, ui.strip({
        ...core.view(p, 30, map), player: p.player, stats: p.stats, pool: POOL, back: p.back, flip,
        mapName: POOL.find((m) => m.id === map)?.name, today: core.today(p),
      }, settings));
    }
    for (const { m, button, host } of maps) {
      button.setAttribute("aria-pressed", String(pinned === m.id));
      ui.theme(host, settings.colors, { surface: "#121212", edge: "#2c2a33" });
      ui.paint(host, ui.mapLine({ ours: true, vetoes: 12, win: core.winChance(.52, teams[0], teams[1], m.id), ban: veto.faction2[m.id], played: veto.played[m.id] }, settings));
    }
  }
  addEventListener("lang", (e) => ((settings.language = e.detail), draw()));
  settings.language = document.documentElement.lang;
  draw();

  // Око стежить за курсором
  const eye = document.getElementById("eye");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    addEventListener("pointermove", (e) => {
      const box = eye.getBoundingClientRect();
      const x = e.clientX - (box.left + box.width / 2);
      const y = e.clientY - (box.top + box.height / 2);
      const k = 22 / Math.max(160, Math.hypot(x, y));
      eye.style.translate = `${x * k}px ${y * k}px`;
    }, { passive: true });
})();
