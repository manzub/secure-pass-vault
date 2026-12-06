"use strict";

async function requireMatchingSession(request, reply) {
    const expectedSessionId =
        request.headers["x-auth-session-id"];

    const currentSessionId =
        request.session?.authSessionId;

    if (typeof expectedSessionId !== "string" || !expectedSessionId) {
        return reply.code(400).send({
            code: "SESSION_ID_REQUIRED",
            message: "Authentication session ID is required."
        });
    }

    if (!currentSessionId ||expectedSessionId !== currentSessionId) {
        return reply.code(409).send({
            code: "SESSION_MISMATCH",
            message: "Your authentication session has changed."
        });
    }
}

module.exports = requireMatchingSession;