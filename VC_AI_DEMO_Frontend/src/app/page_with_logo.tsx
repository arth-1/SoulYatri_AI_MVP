'use client';

import { motion } from 'framer-motion';
import { 
  MessageCircle, 
  Mic, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-tangerine-50 to-chamoisee-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 left-10 w-72 h-72 bg-tangerine-200/30 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-chamoisee-200/20 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-safety-orange-100/20 rounded-full blur-3xl"></div>
        </div>

        <div className="relative container mx-auto px-6 pt-20 pb-32">
          <div className="text-center max-w-4xl mx-auto">
            {/* Logo/Brand */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="mb-8"
            >
              <div className="inline-flex items-center space-x-3 bg-white/80 backdrop-blur-sm px-6 py-3 rounded-full shadow-lg border border-tangerine-100">
                <div className="w-8 h-8 relative">
                  <Image
                    src="/SoulYatri1.png"
                    alt="Soul Yatri Logo"
                    width={32}
                    height={32}
                    className="rounded-full object-cover"
                    priority
                  />
                </div>
                <span className="text-chamoisee-800 font-semibold text-lg">Soul Yatri</span>
              </div>
            </motion.div>

            {/* Hero Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-5xl md:text-7xl font-bold text-chamoisee-900 mb-6 leading-tight"
            >
              Your AI Companion for
              <span className="block bg-gradient-to-r from-tangerine-600 to-safety-orange-600 bg-clip-text text-transparent">
                Emotional Wellness
              </span>
            </motion.h1>

            {/* Hero Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-xl md:text-2xl text-chamoisee-700 mb-12 max-w-3xl mx-auto leading-relaxed"
            >
              Experience compassionate AI that listens, understands, and supports you through life's journey with empathy and wisdom.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <Link href="/chat">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="group bg-gradient-to-r from-tangerine-500 to-safety-orange-500 text-white px-8 py-4 rounded-full font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-3"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Start Text Chat</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>
              </Link>

              <Link href="/voice">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="group bg-white/90 backdrop-blur-sm text-chamoisee-800 px-8 py-4 rounded-full font-semibold text-lg shadow-lg hover:shadow-xl border border-chamoisee-200 hover:border-tangerine-300 transition-all duration-300 flex items-center space-x-3"
                >
                  <Mic className="w-5 h-5" />
                  <span>Voice Chat</span>
                  <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                </motion.button>
              </Link>
            </motion.div>

            {/* Trust Badge */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="mt-16 text-chamoisee-600"
            >
              <p className="text-sm">
                ✨ Powered by advanced AI • 🔒 Privacy-first • 💖 Always empathetic
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white/50 backdrop-blur-sm border-t border-chamoisee-100">
        <div className="container mx-auto px-6 py-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-6 h-6 relative">
                <Image
                  src="/SoulYatri1.png"
                  alt="Soul Yatri Logo"
                  width={24}
                  height={24}
                  className="rounded-full object-cover"
                />
              </div>
              <span className="text-chamoisee-800 font-semibold">Soul Yatri</span>
            </div>
            <p className="text-chamoisee-600 text-sm">
              © 2025 Soul Yatri. Your journey to emotional wellness starts here.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}