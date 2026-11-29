import { auth, registerUser, googleLogin } from "./auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const form = document.getElementById("registerForm");
const googleBtn = document.getElementById("googleBtn");
const registerBtn = document.getElementById("registerBtn");
const message = document.getElementById("message");
let submitting = false;

onAuthStateChanged(auth, (user) => {
    if (user) window.location.replace("./index.html");
});

function explainError(error) {
    const messages = {
        "auth/email-already-in-use": "An account already exists for this email. Try signing in instead.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/weak-password": "Choose a stronger password with at least 6 characters.",
        "auth/operation-not-allowed": "Email/password sign-up is disabled in Firebase Authentication settings.",
        "auth/unauthorized-domain": "This site domain is not authorized in Firebase Authentication settings.",
        "auth/network-request-failed": "Network request failed. Check your connection and try again.",
        "permission-denied": "Firebase denied profile creation. Check the deployed Firestore security rules."
    };
    return messages[error.code] || error.message || "Registration failed. Please try again.";
}

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    if (name.length < 2) return showMessage("Please enter your full name (at least 2 characters).");
    if (password.length < 6) return showMessage("Password must contain at least 6 characters.");
    if (password !== confirmPassword) return showMessage("Passwords do not match.");

    submitting = true;
    registerBtn.disabled = true;
    googleBtn.disabled = true;
    registerBtn.textContent = "Creating account…";
    showMessage("Creating your account…", "success");
    try {
        await registerUser(name, email, password);
        showMessage("Account created. Opening your messages…", "success");
        window.location.replace("./index.html");
    } catch (error) {
        console.error("Registration error:", error);
        showMessage(explainError(error));
    } finally {
        submitting = false;
        registerBtn.disabled = false;
        googleBtn.disabled = false;
        registerBtn.textContent = "Create Account →";
    }
});

googleBtn.addEventListener("click", async () => {
    if (submitting) return;
    submitting = true;
    googleBtn.disabled = true;
    registerBtn.disabled = true;
    showMessage("Connecting to Google…", "success");
    try {
        await googleLogin();
        window.location.replace("./index.html");
    } catch (error) {
        console.error("Google registration error:", error);
        showMessage(explainError(error));
    } finally {
        submitting = false;
        googleBtn.disabled = false;
        registerBtn.disabled = false;
    }
});
