# 🏥 Grupo Apex Pharma - Sistema de Gestão de Obras

## ✅ PROBLEMA RESOLVIDO - REGISTRO FUNCIONANDO!

O erro "Not authenticated" foi corrigido. Agora o fluxo completo funciona perfeitamente:
1. Cliente cria conta com email/senha
2. É redirecionado automaticamente para o onboarding
3. Preenche os dados da farmácia
4. Acessa o dashboard com sucesso

## 📧 CREDENCIAIS DE ACESSO

### 🔑 Administrador
- **Email:** admin@apexpharma.com
- **Senha:** Admin123!
- **URL de Acesso:** https://pharma-works.preview.emergentagent.com/admin/login

### 👤 Cliente (Criar nova conta)
- **URL de Registro:** https://pharma-works.preview.emergentagent.com/client/login
- Clique em "Não tem conta? Criar uma nova"
- Preencha: Nome, Email e Senha (mínimo 6 caracteres)
- Após registro, complete o onboarding obrigatório

## 🚀 URLs do Sistema

- **Portal do Cliente:** https://pharma-works.preview.emergentagent.com/client/login
- **Painel Admin:** https://pharma-works.preview.emergentagent.com/admin/login
- **Backend API:** https://pharma-works.preview.emergentagent.com/api

## 🎯 Funcionalidades Implementadas

### Portal Administrativo
✅ Dashboard com métricas (Projetos, Clientes, Tickets)
✅ Gestão de Clientes (Criar, Listar)
✅ Gestão de Projetos (Criar, Listar)
✅ Gestão de Fases com Drag & Drop (Reordenar, Editar, Excluir)
✅ Upload de Arquivos por Projeto
✅ Sistema de Tickets (Inbox, Responder)
✅ Notificações automáticas ao cliente

### Portal do Cliente
✅ Login com Email/Senha OU Google OAuth
✅ Registro de nova conta
✅ Onboarding obrigatório (Dados da Farmácia)
✅ Dashboard com progresso visual
✅ Timeline do Projeto (fases com status)
✅ Visualização e Download de Arquivos
✅ Central de Suporte (Criar tickets, Ver respostas)
✅ Sistema de Notificações Internas

### Integrações
✅ Autenticação JWT + Google OAuth (Emergent)
✅ Notificações WhatsApp via Twilio (configurar credenciais no .env)
✅ Upload de arquivos local
✅ MongoDB para persistência

## 🔧 Tecnologias Utilizadas

**Backend:**
- FastAPI
- MongoDB (Motor)
- JWT Authentication
- Bcrypt para senhas
- Twilio (WhatsApp)

**Frontend:**
- React
- React Router
- Tailwind CSS
- Shadcn/UI Components
- @dnd-kit (Drag & Drop)
- Axios
- Sonner (Toasts)

## 📱 Design

- **Paleta de Cores:**
  - Primary: Azul Marinho (#0F172A)
  - Secondary: Branco (#FFFFFF)
  - Accent: Verde Esmeralda (#10B981)
  - Warning: Laranja Âmbar (#F59E0B)

- **Tipografia:**
  - Headings: Manrope
  - Body: Inter

- **Layout:**
  - Sidebar fixa para navegação
  - Cards com sombras suaves
  - Responsive (Desktop + Mobile)

## ⚙️ Configurações Importantes

### Backend (.env)
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
JWT_SECRET="apex-pharma-secret-key-2026-change-in-production"
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_WHATSAPP_FROM="whatsapp:+14155238886"
```

### Frontend (.env)
```
REACT_APP_BACKEND_URL=https://pharma-works.preview.emergentagant.com
```

## 📋 Próximos Passos Sugeridos

1. **Configurar Twilio WhatsApp:**
   - Obter credenciais em https://twilio.com
   - Adicionar TWILIO_ACCOUNT_SID e TWILIO_AUTH_TOKEN no backend/.env
   - Reiniciar backend: `sudo supervisorctl restart backend`

2. **Testar Fluxo Completo:**
   - Criar cliente pelo admin
   - Cliente fazer onboarding
   - Admin criar projeto e adicionar fases
   - Cliente visualizar timeline
   - Cliente abrir ticket
   - Admin responder ticket

3. **Melhorias Futuras:**
   - Dashboard com gráficos (Recharts já instalado)
   - Filtros e busca avançada
   - Notificações por email (SendGrid/Resend)
   - Exportar relatórios em PDF
   - Chat em tempo real
   - Calendário de eventos

## 🧪 Testes

Para testar a API manualmente:

```bash
# Login Admin
curl -X POST "https://pharma-works.preview.emergentagent.com/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@apexpharma.com","password":"Admin123!"}'

# Obter Stats
curl -X GET "https://pharma-works.preview.emergentagent.com/api/stats/admin" \
  -H "Authorization: Bearer SEU_TOKEN"
```

## 📞 Suporte

Em caso de dúvidas ou problemas:
- Verifique os logs: `tail -f /var/log/supervisor/backend.err.log`
- Reinicie serviços: `sudo supervisorctl restart backend frontend`
- Verifique MongoDB: `mongosh --eval "db.users.find().pretty()"`
