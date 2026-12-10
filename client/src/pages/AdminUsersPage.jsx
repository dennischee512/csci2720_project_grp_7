import { useState } from "react";

import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import ManagementTable from "../components/admin/ManagementTable.jsx";
import UserForm from "../components/admin/UserForm.jsx";
import SuccessMessage from "../components/SuccessMessage.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";

const userColumns = [
    {
        key: "username",
        label: "Username"
    },
    {
        key: "role",
        label: "Role"
    }
];

function AdminUsersPage() {
    const [users, setUsers] = useState([]);

    const [showForm, setShowForm] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleCreate = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedUser(null);
        setShowForm(true);
    };

    const handleEdit = (user) => {
        setSuccessMessage("");
        setErrorMessage("");
        setSelectedUser(user);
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
            const {
                username,
                role
            } = data;

            if (selectedUser) {
                setUsers((previous) =>
                    previous.map((user) =>
                        user._id === selectedUser._id
                            ? {
                                ...user,
                                username,
                                role
                            }
                            : user
                    )
                );

                setSuccessMessage(
                    "User updated successfully."
                );
            } else {
                const newUser = {
                    _id: crypto.randomUUID(),
                    username,
                    role
                };

                setUsers((previous) => [
                    ...previous,
                    newUser
                ]);

                setSuccessMessage(
                    "User created successfully."
                );
            }

            setShowForm(false);
            setSelectedUser(null);
        } catch (error) {
            console.error(error);

            setErrorMessage(
                "Unable to save the user. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = (user) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete user "${user.username}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setUsers((previous) =>
            previous.filter(
                (item) => item._id !== user._id
            )
        );

        setSuccessMessage(
            "User deleted successfully."
        );
    };

    const handleCancel = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setShowForm(false);
        setSelectedUser(null);
    };

    return (
        <section className="admin-page">
            <PageHeader
                title="User Management"
                description="Create, edit, and delete user accounts."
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
                        Create User
                    </button>
                </div>
            )}

            {showForm && (
                <UserForm
                    user={selectedUser}
                    onSubmit={handleSubmit}
                    onCancel={handleCancel}
                    isSubmitting={isSubmitting}
                />
            )}

            {!showForm && (
                <ManagementTable
                    columns={userColumns}
                    data={users}
                    getRowId={(user) => user._id}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    emptyMessage="No users available."
                />
            )}
        </section>
    );
}

export default AdminUsersPage;