BEGIN;

CREATE TABLE IF NOT EXISTS game_fitness_stats (
    id BIGSERIAL PRIMARY KEY,

    game_id INTEGER NOT NULL,
    player_id INTEGER NOT NULL,

    provider VARCHAR(30) NOT NULL,
    external_activity_id VARCHAR(100) NOT NULL,

    started_at TIMESTAMPTZ NOT NULL,
    duration_seconds INTEGER NOT NULL,
    moving_duration_seconds INTEGER,

    steps INTEGER,
    distance_meters DOUBLE PRECISION,
    calories INTEGER,

    avg_heart_rate DOUBLE PRECISION,
    max_heart_rate INTEGER,

    avg_speed_mps DOUBLE PRECISION,
    max_speed_mps DOUBLE PRECISION,

    training_load DOUBLE PRECISION,
    aerobic_effect DOUBLE PRECISION,
    anaerobic_effect DOUBLE PRECISION,

    hr_zone_1_seconds INTEGER,
    hr_zone_2_seconds INTEGER,
    hr_zone_3_seconds INTEGER,
    hr_zone_4_seconds INTEGER,
    hr_zone_5_seconds INTEGER,

    moderate_intensity_minutes INTEGER,
    vigorous_intensity_minutes INTEGER,

    body_battery_change INTEGER,
    estimated_sweat_ml INTEGER,

    is_public BOOLEAN NOT NULL DEFAULT FALSE,

    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_fitness_participant
        FOREIGN KEY (game_id, player_id)
        REFERENCES game_player_stats (game_id, player_id)
        ON DELETE CASCADE,

    CONSTRAINT uq_fitness_activity
        UNIQUE (provider, external_activity_id)
);

CREATE INDEX IF NOT EXISTS idx_fitness_player
    ON game_fitness_stats (player_id);

CREATE INDEX IF NOT EXISTS idx_fitness_game
    ON game_fitness_stats (game_id);

COMMIT;
