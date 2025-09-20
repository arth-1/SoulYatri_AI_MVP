'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  ArrowLeft,
  Bot,
  Settings,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { useConversationStore } from '@/store/conversation';
import SoulYatriAPI from '@/lib/api';

export default function VoiceChatPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const animationIdRef = useRef<number>();

  useEffect(() => {
    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setError(null);
      setTranscript('');
      setResponse('');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000, // Optimize for speech recognition
          channelCount: 1, // Mono audio for faster processing
        } 
      });
      
      // Set up audio level monitoring
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      microphone.connect(analyser);
      
      const updateAudioLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(average / 255);
        
        if (isRecording) {
          animationIdRef.current = requestAnimationFrame(updateAudioLevel);
        }
      };
      
      // Use optimized MediaRecorder settings
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : 'audio/webm';
      
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 64000 // Lower bitrate for faster upload
      });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await handleAudioMessage(audioBlob);
        
        // Clean up
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
        setAudioLevel(0);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      updateAudioLevel();
      
    } catch (err) {
      setError('Failed to access microphone. Please check permissions.');
      console.error('Error starting recording:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    }
  };

  const handleAudioMessage = async (audioBlob: Blob) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await SoulYatriAPI.sendAudioMessage(audioBlob, undefined, undefined, 'both');
      
      if (response.success && response.data) {
        // Set the transcript
        setTranscript(response.data.userInput.transcript);
        
        // Set the AI response
        setResponse(response.data.response.message);

        // If audio response is available, play it
        console.log('Audio response data:', response.data.response);
        
        if (response.data.response.audioUrl) {
          const fullAudioUrl = `http://localhost:8000${response.data.response.audioUrl}`;
          console.log('Playing audio from:', fullAudioUrl);
          playAudio(fullAudioUrl);
        } else if (response.data.response.audioFilePath) {
          const audioUrl = SoulYatriAPI.getAudioUrl(response.data.response.audioFilePath);
          console.log('Playing audio from path:', audioUrl);
          playAudio(audioUrl);
        } else {
          console.log('No audio URL found in response');
        }
      } else {
        throw new Error(response.error?.message || 'Failed to process voice message');
      }
    } catch (err) {
      setError('Failed to process voice message. Please try again.');
      console.error('Error processing audio:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = (url: string) => {
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play().catch(error => {
        console.error('Error playing audio:', error);
        setError('Failed to play audio response');
      });
      setIsPlaying(true);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            href="/chat"
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Back to chat"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">Voice Chat</h1>
              <p className="text-sm text-gray-600">Speak naturally with Soul Yatri</p>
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 min-h-[calc(100vh-80px)]">
        <div className="max-w-2xl w-full space-y-8">
          {/* Status Display */}
          <div className="text-center">
            {isRecording && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-red-600 font-semibold mb-2"
              >
                Listening...
              </motion.div>
            )}
            
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center space-x-2 text-primary-600 font-semibold mb-2"
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </motion.div>
            )}
            
            {isPlaying && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-accent-600 font-semibold mb-2"
              >
                Speaking...
              </motion.div>
            )}
          </div>

          {/* Recording Button */}
          <div className="flex justify-center">
            <motion.button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isLoading || isPlaying}
              className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                isRecording
                  ? 'bg-red-500 hover:bg-red-600 shadow-lg animate-pulse'
                  : 'bg-gradient-to-br from-primary-500 to-accent-500 hover:shadow-xl'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label={isRecording ? "Stop recording" : "Start recording"}
            >
              {isRecording ? (
                <MicOff className="w-12 h-12 text-white" />
              ) : (
                <Mic className="w-12 h-12 text-white" />
              )}
              
              {/* Audio Level Indicator */}
              {isRecording && (
                <motion.div
                  className="absolute inset-0 rounded-full border-4 border-red-300"
                  animate={{
                    scale: 1 + audioLevel * 0.3,
                    opacity: 0.6 + audioLevel * 0.4
                  }}
                  transition={{ duration: 0.1 }}
                />
              )}
            </motion.button>
          </div>

          {/* Instructions */}
          <div className="text-center text-gray-600">
            {!transcript && !response && (
              <p className="text-lg">
                {isRecording 
                  ? "Speak now, I'm listening..." 
                  : "Tap the microphone to start talking"
                }
              </p>
            )}
          </div>

          {/* Transcript and Response */}
          <div className="space-y-6">
            {transcript && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl p-6 shadow-sm border border-gray-200"
              >
                <h3 className="text-sm font-semibold text-gray-500 mb-2">You said:</h3>
                <p className="text-gray-800 leading-relaxed">{transcript}</p>
              </motion.div>
            )}

            {response && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-r from-primary-50 to-accent-50 rounded-xl p-6 shadow-sm border border-primary-100"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-primary-600">Soul Yatri:</h3>
                  <button
                    onClick={togglePlayback}
                    className="p-2 rounded-lg hover:bg-white/50 transition-colors"
                    aria-label={isPlaying ? "Pause audio" : "Play audio"}
                  >
                    {isPlaying ? (
                      <VolumeX className="w-5 h-5 text-primary-600" />
                    ) : (
                      <Volume2 className="w-5 h-5 text-primary-600" />
                    )}
                  </button>
                </div>
                <p className="text-gray-800 leading-relaxed">{response}</p>
              </motion.div>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center"
            >
              {error}
            </motion.div>
          )}

          {/* Tips */}
          <div className="text-center text-sm text-gray-500 space-y-2">
            <p>💡 Speak clearly and naturally for best results</p>
            <p>🎯 I understand emotions and provide supportive responses</p>
          </div>
        </div>
      </div>

      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        onEnded={handleAudioEnded}
        className="hidden"
      />
    </div>
  );
}