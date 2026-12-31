import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
    FiPaperclip,
    FiX,
    FiPlus,
    FiUser,
    FiCheckCircle,
    FiAlertCircle,
    FiClock,
    FiCheck,
    FiXCircle,
    FiExternalLink,
    FiInbox,
} from "react-icons/fi";
import "../CSS/LeaveApply.css";
import { API_BASE_URL } from "../config/api";

const LEAVES_API = `${API_BASE_URL}/leaves/`;
const LEAVE_BALANCES_API = `${API_BASE_URL}/leave-balances/`;
const EMPLOYEES_API = `${API_BASE_URL}/employees/`;

const LEAVE_TYPES = [
    "Casual Leave",
    "Sick Leave",
    "Loss Of Pay",
    "Comp - Off",
    "On Duty",
    "Work From Home",
    "Marriage Leave",
    "Special Leave",
    "Bereavement Leave",
];

const ALLOWED_EXTENSIONS = [
    "pdf", "xls", "xlsx", "doc", "docx", "txt", "ppt", "pptx", "gif", "jpg", "jpeg", "png",
];

const isDepartmentMatch = (deptA, deptB) => {
    if (!deptA || !deptB) return false;
    const a = deptA.trim().toLowerCase();
    const b = deptB.trim().toLowerCase();
    if (a === b) return true;
    if (a.includes("admin") && b.includes("admin")) return true;
    if ((a.includes("hr") || a.includes("human")) && (b.includes("hr") || b.includes("human"))) return true;
    if (a.includes("it") && b.includes("it")) return true;
    if (a.includes("dev") && b.includes("dev")) return true;
    if ((a.includes("test") || a.includes("qa")) && (b.includes("test") || b.includes("qa"))) return true;
    return false;
};

// Designation hierarchy: User (1) < Team Lead (2) < Ass.Manager (3) < Manager (4)
const getDesignationRank = (designation) => {
    const d = (designation || "").trim().toLowerCase();
    if (!d) return 1;
    if (d.includes("ass") || d.includes("assistant")) return 3;
    if (d.includes("manager")) return 4;
    if (d.includes("team lead") || d.includes("lead")) return 2;
    if (d.includes("user")) return 1;
    return 1;
};

