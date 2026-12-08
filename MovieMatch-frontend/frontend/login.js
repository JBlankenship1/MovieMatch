
// Shared login setup. Find the header button, dialog, and credential fields used across pages.
const account = document.querySelector("#account");
const accountGreeting = document.querySelector("#account-greeting");
const dialog = document.querySelector("dialog");
const usernameInput = dialog?.querySelector('input[autocomplete="username"]');
const passwordInput = dialog?.querySelector('[name="password"]');
const LOGIN_API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";
const authForm = dialog.querySelector("form");
const authTitle = dialog.querySelector("#login-title");
const submitButton = authForm.querySelector('button[type="submit"]');
const switchButton = dialog.querySelector("#auth-switch");
const switchPrompt = switchButton.closest("p");
const LEGACY_FAVORITES_KEY = "movieMatchFavorites";

let isRegistering = false; 

function setAuthMode(registering) {
  isRegistering = registering;

  authTitle.textContent = registering ? "Create account" : "Login";
  submitButton.textContent = registering ? "Create account" : "Login";

  switchButton.textContent = registering ? "Log in" : "Create an account";

  switchPrompt.replaceChildren(
    document.createTextNode(
      registering ? "Already have an account? " : "New user? "
    ),
    switchButton
  );

  passwordInput.value = "";
  passwordInput.autocomplete = registering ? "new-password" : "current-password";

  if (registering) {
    usernameInput.minLength = 3;
    usernameInput.pattern = "[A-Za-z0-9_]+";
    passwordInput.minLength = 10;
    passwordInput.maxLength = 128;
  } else {
    usernameInput.removeAttribute("minlength");
    usernameInput.removeAttribute("pattern");
    passwordInput.removeAttribute("minlength");
    passwordInput.removeAttribute("maxlength");
  }
}

switchButton.addEventListener("click", () => {
  setAuthMode(!isRegistering);
});

// Use the username in session storage to set the account button label.
function updateAccount() {
  if (!account) return;
  const name = sessionStorage.getItem("movieMatchName");
  const isLoggedIn = Boolean(name && sessionStorage.getItem("movieMatchToken"));
  account.textContent = isLoggedIn ? "Logout" : "Login";
  if (accountGreeting) {
    accountGreeting.textContent = isLoggedIn ? `Welcome back, ${name}! Enjoy the show.` : "";
    accountGreeting.hidden = !isLoggedIn;
  }
}

async function migrateLegacyFavorites(token) {
  const savedFavorites = localStorage.getItem(LEGACY_FAVORITES_KEY);
  if (savedFavorites === null) return true;

  let favorites;
  try {
    favorites = JSON.parse(savedFavorites);
  } catch (error) {
    console.error("Could not read legacy favorites for migration:", error);
    return false;
  }
  if (!Array.isArray(favorites)) return false;

  try {
    for (const favorite of favorites) {
      const title = typeof favorite === "string" ? favorite : favorite?.title;
      if (typeof title !== "string" || !title.trim()) return false;
      const response = await fetch(`${LOGIN_API_BASE_URL}/api/users/me/favorites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: title.trim() })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || `Could not migrate favorites (${response.status}).`);
      }
    }
    localStorage.removeItem(LEGACY_FAVORITES_KEY);
    return true;
  } catch (error) {
    console.error("Could not migrate legacy favorites:", error);
    return false;
  }
}

function notifyAuthenticationChanged() {
  window.dispatchEvent(new Event("movieMatchAuthChanged"));
}

// Clear the stored login on logout, or open the dialog to collect credentials.
account?.addEventListener("click", () => {
  if (sessionStorage.getItem("movieMatchToken")) {
    sessionStorage.removeItem("movieMatchToken");
    sessionStorage.removeItem("movieMatchName");
    updateAccount();
    notifyAuthenticationChanged();
    return;
  }
  setAuthMode(false);
  dialog?.showModal();
});

// Close the dialog when the user cancels.
dialog?.querySelector("#cancel")?.addEventListener("click", () => dialog.close());
// Submit the trimmed username and password as JSON. On success, store the
// token and username for this tab, update the header, and close the dialog.
dialog?.querySelector("form")?.addEventListener("submit", async event => {
  event.preventDefault();

  if (submitButton.disabled) return;
  
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const registering = isRegistering;

  if (!username || !password) {
    alert("Enter your username and password.");
    return;
  }

  const endpoint = registering ? "/api/auth/register" : "/api/auth/login";

  submitButton.disabled = true;
  switchButton.disabled = true;

  try {
    const response = await fetch(`${LOGIN_API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({username, password})
    });
    
    const data = await response.json();

    if (!response.ok) {
      if (Array.isArray(data.detail)) {
        alert(data.detail.map(error => error.msg).join("\n"));
      } else {
        alert(typeof data.detail === "string" ? data.detail : "Request failed. Please try again.");
      }

      return;
    }

    if (registering) {
      setAuthMode(false);
      alert("Account created! Enter your password to log in.");
      passwordInput.focus();
      return;
    }

    if (typeof data.access_token !== "string" || !data.access_token) {
      alert("The server did not return a login token");
      return;
    }

    sessionStorage.setItem("movieMatchToken", data.access_token);
    sessionStorage.setItem("movieMatchName", username);
    updateAccount();
    dialog.close();
    if (!await migrateLegacyFavorites(data.access_token)) {
      alert("You are logged in, but some old favorites could not be moved to your account. They remain on this device for retry.");
    }
    notifyAuthenticationChanged();
  } catch (error) {
    alert("Could not complete the request. Check that the backend is running.");
  } finally {
    // Clear the password field after the request finishes.
    passwordInput.value = "";
    submitButton.disabled = false;
    switchButton.disabled = false;
  }
});
// Sync the header on initial load and when the browser restores the page.
window.addEventListener("pageshow", updateAccount);
updateAccount();
