import datetime
from database import db_get_user, db_update_user, db_get_activities

BADGES_INFO = {
    "daily_logger": {
        "id": "daily_logger",
        "name": "Daily Logger",
        "description": "Log your daily carbon footprint for the first time.",
        "icon": "📝"
    },
    "green_commuter": {
        "id": "green_commuter",
        "name": "Green Commuter",
        "description": "Log walking, cycling, or public transport with zero or ultra-low travel emissions.",
        "icon": "🚲"
    },
    "vegetarian_week": {
        "id": "vegetarian_week",
        "name": "Vegetarian Week",
        "description": "Log vegetarian or vegan diets for 7 consecutive active days.",
        "icon": "🥗"
    },
    "low_carbon_champion": {
        "id": "low_carbon_champion",
        "name": "Low Carbon Champion",
        "description": "Keep daily emissions under your carbon budget for 7 consecutive days.",
        "icon": "🏆"
    },
    "streak_7": {
        "id": "streak_7",
        "name": "7-Day Streak",
        "description": "Log your activities for 7 consecutive calendar days.",
        "icon": "🔥"
    },
    "streak_30": {
        "id": "streak_30",
        "name": "30-Day Streak",
        "description": "Log your activities for 30 consecutive calendar days.",
        "icon": "👑"
    }
}

def get_date_range(days=30):
    """Returns a list of date strings for the last N days (YYYY-MM-DD)."""
    today = datetime.date.today()
    return [(today - datetime.timedelta(days=i)).isoformat() for i in range(days - 1, -1, -1)]

def aggregate_activities_by_day(activities, date_list):
    """
    Groups activities by date and categories (travel, food, energy).
    Returns list of dicts formatted for charts.
    """
    # Initialize dict for all dates in range
    by_day = {date: {"date": date, "travel": 0.0, "food": 0.0, "energy": 0.0, "total": 0.0} for date in date_list}
    
    for act in activities:
        act_date = act.get("date")
        if act_date in by_day:
            cat = act.get("category")
            val = float(act.get("emissionValue", 0.0))
            if cat in ["travel", "food", "energy"]:
                by_day[act_date][cat] += val
                by_day[act_date]["total"] += val
                
    # Return as sorted list
    result = list(by_day.values())
    result.sort(key=lambda x: x["date"])
    return result

def calculate_streaks(activities):
    """
    Calculates the current logging streak and longest logging streak.
    A streak represents consecutive days with at least one activity logged.
    """
    if not activities:
        return 0, 0
        
    # Get sorted list of unique dates
    unique_dates = sorted(list(set(act["date"] for act in activities)))
    date_objs = [datetime.datetime.strptime(d, "%Y-%m-%d").date() for d in unique_dates]
    
    if not date_objs:
        return 0, 0
        
    today = datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    
    # Check if user logged today or yesterday
    if date_objs[-1] not in (today, yesterday):
        current_streak = 0
    else:
        # Calculate current streak backwards from the last logged date
        current_streak = 1
        curr_idx = len(date_objs) - 1
        while curr_idx > 0:
            diff = (date_objs[curr_idx] - date_objs[curr_idx - 1]).days
            if diff == 1:
                current_streak += 1
                curr_idx -= 1
            elif diff == 0:
                # Same day, ignore duplicate
                curr_idx -= 1
            else:
                # Break in streak
                break
                
    # Calculate longest streak
    longest_streak = 0
    temp_streak = 1
    for i in range(1, len(date_objs)):
        diff = (date_objs[i] - date_objs[i - 1]).days
        if diff == 1:
            temp_streak += 1
        elif diff > 1:
            if temp_streak > longest_streak:
                longest_streak = temp_streak
            temp_streak = 1
            
    if temp_streak > longest_streak:
        longest_streak = temp_streak
        
    # Edge case where longest streak is smaller than current streak
    if current_streak > longest_streak:
        longest_streak = current_streak
        
    return current_streak, longest_streak

