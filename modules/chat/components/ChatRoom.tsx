"use client";

import axios from "axios";
import { useCallback, useEffect, useState } from "react";

import ChatInput from "./ChatInput";
import ChatList from "./ChatList";
import ChatItemSkeleton from "./ChatItemSkeleton";

import { MessageProps } from "@/common/types/chat";
import useNotif from "@/hooks/useNotif";

const PUBLIC_MESSAGES_API = "/api/public/messages";

const normalizeMessage = (msg: any): MessageProps => ({
  id: String(msg.id || msg._id || Date.now()),
  name: msg.name || msg.senderName || "Anonymous",
  email: msg.email || "",
  image: msg.image,
  message: msg.message || "",
  is_author: Boolean(msg.is_author ?? msg.isAuthor),
  is_reply: Boolean(msg.is_reply),
  reply_to: msg.reply_to,
  created_at:
    msg.created_at ||
    msg.createdAt ||
    msg.receivedAt ||
    msg.timestamp ||
    new Date().toISOString(),
});

export const ChatRoom = ({ isWidget = false }: { isWidget?: boolean }) => {
  const [messages, setMessages] = useState<MessageProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isReply, setIsReply] = useState({
    is_reply: false,
    name: "",
    email: "",
  });

  const notif = useNotif();

  const fetchMessages = useCallback(async () => {
    try {
      const res = await axios.get(PUBLIC_MESSAGES_API);
      const raw = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];
      setMessages(raw.map(normalizeMessage));
    } catch (err) {
      console.error("[ChatRoom] Failed to fetch messages:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleClickReply = (name: string, email: string) => {
    setIsReply({ is_reply: true, name, email });
  };

  const handleCancelReply = () => {
    setIsReply({ is_reply: false, name: "", email: "" });
  };

  const handleSendMessage = async (
    message: string,
    senderName: string,
    senderEmail: string,
  ) => {
    const finalMessage =
      isReply.is_reply && isReply.name
        ? `@${isReply.name} ${message}`
        : message;

    const newMessageData = {
      senderName,
      senderEmail,
      message: finalMessage,
    };

    try {
      const res = await axios.post(PUBLIC_MESSAGES_API, newMessageData);
      const created = res.data?.data;
      if (created) {
        setMessages((prev) => [...prev, normalizeMessage(created)]);
      } else {
        await fetchMessages();
      }
      notif("Successfully to send message");
      handleCancelReply();
    } catch (err) {
      console.error("Error:", err);
      notif("Failed to send message");
      throw err;
    }
  };

  const handleDeleteMessage = async (_id: string) => {
    notif("Deleting messages is only available from the Admin Dashboard");
  };

  return (
    <>
      {isLoading ? (
        <ChatItemSkeleton />
      ) : (
        <ChatList
          messages={messages}
          onDeleteMessage={handleDeleteMessage}
          onClickReply={handleClickReply}
          isWidget={isWidget}
        />
      )}
      <ChatInput
        onSendMessage={handleSendMessage}
        onCancelReply={handleCancelReply}
        replyName={isReply.name}
        replyEmail={isReply.email}
        isWidget={isWidget}
      />
    </>
  );
};
