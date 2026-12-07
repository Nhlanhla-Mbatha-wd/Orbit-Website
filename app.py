from datetime import date, datetime, timezone
from pathlib import Path
import re
import sqlite3

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

DATABASE = Path(__file__).with_name("bookings.sqlite3")
DESTINATIONS = {"The Moon", "Mars", "Europa"}


def initialize_database():
    with sqlite3.connect(DATABASE) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS booking_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                travel_date TEXT NOT NULL,
                travelers INTEGER NOT NULL,
                destination TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


initialize_database()


@app.get("/")
def home():
    return render_template("index.html")


@app.post("/api/bookings")
def create_booking():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify(error="Please submit the form again."), 400

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip()
    travel_date = str(data.get("date", "")).strip()
    destination = str(data.get("destination", "")).strip()

    try:
        travelers = int(data.get("travelers", 0))
        date.fromisoformat(travel_date)
    except (TypeError, ValueError):
        return jsonify(error="Check the travel date and traveler count."), 400

    if not 1 <= len(name) <= 100:
        return jsonify(error="Enter a name between 1 and 100 characters."), 400

    if len(email) > 254 or not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+", email
    ):
        return jsonify(error="Enter a valid email address."), 400

    if not 1 <= travelers <= 4:
        return jsonify(error="Choose between 1 and 4 travelers."), 400

    if destination not in DESTINATIONS:
        return jsonify(error="Choose a listed destination."), 400

    with sqlite3.connect(DATABASE) as connection:
        connection.execute(
            """
            INSERT INTO booking_requests
                (name, email, travel_date, travelers, destination, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                name,
                email,
                travel_date,
                travelers,
                destination,
                datetime.now(timezone.utc).isoformat(),
            ),
        )

    return jsonify(message="Your booking request was saved."), 201


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)