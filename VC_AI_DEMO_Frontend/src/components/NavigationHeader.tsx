'use client';

import { motion } from 'framer-motion';
import {
  Home,
  MessageCircle,
  Mic,
  Heart,
  Menu,
  X,
  History,
  Settings,
  ArrowLeft
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

interface NavigationHeaderProps {
  showBackButton?: boolean;
  title?: string;
  onBack?: () => void;
}

export default function NavigationHeader({ 
  showBackButton = false, 
  title,
  onBack 
}: NavigationHeaderProps) {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  const navigation = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Text Chat', href: '/chat', icon: MessageCircle },
    { name: 'Voice Chat', href: '/voice', icon: Mic },
  ];

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined') {
      window.history.back();
    }
  };

  return (
    <>
      {/* Main Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-chamoisee-100 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Left Section */}
            <div className="flex items-center space-x-4">
              {showBackButton && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleBackClick}
                  className="p-2 rounded-full hover:bg-chamoisee-50 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-chamoisee-600" />
                </motion.button>
              )}
              
              {/* Logo */}
              <Link href="/" className="flex items-center space-x-3">
                <div className="relative w-8 h-8">
                  <Image
                    src="/SoulYatri1.png"
                    alt="Soul Yatri Logo"
                    width={32}
                    height={32}
                    className="rounded-full object-cover"
                  />
                </div>
                <span className="hidden sm:block text-xl font-bold text-chamoisee-800">
                  Soul Yatri
                </span>
              </Link>

              {/* Page Title */}
              {title && (
                <div className="hidden md:block">
                  <span className="text-chamoisee-600">/</span>
                  <span className="ml-2 text-chamoisee-800 font-medium">{title}</span>
                </div>
              )}
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.name} href={item.href}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={
                        flex items-center space-x-2 px-4 py-2 rounded-full transition-all duration-200
                        
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span className="font-medium">{item.name}</span>
                    </motion.div>
                  </Link>
                );
              })}
            </nav>

            {/* Right Section */}
            <div className="flex items-center space-x-2">
              {/* Desktop Action Buttons */}
              <div className="hidden md:flex items-center space-x-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-2 rounded-full hover:bg-chamoisee-50 transition-colors"
                  title="Conversation History"
                >
                  <History className="w-5 h-5 text-chamoisee-600" />
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-2 rounded-full hover:bg-chamoisee-50 transition-colors"
                  title="Settings"
                >
                  <Settings className="w-5 h-5 text-chamoisee-600" />
                </motion.button>
              </div>

              {/* Mobile Menu Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden p-2 rounded-full hover:bg-chamoisee-50 transition-colors"
              >
                {showMobileMenu ? (
                  <X className="w-5 h-5 text-chamoisee-600" />
                ) : (
                  <Menu className="w-5 h-5 text-chamoisee-600" />
                )}
              </motion.button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-chamoisee-100 shadow-lg"
          >
            <div className="container mx-auto px-4 py-4">
              <nav className="space-y-2">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.name} href={item.href}>
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowMobileMenu(false)}
                        className={
                          flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200
                          
                        }
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{item.name}</span>
                      </motion.div>
                    </Link>
                  );
                })}
                
                {/* Mobile Action Buttons */}
                <div className="pt-4 border-t border-chamoisee-100 space-y-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg text-chamoisee-600 hover:text-chamoisee-800 hover:bg-chamoisee-50 transition-all duration-200 w-full"
                  >
                    <History className="w-5 h-5" />
                    <span className="font-medium">Conversation History</span>
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center space-x-3 px-4 py-3 rounded-lg text-chamoisee-600 hover:text-chamoisee-800 hover:bg-chamoisee-50 transition-all duration-200 w-full"
                  >
                    <Settings className="w-5 h-5" />
                    <span className="font-medium">Settings</span>
                  </motion.button>
                </div>
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
