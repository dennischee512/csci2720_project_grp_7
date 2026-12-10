const express = require("express");
const Location = require("../models/location");
const Event = require("../models/event");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/", requireAuth, async (request, response, next) => {
    try {
        const locations = await Location.find().sort({ name: 1 }).lean();
        const counts = await Event.aggregate([
            { $group: { _id: "$locationId", count: { $sum: 1 } } }
        ]);
        const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]));
        response.json({
            locations: locations.map((location) => ({
                ...location,
                eventCount: countMap.get(location._id.toString()) || 0
            }))
        });
    } catch (error) {
        next(error);
    }
});

router.get("/:locationId", requireAuth, async (request, response, next) => {
    try {
        const location = await Location.findById(request.params.locationId).lean();
        if (!location) return response.status(404).json({ message: "Location not found." });
        const events = await Event.find({ locationId: location._id }).sort({ startDate: 1 }).lean();
        response.json({ location, events });
    } catch (error) {
        if (error.name === "CastError") {
            return response.status(404).json({ message: "Location not found." });
        }
        next(error);
    }
});

module.exports = router;
