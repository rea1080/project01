import { useState } from "react";
import { db } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function SeedDataPage() {
    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(false);

    const generateMockData = async () => {
        setLoading(true);
        setStatus("กำลังสร้างข้อมูล... กรุณารอสักครู่");

        try {
            // 1. สร้างคิวจำลอง (bookings)
            const bookingsRef = collection(db, "bookings");
            const testBookings = [
                {
                    userId: "mockUser1",
                    patientName: "นาย สมมติ ทดสอบตัวอย่าง",
                    date: "2026-02-24",
                    timeSlot: "09:00 - 10:00",
                    symptoms: "ปวดหัว ตัวร้อน",
                    queueNumber: "A-001",
                    status: "waiting", // waiting, calling, completed, cancelled
                    createdAt: serverTimestamp()
                },
                {
                    userId: "mockUser2",
                    patientName: "นางสาว ทดสอบ ระบบ",
                    date: "2026-02-24",
                    timeSlot: "10:00 - 11:00",
                    symptoms: "ปวดท้องรุนแรง",
                    queueNumber: "A-002",
                    status: "calling",
                    createdAt: serverTimestamp()
                }
            ];
            for (const b of testBookings) {
                await addDoc(bookingsRef, b);
            }

            // 2. สร้างกิจกรรมจำลอง (activities)
            const activitiesRef = collection(db, "activities");
            const testActivities = [
                {
                    title: "ฉีดวัคซีนไข้หวัดใหญ่ประจำปี",
                    category: "กิจกรรมส่งเสริมสุขภาพ",
                    date: "2026-03-01",
                    location: "ลานอเนกประสงค์ รพ.สต.",
                    description: "ขอเชิญประชาชนลงทะเบียนฉีดวัคซีนฟรี",
                    maxParticipants: 100,
                    registeredCount: 0,
                    createdAt: serverTimestamp()
                },
                {
                    title: "ตรวจคัดกรองเบาหวาน-ความดัน",
                    category: "กิจกรรมส่งเสริมสุขภาพ",
                    date: "2026-03-15",
                    location: "ศาลาหมู่บ้าน",
                    description: "ตรวจสุขภาพประจำปีฟรี สำหรับผู้มีอายุ 35 ปีขึ้นไป",
                    maxParticipants: 50,
                    registeredCount: 12,
                    createdAt: serverTimestamp()
                }
            ];
            for (const a of testActivities) {
                await addDoc(activitiesRef, a);
            }

            // 3. สร้างการแจ้งเตือนจำลอง (notifications)
            const notificationsRef = collection(db, "notifications");
            const testNotifications = [
                {
                    userId: "all",
                    title: "ระบบเปิดให้จองคิววัคซีนไข้หวัดใหญ่แล้ว!",
                    message: "กรุณาจองคิวล่วงหน้าผ่านเมนู จองคิวรับบริการ",
                    type: "announcement", // queue, activity, announcement
                    isRead: false,
                    createdAt: serverTimestamp()
                }
            ];
            for (const n of testNotifications) {
                await addDoc(notificationsRef, n);
            }

            // 4. สร้างแบบประเมินจำลอง (feedback)
            const feedbackRef = collection(db, "feedback");
            const testFeedback = [
                {
                    userId: "mockUser1",
                    rating: 5,
                    comment: "บริการดีมาก พยาบาลพูดจาไพเราะ",
                    serviceType: "ตรวจโรคทั่วไป",
                    createdAt: serverTimestamp()
                },
                {
                    userId: "mockUser2",
                    rating: 4,
                    comment: "รอคิวนานไปนิดนึง แต่ตรวจละเอียดดีค่ะ",
                    serviceType: "ทำแผล",
                    createdAt: serverTimestamp()
                }
            ];
            for (const f of testFeedback) {
                await addDoc(feedbackRef, f);
            }

            setStatus("สร้างข้อมูล Backend สำเร็จ! ระบบได้สร้าง Collection ให้เรียบร้อยแล้ว ✅");

        } catch (error) {
            console.error("Error generating data:", error);
            setStatus(`เกิดข้อผิดพลาด: ${error.message} (ตรวจสอบให้แน่ใจว่าเปิดสิทธิ์ Firestore Rules แล้ว)`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '40px', fontFamily: "Inter, 'Prompt', sans-serif", maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
            <h1 style={{ color: '#10b981' }}>🛠️ เครื่องมือสร้างข้อมูลจำลอง (Backend Seeder)</h1>
            <p style={{ color: '#4b5563', marginBottom: '30px' }}>
                ระบบจะทำการสร้างคอลเลกชันใน Firebase อัตโนมัติ (bookings, activities, notifications, feedback) พร้อมใส่ข้อมูลตัวอย่างให้ทันที
            </p>

            <button
                onClick={generateMockData}
                disabled={loading}
                style={{
                    backgroundColor: loading ? '#9ca3af' : '#10b981',
                    color: 'white',
                    padding: '12px 24px',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: loading ? 'not-allowed' : 'pointer'
                }}
            >
                {loading ? 'กำลังทำงาน...' : '🚀 กดปุ่มนี้เพื่อสร้างข้อมูลอัตโนมัติ'}
            </button>

            {status && (
                <div style={{
                    marginTop: '20px',
                    padding: '20px',
                    backgroundColor: status.includes('สำเร็จ') ? '#ecfdf5' : '#fef2f2',
                    color: status.includes('สำเร็จ') ? '#065f46' : '#991b1b',
                    borderRadius: '8px',
                    border: `1px solid ${status.includes('สำเร็จ') ? '#a7f3d0' : '#fecaca'}`
                }}>
                    <strong>ผลลัพธ์:</strong> {status}
                </div>
            )}
        </div>
    );
}
