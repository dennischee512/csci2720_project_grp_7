const mongoose = require("mongoose");

const favouriteSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        locationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Location",
            required: true
        }
    },
    {
        collection: "favourites",
        timestamps: {
            createdAt: true,
            updatedAt: false
        }
    }
);

favouriteSchema.index(
    { userId: 1, locationId: 1 },
    { unique: true }
);
favouriteSchema.index({ locationId: 1 });

module.exports = mongoose.model(
    "Favourite",
    favouriteSchema,
    "favourites"
);
