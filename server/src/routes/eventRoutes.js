const express = require("express");

const Event = require("../models/event");
const EventOverride = require("../models/eventOverride");
const Location = require("../models/location");
const { requireAdmin } = require("../middleware/auth");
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
const EDITABLE_EVENT_FIELDS = new Set([
    "title",
    "description",
    "locationId",
    "startDate",
    "startTime",
    "endDate",
    "endTime",
    "activityType",
    "targetGroup",
    "minAge",
    "maxAge",
    "fee",
    "enrolmentMethod"
]);
const REQUIRED_EVENT_FIELDS = [
    "title",
    "description",
    "locationId",
    "startDate",
    "startTime"
];
const NULLABLE_EVENT_FIELDS = new Set([
    "endDate",
    "endTime",
    "activityType",
    "targetGroup",
    "minAge",
    "maxAge",
    "fee",
    "enrolmentMethod"
]);
const REQUIRED_STRING_FIELDS = new Set([
    "title",
    "description",
    "startTime"
]);
const STRING_EVENT_FIELDS = new Set([
    "title",
    "description",
    "startTime",
    "endTime",
    "activityType",
    "targetGroup",
    "enrolmentMethod"
]);
const NUMERIC_EVENT_FIELDS = new Set([
    "minAge",
    "maxAge",
    "fee"
]);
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

function validateEventBody(body, response, { partial = false } = {}) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        sendBadRequest(response, "Request body must be a JSON object.");
        return null;
    }

    const fields = Object.keys(body);
    for (const field of fields) {
        if (
            [
                "_id",
                "importKey",
                "sourceId",
                "sourceUrl",
                "provider",
                "days",
                "createdAt",
                "updatedAt",
                "isDeleted"
            ].includes(field)
        ) {
            sendBadRequest(response, `"${field}" is a protected field.`);
            return null;
        }
        if (!EDITABLE_EVENT_FIELDS.has(field)) {
            sendBadRequest(response, `Unsupported event field "${field}".`);
            return null;
        }
        if (
            REQUIRED_EVENT_FIELDS.includes(field) &&
            body[field] === null
        ) {
            sendBadRequest(response, `"${field}" cannot be null.`);
            return null;
        }
    }

    if (partial && fields.length === 0) {
        sendBadRequest(response, "At least one editable field is required.");
        return null;
    }

    if (!partial) {
        const missingField = REQUIRED_EVENT_FIELDS.find(
            (field) =>
                !Object.hasOwn(body, field) ||
                body[field] === undefined ||
                body[field] === null ||
                (typeof body[field] === "string" &&
                    body[field].trim() === "")
        );
        if (missingField) {
            sendBadRequest(response, `"${missingField}" is required.`);
            return null;
        }
    }

    const values = {};
    for (const field of fields) {
        const value = body[field];
        if (value === null && NULLABLE_EVENT_FIELDS.has(field)) {
            values[field] = null;
        } else if (field === "locationId") {
            const locationId = parseObjectId(value, "locationId", response);
            if (!locationId) {
                return null;
            }
            values.locationId = locationId;
        } else if (field === "startDate" || field === "endDate") {
            if (typeof value !== "string") {
                sendBadRequest(response, `"${field}" must be an ISO 8601 date.`);
                return null;
            }
            const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
            const isoDateTime =
                /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
            const date = new Date(value);
            const calendarDate = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
            if (
                (!dateOnly && !isoDateTime) ||
                Number.isNaN(date.getTime()) ||
                Number.isNaN(calendarDate.getTime()) ||
                calendarDate.toISOString().slice(0, 10) !==
                    value.slice(0, 10)
            ) {
                sendBadRequest(response, `"${field}" must be a valid ISO 8601 date.`);
                return null;
            }
            values[field] = date;
        } else if (STRING_EVENT_FIELDS.has(field)) {
            if (typeof value !== "string") {
                sendBadRequest(response, `"${field}" must be a string.`);
                return null;
            }
            const trimmed = value.trim();
            if (REQUIRED_STRING_FIELDS.has(field) && !trimmed) {
                sendBadRequest(response, `"${field}" is required.`);
                return null;
            }
            if (field === "startTime" || field === "endTime") {
                if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed)) {
                    sendBadRequest(response, `"${field}" must use HH:mm format.`);
                    return null;
                }
            }
            values[field] = trimmed;
        } else if (NUMERIC_EVENT_FIELDS.has(field)) {
            if (
                typeof value !== "number" ||
                !Number.isFinite(value) ||
                value < 0
            ) {
                sendBadRequest(response, `"${field}" must be a non-negative number.`);
                return null;
            }
            values[field] = value;
        }
    }

    return values;
}

