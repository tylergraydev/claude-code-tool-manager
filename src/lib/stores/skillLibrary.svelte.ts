import { invoke } from '@tauri-apps/api/core';
import type { Skill, CreateSkillRequest, GlobalSkill, ProjectSkill, SkillFile, CreateSkillFileRequest } from '$lib/types';

function readSortBy(): 'name' | 'recent' {
	try {
		return localStorage.getItem('skillSortBy') === 'recent' ? 'recent' : 'name';
	} catch {
		return 'name';
	}
}

class SkillLibraryState {
	skills = $state<Skill[]>([]);
	globalSkills = $state<GlobalSkill[]>([]);
	isLoading = $state(false);
	error = $state<string | null>(null);
	searchQuery = $state('');
	/** When each skill was added (Unix ms), keyed by skill id. */
	addedDates = $state<Record<number, number>>({});
	sortBy = $state<'name' | 'recent'>(readSortBy());

	filteredSkills = $derived.by(() => {
		let result = this.skills;

		if (this.searchQuery) {
			const query = this.searchQuery.toLowerCase();
			result = result.filter(
				(s) =>
					s.name.toLowerCase().includes(query) ||
					s.description?.toLowerCase().includes(query) ||
					s.tags?.some((t) => t.toLowerCase().includes(query))
			);
		}

		// Favorites first, then by the chosen order
		return [...result].sort((a, b) => {
			if (a.isFavorite !== b.isFavorite) {
				return a.isFavorite ? -1 : 1;
			}
			if (this.sortBy === 'recent') {
				const diff = (this.addedDates[b.id] ?? 0) - (this.addedDates[a.id] ?? 0);
				if (diff !== 0) return diff;
			}
			return a.name.localeCompare(b.name);
		});
	});

	async load() {
		this.isLoading = true;
		this.error = null;
		try {
			this.skills = await invoke<Skill[]>('get_all_skills');
		} catch (e) {
			this.error = String(e);
			console.error('Failed to load skills:', e);
		} finally {
			this.isLoading = false;
		}
	}

	async loadAddedDates() {
		try {
			this.addedDates = await invoke<Record<number, number>>('get_skill_added_dates');
		} catch (e) {
			console.error('Failed to load skill added dates:', e);
		}
	}

	setSortBy(sortBy: 'name' | 'recent') {
		this.sortBy = sortBy;
		try {
			localStorage.setItem('skillSortBy', sortBy);
		} catch {
			// localStorage unavailable
		}
	}

	async loadGlobalSkills() {
		try {
			this.globalSkills = await invoke<GlobalSkill[]>('get_global_skills');
		} catch (e) {
			console.error('Failed to load global skills:', e);
		}
	}

	async create(request: CreateSkillRequest): Promise<Skill> {
		const skill = await invoke<Skill>('create_skill', { skill: request });
		this.skills = [...this.skills, skill];
		return skill;
	}

	async update(id: number, request: CreateSkillRequest): Promise<Skill> {
		const skill = await invoke<Skill>('update_skill', { id, skill: request });
		this.skills = this.skills.map((s) => (s.id === id ? skill : s));
		return skill;
	}

	async delete(id: number): Promise<void> {
		await invoke('delete_skill', { id });
		this.skills = this.skills.filter((s) => s.id !== id);
	}

	async addGlobalSkill(skillId: number): Promise<void> {
		await invoke('add_global_skill', { skillId });
		await this.loadGlobalSkills();
	}

	async removeGlobalSkill(skillId: number): Promise<void> {
		await invoke('remove_global_skill', { skillId });
		await this.loadGlobalSkills();
	}

	async toggleGlobalSkill(id: number, enabled: boolean): Promise<void> {
		await invoke('toggle_global_skill', { id, enabled });
		await this.loadGlobalSkills();
	}

	async assignToProject(projectId: number, skillId: number): Promise<void> {
		await invoke('assign_skill_to_project', { projectId, skillId });
	}

	async removeFromProject(projectId: number, skillId: number): Promise<void> {
		await invoke('remove_skill_from_project', { projectId, skillId });
	}

	async toggleProjectSkill(assignmentId: number, enabled: boolean): Promise<void> {
		await invoke('toggle_project_skill', { assignmentId, enabled });
	}

	async getProjectSkills(projectId: number): Promise<ProjectSkill[]> {
		return await invoke<ProjectSkill[]>('get_project_skills', { projectId });
	}

	getSkillById(id: number): Skill | undefined {
		return this.skills.find((s) => s.id === id);
	}

	updateSkill(skill: Skill): void {
		this.skills = this.skills.map((s) => (s.id === skill.id ? skill : s));
	}

	setSearch(query: string) {
		this.searchQuery = query;
	}

	// Skill Files (references, assets, scripts)
	async getSkillFiles(skillId: number): Promise<SkillFile[]> {
		return await invoke<SkillFile[]>('get_skill_files', { skillId });
	}

	async createSkillFile(request: CreateSkillFileRequest): Promise<SkillFile> {
		return await invoke<SkillFile>('create_skill_file', { file: request });
	}

	async updateSkillFile(id: number, name: string, content: string): Promise<SkillFile> {
		return await invoke<SkillFile>('update_skill_file', { id, name, content });
	}

	async deleteSkillFile(id: number): Promise<void> {
		await invoke('delete_skill_file', { id });
	}
}

export const skillLibrary = new SkillLibraryState();
