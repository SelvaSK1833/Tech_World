import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiUsers,
    FiClock,
    FiCheckCircle,
    FiCalendar,
    FiEye,
    FiDownload,
    FiX,
    FiFilter,
    FiPaperclip,
    FiExternalLink,
} from "react-icons/fi";
import "../CSS/EmployeeLog.css";
import { API_BASE_URL } from "../config/api";

const EMPLOYEES_API = `${API_BASE_URL}/employees/`;
const LEAVES_API = `${API_BASE_URL}/leaves/`;
const LEAVE_BALANCES_API = `${API_BASE_URL}/leave-balances/`;

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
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

const EmployeeLeave = ({ loggedInUser }) => {
    const reviewerName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "HR";
    const reviewerId = loggedInUser?.emp_id || "";
    const userDept = (loggedInUser?.emp_department || "").trim();
    const isHrTeam = userDept.toLowerCase() === "hr" || userDept.toLowerCase().includes("human");
    const currentYear = new Date().getFullYear();

    const [selectedYear, setSelectedYear] = useState(currentYear >= 2025 ? currentYear : 2026);
    const [employees, setEmployees] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [allBalances, setAllBalances] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [deptFilter, setDeptFilter] = useState("ALL");
    const [loading, setLoading] = useState(false);

    // Per-employee detail modal states
    const [selectedEmp, setSelectedEmp] = useState(null);
    const [modalMonthFilter, setModalMonthFilter] = useState("ALL");
    const [modalStatusFilter, setModalStatusFilter] = useState("ALL");
    const [modalTypeFilter, setModalTypeFilter] = useState("ALL");
    const [reviewRemarks, setReviewRemarks] = useState({});
    const [updatingLeaveId, setUpdatingLeaveId] = useState(null);

    // Overall download modal states
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [dlFromDate, setDlFromDate] = useState(`${selectedYear}-01-01`);
    const [dlToDate, setDlToDate] = useState(`${selectedYear}-12-31`);
    const [dlDept, setDlDept] = useState("ALL");
    const [dlError, setDlError] = useState("");

    const loadData = async () => {
        setLoading(true);
        try {
            const [empRes, leaveRes, balRes] = await Promise.all([
                axios.get(EMPLOYEES_API),
                axios.get(LEAVES_API, { headers: { "Cache-Control": "no-cache" } }),
                axios.get(`${LEAVE_BALANCES_API}?emp_id=ALL&year=${selectedYear}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);
            setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
            setLeaves(Array.isArray(leaveRes.data) ? leaveRes.data : []);
            setAllBalances(Array.isArray(balRes.data) ? balRes.data : []);
        } catch (err) {
            console.error("Failed to fetch employee leave overview:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [selectedYear]);

    const balancesByEmp = useMemo(() => {
        const map = {};
        allBalances.forEach((b) => {
            const key = (b.emp_id || "").toUpperCase();
            if (!map[key]) map[key] = [];
            map[key].push(b);
        });
        return map;
    }, [allBalances]);

    const leavesByEmp = useMemo(() => {
        const map = {};
        leaves.forEach((lv) => {
            const key = (lv.emp_id || "").toUpperCase();
            if (!map[key]) map[key] = [];
            map[key].push(lv);
        });
        return map;
    }, [leaves]);

    const employeeRows = useMemo(() => {
        const activeEmps = employees.filter((e) => {
            if (e.is_active === false) return false;
            if (!isHrTeam && userDept) {
                return isDepartmentMatch(e.emp_department, userDept);
            }
            return true;
        });
        return activeEmps.map((emp) => {
            const eid = (emp.emp_id || "").toUpperCase();
            const empBals = balancesByEmp[eid] || [];
            const empLeaves = (leavesByEmp[eid] || []).filter((l) => {
                if (!l.from_date) return true;
                return new Date(`${l.from_date}T00:00:00`).getFullYear() === selectedYear;
            });

            const clObj = empBals.find((b) => b.leave_type === "Casual Leave");
            const slObj = empBals.find((b) => b.leave_type === "Sick Leave");
            const otherConsumed = empBals
                .filter((b) => b.leave_type !== "Casual Leave" && b.leave_type !== "Sick Leave")
                .reduce((sum, b) => sum + (Number(b.consumed) || 0), 0);
            const totalConsumed = empBals.reduce((sum, b) => sum + (Number(b.consumed) || 0), 0);
            const pendingCount = empLeaves.filter((l) => l.status === "Pending").length;

            return {
                emp_id: emp.emp_id,
                emp_name: `${emp.emp_firstname} ${emp.emp_lastname}`.trim(),
                emp_email: emp.emp_official_email || "",
                emp_department: emp.emp_department || "General",
                emp_designation: emp.emp_designation || "",
                balances: empBals,
                leaves: empLeaves,
                clConsumed: clObj ? Number(clObj.consumed) : 0,
                clGranted: clObj ? Number(clObj.granted) : 11,
                slConsumed: slObj ? Number(slObj.consumed) : 0,
                slGranted: slObj ? Number(slObj.granted) : 5,
                otherConsumed: Number(otherConsumed.toFixed(1)),
                totalConsumed: Number(totalConsumed.toFixed(1)),
                pendingCount,
            };
        });
    }, [employees, balancesByEmp, leavesByEmp, selectedYear]);

    const departments = useMemo(
        () => Array.from(new Set(employeeRows.map((r) => r.emp_department).filter(Boolean))).sort(),
        [employeeRows]
    );

    const filteredRows = useMemo(() => {
        return employeeRows.filter((row) => {
            if (deptFilter !== "ALL" && row.emp_department !== deptFilter) return false;
            if (searchTerm.trim()) {
                const q = searchTerm.toLowerCase();
                return (
                    row.emp_id.toLowerCase().includes(q) ||
                    row.emp_name.toLowerCase().includes(q) ||
                    row.emp_department.toLowerCase().includes(q) ||
                    row.emp_designation.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [employeeRows, deptFilter, searchTerm]);

    const totalEmployees = employeeRows.length;
    const totalConsumedAll = Number(
        employeeRows.reduce((s, r) => s + r.totalConsumed, 0).toFixed(1)
    );
    const totalPendingAll = employeeRows.reduce((s, r) => s + r.pendingCount, 0);
    const employeesWithLeaves = employeeRows.filter((r) => r.totalConsumed > 0 || r.leaves.length > 0).length;

    const triggerCsvDownload = (filename, headers, rows) => {
        const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
        const csv = [headers.join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const downloadSingleEmployeeCsv = (row, customLeaves = null) => {
        const list = customLeaves || row.leaves;
        const headers = [
            "Emp ID", "Employee Name", "Department", "Leave ID", "Leave Type",
            "From Date", "From Session", "To Date", "To Session", "Days", "Status", "Reason", "Reviewed By",
        ];
        const csvRows =
            list.length > 0
                ? list.map((lv) => [
                      row.emp_id,
                      row.emp_name,
                      row.emp_department,
                      lv.id,
                      lv.leave_type,
                      lv.from_date,
                      lv.from_session,
                      lv.to_date,
                      lv.to_session,
                      lv.days,
                      lv.status,
                      lv.reason,
                      lv.reviewed_by || "-",
                  ])
                : [[row.emp_id, row.emp_name, row.emp_department, "-", "No Leaves", "-", "-", "-", "-", 0, "-", "-", "-"]];

        triggerCsvDownload(`Leave_Details_${row.emp_id}_${selectedYear}.csv`, headers, csvRows);
    };

    const handleOverallDownload = (e) => {
        e.preventDefault();
        setDlError("");
        if (!dlFromDate || !dlToDate) {
            setDlError("Please select both From Date and To Date.");
            return;
        }
        if (dlToDate < dlFromDate) {
            setDlError("To Date cannot be earlier than From Date.");
            return;
        }

        const matchingEmps = employeeRows.filter(
            (r) => dlDept === "ALL" || r.emp_department === dlDept
        );
        const matchingEmpIds = new Set(matchingEmps.map((r) => r.emp_id.toUpperCase()));

        const matchingLeaves = leaves.filter((lv) => {
            if (!matchingEmpIds.has((lv.emp_id || "").toUpperCase())) return false;
            const start = lv.from_date || "";
            const end = lv.to_date || start;
            return end >= dlFromDate && start <= dlToDate;
        });

        const headers = [
            "Leave ID", "Emp ID", "Employee Name", "Department", "Leave Type",
            "From Date", "From Session", "To Date", "To Session", "Days",
            "Status", "Reason", "Applying To", "Reviewed By",
        ];

        const csvRows = matchingLeaves.map((lv) => [
            lv.id,
            lv.emp_id,
            lv.emp_name,
            lv.emp_department || "General",
            lv.leave_type,
            lv.from_date,
            lv.from_session,
            lv.to_date,
            lv.to_session,
            lv.days,
            lv.status,
            lv.reason,
            lv.applying_to || "-",
            lv.reviewed_by || "-",
        ]);

        const deptSlug = dlDept === "ALL" ? "All_Depts" : dlDept.replace(/\s+/g, "_");
        triggerCsvDownload(`Employee_Leaves_${deptSlug}_${dlFromDate}_to_${dlToDate}.csv`, headers, csvRows);
        setShowDownloadModal(false);
    };

    const handleModalLeaveAction = async (lv, newStatus) => {
        const identifier = lv.pk_id || lv.leave_id || lv.id;
        setUpdatingLeaveId(identifier);
        try {
            const remark = reviewRemarks[identifier] || `${newStatus} by HR`;
            await axios.patch(`${LEAVES_API}${identifier}/`, {
                status: newStatus,
                reviewed_by: `${reviewerName}${reviewerId ? ` (${reviewerId})` : ""}`,
                review_remarks: remark,
            });
            await loadData();
        } catch (err) {
            console.error("Failed to update leave status:", err);
        } finally {
            setUpdatingLeaveId(null);
        }
    };

    // Keep selectedEmp synced after reload
    const activeModalEmp = selectedEmp
        ? employeeRows.find((r) => r.emp_id === selectedEmp.emp_id) || selectedEmp
        : null;

    const modalFilteredLeaves = useMemo(() => {
        if (!activeModalEmp) return [];
        return activeModalEmp.leaves.filter((lv) => {
            if (modalStatusFilter !== "ALL" && lv.status !== modalStatusFilter) return false;
            if (modalTypeFilter !== "ALL" && lv.leave_type !== modalTypeFilter) return false;
            if (modalMonthFilter !== "ALL" && lv.from_date) {
                const m = new Date(`${lv.from_date}T00:00:00`).getMonth();
                if (m !== Number(modalMonthFilter)) return false;
            }
            return true;
        });
    }, [activeModalEmp, modalMonthFilter, modalStatusFilter, modalTypeFilter]);

    const modalGroupedByMonth = useMemo(() => {
        const groups = {};
        modalFilteredLeaves.forEach((lv) => {
            const d = lv.from_date ? new Date(`${lv.from_date}T00:00:00`) : null;
            const mIdx = d && !Number.isNaN(d.getTime()) ? d.getMonth() : -1;
            const key = mIdx >= 0 ? `${MONTH_NAMES[mIdx]} ${selectedYear}` : "Other";
            if (!groups[key]) groups[key] = { mIdx, items: [] };
            groups[key].items.push(lv);
        });
        return Object.entries(groups).sort((a, b) => b[1].mIdx - a[1].mIdx);
    }, [modalFilteredLeaves, selectedYear]);

    const getAttachmentUrl = (lv) => {
        const raw = lv?.attachment_url || lv?.attachment;
        if (!raw || typeof raw !== "string") return null;
        if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
        return `${API_BASE_URL}${raw.startsWith("/") ? "" : "/"}${raw}`;
    };

    return (
        <div className="el-container">
            <div className="el-header">
                <div className="el-title-group">
                    <h2>Employee Leave</h2>
                    <p>Employee-wise leave consumed summary and monthly leave records ({selectedYear}).</p>
                </div>

                <div className="el-actions">
                    <div className="el-search-bar">
                        <FiSearch color="#064E3B" />
                        <input
                            type="text"
                            placeholder="Search employee name, ID, dept..."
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
                        className="el-btn-primary"
                        onClick={() => {
                            setDlFromDate(`${selectedYear}-01-01`);
                            setDlToDate(`${selectedYear}-12-31`);
                            setDlDept("ALL");
                            setDlError("");
                            setShowDownloadModal(true);
                        }}
                    >
                        <FiDownload /> Overall Download
                    </button>

                    <button type="button" className="el-btn-secondary" onClick={loadData}>
                        <FiRefreshCw /> Refresh
                    </button>
                </div>
            </div>

            {/* KPI SUMMARY */}
            <div className="el-stats-grid">
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiUsers /></div>
                    <div>
                        <span className="el-stat-num">{totalEmployees}</span>
                        <span className="el-stat-label">Active Employees</span>
                    </div>
                </div>
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiCalendar /></div>
                    <div>
                        <span className="el-stat-num">{totalConsumedAll}</span>
                        <span className="el-stat-label">Total Days Consumed ({selectedYear})</span>
                    </div>
                </div>
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiClock /></div>
                    <div>
                        <span className="el-stat-num">{totalPendingAll}</span>
                        <span className="el-stat-label">Pending Requests</span>
                    </div>
                </div>
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiCheckCircle /></div>
                    <div>
                        <span className="el-stat-num">{employeesWithLeaves}</span>
                        <span className="el-stat-label">Employees With Leave Activity</span>
                    </div>
                </div>
            </div>

            {/* FILTER BAR */}
            <div className="el-filter-bar">
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiFilter /> Filters:
                </span>

                <select
                    className="el-filter-select"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                >
                    <option value={2025}>2025</option>
                    <option value={2026}>2026</option>
                    <option value={2027}>2027</option>
                </select>

                {isHrTeam ? (
                    <select className="el-filter-select" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                        <option value="ALL">All Departments</option>
                        {departments.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                ) : (
                    <span className="el-dept-badge">{userDept} Team</span>
                )}

                <span style={{ marginLeft: "auto", fontSize: "12px", fontWeight: "700", color: "#064E3B" }}>
                    Showing {filteredRows.length} of {totalEmployees} employees
                </span>
            </div>

            {/* EMPLOYEE LEAVE SUMMARY TABLE */}
            <div className="el-table-card">
                {loading && filteredRows.length === 0 ? (
                    <div className="el-empty-box">Loading employee leave summary...</div>
                ) : filteredRows.length === 0 ? (
                    <div className="el-empty-box">No employees match your filters.</div>
                ) : (
                    <table className="el-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Employee Name</th>
                                <th>Department</th>
                                <th>Casual Leave</th>
                                <th>Sick Leave</th>
                                <th>Other Consumed</th>
                                <th>Total Consumed</th>
                                <th>Pending</th>
                                <th style={{ textAlign: "center" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRows.map((row) => (
                                <tr key={row.emp_id}>
                                    <td><span className="el-id-badge">{row.emp_id}</span></td>
                                    <td>
                                        <strong>{row.emp_name}</strong>
                                        <div style={{ fontSize: "11px", opacity: 0.78 }}>{row.emp_email}</div>
                                    </td>
                                    <td>
                                        <span className="el-dept-badge">{row.emp_department}</span>
                                        <div style={{ fontSize: "10.5px", opacity: 0.78, marginTop: "2px" }}>
                                            {row.emp_designation}
                                        </div>
                                    </td>
                                    <td>
                                        <strong>{row.clConsumed}</strong> / {row.clGranted}
                                    </td>
                                    <td>
                                        <strong>{row.slConsumed}</strong> / {row.slGranted}
                                    </td>
                                    <td>
                                        <strong>{row.otherConsumed}</strong> day(s)
                                    </td>
                                    <td>
                                        <span className={`el-pill ${row.totalConsumed > 0 ? "orange" : "green"}`}>
                                            {row.totalConsumed} day(s)
                                        </span>
                                    </td>
                                    <td>
                                        {row.pendingCount > 0 ? (
                                            <span className="el-pill pending">{row.pendingCount} Pending</span>
                                        ) : (
                                            <span>0</span>
                                        )}
                                    </td>
                                    <td style={{ textAlign: "center" }}>
                                        <div className="el-row-actions">
                                            <button
                                                type="button"
                                                className="el-view-btn"
                                                onClick={() => {
                                                    setSelectedEmp(row);
                                                    setModalMonthFilter("ALL");
                                                    setModalStatusFilter("ALL");
                                                    setModalTypeFilter("ALL");
                                                }}
                                            >
                                                <FiEye /> View
                                            </button>
                                            <button
                                                type="button"
                                                className="el-download-btn"
                                                onClick={() => downloadSingleEmployeeCsv(row)}
                                                title={`Download ${row.emp_name}'s leave details`}
                                            >
                                                <FiDownload /> Download
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* PER-EMPLOYEE MONTHLY LEAVE DETAIL MODAL */}
            {activeModalEmp && (
                <div className="el-modal-overlay">
                    <div className="el-modal-box">
                        <div className="el-modal-header">
                            <div>
                                <h3>
                                    {activeModalEmp.emp_name} ({activeModalEmp.emp_id}) — Leave Details ({selectedYear})
                                </h3>
                                <span style={{ fontSize: "12px", color: "#064E3B", opacity: 0.85 }}>
                                    {activeModalEmp.emp_department} • {activeModalEmp.emp_designation} • Total Consumed: {activeModalEmp.totalConsumed} day(s)
                                </span>
                            </div>
                            <button
                                type="button"
                                className="el-modal-close"
                                onClick={() => setSelectedEmp(null)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="el-modal-body">
                            {/* LEAVE BALANCES SNAPSHOT */}
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {activeModalEmp.balances
                                    .filter((b) => b.granted > 0 || b.consumed > 0)
                                    .map((b) => (
                                        <span key={b.leave_type} className="el-dept-badge">
                                            {b.leave_type}: Consumed {b.consumed} / Granted {b.granted} (Bal: {b.balance})
                                        </span>
                                    ))}
                            </div>

                            {/* MODAL FILTERS + DOWNLOAD BUTTON */}
                            <div className="el-modal-filter-row">
                                <div className="el-modal-filter-controls">
                                    <select
                                        className="el-filter-select"
                                        value={modalMonthFilter}
                                        onChange={(e) => setModalMonthFilter(e.target.value)}
                                    >
                                        <option value="ALL">All Months</option>
                                        {MONTH_NAMES.map((m, idx) => (
                                            <option key={m} value={idx}>{m}</option>
                                        ))}
                                    </select>

                                    <select
                                        className="el-filter-select"
                                        value={modalStatusFilter}
                                        onChange={(e) => setModalStatusFilter(e.target.value)}
                                    >
                                        <option value="ALL">All Statuses</option>
                                        <option value="Pending">Pending</option>
                                        <option value="Approved">Approved</option>
                                        <option value="Rejected">Rejected</option>
                                        <option value="Withdrawn">Withdrawn</option>
                                    </select>

                                    <select
                                        className="el-filter-select"
                                        value={modalTypeFilter}
                                        onChange={(e) => setModalTypeFilter(e.target.value)}
                                    >
                                        <option value="ALL">All Leave Types</option>
                                        {Array.from(new Set(activeModalEmp.leaves.map((l) => l.leave_type))).map((lt) => (
                                            <option key={lt} value={lt}>{lt}</option>
                                        ))}
                                    </select>
                                </div>

                                <button
                                    type="button"
                                    className="el-download-btn"
                                    onClick={() => downloadSingleEmployeeCsv(activeModalEmp, modalFilteredLeaves)}
                                >
                                    <FiDownload /> Download
                                </button>
                            </div>

                            {/* MONTH-BY-MONTH LEAVE DETAILS */}
                            {modalGroupedByMonth.length === 0 ? (
                                <div className="el-empty-box">No leave applications found for the selected filters.</div>
                            ) : (
                                modalGroupedByMonth.map(([monthTitle, group]) => {
                                    const monthApprovedDays = group.items
                                        .filter((i) => i.status === "Approved")
                                        .reduce((s, i) => s + (Number(i.days) || 0), 0);
                                    return (
                                        <div key={monthTitle} className="el-month-section">
                                            <div className="el-month-section-header">
                                                <span>{monthTitle}</span>
                                                <span style={{ fontSize: "11.5px" }}>
                                                    {group.items.length} request(s) • {monthApprovedDays} approved day(s)
                                                </span>
                                            </div>

                                            {group.items.map((lv) => {
                                                const idKey = lv.pk_id || lv.leave_id || lv.id;
                                                const fileUrl = getAttachmentUrl(lv);
                                                return (
                                                    <div key={lv.id} className="el-mini-leave-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
                                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                                            <div>
                                                                <span className="el-id-badge" style={{ marginRight: "6px" }}>{lv.id}</span>
                                                                <strong>{lv.leave_type}</strong> ({lv.days}d) — {lv.from_date} ({lv.from_session}) &rarr; {lv.to_date} ({lv.to_session})
                                                            </div>
                                                            <span className={`el-pill ${(lv.status || "Pending").toLowerCase()}`}>
                                                                {lv.status}
                                                            </span>
                                                        </div>

                                                        <div style={{ fontSize: "11.5px", opacity: 0.9 }}>
                                                            <strong>Reason:</strong> {lv.reason}
                                                            {lv.review_remarks && (
                                                                <span> • <strong>Remarks:</strong> {lv.review_remarks}</span>
                                                            )}
                                                        </div>

                                                        {(fileUrl || lv.status === "Pending") && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", paddingTop: "4px" }}>
                                                                {fileUrl && (
                                                                    <a
                                                                        href={fileUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        style={{ color: "#064E3B", fontWeight: "700", fontSize: "11.5px", display: "inline-flex", alignItems: "center", gap: "4px", marginRight: "auto" }}
                                                                    >
                                                                        <FiPaperclip /> {lv.attachment_name || "Attachment"} <FiExternalLink size={11} />
                                                                    </a>
                                                                )}
                                                                {lv.status === "Pending" && (
                                                                    <>
                                                                        <input
                                                                            type="text"
                                                                            className="el-filter-input"
                                                                            style={{ padding: "4px 8px", fontSize: "11.5px", background: "#ecfdf5", cursor: "text" }}
                                                                            placeholder="Remark..."
                                                                            value={reviewRemarks[idKey] || ""}
                                                                            onChange={(e) =>
                                                                                setReviewRemarks((prev) => ({ ...prev, [idKey]: e.target.value }))
                                                                            }
                                                                        />
                                                                        <button
                                                                            type="button"
                                                                            className="el-download-btn"
                                                                            disabled={updatingLeaveId === idKey}
                                                                            onClick={() => handleModalLeaveAction(lv, "Approved")}
                                                                        >
                                                                            Approve
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            className="el-view-btn"
                                                                            style={{ background: "#fee2e2", color: "#b91c1c", borderColor: "#dc2626" }}
                                                                            disabled={updatingLeaveId === idKey}
                                                                            onClick={() => handleModalLeaveAction(lv, "Rejected")}
                                                                        >
                                                                            Reject
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="el-modal-footer">
                            <button
                                type="button"
                                className="el-btn-secondary"
                                onClick={() => setSelectedEmp(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* OVERALL DOWNLOAD MODAL (DATE RANGE + DEPARTMENT) */}
            {showDownloadModal && (
                <div className="el-modal-overlay">
                    <div className="el-modal-box el-download-modal-box">
                        <div className="el-modal-header">
                            <h3>Download Employee Leave Report</h3>
                            <button
                                type="button"
                                className="el-modal-close"
                                onClick={() => setShowDownloadModal(false)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form onSubmit={handleOverallDownload}>
                            <div className="el-modal-body">
                                {dlError && (
                                    <div style={{ background: "#fee2e2", border: "1px solid #dc2626", color: "#991b1b", padding: "8px 10px", borderRadius: "6px", fontSize: "12px", fontWeight: "700" }}>
                                        {dlError}
                                    </div>
                                )}

                                <div className="el-form-grid">
                                    <div className="el-form-group">
                                        <label>From Date</label>
                                        <input
                                            type="date"
                                            value={dlFromDate}
                                            onChange={(e) => setDlFromDate(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="el-form-group">
                                        <label>To Date</label>
                                        <input
                                            type="date"
                                            value={dlToDate}
                                            onChange={(e) => setDlToDate(e.target.value)}
                                            required
                                        />
                                    </div>

                                    {isHrTeam && (
                                        <div className="el-form-group full">
                                            <label>Department</label>
                                            <select value={dlDept} onChange={(e) => setDlDept(e.target.value)}>
                                                <option value="ALL">All Departments</option>
                                                {departments.map((d) => (
                                                    <option key={d} value={d}>{d}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="el-modal-footer">
                                <button
                                    type="button"
                                    className="el-btn-secondary"
                                    onClick={() => setShowDownloadModal(false)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="el-btn-primary">
                                    <FiDownload /> Download CSV
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeLeave;
