import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { getMatches } from '../../../services/api'; // Adjust path
import { ApiError, UserProfile } from '../../../types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.accessToken) {
    return res.status(401).json({ message: 'Unauthorized. Please log in to use the matching feature.' });
  }
  const token = session.accessToken as string;

  const { prompt } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
    return res.status(400).json({ message: 'Prompt is required and must be a non-empty string.' });
  }

  try {
    const matches: UserProfile[] = await getMatches(prompt, token);
    // The current frontend /app/page.tsx expects `data.matches` which is a string.
    // The Python backend /match endpoint returns a list of user profiles.
    // For now, returning the raw list of profiles. The frontend component will need adjustment.
    // A more sophisticated approach might involve the backend returning a text summary *and* the list.
    return res.status(200).json(matches); 
  } catch (error: any) {
    console.error('POST /api/match error:', error);
    const errorMessage = (error as ApiError).message || error.detail || 'An unexpected error occurred during matching.';
    const statusCode = error.status || (error.response?.status) || 500;
    return res.status(statusCode).json({ message: errorMessage });
  }
}
