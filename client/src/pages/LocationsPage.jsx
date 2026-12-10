import PageHeader from "../components/PageHeader.jsx";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

function LocationsPage() {
    const [locations, setLocations] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [area, setArea] = useState("All areas");
    const [error, setError] = useState("");

    useEffect(() => {
        apiRequest("/locations")
            .then((data) => setLocations(data.locations))
            .catch((requestError) => setError(requestError.message));
    }, []);

    const areas = ["All areas", ...new Set(locations.map((item) => item.district).filter(Boolean))];
    const visibleLocations = locations.filter((location) => {
        const matchesKeyword = `${location.name} ${location.address || ""}`
            .toLowerCase().includes(keyword.toLowerCase());
        const matchesArea = area === "All areas" || location.district === area;
        return matchesKeyword && matchesArea;
    });

    return (
        <section>
            <PageHeader
                title="Sports Locations"
                description="Browse sports centres and discover available activities."
            />

            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="filter-bar">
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
                    <select value={area} onChange={(event) => setArea(event.target.value)}>
                        {areas.map((district) => (
                            <option key={district}>{district}</option>
                        ))}
                    </select>
                </label>
            </div>
            <div className="table-card">
                <div className="location-table-header">
                    <span>Location</span>
                    <span>District</span>
                    <span>Events</span>
                </div>
                {visibleLocations.map((location) => (
                    <Link className="location-table-row" to={`/locations/${location._id}`} key={location._id}>
                        <strong>{location.name}</strong>
                        <span>{location.district}</span>
                        <span className="event-count">{location.eventCount}</span>
                    </Link>
                ))}
                {visibleLocations.length === 0 && (
                    <div className="empty-state">No locations match your filters.</div>
                )}
            </div>
        </section>
    );
}

export default LocationsPage;