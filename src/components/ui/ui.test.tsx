import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Avatar, Badge, ProgressBar } from "./index";

describe("Badge", () => {
  it("uses the fill/text pair for its tone", () => {
    render(<Badge tone="green">Ready</Badge>);
    expect(screen.getByText("Ready")).toHaveClass(
      "bg-success-100",
      "text-success-700",
    );
  });
});

describe("Avatar", () => {
  it("falls back to at most two initials", () => {
    render(<Avatar name="Ada Lovelace King" />);
    expect(screen.getByLabelText("Ada Lovelace King")).toHaveTextContent("AL");
  });
});

describe("ProgressBar", () => {
  it("clamps out-of-range values to 0–100", () => {
    const { rerender } = render(<ProgressBar value={140} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );

    rerender(<ProgressBar value={-20} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
  });
});
