import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { ExpoStatus } from '../models/schemas.ts';
import {
  isSafeUrl,
  sanitizePositiveNumber,
  sanitizeString,
  stripDangerousKeys,
} from '../utils/security.ts';

const VALID_STATUSES: ExpoStatus[] = ['draft', 'published', 'ongoing', 'completed', 'cancelled'];

const DEFAULT_BANNERS = [
  '/src/assets/images/expo_tech_summit_1797241625885.jpg',
  '/src/assets/images/expo_green_energy_1797241626940.jpg',
  '/src/assets/images/expo_healthcare_medtech_1797241627789.jpg',
  '/src/assets/images/expo_fintech_global_1797241625855.jpg',
];

export async function listExpos(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const q = sanitizeString(req.query.q, 100).toLowerCase();
    const category = sanitizeString(req.query.category, 80);
    const location = sanitizeString(req.query.location, 80).toLowerCase();
    const status = sanitizeString(req.query.status, 30);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'organizer');
    let expos = await db.expos.find({}, 'startDate', 1);

    if (!isStaff) {
      expos = expos.filter((e) => e.status === 'published' || e.status === 'ongoing' || e.status === 'completed');
    } else if (status && status !== 'all') {
      expos = expos.filter((e) => e.status === status);
    }

    if (category && category !== 'all') {
      expos = expos.filter((e) => e.category.toLowerCase() === category.toLowerCase());
    }
    if (location && location !== 'all') {
      expos = expos.filter((e) => e.location.toLowerCase().includes(location));
    }
    if (q) {
      expos = expos.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.theme.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q)
      );
    }

    const total = expos.length;
    const paged = expos.slice((page - 1) * limit, page * limit);

    const [booths, registrations, sessions] = await Promise.all([
      db.booths.find(),
      db.registrations.find({ status: 'confirmed', registrationType: 'expo' }),
      db.sessions.find(),
    ]);

    const enriched = paged.map((expo) => {
      const expoBooths = booths.filter((b) => b.expoId === expo._id);
      const expoRegs = registrations.filter((r) => r.expoId === expo._id);
      const expoSessions = sessions.filter((s) => s.expoId === expo._id);
      return {
        ...expo,
        stats: {
          totalBooths: expoBooths.length,
          availableBooths: expoBooths.filter((b) => b.status === 'available').length,
          bookedBooths: expoBooths.filter((b) => b.status === 'booked').length,
          registeredAttendees: expoRegs.length,
          sessionCount: expoSessions.length,
        },
      };
    });

    res.json({ expos: enriched, total, page, limit });
  } catch (err) {
    console.error('listExpos error:', err);
    res.status(500).json({ error: 'Unable to load expos.' });
  }
}

export async function getExpoById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const expo = await db.expos.findById(req.params.id);
    if (!expo) {
      res.status(404).json({ error: 'Expo not found.' });
      return;
    }

    const [booths, sessions, registrations] = await Promise.all([
      db.booths.find({ expoId: expo._id }, 'boothNumber', 1),
      db.sessions.find({ expoId: expo._id }, 'date', 1),
      db.registrations.find({ expoId: expo._id, status: 'confirmed' }),
    ]);

    res.json({
      expo,
      booths,
      sessions,
      attendeeCount: registrations.filter((r) => r.registrationType === 'expo').length,
    });
  } catch (err) {
    console.error('getExpoById error:', err);
    res.status(500).json({ error: 'Unable to load expo details.' });
  }
}

export async function createExpo(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const title = sanitizeString(body.title, 180);
    const description = sanitizeString(body.description, 2000);
    const theme = sanitizeString(body.theme, 180);
    const category = sanitizeString(body.category, 80) || 'Technology & AI';
    const startDate = sanitizeString(body.startDate, 30);
    const endDate = sanitizeString(body.endDate, 30);
    const location = sanitizeString(body.location, 140);
    const venue = sanitizeString(body.venue, 160);
    const bannerUrl = sanitizeString(body.bannerUrl, 400) || DEFAULT_BANNERS[0];
    const registrationDeadline = sanitizeString(body.registrationDeadline, 30) || startDate;
    const maxAttendees = Math.max(10, sanitizePositiveNumber(body.maxAttendees, 1000));
    const status = VALID_STATUSES.includes(body.status) ? (body.status as ExpoStatus) : 'draft';

    if (!title || !description || !theme || !startDate || !endDate || !location || !venue) {
      res.status(400).json({ error: 'All required expo fields must be completed.' });
      return;
    }
    if (!isSafeUrl(bannerUrl)) {
      res.status(400).json({ error: 'Invalid banner image URL.' });
      return;
    }

    const expo = await db.expos.create({
      title,
      description,
      theme,
      category,
      startDate,
      endDate,
      location,
      venue,
      bannerUrl,
      registrationDeadline,
      maxAttendees,
      status,
      createdBy: req.user.userId,
    });

    // Generate default 12-booth floor plan grid (3x4) for every new expo
    const prefix = title.replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase() || 'E';
    const specs = [
      { size: '6x6m Island', category: 'Enterprise', price: 5800 },
      { size: '6x3m Corner', category: 'Premium', price: 3600 },
      { size: '3x3m Standard', category: 'Standard', price: 1850 },
    ];
    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 4; c++) {
        const spec = specs[(r - 1) % specs.length];
        await db.booths.create({
          expoId: expo._id,
          boothNumber: `${prefix}-${r}0${c}`,
          size: spec.size,
          category: spec.category,
          price: spec.price,
          status: 'available',
          row: r,
          col: c,
          assignedExhibitorId: null,
          assignedCompanyName: null,
        });
      }
    }

    res.status(201).json({ expo });
  } catch (err) {
    console.error('createExpo error:', err);
    res.status(500).json({ error: 'Unable to create expo.' });
  }
}

