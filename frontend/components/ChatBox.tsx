"use client";

import { useState, useEffect, useRef } from "react";

interface Message {
  sender: "user" | "bot";
  text: string;
}

export default function ChatBox({
  onSend,
}: {
  onSend: (messages: Message[]) => Promise<string>;
}) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { sender: "user", text: input };
    const updated: Message[] = [...messages, userMessage];
    setMessages(updated);
    setInput("");

    const botReply = await onSend(updated);
    setMessages((prev) => [...prev, { sender: "bot", text: botReply }]);
  };

  return (
    <div className="w-full max-w-7xl mx-auto bg-white border rounded-lg shadow-md flex flex-col h-[70vh]">
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-accent rounded-t-lg">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-lg max-w-3xl ${
              msg.sender === "user"
                ? "bg-primary text-white self-end"
                : "bg-white text-black self-start"
            }`}
          >
            {msg.text}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="flex gap-2 p-4 border-t">
        <input
          type="text"
          placeholder="Type your request..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="input flex-grow text-base px-4 py-3"
        />
        <button
          onClick={handleSend}
          className="btn-primary px-6 py-3 text-base"
        >
          Send
        </button>
      </div>
    </div>
  );
}
