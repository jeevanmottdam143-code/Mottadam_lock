import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute, { AdminProtectedRoute, Splash } from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/Auth.jsx';
import { Privacy, Terms } from './pages/Legal.jsx';
import PublicShare from './pages/PublicShare.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { AllDocuments, GroupDocuments, Favourites } from './pages/Documents.jsx';
import Property from './pages/Property.jsx';
import Folders from './pages/Folders.jsx';
import UploadPage from './pages/UploadPage.jsx';
import DocumentDetails from './pages/DocumentDetails.jsx';
import Family from './pages/Family.jsx';
import Shared from './pages/Shared.jsx';
import Storage from './pages/Storage.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminSecurity = lazy(() => import('./pages/admin/AdminSecurity.jsx'));
const AdminStorage = lazy(() => import('./pages/admin/AdminStorage.jsx'));
const AdminHealth = lazy(() => import('./pages/admin/AdminHealth.jsx'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports.jsx'));

export default function App() {
  return (
    <Suspense fallback={<Splash />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/s/:token" element={<PublicShare />} />
        <Route path="/admin/login" element={<Login admin />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/documents" element={<AllDocuments />} />
            <Route path="/documents/property" element={<Property />} />
            {['identity', 'education', 'government', 'financial', 'personal'].map((g) => <Route key={g} path={`/documents/${g}`} element={<GroupDocuments group={g} />} />)}
            <Route path="/documents/:id" element={<DocumentDetails />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/folders" element={<Folders />} />
            <Route path="/favourites" element={<Favourites />} />
            <Route path="/shared" element={<Shared />} />
            <Route path="/family" element={<Family />} />
            <Route path="/storage" element={<Storage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route element={<AdminProtectedRoute />}>
          <Route element={<DashboardLayout admin />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/security" element={<AdminSecurity />} />
            <Route path="/admin/storage" element={<AdminStorage />} />
            <Route path="/admin/system-health" element={<AdminHealth />} />
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
