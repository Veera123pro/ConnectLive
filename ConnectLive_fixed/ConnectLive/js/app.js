import {
    auth,
    logoutUser,
    createUserProfile
} from "./auth.js";

import { db } from "./firebase-config.js";


import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// ======================================
// ELEMENTS
// ======================================

const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profileAvatar = document.getElementById("profileAvatar");

const logoutBtn = document.getElementById("logoutBtn");
const newChatBtn = document.getElementById("newChatBtn");
const welcomeNewChat = document.getElementById("welcomeNewChat");

const contactsList = document.getElementById("contactsList");
const chatMessages = document.getElementById("chatMessages");

const chatUserName = document.getElementById("chatUserName");
const chatUserStatus = document.getElementById("chatUserStatus");

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const searchContacts = document.getElementById("searchContacts");

let currentUser = null;
let activeConversationId = null;

let unsubscribeConversations = null;
let unsubscribeMessages = null;

let conversations = [];

// ======================================
// AUTHENTICATION
// ======================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.replace("./login.html");
        return;
    }

    currentUser = user;
    await createUserProfile(user);

    profileName.textContent =
        user.displayName || "ConnectLive User";

    profileEmail.textContent = user.email || "";

    profileAvatar.textContent =
        (user.displayName || "U").charAt(0).toUpperCase();

    // Refresh profile and directory
    try {
        const profileRef = doc(db, "users", user.uid);
        const profileSnap = await getDoc(profileRef);

        if (!profileSnap.exists()) {
            console.warn("User profile is missing.");
        }
    } catch (error) {
        console.error("Profile check:", error);
    }

    loadConversations();
});

// ======================================
// CREATE NEW CHAT
// ======================================

async function startNewChat() {

    if (!currentUser) return;

    const email = prompt(
        "Enter the registered email address of the person you want to chat with:"
    );

    if (!email) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail.includes("@")) {
        alert("Please enter a valid email address.");
        return;
    }

    if (normalizedEmail === currentUser.email.toLowerCase()) {
        alert("You cannot start a conversation with yourself.");
        return;
    }

    try {

        const directoryId = encodeURIComponent(normalizedEmail);

        const userRef = doc(db, "userDirectory", directoryId);

        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            alert("User not found. Ask them to log in to ConnectLive first.");
            return;
        }

        const otherUser = userSnap.data();

        if (otherUser.uid === currentUser.uid) {
            alert("You cannot chat with yourself.");
            return;
        }

        // Deterministic conversation ID
        const participants = [
            currentUser.uid,
            otherUser.uid
        ].sort();

        const conversationId = participants.join("_");

        const conversationRef = doc(
            db,
            "conversations",
            conversationId
        );

        const conversationSnap = await getDoc(conversationRef);

        if (!conversationSnap.exists()) {

            await setDoc(conversationRef, {

                participants: participants,

                participantNames: {
                    [currentUser.uid]:
                        currentUser.displayName || "User",

                    [otherUser.uid]:
                        otherUser.name || "User"
                },

                participantEmails: {
                    [currentUser.uid]: currentUser.email || "",
                    [otherUser.uid]: otherUser.email || ""
                },

                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                lastMessage: ""

            });
        }

        openConversation(
            conversationId,
            otherUser.name || "ConnectLive User"
        );

    } catch (error) {

        console.error("Create conversation error:", error);

        alert("Unable to start chat: " + error.message);

    }
}

newChatBtn.addEventListener("click", startNewChat);
welcomeNewChat.addEventListener("click", startNewChat);

// ======================================
// LOAD CONVERSATIONS
// ======================================

function loadConversations() {

    if (unsubscribeConversations) {
        unsubscribeConversations();
    }

    const conversationsQuery = query(
        collection(db, "conversations"),
        where("participants", "array-contains", currentUser.uid)
    );

    unsubscribeConversations = onSnapshot(
        conversationsQuery,
        (snapshot) => {

            conversations = snapshot.docs.map((item) => ({
                id: item.id,
                ...item.data()
            }));

            renderConversations();

        },
        (error) => {
            console.error("Conversation listener:", error);
            alert("Could not load conversations: " + error.message);
        }
    );
}

// ======================================
// DISPLAY CONTACTS
// ======================================

