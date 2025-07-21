import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { loginUser, getUserProfile } from "../../../services/api";
import { JWT } from "next-auth/jwt";
import { UserProfile } from "../../../types";

// Helper to parse JWT and extract user info
const parseJwt = (token: string) => {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch (e) {
    return null;
  }
};

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {
          label: "Email",
          type: "text",
          placeholder: "jsmith@example.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password required");
        }

        const formData = new URLSearchParams();
        formData.append("username", credentials.email);
        formData.append("password", credentials.password);

        const authResponse = await loginUser(formData);

        if (authResponse?.access_token) {
          const decoded = parseJwt(authResponse.access_token);
          if (!decoded) throw new Error("Invalid token received");

          return {
            id: decoded.sub,
            email: decoded.sub,
            name: decoded.name,
            role: decoded.role,
            isAdmin: decoded.role === "admin",
            accessToken: authResponse.access_token,
          };
        }

        return null;
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      // First login
      if (user) {
        const u = user as any;
        token.accessToken = u.accessToken as string;
        token.id = u.id as string;
        token.email = u.email as string;
        token.role = u.role as string;
        token.isAdmin = u.isAdmin as boolean;

        // Enrich token with profile name if not present
        if (user.accessToken && user.id && !token.name) {
          try {
            const profile: UserProfile = await getUserProfile(
              user.id,
              user.accessToken
            );
            if (profile) {
              token.name = profile.name;
              token.picture = profile.photoUrl;
            }
          } catch (e) {
            console.error("Error enriching token with user profile:", e);
          }
        } else if (user.name) {
          token.name = user.name;
        }
      }

      return token;
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken;
      const u = session.user as any;
      u.id = token.id;
      u.name = token.name;
      u.email = token.email;
      u.role = token.role;
      u.isAdmin = token.isAdmin;
      u.picture = token.picture;
      return session;
    },
  },
};

export default NextAuth(authOptions);
