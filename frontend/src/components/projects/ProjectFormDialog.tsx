import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/common/Field";

import { api, errorMessage, useApiMutation } from "@/lib/services";
import { splitList } from "@/lib/format";

import type { Project, ProjectCreate, ProjectStatus } from "@/types";

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
}

const emptyProject: ProjectCreate = {
  name: "",
  description: "",
  repository_url: "",
  local_path: "",
  languages: [],
  frameworks: [],
  status: "active",
};

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
}: ProjectFormDialogProps) {
  const [form, setForm] = useState<ProjectCreate>(() =>
    project
      ? {
          name: project.name,
          description: project.description,
          repository_url: project.repository_url,
          local_path: project.local_path,
          languages: project.languages,
          frameworks: project.frameworks,
          status: project.status,
        }
      : emptyProject
  );

  const [languages, setLanguages] = useState(
    project?.languages.join(", ") ?? ""
  );

  const [frameworks, setFrameworks] = useState(
    project?.frameworks.join(", ") ?? ""
  );

  const [nameError, setNameError] = useState("");

  const save = useApiMutation(
    (body: ProjectCreate) =>
      project
        ? api.updateProject(project.id, body)
        : api.createProject(body),
    ["projects"]
  );

  const updateField = <K extends keyof ProjectCreate>(
    key: K,
    value: ProjectCreate[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const submit = () => {
    const trimmedName = form.name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setNameError("Name must contain between 2 and 80 characters.");
      return;
    }

    setNameError("");

    const body: ProjectCreate = {
      ...form,
      name: trimmedName,
      description: form.description.trim(),
      repository_url: form.repository_url.trim(),
      local_path: form.local_path.trim(),
      languages: splitList(languages),
      frameworks: splitList(frameworks),
    };

    save.mutate(body, {
      onSuccess: () => {
        toast.success(project ? "Project updated" : "Project created");
        onOpenChange(false);
      },
      onError: (error) => {
        toast.error(errorMessage(error));
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="project-form-dialog"
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>
            {project ? "Edit project" : "Create project"}
          </DialogTitle>

          <DialogDescription>
            Register a repository and provide the context DevFlow needs to
            manage its development tasks.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <Field label="Project name" error={nameError}>
            <Input
              data-testid="project-form-name-input"
              value={form.name}
              maxLength={80}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="My project"
            />
          </Field>

          <Field label="Description">
            <Textarea
              data-testid="project-form-description-input"
              value={form.description}
              maxLength={500}
              rows={3}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="What are you building?"
            />
          </Field>

          <Field label="Repository URL">
            <Input
              data-testid="project-form-repository-input"
              value={form.repository_url}
              maxLength={300}
              onChange={(event) =>
                updateField("repository_url", event.target.value)
              }
              placeholder="https://github.com/username/repository"
            />
          </Field>

          <Field label="Local project path">
            <Input
              data-testid="project-form-local-path-input"
              value={form.local_path}
              maxLength={300}
              onChange={(event) =>
                updateField("local_path", event.target.value)
              }
              placeholder="C:\Projects\my-project"
            />
          </Field>

          <Field label="Languages" hint="Separate multiple values with commas.">
            <Input
              data-testid="project-form-languages-input"
              value={languages}
              onChange={(event) => setLanguages(event.target.value)}
              placeholder="Python, TypeScript"
            />
          </Field>

          <Field label="Frameworks" hint="Separate multiple values with commas.">
            <Input
              data-testid="project-form-frameworks-input"
              value={frameworks}
              onChange={(event) => setFrameworks(event.target.value)}
              placeholder="FastAPI, React"
            />
          </Field>

          <Field label="Project status">
            <select
              data-testid="project-form-status-select"
              value={form.status}
              onChange={(event) =>
                updateField("status", event.target.value as ProjectStatus)
              }
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={save.isPending}
          >
            Cancel
          </Button>

          <Button
            data-testid="project-form-submit-button"
            onClick={submit}
            disabled={save.isPending}
          >
            {save.isPending
              ? "Saving..."
              : project
                ? "Save changes"
                : "Create project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
