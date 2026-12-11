const express = require("express");

const Metadata = require("../models/metadata");

const router = express.Router();

router.get("/", async (request, response, next) => {
    try {
        const metadata = await Metadata.findOne({
            datasetKey: "lcsd-recreation-programmes"
        })
            .select("lastUpdatedAt -_id")
            .lean();

        response.status(200).json({
            lastUpdatedAt: metadata?.lastUpdatedAt ?? null
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
