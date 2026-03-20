import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { projectsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { 
  Plus, 
  Trash2, 
  Upload, 
  ChevronDown, 
  ChevronRight,
  Hammer,
  Sofa,
  Eye,
  Megaphone,
  FileText,
  Package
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

const AdminProjectDetail = () => {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedSectors, setExpandedSectors] = useState({});
  const [expandedProcesses, setExpandedProcesses] = useState({});
  
  // Dialog states
  const [addProcessDialog, setAddProcessDialog] = useState({ open: false, sectorId: null });
  const [addStepDialog, setAddStepDialog] = useState({ open: false, sectorId: null, processId: null });
  const [addSectorDialog, setAddSectorDialog] = useState(false);
  const [newProcess, setNewProcess] = useState({ name: '', description: '' });
  const [newStep, setNewStep] = useState({ name: '', description: '', estimated_days: 1, status: 'pending' });
  const [newSector, setNewSector] = useState({ sector_type: 'obra', name: '' });

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const [projectRes, filesRes] = await Promise.all([
        projectsAPI.getById(projectId),
        projectsAPI.getFiles(projectId),
      ]);
      setProject(projectRes.data);
      setFiles(filesRes.data);
      
      // Load sectors
      try {
        const sectorsRes = await projectsAPI.getSectors(projectId);
        setSectors(sectorsRes.data);
        // Auto-expand all sectors
        const expanded = {};
        sectorsRes.data.forEach(s => { expanded[s.sector_id] = true; });
        setExpandedSectors(expanded);
      } catch (e) {
        setSectors([]);
      }
    } catch (error) {
      toast.error('Erro ao carregar projeto');
    } finally {
      setLoading(false);
    }
  };

  const handleImportTemplate = async () => {
    if (!window.confirm('Deseja importar o template de setores padrão? Isso substituirá os setores existentes.')) {
      return;
    }

    try {
      await projectsAPI.importSectorsTemplate(projectId);
      toast.success('Template importado com sucesso!');
      loadProject();
    } catch (error) {
      toast.error('Erro ao importar template');
    }
  };

  const handleUpdateStepStatus = async (sectorId, processId, stepId, newStatus) => {
    try {
      await projectsAPI.updateStepStatus(projectId, sectorId, processId, stepId, newStatus);
      
      // Update local state without reloading the page
      setSectors(prevSectors => {
        return prevSectors.map(sector => {
          if (sector.sector_id === sectorId) {
            return {
              ...sector,
              processes: sector.processes.map(process => {
                if (process.process_id === processId) {
                  return {
                    ...process,
                    steps: process.steps.map(step => {
                      if (step.step_id === stepId) {
                        return { ...step, status: newStatus };
                      }
                      return step;
                    })
                  };
                }
                return process;
              })
            };
          }
          return sector;
        });
      });
      
      toast.success('Status atualizado!');
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const handleAddProcess = async () => {
    if (!newProcess.name.trim()) {
      toast.error('Nome do processo é obrigatório');
      return;
    }
    
    try {
      const response = await projectsAPI.addProcess(projectId, addProcessDialog.sectorId, {
        name: newProcess.name,
        description: newProcess.description,
        steps: []
      });
      
      // Update local state
      setSectors(prevSectors => {
        return prevSectors.map(sector => {
          if (sector.sector_id === addProcessDialog.sectorId) {
            return {
              ...sector,
              processes: [...(sector.processes || []), response.data]
            };
          }
          return sector;
        });
      });
      
      toast.success('Processo adicionado!');
      setAddProcessDialog({ open: false, sectorId: null });
      setNewProcess({ name: '', description: '' });
    } catch (error) {
      toast.error('Erro ao adicionar processo');
    }
  };

  const handleAddStep = async () => {
    if (!newStep.name.trim()) {
      toast.error('Nome da fase é obrigatório');
      return;
    }
    
    try {
      const response = await projectsAPI.addStep(projectId, addStepDialog.sectorId, addStepDialog.processId, newStep);
      
      // Update local state
      setSectors(prevSectors => {
        return prevSectors.map(sector => {
          if (sector.sector_id === addStepDialog.sectorId) {
            return {
              ...sector,
              processes: sector.processes.map(process => {
                if (process.process_id === addStepDialog.processId) {
                  return {
                    ...process,
                    steps: [...(process.steps || []), response.data]
                  };
                }
                return process;
              })
            };
          }
          return sector;
        });
      });
      
      toast.success('Fase adicionada!');
      setAddStepDialog({ open: false, sectorId: null, processId: null });
      setNewStep({ name: '', description: '', estimated_days: 1, status: 'pending' });
    } catch (error) {
      toast.error('Erro ao adicionar fase');
    }
  };

  const handleAddSector = async () => {
    if (!newSector.name.trim()) {
      toast.error('Nome do setor é obrigatório');
      return;
    }
    
    try {
      const response = await projectsAPI.createSector(projectId, {
        sector_type: newSector.sector_type || 'custom',
        name: newSector.name,
        icon: newSector.icon || null
      });
      
      // Update local state and expand new sector
      setSectors(prevSectors => [...prevSectors, response.data]);
      setExpandedSectors(prev => ({ ...prev, [response.data.sector_id]: true }));
      
      toast.success('Setor adicionado!');
      setAddSectorDialog(false);
      setNewSector({ sector_type: '', name: '', icon: '' });
    } catch (error) {
      toast.error('Erro ao adicionar setor');
    }
  };

  const handleDeleteSector = async (sectorId, sectorName) => {
    if (!window.confirm(`Deseja deletar o setor "${sectorName}" e todos os seus processos e fases?`)) {
      return;
    }
    
    try {
      await projectsAPI.deleteSector(projectId, sectorId);
      
      // Update local state without reloading
      setSectors(prevSectors => prevSectors.filter(sector => sector.sector_id !== sectorId));
      setExpandedSectors(prev => {
        const { [sectorId]: _, ...rest } = prev;
        return rest;
      });
      
      toast.success('Setor deletado!');
    } catch (error) {
      toast.error('Erro ao deletar setor');
    }
  };

  const handleDeleteProcess = async (sectorId, processId) => {
    if (!window.confirm('Deseja deletar este processo e todas as suas fases?')) return;
    
    try {
      await projectsAPI.deleteProcess(projectId, sectorId, processId);
      
      // Update local state without reloading
      setSectors(prevSectors => {
        return prevSectors.map(sector => {
          if (sector.sector_id === sectorId) {
            return {
              ...sector,
              processes: sector.processes.filter(process => process.process_id !== processId)
            };
          }
          return sector;
        });
      });
      
      toast.success('Processo deletado!');
    } catch (error) {
      toast.error('Erro ao deletar processo');
    }
  };

  const handleDeleteStep = async (sectorId, processId, stepId) => {
    if (!window.confirm('Deseja deletar esta fase?')) return;
    
    try {
      await projectsAPI.deleteStep(projectId, sectorId, processId, stepId);
      
      // Update local state without reloading
      setSectors(prevSectors => {
        return prevSectors.map(sector => {
          if (sector.sector_id === sectorId) {
            return {
              ...sector,
              processes: sector.processes.map(process => {
                if (process.process_id === processId) {
                  return {
                    ...process,
                    steps: process.steps.filter(step => step.step_id !== stepId)
                  };
                }
                return process;
              })
            };
          }
          return sector;
        });
      });
      
      toast.success('Fase deletada!');
    } catch (error) {
      toast.error('Erro ao deletar fase');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const response = await projectsAPI.uploadFile(projectId, file);
        
        // Update local state without reloading
        setFiles(prevFiles => [...prevFiles, response.data]);
        
        toast.success('Arquivo enviado!');
      } catch (error) {
        toast.error('Erro ao enviar arquivo');
      }
    }
  };

  const handleDeleteFile = async (fileId, filename) => {
    if (!window.confirm(`Deseja deletar o arquivo "${filename}"?`)) return;

    try {
      await projectsAPI.deleteFile(fileId);
      
      // Update local state without reloading
      setFiles(prevFiles => prevFiles.filter(file => file.file_id !== fileId));
      
      toast.success('Arquivo deletado!');
    } catch (error) {
      toast.error('Erro ao deletar arquivo');
    }
  };

  const toggleSector = (sectorId) => {
    setExpandedSectors(prev => ({ ...prev, [sectorId]: !prev[sectorId] }));
  };

  const toggleProcess = (processId) => {
    setExpandedProcesses(prev => ({ ...prev, [processId]: !prev[processId] }));
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-slate-900 mb-2" data-testid="project-detail-title">
              {project?.title}
            </h1>
            <p className="text-slate-600">
              Início: {new Date(project?.start_date).toLocaleDateString('pt-BR')}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setAddSectorDialog(true)}
              variant="outline"
              data-testid="add-sector-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Setor
            </Button>
            <Button
              onClick={handleImportTemplate}
              className="bg-blue-600 hover:bg-blue-700"
              data-testid="import-template-button"
            >
              <Package className="w-4 h-4 mr-2" />
              Importar Template Padrão
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sectors Column */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Setores e Processos</h2>
            
            {sectors.length === 0 ? (
              <Card className="p-8 text-center">
                <Package className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p className="text-slate-600 mb-4">Nenhum setor configurado ainda</p>
                <Button onClick={handleImportTemplate} className="bg-blue-600 hover:bg-blue-700">
                  <Package className="w-4 h-4 mr-2" />
                  Importar Template Padrão
                </Button>
              </Card>
            ) : (
              sectors.sort((a, b) => a.order - b.order).map((sector) => {
                const SectorIcon = SECTOR_ICONS[sector.sector_type] || Hammer;
                const colors = SECTOR_COLORS[sector.sector_type] || SECTOR_COLORS.obra;
                const isExpanded = expandedSectors[sector.sector_id];

                return (
                  <Card key={sector.sector_id} className={`overflow-hidden border-l-4 ${colors.border}`}>
                    {/* Sector Header */}
                    <div 
                      className="p-4 cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between"
                      onClick={() => toggleSector(sector.sector_id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 ${colors.bg} rounded-lg flex items-center justify-center`}>
                          <SectorIcon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{sector.name}</h3>
                          <p className="text-sm text-slate-500">{sector.processes?.length || 0} processos</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAddProcessDialog({ open: true, sectorId: sector.sector_id });
                          }}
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
                            handleDeleteSector(sector.sector_id, sector.name);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                      </div>
                    </div>

                    {/* Processes */}
                    {isExpanded && (
                      <div className={`${colors.light} p-4 space-y-3`}>
                        {sector.processes?.sort((a, b) => a.order - b.order).map((process) => {
                          const isProcessExpanded = expandedProcesses[process.process_id] !== false;

                          return (
                            <div key={process.process_id} className="bg-white rounded-lg border border-slate-200">
                              {/* Process Header */}
                              <div className="p-3 flex items-center justify-between">
                                <div 
                                  className="flex items-center gap-2 flex-1 cursor-pointer"
                                  onClick={() => toggleProcess(process.process_id)}
                                >
                                  {isProcessExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                  <div>
                                    <h4 className="font-semibold text-slate-900">{process.name}</h4>
                                    <p className="text-xs text-slate-500">{process.description}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setAddStepDialog({ 
                                      open: true, 
                                      sectorId: sector.sector_id, 
                                      processId: process.process_id 
                                    })}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-600 hover:text-red-700"
                                    onClick={() => handleDeleteProcess(sector.sector_id, process.process_id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Steps */}
                              {isProcessExpanded && process.steps?.length > 0 && (
                                <div className="border-t border-slate-100 p-3 bg-slate-50 space-y-2">
                                  {process.steps.sort((a, b) => a.order - b.order).map((step) => (
                                    <div 
                                      key={step.step_id} 
                                      className="flex items-center gap-3 p-2 bg-white rounded border border-slate-100"
                                    >
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-slate-900">{step.name}</p>
                                        <p className="text-xs text-slate-500">{step.description} • {step.estimated_days} dias</p>
                                      </div>
                                      <Select 
                                        value={step.status} 
                                        onValueChange={(val) => handleUpdateStepStatus(sector.sector_id, process.process_id, step.step_id, val)}
                                      >
                                        <SelectTrigger className="w-32 h-8">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="pending">Pendente</SelectItem>
                                          <SelectItem value="in_progress">Em Andamento</SelectItem>
                                          <SelectItem value="completed">Concluído</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700"
                                        onClick={() => handleDeleteStep(sector.sector_id, process.process_id, step.step_id)}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>

          {/* Files Column */}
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
                        href={file.file_path} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="flex-1 flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4 text-slate-500" />
                        <div>
                          <p className="text-sm font-medium">{file.filename}</p>
                          <p className="text-xs text-slate-500">{new Date(file.uploaded_at).toLocaleDateString('pt-BR')}</p>
                        </div>
                      </a>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFile(file.file_id, file.filename)}
                        className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {files.length === 0 && (
                    <p className="text-center text-slate-500 py-4 text-sm">Nenhum arquivo</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Add Process Dialog */}
        <Dialog open={addProcessDialog.open} onOpenChange={(open) => setAddProcessDialog({ open, sectorId: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Processo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Nome do Processo</Label>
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
        <Dialog open={addStepDialog.open} onOpenChange={(open) => setAddStepDialog({ open, sectorId: null, processId: null })}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Fase</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Nome da Fase</Label>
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

        {/* Add Sector Dialog */}
        <Dialog open={addSectorDialog} onOpenChange={setAddSectorDialog}>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-slate-900">Adicionar Novo Setor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Tipo do Setor</Label>
                <Select value={newSector.sector_type} onValueChange={(value) => setNewSector({ ...newSector, sector_type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="obra">Obra</SelectItem>
                    <SelectItem value="movelaria">Movelaria</SelectItem>
                    <SelectItem value="visual">Visual</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Nome do Setor</Label>
                <Input 
                  value={newSector.name} 
                  onChange={(e) => setNewSector({ ...newSector, name: e.target.value })}
                  placeholder="Ex: Obra Principal"
                />
              </div>
              <Button onClick={handleAddSector} className="w-full">
                Adicionar Setor
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminProjectDetail;
