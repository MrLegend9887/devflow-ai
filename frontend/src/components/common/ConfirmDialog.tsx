import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/** Confirmation modal. If `typeToConfirm` is set the user must type it before confirming (sensitive actions). */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = "Confirm", destructive, onConfirm, pending, typeToConfirm, children, testId = "confirm-dialog" }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: ReactNode; confirmLabel?: string;
  destructive?: boolean; onConfirm: () => void; pending?: boolean; typeToConfirm?: string; children?: ReactNode; testId?: string;
}) {
  const [typed, setTyped] = useState("");
  const blocked = !!typeToConfirm && typed.trim() !== typeToConfirm;
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setTyped(""); }}>
      <DialogContent data-testid={testId} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {typeToConfirm && (
          <div className="space-y-1.5">
            <p className="text-[12px] text-muted-foreground">Type <span className="font-mono text-foreground">{typeToConfirm}</span> to confirm</p>
            <Input data-testid={`${testId}-type-input`} value={typed} onChange={(e) => setTyped(e.target.value)} className="font-mono" />
          </div>
        )}
        <DialogFooter>
          <Button data-testid={`${testId}-cancel`} variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid={`${testId}-confirm`} variant={destructive ? "destructive" : "default"} disabled={blocked || pending} onClick={onConfirm}>
            {pending ? "Working…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
