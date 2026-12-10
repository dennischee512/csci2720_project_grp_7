import { NavLink } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function Navigation() {
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();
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

                    <NavLink
                        className={getLinkClass}
                        to="/admin"
                    >
                        Admin
                    </NavLink>
                </div>
            </div>

            <div className="navigation-auth">
                <button
                    type="button"
                    className="theme-toggle"
                    onClick={toggleTheme}
                    aria-label={
                        theme === "light"
                            ? "Switch to dark mode"
                            : "Switch to light mode"
                    }
                    title={
                        theme === "light"
                            ? "Switch to dark mode"
                            : "Switch to light mode"
                    }
                >
                    {theme === "light" ? "🌙" : "☀️"}
                </button>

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
