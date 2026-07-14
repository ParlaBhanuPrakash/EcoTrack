import time
import json
import hmac
import hashlib
import base64
import requests
import uuid
from config import Config
from database import db_create_user, db_get_user, db_update_user

# Simple SECRET key for signing mock JWTs
JWT_SECRET = b"ecotrack-super-secret-key-12345"

def base64url_encode(data):
    """Encode bytes in base64url format."""
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')

def base64url_decode(data):
    """Decode base64url string."""
    padding = '=' * (4 - len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)

def generate_mock_jwt(payload):
    """Generates a standard structure JWT signed with HMAC-SHA256."""
    header = {"alg": "HS256", "typ": "JWT"}
    header_encoded = base64url_encode(json.dumps(header).encode('utf-8'))
    payload_encoded = base64url_encode(json.dumps(payload).encode('utf-8'))
    
    signing_input = f"{header_encoded}.{payload_encoded}".encode('utf-8')
    signature = hmac.new(JWT_SECRET, signing_input, hashlib.sha256).digest()
    signature_encoded = base64url_encode(signature)
    
    return f"{header_encoded}.{payload_encoded}.{signature_encoded}"

def verify_mock_jwt(token):
    """Verifies HMAC-SHA256 JWT and returns payload if valid, otherwise None."""
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header_encoded, payload_encoded, signature_encoded = parts
        signing_input = f"{header_encoded}.{payload_encoded}".encode('utf-8')
        
        # Verify signature
        expected_sig = hmac.new(JWT_SECRET, signing_input, hashlib.sha256).digest()
        expected_sig_encoded = base64url_encode(expected_sig)
        
        if not hmac.compare_digest(signature_encoded, expected_sig_encoded):
            return None
            
        payload = json.loads(base64url_decode(payload_encoded).decode('utf-8'))
        # Check expiration
        if payload.get("exp", 0) < time.time():
            return None
            
        return payload
    except Exception:
        return None

def register_user(name, email, password):
    """Registers a user. Creates a user in Auth and DB."""
    if Config.DEV_MODE:
        # Check if user already exists in mock db
        from database import mock_db
        db_data = mock_db._read()
        for u in db_data["users"].values():
            if u["email"].lower() == email.lower():
                raise ValueError("User with this email already exists")
                
        user_id = str(uuid.uuid4())
        # Store mock password hash (just simple sha256 for local dev)
        pass_hash = hashlib.sha256(password.encode()).hexdigest()
        
        # We need to save the credentials. Since mock_db handles users collection, 
        # we can attach a password_hash to the user or save in a private mapping. 
        # For simplicity, we save it inside the user document in the JSON DB, but we strip it when returning.
        user_doc = db_create_user(user_id, name, email)
        
        # Read database, inject pass_hash
        data = mock_db._read()
        data["users"][user_id]["password_hash"] = pass_hash
        mock_db._write(data)
        
        # Generate token
        payload = {
            "sub": user_id,
            "email": email,
            "name": name,
            "exp": time.time() + 86400  # 1 day
        }
        token = generate_mock_jwt(payload)
        return {
            "token": token,
            "userId": user_id,
            "name": name,
            "email": email,
            "carbonBudget": user_doc["carbonBudget"]
        }
    else:
        # Firebase Cloud Auth
        from database import firebase_auth
        try:
            fb_user = firebase_auth.create_user(
                email=email,
                password=password,
                display_name=name
            )
            # Create user in Firestore
            user_doc = db_create_user(fb_user.uid, name, email)
            
            # Since registration succeeds, return the credentials.
            # In Firebase, client-side handles signing in or we generate a custom token.
            # For our API flow compatibility, we can generate a custom token.
            custom_token = firebase_auth.create_custom_token(fb_user.uid).decode('utf-8')
            return {
                "token": custom_token,
                "userId": fb_user.uid,
                "name": name,
                "email": email,
                "carbonBudget": user_doc["carbonBudget"]
            }
        except Exception as e:
            raise ValueError(f"Registration failed: {e}")

def login_user(email, password):
    """Logins a user. Returns JWT and user details."""
    if Config.DEV_MODE:
        from database import mock_db
        db_data = mock_db._read()
        pass_hash = hashlib.sha256(password.encode()).hexdigest()
        
        matched_user = None
        for u in db_data["users"].values():
            if u["email"].lower() == email.lower() and u.get("password_hash") == pass_hash:
                matched_user = u
                break
                
        if not matched_user:
            raise ValueError("Invalid email or password")
            
        payload = {
            "sub": matched_user["userId"],
            "email": matched_user["email"],
            "name": matched_user["name"],
            "exp": time.time() + 86400  # 1 day
        }
        token = generate_mock_jwt(payload)
        return {
            "token": token,
            "userId": matched_user["userId"],
            "name": matched_user["name"],
            "email": matched_user["email"],
            "carbonBudget": matched_user["carbonBudget"]
        }
    else:
        # Firebase Cloud Auth Login
        # Identity toolkit endpoint to verify password
        api_key = os.environ.get("FIREBASE_WEB_API_KEY", "")
        if not api_key:
            raise ValueError("FIREBASE_WEB_API_KEY not configured on backend for Login")
            
        url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={api_key}"
        payload = {
            "email": email,
            "password": password,
            "returnSecureToken": True
        }
        res = requests.post(url, json=payload)
        res_data = res.json()
        
        if res.status_code != 200:
            error_msg = res_data.get("error", {}).get("message", "Invalid credentials")
            raise ValueError(f"Login failed: {error_msg}")
            
        uid = res_data["localId"]
        id_token = res_data["idToken"]
        
        # Retrieve user profile from DB
        user_doc = db_get_user(uid)
        if not user_doc:
            # Sync user document if missing
            user_doc = db_create_user(uid, res_data.get("displayName", "User"), email)
            
        return {
            "token": id_token,
            "userId": uid,
            "name": user_doc["name"],
            "email": email,
            "carbonBudget": user_doc["carbonBudget"]
        }

def verify_token(token):
    """Verifies token (Mock JWT or Firebase Token) and returns user info dictionary."""
    if not token:
        return None
        
    if Config.DEV_MODE:
        payload = verify_mock_jwt(token)
        if payload:
            return {
                "userId": payload["sub"],
                "email": payload["email"],
                "name": payload["name"]
            }
        return None
    else:
        from database import firebase_auth
        try:
            decoded_token = firebase_auth.verify_id_token(token)
            return {
                "userId": decoded_token["uid"],
                "email": decoded_token.get("email", ""),
                "name": decoded_token.get("name", "User")
            }
        except Exception:
            return None
