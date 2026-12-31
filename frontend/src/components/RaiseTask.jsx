import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FiSend, FiPaperclip, FiCheckCircle, FiAlertCircle, FiX } from "react-icons/fi";
import "../CSS/Tasks.css";
import { API_BASE_URL } from "../config/api";

const TASKS_API = `${API_BASE_URL}/tasks/`;
const EMPLOYEES_API = `${API_BASE_URL}/employees/`;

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

const RaiseTask = ({ loggedInUser }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const empDept = loggedInUser?.emp_department || "General";

    const [employees, setEmployees] = useState([]);
    const [assignedToId, setAssignedToId] = useState("");
    const [title, setTitle] = useState("");
    const [priority, setPriority] = useState("Medium");
    const [dueDate, setDueDate] = useState("");
    const [description, setDescription] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [attachedFileName, setAttachedFileName] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successTask, setSuccessTask] = useState(null);

    useEffect(() => {
        axios
            .get(EMPLOYEES_API)
            .then((res) => setEmployees(Array.isArray(res.data) ? res.data : []))
            .catch((err) => console.error("Failed to fetch employees:", err));
    }, []);

    useEffect(() => {
        if (!successTask) return;
        const timer = setTimeout(() => setSuccessTask(null), 5000);
        return () => clearTimeout(timer);
    }, [successTask]);

    // Anyone in the same team (no rank restriction, strictly same department)
    const sameTeamMembers = useMemo(() => {
        return employees.filter((emp) => {
            if (emp.is_active === false) return false;
            if ((emp.emp_id || "").toLowerCase() === empId.toLowerCase()) return false;
            if (!empDept || empDept.toLowerCase() === "general") return true;
            return isDepartmentMatch(emp.emp_department, empDept);
        });
    }, [employees, empDept, empId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessTask(null);

        if (!assignedToId) {
            setErrorMsg("Please select a team member to assign this task.");
            return;
        }
        if (!title.trim()) {
            setErrorMsg("Please enter a task title.");
            return;
        }
        if (!description.trim()) {
            setErrorMsg("Please provide task details.");
            return;
        }

        const targetEmp = sameTeamMembers.find((m) => m.emp_id === assignedToId);
        const targetName = targetEmp ? `${targetEmp.emp_firstname} ${targetEmp.emp_lastname}`.trim() : assignedToId;

        setSubmitting(true);
        try {
            let payload;
            let headers = {};

            if (attachedFile instanceof File) {
                payload = new FormData();
                payload.append("department", empDept);
                payload.append("assigned_by_id", empId);
                payload.append("assigned_by_name", empName);
                payload.append("assigned_to_id", assignedToId);
                payload.append("assigned_to_name", targetName);
                payload.append("priority", priority);
                if (dueDate) payload.append("due_date", dueDate);
                payload.append("title", title.trim());
                payload.append("description", description.trim());
                payload.append("attachment", attachedFile);
                payload.append("attachment_name", attachedFileName || attachedFile.name);
                headers["Content-Type"] = "multipart/form-data";
            } else {
                payload = {
                    department: empDept,
                    assigned_by_id: empId,
                    assigned_by_name: empName,
                    assigned_to_id: assignedToId,
                    assigned_to_name: targetName,
                    priority,
                    due_date: dueDate || null,
                    title: title.trim(),
                    description: description.trim(),
                };
            }

            const res = await axios.post(TASKS_API, payload, { headers });
            setSuccessTask(res.data);
            setAssignedToId("");
            setTitle("");
            setPriority("Medium");
            setDueDate("");
            setDescription("");
            setAttachedFile(null);
            setAttachedFileName("");
        } catch (err) {
            console.error("Failed to create task:", err);
            setErrorMsg(err.response?.data?.error || "Failed to assign task. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="tsk-raise-container">
            <div className="tsk-header">
                <div className="tsk-title-group">
                    <h2>Raise Task ({empDept} Team)</h2>
                    <p>Assign a task to any member within your {empDept} team.</p>
                </div>
            </div>

            <div className="tsk-form-card">
                <div className="tsk-emp-banner">
                    <div className="tsk-emp-item">
                        <span>Assigned By</span>
                        <strong>{empName}</strong>
                    </div>
                    <div className="tsk-emp-item">
                        <span>Employee ID</span>
                        <strong>{empId}</strong>
                    </div>
                    <div className="tsk-emp-item">
                        <span>Team / Department</span>
                        <strong>{empDept}</strong>
                    </div>
                    <div className="tsk-emp-item">
                        <span>Scope</span>
                        <strong>Same Team Only</strong>
                    </div>
                </div>

                {errorMsg && (
                    <div className="tsk-banner error">
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <FiAlertCircle /> {errorMsg}
                        </span>
                        <button type="button" className="tsk-modal-close" onClick={() => setErrorMsg("")}>
                            <FiX size={16} />
                        </button>
                    </div>
                )}

                {successTask && (
                    <div className="tsk-banner success">
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <FiCheckCircle /> Task {successTask.id} assigned to {successTask.assigned_to_name}!
                        </span>
                        <button type="button" className="tsk-modal-close" onClick={() => setSuccessTask(null)}>
                            <FiX size={16} />
                        </button>
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div className="tsk-form-grid">
                        <div className="tsk-field">
                            <label>
                                Assign To ({empDept} Team) <span className="req">*</span>
                            </label>
                            <select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
                                <option value="">
                                    {sameTeamMembers.length === 0
                                        ? `No other members in ${empDept} team`
                                        : `Select ${empDept} teammate`}
                                </option>
                                {sameTeamMembers.map((m) => (
                                    <option key={m.emp_id} value={m.emp_id}>
                                        {m.emp_firstname} {m.emp_lastname} ({m.emp_id}) — {m.emp_designation}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="tsk-field">
                            <label>Due Date</label>
                            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                        </div>

                        <div className="tsk-field full">
                            <label>
                                Task Title <span className="req">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Prepare monthly audit sheet..."
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>

                        <div className="tsk-field full">
                            <label>Priority</label>
                            <div className="tsk-priority-group">
                                {["Low", "Medium", "High", "Urgent"].map((p) => (
                                    <button
                                        key={p}
                                        type="button"
                                        className={`tsk-priority-btn ${priority === p ? "active" : ""}`}
                                        onClick={() => setPriority(p)}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="tsk-field full">
                            <label>
                                Task Description <span className="req">*</span>
                            </label>
                            <textarea
                                rows={4}
                                placeholder="Describe what needs to be done..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>

                        <div className="tsk-field full">
                            <label>Attachment (Optional)</label>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                <label className="tsk-btn-secondary" style={{ cursor: "pointer" }}>
                                    <FiPaperclip /> Attach File
                                    <input
                                        type="file"
                                        style={{ display: "none" }}
                                        onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) {
                                                setAttachedFile(f);
                                                setAttachedFileName(f.name);
                                            }
                                        }}
                                    />
                                </label>
                                {attachedFileName && (
                                    <span className="tsk-dept-badge" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                        {attachedFileName}
                                        <FiX
                                            size={13}
                                            style={{ cursor: "pointer" }}
                                            onClick={() => {
                                                setAttachedFile(null);
                                                setAttachedFileName("");
                                            }}
                                        />
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", paddingTop: "8px" }}>
                        <button
                            type="button"
                            className="tsk-btn-secondary"
                            onClick={() => {
                                setAssignedToId("");
                                setTitle("");
                                setPriority("Medium");
                                setDueDate("");
                                setDescription("");
                                setAttachedFile(null);
                                setAttachedFileName("");
                                setErrorMsg("");
                            }}
                        >
                            Reset
                        </button>
                        <button type="submit" className="tsk-btn-primary" disabled={submitting}>
                            <FiSend /> {submitting ? "Assigning..." : "Assign Task"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RaiseTask;
