#!/bin/bash
set -e

# Configuration
NETBIRD_DOMAIN="vpn.right-api.com"
NETBIRD_IP="168.231.86.244"
NETBIRD_HTTP_PROTOCOL="https"
NETBIRD_PORT=443
NETBIRD_RELAY_PROTO="rels"

# Secrets Generation
SED_STRIP_PADDING='s/=//g'
TURN_USER="self"
TURN_PASSWORD=$(openssl rand -base64 32 | sed "$SED_STRIP_PADDING")
NETBIRD_RELAY_AUTH_SECRET=$(openssl rand -base64 32 | sed "$SED_STRIP_PADDING")
DATASTORE_ENCRYPTION_KEY=$(openssl rand -base64 32) # Keep padding

# Ports
TURN_MIN_PORT=49152
TURN_MAX_PORT=65535

echo "Generating configuration for $NETBIRD_DOMAIN..."

# 1. dashboard.env
cat <<EOF > dashboard.env
NETBIRD_MGMT_API_ENDPOINT=$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN
NETBIRD_MGMT_GRPC_API_ENDPOINT=$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN
AUTH_AUDIENCE=netbird-dashboard
AUTH_CLIENT_ID=netbird-dashboard
AUTH_CLIENT_SECRET=
AUTH_AUTHORITY=$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN/oauth2
USE_AUTH0=false
AUTH_SUPPORTED_SCOPES=openid profile email offline_access
AUTH_REDIRECT_URI=/nb-auth
AUTH_SILENT_REDIRECT_URI=/nb-silent-auth
NGINX_SSL_PORT=443
LETSENCRYPT_DOMAIN=none
EOF

# 2. relay.env
cat <<EOF > relay.env
NB_LOG_LEVEL=info
NB_LISTEN_ADDRESS=:80
NB_EXPOSED_ADDRESS=$NETBIRD_RELAY_PROTO://$NETBIRD_DOMAIN:$NETBIRD_PORT
NB_AUTH_SECRET=$NETBIRD_RELAY_AUTH_SECRET
EOF

# 3. management.json
cat <<EOF > management.json
{
    "Stuns": [
        {
            "Proto": "udp",
            "URI": "stun:$NETBIRD_DOMAIN:3478"
        }
    ],
    "Relay": {
        "Addresses": ["$NETBIRD_RELAY_PROTO://$NETBIRD_DOMAIN:$NETBIRD_PORT"],
        "CredentialsTTL": "24h",
        "Secret": "$NETBIRD_RELAY_AUTH_SECRET"
    },
    "Signal": {
        "Proto": "$NETBIRD_HTTP_PROTOCOL",
        "URI": "$NETBIRD_DOMAIN:$NETBIRD_PORT"
    },
    "Datadir": "/var/lib/netbird",
    "DataStoreEncryptionKey": "$DATASTORE_ENCRYPTION_KEY",
    "EmbeddedIdP": {
        "Enabled": true,
        "Issuer": "$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN/oauth2",
        "DashboardRedirectURIs": [
            "$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN/nb-auth",
            "$NETBIRD_HTTP_PROTOCOL://$NETBIRD_DOMAIN/nb-silent-auth"
        ]
    }
}
EOF

# 4. turnserver.conf
cat <<EOF > turnserver.conf
listening-port=3478
external-ip=$NETBIRD_IP
tls-listening-port=5349
min-port=$TURN_MIN_PORT
max-port=$TURN_MAX_PORT
fingerprint
lt-cred-mech
user=$TURN_USER:$TURN_PASSWORD
realm=wiretrustee.com
log-file=stdout
no-software-attribute
pidfile="/var/tmp/turnserver.pid"
no-cli
EOF

