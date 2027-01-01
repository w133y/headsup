// Клацає сторінку налаштувань як користувач. Відкрити: tests/options_preview.html?test через tests/mock_server.py
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(500);
  const lines = []; let failed = 0;
  const check = (name, v, info = "") => { if (!v) failed++; lines.push((v ? "ok    " : "FAIL  ") + name + (v ? "" : " -> " + info)); };
  const $ = (q) => document.querySelector(q);
  const key = (k) => $(`[data-key="${k}"]`);
  const click = async (el) => { el.click(); await wait(30); };
  const labels = () => [...$("#preview > .fcs-host").shadowRoot.querySelectorAll(".label")].map((x) => x.textContent);
  const saved = async () => (await chrome.storage.local.get("settings")).settings;
  const rows = (g) => [...document.querySelectorAll(`[data-group="${g}"] li`)].map((x) => x.dataset.id);
  try {
    await wait(0);
    await click($('[data-lang="uk"]'));
    check("кнопка мови вмикає українську", document.documentElement.lang === "uk" && (await saved()).language === "uk" && $('[data-lang="uk"]').getAttribute("aria-pressed") === "true" && /Показники/.test($("main").innerText));
    check("кожен показник має пояснення", [...document.querySelectorAll('li, [data-key^="show:"]')].every((x) => x.dataset.tip && /[а-яіїє]/i.test(x.dataset.text)));
    const chart = () => $("#preview").lastElementChild.shadowRoot;
    check("у перегляді є діаграма карт", chart().querySelectorAll(".tile").length === 7 && chart().querySelectorAll(".shape").length === 2);
    const flagBox = () => [...document.querySelectorAll("#toggles input")].find((x) => /Прапор/.test(x.parentElement.textContent));
    const flag = () => $("#preview .card .fcs-host")?.shadowRoot.querySelector("canvas");
    check("прапор спершу ввімкнено, у перегляді він є", flagBox().checked && flag()?.dataset.tip === "Україна");
    await click(flagBox());
    check("прапор можна вимкнути", !flag() && (await saved()).flags === false);
    await click(flagBox());
    const place = () => $('[data-key="select:flagPlace"]');
    const order = () => [...$("#preview .card span").childNodes].map((x) => (x.nodeType === 3 ? "нік" : "прапор")).join();
    check("типово прапор після ніка", place().value === "after" && order() === "нік,прапор", order());
    place().value = "before"; place().dispatchEvent(new Event("change", { bubbles: true })); await wait(30);
    check("прапор можна поставити перед ніком", order() === "прапор,нік" && (await saved()).flagPlace === "before" && place().value === "before", order());
    await click(flagBox());
    check("без прапора вибору місця немає", !place());
    await click(flagBox());
    check("місце прапора запам'яталося", place().value === "before");
    place().value = "after"; place().dispatchEvent(new Event("change", { bubbles: true })); await wait(30);
    const wins = () => [...document.querySelectorAll("#toggles input")].find((x) => /Шанс перемоги/.test(x.parentElement.textContent));
    await click(wins());
    check("без шансу виграшу діаграми немає", !chart().querySelector(".tile") && /Бан суперника/.test(chart().textContent));
    await click(wins());
    const first = labels().length;
    check("стандартний вигляд позначено", key("mode:standard").getAttribute("aria-pressed") === "true");
    await click(key("mode:minimum"));
    check("спрощена: лише головні числа", labels().join() === "Рейтинг,Swing,K/D,ADR,Вінрейт", labels().join());
    await click(key("mode:all"));
    check("розширена показує більше", labels().length > first, labels().length + " / " + first);
    await click($("#notice button"));
    check("«Скасувати» повертає попередній вигляд", labels().length === 5, labels().length);
    await click(key("mode:standard"));

    await click(key("hide:formKd"));
    check("× ховає показник", !labels().includes("K/D") && !(await saved()).metrics.includes("formKd"));
    check("після × жоден вигляд не позначено", !$("#modes [aria-pressed=true]"));
    await click(key("show:formKd"));
    check("+ повертає показник у кінець", rows("form").at(-1) === "formKd", rows("form").join());
    key("up:formKd").focus();
    await click(key("up:formKd"));
    check("↑ піднімає показник", rows("form").at(-2) === "formKd", rows("form").join());
    check("фокус лишився на кнопці", document.activeElement === key("up:formKd"));

    const data = new DataTransfer(), list = $('[data-group="form"] ul');
    const fire = (el, type, y = 0) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data, clientY: y }));
    const last = list.lastElementChild, id = last.dataset.id;
    fire(last, "dragstart");
    fire(list.firstElementChild, "dragover", list.firstElementChild.getBoundingClientRect().top + 2);
    const end = new DragEvent("dragend", { bubbles: true, dataTransfer: data });
    Object.defineProperty(end, "dataTransfer", { value: { dropEffect: "move" } });
    last.dispatchEvent(end); await wait(30);
    check("перетягування ставить рядок першим", rows("form")[0] === id && (await saved()).metrics.filter((x) => rows("form").includes(x))[0] === id, rows("form").join());

    const at = (word) => labels().indexOf(word);
    check("спершу дуелі, потім гранати", at("Опени") < at("Флешки"));
    await click(key("up:nades"));
    check("групу можна підняти", at("Флешки") < at("Опени"), labels().join());

    await click(key("side:back"));
    const isBack = () => /Докладніше/.test($("#preview > .fcs-host").shadowRoot.textContent);
    check("вкладка звороту показує зворот", isBack() && rows("form").includes("formKr") && !rows("form").includes("formKd"), rows("form").join());
    await click(key("show:formKd"));
    check("⇄ переносить показник на зворот", rows("form").includes("formKd") && !(await saved()).metrics.includes("formKd") && (await saved()).back.includes("formKd"));
    $("#preview > .fcs-host").shadowRoot.querySelector(".value").click(); await wait(500);
    check("клік по перегляду перевертає його", !isBack() && !labels().includes("K/D") && key("side:metrics").getAttribute("aria-pressed") === "true", labels().join());
    await click([...document.querySelectorAll("#toggles input")].find((x) => /перевертає/.test(x.parentElement.textContent)));
    check("переворот можна вимкнути", $("#sides").hidden && !$("#preview > .fcs-host").shadowRoot.querySelector(".turn"));
    await click([...document.querySelectorAll("#toggles input")].find((x) => /перевертає/.test(x.parentElement.textContent)));

    const shade = () => getComputedStyle($("#preview > .fcs-host").shadowRoot.querySelector(".strip")).backgroundColor;
    const plain = shade();
    await click(key("theme:pink"));
    check("рожева тема фарбує перегляд і зберігається", shade() !== plain && shade() === getComputedStyle($("#preview .card")).backgroundColor && (await saved()).colors.accent === "#ff4fa3", shade());
    const good = key("color:good"), before = (await saved()).colors.good;
    good.value = "#112233"; good.dispatchEvent(new Event("input"));
    check("колір видно одразу, ще до збереження", getComputedStyle($("#preview > .fcs-host").shadowRoot.querySelector(".value.good")).color === "rgb(17, 34, 51)" && (await saved()).colors.good === before && key("color:good") === good);
    good.dispatchEvent(new Event("change")); await wait(30);
    check("після вибору колір збережено, тема стала власною", (await saved()).colors.good === "#112233" && !$("#themes [aria-pressed=true]"));

    let file = null;
    const make = URL.createObjectURL;
    URL.createObjectURL = (b) => ((file = b), make.call(URL, b));
    const stop = (e) => e.target.download && e.preventDefault();
    const press = HTMLAnchorElement.prototype.click; let name = "";
    HTMLAnchorElement.prototype.click = function () { name = this.download; };
    await click($("#export"));
    HTMLAnchorElement.prototype.click = press;
    const text = await file.text(), mine = JSON.stringify(await saved());
    check("експорт створює файл", name === "headsup-settings.json" && JSON.stringify(JSON.parse(text).settings) === mine, name);
    await click($("#reset"));
    check("скидання повертає типові", JSON.stringify((await saved()).metrics) === JSON.stringify(FCS.PRESETS.standard));
    const load = async (body) => { const d = new DataTransfer(); d.items.add(new File([body], "s.json")); $("#file").files = d.files; $("#file").dispatchEvent(new Event("change")); await wait(150); };
    await load(text);
    check("імпорт відновлює все", JSON.stringify(await saved()) === mine);
    await load("не json");
    check("чужий файл нічого не змінює", JSON.stringify(await saved()) === mine && /Нічого не змінено/.test($("#notice").textContent), $("#notice").textContent);
    await load(JSON.stringify({ format: "faceit-stats-settings", settings: { cswatch: true, metrics: ["formKd", "trust"] } }));
    check("імпорт не вмикає джерело без дозволу", (await saved()).cswatch === false && !(await saved()).metrics.includes("trust") && /вручну/.test($("#notice").textContent), $("#notice").textContent);

    // Автоматизація
    const auto = () => $("#autoRows"), box = (word) => [...auto().querySelectorAll("input")].find((x) => word.test(x.parentElement.textContent));
    const choose = async (k, v) => { const x = key("select:" + k); x.value = v; x.dispatchEvent(new Event("change")); await wait(30); };
    const line = (k) => [...document.querySelectorAll(`[data-order="${k}"] li`)].map((x) => x.dataset.id);
    check("автоматизацію вимкнено, попередження видно", [...auto().querySelectorAll("input")].length === 3 && ![...auto().querySelectorAll("input")].some((x) => x.checked) && [...auto().querySelectorAll("select")].every((x) => x.value === "off") && /забороняють/.test($("#auto .warn").textContent) && !$(".order"));
    await click(box(/знайдений матч/));
    check("автоприйняття вмикається, з'являється час на скасування", (await saved()).autoAccept && key("select:autoDelay").value === "3");
    await choose("autoDelay", "10");
    check("час зберігається числом", (await saved()).autoDelay === 10);
    await choose("autoInvite", "friends");
    check("запрошення від друзів", (await saved()).autoInvite === "friends");
    await choose("autoMaps", "list");
    check("з'явився список карт", line("mapOrder").length === FCS.settings.MAPS.length);
    await click(key("down:mapOrder:Ancient"));
    check("↓ міняє порядок карт", line("mapOrder").slice(0, 2).join() === "Anubis,Ancient" && (await saved()).mapOrder[0] === "Anubis", line("mapOrder").join());
    await click(box(/сервери/));
    check("серверів у списку ще немає, є кнопки", !line("serverOrder").length && /Німеччина/.test($('[data-order="serverOrder"]').textContent));
    await click(key("show:serverOrder:Turkey")); await click(key("show:serverOrder:UK")); await click(key("up:serverOrder:UK"));
    check("сервери додаються й міняються місцями", (await saved()).serverOrder.join() === "UK,Turkey" && !key("show:serverOrder:UK"), (await saved()).serverOrder.join());
    await click(key("hide:serverOrder:UK"));
    check("× повертає сервер до кнопок", line("serverOrder").join() === "Turkey" && key("show:serverOrder:UK"));
    check("з автоматизацією нічого не вилазить", document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth);
    const shared = JSON.stringify({ format: "faceit-stats-settings", settings: await saved() });
    await click($("#reset"));
    check("скидання вимикає автоматизацію", !FCS.settings.automated(await saved()));
    await load(shared);
    check("імпорт бере порядок карт, але автоматизацію не вмикає", !FCS.settings.automated(await saved()) && (await saved()).mapOrder[0] === "Anubis" && /Автоматизацію/.test($("#notice").textContent), $("#notice").textContent);
    await click($("#reset"));

    // Нотатки
    check("поки нотаток немає, так і написано", /ще немає/.test($("#notes").textContent));
    await chrome.storage.local.set({ notes: { p1: { nick: "old", text: "перша", t: 1 }, p2: { nick: "<i>new</i>", text: "друга", t: 2 } } }); await wait(30);
    const listed = () => [...document.querySelectorAll("#notes li")].map((x) => x.querySelector("b").textContent + ":" + x.querySelector("input").value).join("|");
    const kept = async () => (await chrome.storage.local.get("notes")).notes;
    check("нові нотатки з'являються одразу, найновіша зверху", listed() === "<i>new</i>:друга|old:перша", listed());
    key("note:p1").value = " змінена "; key("note:p1").dispatchEvent(new Event("change")); await wait(30);
    check("нотатку можна змінити", (await kept()).p1.text === "змінена" && (await kept()).p1.nick === "old");
    await click(key("drop:p2"));
    check("× видаляє нотатку", listed() === "old:змінена" && !(await kept()).p2, listed());
    await click($("#notice button"));
    check("і видалення можна скасувати", listed() === "<i>new</i>:друга|old:змінена" && (await kept()).p2.text === "друга", listed());
    await chrome.storage.local.set({ notes: {} }); await wait(30);

    check("групи CSWatch спершу немає", !$('[data-group="cswatch"]'));
    await click($("#cswatch"));
    check("CSWatch додає свої показники", rows("cswatch").join() === "trust,bans" && labels().includes("Довіра"), labels().join());
    await click($("#cswatch"));
    check("і прибирає їх", !labels().includes("Довіра") && !$('[data-group="cswatch"]'));

    check("кнопка України веде на UNITED24", $("#ukraine").href === "https://u24.gov.ua/" && $("#ukraine").offsetHeight > 0);
    check("кнопка проєкту веде на Ko-fi", $("#author").href === "https://ko-fi.com/w1z4rdd" && $("#author").offsetHeight > 0);
    check("кнопка без посилання схована", ["site", "author"].every((k) => Boolean(FCS.LINKS[k]) === $("#" + k).offsetHeight > 0));
    check("кнопки мають назви", [...document.querySelectorAll("button, a")].every((b) => b.textContent.trim() || b.ariaLabel));
    check("ширина 440: нічого не вилазить", document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth + " > " + innerWidth);
    await click($('[data-lang="en"]')); await wait(50);
    check("англійською немає порожніх чи українських написів", !/undefined|[іїєґа-я]/i.test($("main").innerText.replace("Українська", "")), $("main").innerText.match(/.*(undefined|[іїєґа-я]).*/i)?.[0]);
  } catch (e) {
    failed++; lines.push("FAIL  " + e.stack);
  }
  lines.push(failed ? "FAILED: " + failed : "ALL PASSED");
  fetch("/report", { method: "POST", body: "options " + innerWidth + "\n" + lines.join("\n") });
})();
