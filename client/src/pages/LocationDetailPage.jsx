import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import LocationMap from "../components/LocationMap.jsx";
import { useAuth } from "../context/useAuth.js";
import { apiRequest } from "../services/api";

function LocationDetailPage() {
    const { locationId } = useParams();
    const { user, loading: authLoading } = useAuth();
    const [location, setLocation] = useState(null);
    const [events, setEvents] = useState([]);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState(null);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [eventsError, setEventsError] = useState("");
    const [comments, setComments] = useState([]);
    const [favourite, setFavourite] = useState(false);
    const [comment, setComment] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const mapLocations = useMemo(
        () => location ? [location] : [],
        [location]
    );

    useEffect(() => {
        if (!user) return;
        Promise.all([
            apiRequest(`/locations/${locationId}`),
            apiRequest(`/locations/${locationId}/comments`),
            apiRequest("/favourites")
        ]).then(([detail, commentData, favouriteData]) => {
            setLocation(detail.location);
            setComments(commentData.comments);
            setFavourite(favouriteData.favourites.some((item) => item._id === locationId));
        }).catch((requestError) => setError(requestError.message))
          .finally(() => setLoading(false));
    }, [locationId, user]);

    useEffect(() => {
        if (!user) {
            return;
        }

        let active = true;

        async function loadEvents() {
            setEventsLoading(true);
            setEventsError("");

            try {
                const params = new URLSearchParams({
                    page: String(page),
                    limit: "10",
                    sortBy: "startDate",
                    sortOrder: "asc"
                });

                const result = await apiRequest(
                    `/locations/${locationId}/events?${params.toString()}`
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

                // Handle a page that is no longer valid.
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
    }, [locationId, page, user]);

    useEffect(() => {
        setPage(1);
    }, [locationId]);

    async function toggleFavourite() {
        const path = `/favourites/${locationId}`;
        await apiRequest(path, { method: favourite ? "DELETE" : "POST" });
        setFavourite((current) => !current);
    }

    async function submitComment(event) {
        event.preventDefault();
        if (!comment.trim()) return;
        try {
            const data = await apiRequest(`/locations/${locationId}/comments`, {
                method: "POST",
                body: JSON.stringify({ content: comment })
            });
            setComments((items) => [data.comment, ...items]);
            setComment("");
        } catch (requestError) {
            setError(requestError.message);
        }
    }

    if (authLoading) return null;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <section>
            {error && <div className="form-error" role="alert">{error}</div>}
            {loading ? <p className="status-message loading-message">Loading location...</p> : location ? (
                <>
                    <div className="detail-heading">
                        <div>
                            <span className="auth-kicker">{location.district}</span>
                            <h1>{location.name}</h1>
                        </div>
                        <button
                            className={favourite ? "primary-button saved" : "secondary-button"}
                            type="button"
                            onClick={toggleFavourite}
                        >
                            {favourite ? "Saved to favourites" : "Add to favourites"}
                        </button>
                    </div>

                    <section
                        className="content-card location-detail-map"
                        aria-label={`Map of ${location.name}`}
                    >
                        <h2>Location map</h2>
                        <LocationMap locations={mapLocations} />
                    </section>

                    <div className="detail-grid">
                        <article className="content-card">
                            <h2>Activities</h2>

                            {eventsLoading ? (
                                <p
                                    className="status-message loading-message"
                                    role="status"
                                >
                                    Loading activities...
                                </p>
                            ) : eventsError ? (
                                <p
                                    className="form-error"
                                    role="alert"
                                >
                                    {eventsError}
                                </p>
                            ) : (
                                <>
                                    {/* Pagination above the list */}

                                    {pagination && (
                                        <div className="location-events-pagination">
                                            <p>
                                                {pagination.totalRecords} activities found
                                            </p>

                                            {pagination.totalPages > 1 && (
                                                <div className="location-events-pagination-controls">
                                                    <button
                                                        type="button"
                                                        className="secondary-button"
                                                        disabled={!pagination.hasPreviousPage}
                                                        onClick={() =>
                                                            setPage((previous) =>
                                                                Math.max(1, previous - 1)
                                                            )
                                                        }
                                                    >
                                                        Previous
                                                    </button>

                                                    <span>
                                                        Page {pagination.page} of{" "}
                                                        {pagination.totalPages}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        className="secondary-button"
                                                        disabled={!pagination.hasNextPage}
                                                        onClick={() =>
                                                            setPage((previous) =>
                                                                previous + 1
                                                            )
                                                        }
                                                    >
                                                        Next
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Activity list */}

                                    {events.length === 0 ? (
                                        <p>No activities are currently listed.</p>
                                    ) : (
                                        <div className="event-list">
                                            {events.map((item) => (
                                                <div
                                                    className="event-row"
                                                    key={item._id}
                                                >
                                                    <h3>{item.title}</h3>

                                                    <p>{item.description}</p>

                                                    <span>
                                                        {item.startTime || "Time unavailable"}
                                                        {" – "}
                                                        {item.endTime || "Time unavailable"}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </article>

                        <aside className="content-card comment-card">
                            <h2>Comments</h2>
                            <form className="comment-form" onSubmit={submitComment}>
                                <textarea
                                    value={comment}
                                    onChange={(event) => setComment(event.target.value)}
                                    placeholder="Share a comment..."
                                    maxLength={2000}
                                />
                                <button className="primary-button" type="submit">Post comment</button>
                            </form>
                            <div className="comment-list">
                                {comments.map((item) => (
                                    <div className="comment" key={item.id}>
                                        <div>
                                            <strong>{item.username}</strong>
                                            <time>{new Date(item.createdAt).toLocaleString()}</time>
                                        </div>
                                        <p>{item.content}</p>
                                    </div>
                                ))}
                            </div>
                        </aside>
                    </div>
                </>
            ) : <p>Location unavailable.</p>}
        </section>
    );
}

export default LocationDetailPage;