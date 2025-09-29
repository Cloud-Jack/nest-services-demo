# 🚀 Development Mode with Hot Reload

This guide shows how to run the NestJS microservices in development mode with hot reload capabilities.

## 📋 Prerequisites

- Docker and Docker Compose installed
- Node.js 20+ (for local development)
- Git (for version control)

## 🏗️ Development Setup

### **Option 1: Full Docker Development (Recommended)**

Run everything in Docker with hot reload:

```bash
# Start all services in development mode (default configuration)
npm run docker:up

# View logs
npm run docker:logs

# Follow logs for specific service
docker-compose logs -f auth-service
docker-compose logs -f user-service
```

### **Option 2: Hybrid Development**

Run infrastructure in Docker, services locally:

```bash
# Start infrastructure only (PostgreSQL, Redis, RabbitMQ)
docker-compose up -d postgres redis rabbitmq

# Run services locally with hot reload
npm run start:auth:debug  # Auth service with debugger
npm run start:user:debug  # User service with debugger
```

## 🔧 Development Features

### **Hot Reload**

- ✅ **File watching** - Changes to TypeScript files trigger automatic recompilation
- ✅ **Fast restart** - Services restart automatically on code changes
- ✅ **Preserved state** - Database and Redis data persist between restarts

### **Debug Support**

- ✅ **Debug ports** - Auth: `9229`, User: `9230`
- ✅ **VS Code debugging** - Attach debugger to running containers
- ✅ **Breakpoints** - Full debugging support with source maps

### **Live Development**

- ✅ **Source mounting** - Your local code is mounted into containers
- ✅ **Node modules cache** - Persistent node_modules for faster startups
- ✅ **Health checks** - Automatic service health monitoring

## 🌐 Development URLs

| Service                 | URL                               | Debug Port |
| ----------------------- | --------------------------------- | ---------- |
| **Auth Service**        | http://localhost:3001/api/v1      | 9229       |
| **User Service**        | http://localhost:3002/api/v1      | 9230       |
| **Auth Swagger**        | http://localhost:3001/api/v1/docs | -          |
| **User Swagger**        | http://localhost:3002/api/v1/docs | -          |
| **PostgreSQL**          | localhost:5434                    | -          |
| **Redis**               | localhost:6379                    | -          |
| **RabbitMQ Management** | http://localhost:15672            | -          |

## 🐛 VS Code Debugging Setup

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Attach to Auth Service",
      "type": "node",
      "request": "attach",
      "port": 9229,
      "address": "localhost",
      "localRoot": "${workspaceFolder}",
      "remoteRoot": "/usr/src/app",
      "protocol": "inspector",
      "restart": true
    },
    {
      "name": "Attach to User Service",
      "type": "node",
      "request": "attach",
      "port": 9230,
      "address": "localhost",
      "localRoot": "${workspaceFolder}",
      "remoteRoot": "/usr/src/app",
      "protocol": "inspector",
      "restart": true
    }
  ]
}
```

## 📝 Development Commands

### **Docker Commands**

```bash
# Development mode (default)
npm run docker:up       # Start all services with hot reload
npm run docker:down     # Stop all services
npm run docker:restart  # Restart services
npm run docker:logs     # View all logs
npm run docker:build    # Rebuild images
npm run docker:clean    # Clean up volumes and orphaned containers

# Production mode
npm run docker:prod     # Start in production mode (no hot reload, optimized builds)
```

### **Service Commands**

```bash
# Local development
npm run start:auth        # Auth service with watch
npm run start:auth:debug  # Auth service with debugger
npm run start:user        # User service with watch
npm run start:user:debug  # User service with debugger

# Building
npm run build:auth        # Build auth service
npm run build:user        # Build user service
npm run build             # Build all services
```

### **Database Commands**

```bash
# Migrations
npm run migration:run:local     # Run migrations
npm run migration:revert:local  # Revert last migration
npm run migration:show:local    # Show migration status
```

## 🔄 Development Workflow

### **1. Start Development Environment**

```bash
npm run docker:up
```

### **2. Make Code Changes**

- Edit files in `apps/` or `libs/`
- Services automatically restart on changes
- Check logs: `npm run docker:logs`

### **3. Test Changes**

```bash
# Test auth service
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"dev@test.com","password":"password123","firstName":"Dev","lastName":"User"}'

# Test user service
curl http://localhost:3002/api/v1/users/health
```

### **4. Debug Issues**

- Attach VS Code debugger to running services
- Set breakpoints in TypeScript code
- Use Swagger docs for API testing

## 🛠️ Troubleshooting

### **Services won't start**

```bash
# Check container status
docker-compose ps

# Check service logs
docker-compose logs auth-service

# Restart specific service
docker-compose restart auth-service
```

### **Hot reload not working**

```bash
# Rebuild with no cache
docker-compose build --no-cache

# Check file mounting
docker-compose exec auth-service ls -la /usr/src/app
```

### **Database connection issues**

```bash
# Check database status
docker-compose exec postgres pg_isready -U postgres

# Run migrations
npm run migration:run:local
```

## 🎯 Performance Tips

1. **Use volume mounting** - Faster than copying files
2. **Persistent node_modules** - Avoid reinstalling dependencies
3. **Health checks** - Ensure services are ready before testing
4. **Debug selectively** - Only enable debugging when needed
5. **Clean up regularly** - Remove unused containers and volumes

## 🚀 Ready to Develop!

Your development environment is now ready with:

- ✅ Hot reload for instant feedback
- ✅ Debug support for troubleshooting
- ✅ Swagger docs for API testing
- ✅ Database persistence
- ✅ Health monitoring

Happy coding! 🎉
