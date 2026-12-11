import { useEffect, useState } from "react";

import { apiRequest } from "../services/api.js";
import LoadingMessage from "../components/LoadingMessage.jsx";
import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import ManagementTable from "../components/admin/ManagementTable.jsx";
import EventForm from "../components/admin/EventForm.jsx";
import SuccessMessage from "../components/SuccessMessage.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import EventDetailsModal from "../components/admin/EventDetailsModal.jsx";

const eventColumns = [
    {
        key: "title",
        label: "Event Title"
    },
    {
        key: "locationName",
        label: "Location"
    },
    {
        key: "startDateDisplay",
        label: "Start Date"
    },
    {
        key: "startTime",
        label: "Start Time"
    },
    {
        key: "activityType",
        label: "Activity Type"
    }
];

function AdminEventsPage() {
    const [events, setEvents] = useState([]);
    const [locations, setLocations] = useState([]);

    const [eventsLoading, setEventsLoading] = useState(true);
    const [locationsLoading, setLocationsLoading] = useState(true);

    const [eventsError, setEventsError] = useState("");
    const [locationsError, setLocationsError] = useState("");

    const [pagination, setPagination] = useState(null);
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState("");
    const [keyword, setKeyword] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const [deletingEventId, setDeletingEventId] = useState(null);
    const [viewingEvent, setViewingEvent] = useState(null);


    useEffect(() => {
        let active = true;

        async function loadLocations() {
            setLocationsLoading(true);
            setLocationsError("");

            try {
                const result = await apiRequest(
                    "/locations/options"
                );

                if (!active) {
                    return;
                }

                if (!Array.isArray(result.data)) {
                    throw new Error(
                        "Unexpected location response format."
                    );
                }

                setLocations(result.data);
            } catch (error) {
                if (active) {
                    setLocationsError(error.message);
                }
            } finally {
                if (active) {
                    setLocationsLoading(false);
                }
            }
        }

        loadLocations();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;

        async function loadEvents() {
            setEventsLoading(true);
            setEventsError("");

            try {
                const params = new URLSearchParams({
                    page: String(page),
                    limit: "20"
                });

                if (keyword) {
                    params.set("keyword", keyword);
                }

                const result = await apiRequest(
                    `/events?${params.toString()}`
                );

                if (!active) {
                    return;
                }

                if (!Array.isArray(result.data)) {
                    throw new Error(
                        "Unexpected event response format."
                    );
                }

                setEvents(result.data);
                setPagination(result.pagination);

                if (
                    result.pagination &&
                    page > Math.max(
                        result.pagination.totalPages,
                        1
                    )
                ) {
                    setPage(
                        Math.max(
                            result.pagination.totalPages,
                            1
                        )
                    );
                }
            } catch (error) {
                if (active) {
                    setEventsError(error.message);
                }
            } finally {
                if (active) {
                    setEventsLoading(false);
                }
            }
        }

        loadEvents();

        return () => {
            active = false;
        };
    }, [page, keyword, refreshKey]);

    const handleView = (event) => {
        setViewingEvent(event);
    };

    const handleCloseDetails = () => {
        setViewingEvent(null);
    };

    const handleSearch = (event) => {
        event.preventDefault();

        setPage(1);
        setKeyword(searchInput.trim());
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setKeyword("");
        setPage(1);
    };

    const handleCreate = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedEvent(null);
        setShowForm(true);
    };

    const handleEdit = (event) => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedEvent(event);
        setShowForm(true);
    };

    const handleSubmit = async (data) => {
        if (isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            if (selectedEvent) {
                // Update an existing event.
                await apiRequest(
                    `/events/${selectedEvent._id}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(data)
                    }
                );

                setSuccessMessage(
                    "Event updated successfully."
                );
            } else {
                // Create a new event.
                await apiRequest(
                    "/events",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                setSuccessMessage(
                    "Event created successfully."
                );
            }

            setShowForm(false);
            setSelectedEvent(null);

            // Reload actual MongoDB records.
            setRefreshKey(
                (previous) => previous + 1
            );
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (event) => {
        if (deletingEventId !== null) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${event.title}"?\n\nThis event will be hidden from the application.`
        );

        if (!confirmed) {
            return;
        }

        setDeletingEventId(event._id);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            await apiRequest(
                `/events/${event._id}`,
                {
                    method: "DELETE"
                }
            );

            setSuccessMessage(
                "Event deleted successfully."
            );

            setRefreshKey(
                (previous) => previous + 1
            );
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setDeletingEventId(null);
        }
    };

    const handleCancel = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setShowForm(false);
        setSelectedEvent(null);
    };

    const displayedEvents = events.map((event) => {
        const locationId =
            typeof event.locationId === "object"
                ? event.locationId?._id
                : event.locationId;

        const location = locations.find(
            (item) => item._id === locationId
        );

        return {
            ...event,

            locationName:
                event.locationId?.name ??
                location?.name ??
                "Unknown location",

            startDateDisplay:
                event.startDate
                    ? String(event.startDate).slice(0, 10)
                    : "—"
        };
    });

    return (
        <section className="admin-page">
            <PageHeader
                title="Event Management"
                description="Create, edit, and delete sports activity records."
            />

            <AdminNavigation />

            {!showForm && (
                <form
                    className="admin-search"
                    onSubmit={handleSearch}
                    role="search"
                >
                    <label htmlFor="event-search">
                        Search Events
                    </label>

                    <div className="admin-search-controls">
                        <input
                            id="event-search"
                            type="search"
                            value={searchInput}
                            onChange={(event) =>
                                setSearchInput(event.target.value)
                            }
                            placeholder="Search events..."
                        />

                        <button
                            type="submit"
                            className="admin-primary-button"
                        >
                            Search
                        </button>

                        <button
                            type="button"
                            className="admin-secondary-button"
                            onClick={handleClearSearch}
                        >
                            Clear
                        </button>
                    </div>
                </form>
            )}

            {locationsLoading && (
                <LoadingMessage
                    message="Loading locations..."
                />
            )}

            {locationsError && (
                <ErrorMessage
                    message={locationsError}
                />
            )}

            {eventsError && (
                <ErrorMessage
                    message={eventsError}
                />
            )}

            {errorMessage && (
                <ErrorMessage
                    message={errorMessage}
                />
            )}

            {successMessage && (
                <SuccessMessage
                    message={successMessage}
                />
            )}

            {!showForm && (
                <button
                    type="button"
                    className="admin-floating-create"
                    onClick={handleCreate}
                    disabled={locationsLoading || locations.length === 0}
                    title="Create a new event"
                >
                    <span
                        className="admin-floating-icon"
                        aria-hidden="true"
                    >
                        +
                    </span>

                    Create Event
                </button>
            )}

            {showForm && (
                <EventForm
                    event={selectedEvent}
                    locations={locations}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                    isSubmitting={isSubmitting}
                />
            )}

            {!showForm && pagination && !eventsLoading && !eventsError && (
                <div className="admin-pagination">
                    <p>
                        {pagination.totalRecords} events found
                    </p>

                    <div className="admin-pagination-controls">
                        <button
                            type="button"
                            className="admin-secondary-button"
                            disabled={!pagination.hasPreviousPage}
                            onClick={() =>
                                setPage((previous) => previous - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>
                            Page {pagination.page} of{" "}
                            {Math.max(pagination.totalPages, 1)}
                        </span>

                        <button
                            type="button"
                            className="admin-secondary-button"
                            disabled={!pagination.hasNextPage}
                            onClick={() =>
                                setPage((previous) => previous + 1)
                            }
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {!showForm && (
                eventsLoading ? (
                    <LoadingMessage
                        message="Loading events..."
                    />
                ) : !eventsError ? (
                    <ManagementTable
                        columns={eventColumns}
                        data={displayedEvents}
                        getRowId={(event) => event._id}
                        onView={handleView}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        emptyMessage="No events available."
                    />
                ) : null
            )}

            <EventDetailsModal
                event={viewingEvent}
                onClose={handleCloseDetails}
            />
        </section>
    );
}

export default AdminEventsPage;