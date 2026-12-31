import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import {
    FiSearch,
    FiRefreshCw,
    FiEye,
    FiEdit2,
    FiX,
    FiCheck,
    FiAlertCircle,
    FiPhone,
    FiFilter,
} from "react-icons/fi";
import "../CSS/personaldetails.css";

const PersonalDetails = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    // Column Filters
    const [filterNationality, setFilterNationality] = useState("ALL");
    const [filterInternational, setFilterInternational] = useState("ALL");
    const [filterPhysicallyChallenged, setFilterPhysicallyChallenged] = useState("ALL");
    const [filterStatus, setFilterStatus] = useState("ALL");

    // Modal state for viewing & editing
    const [viewingRecord, setViewingRecord] = useState(null);
    const [editingRecord, setEditingRecord] = useState(null);
    const [formData, setFormData] = useState({});
    const [saving, setSaving] = useState(false);
    const [successMsg, setSuccessMsg] = useState(null);

    const fetchRecords = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/employee-personal-details/`);
            setRecords(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            console.error("Failed to fetch personal details:", err);
            setError("Could not load personal details. Please ensure the Django server is running.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRecords();
    }, []);

    const handleViewOpen = (rec) => {
        setViewingRecord(rec);
    };

    const handleEditOpen = (rec) => {
        setEditingRecord(rec);
        setFormData({
            gender: rec.gender || "",
            date_of_birth: rec.date_of_birth || "",
            blood_group: rec.blood_group || "",
            height: rec.height || "",
            weight: rec.weight || "",
            father_name: rec.father_name || "",
            mother_name: rec.mother_name || "",
            marital_status: rec.marital_status || "Single",
            spouse_name: rec.spouse_name || "",
            religion: rec.religion || "",
            nationality: rec.nationality || "Indian",
            international_employee: Boolean(rec.international_employee),
            physically_challenged: Boolean(rec.physically_challenged),
            identification_mark: rec.identification_mark || "",
            current_address: rec.current_address || "",
            permanent_address: rec.permanent_address || "",
            emergency_contact_number: rec.emergency_contact_number || "",
            education_details: rec.education_details || "",
            is_submitted: true,
        });
    };

    const handleFormChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axios.put(
                `${API_BASE_URL}/employee-personal-details/${editingRecord.id}/`,
                {
                    ...formData,
                    is_submitted: formData.is_submitted !== undefined ? formData.is_submitted : true,
                }
            );
            setSuccessMsg(`Personal details updated for ${editingRecord.emp_full_name}!`);
            setTimeout(() => setSuccessMsg(null), 4000);
            setEditingRecord(null);
            fetchRecords();
        } catch (err) {
            console.error("Failed to update personal details:", err);
            alert("Error updating record. Please check backend response.");
        } finally {
            setSaving(false);
        }
    };

    const uniqueNationalities = Array.from(
        new Set(records.map((r) => (r.nationality || "Indian").trim()).filter(Boolean))
    ).sort();

    const isFilterActive =
        filterNationality !== "ALL" ||
        filterInternational !== "ALL" ||
        filterPhysicallyChallenged !== "ALL" ||
        filterStatus !== "ALL";

    const resetFilters = () => {
        setFilterNationality("ALL");
        setFilterInternational("ALL");
        setFilterPhysicallyChallenged("ALL");
        setFilterStatus("ALL");
    };

    const filtered = records.filter((r) => {
        // Apply column filters
        if (filterNationality !== "ALL") {
            const rNat = (r.nationality || "Indian").trim();
            if (rNat !== filterNationality) return false;
        }

        if (filterInternational !== "ALL") {
            const isInt = Boolean(r.international_employee);
            if (filterInternational === "YES" && !isInt) return false;
            if (filterInternational === "NO" && isInt) return false;
        }

        if (filterPhysicallyChallenged !== "ALL") {
            const isPC = Boolean(r.physically_challenged);
            if (filterPhysicallyChallenged === "YES" && !isPC) return false;
            if (filterPhysicallyChallenged === "NO" && isPC) return false;
        }

        if (filterStatus !== "ALL") {
            const isSub = Boolean(r.is_submitted);
            if (filterStatus === "Submitted" && !isSub) return false;
            if (filterStatus === "Pending" && isSub) return false;
        }

        // Apply text search
        const term = searchTerm.toLowerCase();
        if (!term) return true;

        const name = (r.emp_full_name || "").toLowerCase();
        const id = (r.emp_id || "").toLowerCase();
        const blood = (r.blood_group || "").toLowerCase();
        const contact = (r.emergency_contact_number || "").toLowerCase();
        const gender = (r.gender || "").toLowerCase();
        const father = (r.father_name || "").toLowerCase();
        const mother = (r.mother_name || "").toLowerCase();
        const spouse = (r.spouse_name || "").toLowerCase();
        const religion = (r.religion || "").toLowerCase();
        const nationality = (r.nationality || "").toLowerCase();
        const marital = (r.marital_status || "").toLowerCase();
        return (
            name.includes(term) ||
            id.includes(term) ||
            blood.includes(term) ||
            contact.includes(term) ||
            gender.includes(term) ||
            father.includes(term) ||
            mother.includes(term) ||
            spouse.includes(term) ||
            religion.includes(term) ||
            nationality.includes(term) ||
            marital.includes(term)
        );
    });

    return (
        <div className="personal-panel-container">
            {/* HEADER */}
            <div className="personal-header">
                <div className="personal-title-group">
                    <h2>Employee Personal Details</h2>
                </div>

                <div className="personal-actions">
                    <div className="personal-search-bar">
                        <FiSearch className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by name, ID, blood group..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {isFilterActive && (
                        <button
                            className="clear-filters-btn"
                            onClick={resetFilters}
                            title="Reset column filters"
                        >
                            <FiX />
                            <span>Reset Filters</span>
                        </button>
                    )}

                    <button
                        className="personal-refresh-btn"
                        onClick={fetchRecords}
                        disabled={loading}
                        title="Refresh"
                    >
                        <FiRefreshCw className={loading ? "spin-icon" : ""} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* SUCCESS BANNER */}
            {successMsg && (
                <div className="users-banner success">
                    <FiCheck />
                    <span>{successMsg}</span>
                </div>
            )}



            {/* TABLE */}
            {loading ? (
                <div className="table-status-box">
                    <div className="loading-spinner"></div>
                    <p>Loading personal details...</p>
                </div>
            ) : error ? (
                <div className="table-error-box">
                    <FiAlertCircle className="error-icon" />
                    <div className="error-content">
                        <h4>Error Loading Personal Details</h4>
                        <p>{error}</p>
                    </div>
                    <button className="retry-btn" onClick={fetchRecords}>
                        Retry
                    </button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="table-empty-box">
                    <p>{(searchTerm || isFilterActive) ? "No records match your search or filter criteria." : "No personal details found in the database."}</p>
                    {isFilterActive && (
                        <button className="retry-btn" onClick={resetFilters} style={{ marginTop: "10px" }}>
                            Reset Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="personal-table-card">
                    <table className="personal-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Full Name</th>
                                <th>Gender</th>
                                <th>DOB</th>
                                <th>Blood Group</th>
                                <th>Height</th>
                                <th>Weight</th>
                                <th>Father's Name</th>
                                <th>Mother's Name</th>
                                <th>Marital Status</th>
                                <th>Spouse Name</th>
                                <th>Religion</th>
                                <th>
                                    <div className="th-filter-wrapper">
                                        <span className="th-filter-label">Nationality</span>
                                        <select
                                            className={`th-filter-select ${filterNationality !== "ALL" ? "filtered" : ""}`}
                                            value={filterNationality}
                                            onChange={(e) => setFilterNationality(e.target.value)}
                                            title="Filter by Nationality"
                                        >
                                            <option value="ALL">All</option>
                                            {uniqueNationalities.map((nat) => (
                                                <option key={nat} value={nat}>
                                                    {nat}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </th>
                                <th>
                                    <div className="th-filter-wrapper">
                                        <span className="th-filter-label">International</span>
                                        <select
                                            className={`th-filter-select ${filterInternational !== "ALL" ? "filtered" : ""}`}
                                            value={filterInternational}
                                            onChange={(e) => setFilterInternational(e.target.value)}
                                            title="Filter International"
                                        >
                                            <option value="ALL">All</option>
                                            <option value="YES">Yes</option>
                                            <option value="NO">No</option>
                                        </select>
                                    </div>
                                </th>
                                <th>
                                    <div className="th-filter-wrapper">
                                        <span className="th-filter-label">Physically<br/>Challenged</span>
                                        <select
                                            className={`th-filter-select ${filterPhysicallyChallenged !== "ALL" ? "filtered" : ""}`}
                                            value={filterPhysicallyChallenged}
                                            onChange={(e) => setFilterPhysicallyChallenged(e.target.value)}
                                            title="Filter Physically Challenged"
                                        >
                                            <option value="ALL">All</option>
                                            <option value="YES">Yes</option>
                                            <option value="NO">No</option>
                                        </select>
                                    </div>
                                </th>
                                <th>Identification Mark</th>
                                <th>Current Address</th>
                                <th>Permanent Address</th>
                                <th>Emergency Contact</th>
                                <th>Education Details</th>
                                <th>
                                    <div className="th-filter-wrapper">
                                        <span className="th-filter-label">Status</span>
                                        <select
                                            className={`th-filter-select ${filterStatus !== "ALL" ? "filtered" : ""}`}
                                            value={filterStatus}
                                            onChange={(e) => setFilterStatus(e.target.value)}
                                            title="Filter by Status"
                                        >
                                            <option value="ALL">All</option>
                                            <option value="Submitted">Submitted</option>
                                            <option value="Pending">Pending</option>
                                        </select>
                                    </div>
                                </th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <span className="id-badge">{item.emp_id || "N/A"}</span>
                                    </td>
                                    <td>
                                        <strong>{item.emp_full_name || "-"}</strong>
                                    </td>
                                    <td>
                                        <span className="gender-badge">{item.gender || "-"}</span>
                                    </td>
                                    <td>{item.date_of_birth || "-"}</td>
                                    <td>
                                        {item.blood_group ? (
                                            <span className="blood-badge">{item.blood_group}</span>
                                        ) : (
                                            "-"
                                        )}
                                    </td>
                                    <td>{item.height || "-"}</td>
                                    <td>{item.weight || "-"}</td>
                                    <td>{item.father_name || "-"}</td>
                                    <td>{item.mother_name || "-"}</td>
                                    <td>{item.marital_status || "-"}</td>
                                    <td>{item.spouse_name || "-"}</td>
                                    <td>{item.religion || "-"}</td>
                                    <td>{item.nationality || "Indian"}</td>
                                    <td>
                                        <span className={`tag-badge ${item.international_employee ? "yes" : "no"}`}>
                                            {item.international_employee ? "Yes" : "No"}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`tag-badge ${item.physically_challenged ? "yes" : "no"}`}>
                                            {item.physically_challenged ? "Yes" : "No"}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cell-truncate" title={item.identification_mark || ""}>
                                            {item.identification_mark || "-"}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cell-truncate" title={item.current_address || ""}>
                                            {item.current_address || "-"}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="cell-truncate" title={item.permanent_address || ""}>
                                            {item.permanent_address || "-"}
                                        </span>
                                    </td>
                                    <td>
                                        {item.emergency_contact_number ? (
                                            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                                <FiPhone size={12} color="#064E3B" />
                                                {item.emergency_contact_number}
                                            </span>
                                        ) : (
                                            "-"
                                        )}
                                    </td>
                                    <td>
                                        <span className="cell-truncate" title={item.education_details || ""}>
                                            {item.education_details || "-"}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`status-pill ${item.is_submitted ? "submitted" : "pending"}`}>
                                            {item.is_submitted ? "Submitted" : "Pending"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="action-buttons-cell">
                                            <button
                                                type="button"
                                                className="view-btn"
                                                onClick={() => handleViewOpen(item)}
                                                title="View Details"
                                            >
                                                <FiEye />
                                                <span>View</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="edit-btn"
                                                onClick={() => handleEditOpen(item)}
                                                title="Edit Details"
                                            >
                                                <FiEdit2 />
                                                <span>Edit</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* VIEW PERSONAL DETAILS MODAL */}
            {viewingRecord && (
                <div className="p-modal-overlay">
                    <div className="p-modal-box">
                        <div className="p-modal-header">
                            <div>
                                <h3>Employee Personal Profile</h3>
                                <p>
                                    Employee: <strong>{viewingRecord.emp_full_name}</strong> (<code>{viewingRecord.emp_id}</code>)
                                </p>
                            </div>
                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={() => setViewingRecord(null)}
                                title="Close"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="p-view-content">
                            <div className="p-view-grid">
                                <div className="p-view-item">
                                    <span className="p-view-label">Employee ID</span>
                                    <span className="p-view-value font-semibold">{viewingRecord.emp_id || "N/A"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Full Name</span>
                                    <span className="p-view-value font-semibold">{viewingRecord.emp_full_name || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Gender</span>
                                    <span className="p-view-value">{viewingRecord.gender || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Date of Birth</span>
                                    <span className="p-view-value">{viewingRecord.date_of_birth || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Blood Group</span>
                                    <span className="p-view-value">
                                        {viewingRecord.blood_group ? (
                                            <span className="blood-badge">{viewingRecord.blood_group}</span>
                                        ) : (
                                            "-"
                                        )}
                                    </span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Height & Weight</span>
                                    <span className="p-view-value">
                                        {viewingRecord.height || viewingRecord.weight
                                            ? `${viewingRecord.height || "-"} / ${viewingRecord.weight || "-"}`
                                            : "-"}
                                    </span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Father's Name</span>
                                    <span className="p-view-value">{viewingRecord.father_name || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Mother's Name</span>
                                    <span className="p-view-value">{viewingRecord.mother_name || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Marital Status</span>
                                    <span className="p-view-value">{viewingRecord.marital_status || "-"}</span>
                                </div>
                                {viewingRecord.marital_status === "Married" && (
                                    <div className="p-view-item">
                                        <span className="p-view-label">Spouse Name (Husband/Wife)</span>
                                        <span className="p-view-value">{viewingRecord.spouse_name || "-"}</span>
                                    </div>
                                )}
                                <div className="p-view-item">
                                    <span className="p-view-label">Religion</span>
                                    <span className="p-view-value">{viewingRecord.religion || "-"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Nationality</span>
                                    <span className="p-view-value">{viewingRecord.nationality || "Indian"}</span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Emergency Contact</span>
                                    <span className="p-view-value">
                                        {viewingRecord.emergency_contact_number ? (
                                            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                                <FiPhone size={13} color="#064E3B" />
                                                {viewingRecord.emergency_contact_number}
                                            </span>
                                        ) : (
                                            "-"
                                        )}
                                    </span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Profile Status</span>
                                    <span className="p-view-value">
                                        <span className={`status-pill ${viewingRecord.is_submitted ? "submitted" : "pending"}`}>
                                            {viewingRecord.is_submitted ? "Submitted" : "Pending"}
                                        </span>
                                    </span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">International Employee</span>
                                    <span className="p-view-value">
                                        <span className={`tag-badge ${viewingRecord.international_employee ? "yes" : "no"}`}>
                                            {viewingRecord.international_employee ? "Yes" : "No"}
                                        </span>
                                    </span>
                                </div>
                                <div className="p-view-item">
                                    <span className="p-view-label">Physically Challenged</span>
                                    <span className="p-view-value">
                                        <span className={`tag-badge ${viewingRecord.physically_challenged ? "yes" : "no"}`}>
                                            {viewingRecord.physically_challenged ? "Yes" : "No"}
                                        </span>
                                    </span>
                                </div>
                                <div className="p-view-item full">
                                    <span className="p-view-label">Identification Mark</span>
                                    <span className="p-view-value">{viewingRecord.identification_mark || "-"}</span>
                                </div>
                                <div className="p-view-item full">
                                    <span className="p-view-label">Current Address</span>
                                    <span className="p-view-value">{viewingRecord.current_address || "-"}</span>
                                </div>
                                <div className="p-view-item full">
                                    <span className="p-view-label">Permanent Address</span>
                                    <span className="p-view-value">{viewingRecord.permanent_address || "-"}</span>
                                </div>
                                <div className="p-view-item full">
                                    <span className="p-view-label">Education Details</span>
                                    <span className="p-view-value">{viewingRecord.education_details || "-"}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-modal-footer-1">
                            <button
                                type="button"
                                className="modal-cancel-btn"
                                onClick={() => setViewingRecord(null)}
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                className="modal-submit-btn"
                                onClick={() => {
                                    const rec = viewingRecord;
                                    setViewingRecord(null);
                                    handleEditOpen(rec);
                                }}
                            >
                                <FiEdit2 /> Edit Personal Details
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT PERSONAL DETAILS MODAL */}
            {editingRecord && (
                <div className="p-modal-overlay">
                    <div className="p-modal-box">
                        <div className="p-modal-header">
                            <div>
                                <h3>Edit Personal Details</h3>
                                <p>
                                    Employee: <strong>{editingRecord.emp_full_name}</strong> (<code>{editingRecord.emp_id}</code>)
                                </p>
                            </div>
                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={() => !saving && setEditingRecord(null)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="p-modal-form">
                            <div className="p-form-grid">
                                <div className="p-form-group">
                                    <label>Gender</label>
                                    <select
                                        name="gender"
                                        value={formData.gender || ""}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div className="p-form-group">
                                    <label>Date of Birth</label>
                                    <input
                                        type="date"
                                        name="date_of_birth"
                                        value={formData.date_of_birth}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Blood Group</label>
                                    <select
                                        name="blood_group"
                                        value={formData.blood_group}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">Select Blood Group</option>
                                        <option value="A+">A+</option>
                                        <option value="A-">A-</option>
                                        <option value="B+">B+</option>
                                        <option value="B-">B-</option>
                                        <option value="O+">O+</option>
                                        <option value="O-">O-</option>
                                        <option value="AB+">AB+</option>
                                        <option value="AB-">AB-</option>
                                    </select>
                                </div>

                                <div className="p-form-group">
                                    <label>Height (e.g., 175 cm)</label>
                                    <input
                                        type="text"
                                        name="height"
                                        placeholder="175 cm"
                                        value={formData.height}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Weight (e.g., 70 kg)</label>
                                    <input
                                        type="text"
                                        name="weight"
                                        placeholder="70 kg"
                                        value={formData.weight}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Father's Name</label>
                                    <input
                                        type="text"
                                        name="father_name"
                                        placeholder="Father's full name"
                                        value={formData.father_name}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Mother's Name</label>
                                    <input
                                        type="text"
                                        name="mother_name"
                                        placeholder="Mother's full name"
                                        value={formData.mother_name}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Marital Status</label>
                                    <select
                                        name="marital_status"
                                        value={formData.marital_status}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="Single">Single</option>
                                        <option value="Married">Married</option>
                                        <option value="Divorced">Divorced</option>
                                        <option value="Widowed">Widowed</option>
                                    </select>
                                </div>

                                {formData.marital_status === "Married" && (
                                    <div className="p-form-group">
                                        <label>Spouse Name (Husband / Wife) <span style={{ color: "#ef4444" }}>*</span></label>
                                        <input
                                            type="text"
                                            name="spouse_name"
                                            placeholder="Enter spouse's name"
                                            value={formData.spouse_name}
                                            onChange={handleFormChange}
                                            autoComplete="off"
                                            required
                                        />
                                    </div>
                                )}

                                <div className="p-form-group">
                                    <label>Religion</label>
                                    <input
                                        type="text"
                                        name="religion"
                                        placeholder="Religion"
                                        value={formData.religion}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Nationality</label>
                                    <input
                                        type="text"
                                        name="nationality"
                                        placeholder="Indian"
                                        value={formData.nationality}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Emergency Contact Number</label>
                                    <input
                                        type="tel"
                                        name="emergency_contact_number"
                                        placeholder="e.g. 9876543210"
                                        value={formData.emergency_contact_number}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group full">
                                    <label>Identification Mark</label>
                                    <input
                                        type="text"
                                        name="identification_mark"
                                        placeholder="e.g. Mole on left wrist"
                                        value={formData.identification_mark}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group full">
                                    <label>Current Address</label>
                                    <textarea
                                        name="current_address"
                                        rows="2"
                                        placeholder="Current residential address..."
                                        value={formData.current_address}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group full">
                                    <label>Permanent Address</label>
                                    <textarea
                                        name="permanent_address"
                                        rows="2"
                                        placeholder="Permanent address..."
                                        value={formData.permanent_address}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group full">
                                    <label>Education Details</label>
                                    <textarea
                                        name="education_details"
                                        rows="2"
                                        placeholder="Degree, College/University, Year of Passing..."
                                        value={formData.education_details}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="p-form-group">
                                    <label>Profile Status</label>
                                    <select
                                        name="is_submitted"
                                        value={formData.is_submitted ? "true" : "false"}
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                is_submitted: e.target.value === "true",
                                            }))
                                        }
                                    >
                                        <option value="true">Submitted</option>
                                        <option value="false">Pending</option>
                                    </select>
                                </div>

                                <div className="p-checkbox-group">
                                    <input
                                        type="checkbox"
                                        id="international_employee"
                                        name="international_employee"
                                        checked={formData.international_employee}
                                        onChange={handleFormChange}
                                    />
                                    <label htmlFor="international_employee">International Employee</label>
                                </div>

                                <div className="p-checkbox-group">
                                    <input
                                        type="checkbox"
                                        id="physically_challenged"
                                        name="physically_challenged"
                                        checked={formData.physically_challenged}
                                        onChange={handleFormChange}
                                    />
                                    <label htmlFor="physically_challenged">Physically Challenged</label>
                                </div>
                            </div>

                            <div className="p-modal-footer-2">
                                <button
                                    type="button"
                                    className="modal-cancel-btn"
                                    onClick={() => setEditingRecord(null)}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="modal-submit-btn" disabled={saving}>
                                    {saving ? "Saving Changes..." : "Save Personal Details"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PersonalDetails;

