export type UserRole = 'admin' | 'organizer' | 'exhibitor' | 'attendee';
export type ExpoStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';
export type BoothStatus = 'available' | 'reserved' | 'booked';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type RegistrationStatus = 'confirmed' | 'cancelled';
export type FeedbackStatus = 'open' | 'in_progress' | 'resolved';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt?: string;
}

export interface Expo {
  _id: string;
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
  stats?: {
    totalBooths: number;
    availableBooths: number;
    bookedBooths: number;
    registeredAttendees: number;
    sessionCount: number;
  };
}

export interface Exhibitor {
  _id: string;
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
  assignedBooths?: {
    _id: string;
    boothNumber: string;
    size: string;
    status: BoothStatus;
    expoId: string;
    expoTitle: string;
    expoLocation: string;
  }[];
}

export interface Booth {
  _id: string;
  expoId: string;
  expoTitle?: string;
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

export interface Application {
  _id: string;
  expoId: string;
  exhibitorId: string;
  userId: string;
  companyName: string;
  preferredBoothId?: string | null;
  preferredBoothNumber?: string | null;
  assignedBoothNumber?: string | null;
  assignedBoothId?: string | null;
  exhibitorIndustry?: string;
  expoTitle?: string;
  expoDate?: string;
  expoLocation?: string;
  productsShowcase: string;
  notes?: string;
  status: ApplicationStatus;
  reviewNotes?: string | null;
  createdAt: string;
}

export interface Session {
  _id: string;
  expoId: string;
  expoTitle?: string;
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
  registeredCount?: number;
  bookmarked?: boolean;
}

export interface Registration {
  _id: string;
  expoId: string;
  userId: string;
  sessionId?: string | null;
  registrationType: 'expo' | 'workshop';
  ticketCode: string;
  status: RegistrationStatus;
  createdAt: string;
  expo?: Expo | null;
  session?: Session | null;
  userName?: string;
  userEmail?: string;
  expoTitle?: string;
  sessionTitle?: string;
}

export interface Message {
  _id: string;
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
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  category: 'application' | 'booth' | 'registration' | 'schedule' | 'message' | 'feedback';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface FeedbackItem {
  _id: string;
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
  createdAt: string;
}

export interface DirectoryContact {
  _id: string;
  fullName: string;
  role: UserRole;
  companyName?: string;
}
