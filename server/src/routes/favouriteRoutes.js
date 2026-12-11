const express = require("express");
const mongoose = require("mongoose");
const Favourite = require("../models/favourite");
const Location = require("../models/location");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/", requireAuth, async (request, response, next) => {
    try {
        const favourites = await Favourite.find({ userId: request.session.userId })
            .populate("locationId")
            .sort({ createdAt: -1 });
        response.json({
            favourites: favourites
                .map((item) => item.locationId)
                .filter(Boolean)
        });
    } catch (error) {
        next(error);
    }
});

router.post("/:locationId", requireAuth, async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.locationId)) {
            return response.status(400).json({
                message: "Location id must be a valid MongoDB ObjectId."
            });
        }
        const location = await Location.findById(request.params.locationId).select("_id");
        if (!location) return response.status(404).json({ message: "Location not found." });
        await Favourite.findOneAndUpdate(
            { userId: request.session.userId, locationId: location._id },
            { $setOnInsert: { userId: request.session.userId, locationId: location._id } },
            { upsert: true, new: true }
        );
        response.status(201).json({ favourite: true });
    } catch (error) {
        next(error);
    }
});

router.delete("/:locationId", requireAuth, async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.locationId)) {
            return response.status(400).json({
                message: "Location id must be a valid MongoDB ObjectId."
            });
        }
        await Favourite.findOneAndDelete({
            userId: request.session.userId,
            locationId: request.params.locationId
        });
        response.json({ favourite: false });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
