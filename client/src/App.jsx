import { Route, Routes } from "react-router-dom";

import Layout from "./components/Layout.jsx";

import AdminPage from "./pages/AdminPage.jsx";
import AdminEventsPage from "./pages/AdminEventsPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import FavouritesPage from "./pages/FavouritesPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LocationDetailPage from "./pages/LocationDetailPage.jsx";
import LocationsPage from "./pages/LocationsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import SignUpPage from "./pages/SignUpPage.jsx";

function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route
                    path="/"
                    element={<HomePage />}
                />

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/signup"
                    element={<SignUpPage />}
                />

                <Route element={<ProtectedRoute />}>
                    <Route path="/locations" element={<LocationsPage />} />
                    <Route
                        path="/locations/:locationId"
                        element={<LocationDetailPage />}
                    />
                    <Route path="/favourites" element={<FavouritesPage />} />
                </Route>

                <Route element={<ProtectedRoute adminOnly />}>
                    <Route path="/admin" element={<AdminPage />} />
                    <Route
                        path="/admin/events"
                        element={<AdminEventsPage />}
                    />
                    <Route
                        path="/admin/users"
                        element={<AdminUsersPage />}
                    />
                </Route>

                <Route
                    path="*"
                    element={<NotFoundPage />}
                />
            </Route>
        </Routes>
    );
}

export default App;