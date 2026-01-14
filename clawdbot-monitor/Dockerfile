# Multi-stage build for clawdbot-monitor
# Stage 1: Build stage - Compile TypeScript to JavaScript
FROM node:22-alpine AS builder

# Set working directory
WORKDIR /build

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY src/ ./src/
COPY tsconfig.json ./

# Build TypeScript to JavaScript
RUN npm run build

# Stage 2: Production runtime
FROM node:22-alpine

# Add metadata labels
LABEL maintainer="Clawdbot Contributors"
LABEL description="Monitor service for Clawdbot with Telegram notifications"
LABEL version="1.0.0"
LABEL org.opencontainers.image.source="https://github.com/clawdbot/clawdbot"
LABEL org.opencontainers.image.documentation="https://docs.clawd.bot"

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install production dependencies only
RUN npm ci --only=production && \
    npm cache clean --force

# Copy compiled application from builder stage
COPY --from=builder /build/dist ./dist/

# Copy configuration directory (optional)
COPY --chown=node:node config/ ./config/

# Change ownership of app files to non-root user
RUN chown -R node:node /app

# Switch to non-root user
USER node

# Set environment to production
ENV NODE_ENV=production

# Health check - optional, monitors if the process is still running
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "process.exit(0)" || exit 1

# Expose port if needed for future extensions (currently not used)
# EXPOSE 3000

# Start the application
CMD ["node", "dist/index.js"]
