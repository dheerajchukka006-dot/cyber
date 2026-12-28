export const VISUAL_ASSETS = {
  hero: '/src/assets/images/hero_obsidian_monolith_1798457195498.jpg',
  datacenter: '/src/assets/images/domain_datacenter_vault_1798457196199.jpg',
  forensics: '/src/assets/images/lab_forensics_chamber_1798457196366.jpg',
  architecture: '/src/assets/images/path_network_architecture_1798457196821.jpg',
  exam: '/src/assets/images/exam_vault_hall_1798457199036.jpg',
  emblem: '/src/assets/images/cert_obsidian_emblem_1798457197823.jpg',
} as const;

export type VisualSlot = keyof typeof VISUAL_ASSETS;
