import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, addDoc, serverTimestamp, doc, getDoc, query, where, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useLocation } from "react-router-dom";

export default function BookingPage() {
    const [user, setUser] = useState(null);
    const [department, setDepartment] = useState("");
    const [symptoms, setSymptoms] = useState("");
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedTime, setSelectedTime] = useState("");
    const [loading, setLoading] = useState(false);

    // Settings State
    const [departmentsList, setDepartmentsList] = useState(["แผนกตรวจโรคทั่วไป", "แผนกทันตกรรม", "แผนกฉีดวัคซีน", "แผนกฝากครรภ์"]);
    const [maxQueuePerDay, setMaxQueuePerDay] = useState(50);
    const [departmentQuotas, setDepartmentQuotas] = useState({});
    const [specialQuotas, setSpecialQuotas] = useState([]);
    const [openTime, setOpenTime] = useState("08:30");
    const [closeTime, setCloseTime] = useState("16:00");
    
    // Real-time booking tracking
    const [monthlyBookings, setMonthlyBookings] = useState([]);

    // Calendar State
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const navigate = useNavigate();
    const location = useLocation();

    // Handle Preset Department from Navigation
    useEffect(() => {
        if (location.state && location.state.presetDepartment) {
            setDepartment(location.state.presetDepartment);
        }
    }, [location.state]);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const docSnap = await getDoc(doc(db, "settings", "queueSettings"));
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    if (data.departments) setDepartmentsList(data.departments);
                    if (data.maxQueuePerDay) setMaxQueuePerDay(data.maxQueuePerDay);
                    if (data.openTime) setOpenTime(data.openTime);
                    if (data.closeTime) setCloseTime(data.closeTime);
                    if (data.departmentQuotas) setDepartmentQuotas(data.departmentQuotas);
                    if (data.specialQuotas) setSpecialQuotas(data.specialQuotas);
                }
            } catch (err) {
                console.error("Error fetching settings:", err);
            }
        };
        fetchSettings();

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                navigate("/");
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    // Fetch monthly bookings when department or month changes
    useEffect(() => {
        const fetchMonthlyData = async () => {
            if (!department) return;
            
            const year = currentMonth.getFullYear();
            const month = currentMonth.getMonth();
            const daysInMonth = getDaysInMonth(year, month);
            
            const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
            const endDateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
            
            try {
                const q = query(
                    collection(db, "bookings"),
                    where("date", ">=", startDate),
                    where("date", "<=", endDateString),
                    where("status", "in", ["pending", "approved"])
                );
                
                const querySnapshot = await getDocs(q);
                const bookings = [];
                querySnapshot.forEach((docSnap) => {
                    const data = docSnap.data();
                    if (data.department === department) {
                        bookings.push(data);
                    }
                });
                setMonthlyBookings(bookings);
            } catch (err) {
                console.error("Error fetching monthly bookings:", err);
            }
        };

        fetchMonthlyData();
    }, [department, currentMonth]);

    // Calendar Logic
    const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const days = [];
    for (let i = 0; i < firstDay; i++) {
        days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
        days.push(i);
    }

    const monthNamesThai = [
        "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ];

    const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
    const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));

    const handleDateClick = (day) => {
        if (!day) return;
        const newDate = new Date(year, month, day);
        // Only allow booking for today or future dates
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (newDate >= today) {
            setSelectedDate(newDate);
            setSelectedTime(""); // Reset time when date changes
        } else {
            alert("ไม่สามารถจองคิวย้อนหลังได้");
        }
    };

    const formatDateThai = (date) => {
        if (!date) return "";
        const dayNames = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
        const d = date.getDate();
        const m = monthNamesThai[date.getMonth()];
        const y = date.getFullYear() + 543;
        const dayName = dayNames[date.getDay()];
        return `วัน${dayName}ที่ ${d} ${m} ${y}`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!department || !symptoms || !selectedDate || !selectedTime) {
            alert("กรุณากรอกข้อมูลและเลือกวันเวลาให้ครบถ้วน");
            return;
        }

        if (window.confirm(`ยืนยันการจองคิว?\nแผนก: ${department}\nวันที่: ${formatDateThai(selectedDate)}\nเวลา: ${selectedTime} น.`)) {
            setLoading(true);
            try {
                // Format date for DB (YYYY-MM-DD or standard)
                const dateString = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;

                // Check specific department quota
                let currentQuota = departmentQuotas[department] || maxQueuePerDay || 50;

                // Check special calendar quota override
                const override = specialQuotas.find(sq => sq.date === dateString && sq.department === department);
                if (override !== undefined) {
                    currentQuota = override.quota;
                }

                const q = query(
                    collection(db, "bookings"),
                    where("date", "==", dateString),
                    where("department", "==", department),
                    where("status", "in", ["pending", "approved"])
                );
                const querySnapshot = await getDocs(q);
                const countInDepartment = querySnapshot.docs.length;

                if (countInDepartment >= currentQuota) {
                    alert(`ขออภัย จำนวนคิวแผนก ${department} ของวันที่ ${formatDateThai(selectedDate)} เต็มแล้ว (${currentQuota} คิว)`);
                    setLoading(false);
                    return;
                }

                // Sequential queue number per department
                const queueSequence = countInDepartment + 1;

                await addDoc(collection(db, "bookings"), {
                    userId: user.uid,
                    userEmail: user.email,
                    department,
                    date: dateString,
                    time: selectedTime,
                    symptoms,
                    status: "pending",
                    queueSequence: queueSequence,
                    createdAt: serverTimestamp(),
                });

                // Create Notification
                await addDoc(collection(db, "notifications"), {
                    userId: user.uid,
                    title: "ระบบได้รับข้อมูลการจองคิวแล้ว",
                    message: `การจองคิวแผนก${department} วันที่ ${formatDateThai(selectedDate)} เวลา ${selectedTime} น. ของคุณเข้าสู่ระบบแล้ว กรุณารอการเรียกคิว`,
                    type: "queue",
                    isRead: false,
                    createdAt: serverTimestamp()
                });

                alert("จองคิวสำเร็จ!");
                navigate("/dashboard");
            } catch (error) {
                console.error("Error adding document: ", error);
                alert("เกิดข้อผิดพลาดในการจองคิว");
            } finally {
                setLoading(false);
            }
        }
    };

    const generateTimeSlots = (start, end) => {
        const slots = [];
        let [sH, sM] = start.split(":").map(Number);
        const [eH, eM] = end.split(":").map(Number);

        let currH = sH;
        let currM = sM;

        while (currH < eH || (currH === eH && currM <= eM)) {
            const timeStr = `${String(currH).padStart(2, '0')}:${String(currM).padStart(2, '0')}`;
            if (timeStr !== "12:00" && timeStr !== "12:30") { // Skip lunch break if any, though interval is 1h usually
                slots.push(timeStr);
            }
            currH += 1;
        }
        return slots;
    };

    const allSlots = generateTimeSlots(openTime, closeTime);
    const timeSlotsMorning = allSlots.filter(t => parseInt(t.split(':')[0]) < 12);
    const timeSlotsAfternoon = allSlots.filter(t => parseInt(t.split(':')[0]) >= 13);

    return (
        <div style={styles.container}>
            {/* Navbar */}
            <nav style={styles.navbar}>
                <div style={styles.navBrand}>
                    <div style={styles.logoIcon}>🏥</div>
                    <div>
                        <div style={styles.brandNameTitle}>Khok Khian</div>
                        <div style={styles.brandNameSub}>HEALTH PROMOTION HOSPITAL</div>
                    </div>
                </div>
                <div style={styles.navLinks}>
                    <span onClick={() => navigate("/dashboard")} style={styles.navLink}>หน้าแรก</span>
                    <span onClick={() => navigate("/services")} style={styles.navLink}>บริการของเรา</span>
                    <span onClick={() => navigate("/history")} style={styles.navLink}>ประวัติการนัดหมาย</span>
                    <div onClick={() => navigate("/profile")} style={{...styles.userBadge, cursor: 'pointer'}} title="จัดการโปรไฟล์ของฉัน">
                        <span style={styles.userIcon}>👤</span> บัญชีผู้ใช้
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div style={styles.main}>
                {/* Breadcrumbs */}
                <div style={styles.breadcrumbs}>
                    หน้าหลัก &gt; <b>จองคิวนัดหมายบริการ</b>
                </div>

                {/* Content Grid */}
                <div style={styles.contentGrid}>
                    {/* Left Sidebar */}
                    <div style={styles.leftSidebar}>
                        {/* Hospital Info */}
                        <div style={styles.infoCard}>
                            <h3 style={styles.cardHeader}>ข้อมูลโรงพยาบาล</h3>
                            <div style={styles.infoRow}>
                                <span style={styles.infoIcon}>📍</span>
                                <div>
                                    <div style={styles.infoBold}>รพ.สต.โคกเคียน</div>
                                    <div style={styles.infoLight}>ต.โคกเคียน อ.เมือง จ.นราธิวาส</div>
                                </div>
                            </div>
                            <div style={styles.infoRow}>
                                <span style={styles.infoIcon}>📞</span>
                                <div style={styles.infoLight}>073-565-188</div>
                            </div>
                        </div>

                        {/* Basic Info Form */}
                        <div style={styles.infoCard}>
                            <h3 style={styles.cardHeader}><span style={{ color: '#10b981' }}>📝</span> ข้อมูลเบื้องต้น</h3>

                            <div style={styles.formGroup}>
                                <label style={styles.label}>เลือกแผนก / คลินิก</label>
                                <select
                                    value={department}
                                    onChange={(e) => setDepartment(e.target.value)}
                                    style={{
                                        ...styles.select,
                                        backgroundColor: location.state?.presetDepartment === "นวดแผนไทย" ? "#e5e7eb" : "#f9fafb",
                                        cursor: location.state?.presetDepartment === "นวดแผนไทย" ? "not-allowed" : "default"
                                    }}
                                    disabled={location.state?.presetDepartment === "นวดแผนไทย"}
                                >
                                    {location.state?.presetDepartment !== "นวดแผนไทย" && <option value="">-- เลือกแผนกที่ต้องการรับบริการ --</option>}
                                    {location.state?.presetDepartment === "นวดแผนไทย" ? (
                                        <option value="นวดแผนไทย">นวดแผนไทย</option>
                                    ) : (
                                        departmentsList.filter(dept => dept !== "นวดแผนไทย").map((dept, index) => (
                                            <option key={index} value={dept}>{dept}</option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <div style={styles.formGroup}>
                                <label style={styles.label}>อาการเบื้องต้น / เหตุผลที่มา</label>
                                <textarea
                                    value={symptoms}
                                    onChange={(e) => setSymptoms(e.target.value)}
                                    placeholder="โปรดระบุอาการเบื้องต้น เช่น มีไข้ ไอ เจ็บคอ มาประมาณ 2 วัน..."
                                    style={styles.textarea}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Main Panel */}
                    <div style={styles.rightPanel}>
                        <div style={styles.calendarCard}>
                            {/* Calendar Section */}
                            <div style={styles.calendarSection}>
                                <div style={styles.sectionHeader}>
                                    <div style={styles.sectionTitle}>📅 เลือกวันที่และเวลาที่ต้องการ</div>
                                    <div style={styles.legend}>
                                        <span style={{ color: '#10b981' }}>● เลือกอยู่</span> <span style={{ color: '#d1d5db' }}>○ ว่าง</span>
                                    </div>
                                </div>

                                <div style={styles.monthSelector}>
                                    <button onClick={prevMonth} style={styles.monthNav}>&lt;</button>
                                    <div style={styles.monthName}>{monthNamesThai[month]} {year + 543}</div>
                                    <button onClick={nextMonth} style={styles.monthNav}>&gt;</button>
                                </div>

                                <div style={styles.calendarGrid}>
                                    {['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'].map((d, i) => (
                                        <div key={i} style={{ ...styles.dayHeader, color: i === 0 ? '#ef4444' : '#6b7280' }}>{d}</div>
                                    ))}
                                    {days.map((day, index) => {
                                        const isSelected = selectedDate && selectedDate.getDate() === day && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;

                                        // Simple past date check
                                        const cellDate = day ? new Date(year, month, day) : null;
                                        const now = new Date();
                                        now.setHours(0, 0, 0, 0);
                                        const isPast = cellDate && cellDate < now;
                                        
                                        // Check if date is full
                                        let isFull = false;
                                        if (day && !isPast && department) {
                                            const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                            let currentQuota = departmentQuotas[department] || maxQueuePerDay || 50;
                                            const override = specialQuotas.find(sq => sq.date === dateString && sq.department === department);
                                            if (override !== undefined) {
                                                currentQuota = override.quota;
                                            }
                                            const bookedCount = monthlyBookings.filter(b => b.date === dateString).length;
                                            if (bookedCount >= currentQuota) {
                                                isFull = true;
                                            }
                                        }

                                        const isDisabled = isPast || (isFull && !isSelected) || !department;

                                        return (
                                            <div
                                                key={index}
                                                onClick={() => !isDisabled && day && handleDateClick(day)}
                                                style={{
                                                    ...styles.dayCell,
                                                    background: isSelected ? '#10b981' : (day ? '#fff' : 'transparent'),
                                                    color: isSelected ? '#fff' : (isPast ? '#d1d5db' : (isFull ? '#fca5a5' : (index % 7 === 0 ? '#ef4444' : '#1f2937'))),
                                                    cursor: day && !isDisabled ? 'pointer' : (isFull || !department ? 'not-allowed' : 'default'),
                                                    pointerEvents: day ? 'auto' : 'none',
                                                    fontWeight: isSelected ? 'bold' : 'normal',
                                                    textDecoration: isFull && !isSelected ? 'line-through' : 'none',
                                                    opacity: isFull || (!department && day && !isPast) ? 0.6 : 1
                                                }}
                                            >
                                                {day || ''}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Time Section */}
                            <div style={styles.timeSection}>
                                <div style={styles.timeTitle}>☀️ ช่วงเวลาว่างของการเปิดใช้บริการ</div>

                                <div style={styles.timeLabel}>ช่วงเช้า (08:30 - 12:00)</div>
                                <div style={styles.timeGrid}>
                                    {timeSlotsMorning.map(t => (
                                        <button
                                            key={t}
                                            disabled={!selectedDate}
                                            onClick={() => setSelectedTime(t)}
                                            style={{
                                                ...styles.timeSlotBtn,
                                                background: selectedTime === t ? '#10b981' : '#fff',
                                                borderColor: selectedTime === t ? '#10b981' : '#e5e7eb',
                                                color: selectedTime === t ? '#fff' : '#4b5563',
                                                opacity: !selectedDate ? 0.5 : 1
                                            }}
                                        >
                                            <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{t}</div>
                                            <div style={{ fontSize: '11px', color: selectedTime === t ? '#e0f2fe' : '#9ca3af' }}>เลือกเวลา</div>
                                        </button>
                                    ))}
                                </div>

                                <div style={styles.timeLabel}>ช่วงบ่าย (13:00 - 16:30)</div>
                                <div style={styles.timeGrid}>
                                    {timeSlotsAfternoon.map(t => (
                                        <button
                                            key={t}
                                            disabled={!selectedDate}
                                            onClick={() => setSelectedTime(t)}
                                            style={{
                                                ...styles.timeSlotBtn,
                                                background: selectedTime === t ? '#10b981' : '#fff',
                                                borderColor: selectedTime === t ? '#10b981' : '#e5e7eb',
                                                color: selectedTime === t ? '#fff' : '#4b5563',
                                                opacity: !selectedDate ? 0.5 : 1
                                            }}
                                        >
                                            <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{t}</div>
                                            <div style={{ fontSize: '11px', color: selectedTime === t ? '#e0f2fe' : '#9ca3af' }}>เลือกเวลา</div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Confirmation Box */}
                        <div style={styles.confirmBox}>
                            <div style={styles.confirmIcon}>✅</div>
                            <div style={styles.confirmDetails}>
                                <div style={styles.confirmLabel}>ยืนยันการนัดหมายของคุณที่ <span style={{ color: '#10b981' }}>รพ.สต.โคกเคียน</span></div>
                                <div style={styles.confirmValue}>
                                    {selectedDate ? formatDateThai(selectedDate) : "ยังไม่ได้เลือกวันที่"}
                                    {selectedTime ? ` เวลา ${selectedTime} น.` : ""}
                                </div>
                            </div>
                            <div style={styles.confirmActions}>
                                <button onClick={() => navigate("/dashboard")} style={styles.backBtn}>ย้อนกลับ</button>
                                <button onClick={handleSubmit} disabled={loading} style={styles.submitBtn}>
                                    {loading ? "กำลังดำเนินการ..." : "ยืนยันนัดหมาย ➔"}
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* Footer Mock */}
            <div style={styles.footer}>
                <p style={styles.footerText}>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</p>
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        backgroundColor: "#f4f7f6", // Very faint green-gray
        fontFamily: "Inter, 'Prompt', sans-serif",
        display: "flex",
        flexDirection: "column"
    },
    navbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px 40px",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0,0,0,0.02)"
    },
    navBrand: {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },
    logoIcon: {
        background: "#10b981",
        color: "#fff",
        borderRadius: "8px",
        width: "36px",
        height: "36px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "20px",
    },
    brandNameTitle: {
        fontWeight: "700",
        color: "#10b981",
        fontSize: "18px",
        lineHeight: "1"
    },
    brandNameSub: {
        fontSize: "10px",
        color: "#9ca3af",
        fontWeight: "600",
        letterSpacing: "0.5px"
    },
    navLinks: {
        display: "flex",
        alignItems: "center",
        gap: "25px"
    },
    navLink: {
        textDecoration: "none",
        color: "#4b5563",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    userBadge: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "6px 16px",
        backgroundColor: "#ecfdf5",
        color: "#059669",
        borderRadius: "20px",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    userIcon: {
        backgroundColor: "#a7f3d0",
        borderRadius: "50%",
        width: "24px",
        height: "24px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "12px"
    },
    main: {
        flex: 1,
        padding: "20px 40px",
        maxWidth: "1200px",
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box"
    },
    breadcrumbs: {
        fontSize: "13px",
        color: "#6b7280",
        marginBottom: "20px"
    },
    progressCard: {
        backgroundColor: "#fff",
        padding: "20px 30px",
        borderRadius: "16px 16px 0 0",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid #f3f4f6"
    },
    progressTitle: {
        margin: "0 0 5px 0",
        fontSize: "20px",
        color: "#1f2937"
    },
    progressSub: {
        margin: 0,
        fontSize: "13px",
        color: "#9ca3af"
    },
    progressValueContainer: {
        textAlign: "right"
    },
    progressPercent: {
        fontSize: "24px",
        fontWeight: "800",
        color: "#10b981",
        margin: 0,
        lineHeight: "1"
    },
    progressText: {
        fontSize: "11px",
        color: "#9ca3af"
    },
    progressBarTrack: {
        height: "8px",
        backgroundColor: "#e5e7eb",
        borderBottomLeftRadius: "16px",
        borderBottomRightRadius: "16px",
        overflow: "hidden",
        marginBottom: "20px"
    },
    progressBarFill: {
        height: "100%",
        backgroundColor: "#10b981",
        borderRadius: "8px"
    },
    contentGrid: {
        display: "flex",
        gap: "20px",
        alignItems: "flex-start"
    },
    leftSidebar: {
        flex: "0 0 300px",
        display: "flex",
        flexDirection: "column",
        gap: "20px"
    },
    infoCard: {
        backgroundColor: "#fff",
        padding: "25px",
        borderRadius: "16px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.02)"
    },
    cardHeader: {
        margin: "0 0 20px 0",
        fontSize: "16px",
        fontWeight: "700",
        color: "#1f2937",
        borderBottom: "1px solid #f3f4f6",
        paddingBottom: "10px"
    },
    infoRow: {
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        marginBottom: "15px"
    },
    infoIcon: {
        fontSize: "18px"
    },
    infoBold: {
        fontWeight: "700",
        fontSize: "14px",
        color: "#1f2937",
        marginBottom: "2px"
    },
    infoLight: {
        fontSize: "13px",
        color: "#6b7280"
    },
    formGroup: {
        marginBottom: "15px"
    },
    label: {
        display: "block",
        fontSize: "13px",
        fontWeight: "600",
        color: "#4b5563",
        marginBottom: "8px"
    },
    select: {
        width: "100%",
        padding: "12px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        backgroundColor: "#f9fafb",
        fontSize: "14px",
        color: "#1f2937",
        outline: "none",
        boxSizing: "border-box"
    },
    textarea: {
        width: "100%",
        padding: "12px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        backgroundColor: "#f9fafb",
        fontSize: "14px",
        color: "#1f2937",
        outline: "none",
        minHeight: "120px",
        resize: "vertical",
        boxSizing: "border-box"
    },
    rightPanel: {
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: "20px"
    },
    calendarCard: {
        backgroundColor: "#fff",
        borderRadius: "16px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.02)",
        display: "flex",
        overflow: "hidden"
    },
    calendarSection: {
        flex: 1,
        padding: "30px",
        borderRight: "1px solid #f3f4f6"
    },
    sectionHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px"
    },
    sectionTitle: {
        fontSize: "16px",
        fontWeight: "700",
        color: "#1f2937"
    },
    legend: {
        fontSize: "12px"
    },
    monthSelector: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
        padding: "0 20px"
    },
    monthNav: {
        background: "none",
        border: "none",
        fontSize: "18px",
        color: "#6b7280",
        cursor: "pointer"
    },
    monthName: {
        fontSize: "16px",
        fontWeight: "700",
        color: "#1f2937"
    },
    calendarGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gap: "10px",
        textAlign: "center"
    },
    dayHeader: {
        fontSize: "13px",
        fontWeight: "600",
        marginBottom: "10px"
    },
    dayCell: {
        padding: "10px 0",
        borderRadius: "50%",
        fontSize: "14px",
        aspectRatio: "1",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        margin: "0 auto",
        width: "35px",
        height: "35px",
        transition: "all 0.2s"
    },
    timeSection: {
        flex: 1,
        padding: "30px",
        backgroundColor: "#fafafa"
    },
    timeTitle: {
        fontSize: "14px",
        fontWeight: "700",
        color: "#1f2937",
        marginBottom: "20px",
        display: "flex",
        alignItems: "center",
        gap: "5px"
    },
    timeLabel: {
        fontSize: "12px",
        color: "#6b7280",
        marginBottom: "10px",
        fontWeight: "600"
    },
    timeGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "10px",
        marginBottom: "25px"
    },
    timeSlotBtn: {
        padding: "15px 10px",
        borderRadius: "12px",
        border: "1px solid",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "4px",
        cursor: "pointer",
        transition: "all 0.2s"
    },
    confirmBox: {
        backgroundColor: "#ecfdf5",
        border: "1px solid #a7f3d0",
        borderRadius: "16px",
        padding: "20px 30px",
        display: "flex",
        alignItems: "center",
        gap: "20px"
    },
    confirmIcon: {
        backgroundColor: "#10b981",
        color: "#fff",
        width: "50px",
        height: "50px",
        borderRadius: "12px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "24px"
    },
    confirmDetails: {
        flex: 1
    },
    confirmLabel: {
        fontSize: "13px",
        color: "#4b5563",
        marginBottom: "5px"
    },
    confirmValue: {
        fontSize: "18px",
        fontWeight: "700",
        color: "#1f2937"
    },
    confirmActions: {
        display: "flex",
        gap: "10px"
    },
    backBtn: {
        padding: "12px 20px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        backgroundColor: "#fff",
        color: "#4b5563",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    submitBtn: {
        padding: "12px 20px",
        borderRadius: "8px",
        border: "none",
        backgroundColor: "#10b981",
        color: "#fff",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        boxShadow: "0 4px 10px rgba(16, 185, 129, 0.3)"
    },
    footer: {
        padding: "30px",
        textAlign: "center",
        backgroundColor: "#fff",
        borderTop: "1px solid #e2e8f0",
        marginTop: "auto"
    },
    footerText: {
        margin: 0,
        fontSize: "12px",
        color: "#9ca3af"
    }
};
