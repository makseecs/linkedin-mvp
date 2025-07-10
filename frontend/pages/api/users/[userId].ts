import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { getUserProfile, updateUserProfile, deleteUser } from '../../../services/api'; // Adjust path
import { ApiError, UserProfile } from '../../../types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.accessToken || !session.user?.email) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const token = session.accessToken as string;
  const loggedInUserEmail = session.user.email;
  const loggedInUserIsAdmin = session.user.isAdmin;

  const { userId } = req.query; // This will be the 'name' for the Python backend

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ message: 'User identifier (name or ID) is required.' });
  }

  try {
    if (req.method === 'GET') {
      // Any authenticated user can attempt to get a profile
      const profile = await getUserProfile(userId, token);
      return res.status(200).json(profile);
    } else if (req.method === 'PUT') {
      // Only admin can update arbitrary users, or user can update their own (but /me is preferred for self)
      // For simplicity, this route is admin-only for updates. Self-updates go to /api/users/me.
      if (!loggedInUserIsAdmin) {
        return res.status(403).json({ message: 'Forbidden: Admin access required for updating other users.' });
      }
      
      // Ensure req.body is parsed if not using formidable (e.g. for JSON body)
      // If this route also needs to handle FormData for admins updating photo/cv, formidable logic from /me would be needed.
      // Assuming JSON body for admin updates for now.
      const updatedData = req.body as Partial<UserProfile>;
      
      // Admin might update any field, but `email` should generally not be changed this way or match `userId` if it's email.
      // Backend's PUT /users/{name} uses name from path.
      const updatedProfile = await updateUserProfile(userId, updatedData, token);
      return res.status(200).json(updatedProfile);

    } else if (req.method === 'DELETE') {
      if (!loggedInUserIsAdmin) {
        return res.status(403).json({ message: 'Forbidden: Admin access required.' });
      }
      // Prevent admin from deleting themselves via this route (should use account management if that's a feature)
      if (userId === loggedInUserEmail || (session.user.name && userId === session.user.name)) {
         return res.status(400).json({ message: 'Cannot delete your own account via this admin route.' });
      }

      await deleteUser(userId, token); // userId here is the name/identifier for the backend
      return res.status(200).json({ message: `User ${userId} deleted successfully.` }); // Changed from 204 to allow message
    } else {
      res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error: any) {
    console.error(`${req.method} /api/users/${userId} error:`, error);
    const errorMessage = (error as ApiError).message || error.detail || 'An unexpected error occurred.';
    const statusCode = error.status || (error.response?.status) || 500;
    // Handle 404 specifically for GET
    if (req.method === 'GET' && (error.message?.toLowerCase().includes('not found') || statusCode === 404)) {
        return res.status(404).json({ message: `User ${userId} not found.` });
    }
    return res.status(statusCode).json({ message: errorMessage });
  }
}
