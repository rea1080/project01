import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, query, getDocs, addDoc, doc, updateDoc, increment, serverTimestamp, where, deleteDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function ActivitiesPage() {
    const [user, setUser] = useState(null);
    const [activities, setActivities] = useState([]);
    const [userRegistrations, setUserRegistrations] = useState([]);
    const [userFeedbackStatus, setUserFeedbackStatus] = useState({});
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState(false);

    const [activeTab, setActiveTab] = useState("all"); // "all", "news", "activities", "my_events"

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                navigate("/");
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user]);

    const fetchData = async () => {
        try {
            setLoading(true);

            // Fetch all activities
            const actsQ = query(collection(db, "activities"));
            const actsSnap = await getDocs(actsQ);
            const actsData = [];
            actsSnap.forEach(docSnap => actsData.push({ id: docSnap.id, ...docSnap.data() }));

            // Sort: pinned first, then by date
            actsData.sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;
                return new Date(b.date) - new Date(a.date);
            });
            setActivities(actsData);

            // Fetch user's registered activities
            const regQ = query(collection(db, "activity_registrations"), where("userId", "==", user.uid));
            const regSnap = await getDocs(regQ);
            const regs = [];
            const feedbacks = {};
            regSnap.forEach(docSnap => {
                const data = docSnap.data();
                regs.push(data.activityId);
                feedbacks[data.activityId] = data.hasFeedback || false;
            });
            setUserRegistrations(regs);
            setUserFeedbackStatus(feedbacks);

        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (activity) => {
        if (activity.registeredCount >= (activity.maxParticipants || 100)) {
            alert("กิจกรรมนี้เต็มแล้ว");
            return;
        }

        if (window.confirm(`ยืนยันการลงทะเบียนเข้าร่วมกิจกรรม:\n${activity.title}?`)) {
            setRegistering(true);
            try {
                // Create registration
                await addDoc(collection(db, "activity_registrations"), {
                    userId: user.uid,
                    userEmail: user.email,
                    activityId: activity.id,
                    activityTitle: activity.title,
                    registeredAt: serverTimestamp(),
                });

                // Increment count
                await updateDoc(doc(db, "activities", activity.id), {
                    registeredCount: increment(1)
                });

                // Create Notification
                await addDoc(collection(db, "notifications"), {
                    userId: user.uid,
                    title: "ลงทะเบียนกิจกรรมสำเร็จ",
                    message: `คุณได้ลงทะเบียนเข้าร่วมกิจกรรม "${activity.title}" เรียบร้อยแล้ว`,
                    type: "activity",
                    isRead: false,
                    createdAt: serverTimestamp()
                });

                // Notify Admin
                await addDoc(collection(db, "notifications"), {
                    userId: "admin",
                    title: "การลงทะเบียนกิจกรรมใหม่",
                    message: `ผู้ใช้งาน ${user.email} ได้ลงทะเบียนเข้าร่วม "${activity.title}"`,
                    type: "admin_activity_reg",
                    isRead: false,
                    activityId: activity.id,
                    createdAt: serverTimestamp()
                });

                alert("ลงทะเบียนเข้าร่วมกิจกรรมสำเร็จ!");
                fetchData();
            } catch (error) {
                console.error("Error registering:", error);
                alert("เกิดข้อผิดพลาดในการลงทะเบียน");
            } finally {
                setRegistering(false);
            }
        }
    };

    const handleUnregister = async (activity) => {
        if (window.confirm(`ยืนยันการยกเลิกการเข้าร่วมกิจกรรม:\n${activity.title}?`)) {
            setRegistering(true);
            try {
                // Find registration doc
                const regQ = query(
                    collection(db, "activity_registrations"),
                    where("userId", "==", user.uid),
                    where("activityId", "==", activity.id)
                );
                const regSnap = await getDocs(regQ);
                if (!regSnap.empty) {
                    const regDocId = regSnap.docs[0].id;
                    await deleteDoc(doc(db, "activity_registrations", regDocId));

                    // Decrement count
                    await updateDoc(doc(db, "activities", activity.id), {
                        registeredCount: increment(-1)
                    });

                    // Create Notification
                    await addDoc(collection(db, "notifications"), {
                        userId: user.uid,
                        title: "ยกเลิกเข้าร่วมกิจกรรมสำเร็จ",
                        message: `คุณได้ยกเลิกการเข้าร่วมกิจกรรม "${activity.title}" เรียบร้อยแล้ว`,
                        type: "activity_cancel",
                        isRead: false,
                        createdAt: serverTimestamp()
                    });

                    alert("ยกเลิกการเข้าร่วมกิจกรรมสำเร็จ");
                    fetchData();
                }
            } catch (error) {
                console.error("Error unregistering:", error);
                alert("เกิดข้อผิดพลาดในการยกเลิก");
            } finally {
                setRegistering(false);
            }
        }
    };

    const filteredActivities = activities.filter(act => {
        if (activeTab === "all") return true;
        if (activeTab === "my_events") return userRegistrations.includes(act.id);
        if (activeTab === "activities") return act.category === "กิจกรรมส่งเสริมสุขภาพ";
        if (activeTab === "news") return act.category !== "กิจกรรมส่งเสริมสุขภาพ";
        return true;
    });

    const getBadgeStyle = (category) => {
        if (category === "กิจกรรมส่งเสริมสุขภาพ") {
            return { background: '#e0e7ff', color: '#6366f1', text: 'กิจกรรม (ACTIVITY)' };
        } else if (category === "ประกาศสำคัญ") {
            return { background: '#fee2e2', color: '#ef4444', text: 'ประกาศสำคัญ (NOTICE)' };
        } else if (category === "สาระน่ารู้") {
            return { background: '#fef3c7', color: '#d97706', text: 'สาระน่ารู้ (TIPS)' };
        } else {
            return { background: '#e0f2fe', color: '#0ea5e9', text: category || 'ข่าวสาร (NEWS)' };
        }
    };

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
                    <span style={{ ...styles.navLink, color: '#10b981', borderBottom: '2px solid #10b981' }}>ข่าวประชาสัมพันธ์</span>
                    <span onClick={() => navigate("/services")} style={styles.navLink}>บริการของเรา</span>
                    <span onClick={() => navigate("/contact")} style={styles.navLink}>ติดต่อเรา</span>
                </div>
            </nav>

            {/* Header Banner */}
            <div style={styles.headerBanner}>
                <div style={styles.bannerContent}>
                    <h1 style={styles.bannerTitle}>ข่าวสารและกิจกรรมทั้งหมด</h1>
                    <p style={styles.bannerSub}>ติดตามความเคลื่อนไหว ประกาศสำคัญ และกิจกรรมส่งเสริมสุขภาพจาก รพ.สต. โคกเคียน</p>
                </div>
            </div>

            {/* Main Content */}
            <div style={styles.main}>

                {/* Tabs */}
                <div style={styles.tabsContainer}>
                    <button
                        onClick={() => setActiveTab("all")}
                        style={activeTab === "all" ? styles.tabActive : styles.tabInactive}
                    >
                        ทั้งหมด
                    </button>
                    <button
                        onClick={() => setActiveTab("news")}
                        style={activeTab === "news" ? styles.tabActive : styles.tabInactive}
                    >
                        ข่าวสาร/ประกาศ
                    </button>
                    <button
                        onClick={() => setActiveTab("activities")}
                        style={activeTab === "activities" ? styles.tabActive : styles.tabInactive}
                    >
                        กิจกรรม
                    </button>
                    <button
                        onClick={() => setActiveTab("my_events")}
                        style={activeTab === "my_events" ? { ...styles.tabActive, backgroundColor: '#059669', color: '#fff' } : { ...styles.tabInactive, border: '1px solid #10b981', color: '#10b981' }}
                    >
                        กิจกรรมของคุณ ({userRegistrations.length})
                    </button>
                </div>

                {loading ? (
                    <div style={styles.loadingContainer}>
                        <div style={styles.spinner}></div>
                        <p style={{ color: '#6b7280' }}>กำลังโหลดข้อมูล...</p>
                    </div>
                ) : filteredActivities.length === 0 ? (
                    <div style={styles.emptyContainer}>
                        <div style={{ fontSize: '48px', marginBottom: '10px' }}>📭</div>
                        <h3 style={{ color: '#374151', margin: '0 0 10px 0' }}>ไม่พบข้อมูล</h3>
                        <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>ยังไม่มีข่าวสารหรือกิจกรรมในหมวดหมู่นี้</p>
                    </div>
                ) : (
                    <div style={styles.grid}>
                        {filteredActivities.map(act => {
                            const isRegistered = userRegistrations.includes(act.id);
                            const hasFeedback = userFeedbackStatus[act.id];
                            const maxP = act.maxParticipants || 100;
                            const isFull = (act.registeredCount || 0) >= maxP;
                            const badgeStyle = getBadgeStyle(act.category);

                            // Check if activity is in the past to allow evaluation
                            const isPast = new Date(act.date) < new Date(new Date().setHours(0,0,0,0));

                            // Use real uploaded image or fall back to mock images
                            let bgImg = act.imageUrl ? `url(${act.imageUrl})` : "url(https://maps.googleapis.com/maps/api/staticmap?center=khok+khian,narathiwat&zoom=12&size=400x150&sensor=false)";
                            if (!act.imageUrl && act.category === "กิจกรรมส่งเสริมสุขภาพ") {
                                bgImg = "url(https://maps.googleapis.com/maps/api/staticmap?center=narathiwat+hospital&zoom=13&size=400x150&sensor=false)";
                            }

                            return (
                                <div key={act.id} style={styles.card}>
                                    <div style={{ ...styles.cardImg, backgroundImage: bgImg }}></div>
                                    <div style={styles.cardContent}>
                                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                                            {act.isPinned && (
                                                <div style={{ ...styles.badge, background: '#fef2f2', color: '#ef4444', border: '1px solid #fee2e2', marginBottom: '0' }}>
                                                    📌 ปักหมุด
                                                </div>
                                            )}
                                            <div style={{ ...styles.badge, background: badgeStyle.background, color: badgeStyle.color, marginBottom: '0' }}>
                                                {badgeStyle.text}
                                            </div>
                                        </div>

                                        <h3 style={styles.actTitle}>{act.title}</h3>

                                        <div style={styles.metaInfo}>
                                            <div style={styles.metaItem}>
                                                <span>📅</span> {act.date}
                                            </div>
                                            {act.location && (
                                                <div style={styles.metaItem}>
                                                    <span>📍</span> {act.location}
                                                </div>
                                            )}
                                        </div>

                                        <p style={styles.actDesc}>{act.description}</p>

                                        {act.category === "กิจกรรมส่งเสริมสุขภาพ" && (
                                            <div style={styles.progressSection}>
                                                <div style={styles.progressLabels}>
                                                    <span style={styles.progressText}>รับสมัครแล้ว {act.registeredCount || 0}/{maxP} คน</span>
                                                    <span style={styles.progressText}>{Math.round(((act.registeredCount || 0) / maxP) * 100)}%</span>
                                                </div>
                                                <div style={styles.progressBarTrack}>
                                                    <div style={{ ...styles.progressBarFill, width: `${((act.registeredCount || 0) / maxP) * 100}%` }}></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div style={styles.cardFooter}>
                                        {act.category !== "กิจกรรมส่งเสริมสุขภาพ" ? (
                                            <button style={{ ...styles.actionBtn, background: "#f3f4f6", color: "#4b5563" }}>
                                                อ่านรายละเอียด
                                            </button>
                                        ) : isRegistered ? (
                                            isPast ? (
                                                hasFeedback ? (
                                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                                                        <span style={{ fontSize: "13px", color: "#10b981", fontWeight: "bold" }}>✅ ประเมินแล้ว</span>
                                                        <button 
                                                            onClick={() => handleUnregister(act)}
                                                            disabled={registering}
                                                            style={{ ...styles.actionBtn, background: "transparent", color: "#ef4444", border: "1px solid #ef4444", padding: "8px" }}>
                                                            ❌ ยกเลิกการเข้าร่วม
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button 
                                                        onClick={() => navigate("/feedback", { state: { activity: act } })}
                                                        style={{ ...styles.actionBtn, background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0" }}>
                                                        🌟 ประเมินกิจกรรม
                                                    </button>
                                                )
                                            ) : (
                                                <button 
                                                    onClick={() => handleUnregister(act)}
                                                    disabled={registering}
                                                    style={{ ...styles.actionBtn, background: "#fef2f2", color: "#ef4444", border: "1px solid #fca5a5" }}>
                                                    ❌ ยกเลิกการเข้าร่วม
                                                </button>
                                            )
                                        ) : isPast ? (
                                            <button disabled style={{ ...styles.actionBtn, background: "#f3f4f6", color: "#9ca3af", cursor: "not-allowed" }}>
                                                ปิดรับลงทะเบียน (จัดกิจกรรมแล้ว)
                                            </button>
                                        ) : isFull ? (
                                            <button disabled style={{ ...styles.actionBtn, background: "#f3f4f6", color: "#9ca3af", cursor: "not-allowed" }}>
                                                เต็มแล้ว
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleRegister(act)}
                                                disabled={registering}
                                                style={{ ...styles.actionBtn, background: "#10b981", color: "#fff" }}
                                            >
                                                ลงทะเบียนเข้าร่วม
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div style={styles.footer}>
                <p style={styles.footerText}>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</p>
            </div>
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
        cursor: "pointer",
        paddingBottom: "4px",
        borderBottom: "2px solid transparent"
    },

    // Header Banner
    headerBanner: {
        backgroundColor: "#059669",
        background: "linear-gradient(135deg, #064e3b 0%, #059669 100%)",
        padding: "60px 40px",
        color: "#fff",
        textAlign: "center"
    },
    bannerContent: {
        maxWidth: "800px",
        margin: "0 auto"
    },
    bannerTitle: {
        margin: "0 0 15px 0",
        fontSize: "32px",
        fontWeight: "800"
    },
    bannerSub: {
        margin: 0,
        fontSize: "16px",
        color: "#d1fae5",
        opacity: 0.9
    },

    // Main
    main: {
        flex: 1,
        padding: "40px",
        maxWidth: "1200px",
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box",
        marginTop: "-40px" // Overlap banner slightly
    },

    // Tabs
    tabsContainer: {
        display: "flex",
        gap: "10px",
        marginBottom: "30px",
        backgroundColor: "#fff",
        padding: "10px",
        borderRadius: "12px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
        flexWrap: "wrap",
        justifyContent: "center"
    },
    tabInactive: {
        padding: "10px 20px",
        borderRadius: "8px",
        border: "none",
        backgroundColor: "transparent",
        color: "#4b5563",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "all 0.2s"
    },
    tabActive: {
        padding: "10px 20px",
        borderRadius: "8px",
        border: "none",
        backgroundColor: "#ecfdf5",
        color: "#10b981",
        fontSize: "14px",
        fontWeight: "700",
        cursor: "pointer",
        transition: "all 0.2s"
    },

    // States
    loadingContainer: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "50px 0"
    },
    spinner: {
        width: "40px",
        height: "40px",
        border: "3px solid #e5e7eb",
        borderTopColor: "#10b981",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
        marginBottom: "15px"
    },
    emptyContainer: {
        backgroundColor: "#fff",
        borderRadius: "16px",
        padding: "50px 20px",
        textAlign: "center",
        boxShadow: "0 4px 15px rgba(0,0,0,0.02)"
    },

    // Grid
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
        gap: "25px",
    },

    // Card
    card: {
        backgroundColor: "#fff",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
        display: "flex",
        flexDirection: "column",
        transition: "transform 0.2s",
        "&:hover": {
            transform: "translateY(-5px)"
        }
    },
    cardImg: {
        height: "160px",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: "#e5e7eb"
    },
    cardContent: {
        padding: "20px",
        flex: 1
    },
    badge: {
        fontSize: "10px",
        fontWeight: "700",
        padding: "4px 8px",
        borderRadius: "4px",
        marginBottom: "12px",
        display: "inline-block"
    },
    actTitle: {
        margin: "0 0 10px 0",
        fontSize: "18px",
        fontWeight: "700",
        color: "#1f2937",
        lineHeight: "1.4"
    },
    metaInfo: {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        marginBottom: "15px"
    },
    metaItem: {
        fontSize: "12px",
        color: "#6b7280",
        display: "flex",
        alignItems: "center",
        gap: "6px"
    },
    actDesc: {
        margin: "0 0 15px 0",
        fontSize: "13px",
        color: "#4b5563",
        lineHeight: "1.6",
        display: "-webkit-box",
        WebkitLineClamp: 3,
        WebkitBoxOrient: "vertical",
        overflow: "hidden"
    },
    progressSection: {
        marginTop: "15px"
    },
    progressLabels: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "5px"
    },
    progressText: {
        fontSize: "11px",
        fontWeight: "600",
        color: "#6b7280"
    },
    progressBarTrack: {
        height: "6px",
        backgroundColor: "#e5e7eb",
        borderRadius: "3px",
        overflow: "hidden"
    },
    progressBarFill: {
        height: "100%",
        backgroundColor: "#10b981",
        borderRadius: "3px"
    },
    cardFooter: {
        padding: "15px 20px",
        borderTop: "1px solid #f3f4f6",
        backgroundColor: "#fafafa"
    },
    actionBtn: {
        width: "100%",
        padding: "12px",
        borderRadius: "8px",
        border: "none",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "opacity 0.2s"
    },

    // Footer Mock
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

// Add keyframes for spinner if needed 
document.head.insertAdjacentHTML("beforeend", `<style>@keyframes spin { 100% { transform: rotate(360deg); } }</style>`);
