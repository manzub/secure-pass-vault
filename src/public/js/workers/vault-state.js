"use strict";

(function (root) {
    function createVaultState() {
        let vaultKey = null;
        let vaultOwnerId = null;
        let vaultAuthSessionId = null;
        let operationGeneration = 0;

        function clearVaultState() {
            operationGeneration++;

            vaultKey = null;
            vaultOwnerId = null;
            vaultAuthSessionId = null;
        }

        return {
            getGeneration() {
                return operationGeneration;
            },

            getAuthSessionId() {
                return vaultAuthSessionId;
            },

            isCurrent(generation) {
                return generation === operationGeneration;
            },

            isUnlocked() {
                return (
                    vaultKey !== null &&
                    vaultOwnerId !== null &&
                    vaultAuthSessionId !== null
                );
            },

            getKey() {
                return vaultKey;
            },

            getOwnerId() {
                return vaultOwnerId;
            },

            unlock(key, ownerId, authSessionId, expectedGeneration) {
                if (expectedGeneration !== operationGeneration) {
                    throw new Error("Stale vault operation");
                }

                if (
                    !key ||
                    typeof ownerId !== "string" ||
                    !ownerId ||
                    typeof authSessionId !== "string" ||
                    !authSessionId
                ) {
                    throw new Error("Invalid vault state");
                }

                vaultKey = key;
                vaultOwnerId = ownerId;
                vaultAuthSessionId = authSessionId;
            },

            lock() {
                clearVaultState();
            },

            lockIfCurrent(expectedGeneration) {
                if (expectedGeneration !== operationGeneration) {
                    return false;
                }

                clearVaultState();

                return true;
            }
        };
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = createVaultState;
    } else {
        root.createVaultState = createVaultState;
    }
})(globalThis);