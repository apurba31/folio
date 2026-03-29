# =============================================================================
# Folio Frontend — Multi-stage Docker Build
# =============================================================================
# Stage 1: Build the Vite production bundle
# Stage 2: Serve static files via Nginx
#
# IMPORTANT: VITE_GOOGLE_CLIENT_ID must be passed as a build arg because Vite
# embeds environment variables into the JS bundle at build time. There is no
# way to inject them at container startup — the values are baked into the
# compiled JavaScript during `npm run build`.
#
# Build:  docker build --build-arg VITE_GOOGLE_CLIENT_ID=xxx -t folio-frontend .
# Run:    docker run -p 80:80 folio-frontend
# =============================================================================

# ---------------------------------------------------------------------------
# Stage 1: build
# ---------------------------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies in a cached layer (only re-runs when lockfile changes).
COPY package.json package-lock.json ./
RUN npm ci --prefer-offline

# Copy the rest of the source code.
COPY . .

# Vite reads VITE_* env vars at build time and inlines them into the bundle.
# These ARGs are the mechanism for passing secrets/config into the build step.
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_API_BASE_URL=/api
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2: runtime
# ---------------------------------------------------------------------------
FROM nginx:1.25-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY infra/nginx/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
