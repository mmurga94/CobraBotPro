# CobraBotPro Frontend

Frontend web application for CobraBotPro debt collection management system built with React, TypeScript, and Screaming Architecture.

## 🏗️ Architecture

This project follows **Screaming Architecture** principles, where the folder structure immediately communicates the business domain and purpose of the application.

### Why Screaming Architecture?

- **Domain Clarity**: The structure screams "debt collection management system"
- **Backend Alignment**: Matches the Clean Architecture approach used in the API
- **Feature Isolation**: Each business feature is self-contained
- **Team Scalability**: Developers can work on features independently
- **Maintainability**: Easy to locate and modify feature-specific code

## 🛠️ Technology Stack

### Core Technologies
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **TypeScript** - Type safety and better developer experience

### State Management
- **Jotai** - Atomic state management (granular, perfect for complex forms)
- **React Query** - Server state management and data fetching

### Routing & Forms
- **React Router** - Client-side routing
- **React Hook Form** - Form handling with minimal re-renders
- **Zod** - Schema validation for forms and API responses

### UI & Styling
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality, accessible UI components
- **Lucide React** - Icon library
- **Recharts** - Charts for financial dashboards

## 📁 Project Structure

```
src/
├── features/                    # 🎯 BUSINESS FEATURES
│   ├── debtors/                # Debtor management
│   │   ├── components/         # Debtor-specific UI components
│   │   ├── hooks/              # Custom hooks for debtor logic
│   │   ├── atoms/              # Jotai atoms for debtor state
│   │   ├── api/                # Debtor API calls
│   │   ├── types/              # Debtor-specific TypeScript types
│   │   └── pages/              # Debtor pages/views
│   ├── accounts-receivable/    # Accounts receivable management
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── atoms/
│   │   ├── api/
│   │   ├── types/
│   │   └── pages/
│   ├── payments/               # Payment processing (cascade/direct)
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── atoms/
│   │   ├── api/
│   │   ├── types/
│   │   └── pages/
│   ├── chat-agent/            # AI assistant integration
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── atoms/
│   │   └── api/
│   ├── dashboard/             # Main dashboard and overview
│   │   ├── components/
│   │   ├── hooks/
│   │   └── atoms/
│   └── auth/                  # Authentication and user management
│       ├── components/
│       ├── hooks/
│       ├── atoms/
│       └── api/
├── shared/                    # 🔧 SHARED/REUSABLE CODE
│   ├── components/            # Reusable UI components
│   │   ├── ui/               # shadcn/ui base components
│   │   ├── forms/            # Generic form components
│   │   ├── tables/           # Data table components
│   │   └── layout/           # Layout components (header, sidebar, etc.)
│   ├── hooks/                # Common/utility hooks
│   ├── utils/                # Utility functions
│   ├── constants/            # Global constants
│   ├── types/                # Shared TypeScript types
│   └── api/                  # Base API client configuration
├── app/                      # 🏠 APPLICATION CONFIGURATION
│   ├── router/               # React Router setup and route definitions
│   ├── providers/            # Context providers (Auth, Query, etc.)
│   └── store/                # Global store setup (Jotai provider)
└── assets/                   # 📁 STATIC ASSETS
    ├── images/
    └── icons/
```

## 🎯 Core Features

### 1. Dashboard
- Overview of total accounts receivable
- Overdue accounts highlighting
- Recent payments and activity summary
- Quick access to AI assistant

### 2. Debtor Management
- List all debtors with search and filtering
- Individual debtor profiles with account history
- Create and edit debtor information
- Link debtors to accounts receivable

### 3. Accounts Receivable
- List all outstanding accounts
- Filter by status, due dates, amounts
- Create new accounts receivable
- Track payment applications and balances

### 4. Payment Processing
- **Cascade Payments**: Auto-distribute payments across multiple accounts
- **Direct Payments**: Apply payments to specific accounts
- Payment history and tracking
- Real-time balance calculations

### 5. AI Chat Assistant
- Integrated chat interface for debt collection guidance
- Context-aware suggestions based on debtor and account data
- Quick actions from chat recommendations

## 🔧 Development Workflow

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Getting Started
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Code Organization Principles

1. **Feature-First Organization**: Group related code by business feature, not by technical type
2. **Co-location**: Keep related files close together (components, hooks, types, etc.)
3. **Clear Boundaries**: Shared code goes in `/shared`, feature-specific code stays in features
4. **API Integration**: Each feature manages its own API calls and state
5. **Type Safety**: Use TypeScript throughout, with Zod for runtime validation

### State Management Patterns

#### Jotai Atoms
- **Feature Atoms**: Each feature manages its own atoms
- **Derived Atoms**: Use derived atoms for computed state
- **Async Atoms**: Handle API calls with async atoms
- **Form Atoms**: Granular state for complex forms

#### React Query
- **Data Fetching**: All server state handled through React Query
- **Caching**: Automatic caching and background updates
- **Optimistic Updates**: For better UX on mutations
- **Error Handling**: Centralized error handling patterns

## 🔌 API Integration

### Backend Integration
The frontend integrates with the CobraBotPro.API backend which uses Clean Architecture with the following endpoints:

- `GET/POST /api/users` - User management
- `GET/POST /api/debtors` - Debtor operations
- `GET/POST /api/accounts-receivable` - Accounts receivable management
- `GET/POST /api/payments` - Payment processing (cascade/direct)
- `POST /api/agent/chat` - AI assistant interactions

### API Client Pattern
```typescript
// Each feature has its own API module
// features/debtors/api/debtorApi.ts
export const debtorApi = {
  getDebtors: () => apiClient.get('/api/debtors'),
  createDebtor: (data: CreateDebtorDto) => apiClient.post('/api/debtors', data),
  // ... more methods
}
```

## 🧪 Testing Strategy

- **Unit Tests**: Jest + React Testing Library for components and hooks
- **Integration Tests**: Test feature workflows end-to-end
- **API Tests**: Mock API responses for reliable testing
- **E2E Tests**: Cypress for critical user journeys

## 🚀 Deployment

### Build Process
```bash
npm run build
```

### Environment Variables
```
VITE_API_BASE_URL=https://v8ow48osg8kk4cwsc8osco04.5.78.156.64.sslip.io/api
VITE_APP_VERSION=1.0.0
```

## 📚 Learning Resources

### Key Concepts
- [Screaming Architecture](https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html)
- [Jotai Documentation](https://jotai.org/)
- [React Query Guide](https://tanstack.com/query/latest)

### Project-Specific Patterns
- Feature-based development
- Atomic state management
- Type-safe API integration
- Component co-location strategies

---

## 💡 Development Notes

### Why These Technology Choices?

1. **React + Vite over Next.js**: 
   - Simpler setup for internal management application
   - No need for SSR/SEO optimization
   - Faster development experience

2. **Jotai over Zustand**:
   - Better for granular state management
   - Excellent for complex forms
   - Less boilerplate for derived state
   - Better React Suspense integration

3. **Screaming Architecture**:
   - Immediate understanding of business domain
   - Aligns with backend Clean Architecture
   - Scales well with team growth
   - Feature independence

This architecture supports the complex workflows required for debt collection management while maintaining code clarity and developer productivity.