const LeaveApply = ({ loggedInUser, initialLeaveType = "" }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const empEmail = loggedInUser?.emp_official_email || loggedInUser?.email || "";
    const empDept = loggedInUser?.emp_department || "General";

    const isApproverRole = (() => {
        const dept = (loggedInUser?.emp_department || "").toLowerCase();
        const des = (loggedInUser?.emp_designation || "").toLowerCase();
        return dept.includes("hr") || dept.includes("admin") || des.includes("manager") || des.includes("hr") || des.includes("admin") || des.includes("lead");
    })();

    const [activeTab, setActiveTab] = useState("Apply");

    // Form states
    const [leaveType, setLeaveType] = useState(initialLeaveType || "");
    const [fromDate, setFromDate] = useState("");
    const [fromSession, setFromSession] = useState("Session 1");
    const [toDate, setToDate] = useState("");
    const [toSession, setToSession] = useState("Session 2");
    const [applyingTo, setApplyingTo] = useState("");
    const [ccList, setCcList] = useState([]);
    const [showCcPicker, setShowCcPicker] = useState(false);
    const [contactDetails, setContactDetails] = useState(loggedInUser?.emp_phone || "");
    const [reason, setReason] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [attachedFileName, setAttachedFileName] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Data states
    const [balances, setBalances] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [actionRemarks, setActionRemarks] = useState({});
    const [processingId, setProcessingId] = useState(null);
    const [historyFilter, setHistoryFilter] = useState("ALL");

    useEffect(() => {
        if (initialLeaveType) {
            setLeaveType(initialLeaveType);
            setActiveTab("Apply");
        }
    }, [initialLeaveType]);

    const loadData = async () => {
        try {
            const year = fromDate ? new Date(fromDate).getFullYear() : new Date().getFullYear();
            const [balRes, empRes, leaveRes] = await Promise.all([
                axios.get(`${LEAVE_BALANCES_API}?emp_id=${encodeURIComponent(empId)}&year=${year}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
                axios.get(EMPLOYEES_API),
                axios.get(LEAVES_API, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);

            setBalances(Array.isArray(balRes.data) ? balRes.data : []);
            const empData = Array.isArray(empRes.data) ? empRes.data : [];
            // Prioritize Managers / HR / Admin at the top of the selector
            const sortedEmps = [...empData].sort((a, b) => {
                const aPri = /manager|hr|admin|lead/i.test(`${a.emp_designation} ${a.emp_department}`) ? 0 : 1;
                const bPri = /manager|hr|admin|lead/i.test(`${b.emp_designation} ${b.emp_department}`) ? 0 : 1;
                if (aPri !== bPri) return aPri - bPri;
                return (a.emp_firstname || "").localeCompare(b.emp_firstname || "");
            });
            setEmployees(sortedEmps);
            setLeaves(Array.isArray(leaveRes.data) ? leaveRes.data : []);
        } catch (err) {
            console.error("Error loading leave apply data:", err);
        }
    };

    useEffect(() => {
        loadData();
    }, [empId]);

    // Filter employees strictly to active members of the logged-in user's department (excluding self)
    const teamMembers = useMemo(() => {
        const activeOthers = employees.filter(
            (emp) => emp.is_active !== false && (emp.emp_id || "").toLowerCase() !== empId.toLowerCase()
        );
        if (!empDept || empDept.toLowerCase() === "general") {
            return activeOthers;
        }
        return activeOthers.filter((emp) => isDepartmentMatch(emp.emp_department, empDept));
    }, [employees, empDept, empId]);

    const currentUserDesignation = useMemo(() => {
        if (loggedInUser?.emp_designation) return loggedInUser.emp_designation;
        const selfRecord = employees.find((e) => (e.emp_id || "").toLowerCase() === empId.toLowerCase());
        return selfRecord?.emp_designation || "";
    }, [loggedInUser, employees, empId]);

    const currentUserRank = getDesignationRank(currentUserDesignation);

    // Applying to rule: lower level can apply to upper or equal level; upper level cannot apply to lower level.
    // If no equal/upper-level member exists in the same department:
    // - HR team falls back to Admin Manager
    // - Other teams fall back to HR Manager
    const { applyingToMembers, fallbackDeptLabel } = useMemo(() => {
        const sameDeptEligible = teamMembers.filter(
            (emp) => getDesignationRank(emp.emp_designation) >= currentUserRank
        );
        if (sameDeptEligible.length > 0) {
            return { applyingToMembers: sameDeptEligible, fallbackDeptLabel: "" };
        }

        const targetFallbackDept = isDepartmentMatch(empDept, "HR") ? "Admin" : "HR";
        const fallbackManagers = employees.filter(
            (emp) =>
                emp.is_active !== false &&
                (emp.emp_id || "").toLowerCase() !== empId.toLowerCase() &&
                isDepartmentMatch(emp.emp_department, targetFallbackDept) &&
                getDesignationRank(emp.emp_designation) >= 4
        );
        return {
            applyingToMembers: fallbackManagers,
            fallbackDeptLabel: fallbackManagers.length > 0 ? targetFallbackDept : "",
        };
    }, [teamMembers, employees, currentUserRank, empDept, empId]);

    const availableCcMembers = useMemo(() => {
        return teamMembers.filter((emp) => {
            const label = `${emp.emp_firstname} ${emp.emp_lastname} (${emp.emp_id})`.trim();
            return !ccList.includes(label) && label !== applyingTo;
        });
    }, [teamMembers, ccList, applyingTo]);

    // Auto-calculate applying days based on dates and sessions
    const calculatedDays = useMemo(() => {
        if (!fromDate || !toDate) return 0;
        const start = new Date(`${fromDate}T00:00:00`);
        const end = new Date(`${toDate}T00:00:00`);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
        if (end < start) return -1;

        const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays === 1) {
            if (fromSession === "Session 2" && toSession === "Session 1") return -2;
            if (fromSession === toSession) return 0.5;
            return 1;
        }

        let total = diffDays;
        if (fromSession === "Session 2") total -= 0.5;
        if (toSession === "Session 1") total -= 0.5;
        return Math.max(0.5, total);
    }, [fromDate, toDate, fromSession, toSession]);

    // Selected leave type balance
    const selectedBalanceObj = useMemo(() => {
        if (!leaveType) return null;
        return balances.find((b) => b.leave_type === leaveType) || null;
    }, [balances, leaveType]);

    const selectedBalanceValue = selectedBalanceObj ? selectedBalanceObj.balance : null;

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
            setErrorMsg(`Invalid file type ".${ext}". Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
            e.target.value = "";
            return;
        }
        setErrorMsg("");
        setAttachedFile(file);
        setAttachedFileName(file.name);
    };

    const handleAddCc = (e) => {
        const selectedVal = e.target.value;
        if (!selectedVal) return;
        if (!ccList.includes(selectedVal)) {
            setCcList((prev) => [...prev, selectedVal]);
        }
        setShowCcPicker(false);
    };

    const handleRemoveCc = (person) => {
        setCcList((prev) => prev.filter((item) => item !== person));
    };

    const handleReset = () => {
        setLeaveType("");
        setFromDate("");
        setFromSession("Session 1");
        setToDate("");
        setToSession("Session 2");
        setApplyingTo("");
        setCcList([]);
        setShowCcPicker(false);
        setReason("");
        setAttachedFile(null);
        setAttachedFileName("");
        setErrorMsg("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!leaveType) {
            setErrorMsg("Please select a Leave Type.");
            return;
        }
        if (!fromDate || !toDate) {
            setErrorMsg("Please select both From Date and To Date.");
            return;
        }
        if (calculatedDays === -1) {
            setErrorMsg("To Date cannot be earlier than From Date.");
            return;
        }
        if (calculatedDays === -2) {
            setErrorMsg("On a single day, To Session cannot be Session 1 when From Session is Session 2.");
            return;
        }
        if (!reason.trim()) {
            setErrorMsg("Please enter a reason for your leave application.");
            return;
        }

        // Balance validation for granted leave types (not Loss Of Pay / On Duty / Work From Home)
        const unlimitedTypes = ["Loss Of Pay", "On Duty", "Work From Home"];
        if (!unlimitedTypes.includes(leaveType) && selectedBalanceObj && selectedBalanceObj.granted > 0) {
            if (calculatedDays > selectedBalanceObj.balance) {
                setErrorMsg(
                    `Insufficient ${leaveType} balance (${selectedBalanceObj.balance} remaining, applying for ${calculatedDays} day(s)).`
                );
                return;
            }
        }

        setSubmitting(true);
        try {
            const approverEmp = employees.find(
                (emp) => `${emp.emp_firstname} ${emp.emp_lastname} (${emp.emp_id})`.trim() === applyingTo
            );

            let payload;
            let headers = {};

            if (attachedFile instanceof File) {
                payload = new FormData();
                payload.append("emp_id", empId);
                payload.append("emp_name", empName);
                payload.append("emp_email", empEmail);
                payload.append("emp_department", empDept);
                payload.append("leave_type", leaveType);
                payload.append("from_date", fromDate);
                payload.append("from_session", fromSession);
                payload.append("to_date", toDate);
                payload.append("to_session", toSession);
                payload.append("days", String(calculatedDays));
                payload.append("applying_to", applyingTo);
                payload.append("applying_to_emp_id", approverEmp?.emp_id || "");
                payload.append("cc_to", ccList.join(", "));
                payload.append("contact_details", contactDetails.trim());
                payload.append("reason", reason.trim());
                payload.append("attachment", attachedFile);
                payload.append("attachment_name", attachedFileName || attachedFile.name);
                headers["Content-Type"] = "multipart/form-data";
            } else {
                payload = {
                    emp_id: empId,
                    emp_name: empName,
                    emp_email: empEmail,
                    emp_department: empDept,
                    leave_type: leaveType,
                    from_date: fromDate,
                    from_session: fromSession,
                    to_date: toDate,
                    to_session: toSession,
                    days: calculatedDays,
                    applying_to: applyingTo,
                    applying_to_emp_id: approverEmp?.emp_id || "",
                    cc_to: ccList.join(", "),
                    contact_details: contactDetails.trim(),
                    reason: reason.trim(),
                };
            }

            const res = await axios.post(LEAVES_API, payload, { headers });
            setSuccessMsg(`Leave application ${res.data.leave_id || ""} submitted successfully for ${calculatedDays} day(s).`);
            handleReset();
            await loadData();
        } catch (err) {
            console.error("Failed to submit leave application:", err);
            setErrorMsg("Failed to submit leave application. Please check inputs and try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleLeaveStatusChange = async (leaveObj, newStatus) => {
        const identifier = leaveObj.pk_id || leaveObj.leave_id || leaveObj.id;
        setProcessingId(identifier);
        try {
            const reviewer = `${empName} (${empId})`;
            const remarks = actionRemarks[identifier] || (newStatus === "Withdrawn" ? "Withdrawn by employee." : `${newStatus} by ${empName}`);
            await axios.patch(`${LEAVES_API}${identifier}/`, {
                status: newStatus,
                reviewed_by: reviewer,
                review_remarks: remarks,
            });
            await loadData();
        } catch (err) {
            console.error("Failed to update leave status:", err);
        } finally {
            setProcessingId(null);
        }
    };

    const getAttachmentUrl = (leave) => {
        const raw = leave?.attachment_url || leave?.attachment;
        if (!raw || typeof raw !== "string") return null;
        if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
        return `${API_BASE_URL}${raw.startsWith("/") ? "" : "/"}${raw}`;
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "-";
        try {
            return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return dateStr;
        }
    };

    // Pending leaves raised by logged-in employee
    const myPendingLeaves = leaves.filter(
        (l) => l.status === "Pending" && (l.emp_id || "").toLowerCase() === empId.toLowerCase()
    );

    // Pending approvals assigned to logged-in employee (or all pending team requests if HR/Admin/Manager)
    const pendingApprovals = leaves.filter((l) => {
        if (l.status !== "Pending") return false;
        const isAssignedToMe = (l.applying_to_emp_id || "").toLowerCase() === empId.toLowerCase();
        const isOtherUser = (l.emp_id || "").toLowerCase() !== empId.toLowerCase();
        return isAssignedToMe || (isApproverRole && isOtherUser);
    });

    // History records (non-pending leaves for current user, or all if approver)
    const historyLeaves = leaves.filter((l) => {
        if (l.status === "Pending") return false;
        if (historyFilter !== "ALL" && l.status !== historyFilter) return false;
        const isMine = (l.emp_id || "").toLowerCase() === empId.toLowerCase();
        const isAssigned = (l.applying_to_emp_id || "").toLowerCase() === empId.toLowerCase();
        return isMine || isAssigned || isApproverRole;
    });

    const totalPendingBadge = myPendingLeaves.length + pendingApprovals.filter((p) => (p.emp_id || "").toLowerCase() !== empId.toLowerCase()).length;

    return (
        <div className="leave-apply-container">
            {/* TOP TABS: Apply | Pending | History */}
            <div className="la-tabs-wrapper">
                <div className="la-tabs-bar">
                    <button
                        type="button"
                        className={`la-tab-btn ${activeTab === "Apply" ? "active" : ""}`}
                        onClick={() => setActiveTab("Apply")}
                    >
                        <span>Apply</span>
                    </button>
                    <button
                        type="button"
                        className={`la-tab-btn ${activeTab === "Pending" ? "active" : ""}`}
                        onClick={() => setActiveTab("Pending")}
                    >
                        <span>Pending</span>
                        {totalPendingBadge > 0 && <span className="la-tab-badge">{totalPendingBadge}</span>}
                    </button>
                    <button
                        type="button"
                        className={`la-tab-btn ${activeTab === "History" ? "active" : ""}`}
                        onClick={() => setActiveTab("History")}
                    >
                        <span>History</span>
                    </button>
                </div>
            </div>

            {/* TAB 1: APPLY */}
            {activeTab === "Apply" && (
                <div className="la-card">
                    <div className="la-card-heading-row">
                        <h3 className="la-card-heading">Applying for Leave</h3>
                    </div>

                    {errorMsg && (
                        <div className="la-alert error">
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <FiAlertCircle /> {errorMsg}
                            </span>
                            <button type="button" className="la-alert-close" onClick={() => setErrorMsg("")}>
                                <FiX />
                            </button>
                        </div>
                    )}

                    {successMsg && (
                        <div className="la-alert success">
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <FiCheckCircle /> {successMsg}
                            </span>
                            <button type="button" className="la-alert-close" onClick={() => setSuccessMsg("")}>
                                <FiX />
                            </button>
                        </div>
                    )}

                    <form className="la-form" onSubmit={handleSubmit}>
                        {/* LEAVE TYPE */}
                        <div className="la-field la-field-narrow">
                            <label className="la-label">
                                Leave type <span className="la-required">*</span>
                            </label>
                            <select
                                className="la-select"
                                value={leaveType}
                                onChange={(e) => setLeaveType(e.target.value)}
                            >
                                <option value="">Select type</option>
                                {LEAVE_TYPES.map((type) => (
                                    <option key={type} value={type}>
                                        {type}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* FROM DATE + SESSION */}
                        <div className="la-field-row">
                            <div className="la-field">
                                <label className="la-label">
                                    From date <span className="la-required">*</span>
                                </label>
                                <input
                                    type="date"
                                    className="la-input"
                                    value={fromDate}
                                    onChange={(e) => {
                                        setFromDate(e.target.value);
                                        if (!toDate) setToDate(e.target.value);
                                    }}
                                />
                            </div>
                            <div className="la-field">
                                <label className="la-label">Session</label>
                                <select
                                    className="la-select"
                                    value={fromSession}
                                    onChange={(e) => setFromSession(e.target.value)}
                                >
                                    <option value="Session 1">Session 1</option>
                                    <option value="Session 2">Session 2</option>
                                </select>
                            </div>
                        </div>

                        {/* TO DATE + SESSION */}
                        <div className="la-field-row">
                            <div className="la-field">
                                <label className="la-label">
                                    To date <span className="la-required">*</span>
                                </label>
                                <input
                                    type="date"
                                    className="la-input"
                                    value={toDate}
                                    min={fromDate || undefined}
                                    onChange={(e) => setToDate(e.target.value)}
                                />
                            </div>
                            <div className="la-field">
                                <label className="la-label">Session</label>
                                <select
                                    className="la-select"
                                    value={toSession}
                                    onChange={(e) => setToSession(e.target.value)}
                                >
                                    <option value="Session 1">Session 1</option>
                                    <option value="Session 2">Session 2</option>
                                </select>
                            </div>
                        </div>

                        {/* LEAVE BALANCE & APPLYING FOR */}
                        <div className="la-summary-box">
                            <div className="la-summary-line">
                                <span className="la-summary-label">Leave Balance:</span>
                                <span className="la-summary-value">
                                    {leaveType
                                        ? selectedBalanceObj
                                            ? `${selectedBalanceValue} Day(s) (Granted: ${selectedBalanceObj.granted})`
                                            : "0 Day(s)"
                                        : "-"}
                                </span>
                            </div>
                            <div className="la-summary-line">
                                <span className="la-summary-label">Applying For:</span>
                                <span className="la-summary-value">
                                    {calculatedDays > 0
                                        ? `${calculatedDays} ${calculatedDays === 1 ? "Day" : "Days"}`
                                        : calculatedDays < 0
                                        ? "Invalid date/session range"
                                        : "-"}
                                </span>
                            </div>
                        </div>

                        {/* APPLYING TO */}
                        <div className="la-field">
                            <label className="la-label">Applying to</label>
                            <div className="la-approver-row">
                                <div className="la-approver-avatar">
                                    <FiUser size={16} />
                                </div>
                                <select
                                    className="la-select la-approver-select"
                                    value={applyingTo}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setApplyingTo(val);
                                        setCcList((prev) => prev.filter((item) => item !== val));
                                    }}
                                >
                                    <option value="">
                                        {applyingToMembers.length === 0
                                            ? `No equal or upper-level approver available`
                                            : fallbackDeptLabel
                                            ? `Select ${fallbackDeptLabel} Manager`
                                            : `Select ${empDept} equal / upper-level approver`}
                                    </option>
                                    {applyingToMembers.map((emp) => {
                                        const label = `${emp.emp_firstname} ${emp.emp_lastname} (${emp.emp_id})`.trim();
                                        return (
                                            <option key={emp.id} value={label}>
                                                {label} — {fallbackDeptLabel ? `${emp.emp_department} ${emp.emp_designation}` : emp.emp_designation || emp.emp_department}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                        </div>

                        {/* CC TO */}
                        <div className="la-field">
                            <label className="la-label">CC to</label>
                            <div className="la-cc-container">
                                <div className="la-cc-chips">
                                    {ccList.map((person) => (
                                        <span key={person} className="la-cc-chip">
                                            <span>{person}</span>
                                            <button
                                                type="button"
                                                className="la-cc-chip-remove"
                                                onClick={() => handleRemoveCc(person)}
                                                title="Remove"
                                            >
                                                <FiX size={13} />
                                            </button>
                                        </span>
                                    ))}
                                    <button
                                        type="button"
                                        className="la-cc-add-btn"
                                        onClick={() => setShowCcPicker((prev) => !prev)}
                                    >
                                        <span className="la-cc-add-circle">
                                            <FiPlus size={14} />
                                        </span>
                                        <span>Add</span>
                                    </button>
                                </div>

                                {showCcPicker && (
                                    <select
                                        className="la-select la-approver-select"
                                        defaultValue=""
                                        onChange={handleAddCc}
                                    >
                                        <option value="" disabled>
                                            {availableCcMembers.length === 0
                                                ? `No more ${empDept} team members available`
                                                : `Choose ${empDept} team member to CC...`}
                                        </option>
                                        {availableCcMembers.map((emp) => {
                                            const label = `${emp.emp_firstname} ${emp.emp_lastname} (${emp.emp_id})`.trim();
                                            return (
                                                <option key={emp.id} value={label}>
                                                    {label} — {emp.emp_designation || emp.emp_department}
                                                </option>
                                            );
                                        })}
                                    </select>
                                )}
                            </div>
                        </div>

                        {/* CONTACT DETAILS */}
                        <div className="la-field la-field-narrow">
                            <label className="la-label">Contact details</label>
                            <input
                                type="text"
                                className="la-input"
                                placeholder="Phone / emergency number"
                                value={contactDetails}
                                onChange={(e) => setContactDetails(e.target.value)}
                            />
                        </div>

                        {/* REASON */}
                        <div className="la-field">
                            <label className="la-label">
                                Reason <span className="la-required">*</span>
                            </label>
                            <textarea
                                className="la-textarea"
                                placeholder="Enter a reason"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </div>

                        {/* ATTACH FILE */}
                        <div className="la-field">
                            <div className="la-attach-row">
                                <label className="la-attach-btn">
                                    <FiPaperclip size={14} />
                                    <span>Attach File</span>
                                    <input
                                        type="file"
                                        style={{ display: "none" }}
                                        accept=".pdf,.xls,.xlsx,.doc,.docx,.txt,.ppt,.pptx,.gif,.jpg,.jpeg,.png"
                                        onChange={handleFileChange}
                                    />
                                </label>
                                <span className="la-file-types-hint">
                                    File Types: pdf, xls, xlsx, doc, docx, txt, ppt, pptx, gif, jpg, jpeg, png
                                </span>
                            </div>

                            {attachedFileName && (
                                <div className="la-attached-file-pill" style={{ width: "fit-content" }}>
                                    <FiPaperclip size={13} />
                                    <span>{attachedFileName}</span>
                                    <button
                                        type="button"
                                        className="la-cc-chip-remove"
                                        onClick={() => {
                                            setAttachedFile(null);
                                            setAttachedFileName("");
                                        }}
                                        title="Remove file"
                                    >
                                        <FiX size={13} />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* ACTIONS */}
                        <div className="la-form-actions">
                            <button
                                type="submit"
                                className="la-btn-primary"
                                disabled={submitting}
                            >
                                {submitting ? "Submitting..." : "Submit"}
                            </button>
                            <button
                                type="button"
                                className="la-btn-secondary"
                                onClick={handleReset}
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* TAB 2: PENDING */}
            {activeTab === "Pending" && (
                <div className="la-card">
                    <div className="la-section-header">
                        <h3 className="la-card-heading">My Pending Leave Applications</h3>
                        <button type="button" className="la-btn-secondary" onClick={() => setActiveTab("Apply")}>
                            + Apply New Leave
                        </button>
                    </div>

                    {myPendingLeaves.length === 0 ? (
                        <div className="la-empty-state">
                            <FiClock size={30} />
                            <h4>No Pending Leave Requests</h4>
                            <p>You currently have no pending leave requests waiting for approval.</p>
                        </div>
                    ) : (
                        <div className="la-list-grid">
                            {myPendingLeaves.map((lv) => {
                                const idKey = lv.pk_id || lv.leave_id;
                                const fileUrl = getAttachmentUrl(lv);
                                return (
                                    <div key={lv.id} className="la-leave-item-card">
                                        <div className="la-leave-item-top">
                                            <div className="la-leave-item-badges">
                                                <span className="la-id-badge">{lv.id}</span>
                                                <span className="la-type-badge">{lv.leave_type}</span>
                                                <span className="la-status-pill pending">{lv.status}</span>
                                            </div>
                                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B" }}>
                                                {lv.days} {lv.days === 1 ? "Day" : "Days"}
                                            </span>
                                        </div>

                                        <div className="la-leave-meta-row">
                                            <div className="la-meta-block">
                                                <span className="la-meta-title">Duration</span>
                                                <span className="la-meta-val">
                                                    {formatDate(lv.from_date)} ({lv.from_session}) → {formatDate(lv.to_date)} ({lv.to_session})
                                                </span>
                                            </div>
                                            <div className="la-meta-block">
                                                <span className="la-meta-title">Applying To</span>
                                                <span className="la-meta-val">{lv.applying_to || "Reporting Manager / HR"}</span>
                                            </div>
                                            <div className="la-meta-block">
                                                <span className="la-meta-title">Reason</span>
                                                <span className="la-meta-val">{lv.reason}</span>
                                            </div>
                                        </div>

                                        <div className="la-leave-actions">
                                            {fileUrl && (
                                                <a
                                                    href={fileUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="la-attachment-link"
                                                    style={{ marginRight: "auto" }}
                                                >
                                                    <FiPaperclip size={13} /> {lv.attachment_name || "Attachment"} <FiExternalLink size={12} />
                                                </a>
                                            )}
                                            <button
                                                type="button"
                                                className="la-btn-reject"
                                                disabled={processingId === idKey}
                                                onClick={() => handleLeaveStatusChange(lv, "Withdrawn")}
                                            >
                                                <FiXCircle /> Withdraw Request
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* APPROVAL QUEUE FOR ASSIGNED MANAGER / HR / ADMIN */}
                    {pendingApprovals.length > 0 && (
                        <>
                            <div className="la-section-header" style={{ marginTop: "12px" }}>
                                <h3 className="la-card-heading">Pending Approvals ({pendingApprovals.length})</h3>
                            </div>
                            <div className="la-list-grid">
                                {pendingApprovals.map((lv) => {
                                    const idKey = lv.pk_id || lv.leave_id;
                                    const fileUrl = getAttachmentUrl(lv);
                                    return (
                                        <div key={`app-${lv.id}`} className="la-leave-item-card">
                                            <div className="la-leave-item-top">
                                                <div className="la-leave-item-badges">
                                                    <span className="la-id-badge">{lv.id}</span>
                                                    <span className="la-type-badge">{lv.leave_type}</span>
                                                    <strong style={{ fontSize: "13px", color: "#064E3B" }}>
                                                        {lv.emp_name} ({lv.emp_id})
                                                    </strong>
                                                </div>
                                                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B" }}>
                                                    {lv.days} {lv.days === 1 ? "Day" : "Days"}
                                                </span>
                                            </div>

                                            <div className="la-leave-meta-row">
                                                <div className="la-meta-block">
                                                    <span className="la-meta-title">Duration</span>
                                                    <span className="la-meta-val">
                                                        {formatDate(lv.from_date)} ({lv.from_session}) → {formatDate(lv.to_date)} ({lv.to_session})
                                                    </span>
                                                </div>
                                                <div className="la-meta-block">
                                                    <span className="la-meta-title">Department</span>
                                                    <span className="la-meta-val">{lv.emp_department || "General"}</span>
                                                </div>
                                                <div className="la-meta-block">
                                                    <span className="la-meta-title">Reason</span>
                                                    <span className="la-meta-val">{lv.reason}</span>
                                                </div>
                                            </div>

                                            <div className="la-leave-actions">
                                                {fileUrl && (
                                                    <a
                                                        href={fileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="la-attachment-link"
                                                        style={{ marginRight: "auto" }}
                                                    >
                                                        <FiPaperclip size={13} /> {lv.attachment_name || "Attachment"} <FiExternalLink size={12} />
                                                    </a>
                                                )}
                                                <input
                                                    type="text"
                                                    className="la-input"
                                                    style={{ maxWidth: "240px", padding: "6px 10px", fontSize: "12px" }}
                                                    placeholder="Approval / rejection remark..."
                                                    value={actionRemarks[idKey] || ""}
                                                    onChange={(e) =>
                                                        setActionRemarks((prev) => ({ ...prev, [idKey]: e.target.value }))
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    className="la-btn-approve"
                                                    disabled={processingId === idKey}
                                                    onClick={() => handleLeaveStatusChange(lv, "Approved")}
                                                >
                                                    <FiCheck /> Approve
                                                </button>
                                                <button
                                                    type="button"
                                                    className="la-btn-reject"
                                                    disabled={processingId === idKey}
                                                    onClick={() => handleLeaveStatusChange(lv, "Rejected")}
                                                >
                                                    <FiXCircle /> Reject
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* TAB 3: HISTORY */}
            {activeTab === "History" && (
                <div className="la-card">
                    <div className="la-section-header">
                        <h3 className="la-card-heading">Leave History</h3>
                        <select
                            className="la-select"
                            style={{ maxWidth: "180px" }}
                            value={historyFilter}
                            onChange={(e) => setHistoryFilter(e.target.value)}
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Withdrawn">Withdrawn</option>
                        </select>
                    </div>

                    {historyLeaves.length === 0 ? (
                        <div className="la-empty-state">
                            <FiInbox size={30} />
                            <h4>No Leave History Found</h4>
                            <p>Completed leave applications (Approved, Rejected, or Withdrawn) will appear here.</p>
                        </div>
                    ) : (
                        <div className="la-table-wrap">
                            <table className="la-history-table">
                                <thead>
                                    <tr>
                                        <th>Leave ID</th>
                                        <th>Employee</th>
                                        <th>Leave Type</th>
                                        <th>Dates & Sessions</th>
                                        <th>Days</th>
                                        <th>Reason</th>
                                        <th>Status</th>
                                        <th>Remarks</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {historyLeaves.map((lv) => {
                                        const fileUrl = getAttachmentUrl(lv);
                                        return (
                                            <tr key={lv.id}>
                                                <td>
                                                    <span className="la-id-badge">{lv.id}</span>
                                                </td>
                                                <td>
                                                    <strong>{lv.emp_name}</strong>
                                                    <div style={{ fontSize: "10.5px", opacity: 0.78 }}>{lv.emp_id}</div>
                                                </td>
                                                <td>
                                                    <span className="la-type-badge">{lv.leave_type}</span>
                                                </td>
                                                <td>
                                                    <div>{formatDate(lv.from_date)} ({lv.from_session})</div>
                                                    <div style={{ fontSize: "11px", opacity: 0.8 }}>
                                                        to {formatDate(lv.to_date)} ({lv.to_session})
                                                    </div>
                                                </td>
                                                <td>
                                                    <strong>{lv.days}</strong>
                                                </td>
                                                <td>
                                                    <div>{lv.reason}</div>
                                                    {fileUrl && (
                                                        <a
                                                            href={fileUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="la-attachment-link"
                                                        >
                                                            <FiPaperclip size={11} /> {lv.attachment_name || "File"}
                                                        </a>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className={`la-status-pill ${(lv.status || "").toLowerCase()}`}>
                                                        {lv.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div>{lv.review_remarks || "-"}</div>
                                                    {lv.reviewed_by && (
                                                        <div style={{ fontSize: "10.5px", opacity: 0.75 }}>
                                                            By: {lv.reviewed_by}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default LeaveApply;
