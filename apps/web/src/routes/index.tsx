import { createFileRoute } from "@tanstack/react-router";

import { Game } from "@/game/Game";

const Home = () => <Game />;

export const Route = createFileRoute("/")({
  component: Home,
});
