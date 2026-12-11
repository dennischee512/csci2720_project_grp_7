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
            type: Date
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
            default: "Administrator",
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
        },

        isDeleted: {
            type: Boolean,
            default: false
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
eventSchema.index(
    { importKey: 1 },
    { unique: true, sparse: true }
);
eventSchema.index({ isDeleted: 1, locationId: 1, startDate: 1 });
eventSchema.index({ isDeleted: 1, startDate: 1 });

eventSchema.statics.ensureEventIndexes = async function ensureEventIndexes() {
    const collections = await this.db.db
        .listCollections(
            { name: this.collection.collectionName },
            { nameOnly: true }
        )
        .toArray();

    if (collections.length > 0) {
        const indexes = await this.collection.indexes();
        const nonSparseImportKeyIndexes = indexes.filter(
            (index) =>
                index.key?.importKey === 1 &&
                index.unique &&
                index.sparse !== true
        );

        for (const index of nonSparseImportKeyIndexes) {
            try {
                await this.collection.dropIndex(index.name);
            } catch (error) {
                if (error.code !== 27) {
                    throw error;
                }
            }
        }

        await this.collection.updateMany(
            { isDeleted: { $exists: false } },
            { $set: { isDeleted: false } }
        );
    }

    await this.createIndexes();
};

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
        this.minAge !== null &&
        this.maxAge !== undefined &&
        this.maxAge !== null &&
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
