from pwdlib import PasswordHash

# basic pwdlib password hash set up
password_hasher = PasswordHash.recommended()

def hash_password(password: str) -> str: # to register a user
    return password_hasher.hash(password)

def verify_password(password: str, stored_hash: str) -> bool: # when user logs in
    return password_hasher.verify(password, stored_hash)



