import { useEffect, useState } from "react";

import PageHeader from "../components/PageHeader.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import ManagementTable from "../components/admin/ManagementTable.jsx";
import UserForm from "../components/admin/UserForm.jsx";

import LoadingMessage from "../components/LoadingMessage.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import SuccessMessage from "../components/SuccessMessage.jsx";

import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/useAuth.js";

const userColumns = [
    {
        key: "username",
        label: "Username"
    },
    {
        key: "roleDisplay",
        label: "Role"
    }
];

function AdminUsersPage() {
    const { user: currentUser } = useAuth();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingError, setLoadingError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingUserId, setDeletingUserId] = useState(null);

    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    // Retrieve users from MongoDB.
    useEffect(() => {
        let active = true;

        async function loadUsers() {
            setLoading(true);
            setLoadingError("");

            try {
                const result = await apiRequest("/users");

                if (!active) {
                    return;
                }

                if (!Array.isArray(result.data)) {
                    throw new Error(
                        "Unexpected user response format."
                    );
                }

                setUsers(result.data);
            } catch (error) {
                if (active) {
                    setLoadingError(error.message);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadUsers();

        return () => {
            active = false;
        };
    }, [refreshKey]);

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

    const handleCancel = () => {
        setSuccessMessage("");
        setErrorMessage("");
        setShowForm(false);
        setSelectedUser(null);
    };

    // Create or update a user.
    const handleSubmit = async (data) => {
        if (isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            if (selectedUser) {
                await apiRequest(
                    `/users/${selectedUser._id}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(data)
                    }
                );

                setSuccessMessage(
                    "User updated successfully."
                );
            } else {
                await apiRequest(
                    "/users",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                setSuccessMessage(
                    "User created successfully."
                );
            }

            setShowForm(false);
            setSelectedUser(null);

            setRefreshKey(
                (previous) => previous + 1
            );
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete a user.
    const handleDelete = async (user) => {
        if (deletingUserId !== null) {
            return;
        }

        // Prevent deleting the currently logged-in admin.
        if (user._id === currentUser?.id) {
            setErrorMessage(
                "You cannot delete your own administrator account."
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete user "${user.username}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setDeletingUserId(user._id);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            await apiRequest(
                `/users/${user._id}`,
                {
                    method: "DELETE"
                }
            );

            setSuccessMessage(
                "User deleted successfully."
            );

            setRefreshKey(
                (previous) => previous + 1
            );
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setDeletingUserId(null);
        }
    };

    const displayedUsers = users.map((user) => ({
        ...user,
        roleDisplay:
            user.role === "admin"
                ? "Administrator"
                : "User"
    }));

    return (
        <section className="admin-page">
            <PageHeader
                title="User Management"
                description="Create, edit, and delete user accounts."
            />

            <AdminNavigation />

            {loadingError && (
                <ErrorMessage message={loadingError} />
            )}

            {errorMessage && (
                <ErrorMessage message={errorMessage} />
            )}

            {successMessage && (
                <SuccessMessage message={successMessage} />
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
                loading ? (
                    <LoadingMessage message="Loading users..." />
                ) : !loadingError ? (
                    <ManagementTable
                        columns={userColumns}
                        data={displayedUsers}
                        getRowId={(user) => user._id}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        emptyMessage="No users available."
                    />
                ) : null
            )}

            {!showForm && (
                <button
                    type="button"
                    className="admin-floating-create"
                    onClick={handleCreate}
                >
                    <span
                        className="admin-floating-icon"
                        aria-hidden="true"
                    >
                        +
                    </span>

                    Create User
                </button>
            )}
        </section>
    );
}

export default AdminUsersPage;