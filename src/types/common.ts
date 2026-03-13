/**
 * Common TypeScript Types
 * Shared types used across the application
 */

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// ============================================
// Service Result Types
// ============================================

export interface ServiceResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
  code?: string
}

export type AsyncServiceResult<T> = Promise<ServiceResult<T>>

// ============================================
// Database Common Types
// ============================================

export interface TimestampFields {
  created_at: string
  updated_at: string
}

export interface SoftDeleteFields extends TimestampFields {
  is_deleted: boolean
  deleted_at: string | null
}

export interface UserOwnedEntity {
  user_id: string
}

// ============================================
// Form & Validation Types
// ============================================

export interface ValidationError {
  field: string
  message: string
}

export interface FormState<T = unknown> {
  data: T
  errors: ValidationError[]
  isSubmitting: boolean
  isValid: boolean
}

// ============================================
// Loading & Error States
// ============================================

export type LoadingState = 'idle' | 'loading' | 'success' | 'error'

export interface AsyncState<T = unknown> {
  data: T | null
  loading: boolean
  error: string | null
}

export interface QueryState<T = unknown> extends AsyncState<T> {
  refetch: () => Promise<void>
  isRefetching: boolean
}

// ============================================
// Utility Types
// ============================================

export type Nullable<T> = T | null
export type Optional<T> = T | undefined
export type Maybe<T> = T | null | undefined

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

export type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Pick<T, Exclude<keyof T, Keys>> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>>
  }[Keys]

// ============================================
// Event Handler Types
// ============================================

export type EventHandler<T = void> = (event: T) => void
export type AsyncEventHandler<T = void> = (event: T) => Promise<void>

export type ChangeHandler<T = string> = (value: T) => void
export type AsyncChangeHandler<T = string> = (value: T) => Promise<void>

// ============================================
// Component Props Types
// ============================================

export interface BaseComponentProps {
  className?: string
  children?: React.ReactNode
}

export interface WithTestId {
  testId?: string
}

export interface WithAriaLabel {
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
}

// ============================================
// Date & Time Types
// ============================================

export type DateString = string // ISO 8601 format: YYYY-MM-DD
export type DateTimeString = string // ISO 8601 format: YYYY-MM-DDTHH:mm:ss.sssZ
export type TimeString = string // HH:mm:ss format

export interface DateRange {
  start: DateString
  end: DateString
}

// ============================================
// Sorting & Filtering Types
// ============================================

export type SortDirection = 'asc' | 'desc'

export interface SortConfig<T = string> {
  field: T
  direction: SortDirection
}

export interface FilterConfig<T = unknown> {
  field: string
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'like'
  value: T
}

// ============================================
// Pagination Types
// ============================================

export interface PaginationConfig {
  page: number
  pageSize: number
}

export interface PaginationMeta {
  currentPage: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

// ============================================
// ID Types (for type safety)
// ============================================

export type UserId = string & { readonly __brand: 'UserId' }
export type HabitId = string & { readonly __brand: 'HabitId' }
export type AchievementId = string & { readonly __brand: 'AchievementId' }
export type BadgeId = string & { readonly __brand: 'BadgeId' }

// Type guards
export const isUserId = (id: string): id is UserId => typeof id === 'string' && id.length > 0
export const isHabitId = (id: string): id is HabitId => typeof id === 'string' && id.length > 0

// ============================================
// Error Types
// ============================================

export interface AppError {
  code: string
  message: string
  details?: unknown
  timestamp: string
}

export class ValidationException extends Error {
  constructor(
    public errors: ValidationError[],
    message = 'Validation failed'
  ) {
    super(message)
    this.name = 'ValidationException'
  }
}

export class NotFoundException extends Error {
  constructor(
    public resource: string,
    public id: string,
    message?: string
  ) {
    super(message || `${resource} with id ${id} not found`)
    this.name = 'NotFoundException'
  }
}

export class UnauthorizedException extends Error {
  constructor(message = 'Unauthorized') {
    super(message)
    this.name = 'UnauthorizedException'
  }
}

// ============================================
// Feature Flag Types
// ============================================

export interface FeatureFlags {
  [key: string]: boolean
}

export type FeatureFlagKey = keyof FeatureFlags

// ============================================
// Analytics Event Types
// ============================================

export interface AnalyticsEvent {
  name: string
  properties?: Record<string, unknown>
  timestamp: DateTimeString
  userId?: UserId
}

// ============================================
// Notification Types
// ============================================

export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}
