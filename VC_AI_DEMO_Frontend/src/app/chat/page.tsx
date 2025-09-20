'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Settings, 
  History,
  ArrowLeft,
  Bot,
  User,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { useConversationStore } from '@/store/conversation';
import SoulYatriAPI from '@/lib/api';
import { Message } from '@/types';

export default function ChatPage() {
  const {
    currentSession,
    currentMessage,
    isLoading,
    isRecording,
    isPlaying,
    error,
    setCurrentMessage,
    setLoading,
    setRecording,
    setPlaying,
    setError,
    startNewSession,
    addMessage,
    saveSession
  } = useConversationStore();

  const [showSidebar, setShowSidebar] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!currentSession) {
      startNewSession();
    }
  }, [currentSession, startNewSession]);

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return;

    const userMessage = currentMessage.trim();
    setCurrentMessage('');
    setError(null);

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
      type: 'text'
    });

    setLoading(true);

    try {
      const response = await SoulYatriAPI.sendTextMessage(userMessage);
      
      if (response.success && response.data) {
        // Add AI response
        addMessage({
          role: 'assistant',
          content: response.data.response.message,
          type: 'text'
        });
      } else {
        throw new Error(response.error?.message || 'Failed to get response');
      }

      // Save session after successful exchange
      saveSession();
    } catch (err) {
      setError('Failed to send message. Please try again.');
      console.error('Error sending message:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await handleAudioMessage(audioBlob);
      };

      mediaRecorderRef.current.start();
      setRecording(true);
    } catch (err) {
      setError('Failed to access microphone. Please check permissions.');
      console.error('Error starting recording:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setRecording(false);
    }
  };

  const handleAudioMessage = async (audioBlob: Blob) => {
    setLoading(true);
    setError(null);

    try {
      // Add user audio message placeholder
      addMessage({
        role: 'user',
        content: 'Voice message',
        type: 'audio'
      });

      const response = await SoulYatriAPI.sendAudioMessage(audioBlob);
      
      if (response.success && response.data) {
        // Add AI text response
        addMessage({
          role: 'assistant',
          content: response.data.response.message,
          type: 'text'
        });

        // If audio response is available, add it
        if (response.data.response.audioUrl) {
          setAudioUrl(response.data.response.audioUrl);
          // Auto-play the response
          playAudio(response.data.response.audioUrl);
        } else if (response.data.response.audioFilePath) {
          const audioUrl = SoulYatriAPI.getAudioUrl(response.data.response.audioFilePath);
          setAudioUrl(audioUrl);
          // Auto-play the response
          playAudio(audioUrl);
        }
      } else {
        throw new Error(response.error?.message || 'Failed to process audio');
      }

      // Save session after successful exchange
      saveSession();
    } catch (err) {
      setError('Failed to process voice message. Please try again.');
      console.error('Error processing audio:', err);
    } finally {
      setLoading(false);
    }
  };

  const playAudio = (url: string) => {
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play();
      setPlaying(true);
    }
  };

  const handleAudioEnded = () => {
    setPlaying(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex">
      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-y-0 left-0 z-50 w-80 bg-white shadow-xl border-r border-gray-200"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-800">Chat History</h2>
                <button
                  onClick={() => setShowSidebar(false)}
                  className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                  aria-label="Close sidebar"
                >
                  <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
              </div>
              
              <button
                onClick={() => {
                  startNewSession();
                  setShowSidebar(false);
                }}
                className="w-full bg-gradient-to-r from-primary-500 to-accent-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-300 mb-4"
              >
                New Conversation
              </button>
              
              <div className="space-y-2">
                {/* Session history would go here */}
                <div className="text-sm text-gray-500 text-center py-4">
                  No previous conversations
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowSidebar(true)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Open chat history"
            >
              <History className="w-5 h-5 text-gray-600" />
            </button>
            
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-800">Soul Yatri AI</h1>
                <p className="text-sm text-gray-600">Your emotional support companion</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Link
              href="/"
              className="flex items-center space-x-2 text-gray-600 hover:text-primary-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Home</span>
            </Link>
            
            <button 
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {currentSession?.messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bot className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Welcome to Soul Yatri</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                I&apos;m here to provide emotional support and listen to whatever&apos;s on your mind. 
                Feel free to share your thoughts or ask questions.
              </p>
            </div>
          ) : (
            currentSession?.messages.map((message, index) => (
              <MessageBubble key={message.id || index} message={message} />
            ))
          )}
          
          {isLoading && (
            <div className="flex items-center space-x-2 text-gray-600">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Soul Yatri is thinking...</span>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Error Display */}
        {error && (
          <div className="px-6 py-2">
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg">
              {error}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-6">
          <div className="flex items-end space-x-4">
            <div className="flex-1">
              <textarea
                value={currentMessage}
                onChange={(e) => setCurrentMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Share what's on your mind..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none min-h-[52px] max-h-[120px]"
                rows={1}
                disabled={isLoading}
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isLoading}
                aria-label={isRecording ? "Stop recording" : "Start recording"}
                className={`p-3 rounded-xl transition-all duration-300 ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }`}
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              
              <button
                onClick={handleSendMessage}
                disabled={!currentMessage.trim() || isLoading}
                aria-label="Send message"
                className="bg-gradient-to-r from-primary-500 to-accent-500 text-white p-3 rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden audio element for playing responses */}
      <audio
        ref={audioRef}
        onEnded={handleAudioEnded}
        className="hidden"
      />
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`flex items-start space-x-3 max-w-2xl ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser 
            ? 'bg-gradient-to-br from-primary-500 to-accent-500' 
            : 'bg-gray-200'
        }`}>
          {isUser ? (
            <User className="w-5 h-5 text-white" />
          ) : (
            <Bot className="w-5 h-5 text-gray-600" />
          )}
        </div>
        
        <div className={`px-4 py-3 rounded-2xl ${
          isUser 
            ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white' 
            : 'bg-white border border-gray-200 text-gray-800'
        }`}>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {message.type === 'audio' && isUser ? (
              <span className="flex items-center space-x-2">
                <Volume2 className="w-4 h-4" />
                <span>Voice message</span>
              </span>
            ) : (
              message.content
            )}
          </p>
          
          <div className={`text-xs mt-2 ${isUser ? 'text-white/70' : 'text-gray-500'}`}>
            {new Date(message.timestamp).toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}