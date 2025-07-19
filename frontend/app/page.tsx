"use client";

import { useEffect, useState, useMemo } from "react";
import ProfileCard from "../components/ProfileCard";
import { useSession, signIn } from "next-auth/react";
import { BarLoader } from "react-spinners";
import "../styles/globals.css";
import { UserProfile } from "../types";
import { getUserProfile, getAllUsers, getMatches } from "../services/api";

export default function Home() {
  const { data: session, status } = useSession();

  const [currentUserProfile, setCurrentUserProfile] =
    useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [filters, setFilters] = useState({ name: "", skill: "", lang: "all" });
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiMatches, setAiMatches] = useState<UserProfile[] | null>(null);
  const [isLoadingMyProfile, setIsLoadingMyProfile] = useState(true);
  const [isLoadingAllProfiles, setIsLoadingAllProfiles] = useState(true);
  const [isMatching, setIsMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  useEffect(() => {
    // const fetchMyProfile = async () => {
    //   if (!session?.user?.email) return;
    //   try {
    //     setIsLoadingMyProfile(true);
    //     const data = await getUserProfile(session.user.email);
    //     setCurrentUserProfile(data);
    //   } catch {
    //     setCurrentUserProfile(null);
    //   } finally {
    //     setIsLoadingMyProfile(false);
    //   }
    // };

    const fetchAllProfiles = async () => {
      try {
        setIsLoadingAllProfiles(true);
        const data = await getAllUsers();
        const filtered = session?.user?.email
          ? data.filter((p) => p.email !== session.user.email)
          : data;
        setAllProfiles(filtered);
      } catch {
        setAllProfiles([]);
      } finally {
        setIsLoadingAllProfiles(false);
      }
    };

    if (status === "authenticated") {
      //fetchMyProfile();
      fetchAllProfiles();
    } else if (status === "unauthenticated") {
      setIsLoadingMyProfile(false);
      setIsLoadingAllProfiles(false);
    }
  }, [status, session]);

  const handleAiMatch = async () => {
    if (!aiPrompt.trim()) return;
    try {
      setIsMatching(true);
      setAiMatches(null);
      setMatchError(null);
      const matches = await getMatches(aiPrompt);
      setAiMatches(matches);
      if (!matches.length)
        setMatchError("No profiles found matching your criteria.");
    } catch (error: any) {
      setMatchError(error.message || "Matching failed.");
    } finally {
      setIsMatching(false);
    }
  };

  const filteredProfiles = useMemo(() => {
    return allProfiles.filter(
      (u) =>
        (filters.lang === "all" || u.language === filters.lang) &&
        u.name.toLowerCase().includes(filters.name.toLowerCase()) &&
        (u.skills || [])
          .join(",")
          .toLowerCase()
          .includes(filters.skill.toLowerCase())
    );
  }, [allProfiles, filters]);

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <BarLoader color="var(--primary-color)" width={150} />
        <p className="mt-4 text-text-secondary">Loading application...</p>
      </div>
    );
  }

  return (
    <main className="flex flex-col md:flex-row gap-8">
      <div className="flex-1 space-y-12">
        {status === "unauthenticated" && (
          <section className="text-center card">
            <h1 className="text-4xl font-bold text-primary mb-4">
              Welcome to LinkedIn MVP
            </h1>
            <p className="text-xl text-text-secondary mb-8">
              Connect, share, and grow with professionals in your field.
            </p>
            <button
              onClick={() => signIn()}
              className="btn-primary text-lg px-8 py-3"
            >
              Sign In to Get Started
            </button>
          </section>
        )}

        {currentUserProfile && (
          <section className="card">
            <h2 className="text-3xl font-bold text-primary mb-6">My Profile</h2>
            <ProfileCard {...currentUserProfile} />
          </section>
        )}

        <section className="card">
          <h2 className="text-3xl font-bold text-primary mb-6">
            AI-Powered Matching
          </h2>
          <div className="space-y-4">
            <textarea
              id="aiPrompt"
              className="input w-full h-24"
              placeholder="Describe ideal candidate or needs..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              disabled={isMatching}
            />
            <button
              className="btn-primary"
              onClick={handleAiMatch}
              disabled={isMatching || !aiPrompt.trim()}
            >
              {isMatching ? "Finding Matches..." : "Find Best Matches"}
            </button>
            {matchError && (
              <p className="text-sm text-error mt-2">{matchError}</p>
            )}
            {aiMatches?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {aiMatches.map((profile) => (
                  <ProfileCard key={profile.email} {...profile} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Sidebar */}
      <aside className="w-full md:w-[300px] space-y-4">
        <h3 className="text-xl font-semibold text-primary mb-2">
          Other Professionals
        </h3>
        {isLoadingAllProfiles ? (
          <BarLoader color="var(--primary-color)" />
        ) : (
          filteredProfiles.map((profile) => (
            <div
              key={profile.email}
              className="flex items-center gap-3 border border-border-color rounded-lg p-3 bg-white"
            >
              <img
                src={profile.photoUrl || "/default-profile.png"}
                alt={profile.name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <p className="font-medium">{profile.name}</p>
                <p className="text-sm text-text-secondary">
                  {profile.headline}
                </p>
              </div>
            </div>
          ))
        )}
      </aside>
    </main>
  );
}
