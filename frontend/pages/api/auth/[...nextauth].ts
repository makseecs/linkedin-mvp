import NextAuth, { AuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { loginUser, getUserProfile } from "../../../services/api" // Adjusted path
import { JWT } from "next-auth/jwt"
import { UserProfile } from "../../../types";

// Helper to parse JWT and extract data
const parseJwt = (token: string) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
};

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text", placeholder: "jsmith@example.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password required");
        }
        try {
          const formData = new URLSearchParams();
          formData.append('username', credentials.email);
          formData.append('password', credentials.password);
          
          // loginUser now expects URLSearchParams
          const authResponse = await loginUser(formData); 

          if (authResponse && authResponse.access_token) {
            // Decode token to get initial user info (sub, role)
            const decodedToken = parseJwt(authResponse.access_token);
            if (!decodedToken) throw new Error("Invalid token received");

            // Return a user object for NextAuth. This object will be available in jwt callback.
            // We don't have the full UserProfile here yet, just what's in the token.
            // The jwt callback will enrich this.
            return {
              id: decodedToken.sub, // Typically email or user ID
              email: decodedToken.sub,
              name: decodedToken.name, // If name is in token, otherwise fetch in jwt callback
              role: decodedToken.role,
              isAdmin: decodedToken.role === 'admin',
              accessToken: authResponse.access_token,
            };
          }
          return null; // Login failed
        } catch (error: any) {
          console.error("Authorize error:", error);
          // Ensure the error message is passed to the client
          throw new Error(error.message || "Authentication failed");
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
    // error: '/auth/error', // Optional: custom error page
  },
  callbacks: {
    async jwt({ token, user, account }) {
      // Initial sign in
      if (account && user) {
        token.accessToken = user.accessToken ?? undefined; // Persist accessToken from user object (returned by authorize)
        token.id = user.id; // user.id is email from decoded token's sub
        token.email = user.email;
        token.role = user.role;
        token.isAdmin = user.role === 'admin';
        
        // Attempt to fetch full user profile details to enrich the token if not already present
        // Assuming user.name might not be in the initial JWT from backend login
        if (user.accessToken && user.id && !token.name) {
          try {
            // Temporarily set the token for getUserProfile to use (as it reads from localStorage)
            // This is a bit of a hack for server-side context. Ideally, api.ts would allow passing token.
            const originalToken = localStorage.getItem('authToken');
            localStorage.setItem('authToken', user.accessToken as string);
            
            const userProfile: UserProfile = await getUserProfile(user.id as string); // Fetch by email/id
            
            if (originalToken) localStorage.setItem('authToken', originalToken);
            else localStorage.removeItem('authToken');

            if (userProfile) {
              token.name = userProfile.name;
              token.picture = userProfile.photoUrl; // NextAuth standard field for avatar
              // Any other profile fields to add to token
            }
          } catch (e) {
            console.error("Error fetching user profile for JWT:", e);
            // Keep basic token info even if profile fetch fails
          }
        } else if (user) {
            token.name = user.name; // If name was in initial token
        }
      }
      return token;
    },
    async session({ session, token }: { session: any, token: JWT }) {
      // Send properties to the client, like an access_token and user details from the token.
      session.accessToken = token.accessToken;
      session.user.id = token.id;
      session.user.name = token.name;
      session.user.email = token.email;
      session.user.role = token.role;
      session.user.isAdmin = token.isAdmin;
      session.user.picture = token.picture; // For avatar
      return session;
    },
  },
};

export default NextAuth(authOptions);
