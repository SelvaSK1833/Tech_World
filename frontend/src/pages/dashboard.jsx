import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    FiChevronDown,
    FiChevronsRight,
    FiHome,
    FiLogOut,
    FiCalendar,
    FiUser,
    FiUsers,
    FiUserCheck,
    FiFileText,
    FiLifeBuoy,
    FiClipboard,
    FiCheckSquare,
} from "react-icons/fi";

import "../CSS/dashboard.css";
import { API_BASE_URL } from "../config/api";
import UsersPanel from "../components/UsersPanel";
import EmployeeDetails from "../components/EmployeeDetails";
import PersonalDetails from "../components/PersonalDetails";
import AccountDetails from "../components/AccountDetails";
import YourInformation from "../components/YourInformation";
import RaiseTicket from "../components/RaiseTicket";
import ViewTickets from "../components/ViewTickets";
import MyTickets from "../components/MyTickets";
import LeaveApply from "../components/LeaveApply";
import LeaveBalance from "../components/LeaveBalance";
import HolidayCalendar from "../components/HolidayCalendar";
import AttendanceDetails from "../components/AttendanceDetails";
import DashboardHome from "../components/DashboardHome";
import EmployeeAttendance from "../components/EmployeeAttendance";
import EmployeeLeave from "../components/EmployeeLeave";
import RaiseTask from "../components/RaiseTask";
import ViewTask from "../components/ViewTask";
import MyTasks from "../components/MyTasks";

