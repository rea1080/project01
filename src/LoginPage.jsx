import { useState } from "react";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { auth, db, googleProvider } from "./firebase";
import { doc, updateDoc, increment, getDoc, setDoc } from "firebase/firestore";
import { Link, useNavigate } from "react-router-dom";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      await updateDoc(doc(db, "users", user.uid), {
        lastLogin: new Date(),
        loginCount: increment(1),
      });

      navigate("/dashboard");
    } catch (error) {
      alert("อีเมล หรือ รหัสผ่าน ไม่ถูกต้อง");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        // Register new user from Google
        await setDoc(userRef, {
          email: user.email,
          fullName: user.displayName,
          profileUrl: user.photoURL,
          role: "user",
          createdAt: new Date(),
          lastLogin: new Date(),
          loginCount: 1
        });
      } else {
        // Update existing user
        await updateDoc(userRef, {
          lastLogin: new Date(),
          loginCount: increment(1)
        });
      }

      navigate("/dashboard");
    } catch (error) {
      console.error("Google sign in error:", error);
      alert("เกิดข้อผิดพลาดในการเข้าสู่ระบบด้วย Google: " + error.message);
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
          <h2 style={styles.title}>เข้าสู่ระบบ</h2>
          <p style={styles.subtitle}>กรุณาล็อกอินเพื่อเข้าสู่ระบบบริการทางการแพทย์</p>

          <button
            type="button"
            style={{ ...styles.googleBtn, opacity: loading ? 0.7 : 1 }}
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" alt="Google" style={styles.googleIcon} />
            {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบด้วย Google"}
          </button>

          <div style={styles.divider}>
            <span style={styles.dividerText}>หรือเข้าสู่ระบบด้วยอีเมล</span>
          </div>

          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>อีเมล (Email)</label>
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>รหัสผ่าน (Password)</label>
              <input
                type="password"
                placeholder="******"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <button type="submit" disabled={loading} style={{ ...styles.submitBtn, opacity: loading ? 0.7 : 1 }}>
              เข้าสู่ระบบ (Login)
            </button>
          </form>

          <p style={styles.footerText}>
            ยังไม่มีบัญชีใช่หรือไม่? <Link to="/register" style={styles.link}>สร้างบัญชีใหม่</Link>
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
    backgroundColor: "#f8fafc",
    backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)",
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
    maxWidth: "450px",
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
  submitBtn: {
    padding: "14px",
    marginTop: "10px",
    borderRadius: "8px",
    border: "none",
    background: "#10b981",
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
