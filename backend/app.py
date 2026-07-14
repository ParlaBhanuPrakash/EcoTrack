import datetime
import io
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

from config import Config
from database import db_get_user, db_update_user, db_get_activities, db_get_suggestions, db_add_activity
from services.auth_service import register_user, login_user, verify_token
from services.calculator_service import (
    calculate_travel_emissions, 
    calculate_food_emissions, 
    calculate_energy_emissions
)
from services.ai_service import generate_ai_suggestions
from services.analytics_service import (
    get_date_range, 
    aggregate_activities_by_day, 
    evaluate_and_award_badges,
    calculate_streaks
)
from services.report_service import generate_pdf_report

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing for React frontend

def token_required(f):
    """Decorator to verify standard JWT / Firebase token in Authorization header."""
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({"message": "Authentication token is missing"}), 401
            
        user_info = verify_token(token)
        if not user_info:
            return jsonify({"message": "Token is invalid or expired"}), 401
            
        return f(user_info, *args, **kwargs)
    return decorated

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "mode": "DEV_MODE (mock)" if Config.DEV_MODE else "PRODUCTION"}), 200

# ----------------- AUTHENTICATION -----------------

@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.get_json() or {}
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    
    if not name or not email or not password:
        return jsonify({"message": "Name, email, and password are required"}), 400
        
    try:
        res = register_user(name, email, password)
        return jsonify(res), 201
    except ValueError as e:
        return jsonify({"message": str(e)}), 400
    except Exception as e:
        return jsonify({"message": f"An error occurred: {e}"}), 500

@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    
    if not email or not password:
        return jsonify({"message": "Email and password are required"}), 400
        
    try:
        res = login_user(email, password)
        return jsonify(res), 200
    except ValueError as e:
        return jsonify({"message": str(e)}), 400
    except Exception as e:
        return jsonify({"message": f"An error occurred: {e}"}), 500

# ----------------- USER PROFILE -----------------

@app.route("/api/user/budget", methods=["PUT"])
@token_required
def update_budget(user_info):
    data = request.get_json() or {}
    budget = data.get("carbonBudget")
    
    if budget is None:
        return jsonify({"message": "carbonBudget is required"}), 400
        
    try:
        budget_val = float(budget)
        if budget_val <= 0:
            return jsonify({"message": "Budget must be greater than zero"}), 400
    except ValueError:
        return jsonify({"message": "Invalid budget value"}), 400
        
    user_id = user_info["userId"]
    updated_user = db_update_user(user_id, {"carbonBudget": budget_val})
    
    if updated_user:
        # Strip password hash if present in mock db
        updated_user.pop("password_hash", None)
        return jsonify(updated_user), 200
    return jsonify({"message": "User not found"}), 404

# ----------------- HABIT LOGGER -----------------

@app.route("/api/activity/travel", methods=["POST"])
@token_required
def log_travel(user_info):
    data = request.get_json() or {}
    date = data.get("date", datetime.date.today().isoformat())
    transport_type = data.get("transportType")
    distance = data.get("distance")
    passengers = data.get("passengers", 1)
    
    if not transport_type or distance is None:
        return jsonify({"message": "transportType and distance are required"}), 400
        
    try:
        val = calculate_travel_emissions(transport_type, distance, passengers)
    except ValueError as e:
        return jsonify({"message": str(e)}), 400
        
    user_id = user_info["userId"]
    metadata = {
        "transportType": transport_type,
        "distance": float(distance),
        "passengers": int(passengers)
    }
    
    activity = db_add_activity(user_id, "travel", val, metadata, date)
    evaluate_and_award_badges(user_id)  # Auto-recalculate streaks & badges
    
    return jsonify({"success": True, "activity": activity}), 201

@app.route("/api/activity/food", methods=["POST"])
@token_required
def log_food(user_info):
    data = request.get_json() or {}
    date = data.get("date", datetime.date.today().isoformat())
    diet_category = data.get("dietCategory")
    food_waste = data.get("foodWaste", False)
    
    if not diet_category:
        return jsonify({"message": "dietCategory is required"}), 400
        
    try:
        val = calculate_food_emissions(diet_category, food_waste)
    except ValueError as e:
        return jsonify({"message": str(e)}), 400
        
    user_id = user_info["userId"]
    metadata = {
        "dietCategory": diet_category,
        "foodWaste": bool(food_waste)
    }
    
    activity = db_add_activity(user_id, "food", val, metadata, date)
    evaluate_and_award_badges(user_id)
    
    return jsonify({"success": True, "activity": activity}), 201

