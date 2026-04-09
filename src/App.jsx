import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import Dashboard from "./Dashboard";
import BookingPage from "./BookingPage";
import HistoryPage from "./HistoryPage";
import ActivitiesPage from "./ActivitiesPage";
import FeedbackPage from "./FeedbackPage";
import ProfilePage from "./ProfilePage";
import KnowledgePage from "./KnowledgePage";
import AdminDashboard from "./AdminDashboard";
import AdminSettings from "./AdminSettings";
import AdminActivities from "./AdminActivities";
import AdminReports from "./AdminReports";
import AdminCalendar from "./AdminCalendar";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/knowledge" element={<KnowledgePage />} />
        
        {/* Admin Routes */}
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/admin-settings" element={<AdminSettings />} />
        <Route path="/admin-activities" element={<AdminActivities />} />
        <Route path="/admin-reports" element={<AdminReports />} />
        <Route path="/admin-calendar" element={<AdminCalendar />} />
      </Routes>
    </BrowserRouter>
  );
}
