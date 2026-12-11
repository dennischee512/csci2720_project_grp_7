const express = require("express");

const Event = require("../models/event");
const Location = require("../models/location");
const { requireAuth } = require("../middleware/auth");
const {
    escapeRegExp,
    getStringQueryValue,
    parseEventSort,
    parseObjectId,
    parsePagination,
    parseNumberQueryValue,
    paginationMetadata,
    sendBadRequest,
    validateQueryKeys
} = require("./apiUtils");

const router = express.Router();
router.use(requireAuth);
const EARTH_RADIUS_KM = 6371.0088;

const LOCATION_QUERY_KEYS = new Set([
    "keyword",
    "district",
    "latitude",
    "longitude",
    "withinKm",
    "sortBy",
    "sortOrder"
]);
const LOCATION_EVENT_QUERY_KEYS = new Set([
    "page",
    "limit",
    "sortBy",
    "sortOrder"
]);
const LOCATION_SORT_FIELDS = new Set([
    "name",
    "distance",
    "eventCount"
]);

function calculateDistanceKm(latitude1, longitude1, latitude2, longitude2) {
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const latitudeDelta =
        toRadians(latitude2 - latitude1);
    const longitudeDelta =
        toRadians(longitude2 - longitude1);
    const haversine = Math.min(1, Math.max(0,
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(toRadians(latitude1)) *
            Math.cos(toRadians(latitude2)) *
            Math.sin(longitudeDelta / 2) ** 2
    ));

    return 2 * EARTH_RADIUS_KM *
        Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function compareId(left, right) {
    return String(left._id).localeCompare(String(right._id));
}

function compareLocationValues(left, right, field, direction) {
    let comparison;
    if (field === "name") {
        comparison = left.name.localeCompare(
            right.name,
            undefined,
            { sensitivity: "base" }
        );
    } else {
        const leftValue = field === "distance"
            ? left.distanceSortValue
            : left[field];
        const rightValue = field === "distance"
            ? right.distanceSortValue
            : right[field];
        comparison = leftValue - rightValue;
    }

    return comparison * direction || compareId(left, right);
}

async function getLocationEventPage(locationId, query, response) {
    const pagination = parsePagination(query, response);
    if (!pagination) {
        return null;
    }

    const sort = parseEventSort(query, response);
    if (!sort) {
        return null;
    }

    const filter = {
        locationId,
        isDeleted: false
    };
    const [totalRecords, events] = await Promise.all([
        Event.countDocuments(filter),
        Event.find(filter)
            .select("-isDeleted")
            .sort({ [sort.field]: sort.direction, _id: 1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean()
    ]);

    return {
        data: events,
        pagination: paginationMetadata(
            pagination.page,
            pagination.limit,
            totalRecords
        )
    };
}

router.get("/", async (request, response, next) => {
    const unknownKey =
        validateQueryKeys(request.query, LOCATION_QUERY_KEYS);
    if (unknownKey) {
        return sendBadRequest(
            response,
            `Unsupported query parameter "${unknownKey}".`
        );
    }

    try {
        const keyword = getStringQueryValue(
            request.query,
            "keyword",
            response
        );
        if (keyword === null) {
            return;
        }

        const district = getStringQueryValue(
            request.query,
            "district",
            response
        );
        if (district === null) {
            return;
        }

        const latitude = parseNumberQueryValue(
            request.query,
            "latitude",
            response
        );
        if (latitude === null) {
            return;
        }

        const longitude = parseNumberQueryValue(
            request.query,
            "longitude",
            response
        );
        if (longitude === null) {
            return;
        }

        const withinKm = parseNumberQueryValue(
            request.query,
            "withinKm",
            response
        );
        if (withinKm === null) {
            return;
        }

        if ((latitude === undefined) !== (longitude === undefined)) {
            return sendBadRequest(
                response,
                '"latitude" and "longitude" must be supplied together.'
            );
        }
        if (
            latitude !== undefined &&
            (latitude < -90 || latitude > 90)
        ) {
            return sendBadRequest(
                response,
                '"latitude" must be between -90 and 90.'
            );
        }
        if (
            longitude !== undefined &&
            (longitude < -180 || longitude > 180)
        ) {
            return sendBadRequest(
                response,
                '"longitude" must be between -180 and 180.'
            );
        }
        if (withinKm !== undefined && withinKm < 0) {
            return sendBadRequest(
                response,
                '"withinKm" must be zero or a positive number.'
            );
        }

        const sortBy = getStringQueryValue(
            request.query,
            "sortBy",
            response
        );
        if (sortBy === null) {
            return;
        }
        const sortOrder = getStringQueryValue(
            request.query,
            "sortOrder",
            response
        );
        if (sortOrder === null) {
            return;
        }
        const selectedSort = sortBy || "name";
        const selectedOrder = sortOrder || "asc";

        if (!LOCATION_SORT_FIELDS.has(selectedSort)) {
            return sendBadRequest(
                response,
                '"sortBy" must be one of: name, distance, eventCount.'
            );
        }
        if (
            selectedOrder !== "asc" &&
            selectedOrder !== "desc"
        ) {
            return sendBadRequest(
                response,
                '"sortOrder" must be "asc" or "desc".'
            );
        }
        if (
            selectedSort === "distance" &&
            latitude === undefined
        ) {
            return sendBadRequest(
                response,
                'Sorting by "distance" requires "latitude" and "longitude".'
            );
        }
        if (
            withinKm !== undefined &&
            latitude === undefined
        ) {
            return sendBadRequest(
                response,
                'Filtering by "withinKm" requires "latitude" and "longitude".'
            );
        }

        const locationFilter = {};
        if (keyword) {
            locationFilter.name = {
                $regex: escapeRegExp(keyword),
                $options: "i"
            };
        }
        if (district) {
            locationFilter.district = {
                $regex: `^${escapeRegExp(district)}$`,
                $options: "i"
            };
        }

        const locations = await Location.find(locationFilter).lean();
        const eventCounts = locations.length
            ? await Event.aggregate([
                {
                    $match: {
                        isDeleted: false,
                        locationId: {
                            $in: locations.map((location) => location._id)
                        }
                    }
                },
                {
                    $group: {
                        _id: "$locationId",
                        eventCount: { $sum: 1 }
                    }
                }
            ])
            : [];
        const eventCountByLocation = new Map(
            eventCounts.map((entry) => [
                String(entry._id),
                entry.eventCount
            ])
        );
        const data = locations
            .map((location) => {
                const eventCount =
                    eventCountByLocation.get(String(location._id)) || 0;
                const distanceKm = latitude === undefined
                    ? undefined
                    : calculateDistanceKm(
                        latitude,
                        longitude,
                        location.latitude,
                        location.longitude
                    );

                if (
                    withinKm !== undefined &&
                    distanceKm > withinKm
                ) {
                    return null;
                }

                return {
                    ...location,
                    eventCount,
                    ...(distanceKm === undefined
                        ? {}
                        : {
                            distanceSortValue: distanceKm,
                            distanceKm: Number(distanceKm.toFixed(3))
                        })
                };
            })
            .filter(Boolean);

        const direction = selectedOrder === "asc" ? 1 : -1;
        data.sort((left, right) =>
            compareLocationValues(
                left,
                right,
                selectedSort,
                direction
            )
        );

        const responseData = data.map((location) => {
            const {
                distanceSortValue,
                ...publicLocation
            } = location;

            return publicLocation;
        });

        return response.status(200).json({
            data: responseData,
            locations: responseData
        });
    } catch (error) {
        return next(error);
    }
});

router.get("/options", async (request, response, next) => {
    try {
        const locations = await Location.find({})
            .select("_id name")
            .sort({ name: 1, _id: 1 })
            .lean();

        return response.status(200).json({ data: locations });
    } catch (error) {
        return next(error);
    }
});

router.get("/:id/events", async (request, response, next) => {
    const unknownKey =
        validateQueryKeys(
            request.query,
            LOCATION_EVENT_QUERY_KEYS
        );
    if (unknownKey) {
        return sendBadRequest(
            response,
            `Unsupported query parameter "${unknownKey}".`
        );
    }

    const locationId = parseObjectId(
        request.params.id,
        "Location id",
        response
    );
    if (!locationId) {
        return;
    }

    try {
        const result = await getLocationEventPage(
            locationId,
            request.query,
            response
        );
        if (!result) {
            return;
        }

        const locationExists =
            await Location.exists({ _id: locationId });
        if (!locationExists) {
            return response.status(404).json({
                message: "Location not found."
            });
        }

        return response.status(200).json(result);
    } catch (error) {
        return next(error);
    }
});

router.get("/:id", async (request, response, next) => {
    const locationId = parseObjectId(
        request.params.id,
        "Location id",
        response
    );
    if (!locationId) {
        return;
    }

    try {
        const [location, events] = await Promise.all([
            Location.findById(locationId).lean(),
            Event.find({
                locationId,
                isDeleted: false
            })
                .select("-isDeleted")
                .sort({ startDate: 1 })
                .lean()
        ]);

        if (!location) {
            return response.status(404).json({
                message: "Location not found."
            });
        }

        const locationData = {
            ...location,
            eventCount: events.length
        };

        return response.status(200).json({
            data: locationData,
            location: locationData,
            events
        });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
