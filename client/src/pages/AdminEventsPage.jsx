import { useState } from "react";

import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import ManagementTable from "../components/admin/ManagementTable.jsx";
import EventForm from "../components/admin/EventForm.jsx";
import SuccessMessage from "../components/SuccessMessage.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";

const testLocations = [
    {
        _id: "test-location-1",
        name: "Sha Tin Sports Centre"
    },
    {
        _id: "test-location-2",
        name: "Ma On Shan Sports Centre"
    }
];

const eventColumns = [
    {
        key: "title",
        label: "Event Title"
    },
    {
        key: "locationName",
        label: "Location"
    },
    {
        key: "startDate",
        label: "Start Date"
    },
    {
        key: "startTime",
        label: "Start Time"
    },
    {
        key: "activityType",
        label: "Activity Type"
    }
];

function AdminEventsPage() {
    const [events, setEvents] = useState([]);

    const [showForm, setShowForm] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");


    const handleCreate = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedEvent(null);
        setShowForm(true);
    };

    const handleEdit = (event) => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedEvent(event);
        setShowForm(true);
    };

    const handleSubmit = async (data) => {
        if (isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            if (selectedEvent) {
                setEvents((previous) =>
                    previous.map((event) =>
                        event._id === selectedEvent._id
                            ? {
                                ...event,
                                ...data
                            }
                            : event
                    )
                );

                setSuccessMessage(
                    "Event updated successfully."
                );
            } else {
                const newEvent = {
                    _id: crypto.randomUUID(),
                    ...data
                };

                setEvents((previous) => [
                    ...previous,
                    newEvent
                ]);

                setSuccessMessage(
                    "Event created successfully."
                );
            }

            setShowForm(false);
            setSelectedEvent(null);
        } catch (error) {
            console.error(error);

            setErrorMessage(
                "Unable to save the event. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = (event) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${event.name}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setEvents((previous) =>
            previous.filter(
                (item) => item._id !== event._id
            )
        );

        setSuccessMessage(
            "Event deleted successfully."
        );
    };

    const handleCancel = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setShowForm(false);
        setSelectedEvent(null);
    };

    const displayedEvents = events.map((event) => {
        const location = testLocations.find(
            (item) =>
                item._id === event.locationId
        );

        return {
            ...event,

            locationName:
                location?.name ??
                "Unknown location"
        };
    });

    return (
        <section className="admin-page">
            <PageHeader
                title="Event Management"
                description="Create, edit, and delete sports activity records."
            />

            <AdminNavigation />

            {errorMessage && (
                <ErrorMessage
                    message={errorMessage}
                />
            )}

            {successMessage && (
                <SuccessMessage
                    message={successMessage}
                />
            )}

            {!showForm && (
                <div className="admin-toolbar">
                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={handleCreate}
                    >
                        Create Event
                    </button>
                </div>
            )}

            {showForm && (
                <EventForm
                    event={selectedEvent}
                    locations={testLocations}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                    isSubmitting={isSubmitting}
                />
            )}

            {!showForm && (
                <ManagementTable
                    columns={eventColumns}
                    data={displayedEvents}
                    getRowId={(event) => event._id}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    emptyMessage="No events available."
                />
            )}
        </section>
    );
}

export default AdminEventsPage;