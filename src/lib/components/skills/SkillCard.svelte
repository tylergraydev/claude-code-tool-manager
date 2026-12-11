<script lang="ts">
	import type { Skill } from '$lib/types';
	import { Sparkles, MoreVertical, Edit, Trash2, Heart, ChevronDown } from 'lucide-svelte';
	import { i18n } from '$lib/i18n';

	type Props = {
		skill: Skill;
		/** When the skill was added (Unix ms), if known. */
		addedAt?: number;
		showActions?: boolean;
		onEdit?: (skill: Skill) => void;
		onDelete?: (skill: Skill) => void;
		onFavoriteToggle?: (skill: Skill, favorite: boolean) => void;
	};

	let {
		skill,
		addedAt,
		showActions = true,
		onEdit,
		onDelete,
		onFavoriteToggle
	}: Props = $props();

	let showMenu = $state(false);
	let expanded = $state(false);
	const detailsId = `skill-details-${skill.id}`;

	const addedLabel = $derived(
		addedAt
			? i18n.t('skill.addedOn', {
					date: new Date(addedAt).toLocaleDateString(i18n.locale, {
						year: 'numeric',
						month: 'short',
						day: 'numeric'
					})
				})
			: ''
	);
	let menuAbove = $state(false);
	let menuButton: HTMLButtonElement;

	function closeMenu() {
		showMenu = false;
	}

	function toggleMenu(e: MouseEvent) {
		e.stopPropagation();
		if (!showMenu) {
			const rect = menuButton.getBoundingClientRect();
			const spaceBelow = window.innerHeight - rect.bottom;
			const menuHeight = 120;
			menuAbove = spaceBelow < menuHeight;
		}
		showMenu = !showMenu;
	}
</script>

<svelte:window onclick={closeMenu} />

<div class="card group relative hover:shadow-md transition-all duration-200">
	<div class="flex items-start gap-3">
		<div class="flex-shrink-0 w-10 h-10 rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-400 flex items-center justify-center">
			<Sparkles class="w-5 h-5" />
		</div>

		<div class="flex-1 min-w-0">
			<div class="flex items-center gap-2">
				<h3 class="font-medium text-gray-900 dark:text-white truncate">
					{skill.name}
				</h3>
				{#if skill.source === 'auto-detected'}
					<span
						class="inline-flex flex-shrink-0 items-center whitespace-nowrap px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 cursor-help"
						title={skill.sourcePath ? `Source: ${skill.sourcePath}` : 'Auto-detected from filesystem'}
					>
						{i18n.t('common.auto')}
					</span>
				{/if}
			</div>

			{#if skill.description}
				<p
					id={detailsId}
					class="text-sm text-gray-500 dark:text-gray-400 mt-1 {expanded ? 'whitespace-pre-line' : 'line-clamp-2'}"
				>
					{skill.description}
				</p>
			{/if}
			{#if expanded && addedLabel}
				<p class="text-xs text-gray-400 dark:text-gray-500 mt-2">{addedLabel}</p>
			{/if}

			<div class="flex items-center gap-1.5 mt-2 flex-wrap">
				{#if skill.allowedTools && skill.allowedTools.length > 0}
					<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400">
						{skill.allowedTools.length} tool{skill.allowedTools.length !== 1 ? 's' : ''}
					</span>
				{/if}

				{#if skill.disableModelInvocation}
					<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
						{i18n.t('skill.manualOnly')}
					</span>
				{/if}

				{#if skill.tags && skill.tags.length > 0}
					{#each skill.tags.slice(0, 2) as tag}
						<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
							{tag}
						</span>
					{/each}
					{#if skill.tags.length > 2}
						<span class="text-xs text-gray-400">+{skill.tags.length - 2}</span>
					{/if}
				{/if}
			</div>
		</div>

		{#if showActions}
			<div class="flex items-center gap-1">
				<button
					onclick={(e) => {
						e.stopPropagation();
						expanded = !expanded;
					}}
					class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
					aria-expanded={expanded}
					aria-controls={detailsId}
					title={expanded ? i18n.t('skill.hideDetails') : i18n.t('skill.showDetails')}
					aria-label={expanded ? i18n.t('skill.hideDetails') : i18n.t('skill.showDetails')}
				>
					<ChevronDown class="w-4 h-4 transition-transform duration-150 {expanded ? 'rotate-180' : ''}" />
				</button>
				{#if onFavoriteToggle}
					<button
						onclick={(e) => {
							e.stopPropagation();
							onFavoriteToggle(skill, !skill.isFavorite);
						}}
						class="p-1.5 rounded-lg transition-colors {skill.isFavorite
							? 'text-rose-500 hover:text-rose-600'
							: 'text-gray-300 hover:text-rose-400 dark:text-gray-600 dark:hover:text-rose-400'}"
						title={skill.isFavorite ? i18n.t('mcp.removeFromFavorites') : i18n.t('mcp.addToFavorites')}
					>
						<Heart class="w-4 h-4" fill={skill.isFavorite ? 'currentColor' : 'none'} />
					</button>
				{/if}
				<div class="relative">
					<button
						bind:this={menuButton}
						onclick={toggleMenu}
						class="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
					>
						<MoreVertical class="w-4 h-4" />
					</button>

					{#if showMenu}
						<div
							class="absolute right-0 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-10
								{menuAbove ? 'bottom-full mb-1' : 'top-full mt-1'}"
							onclick={(e) => e.stopPropagation()}
						>
							{#if onEdit}
								<button
									onclick={() => {
										onEdit(skill);
										closeMenu();
									}}
									class="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
								>
									<Edit class="w-4 h-4" />
									{i18n.t('common.edit')}
								</button>
							{/if}
							{#if onDelete}
								<button
									onclick={() => {
										onDelete(skill);
										closeMenu();
									}}
									class="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
								>
									<Trash2 class="w-4 h-4" />
									{i18n.t('common.delete')}
								</button>
							{/if}
						</div>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>
