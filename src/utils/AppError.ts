// Mô tả 1 lỗi cụ thể của từng trường dữ liệu (dùng khi validation có nhiều field sai cùng lúc).
export interface FieldError {
  field: string;
  message: string;
}
// Object tham số đầu vào cho constructor (dùng object thay vì nhiều tham số rời
// để tránh nhầm thứ tự khi gọi; `type` và `errors` là tùy chọn).
export interface AppErrorOptions {
  status: number;
  title: string;
  detail: string;
  type?: string;
  errors?: FieldError[];
}
// Class lỗi nghiệp vụ dùng chung toàn hệ thống.
// Dùng `readonly` để thông tin lỗi sau khi tạo không bị ghi đè ngoài ý muốn.
export class AppError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly type: string;
  readonly isOperational: boolean;
  readonly errors?: FieldError[];
  constructor(options: AppErrorOptions) {
    super(options.detail);
    this.name = new.target.name;
    this.status = options.status;
    this.title = options.title;
    this.detail = options.detail;
    this.type = options.type ?? "about:blank";
    this.isOperational = true;
    this.errors = options.errors;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, new.target);
  }
}
