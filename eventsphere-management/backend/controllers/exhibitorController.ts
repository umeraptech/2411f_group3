import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApplicationStatus, BoothStatus } from '../models/schemas.ts';
import { createNotification, notifyStaff } from '../utils/notifications.ts';
import {
  isSafeUrl,
  sanitizePositiveNumber,
  sanitizeString,
  stripDangerousKeys,
} from '../utils/security.ts';

export async function listExhibitors(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const q = sanitizeString(req.query.q, 100).toLowerCase();
    const industry = sanitizeString(req.query.industry, 80);

    let exhibitors = await db.exhibitors.find({}, 'companyName', 1);
    if (industry && industry !== 'all') {
      exhibitors = exhibitors.filter((e) => e.industryCategory.toLowerCase() === industry.toLowerCase());
    }
    if (q) {
      exhibitors = exhibitors.filter(
        (e) =>
          e.companyName.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.industryCategory.toLowerCase().includes(q) ||
          e.productsServices.some((p) => p.toLowerCase().includes(q))
      );
    }

    const [booths, expos] = await Promise.all([db.booths.find(), db.expos.find()]);
    const expoMap = new Map(expos.map((ex) => [ex._id, ex]));

    const enriched = exhibitors.map((exh) => {
      const assignedBooths = booths
        .filter((b) => b.assignedExhibitorId === exh._id)
        .map((b) => ({
          _id: b._id,
          boothNumber: b.boothNumber,
          size: b.size,
          status: b.status,
          expoId: b.expoId,
          expoTitle: expoMap.get(b.expoId)?.title || 'Expo',
          expoLocation: expoMap.get(b.expoId)?.location || '',
        }));
      return { ...exh, assignedBooths };
    });

    res.json({ exhibitors: enriched });
  } catch (err) {
    console.error('listExhibitors error:', err);
    res.status(500).json({ error: 'Unable to load exhibitors.' });
  }
}

export async function getMyExhibitorProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    let profile = await db.exhibitors.findOne({ userId: req.user.userId });
    if (!profile) {
      const user = await db.users.findById(req.user.userId);
      profile = await db.exhibitors.create({
        userId: req.user.userId,
        companyName: user?.companyName || `${req.user.fullName} Enterprises`,
        companyEmail: req.user.email,
        contactNumber: user?.phone || '',
        companyAddress: 'Address pending update',
        industryCategory: 'Technology & AI',
        productsServices: [],
        description: '',
        logoUrl: '',
        documents: [],
        verified: false,
      });
    }
    const assignedBooths = await db.booths.find({ assignedExhibitorId: profile._id });
    res.json({ profile, assignedBooths });
  } catch (err) {
    console.error('getMyExhibitorProfile error:', err);
    res.status(500).json({ error: 'Unable to load exhibitor profile.' });
  }
}

export async function updateMyExhibitorProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const existing = await db.exhibitors.findOne({ userId: req.user.userId });
    if (!existing) {
      res.status(404).json({ error: 'Exhibitor profile not found.' });
      return;
    }

    const body = stripDangerousKeys(req.body || {});
    const logoUrl = body.logoUrl !== undefined ? sanitizeString(body.logoUrl, 400) : existing.logoUrl;
    if (!isSafeUrl(logoUrl)) {
      res.status(400).json({ error: 'Invalid logo URL.' });
      return;
    }

    const productsServices = Array.isArray(body.productsServices)
      ? body.productsServices.map((p: unknown) => sanitizeString(p, 120)).filter(Boolean)
      : existing.productsServices;

    const documents = Array.isArray(body.documents)
      ? body.documents
          .filter((d: any) => d && typeof d.name === 'string' && isSafeUrl(d.url))
          .map((d: any) => ({ name: sanitizeString(d.name, 140), url: sanitizeString(d.url, 400) }))
      : existing.documents;

    const updated = await db.exhibitors.updateById(existing._id, {
      companyName: sanitizeString(body.companyName, 160) || existing.companyName,
      companyEmail: sanitizeString(body.companyEmail, 160) || existing.companyEmail,
      contactNumber: sanitizeString(body.contactNumber, 40) || existing.contactNumber,
      companyAddress: sanitizeString(body.companyAddress, 300) || existing.companyAddress,
      industryCategory: sanitizeString(body.industryCategory, 100) || existing.industryCategory,
      description: sanitizeString(body.description, 2000) ?? existing.description,
      productsServices,
      logoUrl,
      documents,
    });

    // Keep assigned booth company name synced
    if (updated) {
      const myBooths = await db.booths.find({ assignedExhibitorId: updated._id });
      await Promise.all(
        myBooths.map((b) => db.booths.updateById(b._id, { assignedCompanyName: updated.companyName }))
      );
    }

    res.json({ profile: updated });
  } catch (err) {
    console.error('updateMyExhibitorProfile error:', err);
    res.status(500).json({ error: 'Unable to update exhibitor profile.' });
  }
}

