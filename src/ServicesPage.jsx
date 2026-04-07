import { useState, useEffect } from "react";
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function ServicesPage() {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, []);

    const services = [
        {
            icon: "🩺",
            title: "ตรวจโรคทั่วไป",
            desc: "ตรวจวินิจฉัยและรักษาเบื้องต้นโดยแพทย์ผู้เชี่ยวชาญ ครอบคลุมการเจ็บป่วยปฐมภูมิ และให้คำแนะนำการใช้ยาที่ถูกต้อง",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        },
        {
            icon: "🦷",
            title: "คลินิกทันตกรรม",
            desc: "บริการดูแลสุขภาพช่องปากครบวงจร ตรวจเช็คฟัน ขูดหินปูน อุดฟัน ถอนฟัน และให้คำปรึกษาการดูแลฟัน",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        },
        {
            icon: "👶",
            title: "คลินิกสุขภาพเด็ก",
            desc: "บริการฉีดวัคซีนพื้นฐานตามช่วงวัย ตรวจพัฒนาการเด็ก และให้คำปรึกษาโภชนาการสำหรับเด็กเล็กโดยพยาบาลวิชาชีพ",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        },
        {
            icon: "💆‍♂️",
            title: "กายภาพบำบัด",
            desc: "ฟื้นฟูสมรรถภาพร่างกายสำหรับผู้สูงอายุ ผู้ป่วยหลอดเลือดสมอง และให้คำปรึกษาการบริหารร่างกายเพื่อลดอาการปวดต่างๆ",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        },
        {
            icon: "🤰",
            title: "บริการฝากครรภ์",
            desc: "ดูแลสุขภาพคุณแม่ตั้งครรภ์ ตรวจพัฒนาการทารกในครรภ์ และให้คำแนะนำการเตรียมตัวก่อนคลอดในสภาพแวดล้อมที่อบอุ่น",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        },
        {
            icon: "📋",
            title: "ตรวจสุขภาพประจำปี",
            desc: "โปรแกรมตรวจสุขภาพสำหรับประชาชนทั่วไป คัดกรองโรคเบาหวาน ความดันโลหิตสูง และประเมินความเสี่ยงโรคหัวใจ",
            color: "#10b981", bg: "#ecfdf5", linkText: "อ่านรายละเอียด"
        }
    ];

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
                    <span style={{ ...styles.navLink, color: "#10b981", borderBottom: "2px solid #10b981", paddingBottom: "23px", marginBottom: "-25px" }}>บริการของเรา</span>
                    <span onClick={() => navigate("/contact")} style={styles.navLink}>ติดต่อเรา</span>
                    <button onClick={() => navigate("/booking")} style={styles.bookBtn}>
                        เข้าสู่ระบบ
                    </button>
                    {user && (
                        <div style={styles.avatar}>👤</div>
                    )}
                </div>
            </nav>

            {/* Header Banner */}
            <div style={styles.header}>
                <div style={styles.badgeLabel}>OUR EXPERTISE</div>
                <h1 style={styles.pageTitle}>
                    บริการทางการแพทย์<br />เพื่อสุขภาพที่ดีของชุมชน
                </h1>
                <p style={styles.pageDesc}>
                    เรามุ่งมั่นตั้งใจให้บริการดูแลสุขภาพที่ครอบคลุมและเข้าถึงง่ายสำหรับประชาชนในตำบลโคกเคียนและพื้นที่ใกล้เคียง
                    ด้วยบริการที่ปลอดภัยและได้มาตรฐาน
                </p>
                <div style={styles.actionButtons}>
                    <button onClick={() => navigate("/booking")} style={styles.primaryBtn}>
                        🗓️ จองคิวรับบริการ
                    </button>
                    <button style={styles.secondaryBtn}>
                        สอบถามข้อมูลเพิ่มเติม
                    </button>
                </div>
            </div>

            {/* Services Grid */}
            <div style={styles.content}>
                <div style={styles.grid}>
                    {services.map((item, index) => (
                        <div key={index} style={styles.card}>
                            <div style={{ ...styles.iconBox, background: item.bg, color: item.color }}>
                                {item.icon}
                            </div>
                            <h3 style={styles.cardTitle}>{item.title}</h3>
                            <p style={styles.cardDesc}>{item.desc}</p>
                            <div style={styles.cardLink}>
                                {item.linkText} <span>→</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Call to Action Banner */}
            <div style={styles.ctaWrapper}>
                <div style={styles.ctaCard}>
                    <div style={styles.ctaCircle1}></div>
                    <div style={styles.ctaCircle2}></div>
                    <div style={styles.ctaContent}>
                        <h2 style={styles.ctaTitle}>สะดวก รวดเร็ว ไม่ต้องรอนาน<br />จองคิวออนไลน์ได้ทันที</h2>
                        <p style={styles.ctaDesc}>
                            จองคิวตรวจกับเราผ่านระบบที่ง่ายและรวดเร็ว ไม่พลาดการนัดหมาย พร้อมรับการแจ้งเตือนผ่าน SMS เมื่อใกล้ถึงเวลาของท่าน
                        </p>
                        <button onClick={() => navigate("/booking")} style={styles.ctaBtn}>
                            🗓️ จองคิวรับบริการตอนนี้
                        </button>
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
                        <div style={styles.socialIcons}>
                            <div style={styles.socialIcon}>🌐</div>
                            <div style={styles.socialIcon}>🔗</div>
                        </div>
                    </div>

                    {/* Links */}
                    <div style={styles.footerSectionLinks}>
                        <h4 style={styles.footerSubtitle}>บริการของเรา</h4>
                        <ul style={styles.footerList}>
                            <li style={styles.li}>ตรวจรักษาทั่วไป</li>
                            <li style={styles.li}>บริการทันตกรรม</li>
                            <li style={styles.li}>ฉีดวัคซีน</li>
                            <li style={styles.li}>ศูนย์ดูแลเด็กเล็ก</li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div style={styles.footerSectionContact}>
                        <h4 style={styles.footerSubtitle}>ติดต่อเรา</h4>
                        <div style={styles.contactItem}>
                            <span style={styles.contactIcon}>📍</span>
                            <span>หมู่บ้านโคกเคียน อ.เมือง<br />จ.นราธิวาส 96000</span>
                        </div>
                        <div style={styles.contactItem}>
                            <span style={styles.contactIcon}>📞</span>
                            <span>073-XXX-XXX</span>
                        </div>
                        <div style={styles.contactItem}>
                            <span style={styles.contactIcon}>🕒</span>
                            <span>จันทร์ - ศุกร์ 08:30 - 16:30</span>
                        </div>
                    </div>
                </div>
                <div style={styles.footerBottom}>
                    <div>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</div>
                    <div style={styles.footerLegal}>
                        <span style={styles.legalLink}>นโยบายความเป็นส่วนตัว</span>
                        <span style={styles.legalLink}>ข้อกำหนดและเงื่อนไข</span>
                        <span style={styles.legalLink}>แผนผังเว็บไซต์</span>
                    </div>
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
        backgroundColor: "#fbcfe8", // light pink circle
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
        padding: "80px 20px 60px 20px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center"
    },
    badgeLabel: {
        backgroundColor: "#d1fae5",
        color: "#059669",
        padding: "6px 16px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "800",
        letterSpacing: "1px",
        marginBottom: "20px",
        display: "inline-block"
    },
    pageTitle: {
        fontSize: "40px",
        fontWeight: "800",
        color: "#1f2937",
        margin: "0 0 20px 0",
        lineHeight: "1.3"
    },
    pageDesc: {
        maxWidth: "600px",
        margin: "0 auto 40px auto",
        color: "#4b5563",
        fontSize: "16px",
        lineHeight: "1.6"
    },
    actionButtons: {
        display: "flex",
        gap: "15px",
        justifyContent: "center"
    },
    primaryBtn: {
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        padding: "14px 28px",
        borderRadius: "30px",
        fontWeight: "700",
        fontSize: "15px",
        cursor: "pointer",
        boxShadow: "0 10px 15px -3px rgba(16, 185, 129, 0.3)"
    },
    secondaryBtn: {
        backgroundColor: "#fff",
        color: "#1f2937",
        border: "1px solid #e5e7eb",
        padding: "14px 28px",
        borderRadius: "30px",
        fontWeight: "600",
        fontSize: "15px",
        cursor: "pointer",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
    },

    // Content Grid
    content: {
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "20px 40px 60px 40px"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        gap: "30px",
    },
    card: {
        backgroundColor: "#ffffff",
        padding: "35px",
        borderRadius: "24px",
        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.02)",
        border: "1px solid #f1f5f9",
        transition: "all 0.3s ease",
        display: "flex",
        flexDirection: "column",
        gap: "15px",
        "&:hover": { transform: "translateY(-5px)", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.05)" }
    },
    iconBox: {
        width: "50px",
        height: "50px",
        borderRadius: "14px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "24px",
        marginBottom: "5px"
    },
    cardTitle: {
        margin: 0,
        fontSize: "20px",
        fontWeight: "800",
        color: "#1f2937"
    },
    cardDesc: {
        margin: 0,
        fontSize: "14px",
        color: "#6b7280",
        lineHeight: "1.7",
        flex: 1
    },
    cardLink: {
        color: "#10b981",
        fontSize: "14px",
        fontWeight: "700",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "5px",
        marginTop: "10px"
    },

    // CTA Section
    ctaWrapper: {
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "40px"
    },
    ctaCard: {
        backgroundColor: "#064e3b", // Dark green from mockup
        borderRadius: "30px",
        padding: "60px 40px",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 20px 25px -5px rgba(6, 78, 59, 0.3)"
    },
    ctaCircle1: {
        position: "absolute",
        left: "-50px",
        bottom: "-50px",
        width: "250px",
        height: "250px",
        borderRadius: "50%",
        border: "1px solid rgba(16, 185, 129, 0.3)",
        pointerEvents: "none"
    },
    ctaCircle2: {
        position: "absolute",
        right: "-100px",
        top: "-100px",
        width: "400px",
        height: "400px",
        borderRadius: "50%",
        border: "1px solid rgba(16, 185, 129, 0.15)",
        pointerEvents: "none"
    },
    ctaContent: {
        position: "relative",
        zIndex: 10,
        maxWidth: "700px",
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center"
    },
    ctaTitle: {
        color: "#ffffff",
        fontSize: "32px",
        fontWeight: "800",
        lineHeight: "1.3",
        margin: "0 0 20px 0"
    },
    ctaDesc: {
        color: "#a7f3d0",
        fontSize: "16px",
        lineHeight: "1.6",
        margin: "0 0 30px 0",
        maxWidth: "600px"
    },
    ctaBtn: {
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        padding: "16px 32px",
        borderRadius: "30px",
        fontWeight: "700",
        fontSize: "16px",
        cursor: "pointer",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.2)"
    },

    // Footer
    footer: {
        backgroundColor: "#ffffff",
        padding: "60px 40px 30px 40px",
        borderTop: "1px solid #f1f5f9"
    },
    footerLayout: {
        maxWidth: "1200px",
        margin: "0 auto 40px auto",
        display: "flex",
        flexWrap: "wrap",
        gap: "40px",
        justifyContent: "space-between"
    },
    footerSection: {
        flex: "1 1 300px",
        maxWidth: "400px"
    },
    footerBrand: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "20px"
    },
    footerTitle: {
        margin: 0,
        fontSize: "16px",
        fontWeight: "800",
        color: "#1f2937"
    },
    footerDesc: {
        color: "#6b7280",
        fontSize: "14px",
        lineHeight: "1.7",
        marginBottom: "20px"
    },
    socialIcons: {
        display: "flex",
        gap: "10px"
    },
    socialIcon: {
        width: "36px",
        height: "36px",
        borderRadius: "50%",
        backgroundColor: "#f3f4f6",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "#4b5563",
        cursor: "pointer"
    },
    footerSectionLinks: {
        flex: "1 1 200px"
    },
    footerSectionContact: {
        flex: "1 1 250px"
    },
    footerSubtitle: {
        fontSize: "14px",
        fontWeight: "800",
        color: "#1f2937",
        marginBottom: "20px",
        textTransform: "uppercase",
        letterSpacing: "0.5px"
    },
    footerList: {
        listStyle: "none",
        padding: 0,
        margin: 0,
        display: "flex",
        flexDirection: "column",
        gap: "12px"
    },
    li: {
        color: "#6b7280",
        fontSize: "14px",
        cursor: "pointer",
        transition: "color 0.2s",
        "&:hover": { color: "#10b981" }
    },
    contactItem: {
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        color: "#6b7280",
        fontSize: "14px",
        marginBottom: "15px",
        lineHeight: "1.5"
    },
    contactIcon: {
        color: "#10b981",
        fontSize: "16px",
        marginTop: "2px"
    },
    footerBottom: {
        maxWidth: "1200px",
        margin: "0 auto",
        paddingTop: "30px",
        borderTop: "1px solid #f1f5f9",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        color: "#9ca3af",
        fontSize: "13px",
        flexWrap: "wrap",
        gap: "15px"
    },
    footerLegal: {
        display: "flex",
        gap: "20px"
    },
    legalLink: {
        cursor: "pointer",
        "&:hover": { color: "#6b7280" }
    }
};
