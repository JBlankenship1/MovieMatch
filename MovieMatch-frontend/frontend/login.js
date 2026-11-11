
// placeholder code, will be altered by security team, just for basic functional login button
const account = document.querySelector("#account");
const dialog = document.querySelector("dialog");
const input = dialog.querySelector("input");
const passwordInput = dialog.querySelector('[name="password"]');
function updateAccount() {
  const name = sessionStorage.getItem("movieMatchName");
  account.textContent = name ? "Hi, " + name : "Login";
}
account.onclick = () => dialog.showModal();
document.querySelector("#cancel").onclick = () => dialog.close();
dialog.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) {
    input.value = "";
    input.reportValidity();
    return;
  }
  try {
    const response = await fetch("http://localhost:8000/api/auth/login", {
      method: "POST", // use post to submit credentials
      headers: {
        "Content-Type": "application/json" // tells backend the request contains JSON
      },
      body: JSON.stringify({
        username: name,
        password: passwordInput.value
      })
    });
    // Checks for incorrect credentials
    if (response.status === 401) {
      alert("Invalid username or password.");
      return;
    }
    //checks for server errors
    if (!response.ok) {
      alert("Login failed. Please try again.");
      return;
    }
    // To read the backends response
    const data = await response.json();
    // this checks that a token was returned
    if (typeof data.access_token !== "string" || !data.access_token) {
      alert("The server did not return a login token");
      return;
    }
    // stores the successful login info and updates webpage 
    sessionStorage.setItem("movieMatchToken", data.access_token);
    sessionStorage.setItem("movieMatchName", name);
    updateAccount();
    dialog.close();
  } catch (error) {
    alert("Could not complete login. Check that the backend is running.");
  } finally {
    passwordInput.value = ""; // Clears the password field
  }
};
window.addEventListener("pageshow", updateAccount);
