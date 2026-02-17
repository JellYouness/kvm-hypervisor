# Development Guide

## Running on Windows (Development)

**Important**: This application is designed to run on a **Linux system with KVM/libvirt installed**. However, you can develop and test the backend API on Windows with some limitations.

### Limitations on Windows

- ❌ **VM operations will not work** - `virsh` commands require Linux
- ✅ **Host metrics will work** - Uses Node.js `systeminformation` library
- ✅ **Authentication will work** - Full JWT implementation
- ✅ **Alerts will work** - Based on host metrics
- ✅ **WebSocket will work** - Real-time updates for metrics
- ⚠️ **VM list will return empty** - No VMs can be listed/managed

### Configuration

To suppress warnings about virsh not being available, add to your `.env` file:

```env
LIBVIRT_ENABLED=false
```

This will:
- Disable VM-related operations
- Suppress virsh error messages
- Allow the API to run for testing other features (auth, host metrics, alerts)

### What Works on Windows

1. **Authentication API** - Full login/refresh token flow
2. **Host Monitoring** - CPU, RAM, Disk, Network metrics
3. **Alerts System** - Based on host metrics thresholds
4. **WebSocket Updates** - Real-time host metrics
5. **Database Operations** - All Prisma operations

### What Doesn't Work on Windows

1. **VM List** - Returns empty array (virsh not available)
2. **VM Operations** - Start/Stop/Reboot/Suspend/Resume (all fail)
3. **VM Details** - Cannot fetch VM information

### Recommended Development Setup

#### Option 1: Linux VM (Recommended)
- Use WSL2 (Windows Subsystem for Linux) with KVM support
- Or use a Linux VM with VirtualBox/VMware
- Install libvirt and KVM on the Linux system
- Run the backend on Linux

#### Option 2: Remote Development
- Develop on Windows
- Connect to a remote Linux server with KVM
- Set `LIBVIRT_URI` to point to remote server (requires SSH setup)

#### Option 3: Docker (Future)
- Run backend in Docker container
- Requires Docker Desktop with WSL2 backend
- Still needs libvirt/KVM support

### Testing Without VMs

You can test the mobile app and most backend features on Windows:

1. **Set `LIBVIRT_ENABLED=false`** in `.env`
2. **Start the backend** - It will run without VM operations
3. **Test authentication** - Login/logout works
4. **Test host metrics** - Dashboard will show real metrics
5. **Test alerts** - Alerts based on host metrics will work
6. **Test mobile app** - All screens except VM list/details will work

### Error Messages

When virsh is not available, you'll see:
- Initial warning: "virsh is not available on this system..."
- VM list operations return empty arrays
- VM operations return appropriate error messages

These are expected on Windows and won't crash the application.

---

## Production Deployment

**For production, you MUST deploy on a Linux system with:**
- KVM/libvirt installed
- `virsh` command available
- Proper permissions for libvirt operations
- PostgreSQL database

See `README.md` for production deployment instructions.

