import React, { useState, useEffect } from "react";
import axios from "axios";
import {
    FiSend,
    FiRefreshCw,
    FiCheckCircle,
    FiPaperclip,
    FiAlertCircle,
    FiUser,
    FiHelpCircle,
    FiClock,
} from "react-icons/fi";
import "../CSS/RaiseTicket.css";
import { API_BASE_URL } from "../config/api";

const TICKETS_API = `${API_BASE_URL}/tickets/`;

const DEPARTMENTS = [
    { id: "Admin", name: "Admin & Facilities" },
    { id: "HR", name: "Human Resources (HR)" },
    { id: "IT", name: "IT Support" },
    { id: "Developer", name: "Developer Team" },
    { id: "Tester", name: "Tester Team" },
];

const CATEGORIES_BY_DEPT = {
    IT: [
        "Hardware / Laptop Issue",
        "Software Installation / License",
        "Network / Wi-Fi / VPN",
        "Email / System Access Trouble",
        "Peripheral (Mouse / Monitor / Keyboard)",
        "General IT Query",
    ],
    HR: [
        "Leave & Attendance",
        "Payroll / Salary / Payslip",
        "PF / UAN / ESIC",
        "Tax / TDS / Form 16",
        "Workplace / Employee Grievance",
        "Expense / Travel Reimbursement",
        "Personal details changing / Verification",
        "Company Policy Clarification",
        "General HR Query",
    ],
    Admin: [
        "RFID Access Card / Office ID",
        "Seating / Desk / Ergonomics",
        "Stationery & Office Supplies",
        "Cafeteria / Parking / Facilities",
        "Office Maintenance / AC / Power",
        "Client / Vendor Invoicing",
        "General Admin Query",
    ],
    Developer: [
        "IDE / Development Tool Access",
        "GitHub / GitLab / Bitbucket Access",
        "Database Access Request",
        "API Integration Support",
        "Build / Deployment Issue",
        "Code Repository Permission",
        "Development Environment Setup",
        "General Developer Query",
    ],
    Tester: [
        "QA Environment Access",
        "Test Data Requirement",
        "Bug Reporting Tool Access",
        "Automation Tool Support",
        "Test Case Management",
        "UAT / Production Validation",
        "Defect Tracking Issue",
        "General Tester Query",
    ],
};

