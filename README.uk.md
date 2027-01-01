<div align="center">

<img src="extension/icons/128.png" alt="Логотип HeadsUp" width="110">

# HeadsUp

### Статистика CS2 прямо в кімнаті матчу FACEIT

**Числа й ролі всіх десяти гравців, шанси на картах, автоприйняття за бажанням. Без ключа API.**

[![Chrome](https://img.shields.io/chrome-web-store/v/idnadlphdliipffmoofgmcommhoaangg?style=for-the-badge&logo=googlechrome&logoColor=white&label=Chrome&color=4285F4)](https://chromewebstore.google.com/detail/idnadlphdliipffmoofgmcommhoaangg)
[![Firefox](https://img.shields.io/amo/v/headsup-cs2-stats-for-faceit?style=for-the-badge&logo=firefoxbrowser&logoColor=white&label=Firefox&color=FF7139)](https://addons.mozilla.org/firefox/addon/headsup-cs2-stats-for-faceit/)
[![Ліцензія](https://img.shields.io/badge/license-GPL--3.0-3DA639?style=for-the-badge)](LICENSE)
<br>
[![Ko-fi](https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/w1z4rdd)
[![Підтримати Україну](https://img.shields.io/badge/support-Ukraine-FFD700?style=for-the-badge&labelColor=0057B7)](https://u24.gov.ua/)

[Що ти отримаєш](#що-ти-отримаєш) • [Встановлення](#встановлення) • [Питання](#питання) • [Для розробників](#для-розробників) • [Живе демо](https://headsup.w1z4rd.dev/?lang=uk)

[English](README.md) • **Українська**

</div>

---

## Що ти отримаєш

![Картки гравців і діаграма карт у кімнаті матчу, гравці вигадані](store/screenshot-1-room.png)

**Під кожним гравцем**

- Числа, які ти вибираєш сам: K/D, ADR, вінрейт, рейтинг FACEIT, Round Swing, дуелі, клатчі, гранати. Клік по картці перевертає її, на звороті є ще.
- Роль, наприклад Снайпер, Опенер чи Клатчер. Наведи на значок, щоб побачити чому.
- Форма за сьогодні порівняно зі звичним рівнем гравця.
- Твої нотатки і те, скільки з твоїх останніх 100 матчів ви зіграли разом чи одне проти одного.

**Під час вето**

Діаграма з приблизними шансами перемоги й бану на всіх картах. Наведи на карту, щоб побачити, як на ній грає кожен.

**Автоматизація, вимкнена, доки не ввімкнеш**

- Приймає матчі й запрошення в групу.
- Банить карти й сервери, коли ти капітан.
- Підключає до сервера.

Перед кожною дією є відлік, який можна скасувати.

## Встановлення

| Браузер | Посилання |
|---|---|
| Chrome, Edge, Opera | [Chrome Web Store](https://chromewebstore.google.com/detail/idnadlphdliipffmoofgmcommhoaangg) |
| Firefox 128 або новіший | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/headsup-cs2-stats-for-faceit/) |

Відкрий будь-яку кімнату матчу CS2 на FACEIT, і картки з'являться самі. Налаштування відкриває клік по значку розширення.

> [!WARNING]
> [Умови FACEIT](https://www.faceit.com/en/terms) забороняють автоматичний збір даних (п. 34.2, 36.1), а також ботів, макроси та скрипти (п. 36.1, 37.1, 37.3). HeadsUp запитує дані лише для відкритої кімнати, але FACEIT все одно має право обмежити акаунт.

<details>
<summary>Встановити вручну</summary>

[Завантаж ZIP](https://github.com/w133y/headsup/archive/refs/heads/main.zip) і розпакуй його.

- **Chrome, Edge, Opera:** відкрий `chrome://extensions`, увімкни «Режим розробника», натисни «Завантажити розпаковане» і вибери папку `extension`.
- **Firefox, до перезапуску:** відкрий `about:debugging#/runtime/this-firefox`, натисни «Завантажити тимчасовий додаток» і вибери `extension/manifest.json`. Потім на сторінці розширення дозволь доступ до `www.faceit.com`.

</details>

## Питання

**Чи можуть забанити за автоприйняття?**\
Про такі бани нам не відомо, але пообіцяти, що їх не буде, ніхто не може. Якщо це тебе турбує, не вмикай автоматизацію.

**Чому матч не прийнявся?**\
Вкладка FACEIT має бути відкрита. Якщо браузер присипляє фонові вкладки, додай `faceit.com` до сайтів, які завжди активні.

**Чому у звичайному пошуку не баняться сервери?**\
Капітани там більше не голосують за сервер. Небажані сервери заблокуй у панелі серверів FACEIT ще до пошуку.

**Наскільки точні шанси й ролі?**\
Вони приблизні. Наскільки помиляються прогнози перемоги, видно в налаштуваннях.

**Чому рейтинг вантажиться довго?**\
FACEIT обмежує частоту запитів, тож для всіх десяти гравців це може тривати до пів хвилини.

**Куди йдуть мої дані?**\
Вони лишаються у твоєму браузері: власного сервера й аналітики в HeadsUp немає. Leetify і CSWatch отримують SteamID гравців кімнати, лише якщо ти їх увімкнеш. Докладніше в [політиці приватності](https://headsup.w1z4rd.dev/privacy.html?lang=uk).

## Для розробників

Звичайний JavaScript: збирати нічого не треба, сторонніх бібліотек немає.

<details>
<summary>Що де лежить</summary>

| Файл | Що робить |
|---|---|
| `extension/src/core.js` | Розрахунки: роль, форма, шанси перемоги й бану |
| `extension/src/api.js` | Запити до FACEIT, черга, кеш |
| `extension/src/metrics.js` | Список показників і тексти |
| `extension/src/ui.js` | Малювання |
| `extension/src/auto.js` | Автоматизація: прийняття, вето, підключення |
| `extension/src/words.js` | Написи на кнопках FACEIT усіма його мовами |
| `extension/src/content.js` | Пошук кімнати на сторінці, оновлення |
| `extension/src/background.js` | Leetify і CSWatch |
| `extension/src/settings.js` | Типові налаштування, перевірка, експорт та імпорт |
| `extension/src/flags.js` | Прапори країн однією картинкою |
| `extension/src/links.js` | Посилання й реклама партнера |
| `extension/options.html`, `options.js` | Сторінка налаштувань |
| `site/` | Сайт: `python site/serve.py`, далі `http://localhost:8091` |

</details>

<details>
<summary>Тести</summary>

Відкрий `tests/tests.html` у браузері, щоб перевірити розрахунки. Для решти запусти `python tests/mock_server.py` і відкрий:

- `http://localhost:8765/en/cs2/room/1-11111111-1111-1111-1111-111111111111?state=veto`: тестова кімната матчу, яка перевіряє сама себе. Інші стани: `picked`, `finished`, `broken`, `refused`, `auto`.
- `http://localhost:8765/tests/auto.html?case=match`: автоматизація на копіях вікон FACEIT. Інші випадки: `match2`, `invite`, `veto`, `veto2`, `connect`.
- `http://localhost:8765/tests/options_preview.html?test`: сторінка налаштувань.

</details>

Знайшов помилку чи чогось бракує? [Створи issue](https://github.com/w133y/headsup/issues).

## Ліцензія

[GPL-3.0](LICENSE). Якщо поширюєш змінену версію, її код має бути відкритий за тією самою ліцензією.

Прапори зменшено з [Twemoji](https://github.com/twitter/twemoji) (Twitter, Inc та інші автори, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). HeadsUp не пов'язаний із FACEIT.
