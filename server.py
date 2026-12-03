from datetime import date, datetime, timedelta
from json import load
from pathlib import Path
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, request
from flask_cors import CORS

from mospolytech_api.api import API
from mospolytech_api.schedule import Schedule

ROOT = Path(__file__).resolve().parent
app = Flask(__name__, static_folder=str(ROOT), static_url_path="")
CORS(app)

api = API(hash_salt_path=str(ROOT / "hash_salt.txt"))
with (ROOT / "schedule_261-333.json").open(encoding="utf-8") as file:
    GROUP_SNAPSHOT = load(file)


@app.after_request
def add_utf8_charset(response):
    if response.mimetype.startswith("text/") or response.mimetype in (
        "application/javascript", "image/svg+xml",
    ):
        response.headers["Content-Type"] = f"{response.mimetype}; charset=utf-8"
    return response


@app.route("/")
def index():
    return app.send_static_file("index.html")


def _parse_date(value):
    if not value:
        return datetime.now(ZoneInfo("Europe/Moscow")).date()
    try:
        return date.fromisoformat(value)
    except ValueError:
        return datetime.strptime(value, "%d.%m.%Y").date()


def _teacher_names(subject):
    return [name.strip() for name in subject.get("teachers", []) if name.strip()]


def _payload(group, mode, start, end, days, teachers=(), source="university"):
    return {
        "group": group,
        "mode": mode,
        "is_session": mode == "session",
        "teachers": sorted(set(teachers)),
        "from": start.isoformat(),
        "to": end.isoformat(),
        "days": days,
        "grid": [
            [[lesson] for lesson in days.get((start + timedelta(days=i)).isoformat(), ())]
            for i in range(7)
        ],
        "source": source,
        "fallback": source == "snapshot",
    }


def _live_payload(group, mode, requested_date, full, teacher):
    raw = api.get_schedule(group=group, is_session=mode == "session")
    schedule = Schedule(raw)
    published_start, published_end = map(_parse_date, schedule.dates)
    start = published_start if full else requested_date
    end = published_end if full else max(start, min(start + timedelta(days=180), published_end))
    teachers = [
        name for slots in schedule.grid for section in slots for subject in section
        for name in _teacher_names(subject)
    ]
    days = {}
    current = max(start, published_start)
    while current <= min(end, published_end):
        day = schedule.get_day(current.strftime("%d.%m.%Y"), include_overlaps=True)
        lessons = []
        for slot in day["day"]:
            subject = slot["subject"]
            if not subject:
                continue
            names = _teacher_names(subject)
            if teacher and not any(teacher in name.casefold() for name in names):
                continue
            lesson = {
                "subject": subject["title"],
                "type": subject["type"],
                "time": "-".join(slot["time"]),
                "audience": subject["rooms"],
                "teachers": names,
                "location": subject["location"],
                "online": bool(subject["link"] and not subject["rooms"]),
            }
            if lesson not in lessons:
                lessons.append(lesson)
        if lessons:
            days[current.isoformat()] = lessons
        current += timedelta(days=1)
    return _payload(group, mode, start, end, days, teachers)


def _snapshot_payload(requested_date, full):
    start = date.fromisoformat(GROUP_SNAPSHOT[0][0]) if full else requested_date
    last = date.fromisoformat(GROUP_SNAPSHOT[-1][0])
    end = last if full else max(start, min(start + timedelta(days=180), last))
    days = {}
    for iso, begin, finish, subject, kind, rooms, campus in GROUP_SNAPSHOT:
        if start.isoformat() <= iso <= end.isoformat():
            days.setdefault(iso, []).append({
                "subject": subject,
                "type": kind,
                "time": f"{begin}-{finish}",
                "audience": rooms.split(", ") if rooms else [],
                "campus": campus if campus != "on" else "",
                "online": campus == "on",
                "teachers": [],
            })
    return _payload("261-333", "study", start, end, days, source="snapshot")


@app.route("/schedule")
def get_schedule():
    group = request.args.get("group", "").strip()
    teacher = request.args.get("teacher", "").strip()
    if not (group or teacher):
        return jsonify(error="Укажите номер группы."), 400
    mode = request.args.get("mode", "study").strip().lower()
    if mode not in ("study", "session", "teacher"):
        mode = "study"
    try:
        requested_date = _parse_date(request.args.get("date"))
    except ValueError:
        return jsonify(error="Укажите дату в формате ГГГГ-ММ-ДД."), 400

    group = group or "261-333"
    full = request.args.get("full") == "1"
    try:
        return jsonify(_live_payload(
            group, mode, requested_date, full, teacher.casefold() if mode == "teacher" else "",
        ))
    except Exception as error:
        if not str(error).startswith("The schedule for the "):
            app.logger.warning("Университетский API расписания недоступен: %s", error)
        if group == "261-333" and mode == "study":
            return jsonify(_snapshot_payload(requested_date, full))
        if str(error).startswith("The schedule for the "):
            return jsonify(error="Университет пока не опубликовал это расписание."), 404
        return jsonify(error="Университетский сервис расписания недоступен."), 502


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
