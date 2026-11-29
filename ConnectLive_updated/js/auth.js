import { auth, db } from "./firebase-config.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    sendPasswordResetEmail,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
    prompt: "select_account"
});

// Directory document ID for an email address.
// Must equal the signed-in user's lower-cased email so firestore.rules can verify ownership.
export function directoryIdFor(email) {
    return String(email || "").trim().toLowerCase();
}

// Create or update user profile

export async function createUserProfile(user) {

    const userRef = doc(db, "users", user.uid);

    const userSnapshot = await getDoc(userRef);

    const name = user.displayName || "ConnectLive User";
    const email = (user.email || "").toLowerCase();

    const profile = {
        uid: user.uid,
        name: name,
        email: email,
        photoURL: user.photoURL || "",
        updatedAt: serverTimestamp()
    };

    if (!userSnapshot.exists()) {
        profile.createdAt = serverTimestamp();
        profile.status = "offline";
    }

    await setDoc(userRef, profile, { merge: true });

    // Create searchable directory entry
    if (email) {
        const directoryId = directoryIdFor(email);

        await setDoc(
            doc(db, "userDirectory", directoryId),
            {
                uid: user.uid,
                name: name,
                email: email,
                photoURL: user.photoURL || ""
            }
        );
    }
}


// Email registration
export async function registerUser(name, email, password) {

    const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
    );

    try {
        await updateProfile(result.user, {
            displayName: name
        });

        await createUserProfile(result.user);

        return result.user;

    } catch (error) {
        console.error("Profile creation failed:", error);
        throw error;
    }
}

// Email login
export async function loginUser(email, password) {

    const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
    );

    await createUserProfile(result.user);

    return result.user;
}

// Google login
export async function googleLogin() {

    const result = await signInWithPopup(
        auth,
        googleProvider
    );

    await createUserProfile(result.user);

    return result.user;
}

// Password reset
export async function resetPassword(email) {

    return sendPasswordResetEmail(auth, email);
}

// Logout
export async function logoutUser() {

    return signOut(auth);
}

export { auth };
