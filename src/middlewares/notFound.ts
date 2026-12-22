import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const err = new AppError({
    status: 404,
    title: "Not Found",
    detail: `Route ${req.method} ${req.originalUrl} not found`,
  });
  next(err);
};
