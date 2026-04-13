#!/bin/bash
# Generate RS256 key pair for JWT signing

KEYS_DIR="$(dirname "$0")/../packages/api/keys"
mkdir -p "$KEYS_DIR"

if [ -f "$KEYS_DIR/private.pem" ]; then
  echo "Keys already exist. Skipping generation."
  exit 0
fi

echo "Generating RS256 key pair..."
openssl genrsa -out "$KEYS_DIR/private.pem" 2048 2>/dev/null
openssl rsa -in "$KEYS_DIR/private.pem" -pubout -out "$KEYS_DIR/public.pem" 2>/dev/null

echo "Keys generated at $KEYS_DIR"
