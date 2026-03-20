import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { ClientMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { projectsAPI, profileAPI } from '@/utils/api';
import { toast } from 'sonner';
import { 
  CheckCircle2, 
  Clock, 
  Circle, 
  RefreshCw, 
  ChevronDown, 
  ChevronRight,
  Hammer,
  Sofa,
  Eye,
  Megaphone
} from 'lucide-react';

const SECTOR_ICONS = {
  obra: Hammer,
  movelaria: Sofa,
  visual: Eye,
  marketing: Megaphone,
};

const SECTOR_COLORS = {
  obra: { bg: 'bg-orange-500', light: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  movelaria: { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  visual: { bg: 'bg-purple-500', light: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  marketing: { bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
};

const ClientDashboard = () => {
  const [project, setProject] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [phases, setPhases] = useState([]); // Legacy phases
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSectors, setExpandedSectors] = useState({});
  const [expandedProcesses, setExpandedProcesses] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (preserveExpansion = false) => {
    try {
      const [profileRes, projectsRes] = await Promise.all([
        profileAPI.getMe(),
        projectsAPI.getAll(),
      ]);

      if (!profileRes.data) {
        navigate('/client/onboarding');
        return;
      }

      setProfile(profileRes.data);

      if (projectsRes.data.length > 0) {
        const proj = projectsRes.data[0];
        setProject(proj);
        
        // Try to load sectors (new structure)
        try {
          const sectorsRes = await projectsAPI.getSectors(proj.project_id);
          if (sectorsRes.data && sectorsRes.data.length > 0) {
            setSectors(sectorsRes.data);
            // Only auto-expand if not preserving expansion state
            if (!preserveExpansion || Object.keys(expandedSectors).length === 0) {
              const expanded = {};
              sectorsRes.data.forEach(s => { expanded[s.sector_id] = true; });
              setExpandedSectors(expanded);
            }
          }
        } catch (e) {
          // Sectors not available, try legacy phases
          const phasesRes = await projectsAPI.getPhases(proj.project_id);
          setPhases(phasesRes.data);
        }
      }
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const toggleSector = (sectorId) => {
    setExpandedSectors(prev => ({ ...prev, [sectorId]: !prev[sectorId] }));
  };

  const toggleProcess = (processId) => {
    setExpandedProcesses(prev => ({ ...prev, [processId]: !prev[processId] }));
  };

  // Calculate progress for sectors
  const calculateSectorProgress = (sector) => {
    let totalSteps = 0;
    let completedSteps = 0;
    sector.processes?.forEach(process => {
      process.steps?.forEach(step => {
        totalSteps++;
        if (step.status === 'completed') completedSteps++;
      });
    });
    return totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  };

  const calculateTotalProgress = () => {
    if (sectors.length > 0) {
      let totalSteps = 0;
      let completedSteps = 0;
      sectors.forEach(sector => {
        sector.processes?.forEach(process => {
          process.steps?.forEach(step => {
            totalSteps++;
            if (step.status === 'completed') completedSteps++;
          });
        });
      });
      return totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
    }
    // Legacy phases
    return phases.length > 0
      ? Math.round((phases.filter(p => p.status === 'completed').length / phases.length) * 100)
      : 0;
  };

  const getStatusIcon = (status) => {
    if (status === 'completed') return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
    if (status === 'in_progress') return <Clock className="w-5 h-5 text-blue-500" />;
    return <Circle className="w-5 h-5 text-slate-300" />;
  };

  const getStatusLabel = (status) => {
    if (status === 'completed') return 'Concluído';
    if (status === 'in_progress') return 'Em Andamento';
    return 'Pendente';
  };

  const progress = calculateTotalProgress();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <ClientMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-slate-900 mb-2" data-testid="client-dashboard-title">
              Olá, {profile?.pharmacy_name}!
            </h1>
            <p className="text-slate-600">Acompanhe o progresso do seu projeto</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => loadData(true)} data-testid="refresh-button">
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : !project ? (
          <Card className="p-12 text-center">
            <p className="text-slate-600 mb-2">Nenhum projeto encontrado</p>
            <p className="text-sm text-slate-500">Entre em contato com o suporte se isso for um erro.</p>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Project Info & Progress */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card data-testid="project-status-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Projeto</p>
                  <p className="text-xl font-bold text-slate-900">{project.title}</p>
                </CardContent>
              </Card>
              <Card data-testid="progress-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Progresso Geral</p>
                  <p className="text-3xl font-bold text-blue-600">{progress}%</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Setores</p>
                  <p className="text-3xl font-bold text-emerald-600">{sectors.length || '-'}</p>
                </CardContent>
              </Card>
            </div>

            {/* Progress Bar */}
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-3">
                  <p className="font-semibold text-slate-900">Progresso Geral do Projeto</p>
                  <p className="text-2xl font-bold text-slate-900">{progress}%</p>
                </div>
                <Progress value={progress} className="h-4" />
              </CardContent>
            </Card>

            {/* Sectors Timeline */}
            {sectors.length > 0 ? (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-slate-900">Setores do Projeto</h2>
                
                {sectors.sort((a, b) => a.order - b.order).map((sector) => {
                  const SectorIcon = SECTOR_ICONS[sector.sector_type] || Hammer;
                  const colors = SECTOR_COLORS[sector.sector_type] || SECTOR_COLORS.obra;
                  const sectorProgress = calculateSectorProgress(sector);
                  const isExpanded = expandedSectors[sector.sector_id];

                  return (
                    <Card key={sector.sector_id} className={`overflow-hidden border-l-4 ${colors.border}`} data-testid={`sector-${sector.sector_id}`}>
                      {/* Sector Header */}
                      <div 
                        className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors`}
                        onClick={() => toggleSector(sector.sector_id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 ${colors.bg} rounded-lg flex items-center justify-center`}>
                              <SectorIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <h3 className="font-bold text-lg text-slate-900">{sector.name}</h3>
                              <p className="text-sm text-slate-500">{sector.processes?.length || 0} processos</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right hidden md:block">
                              <p className={`text-lg font-bold ${colors.text}`}>{sectorProgress}%</p>
                              <p className="text-xs text-slate-500">concluído</p>
                            </div>
                            {isExpanded ? (
                              <ChevronDown className="w-5 h-5 text-slate-400" />
                            ) : (
                              <ChevronRight className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                        </div>
                        <div className="mt-3">
                          <Progress value={sectorProgress} className="h-2" />
                        </div>
                      </div>

                      {/* Sector Content - Processes */}
                      {isExpanded && (
                        <div className={`${colors.light} p-4 space-y-3`}>
                          {sector.processes?.sort((a, b) => a.order - b.order).map((process) => {
                            const isProcessExpanded = expandedProcesses[process.process_id];
                            const completedSteps = process.steps?.filter(s => s.status === 'completed').length || 0;
                            const totalSteps = process.steps?.length || 0;

                            return (
                              <div key={process.process_id} className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                                {/* Process Header */}
                                <div 
                                  className="p-3 cursor-pointer hover:bg-slate-50 transition-colors"
                                  onClick={() => toggleProcess(process.process_id)}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      {isProcessExpanded ? (
                                        <ChevronDown className="w-4 h-4 text-slate-400" />
                                      ) : (
                                        <ChevronRight className="w-4 h-4 text-slate-400" />
                                      )}
                                      <div>
                                        <h4 className="font-semibold text-slate-900">{process.name}</h4>
                                        <p className="text-xs text-slate-500">{process.description}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm text-slate-600">
                                        {completedSteps}/{totalSteps} fases
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Process Steps */}
                                {isProcessExpanded && process.steps && process.steps.length > 0 && (
                                  <div className="border-t border-slate-100 p-3 bg-slate-50">
                                    <div className="space-y-2">
                                      {process.steps.sort((a, b) => a.order - b.order).map((step) => (
                                        <div 
                                          key={step.step_id} 
                                          className="flex items-center gap-3 p-2 bg-white rounded border border-slate-100"
                                        >
                                          {getStatusIcon(step.status)}
                                          <div className="flex-1">
                                            <p className="text-sm font-medium text-slate-900">{step.name}</p>
                                            <p className="text-xs text-slate-500">{step.description}</p>
                                          </div>
                                          <div className="text-right">
                                            <span className={`text-xs px-2 py-1 rounded-full ${
                                              step.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                                              step.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                                              'bg-slate-100 text-slate-600'
                                            }`}>
                                              {getStatusLabel(step.status)}
                                            </span>
                                            <p className="text-xs text-slate-400 mt-1">{step.estimated_days} dias</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            ) : phases.length > 0 ? (
              /* Legacy Timeline */
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-2xl font-bold text-slate-900 mb-6">Timeline do Projeto</h2>
                  <div className="space-y-4">
                    {phases.map((phase) => (
                      <div key={phase.phase_id} className="flex items-start gap-4" data-testid={`phase-${phase.phase_id}`}>
                        <div className="flex-shrink-0 mt-1">
                          {getStatusIcon(phase.status)}
                        </div>
                        <div className="flex-1 pb-4 border-l-2 border-slate-200 pl-6 -ml-4">
                          <div className="bg-white border border-slate-200 rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-lg text-slate-900">{phase.name}</h3>
                              <span className={`px-2 py-1 text-xs rounded-full font-semibold ${
                                phase.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                                phase.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {getStatusLabel(phase.status)}
                              </span>
                            </div>
                            <p className="text-slate-600 text-sm mb-2">{phase.description}</p>
                            <p className="text-xs text-slate-500">Duração estimada: {phase.estimated_days} dias</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-slate-500">Nenhuma etapa cadastrada ainda</p>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
