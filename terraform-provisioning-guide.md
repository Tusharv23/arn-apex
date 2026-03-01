# Arn-Apex Terraform Provisioning Guide & Cost Analysis

| Field | Value |
| --- | --- |
| Document Version | 1.0 |
| Cloud Provider | AWS |
| Region | us-east-1 (adjust as needed) |
| IaC Tool | Terraform >= 1.5 |
| Last Updated | 2024 |

## 1. Overview

This document provides step-by-step Terraform provisioning instructions and monthly cost estimates for the Arn-Apex production infrastructure on AWS.

## 2. Prerequisites

- AWS Account with admin access
- Terraform >= 1.5 installed
- AWS CLI configured
- Docker for building images
- Domain name for SSL certificate

## 3. Terraform Project Structure

```
terraform/
├── environments/
│   ├── prod/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── terraform.tfvars
│   │   └── outputs.tf
│   ├── staging/
│   └── dev/
├── modules/
│   ├── vpc/
│   ├── ecs/
│   ├── rds/
│   ├── redis/
│   ├── alb/
│   ├── secrets/
│   └── monitoring/
└── README.md
```

## 4. Core Terraform Modules

### 4.1 VPC Module (`modules/vpc/`)

**Resources:**
- `aws_vpc` - Main VPC (10.0.0.0/16)
- `aws_subnet` - 3 public + 3 private subnets across AZs
- `aws_internet_gateway` - Internet access
- `aws_nat_gateway` - 3 NAT gateways (one per AZ)
- `aws_route_table` - Public and private route tables
- `aws_eip` - Elastic IPs for NAT gateways

**Key Configuration:**
```hcl
cidr_block = "10.0.0.0/16"
availability_zones = ["us-east-1a", "us-east-1b", "us-east-1c"]
public_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
private_subnets = ["10.0.11.0/24", "10.0.12.0/24", "10.0.13.0/24"]
enable_nat_gateway = true
single_nat_gateway = false # Multi-AZ
```

### 4.2 ECS Module (`modules/ecs/`)

**Resources:**
- `aws_ecs_cluster` - Fargate cluster
- `aws_ecs_task_definition` - API, WebSocket, Indexer tasks
- `aws_ecs_service` - Service definitions with auto-scaling
- `aws_appautoscaling_target` - Scaling targets
- `aws_appautoscaling_policy` - CPU and request-based scaling
- `aws_iam_role` - Task execution and task roles
- `aws_cloudwatch_log_group` - Service logs

**Task Definitions:**

**API Service:**
```hcl
cpu = 1024
memory = 2048
desired_count = 3
min_capacity = 3
max_capacity = 20
```

**WebSocket Service:**
```hcl
cpu = 1024
memory = 2048
desired_count = 3
min_capacity = 3
max_capacity = 15
```

**Indexer Service:**
```hcl
cpu = 2048
memory = 4096
desired_count = 2
min_capacity = 2
max_capacity = 4
```

### 4.3 RDS Module (`modules/rds/`)

**Resources:**
- `aws_db_instance` - PostgreSQL 15 primary
- `aws_db_instance` - Read replica
- `aws_db_subnet_group` - Private subnet group
- `aws_security_group` - Database security group
- `aws_db_parameter_group` - Custom parameters

**Configuration:**
```hcl
engine = "postgres"
engine_version = "15.4"
instance_class = "db.m6g.large"
allocated_storage = 200
storage_type = "gp3"
multi_az = true
backup_retention_period = 7
enabled_cloudwatch_logs_exports = ["postgresql"]
performance_insights_enabled = true
```

### 4.4 Redis Module (`modules/redis/`)

**Resources:**
- `aws_elasticache_replication_group` - Redis cluster
- `aws_elasticache_subnet_group` - Private subnet group
- `aws_security_group` - Redis security group

**Configuration:**
```hcl
node_type = "cache.t4g.medium"
num_cache_nodes = 1
automatic_failover_enabled = false
multi_az_enabled = false
at_rest_encryption_enabled = true
transit_encryption_enabled = true
```

