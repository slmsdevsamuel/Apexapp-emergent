import React, { useEffect, useState, useRef } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { sectorsTemplateAPI, projectsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { 
  Plus, 
  Trash2, 
  RotateCcw, 
  Save, 
  ChevronDown, 
  ChevronRight,
  Hammer,
  Sofa,
  Eye,
  Megaphone,
  GripVertical,
  Upload,
  Palette,
  Image as ImageIcon
} from 'lucide-react';

const SECTOR_ICONS = {
  obra: Hammer,
  movelaria: Sofa,
  visual: Eye,
  marketing: Megaphone,
};

const SECTOR_COLORS = {
  obra: { bg: 'bg-orange-500', light: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-300' },
  movelaria: { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-300' },
  visual: { bg: 'bg-purple-500', light: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-300' },
  marketing: { bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-300' },
};

// Preset colors for custom sectors
const COLOR_PRESETS = [
  { name: 'Laranja', value: '#f97316' },
  { name: 'Âmbar', value: '#f59e0b' },
  { name: 'Roxo', value: '#a855f7' },
  { name: 'Azul', value: '#3b82f6' },
  { name: 'Verde', value: '#22c55e' },
  { name: 'Rosa', value: '#ec4899' },
  { name: 'Vermelho', value: '#ef4444' },
  { name: 'Ciano', value: '#06b6d4' },
  { name: 'Índigo', value: '#6366f1' },
  { name: 'Cinza', value: '#6b7280' },
];

const ProjectTemplate = () => {
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedSectors, setExpandedSectors] = useState({});
  const [expandedProcesses, setExpandedProcesses] = useState({});
  const iconInputRef = useRef(null);
  
  // Dialog states
  const [addProcessDialog, setAddProcessDialog] = useState({ open: false, sectorIndex: null });
  const [addStepDialog, setAddStepDialog] = useState({ open: false, sectorIndex: null, processIndex: null });
  const [editProcessDialog, setEditProcessDialog] = useState({ open: false, sectorIndex: null, processIndex: null, data: null });
  const [editStepDialog, setEditStepDialog] = useState({ open: false, sectorIndex: null, processIndex: null, stepIndex: null, data: null });
  const [addSectorDialog, setAddSectorDialog] = useState(false);
  
  const [newProcess, setNewProcess] = useState({ name: '', description: '' });
  const [newStep, setNewStep] = useState({ name: '', description: '', estimated_days: 1 });
  const [newSector, setNewSector] = useState({ sector_type: '', name: '', icon_url: null, color: '#3b82f6' });
  const [uploadingIcon, setUploadingIcon] = useState(false);

  useEffect(() => {
    loadTemplate();
  }, []);

  const loadTemplate = async () => {
    try {
      const res = await sectorsTemplateAPI.get();
      setSectors(res.data.sectors || []);
      
      // Auto-expand all sectors
      const expanded = {};
      res.data.sectors?.forEach((s, i) => { expanded[i] = true; });
      setExpandedSectors(expanded);
    } catch (error) {
      toast.error('Erro ao carregar template');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await sectorsTemplateAPI.update(sectors);
      toast.success('Template salvo com sucesso!');
    } catch (error) {
      toast.error('Erro ao salvar template');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Deseja resetar o template para o padrão? Todas as alterações serão perdidas.')) {
      return;
    }
    try {
      await sectorsTemplateAPI.reset();
      toast.success('Template resetado!');
      loadTemplate();
    } catch (error) {
      toast.error('Erro ao resetar template');
    }
  };

  const toggleSector = (index) => {
    setExpandedSectors(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const toggleProcess = (sectorIndex, processIndex) => {
    const key = `${sectorIndex}-${processIndex}`;
    setExpandedProcesses(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Add Process
  const handleAddProcess = () => {
    if (!newProcess.name.trim()) {
      toast.error('Nome do processo é obrigatório');
      return;
    }
    
    const updatedSectors = [...sectors];
    const maxOrder = Math.max(...(updatedSectors[addProcessDialog.sectorIndex].processes?.map(p => p.order) || [-1]), -1);
    
    updatedSectors[addProcessDialog.sectorIndex].processes = [
      ...(updatedSectors[addProcessDialog.sectorIndex].processes || []),
      {
        name: newProcess.name,
        description: newProcess.description,
        order: maxOrder + 1,
        steps: []
      }
    ];
    
    setSectors(updatedSectors);
    setAddProcessDialog({ open: false, sectorIndex: null });
    setNewProcess({ name: '', description: '' });
    toast.success('Processo adicionado!');
  };

  // Add Step
  const handleAddStep = () => {
    if (!newStep.name.trim()) {
      toast.error('Nome da fase é obrigatório');
      return;
    }
    
    const updatedSectors = [...sectors];
    const process = updatedSectors[addStepDialog.sectorIndex].processes[addStepDialog.processIndex];
    const maxOrder = Math.max(...(process.steps?.map(s => s.order) || [-1]), -1);
    
    process.steps = [
      ...(process.steps || []),
      {
        name: newStep.name,
        description: newStep.description,
        estimated_days: newStep.estimated_days,
        order: maxOrder + 1,
        status: 'pending'
      }
    ];
    
    setSectors(updatedSectors);
    setAddStepDialog({ open: false, sectorIndex: null, processIndex: null });
    setNewStep({ name: '', description: '', estimated_days: 1 });
    toast.success('Fase adicionada!');
  };

  // Delete Process
  const handleDeleteProcess = (sectorIndex, processIndex) => {
    if (!window.confirm('Deseja deletar este processo e todas as suas fases?')) return;
    
    const updatedSectors = [...sectors];
    updatedSectors[sectorIndex].processes.splice(processIndex, 1);
    setSectors(updatedSectors);
    toast.success('Processo deletado!');
  };

  // Delete Step
  const handleDeleteStep = (sectorIndex, processIndex, stepIndex) => {
    if (!window.confirm('Deseja deletar esta fase?')) return;
    
    const updatedSectors = [...sectors];
    updatedSectors[sectorIndex].processes[processIndex].steps.splice(stepIndex, 1);
    setSectors(updatedSectors);
    toast.success('Fase deletada!');
  };

  // Add Sector
  const handleAddSector = () => {
    if (!newSector.name.trim()) {
      toast.error('Nome do setor é obrigatório');
      return;
    }
    if (!newSector.sector_type.trim()) {
      toast.error('Tipo do setor é obrigatório');
      return;
    }
    
    const maxOrder = Math.max(...sectors.map(s => s.order || 0), -1);
    const newSectorObj = {
      sector_type: newSector.sector_type,
      name: newSector.name,
      icon_url: newSector.icon_url || null,
      color: newSector.color || '#3b82f6',
      order: maxOrder + 1,
      processes: []
    };
    
    setSectors([...sectors, newSectorObj]);
    setAddSectorDialog(false);
    setNewSector({ sector_type: '', name: '', icon_url: null, color: '#3b82f6' });
    toast.success('Setor adicionado!');
  };

  // Handle icon upload for sector
  const handleIconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadingIcon(true);
    try {
      const response = await projectsAPI.uploadSectorIcon(file);
      setNewSector({ ...newSector, icon_url: response.data.icon_url });
      toast.success('Ícone enviado!');
    } catch (error) {
      toast.error('Erro ao enviar ícone');
    } finally {
      setUploadingIcon(false);
    }
  };

  // Delete Sector
  const handleDeleteSector = (sectorIndex) => {
    if (!window.confirm(`Deseja deletar o setor "${sectors[sectorIndex].name}" e todos os seus processos e fases?`)) return;
    
    const updatedSectors = [...sectors];
    updatedSectors.splice(sectorIndex, 1);
    setSectors(updatedSectors);
    toast.success('Setor deletado!');
  };

  // Edit Process
  const handleEditProcess = () => {
    const updatedSectors = [...sectors];
    updatedSectors[editProcessDialog.sectorIndex].processes[editProcessDialog.processIndex] = {
      ...updatedSectors[editProcessDialog.sectorIndex].processes[editProcessDialog.processIndex],
      name: editProcessDialog.data.name,
      description: editProcessDialog.data.description
    };
    setSectors(updatedSectors);
    setEditProcessDialog({ open: false, sectorIndex: null, processIndex: null, data: null });
    toast.success('Processo atualizado!');
  };

  // Edit Step
  const handleEditStep = () => {
    const updatedSectors = [...sectors];
    updatedSectors[editStepDialog.sectorIndex].processes[editStepDialog.processIndex].steps[editStepDialog.stepIndex] = {
      ...updatedSectors[editStepDialog.sectorIndex].processes[editStepDialog.processIndex].steps[editStepDialog.stepIndex],
      name: editStepDialog.data.name,
      description: editStepDialog.data.description,
      estimated_days: editStepDialog.data.estimated_days
    };
    setSectors(updatedSectors);
    setEditStepDialog({ open: false, sectorIndex: null, processIndex: null, stepIndex: null, data: null });
    toast.success('Fase atualizada!');
  };

  // Calculate stats
  const totalProcesses = sectors.reduce((acc, s) => acc + (s.processes?.length || 0), 0);
  const totalSteps = sectors.reduce((acc, s) => 
    acc + (s.processes?.reduce((acc2, p) => acc2 + (p.steps?.length || 0), 0) || 0), 0
  );
  const totalDays = sectors.reduce((acc, s) => 
    acc + (s.processes?.reduce((acc2, p) => 
      acc2 + (p.steps?.reduce((acc3, st) => acc3 + (st.estimated_days || 0), 0) || 0), 0
    ) || 0), 0
  );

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
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-slate-900 mb-2" data-testid="template-title">
              Editar Projeto Padrão
            </h1>
            <p className="text-slate-600">Configure os setores, processos e fases que serão importados nos novos projetos</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAddSectorDialog(true)} data-testid="add-sector-btn">
              <Plus className="w-4 h-4 mr-2" />
              Novo Setor
            </Button>
            <Button variant="outline" onClick={handleReset} data-testid="reset-template-btn">
              <RotateCcw className="w-4 h-4 mr-2" />
              Resetar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700" data-testid="save-template-btn">
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Template'}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-slate-600">Setores</p>
              <p className="text-2xl font-bold text-slate-900">{sectors.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-slate-600">Total de Processos</p>
              <p className="text-2xl font-bold text-blue-600">{totalProcesses}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-slate-600">Total de Fases</p>
              <p className="text-2xl font-bold text-emerald-600">{totalSteps}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-slate-600">Duração Estimada</p>
              <p className="text-2xl font-bold text-orange-600">{totalDays} dias</p>
            </CardContent>
          </Card>
        </div>

        {/* Sectors */}
        <div className="space-y-4">
          {sectors.map((sector, sectorIndex) => {
            const SectorIcon = SECTOR_ICONS[sector.sector_type] || Hammer;
            const hasCustomColor = sector.color && sector.color.startsWith('#');
            const colors = hasCustomColor ? null : (SECTOR_COLORS[sector.sector_type] || SECTOR_COLORS.obra);
            const isExpanded = expandedSectors[sectorIndex];

            return (
              <Card 
                key={sectorIndex} 
                className="overflow-hidden border-l-4" 
                style={hasCustomColor ? { borderLeftColor: sector.color } : undefined}
                data-testid={`sector-${sector.sector_type}`}
              >
                {/* Sector Header */}
                <div 
                  className="p-4 cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between"
                  onClick={() => toggleSector(sectorIndex)}
                >
                  <div className="flex items-center gap-3">
                    {sector.icon_url ? (
                      <img 
                        src={sector.icon_url} 
                        alt={sector.name} 
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div 
                        className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors?.bg || ''}`}
                        style={hasCustomColor ? { backgroundColor: sector.color } : undefined}
                      >
                        <SectorIcon className="w-5 h-5 text-white" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">{sector.name}</h3>
                      <p className="text-sm text-slate-500">
                        {sector.processes?.length || 0} processos • {' '}
                        {sector.processes?.reduce((acc, p) => acc + (p.steps?.length || 0), 0) || 0} fases
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAddProcessDialog({ open: true, sectorIndex });
                      }}
                      data-testid={`add-process-${sector.sector_type}`}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Processo
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSector(sectorIndex);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </div>

                {/* Processes */}
                {isExpanded && (
                  <div 
                    className={`p-4 space-y-3 ${colors?.light || 'bg-slate-50'}`}
                    style={hasCustomColor ? { backgroundColor: `${sector.color}15` } : undefined}
                  >
                    {(!sector.processes || sector.processes.length === 0) ? (
                      <p className="text-center text-slate-500 py-4">Nenhum processo neste setor</p>
                    ) : (
                      sector.processes.sort((a, b) => a.order - b.order).map((process, processIndex) => {
                        const processKey = `${sectorIndex}-${processIndex}`;
                        const isProcessExpanded = expandedProcesses[processKey] !== false;

                        return (
                          <div key={processIndex} className="bg-white rounded-lg border border-slate-200">
                            {/* Process Header */}
                            <div className="p-3 flex items-center justify-between">
                              <div 
                                className="flex items-center gap-2 flex-1 cursor-pointer"
                                onClick={() => toggleProcess(sectorIndex, processIndex)}
                              >
                                <GripVertical className="w-4 h-4 text-slate-400" />
                                {isProcessExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                <div className="flex-1">
                                  <h4 className="font-semibold text-slate-900">{process.name}</h4>
                                  <p className="text-xs text-slate-500">{process.description}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-slate-500 mr-2">
                                  {process.steps?.length || 0} fases
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setAddStepDialog({ 
                                    open: true, 
                                    sectorIndex, 
                                    processIndex 
                                  })}
                                  title="Adicionar fase"
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditProcessDialog({
                                    open: true,
                                    sectorIndex,
                                    processIndex,
                                    data: { name: process.name, description: process.description }
                                  })}
                                  title="Editar processo"
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  Editar
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleDeleteProcess(sectorIndex, processIndex)}
                                  title="Deletar processo"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>

                            {/* Steps */}
                            {isProcessExpanded && process.steps && process.steps.length > 0 && (
                              <div className="border-t border-slate-100 p-3 bg-slate-50 space-y-2">
                                {process.steps.sort((a, b) => a.order - b.order).map((step, stepIndex) => (
                                  <div 
                                    key={stepIndex} 
                                    className="flex items-center gap-3 p-3 bg-white rounded border border-slate-200"
                                  >
                                    <GripVertical className="w-4 h-4 text-slate-400" />
                                    <div className="flex-1">
                                      <p className="text-sm font-medium text-slate-900">{step.name}</p>
                                      <p className="text-xs text-slate-500">{step.description}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs px-2 py-1 bg-slate-100 rounded text-slate-600">
                                        {step.estimated_days} dias
                                      </span>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setEditStepDialog({
                                          open: true,
                                          sectorIndex,
                                          processIndex,
                                          stepIndex,
                                          data: { 
                                            name: step.name, 
                                            description: step.description,
                                            estimated_days: step.estimated_days
                                          }
                                        })}
                                        className="text-blue-600 hover:text-blue-700 text-xs"
                                      >
                                        Editar
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700"
                                        onClick={() => handleDeleteStep(sectorIndex, processIndex, stepIndex)}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Add Process Dialog */}
        <Dialog open={addProcessDialog.open} onOpenChange={(open) => setAddProcessDialog({ open, sectorIndex: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Processo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Nome do Processo *</Label>
                <Input 
                  value={newProcess.name} 
                  onChange={(e) => setNewProcess({ ...newProcess, name: e.target.value })}
                  placeholder="Ex: Instalação Elétrica"
                />
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea 
                  value={newProcess.description} 
                  onChange={(e) => setNewProcess({ ...newProcess, description: e.target.value })}
                  placeholder="Descrição do processo..."
                  rows={2}
                />
              </div>
              <Button onClick={handleAddProcess} className="w-full">
                Adicionar Processo
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Step Dialog */}
        <Dialog open={addStepDialog.open} onOpenChange={(open) => setAddStepDialog({ open, sectorIndex: null, processIndex: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Fase</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Nome da Fase *</Label>
                <Input 
                  value={newStep.name} 
                  onChange={(e) => setNewStep({ ...newStep, name: e.target.value })}
                  placeholder="Ex: Compra do Material"
                />
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea 
                  value={newStep.description} 
                  onChange={(e) => setNewStep({ ...newStep, description: e.target.value })}
                  placeholder="Descrição da fase..."
                  rows={2}
                />
              </div>
              <div>
                <Label>Dias Estimados</Label>
                <Input 
                  type="number"
                  min="1"
                  value={newStep.estimated_days} 
                  onChange={(e) => setNewStep({ ...newStep, estimated_days: parseInt(e.target.value) || 1 })}
                />
              </div>
              <Button onClick={handleAddStep} className="w-full">
                Adicionar Fase
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Process Dialog */}
        <Dialog open={editProcessDialog.open} onOpenChange={(open) => !open && setEditProcessDialog({ open: false, sectorIndex: null, processIndex: null, data: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Editar Processo</DialogTitle>
            </DialogHeader>
            {editProcessDialog.data && (
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Nome do Processo *</Label>
                  <Input 
                    value={editProcessDialog.data.name} 
                    onChange={(e) => setEditProcessDialog({ 
                      ...editProcessDialog, 
                      data: { ...editProcessDialog.data, name: e.target.value } 
                    })}
                  />
                </div>
                <div>
                  <Label>Descrição</Label>
                  <Textarea 
                    value={editProcessDialog.data.description} 
                    onChange={(e) => setEditProcessDialog({ 
                      ...editProcessDialog, 
                      data: { ...editProcessDialog.data, description: e.target.value } 
                    })}
                    rows={2}
                  />
                </div>
                <Button onClick={handleEditProcess} className="w-full">
                  Salvar Alterações
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Step Dialog */}
        <Dialog open={editStepDialog.open} onOpenChange={(open) => !open && setEditStepDialog({ open: false, sectorIndex: null, processIndex: null, stepIndex: null, data: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Editar Fase</DialogTitle>
            </DialogHeader>
            {editStepDialog.data && (
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Nome da Fase *</Label>
                  <Input 
                    value={editStepDialog.data.name} 
                    onChange={(e) => setEditStepDialog({ 
                      ...editStepDialog, 
                      data: { ...editStepDialog.data, name: e.target.value } 
                    })}
                  />
                </div>
                <div>
                  <Label>Descrição</Label>
                  <Textarea 
                    value={editStepDialog.data.description} 
                    onChange={(e) => setEditStepDialog({ 
                      ...editStepDialog, 
                      data: { ...editStepDialog.data, description: e.target.value } 
                    })}
                    rows={2}
                  />
                </div>
                <div>
                  <Label>Dias Estimados</Label>
                  <Input 
                    type="number"
                    min="1"
                    value={editStepDialog.data.estimated_days} 
                    onChange={(e) => setEditStepDialog({ 
                      ...editStepDialog, 
                      data: { ...editStepDialog.data, estimated_days: parseInt(e.target.value) || 1 } 
                    })}
                  />
                </div>
                <Button onClick={handleEditStep} className="w-full">
                  Salvar Alterações
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Add Sector Dialog */}
        <Dialog open={addSectorDialog} onOpenChange={(open) => {
          setAddSectorDialog(open);
          if (!open) setNewSector({ sector_type: '', name: '', icon_url: null, color: '#3b82f6' });
        }}>
          <DialogContent className="bg-white max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Novo Setor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Tipo do Setor *</Label>
                <Input 
                  value={newSector.sector_type} 
                  onChange={(e) => setNewSector({ ...newSector, sector_type: e.target.value })}
                  placeholder="Ex: Obra, Movelaria, Elétrica, Hidráulica..."
                />
                <p className="text-xs text-slate-500 mt-1">Digite qualquer nome para o tipo de setor</p>
              </div>
              <div>
                <Label>Nome do Setor *</Label>
                <Input 
                  value={newSector.name} 
                  onChange={(e) => setNewSector({ ...newSector, name: e.target.value })}
                  placeholder="Ex: Obra Principal, Reforma da Fachada..."
                />
              </div>
              
              {/* Color Picker */}
              <div>
                <Label className="flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Cor do Setor
                </Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => setNewSector({ ...newSector, color: color.value })}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        newSector.color === color.value 
                          ? 'border-slate-900 scale-110' 
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-sm text-slate-500">Ou escolha:</span>
                  <input 
                    type="color" 
                    value={newSector.color} 
                    onChange={(e) => setNewSector({ ...newSector, color: e.target.value })}
                    className="w-10 h-8 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Icon Upload */}
              <div>
                <Label className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Ícone Personalizado (Opcional)
                </Label>
                <div className="flex items-center gap-3 mt-2">
                  {newSector.icon_url ? (
                    <div className="relative">
                      <img 
                        src={newSector.icon_url} 
                        alt="Ícone" 
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setNewSector({ ...newSector, icon_url: null })}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div 
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-white"
                      style={{ backgroundColor: newSector.color }}
                    >
                      <Hammer className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <input 
                      type="file" 
                      ref={iconInputRef}
                      accept="image/*" 
                      onChange={handleIconUpload} 
                      className="hidden"
                    />
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm"
                      onClick={() => iconInputRef.current?.click()}
                      disabled={uploadingIcon}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingIcon ? 'Enviando...' : 'Enviar Ícone'}
                    </Button>
                    <p className="text-xs text-slate-500 mt-1">PNG, JPG ou SVG</p>
                  </div>
                </div>
              </div>

              <Button onClick={handleAddSector} className="w-full" disabled={uploadingIcon}>
                Adicionar Setor
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default ProjectTemplate;
