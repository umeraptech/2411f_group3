import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'admin' | 'organizer' | 'exhibitor' | 'attendee';
export type ExpoStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';
export type BoothStatus = 'available' | 'reserved' | 'booked';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type RegistrationStatus = 'confirmed' | 'cancelled';
export type FeedbackStatus = 'open' | 'in_progress' | 'resolved';

export interface BaseDoc {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface IUser extends BaseDoc {
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  passwordHash: string;
  role: UserRole;
  avatarUrl?: string;
  resetToken?: string | null;
  resetTokenExpires?: string | null;
}

export interface IExpo extends BaseDoc {
  title: string;
  description: string;
  theme: string;
  category: string;
  startDate: string;
  endDate: string;
  location: string;
  venue: string;
  bannerUrl: string;
  registrationDeadline: string;
  maxAttendees: number;
  status: ExpoStatus;
  createdBy: string;
}

export interface IExhibitor extends BaseDoc {
  userId: string;
  companyName: string;
  companyEmail: string;
  contactNumber: string;
  companyAddress: string;
  industryCategory: string;
  productsServices: string[];
  description: string;
  logoUrl?: string;
  documents: { name: string; url: string }[];
  verified: boolean;
}

export interface IAttendee extends BaseDoc {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  jobTitle?: string;
  interests: string[];
}

export interface IBooth extends BaseDoc {
  expoId: string;
  boothNumber: string;
  size: string;
  category: string;
  price: number;
  status: BoothStatus;
  row: number;
  col: number;
  assignedExhibitorId?: string | null;
  assignedCompanyName?: string | null;
}

export interface IApplication extends BaseDoc {
  expoId: string;
  exhibitorId: string;
  userId: string;
  companyName: string;
  preferredBoothId?: string | null;
  productsShowcase: string;
  notes?: string;
  status: ApplicationStatus;
  reviewedBy?: string | null;
  reviewNotes?: string | null;
}

export interface IRegistration extends BaseDoc {
  expoId: string;
  userId: string;
  attendeeId?: string | null;
  sessionId?: string | null;
  registrationType: 'expo' | 'workshop';
  ticketCode: string;
  status: RegistrationStatus;
}

export interface ISession extends BaseDoc {
  expoId: string;
  title: string;
  description: string;
  speakerName: string;
  speakerRole?: string;
  topic: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  isWorkshop: boolean;
  capacity: number;
}

export interface IMessage extends BaseDoc {
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  recipientName: string;
  recipientRole: UserRole;
  expoId?: string | null;
  subject: string;
  body: string;
  type: 'inquiry' | 'appointment' | 'direct';
  requestedDate?: string | null;
  read: boolean;
}

export interface INotification extends BaseDoc {
  userId: string;
  title: string;
  message: string;
  category: 'application' | 'booth' | 'registration' | 'schedule' | 'message' | 'feedback';
  read: boolean;
  link?: string;
}

export interface IFeedback extends BaseDoc {
  userId: string;
  userName: string;
  userRole: UserRole;
  expoId?: string | null;
  subject: string;
  category: 'feedback' | 'bug' | 'support';
  rating: number;
  message: string;
  adminResponse?: string | null;
  status: FeedbackStatus;
}

export interface IBookmark extends BaseDoc {
  userId: string;
  sessionId: string;
  expoId: string;
}

// --- Mongoose Schemas for all 12 collections ---

const UserSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'organizer', 'exhibitor', 'attendee'], required: true, default: 'attendee' },
    avatarUrl: { type: String, default: '' },
    resetToken: { type: String, default: null },
    resetTokenExpires: { type: String, default: null },
  },
  { timestamps: true }
);

const ExpoSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    theme: { type: String, required: true },
    category: { type: String, required: true, index: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    location: { type: String, required: true, index: true },
    venue: { type: String, required: true },
    bannerUrl: { type: String, default: '' },
    registrationDeadline: { type: String, required: true },
    maxAttendees: { type: Number, required: true, min: 10 },
    status: { type: String, enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'], default: 'draft', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const ExhibitorSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    companyName: { type: String, required: true, trim: true },
    companyEmail: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    companyAddress: { type: String, required: true },
    industryCategory: { type: String, required: true, index: true },
    productsServices: [{ type: String }],
    description: { type: String, required: true },
    logoUrl: { type: String, default: '' },
    documents: [{ name: String, url: String }],
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const AttendeeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    companyName: { type: String, default: '' },
    jobTitle: { type: String, default: '' },
    interests: [{ type: String }],
  },
  { timestamps: true }
);

