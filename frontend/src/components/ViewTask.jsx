import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiInbox,
    FiClock,
    FiCheckCircle,
    FiEye,
    FiX,
    FiLock,
    FiPaperclip,
    FiExternalLink,
    FiFilter,
} from "react-icons/fi";
import "../CSS/Tasks.css";
import { API_BASE_URL } from "../config/api";

const TASKS_API = `${API_BASE_URL}/tasks/`;

const ViewTask = ({ loggedInUser }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const empDept = loggedInUser?.emp_department || "General";

    const [tasks, setTasks] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [selectedTask, setSelectedTask] = useState(null);
    const [completionNote, setCompletionNote] = useState("");
    const [updating, setUpdating] = useState(false);

    const loadTasks = async () => {
        try {
            const res = await axios.get(`${TASKS_API}?assigned_to_id=${encodeURIComponent(empId)}`, {
                headers: { "Cache-Control": "no-cache" },
            });
            setTasks(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Failed to fetch assigned tasks:", err);
        }
    };

    useEffect(() => {
        loadTasks();
    }, [empId]);

    const filteredTasks = useMemo(() => {
        return tasks.filter((t) => {
            if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
            if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
            if (searchTerm.trim()) {
                const q = searchTerm.toLowerCase();
                return (
                    (t.id || "").toLowerCase().includes(q) ||
                    (t.title || "").toLowerCase().includes(q) ||
                    (t.assigned_by_name || "").toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [tasks, statusFilter, priorityFilter, searchTerm]);

    const totalCount = tasks.length;
    const openCount = tasks.filter((t) => t.status === "Open").length;
    const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
    const closedCount = tasks.filter((t) => t.status === "Closed").length;

    const handleStatusUpdate = async (newStatus) => {
        if (!selectedTask || selectedTask.status === "Closed") return;
        setUpdating(true);
        try {
            const identifier = selectedTask.pk_id || selectedTask.task_id || selectedTask.id;
            const payload = { status: newStatus };
            if (completionNote.trim()) payload.completion_notes = completionNote.trim();
            if (newStatus === "Closed") payload.closed_by = `${empName} (${empId})`;

            const res = await axios.patch(`${TASKS_API}${identifier}/`, payload);
            setSelectedTask(res.data);
            setCompletionNote("");
            await loadTasks();
        } catch (err) {
            console.error("Failed to update task status:", err);
        } finally {
            setUpdating(false);
        }
    };

    const getAttachmentUrl = (t) => {
        const raw = t?.attachment_url || t?.attachment;
        if (!raw || typeof raw !== "string") return null;
        if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
        return `${API_BASE_URL}${raw.startsWith("/") ? "" : "/"}${raw}`;
    };

    const formatDate = (isoStr) => {
        if (!isoStr) return "-";
        try {
            return new Date(isoStr).toLocaleDateString("en-GB", {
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
        <div className="tsk-container">
            <div className="tsk-header">
                <div className="tsk-title-group">
                    <h2>View Task ({empDept} Team)</h2>
                    <p>Tasks assigned to you by teammates in the {empDept} department.</p>
                </div>

                <div className="tsk-actions">
                    <div className="tsk-search-bar">
                        <FiSearch color="#064E3B" />
                        <input
                            type="text"
                            placeholder="Search task ID, title, assigner..."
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
                    <button type="button" className="tsk-btn-secondary" onClick={loadTasks}>
                        <FiRefreshCw /> Refresh
                    </button>
                </div>
            </div>

            <div className="tsk-stats-grid">
                <div className={`tsk-stat-card ${statusFilter === "ALL" ? "active" : ""}`} onClick={() => setStatusFilter("ALL")}>
                    <div className="tsk-stat-icon"><FiInbox /></div>
                    <div>
                        <span className="tsk-stat-num">{totalCount}</span>
                        <span className="tsk-stat-label">Assigned to Me</span>
                    </div>
                </div>
                <div className={`tsk-stat-card ${statusFilter === "Open" ? "active" : ""}`} onClick={() => setStatusFilter("Open")}>
                    <div className="tsk-stat-icon"><FiClock /></div>
                    <div>
                        <span className="tsk-stat-num">{openCount}</span>
                        <span className="tsk-stat-label">Open</span>
                    </div>
                </div>
                <div className={`tsk-stat-card ${statusFilter === "In Progress" ? "active" : ""}`} onClick={() => setStatusFilter("In Progress")}>
                    <div className="tsk-stat-icon"><FiRefreshCw /></div>
                    <div>
                        <span className="tsk-stat-num">{inProgressCount}</span>
                        <span className="tsk-stat-label">In Progress</span>
                    </div>
                </div>
                <div className={`tsk-stat-card ${statusFilter === "Closed" ? "active" : ""}`} onClick={() => setStatusFilter("Closed")}>
                    <div className="tsk-stat-icon"><FiCheckCircle /></div>
                    <div>
                        <span className="tsk-stat-num">{closedCount}</span>
                        <span className="tsk-stat-label">Closed</span>
                    </div>
                </div>
            </div>

            <div className="tsk-filter-bar">
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiFilter /> Filters:
                </span>
                <select className="tsk-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="ALL">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Closed">Closed</option>
                </select>
                <select className="tsk-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                    <option value="ALL">All Priorities</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                </select>
                <span style={{ marginLeft: "auto", fontSize: "12px", fontWeight: "700", color: "#064E3B" }}>
                    Showing {filteredTasks.length} of {totalCount} tasks
                </span>
            </div>

            <div className="tsk-table-card">
                {filteredTasks.length === 0 ? (
                    <div className="tsk-empty">No tasks assigned to you match the current filters.</div>
                ) : (
                    <table className="tsk-table">
                        <thead>
                            <tr>
                                <th>Task ID</th>
                                <th>Title</th>
                                <th>Assigned By</th>
                                <th>Due Date</th>
                                <th>Priority</th>
                                <th>Status</th>
                                <th>Created On</th>
                                <th style={{ textAlign: "center" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTasks.map((t) => (
                                <tr key={t.id}>
                                    <td><span className="tsk-id-badge">{t.id}</span></td>
                                    <td><strong>{t.title}</strong></td>
                                    <td>
                                        <strong>{t.assigned_by_name}</strong>
                                        <div style={{ fontSize: "10.5px", opacity: 0.78 }}>{t.assigned_by_id}</div>
                                    </td>
                                    <td>{t.due_date || "-"}</td>
                                    <td><span className={`tsk-pill ${(t.priority || "Medium").toLowerCase()}`}>{t.priority}</span></td>
                                    <td><span className={`tsk-pill ${(t.status || "Open").toLowerCase().replace(/\s+/g, "-")}`}>{t.status}</span></td>
                                    <td>{formatDate(t.created_at)}</td>
                                    <td style={{ textAlign: "center" }}>
                                        <button type="button" className="tsk-view-btn" onClick={() => setSelectedTask(t)}>
                                            <FiEye /> View
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {selectedTask && (
                <div className="tsk-modal-overlay">
                    <div className="tsk-modal-box">
                        <div className="tsk-modal-header">
                            <div>
                                <h3>Task: {selectedTask.id}</h3>
                                <div style={{ display: "flex", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
                                    <span className="tsk-dept-badge">{selectedTask.department} Team</span>
                                    <span className={`tsk-pill ${(selectedTask.priority || "Medium").toLowerCase()}`}>
                                        Priority: {selectedTask.priority}
                                    </span>
                                    <span className={`tsk-pill ${(selectedTask.status || "Open").toLowerCase().replace(/\s+/g, "-")}`}>
                                        Status: {selectedTask.status}
                                    </span>
                                </div>
                            </div>
                            <button type="button" className="tsk-modal-close" onClick={() => setSelectedTask(null)}>
                                <FiX />
                            </button>
                        </div>

                        <div className="tsk-modal-body">
                            <div className="tsk-meta-grid">
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Assigned By</span>
                                    <span className="tsk-meta-val">{selectedTask.assigned_by_name} ({selectedTask.assigned_by_id})</span>
                                </div>
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Assigned To</span>
                                    <span className="tsk-meta-val">{selectedTask.assigned_to_name} ({selectedTask.assigned_to_id})</span>
                                </div>
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Due Date</span>
                                    <span className="tsk-meta-val">{selectedTask.due_date || "-"}</span>
                                </div>
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Created On</span>
                                    <span className="tsk-meta-val">{formatDate(selectedTask.created_at)}</span>
                                </div>
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Closed On</span>
                                    <span className="tsk-meta-val">{formatDate(selectedTask.closed_at)}</span>
                                </div>
                                <div className="tsk-meta-item">
                                    <span className="tsk-meta-label">Closed By</span>
                                    <span className="tsk-meta-val">{selectedTask.closed_by || "-"}</span>
                                </div>
                            </div>

                            <div className="tsk-desc-box">
                                <h4>Task Title</h4>
                                <p style={{ fontWeight: "700", marginBottom: "8px" }}>{selectedTask.title}</p>
                                <h4>Description</h4>
                                <p>{selectedTask.description}</p>
                            </div>

                            {getAttachmentUrl(selectedTask) && (
                                <a
                                    href={getAttachmentUrl(selectedTask)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="tsk-dept-badge"
                                    style={{ display: "inline-flex", alignItems: "center", gap: "6px", width: "fit-content", textDecoration: "none" }}
                                >
                                    <FiPaperclip /> {selectedTask.attachment_name || "Attachment"} <FiExternalLink size={12} />
                                </a>
                            )}

                            {selectedTask.completion_notes && (
                                <div className="tsk-desc-box">
                                    <h4>Completion Notes</h4>
                                    <p>{selectedTask.completion_notes}</p>
                                </div>
                            )}

                            {selectedTask.status === "Closed" ? (
                                <div className="tsk-closed-locked">
                                    <FiLock size={14} />
                                    <span>This task is closed (read-only) and cannot be edited or reopened.</span>
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    <input
                                        type="text"
                                        placeholder="Add progress / completion note..."
                                        value={completionNote}
                                        onChange={(e) => setCompletionNote(e.target.value)}
                                        style={{
                                            padding: "8px 12px",
                                            borderRadius: "8px",
                                            border: "1.5px solid #064E3B",
                                            background: "#ecfdf5",
                                            color: "#064E3B",
                                            fontSize: "12.5px",
                                            outline: "none",
                                        }}
                                    />
                                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                        <button
                                            type="button"
                                            className="tsk-btn-secondary"
                                            disabled={updating || selectedTask.status === "In Progress"}
                                            onClick={() => handleStatusUpdate("In Progress")}
                                        >
                                            Mark In Progress
                                        </button>
                                        <button
                                            type="button"
                                            className="tsk-btn-primary"
                                            disabled={updating}
                                            onClick={() => handleStatusUpdate("Closed")}
                                        >
                                            <FiCheckCircle /> Close Task
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="tsk-modal-footer">
                            <button type="button" className="tsk-btn-primary" onClick={() => setSelectedTask(null)}>
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ViewTask;
