import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FiDownload, FiX, FiPlus, FiUsers, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import "../CSS/LeaveBalance.css";
import { API_BASE_URL } from "../config/api";

const LEAVE_BALANCES_API = `${API_BASE_URL}/leave-balances/`;
const LEAVE_BALANCE_GRANT_API = `${API_BASE_URL}/leave-balances/grant/`;
const LEAVES_API = `${API_BASE_URL}/leaves/`;
const EMPLOYEES_API = `${API_BASE_URL}/employees/`;

const LEAVE_TYPES = [
    "Loss Of Pay",
    "Casual Leave",
    "Comp - Off",
    "On Duty",
    "Sick Leave",
    "Work From Home",
    "Marriage Leave",
    "Special Leave",
    "Bereavement Leave",
];

const LeaveBalance = ({ loggedInUser, onApplyLeave }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const currentYear = new Date().getFullYear();

    // Only HR and Admin Managers / Ass.Managers can increase granted leave counts
    const canGrantLeave = (() => {
        const dept = (loggedInUser?.emp_department || "").trim().toLowerCase();
        const des = (loggedInUser?.emp_designation || "").trim().toLowerCase();
        const isHrOrAdmin = dept === "hr" || dept === "admin" || dept.includes("human");
        const isMgrOrAssMgr = des.includes("manager");
        return isHrOrAdmin && isMgrOrAssMgr;
    })();

    const [selectedYear, setSelectedYear] = useState(currentYear >= 2025 ? currentYear : 2026);
    const [balances, setBalances] = useState([]);
    const [yearLeaves, setYearLeaves] = useState([]);
    const [detailModalCard, setDetailModalCard] = useState(null);
    const [loading, setLoading] = useState(false);

    // Grant leave modal states
    const [showGrantModal, setShowGrantModal] = useState(false);
    const [grantScope, setGrantScope] = useState("everyone");
    const [grantLeaveType, setGrantLeaveType] = useState("Casual Leave");
    const [grantCount, setGrantCount] = useState("1");
    const [grantYear, setGrantYear] = useState(selectedYear);
    const [employeesList, setEmployeesList] = useState([]);
    const [selectedEmpIds, setSelectedEmpIds] = useState([]);
    const [empSearch, setEmpSearch] = useState("");
    const [grantSubmitting, setGrantSubmitting] = useState(false);
    const [grantError, setGrantError] = useState("");
    const [grantSuccess, setGrantSuccess] = useState("");

    const loadBalances = async () => {
        setLoading(true);
        try {
            const [balRes, leaveRes] = await Promise.all([
                axios.get(`${LEAVE_BALANCES_API}?emp_id=${encodeURIComponent(empId)}&year=${selectedYear}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
                axios.get(`${LEAVES_API}?emp_id=${encodeURIComponent(empId)}&year=${selectedYear}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);
            setBalances(Array.isArray(balRes.data) ? balRes.data : []);
            setYearLeaves(Array.isArray(leaveRes.data) ? leaveRes.data : []);
        } catch (err) {
            console.error("Failed to fetch leave balances:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBalances();
    }, [empId, selectedYear]);

    const openGrantModal = async () => {
        setGrantYear(selectedYear);
        setGrantScope("everyone");
        setGrantLeaveType("Casual Leave");
        setGrantCount("1");
        setSelectedEmpIds([]);
        setEmpSearch("");
        setGrantError("");
        setShowGrantModal(true);

        if (employeesList.length === 0) {
            try {
                const res = await axios.get(EMPLOYEES_API);
                const activeEmps = (Array.isArray(res.data) ? res.data : []).filter(
                    (e) => e.is_active !== false
                );
                setEmployeesList(activeEmps);
            } catch (err) {
                console.error("Failed to load employees:", err);
            }
        }
    };

    const filteredEmployeesForGrant = useMemo(() => {
        const q = empSearch.trim().toLowerCase();
        if (!q) return employeesList;
        return employeesList.filter((e) => {
            const full = `${e.emp_firstname} ${e.emp_lastname} ${e.emp_id} ${e.emp_department}`.toLowerCase();
            return full.includes(q);
        });
    }, [employeesList, empSearch]);

    const toggleEmployeeSelection = (targetId) => {
        setSelectedEmpIds((prev) =>
            prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId]
        );
    };

    const handleGrantSubmit = async (e) => {
        e.preventDefault();
        setGrantError("");
        const inc = parseFloat(grantCount);
        if (Number.isNaN(inc) || inc <= 0) {
            setGrantError("Please enter a valid number greater than 0.");
            return;
        }
        if (grantScope === "selected" && selectedEmpIds.length === 0) {
            setGrantError("Please select at least one employee.");
            return;
        }

        setGrantSubmitting(true);
        try {
            const res = await axios.post(LEAVE_BALANCE_GRANT_API, {
                year: grantYear,
                leave_type: grantLeaveType,
                increment_by: inc,
                scope: grantScope,
                emp_ids: grantScope === "selected" ? selectedEmpIds : [],
            });
            setShowGrantModal(false);
            setGrantSuccess(res.data?.message || "Granted leave count updated successfully.");
            await loadBalances();
            setTimeout(() => setGrantSuccess(""), 5000);
        } catch (err) {
            console.error("Failed to increase granted count:", err);
            setGrantError(err.response?.data?.error || "Failed to update granted leave count.");
        } finally {
            setGrantSubmitting(false);
        }
    };

    const formatBalanceNumber = (val, granted) => {
        const num = Number(val) || 0;
        if (granted > 0 && num > 0 && num < 10 && Number.isInteger(num)) {
            return String(num).padStart(2, "0");
        }
        return String(num);
    };

    const handleDownloadCsv = () => {
        const headers = ["Employee ID", "Employee Name", "Year", "Leave Type", "Granted", "Consumed", "Balance"];
        const rows = balances.map((b) => [
            empId,
            `"${empName}"`,
            selectedYear,
            `"${b.leave_type}"`,
            b.granted,
            b.consumed,
            b.balance,
        ]);
        const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Leave_Balances_${empId}_${selectedYear}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const matchingLeavesForDetail = detailModalCard
        ? yearLeaves.filter((l) => l.leave_type === detailModalCard.leave_type)
        : [];

    return (
        <div className="lb-container">
            {/* HEADER */}
            <div className="lb-header">
                <div className="lb-title-group">
                    <h2>Leave Balances</h2>
                    <p>
                        View granted quotas, consumed days, and available balance for <strong>{empName}</strong> ({empId}).
                    </p>
                </div>

                <div className="lb-actions">
                    {canGrantLeave && (
                        <button
                            type="button"
                            className="lb-btn-grant"
                            onClick={openGrantModal}
                        >
                            <FiUsers size={14} />
                            <span>Increase Granted</span>
                        </button>
                    )}

                    <button
                        type="button"
                        className="lb-btn-apply"
                        onClick={() => onApplyLeave && onApplyLeave("")}
                    >
                        <FiPlus size={14} />
                        <span>Apply</span>
                    </button>

                    <button
                        type="button"
                        className="lb-btn-download"
                        onClick={handleDownloadCsv}
                        title="Download Leave Balances CSV"
                    >
                        <FiDownload size={15} />
                    </button>

                    <select
                        className="lb-year-select"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                    >
                        <option value={2025}>2025</option>
                        <option value={2026}>2026</option>
                        <option value={2027}>2027</option>
                    </select>
                </div>
            </div>

            {grantSuccess && (
                <div className="lb-success-banner">
                    <span>
                        <FiCheckCircle size={15} /> {grantSuccess}
                    </span>
                    <button type="button" className="lb-modal-close" onClick={() => setGrantSuccess("")}>
                        <FiX size={15} />
                    </button>
                </div>
            )}

            {/* CARDS GRID PANEL */}
            <div className="lb-scroll-panel">
                {loading && balances.length === 0 ? (
                    <div style={{ padding: "30px", color: "#064E3B", fontWeight: "600" }}>
                        Loading leave balances...
                    </div>
                ) : (
                    <div className="lb-cards-grid">
                        {balances.map((card) => {
                            const granted = Number(card.granted) || 0;
                            const consumed = Number(card.consumed) || 0;
                            const balance = Number(card.balance) || 0;
                            const pct = granted > 0 ? Math.min(100, Math.round((consumed / granted) * 100)) : 0;
                            const hasActivity = granted > 0 || consumed > 0;

                            return (
                                <div key={card.leave_type} className="lb-card">
                                    <div className="lb-card-top">
                                        <span className="lb-card-type">{card.leave_type}</span>
                                        <span className="lb-card-granted">Granted: {granted}</span>
                                    </div>

                                    <div className="lb-card-center">
                                        <span className="lb-balance-num">
                                            {formatBalanceNumber(balance, granted)}
                                        </span>
                                        <span className="lb-balance-label">Balance</span>
                                        {hasActivity && (
                                            <button
                                                type="button"
                                                className="lb-view-details-btn"
                                                onClick={() => setDetailModalCard(card)}
                                            >
                                                View Details
                                            </button>
                                        )}
                                    </div>

                                    <div className="lb-card-bottom">
                                        {hasActivity ? (
                                            <>
                                                <span className="lb-consumed-text">
                                                    {consumed} of {granted} Consumed
                                                </span>
                                                <div className="lb-progress-track">
                                                    <div
                                                        className="lb-progress-fill"
                                                        style={{ width: `${pct}%` }}
                                                    ></div>
                                                </div>
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* DETAIL MODAL */}
            {detailModalCard && (
                <div className="lb-modal-overlay">
                    <div className="lb-modal-box">
                        <div className="lb-modal-header">
                            <h3>
                                {detailModalCard.leave_type} — {selectedYear}
                            </h3>
                            <button
                                type="button"
                                className="lb-modal-close"
                                onClick={() => setDetailModalCard(null)}
                                title="Close"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="lb-modal-body">
                            <div className="lb-modal-summary">
                                <div>
                                    <span className="lb-modal-stat-num">{detailModalCard.granted}</span>
                                    <span className="lb-modal-stat-lbl">Granted</span>
                                </div>
                                <div>
                                    <span className="lb-modal-stat-num">{detailModalCard.consumed}</span>
                                    <span className="lb-modal-stat-lbl">Consumed</span>
                                </div>
                                <div>
                                    <span className="lb-modal-stat-num">{detailModalCard.balance}</span>
                                    <span className="lb-modal-stat-lbl">Balance</span>
                                </div>
                            </div>

                            <div className="lb-modal-tx-list">
                                <strong style={{ fontSize: "12.5px", color: "#064E3B" }}>
                                    Applications ({matchingLeavesForDetail.length})
                                </strong>
                                {matchingLeavesForDetail.length === 0 ? (
                                    <div style={{ fontSize: "12px", color: "#064E3B", opacity: 0.78 }}>
                                        No leave applications recorded for {detailModalCard.leave_type} in {selectedYear}.
                                    </div>
                                ) : (
                                    matchingLeavesForDetail.map((lv) => (
                                        <div key={lv.id} className="lb-modal-tx-item">
                                            <div>
                                                <strong>{lv.from_date}</strong> to <strong>{lv.to_date}</strong>
                                                <div style={{ fontSize: "11px", opacity: 0.8 }}>
                                                    {lv.reason}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: "right", flexShrink: 0 }}>
                                                <strong>{lv.days}d</strong>
                                                <div style={{ fontSize: "11px", fontWeight: "700" }}>{lv.status}</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="lb-modal-footer">
                            <button
                                type="button"
                                className="lb-btn-apply"
                                onClick={() => {
                                    const type = detailModalCard.leave_type;
                                    setDetailModalCard(null);
                                    if (onApplyLeave) onApplyLeave(type);
                                }}
                            >
                                Apply {detailModalCard.leave_type}
                            </button>
                            <button
                                type="button"
                                className="lb-btn-download"
                                onClick={() => setDetailModalCard(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* INCREASE GRANTED LEAVE MODAL (HR & ADMIN MANAGERS / ASS.MANAGERS) */}
            {showGrantModal && (
                <div className="lb-modal-overlay">
                    <div className="lb-modal-box lb-grant-modal-box">
                        <div className="lb-modal-header">
                            <h3>Increase Granted Leave Count</h3>
                            <button
                                type="button"
                                className="lb-modal-close"
                                onClick={() => setShowGrantModal(false)}
                                title="Close"
                            >
                                <FiX />
                            </button>
                        </div>

                        <form className="lb-grant-form" onSubmit={handleGrantSubmit}>
                            {grantError && (
                                <div className="lb-error-banner">
                                    <FiAlertCircle size={15} />
                                    <span>{grantError}</span>
                                </div>
                            )}

                            {/* OPTION TOGGLE: EVERYONE vs SELECTED PERSONS */}
                            <div className="lb-grant-group">
                                <label>Apply To</label>
                                <div className="lb-scope-toggle">
                                    <button
                                        type="button"
                                        className={`lb-scope-btn ${grantScope === "everyone" ? "active" : ""}`}
                                        onClick={() => setGrantScope("everyone")}
                                    >
                                        Everyone (All Active Employees)
                                    </button>
                                    <button
                                        type="button"
                                        className={`lb-scope-btn ${grantScope === "selected" ? "active" : ""}`}
                                        onClick={() => setGrantScope("selected")}
                                    >
                                        Selected Persons ({selectedEmpIds.length})
                                    </button>
                                </div>
                            </div>

                            {/* SELECTED PERSONS PICKER */}
                            {grantScope === "selected" && (
                                <div className="lb-grant-group">
                                    <div className="lb-emp-picker-header">
                                        <input
                                            type="text"
                                            className="lb-grant-input"
                                            placeholder="Search employee by name, ID, or dept..."
                                            value={empSearch}
                                            onChange={(e) => setEmpSearch(e.target.value)}
                                        />
                                        <div className="lb-emp-picker-actions">
                                            <button
                                                type="button"
                                                className="lb-mini-link"
                                                onClick={() =>
                                                    setSelectedEmpIds(filteredEmployeesForGrant.map((e) => e.emp_id))
                                                }
                                            >
                                                Select All
                                            </button>
                                            <button
                                                type="button"
                                                className="lb-mini-link"
                                                onClick={() => setSelectedEmpIds([])}
                                            >
                                                Clear
                                            </button>
                                        </div>
                                    </div>

                                    <div className="lb-emp-checklist">
                                        {filteredEmployeesForGrant.length === 0 ? (
                                            <div className="lb-emp-empty">No matching active employees found.</div>
                                        ) : (
                                            filteredEmployeesForGrant.map((emp) => {
                                                const checked = selectedEmpIds.includes(emp.emp_id);
                                                return (
                                                    <label
                                                        key={emp.emp_id}
                                                        className={`lb-emp-check-item ${checked ? "checked" : ""}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => toggleEmployeeSelection(emp.emp_id)}
                                                        />
                                                        <span className="lb-emp-check-name">
                                                            {emp.emp_firstname} {emp.emp_lastname} ({emp.emp_id})
                                                        </span>
                                                        <span className="lb-emp-check-meta">
                                                            {emp.emp_department} • {emp.emp_designation}
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="lb-grant-row">
                                <div className="lb-grant-group">
                                    <label>Leave Type</label>
                                    <select
                                        className="lb-grant-input"
                                        value={grantLeaveType}
                                        onChange={(e) => setGrantLeaveType(e.target.value)}
                                    >
                                        {LEAVE_TYPES.map((lt) => (
                                            <option key={lt} value={lt}>
                                                {lt}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="lb-grant-group">
                                    <label>Year</label>
                                    <select
                                        className="lb-grant-input"
                                        value={grantYear}
                                        onChange={(e) => setGrantYear(Number(e.target.value))}
                                    >
                                        <option value={2025}>2025</option>
                                        <option value={2026}>2026</option>
                                        <option value={2027}>2027</option>
                                    </select>
                                </div>
                            </div>

                            <div className="lb-grant-group">
                                <label>Increase Count By (Days)</label>
                                <input
                                    type="number"
                                    className="lb-grant-input"
                                    min="0.5"
                                    step="0.5"
                                    value={grantCount}
                                    onChange={(e) => setGrantCount(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="lb-modal-footer" style={{ padding: "12px 0 0" }}>
                                <button
                                    type="button"
                                    className="lb-btn-apply"
                                    onClick={() => setShowGrantModal(false)}
                                    disabled={grantSubmitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="lb-btn-download"
                                    disabled={grantSubmitting}
                                >
                                    {grantSubmitting ? "Updating..." : "Increase Granted Count"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeaveBalance;
