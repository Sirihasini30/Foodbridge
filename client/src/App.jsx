import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingChatbot from './components/FloatingChatbot';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RestaurantDashboard from './pages/RestaurantDashboard';
import AddDonationPage from './pages/AddDonationPage';
import NgoDashboard from './pages/NgoDashboard';
import NearbyFoodPage from './pages/NearbyFoodPage';
import DonationDetailsPage from './pages/DonationDetailsPage';
import FoodRequestPage from './pages/FoodRequestPage';
import BeneficiariesPage from './pages/BeneficiariesPage';
import VolunteerDashboard from './pages/VolunteerDashboard';
import TrackingPage from './pages/TrackingPage';
import DisasterReliefPage from './pages/DisasterReliefPage';
import EmergencyRequestPage from './pages/EmergencyRequestPage';
import ChatbotPage from './pages/ChatbotPage';
import HistoryAnalyticsPage from './pages/HistoryAnalyticsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/nearby-food" element={<NearbyFoodPage />} />
                <Route path="/donations/:id" element={<DonationDetailsPage />} />
                <Route path="/disaster-relief" element={<DisasterReliefPage />} />
                <Route path="/chatbot" element={<ChatbotPage />} />
                <Route path="/history" element={<HistoryAnalyticsPage />} />

                <Route
                  path="/restaurant/dashboard"
                  element={
                    <ProtectedRoute roles={['RESTAURANT']}>
                      <RestaurantDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/restaurant/add-donation"
                  element={
                    <ProtectedRoute roles={['RESTAURANT']}>
                      <AddDonationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/dashboard"
                  element={
                    <ProtectedRoute roles={['NGO']}>
                      <NgoDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/beneficiaries"
                  element={
                    <ProtectedRoute roles={['NGO', 'ADMIN']}>
                      <BeneficiariesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donations/:id/request"
                  element={
                    <ProtectedRoute roles={['NGO']}>
                      <FoodRequestPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/volunteer/dashboard"
                  element={
                    <ProtectedRoute roles={['VOLUNTEER']}>
                      <VolunteerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tracking/:pickupId"
                  element={
                    <ProtectedRoute>
                      <TrackingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/disaster-relief/request"
                  element={
                    <ProtectedRoute roles={['NGO', 'DISASTER_COORDINATOR', 'ADMIN']}>
                      <EmergencyRequestPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </main>
            <Footer />
            <FloatingChatbot />
          </div>
          <Toaster position="top-right" />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
