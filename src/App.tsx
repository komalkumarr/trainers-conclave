import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AdminRoute from './components/layout/AdminRoute';
import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import DashboardHome from './pages/dashboard/DashboardHome';
import ProfilePage from './pages/dashboard/ProfilePage';
import TrainerDirectory from './pages/dashboard/TrainerDirectory';
import TrainerProfileView from './pages/dashboard/TrainerProfileView';
import AssignmentList from './pages/dashboard/AssignmentList';
import CreateAssignment from './pages/dashboard/CreateAssignment';
import AssignmentDetail from './pages/dashboard/AssignmentDetail';
import SubscriptionPage from './pages/dashboard/SubscriptionPage';
import NetworkPage from './pages/dashboard/NetworkPage';
import MessagesPage from './pages/dashboard/MessagesPage';
import EventsPage from './pages/dashboard/EventsPage';
import EventDetail from './pages/dashboard/EventDetail';
import CreateEvent from './pages/dashboard/CreateEvent';
import NotificationsPage from './pages/dashboard/NotificationsPage';
import FeedPage from './pages/dashboard/FeedPage';
import ContentPage from './pages/dashboard/ContentPage';
import LeaderboardPage from './pages/dashboard/LeaderboardPage';
import MarketplacePage from './pages/dashboard/MarketplacePage';
import ProductDetail from './pages/dashboard/ProductDetail';
import CreateEditProduct from './pages/dashboard/CreateEditProduct';
import SettingsPage from './pages/dashboard/SettingsPage';
import UserManagement from './pages/admin/UserManagement';
import VerificationQueue from './pages/admin/VerificationQueue';
import AssignmentModeration from './pages/admin/AssignmentModeration';
import SubscriptionManagement from './pages/admin/SubscriptionManagement';
import AuditLog from './pages/admin/AuditLog';
import AdminDashboard from './pages/admin/AdminDashboard';
import AwardsManagement from './pages/admin/AwardsManagement';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import ContentModeration from './pages/admin/ContentModeration';
import PlatformSettingsPage from './pages/admin/PlatformSettingsPage';
import PublicEventsPage from './pages/public/PublicEventsPage';
import PublicEventDetail from './pages/public/PublicEventDetail';
import PublicTrainerDirectory from './pages/public/PublicTrainerDirectory';
import PublicTrainerProfile from './pages/public/PublicTrainerProfile';
import PublicAssignmentsPage from './pages/public/PublicAssignmentsPage';
import PublicAssignmentDetail from './pages/public/PublicAssignmentDetail';
import PublicMarketplacePage from './pages/public/PublicMarketplacePage';
import PlaceholderPage from './pages/placeholder/PlaceholderPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/assignments" element={<PublicAssignmentsPage />} />
            <Route path="/assignments/:id" element={<PublicAssignmentDetail />} />
            <Route path="/trainers" element={<PublicTrainerDirectory />} />
            <Route path="/trainers/:id" element={<PublicTrainerProfile />} />
            <Route path="/events" element={<PublicEventsPage />} />
            <Route path="/events/:id" element={<PublicEventDetail />} />
            <Route path="/marketplace" element={<PublicMarketplacePage />} />
            <Route path="/about" element={<PlaceholderPage title="About TrainerConclave" description="Learn about our mission to transform corporate training." />} />
          </Route>

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard/feed" replace />} />
            <Route path="home" element={<DashboardHome />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="assignments" element={<AssignmentList />} />
            <Route path="assignments/new" element={<CreateAssignment />} />
            <Route path="assignments/:id" element={<AssignmentDetail />} />
            <Route path="network" element={<NetworkPage />} />
            <Route path="trainers" element={<TrainerDirectory />} />
            <Route path="trainers/:id" element={<TrainerProfileView />} />
            <Route path="profile/:id" element={<TrainerProfileView />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/new" element={<CreateEvent />} />
            <Route path="events/:id" element={<EventDetail />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="feed" element={<FeedPage />} />
            <Route path="content" element={<ContentPage />} />
            <Route path="leaderboard" element={<LeaderboardPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="marketplace/new" element={<CreateEditProduct />} />
            <Route path="marketplace/:id" element={<ProductDetail />} />
            <Route path="marketplace/:id/edit" element={<CreateEditProduct />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="settings" element={<SettingsPage />} />

            <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="admin/users" element={<AdminRoute><UserManagement /></AdminRoute>} />
            <Route path="admin/verifications" element={<AdminRoute><VerificationQueue /></AdminRoute>} />
            <Route path="admin/assignments" element={<AdminRoute><AssignmentModeration /></AdminRoute>} />
            <Route path="admin/subscriptions" element={<AdminRoute><SubscriptionManagement /></AdminRoute>} />
            <Route path="admin/audit-log" element={<AdminRoute><AuditLog /></AdminRoute>} />
            <Route path="admin/awards" element={<AdminRoute><AwardsManagement /></AdminRoute>} />
            <Route path="admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
            <Route path="admin/content" element={<AdminRoute><ContentModeration /></AdminRoute>} />
            <Route path="admin/settings" element={<AdminRoute><PlatformSettingsPage /></AdminRoute>} />
          </Route>

          <Route path="*" element={<PlaceholderPage title="Page Not Found" description="The page you're looking for doesn't exist." />} />
        </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
