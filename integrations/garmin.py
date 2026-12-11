import json
from datetime import datetime, timezone
from pathlib import Path


def as_int(value):
    return round(value) if value is not None else None


def normalize_activity(activity):
    if activity.get("activityType", {}).get("typeKey") != "soccer":
        return None

    return {
        "provider": "garmin",
        "external_activity_id": str(activity["activityId"]),
        "started_at": datetime.strptime(
            activity["startTimeGMT"],
            "%Y-%m-%d %H:%M:%S"
        ).replace(tzinfo=timezone.utc),

        "duration_seconds": as_int(activity["duration"]),
        "moving_duration_seconds": as_int(activity.get("movingDuration")),

        "steps": as_int(activity.get("steps")),
        "distance_meters": activity.get("distance"),
        "calories": as_int(activity.get("calories")),

        "avg_heart_rate": activity.get("averageHR"),
        "max_heart_rate": as_int(activity.get("maxHR")),

        "avg_speed_mps": activity.get("averageSpeed"),
        "max_speed_mps": activity.get("maxSpeed"),

        "training_load": activity.get("activityTrainingLoad"),
        "aerobic_effect": activity.get("aerobicTrainingEffect"),
        "anaerobic_effect": activity.get("anaerobicTrainingEffect"),

        **{
            f"hr_zone_{i}_seconds": as_int(
                activity.get(f"hrTimeInZone_{i}")
            )
            for i in range(1, 6)
        },

        "moderate_intensity_minutes": as_int(
            activity.get("moderateIntensityMinutes")
        ),
        "vigorous_intensity_minutes": as_int(
            activity.get("vigorousIntensityMinutes")
        ),

        "body_battery_change": as_int(
            activity.get("differenceBodyBattery")
        ),
        "estimated_sweat_ml": as_int(
            activity.get("waterEstimated")
        ),
    }


def load_activities(file_path):
    data = json.loads(
        Path(file_path).read_text(encoding="utf-8")
    )

    activities = []

    for item in data:
        activity = normalize_activity(item)

        if activity is not None:
            activities.append(activity)

    return activities
