import bcrypt from 'bcryptjs';
import { db } from '../config/db.ts';
import { IBooth } from '../models/schemas.ts';

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await db.users.count();
  if (existingUsers > 0) return;

  console.log('Seeding EventSphere Management initial workspace data...');

  const adminPass = await bcrypt.hash('Admin@123', 10);
  const orgPass = await bcrypt.hash('Organizer@123', 10);
  const exhPass = await bcrypt.hash('Exhibitor@123', 10);
  const attPass = await bcrypt.hash('Attendee@123', 10);

  const admin = await db.users.create({
    fullName: 'Evelyn Vance',
    email: 'admin@eventsphere.com',
    phone: '+1 (415) 555-0101',
    companyName: 'EventSphere Global',
    passwordHash: adminPass,
    role: 'admin',
    avatarUrl: '/src/assets/images/avatar_admin_director_1797241626593.jpg',
    resetToken: null,
    resetTokenExpires: null,
  });

  const organizer = await db.users.create({
    fullName: 'Marcus Thorne',
    email: 'organizer@eventsphere.com',
    phone: '+1 (415) 555-0144',
    companyName: 'EventSphere Operations',
    passwordHash: orgPass,
    role: 'organizer',
    avatarUrl: '',
    resetToken: null,
    resetTokenExpires: null,
  });

  const exhibitorUser1 = await db.users.create({
    fullName: 'Elena Rostova',
    email: 'exhibitor@eventsphere.com',
    phone: '+1 (408) 555-0182',
    companyName: 'NovaGrid Robotics',
    passwordHash: exhPass,
    role: 'exhibitor',
    avatarUrl: '',
    resetToken: null,
    resetTokenExpires: null,
  });

  const exhibitorUser2 = await db.users.create({
    fullName: 'David Chen',
    email: 'exhibitor2@eventsphere.com',
    phone: '+49 89 5550 2910',
    companyName: 'Solis CleanTech AG',
    passwordHash: exhPass,
    role: 'exhibitor',
    avatarUrl: '',
    resetToken: null,
    resetTokenExpires: null,
  });

  const exhibitorUser3 = await db.users.create({
    fullName: 'Dr. Clara Lindqvist',
    email: 'exhibitor3@eventsphere.com',
    phone: '+1 (617) 555-0195',
    companyName: 'Helix BioSystems',
    passwordHash: exhPass,
    role: 'exhibitor',
    avatarUrl: '',
    resetToken: null,
    resetTokenExpires: null,
  });

  const attendeeUser = await db.users.create({
    fullName: 'Amina Patel',
    email: 'attendee@eventsphere.com',
    phone: '+1 (312) 555-0167',
    companyName: 'Vertex Systems',
    passwordHash: attPass,
    role: 'attendee',
    avatarUrl: '',
    resetToken: null,
    resetTokenExpires: null,
  });

  // Create Exhibitor Profiles
  const exh1 = await db.exhibitors.create({
    userId: exhibitorUser1._id,
    companyName: 'NovaGrid Robotics',
    companyEmail: 'hello@novagrid.io',
    contactNumber: '+1 (408) 555-0182',
    companyAddress: '480 Innovation Way, San Jose, CA',
    industryCategory: 'Robotics & AI',
    productsServices: ['Autonomous Warehouse Cobots', 'Vision Telemetry SDK', 'Edge Fleet Orchestrator'],
    description: 'Industrial robotics and computer-vision automation platforms built for high-throughput logistics centers.',
    logoUrl: '',
    documents: [{ name: 'Safety_Compliance_ISO10218.pdf', url: '' }],
    verified: true,
  });

  const exh2 = await db.exhibitors.create({
    userId: exhibitorUser2._id,
    companyName: 'Solis CleanTech AG',
    companyEmail: 'partners@soliscleantech.eu',
    contactNumber: '+49 89 5550 2910',
    companyAddress: 'Arnulfstrasse 126, Munich, Germany',
    industryCategory: 'Clean Energy',
    productsServices: ['Grid-Scale Sodium Storage', 'Commercial Microgrid Inverter', 'EV Fleet Smart Charger'],
    description: 'European clean-energy engineering firm delivering modular microgrids and commercial EV charging hardware.',
    logoUrl: '',
    documents: [{ name: 'CE_Grid_Certification.pdf', url: '' }],
    verified: true,
  });

  const exh3 = await db.exhibitors.create({
    userId: exhibitorUser3._id,
    companyName: 'Helix BioSystems',
    companyEmail: 'contact@helixbio.com',
    contactNumber: '+1 (617) 555-0195',
    companyAddress: '210 Kendall Square, Cambridge, MA',
    industryCategory: 'MedTech & Biotech',
    productsServices: ['Benchtop PCR Analyzer', 'Automated Liquid Handling', 'Diagnostic Assay Suite'],
    description: 'Precision clinical instrumentation and rapid diagnostic microfluidic cartridges for hospital laboratories.',
    logoUrl: '',
    documents: [],
    verified: false,
  });

  // Create Attendee Profile
  const attendee1 = await db.attendees.create({
    userId: attendeeUser._id,
    fullName: attendeeUser.fullName,
    email: attendeeUser.email,
    phone: attendeeUser.phone,
    companyName: attendeeUser.companyName || '',
    jobTitle: 'Principal Systems Architect',
    interests: ['Robotics & AI', 'Clean Energy', 'Enterprise Architecture'],
  });

  // Create 4 Expos
  const expo1 = await db.expos.create({
    title: 'Global Tech & AI Innovation Expo 2027',
    description: 'North America flagship trade exhibition uniting enterprise AI infrastructure, autonomous robotics, and cloud hardware pioneers across four pavilions.',
    theme: 'Autonomous Enterprise & Physical AI',
    category: 'Technology & AI',
    startDate: '2027-03-14',
    endDate: '2027-03-17',
    location: 'San Francisco, CA',
    venue: 'Moscone West Convention Center',
    bannerUrl: '/src/assets/images/expo_tech_summit_1797241625885.jpg',
    registrationDeadline: '2027-03-01',
    maxAttendees: 4500,
    status: 'published',
    createdBy: admin._id,
  });

  const expo2 = await db.expos.create({
    title: 'Clean Energy & Mobility World Trade Show',
    description: 'International showcase for utility-scale storage, hydrogen logistics, commercial EV charging ecosystems, and zero-carbon industrial manufacturing.',
    theme: 'Decarbonized Grids & Smart Mobility',
    category: 'Clean Energy',
    startDate: '2027-05-19',
    endDate: '2027-05-22',
    location: 'Munich, Germany',
    venue: 'Messe Munchen Trade Hall B',
    bannerUrl: '/src/assets/images/expo_green_energy_1797241626940.jpg',
    registrationDeadline: '2027-05-05',
    maxAttendees: 3200,
    status: 'published',
    createdBy: organizer._id,
  });

  const expo3 = await db.expos.create({
    title: 'MedTech & Precision Biotech Summit',
    description: 'Annual clinical engineering and biotechnology trade expo highlighting surgical robotics, diagnostic labs, and hospital digital infrastructure.',
    theme: 'Clinical Precision at Scale',
    category: 'MedTech & Biotech',
    startDate: '2027-07-08',
    endDate: '2027-07-10',
    location: 'Boston, MA',
    venue: 'Boston Convention & Exhibition Center',
    bannerUrl: '/src/assets/images/expo_healthcare_medtech_1797241627789.jpg',
    registrationDeadline: '2027-06-25',
    maxAttendees: 2600,
    status: 'published',
    createdBy: admin._id,
  });

  const expo4 = await db.expos.create({
    title: 'Global FinTech & Enterprise Commerce Forum',
    description: 'Executive banking, cross-border treasury, and enterprise B2B payments expo convening institutional leaders and compliance technology vendors.',
    theme: 'Programmable Treasury & Global Trade',
    category: 'FinTech & Commerce',
    startDate: '2027-09-21',
    endDate: '2027-09-23',
    location: 'London, UK',
    venue: 'ExCeL Marina Wing',
    bannerUrl: '/src/assets/images/expo_fintech_global_1797241625855.jpg',
    registrationDeadline: '2027-09-10',
    maxAttendees: 3800,
    status: 'draft',
    createdBy: organizer._id,
  });

  // Helper to generate 16 structured booths per expo (4x4 floor grid)
  const createBoothGrid = async (expoId: string, prefix: string): Promise<IBooth[]> => {
    const created: IBooth[] = [];
    const specs = [
      { size: '6x6m Island', category: 'Enterprise', price: 6200 },
      { size: '6x3m Corner', category: 'Premium', price: 3800 },
      { size: '3x3m Standard', category: 'Standard', price: 1950 },
      { size: '3x3m Standard', category: 'Standard', price: 1800 },
    ];
    for (let r = 1; r <= 4; r++) {
      for (let c = 1; c <= 4; c++) {
        const spec = specs[(r - 1) % specs.length];
        const booth = await db.booths.create({
          expoId,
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
        created.push(booth);
      }
    }
    return created;
  };

  const expo1Booths = await createBoothGrid(expo1._id, 'A');
  const expo2Booths = await createBoothGrid(expo2._id, 'B');
  await createBoothGrid(expo3._id, 'C');
  await createBoothGrid(expo4._id, 'D');

  // Book/Reserve initial booths
  await db.booths.updateById(expo1Booths[0]._id, {
    status: 'booked',
    assignedExhibitorId: exh1._id,
    assignedCompanyName: exh1.companyName,
  });
  await db.booths.updateById(expo1Booths[1]._id, {
    status: 'reserved',
    assignedExhibitorId: exh2._id,
    assignedCompanyName: exh2.companyName,
  });
  await db.booths.updateById(expo1Booths[5]._id, {
    status: 'booked',
    assignedExhibitorId: exh3._id,
    assignedCompanyName: exh3.companyName,
  });

  await db.booths.updateById(expo2Booths[0]._id, {
    status: 'booked',
    assignedExhibitorId: exh2._id,
    assignedCompanyName: exh2.companyName,
  });

  // Applications
  await db.applications.create({
    expoId: expo1._id,
    exhibitorId: exh1._id,
    userId: exhibitorUser1._id,
    companyName: exh1.companyName,
    preferredBoothId: expo1Booths[0]._id,
    productsShowcase: 'Live Autonomous Cobot Pick-and-Place Cell',
    notes: 'Requires 3-phase 20A power drop.',
    status: 'approved',
    reviewedBy: admin._id,
    reviewNotes: 'Approved for Pavilion A-101.',
  });

  await db.applications.create({
    expoId: expo2._id,
    exhibitorId: exh2._id,
    userId: exhibitorUser2._id,
    companyName: exh2.companyName,
    preferredBoothId: expo2Booths[0]._id,
    productsShowcase: 'Modular Microgrid Inverter Stack',
    notes: 'Corner visibility requested near main entrance.',
    status: 'approved',
    reviewedBy: organizer._id,
    reviewNotes: 'Assigned Island Booth B-101.',
  });

  await db.applications.create({
    expoId: expo3._id,
    exhibitorId: exh3._id,
    userId: exhibitorUser3._id,
    companyName: exh3.companyName,
    preferredBoothId: null,
    productsShowcase: 'Next-Gen Benchtop PCR Diagnostic Suite',
    notes: 'Requesting laboratory demo counter.',
    status: 'pending',
    reviewedBy: null,
    reviewNotes: null,
  });

  await db.applications.create({
    expoId: expo2._id,
    exhibitorId: exh1._id,
    userId: exhibitorUser1._id,
    companyName: exh1.companyName,
    preferredBoothId: expo2Booths[2]._id,
    productsShowcase: 'Solar Farm Inspection Drone & Cobot Dock',
    notes: 'Pending electrical inspection clearance.',
    status: 'pending',
    reviewedBy: null,
    reviewNotes: null,
  });

  // Sessions & Workshops
  const ses1 = await db.sessions.create({
    expoId: expo1._id,
    title: 'Keynote: Physical AI in Modern Supply Chains',
    description: 'How multimodal vision models and collaborative robotics are compressing warehouse fulfillment latency across global distribution hubs.',
    speakerName: 'Elena Rostova',
    speakerRole: 'VP of Robotics, NovaGrid',
    topic: 'Autonomous Systems',
    date: '2027-03-14',
    startTime: '09:30',
    endTime: '10:30',
    location: 'Main Keynote Stage, Hall A',
    isWorkshop: false,
    capacity: 600,
  });

  const ses2 = await db.sessions.create({
    expoId: expo1._id,
    title: 'Workshop: Deploying Edge Vision Telemetry at Scale',
    description: 'Hands-on architectural workshop covering deterministic camera calibration, edge inference containers, and safety PLC handshakes.',
    speakerName: 'Dr. Kenji Takahashi',
    speakerRole: 'Principal Architect, VisionCore',
    topic: 'Edge Engineering',
    date: '2027-03-15',
    startTime: '13:00',
    endTime: '15:00',
    location: 'Workshop Lab 204',
    isWorkshop: true,
    capacity: 45,
  });

  const ses3 = await db.sessions.create({
    expoId: expo2._id,
    title: 'Grid-Scale Sodium Storage & Commercial Microgrids',
    description: 'Technical financial modeling and field reliability metrics from 400MWh industrial microgrid deployments across Central Europe.',
    speakerName: 'David Chen',
    speakerRole: 'Head of Grid Engineering, Solis CleanTech',
    topic: 'Energy Storage',
    date: '2027-05-19',
    startTime: '11:00',
    endTime: '12:15',
    location: 'Atrium Auditorium B',
    isWorkshop: false,
    capacity: 350,
  });

  await db.sessions.create({
    expoId: expo3._id,
    title: 'Workshop: Automated Assay Validation for Clinical Labs',
    description: 'Interactive protocol walkthrough for ISO-13485 automated pipetting workflows and high-throughput diagnostic QC.',
    speakerName: 'Dr. Clara Lindqvist',
    speakerRole: 'Chief Scientist, Helix BioSystems',
    topic: 'Clinical Diagnostics',
    date: '2027-07-08',
    startTime: '14:00',
    endTime: '16:00',
    location: 'BioLab Room C',
    isWorkshop: true,
    capacity: 35,
  });

  // Registrations & Bookmarks for Attendee
  await db.registrations.create({
    expoId: expo1._id,
    userId: attendeeUser._id,
    attendeeId: attendee1._id,
    sessionId: null,
    registrationType: 'expo',
    ticketCode: 'ES-2027-TECH-8491',
    status: 'confirmed',
  });

  await db.registrations.create({
    expoId: expo1._id,
    userId: attendeeUser._id,
    attendeeId: attendee1._id,
    sessionId: ses2._id,
    registrationType: 'workshop',
    ticketCode: 'ES-WS-2027-3104',
    status: 'confirmed',
  });

  await db.bookmarks.create({
    userId: attendeeUser._id,
    sessionId: ses1._id,
    expoId: expo1._id,
  });

  // Messages
  await db.messages.create({
    senderId: exhibitorUser1._id,
    senderName: exhibitorUser1.fullName,
    senderRole: 'exhibitor',
    recipientId: organizer._id,
    recipientName: organizer.fullName,
    recipientRole: 'organizer',
    expoId: expo1._id,
    subject: 'Freight Dock Arrival Slot for Booth A-101',
    body: 'Hello Marcus, could we confirm our heavy-crate forklift arrival window on March 13 between 10:00 and 12:00?',
    type: 'inquiry',
    requestedDate: null,
    read: false,
  });

  await db.messages.create({
    senderId: attendeeUser._id,
    senderName: attendeeUser.fullName,
    senderRole: 'attendee',
    recipientId: exhibitorUser1._id,
    recipientName: exhibitorUser1.fullName,
    recipientRole: 'exhibitor',
    expoId: expo1._id,
    subject: 'Private Cobot Demo Appointment Request',
    body: 'Hi Elena, our warehouse automation team would like to schedule a 20-minute walkthrough at Booth A-101 on Day 1.',
    type: 'appointment',
    requestedDate: '2027-03-14 14:30',
    read: false,
  });

  // Notifications
  await db.notifications.create({
    userId: admin._id,
    title: 'New Exhibitor Application',
    message: 'Helix BioSystems submitted an application for MedTech & Precision Biotech Summit.',
    category: 'application',
    read: false,
    link: '/admin/exhibitors',
  });

  await db.notifications.create({
    userId: exhibitorUser1._id,
    title: 'Booth A-101 Confirmed',
    message: 'Your booth assignment for Global Tech & AI Innovation Expo 2027 has been approved.',
    category: 'booth',
    read: false,
    link: '/exhibitor/booths',
  });

  await db.notifications.create({
    userId: attendeeUser._id,
    title: 'Expo Pass Confirmed',
    message: 'Your registration ticket ES-2027-TECH-8491 is active for Global Tech & AI Innovation Expo 2027.',
    category: 'registration',
    read: false,
    link: '/attendee/registrations',
  });

  // Feedback
  await db.feedback.create({
    userId: attendeeUser._id,
    userName: attendeeUser.fullName,
    userRole: 'attendee',
    expoId: expo1._id,
    subject: 'Floor Plan Wayfinding Clarity',
    category: 'feedback',
    rating: 5,
    message: 'The interactive booth map and session bookmarking workflow make planning multi-day attendance effortless.',
    adminResponse: 'Thank you Amina! We have also added exhibitor booth numbers directly to session cards.',
    status: 'resolved',
  });

  await db.feedback.create({
    userId: exhibitorUser2._id,
    userName: exhibitorUser2.fullName,
    userRole: 'exhibitor',
    expoId: expo2._id,
    subject: 'Requesting High-Voltage Cable Spec Sheet',
    category: 'support',
    rating: 4,
    message: 'Please share the Messe Munchen Hall B 400V electrical distribution spec sheet for Island Booth B-101.',
    adminResponse: null,
    status: 'open',
  });
}
