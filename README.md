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
- Infrastructure as code with Terraform, adopted from live resources by import with no rebuild
- Security response headers: a managed policy for nosniff, frame and referrer policy, plus a viewer-response
  CloudFront Function that adds a Content Security Policy, Permissions-Policy, HSTS with subdomains and COOP
- Monthly AWS budget with email alerts
- One-command deployment with cache invalidation

## Stack

Terraform, S3, CloudFront, CloudFront Functions, AWS WAF, Route 53, ACM, IAM, GitHub Actions, AWS CLI, Bash, Node.js test runner.

## CI/CD

This repository runs the tests and lints the deploy script on every push. The site itself deploys
from a private repository: GitHub Actions signs in to AWS with OIDC (no stored keys), using a role
limited to the `main` branch, uploading to one bucket and invalidating one distribution. Only
files whose content changed are uploaded.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the diagram, decisions and rollback.

## Setup

You need Terraform 1.7 or later, the AWS CLI, Node.js 20 or later, a registered domain and an
issued ACM certificate for it in `us-east-1`.

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars   # fill in your values
terraform init
terraform plan
terraform apply
```

Terraform creates the bucket, distribution, edge function, DNS records, deploy role and budget.
The WAF web ACL comes from the CloudFront pricing plan and is referenced by ARN. State is kept
locally and is not committed. To adopt resources that already exist, add `import` blocks first.

## Usage

```bash
node --test                               # test the edge function
cp .env.example .env                      # fill in your values
set -a; source .env; set +a
./scripts/deploy.sh --dryrun              # preview
./scripts/deploy.sh                       # publish and invalidate
```

## Featured project rotation

On the first of each month EventBridge Scheduler starts a Lambda function ([featured/](featured/index.mjs))
that reads the project list from the site, picks the next one and writes
`featured-data/featured.json` to the bucket. The homepage reads that file and shows the project at
the top. To choose one yourself:

```bash
aws lambda invoke --function-name featured-project --cli-binary-format raw-in-base64-out \
  --payload '{"slug":"pulse"}' out.json
```

The function can read and write that one object and nothing else. It costs nothing at one run a
month, and an alarm emails if a run fails.

## Next steps

- Remote Terraform state with locking
- Move the two demo pages off inline scripts so every page runs under `script-src 'self'`
- Publish the deployment workflow as a reusable template

The site's visual design is a third-party template, so the page source is not included here.