# 5. docker-compose.yml (Traefik Version - DIRECT PORT EXPOSURE FALLBACK)
cat <<'EOF' > docker-compose.yml
version: "3"
services:
  # UI dashboard
  dashboard:
    image: netbirdio/dashboard:latest
    container_name: netbird-dashboard
    restart: unless-stopped
    networks:
      - traefik
    env_file:
      - ./dashboard.env
    labels:
      - "traefik.enable=true"
      # Exclude API/Signal/Mgmt paths from Dashboard router
      - "traefik.http.routers.netbird-dashboard.rule=Host(`vpn.right-api.com`) && !PathPrefix(`/api`) && !PathPrefix(`/ws-proxy`) && !PathPrefix(`/signalexchange.SignalExchange/`) && !PathPrefix(`/management.ManagementService/`) && !PathPrefix(`/oauth2`)"
      - "traefik.http.routers.netbird-dashboard.entrypoints=websecure"
      - "traefik.http.routers.netbird-dashboard.tls.certresolver=mytlschallenge"
      - "traefik.http.services.netbird-dashboard.loadbalancer.server.port=80"

  # Signal
  signal:
    image: netbirdio/signal:latest
    container_name: netbird-signal
    restart: unless-stopped
    networks:
      - traefik
    ports:
      - "10000:80" # Fallback port for Signal
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.netbird-signal-http.rule=Host(`vpn.right-api.com`) && PathPrefix(`/ws-proxy/signal`)"
      - "traefik.http.routers.netbird-signal-http.entrypoints=websecure"
      - "traefik.http.routers.netbird-signal-http.tls.certresolver=mytlschallenge"
      - "traefik.http.services.netbird-signal.loadbalancer.server.port=80"
      - "traefik.http.routers.netbird-signal-grpc.rule=Host(`vpn.right-api.com`) && Header(`Content-Type`, `application/grpc`) && PathPrefix(`/signalexchange.SignalExchange/`)"
      - "traefik.http.routers.netbird-signal-grpc.entrypoints=websecure"
      - "traefik.http.routers.netbird-signal-grpc.tls.certresolver=mytlschallenge"
      - "traefik.http.routers.netbird-signal-grpc.service=netbird-signal-grpc"
      - "traefik.http.services.netbird-signal-grpc.loadbalancer.server.port=80"
      - "traefik.http.services.netbird-signal-grpc.loadbalancer.server.scheme=h2c"

  # Relay
  relay:
    image: netbirdio/relay:latest
    container_name: netbird-relay
    restart: unless-stopped
    networks:
      - traefik
    env_file:
      - ./relay.env
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.netbird-relay.rule=Host(`vpn.right-api.com`) && PathPrefix(`/relay`)"
      - "traefik.http.routers.netbird-relay.entrypoints=websecure"
      - "traefik.http.routers.netbird-relay.tls.certresolver=mytlschallenge"
      - "traefik.http.services.netbird-relay.loadbalancer.server.port=80"

  # Management
  management:
    image: netbirdio/management:latest
    container_name: netbird-management
    restart: unless-stopped
    networks:
      - traefik
    ports:
      - "33073:80" # Fallback port for Management
    volumes:
      - netbird_management:/var/lib/netbird
      - ./management.json:/etc/netbird/management.json
    command: [
      "--port", "80",
      "--log-file", "console",
      "--log-level", "info",
      "--disable-anonymous-metrics=false",
      "--single-account-mode-domain=netbird.selfhosted",
      "--dns-domain=netbird.selfhosted",
      "--idp-sign-key-refresh-enabled",
    ]
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.netbird-mgmt-http.rule=Host(`vpn.right-api.com`) && (PathPrefix(`/api`) || PathPrefix(`/ws-proxy/management`) || PathPrefix(`/oauth2`))"
      - "traefik.http.routers.netbird-mgmt-http.entrypoints=websecure"
      - "traefik.http.routers.netbird-mgmt-http.tls.certresolver=mytlschallenge"
      - "traefik.http.services.netbird-management.loadbalancer.server.port=80"
      - "traefik.http.routers.netbird-mgmt-grpc.rule=Host(`vpn.right-api.com`) && Header(`Content-Type`, `application/grpc`) && PathPrefix(`/management.ManagementService/`)"
      - "traefik.http.routers.netbird-mgmt-grpc.entrypoints=websecure"
      - "traefik.http.routers.netbird-mgmt-grpc.tls.certresolver=mytlschallenge"
      - "traefik.http.services.netbird-management.loadbalancer.server.scheme=h2c"

  # Coturn
  coturn:
    image: coturn/coturn
    container_name: netbird-coturn
    restart: unless-stopped
    volumes:
      - ./turnserver.conf:/etc/turnserver.conf:ro
    network_mode: host
    command:
      - -c /etc/turnserver.conf

volumes:
  netbird_management:

networks:
  traefik:
    external: true
EOF

echo "Configuration generated in data/netbird/"
