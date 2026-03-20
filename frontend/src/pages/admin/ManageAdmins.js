import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { adminsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, Shield, Trash2, Edit, Upload, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const AdminManageAdmins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [uploading, setUploading] = useState(false);
  const { user: currentUser } = useAuth();

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      const response = await adminsAPI.getAll();
      setAdmins(response.data);
    } catch (error) {
      toast.error('Erro ao carregar administradores');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminsAPI.create(newAdmin);
      toast.success('Administrador criado com sucesso!');
      setDialogOpen(false);
      setNewAdmin({ name: '', email: '', password: '' });
      loadAdmins();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar administrador');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await adminsAPI.update(editingAdmin.user_id, {
        name: editingAdmin.name,
        email: editingAdmin.email
      });
      toast.success('Administrador atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditingAdmin(null);
      loadAdmins();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar administrador');
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await adminsAPI.uploadPhoto(editingAdmin.user_id, file);
      setEditingAdmin({ ...editingAdmin, photo_url: response.data.photo_url });
      toast.success('Foto atualizada com sucesso!');
      loadAdmins();
    } catch (error) {
      toast.error('Erro ao enviar foto');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (adminId, adminName) => {
    if (adminId === currentUser?.user_id) {
      toast.error('Você não pode deletar sua própria conta');
      return;
    }

    if (!window.confirm(`Tem certeza que deseja deletar o administrador "${adminName}"?`)) {
      return;
    }

    try {
      await adminsAPI.delete(adminId);
      toast.success('Administrador deletado com sucesso!');
      loadAdmins();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao deletar administrador');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="admins-page-title">Administradores</h1>
            <p className="text-slate-600">Gerencie os usuários administradores do sistema</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700" data-testid="create-admin-button">
                <Plus className="w-4 h-4 mr-2" />
                Novo Administrador
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle className="text-slate-900">Criar Novo Administrador</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-4">
                <div>
                  <Label>Nome</Label>
                  <Input 
                    value={newAdmin.name} 
                    onChange={(e) => setNewAdmin({...newAdmin, name: e.target.value})} 
                    required 
                    placeholder="Nome completo"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input 
                    type="email" 
                    value={newAdmin.email} 
                    onChange={(e) => setNewAdmin({...newAdmin, email: e.target.value})} 
                    required 
                    placeholder="email@apexpharma.com"
                  />
                </div>
                <div>
                  <Label>Senha</Label>
                  <Input 
                    type="password" 
                    value={newAdmin.password} 
                    onChange={(e) => setNewAdmin({...newAdmin, password: e.target.value})} 
                    required 
                    placeholder="Mínimo 6 caracteres"
                    minLength={6}
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                  Criar Administrador
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit Admin Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Editar Administrador</DialogTitle>
            </DialogHeader>
            {editingAdmin && (
              <form onSubmit={handleEdit} className="space-y-6 mt-4">
                {/* Photo Upload */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                  <div className="relative">
                    <Avatar className="w-20 h-20">
                      {editingAdmin.photo_url ? (
                        <AvatarImage src={editingAdmin.photo_url} />
                      ) : null}
                      <AvatarFallback className="bg-blue-100 text-blue-600 text-2xl">
                        {editingAdmin.name?.charAt(0)?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <Label 
                      htmlFor="photo-upload" 
                      className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors"
                    >
                      <Camera className="w-4 h-4 text-white" />
                    </Label>
                    <Input 
                      id="photo-upload" 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handlePhotoUpload}
                      disabled={uploading}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 mb-1">Foto de Perfil</p>
                    <p className="text-sm text-slate-500">
                      {uploading ? 'Enviando...' : 'Clique no ícone para alterar'}
                    </p>
                  </div>
                </div>

                <div>
                  <Label>Nome</Label>
                  <Input 
                    value={editingAdmin.name} 
                    onChange={(e) => setEditingAdmin({...editingAdmin, name: e.target.value})} 
                    required 
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input 
                    type="email" 
                    value={editingAdmin.email} 
                    onChange={(e) => setEditingAdmin({...editingAdmin, email: e.target.value})} 
                    required 
                  />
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
            {admins.map((admin) => (
              <Card key={admin.user_id} className="p-6" data-testid={`admin-${admin.user_id}`}>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-12 h-12">
                      {admin.photo_url ? (
                        <AvatarImage src={admin.photo_url} />
                      ) : null}
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {admin.name?.charAt(0)?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-lg">{admin.name}</h3>
                      <p className="text-slate-600">{admin.email}</p>
                      <span className="inline-block px-2 py-1 text-xs rounded-full mt-2 bg-blue-100 text-blue-700">
                        Administrador
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingAdmin(admin);
                        setEditDialogOpen(true);
                      }}
                      data-testid={`edit-admin-${admin.user_id}`}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Editar
                    </Button>
                    {admin.user_id !== currentUser?.user_id ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(admin.user_id, admin.name)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-admin-${admin.user_id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Deletar
                      </Button>
                    ) : (
                      <span className="text-sm text-slate-500 italic px-3 py-2">Você</span>
                    )}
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

export default AdminManageAdmins;