@app.route("/api/activity/energy", methods=["POST"])
@token_required
def log_energy(user_info):
    data = request.get_json() or {}
    date = data.get("date", datetime.date.today().isoformat())
    electricity_kwh = data.get("electricity", 0.0)
    appliances = data.get("appliances", {})
    renewable = data.get("renewable", False)
    
    user_id = user_info["userId"]
    val = calculate_energy_emissions(electricity_kwh, appliances, renewable)
    
    metadata = {
        "electricity": float(electricity_kwh),
        "appliances": appliances,
        "renewable": bool(renewable)
    }
    
    activity = db_add_activity(user_id, "energy", val, metadata, date)
    evaluate_and_award_badges(user_id)
    
    return jsonify({"success": True, "activity": activity}), 201

# ----------------- DASHBOARD -----------------

@app.route("/api/dashboard", methods=["GET"])
@token_required
def get_dashboard(user_info):
    user_id = user_info["userId"]
    user = db_get_user(user_id)
    if not user:
        return jsonify({"message": "User profile not found"}), 404
        
    # Get parameter date, fallback to today
    date_str = request.args.get("date", datetime.date.today().isoformat())
    
    # Get user's activities
    activities = db_get_activities(user_id)
    
    # 1. Today's total emissions
    today_activities = [a for a in activities if a["date"] == date_str]
    today_emissions = sum(float(a["emissionValue"]) for a in today_activities)
    
    # Breakdown today
    travel_today = sum(float(a["emissionValue"]) for a in today_activities if a["category"] == "travel")
    food_today = sum(float(a["emissionValue"]) for a in today_activities if a["category"] == "food")
    energy_today = sum(float(a["emissionValue"]) for a in today_activities if a["category"] == "energy")
    
    # 2. Budget status
    budget = float(user.get("carbonBudget", 5.0))
    # Green = Under budget (< 80%)
    # Yellow = Near limit (80% to 100%)
    # Red = Exceeded budget (> 100%)
    percentage = (today_emissions / budget * 100) if budget > 0 else 0
    if percentage < 80:
        status = "Green"
    elif percentage <= 100:
        status = "Yellow"
    else:
        status = "Red"
        
    # 3. Weekly Average (last 7 calendar days, including today)
    date_format = "%Y-%m-%d"
    today_date = datetime.datetime.strptime(date_str, date_format).date()
    past_7_days = [(today_date - datetime.timedelta(days=i)).isoformat() for i in range(7)]
    
    week_activities = [a for a in activities if a["date"] in past_7_days]
    
    # Sum emissions by date for the 7 days to get daily average
    week_daily_totals = {}
    for d in past_7_days:
        week_daily_totals[d] = 0.0
    for a in week_activities:
        d = a["date"]
        week_daily_totals[d] += float(a["emissionValue"])
        
    weekly_avg = sum(week_daily_totals.values()) / 7.0
    
    # 4. Monthly Total emissions for this calendar month
    month_prefix = date_str[:7]  # YYYY-MM
    monthly_activities = [a for a in activities if a["date"].startswith(month_prefix)]
    monthly_total = sum(float(a["emissionValue"]) for a in monthly_activities)
    
    return jsonify({
        "todayEmissions": today_emissions,
        "todayBreakdown": {
            "travel": travel_today,
            "food": food_today,
            "energy": energy_today
        },
        "carbonBudget": budget,
        "budgetUsedPercentage": percentage,
        "budgetStatus": status,
        "weeklyAverage": weekly_avg,
        "monthlyTotal": monthly_total,
        "streakCount": user.get("streakCount", 0),
        "longestStreak": user.get("longestStreak", 0)
    }), 200

# ----------------- HISTORY & ANALYTICS -----------------

