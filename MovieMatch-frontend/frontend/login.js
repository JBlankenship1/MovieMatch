
// placeholder code, will be altered by security team, just for basic functional login button
const account = document.querySelector("#account");
const dialog = document.querySelector("dialog");
const input = dialog.querySelector("input");
function updateAccount() {
  const name = sessionStorage.getItem("movieMatchName");
  account.textContent = name ? "Hi, " + name : "Login";
}
account.onclick = () => dialog.showModal();
document.querySelector("#cancel").onclick = () => dialog.close();
dialog.querySelector("form").onsubmit = event => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) {
    input.value = "";
    input.reportValidity();
    return;
  }
  sessionStorage.setItem("movieMatchName", name);
  updateAccount();
  dialog.close();
};
window.addEventListener("pageshow", updateAccount);
