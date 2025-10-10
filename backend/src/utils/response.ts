
import { Response } from 'express';
import { statusCodes } from './statusCodes';

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
  code: number;
  pagination?: PaginationInfo;
}

export const jsonResponse = <T>(
  res: Response,
  customCode: number,
  data: T | null,
  pagination?: PaginationInfo
) => {
  const statusInfo = statusCodes[customCode];

  if (!statusInfo) {
    const defaultError = statusCodes[50000];
    const response: ApiResponse<T> = {
      success: false,
      data: null,
      message: defaultError.message,
      code: 50000,
    };
    return res.status(defaultError.httpStatus).json(response);
  }

  const response: ApiResponse<T> = {
    success: statusInfo.httpStatus >= 200 && statusInfo.httpStatus < 300,
    data,
    message: statusInfo.message,
    code: customCode,
    ...(pagination && { pagination }),
  };

  res.status(statusInfo.httpStatus).json(response);
};
