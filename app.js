import { auth, logoutUser, createUserProfile } from "./auth.js";
import { db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    where
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const appContainer = document.querySelector(".app-container");
const profileName = $("profileName");
const profileEmail = $("profileEmail");
const profileAvatar = $("profileAvatar");
const logoutBtn = $("logoutBtn");
const newChatBtn = $("newChatBtn");
const welcomeNewChat = $("welcomeNewChat");
const contactsList = $("contactsList");
const chatMessages = $("chatMessages");
const chatUserName = $("chatUserName");
const chatUserStatus = $("chatUserStatus");
const messageInput = $("messageInput");
const sendBtn = $("sendBtn");
const searchContacts = $("searchContacts");
const backBtn = $("backToContacts");

let currentUser = null;
let activeConversationId = null;
let unsubscribeConversations = null;
let unsubscribeMessages = null;
let conversations = [];
let sending = false;

function showError(message) {
    console.error(message);
    window.alert(message);
}

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.replace("./login.html");
        return;
    }

    currentUser = user;
    profileName.textContent = user.displayName || "ConnectLive User";
    profileEmail.textContent = user.email || "";
    profileAvatar.textContent = (user.displayName || user.email || "U").charAt(0).toUpperCase();

    try {
        await createUserProfile(user);
    } catch (error) {
        // Profile/directory sync should not prevent a signed-in user from using existing chats.
        console.error("Could not sync user profile:", error);
    }
    loadConversations();
});

async function startNewChat() {
    if (!currentUser) return;
    const email = window.prompt("Enter the registered email address of the person you want to chat with:");
    if (!email) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        showError("Please enter a valid email address.");
        return;
    }
    if (normalizedEmail === (currentUser.email || "").toLowerCase()) {
        showError("You cannot start a conversation with yourself.");
        return;
    }

    try {
        const userSnap = await getDoc(doc(db, "userDirectory", encodeURIComponent(normalizedEmail)));
        if (!userSnap.exists()) {
            showError("User not found. Ask them to sign in to ConnectLive first.");
            return;
        }

        const otherUser = userSnap.data();
        if (!otherUser.uid || otherUser.uid === currentUser.uid) {
            showError("That account cannot be used to start a conversation.");
            return;
        }

        const participants = [currentUser.uid, otherUser.uid].sort();
        const conversationId = participants.join("_");
        const conversationRef = doc(db, "conversations", conversationId);
        const conversationSnap = await getDoc(conversationRef);

        if (!conversationSnap.exists()) {
            await setDoc(conversationRef, {
                participants,
                participantNames: {
                    [currentUser.uid]: currentUser.displayName || "User",
                    [otherUser.uid]: otherUser.name || "User"
                },
                participantEmails: {
                    [currentUser.uid]: currentUser.email || "",
                    [otherUser.uid]: otherUser.email || normalizedEmail
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                lastMessage: ""
            });
        }
        openConversation(conversationId, otherUser.name || "ConnectLive User");
    } catch (error) {
        showError(`Unable to start chat: ${error.message}`);
    }
}

newChatBtn?.addEventListener("click", startNewChat);
welcomeNewChat?.addEventListener("click", startNewChat);

function loadConversations() {
    unsubscribeConversations?.();
    const conversationsQuery = query(
        collection(db, "conversations"),
        where("participants", "array-contains", currentUser.uid)
    );
    unsubscribeConversations = onSnapshot(conversationsQuery, (snapshot) => {
        conversations = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        conversations.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
        renderConversations();
    }, (error) => showError(`Could not load conversations: ${error.message}`));
}

