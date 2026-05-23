# CobraBotPro

AI-powered debt collection management system with conversational interface.

## 🏗️ System Architecture

CobraBotPro is a full-stack application consisting of:

- **Backend API** (`CobraBotPro.API/`) - .NET 9 Web API with Clean Architecture
- **Frontend Web** (`CobraBotPro.Web/`) - React + Vite SPA with Screaming Architecture

### Technology Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | .NET 9, Entity Framework Core, PostgreSQL, MediatR, Semantic Kernel |
| **Frontend** | React 18, TypeScript, Vite, Jotai, React Router |
| **Authentication** | Supabase Auth + JWT |
| **AI/LLM** | Semantic Kernel with OpenAI/Azure OpenAI |
| **Deployment** | Docker, Azure |

## 🚀 Quick Start

### Prerequisites
- .NET 9 SDK
- Node.js 18+
- PostgreSQL database
- Supabase project (for authentication)

### Running the Full Stack

**Terminal 1 - Backend API:**
```bash
cd CobraBotPro.API
dotnet run --project CobraBotPro.API
# Runs on https://localhost:7017
```

**Terminal 2 - Frontend:**
```bash
cd CobraBotPro.Web
npm install
npm run dev
# Runs on http://localhost:5173
```

The frontend automatically proxies `/api/*` requests to the backend (`https://localhost:7017`).

### Docker Deployment

```bash
# Build and run backend API
docker build -f dockerfile -t cobrabotpro-api .
docker run -p 3000:3000 cobrabotpro-api
```

## 🔌 Backend-Frontend Integration

### API Communication

The frontend connects to the backend through:
- **Development**: Vite proxy (`/api` → `https://localhost:7017`)
- **Production**: Environment variable `VITE_API_BASE_URL`

### Authentication Flow

1. User authenticates via Supabase (frontend)
2. Supabase returns JWT access token
3. Frontend includes token in `Authorization: Bearer <token>` header
4. Backend validates JWT and extracts user claims
5. `UserContextMiddleware` populates `ICurrentUserService` with user ID

### Available API Endpoints

| Feature | Endpoints |
|---------|-----------|
| **Debtors** | `GET/POST/PUT /api/debtor` |
| **Accounts Receivable** | `GET/POST /api/accountsreceivable` |
| **Payments** | `POST /api/payment/cascade`, `POST /api/payment/direct` |
| **AI Agent** | `POST /api/agent/chat`, `POST /api/agent/enhancedchat` |

## 📁 Project Structure

```
/
├── CobraBotPro.API/              # Backend .NET Solution
│   ├── CobraBotPro.API/          # Web API layer (controllers, middleware)
│   ├── CobraBotPro.Application/  # Business logic (MediatR handlers)
│   ├── CobraBotPro.Domain/       # Core entities and interfaces
│   ├── CobraBotPro.Infrastructure/ # EF Core, repositories, external services
│   ├── CobraBotPro.Tests/        # Unit/integration tests
│   └── AGENTS.md                 # Backend-specific context
├── CobraBotPro.Web/              # Frontend React Application
│   ├── src/
│   │   ├── features/            # Business features (debtors, payments, agent)
│   │   ├── shared/              # Reusable components, utils, API client
│   │   └── app/                 # Router, providers, store
│   └── AGENTS.md                # Frontend-specific context
├── dockerfile                    # Backend API Docker configuration
└── AGENTS.md                    # This file - System overview
```

## 🔧 Configuration

### Backend Environment Variables

Required in `appsettings.json` or environment:

```json
{
  "ConnectionStrings": {
    "db": "Host=localhost;Database=cobrabotpro;Username=postgres;Password=***"
  },
  "Auth": {
    "JwtSecret": "your-jwt-secret-from-supabase",
    "ValidIssuer": "https://your-project.supabase.co/auth/v1",
    "ValidAudience": "authenticated"
  },
  "FrontendOrigin": "http://localhost:5173",
  "SemanticKernel": {
    "ApiKey": "your-openai-api-key",
    "Model": "gpt-4"
  }
}
```

### Frontend Environment Variables

Create `.env.local` in `CobraBotPro.Web/`:

