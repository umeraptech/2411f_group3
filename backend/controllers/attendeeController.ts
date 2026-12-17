import crypto from 'crypto';
import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { createNotification, notifyStaff } from '../utils/notifications.ts';
import {
  sanitizePositiveNumber,
  sanitizeString,
  stripDangerousKeys,
} from '../utils/security.ts';

export async function listSessions(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const expoId = sanitizeString(req.query.expoId, 60);
    const q = sanitizeString(req.query.q, 100).toLowerCase();
    const type = sanitizeString(req.query.type, 30);

    let sessions = await db.sessions.find(expoId ? { expoId } : {}, 'date', 1);
    if (type === 'workshop') {
      sessions = sessions.filter((s) => s.isWorkshop);
    } else if (type === 'keynote') {
      sessions = sessions.filter((s) => !s.isWorkshop);
    }
    if (q) {
      sessions = sessions.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.speakerName.toLowerCase().includes(q) ||
          s.topic.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q)
      );
    }

    const [expos, registrations, bookmarks] = await Promise.all([
      db.expos.find(),
      db.registrations.find({ status: 'confirmed', registrationType: 'workshop' }),
      req.user ? db.bookmarks.find({ userId: req.user.userId }) : Promise.resolve([]),
    ]);

    const expoMap = new Map(expos.map((e) => [e._id, e]));
    const bookmarkedIds = new Set(bookmarks.map((b) => b.sessionId));

    const enriched = sessions.map((s) => ({
      ...s,
      expoTitle: expoMap.get(s.expoId)?.title || 'Expo',
      registeredCount: registrations.filter((r) => r.sessionId === s._id).length,
      bookmarked: bookmarkedIds.has(s._id),
    }));

    res.json({ sessions: enriched });
  } catch (err) {
    console.error('listSessions error:', err);
    res.status(500).json({ error: 'Unable to load schedule sessions.' });
  }
}

export async function createSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const expoId = sanitizeString(body.expoId, 60);
    const title = sanitizeString(body.title, 180);
    const description = sanitizeString(body.description, 1500);
    const speakerName = sanitizeString(body.speakerName, 120);
    const speakerRole = sanitizeString(body.speakerRole, 120);
    const topic = sanitizeString(body.topic, 100);
    const date = sanitizeString(body.date, 30);
    const startTime = sanitizeString(body.startTime, 20);
    const endTime = sanitizeString(body.endTime, 20);
    const location = sanitizeString(body.location, 140);
    const isWorkshop = Boolean(body.isWorkshop);
    const capacity = Math.max(10, sanitizePositiveNumber(body.capacity, 120));

    if (!expoId || !title || !speakerName || !date || !startTime || !endTime || !location) {
      res.status(400).json({ error: 'All session schedule fields are required.' });
      return;
    }

    const expo = await db.expos.findById(expoId);
    if (!expo) {
      res.status(404).json({ error: 'Expo not found.' });
      return;
    }

    const session = await db.sessions.create({
      expoId,
      title,
      description: description || `${title} led by ${speakerName}.`,
      speakerName,
      speakerRole,
      topic: topic || 'General Track',
      date,
      startTime,
      endTime,
      location,
      isWorkshop,
      capacity,
    });

    // Notify attendees registered for this expo
    const regs = await db.registrations.find({ expoId, status: 'confirmed', registrationType: 'expo' });
    await Promise.all(
      regs.map((r) =>
        createNotification({
          userId: r.userId,
          title: 'New Session Added',
          message: `"${title}" with ${speakerName} was added to ${expo.title} (${date} at ${startTime}).`,
          category: 'schedule',
          link: '/attendee/schedule',
        })
      )
    );

    res.status(201).json({ session });
  } catch (err) {
    console.error('createSession error:', err);
    res.status(500).json({ error: 'Unable to create session.' });
  }
}

