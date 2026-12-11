import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import LoadingMessage from "../components/LoadingMessage.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import EventDetailsModal from "../components/admin/EventDetailsModal.jsx";
import EmptyState from "../components/EmptyState.jsx";

import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/useAuth.js";

function AdminPage() {
    const { user } = useAuth();

    const [statistics, setStatistics] = useState({
        events: null,
        locations: null,
        users: null
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [serverOnline, setServerOnline] = useState(null);

    const [upcomingEvents, setUpcomingEvents] = useState([]);

    const [upcomingLoading, setUpcomingLoading] = useState(true);

    const [upcomingError, setUpcomingError] = useState("");

    const [viewingEvent, setViewingEvent] = useState(null);

    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            setLoading(true);
            setError("");

            try {
                const [
                    eventsResult,
                    locationsResult,
                    usersResult
                ] = await Promise.all([
                    apiRequest("/events?page=1&limit=1"),
                    apiRequest("/locations/options"),
                    apiRequest("/users")
                ]);

                if (!active) {
                    return;
                }

                setStatistics({
                    events:
                        eventsResult.pagination.totalRecords,

                    locations:
                        locationsResult.data.length,

                    users:
                        usersResult.data.length
                });
            } catch (requestError) {
                if (active) {
                    setError(requestError.message);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        async function checkServer() {
            try {
                await apiRequest("/health");

                if (active) {
                    setServerOnline(true);
                }
            } catch {
                if (active) {
                    setServerOnline(false);
                }
            }
        }

        loadDashboard();
        checkServer();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
            let active = true;

            async function loadUpcomingEvents() {
                setUpcomingLoading(true);
                setUpcomingError("");

                try {
                    const today = new Date()
                        .toLocaleDateString("en-CA", {
                            timeZone: "Asia/Hong_Kong",
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit"
                        });

                    const params = new URLSearchParams({
                        page: "1",
                        limit: "5",
                        startDate: today,
                        sortBy: "startDate",
                        sortOrder: "asc"
                    });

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

                    setUpcomingEvents(result.data);
                } catch (error) {
                    if (active) {
                        setUpcomingError(error.message);
                    }
                } finally {
                    if (active) {
                        setUpcomingLoading(false);
                    }
                }
            }

            loadUpcomingEvents();

            return () => {
                active = false;
            };
        }, []);

    return (
        <section className="admin-page">
            <PageHeader
                title="Administration Dashboard"
                description="Overview of sports activities, locations, and registered users."
            />

            <AdminNavigation />

            {/* Statistics */}

            <section className="admin-overview">
                <h2>Overview</h2>

                {loading ? (
                    <LoadingMessage
                        message="Loading dashboard statistics..."
                    />
                ) : error ? (
                    <ErrorMessage message={error} />
                ) : (
                    <div className="admin-stats-grid">

                        <article className="admin-stat-card">
                            <span className="admin-stat-label">
                                Total Events
                            </span>

                            <strong className="admin-stat-value">
                                {statistics.events}
                            </strong>

                            <span className="admin-stat-description">
                                Active sports activities
                            </span>
                        </article>

                        <article className="admin-stat-card">
                            <span className="admin-stat-label">
                                Total Locations
                            </span>

                            <strong className="admin-stat-value">
                                {statistics.locations}
                            </strong>

                            <span className="admin-stat-description">
                                Available sports centres
                            </span>
                        </article>

                        <article className="admin-stat-card">
                            <span className="admin-stat-label">
                                Total Users
                            </span>

                            <strong className="admin-stat-value">
                                {statistics.users}
                            </strong>

                            <span className="admin-stat-description">
                                Registered accounts
                            </span>
                        </article>

                    </div>
                )}
            </section>


            {/* Management Shortcuts */}

            <section className="admin-management-section">
                <h2>Management</h2>

                <div className="admin-dashboard-grid">

                    <article className="admin-dashboard-card">
                        <h3>Event Management</h3>

                        <p>
                            Create, edit, search, and manage
                            sports activities across locations.
                        </p>

                        <Link
                            to="/admin/events"
                            className="admin-action-link"
                        >
                            Manage Events
                        </Link>
                    </article>

                    <article className="admin-dashboard-card">
                        <h3>User Management</h3>

                        <p>
                            Manage registered users,
                            administrator permissions,
                            and account information.
                        </p>

                        <Link
                            to="/admin/users"
                            className="admin-action-link"
                        >
                            Manage Users
                        </Link>
                    </article>

                </div>
            </section>

            {/* Upcoming Activities */}

            <section className="admin-upcoming-section">
                <div className="admin-section-heading">
                    <div>
                        <h2>Upcoming Activities</h2>

                        <p>
                            A quick overview of the next scheduled
                            recreational programmes.
                        </p>
                    </div>

                    <Link
                        to="/admin/events"
                        className="admin-section-link"
                    >
                        Manage Events
                    </Link>
                </div>

                {upcomingLoading ? (
                    <LoadingMessage
                        message="Loading upcoming activities..."
                    />
                ) : upcomingError ? (
                    <ErrorMessage
                        message={upcomingError}
                    />
                ) : upcomingEvents.length === 0 ? (
                    <EmptyState
                        title="No upcoming activities"
                        message="There are no scheduled activities to display."
                    />
                ) : (
                    <div className="admin-upcoming-list">
                        {upcomingEvents.map((event) => (
                            <article
                                key={event._id}
                                className="admin-upcoming-item"
                            >
                                <div className="admin-upcoming-info">
                                    <h3>{event.title}</h3>

                                    <p>
                                        {event.locationId?.name ??
                                            "Location unavailable"}
                                    </p>

                                    <div className="admin-upcoming-meta">
                                        <span>
                                            {event.startDate
                                                ? String(
                                                    event.startDate
                                                ).slice(0, 10)
                                                : "Date unavailable"}
                                        </span>

                                        <span>
                                            {event.startTime ||
                                                "Time unavailable"}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="admin-secondary-button"
                                    onClick={() =>
                                        setViewingEvent(event)
                                    }
                                >
                                    View Details
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {/* System Status */}

            <section className="admin-system-section">
                <h2>System Information</h2>

                <div className="admin-system-card">

                    <div className="admin-system-row">
                        <span>Signed in as</span>

                        <strong>
                            {user?.username ?? "Unknown"}
                        </strong>
                    </div>

                    <div className="admin-system-row">
                        <span>Account role</span>

                        <strong>
                            Administrator
                        </strong>
                    </div>

                    <div className="admin-system-row">
                        <span>Backend status</span>

                        <strong
                            className={
                                serverOnline === true
                                    ? "admin-status-online"
                                    : serverOnline === false
                                        ? "admin-status-offline"
                                        : ""
                            }
                        >
                            {serverOnline === null
                                ? "Checking..."
                                : serverOnline
                                    ? "Connected"
                                    : "Unavailable"}
                        </strong>
                    </div>

                </div>
            </section>

            <EventDetailsModal
                event={viewingEvent}
                onClose={() => setViewingEvent(null)}
            />
        </section>
    );
}

export default AdminPage;