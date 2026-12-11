import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { apiRequest } from "../services/api";

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,50}$/;
const PASSWORD_MIN_LENGTH = 8;

function SignUpPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (user) return <Navigate to="/locations" replace />;

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!USERNAME_PATTERN.test(username.trim())) {
            setError(
                "Username must be 3-50 characters and contain only letters, numbers, dots, underscores, or hyphens."
            );
            return;
        }

        if (password.length < PASSWORD_MIN_LENGTH) {
            setError(
                `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`
            );
            return;
        }

        if (!confirmPassword) {
            setError("Please confirm your password.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            await apiRequest("/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    username: username.trim(),
                    password
                })
            });
            navigate("/login", {
                state: {
                    successMessage:
                        "Account created successfully. Please log in."
                }
            });
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="auth-page">
            <div className="auth-card">
                <div className="auth-heading">
                    <span className="auth-kicker">Sports Activity Locator</span>
                    <h1>Create your account</h1>
                    <p>Sign up to explore locations and save favourites.</p>
                </div>
                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    {error && (
                        <div className="form-error" role="alert">
                            {error}
                        </div>
                    )}
                    <label>
                        Username
                        <input
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            autoComplete="username"
                            minLength={3}
                            maxLength={50}
                            required
                        />
                    </label>
                    <label>
                        Password
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            autoComplete="new-password"
                            required
                        />
                    </label>
                    <label>
                        Confirm Password
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(event) =>
                                setConfirmPassword(event.target.value)
                            }
                            autoComplete="new-password"
                            required
                        />
                    </label>
                    <button
                        className="primary-button"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? "Signing up..." : "Sign Up"}
                    </button>
                    <p className="auth-demo auth-switch">
                        Already have an account?{" "}
                        <Link to="/login">Log in</Link>
                    </p>
                </form>
            </div>
        </section>
    );
}

export default SignUpPage;
