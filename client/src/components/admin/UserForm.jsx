import { useEffect, useState } from "react";
import PropTypes from "prop-types";

const emptyForm = {
    username: "",
    password: "",
    role: "user"
};

function UserForm({
    user = null,
    onSubmit,
    onCancel,
    isSubmitting = false
}) {
    const [formData, setFormData] = useState({
        ...emptyForm
    });

    const isEditing = user !== null;

    useEffect(() => {
        if (user) {
            setFormData({
                username: user.username ?? "",
                password: "",
                role: user.role ?? "user"
            });
        } else {
            setFormData({
                ...emptyForm
            });
        }
    }, [user]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        const submittedData = {
            username: formData.username.trim(),
            role: formData.role
        };

        // Only include the password when supplied.
        if (formData.password !== "") {
            submittedData.password =
                formData.password;
        }

        onSubmit(submittedData);
    };

    return (
        <form
            className="admin-form"
            onSubmit={handleSubmit}
        >
            <h2>
                {isEditing
                    ? "Edit User"
                    : "Create User"}
            </h2>

            <div className="admin-form-field">
                <label htmlFor="user-username">
                    Username
                </label>

                <input
                    id="user-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="[a-zA-Z0-9._-]{3,50}"
                    title="Use 3–50 characters: letters, numbers, dots, underscores, or hyphens."
                />
            </div>

            <div className="admin-form-field">
                <label htmlFor="user-password">
                    Password
                </label>

                <input
                    id="user-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    required={!isEditing}
                    minLength={8}
                />

                {isEditing && (
                    <small>
                        Leave blank to keep the
                        existing password.
                    </small>
                )}
            </div>

            <div className="admin-form-field">
                <label htmlFor="user-role">
                    Role
                </label>

                <select
                    id="user-role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    required
                >
                    <option value="user">
                        User
                    </option>

                    <option value="admin">
                        Administrator
                    </option>
                </select>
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
                            : "Create User"}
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

UserForm.propTypes = {
    user: PropTypes.shape({
        _id: PropTypes.string,
        username: PropTypes.string,
        role: PropTypes.oneOf([
            "user",
            "admin"
        ])
    }),

    onSubmit: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    isSubmitting: PropTypes.bool,
};

export default UserForm;