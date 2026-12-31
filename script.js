
/* =========================================
   BRS TOURNAMENT - PLAYER SCRIPT
   FIREBASE + SQUAD ONLY
   FREE JOIN + PAID PAYMENT APPROVAL
========================================= */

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
    getDoc,
    collection,
    getDocs,
    query,
    where,
    serverTimestamp,
    runTransaction,
    Timestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";


/* =========================================
   FIREBASE CONFIG
========================================= */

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
const db = getFirestore(app);


/* =========================================
   GLOBAL VARIABLES
========================================= */

let currentUser = null;
let selectedMatch = null;

const $ = id => document.getElementById(id);

const money = value => {
    const amount = Number(value || 0);
    return amount === 0 ? "FREE" : "৳" + amount;
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showMessage(id, message, success = false) {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "#20c997" : "#ff5555";
}

function showModal(id) {
    const modal = $(id);
    if (modal) modal.style.display = "flex";
}

function hideModal(id) {
    const modal = $(id);
    if (modal) modal.style.display = "none";
}

function showPage(pageId) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.style.display = "none";
    });

    const page = $(pageId);
    if (page) page.style.display = "block";

    document.querySelectorAll(".main-nav button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === pageId
        );
    });
}


/* =========================================
   AUTHENTICATION
========================================= */

