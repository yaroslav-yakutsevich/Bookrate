import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: "USER" | "ADMIN";
    username?: string;
  }
  interface Session {
    user: {
      id: string;
      role: "USER" | "ADMIN";
      username: string;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: "USER" | "ADMIN";
    username?: string;
  }
}
