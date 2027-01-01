<div align="center">

<img src="extension/icons/128.png" alt="HeadsUp logo" width="110">

# HeadsUp

### CS2 Stats Inside the FACEIT Match Room

**Stats and roles for all ten players, map odds for the veto, and auto-accept if you want it. No API key.**

[![Chrome](https://img.shields.io/chrome-web-store/v/idnadlphdliipffmoofgmcommhoaangg?style=for-the-badge&logo=googlechrome&logoColor=white&label=Chrome&color=4285F4)](https://chromewebstore.google.com/detail/idnadlphdliipffmoofgmcommhoaangg)
[![Firefox](https://img.shields.io/amo/v/headsup-cs2-stats-for-faceit?style=for-the-badge&logo=firefoxbrowser&logoColor=white&label=Firefox&color=FF7139)](https://addons.mozilla.org/firefox/addon/headsup-cs2-stats-for-faceit/)
[![License](https://img.shields.io/badge/license-GPL--3.0-3DA639?style=for-the-badge)](LICENSE)
<br>
[![Ko-fi](https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/w1z4rdd)
[![Support Ukraine](https://img.shields.io/badge/support-Ukraine-FFD700?style=for-the-badge&labelColor=0057B7)](https://u24.gov.ua/)

[What You Get](#what-you-get) • [Quick Install](#quick-install) • [FAQ](#faq) • [For Developers](#for-developers) • [Live Demo](https://headsup.w1z4rd.dev/)

**English** • [Українська](README.uk.md)

</div>

---

## What You Get

![Player panels and the map chart in a match room, with made-up players](store/screenshot-1-room.png)

**Under every player**

- The numbers you choose: K/D, ADR, win rate, FACEIT rating, Round Swing, duels, clutches, grenades. Click the panel to flip it for more.
- A role such as Sniper, Opener or Clutcher. Hover it to see why.
- Today's form compared with the player's usual level.
- Your own notes, and how many of your last 100 matches you played together or against each other.

**During the veto**

One chart with approximate win and ban odds for every map. Hover a map to see everyone's record on it.

**Automation, off until you turn it on**

- Accepts matches and party invites.
- Bans maps and servers when you are the captain.
- Connects you to the server.

Each action starts with a countdown you can cancel.

## Quick Install

| Browser | Link |
|---|---|
| Chrome, Edge, Opera | [Chrome Web Store](https://chromewebstore.google.com/detail/idnadlphdliipffmoofgmcommhoaangg) |
| Firefox 128 or newer | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/headsup-cs2-stats-for-faceit/) |

Open any CS2 match room on FACEIT and the panels appear. Click the extension icon for the settings.

> [!WARNING]
> [FACEIT's terms](https://www.faceit.com/en/terms) forbid automated data collection (34.2, 36.1) and bots, macros and scripts (36.1, 37.1, 37.3). HeadsUp only requests data for the room you open, but FACEIT may still restrict your account.

<details>
<summary>Install by hand</summary>

[Download the ZIP](https://github.com/w133y/headsup/archive/refs/heads/main.zip) and unpack it.

- **Chrome, Edge, Opera:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and choose the `extension` folder.
- **Firefox, until it restarts:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on" and choose `extension/manifest.json`. Then allow access to `www.faceit.com` on the extension's page.

</details>

## FAQ

**Can I get banned for auto-accept?**\
We know of no such ban, but nobody can promise there won't be one. If that worries you, leave the automation off.

**Why wasn't my match accepted?**\
The FACEIT tab has to stay open. If your browser puts background tabs to sleep, add `faceit.com` to the sites that always stay active.

**Why doesn't it ban servers in regular matchmaking?**\
Captains no longer vote on servers there. Block the ones you don't want in FACEIT's own server panel before you queue.

**How accurate are the odds and roles?**\
They are estimates. The settings page shows how far off the win odds have been.

**Why do ratings load slowly?**\
FACEIT limits how fast they can be requested, so all ten can take up to half a minute.

**Where does my data go?**\
It stays in your browser: HeadsUp has no server and no analytics. Leetify and CSWatch receive the SteamIDs of players in the room only if you turn them on. More in the [privacy policy](https://headsup.w1z4rd.dev/privacy.html).

## For Developers

Plain JavaScript with no build step and no dependencies. Code comments are in Ukrainian.

<details>
<summary>Code map</summary>

| Path | What it does |
|---|---|
| `extension/src/core.js` | Calculations: roles, form, win and ban odds |
| `extension/src/api.js` | FACEIT requests, queue, cache |
| `extension/src/metrics.js` | List of stats and interface texts |
| `extension/src/ui.js` | Drawing |
| `extension/src/auto.js` | Automation: accepting, veto, connecting |
| `extension/src/words.js` | FACEIT's button labels in all its languages |
| `extension/src/content.js` | Finds the room on the page and keeps it updated |
| `extension/src/background.js` | Leetify and CSWatch |
| `extension/src/settings.js` | Defaults, validation, export and import |
| `extension/src/flags.js` | Country flags in one image |
| `extension/src/links.js` | Links and the partner ad |
| `extension/options.html`, `options.js` | Settings page |
| `site/` | The website: `python site/serve.py`, then `http://localhost:8091` |

</details>

<details>
<summary>Tests</summary>

Open `tests/tests.html` in a browser to check the calculations. For the rest, run `python tests/mock_server.py` and open:

- `http://localhost:8765/en/cs2/room/1-11111111-1111-1111-1111-111111111111?state=veto`, a fake match room that tests itself. Other states: `picked`, `finished`, `broken`, `refused`, `auto`.
- `http://localhost:8765/tests/auto.html?case=match`, the automation on copies of FACEIT's dialogs. Other cases: `match2`, `invite`, `veto`, `veto2`, `connect`.
- `http://localhost:8765/tests/options_preview.html?test`, the settings page.

</details>

Found a bug or want a feature? [Open an issue](https://github.com/w133y/headsup/issues).

## License

[GPL-3.0](LICENSE). If you distribute a changed version, its source must be available under the same license.

Flags are scaled down from [Twemoji](https://github.com/twitter/twemoji) (Twitter, Inc and other contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). HeadsUp is not affiliated with FACEIT.
