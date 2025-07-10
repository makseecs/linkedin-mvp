import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { getAllUsers, createUserProfile } from '../../../services/api'; // createUserProfile for POST
import { ApiError, UserProfile } from '../../../types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.accessToken) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const token = session.accessToken as string;

  if (req.method === 'GET') {
    // Ensure only admins can get all users if that's the policy
    // The current session.user.isAdmin is populated from JWT.
    if (!session.user.isAdmin) {
        // return res.status(403).json({ message: 'Forbidden: Admin access required' });
        // For now, allowing any authenticated user to get all users, as per current frontend page.tsx
    }
    try {
      const users = await getAllUsers(token);
      return res.status(200).json(users);
    } catch (error: any) {
      console.error('GET /api/users error:', error);
      return res.status(500).json({ message: (error as ApiError).message || 'Failed to fetch users' });
    }
  } else if (req.method === 'POST') {
    // This handles the POST from signup page which sends name, email, password
    // This should ideally be /api/auth/register, but signup page calls /api/users
    // Re-routing or adjusting signup page is an option.
    // For now, let's make this behave like the new /api/auth/register for compatibility.
    
    const { email, name, headline, skills, experience, summary, language } = req.body;

    if (!email || !name) { // Password is not handled here, assume /auth/register did that
      return res.status(400).json({ message: 'Email and name are required for profile creation.' });
    }

    try {
      // This assumes user is already authenticated via NextAuth (e.g. after register+login)
      // and now wants to create their profile.
      // The `token` here is the session token of the (newly registered) user.
      const profileData: UserProfile = {
        name,
        email, // User's own email
        headline: headline || '',
        skills: skills ? (typeof skills === 'string' ? skills.split(',').map(s => s.trim()) : skills) : [],
        experience: experience || '',
        summary: summary || '',
        photoUrl: '', 
        cvUrl: '',    
        language: language || 'en',
      };
      
      const newProfile = await createUserProfile(profileData, token);
      return res.status(201).json(newProfile);

    } catch (error: any) {
      console.error('POST /api/users (profile creation) error:', error);
      const errorMessage = (error as ApiError).message || 'An unexpected error occurred during profile creation.';
      const statusCode = error.response?.status || 500;
      return res.status(statusCode).json({ message: errorMessage });
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
