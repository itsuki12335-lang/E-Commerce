import "dotenv/config";
import { z } from "zod";

/* 
1 object trong file .env
Lưu ý , tất cả các data trong file .env đều ở dạng chuỗi nên PORT dùng
.coerce.type : ngầm hiểu là parse input thành data type được chấm ở sau
ở đây set min max ngầm giới hạn port từ 1 đến 65535 
ở URL dùng refine để valid url có bắt đầu đúng định dạng không.Có thì ok , không thì
chạy lỗi
*/
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),
  PORT: z.coerce.number().int().min(1).max(65535),
  DB_DATABASE_URL: z
    .url()
    .refine(
      (data) =>
        data.startsWith("postgres://") || data.startsWith("postgresql://"),
      {
        error: "DB_DATABASE_URL must start with postgres:// or postgresql://",
      },
    ),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("15m"),
});
/*
EnvSchema là 1 bản thiết kế cho file env
Nếu nó đúng thì code dưới không chạy và sẽ được export ra ở biến env
nhưng nếu sai thì code sẽ quăng lỗi ở dòng 
console.error(z.flattenError(validateEnv.error).fieldErrors);
đồng thời dừng chương trình bằng process.exit(1)
 */
const validateEnv = EnvSchema.safeParse(process.env);
if (!validateEnv.success) {
  console.error("Environment Variable is invalid");
  console.error(z.flattenError(validateEnv.error).fieldErrors);
  process.exit(1);
}
export const env = Object.freeze(validateEnv.data);
