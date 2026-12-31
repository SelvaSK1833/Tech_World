import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
    FiUser,
    FiMapPin,
    FiCreditCard,
    FiShield,
    FiFileText,
    FiCheckCircle,
    FiAlertCircle,
    FiLock,
    FiEye,
    FiUploadCloud,
    FiSave,
} from "react-icons/fi";
import "../CSS/YourInformation.css";
import { API_BASE_URL } from "../config/api";

const API_BASE = API_BASE_URL;

const SECTIONS = [
    { id: "personal-section", label: "Personal Details", icon: FiUser },
    { id: "address-section", label: "Address Details", icon: FiMapPin },
    { id: "bank-section", label: "Bank & Account", icon: FiCreditCard },
    { id: "statutory-section", label: "Statutory Details", icon: FiShield },
    { id: "documents-section", label: "Documents & Verification", icon: FiFileText },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const GENDERS = ["Male", "Female", "Other"];
const MARITAL_STATUSES = ["Single", "Married", "Divorced", "Widowed"];
const BANK_TYPES = ["Savings", "Current", "Salary"];

const YourInformation = ({ loggedInUser }) => {
    const userDept = (loggedInUser?.emp_department || "").toLowerCase();
    const userDesig = (loggedInUser?.emp_designation || "").toLowerCase();

    // 1. Role identification:
    // HR is explicitly staff from HR department or with HR designation
    const isHR = Boolean(
        userDept.includes("hr") ||
        userDesig.includes("hr") ||
        userDept === "human resources" ||
        userDesig.includes("human resources")
    );

    // Admin is staff from Admin department/designation or superuser (and not HR)
    const isAdmin = Boolean(
        !isHR && (
            userDept.includes("admin") ||
            userDesig.includes("admin") ||
            loggedInUser?.is_superuser
        )
    );

    const isHrOrAdmin = isHR || isAdmin;

    const targetEmpId = loggedInUser?.emp_id || "";


    // Records IDs
    const [personalRecordId, setPersonalRecordId] = useState(null);
    const [accountRecordId, setAccountRecordId] = useState(null);

    // Form states
    const [personalForm, setPersonalForm] = useState({
        emp_id: "",
        emp_full_name: "",
        gender: "",
        date_of_birth: "",
        blood_group: "",
        height: "",
        weight: "",
        father_name: "",
        mother_name: "",
        marital_status: "Single",
        spouse_name: "",
        religion: "",
        nationality: "Indian",
        international_employee: false,
        physically_challenged: false,
        identification_mark: "",
        current_address: "",
        permanent_address: "",
        emergency_contact_number: "",
        education_details: "",
        is_submitted: false,
    });

    const [accountForm, setAccountForm] = useState({
        name_in_bank: "",
        bank_name: "",
        bank_branch: "",
        bank_account_number: "",
        bank_ifsc: "",
        bank_type: "Savings",
        uan_number: "",
        pf_join_date: "",
        pf_number: "",
        pan_card_number: "",
        name_in_pan_card: "",
        aadhar_card_no: "",
        name_in_aadhar_card: "",
        bank_is_verified: false,
        aadhar_is_verified: false,
        pan_is_verified: false,
        uan_is_verified: false,
        bank_passbook_copy: null,
        aadhar_copy: null,
        pan_copy: null,
        uan_card_copy: null,
        is_submitted: false,
    });

    // New file uploads
    const [fileUploads, setFileUploads] = useState({
        bank_passbook_copy: null,
        aadhar_copy: null,
        pan_copy: null,
        uan_card_copy: null,
    });

    // Loading & messaging states
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: "", text: "" });

    // Scrollspy active section
    const [activeSection, setActiveSection] = useState("personal-section");
    const formRef = useRef(null);

    // Quick address copy helper
    const [sameAsCurrent, setSameAsCurrent] = useState(false);


    // Auto-dismiss notification after 5 seconds
    useEffect(() => {
        if (feedback.text) {
            const timer = setTimeout(() => {
                setFeedback({ type: "", text: "" });
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [feedback]);

    // Fetch personal & account details for target employee
    const fetchEmployeeData = async (empId) => {
        if (!empId) return;
        setLoading(true);
        setFeedback({ type: "", text: "" });

        try {
            // 1. Fetch personal details
            const personalRes = await axios.get(`${API_BASE}/employee-personal-details/?emp_id=${empId}`);
            if (personalRes.data && personalRes.data.length > 0) {
                const p = personalRes.data[0];
                setPersonalRecordId(p.id);
                setPersonalForm({
                    emp_id: p.emp_id || empId,
                    emp_full_name: p.emp_full_name || loggedInUser?.emp_fullname || "",
                    gender: p.gender || "",
                    date_of_birth: p.date_of_birth || "",
                    blood_group: p.blood_group || "",
                    height: p.height || "",
                    weight: p.weight || "",
                    father_name: p.father_name || "",
                    mother_name: p.mother_name || "",
                    marital_status: p.marital_status || "Single",
                    spouse_name: p.spouse_name || "",
                    religion: p.religion || "",
                    nationality: p.nationality || "Indian",
                    international_employee: Boolean(p.international_employee),
                    physically_challenged: Boolean(p.physically_challenged),
                    identification_mark: p.identification_mark || "",
                    current_address: p.current_address || "",
                    permanent_address: p.permanent_address || "",
                    emergency_contact_number: p.emergency_contact_number || "",
                    education_details: p.education_details || "",
                    is_submitted: Boolean(p.is_submitted),
                });
            }

            // 2. Fetch account details
            const accountRes = await axios.get(`${API_BASE}/employee-account-details/?emp_id=${empId}`);
            if (accountRes.data && accountRes.data.length > 0) {
                    const a = accountRes.data[0];
                    setAccountRecordId(a.id);
                    setAccountForm({
                        name_in_bank: a.name_in_bank || "",
                        bank_name: a.bank_name || "",
                        bank_branch: a.bank_branch || "",
                        bank_account_number: a.bank_account_number || "",
                        bank_ifsc: a.bank_ifsc || "",
                        bank_type: a.bank_type || "Savings",
                        uan_number: a.uan_number || "",
                        pf_join_date: a.pf_join_date || "",
                        pf_number: a.pf_number || "",
                        pan_card_number: a.pan_card_number || "",
                        name_in_pan_card: a.name_in_pan_card || "",
                        aadhar_card_no: a.aadhar_card_no || "",
                        name_in_aadhar_card: a.name_in_aadhar_card || "",
                        bank_is_verified: Boolean(a.bank_is_verified),
                        aadhar_is_verified: Boolean(a.aadhar_is_verified),
                        pan_is_verified: Boolean(a.pan_is_verified),
                        uan_is_verified: Boolean(a.uan_is_verified),
                        bank_passbook_copy: a.bank_passbook_copy || null,
                        aadhar_copy: a.aadhar_copy || null,
                        pan_copy: a.pan_copy || null,
                        uan_card_copy: a.uan_card_copy || null,
                        is_submitted: Boolean(a.is_submitted),
                    });
                }
        } catch (err) {
            console.error("Failed to load employee details:", err);
            setFeedback({
                type: "error",
                text: "Failed to load employee information. Please check backend connection.",
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEmployeeData(targetEmpId || loggedInUser?.emp_id);
    }, [targetEmpId]);

    // Check locked states:
    // Once submitted and saved, NO ONE can edit the data on YourInformation.
    // Any subsequent edits must be done via Personal Details and Account Details tabs.
    const isPersonalLocked = Boolean(personalForm.is_submitted);
    const isAccountLocked = Boolean(accountForm.is_submitted);
    const isProfileLocked = isPersonalLocked && isAccountLocked;
    const canEditPF = isHR && !Boolean(accountForm?.is_submitted);

    // Scrollspy scroll detection inside the scrollable form
    useEffect(() => {
        const formEl = formRef.current;
        if (!formEl) return;

        const handleScroll = () => {
            const sectionElements = SECTIONS.map((sec) => document.getElementById(sec.id)).filter(Boolean);
            const scrollPos = formEl.scrollTop + 100;

            for (let i = sectionElements.length - 1; i >= 0; i--) {
                const el = sectionElements[i];
                if (el.offsetTop <= scrollPos) {
                    setActiveSection(SECTIONS[i].id);
                    break;
                }
            }
        };

        formEl.addEventListener("scroll", handleScroll, { passive: true });
        return () => formEl.removeEventListener("scroll", handleScroll);
    }, [loading]);

    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        const formEl = formRef.current;
        if (el && formEl) {
            formEl.scrollTo({
                top: Math.max(0, el.offsetTop - 12),
                behavior: "smooth",
            });
            setActiveSection(id);
        }
    };

    // Form change handlers
    const handlePersonalChange = (e) => {
        if (isPersonalLocked) return;
        const { name, value, type, checked } = e.target;
        setPersonalForm((prev) => {
            const updated = {
                ...prev,
                [name]: type === "checkbox" ? checked : value,
            };
            if (sameAsCurrent && name === "current_address") {
                updated.permanent_address = value;
            }
            if (name === "marital_status" && value !== "Married") {
                updated.spouse_name = "";
            }
            return updated;
        });
    };

    const handleSameAddress = (e) => {
        if (isPersonalLocked) return;
        const checked = e.target.checked;
        setSameAsCurrent(checked);
        if (checked) {
            setPersonalForm((prev) => ({
                ...prev,
                permanent_address: prev.current_address,
            }));
        }
    };

    const handleAccountChange = (e) => {
        if (isAccountLocked) return;
        const { name, value, type, checked } = e.target;
        setAccountForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleFileChange = (e, field) => {
        if (isAccountLocked) return;
        const file = e.target.files[0];
        if (file) {
            setFileUploads((prev) => ({
                ...prev,
                [field]: file,
            }));
        }
    };

    const resolveFileUrl = (path) => {
        if (!path) return "#";
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        return `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
    };

    // Save and submit handler
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isPersonalLocked && isAccountLocked) {
            return;
        }
        setSaving(true);
        setFeedback({ type: "", text: "" });

        try {
            const willBeSubmitted = true;

            // 1. Save Personal Details (if user can edit personal)
            if (!isPersonalLocked) {
                const personalPayload = {
                    ...personalForm,
                    is_submitted: willBeSubmitted,
                };

                if (personalRecordId) {
                    await axios.put(
                        `${API_BASE}/employee-personal-details/${personalRecordId}/`,
                        personalPayload
                    );
                }
            }

            // 2. Save Account Details (if account not locked)
            if (!isAccountLocked) {
                const accountPayload = new FormData();
                Object.keys(accountForm).forEach((key) => {
                    if (["bank_passbook_copy", "aadhar_copy", "pan_copy", "uan_card_copy"].includes(key)) {
                        return;
                    }
                    accountPayload.append(key, accountForm[key]);
                });

                accountPayload.set("is_submitted", willBeSubmitted);

                // Append any new uploaded files
                Object.keys(fileUploads).forEach((key) => {
                    if (fileUploads[key]) {
                        accountPayload.append(key, fileUploads[key]);
                    }
                });

                if (accountRecordId) {
                    await axios.put(
                        `${API_BASE}/employee-account-details/${accountRecordId}/`,
                        accountPayload,
                        {
                            headers: { "Content-Type": "multipart/form-data" },
                        }
                    );
                }
            }

            // Reset file upload states
            setFileUploads({
                bank_passbook_copy: null,
                aadhar_copy: null,
                pan_copy: null,
                uan_card_copy: null,
            });

            // Refresh data
            await fetchEmployeeData(targetEmpId || loggedInUser?.emp_id);

            setFeedback({
                type: "success",
                text: "All information has been saved successfully! Your profile is now locked on this page. For any further edits, please use the Personal Details or Account Details tabs.",
            });
        } catch (err) {
            console.error("Failed to save information:", err);
            setFeedback({
                type: "error",
                text: "Failed to save information. Please ensure all required fields are filled correctly.",
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="your-info-loading">
                <div className="info-spinner"></div>
                <p>Loading your information...</p>
            </div>
        );
    }

    return (
        <div className="your-info-container">
            {/* TOP HEADER */}
            <div className="your-info-header">
                <div className="your-info-title-group">
                    <h2>Employee Information Profile</h2>
                </div>
            </div>

            {/* NOTIFICATION FEEDBACK */}
            {feedback.text && (
                <div className={`info-feedback-banner ${feedback.type}`}>
                    {feedback.type === "success" ? <FiCheckCircle /> : <FiAlertCircle />}
                    <span>{feedback.text}</span>
                </div>
            )}

            {/* STICKY SCROLLSPY NAVIGATION */}
            <div className="scrollspy-nav-bar">
                {SECTIONS.map((sec) => {
                    const Icon = sec.icon;
                    const isActive = activeSection === sec.id;

                    return (
                        <button
                            key={sec.id}
                            type="button"
                            className={`scrollspy-nav-item ${isActive ? "active" : ""}`}
                            onClick={() => scrollToSection(sec.id)}
                        >
                            <Icon className="nav-icon" />
                            <span>{sec.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* MAIN FORM */}
            <form ref={formRef} onSubmit={handleSubmit} className="your-info-form">
                {/* 1. PERSONAL DETAILS */}
                <section id="personal-section" className="info-card-section">
                    <div className="section-header">
                        <div className="section-title-wrap">
                            <FiUser className="section-icon" />
                            <h3>1. Personal Details</h3>
                        </div>
                    </div>

                    <div className="info-grid">
                        <div className="form-field">
                            <label>Employee ID</label>
                            <input
                                type="text"
                                value={personalForm.emp_id || targetEmpId}
                                disabled
                                className="input-readonly"
                            />
                        </div>

                        <div className="form-field">
                            <label>Full Name</label>
                            <input
                                type="text"
                                value={personalForm.emp_full_name}
                                disabled
                                className="input-readonly"
                            />
                        </div>

                        {/* GENDER COLUMN */}
                        <div className="form-field">
                            <label>Gender <span className="req">*</span></label>
                            <select
                                name="gender"
                                required
                                value={personalForm.gender}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                            >
                                <option value="">-- Select Gender --</option>
                                {GENDERS.map((g) => (
                                    <option key={g} value={g}>{g}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-field">
                            <label>Date of Birth <span className="req">*</span></label>
                            <input
                                type="date"
                                name="date_of_birth"
                                required
                                value={personalForm.date_of_birth}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                            />
                        </div>

                        <div className="form-field">
                            <label>Blood Group <span className="req">*</span></label>
                            <select
                                name="blood_group"
                                required
                                value={personalForm.blood_group}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                            >
                                <option value="">-- Select Blood Group --</option>
                                {BLOOD_GROUPS.map((bg) => (
                                    <option key={bg} value={bg}>{bg}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-field">
                            <label>Height</label>
                            <input
                                type="text"
                                name="height"
                                placeholder="e.g. 175 cm"
                                value={personalForm.height}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label>Weight</label>
                            <input
                                type="text"
                                name="weight"
                                placeholder="e.g. 70 kg"
                                value={personalForm.weight}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label>Father's Name</label>
                            <input
                                type="text"
                                name="father_name"
                                placeholder="Father's full name"
                                value={personalForm.father_name}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label>Mother's Name</label>
                            <input
                                type="text"
                                name="mother_name"
                                placeholder="Mother's full name"
                                value={personalForm.mother_name}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        {/* MARITAL STATUS */}
                        <div className="form-field">
                            <label>Marital Status <span className="req">*</span></label>
                            <select
                                name="marital_status"
                                required
                                value={personalForm.marital_status}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                            >
                                {MARITAL_STATUSES.map((ms) => (
                                    <option key={ms} value={ms}>{ms}</option>
                                ))}
                            </select>
                        </div>

                        {/* SPOUSE NAME (HUSBAND / WIFE) - CONDITIONALLY SHOWN IF MARRIED */}
                        {personalForm.marital_status === "Married" && (
                            <div className="form-field">
                                <label>
                                    Spouse Name (Husband / Wife) <span className="req">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="spouse_name"
                                    required={personalForm.marital_status === "Married"}
                                    placeholder="Enter spouse full name"
                                    value={personalForm.spouse_name}
                                    onChange={handlePersonalChange}
                                    disabled={isPersonalLocked}
                                    autoComplete="off"
                                />
                            </div>
                        )}

                        <div className="form-field">
                            <label>Religion</label>
                            <input
                                type="text"
                                name="religion"
                                placeholder="e.g. Hindu, Christian, Muslim, etc."
                                value={personalForm.religion}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label>Nationality</label>
                            <input
                                type="text"
                                name="nationality"
                                value={personalForm.nationality}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field">
                            <label>Emergency Contact Number <span className="req">*</span></label>
                            <input
                                type="tel"
                                name="emergency_contact_number"
                                required
                                placeholder="10-digit emergency phone"
                                value={personalForm.emergency_contact_number}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                            />
                        </div>

                        <div className="form-field span-2">
                            <label>Identification Mark</label>
                            <input
                                type="text"
                                name="identification_mark"
                                placeholder="e.g. Mole on right cheek, scar on left wrist"
                                value={personalForm.identification_mark}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field span-2">
                            <label>Education Details</label>
                            <textarea
                                name="education_details"
                                rows="3"
                                placeholder="Degree, College/University, Year of Passing, Major (e.g. B.Tech CSE, Anna University, 2024)"
                                value={personalForm.education_details}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="form-field-checkboxes span-2">
                            <label className="checkbox-container">
                                <input
                                    type="checkbox"
                                    name="international_employee"
                                    checked={personalForm.international_employee}
                                    onChange={handlePersonalChange}
                                    disabled={isPersonalLocked}
                                />
                                <span>International / Expat Employee</span>
                            </label>

                            <label className="checkbox-container">
                                <input
                                    type="checkbox"
                                    name="physically_challenged"
                                    checked={personalForm.physically_challenged}
                                    onChange={handlePersonalChange}
                                    disabled={isPersonalLocked}
                                />
                                <span>Physically Challenged / Differently Abled</span>
                            </label>
                        </div>
                    </div>
                </section>

                {/* 2. ADDRESS DETAILS */}
                <section id="address-section" className="info-card-section">
                    <div className="section-header">
                        <div className="section-title-wrap">
                            <FiMapPin className="section-icon" />
                            <h3>2. Address Details</h3>
                        </div>
                    </div>

                    <div className="info-grid">
                        <div className="form-field span-2">
                            <label>Current Residential Address <span className="req">*</span></label>
                            <textarea
                                name="current_address"
                                required
                                rows="3"
                                placeholder="Door No, Street Name, Area, City, State, PIN Code"
                                value={personalForm.current_address}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked}
                                autoComplete="off"
                            />
                        </div>

                        <div className="form-field-checkboxes span-2">
                            <label className="checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={sameAsCurrent}
                                    onChange={handleSameAddress}
                                    disabled={isPersonalLocked}
                                />
                                <span>Permanent address is the same as current address</span>
                            </label>
                        </div>

                        <div className="form-field span-2">
                            <label>Permanent Residential Address <span className="req">*</span></label>
                            <textarea
                                name="permanent_address"
                                required
                                rows="3"
                                placeholder="Permanent Home Address, City, State, PIN Code"
                                value={personalForm.permanent_address}
                                onChange={handlePersonalChange}
                                disabled={isPersonalLocked || sameAsCurrent}
                                autoComplete="off"
                            />
                        </div>
                    </div>
                </section>

                {/* 3. BANK & ACCOUNT DETAILS */}
                <section id="bank-section" className="info-card-section">
                            <div className="section-header">
                                <div className="section-title-wrap">
                                    <FiCreditCard className="section-icon" />
                                    <h3>3. Bank & Account Details</h3>
                                </div>
                            </div>

                            <div className="info-grid">
                                <div className="form-field">
                                    <label>Account Holder Name (As in Bank) <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="name_in_bank"
                                        required
                                        placeholder="e.g. John Doe"
                                        value={accountForm.name_in_bank}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Bank Name <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="bank_name"
                                        required
                                        placeholder="e.g. HDFC Bank, SBI, ICICI"
                                        value={accountForm.bank_name}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Bank Branch</label>
                                    <input
                                        type="text"
                                        name="bank_branch"
                                        placeholder="e.g. T. Nagar, Chennai"
                                        value={accountForm.bank_branch}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                        required
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Bank Account Number <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="bank_account_number"
                                        required
                                        placeholder="e.g. 50100456789123"
                                        value={accountForm.bank_account_number}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Bank IFSC Code <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="bank_ifsc"
                                        required
                                        placeholder="e.g. HDFC0001234"
                                        value={accountForm.bank_ifsc}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Account Type <span className="req">*</span></label>
                                    <select
                                        name="bank_type"
                                        required
                                        value={accountForm.bank_type}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                    >
                                        {BANK_TYPES.map((bt) => (
                                            <option key={bt} value={bt}>{bt}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </section>

                        {/* 4. STATUTORY DETAILS */}
                        <section id="statutory-section" className="info-card-section">
                            <div className="section-header">
                                <div className="section-title-wrap">
                                    <FiShield className="section-icon" />
                                    <h3>4. Statutory & Government Identification</h3>
                                </div>
                            </div>

                            <div className="info-grid">
                                <div className="form-field">
                                    <label>PAN Card Number <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="pan_card_number"
                                        required
                                        placeholder="e.g. ABCDE1234F"
                                        maxLength="10"
                                        value={accountForm.pan_card_number}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Name on PAN Card <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="name_in_pan_card"
                                        required
                                        placeholder="Full name as printed on PAN"
                                        value={accountForm.name_in_pan_card}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Aadhar Card Number <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="aadhar_card_no"
                                        required
                                        placeholder="12-digit Aadhar Number"
                                        maxLength="12"
                                        value={accountForm.aadhar_card_no}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Name on Aadhar Card <span className="req">*</span></label>
                                    <input
                                        type="text"
                                        name="name_in_aadhar_card"
                                        required
                                        placeholder="Full name as printed on Aadhar"
                                        value={accountForm.name_in_aadhar_card}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                <div className="form-field">
                                    <label>UAN Number</label>
                                    <input
                                        type="text"
                                        name="uan_number"
                                        placeholder="Universal Account Number"
                                        value={accountForm.uan_number}
                                        onChange={handleAccountChange}
                                        disabled={isAccountLocked}
                                        autoComplete="off"
                                    />
                                </div>

                                {/* PF NUMBER - ONLY HR CAN ENTER */}
                                <div className="form-field">
                                    <label>
                                        Provident Fund (PF) Number
                                        {!canEditPF && <span className="hr-only-badge">Only HR can enter</span>}
                                    </label>
                                    <input
                                        type="text"
                                        name="pf_number"
                                        placeholder={canEditPF ? "PF Account Number" : "Restricted: HR managed"}
                                        value={accountForm.pf_number}
                                        onChange={handleAccountChange}
                                        disabled={!canEditPF}
                                        autoComplete="off"
                                    />
                                </div>

                                {/* PF JOIN DATE - ONLY HR CAN ENTER */}
                                <div className="form-field">
                                    <label>
                                        PF Join Date
                                        {!canEditPF && <span className="hr-only-badge">Only HR can enter</span>}
                                    </label>
                                    <input
                                        type="date"
                                        name="pf_join_date"
                                        value={accountForm.pf_join_date}
                                        onChange={handleAccountChange}
                                        disabled={!canEditPF}
                                        autoComplete="off"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* 5. DOCUMENTS UPLOAD & VERIFICATION */}
                        <section id="documents-section" className="info-card-section">
                            <div className="section-header">
                                <div className="section-title-wrap">
                                    <FiFileText className="section-icon" />
                                    <h3>5. Documents & Verification Status</h3>
                                </div>
                            </div>

                            <p className="doc-instructions">
                                Upload clean PDF, JPG, or PNG scans of your original documents.
                                {isHR
                                    ? " As an HR manager, you can inspect each document and tick the verification checkbox to approve."
                                    : " Document approvals are verified exclusively by the Human Resources (HR) department."}
                            </p>

                            <div className="doc-grid">
                                {/* 1. BANK PASSBOOK */}
                                <div className="doc-card">
                                    <div className="doc-card-header">
                                        <span className="doc-name">1. Bank Passbook / Cheque Copy</span>
                                        {accountForm.bank_is_verified ? (
                                            <span className="verify-badge verified">
                                                <FiCheckCircle /> Verified by HR
                                            </span>
                                        ) : (
                                            <span className="verify-badge pending">
                                                <FiAlertCircle /> Pending HR Verification
                                            </span>
                                        )}
                                    </div>

                                    <div className="doc-content">
                                        {accountForm.bank_passbook_copy ? (
                                            <div className="doc-current-file">
                                                <FiFileText className="doc-file-icon" />
                                                <a
                                                    href={resolveFileUrl(accountForm.bank_passbook_copy)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="doc-view-link"
                                                >
                                                    <FiEye /> View Document
                                                </a>
                                            </div>
                                        ) : (
                                            <span className="doc-missing">No document uploaded yet</span>
                                        )}

                                        {!isAccountLocked && (
                                            <div className="doc-upload-box">
                                                <label className="upload-btn">
                                                    <FiUploadCloud /> {accountForm.bank_passbook_copy ? "Replace File" : "Choose File"}
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        onChange={(e) => handleFileChange(e, "bank_passbook_copy")}
                                                    />
                                                </label>
                                                {fileUploads.bank_passbook_copy && (
                                                    <span className="staged-file-name">
                                                        {fileUploads.bank_passbook_copy.name}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>


                                </div>

                                {/* 2. AADHAR CARD */}
                                <div className="doc-card">
                                    <div className="doc-card-header">
                                        <span className="doc-name">2. Aadhar Card Copy</span>
                                        {accountForm.aadhar_is_verified ? (
                                            <span className="verify-badge verified">
                                                <FiCheckCircle /> Verified by HR
                                            </span>
                                        ) : (
                                            <span className="verify-badge pending">
                                                <FiAlertCircle /> Pending HR Verification
                                            </span>
                                        )}
                                    </div>

                                    <div className="doc-content">
                                        {accountForm.aadhar_copy ? (
                                            <div className="doc-current-file">
                                                <FiFileText className="doc-file-icon" />
                                                <a
                                                    href={resolveFileUrl(accountForm.aadhar_copy)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="doc-view-link"
                                                >
                                                    <FiEye /> View Document
                                                </a>
                                            </div>
                                        ) : (
                                            <span className="doc-missing">No document uploaded yet</span>
                                        )}

                                        {!isAccountLocked && (
                                            <div className="doc-upload-box">
                                                <label className="upload-btn">
                                                    <FiUploadCloud /> {accountForm.aadhar_copy ? "Replace File" : "Choose File"}
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        onChange={(e) => handleFileChange(e, "aadhar_copy")}
                                                    />
                                                </label>
                                                {fileUploads.aadhar_copy && (
                                                    <span className="staged-file-name">
                                                        {fileUploads.aadhar_copy.name}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>


                                </div>

                                {/* 3. PAN CARD */}
                                <div className="doc-card">
                                    <div className="doc-card-header">
                                        <span className="doc-name">3. PAN Card Copy</span>
                                        {accountForm.pan_is_verified ? (
                                            <span className="verify-badge verified">
                                                <FiCheckCircle /> Verified by HR
                                            </span>
                                        ) : (
                                            <span className="verify-badge pending">
                                                <FiAlertCircle /> Pending HR Verification
                                            </span>
                                        )}
                                    </div>

                                    <div className="doc-content">
                                        {accountForm.pan_copy ? (
                                            <div className="doc-current-file">
                                                <FiFileText className="doc-file-icon" />
                                                <a
                                                    href={resolveFileUrl(accountForm.pan_copy)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="doc-view-link"
                                                >
                                                    <FiEye /> View Document
                                                </a>
                                            </div>
                                        ) : (
                                            <span className="doc-missing">No document uploaded yet</span>
                                        )}

                                        {!isAccountLocked && (
                                            <div className="doc-upload-box">
                                                <label className="upload-btn">
                                                    <FiUploadCloud /> {accountForm.pan_copy ? "Replace File" : "Choose File"}
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        onChange={(e) => handleFileChange(e, "pan_copy")}
                                                    />
                                                </label>
                                                {fileUploads.pan_copy && (
                                                    <span className="staged-file-name">
                                                        {fileUploads.pan_copy.name}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>


                                </div>

                                {/* 4. UAN CARD */}
                                <div className="doc-card">
                                    <div className="doc-card-header">
                                        <span className="doc-name">4. UAN Card / PF Document</span>
                                        {accountForm.uan_is_verified ? (
                                            <span className="verify-badge verified">
                                                <FiCheckCircle /> Verified by HR
                                            </span>
                                        ) : (
                                            <span className="verify-badge pending">
                                                <FiAlertCircle /> Pending HR Verification
                                            </span>
                                        )}
                                    </div>

                                    <div className="doc-content">
                                        {accountForm.uan_card_copy ? (
                                            <div className="doc-current-file">
                                                <FiFileText className="doc-file-icon" />
                                                <a
                                                    href={resolveFileUrl(accountForm.uan_card_copy)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="doc-view-link"
                                                >
                                                    <FiEye /> View Document
                                                </a>
                                            </div>
                                        ) : (
                                            <span className="doc-missing">No document uploaded yet</span>
                                        )}

                                        {!isAccountLocked && (
                                            <div className="doc-upload-box">
                                                <label className="upload-btn">
                                                    <FiUploadCloud /> {accountForm.uan_card_copy ? "Replace File" : "Choose File"}
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        onChange={(e) => handleFileChange(e, "uan_card_copy")}
                                                    />
                                                </label>
                                                {fileUploads.uan_card_copy && (
                                                    <span className="staged-file-name">
                                                        {fileUploads.uan_card_copy.name}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>


                                </div>
                            </div>
                        </section>

                {/* FORM SUBMISSION / ACTION FOOTER */}
                <div className="info-submit-bar">
                    {isPersonalLocked && isAccountLocked ? (
                        <div className="locked-action-msg">
                            <FiLock /> Information has been submitted and locked. To edit details please contact <strong>HR TEAM</strong> and <strong>ADMIN TEAM</strong>.
                        </div>
                    ) : (
                        <div className="submit-action-group">
                            <button
                                type="submit"
                                className="save-info-btn"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <span className="btn-spinner"></span>
                                        <span>Saving Information...</span>
                                    </>
                                ) : (
                                    <>
                                        <FiSave />
                                        <span>Save Information (One-Time Submission)</span>
                                    </>
                                )}
                            </button>

                            <p className="save-warning">
                                <FiAlertCircle /> Important: Once saved, You Can't edit the data on this page. For any update contact HR or Admin Team.
                            </p>
                        </div>
                    )}
                </div>
            </form>
        </div>
    );
};

export default YourInformation;
