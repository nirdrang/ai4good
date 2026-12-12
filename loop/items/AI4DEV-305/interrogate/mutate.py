import os, re, subprocess, sys
W = "/home/user/ai4good/"
P = "src/components/project-page/"
M = {
 "1a-repo-vetted-hidden-from-outsiders": ("AT-010.24", [
   (P+"Identity.tsx", "{project.repoUrl ? (", "{project.repoUrl && view.workspaces ? ("),
   (P+"Identity.tsx", "{project.ngo.vetted ? (", "{project.ngo.vetted && view.workspaces ? (")]),
 "1b-status-chip-hidden-from-outsiders": ("AT-010.24", [
   (P+"Identity.tsx", "{STATUS_LABEL[view.stage]}", "{view.workspaces ? STATUS_LABEL[view.stage] : null}")]),
 "1c-preview-only-text": ("AT-010.29", [
   (P+"ProjectPageScreen.tsx", "        <IdentityCard", "        {state.preview ? <p>Private preview-only message</p> : null}\n        <IdentityCard")]),
 "1d-repo-nulled-in-preview": ("AT-010.29", [
   (P+"model.ts", "return { ...view, canOpenFiles: false, workspaces: null };", "return { ...view, project: { ...view.project, repoUrl: null }, canOpenFiles: false, workspaces: null };")]),
 "2-outsider-open-without-testid": ("AT-010.24|AT-010.31", [
   (P+"Sections.tsx", "{view.canOpenFiles ? (\n                <Button", "{(view.canOpenFiles || (view.stage === \"design\" && view.workspaces === null)) ? (\n                <Button"),
   (P+"Sections.tsx", "data-testid={fileOpenTestId(file.id)}", "data-testid={view.canOpenFiles ? fileOpenTestId(file.id) : undefined}")]),
 "3-locked-opens-new-tab": ("AT-010.26", [
   (P+"Workspaces.tsx", "onClick={props.onLocked}", "onClick={() => { window.open(\"about:blank\", \"_blank\"); props.onLocked(); }}")]),
 "4-volunteer-design-opens-prd": ("AT-010.26", [
   (P+"model.ts", 'opens: "design",', 'opens: ngo ? "design" : "prd-read",')]),
 "5a-step-marks-identical": ("AT-010.28", [
   (P+"Sections.tsx", '{step.state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}', ''),
   (P+"Sections.tsx", 'className={cn(\n                "flex size-[26px] shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",\n                step.state === "done" && "border-funds-ok bg-funds-ok text-white",\n                step.state === "now" && "border-actor-dev bg-actor-dev text-white",\n                step.state === "not-yet" &&\n                  "border-muted-foreground/50 bg-background text-muted-foreground",\n              )}', 'className="flex size-[26px] shrink-0 items-center justify-center rounded-full border-2"')]),
 "5c-done-mark-looks-like-now": ("AT-010.28", [
   (P+"Sections.tsx", 'step.state === "done" && "border-funds-ok bg-funds-ok text-white"', 'step.state === "done" && "border-actor-dev bg-actor-dev text-white"')]),
 "5b-state-words-hidden-from-screen-readers": ("AT-010.28", [
   (P+"Sections.tsx", '<span className="sr-only">{STEP_WORDS[step.state]}</span>', '<span aria-hidden="true" className="sr-only">{STEP_WORDS[step.state]}</span>')]),
 "6a-phone-overflow-strip": ("AT-010.32", [
   (P+"ProjectPageScreen.tsx", "        <IdentityCard", '        {phone ? <div aria-hidden="true" style={{ position: "absolute", left: 0, width: "calc(100vw + 96px)", height: 1 }} /> : null}\n        <IdentityCard')]),
 "6b-private-note-nowrap": ("AT-010.32", [
   (P+"Workspaces.tsx", "<p data-testid={testIds.workspacesPrivateNote} className={SMALL}>", '<p data-testid={testIds.workspacesPrivateNote} className={cn(SMALL, "whitespace-nowrap")}>')]),
 "7-file-size-dropped": ("AT-010.31", [
   (P+"model.ts", "${file.type} · ${sizeWords(file.sizeBytes)} · added by", "${file.type} · added by")]),
 "8a-account-close-32px": ("AT-010.32", [
   (P+"Dialogs.tsx", "onClick={props.onClose}\n            className={ACTION}", 'onClick={props.onClose}\n            className={cn(ACTION, "h-8 min-h-0")}')]),
 "8b-placeholder-back-32px": ("AT-010.32", [
   (P+"Dialogs.tsx", "data-testid={testIds.placeholderBack}", 'data-testid={testIds.placeholderBack}\n            style={{ height: 32, minHeight: 0 }}')]),
 "9a-progress-counts-in-progress": ("AT-010.30", [
   (P+"model.ts", 'item.status === "done").length', 'item.status !== "not-started").length')]),
 "9b-status-labels-swapped": ("AT-010.30", [
   (P+"model.ts", '"in-progress": "In progress",\n  done: "Done",', '"in-progress": "Done",\n  done: "Not started",')]),
 "10-files-and-panel-for-any-signed-in-admin-or-volunteer": ("AT-010.24", [
   ("design/astra/src/project-page-fixture-port.ts", 'who === "ngo-admin" || (who === "volunteer" && matched) || who === "platform-admin",', 'who.endsWith("ngo-admin") || (who.endsWith("volunteer") && matched) || who === "platform-admin",')]),
}
name = sys.argv[1]
flt, edits = M[name]
backups = {}
try:
    for f, old, new in edits:
        path = W + f
        if path not in backups:
            backups[path] = open(path).read()
        s = open(path).read()
        assert s.count(old) == 1, f"{name}: {f} matches {s.count(old)} times"
        open(path, "w").write(s.replace(old, new))
    r = subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)), "mutation-run.sh"), flt], capture_output=True, text=True)
    out = r.stdout + r.stderr
    open(f"/tmp/{name}.log", "w").write(out)
    lines = [l for l in out.splitlines() if re.search(r"Tests |AssertionError|×|FAIL ", l)]
    print(f"== {name} [{flt}] exit {r.returncode}")
    print("\n".join(lines[:8]))
finally:
    for path, text in backups.items():
        open(path, "w").write(text)
