"use client";

import { useEffect, useState, useMemo } from "react";
import ProfileCard from "../components/ProfileCard"; // Adjusted path
import { FileUploader } from "../components/FileUploader"; // Adjusted path
import { useSession, signIn } from 'next-auth/react';
import { BarLoader } from 'react-spinners';
import '../styles/globals.css'; // Ensure global styles are imported
// Define a more specific User type based on expected data from API
interface UserProfile {
  id: string; // Assuming profiles have unique IDs
  name: string;
  headline: string;
  skills: string[];
  photoUrl?: string; // Optional
  cvUrl?: string; // Optional
  language?: string; // Optional
  // Add other fields that might come from your API like email, summary etc.
}

export default function Home() {
  const { data: session, status } = useSession();

  // State for current user's profile data for editing/creation
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editHeadline, setEditHeadline] = useState('');
  const [editSkills, setEditSkills] = useState(''); // Comma-separated string
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [editCv, setEditCv] = useState<File | null>(null);
  const [editLanguage, setEditLanguage] = useState('en');


  // State for list of all profiles, filters, and AI matching
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [filters, setFilters] = useState({ name: "", skill: "", lang: "all" });
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiMatches, setAiMatches] = useState<string | null>(null); // Store AI match results

  // Loading and error/success states
  const [isLoadingMyProfile, setIsLoadingMyProfile] = useState(true);
  const [isLoadingAllProfiles, setIsLoadingAllProfiles] = useState(true);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);


  // Fetch current user's profile
  const fetchMyProfile = async () => {
    if (!session) { // Check if session exists
      setIsLoadingMyProfile(false);
      return;
    }
    setIsLoadingMyProfile(true);
    try {
      const res = await fetch('/api/users/me'); // Use relative path for API endpoint
      if (res.ok) {
        const data: UserProfile = await res.json();
        setCurrentUserProfile(data);
        setEditName(data.name || '');
        setEditHeadline(data.headline || '');
        setEditSkills(data.skills?.join(', ') || '');
        setEditLanguage(data.language || 'en');
      } else {
        console.error('Failed to fetch user profile:', res.statusText);
        // If profile doesn't exist (e.g. 404), allow creation
        if(res.status === 404) setCurrentUserProfile(null);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setIsLoadingMyProfile(false);
    }
  };

  // Fetch all users' profiles
  const fetchAllProfiles = async () => {
    setIsLoadingAllProfiles(true);
    try {
      // Corrected API endpoint to relative path
      const res = await fetch("/api/users");
      if (res.ok) {
        const data: UserProfile[] = await res.json();
        setAllProfiles(data);
      } else {
         console.error('Failed to fetch all profiles:', res.statusText);
      }
    } catch (error) {
      console.error('Error fetching all profiles:', error);
    } finally {
      setIsLoadingAllProfiles(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') {
      fetchMyProfile();
      fetchAllProfiles();
    } else if (status === 'unauthenticated') {
      setIsLoadingMyProfile(false);
      setIsLoadingAllProfiles(false);
      // Clear data if user logs out
      setCurrentUserProfile(null);
      setAllProfiles([]);
    }
  }, [status, session]);


  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    setIsUpdatingProfile(true);
    setUpdateError(null);
    setUpdateSuccess(null);

    const formData = new FormData();
    formData.append('name', editName);
    formData.append('headline', editHeadline);
    formData.append('skills', editSkills); // Server should handle splitting this
    formData.append('language', editLanguage);
    if (editPhoto) formData.append('photo', editPhoto);
    if (editCv) formData.append('cv', editCv);

    try {
      // Use PUT for update, or POST if creating for the first time (backend needs to handle this)
      const method = currentUserProfile ? 'PUT' : 'POST';
      const res = await fetch('/api/users/me', { method, body: formData });

      if (res.ok) {
        const updatedProfile: UserProfile = await res.json();
        setCurrentUserProfile(updatedProfile);
        setEditName(updatedProfile.name || '');
        setEditHeadline(updatedProfile.headline || '');
        setEditSkills(updatedProfile.skills?.join(', ') || '');
        setEditLanguage(updatedProfile.language || 'en');
        setEditPhoto(null);
        setEditCv(null);
        setUpdateSuccess(currentUserProfile ? 'Profile updated successfully!' : 'Profile created successfully!');
        fetchAllProfiles(); // Refresh all profiles list as own profile might be new/updated
      } else {
        const errorData = await res.json();
        setUpdateError(errorData.message || `Failed to ${currentUserProfile ? 'update' : 'create'} profile.`);
      }
    } catch (error) {
      console.error(`Error ${currentUserProfile ? 'updating' : 'creating'} profile:`, error);
      setUpdateError(`An unexpected error occurred. Please try again.`);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle AI Matching
  const handleAiMatch = async () => {
    if (!aiPrompt.trim()) {
      setMatchError("Please enter a prompt for AI matching.");
      return;
    }
    setIsMatching(true);
    setAiMatches(null);
    setMatchError(null);
    try {
      // Corrected API endpoint to relative path
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiMatches(data.matches || "No specific matches found based on your prompt.");
      } else {
        const errorData = await res.json();
        setMatchError(errorData.message || "AI matching failed. Please try again.");
      }
    } catch (error) {
      console.error('Error during AI match:', error);
      setMatchError("An unexpected error occurred during AI matching.");
    } finally {
      setIsMatching(false);
    }
  };

  // Memoized filtered list of profiles (excluding current user's profile from "Other Profiles")
  const filteredProfiles = useMemo(() => {
    return allProfiles
      .filter(p => p.id !== currentUserProfile?.id) // Exclude current user
      .filter(
        (u) =>
          (filters.lang === "all" || u.language === filters.lang) &&
          u.name.toLowerCase().includes(filters.name.toLowerCase()) &&
          (u.skills || []).join(",").toLowerCase().includes(filters.skill.toLowerCase())
      );
  }, [allProfiles, filters, currentUserProfile?.id]);


  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150} />
        <p className="mt-4 text-text-secondary">Loading application...</p>
      </div>
    );
  }

  return (
    <main className="space-y-12">
      {status === 'unauthenticated' && (
         <section className="text-center card">
          <h1 className="text-4xl font-bold text-primary mb-4">Welcome to LinkedIn MVP</h1>
          <p className="text-xl text-text-secondary mb-8">
            Connect, share, and grow with professionals in your field.
          </p>
          <button onClick={() => signIn()} className="btn-primary text-lg px-8 py-3">
            Sign In to Get Started
          </button>
        </section>
      )}

      {session && (
        <>
          {/* My Profile Section - Create/Update */}
          <section id="my-profile-section" className="card">
            <h2 className="text-3xl font-bold text-primary mb-6">
              {currentUserProfile ? 'My Profile' : 'Create Your Profile'}
            </h2>
            {isLoadingMyProfile ? (
              <div className="flex flex-col items-center justify-center py-8">
                <BarLoader color="var(--primary-color)" width={100} />
                <p className="mt-3 text-text-secondary">Loading your profile...</p>
              </div>
            ) : currentUserProfile ? (
              <div className="mb-6">
                <ProfileCard {...currentUserProfile} />
              </div>
            ) : (
               <p className="text-text-secondary italic mb-4">You haven&apos;t created a profile yet. Fill out the form below to get started!</p>
            )}

            <form onSubmit={handleProfileUpdate} className="space-y-6">
              <h3 className="text-xl font-semibold text-text-primary border-b border-border-color pb-2">
                {currentUserProfile ? 'Update Your Information' : 'Enter Your Details'}
              </h3>

              {updateError && <div className="bg-red-100 border-l-4 border-error text-error p-4" role="alert"><p>{updateError}</p></div>}
              {updateSuccess && <div className="bg-green-100 border-l-4 border-success text-green-700 p-4" role="alert"><p>{updateSuccess}</p></div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="editName" className="block text-sm font-medium text-text-secondary mb-1">Full Name</label>
                  <input id="editName" type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="input" required />
                </div>
                <div>
                  <label htmlFor="editHeadline" className="block text-sm font-medium text-text-secondary mb-1">Headline (e.g., Software Engineer at XYZ)</label>
                  <input id="editHeadline" type="text" value={editHeadline} onChange={(e) => setEditHeadline(e.target.value)} className="input" required />
                </div>
              </div>
              <div>
                <label htmlFor="editSkills" className="block text-sm font-medium text-text-secondary mb-1">Skills (comma-separated, e.g., React, Node.js, Python)</label>
                <input id="editSkills" type="text" value={editSkills} onChange={(e) => setEditSkills(e.target.value)} className="input" placeholder="JavaScript, Project Management, ..." />
              </div>
               <div>
                <label htmlFor="editLanguage" className="block text-sm font-medium text-text-secondary mb-1">Primary Language</label>
                <select id="editLanguage" value={editLanguage} onChange={e => setEditLanguage(e.target.value)} className="input">
                    <option value="en">English</option>
                    <option value="ar">Arabic</option>
                    {/* Add other languages as needed */}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Profile Photo</label>
                  <FileUploader
                    onFile={setEditPhoto}
                    label="Upload new photo (max 2MB, JPG/PNG)"
                    acceptedFileTypes={{ 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] }}
                    maxSize={2 * 1024 * 1024}
                  />
                  {editPhoto && <p className="text-xs text-green-600 mt-1">New photo: {editPhoto.name}</p>}
                  {currentUserProfile?.photoUrl && !editPhoto && <p className="text-xs text-text-secondary mt-1">Current photo will be kept.</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">CV (PDF only, max 5MB)</label>
                  <FileUploader
                    onFile={setEditCv}
                    label="Upload new CV (PDF, max 5MB)"
                    acceptedFileTypes={{ 'application/pdf': ['.pdf'] }}
                    maxSize={5 * 1024 * 1024}
                  />
                  {editCv && <p className="text-xs text-green-600 mt-1">New CV: {editCv.name}</p>}
                  {currentUserProfile?.cvUrl && !editCv && <p className="text-xs text-text-secondary mt-1">Current CV will be kept.</p>}
                </div>
              </div>
              <button type="submit" className="btn-primary w-full md:w-auto" disabled={isUpdatingProfile}>
                {isUpdatingProfile ? (
                   <div className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </div>
                ) : (currentUserProfile ? 'Update Profile' : 'Create Profile')}
              </button>
            </form>
          </section>

          {/* AI Matching Section */}
          <section id="ai-matching-section" className="card">
            <h2 className="text-3xl font-bold text-primary mb-6">AI-Powered Matching</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="aiPrompt" className="block text-sm font-medium text-text-secondary mb-1">
                  Describe the ideal candidate or project needs:
                </label>
                <textarea
                  id="aiPrompt"
                  className="input w-full h-24"
                  placeholder="e.g., 'Looking for a frontend developer with 5 years of React experience and knowledge of Next.js'"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={isMatching}
                />
              </div>
              <button className="btn-primary" onClick={handleAiMatch} disabled={isMatching || !aiPrompt.trim()}>
                {isMatching ? (
                  <div className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Finding Matches...
                  </div>
                ) : (
                  'Find Best Matches'
                )}
              </button>
              {matchError && <p className="text-sm text-error mt-2">{matchError}</p>}
              {aiMatches && (
                <div className="mt-6 p-4 bg-gray-50 border border-border-color rounded-md">
                  <h3 className="text-lg font-semibold text-text-primary mb-2">Matching Results:</h3>
                  <pre className="whitespace-pre-wrap text-sm text-text-secondary">{aiMatches}</pre>
                </div>
              )}
            </div>
          </section>

          {/* Other Profiles Section */}
          <section id="other-profiles-section">
            <h2 className="text-3xl font-bold text-primary mb-6">Discover Other Professionals</h2>
            <div className="card mb-6">
              <h3 className="text-xl font-semibold text-text-primary mb-4">Filter Profiles</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Search by name..."
                  className="input"
                  value={filters.name}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Search by skill..."
                  className="input"
                  value={filters.skill}
                  onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
                />
                <select
                  className="input"
                  value={filters.lang}
                  onChange={(e) => setFilters({ ...filters, lang: e.target.value })}
                >
                  <option value="all">All Languages</option>
                  <option value="en">English</option>
                  <option value="ar">Arabic</option>
                  {/* Add other languages as they become available */}
                </select>
              </div>
            </div>

            {isLoadingAllProfiles ? (
              <div className="flex flex-col items-center justify-center py-8">
                <BarLoader color="var(--primary-color)" width={100} />
                <p className="mt-3 text-text-secondary">Loading profiles...</p>
              </div>
            ) : filteredProfiles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredProfiles.map((userProfile) => (
                  <ProfileCard key={userProfile.id} {...userProfile} />
                ))}
              </div>
            ) : (
              <p className="text-text-secondary italic text-center py-8">
                No profiles match your current filters, or no other profiles are available.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
