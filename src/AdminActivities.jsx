import { useState, useEffect } from "react";
import { db, auth, storage } from "./firebase";
import { collection, query, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, serverTimestamp, where, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function AdminActivities() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("กิจกรรมส่งเสริมสุขภาพ");
    const [date, setDate] = useState("");
    const [location, setLocation] = useState("");
    const [description, setDescription] = useState("");

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState("");
    const [saving, setSaving] = useState(false);
    const [isPinned, setIsPinned] = useState(false);

    const [participantsModalOpen, setParticipantsModalOpen] = useState(false);
    const [currentActivityParticipants, setCurrentActivityParticipants] = useState([]);
    const [loadingParticipants, setLoadingParticipants] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const docSnap = await getDoc(doc(db, "users", currentUser.uid));
                if (docSnap.exists() && docSnap.data().role === "admin") {
                    setIsAdmin(true);
                    fetchActivities();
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

    const fetchActivities = async () => {
        try {
            setLoading(true);
            const q = query(collection(db, "activities"));
            const querySnapshot = await getDocs(q);
            const acts = [];
            querySnapshot.forEach((docSnap) => {
                acts.push({ id: docSnap.id, ...docSnap.data() });
            });
            acts.sort((a, b) => new Date(b.date) - new Date(a.date));
            setActivities(acts);
        } catch (error) {
            console.error("Error fetching activities:", error);
        } finally {
            setLoading(false);
        }
    };

    // Helper function to compress image
    const compressImage = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    const MAX_WIDTH = 1200;
                    const MAX_HEIGHT = 1200;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width *= MAX_HEIGHT / height;
                            height = MAX_HEIGHT;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, width, height);

                    // Compress to JPEG with 70% quality (0.7)
                    canvas.toBlob((blob) => {
                        if (blob) {
                            const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpeg", {
                                type: "image/jpeg",
                                lastModified: Date.now(),
                            });
                            resolve(compressedFile);
                        } else {
                            resolve(file); // fallback to original if compression fails
                        }
                    }, "image/jpeg", 0.7);
                };
                img.onerror = (error) => reject(error);
            };
            reader.onerror = (error) => reject(error);
        });
    };

    // Helper function to convert file to Base64
    const fileToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    };

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        if (!title.trim() || !date || !location.trim() || !description.trim()) {
            alert("กรุณากรอกข้อมูลให้ครบถ้วน (ชื่อหัวข้อ, วันที่, สถานที่, รายละเอียด)");
            return;
        }

        setSaving(true);
        try {
            let imageUrl = null;
            if (imageFile) {
                // Compress image 
                const compressedFile = await compressImage(imageFile);
                
                // Convert to Base64 string directly instead of using Firebase Storage
                imageUrl = await fileToBase64(compressedFile);
            }

            if (isEditing) {
                const updateData = {
                    title,
                    category,
                    date,
                    location,
                    description,
                    isPinned,
                    updatedAt: serverTimestamp(),
                };
                if (imageUrl) updateData.imageUrl = imageUrl;

                await updateDoc(doc(db, "activities", editId), updateData);
                alert("แก้ไขข่าวสารสำเร็จ");
            } else {
                await addDoc(collection(db, "activities"), {
                    title,
                    category,
                    date,
                    location,
                    description,
                    imageUrl: imageUrl || null,
                    isPinned,
                    maxParticipants: 100, // Default mock value
                    registeredCount: 0,
                    createdAt: serverTimestamp(),
                });

                // Create Broadcast Notification
                await addDoc(collection(db, "notifications"), {
                    userId: "all",
                    title: "ประกาศใหม่ / กิจกรรมใหม่",
                    message: `มีการประกาศข่าวสารใหม่: ${title} กรุณาตรวจสอบรายละเอียดในหน้าข่าวสาร`,
                    type: "announcement",
                    isRead: false,
                    createdAt: serverTimestamp()
                });

                alert("สร้างข่าวสารใหม่สำเร็จ");
            }
            resetForm();
            fetchActivities();
        } catch (error) {
            console.error("Error saving activity:", error);
            alert("เกิดข้อผิดพลาดในการบันทึก: " + error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (activity) => {
        setIsEditing(true);
        setEditId(activity.id);
        setTitle(activity.title);
        setCategory(activity.category || "กิจกรรมส่งเสริมสุขภาพ");
        setDate(activity.date);
        setLocation(activity.location || "");
        setDescription(activity.description);
        setImagePreview(activity.imageUrl || "");
        setIsPinned(activity.isPinned || false);
        setImagePreview(activity.imageUrl || "");
        setIsPinned(activity.isPinned || false);
        setImageFile(null);
    };

    const handleViewParticipants = async (activity) => {
        setParticipantsModalOpen(true);
        setLoadingParticipants(true);
        setCurrentActivityParticipants([]);
        try {
            const q = query(collection(db, "activity_registrations"), where("activityId", "==", activity.id));
            const snap = await getDocs(q);
            const list = [];
            snap.forEach(d => list.push({ id: d.id, ...d.data() }));
            setCurrentActivityParticipants(list);
        } catch (error) {
            console.error("Error fetching participants:", error);
            alert("เกิดข้อผิดพลาดในการโหลดรายชื่อผู้ลงทะเบียน");
        } finally {
            setLoadingParticipants(false);
        }
    };

    const handleDeleteParticipant = async (participant) => {
        if (!window.confirm(`ยืนยันการลบผู้เข้าร่วม ${participant.userEmail || participant.userId} ออกจากกิจกรรมนี้?`)) return;

        try {
            await deleteDoc(doc(db, "activity_registrations", participant.id));
            
            // Decrement registered count
            const activityRef = doc(db, "activities", participant.activityId);
            await updateDoc(activityRef, {
                registeredCount: increment(-1)
            });

            // Remove from current view
            setCurrentActivityParticipants(prev => prev.filter(p => p.id !== participant.id));
            // To update dashboard content we also fetchActivities
            fetchActivities();
        } catch (error) {
            console.error("Error deleting participant:", error);
            alert("เกิดข้อผิดพลาดในการลบผู้เข้าร่วม");
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("ยืนยันการลบข่าวสารนี้?")) {
            try {
                await deleteDoc(doc(db, "activities", id));
                alert("ลบสำเร็จ");
                fetchActivities();
            } catch (error) {
                console.error("Error deleting:", error);
                alert("เกิดข้อผิดพลาด");
            }
        }
    };

    const resetForm = () => {
        setIsEditing(false);
        setEditId("");
        setTitle("");
        setCategory("กิจกรรมส่งเสริมสุขภาพ");
        setDate("");
        setLocation("");
        setDescription("");
        setImageFile(null);
        setImagePreview("");
        setIsPinned(false);
    };

    if (!isAdmin) {
        return <div style={{ textAlign: 'center', marginTop: '50px' }}>กำลังตรวจสอบสิทธิ์...</div>;
    }

    return (
        <div style={styles.container}>
            {/* Sidebar */}
            <div style={styles.sidebar}>
                <div style={styles.brandContainer}>
                    <div style={styles.brandIcon}>🏥</div>
                    <div>
                        <div style={styles.brandTitle}>Khok Khian Hospital</div>
                        <div style={styles.brandSub}>PR Admin System</div>
                    </div>
                </div>

                <div style={styles.menuList}>
                    <div onClick={() => navigate("/admin-dashboard")} style={{ ...styles.menuItem, cursor: 'pointer' }}>
                        <span style={styles.menuIcon}>🗂️</span> แดชบอร์ด
                    </div>
                    <div onClick={() => navigate("/admin-activities")} style={{ ...styles.menuItem, ...styles.menuItemActive, cursor: 'pointer' }}>
                        <span style={styles.menuIcon}>📝</span> จัดการข่าวสาร
                    </div>
                    <div onClick={() => navigate("/admin-calendar")} style={{ ...styles.menuItem, cursor: 'pointer' }}>
                        <span style={styles.menuIcon}>📅</span> ปฏิทินกิจกรรม
                    </div>
                    <div onClick={() => navigate("/admin-settings")} style={{ ...styles.menuItem, cursor: 'pointer' }}>
                        <span style={styles.menuIcon}>⚙️</span> ตั้งค่าระบบ
                    </div>
                </div>

                <div style={styles.sidebarFooter}>
                    <div style={styles.userProfileBtn}>
                        <div style={styles.userAvatar}>👩‍⚕️</div>
                        <div style={{ flex: 1 }}>
                            <div style={styles.userName}>แอดมิน ระบบ</div>
                            <div style={styles.userRole}>ผู้ดูแลระบบ PR</div>
                        </div>
                        <span style={{ fontSize: '18px', color: '#9ca3af' }}>↪</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div style={styles.mainContent}>

                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.breadcrumbs}>
                        <span style={{ color: '#9ca3af' }}>จัดการข่าวสาร</span> <span style={{ margin: '0 8px', color: '#d1d5db' }}>&gt;</span> <b>สร้างและแก้ไขเนื้อหา</b>
                    </div>
                    <button style={styles.headerPrimaryBtn} onClick={resetForm}>
                        + สร้างข่าวใหม่
                    </button>
                </div>

                {/* Content Area */}
                <div style={styles.contentScroll}>
                    <div style={styles.editorLayout}>

                        {/* Left - Main Editor */}
                        <div style={styles.editorLeft}>
                            <div style={styles.cardSection}>
                                <h3 style={styles.sectionTitle}><span style={{ color: '#10b981' }}>📝</span> ข้อมูลเนื้อหาหลัก</h3>

                                <form id="content-form" onSubmit={handleSubmit}>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>ชื่อหัวข้อข่าวหรือกิจกรรม</label>
                                        <input
                                            type="text"
                                            placeholder="ระบุชื่อหัวข้อที่ต้องการเผยแพร่..."
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            style={styles.input}
                                            required
                                        />
                                    </div>

                                    <div style={styles.formRow}>
                                        <div style={styles.formGroup}>
                                            <label style={styles.label}>หมวดหมู่</label>
                                            <select
                                                value={category}
                                                onChange={(e) => setCategory(e.target.value)}
                                                style={styles.input}
                                            >
                                                <option value="กิจกรรมส่งเสริมสุขภาพ">กิจกรรมส่งเสริมสุขภาพ</option>
                                                <option value="ประกาศสำคัญ">ประกาศสำคัญ</option>
                                                <option value="สาระน่ารู้">สาระน่ารู้</option>
                                                <option value="ประกาศผลรับสมัคร">ประกาศผลรับสมัคร</option>
                                            </select>
                                        </div>
                                        <div style={styles.formGroup}>
                                            <label style={styles.label}>วันที่จัดกิจกรรม</label>
                                            <input
                                                type="date"
                                                value={date}
                                                onChange={(e) => setDate(e.target.value)}
                                                style={styles.input}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>สถานที่</label>
                                        <div style={styles.inputWithIcon}>
                                            <span style={styles.inputIcon}>📍</span>
                                            <input
                                                type="text"
                                                placeholder="ระบุห้องประชุม หรือสถานที่จัดงาน..."
                                                value={location}
                                                onChange={(e) => setLocation(e.target.value)}
                                                style={{ ...styles.input, paddingLeft: '35px' }}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>รายละเอียด (เนื้อหาหลัก)</label>
                                        <div style={styles.richTextToolbar}>
                                            <button type="button" style={styles.toolBtn}><b>B</b></button>
                                            <button type="button" style={styles.toolBtn}><i>I</i></button>
                                            <button type="button" style={styles.toolBtn}>≡</button>
                                            <button type="button" style={styles.toolBtn}>🔗</button>
                                            <button type="button" style={styles.toolBtn}>🖼️</button>
                                            <div style={styles.toolDivider}></div>
                                            <button type="button" style={styles.toolBtn}>↩</button>
                                            <button type="button" style={styles.toolBtn}>↪</button>
                                        </div>
                                        <textarea
                                            placeholder="พิมพ์รายละเอียดเนื้อหาหรือกิจกรรมที่นี่..."
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            style={styles.textarea}
                                            required
                                        />
                                    </div>
                                </form>
                            </div>

                            {/* List Preview Section (Bonus Add-on based on mockup context) */}
                            <div style={styles.cardSection}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                    <h3 style={{ ...styles.sectionTitle, margin: 0 }}>เนื้อหาที่เผยแพร่แล้ว</h3>
                                    <input type="text" placeholder="ค้นหาตามชื่อหัวข้อ..." style={{ ...styles.input, width: '250px', padding: '8px 12px' }} />
                                </div>
                                {loading ? (
                                    <p>กำลังโหลด...</p>
                                ) : activities.length === 0 ? (
                                    <p style={{ color: '#6b7280', fontSize: '14px', textAlign: 'center', padding: '20px' }}>ยังไม่มีเนื้อหา</p>
                                ) : (
                                    <div style={styles.listContainer}>
                                        {activities.map(act => (
                                            <div key={act.id} style={styles.listItem}>
                                                {act.imageUrl && (
                                                    <img src={act.imageUrl} alt="cover" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px', marginRight: '15px' }} />
                                                )}
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 'bold' }}>{act.category}</div>
                                                    <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>{act.title}</div>
                                                    <div style={{ fontSize: '12px', color: '#6b7280' }}>📅 {act.date} | 📍 {act.location || 'ไม่ระบุ'}</div>
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    {act.category === "กิจกรรมส่งเสริมสุขภาพ" && (
                                                        <button onClick={() => handleViewParticipants(act)} style={{ ...styles.actionBtn, color: '#059669', borderColor: '#6ee7b7', background: '#ecfdf5' }}>รายชื่อ</button>
                                                    )}
                                                    <button onClick={() => handleEdit(act)} style={styles.actionBtn}>แก้ไข</button>
                                                    <button onClick={() => handleDelete(act.id)} style={{ ...styles.actionBtn, color: '#ef4444', borderColor: '#fca5a5', background: '#fef2f2' }}>ลบ</button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right - Sidebar Configs */}
                        <div style={styles.editorRight}>
                            <div style={styles.configCard}>
                                <h4 style={styles.configTitle}>🖼️ ภาพหน้าปกและแกลเลอรี</h4>

                                <label style={{ ...styles.uploadBox, cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                setImageFile(e.target.files[0]);
                                                setImagePreview(URL.createObjectURL(e.target.files[0]));
                                            }
                                        }}
                                        style={{ display: 'none' }}
                                    />
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }} />
                                    ) : (
                                        <>
                                            <div style={{ fontSize: '24px', color: '#9ca3af', marginBottom: '10px' }}>⇧</div>
                                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#4b5563' }}>คลิกเพื่อเลือกไฟล์ภาพ</div>
                                            <div style={{ fontSize: '11px', color: '#9ca3af' }}>แนะนำขนาด 1200x630 px (ไม่เกิน 5MB)</div>
                                        </>
                                    )}
                                </label>
                                {imagePreview && (
                                    <button
                                        type="button"
                                        onClick={() => { setImageFile(null); setImagePreview(""); }}
                                        style={{ width: '100%', padding: '8px', marginTop: '10px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                                    >
                                        ลบรูปภาพ
                                    </button>
                                )}
                            </div>

                            <div style={styles.configCard}>
                                <h4 style={styles.configTitle}>⚙️ การตั้งค่าการเผยแพร่</h4>

                                <div style={styles.toggleRow}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span>🌍</span>
                                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>แสดงในหน้าแรก</span>
                                    </div>
                                    <div style={{ width: '18px', height: '18px', background: '#10b981', borderRadius: '4px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontSize: '10px' }}>✓</div>
                                </div>

                                <div style={{ ...styles.toggleRow, cursor: 'pointer' }} onClick={() => setIsPinned(!isPinned)}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span>📌</span>
                                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>ปักหมุดข่าวนี้</span>
                                    </div>
                                    <div style={{ width: '18px', height: '18px', border: isPinned ? 'none' : '1px solid #d1d5db', background: isPinned ? '#10b981' : 'transparent', borderRadius: '4px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontSize: '10px' }}>
                                        {isPinned && '✓'}
                                    </div>
                                </div>

                                <div style={{ marginTop: '20px' }}>
                                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '8px' }}>ผู้เขียนเนื้อหา</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', background: '#f9fafb', borderRadius: '8px' }}>
                                        <div style={{ width: '24px', height: '24px', background: '#a7f3d0', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '12px' }}>👤</div>
                                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>แอดมิน สมศรี (PR001)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Footer Action Bar */}
                <div style={styles.footerActionBar}>
                    <div style={styles.autoSaveStatus}>
                        <span style={styles.statusDot}></span> บันทึกร่างอัตโนมัติเมื่อ 2 นาทีที่แล้ว
                    </div>
                    <div style={styles.actionButtons}>
                        <button type="button" onClick={resetForm} style={styles.btnText}>ยกเลิก</button>
                        <button type="button" style={styles.btnOutline}>บันทึกฉบับร่าง</button>
                        <button type="button" style={styles.btnDark}>👁️ ดูตัวอย่าง</button>
                        <button type="button" onClick={handleSubmit} disabled={saving} style={styles.btnPrimary}>
                            {saving ? "กำลังบันทึก..." : (isEditing ? "บันทึกการปรับปรุง" : "เผยแพร่ทันที")}
                        </button>
                    </div>
                </div>
            </div>

            {/* Participants Modal */}
            {participantsModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <div style={{ background: '#fff', borderRadius: '12px', width: '500px', maxWidth: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, color: '#1f2937' }}>รายชื่อผู้ลงทะเบียน</h3>
                            <button onClick={() => setParticipantsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#6b7280' }}>✖</button>
                        </div>
                        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
                            {loadingParticipants ? (
                                <p style={{ textAlign: 'center' }}>กำลังโหลด...</p>
                            ) : currentActivityParticipants.length === 0 ? (
                                <p style={{ textAlign: 'center', color: '#6b7280' }}>ยังไม่มีผู้ลงทะเบียน</p>
                            ) : (
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr>
                                            <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #e5e7eb', color: '#4b5563', fontSize: '14px' }}>ลำดับ</th>
                                            <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #e5e7eb', color: '#4b5563', fontSize: '14px' }}>อีเมล</th>
                                            <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #e5e7eb', color: '#4b5563', fontSize: '14px' }}>จัดการ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {currentActivityParticipants.map((p, idx) => (
                                            <tr key={p.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                                <td style={{ padding: '10px', fontSize: '14px', color: '#1f2937' }}>{idx + 1}</td>
                                                <td style={{ padding: '10px', fontSize: '14px', color: '#1f2937' }}>{p.userEmail || p.userId}</td>
                                                <td style={{ padding: '10px', fontSize: '14px', color: '#1f2937' }}>
                                                    <button onClick={() => handleDeleteParticipant(p)} style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>ลบ</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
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
        display: "flex",
        backgroundColor: "#d1d5db",
        fontFamily: "Inter, 'Prompt', sans-serif"
    },
    // Sidebar
    sidebar: {
        width: "260px",
        backgroundColor: "#fff",
        display: "flex",
        flexDirection: "column",
        borderRight: "1px solid #e5e7eb",
        zIndex: 10
    },
    brandContainer: {
        padding: "20px 20px",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        borderBottom: "1px solid #f3f4f6"
    },
    brandIcon: {
        width: "36px",
        height: "36px",
        backgroundColor: "#a7f3d0",
        color: "#059669",
        borderRadius: "8px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "20px"
    },
    brandTitle: {
        fontWeight: "700",
        color: "#1f2937",
        fontSize: "14px",
        lineHeight: "1.2"
    },
    brandSub: {
        fontSize: "10px",
        color: "#10b981",
        fontWeight: "600"
    },
    menuList: {
        padding: "20px 15px",
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        flex: 1
    },
    menuItem: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "12px 15px",
        borderRadius: "8px",
        color: "#4b5563",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer",
        transition: "background 0.2s"
    },
    menuItemActive: {
        backgroundColor: "#ecfdf5",
        color: "#10b981",
    },
    menuIcon: {
        fontSize: "18px"
    },
    sidebarFooter: {
        padding: "20px"
    },
    userProfileBtn: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "10px",
        borderTop: "1px solid #e5e7eb",
        paddingTop: "20px",
        cursor: "pointer"
    },
    userAvatar: {
        width: "36px",
        height: "36px",
        backgroundColor: "#0ea5e9",
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: "18px"
    },
    userName: {
        fontSize: "13px",
        fontWeight: "700",
        color: "#1f2937"
    },
    userRole: {
        fontSize: "10px",
        color: "#6b7280"
    },

    // Main Content
    mainContent: {
        flex: 1,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#f8fafc",
        height: "100vh",
        overflow: "hidden"
    },
    header: {
        padding: "20px 30px",
        backgroundColor: "#f8fafc",
        borderBottom: "1px solid #e2e8f0",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
    },
    breadcrumbs: {
        fontSize: "14px",
        color: "#1f2937"
    },
    headerPrimaryBtn: {
        backgroundColor: "#10b981",
        color: "#fff",
        border: "none",
        padding: "8px 16px",
        borderRadius: "8px",
        fontWeight: "600",
        fontSize: "13px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        cursor: "pointer",
        boxShadow: "0 2px 4px rgba(16, 185, 129, 0.2)"
    },
    contentScroll: {
        flex: 1,
        overflowY: "auto",
        padding: "30px"
    },
    editorLayout: {
        display: "flex",
        gap: "25px",
        alignItems: "flex-start",
        maxWidth: "1100px",
        margin: "0 auto"
    },
    editorLeft: {
        flex: 2,
        display: "flex",
        flexDirection: "column",
        gap: "25px"
    },
    editorRight: {
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: "20px"
    },
    cardSection: {
        backgroundColor: "#fff",
        borderRadius: "12px",
        padding: "25px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        border: "1px solid #f3f4f6"
    },
    sectionTitle: {
        margin: "0 0 20px 0",
        fontSize: "16px",
        color: "#1f2937",
        display: "flex",
        alignItems: "center",
        gap: "8px"
    },
    formRow: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "15px",
        marginBottom: "20px"
    },
    formGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        marginBottom: "20px"
    },
    label: {
        fontSize: "13px",
        fontWeight: "600",
        color: "#374151"
    },
    input: {
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        fontSize: "14px",
        color: "#1f2937",
        outline: "none",
        backgroundColor: "#fff"
    },
    inputWithIcon: {
        position: "relative",
        display: "flex",
        alignItems: "center"
    },
    inputIcon: {
        position: "absolute",
        left: "12px",
        color: "#9ca3af"
    },
    richTextToolbar: {
        display: "flex",
        alignItems: "center",
        gap: "5px",
        padding: "8px",
        border: "1px solid #d1d5db",
        borderBottom: "none",
        backgroundColor: "#f9fafb",
        borderTopLeftRadius: "8px",
        borderTopRightRadius: "8px"
    },
    toolBtn: {
        background: "none",
        border: "none",
        width: "28px",
        height: "28px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        cursor: "pointer",
        color: "#4b5563",
        borderRadius: "4px"
    },
    toolDivider: {
        width: "1px",
        height: "16px",
        backgroundColor: "#d1d5db",
        margin: "0 5px"
    },
    textarea: {
        padding: "15px",
        border: "1px solid #d1d5db",
        borderBottomLeftRadius: "8px",
        borderBottomRightRadius: "8px",
        minHeight: "200px",
        resize: "vertical",
        fontSize: "14px",
        color: "#1f2937",
        outline: "none",
        backgroundColor: "#fff"
    },

    // Config Cards (Right Sidebar)
    configCard: {
        backgroundColor: "#fff",
        borderRadius: "12px",
        padding: "20px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        border: "1px solid #f3f4f6"
    },
    configTitle: {
        margin: "0 0 15px 0",
        fontSize: "14px",
        fontWeight: "700",
        color: "#1f2937"
    },
    uploadBox: {
        border: "1px dashed #d1d5db",
        borderRadius: "8px",
        padding: "30px 20px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f9fafb",
        marginBottom: "15px",
        cursor: "pointer"
    },
    galleryPreview: {
        display: "flex",
        gap: "10px"
    },
    thumbBox: {
        width: "60px",
        height: "60px",
        borderRadius: "6px",
        backgroundColor: "#e5e7eb"
    },
    toggleRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 15px",
        backgroundColor: "#f9fafb",
        borderRadius: "8px",
        marginBottom: "10px"
    },

    // List View
    listContainer: {
        display: "flex",
        flexDirection: "column",
        gap: "10px"
    },
    listItem: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "15px",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        backgroundColor: "#fff"
    },
    actionBtn: {
        padding: "6px 12px",
        border: "1px solid #d1d5db",
        backgroundColor: "#fff",
        borderRadius: "6px",
        fontSize: "12px",
        fontWeight: "600",
        color: "#4b5563",
        cursor: "pointer"
    },

    // Bottom Action Bar
    footerActionBar: {
        backgroundColor: "#fff",
        borderTop: "1px solid #e2e8f0",
        padding: "15px 30px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        zIndex: 20,
        boxShadow: "0 -4px 10px rgba(0,0,0,0.02)"
    },
    autoSaveStatus: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "12px",
        color: "#10b981",
        fontWeight: "600"
    },
    statusDot: {
        width: "8px",
        height: "8px",
        backgroundColor: "#10b981",
        borderRadius: "50%"
    },
    actionButtons: {
        display: "flex",
        gap: "12px",
        alignItems: "center"
    },
    btnText: {
        background: "none",
        border: "none",
        color: "#6b7280",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    btnOutline: {
        backgroundColor: "#fff",
        border: "1px solid #d1d5db",
        color: "#374151",
        padding: "10px 20px",
        borderRadius: "8px",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    btnDark: {
        backgroundColor: "#1f2937",
        border: "none",
        color: "#fff",
        padding: "10px 20px",
        borderRadius: "8px",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    btnPrimary: {
        backgroundColor: "#10b981",
        border: "none",
        color: "#fff",
        padding: "10px 24px",
        borderRadius: "8px",
        fontSize: "14px",
        fontWeight: "700",
        cursor: "pointer",
        boxShadow: "0 2px 4px rgba(16, 185, 129, 0.2)"
    }
};