```env
VITE_API_BASE_URL=https://localhost:7017
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## 🧪 Testing

### Backend Tests
```bash
cd CobraBotPro.API
dotnet test
```

### Frontend Tests
```bash
cd CobraBotPro.Web
npm run test
```

## 🎯 Core Business Flows

### 1. Debt Registration
**Frontend** → `POST /api/debtor` → **Backend** creates debtor → Returns debtor ID → **Frontend** navigates to debtor profile

### 2. Accounts Receivable Creation
**Frontend** → `POST /api/accountsreceivable` → **Backend** validates debtor exists → Creates AR → Links to user

### 3. Payment Processing

**Cascade Payment:**
- **Frontend** → `POST /api/payment/cascade` with amount
- **Backend** auto-distributes across oldest unpaid accounts
- Returns payment applications breakdown

**Direct Payment:**
- **Frontend** → `POST /api/payment/direct` with specific account IDs
- **Backend** applies to specified accounts
- Returns updated balances

### 4. AI Assistant Interaction
**Frontend** → `POST /api/agent/chat` with user message → **Backend** uses Semantic Kernel tools to query database → LLM generates response → **Frontend** displays chat message

## 📚 Architecture Decisions

### Why Clean Architecture (Backend)?
- **Testability**: Domain logic isolated from infrastructure
- **Maintainability**: Clear separation of concerns
- **Flexibility**: Easy to swap EF Core for Dapper, or add new data sources

### Why Screaming Architecture (Frontend)?
- **Domain Clarity**: Feature folders immediately communicate business purpose
- **Backend Alignment**: Matches Clean Architecture philosophy
- **Team Scalability**: Features can be developed independently

### Why MediatR?
- **CQRS**: Separates commands from queries
- **Pipeline Behavior**: Centralized validation, logging, transaction handling
- **Decoupling**: Controllers don't directly instantiate services

### Why Jotai (Frontend State)?
- **Granular Updates**: Atoms prevent unnecessary re-renders
- **Complex Forms**: Better than Context API for multi-step forms
- **Derived State**: Easy computed values without selectors

## 🔐 Security

- **Authentication**: Supabase Auth with JWT
- **Authorization**: User-scoped data queries (filtered by `ICurrentUserService.UserId`)
- **CORS**: Configured to allow only frontend origin
- **Secrets**: Never commit `appsettings.Development.json` or `.env.local`

## 🚢 Deployment Strategy

### Backend
- Docker container from `dockerfile`
- Deploys to Azure App Service or Azure Container Instances
- Environment variables injected via Azure Configuration

### Frontend
- Static build via `npm run build`
- Deploys to Azure Static Web Apps
- `staticwebapp.config.json` handles routing fallback

## 💡 Development Philosophy - Minimalist Approach

**Core Principle**: Trust modern frameworks and tools to do their job.

### What NOT to Add
- ❌ Manual parameter validation when Semantic Kernel auto-validates
- ❌ Try-catch blocks everywhere when global error handlers exist
- ❌ Defensive null checks when C# nullable reference types prevent nulls
- ❌ Custom abstractions over well-tested libraries (e.g., HttpClient wrapper when `apiClient` suffices)

### Focus Instead On
- ✅ Real user problems and business logic
- ✅ Clear, readable code over "clever" abstractions
- ✅ Leveraging framework features (MediatR pipelines, EF interceptors)
- ✅ Measuring before optimizing

## 📖 Documentation

For detailed documentation specific to each project:
- **Backend**: See `CobraBotPro.API/AGENTS.md`
- **Frontend**: See `CobraBotPro.Web/AGENTS.md`

## 🐛 Common Issues

### Frontend can't reach backend
- Verify backend is running on `https://localhost:7017`
- Check Vite proxy configuration in `CobraBotPro.Web/vite.config.ts`
- Ensure CORS policy allows frontend origin

### Authentication errors
- Verify Supabase JWT secret matches in backend `appsettings.json`
- Check `ValidIssuer` and `ValidAudience` match Supabase project URL
- Ensure frontend includes `Authorization` header in API calls

### Database migrations not applying
- Run from `CobraBotPro.API/` directory (not root)
- Ensure connection string is correct
- Check PostgreSQL is running and accessible
