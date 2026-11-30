import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { resetTournament, type ControlState } from "@/lib/control/engine";

export function ResetTournament({ update, saving, onReset }: {
  update: (fn: (state: ControlState) => ControlState) => Promise<void>;
  saving: boolean;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [keepTeams, setKeepTeams] = useState(true);
  const [confirmation, setConfirmation] = useState("");
  const reset = async () => {
    if (saving || confirmation !== "RESET") return;
    try {
      await update((state) => resetTournament(state, keepTeams));
      setOpen(false);
      onReset();
    } catch (error) { toast.error((error as Error).message); }
  };
  return <AlertDialog open={open} onOpenChange={(value) => { setOpen(value); setConfirmation(""); setKeepTeams(true); }}>
    <AlertDialogTrigger asChild>
      <Button variant="outline" disabled={saving} className="border-destructive/40 bg-transparent text-primary-foreground hover:bg-destructive/15"><RotateCcw size={16} />Reset tournament</Button>
    </AlertDialogTrigger>
    <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg border-primary-foreground/20 bg-control-background text-primary-foreground">
      <AlertDialogHeader>
        <AlertDialogTitle>Reset tournament?</AlertDialogTitle>
        <AlertDialogDescription className="text-primary-foreground/70">This permanently clears the shared draw, raffle progress, match results, timers, time changes and match history for every organiser. It cannot be undone.</AlertDialogDescription>
      </AlertDialogHeader>
      <fieldset className="space-y-3 text-sm">
        <legend className="mb-2 font-semibold">Team list</legend>
        <label className="flex items-start gap-3"><input type="radio" name="reset-teams" checked={keepTeams} onChange={() => setKeepTeams(true)} className="mt-1 accent-primary" /><span>Keep teams and named squads</span></label>
        <label className="flex items-start gap-3"><input type="radio" name="reset-teams" checked={!keepTeams} onChange={() => setKeepTeams(false)} className="mt-1 accent-primary" /><span>Clear the Control Centre team list too</span></label>
      </fieldset>
      <p className="border-l-2 border-accent pl-3 text-sm text-primary-foreground/70">Cup sign-ups, player details and payments stay untouched. The event date and first kick-off stay the same. You can import Cup sign-ups again after resetting.</p>
      <label className="text-sm font-semibold">Type RESET to confirm<input autoComplete="off" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className="mt-2 block w-full rounded-md border border-primary-foreground/20 bg-primary-foreground/5 px-3 py-2 text-primary-foreground focus:outline-accent" /></label>
      <AlertDialogFooter className="gap-2">
        <AlertDialogCancel className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">Cancel</AlertDialogCancel>
        <Button variant="destructive" disabled={saving || confirmation !== "RESET"} onClick={reset}><RotateCcw size={16} />Confirm reset</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}