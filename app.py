import os
import asyncio
import time
from collections import defaultdict
from datetime import date
from contextlib import asynccontextmanager
import asyncpg
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from datetime import datetime
from zoneinfo import ZoneInfo

@asynccontextmanager
async def lifespan(app):
    if os.getenv('DATABASE_URL'):
        app.state.pool = await asyncpg.create_pool(os.environ['DATABASE_URL'], min_size=1,max_size=5,server_settings={'default_transaction_read_only':'on'})
    else: app.state.pool = None
    yield
    if app.state.pool: await app.state.pool.close()

app=FastAPI(lifespan=lifespan)

app.add_middleware(
    GZipMiddleware,
    minimum_size=1000,
    compresslevel=5
)

DATA_CACHE_TTL = 60
data_cache = None
data_cache_time = 0
data_cache_lock = asyncio.Lock()


def season(d):
    if d.month in (12,1,2):
        y=d.year if d.month==12 else d.year-1
        return f'Зима {y}/{str(y+1)[-2:]}'
    return f'{"Весна" if d.month<=5 else "Лето" if d.month<=8 else "Осень"} {d.year}'

async def load_data():
    if not app.state.pool: raise HTTPException(503,'DATABASE_URL не настроен')
    async with app.state.pool.acquire() as c:
        rows=await c.fetch('''SELECT g.id AS game_id,g.played_at,p.id AS player_id,p.name,p.username,s.joined_at,s.goals,s.assists,s.autogoals,s.points,COALESCE(s.overall_pts,0) AS pts FROM games g JOIN game_player_stats s ON s.game_id=g.id JOIN players p ON p.id=s.player_id WHERE NOT s.is_reserve AND g.played_at <= (now() AT TIME ZONE 'Europe/Budapest')::date AND EXISTS (SELECT 1 FROM game_player_stats x WHERE x.game_id=g.id AND NOT x.is_reserve AND (x.goals<>0 OR x.assists<>0 OR x.autogoals<>0 OR x.points<>0 OR COALESCE(x.overall_pts,0)<>0)) ORDER BY g.played_at,g.id,p.id''')
    return {'rows':[dict(r,season=season(r['played_at'])) for r in rows], 'current_season':season(datetime.now(ZoneInfo('Europe/Budapest')).date())}



@app.get('/api/data')
async def data():
    global data_cache, data_cache_time

    if data_cache is not None and time.monotonic() - data_cache_time < DATA_CACHE_TTL:
        return JSONResponse(
            content=data_cache,
            headers={
                "X-Cache": "HIT",
                "Cache-Control": "no-cache"
            }
        )

    async with data_cache_lock:
        if data_cache is not None and time.monotonic() - data_cache_time < DATA_CACHE_TTL:
            return JSONResponse(
                content=data_cache,
                headers={
                    "X-Cache": "HIT",
                    "Cache-Control": "no-cache"
                }
            )

        data_cache = jsonable_encoder(await load_data())
        data_cache_time = time.monotonic()

        return JSONResponse(
            content=data_cache,
            headers={
                "X-Cache": "MISS",
                "Cache-Control": "no-cache"
            }
        )


@app.get('/api/health')
async def health():
    if not app.state.pool:
        raise HTTPException(503, 'Database unavailable')

    try:
        async with app.state.pool.acquire(timeout=3) as c:
            await c.fetchval('SELECT 1', timeout=3)
    except Exception:
        raise HTTPException(503, 'Database unavailable')

    return {"status": "ok", "database": "ok"}


@app.get("/api/avatars")
async def available_avatars():
    from pathlib import Path

    directory = Path(__file__).resolve().parent / "static" / "avatars"

    avatars = {
        int(p.stem): p.stat().st_mtime_ns // 1_000_000
        for p in directory.glob("*.jpg")
        if p.is_file() and p.stem.isdigit()
    }

    return avatars



# STATIC ASSET VERSIONING

import hashlib
import re
from pathlib import Path
from fastapi import Request
from fastapi.responses import HTMLResponse

STATIC_DIR = Path(__file__).resolve().parent / "static"


def asset_version(filename):
    path = STATIC_DIR / filename
    return hashlib.sha256(path.read_bytes()).hexdigest()[:12]


@app.get("/", response_class=HTMLResponse)
async def index():
    html = (STATIC_DIR / "index.html").read_text(
        encoding="utf-8"
    )

    for filename in ("app.js", "style.css"):
        version = asset_version(filename)

        pattern = (
            r'(["\'])/?' +
            re.escape(filename) +
            r'(?:\?[^"\']*)?(["\'])'
        )

        html = re.sub(
            pattern,
            lambda m: (
                m.group(1) +
                "/" + filename +
                "?v=" + version +
                m.group(2)
            ),
            html
        )

    return HTMLResponse(
        content=html,
        headers={"Cache-Control": "no-cache"}
    )


