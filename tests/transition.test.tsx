import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { setMedia } from "./support.ts";

it("passa a emenda do filme e limpa tudo ao terminar", async () => {
  setMedia({ reduced: false });
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Começar" }));
  expect(document.querySelectorAll(".ghost")).toHaveLength(1);
  expect(document.querySelectorAll(".splice")).toHaveLength(1);
  await waitFor(() => expect(document.querySelector(".ghost, .splice")).toBeNull(), { timeout: 3000 });
});
