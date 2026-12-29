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
    const flag = () => $("#preview .card .fcs-host").shadowRoot.querySelector("canvas");
    check("прапор спершу ввімкнено, у перегляді він є", flagBox().checked && flag()?.dataset.tip === "Україна");
    await click(flagBox());
    check("прапор можна вимкнути", !flag() && (await saved()).flags === false);
    await click(flagBox());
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
