const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const Comment = require("../src/models/comment");
const Event = require("../src/models/event");
const EventOverride = require("../src/models/eventOverride");
const Favourite = require("../src/models/favourite");
const Location = require("../src/models/location");
const Metadata = require("../src/models/metadata");
const User = require("../src/models/user");
const {
    connectToDatabase,
    disconnectFromDatabase
} = require("../src/config/database");
const {
    DATASET_PROVIDER,
    SELECTED_VENUE_NAMES,
    buildImportKey,
    readGovernmentData
} = require("../src/scripts/preprocessGovernmentData");
const {
    importGovernmentData,
    validatePreparedDocuments
} = require("../src/scripts/importGovernmentData");

const SOURCE_DIR = path.resolve(
    __dirname,
    "../datasets/source"
);

test("official source files are present and preprocess to exactly ten venues", () => {
    assert.ok(
        fs.existsSync(
            path.join(
                SOURCE_DIR,
                "community-recreation-sports-programmes.json"
            )
        )
    );
    assert.ok(
        fs.existsSync(
            path.join(SOURCE_DIR, "sports-centres.geojson")
        )
    );
    assert.equal(SELECTED_VENUE_NAMES.length, 10);

    const { locations, events } = readGovernmentData();

    assert.equal(locations.length, 10);
    assert.ok(events.length >= 30);
    assert.deepEqual(
        locations.map((location) => location.name),
        SELECTED_VENUE_NAMES
    );

    for (const location of locations) {
        assert.ok(location.district);
        assert.ok(location.latitude >= -90);
        assert.ok(location.latitude <= 90);
        assert.ok(location.longitude >= -180);
        assert.ok(location.longitude <= 180);

        const venueEvents = events.filter(
            (event) =>
                event.locationSourceId === location.sourceId
        );

        assert.ok(venueEvents.length >= 3);
        assert.ok(
            venueEvents.every(
                (event) =>
                    event.provider === DATASET_PROVIDER &&
                    event.title &&
                    event.description &&
                    event.startDate instanceof Date &&
                    event.endDate instanceof Date
            )
        );
    }
});

test("all preprocessed locations and events pass their Mongoose schemas", async () => {
    const dataset = readGovernmentData();

    await assert.doesNotReject(
        validatePreparedDocuments(dataset)
    );
});

test("event import keys use government IDs or deterministic source hashes", () => {
    assert.equal(
        buildImportKey({ ACTIVITY_NO: "ACT-123" }),
        "lcsd-activity:ACT-123"
    );

    const record = {
        EN_PGM_NAME: "Sample activity",
        PGM_START_DATE: "2026-01-02"
    };
    const reorderedRecord = {
        PGM_START_DATE: "2026-01-02",
        EN_PGM_NAME: "Sample activity"
    };

    assert.equal(
        buildImportKey(record),
        buildImportKey(reorderedRecord)
    );
    assert.match(
        buildImportKey(record),
        /^lcsd-activity:sha256:[a-f0-9]{64}$/
    );
});

test("notes and fallback descriptions use only source fields", () => {
    const { events } = readGovernmentData();
    const sourceActivities = JSON.parse(
        fs.readFileSync(
            path.join(
                SOURCE_DIR,
                "community-recreation-sports-programmes.json"
            ),
            "utf8"
        )
    );
    const activityWithoutNotes = sourceActivities.find(
        (activity) =>
            SELECTED_VENUE_NAMES.includes(activity.EN_VENUE) &&
            (!activity.EN_NOTES ||
                activity.EN_NOTES.length === 0)
    );
    const importedFallback = events.find(
        (event) =>
            event.sourceId === activityWithoutNotes.ACTIVITY_NO
    );

    assert.ok(importedFallback.description.includes("Schedule:"));
    assert.ok(importedFallback.description.includes("Activity type:"));
    assert.equal(
        importedFallback.provider,
        "Leisure and Cultural Services Department"
    );

    const activityWithNotes = sourceActivities.find(
        (activity) =>
            SELECTED_VENUE_NAMES.includes(activity.EN_VENUE) &&
            Array.isArray(activity.EN_NOTES) &&
            activity.EN_NOTES.length > 0
    );
    const importedNotes = events.find(
        (event) =>
            event.sourceId === activityWithNotes.ACTIVITY_NO
    );

    assert.equal(
        importedNotes.description,
        activityWithNotes.EN_NOTES.join("; ")
    );
});

