import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { AuthCallback } from '@/components/auth/AuthCallback';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';

// Admin Pages
import AdminLogin from '@/pages/admin/Login';
import AdminDashboard from '@/pages/admin/Dashboard';
import AdminClients from '@/pages/admin/Clients';
import AdminProjects from '@/pages/admin/Projects';
import AdminProjectDetail from '@/pages/admin/ProjectDetail';
import AdminProjectTemplate from '@/pages/admin/ProjectTemplate';
import AdminTickets from '@/pages/admin/Tickets';
import AdminManageAdmins from '@/pages/admin/ManageAdmins';

// Client Pages
import ClientLogin from '@/pages/client/Login';
import ClientOnboarding from '@/pages/client/Onboarding';
import ClientDashboard from '@/pages/client/Dashboard';
import ClientFiles from '@/pages/client/Files';
import ClientSupport from '@/pages/client/Support';
import ClientNotifications from '@/pages/client/Notifications';

// Register Service Worker for PWA
const registerServiceWorker = () => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js')
        .then((registration) => {
          console.log('SW registered:', registration.scope);
        })
        .catch((error) => {
          console.log('SW registration failed:', error);
        });
    });
  }
};

function AppRouter() {
  const location = useLocation();
  
  // CRITICAL: Check URL fragment (not query params) for session_id
  // This synchronous check prevents race conditions by processing new session_id
  // FIRST before checking existing session_token
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/client/login" replace />} />

      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/clients"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminClients />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/projects"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminProjects />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/projects/:projectId"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminProjectDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/project-template"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminProjectTemplate />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/manage-admins"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminManageAdmins />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tickets"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminTickets />
          </ProtectedRoute>
        }
      />

      {/* Client Routes */}
      <Route path="/client/login" element={<ClientLogin />} />
      <Route
        path="/client/onboarding"
        element={
          <ProtectedRoute requiredRole="client">
            <ClientOnboarding />
          </ProtectedRoute>
        }
      />
      <Route
        path="/client"
        element={
          <ProtectedRoute requiredRole="client">
            <ClientDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/client/files"
        element={
          <ProtectedRoute requiredRole="client">
            <ClientFiles />
          </ProtectedRoute>
        }
      />
      <Route
        path="/client/support"
        element={
          <ProtectedRoute requiredRole="client">
            <ClientSupport />
          </ProtectedRoute>
        }
      />
      <Route
        path="/client/notifications"
        element={
          <ProtectedRoute requiredRole="client">
            <ClientNotifications />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <PWAInstallPrompt />
          <Toaster position="top-right" />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
