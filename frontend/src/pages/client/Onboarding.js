import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Building2, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { profileAPI } from '@/utils/api';

const ClientOnboarding = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    pharmacy_name: '',
    address: '',
    whatsapp: '',
    description: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Redirect if not authenticated
  React.useEffect(() => {
    if (!user) {
      toast.error('Você precisa estar autenticado');
      navigate('/client/login');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Verify token exists
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Sessão expirada. Faça login novamente.');
        navigate('/client/login');
        return;
      }

      // Create profile
      await profileAPI.create(formData);

      // Upload logo if provided
      if (logoFile) {
        await profileAPI.uploadLogo(logoFile);
      }

      toast.success('Perfil criado com sucesso!');
      navigate('/client');
    } catch (error) {
      console.error('Onboarding error:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Erro ao criar perfil';
      toast.error(errorMessage);
      
      // If authentication error, redirect to login
      if (error.response?.status === 401) {
        toast.error('Sessão expirada. Faça login novamente.');
        navigate('/client/login');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" data-testid="client-onboarding-page">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-900 rounded-xl mb-4">
            <Building2 className="w-8 h-8 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Bem-vindo ao Grupo Apex Pharma!</h1>
          <p className="text-slate-600">Complete seu perfil para começar</p>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Informações da Farmácia</CardTitle>
            <CardDescription>Precisamos de alguns dados para personalizar sua experiência</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="pharmacy_name">Nome da Farmácia *</Label>
                <Input
                  id="pharmacy_name"
                  name="pharmacy_name"
                  value={formData.pharmacy_name}
                  onChange={handleChange}
                  required
                  data-testid="pharmacy-name-input"
                  placeholder="Ex: Drogaria São Paulo"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Endereço Completo *</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  data-testid="address-input"
                  placeholder="Rua, número, bairro, cidade, estado"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp *</Label>
                <Input
                  id="whatsapp"
                  name="whatsapp"
                  value={formData.whatsapp}
                  onChange={handleChange}
                  required
                  data-testid="whatsapp-input"
                  placeholder="+5511999999999"
                />
                <p className="text-xs text-slate-500">
                  Formato internacional: +55 (código do país) + DDD + número
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição do Projeto *</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  data-testid="description-input"
                  placeholder="Descreva o que você deseja para a reforma da sua farmácia..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo">Logomarca (Opcional)</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="logo"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    data-testid="logo-input"
                    className="flex-1"
                  />
                  {logoFile && (
                    <span className="text-sm text-emerald-600 flex items-center gap-1">
                      <Upload className="w-4 h-4" />
                      {logoFile.name}
                    </span>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800"
                disabled={loading}
                data-testid="onboarding-submit-button"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Completar Cadastro'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClientOnboarding;
