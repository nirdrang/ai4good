export function openOrgProfile() {
  location.assign("?scenario=home-projects&view=profile#org-home");
}

export function openVolunteerProfile() {
  location.assign("?scenario=profile#volunteer-home");
}

export function startsOnProfile(): boolean {
  return new URLSearchParams(location.search).get("view") === "profile";
}
