"use client";

import { useEffect, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getSession } from "next-auth/react";
import ProfileCard from "../../components/ProfileCard";
import { FileUploader } from "../../components/FileUploader";
import { BarLoader } from "react-spinners";

interface UserProfileData {
  id: string;
  name: string;
  headline: string;
  skills: string[];
  photoUrl?: string;
  cvUrl?: string;
  language?: string;
  email?: string;
  experience?: string;
  summary?: string;
  dob?: string;
  gender?: string;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [summary, setSummary] = useState("");
  const [language, setLanguage] = useState("en");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      signIn();
    } else if (status === "authenticated") {
      fetchProfile();
    }
  }, [status]);

  const fetchProfile = async () => {
    setIsLoading(true);
    setError(null);

    const token = session?.accessToken;
    if (!token || !session?.user?.email) {
      setError("Unauthorized: missing session or token.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:8000/users/${session.user.email}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const data: UserProfileData = await res.json();
        setProfile(data);
        setName(data.name || "");
        setHeadline(data.headline || "");
        setSkills(data.skills?.join(", ") || "");
        setExperience(data.experience || "");
        setSummary(data.summary || "");
        setLanguage(data.language || "en");
        setDob(data.dob || "");
        setGender(data.gender || "");
      } else if (res.status === 404) {
        setProfile(null);
        if (session?.user?.name) setName(session.user.name);
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.message || "Failed to load profile.");
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
      setError("Error fetching your profile.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken) {
      setError("You must be signed in to update your profile.");
      return;
    }

    setIsUpdating(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append("name", name);
    formData.append("headline", headline);
    formData.append("skills", skills);
    formData.append("experience", experience);
    formData.append("summary", summary);
    formData.append("language", language);
    formData.append("dob", dob);
    formData.append("gender", gender);
    if (photoFile) formData.append("photo", photoFile);
    if (cvFile) formData.append("cv", cvFile);

    try {
      const res = await fetch("http://localhost:8000/users/me/form", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: formData,
      });

      if (res.ok) {
        const updatedProfile = await res.json();
        setProfile(updatedProfile);
        setSuccess("Profile updated successfully!");
        setPhotoFile(null);
        setCvFile(null);
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.message || "Failed to update profile.");
      }
    } catch (err) {
      console.error("Error submitting profile:", err);
      setError("An unexpected error occurred.");
    } finally {
      setIsUpdating(false);
    }
  };

  if (status === "loading" || (isLoading && status === "authenticated")) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150} />
        <p className="mt-4 text-text-secondary">Loading profile...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] card">
        <p className="text-text-secondary mb-4 text-lg">
          Please sign in to manage your profile.
        </p>
        <button onClick={() => signIn()} className="btn-primary px-6 py-2">
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section className="card">
        <h1 className="text-3xl font-bold text-primary mb-2">
          {profile ? "Manage Your Profile" : "Create Your Profile"}
        </h1>
        <p className="text-text-secondary mb-6">
          {profile
            ? "Update your professional information below."
            : "Fill in your details to create your professional presence."}
        </p>

        {profile && !isLoading && (
          <div className="mb-8 p-4 border border-border-color rounded-lg bg-accent/50">
            <h2 className="text-xl font-semibold text-text-primary mb-4">
              Current Profile Preview
            </h2>
            <ProfileCard {...profile} />
          </div>
        )}

        {!profile && !isLoading && status === "authenticated" && (
          <p className="text-text-secondary italic mb-6 bg-blue-50 p-4 rounded-md border border-blue-200">
            It looks like you don't have a profile yet. Complete the form below
            to create one.
          </p>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-100 border-l-4 border-error text-error p-4 rounded-md">
              <p className="font-medium">Error:</p>
              <p>{error}</p>
            </div>
          )}
          {success && (
            <div className="bg-green-100 border-l-4 border-success text-green-700 p-4 rounded-md">
              <p className="font-medium">Success:</p>
              <p>{success}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label
                htmlFor="profileName"
                className="block text-sm font-medium text-text-secondary mb-1"
              >
                Full Name
              </label>
              <input
                id="profileName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label
                htmlFor="profileHeadline"
                className="block text-sm font-medium text-text-secondary mb-1"
              >
                Headline
              </label>
              <input
                id="profileHeadline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profileSkills"
              className="block text-sm font-medium text-text-secondary mb-1"
            >
              Skills
            </label>
            <input
              id="profileSkills"
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="input"
              placeholder="e.g., React, Node.js"
            />
          </div>

          <div>
            <label
              htmlFor="profileSummary"
              className="block text-sm font-medium text-text-secondary mb-1"
            >
              Summary
            </label>
            <textarea
              id="profileSummary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="input h-28"
              placeholder="Brief professional summary..."
            ></textarea>
          </div>

          <div>
            <label
              htmlFor="profileExperience"
              className="block text-sm font-medium text-text-secondary mb-1"
            >
              Experience
            </label>
            <textarea
              id="profileExperience"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="input h-36"
              placeholder="Describe your experience..."
            ></textarea>
          </div>

          <div>
            <label
              htmlFor="profileLanguage"
              className="block text-sm font-medium text-text-secondary mb-1"
            >
              Language
            </label>
            <select
              id="profileLanguage"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="input"
            >
              <option value="en">English</option>
              <option value="ar">Arabic</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label
                htmlFor="profileDob"
                className="block text-sm font-medium text-text-secondary mb-1"
              >
                Date of Birth
              </label>
              <input
                id="profileDob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label
                htmlFor="profileGender"
                className="block text-sm font-medium text-text-secondary mb-1"
              >
                Gender
              </label>
              <select
                id="profileGender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="input"
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-border-color">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                Profile Photo
              </label>
              <FileUploader
                onFile={setPhotoFile}
                label="Upload new photo"
                acceptedFileTypes={{
                  "image/jpeg": [".jpg", ".jpeg"],
                  "image/png": [".png"],
                }}
                maxSize={2 * 1024 * 1024}
              />
              {photoFile && (
                <p className="text-xs text-green-600 mt-1">
                  New photo: {photoFile.name}
                </p>
              )}
              {profile?.photoUrl && !photoFile && (
                <a
                  href={profile.photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline mt-1 block"
                >
                  View current photo
                </a>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                CV (PDF)
              </label>
              <FileUploader
                onFile={setCvFile}
                label="Upload new CV"
                acceptedFileTypes={{ "application/pdf": [".pdf"] }}
                maxSize={5 * 1024 * 1024}
              />
              {cvFile && (
                <p className="text-xs text-green-600 mt-1">
                  New CV: {cvFile.name}
                </p>
              )}
              {profile?.cvUrl && !cvFile && (
                <a
                  href={profile.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline mt-1 block"
                >
                  View current CV
                </a>
              )}
            </div>
          </div>

          <div className="pt-5">
            <button
              type="submit"
              className="btn-primary w-full sm:w-auto min-w-[150px] flex items-center justify-center"
              disabled={isUpdating}
            >
              {isUpdating ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0..."
                    />
                  </svg>
                  Processing...
                </>
              ) : profile ? (
                "Save Changes"
              ) : (
                "Create Profile"
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
