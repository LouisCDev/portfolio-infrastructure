# Portfolio infrastructure

The AWS delivery platform behind [louisl.dev](https://louisl.dev): a private S3 origin served
through CloudFront with Origin Access Control, AWS WAF and an edge function for clean URLs.

![Secure static delivery](docs/cover.png)

## Problem

A public S3 website endpoint serves plain HTTP and lets visitors bypass the CDN and firewall.
This setup keeps the bucket private, so every request goes through CloudFront.

## Features

- Private origin with a bucket policy scoped to one distribution
- HTTPS only, with an ACM certificate on a custom domain
- Clean URLs and permanent redirects at the edge
- Custom 404 page
- One-command deployment with cache invalidation

## Stack

S3, CloudFront, CloudFront Functions, AWS WAF, Route 53, ACM, IAM, GitHub Actions, AWS CLI, Bash, Node.js test runner.

## CI/CD

This repository runs the tests and lints the deploy script on every push. The site itself deploys
from a private repository: GitHub Actions signs in to AWS with OIDC (no stored keys), using a role
limited to the `main` branch, uploading to one bucket and invalidating one distribution. Only
files whose content changed are uploaded.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the diagram, decisions and rollback.

## Setup

You need the AWS CLI, Node.js 20 or later, and an existing bucket and distribution. This
repository does not create them yet.

1. Attach `cloudfront/url-rewrite.js` to the distribution as a viewer-request function.
2. Create an Origin Access Control and apply `policies/bucket-policy.example.json` with your values.
3. Copy `.env.example` to `.env` and fill it in.

## Usage

```bash
node --test                               # test the edge function
set -a; source .env; set +a
./scripts/deploy.sh --dryrun              # preview
./scripts/deploy.sh                       # publish and invalidate
```

## Next steps

- Publish the deployment workflow as a reusable template
- Terraform for the existing resources
- Security response headers

The site's visual design is a third-party template, so the page source is not included here.
