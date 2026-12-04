// Abiodun's public details, from the Master CV (mockup v5 copy; About/CV and
// Contact from the approved v7 mockup, CCL-DEC-45).
export const CONTACT = {
  email: 'abiodunseyi.contact@gmail.com',
  github: 'https://github.com/cypher04',
  githubLabel: 'github.com/cypher04',
  // Given by Abiodun for the Contact page, 4 Dec 2026.
  linkedin: 'https://www.linkedin.com/in/seyiabiodun',
  linkedinLabel: 'linkedin.com/in/seyiabiodun',
  location: 'London, England',
} as const;

export interface Role {
  when: string;
  title: string;
  /** CV bullets. A role with none shows `summary` instead. */
  points?: string[];
  summary?: string;
}

export const EXPERIENCE: Role[] = [
  {
    when: '2025 – Present · Self-directed',
    title: 'Azure Cloud Engineering',
    summary:
      'Building Azure projects in Terraform end to end, from design and cost to automated checks and a written case study.',
  },
  {
    when: '2024 – 2025 · Contract',
    title: 'Cloud Infrastructure Engineer, Derellz Ltd',
    points: [
      'Built an Azure landing zone as code (management groups, subscriptions, VNets) through GitLab CI/CD, cutting build time by 30%.',
      'Migrated 4 on-premises servers to Azure over a site-to-site VPN with no loss of availability.',
      'Containerised a web app with Docker and deployed it to AKS with Helm through GitLab CI/CD.',
      'Set up monitoring with Azure Monitor, Log Analytics and Application Insights, shown in Grafana.',
      'Ran Entra ID and Active Directory, MFA rollout, and Intune/Autopilot and Jamf endpoints; standard images cut device setup time by 30%.',
    ],
  },
  {
    when: '2018 – 2023',
    title: 'IT Support Technician, LiviaSoft Technologies',
    points: [
      'Scoped application migrations to AWS and Azure, with target architectures and cost quotes.',
      'Resolved 60+ tickets a week in ServiceNow, cutting average resolution time by 40%.',
      'Ran Microsoft 365 and Intune, cutting mailbox provisioning time by 26%.',
    ],
  },
  {
    when: '2016 – 2017 · Contract',
    title: 'IT Support Technician, Nexus Alliance',
    points: [
      'Deployed and ran a Linux learning platform for 100+ candidates, with its MySQL database and backups.',
      'Designed the site network, linking classrooms with point-to-point wireless.',
    ],
  },
];

export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Cloud and IaC', items: ['Azure', 'Terraform', 'Bicep', 'Ansible'] },
  { group: 'Delivery and containers', items: ['GitLab CI/CD', 'Azure DevOps', 'Docker', 'AKS', 'Helm'] },
  { group: 'Identity and security', items: ['Entra ID', 'Key Vault', 'Active Directory', 'Intune'] },
  { group: 'Observability', items: ['Azure Monitor', 'Log Analytics', 'Application Insights', 'Grafana'] },
  { group: 'Infrastructure', items: ['Windows Server', 'Hyper-V', 'DNS, DHCP, TCP/IP', 'VPN', 'Microsoft 365'] },
];

export const CERTIFICATIONS: { name: string; note: string }[] = [
  { name: 'Microsoft Certified: Azure Fundamentals', note: 'Certified' },
  { name: 'Microsoft Certified: Azure Administrator', note: 'In progress' },
  { name: 'CompTIA A+', note: 'Certified' },
  { name: 'CompTIA ITF+', note: 'Certified' },
  { name: 'Google IT Support Specialist', note: 'Certified' },
];

export const EDUCATION: { name: string; note: string }[] = [
  { name: 'BSc (Hons) Cybersecurity, Open University', note: 'In progress' },
  { name: 'ND Computer Science, Wolex Polytechnic', note: '2010 – 2012' },
];
