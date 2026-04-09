import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, query, where, getDocs, updateDoc, doc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function HistoryPage() {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [selectedBookingId, setSelectedBookingId] = useState("");
    const [cancelReason, setCancelReason] = useState("");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                // Try fetching user name (if stored in users collection)
                try {
                    const userDoc = await getDocs(query(collection(db, "users"), where("__name__", "==", currentUser.uid)));
                    if (!userDoc.empty) {
                        setUserData(userDoc.docs[0].data());
                    }
                } catch (e) { console.error(e) }
            } else {
                navigate("/");
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    useEffect(() => {
        if (user) {
            fetchBookings();
        }
    }, [user]);

    const fetchBookings = async () => {
        try {
            setLoading(true);
            const q = query(collection(db, "bookings"), where("userId", "==", user.uid));
            const querySnapshot = await getDocs(q);
            const bookingsData = [];
            querySnapshot.forEach((docSnap) => {
                bookingsData.push({ id: docSnap.id, ...docSnap.data() });
            });
            // Sort by creation date descending
            bookingsData.sort((a, b) => {
                const getMs = (val) => {
                    if (!val) return 0;
                    if (typeof val.toDate === 'function') return val.toDate().getTime();
                    if (typeof val === 'number') return val;
                    if (typeof val === 'string' || val instanceof Date) return new Date(val).getTime() || 0;
                    return 0; // fallback if it's a serverTimestamp before sync
                };
                return getMs(b.createdAt) - getMs(a.createdAt);
            });
            setBookings(bookingsData);
        } catch (error) {
            console.error("Error fetching bookings:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenCancelModal = (bookingId) => {
        setSelectedBookingId(bookingId);
        setCancelReason("");
        setCancelModalOpen(true);
    };

    const handleCancelBooking = async () => {
        if (!cancelReason) {
            alert("กรุณาระบุเหตุผลการยกเลิก");
            return;
        }
        try {
            const bookingRef = doc(db, "bookings", selectedBookingId);
            await updateDoc(bookingRef, {
                status: "cancelled",
                cancelReason: cancelReason,
                cancelledAt: new Date(),
            });

            // Create notification
            await addDoc(collection(db, "notifications"), {
                userId: user.uid,
                title: "ยกเลิกคิวนัดหมายสำเร็จ",
                message: `คุณได้ทำการยกเลิกคิวเรียบร้อยแล้ว`,
                type: "queue_cancel",
                isRead: false,
                createdAt: new Date()
            });

            alert("ยกเลิกคิวสำเร็จ");
            setCancelModalOpen(false);
            fetchBookings(); // Refresh data
        } catch (error) {
            console.error("Error cancelling booking:", error);
            alert("เกิดข้อผิดพลาดในการยกเลิกคิว");
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "pending":
                return { bg: "#eff6ff", color: "#3b82f6", text: "รอคิว", icon: "🕒" };
            case "approved":
                return { bg: "#ecfdf5", color: "#10b981", text: "เสร็จสิ้น", icon: "✅" };
            case "cancelled":
                return { bg: "#fef2f2", color: "#ef4444", text: "ยกเลิก", icon: "❌" };
            default:
                return { bg: "#f3f4f6", color: "#6b7280", text: "ไม่ทราบ", icon: "❓" };
        }
    };

    // Format Queue ID beautifully
    const formatQueueId = (id) => {
        return "Q-" + id.substring(0, 4).toUpperCase();
    };

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentBookings = bookings.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(bookings.length / itemsPerPage);

    return (
        <div style={styles.container}>
            {/* Navbar */}
            <nav style={styles.navbar}>
                <div style={styles.navBrand} onClick={() => navigate("/dashboard")}>
                    <div style={styles.logoIcon}>🏥</div>
                    <div style={styles.brandTitle}>รพ.สต.โคกเคียน</div>
                </div>
                <div style={styles.navProfile}>
                    <div style={styles.themeToggle}>🌙</div>
                    <div style={styles.userInfo}>
                        <span style={styles.userRole}>ยินดีต้อนรับ</span>
                        <span style={styles.userName}>{userData?.fullName || user?.email || "ผู้ใช้งาน"}</span>
                    </div>
                    <div style={styles.avatar}>👤</div>
                </div>
            </nav>

            {/* Main Content */}
            <div style={styles.main}>

                {/* Breadcrumb */}
                <div style={styles.breadcrumb}>
                    <span onClick={() => navigate("/dashboard")} style={styles.crumbLink}>🏠 หน้าหลัก</span>
                    <span style={styles.crumbSeparator}>›</span>
                    <span style={styles.crumbActive}>ประวัติการจองคิว</span>
                </div>

                <div style={styles.card}>
                    {/* Header */}
                    <div style={styles.cardHeader}>
                        <div style={styles.titleArea}>
                            <div style={styles.titleIcon}>🕒</div>
                            <h2 style={styles.title}>ประวัติการจองคิว</h2>
                        </div>
                        <button onClick={() => navigate("/booking")} style={styles.addBtn}>
                            + เพิ่มคิวใหม่
                        </button>
                    </div>

                    {/* Table section */}
                    <div style={styles.tableWrapper}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>ลำดับ/รหัส</th>
                                    <th style={styles.th}>แผนก / บริการ</th>
                                    <th style={styles.th}>วันที่และเวลา</th>
                                    <th style={styles.th}>สถานะ</th>
                                    <th style={styles.th}>การจัดการ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                                            <div style={styles.spinner}></div>
                                            กำลังโหลดข้อมูล...
                                        </td>
                                    </tr>
                                ) : bookings.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                                            ไม่พบประวัติการจองคิว
                                        </td>
                                    </tr>
                                ) : (
                                    currentBookings.map((booking, index) => {
                                        const statusObj = getStatusStyle(booking.status);
                                        return (
                                            <tr key={booking.id} style={styles.tr}>
                                                <td style={styles.td}>
                                                    {booking.queueSequence && (
                                                        <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#059669', marginBottom: '2px' }}>
                                                            คิวที่ {booking.queueSequence}
                                                        </div>
                                                    )}
                                                    <span style={styles.queueId}>{formatQueueId(booking.id)}</span>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={styles.deptText}>{booking.department}</div>
                                                    <div style={styles.sympText}>{booking.symptoms || "-"}</div>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={styles.dateText}>{booking.date}</div>
                                                    <div style={styles.timeText}>{booking.time} น.</div>
                                                </td>
                                                <td style={styles.td}>
                                                    <span style={{ ...styles.badge, backgroundColor: statusObj.bg, color: statusObj.color }}>
                                                        <span style={{ marginRight: "4px" }}>{statusObj.icon}</span>
                                                        {statusObj.text}
                                                    </span>
                                                </td>
                                                <td style={styles.td}>
                                                    {booking.status === "pending" ? (
                                                        <button
                                                            onClick={() => handleOpenCancelModal(booking.id)}
                                                            style={styles.actionBtnCancel}
                                                        >
                                                            ยกเลิกคิว
                                                        </button>
                                                    ) : booking.status === "approved" && !booking.hasFeedback ? (
                                                        <button
                                                            onClick={() => navigate("/feedback", { state: { booking } })}
                                                            style={styles.actionBtnFeedback}
                                                        >
                                                            ประเมิน
                                                        </button>
                                                    ) : booking.status === "cancelled" ? (
                                                        <span style={styles.disabledText}>ไม่อนุญาตดำเนินการได้</span>
                                                    ) : (
                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '5px' }}>
                                                            <span style={{ fontSize: "12px", color: "#10b981", fontWeight: "bold" }}>✅ ประเมินแล้ว</span>
                                                            <button
                                                                onClick={() => handleOpenCancelModal(booking.id)}
                                                                style={styles.actionBtnCancel}
                                                            >
                                                                ยกเลิกคิว
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && bookings.length > 0 && (
                        <div style={styles.pagination}>
                            <div style={styles.pageInfo}>
                                แสดงรายการที่ {indexOfFirstItem + 1} ถึง {Math.min(indexOfLastItem, bookings.length)} จากทั้งหมด {bookings.length} รายการ
                            </div>
                            <div style={styles.pageControls}>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    style={currentPage === 1 ? styles.pageBtnDisabled : styles.pageBtn}
                                >
                                    {"<"}
                                </button>
                                <span style={styles.pageNumber}>{currentPage}</span>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    style={currentPage === totalPages ? styles.pageBtnDisabled : styles.pageBtn}
                                >
                                    {">"}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Info Note */}
                    <div style={styles.infoBox}>
                        <div style={styles.infoIcon}>🔵</div>
                        <div>
                            <div style={styles.infoTitle}>หมายเหตุเพิ่มเติม</div>
                            <div style={styles.infoDesc}>
                                การยกเลิกคิว อาจะเป็นกรณีฉุกเฉินหรือมีเหตุจำเป็นอย่างยิ่ง ควรอัพเดทในระบบด้วย กรณีที่เลื่อนนัดกรุณาติดต่อเจ้าหน้าที่ดูแลห้องตรวจในวันและเวลาทำการ
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div style={styles.footer}>
                <p>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</p>
            </div>

            {/* Cancel Modal */}
            {cancelModalOpen && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent}>
                        <h3 style={styles.modalTitle}>ยืนยันการยกเลิกคิว</h3>
                        <p style={styles.modalDesc}>กรุณาระบุเหตุผลในการยกเลิกคิว เพื่อให้เจ้าหน้าที่ทราบข้อมูล:</p>
                        <textarea
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            style={styles.textarea}
                            placeholder="เช่น ติดธุระด่วน, อาการดีขึ้นแล้ว..."
                        />
                        <div style={styles.modalActions}>
                            <button onClick={() => setCancelModalOpen(false)} style={styles.closeModalBtn}>
                                ปิด
                            </button>
                            <button onClick={handleCancelBooking} style={styles.confirmCancelBtn}>
                                ยืนยันการยกเลิก
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        backgroundColor: "#f4f7f6",
        fontFamily: "Inter, 'Prompt', sans-serif",
        display: "flex",
        flexDirection: "column"
    },
    // Navbar
    navbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px 40px",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
        position: "sticky",
        top: 0,
        zIndex: 50
    },
    navBrand: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        cursor: "pointer"
    },
    logoIcon: {
        background: "#3b82f6", // Muted blue from mockup
        color: "#fff",
        borderRadius: "8px",
        width: "32px",
        height: "32px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "16px",
    },
    brandTitle: {
        fontWeight: "700",
        color: "#1f2937",
        fontSize: "16px",
    },
    navProfile: {
        display: "flex",
        alignItems: "center",
        gap: "15px"
    },
    themeToggle: {
        cursor: "pointer",
        fontSize: "20px",
        color: "#6b7280"
    },
    userInfo: {
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end"
    },
    userRole: {
        fontSize: "10px",
        color: "#6b7280"
    },
    userName: {
        fontSize: "13px",
        fontWeight: "600",
        color: "#1f2937"
    },
    avatar: {
        width: "36px",
        height: "36px",
        backgroundColor: "#3b82f6",
        color: "white",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "18px"
    },

    // Main
    main: {
        flex: 1,
        padding: "20px 40px",
        maxWidth: "1100px",
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box"
    },

    // Breadcrumb
    breadcrumb: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        fontSize: "13px",
        color: "#6b7280",
        marginBottom: "20px"
    },
    crumbLink: {
        cursor: "pointer",
        transition: "color 0.2s",
        "&:hover": { color: "#10b981" }
    },
    crumbSeparator: {
        color: "#d1d5db"
    },
    crumbActive: {
        color: "#1f2937",
        fontWeight: "600"
    },

    // Card
    card: {
        backgroundColor: "#fff",
        borderRadius: "16px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
        border: "1px solid #f1f5f9",
        overflow: "hidden"
    },
    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 25px",
        borderBottom: "1px solid #f1f5f9"
    },
    titleArea: {
        display: "flex",
        alignItems: "center",
        gap: "12px"
    },
    titleIcon: {
        width: "40px",
        height: "40px",
        backgroundColor: "#eff6ff",
        color: "#3b82f6",
        borderRadius: "10px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "20px"
    },
    title: {
        margin: 0,
        fontSize: "18px",
        fontWeight: "700",
        color: "#1f2937"
    },
    addBtn: {
        backgroundColor: "#fff",
        border: "1px solid #d1d5db",
        color: "#374151",
        padding: "8px 16px",
        borderRadius: "8px",
        fontSize: "13px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "all 0.2s"
    },

    // Table
    tableWrapper: {
        width: "100%",
        overflowX: "auto",
        padding: "0 10px"
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
        textAlign: "left"
    },
    th: {
        padding: "15px 20px",
        fontSize: "13px",
        fontWeight: "600",
        color: "#6b7280",
        borderBottom: "1px solid #e5e7eb"
    },
    tr: {
        borderBottom: "1px solid #f3f4f6",
        transition: "background 0.2s",
        "&:hover": { backgroundColor: "#f9fafb" }
    },
    td: {
        padding: "15px 20px",
        verticalAlign: "middle"
    },
    queueId: {
        fontWeight: "600",
        color: "#374151",
        fontSize: "14px"
    },
    deptText: {
        fontWeight: "700",
        color: "#1f2937",
        fontSize: "14px",
        marginBottom: "2px"
    },
    sympText: {
        fontSize: "12px",
        color: "#9ca3af"
    },
    dateText: {
        fontWeight: "600",
        color: "#374151",
        fontSize: "14px",
        marginBottom: "2px"
    },
    timeText: {
        fontSize: "12px",
        color: "#9ca3af"
    },
    badge: {
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "700",
        display: "inline-flex",
        alignItems: "center"
    },
    actionBtnCancel: {
        backgroundColor: "transparent",
        color: "#3b82f6",
        border: "none",
        fontSize: "13px",
        fontWeight: "600",
        cursor: "pointer",
        textDecoration: "underline"
    },
    actionBtnFeedback: {
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        padding: "6px 12px",
        borderRadius: "6px",
        fontSize: "12px",
        fontWeight: "600",
        cursor: "pointer",
    },
    disabledText: {
        fontSize: "12px",
        color: "#9ca3af"
    },
    spinner: {
        width: "24px",
        height: "24px",
        border: "3px solid #e5e7eb",
        borderTopColor: "#3b82f6",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
        margin: "0 auto 10px auto"
    },

    // Pagination
    pagination: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 25px",
        borderTop: "1px solid #f1f5f9"
    },
    pageInfo: {
        fontSize: "12px",
        color: "#6b7280"
    },
    pageControls: {
        display: "flex",
        alignItems: "center",
        gap: "10px"
    },
    pageBtn: {
        width: "30px",
        height: "30px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        backgroundColor: "#fff",
        color: "#374151",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        cursor: "pointer"
    },
    pageBtnDisabled: {
        width: "30px",
        height: "30px",
        borderRadius: "6px",
        border: "1px solid #f3f4f6",
        backgroundColor: "#f9fafb",
        color: "#d1d5db",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        cursor: "not-allowed"
    },
    pageNumber: {
        fontSize: "14px",
        fontWeight: "600",
        color: "#374151",
        minWidth: "20px",
        textAlign: "center"
    },

    // Info Box
    infoBox: {
        margin: "20px 25px 25px 25px",
        backgroundColor: "#eff6ff",
        borderRadius: "12px",
        padding: "20px",
        display: "flex",
        gap: "15px",
        alignItems: "flex-start"
    },
    infoIcon: {
        fontSize: "20px",
        marginTop: "2px"
    },
    infoTitle: {
        fontWeight: "700",
        color: "#1e3a8a",
        fontSize: "14px",
        marginBottom: "4px"
    },
    infoDesc: {
        fontSize: "13px",
        color: "#3b82f6",
        lineHeight: "1.6"
    },

    // Footer
    footer: {
        textAlign: "center",
        padding: "20px",
        color: "#9ca3af",
        fontSize: "12px",
        marginTop: "auto"
    },

    // Modal
    modalOverlay: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0,0,0,0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 100
    },
    modalContent: {
        background: "#fff",
        padding: "30px",
        borderRadius: "16px",
        width: "90%",
        maxWidth: "400px",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
    },
    modalTitle: {
        margin: "0 0 10px 0",
        fontSize: "18px",
        fontWeight: "700",
        color: "#1f2937"
    },
    modalDesc: {
        margin: "0 0 20px 0",
        fontSize: "14px",
        color: "#6b7280"
    },
    textarea: {
        width: "100%",
        minHeight: "100px",
        padding: "15px",
        marginBottom: "20px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        boxSizing: "border-box",
        fontFamily: "inherit",
        fontSize: "14px",
        resize: "vertical"
    },
    modalActions: {
        display: "flex",
        gap: "10px",
    },
    closeModalBtn: {
        flex: 1,
        padding: "12px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        background: "#fff",
        color: "#4b5563",
        fontWeight: "600",
        cursor: "pointer",
    },
    confirmCancelBtn: {
        flex: 1,
        padding: "12px",
        borderRadius: "8px",
        border: "none",
        background: "#ef4444",
        color: "white",
        fontWeight: "600",
        cursor: "pointer",
    },
};

// Add keyframes for spinner
document.head.insertAdjacentHTML("beforeend", `<style>@keyframes spin { 100% { transform: rotate(360deg); } }</style>`);
