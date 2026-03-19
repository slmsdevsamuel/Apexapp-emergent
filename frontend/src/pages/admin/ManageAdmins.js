import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { adminsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const AdminManageAdmins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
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
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Administrador</DialogTitle>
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

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="grid gap-4">
            {admins.map((admin) => (
              <Card key={admin.user_id} className="p-6" data-testid={`admin-${admin.user_id}`}>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Shield className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{admin.name}</h3>
                      <p className="text-slate-600">{admin.email}</p>
                      <span className="inline-block px-2 py-1 text-xs rounded-full mt-2 bg-blue-100 text-blue-700">
                        Administrador
                      </span>
                    </div>
                  </div>
                  {admin.user_id !== currentUser?.user_id && (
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
                  )}
                  {admin.user_id === currentUser?.user_id && (
                    <span className="text-sm text-slate-500 italic">Você</span>
                  )}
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
