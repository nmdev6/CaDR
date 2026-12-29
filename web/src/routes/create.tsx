import { createFileRoute } from "@tanstack/react-router";

import { CreatePage } from "@/game/CreatePage";

export const Route = createFileRoute("/create")({
  component: CreatePage,
});
