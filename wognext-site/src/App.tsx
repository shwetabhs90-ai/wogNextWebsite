import { useCallback, useState } from "react";
import { Header } from "./components/Header";
import { Specimen } from "./components/Specimen";
import { START, planNote, type Inputs } from "./model";
import { CloseGap } from "./sections/CloseGap";
import { Contact } from "./sections/Contact";
import { Faq } from "./sections/Faq";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";
import { How } from "./sections/How";
import { Savings } from "./sections/Savings";
import { Services } from "./sections/Services";
import { Tools } from "./sections/Tools";
import { markJump } from "./motion";

export default function App() {
  const specimen = typeof window !== "undefined" && window.location.search.includes("specimen");
  const [inputs, setInputs] = useState<Inputs>(START);
  const [draft, setDraft] = useState<{ text: string; at: number } | null>(null);

  const plan = useCallback(() => {
    setDraft({ text: planNote(inputs), at: Date.now() });
    markJump(); // Contact is reached by a jump, so it shows its final state
    document.getElementById("contact")?.scrollIntoView({ behavior: "instant" });
  }, [inputs]);

  if (specimen) {
    return (
      <div id="top">
        <Header />
        <main>
          <Specimen />
        </main>
      </div>
    );
  }

  return (
    <div id="top">
      <Header />
      <main>
        <Hero />
        <Tools />
        <Services />
        <How />
        <Savings inputs={inputs} onChange={setInputs} onPlan={plan} />
        <Faq />
        <CloseGap />
        <Contact draft={draft} />
      </main>
      <Footer />
    </div>
  );
}
