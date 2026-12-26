// Запити до Leetify і CSWatch. Працюють, лише якщо користувач увімкнув їх у налаштуваннях.
"use strict";

const HOUR = 3600e3;
const SOURCES = {
  leetify: {
    origin: "https://api-public.cs-prod.leetify.com/*",
    ttl: 8 * HOUR, // більше не дозволяють правила Leetify
    async load(steamId) {
      const { leetifyKey } = await chrome.storage.local.get("leetifyKey");
      if (!leetifyKey) return { skip: true };
      const res = await fetch("https://api-public.cs-prod.leetify.com/v3/profile?steam64_id=" + steamId, {
        headers: { _leetify_key: leetifyKey },
      });
      if (res.status === 404) return { value: null };
      if (!res.ok) return { skip: true, status: res.status };
      return { value: (await res.json()).rating || null };
    },
  },
  cswatch: {
    origin: "https://cswatch.gg/*",
    ttl: 24 * HOUR,
    async load(steamId) {
      const res = await fetch("https://cswatch.gg/api/public/player/" + steamId);
      if (res.status === 404) return { value: null };
      if (!res.ok) return { skip: true, status: res.status };
      const p = await res.json();
      return {
        value: {
          score: typeof p.reputationScore === "number" ? p.reputationScore : null,
          bans: p.bans ? (p.bans.vac ? 1 : 0) + (p.bans.gameBans || 0) : null,
        },
      };
    },
  },
};

const pausedUntil = {};

async function prune() {
  const all = await chrome.storage.local.get(null);
  const old = Object.keys(all).filter((k) => {
    const source = SOURCES[k.match(/^ext:(\w+):/)?.[1]];
    return source && Date.now() - all[k].t > source.ttl;
  });
  if (old.length) await chrome.storage.local.remove(old);
}

async function lookup(name, steamId) {
  const source = SOURCES[name];
  if (!source || !/^\d{17}$/.test(String(steamId))) return null;
  const { settings } = await chrome.storage.local.get("settings");
  if (!settings?.[name]) return null;
  if (!(await chrome.permissions.contains({ origins: [source.origin] }))) return null;

  const key = `ext:${name}:${steamId}`;
  const hit = (await chrome.storage.local.get(key))[key];
  if (hit && Date.now() - hit.t < source.ttl) return hit.value;
  if (Date.now() < (pausedUntil[name] || 0)) return null;

  const res = await source.load(steamId);
  if (res.status === 429) pausedUntil[name] = Date.now() + 60e3;
  if (res.skip) return null;
  await chrome.storage.local.set({ [key]: { t: Date.now(), value: res.value } });
  return res.value;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || msg?.type !== "lookup") return undefined;
  lookup(msg.source, msg.steamId).then(reply, () => reply(null));
  return true;
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

prune();
