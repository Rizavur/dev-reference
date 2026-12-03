/**
 * Topic: the Singapore Government Tech Stack (SGTS) and GCC.
 * Product descriptions follow GovTech's developer portal; check it for the current list.
 */
import { Analogy, Callout, DataTable, FlowStepper, type FlowStep, type Lane } from '../../components/ui';
import type { Topic } from '../types';
import { StackMap } from './StackMap';

function TownPlan() {
  return (
    <>
      <Analogy>
        SGTS is a shared town plan. Instead of every agency digging its own roads, pipes and power lines, they build
        their houses (apps) on common infrastructure that’s already secured and approved.
      </Analogy>
      <StackMap />
      <p className="muted">
        SGTS is built for public officers and the vendors who work with them. Residents meet it through Singpass,
        Myinfo and FormSG; developers meet it through SHIP-HATS, Container Stack, APEX and GCC.
      </p>
    </>
  );
}

const LANES: readonly Lane[] = [
  { id: 'dev', label: 'Developer' },
  { id: 'ship', label: 'SHIP-HATS' },
  { id: 'runtime', label: 'GCC + Stack' },
  { id: 'users', label: 'Residents' },
];

const JOURNEY: readonly FlowStep[] = [
  { from: 'dev', to: 'ship', label: 'git push', title: 'Push Code', text: 'Code lives in SHIP-HATS source control. Every push starts a pipeline.' },
  { from: 'ship', to: 'ship', label: 'build · test · scan', title: 'Guardrails Run', text: 'Builds, tests and security scans (code, dependencies, containers) run with government policies baked in, so compliance isn’t a manual afterthought.', colour: 'purple' },
  { from: 'ship', to: 'runtime', label: 'deploy container', title: 'Deploy', text: 'The image is deployed to Container Stack, running in a GCC landing zone on a commercial cloud.', colour: 'green' },
  { from: 'runtime', to: 'runtime', label: 'expose APIs via APEX', title: 'Connect', text: 'APIs other agencies (or the public) need are published through APEX, with access control and analytics.', colour: 'green' },
  { from: 'users', to: 'runtime', label: 'Sign in with Singpass', title: 'Residents Use It', text: 'People sign in with Singpass; forms can pre-fill from Myinfo.', colour: 'orange' },
  { from: 'runtime', to: 'dev', label: 'StackOps dashboards · alerts', title: 'Observe', text: 'StackOps and WOGAA show health and usage, and alert the team when something breaks.', colour: 'orange' },
];

function Journey() {
  return (
    <>
      <Analogy>From a commit to a resident using the service, on shared rails.</Analogy>
      <FlowStepper lanes={LANES} steps={JOURNEY} />
    </>
  );
}

function ForVendors() {
  return (
    <>
      <DataTable
        head={['If You…', 'You’ll Likely Touch']}
        rows={[
          ['Build a public-facing service', 'Singpass / Myinfo integration, FormSG, Isomer'],
          ['Build an agency system as a vendor', 'SHIP-HATS pipelines, Container Stack, GCC, APEX'],
          ['Exchange data between agencies', 'APEX'],
          ['Run it in production', 'StackOps, WOGAA, GCC security controls'],
        ]}
      />
      <Callout title="Skills That Transfer">
        <p>
          Everything here maps to mainstream tools: OpenID Connect, containers, CI/CD with security scanning, API
          gateways, and the big public clouds. The Docker, AWS and OAuth topics on this site are the foundations.
        </p>
      </Callout>
    </>
  );
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://www.developer.tech.gov.sg/" target="_blank" rel="noreferrer">Singapore Government Developer Portal</a>, 'Every product, guideline and doc in one place'],
        [<a href="https://www.developer.tech.gov.sg/singapore-government-tech-stack/" target="_blank" rel="noreferrer">SGTS Overview</a>, 'The layers of the stack and what’s live'],
        [<a href="https://www.tech.gov.sg/products-and-services/singapore-government-tech-stack" target="_blank" rel="noreferrer">GovTech: SGTS</a>, 'Why it exists and how agencies use it'],
        [<a href="https://www.open.gov.sg/for-developers/open-source/" target="_blank" rel="noreferrer">Open Government Products</a>, 'Open-source government tools, including Isomer and FormSG'],
      ]}
    />
  );
}

const sgts: Topic = {
  id: 'sgts',
  title: 'SGTS & GCC',
  badge: { text: 'GT', color: '#c8102e' },
  group: 'Singapore GovTech',
  summary: 'The Singapore Government Tech Stack: shared platforms agencies build on.',
  updated: 'December 2026',
  sections: [
    { id: 'town-plan', title: 'A Shared Town Plan', summary: 'Tap through the layers of the stack.', keywords: 'sgts singapore government tech stack govtech apex ship-hats container stack stackops gcc formsg isomer filesg wogaa', Content: TownPlan },
    { id: 'journey', title: 'From Commit to Citizen', summary: 'How a typical agency project flows through the stack.', keywords: 'pipeline deploy ci cd ship-hats gcc apex journey', Content: Journey },
    { id: 'for-vendors', title: 'What You’ll Touch', summary: 'By the kind of work you do.', keywords: 'vendor agency developer skills', Content: ForVendors },
    { id: 'reading', title: 'Further Reading', summary: 'Official portals.', keywords: 'links developer portal govtech open government products', Content: Reading },
  ],
};

export default sgts;
