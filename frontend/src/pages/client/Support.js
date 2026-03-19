import React, { useEffect, useState } from 'react';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { ClientMobileBottomNav } from '@/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ticketsAPI } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { MessageSquare, Send, CheckCircle2 } from 'lucide-react';

const ClientSupport = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    ticket_type: 'duvida',
    priority: 'nao_urgente',
  });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const { user } = useAuth();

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

  const handleSendMessage = async () => {
    if (!message.trim()) {
      toast.error('Digite uma mensagem');
      return;
    }

    setSending(true);
    try {
      await ticketsAPI.respond(selectedTicket.ticket_id, {
        message: message,
        sender_role: 'client',
        sender_name: user?.name || 'Cliente'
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
      toast.success('Ticket marcado como resolvido!');
      const updatedTicket = await ticketsAPI.getById(ticketId);
      setSelectedTicket(updatedTicket.data);
      loadTickets();
    } catch (error) {
      toast.error('Erro ao resolver ticket');
    }
  };

  const getUnreadCount = (ticket) => {
    if (!ticket.messages || ticket.messages.length === 0) return 0;
    // Count admin messages that came after last client message
    const lastClientMsgIndex = ticket.messages.map((m, i) => m.sender_role === 'client' ? i : -1).filter(i => i !== -1).pop() || -1;
    const adminMsgsAfter = ticket.messages.slice(lastClientMsgIndex + 1).filter(m => m.sender_role === 'admin');
    return adminMsgsAfter.length;
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <ClientMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="support-page-title">Central de Suporte</h1>
            <p className="text-slate-600">Tire suas dúvidas ou relate problemas</p>
          </div>
          <Button 
            onClick={() => setShowForm(!showForm)} 
            data-testid="new-ticket-button"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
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

                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" data-testid="submit-ticket-button">
                  Enviar Ticket
                </Button>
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
            tickets.map((ticket) => {
              const unreadCount = getUnreadCount(ticket);
              return (
                <Card 
                  key={ticket.ticket_id} 
                  className="p-6 cursor-pointer hover:shadow-md transition-shadow" 
                  onClick={() => setSelectedTicket(ticket)}
                  data-testid={`ticket-${ticket.ticket_id}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg text-slate-900">{ticket.subject}</h3>
                        {unreadCount > 0 && (
                          <span className="px-2 py-1 text-xs font-bold bg-blue-600 text-white rounded-full">
                            {unreadCount} nova(s)
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{ticket.ticket_type} - {ticket.priority}</p>
                    </div>
                    <span className={`px-3 py-1 text-xs rounded-full font-semibold ${
                      ticket.status === 'aberto' ? 'bg-blue-100 text-blue-700' :
                      ticket.status === 'em_atendimento' ? 'bg-blue-100 text-blue-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {ticket.status === 'aberto' ? 'Aberto' :
                       ticket.status === 'em_atendimento' ? 'Em Atendimento' :
                       'Fechado'}
                    </span>
                  </div>
                  <p className="text-slate-700 mb-2 line-clamp-2">{ticket.description}</p>
                  <p className="text-xs text-slate-500">
                    {ticket.messages?.length || 0} mensagem(ns) • Criado em: {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </Card>
              );
            })
          )}
        </div>

        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between pr-8">
                <span>{selectedTicket?.subject}</span>
                {selectedTicket?.status !== 'fechado' && (
                  <Button
                    onClick={() => handleResolve(selectedTicket.ticket_id)}
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    data-testid="resolve-ticket-button"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Resolver
                  </Button>
                )}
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
                  <p className="text-slate-700 whitespace-pre-wrap">{selectedTicket.description}</p>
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
                          ? 'bg-blue-50 border border-blue-200 mr-8' 
                          : 'bg-emerald-50 border border-emerald-200 ml-8'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <p className={`text-sm font-semibold ${
                          msg.sender_role === 'admin' ? 'text-blue-900' : 'text-emerald-900'
                        }`}>
                          {msg.sender_name}
                        </p>
                        <span className="text-xs text-slate-500">
                          {new Date(msg.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className={`whitespace-pre-wrap ${
                        msg.sender_role === 'admin' ? 'text-blue-900' : 'text-emerald-900'
                      }`}>
                        {msg.message}
                      </p>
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
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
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

export default ClientSupport;
