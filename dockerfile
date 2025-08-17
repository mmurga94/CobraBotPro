# ===== Build =====
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copiamos sólo los csproj y el sln para cachear el restore
COPY CobraBotPro.API/CobraBotPro.API.sln CobraBotPro.API/

# API
COPY CobraBotPro.API/CobraBotPro.API/CobraBotPro.API.csproj CobraBotPro.API/CobraBotPro.API/
# Libs
COPY CobraBotPro.API/CobraBotPro.Application/CobraBotPro.Application.csproj CobraBotPro.API/CobraBotPro.Application/
COPY CobraBotPro.API/CobraBotPro.Domain/CobraBotPro.Domain.csproj CobraBotPro.API/CobraBotPro.Domain/
COPY CobraBotPro.API/CobraBotPro.Infrastructure/CobraBotPro.Infrastructure.csproj CobraBotPro.API/CobraBotPro.Infrastructure/

# Restore usando el SLN que está DENTRO de /src/CobraBotPro.API
WORKDIR /src/CobraBotPro.API
RUN dotnet restore CobraBotPro.API.sln

# Ahora copiamos el resto del código y publicamos sólo el proyecto API
WORKDIR /src
COPY . .
WORKDIR /src/CobraBotPro.API
RUN dotnet publish CobraBotPro.API/CobraBotPro.API.csproj -c Release -o /app/publish --no-restore

# ===== Runtime =====
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://0.0.0.0:3000 \
    DOTNET_RUNNING_IN_CONTAINER=true
EXPOSE 3000
COPY --from=build /app/publish ./
ENTRYPOINT ["dotnet", "CobraBotPro.API.dll"]