export async function removeExhibitor(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const exhibitor = await db.exhibitors.findById(req.params.id);
    if (!exhibitor) {
      res.status(404).json({ error: 'Exhibitor not found.' });
      return;
    }

    const booths = await db.booths.find({ assignedExhibitorId: exhibitor._id });
    await Promise.all(
      booths.map((b) =>
        db.booths.updateById(b._id, {
          status: 'available',
          assignedExhibitorId: null,
          assignedCompanyName: null,
        })
      )
    );
    await db.applications.deleteMany({ exhibitorId: exhibitor._id });
    await db.exhibitors.deleteById(exhibitor._id);
    res.json({ ok: true });
  } catch (err) {
    console.error('removeExhibitor error:', err);
    res.status(500).json({ error: 'Unable to remove exhibitor.' });
  }
}

export async function listApplications(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const statusFilter = sanitizeString(req.query.status, 30);
    const q = sanitizeString(req.query.q, 100).toLowerCase();

    let apps = await db.applications.find({}, 'createdAt', -1);
    if (req.user.role === 'exhibitor') {
      apps = apps.filter((a) => a.userId === req.user?.userId);
    }
    if (statusFilter && statusFilter !== 'all') {
      apps = apps.filter((a) => a.status === statusFilter);
    }
    if (q) {
      apps = apps.filter(
        (a) =>
          a.companyName.toLowerCase().includes(q) ||
          a.productsShowcase.toLowerCase().includes(q)
      );
    }

    const [expos, booths, exhibitors] = await Promise.all([
      db.expos.find(),
      db.booths.find(),
      db.exhibitors.find(),
    ]);
    const expoMap = new Map(expos.map((e) => [e._id, e]));
    const boothMap = new Map(booths.map((b) => [b._id, b]));
    const exhMap = new Map(exhibitors.map((e) => [e._id, e]));

    const enriched = apps.map((a) => {
      const assignedBooth = booths.find(
        (b) => b.expoId === a.expoId && b.assignedExhibitorId === a.exhibitorId
      );
      return {
        ...a,
        expoTitle: expoMap.get(a.expoId)?.title || 'Expo Event',
        expoDate: expoMap.get(a.expoId)?.startDate || '',
        expoLocation: expoMap.get(a.expoId)?.location || '',
        preferredBoothNumber: a.preferredBoothId ? boothMap.get(a.preferredBoothId)?.boothNumber : null,
        assignedBoothNumber: assignedBooth?.boothNumber || null,
        assignedBoothId: assignedBooth?._id || null,
        exhibitorIndustry: exhMap.get(a.exhibitorId)?.industryCategory || '',
      };
    });

    res.json({ applications: enriched });
  } catch (err) {
    console.error('listApplications error:', err);
    res.status(500).json({ error: 'Unable to load applications.' });
  }
}

export async function submitApplication(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const expoId = sanitizeString(body.expoId, 60);
    const preferredBoothId = sanitizeString(body.preferredBoothId, 60) || null;
    const productsShowcase = sanitizeString(body.productsShowcase, 500);
    const notes = sanitizeString(body.notes, 800);

    if (!expoId || !productsShowcase) {
      res.status(400).json({ error: 'Expo selection and products showcase summary are required.' });
      return;
    }

    const expo = await db.expos.findById(expoId);
    if (!expo) {
      res.status(404).json({ error: 'Selected expo does not exist.' });
      return;
    }

    const exhibitor = await db.exhibitors.findOne({ userId: req.user.userId });
    if (!exhibitor) {
      res.status(404).json({ error: 'Please complete your exhibitor profile first.' });
      return;
    }

    const duplicate = await db.applications.findOne({
      expoId,
      exhibitorId: exhibitor._id,
      status: { $ne: 'rejected' },
    });
    if (duplicate) {
      res.status(409).json({ error: 'You already have an active application for this expo.' });
      return;
    }

    if (preferredBoothId) {
      const booth = await db.booths.findById(preferredBoothId);
      if (!booth || booth.expoId !== expoId) {
        res.status(400).json({ error: 'Invalid booth selection for this expo.' });
        return;
      }
      if (booth.status !== 'available') {
        res.status(409).json({ error: `Booth ${booth.boothNumber} is no longer available.` });
        return;
      }
      await db.booths.updateById(booth._id, {
        status: 'reserved',
        assignedExhibitorId: exhibitor._id,
        assignedCompanyName: exhibitor.companyName,
      });
    }

    const application = await db.applications.create({
      expoId,
      exhibitorId: exhibitor._id,
      userId: req.user.userId,
      companyName: exhibitor.companyName,
      preferredBoothId,
      productsShowcase,
      notes,
      status: 'pending',
      reviewedBy: null,
      reviewNotes: null,
    });

    await notifyStaff({
      title: 'New Exhibitor Application',
      message: `${exhibitor.companyName} applied to exhibit at ${expo.title}.`,
      category: 'application',
      link: '/admin/exhibitors',
    });

    res.status(201).json({ application });
  } catch (err) {
    console.error('submitApplication error:', err);
    res.status(500).json({ error: 'Unable to submit application.' });
  }
}

