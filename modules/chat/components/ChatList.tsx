"use client";

import { useEffect, useRef, useState } from "react";

import ChatItem from "./ChatItem";

import { ChatListProps } from "@/common/types/chat";

interface ChatListPropsNew extends ChatListProps {
  onDeleteMessage: (id: string) => void;
  onClickReply: (name: string, email: string) => void;
  isWidget?: boolean;
}

const ChatList = ({
  messages,
  isWidget,
  onDeleteMessage,
  onClickReply,
}: ChatListPropsNew) => {
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const [hasScrolledUp, setHasScrolledUp] = useState(false);
  const [chatListHeight, setChatListHeight] = useState('500px');

  useEffect(() => {
    const handleScroll = () => {
      if (chatListRef.current) {
        const isScrolledToBottom =
          chatListRef.current.scrollHeight - chatListRef.current.clientHeight <=
          chatListRef.current.scrollTop + 5;

        if (isScrolledToBottom) {
          setHasScrolledUp(false);
        } else {
          setHasScrolledUp(true);
        }
      }
    };

    chatListRef.current?.addEventListener("scroll", handleScroll);

    const currentChatListRef = chatListRef.current;

    return () => {
      currentChatListRef?.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (chatListRef.current && !hasScrolledUp) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [messages, hasScrolledUp]);

  useEffect(() => {
    const handleResize = () => {
      const newHeight = isWidget ? '500px' : `${window.innerHeight - 360}px`;
      setChatListHeight(newHeight);
    };

    handleResize();

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [isWidget]);

  return (
    <div ref={chatListRef} className="h-[26rem] space-y-5 overflow-y-auto py-4">
      {messages.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">No messages yet</p>
          <p className="mt-1 text-xs">
            Be the first to say hello or leave a note below!
          </p>
        </div>
      ) : (
        messages.map((chat) => (
          <ChatItem
            key={chat.id}
            onDelete={onDeleteMessage}
            onReply={onClickReply}
            isWidget={isWidget}
            {...chat}
          />
        ))
      )}
    </div>
  );
};

export default ChatList;
