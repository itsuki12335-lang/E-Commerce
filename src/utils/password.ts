import argon2 from "argon2";
// Hàm hash mật khẩu
export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, {
    type: argon2.argon2id,
    // argon2 co 3 kieu bao mat
    // Dung type và set thành argon2id vừa chống
    // GPU vừa chống Side-Channel
  });
}
// Hàm xác thực mật khẩu
// Trong hàm verify thì hash trước , plain sau
export async function verifyPassword(
  hashPassword: string,
  plainPassword: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hashPassword, plainPassword);
  } catch (err) {
    console.error(err);
    return false;
  }
}