### 4.5 ALB Module (`modules/alb/`)

**Resources:**
- `aws_lb` - Application Load Balancer
- `aws_lb_target_group` - API and WebSocket target groups
- `aws_lb_listener` - HTTPS listener
- `aws_acm_certificate` - SSL certificate
- `aws_security_group` - ALB security group
- `aws_wafv2_web_acl` - WAF rules

**Configuration:**
```hcl
load_balancer_type = "application"
enable_deletion_protection = true
enable_http2 = true
idle_timeout = 60
```

### 4.6 Secrets Module (`modules/secrets/`)

**Resources:**
- `aws_secretsmanager_secret` - Database URL, Redis URL, API keys
- `aws_iam_policy` - Secret access policies

**Secrets:**
- `arn-apex/prod/database-url`
- `arn-apex/prod/redis-url`
- `arn-apex/prod/alchemy-api-key`
- `arn-apex/prod/jwt-secret`



## 5. Provisioning Steps

### Step 1: Initialize Terraform

```bash
cd terraform/environments/prod
terraform init
```

### Step 2: Configure Variables

Edit `terraform.tfvars`:

```hcl
project_name = "arn-apex"
environment = "prod"
aws_region = "us-east-1"
domain_name = "yourdomain.com"

# VPC
vpc_cidr = "10.0.0.0/16"

# RDS
db_instance_class = "db.m6g.large"
db_allocated_storage = 200

# Redis
redis_node_type = "cache.t4g.medium"
redis_num_cache_nodes = 1

# ECS
api_min_tasks = 1
api_max_tasks = 3
ws_min_tasks = 1
ws_max_tasks = 2
indexer_min_tasks = 1
indexer_max_tasks = 2
```

### Step 3: Plan Infrastructure

```bash
terraform plan -out=tfplan
```

Review the plan carefully.

### Step 4: Apply Infrastructure

```bash
terraform apply tfplan
```

Provisioning takes ~20-30 minutes.

### Step 5: Store Secrets

```bash
aws secretsmanager create-secret \
  --name arn-apex/prod/database-url \
  --secret-string "postgresql://user:pass@endpoint:5432/db"

aws secretsmanager create-secret \
  --name arn-apex/prod/alchemy-api-key \
  --secret-string "your-alchemy-key"
```

### Step 6: Deploy Container Images

```bash
# Build and push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

docker build -t arn-apex-api:latest ./api
docker tag arn-apex-api:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/arn-apex-api:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/arn-apex-api:latest

# Repeat for websocket and indexer services
```

### Step 7: Update ECS Services

```bash
aws ecs update-service \
  --cluster arn-apex-prod-cluster \
  --service arn-apex-api-service \
  --force-new-deployment
```

### Step 8: Verify Deployment

```bash
# Check ALB health
aws elbv2 describe-target-health --target-group-arn <tg-arn>

# Check ECS tasks
aws ecs list-tasks --cluster arn-apex-prod-cluster

# Test endpoints
curl https://yourdomain.com/api/health
```

## 6. Monthly Cost Breakdown (US East 1)

> Notes / assumptions (important)
>
> - Estimates use on-demand pricing in `us-east-1` and assume a 730-hour month.
> - Fargate pricing varies by OS/CPU architecture (x86 vs Graviton) and can change; treat numbers as sanity-check order-of-magnitude and confirm with the AWS Pricing Calculator for your exact configuration.
> - Data transfer, ALB LCUs, NAT data processing, CloudWatch log ingestion, and WAF requests are usage-based and can dominate costs depending on traffic.

### 6.1 Compute (ECS Fargate)

| Service | vCPU | Memory | Tasks | Hours/Month | Cost/Hour | Monthly Cost |
|---------|------|--------|-------|-------------|-----------|--------------|
| API Service (avg 2 tasks) | 1 | 2GB | 2 | 1,460 task-hours | ~$0.0494 | ~$72 |
| WebSocket (avg 1.5 tasks) | 1 | 2GB | 1.5 | 1,095 task-hours | ~$0.0494 | ~$54 |
| Indexer (avg 1.5 tasks) | 2 | 4GB | 1.5 | 1,095 task-hours | ~$0.0987 | ~$108 |

