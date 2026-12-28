// Посилання й реклама партнера. Усе змінюється лише тут і лише з оновленням розширення:
// з мережі нічого не підвантажується, покази й кліки не рахуються.
(function (root) {
  "use strict";
  const FCS = (root.FCS = root.FCS || {});

  // Порожнє посилання ховає свою кнопку.
  FCS.LINKS = {
    site: "https://headsup.w1z4rd.dev/",
    author: "https://ko-fi.com/w1z4rdd",
    ukraine: "https://u24.gov.ua/", // UNITED24, офіційна платформа держави
  };

  // Немає партнера: null. Щоб додати рекламу, заповни за зразком і випусти оновлення:
  // FCS.PARTNER = {
  //   id: "brand-2027-01", // з новим id рекламу побачать і ті, хто сховав попередню
  //   name: "Brand",
  //   text: { uk: "Знижка 10% на килимки", en: "10% off mousepads" },
  //   url: "https://example.com/",
  //   side: "left", // нижній кут: left або right. Якщо там затісно, реклама стане під картами
  //   from: "2027-01-10", until: "2027-02-10", // обидва дні включно; після until реклама зникає сама
  // };
  FCS.PARTNER = null;

  // Реклама, яку можна показати зараз, або null. Неповну чи прострочену не показуємо.
  FCS.activePartner = (hiddenId, now = new Date(), p = FCS.PARTNER) => {
    if (!p?.id || !p.name || !p.text?.uk || !p.text.en || !/^https:\/\//.test(p.url) || p.id === hiddenId) return null;
    const from = new Date(p.from + "T00:00:00");
    const until = new Date(p.until + "T23:59:59");
    return now >= from && now <= until ? p : null; // з нечитабельною датою порівняння хибне, тож теж null
  };
})(globalThis);
