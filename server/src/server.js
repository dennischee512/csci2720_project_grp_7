require("dotenv").config();

const app = require("./app");

const port =
    Number.parseInt(process.env.PORT, 10) ||
    5000;

const server = app.listen(port, () => {
    console.log(
        `API server listening on port ${port}`
    );
});

function shutdown(signal) {
    console.log(
        `${signal} received. Closing API server.`
    );

    server.close((error) => {
        if (error) {
            console.error(
                "Error while closing API server:",
                error
            );

            process.exit(1);
        }

        console.log("API server closed.");
        process.exit(0);
    });
}

process.on("SIGINT", () => {
    shutdown("SIGINT");
});

process.on("SIGTERM", () => {
    shutdown("SIGTERM");
});