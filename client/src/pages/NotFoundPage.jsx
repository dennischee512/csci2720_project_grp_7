import { Link, useLocation } from "react-router-dom";

function NotFoundPage() {
    const location = useLocation();

    return (
        <section>
            <h1>Page Not Found</h1>

            <p>
                No page exists at{" "}
                <code>{location.pathname}</code>.
            </p>

            <Link to="/">
                Return to the home page
            </Link>
        </section>
    );
}

export default NotFoundPage;