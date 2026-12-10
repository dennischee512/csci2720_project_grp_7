const mongoose = require("mongoose");

const eventOverrideSchema = new mongoose.Schema(
    {
        importKey: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            maxlength: 200
        },

        status: {
            type: String,
            enum: ["modified", "deleted"],
            required: true
        },

        overrides: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    {
        collection: "event_overrides",
        timestamps: true
    }
);

module.exports = mongoose.model(
    "EventOverride",
    eventOverrideSchema,
    "event_overrides"
);
