const mongoose = require("mongoose");

const {
    attachDatasetTimestampHooks
} = require("./metadata");

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const eventSchema = new mongoose.Schema(
    {
        sourceId: {
            type: String,
            trim: true
        },

        importKey: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            maxlength: 200
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        locationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Location",
            required: true,
            index: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        days: {
            type: String,
            trim: true,
            maxlength: 200
        },

        startTime: {
            type: String,
            required: true,
            match: TIME_PATTERN
        },

        endTime: {
            type: String,
            required: true,
            match: TIME_PATTERN
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 5000
        },

        provider: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        activityType: {
            type: String,
            trim: true,
            maxlength: 200
        },

        targetGroup: {
            type: String,
            trim: true,
            maxlength: 200
        },

        minAge: {
            type: Number,
            min: 0
        },

        maxAge: {
            type: Number,
            min: 0
        },

        fee: {
            type: Number,
            min: 0
        },

        enrolmentMethod: {
            type: String,
            trim: true,
            maxlength: 100
        },

        sourceUrl: {
            type: String,
            trim: true,
            maxlength: 1000
        }
    },
    {
        collection: "events",
        timestamps: true
    }
);

eventSchema.index(
    { sourceId: 1 },
    { unique: true, sparse: true }
);
eventSchema.index({ locationId: 1, startDate: 1 });
eventSchema.index({ startDate: 1 });

eventSchema.pre("validate", function validateDateRange() {
    if (
        this.startDate &&
        this.endDate &&
        this.endDate < this.startDate
    ) {
        this.invalidate(
            "endDate",
            "Event endDate must be on or after startDate."
        );
    }

    if (
        this.minAge !== undefined &&
        this.maxAge !== undefined &&
        this.maxAge < this.minAge
    ) {
        this.invalidate(
            "maxAge",
            "Event maxAge must be greater than or equal to minAge."
        );
    }
});

attachDatasetTimestampHooks(eventSchema);

module.exports = mongoose.model(
    "Event",
    eventSchema,
    "events"
);
