import { describe, expect, it } from "vitest";
import type { NotificationTarget } from "@/domain";
import { actionPhrase, targetLabel } from "./notificationText";

describe("actionPhrase", () => {
  it("admin_decision se lit avec sa cible, un projet et non un compte", () => {
    const target: NotificationTarget = {
      type: "project",
      projectSlug: "fresque-murale",
      projectTitle: "Fresque murale",
    };
    expect(
      `${actionPhrase("admin_decision", false)} ${targetLabel(target)}`,
    ).toBe("a pris une décision de modération sur Fresque murale");
    expect(actionPhrase("admin_decision", false)).not.toMatch(/compte/);
  });

  it("s'accorde au pluriel", () => {
    expect(actionPhrase("admin_decision", true)).toBe(
      "ont pris une décision de modération sur",
    );
  });
});

describe("message reçu", () => {
  const conversationId = "00000000-0000-4000-8000-000000000001";

  function sentence(conversationTitle?: string) {
    const label = targetLabel({
      type: "message",
      conversationId,
      conversationTitle,
    });
    return [actionPhrase("message_received", false, Boolean(label)), label]
      .filter(Boolean)
      .join(" ");
  }

  it("conversation directe : la phrase s'arrête au message", () => {
    expect(sentence()).toBe("t'a envoyé un message");
  });

  it("groupe : le titre est introduit par « dans »", () => {
    expect(sentence("Chorale du mardi")).toBe(
      "t'a envoyé un message dans Chorale du mardi",
    );
  });
});
