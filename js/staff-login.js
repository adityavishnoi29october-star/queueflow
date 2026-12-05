/**
 * QueueFlow - Dedicated Staff / Admin Login Portal (staff-login.html)
 */
(() => {
  const form = document.getElementById("staffLoginForm");
  const usernameInput = document.getElementById("loginUsername");
  const pinInput = document.getElementById("loginPin");
  const loginError = document.getElementById("loginError");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");

    const res = QueueAuth.login(usernameInput.value, pinInput.value);
    if (!res.ok) {
      loginError.textContent = res.error;
      loginError.classList.remove("hidden");
      return;
    }

    window.location.replace("staff.html");
  });
})();
