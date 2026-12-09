import PageHeader from "../components/PageHeader.jsx";

function HomePage() {
    return (
        <section>
            <PageHeader
                title="Sports Activity Locator"
                description="Discover sports centres and activities provided by the Leisure and Cultural Services Department."
            />

            <p>
                Browse sports centres, explore available activities,
                and find locations that suit your interests.
            </p>
        </section>
    );
}

export default HomePage;