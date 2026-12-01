# -*- coding: utf-8 -*-
from flask import Flask, request, jsonify
from flask_cors import CORS
from mospolytech_api.api import API
from mospolytech_api.schedule import Schedule
from datetime import datetime
import traceback

# Эта строчка говорит Flask, что файлы сайта (html, css, js) лежат в этой же папке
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


# Когда кто-то заходит на сайт, отдаем index.html
@app.route("/")
def index():
    return app.send_static_file("index.html")


@app.route("/schedule")
def get_schedule():
    group = request.args.get("group")
    if not group:
        return jsonify({"error": "No group specified"}), 400

    print(f"--> Запрос. Группа: {group}.")

    try:
        raw_schedule = api.get_schedule(group=group, is_session=False)
        sch = Schedule(raw_schedule)
        today_str = datetime.now().strftime("%d.%m.%Y")
        week_data = sch.get_week(today_str)

        new_grid = [[] for _ in range(7)]

        for day_idx, day_obj in enumerate(week_data.get("week", [])):
            if day_idx >= 7:
                break

            for lesson_item in day_obj.get("day", []):
                subject = lesson_item.get("subject")
                if subject:
                    time_arr = lesson_item.get("time", ["", ""])
                    time_str = (
                        f"{time_arr[0]}-{time_arr[1]}" if len(time_arr) == 2 else ""
                    )

                    is_duplicate = False
                    for existing_slot in new_grid[day_idx]:
                        if (
                            existing_slot[0]["subject"] == subject.get("title")
                            and existing_slot[0]["time"] == time_str
                        ):
                            is_duplicate = True
                            break

                    if not is_duplicate:
                        new_grid[day_idx].append(
                            [
                                {
                                    "subject": subject.get("title", "Без названия"),
                                    "time": time_str,
                                    "audience": subject.get("rooms", []),
                                }
                            ]
                        )

        return jsonify({"grid": new_grid})

    except Exception as e:
        print(f"!!! ОШИБКА: {e}")
        mock_schedule = {
            "grid": [
                [
                    [],
                    [
                        {
                            "subject": "Программирование",
                            "time": "10:40-12:10",
                            "audience": ["101"],
                        }
                    ],
                ],
                [
                    [
                        {
                            "subject": "Математический анализ",
                            "time": "09:00-10:30",
                            "audience": ["305"],
                        }
                    ]
                ],
                [
                    [],
                    [],
                    [
                        {
                            "subject": "Иностранный язык",
                            "time": "14:00-15:30",
                            "audience": ["410"],
                        }
                    ],
                ],
                [[{"subject": "Физика", "time": "14:00-15:30", "audience": ["777"]}]],
                [],
            ]
        }
        return jsonify(mock_schedule)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
