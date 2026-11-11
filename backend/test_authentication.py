from authentication import create_access_token, verify_access_token
from datetime import datetime, timedelta, timezone
from authentication import JWT_SECRET_KEY

import jwt

token = create_access_token("42")

user_id = verify_access_token(token)
print("Verified user ID:", user_id)

# test an invalid token
try:
    verify_access_token("invalid-token")
except jwt.InvalidTokenError:
    print("Invalid token correctly rejected")
else:
    print("FAILED: invalid token was accepted")

# test an expired token

expired_token = jwt.encode(
    {
        "sub": "42",
        "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
    },
    JWT_SECRET_KEY,
    algorithm="HS256",
)

try:
    verify_access_token(expired_token)
except jwt.ExpiredSignatureError:
    print("Expired token correctly rejected")
else:
    print("FAILED: expired token was accepted")

# test a token signed with wrong secret key

wrong_key_token = jwt.encode(
    {
        "sub": "42",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
    },
    "wrong-secret-key", # running it with this key will also give a warning for being below minimum recommended length of key 
    algorithm="HS256",
)

try:
    verify_access_token(wrong_key_token)
except jwt.InvalidSignatureError:
    print("Wrong key token correctly rejected")
else:
    print("FAILED: wrong key token was accepted")
