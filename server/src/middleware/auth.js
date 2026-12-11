const User = require("../models/user");

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function rejectInvalidSession(request, response, next) {
    request.session.destroy((error) => {
        if (error) return next(error);
        response.clearCookie("sports_activity.sid");
        response.status(401).json({
            message: "Session is no longer valid. Please log in again."
        });
    });
}

function authenticate(request, response, next, adminOnly) {
    if (!request.session || !request.session.userId) {
        return response.status(401).json({
            message: "Please log in to continue."
        });
    }

    if (!OBJECT_ID_PATTERN.test(request.session.userId)) {
        return rejectInvalidSession(request, response, next);
    }

    User.findById(request.session.userId)
        .select("_id username role")
        .then((user) => {
            if (!user) {
                return rejectInvalidSession(request, response, next);
            }

            request.authUser = user;
            request.session.username = user.username;
            request.session.role = user.role;

            if (adminOnly && user.role !== "admin") {
                return response.status(403).json({
                    message: "Administrator access is required."
                });
            }

            next();
        })
        .catch(next);
}

function requireAuth(request, response, next) {
    authenticate(request, response, next, false);
}

function requireAdmin(request, response, next) {
    authenticate(request, response, next, true);
}

module.exports = {
    requireAuth,
    requireAdmin
};
