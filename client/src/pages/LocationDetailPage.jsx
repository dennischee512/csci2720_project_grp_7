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
            setEvents(detail.events);
            setComments(commentData.comments);
            setFavourite(favouriteData.favourites.some((item) => item._id === locationId));
        }).catch((requestError) => setError(requestError.message))
          .finally(() => setLoading(false));
    }, [locationId, user]);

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
                            {events.length === 0 ? <p>No activities are currently listed.</p> : (
                                <div className="event-list">
                                    {events.map((item) => (
                                        <div className="event-row" key={item._id}>
                                            <h3>{item.title}</h3>
                                            <p>{item.description}</p>
                                            <span>{item.startTime} – {item.endTime}</span>
                                        </div>
                                    ))}
                                </div>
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