const Dashboard = () => {
    const navigate = useNavigate();
    const [open, setOpen] = useState(true);
    const [selected, setSelected] = useState("Dashboard");
    const [membersOpen, setMembersOpen] = useState(false);
    const [ticketsOpen, setTicketsOpen] = useState(false);
    const [attendanceOpen, setAttendanceOpen] = useState(false);
    const [employeeLogOpen, setEmployeeLogOpen] = useState(false);
    const [taskOpen, setTaskOpen] = useState(false);
    const [preselectedLeaveType, setPreselectedLeaveType] = useState("");
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    // Retrieve logged-in user profile if available
    const [loggedInUser, setLoggedInUser] = useState(null);

    // Guard: Verify authentication on mount. If not authenticated, redirect to signin
    useEffect(() => {
        const token = localStorage.getItem("token");
        const user = localStorage.getItem("user");

        if (!token && !user) {
            navigate("/", { replace: true });
            return;
        }

        if (user) {
            try {
                setLoggedInUser(JSON.parse(user));
            } catch {
                setLoggedInUser(null);
            }
        }
    }, [navigate]);

    // Helper to resolve profile picture URL from Django backend
    const getProfileImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    const userProfilePic = loggedInUser?.emp_profile || loggedInUser?.emp_profile_picture;
    const profileImageUrl = userProfilePic ? getProfileImageUrl(userProfilePic) : null;
    const firstLetter = loggedInUser?.emp_fullname?.trim()
        ? loggedInUser.emp_fullname.trim()[0].toUpperCase()
        : loggedInUser?.emp_firstname?.trim()
        ? loggedInUser.emp_firstname.trim()[0].toUpperCase()
        : null;

    // Explicit Sign Out handler: completely clear storage and redirect
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.clear();
        navigate("/", { replace: true });
    };

    const isManagerOrAssManager = (() => {
        const des = (loggedInUser?.emp_designation || "").trim().toLowerCase();
        return des.includes("manager");
    })();

    const canViewUsers = (() => {
        const dept = (loggedInUser?.emp_department || "").trim().toLowerCase();
        const des = (loggedInUser?.emp_designation || "").trim().toLowerCase();
        const isItDept = dept === "it" || dept.startsWith("it ");
        const isAllowedRole = des.includes("manager") || des.includes("lead");
        return isItDept && isAllowedRole;
    })();

    const canViewMembers = (() => {
        const dept = (loggedInUser?.emp_department || "").trim().toLowerCase();
        const des = (loggedInUser?.emp_designation || "").trim().toLowerCase();
        const isHrDept = dept === "hr" || dept.includes("human");
        const isAllowedRole = des.includes("manager") || des.includes("lead");
        return isHrDept && isAllowedRole;
    })();

    const menuItems = [
        {
            Icon: FiHome,
            title: "Dashboard",
        },
        {
            Icon: FiCheckSquare,
            title: "Task",
            hasSubmenu: true,
            subItems: [
                {
                    title: "Raise Task",
                },
                {
                    title: "View Task",
                },
                {
                    title: "My Tasks",
                },
            ],
        },
        ...(isManagerOrAssManager
            ? [
                  {
                      Icon: FiClipboard,
                      title: "Employee Log",
                      hasSubmenu: true,
                      subItems: [
                          {
                              title: "Employee Attendance",
                          },
                          {
                              title: "Employee Leave",
                          },
                      ],
                  },
              ]
            : []),
        {
            Icon: FiCalendar,
            title: "Attendance",
            hasSubmenu: true,
            subItems: [
                {
                    title: "Leave Apply",
                },
                {
                    title: "Leave Balance",
                },
                {
                    title: "Holiday Calendar",
                },
                {
                    title: "Attendance Details",
                },
            ],
        },
        {
            Icon: FiLifeBuoy,
            title: "Tickets",
            hasSubmenu: true,
            subItems: [
                {
                    title: "Raise Tickets",
                },
                {
                    title: "View Tickets",
                },
                {
                    title: "View My Tickets",
                },
            ],
        },
        ...(canViewUsers
            ? [
                  {
                      Icon: FiUserCheck,
                      title: "Users",
                  },
              ]
            : []),
        ...(canViewMembers
            ? [
                  {
                      Icon: FiUsers,
                      title: "Members",
                      hasSubmenu: true,
                      subItems: [
                          {
                              title: "Employee Details",
                          },
                          {
                              title: "Personal Details",
                          },
                          {
                              title: "Account Details",
                          },
                      ],
                  },
              ]
            : []),
    ];

    return (
        <>
            <div className="dashboard-container">

                {/* SIDEBAR */}
                <nav className={`sidebar ${open ? "open" : "closed"}`}>

                    {/* TITLE / PROFILE */}
                    <div className="title-section">
                        <button
                            type="button"
                            className="title-button"
                            onClick={() => {
                                if (!open) setOpen(true);
                                setProfileMenuOpen((prev) => !prev);
                            }}
                            title="Click to view profile options"
                        >
                            <div className="profile-section">
                                <div className="profile-logo">
                                    {profileImageUrl ? (
                                        <img
                                            src={profileImageUrl}
                                            alt={loggedInUser?.emp_fullname || "Profile"}
                                            className="profile-avatar-img"
                                            onError={(e) => {
                                                e.target.style.display = "none";
                                                if (e.target.nextSibling) {
                                                    e.target.nextSibling.style.display = "flex";
                                                }
                                            }}
                                        />
                                    ) : null}
                                    <div
                                        className="profile-avatar-fallback"
                                        style={{ display: profileImageUrl ? "none" : "flex" }}
                                    >
                                        {firstLetter || <FiUser />}
                                    </div>
                                </div>

                                {open && (
                                    <div className="profile-info">
                                        <span className="profile-name">
                                            {loggedInUser?.emp_fullname || "Tech World"}
                                        </span>
                                        <span className="profile-plan">
                                            {loggedInUser?.emp_designation || "Admin"}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {open && (
                                <FiChevronDown
                                    className={`chevron ${profileMenuOpen ? "rotate" : ""}`}
                                />
                            )}
                        </button>

                        {/* PROFILE DROPDOWN MENU */}
                        {open && profileMenuOpen && (
                            <div className="profile-dropdown-menu">
                                <button
                                    type="button"
                                    className={`profile-dropdown-item ${
                                        selected === "Your Information" ? "active" : ""
                                    }`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelected("Your Information");
                                        setProfileMenuOpen(false);
                                    }}
                                >
                                    <FiFileText />
                                    <span>View Your Information</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* MENU */}
                    <div className="menu">
                        {menuItems.map((item) => {
                            const Icon = item.Icon;
                            const isSelected = selected === item.title;
                            const isMembers = item.title === "Members";
                            const isTickets = item.title === "Tickets";
                            const isAttendance = item.title === "Attendance";
                            const isEmployeeLog = item.title === "Employee Log";
                            const isTask = item.title === "Task";
                            const isMenuOpen = isMembers
                                ? membersOpen
                                : isTickets
                                ? ticketsOpen
                                : isAttendance
                                ? attendanceOpen
                                : isEmployeeLog
                                ? employeeLogOpen
                                : isTask
                                ? taskOpen
                                : false;
                            const isSubItemSelected = item.hasSubmenu && item.subItems?.some((sub) => sub.title === selected);

                            return (
                                <div key={item.title} className="menu-item-group">
                                    <button
                                        className={`menu-option ${
                                            isSelected || isSubItemSelected ? "selected" : ""
                                        }`}
                                        onClick={() => {
                                            if (item.hasSubmenu) {
                                                if (!open) {
                                                    setOpen(true);
                                                }
                                                if (isMembers) {
                                                    setMembersOpen((prev) => !prev);
                                                } else if (isTickets) {
                                                    setTicketsOpen((prev) => !prev);
                                                } else if (isAttendance) {
                                                    setAttendanceOpen((prev) => !prev);
                                                } else if (isEmployeeLog) {
                                                    setEmployeeLogOpen((prev) => !prev);
                                                } else if (isTask) {
                                                    setTaskOpen((prev) => !prev);
                                                }
                                            } else {
                                                setSelected(item.title);
                                            }
                                        }}
                                    >
                                        <div className="menu-icon">
                                            <Icon />
                                        </div>

                                        {open && (
                                            <span className="menu-title">
                                                {item.title}
                                            </span>
                                        )}

                                        {item.notifs && open && (
                                            <span className="notification">
                                                {item.notifs}
                                            </span>
                                        )}

                                        {item.hasSubmenu && open && (
                                            <FiChevronDown
                                                className={`menu-chevron ${isMenuOpen ? "rotate" : ""}`}
                                            />
                                        )}
                                    </button>

                                    {/* SUBMENU ACCORDION (SCROLL DOWN / SLIDE DOWN) */}
                                    {item.hasSubmenu && open && (
                                        <div className={`submenu-wrapper ${isMenuOpen ? "open" : ""}`}>
                                            {item.subItems.map((sub) => (
                                                <button
                                                    key={sub.title}
                                                    className={`submenu-option ${
                                                        selected === sub.title ? "selected" : ""
                                                    }`}
                                                    onClick={() => setSelected(sub.title)}
                                                >
                                                    <span className="submenu-bullet"></span>
                                                    <span className="submenu-title">{sub.title}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* SIDEBAR FOOTER (LOGOUT + TOGGLE) */}
                    <div className="sidebar-footer">
                        <button
                            type="button"
                            className="logout-button"
                            onClick={handleLogout}
                            title="Sign Out"
                        >
                            <div className="logout-icon">
                                <FiLogOut />
                            </div>
                            {open && <span className="logout-text">Sign Out</span>}
                        </button>

                        <button
                            type="button"
                            className="toggle-button"
                            onClick={() => setOpen(!open)}
                            title={open ? "Hide sidebar" : "Expand sidebar"}
                        >
                            <div className="toggle-content">
                                <div
                                    className={`toggle-icon ${
                                        open ? "rotate" : ""
                                    }`}
                                >
                                    <FiChevronsRight />
                                </div>

                                {open && (
                                    <span className="toggle-text">
                                        Hide
                                    </span>
                                )}
                            </div>
                        </button>
                    </div>

                </nav>

                {/* CONTENT */}
                <main className="content">
                    {selected === "Employee Details" && canViewMembers ? (
                        <EmployeeDetails />
                    ) : selected === "Personal Details" && canViewMembers ? (
                        <PersonalDetails />
                    ) : selected === "Account Details" && canViewMembers ? (
                        <AccountDetails />
                    ) : selected === "Users" && canViewUsers ? (
                        <UsersPanel />
                    ) : selected === "Your Information" ? (
                        <YourInformation loggedInUser={loggedInUser} />
                    ) : selected === "Raise Tickets" ? (
                        <RaiseTicket loggedInUser={loggedInUser} />
                    ) : selected === "View My Tickets" || selected === "My Tickets" ? (
                        <MyTickets loggedInUser={loggedInUser} />
                    ) : selected === "View Tickets" || selected === "Tickets" ? (
                        <ViewTickets loggedInUser={loggedInUser} />
                    ) : selected === "Leave Apply" || selected === "Attendance" ? (
                        <LeaveApply loggedInUser={loggedInUser} initialLeaveType={preselectedLeaveType} />
                    ) : selected === "Leave Balance" ? (
                        <LeaveBalance
                            loggedInUser={loggedInUser}
                            onApplyLeave={(type) => {
                                setPreselectedLeaveType(type || "");
                                setSelected("Leave Apply");
                            }}
                        />
                    ) : selected === "Holiday Calendar" ? (
                        <HolidayCalendar loggedInUser={loggedInUser} />
                    ) : selected === "Attendance Details" ? (
                        <AttendanceDetails loggedInUser={loggedInUser} />
                    ) : selected === "Employee Attendance" ? (
                        <EmployeeAttendance loggedInUser={loggedInUser} />
                    ) : selected === "Employee Leave" ? (
                        <EmployeeLeave loggedInUser={loggedInUser} />
                    ) : selected === "Raise Task" || selected === "Task" ? (
                        <RaiseTask loggedInUser={loggedInUser} />
                    ) : selected === "View Task" ? (
                        <ViewTask loggedInUser={loggedInUser} />
                    ) : selected === "My Tasks" ? (
                        <MyTasks loggedInUser={loggedInUser} />
                    ) : selected === "Dashboard" ? (
                        <DashboardHome
                            loggedInUser={loggedInUser}
                            onNavigate={(target) => {
                                if (["Raise Tickets", "View Tickets", "View My Tickets"].includes(target)) {
                                    setTicketsOpen(true);
                                } else if (["Leave Apply", "Leave Balance", "Holiday Calendar", "Attendance Details"].includes(target)) {
                                    setAttendanceOpen(true);
                                } else if (["Raise Task", "View Task", "My Tasks"].includes(target)) {
                                    setTaskOpen(true);
                                } else if (["Employee Details", "Personal Details", "Account Details"].includes(target)) {
                                    setMembersOpen(true);
                                }
                                setSelected(target);
                            }}
                        />
                    ) : (
                        <h1>{selected}</h1>
                    )}
                </main>

            </div>
        </>
    );
};

export default Dashboard;