# Location and Event API

The read-only Location and Event routes use the existing Mongoose models and
the server's shared MongoDB connection. The frontend should use the `/api`
base path through `client/src/services/api.js`; Vite proxies `/api` to the
Express server at `http://localhost:5000` during development.
Location routes require a signed-in session. Event read routes remain public.

All successful list and detail responses use a `data` property. Event lists
also include `pagination`. Errors use `{ "message": "..." }`.

## Locations

### `GET /api/locations`

Returns all locations, with event counts calculated from the `events`
collection for each request. Counts include active events only.
The response retains the `data` property and also includes `locations` for
the application UI.

| Query parameter | Description |
| --- | --- |
| `keyword` | Case-insensitive substring search in location names. |
| `district` | Case-insensitive exact district match. |
| `latitude`, `longitude` | Reference coordinates; both must be supplied. Latitude must be -90 to 90 and longitude -180 to 180. |
| `withinKm` | Inclusive maximum distance from the reference point. Requires both coordinates and must be non-negative. |
| `sortBy` | `name` (default), `distance`, or `eventCount`. Distance sorting requires reference coordinates. |
| `sortOrder` | `asc` (default) or `desc`. Equal sort values use `_id` ascending as a stable tie-breaker. |

Example:

```http
GET /api/locations?district=Yau%20Tsim%20Mong&latitude=22.3&longitude=114.17&withinKm=5&sortBy=distance
```

Example response:

```json
{
  "data": [
    {
      "_id": "674000000000000000000001",
      "name": "Kwun Chung Sports Centre",
      "district": "Yau Tsim Mong",
      "latitude": 22.30443616,
      "longitude": 114.16825637,
      "address": "5/F - 7/F, 17 Bowring Street, Jordon",
      "eventCount": 78,
      "distanceKm": 0.612
    }
  ]
}
```

Distance uses the Haversine formula and an Earth radius of 6,371.0088 km.
`distanceKm` is rounded to three decimal places in the response; original
stored coordinates are not changed. Locations without reference coordinates
omit `distanceKm`. This endpoint returns all matching locations (currently
10) and does not paginate them.

### `GET /api/locations/:id`

Returns one location, including its event count.
The response retains the `data` property and also includes `location` and
`events` fields for the application UI. The returned events exclude
soft-deleted records.

```http
GET /api/locations/674000000000000000000001
```

Example response:

```json
{
  "data": {
    "_id": "674000000000000000000001",
    "name": "Kwun Chung Sports Centre",
    "district": "Yau Tsim Mong",
    "latitude": 22.30443616,
    "longitude": 114.16825637,
    "address": "5/F - 7/F, 17 Bowring Street, Jordon",
    "eventCount": 78
  }
}
```

### `GET /api/locations/:id/events`

Returns a page of events associated with the location's `locationId`.
Soft-deleted events are excluded before pagination and total-count calculation.
Pagination parameters are the same as for `GET /api/events`; defaults are
`page=1` and `limit=20`, with a maximum limit of 100. Sorting supports
`title`, `startDate` (default), `endDate`, `activityType`, and `provider`.

```http
GET /api/locations/674000000000000000000001/events?page=1&limit=10&sortBy=startDate&sortOrder=asc
```

## Events

### `GET /api/events`

Filters are applied in MongoDB before pagination. Filters can be combined.
Soft-deleted events are excluded from lists, pagination totals, and detail
responses.

| Query parameter | Description |
| --- | --- |
| `keyword` | Case-insensitive substring search in `title`, `description`, `provider`, and `activityType`. |
| `locationId` | Filter by a valid Location ObjectId. |
| `activityType` | Case-insensitive exact activity type match. |
| `startDate` | Inclusive lower bound on the event's `startDate`. |
| `endDate` | Inclusive upper bound on the event's `startDate`. Must be on or after `startDate`. Dates accept ISO 8601 date (`YYYY-MM-DD`) or date-time values. |
| `page` | One-based page number; default `1`. |
| `limit` | Records per page; default `20`, maximum `100`. |
| `sortBy` | `startDate` (default), `title`, `endDate`, `activityType`, or `provider`. |
| `sortOrder` | `asc` (default) or `desc`. Ties are consistently ordered by `_id` ascending. |

```http
GET /api/events?keyword=floral&activityType=Horticultural%20Programmes&page=1&limit=20&sortBy=startDate&sortOrder=asc
```

Example response:

```json
{
  "data": [
    {
      "_id": "675000000000000000000001",
      "title": "Horticultural Seminar - Chinese New Year Floral Workshop",
      "locationId": {
        "_id": "674000000000000000000001",
        "name": "Kwun Chung Sports Centre",
        "district": "Yau Tsim Mong",
        "address": "5/F - 7/F, 17 Bowring Street, Jordon",
        "latitude": 22.30443616,
        "longitude": 114.16825637
      },
      "startDate": "2027-01-30T00:00:00.000Z",
      "endDate": "2027-01-30T00:00:00.000Z",
      "startTime": "14:30",
      "endTime": "16:30",
      "description": "Activity details...",
      "provider": "Leisure and Cultural Services Department",
      "activityType": "Horticultural Programmes"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalRecords": 785,
    "totalPages": 40,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

The event list populates `locationId` with only the associated location's
name, district, address, latitude, and longitude. It does not retrieve the
entire Event collection; only the requested page is returned.

### `GET /api/events/:id`

Returns one complete event document with the same selected location details
populated at `locationId`.

```http
GET /api/events/675000000000000000000001
```

## Relationship and errors

`Event.locationId` is the only Event-to-Location relationship. It references
`Location._id`; event lists for a location use this reference field.

| Status | Example response | When |
| --- | --- | --- |
| `400 Bad Request` | `{ "message": "Location id must be a valid ObjectId." }` | Invalid ObjectId, unsupported query, invalid range, pagination, sorting, or coordinate parameter. |
| `401 Unauthorized` | `{ "message": "Please log in to continue." }` | A Location route is requested without a signed-in session. |
| `404 Not Found` | `{ "message": "Location not found." }` | A valid location ID has no matching document. |
| `404 Not Found` | `{ "message": "Event not found." }` | A valid event ID has no matching document. |
| `500 Internal Server Error` | `{ "message": "..." }` | Database or unexpected server error. |

For frontend calls, pass a path beginning with `/locations` or `/events` to
the shared `apiRequest` helper; it adds the configured `/api` base URL. For
example:

```js
apiRequest("/events?page=1&limit=20");
apiRequest("/locations?keyword=Kwun&sortBy=name");
```

## Admin write route integration

Member 2's session authentication and `requireAdmin` middleware are available,
but this API does not yet expose Event write routes. Imported-event overrides
are persisted separately by stable `importKey` in `event_overrides`; the
importer refreshes source fields and then reapplies permitted saved overrides.
A `deleted` override marks its Event `isDeleted` and the importer never
reactivates that key. Events without an `importKey` are not touched by the
LCSD importer.

Once authenticated Admin CRUD routes are implemented, call
`Metadata.touchDatasetUpdatedAt({ source: "application" })` after a successful
bulk write (Mongoose model middleware already handles ordinary model saves and
supported update/delete operations). Protect them with the existing
`requireAdmin` middleware.
