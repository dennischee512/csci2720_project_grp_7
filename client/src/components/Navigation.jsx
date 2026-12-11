import { NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import ThemeToggle from "./ThemeToggle.jsx";

function Navigation() {
    const { user, logout } = useAuth();
    const isAdmin = user?.role === "admin";
    const getLinkClass = ({ isActive }) =>
        isActive
            ? "navigation-link active"
            : "navigation-link";

    return (
        <nav className="navigation">
            <div className="navigation-main">
                <NavLink
                    className="site-name"
                    to="/"
                >
                    Sports Activity Locator
                </NavLink>

                <div className="navigation-links">
                    <NavLink
                        className={getLinkClass}
                        to="/"
                        end
                    >
                        Home
                    </NavLink>

                    <NavLink
                        className={getLinkClass}
                        to="/locations"
                    >
                        Locations
                    </NavLink>

                    <NavLink
                        className={getLinkClass}
                        to="/favourites"
                    >
                        Favourites
                    </NavLink>

                    {isAdmin && (
                        <NavLink
                            className={getLinkClass}
                            to="/admin"
                        >
                            Admin
                        </NavLink>
                    )}
                </div>
            </div>

            <div className="navigation-auth">
                <ThemeToggle />

                {user ? (
                    <div className="account-menu">
                        <span className="account-name">{user.username}</span>
                        <button className="logout-button" type="button" onClick={logout}>
                            Log out
                        </button>
                    </div>
                ) : (
                    <NavLink className={getLinkClass} to="/login">
                        Login
                    </NavLink>
                )}
            </div>
        </nav>
    );
}

export default Navigation;
