const mongoose = require("mongoose");

const EVENT_SORT_FIELDS = new Set([
    "title",
    "startDate",
    "endDate",
    "activityType",
    "provider"
]);

function sendBadRequest(response, message) {
    response.status(400).json({ message });
}

function validateQueryKeys(query, allowedKeys) {
    return Object.keys(query).find(
        (key) => !allowedKeys.has(key)
    );
}

function getStringQueryValue(query, key, response) {
    const value = query[key];

    if (value === undefined) {
        return undefined;
    }

    if (typeof value !== "string") {
        sendBadRequest(
            response,
            `Query parameter "${key}" must be supplied once as a string.`
        );
        return null;
    }

    return value.trim();
}

function parseNumberQueryValue(query, key, response) {
    const value = getStringQueryValue(query, key, response);

    if (value === null || value === undefined) {
        return value;
    }

    if (
        value === "" ||
        !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)
    ) {
        sendBadRequest(
            response,
            `Query parameter "${key}" must be a valid number.`
        );
        return null;
    }

    const number = Number(value);
    if (!Number.isFinite(number)) {
        sendBadRequest(
            response,
            `Query parameter "${key}" must be a finite number.`
        );
        return null;
    }

    return number;
}

function parsePagination(query, response) {
    const pageValue =
        getStringQueryValue(query, "page", response);
    if (pageValue === null) {
        return null;
    }

    const limitValue =
        getStringQueryValue(query, "limit", response);
    if (limitValue === null) {
        return null;
    }

    const page = pageValue === undefined
        ? 1
        : Number(pageValue);
    const limit = limitValue === undefined
        ? 20
        : Number(limitValue);

    if (
        (pageValue !== undefined &&
            (!/^[1-9]\d*$/.test(pageValue) ||
                !Number.isSafeInteger(page))) ||
        (limitValue !== undefined &&
            (!/^[1-9]\d*$/.test(limitValue) ||
                !Number.isSafeInteger(limit)))
    ) {
        sendBadRequest(
            response,
            "Query parameters \"page\" and \"limit\" must be positive integers."
        );
        return null;
    }

    if (limit > 100) {
        sendBadRequest(
            response,
            'Query parameter "limit" cannot exceed 100.'
        );
        return null;
    }

    const skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip)) {
        sendBadRequest(
            response,
            'Query parameter "page" is too large.'
        );
        return null;
    }

    return {
        page,
        limit,
        skip
    };
}

function parseDateQueryValue(query, key, response) {
    const value = getStringQueryValue(query, key, response);

    if (value === null || value === undefined) {
        return value;
    }

    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const isoDateTime =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

    if (!dateOnly && !isoDateTime) {
        sendBadRequest(
            response,
            `Query parameter "${key}" must be an ISO 8601 date or date-time.`
        );
        return null;
    }

    const date = new Date(value);
    if (
        Number.isNaN(date.getTime()) ||
        (dateOnly && date.toISOString().slice(0, 10) !== value)
    ) {
        sendBadRequest(
            response,
            `Query parameter "${key}" must be a valid date.`
        );
        return null;
    }

    if (dateOnly && key === "endDate") {
        date.setUTCHours(23, 59, 59, 999);
    }

    return date;
}

function parseSortOrder(query, response) {
    const value = getStringQueryValue(query, "sortOrder", response);

    if (value === null) {
        return null;
    }

    if (
        value !== undefined &&
        value !== "asc" &&
        value !== "desc"
    ) {
        sendBadRequest(
            response,
            'Query parameter "sortOrder" must be "asc" or "desc".'
        );
        return null;
    }

    return value || "asc";
}

function parseEventSort(query, response, defaultSortBy = "startDate") {
    const sortBy =
        getStringQueryValue(query, "sortBy", response);
    if (sortBy === null) {
        return null;
    }

    const sortOrder = parseSortOrder(query, response);
    if (sortOrder === null) {
        return null;
    }

    const field = sortBy || defaultSortBy;
    if (!EVENT_SORT_FIELDS.has(field)) {
        sendBadRequest(
            response,
            `Query parameter "sortBy" must be one of: ${Array.from(EVENT_SORT_FIELDS).join(", ")}.`
        );
        return null;
    }

    return {
        field,
        direction: sortOrder === "asc" ? 1 : -1
    };
}

function parseObjectId(value, label, response) {
    if (
        typeof value !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(value) ||
        !mongoose.isValidObjectId(value)
    ) {
        sendBadRequest(
            response,
            `${label} must be a valid ObjectId.`
        );
        return null;
    }

    return new mongoose.Types.ObjectId(value);
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function paginationMetadata(page, limit, totalRecords) {
    const totalPages = Math.ceil(totalRecords / limit);

    return {
        page,
        limit,
        totalRecords,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && totalPages > 0
    };
}

module.exports = {
    escapeRegExp,
    parseDateQueryValue,
    parseEventSort,
    parseObjectId,
    parsePagination,
    parseNumberQueryValue,
    paginationMetadata,
    sendBadRequest,
    validateQueryKeys,
    getStringQueryValue
};
