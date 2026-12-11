const express = require("express");
const mongoose = require("mongoose");
const Comment = require("../models/comment");
const Location = require("../models/location");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/locations/:locationId/comments", requireAuth, async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.locationId)) {
            return response.status(400).json({
                message: "Location id must be a valid MongoDB ObjectId."
            });
        }
        const comments = await Comment.find({ locationId: request.params.locationId })
            .populate("userId", "username")
            .sort({ createdAt: -1 })
            .lean();
        response.json({
            comments: comments.map((comment) => ({
                id: comment._id,
                content: comment.content,
                username: comment.userId?.username || "Deleted user",
                createdAt: comment.createdAt
            }))
        });
    } catch (error) {
        next(error);
    }
});

router.post("/locations/:locationId/comments", requireAuth, async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.locationId)) {
            return response.status(400).json({
                message: "Location id must be a valid MongoDB ObjectId."
            });
        }
        const content = String(request.body.content || "").trim();
        if (!content) return response.status(400).json({ message: "Comment text is required." });
        if (content.length > 2000) return response.status(400).json({ message: "Comments must be 2000 characters or fewer." });

        const location = await Location.findById(request.params.locationId).select("_id");
        if (!location) return response.status(404).json({ message: "Location not found." });

        const comment = await Comment.create({
            userId: request.session.userId,
            locationId: location._id,
            content
        });
        await comment.populate("userId", "username");
        response.status(201).json({
            comment: {
                id: comment._id,
                content: comment.content,
                username: comment.userId.username,
                createdAt: comment.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
