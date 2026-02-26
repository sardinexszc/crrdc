import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { getDriveOwnerEmail, saveDriveToken } from "@/utils/google/drive";

export const runtime = "nodejs";

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope: "openid email profile https://www.googleapis.com/auth/drive",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ account, profile }) {
      const email = profile?.email?.toLowerCase();
      if (!email || !email.endsWith("@clsu.edu.ph")) {
        return false;
      }

      const ownerEmail = getDriveOwnerEmail().toLowerCase();
      if (ownerEmail && email !== ownerEmail) {
        return false;
      }

      if (account?.refresh_token) {
        await saveDriveToken({
          email,
          refresh_token: account.refresh_token,
          access_token: account.access_token,
          expires_at: account.expires_at ? account.expires_at * 1000 : undefined,
        });
      }

      return true;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
});

export { handler as GET, handler as POST };