@app.route("/api/history", methods=["GET"])
@token_required
def get_history(user_info):
    user_id = user_info["userId"]
    user = db_get_user(user_id)
    if not user:
        return jsonify({"message": "User profile not found"}), 404
        
    activities = db_get_activities(user_id)
    
    # Prepare 30-day range
    last_30_dates = get_date_range(30)
    aggregated_30_days = aggregate_activities_by_day(activities, last_30_dates)
    
    # 14-day stacked bar (slice the last 14 days)
    aggregated_14_days = aggregated_30_days[-14:]
    
    # Heatmap calendar: date -> total emissions (send for last 60 days)
    last_60_dates = get_date_range(60)
    aggregated_60_days = aggregate_activities_by_day(activities, last_60_dates)
    heatmap_data = {item["date"]: item["total"] for item in aggregated_60_days if item["total"] > 0}
    
    # Summaries
    daily_totals = {}
    for a in activities:
        d = a["date"]
        daily_totals[d] = daily_totals.get(d, 0.0) + float(a["emissionValue"])
        
    best_day_date = min(daily_totals, key=daily_totals.get) if daily_totals else None
    best_day_value = daily_totals[best_day_date] if best_day_date else 0.0
    
    worst_day_date = max(daily_totals, key=daily_totals.get) if daily_totals else None
    worst_day_value = daily_totals[worst_day_date] if worst_day_date else 0.0
    
    # 7-day average (from today backwards)
    today_str = datetime.date.today().isoformat()
    today_date = datetime.datetime.strptime(today_str, "%Y-%m-%d").date()
    past_7_days = [(today_date - datetime.timedelta(days=i)).isoformat() for i in range(7)]
    week_daily_totals = {d: 0.0 for d in past_7_days}
    for a in activities:
        if a["date"] in past_7_days:
            week_daily_totals[a["date"]] += float(a["emissionValue"])
    seven_day_avg = sum(week_daily_totals.values()) / 7.0
    
    # Monthly total emissions
    month_prefix = today_str[:7]
    monthly_total = sum(float(a["emissionValue"]) for a in activities if a["date"].startswith(month_prefix))
    
    return jsonify({
        "lineChartData": aggregated_30_days,
        "barChartData": aggregated_14_days,
        "heatmapData": heatmap_data,
        "metrics": {
            "bestDay": {"date": best_day_date, "value": best_day_value},
            "worstDay": {"date": worst_day_date, "value": worst_day_value},
            "sevenDayAverage": seven_day_avg,
            "monthlyTotal": monthly_total
        }
    }), 200

# ----------------- AI SUSTAINABILITY SUGGESTIONS -----------------

@app.route("/api/suggestions", methods=["GET"])
@token_required
def get_suggestions_api(user_info):
    user_id = user_info["userId"]
    
    # Fetch suggestions from DB
    suggestions_doc = db_get_suggestions(user_id)
    
    # Force refresh or auto-generate if missing or older than 24 hours
    refresh = request.args.get("refresh", "false").lower() == "true"
    should_generate = refresh or not suggestions_doc
    
    if not should_generate and suggestions_doc:
        # Check time age (if older than 24 hours, regenerate)
        ts_str = suggestions_doc.get("timestamp")
        if ts_str:
            try:
                ts = datetime.datetime.fromisoformat(ts_str)
                age = (datetime.datetime.now() - ts).total_seconds()
                if age > 86400:  # 24 hours
                    should_generate = True
            except Exception:
                should_generate = True
        else:
            should_generate = True
            
    if should_generate:
        # Calculate last 30-day category emissions to feed to AI
        activities = db_get_activities(user_id)
        travel_total = sum(float(a["emissionValue"]) for a in activities if a["category"] == "travel")
        food_total = sum(float(a["emissionValue"]) for a in activities if a["category"] == "food")
        energy_total = sum(float(a["emissionValue"]) for a in activities if a["category"] == "energy")
        
        # Generate suggestions
        recommendations = generate_ai_suggestions(user_id, travel_total, food_total, energy_total)
        return jsonify({
            "userId": user_id,
            "recommendations": recommendations,
            "timestamp": datetime.datetime.now().isoformat()
        }), 200
        
    return jsonify(suggestions_doc), 200

# ----------------- BADGES -----------------

@app.route("/api/badges", methods=["GET"])
@token_required
def get_badges_api(user_info):
    user_id = user_info["userId"]
    # Re-evaluate in case new logs changed something
    user = evaluate_and_award_badges(user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
        
    return jsonify({
        "badges": user.get("badges", []),
        "streakCount": user.get("streakCount", 0),
        "longestStreak": user.get("longestStreak", 0)
    }), 200

# ----------------- REPORT EXPORT -----------------

@app.route("/api/report", methods=["GET"])
@token_required
def export_report_api(user_info):
    user_id = user_info["userId"]
    user = db_get_user(user_id)
    if not user:
        return jsonify({"message": "User profile not found"}), 404
        
    activities = db_get_activities(user_id)
    suggestions = db_get_suggestions(user_id)
    
    # Generate PDF bytes
    pdf_bytes = generate_pdf_report(user, activities, suggestions)
    
    filename = f"EcoTrack_Report_{datetime.date.today().isoformat()}.pdf"
    
    return send_file(
        io.BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=filename
    )

if __name__ == "__main__":
    print(f"Starting EcoTrack REST backend on port {Config.PORT} (Debug={Config.DEBUG})...")
    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.DEBUG)
