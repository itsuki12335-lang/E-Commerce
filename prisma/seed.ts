import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

const USERS = [
  {
    email: "admin123@gmail.com",
    password: "Admin@123456",
    fullName: "Admin Store",
    role: Role.ADMIN,
  },
  {
    email: "vana@gmail.com",
    password: "User@123456",
    fullName: "Nguyen Van A",
    role: Role.USER,
  },
];

const CATEGORIES = [
  { name: "Laptops", slug: "laptops" },
  { name: "Smartphones", slug: "smartphones" },
  { name: "Accessories", slug: "accessories" },
  { name: "Audio", slug: "audio" },
];

const PRODUCTS = [
  {
    categorySlug: "laptops",
    name: "ThinkPad X1 Carbon Gen 12",
    slug: "thinkpad-x1-carbon-gen-12",
    description: "Ultrabook doanh nhân mỏng nhẹ, màn hình 14 inch 2.8K OLED.",
    price: "36990000.00",
    stock: 8,
  },
  {
    categorySlug: "laptops",
    name: "MacBook Air M3 13 inch",
    slug: "macbook-air-m3-13-inch",
    description: "Chip Apple M3, RAM 16GB, SSD 512GB, pin cả ngày.",
    price: "28990000.00",
    stock: 12,
  },
  {
    categorySlug: "laptops",
    name: "ASUS ROG Zephyrus G14",
    slug: "asus-rog-zephyrus-g14",
    description: "Laptop gaming gọn nhẹ, RTX 4060, màn hình 120Hz.",
    price: "39490000.00",
    stock: 1, // Phục vụ test concurrency checkout khi stock = 1 (Milestone 5)
  },
  {
    categorySlug: "smartphones",
    name: "iPhone 16 Pro 256GB",
    slug: "iphone-16-pro-256gb",
    description: "Khung titan, chip A18 Pro, camera tele 5x.",
    price: "29990000.00",
    stock: 15,
  },
  {
    categorySlug: "smartphones",
    name: "Samsung Galaxy S25 Ultra",
    slug: "samsung-galaxy-s25-ultra",
    description: "Màn hình Dynamic AMOLED 2X, bút S Pen tích hợp.",
    price: "31490000.00",
    stock: 10,
  },
  {
    categorySlug: "smartphones",
    name: "Xiaomi 14T Pro",
    slug: "xiaomi-14t-pro",
    description: "Camera Leica, sạc nhanh 120W, màn hình 144Hz.",
    price: "15990000.00",
    stock: 2,
  },
  {
    categorySlug: "accessories",
    name: "Bàn phím cơ Keychron Q1 Pro",
    slug: "keychron-q1-pro",
    description:
      "Layout 75%, khung nhôm CNC, kết nối không dây Bluetooth/Type-C.",
    price: "4290000.00",
    stock: 20,
  },
  {
    categorySlug: "accessories",
    name: "Chuột Logitech MX Master 3S",
    slug: "logitech-mx-master-3s",
    description:
      "Chuột công thái học không dây, cảm biến 8000 DPI, click yên tĩnh.",
    price: "2390000.00",
    stock: 25,
  },
  {
    categorySlug: "audio",
    name: "Sony WH-1000XM5",
    slug: "sony-wh-1000xm5",
    description: "Tai nghe chụp tai chống ồn chủ động ANC, pin 30 giờ.",
    price: "7490000.00",
    stock: 14,
  },
  {
    categorySlug: "audio",
    name: "AirPods Pro 2 USB-C",
    slug: "airpods-pro-2-usb-c",
    description:
      "Chống ồn chủ động, âm thanh không gian, hộp sạc MagSafe USB-C.",
    price: "5690000.00",
    stock: 18,
  },
];
async function main() {
  console.log("Seeding to Database");
  for (const user of USERS) {
    const passwordHash = await argon2.hash(user.password);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        passwordHash: passwordHash,
      },
    });
  }
  const categoryIds: Record<string, string> = {};
  for (const category of CATEGORIES) {
    const exist = await prisma.category.findFirst({
      where: { slug: category.slug, deletedAt: null },
    });
    if (exist) {
      categoryIds[exist.slug] = exist.id;
    } else {
      const created = await prisma.category.create({
        data: { name: category.name, slug: category.slug },
      });
      categoryIds[created.slug] = created.id;
    }
  }
  for (const product of PRODUCTS) {
    const exist = await prisma.product.findFirst({
      where: { slug: product.slug, deletedAt: null },
    });
    if (exist) {
      continue;
    } else {
      const check = categoryIds[product.categorySlug];
      if (!check) {
        throw new Error("Cannot found Product , adding .....");
      }
      await prisma.product.create({
        data: {
          name: product.name,
          price: product.price,
          slug: product.slug,
          description: product.description,
          stock: product.stock,
          categoryId: check,
        },
      });
    }
  }
}
main()
  .catch((err) => {
    console.error("Seed Failed: ", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
