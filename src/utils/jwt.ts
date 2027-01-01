import jwt, { type SignOptions } from "jsonwebtoken";
import { Role } from "@prisma/client";
import { env } from "../config/env.js";
import { AppError } from "./AppError.js";
// Set 1 interface cho Payload
export interface AccessTokenPayload {
  sub: string;
  role: Role;
}
/* Theo lý thuyết 1 token web phải có 3 phần là
Header , Payload và Signature . Và nếu search Google sẽ thấy người ta viết
theo kiểu gán biến rồi call hàm base64URLEncoded 
Nhưng ở thư viện jwt gọi hàm sign nó sẽ làm full hết */
// Hàm này trả về 1 chuỗi token
export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
}
//Hàm này nhận vào 1 chuỗi token và so sánh
//Nếu đúng thì trả về sub , role theo đúng Interface đã cho
//Sai thì ném lỗi theo AppError
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    // Hàm verify trả về 1 chuỗi hoặc 1 JwtPayload
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.sub === "string" &&
      (decoded.role === Role.ADMIN || decoded.role === Role.USER)
    ) {
      return { sub: decoded.sub, role: decoded.role };
    } else {
      throw new AppError({
        status: 401,
        title: "Unauthorized",
        detail: "Invalid access token payload",
      });
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    } else {
      throw new AppError({
        status: 401,
        title: "Unauthorized",
        detail: "Invalid or expired access token",
      });
    }
  }
}
