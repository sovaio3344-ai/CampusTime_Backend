# -*- coding: utf-8 -*-
import html as html_lib
import json
import os
import re
import sqlite3
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS

try:
    from mospolytech_api.api import API
    from mospolytech_api.schedule import Schedule
except (
    Exception
):  # Пакет может отсутствовать в окружении; локальные запасные данные всё равно работают.
    API = None
    Schedule = None

app = Flask(__name__, static_folder=".", static_url_path="")
CORS(app)

api = API() if API else None
DB_PATH = os.environ.get("CAMPUSTIME_DB") or os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "campustime.db"
)

_CACHE = {
    "groups": None,
    "students": {},
    "seen_teachers": {},
    "teacher_groups": {},
    "teacher_scan": "idle",
    "schedule": {},
}


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                group_code TEXT NOT NULL,
                avatar_url TEXT DEFAULT '',
                home_address TEXT DEFAULT '',
                updated_at TEXT NOT NULL
            )
            """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS user_state (
                user_id INTEGER PRIMARY KEY,
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS group_announcements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                group_code TEXT NOT NULL,
                author_name TEXT NOT NULL,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                tag TEXT DEFAULT 'От старосты',
                created_at TEXT NOT NULL,
                expires_at TEXT DEFAULT ''
            )
            """)
        try:
            conn.execute(
                "ALTER TABLE group_announcements ADD COLUMN expires_at TEXT DEFAULT ''"
            )
        except sqlite3.OperationalError:
            pass
        conn.execute("""
            CREATE TABLE IF NOT EXISTS schedule_overrides (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                group_code TEXT NOT NULL,
                day_index INTEGER NOT NULL,
                subject_title TEXT NOT NULL,
                action TEXT NOT NULL,
                new_start TEXT DEFAULT '',
                new_end TEXT DEFAULT '',
                updated_at TEXT NOT NULL
            )
            """)
        conn.commit()


init_db()


@app.after_request
def add_utf8_charset(response):
    if response.mimetype in (
        "text/html",
        "text/css",
        "application/javascript",
        "application/manifest+json",
        "image/svg+xml",
    ) or response.mimetype.startswith("text/"):
        response.headers["Content-Type"] = f"{response.mimetype}; charset=utf-8"
    return response


@app.route("/")
def index():
    return app.send_static_file("index.html")


def shorten_fio(full_name: str) -> str:
    if not full_name:
        return ""
    parts = [p.strip() for p in re.split(r"\s+", full_name.strip()) if p.strip()]
    if len(parts) < 2:
        return full_name.strip()
    if "." in parts[1]:
        return " ".join(parts)
    surname = parts[0]
    initials = "".join(f"{p[0].upper()}." for p in parts[1:3] if p)
    return f"{surname} {initials}".strip()


def _parse_date(date_str):
    if not date_str:
        return datetime.now().date()
    for fmt in ("%Y-%m-%d", "%d.%m.%Y"):
        try:
            return datetime.strptime(date_str.strip(), fmt).date()
        except ValueError:
            continue
    return datetime.now().date()


