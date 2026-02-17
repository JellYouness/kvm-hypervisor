import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seed...");

  const defaultAdminPassword = process.env.ADMIN_DEFAULT_PASSWORD || "admin123";
  const defaultViewerPassword =
    process.env.VIEWER_DEFAULT_PASSWORD || "viewer123";

  // Create admin user if not exists
  const existingAdmin = await prisma.user.findUnique({
    where: { username: "admin" },
  });

  if (!existingAdmin) {
    const adminHash = await bcrypt.hash(defaultAdminPassword, 10);
    const admin = await prisma.user.create({
      data: {
        username: "admin",
        email: "admin@kvm-hypervisor.local",
        passwordHash: adminHash,
        role: UserRole.admin,
      },
    });
    console.log("✅ Admin user created successfully!");
    console.log(`   Username: ${admin.username}`);
    console.log(`   Email: ${admin.email}`);
    console.log(`   Role: ${admin.role}`);
    console.log(`   ⚠️  Default password: ${defaultAdminPassword}`);
  } else {
    console.log("✅ Admin user already exists, skipping creation.");
  }

  // Create viewer user if not exists
  const existingViewer = await prisma.user.findUnique({
    where: { username: "viewer" },
  });

  if (!existingViewer) {
    const viewerHash = await bcrypt.hash(defaultViewerPassword, 10);
    const viewer = await prisma.user.create({
      data: {
        username: "viewer",
        email: "viewer@kvm-hypervisor.local",
        passwordHash: viewerHash,
        role: UserRole.viewer,
      },
    });
    console.log("✅ Viewer user created successfully!");
    console.log(`   Username: ${viewer.username}`);
    console.log(`   Email: ${viewer.email}`);
    console.log(`   Role: ${viewer.role}`);
    console.log(`   ⚠️  Default password: ${defaultViewerPassword}`);
  } else {
    console.log("✅ Viewer user already exists, skipping creation.");
  }

  console.log("   ⚠️  Please change passwords after first login!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
