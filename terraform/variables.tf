variable "domain" {
  description = "Apex domain; also the bucket name"
  type        = string
}

variable "bucket_region" {
  type    = string
  default = "us-east-2"
}

variable "web_acl_arn" {
  description = "WAF web ACL managed by the CloudFront pricing plan, referenced but not managed here"
  type        = string
}

variable "function_name" {
  type    = string
  default = "Redirect"
}

variable "deploy_subject" {
  description = "Exact OIDC subject allowed to deploy (repository and branch)"
  type        = string
}

variable "budget_email" {
  description = "Address for budget alerts"
  type        = string
  sensitive   = true
}

variable "monthly_budget_usd" {
  type    = number
  default = 5
}
