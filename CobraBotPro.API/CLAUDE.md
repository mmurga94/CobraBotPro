# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture

CobraBotPro is a .NET 9 web API built with Clean Architecture principles, implementing a debt collection management system.

### Project Structure
- **CobraBotPro.API**: Web API layer with controllers and program startup
- **CobraBotPro.Application**: Application layer with MediatR handlers and business logic
- **CobraBotPro.Domain**: Domain layer with entities and repository interfaces
- **CobraBotPro.Infrastructure**: Infrastructure layer with Entity Framework, database context, and repository implementations

### Key Architectural Patterns
- **Clean Architecture**: Dependency inversion with Domain as the core, Application depending on Domain, Infrastructure implementing Domain interfaces
- **MediatR**: CQRS pattern for handling requests and responses
- **Repository Pattern**: Data access abstraction through IUserRepository and IUnitOfWork
- **Entity Framework Core**: ORM with PostgreSQL database using Npgsql provider

### Core Entities
- **User**: System users with FirstName, LastName, Email, and associated AccountsReceivables
- **Debtor**: Debt holders with FirstName, LastName, and associated AccountsReceivables  
- **AccountsReceivable**: Financial records linking Users and Debtors

### Database
- PostgreSQL database configured via connection string "db"
- Entity Framework migrations located in CobraBotPro.Infrastructure/Migrations/
- Entity configurations use Fluent API in separate configuration classes

## Common Commands

### Build and Run
```bash
# Navigate to API project directory
cd CobraBotPro.API

# Build the solution
dotnet build

# Run the application
dotnet run --project CobraBotPro.API

# Run with specific environment
dotnet run --project CobraBotPro.API --environment Development
```

### Database Operations
```bash
# Add new migration (run from CobraBotPro.API directory)
dotnet ef migrations add <MigrationName> --project CobraBotPro.Infrastructure

# Update database
dotnet ef database update --project CobraBotPro.Infrastructure

# Remove last migration
dotnet ef migrations remove --project CobraBotPro.Infrastructure
```

### Package Management
```bash
# Restore packages
dotnet restore

# Add package reference
dotnet add package <PackageName> --project <ProjectName>
```

## Development Notes

### Project References
- API project references Infrastructure only
- Infrastructure references Domain and Application  
- Application references Domain only
- Domain has no external project dependencies

### Key Configuration
- Uses PostgreSQL with Entity Framework Core
- MediatR configured for CQRS pattern
- OpenAPI/Swagger available in Development environment
- Dependency injection configured in InfrastructureConfigurationInjector
- Correos salientes (los pasos para conectar Gmail, `SetupStepsEmail`: la guía web hecha correo) con Resend: `IEmailSender` → `ResendEmailSender`, con
  `Resend:ApiKey` y `Resend:From` (de un dominio verificado en Resend). Sin configurar, el envío lanza y la app
  arma el correo con `mailto:`
- Alarma de consumos pendientes de la app mobile (`PendingAlarmServices`, `api/pending-alarm`): `PendingAlarmWorker`
  revisa cada minuto a los usuarios con la alarma y la suscripción activas y, desde su hora (en la zona horaria del
  teléfono) hasta la medianoche, si hay pendientes, manda la push cada 10 minutos (`RingPendingAlarmHandler`). "Apagar
  por hoy" desde Android llega sin sesión, con un token firmado con `Auth:JwtSecret` (`PendingAlarmTokenService`). Los
  iPhone con AlarmKit (`DeviceToken.HasOwnAlarm`) suenan solos. Detalle en `MisGastosDiarios.Mobile/CLAUDE.md`
- "Guardar" y "Descartar" desde la notificación de un consumo también llegan sin sesión, con un token firmado que solo
  sirve para ese consumo mientras siga pendiente (`PendingExpenseTokenService`, `ResolvePendingExpenseByTokenHandler`).
  Cambiar `Auth:JwtSecret` invalida los de las notificaciones ya enviadas: esos consumos se resuelven en la app

### Request/Response Pattern
- Requests implement IRequest<TResponse> from MediatR
- Handlers implement IRequestHandler<TRequest, TResponse>
- Controllers use MediatR.IMediator for request processing

### DTO and Response Model Conventions
- **Input DTOs**: Created in API layer (e.g., `CreateUserDto`, `CreateDebtorDto`) for request bodies
- **Response Models**: Created in Application layer within each use case folder with "Response" suffix (e.g., `GetUserResponse`, `GetDebtorsByUserResponse`)
- **Response Models Location**: Application/[FeatureServices]/[UseCase]/Models/ folder
- **Mappers**: Extension methods for entity-to-response mapping, located with response models
- **Controllers**: Receive DTOs and return Response models, never return domain entities
- **Pattern**: Controllers map input DTOs to MediatR requests, handlers return response models directly

## Development Philosophy - Minimalist Approach

### Core Principles
- **Trust modern frameworks**: Don't reinvent what tools already handle well (e.g., Semantic Kernel handles parameter validation)
- **Identify real vs imaginary problems**: Only fix actual issues, not hypothetical ones
- **Verify current capabilities**: Check latest documentation before assuming limitations
- **Question every line**: Ask "Is this really necessary?" before adding code
- **Prefer framework solutions**: Let libraries handle validation, error management, etc.
- **Focus on user problems**: Implement only what solves real user needs

### When NOT to Add Code
- **Parameter validation** if framework handles it automatically
- **Try-catch everywhere** if global error handling exists
- **Defensive programming** "just in case" scenarios
- **Code that duplicates** framework functionality
- **Premature optimizations** without measured need
- **Manual implementations** of what modern tools provide

### Apply This To
- **AI/LLM Development**: Modern LLMs are smarter than we assume - let them handle complexity
- **Framework Integration**: Trust that well-maintained libraries handle edge cases
- **Error Handling**: Use centralized patterns rather than scattered defensive code
- **Validation**: Leverage framework validation before writing custom validators
- **Performance**: Measure first, optimize only real bottlenecks