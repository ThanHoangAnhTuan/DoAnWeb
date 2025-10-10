type ErrorCodeMap = {
  [key: number]: {
    httpStatus: number;
    message: string;
  };
};
const ERROR_MAP: ErrorCodeMap = {};

ERROR_MAP[20000] = { httpStatus: 200, message: "OK" };
ERROR_MAP[20100] = { httpStatus: 201, message: "Created" };
ERROR_MAP[20400] = { httpStatus: 204, message: "No Content" };
ERROR_MAP[40000] = { httpStatus: 400, message: "Bad Request" };
ERROR_MAP[40400] = { httpStatus: 404, message: "Not Found" };
ERROR_MAP[50000] = { httpStatus: 500, message: "Internal Server Error" };

export const statusCodes = ERROR_MAP;