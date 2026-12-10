# MongoDB Database

The database layer uses the existing Mongoose connection module at
`server/src/config/database.js`. Set `MONGODB_URI` before running scripts.
The existing Codespaces configuration provides MongoDB 8.0.13 as the
`mongodb` service; from the devcontainer, the example URI is
`mongodb://mongodb:27017/sports_activity_locator`.

## Collections

| Collection | Purpose and important fields |
| --- | --- |
| `locations` | LCSD sports centres: unique `name`, government `sourceId`, `district`, `latitude`, `longitude`, GeoJSON `geo` Point, and optional `address`. Includes district/name and 2dsphere indexes. |
| `events` | Programmes: unique `importKey`, optional government `sourceId`, `title`, `locationId` reference, `startDate`, `endDate`, `days`, `startTime`, `endTime`, `description`, `provider`, and supported activity details. Indexed by location/date. |
| `users` | `username`, bcrypt `passwordHash` (excluded from ordinary query projections), and `role` (`user` or `admin`). Usernames are unique and normalized to lowercase. |
| `comments` | `userId` and `locationId` references, non-empty `content`, and `createdAt`. Indexed for location and user timelines. |
| `favourites` | `userId` and `locationId` references and `createdAt`. A unique compound index prevents duplicate user/location pairs. |
| `metadata` | A single `lcsd-recreation-programmes` record with `lastUpdatedAt` and `lastChangeSource`. |

Mongoose references support `populate`; MongoDB does not enforce foreign keys.
The application should verify referenced users and locations exist when
creating comments, favourites, or events.

## Example document shapes

The location and event values below are from the downloaded official
snapshots; ObjectIds and user-generated data are illustrative placeholders.

```js
// locations
{
    sourceId: "SC.100",
    name: "Kwun Chung Sports Centre",
    district: "Yau Tsim Mong",
    latitude: 22.30443616,
    longitude: 114.16825637,
    geo: {
        type: "Point",
        coordinates: [114.16825637, 22.30443616]
    },
    address: "5/F - 7/F, 17 Bowring Street, Jordon"
}

// events
{
    sourceId: "YTM260861HCP",
    importKey: "lcsd-activity:YTM260861HCP",
    title: "Horticultural Seminar - Chinese New Year Floral Workshop",
    locationId: ObjectId("<location ObjectId>"),
    startDate: ISODate("2027-01-30T00:00:00.000Z"),
    endDate: ISODate("2027-01-30T00:00:00.000Z"),
    days: "Sat",
    startTime: "14:30",
    endTime: "16:30",
    description: "Activity type: Horticultural Programmes. Target group: General. Age range: 6 to 199. Fee: 30. Schedule: days Sat, dates 2027-01-30 to 2027-01-30, time 14:30 to 16:30",
    provider: "Leisure and Cultural Services Department",
    activityType: "Horticultural Programmes",
    targetGroup: "General",
    minAge: 6,
    maxAge: 199,
    fee: 30
}

// users: the stored field must contain a real bcrypt hash.
{
    username: "sample-user",
    passwordHash: "<bcrypt hash>",
    role: "user"
}

// comments
{
    userId: ObjectId("<user ObjectId>"),
    locationId: ObjectId("<location ObjectId>"),
    content: "Illustrative user comment",
    createdAt: ISODate("...")
}

// favourites
{
    userId: ObjectId("<user ObjectId>"),
    locationId: ObjectId("<location ObjectId>"),
    createdAt: ISODate("...")
}

// metadata
{
    datasetKey: "lcsd-recreation-programmes",
    lastUpdatedAt: ISODate("..."),
    lastChangeSource: "government-import"
}
```

User creation must set the model's transient `password` virtual; validation
hashes it with the existing `bcrypt` dependency. Only `passwordHash` is stored:

```js
const user = await User.create({
    username: "sample-user",
    password: "a-plain-password-is-never-persisted",
    role: "user"
});
```

