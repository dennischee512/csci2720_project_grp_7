require("dotenv").config();

const { connectToDatabase, disconnectFromDatabase } = require("../config/database");
const User = require("../models/user");

async function seedAccounts() {
    await connectToDatabase();
    try {
        const accounts = [
            { username: "user", password: "user123", role: "user" },
            { username: "admin", password: "admin123", role: "admin" }
        ];
        for (const account of accounts) {
            const existing = await User.findOne({ username: account.username });
            if (!existing) {
                const user = new User({
                    username: account.username,
                    role: account.role
                });
                user.password = account.password;
                await user.save();
            }
        }
        console.log("Demo user and admin accounts are ready.");
    } finally {
        await disconnectFromDatabase();
    }
}

if (require.main === module) {
    seedAccounts().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
}

module.exports = { seedAccounts };
