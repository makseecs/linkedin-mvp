import 'next-auth';
import 'next-auth/jwt';

/**
 * Module augmentation for 'next-auth' types.
 * Allows us to add custom properties to the User, Session, and JWT objects.
 */

declare module 'next-auth' {
  /**
   * Returned by `useSession`, `getSession` and received as a prop on the `SessionProvider` React Context
   */
  interface Session {
    accessToken?: string; // Added for API calls from Next.js API routes
    user: {
      id?: string | null; // Usually email or unique ID from DB
      name?: string | null;
      email?: string | null;
      image?: string | null; // Standard NextAuth field for avatar
      role?: string | null;   // Custom field for user role
      isAdmin?: boolean | null; // Custom field for admin status
    };
  }

  /**
   * The shape of the user object returned in the OAuth providers' `profile` callback,
   * or the `user` object returned by the `CredentialsProvider`'s `authorize` callback.
   */
  interface User {
    id?: string | null;
    name?: string | null;
    email?: string | null;
    image?: string | null; // if using avatar
    role?: string | null;
    isAdmin?: boolean | null;
    accessToken?: string | null; // Token received from backend, passed to JWT callback
  }
}

declare module 'next-auth/jwt' {
  /** Returned by the `jwt` callback and `getToken`, when using JWT sessions */
  interface JWT {
    accessToken?: string;
    id?: string | null; // Corresponds to user's email or unique ID
    name?: string | null;
    email?: string | null;
    picture?: string | null; // Standard field in JWT for avatar
    role?: string | null;
    isAdmin?: boolean | null;
    // You can add any other properties you want to persist in the JWT
  }
}
