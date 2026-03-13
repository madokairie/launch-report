import { LaunchProject } from './types';

const KEY = 'launchreport_projects';

function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}

function load(): LaunchProject[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(projects: LaunchProject[]): void {
  localStorage.setItem(KEY, JSON.stringify(projects));
}

export function getProjects(): LaunchProject[] {
  return load().sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getProject(id: string): LaunchProject | null {
  return load().find(p => p.id === id) || null;
}

export function saveProject(data: Omit<LaunchProject, 'id' | 'createdAt' | 'updatedAt'>): LaunchProject {
  const projects = load();
  const now = new Date().toISOString();
  const project: LaunchProject = {
    ...data,
    id: uid(),
    createdAt: now,
    updatedAt: now,
  };
  projects.push(project);
  save(projects);
  return project;
}

export function updateProject(id: string, updates: Partial<LaunchProject>): LaunchProject | null {
  const projects = load();
  const idx = projects.findIndex(p => p.id === id);
  if (idx === -1) return null;
  projects[idx] = { ...projects[idx], ...updates, updatedAt: new Date().toISOString() };
  save(projects);
  return projects[idx];
}

export function deleteProject(id: string): void {
  const projects = load().filter(p => p.id !== id);
  save(projects);
}
