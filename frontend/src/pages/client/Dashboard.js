import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { projectsAPI, profileAPI } from '@/utils/api';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Circle, RefreshCw } from 'lucide-react';

const ClientDashboard = () => {
  const [project, setProject] = useState(null);
  const [phases, setPhases] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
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
        const phasesRes = await projectsAPI.getPhases(proj.project_id);
        setPhases(phasesRes.data);
      }
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const progress = phases.length > 0
    ? Math.round((phases.filter(p => p.status === 'completed').length / phases.length) * 100)
    : 0;

  const currentPhase = phases.find(p => p.status === 'in_progress');

  const getPhaseIcon = (status) => {
    if (status === 'completed') return <CheckCircle2 className="w-6 h-6 text-emerald-500" />;
    if (status === 'in_progress') return <Clock className="w-6 h-6 text-amber-500" />;
    return <Circle className="w-6 h-6 text-slate-300" />;
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <div className="flex-1 md:ml-64 p-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="client-dashboard-title">
              Olá, {profile?.pharmacy_name}! 👋
            </h1>
            <p className="text-slate-600">Acompanhe o progresso do seu projeto aqui</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} data-testid="refresh-button">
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
            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card data-testid="project-status-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Projeto</p>
                  <p className="text-2xl font-bold text-slate-900">{project.title}</p>
                </CardContent>
              </Card>
              <Card data-testid="current-phase-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Etapa Atual</p>
                  <p className="text-2xl font-bold text-emerald-500">{currentPhase ? currentPhase.name : '-'}</p>
                </CardContent>
              </Card>
              <Card data-testid="progress-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Progresso</p>
                  <p className="text-2xl font-bold text-blue-500">{progress}%</p>
                </CardContent>
              </Card>
              <Card data-testid="total-phases-card">
                <CardContent className="p-6">
                  <p className="text-sm text-slate-600 mb-1">Total de Etapas</p>
                  <p className="text-2xl font-bold text-amber-500">{phases.length}</p>
                </CardContent>
              </Card>
            </div>

            {/* Progress Bar */}
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-3">
                  <p className="font-semibold text-slate-900">Progresso Geral</p>
                  <p className="text-2xl font-bold text-slate-900">{progress}%</p>
                </div>
                <Progress value={progress} className="h-6" />
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Timeline do Projeto</h2>
                {phases.length === 0 ? (
                  <p className="text-center text-slate-500 py-8">Nenhuma fase cadastrada ainda</p>
                ) : (
                  <div className="space-y-4">
                    {phases.map((phase, index) => (
                      <div key={phase.phase_id} className="flex items-start gap-4" data-testid={`phase-${phase.phase_id}`}>
                        <div className="flex-shrink-0 mt-1">
                          {getPhaseIcon(phase.status)}
                        </div>
                        <div className="flex-1 pb-4 border-l-2 border-slate-200 pl-6 -ml-4">
                          <div className="bg-white border border-slate-200 rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-lg text-slate-900">{phase.name}</h3>
                              <span className={`px-2 py-1 text-xs rounded-full font-semibold ${
                                phase.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                                phase.status === 'in_progress' ? 'bg-amber-100 text-amber-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {phase.status === 'completed' ? 'Concluído' :
                                 phase.status === 'in_progress' ? 'Em Andamento' :
                                 'Pendente'}
                              </span>
                            </div>
                            <p className="text-slate-600 text-sm mb-2">{phase.description}</p>
                            <p className="text-xs text-slate-500">Duração estimada: {phase.estimated_days} dias</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
