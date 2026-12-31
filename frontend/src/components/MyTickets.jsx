import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiFilter,
    FiX,
    FiEye,
    FiCheckCircle,
    FiClock,
    FiAlertCircle,
    FiInbox,
    FiPaperclip,
    FiCheck,
    FiInfo,
    FiExternalLink,
    FiLock,
} from "react-icons/fi";
import "../CSS/MyTickets.css";
import { API_BASE_URL } from "../config/api";

const TICKETS_API = `${API_BASE_URL}/tickets/`;

const DEPT_NAMES = {
    IT: "IT Support",
    HR: "Human Resources (HR)",
    Admin: "Admin & Facilities",
    Developer: "Developer Team",
    Tester: "Tester Team",
};

const MyTickets = ({ loggedInUser, onRaiseNewTicket }) => {
    const [tickets, setTickets] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [deptFilter, setDeptFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [closingTicket, setClosingTicket] = useState(false);

    const loadUserTickets = async () => {
        try {
            const empId = loggedInUser?.emp_id ? String(loggedInUser.emp_id).trim() : "TW0001";
            const email = (loggedInUser?.emp_official_email || loggedInUser?.email || "").trim();
            const fullName = (loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "").trim();

            const params = new URLSearchParams();
            if (empId) params.append("emp_id", empId);
            if (email) params.append("email", email);
            if (fullName) params.append("emp_name", fullName);

            const res = await axios.get(`${TICKETS_API}?${params.toString()}`, {
                headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
            });

            if (Array.isArray(res.data) && res.data.length > 0) {
                setTickets(res.data);
            } else {
                // If specific query returned empty, fetch all and filter locally for flexibility
                const allRes = await axios.get(TICKETS_API, {
                    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
                });
                const all = Array.isArray(allRes.data) ? allRes.data : [];
                const targetEmpId = empId.toLowerCase();
                const targetEmail = email.toLowerCase();
                const targetName = fullName.toLowerCase();
                const filtered = all.filter((t) => {
                    const tEmp = (t.emp_id || "").toLowerCase();
                    const tEmail = (t.emp_email || "").toLowerCase();
                    const tName = (t.emp_name || "").toLowerCase();
                    return (
                        (targetEmpId && tEmp === targetEmpId) ||
                        (targetEmail && tEmail === targetEmail) ||
                        (targetName && tName === targetName)
                    );
                });
                setTickets(filtered);
            }
        } catch (err) {
            console.error("Failed to load user tickets:", err);
        }
    };

    useEffect(() => {
        loadUserTickets();
    }, [loggedInUser]);

    // Helper to get full attachment URL
    const getAttachmentUrl = (ticket) => {
        if (!ticket) return null;
        const raw = ticket.attachment_url || ticket.attachment;
        if (!raw) return null;
        if (typeof raw === "string" && (raw.startsWith("http://") || raw.startsWith("https://"))) {
            return raw;
        }
        if (typeof raw === "string") {
            const cleanPath = raw.startsWith("/") ? raw : `/${raw}`;
            return `${API_BASE_URL}${cleanPath}`;
        }
        return null;
    };

    // Calculate metrics for current employee
    const totalCount = tickets.length;
    const openCount = tickets.filter((t) => t.status === "Open").length;
    const inProgressCount = tickets.filter((t) => t.status === "In Progress").length;
    const resolvedCount = tickets.filter((t) => t.status === "Resolved" || t.status === "Closed").length;

    // Filter tickets
    const filteredTickets = tickets.filter((t) => {
        if (statusFilter !== "ALL") {
            if (statusFilter === "Closed") {
                if (t.status !== "Closed" && t.status !== "Resolved") return false;
            } else if (t.status !== statusFilter) {
                return false;
            }
        }
        if (deptFilter !== "ALL" && t.target_department !== deptFilter) return false;
        if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;

        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase();
            const id = (t.id || "").toLowerCase();
            const subj = (t.subject || "").toLowerCase();
            const dept = (t.target_department || "").toLowerCase();
            const cat = (t.category || "").toLowerCase();
            return (
                id.includes(q) ||
                subj.includes(q) ||
                dept.includes(q) ||
                cat.includes(q)
            );
        }
        return true;
    });

    const formatDate = (isoStr) => {
        if (!isoStr) return "-";
        try {
            const d = new Date(isoStr);
            return d.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return isoStr;
        }
    };

    const getStatusStep = (status) => {
        switch (status) {
            case "Open":
                return 1;
            case "In Progress":
                return 2;
            case "Resolved":
            case "Closed":
                return 3;
            default:
                return 1;
        }
    };

    const handleConfirmClose = async (ticketId) => {
        if (!selectedTicket || selectedTicket.status === "Closed") return;
        setClosingTicket(true);
        try {
            const identifier = selectedTicket?.pk_id || ticketId;
            const closedByLabel = `${empName}${empId ? ` (${empId})` : ""}`;
            const patchRes = await axios.patch(`${TICKETS_API}${identifier}/`, {
                status: "Closed",
                closed_by: closedByLabel,
                resolution_notes: selectedTicket?.resolution_notes || "Closed by employee.",
            });
            const updated = patchRes.data;

            setTickets((prev) =>
                prev.map((t) => (t.id === updated.id || t.ticket_id === updated.ticket_id || t.pk_id === updated.pk_id ? updated : t))
            );
            setSelectedTicket(updated);
            await loadUserTickets();
        } catch (err) {
            console.error("Error closing ticket:", err);
            // Fallback PUT without FileField string
            try {
                const identifier = selectedTicket?.pk_id || ticketId;
                const closedByLabel = `${empName}${empId ? ` (${empId})` : ""}`;
                const { attachment, ...safeTicketFields } = selectedTicket || {};
                const putRes = await axios.put(`${TICKETS_API}${identifier}/`, {
                    ...safeTicketFields,
                    status: "Closed",
                    closed_by: closedByLabel,
                    resolution_notes: selectedTicket?.resolution_notes || "Closed by employee.",
                });
                const updated = putRes.data;
                setTickets((prev) =>
                    prev.map((t) => (t.id === updated.id || t.ticket_id === updated.ticket_id ? updated : t))
                );
                setSelectedTicket(updated);
            } catch (putErr) {
                console.error("PUT error closing ticket:", putErr);
            }
        } finally {
            setClosingTicket(false);
        }
    };

    const resetFilters = () => {
        setSearchTerm("");
        setStatusFilter("ALL");
        setDeptFilter("ALL");
        setPriorityFilter("ALL");
    };

    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const empId = loggedInUser?.emp_id || "TW0001";

    return (
        <div className="tickets-container">
            {/* TOP HEADER */}
            <div className="tickets-header">
                <div className="tickets-title-group">
                    <h2>My Raised Tickets</h2>
                    <p>
                        Track the live status, department responses, and resolution timeline for tickets raised by you (<strong>{empName}</strong> • {empId}).
                    </p>
                </div>

                <div className="tickets-actions">
                    <div className="tickets-search-bar">
                        <FiSearch color="#064E3B" />
                        <input
                            type="text"
                            placeholder="Search your tickets..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm("")}
                                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#064E3B" }}
                            >
                                <FiX />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className="ticket-btn-secondary"
                        onClick={loadUserTickets}
                        title="Refresh Tickets"
                    >
                        <FiRefreshCw />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* KPI STATS ROW */}
            <div className="tickets-stats-grid">
                <div
                    className={`ticket-stat-card ${statusFilter === "ALL" ? "active" : ""}`}
                    onClick={() => setStatusFilter("ALL")}
                >
                    <div className="ticket-stat-icon-wrap">
                        <FiInbox />
                    </div>
                    <div className="ticket-stat-info">
                        <span className="ticket-stat-num">{totalCount}</span>
                        <span className="ticket-stat-label">My Total Tickets</span>
                    </div>
                </div>

                <div
                    className={`ticket-stat-card ${statusFilter === "Open" ? "active" : ""}`}
                    onClick={() => setStatusFilter("Open")}
                >
                    <div className="ticket-stat-icon-wrap" style={{ background: "#d97706" }}>
                        <FiClock />
                    </div>
                    <div className="ticket-stat-info">
                        <span className="ticket-stat-num">{openCount}</span>
                        <span className="ticket-stat-label">Pending / Open</span>
                    </div>
                </div>

                <div
                    className={`ticket-stat-card ${statusFilter === "In Progress" ? "active" : ""}`}
                    onClick={() => setStatusFilter("In Progress")}
                >
                    <div className="ticket-stat-icon-wrap" style={{ background: "#0284c7" }}>
                        <FiRefreshCw />
                    </div>
                    <div className="ticket-stat-info">
                        <span className="ticket-stat-num">{inProgressCount}</span>
                        <span className="ticket-stat-label">In Progress</span>
                    </div>
                </div>

                <div
                    className={`ticket-stat-card ${statusFilter === "Closed" ? "active" : ""}`}
                    onClick={() => setStatusFilter("Closed")}
                >
                    <div className="ticket-stat-icon-wrap" style={{ background: "#059669" }}>
                        <FiCheckCircle />
                    </div>
                    <div className="ticket-stat-info">
                        <span className="ticket-stat-num">{resolvedCount}</span>
                        <span className="ticket-stat-label">Closed Tickets</span>
                    </div>
                </div>
            </div>

            {/* FILTERS BAR */}
            <div className="tickets-filter-bar">
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiFilter /> Filter:
                </span>

                <select
                    className="ticket-select-filter"
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                >
                    <option value="ALL">All Departments</option>
                    <option value="IT">IT Support</option>
                    <option value="HR">Human Resources</option>
                    <option value="Admin">Admin & Facilities</option>
                    <option value="Accounts">Accounts & Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Management">Management</option>
                </select>

                <select
                    className="ticket-select-filter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="ALL">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Closed">Closed</option>
                </select>

                <select
                    className="ticket-select-filter"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                >
                    <option value="ALL">All Priorities</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                </select>

                {(statusFilter !== "ALL" || deptFilter !== "ALL" || priorityFilter !== "ALL" || searchTerm) && (
                    <button
                        type="button"
                        className="ticket-btn-reset"
                        onClick={resetFilters}
                    >
                        <FiX /> Reset Filters
                    </button>
                )}

                <span style={{ marginLeft: "auto", fontSize: "12px", fontWeight: "600", color: "#064E3B" }}>
                    Showing <strong>{filteredTickets.length}</strong> of {totalCount} tickets
                </span>
            </div>

            {/* TICKETS TABLE CARD */}
            <div className="tickets-table-card">
                {filteredTickets.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "60px 20px", color: "#064E3B" }}>
                        <FiInbox size={42} color="#064E3B" style={{ marginBottom: "12px", opacity: 0.8 }} />
                        <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "700" }}>No Tickets Found</h4>
                        <p style={{ margin: "0", fontSize: "13px", opacity: 0.85 }}>
                            {totalCount === 0
                                ? "You have not raised any support tickets yet. Need help from IT, HR, or Admin?"
                                : "No tickets match your selected search or filter criteria."}
                        </p>
                    </div>
                ) : (
                    <table className="tickets-table">
                        <thead>
                            <tr>
                                <th>Ticket ID</th>
                                <th>Target Dept</th>
                                <th>Category</th>
                                <th>Subject</th>
                                <th>Priority</th>
                                <th>Status & Progress</th>
                                <th>Date Raised</th>
                                <th style={{ textAlign: "center" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTickets.map((t) => {
                                const step = getStatusStep(t.status);
                                return (
                                    <tr key={t.id}>
                                        <td>
                                            <span className="t-id-badge">{t.id}</span>
                                        </td>
                                        <td>
                                            <span className="t-dept-badge">{t.target_department}</span>
                                        </td>
                                        <td>
                                            <span style={{ fontWeight: "600", fontSize: "12px" }}>{t.category}</span>
                                        </td>
                                        <td>
                                            <div
                                                style={{
                                                    maxWidth: "260px",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    whiteSpace: "nowrap",
                                                    fontWeight: "600",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "6px",
                                                }}
                                                title={t.subject}
                                            >
                                                <span>{t.subject}</span>
                                                {t.attachment_name && (
                                                    <FiPaperclip size={12} color="#064E3B" title={t.attachment_name} />
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`t-priority-badge ${(t.priority || "Medium").toLowerCase()}`}>
                                                {t.priority}
                                            </span>
                                        </td>
                                        <td>
                                            <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                                                <span className={`t-status-badge ${(t.status || "Open").toLowerCase().replace(/\s+/g, "-")}`}>
                                                    {t.status === "Open" && <FiClock size={11} />}
                                                    {t.status === "In Progress" && <FiRefreshCw size={11} className="spin" />}
                                                    {(t.status === "Resolved" || t.status === "Closed") && (
                                                        <FiCheckCircle size={11} />
                                                    )}
                                                    {t.status}
                                                </span>

                                                {/* Visual 3-step progress bar */}
                                                <div
                                                    className="t-mini-step-bar"
                                                    title={`Progress: Step ${step} of 3 (${t.status})`}
                                                >
                                                    <span className={`t-step-dot active`}></span>
                                                    <span className={`t-step-connector ${step >= 2 ? "active" : ""}`}></span>
                                                    <span className={`t-step-dot ${step >= 2 ? "active" : ""}`}></span>
                                                    <span className={`t-step-connector ${step >= 3 ? "active" : ""}`}></span>
                                                    <span className={`t-step-dot ${step >= 3 ? "active" : ""}`}></span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span style={{ fontSize: "12px", whiteSpace: "nowrap" }}>
                                                {formatDate(t.created_at)}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: "center" }}>
                                            <button
                                                type="button"
                                                className="t-btn-view-action"
                                                onClick={() => setSelectedTicket(t)}
                                                title={
                                                    t.status === "Closed"
                                                        ? "View Closed Ticket (Read-Only)"
                                                        : "View Live Status & Responses"
                                                }
                                            >
                                                <FiEye />
                                                <span>View Status</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {/* TICKET DETAILS & STATUS TRACKER MODAL */}
            {selectedTicket && (
                <div className="t-modal-overlay">
                    <div className="t-modal-box">
                        <div className="t-modal-header">
                            <div>
                                <h3>Ticket Status: {selectedTicket.id}</h3>
                                <div style={{ display: "flex", gap: "8px", marginTop: "6px", alignItems: "center" }}>
                                    <span className="t-dept-badge">{DEPT_NAMES[selectedTicket.target_department] || selectedTicket.target_department}</span>
                                    <span className={`t-priority-badge ${(selectedTicket.priority || "Medium").toLowerCase()}`}>
                                        Priority: {selectedTicket.priority}
                                    </span>
                                    <span className={`t-status-pill ${(selectedTicket.status || "Open").toLowerCase().replace(/\s+/g, "-")}`}>
                                        Status: {selectedTicket.status}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="t-modal-close-btn"
                                onClick={() => setSelectedTicket(null)}
                                title="Close"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="t-modal-body">
                            {/* VISUAL STATUS STEPPER */}
                            <div className="t-lifecycle-stepper">
                                <div className={`t-lifecycle-node ${getStatusStep(selectedTicket.status) >= 1 ? "completed" : ""}`}>
                                    <div className="t-lifecycle-circle">
                                        <FiCheck size={14} />
                                    </div>
                                    <span className="t-lifecycle-title">1. Ticket Raised</span>
                                    <span className="t-lifecycle-date">{formatDate(selectedTicket.created_at)}</span>
                                </div>

                                <div className={`t-lifecycle-line ${getStatusStep(selectedTicket.status) >= 2 ? "completed" : ""}`}></div>

                                <div className={`t-lifecycle-node ${getStatusStep(selectedTicket.status) >= 2 ? (getStatusStep(selectedTicket.status) === 2 ? "in-progress" : "completed") : ""}`}>
                                    <div className="t-lifecycle-circle">
                                        {getStatusStep(selectedTicket.status) > 2 ? <FiCheck size={14} /> : <FiClock size={14} />}
                                    </div>
                                    <span className="t-lifecycle-title">2. Under Review</span>
                                    <span className="t-lifecycle-date">
                                        {getStatusStep(selectedTicket.status) >= 2 ? "Assigned to department" : "Pending action"}
                                    </span>
                                </div>

                                <div className={`t-lifecycle-line ${getStatusStep(selectedTicket.status) >= 3 ? "completed" : ""}`}></div>

                                <div className={`t-lifecycle-node ${getStatusStep(selectedTicket.status) >= 3 ? "completed" : ""}`}>
                                    <div className="t-lifecycle-circle">
                                        <FiCheckCircle size={14} />
                                    </div>
                                    <span className="t-lifecycle-title">3. Closed</span>
                                    <span className="t-lifecycle-date">
                                        {(selectedTicket.closed_at || selectedTicket.resolved_at)
                                            ? formatDate(selectedTicket.closed_at || selectedTicket.resolved_at)
                                            : "Awaiting closure"}
                                    </span>
                                </div>
                            </div>

                            {/* RESOLUTION REMARKS BOX */}
                            {selectedTicket.status === "In Progress" ? (
                                <div className="t-inprogress-feedback-card">
                                    <div className="t-resolution-feedback-title">
                                        <FiClock color="#064E3B" size={16} />
                                        <strong>Under Review</strong>
                                    </div>
                                    <p className="t-resolution-feedback-body">
                                        This ticket is currently being reviewed by the <strong>{DEPT_NAMES[selectedTicket.target_department] || selectedTicket.target_department}</strong> department. Updates and resolution remarks will appear here.
                                    </p>
                                    {selectedTicket.resolution_notes &&
                                        selectedTicket.resolution_notes.trim() !== "Closed by employee." && (
                                            <span className="t-resolution-feedback-date">
                                                Latest Note: {selectedTicket.resolution_notes}
                                            </span>
                                        )}
                                </div>
                            ) : selectedTicket.resolution_notes ? (
                                <div className="t-resolution-feedback-card">
                                    <div className="t-resolution-feedback-title">
                                        <FiCheckCircle color="#064E3B" size={16} />
                                        <strong>Department Response & Closure Remarks</strong>
                                    </div>
                                    <p className="t-resolution-feedback-body">
                                        {selectedTicket.resolution_notes}
                                    </p>
                                    {(selectedTicket.closed_at || selectedTicket.resolved_at) && (
                                        <span className="t-resolution-feedback-date">
                                            Closed on: {formatDate(selectedTicket.closed_at || selectedTicket.resolved_at)}
                                            {selectedTicket.closed_by ? ` • Closed by: ${selectedTicket.closed_by}` : ""}
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <div className="t-pending-feedback-card">
                                    <FiInfo size={16} color="#064E3B" style={{ flexShrink: 0 }} />
                                    <span>
                                        This ticket is queued for inspection with the <strong>{DEPT_NAMES[selectedTicket.target_department] || selectedTicket.target_department}</strong> department. Updates and official resolution remarks will appear here.
                                    </span>
                                </div>
                            )}

                            {/* QUERY SUBJECT & DESCRIPTION */}
                            <div className="t-modal-desc-box">
                                <h4>Query Subject</h4>
                                <p className="t-modal-desc-subject">{selectedTicket.subject}</p>
                                <h4>Query Description</h4>
                                <p>{selectedTicket.description}</p>
                            </div>

                            {/* ATTACHMENT */}
                            {selectedTicket.attachment_name && (() => {
                                const fileUrl = getAttachmentUrl(selectedTicket);
                                return fileUrl ? (
                                    <a
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="t-attachment-link"
                                        title="Click to open attachment in new tab"
                                    >
                                        <div className="t-attachment-info">
                                            <FiPaperclip size={15} style={{ flexShrink: 0 }} />
                                            <span className="t-attachment-text">
                                                Attachment: <strong>{selectedTicket.attachment_name}</strong>
                                            </span>
                                        </div>
                                        <div className="t-attachment-action">
                                            <span>Open</span>
                                            <FiExternalLink size={13} />
                                        </div>
                                    </a>
                                ) : (
                                    <div className="t-attachment-static">
                                        <FiPaperclip />
                                        <span>
                                            Attachment: {selectedTicket.attachment_name}
                                        </span>
                                    </div>
                                );
                            })()}

                            {/* METADATA GRID */}
                            <div className="t-modal-meta-grid">
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Employee</span>
                                    <span className="t-meta-value">{selectedTicket.emp_name} ({selectedTicket.emp_id})</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Category</span>
                                    <span className="t-meta-value">{selectedTicket.category}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Target Dept</span>
                                    <span className="t-meta-value">{DEPT_NAMES[selectedTicket.target_department] || selectedTicket.target_department}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Date Submitted</span>
                                    <span className="t-meta-value">{formatDate(selectedTicket.created_at)}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Closed On</span>
                                    <span className="t-meta-value">
                                        {(selectedTicket.closed_at || selectedTicket.resolved_at)
                                            ? formatDate(selectedTicket.closed_at || selectedTicket.resolved_at)
                                            : "Pending"}
                                    </span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Closed By</span>
                                    <span className="t-meta-value">{selectedTicket.closed_by || "-"}</span>
                                </div>
                            </div>

                            {/* CLOSE TICKET ACTION IF APPLICABLE */}
                            {selectedTicket.status === "Closed" ? (
                                <div className="t-modal-closed-locked">
                                    <FiLock size={14} />
                                    <span>This ticket is closed (read-only) and cannot be edited or reopened.</span>
                                </div>
                            ) : (
                                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "6px" }}>
                                    <button
                                        type="button"
                                        className="ticket-btn-primary"
                                        onClick={() => handleConfirmClose(selectedTicket.id)}
                                        disabled={closingTicket}
                                        style={{ fontSize: "12px", padding: "6px 14px" }}
                                    >
                                        <FiCheckCircle />
                                        <span>{selectedTicket.status === "Resolved" ? "Confirm Resolution & Close Ticket" : "Close Ticket (Issue Solved)"}</span>
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="t-modal-footer">
                            <button
                                type="button"
                                className="ticket-btn-secondary"
                                onClick={() => setSelectedTicket(null)}
                            >
                                Close Window
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyTickets;

