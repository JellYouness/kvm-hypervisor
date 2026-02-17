# KVM Hypervisor Supervision Backend - API Documentation

## Table of Contents

1. [Overview](#overview)
2. [Getting Started](#getting-started)
3. [Authentication](#authentication)
4. [API Endpoints](#api-endpoints)
5. [WebSocket Events](#websocket-events)
6. [Database Schema](#database-schema)
7. [Configuration](#configuration)
8. [Error Handling](#error-handling)
9. [Examples](#examples)

---

## Overview

The KVM Hypervisor Supervision Backend is a Node.js + TypeScript REST API with WebSocket support for monitoring and managing KVM virtual machines. It provides real-time metrics, VM lifecycle management, alerting, and comprehensive logging.

### Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **WebSocket**: Socket.IO
- **Authentication**: JWT (Access + Refresh tokens)
- **Virtualization**: libvirt (via virsh CLI)

### Features

- ✅ Real-time host metrics monitoring
- ✅ VM lifecycle management (start, stop, reboot, suspend, resume)
- ✅ Configurable alert system with thresholds
- ✅ Real-time WebSocket updates
- ✅ Role-based access control (admin, viewer)
- ✅ Comprehensive audit logging
- ✅ Secure JWT authentication

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- libvirt installed on the host system
- Access to KVM hypervisor

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables (see Configuration section)
cp .env.example .env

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

# Or run in development mode
npm run dev
```

### Base URL

- **Development**: `http://localhost:3000`
- **Production**: Configure via `PORT` environment variable

---

## Authentication

All protected endpoints require JWT authentication via the `Authorization` header.

### Login

**Endpoint**: `POST /api/auth/login`

**Request Body**:

```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "admin",
      "email": "admin@kvm-hypervisor.local",
      "role": "admin"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
}
```

### Refresh Token

**Endpoint**: `POST /api/auth/refresh`

**Request Body**:

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Using Authentication

Include the access token in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

### Roles

- **admin**: Full access to all endpoints, including VM control operations
- **viewer**: Read-only access (can view VMs, metrics, alerts, but cannot control VMs)

---

## API Endpoints

### Health Check

#### GET /health

**Description**: Server health check endpoint

**Authentication**: Not required

**Response**:

```json
{
  "status": "ok",
  "timestamp": "2025-01-15T12:00:00.000Z",
  "uptime": 3600.5
}
```

---

### Host Monitoring

#### GET /api/host/status

**Description**: Get real-time host system metrics

**Authentication**: Required

**Response**:

```json
{
  "success": true,
  "data": {
    "cpu": {
      "usage": 25.5,
      "cores": 8,
      "model": "Intel Core i7-9700K",
      "speed": 3600
    },
    "memory": {
      "total": 17179869184,
      "used": 8589934592,
      "free": 8589934592,
      "usage": 50.0
    },
    "disk": {
      "total": 500107862016,
      "used": 250053931008,
      "free": 250053931008,
      "usage": 50.0
    },
    "network": {
      "interfaces": [
        {
          "name": "eth0",
          "bytesReceived": 1024000,
          "bytesSent": 512000,
          "speed": 1000
        }
      ]
    },
    "loadAverage": {
      "oneMinute": 0.5,
      "fiveMinutes": 0.6,
      "fifteenMinutes": 0.7
    },
    "uptime": 86400,
    "timestamp": "2025-01-15T12:00:00.000Z"
  },
  "responseTime": "150ms"
}
```

---

### Virtual Machines

#### GET /api/vms

**Description**: List all virtual machines

**Authentication**: Required

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "vm-1",
      "name": "ubuntu-server",
      "state": "running",
      "cpu": 4,
      "ram": 4096,
      "disk": 100,
      "ipAddress": "192.168.1.100"
    },
    {
      "id": "vm-2",
      "name": "debian-vm",
      "state": "stopped",
      "cpu": 2,
      "ram": 2048,
      "disk": 50,
      "ipAddress": null
    }
  ]
}
```

#### GET /api/vms/:id

**Description**: Get details of a specific VM

**Authentication**: Required

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "ubuntu-server",
    "name": "ubuntu-server",
    "state": "running",
    "cpu": 4,
    "ram": 4096,
    "disk": 100,
    "ipAddress": "192.168.1.100"
  }
}
```

#### POST /api/vms/:id/start

**Description**: Start a virtual machine

**Authentication**: Required (admin only)

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "message": "VM ubuntu-server started successfully"
}
```

#### POST /api/vms/:id/stop

**Description**: Stop a virtual machine (graceful shutdown)

**Authentication**: Required (admin only)

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "message": "VM ubuntu-server stopped successfully"
}
```

#### POST /api/vms/:id/reboot

**Description**: Reboot a virtual machine

**Authentication**: Required (admin only)

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "message": "VM ubuntu-server rebooted successfully"
}
```

#### POST /api/vms/:id/suspend

**Description**: Suspend a virtual machine

**Authentication**: Required (admin only)

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "message": "VM ubuntu-server suspended successfully"
}
```

#### POST /api/vms/:id/resume

**Description**: Resume a suspended virtual machine

**Authentication**: Required (admin only)

**Parameters**:

- `id` (path): VM name or ID

**Response**:

```json
{
  "success": true,
  "message": "VM ubuntu-server resumed successfully"
}
```

**VM States**:

- `running`: VM is currently running
- `stopped`: VM is shut down
- `paused`: VM is paused
- `suspended`: VM is suspended
- `unknown`: VM state could not be determined

---

### Alerts

#### GET /api/alerts

**Description**: Get all alerts (resolved and unresolved)

**Authentication**: Required

**Query Parameters**:

- `resolved` (optional): Set to `false` to exclude resolved alerts

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "cpu",
      "threshold": 80,
      "currentValue": 85.5,
      "triggeredAt": "2025-01-15T12:00:00.000Z",
      "resolvedAt": null,
      "isResolved": false
    }
  ],
  "count": 1
}
```

#### GET /api/alerts/unresolved

**Description**: Get only unresolved alerts

**Authentication**: Required

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "cpu",
      "threshold": 80,
      "currentValue": 85.5,
      "triggeredAt": "2025-01-15T12:00:00.000Z",
      "resolvedAt": null,
      "isResolved": false
    }
  ],
  "count": 1
}
```

#### POST /api/alerts/:id/resolve

**Description**: Manually resolve an alert

**Authentication**: Required

**Parameters**:

- `id` (path): Alert ID

**Response**:

```json
{
  "success": true,
  "message": "Alert uuid resolved successfully"
}
```

**Alert Types**:

- `cpu`: CPU usage threshold exceeded
- `ram`: RAM usage threshold exceeded
- `disk`: Disk usage threshold exceeded
- `network`: Network usage threshold exceeded (optional)

---

### Protected Routes (Testing)

#### GET /api/protected/profile

**Description**: Get current user profile (for testing authentication)

**Authentication**: Required

**Response**:

```json
{
  "success": true,
  "data": {
    "user": {
      "userId": "uuid",
      "username": "admin",
      "role": "admin"
    },
    "message": "This is a protected route"
  }
}
```

#### GET /api/protected/admin

**Description**: Admin-only route (for testing authorization)

**Authentication**: Required (admin only)

**Response**:

```json
{
  "success": true,
  "data": {
    "user": {
      "userId": "uuid",
      "username": "admin",
      "role": "admin"
    },
    "message": "This is an admin-only route"
  }
}
```

---

## WebSocket Events

The backend uses Socket.IO for real-time communication. All WebSocket connections require JWT authentication.

### Connection

```javascript
import io from "socket.io-client";

const socket = io("http://localhost:3000", {
  auth: {
    token: "your-jwt-access-token",
  },
  transports: ["websocket", "polling"],
});
```

### Events

#### host:metrics

**Description**: Real-time host metrics updates (broadcast every 5 seconds)

**Payload**:

```json
{
  "cpu": {
    "usage": 25.5,
    "cores": 8,
    "model": "Intel Core i7-9700K",
    "speed": 3600
  },
  "memory": {
    "total": 17179869184,
    "used": 8589934592,
    "free": 8589934592,
    "usage": 50.0
  },
  "disk": {
    "total": 500107862016,
    "used": 250053931008,
    "free": 250053931008,
    "usage": 50.0
  },
  "network": {
    "interfaces": [
      {
        "name": "eth0",
        "bytesReceived": 1024000,
        "bytesSent": 512000,
        "speed": 1000
      }
    ]
  },
  "loadAverage": {
    "oneMinute": 0.5,
    "fiveMinutes": 0.6,
    "fifteenMinutes": 0.7
  },
  "uptime": 86400,
  "timestamp": "2025-01-15T12:00:00.000Z"
}
```

**Usage**:

```javascript
socket.on("host:metrics", (metrics) => {
  console.log("Host metrics:", metrics);
  // Update UI with new metrics
});
```

#### vm:state-change

**Description**: Emitted when a VM state changes (start, stop, reboot, suspend, resume)

**Payload**:

```json
{
  "id": "ubuntu-server",
  "name": "ubuntu-server",
  "state": "running",
  "cpu": 4,
  "ram": 4096,
  "disk": 100,
  "ipAddress": "192.168.1.100",
  "timestamp": "2025-01-15T12:00:00.000Z"
}
```

**Usage**:

```javascript
socket.on("vm:state-change", (vm) => {
  console.log("VM state changed:", vm);
  // Update specific VM in UI
});
```

#### vm:list-update

**Description**: Full VM list update (broadcast every 10 seconds)

**Payload**:

```json
[
  {
    "id": "vm-1",
    "name": "ubuntu-server",
    "state": "running",
    "cpu": 4,
    "ram": 4096,
    "disk": 100,
    "ipAddress": "192.168.1.100"
  },
  {
    "id": "vm-2",
    "name": "debian-vm",
    "state": "stopped",
    "cpu": 2,
    "ram": 2048,
    "disk": 50,
    "ipAddress": null
  }
]
```

**Usage**:

```javascript
socket.on("vm:list-update", (vms) => {
  console.log("VM list updated:", vms);
  // Refresh entire VM list in UI
});
```

#### alert

**Description**: Emitted when an alert is triggered

**Payload**:

```json
{
  "id": "uuid",
  "type": "cpu",
  "threshold": 80,
  "currentValue": 85.5,
  "triggeredAt": "2025-01-15T12:00:00.000Z",
  "message": "CPU usage is 85.50%, exceeding threshold of 80%"
}
```

**Usage**:

```javascript
socket.on("alert", (alert) => {
  console.log("New alert:", alert);
  // Show alert notification in UI
});
```

### Connection Events

```javascript
socket.on("connect", () => {
  console.log("Connected to WebSocket server");
});

socket.on("disconnect", () => {
  console.log("Disconnected from WebSocket server");
});

socket.on("connect_error", (error) => {
  console.error("Connection error:", error);
});
```

---

## Database Schema

### Users Table

| Column        | Type                 | Description                |
| ------------- | -------------------- | -------------------------- |
| id            | UUID                 | Primary key                |
| username      | String (unique)      | Username                   |
| email         | String (unique)      | Email address              |
| password_hash | String               | Bcrypt hashed password     |
| role          | Enum (admin, viewer) | User role                  |
| created_at    | DateTime             | Account creation timestamp |

### Virtual Machines Table

| Column     | Type              | Description                                             |
| ---------- | ----------------- | ------------------------------------------------------- |
| id         | UUID              | Primary key                                             |
| name       | String (unique)   | VM name                                                 |
| state      | Enum              | VM state (running, stopped, paused, suspended, unknown) |
| cpu        | Integer           | Number of CPU cores                                     |
| ram        | Integer           | RAM in MB                                               |
| disk       | Integer           | Disk size in GB                                         |
| ip_address | String (nullable) | VM IP address                                           |
| created_at | DateTime          | Record creation timestamp                               |
| updated_at | DateTime          | Last update timestamp                                   |

### Alerts Table

| Column        | Type                | Description                          |
| ------------- | ------------------- | ------------------------------------ |
| id            | UUID                | Primary key                          |
| type          | Enum                | Alert type (cpu, ram, disk, network) |
| threshold     | Float               | Threshold value                      |
| current_value | Float               | Current metric value                 |
| triggered_at  | DateTime            | Alert trigger timestamp              |
| resolved_at   | DateTime (nullable) | Alert resolution timestamp           |
| is_resolved   | Boolean             | Resolution status                    |

### Logs Table

| Column    | Type              | Description                          |
| --------- | ----------------- | ------------------------------------ |
| id        | UUID              | Primary key                          |
| user_id   | UUID              | Foreign key to users                 |
| action    | String            | Action performed                     |
| target    | String (nullable) | Target of the action (e.g., VM name) |
| timestamp | DateTime          | Action timestamp                     |

---

## Configuration

### Environment Variables

Create a `.env` file in the backend root directory:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="postgresql://user:password@localhost:5432/kvm_hypervisor?schema=public"

# JWT
JWT_ACCESS_SECRET=your-access-secret-key-change-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# HTTPS (optional)
HTTPS_ENABLED=false
HTTPS_KEY_PATH=/path/to/key.pem
HTTPS_CERT_PATH=/path/to/cert.pem

# CORS
CORS_ORIGIN=*

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# Libvirt
LIBVIRT_URI=qemu:///system
VIRSH_PATH=virsh
LIBVIRT_TIMEOUT=30000

# Alerts
ALERT_EVALUATION_INTERVAL=30000
ALERT_CPU_THRESHOLD=80
ALERT_RAM_THRESHOLD=85
ALERT_DISK_THRESHOLD=90
ALERT_NETWORK_THRESHOLD=1000

# Real-time Updates
REALTIME_HOST_METRICS_INTERVAL=5000
REALTIME_VM_LIST_INTERVAL=10000

# Admin User (for seeding)
ADMIN_DEFAULT_PASSWORD=admin123
```

### Configuration Details

#### Server

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development, production)

#### Database

- `DATABASE_URL`: PostgreSQL connection string

#### JWT

- `JWT_ACCESS_SECRET`: Secret for access tokens (change in production!)
- `JWT_REFRESH_SECRET`: Secret for refresh tokens (change in production!)
- `JWT_ACCESS_EXPIRY`: Access token expiry (default: 15m)
- `JWT_REFRESH_EXPIRY`: Refresh token expiry (default: 7d)

#### HTTPS

- `HTTPS_ENABLED`: Enable HTTPS (default: false)
- `HTTPS_KEY_PATH`: Path to private key file
- `HTTPS_CERT_PATH`: Path to certificate file

#### CORS

- `CORS_ORIGIN`: Allowed CORS origin (default: \*)

#### Rate Limiting

- `RATE_LIMIT_WINDOW_MS`: Time window in milliseconds (default: 900000 = 15 minutes)
- `RATE_LIMIT_MAX`: Max requests per window (default: 100)

#### Libvirt

- `LIBVIRT_URI`: Libvirt connection URI (default: qemu:///system)
- `VIRSH_PATH`: Path to virsh command (default: virsh)
- `LIBVIRT_TIMEOUT`: Command timeout in milliseconds (default: 30000)

#### Alerts

- `ALERT_EVALUATION_INTERVAL`: Alert check interval in milliseconds (default: 30000)
- `ALERT_CPU_THRESHOLD`: CPU usage threshold percentage (default: 80)
- `ALERT_RAM_THRESHOLD`: RAM usage threshold percentage (default: 85)
- `ALERT_DISK_THRESHOLD`: Disk usage threshold percentage (default: 90)
- `ALERT_NETWORK_THRESHOLD`: Network threshold (optional, not fully implemented)

#### Real-time Updates

- `REALTIME_HOST_METRICS_INTERVAL`: Host metrics broadcast interval in milliseconds (default: 5000)
- `REALTIME_VM_LIST_INTERVAL`: VM list broadcast interval in milliseconds (default: 10000)

---

## Error Handling

### Error Response Format

All errors follow this format:

```json
{
  "error": {
    "message": "Error message",
    "stack": "Error stack trace (development only)"
  }
}
```

### HTTP Status Codes

- `200 OK`: Successful request
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Missing or invalid authentication token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

### Common Errors

#### Authentication Error

```json
{
  "error": {
    "message": "Authorization header missing or invalid"
  }
}
```

#### Permission Error

```json
{
  "error": {
    "message": "Insufficient permissions"
  }
}
```

#### VM Not Found

```json
{
  "error": {
    "message": "Failed to get VM: Domain not found"
  }
}
```

#### Libvirt Error

```json
{
  "error": {
    "message": "Failed to start VM: Domain is already running"
  }
}
```

---

## Examples

### Complete Client Example

```javascript
import axios from "axios";
import io from "socket.io-client";

const API_BASE_URL = "http://localhost:3000/api";
let accessToken = null;
let socket = null;

// Login
async function login(username, password) {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, {
    username,
    password,
  });

  accessToken = response.data.data.tokens.accessToken;

  // Connect WebSocket
  socket = io("http://localhost:3000", {
    auth: { token: accessToken },
    transports: ["websocket", "polling"],
  });

  // Set up event listeners
  setupWebSocketListeners();

  return response.data;
}

