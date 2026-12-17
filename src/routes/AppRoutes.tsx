import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LandingPage } from '../pages/LandingPage';
import { AuthPage } from '../pages/AuthPage';
import { AdminOverview } from '../pages/admin/AdminOverview';
import { AdminExpos } from '../pages/admin/AdminExpos';
import { AdminExhibitors } from '../pages/admin/AdminExhibitors';
import { AdminBooths } from '../pages/admin/AdminBooths';
import { AdminSchedule } from '../pages/admin/AdminSchedule';
import { AdminAnalytics } from '../pages/admin/AdminAnalytics';
import { ExhibitorExpos } from '../pages/exhibitor/ExhibitorExpos';
import { ExhibitorBooths } from '../pages/exhibitor/ExhibitorBooths';
import { ExhibitorProfile } from '../pages/exhibitor/ExhibitorProfile';
import { AttendeeDiscover } from '../pages/attendee/AttendeeDiscover';
import { AttendeeRegistrations } from '../pages/attendee/AttendeeRegistrations';
import { AttendeeExhibitors } from '../pages/attendee/AttendeeExhibitors';
import { AttendeeSchedule } from '../pages/attendee/AttendeeSchedule';
import { MessagesPage } from '../pages/shared/MessagesPage';
import { FeedbackPage } from '../pages/shared/FeedbackPage';
import { ProfilePage } from '../pages/shared/ProfilePage';

function defaultHome(role: UserRole): string {
  if (role === 'admin' || role === 'organizer') return '/admin/overview';
  if (role === 'exhibitor') return '/exhibitor/expos';
  return '/attendee/discover';
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={defaultHome(user.role)} replace />;
  }
  return <DashboardLayout>{children}</DashboardLayout>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />

      {/* Admin & Organizer Routes */}
      <Route
        path="/admin/overview"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminOverview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/expos"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminExpos />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exhibitors"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminExhibitors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/booths"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminBooths />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/schedule"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminSchedule />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute allowedRoles={['admin', 'organizer']}>
            <AdminAnalytics />
          </ProtectedRoute>
        }
      />

      {/* Exhibitor Portal Routes */}
      <Route
        path="/exhibitor/expos"
        element={
          <ProtectedRoute allowedRoles={['exhibitor']}>
            <ExhibitorExpos />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exhibitor/booths"
        element={
          <ProtectedRoute allowedRoles={['exhibitor']}>
            <ExhibitorBooths />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exhibitor/profile"
        element={
          <ProtectedRoute allowedRoles={['exhibitor']}>
            <ExhibitorProfile />
          </ProtectedRoute>
        }
      />

      {/* Attendee Portal Routes */}
      <Route
        path="/attendee/discover"
        element={
          <ProtectedRoute allowedRoles={['attendee']}>
            <AttendeeDiscover />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendee/registrations"
        element={
          <ProtectedRoute allowedRoles={['attendee']}>
            <AttendeeRegistrations />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendee/exhibitors"
        element={
          <ProtectedRoute allowedRoles={['attendee']}>
            <AttendeeExhibitors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendee/schedule"
        element={
          <ProtectedRoute allowedRoles={['attendee', 'exhibitor']}>
            <AttendeeSchedule />
          </ProtectedRoute>
        }
      />

      {/* Shared Authenticated Routes */}
      <Route
        path="/messages"
        element={
          <ProtectedRoute>
            <MessagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <FeedbackPage />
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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
