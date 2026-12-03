/** Topic: Amazon CloudWatch: logs, metrics, alarms, dashboards, traces. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { AlarmSimulator } from './AlarmSimulator';

function Cockpit() {
  return (
    <>
      <Analogy>
        CloudWatch is a car’s dashboard. Metrics are the gauges (speed, fuel). Logs are the trip diary. Alarms are the
        warning lights. Traces are the satnav history showing where each journey slowed down.
      </Analogy>
      <DataTable
        head={['Signal', 'Answers', 'Example']}
        rows={[
          ['Metrics', 'How much / how fast, over time?', 'p99 latency, CPU, 5xx count'],
          ['Logs', 'What exactly happened?', 'A stack trace for order 123'],
          ['Traces (X-Ray / Application Signals)', 'Where did the time go?', 'API → DB took 1.8s of 2s'],
          ['Alarms', 'Should a human look now?', 'Page if 5xx > 1% for 3 of 5 minutes'],
        ]}
      />
    </>
  );
}

function Logs() {
  return (
    <>
      <Analogy>A log group is a diary per app; log streams are its pages (one per container); retention is how long you keep old diaries before shredding.</Analogy>
      <CodeBlock
        label="Logs Insights · slowest endpoints in the last hour"
        code={`
          fields @timestamp, method, path, durationMs, status
          | filter status >= 500 or durationMs > 1000
          | stats count() as hits, pct(durationMs, 99) as p99 by path
          | sort p99 desc
          | limit 20
        `}
      />
      <CodeBlock
        label="TypeScript · log JSON so Insights can query fields"
        code={`
          // One line of JSON per event. Insights discovers the fields automatically.
          logger.info({ msg: 'order.created', orderId, userId, durationMs, status: 201 });
          // → {"level":"info","msg":"order.created","orderId":"o_123","durationMs":84,"status":201}
        `}
      />
      <DataTable
        head={['Setting', 'Advice']}
        rows={[
          ['Retention', 'Default is never expire: set it (e.g. 30 days app logs, longer only if required)'],
          ['Log class', 'Infrequent Access is ~50% cheaper to ingest for logs you rarely query'],
          ['Metric filters', 'Turn a log pattern into a metric (count “payment failed” lines)'],
          ['Subscription filters', 'Stream logs to Lambda, Kinesis or OpenSearch'],
        ]}
      />
    </>
  );
}

function Metrics() {
  return (
    <>
      <Analogy>An average is the class’s mean score: it hides the student who failed. p99 is the score that 99% of students beat, so it shows the slow tail your unhappiest users feel.</Analogy>
      <DataTable
        head={['Term', 'Means']}
        rows={[
          ['Namespace', 'A folder of metrics: AWS/ECS, AWS/ApplicationELB, or your own (Acme/Orders)'],
          ['Dimension', 'A label that splits a metric: ServiceName=orders-api'],
          ['Period', 'The bucket size: 60 seconds is typical'],
          ['Statistic', 'Average, Sum, Maximum, SampleCount, or a percentile like p99'],
          ['High-resolution', 'Down to 1-second periods (custom metrics only), at extra cost'],
        ]}
      />
      <CodeBlock
        label="TypeScript · a custom metric with Embedded Metric Format (no API calls)"
        code={`
          // Print this as one log line; CloudWatch extracts the metric for you.
          console.log(JSON.stringify({
            _aws: {
              Timestamp: Date.now(),
              CloudWatchMetrics: [{
                Namespace: 'Acme/Orders',
                Dimensions: [['Service']],
                Metrics: [{ Name: 'CheckoutLatency', Unit: 'Milliseconds' }],
              }],
            },
            Service: 'orders-api',
            CheckoutLatency: 184,
          }));
        `}
      />
      <Callout tone="warn" title="Watch Dimension Cardinality">
        <p>Each unique combination of dimension values is a separate billed metric. Never use a user ID or order ID as a dimension: put those in logs.</p>
      </Callout>
    </>
  );
}

function Alarms() {
  return (
    <>
      <Analogy>A good warning light needs the problem to last a few seconds before it comes on; otherwise every bump in the road lights up the dash.</Analogy>
      <AlarmSimulator />
      <CodeBlock
        label="HCL · ALB 5xx rate alarm, 3 of 5 minutes"
        code={`
          resource "aws_cloudwatch_metric_alarm" "api_5xx" {
            alarm_name          = "orders-api-5xx"
            comparison_operator = "GreaterThanThreshold"
            threshold           = 1          # percent
            evaluation_periods  = 5          # N
            datapoints_to_alarm = 3          # M
            treat_missing_data  = "notBreaching"
            alarm_actions       = [aws_sns_topic.oncall.arn]
            ok_actions          = [aws_sns_topic.oncall.arn]

            metric_query {
              id          = "rate"
              expression  = "100 * errors / MAX([errors, requests])"
              return_data = true
            }
            metric_query {
              id = "errors"
              metric { namespace = "AWS/ApplicationELB"  metric_name = "HTTPCode_Target_5XX_Count"  stat = "Sum"  period = 60
                       dimensions = { LoadBalancer = aws_lb.main.arn_suffix } }
            }
            metric_query {
              id = "requests"
              metric { namespace = "AWS/ApplicationELB"  metric_name = "RequestCount"  stat = "Sum"  period = 60
                       dimensions = { LoadBalancer = aws_lb.main.arn_suffix } }
            }
          }
        `}
      />
      <DataTable
        head={['Alarm Type', 'Use']}
        rows={[
          ['Static threshold', 'Clear limits: error rate > 1%, disk > 85%'],
          ['Anomaly detection', 'Traffic with a daily shape, where a fixed number is wrong at 3am or 3pm'],
          ['Composite alarm', 'Page only if (5xx high AND latency high), to cut noise'],
        ]}
      />
    </>
  );
}

function Beyond() {
  return (
    <DataTable
      head={['Feature', 'Gives You']}
      rows={[
        ['Dashboards', 'Graphs and numbers for a service on one screen; keep them in Terraform'],
        ['Container Insights', 'CPU, memory, restarts per ECS service / EKS pod'],
        ['Application Signals', 'Auto-instrumented SLOs, latency and errors per service via OpenTelemetry'],
        ['X-Ray traces', 'A request’s path across services, with timings'],
        ['Synthetics canaries', 'A script that hits your site every minute, like a robot customer'],
        ['Contributor Insights', 'Top-N talkers: which IPs or users cause the most errors'],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Logs kept forever', severity: 'Medium', like: 'Never throwing away a single receipt.', fix: 'Set retention on every log group (in Terraform).' },
  { name: 'Alarming on averages', severity: 'High', like: 'The class average hiding the student who failed.', fix: 'Alarm on p99 latency and error rate.' },
  { name: '1-of-1 alarms', severity: 'Medium', like: 'A warning light for every pothole.', fix: 'M of N (e.g. 3 of 5) for noisy metrics.' },
  { name: 'IDs as dimensions', severity: 'High', like: 'A separate gauge for every passenger.', fix: 'High-cardinality values go in logs, not dimensions.' },
  { name: 'Unstructured log lines', severity: 'Medium', like: 'A diary in shorthand only you can read.', fix: 'JSON logs with consistent field names and a request ID.' },
  { name: 'Alarms nobody receives', severity: 'High', like: 'A warning light with the bulb removed.', fix: 'Route to SNS → PagerDuty/Slack, and test it.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/AnalyzingLogData.html" target="_blank" rel="noreferrer">Logs Insights</a>, 'Query syntax and examples'],
        [<a href="https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/AlarmThatSendsEmail.html" target="_blank" rel="noreferrer">Using Alarms</a>, 'M of N, missing data and alarm types'],
        [<a href="https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Embedded_Metric_Format.html" target="_blank" rel="noreferrer">Embedded Metric Format</a>, 'Custom metrics from log lines'],
        [<a href="https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch-Application-Monitoring-Sections.html" target="_blank" rel="noreferrer">Application Signals</a>, 'Service-level monitoring and SLOs'],
      ]}
    />
  );
}

const cloudwatch: Topic = {
  id: 'cloudwatch',
  title: 'CloudWatch',
  badge: { text: 'CW', color: '#e7157b' },
  group: 'Infra & DevOps',
  summary: 'Logs, metrics, alarms and traces on AWS: queries, percentiles and alarms that don’t cry wolf.',
  updated: 'December 2026',
  sections: [
    { id: 'cockpit', title: 'The Dashboard', summary: 'Metrics, logs, traces and alarms at a glance.', keywords: 'cloudwatch observability metrics logs traces alarms overview', Content: Cockpit },
    { id: 'logs', title: 'Logs and Insights', summary: 'Structured logs, queries and retention.', keywords: 'logs log group stream retention insights query json structured metric filter subscription', Content: Logs },
    { id: 'metrics', title: 'Metrics and Percentiles', summary: 'Namespaces, dimensions, p99 and custom metrics.', keywords: 'metrics namespace dimension period statistic p99 percentile emf embedded metric format custom cardinality', Content: Metrics },
    { id: 'alarms', title: 'Alarms That Don’t Cry Wolf', summary: 'Play with M out of N.', keywords: 'alarm datapoints to alarm evaluation periods m of n threshold missing data anomaly composite sns', Content: Alarms },
    { id: 'beyond', title: 'Dashboards and Tracing', summary: 'Container Insights, Application Signals, X-Ray.', keywords: 'dashboard container insights application signals x-ray tracing synthetics canary contributor insights opentelemetry', Content: Beyond },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six monitoring mistakes.', keywords: 'mistakes retention average cardinality alarm noise', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official guides.', keywords: 'links cloudwatch docs', Content: Reading },
  ],
};

export default cloudwatch;
