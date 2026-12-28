import type { Credit } from "./credit";
import { SettingsGroup, SettingsItem } from "./SettingsPage";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function CreditGroups({ credit }: { credit: Credit }) {
  return (
    <>
      <SettingsGroup label="Organisation credit" plain>
        <SettingsItem
          label="Donated by ai4good"
          value={`${dollars.format(credit.donated)} not yet given to a project`}
        />
        <SettingsItem
          label="Credit you bought"
          value={`${dollars.format(credit.bought)} · you can buy credit here once payments open`}
        />
      </SettingsGroup>
      <p className="m-0 px-1 text-sm leading-5 text-muted-foreground">
        The planning chat gives each project some free replies every day. After those, replies use
        that project&apos;s credit. Credit given to a project moves out of the amounts above. All
        amounts are in US dollars.
      </p>
      {credit.projects.length > 0 ? (
        <SettingsGroup label="Project credit" plain>
          {credit.projects.map((project) => (
            <SettingsItem
              key={project.title}
              label={project.title}
              value={`${dollars.format(project.left)} left`}
            />
          ))}
        </SettingsGroup>
      ) : null}
    </>
  );
}
