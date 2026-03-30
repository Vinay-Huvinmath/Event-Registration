import React, { useState, useEffect } from 'react';
import { auth, googleProvider, signInWithPopup, signOut } from '../firebase';
import { UserProfile, UserRole } from '../types';
import { LogIn, GraduationCap, School, Calendar, Users, Sparkles, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AuthProps {
  user: UserProfile | null;
  loading: boolean;
  onRoleSelect: (role: UserRole) => void;
}

export default function Auth({ user, loading, onRoleSelect }: AuthProps) {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preSelectedRole, setPreSelectedRole] = useState<UserRole | null>(null);
  const [step, setStep] = useState<'role' | 'login'>('role');

  // If user is logged in but no profile, and we have a pre-selected role, auto-select it
  useEffect(() => {
    if (!user && auth.currentUser && preSelectedRole) {
      onRoleSelect(preSelectedRole);
    }
  }, [user, auth.currentUser, preSelectedRole, onRoleSelect]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Failed to sign in. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Loading EventHub...</p>
        </div>
      </div>
    );
  }

  // Fallback role selection if user logged in without pre-selecting (e.g. via generic sign in)
  if (!user && auth.currentUser && !preSelectedRole) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-2xl w-full text-center border border-slate-100"
        >
          <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <Sparkles className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-bold mb-3 text-slate-900 tracking-tight">One Last Step!</h1>
          <p className="text-slate-500 text-lg mb-12 max-w-md mx-auto">
            Welcome to the community. Tell us how you'll be using EventHub today.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              onClick={() => onRoleSelect('student')}
              className="group relative flex flex-col items-center p-8 border-2 border-slate-100 rounded-3xl hover:border-primary hover:bg-primary/[0.02] transition-all duration-300 text-left"
            >
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
                <GraduationCap className="w-8 h-8 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">I'm a Student</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Discover events, register for workshops, and track your campus life.
              </p>
            </button>

            <button
              onClick={() => onRoleSelect('organizer')}
              className="group relative flex flex-col items-center p-8 border-2 border-slate-100 rounded-3xl hover:border-primary hover:bg-primary/[0.02] transition-all duration-300 text-left"
            >
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
                <School className="w-8 h-8 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">I'm an Organizer</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Create events, manage registrations, and engage with the student body.
              </p>
            </button>
          </div>

          <button 
            onClick={() => signOut(auth)}
            className="mt-12 text-slate-400 hover:text-slate-600 font-medium transition-colors text-sm underline underline-offset-4"
          >
            Sign out and try again
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row overflow-hidden">
      {/* Left Side: Illustration/Content */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 relative items-center justify-center p-20">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600 rounded-full blur-[120px]" />
        </div>
        
        <div className="relative z-10 max-w-xl">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
                <School className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">EventHub</span>
            </div>
            
            <h1 className="text-6xl font-bold text-white mb-8 leading-[1.1] tracking-tight">
              The heartbeat of <span className="text-primary">campus life.</span>
            </h1>
            
            <p className="text-slate-400 text-xl mb-12 leading-relaxed">
              Join thousands of students discovering the best workshops, cultural fests, and tech events every single day.
            </p>

            <div className="grid grid-cols-2 gap-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">Live Events</h4>
                  <p className="text-slate-500 text-sm">Real-time updates on all campus happenings.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">Community</h4>
                  <p className="text-slate-500 text-sm">Connect with organizers and fellow students.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Side: Role Selection & Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 sm:p-12 lg:p-20 bg-slate-50 lg:bg-white">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full"
        >
          <div className="lg:hidden flex items-center gap-3 mb-12">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <School className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">EventHub</span>
          </div>

          <AnimatePresence mode="wait">
            {step === 'role' ? (
              <motion.div
                key="role-selection"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="mb-12">
                  <h2 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">Get Started</h2>
                  <p className="text-slate-500 text-lg font-medium">
                    How would you like to use EventHub?
                  </p>
                </div>

                <div className="space-y-4">
                  <button
                    onClick={() => {
                      setPreSelectedRole('student');
                      setStep('login');
                    }}
                    className="w-full group flex items-center gap-6 p-6 bg-white border-2 border-slate-100 rounded-3xl hover:border-primary hover:bg-primary/[0.02] transition-all duration-300 text-left"
                  >
                    <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                      <GraduationCap className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">I'm a Participant</h3>
                      <p className="text-slate-500 text-sm">Find and join exciting events.</p>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setPreSelectedRole('organizer');
                      setStep('login');
                    }}
                    className="w-full group flex items-center gap-6 p-6 bg-white border-2 border-slate-100 rounded-3xl hover:border-primary hover:bg-primary/[0.02] transition-all duration-300 text-left"
                  >
                    <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                      <School className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">I'm an Organizer</h3>
                      <p className="text-slate-500 text-sm">Create and manage your events.</p>
                    </div>
                  </button>
                </div>

                <div className="mt-12 pt-8 border-t border-slate-100 text-center">
                  <button 
                    onClick={() => {
                      setPreSelectedRole(null);
                      setStep('login');
                    }}
                    className="text-slate-400 hover:text-primary font-bold transition-colors flex items-center justify-center gap-2 mx-auto"
                  >
                    Already have an account? Sign in <LogIn className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="login-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <button 
                  onClick={() => setStep('role')}
                  className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold mb-8 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to selection
                </button>

                <div className="mb-12">
                  <h2 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">
                    {preSelectedRole === 'student' ? 'Join as Participant' : preSelectedRole === 'organizer' ? 'Join as Organizer' : 'Welcome back'}
                  </h2>
                  <p className="text-slate-500 text-lg font-medium">
                    {preSelectedRole ? 'Sign in with Google to create your account.' : 'Sign in to your account to continue.'}
                  </p>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600 text-sm font-medium">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {error}
                  </div>
                )}

                <div className="space-y-6">
                  <button
                    onClick={handleLogin}
                    disabled={isLoggingIn}
                    className="w-full flex items-center justify-center gap-4 bg-white border-2 border-slate-100 text-slate-700 py-4 px-6 rounded-2xl font-bold text-lg hover:bg-slate-50 hover:border-slate-200 transition-all shadow-sm active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isLoggingIn ? (
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    ) : (
                      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
                    )}
                    {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                  </button>
                </div>

                <p className="mt-12 text-center text-slate-400 text-sm font-medium">
                  By signing in, you agree to our <br />
                  <a href="#" className="text-slate-600 hover:underline">Terms of Service</a> and <a href="#" className="text-slate-600 hover:underline">Privacy Policy</a>.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
