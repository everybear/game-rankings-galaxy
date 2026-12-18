import { describe, expect, it } from "vitest";
import { formatTeamActivity } from "@/lib/writer";

const entry = (action: string, subject = "Best RPGs", details = "") => ({ actor_name: "everybear", action, subject, details });

describe("team activity messages", () => {
  it("distinguishes creating, publishing, unpublishing and deleting lists", () => {
    expect(formatTeamActivity(entry("list_created"))).toBe("everybear created draft “Best RPGs”");
    expect(formatTeamActivity(entry("list_published"))).toBe("everybear published “Best RPGs”");
    expect(formatTeamActivity(entry("list_unpublished"))).toBe("everybear moved “Best RPGs” back to drafts");
    expect(formatTeamActivity(entry("list_deleted"))).toBe("everybear deleted “Best RPGs”");
  });

  it("names publishing and team-management permissions separately", () => {
    expect(formatTeamActivity(entry("permission_granted", "ziazm", "publisher"))).toBe("everybear gave ziazm publishing access");
    expect(formatTeamActivity(entry("permission_granted", "ziazm", "team_manager"))).toBe("everybear gave ziazm team management access");
    expect(formatTeamActivity(entry("permission_revoked", "ziazm", "publisher"))).toBe("everybear removed publishing access from ziazm");
  });

  it("records invitations, removals and joins without duplicating the newcomer", () => {
    expect(formatTeamActivity(entry("member_invited", "writer@example.com", "Can publish"))).toBe("everybear invited writer@example.com (Can publish)");
    expect(formatTeamActivity(entry("member_removed", "ziazm"))).toBe("everybear removed ziazm from the team");
    expect(formatTeamActivity({ actor_name: "gameode", action: "member_joined", subject: "ziazm", details: "" })).toBe("ziazm joined the team");
  });
});