const BoothSchema = new Schema(
  {
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    boothNumber: { type: String, required: true },
    size: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['available', 'reserved', 'booked'], default: 'available', index: true },
    row: { type: Number, required: true },
    col: { type: Number, required: true },
    assignedExhibitorId: { type: Schema.Types.ObjectId, ref: 'Exhibitor', default: null },
    assignedCompanyName: { type: String, default: null },
  },
  { timestamps: true }
);
BoothSchema.index({ expoId: 1, boothNumber: 1 }, { unique: true });

const ApplicationSchema = new Schema(
  {
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    exhibitorId: { type: Schema.Types.ObjectId, ref: 'Exhibitor', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true },
    preferredBoothId: { type: Schema.Types.ObjectId, ref: 'Booth', default: null },
    productsShowcase: { type: String, required: true },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewNotes: { type: String, default: null },
  },
  { timestamps: true }
);

const RegistrationSchema = new Schema(
  {
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    attendeeId: { type: Schema.Types.ObjectId, ref: 'Attendee', default: null },
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', default: null },
    registrationType: { type: String, enum: ['expo', 'workshop'], required: true, default: 'expo' },
    ticketCode: { type: String, required: true, unique: true },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
  },
  { timestamps: true }
);

const SessionSchema = new Schema(
  {
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    speakerName: { type: String, required: true },
    speakerRole: { type: String, default: '' },
    topic: { type: String, required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    location: { type: String, required: true },
    isWorkshop: { type: Boolean, default: false },
    capacity: { type: Number, default: 120 },
  },
  { timestamps: true }
);

const MessageSchema = new Schema(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientName: { type: String, required: true },
    recipientRole: { type: String, required: true },
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', default: null },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, enum: ['inquiry', 'appointment', 'direct'], default: 'direct' },
    requestedDate: { type: String, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: { type: String, enum: ['application', 'booth', 'registration', 'schedule', 'message', 'feedback'], required: true },
    read: { type: Boolean, default: false },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

const FeedbackSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    userRole: { type: String, required: true },
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', default: null },
    subject: { type: String, required: true },
    category: { type: String, enum: ['feedback', 'bug', 'support'], default: 'feedback' },
    rating: { type: Number, min: 1, max: 5, required: true },
    message: { type: String, required: true },
    adminResponse: { type: String, default: null },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
  },
  { timestamps: true }
);

const BookmarkSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true },
    expoId: { type: Schema.Types.ObjectId, ref: 'Expo', required: true },
  },
  { timestamps: true }
);
BookmarkSchema.index({ userId: 1, sessionId: 1 }, { unique: true });

function getOrCompileModel<T>(name: string, schema: Schema): mongoose.Model<T & Document> {
  return (mongoose.models[name] as mongoose.Model<T & Document>) || mongoose.model<T & Document>(name, schema);
}

export const MongooseModels = {
  users: getOrCompileModel<IUser>('User', UserSchema),
  expos: getOrCompileModel<IExpo>('Expo', ExpoSchema),
  exhibitors: getOrCompileModel<IExhibitor>('Exhibitor', ExhibitorSchema),
  attendees: getOrCompileModel<IAttendee>('Attendee', AttendeeSchema),
  booths: getOrCompileModel<IBooth>('Booth', BoothSchema),
  applications: getOrCompileModel<IApplication>('Application', ApplicationSchema),
  registrations: getOrCompileModel<IRegistration>('Registration', RegistrationSchema),
  sessions: getOrCompileModel<ISession>('Session', SessionSchema),
  messages: getOrCompileModel<IMessage>('Message', MessageSchema),
  notifications: getOrCompileModel<INotification>('Notification', NotificationSchema),
  feedback: getOrCompileModel<IFeedback>('Feedback', FeedbackSchema),
  bookmarks: getOrCompileModel<IBookmark>('Bookmark', BookmarkSchema),
};
