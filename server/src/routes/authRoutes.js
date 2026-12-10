const express = require("express");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcrypt");
const User = require("../models/user");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Please try again later."
    }
});

router.post("/login", loginLimiter, async (request, response, next) => {
    try {
        const username = String(request.body.username || "").trim().toLowerCase();
        const password = String(request.body.password || "");
        if (!username || !password) {
            return response.status(400).json({
                message: "Username and password are required."
            });
        }

        const user = await User.findOne({ username }).select("+passwordHash");
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return response.status(401).json({
                message: "Invalid username or password."
            });
        }

        request.session.regenerate((regenerateError) => {
            if (regenerateError) return next(regenerateError);
            request.session.userId = user._id.toString();
            request.session.username = user.username;
            request.session.role = user.role;
            request.session.save((saveError) => {
                if (saveError) return next(saveError);
                response.json({
                    user: {
                        id: user._id,
                        username: user.username,
                        role: user.role
                    }
                });
            });
        });
    } catch (error) {
        next(error);
    }
});

router.post("/logout", requireAuth, (request, response, next) => {
    request.session.destroy((error) => {
        if (error) return next(error);
        response.clearCookie("sports_activity.sid");
        response.json({ message: "Logged out successfully." });
    });
});

router.get("/me", requireAuth, async (request, response, next) => {
    try {
        const user = await User.findById(request.session.userId).select("_id username role");
        if (!user) {
            return request.session.destroy(() => {
                response.status(401).json({ message: "Session is no longer valid." });
            });
        }
        response.json({
            user: {
                id: user._id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
