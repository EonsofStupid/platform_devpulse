/** Explicit connection/model choice and the person's Start action control Chat creation. */
import "@devpulse/coldlight/index.css";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import EndpointPicker from "./EndpointPicker.svelte";
import type { EndpointPickerProps } from "./endpoint-picker.types.js";

function props(): EndpointPickerProps {
	return {
		copy: {
			title: "Saved connection chat",
			connection: "Connection",
			model: "Model",
			start: "Start chat",
			stop: "Stop response",
			new_local: "New local chat",
			empty: "Check models in Your AI",
			disclosure: "This conversation is sent to your server.",
			read_only: "Archived",
		},
		connectionCopy: {
			title: "Saved endpoints",
			description: "Check model discovery only.",
			unavailable: "Unavailable",
			empty: "No saved endpoints",
			add: "Add",
			edit: "Edit",
			name: "Name",
			provider: "Provider",
			endpoint: "Endpoint",
			credential: "Credential",
			keep_key: "Keep key",
			replace_key: "Replace key",
			clear_key: "Clear key",
			key: "Key",
			key_hint: "Saved securely",
			key_saved: "Key saved",
			save: "Save",
			cancel: "Cancel",
			check: "Check models",
			unchecked: "Not checked",
			checked: "Model list received: {count} at {time}",
			remove: "Remove",
			remove_confirm: "Remove {name}?",
			try_description: "Test a model",
			try_prompt: "Answer briefly",
			try_model: "Test model",
			try_action: "Try model",
			try_answered: "Model {model} answered at {time}",
		},
		connections: [
			{
				id: "remote",
				revision: 4,
				label: "Workshop",
				endpoint: "https://example.invalid/custom/v1",
				provider: "ollama",
				hasCredential: false,
				textTest: null,
				check: { checkedAtMs: 1, error: null, models: [{ id: "chosen-model", ownedBy: null }] },
			},
		],
		busy: false,
		onStart: vi.fn(),
	};
}
it("requires explicit choices and sends their unchanged saved identity only on Start", async () => {
	const p = props();
	const screen = await render(EndpointPicker, { props: p });
	expect(p.onStart).not.toHaveBeenCalled();
	await expect.element(screen.getByRole("button", { name: "Start chat" })).toBeDisabled();
	await screen.getByRole("combobox", { name: "Connection", exact: true }).click();
	await screen.getByRole("option", { name: "Workshop", exact: true }).click();
	await expect.element(screen.getByRole("button", { name: "Start chat" })).toBeDisabled();
	await screen.getByRole("combobox", { name: "Model", exact: true }).click();
	await screen.getByRole("option", { name: "chosen-model", exact: true }).click();
	expect(p.onStart).not.toHaveBeenCalled();
	await screen.getByRole("button", { name: "Start chat" }).click();
	expect(p.onStart).toHaveBeenCalledExactlyOnceWith(p.connections[0], "chosen-model");
});
it("shows setup guidance and cannot start without advertised models", async () => {
	const p = props();
	p.connections = [];
	const screen = await render(EndpointPicker, { props: p });
	await expect.element(screen.getByText("Check models in Your AI")).toBeVisible();
	await expect.element(screen.getByRole("button", { name: "Start chat" })).toBeDisabled();
	expect(p.onStart).not.toHaveBeenCalled();
});

it("shows successful model-list evidence without implying inference readiness", async () => {
	const p = props();
	const screen = await render(EndpointPicker, { props: p });
	await screen.getByRole("combobox", { name: "Connection", exact: true }).click();
	await screen.getByRole("option", { name: "Workshop", exact: true }).click();
	await expect.element(screen.getByRole("status")).toHaveTextContent(`Model list received: 1 at ${new Date(1).toLocaleString()}`);
	await expect.element(document.querySelector<HTMLElement>('[data-status="ready"]')).toBeInTheDocument();
	await expect.element(screen.getByRole("status")).not.toHaveTextContent("inference ready");
});

it("shows the backend's safe connection failure in the picker", async () => {
	const p = props();
	p.connections[0].check = { checkedAtMs: 1, error: "Endpoint refused the connection", models: [] };
	const screen = await render(EndpointPicker, { props: p });
	await screen.getByRole("combobox", { name: "Connection", exact: true }).click();
	await screen.getByRole("option", { name: "Workshop", exact: true }).click();
	await expect.element(screen.getByRole("status")).toHaveTextContent("Endpoint refused the connection");
	await expect.element(document.querySelector<HTMLElement>('[data-status="failed"]')).toBeInTheDocument();
});

it("marks an unchecked saved connection as pending", async () => {
	const p = props();
	p.connections[0].check = null;
	const screen = await render(EndpointPicker, { props: p });
	await screen.getByRole("combobox", { name: "Connection", exact: true }).click();
	await screen.getByRole("option", { name: "Workshop", exact: true }).click();
	await expect.element(screen.getByRole("status")).toHaveTextContent("Not checked");
	await expect.element(document.querySelector<HTMLElement>('[data-status="pending"]')).toBeInTheDocument();
	await screen.rerender({ connections: props().connections });
	await expect.element(screen.getByRole("status")).toHaveTextContent(`Model list received: 1 at ${new Date(1).toLocaleString()}`);
	await expect.element(document.querySelector<HTMLElement>('[data-status="ready"]')).toBeInTheDocument();
	await screen.rerender({ connections: [{ ...p.connections[0], check: { checkedAtMs: 2, error: "Endpoint unavailable", models: [] } }] });
	await expect.element(screen.getByRole("status")).toHaveTextContent("Endpoint unavailable");
	await expect.element(document.querySelector<HTMLElement>('[data-status="failed"]')).toBeInTheDocument();
});
