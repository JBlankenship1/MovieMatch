from password_security import hash_password, verify_password

password = "MovieDemo!2026"

# now hash the password
hashed = hash_password(password)
print("Hashed password: ", hashed)

# test a correct password
print("Correct password: ", verify_password(password, hashed))

# test a incorrect password
print("Incorrect password: ", verify_password("MoviesSuck", hashed))
