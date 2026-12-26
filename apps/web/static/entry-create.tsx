import { createRoot } from "react-dom/client";
import "../src/index.css";
import { CreatePage } from "../src/game/CreatePage";

createRoot(document.getElementById("root")!).render(<CreatePage />);
