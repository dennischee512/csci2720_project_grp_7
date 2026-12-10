const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const DATASET_PROVIDER =
    "Leisure and Cultural Services Department";

const SELECTED_VENUE_NAMES = Object.freeze([
    "Kwun Chung Sports Centre",
    "Fa Yuen Street Sports Centre",
    "Sheung Wan Sports Centre",
    "Ap Lei Chau Sports Centre",
    "Lockhart Road Sports Centre",
    "Fat Kwong Street Sports Centre",
    "Pei Ho Street Sports Centre",
    "Quarry Bay Sports Centre",
    "Aberdeen Sports Centre",
    "Wo Hing Sports Centre"
]);

const PROJECT_ROOT = path.resolve(__dirname, "../../..");
const DEFAULT_ACTIVITY_PATH = path.join(
    PROJECT_ROOT,
    "server",
    "datasets",
    "source",
    "community-recreation-sports-programmes.json"
);
const DEFAULT_CENTRES_PATH = path.join(
    PROJECT_ROOT,
    "server",
    "datasets",
    "source",
    "sports-centres.geojson"
);

function normalizeText(value) {
    if (Array.isArray(value)) {
        return value
            .map(normalizeText)
            .filter(Boolean)
            .join("; ");
    }

    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
}

function stableStringify(value) {
    if (Array.isArray(value)) {
        return `[${value.map(stableStringify).join(",")}]`;
    }

    if (value && typeof value === "object") {
        return `{${Object.keys(value)
            .sort()
            .map(
                (key) =>
                    `${JSON.stringify(key)}:${stableStringify(value[key])}`
            )
            .join(",")}}`;
    }

    return JSON.stringify(value);
}

function buildImportKey(activity) {
    const sourceId = normalizeText(activity.ACTIVITY_NO);

    if (sourceId) {
        return `lcsd-activity:${sourceId}`;
    }

    const digest = crypto
        .createHash("sha256")
        .update(stableStringify(activity))
        .digest("hex");

    return `lcsd-activity:sha256:${digest}`;
}

