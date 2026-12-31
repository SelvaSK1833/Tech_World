import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiKey,
    FiUserCheck,
    FiShield,
    FiAlertCircle,
    FiCheck,
    FiUserX,
    FiMail,
    FiPhone,
} from "react-icons/fi";
import "../CSS/userspanel.css";
import { API_BASE_URL } from "../config/api";

const UsersPanel = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [actionMessage, setActionMessage] = useState(null);
    const [resetTarget, setResetTarget] = useState(null);
    const [resetting, setResetting] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/employee-logins/`);
            setUsers(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            console.error("Failed to fetch employee logins:", err);
            setError("Could not load user accounts. Please ensure the Django backend server is running.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // Automatically hide error or success message after 5 seconds
    useEffect(() => {
        if (actionMessage) {
            const timer = setTimeout(() => {
                setActionMessage(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [actionMessage]);

    const handleConfirmReset = async () => {
        if (!resetTarget) return;
        setResetting(true);
        setActionMessage(null);
        try {
            const response = await axios.post(
                `${API_BASE_URL}/employee-logins/${resetTarget.id}/reset-password/`
            );
            setActionMessage({
                type: "success",
                text: response.data.message || `Password for ${resetTarget.emp_fullname} has been reset to Welcome123!`,
            });
            fetchUsers();
        } catch (err) {
            console.error("Failed to reset password:", err);
            setActionMessage({
                type: "error",
                text: "Failed to reset password. Please check your backend connection.",
            });
        } finally {
            setResetting(false);
            setResetTarget(null);
        }
    };

    const getProfileImage = (path) => {
        if (!path) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    const filteredUsers = users.filter((u) => {
        const term = searchTerm.toLowerCase();
        const name = (u.emp_fullname || "").toLowerCase();
        const id = (u.emp_id || "").toLowerCase();
        const email = (u.emp_official_email || "").toLowerCase();
        const dept = (u.emp_department || "").toLowerCase();
        const desig = (u.emp_designation || "").toLowerCase();
        return (
            name.includes(term) ||
            id.includes(term) ||
            email.includes(term) ||
            dept.includes(term) ||
            desig.includes(term)
        );
    });

    // Stats
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.is_active).length;
    const pendingReset = users.filter((u) => u.must_change_password).length;
    const customPassword = totalUsers - pendingReset;

    return (
        <div className="users-panel-container">
            {/* HEADER */}
            <div className="users-header">
                <div className="users-title-group">
                    <h2>User Management</h2>
                </div>

                <div className="users-actions">
                    <div className="users-search-bar">
                        <FiSearch className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by name, ID, email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <button
                        className="users-refresh-btn"
                        onClick={fetchUsers}
                        disabled={loading}
                        title="Refresh users list"
                    >
                        <FiRefreshCw className={loading ? "spin-icon" : ""} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* ACTION BANNER */}
            {actionMessage && (
                <div className={`users-banner ${actionMessage.type}`}>
                    {actionMessage.type === "success" ? <FiCheck /> : <FiAlertCircle />}
                    <span>{actionMessage.text}</span>
                </div>
            )}

            {/* STATS OVERVIEW */}
            <div className="users-stats-grid">
                <div className="stat-card">
                    <div className="stat-icon-wrapper blue">
                        <FiShield />
                    </div>
                    <div className="stat-details">
                        <span className="stat-value">{totalUsers}</span>
                        <span className="stat-label">Total Accounts</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-wrapper green">
                        <FiUserCheck />
                    </div>
                    <div className="stat-details">
                        <span className="stat-value">{activeUsers}</span>
                        <span className="stat-label">Active Users</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-wrapper amber">
                        <FiKey />
                    </div>
                    <div className="stat-details">
                        <span className="stat-value">{pendingReset}</span>
                        <span className="stat-label">Reset / Default Password</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-wrapper purple">
                        <FiCheck />
                    </div>
                    <div className="stat-details">
                        <span className="stat-value">{customPassword}</span>
                        <span className="stat-label">Custom Password Active</span>
                    </div>
                </div>
            </div>

            {/* TABLE */}
            {loading ? (
                <div className="table-status-box">
                    <div className="loading-spinner"></div>
                    <p>Loading user accounts...</p>
                </div>
            ) : error ? (
                <div className="table-error-box">
                    <FiAlertCircle className="error-icon" />
                    <div className="error-content">
                        <h4>Unable to load user credentials</h4>
                        <p>{error}</p>
                    </div>
                    <button className="retry-btn" onClick={fetchUsers}>
                        Retry
                    </button>
                </div>
            ) : filteredUsers.length === 0 ? (
                <div className="table-empty-box">
                    <p>
                        {searchTerm
                            ? "No user accounts match your search."
                            : "No employee login accounts found in the database."}
                    </p>
                </div>
            ) : (
                <div className="users-table-card">
                    <table className="users-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Employee / Full Name</th>
                                <th>Official Email (Login ID)</th>
                                <th>Department</th>
                                <th>Designation</th>
                                <th>Status</th>
                                <th>Password State</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((user) => (
                                <tr key={user.id}>
                                    <td>
                                        <span className="id-badge">{user.emp_id || "N/A"}</span>
                                    </td>
                                    <td>
                                        <div className="user-cell">
                                            {user.emp_profile ? (
                                                <img
                                                    src={getProfileImage(user.emp_profile)}
                                                    alt={user.emp_fullname}
                                                    className="user-avatar"
                                                    onError={(e) => {
                                                        e.target.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="user-avatar-fallback">
                                                    {user.emp_fullname ? user.emp_fullname[0].toUpperCase() : "U"}
                                                </div>
                                            )}
                                            <div className="user-meta">
                                                <strong>{user.emp_fullname}</strong>
                                                <span>{user.emp_phone}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <a href={`mailto:${user.emp_official_email}`} style={{ color: "#064E3B", textDecoration: "none" }}>
                                            {user.emp_official_email}
                                        </a>
                                    </td>
                                    <td>{user.emp_department || "-"}</td>
                                    <td>{user.emp_designation || "-"}</td>
                                    <td>
                                        <span className={`status-badge ${user.is_active ? "active" : "inactive"}`}>
                                            <span className="status-dot"></span>
                                            {user.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        {user.must_change_password ? (
                                            <span className="pwd-badge must-change" title="Using common default password Welcome123">
                                                <FiKey /> Reset (Welcome123)
                                            </span>
                                        ) : (
                                            <span className="pwd-badge active-custom" title="User has set their own personal password">
                                                <FiCheck /> Custom Password
                                            </span>
                                        )}
                                    </td>
                                    <td>
                                        <button
                                            className="reset-pwd-btn"
                                            onClick={() => setResetTarget(user)}
                                            title="Reset password to Welcome123"
                                        >
                                            <FiKey />
                                            <span>Reset Password</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* RESET PASSWORD CONFIRMATION MODAL */}
            {resetTarget && (
                <div className="modal-confirm-overlay">
                    <div className="modal-confirm-box" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-confirm-icon">
                            <FiKey />
                        </div>
                        <h3>Reset Employee Password?</h3>
                        <p>
                            Are you sure you want to reset the password for{" "}
                            <strong>{resetTarget.emp_fullname}</strong> (<code>{resetTarget.emp_official_email}</code>) to the common default:
                            <br />
                            <strong style={{ color: "#dc2626", fontSize: "15px" }}>Welcome123</strong>?
                            <br />
                            <small style={{ color: "#064E3B", marginTop: "8px", display: "inline-block" }}>
                                The employee will be forced to set a new personal password when they sign in.
                            </small>
                        </p>

                        <div className="modal-confirm-actions">
                            <button
                                className="confirm-cancel-btn"
                                onClick={() => setResetTarget(null)}
                                disabled={resetting}
                            >
                                Cancel
                            </button>
                            <button
                                className="confirm-submit-btn"
                                onClick={handleConfirmReset}
                                disabled={resetting}
                            >
                                {resetting ? "Resetting..." : "Confirm & Reset"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersPanel;

