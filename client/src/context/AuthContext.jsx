import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { apiRequest } from "../services/api";
import { AuthContext } from "./authContext.js";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiRequest("/auth/me")
            .then((data) => setUser(data.user))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, []);

    async function login(username, password) {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });
        setUser(data.user);
        return data.user;
    }

    async function logout() {
        await apiRequest("/auth/logout", { method: "POST" });
        setUser(null);
    }

    const value = useMemo(
        () => ({ user, loading, login, logout }),
        [user, loading]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

AuthProvider.propTypes = {
    children: PropTypes.node.isRequired
};
