import { AgentConsole } from "@/components/AgentConsole";
import { Contact } from "@/components/Contact";
import { Motion } from "@/components/Motion";
import { About, AskSection, Awards, Experience, Guide, Hero, Nav, Preloader, Projects, SvgDefs } from "@/components/Sections";

export default function Page() {
  return (
    <>
      <SvgDefs />
      <Preloader />
      <canvas id="fx" aria-hidden="true" />
      <canvas id="sky" aria-hidden="true" />
      <div className="prog" aria-hidden="true" />
      <div className="cur" aria-hidden="true" />
      <div className="ring" aria-hidden="true" />
      <Nav />
      <main>
        <Hero />
        <About />
        <Projects />
        <Experience />
        <Awards />
        <AskSection />
        <Contact />
      </main>
      <Guide />
      <AgentConsole />
      <Motion />
    </>
  );
}
