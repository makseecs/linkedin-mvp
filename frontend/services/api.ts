import { UserCreate, UserProfile, AuthResponse, UploadResponse, MatchRequest, ApiError } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Helper to get token from localStorage (client-side) or use provided token (server-side)
const getTokenInternal = (tokenOverride?: string): string | null => {
  if (tokenOverride) return tokenOverride;
  if (typeof window === 'undefined') {
    return null;
  }
  return localStorage.getItem('authToken');
};

// Helper for making requests
const request = async <T>(endpoint: string, options: RequestInit = {}, tokenOverride?: string): Promise<T> => {
  const token = getTokenInternal(tokenOverride);
  const headers: HeadersInit = {
    ...options.headers,
  };

  // Set Content-Type to application/json by default if not FormData
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });

  if (!response.ok) {
    let errorData: ApiError = { message: response.statusText };
    try {
      errorData = await response.json();
    } catch (e) {
      // If parsing JSON fails, stick with the statusText
    }
    // FastAPI often returns errors in `detail` field, which can be a string or an array of objects
    const errorMessage = typeof errorData.detail === 'string' 
      ? errorData.detail 
      : Array.isArray(errorData.detail) 
      ? errorData.detail.map(d => `${d.msg} (${d.type})`).join(', ')
      : errorData.message || 'API request failed';
    throw new Error(errorMessage);
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T; // Or handle as Promise<void> if preferred for such cases
  }
  return response.json() as Promise<T>;
};

// Auth functions
export const loginUser = async (credentials: URLSearchParams): Promise<AuthResponse> => {
  // Login doesn't use a token, it gets one. So no tokenOverride needed for its own fetch.
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: credentials,
  });

  if (!response.ok) {
    const errorData: ApiError = await response.json().catch(() => ({ message: response.statusText }));
    const errorMessage = typeof errorData.detail === 'string' 
      ? errorData.detail
      : Array.isArray(errorData.detail)
      ? errorData.detail.map(d => d.msg).join(', ')
      : errorData.message || 'Login failed';
    throw new Error(errorMessage);
  }

  const data = await response.json() as AuthResponse;
  if (data.access_token && typeof window !== 'undefined') {
    localStorage.setItem('authToken', data.access_token);
  }
  return data;
};

export const registerUser = (userData: UserCreate, tokenOverride?: string): Promise<{ message: string }> => {
  // Registration might be public or require a specific setup if it needs auth itself.
  // Assuming public for now, so tokenOverride might not be used by backend for this specific call.
  return request<{ message: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  }, tokenOverride); // Pass token if available/needed
};

export const logoutUser = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('authToken');
  }
  // Here you might want to redirect the user to the login page or update app state.
  // Example: window.location.href = '/login';
  // Or use Next.js router: router.push('/login');
};

export const getCurrentUserEmail = (): string | null => {
  const token = getTokenInternal();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1])); // Decode JWT payload
    return payload.sub; // 'sub' usually holds the user identifier (email in this case)
  } catch (error) {
    console.error("Failed to decode JWT:", error);
    logoutUser(); // If token is invalid, log out user
    return null;
  }
};


// User profile functions
export const getAllUsers = (tokenOverride?: string): Promise<UserProfile[]> => request<UserProfile[]>('/users/', {}, tokenOverride);

export const createUserProfile = (userData: UserProfile, tokenOverride?: string): Promise<UserProfile> => {
  // Backend POST /users now returns the created UserProfile object
  return request<UserProfile>('/users/', { 
    method: 'POST',
    body: JSON.stringify(userData),
  }, tokenOverride);
};

export const updateUserProfile = (email: string, userData: Partial<UserProfile>, tokenOverride?: string): Promise<UserProfile> => {
  // Backend PUT /users/{email} also returns the updated UserProfile object
  return request<UserProfile>(`/users/${email}`, { 
    method: 'PUT',
    body: JSON.stringify(userData),
  }, tokenOverride);
};

export const getUserProfile = (email: string, tokenOverride?: string): Promise<UserProfile> => request<UserProfile>(`/users/${email}`, {}, tokenOverride);

// File upload functions
const uploadFileInternal = async (endpoint: string, file: File, fieldName: string = 'file', tokenOverride?: string): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append(fieldName, file);
  
  return request<UploadResponse>(endpoint, {
    method: 'POST',
    body: formData, // Content-Type is set by browser for FormData
  }, tokenOverride);
};

export const uploadPhoto = (file: File, tokenOverride?: string): Promise<UploadResponse> => uploadFileInternal('/upload/photo', file, 'file', tokenOverride);
export const uploadCV = (file: File, tokenOverride?: string): Promise<UploadResponse> => uploadFileInternal('/upload/cv', file, 'file', tokenOverride);

// Match function
export const getMatches = (prompt: string, tokenOverride?: string): Promise<UserProfile[]> => {
  const payload: MatchRequest = { prompt };
  return request<UserProfile[]>('/match/', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, tokenOverride);
};

// User Deletion (Admin) - New function
export const deleteUser = (email: string, tokenOverride?: string): Promise<{ message: string }> => {
  return request<{ message: string }>(`/users/${email}`, { 
    method: 'DELETE',
  }, tokenOverride);
};
