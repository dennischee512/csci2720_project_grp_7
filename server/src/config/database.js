const mongoose = require("mongoose");

async function connectToDatabase() {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error(
            "MONGODB_URI is not defined."
        );
    }

    mongoose.connection.on("connected", () => {
        console.log("MongoDB connection established.");
    });

    mongoose.connection.on("disconnected", () => {
        console.warn("MongoDB connection closed.");
    });

    mongoose.connection.on("error", (error) => {
        console.error(
            "MongoDB connection error:",
            error.message
        );
    });

    await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000
    });
}

async function disconnectFromDatabase() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
}

function getDatabaseStatus() {
    const statuses = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting"
    };

    return (
        statuses[mongoose.connection.readyState] ||
        "unknown"
    );
}

module.exports = {
    connectToDatabase,
    disconnectFromDatabase,
    getDatabaseStatus
};