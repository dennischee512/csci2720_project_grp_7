import PropTypes from "prop-types";

function SuccessMessage({ message }) {
    if (!message) {
        return null;
    }

    return (
        <div
            className="status-message success-message"
            role="status"
            aria-live="polite"
        >
            <span aria-hidden="true">
                ✓
            </span>

            <span>{message}</span>
        </div>
    );
}

SuccessMessage.propTypes = {
    message: PropTypes.string.isRequired
};

export default SuccessMessage;