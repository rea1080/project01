import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, query, getDocs, updateDoc, doc, getDoc, addDoc, serverTimestamp, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    const [filterStatus, setFilterStatus] = useState("all");
    const [filterDepartment, setFilterDepartment] = useState("all");

    // Custom Modal for Rejecting
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [selectedBookingId, setSelectedBookingId] = useState("");
    const [rejectReason, setRejectReason] = useState("");

    const [adminNotifications, setAdminNotifications] = useState([]);

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                // Check if user is admin
                const docSnap = await getDoc(doc(db, "users", currentUser.uid));
                if (docSnap.exists() && docSnap.data().role === "admin") {
                    setIsAdmin(true);
                    fetchBookings();
                    fetchAdminNotifications();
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

    const fetchBookings = async () => {
        try {
            setLoading(true);
            const q = query(collection(db, "bookings"));
            const querySnapshot = await getDocs(q);
            const bookingsData = [];
            querySnapshot.forEach((docSnap) => {
                bookingsData.push({ id: docSnap.id, ...docSnap.data() });
            });
            // Sort in memory by date/time (newest first for simplicity, or by date)
            bookingsData.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
                return dateB - dateA;
            });
            setBookings(bookingsData);
        } catch (error) {
            console.error("Error fetching bookings:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAdminNotifications = async () => {
        try {
            const nQ = query(collection(db, "notifications"), where("userId", "==", "admin"));
            const nSnap = await getDocs(nQ);
            const nList = [];
            nSnap.forEach(d => nList.push({ id: d.id, ...d.data() }));
            nList.sort((a,b) => (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0));
            setAdminNotifications(nList.slice(0, 5));
        } catch (error) {
            console.error("Error fetching admin notifications:", error);
        }
    };

    const handleApprove = async (id) => {
        if (window.confirm("ยืนยันการอนุมัติคิวนี้?")) {
            try {
                const b = bookings.find(x => x.id === id);
                await updateDoc(doc(db, "bookings", id), {
                    status: "approved",
                    approvedAt: new Date(),
                });

                if (b && b.userId) {
                    await addDoc(collection(db, "notifications"), {
                        userId: b.userId,
                        title: "คิวของคุณได้รับอนุมัติแล้ว",
                        message: `คิวแผนก ${b.department || ''} วันที่ ${b.date || ''} อนุมัติเรียบร้อยแล้ว`,
                        type: "queue_approve",
                        isRead: false,
                        createdAt: serverTimestamp()
                    });
                }

                alert("อนุมัติสำเร็จ");
                fetchBookings();
            } catch (error) {
                console.error("Error approving:", error);
                alert("เกิดข้อผิดพลาด");
            }
        }
    };

    const handleOpenRejectModal = (id) => {
        setSelectedBookingId(id);
        setRejectReason("");
        setRejectModalOpen(true);
    };

    const handleReject = async () => {
        if (!rejectReason) {
            alert("กรุณาระบุเหตุผลที่ยกเลิก");
            return;
        }
        try {
            const b = bookings.find(x => x.id === selectedBookingId);
            await updateDoc(doc(db, "bookings", selectedBookingId), {
                status: "cancelled",
                cancelReason: rejectReason,
                cancelledAt: new Date(),
                cancelledBy: "admin",
            });

            if (b && b.userId) {
                await addDoc(collection(db, "notifications"), {
                    userId: b.userId,
                    title: "คิวนัดหมายถูกยกเลิก",
                    message: `คิวแผนก ${b.department || ''} ถูกยกเลิกโดยระบบ: ${rejectReason}`,
                    type: "queue_reject",
                    isRead: false,
                    createdAt: serverTimestamp()
                });
            }

            alert("ยกเลิกคิวสำเร็จ");
            setRejectModalOpen(false);
            fetchBookings();
        } catch (error) {
            console.error("Error rejecting:", error);
            alert("เกิดข้อผิดพลาด");
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "pending": return "#f59e0b";
            case "approved": return "#10b981";
            case "cancelled": return "#ef4444";
            default: return "#6b7280";
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case "pending": return "รออนุมัติ";
            case "approved": return "ยืนยันแล้ว";
            case "cancelled": return "ยกเลิกแล้ว";
            default: return "ไม่ทราบสถานะ";
        }
    };

    if (!isAdmin) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังตรวจสอบสิทธิ์...</div>;
    }

    const filteredBookings = bookings.filter(b => {
        const matchStatus = filterStatus === "all" || b.status === filterStatus;
        const matchDept = filterDepartment === "all" || b.department === filterDepartment;
        return matchStatus && matchDept;
    });

    // Get unique departments for the filter dropdown
    const availableDepartments = [...new Set(bookings.map(b => b.department).filter(Boolean))];

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <div style={styles.header}>
                    <h2 style={styles.title}>ระบบจัดการคิว (Admin)</h2>
                    <div>
                        <button onClick={() => navigate("/admin-activities")} style={{ ...styles.settingsButton, background: "#8b5cf6" }}>
                            จัดการกิจกรรม
                        </button>
                        <button onClick={() => navigate("/admin-reports")} style={{ ...styles.settingsButton, background: "#10b981" }}>
                            รายงานและสถิติ
                        </button>
                        <button onClick={() => navigate("/admin-settings")} style={styles.settingsButton}>
                            ตั้งค่าคิว
                        </button>
                        <button onClick={() => navigate("/dashboard")} style={styles.backButton}>
                            กลับหน้าหลัก
                        </button>
                    </div>
                </div>

                {adminNotifications.length > 0 && (
                    <div style={{ background: '#fff', padding: '15px', borderRadius: '10px', marginBottom: '20px', borderLeft: '4px solid #3b82f6', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                        <h4 style={{ margin: '0 0 10px 0', color: '#1f2937', fontSize: '14px' }}>🔔 การแจ้งเตือนล่าสุด</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {adminNotifications.map(n => (
                                <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', paddingBottom: '8px', borderBottom: '1px solid #f3f4f6' }}>
                                    <span style={{ fontWeight: '600', color: '#374151' }}>{n.title}</span>
                                    <span style={{ color: '#6b7280' }}>{n.message}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div style={styles.filterSection}>
                    <div style={styles.tabsContainer}>
                        <button 
                            onClick={() => setFilterStatus("all")} 
                            style={{ ...styles.tabBtn, ...(filterStatus === "all" ? styles.activeTab : {}) }}
                        >ทั้งหมด</button>
                        <button 
                            onClick={() => setFilterStatus("pending")} 
                            style={{ ...styles.tabBtn, ...(filterStatus === "pending" ? styles.activeTab : {}) }}
                        >รออนุมัติ</button>
                        <button 
                            onClick={() => setFilterStatus("approved")} 
                            style={{ ...styles.tabBtn, ...(filterStatus === "approved" ? styles.activeTab : {}) }}
                        >ยืนยันแล้ว</button>
                        <button 
                            onClick={() => setFilterStatus("cancelled")} 
                            style={{ ...styles.tabBtn, ...(filterStatus === "cancelled" ? styles.activeTab : {}) }}
                        >ยกเลิกแล้ว</button>
                    </div>

                    <select 
                        value={filterDepartment} 
                        onChange={(e) => setFilterDepartment(e.target.value)}
                        style={styles.filterSelect}
                    >
                        <option value="all">ทุกแผนก/สาขา</option>
                        {availableDepartments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <p style={{ textAlign: "center" }}>กำลังโหลดข้อมูล...</p>
                ) : (
                    <div style={styles.tableContainer}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>วันที่/เวลา</th>
                                    <th style={styles.th}>ผู้ใช้งาน</th>
                                    <th style={styles.th}>แผนก</th>
                                    <th style={styles.th}>อาการ</th>
                                    <th style={styles.th}>สถานะ</th>
                                    <th style={styles.th}>การจัดการ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredBookings.map((booking) => (
                                    <tr key={booking.id} style={styles.tr}>
                                        <td style={styles.td}>{booking.date} <br /> {booking.time}</td>
                                        <td style={styles.td}>
                                            {booking.queueSequence && (
                                                <span style={{ fontWeight: 'bold', color: '#059669', display: 'block', marginBottom: '2px' }}>
                                                    คิวที่ {booking.queueSequence}
                                                </span>
                                            )}
                                            {booking.userEmail}
                                        </td>
                                        <td style={styles.td}>{booking.department}</td>
                                        <td style={styles.td}>{booking.symptoms}</td>
                                        <td style={styles.td}>
                                            <span style={{ ...styles.badge, backgroundColor: getStatusColor(booking.status) }}>
                                                {getStatusText(booking.status)}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            {booking.status === "pending" && (
                                                <div style={styles.actionButtons}>
                                                    <button onClick={() => handleApprove(booking.id)} style={styles.approveButton}>อนุมัติ</button>
                                                    <button onClick={() => handleOpenRejectModal(booking.id)} style={styles.rejectButton}>ยกเลิก</button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {filteredBookings.length === 0 && (
                                    <tr>
                                        <td colSpan="6" style={{ textAlign: "center", padding: "20px" }}>ไม่มีข้อมูล</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Reject Modal */}
                {rejectModalOpen && (
                    <div style={styles.modalOverlay}>
                        <div style={styles.modalContent}>
                            <h3>ยกเลิกคิว</h3>
                            <p>ระบุเหตุผลการยกเลิกให้ผู้ใช้ทราบ:</p>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                style={styles.textarea}
                                placeholder="เช่น คิวเต็ม, ประวัติผู้ป่วยไม่ครบ..."
                            />
                            <div style={styles.modalActions}>
                                <button onClick={() => setRejectModalOpen(false)} style={styles.closeModalButton}>ปิด</button>
                                <button onClick={handleReject} style={styles.confirmRejectButton}>ยืนยันการยกเลิก</button>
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
        justifyContent: "center",
        padding: "20px",
        backgroundColor: "#f3f4f6",
        fontFamily: "Inter, sans-serif",
    },
    card: {
        width: "100%",
        maxWidth: "1000px",
        background: "#fff",
        borderRadius: "15px",
        padding: "25px",
        boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
        borderBottom: "1px solid #e5e7eb",
        paddingBottom: "15px",
    },
    title: {
        margin: 0,
        color: "#1f2937",
    },
    settingsButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "none",
        background: "#6366f1",
        color: "#fff",
        cursor: "pointer",
        marginRight: "10px",
    },
    backButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        background: "#fff",
        color: "#4b5563",
        cursor: "pointer",
    },
    filterSection: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "10px",
        marginBottom: "20px",
    },
    tabsContainer: {
        display: "flex",
        gap: "10px",
    },
    tabBtn: {
        padding: "8px 16px",
        borderRadius: "20px",
        border: "1px solid #d1d5db",
        backgroundColor: "#f9fafb",
        color: "#4b5563",
        cursor: "pointer",
        fontSize: "14px",
        transition: "all 0.2s"
    },
    activeTab: {
        backgroundColor: "#3b82f6",
        color: "white",
        border: "1px solid #3b82f6",
        fontWeight: "bold"
    },
    filterSelect: {
        padding: "8px 12px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "14px",
        outline: "none",
        minWidth: "150px"
    },
    tableContainer: {
        overflowX: "auto",
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
    },
    th: {
        textAlign: "left",
        padding: "12px",
        borderBottom: "2px solid #e5e7eb",
        backgroundColor: "#f9fafb",
        color: "#4b5563",
    },
    td: {
        padding: "12px",
        borderBottom: "1px solid #e5e7eb",
        color: "#1f2937",
        verticalAlign: "top",
    },
    tr: {
        "&:hover": {
            backgroundColor: "#f9fafb",
        },
    },
    badge: {
        padding: "4px 8px",
        borderRadius: "12px",
        color: "white",
        fontSize: "12px",
        fontWeight: "bold",
        whiteSpace: "nowrap",
    },
    actionButtons: {
        display: "flex",
        gap: "5px",
    },
    approveButton: {
        padding: "6px 10px",
        borderRadius: "4px",
        border: "none",
        background: "#10b981",
        color: "white",
        cursor: "pointer",
        fontSize: "12px",
    },
    rejectButton: {
        padding: "6px 10px",
        borderRadius: "4px",
        border: "none",
        background: "#ef4444",
        color: "white",
        cursor: "pointer",
        fontSize: "12px",
    },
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
    },
    modalContent: {
        background: "#fff",
        padding: "20px",
        borderRadius: "10px",
        width: "90%",
        maxWidth: "400px",
    },
    textarea: {
        width: "100%",
        minHeight: "80px",
        padding: "10px",
        marginTop: "10px",
        marginBottom: "15px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        boxSizing: "border-box",
    },
    modalActions: {
        display: "flex",
        justifyContent: "flex-end",
        gap: "10px",
    },
    closeModalButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        background: "#fff",
        cursor: "pointer",
    },
    confirmRejectButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "none",
        background: "#ef4444",
        color: "white",
        cursor: "pointer",
    },
};
