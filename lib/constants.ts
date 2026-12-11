export const BUSINESS_INFO = {
  name: 'FASTAG SOLUTIONS',
  founder: 'Dipak Karle',
  founderTitle: 'Founder & Business Owner',
  address: 'Near Kaushiki Hotel, Jalgaon Road, Sillod, Maharashtra – 431112.',
  phones: ['9423409360', '8459431560', '7822005592'],
  email: 'fastagsolution1@gmail.com',
  ceoEmail: 'rushikeahkamble7498@gmail.com',
} as const;

export const VALIDATION_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMin: 5,
  emailMax: 150,
  phoneMin: 7,
  phoneMax: 20,
  addressMax: 300,
  cityMax: 80,
  vehicleNumberMin: 4,
  vehicleNumberMax: 20,
  vehicleNumberPattern: /^[A-Z0-9\s\-]+$/,
  tagIdMax: 60,
  notesMax: 1000,
  remarksMax: 800,
  noticeTitleMax: 150,
  noticeBodyMax: 1000,
  bannerTitleMax: 120,
  bannerCaptionMax: 300,
  subjectMax: 150,
  messageMax: 1200,
} as const;

export type UserRole = 'citizen' | 'staff' | 'admin' | 'ceo';

export type ServiceSlug =
  | 'new-fastag-registration'
  | 'kyc-update'
  | 're-kyc-assistance'
  | 'hotlist-removal'
  | 'fastag-closure'
  | 'fastag-replacement'
  | 'balance-check'
  | 'transaction-dispute'
  | 'vehicle-number-update'
  | 'complaints-support';

export type ApplicationStatus =
  | 'submitted'
  | 'in_review'
  | 'action_required'
  | 'approved'
  | 'completed'
  | 'rejected';

export type DocumentType =
  | 'RC Book'
  | 'Aadhaar Card'
  | 'PAN Card'
  | 'Vehicle Photo'
  | 'FASTag Photo'
  | 'Transaction Proof'
  | 'Other Document';

export interface ServiceItem {
  index: string;
  slug: ServiceSlug;
  title: string;
  category: 'Issuance & Registration' | 'KYC & Compliance' | 'Account & Tag Lifecycle' | 'Disputes & Support';
  summary: string;
  requiredDocs: DocumentType[];
  turnaroundNote: string;
}

export const SERVICES: ServiceItem[] = [
  {
    index: '01',
    slug: 'new-fastag-registration',
    title: 'New FASTag Registration',
    category: 'Issuance & Registration',
    summary: 'Complete end-to-end issuance and activation of NHAI-compliant FASTags for private cars, jeeps, commercial vans, and heavy transport fleets.',
    requiredDocs: ['RC Book', 'Aadhaar Card', 'PAN Card', 'Vehicle Photo'],
    turnaroundNote: 'Document verification and tag activation assistance',
  },
  {
    index: '02',
    slug: 'kyc-update',
    title: 'KYC Update',
    category: 'KYC & Compliance',
    summary: 'Upgrade minimum-KYC FASTag accounts to full KYC compliance to lift monthly wallet limits and keep highway transit uninterrupted.',
    requiredDocs: ['Aadhaar Card', 'PAN Card', 'RC Book'],
    turnaroundNote: 'Full KYC document verification & submission',
  },
  {
    index: '03',
    slug: 're-kyc-assistance',
    title: 'Re-KYC Assistance',
    category: 'KYC & Compliance',
    summary: 'Periodic RBI/NHAI Re-KYC renewal support for existing tag holders to prevent wallet suspension or toll lane rejection.',
    requiredDocs: ['RC Book', 'Aadhaar Card', 'PAN Card', 'Vehicle Photo'],
    turnaroundNote: 'Compliance review & issuer portal update',
  },
  {
    index: '04',
    slug: 'hotlist-removal',
    title: 'Hotlist Removal Requests',
    category: 'Account & Tag Lifecycle',
    summary: 'Urgent assistance for clearing blacklisted or hotlisted FASTag status caused by low balance, KYC gaps, or issuer flags.',
    requiredDocs: ['RC Book', 'Aadhaar Card', 'FASTag Photo'],
    turnaroundNote: 'Priority hotlist clearance coordination',
  },
  {
    index: '05',
    slug: 'fastag-closure',
    title: 'FASTag Closure Assistance',
    category: 'Account & Tag Lifecycle',
    summary: 'Structured closure of unused, sold-vehicle, or duplicate FASTag accounts along with security deposit refund tracking.',
    requiredDocs: ['RC Book', 'Aadhaar Card', 'FASTag Photo'],
    turnaroundNote: 'Account deactivation & balance settlement support',
  },
  {
    index: '06',
    slug: 'fastag-replacement',
    title: 'FASTag Replacement',
    category: 'Account & Tag Lifecycle',
    summary: 'Replacement of damaged, unreadable, or windshield-replaced FASTags while retaining existing vehicle linkage.',
    requiredDocs: ['RC Book', 'FASTag Photo', 'Vehicle Photo'],
    turnaroundNote: 'Tag re-issuance & windshield fitment guidance',
  },
  {
    index: '07',
    slug: 'balance-check',
    title: 'Balance Check Assistance',
    category: 'Disputes & Support',
    summary: 'Assisted wallet balance verification, tag status lookup, and recharge reconciliation across issuer banks.',
    requiredDocs: ['RC Book', 'FASTag Photo'],
    turnaroundNote: 'Account status & balance verification support',
  },
  {
    index: '08',
    slug: 'transaction-dispute',
    title: 'Transaction Dispute Support',
    category: 'Disputes & Support',
    summary: 'Formal dispute filing and evidence submission for double toll deductions, wrong vehicle class charges, or non-transit debits.',
    requiredDocs: ['Transaction Proof', 'RC Book', 'FASTag Photo'],
    turnaroundNote: 'Toll plaza evidence compilation & dispute escalation',
  },
  {
    index: '09',
    slug: 'vehicle-number-update',
    title: 'Vehicle Number Update',
    category: 'Issuance & Registration',
    summary: 'Update chassis-linked temporary FASTags to permanent RTO registration numbers after number plate issuance.',
    requiredDocs: ['RC Book', 'Vehicle Photo', 'FASTag Photo'],
    turnaroundNote: 'VRN linking & Vahan verification support',
  },
  {
    index: '10',
    slug: 'complaints-support',
    title: 'Customer Complaints & Support',
    category: 'Disputes & Support',
    summary: 'Dedicated resolution desk for issuer escalations, toll reader errors, portal lockouts, and general FASTag grievances.',
    requiredDocs: ['Other Document', 'RC Book'],
    turnaroundNote: 'Dedicated Sillod support desk follow-up',
  },
];

