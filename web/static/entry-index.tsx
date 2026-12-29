import { createRoot } from "react-dom/client";
import "../src/index.css";
import { Game } from "../src/game/Game";

createRoot(document.getElementById("root")!).render(<Game />);
