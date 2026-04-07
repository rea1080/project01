import { useEffect, useState } from "react";
import { auth, db } from "./firebase";
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit, updateDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [userData, setUserData] = useState(null);
  const [user, setUser] = useState(null);
  const [nextAppointment, setNextAppointment] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [activities, setActivities] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Fetch User Data
        const docSnap = await getDoc(doc(db, "users", currentUser.uid));
        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }

        // Fetch Next Appointment (Nearest upcoming)
        fetchNextAppointment(currentUser.uid);

        // Fetch Notifications
        fetchNotifications(currentUser.uid);

        // Fetch Activities
        fetchActivities();
      } else {
        navigate("/");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const fetchNextAppointment = async (uid) => {
    try {
      const q = query(
        collection(db, "bookings"),
        where("userId", "==", uid),
        where("status", "in", ["pending", "approved"])
      );
      const snap = await getDocs(q);

      let closest = null;
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      snap.forEach(docSnap => {
        const b = docSnap.data();
        if (b.date) {
          const bDate = new Date(b.date);
          if (bDate >= now) {
            if (!closest || bDate < new Date(closest.date)) {
              closest = { id: docSnap.id, ...b };
            }
          }
        }
      });
      setNextAppointment(closest);

      if (closest && closest.date) {
        const d = new Date(closest.date);
        const diffMs = d.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays === 1 || diffDays === 0) { // If tomorrow or today
          const notifId = `remind_${closest.id}`;
          const checkRef = doc(db, "notifications", notifId);
          const checkSnap = await getDoc(checkRef);
          if (!checkSnap.exists()) {
            await setDoc(checkRef, {
              userId: uid,
              title: diffDays === 0 ? "วันนี้คุณมีนัดหมาย" : "พรุ่งนี้มีนัดหมาย",
              message: `แผนก ${closest.department || 'ไม่ระบุแผนก'} เวลา ${closest.time || ''} น.`,
              type: "reminder",
              isRead: false,
              createdAt: serverTimestamp()
            });
            fetchNotifications(uid);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async (uid) => {
    try {
      const qUser = query(collection(db, "notifications"), where("userId", "==", uid));
      const qAll = query(collection(db, "notifications"), where("userId", "==", "all"));

      const [snapUser, snapAll] = await Promise.all([getDocs(qUser), getDocs(qAll)]);

      const notifs = [];
      snapUser.forEach(d => notifs.push({ id: d.id, ...d.data() }));
      snapAll.forEach(d => notifs.push({ id: d.id, ...d.data() }));

      notifs.sort((a, b) => {
        const timeA = a.createdAt?.toMillis() || 0;
        const timeB = b.createdAt?.toMillis() || 0;
        return timeB - timeA;
      });

      setNotifications(notifs.slice(0, 10)); // Top 10 latest
    } catch (e) {
      console.error("Error fetching notifications:", e);
    }
  };

  const fetchActivities = async () => {
    try {
      const snap = await getDocs(query(collection(db, "activities")));
      const acts = [];
      snap.forEach(d => acts.push({ id: d.id, ...d.data() }));

      // Sort: pinned first, then by date
      acts.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.date) - new Date(a.date);
      });

      setActivities(acts.slice(0, 2)); // Show only top 2
    } catch (e) {
      console.error("Error fetching activities for dashboard:", e);
    }
  };

  const markAsRead = async (id) => {
    try {
      await updateDoc(doc(db, "notifications", id), { isRead: true });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const monthNamesThaiAbbr = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

  return (
    <div style={styles.container}>
      {/* Navbar */}
      <nav style={styles.navbar}>
        <div style={styles.navBrand}>
          <div style={styles.logoIcon}>🏥</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={styles.brandNameTitle}>โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน</span>
            <span style={styles.brandNameSub}>KHOK KHIAN HEALTH PROMOTION HOSPITAL</span>
          </div>
        </div>

        <div style={styles.navLinks}>
          <div style={{ ...styles.navLink, color: '#10b981', borderBottom: '2px solid #10b981' }}>หน้าแรก<br /><span style={styles.navSub}>{"(Home)"}</span></div>
          <div onClick={() => navigate("/activities")} style={styles.navLink}>ข่าวประชาสัมพันธ์<br /><span style={styles.navSub}>{"(News)"}</span></div>
          <div onClick={() => navigate("/services")} style={styles.navLink}>บริการของเรา<br /><span style={styles.navSub}>{"(Services)"}</span></div>
          <div onClick={() => navigate("/contact")} style={styles.navLink}>ติดต่อเรา<br /><span style={styles.navSub}>{"(Contact)"}</span></div>
        </div>

        <div style={styles.userSection}>
          <div onClick={() => navigate("/profile")} style={{ ...styles.userBadge, cursor: "pointer" }} title="จัดการโปรไฟล์ของฉัน">
            <div style={styles.userInfoBox}>
              <span style={styles.userInfoText}>เข้าสู่ระบบด้วย Email</span>
              <span style={styles.userEmailText}>{user?.email?.length > 20 ? user.email.substring(0, 20) + '...' : user?.email || 'Loading...'}</span>
            </div>
            <div style={styles.profileAvatar}>👤</div>
          </div>

          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowNotifications(!showNotifications)} style={styles.bellIcon}>🔔</button>
            {notifications.some(n => !n.isRead) && <div style={{ position: 'absolute', top: '10px', right: '10px', width: '8px', height: '8px', background: 'red', borderRadius: '50%' }} />}

            {showNotifications && (
              <div style={styles.notificationDropdown}>
                <div style={{ padding: '15px', borderBottom: '1px solid #e5e7eb', fontWeight: 'bold' }}>การแจ้งเตือน</div>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>ไม่มีการแจ้งเตือน</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => markAsRead(n.id)}
                        style={{ ...styles.notificationItem, background: n.isRead ? '#fff' : '#f0fdf4' }}
                      >
                        <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>{n.title}</div>
                        <div style={{ fontSize: '13px', color: '#6b7280' }}>{n.message}</div>
                        <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '6px' }}>
                          {n.createdAt ? new Date(n.createdAt.seconds * 1000).toLocaleString('th-TH') : ''}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button onClick={handleLogout} style={styles.logoutBtn} title="ออกจากระบบ">🚪</button>
          {userData?.role === "admin" && (
            <button onClick={() => navigate("/admin-dashboard")} style={{ ...styles.logoutBtn, background: '#6366f1' }} title="สำหรับผู้ดูแลระบบ">⚙️</button>
          )}
        </div>
      </nav>

      {/* Main Content Dashboard */}
      <div style={styles.main}>
        <div style={styles.gridContainer}>

          {/* Left Column (Main features) */}
          <div style={styles.leftCol}>

            {/* News & Activities */}
            <div style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>📢 ข่าวสารและกิจกรรม (News & Activities)</h2>
              <div>
                <button style={styles.navDot}>&lt;</button>
                <button style={styles.navDot}>&gt;</button>
              </div>
            </div>

            <div style={styles.newsGrid}>
              {activities.length > 0 ? (
                activities.map(act => {
                  let bgImg = act.imageUrl ? `url(${act.imageUrl}) center/cover` : "url(https://maps.googleapis.com/maps/api/staticmap?center=khok+khian,narathiwat&zoom=12&size=400x150&sensor=false) center/cover";
                  if (!act.imageUrl && act.category === "กิจกรรมส่งเสริมสุขภาพ") {
                    bgImg = "url(https://maps.googleapis.com/maps/api/staticmap?center=narathiwat+hospital&zoom=13&size=400x150&sensor=false) center/cover";
                  }

                  let badgeColor = act.category === "กิจกรรมส่งเสริมสุขภาพ" ? { bg: '#e0e7ff', text: '#6366f1' } :
                    act.category === "ประกาศสำคัญ" ? { bg: '#fee2e2', text: '#ef4444' } :
                      act.category === "สาระน่ารู้" ? { bg: '#fef3c7', text: '#d97706' } :
                        { bg: '#e0f2fe', text: '#0ea5e9' };

                  return (
                    <div key={act.id} onClick={() => navigate("/activities")} style={styles.newsCard}>
                      <div style={{ ...styles.newsImage, background: bgImg }} />
                      <div style={styles.newsContent}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '10px' }}>
                          {act.isPinned && (
                            <span style={{ ...styles.badge, background: '#fef2f2', color: '#ef4444', border: '1px solid #fee2e2', marginBottom: 0 }}>
                              📌 ปักหมุด
                            </span>
                          )}
                          <span style={{ ...styles.badge, background: badgeColor.bg, color: badgeColor.text, marginBottom: 0 }}>
                            {act.category}
                          </span>
                        </div>
                        <h3 style={styles.newsTitle}>{act.title}</h3>
                        <p style={styles.newsDesc}>{act.description}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ color: '#6b7280', fontSize: '14px', gridColumn: 'span 2', textAlign: 'center', padding: '20px' }}>
                  ไม่มีข่าวสารในขณะนี้
                </div>
              )}
            </div>

            {/* Quick Booking */}
            <div style={styles.quickBookingCard}>
              <h2 style={{ margin: '0 0 5px 0', fontSize: '20px', color: '#fff' }}>จองบริการล่วงหน้า (Quick Booking)</h2>
              <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#a7f3d0' }}>ลดเวลารอคอย มั่นใจในบริการ นัดหมายได้ทุกที่ทุกเวลา</p>

              <div style={styles.quickBtnsGrid}>
                <button onClick={() => navigate("/booking")} style={styles.quickBtn}>
                  <div style={styles.quickBtnIcon}>📅</div>
                  จองคิวตรวจ
                </button>
                <button onClick={() => navigate("/booking", { state: { presetDepartment: "นวดแผนไทย" } })} style={styles.quickBtn}>
                  <div style={styles.quickBtnIcon}>🌿</div>
                  นวดแผนไทย
                </button>
                <button onClick={() => navigate("/history")} style={styles.quickBtn}>
                  <div style={styles.quickBtnIcon}>📄</div>
                  ประวัติ/รับรอง
                </button>
                <button style={styles.quickBtn}>
                  <div style={styles.quickBtnIcon}>🛡️</div>
                  สิทธิบัตรทอง
                </button>
              </div>
            </div>

            {/* Service Categories */}
            <h2 style={{ ...styles.sectionTitle, marginTop: '30px', marginBottom: '15px' }}>🗂️ หมวดหมู่บริการ (Service Categories)</h2>
            <div style={styles.servicesGrid}>
              <div style={styles.serviceBox}>
                <div style={{ ...styles.serviceIconContainer, background: '#f0fdf4', color: '#10b981' }}>🩺</div>
                <h4 style={styles.serviceTitle}>ตรวจโรคทั่วไป (GP)</h4>
                <div style={styles.serviceSub}>General Checkup</div>
                <p style={styles.serviceDesc}>บริการตรวจรักษาโรคทั่วไปโดยแพทย์และเจ้าหน้าที่สาธารณสุข</p>
              </div>
              <div style={styles.serviceBox}>
                <div style={{ ...styles.serviceIconContainer, background: '#fdf2f8', color: '#ec4899' }}>👶</div>
                <h4 style={styles.serviceTitle}>แม่และเด็ก (MCH)</h4>
                <div style={styles.serviceSub}>Maternal & Child Care</div>
                <p style={styles.serviceDesc}>คลินิกฝากครรภ์ ตรวจพัฒนาการเด็ก และให้คำปรึกษาหลังคลอด</p>
              </div>
              <div style={styles.serviceBox}>
                <div style={{ ...styles.serviceIconContainer, background: '#fff7ed', color: '#f97316' }}>👴</div>
                <h4 style={styles.serviceTitle}>ดูแลผู้สูงอายุ (Elderly)</h4>
                <div style={styles.serviceSub}>Geriatric Care</div>
                <p style={styles.serviceDesc}>บริการดูแลต่อเนื่อง เยี่ยมบ้าน และคัดกรองโรคเรื้อรังสำหรับผู้สูงอายุ</p>
              </div>
            </div>
          </div>

          {/* Right Column (Widgets) */}
          <div style={styles.rightCol}>

            {/* Appointment Widget */}
            <div style={styles.widgetCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={styles.widgetTitle}>นัดหมายของคุณ</h3>
                <span style={styles.widgetBadgeTop}>เร็วๆ นี้</span>
              </div>

              {nextAppointment ? (
                <>
                  {/* Appointment Info */}
                  <div style={styles.apptBox}>
                    <div style={styles.apptDateBox}>
                      <div style={{ fontSize: '10px', fontWeight: 'bold' }}>{
                        new Date(nextAppointment.date).getMonth() !== NaN ?
                          monthNamesThaiAbbr[new Date(nextAppointment.date).getMonth()] : "ม.ค."
                      }</div>
                      <div style={{ fontSize: '24px', fontWeight: 'bold', lineHeight: '1', color: '#10b981' }}>
                        {new Date(nextAppointment.date).getDate() || "--"}
                      </div>
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 5px 0', fontSize: '15px', color: '#1f2937' }}>{nextAppointment.department}</h4>
                      <div style={{ fontSize: '12px', color: '#6b7280', display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span>🕒 {nextAppointment.time} น.</span>
                        <span style={{ color: nextAppointment.status === 'approved' ? '#10b981' : '#f59e0b', fontWeight: 'bold' }}>
                          {nextAppointment.status === 'approved' ? '✅ ยืนยันแล้ว' : '⏳ รออนุมัติ'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '20px', color: '#9ca3af', fontSize: '14px' }}>
                  ไม่มีนัดหมายในเร็วๆ นี้
                </div>
              )}

              <button onClick={() => navigate("/history")} style={styles.widgetBtnPrimary}>
                ดูใบนัดหมาย (Appointment Slip)
              </button>
              <button onClick={() => navigate("/history")} style={styles.widgetBtnSecondary}>
                เลื่อนนัด / ยกเลิก
              </button>
            </div>

            {/* Health Summary Widget */}
            <div style={styles.widgetCard}>
              <h3 style={styles.widgetTitle}>บันทึกสุขภาพ (Health Summary)</h3>

              <div style={styles.healthItem}>
                <div style={styles.healthIconRed}>❤️</div>
                <div style={{ flex: 1 }}>
                  <div style={styles.healthLabel}>ความดันล่าสุด</div>
                  <div style={styles.healthValue}>118/75 mmHg</div>
                </div>
                <span style={styles.statusBadgeGreen}>ปกติ</span>
              </div>

              <div style={styles.healthItem}>
                <div style={styles.healthIconBlue}>⚖️</div>
                <div style={{ flex: 1 }}>
                  <div style={styles.healthLabel}>น้ำหนัก (BMI: 22.4)</div>
                  <div style={styles.healthValue}>65.2 กก.</div>
                </div>
                <span style={styles.statusBadgeGreen}>ปกติ</span>
              </div>

              <div style={{ textAlign: 'center', marginTop: '15px' }}>
                <button style={styles.linkTextBtn}>ดูประวัติย้อนหลังทั้งหมด</button>
              </div>
            </div>

            {/* Contact Support Widget */}
            <div style={styles.contactCard}>
              <h3 style={{ ...styles.widgetTitle, color: '#047857', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ fontSize: '16px' }}>❓</span> ติดต่อสอบถาม
              </h3>
              <p style={{ fontSize: '12px', color: '#4b5563', margin: '10px 0' }}>มีปัญหาสุขภาพหรือต้องการความช่วยเหลือด่วน ติดต่อเราได้ที่</p>

              <div style={{ fontSize: '13px', color: '#1f2937', fontWeight: 'bold', marginBottom: '8px' }}>
                📞 073-656-188 (เบอร์โทรสำนักงาน)
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                📅 จันทร์-ศุกร์ | 08:30 - 16:30 น.
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f4f7f6", // very light gray background
    backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)", // subtle dot grid
    backgroundSize: "20px 20px",
    fontFamily: "Inter, 'Prompt', sans-serif"
  },
  navbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "15px 40px",
    backgroundColor: "#ffffff",
    borderBottom: "1px solid #e2e8f0",
  },
  navBrand: {
    display: "flex",
    alignItems: "center",
    gap: "10px"
  },
  logoIcon: {
    background: "#10b981",
    color: "#fff",
    borderRadius: "10px",
    width: "40px",
    height: "40px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "22px",
  },
  brandNameTitle: {
    fontWeight: "700",
    color: "#10b981",
    fontSize: "16px",
    lineHeight: "1.2"
  },
  brandNameSub: {
    fontSize: "9px",
    color: "#9ca3af",
    fontWeight: "600",
    letterSpacing: "0.5px"
  },
  navLinks: {
    display: "flex",
    gap: "30px"
  },
  navLink: {
    textAlign: "center",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
    color: "#4b5563",
    paddingBottom: "5px",
    borderBottom: "2px solid transparent"
  },
  navSub: {
    fontSize: "10px",
    color: "#9ca3af"
  },
  userSection: {
    display: "flex",
    alignItems: "center",
    gap: "15px"
  },
  userBadge: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "5px 5px 5px 15px",
    border: "1px solid #e5e7eb",
    borderRadius: "30px",
    backgroundColor: "#fff"
  },
  userInfoBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end"
  },
  userInfoText: {
    fontSize: "9px",
    color: "#9ca3af"
  },
  userEmailText: {
    fontSize: "12px",
    fontWeight: "600",
    color: "#374151"
  },
  profileAvatar: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    backgroundColor: "#fde68a",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "16px"
  },
  bellIcon: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    border: "1px solid #e5e7eb",
    backgroundColor: "#fff",
    cursor: "pointer",
    fontSize: "18px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  logoutBtn: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    border: "none",
    background: "#ef4444",
    cursor: "pointer",
    fontSize: "16px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    color: 'white'
  },
  main: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "30px",
  },
  gridContainer: {
    display: "flex",
    gap: "30px",
    alignItems: "flex-start"
  },
  leftCol: {
    flex: 2,
    display: "flex",
    flexDirection: "column",
    gap: "20px"
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "10px"
  },
  sectionTitle: {
    margin: 0,
    fontSize: "18px",
    fontWeight: "700",
    color: "#1f2937"
  },
  navDot: {
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    border: "1px solid #e5e7eb",
    background: "#fff",
    marginLeft: "5px",
    cursor: "pointer",
    color: "#6b7280"
  },
  newsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px"
  },
  newsCard: {
    backgroundColor: "#fff",
    borderRadius: "16px",
    overflow: "hidden",
    boxShadow: "0 4px 15px rgba(0,0,0,0.03)",
    cursor: "pointer",
    transition: "transform 0.2s"
  },
  newsImage: {
    width: "100%",
    height: "140px",
    backgroundColor: "#e5e7eb"
  },
  newsContent: {
    padding: "20px"
  },
  badge: {
    fontSize: "10px",
    fontWeight: "700",
    padding: "4px 8px",
    borderRadius: "4px",
    marginBottom: "10px",
    display: "inline-block"
  },
  newsTitle: {
    margin: "0 0 8px 0",
    fontSize: "15px",
    fontWeight: "700",
    color: "#1f2937",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  newsDesc: {
    margin: 0,
    fontSize: "12px",
    color: "#6b7280",
    lineHeight: "1.5"
  },
  quickBookingCard: {
    background: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
    borderRadius: "16px",
    padding: "30px",
    boxShadow: "0 10px 25px rgba(16, 185, 129, 0.2)",
    position: "relative",
    overflow: "hidden"
  },
  quickBtnsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "15px",
    position: "relative",
    zIndex: 2
  },
  quickBtn: {
    background: "rgba(255,255,255,0.15)",
    border: "1px solid rgba(255,255,255,0.2)",
    backdropFilter: "blur(10px)",
    borderRadius: "12px",
    padding: "20px 10px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    color: "#fff",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.2s"
  },
  quickBtnIcon: {
    fontSize: "28px"
  },
  servicesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "20px"
  },
  serviceBox: {
    backgroundColor: "#fff",
    padding: "20px",
    borderRadius: "16px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.03)",
  },
  serviceIconContainer: {
    width: "45px",
    height: "45px",
    borderRadius: "12px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "24px",
    marginBottom: "15px"
  },
  serviceTitle: {
    margin: "0 0 2px 0",
    fontSize: "15px",
    fontWeight: "700",
    color: "#1f2937"
  },
  serviceSub: {
    fontSize: "10px",
    color: "#9ca3af",
    marginBottom: "10px"
  },
  serviceDesc: {
    margin: 0,
    fontSize: "12px",
    color: "#6b7280",
    lineHeight: "1.5"
  },
  rightCol: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "20px"
  },
  widgetCard: {
    backgroundColor: "#fff",
    borderRadius: "16px",
    padding: "25px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.03)"
  },
  widgetTitle: {
    margin: 0,
    fontSize: "16px",
    fontWeight: "700",
    color: "#1f2937"
  },
  widgetBadgeTop: {
    fontSize: "10px",
    background: "#059669",
    color: "#fff",
    padding: "4px 10px",
    borderRadius: "20px",
    fontWeight: "700"
  },
  apptBox: {
    display: "flex",
    gap: "15px",
    alignItems: "center",
    padding: "15px 0",
    marginBottom: "15px"
  },
  apptDateBox: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #a7f3d0",
    borderRadius: "12px",
    width: "60px",
    height: "60px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    color: "#059669"
  },
  widgetBtnPrimary: {
    width: "100%",
    padding: "12px",
    backgroundColor: "#059669",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    fontWeight: "600",
    fontSize: "14px",
    marginBottom: "10px",
    cursor: "pointer"
  },
  widgetBtnSecondary: {
    width: "100%",
    padding: "12px",
    backgroundColor: "#fff",
    color: "#4b5563",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer"
  },
  healthItem: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    padding: "15px",
    backgroundColor: "#f9fafb",
    borderRadius: "12px",
    marginTop: "15px"
  },
  healthIconRed: {
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    backgroundColor: "#fee2e2",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "18px"
  },
  healthIconBlue: {
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    backgroundColor: "#e0f2fe",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "18px"
  },
  healthLabel: {
    fontSize: "11px",
    color: "#6b7280",
    marginBottom: "2px"
  },
  healthValue: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#1f2937"
  },
  statusBadgeGreen: {
    fontSize: "10px",
    color: "#059669",
    backgroundColor: "#d1fae5",
    padding: "4px 8px",
    borderRadius: "4px",
    fontWeight: "600"
  },
  linkTextBtn: {
    background: "none",
    border: "none",
    color: "#059669",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
    textDecoration: "underline"
  },
  contactCard: {
    backgroundColor: "#ecfdf5",
    border: "1px solid #a7f3d0",
    borderRadius: "16px",
    padding: "20px",
  },
  notificationDropdown: {
    position: 'absolute',
    top: '60px',
    right: '0',
    width: '320px',
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    border: '1px solid #e5e7eb',
    zIndex: 100,
    overflow: 'hidden'
  },
  notificationItem: {
    padding: '15px',
    borderBottom: '1px solid #f3f4f6',
    cursor: 'pointer',
    transition: 'background 0.2s'
  }
};
