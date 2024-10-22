export interface Paging<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginationParams<T> {
  page: number;
  limit: number;
  search?: string;
  [key: string]: any;
  orderBy: keyof T | 'id';
  orderDir: 'asc' | 'desc';
}