test("model schemas declare references, validation, and uniqueness indexes", async () => {
    assert.equal(
        Event.schema.path("locationId").options.ref,
        "Location"
    );
    assert.equal(
        Boolean(Event.schema.path("importKey").isRequired),
        false
    );
    assert.equal(
        Event.schema.path("isDeleted").defaultValue,
        false
    );
    assert.equal(
        Comment.schema.path("userId").options.ref,
        "User"
    );
    assert.equal(
        Comment.schema.path("locationId").options.ref,
        "Location"
    );
    assert.equal(
        Favourite.schema.path("userId").options.ref,
        "User"
    );
    assert.equal(
        Favourite.schema.path("locationId").options.ref,
        "Location"
    );

    const indexLists = [
        Location.schema.indexes(),
        Event.schema.indexes(),
        Favourite.schema.indexes()
    ];

    assert.ok(
        indexLists[0].some(
            ([keys, options]) =>
                keys.geo === "2dsphere" &&
                options.name === undefined
        )
    );
    assert.ok(
        indexLists[1].some(
            ([keys, options]) =>
                keys.importKey === 1 &&
                options.unique &&
                options.sparse
        )
    );
    assert.equal(
        EventOverride.schema.path("importKey").isRequired,
        true
    );
    assert.deepEqual(
        EventOverride.schema.path("status").enumValues,
        ["modified", "deleted"]
    );
    assert.ok(
        indexLists[2].some(
            ([keys, options]) =>
                keys.userId === 1 &&
                keys.locationId === 1 &&
                options.unique
        )
    );

    const invalidLocation = new Location({
        name: "Invalid coordinates",
        district: "Test",
        latitude: 100,
        longitude: 10,
        geo: {
            type: "Point",
            coordinates: [10, 100]
        }
    });

    await assert.rejects(invalidLocation.validate());

    const manualEvent = new Event({
        title: "Manual event",
        description: "End date and time are optional.",
        locationId: new mongoose.Types.ObjectId(),
        startDate: new Date("2026-02-01T00:00:00.000Z"),
        startTime: "09:00"
    });
    await assert.doesNotReject(manualEvent.validate());
    assert.equal(manualEvent.provider, "Administrator");
});

test("user password virtual stores a bcrypt hash, not plaintext", async () => {
    const user = new User({
        username: "database-test",
        password: "example-password",
        role: "user"
    });

    await user.validate();

    assert.match(user.passwordHash, /^\$2[aby]\$/);
    assert.notEqual(user.passwordHash, "example-password");
    assert.equal(user._passwordToHash, undefined);
});

function makeIsolatedTestUri(baseUri) {
    const uri = new URL(baseUri);
    const baseDatabase =
        uri.pathname.replace(/^\/+/, "") ||
        "sports_activity_locator";

    uri.pathname =
        `/${baseDatabase}_test_${process.pid}_${Date.now()}`;

    return uri.toString();
}

