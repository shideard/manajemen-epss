#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

ENV_FILE="${BACKUP_ENV_FILE:-/etc/epss/db-backup.env}"
if [[ ! -r "$ENV_FILE" ]]; then
  echo "Backup config not readable: $ENV_FILE" >&2
  exit 1
fi
# Administrator-managed secret file; keep it owned by root and mode 0640.
# shellcheck source=/dev/null
source "$ENV_FILE"

: "${PGHOST:?Set PGHOST in the backup environment file}"
: "${PGDATABASE:?Set PGDATABASE in the backup environment file}"
: "${PGUSER:?Set PGUSER in the backup environment file}"
: "${PGPASSWORD:?Set PGPASSWORD in the backup environment file}"
: "${BACKUP_S3_BUCKET:?Set BACKUP_S3_BUCKET in the backup environment file}"
: "${AGE_RECIPIENT:?Set AGE_RECIPIENT to the offline age public key}"
: "${AWS_ACCESS_KEY_ID:?Set AWS_ACCESS_KEY_ID in the backup environment file}"
: "${AWS_SECRET_ACCESS_KEY:?Set AWS_SECRET_ACCESS_KEY in the backup environment file}"

BACKUP_S3_PREFIX="${BACKUP_S3_PREFIX:-epss/postgresql}"
BACKUP_S3_ENDPOINT="${BACKUP_S3_ENDPOINT:-}"
BACKUP_REGION="${BACKUP_REGION:-us-east-1}"
BACKUP_TMP_DIR="${BACKUP_TMP_DIR:-/var/tmp}"
LOCK_FILE="${BACKUP_LOCK_FILE:-/run/lock/epss-db-backup.lock}"

for command in pg_dump age aws sha256sum flock; do
  command -v "$command" >/dev/null || { echo "Required command not found: $command" >&2; exit 1; }
done

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "A database backup is already running." >&2
  exit 1
fi

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
hostname="$(hostname -s | tr -cd '[:alnum:]._-')"
filename="epss-${hostname}-${timestamp}.dump.age"
tmp_file="$(mktemp "${BACKUP_TMP_DIR%/}/${filename}.XXXXXX")"
trap 'rm -f -- "$tmp_file"' EXIT

pg_dump --format=custom --no-owner --no-acl \
  | age --encrypt --recipient "$AGE_RECIPIENT" --output "$tmp_file"

object_key="${BACKUP_S3_PREFIX%/}/${filename}"
aws_args=(--region "$BACKUP_REGION")
if [[ -n "$BACKUP_S3_ENDPOINT" ]]; then
  aws_args+=(--endpoint-url "$BACKUP_S3_ENDPOINT")
fi

aws s3 cp "$tmp_file" "s3://${BACKUP_S3_BUCKET}/${object_key}" \
  "${aws_args[@]}" --only-show-errors
local_size="$(wc -c < "$tmp_file" | tr -d ' ')"
remote_size="$(aws s3api head-object --bucket "$BACKUP_S3_BUCKET" --key "$object_key" \
  "${aws_args[@]}" --query ContentLength --output text)"
if [[ "$local_size" != "$remote_size" ]]; then
  echo "Uploaded backup size mismatch (local=$local_size remote=$remote_size)." >&2
  exit 1
fi

printf 'Backup uploaded and verified: s3://%s/%s (%s bytes, sha256 %s)\n' \
  "$BACKUP_S3_BUCKET" "$object_key" "$local_size" \
  "$(sha256sum "$tmp_file" | awk '{print $1}')"
