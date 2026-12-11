import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { apiRequest } from "../services/api";

function HomePage() {
    const { user, loading } = useAuth();
    const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

    useEffect(() => {
        let active = true;

        apiRequest("/metadata")
            .then((data) => {
                if (active) {
                    setLastUpdatedAt(data.lastUpdatedAt);
                }
            })
            .catch(() => {
                if (active) {
                    setLastUpdatedAt(null);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const isAdmin = user?.role === "admin";

    const welcomeTitle = loading
        ? "Welcome to Sports Activity Locator!"
        : user
            ? `Welcome, ${user.username}!`
            : "Welcome to Sports Activity Locator!";

    const locationsLink = user
        ? "/locations"
        : "/login";

    const favouritesLink = user
        ? "/favourites"
        : "/login";

    return (
        <div className="home-page">

            {/* Welcome Banner */}

            <section className="home-hero">
                <div className="home-hero-content">

                    <h1>{welcomeTitle}</h1>

                    <p>
                        Discover sports centres across Hong Kong,
                        explore their recreational programmes,
                        and find activities that suit your interests.
                    </p>

                    <div className="home-hero-actions">

                        <Link
                            to={locationsLink}
                            className="home-button-primary"
                        >
                            Explore Sports Centres
                        </Link>

                        {isAdmin ? (
                            <Link
                                to="/admin"
                                className="home-button-secondary"
                            >
                                Admin Dashboard
                            </Link>
                        ) : (
                            <Link
                                to={favouritesLink}
                                className="home-button-secondary"
                            >
                                My Favourites
                            </Link>
                        )}

                    </div>
                </div>

                {lastUpdatedAt && (
                    <p className="home-hero-last-updated">
                        Last updated time:{" "}
                        {new Date(lastUpdatedAt).toLocaleString()}
                    </p>
                )}
            </section>


            {/* Main Discovery Section */}

            <section className="home-section">

                <div className="home-section-heading">
                    <div>
                        <h2>Start Exploring</h2>

                        <p>
                            Find a sports centre first, then discover
                            the activities available at that location.
                        </p>
                    </div>
                </div>

                <div className="home-discovery-card">

                    <div className="home-discovery-content">
                        <h3>
                            Find Sports Centres Near You
                        </h3>

                        <p>
                            Browse sports centres across Hong Kong.
                            Search by location, explore the map,
                            and select a venue to view its
                            recreational programmes.
                        </p>

                        <Link
                            to={locationsLink}
                            className="home-discovery-button"
                        >
                            Browse Sports Centres
                        </Link>
                    </div>

                    <div
                        className="home-discovery-icon"
                        aria-hidden="true"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path
                                d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
                            />
                            <circle cx="12" cy="10" r="2.5" />
                        </svg>
                    </div>

                </div>
            </section>


            {/* Features */}

            <section className="home-section">

                <div className="home-section-heading">
                    <div>
                        <h2>What You Can Do</h2>

                        <p>
                            Everything you need to explore
                            sports centres and their activities.
                        </p>
                    </div>
                </div>

                <div className="home-features-grid">

                    {/* Locations */}

                    <article className="home-feature-card">

                        <div
                            className="home-feature-icon"
                            aria-hidden="true"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path
                                    d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
                                />
                                <circle cx="12" cy="10" r="2.5" />
                            </svg>
                        </div>

                        <h3>Explore Locations</h3>

                        <p>
                            Discover sports centres, view their
                            locations on a map, and find venues
                            that are convenient for you.
                        </p>

                        <Link to={locationsLink}>
                            Browse Locations
                        </Link>

                    </article>


                    {/* Activities */}

                    <article className="home-feature-card">

                        <div
                            className="home-feature-icon"
                            aria-hidden="true"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <rect
                                    x="3"
                                    y="5"
                                    width="18"
                                    height="16"
                                    rx="2"
                                />
                                <path d="M7 3v4M17 3v4M3 10h18" />
                                <path d="m9 16 2 2 4-4" />
                            </svg>
                        </div>

                        <h3>Discover Activities</h3>

                        <p>
                            Select a sports centre to browse
                            its activities. Search and filter
                            programmes to find suitable options.
                        </p>

                        <Link to={locationsLink}>
                            Find a Sports Centre
                        </Link>

                    </article>


                    {/* Favourites */}

                    <article className="home-feature-card">

                        <div
                            className="home-feature-icon"
                            aria-hidden="true"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path
                                    d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"
                                />
                            </svg>
                        </div>

                        <h3>Save Favourites</h3>

                        <p>
                            Save sports centres you visit
                            frequently and access their
                            activities more conveniently.
                        </p>

                        <Link to={favouritesLink}>
                            {user
                                ? "View My Favourites"
                                : "Sign In to Save"}
                        </Link>

                    </article>

                </div>
            </section>


            {/* How It Works */}

            <section className="home-section home-getting-started">

                <div className="home-section-heading">
                    <div>
                        <h2>How It Works</h2>

                        <p>
                            Discover activities in three simple steps.
                        </p>
                    </div>
                </div>

                <div className="home-steps">

                    <div className="home-step">
                        <span className="home-step-number">
                            1
                        </span>

                        <h3>Choose a Location</h3>

                        <p>
                            Browse the sports centre list
                            or explore the map to find
                            a suitable venue.
                        </p>
                    </div>

                    <div className="home-step">
                        <span className="home-step-number">
                            2
                        </span>

                        <h3>Explore Activities</h3>

                        <p>
                            Select the location to view
                            its programmes, schedules,
                            and activity details.
                        </p>
                    </div>

                    <div className="home-step">
                        <span className="home-step-number">
                            3
                        </span>

                        <h3>Find Your Activity</h3>

                        <p>
                            Search and filter the activities
                            at your selected sports centre
                            to find what suits you.
                        </p>
                    </div>

                </div>
            </section>

        </div>
    );
}

export default HomePage;