import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { projectsAPI, phasesAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, GripVertical, Trash2, Upload } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortablePhase = ({ phase, onUpdate, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: phase.phase_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white border border-slate-200 rounded-lg p-4 mb-3" data-testid={`phase-${phase.phase_id}`}>
      <div className="flex items-start gap-3">
        <div {...attributes} {...listeners} className="cursor-grab mt-1">
          <GripVertical className="w-5 h-5 text-slate-400" />
        </div>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <p className="font-medium">{phase.name}</p>
            <p className="text-sm text-slate-600">{phase.description}</p>
          </div>
          <div className="text-sm text-slate-600">
            {phase.estimated_days} dias
          </div>
          <div>
            <Select value={phase.status} onValueChange={(value) => onUpdate(phase.phase_id, { status: value })}>
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="in_progress">Em Andamento</SelectItem>
                <SelectItem value="completed">Concluído</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Button variant="ghost" size="sm" onClick={() => onDelete(phase.phase_id)} className="text-red-600 hover:text-red-700">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminProjectDetail = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [phases, setPhases] = useState([]);
  const [files, setFiles] = useState([]);
  const [newPhase, setNewPhase] = useState({ name: '', description: '', estimated_days: 1, status: 'pending' });
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const [projectRes, phasesRes, filesRes] = await Promise.all([
        projectsAPI.getById(projectId),
        projectsAPI.getPhases(projectId),
        projectsAPI.getFiles(projectId),
      ]);
      setProject(projectRes.data);
      setPhases(phasesRes.data);
      setFiles(filesRes.data);
    } catch (error) {
      toast.error('Erro ao carregar projeto');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPhase = async (e) => {
    e.preventDefault();
    try {
      await projectsAPI.createPhase(projectId, newPhase);
      toast.success('Fase adicionada!');
      setNewPhase({ name: '', description: '', estimated_days: 1, status: 'pending' });
      loadProject();
    } catch (error) {
      toast.error('Erro ao adicionar fase');
    }
  };

  const handleUpdatePhase = async (phaseId, data) => {
    try {
      await phasesAPI.update(phaseId, data);
      toast.success('Fase atualizada!');
      loadProject();
    } catch (error) {
      toast.error('Erro ao atualizar fase');
    }
  };

  const handleDeletePhase = async (phaseId) => {
    try {
      await phasesAPI.delete(phaseId);
      toast.success('Fase removida!');
      loadProject();
    } catch (error) {
      toast.error('Erro ao remover fase');
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = phases.findIndex((p) => p.phase_id === active.id);
      const newIndex = phases.findIndex((p) => p.phase_id === over.id);
      const newPhases = arrayMove(phases, oldIndex, newIndex);
      setPhases(newPhases);
      
      // Update order in backend
      const orders = newPhases.map((p, idx) => ({ phase_id: p.phase_id, order: idx }));
      await phasesAPI.reorder(orders);
      toast.success('Ordem atualizada!');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        await projectsAPI.uploadFile(projectId, file);
        toast.success('Arquivo enviado!');
        loadProject();
      } catch (error) {
        toast.error('Erro ao enviar arquivo');
      }
    }
  };

  const handleDeleteFile = async (fileId, filename) => {
    if (!window.confirm(`Deseja deletar o arquivo "${filename}"?`)) {
      return;
    }

    try {
      await projectsAPI.deleteFile(fileId);
      toast.success('Arquivo deletado!');
      loadProject();
    } catch (error) {
      toast.error('Erro ao deletar arquivo');
    }
  };

  const handleImportTemplate = async () => {
    if (!window.confirm('Deseja importar o projeto padrão? As fases atuais serão substituídas.')) {
      return;
    }

    try {
      const response = await projectsAPI.importTemplate(projectId);
      toast.success(response.data.message);
      loadProject();
    } catch (error) {
      toast.error('Erro ao importar template');
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <div className="flex-1 md:ml-64 p-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="project-detail-title">{project.title}</h1>
            <p className="text-slate-600">Início: {new Date(project.start_date).toLocaleDateString('pt-BR')}</p>
          </div>
          <Button
            onClick={handleImportTemplate}
            variant="outline"
            className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300"
            data-testid="import-template-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Importar Projeto Padrão
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Etapas do Projeto</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddPhase} className="mb-6 p-4 bg-slate-50 rounded-lg space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="Nome da fase" value={newPhase.name} onChange={(e) => setNewPhase({...newPhase, name: e.target.value})} required />
                    <Input placeholder="Dias" type="number" value={newPhase.estimated_days} onChange={(e) => setNewPhase({...newPhase, estimated_days: parseInt(e.target.value)})} required />
                  </div>
                  <Textarea placeholder="Descrição" value={newPhase.description} onChange={(e) => setNewPhase({...newPhase, description: e.target.value})} required />
                  <Button type="submit" size="sm"><Plus className="w-4 h-4 mr-2" />Adicionar Fase</Button>
                </form>

                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={phases.map(p => p.phase_id)} strategy={verticalListSortingStrategy}>
                    {phases.map((phase) => (
                      <SortablePhase key={phase.phase_id} phase={phase} onUpdate={handleUpdatePhase} onDelete={handleDeletePhase} />
                    ))}
                  </SortableContext>
                </DndContext>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Arquivos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Label htmlFor="file-upload" className="cursor-pointer">
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-slate-400 transition-colors">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                      <p className="text-sm text-slate-600">Clique para enviar arquivo</p>
                    </div>
                  </Label>
                  <Input id="file-upload" type="file" className="hidden" onChange={handleFileUpload} />
                </div>
                <div className="space-y-2">
                  {files.map((file) => (
                    <div key={file.file_id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors group">
                      <a 
                        href={`${process.env.REACT_APP_BACKEND_URL}${file.file_path}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="flex-1"
                      >
                        <p className="text-sm font-medium">{file.filename}</p>
                        <p className="text-xs text-slate-600">{new Date(file.uploaded_at).toLocaleDateString('pt-BR')}</p>
                      </a>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFile(file.file_id, file.filename)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-file-${file.file_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProjectDetail;
