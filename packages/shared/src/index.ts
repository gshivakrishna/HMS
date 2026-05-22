export const Roles = {
  ADMIN: 'ADMIN',
  DOCTOR: 'DOCTOR',
  NURSE: 'NURSE',
  RECEPTIONIST: 'RECEPTIONIST',
  BILLING: 'BILLING',
} as const;
export type Role = (typeof Roles)[keyof typeof Roles];

export const AppointmentStatus = {
  SCHEDULED: 'SCHEDULED',
  CHECKED_IN: 'CHECKED_IN',
  IN_CONSULTATION: 'IN_CONSULTATION',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
} as const;
export type AppointmentStatusType = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const BedStatus = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  RESERVED: 'RESERVED',
  CLEANING: 'CLEANING',
  MAINTENANCE: 'MAINTENANCE',
} as const;
export type BedStatusType = (typeof BedStatus)[keyof typeof BedStatus];

export const InvoiceStatus = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  VOID: 'VOID',
} as const;
export type InvoiceStatusType = (typeof InvoiceStatus)[keyof typeof InvoiceStatus];

export const RealtimeEvents = {
  OPD_QUEUE_UPDATED: 'opd:queue:updated',
  APPOINTMENT_UPDATED: 'appointment:updated',
  BED_UPDATED: 'bed:updated',
  WARD_BOARD_UPDATED: 'ward:board:updated',
} as const;
