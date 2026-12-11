const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const MongoStore = require("connect-mongo");

const healthRoutes =
    require("./routes/healthRoutes");
const metadataRoutes =
    require("./routes/metadataRoutes");
const authRoutes = require("./routes/authRoutes");
const favouriteRoutes = require("./routes/favouriteRoutes");
const commentRoutes = require("./routes/commentRoutes");
const locationRoutes = require("./routes/locationRoutes");

const eventRoutes =
    require("./routes/eventRoutes");
const userRoutes = require("./routes/userRoutes");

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

const sessionStore = process.env.NODE_ENV === "test"
    ? new session.MemoryStore()
    : MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: "sessions"
    });

app.use(session({
    name: "sports_activity.sid",
    secret: process.env.SESSION_SECRET || "development-only-session-secret",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 1000 * 60 * 60 * 8
    }
}));

app.locals.sessionStore = sessionStore;

app.get("/api", (request, response) => {
    response.status(200).json({
        message: "Sports Activity Locator API"
    });
});

app.use("/api/health", healthRoutes);
app.use("/api/metadata", metadataRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/favourites", favouriteRoutes);
app.use("/api", commentRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/users", userRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;