function renderConversations() {

    contactsList.innerHTML = "";

    const search = searchContacts.value.toLowerCase();

    const filtered = conversations.filter((conversation) => {

        const otherUid = conversation.participants.find(
            uid => uid !== currentUser.uid
        );

        const otherName =
            conversation.participantNames?.[otherUid] || "User";

        return otherName.toLowerCase().includes(search);

    });

    if (!filtered.length) {

        contactsList.innerHTML = `
            <div class="empty-contacts">
                <div class="empty-icon">✦</div>
                <h3>No conversations yet</h3>
                <p>Click + to find a registered user.</p>
            </div>
        `;

        return;
    }

    filtered.forEach((conversation) => {

        const otherUid = conversation.participants.find(
            uid => uid !== currentUser.uid
        );

        const name =
            conversation.participantNames?.[otherUid] || "User";

        const item = document.createElement("button");

        item.type = "button";
        item.className = "contact-item";

        if (activeConversationId === conversation.id) {
            item.classList.add("selected");
        }

        const avatar = document.createElement("span");
        avatar.className = "avatar";
        avatar.textContent = name.charAt(0).toUpperCase();

        const info = document.createElement("span");
        info.className = "contact-info";

        const strong = document.createElement("strong");
        strong.textContent = name;

        const preview = document.createElement("small");
        preview.textContent =
            conversation.lastMessage || "Start a conversation";

        info.append(strong, preview);
        item.append(avatar, info);

        item.addEventListener("click", () => {
            openConversation(conversation.id, name);
        });

        contactsList.appendChild(item);
    });
}

searchContacts.addEventListener("input", renderConversations);

// ======================================
// OPEN CONVERSATION
// ======================================

function openConversation(conversationId, name) {

    activeConversationId = conversationId;
    chatMessages.classList.add("active-chat");


    chatUserName.textContent = name;
    chatUserStatus.textContent = "Live conversation";

    messageInput.disabled = false;
    sendBtn.disabled = false;

    messageInput.placeholder = "Write your message...";

    const welcome = chatMessages.querySelector(".welcome-screen");

    if (welcome) welcome.remove();

    renderConversations();

    if (unsubscribeMessages) {
        unsubscribeMessages();
    }

    const messagesQuery = query(
        collection(
            db,
            "conversations",
            conversationId,
            "messages"
        ),
        orderBy("createdAt", "asc")
    );

    unsubscribeMessages = onSnapshot(
        messagesQuery,
        (snapshot) => {

            chatMessages.innerHTML = "";

            snapshot.forEach((messageDoc) => {

                const message = messageDoc.data();

                renderMessage(message);

            });

            chatMessages.scrollTop = chatMessages.scrollHeight;

        },
        (error) => {
            console.error("Message listener:", error);
            alert("Message loading failed: " + error.message);
        }
    );
}

// ======================================
// RENDER MESSAGE
// ======================================

function renderMessage(message) {

    const wrapper = document.createElement("div");

    const ownMessage =
        message.senderId === currentUser.uid;

    wrapper.className = ownMessage
        ? "message-row own-message"
        : "message-row";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const text = document.createElement("p");
    text.textContent = message.text;

    const time = document.createElement("small");

    if (message.createdAt?.toDate) {
        time.textContent = message.createdAt
            .toDate()
            .toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });
    } else {
        time.textContent = "Sending...";
    }

    bubble.append(text, time);
    wrapper.appendChild(bubble);

    chatMessages.appendChild(wrapper);
}

// ======================================
// SEND MESSAGE
// ======================================

async function sendMessage() {

    const text = messageInput.value.trim();

    if (!text || !activeConversationId || !currentUser) {
        return;
    }

    sendBtn.disabled = true;

    try {

        const conversationRef = doc(
            db,
            "conversations",
            activeConversationId
        );

        const messagesRef = collection(
            conversationRef,
            "messages"
        );

        await addDoc(messagesRef, {

            text: text,

            senderId: currentUser.uid,

            createdAt: serverTimestamp()

        });

        await setDoc(
            conversationRef,
            {
                lastMessage: text,
                updatedAt: serverTimestamp()
            },
            { merge: true }
        );

        messageInput.value = "";

    } catch (error) {

        console.error("Send message error:", error);

        alert("Message could not be sent: " + error.message);

    } finally {

        sendBtn.disabled = false;
        messageInput.focus();

    }
}

sendBtn.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});

// ======================================
// LOGOUT
// ======================================

logoutBtn.addEventListener("click", async () => {

    try {

        if (unsubscribeConversations) {
            unsubscribeConversations();
        }

        if (unsubscribeMessages) {
            unsubscribeMessages();
        }

        await logoutUser();

        window.location.replace("./login.html");

    } catch (error) {

        console.error("Logout error:", error);

        alert(error.message);

    }

});
