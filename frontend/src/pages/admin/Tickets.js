import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ticketsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { MessageSquare } from 'lucide-react';

const AdminTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [response, setResponse] = useState('');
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

  const handleRespond = async () => {
    try {
      await ticketsAPI.respond(selectedTicket.ticket_id, { admin_response: response });
      toast.success('Resposta enviada!');
      setSelectedTicket(null);
      setResponse('');
      loadTickets();
    } catch (error) {
      toast.error('Erro ao responder ticket');
    }
  };

  const handleResolve = async (ticketId) => {
    if (!window.confirm('Marcar este ticket como resolvido?')) {
      return;
    }

    try {
      await ticketsAPI.resolve(ticketId);
      toast.success('Ticket resolvido!');
      loadTickets();
      if (selectedTicket?.ticket_id === ticketId) {
        setSelectedTicket(null);
      }
    } catch (error) {
      toast.error('Erro ao resolver ticket');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <div className="flex-1 md:ml-64 p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="tickets-page-title">Tickets de Suporte</h1>
          <p className="text-slate-600">Gerencie todas as solicitações dos clientes</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="grid gap-4">
            {tickets.map((ticket) => (
              <Card key={ticket.ticket_id} className="p-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedTicket(ticket)} data-testid={`ticket-${ticket.ticket_id}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                      <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                        ticket.priority === 'urgente' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {ticket.priority}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                        ticket.status === 'aberto' ? 'bg-blue-100 text-blue-700' :
                        ticket.status === 'em_atendimento' ? 'bg-amber-100 text-amber-700' :
                        'bg-emerald-100 text-emerald-700'
                      }`}>
                        {ticket.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-2">{ticket.description}</p>
                    <p className="text-sm text-slate-500">Tipo: {ticket.ticket_type}</p>
                  </div>
                  <MessageSquare className="w-5 h-5 text-slate-400" />
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedTicket?.subject}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <p className="text-sm text-slate-600 mb-2"><strong>Descrição:</strong></p>
                <p className="text-slate-900">{selectedTicket?.description}</p>
              </div>
              {selectedTicket?.admin_response && (
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <p className="text-sm font-semibold text-emerald-900 mb-1">Sua Resposta:</p>
                  <p className="text-sm text-emerald-800">{selectedTicket.admin_response}</p>
                </div>
              )}
              {selectedTicket?.status !== 'fechado' && (
                <>
                  <div>
                    <Textarea placeholder="Digite sua resposta..." value={response} onChange={(e) => setResponse(e.target.value)} rows={4} />
                    <div className="flex gap-2 mt-3">
                      <Button onClick={handleRespond} className="flex-1">Enviar Resposta</Button>
                      <Button onClick={() => handleResolve(selectedTicket.ticket_id)} variant="outline" className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
                        Resolver Ticket
                      </Button>
                    </div>
                  </div>
                </>
              )}
              {selectedTicket?.status === 'fechado' && (
                <div className="p-3 bg-emerald-50 rounded-lg text-center">
                  <p className="text-sm font-semibold text-emerald-900">Ticket Resolvido</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminTickets;
