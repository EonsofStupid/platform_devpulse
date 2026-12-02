<!-- @file Named connection and explicit model selection; no network work on render. -->
<script lang="ts">
import { Button } from "@devpulse/coldlight/components/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "@devpulse/coldlight/components/select";
import { Text } from "@devpulse/coldlight/components/text";
import { StatusDot } from "@devpulse/coldlight/components/status-dot";
import { fill } from "#lib/sys/copy/index.js";
import type { EndpointPickerProps } from "./endpoint-picker.types.js";

let { copy, connectionCopy, connections, busy, onStart }: EndpointPickerProps = $props();
let selected = $state("");
let selectedModel = $state("");
const connection = $derived(connections.find((item) => item.id === selected));
const models = $derived(connection?.check?.models ?? []);
const model = $derived(models.some((item) => item.id === selectedModel) ? selectedModel : "");
const connectionStatus = $derived(!connection?.check ? "pending" : connection.check.error ? "failed" : "ready");
const checkedSummary = $derived(
	connection?.check && !connection.check.error
		? fill(connectionCopy.checked, {
				count: String(connection.check.models.length),
				time: new Date(connection.check.checkedAtMs).toLocaleString(),
			})
		: null,
);
</script>

<section class="flex flex-col gap-2" aria-label={copy.title}>
    <Text size="xs" weight="semibold">{copy.title}</Text>
    <Select value={connection?.id ?? ""} onValueChange={(value) => { selected = value; selectedModel = ""; }} disabled={busy || connections.length === 0}>
        <SelectTrigger aria-label={copy.connection}>{connection?.label ?? copy.connection}</SelectTrigger>
        <SelectContent>
            {#each connections as item (item.id)}<SelectItem value={item.id}>{item.label}</SelectItem>{/each}
        </SelectContent>
    </Select>
    {#if connection}
        <div role="status" aria-live="polite" aria-atomic="true" class="flex items-center gap-2">
            <StatusDot status={connectionStatus} />
            {#if connection.check?.error}
                <Text size="xs">{connection.check.error}</Text>
            {:else if checkedSummary}
                <Text size="xs">{checkedSummary}</Text>
            {:else}
                <Text size="xs" color="muted">{connectionCopy.unchecked}</Text>
            {/if}
        </div>
    {/if}
    <Select value={model} onValueChange={(value) => selectedModel = value} disabled={busy || models.length === 0}>
        <SelectTrigger aria-label={copy.model}>{model || copy.model}</SelectTrigger>
        <SelectContent>
            {#each models as item (item.id)}<SelectItem value={item.id}>{item.id}</SelectItem>{/each}
        </SelectContent>
    </Select>
    {#if models.length === 0}<Text size="xs" color="muted">{copy.empty}</Text>{/if}
    <Text size="xs" color="muted">{copy.disclosure}</Text>
    <Button size="sm" variant="secondary" disabled={busy || !connection || !model} onclick={() => { if (connection && model) void onStart(connection, model); }}>{copy.start}</Button>
</section>
