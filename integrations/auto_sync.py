import argparse
import asyncio
import json
import os
import subprocess
import tempfile
from pathlib import Path

from integrations.sync import sync_activities


GARMIN_CLI = os.environ.get(
    "GARMIN_CLI_PATH",
    str(Path.home() / "garmin-test/.venv/bin/gc-personal"),
)


async def main(player_id, limit, dry_run):
    if not Path(GARMIN_CLI).is_file():
        raise RuntimeError(f"Garmin CLI not found: {GARMIN_CLI}")

    if not os.getenv("GARMIN_PERSONAL_API_KEY"):
        raise RuntimeError("GARMIN_PERSONAL_API_KEY is not set")

    if not os.getenv("FITNESS_DATABASE_URL"):
        raise RuntimeError("FITNESS_DATABASE_URL is not set")

    print("Получаем тренировки из Garmin Connect...")

    result = await asyncio.to_thread(
        subprocess.run,
        [
            GARMIN_CLI,
            "--quiet",
            "--no-color",
            "activities",
            "--start", "0",
            "--limit", str(limit),
        ],
        capture_output=True,
        text=True,
        timeout=120,
        check=True,
    )

    data = json.loads(result.stdout)

    if not isinstance(data, list):
        raise ValueError("Unexpected Garmin response")

    print(f"Получено тренировок: {len(data)}")

    with tempfile.TemporaryDirectory() as directory:
        file_path = Path(directory) / "activities.json"

        file_path.write_text(
            json.dumps(data),
            encoding="utf-8",
        )

        await sync_activities(
            file_path,
            player_id,
            dry_run,
        )


    public_player_ids = {
        int(value.strip())
        for value in os.getenv("FITNESS_PUBLIC_PLAYER_IDS", "").split(",")
        if value.strip()
    }

    if not dry_run and player_id in public_player_ids:
        import asyncpg

        conn = await asyncpg.connect(os.environ["FITNESS_DATABASE_URL"])
        try:
            result = await conn.execute(
                """
                UPDATE game_fitness_stats
                SET is_public = TRUE
                WHERE player_id = $1
                  AND provider = 'garmin'
                  AND is_public = FALSE
                """,
                player_id,
            )
            print(f"Автоматическая публикация: {result}")
        finally:
            await conn.close()

    print("Синхронизация завершена")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument("--player-id", type=int, required=True)
    parser.add_argument("--limit", type=int, default=100)
    parser.add_argument("--dry-run", action="store_true")

    args = parser.parse_args()

    asyncio.run(
        main(args.player_id, args.limit, args.dry_run)
    )
