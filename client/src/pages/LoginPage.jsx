import { useState } from "react";
import {
    Link,
    Navigate,
    useLocation,
    useNavigate
} from "react-router-dom";
import SuccessMessage from "../components/SuccessMessage.jsx";
import { useAuth } from "../context/useAuth.js";

function LoginPage() {
    const { user, login } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (user) return <Navigate to="/locations" replace />;

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(username, password);
            navigate("/locations");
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
                    <h1>Welcome back</h1>
                    <p>Sign in to explore locations and save favourites.</p>
                </div>
                <SuccessMessage
                    message={
                        typeof location.state?.successMessage === "string"
                            ? location.state.successMessage
                            : ""
                    }
                />
                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && <div className="form-error" role="alert">{error}</div>}
                    <label>
                        Username
                        <input
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            autoComplete="username"
                            required
                        />
                    </label>
                    <label>
                        Password
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <button className="primary-button" type="submit" disabled={submitting}>
                        {submitting ? "Signing in..." : "Sign in"}
                    </button>
                    <p className="auth-demo auth-switch">
                        Don&apos;t have an account?{" "}
                        <Link to="/signup">Sign up</Link>
                    </p>
                </form>
            </div>
        </section>
    );
}

export default LoginPage;