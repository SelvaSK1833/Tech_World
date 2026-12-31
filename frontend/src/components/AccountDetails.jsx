import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiAlertCircle,
    FiEdit2,
    FiX,
    FiCheck,
    FiUpload,
    FiExternalLink,
} from "react-icons/fi";
import "../CSS/accountdetails.css";
import { API_BASE_URL } from "../config/api";

const AccountDetails = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    // Modal state for editing
    const [editingRecord, setEditingRecord] = useState(null);
    const [formData, setFormData] = useState({});
    const [files, setFiles] = useState({});
    const [saving, setSaving] = useState(false);
    const [successMsg, setSuccessMsg] = useState(null);

    const fetchRecords = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/employee-account-details/`);
            setRecords(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            console.error("Failed to fetch account details:", err);
            setError("Could not load account details. Please ensure the Django server is running.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRecords();
    }, []);

    const handleEditOpen = (rec) => {
        setEditingRecord(rec);
        setFormData({
            name_in_bank: rec.name_in_bank || "",
            bank_name: rec.bank_name || "",
            bank_branch: rec.bank_branch || "",
            bank_account_number: rec.bank_account_number || "",
            bank_ifsc: rec.bank_ifsc || "",
            bank_type: rec.bank_type || "Savings",
            uan_number: rec.uan_number || "",
            pf_join_date: rec.pf_join_date || "",
            pf_number: rec.pf_number || "",
            pan_card_number: rec.pan_card_number || "",
            name_in_pan_card: rec.name_in_pan_card || "",
            aadhar_card_no: rec.aadhar_card_no || "",
            name_in_aadhar_card: rec.name_in_aadhar_card || "",
            bank_is_verified: Boolean(rec.bank_is_verified),
            aadhar_is_verified: Boolean(rec.aadhar_is_verified),
            pan_is_verified: Boolean(rec.pan_is_verified),
            uan_is_verified: Boolean(rec.uan_is_verified),
        });
        setFiles({});
    };

    const handleFormChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleFileChange = (e) => {
        const { name, files: fileList } = e.target;
        if (fileList && fileList[0]) {
            setFiles((prev) => ({ ...prev, [name]: fileList[0] }));
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = new FormData();
            Object.keys(formData).forEach((key) => {
                payload.append(key, formData[key]);
            });
            Object.keys(files).forEach((key) => {
                payload.append(key, files[key]);
            });

            await axios.put(
                `${API_BASE_URL}/employee-account-details/${editingRecord.id}/`,
                payload,
                {
                    headers: { "Content-Type": "multipart/form-data" },
                }
            );

            setSuccessMsg(`Account details updated for ${editingRecord.emp_id}!`);
            setTimeout(() => setSuccessMsg(null), 4000);
            setEditingRecord(null);
            fetchRecords();
        } catch (err) {
            console.error("Failed to update account details:", err);
            alert("Error updating record. Please verify input data.");
        } finally {
            setSaving(false);
        }
    };

    const resolveFileUrl = (path) => {
        if (!path) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    const filtered = records.filter((r) => {
        const term = searchTerm.toLowerCase();
        const id = (r.emp_id || "").toLowerCase();
        const name = (r.name_in_bank || "").toLowerCase();
        const bank = (r.bank_name || "").toLowerCase();
        const acc = (r.bank_account_number || "").toLowerCase();
        const pan = (r.pan_card_number || "").toLowerCase();
        const aadhar = (r.aadhar_card_no || "").toLowerCase();
        return (
            id.includes(term) ||
            name.includes(term) ||
            bank.includes(term) ||
            acc.includes(term) ||
            pan.includes(term) ||
            aadhar.includes(term)
        );
    });

    return (
        <div className="account-panel-container">
            {/* HEADER */}
            <div className="account-header">
                <div className="account-title-group">
                    <h2>Employee Account & Statutory Details</h2>
                </div>

                <div className="account-actions">
                    <div className="account-search-bar">
                        <FiSearch className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by ID, bank, PAN, Aadhar..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <button
                        className="account-refresh-btn"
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
                    <p>Loading account details...</p>
                </div>
            ) : error ? (
                <div className="table-error-box">
                    <FiAlertCircle className="error-icon" />
                    <div className="error-content">
                        <h4>Error Loading Account Details</h4>
                        <p>{error}</p>
                    </div>
                    <button className="retry-btn" onClick={fetchRecords}>
                        Retry
                    </button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="table-empty-box">
                    <p>{searchTerm ? "No records match your search." : "No account details found in the database."}</p>
                </div>
            ) : (
                <div className="account-table-card">
                    <table className="account-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Bank Name</th>
                                <th>Account Number</th>
                                <th>IFSC Code</th>
                                <th>PAN Card</th>
                                <th>Aadhar No</th>
                                <th>Documents</th>
                                <th>Verifications</th>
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
                                        <strong>{item.bank_name || "-"}</strong>
                                        <br />
                                        <small>{item.bank_branch || item.name_in_bank || ""}</small>
                                    </td>
                                    <td>
                                        {item.bank_account_number && item.bank_account_number.trim() !== "" && item.bank_account_number.trim() !== "-" ? (
                                            <>
                                                <code>{item.bank_account_number}</code>
                                                {item.bank_type && (
                                                    <>
                                                        <br />
                                                        <small>{item.bank_type}</small>
                                                    </>
                                                )}
                                            </>
                                        ) : (
                                            <code>-</code>
                                        )}
                                    </td>
                                    <td>
                                        <code>{item.bank_ifsc || "-"}</code>
                                    </td>
                                    <td>
                                        <code>{item.pan_card_number || "-"}</code>
                                    </td>
                                    <td>
                                        <code>{item.aadhar_card_no || "-"}</code>
                                    </td>
                                    <td>
                                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                            {item.bank_passbook_copy && (
                                                <a
                                                    href={resolveFileUrl(item.bank_passbook_copy)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="doc-link"
                                                >
                                                    <FiExternalLink size={11} /> Passbook
                                                </a>
                                            )}
                                            {item.pan_copy && (
                                                <a
                                                    href={resolveFileUrl(item.pan_copy)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="doc-link"
                                                >
                                                    <FiExternalLink size={11} /> PAN
                                                </a>
                                            )}
                                            {item.aadhar_copy && (
                                                <a
                                                    href={resolveFileUrl(item.aadhar_copy)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="doc-link"
                                                >
                                                    <FiExternalLink size={11} /> Aadhar
                                                </a>
                                            )}
                                            {item.uan_card_copy && (
                                                <a
                                                    href={resolveFileUrl(item.uan_card_copy)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="doc-link"
                                                >
                                                    <FiExternalLink size={11} /> UAN
                                                </a>
                                            )}
                                            {!item.bank_passbook_copy && !item.pan_copy && !item.aadhar_copy && !item.uan_card_copy && (
                                                <small style={{ color: "#064E3B" }}>No files</small>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                                            <span className={`verify-badge ${item.bank_is_verified ? "yes" : "no"}`}>
                                                Bank: {item.bank_is_verified ? "Verified" : "Unverified"}
                                            </span>
                                            <span className={`verify-badge ${item.pan_is_verified ? "yes" : "no"}`}>
                                                PAN: {item.pan_is_verified ? "Verified" : "Unverified"}
                                            </span>
                                            <span className={`verify-badge ${item.aadhar_is_verified ? "yes" : "no"}`}>
                                                Aadhar: {item.aadhar_is_verified ? "Verified" : "Unverified"}
                                            </span>
                                            <span className={`verify-badge ${item.aadhar_is_verified ? "yes" : "no"}`}>
                                                UAN: {item.aadhar_is_verified ? "Verified" : "Unverified"}
                                            </span>
                                        </div>
                                    </td>
                                    <td>
                                        <button className="edit-btn" onClick={() => handleEditOpen(item)}>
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

            {/* EDIT ACCOUNT DETAILS MODAL */}
            {editingRecord && (
                <div className="a-modal-overlay">
                    <div className="a-modal-box">
                        <div className="a-modal-header">
                            <div>
                                <h3>Edit Account & Statutory Details</h3>
                                <p>
                                    Employee ID: <code>{editingRecord.emp_id}</code>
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

                        <form onSubmit={handleFormSubmit} className="a-modal-form">
                            {/* BANK SECTION */}
                            <div className="a-section-title">Bank Details</div>
                            <div className="a-form-grid">
                                <div className="a-form-group">
                                    <label>Name as in Bank Account</label>
                                    <input
                                        type="text"
                                        name="name_in_bank"
                                        value={formData.name_in_bank}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Bank Name</label>
                                    <input
                                        type="text"
                                        name="bank_name"
                                        value={formData.bank_name}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Bank Branch</label>
                                    <input
                                        type="text"
                                        name="bank_branch"
                                        value={formData.bank_branch}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Account Number</label>
                                    <input
                                        type="text"
                                        name="bank_account_number"
                                        value={formData.bank_account_number}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>IFSC Code</label>
                                    <input
                                        type="text"
                                        name="bank_ifsc"
                                        value={formData.bank_ifsc}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Account Type</label>
                                    <select
                                        name="bank_type"
                                        value={formData.bank_type}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="Savings">Savings</option>
                                        <option value="Current">Current</option>
                                        <option value="Salary">Salary</option>
                                    </select>
                                </div>
                            </div>

                            {/* STATUTORY SECTION */}
                            <div className="a-section-title">Statutory Numbers (PF / PAN / Aadhar / UAN)</div>
                            <div className="a-form-grid">
                                <div className="a-form-group">
                                    <label>PAN Card Number</label>
                                    <input
                                        type="text"
                                        name="pan_card_number"
                                        value={formData.pan_card_number}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Name in PAN Card</label>
                                    <input
                                        type="text"
                                        name="name_in_pan_card"
                                        value={formData.name_in_pan_card}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                        
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Aadhar Card Number</label>
                                    <input
                                        type="text"
                                        name="aadhar_card_no"
                                        value={formData.aadhar_card_no}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>Name in Aadhar Card</label>
                                    <input
                                        type="text"
                                        name="name_in_aadhar_card"
                                        value={formData.name_in_aadhar_card}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>UAN Number</label>
                                    <input
                                        type="text"
                                        name="uan_number"
                                        value={formData.uan_number}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>PF Number</label>
                                    <input
                                        type="text"
                                        name="pf_number"
                                        value={formData.pf_number}
                                        onChange={handleFormChange}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="a-form-group">
                                    <label>PF Join Date</label>
                                    <input
                                        type="date"
                                        name="pf_join_date"
                                        value={formData.pf_join_date}
                                        onChange={handleFormChange}
                                    />
                                </div>
                            </div>

                            {/* DOCUMENT UPLOADS */}
                            <div className="a-section-title">Upload / Replace Document Copies</div>
                            <div className="a-form-grid">
                                <div className="a-form-group">
                                    <label>Bank Passbook / Cheque Copy</label>
                                    <input type="file" name="bank_passbook_copy" onChange={handleFileChange} />
                                </div>
                                <div className="a-form-group">
                                    <label>PAN Card Copy</label>
                                    <input type="file" name="pan_copy" onChange={handleFileChange} />
                                </div>
                                <div className="a-form-group">
                                    <label>Aadhar Card Copy</label>
                                    <input type="file" name="aadhar_copy" onChange={handleFileChange} />
                                </div>
                                <div className="a-form-group">
                                    <label>UAN Card Copy</label>
                                    <input type="file" name="uan_card_copy" onChange={handleFileChange} />
                                </div>
                            </div>

                            {/* VERIFICATION CHECKBOXES */}
                            <div className="a-section-title">Document Verifications</div>
                            <div className="a-verification-grid">
                                <label className="a-verify-checkbox">
                                    <input
                                        type="checkbox"
                                        name="bank_is_verified"
                                        checked={formData.bank_is_verified}
                                        onChange={handleFormChange}
                                    />
                                    Bank Account Verified
                                </label>

                                <label className="a-verify-checkbox">
                                    <input
                                        type="checkbox"
                                        name="pan_is_verified"
                                        checked={formData.pan_is_verified}
                                        onChange={handleFormChange}
                                    />
                                    PAN Card Verified
                                </label>

                                <label className="a-verify-checkbox">
                                    <input
                                        type="checkbox"
                                        name="aadhar_is_verified"
                                        checked={formData.aadhar_is_verified}
                                        onChange={handleFormChange}
                                    />
                                    Aadhar Card Verified
                                </label>

                                <label className="a-verify-checkbox">
                                    <input
                                        type="checkbox"
                                        name="uan_is_verified"
                                        checked={formData.uan_is_verified}
                                        onChange={handleFormChange}
                                    />
                                    UAN Card Verified
                                </label>
                            </div>

                            <div className="a-modal-footer">
                                <button
                                    type="button"
                                    className="modal-cancel-btn"
                                    onClick={() => !saving && setEditingRecord(null)}
                                    disabled={saving}
                                >
                                    Close
                                </button>
                                <button type="submit" className="modal-submit-btn" disabled={saving}>
                                    {saving ? "Saving Changes..." : "Save Account Details"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AccountDetails;

