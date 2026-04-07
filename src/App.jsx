import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import Dashboard from "./Dashboard";
import BookingPage from "./BookingPage";
import HistoryPage from "./HistoryPage";
import AdminDashboard from "./AdminDashboard";
import AdminSettings from "./AdminSettings";
import FeedbackPage from "./FeedbackPage";
import ActivitiesPage from "./ActivitiesPage";
import AdminActivities from "./AdminActivities";
import AdminCalendar from "./AdminCalendar";
import AdminReports from "./AdminReports";
import ServicesPage from "./ServicesPage";
import ContactPage from "./ContactPage";
import ProfilePage from "./ProfilePage";
import SeedDataPage from "./SeedDataPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/admin-settings" element={<AdminSettings />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/admin-activities" element={<AdminActivities />} />
        <Route path="/admin-calendar" element={<AdminCalendar />} />
        <Route path="/admin-reports" element={<AdminReports />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/seed" element={<SeedDataPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