const RaiseTicket = ({ loggedInUser, onTicketCreated }) => {
    const defaultEmpName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const defaultEmpId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const defaultEmail = loggedInUser?.emp_official_email || loggedInUser?.email || "";
    const defaultDept = loggedInUser?.emp_department || "General";

    const [targetDept, setTargetDept] = useState("IT");
    const [category, setCategory] = useState(CATEGORIES_BY_DEPT["IT"][0]);
    const [priority, setPriority] = useState("Medium");
    const [subject, setSubject] = useState("");
    const [description, setDescription] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [attachedRawFile, setAttachedRawFile] = useState(null);

    const [submitting, setSubmitting] = useState(false);
    const [successData, setSuccessData] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);

    useEffect(() => {
        if (successData) {
            const timer = setTimeout(() => {
                setSuccessData(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [successData]);

    // Handle department switch to update category options
    const handleDeptChange = (deptId) => {
        setTargetDept(deptId);
        const categories = CATEGORIES_BY_DEPT[deptId] || ["General Query"];
        setCategory(categories[0]);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAttachedFile(file.name);
            setAttachedRawFile(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg(null);

        if (!subject.trim()) {
            setErrorMsg("Please enter a subject for your ticket.");
            return;
        }

        if (!description.trim()) {
            setErrorMsg("Please provide a detailed description of your query or issue.");
            return;
        }

        setSubmitting(true);

        try {
            let payload;
            let headers = {};

            if (attachedRawFile instanceof File) {
                payload = new FormData();
                payload.append("emp_id", defaultEmpId);
                payload.append("emp_name", defaultEmpName);
                payload.append("emp_email", defaultEmail);
                payload.append("emp_department", defaultDept);
                payload.append("target_department", targetDept);
                payload.append("category", category);
                payload.append("priority", priority);
                payload.append("subject", subject.trim());
                payload.append("description", description.trim());
                payload.append("attachment", attachedRawFile);
                payload.append("attachment_name", attachedFile || attachedRawFile.name);
                headers["Content-Type"] = "multipart/form-data";
            } else {
                payload = {
                    emp_id: defaultEmpId,
                    emp_name: defaultEmpName,
                    emp_email: defaultEmail,
                    emp_department: defaultDept,
                    target_department: targetDept,
                    category: category,
                    priority: priority,
                    subject: subject.trim(),
                    description: description.trim(),
                    attachment_name: attachedFile || null,
                };
            }

            const res = await axios.post(TICKETS_API, payload, { headers });
            const newTicket = res.data;

            setSuccessData(newTicket);
            // Reset fields
            setSubject("");
            setDescription("");
            setAttachedFile(null);
            setAttachedRawFile(null);
            setPriority("Medium");
        } catch (err) {
            console.error("Failed to raise ticket:", err);
            setErrorMsg("Failed to submit ticket. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleReset = () => {
        setSubject("");
        setDescription("");
        setAttachedFile(null);
        setAttachedRawFile(null);
        setPriority("Medium");
        setTargetDept("IT");
        setCategory(CATEGORIES_BY_DEPT["IT"][0]);
        setErrorMsg(null);
    };

    return (
        <div className="tickets-container">
            {/* TOP HEADER */}
            <div className="tickets-header">
                <div className="tickets-title-group">
                    <h2>Raise Support Ticket</h2>
                    <p>Submit your query or issue to the relevant department</p>
                </div>
            </div>

            {/* SUCCESS BANNER */}
            {successData && (
                <div className="ticket-banner-success">
                    <FiCheckCircle size={20} />
                    <div style={{ flex: 1 }}>
                        <span>
                            Ticket <strong>{successData.id}</strong> has been successfully raised to the{" "}
                            <strong>{successData.target_department}</strong> Department!
                        </span>
                    </div>
                </div>
            )}

            {errorMsg && (
                <div
                    style={{
                        padding: "10px 16px",
                        background: "#fee2e2",
                        color: "#b91c1c",
                        borderRadius: "8px",
                        marginBottom: "14px",
                        fontSize: "13px",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                    }}
                >
                    <FiAlertCircle />
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* FORM CARD */}
            <div className="raise-ticket-card">
                <form onSubmit={handleSubmit}>
                    {/* 1. EMPLOYEE DETAILS (AUTO-FILLED) */}
                    <div className="ticket-form-section">
                        <h3>
                            <FiUser /> 1. Employee Information (Raised By)
                        </h3>
                        <div className="ticket-employee-banner">
                            <div className="ticket-emp-item">
                                <span>Employee Name</span>
                                <strong>{defaultEmpName}</strong>
                            </div>
                            <div className="ticket-emp-item">
                                <span>Employee ID</span>
                                <strong>{defaultEmpId}</strong>
                            </div>
                            <div className="ticket-emp-item">
                                <span>Official Email</span>
                                <strong>{defaultEmail || "N/A"}</strong>
                            </div>
                            <div className="ticket-emp-item">
                                <span>My Department</span>
                                <strong>{defaultDept}</strong>
                            </div>
                        </div>
                    </div>

                    {/* 2. TICKET TARGET & CLASSIFICATION */}
                    <div className="ticket-form-section">
                        <h3>
                            <FiHelpCircle /> 2. Ticket Routing & Details
                        </h3>

                        <div className="ticket-form-grid">
                            {/* TARGET DEPARTMENT */}
                            <div className="ticket-field">
                                <label>
                                    Target Department <span className="req">*</span>
                                </label>
                                <select
                                    value={targetDept}
                                    onChange={(e) => handleDeptChange(e.target.value)}
                                    required
                                >
                                    {DEPARTMENTS.map((dept) => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* QUERY CATEGORY */}
                            <div className="ticket-field">
                                <label>
                                    Query / Issue Category <span className="req">*</span>
                                </label>
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    required
                                >
                                    {(CATEGORIES_BY_DEPT[targetDept] || ["General Query"]).map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* PRIORITY SELECTION */}
                            <div className="ticket-field full">
                                <label>Priority Level</label>
                                <div className="priority-pill-group">
                                    {["Low", "Medium", "High", "Urgent"].map((lvl) => (
                                        <button
                                            key={lvl}
                                            type="button"
                                            className={`priority-pill-btn ${
                                                priority === lvl ? `active ${lvl.toLowerCase()}` : ""
                                            }`}
                                            onClick={() => setPriority(lvl)}
                                        >
                                            {lvl === "Urgent" && "🔥 "}
                                            {lvl === "High" && "⚡ "}
                                            {lvl === "Medium" && "📌 "}
                                            {lvl === "Low" && "☕ "}
                                            <span>{lvl}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* SUBJECT */}
                            <div className="ticket-field full">
                                <label>
                                    Subject / Summary <span className="req">*</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Brief summary of your query or issue..."
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    required
                                />
                            </div>

                            {/* DETAILED DESCRIPTION */}
                            <div className="ticket-field full">
                                <label>
                                    Detailed Query / Issue Description <span className="req">*</span>
                                </label>
                                <textarea
                                    rows="5"
                                    placeholder="Please describe your query in detail. Include any relevant error messages, dates, invoice numbers, or steps..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    required
                                />
                            </div>

                            {/* OPTIONAL ATTACHMENT */}
                            <div className="ticket-field full">
                                <label>Optional Attachment / Screenshot</label>
                                <div className="ticket-file-upload">
                                    <label className="ticket-upload-btn">
                                        <FiPaperclip />
                                        <span>Choose File</span>
                                        <input
                                            type="file"
                                            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                                            onChange={handleFileChange}
                                        />
                                    </label>
                                    <span className="ticket-file-name">
                                        {attachedFile ? attachedFile : "No file attached (Optional)"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* FORM ACTIONS */}
                    <div className="ticket-form-actions">
                        <button
                            type="button"
                            className="ticket-btn-secondary"
                            onClick={handleReset}
                            disabled={submitting}
                        >
                            <FiRefreshCw />
                            <span>Reset</span>
                        </button>

                        <button
                            type="submit"
                            className="ticket-btn-primary"
                            disabled={submitting}
                        >
                            <FiSend />
                            <span>{submitting ? "Submitting Ticket..." : "Submit Ticket"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RaiseTicket;

