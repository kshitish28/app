import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BookOpen, Zap, Trophy, Shield, Clock, Download, Share2, Award } from 'lucide-react';

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="fixed top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <span className="text-2xl font-bold" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot</span>
            </div>
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                onClick={() => navigate('/login')}
                data-testid="nav-login-btn"
              >
                Login
              </Button>
              <Button 
                onClick={() => navigate('/signup')}
                className="rounded-full bg-indigo-600 px-6 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
                data-testid="nav-signup-btn"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-gradient pt-32 pb-20">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-block px-4 py-2 bg-indigo-50 rounded-full text-indigo-700 text-sm font-medium uppercase tracking-wider">
                AI-Powered Quiz Platform
              </div>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-none" style={{fontFamily: 'Manrope, sans-serif'}}>
                Generate Quizzes from Your Content in Seconds
              </h1>
              <p className="text-lg md:text-xl text-gray-600 leading-relaxed">
                Upload PDFs, documents, images, or videos. Let AI create high-quality, accurate quizzes tailored to your needs.
              </p>
              <div className="flex gap-4">
                <Button 
                  size="lg" 
                  onClick={() => navigate('/signup')}
                  className="rounded-full bg-indigo-600 px-8 py-6 text-lg hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all"
                  data-testid="hero-get-started-btn"
                >
                  Start Free Trial
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="rounded-full px-8 py-6 text-lg border-2 hover:bg-gray-50"
                  data-testid="hero-learn-more-btn"
                >
                  Learn More
                </Button>
              </div>
              <div className="flex items-center gap-8 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-indigo-600" />
                  <span>2 free quizzes</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1767102060241-130cb9260718?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTZ8MHwxfHNlYXJjaHwxfHxmb2N1c2VkJTIwc3R1ZGVudCUyMHN0dWR5aW5nJTIwbGFwdG9wJTIwbW9kZXJuJTIwbGlicmFyeXxlbnwwfHx8fDE3Njk4MzM4MTF8MA&ixlib=rb-4.1.0&q=85"
                alt="Student studying"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-4" style={{fontFamily: 'Manrope, sans-serif'}}>
              Everything You Need for Perfect Quizzes
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Upload your content, customize settings, and get professional quizzes instantly
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: BookOpen, title: 'File Upload', desc: 'PDF, DOCX, images, videos - we support it all' },
              { icon: Zap, title: 'AI Generation', desc: 'GPT-5.2 powered quiz creation in seconds' },
              { icon: Trophy, title: 'Competition Mode', desc: 'Locked quizzes with leaderboards' },
              { icon: Clock, title: 'Timed Exams', desc: 'Practice, exam, and competition modes' },
              { icon: Download, title: 'Export PDF', desc: 'Download quizzes with or without answers' },
              { icon: Share2, title: 'Easy Sharing', desc: 'Share secure quiz links instantly' },
              { icon: Award, title: 'Learning Focus', desc: 'Each question includes learning objectives' },
              { icon: Shield, title: 'Content Only', desc: 'No hallucinations, only your content' }
            ].map((feature, i) => (
              <div
                key={i}
                className="feature-card bg-white rounded-2xl p-8 border border-gray-200 hover:shadow-md"
                data-testid={`feature-card-${i}`}
              >
                <feature.icon className="h-10 w-10 text-indigo-600 mb-4" />
                <h3 className="text-xl font-semibold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-4" style={{fontFamily: 'Manrope, sans-serif'}}>
              Simple, Transparent Pricing
            </h2>
            <p className="text-lg text-gray-600">Start free, upgrade when you need more</p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Free Plan */}
            <div className="rounded-2xl border-2 border-gray-200 p-8 bg-white" data-testid="free-plan-card">
              <div className="mb-6">
                <h3 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Free</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold">₹0</span>
                  <span className="text-gray-600">forever</span>
                </div>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-sm">✓</span>
                  </div>
                  <span>2 quizzes total</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-sm">✓</span>
                  </div>
                  <span>Up to 10 questions per quiz</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-sm">✓</span>
                  </div>
                  <span>All question types</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-sm">✓</span>
                  </div>
                  <span>Basic features</span>
                </li>
              </ul>
              <Button 
                className="w-full rounded-full py-6" 
                variant="outline"
                onClick={() => navigate('/signup')}
                data-testid="free-plan-btn"
              >
                Get Started Free
              </Button>
            </div>

            {/* Paid Plan */}
            <div className="rounded-2xl border-2 border-indigo-600 p-8 bg-gradient-to-br from-indigo-50 to-white relative" data-testid="paid-plan-card">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                Best Value
              </div>
              <div className="mb-6">
                <h3 className="text-2xl font-bold mb-2" style={{fontFamily: 'Manrope, sans-serif'}}>Paid</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold">₹99</span>
                  <span className="text-gray-600">lifetime</span>
                </div>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-600 text-sm">✓</span>
                  </div>
                  <span className="font-semibold">Unlimited quizzes</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-600 text-sm">✓</span>
                  </div>
                  <span className="font-semibold">Unlimited questions</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-600 text-sm">✓</span>
                  </div>
                  <span>Competition mode</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-600 text-sm">✓</span>
                  </div>
                  <span>Download & sharing</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-600 text-sm">✓</span>
                  </div>
                  <span>Priority support</span>
                </li>
              </ul>
              <Button 
                className="w-full rounded-full py-6 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
                onClick={() => navigate('/signup')}
                data-testid="paid-plan-btn"
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <BookOpen className="h-6 w-6 text-indigo-400" />
            <span className="text-xl font-bold text-white" style={{fontFamily: 'Manrope, sans-serif'}}>QuizBot</span>
          </div>
          <p className="text-gray-400 mb-4">AI-powered quiz generation platform</p>
          <p className="text-sm text-gray-500">© 2025 QuizBot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;