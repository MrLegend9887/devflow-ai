
import { useState } from "react";
import {
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plug,
  RefreshCw,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Panel,
  PageHeader,
  ProviderLogo,
  StatusPill,
  Toggle,
} from "@/components/common/ui-kit";
import { api, errorMessage, useProviders } from "@/lib/services";
import type { Provider } from "@/types";

function ProviderCard({
  provider,
  onRefresh,
}: {
  provider: Provider;
  onRefresh: () => void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);

  const isImplemented =
  provider.provider_type === "anthropic" ||
  provider.provider_type === "mock";

  const isMock = provider.provider_type === "mock";

  const status =
  provider.status === "connected"
    ? { label: "Connected", tone: "green" as const }
    : provider.status === "simulated"
      ? { label: "Simulated", tone: "violet" as const }
      : provider.status === "invalid"
        ? { label: "Invalid key", tone: "red" as const }
        : { label: "Not configured", tone: "zinc" as const };

  async function saveKey() {
    if (!apiKey.trim()) {
      toast.error("Enter an API key first.");
      return;
    }

    setBusy(true);
    try {
      await api.setProviderKey(provider.id, apiKey.trim());
      setApiKey("");
      setShowKey(false);
      toast.success(`${provider.name} API key saved.`);
      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function removeKey() {
    if (!window.confirm(`Remove the saved ${provider.name} API key?`)) {
      return;
    }

    setBusy(true);
    try {
      await api.removeProviderKey(provider.id);
      toast.success("API key removed.");
      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function testConnection() {
    setBusy(true);
    try {
      const result = await api.testProvider(provider.id);

      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }

      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggleProvider(enabled: boolean) {
    setBusy(true);
    try {
      await api.setProviderEnabled(provider.id, enabled);
      toast.success(
        `${provider.name} ${enabled ? "enabled" : "disabled"}.`,
      );
      onRefresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="p-4" testId={`provider-card-${provider.provider_type}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <ProviderLogo type={provider.provider_type} size={42} />
          <div>
            <h2 className="text-sm font-semibold">{provider.name}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {provider.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <StatusPill tone={status.tone} label={status.label} />
          <Toggle
            checked={provider.is_enabled}
            onChange={toggleProvider}
            disabled={busy}
            testId={`provider-toggle-${provider.provider_type}`}
            label={`Enable ${provider.name}`}
          />
        </div>
      </div>

    {!isMock && (
      <div className="mt-5 border-t border-border pt-4">
        <label
          htmlFor={`key-${provider.id}`}
          className="mb-2 block text-xs font-medium text-muted-foreground"
        >
          API key
        </label>

        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <KeyRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={`key-${provider.id}`}
              type={showKey ? "text" : "password"}
              autoComplete="off"
              placeholder={
                provider.key_hint
                  ? `Saved key ending in ${provider.key_hint}`
                  : "Enter API key"
              }
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              className="pl-9 pr-10 font-mono text-xs"
              disabled={busy}
              data-testid={`provider-key-input-${provider.provider_type}`}
            />
            <button
              type="button"
              onClick={() => setShowKey((value) => !value)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showKey ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>

          <Button
            onClick={saveKey}
            disabled={busy || !apiKey.trim()}
            size="sm"
          >
            Save key
          </Button>
        </div>

        {provider.key_hint && (
          <p className="mt-2 text-xs text-muted-foreground">
            A credential is stored. The full key is never retrieved by this
            page.
          </p>
        )}
      </div>
    )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={testConnection}
          disabled={busy || !isImplemented || (!isMock && !provider.key_hint)}
          title={
            !isImplemented
              ? "Live integration is not implemented yet."
              : undefined
          }
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Wifi className="size-3.5" />
          )}
          Test connection
        </Button>

      {!isMock && (
        <Button
          size="sm"
          variant="ghost"
          onClick={removeKey}
          disabled={busy || !provider.key_hint}
        >
          <Trash2 className="size-3.5" />
          Remove key
        </Button>
      )}
      </div>

      {!isImplemented && (
        <p className="mt-3 flex items-center gap-2 text-xs text-amber-500">
          <CircleAlert className="size-3.5" />
          Live integration not implemented yet.
        </p>
      )}

      {isMock && (
        <p className="mt-3 text-xs text-violet-400">
          Simulated provider. Uses local deterministic responses and no external AI API.
        </p>
      )}

      {provider.last_check_message && (
        <p className="mt-3 text-xs text-muted-foreground">
          Last test: {provider.last_check_message}
        </p>
      )}
    </Panel>
  );
}

export default function Providers() {
  const { data = [], isLoading, isError, refetch } = useProviders();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Providers"
        description="Manage AI provider credentials and connectivity."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetch()}
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Panel className="p-4">
          <p className="text-xs text-muted-foreground">Total providers</p>
          <p className="mt-2 text-2xl font-semibold">{data.length}</p>
        </Panel>
        <Panel className="p-4">
          <p className="text-xs text-muted-foreground">Connected</p>
          <p className="mt-2 text-2xl font-semibold">
            {data.filter((provider) => provider.status === "connected").length}
          </p>
        </Panel>
        <Panel className="p-4">
          <p className="text-xs text-muted-foreground">Enabled</p>
          <p className="mt-2 text-2xl font-semibold">
            {data.filter((provider) => provider.is_enabled).length}
          </p>
        </Panel>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading providers...</p>
      ) : isError ? (
        <div className="text-sm text-destructive">
          Could not load providers.
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : data.length === 0 ? (
        <Panel className="p-8 text-center">
          <Plug className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-sm">No providers found.</p>
        </Panel>
      ) : (
        <div className="grid gap-4">
          {data.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              onRefresh={() => void refetch()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
