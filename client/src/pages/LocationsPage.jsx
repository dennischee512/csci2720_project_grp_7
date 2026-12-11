import { useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import LoadingMessage from "../components/LoadingMessage.jsx";
import LocationMap from "../components/LocationMap.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiRequest } from "../services/api";
import { Link } from "react-router-dom";

const DEFAULT_DISTANCE_KM = "5";

function getGeolocationErrorMessage(error) {
    if (error.code === 1) {
        return "Location permission was denied. You can still browse all locations.";
    }
    if (error.code === 2) {
        return "Your current location is unavailable. You can still browse all locations.";
    }
    if (error.code === 3) {
        return "Getting your current location timed out. You can still browse all locations.";
    }
    return "Could not get your current location. You can still browse all locations.";
}

function LocationsPage() {
    const [allLocations, setAllLocations] = useState([]);
    const [locations, setLocations] = useState([]);
    const [locationsLoaded, setLocationsLoaded] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [keyword, setKeyword] = useState("");
    const [area, setArea] = useState("All areas");
    const [withinKm, setWithinKm] = useState(DEFAULT_DISTANCE_KM);
    const [currentPosition, setCurrentPosition] = useState(null);
    const [geolocationMessage, setGeolocationMessage] = useState("");
    const [geolocationMessageType, setGeolocationMessageType] =
        useState("status");
    const [geolocationDenied, setGeolocationDenied] = useState(false);
    const [geolocationUnavailable, setGeolocationUnavailable] =
        useState(false);
    const [locating, setLocating] = useState(false);
    const [view, setView] = useState("list");
    const [sortBy, setSortBy] = useState("name");
    const [sortOrder, setSortOrder] = useState("asc");

    useEffect(() => {
        let active = true;

        apiRequest("/locations")
            .then((data) => {
                if (!active) {
                    return;
                }
                setAllLocations(data.locations);
                setLocations(data.locations);
                setLocationsLoaded(true);
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!locationsLoaded) {
            return undefined;
        }

        const parameters = new URLSearchParams();

        // District filter
        if (area !== "All areas") {
            parameters.set("district", area);
        }

        // Sorting
        parameters.set("sortBy", sortBy);
        parameters.set("sortOrder", sortOrder);

        // Geolocation and distance filtering
        if (currentPosition) {
            parameters.set(
                "latitude",
                String(currentPosition.latitude)
            );

            parameters.set(
                "longitude",
                String(currentPosition.longitude)
            );

            if (withinKm !== "") {
                const distance = Number(withinKm);

                if (
                    !Number.isFinite(distance) ||
                    distance < 0
                ) {
                    setError(
                        "Distance must be zero or a positive number."
                    );

                    setLoading(false);
                    return undefined;
                }

                parameters.set(
                    "withinKm",
                    String(distance)
                );
            }
        }

        // Safety check for distance sorting
        if (
            sortBy === "distance" &&
            !currentPosition
        ) {
            setError(
                "Please share your location before sorting by distance."
            );

            setLoading(false);
            return undefined;
        }

        let active = true;

        setLoading(true);
        setError("");

        apiRequest(
            `/locations?${parameters.toString()}`
        )
            .then((data) => {
                if (active) {
                    setLocations(data.locations);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [
        allLocations,
        area,
        currentPosition,
        locationsLoaded,
        withinKm,
        sortBy,
        sortOrder
    ]);

    const areas = useMemo(
        () => [
            "All areas",
            ...new Set(
                allLocations
                    .map((location) => location.district)
                    .filter(Boolean)
            )
        ],
        [allLocations]
    );
    const visibleLocations = useMemo(
        () => locations.filter((location) =>
            `${location.name} ${location.address || ""}`
                .toLowerCase()
                .includes(keyword.toLowerCase())
        ),
        [keyword, locations]
    );

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            setGeolocationUnavailable(true);
            setGeolocationMessageType("error");
            setGeolocationMessage(
                "Geolocation is not available in this browser. You can still browse all locations."
            );
            return;
        }

        setLocating(true);
        setGeolocationMessage("");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setCurrentPosition({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });
                setGeolocationMessageType("status");
                setGeolocationMessage(
                    "Showing locations within the selected distance."
                );
                setLocating(false);
            },
            (geolocationError) => {
                setCurrentPosition(null);
                setSortBy("name");
                setSortOrder("asc");
                if (geolocationError.code === 1) {
                    setGeolocationDenied(true);
                }
                setGeolocationMessageType("error");
                setGeolocationMessage(
                    getGeolocationErrorMessage(geolocationError)
                );
                setLocating(false);
            },
            {
                enableHighAccuracy: false,
                maximumAge: 300000,
                timeout: 10000
            }
        );
    }

    function resetFilters() {
        setKeyword("");
        setArea("All areas");
        setWithinKm(DEFAULT_DISTANCE_KM);

        setSortBy("name");
        setSortOrder("asc");

        setCurrentPosition(null);
        setGeolocationMessage("");

        setError("");
    }

    return (
        <section>
            <PageHeader
                title="Sports Locations"
                description="Browse sports centres, find nearby venues, and discover available activities."
            />

            <div className="filter-bar location-filter-bar">
                <label>
                    Search
                    <input
                        value={keyword}
                        onChange={(event) => setKeyword(event.target.value)}
                        placeholder="Search location..."
                    />
                </label>
                <label>
                    District
                    <select
                        value={area}
                        onChange={(event) => setArea(event.target.value)}
                    >
                        {areas.map((district) => (
                            <option key={district}>{district}</option>
                        ))}
                    </select>
                </label>
                <label>
                    Sort By

                    <select
                        value={`${sortBy}:${sortOrder}`}
                        onChange={(event) => {
                            const [field, order] = event.target.value.split(":");

                            setSortBy(field);
                            setSortOrder(order);
                        }}
                    >
                        <option value="name:asc">
                            Location Name (A–Z)
                        </option>

                        <option value="name:desc">
                            Location Name (Z–A)
                        </option>

                        <option value="eventCount:desc">
                            Number of Events (Most First)
                        </option>

                        <option value="eventCount:asc">
                            Number of Events (Fewest First)
                        </option>

                        <option
                            value="distance:asc"
                            disabled={!currentPosition}
                        >
                            Distance (Nearest First)
                        </option>

                        <option
                            value="distance:desc"
                            disabled={!currentPosition}
                        >
                            Distance (Farthest First)
                        </option>
                    </select>
                </label>
                <label>
                    Within distance (km)
                    <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={withinKm}
                        disabled={!currentPosition}
                        onChange={(event) => setWithinKm(event.target.value)}
                    />
                </label>
                <div className="location-filter-actions">
                    <button
                        className="primary-button"
                        type="button"
                        onClick={useCurrentLocation}
                        disabled={
                            locating ||
                            geolocationDenied ||
                            geolocationUnavailable
                        }
                    >
                        {locating
                            ? "Finding you..."
                            : geolocationDenied
                                ? "Location access denied"
                                : "Use my current location"}
                    </button>
                    <button
                        className="secondary-button"
                        type="button"
                        onClick={resetFilters}
                    >
                        Reset filters
                    </button>
                </div>
            </div>

            {geolocationMessage && (
                <div
                    className={
                        geolocationMessageType === "error"
                            ? "status-message error-message location-feedback"
                            : "status-message success-message location-feedback"
                    }
                    role={
                        geolocationMessageType === "error"
                            ? "alert"
                            : "status"
                    }
                    aria-live="polite"
                >
                    {geolocationMessage}
                </div>
            )}

            <div className="location-view-toolbar">
                <p aria-live="polite">
                    {loading
                        ? "Loading locations..."
                        : `Showing ${visibleLocations.length} of ${allLocations.length} locations`}
                </p>
                <div
                    className="location-view-toggle"
                    role="group"
                    aria-label="Location view"
                >
                    <button
                        type="button"
                        className={
                            view === "list"
                                ? "primary-button"
                                : "secondary-button"
                        }
                        aria-pressed={view === "list"}
                        onClick={() => setView("list")}
                    >
                        List View
                    </button>
                    <button
                        type="button"
                        className={
                            view === "map"
                                ? "primary-button"
                                : "secondary-button"
                        }
                        aria-pressed={view === "map"}
                        onClick={() => setView("map")}
                    >
                        Map View
                    </button>
                </div>
            </div>

            {error ? (
                <ErrorMessage message={error} />
            ) : loading ? (
                <LoadingMessage message="Loading locations..." />
            ) : visibleLocations.length === 0 ? (
                <EmptyState
                    title="No locations match your filters"
                    message="Try a different search, district, or distance."
                />
            ) : view === "map" ? (
                <LocationMap locations={visibleLocations} />
            ) : (
                <div className="table-card">
                    <div className="location-table-header">
                        <span>Location</span>
                        <span>District</span>
                        <span>Events</span>
                    </div>
                    {visibleLocations.map((location) => (
                        <Link
                            className="location-table-row"
                            to={`/locations/${location._id}`}
                            key={location._id}
                        >
                            <strong>{location.name}</strong>
                            <span>{location.district}</span>
                            <span className="event-count">
                                {location.eventCount}
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    );
}

export default LocationsPage;
