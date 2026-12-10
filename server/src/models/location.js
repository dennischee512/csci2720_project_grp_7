const mongoose = require("mongoose");

const {
    attachDatasetTimestampHooks
} = require("./metadata");

const locationSchema = new mongoose.Schema(
    {
        sourceId: {
            type: String,
            trim: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            maxlength: 200
        },

        district: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90
        },

        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180
        },

        geo: {
            type: {
                type: String,
                enum: ["Point"],
                required: true
            },

            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator(value) {
                        return (
                            value.length === 2 &&
                            Number.isFinite(value[0]) &&
                            Number.isFinite(value[1]) &&
                            value[0] >= -180 &&
                            value[0] <= 180 &&
                            value[1] >= -90 &&
                            value[1] <= 90
                        );
                    },
                    message:
                        "GeoJSON coordinates must be [longitude, latitude]."
                }
            }
        },

        address: {
            type: String,
            trim: true,
            maxlength: 500
        }
    },
    {
        collection: "locations",
        timestamps: true
    }
);

locationSchema.index(
    { sourceId: 1 },
    { unique: true, sparse: true }
);
locationSchema.index({ district: 1, name: 1 });
locationSchema.index({ geo: "2dsphere" });

attachDatasetTimestampHooks(locationSchema);

module.exports = mongoose.model(
    "Location",
    locationSchema,
    "locations"
);
