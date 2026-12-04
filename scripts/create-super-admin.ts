import bcrypt from "bcryptjs";
import { connectToDatabase } from "../src/lib/mongodb";
import User from "../src/models/User";

async function createSuperAdmin() {
  const name = process.env.SUPER_ADMIN_NAME?.trim();
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error("Set SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD before running this command.");
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("SUPER_ADMIN_EMAIL must be a valid email address.");
  if (password.length < 12) throw new Error("SUPER_ADMIN_PASSWORD must contain at least 12 characters.");

  await connectToDatabase();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new Error("A user with that email already exists. No changes were made.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({ name, email, passwordHash, role: "Super Admin", isActive: true });
  console.log(`Super Admin created successfully for ${email}.`);
}

createSuperAdmin()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Unable to create Super Admin.");
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  });
