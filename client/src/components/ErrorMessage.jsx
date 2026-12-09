import PropTypes from "prop-types";

function ErrorMessage({
    message = "Something went wrong."
}) {
    return (
        <div
            className="status-message error-message"
            role="alert"
        >
            <strong>Error: </strong>
            {message}
        </div>
    );
}

ErrorMessage.propTypes = {
    message: PropTypes.string
};

export default ErrorMessage;