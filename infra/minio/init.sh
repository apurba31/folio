#!/usr/bin/env sh
# =============================================================================
# Folio — MinIO Bootstrap Script
# =============================================================================
# Purpose: One-time initialisation of MinIO after a fresh container start.
#          Creates the folio-covers bucket, sets public read access, and
#          configures a lifecycle rule to clean up incomplete multipart uploads.
#
# Usage:
#   Direct:    sh infra/minio/init.sh
#   Via Make:  make minio-init
#
# Prerequisites:
#   - MinIO container must be running (docker compose up -d minio)
#   - MINIO_ROOT_USER and MINIO_ROOT_PASSWORD must be set in the environment
#     (sourced from .env by the Makefile, or exported manually)
#   - curl must be available (used for health check polling)
#
# This script is idempotent — safe to run multiple times.
# =============================================================================

set -eu
# -e: exit immediately if any command returns a non-zero exit code.
# -u: treat unset variables as errors (catches missing env vars early).

# =============================================================================
# Configuration
# =============================================================================
MINIO_ENDPOINT="${MINIO_ENDPOINT:-http://localhost:9000}"
MINIO_ROOT_USER="${MINIO_ROOT_USER:?MINIO_ROOT_USER must be set}"
MINIO_ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:?MINIO_ROOT_PASSWORD must be set}"
BUCKET_NAME="${MINIO_BUCKET_NAME:-folio-covers}"
MC_ALIAS="folio"

# How long to wait for MinIO to become healthy before giving up (seconds).
HEALTH_TIMEOUT=120
HEALTH_INTERVAL=3

# =============================================================================
# Helpers
# =============================================================================
log()  { printf '\033[0;32m[init.sh]\033[0m %s\n' "$*"; }
warn() { printf '\033[0;33m[init.sh] WARN:\033[0m %s\n' "$*"; }
die()  { printf '\033[0;31m[init.sh] ERROR:\033[0m %s\n' "$*" >&2; exit 1; }

# =============================================================================
# Step 1: Wait for MinIO to be healthy
# =============================================================================
log "Waiting for MinIO at ${MINIO_ENDPOINT} to become healthy..."

elapsed=0
until curl -sf "${MINIO_ENDPOINT}/minio/health/live" > /dev/null 2>&1; do
    if [ "$elapsed" -ge "$HEALTH_TIMEOUT" ]; then
        die "MinIO did not become healthy within ${HEALTH_TIMEOUT}s. Is the container running?"
    fi
    printf '.'
    sleep "$HEALTH_INTERVAL"
    elapsed=$((elapsed + HEALTH_INTERVAL))
done
printf '\n'
log "MinIO is healthy."

# =============================================================================
# Step 2: Install mc (MinIO Client) if not present
# =============================================================================
# mc is the official MinIO CLI tool. We download it on-demand so this script
# works in any environment without requiring mc to be pre-installed.
# We use the 'linux-amd64' binary; adjust if running on ARM (linux-arm64).
MC_BIN="/tmp/mc"

if ! command -v mc > /dev/null 2>&1 && [ ! -f "$MC_BIN" ]; then
    log "mc not found. Downloading MinIO client..."

    # Detect architecture for the correct binary.
    ARCH="$(uname -m)"
    case "$ARCH" in
        x86_64)  MC_ARCH="linux-amd64" ;;
        aarch64) MC_ARCH="linux-arm64" ;;
        arm64)   MC_ARCH="linux-arm64" ;;
        *)       die "Unsupported architecture: $ARCH. Install mc manually from https://min.io/docs/minio/linux/reference/minio-mc.html" ;;
    esac

    curl -fsSL "https://dl.min.io/client/mc/release/${MC_ARCH}/mc" -o "$MC_BIN"
    chmod +x "$MC_BIN"
    log "mc downloaded to ${MC_BIN}"
else
    log "mc is already available."
fi

# Resolve the mc command: prefer the system-installed version, fall back to /tmp/mc.
MC_CMD="$(command -v mc 2>/dev/null || echo "$MC_BIN")"

# =============================================================================
# Step 3: Configure mc alias
# =============================================================================
# An alias is a named connection profile in mc. We create one called "folio"
# pointing at our local MinIO instance with the root credentials.
# Using root credentials here is acceptable for local dev bootstrapping.
# In production, create a dedicated service account with least-privilege access.
log "Configuring mc alias '${MC_ALIAS}' → ${MINIO_ENDPOINT}"

