import argparse
import asyncio
import os
from zoneinfo import ZoneInfo

import asyncpg

from integrations.garmin import load_activities


TZ = ZoneInfo("Europe/Budapest")


async def sync_activities(file_path, player_id, dry_run=False):
    activities = load_activities(file_path)

    print(f"Найдено футбольных тренировок: {len(activities)}")

    conn = await asyncpg.connect(
        os.environ["FITNESS_DATABASE_URL"]
    )

    imported = 0
    skipped = 0

    try:
        async with conn.transaction():
            for activity in activities:
                local_start = activity["started_at"].astimezone(TZ)
                played_at = local_start.date()

                games = await conn.fetch(
                    """
                    SELECT g.id
                    FROM games g
                    JOIN game_player_stats s
                        ON s.game_id = g.id
                    WHERE g.played_at = $1
                      AND s.player_id = $2
                      AND s.is_reserve = FALSE
                    """,
                    played_at,
                    player_id,
                )

                if len(games) != 1:
                    print(
                        f"[SKIP] {played_at}: "
                        f"найдено подходящих игр: {len(games)}"
                    )
                    skipped += 1
                    continue

                game_id = games[0]["id"]

                print(
                    f"[MATCH] {played_at} -> game_id={game_id}, "
                    f"steps={activity['steps']}, "
                    f"calories={activity['calories']}"
                )

                if dry_run:
                    continue

                record = {
                    "game_id": game_id,
                    "player_id": player_id,
                    **activity,
                }

                columns = list(record.keys())
                values = list(record.values())

                placeholders = ", ".join(
                    f"${i}" for i in range(1, len(values) + 1)
                )

                immutable = {
                    "provider",
                    "external_activity_id",
                    "game_id",
                    "player_id",
                }

                updates = ", ".join(
                    f"{column} = EXCLUDED.{column}"
                    for column in columns
                    if column not in immutable
                )

                query = f"""
                    INSERT INTO game_fitness_stats (
                        {", ".join(columns)}
                    )
                    VALUES ({placeholders})
                    ON CONFLICT (provider, external_activity_id)
                    DO UPDATE SET
                        {updates},
                        synced_at = NOW()
                    WHERE game_fitness_stats.player_id =
                          EXCLUDED.player_id
                      AND game_fitness_stats.game_id =
                          EXCLUDED.game_id
                """

                result = await conn.execute(query, *values)

                if result.endswith(" 0"):
                    print("[SKIP] Конфликт привязки активности")
                    skipped += 1
                else:
                    imported += 1

    finally:
        await conn.close()

    print()
    print(f"Импортировано/обновлено: {imported}")
    print(f"Пропущено: {skipped}")
    print(f"Тестовый режим: {dry_run}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument("--file", required=True)
    parser.add_argument("--player-id", type=int, required=True)
    parser.add_argument("--dry-run", action="store_true")

    args = parser.parse_args()

    asyncio.run(
        sync_activities(
            args.file,
            args.player_id,
            args.dry_run,
        )
    )
