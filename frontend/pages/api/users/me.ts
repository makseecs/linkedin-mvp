import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]'; // Path to your NextAuth options
import {
  getUserProfile,
  createUserProfile,
  updateUserProfile,
  uploadPhoto,
  uploadCV,
} from '../../../services/api'; // Adjust path
import formidable from 'formidable';
import fs from 'fs';
import { ApiError, UserProfile } from '../../../types';

// Disable Next.js body parsing to allow formidable to handle it
export const config = {
  api: {
    bodyParser: false,
  },
};

const parseForm = (req: NextApiRequest): Promise<{ fields: formidable.Fields; files: formidable.Files }> => {
  return new Promise((resolve, reject) => {
    const form = formidable({ keepExtensions: true });
    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      resolve({ fields, files });
    });
  });
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);

  if (!session || !session.user?.email || !session.accessToken) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const userEmail = session.user.email;
  const token = session.accessToken as string;

  try {
    if (req.method === 'GET') {
      try {
        const profile = await getUserProfile(userEmail, token); // Pass token to api.ts
        return res.status(200).json(profile);
      } catch (error: any) {
        if (error.message && error.message.toLowerCase().includes('not found')) {
          return res.status(404).json({ message: 'Profile not found. Please create one.' });
        }
        console.error('GET /api/users/me error:', error);
        return res.status(500).json({ message: (error as ApiError).message || 'Failed to fetch profile' });
      }
    } else if (req.method === 'POST' || req.method === 'PUT') {
      const { fields, files } = await parseForm(req);

      let photoUrl = fields.existingPhotoUrl?.[0] || ''; // Keep existing if not changed
      let cvUrl = fields.existingCvUrl?.[0] || '';

      if (files.photo) {
        const photoFile = files.photo[0] as formidable.File;
        const photoData = fs.readFileSync(photoFile.filepath);
        const photoBlob = new Blob([photoData], { type: photoFile.mimetype || 'application/octet-stream' });
        const uploadedPhoto = await uploadPhoto(new File([photoBlob], photoFile.originalFilename || 'photo', { type: photoFile.mimetype || undefined }), token);
        photoUrl = uploadedPhoto.url;
        fs.unlinkSync(photoFile.filepath); // Clean up temp file
      }

      if (files.cv) {
        const cvFile = files.cv[0] as formidable.File;
        const cvData = fs.readFileSync(cvFile.filepath);
        const cvBlob = new Blob([cvData], { type: cvFile.mimetype || 'application/octet-stream' });
        const uploadedCV = await uploadCV(new File([cvBlob], cvFile.originalFilename || 'cv.pdf', { type: cvFile.mimetype || undefined }), token);
        cvUrl = uploadedCV.url;
        fs.unlinkSync(cvFile.filepath); // Clean up temp file
      }
      
      // Ensure all fields are extracted as strings
      const name = fields.name?.[0] || session.user.name || userEmail; // Default to session name or email
      const headline = fields.headline?.[0] || '';
      const skillsRaw = fields.skills?.[0] || '';
      const skills = skillsRaw ? skillsRaw.split(',').map(s => s.trim()) : [];
      const experience = fields.experience?.[0] || '';
      const summary = fields.summary?.[0] || '';
      const language = fields.language?.[0] || 'en';

      const profileData: UserProfile = {
        name,
        email: userEmail, // Email should come from session, not form
        headline,
        skills,
        experience,
        summary,
        photoUrl,
        cvUrl,
        language,
      };
      
      let updatedProfile;
      if (req.method === 'POST') { // Create new profile
        updatedProfile = await createUserProfile(profileData, token);
        return res.status(201).json(updatedProfile);
      } else { // PUT: Update existing profile
        // For updateUserProfile, the backend's /users/{name} expects the 'name' in the URL.
        // We should use the user's current, authenticated name (or ID if backend changes) for this.
        // If name can be changed, this needs careful handling. Assuming 'userEmail' or a stable ID is preferred.
        // The current Python backend users.py uses `name` from the path.
        // If the name in profileData can differ from the path parameter, backend logic might need adjustment.
        // For now, using the name from the profile data, assuming it's the key or will be updated.
        updatedProfile = await updateUserProfile(profileData.name, profileData, token);
        return res.status(200).json(updatedProfile);
      }
    } else {
      res.setHeader('Allow', ['GET', 'POST', 'PUT']);
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error: any) {
    console.error(`${req.method} /api/users/me error:`, error.message, error.stack);
    // Check if formidable error or API error
    const errorMessage = (error as ApiError).message || error.detail || 'An unexpected error occurred.';
    const statusCode = error.status || (error.response?.status) || 500;
    return res.status(statusCode).json({ message: errorMessage });
  }
}
