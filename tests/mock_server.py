"""Тестовий матч-рум. Запуск: python tests/mock_server.py, далі http://localhost:8765/en/cs2/room/<ROOM>?state=veto
Стани: veto, picked, finished, broken (без колонок гравців), refused (FACEIT відмовляє у статистиці),
auto (ти капітан: після твого бану матч сам доходить до готового сервера)."""
import json, random, re, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent.parent
ROOM = "1-11111111-1111-1111-1111-111111111111"
MAPS = {"de_mirage": "Mirage", "de_dust2": "Dust2", "de_nuke": "Nuke", "de_ancient": "Ancient", "de_anubis": "Anubis", "de_inferno": "Inferno", "de_cache": "Cache"}
NICKS = ["alpha", "bravo-", "Charlie_7", "<b>delta</b>", "echo", "foxtrot", "golf", "hotel", "india", "juliett"]
state = "veto"
step = 0  # для стану auto: 0 вето, 1 карту вибрано, 2 сервер готовий
hits = []
window = {"start": 0.0, "used": 0, "on": True}
LIMIT, PERIOD = 6, 2  # як у FACEIT, але вікно коротше: 6 запитів за 2 секунди


def match(mid):
    def team(offset, prob):
        return {"id": f"p{offset}", "leader": f"p{offset}", "name": f"team_{NICKS[offset]}", "stats": {"winProbability": prob},
                "roster": [{"id": f"p{i}", "nickname": NICKS[i], "elo": 2000 + 40 * i, "gameSkillLevel": 10, "gameId": f"7656119800000000{i}"} for i in range(offset, offset + 5)]}
    past = mid != ROOM
    pool = list(MAPS)[:5] if past else list(MAPS)
    status = "FINISHED" if past or state == "finished" else "READY" if state == "picked" or step == 2 else "CONFIGURING" if step == 1 else "VOTING"
    return {"payload": {"id": mid, "game": "cs2", "status": status, "teams": {"faction1": team(0, 0.54), "faction2": team(5, 0.46)},
            "matchCustom": {"tree": {"map": {"values": {"value": [{"guid": m, "name": MAPS[m]} for m in pool]}}}},
            "voting": {"map": {"pick": [] if status == "VOTING" else ["de_mirage"]}},
            "clientCustom": {"server": {"ip": "10.1.2.3", "port": 27015}} if status == "READY" and state == "auto" else {},
            "results": [{"winner": "faction1"}] if status == "FINISHED" else []}}


BAITER = "p3"  # рідко йде в першу дуель, K/D вище 1, swing від'ємний


def stats(pid):
    r = random.Random(pid)
    def block(n):
        w = round(n * r.uniform(0.42, 0.62))
        values = {"m1": str(n), "m2": str(w), "k5": f"{r.uniform(.8, 1.4):.2f}", "k8": "50", "k17": f"{r.uniform(60, 95):.1f}", "k18": "0.5", "k19": f"{r.uniform(.1, .3):.2f}",
                "k29": f"{r.uniform(0, .35):.2f}", "k24": f"{r.uniform(.2, .8):.2f}", "k26": f"{r.uniform(2, 7):.1f}", "k20": "0.5", "m26": "60", "k21": "0.3",
                "k1": "17.2", "k9": f"{r.uniform(.6, .85):.2f}", "k22": "0.21", "k23": "0.44", "k25": "16.4", "k27": "0.4"}
        if pid == BAITER:
            values |= {"k19": "0.12", "k29": "0.03", "k24": "0.2", "k26": "3.0"}
        return values
    return {"lifetime": block(900), "segments": [{"_id": {"gameMode": "5v5", "segmentId": "csgo_map"}, "segments": {m: block(r.choice([3, 40, 120])) for m in list(MAPS)[:6]}}]}


def past_match(pid, i):
    # p2 тричі грав разом із тобою (p1), p7 двічі проти
    if pid == "p2" and i < 3: pid = "p1"
    if pid == "p7" and i < 2: pid, i = "p1", i + 5
    return f"1-{i:08d}-0000-0000-0000-{pid:0>12}"


def rows(pid, size):
    r = random.Random(pid + "rows")
    cap = pid in ("p0", "p5")
    return [{"gameMode": "5v5", "matchId": past_match(pid, i), "playerId": pid, "teamId": pid if cap and i % 4 == 0 else "y" if pid == "p7" else "x", "i1": "de_mirage", "date": 1798000000000 - i * 9e6,
             "i10": str(1 - i % 2) if pid == "p1" and i < 10 else r.choice("01"), "i6": str(r.randint(8, 28)), "i7": "4", "i8": str(r.randint(9, 20)), "i12": "22", "i13": "8", "i40": "3", "i14": "1", "i15": "0", "i16": "0",
             "c10": str(r.randint(55, 110)), "elo": "2000", "elo_delta": r.choice(["25", "-25"])} for i in range(size)]


