import os
from collections import defaultdict
from datetime import date
from contextlib import asynccontextmanager
import asyncpg
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

@asynccontextmanager
async def lifespan(app):
    if os.getenv('DATABASE_URL'):
        app.state.pool = await asyncpg.create_pool(os.environ['DATABASE_URL'], min_size=1,max_size=5,server_settings={'default_transaction_read_only':'on'})
    else: app.state.pool = None
    yield
    if app.state.pool: await app.state.pool.close()

app=FastAPI(lifespan=lifespan)

def season(d):
    if d.month in (12,1,2):
        y=d.year if d.month==12 else d.year-1
        return f'Зима {y}/{str(y+1)[-2:]}'
    return f'{"Весна" if d.month<=5 else "Лето" if d.month<=8 else "Осень"} {d.year}'

@app.get('/api/data')
async def data():
    if not app.state.pool: raise HTTPException(503,'DATABASE_URL не настроен')
    async with app.state.pool.acquire() as c:
        rows=await c.fetch('''SELECT g.id AS game_id,g.played_at,p.id AS player_id,p.name,p.username,s.goals,s.assists,s.autogoals,s.points,COALESCE(s.overall_pts,0) AS pts FROM games g JOIN game_player_stats s ON s.game_id=g.id JOIN players p ON p.id=s.player_id WHERE NOT s.is_reserve AND g.played_at <= (now() AT TIME ZONE 'Europe/Budapest')::date AND EXISTS (SELECT 1 FROM game_player_stats x WHERE x.game_id=g.id AND NOT x.is_reserve AND (x.goals<>0 OR x.assists<>0 OR x.autogoals<>0 OR x.points<>0 OR COALESCE(x.overall_pts,0)<>0)) ORDER BY g.played_at,g.id,p.id''')
    return {'rows':[dict(r,season=season(r['played_at'])) for r in rows], 'current_season':season(date.today())}

app.mount('/',StaticFiles(directory='static',html=True),name='static')
