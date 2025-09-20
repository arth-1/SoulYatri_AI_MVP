'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Heart, 
  MessageCircle, 
  Mic, 
  Shield, 
  Clock,
  ChevronRight,
  Star
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-primary-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <motion.div 
              className="flex items-center space-x-2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
                Soul Yatri
              </span>
            </motion.div>
            
            <motion.div 
              className="flex items-center space-x-6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <Link href="/about" className="text-gray-600 hover:text-primary-600 transition-colors">
                About
              </Link>
              <Link href="/features" className="text-gray-600 hover:text-primary-600 transition-colors">
                Features
              </Link>
              <Link 
                href="/chat" 
                className="bg-gradient-to-r from-primary-500 to-accent-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-300"
              >
                Start Chat
              </Link>
            </motion.div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold mb-8">
              <span className="bg-gradient-to-r from-primary-600 via-accent-600 to-secondary-600 bg-clip-text text-transparent">
                Your AI
              </span>
              <br />
              <span className="text-gray-800">
                Emotional Companion
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              Experience compassionate AI support designed to understand, listen, and guide you 
              through life&apos;s emotional journey with empathy and wisdom.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link 
                href="/chat"
                className="group bg-gradient-to-r from-primary-500 to-accent-500 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:shadow-xl transition-all duration-300 flex items-center space-x-2"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Start Conversation</span>
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              
              <Link 
                href="/voice"
                className="group bg-white text-primary-600 px-8 py-4 rounded-xl text-lg font-semibold border-2 border-primary-200 hover:border-primary-300 hover:shadow-lg transition-all duration-300 flex items-center space-x-2"
              >
                <Mic className="w-5 h-5" />
                <span>Voice Chat</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white/50">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
              Why Choose Soul Yatri?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Advanced AI technology meets human empathy to provide you with the support you deserve.
            </p>
          </motion.div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                className="group p-8 bg-white rounded-2xl shadow-sm hover:shadow-xl border border-primary-100 hover:border-primary-200 transition-all duration-300"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <div className={`w-12 h-12 rounded-xl mb-6 flex items-center justify-center ${feature.color}`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-4 text-gray-800">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                className="p-8"
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <div className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent mb-2">
                  {stat.value}
                </div>
                <div className="text-lg font-semibold text-gray-700 mb-2">{stat.label}</div>
                <div className="text-gray-600">{stat.description}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-primary-500 via-accent-500 to-secondary-500">
        <div className="max-w-4xl mx-auto text-center text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Start Your Journey?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Take the first step towards emotional well-being with your AI companion.
            </p>
            <Link 
              href="/chat"
              className="inline-flex items-center space-x-2 bg-white text-primary-600 px-8 py-4 rounded-xl text-lg font-semibold hover:shadow-xl transition-all duration-300"
            >
              <Heart className="w-5 h-5" />
              <span>Begin Your Journey</span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-6">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">Soul Yatri</span>
          </div>
          <p className="text-gray-400 mb-6">
            Your compassionate AI companion for emotional well-being.
          </p>
          <div className="flex justify-center space-x-6 text-sm text-gray-400">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/support" className="hover:text-white transition-colors">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    icon: Heart,
    title: "Empathetic AI",
    description: "Our AI is trained to understand and respond with genuine empathy, providing comfort and support when you need it most.",
    color: "bg-gradient-to-br from-red-500 to-pink-500"
  },
  {
    icon: MessageCircle,
    title: "Natural Conversations",
    description: "Engage in meaningful dialogue that feels natural and supportive, helping you process emotions and thoughts.",
    color: "bg-gradient-to-br from-blue-500 to-indigo-500"
  },
  {
    icon: Mic,
    title: "Voice Interaction",
    description: "Talk naturally with voice chat capabilities, making conversations feel more personal and engaging.",
    color: "bg-gradient-to-br from-green-500 to-emerald-500"
  },
  {
    icon: Shield,
    title: "Privacy First",
    description: "Your conversations are private and secure. We prioritize your confidentiality and emotional safety.",
    color: "bg-gradient-to-br from-purple-500 to-violet-500"
  },
  {
    icon: Clock,
    title: "24/7 Availability",
    description: "Get support whenever you need it. Your AI companion is always here, ready to listen and help.",
    color: "bg-gradient-to-br from-orange-500 to-amber-500"
  },
  {
    icon: Star,
    title: "Personalized Support",
    description: "Each conversation adapts to your unique needs, providing personalized guidance and emotional support.",
    color: "bg-gradient-to-br from-teal-500 to-cyan-500"
  }
];

const stats = [
  {
    value: "24/7",
    label: "Always Available",
    description: "Round-the-clock emotional support"
  },
  {
    value: "100%",
    label: "Private & Secure",
    description: "Your conversations stay confidential"
  },
  {
    value: "∞",
    label: "Unlimited Support",
    description: "No limits on conversations or care"
  }
];