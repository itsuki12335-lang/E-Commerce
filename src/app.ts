import express, {
  type Express,
  type Request,
  type Response,
  Router,
} from "express";
import { prisma } from "./config/prisma.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { errorHandlerMiddleware } from "./middlewares/errorHandler.js";
import { AppError } from "./utils/AppError.js";
export const app: Express = express();
// Tắt hiển thị version của framework
app.disable("x-powered-by");
// Giới hạn json chỉ được gửi tối đa 1mb
app.use(express.json({ limit: "1mb" }));
// Gán prefixUrl = 1 hàm nhận tiền tố với mọi Url
const routerAPI = Router();
// Bắt buộc mọi Url đều phải có api/v1 ở trước
app.use("/api/v1", routerAPI);
// Trong thực tế người ta tách thành 2 URL
// 1 URL check Server đã chạy chưa , 1 URL check Database đã được connect chưa
// Check Server đã chạy chưa
routerAPI.get("/health/live", (_req: Request, res: Response) => {
  return res.status(200).json({
    data: {
      status: "Ok",
      timestamp: new Date().toISOString(),
    },
  });
});
// Check Database đã được connect chưa
routerAPI.get("/health/ready", async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res
      .status(200)
      .json({ data: { status: "Ready", timestamp: new Date().toISOString() } });
  } catch (error) {
    console.error(error);
    throw new AppError({
      status: 503,
      title: "Service Unavailable",
      detail: "Cannot connect to database",
    });
  }
});

// Route này được gọi gần cuối nhằm đảm bảo tất cả các route trên đã được chạy qua
app.use(notFoundHandler);
// Route này được gọi cuối cùng nhằm handle lỗi có thể xảy ra
app.use(errorHandlerMiddleware);