export const VEHICLE_CLASSES = [
  'Class 4 — Car / Jeep / Van',
  'Class 5 — Light Commercial Vehicle (LCV)',
  'Class 6 — Bus / 2-Axle Truck',
  'Class 7 — 3-Axle Commercial Vehicle',
  'Class 12 — 4 to 6 Axle Heavy Truck',
  'Class 15 — 7 or More Axle / Earth Moving',
] as const;

export const FASTAG_BANKS = [
  'SBI FASTag',
  'HDFC Bank FASTag',
  'ICICI Bank FASTag',
  'Axis Bank FASTag',
  'IDFC FIRST Bank FASTag',
  'Kotak Mahindra Bank FASTag',
  'Airtel Payments Bank FASTag',
  'IndusInd Bank FASTag',
  'Federal Bank FASTag',
  'IHMCL / NHAI FASTag',
  'Other Issuer Bank',
] as const;

export const DOCUMENT_TYPES: DocumentType[] = [
  'RC Book',
  'Aadhaar Card',
  'PAN Card',
  'Vehicle Photo',
  'FASTag Photo',
  'Transaction Proof',
  'Other Document',
];

export const STATUS_CONFIG: Record<
  ApplicationStatus,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  submitted: {
    label: 'Submitted',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-200',
  },
  in_review: {
    label: 'In Review',
    textClass: 'text-blue-800',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
  },
  action_required: {
    label: 'Action Required',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  approved: {
    label: 'Approved',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  completed: {
    label: 'Completed',
    textClass: 'text-emerald-900',
    bgClass: 'bg-emerald-100/70',
    borderClass: 'border-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
};

export interface UserProfileRecord {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  vehicleNumber: string;
  role: UserRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  isActive: boolean;
  designation: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FastagApplicationRecord {
  applicationId: string;
  referenceNo: string;
  citizenId: string;
  citizenName: string;
  citizenEmail: string;
  citizenPhone: string;
  serviceSlug: ServiceSlug;
  serviceTitle: string;
  vehicleNumber: string;
  vehicleClass: string;
  fastagBank: string;
  tagOrAccountId: string;
  notes: string;
  status: ApplicationStatus;
  staffRemarks: string;
  assignedStaffId: string;
  assignedStaffName: string;
  documentCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicationDocumentRecord {
  docId: string;
  applicationId: string;
  ownerId: string;
  docType: DocumentType;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt?: unknown;
}

export interface CitizenNotificationRecord {
  notificationId: string;
  userId: string;
  applicationId: string;
  title: string;
  message: string;
  type: 'status_update' | 'document_request' | 'system_notice';
  isRead: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoticeRecord {
  noticeId: string;
  title: string;
  body: string;
  category: 'Service Alert' | 'Highway Update' | 'KYC Circular' | 'Office Notice';
  isActive: boolean;
  publishedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaBannerRecord {
  bannerId: string;
  title: string;
  caption: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  isActive: boolean;
  sortOrder: number;
  uploadedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettingsRecord {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  supportHours: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ContactInquiryRecord {
  inquiryId: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  logId: string;
  actorId: string;
  actorName: string;
  actorRole: 'staff' | 'admin' | 'ceo';
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (ts instanceof Date) {
    return ts.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return '—';
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function generateId(prefix = 'id'): string {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
    : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateReferenceNo(): string {
  const d = new Date();
  const y = d.getFullYear().toString().slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).padEnd(5, 'X');
  return `FS-${y}${m}${day}-${suffix}`;
}
