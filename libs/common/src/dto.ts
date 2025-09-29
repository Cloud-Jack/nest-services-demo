import { SortOrder } from './types';

export class PaginationDto {
  page?: number = 1;

  limit?: number = 10;

  sortBy?: string;

  sortOrder?: SortOrder = 'ASC';
}

export class ResponseDto<T> {
  success: boolean;

  message: string;

  data?: T | undefined;

  error?: string | undefined;

  timestamp: string;

  path: string;

  constructor(
    success: boolean,
    message: string,
    data?: T,
    error?: string,
    path?: string,
  ) {
    this.success = success;
    this.message = message;
    this.data = data;
    this.error = error;
    this.timestamp = new Date().toISOString();
    this.path = path ?? '';
  }
}
