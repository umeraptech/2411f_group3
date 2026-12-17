import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  BaseDoc,
  IUser,
  IExpo,
  IExhibitor,
  IAttendee,
  IBooth,
  IApplication,
  IRegistration,
  ISession,
  IMessage,
  INotification,
  IFeedback,
  IBookmark,
  MongooseModels,
} from '../models/schemas.ts';

export type CollectionName =
  | 'users'
  | 'expos'
  | 'exhibitors'
  | 'attendees'
  | 'booths'
  | 'applications'
  | 'registrations'
  | 'sessions'
  | 'messages'
  | 'notifications'
  | 'feedback'
  | 'bookmarks';

interface StoreShape {
  users: IUser[];
  expos: IExpo[];
  exhibitors: IExhibitor[];
  attendees: IAttendee[];
  booths: IBooth[];
  applications: IApplication[];
  registrations: IRegistration[];
  sessions: ISession[];
  messages: IMessage[];
  notifications: INotification[];
  feedback: IFeedback[];
  bookmarks: IBookmark[];
}

const DATA_DIR = path.resolve(process.cwd(), 'backend', 'data');
const DATA_FILE = path.join(DATA_DIR, 'eventsphere-db.json');

let usingMongo = false;

export function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function createEmptyStore(): StoreShape {
  return {
    users: [],
    expos: [],
    exhibitors: [],
    attendees: [],
    booths: [],
    applications: [],
    registrations: [],
    sessions: [],
    messages: [],
    notifications: [],
    feedback: [],
    bookmarks: [],
  };
}

let memoryStore: StoreShape = createEmptyStore();

function loadDiskStore(): StoreShape {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      return { ...createEmptyStore(), ...parsed };
    }
  } catch (err) {
    console.error('Failed to read local store, initializing clean store:', err);
  }
  return createEmptyStore();
}

function saveDiskStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'document-store' }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      usingMongo = true;
      console.log('Connected to MongoDB via Mongoose');
      return { mode: 'mongodb' };
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local document store:', err);
    }
  }
  memoryStore = loadDiskStore();
  usingMongo = false;
  console.log('Using persistent local document store (backend/data/eventsphere-db.json)');
  return { mode: 'document-store' };
}

export function isMongoMode(): boolean {
  return usingMongo;
}

function normalizeMongoDoc<T extends BaseDoc>(doc: any): T {
  const plain = doc.toObject ? doc.toObject() : doc;
  const out: any = { ...plain, _id: String(plain._id) };
  for (const key of Object.keys(out)) {
    if (out[key] instanceof mongoose.Types.ObjectId) {
      out[key] = String(out[key]);
    } else if (out[key] instanceof Date) {
      out[key] = out[key].toISOString();
    }
  }
  return out as T;
}

function matchesFilter<T extends Record<string, any>>(item: T, filter: Record<string, any>): boolean {
  for (const [k, v] of Object.entries(filter)) {
    if (v === undefined) continue;
    if (k === '$or' && Array.isArray(v)) {
      const anyMatch = v.some((sub) => matchesFilter(item, sub));
      if (!anyMatch) return false;
      continue;
    }
    const itemVal = item[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      if ('$in' in v && Array.isArray(v.$in)) {
        if (!v.$in.map(String).includes(String(itemVal))) return false;
        continue;
      }
      if ('$ne' in v) {
        if (String(itemVal) === String(v.$ne)) return false;
        continue;
      }
    }
    if (String(itemVal ?? '') !== String(v ?? '')) {
      return false;
    }
  }
  return true;
}

export class CollectionRepository<T extends BaseDoc> {
  private name: CollectionName;

  constructor(name: CollectionName) {
    this.name = name;
  }

  private get model(): mongoose.Model<any> {
    return MongooseModels[this.name] as mongoose.Model<any>;
  }