function renderConversations() {
    if (!currentUser || !contactsList) return;
    contactsList.replaceChildren();
    const search = (searchContacts?.value || "").trim().toLowerCase();
    const filtered = conversations.filter((conversation) => {
        const otherUid = conversation.participants?.find((uid) => uid !== currentUser.uid);
        const name = conversation.participantNames?.[otherUid] || "User";
        const email = conversation.participantEmails?.[otherUid] || "";
        return `${name} ${email}`.toLowerCase().includes(search);
    });

    if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "empty-contacts";
        empty.innerHTML = '<div class="empty-icon">✦</div><h3>No conversations found</h3><p>Start a chat with the + button.</p>';
        contactsList.appendChild(empty);
        return;
    }

    filtered.forEach((conversation) => {
        const otherUid = conversation.participants?.find((uid) => uid !== currentUser.uid);
        const name = conversation.participantNames?.[otherUid] || "User";
        const item = document.createElement("button");
        item.type = "button";
        item.className = `contact-item${activeConversationId === conversation.id ? " selected" : ""}`;
        item.setAttribute("aria-label", `Open conversation with ${name}`);

        const avatar = document.createElement("span");
        avatar.className = "avatar";
        avatar.textContent = name.charAt(0).toUpperCase();
        const info = document.createElement("span");
        info.className = "contact-info";
        const title = document.createElement("strong");
        title.textContent = name;
        const preview = document.createElement("small");
        preview.textContent = conversation.lastMessage || "Start a conversation";
        info.append(title, preview);
        item.append(avatar, info);
        item.addEventListener("click", () => openConversation(conversation.id, name));
        contactsList.appendChild(item);
    });
}

searchContacts?.addEventListener("input", renderConversations);

function openConversation(conversationId, name) {
    activeConversationId = conversationId;
    appContainer?.classList.add("mobile-chat-open");
    chatMessages.classList.add("active-chat");
    chatUserName.textContent = name;
    chatUserStatus.textContent = "Live conversation";
    messageInput.disabled = false;
    messageInput.placeholder = "Write your message...";
    sendBtn.disabled = !messageInput.value.trim();
    chatMessages.replaceChildren();
    renderConversations();
    unsubscribeMessages?.();

    const messagesQuery = query(
        collection(db, "conversations", conversationId, "messages"),
        orderBy("createdAt", "asc")
    );
    unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
        chatMessages.replaceChildren();
        if (snapshot.empty) {
            const empty = document.createElement("p");
            empty.className = "chat-empty-state";
            empty.textContent = "No messages yet. Say hello!";
            chatMessages.appendChild(empty);
        } else {
            snapshot.forEach((messageDoc) => renderMessage(messageDoc.data()));
        }
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, (error) => showError(`Messages could not be loaded: ${error.message}`));
}

backBtn?.addEventListener("click", () => {
    appContainer?.classList.remove("mobile-chat-open");
    messageInput.blur();
});

function renderMessage(message) {
    const wrapper = document.createElement("div");
    wrapper.className = message.senderId === currentUser.uid ? "message-row own-message" : "message-row";
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    const text = document.createElement("p");
    text.textContent = message.text || "";
    const time = document.createElement("small");
    time.textContent = message.createdAt?.toDate
        ? message.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "Sending…";
    bubble.append(text, time);
    wrapper.appendChild(bubble);
    chatMessages.appendChild(wrapper);
}

async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || text.length > 5000 || !activeConversationId || !currentUser || sending) return;
    sending = true;
    sendBtn.disabled = true;
    try {
        const conversationRef = doc(db, "conversations", activeConversationId);
        await addDoc(collection(conversationRef, "messages"), {
            text,
            senderId: currentUser.uid,
            createdAt: serverTimestamp()
        });
        await setDoc(conversationRef, {
            lastMessage: text,
            updatedAt: serverTimestamp()
        }, { merge: true });
        messageInput.value = "";
    } catch (error) {
        showError(`Message could not be sent: ${error.message}`);
    } finally {
        sending = false;
        sendBtn.disabled = !messageInput.value.trim();
        messageInput.focus();
    }
}

sendBtn?.addEventListener("click", sendMessage);
messageInput?.addEventListener("input", () => {
    sendBtn.disabled = !messageInput.value.trim() || sending || !activeConversationId;
});
messageInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

logoutBtn?.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
        unsubscribeConversations?.();
        unsubscribeMessages?.();
        await logoutUser();
        window.location.replace("./login.html");
    } catch (error) {
        logoutBtn.disabled = false;
        showError(`Logout failed: ${error.message}`);
    }
});