export async function updateExpo(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const existing = await db.expos.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Expo not found.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const bannerUrl = body.bannerUrl !== undefined ? sanitizeString(body.bannerUrl, 400) : existing.bannerUrl;
    if (!isSafeUrl(bannerUrl)) {
      res.status(400).json({ error: 'Invalid banner image URL.' });
      return;
    }

    const updated = await db.expos.updateById(existing._id, {
      title: sanitizeString(body.title, 180) || existing.title,
      description: sanitizeString(body.description, 2000) || existing.description,
      theme: sanitizeString(body.theme, 180) || existing.theme,
      category: sanitizeString(body.category, 80) || existing.category,
      startDate: sanitizeString(body.startDate, 30) || existing.startDate,
      endDate: sanitizeString(body.endDate, 30) || existing.endDate,
      location: sanitizeString(body.location, 140) || existing.location,
      venue: sanitizeString(body.venue, 160) || existing.venue,
      bannerUrl,
      registrationDeadline: sanitizeString(body.registrationDeadline, 30) || existing.registrationDeadline,
      maxAttendees: body.maxAttendees ? Math.max(10, sanitizePositiveNumber(body.maxAttendees, existing.maxAttendees)) : existing.maxAttendees,
      status: VALID_STATUSES.includes(body.status) ? body.status : existing.status,
    });

    res.json({ expo: updated });
  } catch (err) {
    console.error('updateExpo error:', err);
    res.status(500).json({ error: 'Unable to update expo.' });
  }
}

export async function updateExpoStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const status = body.status as ExpoStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid expo status.' });
      return;
    }
    const updated = await db.expos.updateById(req.params.id, { status });
    if (!updated) {
      res.status(404).json({ error: 'Expo not found.' });
      return;
    }
    res.json({ expo: updated });
  } catch (err) {
    console.error('updateExpoStatus error:', err);
    res.status(500).json({ error: 'Unable to update expo status.' });
  }
}

