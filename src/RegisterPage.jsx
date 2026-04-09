import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "./firebase";
import { doc, setDoc } from "firebase/firestore";
import { Link, useNavigate } from "react-router-dom";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [idCard, setIdCard] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!acceptedTerms) {
      alert("กรุณายอมรับข้อตกลงและเงื่อนไขการใช้งานก่อนสมัครสมาชิก");
      return;
    }

    const idCardClean = idCard.replace(/\D/g, '');
    if (idCardClean.length !== 13) {
      alert("กรุณากรอกเลขบัตรประจำตัวประชาชนให้ครบ 13 หลัก");
      return;
    }

    const phoneClean = phone.replace(/\D/g, '');
    if (phoneClean.length !== 10) {
      alert("กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;
      const role = email === "admin@gmail.com" ? "admin" : "user";

      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        fullName,
        dob,
        idCard,
        phone,
        address,
        role: role,
        createdAt: new Date(),
        loginCount: 0,
      });

      alert("สร้างบัญชีสำเร็จ!");
      navigate("/");
    } catch (error) {
      let msg = "เกิดข้อผิดพลาดในการลงทะเบียน";
      if (error.code === 'auth/email-already-in-use') msg = "อีเมลนี้ถูกใช้งานแล้ว";
      else if (error.code === 'auth/weak-password') msg = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Navbar */}
      <nav style={styles.navbar}>
        <div style={styles.navBrand}>
          <div style={styles.logoIcon}>🏥</div>
          <span style={styles.brandName}>โรงพยาบาลส่งเสริมสุขภาพตำบลโคกเคียน</span>
        </div>
        <div style={styles.navLinks}>
          <a href="#" style={styles.navLink}>หน้าแรก</a>
          <a href="#" style={styles.navLink}>บริการของเรา</a>
          <a href="#" style={styles.navLink}>ติดต่อเรา</a>
        </div>
      </nav>

      {/* Main Content */}
      <div style={styles.main}>
        <div style={styles.card}>
          <h2 style={styles.title}>สมัครสมาชิกใหม่</h2>
          <p style={styles.subtitle}>กรุณากรอกข้อมูลเพื่อลงทะเบียนรับบริการทางการแพทย์</p>

          <button type="button" style={styles.googleBtn} onClick={() => alert("ระบบกำลังพัฒนารูปแบบการสมัครด้วย Google")}>
            <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" alt="Google" style={styles.googleIcon} />
            สมัครใช้งานด้วย Google
          </button>

          <div style={styles.divider}>
            <span style={styles.dividerText}>หรือกรอกข้อมูลด้วยตนเอง</span>
          </div>

          <form onSubmit={handleRegister} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>ชื่อ-นามสกุล (Full Name)</label>
              <input
                type="text"
                placeholder="นาย/นาง/นางสาว สมชาย ใจดี"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.row}>
              <div style={{ ...styles.inputGroup, flex: 1 }}>
                <label style={styles.label}>วัน/เดือน/ปีเกิด (Date of Birth)</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                  required
                  style={styles.input}
                />
              </div>
              <div style={{ ...styles.inputGroup, flex: 1 }}>
                <label style={styles.label}>เลขบัตรประจำตัวประชาชน</label>
                <input
                  type="text"
                  placeholder="X-XXXX-XXXXX-XX-X"
                  value={idCard}
                  onChange={(e) => setIdCard(e.target.value)}
                  required
                  maxLength="17"
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.row}>
              <div style={{ ...styles.inputGroup, flex: 1 }}>
                <label style={styles.label}>อีเมล (Email สำหรับเข้าสู่ระบบ)</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={styles.input}
                />
              </div>
              <div style={{ ...styles.inputGroup, flex: 1 }}>
                <label style={styles.label}>รหัสผ่าน (Password)</label>
                <input
                  type="password"
                  placeholder="******"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength="6"
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>เบอร์โทรศัพท์ (Phone Number)</label>
              <input
                type="tel"
                placeholder="📞 081-XXX-XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                maxLength="12"
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>ที่อยู่ปัจจุบัน (Address)</label>
              <textarea
                placeholder="บ้านเลขที่, หมู่ที่, ตำบล, อำเภอ, จังหวัด"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                style={styles.textarea}
              />
            </div>

            <div style={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="terms"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                style={styles.checkbox}
              />
              <label htmlFor="terms" style={styles.checkboxLabel}>
                ฉันยอมรับ <span style={{ color: "#10b981", fontWeight: "600" }}>ข้อตกลงและเงื่อนไขการใช้งาน</span> และการคุ้มครองข้อมูลส่วนบุคคล (PDPA)
              </label>
            </div>

            <button type="submit" disabled={loading} style={{ ...styles.submitBtn, opacity: loading ? 0.7 : 1 }}>
              👤+ สร้างบัญชีใหม่ (Create Account)
            </button>
          </form>

          <p style={styles.footerText}>
            มีบัญชีอยู่แล้ว? <Link to="/" style={styles.link}>เข้าสู่ระบบ</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    backgroundColor: "#f8fafc", // Very light gray/blue matching mockup
    backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)", // Subtle dot pattern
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
    background: "#10b981", // Green from mockup
    color: "#fff",
    borderRadius: "8px",
    width: "32px",
    height: "32px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "18px",
  },
  brandName: {
    fontWeight: "700",
    color: "#1f2937",
    fontSize: "16px"
  },
  navLinks: {
    display: "flex",
    gap: "20px"
  },
  navLink: {
    textDecoration: "none",
    color: "#4b5563",
    fontSize: "14px",
    fontWeight: "500"
  },
  main: {
    flex: 1,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "40px"
  },
  card: {
    width: "100%",
    maxWidth: "500px",
    padding: "40px",
    borderRadius: "16px",
    background: "#ffffff",
    boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
    boxSizing: "border-box",
    textAlign: "center"
  },
  title: {
    margin: "0 0 5px 0",
    color: "#1f2937",
    fontSize: "24px",
    fontWeight: "700"
  },
  subtitle: {
    margin: "0 0 25px 0",
    color: "#6b7280",
    fontSize: "14px"
  },
  googleBtn: {
    width: "100%",
    padding: "12px",
    background: "#f3f4f6",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "10px",
    fontSize: "15px",
    fontWeight: "600",
    color: "#374151",
    cursor: "pointer",
    marginBottom: "20px"
  },
  googleIcon: {
    width: "18px",
    height: "18px"
  },
  divider: {
    display: "flex",
    alignItems: "center",
    margin: "20px 0",
    color: "#9ca3af",
    fontSize: "13px"
  },
  dividerText: {
    margin: "0 10px",
    whiteSpace: "nowrap"
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
    textAlign: "left"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px"
  },
  row: {
    display: "flex",
    gap: "15px"
  },
  label: {
    fontSize: "13px",
    fontWeight: "600",
    color: "#4b5563"
  },
  input: {
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #d1d5db",
    fontSize: "14px",
    outline: "none",
    color: "#1f2937",
    backgroundColor: "#fff"
  },
  textarea: {
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #d1d5db",
    fontSize: "14px",
    outline: "none",
    color: "#1f2937",
    minHeight: "80px",
    resize: "vertical",
    backgroundColor: "#fff"
  },
  checkboxGroup: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    marginTop: "5px",
    marginBottom: "5px"
  },
  checkbox: {
    marginTop: "3px"
  },
  checkboxLabel: {
    fontSize: "12px",
    color: "#6b7280",
    lineHeight: "1.5"
  },
  submitBtn: {
    padding: "14px",
    marginTop: "10px",
    borderRadius: "8px",
    border: "none",
    background: "#10b981", // Matching the green button from mockup
    color: "white",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
    boxShadow: "0 4px 10px rgba(16, 185, 129, 0.3)",
  },
  footerText: {
    marginTop: "25px",
    fontSize: "14px",
    color: "#6b7280"
  },
  link: {
    color: "#10b981",
    fontWeight: "700",
    textDecoration: "none"
  }
};
