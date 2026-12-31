import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiUsers,
    FiClock,
    FiCheckCircle,
    FiAlertCircle,
    FiEye,
    FiDownload,
    FiX,
    FiFilter,
} from "react-icons/fi";
import "../CSS/EmployeeLog.css";
import { API_BASE_URL } from "../config/api";

const EMPLOYEES_API = `${API_BASE_URL}/employees/`;
const ATTENDANCE_API = `${API_BASE_URL}/attendance/`;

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

const EmployeeAttendance = ({ loggedInUser }) => {
    const nowLocal = new Date();
    const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;
    const userDept = (loggedInUser?.emp_department || "").trim();
    const isHrTeam = userDept.toLowerCase() === "hr" || userDept.toLowerCase().includes("human");

    const [employees, setEmployees] = useState([]);
    const [logs, setLogs] = useState([]);
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [searchTerm, setSearchTerm] = useState("");
    const [deptFilter, setDeptFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(false);

    // Detail modal for an employee's monthly logs
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [empHistoryLogs, setEmpHistoryLogs] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Overall download modal
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [dlFromDate, setDlFromDate] = useState(todayStr);
    const [dlToDate, setDlToDate] = useState(todayStr);
    const [dlDept, setDlDept] = useState("ALL");
    const [dlError, setDlError] = useState("");
    const [dlBusy, setDlBusy] = useState(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const [empRes, attRes] = await Promise.all([
                axios.get(EMPLOYEES_API),
                axios.get(`${ATTENDANCE_API}?emp_id=ALL&date=${selectedDate}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);
            setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
            setLogs(Array.isArray(attRes.data?.logs) ? attRes.data.logs : []);
        } catch (err) {
            console.error("Failed to fetch employee attendance:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [selectedDate]);

    const openEmployeeDetail = async (empRow) => {
        setSelectedEmployee(empRow);
        setHistoryLoading(true);
        try {
            const d = new Date(`${selectedDate}T00:00:00`);
            const res = await axios.get(
                `${ATTENDANCE_API}?emp_id=${encodeURIComponent(empRow.emp_id)}&year=${d.getFullYear()}&month=${d.getMonth() + 1}`,
                { headers: { "Cache-Control": "no-cache" } }
            );
            setEmpHistoryLogs(Array.isArray(res.data?.month_logs) ? res.data.month_logs : []);
        } catch (err) {
            console.error("Failed to load employee monthly attendance:", err);
            setEmpHistoryLogs([]);
        } finally {
            setHistoryLoading(false);
        }
    };

    const formatTimeOnly = (isoStr) => {
        if (!isoStr) return "--:--";
        try {
            return new Date(isoStr).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
            });
        } catch {
            return "--:--";
        }
    };

    const formatDuration = (mins) => {
        if (mins === null || mins === undefined) return "-";
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        return `${hrs}h ${rem}m`;
    };

    const handleOverallDownload = async (e) => {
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

        setDlBusy(true);
        try {
            const res = await axios.get(
                `${ATTENDANCE_API}?emp_id=ALL&from_date=${dlFromDate}&to_date=${dlToDate}`,
                { headers: { "Cache-Control": "no-cache" } }
            );
            const rangeLogs = Array.isArray(res.data?.logs) ? res.data.logs : [];
            const matchingEmps = employees.filter((emp) => {
                if (emp.is_active === false) return false;
                if (!isHrTeam && userDept && !isDepartmentMatch(emp.emp_department, userDept)) return false;
                return dlDept === "ALL" || emp.emp_department === dlDept;
            });

            const logMap = {};
            rangeLogs.forEach((l) => {
                logMap[`${(l.emp_id || "").toUpperCase()}_${l.date}`] = l;
            });

            // Enumerate all dates in range using UTC to avoid local timezone day-shift
            const dates = [];
            const cur = new Date(`${dlFromDate}T00:00:00Z`);
            const end = new Date(`${dlToDate}T00:00:00Z`);
            while (cur <= end) {
                dates.push(cur.toISOString().slice(0, 10));
                cur.setUTCDate(cur.getUTCDate() + 1);
            }

            const headers = [
                "Date", "Emp ID", "Employee Name", "Department", "Designation",
                "Login Time", "Logout Time", "Total Hours", "Status",
            ];
            const csvRows = [];
            dates.forEach((dStr) => {
                matchingEmps.forEach((emp) => {
                    const log = logMap[`${(emp.emp_id || "").toUpperCase()}_${dStr}`];
                    let st = "Not Logged In / Leave";
                    if (log?.login_time && log?.logout_time) {
                        st = log.worked_minutes >= 480 ? "Present (>= 8h)" : "Present (< 8h)";
                    } else if (log?.login_time) {
                        st = "Signed In (No Logout)";
                    }
                    csvRows.push([
                        dStr,
                        emp.emp_id,
                        `${emp.emp_firstname} ${emp.emp_lastname}`.trim(),
                        emp.emp_department || "General",
                        emp.emp_designation || "-",
                        formatTimeOnly(log?.login_time),
                        formatTimeOnly(log?.logout_time),
                        formatDuration(log?.worked_minutes),
                        st,
                    ]);
                });
            });

            const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
            const csv = [headers.join(","), ...csvRows.map((r) => r.map(escapeCell).join(","))].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            const deptSlug = dlDept === "ALL" ? "All_Depts" : dlDept.replace(/\s+/g, "_");
            link.href = url;
            link.download = `Employee_Attendance_${deptSlug}_${dlFromDate}_to_${dlToDate}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setShowDownloadModal(false);
        } catch (err) {
            console.error("Failed to download attendance report:", err);
            setDlError("Failed to generate attendance report. Please try again.");
        } finally {
            setDlBusy(false);
        }
    };

    const logsByEmpId = useMemo(() => {
        const map = {};
        logs.forEach((l) => {
            if (l.emp_id) map[l.emp_id.toUpperCase()] = l;
        });
        return map;
    }, [logs]);

    const combinedRows = useMemo(() => {
        const activeEmps = employees.filter((e) => {
            if (e.is_active === false) return false;
            if (!isHrTeam && userDept) {
                return isDepartmentMatch(e.emp_department, userDept);
            }
            return true;
        });
        return activeEmps.map((emp) => {
            const log = logsByEmpId[(emp.emp_id || "").toUpperCase()] || null;
            let statusLabel = "Not Logged In";
            let statusClass = "not-signed";
            if (log?.login_time && log?.logout_time) {
                statusLabel = log.worked_minutes >= 480 ? "Present (>= 8h)" : "Present (< 8h)";
                statusClass = log.worked_minutes >= 480 ? "green" : "orange";
            } else if (log?.login_time) {
                statusLabel = "Signed In";
                statusClass = "signed-in";
            }

            return {
                emp_id: emp.emp_id,
                emp_name: `${emp.emp_firstname} ${emp.emp_lastname}`.trim(),
                emp_email: emp.emp_official_email || "",
                emp_phone: emp.emp_phone || "",
                emp_department: emp.emp_department || "General",
                emp_designation: emp.emp_designation || "",
                log,
                statusLabel,
                statusClass,
            };
        });
    }, [employees, logsByEmpId]);

    const departments = useMemo(
        () => Array.from(new Set(combinedRows.map((r) => r.emp_department).filter(Boolean))).sort(),
        [combinedRows]
    );

    const filteredRows = useMemo(() => {
        return combinedRows.filter((row) => {
            if (deptFilter !== "ALL" && row.emp_department !== deptFilter) return false;
            if (statusFilter === "LOGGED_IN" && !row.log?.login_time) return false;
            if (statusFilter === "LOGGED_OUT" && !row.log?.logout_time) return false;
            if (statusFilter === "NOT_LOGGED_IN" && row.log?.login_time) return false;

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
    }, [combinedRows, deptFilter, statusFilter, searchTerm]);

    const totalEmployees = combinedRows.length;
    const signedInCount = combinedRows.filter((r) => r.log?.login_time && !r.log?.logout_time).length;
    const signedOutCount = combinedRows.filter((r) => r.log?.logout_time).length;
    const notLoggedInCount = combinedRows.filter((r) => !r.log?.login_time).length;

    return (
        <div className="el-container">
            <div className="el-header">
                <div className="el-title-group">
                    <h2>Employee Attendance</h2>
                    <p>
                        {isHrTeam
                            ? "Daily and monthly login/logout attendance details for all teams."
                            : `Daily and monthly login/logout attendance details for the ${userDept} team.`}
                    </p>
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
                            setDlFromDate(selectedDate);
                            setDlToDate(selectedDate);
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
                    <div className="el-stat-icon"><FiClock /></div>
                    <div>
                        <span className="el-stat-num">{signedInCount}</span>
                        <span className="el-stat-label">Currently Signed In</span>
                    </div>
                </div>
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiCheckCircle /></div>
                    <div>
                        <span className="el-stat-num">{signedOutCount}</span>
                        <span className="el-stat-label">Completed (Signed Out)</span>
                    </div>
                </div>
                <div className="el-stat-card">
                    <div className="el-stat-icon"><FiAlertCircle /></div>
                    <div>
                        <span className="el-stat-num">{notLoggedInCount}</span>
                        <span className="el-stat-label">Not Logged In</span>
                    </div>
                </div>
            </div>

            {/* FILTER BAR */}
            <div className="el-filter-bar">
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#064E3B", display: "flex", alignItems: "center", gap: "4px" }}>
                    <FiFilter /> Filters:
                </span>

                <input
                    type="date"
                    className="el-filter-input"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                />

                {isHrTeam ? (
                    <select
                        className="el-filter-select"
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                    >
                        <option value="ALL">All Departments</option>
                        {departments.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                ) : (
                    <span className="el-dept-badge">{userDept} Team</span>
                )}

                <select
                    className="el-filter-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="ALL">All Statuses</option>
                    <option value="LOGGED_IN">Logged In</option>
                    <option value="LOGGED_OUT">Logged Out</option>
                    <option value="NOT_LOGGED_IN">Not Logged In</option>
                </select>

                <span style={{ marginLeft: "auto", fontSize: "12px", fontWeight: "700", color: "#064E3B" }}>
                    Showing {filteredRows.length} of {totalEmployees} employees
                </span>
            </div>

            {/* TABLE */}
            <div className="el-table-card">
                {loading && filteredRows.length === 0 ? (
                    <div className="el-empty-box">Loading employee attendance...</div>
                ) : filteredRows.length === 0 ? (
                    <div className="el-empty-box">No employee attendance records match the current filters.</div>
                ) : (
                    <table className="el-table">
                        <thead>
                            <tr>
                                <th>Emp ID</th>
                                <th>Employee</th>
                                <th>Department</th>
                                <th>Designation</th>
                                <th>Login Time</th>
                                <th>Logout Time</th>
                                <th>Total Hours</th>
                                <th>Status</th>
                                <th style={{ textAlign: "center" }}>Details</th>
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
                                    <td><span className="el-dept-badge">{row.emp_department}</span></td>
                                    <td>{row.emp_designation || "-"}</td>
                                    <td><strong>{formatTimeOnly(row.log?.login_time)}</strong></td>
                                    <td><strong>{formatTimeOnly(row.log?.logout_time)}</strong></td>
                                    <td><strong>{formatDuration(row.log?.worked_minutes)}</strong></td>
                                    <td><span className={`el-pill ${row.statusClass}`}>{row.statusLabel}</span></td>
                                    <td style={{ textAlign: "center" }}>
                                        <button
                                            type="button"
                                            className="el-view-btn"
                                            onClick={() => openEmployeeDetail(row)}
                                        >
                                            <FiEye /> View
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* EMPLOYEE MONTHLY ATTENDANCE MODAL */}
            {selectedEmployee && (
                <div className="el-modal-overlay">
                    <div className="el-modal-box">
                        <div className="el-modal-header">
                            <div>
                                <h3>
                                    {selectedEmployee.emp_name} ({selectedEmployee.emp_id}) — Attendance History
                                </h3>
                                <span style={{ fontSize: "12px", color: "#064E3B", opacity: 0.85 }}>
                                    {selectedEmployee.emp_department} • {selectedEmployee.emp_designation}
                                </span>
                            </div>
                            <button
                                type="button"
                                className="el-modal-close"
                                onClick={() => setSelectedEmployee(null)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="el-modal-body">
                            <div className="el-meta-grid">
                                <div className="el-meta-item">
                                    <span className="el-meta-label">Email</span>
                                    <span className="el-meta-val">{selectedEmployee.emp_email || "N/A"}</span>
                                </div>
                                <div className="el-meta-item">
                                    <span className="el-meta-label">Phone</span>
                                    <span className="el-meta-val">{selectedEmployee.emp_phone || "N/A"}</span>
                                </div>
                                <div className="el-meta-item">
                                    <span className="el-meta-label">Selected Date Status</span>
                                    <span className="el-meta-val">{selectedEmployee.statusLabel}</span>
                                </div>
                            </div>

                            {historyLoading ? (
                                <div className="el-empty-box">Loading monthly logs...</div>
                            ) : empHistoryLogs.length === 0 ? (
                                <div className="el-empty-box">No login records found for this month.</div>
                            ) : (
                                <div className="el-table-card" style={{ maxHeight: "280px" }}>
                                    <table className="el-table" style={{ minWidth: "520px" }}>
                                        <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>Login</th>
                                                <th>Logout</th>
                                                <th>Worked</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {empHistoryLogs.map((item) => {
                                                const cls =
                                                    item.worked_minutes !== null && item.worked_minutes >= 480
                                                        ? "green"
                                                        : item.login_time
                                                        ? "orange"
                                                        : "red";
                                                return (
                                                    <tr key={item.id}>
                                                        <td><strong>{item.date}</strong></td>
                                                        <td>{formatTimeOnly(item.login_time)}</td>
                                                        <td>{formatTimeOnly(item.logout_time)}</td>
                                                        <td><strong>{formatDuration(item.worked_minutes)}</strong></td>
                                                        <td><span className={`el-pill ${cls}`}>{item.status}</span></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="el-modal-footer">
                            <button
                                type="button"
                                className="el-btn-secondary"
                                onClick={() => setSelectedEmployee(null)}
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
                            <h3>Download Employee Attendance Report</h3>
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
                                    disabled={dlBusy}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="el-btn-primary" disabled={dlBusy}>
                                    <FiDownload /> {dlBusy ? "Generating..." : "Download CSV"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeAttendance;
