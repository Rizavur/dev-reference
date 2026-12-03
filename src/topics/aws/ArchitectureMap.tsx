/**
 * A typical full-stack app on AWS (Nuxt + NestJS + Postgres), as a tap-to-explore map.
 * Explained as a shopping mall.
 */
import { useState } from 'react';

interface Service {
  name: string;
  does: string;
  like: string;
  tip: string;
}

interface Tier {
  name: string;
  colour: string;
  services: readonly Service[];
}

const TIERS: readonly Tier[] = [
  {
    name: 'Edge (outside the VPC)',
    colour: 'purple',
    services: [
      { name: 'Route 53', does: 'DNS: turns app.example.com into addresses.', like: 'The mall’s address in the map app', tip: 'Use alias records to CloudFront and the load balancer.' },
      { name: 'CloudFront', does: 'CDN: serves cached pages and files from locations near users.', like: 'Kiosks at every entrance with the most-asked-for items', tip: 'Put it in front of both S3 and the API; cache static assets for a year.' },
      { name: 'WAF', does: 'Firewall rules for HTTP: blocks common attacks and abusive traffic.', like: 'Security guards at the doors', tip: 'Start with AWS managed rule groups and a rate limit.' },
      { name: 'S3', does: 'Object storage: the Nuxt build’s static files, user uploads.', like: 'Storage lockers', tip: 'Keep buckets private; let CloudFront read them with Origin Access Control.' },
    ],
  },
  {
    name: 'Public subnets',
    colour: 'sky',
    services: [
      { name: 'Load Balancer (ALB)', does: 'Spreads requests across healthy API containers; terminates HTTPS.', like: 'The directory that sends shoppers to an open counter', tip: 'Health checks should hit a real /health endpoint.' },
      { name: 'NAT Gateway', does: 'Lets private resources call out to the internet, not the other way round.', like: 'A staff-only exit door', tip: 'It charges per GB: use VPC endpoints for S3 and ECR traffic.' },
    ],
  },
  {
    name: 'Private subnets',
    colour: 'green',
    services: [
      { name: 'ECS Fargate', does: 'Runs your NestJS (and SSR Nuxt) containers without managing servers.', like: 'The shop staff', tip: 'Run at least two tasks across two availability zones.' },
      { name: 'RDS PostgreSQL', does: 'Managed Postgres with backups, patching and failover.', like: 'The warehouse', tip: 'Multi-AZ for production; never in a public subnet.' },
      { name: 'ElastiCache (Redis/Valkey)', does: 'In-memory cache, sessions, rate limits, queues.', like: 'The counter’s quick-access shelf', tip: 'Treat it as disposable: the database is the truth.' },
    ],
  },
  {
    name: 'Supporting services',
    colour: 'orange',
    services: [
      { name: 'IAM', does: 'Who (people, services) can do what to which resources.', like: 'Staff badges with door permissions', tip: 'Give each service its own role with only what it needs.' },
      { name: 'Secrets Manager', does: 'Stores and rotates database passwords and API keys.', like: 'The manager’s safe', tip: 'Inject secrets into ECS tasks; never bake them into images.' },
      { name: 'ECR', does: 'Private Docker image registry.', like: 'The stock room for ready meals', tip: 'Turn on image scanning and lifecycle rules.' },
      { name: 'CloudWatch', does: 'Logs, metrics, alarms and dashboards.', like: 'CCTV and the control room', tip: 'Alarm on 5xx rate, latency and database CPU.' },
    ],
  },
];

export function ArchitectureMap() {
  const [selected, setSelected] = useState<Service>(TIERS[0]!.services[1]!);

  return (
    <div className="card stack-map">
      <p className="gate-token">
        <span className="gate-token-label">Request</span> User → Route 53 → CloudFront → (S3 for static | ALB → Fargate API → RDS)
      </p>
      <ol className="layers">
        {TIERS.map((tier) => (
          <li key={tier.name} className={`layer c-${tier.colour}`}>
            <span className="layer-name">{tier.name}</span>
            <div className="layer-products">
              {tier.services.map((service) => (
                <button
                  type="button"
                  key={service.name}
                  className="chip"
                  aria-pressed={selected.name === service.name}
                  onClick={() => setSelected(service)}
                >
                  {service.name}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <div className="part-card c-gray" key={selected.name} aria-live="polite">
        <div className="part-name">{selected.name}</div>
        <p style={{ margin: '4px 0 0', color: 'var(--label)' }}>{selected.does}</p>
        <p>Like: {selected.like}</p>
        <p>
          <strong>Tip:</strong> {selected.tip}
        </p>
      </div>
    </div>
  );
}
