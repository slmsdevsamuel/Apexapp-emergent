import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FolderKanban, Users, Ticket, TrendingUp } from 'lucide-react';
import { statsAPI, projectsAPI, ticketsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total_projects: 0,
    active_clients: 0,
    open_tickets: 0,
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [urgentTickets, setUrgentTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, projectsRes, ticketsRes] = await Promise.all([
        statsAPI.getAdminStats(),
        projectsAPI.getAll(),
        ticketsAPI.getAll(),
      ]);

      setStats(statsRes.data);
      setRecentProjects(projectsRes.data.slice(0, 5));
      setUrgentTickets(ticketsRes.data.filter(t => t.priority === 'urgente' && t.status !== 'fechado').slice(0, 5));
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    {
      title: 'Total de Projetos',
      value: stats.total_projects,
      icon: FolderKanban,
      color: 'bg-blue-500',
      testId: 'metric-projects',
    },
    {
      title: 'Clientes Ativos',
      value: stats.active_clients,
      icon: Users,
      color: 'bg-emerald-500',
      testId: 'metric-clients',
    },
    {
      title: 'Tickets Abertos',
      value: stats.open_tickets,
      icon: Ticket,
      color: 'bg-blue-500',
      testId: 'metric-tickets',
    },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      
      <div className="flex-1 md:ml-64">
        <div className="p-4 md:p-8 pb-24 md:pb-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="dashboard-title">
              Painel Administrativo
            </h1>
            <p className="text-slate-600">Visão geral de todos os projetos e clientes</p>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {metricCards.map((metric) => {
              const Icon = metric.icon;
              return (
                <Card key={metric.title} data-testid={metric.testId} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600 mb-1">{metric.title}</p>
                        <p className="text-3xl font-bold text-slate-900">{metric.value}</p>
                      </div>
                      <div className={`w-12 h-12 ${metric.color} rounded-lg flex items-center justify-center`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Recent Projects & Urgent Tickets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Projects */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Projetos Recentes</CardTitle>
                <Link to="/admin/projects">
                  <Button variant="ghost" size="sm">Ver Todos</Button>
                </Link>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-slate-500">Carregando...</div>
                ) : recentProjects.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">Nenhum projeto encontrado</div>
                ) : (
                  <div className="space-y-3">
                    {recentProjects.map((project) => (
                      <Link
                        key={project.project_id}
                        to={`/admin/projects/${project.project_id}`}
                        className="block p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                        data-testid={`project-${project.project_id}`}
                      >
                        <p className="font-medium text-slate-900">{project.title}</p>
                        <p className="text-sm text-slate-600">
                          Início: {new Date(project.start_date).toLocaleDateString('pt-BR')}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Urgent Tickets */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Tickets Urgentes</CardTitle>
                <Link to="/admin/tickets">
                  <Button variant="ghost" size="sm">Ver Todos</Button>
                </Link>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-slate-500">Carregando...</div>
                ) : urgentTickets.length === 0 ? (
                  <div className="text-center py-8 text-emerald-600 flex flex-col items-center gap-2">
                    <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p>Nenhum ticket urgente</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {urgentTickets.map((ticket) => (
                      <div
                        key={ticket.ticket_id}
                        className="p-3 bg-blue-50 border border-blue-200 rounded-lg"
                        data-testid={`ticket-${ticket.ticket_id}`}
                      >
                        <div className="flex items-start justify-between mb-1">
                          <p className="font-medium text-slate-900">{ticket.subject}</p>
                          <span className="px-2 py-0.5 text-xs font-semibold bg-red-500 text-white rounded-full">
                            Urgente
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{ticket.ticket_type}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
