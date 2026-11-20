import { Route, Routes } from "react-router-dom";

import Layout from "./components/Layout.jsx";

import AdminPage from "./pages/AdminPage.jsx";
import FavouritesPage from "./pages/FavouritesPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LocationDetailPage from "./pages/LocationDetailPage.jsx";
import LocationsPage from "./pages/LocationsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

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
                    path="/locations"
                    element={<LocationsPage />}
                />

                <Route
                    path="/locations/:locationId"
                    element={<LocationDetailPage />}
                />

                <Route
                    path="/favourites"
                    element={<FavouritesPage />}
                />

                <Route
                    path="/admin"
                    element={<AdminPage />}
                />

                <Route
                    path="*"
                    element={<NotFoundPage />}
                />
            </Route>
        </Routes>
    );
}

export default App;