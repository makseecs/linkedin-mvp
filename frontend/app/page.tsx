"use client";

import { useEffect, useState } from "react";
import ProfileCard from "../components/ProfileCard";

export default function Home() {
  type User = {
    name: string;
    headline: string;
    skills: string[];
    photoUrl: string;
    cvUrl: string;
    language: string;
  };

  const [users, setUsers] = useState<User[]>([]);
  const [filters, setFilters] = useState({ name: "", skill: "", lang: "all" });
  const [prompt, setPrompt] = useState("");
  const [matches, setMatches] = useState("");

  const fetchUsers = async () => {
    const res = await fetch("http://localhost:8000/users");
    const data = await res.json();
    setUsers(data);
  };

  const handleMatch = async () => {
    const res = await fetch("http://localhost:8000/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    setMatches(data.matches);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filtered = users.filter(
    (u) =>
      (filters.lang === "all" || u.language === filters.lang) &&
      u.name.toLowerCase().includes(filters.name.toLowerCase()) &&
      u.skills.join(",").toLowerCase().includes(filters.skill.toLowerCase())
  );

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-4">
      <h1 className="text-3xl font-bold">🔎 LinkedIn MVP</h1>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input
          placeholder="Search by name"
          className="input"
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
        />
        <input
          placeholder="Search by skill"
          className="input"
          onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
        />
        <select
          className="input"
          onChange={(e) => setFilters({ ...filters, lang: e.target.value })}
        >
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>
      </section>

      <section>
        <textarea
          className="input w-full"
          placeholder="AI prompt: Who can build a React app?"
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button className="btn-primary mt-2" onClick={handleMatch}>
          Find Best Matches
        </button>
        {matches && <pre className="mt-4 bg-gray-100 p-3">{matches}</pre>}
      </section>

      <h2 className="text-xl font-semibold mt-6">Profiles:</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((user, i) => (
          <div key={i}>
            <ProfileCard
              name={user.name}
              headline={user.headline}
              skills={user.skills}
              photoUrl={user.photoUrl}
              cvUrl={user.cvUrl}
              language={user.language}
            />
          </div>
        ))}
      </div>
    </main>
  );
}
