import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, where, getDocs, limit, orderBy } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

export default function Notifications({ userId }) {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (userId) {
            fetchNotifications();
        }
    }, [userId]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const notifs = [];

            // 1. Fetch User's Bookings for updates (Approved / Cancelled by Admin)
            const qBookings = query(
                collection(db, "bookings"),
                where("userId", "==", userId)
            );
            const snapBookings = await getDocs(qBookings);

            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const yyyy = tomorrow.getFullYear();
            const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
            const dd = String(tomorrow.getDate()).padStart(2, '0');
            const tomorrowStr = `${yyyy}-${mm}-${dd}`;

            snapBookings.forEach((docSnap) => {
                const b = docSnap.data();

                // Check for approvals tomorrow
                if (b.status === "approved" && b.date === tomorrowStr) {
                    notifs.push({
                        id: `b-tmrw-${docSnap.id}`,
                        title: "แจ้งเตือนวันนัดล่วงหน้า 1 วัน",
                        message: `คุณมีคิว ${b.department} ในวันพรุ่งนี้ เวลา ${b.time}`,
                        type: "info",
                        date: new Date(),
                        link: "/history"
                    });
                }

                // Check for recent admin cancellations (assuming cancelledBy exists if done by admin)
                if (b.status === "cancelled" && b.cancelledBy === "admin") {
                    notifs.push({
                        id: `b-canc-${docSnap.id}`,
                        title: "คิวของคุณถูกยกเลิก",
                        message: `คิว ${b.department} ของคุณถูกยกเลิก: ${b.cancelReason || "ไม่ระบุเหตุผล"}`,
                        type: "error",
                        date: b.cancelledAt?.toDate() || new Date(),
                        link: "/history"
                    });
                }
            });

            // 2. Fetch User Registrations for activities
            const qRegs = query(collection(db, "activity_registrations"), where("userId", "==", userId));
            const snapRegs = await getDocs(qRegs);
            const userActivityIds = [];
            snapRegs.forEach(docSnap => userActivityIds.push(docSnap.data().activityId));

            // 3. Fetch recent activities
            const qActs = query(collection(db, "activities"));
            const snapActs = await getDocs(qActs);
            snapActs.forEach((docSnap) => {
                const act = docSnap.data();
                const actDate = act.createdAt?.toDate() || new Date();
                const now = new Date();
                const diffDays = Math.floor((now - actDate) / (1000 * 60 * 60 * 24));

                // Notify if user is registered and activity is tomorrow
                if (userActivityIds.includes(docSnap.id) && act.date === tomorrowStr) {
                    notifs.push({
                        id: `act-tmrw-${docSnap.id}`,
                        title: "พรุ่งนี้แล้ว! แจ้งเตือนวันจัดกิจกรรม",
                        message: `กิจกรรม "${act.title}" สถานที่: ${act.location || "ไม่ระบุ"}`,
                        type: "info",
                        date: new Date(),
                        link: "/activities"
                    });
                }

                // Show new activities created within the last 7 days
                if (diffDays <= 7) {
                    notifs.push({
                        id: `act-${docSnap.id}`,
                        title: "กิจกรรมใหม่!",
                        message: `ขอเชิญเข้าร่วมกิจกรรม "${act.title}" วันที่ ${act.date}`,
                        type: "success",
                        date: actDate,
                        link: "/activities"
                    });
                }
            });

            // Sort by date descending
            notifs.sort((a, b) => b.date - a.date);
            setNotifications(notifs);

        } catch (error) {
            console.error("Error fetching notifications:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div style={styles.container}><p>กำลังโหลดการแจ้งเตือน...</p></div>;

    if (notifications.length === 0) return null; // hide if no notifs

    return (
        <div style={styles.container}>
            <h3 style={styles.header}>🔔 การแจ้งเตือนล่าสุด</h3>
            <div style={styles.list}>
                {notifications.slice(0, 5).map(n => (
                    <div key={n.id} style={{ ...styles.item, borderLeftColor: getBorderColor(n.type) }}>
                        <div style={{ flex: 1 }}>
                            <h4 style={styles.title}>{n.title}</h4>
                            <p style={styles.msg}>{n.message}</p>
                        </div>
                        {n.link && (
                            <button onClick={() => navigate(n.link)} style={styles.btn}>ดูรายละเอียด</button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

const getBorderColor = (type) => {
    switch (type) {
        case 'info': return '#3b82f6';
        case 'error': return '#ef4444';
        case 'success': return '#10b981';
        default: return '#d1d5db';
    }
};

const styles = {
    container: {
        background: "#fff",
        borderRadius: "10px",
        padding: "15px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
        marginBottom: "20px",
    },
    header: {
        margin: "0 0 10px 0",
        fontSize: "16px",
        color: "#1f2937",
    },
    list: {
        display: "flex",
        flexDirection: "column",
        gap: "10px",
    },
    item: {
        borderLeft: "4px solid",
        padding: "10px 15px",
        background: "#f9fafb",
        borderRadius: "0 6px 6px 0",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
    },
    title: {
        margin: "0 0 4px 0",
        fontSize: "14px",
        color: "#1f2937",
    },
    msg: {
        margin: 0,
        fontSize: "13px",
        color: "#4b5563",
    },
    btn: {
        padding: "6px 10px",
        fontSize: "12px",
        borderRadius: "4px",
        border: "1px solid #d1d5db",
        background: "#fff",
        cursor: "pointer",
        marginLeft: "10px",
        whiteSpace: "nowrap"
    }
};
