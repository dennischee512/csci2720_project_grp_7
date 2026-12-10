require("dotenv").config();

const app = require("./app");
const Event = require("./models/event");

const {
    connectToDatabase,
    disconnectFromDatabase
} = require("./config/database");
const User = require("./models/user");

const port =
    Number.parseInt(process.env.PORT, 10) ||
    5000;

let server;

async function startServer() {
    try {
        await connectToDatabase();
        await Event.ensureEventIndexes();

        for (const account of [
            { username: "user", password: "user123", role: "user" },
            { username: "admin", password: "admin123", role: "admin" }
        ]) {
            if (!(await User.exists({ username: account.username }))) {
                const user = new User({
                    username: account.username,
                    role: account.role
                });
                user.password = account.password;
                await user.save();
            }
        }

        server = app.listen(port, () => {
            console.log(
                `API server listening on port ${port}`
            );
        });
    } catch (error) {
        console.error(
            "API server failed to start:",
            error.message
        );

        process.exit(1);
    }
}

async function shutdown(signal) {
    console.log(
        `${signal} received. Closing services.`
    );

    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });
    }

    if (typeof app.locals.sessionStore.close === "function") {
        await app.locals.sessionStore.close();
    }
    await disconnectFromDatabase();

    console.log("Services closed.");
    process.exit(0);
}

process.on("SIGINT", () => {
    shutdown("SIGINT").catch((error) => {
        console.error(error);
        process.exit(1);
    });
});

process.on("SIGTERM", () => {
    shutdown("SIGTERM").catch((error) => {
        console.error(error);
        process.exit(1);
    });
});

startServer();