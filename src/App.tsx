import React from 'react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { Calendar, LogIn, Mail, Lock } from 'lucide-react';
import { useEffect, useState, FormEvent } from 'react';
import { supabase } from './lib/supabase';
import PublicView from './components/PublicView';
import AdminView from './components/AdminView';
import ErrorBoundary from './components/ErrorBoundary';

type View = 'public' | 'admin';

interface LoginForm {
  email: string;
  password: string;
}

function App() {
  const [session, setSession] = useState(null);
  const [view, setView] = useState<View>('public');
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [loginData, setLoginData] = useState<LoginForm>({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!loginData.email || !loginData.password) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginData.email,
        password: loginData.password,
      });
      if (error) throw error;
      setShowLoginForm(false);
      setLoginData({ email: '', password: '' });
      toast.success('Connexion réussie');
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Email ou mot de passe incorrect');
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setView('public');
      toast.success('Déconnexion réussie');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Erreur lors de la déconnexion');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex">
                <div className="flex-shrink-0 flex items-center">
                  <Calendar className="h-8 w-8 text-emerald-600" />
                  <span className="ml-2 text-xl font-semibold text-gray-900">
                    Gestion des Stages
                  </span>
                </div>
              </div>
              <div className="flex items-center">
                {session ? (
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => setView(view === 'public' ? 'admin' : 'public')}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-emerald-700 bg-emerald-100 hover:bg-emerald-200 transition-colors"
                    >
                      {view === 'public' ? 'Vue Admin' : 'Vue Publique'}
                    </button>
                    <button
                      onClick={handleLogout}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      Déconnexion
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowLoginForm(true)}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                  >
                    <LogIn className="h-5 w-5 mr-2" />
                    Connexion
                  </button>
                )}
              </div>
            </div>
          </div>
        </nav>

        {showLoginForm && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50" role="dialog" aria-modal="true" aria-labelledby="login-title">
            <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <h2 id="login-title" className="text-xl font-semibold text-gray-900">Connexion</h2>
                <button
                  onClick={() => {
                    setShowLoginForm(false);
                    setLoginData({ email: '', password: '' });
                  }}
                  className="text-gray-400 hover:text-gray-500 transition-colors"
                  aria-label="Fermer"
                >
                  <span className="sr-only">Fermer</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleLogin} className="space-y-6" noValidate>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="email"
                      id="email"
                      value={loginData.email}
                      onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                      className="pl-10 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 transition-colors"
                      placeholder="votre@email.com"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    Mot de passe
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="password"
                      id="password"
                      value={loginData.password}
                      onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                      className="pl-10 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 transition-colors"
                      placeholder="••••••••"
                      required
                      autoComplete="current-password"
                    />
                  </div>
                </div>
                <button 
                  type="submit" 
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                  disabled={!loginData.email || !loginData.password}
                >
                  Se connecter
                </button>
              </form>
            </div>
          </div>
        )}
        
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          {view === 'admin' && session ? <AdminView /> : <PublicView />}
        </main>
      </div>
      <Toaster 
        position="top-right" 
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
        }}
      />
    </ErrorBoundary>
  );
}

export default App;