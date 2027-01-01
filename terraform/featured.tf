# Monthly rotation of the project featured on the homepage

variable "featured_alarm_topic" {
  description = "Existing SNS topic that emails if the rotation fails"
  type        = string
  default     = "pulse-alerts"
}

data "aws_sns_topic" "featured_alarm" {
  name = var.featured_alarm_topic
}

data "archive_file" "featured" {
  type        = "zip"
  source_dir  = "${path.module}/../featured"
  output_path = "${path.module}/.build/featured.zip"
}

resource "aws_cloudwatch_log_group" "featured" {
  name              = "/aws/lambda/featured-project"
  retention_in_days = 30
}

resource "aws_iam_role" "featured" {
  name = "featured-project"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "lambda.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy" "featured" {
  name = "publish"
  role = aws_iam_role.featured.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["s3:GetObject", "s3:PutObject"], Resource = "${aws_s3_bucket.site.arn}/featured-data/featured.json" },
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "${aws_cloudwatch_log_group.featured.arn}:*" },
    ]
  })
}

resource "aws_lambda_function" "featured" {
  function_name    = "featured-project"
  role             = aws_iam_role.featured.arn
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  memory_size      = 256
  timeout          = 30
  filename         = data.archive_file.featured.output_path
  source_code_hash = data.archive_file.featured.output_base64sha256

  environment {
    variables = {
      BUCKET   = aws_s3_bucket.site.id
      SITE_URL = "https://louisl.dev"
      FIRST    = "join-watch"
    }
  }

  depends_on = [aws_cloudwatch_log_group.featured, aws_iam_role_policy.featured]
}

resource "aws_iam_role" "featured_scheduler" {
  name = "featured-project-scheduler"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "scheduler.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy" "featured_scheduler" {
  name = "invoke"
  role = aws_iam_role.featured_scheduler.id
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "lambda:InvokeFunction", Resource = aws_lambda_function.featured.arn }]
  })
}

resource "aws_scheduler_schedule" "featured" {
  name                         = "featured-project-monthly"
  schedule_expression          = "cron(5 0 1 * ? *)"
  schedule_expression_timezone = "America/New_York"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.featured.arn
    role_arn = aws_iam_role.featured_scheduler.arn
  }
}

resource "aws_cloudwatch_metric_alarm" "featured" {
  alarm_name          = "featured-project-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.featured.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [data.aws_sns_topic.featured_alarm.arn]
}