test(
    "MongoDB indexes, CRUD, references, timestamps, and idempotent imports",
    {
        skip: process.env.MONGODB_TEST_URI
            ? false
            : "Set MONGODB_TEST_URI to run MongoDB integration tests."
    },
    async (t) => {
        const originalUri = process.env.MONGODB_URI;
        const isolatedUri = makeIsolatedTestUri(
            process.env.MONGODB_TEST_URI
        );
        let apiServer;
        let app;

        process.env.MONGODB_URI = isolatedUri;

        try {
            const firstImport = await importGovernmentData();
            const secondImport = await importGovernmentData();

            assert.deepEqual(secondImport, firstImport);

            await connectToDatabase();

            t.after(async () => {
                if (apiServer) {
                    await new Promise((resolve, reject) => {
                        apiServer.close((error) => {
                            if (error) {
                                reject(error);
                                return;
                            }
                            resolve();
                        });
                    });
                }
                if (
                    typeof app?.locals.sessionStore.close === "function"
                ) {
                    await app.locals.sessionStore.close();
                }

                if (mongoose.connection.readyState !== 0) {
                    await mongoose.connection.dropDatabase();
                    await disconnectFromDatabase();
                }

                if (originalUri === undefined) {
                    delete process.env.MONGODB_URI;
                } else {
                    process.env.MONGODB_URI = originalUri;
                }
            });

            app = require("../src/app");
            apiServer = app.listen(0);
            await new Promise((resolve, reject) => {
                apiServer.once("listening", resolve);
                apiServer.once("error", reject);
            });
            const apiBaseUrl =
                `http://127.0.0.1:${apiServer.address().port}`;
            const unauthenticatedLocations = await fetch(
                `${apiBaseUrl}/api/locations`
            );
            assert.equal(unauthenticatedLocations.status, 401);

            const invalidRegistrationPassword = await fetch(
                `${apiBaseUrl}/api/auth/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "public-signup-user",
                        password: "short"
                    })
                }
            );
            assert.equal(invalidRegistrationPassword.status, 400);
            assert.match(
                (await invalidRegistrationPassword.json()).message,
                /at least 8 characters/
            );

            const registrationWithRole = await fetch(
                `${apiBaseUrl}/api/auth/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "public-signup-user",
                        password: "valid-password",
                        role: "admin"
                    })
                }
            );
            assert.equal(registrationWithRole.status, 400);

            const registrationResponse = await fetch(
                `${apiBaseUrl}/api/auth/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "public-signup-user",
                        password: "valid-password"
                    })
                }
            );
            const registrationBody = await registrationResponse.json();
            assert.equal(registrationResponse.status, 201);
            assert.equal(
                registrationBody.user.username,
                "public-signup-user"
            );
            assert.equal(registrationBody.user.role, "user");
            assert.equal(
                Object.hasOwn(registrationBody.user, "passwordHash"),
                false
            );

            const duplicateRegistration = await fetch(
                `${apiBaseUrl}/api/auth/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: " PUBLIC-SIGNUP-USER ",
                        password: "another-valid-password"
                    })
                }
            );
            assert.equal(duplicateRegistration.status, 409);

            const registeredUser = await User.findOne({
                username: "public-signup-user"
            }).select("+passwordHash");
            assert.match(registeredUser.passwordHash, /^\$2[aby]\$/);
            assert.equal(
                await bcrypt.compare(
                    "valid-password",
                    registeredUser.passwordHash
                ),
                true
            );

            const registeredUserLogin = await fetch(
                `${apiBaseUrl}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "public-signup-user",
                        password: "valid-password"
                    })
                }
            );
            assert.equal(registeredUserLogin.status, 200);
            assert.equal(
                (await registeredUserLogin.json()).user.role,
                "user"
            );

            const apiUser = new User({
                username: "api-integration-test-user",
                role: "user"
            });
            apiUser.password = "api-integration-password";
            await apiUser.save();

            const loginResponse = await fetch(
                `${apiBaseUrl}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "api-integration-test-user",
                        password: "api-integration-password"
                    })
                }
            );
            assert.equal(loginResponse.status, 200);
            const sessionCookie = loginResponse.headers
                .get("set-cookie")
                .split(";")[0];
            const apiAdmin = new User({
                username: "api-integration-test-admin",
                role: "admin"
            });
            apiAdmin.password = "api-integration-password";
            await apiAdmin.save();

            const adminLoginResponse = await fetch(
                `${apiBaseUrl}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "api-integration-test-admin",
                        password: "api-integration-password"
                    })
                }
            );
            assert.equal(adminLoginResponse.status, 200);
            const adminSessionCookie = adminLoginResponse.headers
                .get("set-cookie")
                .split(";")[0];
            const authenticatedFetch = (path, options = {}) =>
                fetch(`${apiBaseUrl}${path}`, {
                    ...options,
                    headers: {
                        Cookie: sessionCookie,
                        ...options.headers
                    }
                });
            const adminFetch = (path, options = {}) =>
                fetch(`${apiBaseUrl}${path}`, {
                    ...options,
                    headers: {
                        Cookie: adminSessionCookie,
                        ...options.headers
                    }
                });

            const unauthenticatedUsers = await fetch(
                `${apiBaseUrl}/api/users`
            );
            assert.equal(unauthenticatedUsers.status, 401);
            const nonAdminUsers = await authenticatedFetch(
                "/api/users"
            );
            assert.equal(nonAdminUsers.status, 403);

            const initialUsersResponse = await adminFetch("/api/users");
            const initialUsers = await initialUsersResponse.json();
            assert.equal(initialUsersResponse.status, 200);
            assert.ok(Array.isArray(initialUsers.data));
            assert.ok(
                initialUsers.data.every(
                    (user) => !Object.hasOwn(user, "passwordHash")
                )
            );

            const createUserResponse = await adminFetch(
                "/api/users",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: "api-managed-user",
                        password: "example-password",
                        role: "user"
                    })
                }
            );
            const createdUserBody = await createUserResponse.json();
            assert.equal(createUserResponse.status, 201);
            assert.equal(createdUserBody.data.username, "api-managed-user");
            assert.equal(createdUserBody.data.role, "user");
            assert.equal(
                Object.hasOwn(createdUserBody.data, "passwordHash"),
                false
            );
            const createdUser = await User.findById(
                createdUserBody.data._id
            ).select("+passwordHash");
            assert.match(createdUser.passwordHash, /^\$2[aby]\$/);
            assert.equal(
                await bcrypt.compare(
                    "example-password",
                    createdUser.passwordHash
                ),
                true
            );

            const duplicateUserResponse = await adminFetch(
                "/api/users",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: "api-managed-user",
                        password: "example-password",
                        role: "user"
                    })
                }
            );
            assert.equal(duplicateUserResponse.status, 409);

            const duplicateUsernameUpdateResponse = await adminFetch(
                `/api/users/${createdUser._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: apiUser.username
                    })
                }
            );
            assert.equal(duplicateUsernameUpdateResponse.status, 409);

            const editUserResponse = await adminFetch(
                `/api/users/${createdUser._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: "api-managed-admin",
                        role: "admin"
                    })
                }
            );
            const editedUserBody = await editUserResponse.json();
            assert.equal(editUserResponse.status, 200);
            assert.equal(editedUserBody.data.username, "api-managed-admin");
            assert.equal(editedUserBody.data.role, "admin");
            assert.equal(
                Object.hasOwn(editedUserBody.data, "passwordHash"),
                false
            );

            const passwordUpdateResponse = await adminFetch(
                `/api/users/${createdUser._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        password: "updated-example-password"
                    })
                }
            );
            const passwordUpdateBody = await passwordUpdateResponse.json();
            assert.equal(passwordUpdateResponse.status, 200);
            assert.equal(
                Object.hasOwn(passwordUpdateBody.data, "passwordHash"),
                false
            );
            const passwordUpdatedUser = await User.findById(
                createdUser._id
            ).select("+passwordHash");
            assert.equal(
                await bcrypt.compare(
                    "updated-example-password",
                    passwordUpdatedUser.passwordHash
                ),
                true
            );

            const managedLoginResponse = await fetch(
                `${apiBaseUrl}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: "api-managed-admin",
                        password: "updated-example-password"
                    })
                }
            );
            assert.equal(managedLoginResponse.status, 200);
            const managedSessionCookie = managedLoginResponse.headers
                .get("set-cookie")
                .split(";")[0];
            const deletedUserRequest = await fetch(
                `${apiBaseUrl}/api/users`,
                {
                    headers: { Cookie: managedSessionCookie }
                }
            );
            assert.equal(deletedUserRequest.status, 200);

            const selfDeleteResponse = await adminFetch(
                `/api/users/${apiAdmin._id}`,
                { method: "DELETE" }
            );
            assert.equal(selfDeleteResponse.status, 403);

            const invalidUserIdResponse = await adminFetch(
                "/api/users/not-an-object-id",
                { method: "DELETE" }
            );
            assert.equal(invalidUserIdResponse.status, 400);

            const deleteUserResponse = await adminFetch(
                `/api/users/${createdUser._id}`,
                { method: "DELETE" }
            );
            const deleteUserBody = await deleteUserResponse.json();
            assert.equal(deleteUserResponse.status, 200);
            assert.equal(
                deleteUserBody.message,
                "User deleted successfully."
            );
            assert.equal(
                Object.hasOwn(deleteUserBody.data, "passwordHash"),
                false
            );
            assert.equal(
                await User.exists({ _id: createdUser._id }),
                null
            );
            const deletedUserAccessResponse = await fetch(
                `${apiBaseUrl}/api/users`,
                {
                    headers: { Cookie: managedSessionCookie }
                }
            );
            assert.equal(deletedUserAccessResponse.status, 401);

            assert.equal(
                await Location.countDocuments(),
                firstImport.locations
            );
            assert.equal(
                await Event.countDocuments(),
                firstImport.events
            );

            const locationsResponse =
                await authenticatedFetch("/api/locations");
            const locationsResult = await locationsResponse.json();
            assert.equal(locationsResponse.status, 200);
            assert.deepEqual(
                locationsResult.data,
                locationsResult.locations
            );
            const locationOptionsResponse =
                await authenticatedFetch("/api/locations/options");
            const locationOptions = await locationOptionsResponse.json();
            assert.equal(locationOptionsResponse.status, 200);
            assert.equal(
                locationOptions.data.length,
                await Location.countDocuments()
            );
            assert.ok(
                locationOptions.data.every(
                    (option) =>
                        Object.keys(option).sort().join(",") === "_id,name"
                )
            );

            const normalListResponse = await fetch(
                `${apiBaseUrl}/api/events?limit=1`
            );
            assert.equal(normalListResponse.status, 200);
            const normalList = await normalListResponse.json();
            assert.equal(
                normalList.pagination.totalRecords,
                firstImport.events
            );
            assert.equal(normalList.data.length, 1);
            assert.equal(
                Object.hasOwn(normalList.data[0], "isDeleted"),
                false
            );

            const location = await Location.findOne();
            const favouriteResponse = await authenticatedFetch(
                `/api/favourites/${location._id}`,
                { method: "POST" }
            );
            assert.equal(favouriteResponse.status, 201);
            const favouritesResponse = await authenticatedFetch(
                "/api/favourites"
            );
            const favouritesBody = await favouritesResponse.json();
            assert.equal(favouritesResponse.status, 200);
            assert.ok(
                favouritesBody.favourites.some(
                    (favourite) =>
                        favourite._id === location._id.toString()
                )
            );
            const removeFavouriteResponse = await authenticatedFetch(
                `/api/favourites/${location._id}`,
                { method: "DELETE" }
            );
            assert.equal(removeFavouriteResponse.status, 200);
            const removedFavouritesResponse = await authenticatedFetch(
                "/api/favourites"
            );
            const removedFavouritesBody =
                await removedFavouritesResponse.json();
            assert.ok(
                removedFavouritesBody.favourites.every(
                    (favourite) =>
                        favourite._id !== location._id.toString()
                )
            );

            const commentResponse = await authenticatedFetch(
                `/api/locations/${location._id}/comments`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        content: "A useful sports centre."
                    })
                }
            );
            const commentBody = await commentResponse.json();
            assert.equal(commentResponse.status, 201);
            assert.equal(commentBody.comment.username, apiUser.username);
            const commentsResponse = await authenticatedFetch(
                `/api/locations/${location._id}/comments`
            );
            const commentsBody = await commentsResponse.json();
            assert.equal(commentsResponse.status, 200);
            assert.ok(
                commentsBody.comments.some(
                    (comment) =>
                        comment.content === "A useful sports centre."
                )
            );
            const emptyCommentResponse = await authenticatedFetch(
                `/api/locations/${location._id}/comments`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ content: "   " })
                }
            );
            assert.equal(emptyCommentResponse.status, 400);

            const event = await Event.findOne({
                locationId: location._id
            });
            const normalDetailResponse = await fetch(
                `${apiBaseUrl}/api/events/${event._id}`
            );
            assert.equal(normalDetailResponse.status, 200);
            const normalDetail = await normalDetailResponse.json();
            assert.equal(
                Object.hasOwn(normalDetail.data, "isDeleted"),
                false
            );
            const populatedEvent = await Event.findById(
                event._id
            ).populate("locationId");

            assert.equal(
                populatedEvent.locationId.name,
                location.name
            );
            const unauthenticatedCreate = await fetch(
                `${apiBaseUrl}/api/events`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: "{}"
                }
            );
            assert.equal(unauthenticatedCreate.status, 401);
            const nonAdminEdit = await authenticatedFetch(
                `/api/events/${event._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: "Not allowed" })
                }
            );
            assert.equal(nonAdminEdit.status, 403);
            const unauthenticatedEdit = await fetch(
                `${apiBaseUrl}/api/events/${event._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: "Not allowed" })
                }
            );
            assert.equal(unauthenticatedEdit.status, 401);
            const nonAdminDelete = await authenticatedFetch(
                `/api/events/${event._id}`,
                { method: "DELETE" }
            );
            assert.equal(nonAdminDelete.status, 403);
            const unauthenticatedDelete = await fetch(
                `${apiBaseUrl}/api/events/${event._id}`,
                { method: "DELETE" }
            );
            assert.equal(unauthenticatedDelete.status, 401);
            const nonAdminCreate = await authenticatedFetch(
                "/api/events",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({})
                }
            );
            assert.equal(nonAdminCreate.status, 403);
            const invalidCreate = await adminFetch(
                "/api/events",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: "Missing required fields" })
                }
            );
            assert.equal(invalidCreate.status, 400);
            const invalidEventQuery = await fetch(
                `${apiBaseUrl}/api/events?page=0`
            );
            assert.equal(invalidEventQuery.status, 400);

            const editedEvent = await Event.findOne({
                importKey: { $exists: true }
            });
            const originalDescription = editedEvent.description;
            const originalLocationId = editedEvent.locationId.toString();
            const originalStartDate = editedEvent.startDate.toISOString();
            const originalStartTime = editedEvent.startTime;
            const editedTitle = "Administrator event title";
            const editResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: editedTitle,
                        fee: 42
                    })
                }
            );
            const editedResponse = await editResponse.json();
            assert.equal(editResponse.status, 200);
            assert.equal(editedResponse.data.title, editedTitle);
            assert.equal(editedResponse.data.fee, 42);
            assert.equal(
                editedResponse.data.endDate,
                editedEvent.endDate.toISOString()
            );
            assert.equal(
                editedResponse.data.description,
                originalDescription
            );
            assert.equal(
                editedResponse.data.locationId._id,
                originalLocationId
            );
            assert.equal(
                editedResponse.data.startDate,
                originalStartDate
            );
            assert.equal(
                editedResponse.data.startTime,
                originalStartTime
            );
            assert.equal(
                editedResponse.data.locationId.name,
                (await Location.findById(editedEvent.locationId)).name
            );
            const eventTitleSearch = await fetch(
                `${apiBaseUrl}/api/events?keyword=${encodeURIComponent(editedTitle)}&page=1&limit=1`
            );
            const eventTitleSearchResult = await eventTitleSearch.json();
            assert.equal(eventTitleSearch.status, 200);
            assert.equal(eventTitleSearchResult.data.length, 1);
            assert.equal(
                eventTitleSearchResult.data[0]._id,
                editedEvent._id.toString()
            );
            assert.equal(
                eventTitleSearchResult.pagination.totalRecords,
                1
            );

            for (const field of [
                "title",
                "description",
                "locationId",
                "startDate",
                "startTime"
            ]) {
                const nullRequiredFieldResponse = await adminFetch(
                    `/api/events/${editedEvent._id}`,
                    {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ [field]: null })
                    }
                );
                const nullRequiredField =
                    await nullRequiredFieldResponse.json();
                assert.equal(nullRequiredFieldResponse.status, 400);
                assert.match(
                    nullRequiredField.message,
                    new RegExp(`"${field}" cannot be null`)
                );
            }

            for (const field of [
                "_id",
                "importKey",
                "sourceId",
                "sourceUrl",
                "provider",
                "days",
                "createdAt",
                "updatedAt",
                "isDeleted"
            ]) {
                const protectedFieldResponse = await adminFetch(
                    `/api/events/${editedEvent._id}`,
                    {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ [field]: "Not allowed" })
                    }
                );
                assert.equal(
                    protectedFieldResponse.status,
                    400,
                    `${field} must remain protected`
                );
            }

            const clearEndDateResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ endDate: null })
                }
            );
            const clearedEndDate = await clearEndDateResponse.json();
            assert.equal(clearEndDateResponse.status, 200);
            assert.equal(clearedEndDate.data.endDate, null);
            assert.equal(clearedEndDate.data.title, editedTitle);
            assert.equal(clearedEndDate.data.fee, 42);
            const partialOverride = await EventOverride.findOne({
                importKey: editedEvent.importKey
            }).lean();
            assert.equal(partialOverride.overrides.title, editedTitle);
            assert.equal(partialOverride.overrides.fee, 42);
            assert.equal(partialOverride.overrides.endDate, null);

            const clearOptionalFieldsResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        endDate: null,
                        endTime: null,
                        activityType: null,
                        targetGroup: null,
                        minAge: null,
                        maxAge: null,
                        fee: null,
                        enrolmentMethod: null
                    })
                }
            );
            const clearedOptionalFields =
                await clearOptionalFieldsResponse.json();
            assert.equal(clearOptionalFieldsResponse.status, 200);
            for (const field of [
                "endDate",
                "endTime",
                "activityType",
                "targetGroup",
                "minAge",
                "maxAge",
                "fee",
                "enrolmentMethod"
            ]) {
                assert.equal(clearedOptionalFields.data[field], null);
            }
            assert.equal(clearedOptionalFields.data.title, editedTitle);
            assert.equal(
                clearedOptionalFields.data.description,
                originalDescription
            );
            assert.equal(
                clearedOptionalFields.data.locationId._id,
                originalLocationId
            );
            assert.equal(
                clearedOptionalFields.data.startDate,
                originalStartDate
            );
            assert.equal(
                clearedOptionalFields.data.startTime,
                originalStartTime
            );

            await importGovernmentData();
            await connectToDatabase();

            const refreshedEditedEvent = await Event.findById(
                editedEvent._id
            ).lean();
            const savedEdit = await EventOverride.findOne({
                importKey: editedEvent.importKey
            }).lean();
            assert.equal(refreshedEditedEvent.title, editedTitle);
            assert.equal(refreshedEditedEvent.endDate, null);
            assert.equal(refreshedEditedEvent.fee, null);
            assert.equal(refreshedEditedEvent.description, originalDescription);
            assert.equal(
                refreshedEditedEvent.locationId.toString(),
                originalLocationId
            );
            assert.equal(
                refreshedEditedEvent.startDate.toISOString(),
                originalStartDate
            );
            assert.equal(refreshedEditedEvent.startTime, originalStartTime);
            assert.equal(savedEdit.status, "modified");
            assert.equal(savedEdit.overrides.title, editedTitle);
            assert.equal(savedEdit.overrides.endDate, null);
            assert.equal(savedEdit.overrides.fee, null);
            for (const field of [
                "endTime",
                "activityType",
                "targetGroup",
                "minAge",
                "maxAge",
                "enrolmentMethod"
            ]) {
                assert.equal(savedEdit.overrides[field], null);
            }

            const ageRangeResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ minAge: 8, maxAge: 10 })
                }
            );
            assert.equal(ageRangeResponse.status, 200);
            const clearMaxAgeResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ maxAge: null })
                }
            );
            const clearedMaxAge = await clearMaxAgeResponse.json();
            assert.equal(clearMaxAgeResponse.status, 200);
            assert.equal(clearedMaxAge.data.minAge, 8);
            assert.equal(clearedMaxAge.data.maxAge, null);

            const zeroFeeResponse = await adminFetch(
                `/api/events/${editedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ fee: 0 })
                }
            );
            const zeroFeeResult = await zeroFeeResponse.json();
            assert.equal(zeroFeeResponse.status, 200);
            assert.equal(zeroFeeResult.data.fee, 0);
            assert.equal(zeroFeeResult.data.endDate, null);
            const zeroFeeOverride = await EventOverride.findOne({
                importKey: editedEvent.importKey
            }).lean();
            assert.equal(zeroFeeOverride.overrides.title, editedTitle);
            assert.equal(zeroFeeOverride.overrides.endDate, null);
            assert.equal(zeroFeeOverride.overrides.fee, 0);

            const editedDetailResponse = await fetch(
                `${apiBaseUrl}/api/events/${editedEvent._id}`
            );
            const editedDetail = await editedDetailResponse.json();
            assert.equal(editedDetailResponse.status, 200);
            assert.equal(editedDetail.data.title, editedTitle);

            const deletedEvent = await Event.findOne({
                importKey: { $exists: true },
                _id: { $ne: editedEvent._id }
            });
            const deletionPrecursor = await adminFetch(
                `/api/events/${deletedEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: "Must remain hidden"
                    })
                }
            );
            assert.equal(deletionPrecursor.status, 200);
            const deleteResponse = await adminFetch(
                `/api/events/${deletedEvent._id}`,
                { method: "DELETE" }
            );
            assert.equal(deleteResponse.status, 200);
            assert.deepEqual(await deleteResponse.json(), {
                message: "Event deleted successfully."
            });

            await importGovernmentData();
            await connectToDatabase();

            const refreshedFeeEvent = await Event.findById(
                editedEvent._id
            ).lean();
            assert.equal(refreshedFeeEvent.endDate, null);
            assert.equal(refreshedFeeEvent.fee, 0);
            assert.equal(refreshedFeeEvent.minAge, 8);
            assert.equal(refreshedFeeEvent.maxAge, null);
            assert.equal(refreshedFeeEvent.title, editedTitle);

            const deletedRecord = await Event.findById(
                deletedEvent._id
            ).lean();
            assert.equal(deletedRecord.isDeleted, true);
            assert.equal(deletedRecord.title, "Must remain hidden");
            assert.equal(
                (await EventOverride.findOne({
                    importKey: deletedEvent.importKey
                })).status,
                "deleted"
            );

            const activeCount = firstImport.events - 1;
            const pagedResponse = await fetch(
                `${apiBaseUrl}/api/events?limit=1`
            );
            const pagedResult = await pagedResponse.json();
            assert.equal(pagedResponse.status, 200);
            assert.equal(pagedResult.data.length, 1);
            assert.equal(
                pagedResult.pagination.totalRecords,
                activeCount
            );
            assert.equal(
                pagedResult.pagination.totalPages,
                activeCount
            );
            assert.ok(
                pagedResult.data.every(
                    (listedEvent) =>
                        listedEvent._id !== String(deletedEvent._id)
                )
            );

            const deletedDetailResponse = await fetch(
                `${apiBaseUrl}/api/events/${deletedEvent._id}`
            );
            assert.equal(deletedDetailResponse.status, 404);
            const deletedSearchResponse = await fetch(
                `${apiBaseUrl}/api/events?keyword=${encodeURIComponent(deletedRecord.title)}&limit=100`
            );
            const deletedSearchResult =
                await deletedSearchResponse.json();
            assert.equal(deletedSearchResponse.status, 200);
            assert.ok(
                deletedSearchResult.data.every(
                    (listedEvent) =>
                        listedEvent._id !== String(deletedEvent._id)
                )
            );

            const locationEventsResponse = await authenticatedFetch(
                `/api/locations/${deletedEvent.locationId}/events?limit=100`
            );
            const locationEventsResult =
                await locationEventsResponse.json();
            assert.equal(locationEventsResponse.status, 200);
            assert.ok(
                locationEventsResult.data.every(
                    (listedEvent) =>
                        listedEvent._id !== String(deletedEvent._id)
                )
            );
            assert.equal(
                locationEventsResult.pagination.totalRecords,
                await Event.countDocuments({
                    locationId: deletedEvent.locationId,
                    isDeleted: false
                })
            );
            const locationDetailResponse = await authenticatedFetch(
                `/api/locations/${deletedEvent.locationId}`
            );
            const locationDetail = await locationDetailResponse.json();
            assert.equal(locationDetailResponse.status, 200);
            assert.equal(
                locationDetail.location._id,
                String(deletedEvent.locationId)
            );
            assert.ok(Array.isArray(locationDetail.events));
            assert.equal(
                locationDetail.data.eventCount,
                await Event.countDocuments({
                    locationId: deletedEvent.locationId,
                    isDeleted: false
                })
            );

            const testLocation = await Location.create({
                sourceId: "integration-test-location",
                name: "Integration Test Location",
                district: "Test District",
                latitude: 22.3,
                longitude: 114.2,
                geo: {
                    type: "Point",
                    coordinates: [114.2, 22.3]
                }
            });

            await Event.collection.dropIndex("importKey_1");
            await Event.collection.createIndex(
                { importKey: 1 },
                { unique: true }
            );
            await Event.ensureEventIndexes();

            const manualEventResponse = await adminFetch(
                "/api/events",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: "Manually created event",
                        locationId: testLocation._id.toString(),
                        startDate: "2026-02-01",
                        startTime: "09:00",
                        description: "Created outside the LCSD import.",
                        fee: 15
                    })
                }
            );
            const manualEventResult = await manualEventResponse.json();
            assert.equal(manualEventResponse.status, 201);
            assert.equal(
                manualEventResult.data.locationId._id,
                testLocation._id.toString()
            );
            const manualEvent = await Event.findById(
                manualEventResult.data._id
            );
            assert.equal(manualEvent.importKey, undefined);
            assert.equal(manualEvent.provider, "Administrator");

            const secondManualEvent = await Event.create({
                title: "Another manually created event",
                locationId: testLocation._id,
                startDate: new Date("2026-02-02T00:00:00.000Z"),
                endDate: new Date("2026-02-02T00:00:00.000Z"),
                startTime: "09:00",
                endTime: "10:00",
                description: "Also created outside the LCSD import.",
                provider: "Administrator"
            });
            assert.equal(manualEvent.importKey, undefined);
            assert.equal(secondManualEvent.importKey, undefined);

            await importGovernmentData();
            await connectToDatabase();

            const refreshedManualEvent = await Event.findById(
                manualEvent._id
            ).lean();
            assert.equal(
                refreshedManualEvent.title,
                "Manually created event"
            );
            assert.equal(
                refreshedManualEvent.provider,
                "Administrator"
            );
            const manualEditResponse = await adminFetch(
                `/api/events/${manualEvent._id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: "Edited manual event",
                        fee: null
                    })
                }
            );
            const manualEditResult = await manualEditResponse.json();
            assert.equal(manualEditResponse.status, 200);
            assert.equal(manualEditResult.data.fee, null);
            assert.equal(
                (await Event.findById(manualEvent._id)).importKey,
                undefined
            );
            await importGovernmentData();
            await connectToDatabase();
            const refreshedManualEdit = await Event.findById(
                manualEvent._id
            );
            assert.equal(refreshedManualEdit.fee, null);
            assert.equal(refreshedManualEdit.importKey, undefined);
            assert.equal(
                refreshedManualEdit.title,
                "Edited manual event"
            );
            const manualDeleteResponse = await adminFetch(
                `/api/events/${manualEvent._id}`,
                { method: "DELETE" }
            );
            assert.equal(manualDeleteResponse.status, 200);
            await importGovernmentData();
            await connectToDatabase();
            assert.equal(
                (await Event.findById(manualEvent._id)).isDeleted,
                true
            );

            assert.equal(
                (await Location.findById(testLocation._id)).name,
                "Integration Test Location"
            );
            await Location.findByIdAndUpdate(testLocation._id, {
                $set: { district: "Updated Test District" }
            });
            assert.equal(
                (
                    await Location.findById(testLocation._id)
                ).district,
                "Updated Test District"
            );

            const user = await User.create({
                username: "integration-test-user",
                password: "integration-password",
                role: "user"
            });

            assert.match(user.passwordHash, /^\$2[aby]\$/);
            assert.notEqual(
                user.passwordHash,
                "integration-password"
            );

            assert.equal(
                (await User.findById(user._id)).username,
                "integration-test-user"
            );
            await User.findByIdAndUpdate(user._id, {
                $set: { role: "admin" }
            });
            assert.equal(
                (await User.findById(user._id)).role,
                "admin"
            );

            const comment = await Comment.create({
                userId: user._id,
                locationId: location._id,
                content: "Database integration test"
            });
            const favourite = await Favourite.create({
                userId: user._id,
                locationId: location._id
            });

            assert.equal(comment.content, "Database integration test");
            assert.ok(favourite.createdAt instanceof Date);
            const populatedComment = await Comment.findById(
                comment._id
            )
                .populate("userId")
                .populate("locationId");
            assert.equal(
                populatedComment.userId.username,
                "integration-test-user"
            );
            assert.equal(
                populatedComment.locationId.name,
                location.name
            );
            await Comment.findByIdAndUpdate(comment._id, {
                $set: { content: "Updated integration comment" }
            });
            assert.equal(
                (
                    await Comment.findById(comment._id)
                ).content,
                "Updated integration comment"
            );
            assert.equal(
                (await Favourite.findById(favourite._id)).userId.toString(),
                user._id.toString()
            );
            await assert.rejects(
                Favourite.create({
                    userId: user._id,
                    locationId: location._id
                }),
                (error) => error.code === 11000
            );

            const testEvent = await Event.create({
                importKey: "integration-test-event",
                title: "Integration Test Event",
                locationId: testLocation._id,
                startDate: new Date("2026-01-01T00:00:00.000Z"),
                endDate: new Date("2026-01-01T00:00:00.000Z"),
                startTime: "09:00",
                endTime: "10:00",
                description: "Integration test event",
                provider: DATASET_PROVIDER
            });
            assert.equal(
                (await Event.findById(testEvent._id)).title,
                "Integration Test Event"
            );
            await Event.findByIdAndUpdate(testEvent._id, {
                $set: { title: "Updated Integration Test Event" }
            });
            assert.equal(
                (await Event.findById(testEvent._id)).title,
                "Updated Integration Test Event"
            );

            await assert.rejects(
                Location.create({
                    name: location.name,
                    district: location.district,
                    latitude: location.latitude,
                    longitude: location.longitude,
                    geo: location.geo
                }),
                (error) => error.code === 11000
            );

            await assert.rejects(
                Event.create({
                    importKey: event.importKey,
                    title: event.title,
                    locationId: location._id,
                    startDate: event.startDate,
                    endDate: event.endDate,
                    startTime: event.startTime,
                    endTime: event.endTime,
                    description: event.description,
                    provider: event.provider
                }),
                (error) => error.code === 11000
            );

            await Comment.findByIdAndDelete(comment._id);
            await Favourite.findByIdAndDelete(favourite._id);
            await Event.findByIdAndDelete(testEvent._id);
            await Location.findByIdAndDelete(testLocation._id);
            await User.findByIdAndDelete(user._id);

            assert.equal(
                await Comment.findById(comment._id),
                null
            );
            assert.equal(
                await Favourite.findById(favourite._id),
                null
            );
            assert.equal(
                await Event.findById(testEvent._id),
                null
            );
            assert.equal(
                await Location.findById(testLocation._id),
                null
            );
            assert.equal(
                await User.findById(user._id),
                null
            );

            const metadata =
                await Metadata.findOneAndUpdate(
                    {},
                    {
                        $set: {
                            lastUpdatedAt: new Date("2000-01-01"),
                            lastChangeSource: "government-import"
                        }
                    },
                    { new: true }
                );

            await Event.findByIdAndUpdate(event._id, {
                $set: { title: "Updated by integration test" }
            });

            const refreshedMetadata =
                await Metadata.findById(metadata._id);

            assert.equal(
                refreshedMetadata.lastChangeSource,
                "application"
            );
            assert.ok(
                refreshedMetadata.lastUpdatedAt >
                    new Date("2000-01-01")
            );

            await Metadata.findByIdAndDelete(metadata._id);
            assert.equal(
                    await Metadata.findById(metadata._id),
                    null
            );

            const actualIndexes =
                await Favourite.collection.indexes();

            assert.ok(
                actualIndexes.some(
                    (index) =>
                        index.unique &&
                        index.key.userId === 1 &&
                        index.key.locationId === 1
                )
            );

            const eventIndexes = await Event.collection.indexes();
            assert.ok(
                eventIndexes.some(
                    (index) =>
                        index.unique &&
                        index.sparse &&
                        index.key.importKey === 1
                )
            );
        } finally {
            if (mongoose.connection.readyState !== 0) {
                await mongoose.connection.dropDatabase();
                await disconnectFromDatabase();
            }

            if (originalUri === undefined) {
                delete process.env.MONGODB_URI;
            } else {
                process.env.MONGODB_URI = originalUri;
            }
        }
    }
);
