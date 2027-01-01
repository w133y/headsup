// Запити до FACEIT з відкритої сторінки. Браузер сам додає сесію користувача,
// розширення її не читає і нікуди не передає.
(function (root) {
  "use strict";
  const FCS = root.FCS;
  const { parseStats, parseRows, parseImpact } = FCS.core;

  const MAX_PARALLEL = 4;
  const MINUTE = 60e3;
  const VETO_TTL = 30 * 24 * 60 * MINUTE;
  const IMPACT_TTL = 15 * MINUTE;

  const cache = new Map(); // шлях -> { until, promise }
  const queue = [];
  let active = 0;
  let impactQueue = Promise.resolve();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function pump() {
    while (active < MAX_PARALLEL && queue.length) {
      const job = queue.shift();
      active += 1;
      job().finally(() => {
        active -= 1;
        pump();
      });
    }
  }
  const enqueue = (fn) =>
    new Promise((resolve, reject) => {
      queue.push(() => fn().then(resolve, reject));
      pump();
    });

  // Після відмови (403) не турбуємо цей розділ API ще 10 хвилин.
  const refused = new Map(); // розділ -> час, до якого мовчимо
  const failure = (status) => Object.assign(new Error("FACEIT " + status), { status });

  // body: дані для POST. Без нього це звичайний GET.
  async function request(path, body) {
    const section = path.split("/")[1];
    for (let attempt = 0; ; attempt += 1) {
      if (refused.get(section) > Date.now()) throw failure(403);
      if (section === "statistics") await sleep(Math.max(0, pausedUntil - Date.now()));
      let res;
      try {
        res = await fetch(location.origin + "/api" + path, body
          ? { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) }
          : { headers: { Accept: "application/json" } });
      } catch (e) {
        if (attempt >= 2) throw e;
        await sleep(2 ** attempt * 2000); // обрив з'єднання: пробуємо ще
        continue;
      }
      if (res.ok) {
        if (section === "statistics") respectLimit(res.headers);
        return res.json();
      }
      // Повторюємо лише тимчасові збої. Відмову в доступі не обходимо.
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        const wait = Number(res.headers.get("retry-after") || res.headers.get("ratelimit-reset")) || 2 ** attempt * 2;
        await sleep(Math.min(wait, 30) * 1000);
        continue;
      }
      if (res.status === 403 && section !== "users") refused.set(section, Date.now() + 10 * MINUTE);
      throw failure(res.status);
    }
  }

  // Розділ statistics дозволяє лише кілька запитів за 20 секунд. FACEIT сам каже, скільки лишилось.
  let pausedUntil = 0;
  function respectLimit(headers) {
    const left = headers.get("ratelimit-remaining");
    const reset = Number(headers.get("ratelimit-reset")) || 0;
    if (left !== null && Number(left) < 1) pausedUntil = Date.now() + Math.min(reset + 1, 60) * 1000;
  }

  function get(path, ttl) {
    const hit = cache.get(path);
    const now = Date.now();
    if (hit && now < hit.until) return hit.promise;
    // Прострочене прибираємо, щоб пам'ять не росла з кожною кімнатою.
    for (const [key, x] of cache) if (now >= x.until) cache.delete(key);
    const promise = enqueue(() => request(path));
    cache.set(path, { until: now + ttl, promise });
    promise.catch(() => cache.delete(path));
    return promise;
  }

  const id = encodeURIComponent;

  function parseVeto(raw) {
    const ticket = (raw?.payload?.tickets || []).find((t) => t.entity_type === "map");
    return (ticket?.entities || [])
      .filter((e) => e.status === "drop" || e.status === "pick")
      .map((e) => ({ map: e.guid, status: e.status, by: e.selected_by, random: Boolean(e.random) }));
  }

  function parseMatch(raw) {
    const p = raw?.payload;
    if (!p?.teams?.faction1 || !p.teams.faction2) return null;
    const team = (key) => {
      const t = p.teams[key];
      return {
        id: t.id,
        name: t.name,
        captain: t.leader,
        winProbability: FCS.core.num(t.stats?.winProbability),
        players: (t.roster || []).map((x) => ({
          id: x.id, nickname: x.nickname, elo: FCS.core.num(x.elo), level: FCS.core.num(x.gameSkillLevel), steamId: x.gameId,
        })),
      };
    };
    const maps = p.matchCustom?.tree?.map?.values?.value || p.voting?.map?.entities || [];
    const winner = p.results?.[0]?.winner || p.summaryResults?.winner || null;
    return {
      id: p.id, game: p.game, status: p.status,
      faction1: team("faction1"), faction2: team("faction2"),
      pool: maps.map((x) => ({ id: x.guid, name: x.name })),
      picked: p.voting?.map?.pick?.[0] || (maps.length === 1 ? maps[0].guid : null),
      winner: winner === "faction1" || winner === "faction2" ? winner : null,
      server: parseServer(p.clientCustom?.server),
    };
  }

  // Адреса сервера для підключення. Приймаємо лише звичайні адресу й порт, бо з них складається посилання.
  function parseServer(raw) {
    const ip = String(raw?.ip ?? "");
    const port = Number(raw?.port);
    return /^[a-z0-9.-]{4,253}$/i.test(ip) && port > 0 && port < 65536 ? `${ip}:${port}` : null;
  }

  const api = {
    match: async (matchId) => parseMatch(await get(`/match/v2/match/${id(matchId)}`, 4000)),
    stats: async (playerId) => parseStats(await get(`/stats/v1/stats/users/${id(playerId)}/games/cs2`, 10 * MINUTE)),
    // FACEIT приймає лише size=30 або size=100, на інші числа відповідає 403.
    rows: async (playerId, count) =>
      parseRows(await get(`/stats/v1/stats/time/users/${id(playerId)}/games/cs2?page=0&size=${count > 30 ? 100 : 30}`, 10 * MINUTE)),
    // Рейтинг і swing за останні 30 матчів (іншої кількості FACEIT не дає).
    // Запити йдуть по одному, а результат живе 15 хвилин, щоб не чекати після оновлення сторінки.
    // wanted: чи кімната ще відкрита, щоб не робити зайвих запитів.
    impact(playerId, wanted) {
      const run = async () => {
        if (!wanted()) return null;
        const key = "impact:" + playerId;
        const saved = (await chrome.storage.local.get(key))[key];
        if (saved && Date.now() - saved.t < IMPACT_TTL) return saved.rows;
        const rows = parseImpact(await request(`/statistics/v1/cs2/players/${id(playerId)}/match-rounds?limit=30`));
        if (!rows) return null;
        await chrome.storage.local.set({ [key]: { t: Date.now(), rows } });
        return rows;
      };
      const result = impactQueue.then(run);
      impactQueue = result.catch(() => {});
      return result;
    },
    liveVeto: async (matchId) => parseVeto(await get(`/democracy/v1/match/${id(matchId)}/history`, 4000)),
    // Країни всіх гравців одним запитом: { id гравця: "ua" }.
    countries: async (ids) =>
      Object.fromEntries(Object.values((await enqueue(() => request("/user-summary/v2/list", { ids })))?.payload || {}).map((x) => [x.id, x.country])),
    me: async () => (await get("/users/v1/sessions/me", 30 * MINUTE))?.payload?.id || null,

    // Для автоматизації. Ці запити йдуть повз чергу: на прийняття матчу є лише 30 секунд.
    // Матчі, у яких ти зараз береш участь: [{ id, state }].
    active: async () => {
      const lists = Object.values((await request(`/match/v1/matches/groupByState?userId=${id(await api.me())}`))?.payload || {});
      return lists.flat().filter((x) => x?.id).map((x) => ({ id: x.id, state: x.state }));
    },
    // Чи FACEIT зарахував твоє прийняття: true, false або null, якщо він цього не каже.
    checkedIn: async (matchId) => (await request(`/match/v2/match/${id(matchId)}`))?.payload?.checkIn?.checkedIn ?? null,
    // Запрошення в групу, які чекають на відповідь: [{ id, from: { id, nickname } }].
    async invites() {
      const me = await api.me();
      const list = (await request(`/lobby/v4/lobbies:searchByPendingMember?member_id=${id(me)}`))?.payload || [];
      return list.flatMap((x) => {
        const by = x.pending_players?.find((p) => p.id === me)?.invited_by_id;
        const from = x.current_players?.find((p) => p.id === by);
        return from?.nickname ? [{ id: x.id, from: { id: from.id, nickname: from.nickname } }] : [];
      });
    },
    // Чи є в групі ще хтось, крім тебе.
    inParty: async () =>
      ((await request(`/lobby/v4/lobbies:searchByMember?member_id=${id(await api.me())}`))?.payload || []).some((x) => x.current_players?.length > 1),
    isFriend: async (playerId) => {
      const me = await api.me();
      let cursor = "";
      for (let page = 0; page < 10; page += 1) {
        const { friends = [], next_cursor: next } = (await request(`/friends/v1/users/${id(me)}/friends?limit=100${cursor}`))?.payload || {};
        if (friends.some((x) => x.id === playerId)) return true;
        if (!next) break;
        cursor = "&cursor=" + id(next);
      }
      return false;
    },

    // Посилання для встановленої програми, як-от faceitac://. Сторінка лишається на місці.
    launch: (url) => (location.href = url),

    // Минулі вето капітана. Завершені матчі не змінюються, тож зберігаємо їх локально.
    async captainVetoes(playerId, rows, currentMatchId, limit = 8) {
      const found = [];
      const candidates = rows.filter((r) => r.captain && r.matchId !== currentMatchId).slice(0, 24).map((r) => r.matchId);
      const saved = await chrome.storage.local.get(candidates.map((x) => "veto:" + x));
      const load = async (matchId) => {
        const key = "veto:" + matchId;
        if (saved[key]) return saved[key];
        const steps = parseVeto(await get(`/democracy/v1/match/${id(matchId)}/history`, MINUTE));
        // Якщо в пулі була одна карта, вето не проводилося.
        const match = steps.length > 1 ? await api.match(matchId) : null;
        const item = { t: Date.now(), steps, faction1: match?.faction1.id || null };
        await chrome.storage.local.set({ [key]: item });
        return item;
      };
      // Беремо одразу стільки матчів, скільки ще бракує: зайвих запитів немає, а чекати менше.
      while (found.length < limit && candidates.length) {
        for (const item of await Promise.all(candidates.splice(0, limit - found.length).map(load)))
          if (item.steps.length > 1 && item.faction1)
            found.push({ faction: item.faction1 === playerId ? "faction1" : "faction2", steps: item.steps });
      }
      return found;
    },

    async prune() {
      const all = await chrome.storage.local.get(null);
      const old = Object.keys(all).filter((k) => {
        const ttl = k.startsWith("veto:") ? VETO_TTL : k.startsWith("impact:") ? IMPACT_TTL : Infinity;
        return Date.now() - all[k].t > ttl;
      });
      if (old.length) await chrome.storage.local.remove(old);
    },

    parseMatch, parseVeto,
  };

  FCS.api = api;
})(globalThis);
