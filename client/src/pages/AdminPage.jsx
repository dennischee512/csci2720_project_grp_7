import { Link } from "react-router-dom";

import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";

function AdminPage() {
    return (
        <section className="admin-page">
            <PageHeader
                title="Administration Dashboard"
                description="Manage sports activities and user accounts."
            />

            <AdminNavigation />

            <div className="admin-dashboard-grid">
                <article className="admin-dashboard-card">
                    <h2>Event Management</h2>

                    <p>
                        Create, view, update, and delete
                        sports activity records.
                    </p>

                    <Link
                        to="/admin/events"
                        className="admin-action-link"
                    >
                        Manage Events
                    </Link>
                </article>

                <article className="admin-dashboard-card">
                    <h2>User Management</h2>

                    <p>
                        Create, view, update, and delete
                        user accounts.
                    </p>

                    <Link
                        to="/admin/users"
                        className="admin-action-link"
                    >
                        Manage Users
                    </Link>
                </article>
            </div>
        </section>
    );
}

export default AdminPage;