import PropTypes from "prop-types";

function PageHeader({ title, description }) {
    return (
        <header className="page-header">
            <h1>{title}</h1>

            {description && (
                <p className="page-description">
                    {description}
                </p>
            )}
        </header>
    );
}

PageHeader.propTypes = {
    title: PropTypes.string.isRequired,
    description: PropTypes.string
};

export default PageHeader;