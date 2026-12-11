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

function validateEventForm(data) {
    const errors = {};

    // Required text fields
    if (!data.title.trim()) {
        errors.title = "Event title is required.";
    }

    if (!data.description.trim()) {
        errors.description = "Description is required.";
    }

    if (!data.locationId) {
        errors.locationId = "Please select a location.";
    }

    if (!data.startDate) {
        errors.startDate = "Start date is required.";
    }

    if (!data.startTime) {
        errors.startTime = "Start time is required.";
    }

    // Date validation
    if (
        data.startDate &&
        data.endDate &&
        data.endDate < data.startDate
    ) {
        errors.endDate =
            "End date cannot be before start date.";
    }

    // Time validation
    const sameDay =
        !data.endDate ||
        data.startDate === data.endDate;

    if (
        sameDay &&
        data.startTime &&
        data.endTime &&
        data.endTime <= data.startTime
    ) {
        errors.endTime =
            "End time must be later than start time.";
    }

    // Minimum age
    if (data.minAge !== "") {
        const minAge = Number(data.minAge);

        if (
            !Number.isInteger(minAge) ||
            minAge < 0
        ) {
            errors.minAge =
                "Minimum age must be a non-negative integer.";
        }
    }

    // Maximum age
    if (data.maxAge !== "") {
        const maxAge = Number(data.maxAge);

        if (
            !Number.isInteger(maxAge) ||
            maxAge < 0
        ) {
            errors.maxAge =
                "Maximum age must be a non-negative integer.";
        }
    }

    // Cross-field age validation
    if (
        data.minAge !== "" &&
        data.maxAge !== "" &&
        !errors.minAge &&
        !errors.maxAge &&
        Number(data.minAge) > Number(data.maxAge)
    ) {
        errors.maxAge =
            "Maximum age cannot be less than minimum age.";
    }

    // Fee validation
    if (data.fee !== "") {
        const fee = Number(data.fee);

        if (
            !Number.isFinite(fee) ||
            fee < 0
        ) {
            errors.fee =
                "Fee must be a non-negative number.";
        }
    }

    return errors;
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

    const [validationErrors, setValidationErrors] = useState({});

    const isEditing = event !== null;

    useEffect(() => {
        setFormData(getInitialFormData(event));
        setValidationErrors({});
    }, [event]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationErrors((previous) => {
            const updated = { ...previous };

            delete updated[name];

            // Clear related cross-field errors.
            if (
                name === "minAge" ||
                name === "maxAge"
            ) {
                delete updated.minAge;
                delete updated.maxAge;
            }

            if (
                name === "startDate" ||
                name === "endDate" ||
                name === "startTime" ||
                name === "endTime"
            ) {
                delete updated.endDate;
                delete updated.endTime;
            }

            return updated;
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (isSubmitting) {
            return;
        }

        const errors = validateEventForm(formData);

        setValidationErrors(errors);

        if (Object.keys(errors).length > 0) {
            return;
        }

        const submittedData = {
            title: formData.title.trim(),
            description: formData.description.trim(),
            locationId: formData.locationId,
            startDate: formData.startDate,
            startTime: formData.startTime
        };

        // Optional text and date fields
        const optionalFields = [
            "endDate",
            "endTime",
            "activityType",
            "targetGroup",
            "enrolmentMethod"
        ];

        optionalFields.forEach((field) => {
            const value = formData[field].trim();

            if (value !== "") {
                submittedData[field] = value;
            }
        });

        // Optional numeric fields
        const numericFields = [
            "minAge",
            "maxAge",
            "fee"
        ];

        numericFields.forEach((field) => {
            if (formData[field] !== "") {
                submittedData[field] =
                    Number(formData[field]);
            }
        });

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
                        aria-invalid={Boolean(validationErrors.title)}
                        aria-describedby={
                            validationErrors.title
                                ? "event-title-error"
                                : undefined
                        }
                />

                {validationErrors.title && (
                    <small
                        id="event-title-error"
                        className="admin-field-error"
                        role="alert"
                    >
                        {validationErrors.title}
                    </small>
                )}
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
                    aria-invalid={Boolean(validationErrors.description)}
                    aria-describedby={
                        validationErrors.description
                            ? "event-description-error"
                            : undefined
                    }
                />

                {validationErrors.description && (
                    <small
                        id="event-description-error"
                        className="admin-field-error"
                        role="alert"
                    >
                        {validationErrors.description}
                    </small>
                )}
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
                    aria-invalid={Boolean(validationErrors.locationId)}
                    aria-describedby={
                        validationErrors.locationId
                            ? "event-location-id-error"
                            : undefined
                    }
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

                {validationErrors.locationId && (
                    <small
                        id="event-location-id-error"
                        className="admin-field-error"
                        role="alert"
                    >
                        {validationErrors.locationId}
                    </small>
                )}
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
                        aria-invalid={Boolean(validationErrors.startDate)}
                        aria-describedby={
                            validationErrors.startDate
                                ? "event-start-date-error"
                                : undefined
                        }
                    />

                    {validationErrors.startDate && (
                        <small
                            id="event-start-date-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.startDate}
                        </small>
                    )}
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
                        aria-invalid={Boolean(validationErrors.endDate)}
                        aria-describedby={
                            validationErrors.endDate
                                ? "event-end-date-error"
                                : undefined
                        }
                    />

                    {validationErrors.endDate && (
                        <small
                            id="event-end-date-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.endDate}
                        </small>
                    )}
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
                        aria-invalid={Boolean(validationErrors.startTime)}
                        aria-describedby={
                            validationErrors.startTime
                                ? "event-start-time-error"
                                : undefined
                        }
                    />

                    {validationErrors.startTime && (
                        <small
                            id="event-start-time-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.startTime}
                        </small>
                    )}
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
                        aria-invalid={Boolean(validationErrors.endTime)}
                        aria-describedby={
                            validationErrors.endTime
                                ? "event-end-time-error"
                                : undefined
                        }
                    />

                    {validationErrors.endTime && (
                        <small
                            id="event-end-time-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.endTime}
                        </small>
                    )}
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
                        aria-invalid={Boolean(validationErrors.minAge)}
                        aria-describedby={
                            validationErrors.minAge
                                ? "event-min-age-error"
                                : undefined
                        }
                    />

                    {validationErrors.minAge && (
                        <small
                            id="event-min-age-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.minAge}
                        </small>
                    )}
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
                        aria-invalid={Boolean(validationErrors.maxAge)}
                        aria-describedby={
                            validationErrors.maxAge
                                ? "event-max-age-error"
                                : undefined
                        }
                    />

                    {validationErrors.maxAge && (
                        <small
                            id="event-max-age-error"
                            className="admin-field-error"
                            role="alert"
                        >
                            {validationErrors.maxAge}
                        </small>
                    )}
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
                    aria-invalid={Boolean(validationErrors.fee)}
                    aria-describedby={
                        validationErrors.fee
                            ? "event-fee-error"
                            : undefined
                    }
                />

                {validationErrors.fee && (
                    <small
                        id="event-fee-error"
                        className="admin-field-error"
                        role="alert"
                    >
                        {validationErrors.fee}
                    </small>
                )}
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