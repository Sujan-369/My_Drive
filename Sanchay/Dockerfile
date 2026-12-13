FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

COPY ["Sanchay/Sanchay.csproj", "Sanchay/"]
COPY ["Sanchay.Core/Sanchay.Core.csproj", "Sanchay.Core/"]
COPY ["Sanchay.Infrastructure/Sanchay.Infrastructure.csproj", "Sanchay.Infrastructure/"]
RUN dotnet restore "Sanchay/Sanchay.csproj"

COPY . .
WORKDIR "/src/Sanchay"
RUN dotnet build "Sanchay.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "Sanchay.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Sanchay.dll"]