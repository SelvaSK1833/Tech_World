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
    FiFileText,
    FiPaperclip,
    FiExternalLink,
    FiDownload,
    FiLock,
} from "react-icons/fi";
import "../CSS/ViewTickets.css";
import { API_BASE_URL } from "../config/api";

const TICKETS_API = `${API_BASE_URL}/tickets/`;

const ViewTickets = ({ loggedInUser, onRaiseNewTicket }) => {
    const [tickets, setTickets] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [raisedDeptFilter, setRaisedDeptFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");

    // Modal view
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [resolutionNote, setResolutionNote] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const loadTickets = async () => {
        try {
            const res = await axios.get(TICKETS_API, {
                headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
            });
            setTickets(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Failed to load tickets:", err);
        }
    };

    useEffect(() => {
        loadTickets();
    }, []);

    // Detect the logged-in employee's department
    const userDepartment = (() => {
        if (!loggedInUser) return null;
        const d = (loggedInUser.emp_department || "").trim();
        if (d) return d;
        const des = (loggedInUser.emp_designation || "").toLowerCase();
        if (des.includes("admin")) return "Admin";
        if (des.includes("hr")) return "HR";
        if (des.includes("it")) return "IT";
        if (des.includes("developer") || des.includes("dev")) return "Developer";
        if (des.includes("tester") || des.includes("qa")) return "Tester";
        return null;
    })();

    const isDepartmentMatch = (targetDept, userDept) => {
        if (!targetDept || !userDept) return false;
        const t = targetDept.trim().toLowerCase();
        const u = userDept.trim().toLowerCase();
        if (t === u) return true;
        if (t.includes("admin") && u.includes("admin")) return true;
        if ((t.includes("hr") || t.includes("human")) && (u.includes("hr") || u.includes("human"))) return true;
        if (t.includes("it") && u.includes("it")) return true;
        if (t.includes("dev") && u.includes("dev")) return true;
        if ((t.includes("test") || t.includes("qa")) && (u.includes("test") || u.includes("qa"))) return true;
        return false;
    };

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

    // Filter tickets strictly to this employee's department
    const departmentTickets = userDepartment
        ? tickets.filter((t) => isDepartmentMatch(t.target_department, userDepartment))
        : tickets;

    // Unique list of departments from which tickets were raised
    const raisedDepartments = Array.from(
        new Set(
            departmentTickets
                .map((t) => (t.emp_department || "General").trim())
                .filter(Boolean)
        )
    ).sort();

    // Filter tickets
    const filteredTickets = departmentTickets.filter((t) => {
        if (raisedDeptFilter !== "ALL") {
            const empDept = (t.emp_department || "General").trim().toLowerCase();
            if (empDept !== raisedDeptFilter.trim().toLowerCase()) return false;
        }
        if (statusFilter !== "ALL") {
            if (statusFilter === "Closed") {
                if (t.status !== "Closed" && t.status !== "Resolved") return false;
            } else if (t.status !== statusFilter) {
                return false;
            }
        }
        if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;

        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase();
            const id = (t.id || "").toLowerCase();
            const subj = (t.subject || "").toLowerCase();
            const dept = (t.emp_department || "").toLowerCase();
            const targetDept = (t.target_department || "").toLowerCase();
            const cat = (t.category || "").toLowerCase();
            const emp = (t.emp_name || "").toLowerCase();
            const empId = (t.emp_id || "").toLowerCase();
            return (
                id.includes(q) ||
                subj.includes(q) ||
                dept.includes(q) ||
                targetDept.includes(q) ||
                cat.includes(q) ||
                emp.includes(q) ||
                empId.includes(q)
            );
        }
        return true;
    });

    // Counts for stats specifically for this department
    const totalCount = departmentTickets.length;
    const openCount = departmentTickets.filter((t) => t.status === "Open").length;
    const inProgressCount = departmentTickets.filter((t) => t.status === "In Progress").length;
    const resolvedCount = departmentTickets.filter((t) => t.status === "Resolved" || t.status === "Closed").length;

    const resetFilters = () => {
        setSearchTerm("");
        setRaisedDeptFilter("ALL");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
    };

    const handleStatusUpdate = async (newStatus) => {
        if (!selectedTicket || selectedTicket.status === "Closed") return;
        setUpdatingStatus(true);
        try {
            // Determine identifier: primary key integer (pk_id) or ticket code (ticket_id / id)
            const identifier = selectedTicket.pk_id || selectedTicket.ticket_id || selectedTicket.id;

            const closedByLabel = loggedInUser
                ? `${loggedInUser.emp_fullname || loggedInUser.emp_firstname || "Employee"}${loggedInUser.emp_id ? ` (${loggedInUser.emp_id})` : ""}`
                : "Staff";

            const payload = {
                status: newStatus,
            };
            if (resolutionNote && resolutionNote.trim()) {
                payload.resolution_notes = resolutionNote.trim();
            }
            if (newStatus === "Closed") {
                payload.closed_by = closedByLabel;
            }

            // Direct PATCH request to Django backend
            const patchRes = await axios.patch(`${TICKETS_API}${identifier}/`, payload);
            const updated = patchRes.data;

            // Immediately reflect updated status in both parent table and active modal
            setTickets((prev) =>
                prev.map((t) => (t.id === updated.id || t.ticket_id === updated.ticket_id || t.pk_id === updated.pk_id ? updated : t))
            );
            setSelectedTicket(updated);
            setResolutionNote("");

            // Re-fetch tickets list from backend to guarantee complete database consistency
            const freshRes = await axios.get(TICKETS_API, {
                headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
            });
            if (Array.isArray(freshRes.data)) {
                setTickets(freshRes.data);
            }
        } catch (err) {
            console.error("Error updating ticket status:", err);
            // Fallback: try PUT without FileField string if PATCH is rejected
            try {
                const identifier = selectedTicket.pk_id || selectedTicket.ticket_id || selectedTicket.id;
                const closedByLabel = loggedInUser
                    ? `${loggedInUser.emp_fullname || loggedInUser.emp_firstname || "Employee"}${loggedInUser.emp_id ? ` (${loggedInUser.emp_id})` : ""}`
                    : "Staff";
                const { attachment, ...safeTicketFields } = selectedTicket;
                const putPayload = {
                    ...safeTicketFields,
                    status: newStatus,
                    ...(resolutionNote && resolutionNote.trim() ? { resolution_notes: resolutionNote.trim() } : {}),
                    ...(newStatus === "Closed" ? { closed_by: closedByLabel } : {}),
                };
                const putRes = await axios.put(`${TICKETS_API}${identifier}/`, putPayload);
                const updated = putRes.data;
                setTickets((prev) =>
                    prev.map((t) => (t.id === updated.id || t.ticket_id === updated.ticket_id ? updated : t))
                );
                setSelectedTicket(updated);
                setResolutionNote("");
            } catch (putErr) {
                console.error("PUT fallback error:", putErr);
            }
        } finally {
            setUpdatingStatus(false);
        }
    };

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

    return (
        <div className="tickets-container">
            {/* TOP HEADER */}
            <div className="tickets-header">
                <div className="tickets-title-group">
                    <h2>{userDepartment ? `${userDepartment} Department Tickets` : "Department Support Tickets"}</h2>
                    <p>
                        {userDepartment
                            && `Review, manage, and resolve tickets raised to the ${userDepartment} team.`}
                    </p>
                </div>

                <div className="tickets-actions">
                    <div className="tickets-search-bar">
                        <FiSearch color="#064E3B" />
                        <input
                            type="text"
                            placeholder="Search ticket ID, subject, dept..."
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
                        onClick={loadTickets}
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
                        <span className="ticket-stat-label">Total Tickets</span>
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
                        <span className="ticket-stat-label">Open Tickets</span>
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

            {/* FILTER BAR */}
            <div className="tickets-filter-bar">
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiFilter /> Filters:
                </span>

                <select
                    className="ticket-select-filter"
                    value={raisedDeptFilter}
                    onChange={(e) => setRaisedDeptFilter(e.target.value)}
                >
                    <option value="ALL">All Raised Depts</option>
                    {raisedDepartments.map((dept) => (
                        <option key={dept} value={dept}>
                            {dept}
                        </option>
                    ))}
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

                {(searchTerm || raisedDeptFilter !== "ALL" || statusFilter !== "ALL" || priorityFilter !== "ALL") && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        style={{
                            background: "#fee2e2",
                            color: "#b91c1c",
                            border: "1px solid #f87171",
                            padding: "5px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                        }}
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
                        <FiAlertCircle size={36} color="#064E3B" style={{ marginBottom: "12px", opacity: 0.8 }} />
                        <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "700" }}>No Tickets Found</h4>
                        <p style={{ margin: "0", fontSize: "13px", opacity: 0.85 }}>
                            {totalCount === 0
                                ? `No queries have been raised to the ${userDepartment || ""} department yet.`
                                : "No queries match the selected filters or search terms."}
                        </p>
                    </div>
                ) : (
                    <table className="tickets-table">
                        <thead>
                            <tr>
                                <th>Ticket ID</th>
                                <th>Raised Dept</th>
                                <th>Category</th>
                                <th>Subject</th>
                                <th>Raised By</th>
                                <th>Priority</th>
                                <th>Status</th>
                                <th>Date Raised</th>
                                <th style={{ textAlign: "center" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTickets.map((t) => (
                                <tr key={t.id}>
                                    <td>
                                        <span className="t-id-badge">{t.id}</span>
                                    </td>
                                    <td>
                                        <span className="t-dept-badge">{t.emp_department || "General"}</span>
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
                                            }}
                                            title={t.subject}
                                        >
                                            {t.subject}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: "flex", flexDirection: "column" }}>
                                            <span style={{ fontWeight: "700", fontSize: "12px" }}>{t.emp_name}</span>
                                            <span style={{ fontSize: "10px", opacity: 0.8 }}>{t.emp_id}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`t-priority-badge ${t.priority.toLowerCase()}`}>
                                            {t.priority}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`t-status-pill ${t.status.toLowerCase().replace(/\s+/g, "-")}`}>
                                            {(t.status === "Resolved" || t.status === "Closed") && <FiCheckCircle size={11} />}
                                            {t.status === "In Progress" && <FiRefreshCw size={11} />}
                                            {t.status === "Open" && <FiClock size={11} />}
                                            <span>{t.status}</span>
                                        </span>
                                    </td>
                                    <td>
                                        <span style={{ fontSize: "12px" }}>{formatDate(t.created_at)}</span>
                                    </td>
                                    <td style={{ textAlign: "center" }}>
                                        <button
                                            type="button"
                                            className="t-btn-view-action"
                                            onClick={() => setSelectedTicket(t)}
                                            title={
                                                t.status === "Closed"
                                                    ? "View Closed Ticket (Read-Only)"
                                                    : "View Full Ticket Details"
                                            }
                                        >
                                            <FiEye />
                                            <span>View</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* TICKET DETAILS MODAL */}
            {selectedTicket && (
                <div className="t-modal-overlay">
                    <div className="t-modal-box">
                        <div className="t-modal-header">
                            <div>
                                <h3>Ticket Details: {selectedTicket.id}</h3>
                                <div style={{ display: "flex", gap: "8px", marginTop: "6px", alignItems: "center" }}>
                                    <span className="t-dept-badge">{selectedTicket.target_department} Department</span>
                                    <span className={`t-priority-badge ${selectedTicket.priority.toLowerCase()}`}>
                                        Priority: {selectedTicket.priority}
                                    </span>
                                    <span className={`t-status-pill ${selectedTicket.status.toLowerCase().replace(/\s+/g, "-")}`}>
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
                            {/* METADATA */}
                            <div className="t-modal-meta-grid">
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Raised By</span>
                                    <span className="t-meta-value">{selectedTicket.emp_name} ({selectedTicket.emp_id})</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Email</span>
                                    <span className="t-meta-value">{selectedTicket.emp_email || "N/A"}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Category</span>
                                    <span className="t-meta-value">{selectedTicket.category}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Submitted On</span>
                                    <span className="t-meta-value">{formatDate(selectedTicket.created_at)}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Employee Dept</span>
                                    <span className="t-meta-value">{selectedTicket.emp_department}</span>
                                </div>
                                <div className="t-meta-item">
                                    <span className="t-meta-label">Closed On</span>
                                    <span className="t-meta-value">{formatDate(selectedTicket.closed_at || selectedTicket.resolved_at)}</span>
                                </div>
                                <div className="t-meta-item t-meta-item-full">
                                    <span className="t-meta-label">Closed By</span>
                                    <span className="t-meta-value">{selectedTicket.closed_by || "-"}</span>
                                </div>
                            </div>

                            {/* SUBJECT & DESCRIPTION */}
                            <div className="t-modal-desc-box">
                                <h4>Query Subject</h4>
                                <p className="t-modal-desc-subject">{selectedTicket.subject}</p>
                                <h4>Description & Details</h4>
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
                                            <span className="t-attachment-text">Attachment: <strong>{selectedTicket.attachment_name}</strong></span>
                                        </div>
                                        <div className="t-attachment-action">
                                            <span>Open</span>
                                            <FiExternalLink size={13} />
                                        </div>
                                    </a>
                                ) : (
                                    <div className="t-attachment-static">
                                        <FiPaperclip size={14} />
                                        <span>Attachment: {selectedTicket.attachment_name}</span>
                                    </div>
                                );
                            })()}

                            {/* RESOLUTION NOTES (IF ANY) */}
                            {selectedTicket.resolution_notes && (
                                <div className="t-modal-resolution-notes">
                                    <strong>Resolution Notes:</strong>
                                    <span>{selectedTicket.resolution_notes}</span>
                                </div>
                            )}

                            {/* UPDATE STATUS ACTION */}
                            {selectedTicket.status === "Closed" ? (
                                <div className="t-modal-closed-locked">
                                    <FiLock size={14} />
                                    <span>This ticket is closed (read-only) and cannot be edited or reopened.</span>
                                </div>
                            ) : (
                                <div className="t-modal-status-update">
                                    <label className="t-modal-status-label">
                                        Add Resolution Note / Update Ticket Status:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Completed inspection, replaced adapter..."
                                        value={resolutionNote}
                                        onChange={(e) => setResolutionNote(e.target.value)}
                                        className="t-modal-status-input"
                                    />
                                    <div className="t-modal-status-btns">
                                        <button
                                            type="button"
                                            className="ticket-btn-secondary t-modal-btn-inprogress"
                                            onClick={() => handleStatusUpdate("In Progress")}
                                            disabled={updatingStatus || selectedTicket.status === "In Progress"}
                                        >
                                            Mark In Progress
                                        </button>
                                        <button
                                            type="button"
                                            className="ticket-btn-primary t-modal-btn-close"
                                            onClick={() => handleStatusUpdate("Closed")}
                                            disabled={updatingStatus}
                                        >
                                            <FiCheckCircle /> Close Ticket
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="t-modal-footer">
                            <button
                                type="button"
                                className="ticket-btn-primary"
                                onClick={() => setSelectedTicket(null)}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ViewTickets;