export async function reviewApplication(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const app = await db.applications.findById(req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const body = stripDangerousKeys(req.body || {});
    const status = body.status as ApplicationStatus;
    const reviewNotes = sanitizeString(body.reviewNotes, 500);
    const assignBoothId = sanitizeString(body.boothId, 60) || app.preferredBoothId;

    if (status !== 'approved' && status !== 'rejected') {
      res.status(400).json({ error: 'Status must be approved or rejected.' });
      return;
    }

    if (status === 'approved' && assignBoothId) {
      const booth = await db.booths.findById(assignBoothId);
      if (!booth || booth.expoId !== app.expoId) {
        res.status(400).json({ error: 'Selected booth does not belong to this expo.' });
        return;
      }
      if (booth.status === 'booked' && booth.assignedExhibitorId !== app.exhibitorId) {
        res.status(409).json({ error: `Booth ${booth.boothNumber} is already booked by another exhibitor.` });
        return;
      }
      await db.booths.updateById(booth._id, {
        status: 'booked',
        assignedExhibitorId: app.exhibitorId,
        assignedCompanyName: app.companyName,
      });
    } else if (status === 'rejected' && app.preferredBoothId) {
      const booth = await db.booths.findById(app.preferredBoothId);
      if (booth && booth.assignedExhibitorId === app.exhibitorId && booth.status === 'reserved') {
        await db.booths.updateById(booth._id, {
          status: 'available',
          assignedExhibitorId: null,
          assignedCompanyName: null,
        });
      }
    }

    if (status === 'approved') {
      await db.exhibitors.updateById(app.exhibitorId, { verified: true });
    }

    const updated = await db.applications.updateById(app._id, {
      status,
      reviewedBy: req.user.userId,
      reviewNotes: reviewNotes || null,
    });

    const expo = await db.expos.findById(app.expoId);
    await createNotification({
      userId: app.userId,
      title: `Application ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your application for ${expo?.title || 'the expo'} has been ${status}.${reviewNotes ? ` Note: ${reviewNotes}` : ''}`,
      category: 'application',
      link: '/exhibitor/expos',
    });

    res.json({ application: updated });
  } catch (err) {
    console.error('reviewApplication error:', err);
    res.status(500).json({ error: 'Unable to review application.' });
  }
}

export async function listBooths(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const expoId = sanitizeString(req.query.expoId, 60);
    const status = sanitizeString(req.query.status, 30);

    let booths = await db.booths.find(expoId ? { expoId } : {}, 'boothNumber', 1);
    if (status && status !== 'all') {
      booths = booths.filter((b) => b.status === status);
    }

    const expos = await db.expos.find();
    const expoMap = new Map(expos.map((e) => [e._id, e]));

    const enriched = booths.map((b) => ({
      ...b,
      expoTitle: expoMap.get(b.expoId)?.title || 'Expo',
    }));

    res.json({ booths: enriched });
  } catch (err) {
    console.error('listBooths error:', err);
    res.status(500).json({ error: 'Unable to load booths.' });
  }
}

export async function createBooth(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const expoId = sanitizeString(body.expoId, 60);
    const boothNumber = sanitizeString(body.boothNumber, 30).toUpperCase();
    const size = sanitizeString(body.size, 60) || '3x3m Standard';
    const category = sanitizeString(body.category, 60) || 'Standard';
    const price = sanitizePositiveNumber(body.price, 1800);
    const row = Math.max(1, sanitizePositiveNumber(body.row, 1));
    const col = Math.max(1, sanitizePositiveNumber(body.col, 1));

    if (!expoId || !boothNumber) {
      res.status(400).json({ error: 'Expo and booth number are required.' });
      return;
    }

    const dup = await db.booths.findOne({ expoId, boothNumber });
    if (dup) {
      res.status(409).json({ error: `Booth ${boothNumber} already exists in this expo.` });
      return;
    }

    const booth = await db.booths.create({
      expoId,
      boothNumber,
      size,
      category,
      price,
      status: 'available',
      row,
      col,
      assignedExhibitorId: null,
      assignedCompanyName: null,
    });

    res.status(201).json({ booth });
  } catch (err) {
    console.error('createBooth error:', err);
    res.status(500).json({ error: 'Unable to create booth.' });
  }
}

