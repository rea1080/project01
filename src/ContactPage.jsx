import { useState, useEffect } from "react";
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function ContactPage() {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, []);

    return (
        <div style={styles.container}>
            {/* Navbar */}
            <nav style={styles.navbar}>
                <div style={styles.navBrand} onClick={() => navigate(user ? "/dashboard" : "/")}>
                    <div style={styles.logoIcon}>🏥</div>
                    <div>
                        <div style={styles.brandTitle}>โรงพยาบาลโคกเคียน</div>
                        <div style={styles.brandSub}>KHOK KHIAN HOSPITAL</div>
                    </div>
                </div>
                <div style={styles.navLinks}>
                    <span onClick={() => navigate(user ? "/dashboard" : "/")} style={styles.navLink}>หน้าหลัก</span>
                    <span onClick={() => navigate("/activities")} style={styles.navLink}>ข่าวประชาสัมพันธ์</span>
                    <span onClick={() => navigate("/services")} style={styles.navLink}>บริการของเรา</span>
                    <span style={{ ...styles.navLink, color: "#10b981", borderBottom: "2px solid #10b981", paddingBottom: "23px", marginBottom: "-25px" }}>ติดต่อเรา</span>
                    <button onClick={() => navigate("/booking")} style={styles.bookBtn}>
                        จองคิวรับบริการ
                    </button>
                    {user && (
                        <div style={styles.avatar}>👤</div>
                    )}
                </div>
            </nav>

            {/* Header Banner */}
            <div style={styles.header}>
                <h1 style={styles.pageTitle}>ช่องทางการติดต่อ</h1>
                <p style={styles.pageDesc}>
                    หากมีข้อสงสัยหรือต้องการสอบถามข้อมูลเพิ่มเติม สามารถติดต่อเราได้ตามช่องทางด้านล่างนี้
                </p>
            </div>

            {/* Contact Section */}
            <div style={styles.contactWrapper}>
                <div style={styles.contactContainer}>
                    <div style={styles.contactHeader}>
                        <h2 style={styles.contactTitle}>ติดต่อเรา <span style={{ color: "#10b981" }}>(Contact)</span></h2>
                        <div style={styles.titleUnderline}></div>
                    </div>

                    <div style={styles.contactLayout}>
                        {/* Info List */}
                        <div style={styles.contactInfoList}>
                            <div style={styles.infoItem}>
                                <div style={styles.infoIcon}>📍</div>
                                <div>
                                    <div style={styles.infoLabel}>ที่ตั้งโรงพยาบาล</div>
                                    <div style={styles.infoValue}>
                                        เลขที่ 123 หมู่ 4 ต.โคกเคียน อ.เมือง<br />
                                        จ.นราธิวาส 96000
                                    </div>
                                </div>
                            </div>
                            <div style={styles.infoItem}>
                                <div style={styles.infoIcon}>📞</div>
                                <div>
                                    <div style={styles.infoLabel}>เบอร์โทรศัพท์</div>
                                    <div style={styles.infoValue}>073-123-456 (ในเวลาทำการ)</div>
                                    <div style={{ fontSize: "12px", color: "#9ca3af" }}>08.30 น. - 16.30 น. ทุกวันทำการ</div>
                                </div>
                            </div>
                            <div style={styles.infoItem}>
                                <div style={styles.infoIcon}>✉️</div>
                                <div>
                                    <div style={styles.infoLabel}>อีเมล</div>
                                    <div style={styles.infoValue}>contact@khokkhian-health.go.th</div>
                                </div>
                            </div>
                            <div style={styles.infoItem}>
                                <div style={styles.infoIcon}>🌐</div>
                                <div>
                                    <div style={styles.infoLabel}>ช่องทางออนไลน์</div>
                                    <div style={styles.socialIcons}>
                                        <div style={{ ...styles.socialBadge, background: "#1877f2" }}>f</div>
                                        <div style={{ ...styles.socialBadge, background: "#00c300" }}>LINE</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Map View */}
                        <div style={styles.mapCard}>
                            <div style={styles.mapVisual}>
                                <div style={styles.mapMarker}>
                                    <div style={{ fontSize: "24px" }}>🏥</div>
                                </div>
                                <div style={styles.mapText}>แผนที่ Google Maps</div>
                                <div style={styles.mapSubtext}>(คลิกเพื่อดูเส้นทางไปยังโรงพยาบาล)</div>
                                <button style={styles.mapButton} onClick={() => window.open("https://www.google.com/maps/search/?api=1&query=โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน", "_blank")}>
                                    เปิดใน Google Maps
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div style={styles.footer}>
                <div style={styles.footerLayout}>
                    {/* Brand */}
                    <div style={styles.footerSection}>
                        <div style={styles.footerBrand}>
                            <div style={styles.logoIcon}>🏥</div>
                            <h3 style={styles.footerTitle}>โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน</h3>
                        </div>
                        <p style={styles.footerDesc}>
                            ศูนย์รวมการรักษาพยาบาลระดับปฐมภูมิ มุ่งเน้นไปที่การดูแลสุขภาพชุมชนแบบองค์รวม เพื่อคุณภาพชีวิตที่ยั่งยืนของทุกคน
                        </p>
                    </div>

                    {/* Contact */}
                    <div style={styles.footerSectionContact}>
                        <h4 style={styles.footerSubtitle}>ติดต่อด่วน</h4>
                        <div style={styles.contactItemFooter}>
                            <span style={styles.contactIconFooter}>📍</span>
                            <span>หมู่บ้านโคกเคียน อ.เมือง<br />จ.นราธิวาส 96000</span>
                        </div>
                        <div style={styles.contactItemFooter}>
                            <span style={styles.contactIconFooter}>📞</span>
                            <span>073-XXX-XXX</span>
                        </div>
                    </div>
                </div>
                <div style={styles.footerBottom}>
                    <div>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</div>
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        fontFamily: "Inter, 'Prompt', sans-serif",
    },
    // Navbar
    navbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px 40px",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #f1f5f9",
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
        background: "#10b981",
        color: "#fff",
        borderRadius: "8px",
        width: "32px",
        height: "32px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "18px",
    },
    brandTitle: {
        fontWeight: "700",
        color: "#1f2937",
        fontSize: "15px",
        lineHeight: "1.2"
    },
    brandSub: {
        fontSize: "10px",
        color: "#6b7280",
        fontWeight: "600",
    },
    navLinks: {
        display: "flex",
        alignItems: "center",
        gap: "30px"
    },
    navLink: {
        textDecoration: "none",
        color: "#6b7280",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "color 0.2s",
        "&:hover": { color: "#10b981" }
    },
    bookBtn: {
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        padding: "8px 24px",
        borderRadius: "20px",
        fontWeight: "600",
        fontSize: "13px",
        cursor: "pointer",
        transition: "background 0.2s",
        "&:hover": { backgroundColor: "#059669" }
    },
    avatar: {
        width: "32px",
        height: "32px",
        borderRadius: "50%",
        backgroundColor: "#fbcfe8",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "16px",
        border: "2px solid #fff",
        boxShadow: "0 0 0 2px #fbcfe8"
    },

    // Header section
    header: {
        background: "linear-gradient(180deg, #ecfdf5 0%, #f8fafc 100%)",
        padding: "60px 20px 40px 20px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center"
    },
    pageTitle: {
        fontSize: "32px",
        fontWeight: "800",
        color: "#1f2937",
        margin: "0 0 15px 0"
    },
    pageDesc: {
        maxWidth: "600px",
        margin: "0 auto",
        color: "#4b5563",
        fontSize: "15px",
        lineHeight: "1.6"
    },

    // Contact Area
    contactWrapper: {
        padding: "20px 40px 60px 40px",
    },
    contactContainer: {
        maxWidth: "1100px",
        margin: "0 auto",
        backgroundColor: "#ffffff",
        padding: "40px",
        borderRadius: "24px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
        border: "1px solid #f1f5f9",
    },
    contactHeader: {
        marginBottom: "40px"
    },
    contactTitle: {
        fontSize: "24px",
        fontWeight: "800",
        color: "#1f2937",
        margin: "0 0 5px 0"
    },
    titleUnderline: {
        width: "40px",
        height: "4px",
        backgroundColor: "#10b981",
        borderRadius: "2px"
    },
    contactLayout: {
        display: "flex",
        gap: "40px",
        flexWrap: "wrap"
    },
    contactInfoList: {
        flex: "1",
        minWidth: "300px",
        display: "flex",
        flexDirection: "column",
        gap: "25px"
    },
    infoItem: {
        display: "flex",
        gap: "15px",
        alignItems: "flex-start"
    },
    infoIcon: {
        fontSize: "24px",
        color: "#10b981",
        marginTop: "2px",
        backgroundColor: "#ecfdf5",
        padding: "8px",
        borderRadius: "12px"
    },
    infoLabel: {
        fontSize: "14px",
        fontWeight: "700",
        color: "#1f2937",
        marginBottom: "4px"
    },
    infoValue: {
        fontSize: "13px",
        color: "#4b5563",
        lineHeight: "1.5"
    },
    socialIcons: {
        display: "flex",
        gap: "10px",
        marginTop: "8px"
    },
    socialBadge: {
        color: "white",
        fontSize: "12px",
        fontWeight: "bold",
        padding: "6px 14px",
        borderRadius: "15px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        cursor: "pointer",
        transition: "transform 0.2s",
        "&:hover": { transform: "translateY(-2px)" }
    },

    // Map Card
    mapCard: {
        flex: "1.5",
        minWidth: "400px",
        backgroundColor: "#f8fafc",
        borderRadius: "20px",
        padding: "15px",
        border: "1px solid #e2e8f0"
    },
    mapVisual: {
        height: "100%",
        minHeight: "350px",
        backgroundColor: "#e5e7eb",
        backgroundImage: "url('https://maps.googleapis.com/maps/api/staticmap?center=khok+khian,narathiwat&zoom=14&size=800x600&sensor=false')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        borderRadius: "15px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
    },
    mapMarker: {
        width: "60px",
        height: "60px",
        backgroundColor: "white",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
        marginBottom: "15px"
    },
    mapText: {
        fontSize: "18px",
        fontWeight: "800",
        color: "#1f2937",
        backgroundColor: "rgba(255,255,255,0.9)",
        padding: "5px 15px",
        borderRadius: "8px",
        marginBottom: "5px"
    },
    mapSubtext: {
        fontSize: "12px",
        color: "#4b5563",
        backgroundColor: "rgba(255,255,255,0.9)",
        padding: "2px 10px",
        borderRadius: "4px",
        marginBottom: "20px"
    },
    mapButton: {
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        padding: "12px 24px",
        borderRadius: "20px",
        fontWeight: "700",
        fontSize: "14px",
        cursor: "pointer",
        boxShadow: "0 4px 10px rgba(16, 185, 129, 0.3)",
        transition: "all 0.2s",
        "&:hover": { backgroundColor: "#059669", transform: "translateY(-2px)" }
    },

    // Footer
    footer: {
        backgroundColor: "#ffffff",
        padding: "40px 40px 20px 40px",
        borderTop: "1px solid #f1f5f9"
    },
    footerLayout: {
        maxWidth: "1200px",
        margin: "0 auto 30px auto",
        display: "flex",
        flexWrap: "wrap",
        gap: "40px",
        justifyContent: "space-between"
    },
    footerSection: {
        flex: "2",
        minWidth: "300px"
    },
    footerBrand: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "15px"
    },
    footerTitle: {
        margin: 0,
        fontSize: "16px",
        fontWeight: "800",
        color: "#1f2937"
    },
    footerDesc: {
        color: "#6b7280",
        fontSize: "13px",
        lineHeight: "1.7",
        maxWidth: "400px"
    },
    footerSectionContact: {
        flex: "1",
        minWidth: "200px"
    },
    footerSubtitle: {
        fontSize: "14px",
        fontWeight: "800",
        color: "#1f2937",
        marginBottom: "20px",
        textTransform: "uppercase"
    },
    contactItemFooter: {
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        color: "#6b7280",
        fontSize: "13px",
        marginBottom: "12px",
        lineHeight: "1.5"
    },
    contactIconFooter: {
        color: "#10b981",
        fontSize: "16px",
        marginTop: "1px"
    },
    footerBottom: {
        maxWidth: "1200px",
        margin: "0 auto",
        paddingTop: "20px",
        borderTop: "1px solid #f1f5f9",
        textAlign: "center",
        color: "#9ca3af",
        fontSize: "12px"
    }
};
