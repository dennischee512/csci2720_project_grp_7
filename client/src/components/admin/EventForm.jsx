import { useEffect, useState } from "react";
import PropTypes from "prop-types";

const emptyForm = {
    title: "",
    description: "",
    locationId: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    activityType: "",
    targetGroup: "",
    minAge: "",
    maxAge: "",
    fee: "",
    enrolmentMethod: ""
};

function formatDateForInput(value) {
    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toISOString().slice(0, 10);
}

function getInitialFormData(event) {
    if (!event) {
        return { ...emptyForm };
    }

    return {
        title: event.title ?? "",
        description: event.description ?? "",

        locationId:
            typeof event.locationId === "object"
                ? event.locationId?._id ?? ""
                : event.locationId ?? "",

        startDate: formatDateForInput(event.startDate),
        startTime: event.startTime ?? "",

        endDate: formatDateForInput(event.endDate),
        endTime: event.endTime ?? "",

        activityType: event.activityType ?? "",
        targetGroup: event.targetGroup ?? "",

        minAge: event.minAge ?? "",
        maxAge: event.maxAge ?? "",
        fee: event.fee ?? "",

        enrolmentMethod: event.enrolmentMethod ?? ""
    };
}

function EventForm({
    event = null,
    locations = [],
    onSubmit,
    onCancel,
    isSubmitting = false
}) {
    const [formData, setFormData] = useState(
        () => getInitialFormData(event)
    );

    const isEditing = event !== null;

    useEffect(() => {
        setFormData(getInitialFormData(event));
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
            title: formData.title.trim(),
            description: formData.description.trim(),
            locationId: formData.locationId,
            startDate: formData.startDate,
            startTime: formData.startTime,

            endDate: formData.endDate || null,
            endTime: formData.endTime || null,

            activityType:
                formData.activityType.trim() || null,

            targetGroup:
                formData.targetGroup.trim() || null,

            minAge:
                formData.minAge === ""
                    ? null
                    : Number(formData.minAge),

            maxAge:
                formData.maxAge === ""
                    ? null
                    : Number(formData.maxAge),

            fee:
                formData.fee === ""
                    ? null
                    : Number(formData.fee),

            enrolmentMethod:
                formData.enrolmentMethod.trim() || null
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
                <label htmlFor="event-title">
                    Event Title *
                </label>

                <input
                    id="event-title"
                    name="title"
                    type="text"
                    value={formData.title}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-description">
                    Description *
                </label>

                <textarea
                    id="event-description"
                    name="description"
                    rows="4"
                    value={formData.description}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-location">
                    Location *
                </label>

                <select
                    id="event-location"
                    name="locationId"
                    value={formData.locationId}
                    onChange={handleChange}
                    required
                >
                    <option value="">
                        Select a location
                    </option>

                    {locations.map((location) => (
                        <option
                            key={location._id}
                            value={location._id}
                        >
                            {location.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className="admin-form-row">
                <div className="admin-form-field">
                    <label htmlFor="event-start-date">
                        Start Date *
                    </label>

                    <input
                        id="event-start-date"
                        name="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="admin-form-field">
                    <label htmlFor="event-end-date">
                        End Date
                    </label>

                    <input
                        id="event-end-date"
                        name="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={handleChange}
                    />
                </div>
            </div>

            <div className="admin-form-row">
                <div className="admin-form-field">
                    <label htmlFor="event-start-time">
                        Start Time *
                    </label>

                    <input
                        id="event-start-time"
                        name="startTime"
                        type="time"
                        value={formData.startTime}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="admin-form-field">
                    <label htmlFor="event-end-time">
                        End Time
                    </label>

                    <input
                        id="event-end-time"
                        name="endTime"
                        type="time"
                        value={formData.endTime}
                        onChange={handleChange}
                    />
                </div>
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-activity-type">
                    Activity Type
                </label>

                <input
                    id="event-activity-type"
                    name="activityType"
                    type="text"
                    value={formData.activityType}
                    onChange={handleChange}
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-target-group">
                    Target Group
                </label>

                <input
                    id="event-target-group"
                    name="targetGroup"
                    type="text"
                    value={formData.targetGroup}
                    onChange={handleChange}
                />
            </div>

            <div className="admin-form-row">
                <div className="admin-form-field">
                    <label htmlFor="event-min-age">
                        Minimum Age
                    </label>

                    <input
                        id="event-min-age"
                        name="minAge"
                        type="number"
                        min="0"
                        value={formData.minAge}
                        onChange={handleChange}
                        onWheel={(e) => e.currentTarget.blur()}
                    />
                </div>

                <div className="admin-form-field">
                    <label htmlFor="event-max-age">
                        Maximum Age
                    </label>

                    <input
                        id="event-max-age"
                        name="maxAge"
                        type="number"
                        min="0"
                        value={formData.maxAge}
                        onChange={handleChange}
                        onWheel={(e) => e.currentTarget.blur()}
                    />
                </div>
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-fee">
                    Fee (HKD)
                </label>

                <input
                    id="event-fee"
                    name="fee"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.fee}
                    onChange={handleChange}
                    onWheel={(e) => e.currentTarget.blur()}
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="event-enrolment">
                    Enrolment Method
                </label>

                <input
                    id="event-enrolment"
                    name="enrolmentMethod"
                    type="text"
                    value={formData.enrolmentMethod}
                    onChange={handleChange}
                />
            </div>

            <div className="admin-form-actions">
                <button
                    type="submit"
                    className="admin-primary-button"
                    disabled={
                        isSubmitting ||
                        locations.length === 0
                    }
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
        _id: PropTypes.string,
        title: PropTypes.string,
        description: PropTypes.string,

        locationId: PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.shape({
                _id: PropTypes.string,
                name: PropTypes.string
            })
        ]),

        startDate: PropTypes.string,
        startTime: PropTypes.string,
        endDate: PropTypes.string,
        endTime: PropTypes.string,

        activityType: PropTypes.string,
        targetGroup: PropTypes.string,

        minAge: PropTypes.number,
        maxAge: PropTypes.number,
        fee: PropTypes.number,

        enrolmentMethod: PropTypes.string
    }),

    locations: PropTypes.arrayOf(
        PropTypes.shape({
            _id: PropTypes.string.isRequired,
            name: PropTypes.string.isRequired
        })
    ),

    onSubmit: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    isSubmitting: PropTypes.bool
};

export default EventForm;