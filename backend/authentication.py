import jwt
import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

# Load local .env values into the environment.
load_dotenv()

# Keep the signing secret in the .env
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

# Stop early if tokens cannot be securely  signed or verified
if not JWT_SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is missing from environment variables")

def create_access_token(user_id: str) -> str:
    """Create a token after the caller has verified the user's login"""
    # JWT payload
    payload = {
        "sub": user_id, #Subject: the user's database ID, as a string
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30)
    }
    # Sign the payload so verification can detect changes to it.
    token = jwt.encode(payload, JWT_SECRET_KEY, algorithm="HS256")

    return token

def verify_access_token(token: str) -> str:
    """Return the user ID, or raise jwt.InvalidTokenError on failure."""
    # Verify the signature and expiration, allowing only HS256 (HMAC SHA-256)
    # Reject tokens missing an expiration or subject
    payload = jwt.decode(
        token,
        JWT_SECRET_KEY,
        algorithms=["HS256"],
        options={"require": ["exp", "sub"]},
    )

    user_id = payload["sub"]

    # Reject IDs that are not strings, are empty, or contain only whitespace
    if not isinstance(user_id, str) or not user_id.strip():
        raise jwt.InvalidTokenError("Invalid user ID")

    return user_id

