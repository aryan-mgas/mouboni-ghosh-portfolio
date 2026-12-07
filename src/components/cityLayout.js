// The six original modeled buildings plus three dedicated CV-section buildings.
export const CITY_BUILDINGS = [
  { key: 'objective', section: 'about', label: ['ABOUT ME'], detail: 'EXCHANGE · CAFE', model: 'B1', position: [-4.25, -2.62], size: [2.55, 2.65, 2.15], color: '#ff58cf', facing: 0 },
  { key: 'academic', section: 'education', label: ['ACADEMIC', 'QUALIFICATIONS'], model: 'B2', position: [-1.45, -2.68], size: [2.05, 2.20, 2.00], color: '#ffe066', facing: 0 },
  { key: 'internship', section: 'experience', label: ['INTERNSHIP', 'EXPERIENCE'], model: 'B3', position: [4.20, -2.60], size: [2.55, 2.45, 2.10], color: '#ff6259', facing: 0 },
  { key: 'projects', section: 'projects', label: ['PROJECTS'], model: 'B4', position: [4.20, 2.55], size: [2.25, 2.05, 1.85], color: '#ff8be4', facing: Math.PI },
  { key: 'languages', section: 'languages', label: ['LANGUAGES'], model: 'B5', position: [-4.15, 2.55], size: [2.65, 2.85, 2.20], color: '#74e8b1', facing: Math.PI },
  { key: 'skills', section: 'skills', label: ['TECHNICAL SKILLS'], model: 'B6', position: [1.45, 2.58], size: [2.10, 2.40, 1.90], color: '#48edff', facing: Math.PI },
  { key: 'certifications', section: 'certifications', label: ['CERTIFICATIONS'], position: [-6.85, -4.92], size: [1.55, 2.65, 1.75], color: '#c39aff', facing: 0, style: 'archives' },
  { key: 'soft-skills', section: 'softSkills', label: ['SOFT SKILLS'], position: [6.85, -4.92], size: [1.55, 2.65, 1.75], color: '#ff8ebc', facing: 0, style: 'studio' },
  { key: 'achievements', section: 'achievements', label: ['ACHIEVEMENTS'], position: [0, -5.20], size: [2.65, 2.65, 1.72], color: '#70ede1', facing: 0, style: 'gallery' }
];

export const CITY_BOUNDS = { minX: -8, maxX: 8, minZ: -6.5, maxZ: 6.5 };

export function getBuildingWorldFootprint(building) {
  const rotatedSideways = Math.abs(Math.sin(building.facing)) > .5;
  return rotatedSideways
    ? [building.size[2], building.size[0]]
    : [building.size[0], building.size[2]];
}
