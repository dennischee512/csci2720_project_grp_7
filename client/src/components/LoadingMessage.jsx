import PropTypes from "prop-types";

function LoadingMessage({
    message = "Loading..."
}) {
    return (
        <div
            className="status-message loading-message"
            role="status"
            aria-live="polite"
        >
            <span
                className="loading-spinner"
                aria-hidden="true"
            />

            <span>{message}</span>
        </div>
    );
}

LoadingMessage.propTypes = {
    message: PropTypes.string
};

export default LoadingMessage;