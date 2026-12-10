const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

const BCRYPT_HASH_PATTERN =
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const BCRYPT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
            minlength: 3,
            maxlength: 50
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
            match: BCRYPT_HASH_PATTERN
        },

        role: {
            type: String,
            required: true,
            enum: ["user", "admin"],
            default: "user"
        }
    },
    {
        collection: "users",
        timestamps: true
    }
);

userSchema.virtual("password").set(function setPassword(password) {
    this._passwordToHash = password;
});

userSchema.pre("validate", async function hashPassword() {
    if (this._passwordToHash === undefined) {
        return;
    }

    if (
        typeof this._passwordToHash !== "string" ||
        this._passwordToHash.length === 0
    ) {
        this.invalidate(
            "password",
            "Password must be a non-empty string."
        );
        delete this._passwordToHash;
        return;
    }

    this.passwordHash = await bcrypt.hash(
        this._passwordToHash,
        BCRYPT_ROUNDS
    );
    delete this._passwordToHash;
});

module.exports = mongoose.model(
    "User",
    userSchema,
    "users"
);
