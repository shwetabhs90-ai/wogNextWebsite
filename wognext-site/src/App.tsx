import { Header } from "./components/Header";
import { Specimen } from "./components/Specimen";
import { Hero } from "./sections/Hero";
import { How } from "./sections/How";
import { Services } from "./sections/Services";
import { Tools } from "./sections/Tools";

export default function App() {
  const specimen = typeof window !== "undefined" && window.location.search.includes("specimen");
  return (
    <div id="top">
      <Header />
      <main>
        {specimen ? (
          <Specimen />
        ) : (
          <>
            <Hero />
            <Tools />
            <Services />
            <How />
          </>
        )}
      </main>
    </div>
  );
}
