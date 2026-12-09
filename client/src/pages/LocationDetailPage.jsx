import { useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";

function LocationDetailPage() {
    const { locationId } = useParams();

    return (
        <section>
            <PageHeader
                title="Location Details"
                description="Explore activities and information about this location."
            />

            <p>
                Selected location ID:{" "}
                <code>{locationId}</code>
            </p>

            <p>
                Location details will be implemented here.
            </p>
        </section>
    );
}

export default LocationDetailPage;