"$MC_CMD" alias set "$MC_ALIAS" "$MINIO_ENDPOINT" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" \
    --api S3v4
# --api S3v4: use AWS Signature Version 4 (the current standard).
# MinIO supports both v2 and v4; v4 is required for presigned URL compatibility
# with the AWS SDK v2 that the Spring Boot backend uses.

# =============================================================================
# Step 4: Create the folio-covers bucket
# =============================================================================
log "Creating bucket '${BUCKET_NAME}'..."

if "$MC_CMD" ls "${MC_ALIAS}/${BUCKET_NAME}" > /dev/null 2>&1; then
    warn "Bucket '${BUCKET_NAME}' already exists. Skipping creation."
else
    "$MC_CMD" mb "${MC_ALIAS}/${BUCKET_NAME}"
    log "Bucket '${BUCKET_NAME}' created."
fi

# =============================================================================
# Step 5: Set public read (anonymous download) policy
# =============================================================================
# Book cover images are public content — any visitor to the Folio catalog
# should be able to view them without authentication.
#
# `mc anonymous set download` applies a bucket policy that allows:
#   s3:GetObject on arn:aws:s3:::folio-covers/*
# for the anonymous (unauthenticated) principal.
#
# This means:
#   - GET requests to http://minio:9000/folio-covers/<key> work without auth
#   - Presigned URLs generated by the backend also work (they include auth,
#     but the public policy means even non-presigned URLs work for cover images)
#   - PUT/DELETE still require authentication — only the backend can upload
#
# In production, you would put CloudFront or a CDN in front of MinIO and
# restrict direct MinIO access to the backend VPC only.
log "Setting public read policy on bucket '${BUCKET_NAME}'..."
"$MC_CMD" anonymous set download "${MC_ALIAS}/${BUCKET_NAME}"
log "Public read policy applied."

# =============================================================================
# Step 5b: Upload seed cover images (dummy JPEGs — keys match Flyway V3 seed data)
# =============================================================================
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
SEED_ROOT="${SCRIPT_DIR}/seed-covers"
if [ -d "${SEED_ROOT}/covers" ]; then
    log "Mirroring seed covers from ${SEED_ROOT} → ${BUCKET_NAME}..."
    "$MC_CMD" mirror --overwrite "${SEED_ROOT}/" "${MC_ALIAS}/${BUCKET_NAME}/"
    log "Seed covers uploaded."
else
    warn "No ${SEED_ROOT}/covers — run: python3 infra/minio/prepare_seed_covers.py"
fi

# =============================================================================
# Step 6: Configure lifecycle rule — clean up incomplete multipart uploads
# =============================================================================
# When a multipart upload is initiated but never completed (e.g. the client
# crashed mid-upload), MinIO retains the uploaded parts indefinitely, wasting
# storage. This lifecycle rule automatically deletes incomplete multipart
# uploads after 1 day.
#
# This is a best-practice for any S3-compatible bucket that accepts uploads.
log "Configuring lifecycle rule: delete incomplete multipart uploads after 1 day..."

# Write the lifecycle policy as a JSON file (mc ilm import expects JSON).
LIFECYCLE_JSON="/tmp/folio-lifecycle.json"
cat > "$LIFECYCLE_JSON" << 'EOF'
{
  "Rules": [
    {
      "ID": "cleanup-incomplete-multipart",
      "Status": "Enabled",
      "Filter": {
        "Prefix": ""
      },
      "AbortIncompleteMultipartUpload": {
        "DaysAfterInitiation": 1
      }
    }
  ]
}
EOF

"$MC_CMD" ilm import "${MC_ALIAS}/${BUCKET_NAME}" < "$LIFECYCLE_JSON"
rm -f "$LIFECYCLE_JSON"
log "Lifecycle rule applied."

# =============================================================================
# Step 7: Verify setup
# =============================================================================
log "Verifying bucket configuration..."
"$MC_CMD" ls "${MC_ALIAS}/"
"$MC_CMD" anonymous info "${MC_ALIAS}/${BUCKET_NAME}"

# =============================================================================
# Done
# =============================================================================
log ""
log "MinIO initialisation complete."
log "  Bucket:       ${BUCKET_NAME}"
log "  S3 API:       ${MINIO_ENDPOINT}"
log "  Console UI:   ${MINIO_ENDPOINT%:9000}:9001"
log "  Access:       Public read (GET), authenticated write (PUT/DELETE)"
log ""
log "Next step: Start the backend and it will connect to MinIO automatically."
log "  cd folio && ./mvnw spring-boot:run"
