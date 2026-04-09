import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { collection, addDoc, updateDoc, doc, serverTimestamp, query, where, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useLocation } from "react-router-dom";

export default function FeedbackPage() {
    const [user, setUser] = useState(null);

    // Replace single rating with 3 separate rating categories based on mockup
    const [rating1, setRating1] = useState(0); // ความรวดเร็วในการให้บริการ
    const [rating2, setRating2] = useState(0); // ความสุภาพและการให้เกียรติของเจ้าหน้าที่
    const [rating3, setRating3] = useState(0); // ความพึงพอใจในภาพรวม

    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const booking = location.state?.booking;
    const activity = location.state?.activity;

    // Determine context
    const isActivityEval = !!activity;
    const targetItem = isActivityEval ? activity : booking;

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

    if (!targetItem) {
        return (
            <div style={{ textAlign: "center", marginTop: "50px" }}>
                <p>ไม่พบข้อมูลสำหรับการประเมิน</p>
                <button onClick={() => navigate(isActivityEval ? "/activities" : "/history")} style={styles.backButton}>กลับหน้าหลัก</button>
            </div>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (rating1 === 0 || rating2 === 0 || rating3 === 0) {
            alert("กรุณาให้คะแนนความพึงพอใจให้ครบทุกข้อ");
            return;
        }

        setLoading(true);
        try {
            // Calculate overall average rating for backwards compatibility with AdminReports
            const avgRating = (rating1 + rating2 + rating3) / 3;

            // 1. Save feedback to new collection
            const fbData = {
                userId: user.uid,
                userEmail: user.email,
                type: isActivityEval ? "activity" : "booking",
                rating: avgRating,
                ratingDetails: {
                    speed: rating1,
                    politeness: rating2,
                    overall: rating3
                },
                comment,
                createdAt: serverTimestamp(),
            };

            if (isActivityEval) {
                fbData.activityId = activity.id;
                fbData.activityTitle = activity.title;
                fbData.date = activity.date;
            } else {
                fbData.bookingId = booking.id;
                fbData.department = booking.department;
                fbData.date = booking.date;
            }

            await addDoc(collection(db, "feedbacks"), fbData);

            // 2. Mark as hasFeedback
            if (isActivityEval) {
                const regQ = query(collection(db, "activity_registrations"), where("userId", "==", user.uid), where("activityId", "==", activity.id));
                const regSnap = await getDocs(regQ);
                if (!regSnap.empty) {
                    await updateDoc(doc(db, "activity_registrations", regSnap.docs[0].id), { hasFeedback: true });
                }
            } else {
                await updateDoc(doc(db, "bookings", booking.id), {
                    hasFeedback: true,
                });
            }

            alert("ขอบคุณสำหรับการประเมินความพึงพอใจ!");
            navigate(isActivityEval ? "/activities" : "/history");
        } catch (error) {
            console.error("Error submitting feedback:", error);
            alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
        } finally {
            setLoading(false);
        }
    };

    const emojis = [
        { val: 1, icon: "😫", label: "ปรับปรุงด่วน" },
        { val: 2, icon: "😟", label: "ปรับปรุง" },
        { val: 3, icon: "😐", label: "ปานกลาง" },
        { val: 4, icon: "🙂", label: "ดี" },
        { val: 5, icon: "😍", label: "ดีเยี่ยม" },
    ];

    const RatingRow = ({ label, desc, currentValue, setValue, icon }) => (
        <div style={styles.ratingSection}>
            <div style={styles.ratingHeader}>
                <span style={styles.ratingIcon}>{icon}</span>
                <div>
                    <div style={styles.ratingTitle}>{label}</div>
                    <div style={styles.ratingDesc}>{desc}</div>
                </div>
            </div>

            <div style={styles.emojiContainer}>
                {emojis.map((item) => {
                    const isSelected = currentValue === item.val;
                    return (
                        <div
                            key={item.val}
                            style={{
                                ...styles.emojiBox,
                                borderColor: isSelected ? "#10b981" : "#f3f4f6",
                                backgroundColor: isSelected ? "#ecfdf5" : "#fff",
                                transform: isSelected ? "scale(1.05)" : "scale(1)"
                            }}
                            onClick={() => setValue(item.val)}
                        >
                            <div style={{ fontSize: '32px', filter: isSelected ? 'none' : 'grayscale(100%)', opacity: isSelected ? 1 : 0.6 }}>{item.icon}</div>
                            <div style={{ fontSize: '11px', color: isSelected ? '#10b981' : '#9ca3af', fontWeight: isSelected ? '700' : '400', marginTop: '8px' }}>{item.label}</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div style={styles.container}>

            <div style={styles.brandTop}>
                <div style={styles.logoIcon}>🏥</div>
                <div>
                    <div style={styles.brandTitle}>โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน</div>
                    <div style={styles.brandSub}>KHOK KHIAN HEALTH PROMOTION HOSPITAL</div>
                </div>
            </div>

            <div style={styles.card}>
                <div style={styles.headerBlock}>
                    <h2 style={styles.title}>{isActivityEval ? "แบบประเมินความพึงพอใจกิจกรรม" : "แบบประเมินความพึงพอใจของผู้รับบริการ"}</h2>
                    <p style={styles.subtitle}>
                        ขอขุอบคุณที่ท่านไว้วางใจใช้บริการของ รพ.สต.โคกเคียน <br />
                        ความคิดเห็นของท่านมีความสำคัญอย่างยิ่งในการพัฒนาคุณภาพของเรา
                    </p>
                </div>

                <div style={styles.bookingInfo}>
                    <span style={{ fontSize: '12px', color: '#10b981', fontWeight: '600' }}>ข้อมูล{isActivityEval ? "กิจกรรม" : "บริการ"}:</span> <span style={{ fontSize: '13px', color: '#374151' }}>{isActivityEval ? activity.title : `แผนก${booking.department}`} (วันที่ {isActivityEval ? activity.date : booking.date})</span>
                </div>

                <form onSubmit={handleSubmit} style={styles.form}>

                    <RatingRow
                        icon="⏱️"
                        label="1. ความรวดเร็วในการให้บริการ"
                        desc="ระยะเวลาในการรอคอยและขั้นตอนการรับบริการที่กระชับ"
                        currentValue={rating1}
                        setValue={setRating1}
                    />

                    <RatingRow
                        icon="⚖️"
                        label="2. ความสุภาพและการให้เกียรติของเจ้าหน้าที่"
                        desc="การทักทาย การพูดจาไพเราะ และความกระตือรือร้นในการช่วยเหลือ"
                        currentValue={rating2}
                        setValue={setRating2}
                    />

                    <RatingRow
                        icon="💚"
                        label="3. ความพึงพอใจในภาพรวมต่อการรับบริการ"
                        desc="ความประทับใจโดยรวมและคุณภาพการรักษาพยาบาล"
                        currentValue={rating3}
                        setValue={setRating3}
                    />

                    <div style={styles.commentSection}>
                        <div style={styles.ratingHeader}>
                            <span style={styles.ratingIcon}>💬</span>
                            <div style={styles.ratingTitle}>ข้อเสนอแนะเพิ่มเติม</div>
                        </div>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            style={styles.textarea}
                            placeholder="ระบุความคิดเห็นของท่านที่นี่..."
                        />
                    </div>

                    <div style={styles.actions}>
                        <button
                            type="button"
                            onClick={() => navigate("/history")}
                            style={styles.cancelBtn}
                        >
                            ยกเลิก
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{ ...styles.submitButton, opacity: loading ? 0.7 : 1 }}
                        >
                            {loading ? "กำลังส่งข้อมูล..." : "➤ ส่งแบบสอบถาม"}
                        </button>
                    </div>
                </form>

                <div style={styles.footerNote}>
                    ข้อมูลของท่านจะถูกเก็บเป็นความลับและนำไปใช้เพื่อการพัฒนาเท่านั้น
                </div>
            </div>

            <p style={styles.bottomWatermark}>© 2024 โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน สงวนลิขสิทธิ์</p>
        </div>
    );
}

const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        backgroundColor: "#f4f7f6",
        fontFamily: "Inter, 'Prompt', sans-serif",
        padding: "40px 20px",
        boxSizing: "border-box"
    },
    brandTop: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "30px"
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
        color: "#374151",
        fontSize: "14px",
        lineHeight: "1.2"
    },
    brandSub: {
        fontSize: "9px",
        color: "#9ca3af",
        fontWeight: "600",
        letterSpacing: "0.5px"
    },
    card: {
        width: "100%",
        maxWidth: "600px",
        background: "#fff",
        borderRadius: "20px",
        boxShadow: "0 10px 40px rgba(0,0,0,0.05)",
        overflow: "hidden"
    },
    headerBlock: {
        backgroundColor: "#ecfdf5",
        padding: "30px",
        textAlign: "center",
        borderBottom: "1px solid #d1fae5"
    },
    title: {
        margin: "0 0 10px 0",
        color: "#064e3b",
        fontSize: "20px",
        fontWeight: "700"
    },
    subtitle: {
        color: "#047857",
        fontSize: "13px",
        margin: 0,
        lineHeight: "1.6"
    },
    bookingInfo: {
        padding: "15px 30px",
        backgroundColor: "#fff",
        borderBottom: "1px dashed #e5e7eb",
        textAlign: "center"
    },
    form: {
        padding: "30px",
        display: "flex",
        flexDirection: "column",
        gap: "35px"
    },
    ratingSection: {
        display: "flex",
        flexDirection: "column",
        gap: "15px"
    },
    ratingHeader: {
        display: "flex",
        alignItems: "flex-start",
        gap: "10px"
    },
    ratingIcon: {
        fontSize: "18px"
    },
    ratingTitle: {
        fontSize: "15px",
        fontWeight: "700",
        color: "#1f2937",
        marginBottom: "2px"
    },
    ratingDesc: {
        fontSize: "12px",
        color: "#6b7280"
    },
    emojiContainer: {
        display: "flex",
        justifyContent: "space-between",
        gap: "10px"
    },
    emojiBox: {
        flex: 1,
        border: "2px solid #f3f4f6",
        borderRadius: "12px",
        padding: "15px 5px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: "all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
    },
    commentSection: {
        display: "flex",
        flexDirection: "column",
        gap: "10px"
    },
    textarea: {
        width: "100%",
        minHeight: "100px",
        padding: "15px",
        borderRadius: "12px",
        border: "1px solid #d1d5db",
        backgroundColor: "#f9fafb",
        boxSizing: "border-box",
        resize: "vertical",
        fontFamily: "inherit",
        fontSize: "14px",
        color: "#1f2937",
        outline: "none"
    },
    actions: {
        display: "flex",
        gap: "15px",
        marginTop: "10px",
    },
    cancelBtn: {
        padding: "15px 20px",
        backgroundColor: "#fff",
        color: "#6b7280",
        border: "1px solid #d1d5db",
        borderRadius: "12px",
        fontWeight: "600",
        fontSize: "15px",
        cursor: "pointer",
        transition: "background 0.2s"
    },
    submitButton: {
        flex: 1,
        padding: "15px 20px",
        backgroundColor: "#10b981",
        color: "#fff",
        border: "none",
        borderRadius: "12px",
        fontWeight: "700",
        fontSize: "16px",
        cursor: "pointer",
        boxShadow: "0 4px 15px rgba(16, 185, 129, 0.3)",
        transition: "background 0.2s",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "8px"
    },
    footerNote: {
        textAlign: "center",
        padding: "0 30px 20px 30px",
        fontSize: "11px",
        color: "#9ca3af"
    },
    backButton: {
        padding: "8px 16px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        background: "#fff",
        cursor: "pointer",
        marginTop: "10px",
    },
    bottomWatermark: {
        marginTop: "30px",
        color: "#9ca3af",
        fontSize: "12px"
    }
};
