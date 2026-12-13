import type { Role, User } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export interface CreateUserRecordInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async create(input: CreateUserRecordInput): Promise<User> {
    return prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role ?? "USER",
      },
    });
  }
}
