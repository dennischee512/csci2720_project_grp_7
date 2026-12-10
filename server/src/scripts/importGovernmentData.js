require("dotenv").config();

const mongoose = require("mongoose");

const {
    connectToDatabase,
    disconnectFromDatabase
} = require("../config/database");
const Comment = require("../models/comment");
const Event = require("../models/event");
const Favourite = require("../models/favourite");
const Location = require("../models/location");
const Metadata = require("../models/metadata");
const User = require("../models/user");
const {
    readGovernmentData
} = require("./preprocessGovernmentData");

const MODELS = [
    Location,
    Event,
    User,
    Comment,
    Favourite,
    Metadata
];

async function validatePreparedDocuments(dataset) {
    await Promise.all(
        dataset.locations.map((location) =>
            new Location(location).validate()
        )
    );

    const placeholderLocationId =
        new mongoose.Types.ObjectId();

    await Promise.all(
        dataset.events.map((event) => {
            const {
                locationSourceId,
                ...eventDocument
            } = event;

            return new Event({
                ...eventDocument,
                locationId: placeholderLocationId
            }).validate();
        })
    );
}

async function importGovernmentData(options = {}) {
    const dataset = readGovernmentData(options);

    await validatePreparedDocuments(dataset);
    await connectToDatabase();

    try {
        await Promise.all(
            MODELS.map((model) => model.createIndexes())
        );

        await Location.bulkWrite(
            dataset.locations.map((location) => ({
                updateOne: {
                    filter: { sourceId: location.sourceId },
                    update: { $set: location },
                    upsert: true
                }
            })),
            { ordered: true }
        );

        const importedLocations = await Location.find({
            sourceId: {
                $in: dataset.locations.map(
                    (location) => location.sourceId
                )
            }
        })
            .select("_id sourceId")
            .lean();

        const locationIds = new Map(
            importedLocations.map((location) => [
                location.sourceId,
                location._id
            ])
        );

        const eventOperations = dataset.events.map((event) => {
            const locationId = locationIds.get(
                event.locationSourceId
            );

            if (!locationId) {
                throw new Error(
                    `Imported location not found for event ${event.importKey}.`
                );
            }

            const {
                locationSourceId,
                ...eventDocument
            } = event;

            return {
                updateOne: {
                    filter: { importKey: event.importKey },
                    update: {
                        $set: {
                            ...eventDocument,
                            locationId
                        }
                    },
                    upsert: true
                }
            };
        });

        await Event.bulkWrite(eventOperations, {
            ordered: true
        });

        await Metadata.touchDatasetUpdatedAt({
            source: "government-import"
        });

        return {
            locations: dataset.locations.length,
            events: dataset.events.length,
            venuesWithAtLeastThreeEvents:
                dataset.locations.length
        };
    } finally {
        await disconnectFromDatabase();
    }
}

if (require.main === module) {
    importGovernmentData()
        .then((result) => {
            console.log(
                "Government dataset import completed:",
                JSON.stringify(result)
            );
        })
        .catch((error) => {
            console.error(
                "Government dataset import failed:",
                error
            );
            process.exitCode = 1;
        });
}

module.exports = {
    importGovernmentData,
    validatePreparedDocuments
};
