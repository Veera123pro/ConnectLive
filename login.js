
import {
    auth,
    loginUser,
    googleLogin,
    resetPassword
} from "./auth.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const form = document.getElementById("loginForm");
const googleBtn = document.getElementById("googleBtn");
const loginBtn = document.getElementById("loginBtn");
const resetBtn = document.getElementById("resetBtn");
const message = document.getElementById("message");

let submitting = false;

onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.replace("./index.html");
    }
});

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

// Email login
form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (submitting) return;

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    submitting = true;
    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in...";

    try {

        await loginUser(email, password);

        showMessage("Login successful!", "success");

        window.location.replace("./index.html");

    } catch (error) {

        console.error("Login error:", error);
        showMessage(error.message);

    } finally {

        submitting = false;
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign In →";

    }

});

// Google login
googleBtn.addEventListener("click", async () => {

    googleBtn.disabled = true;

    try {

        await googleLogin();

        window.location.replace("./index.html");

    } catch (error) {

        console.error("Google login error:", error);
        showMessage(error.message);
        googleBtn.disabled = false;

    }

});

// Password reset
resetBtn.addEventListener("click", async () => {

    const email = document.getElementById("email").value.trim();

    if (!email) {
        showMessage("Enter your email address first.");
        return;
    }

    try {

        resetBtn.disabled = true;

        await resetPassword(email);

        showMessage("Password reset email sent!", "success");

    } catch (error) {

        console.error("Password reset error:", error);
        showMessage(error.message);

    } finally {

        resetBtn.disabled = false;

    }

});
