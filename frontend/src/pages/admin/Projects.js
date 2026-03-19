import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { projectsAPI, clientsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Trash2, Edit } from 'lucide-react';

const AdminProjects = () => {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [newProject, setNewProject] = useState({ title: '', client_id: '' });
  const [editProject, setEditProject] = useState({ project_id: '', title: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [projectsRes, clientsRes] = await Promise.all([
        projectsAPI.getAll(),
        clientsAPI.getAll()
      ]);
      setProjects(projectsRes.data);
      setClients(clientsRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await projectsAPI.create(newProject);
      toast.success('Projeto criado com sucesso!');
      setDialogOpen(false);
      setNewProject({ title: '', client_id: '' });
      loadData();
    } catch (error) {
      toast.error('Erro ao criar projeto');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editProject.title.trim()) {
      toast.error('O nome do projeto é obrigatório');
      return;
    }
    try {
      await projectsAPI.update(editProject.project_id, { title: editProject.title });
      toast.success('Projeto atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditProject({ project_id: '', title: '' });
      loadData();
    } catch (error) {
      toast.error('Erro ao atualizar projeto');
    }
  };

  const openEditDialog = (project) => {
    setEditProject({ project_id: project.project_id, title: project.title });
    setEditDialogOpen(true);
  };

  const handleDelete = async (projectId, projectTitle) => {
    if (!window.confirm(`Tem certeza que deseja deletar o projeto "${projectTitle}"? Todas as fases e arquivos serão removidos.`)) {
      return;
    }

    try {
      await projectsAPI.delete(projectId);
      toast.success('Projeto deletado com sucesso!');
      loadData();
    } catch (error) {
      toast.error('Erro ao deletar projeto');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="projects-page-title">Projetos</h1>
            <p className="text-slate-600">Gerencie todos os projetos de obra</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 hover:bg-slate-800" data-testid="create-project-button">
                <Plus className="w-4 h-4 mr-2" />
                Novo Projeto
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle className="text-slate-900">Criar Novo Projeto</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-4">
                <div>
                  <Label>Título da Obra</Label>
                  <Input value={newProject.title} onChange={(e) => setNewProject({...newProject, title: e.target.value})} required />
                </div>
                <div>
                  <Label>Cliente</Label>
                  <Select value={newProject.client_id} onValueChange={(value) => setNewProject({...newProject, client_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map(client => (
                        <SelectItem key={client.user_id} value={client.user_id}>{client.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full">Criar Projeto</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div key={project.project_id} className="relative group" data-testid={`project-${project.project_id}`}>
                <Link to={`/admin/projects/${project.project_id}`}>
                  <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FolderKanban className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg mb-1">{project.title}</h3>
                        <p className="text-sm text-slate-600">Início: {new Date(project.start_date).toLocaleDateString('pt-BR')}</p>
                      </div>
                    </div>
                  </Card>
                </Link>
                {/* Action buttons */}
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openEditDialog(project);
                    }}
                    className="bg-white text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    data-testid={`edit-project-${project.project_id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDelete(project.project_id, project.title);
                    }}
                    className="bg-white text-red-600 hover:text-red-700 hover:bg-red-50"
                    data-testid={`delete-project-${project.project_id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Project Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Editar Projeto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4 mt-4">
              <div>
                <Label>Nome do Projeto</Label>
                <Input 
                  value={editProject.title} 
                  onChange={(e) => setEditProject({...editProject, title: e.target.value})} 
                  placeholder="Digite o nome do projeto"
                  required 
                />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setEditDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Salvar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminProjects;
