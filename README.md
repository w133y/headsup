<img src="extension/icons/128.png" alt="" width="96">

# HeadsUp

CS2 stats inside the FACEIT match room. A browser extension for Chrome, Edge, Opera and Firefox.

**[headsup.w1z4rd.dev](https://headsup.w1z4rd.dev/)** has a live demo. [Українською](README.uk.md)

In a match room it shows:

- stats you choose under every player, with a second set on the back of the panel;
- a role (Sniper, Opener, Support, Lurker, Baiter, Star player or Rifler) and the reason for it on hover;
- FACEIT's own rating and Round Swing, duels, clutches and grenades;
- a chart of approximate win and ban odds for every map during the veto;
- every player's record on a map when you hover it;
- the flag of each player's country after the nickname;
- what any number means when you hover it;
- how a player is doing today compared with their usual level.

It needs no FACEIT API key and has no server of its own. The interface is in English and Ukrainian; the switch is at the top of the settings page.

## Install

**Chrome, Edge, Opera:** [Chrome Web Store](https://chromewebstore.google.com/detail/idnadlphdliipffmoofgmcommhoaangg).

**Firefox:** [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/headsup-cs2-stats-for-faceit/).

**Chrome, Edge, Opera, by hand**

1. [Download the ZIP](https://github.com/w133y/headsup/archive/refs/heads/main.zip) and unpack it.
2. Open `chrome://extensions` (`edge://extensions` in Edge) and turn on Developer mode.
3. Click "Load unpacked" and choose the `extension` folder.

**Firefox 128 or newer, by hand, until the browser restarts**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on" and choose `extension/manifest.json`.
3. On the extension's page, allow access to `www.faceit.com`.

Click the extension icon to open the settings.

## Before you install

- [FACEIT's terms](https://www.faceit.com/en/terms) (34.2 and 36.1) forbid automated data collection. The extension only requests data for the room you open, but that may still count as a violation, and FACEIT may restrict your account.
- It relies on an undocumented FACEIT API, so a change on their side can break it.
- FACEIT limits how fast ratings can be requested. All ten can take up to half a minute.
- Rating and swing on a single map come from the last 30 matches only. The number in brackets shows how many of those were on that map.
- Win odds, ban odds and roles are estimates. The settings page shows how far off the win odds have been.
- Leetify and CSWatch are off until you turn them on. They then receive the SteamIDs of players in the room.
- HeadsUp is not affiliated with FACEIT. See also [privacy](https://headsup.w1z4rd.dev/privacy.html).

## Development

There is no build step and there are no dependencies. Code comments are in Ukrainian.

| Path | What it does |
|---|---|
| `extension/src/core.js` | Calculations: roles, form, win and ban odds |
| `extension/src/api.js` | FACEIT requests, queue, cache |
| `extension/src/metrics.js` | List of stats and interface texts |
| `extension/src/ui.js` | Drawing |
| `extension/src/flags.js` | Country flags in one image |
| `extension/src/content.js` | Finds the room on the page and keeps it updated |
| `extension/src/background.js` | Leetify and CSWatch |
| `extension/options.html`, `options.js` | Settings page |
| `site/` | The website. `python site/serve.py`, then `http://localhost:8091` |

Tests run in a browser:

- `tests/tests.html` checks the calculations;
- `python tests/mock_server.py`, then `http://localhost:8765/en/cs2/room/1-11111111-1111-1111-1111-111111111111?state=veto` opens a fake match room that tests itself. Other states: `picked`, `finished`, `broken`, `refused`;
- `http://localhost:8765/tests/options_preview.html?test` checks the settings page.

## License

[GPL-3.0](LICENSE). You may use, change and share the code. If you distribute a changed version, its source must be available under the same license.

The flags come from [Twemoji](https://github.com/twitter/twemoji) (Twitter, Inc and other contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), scaled down.
