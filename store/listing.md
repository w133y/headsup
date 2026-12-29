# Store listing

Category: Chrome "Games" / "Tools"; Firefox "Games & Entertainment".
Website: https://headsup.w1z4rd.dev/
Support: https://github.com/w133y/headsup/issues
Privacy policy: https://headsup.w1z4rd.dev/privacy.html

## Summary (EN)

Player stats, roles, map win and ban estimates right in the FACEIT CS2 match room. No API key, no server of our own.

## Description (EN)

HeadsUp adds stats to the FACEIT CS2 match room.

Under every player you see the numbers you chose: recent K/D, ADR and win rate, FACEIT rating, Round Swing, duels, clutches and grenades. Click a player's panel to flip it for more numbers and a table of their maps.

Other things it shows:
• a role such as Sniper, Opener or Support, with the reason when you hover it
• a chart of approximate win and ban odds for every map during the veto
• every player's record on a map when you hover that map
• what any number means when you hover it
• the flag of each player's country after the nickname
• how a player is doing today compared with their usual level

You can reorder or hide any stat, pick a colour theme and move your settings between browsers with a file. The interface is in English and Ukrainian.

HeadsUp needs no API key and has no server of its own. Leetify and CSWatch data is optional and off by default. If you turn it on, those services receive the SteamIDs of players in the room.

Please read this first: FACEIT's terms (34.2 and 36.1) forbid automated data collection. HeadsUp only requests data for the room you open, but that may still count as a violation, and FACEIT may restrict your account. Odds and roles are estimates. HeadsUp is not affiliated with FACEIT.

## Опис (UK)

HeadsUp додає статистику прямо в кімнату матчу FACEIT CS2.

Під кожним гравцем видно числа, які ти вибираєш сам: K/D, ADR і вінрейт за останні матчі, рейтинг FACEIT, Round Swing, дуелі, клатчі й гранати. Клік по картці гравця перевертає її: на звороті ще більше чисел і таблиця його карт.

Що ще є:
• роль, наприклад Снайпер, Опенер чи Сапорт, із поясненням при наведенні
• діаграма з приблизними шансами перемоги й бану на всіх картах під час вето
• статистика всіх гравців на карті, на яку наведено курсор
• коротке пояснення будь-якого числа при наведенні
• прапор країни після ніка кожного гравця
• форма за сьогодні порівняно зі звичним рівнем гравця

Будь-який показник можна переставити або сховати. Є кольорові теми, а налаштування можна перенести в інший браузер файлом. Інтерфейс українською та англійською.

Ключ API не потрібен, власного сервера в HeadsUp немає. Дані Leetify і CSWatch спочатку вимкнені. Якщо їх увімкнути, ці сервіси отримають SteamID гравців кімнати.

Прочитай перед встановленням: умови FACEIT (п. 34.2 і 36.1) забороняють автоматичний збір даних. HeadsUp запитує дані лише для відкритої кімнати, але це все одно можуть вважати порушенням, і FACEIT має право обмежити акаунт. Шанси й ролі приблизні. HeadsUp не пов'язаний із FACEIT.

## Chrome privacy tab

Single purpose: Show player statistics and map estimates inside the FACEIT CS2 match room.

storage: Saves the user's settings, cached FACEIT responses and the extension's own predictions in the browser.

Host permission www.faceit.com: The extension draws its panels in the FACEIT match room and requests match and player statistics for that room from the same site.

Optional host permissions (Leetify, CSWatch): Requested only when the user turns on the matching source in settings, to load extra data for players in the open room.

Remote code: no.

Data usage: website content (player names, countries, match and SteamIDs from the open match room) and, if the user adds a Leetify key, authentication information. No data is sold or used for unrelated purposes.

## Notes for Firefox reviewers

There is no build step and no minified code. The panels appear only in a CS2 match room, https://www.faceit.com/<lang>/cs2/room/<id>, while logged in to FACEIT. To see the interface without an account, use the demo at https://headsup.w1z4rd.dev/, which runs the same files. Source: https://github.com/w133y/headsup
