import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    serverTimestamp,
    collection,
    getDocs,
    addDoc,
    query,
    where,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAJNyhp0yDs7AUnxpujsySKy8YMGkdi6eM",
    authDomain: "brs-tournament-3c8b3.firebaseapp.com",
    projectId: "brs-tournament-3c8b3",
    storageBucket: "brs-tournament-3c8b3.firebasestorage.app",
    messagingSenderId: "239134872443",
    appId: "1:239134872443:web:19c43768d56ebf536023de"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestor
  e(app);

function showMessage(id, message) {
    const element = document.getElementById(id);
    if (element) element.textContent = message;
}

function createElement(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
}

window.toggleMenu = function() {
    document.getElementById("menu")?.classList.toggle("show");
};

window.registerPlayer = async function() {
    const playerName = document.getElementById("playerName").value.trim();
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const button = document.querySelector("#registerCard button");

    if (!playerName || !username || !email || !phone || !password) {
        showMessage("registerMessage", "সব তথ্য পূরণ করো।");
        return;
    }

    if (password.length < 6) {
        showMessage("registerMessage", "Password কমপক্ষে ৬ অক্ষরের হতে হবে।");
        return;
    }

    try {
        button.disabled = true;
        showMessage("registerMessage", "Account তৈরি হচ্ছে...");

        const result = await createUserWithEmailAndPassword(auth, email, password);

        await updateProfile(result.user, { displayName: playerName });

        await setDoc(doc(db, "players", result.user.uid), {
            playerName,
            username,
            email,
            phone,
            createdAt: serverTimestamp()
        });

        showMessage("registerMessage", "Registration সফল হয়েছে!");
    } catch (error) {
        showMessage("registerMessage", "সমস্যা: " + error.message);
    } finally {
        button.disabled = false;
    }
};

window.loginPlayer = async function() {
    const email = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        showMessage("loginMessage", "Login সফল হয়েছে!");
    } catch (error) {
        showMessage("loginMessage", "Login সমস্যা: " + error.message);
    }
};

window.logoutPlayer = async function() {
    await signOut(auth);
};

async function loadTournaments() {
    const container = document.getElementById("tournamentList");

    try {
        const snapshot = await getDocs(collection(db, "matches"));
        container.innerHTML = "";

        if (snapshot.empty) {
            container.textContent = "এখনো কোনো Match নেই।";
            return;
        }

        snapshot.forEach(matchDoc => {
            const match = matchDoc.data();
            const card = createElement("div", undefined, "tournament-card");

            card.append(
                createElement("h3", match.matchName || "Tournament"),
                createElement("p", "Mode: " + (match.matchMode || "")),
                createElement("p", "Date: " + (match.matchDate || "")),
                createElement("p", "Entry Fee: ৳" + (match.matchPrice ?? 0))
            );

            container.appendChild(card);
        });
    } catch (error) {
        container.textContent = "Match লোড হয়নি: " + error.message;
    }
}

async function loadMyMatches() {
    const container = document.getElementById("myMatchList");
    const user = auth.currentUser;

    if (!user) {
        container.textContent = "Login করলে তোমার Match এখানে দেখা যাবে।";
        return;
    }

    try {
        const q = query(collection(db, "payments"), where("userId", "==", user.uid));
        const snapshot = await getDocs(q);
        container.innerHTML = "";

        if (snapshot.empty) {
            container.textContent = "তুমি এখনো কোনো Match-এ Join করোনি।";
            return;
        }

        for (const paymentDoc of snapshot.docs) {
            const payment = paymentDoc.data();
            const card = createElement("div", undefined, "tournament-card");

            card.append(
                createElement("h3", "Match ID: " + payment.matchId),
                createElement("p", "Transaction ID: " + payment.transactionId),
                createElement("p", "Status: " + payment.status)
            );

            container.appendChild(card);
        }
    } catch (error) {
        container.textContent = "তথ্য লোড হয়নি: " + error.message;
    }
}

onAuthStateChanged(auth, async user => {
    document.getElementById("registerCard").style.display = user ? "none" : "block";
    document.getElementById("loginCard").style.display = user ? "none" : "block";
    document.getElementById("playerProfile").style.display = user ? "block" : "none";

    if (user) {
        showMessage("playerWelcome", "Welcome, " + (user.displayName || user.email));
    }

    await loadMyMatches();
});

loadTournaments();

console.log("BRS TOURNAMENT ConnectedMatch
            if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => {
                console.log("BRS App Ready!");
            })
            .catch(error => {
                console.log("Service Worker Error:", error);
            });
    });
}