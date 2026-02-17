# KVM Hypervisor Supervision Backend

A production-ready Node.js + TypeScript backend API for monitoring and managing KVM virtual machines with real-time updates via WebSocket.

## Features

- 🔐 **Secure Authentication**: JWT-based authentication with access and refresh tokens
- 📊 **Real-time Monitoring**: Host metrics, VM states, and alerts via WebSocket
- 🖥️ **VM Management**: Full lifecycle control (start, stop, reboot, suspend, resume)
- ⚠️ **Alert System**: Configurable thresholds with automatic detection and notifications
- 📝 **Audit Logging**: Comprehensive logging of all actions
- 🔒 **Role-Based Access**: Admin and viewer roles with appropriate permissions
- 🚀 **Production Ready**: HTTPS support, rate limiting, error handling

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- libvirt installed on the host system
- Access to KVM hypervisor

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed admin user
npm run prisma:seed

# Build TypeScript
npm run build

# Start server
npm start

# Or run in development mode with auto-reload
npm run dev
```

### Default Admin Credentials

After seeding:

- **Username**: `admin`
- **Password**: `admin123` (or value from `ADMIN_DEFAULT_PASSWORD`)

⚠️ **Change the password immediately after first login!**

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── services/        # Business logic
│   ├── routes/         # API routes
│   ├── middlewares/    # Express middlewares
│   ├── models/         # Data models
│   ├── sockets/        # WebSocket handlers
│   ├── utils/         # Utility functions
│   └── index.ts       # Application entry point
├── prisma/
│   ├── schema.prisma  # Database schema
│   └── seed.ts        # Database seeding
├── tests/             # Test files
└── package.json
```

## API Documentation

For complete API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

## Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start the production server
- `npm run dev` - Start development server with auto-reload
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:seed` - Seed database with initial data
- `npm run prisma:studio` - Open Prisma Studio (database GUI)

## Environment Variables

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md#configuration) for complete configuration details.

Key environment variables:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_ACCESS_SECRET` - JWT access token secret
- `JWT_REFRESH_SECRET` - JWT refresh token secret
- `LIBVIRT_URI` - Libvirt connection URI (default: `qemu:///system`)
- `PORT` - Server port (default: 3000)

## API Endpoints

### Authentication

- `POST /api/auth/login` - Login with username/password
- `POST /api/auth/refresh` - Refresh access token

### Host Monitoring

- `GET /api/host/status` - Get real-time host metrics

### Virtual Machines

- `GET /api/vms` - List all VMs
- `GET /api/vms/:id` - Get VM details
- `POST /api/vms/:id/start` - Start VM (admin only)
- `POST /api/vms/:id/stop` - Stop VM (admin only)
- `POST /api/vms/:id/reboot` - Reboot VM (admin only)
- `POST /api/vms/:id/suspend` - Suspend VM (admin only)
- `POST /api/vms/:id/resume` - Resume VM (admin only)

### Alerts

- `GET /api/alerts` - Get all alerts
- `GET /api/alerts/unresolved` - Get unresolved alerts
- `POST /api/alerts/:id/resolve` - Resolve an alert

## WebSocket Events

The backend broadcasts real-time updates via Socket.IO:

- `host:metrics` - Host metrics updates (every 5 seconds)
- `vm:state-change` - VM state changes (immediate)
- `vm:list-update` - Full VM list updates (every 10 seconds)
- `alert` - Alert notifications (immediate)

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md#websocket-events) for details.

## Database Schema

The application uses PostgreSQL with Prisma ORM. Main tables:

- **users** - User accounts with roles
- **virtual_machines** - VM metadata and state
- **alerts** - System alerts and thresholds
- **logs** - Audit log of all actions

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md#database-schema) for complete schema.

## Security

- JWT authentication for all protected routes
- Role-based access control (admin/viewer)
- Rate limiting to prevent abuse
- CORS configuration
- HTTPS support
- Input validation
- Secure password hashing (bcrypt)

## Development

### Running in Development Mode

```bash
npm run dev
```

This starts the server with:

- Auto-reload on file changes
- TypeScript compilation on-the-fly
- Detailed error messages

### Database Migrations

```bash
# Create a new migration
npm run prisma:migrate

# Apply migrations in production
npm run prisma:migrate:deploy
```

### Testing

```bash
# Run tests (when implemented)
npm test
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure all environment variables
3. Use strong JWT secrets
4. Enable HTTPS
5. Configure proper CORS origins
6. Set up database backups
7. Use PM2 or Docker for process management

### PM2 Example

```bash
npm run build
pm2 start dist/index.js --name kvm-backend
```

### Docker Example

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

## Troubleshooting

### Common Issues

**Cannot connect to libvirt**

- Ensure libvirt is installed: `sudo apt-get install libvirt-daemon-system`
- Check user permissions (may need to add user to libvirt group)
- Verify libvirt service is running: `sudo systemctl status libvirt`

**Database connection errors**

- Verify PostgreSQL is running
- Check `DATABASE_URL` is correct
- Ensure database exists

**WebSocket connection fails**

- Verify JWT token is valid
- Check CORS configuration
- Ensure server is accessible

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md#troubleshooting) for more details.

## License

[Your License Here]

## Contributing

[Your Contributing Guidelines Here]

---

For detailed API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).
