import PropTypes from "prop-types";

function EmptyState({
    title = "No results found",
    message = "There is nothing to display."
}) {
    return (
        <div className="empty-state">
            <h2>{title}</h2>

            <p>{message}</p>
        </div>
    );
}

EmptyState.propTypes = {
    title: PropTypes.string,
    message: PropTypes.string
};

export default EmptyState;