**Fargate Subtotal: ~$234/month**

Cost/hour derivation (Linux/x86 reference):
- 1 vCPU, 2GB: $0.04048 (vCPU-hr) + 2 × $0.004445 (GB-hr) ≈ $0.04937 / task-hour
- 2 vCPU, 4GB: 2 × $0.04048 + 4 × $0.004445 ≈ $0.09874 / task-hour

### 6.2 Database (RDS PostgreSQL)

| Component | Instance Type | Multi-AZ | Storage | Monthly Cost |
|-----------|---------------|----------|---------|--------------|
| Primary compute (billed as 2 instance-hours) | db.m6g.large | Yes | - | ~$225 |
| Primary storage (Multi-AZ billed 2×) | - | Yes | 200GB GP3 | ~$46 |
| Read replica compute | db.m6g.large | No | - | ~$112 |
| Read replica storage | - | No | 200GB GP3 | ~$23 |
| Backup storage (example 100GB) | - | - | 100GB | ~$10 |
| Performance Insights | - | - | - | ~$0–$10 |

**RDS Subtotal: ~$420–$470/month** (use ~$423 as a baseline with the assumptions above)

RDS notes:
- Multi-AZ typically bills for two DB instance-hours (primary + standby) and charges storage for both.
- If you keep long PI retention, higher backup retention, or provision extra IOPS/throughput, add those line-items.

### 6.3 Cache (ElastiCache Redis)

| Component | Node Type | Nodes | Monthly Cost |
|-----------|-----------|-------|--------------|
| Redis Single Node | cache.t4g.medium | 1 | ~$25–$35 |

**Redis Subtotal: ~$25–$35/month**

### 6.4 Networking

| Component | Quantity | Monthly Cost |
|-----------|----------|--------------|
| NAT Gateways (hourly only) | 3 | ~$33 × 3 = ~$99 |
| NAT data processing (example) | 500GB | ~$23 |
| ALB (hourly) | 1 | ~$16 |
| ALB LCU (example) | ~10 avg | ~$58 |
| Data Transfer Out to Internet (example) | ~1TB | ~$80–$95 |

**Networking Subtotal: ~$275–$295/month**

### 6.5 Storage & Logs

| Component | Size | Monthly Cost |
|-----------|------|--------------|
| CloudWatch Logs (ingest + storage example) | 100GB | ~$50–$55 |
| ECR Storage | 20GB | $2 |
| S3 (backups, assets) | 50GB | $1 |
| Terraform state (S3 + DynamoDB, typical) | - | ~$0–$5 |

**Storage Subtotal: ~$55–$63/month**

### 6.6 Security & Secrets

| Component | Monthly Cost |
|-----------|--------------|
| Secrets Manager (5 secrets) | $2 |
| AWS WAF (1 ACL + rules) | $10 |
| ACM Certificate | Free |

**Security Subtotal: ~$12/month**



### 6.8 External Services

| Service | Monthly Cost |
|---------|--------------|
| Alchemy RPC (Growth Plan) | $199 |
| Domain & Route53 | $1 |

**External Subtotal: ~$200/month**

## 7. Total Monthly Cost Summary

| Category | Monthly Cost |
|----------|--------------|
| **Compute (ECS Fargate)** | ~$234 |
| **Database (RDS)** | ~$420–$470 |
| **Cache (Redis)** | ~$25–$35 |
| **Networking** | ~$275–$295 |
| **Storage & Logs** | ~$55–$63 |
| **Security** | ~$12 |
| **External Services** | ~$200 |
| **TOTAL** | **~$1,220–$1,310/month** |

### Cost Optimization Notes

**Potential Savings:**

