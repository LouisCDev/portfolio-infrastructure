# Architecture

```mermaid
flowchart LR
  V[Visitor] -->|DNS| R[Route 53]
  V -->|HTTPS| CF[CloudFront + AWS WAF]
  CF --> F[CloudFront Function<br/>clean URLs]
  F -->|signed request, OAC| S3[(Private S3 bucket)]
  ACM[ACM certificate] --- CF
  Dev[Developer] -->|deploy.sh| S3
  Dev -->|invalidate| CF
```

## Components

| Component | Role and configuration |
| --- | --- |
| S3 | Holds the static files. Block Public Access on, versioning on, SSE-S3 encryption. |
| CloudFront | TLS termination and caching. Redirects HTTP to HTTPS, TLS 1.2 minimum, default root `index.html`. |
| Origin Access Control | CloudFront signs origin requests; the bucket policy accepts only this distribution. |
| CloudFront Function | Viewer-request rewrite for extensionless URLs and 301s from `.html`. |
| AWS WAF | Managed rules: IP reputation, common exploits, known bad inputs. |
| Route 53 and ACM | Alias records for the apex domain and its certificate (issued in `us-east-1`). |

There is no application server or database.

## Infrastructure as code

`terraform/` describes the running platform. It was first written for resources created by hand
and adopted with `import` blocks: the first apply imported 13 resources and destroyed none.
`prevent_destroy` protects the bucket, distribution and DNS zone.

## Response headers

CloudFront adds the AWS managed security headers policy. The Free pricing plan does not allow
custom response headers policies, which is why a custom Content Security Policy is not used.

## Error handling

The bucket does not allow listing, so S3 answers 403 for a missing object. CloudFront maps 403
and 404 to `/404.html` with status 404.

## Moving to a private origin without downtime

1. Create the Origin Access Control.
2. Add the CloudFront statement to the bucket policy, keeping the public one.
3. Switch the origin from the S3 website endpoint to the REST endpoint; set the default root object.
4. Verify the site once the distribution is deployed.
5. Remove the public statement and turn on Block Public Access.
6. Invalidate the cache and confirm that direct S3 access is refused.

## Deployment and rollback

`scripts/deploy.sh` syncs the files and invalidates the cache. It never deletes remote objects.
To roll back, redeploy the previous source revision, or restore an earlier S3 object version.

## Cost

Static hosting has no always-on compute. Usage is limited to S3 storage and requests, CloudFront
traffic and the Route 53 hosted zone. Check your CloudFront pricing plan, because WAF is billed
separately on pay-as-you-go.
