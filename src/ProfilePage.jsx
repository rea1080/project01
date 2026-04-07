import { useState, useEffect, useRef } from "react";
import { auth, db, storage } from "./firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function ProfilePage() {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState({
        fullName: "",
        phone: "",
        idCard: "",
        address: "",
        bloodGroup: "",
        profileUrl: ""
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImg, setUploadingImg] = useState(false);
    const [message, setMessage] = useState("");
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                await fetchUserData(currentUser.uid);
            } else {
                navigate("/");
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    const fetchUserData = async (uid) => {
        try {
            setLoading(true);
            const docRef = doc(db, "users", uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setUserData({ ...userData, ...docSnap.data() });
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setUserData({
            ...userData,
            [name]: value
        });
    };

    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Ensure it's an image
        if (!file.type.startsWith("image/")) {
            setMessage("❌ กรุณาอัปโหลดไฟล์รูปภาพเท่านั้น");
            return;
        }

        try {
            setUploadingImg(true);
            setMessage("");

            const storageRef = ref(storage, `profile_pictures/${user.uid}_${Date.now()}`);
            await uploadBytes(storageRef, file);
            const downloadUrl = await getDownloadURL(storageRef);

            // Save to Firestore immediately
            const userRef = doc(db, "users", user.uid);
            await setDoc(userRef, { profileUrl: downloadUrl }, { merge: true });

            setUserData(prev => ({ ...prev, profileUrl: downloadUrl }));
            setMessage("✅ อัปโหลดรูปโปรไฟล์สำเร็จ");
            setTimeout(() => setMessage(""), 3000);
        } catch (error) {
            console.error("Error uploading image:", error);
            setMessage("❌ เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ");
        } finally {
            setUploadingImg(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage("");

        if (userData.idCard && userData.idCard.replace(/\D/g, '').length !== 13) {
            setMessage("❌ กรุณากรอกเลขประจำตัวประชาชนให้ครบ 13 หลัก");
            setSaving(false);
            return;
        }

        if (userData.phone && userData.phone.replace(/\D/g, '').length !== 10) {
            setMessage("❌ กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก");
            setSaving(false);
            return;
        }

        try {
            const userRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(userRef);

            if (docSnap.exists()) {
                await updateDoc(userRef, {
                    fullName: userData.fullName,
                    phone: userData.phone,
                    idCard: userData.idCard,
                    address: userData.address,
                    bloodGroup: userData.bloodGroup,
                    updatedAt: new Date()
                });
            } else {
                await setDoc(userRef, {
                    fullName: userData.fullName,
                    phone: userData.phone,
                    idCard: userData.idCard,
                    address: userData.address,
                    bloodGroup: userData.bloodGroup,
                    email: user.email,
                    role: "user",
                    createdAt: new Date()
                });
            }

            setMessage("✅ บันทึกข้อมูลสำเร็จ");
            setTimeout(() => setMessage(""), 3000);
        } catch (error) {
            console.error("Error updating profile:", error);
            setMessage("❌ เกิดข้อผิดพลาดในการบันทึกข้อมูล");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p>กำลังโหลดข้อมูล...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {/* Navbar */}
            <nav style={styles.navbar}>
                <div style={styles.navBrand} onClick={() => navigate("/dashboard")}>
                    <div style={styles.logoIcon}>🏥</div>
                    <div style={styles.brandTitle}>รพ.สต.โคกเคียน</div>
                </div>
                <div style={styles.navProfile}>
                    <div style={styles.userInfo}>
                        <span style={styles.userRole}>โปรไฟล์ส่วนตัว</span>
                        <span style={styles.userName}>{userData?.fullName || user?.email || "ผู้ใช้งาน"}</span>
                    </div>
                    {userData.profileUrl ? (
                        <img src={userData.profileUrl} alt="Profile" style={{ ...styles.avatar, objectFit: "cover" }} />
                    ) : (
                        <div style={styles.avatar}>👤</div>
                    )}
                </div>
            </nav>

            <div style={styles.main}>
                {/* Breadcrumb */}
                <div style={styles.breadcrumb}>
                    <span onClick={() => navigate("/dashboard")} style={styles.crumbLink}>🏠 หน้าหลัก</span>
                    <span style={styles.crumbSeparator}>›</span>
                    <span style={styles.crumbActive}>โปรไฟล์ของฉัน</span>
                </div>

                <div style={styles.card}>
                    <div style={styles.cardHeader}>
                        <div style={styles.headerIcon}>🧑‍⚕️</div>
                        <h2 style={styles.cardTitle}>ข้อมูลส่วนตัว (My Profile)</h2>
                    </div>

                    <form onSubmit={handleSave} style={styles.formContent}>
                        {message && (
                            <div style={{ ...styles.alertBox, backgroundColor: message.includes("สำเร็จ") ? "#ecfdf5" : "#fef2f2", color: message.includes("สำเร็จ") ? "#059669" : "#dc2626" }}>
                                {message}
                            </div>
                        )}

                        <div style={styles.profileHeaderBox}>
                            <div style={{ position: "relative" }}>
                                {userData.profileUrl ? (
                                    <img src={userData.profileUrl} alt="Profile" style={{ ...styles.largeAvatar, objectFit: "cover", padding: 0 }} />
                                ) : (
                                    <div style={styles.largeAvatar}>
                                        {userData?.fullName ? userData.fullName.charAt(0).toUpperCase() : "👤"}
                                    </div>
                                )}
                                <div
                                    style={styles.editAvatarBtn}
                                    onClick={() => fileInputRef.current?.click()}
                                    title="อัปโหลดรูปภาพใหม่"
                                >
                                    📷
                                </div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    ref={fileInputRef}
                                    style={{ display: "none" }}
                                    onChange={handleImageChange}
                                />
                            </div>
                            <div>
                                <h3 style={styles.profileName}>
                                    {userData?.fullName || "ยังไม่ระบุชื่อ"}
                                    {uploadingImg && <span style={{ fontSize: "12px", color: "#10b981", marginLeft: "10px" }}>(กำลังอัปโหลด...)</span>}
                                </h3>
                                <p style={styles.profileEmail}>{user?.email}</p>
                            </div>
                        </div>

                        <div style={styles.gridContainer}>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}>ชื่อ - นามสกุล</label>
                                <input
                                    type="text"
                                    name="fullName"
                                    value={userData.fullName || ""}
                                    onChange={handleChange}
                                    style={styles.input}
                                    placeholder="เช่น สมชาย ใจดี"
                                />
                            </div>

                            <div style={styles.inputGroup}>
                                <label style={styles.label}>เบอร์โทรศัพท์</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={userData.phone || ""}
                                    onChange={handleChange}
                                    style={styles.input}
                                    placeholder="08X-XXX-XXXX"
                                />
                            </div>

                            <div style={styles.inputGroup}>
                                <label style={styles.label}>เลขประจำตัวประชาชน</label>
                                <input
                                    type="text"
                                    name="idCard"
                                    value={userData.idCard || ""}
                                    onChange={handleChange}
                                    style={styles.input}
                                    placeholder="เลข 13 หลัก"
                                    maxLength="13"
                                />
                            </div>

                            <div style={styles.inputGroup}>
                                <label style={styles.label}>กรุ๊ปเลือด</label>
                                <select
                                    name="bloodGroup"
                                    value={userData.bloodGroup || ""}
                                    onChange={handleChange}
                                    style={styles.select}
                                >
                                    <option value="">-- ไม่ระบุ --</option>
                                    <option value="A">A</option>
                                    <option value="B">B</option>
                                    <option value="O">O</option>
                                    <option value="AB">AB</option>
                                </select>
                            </div>

                            <div style={{ ...styles.inputGroup, gridColumn: "1 / -1" }}>
                                <label style={styles.label}>ที่อยู่ปัจจุบัน</label>
                                <textarea
                                    name="address"
                                    value={userData.address || ""}
                                    onChange={handleChange}
                                    style={styles.textarea}
                                    placeholder="บ้านเลขที่, หมู่, ตำบล, อำเภอ, จังหวัด, รหัสไปรษณีย์"
                                />
                            </div>
                        </div>

                        <div style={styles.actionArea}>
                            <button type="button" onClick={() => navigate("/dashboard")} style={styles.cancelBtn}>
                                ย้อนกลับ
                            </button>
                            <button type="submit" disabled={saving} style={saving ? styles.saveBtnDisabled : styles.saveBtn}>
                                {saving ? "กำลังบันทึก..." : "💾 บันทึกข้อมูล"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

const styles = {
    loadingContainer: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "#f8fafc",
        color: "#6b7280"
    },
    spinner: {
        width: "40px",
        height: "40px",
        border: "4px solid #e5e7eb",
        borderTopColor: "#10b981",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
        marginBottom: "15px"
    },
    container: {
        minHeight: "100vh",
        backgroundColor: "#f4f7f6",
        fontFamily: "Inter, 'Prompt', sans-serif"
    },
    // Navbar
    navbar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px 40px",
        backgroundColor: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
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
    userInfo: {
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end"
    },
    userRole: {
        fontSize: "10px",
        color: "#10b981",
        fontWeight: "600"
    },
    userName: {
        fontSize: "13px",
        fontWeight: "700",
        color: "#1f2937"
    },
    avatar: {
        width: "36px",
        height: "36px",
        backgroundColor: "#10b981",
        color: "white",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "18px"
    },
    // Main area
    main: {
        maxWidth: "800px",
        margin: "0 auto",
        padding: "30px 20px"
    },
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
    card: {
        backgroundColor: "#ffffff",
        borderRadius: "20px",
        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.05)",
        border: "1px solid #f1f5f9",
        overflow: "hidden"
    },
    cardHeader: {
        backgroundColor: "#ecfdf5",
        padding: "25px 30px",
        borderBottom: "1px solid #d1fae5",
        display: "flex",
        alignItems: "center",
        gap: "15px"
    },
    headerIcon: {
        fontSize: "28px"
    },
    cardTitle: {
        margin: 0,
        fontSize: "20px",
        fontWeight: "800",
        color: "#065f46"
    },
    formContent: {
        padding: "30px"
    },
    profileHeaderBox: {
        display: "flex",
        alignItems: "center",
        gap: "20px",
        marginBottom: "30px",
        paddingBottom: "25px",
        borderBottom: "1px dashed #e5e7eb"
    },
    largeAvatar: {
        width: "70px",
        height: "70px",
        backgroundColor: "#d1fae5",
        color: "#059669",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "28px",
        fontWeight: "700",
        border: "3px solid #fff",
        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)"
    },
    editAvatarBtn: {
        position: "absolute",
        bottom: "-5px",
        right: "-5px",
        width: "28px",
        height: "28px",
        backgroundColor: "#fff",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        cursor: "pointer",
        fontSize: "14px",
        border: "1px solid #e5e7eb",
        transition: "transform 0.2s",
        "&:hover": { transform: "scale(1.1)" }
    },
    profileName: {
        margin: "0 0 5px 0",
        fontSize: "18px",
        fontWeight: "700",
        color: "#1f2937"
    },
    profileEmail: {
        margin: 0,
        fontSize: "14px",
        color: "#6b7280"
    },
    gridContainer: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "20px",
        marginBottom: "30px"
    },
    inputGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "8px"
    },
    label: {
        fontSize: "13px",
        fontWeight: "600",
        color: "#4b5563"
    },
    input: {
        padding: "12px 15px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "14px",
        fontFamily: "inherit",
        color: "#374151",
        backgroundColor: "#f9fafb",
        transition: "border 0.2s",
        outline: "none",
        "&:focus": { borderColor: "#10b981", backgroundColor: "#fff" }
    },
    select: {
        padding: "12px 15px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "14px",
        fontFamily: "inherit",
        color: "#374151",
        backgroundColor: "#f9fafb",
        outline: "none",
    },
    textarea: {
        padding: "12px 15px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "14px",
        fontFamily: "inherit",
        color: "#374151",
        backgroundColor: "#f9fafb",
        outline: "none",
        minHeight: "80px",
        resize: "vertical"
    },
    actionArea: {
        display: "flex",
        justifyContent: "flex-end",
        gap: "15px",
        marginTop: "10px",
        paddingTop: "20px",
        borderTop: "1px solid #f1f5f9"
    },
    cancelBtn: {
        padding: "12px 24px",
        borderRadius: "8px",
        backgroundColor: "#fff",
        color: "#6b7280",
        border: "1px solid #d1d5db",
        fontWeight: "600",
        fontSize: "14px",
        cursor: "pointer",
    },
    saveBtn: {
        padding: "12px 30px",
        borderRadius: "8px",
        backgroundColor: "#10b981",
        color: "white",
        border: "none",
        fontWeight: "700",
        fontSize: "14px",
        cursor: "pointer",
        boxShadow: "0 4px 6px -1px rgba(16, 185, 129, 0.2)"
    },
    saveBtnDisabled: {
        padding: "12px 30px",
        borderRadius: "8px",
        backgroundColor: "#9ca3af",
        color: "white",
        border: "none",
        fontWeight: "700",
        fontSize: "14px",
        cursor: "not-allowed",
    },
    alertBox: {
        padding: "12px 20px",
        borderRadius: "8px",
        marginBottom: "20px",
        fontSize: "14px",
        fontWeight: "600",
        textAlign: "center"
    }
};

// Add keyframes for spinner
if (typeof document !== 'undefined') {
    if (!document.getElementById('spin-anim')) {
        const style = document.createElement('style');
        style.id = 'spin-anim';
        style.innerHTML = `@keyframes spin { 100% { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
    }
}
