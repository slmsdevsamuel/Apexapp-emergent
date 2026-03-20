import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { profileAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Upload, User, Lock, Building2, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const ClientProfileModal = ({ open, onOpenChange }) => {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    pharmacy_name: '',
    address: '',
    whatsapp: '',
    description: ''
  });
  
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    if (open) {
      loadProfile();
    }
  }, [open]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const response = await profileAPI.getMe();
      setProfile(response.data);
      setFormData({
        name: user?.name || '',
        pharmacy_name: response.data?.pharmacy_name || '',
        address: response.data?.address || '',
        whatsapp: response.data?.whatsapp || '',
        description: response.data?.description || ''
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await profileAPI.updateMe(formData);
      toast.success('Perfil atualizado com sucesso!');
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('As senhas não coincidem');
      return;
    }
    
    if (passwordData.new_password.length < 6) {
      toast.error('A nova senha deve ter pelo menos 6 caracteres');
      return;
    }
    
    setSaving(true);
    try {
      await profileAPI.changePassword(passwordData.current_password, passwordData.new_password);
      toast.success('Senha alterada com sucesso!');
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao alterar senha');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const response = await profileAPI.uploadLogo(file);
      setProfile({ ...profile, logo_url: response.data.logo_url });
      toast.success('Logo atualizada com sucesso!');
    } catch (error) {
      toast.error('Erro ao enviar logo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-slate-900 text-xl">Meu Perfil</DialogTitle>
        </DialogHeader>
        
        {loading ? (
          <div className="py-8 text-center text-slate-500">Carregando...</div>
        ) : (
          <Tabs defaultValue="profile" className="w-full mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="profile" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Dados
              </TabsTrigger>
              <TabsTrigger value="password" className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Senha
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="profile" className="mt-4">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {/* Logo Upload */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                  <div className="relative">
                    <Avatar className="w-20 h-20">
                      {profile?.logo_url ? (
                        <AvatarImage src={profile.logo_url} />
                      ) : null}
                      <AvatarFallback className="bg-emerald-100 text-emerald-600 text-2xl">
                        <Building2 className="w-8 h-8" />
                      </AvatarFallback>
                    </Avatar>
                    <Label 
                      htmlFor="logo-upload" 
                      className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-700 transition-colors"
                    >
                      <Camera className="w-4 h-4 text-white" />
                    </Label>
                    <Input 
                      id="logo-upload" 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleLogoUpload}
                      disabled={uploading}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 mb-1">Logo da Farmácia</p>
                    <p className="text-sm text-slate-500">
                      {uploading ? 'Enviando...' : 'Clique no ícone para alterar'}
                    </p>
                  </div>
                </div>

                <div>
                  <Label>Seu Nome</Label>
                  <Input 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Seu nome completo"
                  />
                </div>
                
                <div>
                  <Label>Nome da Farmácia</Label>
                  <Input 
                    value={formData.pharmacy_name} 
                    onChange={(e) => setFormData({ ...formData, pharmacy_name: e.target.value })}
                    placeholder="Ex: Farmácia Saúde & Vida"
                  />
                </div>
                
                <div>
                  <Label>Endereço</Label>
                  <Input 
                    value={formData.address} 
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Endereço completo da farmácia"
                  />
                </div>
                
                <div>
                  <Label>WhatsApp</Label>
                  <Input 
                    value={formData.whatsapp} 
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="+55 11 99999-9999"
                  />
                </div>
                
                <div>
                  <Label>Descrição / Observações</Label>
                  <Textarea 
                    value={formData.description} 
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Informações adicionais..."
                    rows={3}
                  />
                </div>
                
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="password" className="mt-4">
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                  <p className="text-sm text-amber-800">
                    Para alterar sua senha, insira a senha atual e a nova senha desejada.
                  </p>
                </div>
                
                <div>
                  <Label>Senha Atual</Label>
                  <Input 
                    type="password"
                    value={passwordData.current_password} 
                    onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                    placeholder="Digite sua senha atual"
                    required
                  />
                </div>
                
                <div>
                  <Label>Nova Senha</Label>
                  <Input 
                    type="password"
                    value={passwordData.new_password} 
                    onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    required
                    minLength={6}
                  />
                </div>
                
                <div>
                  <Label>Confirmar Nova Senha</Label>
                  <Input 
                    type="password"
                    value={passwordData.confirm_password} 
                    onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                    placeholder="Digite novamente"
                    required
                  />
                </div>
                
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={saving}>
                  {saving ? 'Alterando...' : 'Alterar Senha'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};
