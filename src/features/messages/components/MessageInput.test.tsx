// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { MessageInput } from "./MessageInput";

afterEach(cleanup);

/** Envoi dont le test choisit quand et comment il se termine. */
function pendingSend() {
  let resolve!: () => void;
  let reject!: (cause: Error) => void;
  const promise = new Promise<void>((ok, ko) => {
    resolve = ok;
    reject = ko;
  });
  return { send: () => promise, resolve, reject };
}

function field() {
  return screen.getByPlaceholderText<HTMLTextAreaElement>("Écris ton message…");
}

describe("saisie pendant l'envoi", () => {
  it("garde ce qui est tapé après Entrée", async () => {
    const pending = pendingSend();
    const user = userEvent.setup();
    render(<MessageInput onSend={pending.send} />);

    await user.type(field(), "Premier{Enter}");
    await user.type(field(), "Second");
    await act(async () => pending.resolve());

    expect(field().value).toBe("Second");
  });

  it("rend le message non envoyé, sans perdre la suite", async () => {
    const pending = pendingSend();
    const user = userEvent.setup();
    render(<MessageInput onSend={pending.send} />);

    await user.type(field(), "Premier{Enter}");
    await user.type(field(), "Second");
    await act(async () => pending.reject(new Error("hors ligne")));

    expect(field().value).toBe("Premier\nSecond");
    screen.getByRole("alert");
  });
});