async function getPopulatedEvent(eventId) {
    return Event.findById(eventId)
        .select("-isDeleted")
        .populate({
            path: "locationId",
            select: "name district address latitude longitude"
        })
        .lean();
}

function sendEventValidationError(error, response) {
    if (error.name === "ValidationError" || error.name === "CastError") {
        return response.status(400).json({ message: error.message });
    }
    return null;
}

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

router.post("/", requireAdmin, async (request, response, next) => {
    const values = validateEventBody(request.body, response);
    if (!values) {
        return;
    }

    try {
        if (!(await Location.exists({ _id: values.locationId }))) {
            return response.status(400).json({
                message: '"locationId" does not refer to an existing location.'
            });
        }

        const event = new Event({
            ...values,
            provider: "Administrator",
            isDeleted: false
        });
        try {
            await event.validate();
        } catch (error) {
            if (sendEventValidationError(error, response)) {
                return;
            }
            throw error;
        }
        await event.save();

        return response.status(201).json({
            data: await getPopulatedEvent(event._id)
        });
    } catch (error) {
        return next(error);
    }
});

router.put("/:id", requireAdmin, async (request, response, next) => {
    const eventId = parseObjectId(
        request.params.id,
        "Event id",
        response
    );
    if (!eventId) {
        return;
    }

    const values = validateEventBody(
        request.body,
        response,
        { partial: true }
    );
    if (!values) {
        return;
    }

    try {
        if (
            values.locationId &&
            !(await Location.exists({ _id: values.locationId }))
        ) {
            return response.status(400).json({
                message: '"locationId" does not refer to an existing location.'
            });
        }

        const event = await Event.findOne({
            _id: eventId,
            isDeleted: false
        });
        if (!event) {
            return response.status(404).json({
                message: "Event not found."
            });
        }

        event.set(values);
        try {
            await event.validate();
        } catch (error) {
            if (sendEventValidationError(error, response)) {
                return;
            }
            throw error;
        }

        if (event.importKey) {
            const existingOverride = await EventOverride.findOne({
                importKey: event.importKey
            }).lean();
            const overrides =
                existingOverride?.status === "modified"
                    ? { ...existingOverride.overrides }
                    : {};
            Object.assign(overrides, values);
            await EventOverride.findOneAndUpdate(
                { importKey: event.importKey },
                {
                    $set: {
                        status: "modified",
                        overrides
                    }
                },
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );
        }

        await event.save();
        return response.status(200).json({
            data: await getPopulatedEvent(event._id)
        });
    } catch (error) {
        const responseSent = sendEventValidationError(error, response);
        if (responseSent) {
            return;
        }
        return next(error);
    }
});

router.delete("/:id", requireAdmin, async (request, response, next) => {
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
        });
        if (!event) {
            return response.status(404).json({
                message: "Event not found."
            });
        }

        if (event.importKey) {
            await EventOverride.findOneAndUpdate(
                { importKey: event.importKey },
                {
                    $set: {
                        status: "deleted",
                        overrides: {}
                    }
                },
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );
        }

        event.isDeleted = true;
        await event.save();
        return response.status(200).json({
            message: "Event deleted successfully."
        });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
