import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { FeedbackStatus } from '../models/schemas.ts';
import { createNotification, notifyStaff } from '../utils/notifications.ts';
import { sanitizePositiveNumber, sanitizeString, stripDangerousKeys } from '../utils/security.ts';

export async function listMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const userId = req.user.userId;
    const all = await db.messages.find({}, 'createdAt', -1);
    const mine = all.filter((m) => m.senderId === userId || m.recipientId === userId);
    res.json({ messages: mine });
  } catch (err) {
    console.error('listMessages error:', err);
    res.status(500).json({ error: 'Unable to load messages.' });
  }
}

export async function sendMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const recipientId = sanitizeString(body.recipientId, 60);
    const subject = sanitizeString(body.subject, 160);
    const messageBody = sanitizeString(body.body, 2000);
    const expoId = sanitizeString(body.expoId, 60) || null;
    const type = ['inquiry', 'appointment', 'direct'].includes(body.type) ? body.type : 'direct';
    const requestedDate = sanitizeString(body.requestedDate, 60) || null;

    if (!recipientId || !subject || !messageBody) {
      res.status(400).json({ error: 'Recipient, subject, and message body are required.' });
      return;
    }

    const recipient = await db.users.findById(recipientId);
    if (!recipient) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }

    const msg = await db.messages.create({
      senderId: req.user.userId,
      senderName: req.user.fullName,
      senderRole: req.user.role,
      recipientId: recipient._id,
      recipientName: recipient.fullName,
      recipientRole: recipient.role,
      expoId,
      subject,
      body: messageBody,
      type,
      requestedDate,
      read: false,
    });

    await createNotification({
      userId: recipient._id,
      title: type === 'appointment' ? 'New Appointment Request' : `Message from ${req.user.fullName}`,
      message: `${subject}${requestedDate ? ` (${requestedDate})` : ''}`,
      category: 'message',
      link: '/messages',
    });

    res.status(201).json({ message: msg });
  } catch (err) {
    console.error('sendMessage error:', err);
    res.status(500).json({ error: 'Unable to send message.' });
  }
}

export async function markMessageRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const msg = await db.messages.findById(req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    if (msg.recipientId !== req.user.userId) {
      res.status(403).json({ error: 'Not authorized.' });
      return;
    }
    const updated = await db.messages.updateById(msg._id, { read: true });
    res.json({ message: updated });
  } catch (err) {
    console.error('markMessageRead error:', err);
    res.status(500).json({ error: 'Unable to update message status.' });
  }
}

export async function listNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const notifications = await db.notifications.find({ userId: req.user.userId }, 'createdAt', -1);
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('listNotifications error:', err);
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const notif = await db.notifications.findById(req.params.id);
    if (!notif || notif.userId !== req.user.userId) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    const updated = await db.notifications.updateById(notif._id, { read: true });
    res.json({ notification: updated });
  } catch (err) {
    console.error('markNotificationRead error:', err);
    res.status(500).json({ error: 'Unable to update notification.' });
  }
}

export async function markAllNotificationsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const notifications = await db.notifications.find({ userId: req.user.userId, read: false });
    await Promise.all(notifications.map((n) => db.notifications.updateById(n._id, { read: true })));
    res.json({ ok: true });
  } catch (err) {
    console.error('markAllNotificationsRead error:', err);
    res.status(500).json({ error: 'Unable to mark notifications read.' });
  }
}

export async function listFeedback(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const isStaff = req.user.role === 'admin' || req.user.role === 'organizer';
    const items = await db.feedback.find(isStaff ? {} : { userId: req.user.userId }, 'createdAt', -1);
    res.json({ feedback: items });
  } catch (err) {
    console.error('listFeedback error:', err);
    res.status(500).json({ error: 'Unable to load feedback.' });
  }
}

export async function submitFeedback(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const subject = sanitizeString(body.subject, 160);
    const message = sanitizeString(body.message, 2000);
    const category = ['feedback', 'bug', 'support'].includes(body.category) ? body.category : 'feedback';
    const rating = Math.min(5, Math.max(1, sanitizePositiveNumber(body.rating, 5)));
    const expoId = sanitizeString(body.expoId, 60) || null;

    if (!subject || !message) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }

    const item = await db.feedback.create({
      userId: req.user.userId,
      userName: req.user.fullName,
      userRole: req.user.role,
      expoId,
      subject,
      category,
      rating,
      message,
      adminResponse: null,
      status: 'open',
    });

    await notifyStaff({
      title: `New ${category === 'support' ? 'Support Request' : 'Feedback'}`,
      message: `${req.user.fullName} submitted: "${subject}"`,
      category: 'feedback',
      link: '/feedback',
    });

    res.status(201).json({ feedback: item });
  } catch (err) {
    console.error('submitFeedback error:', err);
    res.status(500).json({ error: 'Unable to submit feedback.' });
  }
}

export async function respondFeedback(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const existing = await db.feedback.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const adminResponse = body.adminResponse !== undefined ? sanitizeString(body.adminResponse, 1500) : existing.adminResponse;
    const status: FeedbackStatus = ['open', 'in_progress', 'resolved'].includes(body.status)
      ? body.status
      : existing.status;

    const updated = await db.feedback.updateById(existing._id, {
      adminResponse,
      status,
    });

    await createNotification({
      userId: existing.userId,
      title: 'Support Request Updated',
      message: `Your submission "${existing.subject}" is now marked ${status.replace('_', ' ')}.`,
      category: 'feedback',
      link: '/feedback',
    });

    res.json({ feedback: updated });
  } catch (err) {
    console.error('respondFeedback error:', err);
    res.status(500).json({ error: 'Unable to update feedback entry.' });
  }
}

export async function handleFileUpload(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'No valid file uploaded.' });
    return;
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    name: req.file.originalname,
  });
}
