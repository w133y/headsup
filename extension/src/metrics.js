// Каталог показників і тексти інтерфейсу.
(function (root) {
  "use strict";

  const int = (v) => String(Math.round(v));
  const f2 = (v) => v.toFixed(2);
  const f1 = (v) => v.toFixed(1);
  const pct = (v) => Math.round(v * 100) + "%";
  const pct100 = (v) => Math.round(v) + "%";
  const signed = (v) => (v > 0 ? "+" : "") + Math.round(v);
  // Значення Leetify показуємо без перерахунку, лише обрізаємо хвіст дробу.
  const asIs = (v) => String(Math.round(v * 1000) / 1000);
  // П'ять ступенів від слабкого до топового: червоний, оранжевий, білий, зелений, жовтий.
  // Порівнюємо округлене значення (step), щоб однакові на вигляд числа мали однаковий колір.
  const TONES = ["bad", "low", "", "good", "top"];
  const grade = (step, ...limits) => (v) => TONES[limits.filter((x) => Math.round(v / step) >= Math.round(x / step)).length];

  const swing = (v) => {
    const x = Math.round(v * 1000) / 10;
    return (x > 0 ? "+" : "") + (x || 0).toFixed(1) + "%"; // «|| 0» прибирає «-0.0%»
  };

  // c: { player, stats, pickedMap, leetify, cswatch } і поля core.view: { map, block, form, impact }.
  // При наведенні на карту block, form та impact стосуються цієї карти.
  const onMap = (c) => (c.map || c.pickedMap ? c.stats?.maps?.[c.map || c.pickedMap] : null);
  const m = (id, group, uk, en, get, fmt, tone, hintUk, hintEn) =>
    ({ id, group, label: { uk, en }, hint: { uk: hintUk || uk, en: hintEn || en }, get, fmt, tone });

  // Пороги приблизні: білий це звичайний рівень, жовтий трапляється рідко.
  const RATING = grade(0.01, 0.9, 0.97, 1.08, 1.2);
  const SWING = grade(0.001, -0.015, -0.005, 0.005, 0.015);
  const KD = grade(0.01, 0.85, 0.95, 1.1, 1.3);
  const ADR = grade(1, 65, 73, 83, 95);
  const HS = grade(1, 35, 42, 52, 60);
  const WINS = grade(0.01, 0.4, 0.47, 0.54, 0.62);
  const WINS_TOTAL = grade(0.01, 0.44, 0.48, 0.53, 0.57); // за весь час розкид менший

  const METRICS = [
    m("formRating", "form", "Рейтинг", "Rating", (c) => c.impact?.rating, f2, RATING, "FACEIT Rating (1.00 – середній рівень)", "FACEIT Rating (1.00 is average)"),
    m("swing", "form", "Swing", "Swing", (c) => c.impact?.swing, swing, SWING, "Round Swing (внесок у шанс виграти раунд)", "Round Swing (impact on round win chance)"),
    m("formKd", "form", "K/D", "K/D", (c) => c.form?.kd, f2, KD),
    m("formAdr", "form", "ADR", "ADR", (c) => c.form?.adr, int, ADR, "ADR, шкода за раунд", "ADR, damage per round"),
    m("formWinRate", "form", "Вінрейт", "Win rate", (c) => c.form?.winRate, pct, WINS),
    m("formKr", "form", "K/R", "K/R", (c) => c.form?.kr, f2, grade(0.01, 0.6, 0.66, 0.75, 0.85), "K/R, вбивств за раунд", "K/R, kills per round"),
    m("formKills", "form", "Кіли", "Kills", (c) => c.form?.kills, f1, grade(0.1, 12.5, 14.5, 17, 20), "Вбивств за матч", "Kills per match"),
    m("formHs", "form", "HS", "HS", (c) => c.form?.hs, pct100, HS, "Частка вбивств у голову", "Headshot kills"),
    m("formElo", "form", "± ELO", "± ELO", (c) => c.form?.eloDelta, signed, grade(1, -75, -24, 25, 100), "Зміна ELO за ці матчі", "ELO change over these matches"),
    m("streak", "form", "Серія", "Streak", (c) => c.form?.streak, signed, grade(1, -3, -1, 2, 4), "Перемоги (+) або поразки (-) поспіль", "Wins (+) or losses (-) in a row"),
    m("formLast", "form", "Останні 5", "Last 5", (c) => c.form?.last, null, null, "Останні 5 матчів: результат і рейтинг", "Last 5: result and rating"),

    m("swingT", "sides", "Swing T", "Swing T", (c) => c.impact?.swingT, swing, SWING, "Round Swing за T", "Round Swing on T side"),
    m("swingCt", "sides", "CT", "CT", (c) => c.impact?.swingCt, swing, SWING, "Round Swing за CT", "Round Swing on CT side"),
    m("ratingT", "sides", "Рейт. T", "Rating T", (c) => c.impact?.ratingT, f2, RATING, "FACEIT Rating за T", "FACEIT Rating on T side"),
    m("ratingCt", "sides", "CT", "CT", (c) => c.impact?.ratingCt, f2, RATING, "FACEIT Rating за CT", "FACEIT Rating on CT side"),

    m("entry", "duels", "Опени", "Opens", (c) => c.block?.entryRate, pct, null, "Раунди, де гравець брав першу дуель", "Rounds where the player took the opening duel"),
    m("entryWin", "duels", "Виграні", "Won", (c) => c.block?.entrySuccess, pct, grade(0.01, 0.42, 0.46, 0.53, 0.58), "Виграні перші дуелі", "Opening duels won"),
    m("clutch1", "duels", "1v1", "1v1", (c) => c.block?.clutch1v1, pct, null, "Виграні клатчі 1v1", "1v1 clutches won"),
    m("clutch2", "duels", "1v2", "1v2", (c) => c.block?.clutch1v2, pct, null, "Виграні клатчі 1v2", "1v2 clutches won"),
    m("sniper", "duels", "AWP", "AWP", (c) => c.block?.sniperRate, pct, null, "Частка вбивств з AWP і Scout", "Share of kills with sniper rifles"),

    m("flashes", "nades", "Флешки", "Flashes", (c) => c.block?.flashesPerRound, f2, null, "Флешок за раунд", "Flashes per round"),
    m("flashWin", "nades", "Влучні", "Hit", (c) => c.block?.flashSuccess, pct, null, "Флешки, що засліпили ворога", "Flashes that blinded an enemy"),
    m("flashed", "nades", "Засліплені", "Blinded", (c) => c.block?.flashedPerRound, f2, null, "Засліплених ворогів за раунд", "Enemies blinded per round"),
    m("utility", "nades", "Шкода", "Dmg", (c) => c.block?.utilityDamage, f1, null, "Шкода гранатами за раунд", "Grenade damage per round"),
    m("nadeDamage", "nades", "За гранату", "Per nade", (c) => c.block?.damagePerNade, int, null, "Шкода від однієї гранати", "Damage per grenade thrown"),
    m("nadeWin", "nades", "Влучні HE", "HE hit", (c) => c.block?.nadeSuccess, pct, null, "Гранати, що завдали шкоди", "Grenades that dealt damage"),

    m("elo", "general", "ELO", "ELO", (c) => c.player.elo, int),
    m("level", "general", "Рівень", "Level", (c) => c.player.level, int),
    m("matches", "general", "Матчі", "Matches", (c) => c.block?.matches ?? (c.map && c.stats ? 0 : null), int),
    m("winRate", "general", "Вінрейт заг.", "Win rate total", (c) => c.block?.winRate, pct, WINS_TOTAL),
    m("kd", "general", "K/D заг.", "K/D total", (c) => c.block?.kd, f2, KD),
    m("adr", "general", "ADR заг.", "ADR total", (c) => c.block?.adr, int, ADR),
    m("hs", "general", "HS заг.", "HS total", (c) => c.block?.hs, pct100, HS),

    m("mapMatches", "map", "Матчі (карта)", "Matches map", (c) => onMap(c)?.matches ?? (c.pickedMap && c.stats ? 0 : null), int),
    m("mapWinRate", "map", "Вінрейт (карта)", "Win rate map", (c) => onMap(c)?.winRate, pct, WINS),
    m("mapKd", "map", "K/D (карта)", "K/D map", (c) => onMap(c)?.kd, f2, KD),
    m("mapAdr", "map", "ADR (карта)", "ADR map", (c) => onMap(c)?.adr, int, ADR),

    m("leetAim", "leetify", "Aim", "Aim", (c) => c.leetify?.aim, asIs),
    m("leetPositioning", "leetify", "Pos", "Pos", (c) => c.leetify?.positioning, asIs, null, "Positioning", "Positioning"),
    m("leetUtility", "leetify", "Utility", "Utility", (c) => c.leetify?.utility, asIs),
    m("leetClutch", "leetify", "Clutch", "Clutch", (c) => c.leetify?.clutch, asIs),
    m("leetOpening", "leetify", "Opening", "Opening", (c) => c.leetify?.opening, asIs),
    m("leetCt", "leetify", "CT", "CT", (c) => c.leetify?.ct_leetify, asIs),
    m("leetT", "leetify", "T", "T", (c) => c.leetify?.t_leetify, asIs),

    m("trust", "cswatch", "Довіра", "Trust", (c) => c.cswatch?.score, int, grade(1, 25, 40, 75, 90)),
    m("bans", "cswatch", "Бани", "Bans", (c) => c.cswatch?.bans, int, (v) => (v > 0 ? "bad" : "")),
  ];

  // Коротке пояснення для підказки: що це число означає. Однакові показники мають спільний текст.
  const ABOUT = {};
  const about = (ids, uk, en) => ids.split(" ").forEach((id) => (ABOUT[id] = { uk, en }));
  about("formRating", "Загальна оцінка гри від FACEIT. 1.00 – рівень середнього гравця.", "FACEIT's overall score for a player's game. 1.00 is average.");
  about("ratingT", "FACEIT Rating лише в раундах за T. 1.00 – рівень середнього гравця.", "FACEIT Rating in T rounds only. 1.00 is average.");
  about("ratingCt", "FACEIT Rating лише в раундах за CT. 1.00 – рівень середнього гравця.", "FACEIT Rating in CT rounds only. 1.00 is average.");
  about("swing", "Round Swing: наскільки гравець у середньому змінює шанс команди виграти раунд. Плюс – допомагає, мінус – заважає.", "Round Swing: how much the player shifts the team's chance to win a round, on average. Plus helps, minus hurts.");
  about("swingT", "Round Swing лише в раундах за T: наскільки гравець змінює шанс команди виграти раунд.", "Round Swing in T rounds only: how much the player shifts the team's chance to win a round.");
  about("swingCt", "Round Swing лише в раундах за CT: наскільки гравець змінює шанс команди виграти раунд.", "Round Swing in CT rounds only: how much the player shifts the team's chance to win a round.");
  about("formKd kd mapKd", "Відношення вбивств до смертей. Більше 1 означає, що гравець частіше вбиває, ніж гине.", "Kills divided by deaths. Above 1 means more kills than deaths.");
  about("formAdr adr mapAdr", "Скільки шкоди гравець завдає в середньому за раунд.", "Average damage the player deals per round.");
  about("formWinRate winRate mapWinRate", "Частка матчів, які гравець виграв.", "Share of matches the player won.");
  about("formKr", "Скільки вбивств гравець робить у середньому за раунд.", "Average kills per round.");
  about("formKills", "Скільки вбивств гравець робить у середньому за матч.", "Average kills per match.");
  about("formHs hs", "Яка частка вбивств припадає на постріли в голову.", "Share of kills that were headshots.");
  about("formElo", "Скільки ELO гравець набрав або втратив за ці матчі.", "How much ELO the player gained or lost over these matches.");
  about("streak", "Скільки матчів поспіль гравець виграв (+) або програв (-).", "How many matches in a row the player has won (+) or lost (-).");
  about("formLast", "П'ять останніх матчів. Колір – результат, висота – рейтинг.", "The last five matches. Colour shows the result, height shows the rating.");
  about("entry", "Як часто гравець бере першу дуель раунду.", "Share of rounds where the player took the first duel of the round.");
  about("entryWin", "Як часто гравець виграє першу дуель раунду.", "Share of those first duels the player won.");
  about("clutch1", "Як часто гравець виграє раунд, коли лишився сам проти одного.", "How often the player wins the round when left alone against one enemy.");
  about("clutch2", "Як часто гравець виграє раунд, коли лишився сам проти двох.", "How often the player wins the round when left alone against two enemies.");
  about("sniper", "Частка вбивств з AWP і Scout. Що вона більша, то частіше гравець грає снайпером.", "Share of kills with sniper rifles. A high number means the player is a sniper.");
  about("flashes", "Скільки флешок гравець кидає в середньому за раунд.", "How many flashbangs the player throws per round, on average.");
  about("flashWin", "Частка флешок, що засліпили ворога.", "Share of flashbangs that blinded an enemy.");
  about("flashed", "Скількох ворогів гравець засліплює в середньому за раунд.", "How many enemies the player blinds per round, on average.");
  about("utility", "Скільки шкоди гравець завдає гранатами в середньому за раунд.", "Average grenade damage per round.");
  about("nadeDamage", "Скільки шкоди в середньому завдає одна кинута граната.", "Average damage from one thrown grenade.");
  about("nadeWin", "Частка гранат, що завдали шкоди.", "Share of grenades that dealt damage.");
  about("elo", "Очки рейтингу FACEIT: додаються за перемогу і знімаються за поразку.", "FACEIT ranking points: a win adds some, a loss takes some away.");
  about("level", "Рівень FACEIT від 1 до 10. Залежить від ELO.", "FACEIT level from 1 to 10, based on ELO.");
  about("matches", "Скільки матчів CS2 гравець зіграв на FACEIT.", "How many CS2 matches the player has played on FACEIT.");
  about("mapMatches", "Скільки матчів гравець зіграв на цій карті. Що їх менше, то менш надійні числа.", "How many matches the player has on this map. The fewer there are, the less the numbers mean.");
  about("leetAim", "Оцінка стрільби від Leetify, від 0 до 100.", "Leetify's aim score, from 0 to 100.");
  about("leetPositioning", "Оцінка вибору позицій від Leetify, від 0 до 100.", "Leetify's positioning score, from 0 to 100.");
  about("leetUtility", "Оцінка використання гранат від Leetify, від 0 до 100.", "Leetify's utility score, from 0 to 100.");
  about("leetClutch", "Оцінка клатчів від Leetify. Більше означає краще.", "Leetify's clutch score. Higher is better.");
  about("leetOpening", "Оцінка перших дуелей від Leetify. Більше означає краще.", "Leetify's opening duel score. Higher is better.");
  about("leetCt", "Рейтинг Leetify за CT. Більше означає краще.", "Leetify rating on CT side. Higher is better.");
  about("leetT", "Рейтинг Leetify за T. Більше означає краще.", "Leetify rating on T side. Higher is better.");
  about("trust", "Оцінка довіри до акаунта від CSWatch. Вона приблизна й нічого не доводить.", "CSWatch's trust score for the account. It is an estimate and proves nothing.");
  about("bans", "Скільки банів цього акаунта відомо CSWatch.", "How many bans CSWatch has on record for this account.");
  for (const x of METRICS) x.about = ABOUT[x.id];

  // Ці показники FACEIT дає лише за останні 30 матчів, окремим повільним запитом.
  const IMPACT_METRICS = ["formRating", "swing", "swingT", "swingCt", "ratingT", "ratingCt"];

  // Групи дрібніших чисел під головними, у типовому порядку.
  const GROUPS = ["general", "map", "sides", "duels", "nades", "leetify", "cswatch"];

  const PRESETS = {
    minimum: ["formRating", "swing", "formKd", "formAdr", "formWinRate", "formLast"],
    standard: [
      "formRating", "swing", "formKd", "formAdr", "formWinRate", "formLast",
      "entry", "entryWin", "clutch1", "sniper",
      "flashes", "flashWin", "utility",
    ],
    // Без повторів: K/D, ADR та інші тут уже є за останні матчі.
    all: METRICS.filter((x) => !["leetify", "cswatch", "map"].includes(x.group) && !["winRate", "kd", "adr", "hs"].includes(x.id)).map((x) => x.id),
  };

  // Зворотний бік плашки: усе, чого немає спереду. ELO і рівень FACEIT показує сам, карти зі статистикою йдуть таблицею.
  const backOf = (front) =>
    METRICS.filter((x) => !["leetify", "cswatch", "map"].includes(x.group) && !["formLast", "elo", "level"].includes(x.id) && !front.includes(x.id)).map((x) => x.id);

  const TEXT = {
    uk: {
      general: "За весь час", form: "Останні матчі", map: "На вибраній карті", sides: "За T і CT", duels: "Дуелі та клатчі за весь час", nades: "Гранати за весь час",
      leetify: "Leetify", cswatch: "Акаунт (CSWatch)",
      roles: { sniper: "Снайпер", star: "Зірка", opener: "Опенер", support: "Сапорт", lurker: "Люркер", clutcher: "Клатчер", baiter: "Байтер", rifler: "Ріфлер" },
      why: {
        sniper: (b) => `${pct(b.sniperRate)} вбивств зі снайперських гвинтівок`,
        star: (b) => `K/D ${f2(b.kd)}, ADR ${int(b.adr)}`,
        opener: (b) => `Бере першу дуель у ${pct(b.entryRate)} раундів`,
        support: (b) => `За раунд кидає ${f2(b.flashesPerRound)} флешки й завдає гранатами ${f1(b.utilityDamage)} шкоди`,
        lurker: (b) => `Це припущення: у першу дуель іде лише у ${pct(b.entryRate)} раундів, зате виграє ${pct(b.clutch1v1)} клатчів 1v1`,
        clutcher: (b) => `Виграє ${pct(b.clutch1v1)} клатчів 1v1 і ${pct(b.clutch1v2)} клатчів 1v2`,
        baiter: (b, r) => `Це припущення: у першу дуель іде лише у ${pct(b.entryRate)} раундів, K/D ${f2(r.kd)}, але swing ${swing(r.swing)}`,
        rifler: () => "Без вираженої спеціалізації",
      },
      roleOverall: "Загалом", noData: "Замало даних",
      win: "Перемога", winLeft: "Перемога лівої команди", ban: "Бан суперника", banLeft: "Бан правої команди", picked: "Випаде",
      odds: "Шанс перемоги на картах", us: "Твоя команда", them: "Суперник", left: "Ліва команда", right: "Права команда", banTile: "бан", playedTile: "випаде", banned: "Забанено",
      lowData: "Замало даних: в одній із команд менш ніж троє гравців зіграли на цій карті хоча б 10 матчів",
      approx: "Приблизна оцінка", banByStrength: "Історії вето немає, тому бан оцінено за силою команд на картах", vetoes: "Враховано минулих вето капітана",
      count: { one: "матч", few: "матчі", many: "матчів", other: "матчу" }, recent: "Останні", onMap: "усього", impactOnMap: "Лише останні матчі на цій карті", only: "лише",
      today: "Сьогодні", hours: "За 8 годин", notPlayed: "матчів ще не було", versusUsual: "до норми", lastResults: "Рейтинг в останніх матчах", newestFirst: "В – виграш, П – поразка, найновіші зліва. Що вищий стовпчик, то вищий рейтинг.", won: "В", lost: "П",
      todayHint: "Середній рейтинг за цей час порівняно з попередніми матчами гравця. Середина шкали – його звичний рівень.",
      loading: "Завантаження…", blocked: "FACEIT відмовив у доступі до статистики",
      together: (all, won) => `Разом: ${all}, виграно ${won}`, against: (all, won) => `Проти: ${all}, виграно ${won}`, togetherHint: "Ви вже зустрічалися", togetherNote: "Рахуємо збіги у ваших останніх 100 матчах. Перемоги – твої.",
      note: "Нотатка", addNote: "Додати нотатку про гравця", editNote: "Змінити нотатку", noteFor: (nick) => `Нотатка про ${nick}`, notePlace: "Наприклад: класно комунікує", noteHint: "Її бачиш лише ти. Enter – зберегти, Esc – скасувати.", save: "Зберегти", remove: "Видалити",
      auto: {
        cancel: "Скасувати", close: "Закрити", byList: "За твоїм списком", byChance: (p) => `Шанс перемоги тут ${p}`,
        match: "Матч знайдено, зараз прийму", accepted: "Матч прийнято", acceptFailed: "Матч не прийнято", acceptYourself: "HeadsUp не зміг натиснути кнопку. Прийми матч на FACEIT сам, поки є час.",
        invite: (nick) => `${nick} кличе в групу, зараз прийму`,
        ban: (name) => `Баню ${name}`, pick: (name) => `Вибираю ${name}`, vetoNote: "Якщо скасувати, до кінця цього матчу голосуватимеш сам.", vetoFailed: "Голос не зараховано", vetoYourself: "HeadsUp не зміг проголосувати. Вибери на FACEIT сам.",
        connect: "Сервер готовий, підключаюся", connectNote: "Відкриється FACEIT Anti-Cheat, а з ним і гра.", connectNow: "Підключитися",
      },
      positions: "Позиції", positionsHint: "Відкрити FaceitScout: теплові карти позицій (у безкоштовній версії розмиті)",
      analyserHint: "Відкрити Faceit Analyser", more: "Докладніше", flip: "Перевернути: більше статистики", flipBack: "Перевернути назад", maps: "Карта", mapsWin: "Вінрейт", mapsCount: "Матчі", noMaps: "Ще немає матчів на картах", ad: "Реклама від HeadsUp", hideAd: "Сховати рекламу", error: "Не вдалося отримати дані FACEIT", login: "Увійди на FACEIT, щоб бачити статистику",
    },
    en: {
      general: "All time", form: "Recent matches", map: "On the picked map", sides: "T and CT sides", duels: "Duels and clutches, all time", nades: "Grenades, all time",
      leetify: "Leetify", cswatch: "Account (CSWatch)",
      roles: { sniper: "Sniper", star: "Star player", opener: "Opener", support: "Support", lurker: "Lurker", clutcher: "Clutcher", baiter: "Baiter", rifler: "Rifler" },
      why: {
        sniper: (b) => `${pct(b.sniperRate)} of kills with sniper rifles`,
        star: (b) => `K/D ${f2(b.kd)}, ADR ${int(b.adr)}`,
        opener: (b) => `Takes the opening duel in ${pct(b.entryRate)} of rounds`,
        support: (b) => `${f2(b.flashesPerRound)} flashes and ${f1(b.utilityDamage)} grenade damage per round`,
        lurker: (b) => `A guess: opening duel in only ${pct(b.entryRate)} of rounds, ${pct(b.clutch1v1)} of 1v1s won`,
        clutcher: (b) => `Wins ${pct(b.clutch1v1)} of 1v1s and ${pct(b.clutch1v2)} of 1v2s`,
        baiter: (b, r) => `A guess: opening duel in only ${pct(b.entryRate)} of rounds, K/D ${f2(r.kd)} but swing ${swing(r.swing)}`,
        rifler: () => "No clear specialisation",
      },
      roleOverall: "Overall", noData: "Not enough data",
      win: "Win", winLeft: "Left team wins", ban: "Enemy ban", banLeft: "Right team bans", picked: "Played",
      odds: "Win chance by map", us: "Your team", them: "Opponents", left: "Left team", right: "Right team", banTile: "ban", playedTile: "play", banned: "Banned",
      lowData: "Not enough data: fewer than three players on a team have 10+ matches on this map",
      approx: "Rough estimate", banByStrength: "No veto history: estimated from map strength", vetoes: "Captain vetoes used",
      count: { one: "match", other: "matches" }, recent: "Last", onMap: "all time", impactOnMap: "Recent matches on this map only", only: "only",
      today: "Today", hours: "Last 8 hours", notPlayed: "no matches yet", versusUsual: "vs usual", lastResults: "Rating in recent matches", newestFirst: "W is a win, L is a loss, newest first. The taller the bar, the higher the rating.", won: "W", lost: "L",
      todayHint: "Average rating over this period compared with this player's earlier matches. The middle of the scale means the usual level.",
      loading: "Loading…", blocked: "FACEIT refused access to the stats",
      together: (all, won) => `Together: ${all}, ${won} won`, against: (all, won) => `Against: ${all}, ${won} won`, togetherHint: "You have met before", togetherNote: "Counted across the last 100 matches of both of you. Wins are yours.",
      note: "Note", addNote: "Add a note about this player", editNote: "Edit the note", noteFor: (nick) => `Note about ${nick}`, notePlace: "For example: great comms", noteHint: "Only you can see it. Enter saves, Esc cancels.", save: "Save", remove: "Delete",
      auto: {
        cancel: "Cancel", close: "Close", byList: "From your list", byChance: (p) => `Your win chance here is ${p}`,
        match: "Match found, accepting", accepted: "Match accepted", acceptFailed: "Match not accepted", acceptYourself: "HeadsUp could not press the button. Accept the match on FACEIT yourself while there is time.",
        invite: (nick) => `${nick} invites you to a party, accepting`,
        ban: (name) => `Banning ${name}`, pick: (name) => `Picking ${name}`, vetoNote: "If you cancel, you vote yourself until this match ends.", vetoFailed: "Vote not counted", vetoYourself: "HeadsUp could not vote. Choose on FACEIT yourself.",
        connect: "Server ready, connecting", connectNote: "FACEIT Anti-Cheat opens and starts the game.", connectNow: "Connect now",
      },
      positions: "Positions", positionsHint: "Open FaceitScout: position heatmaps (blurred on the free plan)",
      analyserHint: "Open Faceit Analyser", more: "More stats", flip: "Flip: more stats", flipBack: "Flip back", maps: "Map", mapsWin: "Win", mapsCount: "Games", noMaps: "No matches on maps yet", ad: "Ad from HeadsUp", hideAd: "Hide this ad", error: "Could not load FACEIT data", login: "Log in to FACEIT to see stats",
    },
  };

  root.FCS = Object.assign(root.FCS || {}, {
    METRICS, IMPACT_METRICS, GROUPS, PRESETS, backOf, TEXT,
    metricById: Object.fromEntries(METRICS.map((x) => [x.id, x])),
    format: { pct, f2, int, grade, winTone: WINS, kdTone: KD },
  });
})(globalThis);
