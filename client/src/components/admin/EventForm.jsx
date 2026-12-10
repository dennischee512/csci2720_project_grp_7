import { useEffect, useState } from "react";
import PropTypes from "prop-types";

const emptyForm = {
    name: "",
    locationId: "",
    date: "",
    description: ""
};

function EventForm({
    event = null,
    onSubmit,
    onCancel,
    isSubmitting = false
}) {
    const [formData, setFormData] = useState(
        event
            ? {
                name: event.name ?? "",
                locationId: event.locationId ?? "",
                date: event.date ?? "",
                description: event.description ?? ""
            }
            : emptyForm
    );

    const isEditing = event !== null;

    useEffect(() => {
        if (event) {
            setFormData({
                name: event.name ?? "",
                locationId: event.locationId ?? "",
                date: event.date ?? "",
                description: event.description ?? ""
            });
        } else {
            setFormData({ ...emptyForm });
        }
    }, [event]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (isSubmitting) {
            return;
        }

        const submittedData = {
            name: formData.name.trim(),
            locationId: formData.locationId.trim(),
            date: formData.date,
            description: formData.description.trim()
        };

        onSubmit(submittedData);
    };

    return (
        <form
            className="admin-form"
            onSubmit={handleSubmit}
        >
            <h2>
                {isEditing ? "Edit Event" : "Create Event"}
            </h2>

            <div className="admin-form-field">
                <label htmlFor="event-name">
                    Event Name
                </label>

                <input
                    id="event-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-location">
                    Location ID
                </label>

                <input
                    id="event-location"
                    name="locationId"
                    type="text"
                    value={formData.locationId}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-date">
                    Date
                </label>

                <input
                    id="event-date"
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-description">
                    Description
                </label>

                <textarea
                    id="event-description"
                    name="description"
                    rows="4"
                    value={formData.description}
                    onChange={handleChange}
                />
            </div>

            <div className="admin-form-actions">
                <button
                    type="submit"
                    className="admin-primary-button"
                    disabled={isSubmitting}
                >
                    {isSubmitting
                        ? "Saving..."
                        : isEditing
                            ? "Save Changes"
                            : "Create Event"}
                </button>

                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

EventForm.propTypes = {
    event: PropTypes.shape({
        name: PropTypes.string,
        locationId: PropTypes.string,
        date: PropTypes.string,
        description: PropTypes.string
    }),

    onSubmit: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    isSubmitting: PropTypes.bool,
};

export default EventForm;