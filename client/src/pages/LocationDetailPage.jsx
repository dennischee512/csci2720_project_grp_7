import { useParams } from "react-router-dom";

function LocationDetailPage() {
    const { locationId } = useParams();

    return (
        <section>
            <h1>Location Details</h1>

            <p>
                Selected location ID:{" "}
                <code>{locationId}</code>
            </p>

            <p>
                Location information, activities, comments,
                favourite controls, and the venue map will be
                implemented here.
            </p>
        </section>
    );
}

export default LocationDetailPage;