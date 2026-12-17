import { Router } from 'express';
import { authenticate, authorize, authRateLimiter, optionalAuth } from '../middleware/auth.ts';
import { uploadMiddleware } from '../middleware/upload.ts';
import {
  forgotPassword,
  getMe,
  listDirectoryContacts,
  login,
  logout,
  register,
  resetPassword,
  updateMe,
} from '../controllers/authController.ts';
import {
  createExpo,
  deleteExpo,
  exportAnalyticsCsv,
  getAnalyticsOverview,
  getExpoById,
  listExpos,
  updateExpo,
  updateExpoStatus,
} from '../controllers/expoController.ts';
import {
  assignBooth,
  bookBoothAsExhibitor,
  createBooth,
  getMyExhibitorProfile,
  listApplications,
  listBooths,
  listExhibitors,
  removeExhibitor,
  reviewApplication,
  submitApplication,
  updateMyExhibitorProfile,
} from '../controllers/exhibitorController.ts';
import {
  cancelRegistration,
  createRegistration,
  createSession,
  deleteSession,
  listAllRegistrations,
  listMyBookmarks,
  listMyRegistrations,
  listSessions,
  toggleBookmark,
  updateSession,
} from '../controllers/attendeeController.ts';
import {
  handleFileUpload,
  listFeedback,
  listMessages,
  listNotifications,
  markAllNotificationsRead,
  markMessageRead,
  markNotificationRead,
  respondFeedback,
  sendMessage,
  submitFeedback,
} from '../controllers/commController.ts';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'EventSphere Management API' });
});

// Authentication & Profile
router.post('/auth/register', authRateLimiter, register);
router.post('/auth/login', authRateLimiter, login);
router.post('/auth/logout', logout);
router.post('/auth/forgot-password', authRateLimiter, forgotPassword);
router.post('/auth/reset-password', authRateLimiter, resetPassword);
router.get('/auth/me', authenticate, getMe);
router.patch('/auth/me', authenticate, updateMe);
router.get('/auth/contacts', authenticate, listDirectoryContacts);

// Expos
router.get('/expos', optionalAuth, listExpos);
router.get('/expos/:id', optionalAuth, getExpoById);
router.post('/expos', authenticate, authorize('admin', 'organizer'), createExpo);
router.put('/expos/:id', authenticate, authorize('admin', 'organizer'), updateExpo);
router.patch('/expos/:id/status', authenticate, authorize('admin', 'organizer'), updateExpoStatus);
router.delete('/expos/:id', authenticate, authorize('admin', 'organizer'), deleteExpo);

// Analytics & CSV Reports
router.get('/analytics/overview', authenticate, authorize('admin', 'organizer'), getAnalyticsOverview);
router.get('/analytics/export-csv', authenticate, authorize('admin', 'organizer'), exportAnalyticsCsv);

// Exhibitors & Applications
router.get('/exhibitors', optionalAuth, listExhibitors);
router.get('/exhibitors/me', authenticate, authorize('exhibitor'), getMyExhibitorProfile);
router.put('/exhibitors/me', authenticate, authorize('exhibitor'), updateMyExhibitorProfile);
router.delete('/exhibitors/:id', authenticate, authorize('admin', 'organizer'), removeExhibitor);

router.get('/applications', authenticate, authorize('admin', 'organizer', 'exhibitor'), listApplications);
router.post('/applications', authenticate, authorize('exhibitor'), submitApplication);
router.patch('/applications/:id/review', authenticate, authorize('admin', 'organizer'), reviewApplication);

// Booth Floor Plan & Bookings
router.get('/booths', optionalAuth, listBooths);
router.post('/booths', authenticate, authorize('admin', 'organizer'), createBooth);
router.patch('/booths/:id/assign', authenticate, authorize('admin', 'organizer'), assignBooth);
router.post('/booths/:id/book', authenticate, authorize('exhibitor'), bookBoothAsExhibitor);

// Sessions & Workshops
router.get('/sessions', optionalAuth, listSessions);
router.post('/sessions', authenticate, authorize('admin', 'organizer'), createSession);
router.put('/sessions/:id', authenticate, authorize('admin', 'organizer'), updateSession);
router.delete('/sessions/:id', authenticate, authorize('admin', 'organizer'), deleteSession);

// Registrations & Bookmarks
router.get('/registrations/me', authenticate, listMyRegistrations);
router.get('/registrations', authenticate, authorize('admin', 'organizer'), listAllRegistrations);
router.post('/registrations', authenticate, createRegistration);
router.patch('/registrations/:id/cancel', authenticate, cancelRegistration);

router.get('/bookmarks/me', authenticate, listMyBookmarks);
router.post('/bookmarks/toggle', authenticate, toggleBookmark);

// Messaging, Notifications, Feedback & Uploads
router.get('/messages', authenticate, listMessages);
router.post('/messages', authenticate, sendMessage);
router.patch('/messages/:id/read', authenticate, markMessageRead);

router.get('/notifications', authenticate, listNotifications);
router.patch('/notifications/read-all', authenticate, markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

router.get('/feedback', authenticate, listFeedback);
router.post('/feedback', authenticate, submitFeedback);
router.patch('/feedback/:id', authenticate, authorize('admin', 'organizer'), respondFeedback);

router.post('/upload', authenticate, uploadMiddleware.single('file'), handleFileUpload);

export default router;
