import { auth, loginUser, googleLogin, resetPassword } from "./auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const form = document.getElementById("loginForm");
const googleBtn = document.getElementById("googleBtn");
const loginBtn = document.getElementById("loginBtn");
const resetBtn = document.getElementById("resetBtn");
const message = document.getElementById("message");
let submitting = false;

onAuthStateChanged(auth, (user) => {
    if (user) window.location.replace("./index.html");
});

function friendlyError(error) {
    const messages = {
        "auth/invalid-credential": "Email or password is incorrect.",
        "auth/user-not-found": "No account was found for this email.",
        "auth/wrong-password": "Email or password is incorrect.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
        "auth/unauthorized-domain": "This site domain is not authorized in Firebase Authentication settings.",
        "auth/operation-not-allowed": "This sign-in method is disabled in Firebase Authentication settings.",
        "auth/network-request-failed": "Network request failed. Check your connection and try again."
    };
    return messages[error.code] || error.message || "Sign-in failed. Please try again.";
}

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    loginBtn.disabled = true;
    googleBtn.disabled = true;
    loginBtn.textContent = "Signing in…";
    try {
        await loginUser(document.getElementById("email").value.trim().toLowerCase(), document.getElementById("password").value);
        showMessage("Signed in. Opening your messages…", "success");
        window.location.replace("./index.html");
    } catch (error) {
        console.error("Login error:", error);
        showMessage(friendlyError(error));
    } finally {
        submitting = false;
        loginBtn.disabled = false;
        googleBtn.disabled = false;
        loginBtn.textContent = "Sign In →";
    }
});

googleBtn.addEventListener("click", async () => {
    if (submitting) return;
    submitting = true;
    googleBtn.disabled = true;
    loginBtn.disabled = true;
    showMessage("Connecting to Google…", "success");
    try {
        await googleLogin();
        window.location.replace("./index.html");
    } catch (error) {
        console.error("Google login error:", error);
        showMessage(friendlyError(error));
    } finally {
        submitting = false;
        googleBtn.disabled = false;
        loginBtn.disabled = false;
    }
});

resetBtn.addEventListener("click", async () => {
    const email = document.getElementById("email").value.trim();
    if (!email) return showMessage("Enter your email address first.");
    resetBtn.disabled = true;
    try {
        await resetPassword(email);
        showMessage("Password reset email sent. Check your inbox.", "success");
    } catch (error) {
        console.error("Password reset error:", error);
        showMessage(friendlyError(error));
    } finally {
        resetBtn.disabled = false;
    }
});
