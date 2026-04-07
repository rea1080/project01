import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, query, getDocs, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function AdminCalendar() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDateEvents, setSelectedDateEvents] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const docSnap = await getDoc(doc(db, "users", currentUser.uid));
                if (docSnap.exists() && docSnap.data().role === "admin") {
                    setIsAdmin(true);
                    fetchActivities();
                } else {
                    alert("คุณไม่มีสิทธิ์เข้าถึงหน้านี้");
                    navigate("/dashboard");
                }
            } else {
                navigate("/");
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    const fetchActivities = async () => {
        try {
            setLoading(true);
            const q = query(collection(db, "activities"));
            const querySnapshot = await getDocs(q);
            const acts = [];
            querySnapshot.forEach((docSnap) => {
                acts.push({ id: docSnap.id, ...docSnap.data() });
            });
            setActivities(acts);
        } catch (error) {
            console.error("Error fetching activities:", error);
        } finally {
            setLoading(false);
        }
    };

    // Calendar logic
    const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const generateCalendarDays = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDay = getFirstDayOfMonth(year, month);
        
        const days = [];
        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(new Date(year, month, i));
        }
        return days;
    };

    const handlePrevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const getActivitiesForDate = (date) => {
        if (!date) return [];
        const dateString = date.toISOString().split("T")[0]; // YYYY-MM-DD format
        return activities.filter(act => act.date === dateString);
    };

    const handleDateClick = (date) => {
        if (!date) return;
        setSelectedDate(date);
        setSelectedDateEvents(getActivitiesForDate(date));
    };

    const monthNames = [
        "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ];
    const daysOfWeek = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

    if (!isAdmin) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังตรวจสอบสิทธิ์...</div>;
    }

    return (
        <div style={styles.container}>
            {/* Sidebar (same as AdminActivities) */}
            <div style={styles.sidebar}>
                <div style={styles.brandContainer}>
                    <div style={styles.brandIcon}>🏥</div>
                    <div>
                        <div style={styles.brandTitle}>Khok Khian Hospital</div>
                        <div style={styles.brandSub}>PR Admin System</div>
                    </div>
                </div>

                <div style={styles.menuList}>
                    <div onClick={() => navigate("/admin-dashboard")} style={{...styles.menuItem, cursor: 'pointer'}}>
                        <span style={styles.menuIcon}>🗂️</span> แดชบอร์ด
                    </div>
                    <div onClick={() => navigate("/admin-activities")} style={{...styles.menuItem, cursor: 'pointer'}}>
                        <span style={styles.menuIcon}>📝</span> จัดการข่าวสาร
                    </div>
                    <div style={{ ...styles.menuItem, ...styles.menuItemActive, cursor: 'pointer' }}>
                        <span style={styles.menuIcon}>📅</span> ปฏิทินกิจกรรม
                    </div>
                    <div onClick={() => navigate("/admin-settings")} style={{...styles.menuItem, cursor: 'pointer'}}>
                        <span style={styles.menuIcon}>⚙️</span> ตั้งค่าระบบ
                    </div>
                </div>

                <div style={styles.sidebarFooter}>
                    <div style={styles.userProfileBtn}>
                        <div style={styles.userAvatar}>👩‍⚕️</div>
                        <div style={{ flex: 1 }}>
                            <div style={styles.userName}>แอดมิน ระบบ</div>
                            <div style={styles.userRole}>ผู้ดูแลระบบ PR</div>
                        </div>
                        <span style={{ fontSize: '18px', color: '#9ca3af' }}>↪</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div style={styles.mainContent}>
                <div style={styles.header}>
                    <div style={styles.breadcrumbs}>
                        <span style={{ color: '#9ca3af' }}>ปฏิทินกิจกรรม</span> <span style={{ margin: '0 8px', color: '#d1d5db' }}>&gt;</span> <b>ภาพรวมกิจกรรม</b>
                    </div>
                    <button style={styles.headerPrimaryBtn} onClick={() => navigate("/admin-activities")}>
                        + เพิ่มกิจกรรมใหม่
                    </button>
                </div>

                {loading ? (
                    <p style={{ textAlign: "center", padding: "40px" }}>กำลังโหลดข้อมูลปฏิทิน...</p>
                ) : (
                    <div style={styles.contentScroll}>
                        <div style={styles.calendarLayout}>
                            
                            {/* Calendar component */}
                            <div style={styles.cardSection}>
                                <div style={styles.calendarHeader}>
                                    <button onClick={handlePrevMonth} style={styles.navBtn}>&lt;</button>
                                    <h2 style={styles.monthTitle}>
                                        {monthNames[currentDate.getMonth()]} {currentDate.getFullYear() + 543}
                                    </h2>
                                    <button onClick={handleNextMonth} style={styles.navBtn}>&gt;</button>
                                </div>
                                
                                <div style={styles.daysGridRow}>
                                    {daysOfWeek.map(day => (
                                        <div key={day} style={styles.dayOfWeek}>{day}</div>
                                    ))}
                                </div>

                                <div style={styles.calendarGrid}>
                                    {generateCalendarDays().map((day, index) => {
                                        const dateEvents = getActivitiesForDate(day);
                                        const isToday = day && day.toDateString() === new Date().toDateString();
                                        const isSelected = selectedDate && day && day.toDateString() === selectedDate.toDateString();

                                        return (
                                            <div 
                                                key={index} 
                                                onClick={() => handleDateClick(day)}
                                                style={{
                                                    ...styles.calendarCell,
                                                    ...(day ? styles.activeCell : styles.emptyCell),
                                                    ...(isSelected ? styles.selectedCell : {}),
                                                    ...(isToday ? styles.todayCell : {})
                                                }}
                                            >
                                                {day && (
                                                    <>
                                                        <span style={{ 
                                                            ...styles.dateNumber, 
                                                            ...(isToday ? styles.todayNumber : {}) 
                                                        }}>{day.getDate()}</span>
                                                        <div style={styles.eventsContainer}>
                                                            {dateEvents.slice(0, 3).map((ev, i) => (
                                                                <div key={ev.id || i} style={styles.eventDot} title={ev.title}></div>
                                                            ))}
                                                            {dateEvents.length > 3 && (
                                                                <span style={{fontSize: '10px', color: '#6b7280'}}>+{dateEvents.length - 3}</span>
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Event Details sidebar */}
                            <div style={{ ...styles.cardSection, flex: 1, minWidth: '300px' }}>
                                <h3 style={styles.sectionTitle}>
                                    <span style={{ color: '#8b5cf6' }}>📅</span> กิจกรรมวันที่ {selectedDate ? `${selectedDate.getDate()} ${monthNames[selectedDate.getMonth()]} ${selectedDate.getFullYear() + 543}` : "ไม่ได้เลือก"}
                                </h3>

                                <div style={styles.eventList}>
                                    {!selectedDate ? (
                                        <p style={styles.emptyText}>กรุณาเลือกวันที่บนปฏิทินเพื่อดูกิจกรรม</p>
                                    ) : selectedDateEvents.length === 0 ? (
                                        <p style={styles.emptyText}>ไม่มีกิจกรรมในวันนี้</p>
                                    ) : (
                                        selectedDateEvents.map(event => (
                                            <div key={event.id} style={styles.eventCard}>
                                                <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 'bold' }}>{event.category}</div>
                                                <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>{event.title}</div>
                                                <div style={{ fontSize: '12px', color: '#6b7280' }}>📍 {event.location || 'ไม่ระบุสถานที่'}</div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        backgroundColor: "#d1d5db",
        fontFamily: "Inter, 'Prompt', sans-serif"
    },
    sidebar: {
        width: "260px",
        backgroundColor: "#fff",
        display: "flex",
        flexDirection: "column",
        borderRight: "1px solid #e5e7eb",
        zIndex: 10
    },
    brandContainer: {
        padding: "20px 20px",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        borderBottom: "1px solid #f3f4f6"
    },
    brandIcon: {
        width: "36px", height: "36px", backgroundColor: "#a7f3d0", color: "#059669",
        borderRadius: "8px", display: "flex", justifyContent: "center", alignItems: "center", fontSize: "20px"
    },
    brandTitle: { fontWeight: "700", color: "#1f2937", fontSize: "14px", lineHeight: "1.2" },
    brandSub: { fontSize: "10px", color: "#10b981", fontWeight: "600" },
    menuList: { padding: "20px 15px", display: "flex", flexDirection: "column", gap: "5px", flex: 1 },
    menuItem: {
        display: "flex", alignItems: "center", gap: "12px", padding: "12px 15px",
        borderRadius: "8px", color: "#4b5563", fontSize: "14px", fontWeight: "600",
        transition: "background 0.2s"
    },
    menuItemActive: { backgroundColor: "#ecfdf5", color: "#10b981" },
    menuIcon: { fontSize: "18px" },
    sidebarFooter: { padding: "20px" },
    userProfileBtn: {
        display: "flex", alignItems: "center", gap: "10px", padding: "10px",
        borderTop: "1px solid #e5e7eb", paddingTop: "20px", cursor: "pointer"
    },
    userAvatar: {
        width: "36px", height: "36px", backgroundColor: "#0ea5e9", borderRadius: "50%",
        display: "flex", justifyContent: "center", alignItems: "center", fontSize: "18px"
    },
    userName: { fontSize: "13px", fontWeight: "700", color: "#1f2937" },
    userRole: { fontSize: "10px", color: "#6b7280" },

    mainContent: {
        flex: 1, display: "flex", flexDirection: "column", backgroundColor: "#f8fafc",
        height: "100vh", overflow: "hidden"
    },
    header: {
        padding: "20px 30px", backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0",
        display: "flex", justifyContent: "space-between", alignItems: "center"
    },
    breadcrumbs: { fontSize: "14px", color: "#1f2937" },
    headerPrimaryBtn: {
        backgroundColor: "#10b981", color: "#fff", border: "none", padding: "8px 16px",
        borderRadius: "8px", fontWeight: "600", fontSize: "13px", display: "flex",
        alignItems: "center", gap: "6px", cursor: "pointer", boxShadow: "0 2px 4px rgba(16, 185, 129, 0.2)"
    },
    contentScroll: { flex: 1, overflowY: "auto", padding: "30px" },
    
    calendarLayout: {
        display: "flex", gap: "25px", alignItems: "flex-start",
        maxWidth: "1100px", margin: "0 auto", flexWrap: "wrap"
    },
    cardSection: {
        backgroundColor: "#fff", borderRadius: "12px", padding: "25px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)", border: "1px solid #f3f4f6", flex: 2, minWidth: "500px"
    },
    calendarHeader: {
        display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px"
    },
    monthTitle: { margin: 0, fontSize: "20px", color: "#1f2937" },
    navBtn: {
        padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: "6px",
        background: "#fff", cursor: "pointer", fontWeight: "bold"
    },
    daysGridRow: {
        display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px", marginBottom: "10px"
    },
    dayOfWeek: {
        textAlign: "center", fontWeight: "bold", fontSize: "14px", color: "#6b7280", padding: "10px 0"
    },
    calendarGrid: {
        display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "5px"
    },
    calendarCell: {
        minHeight: "80px", border: "1px solid #e5e7eb", borderRadius: "8px",
        padding: "8px", display: "flex", flexDirection: "column", alignItems: "flex-start",
    },
    emptyCell: { background: "#f9fafb", border: "none" },
    activeCell: { background: "#fff", cursor: "pointer", transition: "background 0.2s" },
    selectedCell: { border: "2px solid #8b5cf6", background: "#f5f3ff" },
    todayCell: { background: "#eff6ff", border: "1px solid #bfdbfe" },
    dateNumber: {
        fontSize: "14px", fontWeight: "600", color: "#374151", marginBottom: "5px",
        width: "24px", height: "24px", display: "flex", justifyContent: "center", alignItems: "center", borderRadius: "50%"
    },
    todayNumber: { background: "#3b82f6", color: "white" },
    eventsContainer: {
        display: "flex", gap: "3px", flexWrap: "wrap", marginTop: "auto"
    },
    eventDot: {
        width: "8px", height: "8px", backgroundColor: "#10b981", borderRadius: "50%"
    },
    sectionTitle: {
        margin: "0 0 20px 0", fontSize: "16px", color: "#1f2937", display: "flex", alignItems: "center", gap: "8px"
    },
    eventList: { display: "flex", flexDirection: "column", gap: "10px" },
    eventCard: {
        padding: "15px", border: "1px solid #e5e7eb", borderRadius: "8px", backgroundColor: "#fff"
    },
    emptyText: { color: "#6b7280", fontSize: "14px", textAlign: "center", padding: "20px" }
};
