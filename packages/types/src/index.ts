export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export enum BillCategory {
  ELECTRICITY = 'ELECTRICITY',
  WATER = 'WATER',
  INTERNET = 'INTERNET',
  TAX = 'TAX',
  RENT = 'RENT',
  SUBSCRIPTION = 'SUBSCRIPTION',
  SCHOOL_FEES = 'SCHOOL_FEES',
  INSURANCE = 'INSURANCE',
  OTHER = 'OTHER',
}

export enum BillFrequency {
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY',
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  RETRYING = 'RETRYING',
  CANCELLED = 'CANCELLED',
}

export enum NotificationType {
  BILL_REMINDER = 'BILL_REMINDER',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  LOW_BALANCE = 'LOW_BALANCE',
  SYSTEM_ERROR = 'SYSTEM_ERROR',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PHONE_VERIFICATION = 'PHONE_VERIFICATION',
}

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  PUSH = 'PUSH',
  TELEGRAM = 'TELEGRAM',
  IN_APP = 'IN_APP',
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardStats {
  upcomingBills: number;
  paidThisMonth: number;
  overdueBills: number;
  monthlySpending: number;
  autoPaymentsCount: number;
  walletBalance: number;
  currency: string;
}
