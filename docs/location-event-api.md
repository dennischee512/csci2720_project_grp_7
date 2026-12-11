# Location and Event API

The Location and Event routes use the existing Mongoose models and shared
MongoDB connection. The frontend should use the `/api` base path through
`client/src/services/api.js`; Vite proxies `/api` to Express during
development. Location routes require a signed-in session. Event GET routes
remain public; Event POST, PUT, and DELETE routes require an administrator
session using the existing authentication middleware.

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

### `GET /api/locations/options`

Returns every location for an event form dropdown. The response is not
paginated and contains only MongoDB `_id` and `name`; submit the `_id` as an
event's `locationId`.

```json
{
  "data": [
    {
      "_id": "674000000000000000000001",
      "name": "Kwun Chung Sports Centre"
    }
  ]
}
```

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

Remains public and keeps its existing search, filter, sort, and pagination
behavior.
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

### `POST /api/events`

Requires an administrator session. Create a manual event; `provider` is set
by the server and no LCSD `importKey` is generated. Required fields are
`title`, `description`, `locationId`, `startDate`, and `startTime`. Optional
editable fields are `endDate`, `endTime`, `activityType`, `targetGroup`,
`minAge`, `maxAge`, `fee`, and `enrolmentMethod`.

```json
{
  "title": "Community Basketball",
  "description": "Open community session",
  "locationId": "674000000000000000000001",
  "startDate": "2026-12-20",
  "startTime": "09:00",
  "activityType": "Basketball",
  "fee": 0
}
```

Returns `201 Created` with `{ "data": <event> }`. `locationId` is populated
with the location details, including `_id` and `name`.

### `PUT /api/events/:id`

Requires an administrator session and a MongoDB event `_id`. Accepts a
partial JSON object containing one or more editable fields listed above.
Returns `200 OK` with `{ "data": <updated event> }`; `locationId` is
populated. Omitted fields are left unchanged. Explicit JSON `null` clears any
of these optional editable fields: `endDate`, `endTime`, `activityType`,
`targetGroup`, `minAge`, `maxAge`, `fee`, and `enrolmentMethod`. Numeric zero
is a valid value (for example, `"fee": 0`).

For example, this clears the event's end date and fee without changing other
fields:

```json
{
  "endDate": null,
  "fee": null
}
```

The required fields `title`, `description`, `locationId`, `startDate`, and
`startTime` cannot be set to `null`; these requests receive `400 Bad Request`
with a field-specific error. Attempts to modify system-managed fields
(including `_id`, `importKey`, `sourceId`, `sourceUrl`, `provider`, `days`,
`createdAt`, `updatedAt`, and `isDeleted`) are also rejected with
`400 Bad Request`.

For imported events, editable changes are stored in `event_overrides` by
stable `importKey` and applied after future LCSD imports. Manually created
events have no import key and are not overwritten by the importer.

### `DELETE /api/events/:id`

Requires an administrator session and a MongoDB event `_id`. Deletion is
soft: the event is excluded from all public event lists, searches, location
event lists, detail lookups, and pagination totals. Imported events receive
a persistent `deleted` override, which takes precedence over edits and
prevents reactivation on later imports. Manual events are also soft-deleted.
Returns `200 OK` with:

```json
{ "message": "Event deleted successfully." }
```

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
| `401 Unauthorized` | `{ "message": "Please log in to continue." }` | A protected Location route or Event write route is requested without a signed-in session. |
| `403 Forbidden` | `{ "message": "Administrator access is required." }` | An authenticated non-admin attempts Event POST, PUT, or DELETE. |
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

Event writes return `400` for invalid input, `401` when the caller is not
authenticated, `403` for authenticated non-admin users, and `404` when an
event is missing or soft-deleted. All error bodies use
`{ "message": "Explanation of the error" }`.
