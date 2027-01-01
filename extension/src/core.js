// Чисті розрахунки: без мережі, без DOM. Усе, що тут, покрито tests/tests.html.
(function (root) {
  "use strict";

  const MIN_MAP_MATCHES = 10; // менше цього статистика на карті ненадійна
  const WINRATE_PRIOR = 20; // «віртуальні» матчі із загальним вінрейтом гравця
  const MAP_WEIGHT = 0.5; // наскільки сила на карті зсуває базовий прогноз
  const DAY_WINDOW = 8 * 3600e3;
  const BAN_PRIOR = 4; // «віртуальні» ходи з оцінкою за силою карт

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const logit = (p) => Math.log(p / (1 - p));
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const num = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  // ---------- Розбір відповідей FACEIT ----------

  function parseBlock(s) {
    if (!s) return null;
    const matches = num(s.m1) || 0;
    const wins = num(s.m2) || 0;
    return {
      matches,
      wins,
      winRate: matches ? wins / matches : null,
      kd: num(s.k5),
      kr: num(s.k9),
      kills: num(s.k1),
      hs: num(s.k8),
      adr: num(s.k17),
      entryRate: num(s.k19),
      entrySuccess: num(s.k18),
      sniperRate: num(s.k29),
      flashesPerRound: num(s.k24),
      flashedPerRound: num(s.k22),
      flashSuccess: num(s.k23),
      utilityDamage: num(s.k26), // урон гранатами за раунд
      damagePerNade: num(s.k25), // урон на одну кинуту гранату
      nadeSuccess: num(s.k27), // частка гранат, що завдали урону
      clutch1v1: num(s.k20),
      clutch1v1Count: num(s.m26) || 0,
      clutch1v2: num(s.k21),
    };
  }

  function parseStats(raw) {
    const segment = (raw?.segments || []).find(
      (x) => x?._id?.gameMode === "5v5" && x?._id?.segmentId === "csgo_map"
    );
    const maps = {};
    for (const [map, values] of Object.entries(segment?.segments || {})) maps[map] = parseBlock(values);
    return { overall: parseBlock(raw?.lifetime), maps };
  }

  // Карти для таблиці: увесь пул матчу, а вільні місця займають найчастіші карти гравця. Частіші першими.
  function mapList(maps, pool = [], limit = 8) {
    const byMatches = (a, b) => (b.matches || 0) - (a.matches || 0);
    const title = (id) => (id === "de_cbble" ? "Cobble" : id.replace(/^[a-z]+_/, "").replace(/^./, (c) => c.toUpperCase()));
    const inPool = pool.map((m) => ({ id: m.id, name: m.name, ...maps?.[m.id] }));
    const other = Object.entries(maps || {})
      .filter(([id]) => !pool.some((m) => m.id === id))
      .map(([id, block]) => ({ id, name: title(id), ...block }))
      .sort(byMatches);
    return [...inPool, ...other.slice(0, Math.max(0, limit - inPool.length))].sort(byMatches);
  }

  function parseRows(rows) {
    return (Array.isArray(rows) ? rows : [])
      .filter((r) => r && r.gameMode === "5v5")
      .map((r) => ({
        matchId: r.matchId,
        team: r.teamId || null,
        map: r.i1,
        date: num(r.date),
        win: String(r.i10) === "1",
        kills: num(r.i6) || 0,
        deaths: num(r.i8) || 0,
        headshots: num(r.i13) || 0,
        rounds: num(r.i12) || 0,
        k2: num(r.i40) || 0,
        k3: num(r.i14) || 0,
        k4: num(r.i15) || 0,
        k5: num(r.i16) || 0,
        adr: num(r.c10),
        elo: num(r.elo),
        eloDelta: num(r.elo_delta),
        // У матчмейкінгу ID команди збігається з ID її капітана.
        captain: Boolean(r.teamId) && r.teamId === r.playerId,
      }))
      .sort((a, b) => (b.date || 0) - (a.date || 0));
  }

  // Рейтинг і swing рахує сам FACEIT, окремо за T і CT.
  // Той самий запит віддає поля то як faceitRating, то як faceit_rating, тому читаємо обидва варіанти.
  const snake = (key) => key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
  const field = (o, key) => o?.[key] ?? o?.[snake(key)];

  // Невідомий формат дає null, щоб не сплутати його з гравцем без матчів.
  function parseImpact(raw) {
    const list = field(raw?.payload?.cs2, "matchRounds");
    if (!Array.isArray(list)) return null;
    return list
      .filter((r) => r && field(r, "gameMode") === "5v5")
      .map((r) => ({
        matchId: field(r, "matchId"),
        map: r.map,
        date: Date.parse(field(r, "endTime")) || 0,
        rounds: num(field(r, "roundsPlayed")) || 0,
        rating: num(field(r, "faceitRating")),
        ratingT: num(field(r, "faceitRatingT")),
        ratingCt: num(field(r, "faceitRatingCt")),
        swing: num(field(r, "faceitRoundSwingAvg")),
        swingT: num(field(r, "faceitRoundSwingAvgT")),
        swingCt: num(field(r, "faceitRoundSwingAvgCt")),
      }))
      .sort((a, b) => b.date - a.date);
  }

  // ---------- Форма ----------

  // ratings потрібні лише для рейтингу в кожному з останніх матчів.
  function form(allRows, size, ratings) {
    const rows = allRows.slice(0, size);
    if (!rows.length) return null;
    const sum = (key) => rows.reduce((a, r) => a + (r[key] || 0), 0);
    const kills = sum("kills");
    const deaths = sum("deaths");
    const withAdr = rows.filter((r) => r.adr !== null && r.rounds);
    const adrRounds = withAdr.reduce((a, r) => a + r.rounds, 0);
    const withElo = rows.filter((r) => r.eloDelta !== null);
    let streak = 0;
    for (const r of rows) {
      if (r.win !== rows[0].win) break;
      streak += r.win ? 1 : -1;
    }
    return {
      matches: rows.length,
      winRate: rows.filter((r) => r.win).length / rows.length,
      kd: deaths ? kills / deaths : null,
      kr: sum("rounds") ? kills / sum("rounds") : null,
      kills: kills / rows.length,
      hs: kills ? (100 * sum("headshots")) / kills : null,
      adr: adrRounds ? withAdr.reduce((a, r) => a + r.adr * r.rounds, 0) / adrRounds : null,
      eloDelta: withElo.length ? withElo.reduce((a, r) => a + r.eloDelta, 0) : null,
      streak,
      last: rows.slice(0, 5).map((r) => ({ win: r.win, rating: ratings?.find((x) => x.matchId === r.matchId)?.rating ?? null })),
    };
  }

  // Середнє за матчами. Swing це середнє за раунд, тому довші матчі важать більше.
  function impact(allRows, size) {
    const rows = allRows.slice(0, size);
    if (!rows.length) return null;
    const avg = (key, weight) => {
      const xs = rows.filter((r) => r[key] !== null && weight(r) > 0);
      const total = xs.reduce((a, r) => a + weight(r), 0);
      return total ? xs.reduce((a, r) => a + r[key] * weight(r), 0) / total : null;
    };
    const one = () => 1;
    const byRounds = (r) => r.rounds;
    return {
      matches: rows.length,
      rating: avg("rating", one), ratingT: avg("ratingT", one), ratingCt: avg("ratingCt", one),
      swing: avg("swing", byRounds), swingT: avg("swingT", byRounds), swingCt: avg("swingCt", byRounds),
    };
  }

  // Гра за сьогодні порівняно зі звичним рівнем цього ж гравця (попередні матчі).
  // Якщо новий день почався менше 8 годин тому, беремо останні 8 годин.
  function today({ rows, ratings }, now = Date.now()) {
    if (!rows && !ratings) return null;
    const midnight = new Date(now).setHours(0, 0, 0, 0);
    const since = Math.min(midnight, now - DAY_WINDOW);
    // Рейтинг FACEIT приходить пізніше за решту, доти оцінюємо за кілами й уроном.
    const rated = (ratings || []).filter((r) => r.rating !== null).map((r) => ({ date: r.date, score: r.rating }));
    const scored = rated.length
      ? rated
      : (rows || []).filter((r) => r.rounds && r.adr !== null).map((r) => ({ date: r.date, score: (r.kills / r.rounds / 0.7 + r.adr / 76) / 2 }));
    const played = scored.filter((r) => r.date >= since);
    const before = scored.filter((r) => r.date < since);
    const usual = before.length >= 5 ? mean(before.map((r) => r.score)) : 1; // замало історії: порівнюємо із середнім гравцем
    return {
      matches: played.length,
      sinceMidnight: since === midnight,
      change: played.length && usual ? mean(played.map((r) => r.score)) / usual - 1 : null,
    };
  }

  // Що показувати під гравцем: останні матчі або, якщо вказано карту, лише ця карта.
  // На карті K/D, ADR та інші середні беремо за весь час: в останніх 30 матчах її буває 2-3 гри.
  function view({ stats, rows, ratings }, size, map) {
    if (!map) {
      return { map: null, block: stats?.overall || null, form: rows ? form(rows, size, ratings) : null, impact: ratings ? impact(ratings, size) : null };
    }
    const block = stats?.maps?.[map] || null;
    const recent = rows ? form(rows.filter((r) => r.map === map), Infinity, ratings) : null;
    const lifetime = Object.fromEntries(["kd", "kr", "kills", "hs", "adr", "winRate"].map((k) => [k, block?.[k] ?? null]));
    return {
      map, block,
      form: { eloDelta: null, streak: null, last: null, ...recent, ...lifetime },
      impact: ratings ? impact(ratings.filter((r) => r.map === map), Infinity) : null,
    };
  }

  // Скільки разів ви вже зустрічалися: спільні матчі з двох історій. Перемоги твої.
  function together(mine, theirs, currentMatchId) {
    const own = new Map((mine || []).map((r) => [r.matchId, r]));
    const result = { mates: { matches: 0, wins: 0 }, rivals: { matches: 0, wins: 0 } };
    for (const r of theirs || []) {
      const m = own.get(r.matchId);
      if (!m || !m.team || !r.team || r.matchId === currentMatchId) continue;
      const side = m.team === r.team ? result.mates : result.rivals;
      side.matches += 1;
      side.wins += m.win ? 1 : 0;
    }
    return result.mates.matches || result.rivals.matches ? result : null;
  }

  // Автовето. open: що зараз можна вибрати, order: що банити, від найгіршого.
  // Бан бере найгірше з наявного, вибір (у серіях) найкраще. Чого в списку немає, того не чіпаємо.
  function vetoChoice(open, order, picking) {
    const listed = order.filter((x) => open.includes(x));
    if (!picking) return listed[0] ?? null;
    const free = open.filter((x) => !order.includes(x));
    return free.length ? (free.length === 1 ? free[0] : null) : listed.at(-1) ?? null;
  }

  // ---------- Роль ----------

  // Сила ролі: 1 означає рівно на порозі, менше 1 ролі немає.
  // Пороги приблизні. Снайпер і урон гранатами взято з faceit-premade-radar (MIT),
  // решту підібрано за одним реальним матчем 7-9 рівнів.
  const over = (v, min) => (v ?? 0) / min;
  const LOW_ENTRY = 0.17; // рідше за це гравець уникає перших дуелей
  const avoidsOpening = (b) => b.entryRate !== null && b.entryRate <= LOW_ENTRY;
  const avoidance = (b) => LOW_ENTRY / Math.max(b.entryRate, 0.01);

  // Розмінів FACEIT теж не дає. Байтера вгадуємо: у першу дуель не йде, кілів не менше за смерті,
  // але swing від'ємний, тобто ці кіли мало допомагають виграти раунд.
  const isBaiter = (b, recent) => avoidsOpening(b) && recent?.matches >= 5 && recent.kd >= 1 && recent.swing !== null && recent.swing < 0;

  // b: показники гравця, recent: { kd, swing, matches } за останні матчі або null
  const ROLE_RULES = {
    sniper: (b) => over(b.sniperRate, 0.2),
    star: (b) => (over(b.kd, 1.15) + over(b.adr, 85)) / 2,
    opener: (b) => over(b.entryRate, 0.24),
    support: (b) => Math.max(over(b.flashesPerRound, 0.45), over(b.utilityDamage, 5.5)),
    // Позицій FACEIT не дає, тому люркера вгадуємо: рідко йде в першу дуель і добре грає 1v1.
    lurker: (b, recent) => (avoidsOpening(b) && !isBaiter(b, recent) && b.clutch1v1 >= 0.38 && b.clutch1v1Count >= 30
      ? (avoidance(b) + b.clutch1v1 / 0.38) / 2 : 0),
    // Пороги за 28 справжніми гравцями 5-9 рівнів: медіана 39% у 1v1 і 22% у 1v2, вище порога приблизно кожен п'ятий.
    clutcher: (b) => (b.clutch1v1Count >= 50 ? (over(b.clutch1v1, 0.43) + over(b.clutch1v2, 0.24)) / 2 : 0),
    baiter: (b, recent) => (isBaiter(b, recent) ? (avoidance(b) + recent.kd) / 2 : 0),
  };

  function rolesOf(block, recent = null) {
    if (!block || block.matches < MIN_MAP_MATCHES) return null;
    const found = Object.entries(ROLE_RULES)
      .map(([id, strength]) => ({ id, strength: strength(block, recent) }))
      .filter((r) => r.strength >= 1)
      .sort((x, y) => y.strength - x.strength)
      .slice(0, 2)
      .map((r) => r.id);
    return found.length ? found : ["rifler"];
  }

  // Роль на карті, якщо там досить матчів, інакше загальна.
  function rolesFor(stats, map, recent = null) {
    const block = map && stats?.maps?.[map];
    const onMap = rolesOf(block, recent);
    return onMap ? { roles: onMap, block, onMap: true } : { roles: rolesOf(stats?.overall, recent), block: stats?.overall, onMap: false };
  }

  // ---------- Шанс виграшу ----------

  function smoothedWinRate(stats, map) {
    const overall = stats?.overall?.winRate ?? 0.5;
    const b = map ? stats?.maps?.[map] : null;
    const rate = b ? (b.wins + WINRATE_PRIOR * overall) / (b.matches + WINRATE_PRIOR) : overall;
    return clamp(rate, 0.05, 0.95);
  }

  const teamStrength = (team, map) => mean(team.map((s) => smoothedWinRate(s, map))) ?? 0.5;

  // Перевага команди A над B саме на цій карті, понад загальну різницю.
  function mapEdge(teamA, teamB, map) {
    const onMap = logit(teamStrength(teamA, map)) - logit(teamStrength(teamB, map));
    const general = logit(teamStrength(teamA, null)) - logit(teamStrength(teamB, null));
    return onMap - general;
  }

  const eloChance = (eloA, eloB) => 1 / (1 + Math.pow(10, (eloB - eloA) / 400));

  function winChance(base, teamA, teamB, map) {
    return sigmoid(logit(clamp(base, 0.02, 0.98)) + MAP_WEIGHT * mapEdge(teamA, teamB, map));
  }

  function lowData(teamA, teamB, map) {
    const enough = (team) => team.filter((s) => (s?.maps?.[map]?.matches || 0) >= MIN_MAP_MATCHES).length >= 3;
    return !(enough(teamA) && enough(teamB));
  }

  // ---------- Шанс бану ----------

  // history: [{ faction, steps: [{ map, status, by, random }] }]
  // edge(map) > 0, якщо карта вигідна команді капітана.
  function banRates(history, pool, edge) {
    const seen = {};
    let vetoes = 0;
    for (const { faction, steps } of history) {
      const left = new Set(steps.map((s) => s.map));
      let used = false;
      for (const s of steps) {
        if (s.status === "drop" && s.by === faction && !s.random) {
          used = true;
          for (const m of left) {
            const c = (seen[m] = seen[m] || { drops: 0, chances: 0 });
            c.chances += 1;
            if (m === s.map) c.drops += 1;
          }
        }
        left.delete(s.map);
      }
      if (used) vetoes += 1;
    }
    const rates = {};
    for (const m of pool) {
      const prior = clamp(0.25 * Math.exp(-1.5 * edge(m)), 0.03, 0.9);
      const c = seen[m] || { drops: 0, chances: 0 };
      rates[m] = (c.drops + BAN_PRIOR * prior) / (c.chances + BAN_PRIOR);
    }
    return { rates, vetoes };
  }

  // Точний перебір усіх варіантів вето. Команди банять по черзі, остання карта грається.
  function vetoOutcome(pool, turn, ratesByFaction) {
    const memo = new Map();
    const zero = () => Object.fromEntries(pool.map((m) => [m, 0]));
    const solve = (left, who) => {
      const key = left.join() + who;
      if (memo.has(key)) return memo.get(key);
      const res = { played: zero(), faction1: zero(), faction2: zero() };
      if (left.length === 1) {
        res.played[left[0]] = 1;
      } else {
        const rates = ratesByFaction[who];
        const total = left.reduce((a, m) => a + rates[m], 0);
        const next = who === "faction1" ? "faction2" : "faction1";
        for (const m of left) {
          const p = rates[m] / total;
          const sub = solve(left.filter((x) => x !== m), next);
          res[who][m] += p;
          for (const part of ["played", "faction1", "faction2"])
            for (const x of pool) res[part][x] += p * sub[part][x];
        }
      }
      memo.set(key, res);
      return res;
    };
    return pool.length ? solve([...pool], turn) : null;
  }

  // ---------- Точність прогнозів ----------

  // log: [{ base, final, win }], win — чи перемогла faction1
  function brier(log) {
    const done = log.filter((x) => typeof x.win === "boolean");
    const err = (key) => mean(done.map((x) => (x[key] - (x.win ? 1 : 0)) ** 2));
    return { count: done.length, base: err("base"), final: err("final") };
  }

  root.FCS = Object.assign(root.FCS || {}, {
    core: {
      MIN_MAP_MATCHES, mapList, num, parseBlock, parseStats, parseRows, parseImpact, form, impact, today, view, together, vetoChoice, rolesOf, rolesFor,
      smoothedWinRate, teamStrength, mapEdge, eloChance, winChance, lowData, banRates, vetoOutcome, brier,
    },
  });
})(globalThis);
