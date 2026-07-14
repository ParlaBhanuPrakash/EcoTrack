import os
from dotenv import load_dotenv

# Load variables from .env file
load_dotenv()

class Config:
    PORT = int(os.environ.get("PORT", 5000))
    ENV = os.environ.get("FLASK_ENV", "development")
    DEBUG = ENV == "development"

    # API Keys
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
    CARBON_INTERFACE_API_KEY = os.environ.get("CARBON_INTERFACE_API_KEY", "")

    # Firebase Configurations
    FIREBASE_SERVICE_ACCOUNT = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "")
    FIREBASE_PROJECT_ID = os.environ.get("FIREBASE_PROJECT_ID", "")
    
    # Check if Firebase Emulator is active or if we force Dev Mode
    USE_EMULATORS = os.environ.get("USE_FIREBASE_EMULATOR", "false").lower() == "true"
    
    # Fallback to local mock database if no credentials or emulator are configured
    # We auto-detect this: if no service account and not using emulator, use mock mode.
    DEV_MODE = os.environ.get("DEV_MODE", "true").lower() == "true" or \
               (not FIREBASE_SERVICE_ACCOUNT and not USE_EMULATORS and not FIREBASE_PROJECT_ID)

    # Mock DB path
    MOCK_DB_PATH = os.path.join(os.path.dirname(__file__), "mock_db.json")
