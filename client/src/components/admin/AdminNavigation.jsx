import { NavLink } from "react-router-dom";

function AdminNavigation() {
    const getLinkClass = ({ isActive }) =>
        isActive
            ? "admin-nav-link active"
            : "admin-nav-link";

    return (
        <nav
            className="admin-navigation"
            aria-label="Administration navigation"
        >
            <NavLink
                to="/admin"
                end
                className={getLinkClass}
            >
                Dashboard
            </NavLink>

            <NavLink
                to="/admin/events"
                className={getLinkClass}
            >
                Manage Events
            </NavLink>

            <NavLink
                to="/admin/users"
                className={getLinkClass}
            >
                Manage Users
            </NavLink>
        </nav>
    );
}

export default AdminNavigation;