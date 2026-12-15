import type { UserRole } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessBody<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta: PaginationMeta | Record<string, unknown> | null;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  error: {
    code: string;
    details: unknown[];
  };
  requestId?: string;
}
