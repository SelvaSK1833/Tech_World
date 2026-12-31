import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import {
    FiSearch,
    FiRefreshCw,
    FiMail,
    FiPhone,
    FiUser,
    FiAlertCircle,
    FiPlus,
    FiX,
    FiUpload,
    FiCheck,
    FiEdit2,
} from "react-icons/fi";

import "../CSS/EmployeeDetails.css";

const EmployeeDetails = () => {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    // Add Employee Modal States
    const [showAddModal, setShowAddModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState(null);
    const [formSuccess, setFormSuccess] = useState(null);
    const [formData, setFormData] = useState({
        emp_firstname: "",
        emp_lastname: "",
        emp_official_email: "",
        emp_phone: "",
        emp_department: "",
        emp_designation: "",
        is_active: true,
    });
    const [profileFile, setProfileFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);

    // Edit Employee Modal States
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingEmpId, setEditingEmpId] = useState(null);
    const [editSubmitting, setEditSubmitting] = useState(false);
    const [editFormError, setEditFormError] = useState(null);
    const [editFormData, setEditFormData] = useState({
        emp_id: "",
        emp_firstname: "",
        emp_lastname: "",
        emp_official_email: "",
        emp_phone: "",
        emp_department: "",
        emp_designation: "",
        is_active: true,
    });
    const [editProfileFile, setEditProfileFile] = useState(null);
    const [editPreviewUrl, setEditPreviewUrl] = useState(null);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleEditInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setEditFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setProfileFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleEditFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setEditProfileFile(file);
            setEditPreviewUrl(URL.createObjectURL(file));
        }
    };

    const resetForm = () => {
        setFormData({
            emp_firstname: "",
            emp_lastname: "",
            emp_official_email: "",
            emp_phone: "",
            emp_department: "",
            emp_designation: "",
            is_active: true,
        });
        setProfileFile(null);
        setPreviewUrl(null);
        setFormError(null);
    };

    const handleOpenEditModal = (emp) => {
        setEditingEmpId(emp.id);
        setEditFormData({
            emp_id: emp.emp_id || "",
            emp_firstname: emp.emp_firstname || "",
            emp_lastname: emp.emp_lastname || "",
            emp_official_email: emp.emp_official_email || "",
            emp_phone: emp.emp_phone || "",
            emp_department: emp.emp_department || "",
            emp_designation: emp.emp_designation || "",
            is_active: emp.is_active !== undefined ? emp.is_active : true,
        });
        setEditProfileFile(null);
        setEditPreviewUrl(emp.emp_profile_picture ? getProfileImage(emp.emp_profile_picture) : null);
        setEditFormError(null);
        setShowEditModal(true);
    };

    const handleAddEmployee = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setFormError(null);

        try {
            const payload = new FormData();
            payload.append("emp_firstname", formData.emp_firstname);
            payload.append("emp_lastname", formData.emp_lastname);
            payload.append("emp_official_email", formData.emp_official_email);
            payload.append("emp_phone", formData.emp_phone);
            if (formData.emp_department) {
                payload.append("emp_department", formData.emp_department);
            }
            if (formData.emp_designation) {
                payload.append("emp_designation", formData.emp_designation);
            }
            payload.append("is_active", formData.is_active);
            if (profileFile) {
                payload.append("emp_profile_picture", profileFile);
            }

            await axios.post(`${API_BASE_URL}/employees/`, payload, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            resetForm();
            setShowAddModal(false);
            setFormSuccess("Employee added successfully to the database!");
            setTimeout(() => setFormSuccess(null), 4000);
            fetchEmployees();
        } catch (err) {
            console.error("Failed to add employee:", err);
            if (err.response && err.response.data) {
                const data = err.response.data;
                if (typeof data === "object") {
                    const messages = Object.entries(data)
                        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
                        .join(" | ");
                    setFormError(messages);
                } else {
                    setFormError("Server error occurred while adding employee.");
                }
            } else {
                setFormError("Network error. Please make sure the Django server is running.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditEmployee = async (e) => {
        e.preventDefault();
        setEditSubmitting(true);
        setEditFormError(null);

        try {
            const payload = new FormData();
            payload.append("emp_firstname", editFormData.emp_firstname);
            payload.append("emp_lastname", editFormData.emp_lastname);
            payload.append("emp_official_email", editFormData.emp_official_email);
            payload.append("emp_phone", editFormData.emp_phone);
            if (editFormData.emp_department) {
                payload.append("emp_department", editFormData.emp_department);
            }
            if (editFormData.emp_designation) {
                payload.append("emp_designation", editFormData.emp_designation);
            }
            payload.append("is_active", editFormData.is_active);

            if (editProfileFile) {
                payload.append("emp_profile_picture", editProfileFile);
            }

            await axios.put(`${API_BASE_URL}/employees/${editingEmpId}/`, payload, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            setShowEditModal(false);
            setFormSuccess(`Employee ${editFormData.emp_id || ""} updated successfully!`);
            setTimeout(() => setFormSuccess(null), 4000);
            fetchEmployees();
        } catch (err) {
            console.error("Failed to update employee:", err);
            if (err.response && err.response.data) {
                const data = err.response.data;
                if (typeof data === "object") {
                    const messages = Object.entries(data)
                        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
                        .join(" | ");
                    setEditFormError(messages);
                } else {
                    setEditFormError("Server error occurred while updating employee.");
                }
            } else {
                setEditFormError("Network error. Please make sure the Django server is running.");
            }
        } finally {
            setEditSubmitting(false);
        }
    };

    const fetchEmployees = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/employees/`);
            setEmployees(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            console.error("Failed to fetch employee details:", err);
            setError(`Could not connect to the backend API (${API_BASE_URL}/employees/). Please ensure the Django server is running.`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEmployees();
    }, []);

    const getProfileImage = (path) => {
        if (!path) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    const filteredEmployees = employees
        .filter((emp) => {
            const term = searchTerm.toLowerCase();
            const fullName = `${emp.emp_firstname || ""} ${emp.emp_lastname || ""}`.toLowerCase();
            const empId = (emp.emp_id || "").toLowerCase();
            const email = (emp.emp_official_email || "").toLowerCase();
            const designation = (emp.emp_department || "").toLowerCase();
            const phone = (emp.emp_phone || "").toLowerCase();
            return (
                fullName.includes(term) ||
                empId.includes(term) ||
                email.includes(term) ||
                designation.includes(term) ||
                phone.includes(term)
            );
        })
        .sort((a, b) => (a.emp_id || "").localeCompare(b.emp_id || "", undefined, { numeric: true }));

    return (
        <div className="employee-details-container">
            {/* HEADER */}
            <div className="emp-header">
                <div className="emp-title-group">
                    <h2>Employee Details</h2>
                </div>

                <div className="emp-actions">
                    <div className="emp-search-bar">
                        <FiSearch className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by name, ID, designation..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        className="emp-refresh-btn"
                        onClick={fetchEmployees}
                        disabled={loading}
                        title="Refresh employees"
                    >
                        <FiRefreshCw className={loading ? "spin-icon" : ""} />
                        <span>Refresh</span>
                    </button>
                    <button
                        className="add-emp-btn"
                        onClick={() => {
                            setFormError(null);
                            setShowAddModal(true);
                        }}
                        title="Add new employee"
                    >
                        <FiPlus />
                        <span>Add Employee</span>
                    </button>
                </div>
            </div>

            {/* SUCCESS BANNER */}
            {formSuccess && (
                <div className="table-success-banner">
                    <FiCheck className="success-icon" />
                    <span>{formSuccess}</span>
                </div>
            )}

            {/* STATUS STATES & TABLE */}
            {loading ? (
                <div className="table-status-box">
                    <div className="loading-spinner"></div>
                    <p>Loading employee details...</p>
                </div>
            ) : error ? (
                <div className="table-error-box">
                    <FiAlertCircle className="error-icon" />
                    <div className="error-content">
                        <h4>Unable to load employees</h4>
                        <p>{error}</p>
                    </div>
                    <button className="retry-btn" onClick={fetchEmployees}>
                        Retry
                    </button>
                </div>
            ) : filteredEmployees.length === 0 ? (
                <div className="table-empty-box">
                    <p>
                        {searchTerm
                            ? "No employees match your search criteria."
                            : "No employee records found in the database."}
                    </p>
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="employee-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Profile</th>
                                <th>Full Name</th>
                                <th>Official Email</th>
                                <th>Phone</th>
                                <th>Department</th>
                                <th>Designation</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEmployees.map((emp) => (
                                <tr key={emp.id || emp.emp_id}>
                                    <td>
                                        <span className="emp-id-badge">
                                            {emp.emp_id || "N/A"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="emp-avatar-wrapper">
                                            {emp.emp_profile_picture ? (
                                                <img
                                                    src={getProfileImage(emp.emp_profile_picture)}
                                                    alt={`${emp.emp_firstname} ${emp.emp_lastname}`}
                                                    className="emp-avatar-img"
                                                    onError={(e) => {
                                                        e.target.style.display = "none";
                                                        if (e.target.nextSibling) {
                                                            e.target.nextSibling.style.display = "flex";
                                                        }
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className="emp-avatar-fallback"
                                                style={{
                                                    display: emp.emp_profile_picture ? "none" : "flex",
                                                }}
                                            >
                                                {emp.emp_firstname ? emp.emp_firstname[0].toUpperCase() : <FiUser />}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="emp-name-cell">
                                        <strong>{emp.emp_firstname} {emp.emp_lastname}</strong>
                                    </td>
                                    <td>
                                        <a
                                            href={`mailto:${emp.emp_official_email}`}
                                            className="emp-email-link"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <FiMail className="cell-icon" />
                                            {emp.emp_official_email}
                                        </a>
                                    </td>
                                    <td>
                                        <span className="emp-phone">
                                            <FiPhone className="cell-icon" />
                                            {emp.emp_phone}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="emp-designation-badge">
                                            {emp.emp_department || "Not Assigned"}
                                        </span>
                                    </td>
                                    <td className="emp-desc-cell" title={emp.emp_designation || ""}>
                                        {emp.emp_designation || "-"}
                                    </td>
                                    <td>
                                        <span className={`emp-status-badge ${emp.is_active !== false ? "active" : "inactive"}`}>
                                            <span className="status-dot"></span>
                                            {emp.is_active !== false ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className="emp-edit-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenEditModal(emp);
                                            }}
                                            title="Edit employee details"
                                        >
                                            <FiEdit2 />
                                            <span>Edit</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ADD EMPLOYEE MODAL */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <div className="modal-header">
                            <div className="modal-title-group">
                                <h3>Add New Employee</h3>
                                <p className="modal-subtitle">
                                    Employee ID is auto-assigned (e.g. <code>TW0001</code>).
                                </p>
                            </div>
                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={() => !submitting && setShowAddModal(false)}
                                aria-label="Close modal"
                            >
                                <FiX />
                            </button>
                        </div>

                        {formError && (
                            <div className="modal-error-box">
                                <FiAlertCircle className="modal-error-icon" />
                                <span>{formError}</span>
                            </div>
                        )}

                        <form onSubmit={handleAddEmployee} className="modal-form">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>First Name <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="emp_firstname"
                                        required
                                        placeholder="e.g. John"
                                        value={formData.emp_firstname}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Last Name <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="emp_lastname"
                                        required
                                        placeholder="e.g. Doe"
                                        value={formData.emp_lastname}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Official Email <span className="req">*</span></label>
                                    <input
                                        type="email"
                                        name="emp_official_email"
                                        required
                                        placeholder="e.g. john.doe@techworld.com"
                                        value={formData.emp_official_email}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Phone Number <span className="req">*</span></label>
                                    <input
                                        type="tel"
                                        name="emp_phone"
                                        required
                                        maxLength={10}
                                        placeholder="e.g. 9876543210"
                                        value={formData.emp_phone}
                                        onChange={handleInputChange}
                                    />
                                </div>

                                <div className="form-group full-width">
                                    <label>Department <span className="req">*</span></label>
                                    <select
                                        name="emp_department"
                                        required
                                        value={formData.emp_department}
                                        onChange={handleInputChange}
                                    >
                                        <option value="" disabled>-- Select Department --</option>
                                        <option value="Admin">Admin</option>
                                        <option value="HR">HR</option>
                                        <option value="IT">IT</option>
                                        <option value="Developer">Developer</option>
                                        <option value="Tester">Tester</option>
                                    </select>
                                </div>

                                <div className="form-group full-width">
                                    <label>Designation <span className="req">*</span></label>
                                    <select
                                        name="emp_designation"
                                        required
                                        value={formData.emp_designation}
                                        onChange={handleInputChange}
                                    >
                                        <option value="" disabled>-- Select Designation --</option>
                                        <option value="Manager">Manager</option>
                                        <option value="Ass.Manager">Ass.Manager</option>
                                        <option value="Team Lead">Team Lead</option>
                                        <option value="User">User</option>
                                    </select>
                                </div>

                                {/* STATUS CHECKBOX */}
                                <div className="form-group full-width status-checkbox-group">
                                    <label className="status-checkbox-label">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            className="status-checkbox"
                                        />
                                        <span className="checkbox-custom"></span>
                                        <span className="status-label-content">
                                            <span className="status-label-title">Employee Status</span>
                                            <span className={`status-pill ${formData.is_active ? "active" : "inactive"}`}>
                                                {formData.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </span>
                                    </label>
                                    <p className="status-help-text">
                                        {formData.is_active
                                            ? "Employee will be created with Active status."
                                            : "Employee will be created with Inactive status."}
                                    </p>
                                </div>

                                <div className="form-group full-width">
                                    <label>Profile Picture</label>
                                    <div className="file-upload-container">
                                        <input
                                            type="file"
                                            id="add_modal_profile_pic"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            style={{ display: "none" }}
                                        />
                                        <label htmlFor="add_modal_profile_pic" className="file-upload-dropzone">
                                            {previewUrl ? (
                                                <div className="preview-container">
                                                    <img src={previewUrl} alt="Preview" className="avatar-preview-img" />
                                                    <div className="preview-text">
                                                        <strong>{profileFile ? profileFile.name : "Photo selected"}</strong>
                                                        <span>Click to change picture</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="upload-placeholder">
                                                    <FiUpload className="upload-icon" />
                                                    <span>Upload employee photo (JPG, PNG, WebP)</span>
                                                </div>
                                            )}
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="modal-cancel-btn"
                                    onClick={() => {
                                        resetForm();
                                        setShowAddModal(false);
                                    }}
                                    disabled={submitting}
                                >
                                    Close
                                </button>
                                <button
                                    type="submit"
                                    className="modal-submit-btn"
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <>
                                            <span className="btn-spinner"></span>
                                            <span>Saving...</span>
                                        </>
                                    ) : (
                                        <span>Save Employee</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* EDIT EMPLOYEE MODAL */}
            {showEditModal && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <div className="modal-header">
                            <div className="modal-title-group">
                                <div className="modal-title-row">
                                    <h3>Edit Employee Details</h3>
                                    <span className="emp-id-badge modal-emp-id">{editFormData.emp_id}</span>
                                </div>
                                <p className="modal-subtitle">
                                    Update employee details, designation, and active/inactive status.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={() => !editSubmitting && setShowEditModal(false)}
                                aria-label="Close modal"
                            >
                                <FiX />
                            </button>
                        </div>

                        {editFormError && (
                            <div className="modal-error-box">
                                <FiAlertCircle className="modal-error-icon" />
                                <span>{editFormError}</span>
                            </div>
                        )}

                        <form onSubmit={handleEditEmployee} className="modal-form">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>First Name <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="emp_firstname"
                                        required
                                        placeholder="e.g. John"
                                        value={editFormData.emp_firstname}
                                        onChange={handleEditInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Last Name <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="emp_lastname"
                                        required
                                        placeholder="e.g. Doe"
                                        value={editFormData.emp_lastname}
                                        onChange={handleEditInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Official Email <span className="req">*</span></label>
                                    <input
                                        type="email"
                                        name="emp_official_email"
                                        required
                                        placeholder="e.g. john.doe@techworld.com"
                                        value={editFormData.emp_official_email}
                                        onChange={handleEditInputChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Phone Number <span className="req">*</span></label>
                                    <input
                                        type="tel"
                                        name="emp_phone"
                                        required
                                        maxLength={10}
                                        placeholder="10 digits phone number"
                                        value={editFormData.emp_phone}
                                        onChange={handleEditInputChange}
                                    />
                                </div>

                                <div className="form-group full-width">
                                    <label>Department <span className="req">*</span></label>
                                    <select
                                        name="emp_department"
                                        required
                                        value={editFormData.emp_department}
                                        onChange={handleEditInputChange}
                                    >
                                        <option value="" disabled>-- Select Department --</option>
                                        <option value="Admin">Admin</option>
                                        <option value="HR">HR</option>
                                        <option value="IT">IT</option>
                                        <option value="Developer">Developer</option>
                                        <option value="Tester">Tester</option>
                                    </select>
                                </div>

                                <div className="form-group full-width">
                                    <label>Designation <span className="req">*</span></label>
                                    <select
                                        name="emp_designation"
                                        required
                                        value={editFormData.emp_designation}
                                        onChange={handleEditInputChange}
                                    >
                                        <option value="" disabled>-- Select Designation --</option>
                                        <option value="Manager">Manager</option>
                                        <option value="Ass.Manager">Ass.Manager</option>
                                        <option value="Team Lead">Team Lead</option>
                                        <option value="User">User</option>
                                    </select>
                                </div>

                                {/* STATUS CHECKBOX */}
                                <div className="form-group full-width status-checkbox-group">
                                    <label className="status-checkbox-label">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            checked={editFormData.is_active}
                                            onChange={handleEditInputChange}
                                            className="status-checkbox"
                                        />
                                        <span className="checkbox-custom"></span>
                                        <span className="status-label-content">
                                            <span className="status-label-title">Employee Status</span>
                                            <span className={`status-pill ${editFormData.is_active ? "active" : "inactive"}`}>
                                                {editFormData.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </span>
                                    </label>
                                    <p className="status-help-text">
                                        {editFormData.is_active
                                            ? "Employee is currently Active with privileges enabled."
                                            : "Employee is currently Inactive / Deactivated."}
                                    </p>
                                </div>

                                <div className="form-group full-width">
                                    <label>Profile Picture</label>
                                    <div className="file-upload-container">
                                        <input
                                            type="file"
                                            id="edit_modal_profile_pic"
                                            accept="image/*"
                                            onChange={handleEditFileChange}
                                            style={{ display: "none" }}
                                        />
                                        <label htmlFor="edit_modal_profile_pic" className="file-upload-dropzone">
                                            {editPreviewUrl ? (
                                                <div className="preview-container">
                                                    <img src={editPreviewUrl} alt="Preview" className="avatar-preview-img" />
                                                    <div className="preview-text">
                                                        <strong>{editProfileFile ? editProfileFile.name : "Current Photo"}</strong>
                                                        <span>Click to replace photo</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="upload-placeholder">
                                                    <FiUpload className="upload-icon" />
                                                    <span>Upload new photo (optional)</span>
                                                </div>
                                            )}
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="modal-cancel-btn"
                                    onClick={() => setShowEditModal(false)}
                                    disabled={editSubmitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="modal-submit-btn"
                                    disabled={editSubmitting}
                                >
                                    {editSubmitting ? (
                                        <>
                                            <span className="btn-spinner"></span>
                                            <span>Updating...</span>
                                        </>
                                    ) : (
                                        <span>Update Employee</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeDetails;

