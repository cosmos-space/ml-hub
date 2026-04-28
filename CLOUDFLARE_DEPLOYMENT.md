# Cloudflare Tunnel Deployment Guide

This guide shows how to expose your Machine Learning Hub to the internet using Cloudflare's free tunnel service.

## Prerequisites
- Cloudflare account (free tier)
- Your domain pointed to Cloudflare nameservers
- Wrangler CLI (included in this project)

## Setup Steps

### 1. Create a Tunnel
```bash
npx wrangler tunnel create ml-hub-tunnel
```
This will open a browser for OAuth authentication. The tunnel ID is: `969a8da9-d08c-417d-82e6-14633fcda4f8`

### 2. Configure the Tunnel
The `wrangler.toml` file is already created with your tunnel ID:

```toml
name = "machine-learning-hub"
compatibility_date = "2024-04-01"

[[tunnel]]
name = "ml-hub-tunnel"
id = "969a8da9-d08c-417d-82e6-14633fcda4f8"

[[tunnel.ingress]]
hostname = "your-domain.com"
service = "http://localhost:3000"

[[tunnel.ingress]]
service = "http_status:404"
```

### 3. Create DNS Record
```bash
npm run setup:dns your-domain.com
```
Replace `your-domain.com` with your actual domain.

### 5. Run the Tunnel
```bash
# Start your app first
npm run dev

# Then start the tunnel in another terminal
npm run tunnel:dev
```

## Environment Variables
Create a `.env.production` file:
```env
NODE_ENV=production
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secret-key
```

## Deployment Commands

### Development with Tunnel
```bash
# Terminal 1: Start the app
npm run dev

# Terminal 2: Start tunnel
npm run tunnel:dev
```

### Production with Tunnel
```bash
# Terminal 1: Build and start
npm run build
npm start

# Terminal 2: Start tunnel
npm run tunnel:prod
```

## Benefits of Cloudflare Tunnel
- **Free**: No cost for basic tunneling
- **SSL**: Automatic HTTPS
- **Performance**: CDN acceleration
- **Security**: DDoS protection
- **Privacy**: No need to open ports on your machine

## Troubleshooting

### Tunnel Not Starting
- Check if tunnel credentials file exists
- Verify your domain is using Cloudflare DNS
- Ensure port 3000 is available locally

### DNS Issues
- Verify domain nameservers point to Cloudflare
- Check DNS propagation (can take up to 24 hours)

### SSL Issues
- SSL is handled automatically by Cloudflare
- Make sure SSL/TLS mode is "Full" in Cloudflare dashboard

## Next Steps
1. Get your own domain name
2. Point it to Cloudflare nameservers
3. Follow the setup steps above
4. Your app will be accessible at `https://your-domain.com`

## Package Scripts Added
- `npm run tunnel:dev` - Run tunnel for development
- `npm run tunnel:prod` - Run tunnel for production
- `npm run setup:tunnel` - Initial tunnel setup
