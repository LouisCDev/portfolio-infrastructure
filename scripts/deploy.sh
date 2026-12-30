#!/usr/bin/env bash
# Publish a static site to S3 and refresh CloudFront. Pass --dryrun to preview the upload.
set -euo pipefail
: "${SITE_DIR:?path to the site files}" "${BUCKET:?S3 bucket name}" "${DISTRIBUTION_ID:?CloudFront distribution ID}"

aws s3 sync "$SITE_DIR" "s3://$BUCKET" \
  --exclude ".git/*" --exclude ".github/*" --exclude ".gitignore" --exclude "README.md" \
  --exclude "node_modules/*" --exclude ".env*" "$@"

if [[ " $* " != *" --dryrun "* ]]; then
  MSYS_NO_PATHCONV=1 aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" --paths '/*' >/dev/null
  echo "Deployed. CloudFront invalidation started."
fi
