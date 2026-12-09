import { Link, useLocation } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";

function NotFoundPage() {
    const location = useLocation();

    return (
        <section>
            <PageHeader
                title="Page Not Found"
                description="The requested page could not be found."
            />

            <p>
                No page exists at{" "}
                <code>{location.pathname}</code>.
            </p>

            <Link to="/">
                Return to Home
            </Link>
        </section>
    );
}

export default NotFoundPage;