export async function assignBooth(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const booth = await db.booths.findById(req.params.id);
    if (!booth) {
      res.status(404).json({ error: 'Booth not found.' });
      return;
    }

    const body = stripDangerousKeys(req.body || {});
    const status = (body.status as BoothStatus) || booth.status;
    const exhibitorId = sanitizeString(body.exhibitorId, 60) || null;

    if (!['available', 'reserved', 'booked'].includes(status)) {
      res.status(400).json({ error: 'Invalid booth status.' });
      return;
    }

    let assignedCompanyName: string | null = null;
    let notifyUserId: string | null = null;

    if (status === 'available') {
      const updated = await db.booths.updateById(booth._id, {
        status: 'available',
        assignedExhibitorId: null,
        assignedCompanyName: null,
      });
      res.json({ booth: updated });
      return;
    }

    if (exhibitorId) {
      const exh = await db.exhibitors.findById(exhibitorId);
      if (!exh) {
        res.status(404).json({ error: 'Selected exhibitor not found.' });
        return;
      }
      assignedCompanyName = exh.companyName;
      notifyUserId = exh.userId;
    }

    const updated = await db.booths.updateById(booth._id, {
      status,
      assignedExhibitorId: exhibitorId || booth.assignedExhibitorId,
      assignedCompanyName: assignedCompanyName || booth.assignedCompanyName,
      ...(body.price !== undefined ? { price: sanitizePositiveNumber(body.price, booth.price) } : {}),
      ...(body.category ? { category: sanitizeString(body.category, 60) } : {}),
      ...(body.size ? { size: sanitizeString(body.size, 60) } : {}),
    });

    if (notifyUserId) {
      const expo = await db.expos.findById(booth.expoId);
      await createNotification({
        userId: notifyUserId,
        title: `Booth ${booth.boothNumber} Assigned`,
        message: `Booth ${booth.boothNumber} (${booth.size}) at ${expo?.title || 'Expo'} is now ${status} for your company.`,
        category: 'booth',
        link: '/exhibitor/booths',
      });
    }

    res.json({ booth: updated });
  } catch (err) {
    console.error('assignBooth error:', err);
    res.status(500).json({ error: 'Unable to update booth assignment.' });
  }
}

export async function bookBoothAsExhibitor(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const booth = await db.booths.findById(req.params.id);
    if (!booth) {
      res.status(404).json({ error: 'Booth not found.' });
      return;
    }
    if (booth.status !== 'available') {
      res.status(409).json({ error: `Booth ${booth.boothNumber} is already ${booth.status}. Please select an available booth.` });
      return;
    }

    const exhibitor = await db.exhibitors.findOne({ userId: req.user.userId });
    if (!exhibitor) {
      res.status(404).json({ error: 'Exhibitor profile required.' });
      return;
    }

    // Check if exhibitor has an approved application for this expo; if approved -> booked, else -> reserved
    const approvedApp = await db.applications.findOne({
      expoId: booth.expoId,
      exhibitorId: exhibitor._id,
      status: 'approved',
    });

    const newStatus: BoothStatus = approvedApp ? 'booked' : 'reserved';
    const updated = await db.booths.updateById(booth._id, {
      status: newStatus,
      assignedExhibitorId: exhibitor._id,
      assignedCompanyName: exhibitor.companyName,
    });

    // If no application existed yet, create a pending application linked to this booth
    const existingApp = await db.applications.findOne({
      expoId: booth.expoId,
      exhibitorId: exhibitor._id,
      status: { $ne: 'rejected' },
    });
    if (!existingApp) {
      await db.applications.create({
        expoId: booth.expoId,
        exhibitorId: exhibitor._id,
        userId: req.user.userId,
        companyName: exhibitor.companyName,
        preferredBoothId: booth._id,
        productsShowcase: exhibitor.productsServices.join(', ') || 'Company Product Showcase',
        notes: `Requested via interactive floor plan (Booth ${booth.boothNumber}).`,
        status: 'pending',
        reviewedBy: null,
        reviewNotes: null,
      });
    }

    const expo = await db.expos.findById(booth.expoId);
    await createNotification({
      userId: req.user.userId,
      title: `Booth ${booth.boothNumber} ${newStatus === 'booked' ? 'Booked' : 'Reserved'}`,
      message: `Booth ${booth.boothNumber} at ${expo?.title || 'Expo'} is ${newStatus} under ${exhibitor.companyName}.`,
      category: 'booth',
      link: '/exhibitor/booths',
    });

    await notifyStaff({
      title: `Booth ${booth.boothNumber} ${newStatus}`,
      message: `${exhibitor.companyName} ${newStatus} Booth ${booth.boothNumber} at ${expo?.title || 'Expo'}.`,
      category: 'booth',
      link: '/admin/booths',
    });

    res.json({ booth: updated });
  } catch (err) {
    console.error('bookBoothAsExhibitor error:', err);
    res.status(500).json({ error: 'Unable to book booth.' });
  }
}
