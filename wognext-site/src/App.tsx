import { Header } from "./components/Header";
import { Specimen } from "./components/Specimen";

export default function App() {
  const specimen = typeof window !== "undefined" && window.location.search.includes("specimen");
  return (
    <div id="top">
      <Header />
      <main>{specimen && <Specimen />}</main>
    </div>
  );
}
