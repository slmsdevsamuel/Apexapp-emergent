import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { clientsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, Edit, Trash2 } from 'lucide-react';

const AdminClients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newClient, setNewClient] = useState({ name: '', email: '', password: '' });
  const [editingClient, setEditingClient] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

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

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await clientsAPI.update(editingClient.user_id, {
        name: editingClient.name,
        email: editingClient.email,
        status: editingClient.status
      });
      toast.success('Cliente atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditingClient(null);
      loadClients();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar cliente');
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
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Cliente</DialogTitle>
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

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Cliente</DialogTitle>
            </DialogHeader>
            {editingClient && (
              <form onSubmit={handleEdit} className="space-y-4 mt-4">
                <div>
                  <Label>Nome</Label>
                  <Input value={editingClient.name} onChange={(e) => setEditingClient({...editingClient, name: e.target.value})} required />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={editingClient.email} onChange={(e) => setEditingClient({...editingClient, email: e.target.value})} required />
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
                <Button type="submit" className="w-full">Salvar Alterações</Button>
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
                  <div>
                    <h3 className="font-semibold text-lg">{client.name}</h3>
                    <p className="text-slate-600">{client.email}</p>
                    <span className={`inline-block px-2 py-1 text-xs rounded-full mt-2 ${client.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                      {client.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingClient(client);
                        setEditDialogOpen(true);
                      }}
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