Do not pass plaintext passwords to update queries or persist them in another
field. Authentication and password-verification routes are outside this
database layer.

## Government datasets and selected venues

The original source snapshots are stored under `server/datasets/source/`:

- `community-recreation-sports-programmes.json` — LCSD JSON feed:
  <https://data.smartplay.lcsd.gov.hk/rest/cms/api/v1/publ/contents/open-data/activity-prog/file>
- `sports-centres.geojson` — CSDI GeoJSON WFS for dataset
  `lcsd_rcd_1629267205215_31341`:
  <https://portal.csdi.gov.hk/server/services/common/lcsd_rcd_1629267205215_31341/MapServer/WFSServer?service=wfs&request=GetFeature&typenames=SC&outputFormat=geojson&count=500>

Both files were downloaded from those official endpoints on 10 December 2026.
The original activity JSON contains 6,161 records and the GeoJSON contains
106 sports-centre features.

`server/src/scripts/preprocessGovernmentData.js` holds the manually selected
venue allowlist (exactly 10 names). It matches each `EN_VENUE` to the exact
GeoJSON `properties.NameEN`, then checks the feature's GeoJSON Point,
coordinate bounds, optional latitude/longitude property consistency, activity
completeness, and at least three activities per selected venue. Coordinates
are read from `[longitude, latitude]` in the GeoJSON geometry.

For activity descriptions, non-empty `EN_NOTES` values are preserved (arrays
are joined with `; `). When notes are empty, the description is composed only
from available activity type, target group, ages, fee, and schedule fields.
No missing values are invented. The provider is set to
`Leisure and Cultural Services Department`, as the activity feed has no
event-level presenter.

The current snapshots contain 785 selected activities. Venue activity counts
are checked at import time rather than inferred from a fixed expected count.
The preprocessor rejects missing/ambiguous venue matches, invalid
coordinates, invalid schedules, duplicate activity identifiers, and venues
with fewer than three activities before any database writes occur.

## Initialize and import

1. Start the existing MongoDB service. For Codespaces, open the repository in
   its configured devcontainer. For a local MongoDB instance, set
   `MONGODB_URI` to that instance's database URI.
2. From the repository root, initialize the server's dependencies if needed:

   ```sh
   npm ci --prefix server
   ```

3. Run the import before starting the API:

   ```sh
   cd server
   node src/scripts/importGovernmentData.js
   ```

The import validates the complete source data first, creates indexes for all
six collections, upserts selected locations by government source ID and
events by `importKey`, then updates metadata. Re-running it updates the same
documents instead of duplicating them. It does not delete records removed
from a later government feed.

No existing server startup files or package scripts are changed. Therefore,
the import is a one-time/manual pre-start step and must be run again when
refreshing the saved government data files.

## Metadata updates

Imports call the reusable helper after their writes:

```js
await Metadata.touchDatasetUpdatedAt({
    source: "government-import"
});
```

Normal Mongoose document saves, inserts, updates, replacements and deletes on
the `Location` and `Event` models update the timestamp automatically. If the
backend team writes events or locations with `bulkWrite` (which bypasses
Mongoose middleware), call the helper after a successful operation:

```js
await Event.bulkWrite(operations);
await Metadata.touchDatasetUpdatedAt({
    source: "application"
});
```

Admin event routes/controllers are not included here and should invoke this
helper after successful bulk modifications. The timestamp is global to the
imported recreation-programme dataset; user/comment/favourite changes do not
change it.

## Database tests

Preprocessing and schema tests use Node's built-in test runner:

```sh
cd server
node --test test/database.test.js
```

MongoDB integration tests (CRUD, references/populate, actual indexes,
duplicate prevention, timestamp hooks, and two consecutive imports) run only
when `MONGODB_TEST_URI` is set. Tests derive a uniquely named temporary
database from that URI and drop only that temporary test database:

```sh
cd server
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/sports_activity_locator \
    node --test test/database.test.js
```

The official source snapshots and the scripts can also be inspected or
processed without a database connection by running the non-integration tests.
