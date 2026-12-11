import PropTypes from "prop-types";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";

function ProtectedRoute({ adminOnly = false }) {
    const { user, loading } = useAuth();

    if (loading) return null;
    if (!user) return <Navigate to="/login" replace />;
    if (adminOnly && user.role !== "admin") {
        return <Navigate to="/locations" replace />;
    }

    return <Outlet />;
}

ProtectedRoute.propTypes = {
    adminOnly: PropTypes.bool
};

export default ProtectedRoute;
