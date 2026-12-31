import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
    FiLifeBuoy,
    FiCalendar,
    FiClock,
    FiCheckSquare,
    FiUsers,
    FiArrowRight,
    FiInbox,
    FiRefreshCw,
    FiLogIn,
    FiLogOut,
} from "react-icons/fi";
import "../CSS/DashboardHome.css";

const TICKETS_API = "http://127.0.0.1:8000/tickets/";
const LEAVES_API = "http://127.0.0.1:8000/leaves/";
const TASKS_API = "http://127.0.0.1:8000/tasks/";
const HOLIDAYS_API = "http://127.0.0.1:8000/holidays/";
const EMPLOYEES_API = "http://127.0.0.1:8000/employees/";
const ATTENDANCE_API = "http://127.0.0.1:8000/attendance/";
const ATTENDANCE_SIGNIN_API = "http://127.0.0.1:8000/attendance/signin/";
const ATTENDANCE_SIGNOUT_API = "http://127.0.0.1:8000/attendance/signout/";

const MONTH_SHORT = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
    "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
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

const DashboardHome = ({ loggedInUser, onNavigate }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";
    const empDept = loggedInUser?.emp_department || "General";
    const empDes = loggedInUser?.emp_designation || "Employee";

    const isLeadership = useMemo(() => {
        const d = empDept.toLowerCase();
        const r = empDes.toLowerCase();
        return d.includes("hr") || d.includes("admin") || r.includes("manager") || r.includes("lead");
    }, [empDept, empDes]);

    const isHrTeam = useMemo(() => {
        const d = empDept.trim().toLowerCase();
        return d === "hr" || d.includes("human");
    }, [empDept]);

    const currentYear = new Date().getFullYear();

    const [tickets, setTickets] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [assignedTasks, setAssignedTasks] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [attendanceToday, setAttendanceToday] = useState(null);
    const [attendanceBusy, setAttendanceBusy] = useState(false);
    const [ticketViewTab, setTicketViewTab] = useState("dept");
    const [loading, setLoading] = useState(true);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const [tRes, lRes, tskRes, hRes, eRes, aRes] = await Promise.all([
                axios.get(TICKETS_API, { headers: { "Cache-Control": "no-cache" } }),
                axios.get(LEAVES_API, { headers: { "Cache-Control": "no-cache" } }),
                axios.get(`${TASKS_API}?assigned_to_id=${encodeURIComponent(empId)}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
                axios.get(`${HOLIDAYS_API}?year=${currentYear}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
                axios.get(EMPLOYEES_API),
                axios.get(`${ATTENDANCE_API}?emp_id=${encodeURIComponent(empId)}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);

            setTickets(Array.isArray(tRes.data) ? tRes.data : []);
            setLeaves(Array.isArray(lRes.data) ? lRes.data : []);
            setAssignedTasks(Array.isArray(tskRes.data) ? tskRes.data : []);
            setHolidays(Array.isArray(hRes.data) ? hRes.data : []);
            setEmployees(Array.isArray(eRes.data) ? eRes.data : []);
            setAttendanceToday(aRes.data?.today || null);
        } catch (err) {
            console.error("Failed to load dashboard overview:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAttendanceLogin = async () => {
        setAttendanceBusy(true);
        try {
            await axios.post(ATTENDANCE_SIGNIN_API, {
                emp_id: empId,
                emp_name: empName,
                emp_department: empDept,
            });
            await loadDashboardData();
        } catch (err) {
            console.error("Failed to record login:", err);
        } finally {
            setAttendanceBusy(false);
        }
    };

    const handleAttendanceLogout = async () => {
        setAttendanceBusy(true);
        try {
            await axios.post(ATTENDANCE_SIGNOUT_API, {
                emp_id: empId,
            });
            await loadDashboardData();
        } catch (err) {
            console.error("Failed to record logout:", err);
        } finally {
            setAttendanceBusy(false);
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

    useEffect(() => {
        loadDashboardData();
    }, [empId]);

    // Ticket metrics
    const myTickets = useMemo(
        () => tickets.filter((t) => (t.emp_id || "").toLowerCase() === empId.toLowerCase()),
        [tickets, empId]
    );
    const myActiveTicketsCount = myTickets.filter((t) => t.status === "Open" || t.status === "In Progress").length;

    const deptTickets = useMemo(() => {
        if (!empDept || empDept.toLowerCase() === "general") return tickets;
        return tickets.filter((t) => isDepartmentMatch(t.target_department, empDept));
    }, [tickets, empDept]);

    const deptOpenCount = deptTickets.filter((t) => t.status === "Open").length;
    const deptProgressCount = deptTickets.filter((t) => t.status === "In Progress").length;
    const deptClosedCount = deptTickets.filter((t) => t.status === "Closed" || t.status === "Resolved").length;
    const deptActiveCount = deptOpenCount + deptProgressCount;

    // Assigned tasks metrics
    const activeAssignedTasksCount = assignedTasks.filter(
        (t) => t.status === "Open" || t.status === "In Progress"
    ).length;
    const closedAssignedTasksCount = assignedTasks.filter((t) => t.status === "Closed").length;

    // Pending leaves / approvals
    const myLeaves = useMemo(
        () => leaves.filter((l) => (l.emp_id || "").toLowerCase() === empId.toLowerCase()),
        [leaves, empId]
    );
    const myPendingLeavesCount = myLeaves.filter((l) => l.status === "Pending").length;

    const pendingApprovalsCount = useMemo(() => {
        return leaves.filter((l) => {
            if (l.status !== "Pending") return false;
            const assignedToMe = (l.applying_to_emp_id || "").toLowerCase() === empId.toLowerCase();
            const isOther = (l.emp_id || "").toLowerCase() !== empId.toLowerCase();
            return assignedToMe || (isLeadership && isOther);
        }).length;
    }, [leaves, empId, isLeadership]);

    // Upcoming holidays from today onwards
    const upcomingHolidays = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return holidays
            .map((h) => {
                const d = new Date(`${h.date}T00:00:00`);
                const diffDays = Math.round((d - today) / (1000 * 60 * 60 * 24));
                return { ...h, dateObj: d, diffDays };
            })
            .filter((h) => !Number.isNaN(h.dateObj.getTime()) && h.diffDays >= 0)
            .sort((a, b) => a.diffDays - b.diffDays)
            .slice(0, 4);
    }, [holidays]);

    // Active employee headcount by department
    const activeEmployees = useMemo(
        () => employees.filter((e) => e.is_active !== false),
        [employees]
    );

    const deptBreakdown = useMemo(() => {
        const counts = {};
        activeEmployees.forEach((e) => {
            const dept = (e.emp_department || "Other").trim();
            counts[dept] = (counts[dept] || 0) + 1;
        });
        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }, [activeEmployees]);

    const todayFormatted = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    const recentTicketsList = (ticketViewTab === "dept" ? deptTickets : myTickets).slice(0, 5);

    const pct = (count, total) => (total > 0 ? Math.round((count / total) * 100) : 0);

    return (
        <div className="dh-container">
            {/* TOP WELCOME BAR */}
            <div className="dh-header">
                <div className="dh-welcome-left">
                    <h2>Welcome back, {empName}</h2>
                    <div className="dh-welcome-meta">
                        <span className="dh-role-pill">{empDept} • {empDes}</span>
                        <span>ID: <strong>{empId}</strong></span>
                        <span>• {todayFormatted}</span>
                    </div>
                </div>

                <div className="dh-quick-actions">
                    <button
                        type="button"
                        className="dh-action-btn primary"
                        onClick={handleAttendanceLogin}
                        disabled={attendanceBusy || Boolean(attendanceToday?.login_time)}
                        title={
                            attendanceToday?.login_time
                                ? `Logged in at ${formatTimeOnly(attendanceToday.login_time)}`
                                : "Record Today's Login"
                        }
                    >
                        <FiLogIn size={14} />
                        <span>
                            {attendanceToday?.login_time
                                ? `Logged In (${formatTimeOnly(attendanceToday.login_time)})`
                                : "Login"}
                        </span>
                    </button>
                    <button
                        type="button"
                        className="dh-action-btn secondary"
                        onClick={handleAttendanceLogout}
                        disabled={
                            attendanceBusy ||
                            !attendanceToday?.login_time ||
                            Boolean(attendanceToday?.logout_time)
                        }
                        title={
                            attendanceToday?.logout_time
                                ? `Logged out at ${formatTimeOnly(attendanceToday.logout_time)}`
                                : "Record Today's Logout"
                        }
                    >
                        <FiLogOut size={14} />
                        <span>
                            {attendanceToday?.logout_time
                                ? `Logged Out (${formatTimeOnly(attendanceToday.logout_time)})`
                                : "Logout"}
                        </span>
                    </button>
                    <button
                        type="button"
                        className="dh-action-btn secondary"
                        onClick={loadDashboardData}
                        title="Refresh Dashboard"
                    >
                        <FiRefreshCw size={14} />
                    </button>
                </div>
            </div>

            {/* SCROLLABLE DASHBOARD BODY */}
            <div className="dh-scroll-body">
                {/* 4 KPI CARDS */}
                <div className="dh-kpi-grid">
                    <button
                        type="button"
                        className="dh-kpi-card"
                        onClick={() => onNavigate("View My Tickets")}
                    >
                        <div className="dh-kpi-icon">
                            <FiLifeBuoy />
                        </div>
                        <div className="dh-kpi-info">
                            <span className="dh-kpi-num">{myActiveTicketsCount}</span>
                            <span className="dh-kpi-label">My Active Tickets</span>
                            <span className="dh-kpi-sub">{myTickets.length} total raised by you</span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="dh-kpi-card"
                        onClick={() => onNavigate("View Tickets")}
                    >
                        <div className="dh-kpi-icon">
                            <FiInbox />
                        </div>
                        <div className="dh-kpi-info">
                            <span className="dh-kpi-num">{deptActiveCount}</span>
                            <span className="dh-kpi-label">{empDept} Ticket Queue</span>
                            <span className="dh-kpi-sub">{deptTickets.length} total in department</span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="dh-kpi-card"
                        onClick={() => onNavigate("View Task")}
                    >
                        <div className="dh-kpi-icon">
                            <FiCheckSquare />
                        </div>
                        <div className="dh-kpi-info">
                            <span className="dh-kpi-num">{activeAssignedTasksCount}</span>
                            <span className="dh-kpi-label">Assigned Tasks</span>
                            <span className="dh-kpi-sub">
                                {assignedTasks.length} total • {closedAssignedTasksCount} closed
                            </span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="dh-kpi-card"
                        onClick={() => onNavigate("Leave Apply")}
                    >
                        <div className="dh-kpi-icon">
                            <FiClock />
                        </div>
                        <div className="dh-kpi-info">
                            <span className="dh-kpi-num">
                                {isLeadership ? pendingApprovalsCount : myPendingLeavesCount}
                            </span>
                            <span className="dh-kpi-label">
                                {isLeadership ? "Pending Leave Approvals" : "My Pending Leaves"}
                            </span>
                            <span className="dh-kpi-sub">
                                {isLeadership ? `${myPendingLeavesCount} raised by you` : `${myLeaves.length} total applications`}
                            </span>
                        </div>
                    </button>
                </div>

                {/* 2-COLUMN CONTENT GRID */}
                <div className="dh-main-grid">
                    {/* LEFT COLUMN */}
                    <div className="dh-col">
                        {/* DEPARTMENT TICKET STATUS BREAKDOWN */}
                        <div className="dh-panel">
                            <div className="dh-panel-header">
                                <h3 className="dh-panel-title">
                                    <FiLifeBuoy /> {empDept} Ticket Status Breakdown
                                </h3>
                                <button
                                    type="button"
                                    className="dh-panel-link"
                                    onClick={() => onNavigate("View Tickets")}
                                >
                                    View All <FiArrowRight size={13} />
                                </button>
                            </div>

                            <div className="dh-breakdown-list">
                                <div className="dh-breakdown-item">
                                    <div className="dh-breakdown-row">
                                        <span>Open</span>
                                        <span>{deptOpenCount} / {deptTickets.length}</span>
                                    </div>
                                    <div className="dh-bar-track">
                                        <div
                                            className="dh-bar-fill open"
                                            style={{ width: `${pct(deptOpenCount, deptTickets.length)}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="dh-breakdown-item">
                                    <div className="dh-breakdown-row">
                                        <span>In Progress</span>
                                        <span>{deptProgressCount} / {deptTickets.length}</span>
                                    </div>
                                    <div className="dh-bar-track">
                                        <div
                                            className="dh-bar-fill progress"
                                            style={{ width: `${pct(deptProgressCount, deptTickets.length)}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="dh-breakdown-item">
                                    <div className="dh-breakdown-row">
                                        <span>Closed</span>
                                        <span>{deptClosedCount} / {deptTickets.length}</span>
                                    </div>
                                    <div className="dh-bar-track">
                                        <div
                                            className="dh-bar-fill closed"
                                            style={{ width: `${pct(deptClosedCount, deptTickets.length)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RECENT TICKETS */}
                        <div className="dh-panel">
                            <div className="dh-panel-header">
                                <h3 className="dh-panel-title">
                                    <FiInbox /> Recent Tickets
                                </h3>
                                <div className="dh-tab-switch">
                                    <button
                                        type="button"
                                        className={`dh-tab-btn ${ticketViewTab === "dept" ? "active" : ""}`}
                                        onClick={() => setTicketViewTab("dept")}
                                    >
                                        {empDept} Queue
                                    </button>
                                    <button
                                        type="button"
                                        className={`dh-tab-btn ${ticketViewTab === "mine" ? "active" : ""}`}
                                        onClick={() => setTicketViewTab("mine")}
                                    >
                                        My Tickets
                                    </button>
                                </div>
                            </div>

                            {loading && recentTicketsList.length === 0 ? (
                                <div className="dh-empty">Loading tickets...</div>
                            ) : recentTicketsList.length === 0 ? (
                                <div className="dh-empty">No tickets found in this view.</div>
                            ) : (
                                <div className="dh-list">
                                    {recentTicketsList.map((t) => (
                                        <div key={t.id} className="dh-list-item">
                                            <div className="dh-item-main">
                                                <span className="dh-item-title">
                                                    {t.id} — {t.subject}
                                                </span>
                                                <span className="dh-item-sub">
                                                    {t.category} • {t.emp_name} ({t.emp_department})
                                                </span>
                                            </div>
                                            <div className="dh-item-badges">
                                                <span className={`dh-pill ${(t.status || "Open").toLowerCase().replace(/\s+/g, "-")}`}>
                                                    {t.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="dh-col">
                        {/* UPCOMING HOLIDAYS */}
                        <div className="dh-panel">
                            <div className="dh-panel-header">
                                <h3 className="dh-panel-title">
                                    <FiCalendar /> Upcoming Holidays ({currentYear})
                                </h3>
                                <button
                                    type="button"
                                    className="dh-panel-link"
                                    onClick={() => onNavigate("Holiday Calendar")}
                                >
                                    Full Calendar <FiArrowRight size={13} />
                                </button>
                            </div>

                            {upcomingHolidays.length === 0 ? (
                                <div className="dh-empty">No remaining holidays for {currentYear}.</div>
                            ) : (
                                <div className="dh-list">
                                    {upcomingHolidays.map((h) => {
                                        const day = String(h.dateObj.getDate()).padStart(2, "0");
                                        const mon = MONTH_SHORT[h.dateObj.getMonth()];
                                        const countdown =
                                            h.diffDays === 0
                                                ? "Today"
                                                : h.diffDays === 1
                                                ? "Tomorrow"
                                                : `In ${h.diffDays} days`;
                                        return (
                                            <div key={h.id} className="dh-holiday-item">
                                                <div className="dh-holiday-left">
                                                    <div className="dh-holiday-badge">
                                                        <div>{day}</div>
                                                        <div>{mon}</div>
                                                    </div>
                                                    <div className="dh-item-main">
                                                        <span className="dh-item-title">{h.name}</span>
                                                        <span className="dh-item-sub">{h.holiday_type || "Public Holiday"}</span>
                                                    </div>
                                                </div>
                                                <span className="dh-holiday-countdown">{countdown}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* MY RECENT LEAVE APPLICATIONS */}
                        <div className="dh-panel">
                            <div className="dh-panel-header">
                                <h3 className="dh-panel-title">
                                    <FiClock /> My Recent Leave Requests
                                </h3>
                                <button
                                    type="button"
                                    className="dh-panel-link"
                                    onClick={() => onNavigate("Leave Apply")}
                                >
                                    Apply / Manage <FiArrowRight size={13} />
                                </button>
                            </div>

                            {myLeaves.length === 0 ? (
                                <div className="dh-empty">You have not applied for any leaves yet.</div>
                            ) : (
                                <div className="dh-list">
                                    {myLeaves.slice(0, 4).map((lv) => (
                                        <div key={lv.id} className="dh-list-item">
                                            <div className="dh-item-main">
                                                <span className="dh-item-title">
                                                    {lv.leave_type} ({lv.days}d)
                                                </span>
                                                <span className="dh-item-sub">
                                                    {lv.from_date} → {lv.to_date}
                                                </span>
                                            </div>
                                            <span className={`dh-pill ${(lv.status || "Pending").toLowerCase()}`}>
                                                {lv.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* TEAM HEADCOUNT (HR TEAM ONLY) */}
                        {isHrTeam && (
                            <div className="dh-panel">
                                <div className="dh-panel-header">
                                    <h3 className="dh-panel-title">
                                        <FiUsers /> Active Team Headcount ({activeEmployees.length})
                                    </h3>
                                    <button
                                        type="button"
                                        className="dh-panel-link"
                                        onClick={() => onNavigate("Employee Details")}
                                    >
                                        Employees <FiArrowRight size={13} />
                                    </button>
                                </div>

                                <div className="dh-dept-pills">
                                    {deptBreakdown.map(([dept, count]) => (
                                        <span key={dept} className="dh-dept-chip">
                                            <span>{dept}</span>
                                            <span className="dh-dept-count">{count}</span>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;