export async function updateSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const existing = await db.sessions.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }

    const body = stripDangerousKeys(req.body || {});
    const updated = await db.sessions.updateById(existing._id, {
      title: sanitizeString(body.title, 180) || existing.title,
      description: sanitizeString(body.description, 1500) || existing.description,
      speakerName: sanitizeString(body.speakerName, 120) || existing.speakerName,
      speakerRole: body.speakerRole !== undefined ? sanitizeString(body.speakerRole, 120) : existing.speakerRole,
      topic: sanitizeString(body.topic, 100) || existing.topic,
      date: sanitizeString(body.date, 30) || existing.date,
      startTime: sanitizeString(body.startTime, 20) || existing.startTime,
      endTime: sanitizeString(body.endTime, 20) || existing.endTime,
      location: sanitizeString(body.location, 140) || existing.location,
      isWorkshop: body.isWorkshop !== undefined ? Boolean(body.isWorkshop) : existing.isWorkshop,
      capacity: body.capacity ? Math.max(10, sanitizePositiveNumber(body.capacity, existing.capacity)) : existing.capacity,
    });

    // Notify bookmarked users about schedule change
    const bookmarks = await db.bookmarks.find({ sessionId: existing._id });
    if (updated) {
      await Promise.all(
        bookmarks.map((b) =>
          createNotification({
            userId: b.userId,
            title: 'Schedule Updated',
            message: `"${updated.title}" was updated: ${updated.date} · ${updated.startTime}–${updated.endTime} at ${updated.location}.`,
            category: 'schedule',
            link: '/attendee/schedule',
          })
        )
      );
    }

    res.json({ session: updated });
  } catch (err) {
    console.error('updateSession error:', err);
    res.status(500).json({ error: 'Unable to update session.' });
  }
}

export async function deleteSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const deleted = await db.sessions.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    await Promise.all([
      db.bookmarks.deleteMany({ sessionId: req.params.id }),
      db.registrations.deleteMany({ sessionId: req.params.id }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('deleteSession error:', err);
    res.status(500).json({ error: 'Unable to delete session.' });
  }
}

export async function listMyRegistrations(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const regs = await db.registrations.find({ userId: req.user.userId }, 'createdAt', -1);
    const [expos, sessions] = await Promise.all([db.expos.find(), db.sessions.find()]);
    const expoMap = new Map(expos.map((e) => [e._id, e]));
    const sessionMap = new Map(sessions.map((s) => [s._id, s]));

    const enriched = regs.map((r) => ({
      ...r,
      expo: expoMap.get(r.expoId) || null,
      session: r.sessionId ? sessionMap.get(r.sessionId) || null : null,
    }));

    res.json({ registrations: enriched });
  } catch (err) {
    console.error('listMyRegistrations error:', err);
    res.status(500).json({ error: 'Unable to load registrations.' });
  }
}

export async function listAllRegistrations(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [regs, users, expos, sessions] = await Promise.all([
      db.registrations.find({}, 'createdAt', -1),
      db.users.find(),
      db.expos.find(),
      db.sessions.find(),
    ]);
    const userMap = new Map(users.map((u) => [u._id, u]));
    const expoMap = new Map(expos.map((e) => [e._id, e]));
    const sessionMap = new Map(sessions.map((s) => [s._id, s]));

    const enriched = regs.map((r) => ({
      ...r,
      userName: userMap.get(r.userId)?.fullName || 'Delegate',
      userEmail: userMap.get(r.userId)?.email || '',
      expoTitle: expoMap.get(r.expoId)?.title || 'Expo',
      sessionTitle: r.sessionId ? sessionMap.get(r.sessionId)?.title || '' : '',
    }));

    res.json({ registrations: enriched });
  } catch (err) {
    console.error('listAllRegistrations error:', err);
    res.status(500).json({ error: 'Unable to load registrations.' });
  }
}

