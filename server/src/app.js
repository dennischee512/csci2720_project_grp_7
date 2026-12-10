const cors = require("cors");
const express = require("express");
const helmet = require("helmet");

const healthRoutes =
    require("./routes/healthRoutes");

const locationRoutes =
    require("./routes/locationRoutes");

const eventRoutes =
    require("./routes/eventRoutes");

const notFound =
    require("./middleware/notFound");

const errorHandler =
    require("./middleware/errorHandler");

const app = express();

const clientOrigin =
    process.env.CLIENT_ORIGIN ||
    "http://localhost:5173";

app.disable("x-powered-by");

app.use(helmet());

app.use(
    cors({
        origin: clientOrigin,
        credentials: true
    })
);

app.use(express.json({ limit: "1mb" }));

app.use(
    express.urlencoded({
        extended: false,
        limit: "1mb"
    })
);

app.get("/api", (request, response) => {
    response.status(200).json({
        message: "Sports Activity Locator API"
    });
});

app.use("/api/health", healthRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/events", eventRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;