function parseDate(value, fieldName) {
    const text = normalizeText(value);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        throw new Error(`${fieldName} must use YYYY-MM-DD format.`);
    }

    const date = new Date(`${text}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== text
    ) {
        throw new Error(`${fieldName} is not a valid calendar date.`);
    }

    return date;
}

function parseTime(value, fieldName) {
    const text = normalizeText(value);

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
        throw new Error(`${fieldName} must use 24-hour HH:mm format.`);
    }

    return text;
}

function optionalNumber(value, fieldName, { minimum = 0 } = {}) {
    if (
        value === null ||
        value === undefined ||
        normalizeText(value) === ""
    ) {
        return undefined;
    }

    const number = Number(value);

    if (!Number.isFinite(number) || number < minimum) {
        throw new Error(`${fieldName} must be a number >= ${minimum}.`);
    }

    return number;
}

function buildDescription(activity) {
    const notes = normalizeText(activity.EN_NOTES);

    if (notes) {
        return notes;
    }

    const details = [];
    const activityType = normalizeText(activity.EN_ACT_TYPE_NAME);
    const targetGroup = normalizeText(activity.EN_TARGET_GRP);
    const minAge = optionalNumber(activity.MIN_AGE, "MIN_AGE");
    const maxAge = optionalNumber(activity.MAX_AGE, "MAX_AGE");
    const fee = optionalNumber(activity.FEE, "FEE");
    const day = normalizeText(activity.EN_DAY);
    const startDate = normalizeText(activity.PGM_START_DATE);
    const endDate = normalizeText(activity.PGM_END_DATE);
    const startTime = normalizeText(activity.PGM_START_TIME);
    const endTime = normalizeText(activity.PGM_END_TIME);

    if (activityType) {
        details.push(`Activity type: ${activityType}`);
    }

    if (targetGroup) {
        details.push(`Target group: ${targetGroup}`);
    }

    if (minAge !== undefined && maxAge !== undefined) {
        details.push(`Age range: ${minAge} to ${maxAge}`);
    } else if (minAge !== undefined) {
        details.push(`Minimum age: ${minAge}`);
    } else if (maxAge !== undefined) {
        details.push(`Maximum age: ${maxAge}`);
    }

    if (fee !== undefined) {
        details.push(`Fee: ${fee}`);
    }

    const schedule = [
        day && `days ${day}`,
        startDate &&
            endDate &&
            `dates ${startDate} to ${endDate}`,
        startTime && endTime && `time ${startTime} to ${endTime}`
    ].filter(Boolean);

    if (schedule.length > 0) {
        details.push(`Schedule: ${schedule.join(", ")}`);
    }

    if (details.length === 0) {
        throw new Error(
            `Activity ${normalizeText(activity.ACTIVITY_NO) || "(no source ID)"} has no notes or supported description fields.`
        );
    }

    return details.join(". ");
}

function parseActivity(activity, locationSourceId) {
    const title = normalizeText(activity.EN_PGM_NAME);
    const venueName = normalizeText(activity.EN_VENUE);
    const district = normalizeText(activity.EN_DISTRICT);
    const startDate = parseDate(
        activity.PGM_START_DATE,
        "PGM_START_DATE"
    );
    const endDate = parseDate(
        activity.PGM_END_DATE,
        "PGM_END_DATE"
    );
    const startTime = parseTime(
        activity.PGM_START_TIME,
        "PGM_START_TIME"
    );
    const endTime = parseTime(
        activity.PGM_END_TIME,
        "PGM_END_TIME"
    );

    if (!title || !venueName || !district) {
        throw new Error(
            `Activity ${normalizeText(activity.ACTIVITY_NO) || "(no source ID)"} is missing its title, venue, or district.`
        );
    }

    if (endDate < startDate) {
        throw new Error(
            `Activity ${normalizeText(activity.ACTIVITY_NO)} ends before it starts.`
        );
    }

    const minAge = optionalNumber(activity.MIN_AGE, "MIN_AGE");
    const maxAge = optionalNumber(activity.MAX_AGE, "MAX_AGE");

    if (
        minAge !== undefined &&
        maxAge !== undefined &&
        maxAge < minAge
    ) {
        throw new Error(
            `Activity ${normalizeText(activity.ACTIVITY_NO)} has an invalid age range.`
        );
    }

    return {
        sourceId: normalizeText(activity.ACTIVITY_NO) || undefined,
        importKey: buildImportKey(activity),
        locationSourceId,
        title,
        district,
        startDate,
        endDate,
        days: normalizeText(activity.EN_DAY) || undefined,
        startTime,
        endTime,
        description: buildDescription(activity),
        provider: DATASET_PROVIDER,
        activityType:
            normalizeText(activity.EN_ACT_TYPE_NAME) || undefined,
        targetGroup:
            normalizeText(activity.EN_TARGET_GRP) || undefined,
        minAge,
        maxAge,
        fee: optionalNumber(activity.FEE, "FEE"),
        enrolmentMethod:
            normalizeText(activity.ENROL_METHOD) || undefined,
        sourceUrl: normalizeText(activity.EN_URL) || undefined
    };
}

function preprocessGovernmentData({
    activities,
    sportsCentres
}) {
    if (!Array.isArray(activities)) {
        throw new Error("The activity dataset must be a JSON array.");
    }

    if (
        !sportsCentres ||
        sportsCentres.type !== "FeatureCollection" ||
        !Array.isArray(sportsCentres.features)
    ) {
        throw new Error(
            "The sports-centres dataset must be a GeoJSON FeatureCollection."
        );
    }

    if (
        SELECTED_VENUE_NAMES.length !== 10 ||
        new Set(SELECTED_VENUE_NAMES).size !== 10
    ) {
        throw new Error(
            "The manually selected venue list must contain exactly 10 unique names."
        );
    }

    const selectedNames = new Set(SELECTED_VENUE_NAMES);
    const centresByName = new Map();

    for (const feature of sportsCentres.features) {
        const name = normalizeText(feature?.properties?.NameEN);

        if (!name) {
            continue;
        }

        if (centresByName.has(name)) {
            throw new Error(
                `GeoJSON has duplicate NameEN value: ${name}.`
            );
        }

        centresByName.set(name, feature);
    }

    const selectedCentres = new Map();

    for (const name of SELECTED_VENUE_NAMES) {
        const feature = centresByName.get(name);

        if (!feature) {
            throw new Error(
                `Selected venue does not exactly match a GeoJSON NameEN: ${name}.`
            );
        }

        if (
            feature.geometry?.type !== "Point" ||
            !Array.isArray(feature.geometry.coordinates) ||
            feature.geometry.coordinates.length < 2
        ) {
            throw new Error(
                `Selected venue has no valid GeoJSON Point: ${name}.`
            );
        }

        const [longitude, latitude] = feature.geometry.coordinates;

        if (
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
        ) {
            throw new Error(
                `Selected venue has invalid coordinates: ${name}.`
            );
        }

        const properties = feature.properties;

        if (
            properties.LONGITUDE !== undefined &&
            properties.LONGITUDE !== null &&
            Math.abs(Number(properties.LONGITUDE) - longitude) > 1e-7
        ) {
            throw new Error(
                `GeoJSON longitude fields disagree for venue: ${name}.`
            );
        }

        if (
            properties.LATITUDE !== undefined &&
            properties.LATITUDE !== null &&
            Math.abs(Number(properties.LATITUDE) - latitude) > 1e-7
        ) {
            throw new Error(
                `GeoJSON latitude fields disagree for venue: ${name}.`
            );
        }

        const sourceId =
            normalizeText(properties.GmlID) ||
            normalizeText(properties.OBJECTID);

        if (!sourceId) {
            throw new Error(
                `Selected venue has no government source identifier: ${name}.`
            );
        }

        selectedCentres.set(name, {
            feature,
            sourceId,
            latitude,
            longitude
        });
    }

    const activitiesByVenue = new Map(
        SELECTED_VENUE_NAMES.map((name) => [name, []])
    );

    for (const activity of activities) {
        const venueName = normalizeText(activity?.EN_VENUE);

        if (selectedNames.has(venueName)) {
            activitiesByVenue.get(venueName).push(activity);
        }
    }

    const locations = [];
    const events = [];
    const sourceEventIds = new Set();
    const importKeys = new Set();

    for (const name of SELECTED_VENUE_NAMES) {
        const selectedCentre = selectedCentres.get(name);
        const venueActivities = activitiesByVenue.get(name);

        if (venueActivities.length < 3) {
            throw new Error(
                `Selected venue ${name} has fewer than 3 activities (${venueActivities.length}).`
            );
        }

        const parsedEvents = venueActivities.map((activity) =>
            parseActivity(activity, selectedCentre.sourceId)
        );
        const districts = new Set(
            parsedEvents.map((event) => event.district)
        );

        if (districts.size !== 1) {
            throw new Error(
                `Activities at ${name} do not agree on a single district.`
            );
        }

        const properties = selectedCentre.feature.properties;

        locations.push({
            sourceId: selectedCentre.sourceId,
            name,
            district: parsedEvents[0].district,
            latitude: selectedCentre.latitude,
            longitude: selectedCentre.longitude,
            geo: {
                type: "Point",
                coordinates: [
                    selectedCentre.longitude,
                    selectedCentre.latitude
                ]
            },
            address: normalizeText(properties.AddressEN) || undefined
        });

        for (const event of parsedEvents) {
            if (
                event.sourceId &&
                sourceEventIds.has(event.sourceId)
            ) {
                throw new Error(
                    `Duplicate government activity ID: ${event.sourceId}.`
                );
            }

            if (importKeys.has(event.importKey)) {
                throw new Error(
                    `Duplicate deterministic event import key: ${event.importKey}.`
                );
            }

            if (event.sourceId) {
                sourceEventIds.add(event.sourceId);
            }

            importKeys.add(event.importKey);
            delete event.district;
            events.push(event);
        }
    }

    return { locations, events };
}

function readGovernmentData({
    activitiesPath = DEFAULT_ACTIVITY_PATH,
    sportsCentresPath = DEFAULT_CENTRES_PATH
} = {}) {
    const activities = JSON.parse(
        fs.readFileSync(activitiesPath, "utf8")
    );
    const sportsCentres = JSON.parse(
        fs.readFileSync(sportsCentresPath, "utf8")
    );

    return preprocessGovernmentData({
        activities,
        sportsCentres
    });
}

module.exports = {
    DATASET_PROVIDER,
    SELECTED_VENUE_NAMES,
    buildDescription,
    buildImportKey,
    normalizeText,
    preprocessGovernmentData,
    readGovernmentData
};
