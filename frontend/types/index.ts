// This will be populated with TypeScript types shared between frontend components and API services.

// From backend/auth.py
export interface UserCreate {
  email: string;
  password: string;
}

// From backend/routes/users.py User model
export interface UserProfile {
  createdAt?: string; // ISO date string
  id?: string; // Unique identifier, typically the user's email or a generated ID
  name: string;
  headline: string;
  skills: string[];
  experience: string;
  summary: string;
  photoUrl?: string;
  cvUrl?: string;
  language?: string;
  // Frontend might also want to include email if it's part of the main user object it handles
  email?: string;
  role?: string;
}

// For the /auth/login response
export interface AuthResponse {
  access_token: string;
  token_type: string;
}

// For the /upload responses
export interface UploadResponse {
  url: string;
}

// For the /match request
export interface MatchRequest {
  prompt: string;
}

// For API error responses (standardizing how backend errors might look)
export interface ApiError {
  detail?: string | { msg: string; type: string }[]; // FastAPI error format
  message?: string; // General message
}
