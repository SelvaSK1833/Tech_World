import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FiChevronLeft, FiChevronRight, FiClock, FiUmbrella, FiCalendar } from "react-icons/fi";
import "../CSS/AttendanceDetails.css";
import { API_BASE_URL } from "../config/api";

const ATTENDANCE_API = `${API_BASE_URL}/attendance/`;
const HOLIDAYS_API = `${API_BASE_URL}/holidays/`;

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const AttendanceDetails = ({ loggedInUser }) => {
    const empId = loggedInUser?.emp_id || (loggedInUser?.id ? `TW${String(loggedInUser.id).padStart(4, "0")}` : "TW0001");
    const empName = loggedInUser?.emp_fullname || loggedInUser?.emp_firstname || "Employee";

    const now = new Date();
    const [viewYear, setViewYear] = useState(now.getFullYear());
    const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0-indexed
    const [attendanceToday, setAttendanceToday] = useState(null);
    const [monthLogs, setMonthLogs] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [selectedDayInfo, setSelectedDayInfo] = useState(null);

    const loadMonthData = async () => {
        try {
            const [attRes, holRes] = await Promise.all([
                axios.get(
                    `${ATTENDANCE_API}?emp_id=${encodeURIComponent(empId)}&year=${viewYear}&month=${viewMonth + 1}`,
                    { headers: { "Cache-Control": "no-cache" } }
                ),
                axios.get(`${HOLIDAYS_API}?year=${viewYear}`, {
                    headers: { "Cache-Control": "no-cache" },
                }),
            ]);
            setAttendanceToday(attRes.data?.today || null);
            setMonthLogs(Array.isArray(attRes.data?.month_logs) ? attRes.data.month_logs : []);
            setHolidays(Array.isArray(holRes.data) ? holRes.data : []);
        } catch (err) {
            console.error("Failed to fetch monthly attendance details:", err);
        }
    };

    useEffect(() => {
        loadMonthData();
        setSelectedDayInfo(null);
    }, [empId, viewYear, viewMonth]);

    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const handleNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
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

    const toDateKey = (year, monthIndex, day) =>
        `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    const logsByDate = useMemo(() => {
        const map = {};
        monthLogs.forEach((l) => {
            if (l.date) map[l.date] = l;
        });
        return map;
    }, [monthLogs]);

    const holidaysByDate = useMemo(() => {
        const map = {};
        holidays.forEach((h) => {
            if (h.date) map[h.date] = h;
        });
        return map;
    }, [holidays]);

    const calendarCells = useMemo(() => {
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

        const cells = [];

        // Leading days from previous month
        for (let i = firstDayOfWeek - 1; i >= 0; i--) {
            cells.push({
                key: `prev-${prevMonthDays - i}`,
                dayNum: String(prevMonthDays - i).padStart(2, "0"),
                isCurrentMonth: false,
                cellClass: "other-month",
            });
        }

        // Current month days
        for (let d = 1; d <= daysInMonth; d++) {
            const dateKey = toDateKey(viewYear, viewMonth, d);
            const cellDate = new Date(viewYear, viewMonth, d);
            cellDate.setHours(0, 0, 0, 0);

            const isToday = dateKey === todayKey;
            const isPast = cellDate < today;
            const isSunday = cellDate.getDay() === 0;
            const log = logsByDate[dateKey] || null;
            const holiday = holidaysByDate[dateKey] || null;

            let cellClass = "future";
            let code = "";
            let subLabel = "";
            let statusTitle = "";

            if (log && log.login_time) {
                const mins = log.worked_minutes;
                if (mins !== null && mins >= 480) {
                    cellClass = "present-full";
                    code = "P";
                    subLabel = formatDuration(mins);
                    statusTitle = `Present (${formatDuration(mins)})`;
                } else if (mins !== null && mins < 480) {
                    cellClass = "present-short";
                    code = "P";
                    subLabel = formatDuration(mins);
                    statusTitle = `Present - Below 8 hrs (${formatDuration(mins)})`;
                } else {
                    // Signed in, not yet signed out
                    if (isPast) {
                        cellClass = "present-short";
                        code = "P";
                        subLabel = "No Logout";
                        statusTitle = "Logged in without Logout";
                    } else {
                        cellClass = "present-short";
                        code = "P";
                        subLabel = formatTimeOnly(log.login_time);
                        statusTitle = `Logged in at ${formatTimeOnly(log.login_time)}`;
                    }
                }
            } else if (holiday) {
                cellClass = "holiday";
                code = "H";
                subLabel = holiday.name;
                statusTitle = `Holiday: ${holiday.name}`;
            } else if (isSunday) {
                cellClass = "weekend";
                code = "O";
                subLabel = "Off";
                statusTitle = "Weekly Off (Sunday)";
            } else if (isPast) {
                cellClass = "leave-absent";
                code = "Leave";
                subLabel = "Not Logged In";
                statusTitle = "Leave (Not Logged In)";
            } else if (isToday) {
                cellClass = "future";
                code = "-";
                subLabel = "Not Logged In";
                statusTitle = "Today - Not Logged In Yet";
            }

            cells.push({
                key: dateKey,
                dateKey,
                dayNum: String(d).padStart(2, "0"),
                isCurrentMonth: true,
                isToday,
                cellClass,
                code,
                subLabel,
                statusTitle,
                log,
                holiday,
            });
        }

        // Trailing days to complete the last week row
        const remainder = cells.length % 7;
        if (remainder !== 0) {
            const needed = 7 - remainder;
            for (let t = 1; t <= needed; t++) {
                cells.push({
                    key: `next-${t}`,
                    dayNum: String(t).padStart(2, "0"),
                    isCurrentMonth: false,
                    cellClass: "other-month",
                });
            }
        }

        return cells;
    }, [viewYear, viewMonth, logsByDate, holidaysByDate]);

    return (
        <div className="ad-container">
            {/* HEADER */}
            <div className="ad-header">
                <div className="ad-title-group">
                    <h2>Attendance Details</h2>
                    <p>
                        Monthly login &amp; logout calendar for <strong>{empName}</strong> ({empId}).
                    </p>
                </div>

                <div className="ad-legend">
                    <span className="ad-legend-item">
                        <span className="ad-dot green"></span> &ge; 8 hrs (Present)
                    </span>
                    <span className="ad-legend-item">
                        <span className="ad-dot orange"></span> &lt; 8 hrs (Short Hours)
                    </span>
                    <span className="ad-legend-item">
                        <span className="ad-dot red"></span> Leave (No Login)
                    </span>
                    <span className="ad-legend-item">
                        <span className="ad-dot holiday"></span> Holiday
                    </span>
                </div>
            </div>

            {/* FIXED OUTER PANEL */}
            <div className="ad-panel">
                {/* DAILY LOGIN & LOGOUT SUMMARY */}
                <div className="ad-daily-card">
                    <div className="ad-daily-header">
                        <div className="ad-daily-title">
                            <FiClock /> Daily Login &amp; Logout
                        </div>
                        <span
                            className={`ad-daily-pill ${
                                attendanceToday?.logout_time
                                    ? "signed-out"
                                    : attendanceToday?.login_time
                                    ? "signed-in"
                                    : "not-signed"
                            }`}
                        >
                            {attendanceToday?.status || "Not Signed In"}
                        </span>
                    </div>

                    <div className="ad-daily-grid">
                        <div className="ad-daily-stat">
                            <span className="ad-daily-label">Login Time</span>
                            <span className="ad-daily-val">{formatTimeOnly(attendanceToday?.login_time)}</span>
                        </div>
                        <div className="ad-daily-stat">
                            <span className="ad-daily-label">Logout Time</span>
                            <span className="ad-daily-val">{formatTimeOnly(attendanceToday?.logout_time)}</span>
                        </div>
                        <div className="ad-daily-stat">
                            <span className="ad-daily-label">Total Hours</span>
                            <span className="ad-daily-val">{formatDuration(attendanceToday?.worked_minutes)}</span>
                        </div>
                    </div>
                </div>

                <div className="ad-nav-bar">
                    <button type="button" className="ad-nav-btn" onClick={handlePrevMonth}>
                        <FiChevronLeft /> Prev
                    </button>
                    <h3 className="ad-month-heading">
                        {MONTH_NAMES[viewMonth]} {viewYear}
                    </h3>
                    <button type="button" className="ad-nav-btn" onClick={handleNextMonth}>
                        Next <FiChevronRight />
                    </button>
                </div>

                <div className="ad-calendar-wrap">
                    <div className="ad-weekdays-row">
                        {WEEKDAYS.map((w) => (
                            <div key={w} className="ad-weekday-cell">
                                {w}
                            </div>
                        ))}
                    </div>

                    <div className="ad-days-grid">
                        {calendarCells.map((cell) => (
                            <div
                                key={cell.key}
                                className={`ad-day-cell ${cell.cellClass} ${
                                    selectedDayInfo?.key === cell.key ? "selected" : ""
                                }`}
                                onClick={() => {
                                    if (cell.isCurrentMonth) setSelectedDayInfo(cell);
                                }}
                                title={cell.statusTitle || ""}
                            >
                                <div className="ad-day-top">
                                    <span className={`ad-day-num ${cell.isToday ? "today-badge" : ""}`}>
                                        {cell.dayNum}
                                    </span>
                                    {cell.holiday && (
                                        <span className="ad-day-icon">
                                            <FiUmbrella size={13} />
                                        </span>
                                    )}
                                    {cell.log?.login_time && !cell.holiday && (
                                        <span className="ad-day-icon">
                                            <FiClock size={12} />
                                        </span>
                                    )}
                                </div>

                                <div className="ad-day-center">{cell.code}</div>

                                <div className="ad-day-bottom">{cell.subLabel}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {selectedDayInfo && (
                    <div className="ad-selected-strip">
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "700" }}>
                            <FiCalendar />
                            <span>{selectedDayInfo.dateKey}</span>
                            <span>— {selectedDayInfo.statusTitle || "No record"}</span>
                        </div>
                        <div className="ad-selected-meta">
                            <span>
                                <strong>Login:</strong> {formatTimeOnly(selectedDayInfo.log?.login_time)}
                            </span>
                            <span>
                                <strong>Logout:</strong> {formatTimeOnly(selectedDayInfo.log?.logout_time)}
                            </span>
                            <span>
                                <strong>Worked:</strong> {formatDuration(selectedDayInfo.log?.worked_minutes)}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttendanceDetails;
