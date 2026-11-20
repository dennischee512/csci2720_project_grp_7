const express = require("express");

const router = express.Router();

router.get("/", (request, response) => {
    response.status(200).json({
        status: "ok",
        service: "sports-activity-locator-api",
        timestamp: new Date().toISOString()
    });
});

module.exports = router;