1. **Single NAT Gateway**: Save ~$60–$70/month (but adds cross-AZ traffic considerations and reduces HA)
2. **Savings Plans**: Compute Savings Plan can save ~15–30% of the Fargate line (~$35–$70/month at this baseline)
3. **Smaller RDS**: Downsizing RDS or dropping the read replica can save the largest amount (trade-off: performance/HA)

**Optimized Cost: highly workload-dependent** (at this baseline, the biggest levers are RDS topology/size and NAT architecture)

## 8. Scaling Cost Impact

### At 2x Traffic

- Fargate scales approximately linearly with *task-hours*.
- Example (illustrative): if API avg goes 2 → 3 tasks and WS avg 1.5 → 2 tasks, compute increases by roughly **+$50–$60/month**.
- Data transfer / NAT processing / ALB LCU can increase materially; treat those as the primary scaling variables.

### At 5x Traffic (requires infrastructure upgrade)

- If you hit sustained 5×, expect increases from (a) more task-hours, (b) more egress, and often (c) RDS upgrade.
- Use the per-task-hour compute rates above + AWS Pricing Calculator for the specific new instance sizes.

## 9. Cost Monitoring

**Set up billing alerts:**

```bash
aws cloudwatch put-metric-alarm \
  --alarm-name arn-apex-billing-alert \
  --alarm-description "Alert when monthly cost exceeds $2500" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --period 21600 \
  --threshold 2500 \
  --comparison-operator GreaterThanThreshold
```

**Use AWS Cost Explorer:**
- Tag all resources with `Project: arn-apex` and `Environment: prod`
- Enable cost allocation tags
- Set up daily cost reports

## 10. Terraform State Management

**Use S3 backend:**

```hcl
terraform {
  backend "s3" {
    bucket         = "arn-apex-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "arn-apex-terraform-locks"
  }
}
```

**Create state bucket:**

```bash
aws s3 mb s3://arn-apex-terraform-state
aws s3api put-bucket-versioning \
  --bucket arn-apex-terraform-state \
  --versioning-configuration Status=Enabled

aws dynamodb create-table \
  --table-name arn-apex-terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
```

## 11. Disaster Recovery Costs

**Additional DR considerations:**

- Cross-region RDS snapshot replication: **+$20/month**
- S3 cross-region replication: **+$10/month**
- Standby environment (minimal): **+$500/month**

## 12. Maintenance & Updates

**Regular Terraform operations:**

```bash
# Update infrastructure
terraform plan
terraform apply

# Destroy (careful!)
terraform destroy

# Import existing resources
terraform import aws_ecs_cluster.main arn:aws:ecs:region:account:cluster/name
```

## 13. Security Best Practices

- Enable AWS Config for compliance: **+$10/month**
- Enable GuardDuty for threat detection: **+$30/month**
- Enable CloudTrail for audit logs: **+$5/month**

**Security-enhanced total (production): ~$1,265–$1,355/month**

## 14. Cost Comparison by Environment

| Environment | Monthly Cost |
|-------------|--------------|
| **Production** | ~$1,220–$1,310 |
| **Staging** (example 50% compute) | ~$900–$1,050 |
| **Dev** (minimal) | ~$600–$850 |
| **Total All Environments** | **~$2,720–$3,210** |

## 15. ROI Considerations

**Break-even analysis:**

- Infrastructure (example: all environments): ~$2,720–$3,210/month
- Development team: ~$30,000/month (3 engineers)
- **Total monthly burn: ~$32,720–$33,210**

Target: 1,000 active users with $50 ARPU = $50,000/month revenue

**Break-even: ~655–665 users** (based on the example burn above)

---

## Appendix: Quick Reference Commands

```bash
# Initialize
terraform init

# Plan
terraform plan -var-file=terraform.tfvars

# Apply
terraform apply -auto-approve

# Destroy specific resource
terraform destroy -target=aws_ecs_service.api

# Show outputs
terraform output

# Format code
terraform fmt -recursive

# Validate
terraform validate

# Show state
terraform show

# List resources
terraform state list
```

---

**Document End**

*For questions or updates, contact Platform Engineering team.*
