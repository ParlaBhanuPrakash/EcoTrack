import os
import json
import uuid
import datetime
import threading
from config import Config

# Thread safety lock for local mock database
db_lock = threading.Lock()

# Firebase administration imports
firestore_client = None
firebase_auth = None

if not Config.DEV_MODE:
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore, auth
        
        # If using emulator
        if Config.USE_EMULATORS:
            os.environ["FIRESTORE_EMULATOR_HOST"] = "localhost:8080"
            os.environ["FIREBASE_AUTH_EMULATOR_HOST"] = "localhost:9099"
            
        if not firebase_admin._apps:
            if Config.FIREBASE_SERVICE_ACCOUNT:
                cred = credentials.Certificate(Config.FIREBASE_SERVICE_ACCOUNT)
                firebase_admin.initialize_app(cred)
            else:
                # Standard initialization using default credentials or project ID
                firebase_admin.initialize_app(options={'projectId': Config.FIREBASE_PROJECT_ID or 'ecotrack-mock'})
                
        firestore_client = firestore.client()
        firebase_auth = auth
        print("[EcoTrack Database] Initialized Firebase Firestore successfully.")
    except Exception as e:
        print(f"[EcoTrack Database] Failed to initialize Firebase: {e}. Falling back to DEV_MODE local database.")
        Config.DEV_MODE = True

class MockDatabase:
    """A thread-safe, local JSON-based database that mimics Firestore collections."""
    
    def __init__(self, path):
        self.path = path
        self._init_db()
        
    def _init_db(self):
        with db_lock:
            if not os.path.exists(self.path):
                default_data = {
                    "users": {},
                    "activities": {},
                    "suggestions": {}
                }
                with open(self.path, "w") as f:
                    json.dump(default_data, f, indent=2)
                    
    def _read(self):
        with db_lock:
            try:
                with open(self.path, "r") as f:
                    return json.load(f)
            except Exception:
                return {"users": {}, "activities": {}, "suggestions": {}}
                
    def _write(self, data):
        with db_lock:
            try:
                with open(self.path, "w") as f:
                    json.dump(data, f, indent=2)
            except Exception as e:
                print(f"[EcoTrack Mock DB] Error writing to mock database: {e}")

    # User operations
    def get_user(self, user_id):
        data = self._read()
        return data["users"].get(user_id)
        
    def create_user(self, user_id, name, email, carbon_budget=5.0):
        data = self._read()
        user_data = {
            "userId": user_id,
            "name": name,
            "email": email,
            "carbonBudget": float(carbon_budget),
            "streakCount": 0,
            "longestStreak": 0,
            "lastLogDate": None,
            "badges": []
        }
        data["users"][user_id] = user_data
        self._write(data)
        return user_data
        
    def update_user(self, user_id, data_dict):
        data = self._read()
        if user_id in data["users"]:
            # Update specific keys
            data["users"][user_id].update(data_dict)
            self._write(data)
            return data["users"][user_id]
        return None

    # Activity operations
    def add_activity(self, user_id, category, emission_value, metadata, date):
        data = self._read()
        activity_id = str(uuid.uuid4())
        activity_data = {
            "activityId": activity_id,
            "userId": user_id,
            "date": date,
            "category": category,
            "emissionValue": float(emission_value),
            "metadata": metadata,
            "timestamp": datetime.datetime.now().isoformat()
        }
        data["activities"][activity_id] = activity_data
        self._write(data)
        return activity_data
        
    def get_activities(self, user_id):
        data = self._read()
        user_activities = []
        for act in data["activities"].values():
            if act["userId"] == user_id:
                user_activities.append(act)
        # Sort by date descending, then timestamp descending
        user_activities.sort(key=lambda x: (x["date"], x.get("timestamp", "")), reverse=True)
        return user_activities

    # Suggestions operations
    def get_suggestions(self, user_id):
        data = self._read()
        # Find suggestions for user
        user_suggs = data["suggestions"].get(user_id)
        if user_suggs:
            return user_suggs
        return None
        
    def save_suggestions(self, user_id, recommendations):
        data = self._read()
        sugg_data = {
          "suggestionId": str(uuid.uuid4()),
          "userId": user_id,
          "recommendations": recommendations,
          "timestamp": datetime.datetime.now().isoformat()
        }
        data["suggestions"][user_id] = sugg_data
        self._write(data)
        return sugg_data

# Instantiate Mock DB
mock_db = MockDatabase(Config.MOCK_DB_PATH)

# Helper DB Adapter Functions mapping to Firestore or MockDB
def db_get_user(user_id):
    if Config.DEV_MODE:
        return mock_db.get_user(user_id)
    else:
        doc = firestore_client.collection("users").document(user_id).get()
        return doc.to_dict() if doc.exists else None

def db_create_user(user_id, name, email, carbon_budget=5.0):
    if Config.DEV_MODE:
        return mock_db.create_user(user_id, name, email, carbon_budget)
    else:
        user_data = {
            "userId": user_id,
            "name": name,
            "email": email,
            "carbonBudget": float(carbon_budget),
            "streakCount": 0,
            "longestStreak": 0,
            "lastLogDate": None,
            "badges": []
        }
        firestore_client.collection("users").document(user_id).set(user_data)
        return user_data

def db_update_user(user_id, data_dict):
    if Config.DEV_MODE:
        return mock_db.update_user(user_id, data_dict)
    else:
        ref = firestore_client.collection("users").document(user_id)
        ref.update(data_dict)
        doc = ref.get()
        return doc.to_dict() if doc.exists else None

def db_add_activity(user_id, category, emission_value, metadata, date):
    if Config.DEV_MODE:
        return mock_db.add_activity(user_id, category, emission_value, metadata, date)
    else:
        activity_id = str(uuid.uuid4())
        activity_data = {
            "activityId": activity_id,
            "userId": user_id,
            "date": date,
            "category": category,
            "emissionValue": float(emission_value),
            "metadata": metadata,
            "timestamp": datetime.datetime.now().isoformat()
        }
        firestore_client.collection("activities").document(activity_id).set(activity_data)
        return activity_data

def db_get_activities(user_id):
    if Config.DEV_MODE:
        return mock_db.get_activities(user_id)
    else:
        docs = firestore_client.collection("activities").where("userId", "==", user_id).stream()
        activities = [doc.to_dict() for doc in docs]
        activities.sort(key=lambda x: (x["date"], x.get("timestamp", "")), reverse=True)
        return activities

def db_get_suggestions(user_id):
    if Config.DEV_MODE:
        return mock_db.get_suggestions(user_id)
    else:
        doc = firestore_client.collection("suggestions").document(user_id).get()
        return doc.to_dict() if doc.exists else None

def db_save_suggestions(user_id, recommendations):
    if Config.DEV_MODE:
        return mock_db.save_suggestions(user_id, recommendations)
    else:
        sugg_data = {
          "suggestionId": str(uuid.uuid4()),
          "userId": user_id,
          "recommendations": recommendations,
          "timestamp": datetime.datetime.now().isoformat()
        }
        firestore_client.collection("suggestions").document(user_id).set(sugg_data)
        return sugg_data
