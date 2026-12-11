import { useEffect, useRef } from "react";
import PropTypes from "prop-types";

function EventDetailsModal({ event, onClose }) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (event && !dialog.open) {
            dialog.showModal();
        }

        if (!event && dialog.open) {
            dialog.close();
        }
    }, [event]);

    if (!event) {
        return null;
    }

    const location =
        typeof event.locationId === "object"
            ? event.locationId
            : null;

    const formatValue = (value) => {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "Not specified";
        }

        return String(value);
    };

    const formatDate = (value) => {
        if (!value) {
            return "Not specified";
        }

        return String(value).slice(0, 10);
    };

    const details = [
        ["Title", event.title],
        ["Description", event.description],

        ["Location", location?.name],
        ["District", location?.district],
        ["Address", location?.address],

        ["Start Date", formatDate(event.startDate)],
        ["End Date", formatDate(event.endDate)],

        ["Start Time", event.startTime],
        ["End Time", event.endTime],

        ["Activity Type", event.activityType],
        ["Target Group", event.targetGroup],

        ["Minimum Age", event.minAge],
        ["Maximum Age", event.maxAge],

        [
            "Fee",
            event.fee == null
                ? null
                : `HK$${event.fee}`
        ],

        ["Enrolment Method", event.enrolmentMethod],
        ["Provider", event.provider],

        ["Source ID", event.sourceId],
        ["Source URL", event.sourceUrl],

        ["Event ID", event._id]
    ];

    return (
        <dialog
            ref={dialogRef}
            className="event-details-modal"
            aria-labelledby="event-details-title"
            onClose={onClose}
        >
            <div className="event-details-header">
                <h2 id="event-details-title">
                    Event Details
                </h2>

                <button
                    type="button"
                    className="event-details-close"
                    onClick={() => dialogRef.current?.close()}
                    aria-label="Close event details"
                >
                    &times;
                </button>
            </div>

            <div className="event-details-content">
                <dl className="event-details-grid">
                    {details.map(([label, value]) => (
                        <div
                            className="event-detail-item"
                            key={label}
                        >
                            <dt>{label}</dt>

                            <dd>
                                {formatValue(value)}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className="event-details-footer">
                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={() => dialogRef.current?.close()}
                >
                    Close
                </button>
            </div>
        </dialog>
    );
}

EventDetailsModal.propTypes = {
    event: PropTypes.object,
    onClose: PropTypes.func.isRequired
};

export default EventDetailsModal;