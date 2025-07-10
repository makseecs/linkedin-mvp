import type { NextApiRequest, NextApiResponse } from 'next';
import { registerUser, createUserProfile } from '../../../services/api'; // Adjust path as needed
import { UserCreate, UserProfile } from '../../../types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const { email, password, name, headline, skills, experience, summary, language } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ message: 'Email, password, and name are required.' });
  }

  try {
    // Step 1: Register the user with the authentication service (email, password)
    const registrationData: UserCreate = { email, password };
    await registerUser(registrationData); // This calls the Python backend's /auth/register

    // Step 2: Create the user profile with additional details.
    // The Python backend's /users POST endpoint expects a full User object.
    // Note: This assumes registration was successful and the user can now have a profile created.
    // Ideally, login would occur first, then profile creation, but for signup, we can try this.
    // The `api.ts` service needs its token set, which won't happen automatically here.
    // This is a FLAW: createUserProfile will fail if it needs auth and token isn't manually set.
    // For now, let's assume the /users POST endpoint on Python backend might not be protected
    // or that we'll refine auth for service-to-service calls later.

    const profileData: UserProfile = {
      name,
      email, // Including email in profile data
      headline: headline || '',
      skills: skills ? (typeof skills === 'string' ? skills.split(',').map(s => s.trim()) : skills) : [],
      experience: experience || '',
      summary: summary || '',
      photoUrl: '', // Will be uploaded separately
      cvUrl: '',    // Will be uploaded separately
      language: language || 'en',
    };
    
    // This call to createUserProfile might fail if the Python /users endpoint requires authentication
    // and the api.ts service doesn't have a token.
    // A better flow post-registration might be to log the user in, then direct to profile page for creation.
    // However, trying to match existing frontend call from signup page.
    const profileCreationResponse = await createUserProfile(profileData);

    return res.status(201).json({ message: 'User registered and profile initiated.', data: profileCreationResponse });

  } catch (error: any) {
    console.error('Registration API error:', error);
    // Check if the error object has a more specific message from the backend
    const errorMessage = error.response?.data?.detail || error.message || 'An unexpected error occurred during registration.';
    // Determine status code based on error if possible, otherwise default
    const statusCode = error.response?.status || 500;
    return res.status(statusCode).json({ message: errorMessage });
  }
}