export async function deleteExpo(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const deleted = await db.expos.deleteById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Expo not found.' });
      return;
    }
    await Promise.all([
      db.booths.deleteMany({ expoId: req.params.id }),
      db.sessions.deleteMany({ expoId: req.params.id }),
      db.applications.deleteMany({ expoId: req.params.id }),
      db.registrations.deleteMany({ expoId: req.params.id }),
      db.bookmarks.deleteMany({ expoId: req.params.id }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('deleteExpo error:', err);
    res.status(500).json({ error: 'Unable to delete expo.' });
  }
}

export async function getAnalyticsOverview(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [expos, exhibitors, attendees, booths, applications, registrations, sessions, bookmarks, users] =
      await Promise.all([
        db.expos.find(),
        db.exhibitors.find(),
        db.attendees.find(),
        db.booths.find(),
        db.applications.find({}, 'createdAt', -1),
        db.registrations.find({}, 'createdAt', -1),
        db.sessions.find(),
        db.bookmarks.find(),
        db.users.find(),
      ]);

    const activeRegs = registrations.filter((r) => r.status === 'confirmed');
    const bookedBooths = booths.filter((b) => b.status === 'booked').length;
    const reservedBooths = booths.filter((b) => b.status === 'reserved').length;
    const availableBooths = booths.filter((b) => b.status === 'available').length;
    const pendingApplications = applications.filter((a) => a.status === 'pending').length;
    const upcomingEvents = expos.filter((e) => e.status === 'published' || e.status === 'ongoing').length;

    const expoPerformance = expos.map((expo) => {
      const eBooths = booths.filter((b) => b.expoId === expo._id);
      const eBooked = eBooths.filter((b) => b.status === 'booked').length;
      const eRegs = activeRegs.filter((r) => r.expoId === expo._id).length;
      const eApps = applications.filter((a) => a.expoId === expo._id).length;
      return {
        expoId: expo._id,
        name: expo.title.length > 26 ? `${expo.title.slice(0, 26)}…` : expo.title,
        fullName: expo.title,
        registrations: eRegs,
        bookedBooths: eBooked,
        totalBooths: eBooths.length,
        applications: eApps,
        occupancyPct: eBooths.length ? Math.round((eBooked / eBooths.length) * 100) : 0,
      };
    });

    // Build registration trend series grouped by date + baseline monthly momentum
    const trendMap = new Map<string, { label: string; attendees: number; exhibitors: number }>();
    for (const r of activeRegs) {
      const label = r.createdAt.slice(0, 10);
      const cur = trendMap.get(label) || { label, attendees: 0, exhibitors: 0 };
      cur.attendees += 1;
      trendMap.set(label, cur);
    }
    for (const a of applications) {
      const label = a.createdAt.slice(0, 10);
      const cur = trendMap.get(label) || { label, attendees: 0, exhibitors: 0 };
      cur.exhibitors += 1;
      trendMap.set(label, cur);
    }
    const registrationTrends = Array.from(trendMap.values()).sort((a, b) => a.label.localeCompare(b.label));

    const popularSessions = sessions
      .map((s) => {
        const regCount = activeRegs.filter((r) => r.sessionId === s._id).length;
        const bookmarkCount = bookmarks.filter((bm) => bm.sessionId === s._id).length;
        return {
          _id: s._id,
          title: s.title,
          speakerName: s.speakerName,
          isWorkshop: s.isWorkshop,
          registrations: regCount,
          bookmarks: bookmarkCount,
          engagement: regCount + bookmarkCount,
        };
      })
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 6);

    const userMap = new Map(users.map((u) => [u._id, u]));
    const expoMap = new Map(expos.map((e) => [e._id, e]));

    const recentRegistrations = registrations.slice(0, 6).map((r) => ({
      _id: r._id,
      ticketCode: r.ticketCode,
      registrationType: r.registrationType,
      status: r.status,
      userName: userMap.get(r.userId)?.fullName || 'Delegate',
      userEmail: userMap.get(r.userId)?.email || '',
      expoTitle: expoMap.get(r.expoId)?.title || 'Expo Event',
      createdAt: r.createdAt,
    }));

    const recentActivities = [
      ...applications.slice(0, 4).map((a) => ({
        id: `app-${a._id}`,
        summary: `${a.companyName} exhibitor application (${a.status})`,
        category: 'Exhibitor',
        timestamp: a.updatedAt,
      })),
      ...registrations.slice(0, 4).map((r) => ({
        id: `reg-${r._id}`,
        summary: `${userMap.get(r.userId)?.fullName || 'Attendee'} registered (${r.ticketCode})`,
        category: 'Registration',
        timestamp: r.createdAt,
      })),
    ]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 6);

    res.json({
      kpis: {
        totalExpos: expos.length,
        totalExhibitors: exhibitors.length,
        totalAttendees: attendees.length,
        totalBooths: booths.length,
        bookedBooths,
        reservedBooths,
        availableBooths,
        pendingApplications,
        upcomingEvents,
        totalRegistrations: activeRegs.length,
        boothOccupancyPct: booths.length ? Math.round(((bookedBooths + reservedBooths) / booths.length) * 100) : 0,
      },
      expoPerformance,
      registrationTrends,
      popularSessions,
      recentRegistrations,
      upcomingExpos: expos.filter((e) => e.status === 'published' || e.status === 'ongoing').slice(0, 5),
      recentActivities,
    });
  } catch (err) {
    console.error('getAnalyticsOverview error:', err);
    res.status(500).json({ error: 'Unable to compute analytics.' });
  }
}

export async function exportAnalyticsCsv(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [expos, booths, applications, registrations] = await Promise.all([
      db.expos.find(),
      db.booths.find(),
      db.applications.find(),
      db.registrations.find({ status: 'confirmed' }),
    ]);

    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Expo Title',
      'Category',
      'Location',
      'Start Date',
      'End Date',
      'Status',
      'Max Attendees',
      'Confirmed Registrations',
      'Total Booths',
      'Booked Booths',
      'Reserved Booths',
      'Available Booths',
      'Exhibitor Applications',
    ];

    const rows = expos.map((e) => {
      const eBooths = booths.filter((b) => b.expoId === e._id);
      const eRegs = registrations.filter((r) => r.expoId === e._id).length;
      const eApps = applications.filter((a) => a.expoId === e._id).length;
      return [
        e.title,
        e.category,
        e.location,
        e.startDate,
        e.endDate,
        e.status,
        e.maxAttendees,
        eRegs,
        eBooths.length,
        eBooths.filter((b) => b.status === 'booked').length,
        eBooths.filter((b) => b.status === 'reserved').length,
        eBooths.filter((b) => b.status === 'available').length,
        eApps,
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="eventsphere-expo-report.csv"');
    res.send(csvContent);
  } catch (err) {
    console.error('exportAnalyticsCsv error:', err);
    res.status(500).json({ error: 'Unable to export CSV report.' });
  }
}