@app.middleware("http")
async def static_cache_headers(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path

    if response.status_code in (200, 304):
        if path in ("/app.js", "/style.css"):
            if request.query_params.get("v") == asset_version(path.lstrip("/")):
                response.headers["Cache-Control"] = (
                    "public, max-age=31536000, immutable"
                )
            else:
                response.headers["Cache-Control"] = "no-cache"

        elif path.startswith("/avatars/"):
            response.headers["Cache-Control"] = (
                "public, max-age=86400"
            )

        elif path.startswith("/vendor/"):
            response.headers["Cache-Control"] = (
                "public, max-age=86400"
            )

        elif path in ("/", "/index.html"):
            response.headers["Cache-Control"] = "no-cache"

    return response




@app.get("/api/team-games")
async def team_games():
    if not app.state.pool:
        raise HTTPException(503, "Database unavailable")

    async with app.state.pool.acquire() as c:
        games = await c.fetch("""
            SELECT
                g.id AS game_id,
                g.played_at,
                COUNT(s.player_id)::int AS player_count,
                g.played_at >=
                    (now() AT TIME ZONE 'Europe/Budapest')::date
                    AS upcoming
            FROM games g
            LEFT JOIN game_player_stats s
                ON s.game_id = g.id
                AND NOT s.is_reserve
            GROUP BY g.id, g.played_at
            ORDER BY g.played_at DESC, g.id DESC
            LIMIT 30
        """)

    return JSONResponse(
        content=jsonable_encoder([dict(g) for g in games]),
        headers={"Cache-Control": "no-store"}
    )


@app.get("/api/team-games/{game_id}")
async def team_game_players(game_id: int):
    if not app.state.pool:
        raise HTTPException(503, "Database unavailable")

    async with app.state.pool.acquire() as c:
        game = await c.fetchrow("""
            SELECT id AS game_id, played_at
            FROM games
            WHERE id = $1
        """, game_id)

        if not game:
            raise HTTPException(404, "Game not found")

        players = await c.fetch("""
            SELECT
                p.id AS player_id,
                p.name,
                p.username
            FROM game_player_stats s
            JOIN players p ON p.id = s.player_id
            WHERE s.game_id = $1
                AND NOT s.is_reserve
            ORDER BY s.joined_at, p.id
        """, game_id)

    return JSONResponse(
        content=jsonable_encoder({
            "game": dict(game),
            "players": [dict(p) for p in players]
        }),
        headers={"Cache-Control": "no-store"}
    )



@app.get("/api/registration/latest")
async def latest_registration():
    if not app.state.pool:
        raise HTTPException(503, "Database unavailable")

    async with app.state.pool.acquire() as c:
        game = await c.fetchrow("""
            SELECT id AS game_id, played_at
            FROM games
            ORDER BY id DESC
            LIMIT 1
        """)

        if not game:
            return JSONResponse(
                content={"game": None, "players": []},
                headers={"Cache-Control": "no-store"}
            )

        counts = await c.fetchrow("""
            SELECT
                COUNT(*) FILTER (WHERE NOT is_reserve) AS main,
                COUNT(*) FILTER (WHERE is_reserve) AS reserve,
                COUNT(*) AS total
            FROM game_player_stats
            WHERE game_id = $1
        """, game["game_id"])

        players = await c.fetch("""
            SELECT
                p.id AS player_id,
                p.name,
                s.joined_at,
                s.is_reserve,
                FALSE AS preliminary,
                EXTRACT(EPOCH FROM (
                    s.joined_at - MIN(s.joined_at) OVER ()
                ))::double precision AS delay
            FROM game_player_stats s
            JOIN players p ON p.id = s.player_id
            WHERE s.game_id = $1
              AND p.id <> 5
            ORDER BY s.joined_at, p.id
        """, game["game_id"])

    return JSONResponse(
        content=jsonable_encoder({
            "game": dict(game),
            "players": [dict(p) for p in players],
            "counts": dict(counts)
        }),
        headers={"Cache-Control": "no-store"}
    )




@app.get('/api/fitness')
async def fitness():
    if not app.state.pool:
        raise HTTPException(503, 'Database unavailable')

    async with app.state.pool.acquire() as c:
        if not await c.fetchval(
            "SELECT to_regclass('game_fitness_stats') IS NOT NULL"
        ):
            return JSONResponse(
                {'rows': []},
                headers={'Cache-Control': 'no-store'}
            )

        records = await c.fetch("""
            SELECT f.game_id, f.player_id, p.name, g.played_at,
                   f.provider, f.duration_seconds, f.steps,
                   f.calories, f.avg_heart_rate, f.max_heart_rate,
                   f.training_load,
                   f.hr_zone_1_seconds, f.hr_zone_2_seconds,
                   f.hr_zone_3_seconds, f.hr_zone_4_seconds,
                   f.hr_zone_5_seconds, s.goals, s.assists
            FROM game_fitness_stats f
            JOIN games g ON g.id = f.game_id
            JOIN players p ON p.id = f.player_id
            JOIN game_player_stats s
                ON s.game_id = f.game_id
                AND s.player_id = f.player_id
            WHERE f.is_public AND NOT s.is_reserve
            ORDER BY g.played_at DESC, f.id DESC
        """)

    return JSONResponse(
        jsonable_encoder({
            'rows': [
                dict(r, season=season(r['played_at']))
                for r in records
            ]
        }),
        headers={'Cache-Control': 'no-store'}
    )


app.mount('/',StaticFiles(directory='static',html=True),name='static')