async function registerPlayer(event) {
    if (event) event.preventDefault();

    const playerName = $("playerName")?.value.trim();
    const username = $("username")?.value.trim();
    const phone = $("phone")?.value.trim();
    const email = $("registerEmail")?.value.trim();
    const password = $("registerPassword")?.value;

    if (!playerName || !username || !phone || !email || !password) {
        showMessage("registerMessage", "সব তথ্য পূরণ করো।");
        return;
    }

    if (password.length < 6) {
        showMessage("registerMessage", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
        return;
    }

    try {
        showMessage("registerMessage", "অ্যাকাউন্ট তৈরি হচ্ছে...");

        const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(result.user, {
            displayName: playerName
        });

        await setDoc(doc(db, "players", result.user.uid), {
            playerName,
            username,
            email,
            phone,
            createdAt: serverTimestamp()
        });

        showMessage("registerMessage", "Registration সফল হয়েছে।", true);

    } catch (error) {
        console.error(error);
        showMessage("registerMessage", error.message);
    }
}


async function loginPlayer(event) {
    if (event) event.preventDefault();

    const email = $("loginEmail")?.value.trim();
    const password = $("loginPassword")?.value;

    if (!email || !password) {
        showMessage("loginMessage", "Email ও Password লিখো।");
        return;
    }

    try {
        showMessage("loginMessage", "Login হচ্ছে...");

        await signInWithEmailAndPassword(auth, email, password);

        showMessage("loginMessage", "Login সফল হয়েছে।", true);

    } catch (error) {
        console.error(error);
        showMessage("loginMessage", "Login ব্যর্থ: " + error.message);
    }
}


async function logoutPlayer() {
    try {
        await signOut(auth);
    } catch (error) {
        console.error(error);
        alert("Logout করা যায়নি। আবার চেষ্টা করো।");
    }
}


/* =========================================
   AUTH FORM EVENTS
========================================= */

$("registerForm")?.addEventListener("submit", registerPlayer);
$("loginForm")?.addEventListener("submit", loginPlayer);

$("logoutBtn")?.addEventListener("click", logoutPlayer);

$("showLoginBtn")?.addEventListener("click", () => {
    const login = $("loginForm");
    const register = $("registerForm");

    if (login) login.style.display = "block";
    if (register) register.style.display = "none";
});

$("showRegisterBtn")?.addEventListener("click", () => {
    const login = $("loginForm");
    const register = $("registerForm");

    if (login) login.style.display = "none";
    if (register) register.style.display = "block";
});


/* =========================================
   NAVIGATION
========================================= */

document.querySelectorAll(".main-nav button[data-section]").forEach(button => {
    button.addEventListener("click", async () => {
        const pageId = button.dataset.section;
        showPage(pageId);

        if (pageId === "matchesPage") await loadTournaments();
        if (pageId === "myMatchesPage") await loadMyMatches();
        if (pageId === "championsPage") await loadChampions();
        if (pageId === "topperPage") await loadTopper();
        if (pageId === "profilePage") await loadProfile();
    });
});


/* =========================================
   LOAD PLAYER PROFILE
========================================= */

async function loadProfile() {
    if (!currentUser) return;

    try {
        const snap = await getDoc(doc(db, "players", currentUser.uid));

        if (!snap.exists()) return;

        const player = snap.data();

        if ($("profilePlayerName")) {
            $("profilePlayerName").textContent = player.playerName || "";
        }

        if ($("profileUsername")) {
            $("profileUsername").textContent = player.username || "";
        }

        if ($("profileEmail")) {
            $("profileEmail").textContent = player.email || "";
        }

        if ($("profilePhone")) {
            $("profilePhone").textContent = player.phone || "";
        }

        if ($("welcomePlayerName")) {
            $("welcomePlayerName").textContent =
                player.playerName || currentUser.displayName || "Player";
        }

    } catch (error) {
        console.error("Profile error:", error);
    }
}


/* =========================================
   LOAD TOURNAMENTS
========================================= */

async function loadTournaments() {
    const list = $("matchesList");
    if (!list) return;

    list.innerHTML = "<p>ম্যাচ লোড হচ্ছে...</p>";

    try {
        const snapshot = await getDocs(collection(db, "matches"));

        if (snapshot.empty) {
            list.innerHTML = "<p>এখনো কোনো ম্যাচ তৈরি হয়নি।</p>";
            return;
        }

        const matches = [];

        snapshot.forEach(matchDoc => {
            matches.push({
                id: matchDoc.id,
                ...matchDoc.data()
            });
        });

        matches.sort((a, b) => {
            return String(a.matchDate || "").localeCompare(
                String(b.matchDate || "")
            );
        });

        list.innerHTML = "";

        matches.forEach(match => {
            const price = Number(match.matchPrice || 0);

            const card = document.createElement("div");
            card.className = "match-card";

            card.innerHTML = `
                <h3>${escapeHTML(match.matchName || "Tournament")}</h3>
                <p>Mode: Squad</p>
                <p>Date: ${escapeHTML(match.matchDate || "Not set")}</p>
                <p>Entry Fee: ${money(price)}</p>
                <p>Player Count: ${Number(match.playerCount || 0)}</p>

                <button type="button" class="join-match-btn">
                    JOIN MATCH
                </button>

                <button type="button" class="point-table-btn">
                    POINT TABLE
                </button>
            `;

            card.querySelector(".join-match-btn").addEventListener(
                "click",
                () => openJoinModal(match)
            );

            card.querySelector(".point-table-btn").addEventListener(
                "click",
                () => openPointTable(match)
            );

            list.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        list.innerHTML = "<p>ম্যাচ লোড করা যায়নি।</p>";
    }
}


/* =========================================
   OPEN JOIN MODAL
========================================= */

function openJoinModal(match) {
    if (!currentUser) {
        alert("প্রথমে Login করো।");
        return;
    }

    selectedMatch = match;

    if ($("joinMatchId")) {
        $("joinMatchId").value = match.id;
    }

    if ($("joinMatchName")) {
        $("joinMatchName").value = match.matchName || "";
    }

    if ($("squadName")) $("squadName").value = "";
    if ($("gamerName1")) $("gamerName1").value = "";
    if ($("gamerName2")) $("gamerName2").value = "";
    if ($("gamerName3")) $("gamerName3").value = "";
    if ($("gamerName4")) $("gamerName4").value = "";
    if ($("transactionId")) $("transactionId").value = "";

    const paymentFields = $("paymentFields");

    if (paymentFields) {
        paymentFields.style.display =
            Number(match.matchPrice || 0) > 0 ? "block" : "none";
    }

    showMessage("joinMessage", "");

    showModal("joinModal");
}


/* =========================================
   JOIN MATCH
========================================= */

async function joinMatch(event) {
    if (event) event.preventDefault();

    if (!currentUser || !selectedMatch) {
        showMessage("joinMessage", "প্রথমে Login করো এবং ম্যাচ নির্বাচন করো।");
        return;
    }

    const matchId = selectedMatch.id;
    const squadName = $("squadName")?.value.trim();

    const gamerNames = [
        $("gamerName1")?.value.trim(),
        $("gamerName2")?.value.trim(),
        $("gamerName3")?.value.trim(),
        $("gamerName4")?.value.trim()
    ];

    const price = Number(selectedMatch.matchPrice || 0);
    const transactionId = $("transactionId")?.value.trim();

    if (!squadName) {
        showMessage("joinMessage", "Squad Name লিখো।");
        return;
    }

    if (gamerNames.some(name => !name)) {
        showMessage("joinMessage", "চারজন Player-এর নাম দিতে হবে।");
        return;
    }

    if (price > 0 && !transactionId) {
        showMessage("joinMessage", "Paid Match-এর Transaction ID দিতে হবে।");
        return;
    }

    if (price === 0 && transactionId) {
        showMessage("joinMessage", "Free Match-এ Transaction ID লাগবে না।");
        return;
    }

    const entryRef = doc(
        db,
        "matches",
        matchId,
        "entries",
        currentUser.uid
    );

    const paymentRef = doc(
        collection(db, "payments")
    );

    const approvedRef = doc(
        db,
        "matches",
        matchId,
        "approvedPlayers",
        currentUser.uid
    );

    const matchRef = doc(db, "matches", matchId);

    try {
        const button = $("confirmJoinBtn");
        if (button) button.disabled = true;

        showMessage("joinMessage", "তোমার Squad Join হচ্ছে...");

        await runTransaction(db, async transaction => {

            const matchSnap = await transaction.get(matchRef);
            const entrySnap = await transaction.get(entryRef);

            if (!matchSnap.exists()) {
                throw new Error("এই ম্যাচটি আর পাওয়া যাচ্ছে না।");
            }

            if (entrySnap.exists()) {
                throw new Error("তুমি এই ম্যাচে আগেই Join করেছ।");
            }

            const matchData = matchSnap.data();
            const actualPrice = Number(matchData.matchPrice || 0);

            const entryData = {
                userId: currentUser.uid,
                matchId,
                squadName,
                gamerNames,
                status: actualPrice === 0 ? "confirmed" : "pending",
                createdAt: serverTimestamp()
            };

            transaction.set(entryRef, entryData);

            if (actualPrice === 0) {

                transaction.set(approvedRef, {
                    userId: currentUser.uid,
                    matchId,
                    squadName,
                    approvedAt: serverTimestamp()
                });

                transaction.update(matchRef, {
                    playerCount: Number(matchData.playerCount || 0) + 4
                });

            } else {

                transaction.set(paymentRef, {
                    userId: currentUser.uid,
                    matchId,
                    squadName,
                    transactionId,
                    status: "pending",
                    createdAt: serverTimestamp()
                });
            }
        });

        if (price === 0) {
            showMessage(
                "joinMessage",
                "সফলভাবে Free Match-এ Join হয়েছে। তোমার Squad Confirmed!",
                true
            );
        } else {
            showMessage(
                "joinMessage",
                "Transaction ID জমা হয়েছে। Admin Approval-এর জন্য অপেক্ষা করো।",
                true
            );
        }

        await loadTournaments();
        await loadMyMatches();

        setTimeout(() => hideModal("joinModal"), 1800);

    } catch (error) {
        console.error("Join error:", error);
        showMessage("joinMessage", error.message || "Join করা যায়নি।");
    } finally {
        const button = $("confirmJoinBtn");
        if (button) button.disabled = false;
    }
}

$("joinMatchForm")?.addEventListener("submit", joinMatch);


/* =========================================
   LOAD MY MATCHES
========================================= */

async function loadMyMatches() {
    const list = $("myMatchesList");
    if (!list || !currentUser) return;

    list.innerHTML = "<p>তোমার ম্যাচ লোড হচ্ছে...</p>";

    try {
        const matchesSnapshot = await getDocs(collection(db, "matches"));
        const myEntries = [];

        for (const matchDoc of matchesSnapshot.docs) {
            const entrySnap = await getDoc(
                doc(db, "matches", matchDoc.id, "entries", currentUser.uid)
            );

            if (entrySnap.exists()) {
                myEntries.push({
                    matchId: matchDoc.id,
                    match: matchDoc.data(),
                    entry: entrySnap.data()
                });
            }
        }

        if (myEntries.length === 0) {
            list.innerHTML = "<p>তুমি এখনো কোনো ম্যাচে Join করোনি।</p>";
            return;
        }

        list.innerHTML = "";

        myEntries.forEach(item => {
            const entry = item.entry;
            const match = item.match;

            const card = document.createElement("div");
            card.className = "my-match-card";

            const statusText =
                entry.status === "confirmed" ? "CONFIRMED" :
                entry.status === "rejected" ? "REJECTED" :
                "PENDING";

            card.innerHTML = `
                <h3>${escapeHTML(match.matchName || "Tournament")}</h3>
                <p>Squad: ${escapeHTML(entry.squadName || "")}</p>
                <p>Players: ${entry.gamerNames.map(escapeHTML).join(", ")}</p>
                <p>Status: ${statusText}</p>
                <button type="button" class="room-btn">
                    ROOM DETAILS
                </button>
            `;

            const roomButton = card.querySelector(".room-btn");

            if (entry.status !== "confirmed") {
                roomButton.disabled = true;
                roomButton.textContent = "NOT APPROVED";
            } else {
                roomButton.addEventListener("click", () => {
                    loadRoomDetails(item.matchId);
                });
            }

            list.appendChild(card);
        });

    } catch (error) {
        console.error("My matches error:", error);
        list.innerHTML = "<p>তোমার ম্যাচ লোড করা যায়নি।</p>";
    }
}


/* =========================================
   ROOM DETAILS
========================================= */

async function loadRoomDetails(matchId) {
    try {
        const roomSnap = await getDoc(
            doc(db, "roomSecrets", matchId)
        );

        if (!roomSnap.exists()) {
            alert("Admin এখনো Room Details দেয়নি।");
            return;
        }

        const room = roomSnap.data();

        const now = Date.now();

        const releaseTime = room.releaseAt?.toMillis
            ? room.releaseAt.toMillis()
            : 0;

        const expiryTime = room.expiresAt?.toMillis
            ? room.expiresAt.toMillis()
            : 0;

        if (now < releaseTime || now > expiryTime) {
            alert("Room ID ও Password এখন দেখার সময় হয়নি অথবা সময় শেষ।");
            return;
        }

        if ($("roomId")) $("roomId").textContent = room.roomId || "";
        if ($("roomPassword")) {
            $("roomPassword").textContent = room.roomPassword || "";
        }

        showModal("roomModal");

    } catch (error) {
        console.error("Room error:", error);
        alert("Room Details দেখা যাচ্ছে না। Admin Approval ও সময় পরীক্ষা করো।");
    }
}


/* =========================================
   POINT TABLE
========================================= */

async function openPointTable(match) {
    if ($("pointTableMatchName")) {
        $("pointTableMatchName").textContent =
            match.matchName || "POINT TABLE";
    }

    const content = $("pointTableContent");

    if (!content) return;

    content.innerHTML = "<p>Point Table লোড হচ্ছে...</p>";

    showModal("pointTableModal");

    try {
        const resultsSnapshot = await getDocs(
            collection(db, "matches", match.id, "results")
        );

        const results = [];

        resultsSnapshot.forEach(resultDoc => {
            const data = resultDoc.data();

            if (data.published === true) {
                results.push(data);
            }
        });

        results.sort((a, b) => {
            return Number(b.totalPoints || 0) -
                Number(a.totalPoints || 0);
        });

        if (results.length === 0) {
            content.innerHTML = "<p>এখনো Point Table প্রকাশ করা হয়নি।</p>";
            return;
        }

        content.innerHTML = `
            <div class="point-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Squad</th>
                            <th>Kill</th>
                            <th>Position</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${results.map(result => `
                            <tr>
                                <td>${escapeHTML(result.squadName)}</td>
                                <td>${Number(result.killPoints || 0)}</td>
                                <td>${Number(result.positionPoints || 0)}</td>
                                <td>${Number(result.totalPoints || 0)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Point table error:", error);
        content.innerHTML = "<p>Point Table লোড করা যায়নি।</p>";
    }
}


/* =========================================
   CHAMPIONS
========================================= */

async function loadChampions() {
    const list = $("championsList");
    if (!list) return;

    list.innerHTML = "<p>Champions লোড হচ্ছে...</p>";

    try {
        const snapshot = await getDocs(collection(db, "champions"));

        if (snapshot.empty) {
            list.innerHTML = "<p>এখনো কোনো Champion ঘোষণা করা হয়নি।</p>";
            return;
        }

        list.innerHTML = "";

        snapshot.forEach(championDoc => {
            const champion = championDoc.data();

            const card = document.createElement("div");
            card.className = "champion-card";

            card.innerHTML = `
                <h3>🏆 ${escapeHTML(champion.squadName || "")}</h3>
                <p>${escapeHTML(champion.matchName || "")}</p>
                <p>${escapeHTML(champion.description || "")}</p>
            `;

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Champions error:", error);
        list.innerHTML = "<p>Champions লোড করা যায়নি।</p>";
    }
}


/* =========================================
   3 MATCH POINT TOPPER
========================================= */

async function loadTopper() {
    const list = $("topperList");
    if (!list) return;

    list.innerHTML = "<p>Topper লোড হচ্ছে...</p>";

    try {
        const matchesSnapshot = await getDocs(collection(db, "matches"));

        const totals = {};

        for (const matchDoc of matchesSnapshot.docs) {
            const resultsSnapshot = await getDocs(
                collection(db, "matches", matchDoc.id, "results")
            );

            resultsSnapshot.forEach(resultDoc => {
                const result = resultDoc.data();

                if (result.published !== true) return;

                const squadName = String(result.squadName || "").trim();
                if (!squadName) return;

                const key = squadName.toLowerCase();

                if (!totals[key]) {
                    totals[key] = {
                        squadName,
                        totalPoints: 0,
                        matchCount: 0
                    };
                }

                totals[key].totalPoints += Number(result.totalPoints || 0);
                totals[key].matchCount += 1;
            });
        }

        const ranking = Object.values(totals)
            .filter(item => item.matchCount >= 3)
            .sort((a, b) => b.totalPoints - a.totalPoints);

        if (ranking.length === 0) {
            list.innerHTML = "<p>তিনটি ম্যাচের ফল প্রকাশ হলে Topper দেখা যাবে।</p>";
            return;
        }

        list.innerHTML = "";

        ranking.forEach((team, index) => {
            const card = document.createElement("div");
            card.className = "topper-card";

            card.innerHTML = `
                <h3>${index + 1}. ${escapeHTML(team.squadName)}</h3>
                <p>Matches: ${team.matchCount}</p>
                <p>Total Points: ${team.totalPoints}</p>
            `;

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Topper error:", error);
        list.innerHTML = "<p>Topper লোড করা যায়নি।</p>";
    }
}


/* =========================================
   MODAL CLOSE BUTTONS
========================================= */

document.querySelectorAll("[data-close-modal]").forEach(button => {
    button.addEventListener("click", () => {
        const modalId = button.dataset.closeModal;
        hideModal(modalId);
    });
});

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });
});


/* =========================================
   AUTH STATE
========================================= */

onAuthStateChanged(auth, async user => {
    currentUser = user;

    const authSection = $("authSection");
    const dashboardSection = $("dashboardSection");

    if (user) {
        if (authSection) authSection.style.display = "none";
        if (dashboardSection) dashboardSection.style.display = "block";

        await loadProfile();
        await loadTournaments();
        await loadMyMatches();

        showPage("matchesPage");

    } else {
        if (authSection) authSection.style.display = "block";
        if (dashboardSection) dashboardSection.style.display = "none";

        selectedMatch = null;
    }
});


/* =========================================
   SERVICE WORKER
========================================= */

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .catch(error => {
                console.error("Service Worker error:", error);
            });
    });
}
