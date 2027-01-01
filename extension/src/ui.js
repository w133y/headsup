// Малювання. Текст зі сторінки чи API потрапляє в DOM лише як текст, без innerHTML.
(function (root) {
  "use strict";
  const FCS = root.FCS;
  const { pct, f2 } = FCS.format;

  const TONES = Object.entries(FCS.settings.COLORS).filter(([k]) => k !== "tint");
  const CSS = `
    :host { all: initial; display: block; ${TONES.map(([k, v]) => `--${k}: var(--fcs-${k}, ${v});`).join(" ")} }
    * { box-sizing: border-box; }
    /* !important: інакше скидання стилів на сторінці (* { margin: 0 }) сильніше за :host, і прапор прилипає до ніка */
    :host([data-fcs=flag]) { display: inline-block !important; margin: 0 1px 0 7px !important; vertical-align: -2px !important; }
    :host([data-fcs=flag][data-place=before]) { margin: 0 7px 0 1px !important; }
    .flag { display: block; width: 18px; height: 13px; border-radius: 2px; box-shadow: 0 0 0 1px #ffffff2e; cursor: help; }
    .strip, .mapline, .panel { font: 12px/1.3 "Segoe UI", Roboto, Arial, sans-serif; color: #f2f2f2; }
    .strip, .mapline { overflow: hidden; background: var(--fcs-surface, #161616); border: 1px solid var(--fcs-edge, #282828); border-radius: 6px; margin: 4px 0 10px; }
    .mapline { position: relative; }
    .strip { padding: 8px 10px 10px; transition: border-color .2s; } /* без position: аватар FACEIT звисає на плашку і має бути зверху */
    .strip.on-map { border-color: var(--accent); }
    :host([data-joined]) .strip { margin: 0 0 6px; padding-top: 15px; border-top: 0; border-radius: 0 0 4px 4px; }
    .bad { color: var(--bad); } .low { color: var(--low); } .good { color: var(--good); } .top { color: var(--top); }
    /* Топові числа і старплеєр блищать: золотий градієнт, сяйво і відблиск, що пробігає раз на кілька секунд. */
    .value.top { width: max-content; color: transparent; background: linear-gradient(105deg, var(--top) 42%, #ffffff 50%, var(--top) 58%) 100% 0 / 400% 100%; -webkit-background-clip: text; background-clip: text;
      filter: drop-shadow(0 0 4px color-mix(in srgb, var(--top) 60%, transparent)); animation: shine 3.5s ease-in-out infinite; }
    .badge.star { position: relative; overflow: hidden; background: linear-gradient(135deg, color-mix(in srgb, var(--top) 40%, white), var(--top) 45%, color-mix(in srgb, var(--top) 80%, #b45309)); box-shadow: 0 0 9px 1px color-mix(in srgb, var(--top) 55%, transparent); }
    .badge.star::after { content: ""; position: absolute; top: -20%; left: 0; width: 45%; height: 140%; background: linear-gradient(90deg, #fff0, #ffffffe6, #fff0); transform: translateX(-160%) skewX(-20deg); animation: glint 3.5s ease-in-out infinite; }
    @keyframes shine { 0% { background-position: 100% 0; } 45%, 100% { background-position: 0 0; } }
    @keyframes glint { 0% { transform: translateX(-160%) skewX(-20deg); } 45%, 100% { transform: translateX(320%) skewX(-20deg); } }
    @media (prefers-reduced-motion: reduce) { .value.top, .badge.star::after { animation: none; } } .muted { color: #9a9a9a; font-weight: 400; } .value.bad { color: var(--bad); } .value.low { color: var(--low); } .value.good { color: var(--good); } .value.muted { color: #9a9a9a; }

    .head { display: flex; align-items: center; gap: 8px; min-height: 28px; }
    .badges { display: flex; gap: 3px; }
    .badge { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; color: #141414; background: #3a3a3a; cursor: help; }
    .badge svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .badge.sniper { background: #a78bfa; } .badge.opener { background: #fb923c; }
    .badge.support { background: #2dd4bf; } .badge.lurker { background: #60a5fa; } .badge.clutcher { background: #a3e635; } .badge.baiter { background: #f472b6; } .badge.rifler { background: #b4b4b4; } .badge.none { color: #d0d0d0; font-weight: 600; }
    .badge.star svg, .badge.support svg, .badge.clutcher svg { fill: currentColor; stroke-width: 1.5; }
    .who { flex: 1; min-width: 0; }
    .who div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .title { font-weight: 600; font-size: 13px; }
    .sub { color: #9a9a9a; font-size: 11px; }
    .on-map .sub { color: color-mix(in srgb, var(--accent) 70%, white); }
    .pips { position: relative; display: flex; align-items: flex-end; gap: 3px; height: 28px; padding: 0 3px; cursor: help; }
    .pips::before { content: ""; position: absolute; left: 0; right: 0; bottom: 14px; border-top: 1px dashed #5a5a5a; }
    .pips i { position: relative; width: 6px; border-radius: 2px 2px 0 0; } .pips .w { background: var(--good); } .pips .l { background: var(--bad); }
    .pips .unknown { opacity: .4; }

    .label { display: block; color: #9a9a9a; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .value { display: block; color: var(--avg); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .main { display: grid; grid-template-columns: 62px repeat(4, minmax(0, 1fr)); gap: 6px 4px; margin-top: 8px; }
    .main .value { font-size: 16px; line-height: 1.2; }
    .more { overflow: hidden; margin-top: 8px; }
    .more > div { display: flex; flex-wrap: wrap; gap: 6px 0; margin-left: -11px; }
    .group { display: flex; flex-wrap: wrap; gap: 6px 10px; padding: 0 10px; border-left: 1px solid #333; }
    .group > span { flex: none; min-width: 24px; }
    .group a { align-self: end; }

    .foot { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-top: 8px; color: #9a9a9a; font-size: 11px; white-space: nowrap; }
    .foot .value { display: inline; margin-left: 5px; }
    .foot > span:first-child { cursor: help; }
    .links { display: flex; gap: 10px; margin-left: auto; }
    a { color: #c9c9c9; font-size: 11px; text-decoration: underline; text-decoration-color: #5a5a5a; text-underline-offset: 2px; }
    a:hover { color: #fff; text-decoration-color: currentColor; } a:focus-visible { outline: 2px solid #ff6a1f; outline-offset: 1px; }

    .memo { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 6px; color: #b8b8b8; font-size: 11px; } .memo span { cursor: help; }
    .memo .note { flex: 1 1 100%; padding-left: 7px; border-left: 2px solid var(--accent); color: #f2f2f2; font-size: 12px; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
    .tools { display: flex; } .tools .on { color: var(--accent); }
    :host([data-joined]) .tools { flex-direction: column; justify-content: flex-end; align-self: flex-start; height: 43px; margin-top: -15px; } :host([data-joined]) .tools button { height: 21px; } /* у вільному куті над шапкою */

    .flips { cursor: pointer; user-select: none; } .flips:hover .turn { color: #f2f2f2; }
    .turn, .pen { display: grid; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 4px; background: none; color: #8a8a8a; cursor: pointer; }
    .turn svg, .pen svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .turn:focus-visible, .pen:focus-visible { outline: 2px solid var(--accent); } .pen:hover { color: #f2f2f2; }
    .maps { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; margin-top: 8px; padding-top: 6px; border-top: 1px solid #333; font-size: 11px; font-variant-numeric: tabular-nums; }
    .maps > div { display: grid; grid-template-columns: minmax(0, 1fr) repeat(3, auto); gap: 1px 6px; align-content: start; text-align: right; }
    .maps > div > :nth-child(4n + 1) { text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .maps .value { font-size: 11px; justify-self: end; } .maps .here { color: color-mix(in srgb, var(--accent) 70%, white); } .maps .count { color: #9a9a9a; }

    .scale { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: #2a2a2a; }
    .face > .scale { position: relative; margin: 6px -10px -10px; }
    .scale::after { content: ""; position: absolute; left: 50%; top: 0; width: 2px; height: 100%; margin-left: -1px; background: #d0d0d0; }
    .scale i { position: absolute; top: 0; height: 100%; min-width: 3px; background: currentColor; }

    .mapline { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0 10px; padding: 5px 10px 8px; color: #9a9a9a; font-size: 11px; cursor: help; }
    .mapline b { color: #f2f2f2; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .mapline b.good { color: var(--good); } .mapline b.bad { color: var(--bad); }
    .mapline .scale { height: 3px; color: #8a8a8a; } .mapline .scale.good { color: var(--good); } .mapline .scale.bad { color: var(--bad); }
    .mapline .scale::after { background: #161616; }
    /* Діаграма: сітка посередині, підписи карт по колу. 66px збоку і 64px згори лишають місце для підписів 62x58. */
    .radar { padding: 8px 6px; margin: 4px 0 10px; background: var(--fcs-surface, #161616); border: 1px solid var(--fcs-edge, #282828); border-radius: 6px; font: 11px/1.3 "Segoe UI", Roboto, Arial, sans-serif; color: #9a9a9a; }
    .radar .title { color: #f2f2f2; text-align: center; margin-bottom: 6px; }
    .web { position: relative; max-width: var(--web, 380px); margin: 0 auto; }
    .web svg { display: block; width: calc(100% - 132px); margin: 0 66px; padding: 64px 0; box-sizing: content-box; overflow: visible; }
    .web svg * { vector-effect: non-scaling-stroke; }
    .grid { fill: none; stroke: #ffffff2e; } .grid.half { stroke: #ffffff8c; stroke-dasharray: 3 3; }
    .shape { stroke-width: 1.5; stroke-linejoin: round; } .shape.them { fill: #b4b4b447; stroke: #b4b4b4; } .shape.us { fill: color-mix(in srgb, var(--accent) 45%, transparent); stroke: var(--accent); }
    .dot { fill: var(--accent); }
    .tile { position: absolute; display: grid; align-content: center; justify-items: center; width: 62px; height: 58px; padding: 0; transform: translate(-50%, -50%); border: 0; border-radius: 6px; background: none; color: #9a9a9a; font: 10px/1.25 "Segoe UI", Roboto, Arial, sans-serif; font-variant-numeric: tabular-nums; cursor: help; transition: background .2s; }
    .tile .name { color: #f2f2f2; font-size: 12px; font-weight: 600; } .tile b { color: #f2f2f2; font-size: 15px; line-height: 1.2; } .tile b.good { color: var(--good); } .tile b.bad { color: var(--bad); }
    .tile:hover, .tile.here { background: color-mix(in srgb, var(--accent) 22%, transparent); } .tile:focus-visible { outline: 2px solid var(--accent); }
    .tile.out .name { color: #7a7a7a; text-decoration: line-through; } .tile.out b { color: var(--bad); }
    .key { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 14px; } .key span::before { content: ""; display: inline-block; width: 9px; height: 9px; margin-right: 5px; border-radius: 2px; background: #b4b4b4; }
    .key .us::before { background: var(--accent); } .key .half::before { width: 14px; height: 0; border-top: 1px dashed #b4b4b4; border-radius: 0; background: none; vertical-align: 3px; }
    .promo { padding-bottom: 5px; align-items: baseline; cursor: auto; } .promo a { flex: 1 1 100%; color: #f2f2f2; font-size: 12px; }
    .promo button { margin-left: auto; padding: 0 4px; border: 0; background: none; color: inherit; font: inherit; font-size: 14px; line-height: 1; cursor: pointer; } .promo button:hover { color: #fff; }
    .promo button:focus-visible { outline: 2px solid var(--accent); }
    .panel { position: fixed; left: 12px; bottom: 12px; z-index: 2147482000; width: 420px; max-height: 70vh; overflow: auto; background: #0f0f0f; border: 1px solid #3a3a3a; border-radius: 6px; padding: 10px; }
    .panel .name { display: flex; align-items: center; gap: 7px; font-weight: 600; margin-top: 4px; }
  `;

  // Фон завжди темний відтінок вибраного кольору: ніки на FACEIT білі й мають читатися.
  const mix = (hex, share, base) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * share + base * (1 - share))).join(", ")})`;
  const surface = (tint) => (tint ? { surface: mix(tint, 0.18, 18), edge: mix(tint, 0.45, 36) } : null);

  // Кольори користувача. natural: фон і рамка картки FACEIT, якщо тему не вибрано.
  function theme(el, colors, natural) {
    for (const [k] of TONES) el.style.setProperty("--fcs-" + k, colors[k]);
    const x = surface(colors.tint) || natural;
    for (const k of ["surface", "edge"]) x ? el.style.setProperty("--fcs-" + k, x[k]) : el.style.removeProperty("--fcs-" + k);
  }

  const h = (tag, attrs, ...children) => fill(document.createElement(tag), attrs, children);
  const svg = (tag, attrs, ...children) => fill(document.createElementNS("http://www.w3.org/2000/svg", tag), attrs, children);
  function fill(el, attrs, children) {
    for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined && v !== "") el.setAttribute(k, v);
    for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }

  // Прості іконки 24x24, намальовані для цього розширення.
  const ICONS = {
    sniper: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v8M12 15v8M1 12h8M15 12h8",
    star: "M12 2l3 7 7 .6-5.4 4.6 1.7 7.2L12 17.5l-6.3 3.9 1.7-7.2L2 9.6 9 9z",
    opener: "M13 4h7v16h-7M3 12h11M10 8l4 4-4 4",
    support: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
    lurker: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
    clutcher: "M13 2L5 13.5h6L10 22l9-12h-6.5z",
    baiter: "M15 7v8a5 5 0 0 1-10 0v-4l4 3M15 3a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
    rifler: "M8 21h8V11c0-5-4-9-4-9s-4 4-4 9zM8 16h8",
    pen: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4",
    turn: "M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4",
  };
  function icon(id) {
    return svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d: ICONS[id] }));
  }

  // ---------- Підказка ----------

  // Одна на сторінку і поза плашками, бо вони обрізають усе, що виходить за край.
  // Елемент із tip(...) показує при наведенні назву, пояснення і дрібнішим шрифтом примітку.
  // Підказка стає над елементом, а з data-below під ним. data-narrow робить її вузькою.
  const tip = (title, text, note) => ({ "data-tip": title, "data-text": text, "data-note": note });
  const TIP_CSS = `
    :host { all: initial; position: fixed; left: 0; top: 0; z-index: 2147483000; pointer-events: none; }
    :host([hidden]) { display: none; }
    div { box-sizing: border-box; max-width: 260px; padding: 7px 10px 8px; background: #232323; border: 1px solid #4a4a4a; border-radius: 6px; box-shadow: 0 4px 16px #000a; color: #e4e4e4; font: 12px/1.4 "Segoe UI", Roboto, Arial, sans-serif; white-space: pre-line; }
    .narrow { max-width: 176px; } b { display: block; color: #fff; font-weight: 600; } small { display: block; margin-top: 3px; color: #a8a8a8; font-size: 11px; }
  `;
  let tipHost = null;
  let tipFor = null; // елемент, на який наведено
  let tipTimer = null;
  let tipClosed = 0;

  function hideTip() {
    clearTimeout(tipTimer);
    if (tipHost && !tipHost.hidden) {
      tipHost.hidden = true;
      tipClosed = Date.now();
    }
    tipFor = null;
  }

  function showTip() {
    if (!tipFor?.isConnected) return hideTip();
    if (!tipHost) {
      tipHost = document.createElement("div");
      tipHost.className = "fcs-tip";
      tipHost.attachShadow({ mode: "open" }).append(h("style", {}, TIP_CSS), h("div", { role: "tooltip" }));
    }
    if (!tipHost.isConnected) document.body.append(tipHost);
    const { tip: title, text, note } = tipFor.dataset;
    const box = tipHost.shadowRoot.lastChild;
    box.classList.toggle("narrow", "narrow" in tipFor.dataset);
    box.replaceChildren(h("b", {}, title), text || "", ...(note ? [h("small", {}, note)] : []));
    tipHost.hidden = false;
    tipHost.style.translate = "0 0";
    const at = tipFor.getBoundingClientRect();
    const own = tipHost.getBoundingClientRect();
    const x = Math.max(8, Math.min(document.documentElement.clientWidth - own.width - 8, at.left + (at.width - own.width) / 2));
    const above = at.top - own.height - 6;
    const below = at.bottom + 6;
    const fits = below + own.height + 8 <= document.documentElement.clientHeight;
    const y = above < 8 || ("below" in tipFor.dataset && fits) ? below : above;
    tipHost.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  }

  // Перша підказка чекає мить, щоб не блимати під рухомим курсором. Сусідні відкриваються одразу.
  function tips(root) {
    root.addEventListener("pointerover", (e) => {
      const el = e.target.closest?.("[data-tip]");
      if (!el || el === tipFor) return;
      const wait = Date.now() - tipClosed < 300 ? 0 : 200;
      hideTip();
      tipFor = el;
      tipTimer = setTimeout(showTip, wait);
    });
    root.addEventListener("pointerout", (e) => tipFor && !tipFor.contains(e.relatedTarget) && hideTip());
    root.addEventListener("pointerdown", hideTip);
  }
  addEventListener("scroll", () => tipFor && hideTip(), { capture: true, passive: true });

  function host(kind) {
    const el = document.createElement("div");
    el.className = "fcs-host";
    el.dataset.fcs = kind;
    tips(el.attachShadow({ mode: "open" }));
    return el;
  }

  // Нові числа проявляються плавно, хвилею зліва направо й згори вниз. Те, що не змінилося, стоїть на місці.
  const looks = (x) => [x.className, x.textContent, ...[x, ...x.children].map((c) => c.getAttribute("aria-label"))].join();
  function refresh(old, next) {
    const parts = () => [...old.querySelectorAll(".value, .label, .title, .sub, .pips, .badges")];
    const before = parts().map(looks);
    old.className = next.className; // той самий елемент, тож рамка змінює колір плавно
    old.onclick = next.onclick;
    old.replaceChildren(...next.childNodes);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches; // тоді лише проявляємо, без руху і хвилі
    parts().filter((x, i) => looks(x) !== before[i]).forEach((x, i) =>
      x.animate([{ opacity: 0, transform: still ? "none" : "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: still ? 0 : Math.min(i * 10, 120), easing: "cubic-bezier(.2, .7, .3, 1)", fill: "backwards" }));
  }

  // Стилі створюємо раз на блок, далі міняємо лише вміст.
  function paint(el, ...nodes) {
    let style = el.shadowRoot.querySelector("style");
    if (!style) {
      style = document.createElement("style");
      style.textContent = CSS;
      el.shadowRoot.append(style);
    }
    const old = style.nextSibling;
    if (nodes.length === 1 && old?.matches(".strip") && nodes[0].matches(".strip") && !el.fcsTurning) refresh(old, nodes[0]);
    else {
      while (style.nextSibling) style.nextSibling.remove();
      style.after(...nodes);
    }
    if (tipFor && !tipFor.isConnected) hideTip(); // те, на що було наведено, щойно замінили
  }

  const has = (v) => v !== null && v !== undefined && !(typeof v === "number" && Number.isNaN(v));


  function valueNode(metric, ctx) {
    const v = metric.get(ctx);
    const slow = FCS.IMPACT_METRICS.includes(metric.id);
    const shaky = slow && ctx.map && ctx.impact?.matches < 3; // з 1-2 матчів колір лише вводив би в оману
    if (has(v)) return h("span", { class: "value " + (metric.tone && !shaky ? metric.tone(v) : "") }, metric.fmt(v));
    const wait = ctx.loading || (slow && ctx.impactLoading);
    return h("span", { class: "value muted" }, wait ? "…" : "–");
  }

  // Останні матчі: колір це результат, висота це рейтинг у матчі. Пунктир стоїть на рейтингу 1.00.
  const PIP = 14; // пікселів на 1.00 рейтингу, місця вистачає до 2.00
  function pips(last, t) {
    const text = last.map((x) => (x.win ? t.won : t.lost) + (has(x.rating) ? " " + f2(x.rating) : "")).join(", ");
    return h("span", { class: "pips", role: "img", "aria-label": `${t.lastResults}: ${text}`, ...tip(t.lastResults, text, t.newestFirst) }, last.map((x) => {
      const bar = h("i", { class: (x.win ? "w" : "l") + (has(x.rating) ? "" : " unknown") });
      bar.style.height = Math.max(3, Math.min(28, (x.rating ?? 1) * PIP)) + "px";
      return bar;
    }));
  }

  function countText(n, s) {
    const forms = FCS.TEXT[s.language].count;
    return `${n} ${forms[new Intl.PluralRules(s.language).select(n)] || forms.other}`;
  }

  // За які матчі ці числа.
  function caption(ctx, s) {
    const t = FCS.TEXT[s.language];
    if (!ctx.map) return `${t.recent} ${countText(ctx.form?.matches || 0, s)}`;
    const n = ctx.block?.matches || 0;
    return n && n < FCS.core.MIN_MAP_MATCHES ? `${ctx.mapName}: ${t.only} ${countText(n, s)}` : `${ctx.mapName}: ${countText(n, s)} ${t.onMap}`;
  }

  function badge(id, name, why, note) {
    return h("span", { class: "badge " + id, role: "img", "aria-label": [name, why].filter(Boolean).join(". "), ...tip(name, why, note) }, ICONS[id] ? icon(id) : "?");
  }

  function turnButton(ctx, t) {
    if (!ctx.flip) return null;
    const text = ctx.back ? t.flipBack : t.flip;
    const b = h("button", { type: "button", class: "turn", title: text, "aria-label": text, "aria-pressed": String(Boolean(ctx.back)) }, icon("turn"));
    b.onclick = ctx.flip;
    return b;
  }

  // Олівець відкриває нотатку. Сам її текст стоїть на лицьовому боці.
  function penButton(ctx, t) {
    if (!ctx.onNote) return null;
    const text = ctx.note ? t.editNote : t.addNote;
    const b = h("button", { type: "button", class: "pen" + (ctx.note ? " on" : ""), title: text, "aria-label": text }, icon("pen"));
    b.onclick = ctx.onNote;
    return b;
  }

  // Нотатка і скільки разів ви вже грали разом чи одне проти одного.
  function memo(ctx, s) {
    const t = FCS.TEXT[s.language];
    const met = (side, text) => side?.matches ? h("span", tip(t.togetherHint, text(countText(side.matches, s), side.wins), t.togetherNote), text(countText(side.matches, s), side.wins)) : null;
    const parts = [ctx.note ? h("div", { class: "note", ...tip(t.note, ctx.note) }, ctx.note) : null, met(ctx.together?.mates, t.together), met(ctx.together?.rivals, t.against)].filter(Boolean);
    return parts.length ? h("div", { class: "memo" }, parts) : null;
  }

  // Віконце нотатки під плашкою гравця. Клік повз нього теж зберігає, щоб набране не пропало.
  const NOTE_CSS = `
    :host { all: initial; position: fixed; left: 0; top: 0; z-index: 2147483000; }
    form { box-sizing: border-box; width: 300px; padding: 10px 12px 12px; background: #232323; border: 1px solid #5a5a5a; border-radius: 8px; box-shadow: 0 6px 24px #000c; color: #e4e4e4; font: 12px/1.4 "Segoe UI", Roboto, Arial, sans-serif; }
    label { display: block; margin-bottom: 6px; font-weight: 600; font-size: 13px; overflow-wrap: anywhere; } small { display: block; margin: 4px 0 8px; color: #a8a8a8; font-size: 11px; }
    textarea { box-sizing: border-box; display: block; width: 100%; height: 58px; padding: 6px 8px; resize: none; border: 1px solid #5a5a5a; border-radius: 5px; background: #161616; color: #f2f2f2; font: inherit; }
    div { display: flex; gap: 8px; } button { flex: 1; min-height: 30px; border: 1px solid #5a5a5a; border-radius: 5px; background: #2e2e2e; color: #f2f2f2; font: inherit; font-weight: 600; cursor: pointer; } button:hover { border-color: #999; }
    [type=submit] { background: var(--accent); border-color: var(--accent); color: #141414; } :focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  `;
  const NOTE_SIZE = 200;
  let closeNote = null;
  function editNote(anchor, { nickname, value, save }, s) {
    closeNote?.();
    const t = FCS.TEXT[s.language];
    const el = document.createElement("div");
    el.className = "fcs-note";
    el.style.setProperty("--accent", s.colors.accent);
    const field = h("textarea", { id: "note", maxlength: NOTE_SIZE, placeholder: t.notePlace });
    field.value = value || "";
    const remove = value ? h("button", { type: "button" }, t.remove) : null;
    const form = h("form", {}, h("label", { for: "note" }, t.noteFor(nickname)), field, h("small", {}, t.noteHint), h("div", {}, remove, h("button", { type: "submit" }, t.save)));
    el.attachShadow({ mode: "open" }).append(h("style", {}, NOTE_CSS), form);

    const place = () => {
      const at = anchor.getBoundingClientRect();
      const { width, height } = form.getBoundingClientRect();
      const view = document.documentElement;
      el.style.translate = `${Math.round(Math.max(8, Math.min(view.clientWidth - width - 8, at.right - width)))}px ${Math.round(Math.max(8, Math.min(view.clientHeight - height - 8, at.top + 44)))}px`;
    };
    const finish = (text) => {
      closeNote = null;
      removeEventListener("pointerdown", outside, true);
      removeEventListener("scroll", place, true);
      el.remove();
      if (text !== null && text !== (value || "")) save(text);
    };
    const written = () => field.value.replace(/\s+/g, " ").trim();
    const outside = (e) => e.composedPath().includes(el) || finish(written());
    closeNote = () => finish(written());
    form.onsubmit = (e) => (e.preventDefault(), finish(written()));
    if (remove) remove.onclick = () => finish("");
    for (const type of ["keydown", "keyup", "keypress", "click"]) el.addEventListener(type, (e) => e.stopPropagation()); // гарячі клавіші FACEIT не мають спрацьовувати
    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") finish(null);
      else if (e.key === "Enter" && e.target === field && !e.isComposing) (e.preventDefault(), finish(written()));
    });
    addEventListener("pointerdown", outside, true);
    addEventListener("scroll", place, { capture: true, passive: true });
    document.body.append(el);
    place();
    field.focus();
  }

  function mapsTable(ctx, s) {
    const t = FCS.TEXT[s.language];
    const maps = FCS.core.mapList(ctx.stats?.maps, ctx.pool);
    if (!maps.some((m) => m.matches)) return h("div", { class: "sub" }, t.noMaps);
    const half = Math.ceil(maps.length / 2);
    const current = ctx.map || ctx.pickedMap;
    const cell = (id, label, note) => tip(label, FCS.metricById[id].about[s.language], note);
    const columns = [["mapWinRate", t.mapsWin], ["mapKd", "K/D"], ["mapMatches", t.mapsCount]];
    return h("div", { class: "maps" }, [maps.slice(0, half), maps.slice(half)].map((part) =>
      h("div", {}, h("span", { class: "label" }, t.maps), columns.map(([id, label]) => h("span", { class: "label", ...cell(id, label) }, label)), part.flatMap((m) => {
        const enough = m.matches >= FCS.core.MIN_MAP_MATCHES; // з кількох матчів висновків не робимо
        const tone = (f, v) => (enough ? f(v) : "muted");
        return [
          h("span", { class: m.id === current ? "here" : "", title: m.name }, m.name),
          h("span", { class: "value " + tone(FCS.format.winTone, m.winRate), ...cell("mapWinRate", t.mapsWin, m.name) }, m.matches ? pct(m.winRate) : "–"),
          h("span", { class: "value " + tone(FCS.format.kdTone, m.kd), ...cell("mapKd", "K/D", m.name) }, m.matches && has(m.kd) ? f2(m.kd) : "–"),
          h("span", { class: "count", ...cell("mapMatches", t.mapsCount, m.name) }, String(m.matches || 0)),
        ];
      }))));
  }

  // Переворот: пів оберту, заміна вмісту, друга половина. Обертається лише вміст, щоб не закрити аватар FACEIT.
  const HALF = 130;
  function turn(el, change) {
    if (el.fcsTurning) return;
    const spin = (from, to, easing) => el.shadowRoot.querySelector(".face")?.animate(
      [from, to].map((x) => ({ transform: `perspective(900px) rotateY(${x}deg)` })), { duration: HALF, easing, fill: "forwards" });
    const swap = () => {
      const focused = el.shadowRoot.activeElement?.classList.contains("turn");
      change();
      if (focused) el.shadowRoot.querySelector(".turn")?.focus();
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    el.fcsTurning = true;
    spin(0, 90, "ease-in");
    setTimeout(() => {
      swap();
      el.fcsTurning = false;
      spin(-90, 0, "ease-out");
    }, HALF);
  }

  // Шапка: значки ролей, їхні назви, за які матчі статистика, останні результати.
  function head(ctx, s) {
    const t = FCS.TEXT[s.language];
    const row = (title, sub, before, after) =>
      h("div", { class: "head" }, before, h("div", { class: "who" }, h("div", { class: "title", title }, title), sub ? h("div", { class: "sub" }, sub) : null), after, h("span", { class: "tools" }, penButton(ctx, t), turnButton(ctx, t)));
    if (ctx.error) return row(ctx.error === 401 ? t.login : ctx.error === 403 ? t.blocked : `${t.error} (${ctx.error})`);
    if (ctx.loading) return row(t.loading);
    if (ctx.back) return row(t.more, caption(ctx, s));
    const last = s.metrics.includes("formLast") && ctx.form?.last ? pips(ctx.form.last, t) : null;
    if (!s.roles) return row(caption(ctx, s), null, null, last);
    const recent = ctx.form && ctx.impact ? { kd: ctx.form.kd, swing: ctx.impact.swing, matches: ctx.impact.matches } : null;
    const { roles, block, onMap } = FCS.core.rolesFor(ctx.stats, ctx.map, recent);
    if (!roles) return row(t.noData, caption(ctx, s), badge("none", t.noData), last);
    return row(roles.map((id) => t.roles[id]).join(", "), caption(ctx, s), h("span", { class: "badges" }, roles.map((id) => badge(id, t.roles[id], t.why[id](block, recent), onMap ? ctx.mapName : t.roleOverall))), last);
  }

  // Шкала за сьогодні: від середини («як завжди») вправо краще, вліво гірше. Край це різниця у 40%.
  function today(info, s) {
    const t = FCS.TEXT[s.language];
    const when = info.sinceMidnight ? t.today : t.hours;
    if (info.change === null) return [h("span", tip(when, t.todayHint), `${when} ${t.notPlayed}`), h("div", { class: "scale" })];
    const percent = Math.round(info.change * 100);
    const tone = percent >= 5 ? "good" : percent <= -5 ? "bad" : "muted";
    const bar = h("i", { class: tone });
    bar.style[percent < 0 ? "right" : "left"] = "50%";
    bar.style.width = Math.min(50, (Math.abs(percent) / 40) * 50) + "%";
    return [
      h("span", tip(when, t.todayHint), `${when} ${countText(info.matches, s)}`, h("span", { class: "value " + tone }, (percent > 0 ? "+" : "") + percent + "%"), " " + t.versusUsual),
      h("div", { class: "scale" }, bar),
    ];
  }

  const link = (href, title, text) => h("a", { href, title, target: "_blank", rel: "noopener noreferrer" }, text);

  // ctx: { player, stats, pickedMap, mapName, pool, today, leetify, cswatch, loading, impactLoading, error, note, onNote, together } і поля core.view.
  // back: малюємо зворотний бік; flip: що робити при кліку (без нього плашка не перевертається).
  function strip(ctx, s) {
    const t = FCS.TEXT[s.language];
    const lang = s.language;
    const { steamId, nickname } = ctx.player;
    const empty = ctx.error && !ctx.stats && !ctx.form; // показувати нічого, лишаємо саме повідомлення
    const chosen = empty ? [] : (ctx.back ? s.back : s.metrics).map((id) => FCS.metricById[id]).filter((x) => x.id !== "formLast");
    // Звідки число: назва карти, якщо на неї наведено, інакше група показника.
    const note = (metric, few) => (few ? `${t.impactOnMap}: ${few}` : ctx.map && !["map", "leetify", "cswatch"].includes(metric.group) ? ctx.mapName : t[metric.group]);
    const main = chosen.filter((x) => !FCS.GROUPS.includes(x.group)).map((metric) => {
      // На карті рейтинг і swing рахуються з меншої кількості матчів, ніж решта: показуємо з якої.
      const few = ctx.map && ctx.impact && FCS.IMPACT_METRICS.includes(metric.id) ? ctx.impact.matches : null;
      return h("div", tip(metric.label[lang], metric.about[lang], note(metric, few)),
        h("span", { class: "label" }, metric.label[lang] + (few ? ` (${few})` : "")), valueNode(metric, ctx));
    });
    // Leetify і CSWatch просять посилання поруч зі своїми даними.
    const source = {
      leetify: ctx.leetify && steamId ? link("https://leetify.com/app/profile/" + steamId, "Data Provided by Leetify", "View on Leetify ↗") : null,
      cswatch: steamId ? link("https://cswatch.gg/player/" + steamId, "CSWatch", "CSWatch ↗") : null,
    };
    const groups = s.groups.map((group) => {
      const items = chosen.filter((x) => x.group === group);
      return items.length ? h("div", { class: "group" }, items.map((metric) =>
        h("span", tip(metric.label[lang], metric.about[lang], note(metric)), h("span", { class: "label" }, metric.label[lang]), valueNode(metric, ctx))), source[group]) : null;
    }).filter(Boolean);
    const [todayText, scale] = s.today && ctx.today && !ctx.back ? today(ctx.today, s) : [];
    const nick = encodeURIComponent(nickname);
    const links = s.links && !ctx.back ? h("span", { class: "links" },
      link("https://faceitscout.com/player/" + nick, t.positionsHint, t.positions),
      link(`https://faceitanalyser.com/stats/${nick}/cs2`, t.analyserHint, "Analyser")) : null;
    const node = h("div", { class: "strip" + (ctx.map ? " on-map" : "") + (ctx.flip ? " flips" : "") }, h("div", { class: "face" }, head(ctx, s), ctx.back ? null : memo(ctx, s),
      main.length ? h("div", { class: "main" }, main) : null,
      groups.length ? h("div", { class: "more" }, h("div", {}, groups)) : null,
      ctx.back && s.backMaps && ctx.stats ? mapsTable(ctx, s) : null,
      todayText || links ? h("div", { class: "foot" }, todayText, links) : null,
      scale));
    if (ctx.flip) node.onclick = (e) => e.target.closest("a, button") || ctx.flip(); // клік будь-де, крім посилань
    return node;
  }

  // Прогноз на карті. info: { win, ban, played, low, vetoes, ours, out }; out: карту вже забанено.
  const winText = (info) => (info.low ? "~" : "") + pct(info.win);
  function winTone(info) {
    const shown = Math.round(info.win * 100); // за числом, яке видно: однакові 55% мають однаковий колір
    return info.low ? "" : shown >= 55 ? "good" : shown < 45 ? "bad" : "";
  }
  function odds(info, t) {
    return [
      has(info.win) && [info.ours ? t.win : t.winLeft, winText(info), winTone(info)],
      has(info.ban) && [info.ours ? t.ban : t.banLeft, pct(info.ban), ""],
      has(info.played) && [t.picked, pct(info.played), ""],
    ].filter(Boolean);
  }
  function oddsNote(info, t) {
    const notes = [];
    if (info.low) notes.push(t.lowData);
    if (has(info.ban)) notes.push(info.vetoes ? `${t.vetoes}: ${info.vetoes}` : t.banByStrength);
    return notes.map((x) => x + ".").join(" ");
  }

  // Рядок під однією картою: коли карту вже вибрано або шанс виграшу вимкнено.
  function mapLine(info, s) {
    const t = FCS.TEXT[s.language];
    const parts = info.out ? [] : odds(info, t).map(([label, value, tone]) => h("span", {}, label + " ", h("b", { class: tone }, value)));
    if (!parts.length) return null;
    let bar = null;
    if (has(info.win)) {
      bar = h("div", { class: "scale " + winTone(info) }, h("i"));
      bar.firstChild.style.width = pct(info.win);
    }
    return h("div", { class: "mapline", ...tip(t.approx, oddsNote(info, t)) }, parts, bar);
  }

  // Діаграма на весь пул під час вето: на кожну карту вершина, кольоровий контур це наша команда, сірий суперник.
  // maps: [{ id, name, ...info }], onHover(id або null): навели на підпис карти чи прибрали курсор.
  function radar(maps, s, { ours, loading, onHover } = {}) {
    const t = FCS.TEXT[s.language];
    const point = (i, r) => [Math.sin((2 * Math.PI * i) / maps.length) * r, -Math.cos((2 * Math.PI * i) / maps.length) * r];
    const outline = (radius) => maps.map((m, i) => point(i, radius(m)).map((x) => x.toFixed(1)).join()).join(" ");
    // Шанси зазвичай тримаються біля 50%. Щоб різницю було видно, край сітки беремо якомога ближчий: 60, 70, 80 або 100%.
    const far = Math.max(...maps.map((m) => Math.abs((m.win ?? 0.5) - 0.5)));
    const span = [0.1, 0.2, 0.3].find((x) => far <= x) || 0.5;
    const radius = (win) => 50 + (50 * (win - 0.5)) / span;
    const ready = maps.every((m) => has(m.win));
    const tile = (m, i) => {
      const lines = m.out ? [] : odds(m, t);
      const el = h("button", { type: "button", class: "tile" + (m.out ? " out" : ""), "data-map": m.id, ...tip(m.name, m.out ? t.banned : lines.map(([label, value]) => `${label}: ${value}`).join("\n"), lines.length ? `${t.approx}. ${oddsNote(m, t)}` : null) },
        h("span", { class: "name" }, m.name),
        m.out ? h("b", { role: "img", "aria-label": t.banned }, "✕") : h("b", { class: has(m.win) ? winTone(m) : "" }, has(m.win) ? winText(m) : loading ? "…" : "–"),
        !m.out && has(m.ban) ? h("span", {}, `${t.banTile} ${pct(m.ban)}`) : null,
        !m.out && has(m.played) ? h("span", {}, `${t.playedTile} ${pct(m.played)}`) : null);
      const [x, y] = point(i, 1);
      el.dataset.narrow = ""; // разом із data-below, щоб підказка не закривала діаграму
      if (y > 0) el.dataset.below = "";
      el.style.left = `calc(50% + ${x.toFixed(3)} * (50% - 31px))`;
      el.style.top = `calc(50% + ${y.toFixed(3)} * (50% - 29px))`;
      if (onHover) {
        el.onmouseenter = el.onfocus = () => onHover(m.id);
        el.onmouseleave = el.onblur = () => onHover(null);
      }
      return el;
    };
    const rings = Array.from({ length: 10 }, (_, k) => svg("polygon", { class: "grid" + (k === 4 ? " half" : ""), points: outline(() => (k + 1) * 10) }));
    const axes = maps.map((_, i) => svg("path", { class: "grid", d: `M0 0L${point(i, 100).map((x) => x.toFixed(1)).join(" ")}` }));
    const shapes = ready ? [
      svg("polygon", { class: "shape them", points: outline((m) => radius(1 - m.win)) }),
      svg("polygon", { class: "shape us", points: outline((m) => radius(m.win)) }),
      ...maps.map((m, i) => (m.out ? null : svg("circle", { class: "dot", cx: point(i, radius(m.win))[0], cy: point(i, radius(m.win))[1], r: 2.5 }))),
    ] : [];
    return h("div", { class: "radar" }, h("div", { class: "title" }, t.odds),
      h("div", { class: "web" }, svg("svg", { viewBox: "-100 -100 200 200", "aria-hidden": "true" }, rings, axes, shapes), maps.map(tile)),
      h("div", { class: "key" }, h("span", { class: "us" }, ours ? t.us : t.left), h("span", {}, ours ? t.them : t.right), h("span", { class: "half" }, "50%")));
  }

  // Прапор країни за її кодом ("ua"). Назву країни видно при наведенні. Невідомий код дає null.
  let sheet = null; // спільна картинка з усіма прапорами
  function flag(country, lang) {
    const { codes, columns, width, height, image } = FCS.FLAGS;
    const at = codes.match(/../g).indexOf(String(country).toLowerCase());
    if (at < 0) return null;
    const name = new Intl.DisplayNames([lang], { type: "region" }).of(country.toUpperCase());
    const el = h("canvas", { class: "flag", width, height, role: "img", "aria-label": name, ...tip(name) });
    if (!sheet) (sheet = new Image()).src = image;
    sheet.decode().then(() => el.getContext("2d").drawImage(sheet, -(at % columns) * width, -Math.floor(at / columns) * height), () => el.remove());
    return el;
  }

  // Ставить прапор (чи його хост) перед ніком або після нього, у тому ж елементі.
  function placeFlag(nick, el, place) {
    el.dataset.place = place;
    const before = place === "before";
    if ((before ? nick.firstChild : nick.lastChild) !== el) nick[before ? "prepend" : "append"](el);
  }

  // Реклама партнера: завжди підписана і з кнопкою, що її ховає.
  function promo(partner, s, hide) {
    const t = FCS.TEXT[s.language];
    const close = h("button", { type: "button", title: t.hideAd, "aria-label": t.hideAd }, "×");
    close.onclick = hide;
    const a = link(partner.url, partner.name, `${partner.name}: ${partner.text[s.language]}`);
    a.rel = "noopener noreferrer sponsored";
    return h("div", { class: "mapline promo" }, a, h("span", {}, t.ad), close);
  }

  FCS.ui = { promo, turn, editNote, closeNote: () => closeNote?.(), NOTE_SIZE, theme, surface, h, host, paint, strip, mapLine, radar, flag, placeFlag, tip, tips, hideTip };
})(globalThis);
