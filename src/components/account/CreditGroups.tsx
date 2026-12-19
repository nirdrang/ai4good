import type { Credit } from "./credit";
import { SettingsGroup, SettingsItem } from "./SettingsPage";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function CreditGroups({ credit }: { credit: Credit }) {
  return (
    <>
      <SettingsGroup label="Organisation credit">
        <SettingsItem
          label="Donated by ai4good"
          value={`${dollars.format(credit.donated)} left to give to projects`}
        />
        <SettingsItem
          label="Credit you bought"
          value={`${dollars.format(credit.bought)} · buying credit opens with payments`}
        />
      </SettingsGroup>
      {credit.projects.length > 0 ? (
        <SettingsGroup label="Project credit">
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
