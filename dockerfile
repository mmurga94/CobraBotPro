# ========= Build =========
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copiamos solo sln y csproj para cachear el restore
COPY CobraBotPro.API/CobraBotPro.sln CobraBotPro.API/
COPY CobraBotPro.API/CobraBotPro.API.csproj CobraBotPro.API/
COPY CobraBotPro.Application/CobraBotPro.Application.csproj CobraBotPro.Application/
COPY CobraBotPro.Domain/CobraBotPro.Domain.csproj CobraBotPro.Domain/
COPY CobraBotPro.Infrastructure/CobraBotPro.Infrastructure.csproj CobraBotPro.Infrastructure/

# Restaura usando el SLN que está dentro de CobraBotPro.API
RUN dotnet restore CobraBotPro.API/CobraBotPro.sln

# Ahora sí, copia todo el código y publica la API
COPY . .
RUN dotnet publish CobraBotPro.API/CobraBotPro.API.csproj -c Release -o /app/publish /p:UseAppHost=false

# ========= Runtime =========
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://0.0.0.0:3000 \
    DOTNET_RUNNING_IN_CONTAINER=true

COPY --from=build /app/publish ./
EXPOSE 3000
ENTRYPOINT ["dotnet", "CobraBotPro.API.dll"]
