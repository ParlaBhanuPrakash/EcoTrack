import requests
import json
from config import Config
from database import db_get_suggestions, db_save_suggestions

def get_fallback_recommendations(highest_category):
    """Returns static, high-quality recommendations based on the user's highest emission category."""
    if highest_category == "travel":
        return [
            {
                "habitChange": "Set up a weekly carpool with coworkers or classmates.",
                "estimatedSavings": 1.8,
                "difficulty": "Easy",
                "impactScore": 75
            },
            {
                "habitChange": "Walk or bicycle for all trips under 3 kilometers instead of driving.",
                "estimatedSavings": 2.2,
                "difficulty": "Medium",
                "impactScore": 85
            },
            {
                "habitChange": "Use public transit (buses or trains) for your daily commute 3 days a week.",
                "estimatedSavings": 3.5,
                "difficulty": "Medium",
                "impactScore": 90
            }
        ]
    elif highest_category == "food":
        return [
            {
                "habitChange": "Implement 'Meatless Mondays' and reduce heavy meat consumption.",
                "estimatedSavings": 2.5,
                "difficulty": "Easy",
                "impactScore": 80
            },
            {
                "habitChange": "Prep meals weekly to avoid food waste and compost leftover organic scraps.",
                "estimatedSavings": 1.2,
                "difficulty": "Easy",
                "impactScore": 65
            },
            {
                "habitChange": "Transition to a plant-based diet (vegan or vegetarian) for breakfast and lunch.",
                "estimatedSavings": 4.0,
                "difficulty": "Hard",
                "impactScore": 95
            }
        ]
    elif highest_category == "energy":
        return [
            {
                "habitChange": "Install smart LED bulbs and configure timers to turn off unoccupied rooms.",
                "estimatedSavings": 0.8,
                "difficulty": "Easy",
                "impactScore": 60
            },
            {
                "habitChange": "Unplug standby electronics and chargers, or use power strips to curb 'vampire power'.",
                "estimatedSavings": 0.5,
                "difficulty": "Easy",
                "impactScore": 50
            },
            {
                "habitChange": "Optimize heating/cooling by setting thermostat to 24°C in summer and 20°C in winter.",
                "estimatedSavings": 3.0,
                "difficulty": "Medium",
                "impactScore": 88
            }
        ]
    else:
        # Default mixed recommendation
        return [
            {
                "habitChange": "Swap one driving trip per week for cycling or walking.",
                "estimatedSavings": 1.5,
                "difficulty": "Easy",
                "impactScore": 70
            },
            {
                "habitChange": "Reduce food waste by mapping out grocery lists in advance.",
                "estimatedSavings": 1.0,
                "difficulty": "Easy",
                "impactScore": 60
            },
            {
                "habitChange": "Set your air conditioner 1 degree warmer during hot hours.",
                "estimatedSavings": 1.2,
                "difficulty": "Easy",
                "impactScore": 65
            }
        ]

def generate_ai_suggestions(user_id, travel_total, food_total, energy_total):
    """
    Generates 3 personalized recommendations.
    Uses the Groq API (llama-3.3-70b-versatile) if configured,
    otherwise falls back to rule-based recommendations.
    """
    # 1. Determine highest category
    totals = {"travel": travel_total, "food": food_total, "energy": energy_total}
    highest_category = max(totals, key=totals.get)
    
    # Check if Groq API Key is present
    if not Config.GROQ_API_KEY:
        print("[EcoTrack AI Service] No GROQ_API_KEY found. Using rule-based fallback recommendations.")
        fallback = get_fallback_recommendations(highest_category)
        db_save_suggestions(user_id, fallback)
        return fallback

    # 2. Call Groq API
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {Config.GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    
    system_prompt = (
        "You are EcoTrack AI, a sustainability consultant. Your job is to analyze the user's daily "
        "carbon footprint and generate exactly 3 personalized, realistic, and actionable eco-friendly recommendations.\n"
        "You MUST return a JSON object with a single key 'recommendations' which contains an array of exactly 3 objects. "
        "Each object must have the following keys:\n"
        "- 'habitChange': A concise, actionable suggestion (string)\n"
        "- 'estimatedSavings': Estimated daily CO2 savings in kg (float, e.g., 1.5)\n"
        "- 'difficulty': 'Easy', 'Medium', or 'Hard' (string)\n"
        "- 'impactScore': Environmental impact score from 0 to 100 (integer)\n\n"
        "Ensure your JSON is valid and conforms strictly to this schema."
    )
    
    user_prompt = (
        f"Here is my current daily carbon footprint breakdown:\n"
        f"- Travel emissions: {travel_total:.2f} kg CO2e\n"
        f"- Food emissions: {food_total:.2f} kg CO2e\n"
        f"- Energy emissions: {energy_total:.2f} kg CO2e\n\n"
        f"Please provide 3 recommendations tailored to my highest category: {highest_category}."
    )
    
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.7
    }
    
    try:
        res = requests.post(url, json=payload, headers=headers, timeout=10)
        if res.status_code == 200:
            res_json = res.json()
            content = res_json["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            recommendations = parsed.get("recommendations", [])
            if len(recommendations) == 3:
                db_save_suggestions(user_id, recommendations)
                return recommendations
            else:
                print(f"[EcoTrack AI Service] Expected 3 recommendations, got {len(recommendations)}. Falling back.")
        else:
            print(f"[EcoTrack AI Service] Groq API returned status {res.status_code}: {res.text}")
    except Exception as e:
        print(f"[EcoTrack AI Service] Error communicating with Groq API: {e}")
        
    # Fallback if API call fails or times out
    fallback = get_fallback_recommendations(highest_category)
    db_save_suggestions(user_id, fallback)
    return fallback
