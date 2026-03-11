import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Building2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { profileAPI } from '@/utils/api';

const ClientLogin = () => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const handleGoogleLogin = () => {
    const redirectUrl = window.location.origin + '/client';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  useEffect(() => {
    // If already logged in, check onboarding and redirect
    if (user && user.role === 'client') {
      checkOnboardingAndRedirect();
    }
  }, [user]);

  const checkOnboardingAndRedirect = async () => {
    try {
      const response = await profileAPI.getMe();
      if (!response.data) {
        navigate('/client/onboarding');
      } else {
        navigate('/client');
      }
    } catch (error) {
      // Profile doesn't exist, go to onboarding
      navigate('/client/onboarding');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegisterMode) {
        // Registro
        const response = await register(email, password, name, 'client');
        toast.success('Conta criada com sucesso!');
        
        // Wait a bit for token to be stored
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Redirect to onboarding since new users don't have profile
        navigate('/client/onboarding');
      } else {
        // Login
        const response = await login(email, password);
        
        if (response.user.role !== 'client') {
          toast.error('Acesso negado. Apenas clientes.');
          return;
        }

        toast.success('Login realizado com sucesso!');
        await checkOnboardingAndRedirect();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || (isRegisterMode ? 'Erro ao criar conta' : 'Erro ao fazer login'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" data-testid="client-login-page">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-900 rounded-xl mb-4">
            <Building2 className="w-8 h-8 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Grupo Apex Pharma</h1>
          <p className="text-slate-600">Portal do Cliente</p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>{isRegisterMode ? 'Criar Conta' : 'Bem-vindo'}</CardTitle>
            <CardDescription>
              {isRegisterMode ? 'Preencha seus dados para criar uma conta' : 'Entre para acompanhar seu projeto'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Google Login - Only show in login mode */}
            {!isRegisterMode && (
              <>
                <Button
                  onClick={handleGoogleLogin}
                  variant="outline"
                  className="w-full"
                  data-testid="google-login-button"
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Entrar com Google
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-500">Ou continue com</span>
                  </div>
                </div>
              </>
            )}

            {/* Email/Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegisterMode && (
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Seu nome completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    data-testid="name-input"
                    className="bg-white"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="email-input"
                  className="bg-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={isRegisterMode ? "Mínimo 6 caracteres" : ""}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  data-testid="password-input"
                  className="bg-white"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800"
                disabled={loading}
                data-testid="login-submit-button"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isRegisterMode ? 'Criando conta...' : 'Entrando...'}
                  </>
                ) : (
                  isRegisterMode ? 'Criar Conta' : 'Entrar'
                )}
              </Button>
            </form>

            {/* Toggle between Login/Register */}
            <div className="text-center">
              <Button
                variant="link"
                className="text-sm text-slate-600"
                onClick={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setEmail('');
                  setPassword('');
                  setName('');
                }}
                data-testid="toggle-register-button"
              >
                {isRegisterMode ? 'Já tem uma conta? Faça login' : 'Não tem conta? Criar uma nova'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClientLogin;
