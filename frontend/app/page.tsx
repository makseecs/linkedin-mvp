"use client";

import { useEffect, useState, useMemo } from "react";
import ProfileCard from "../components/ProfileCard";
import { useSession, signIn } from "next-auth/react";
//import { getToken } from "next-auth/jwt";
import { BarLoader } from "react-spinners";
import "../styles/globals.css";
import { UserProfile } from "../types";
import { getUserProfile, getAllUsers } from "../services/api";
import ChatBox from "../components/ChatBox";

export default function Home() {
  const { data: session, status } = useSession();
  const [currentUserProfile, setCurrentUserProfile] =
    useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [filters, setFilters] = useState({ name: "", skill: "", lang: "all" });
  const [isLoadingMyProfile, setIsLoadingMyProfile] = useState(true);
  const [isLoadingAllProfiles, setIsLoadingAllProfiles] = useState(true);
  const [chatMessages, setChatMessages] = useState<
    { sender: string; text: string }[]
  >([]);

  useEffect(() => {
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
      fetchAllProfiles();
    } else if (status === "unauthenticated") {
      setIsLoadingMyProfile(false);
      setIsLoadingAllProfiles(false);
    }
  }, [status, session]);

  const handleAiChat = async (
    messagesForSend: { sender: string; text: string }[]
  ): Promise<string> => {
    setChatMessages(messagesForSend);
    try {
      //const token = await getToken({ req: undefined, raw: true }); // undefined because it's client-side
      console.log("Sending messages:", messagesForSend);
      console.log("Session:", session);

      const token = session?.accessToken;
      if (!token) {
        const failMsg = "You must be signed in to use AI chat.";
        setChatMessages((prev) => [...prev, { sender: "bot", text: failMsg }]);
        return failMsg;
      }

      const res = await fetch("http://localhost:8000/match/ai-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages: messagesForSend }),
      });

      const data = await res.json();
      const reply = data.response || data.error || "No response.";

      console.log("Raw AI chat response:", data);

      setChatMessages((prev) => [...prev, { sender: "bot", text: reply }]);
      return reply;
    } catch (err) {
      console.error("AI chat error:", err);
      const failMsg = "Failed to get a response.";
      setChatMessages((prev) => [...prev, { sender: "bot", text: failMsg }]);
      return failMsg;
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

        <section id="ai-chat-section" className="card">
          <h2 className="text-3xl font-bold text-primary mb-6">
            AI Chat Matching
          </h2>
          <ChatBox onSend={handleAiChat} />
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
