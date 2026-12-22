import type { Request, Response, NextFunction } from "express";
import { AppError, type FieldError } from "../utils/AppError.js";
import { env } from "../config/env.js";
// Quy định kiểu của 1 Problem Details phục vụ cho hàm xử lí gửi lỗi bên dưới
interface ProblemDetails {
  status: number;
  title: string;
  detail: string;
  type: string;
  instance: string;
  errors?: FieldError[];
  stack?: string;
}
// Hàm gửi lỗi về phía Client
const sendProblem = (res: Response, problem: ProblemDetails) => {
  const result: ProblemDetails = {
    status: problem.status,
    title: problem.title,
    detail: problem.detail,
    type: problem.type,
    instance: problem.instance,
  };
  if (problem.errors && problem.errors.length > 0) {
    result.errors = problem.errors;
  }
  if (problem.stack) {
    result.stack = problem.stack;
  }
  res.status(result.status).type("application/problem+json").json(result);
};
// Hàm bắt lỗi
export const errorHandlerMiddleware = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Nếu đã gửi lỗi thì ko xử lí gì nữa
  if (res.headersSent) {
    return next(err);
  }
  // Nếu như là lỗi từ hệ thống thì trả về Client
  if (err instanceof AppError && err.isOperational === true) {
    const error: ProblemDetails = {
      status: err.status,
      title: err.title,
      detail: err.detail,
      type: err.type,
      errors: err.errors,
      // Đường link cụ thể của lỗi
      instance: req.originalUrl,
    };
    return sendProblem(res, error);
  }
  // Đoạn dưới xử lí lỗi từ bên ngoài mà hệ thống ko bắt được . Có thể là rớt mạng , mất kết nối
  // db ...
  if (
    err instanceof SyntaxError && // Kiểm tra xem input từ client có hợp lệ không
    "status" in err &&
    err.status === 400 &&
    "body" in err
  ) {
    return sendProblem(res, {
      status: 400,
      title: "Bad Request",
      detail: "Invalid JSON payload",
      type: "about:blank",
      instance: req.originalUrl,
    });
  }
  const isProd = env.NODE_ENV === "production";
  console.error(err); // In lỗi cho dev
  const result: ProblemDetails = {
    status: 500,
    title: "Internal Server Error",
    detail: isProd
      ? "An unexpected error occurred"
      : err instanceof Error
        ? err.message
        : "Unknown Error",
    stack: isProd ? undefined : err instanceof Error ? err.stack : undefined,
    type: "about:blank",
    instance: req.originalUrl,
  };
  return sendProblem(res, result);
};
