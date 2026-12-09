import { NavLink } from "react-router-dom";

function Navigation() {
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
                <NavLink
                    className={getLinkClass}
                    to="/login"
                >
                    Login
                </NavLink>
            </div>
        </nav>
    );
}

export default Navigation;
