/**
 * The Singapore Government Tech Stack as layers. Tap a product to see what it does
 * and what it replaces in a typical company stack.
 */
import { useState } from 'react';

interface Product {
  name: string;
  does: string;
  /** The everyday tool it plays the part of. */
  like: string;
}

interface Layer {
  name: string;
  colour: string;
  products: readonly Product[];
}

const LAYERS: readonly Layer[] = [
  {
    name: 'Citizen-facing services',
    colour: 'pink',
    products: [
      { name: 'Singpass', does: 'National sign-in for residents (OpenID Connect + FAPI 2.0).', like: 'Auth0 / “Sign in with Google”, for the whole country' },
      { name: 'Myinfo', does: 'Government-verified personal data, shared with consent to pre-fill forms.', like: 'A verified profile API' },
      { name: 'Corppass', does: 'Sign-in on behalf of businesses, with roles.', like: 'Business SSO' },
      { name: 'FormSG', does: 'No-code forms for public officers; responses can be encrypted end to end.', like: 'Google Forms / Typeform' },
      { name: 'Isomer', does: 'Static site builder and hosting for government websites. Open source.', like: 'A managed static-site CMS' },
      { name: 'FileSG', does: 'Secure document distribution from agencies to residents.', like: 'A secure document inbox' },
    ],
  },
  {
    name: 'Integration',
    colour: 'purple',
    products: [
      { name: 'APEX', does: 'API Exchange: the central API gateway and data-sharing platform between agencies and with the public.', like: 'AWS API Gateway / Kong, shared across government' },
    ],
  },
  {
    name: 'Build and deliver',
    colour: 'sky',
    products: [
      { name: 'SHIP-HATS', does: 'CI/CD with security and governance guardrails built in: source control, pipelines, scanning, test tools.', like: 'GitLab CI / GitHub Actions with mandatory security checks' },
      { name: 'DevConsole', does: 'Discover, request access to and manage SGTS products.', like: 'An internal developer portal' },
      { name: 'TechBiz', does: 'Subscribe to and manage SGTS services and accounts.', like: 'A cloud marketplace console' },
    ],
  },
  {
    name: 'Run and observe',
    colour: 'green',
    products: [
      { name: 'Container Stack', does: 'Managed container hosting runtime.', like: 'Amazon ECS/EKS, preconfigured to government standards' },
      { name: 'StackOps', does: 'Monitoring and observability to support SRE practices.', like: 'Datadog / Grafana' },
      { name: 'WOGAA', does: 'Whole-of-Government Application Analytics: usage and performance of government sites.', like: 'Google Analytics + uptime monitoring' },
    ],
  },
  {
    name: 'Infrastructure',
    colour: 'orange',
    products: [
      { name: 'GCC', does: 'Government on Commercial Cloud: approved, secured landing zones on commercial public clouds.', like: 'A pre-hardened AWS / Azure / Google Cloud account' },
    ],
  },
];

export function StackMap() {
  const [selected, setSelected] = useState<Product>(LAYERS[0]!.products[0]!);

  return (
    <div className="card stack-map">
      <ol className="layers">
        {LAYERS.map((layer) => (
          <li key={layer.name} className={`layer c-${layer.colour}`}>
            <span className="layer-name">{layer.name}</span>
            <div className="layer-products">
              {layer.products.map((product) => (
                <button
                  type="button"
                  key={product.name}
                  className="chip"
                  aria-pressed={selected.name === product.name}
                  onClick={() => setSelected(product)}
                >
                  {product.name}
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
      </div>
    </div>
  );
}
