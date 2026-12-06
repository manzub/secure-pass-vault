
(function () {
    "use strict";

    let worker = null;
    let nextRequestId = 0;

    const pendingRequests = new Map();

    function connect() {
        if (worker) return worker;

        worker = new SharedWorker(
            "/public/js/workers/vault-worker.js",
            { name: "digital-vault" }
        );

        worker.port.onmessage = function (event) {
            const response = event.data ?? {};

            // Unsolicited notification from the SharedWorker
            if (response.type === "VAULT_AUTO_LOCKED") {
                window.dispatchEvent(
                    new CustomEvent("vault:locked")
                );

                window.VaultShell.showView("unlock");

                return;
            }

            // Normal request/response handling
            const pending = pendingRequests.get(response.requestId);

            if (!pending) return;

            clearTimeout(pending.timeout);
            pendingRequests.delete(response.requestId);

            pending.resolve(response);
        };

        worker.port.start();

        return worker;
    }

    async function send(type, data = {}) {
        const session = window.AuthSession.get();

        connect();

        return new Promise((resolve, reject) => {
            const requestId = ++nextRequestId;

            const timeout = setTimeout(() => {
                pendingRequests.delete(requestId);
                reject(new Error("Worker request timed out"));
            }, 30000);

            pendingRequests.set(requestId, {
                resolve,
                reject,
                timeout
            });

            try {
                worker.port.postMessage({
                    ...data,
                    type,
                    requestId,
                    session: {
                        userId: session.userId,
                        authSessionId: session.authSessionId
                    }
                });
            } catch (error) {
                clearTimeout(timeout);
                pendingRequests.delete(requestId);
                reject(error);
            }
        });
    }

    window.VaultWorkerClient = {
        connect,
        send
    };
})();
