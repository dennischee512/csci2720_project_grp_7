import L from "leaflet";
import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import {
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    useMap
} from "react-leaflet";
import { Link } from "react-router-dom";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIconRetina from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import "leaflet/dist/leaflet.css";

const venueIcon = L.icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIconRetina,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const DEFAULT_CENTER = [22.3193, 114.1694];

function MapViewport({ positions }) {
    const map = useMap();

    useEffect(() => {
        if (positions.length === 1) {
            map.setView(positions[0], 15);
        } else if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [28, 28],
                maxZoom: 14
            });
        }
    }, [map, positions]);

    return null;
}

MapViewport.propTypes = {
    positions: PropTypes.arrayOf(
        PropTypes.arrayOf(PropTypes.number)
    ).isRequired
};

function LocationMap({ locations }) {
    const [tileError, setTileError] = useState(false);
    const validLocations = useMemo(
        () => locations.filter(
            (location) =>
                Number.isFinite(location.latitude) &&
                Number.isFinite(location.longitude)
        ),
        [locations]
    );
    const positions = useMemo(
        () => validLocations.map(
            (location) => [location.latitude, location.longitude]
        ),
        [validLocations]
    );
    const tileEventHandlers = useMemo(
        () => ({
            tileerror: () => setTileError(true)
        }),
        []
    );

    useEffect(() => {
        setTileError(false);
    }, [positions]);

    if (validLocations.length === 0) {
        return (
            <div className="location-map-empty" role="status">
                Map coordinates are unavailable for these locations.
            </div>
        );
    }

    return (
        <div className="location-map">
            {tileError && (
                <div className="location-map-error" role="alert">
                    Map tiles could not be loaded. Check your connection and
                    try again.
                </div>
            )}
            <MapContainer
                center={positions[0] || DEFAULT_CENTER}
                zoom={validLocations.length === 1 ? 15 : 12}
                scrollWheelZoom={false}
                zoomControl
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    referrerPolicy="strict-origin-when-cross-origin"
                    maxZoom={19}
                    eventHandlers={tileEventHandlers}
                />
                <MapViewport positions={positions} />
                {validLocations.map((location) => (
                    <Marker
                        key={location._id}
                        position={[
                            location.latitude,
                            location.longitude
                        ]}
                        icon={venueIcon}
                    >
                        <Popup>
                            <div className="map-popup">
                                <strong>{location.name}</strong>
                                {(location.district || location.address) && (
                                    <p>
                                        {[location.district, location.address]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                )}
                                {location.eventCount !== undefined && (
                                    <p>
                                        {location.eventCount} listed activities
                                    </p>
                                )}
                                <Link to={`/locations/${location._id}`}>
                                    View location
                                </Link>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
}

LocationMap.propTypes = {
    locations: PropTypes.arrayOf(
        PropTypes.shape({
            _id: PropTypes.string.isRequired,
            name: PropTypes.string.isRequired,
            district: PropTypes.string,
            address: PropTypes.string,
            latitude: PropTypes.number.isRequired,
            longitude: PropTypes.number.isRequired,
            eventCount: PropTypes.number,
            distanceKm: PropTypes.number
        })
    ).isRequired
};

export default LocationMap;
