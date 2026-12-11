const express = require("express");

const User = require("../models/user");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();
const EDITABLE_FIELDS = new Set([
    "username",
    "role",
    "password"
]);
const USER_ROLES = new Set(["user", "admin"]);
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,50}$/;
const PASSWORD_MIN_LENGTH = 8;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function validateBody(body, response) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        response.status(400).json({
            message: "Request body must be a JSON object."
        });
        return false;
    }

    for (const field of Object.keys(body)) {
        if (!EDITABLE_FIELDS.has(field)) {
            response.status(400).json({
                message: `Unsupported user field "${field}".`
            });
            return false;
        }
    }
    return true;
}

function validateUsername(username, response) {
    if (
        typeof username !== "string" ||
        !USERNAME_PATTERN.test(username.trim())
    ) {
        response.status(400).json({
            message: "Username must be 3-50 characters and contain only letters, numbers, dots, underscores, or hyphens."
        });
        return false;
    }
    return true;
}

function validateRole(role, response) {
    if (typeof role !== "string" || !USER_ROLES.has(role)) {
        response.status(400).json({
            message: 'Role must be either "user" or "admin".'
        });
        return false;
    }
    return true;
}

function validatePassword(password, response) {
    if (
        typeof password !== "string" ||
        password.length < PASSWORD_MIN_LENGTH
    ) {
        response.status(400).json({
            message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`
        });
        return false;
    }
    return true;
}

function isDuplicateUsernameError(error) {
    return error?.code === 11000 &&
        (error.keyPattern?.username || error.keyValue?.username);
}

function sendUserError(error, response, next) {
    if (isDuplicateUsernameError(error)) {
        return response.status(409).json({
            message: "That username is already in use."
        });
    }
    if (error?.name === "ValidationError") {
        return response.status(400).json({
            message: "User data is invalid.",
            details: Object.values(error.errors).map((item) => item.message)
        });
    }
    return next(error);
}

function toPublicUser(user) {
    return {
        _id: user._id,
        username: user.username,
        role: user.role
    };
}

router.use(requireAdmin);

router.get("/", async (request, response, next) => {
    try {
        const users = await User.find()
            .select("_id username role")
            .sort({ username: 1 })
            .lean();
        response.json({ data: users });
    } catch (error) {
        next(error);
    }
});

router.post("/", async (request, response, next) => {
    if (!validateBody(request.body, response)) return;
    const { username, password, role } = request.body;

    if (!validateUsername(username, response)) return;
    if (!validatePassword(password, response)) return;
    if (!validateRole(role, response)) return;

    try {
        const user = new User({
            username: username.trim(),
            role
        });
        user.password = password;
        await user.save();
        response.status(201).json({ data: toPublicUser(user) });
    } catch (error) {
        sendUserError(error, response, next);
    }
});

router.put("/:id", async (request, response, next) => {
    if (!OBJECT_ID_PATTERN.test(request.params.id)) {
        return response.status(400).json({
            message: "User id must be a valid MongoDB ObjectId."
        });
    }
    if (!validateBody(request.body, response)) return;

    const fields = Object.keys(request.body);
    if (fields.length === 0) {
        return response.status(400).json({
            message: "At least one user field must be provided."
        });
    }

    const { username, role, password } = request.body;
    if (Object.hasOwn(request.body, "username") &&
        !validateUsername(username, response)) return;
    if (Object.hasOwn(request.body, "role") &&
        !validateRole(role, response)) return;
    if (Object.hasOwn(request.body, "password") &&
        !validatePassword(password, response)) return;

    try {
        const user = await User.findById(request.params.id);
        if (!user) {
            return response.status(404).json({
                message: "User not found."
            });
        }

        if (Object.hasOwn(request.body, "username")) {
            user.username = username.trim();
        }
        if (Object.hasOwn(request.body, "role")) {
            user.role = role;
        }
        if (Object.hasOwn(request.body, "password")) {
            user.password = password;
        }

        await user.save();
        response.json({ data: toPublicUser(user) });
    } catch (error) {
        sendUserError(error, response, next);
    }
});

router.delete("/:id", async (request, response, next) => {
    if (!OBJECT_ID_PATTERN.test(request.params.id)) {
        return response.status(400).json({
            message: "User id must be a valid MongoDB ObjectId."
        });
    }

    if (request.params.id === request.session.userId) {
        return response.status(403).json({
            message: "You cannot delete the administrator account currently in use."
        });
    }

    try {
        const user = await User.findByIdAndDelete(request.params.id)
            .select("_id username role");
        if (!user) {
            return response.status(404).json({
                message: "User not found."
            });
        }
        response.json({
            message: "User deleted successfully.",
            data: toPublicUser(user)
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
