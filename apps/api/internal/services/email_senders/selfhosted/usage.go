package selfhosted

import (
	"context"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/cloudwatch"
	"github.com/aws/aws-sdk-go-v2/service/cloudwatch/types"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"

	"api/internal/services/email_senders/backend"
)

const usagePeriodSeconds = 24 * 60 * 60

func (b *Backend) Usage(ctx context.Context, args backend.UsageArgs) (*backend.EmailSenderUsage, error) {
	tenant, err := b.ses.GetTenant(ctx, &sesv2.GetTenantInput{TenantName: aws.String(args.SESTenantName)})
	if err != nil {
		return nil, unavailable(err)
	}
	if tenant.Tenant == nil {
		return &backend.EmailSenderUsage{}, nil
	}

	usage := &backend.EmailSenderUsage{}
	for metric, total := range map[string]*int64{
		"Sends": &usage.Sent, "Bounces": &usage.Bounced, "Complaints": &usage.SpamComplaints,
	} {
		stats, err := b.metrics.GetMetricStatistics(ctx, &cloudwatch.GetMetricStatisticsInput{
			Namespace:  aws.String("AWS/SES"),
			MetricName: aws.String(metric),
			Dimensions: []types.Dimension{
				{Name: aws.String("TenantId"), Value: tenant.Tenant.TenantId},
				{Name: aws.String("TenantName"), Value: aws.String(args.SESTenantName)},
			},
			StartTime:  aws.Time(args.Start),
			EndTime:    aws.Time(args.End),
			Period:     aws.Int32(usagePeriodSeconds),
			Statistics: []types.Statistic{types.StatisticSum},
		})
		if err != nil {
			return nil, unavailable(err)
		}
		for _, point := range stats.Datapoints {
			*total += int64(aws.ToFloat64(point.Sum))
		}
	}
	return usage, nil
}
