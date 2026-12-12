
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User, { UserRole } from "../src/models/User";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);
const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);

    const users = [
      {
        name: "Alice",
        email: "alice@example.com",
        password: "Alice@123",
        role: UserRole.ADMIN,
      },
      {
        name: "Bob",
        email: "bob@example.com",
        password: "Bob@123",
        role: UserRole.EDITOR,
      },
      {
        name: "Charlie",
        email: "charlie@example.com",
        password: "Charlie@123",
        role: UserRole.EDITOR,
      },
      {
        name: "David",
        email: "david@example.com",
        password: "David@123",
        role: UserRole.VIEWER,
      },
    ];

    for (const user of users) {
      const passwordHash = await bcrypt.hash(user.password, 12);

      await User.findOneAndUpdate(
        { email: user.email },
        {
          $set: {
            name: user.name,
            passwordHash,
            role: user.role,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    console.log("Seed users initialized successfully");
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedUsers();
