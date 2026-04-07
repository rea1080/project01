import { useState, useEffect } from "react";
import { db, auth } from "./firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function AdminSettings() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [maxQueuePerDay, setMaxQueuePerDay] = useState(50);
    const [openTime, setOpenTime] = useState("08:30");
    const [closeTime, setCloseTime] = useState("16:00");
    const [departments, setDepartments] = useState(["แผนกตรวจโรคทั่วไป", "แผนกทันตกรรม", "แผนกฉีดวัคซีน", "แผนกฝากครรภ์"]);
    const [departmentQuotas, setDepartmentQuotas] = useState({});
    
    // Special calendar quotas override
    const [specialQuotas, setSpecialQuotas] = useState([]);
    const [newSpecialDate, setNewSpecialDate] = useState("");
    const [newSpecialDept, setNewSpecialDept] = useState("");
    const [newSpecialQuota, setNewSpecialQuota] = useState(10);
    
    const [newDept, setNewDept] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const docSnap = await getDoc(doc(db, "users", currentUser.uid));
                if (docSnap.exists() && docSnap.data().role === "admin") {
                    setIsAdmin(true);
                    fetchSettings();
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

    const fetchSettings = async () => {
        try {
            const docRef = doc(db, "settings", "queueSettings");
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (data.maxQueuePerDay) setMaxQueuePerDay(data.maxQueuePerDay);
                if (data.openTime) setOpenTime(data.openTime);
                if (data.closeTime) setCloseTime(data.closeTime);
                if (data.departments) setDepartments(data.departments);
                if (data.departmentQuotas) setDepartmentQuotas(data.departmentQuotas);
                if (data.specialQuotas) setSpecialQuotas(data.specialQuotas);
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveSettings = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await setDoc(doc(db, "settings", "queueSettings"), {
                maxQueuePerDay: Number(maxQueuePerDay), // Kept as default fallback
                openTime,
                closeTime,
                departments,
                departmentQuotas,
                specialQuotas,
                updatedAt: new Date(),
            }, { merge: true });
            alert("บันทึกการตั้งค่าสำเร็จ");
        } catch (error) {
            console.error("Error saving settings:", error);
            alert("เกิดข้อผิดพลาดในการบันทึก");
        } finally {
            setSaving(false);
        }
    };

    if (!isAdmin) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังตรวจสอบสิทธิ์...</div>;
    }

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <div style={styles.header}>
                    <h2 style={styles.title}>ตั้งค่าระบบจองคิว</h2>
                    <button onClick={() => navigate("/admin-dashboard")} style={styles.backButton}>
                        กลับหน้าระบบจัดการคิว
                    </button>
                </div>

                {loading ? (
                    <p style={{ textAlign: "center" }}>กำลังโหลดข้อมูล...</p>
                ) : (
                    <form onSubmit={handleSaveSettings} style={styles.form}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>จำนวนคิวสูงสุด (ค่าตั้งต้นหากไม่ได้ระบุรายแผนก)</label>
                            <input
                                type="number"
                                value={maxQueuePerDay}
                                onChange={(e) => setMaxQueuePerDay(e.target.value)}
                                style={styles.input}
                                min="1"
                                required
                            />
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>เวลาเปิดรับจองคิว</label>
                            <input
                                type="time"
                                value={openTime}
                                onChange={(e) => setOpenTime(e.target.value)}
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>เวลาปิดรับจองคิว</label>
                            <input
                                type="time"
                                value={closeTime}
                                onChange={(e) => setCloseTime(e.target.value)}
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>รายชื่อแผนก/บริการ</label>
                            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                                <input
                                    type="text"
                                    value={newDept}
                                    onChange={(e) => setNewDept(e.target.value)}
                                    placeholder="ใส่ชื่อแผนกใหม่..."
                                    style={{ ...styles.input, flex: 1 }}
                                />
                                <button type="button" onClick={() => {
                                    if (newDept.trim() && !departments.includes(newDept.trim())) {
                                        setDepartments([...departments, newDept.trim()]);
                                        setNewDept("");
                                    }
                                }} style={{ ...styles.submitButton, marginTop: 0, padding: "10px 20px" }}>เพิ่ม</button>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {departments.map((dept, idx) => (
                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ background: '#e0e7ff', color: '#4338ca', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', flex: 1, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                                            {dept}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                                            <span style={{ padding: '0 10px', color: '#64748b', fontSize: '12px', background: '#f1f5f9', height: '100%', display: 'flex', alignItems: 'center' }}>โควต้าคิว:</span>
                                            <input
                                                type="number"
                                                value={departmentQuotas[dept] || maxQueuePerDay || 50}
                                                onChange={(e) => setDepartmentQuotas({...departmentQuotas, [dept]: Number(e.target.value)})}
                                                style={{...styles.input, width: '80px', padding: '8px', border: 'none', borderRadius: 0}}
                                                min="1"
                                            />
                                        </div>
                                        <button 
                                            type="button" 
                                            style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', transition: '0.2s' }} 
                                            onClick={() => {
                                                setDepartments(departments.filter(d => d !== dept));
                                                const newQuotas = {...departmentQuotas};
                                                delete newQuotas[dept];
                                                setDepartmentQuotas(newQuotas);
                                            }}
                                        >
                                            ❌ ลบ
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={styles.formGroup}>
                            <label style={styles.label}>ตั้งค่าโควต้าพิเศษรายวัน (เจาะจงวันที่)</label>
                            <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '10px' }}>
                                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                    <div style={{ flex: 1, minWidth: '150px' }}>
                                        <label style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px', display: 'block' }}>วันที่</label>
                                        <input type="date" style={styles.input} value={newSpecialDate} onChange={(e) => setNewSpecialDate(e.target.value)} />
                                    </div>
                                    <div style={{ flex: 1, minWidth: '150px' }}>
                                        <label style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px', display: 'block' }}>แผนก</label>
                                        <select style={{...styles.input, padding: '12px'}} value={newSpecialDept} onChange={(e) => setNewSpecialDept(e.target.value)}>
                                            <option value="">-- เลือกแผนก --</option>
                                            {departments.map((d, i) => <option key={i} value={d}>{d}</option>)}
                                        </select>
                                    </div>
                                    <div style={{ width: '100px' }}>
                                        <label style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px', display: 'block' }}>จำนวนคิว</label>
                                        <input type="number" style={styles.input} value={newSpecialQuota} onChange={(e) => setNewSpecialQuota(e.target.value)} min="0" />
                                    </div>
                                    <button 
                                        type="button" 
                                        style={{ background: '#10b981', color: '#fff', border: 'none', padding: '12px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
                                        onClick={() => {
                                            if (newSpecialDate && newSpecialDept) {
                                                const newSquota = { date: newSpecialDate, department: newSpecialDept, quota: Number(newSpecialQuota) };
                                                setSpecialQuotas([...specialQuotas, newSquota]);
                                            } else {
                                                alert("กรุณาเลือกวันที่และแผนก");
                                            }
                                        }}
                                    >+ เพิ่ม</button>
                                </div>
                            </div>
                            
                            {specialQuotas.length > 0 && (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                                        <thead>
                                            <tr style={{ background: '#f1f5f9', color: '#475569' }}>
                                                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>วันที่</th>
                                                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>แผนก</th>
                                                <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }}>โควต้าคิว</th>
                                                <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }}>จัดการ</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {specialQuotas.map((sq, i) => (
                                                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                    <td style={{ padding: '10px' }}>{sq.date}</td>
                                                    <td style={{ padding: '10px', fontWeight: '600', color: '#4338ca' }}>{sq.department}</td>
                                                    <td style={{ padding: '10px', textAlign: 'center', color: '#059669', fontWeight: 'bold' }}>{sq.quota}</td>
                                                    <td style={{ padding: '10px', textAlign: 'center' }}>
                                                        <button type="button" onClick={() => setSpecialQuotas(specialQuotas.filter((_, idx) => idx !== i))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}>🗑️</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <button type="submit" disabled={saving} style={{ ...styles.submitButton, opacity: saving ? 0.7 : 1 }}>
                            {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
                        </button>
                    </form>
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
        alignItems: "center",
        backgroundColor: "#f3f4f6",
        fontFamily: "Inter, sans-serif",
        padding: "20px",
    },
    card: {
        width: "100%",
        maxWidth: "500px",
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
        fontSize: "20px",
    },
    backButton: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        background: "#fff",
        color: "#4b5563",
        cursor: "pointer",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "15px",
    },
    formGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
    },
    label: {
        fontSize: "14px",
        fontWeight: "600",
        color: "#4b5563",
    },
    input: {
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "16px",
        outline: "none",
    },
    submitButton: {
        marginTop: "10px",
        padding: "12px",
        borderRadius: "8px",
        border: "none",
        background: "#6366f1",
        color: "white",
        fontSize: "16px",
        fontWeight: "600",
        cursor: "pointer",
    },
};
