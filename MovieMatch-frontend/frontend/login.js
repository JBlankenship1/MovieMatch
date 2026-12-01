
// Shared login setup. Find the header button, dialog, and credential fields used across pages.
const account = document.querySelector("#account");
const dialog = document.querySelector("dialog");
const usernameInput = dialog?.querySelector('input[autocomplete="username"]');
const passwordInput = dialog?.querySelector('[name="password"]');
const LOGIN_API_BASE_URL = window.MOVIEMATCH_API_URL || "http://localhost:8000";

// Use the username in session storage to set the account button label.
function updateAccount() {
  if (!account) return;
  const name = sessionStorage.getItem("movieMatchName");
  account.textContent = name ? "Logout" : "Login";
}

// Clear the stored login on logout, or open the dialog to collect credentials.
account?.addEventListener("click", () => {
  if (sessionStorage.getItem("movieMatchToken")) {
    sessionStorage.removeItem("movieMatchToken");
    sessionStorage.removeItem("movieMatchName");
    updateAccount();
    return;
  }
  dialog?.showModal();
});

// Close the dialog when the user cancels.
dialog?.querySelector("#cancel")?.addEventListener("click", () => dialog.close());
// Submit the trimmed username and password as JSON. On success, store the
// token and username for this tab, update the header, and close the dialog.
dialog?.querySelector("form")?.addEventListener("submit", async event => {
  event.preventDefault();
  const username = usernameInput.value.trim();
  if (!username || !passwordInput.value) {
    usernameInput.reportValidity();
    passwordInput.reportValidity();
    return;
  }
  try {
    const response = await fetch(`${LOGIN_API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        password: passwordInput.value
      })
    });
    // Report rejected credentials separately from other unsuccessful responses.
    if (response.status === 401) {
      alert("Invalid username or password.");
      return;
    }

    if (!response.ok) {
      alert("Login failed. Please try again.");
      return;
    }
    // Require a token before treating the response as a successful login.
    const data = await response.json();

    if (typeof data.access_token !== "string" || !data.access_token) {
      alert("The server did not return a login token");
      return;
    }

    sessionStorage.setItem("movieMatchToken", data.access_token);
    sessionStorage.setItem("movieMatchName", username);
    updateAccount();
    dialog.close();
  } catch (error) {
    alert("Could not complete login. Check that the backend is running.");
  } finally {
    // Clear the password field after the request finishes.
    passwordInput.value = "";
  }
});
// Sync the header on initial load and when the browser restores the page.
window.addEventListener("pageshow", updateAccount);
updateAccount();
