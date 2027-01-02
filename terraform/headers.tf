# The CloudFront Free plan does not allow custom response headers policies, so use the AWS
# managed one: HSTS, nosniff, frame options, referrer policy and XSS protection. The CSP and the
# other headers it lacks come from the security-headers function in main.tf.
data "aws_cloudfront_response_headers_policy" "security" {
  name = "Managed-SecurityHeadersPolicy"
}