// Setup WebSocket listeners
function setupWebSocketListeners() {
  socket.on("host:metrics", (metrics) => {
    console.log("Host metrics:", metrics);
    updateHostMetricsUI(metrics);
  });

  socket.on("vm:state-change", (vm) => {
    console.log("VM state changed:", vm);
    updateVMInUI(vm);
  });

  socket.on("vm:list-update", (vms) => {
    console.log("VM list updated:", vms);
    updateVMListUI(vms);
  });

  socket.on("alert", (alert) => {
    console.log("New alert:", alert);
    showAlertNotification(alert);
  });
}

// Get host metrics
async function getHostMetrics() {
  const response = await axios.get(`${API_BASE_URL}/host/status`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return response.data.data;
}

// List VMs
async function listVMs() {
  const response = await axios.get(`${API_BASE_URL}/vms`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return response.data.data;
}

// Start VM
async function startVM(vmId) {
  const response = await axios.post(
    `${API_BASE_URL}/vms/${vmId}/start`,
    {},
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return response.data;
}

// Get alerts
async function getAlerts() {
  const response = await axios.get(`${API_BASE_URL}/alerts`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return response.data.data;
}

// Usage
(async () => {
  // Login
  await login("admin", "admin123");

  // Get initial data
  const metrics = await getHostMetrics();
  const vms = await listVMs();
  const alerts = await getAlerts();

  // Start a VM
  await startVM("ubuntu-server");

  // Real-time updates are handled via WebSocket
})();
```

### cURL Examples

#### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

#### Get Host Metrics

```bash
curl -X GET http://localhost:3000/api/host/status \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### List VMs

```bash
curl -X GET http://localhost:3000/api/vms \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### Start VM

```bash
curl -X POST http://localhost:3000/api/vms/ubuntu-server/start \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### Get Alerts

```bash
curl -X GET http://localhost:3000/api/alerts \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Security Considerations

1. **JWT Tokens**: Always use HTTPS in production to protect tokens
2. **Secrets**: Change default JWT secrets in production
3. **Rate Limiting**: Configured to prevent abuse
4. **CORS**: Configure appropriate origins for production
5. **Authentication**: All protected routes require valid JWT tokens
6. **Authorization**: Admin-only operations are protected
7. **Input Validation**: All inputs are validated
8. **Error Messages**: Sensitive information is not exposed in errors

---

## Troubleshooting

### Connection Issues

**Problem**: Cannot connect to WebSocket
**Solution**:

- Verify JWT token is valid
- Check CORS configuration
- Ensure server is running

**Problem**: VM operations fail
**Solution**:

- Verify libvirt is installed and running
- Check user permissions (may need to run as root or in libvirt group)
- Verify VM name is correct

### Performance Issues

**Problem**: Slow response times
**Solution**:

- Check database connection
- Verify libvirt connection
- Monitor system resources
- Adjust real-time update intervals

---

## Support

For issues and questions, please refer to the project repository or contact the development team.

---

**Last Updated**: January 2025
**Version**: 1.0.0