export async function createRegistration(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const expoId = sanitizeString(body.expoId, 60);
    const sessionId = sanitizeString(body.sessionId, 60) || null;
    const registrationType: 'expo' | 'workshop' = sessionId ? 'workshop' : 'expo';

    if (!expoId) {
      res.status(400).json({ error: 'Expo ID is required.' });
      return;
    }
    const expo = await db.expos.findById(expoId);
    if (!expo || (expo.status !== 'published' && expo.status !== 'ongoing')) {
      res.status(400).json({ error: 'This expo is not currently open for registration.' });
      return;
    }

    if (registrationType === 'expo') {
      const existing = await db.registrations.findOne({
        expoId,
        userId: req.user.userId,
        registrationType: 'expo',
        status: 'confirmed',
      });
      if (existing) {
        res.status(409).json({ error: 'You are already registered for this expo.' });
        return;
      }
      const currentCount = await db.registrations.count({
        expoId,
        registrationType: 'expo',
        status: 'confirmed',
      });
      if (currentCount >= expo.maxAttendees) {
        res.status(400).json({ error: 'Maximum attendee capacity reached for this expo.' });
        return;
      }
    } else if (sessionId) {
      const session = await db.sessions.findById(sessionId);
      if (!session || session.expoId !== expoId) {
        res.status(404).json({ error: 'Workshop/session not found for this expo.' });
        return;
      }
      const existingWs = await db.registrations.findOne({
        sessionId,
        userId: req.user.userId,
        status: 'confirmed',
      });
      if (existingWs) {
        res.status(409).json({ error: 'You are already registered for this session.' });
        return;
      }
      const wsCount = await db.registrations.count({ sessionId, status: 'confirmed' });
      if (wsCount >= session.capacity) {
        res.status(400).json({ error: 'Workshop capacity is full.' });
        return;
      }
    }

    const attendee = await db.attendees.findOne({ userId: req.user.userId });
    const ticketCode = `ES-${registrationType === 'workshop' ? 'WS' : 'EX'}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const registration = await db.registrations.create({
      expoId,
      userId: req.user.userId,
      attendeeId: attendee?._id || null,
      sessionId,
      registrationType,
      ticketCode,
      status: 'confirmed',
    });

    await createNotification({
      userId: req.user.userId,
      title: registrationType === 'workshop' ? 'Workshop Seat Confirmed' : 'Expo Registration Confirmed',
      message: `Ticket ${ticketCode} is confirmed for ${expo.title}.`,
      category: 'registration',
      link: '/attendee/registrations',
    });

    await notifyStaff({
      title: 'New Attendee Registration',
      message: `${req.user.fullName} registered for ${expo.title} (${ticketCode}).`,
      category: 'registration',
      link: '/admin/overview',
    });

    res.status(201).json({ registration });
  } catch (err) {
    console.error('createRegistration error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
}

export async function cancelRegistration(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const reg = await db.registrations.findById(req.params.id);
    if (!reg) {
      res.status(404).json({ error: 'Registration not found.' });
      return;
    }
    const isStaff = req.user.role === 'admin' || req.user.role === 'organizer';
    if (reg.userId !== req.user.userId && !isStaff) {
      res.status(403).json({ error: 'You cannot cancel another user’s registration.' });
      return;
    }

    const updated = await db.registrations.updateById(reg._id, { status: 'cancelled' });
    res.json({ registration: updated });
  } catch (err) {
    console.error('cancelRegistration error:', err);
    res.status(500).json({ error: 'Unable to cancel registration.' });
  }
}

export async function listMyBookmarks(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const bookmarks = await db.bookmarks.find({ userId: req.user.userId });
    const [sessions, expos] = await Promise.all([db.sessions.find(), db.expos.find()]);
    const sessionMap = new Map(sessions.map((s) => [s._id, s]));
    const expoMap = new Map(expos.map((e) => [e._id, e]));

    const items = bookmarks
      .map((b) => {
        const s = sessionMap.get(b.sessionId);
        if (!s) return null;
        return {
          ...b,
          session: s,
          expoTitle: expoMap.get(b.expoId)?.title || 'Expo',
        };
      })
      .filter(Boolean);

    res.json({ bookmarks: items });
  } catch (err) {
    console.error('listMyBookmarks error:', err);
    res.status(500).json({ error: 'Unable to load bookmarks.' });
  }
}

export async function toggleBookmark(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const sessionId = sanitizeString(body.sessionId, 60);
    if (!sessionId) {
      res.status(400).json({ error: 'Session ID is required.' });
      return;
    }

    const session = await db.sessions.findById(sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }

    const existing = await db.bookmarks.findOne({ userId: req.user.userId, sessionId });
    if (existing) {
      await db.bookmarks.deleteById(existing._id);
      res.json({ bookmarked: false });
      return;
    }

    await db.bookmarks.create({
      userId: req.user.userId,
      sessionId,
      expoId: session.expoId,
    });

    await createNotification({
      userId: req.user.userId,
      title: 'Session Reminder Active',
      message: `Bookmarked "${session.title}" (${session.date} at ${session.startTime} · ${session.location}).`,
      category: 'schedule',
      link: '/attendee/schedule',
    });

    res.json({ bookmarked: true });
  } catch (err) {
    console.error('toggleBookmark error:', err);
    res.status(500).json({ error: 'Unable to update bookmark.' });
  }
}
