import { Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole } from '../models/schemas.ts';
import {
  isSafeUrl,
  isValidEmail,
  sanitizeString,
  signToken,
  stripDangerousKeys,
} from '../utils/security.ts';

const VALID_ROLES: UserRole[] = ['admin', 'organizer', 'exhibitor', 'attendee'];

function publicUser(user: any) {
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    companyName: user.companyName || '',
    role: user.role,
    avatarUrl: user.avatarUrl || '',
    createdAt: user.createdAt,
  };
}

export async function register(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const fullName = sanitizeString(body.fullName, 120);
    const email = sanitizeString(body.email, 160).toLowerCase();
    const phone = sanitizeString(body.phone, 40);
    const companyName = sanitizeString(body.companyName, 140);
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    const role = (typeof body.role === 'string' ? body.role.toLowerCase() : 'attendee') as UserRole;

    if (!fullName || !email || !phone || !password) {
      res.status(400).json({ error: 'Full name, email, phone, and password are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (confirmPassword && password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Invalid role selected.' });
      return;
    }

    const existing = await db.users.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.users.create({
      fullName,
      email,
      phone,
      companyName,
      passwordHash,
      role,
      avatarUrl: '',
      resetToken: null,
      resetTokenExpires: null,
    });

    if (role === 'exhibitor') {
      await db.exhibitors.create({
        userId: user._id,
        companyName: companyName || `${fullName} Enterprises`,
        companyEmail: email,
        contactNumber: phone,
        companyAddress: 'Address pending update',
        industryCategory: 'Technology & AI',
        productsServices: ['Product Showcase'],
        description: 'Exhibitor profile registered on EventSphere Management.',
        logoUrl: '',
        documents: [],
        verified: false,
      });
    } else if (role === 'attendee') {
      await db.attendees.create({
        userId: user._id,
        fullName,
        email,
        phone,
        companyName,
        jobTitle: 'Delegate',
        interests: [],
      });
    }

    const token = signToken({
      userId: user._id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
}

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const email = sanitizeString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.users.findOne({ email });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      userId: user._id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
}

export async function logout(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ ok: true, message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const user = await db.users.findById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const exhibitorProfile = user.role === 'exhibitor' ? await db.exhibitors.findOne({ userId: user._id }) : null;
    const attendeeProfile = user.role === 'attendee' ? await db.attendees.findOne({ userId: user._id }) : null;

    res.json({
      user: publicUser(user),
      exhibitorProfile,
      attendeeProfile,
    });
  } catch (err) {
    console.error('getMe error:', err);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
}

export async function updateMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const body = stripDangerousKeys(req.body || {});
    const fullName = sanitizeString(body.fullName, 120);
    const phone = sanitizeString(body.phone, 40);
    const companyName = sanitizeString(body.companyName, 140);
    const avatarUrl = sanitizeString(body.avatarUrl, 400);

    if (!isSafeUrl(avatarUrl)) {
      res.status(400).json({ error: 'Invalid avatar URL.' });
      return;
    }

    const updated = await db.users.updateById(req.user.userId, {
      ...(fullName ? { fullName } : {}),
      ...(phone ? { phone } : {}),
      companyName,
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
    });

    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: publicUser(updated) });
  } catch (err) {
    console.error('updateMe error:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
}

export async function forgotPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const email = sanitizeString(body.email, 160).toLowerCase();
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const user = await db.users.findOne({ email });
    if (!user) {
      // Respond consistently without leaking account existence unless reset code generated
      res.json({ message: 'If an account matches this email, a reset code has been generated.' });
      return;
    }

    const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await db.users.updateById(user._id, {
      resetToken: resetCode,
      resetTokenExpires: expires,
    });

    res.json({
      message: 'Password reset code generated. Use it within 15 minutes to set a new password.',
      demoResetCode: resetCode,
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    res.status(500).json({ error: 'Unable to process password reset request.' });
  }
}

export async function resetPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = stripDangerousKeys(req.body || {});
    const email = sanitizeString(body.email, 160).toLowerCase();
    const resetCode = sanitizeString(body.resetCode, 20).toUpperCase();
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!email || !resetCode || newPassword.length < 6) {
      res.status(400).json({ error: 'Email, reset code, and a new password (min 6 characters) are required.' });
      return;
    }

    const user = await db.users.findOne({ email });
    if (!user || !user.resetToken || user.resetToken !== resetCode) {
      res.status(400).json({ error: 'Invalid email or reset code.' });
      return;
    }

    if (!user.resetTokenExpires || new Date(user.resetTokenExpires).getTime() < Date.now()) {
      res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.users.updateById(user._id, {
      passwordHash,
      resetToken: null,
      resetTokenExpires: null,
    });

    res.json({ message: 'Password has been reset successfully. You may now sign in.' });
  } catch (err) {
    console.error('resetPassword error:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
}

export async function listDirectoryContacts(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const users = await db.users.find({}, 'fullName', 1);
    const filtered = users
      .filter((u) => u._id !== req.user?.userId)
      .map((u) => ({
        _id: u._id,
        fullName: u.fullName,
        role: u.role,
        companyName: u.companyName || '',
      }));
    res.json({ contacts: filtered });
  } catch (err) {
    console.error('listDirectoryContacts error:', err);
    res.status(500).json({ error: 'Unable to fetch contacts.' });
  }
}
