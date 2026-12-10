import PageHeader from "../components/PageHeader.jsx";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api";

function FavouritesPage() {
    const { user, loading } = useAuth();
    const [favourites, setFavourites] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!user) return;
        apiRequest("/favourites")
            .then((data) => setFavourites(data.favourites))
            .catch((requestError) => setError(requestError.message));
    }, [user]);

    async function removeFavourite(locationId) {
        await apiRequest(`/favourites/${locationId}`, { method: "DELETE" });
        setFavourites((items) => items.filter((item) => item._id !== locationId));
    }

    if (loading) return null;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <section>
            <PageHeader
                title="Favourite Locations"
                description="View and manage your saved sports centres."
            />

            {error && <div className="form-error" role="alert">{error}</div>}
            {favourites.length === 0 ? (
                <div className="empty-state">
                    <h2>No saved locations</h2>
                    <p>Open a location and add it to your favourites.</p>
                    <Link className="primary-button" to="/locations">Browse locations</Link>
                </div>
            ) : (
                <div className="table-card">
                    <div className="favourite-list">
                        {favourites.map((location) => (
                            <div className="favourite-row" key={location._id}>
                                <Link className="location-name" to={`/locations/${location._id}`}>
                                    {location.name}
                                </Link>
                                <span>{location.district}</span>
                                <button
                                    className="text-button danger"
                                    type="button"
                                    onClick={() => removeFavourite(location._id)}
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}

export default FavouritesPage;