# Resume: item 745 (project page wrong after a decline)

- Cause, proven on the local database: `project_page()` gives the same answer before and after a row in
  `discovery_declines`, so `stageOf` answers `chat`.
- Plan: `project_page()` returns whether the project is declined. The page gets one new stage, whose name does not say
  "declined", because anyone can read the answer. It comes before the brief states, as in `my_organizations()`, and
  only while no volunteer is matched.
- Words: waiting for the persona vote. Voters' file, pictures and the throwaway prototype (prototype.patch):
  /mnt/project-files/declined-page-745/. Result: /mnt/project-files/ux-quorum/745/result.md.
- If the vote picks option B of decision 1 (tell visitors that the request was declined), it changes privacy: the founder
  decides before it is built.
- Next: failing acceptance checks (NGO and visitor, sample shell and real server), the fix, REQ-010 and its tests,
  deslop, comment audit, Claude and Codex reviews, CI, hold check, merge, `/controller done 745`.
