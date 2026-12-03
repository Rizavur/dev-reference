/** Topic: AWS Elastic Load Balancing (ALB, NLB, GWLB) and AWS WAF. */
import { Analogy, Callout, CheckGates, CodeBlock, DataTable, MistakeGrid, type Gate, type GateScenario, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { AlbRouter } from './AlbRouter';

function Kinds() {
  return (
    <>
      <Analogy>
        An ALB is a hotel concierge: reads your request (“the spa, please”) and sends you to the right floor. An NLB is
        a mail-room sorter: never opens the envelope, just moves it very fast. A GWLB is the airport security lane every
        bag must pass through before it reaches the plane.
      </Analogy>
      <DataTable
        head={['', 'ALB (Application)', 'NLB (Network)', 'GWLB (Gateway)']}
        rows={[
          ['Layer', '7: HTTP, HTTPS, gRPC, WebSockets', '4: TCP, UDP, TLS', '3: IP packets'],
          ['Routes on', 'Host, path, headers, query, method', 'Port and protocol only', 'Everything to the appliances'],
          ['Static IPs', 'No (DNS name only)', 'Yes, one Elastic IP per AZ', '—'],
          ['WAF', 'Yes', 'No', 'No'],
          ['Use for', 'Web apps and APIs', 'Non-HTTP, extreme throughput, fixed IPs, PrivateLink', 'Firewalls and inspection appliances'],
        ]}
      />
    </>
  );
}

function Routing() {
  return (
    <>
      <Analogy>Listener = the door (port 443). Rules = the concierge’s checklist, top to bottom. Target group = a floor of rooms. Health check = housekeeping knocking on each room.</Analogy>
      <AlbRouter />
      <DataTable
        head={['Piece', 'What It Is']}
        rows={[
          ['Listener', 'A port + protocol (HTTPS :443) with a certificate from ACM'],
          ['Rule', 'Priority + conditions (host, path, header…) + action (forward, redirect, fixed response, authenticate)'],
          ['Target group', 'Instances, IPs (Fargate tasks) or a Lambda, plus a health check'],
          ['Health check', 'Path, interval, healthy/unhealthy thresholds, expected status codes'],
          ['Deregistration delay', 'How long a draining target keeps finishing in-flight requests (default 300s; 30s is usually plenty)'],
        ]}
      />
      <CodeBlock
        label="HCL · an HTTPS listener with a path rule"
        code={`
          resource "aws_lb_listener" "https" {
            load_balancer_arn = aws_lb.main.arn
            port              = 443
            protocol          = "HTTPS"
            ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
            certificate_arn   = aws_acm_certificate.site.arn

            default_action {
              type = "fixed-response"
              fixed_response { content_type = "text/plain"  status_code = "404" }
            }
          }

          resource "aws_lb_listener_rule" "api" {
            listener_arn = aws_lb_listener.https.arn
            priority     = 20
            condition { path_pattern { values = ["/api/*"] } }
            action    { type = "forward"  target_group_arn = aws_lb_target_group.api.arn }
          }

          resource "aws_lb_target_group" "api" {
            port        = 3000
            protocol    = "HTTP"
            target_type = "ip"                          # Fargate tasks
            vpc_id      = var.vpc_id
            deregistration_delay = 30
            health_check { path = "/health"  matcher = "200"  interval = 15  healthy_threshold = 2 }
          }
        `}
      />
    </>
  );
}

type WafCase = 'normal' | 'sqli' | 'flood' | 'country' | 'bot';

const WAF_GATES: readonly Gate[] = [
  { name: 'IP allow/block list', asks: 'Is the source IP on a block list?' },
  { name: 'Rate limit', asks: 'More than 300 requests per 5 minutes from this IP?' },
  { name: 'Geo match', asks: 'From a country we don’t serve?' },
  { name: 'Managed rules', asks: 'Looks like SQLi, XSS or a known bad input?' },
  { name: 'Bot Control', asks: 'An automated client we haven’t allowed?' },
];

const WAF_CASES: Readonly<Record<WafCase, GateScenario>> = {
  normal: { label: 'Normal user', item: 'GET /api/orders from a browser in Singapore', failsAt: null, reason: 'Passes every rule; reaches the ALB.' },
  sqli: { label: 'SQL injection', item: "GET /api/orders?id=1' OR '1'='1", failsAt: 3, reason: 'The SQLi managed rule group blocks it with a 403.' },
  flood: { label: 'Flood', item: '2,000 requests in a minute from one IP', failsAt: 1, reason: 'The rate-based rule blocks that IP until it slows down.' },
  country: { label: 'Wrong country', item: 'Login attempt from a country you don’t serve', failsAt: 2, reason: 'Geo match blocks (or CAPTCHAs) it.' },
  bot: { label: 'Scraper', item: 'A headless browser scraping prices', failsAt: 4, reason: 'Bot Control spots it and blocks or challenges it.' },
};

function Waf() {
  return (
    <>
      <Analogy>WAF is the bouncer in front of the concierge: checks the guest list, turns away anyone shouting, and stops people carrying crowbars before they ever reach the desk.</Analogy>
      <CheckGates label="Request" itemLabel="Request" gates={WAF_GATES} scenarios={WAF_CASES} initial="sqli" />
      <DataTable
        head={['Concept', 'Means']}
        rows={[
          ['Web ACL', 'The rule list, attached to an ALB, CloudFront, API Gateway, AppSync or Cognito'],
          ['Rule priority', 'Evaluated in order; the first rule with a terminating action (Allow/Block) wins'],
          ['Managed rule groups', 'AWS-maintained: CommonRuleSet, KnownBadInputs, SQLiRuleSet, IP reputation, Bot Control'],
          ['Count mode', 'Log what a rule would block without blocking: always start new rules here'],
          ['Actions', 'Allow, Block, Count, CAPTCHA, Challenge'],
        ]}
      />
      <Callout tone="warn" title="Count First, Then Block">
        <p>Managed rules can block real traffic (large JSON bodies, rich-text fields). Run them in Count for a week, read the WAF logs, add scoped exceptions, then switch to Block.</p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Health check on / that needs the DB', severity: 'High', like: 'Housekeeping declaring the whole floor shut because the kitchen is slow.', fix: 'A cheap /health for liveness; don’t fail every target when one dependency is down.' },
  { name: 'Targets reachable without the ALB', severity: 'High', like: 'A side door that skips the concierge and the bouncer.', fix: 'Target security group only allows the ALB’s security group.' },
  { name: '300-second deregistration delay', severity: 'Medium', like: 'Waiting five minutes for a room that emptied in two seconds.', fix: 'Set it to roughly your longest request (often 30s).' },
  { name: 'WAF straight to Block', severity: 'Medium', like: 'A new bouncer who turns away the regulars.', fix: 'Count mode first, then Block.' },
  { name: 'Trusting X-Forwarded-For blindly', severity: 'Medium', like: 'Believing whatever name a guest writes on their badge.', fix: 'Take the client IP from the rightmost hop you trust (Express: trust proxy = 1).' },
  { name: 'HTTP listener that serves content', severity: 'High', like: 'A second door with no lock.', fix: 'Port 80 only redirects to 443.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html" target="_blank" rel="noreferrer">ALB User Guide</a>, 'Listeners, rules and target groups'],
        [<a href="https://aws.amazon.com/elasticloadbalancing/features/" target="_blank" rel="noreferrer">ELB Feature Comparison</a>, 'ALB vs NLB vs GWLB, feature by feature'],
        [<a href="https://docs.aws.amazon.com/waf/latest/developerguide/waf-chapter.html" target="_blank" rel="noreferrer">AWS WAF Guide</a>, 'Web ACLs, rules and managed groups'],
      ]}
    />
  );
}

const loadBalancers: Topic = {
  id: 'load-balancers',
  title: 'Load Balancers & WAF',
  shortTitle: 'Load Balancers',
  badge: { text: 'LB', color: '#8c4fff' },
  group: 'Infra & DevOps',
  summary: 'ALB, NLB and GWLB: listeners, rules, target groups and health checks, with AWS WAF in front.',
  updated: 'December 2026',
  sections: [
    { id: 'kinds', title: 'Concierge, Sorter, Security Lane', summary: 'ALB vs NLB vs GWLB.', keywords: 'alb nlb gwlb application network gateway load balancer layer 7 layer 4 compare', Content: Kinds },
    { id: 'routing', title: 'Listeners, Rules and Targets', summary: 'Route requests and fail health checks.', keywords: 'listener rule priority target group health check round robin deregistration delay acm certificate', Content: Routing },
    { id: 'waf', title: 'AWS WAF', summary: 'Walk requests through a web ACL.', keywords: 'waf web acl rate limit managed rules sqli xss geo bot control count block captcha', Content: Waf },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six load balancing traps.', keywords: 'mistakes health check security group deregistration x-forwarded-for redirect', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official guides.', keywords: 'links alb waf docs', Content: Reading },
  ],
};

export default loadBalancers;
