const mongoose = require("mongoose");

const DATASET_KEY = "lcsd-recreation-programmes";

const metadataSchema = new mongoose.Schema(
    {
        datasetKey: {
            type: String,
            required: true,
            unique: true,
            default: DATASET_KEY
        },

        lastUpdatedAt: {
            type: Date,
            required: true,
            default: Date.now
        },

        lastChangeSource: {
            type: String,
            required: true,
            enum: ["government-import", "application"],
            default: "government-import"
        }
    },
    {
        collection: "metadata",
        timestamps: true
    }
);

metadataSchema.statics.touchDatasetUpdatedAt = function touchDatasetUpdatedAt(
    { source = "application" } = {}
) {
    return this.findOneAndUpdate(
        { datasetKey: DATASET_KEY },
        {
            $set: {
                lastUpdatedAt: new Date(),
                lastChangeSource: source
            }
        },
        {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true
        }
    );
};

function attachDatasetTimestampHooks(schema) {
    const touch = () =>
        mongoose.model("Metadata").touchDatasetUpdatedAt({
            source: "application"
        });

    schema.post("save", touch);

    schema.post("insertMany", async function touchAfterInsertMany(docs) {
        if (docs.length > 0) {
            await touch();
        }
    });

    for (const operation of [
        "updateOne",
        "updateMany",
        "replaceOne",
        "deleteOne",
        "deleteMany"
    ]) {
        schema.post(operation, async function touchAfterWrite(result) {
            const changedCount =
                result?.modifiedCount ??
                result?.deletedCount ??
                result?.upsertedCount ??
                result?.nModified ??
                result?.n ??
                0;

            if (changedCount > 0) {
                await touch();
            }
        });
    }

    for (const operation of [
        "findOneAndUpdate",
        "findOneAndReplace"
    ]) {
        schema.post(operation, async function touchAfterFindAndWrite(result) {
            if (result || this.getOptions().upsert) {
                await touch();
            }
        });
    }

    schema.post(
        "findOneAndDelete",
        async function touchAfterFindAndDelete(result) {
            if (result) {
                await touch();
            }
        }
    );
}

const Metadata = mongoose.model(
    "Metadata",
    metadataSchema,
    "metadata"
);

module.exports = Metadata;
module.exports.attachDatasetTimestampHooks =
    attachDatasetTimestampHooks;
