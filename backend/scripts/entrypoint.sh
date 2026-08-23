#!/bin/sh
set -eu

python scripts/schema_sync.py
exec "$@"
