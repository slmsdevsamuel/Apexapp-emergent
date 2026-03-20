import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { clientsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Upload, User, Building2 } from 'lucide-react';

const AdminClients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newClient, setNewClient] = useState({ name: '', email: '', password: '' });
  const [editingClient, setEditingClient] = useState(null);
  const [editingProfile, setEditingProfile] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await clientsAPI.getAll();
      setClients(response.data);
    } catch (error) {
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await clientsAPI.create(newClient);
      toast.success('Cliente criado com sucesso!');
      setDialogOpen(false);
      setNewClient({ name: '', email: '', password: '' });
      loadClients();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar cliente');
    }
  };

  const openEditDialog = async (client) => {
    try {
      // Load full client data with profile
      const response = await clientsAPI.getById(client.user_id);
      const { user, profile } = response.data;
      
      setEditingClient(user);
      setEditingProfile(profile || {
        pharmacy_name: '',
        address: '',
        whatsapp: '',
        description: '',
        logo_url: null
      });
      setEditDialogOpen(true);
    } catch (error) {
      toast.error('Erro ao carregar dados do cliente');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await clientsAPI.updateFull(editingClient.user_id, {
        name: editingClient.name,
        email: editingClient.email,
        status: editingClient.status,
        pharmacy_name: editingProfile?.pharmacy_name || '',
        address: editingProfile?.address || '',
        whatsapp: editingProfile?.whatsapp || '',
        description: editingProfile?.description || ''
      });
      toast.success('Cliente atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditingClient(null);
      setEditingProfile(null);
      loadClients();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar cliente');
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await clientsAPI.uploadLogo(editingClient.user_id, file);
      setEditingProfile({ ...editingProfile, logo_url: response.data.logo_url });
      toast.success('Logo atualizada com sucesso!');
    } catch (error) {
      toast.error('Erro ao enviar logo');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (clientId, clientName) => {
    if (!window.confirm(`Tem certeza que deseja deletar o cliente "${clientName}"? Esta ação não pode ser desfeita e todos os dados relacionados serão removidos.`)) {
      return;
    }

    try {
      await clientsAPI.delete(clientId);
      toast.success('Cliente deletado com sucesso!');
      loadClients();
    } catch (error) {
      toast.error('Erro ao deletar cliente');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="clients-page-title">Clientes</h1>
            <p className="text-slate-600">Gerencie todos os clientes cadastrados</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 hover:bg-slate-800" data-testid="create-client-button">
                <Plus className="w-4 h-4 mr-2" />
                Novo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle className="text-slate-900">Criar Novo Cliente</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-4">
                <div>
                  <Label>Nome</Label>
                  <Input value={newClient.name} onChange={(e) => setNewClient({...newClient, name: e.target.value})} required />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={newClient.email} onChange={(e) => setNewClient({...newClient, email: e.target.value})} required />
                </div>
                <div>
                  <Label>Senha Inicial</Label>
                  <Input type="password" value={newClient.password} onChange={(e) => setNewClient({...newClient, password: e.target.value})} required />
                </div>
                <Button type="submit" className="w-full">Criar Cliente</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit Dialog - Full Version */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Editar Cliente</DialogTitle>
            </DialogHeader>
            {editingClient && (
              <form onSubmit={handleEdit} className="space-y-6 mt-4">
                {/* Logo Upload */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                  <div className="relative">
                    <Avatar className="w-20 h-20">
                      {editingProfile?.logo_url ? (
                        <AvatarImage src={editingProfile.logo_url} />
                      ) : null}
                      <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">
                        <Building2 className="w-8 h-8" />
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 mb-1">Logo da Farmácia</p>
                    <p className="text-sm text-slate-500 mb-2">Recomendado: 200x200px, PNG ou JPG</p>
                    <Label htmlFor="logo-upload" className="cursor-pointer">
                      <div className="inline-flex items-center px-3 py-2 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors">
                        <Upload className="w-4 h-4 mr-2" />
                        {uploading ? 'Enviando...' : 'Enviar Logo'}
                      </div>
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
                </div>

                {/* User Info */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Informações do Usuário
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Nome</Label>
                      <Input 
                        value={editingClient.name} 
                        onChange={(e) => setEditingClient({...editingClient, name: e.target.value})} 
                        required 
                      />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input 
                        type="email" 
                        value={editingClient.email} 
                        onChange={(e) => setEditingClient({...editingClient, email: e.target.value})} 
                        required 
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select value={editingClient.status} onValueChange={(value) => setEditingClient({...editingClient, status: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Ativo</SelectItem>
                        <SelectItem value="inactive">Inativo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Profile Info */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    Dados da Farmácia
                  </h3>
                  <div>
                    <Label>Nome da Farmácia</Label>
                    <Input 
                      value={editingProfile?.pharmacy_name || ''} 
                      onChange={(e) => setEditingProfile({...editingProfile, pharmacy_name: e.target.value})} 
                      placeholder="Ex: Farmácia Saúde & Vida"
                    />
                  </div>
                  <div>
                    <Label>Endereço Completo</Label>
                    <Input 
                      value={editingProfile?.address || ''} 
                      onChange={(e) => setEditingProfile({...editingProfile, address: e.target.value})} 
                      placeholder="Rua, número, bairro, cidade - UF"
                    />
                  </div>
                  <div>
                    <Label>WhatsApp</Label>
                    <Input 
                      value={editingProfile?.whatsapp || ''} 
                      onChange={(e) => setEditingProfile({...editingProfile, whatsapp: e.target.value})} 
                      placeholder="+55 11 99999-9999"
                    />
                  </div>
                  <div>
                    <Label>Descrição / Observações</Label>
                    <Textarea 
                      value={editingProfile?.description || ''} 
                      onChange={(e) => setEditingProfile({...editingProfile, description: e.target.value})} 
                      placeholder="Informações adicionais sobre a farmácia..."
                      rows={3}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setEditDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                    Salvar Alterações
                  </Button>
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="grid gap-4">
            {clients.map((client) => (
              <Card key={client.user_id} className="p-6" data-testid={`client-${client.user_id}`}>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-12 h-12">
                      {client.logo_url ? (
                        <AvatarImage src={client.logo_url} />
                      ) : null}
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {client.name?.charAt(0)?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-lg">{client.name}</h3>
                      <p className="text-slate-600">{client.email}</p>
                      <span className={`inline-block px-2 py-1 text-xs rounded-full mt-2 ${client.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                        {client.status === 'active' ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(client)}
                      data-testid={`edit-client-${client.user_id}`}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(client.user_id, client.name)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      data-testid={`delete-client-${client.user_id}`}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Deletar
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminClients;
