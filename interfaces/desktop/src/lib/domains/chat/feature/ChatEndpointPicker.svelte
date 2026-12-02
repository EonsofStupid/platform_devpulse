<!-- @feature Endpoint chat actions use saved kernel connection identities. -->
<script lang="ts">
import { onMount } from "svelte";
import { projectsState } from "#lib/domains/app/projects/index.js";
import { providersState } from "#lib/domains/app/providers/index.js";
import { copyState } from "#lib/sys/copy/index.js";
import { chatState } from "../data-access/chat.state.svelte.js";
import { EndpointPicker } from "../ui/endpoint-picker/index.js";

onMount(() => providersState.start());

const copy = $derived(copyState.catalog?.chat.endpoints);
const endpointCopy = $derived(copyState.catalog?.onboarding.your_ai.endpoints);
const connections = $derived(
	(providersState.current?.connections?.items ?? []).filter((connection) =>
		providersState.connectionOptions.some(
			(option) => option.provider === connection.provider && option.supportsTextTest,
		),
	),
);
</script>
{#if copy && endpointCopy}
    <EndpointPicker {copy} connectionCopy={endpointCopy} {connections} busy={!projectsState.activeProjectId || providersState.busy || chatState.sending || chatState.isGenerating} onStart={(connection, model) => chatState.startEndpoint(connection, model)} />
{/if}
