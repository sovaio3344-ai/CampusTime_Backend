# -*- coding: utf-8 -*-
from flask import Flask, request, jsonify
from flask_cors import CORS
from mospolytech_api.api import API
from mospolytech_api.schedule import Schedule
from datetime import datetime, timedelta

app = Flask(__name__, static_folder=".", static_url_path="")
CORS(app)

api = API()


@app.after_request
def add_utf8_charset(response):
    if response.mimetype in (
        "text/html",
        "text/css",
        "application/javascript",
        "image/svg+xml",
    ) or response.mimetype.startswith("text/"):
        response.headers["Content-Type"] = f"{response.mimetype}; charset=utf-8"
    return response


@app.route("/")
def index():
    return app.send_static_file("index.html")


def _parse_date(date_str):
    if not date_str:
        return datetime.now().date()
    for fmt in ("%Y-%m-%d", "%d.%m.%Y"):
        try:
            return datetime.strptime(date_str.strip(), fmt).date()
        except ValueError:
            continue
    return datetime.now().date()


def _extract_teachers(raw_schedule):
    teachers = set()
    for day_list in raw_schedule.get("schedule", []):
        for lesson_item in day_list:
            subj = lesson_item.get("subject") or {}
            for t in subj.get("teachers") or []:
                name = (t.get("name") or "").strip()
                if name:
                    teachers.add(name)
    return sorted(teachers)


def _extract_lessons_for_date(sch, target_date, teacher_filter=""):
    date_dot = target_date.strftime("%d.%m.%Y")
    day_data = sch.get_day(date_dot)
    slots = []
    seen = set()
    t_query = (teacher_filter or "").strip().lower()

    for lesson_item in day_data.get("day", []):
        subject = lesson_item.get("subject")
        if not subject:
            continue
        t_names = [
            (t.get("name") or "").strip()
            for t in (subject.get("teachers") or [])
            if (t.get("name") or "").strip()
        ]
        if t_query and not any(t_query in name.lower() for name in t_names):
            continue

        title = subject.get("title", "Без названия")
        lesson_type = subject.get("type", "")
        rooms = subject.get("rooms", [])
        time_arr = lesson_item.get("time", ["", ""])
        time_str = f"{time_arr[0]}-{time_arr[1]}" if len(time_arr) == 2 else ""

        teacher_label = f" · {', '.join(t_names)}" if t_names else ""
        key = (title, time_str, lesson_type, teacher_label)
        if key in seen:
            continue
        seen.add(key)

        slots.append(
            {
                "subject": f"{title}{teacher_label}",
                "type": lesson_type,
                "time": time_str,
                "audience": rooms,
                "teachers": t_names,
            }
        )
    return slots


def _build_range_days(raw_schedule, mode, start_date, teacher_filter=""):
    sch = Schedule(raw_schedule)
    dates_bounds = raw_schedule.get("dates") or []
    teachers_list = _extract_teachers(raw_schedule)

    end_date = start_date + timedelta(days=90)
    if len(dates_bounds) == 2:
        try:
            parsed_end = datetime.strptime(dates_bounds[1], "%d.%m.%Y").date()
            if parsed_end > start_date:
                end_date = parsed_end
        except ValueError:
            pass

    max_horizon = start_date + timedelta(days=180)
    if end_date > max_horizon:
        end_date = max_horizon

    days_map = {}
    cursor = start_date
    while cursor <= end_date:
        iso_key = cursor.isoformat()
        lessons = _extract_lessons_for_date(sch, cursor, teacher_filter=teacher_filter)
        if lessons:
            days_map[iso_key] = lessons
        cursor += timedelta(days=1)

    grid = [[] for _ in range(7)]
    for idx in range(7):
        d = start_date + timedelta(days=idx)
        for item in days_map.get(d.isoformat(), []):
            grid[idx].append([item])

    return {
        "group": raw_schedule.get("group", ""),
        "mode": mode,
        "is_session": mode == "session",
        "teachers": teachers_list,
        "from": start_date.isoformat(),
        "to": end_date.isoformat(),
        "days": days_map,
        "grid": grid,
    }


