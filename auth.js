import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// GANTI dengan firebaseConfig asli dari Firebase Console kamu
const firebaseConfig = {
    apiKey: "AIzaSyCU5r8ZmQgPDdEc7XFHPORgNrnG73stecI",
  authDomain: "oodienn-tools.firebaseapp.com",
  projectId: "oodienn-tools",
  storageBucket: "oodienn-tools.firebasestorage.app",
  messagingSenderId: "269834070340",
  appId: "1:269834070340:web:b4f03896ae52744fd20f11"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const INITIAL_TOKENS = 5;

// Ambil / buat data token user baru di Firestore
export async function getOrCreateUserTokens(user) {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
        const data = {
            email: user.email,
            tokens: INITIAL_TOKENS,
            createdAt: new Date().toISOString()
        };
        await setDoc(userRef, data);
        return data.tokens;
    }
    return snap.data().tokens ?? 0;
}

// Kurangi token saat user pakai tool
export async function useToken(user, amount = 1) {
    const userRef = doc(db, "users", user.uid);
    await updateDoc(userRef, {
        tokens: increment(-amount)
    });
    const updated = await getDoc(userRef);
    const newTokens = updated.data().tokens;
    const countEl = document.getElementById("navTokenCount");
    if (countEl) countEl.textContent = newTokens;
    return newTokens;
}

