import React, { useEffect, useState } from 'react';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ticketsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { MessageSquare, Upload } from 'lucide-react';

const ClientSupport = () => {
  const [tickets, setTickets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    ticket_type: 'duvida',
    priority: 'nao_urgente',
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      const res = await ticketsAPI.getAll();
      setTickets(res.data);
    } catch (error) {
      toast.error('Erro ao carregar tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await ticketsAPI.create(formData, file);
      toast.success('Ticket criado com sucesso!');
      setShowForm(false);
      setFormData({ subject: '', description: '', ticket_type: 'duvida', priority: 'nao_urgente' });
      setFile(null);
      loadTickets();
    } catch (error) {
      toast.error('Erro ao criar ticket');
    }
  };

  const handleResolve = async (ticketId) => {
    if (!window.confirm('Marcar este ticket como resolvido?')) {
      return;
    }

    try {
      await ticketsAPI.resolve(ticketId);
      toast.success('Ticket marcado como resolvido!');
      loadTickets();
    } catch (error) {
      toast.error('Erro ao resolver ticket');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <div className="flex-1 md:ml-64 p-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="support-page-title">Central de Suporte</h1>
            <p className="text-slate-600">Tire suas dúvidas ou relate problemas</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} data-testid="new-ticket-button">
            {showForm ? 'Cancelar' : 'Novo Ticket'}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Criar Novo Ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Tipo</Label>
                  <Select value={formData.ticket_type} onValueChange={(value) => setFormData({...formData, ticket_type: value})}>
                    <SelectTrigger data-testid="ticket-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="duvida">Dúvida</SelectItem>
                      <SelectItem value="reclamacao">Reclamação</SelectItem>
                      <SelectItem value="elogio">Elogio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Prioridade</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData({...formData, priority: value})}>
                    <SelectTrigger data-testid="priority-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="urgente">Urgente</SelectItem>
                      <SelectItem value="nao_urgente">Não Urgente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Assunto</Label>
                  <Input value={formData.subject} onChange={(e) => setFormData({...formData, subject: e.target.value})} required data-testid="subject-input" />
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} required rows={4} data-testid="description-input" />
                </div>

                <div>
                  <Label>Anexo (Opcional)</Label>
                  <Input type="file" onChange={(e) => setFile(e.target.files[0])} data-testid="file-input" />
                </div>

                <Button type="submit" className="w-full" data-testid="submit-ticket-button">Enviar Ticket</Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12">Carregando...</div>
          ) : tickets.length === 0 ? (
            <Card className="p-12 text-center">
              <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-slate-600">Nenhum ticket ainda</p>
            </Card>
          ) : (
            tickets.map((ticket) => (
              <Card key={ticket.ticket_id} className="p-6" data-testid={`ticket-${ticket.ticket_id}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900">{ticket.subject}</h3>
                    <p className="text-sm text-slate-600">{ticket.ticket_type} - {ticket.priority}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 text-xs rounded-full font-semibold ${
                      ticket.status === 'aberto' ? 'bg-blue-100 text-blue-700' :
                      ticket.status === 'em_atendimento' ? 'bg-amber-100 text-amber-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {ticket.status === 'aberto' ? 'Aberto' :
                       ticket.status === 'em_atendimento' ? 'Em Atendimento' :
                       'Fechado'}
                    </span>
                    {ticket.status !== 'fechado' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResolve(ticket.ticket_id)}
                        className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        data-testid={`resolve-ticket-${ticket.ticket_id}`}
                      >
                        Resolver
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-slate-700 mb-3">{ticket.description}</p>
                {ticket.admin_response && (
                  <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <p className="text-sm font-semibold text-emerald-900 mb-2">Resposta do Suporte:</p>
                    <p className="text-sm text-emerald-800">{ticket.admin_response}</p>
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-3">Criado em: {new Date(ticket.created_at).toLocaleDateString('pt-BR')}</p>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientSupport;
