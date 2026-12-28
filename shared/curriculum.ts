import type {
  CareerPathway,
  ChallengeDefinition,
  CourseDefinition,
  DomainItem,
  ExamDefinition,
  LabDefinition,
  LearningPathDefinition,
  ResourceItem,
} from './types.ts';

export const CYBER_DOMAINS: DomainItem[] = [
  {
    index: '01',
    title: 'Systems & Network Architecture',
    description:
      'Build command of Linux internals, TCP/IP packet flow, DNS resolution, routing boundaries, and hardened enterprise infrastructure.',
    focusAreas: ['Linux Internals', 'TCP/IP Analysis', 'Zero Trust Topology'],
    courseCount: 2,
  },
  {
    index: '02',
    title: 'Application & API Security',
    description:
      'Master OWASP risk categories, HTTP semantics, authentication protocols, authorization enforcement, and secure code verification.',
    focusAreas: ['OWASP Top 10', 'OAuth & Session Integrity', 'Input Validation'],
    courseCount: 2,
  },
  {
    index: '03',
    title: 'Cryptography & Identity',
    description:
      'Understand symmetric and asymmetric primitives, TLS handshakes, key lifecycle governance, and verifiable integrity controls.',
    focusAreas: ['TLS 1.3', 'AEAD Ciphers', 'PKI Governance'],
    courseCount: 1,
  },
  {
    index: '04',
    title: 'Detection, Forensics & SOC',
    description:
      'Analyze volatile memory, SIEM telemetry, incident timelines, and containment playbooks for modern security operations teams.',
    focusAreas: ['SIEM Correlation', 'Digital Forensics', 'Incident Containment'],
    courseCount: 2,
  },
  {
    index: '05',
    title: 'Cloud, DevSecOps & Governance',
    description:
      'Embed automated policy gates, least-privilege IAM, threat modeling, and regulatory compliance into resilient delivery pipelines.',
    focusAreas: ['Cloud IAM', 'Pipeline Security', 'GRC Frameworks'],
    courseCount: 1,
  },
];

export const LEARNING_PATHS: LearningPathDefinition[] = [
  {
    id: 'path-foundation',
    tier: 'foundation',
    index: '01',
    title: 'Foundation Track',
    summary:
      'Establish disciplined technical fluency across operating systems, networking fundamentals, Linux administration, and core security principles.',
    objectives: [
      'Navigate Linux filesystems, permissions, processes, and systemd services with confidence.',
      'Interpret OSI/TCP-IP layers, subnet masks, DNS records, and TLS negotiation.',
      'Apply least privilege, defense-in-depth, and CIA triad reasoning to real architectures.',
    ],
    prerequisites: ['No prior cybersecurity experience required', 'Familiarity with everyday computing'],
    estimatedWeeks: 6,
    courseIds: ['course-security-foundations', 'course-linux-networking'],
    competencies: ['Command-Line Fluency', 'Packet Inspection', 'Security Modeling'],
    recommendedExamId: 'exam-foundation-readiness',
  },
  {
    id: 'path-intermediate',
    tier: 'intermediate',
    index: '02',
    title: 'Intermediate Track',
    summary:
      'Transition from fundamentals into HTTP internals, web application defense, OWASP risk mitigation, authentication architecture, and applied cryptography.',
    objectives: [
      'Trace HTTP requests, headers, cookies, CORS boundaries, and state management flaws.',
      'Remediate injection, broken access control, and cryptographic misconfiguration defects.',
      'Evaluate cipher suites, certificate chains, and secure key rotation workflows.',
    ],
    prerequisites: ['Completion of Foundation Track or equivalent Linux and TCP/IP knowledge'],
    estimatedWeeks: 8,
    courseIds: ['course-web-security', 'course-cryptography'],
    competencies: ['OWASP Remediation', 'Secure Code Review', 'Cryptographic Hygiene'],
    recommendedExamId: 'exam-web-app-security',
  },
  {
    id: 'path-advanced',
    tier: 'advanced',
    index: '03',
    title: 'Advanced Track',
    summary:
      'Operate inside structured defensive and authorized assessment workflows covering threat intelligence, log correlation, digital forensics, and incident response.',
    objectives: [
      'Reconstruct intrusion timelines from authentication, proxy, and endpoint telemetry.',
      'Author high-signal detection rules mapped cleanly to adversary behavior frameworks.',
      'Lead containment, eradication, evidence preservation, and post-incident review.',
    ],
    prerequisites: ['Solid grasp of web protocols, networking, and Linux internals'],
    estimatedWeeks: 10,
    courseIds: ['course-soc-siem', 'course-dfir-response'],
    competencies: ['Detection Engineering', 'Evidence Acquisition', 'Triage Leadership'],
    recommendedExamId: 'exam-soc-operations',
  },
  {
    id: 'path-professional',
    tier: 'professional',
    index: '04',
    title: 'Professional Track',
    summary:
      'Architect resilient cloud ecosystems, establish authorized assessment governance, integrate DevSecOps pipelines, and align security strategy with enterprise risk.',
    objectives: [
      'Design segmented multi-account cloud architectures enforcing least-privilege IAM.',
      'Manage structured threat modeling and authorized penetration test scoping.',
      'Translate technical risk findings into executive governance and compliance controls.',
    ],
    prerequisites: ['Production engineering, SOC, or Intermediate Track proficiency'],
    estimatedWeeks: 12,
    courseIds: ['course-cloud-devsecops', 'course-architecture-grc'],
    competencies: ['Security Architecture', 'Authorized Scoping', 'Risk Governance'],
    recommendedExamId: 'exam-security-architecture',
  },
];

