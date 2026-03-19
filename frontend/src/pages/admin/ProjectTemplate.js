import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { templateAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Plus, GripVertical, Trash2, RotateCcw, Save } from 'lucide-react';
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

const SortablePhase = ({ phase, index, onUpdate, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: index });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white border border-slate-200 rounded-lg p-4 mb-3" data-testid={`template-phase-${index}`}>
      <div className="flex items-start gap-3">
        <div {...attributes} {...listeners} className="cursor-grab mt-1">
          <GripVertical className="w-5 h-5 text-slate-400" />
        </div>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <Label className="text-xs">Nome da Fase</Label>
            <Input
              value={phase.name}
              onChange={(e) => onUpdate(index, { ...phase, name: e.target.value })}
              placeholder="Ex: Elétrica"
            />
          </div>
          <div className="md:col-span-5">
            <Label className="text-xs">Descrição</Label>
            <Textarea
              value={phase.description}
              onChange={(e) => onUpdate(index, { ...phase, description: e.target.value })}
              placeholder="Descrição detalhada"
              rows={1}
            />
          </div>
          <div className="md:col-span-2">
            <Label className="text-xs">Dias Estimados</Label>
            <Input
              type="number"
              min="1"
              value={phase.estimated_days}
              onChange={(e) => onUpdate(index, { ...phase, estimated_days: parseInt(e.target.value) || 1 })}
            />
          </div>
          <div className="md:col-span-1 flex items-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(index)}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminProjectTemplate = () => {
  const [template, setTemplate] = useState(null);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadTemplate();
  }, []);

  const loadTemplate = async () => {
    try {
      const response = await templateAPI.get();
      setTemplate(response.data);
      setPhases(response.data.phases || []);
    } catch (error) {
      toast.error('Erro ao carregar template');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPhase = () => {
    const newPhase = {
      name: '',
      description: '',
      estimated_days: 1,
      status: 'pending'
    };
    setPhases([...phases, newPhase]);
  };

  const handleUpdatePhase = (index, updatedPhase) => {
    const newPhases = [...phases];
    newPhases[index] = updatedPhase;
    setPhases(newPhases);
  };

  const handleDeletePhase = (index) => {
    const newPhases = phases.filter((_, i) => i !== index);
    setPhases(newPhases);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setPhases((items) => {
        const oldIndex = active.id;
        const newIndex = over.id;
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSave = async () => {
    // Validate
    const emptyPhases = phases.filter(p => !p.name || !p.description);
    if (emptyPhases.length > 0) {
      toast.error('Todas as fases devem ter nome e descrição');
      return;
    }

    setSaving(true);
    try {
      await templateAPI.update(phases);
      toast.success('Template salvo com sucesso!');
      loadTemplate();
    } catch (error) {
      toast.error('Erro ao salvar template');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Deseja resetar para o template padrão original? Esta ação não pode ser desfeita.')) {
      return;
    }

    setSaving(true);
    try {
      await templateAPI.reset();
      toast.success('Template resetado com sucesso!');
      loadTemplate();
    } catch (error) {
      toast.error('Erro ao resetar template');
    } finally {
      setSaving(false);
    }
  };

  const totalDays = phases.reduce((sum, phase) => sum + (phase.estimated_days || 0), 0);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <AdminSidebar />
        <AdminMobileBottomNav />
        <div className="flex-1 md:ml-64 flex items-center justify-center">
          <div className="text-center">Carregando...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="template-page-title">
            Editar Projeto Padrão
          </h1>
          <p className="text-slate-600">
            Configure as fases que serão importadas automaticamente nos novos projetos
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-600 mb-1">Total de Fases</p>
              <p className="text-3xl font-bold text-blue-600">{phases.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-600 mb-1">Duração Total</p>
              <p className="text-3xl font-bold text-emerald-600">{totalDays} dias</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-600 mb-1">Duração Estimada</p>
              <p className="text-3xl font-bold text-blue-600">~{Math.ceil(totalDays / 30)} meses</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center justify-center">
              <Button
                onClick={handleReset}
                variant="outline"
                className="w-full text-slate-600"
                data-testid="reset-template-button"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Resetar
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Fases do Projeto Padrão</CardTitle>
            <div className="flex gap-2">
              <Button onClick={handleAddPhase} variant="outline" data-testid="add-phase-button">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Fase
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-700"
                data-testid="save-template-button"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Salvando...' : 'Salvar Template'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {phases.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p>Nenhuma fase configurada</p>
                <Button onClick={handleAddPhase} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeira Fase
                </Button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={phases.map((_, idx) => idx)}
                  strategy={verticalListSortingStrategy}
                >
                  {phases.map((phase, index) => (
                    <SortablePhase
                      key={index}
                      phase={phase}
                      index={index}
                      onUpdate={handleUpdatePhase}
                      onDelete={handleDeletePhase}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>💡 Dica:</strong> Arraste as fases para reordená-las. As mudanças só serão aplicadas aos novos projetos após clicar em "Salvar Template".
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminProjectTemplate;
