import React, { useState, useEffect } from "react";
import axios from "axios";
import "../CSS/signin.css";
import Logo1 from "../assets/Logo Image/TW Logo.png";
import Logo2 from "../assets/Logo Image/TW Text.png";
import { FaUser, FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api";

export default function Sign_in() {
    const navigate = useNavigate();

    // Invalidate any existing session when landing on the sign-in page
    // (e.g. initial load, browser back button, or sign out)
    useEffect(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    }, []);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Forced Password Change Modal (After Reset / Default Password)
    const [showChangeModal, setShowChangeModal] = useState(false);
    const [pendingEmail, setPendingEmail] = useState("");
    const [pwdForm, setPwdForm] = useState({
        current_password: "",
        new_password: "",
        confirm_password: "",
    });
    const [showCurrentPwd, setShowCurrentPwd] = useState(false);
    const [showNewPwd, setShowNewPwd] = useState(false);
    const [showConfirmPwd, setShowConfirmPwd] = useState(false);
    const [changeLoading, setChangeLoading] = useState(false);
    const [changeError, setChangeError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await axios.post(`${API_BASE_URL}/employee/login/`, {
                email: email.trim(),
                password: password,
            });

            if (response.data.status === "must_change_password") {
                // Must change password before proceeding
                setPendingEmail(response.data.email || email.trim());
                setPwdForm({
                    current_password: password,
                    new_password: "",
                    confirm_password: "",
                });
                setShowChangeModal(true);
            } else if (response.data.status === "success") {
                // Success: store in localStorage and go to dashboard
                localStorage.setItem("user", JSON.stringify(response.data.employee));
                localStorage.setItem("token", response.data.employee?.emp_official_email || "auth_session");
                navigate("/Dashboard", { replace: true });
            }
        } catch (err) {
            console.error("Sign in failed:", err);
            if (err.response && err.response.data && err.response.data.error) {
                setError(err.response.data.error);
            } else {
                setError("Unable to connect to the server. Please verify Django backend is running.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleChangePasswordSubmit = async (e) => {
        e.preventDefault();
        setChangeError(null);

        if (pwdForm.new_password !== pwdForm.confirm_password) {
            setChangeError("New password and confirm password do not match.");
            return;
        }

        if (pwdForm.new_password === "Welcome123") {
            setChangeError("New password cannot be the common default password (Welcome123).");
            return;
        }

        if (pwdForm.new_password.length < 6) {
            setChangeError("New password must be at least 6 characters.");
            return;
        }

        setChangeLoading(true);

        try {
            const response = await axios.post(`${API_BASE_URL}/employee/change-password/`, {
                email: pendingEmail,
                current_password: pwdForm.current_password,
                new_password: pwdForm.new_password,
                confirm_password: pwdForm.confirm_password,
            });

            if (response.data.status === "success") {
                localStorage.setItem("user", JSON.stringify(response.data.employee));
                localStorage.setItem("token", response.data.employee?.emp_official_email || "auth_session");
                setShowChangeModal(false);
                navigate("/Dashboard", { replace: true });
            }
        } catch (err) {
            console.error("Password change failed:", err);
            if (err.response && err.response.data && err.response.data.error) {
                setChangeError(err.response.data.error);
            } else {
                setChangeError("Failed to update password. Please try again.");
            }
        } finally {
            setChangeLoading(false);
        }
    };

    return (
        <>
            <div className="signin-container">
                <div className="logo-container">
                    <img className="Logo-1" src={Logo1} alt="Tech World Logo" />
                    <img className="Logo-2" src={Logo2} alt="Tech World Text" />
                </div>

                <div className="Background-container">
                    <div className="Welcome-text">
                        <h2>WELCOME TO</h2>
                    </div>

                    <div className="Welcome-text">
                        <h1>TECH WORLD</h1>
                    </div>

                    <div className="Welcome-text">
                        <h6>"We're changing the world with technology"</h6>
                    </div>

                    <form className="signin-form" onSubmit={handleSubmit}>
                        {error && <div className="signin-error-box">{error}</div>}

                        <div className="input-group">
                            <FaUser className="input-icon" />
                            <input
                                type="email"
                                id="username"
                                name="username"
                                placeholder=" "
                                autoComplete="off"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                            <label htmlFor="username">Email ID</label>
                        </div>

                        <div className="input-group">
                            <FaLock className="input-icon" />
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                placeholder=" "
                                autoComplete="off"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <label htmlFor="password">Password</label>
                            <button
                                type="button"
                                className="pwd-toggle-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                title={showPassword ? "Hide password" : "Show password"}
                                tabIndex={-1}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>

                        <div>
                            <button className="submit-button" type="submit" disabled={loading}>
                                <span>{loading ? "Signing In..." : "Sign In"}</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* MANDATORY PASSWORD CHANGE MODAL */}
            {showChangeModal && (
                <div className="change-pwd-overlay">
                    <div className="change-pwd-box">
                        <h3>Reset Default Password</h3>
                        <p>
                            Your account is using the common default password (<code>Welcome123</code>).
                            Please set your own personal password to proceed to your dashboard.
                        </p>

                        {changeError && <div className="signin-error-box">{changeError}</div>}

                        <form onSubmit={handleChangePasswordSubmit} className="change-pwd-form">
                            <div className="change-pwd-field">
                                <input
                                    type={showCurrentPwd ? "text" : "password"}
                                    className="change-pwd-input"
                                    placeholder="Current Password (Welcome123)"
                                    required
                                    value={pwdForm.current_password}
                                    onChange={(e) =>
                                        setPwdForm({ ...pwdForm, current_password: e.target.value })
                                    }
                                />
                                <button
                                    type="button"
                                    className="change-pwd-toggle-btn"
                                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                                    title={showCurrentPwd ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    {showCurrentPwd ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>

                            <div className="change-pwd-field">
                                <input
                                    type={showNewPwd ? "text" : "password"}
                                    className="change-pwd-input"
                                    placeholder="Enter New Password (min 6 chars)"
                                    required
                                    value={pwdForm.new_password}
                                    onChange={(e) =>
                                        setPwdForm({ ...pwdForm, new_password: e.target.value })
                                    }
                                />
                                <button
                                    type="button"
                                    className="change-pwd-toggle-btn"
                                    onClick={() => setShowNewPwd(!showNewPwd)}
                                    title={showNewPwd ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    {showNewPwd ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>

                            <div className="change-pwd-field">
                                <input
                                    type={showConfirmPwd ? "text" : "password"}
                                    className="change-pwd-input"
                                    placeholder="Confirm New Password"
                                    required
                                    value={pwdForm.confirm_password}
                                    onChange={(e) =>
                                        setPwdForm({ ...pwdForm, confirm_password: e.target.value })
                                    }
                                />
                                <button
                                    type="button"
                                    className="change-pwd-toggle-btn"
                                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                                    title={showConfirmPwd ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    {showConfirmPwd ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>

                            <button
                                type="submit"
                                className="change-pwd-submit-btn"
                                disabled={changeLoading}
                            >
                                {changeLoading ? "Updating..." : "Update Password & Continue"}
                            </button>

                            <button
                                type="button"
                                className="change-pwd-cancel-btn"
                                onClick={() => setShowChangeModal(false)}
                            >
                                Back to Sign In
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