def _fallback_payload(group, mode, start_date, teacher_filter=""):
    end_date = start_date + timedelta(days=60)
    days_map = {}
    sample_teachers = ["Иванов А.С.", "Смирнова Е.В.", "Соколов Д.И."]
    cursor = start_date
    while cursor <= end_date:
        wd = cursor.weekday()
        iso_key = cursor.isoformat()
        if mode == "session":
            if wd == 1:
                days_map[iso_key] = [
                    {
                        "subject": "Экзамен · Математический анализ",
                        "type": "Exam",
                        "time": "10:00-12:00",
                        "audience": ["305"],
                        "teachers": [sample_teachers[0]],
                    }
                ]
            elif wd == 4:
                days_map[iso_key] = [
                    {
                        "subject": "Зачёт · Программирование",
                        "type": "Test",
                        "time": "11:00-12:30",
                        "audience": ["412"],
                        "teachers": [sample_teachers[1]],
                    }
                ]
        elif mode == "teacher":
            chosen_teacher = teacher_filter or sample_teachers[0]
            if wd in (0, 2, 4):
                days_map[iso_key] = [
                    {
                        "subject": f"Занятие · {chosen_teacher}",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["412"],
                        "teachers": [chosen_teacher],
                    }
                ]
        else:
            if wd == 0:
                days_map[iso_key] = [
                    {
                        "subject": f"Программирование · {sample_teachers[1]}",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["412"],
                        "teachers": [sample_teachers[1]],
                    }
                ]
            elif wd == 1:
                days_map[iso_key] = [
                    {
                        "subject": f"Математический анализ · {sample_teachers[0]}",
                        "type": "Lecture",
                        "time": "09:00-10:30",
                        "audience": ["305"],
                        "teachers": [sample_teachers[0]],
                    },
                    {
                        "subject": f"Введение в проектную деятельность · {sample_teachers[2]}",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["508"],
                        "teachers": [sample_teachers[2]],
                    },
                ]
            elif wd == 2:
                days_map[iso_key] = [
                    {
                        "subject": f"Математический анализ · {sample_teachers[0]}",
                        "type": "Practice",
                        "time": "12:20-13:50",
                        "audience": ["305"],
                        "teachers": [sample_teachers[0]],
                    }
                ]
            elif wd == 3:
                days_map[iso_key] = [
                    {
                        "subject": f"Математический анализ · {sample_teachers[0]}",
                        "type": "Lecture",
                        "time": "09:00-10:30",
                        "audience": ["305"],
                        "teachers": [sample_teachers[0]],
                    },
                    {
                        "subject": f"Программирование · {sample_teachers[1]}",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["412"],
                        "teachers": [sample_teachers[1]],
                    },
                ]
            elif wd == 4:
                days_map[iso_key] = [
                    {
                        "subject": f"Офисные приложения · {sample_teachers[2]}",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["301"],
                        "teachers": [sample_teachers[2]],
                    }
                ]
        cursor += timedelta(days=1)

    grid = [[] for _ in range(7)]
    for idx in range(7):
        d = start_date + timedelta(days=idx)
        for item in days_map.get(d.isoformat(), []):
            grid[idx].append([item])

    return {
        "group": group,
        "mode": mode,
        "is_session": mode == "session",
        "teachers": sample_teachers,
        "from": start_date.isoformat(),
        "to": end_date.isoformat(),
        "days": days_map,
        "grid": grid,
        "fallback": True,
    }


@app.route("/schedule")
def get_schedule():
    group = request.args.get("group", "").strip()
    teacher_query = request.args.get("teacher", "").strip()
    if not group and not teacher_query:
        return jsonify({"error": "No group or teacher specified"}), 400

    mode = request.args.get("mode", "study").strip().lower()
    if mode not in ("study", "session", "teacher"):
        mode = "study"
    is_session = mode == "session"
    start_date = _parse_date(request.args.get("date"))

    lookup_target = group or "261-333"
    try:
        raw_schedule = api.get_schedule(group=lookup_target, is_session=is_session)
        payload = _build_range_days(
            raw_schedule,
            mode,
            start_date,
            teacher_filter=teacher_query if mode == "teacher" else "",
        )
        return jsonify(payload)
    except Exception as e:
        print(f"!!! ОШИБКА API расписания: {e}")
        return jsonify(
            _fallback_payload(
                lookup_target,
                mode,
                start_date,
                teacher_filter=teacher_query if mode == "teacher" else "",
            )
        )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
