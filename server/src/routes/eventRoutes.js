const express = require("express");

const Event = require("../models/event");
const {
    escapeRegExp,
    getStringQueryValue,
    parseDateQueryValue,
    parseEventSort,
    parseObjectId,
    parsePagination,
    paginationMetadata,
    sendBadRequest,
    validateQueryKeys
} = require("./apiUtils");

const router = express.Router();
const EVENT_QUERY_KEYS = new Set([
    "keyword",
    "locationId",
    "activityType",
    "startDate",
    "endDate",
    "page",
    "limit",
    "sortBy",
    "sortOrder"
]);

function buildEventFilter({
    keyword,
    locationId,
    activityType,
    startDate,
    endDate
}) {
    const filter = { isDeleted: false };

    if (locationId) {
        filter.locationId = locationId;
    }
    if (activityType) {
        filter.activityType = {
            $regex: `^${escapeRegExp(activityType)}$`,
            $options: "i"
        };
    }
    if (keyword) {
        const keywordPattern = {
            $regex: escapeRegExp(keyword),
            $options: "i"
        };
        filter.$or = [
            { title: keywordPattern },
            { description: keywordPattern },
            { provider: keywordPattern },
            { activityType: keywordPattern }
        ];
    }
    if (startDate || endDate) {
        filter.startDate = {};
        if (startDate) {
            filter.startDate.$gte = startDate;
        }
        if (endDate) {
            filter.startDate.$lte = endDate;
        }
    }

    return filter;
}

router.get("/", async (request, response, next) => {
    const unknownKey =
        validateQueryKeys(request.query, EVENT_QUERY_KEYS);
    if (unknownKey) {
        return sendBadRequest(
            response,
            `Unsupported query parameter "${unknownKey}".`
        );
    }

    try {
        const pagination = parsePagination(
            request.query,
            response
        );
        if (!pagination) {
            return;
        }

        const sort = parseEventSort(request.query, response);
        if (!sort) {
            return;
        }

        const keyword = getStringQueryValue(
            request.query,
            "keyword",
            response
        );
        if (keyword === null) {
            return;
        }
        if (keyword && keyword.length > 200) {
            return sendBadRequest(
                response,
                '"keyword" cannot exceed 200 characters.'
            );
        }

        const activityType = getStringQueryValue(
            request.query,
            "activityType",
            response
        );
        if (activityType === null) {
            return;
        }

        const rawLocationId = getStringQueryValue(
            request.query,
            "locationId",
            response
        );
        if (rawLocationId === null) {
            return;
        }
        const locationId = rawLocationId === undefined
            ? undefined
            : parseObjectId(rawLocationId, "locationId", response);
        if (rawLocationId !== undefined && !locationId) {
            return;
        }

        const startDate = parseDateQueryValue(
            request.query,
            "startDate",
            response
        );
        if (startDate === null) {
            return;
        }
        const endDate = parseDateQueryValue(
            request.query,
            "endDate",
            response
        );
        if (endDate === null) {
            return;
        }
        if (
            startDate &&
            endDate &&
            startDate > endDate
        ) {
            return sendBadRequest(
                response,
                '"startDate" must be on or before "endDate".'
            );
        }

        const filter = buildEventFilter({
            keyword,
            locationId,
            activityType,
            startDate,
            endDate
        });
        const [totalRecords, events] = await Promise.all([
            Event.countDocuments(filter),
            Event.find(filter)
                .select("-isDeleted")
                .sort({ [sort.field]: sort.direction, _id: 1 })
                .skip(pagination.skip)
                .limit(pagination.limit)
                .populate({
                    path: "locationId",
                    select: "name district address latitude longitude"
                })
                .lean()
        ]);

        return response.status(200).json({
            data: events,
            pagination: paginationMetadata(
                pagination.page,
                pagination.limit,
                totalRecords
            )
        });
    } catch (error) {
        return next(error);
    }
});

router.get("/:id", async (request, response, next) => {
    const eventId = parseObjectId(
        request.params.id,
        "Event id",
        response
    );
    if (!eventId) {
        return;
    }

    try {
        const event = await Event.findOne({
            _id: eventId,
            isDeleted: false
        })
            .select("-isDeleted")
            .populate({
                path: "locationId",
                select: "name district address latitude longitude"
            })
            .lean();

        if (!event) {
            return response.status(404).json({
                message: "Event not found."
            });
        }

        return response.status(200).json({ data: event });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
