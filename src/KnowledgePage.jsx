import { useNavigate } from "react-router-dom";

export default function KnowledgePage() {
    const navigate = useNavigate();

    const diseases = [
        {
            title: "โรคเบาหวาน (Diabetes)",
            description: "ภาวะที่ระดับน้ำตาลในเลือดสูงกว่าปกติ เกิดจากความบกพร่องของการสร้างหรือการออกฤทธิ์ของอินซูลิน อาการเด่นๆ คือ ปัสสาวะบ่อย หิวน้ำบ่อย อ่อนเพลีย",
            color: "#fecaca"
        },
        {
            title: "โรคความดันโลหิตสูง (Hypertension)",
            description: "ภาวะที่มีความดันเลือดในหลอดเลือดแดงสูงอย่างต่อเนื่อง หากปล่อยไว้โดยไม่รักษาอาจทำให้เกิดภาวะแทรกซ้อน เช่น โรคหัวใจและหลอดเลือดสมอง",
            color: "#bbf7d0"
        },
        {
            title: "โรคไขมันในเลือดสูง (Dyslipidemia)",
            description: "ภาวะที่ร่างกายมีระดับไขมันในเลือดสูงกว่าปกติ ซึ่งอาจเป็นคอเลสเตอรอลหรือไตรกลีเซอไรด์ ส่งผลให้เสี่ยงต่อโรคหลอดเลือดตีบและอุดตัน",
            color: "#bfdbfe"
        },
        {
            title: "โรคไข้เลือดออก (Dengue Fever)",
            description: "ติดต่อโดยมียุงลายเป็นพาหะ อาการที่พบคือ มีไข้สูงเฉียบพลัน ปวดศีรษะ ปวดเมื่อยตามตัว มีจุดเลือดออกตามผิวหนัง",
            color: "#fde047"
        }
    ];

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={{ margin: 0, color: "#1f2937" }}>สาระน่ารู้เกี่ยวกับโรคยอดฮิต</h2>
                <button onClick={() => navigate("/dashboard")} style={styles.backButton}>
                    กลับหน้าหลัก
                </button>
            </div>

            <div style={styles.grid}>
                {diseases.map((disease, idx) => (
                    <div key={idx} style={{ ...styles.card, borderTop: `4px solid ${disease.color}` }}>
                        <h3 style={{ margin: '0 0 10px 0', color: "#111827" }}>{disease.title}</h3>
                        <p style={{ margin: 0, color: "#4b5563", lineHeight: '1.6' }}>
                            {disease.description}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}

const styles = {
    container: {
        padding: "20px",
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        fontFamily: "Inter, sans-serif",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
        backgroundColor: "#fff",
        padding: "15px 20px",
        borderRadius: "10px",
        boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
    },
    backButton: {
        padding: "8px 16px",
        borderRadius: "8px",
        border: "1px solid #d1d5db",
        backgroundColor: "#fff",
        color: "#374151",
        cursor: "pointer",
        fontWeight: "500",
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
        gap: "20px",
    },
    card: {
        backgroundColor: "#fff",
        padding: "20px",
        borderRadius: "10px",
        boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
    }
};
