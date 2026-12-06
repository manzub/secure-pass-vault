(function () {
    "use strict";

    let sessionExpired = false;
    let authSession = null;
    let initializationPromise = null;

    function expireSession() {
        if (sessionExpired) return;

        sessionExpired = true;
        authSession = null;

        window.dispatchEvent(
            new CustomEvent("auth:session-expired")
        );
    }

    async function authFetch(url, options = {}) {
        if (sessionExpired) {
            throw new Error("Session expired. Please log in again.");
        }

        const response = await fetch(url, options);

        if (response.status === 401) {
            expireSession();
            throw new Error("Session expired. Please log in again.");
        }

        if (sessionExpired) {
            throw new Error("Session expired. Please log in again.");
        }

        return response;
    }

    async function initializeSession() {
        if (sessionExpired) {
            throw new Error("Session expired.");
        }

        if (authSession) return authSession;

        if (initializationPromise) {
            return initializationPromise;
        }

        initializationPromise = (async () => {
            const response = await authFetch("/api/auth/session", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error("Unable to establish session identity.");
            }

            const session = await response.json();

            if (sessionExpired) {
                throw new Error("Session expired.");
            }

            if (
                typeof session.userId !== "string" ||
                !session.userId ||
                typeof session.authSessionId !== "string" ||
                !session.authSessionId
            ) {
                throw new Error("Invalid authentication session.");
            }

            authSession = Object.freeze({
                userId: session.userId,
                authSessionId: session.authSessionId
            });

            return authSession;
        })();

        try {
            return await initializationPromise;
        } finally {
            initializationPromise = null;
        }
    }

    function getSession() {
        if (sessionExpired) {
            throw new Error("Session expired.");
        }

        if (!authSession) {
            throw new Error("Authentication session not initialized.");
        }

        return authSession;
    }

    window.AuthFetch = authFetch;
    window.AuthSession = {
        initialize: initializeSession,
        get: getSession,
        expire: expireSession
    };
})();