function requireAuth(request, response, next) {
    if (!request.session || !request.session.userId) {
        return response.status(401).json({
            message: "Please log in to continue."
        });
    }
    next();
}

function requireAdmin(request, response, next) {
    if (!request.session || !request.session.userId) {
        return response.status(401).json({
            message: "Please log in to continue."
        });
    }
    if (request.session.role !== "admin") {
        return response.status(403).json({
            message: "Administrator access is required."
        });
    }
    next();
}

module.exports = {
    requireAuth,
    requireAdmin
};