// Injeksi CSS & HTML Popup Login ke halaman (cukup sekali)
function injectAuthModal() {
    if (document.getElementById("authModalOverlay")) return;

    const style = document.createElement("style");
    style.textContent = `
        #authModalOverlay {
            position: fixed;
            inset: 0;
            z-index: 9999;
            background: rgba(5, 8, 16, 0.72);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            display: none;
            place-items: center;
            padding: 1rem;
        }
        #authModalOverlay.show { display: grid; }
        .auth-modal {
            background: #1e293b;
            border: 1px solid rgba(148, 163, 184, 0.2);
            border-radius: 18px;
            padding: 2rem;
            width: 100%;
            max-width: 400px;
            box-shadow: 0 25px 60px rgba(0, 0, 0, 0.6);
            position: relative;
            color: #f8fafc;
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            animation: authFadeIn 0.2s ease;
        }
        @keyframes authFadeIn {
            from { opacity: 0; transform: translateY(-10px) scale(0.98); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .auth-close {
            position: absolute;
            top: 1rem;
            right: 1rem;
            background: none;
            border: none;
            color: #94a3b8;
            font-size: 1.4rem;
            cursor: pointer;
            line-height: 1;
        }
        .auth-close:hover { color: #fff; }
        .auth-modal h2 {
            margin: 0 0 1.25rem;
            font-size: 1.25rem;
            text-align: center;
        }
        .auth-tabs {
            display: grid;
            grid-template-columns: 1fr 1fr;
            background: rgba(15, 23, 42, 0.65);
            padding: 4px;
            border-radius: 10px;
            margin-bottom: 1.25rem;
        }
        .auth-tab {
            background: none;
            border: none;
            color: #94a3b8;
            padding: 0.55rem;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
        }
        .auth-tab.active {
            background: #334155;
            color: #fff;
        }
        .auth-modal label {
            display: block;
            font-size: 0.85rem;
            color: #cbd5e1;
            margin-bottom: 0.35rem;
        }
        .auth-modal input {
            width: 100%;
            box-sizing: border-box;
            padding: 0.7rem 0.85rem;
            border-radius: 10px;
            border: 1px solid rgba(148, 163, 184, 0.25);
            background: rgba(15, 23, 42, 0.75);
            color: #fff;
            font-size: 0.92rem;
            margin-bottom: 0.9rem;
            outline: none;
        }
        .auth-modal input:focus { border-color: #3b82f6; }
        .auth-submit {
            width: 100%;
            padding: 0.8rem;
            border: none;
            border-radius: 10px;
            background: linear-gradient(135deg, #3b82f6, #6366f1);
            color: #fff;
            font-weight: 600;
            font-size: 0.95rem;
            cursor: pointer;
            margin-top: 0.35rem;
        }
        .auth-submit:disabled { opacity: 0.6; cursor: not-allowed; }
        #authModalMsg {
            margin-top: 0.85rem;
            font-size: 0.85rem;
            text-align: center;
            min-height: 1.1rem;
            color: #fca5a5;
        }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "authModalOverlay";
    overlay.innerHTML = `
        <div class="auth-modal">
            <button type="button" class="auth-close" id="authModalClose" aria-label="Tutup">&times;</button>
            <h2 id="authModalTitle">Masuk ke Akun</h2>
            <div class="auth-tabs">
                <button type="button" class="auth-tab active" id="authTabLogin">Login</button>
                <button type="button" class="auth-tab" id="authTabRegister">Daftar</button>
            </div>
            <form id="authModalForm">
                <label for="authEmail">Email</label>
                <input type="email" id="authEmail" placeholder="nama@email.com" required>
                <label for="authPassword">Password</label>
                <input type="password" id="authPassword" placeholder="Minimal 6 karakter" minlength="6" required>
                <button type="submit" class="auth-submit" id="authSubmitBtn">Masuk</button>
            </form>
            <div id="authModalMsg"></div>
        </div>
    `;
    document.body.appendChild(overlay);

    let mode = "login";
    const tabLogin = document.getElementById("authTabLogin");
    const tabRegister = document.getElementById("authTabRegister");
    const title = document.getElementById("authModalTitle");
    const submitBtn = document.getElementById("authSubmitBtn");
    const msg = document.getElementById("authModalMsg");

    document.getElementById("authModalClose").onclick = () => overlay.classList.remove("show");
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.remove("show");
    });

    tabLogin.onclick = () => {
        mode = "login";
        tabLogin.classList.add("active");
        tabRegister.classList.remove("active");
        title.textContent = "Masuk ke Akun";
        submitBtn.textContent = "Masuk";
        msg.textContent = "";
    };

    tabRegister.onclick = () => {
        mode = "register";
        tabRegister.classList.add("active");
        tabLogin.classList.remove("active");
        title.textContent = "Daftar Akun Baru";
        submitBtn.textContent = `Buat Akun (Gratis ${INITIAL_TOKENS} Token)`;
        msg.textContent = "";
    };

    document.getElementById("authModalForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("authEmail").value.trim();
        const password = document.getElementById("authPassword").value;

        submitBtn.disabled = true;
        msg.style.color = "#cbd5e1";
        msg.textContent = "Memproses...";

        try {
            const cred = mode === "login"
                ? await signInWithEmailAndPassword(auth, email, password)
                : await createUserWithEmailAndPassword(auth, email, password);
            await getOrCreateUserTokens(cred.user);
            overlay.classList.remove("show");
            e.target.reset();
            msg.textContent = "";
        } catch (err) {
            msg.style.color = "#fca5a5";
            msg.textContent = err.message;
        } finally {
            submitBtn.disabled = false;
        }
    });
}

// Fungsi untuk membuka popup dari tombol mana saja
export function openAuthModal() {
    injectAuthModal();
    document.getElementById("authModalOverlay").classList.add("show");
}

// Update tampilan Navbar otomatis di semua halaman
export function bindNavbarAuth(navAuthContainer) {
    injectAuthModal();

    onAuthStateChanged(auth, async (user) => {
        if (!navAuthContainer) return;

        if (user) {
            const tokens = await getOrCreateUserTokens(user);
            navAuthContainer.innerHTML = `
                <span style="background:rgba(59,130,246,0.15);border:1px solid rgba(59,130,246,0.35);color:#93c5fd;padding:0.35rem 0.75rem;border-radius:999px;font-size:0.85rem;font-weight:600;">
                    🪙 <span id="navTokenCount">${tokens}</span> Token
                </span>
                <button id="navLogoutBtn" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.35);color:#fca5a5;padding:0.35rem 0.75rem;border-radius:8px;font-size:0.85rem;cursor:pointer;font-family:inherit;">
                    Logout
                </button>
            `;
            document.getElementById("navLogoutBtn").addEventListener("click", async () => {
                await signOut(auth);
            });
        } else {
            navAuthContainer.innerHTML = `
                <button id="navLoginBtn" type="button" style="background:linear-gradient(135deg,#3b82f6,#6366f1);color:#fff;border:none;padding:0.45rem 1rem;border-radius:8px;font-size:0.88rem;font-weight:600;cursor:pointer;font-family:inherit;">
                    Login / Daftar
                </button>
            `;
            document.getElementById("navLoginBtn").addEventListener("click", openAuthModal);
        }
    });
}
