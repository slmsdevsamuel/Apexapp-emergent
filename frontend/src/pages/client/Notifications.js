import React, { useEffect, useState } from 'react';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { ClientMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { notificationsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { Bell, BellOff, CheckCheck } from 'lucide-react';

const ClientNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll();
      setNotifications(res.data);
    } catch (error) {
      toast.error('Erro ao carregar notificações');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (notificationId) => {
    try {
      await notificationsAPI.markRead(notificationId);
      loadNotifications();
    } catch (error) {
      toast.error('Erro ao marcar como lida');
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <ClientMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="notifications-page-title">Notificações</h1>
          <p className="text-slate-600">
            {unreadCount > 0 ? `Você tem ${unreadCount} notificação(s) não lida(s)` : 'Todas as notificações foram lidas'}
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : notifications.length === 0 ? (
          <Card className="p-12 text-center">
            <BellOff className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="text-slate-600">Nenhuma notificação ainda</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <Card
                key={notification.notification_id}
                className={`p-6 transition-all ${
                  notification.read ? 'bg-white' : 'bg-blue-50 border-blue-200'
                }`}
                data-testid={`notification-${notification.notification_id}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    notification.read ? 'bg-slate-100' : 'bg-blue-500'
                  }`}>
                    <Bell className={`w-5 h-5 ${notification.read ? 'text-slate-400' : 'text-white'}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900 mb-1">{notification.title}</h3>
                    <p className="text-slate-700 mb-2">{notification.message}</p>
                    <p className="text-xs text-slate-500">{new Date(notification.created_at).toLocaleString('pt-BR')}</p>
                  </div>
                  {!notification.read && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkRead(notification.notification_id)}
                      data-testid={`mark-read-${notification.notification_id}`}
                    >
                      <CheckCheck className="w-4 h-4 mr-2" />
                      Marcar como lida
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientNotifications;
