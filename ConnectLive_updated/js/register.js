import {
    auth,
    registerUser,
    googleLogin
} from "./auth.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const form = document.getElementById("registerForm");
const googleBtn = document.getElementById("googleBtn");
const registerBtn = document.getElementById("registerBtn");
const message = document.getElementById("message");

let submitting = false;

// Redirect already logged-in users
// Do not redirect while registration is in progress: the profile must finish saving first.
onAuthStateChanged(auth, (user) => {
    if (user && !submitting) {
        window.location.replace("./index.html");
    }
});

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (submitting) return;

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (name.length < 2) {
        showMessage("Please enter your full name.");
        return;
    }

    if (password.length < 6) {
        showMessage("Password must contain at least 6 characters.");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    submitting = true;
    registerBtn.disabled = true;
    registerBtn.textContent = "Creating account...";

    try {

        await registerUser(name, email, password);

        showMessage("Account created successfully!", "success");

        window.location.replace("./index.html");

    } catch (error) {

        console.error("Registration error:", error);
        showMessage(error.message);

    } finally {

        submitting = false;
        registerBtn.disabled = false;
        registerBtn.textContent = "Create Account →";

    }

});

// Google registration
googleBtn.addEventListener("click", async () => {

    if (submitting) return;

    submitting = true;
    googleBtn.disabled = true;
    showMessage("Connecting to Google...", "success");

    try {

        await googleLogin();

        window.location.replace("./index.html");

    } catch (error) {

        console.error("Google registration error:", error);
        showMessage(error.message);
        submitting = false;
        googleBtn.disabled = false;

    }

});