def evaluate_and_award_badges(user_id):
    """
    Evaluates logging behaviors and streak, awarding badges to user if criteria met.
    Updates the database and returns updated user details and badge information.
    """
    user = db_get_user(user_id)
    if not user:
        return None
        
    activities = db_get_activities(user_id)
    earned_badge_ids = [b["id"] for b in user.get("badges", [])]
    new_badges = []
    
    # Calculate current and longest streaks
    current_streak, longest_streak = calculate_streaks(activities)
    
    # Sync streak in user document
    db_update_user(user_id, {
        "streakCount": current_streak,
        "longestStreak": longest_streak
    })
    
    today_str = datetime.date.today().isoformat()
    
    # Helper to append badge
    def award(badge_id):
        if badge_id not in earned_badge_ids:
            badge_info = BADGES_INFO[badge_id]
            new_badge = {
                "id": badge_id,
                "name": badge_info["name"],
                "description": badge_info["description"],
                "icon": badge_info["icon"],
                "earnedDate": today_str
            }
            new_badges.append(new_badge)
            
    # 1. Daily Logger Badge: Logged at least once
    if len(activities) >= 1:
        award("daily_logger")
        
    # 2. Green Commuter Badge: Logged active transport, EV, or low-emission travel (emission < 0.05 per active day)
    travel_activities = [a for a in activities if a["category"] == "travel"]
    for t in travel_activities:
        meta = t.get("metadata", {})
        transport = meta.get("transportType", "")
        # If bicycling/walking, or general zero emissions
        if transport in ["Bicycle", "Walking"] or float(t.get("emissionValue", 0)) == 0.0:
            award("green_commuter")
            break
            
    # 3. Vegetarian Week Badge: 7 consecutive logged days with vegetarian or vegan food
    # Filter food activities
    food_activities = sorted([a for a in activities if a["category"] == "food"], key=lambda x: x["date"])
    consec_veg_days = 0
    max_consec_veg_days = 0
    last_date = None
    
    for f in food_activities:
        f_date = datetime.datetime.strptime(f["date"], "%Y-%m-%d").date()
        diet = f.get("metadata", {}).get("dietCategory", "")
        is_veg = diet in ["Vegetarian", "Vegan"]
        
        if is_veg:
            if last_date is None:
                consec_veg_days = 1
            else:
                diff = (f_date - last_date).days
                if diff == 1:
                    consec_veg_days += 1
                elif diff > 1:
                    if consec_veg_days > max_consec_veg_days:
                        max_consec_veg_days = consec_veg_days
                    consec_veg_days = 1
            last_date = f_date
        else:
            if consec_veg_days > max_consec_veg_days:
                max_consec_veg_days = consec_veg_days
            consec_veg_days = 0
            last_date = f_date
            
    if consec_veg_days > max_consec_veg_days:
        max_consec_veg_days = consec_veg_days
        
    if max_consec_veg_days >= 7:
        award("vegetarian_week")
        
    # 4. Low Carbon Champion Badge: Kept daily emissions under carbon budget for 7 consecutive days
    # Group emissions by day
    daily_emissions = {}
    for a in activities:
        d = a["date"]
        daily_emissions[d] = daily_emissions.get(d, 0.0) + float(a["emissionValue"])
        
    sorted_days = sorted(list(daily_emissions.keys()))
    sorted_dates = [datetime.datetime.strptime(d, "%Y-%m-%d").date() for d in sorted_days]
    
    budget = float(user.get("carbonBudget", 5.0))
    consec_under_budget = 0
    max_consec_under_budget = 0
    last_d = None
    
    for i, d in enumerate(sorted_dates):
        day_str = sorted_days[i]
        under = daily_emissions[day_str] <= budget
        
        if under:
            if last_d is None:
                consec_under_budget = 1
            else:
                diff = (d - last_d).days
                if diff == 1:
                    consec_under_budget += 1
                elif diff > 1:
                    if consec_under_budget > max_consec_under_budget:
                        max_consec_under_budget = consec_under_budget
                    consec_under_budget = 1
            last_d = d
        else:
            if consec_under_budget > max_consec_under_budget:
                max_consec_under_budget = consec_under_budget
            consec_under_budget = 0
            last_d = d
            
    if consec_under_budget > max_consec_under_budget:
        max_consec_under_budget = consec_under_budget
        
    if max_consec_under_budget >= 7:
        award("low_carbon_champion")
        
    # 5. Streak Badges
    if current_streak >= 7 or longest_streak >= 7:
        award("streak_7")
    if current_streak >= 30 or longest_streak >= 30:
        award("streak_30")
        
    # Save newly earned badges
    if new_badges:
        updated_badges = user.get("badges", []) + new_badges
        user = db_update_user(user_id, {"badges": updated_badges})
        
    return user
