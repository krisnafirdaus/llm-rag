# Stage 1: Build
FROM node:18-alpine AS builder

WORKDIR /usr/src/app

# Only copy package.json and lockfile first to leverage Docker cache
COPY package*.json ./
RUN npm ci

# Copy the rest of the source code
COPY . .

# Compile TypeScript
RUN npm run build

# Stage 2: Production Run
FROM node:18-alpine AS runner

WORKDIR /usr/src/app

# Set environment to production
ENV NODE_ENV=production

# Copy only the compiled output and relevant files
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Expose port
EXPOSE 3000

# Start the application
CMD ["node", "dist/index.js"]
