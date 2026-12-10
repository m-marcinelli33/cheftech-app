import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Grocery List",
};

export default function GroceryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