def impact(pid):
    # Останні два матчі зіграно щойно, решту раніше
    r = random.Random(pid + "impact")
    now = time.time()
    def one(i):
        v = 0.95 if pid == BAITER else r.uniform(0.7, 1.4)
        end = now - (600 + i * 3000 if i < 2 else 86400 * (i + 1))
        return {"matchId": past_match(pid, i), "gameMode": "5v5", "map": ["de_mirage", "de_nuke", "de_dust2"][i % 3], "endTime": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(end)), "roundsPlayed": 21,
                "faceitRating": v, "faceitRatingT": v + .05, "faceitRatingCt": v - .05, "faceitRoundSwingAvg": (v - 1) / 10, "faceitRoundSwingAvgT": .012, "faceitRoundSwingAvgCt": -.02}
    rounds = [one(i) for i in range(30)]
    if pid in ("p2", "p7"):  # справжній FACEIT віддає то camelCase, то snake_case
        snake = lambda k: re.sub("[A-Z]", lambda c: "_" + c[0].lower(), k)
        return {"payload": {"cs2": {"match_rounds": [{snake(k): v for k, v in x.items()} for x in rounds]}}}
    return {"payload": {"cs2": {"matchRounds": rounds}}}


def veto(mid):
    if mid == ROOM:
        steps = [("de_cache", "drop", "faction1"), ("de_nuke", "drop", "faction2")] if state == "veto" else []
    else:
        # Капітан p5 (faction2) завжди банить Dust2
        steps = [("de_nuke", "drop", "faction1"), ("de_dust2", "drop", "faction2"), ("de_ancient", "drop", "faction1"), ("de_anubis", "drop", "faction2"), ("de_mirage", "pick", "faction2")]
    return {"payload": {"tickets": [{"entity_type": "map", "entities": [{"guid": g, "status": s, "selected_by": b, "round": i + 1, "random": False} for i, (g, s, b) in enumerate(steps)]}]}}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def refuse(self):
        self.send("<title>Attention Required! | Cloudflare</title>", "text/html", 403)

    def send(self, body, kind="application/json", code=200, headers={}):
        data = body if isinstance(body, bytes) else (body if isinstance(body, str) else json.dumps(body)).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        for k, v in headers.items():
            self.send_header(k, str(v))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path == "/api/user-summary/v2/list":
            # Один гравець без країни, один із невідомою
            hits.append(self.path)
            ids = json.loads(self.rfile.read(int(self.headers["Content-Length"])))["ids"]
            codes = ["ua", "pl", "de", "fr", "se", "gb", "kz", "", "zz", "ua"]
            return self.send({"payload": {x: {"id": x, "country": codes[int(x[1:])]} for x in ids}})
        # Сторінка тестів надсилає сюди свій звіт, щоб його було видно в консолі
        print(self.rfile.read(int(self.headers["Content-Length"])).decode(), flush=True)
        self.send({})

    def do_GET(self):
        global state, step
        u = urlparse(self.path)
        p = u.path
        if p.startswith("/api/"):
            hits.append(p)
        if m := re.fullmatch(r"/en/cs2/room/(1-[\w-]+)", p):
            state = parse_qs(u.query).get("state", ["veto"])[0]
            step = 0
            hits.clear()
            window["on"] = "nolimit" not in u.query  # для запуску з --virtual-time-budget, де паузи пропускаються
            return self.send((ROOT / "tests/room.html").read_bytes(), "text/html")
        if m := re.fullmatch(r"/api/match/v2/match/([\w-]+)", p): return self.send(match(m[1]))
        if p.startswith("/api/stat") and state == "refused": return self.refuse()
        if m := re.fullmatch(r"/api/statistics/v1/cs2/players/(\w+)/match-rounds", p):
            if u.query != "limit=30": return self.refuse()
            if time.time() - window["start"] > PERIOD: window.update(start=time.time(), used=0)
            window["used"] += 1
            left = LIMIT - window["used"]
            headers = {"ratelimit-remaining": max(0, left), "ratelimit-reset": PERIOD}
            if left < 0 and window["on"]: hits.append("429")
            return self.send({}, code=429, headers=headers) if left < 0 and window["on"] else self.send(impact(m[1]), headers=headers)
        if m := re.fullmatch(r"/api/stats/v1/stats/users/(\w+)/games/cs2", p):
            return self.send({}, code=500) if m[1] == "p9" and state == "picked" else self.send(stats(m[1]))
        if m := re.fullmatch(r"/api/stats/v1/stats/time/users/(\w+)/games/cs2", p):
            size = parse_qs(u.query)["size"][0]
            return self.send(rows(m[1], int(size))) if size in ("30", "100") else self.refuse()  # інших чисел FACEIT не приймає
        if m := re.fullmatch(r"/api/democracy/v1/match/([\w-]+)/history", p): return self.send(veto(m[1]))
        if p == "/api/users/v1/sessions/me": return self.send({"payload": {"id": "p1"}})
        if p == "/advance":
            step = min(2, step + 1)
            return self.send({"step": step})
        if p == "/hits": return self.send(hits)
        f = (ROOT / p.lstrip("/")).resolve()
        if ROOT in f.parents and f.is_file():
            return self.send(f.read_bytes(), {".js": "text/javascript", ".html": "text/html", ".png": "image/png"}.get(f.suffix, "text/plain"))
        self.send({}, code=404)


if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128  # типових 5 замало, коли браузер просить усі файли разом
    ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
