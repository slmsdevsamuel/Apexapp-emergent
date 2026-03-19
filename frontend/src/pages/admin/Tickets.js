import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ticketsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { MessageSquare, Send, Trash2 } from 'lucide-react';

const AdminTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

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

  const handleSendMessage = async () => {
    if (!message.trim()) {
      toast.error('Digite uma mensagem');
      return;
    }

    setSending(true);
    try {
      await ticketsAPI.respond(selectedTicket.ticket_id, {
        message: message,
        sender_role: 'admin',
        sender_name: 'Administrador'
      });
      toast.success('Mensagem enviada!');
      setMessage('');
      
      // Reload ticket
      const updatedTicket = await ticketsAPI.getById(selectedTicket.ticket_id);
      setSelectedTicket(updatedTicket.data);
      loadTickets();
    } catch (error) {
      toast.error('Erro ao enviar mensagem');
    } finally {
      setSending(false);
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
        const updatedTicket = await ticketsAPI.getById(ticketId);
        setSelectedTicket(updatedTicket.data);
      }
    } catch (error) {
      toast.error('Erro ao resolver ticket');
    }
  };

  const handleDelete = async (ticketId) => {
    if (!window.confirm('Tem certeza que deseja deletar este ticket? Esta ação não pode ser desfeita.')) {
      return;
    }

    try {
      await ticketsAPI.delete(ticketId);
      toast.success('Ticket deletado!');
      setSelectedTicket(null);
      loadTickets();
    } catch (error) {
      toast.error('Erro ao deletar ticket');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <AdminMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="tickets-page-title">Tickets de Suporte</h1>
          <p className="text-slate-600">Gerencie todas as solicitações dos clientes</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="grid gap-4">
            {tickets.map((ticket) => (
              <Card 
                key={ticket.ticket_id} 
                className="p-6 cursor-pointer hover:shadow-md transition-shadow" 
                onClick={() => setSelectedTicket(ticket)} 
                data-testid={`ticket-${ticket.ticket_id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                      <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                        ticket.priority === 'urgente' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {ticket.priority}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                        ticket.status === 'aberto' ? 'bg-blue-100 text-blue-700' :
                        ticket.status === 'em_atendimento' ? 'bg-blue-100 text-blue-700' :
                        'bg-emerald-100 text-emerald-700'
                      }`}>
                        {ticket.status === 'aberto' ? 'Aberto' :
                         ticket.status === 'em_atendimento' ? 'Em Atendimento' :
                         'Fechado'}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-2">{ticket.description}</p>
                    <p className="text-sm text-slate-500">
                      {ticket.messages?.length || 0} mensagem(ns) • Criado em {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <MessageSquare className="w-5 h-5 text-slate-400" />
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] bg-white">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between pr-8 text-slate-900">
                <span>{selectedTicket?.subject}</span>
                <div className="flex gap-2">
                  {selectedTicket?.status !== 'fechado' && (
                    <Button
                      onClick={() => handleResolve(selectedTicket.ticket_id)}
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Resolver
                    </Button>
                  )}
                  <Button
                    onClick={() => handleDelete(selectedTicket.ticket_id)}
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </DialogTitle>
            </DialogHeader>
            
            {selectedTicket && (
              <div className="space-y-4 mt-4">
                {/* Original message */}
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-sm font-semibold text-slate-900">Mensagem Inicial</p>
                    <span className="text-xs text-slate-500">
                      {new Date(selectedTicket.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-slate-700">{selectedTicket.description}</p>
                  {selectedTicket.attachment_url && (
                    <a 
                      href={`${process.env.REACT_APP_BACKEND_URL}${selectedTicket.attachment_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline mt-2 inline-block"
                    >
                      Ver anexo
                    </a>
                  )}
                </div>

                {/* Messages */}
                <div className="max-h-96 overflow-y-auto space-y-3">
                  {(selectedTicket.messages || []).map((msg, index) => (
                    <div 
                      key={index} 
                      className={`p-4 rounded-lg ${
                        msg.sender_role === 'admin' 
                          ? 'bg-blue-50 border border-blue-200 ml-8' 
                          : 'bg-emerald-50 border border-emerald-200 mr-8'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <p className="text-sm font-semibold">{msg.sender_name}</p>
                        <span className="text-xs text-slate-500">
                          {new Date(msg.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  ))}
                </div>

                {/* Send message */}
                {selectedTicket.status !== 'fechado' && (
                  <div className="border-t pt-4">
                    <Textarea 
                      placeholder="Digite sua mensagem..." 
                      value={message} 
                      onChange={(e) => setMessage(e.target.value)} 
                      rows={3}
                      className="mb-3"
                    />
                    <Button 
                      onClick={handleSendMessage} 
                      disabled={sending || !message.trim()}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      {sending ? 'Enviando...' : 'Enviar Mensagem'}
                    </Button>
                  </div>
                )}

                {selectedTicket.status === 'fechado' && (
                  <div className="p-3 bg-emerald-50 rounded-lg text-center border border-emerald-200">
                    <p className="text-sm font-semibold text-emerald-900">✓ Ticket Resolvido</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminTickets;