  async find(filter: Record<string, any> = {}, sortBy: keyof T = 'createdAt', sortDir: 1 | -1 = -1): Promise<T[]> {
    if (usingMongo) {
      const docs = await this.model.find(filter).sort({ [sortBy as string]: sortDir }).lean();
      return docs.map((d) => normalizeMongoDoc<T>(d));
    }
    const rows = (memoryStore[this.name] as unknown as T[]).filter((item) => matchesFilter(item, filter));
    return rows.sort((a, b) => {
      const av = String(a[sortBy] ?? '');
      const bv = String(b[sortBy] ?? '');
      return sortDir === 1 ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }

  async findOne(filter: Record<string, any>): Promise<T | null> {
    if (usingMongo) {
      const doc = await this.model.findOne(filter).lean();
      return doc ? normalizeMongoDoc<T>(doc) : null;
    }
    const row = (memoryStore[this.name] as unknown as T[]).find((item) => matchesFilter(item, filter));
    return row ? { ...row } : null;
  }

  async findById(id: string): Promise<T | null> {
    if (!id) return null;
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await this.model.findById(id).lean();
      return doc ? normalizeMongoDoc<T>(doc) : null;
    }
    const row = (memoryStore[this.name] as unknown as T[]).find((item) => item._id === id);
    return row ? { ...row } : null;
  }

  async create(payload: Omit<T, '_id' | 'createdAt' | 'updatedAt'>): Promise<T> {
    if (usingMongo) {
      const created = await this.model.create(payload);
      return normalizeMongoDoc<T>(created);
    }
    const now = new Date().toISOString();
    const doc = {
      ...(payload as object),
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    } as T;
    (memoryStore[this.name] as unknown as T[]).push(doc);
    saveDiskStore();
    return { ...doc };
  }

  async updateById(id: string, updates: Partial<T>): Promise<T | null> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await this.model.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return updated ? normalizeMongoDoc<T>(updated) : null;
    }
    const list = memoryStore[this.name] as unknown as T[];
    const idx = list.findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const updated: T = {
      ...list[idx],
      ...updates,
      _id: list[idx]._id,
      createdAt: list[idx].createdAt,
      updatedAt: new Date().toISOString(),
    };
    list[idx] = updated;
    saveDiskStore();
    return { ...updated };
  }

  async deleteById(id: string): Promise<boolean> {
    if (usingMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await this.model.findByIdAndDelete(id);
      return Boolean(res);
    }
    const list = memoryStore[this.name] as unknown as T[];
    const idx = list.findIndex((item) => item._id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    saveDiskStore();
    return true;
  }

  async deleteMany(filter: Record<string, any>): Promise<number> {
    if (usingMongo) {
      const res = await this.model.deleteMany(filter);
      return res.deletedCount || 0;
    }
    const list = memoryStore[this.name] as unknown as T[];
    const before = list.length;
    const kept = list.filter((item) => !matchesFilter(item, filter));
    (memoryStore[this.name] as unknown as T[]) = kept;
    saveDiskStore();
    return before - kept.length;
  }

  async count(filter: Record<string, any> = {}): Promise<number> {
    if (usingMongo) {
      return this.model.countDocuments(filter);
    }
    return (memoryStore[this.name] as unknown as T[]).filter((item) => matchesFilter(item, filter)).length;
  }
}

export const db = {
  users: new CollectionRepository<IUser>('users'),
  expos: new CollectionRepository<IExpo>('expos'),
  exhibitors: new CollectionRepository<IExhibitor>('exhibitors'),
  attendees: new CollectionRepository<IAttendee>('attendees'),
  booths: new CollectionRepository<IBooth>('booths'),
  applications: new CollectionRepository<IApplication>('applications'),
  registrations: new CollectionRepository<IRegistration>('registrations'),
  sessions: new CollectionRepository<ISession>('sessions'),
  messages: new CollectionRepository<IMessage>('messages'),
  notifications: new CollectionRepository<INotification>('notifications'),
  feedback: new CollectionRepository<IFeedback>('feedback'),
  bookmarks: new CollectionRepository<IBookmark>('bookmarks'),
};