def _fetch_all_groups():
    if _CACHE["groups"] is not None:
        return _CACHE["groups"]

    groups = set()
    for method_name in ("get_groups", "groups", "get_all_groups"):
        fn = getattr(api, method_name, None)
        if callable(fn):
            try:
                res = fn()
                if isinstance(res, dict):
                    for k, v in res.items():
                        if isinstance(k, str) and re.search(r"\d{3}-\d{3}", k):
                            groups.add(k.strip())
                        if isinstance(v, str) and re.search(r"\d{3}-\d{3}", v):
                            groups.add(v.strip())
                        elif isinstance(v, dict) and v.get("title"):
                            groups.add(str(v["title"]).strip())
                elif isinstance(res, list):
                    for item in res:
                        if isinstance(item, str):
                            groups.add(item.strip())
                        elif isinstance(item, dict):
                            name = (
                                item.get("title")
                                or item.get("name")
                                or item.get("group")
                            )
                            if name:
                                groups.add(str(name).strip())
            except Exception:
                pass

    if not groups:
        try:
            req = urllib.request.Request(
                "https://rasp.dmami.ru/groups-list.json",
                headers={
                    "User-Agent": "Mozilla/5.0",
                    "Referer": "https://rasp.dmami.ru/",
                },
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                raw_groups = data.get("groups") if isinstance(data, dict) else data
                if isinstance(raw_groups, list):
                    for g in raw_groups:
                        if g:
                            groups.add(str(g).strip())
                elif isinstance(raw_groups, dict):
                    for k in raw_groups.keys():
                        groups.add(str(k).strip())
        except Exception:
            pass

    if not groups:
        groups.update(
            [
                "261-331",
                "261-332",
                "261-333",
                "261-334",
                "261-335",
                "261-321",
                "261-322",
                "261-311",
                "261-312",
                "251-331",
                "251-332",
                "251-333",
                "241-331",
                "241-332",
                "231-331",
            ]
        )

    _CACHE["groups"] = sorted(groups)
    return _CACHE["groups"]


def _register_schedule_teachers(raw_schedule, group=None):
    try:
        for item in _extract_teachers_from_schedule(raw_schedule):
            full = item["full"]
            _CACHE["seen_teachers"][full] = item["short"]
            if group:
                _CACHE["teacher_groups"].setdefault(full, set()).add(group)
    except Exception:
        pass


def _teacher_scan_worker():
    def fetch_one(group):
        try:
            return group, api.get_schedule(group=group, is_session=False)
        except Exception:
            return group, None

    groups = list(_fetch_all_groups())
    with ThreadPoolExecutor(max_workers=6) as pool:
        for group, raw in pool.map(fetch_one, groups):
            if raw:
                _CACHE["schedule"][(group, False)] = raw
                _register_schedule_teachers(raw, group)
    _CACHE["teacher_scan"] = "done"


def _ensure_teacher_scan():
    if _CACHE["teacher_scan"] == "idle" and api is not None:
        _CACHE["teacher_scan"] = "running"
        threading.Thread(target=_teacher_scan_worker, daemon=True).start()


def _fetch_all_teachers():
    if api is not None:
        for method_name in ("get_teachers", "teachers", "get_all_teachers", "get_staff"):
            fn = getattr(api, method_name, None)
            if not callable(fn):
                continue
            try:
                res = fn()
                if isinstance(res, list):
                    for item in res:
                        if isinstance(item, str) and item.strip():
                            full = item.strip()
                        elif isinstance(item, dict):
                            full = (
                                item.get("name")
                                or item.get("fio")
                                or item.get("title")
                                or ""
                            ).strip()
                        else:
                            full = ""
                        if full:
                            _CACHE["seen_teachers"][full] = shorten_fio(full)
                elif isinstance(res, dict):
                    for k, v in res.items():
                        full = (
                            v.get("name") if isinstance(v, dict) else str(v or k)
                        ).strip()
                        if full:
                            _CACHE["seen_teachers"][full] = shorten_fio(full)
            except Exception:
                pass

    _ensure_teacher_scan()
    return [
        {"full": k, "short": v}
        for k, v in sorted(_CACHE["seen_teachers"].items(), key=lambda x: x[1])
    ]


def _get_group_schedule(group, is_session=False):
    key = (group, is_session)
    cached = _CACHE["schedule"].get(key)
    if cached is not None:
        return cached
    last_exc = None
    for attempt in range(2):
        try:
            raw = api.get_schedule(group=group, is_session=is_session)
            _CACHE["schedule"][key] = raw
            _register_schedule_teachers(raw, group)
            return raw
        except Exception as exc:
            last_exc = exc
            if attempt == 0:
                time.sleep(1)
    raise last_exc


def _teacher_groups_for(query):
    q = (query or "").strip().lower()
    if not q:
        return []
    q_short = shorten_fio(query).lower()
    groups = set()
    for full, gs in _CACHE["teacher_groups"].items():
        short = _CACHE["seen_teachers"].get(full, "").lower()
        if q in full.lower() or q in short or q_short in short:
            groups |= gs
    return sorted(groups)


def _fetch_group_students(group: str):
    if group in _CACHE["students"]:
        return _CACHE["students"][group]

    students = []
    if api is not None:
        try:
            # get_students принимает СПИСОК групп и возвращает dict {group: [...]}
            data = api.get_students([group])
            batch = data.get(group) if isinstance(data, dict) else None
            if isinstance(batch, list):
                for item in batch:
                    if isinstance(item, dict):
                        name = (
                            item.get("student")
                            or item.get("fio")
                            or item.get("name")
                            or ""
                        ).strip()
                    else:
                        name = str(item).strip()
                    if name:
                        students.append(name)
        except Exception as e:
            print(f"!!! ОШИБКА API студентов [{group}]: {e}")

    students = sorted(set(students))
    if students:
        _CACHE["students"][group] = students
    return students


@app.route("/api/groups")
def get_groups():
    q = request.args.get("q", "").strip().lower()
    groups = _fetch_all_groups()
    filtered = [g for g in groups if q in g.lower()] if q else groups
    return jsonify({"groups": filtered[:40], "total": len(groups)})


@app.route("/api/students")
def get_students():
    group = request.args.get("group", "").strip()
    if not group:
        return jsonify({"error": "Group is required"}), 400
    all_groups = _fetch_all_groups()
    if group not in all_groups:
        return jsonify(
            {
                "error": "Группа не найдена в базе Московского Политеха",
                "exists": False,
            }
        )
    students = _fetch_group_students(group)
    return jsonify({"group": group, "exists": True, "students": students})


@app.route("/api/teachers")
def get_teachers():
    q = request.args.get("q", "").strip().lower()
    teachers = _fetch_all_teachers()
    total = len(teachers)
    if q:
        teachers = [
            t for t in teachers if q in t["full"].lower() or q in t["short"].lower()
        ]
    return jsonify(
        {
            "teachers": teachers[:2000],
            "total": total,
            "loading": _CACHE["teacher_scan"] != "done",
        }
    )


@app.route("/api/session", methods=["GET", "POST"])
def session_endpoint():
    now_iso = datetime.utcnow().isoformat()
    if request.method == "GET":
        full_name_q = (request.args.get("full_name") or "").strip()
        group_code_q = (request.args.get("group_code") or "").strip()
        with get_db() as conn:
            if full_name_q and group_code_q:
                row = conn.execute(
                    "SELECT * FROM users WHERE full_name = ? AND group_code = ? ORDER BY id DESC LIMIT 1",
                    (full_name_q, group_code_q),
                ).fetchone()
            else:
                row = conn.execute(
                    "SELECT * FROM users ORDER BY id DESC LIMIT 1"
                ).fetchone()
            if not row:
                return jsonify({"user": None, "state": None, "announcements": []})
            st_row = conn.execute(
                "SELECT state_json FROM user_state WHERE user_id = ?", (row["id"],)
            ).fetchone()
            anns = conn.execute(
                "SELECT * FROM group_announcements WHERE group_code = ? ORDER BY id DESC LIMIT 20",
                (row["group_code"],),
            ).fetchall()
            return jsonify(
                {
                    "user": dict(row),
                    "state": json.loads(st_row["state_json"]) if st_row else None,
                    "announcements": [dict(a) for a in anns],
                }
            )

    payload = request.get_json(silent=True) or {}
    full_name = (payload.get("full_name") or "").strip()
    group_code = (payload.get("group_code") or "").strip()
    avatar_url = payload.get("avatar_url") or ""
    home_address = payload.get("home_address") or ""
    state_obj = payload.get("state")

    if not full_name or not group_code:
        return jsonify({"error": "full_name and group_code are required"}), 400

    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE full_name = ? AND group_code = ?",
            (full_name, group_code),
        ).fetchone()
        if existing:
            user_id = existing["id"]
            conn.execute(
                """
                UPDATE users
                SET avatar_url = COALESCE(NULLIF(?, ''), avatar_url),
                    home_address = COALESCE(NULLIF(?, ''), home_address),
                    updated_at = ?
                WHERE id = ?
                """,
                (avatar_url, home_address, now_iso, user_id),
            )
        else:
            cur = conn.execute(
                """
                INSERT INTO users (full_name, group_code, avatar_url, home_address, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (full_name, group_code, avatar_url, home_address, now_iso),
            )
            user_id = cur.lastrowid

        if state_obj is not None:
            conn.execute(
                """
                INSERT INTO user_state (user_id, state_json, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET
                    state_json = excluded.state_json,
                    updated_at = excluded.updated_at
                """,
                (user_id, json.dumps(state_obj, ensure_ascii=False), now_iso),
            )

        conn.commit()
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        anns = conn.execute(
            "SELECT * FROM group_announcements WHERE group_code = ? ORDER BY id DESC LIMIT 20",
            (group_code,),
        ).fetchall()
        return jsonify(
            {
                "ok": True,
                "user": dict(user_row),
                "announcements": [dict(a) for a in anns],
            }
        )


@app.route("/api/headman/announce", methods=["POST"])
def headman_announce():
    payload = request.get_json(silent=True) or {}
    group_code = (payload.get("group_code") or "").strip()
    author_name = (payload.get("author_name") or "Староста").strip()
    title = (payload.get("title") or "").strip()
    body = (payload.get("body") or "").strip()
    tag = (payload.get("tag") or "От старосты").strip()
    expires_at = (payload.get("expires_at") or "").strip()
    now_iso = datetime.utcnow().strftime("%d.%m %H:%M")

    if not group_code or not title or not body:
        return jsonify({"error": "Заполните заголовок и текст объявления"}), 400

    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO group_announcements (group_code, author_name, title, body, tag, created_at, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (group_code, author_name, title, body, tag, now_iso, expires_at),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM group_announcements WHERE id = ?", (cur.lastrowid,)
        ).fetchone()
        return jsonify({"ok": True, "announcement": dict(row)}), 201


@app.route("/api/headman/announcements", methods=["GET"])
def headman_announcements():
    group_code = (request.args.get("group_code") or "").strip()
    if not group_code:
        return jsonify({"announcements": []})
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM group_announcements WHERE group_code = ? ORDER BY id DESC LIMIT 30",
            (group_code,),
        ).fetchall()
    now = datetime.utcnow()
    active = []
    for row in rows:
        exp = (row["expires_at"] or "").strip()
        if exp:
            try:
                exp_dt = datetime.fromisoformat(exp.replace("Z", "+00:00")).replace(tzinfo=None)
                if exp_dt <= now:
                    continue
            except ValueError:
                pass
        active.append(dict(row))
    return jsonify({"announcements": active})


@app.route("/api/headman/announce/<int:ann_id>", methods=["DELETE"])
def headman_delete_announcement(ann_id):
    group_code = (request.args.get("group_code") or "").strip()
    with get_db() as conn:
        if group_code:
            cur = conn.execute(
                "DELETE FROM group_announcements WHERE id = ? AND group_code = ?",
                (ann_id, group_code),
            )
        else:
            cur = conn.execute(
                "DELETE FROM group_announcements WHERE id = ?", (ann_id,)
            )
        conn.commit()
    return jsonify({"ok": True, "deleted": cur.rowcount})


def _teacher_name(value) -> str:
    if isinstance(value, dict):
        return (value.get("name") or "").strip()
    return str(value or "").strip()


def _extract_teachers_from_schedule(raw_schedule):
    teachers = {}
    for day_list in raw_schedule.get("grid", []):
        for slot in day_list:
            for subj in slot:
                for t in subj.get("teachers") or []:
                    full = _teacher_name(t)
                    if full:
                        teachers[full] = shorten_fio(full)
    return [
        {"full": k, "short": v} for k, v in sorted(teachers.items(), key=lambda x: x[1])
    ]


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
        raw_t_names = [
            name for name in (_teacher_name(t) for t in (subject.get("teachers") or []))
            if name
        ]
        short_t_names = [shorten_fio(n) for n in raw_t_names]

        if t_query and not any(
            t_query in full.lower() or t_query in short.lower()
            for full, short in zip(raw_t_names, short_t_names)
        ):
            continue

        title = subject.get("title", "Без названия")
        lesson_type = subject.get("type", "")
        rooms = subject.get("rooms", [])
        groups_list = subject.get("groups") or lesson_item.get("groups") or []
        time_arr = lesson_item.get("time", ["", ""])
        time_str = f"{time_arr[0]}-{time_arr[1]}" if len(time_arr) == 2 else ""

        teacher_label = f" · {', '.join(short_t_names)}" if short_t_names else ""
        groups_label = (
            f" ({', '.join(str(g) for g in groups_list)})"
            if groups_list and teacher_filter
            else ""
        )
        key = (title, time_str, lesson_type, teacher_label, groups_label)
        if key in seen:
            continue
        seen.add(key)

        slots.append(
            {
                "subject": f"{title}{teacher_label}{groups_label}",
                "type": lesson_type,
                "time": time_str,
                "audience": rooms,
                "teachers": short_t_names,
            }
        )
    return slots


def _build_range_days(raw_schedule, mode, start_date, teacher_filter=""):
    sch = Schedule(raw_schedule)
    dates_bounds = raw_schedule.get("dates") or []
    sched_teachers = _extract_teachers_from_schedule(raw_schedule)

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
        "teachers": sched_teachers,
        "from": start_date.isoformat(),
        "to": end_date.isoformat(),
        "days": days_map,
        "grid": grid,
    }


def _fetch_teacher_global_schedule(teacher_query: str):
    for method_name in (
        "get_teacher_schedule",
        "get_schedule_by_teacher",
        "teacher_schedule",
    ):
        fn = getattr(api, method_name, None)
        if callable(fn):
            try:
                return fn(teacher_query)
            except Exception:
                pass
    try:
        return api.get_schedule(teacher=teacher_query)
    except Exception:
        return None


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
                        "subject": f"Экзамен · Математический анализ · {sample_teachers[0]}",
                        "type": "Exam",
                        "time": "10:00-12:00",
                        "audience": ["305"],
                        "teachers": [sample_teachers[0]],
                    }
                ]
            elif wd == 4:
                days_map[iso_key] = [
                    {
                        "subject": f"Зачёт · Программирование · {sample_teachers[1]}",
                        "type": "Test",
                        "time": "11:00-12:30",
                        "audience": ["412"],
                        "teachers": [sample_teachers[1]],
                    }
                ]
        elif mode == "teacher":
            chosen_teacher = (
                shorten_fio(teacher_filter) if teacher_filter else sample_teachers[0]
            )
            if wd == 0:
                days_map[iso_key] = [
                    {
                        "subject": f"Математический анализ (Лекция) · {chosen_teacher} · гр. 261-331, 261-332",
                        "type": "Lecture",
                        "time": "09:00-10:30",
                        "audience": ["А-201"],
                        "teachers": [chosen_teacher],
                    },
                    {
                        "subject": f"Математический анализ (Практика) · {chosen_teacher} · гр. 261-333",
                        "type": "Practice",
                        "time": "10:40-12:10",
                        "audience": ["305"],
                        "teachers": [chosen_teacher],
                    },
                ]
            elif wd == 2:
                days_map[iso_key] = [
                    {
                        "subject": f"Высшая математика · {chosen_teacher} · гр. 251-321",
                        "type": "Practice",
                        "time": "12:20-13:50",
                        "audience": ["Н-404"],
                        "teachers": [chosen_teacher],
                    }
                ]
            elif wd == 4:
                days_map[iso_key] = [
                    {
                        "subject": f"Консультация · {chosen_teacher} · все потоки",
                        "type": "Consultation",
                        "time": "14:00-15:30",
                        "audience": ["305"],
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
        "teachers": [{"full": t, "short": t} for t in sample_teachers],
        "from": start_date.isoformat(),
        "to": end_date.isoformat(),
        "days": days_map,
        "grid": grid,
        "fallback": True,
    }


_UNI_MONTHS = {
    "января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5, "июня": 6,
    "июля": 7, "августа": 8, "сентября": 9, "октября": 10, "ноября": 11, "декабря": 12,
}
_UNI_EVENTS_CACHE = {"ts": 0.0, "items": [], "failed_ts": 0.0}


def _fetch_uni_events(force=False):
    now = time.time()
    if not force and _UNI_EVENTS_CACHE["items"] and now - _UNI_EVENTS_CACHE["ts"] < 1800:
        return _UNI_EVENTS_CACHE["items"]
    if not force and now - _UNI_EVENTS_CACHE["failed_ts"] < 120:
        return _UNI_EVENTS_CACHE["items"]
    try:
        req = urllib.request.Request(
            "https://mospolytech.ru/events/",
            headers={"User-Agent": "Mozilla/5.0 (compatible; CampusTime/1.0)"},
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            page = resp.read().decode("utf-8", "replace")
        items = []
        seen = set()
        chunks = page.split("card-news-wide-list__item")
        for chunk in chunks[1:]:
            link_m = re.search(r'card-news-wide__link"\s+href="([^"]+)"', chunk)
            title_m = re.search(r'card-news-wide__title">(.*?)</div>', chunk, re.S)
            date_m = re.search(
                r'card-news-wide__date">\s*<span>(\d{1,2})</span>\s*<span>([^<]+)<br\s*/?>\s*(\d{4})</span>',
                chunk,
                re.S,
            )
            text_m = re.search(r'card-news-wide__text">(.*?)</div>', chunk, re.S)
            img_m = re.search(r'data-src="([^"]+)"', chunk)
            if not (link_m and title_m and date_m):
                continue
            month = _UNI_MONTHS.get(re.sub(r"[^а-яё]", "", date_m.group(2).strip().lower()))
            if not month:
                continue
            try:
                ev_date = datetime(int(date_m.group(3)), month, int(date_m.group(1)))
            except ValueError:
                continue
            if ev_date < datetime.utcnow() - timedelta(days=45):
                continue
            title = re.sub(r"<[^>]+>", " ", html_lib.unescape(title_m.group(1)))
            title = re.sub(r"\s+", " ", title).strip()
            desc = ""
            if text_m:
                desc = re.sub(r"<[^>]+>", " ", html_lib.unescape(text_m.group(1)))
                desc = re.sub(r"\s+", " ", desc).strip()
                if desc.endswith("..."):
                    desc = desc[:-3].rstrip() + "…"
            link = link_m.group(1).strip()
            if link.startswith("/"):
                link = "https://mospolytech.ru" + link
            img = img_m.group(1).strip() if img_m else ""
            if img.startswith("/"):
                img = "https://mospolytech.ru" + img
            key = link or title
            if not title or key in seen:
                continue
            seen.add(key)
            items.append(
                {
                    "id": re.sub(r"[^a-z0-9]+", "-", link.rstrip("/").split("/")[-1].lower())[:48] or str(len(items)),
                    "dateIso": ev_date.strftime("%Y-%m-%d"),
                    "title": title,
                    "text": desc,
                    "url": link,
                    "image": img,
                    "source": "Мосполитех",
                }
            )
        if items:
            items.sort(key=lambda x: x["dateIso"])
            _UNI_EVENTS_CACHE["items"] = items
            _UNI_EVENTS_CACHE["ts"] = now
            return items
        _UNI_EVENTS_CACHE["failed_ts"] = now
    except Exception as e:
        print(f"!!! Ошибка загрузки внеучебных событий: {e}")
        _UNI_EVENTS_CACHE["failed_ts"] = now
    return _UNI_EVENTS_CACHE["items"]


@app.route("/api/events")
def uni_events():
    items = _fetch_uni_events(force=request.args.get("refresh") == "1")
    return jsonify(
        {
            "events": items,
            "source": "Мосполитех",
            "url": "https://mospolytech.ru/events/",
        }
    )


_ROOM_SCAN_LOCK = threading.Lock()
_ROOM_SCAN = {
    "date": "",
    "run": 0,
    "loading": False,
    "scanned": 0,
    "failed": 0,
    "total": 0,
    "lessons": {},
    "updated_at": "",
    "finished": False,
}


def _moscow_now():
    return datetime.utcnow() + timedelta(hours=3)


def _parse_hhmm(value, default=None):
    m = re.match(r"^\s*(\d{1,2}):(\d{2})\s*$", str(value or ""))
    if not m:
        return default
    h, mi = int(m.group(1)), int(m.group(2))
    if 0 <= h <= 23 and 0 <= mi <= 59:
        return h * 60 + mi
    return default


def _parse_lesson_time(text):
    m = re.search(r"(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})", str(text or ""))
    if not m:
        return None
    s = _parse_hhmm(m.group(1))
    e = _parse_hhmm(m.group(2))
    if s is None or e is None or e <= s:
        return None
    return s, e


def _room_campus(room):
    r = str(room or "").strip().lower()
    if "михалков" in r or r.startswith("мк"):
        return "mk"
    if "корчагин" in r or r.startswith("пк"):
        return "pk"
    if "пряниш" in r or r.startswith("пр"):
        return "pr"
    if "автозавод" in r or r.startswith("ав"):
        return "av"
    return "bs"


def _room_display(room):
    r = re.sub(r"\s+", " ", str(room or "").strip())
    r = r.strip(".-–— ")
    return r or str(room or "").strip()


def _room_key(room):
    r = _room_display(room).lower()
    r = re.sub(r"^ауд\.?\s*", "", r)
    r = re.sub(r"[.\-–—\"'«»()]", "", r)
    r = re.sub(r"\s+", " ", r).strip()
    return r


def _room_scan_targets(user_group=""):
    try:
        all_groups = list(_fetch_all_groups())
    except Exception:
        all_groups = []
    targets = []
    ug = (user_group or "").strip()
    if ug:
        targets.append(ug)
    if all_groups:
        step = max(1, len(all_groups) // 41)
        for idx in range(0, len(all_groups), step):
            g = all_groups[idx]
            if g and g not in targets:
                targets.append(g)
            if len(targets) >= 42:
                break
    return targets


def _room_scan_worker(date_iso, run_id):
    try:
        target_date = datetime.strptime(date_iso, "%Y-%m-%d").date()
    except ValueError:
        with _ROOM_SCAN_LOCK:
            if _ROOM_SCAN.get("run") == run_id:
                _ROOM_SCAN["loading"] = False
                _ROOM_SCAN["finished"] = True
        return

    with _ROOM_SCAN_LOCK:
        targets = list(_ROOM_SCAN.get("targets") or [])

    def fetch_one(group):
        try:
            raw = _get_group_schedule(group, False)
            if not raw:
                return group, None
            sch = Schedule(raw)
            extracted = _extract_lessons_for_date(sch, target_date)
            items = []
            for lesson in extracted:
                tr = _parse_lesson_time(lesson.get("time", ""))
                if not tr:
                    continue
                for room in lesson.get("audience") or []:
                    room_s = str(room).strip()
                    if room_s:
                        items.append({"room": room_s, "s": tr[0], "e": tr[1]})
            return group, items
        except Exception:
            return group, None

    success = 0
    failed = 0
    try:
        with ThreadPoolExecutor(max_workers=6) as pool:
            for group, items in pool.map(fetch_one, targets):
                with _ROOM_SCAN_LOCK:
                    if _ROOM_SCAN.get("run") != run_id:
                        return
                    if items is None:
                        failed += 1
                        _ROOM_SCAN["failed"] = failed
                    else:
                        success += 1
                        _ROOM_SCAN["lessons"][group] = items
                        _ROOM_SCAN["scanned"] = success
    except Exception as exc:
        print(f"!!! Ошибка сканирования аудиторий: {exc}")
    with _ROOM_SCAN_LOCK:
        if _ROOM_SCAN.get("run") == run_id:
            _ROOM_SCAN["loading"] = False
            _ROOM_SCAN["finished"] = True
            _ROOM_SCAN["updated_at"] = _moscow_now().isoformat(timespec="seconds")


def _ensure_room_scan(date_iso, user_group, force):
    with _ROOM_SCAN_LOCK:
        same_date = _ROOM_SCAN.get("date") == date_iso
        loading = _ROOM_SCAN.get("loading")
        if same_date and (loading or (not force and _ROOM_SCAN.get("finished"))):
            return
    if api is None or Schedule is None:
        with _ROOM_SCAN_LOCK:
            _ROOM_SCAN.update(
                {
                    "date": date_iso,
                    "loading": False,
                    "finished": True,
                    "scanned": 0,
                    "failed": 1,
                    "total": 0,
                    "lessons": {},
                    "targets": [],
                    "updated_at": _moscow_now().isoformat(timespec="seconds"),
                }
            )
        return
    targets = _room_scan_targets(user_group)
    with _ROOM_SCAN_LOCK:
        if _ROOM_SCAN.get("date") == date_iso and _ROOM_SCAN.get("loading"):
            return
        run_id = int(_ROOM_SCAN.get("run") or 0) + 1
        _ROOM_SCAN.update(
            {
                "date": date_iso,
                "run": run_id,
                "loading": True,
                "finished": False,
                "scanned": 0,
                "failed": 0,
                "total": len(targets),
                "lessons": {},
                "targets": targets,
                "updated_at": "",
            }
        )
    threading.Thread(
        target=_room_scan_worker, args=(date_iso, run_id), daemon=True
    ).start()


@app.route("/api/rooms/free")
def free_rooms():
    campus = (request.args.get("campus") or "bs").strip().lower()
    if campus not in ("bs", "pk", "av", "pr", "mk"):
        campus = "bs"
    now_msk = _moscow_now()
    date_iso = (request.args.get("date") or "").strip()
    try:
        datetime.strptime(date_iso, "%Y-%m-%d")
    except ValueError:
        date_iso = now_msk.strftime("%Y-%m-%d")
    at_raw = request.args.get("at")
    at_min = _parse_hhmm(at_raw, now_msk.hour * 60 + now_msk.minute)
    try:
        duration = int(request.args.get("duration") or 90)
    except ValueError:
        duration = 90
    duration = max(30, min(180, duration))
    end_min = at_min + duration
    at_label = f"{at_min // 60:02d}:{at_min % 60:02d}"
    end_label = f"{(end_min // 60) % 24:02d}:{end_min % 60:02d}"

    user_group = (request.args.get("group") or "").strip()
    force = request.args.get("refresh") == "1"
    _ensure_room_scan(date_iso, user_group, force)

    with _ROOM_SCAN_LOCK:
        snap = {
            "date": _ROOM_SCAN.get("date") or "",
            "loading": bool(_ROOM_SCAN.get("loading")),
            "scanned": int(_ROOM_SCAN.get("scanned") or 0),
            "failed": int(_ROOM_SCAN.get("failed") or 0),
            "total": int(_ROOM_SCAN.get("total") or 0),
            "finished": bool(_ROOM_SCAN.get("finished")),
            "updated_at": _ROOM_SCAN.get("updated_at") or "",
            "lessons": {
                g: list(v) for g, v in (_ROOM_SCAN.get("lessons") or {}).items()
            }
            if _ROOM_SCAN.get("date") == date_iso
            else {},
        }

    response = {
        "campus": campus,
        "date": date_iso,
        "at": at_label,
        "duration": duration,
        "until": end_label,
        "loading": snap["loading"],
        "scanned": snap["scanned"],
        "total": snap["total"],
        "updated_at": snap["updated_at"],
        "rooms": [],
        "error": "",
    }

    if snap["date"] != date_iso or not snap["finished"]:
        if snap["finished"] and snap["scanned"] == 0 and snap["failed"] > 0:
            response["error"] = "Расписание групп временно недоступно. Попробуйте обновить позже."
        return jsonify(response)

    if snap["scanned"] == 0 and snap["failed"] > 0:
        response["error"] = "Расписание групп временно недоступно. Попробуйте обновить позже."
        return jsonify(response)

    seen = {}
    busy = set()
    for items in snap["lessons"].values():
        for lesson in items:
            room = lesson["room"]
            if _room_campus(room) != campus:
                continue
            key = _room_key(room)
            if not key:
                continue
            if key not in seen:
                seen[key] = _room_display(room)
            if lesson["s"] < end_min and lesson["e"] > at_min:
                busy.add(key)

    free = [
        {"room": seen[key], "freeUntil": end_label, "campus": campus}
        for key in seen
        if key not in busy
    ]
    free.sort(key=lambda x: (len(x["room"]), x["room"].casefold()))
    response["rooms"] = free[:40]
    return jsonify(response)


@app.route("/schedule")
def get_schedule():
    group = request.args.get("group", "").strip()
    teacher_query = request.args.get("teacher", "").strip()
    mode = request.args.get("mode", "study").strip().lower()
    if mode not in ("study", "session", "teacher"):
        mode = "study"

    if mode != "teacher" and not group:
        return jsonify({"error": "No group specified"}), 400

    is_session = mode == "session"
    start_date = _parse_date(request.args.get("date"))
    lookup_target = group or "261-333"

    try:
        if mode == "teacher":
            global_raw = (
                _fetch_teacher_global_schedule(teacher_query) if teacher_query else None
            )
            if global_raw:
                payload = _build_range_days(
                    global_raw, "teacher", start_date, teacher_filter=""
                )
                return jsonify(payload)

            all_groups = _fetch_all_groups()
            scan_groups = _teacher_groups_for(teacher_query)
            if not scan_groups:
                _ensure_teacher_scan()
                scan_groups = list(dict.fromkeys([lookup_target] + all_groups[:15]))
            merged_days = {}
            for g in scan_groups:
                try:
                    raw_g = _get_group_schedule(g, False)
                    part = _build_range_days(
                        raw_g, "teacher", start_date, teacher_filter=teacher_query
                    )
                    for iso_k, items in part["days"].items():
                        for it in items:
                            it_copy = dict(it)
                            if g not in it_copy["subject"]:
                                it_copy["subject"] = f"{it_copy['subject']} · гр. {g}"
                            merged_days.setdefault(iso_k, []).append(it_copy)
                except Exception:
                    continue

            if merged_days:
                return jsonify(
                    {
                        "group": "",
                        "mode": "teacher",
                        "is_session": False,
                        "teachers": _fetch_all_teachers(),
                        "from": start_date.isoformat(),
                        "to": (start_date + timedelta(days=90)).isoformat(),
                        "days": merged_days,
                        "grid": [[] for _ in range(7)],
                    }
                )
            return jsonify(
                _fallback_payload(
                    "", "teacher", start_date, teacher_filter=teacher_query
                )
            )

        raw_schedule = _get_group_schedule(lookup_target, is_session)
        payload = _build_range_days(raw_schedule, mode, start_date, teacher_filter="")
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
