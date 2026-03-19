# Grupo Apex Pharma - PRD (Product Requirements Document)

## Problema Original
Desenvolvimento de um aplicativo web full-stack para gerenciar projetos de construção e reforma de farmácias, digitalizando a jornada da obra para que clientes acompanhem o progresso em tempo real.

## Público-Alvo
- **Administradores:** Equipe interna Apex Pharma
- **Clientes:** Donos de farmácias

---

## Funcionalidades Implementadas

### Portal Administrativo
- [x] Dashboard com métricas (Projetos, Clientes, Tickets)
- [x] Gestão de Clientes (CRUD completo)
- [x] Gestão de Projetos (CRUD, gestão de setores/processos/fases)
- [x] **Nova estrutura hierárquica: Setor > Processo > Fase**
- [x] Upload de arquivos por projeto
- [x] Sistema de Tickets com chat bidirecional
- [x] Template de Projeto Padrão editável (com 4 setores)
- [x] Gestão de Administradores (criar novos admins)
- [x] **Menu Mobile Responsivo** (barra inferior + menu lateral)

### Portal do Cliente
- [x] Login com Google OAuth e Email/Senha
- [x] Registro de nova conta
- [x] Onboarding obrigatório
- [x] Dashboard com progresso visual
- [x] **Visualização de Setores/Processos/Fases expandíveis**
- [x] Download de arquivos
- [x] Central de Suporte (tickets com chat)
- [x] Notificações internas
- [x] **Menu Mobile Responsivo** (barra inferior + menu lateral)

### Autenticação
- [x] JWT para email/senha
- [x] Google OAuth (Emergent-managed)

### UI/UX
- [x] Design responsivo (Desktop + Mobile)
- [x] Paleta de cores: Azul Marinho, Branco, Verde Esmeralda
- [x] Modais corrigidos (fundo branco, sem amarelo)
- [x] Badge "Made with Emergent" removida
- [x] Componentes Shadcn/UI atualizados

---

## Estrutura de Projeto (Nova)

```
Projeto
├── Setor: Obra
│   ├── Processo: Medição
│   │   ├── Fase: Visita Técnica (1 dia)
│   │   └── Fase: Medição Completa (1 dia)
│   ├── Processo: Piso
│   │   ├── Fase: Compra do Material (3 dias)
│   │   ├── Fase: Preparação do Contrapiso (2 dias)
│   │   └── Fase: Assentamento (5 dias)
│   └── ... (outros processos)
├── Setor: Movelaria
│   ├── Processo: Projeto de Móveis
│   ├── Processo: Fabricação
│   └── Processo: Instalação
├── Setor: Visual
│   ├── Processo: Fachada
│   ├── Processo: Comunicação Visual Interna
│   └── Processo: Iluminação
└── Setor: Marketing
    ├── Processo: Identidade Visual
    ├── Processo: Material Gráfico
    └── Processo: Presença Digital
```

---

## APIs Implementadas

### Setores e Processos
- `GET /api/projects/{id}/sectors` - Lista setores do projeto
- `POST /api/projects/{id}/import-sectors-template` - Importa template padrão
- `PUT /api/projects/{id}/sectors/{sector_id}/processes/{process_id}/steps/{step_id}` - Atualiza status da fase
- `POST /api/projects/{id}/sectors/{sector_id}/processes` - Adiciona processo
- `POST /api/projects/{id}/sectors/{sector_id}/processes/{process_id}/steps` - Adiciona fase
- `DELETE /api/projects/{id}/sectors/{sector_id}/processes/{process_id}` - Remove processo
- `DELETE /api/projects/{id}/sectors/{sector_id}/processes/{process_id}/steps/{step_id}` - Remove fase

### Template de Setores
- `GET /api/sectors-template` - Obtém template editável
- `PUT /api/sectors-template` - Salva alterações no template
- `POST /api/sectors-template/reset` - Reseta para padrão

---

## Credenciais de Acesso

### Administrador
- **Email:** admin@apexpharma.com
- **Senha:** Admin123!
- **URL:** /admin/login

### Cliente Teste
- **Email:** teste@mobile.com
- **Senha:** Test123!
- **URL:** /client/login

---

## Backlog / Próximas Tarefas

### P1 - Alta Prioridade
- [ ] Drag & Drop para reordenar setores/processos/fases
- [ ] Notificações por WhatsApp (Twilio configurado)

### P2 - Média Prioridade
- [ ] Indicador de "mensagem não lida" nos tickets
- [ ] Pesquisa e filtros nos tickets (por status, prioridade)
- [ ] Templates de projeto variados (pequeno, médio, grande)

### P3 - Baixa Prioridade
- [ ] Notificações push em tempo real
- [ ] Máscara de validação para WhatsApp
- [ ] Dashboard com gráficos (Recharts)
- [ ] Exportar relatórios em PDF

---

## Arquitetura

```
/app/
├── backend/
│   ├── server.py (FastAPI + todas as rotas)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AdminSidebar.js
│   │   │   │   ├── ClientSidebar.js
│   │   │   │   └── MobileNav.js (NOVO)
│   │   │   └── ui/ (Shadcn)
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── Dashboard.js
│   │   │   │   ├── Clients.js
│   │   │   │   ├── Projects.js
│   │   │   │   ├── ProjectDetail.js (ATUALIZADO)
│   │   │   │   ├── ProjectTemplate.js (ATUALIZADO)
│   │   │   │   ├── Tickets.js
│   │   │   │   └── ManageAdmins.js
│   │   │   └── client/
│   │   │       ├── Dashboard.js (ATUALIZADO)
│   │   │       ├── Files.js
│   │   │       ├── Support.js
│   │   │       └── Notifications.js
│   │   └── utils/
│   │       └── api.js (ATUALIZADO)
│   └── package.json
└── README_CREDENTIALS.md
```

---

## Changelog

### 2026-03-19
- Implementada nova estrutura hierárquica: Setor > Processo > Fase
- Criado componente MobileNav.js com barra inferior e menu lateral
- Atualizada página ProjectTemplate.js para editar setores/processos/fases
- Atualizada página ProjectDetail.js para gerenciar setores do projeto
- Atualizada página Dashboard.js (cliente) com visualização de setores expandíveis
- Removida badge "Made with Emergent" do index.html
- Corrigidos modais para usar fundo branco
- Adicionadas novas APIs para gestão de setores

### 2026-03-11 a 2026-03-18
- Sistema base implementado
- Autenticação dupla (Google + Email/Senha)
- CRUD completo para clientes, projetos, tickets
- Sistema de chat nos tickets
- Gestão de administradores
- Identidade visual atualizada
