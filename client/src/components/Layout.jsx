import { Outlet } from "react-router-dom";

import Navigation from "./Navigation.jsx";

function Layout() {
    return (
        <>
            <Navigation />

            <main className="page-container">
                <Outlet />
            </main>
        </>
    );
}

export default Layout;