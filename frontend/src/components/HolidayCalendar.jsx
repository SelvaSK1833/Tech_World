import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FiPlus, FiTrash2, FiX } from "react-icons/fi";
import "../CSS/HolidayCalendar.css";
import { API_BASE_URL } from "../config/api";

const HOLIDAYS_API = `${API_BASE_URL}/holidays/`;

const MONTH_SHORT = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
    "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const HolidayCalendar = ({ loggedInUser }) => {
    const currentYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(currentYear >= 2025 ? currentYear : 2026);
    const [holidays, setHolidays] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);

    // Add Holiday Form
    const [newDate, setNewDate] = useState("");
    const [newName, setNewName] = useState("");
    const [newType, setNewType] = useState("Public Holiday");
    const [saving, setSaving] = useState(false);

    // Only HR team Managers and Ass.Managers can add/manage holidays
    const canManageHolidays = (() => {
        const dept = (loggedInUser?.emp_department || "").trim().toLowerCase();
        const des = (loggedInUser?.emp_designation || "").trim().toLowerCase();
        const isHrDept = dept === "hr" || dept.includes("human");
        const isMgrOrAssMgr = des.includes("manager");
        return isHrDept && isMgrOrAssMgr;
    })();

    const loadHolidays = async () => {
        try {
            const res = await axios.get(`${HOLIDAYS_API}?year=${selectedYear}`, {
                headers: { "Cache-Control": "no-cache" },
            });
            setHolidays(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Failed to fetch holidays:", err);
        }
    };

    useEffect(() => {
        loadHolidays();
    }, [selectedYear]);

    const holidaysByMonth = useMemo(() => {
        const grouped = Array.from({ length: 12 }, () => []);
        holidays.forEach((h) => {
            if (!h.date) return;
            const d = new Date(`${h.date}T00:00:00`);
            if (!Number.isNaN(d.getTime()) && d.getFullYear() === selectedYear) {
                grouped[d.getMonth()].push({
                    ...h,
                    dayStr: String(d.getDate()).padStart(2, "0"),
                    weekday: WEEKDAYS[d.getDay()],
                });
            }
        });
        grouped.forEach((list) => list.sort((a, b) => a.date.localeCompare(b.date)));
        return grouped;
    }, [holidays, selectedYear]);

    const handleAddHoliday = async (e) => {
        e.preventDefault();
        if (!newDate || !newName.trim()) return;
        setSaving(true);
        try {
            await axios.post(HOLIDAYS_API, {
                year: new Date(`${newDate}T00:00:00`).getFullYear(),
                date: newDate,
                name: newName.trim(),
                holiday_type: newType,
            });
            setShowAddModal(false);
            setNewDate("");
            setNewName("");
            setNewType("Public Holiday");
            await loadHolidays();
        } catch (err) {
            console.error("Failed to add holiday:", err);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteHoliday = async (id) => {
        try {
            await axios.delete(`${HOLIDAYS_API}${id}/`);
            await loadHolidays();
        } catch (err) {
            console.error("Failed to delete holiday:", err);
        }
    };

    return (
        <div className="hc-container">
            {/* HEADER */}
            <div className="hc-header">
                <div className="hc-title-group">
                    <h2>Holiday Calendar</h2>
                    <p>Official company holidays and observances for {selectedYear}.</p>
                </div>

                <div className="hc-actions">
                    {canManageHolidays && (
                        <button
                            type="button"
                            className="hc-btn-add"
                            onClick={() => {
                                setNewDate(`${selectedYear}-01-01`);
                                setShowAddModal(true);
                            }}
                        >
                            <FiPlus size={14} />
                            <span>Add Holiday</span>
                        </button>
                    )}

                    <select
                        className="hc-year-select"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                    >
                        <option value={2025}>2025</option>
                        <option value={2026}>2026</option>
                        <option value={2027}>2027</option>
                    </select>
                </div>
            </div>

            {/* 12-MONTH GRID PANEL */}
            <div className="hc-scroll-panel">
                <div className="hc-months-grid">
                    {MONTH_SHORT.map((monthLabel, idx) => {
                        const monthHolidays = holidaysByMonth[idx];
                        return (
                            <div key={monthLabel} className="hc-month-card">
                                <div className="hc-month-title">
                                    {monthLabel} {selectedYear}
                                </div>

                                {monthHolidays.length === 0 ? (
                                    <div className="hc-no-holidays">No Holidays</div>
                                ) : (
                                    <div className="hc-holiday-list">
                                        {monthHolidays.map((h) => (
                                            <div key={h.id} className="hc-holiday-row">
                                                <div className="hc-holiday-left">
                                                    <div className="hc-holiday-date-box">
                                                        <span className="hc-holiday-day-num">{h.dayStr}</span>
                                                        <span className="hc-holiday-weekday">{h.weekday}</span>
                                                    </div>
                                                    <div className="hc-holiday-info">
                                                        <span className="hc-holiday-name">{h.name}</span>
                                                        {h.holiday_type && (
                                                            <span className="hc-holiday-type">{h.holiday_type}</span>
                                                        )}
                                                    </div>
                                                </div>

                                                {canManageHolidays && (
                                                    <button
                                                        type="button"
                                                        className="hc-holiday-delete"
                                                        onClick={() => handleDeleteHoliday(h.id)}
                                                        title="Remove holiday"
                                                    >
                                                        <FiTrash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ADD HOLIDAY MODAL */}
            {showAddModal && (
                <div className="hc-modal-overlay">
                    <div className="hc-modal-box">
                        <div className="hc-modal-header">
                            <h3>Add Holiday</h3>
                            <button
                                type="button"
                                className="hc-modal-close"
                                onClick={() => setShowAddModal(false)}
                            >
                                <FiX />
                            </button>
                        </div>

                        <form className="hc-modal-form" onSubmit={handleAddHoliday}>
                            <div className="hc-form-group">
                                <label>Holiday Date</label>
                                <input
                                    type="date"
                                    value={newDate}
                                    onChange={(e) => setNewDate(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="hc-form-group">
                                <label>Holiday Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Pongal, Christmas..."
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="hc-form-group">
                                <label>Category</label>
                                <select value={newType} onChange={(e) => setNewType(e.target.value)}>
                                    <option value="Public Holiday">Public Holiday</option>
                                    <option value="National Holiday">National Holiday</option>
                                    <option value="Festival Holiday">Festival Holiday</option>
                                    <option value="Restricted Holiday">Restricted Holiday</option>
                                </select>
                            </div>

                            <div className="hc-modal-footer">
                                <button
                                    type="button"
                                    className="lb-btn-apply"
                                    onClick={() => setShowAddModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="hc-btn-add"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Holiday"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HolidayCalendar;
