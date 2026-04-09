import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, query, getDocs, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function AdminReports() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    const [stats, setStats] = useState({
        totalUsers: 0,
        totalBookings: 0,
        pendingBookings: 0,
        approvedBookings: 0,
        cancelledBookings: 0,
        avgRating: 0,
        totalFeedbacks: 0,
        departmentCounts: {},
        symptomsCount: {},
        totalActivityParticipants: 0,
        avgActivityRating: 0,
        totalActivityFeedbacks: 0
    });
    const [rawBookings, setRawBookings] = useState([]);
    const [monthlyFeedbacks, setMonthlyFeedbacks] = useState([]);
    
    // Add Month/Year state
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const monthNamesThai = [
        "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ];

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const docSnap = await getDoc(doc(db, "users", currentUser.uid));
                if (docSnap.exists() && docSnap.data().role === "admin") {
                    setIsAdmin(true);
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

    // Refetch when month/year changes or when admin becomes verified
    useEffect(() => {
        if (isAdmin) {
            fetchStatistics();
        }
    }, [isAdmin, selectedMonth, selectedYear]);

    const fetchStatistics = async () => {
        try {
            setLoading(true);

            // 1. Fetch Users Count
            const usersSnap = await getDocs(collection(db, "users"));
            let totalUsers = 0;
            usersSnap.forEach((docSnap) => {
                const u = docSnap.data();
                if (u.createdAt) {
                    const d = u.createdAt.seconds ? new Date(u.createdAt.seconds * 1000) : new Date(u.createdAt);
                    if (d.getFullYear() === selectedYear && d.getMonth() === selectedMonth) {
                        totalUsers++;
                    }
                }
            });

            // 2. Fetch Bookings Stats
            const bookingsSnap = await getDocs(collection(db, "bookings"));
            let totalBookings = 0;
            let pendingBookings = 0;
            let approvedBookings = 0;
            let cancelledBookings = 0;
            const departmentCounts = {};
            const symptomsCount = {};
            const rawBookingsList = [];

            bookingsSnap.forEach((docSnap) => {
                const b = docSnap.data();
                
                // Monthly Filter
                if (b.date) {
                    const [y, m] = b.date.split('-');
                    if (parseInt(y) !== selectedYear || parseInt(m) !== selectedMonth + 1) {
                        return; // Skip if not current selected month
                    }
                }

                totalBookings++;
                rawBookingsList.push(b);

                if (b.status === "pending") pendingBookings++;
                else if (b.status === "approved") approvedBookings++;
                else if (b.status === "cancelled") cancelledBookings++;

                if (b.department) {
                    departmentCounts[b.department] = (departmentCounts[b.department] || 0) + 1;
                }

                // count symptoms/diseases
                if (b.symptoms) {
                    const symps = b.symptoms.trim().split(/[\s,]+/);
                    symps.forEach(w => {
                        w = w.trim();
                        if (w && w !== "-" && w.length > 2) {
                            symptomsCount[w] = (symptomsCount[w] || 0) + 1;
                        }
                    });
                }
            });

            // 3. Fetch Feedbacks Stats
            const feedbacksSnap = await getDocs(collection(db, "feedbacks"));
            let totalFeedbacks = 0;
            let sumRating = 0;
            
            let totalActivityFeedbacks = 0;
            let sumActivityRating = 0;
            
            const rawFeedbacksList = [];

            feedbacksSnap.forEach((docSnap) => {
                const f = docSnap.data();
                
                // Monthly Filter for feedbacks
                if (f.date) {
                    // Try to use the event date if available
                    const [y, m] = f.date.split('-');
                    if (parseInt(y) !== selectedYear || parseInt(m) !== selectedMonth + 1) {
                        return; // Skip
                    }
                } else if (f.createdAt) {
                    // Fallback to submission date
                    const d = new Date(f.createdAt.seconds ? f.createdAt.seconds * 1000 : f.createdAt);
                    if (d.getFullYear() !== selectedYear || d.getMonth() !== selectedMonth) {
                        return; // Skip if not current selected month
                    }
                }
                
                f.id = docSnap.id;
                rawFeedbacksList.push(f);

                if (f.type === "activity") {
                    totalActivityFeedbacks++;
                    sumActivityRating += f.rating || 0;
                } else {
                    totalFeedbacks++;
                    sumRating += f.rating || 0;
                }
            });

            let avgRating = totalFeedbacks > 0 ? (sumRating / totalFeedbacks).toFixed(1) : 0;
            let avgActivityRating = totalActivityFeedbacks > 0 ? (sumActivityRating / totalActivityFeedbacks).toFixed(1) : 0;

            // 4. Fetch Activities Stats
            const actsSnap = await getDocs(collection(db, "activities"));
            let totalActivityParticipants = 0;
            actsSnap.forEach(docSnap => {
                const act = docSnap.data();
                
                // Monthly Filter for activities
                if (act.date) {
                    const [y, m] = act.date.split('-');
                    if (parseInt(y) !== selectedYear || parseInt(m) !== selectedMonth + 1) {
                        return; // Skip if not current selected month
                    }
                }
                
                totalActivityParticipants += act.registeredCount || 0;
            });

            setStats({
                totalUsers,
                totalBookings,
                pendingBookings,
                approvedBookings,
                cancelledBookings,
                avgRating,
                totalFeedbacks,
                departmentCounts,
                symptomsCount,
                totalActivityParticipants,
                avgActivityRating,
                totalActivityFeedbacks
            });
            setRawBookings(rawBookingsList);
            setMonthlyFeedbacks(rawFeedbacksList.sort((a,b) => b.createdAt - a.createdAt));

        } catch (error) {
            console.error("Error fetching stats:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExportCSV = () => {
        if (rawBookings.length === 0) {
            alert("ไม่มีข้อมูลสำหรับส่งออก");
            return;
        }

        const headers = ["วันที่", "เวลา", "อีเมลผู้ใช้", "แผนก/สาขา", "อาการเบื้องต้น", "สถานะ"];
        const rows = rawBookings.map(b => [
            b.date || "-",
            b.time || "-",
            b.userEmail || "-",
            b.department || "-",
            b.symptoms ? b.symptoms.replace(/,/g, ' ') : "-",
            b.status || "-"
        ]);

        const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `bookings_report_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isAdmin) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังตรวจสอบสิทธิ์...</div>;
    }

    return (
        <div style={styles.container}>
            <div style={styles.content}>
                <div style={styles.header}>
                    <h2 style={styles.title}>รายงานและสถิติ (Admin)</h2>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <select 
                            value={selectedMonth} 
                            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                            style={styles.monthSelect}
                        >
                            {monthNamesThai.map((m, i) => <option key={i} value={i}>{m}</option>)}
                        </select>
                        <select 
                            value={selectedYear} 
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            style={styles.monthSelect}
                        >
                            {[...Array(5)].map((_, i) => {
                                const yr = new Date().getFullYear() - 2 + i;
                                return <option key={yr} value={yr}>{yr + 543}</option>;
                            })}
                        </select>
                        
                        <button onClick={handleExportCSV} style={{...styles.backButton, background: '#10b981', color: '#fff', borderColor: '#10b981', marginRight: '5px'}}>
                            📥 ส่งออกข้อมูล (CSV)
                        </button>
                        <button onClick={() => navigate("/admin-dashboard")} style={styles.backButton}>
                            กลับหน้าระบบ
                        </button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ textAlign: "center" }}>กำลังโหลดข้อมูล...</p>
                ) : (
                    <>
                        <div style={styles.grid}>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>ผู้ใช้ใหม่ที่สมัครสมาชิก</h3>
                                <p style={styles.statValue}>{stats.totalUsers} <span style={styles.statLabel}>คน</span></p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>คิวจองทั้งหมด</h3>
                                <p style={{ ...styles.statValue, color: "#3b82f6" }}>{stats.totalBookings} <span style={styles.statLabel}>คิว</span></p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>คิวที่รออนุมัติ</h3>
                                <p style={{ ...styles.statValue, color: "#f59e0b" }}>{stats.pendingBookings} <span style={styles.statLabel}>คิว</span></p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>คิวที่อนุมัติแล้ว</h3>
                                <p style={{ ...styles.statValue, color: "#10b981" }}>{stats.approvedBookings} <span style={styles.statLabel}>คิว</span></p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>คิวที่ถูกยกเลิก</h3>
                                <p style={{ ...styles.statValue, color: "#ef4444" }}>{stats.cancelledBookings} <span style={styles.statLabel}>คิว</span></p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>ความพึงพอใจการจองคิว</h3>
                                <p style={{ ...styles.statValue, color: "#8b5cf6" }}>
                                    {stats.avgRating} <span style={styles.statLabel}>/ 5 ดาว ({stats.totalFeedbacks} รีวิว)</span>
                                </p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>ผู้เข้าร่วมกิจกรรมทั้งหมด</h3>
                                <p style={{ ...styles.statValue, color: "#059669" }}>
                                    {stats.totalActivityParticipants} <span style={styles.statLabel}>คน</span>
                                </p>
                            </div>
                            <div style={styles.statCard}>
                                <h3 style={styles.statTitle}>ความพึงพอใจในกิจกรรม</h3>
                                <p style={{ ...styles.statValue, color: "#14b8a6" }}>
                                    {stats.avgActivityRating} <span style={styles.statLabel}>/ 5 ดาว ({stats.totalActivityFeedbacks} รีวิว)</span>
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div style={styles.chartCard}>
                                <h3 style={{ marginTop: 0, color: "#1f2937" }}>สถิติการใช้บริการแยกตามแผนก</h3>
                                <div style={styles.barContainer}>
                                    {Object.keys(stats.departmentCounts).length > 0 ? (
                                        Object.entries(stats.departmentCounts).map(([dept, count]) => {
                                            const percentage = Math.round((count / stats.totalBookings) * 100);
                                            return (
                                                <div key={dept} style={styles.barRow}>
                                                    <div style={styles.barLabel}>{dept}</div>
                                                    <div style={styles.barWrapper}>
                                                        <div style={{ ...styles.barFill, width: `${percentage}%` }}></div>
                                                    </div>
                                                    <div style={styles.barValue}>{count} ({percentage}%)</div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <p>ไม่มีข้อมูล</p>
                                    )}
                                </div>
                            </div>

                            <div style={styles.chartCard}>
                                <h3 style={{ marginTop: 0, color: "#1f2937" }}>สถิติโรค / อาการป่วย</h3>
                                <div style={styles.barContainer}>
                                    {Object.keys(stats.symptomsCount).length > 0 ? (
                                        Object.entries(stats.symptomsCount)
                                            .sort((a, b) => b[1] - a[1]) // Sort descending
                                            .slice(0, 5) // Show top 5
                                            .map(([symptom, count]) => {
                                                const maxCount = Math.max(...Object.values(stats.symptomsCount));
                                                const percentage = Math.round((count / maxCount) * 100);
                                                return (
                                                    <div key={symptom} style={styles.barRow}>
                                                        <div style={{ ...styles.barLabel, color: '#ef4444' }}>{symptom}</div>
                                                        <div style={styles.barWrapper}>
                                                            <div style={{ ...styles.barFill, width: `${percentage}%`, background: '#f87171' }}></div>
                                                        </div>
                                                        <div style={{ ...styles.barValue, color: '#ef4444' }}>{count} เคส</div>
                                                    </div>
                                                );
                                            })
                                    ) : (
                                        <p>ไม่มีข้อมูล</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Feedbacks Detailed View */}
                        <div style={styles.feedbackSection}>
                            <h3 style={{ marginTop: 0, color: "#1f2937", marginBottom: '15px' }}>รายละเอียดข้อเสนอแนะความพึงพอใจ (ประจำเดือน)</h3>
                            {monthlyFeedbacks.length > 0 ? (
                                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    <table style={styles.feedbackTable}>
                                        <thead style={{ position: 'sticky', top: 0, background: '#fff' }}>
                                            <tr>
                                                <th style={styles.th}>วันที่</th>
                                                <th style={styles.th}>ประเภท</th>
                                                <th style={styles.th}>คะแนน (ดาว)</th>
                                                <th style={styles.th}>ข้อเสนอแนะ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {monthlyFeedbacks.map(f => (
                                                <tr key={f.id} style={styles.tr}>
                                                    <td style={styles.td}>{f.createdAt ? new Date(f.createdAt.seconds * 1000).toLocaleDateString('th-TH') : '-'}</td>
                                                    <td style={styles.td}>
                                                        {f.type === 'activity' ? 
                                                            <span style={{color: '#059669', background: '#d1fae5', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold'}}>กิจกรรม</span> : 
                                                            <span style={{color: '#3b82f6', background: '#dbeafe', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold'}}>การจองคิว</span>
                                                        }
                                                    </td>
                                                    <td style={styles.td}>{'⭐'.repeat(f.rating || 0)} <span style={{color: '#9ca3af', fontSize: '12px'}}>({f.rating})</span></td>
                                                    <td style={styles.td}>{f.comment || <span style={{color:'#9ca3af', fontStyle:'italic'}}>ไม่มีข้อความอธิบาย</span>}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px' }}>ไม่มีข้อมูลข้อเสนอแนะในเดือนนี้</p>
                            )}
                        </div>

                    </>
                )}
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        fontFamily: "Inter, sans-serif",
        padding: "20px",
        display: "flex",
        justifyContent: "center",
    },
    content: {
        width: "100%",
        maxWidth: "1000px",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
        background: "#fff",
        padding: "15px 20px",
        borderRadius: "10px",
        boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
    },
    title: { margin: 0, color: "#1f2937" },
    backButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        background: "#fff",
        cursor: "pointer",
    },
    monthSelect: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        backgroundColor: "#fff",
        fontSize: "14px",
        color: "#374151"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        gap: "15px",
        marginBottom: "20px",
    },
    statCard: {
        background: "#fff",
        padding: "20px",
        borderRadius: "10px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
    },
    statTitle: {
        margin: "0 0 10px 0",
        fontSize: "15px",
        color: "#6b7280",
        fontWeight: "600",
    },
    statValue: {
        margin: 0,
        fontSize: "32px",
        fontWeight: "bold",
        color: "#1f2937",
        display: "flex",
        alignItems: "baseline",
        gap: "5px"
    },
    statLabel: {
        fontSize: "14px",
        color: "#6b7280",
        fontWeight: "normal",
    },
    chartCard: {
        background: "#fff",
        padding: "20px",
        borderRadius: "10px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    },
    barContainer: {
        display: "flex",
        flexDirection: "column",
        gap: "15px",
        marginTop: "20px",
    },
    barRow: {
        display: "flex",
        alignItems: "center",
        gap: "15px",
    },
    barLabel: {
        width: "150px",
        fontSize: "14px",
        color: "#4b5563",
        fontWeight: "500",
        textAlign: "right",
    },
    barWrapper: {
        flex: 1,
        height: "12px",
        background: "#e5e7eb",
        borderRadius: "6px",
        overflow: "hidden",
    },
    barFill: {
        height: "100%",
        background: "#3b82f6",
        borderRadius: "6px",
    },
    barValue: {
        width: "80px",
        fontSize: "13px",
        color: "#4b5563",
    }
};
