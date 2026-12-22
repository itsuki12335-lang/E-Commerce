import { env } from "./config/env.js";
import type { Server } from "node:http";
import { app } from "./app.js";
import { prisma } from "./config/prisma.js";
// Set trạng thái cho Server
let server: Server | undefined;
// Set cờ tắt cho Server
let isShuttingDown = false;
//Hàm khởi động Server
async function bootstrap() {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    server = app.listen(env.PORT, () => {
      console.log(`Server listening at port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }
}
// Hàm tắt nguồn Server
async function shutdown(signal: string) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(signal);
  setTimeout(() => {
    console.error("Forced shutdown after 10s timeout");
    process.exit(1);
  }, 10000).unref();
  if (server === undefined) {
    await prisma.$disconnect();
    process.exit(0);
  }
  server.close(async (closeErr) => {
    if (closeErr) {
      console.error("Error when closing the server:", closeErr);
    }
    await prisma.$disconnect();
    process.exit(closeErr ? 1 : 0);
  });
  // Đóng mọi tiến trình đang rảnh nhưng vẫn giữ kết nối Keep-Alive
  server?.closeIdleConnections();
}
//SIGINT và SIGTERM là 2 tín hiệu chuẩn (POSIX signals) mà hệ điều hành
// gửi đến một tiến trình đang chạy (như server Node.js của bạn)
//  để yêu cầu nó dừng lại.
//Lệnh ngắt của hệ thống
process.on("SIGTERM", async () => {
  await shutdown("SIGTERM");
});
// Lệnh ngắt của con người bằng Ctrl + C
process.on("SIGINT", async () => {
  await shutdown("SIGINT");
});
// Chạy server mỗi khi gọi class này
await bootstrap();
