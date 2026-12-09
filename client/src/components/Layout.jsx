import { Outlet } from "react-router-dom";

import Navigation from "./Navigation.jsx";

function Layout() {
    return (
        <div className="app-layout">
            <Navigation />

            <main className="page-container">
                <Outlet />
            </main>

            <footer className="site-footer">
                <p>
                    Sports Activity Locator
                </p>
            </footer>
        </div>
    );
}

export default Layout;