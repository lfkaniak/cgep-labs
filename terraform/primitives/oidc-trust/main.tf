# terraform/primitives/oidc-trust/main.tf
# Lets GitHub Actions in THIS repository get short-lived AWS credentials. No stored keys.
# Tighter than the lab guide on purpose: exact subjects (immutable IDs, no wildcards)
# and no permission policy attached, because the pipeline only plans against empty state.
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

provider "aws" { region = "us-east-2" }

variable "github_owner" { type = string }
variable "github_owner_id" { type = number }
variable "github_repo" { type = string }
variable "github_repo_id" { type = number }

locals {
  subject_prefix = "repo:${var.github_owner}@${var.github_owner_id}/${var.github_repo}@${var.github_repo_id}"
}

resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]
}

resource "aws_iam_role" "grc_gate" {
  name                 = "cgep-grc-gate"
  max_session_duration = 3600

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = [
            "${local.subject_prefix}:pull_request",
            "${local.subject_prefix}:ref:refs/heads/main",
          ]
        }
      }
    }]
  })
}

output "role_arn" { value = aws_iam_role.grc_gate.arn }
