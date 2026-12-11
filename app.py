from flask import Flask, jsonify, send_from_directory, request, render_template
app = Flask(__name__)

# Home route
@app.route("/")
def home():
    return render_template("index.html")

# Health check API
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "project": "AJITH ACADEMY",
        "status": "Healthy",
        "message": "Backend is running successfully"
    })

# Student Management API

students = []

@app.route("/api/students", methods=["GET"])
def get_students():
    return jsonify({
        "success": True,
        "total_students": len(students),
        "students": students
    })
@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    grade = data.get("grade", "").strip()

    if not name or not grade:
        return jsonify({
            "success": False,
            "message": "Name and grade are required"
        }), 400

    student = {
        "id": len(students) + 1,
        "name": name,
        "grade": grade
    }

    students.append(student)

    return jsonify({
        "success": True,
        "message": "Student registered successfully",
        "student": student
    }), 201
if __name__ == "__main__":
    app.run(debug=True, port=5000)