export const COURSES: CourseDefinition[] = [
  {
    id: 'course-security-foundations',
    title: 'Security Architecture & Core Principles',
    subtitle: 'Foundational mental models for protecting modern digital systems.',
    description:
      'Master confidentiality, integrity, and availability trade-offs, threat modeling basics, asset classification, identity boundaries, and disciplined risk communication.',
    category: 'Foundations',
    difficulty: 'foundation',
    durationHours: 14,
    instructor: 'Dr. Elena Rostova',
    instructorRole: 'Principal Security Architect',
    visualSlot: 'hero',
    objectives: [
      'Evaluate systems using confidentiality, integrity, availability, and non-repudiation.',
      'Decompose an application into trust boundaries and data flow diagrams.',
      'Prioritize defensive controls using likelihood and business impact.',
    ],
    prerequisites: ['None'],
    modules: [
      {
        id: 'mod-sf-1',
        title: 'Principles of Assurance',
        lessons: [
          {
            id: 'les-sf-101',
            title: 'The Triad and Operational Resilience',
            durationMinutes: 25,
            summary: 'Balancing confidentiality, integrity, and availability under real-world operational constraints.',
            content: [
              'Security engineering is rarely about maximizing a single safeguard. Protecting a clinical archive prioritizes integrity and availability during emergencies, whereas protecting signing keys places absolute priority on confidentiality and strict custody.',
              'Defense-in-depth recognizes that individual controls eventually degrade or encounter configuration drift. Layering network segmentation, strong identity verification, minimal host privileges, and immutable audit logging ensures a single failure does not cascade into systemic compromise.',
              'Least privilege complements layered defense by shrinking the blast radius of any credential or process. Every human role, service identity, and API token should begin with zero permissions and receive only the minimum capability required for its stated function.',
            ],
            keyTakeaways: [
              'Map CIA priorities explicitly to business criticality before selecting tools.',
              'Assume single controls can fail; design overlapping independent boundaries.',
              'Treat default-deny access control as a baseline design invariant.',
            ],
          },
          {
            id: 'les-sf-102',
            title: 'Structured Threat Modeling',
            durationMinutes: 30,
            summary: 'Using data flow diagrams and trust boundaries to expose design flaws before code ships.',
            content: [
              'A threat model asks four disciplined questions: What are we building? What can go wrong? What will we do about it? Did we do a satisfactory job? Answering these during architecture review reduces remediation cost dramatically compared to post-release patching.',
              'Trust boundaries sit wherever privilege levels change—for example between an untrusted browser client and an API gateway, or between a web service and an administrative database role. Every crossing requires authentication, authorization, and strict schema validation.',
              'STRIDE categorizes failures across Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege, giving engineering teams a shared checklist without resorting to guesswork.',
            ],
            keyTakeaways: [
              'Document every data store, process, external entity, and trust boundary.',
              'Validate both identity and object ownership at every boundary crossing.',
              'Tie each identified threat directly to a verifiable test or control.',
            ],
          },
        ],
      },
      {
        id: 'mod-sf-2',
        title: 'Identity & Risk Governance',
        lessons: [
          {
            id: 'les-sf-201',
            title: 'Authentication vs Authorization Integrity',
            durationMinutes: 28,
            summary: 'Distinguishing identity proof from granular permission enforcement on the server.',
            content: [
              'Authentication verifies who a caller is—typically through cryptographic signatures, federated OpenID Connect tokens, hardware keys, or salted password verification. Authorization determines which specific records and actions that authenticated identity may touch.',
              'A frequent systemic defect occurs when systems verify authentication globally yet forget object-level authorization inside individual endpoints. Always verify resource ownership or server-resolved role membership inside the authoritative backend or database policy.',
            ],
            codeExample: {
              label: 'Server-side authorization boundary check (TypeScript)',
              language: 'ts',
              code: `function assertResourceAccess(caller: VerifiedCaller, resourceOwnerId: string) {
  const isOwner = caller.uid === resourceOwnerId;
  const isVerifiedAdmin = caller.emailVerified && caller.role === 'administrator';
  if (!isOwner && !isVerifiedAdmin) {
    throw new HttpError(403, 'Insufficient permissions for requested record.');
  }
}`,
            },
            keyTakeaways: [
              'Never trust roles, user IDs, or price/score fields supplied by the client.',
              'Verify object-level ownership on every read, update, and delete path.',
              'Fail closed whenever identity verification encounters an unexpected error.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-linux-networking',
    title: 'Linux Systems & Network Protocol Analysis',
    subtitle: 'Command-line mastery, permissions, TCP/IP, DNS, and packet diagnostics.',
    description:
      'Gain fluent control over POSIX file permissions, service hardening, socket inspection, CIDR subnetting, DNS integrity, and Wireshark/tcpdump analysis in isolated environments.',
    category: 'Infrastructure',
    difficulty: 'foundation',
    durationHours: 18,
    instructor: 'Marcus Thorne',
    instructorRole: 'Staff Infrastructure Engineer',
    visualSlot: 'architecture',
    objectives: [
      'Audit Linux file permissions, running processes, and listening network sockets.',
      'Calculate CIDR blocks and trace routing paths across segmented subnets.',
      'Diagnose TCP three-way handshakes, TLS alerts, and DNS query anomalies.',
    ],
    prerequisites: ['Basic familiarity with desktop operating systems'],
    modules: [
      {
        id: 'mod-ln-1',
        title: 'Linux Hardening Fundamentals',
        lessons: [
          {
            id: 'les-ln-101',
            title: 'Permissions, Ownership & Process Isolation',
            durationMinutes: 35,
            summary: 'Inspecting POSIX permission bits, sudo scope, and running service identities.',
            content: [
              'Linux enforces discretionary access control using owner, group, and other permission bits alongside numeric UIDs and GIDs. Dedicated non-root service accounts prevent a compromised application process from modifying system binaries or reading unrelated secrets.',
              'Regularly auditing open sockets and enabled systemd units reveals unnecessary attack surface. Every daemon listening on all interfaces (0.0.0.0) should have an explicit operational justification and matching firewall rule.',
            ],
            codeExample: {
              label: 'Authorized host baseline audit commands',
              language: 'bash',
              code: `# List listening TCP/UDP sockets with associated processes
ss -tulpn

# Verify world-writable directories missing the sticky bit
find /var /opt -xdev -type d \\( -perm -0002 -a ! -perm -1000 \\) 2>/dev/null

# Review recent failed authentication attempts
journalctl -u sshd -p warning -n 25 --no-pager`,
            },
            keyTakeaways: [
              'Run every application daemon as an unprivileged service account.',
              'Bind internal administrative services to loopback or private management VLANs.',
              'Inspect authentication logs regularly for credential stuffing signals.',
            ],
          },
          {
            id: 'les-ln-102',
            title: 'TCP/IP Handshakes & DNS Resolution',
            durationMinutes: 32,
            summary: 'Understanding packet encapsulation, MTU boundaries, and authoritative DNS hierarchy.',
            content: [
              'Network diagnostics start with understanding encapsulation: Ethernet frames carry IP packets, which transport TCP or UDP segments containing application protocols such as HTTP, TLS, or DNS.',
              'During troubleshooting or defensive monitoring, asymmetric SYN floods, repeated RST packets, or unexpected DNS TXT queries often distinguish benign latency from misconfigurations or covert signaling.',
            ],
            keyTakeaways: [
              'Use CIDR notation consistently when authoring firewall allowlists.',
              'Verify recursive vs authoritative DNS caching behavior during incidents.',
              'Correlate transport-layer flags with application-layer latency logs.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-web-security',
    title: 'Web Application & API Defense',
    subtitle: 'Eliminating OWASP Top 10 flaws through rigorous engineering controls.',
    description:
      'Examine HTTP internals, parameterized data access, contextual output encoding, CSP hardening, CORS configuration, CSRF defenses, and secure session lifecycles.',
    category: 'Application Security',
    difficulty: 'intermediate',
    durationHours: 22,
    instructor: 'Sora Takahashi',
    instructorRole: 'Lead Application Security Engineer',
    visualSlot: 'datacenter',
    objectives: [
      'Identify and remediate SQL injection, XSS, SSRF, and broken access control.',
      'Configure strict Content Security Policy, CORS allowlists, and cookie attributes.',
      'Design server-side schema validation with Zod on every API boundary.',
    ],
    prerequisites: ['Linux Systems & Network Protocol Analysis', 'Basic HTTP & JavaScript fluency'],
    modules: [
      {
        id: 'mod-ws-1',
        title: 'Injection & Rendering Safety',
        lessons: [
          {
            id: 'les-ws-101',
            title: 'Parameterized Queries & Input Validation',
            durationMinutes: 34,
            summary: 'Separating executable query structure from untrusted caller data permanently.',
            content: [
              'Injection occurs whenever untrusted text is concatenated directly into a command, SQL query, template, or expression parser. Escaping quotes ad hoc is brittle across encodings and database dialects.',
              'Parameterized queries bind values out-of-band so the database engine treats input strictly as literal data regardless of special characters. Combine parameterization with strict allowlist schema validation for identifiers, sort columns, and enumerations.',
            ],
            codeExample: {
              label: 'Strict Zod validation before query execution',
              language: 'ts',
              code: `const InquirySchema = z.object({
  email: z.string().email().max(160),
  topic: z.enum(['admissions', 'curriculum', 'enterprise', 'certification', 'general']),
  message: z.string().min(10).max(1500),
});`,
            },
            keyTakeaways: [
              'Never interpolate request parameters into raw SQL or shell commands.',
              'Validate types, lengths, formats, and enums on the server before processing.',
              'Apply safe framework text rendering to eliminate DOM XSS sinks.',
            ],
          },
          {
            id: 'les-ws-102',
            title: 'SSRF, CORS & Session Security',
            durationMinutes: 30,
            summary: 'Protecting internal metadata surfaces and cross-origin browser sessions.',
            content: [
              'When backend routes fetch external URLs, enforce http/https schemes, resolve DNS once, block private/loopback/link-local ranges (including cloud metadata endpoints), and restrict outbound destinations to explicit host allowlists.',
              'Authenticated endpoints must never return wildcard Access-Control-Allow-Origin headers with credentials enabled. Keep session tokens short-lived and scoped strictly to intended origins.',
            ],
            keyTakeaways: [
              'Block loopback, RFC1918, and link-local addresses on outbound server fetches.',
              'Never combine wildcard CORS origins with authenticated credential flows.',
              'Prefer short-lived signed bearer tokens or hardened HttpOnly cookies.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-cryptography',
    title: 'Applied Cryptography & Key Management',
    subtitle: 'Modern primitives, TLS 1.3, password hashing, and PKI lifecycle.',
    description:
      'Replace fragile assumptions with modern cryptographic engineering: AEAD encryption, elliptic-curve signatures, Argon2id/scrypt hashing, envelope encryption, and rotation strategies.',
    category: 'Cryptography',
    difficulty: 'intermediate',
    durationHours: 16,
    instructor: 'Dr. Henrik Lindholm',
    instructorRole: 'Cryptography Research Lead',
    visualSlot: 'emblem',
    objectives: [
      'Select appropriate modern primitives for confidentiality, integrity, and signing.',
      'Explain TLS 1.3 forward secrecy and X.509 certificate verification.',
      'Implement secure password storage and HMAC-SHA256 token verification.',
    ],
    prerequisites: ['Security Architecture & Core Principles'],
    modules: [
      {
        id: 'mod-cr-1',
        title: 'Modern Cryptographic Engineering',
        lessons: [
          {
            id: 'les-cr-101',
            title: 'AEAD Encryption, HMAC & Constant-Time Checks',
            durationMinutes: 36,
            summary: 'Avoiding silent tampering and timing side-channels in production code.',
            content: [
              'Encryption alone does not guarantee authenticity. Authenticated Encryption with Associated Data (AEAD), such as AES-256-GCM or ChaCha20-Poly1305, ensures both confidentiality and tamper detection in a single well-defined operation.',
              'When verifying HMAC signatures or security tokens, always compare digests using a constant-time equality routine such as crypto.timingSafeEqual so response latency never leaks matching prefix length.',
            ],
            codeExample: {
              label: 'Constant-time HMAC verification (Node.js)',
              language: 'ts',
              code: `import crypto from 'node:crypto';

export function verifyHmac(payload: string, providedHex: string, secret: string): boolean {
  const expected = crypto.createHmac('sha256', secret).update(payload).digest();
  const provided = Buffer.from(providedHex, 'hex');
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}`,
            },
            keyTakeaways: [
              'Never invent custom ciphers or reuse nonces with GCM/ChaCha20.',
              'Use scrypt or Argon2id with unique salts for password storage.',
              'Verify message authentication codes using constant-time comparison.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-soc-siem',
    title: 'SOC Operations, SIEM & Detection Engineering',
    subtitle: 'High-signal alerting, log pipelines, and adversary behavior mapping.',
    description:
      'Build repeatable triage workflows, normalize Windows/Linux/cloud telemetry, craft low-noise SIEM correlation rules, and measure alert fidelity systematically.',
    category: 'Security Operations',
    difficulty: 'advanced',
    durationHours: 24,
    instructor: 'Nadia Al-Mansoor',
    instructorRole: 'Director of Security Operations',
    visualSlot: 'datacenter',
    objectives: [
      'Normalize identity, endpoint, and network logs into a unified schema.',
      'Draft behavioral detections mapped to MITRE ATT&CK techniques.',
      'Prioritize alert queues with reproducible triage criteria.',
    ],
    prerequisites: ['Linux Systems & Network Protocol Analysis', 'Web Application & API Defense'],
    modules: [
      {
        id: 'mod-soc-1',
        title: 'Telemetry & Detection Design',
        lessons: [
          {
            id: 'les-soc-101',
            title: 'From Raw Events to Actionable Detections',
            durationMinutes: 40,
            summary: 'Eliminating brittle indicator matching in favor of durable behavioral logic.',
            content: [
              'Static IP addresses and single file hashes decay within hours. Durable detection engineering targets invariant adversary behaviors: impossible-travel token reuse, suspicious privilege-group additions, or unexpected child processes spawned by web servers.',
              'Every production rule should include an owner, data-source dependency check, false-positive tuning notes, severity definition, and a concise responder playbook linking straight to containment steps.',
            ],
            keyTakeaways: [
              'Measure detection precision alongside mean time to acknowledge.',
              'Verify log ingestion completeness before trusting silent dashboards.',
              'Pair every high-severity alert with a documented investigation step.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-dfir-response',
    title: 'Digital Forensics & Incident Response',
    subtitle: 'Evidence preservation, timeline reconstruction, and calm containment.',
    description:
      'Conduct methodically documented investigations across volatile memory, disk artifacts, cloud audit trails, and malware triage inside safe isolated environments.',
    category: 'Digital Forensics',
    difficulty: 'advanced',
    durationHours: 20,
    instructor: 'Julian Vance',
    instructorRole: 'Principal Incident Responder',
    visualSlot: 'forensics',
    objectives: [
      'Maintain cryptographic chain of custody when acquiring digital evidence.',
      'Reconstruct super-timelines aligning UTC timestamps across disparate hosts.',
      'Execute containment, credential revocation, and blameless postmortems.',
    ],
    prerequisites: ['SOC Operations, SIEM & Detection Engineering'],
    modules: [
      {
        id: 'mod-dfir-1',
        title: 'Structured Response Lifecycle',
        lessons: [
          {
            id: 'les-dfir-101',
            title: 'Order of Volatility & Chain of Custody',
            durationMinutes: 35,
            summary: 'Preserving ephemeral forensic evidence before destructive remediation.',
            content: [
              'Reaching immediately for power-off erases RAM-resident processes, active network sockets, and unencrypted session material. Follow the order of volatility: capture transient memory and network state first, then persistent storage, then external backups.',
              'Compute SHA-256 digests immediately upon evidence acquisition and record every transfer timestamp, handler identity, and storage location to preserve evidentiary integrity.',
            ],
            keyTakeaways: [
              'Always normalize forensic timelines strictly to UTC.',
              'Hash forensic images immediately and analyze read-only working copies.',
              'Document assumptions separately from verified log observations.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-cloud-devsecops',
    title: 'Cloud Security & DevSecOps Automation',
    subtitle: 'Least-privilege IAM, infrastructure-as-code policy, and supply chain defense.',
    description:
      'Secure modern cloud workloads and CI/CD pipelines through short-lived federated credentials, automated SAST/dependency auditing, SBOM generation, and container hardening.',
    category: 'Cloud Security',
    difficulty: 'professional',
    durationHours: 20,
    instructor: 'Claire Beaumont',
    instructorRole: 'VP of Cloud Security',
    visualSlot: 'architecture',
    objectives: [
      'Eliminate static long-lived cloud keys using OIDC workload identity.',
      'Embed dependency auditing and secret scanning directly into CI pipelines.',
      'Harden container images with minimal base layers and non-root execution.',
    ],
    prerequisites: ['Web Application & API Defense', 'Linux Systems & Network Protocol Analysis'],
    modules: [
      {
        id: 'mod-cd-1',
        title: 'Supply Chain & Workload Integrity',
        lessons: [
          {
            id: 'les-cd-101',
            title: 'Eliminating Static Credentials in CI/CD',
            durationMinutes: 30,
            summary: 'Migrating deployments to short-lived federated tokens and scoped IAM roles.',
            content: [
              'Long-lived service account keys committed to repositories or stale CI variables remain one of the highest-impact cloud exposures. Short-lived OIDC federation ties deployment permissions strictly to verified repository branches and expires automatically.',
              'Lock container builds to digest-pinned minimal images, drop unnecessary Linux capabilities, and verify artifact provenance before promotion to production clusters.',
            ],
            keyTakeaways: [
              'Scope CI/CD credentials strictly to the target environment and resource.',
              'Run automated lockfile and secret scanning on every pull request.',
              'Treat production containers as immutable, non-root runtime units.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-architecture-grc',
    title: 'Enterprise Security Architecture & GRC',
    subtitle: 'Aligning technical controls with NIST CSF, ISO 27001, and board risk.',
    description:
      'Bridge hands-on security engineering and executive decision-making through risk registers, control mapping, third-party assurance, and measurable security program governance.',
    category: 'Governance & Risk',
    difficulty: 'professional',
    durationHours: 16,
    instructor: 'Arthur Sterling',
    instructorRole: 'Chief Security Advisor',
    visualSlot: 'exam',
    objectives: [
      'Map operational controls across NIST CSF 2.0 and ISO 27001 domains.',
      'Quantify residual risk clearly for non-technical leadership.',
      'Scope authorized red-team and third-party assurance engagements safely.',
    ],
    prerequisites: ['At least one Advanced Track course or equivalent leadership experience'],
    modules: [
      {
        id: 'mod-grc-1',
        title: 'Risk-Informed Governance',
        lessons: [
          {
            id: 'les-grc-101',
            title: 'Authorizing Security Assessments & Rules of Engagement',
            durationMinutes: 28,
            summary: 'Defining legal boundaries, escalation contacts, and safety rails before testing.',
            content: [
              'Every offensive evaluation—whether internal red-team exercise or external penetration test—begins with written Rules of Engagement signed by asset owners. Define exact IP ranges, testing windows, forbidden destructive actions, and emergency stop procedures.',
              'Findings deliver value only when tied to concrete remediation ownership, verification criteria, and realistic target timelines aligned to actual business risk.',
            ],
            keyTakeaways: [
              'Never conduct security testing without explicit written authorization.',
              'Track remediation verification through independent re-testing.',
              'Report trends in control coverage rather than vanity ticket counts.',
            ],
          },
        ],
      },
    ],
  },
];

export const LABS: LabDefinition[] = [
  {
    id: 'lab-linux-permissions',
    title: 'POSIX Permission & Service Audit',
    domain: 'Linux Systems',
    difficulty: 'foundation',
    estimatedMinutes: 35,
    environmentNotice: 'Authorized local lab guide — execute only on your own isolated VM or container.',
    objectives: [
      'Identify overly permissive files and world-writable directories.',
      'Verify service processes run under non-root accounts.',
      'Confirm listening sockets match intended firewall policy.',
    ],
    prerequisites: ['Access to a local Linux terminal or isolated VM'],
    steps: [
      {
        id: 'step-lp-1',
        title: 'Enumerate active listening sockets',
        instruction: 'Inspect all TCP and UDP sockets currently bound on your isolated host and distinguish loopback from externally reachable interfaces.',
        commandReference: 'ss -tulpn',
        verificationNote: 'Confirm administrative databases bind only to 127.0.0.1 or private subnets.',
      },
      {
        id: 'step-lp-2',
        title: 'Audit sensitive credential file modes',
        instruction: 'Verify environment configuration and SSH private key files restrict access exclusively to their owning account.',
        commandReference: 'stat -c "%a %U:%G %n" ~/.ssh/* .env 2>/dev/null',
        verificationNote: 'Private keys should display mode 600 and directories mode 700.',
      },
      {
        id: 'step-lp-3',
        title: 'Locate world-writable directories',
        instruction: 'Search non-virtual paths for world-writable directories lacking the sticky bit flag.',
        commandReference: 'find /tmp /var/tmp /opt -maxdepth 2 -type d -perm -0002 ! -perm -1000 2>/dev/null',
        verificationNote: 'No custom application directory should be world-writable.',
      },
    ],
    hints: [
      'The sticky bit (1000) prevents non-owners from deleting or renaming files inside shared directories like /tmp.',
      'Use sudo with ss -tulpn if process names appear blank for system-owned daemons.',
    ],
    assessmentQuestion: 'Which socket bind address keeps an internal development service unreachable from external network interfaces?',
  },
  {
    id: 'lab-http-headers',
    title: 'HTTP Response Header Hardening Review',
    domain: 'Web Security',
    difficulty: 'intermediate',
    estimatedMinutes: 40,
    environmentNotice: 'Authorized local lab guide — inspect only applications you own or administer.',
    objectives: [
      'Inspect TLS, framing, MIME-sniffing, and referrer protection headers.',
      'Evaluate CORS origin reflection and credentials behavior.',
      'Draft a least-privilege Content Security Policy.',
    ],
    prerequisites: ['Basic curl usage and familiarity with HTTP status codes'],
    steps: [
      {
        id: 'step-hh-1',
        title: 'Inspect baseline response headers',
        instruction: 'Retrieve response headers from your local staging application and catalog every security-relevant header returned.',
        commandReference: 'curl -sSI http://localhost:3000/api/health',
        verificationNote: 'Confirm X-Content-Type-Options: nosniff and Referrer-Policy are present.',
      },
      {
        id: 'step-hh-2',
        title: 'Test CORS origin enforcement',
        instruction: 'Send a simulated cross-origin preflight request from an untrusted origin and confirm it is rejected or omitted.',
        commandReference: 'curl -sSI -H "Origin: https://untrusted.example" http://localhost:3000/api/health',
        verificationNote: 'Verify Access-Control-Allow-Origin does not reflect arbitrary origins with credentials.',
      },
      {
        id: 'step-hh-3',
        title: 'Validate cache controls on API responses',
        instruction: 'Ensure authenticated or sensitive API endpoints emit explicit no-store cache directives.',
        commandReference: 'curl -sSI http://localhost:3000/api/platform/summary',
        verificationNote: 'Confirm sensitive JSON payloads never cache across shared proxies.',
      },
    ],
    hints: [
      'Always test both standard GET requests and OPTIONS preflight requests when verifying CORS policy.',
      'Avoid setting Access-Control-Allow-Credentials: true together with a wildcard origin.',
    ],
    assessmentQuestion: 'Why does X-Content-Type-Options: nosniff reduce browser execution risk?',
  },
  {
    id: 'lab-auth-log-triage',
    title: 'SSH & API Authentication Log Triage',
    domain: 'Log Analysis',
    difficulty: 'advanced',
    estimatedMinutes: 45,
    environmentNotice: 'Defensive analysis lab using synthetic sample telemetry generated locally.',
    objectives: [
      'Separate benign password typos from distributed credential stuffing.',
      'Identify impossible-travel or anomalous user-agent bursts.',
      'Extract IOCs and draft an actionable containment summary.',
    ],
    prerequisites: ['Comfort with grep, awk, or jq filtering'],
    steps: [
      {
        id: 'step-al-1',
        title: 'Aggregate top source IPs by failure count',
        instruction: 'Group failed authentication events by source IP and sort descending to isolate high-volume automation.',
        commandReference: 'awk \'/Failed password/ {print $(NF-3)}\' sample_auth.log | sort | uniq -c | sort -nr | head -n 10',
        verificationNote: 'Document the top source addresses and timestamps of peak burst activity.',
      },
      {
        id: 'step-al-2',
        title: 'Correlate successes following repeated failures',
        instruction: 'Cross-reference any IP generating > 20 failures against subsequent Accepted publickey or Accepted password lines.',
        commandReference: 'grep -E "Accepted (password|publickey)" sample_auth.log',
        verificationNote: 'Flag any successful session originating from an abusive source address immediately.',
      },
      {
        id: 'step-al-3',
        title: 'Record UTC containment timeline',
        instruction: 'Summarize first-seen, peak activity, affected accounts, and recommended session revocation steps.',
        verificationNote: 'Ensure every timestamp in your written incident note is labeled in UTC.',
      },
    ],
    hints: [
      'Single targeted account attempts with high variation often indicate credential stuffing rather than a typo.',
      'Verify whether multi-factor enforcement or key-only SSH prevented session takeover.',
    ],
    assessmentQuestion: 'What pattern differentiates password spraying from brute-forcing a single account?',
  },
  {
    id: 'lab-crypto-integrity',
    title: 'SHA-256 Artifact Verification & Chain of Custody',
    domain: 'Cryptography',
    difficulty: 'foundation',
    estimatedMinutes: 25,
    environmentNotice: 'Isolated workstation exercise verifying file integrity.',
    objectives: [
      'Generate deterministic SHA-256 digests for release or forensic artifacts.',
      'Detect single-bit modification via checksum verification.',
      'Document verifiable custody records.',
    ],
    prerequisites: ['Local terminal access'],
    steps: [
      {
        id: 'step-ci-1',
        title: 'Hash the baseline artifact',
        instruction: 'Generate a SHA-256 digest of a sample file and save it in a verification manifest.',
        commandReference: 'sha256sum evidence.tar > evidence.sha256',
        verificationNote: 'Record the full 64-character hex digest in your custody sheet.',
      },
      {
        id: 'step-ci-2',
        title: 'Verify untouched integrity',
        instruction: 'Run verification mode against the manifest to confirm byte-for-byte fidelity.',
        commandReference: 'sha256sum -c evidence.sha256',
        verificationNote: 'Output must explicitly report OK with exit status 0.',
      },
    ],
    hints: [
      'Use sha256sum or shasum -a 256 rather than MD5 or SHA-1 for collision-resistant verification.',
    ],
    assessmentQuestion: 'Why are MD5 and SHA-1 unsuitable for modern integrity verification manifests?',
  },
  {
    id: 'lab-dfir-timeline',
    title: 'Incident Containment & Evidence Checklist',
    domain: 'Incident Response',
    difficulty: 'advanced',
    estimatedMinutes: 50,
    environmentNotice: 'Tabletop operational simulation grounded in NIST SP 800-61 phases.',
    objectives: [
      'Sequence volatile capture before destructive remediation.',
      'Coordinate credential rotation and session invalidation safely.',
      'Author a structured blameless post-incident summary.',
    ],
    prerequisites: ['Digital Forensics & Incident Response course'],
    steps: [
      {
        id: 'step-dt-1',
        title: 'Declare scope and assign incident roles',
        instruction: 'Designate Incident Commander, Technical Lead, and Communications Liaison with clear update cadence.',
        verificationNote: 'Maintain a single authoritative decision log during active response.',
      },
      {
        id: 'step-dt-2',
        title: 'Isolate affected workload without losing evidence',
        instruction: 'Apply restrictive network egress policies rather than immediately terminating compute instances.',
        verificationNote: 'Capture memory and active socket state prior to rebuild.',
      },
      {
        id: 'step-dt-3',
        title: 'Revoke compromised identities and rotate secrets',
        instruction: 'Invalidate refresh tokens, rotate API credentials, and audit IAM trust policy changes.',
        verificationNote: 'Verify no persistence mechanisms remain before restoring production traffic.',
      },
    ],
    hints: [
      'Rotating secrets before closing the initial access vector forces a second rotation.',
    ],
    assessmentQuestion: 'Which step should precede wiping a compromised server during an active investigation?',
  },
  {
    id: 'lab-siem-detection',
    title: 'Authoring a High-Signal Detection Rule',
    domain: 'Security Monitoring',
    difficulty: 'professional',
    estimatedMinutes: 40,
    environmentNotice: 'Vendor-neutral behavioral detection authoring exercise.',
    objectives: [
      'Define exact required log fields and evaluation window.',
      'Minimize benign operational noise with explicit allowlist rationale.',
      'Attach responder triage guidance and unit test cases.',
    ],
    prerequisites: ['SOC Operations, SIEM & Detection Engineering'],
    steps: [
      {
        id: 'step-sd-1',
        title: 'Specify target behavior and ATT&CK mapping',
        instruction: 'State precisely what malicious action the rule identifies and which prerequisite telemetry must exist.',
        verificationNote: 'Avoid matching solely on transient IP addresses.',
      },
      {
        id: 'step-sd-2',
        title: 'Write positive and negative validation events',
        instruction: 'Construct at least two true-positive synthetic events and two benign edge-case events.',
        verificationNote: 'Confirm the rule fires exclusively on the intended behavior.',
      },
    ],
    hints: [
      'Always document known blind spots—such as unmonitored service accounts—directly in the rule metadata.',
    ],
    assessmentQuestion: 'Why should every detection rule include synthetic negative test cases?',
  },
];

export const CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'chal-http-status',
    title: 'Access Boundary Diagnostic',
    domain: 'Web Security',
    difficulty: 'foundation',
    points: 100,
    prompt:
      'An authenticated student attempts to read another student’s private exam record. The server verifies the caller’s identity token is valid, confirms the account is active, and rejects the unauthorized object access. Which HTTP status code should the API return?',
    artifactLabel: 'Gateway Request Trace',
    artifactContent: `GET /api/exam-attempts/att_94201 HTTP/1.1\nAuthorization: Bearer <valid-student-token>\nCaller Role: student (uid: u_102)\nTarget Record Owner: u_884`,
    hint: '401 indicates missing or invalid authentication; consider the code for insufficient permission after valid authentication.',
    answerFormat: 'Three-digit HTTP status code',
  },
  {
    id: 'chal-base64-header',
    title: 'Encoded Incident Artifact',
    domain: 'Digital Forensics',
    difficulty: 'foundation',
    points: 150,
    prompt:
      'During log triage, an analyst extracts the following Base64-encoded string from a harmless training fixture. Decode it to reveal the marker phrase.',
    artifactLabel: 'Extracted Log Field',
    artifactContent: 'T0JTSURJQU4tVkFVTFRfNDQy',
    hint: 'Base64 encodes three ASCII bytes into four printable characters.',
    answerFormat: 'Decoded uppercase marker string',
  },
  {
    id: 'chal-subnet-hosts',
    title: 'Segmented CIDR Capacity',
    domain: 'Networking',
    difficulty: 'intermediate',
    points: 200,
    prompt:
      'An architect allocates the private subnet 10.42.8.0/26 exclusively for isolated forensic workstations. How many usable IPv4 host addresses are available in this subnet (excluding network and broadcast addresses)?',
    artifactLabel: 'Network Allocation Spec',
    artifactContent: 'VLAN: 410 (Forensics)\nCIDR Block: 10.42.8.0/26\nReserved: Network + Broadcast',
    hint: 'A /26 leaves 6 host bits (2^6 total addresses), then subtract 2.',
    answerFormat: 'Integer count',
  },
  {
    id: 'chal-log-anomaly',
    title: 'Correlate the Compromised Account',
    domain: 'Log Analysis',
    difficulty: 'intermediate',
    points: 250,
    prompt:
      'Inspect the synthetic authentication excerpt below. Which username experienced a successful login immediately following repeated failures from an external source IP?',
    artifactLabel: 'Synthetic Auth Excerpt (UTC)',
    artifactContent: `02:11:04 FAIL user=svc_backup src=203.0.113.44 reason=bad_cred\n02:11:05 FAIL user=svc_backup src=203.0.113.44 reason=bad_cred\n02:11:07 OK   user=m.chen     src=10.12.4.18   reason=sso_mfa\n02:11:12 FAIL user=r.patel    src=198.51.100.9 reason=bad_cred\n02:11:13 FAIL user=r.patel    src=198.51.100.9 reason=bad_cred\n02:11:14 FAIL user=r.patel    src=198.51.100.9 reason=bad_cred\n02:11:16 OK   user=r.patel    src=198.51.100.9 reason=password_only`,
    hint: 'Compare source IPs in RFC 5737 documentation ranges against OK entries lacking MFA.',
    answerFormat: 'Exact username',
  },
  {
    id: 'chal-tls-header',
    title: 'Transport Policy Identifier',
    domain: 'Cryptography',
    difficulty: 'advanced',
    points: 250,
    prompt:
      'Name the standard HTTP response header that instructs browsers to interact with a domain exclusively over HTTPS for a configured max-age period.',
    artifactLabel: 'Policy Requirement',
    artifactContent: 'Directive: Force HTTPS upgrade for 31536000 seconds including subdomains.\nExample value: max-age=31536000; includeSubDomains',
    hint: 'Its acronym is HSTS.',
    answerFormat: 'Exact HTTP header name',
  },
  {
    id: 'chal-timing-safe',
    title: 'Constant-Time Comparison Primitive',
    domain: 'Application Security',
    difficulty: 'professional',
    points: 300,
    prompt:
      'In the Node.js built-in crypto module, which function compares two equal-length Buffers without leaking prefix-match timing information?',
    artifactLabel: 'Code Review Note',
    artifactContent: 'Finding: Replacing `providedDigest === expectedDigest` in webhook HMAC verification.',
    hint: 'Format: camelCase function name from node:crypto.',
    answerFormat: 'Function name (e.g., randomBytes)',
  },
];

export const EXAMS: ExamDefinition[] = [
  {
    id: 'exam-foundation-readiness',
    title: 'Foundation Security Readiness Assessment',
    description:
      'Evaluates command-line literacy, networking fundamentals, CIA prioritization, threat modeling, and authorization boundaries.',
    difficulty: 'foundation',
    durationMinutes: 20,
    totalMarks: 25,
    passPercentage: 70,
    negativeMarking: 0,
    topics: ['Security Principles', 'Networking', 'Linux', 'Identity'],
    questionCount: 5,
    relatedPathId: 'path-foundation',
  },
  {
    id: 'exam-web-app-security',
    title: 'Web Application & API Defense Examination',
    description:
      'Timed assessment covering parameterized queries, XSS prevention, SSRF protections, CORS rules, and cryptographic integrity.',
    difficulty: 'intermediate',
    durationMinutes: 25,
    totalMarks: 30,
    passPercentage: 70,
    negativeMarking: 1,
    topics: ['OWASP', 'HTTP Security', 'Cryptography', 'API Defense'],
    questionCount: 5,
    relatedPathId: 'path-intermediate',
  },
  {
    id: 'exam-soc-operations',
    title: 'SOC Operations & Incident Response Exam',
    description:
      'Assesses detection engineering quality, volatility order, chain of custody, log triage, and structured incident containment.',
    difficulty: 'advanced',
    durationMinutes: 30,
    totalMarks: 30,
    passPercentage: 75,
    negativeMarking: 1,
    topics: ['Detection Engineering', 'Forensics', 'Incident Response', 'SIEM'],
    questionCount: 5,
    relatedPathId: 'path-advanced',
  },
  {
    id: 'exam-security-architecture',
    title: 'Enterprise Architecture & Governance Certification',
    description:
      'Capstone examination spanning cloud IAM federation, supply chain controls, authorized testing governance, and risk management.',
    difficulty: 'professional',
    durationMinutes: 30,
    totalMarks: 30,
    passPercentage: 75,
    negativeMarking: 1,
    topics: ['Cloud IAM', 'DevSecOps', 'GRC', 'Architecture'],
    questionCount: 5,
    relatedPathId: 'path-professional',
  },
];

export const CAREER_PATHWAYS: CareerPathway[] = [
  {
    id: 'career-soc-analyst',
    title: 'SOC Analyst',
    tier: 'foundation',
    summary: 'Monitor alert queues, triage suspicious authentication and endpoint events, and escalate verified incidents cleanly.',
    coreDomains: ['Log Analysis', 'TCP/IP', 'Windows & Linux Telemetry'],
    recommendedPathId: 'path-foundation',
    certifications: ['CompTIA Security+', 'Blue Team Level 1'],
    responsibilities: ['Alert validation & enrichment', 'Initial containment handoff', 'Playbook documentation'],
  },
  {
    id: 'career-appsec-engineer',
    title: 'Application Security Engineer',
    tier: 'intermediate',
    summary: 'Partner with software teams on threat modeling, secure code review, dependency governance, and API hardening.',
    coreDomains: ['OWASP Top 10', 'OAuth & Identity', 'Secure SDLC'],
    recommendedPathId: 'path-intermediate',
    certifications: ['CSSLP', 'GWAPT'],
    responsibilities: ['Design review & threat modeling', 'Remediation verification', 'Automated security gates'],
  },
  {
    id: 'career-detection-engineer',
    title: 'Detection Engineer',
    tier: 'advanced',
    summary: 'Build, test, and tune durable behavioral detection rules mapped to adversary techniques across cloud and endpoint logs.',
    coreDomains: ['SIEM Pipelines', 'MITRE ATT&CK', 'Python & SQL Analytics'],
    recommendedPathId: 'path-advanced',
    certifications: ['GCDA', 'GCIH'],
    responsibilities: ['Detection-as-code authorship', 'Telemetry coverage audits', 'False-positive reduction'],
  },
  {
    id: 'career-incident-responder',
    title: 'Digital Forensics & IR Lead',
    tier: 'advanced',
    summary: 'Direct high-pressure investigations, preserve cryptographic evidence, coordinate containment, and drive systemic remediation.',
    coreDomains: ['Memory & Disk Forensics', 'Cloud Audit Trails', 'Crisis Leadership'],
    recommendedPathId: 'path-advanced',
    certifications: ['GCFA', 'GCIH'],
    responsibilities: ['Super-timeline reconstruction', 'Evidence custody', 'Post-incident briefings'],
  },
  {
    id: 'career-pentester',
    title: 'Authorized Security Assessor',
    tier: 'advanced',
    summary: 'Execute scoped, legally authorized vulnerability assessments and penetration tests with rigorous remediation reporting.',
    coreDomains: ['Web & API Testing', 'Network Segmentation', 'Risk Reporting'],
    recommendedPathId: 'path-intermediate',
    certifications: ['OSCP', 'PNPT'],
    responsibilities: ['Rules of Engagement adherence', 'Proof-of-concept validation', 'Executive readout'],
  },
  {
    id: 'career-cloud-architect',
    title: 'Cloud Security Architect',
    tier: 'professional',
    summary: 'Design resilient multi-cloud identity, network, encryption, and governance blueprints supporting global scale.',
    coreDomains: ['Cloud IAM', 'Zero Trust Architecture', 'NIST CSF & ISO 27001'],
    recommendedPathId: 'path-professional',
    certifications: ['CCSP', 'CISSP'],
    responsibilities: ['Reference architectures', 'Enterprise risk prioritization', 'Board governance advisory'],
  },
];

export const RESOURCES: ResourceItem[] = [
  {
    id: 'res-owasp',
    title: 'OWASP Top 10 & ASVS',
    organization: 'OWASP Foundation',
    category: 'Application Security',
    summary: 'Authoritative standard defining application security verification levels and high-impact web risk categories.',
    url: 'https://owasp.org/www-project-top-ten/',
  },
  {
    id: 'res-nist-csf',
    title: 'NIST Cybersecurity Framework 2.0',
    organization: 'NIST',
    category: 'Governance & Risk',
    summary: 'Voluntary risk management guidance organizing security outcomes across Govern, Identify, Protect, Detect, Respond, and Recover.',
    url: 'https://www.nist.gov/cyberframework',
  },
  {
    id: 'res-mitre',
    title: 'MITRE ATT&CK Enterprise Matrix',
    organization: 'MITRE',
    category: 'Threat Intelligence',
    summary: 'Globally accessible knowledge base documenting real-world adversary tactics, techniques, and mitigations.',
    url: 'https://attack.mitre.org/',
  },
  {
    id: 'res-cis',
    title: 'CIS Critical Security Controls',
    organization: 'Center for Internet Security',
    category: 'Defense Baselines',
    summary: 'Prioritized prescriptive safeguards helping organizations reduce measurable cyber risk in phased implementation groups.',
    url: 'https://www.cisecurity.org/controls',
  },
  {
    id: 'res-nist-ir',
    title: 'Computer Security Incident Handling Guide',
    organization: 'NIST SP 800-61',
    category: 'Incident Response',
    summary: 'Foundational lifecycle framework covering preparation, detection, containment, eradication, recovery, and lessons learned.',
    url: 'https://csrc.nist.gov/publications/detail/sp/800-61/rev-2/final',
  },
  {
    id: 'res-rfc-tls',
    title: 'Transport Layer Security Protocol v1.3',
    organization: 'IETF RFC 8446',
    category: 'Cryptography',
    summary: 'Protocol specification detailing modern authenticated cipher suites, key schedule, and forward-secret handshakes.',
    url: 'https://datatracker.ietf.org/doc/html/rfc8446',
  },
];

export const TOTAL_LESSON_COUNT = COURSES.reduce(
  (sum, course) => sum + course.modules.reduce((mSum, mod) => mSum + mod.lessons.length, 0),
  0,
);
